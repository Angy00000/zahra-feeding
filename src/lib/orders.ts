import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema, withTransaction } from "@/db";
import { quoteCart, type CartInput } from "@/lib/pricing";
import { ORDER_TRANSITIONS, type OrderStatus, type PaymentMethod, ORDER_STATUS_LABELS } from "@/lib/labels";
import { notifyOwner, emailCustomer } from "@/lib/notify";
import { formatPrice } from "@/lib/format";

export class CheckoutError extends Error {
  constructor(public readonly problems: string[]) {
    super(problems.join(" "));
  }
}

export type CheckoutData = {
  items: CartInput;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  zoneId: number;
  address: string;
  landmark: string;
  note: string;
  paymentMethod: PaymentMethod;
  promoCode: string | null;
  customerId: number | null;
};

export async function createOrder(data: CheckoutData) {
  const result = await withTransaction(async (tx) => {
    const ids = [...new Set(data.items.map((i) => Math.trunc(Number(i.variantId))).filter((n) => n > 0))];
    if (!ids.length) throw new CheckoutError(["Votre panier est vide."]);
    // Verrouille les variantes concernées le temps de la commande.
    await tx.execute(sql`select id from variants where id in (${sql.join(ids.map((i) => sql`${i}`), sql`, `)}) for update`);

    const q = await quoteCart(data.items, { zoneId: data.zoneId, promoCode: data.promoCode }, tx);
    if (!q.lines.length) throw new CheckoutError(q.issues.length ? q.issues : ["Votre panier est vide."]);
    if (q.issues.length) throw new CheckoutError([...q.issues, "Vérifiez votre panier avant de valider."]);
    if (!q.zone) throw new CheckoutError(["Choisissez une zone de livraison."]);
    if (data.paymentMethod === "cod" && !q.zone.codAllowed) {
      throw new CheckoutError(["Le paiement à la livraison n'est pas proposé pour cette zone."]);
    }
    if (data.promoCode && q.promoError) throw new CheckoutError([q.promoError]);

    for (const l of q.lines) {
      const updated = await tx.update(schema.variants)
        .set({ stock: sql`${schema.variants.stock} - ${l.quantity}` })
        .where(and(eq(schema.variants.id, l.variantId), sql`${schema.variants.stock} >= ${l.quantity}`))
        .returning({ id: schema.variants.id });
      if (!updated.length) throw new CheckoutError([`${l.productName} (${l.size}, ${l.color}) vient d'être épuisé.`]);
    }

    if (q.promo) {
      const used = await tx.update(schema.promoCodes)
        .set({ usedCount: sql`${schema.promoCodes.usedCount} + 1` })
        .where(and(eq(schema.promoCodes.id, q.promo.id),
          sql`(${schema.promoCodes.usageLimit} is null or ${schema.promoCodes.usedCount} < ${schema.promoCodes.usageLimit})`))
        .returning({ id: schema.promoCodes.id });
      if (!used.length) throw new CheckoutError(["Ce code promo a déjà été utilisé autant de fois que prévu."]);
    }

    const seq = await tx.execute(sql`select nextval('order_number_seq')::int as n`);
    const n = Number((seq.rows[0] as { n: number }).n);
    const year = new Date().getFullYear();
    const number = `ZF-${year}-${String(n).padStart(5, "0")}`;
    const trackingToken = randomBytes(18).toString("base64url");

    const [order] = await tx.insert(schema.orders).values({
      number, trackingToken, customerId: data.customerId,
      firstName: data.firstName, lastName: data.lastName, phone: data.phone, email: data.email,
      zoneId: q.zone.id, zoneName: q.zone.name, address: q.zone.isPickup ? `Retrait sur place : ${q.zone.description || q.zone.name}` : data.address, landmark: q.zone.isPickup ? "" : data.landmark, note: data.note,
      subtotal: q.subtotal, deliveryFee: q.deliveryFee, discount: q.discount, total: q.total,
      promoCode: q.promo?.code ?? null, paymentMethod: data.paymentMethod,
      paymentStatus: "awaiting", status: "pending",
    }).returning();

    const items = q.lines.map((l) => ({
      orderId: order.id, variantId: l.variantId, productId: l.productId, productName: l.productName,
      size: l.size, color: l.color, unitPrice: l.unitPrice, quantity: l.quantity, imageUrl: l.image,
    }));
    await tx.insert(schema.orderItems).values(items);
    await tx.insert(schema.stockMovements).values(q.lines.map((l) => ({
      variantId: l.variantId, quantity: -l.quantity, reason: "sale" as const, orderId: order.id, note: number,
    })));
    await tx.insert(schema.payments).values({ orderId: order.id, method: data.paymentMethod, amount: q.total });
    await tx.insert(schema.orderStatusHistory).values({
      orderId: order.id, fromStatus: null, toStatus: "pending", author: "Client", note: "Commande passée sur le site",
    });
    return { order, items };
  });

  await notifyOwner(result.order, result.items);
  if (result.order.email) {
    await emailCustomer(result.order.id, result.order.email, `Votre commande ${result.order.number}`,
      `Bonjour ${result.order.firstName},\n\nNous avons bien reçu votre commande ${result.order.number} d'un montant de ${formatPrice(result.order.total)}.\nNous vous contactons très vite pour la livraison.\n\nMerci pour votre confiance.`);
  }
  return { number: result.order.number, trackingToken: result.order.trackingToken };
}

async function releaseStock(tx: Parameters<Parameters<typeof withTransaction>[0]>[0], orderId: number, note: string) {
  const [o] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId)).for("update");
  if (!o || o.stockReleased) return;
  const items = await tx.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
  for (const it of items) {
    if (!it.variantId) continue;
    await tx.update(schema.variants).set({ stock: sql`${schema.variants.stock} + ${it.quantity}` })
      .where(eq(schema.variants.id, it.variantId));
    await tx.insert(schema.stockMovements).values({ variantId: it.variantId, quantity: it.quantity, reason: "cancel", orderId, note });
  }
  await tx.update(schema.orders).set({ stockReleased: true }).where(eq(schema.orders.id, orderId));
}

/** Changement de statut depuis l'administration, avec contrôle des transitions. */
export async function changeOrderStatus(orderId: number, to: OrderStatus, author: string, opts: { note?: string; courierId?: number | null } = {}) {
  return withTransaction(async (tx) => {
    const [o] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId)).for("update");
    if (!o) throw new Error("Commande introuvable.");
    if (!ORDER_TRANSITIONS[o.status].includes(to)) {
      throw new Error(`Impossible de passer de « ${ORDER_STATUS_LABELS[o.status]} » à « ${ORDER_STATUS_LABELS[to]} ».`);
    }
    const patch: Partial<typeof schema.orders.$inferInsert> = { status: to, updatedAt: new Date() };

    if (to === "paid") {
      patch.paymentStatus = "succeeded";
      await tx.update(schema.payments).set({ status: "succeeded", verifiedBy: author, verifiedAt: new Date() })
        .where(eq(schema.payments.orderId, orderId));
    }
    if (to === "shipped") {
      if (opts.courierId) patch.courierId = opts.courierId;
      await tx.insert(schema.shipments).values({ orderId, courierId: opts.courierId ?? o.courierId, shippedAt: new Date() });
    }
    if (to === "delivered") {
      await tx.update(schema.shipments).set({ deliveredAt: new Date() }).where(eq(schema.shipments.orderId, orderId));
      if (o.paymentMethod === "cod" && o.paymentStatus !== "succeeded") {
        patch.paymentStatus = "succeeded";
        await tx.update(schema.payments).set({ status: "succeeded", verifiedBy: author, verifiedAt: new Date() })
          .where(eq(schema.payments.orderId, orderId));
      }
    }
    if (to === "cancelled") {
      await releaseStock(tx, orderId, `Annulation ${o.number}`);
      if (o.paymentStatus !== "succeeded") {
        patch.paymentStatus = "failed";
        await tx.update(schema.payments).set({ status: "failed" }).where(eq(schema.payments.orderId, orderId));
      }
    }
    await tx.update(schema.orders).set(patch).where(eq(schema.orders.id, orderId));
    await tx.insert(schema.orderStatusHistory).values({ orderId, fromStatus: o.status, toStatus: to, author, note: opts.note ?? "" });
  });
}

/** La propriétaire a vu l'argent arriver (Wave ou Orange Money manuel, ou paiement API vérifié). */
export async function markPaymentReceived(orderId: number, author: string, providerReference?: string) {
  return withTransaction(async (tx) => {
    const [o] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId)).for("update");
    if (!o) throw new Error("Commande introuvable.");
    if (o.status === "cancelled") throw new Error("Cette commande est annulée.");
    if (o.paymentStatus === "succeeded") return;
    await tx.update(schema.payments).set({
      status: "succeeded", verifiedBy: author, verifiedAt: new Date(),
      ...(providerReference ? { providerReference } : {}),
    }).where(eq(schema.payments.orderId, orderId));
    const patch: Partial<typeof schema.orders.$inferInsert> = { paymentStatus: "succeeded", updatedAt: new Date() };
    if (o.status === "pending") patch.status = "paid";
    await tx.update(schema.orders).set(patch).where(eq(schema.orders.id, orderId));
    await tx.insert(schema.orderStatusHistory).values({
      orderId, fromStatus: o.status, toStatus: patch.status ?? o.status, author, note: "Paiement confirmé",
    });
  });
}

/** Le client indique la référence de sa transaction Wave ou Orange Money. */
export async function submitPaymentReference(trackingToken: string, reference: string) {
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.trackingToken, trackingToken));
  if (!o) throw new Error("Commande introuvable.");
  if (o.paymentMethod === "cod" || o.paymentStatus === "succeeded" || o.status === "cancelled") return o;
  await db.update(schema.payments).set({ customerReference: reference, status: "to_verify" })
    .where(eq(schema.payments.orderId, o.id));
  await db.update(schema.orders).set({ paymentStatus: "to_verify", updatedAt: new Date() }).where(eq(schema.orders.id, o.id));
  const items = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id));
  await notifyOwner(o, items, `Paiement à vérifier pour ${o.number} : référence ${reference}`);
  return o;
}

export async function getOrderByToken(token: string) {
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.trackingToken, token));
  if (!o) return null;
  const [items, history] = await Promise.all([
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id)),
    db.select().from(schema.orderStatusHistory).where(eq(schema.orderStatusHistory.orderId, o.id)),
  ]);
  return { ...o, items, history };
}

export async function getOrdersByIds(ids: number[]) {
  if (!ids.length) return [];
  return db.select().from(schema.orders).where(inArray(schema.orders.id, ids));
}

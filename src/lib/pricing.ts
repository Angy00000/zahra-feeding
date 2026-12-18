import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema, type Tx } from "@/db";

export type CartInput = { variantId: number; quantity: number }[];

export type QuoteLine = {
  variantId: number;
  productId: number;
  productName: string;
  slug: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
  available: number;
  image: string | null;
  lineTotal: number;
};

export type Quote = {
  lines: QuoteLine[];
  issues: string[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  zone: { id: number; name: string; fee: number; delay: string; codAllowed: boolean; isPickup: boolean; description: string } | null;
  promo: { id: number; code: string } | null;
  promoError: string | null;
};

const MAX_QTY = 20;

/** Recalcule tout côté serveur : prix, stock, remise, livraison. Le navigateur ne fixe jamais un montant. */
export async function quoteCart(
  input: CartInput,
  opts: { zoneId?: number | null; promoCode?: string | null } = {},
  conn: typeof db | Tx = db,
): Promise<Quote> {
  const issues: string[] = [];
  const merged = new Map<number, number>();
  for (const it of input) {
    const id = Math.trunc(Number(it.variantId));
    const q = Math.trunc(Number(it.quantity));
    if (!Number.isFinite(id) || id <= 0 || !Number.isFinite(q) || q <= 0) continue;
    merged.set(id, Math.min(MAX_QTY, (merged.get(id) ?? 0) + q));
  }
  const ids = [...merged.keys()];
  const rows = ids.length
    ? await conn.select({
        v: schema.variants,
        p: { id: schema.products.id, name: schema.products.name, slug: schema.products.slug, price: schema.products.price, published: schema.products.published },
      }).from(schema.variants)
        .innerJoin(schema.products, eq(schema.products.id, schema.variants.productId))
        .where(inArray(schema.variants.id, ids))
    : [];

  const imgs = rows.length
    ? await conn.select().from(schema.productImages).where(inArray(schema.productImages.productId, [...new Set(rows.map((r) => r.p.id))]))
    : [];

  const lines: QuoteLine[] = [];
  for (const id of ids) {
    const r = rows.find((x) => x.v.id === id);
    if (!r || !r.p.published || !r.v.active) {
      issues.push("Un article de votre panier n'est plus disponible et a été retiré.");
      continue;
    }
    const wanted = merged.get(id)!;
    const available = Math.max(0, r.v.stock);
    if (available <= 0) {
      issues.push(`${r.p.name} (${r.v.size}, ${r.v.color}) est épuisé.`);
      continue;
    }
    const quantity = Math.min(wanted, available);
    if (quantity < wanted) issues.push(`Il ne reste que ${available} ${r.p.name} en ${r.v.size}, ${r.v.color}.`);
    const unitPrice = r.v.price ?? r.p.price;
    const pics = imgs.filter((i) => i.productId === r.p.id).sort((a, b) => a.position - b.position || a.id - b.id);
    const image = (pics.find((i) => i.color && i.color === r.v.color) ?? pics[0])?.url ?? null;
    lines.push({
      variantId: id, productId: r.p.id, productName: r.p.name, slug: r.p.slug, size: r.v.size, color: r.v.color,
      unitPrice, quantity, available, image, lineTotal: unitPrice * quantity,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);

  let zone: Quote["zone"] = null;
  if (opts.zoneId) {
    const [z] = await conn.select().from(schema.deliveryZones)
      .where(and(eq(schema.deliveryZones.id, opts.zoneId), eq(schema.deliveryZones.active, true)));
    if (z) zone = { id: z.id, name: z.name, fee: z.fee, delay: z.delay, codAllowed: z.codAllowed, isPickup: z.isPickup, description: z.description };
  }

  let discount = 0;
  let promo: Quote["promo"] = null;
  let promoError: string | null = null;
  const code = opts.promoCode?.trim().toUpperCase();
  if (code) {
    const [pc] = await conn.select().from(schema.promoCodes).where(eq(schema.promoCodes.code, code));
    const now = new Date();
    if (!pc || !pc.active) promoError = "Ce code promo n'existe pas.";
    else if (pc.startsAt && pc.startsAt > now) promoError = "Ce code promo n'est pas encore valable.";
    else if (pc.endsAt && pc.endsAt < now) promoError = "Ce code promo a expiré.";
    else if (pc.usageLimit !== null && pc.usedCount >= pc.usageLimit) promoError = "Ce code promo a déjà été utilisé autant de fois que prévu.";
    else if (subtotal < pc.minAmount) promoError = `Ce code est valable à partir de ${pc.minAmount.toLocaleString("fr-FR")} FCFA d'achat.`;
    else {
      discount = pc.type === "percent" ? Math.round((subtotal * Math.min(100, pc.value)) / 100) : Math.min(subtotal, pc.value);
      promo = { id: pc.id, code: pc.code };
    }
  }

  const deliveryFee = zone && lines.length ? zone.fee : 0;
  const total = Math.max(0, subtotal - discount) + deliveryFee;
  return { lines, issues, subtotal, discount, deliveryFee, total, zone, promo, promoError };
}

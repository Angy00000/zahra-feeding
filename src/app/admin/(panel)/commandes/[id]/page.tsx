import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatDateTime, formatPhone, formatPrice } from "@/lib/format";
import { ORDER_STATUS_LABELS, ORDER_TRANSITIONS, PAYMENT_METHOD_LABELS } from "@/lib/labels";
import { whatsappLink } from "@/lib/settings";
import { buildOrderMessage } from "@/lib/notify";
import { OrderBadge, PaymentBadge } from "@/components/admin/status-badge";
import { AdminForm, Submit } from "@/components/admin/form";
import { ProductImage } from "@/components/product-image";
import { markPaidAction, setCourierAction, setOrderStatusAction } from "../../../actions";
import { PrintButton } from "./print-button";

export const metadata = { title: "Commande" };

const ACTION_LABELS: Record<string, string> = {
  paid: "Marquer payée",
  preparing: "Passer en préparation",
  shipped: "Marquer expédiée",
  delivered: "Marquer livrée",
  cancelled: "Annuler la commande",
};

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, id));
  if (!o) notFound();
  const [items, history, payments, couriers, notifs] = await Promise.all([
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, id)),
    db.select().from(schema.orderStatusHistory).where(eq(schema.orderStatusHistory.orderId, id)).orderBy(asc(schema.orderStatusHistory.createdAt)),
    db.select().from(schema.payments).where(eq(schema.payments.orderId, id)).orderBy(desc(schema.payments.createdAt)),
    db.select().from(schema.couriers).where(eq(schema.couriers.active, true)).orderBy(asc(schema.couriers.name)),
    db.select().from(schema.notifications).where(eq(schema.notifications.orderId, id)).orderBy(desc(schema.notifications.createdAt)).limit(10),
  ]);
  const payment = payments[0];
  const courier = couriers.find((c) => c.id === o.courierId);
  const transitions = ORDER_TRANSITIONS[o.status].filter((t) => !(t === "paid" && o.paymentMethod === "cod"));
  const waClient = whatsappLink(o.phone, `Bonjour ${o.firstName}, c'est Zahra's Feeding au sujet de votre commande ${o.number}.`);
  const waCourier = courier ? whatsappLink(courier.phone, buildOrderMessage(o, items).replace("Nouvelle commande", "Livraison")) : null;

  return (
    <div className="space-y-6 print:space-y-3">
      <Link href="/admin/commandes" className="text-sm underline print:hidden">← Commandes</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-3xl">{o.number}</h1>
        <OrderBadge status={o.status} />
        <PaymentBadge status={o.paymentStatus} />
        <span className="text-sm text-stone">{formatDateTime(o.createdAt)}</span>
        <span className="ml-auto print:hidden"><PrintButton /></span>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-4 font-serif text-xl">Articles</h2>
            <ul className="divide-y divide-line">
              {items.map((i) => (
                <li key={i.id} className="flex gap-4 py-3">
                  <div className="relative h-16 w-13 shrink-0 overflow-hidden rounded-lg bg-sand print:hidden">{i.imageUrl ? <ProductImage src={i.imageUrl} alt="" fill sizes="52px" className="object-cover" /> : null}</div>
                  <div className="flex-1 text-sm"><p className="font-medium">{i.productName}</p><p className="text-stone">Format {i.size}</p></div>
                  <div className="text-right text-sm"><p>{i.quantity} × {formatPrice(i.unitPrice)}</p><p className="font-semibold">{formatPrice(i.quantity * i.unitPrice)}</p></div>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt>Sous-total</dt><dd>{formatPrice(o.subtotal)}</dd></div>
              {o.discount ? <div className="flex justify-between"><dt>Remise {o.promoCode}</dt><dd>-{formatPrice(o.discount)}</dd></div> : null}
              <div className="flex justify-between"><dt>Livraison ({o.zoneName})</dt><dd>{formatPrice(o.deliveryFee)}</dd></div>
              <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{formatPrice(o.total)}</dd></div>
            </dl>
          </section>

          <section className="card p-5 print:hidden">
            <h2 className="mb-4 font-serif text-xl">Suivi</h2>
            <ol className="space-y-3 text-sm">
              {history.map((h) => (
                <li key={h.id} className="flex flex-wrap gap-x-3">
                  <span className="text-stone">{formatDateTime(h.createdAt)}</span>
                  <span className="font-medium">{ORDER_STATUS_LABELS[h.toStatus as keyof typeof ORDER_STATUS_LABELS] ?? h.toStatus}</span>
                  <span className="text-stone">par {h.author}</span>
                  {h.note ? <span className="basis-full text-stone">{h.note}</span> : null}
                </li>
              ))}
            </ol>
            {notifs.length ? (
              <div className="mt-5 border-t border-line pt-4 text-xs text-stone">
                <p className="mb-1 font-medium text-ink">Notifications</p>
                {notifs.map((n) => <p key={n.id}>{formatDateTime(n.createdAt)} · {n.channel} · {n.status === "sent" ? "envoyée" : n.status === "skipped" ? "non configurée" : "échec"}</p>)}
              </div>
            ) : null}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-5 text-sm">
            <h2 className="mb-3 font-serif text-xl">Client</h2>
            <p className="font-medium">{o.firstName} {o.lastName}</p>
            <p>{formatPhone(o.phone)}</p>
            {o.email ? <p>{o.email}</p> : null}
            <p className="mt-3">{o.address}</p>
            {o.landmark ? <p className="text-stone">Repère : {o.landmark}</p> : null}
            <p>{o.zoneName}</p>
            {o.note ? <p className="mt-3 rounded-lg bg-sand p-3">Note : {o.note}</p> : null}
            {waClient ? <a href={waClient} target="_blank" rel="noopener noreferrer" className="btn-outline mt-4 w-full print:hidden">Écrire au client sur WhatsApp</a> : null}
          </section>

          <section className="card p-5 text-sm print:hidden">
            <h2 className="mb-3 font-serif text-xl">Paiement</h2>
            <p>{PAYMENT_METHOD_LABELS[o.paymentMethod]} · {formatPrice(o.total)}</p>
            {payment?.customerReference ? <p className="mt-2 rounded-lg bg-accent/10 p-3">Référence donnée par le client : <strong>{payment.customerReference}</strong></p> : null}
            {payment?.verifiedBy ? <p className="mt-2 text-stone">Confirmé par {payment.verifiedBy}{payment.verifiedAt ? ` le ${formatDateTime(payment.verifiedAt)}` : ""}</p> : null}
            {o.paymentMethod !== "cod" && o.paymentStatus !== "succeeded" && o.status !== "cancelled" ? (
              <AdminForm action={markPaidAction} className="mt-4 space-y-2" confirm="Avez-vous bien vu l'argent arriver sur votre compte ?">
                <input type="hidden" name="orderId" value={o.id} />
                <p className="text-xs text-stone">Vérifiez dans votre application {PAYMENT_METHOD_LABELS[o.paymentMethod]} que le montant de {formatPrice(o.total)} est bien arrivé. Une capture d&apos;écran du client ne suffit pas.</p>
                <input name="reference" placeholder="Référence de la transaction (facultatif)" className="field py-2" defaultValue={payment?.customerReference ?? ""} />
                <Submit className="btn-accent w-full">J&apos;ai reçu le paiement</Submit>
              </AdminForm>
            ) : null}
          </section>

          <section className="card p-5 text-sm print:hidden">
            <h2 className="mb-3 font-serif text-xl">Livraison</h2>
            <form action={setCourierAction} className="flex gap-2">
              <input type="hidden" name="orderId" value={o.id} />
              <select name="courierId" defaultValue={o.courierId ?? ""} className="field py-2">
                <option value="">Aucun livreur</option>
                {couriers.map((c) => <option key={c.id} value={c.id}>{c.name} ({formatPhone(c.phone)})</option>)}
              </select>
              <button className="btn-outline px-4 py-2">OK</button>
            </form>
            {!couriers.length ? <p className="mt-2 text-xs text-stone"><Link href="/admin/livreurs" className="underline">Ajoutez vos livreurs</Link> pour les choisir ici.</p> : null}
            {waCourier ? <a href={waCourier} target="_blank" rel="noopener noreferrer" className="btn-outline mt-3 w-full">Envoyer le détail au livreur sur WhatsApp</a> : null}
          </section>

          {transitions.length ? (
            <section className="card p-5 print:hidden">
              <h2 className="mb-3 font-serif text-xl">Changer le statut</h2>
              <div className="space-y-2">
                {transitions.map((t) => (
                  <AdminForm key={t} action={setOrderStatusAction} confirm={t === "cancelled" ? "Annuler cette commande ? Le stock sera remis en vente." : undefined}>
                    <input type="hidden" name="orderId" value={o.id} />
                    <input type="hidden" name="to" value={t} />
                    <Submit className={t === "cancelled" ? "btn w-full border border-danger text-danger hover:bg-danger hover:text-cream" : "btn-primary w-full"}>{ACTION_LABELS[t]}</Submit>
                  </AdminForm>
                ))}
              </div>
              {o.paymentMethod === "cod" && o.status === "shipped" ? <p className="mt-3 text-xs text-stone">« Marquer livrée » enregistre aussi le paiement à la livraison.</p> : null}
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

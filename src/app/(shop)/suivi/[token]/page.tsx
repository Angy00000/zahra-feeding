import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getOrderByToken } from "@/lib/orders";
import { getSettings, whatsappLink } from "@/lib/settings";
import { formatDateTime, formatPrice } from "@/lib/format";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/labels";
import { ProductImage } from "@/components/product-image";
import { ReferenceForm } from "./reference-form";

export const metadata: Metadata = { title: "Suivi de commande", robots: { index: false, follow: false } };

const STEPS = ["pending", "paid", "preparing", "shipped", "delivered"] as const;

export default async function TrackingPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ nouvelle?: string }> }) {
  const { token } = await params;
  const { nouvelle } = await searchParams;
  const order = await getOrderByToken(token);
  if (!order) notFound();
  const s = await getSettings();
  const wa = whatsappLink(s.whatsapp, `Bonjour, je vous écris au sujet de ma commande ${order.number}.`);
  const manual = (order.paymentMethod === "wave" || order.paymentMethod === "orange_money") && order.status !== "cancelled";
  const stepIndex = order.status === "cancelled" ? -1 : STEPS.indexOf(order.status as (typeof STEPS)[number]);
  const steps = order.paymentMethod === "cod" ? STEPS.filter((x) => x !== "paid") : STEPS;

  return (
    <div className="container-page max-w-3xl pt-10">
      {nouvelle ? (
        <div className="mb-8 flex gap-3 rounded-2xl bg-success/10 p-5 text-success">
          <CheckCircle2 className="shrink-0" />
          <div>
            <p className="font-semibold">Merci {order.firstName}, votre commande est enregistrée.</p>
            <p className="mt-1 text-sm text-ink/80">Gardez cette page : son adresse vous permet de suivre votre commande à tout moment.</p>
          </div>
        </div>
      ) : null}

      <p className="eyebrow">Commande</p>
      <h1 className="mt-2 font-serif text-4xl">{order.number}</h1>
      <p className="mt-2 text-sm text-stone">Passée le {formatDateTime(order.createdAt)}</p>

      {order.status === "cancelled" ? (
        <p className="mt-8 rounded-xl bg-danger/10 p-4 text-danger">Cette commande a été annulée.</p>
      ) : (
        <ol className="mt-8 grid grid-cols-4 gap-2 sm:grid-cols-5">
          {steps.map((st) => {
            const done = STEPS.indexOf(st) <= stepIndex;
            return (
              <li key={st} className="text-center">
                <div className={`h-1.5 rounded-full ${done ? "bg-ink" : "bg-line"}`} />
                <p className={`mt-2 text-xs ${done ? "font-semibold" : "text-stone"}`}>{ORDER_STATUS_LABELS[st]}</p>
              </li>
            );
          })}
        </ol>
      )}

      {manual && order.paymentStatus === "awaiting" ? (
        <section className="card mt-10 p-6">
          <h2 className="font-serif text-2xl">Payer avec {PAYMENT_METHOD_LABELS[order.paymentMethod]}</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
            {order.paymentMethod === "wave" && s.wavePaymentLink ? (
              <li>Payez <strong>{formatPrice(order.total)}</strong> avec ce lien : <a href={s.wavePaymentLink} target="_blank" rel="noopener noreferrer" className="underline">payer avec Wave</a>.</li>
            ) : (
              <li>Envoyez <strong>{formatPrice(order.total)}</strong> au <strong>{order.paymentMethod === "wave" ? s.waveNumber : s.orangeMoneyNumber}</strong> ({s.shopName}).</li>
            )}
            <li>Notez la référence de la transaction indiquée dans le SMS ou dans l&apos;application.</li>
            <li>Saisissez-la ci-dessous. Nous vérifions le paiement puis préparons votre commande.</li>
          </ol>
          <ReferenceForm token={token} />
        </section>
      ) : null}
      {manual && order.paymentStatus === "to_verify" ? (
        <p className="mt-10 rounded-xl bg-sand p-4 text-sm">Merci, votre référence de paiement est bien reçue. Nous la vérifions et vous confirmons la commande très vite.</p>
      ) : null}

      <section className="mt-10">
        <h2 className="mb-4 font-serif text-2xl">Articles</h2>
        <ul className="divide-y divide-line border-y border-line">
          {order.items.map((i) => (
            <li key={i.id} className="flex gap-4 py-4">
              <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-sand">
                {i.imageUrl ? <ProductImage src={i.imageUrl} alt="" fill sizes="64px" className="object-cover" /> : null}
              </div>
              <div className="flex-1 text-sm">
                <p className="font-medium">{i.productName}</p>
                <p className="text-stone">Format {i.size} · Quantité {i.quantity}</p>
              </div>
              <span className="text-sm">{formatPrice(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Sous-total</dt><dd>{formatPrice(order.subtotal)}</dd></div>
          {order.discount ? <div className="flex justify-between"><dt>Remise{order.promoCode ? ` (${order.promoCode})` : ""}</dt><dd>-{formatPrice(order.discount)}</dd></div> : null}
          <div className="flex justify-between"><dt>{order.address.startsWith("Retrait sur place") ? order.zoneName : `Livraison (${order.zoneName})`}</dt><dd>{order.deliveryFee ? formatPrice(order.deliveryFee) : "Gratuit"}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
        </dl>
      </section>

      <section className="mt-10 grid gap-6 sm:grid-cols-2">
        <div className="card p-5 text-sm">
          <p className="eyebrow mb-2">{order.address.startsWith("Retrait sur place") ? "Retrait" : "Livraison"}</p>
          <p>{order.firstName} {order.lastName}</p>
          <p>{order.address}</p>
          {order.landmark ? <p className="text-stone">{order.landmark}</p> : null}
          {order.address.startsWith("Retrait sur place") ? null : <p>{order.zoneName}</p>}
        </div>
        <div className="card p-5 text-sm">
          <p className="eyebrow mb-2">Paiement</p>
          <p>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</p>
          <p className="text-stone">{PAYMENT_STATUS_LABELS[order.paymentStatus]}</p>
        </div>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        {wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-outline">Une question ? WhatsApp</a> : null}
        <Link href="/boutique" className="btn-ghost">Continuer mes achats</Link>
      </div>
    </div>
  );
}

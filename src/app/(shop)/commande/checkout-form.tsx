"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { useCart } from "@/components/shop/cart-provider";
import { ProductImage } from "@/components/product-image";
import { formatPrice } from "@/lib/format";
import type { Quote } from "@/lib/pricing";
import type { PaymentOption } from "@/lib/payments";
import { placeOrderAction, quoteAction, type CheckoutState } from "../actions";

type Zone = { id: number; name: string; description: string; fee: number; delay: string; codAllowed: boolean; isPickup: boolean };
type Address = { id: number; label: string; address: string; landmark: string; zoneId: number | null };

export function CheckoutForm({ zones, payments, customer, addresses }: {
  zones: Zone[];
  payments: PaymentOption[];
  customer: { firstName: string; lastName: string; phone: string; email: string } | null;
  addresses: Address[];
}) {
  const { items, ready, clear } = useCart();
  const router = useRouter();
  const first = addresses[0];
  const [zoneId, setZoneId] = useState<number | null>(first?.zoneId ?? null);
  const [address, setAddress] = useState(first?.address ?? "");
  const [landmark, setLandmark] = useState(first?.landmark ?? "");
  const [promo, setPromo] = useState("");
  const [appliedPromo, setAppliedPromo] = useState("");
  const [method, setMethod] = useState<string>("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loadingQuote, startQuote] = useTransition();
  const [state, action, submitting] = useActionState<CheckoutState, FormData>(placeOrderAction, null);

  const cartInput = useMemo(() => items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })), [items]);

  useEffect(() => {
    if (!ready || !cartInput.length) return;
    startQuote(async () => setQuote(await quoteAction(cartInput, zoneId, appliedPromo || null)));
  }, [ready, cartInput, zoneId, appliedPromo]);

  useEffect(() => {
    if (state?.ok) {
      clear();
      router.replace(`/suivi/${state.token}?nouvelle=1`);
    }
  }, [state, clear, router]);

  const zone = zones.find((z) => z.id === zoneId) ?? null;
  const available = payments.filter((p) => p.method !== "cod" || !zone || zone.codAllowed);
  const fe = state && !state.ok ? state.fieldErrors ?? {} : {};

  if (!ready) return <div className="container-page py-20" />;
  if (!items.length && !state?.ok) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="font-serif text-3xl">Votre panier est vide</h1>
        <Link href="/boutique" className="btn-primary mt-6">Découvrir nos jus</Link>
      </div>
    );
  }

  const err = (k: string) => (fe[k] ? <p className="mt-1 text-sm text-danger">{fe[k]}</p> : null);

  return (
    <div className="container-page pt-10">
      <h1 className="font-serif text-4xl">Finaliser la commande</h1>
      {!customer ? (
        <p className="mt-3 text-sm text-stone">
          Pas besoin de compte pour commander. Vous avez déjà un compte ? <Link href="/compte/connexion?next=/commande" className="underline">Connectez-vous</Link>.
        </p>
      ) : null}

      <form action={action} className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px]">
        <input type="hidden" name="items" value={JSON.stringify(cartInput)} />
        <input type="hidden" name="promoCode" value={appliedPromo} />
        <div className="space-y-10">
          <section>
            <h2 className="mb-4 font-serif text-2xl">Vos coordonnées</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="firstName">Prénom</label><input id="firstName" name="firstName" defaultValue={customer?.firstName} autoComplete="given-name" className="field" required />{err("firstName")}</div>
              <div><label className="label" htmlFor="lastName">Nom</label><input id="lastName" name="lastName" defaultValue={customer?.lastName} autoComplete="family-name" className="field" required />{err("lastName")}</div>
              <div><label className="label" htmlFor="phone">Téléphone (WhatsApp de préférence)</label><input id="phone" name="phone" type="tel" inputMode="tel" defaultValue={customer?.phone} placeholder="77 123 45 67" autoComplete="tel" className="field" required />{err("phone")}</div>
              <div><label className="label" htmlFor="email">E-mail (facultatif)</label><input id="email" name="email" type="email" defaultValue={customer?.email} autoComplete="email" className="field" />{err("email")}</div>
            </div>
          </section>

          <section>
            <h2 className="mb-4 font-serif text-2xl">Livraison ou retrait</h2>
            {addresses.length > 1 ? (
              <select className="field mb-4" aria-label="Adresse enregistrée" onChange={(e) => {
                const a = addresses.find((x) => x.id === Number(e.target.value));
                if (a) { setAddress(a.address); setLandmark(a.landmark); setZoneId(a.zoneId); }
              }}>
                {addresses.map((a) => <option key={a.id} value={a.id}>{a.label} : {a.address}</option>)}
              </select>
            ) : null}
            <div className="space-y-3">
              {zones.map((z) => (
                <label key={z.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${zoneId === z.id ? "border-forest bg-white ring-1 ring-forest" : "border-line"}`}>
                  <input type="radio" name="zoneId" value={z.id} checked={zoneId === z.id} onChange={() => setZoneId(z.id)} className="mt-1 accent-[#063f0d]" />
                  <span className="flex-1">
                    <span className="flex justify-between gap-3 font-medium"><span>{z.name}</span><span>{z.fee ? formatPrice(z.fee) : "Gratuit"}</span></span>
                    {z.description || z.delay ? <span className="mt-0.5 block text-sm text-stone">{[z.description, z.delay].filter(Boolean).join(" · ")}</span> : null}
                  </span>
                </label>
              ))}
              {!zones.length ? <p className="text-sm text-danger">Aucune zone de livraison n&apos;est encore configurée.</p> : null}
              {err("zoneId")}
            </div>
            {zone?.isPickup ? (
              <div className="mt-4 rounded-xl bg-sand p-4 text-sm">
                <input type="hidden" name="address" value="Retrait sur place" />
                <p className="font-medium text-forest">Retrait sur place</p>
                <p className="mt-1 text-stone">{zone.description || "Nous vous contactons pour convenir de l'heure de retrait."}</p>
                <label className="label mt-4" htmlFor="note">Un mot pour nous (facultatif)</label>
                <textarea id="note" name="note" rows={2} placeholder="Ex. : je passe vers 18 h" className="field" />
              </div>
            ) : (
            <div className="mt-4 grid gap-4">
              <div><label className="label" htmlFor="address">Adresse (quartier, rue, numéro)</label><input id="address" name="address" value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" className="field" required />{err("address")}</div>
              <div><label className="label" htmlFor="landmark">Point de repère (facultatif)</label><input id="landmark" name="landmark" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Ex. : près de la pharmacie, immeuble bleu" className="field" /></div>
              <div><label className="label" htmlFor="note">Instructions pour la livraison (facultatif)</label><textarea id="note" name="note" rows={2} className="field" /></div>
            </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 font-serif text-2xl">Paiement</h2>
            <div className="space-y-3">
              {available.map((p) => (
                <label key={p.method} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${method === p.method ? "border-forest bg-white ring-1 ring-forest" : "border-line"}`}>
                  <input type="radio" name="paymentMethod" value={p.method} checked={method === p.method} onChange={() => setMethod(p.method)} className="mt-1 accent-[#063f0d]" />
                  <span><span className="font-medium">{p.label}</span><span className="mt-0.5 block text-sm text-stone">{p.description}</span></span>
                </label>
              ))}
              {err("paymentMethod")}
            </div>
          </section>
        </div>

        <aside className="h-fit space-y-5 lg:sticky lg:top-28">
          <div className="card p-6">
            <h2 className="mb-4 font-serif text-xl">Récapitulatif</h2>
            <ul className="space-y-4">
              {(quote?.lines ?? []).map((l) => (
                <li key={l.variantId} className="flex gap-3">
                  <div className="relative h-16 w-13 shrink-0 overflow-hidden rounded-lg bg-sand">
                    {l.image ? <ProductImage src={l.image} alt="" fill sizes="52px" className="object-cover" /> : null}
                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[11px] text-cream">{l.quantity}</span>
                  </div>
                  <div className="flex-1 text-sm"><p className="font-medium">{l.productName}</p><p className="text-stone">{l.size}</p></div>
                  <span className="text-sm">{formatPrice(l.lineTotal)}</span>
                </li>
              ))}
            </ul>
            {quote?.issues.length ? <div className="mt-4 rounded-lg bg-accent/10 p-3 text-sm">{quote.issues.map((m) => <p key={m}>{m}</p>)}<Link href="/panier" className="underline">Revoir le panier</Link></div> : null}

            <div className="mt-5 flex gap-2">
              <input value={promo} onChange={(e) => setPromo(e.target.value.toUpperCase())} placeholder="Code promo" aria-label="Code promo" className="field py-2" />
              <button type="button" className="btn-outline px-4 py-2" onClick={() => setAppliedPromo(promo.trim())}>Appliquer</button>
            </div>
            {appliedPromo && quote?.promoError ? <p className="mt-2 text-sm text-danger">{quote.promoError}</p> : null}
            {quote?.promo ? <p className="mt-2 text-sm text-success">Code {quote.promo.code} appliqué.</p> : null}

            <dl className={`mt-5 space-y-2 border-t border-line pt-4 text-sm ${loadingQuote ? "opacity-60" : ""}`}>
              <div className="flex justify-between"><dt>Sous-total</dt><dd>{formatPrice(quote?.subtotal ?? 0)}</dd></div>
              {quote?.discount ? <div className="flex justify-between text-success"><dt>Remise</dt><dd>-{formatPrice(quote.discount)}</dd></div> : null}
              <div className="flex justify-between"><dt>{zone?.isPickup ? "Retrait" : "Livraison"}</dt><dd>{zone ? ((quote?.deliveryFee ?? zone.fee) ? formatPrice(quote?.deliveryFee ?? zone.fee) : "Gratuit") : "Choisissez une option"}</dd></div>
              <div className="flex justify-between border-t border-line pt-3 text-base font-semibold"><dt>Total</dt><dd>{formatPrice(quote?.total ?? 0)}</dd></div>
            </dl>
          </div>

          {state && !state.ok ? (
            <div role="alert" className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">{state.errors.map((m) => <p key={m}>{m}</p>)}</div>
          ) : null}

          <button type="submit" disabled={submitting || !quote?.lines.length || !zoneId || !method} className="btn-primary w-full py-4 text-base">
            {submitting ? <><Loader2 className="animate-spin" size={18} /> Enregistrement…</> : `Valider la commande${quote ? ` · ${formatPrice(quote.total)}` : ""}`}
          </button>
          <p className="text-center text-xs text-stone">En validant, vous acceptez nos <Link href="/cgv" className="underline">conditions de vente</Link>.</p>
        </aside>
      </form>
    </div>
  );
}

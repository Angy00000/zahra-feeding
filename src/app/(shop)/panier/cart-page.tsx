"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { useCart } from "@/components/shop/cart-provider";
import { ProductImage } from "@/components/product-image";
import { formatPrice } from "@/lib/format";
import { quoteAction } from "../actions";

export function CartPage() {
  const { items, ready, setQuantity, remove, replace } = useCart();
  const [issues, setIssues] = useState<string[]>([]);
  const [synced, setSynced] = useState(false);

  // Vérifie prix et stock auprès du serveur à l'ouverture du panier.
  useEffect(() => {
    if (!ready || synced) return;
    if (!items.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- panier vide : rien à vérifier
      setSynced(true);
      return;
    }
    quoteAction(items.map((i) => ({ variantId: i.variantId, quantity: i.quantity }))).then((q) => {
      replace(q.lines.map((l) => ({
        variantId: l.variantId, quantity: l.quantity, productName: l.productName, slug: l.slug,
        size: l.size, color: l.color, price: l.unitPrice, image: l.image,
      })));
      setIssues(q.issues);
      setSynced(true);
    });
  }, [ready, synced, items, replace]);

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);

  if (!ready) return <div className="container-page py-20" />;

  return (
    <div className="container-page pt-10">
      <h1 className="font-serif text-4xl">Votre panier</h1>
      {issues.length ? (
        <div className="mt-6 rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm">
          {issues.map((m) => <p key={m}>{m}</p>)}
        </div>
      ) : null}
      {!items.length ? (
        <div className="mt-16 text-center">
          <p className="text-stone">Votre panier est vide pour le moment.</p>
          <Link href="/boutique" className="btn-primary mt-6">Découvrir nos jus</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]">
          <ul className="divide-y divide-line border-y border-line">
            {items.map((i) => (
              <li key={i.variantId} className="flex gap-4 py-5">
                <Link href={`/produit/${i.slug}`} className="relative h-32 w-26 shrink-0 overflow-hidden rounded-xl bg-sand">
                  {i.image ? <ProductImage src={i.image} alt={i.productName} fill sizes="104px" className="object-cover" /> : null}
                </Link>
                <div className="flex flex-1 flex-col">
                  <div className="flex justify-between gap-3">
                    <div>
                      <Link href={`/produit/${i.slug}`} className="font-medium hover:underline">{i.productName}</Link>
                      <p className="mt-1 text-sm text-stone">Format {i.size}</p>
                      <p className="mt-1 text-sm">{formatPrice(i.price)}</p>
                    </div>
                    <button onClick={() => remove(i.variantId)} className="h-fit text-stone hover:text-ink" aria-label={`Retirer ${i.productName}`}><X size={18} /></button>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="flex items-center rounded-full border border-line bg-white">
                      <button className="p-2.5" onClick={() => setQuantity(i.variantId, i.quantity - 1)} aria-label="Moins"><Minus size={14} /></button>
                      <span className="w-7 text-center text-sm">{i.quantity}</span>
                      <button className="p-2.5" onClick={() => setQuantity(i.variantId, i.quantity + 1)} aria-label="Plus"><Plus size={14} /></button>
                    </div>
                    <span className="font-semibold">{formatPrice(i.price * i.quantity)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <aside className="card h-fit space-y-4 p-6">
            <div className="flex justify-between"><span>Sous-total</span><span className="font-semibold">{formatPrice(subtotal)}</span></div>
            <p className="text-sm text-stone">La livraison et les codes promo s&apos;ajoutent à l&apos;étape suivante.</p>
            <Link href="/commande" className="btn-primary w-full">Passer la commande</Link>
            <Link href="/boutique" className="btn-ghost w-full">Continuer mes achats</Link>
          </aside>
        </div>
      )}
    </div>
  );
}

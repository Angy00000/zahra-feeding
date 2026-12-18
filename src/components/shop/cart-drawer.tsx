"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Minus, Plus, X } from "lucide-react";
import { useCart } from "./cart-provider";
import { ProductImage } from "@/components/product-image";
import { formatPrice } from "@/lib/format";

export function CartDrawer() {
  const { items, open, setOpen, setQuantity, remove, subtotal } = useCart();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div className={`absolute inset-0 bg-ink/40 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} onClick={() => setOpen(false)} />
      <aside
        role="dialog" aria-label="Panier"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl transition-transform duration-300 ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-serif text-xl">Votre panier</h2>
          <button className="btn-ghost" onClick={() => setOpen(false)} aria-label="Fermer le panier"><X size={20} /></button>
        </div>
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <p className="text-stone">Votre panier est vide pour le moment.</p>
            <Link href="/boutique" className="btn-primary" onClick={() => setOpen(false)}>Découvrir nos jus</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {items.map((i) => (
                <li key={i.variantId} className="flex gap-4 py-4">
                  <Link href={`/produit/${i.slug}`} onClick={() => setOpen(false)} className="relative h-28 w-22 shrink-0 overflow-hidden rounded-lg bg-sand">
                    {i.image ? <ProductImage src={i.image} alt={i.productName} fill sizes="88px" className="object-cover" /> : null}
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <p className="font-medium leading-tight">{i.productName}</p>
                      <button onClick={() => remove(i.variantId)} className="text-stone hover:text-ink" aria-label={`Retirer ${i.productName}`}><X size={16} /></button>
                    </div>
                    <p className="mt-1 text-sm text-stone">Format {i.size}</p>
                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-line">
                        <button className="p-2" onClick={() => setQuantity(i.variantId, i.quantity - 1)} aria-label="Retirer un"><Minus size={14} /></button>
                        <span className="w-6 text-center text-sm">{i.quantity}</span>
                        <button className="p-2" onClick={() => setQuantity(i.variantId, i.quantity + 1)} aria-label="Ajouter un"><Plus size={14} /></button>
                      </div>
                      <span className="text-sm font-semibold">{formatPrice(i.price * i.quantity)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-line p-5">
              <div className="flex justify-between text-base">
                <span>Sous-total</span>
                <span className="font-semibold">{formatPrice(subtotal)}</span>
              </div>
              <p className="text-xs text-stone">Frais de livraison calculés à l&apos;étape suivante, selon votre zone.</p>
              <Link href="/commande" onClick={() => setOpen(false)} className="btn-primary w-full">Passer la commande</Link>
              <Link href="/panier" onClick={() => setOpen(false)} className="btn-ghost w-full">Voir le panier</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

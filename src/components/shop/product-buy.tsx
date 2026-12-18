"use client";

import { useMemo, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { useCart } from "./cart-provider";
import { ProductGallery, type GalleryImage } from "./product-gallery";
import { Price } from "./price";
import { formatPrice } from "@/lib/format";

export type BuyVariant = { id: number; size: string; color: string; colorHex: string; stock: number; price: number | null };

export function ProductBuy({
  product, variants, images, children,
}: {
  product: { name: string; slug: string; price: number; compareAtPrice: number | null };
  variants: BuyVariant[];
  images: GalleryImage[];
  children?: React.ReactNode;
}) {
  const { add } = useCart();
  const colors = useMemo(() => {
    const m = new Map<string, string>();
    variants.forEach((v) => !m.has(v.color) && m.set(v.color, v.colorHex));
    return [...m].map(([name, hex]) => ({ name, hex }));
  }, [variants]);
  const sizes = useMemo(() => [...new Set(variants.map((v) => v.size))], [variants]);

  const firstInStock = variants.find((v) => v.stock > 0);
  const [color, setColor] = useState<string | null>(firstInStock?.color ?? colors[0]?.name ?? null);
  const [size, setSize] = useState<string | null>(firstInStock?.size ?? (sizes.length === 1 ? sizes[0] : null));
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  const variant = variants.find((v) => v.color === color && v.size === size) ?? null;
  const price = variant?.price ?? product.price;
  const stockFor = (s: string) => variants.find((v) => v.color === color && v.size === s)?.stock ?? 0;
  const soldOut = variants.every((v) => v.stock <= 0);

  const onAdd = () => {
    if (!size) return setError("Choisissez un format.");
    if (!variant || variant.stock <= 0) return setError("Ce format n'est pas disponible pour le moment.");
    setError("");
    const img = images.find((i) => i.color === variant.color) ?? images[0];
    add({
      variantId: variant.id, quantity: Math.min(qty, variant.stock), productName: product.name, slug: product.slug,
      size: variant.size, color: variant.color, price, image: img?.url ?? null,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
      <ProductGallery images={images} color={color} name={product.name} />
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h1 className="font-serif text-3xl leading-tight sm:text-4xl">{product.name}</h1>
        <Price price={price} compareAt={variant?.price ? null : product.compareAtPrice} className="mt-3 text-lg" />

        {colors.length > 1 ? (
          <div className="mt-8">
            <p className="mb-3 text-sm"><span className="font-medium">Variante :</span> {color}</p>
            <div className="flex flex-wrap gap-3">
              {colors.map((c) => (
                <button key={c.name} onClick={() => { setColor(c.name); setError(""); }} aria-label={c.name} aria-pressed={color === c.name}
                  className={`h-10 w-10 rounded-full border-2 p-0.5 ${color === c.name ? "border-ink" : "border-transparent"}`}>
                  <span className="block h-full w-full rounded-full border border-line" style={{ backgroundColor: c.hex }} />
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between text-sm">
            <span><span className="font-medium">Format :</span> {size ?? "choisissez"}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => {
              const st = stockFor(s);
              return (
                <button key={s} onClick={() => { setSize(s); setError(""); }} disabled={st <= 0} aria-pressed={size === s}
                  className={`min-w-16 rounded-2xl border px-5 py-3 text-sm font-medium transition ${size === s ? "border-forest bg-forest text-white" : "border-line bg-white hover:border-forest"} disabled:cursor-not-allowed disabled:text-stone/60 disabled:line-through`}>
                  <span className="block">{s}</span>
                  <span className={`block text-xs ${size === s ? "text-white/80" : "text-stone"}`}>{formatPrice(variants.find((v) => v.color === color && v.size === s)?.price ?? product.price)}</span>
                </button>
              );
            })}
          </div>
          {variant && variant.stock > 0 && variant.stock <= 3 ? (
            <p className="mt-3 text-sm text-accent">Plus que {variant.stock} disponible{variant.stock > 1 ? "s" : ""}</p>
          ) : null}
        </div>

        <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-line bg-white p-4 sm:static sm:mt-8 sm:border-0 sm:bg-transparent sm:p-0">
          <div className="flex items-center rounded-full border border-line bg-white">
            <button className="p-3" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Moins"><Minus size={16} /></button>
            <span className="w-6 text-center">{qty}</span>
            <button className="p-3" onClick={() => setQty((q) => Math.min(variant?.stock || 10, q + 1, 20))} aria-label="Plus"><Plus size={16} /></button>
          </div>
          <button onClick={onAdd} disabled={soldOut} className="btn-primary flex-1">
            {soldOut ? "Bientôt disponible" : added ? <><Check size={18} /> Ajouté</> : "Ajouter au panier"}
          </button>
        </div>
        {error ? <p className="mt-3 text-sm text-danger" role="alert">{error}</p> : null}
        <div className="mt-10">{children}</div>
      </div>
    </div>
  );
}

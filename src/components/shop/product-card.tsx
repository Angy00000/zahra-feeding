import Link from "next/link";
import { ProductImage } from "@/components/product-image";
import { Price } from "./price";
import type { ProductCard as Card } from "@/lib/catalog";

export function ProductCard({ product, priority = false }: { product: Card; priority?: boolean }) {
  const promo = product.compareAtPrice && product.compareAtPrice > product.price;
  return (
    <Link href={`/produit/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-sand ring-1 ring-line/60 transition group-hover:shadow-xl group-hover:shadow-forest/10">
        {product.image ? (
          <>
            <ProductImage
              src={product.image} alt={product.imageAlt} fill priority={priority}
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              className="object-cover transition duration-500 group-hover:scale-[1.03]"
            />
            {product.secondImage ? (
              <ProductImage
                src={product.secondImage} alt="" fill sizes="(min-width: 1024px) 25vw, 33vw"
                className="hidden object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:block"
              />
            ) : null}
          </>
        ) : null}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {product.isNew ? <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-forest">Nouveau</span> : null}
          {promo ? <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-cream">Promo</span> : null}
        </div>
        {!product.inStock ? (
          <span className="absolute inset-x-3 bottom-3 rounded-full bg-white/90 py-1.5 text-center text-xs font-semibold text-forest backdrop-blur">Bientôt disponible</span>
        ) : null}
      </div>
      <div className="mt-3 space-y-1 px-0.5">
        <h3 className="font-serif text-lg leading-snug group-hover:text-accent sm:text-xl">{product.name}</h3>
        <p className="text-sm text-stone">Dès <Price price={product.price} compareAt={product.compareAtPrice} className="text-sm text-ink" /></p>
        {product.colors.length > 1 ? (
          <div className="flex gap-1.5 pt-1">
            {product.colors.slice(0, 5).map((c) => (
              <span key={c.name} title={c.name} className="h-3.5 w-3.5 rounded-full border border-line" style={{ backgroundColor: c.hex }} />
            ))}
          </div>
        ) : null}
      </div>
    </Link>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Truck, Snowflake } from "lucide-react";
import { getProductBySlug, getRelated } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { ProductBuy } from "@/components/shop/product-buy";
import { ProductCard } from "@/components/shop/product-card";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return {};
  const img = p.images.find((i) => !i.url.endsWith(".svg"))?.url;
  const description = p.description.slice(0, 160) || `${p.name} par Zahra's Feeding.`;
  return {
    title: p.name,
    description,
    alternates: { canonical: `/produit/${p.slug}` },
    openGraph: { title: p.name, description, images: img ? [{ url: img }] : undefined },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();
  const [related, settings] = await Promise.all([getRelated(p.id, p.category?.slug ?? null), getSettings()]);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const share = `https://wa.me/?text=${encodeURIComponent(`${p.name} chez Zahra's Feeding : ${siteUrl}/produit/${p.slug}`)}`;
  const inStock = p.variants.some((v) => v.stock > 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: p.images.map((i) => (i.url.startsWith("http") ? i.url : `${siteUrl}${i.url}`)),
    brand: { "@type": "Brand", name: "Zahra's Feeding" },
    offers: {
      "@type": "Offer",
      priceCurrency: "XOF",
      price: p.price,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${siteUrl}/produit/${p.slug}`,
    },
  };

  return (
    <div className="container-page pb-28 pt-6 sm:pb-0">
      <nav className="mb-6 flex items-center gap-1 text-xs text-stone" aria-label="Fil d'Ariane">
        <Link href="/">Accueil</Link><ChevronRight size={12} />
        {p.category ? <><Link href={`/categorie/${p.category.slug}`}>{p.category.name}</Link><ChevronRight size={12} /></> : <><Link href="/boutique">Nos jus</Link><ChevronRight size={12} /></>}
        <span className="truncate text-ink">{p.name}</span>
      </nav>

      <ProductBuy
        product={{ name: p.name, slug: p.slug, price: p.price, compareAtPrice: p.compareAtPrice }}
        variants={p.variants.map((v) => ({ id: v.id, size: v.size, color: v.color, colorHex: v.colorHex, stock: v.stock, price: v.price }))}
        images={p.images.map((i) => ({ url: i.url, alt: i.alt, color: i.color }))}
      >
        {p.description ? <p className="whitespace-pre-line leading-relaxed text-ink/85">{p.description}</p> : null}
        <div className="mt-8 divide-y divide-line border-y border-line">
          {p.details ? (
            <details className="group py-4" open>
              <summary className="flex cursor-pointer list-none items-center justify-between font-medium">Ingrédients et conservation<ChevronRight size={16} className="transition group-open:rotate-90" /></summary>
              <p className="mt-3 whitespace-pre-line text-sm text-stone">{p.details}</p>
            </details>
          ) : null}
          <details className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between font-medium">Livraison et retrait<ChevronRight size={16} className="transition group-open:rotate-90" /></summary>
            <div className="mt-3 space-y-3 text-sm text-stone">
              <p className="flex gap-2"><Truck size={16} className="mt-0.5 shrink-0" />Livraison à Dakar selon votre zone, ou retrait sur place aux Parcelles Assainies. Le tarif s&apos;affiche avant de valider la commande.</p>
              <p className="flex gap-2"><Snowflake size={16} className="mt-0.5 shrink-0" />{settings.returnsText}</p>
            </div>
          </details>
        </div>
        <a href={share} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex text-sm underline">Partager sur WhatsApp</a>
      </ProductBuy>

      {related.length ? (
        <section className="mt-24">
          <h2 className="mb-8 font-serif text-3xl">Vous aimerez aussi</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
            {related.map((r) => <ProductCard key={r.id} product={r} />)}
          </div>
        </section>
      ) : null}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}

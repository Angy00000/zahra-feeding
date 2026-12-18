import Link from "next/link";
import { Suspense } from "react";
import { getFacets, listProducts } from "@/lib/catalog";
import { ProductCard } from "./product-card";
import { FilterBar, FilterPanel } from "./filters";

export type SearchParams = Record<string, string | string[] | undefined>;

const PER_PAGE = 24;
const all = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const num = (v: string | undefined) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

export async function CatalogView({ searchParams, category, title, intro }: { searchParams: SearchParams; category?: string; title: string; intro?: string }) {
  const page = Math.max(1, num(one(searchParams.page)) ?? 1);
  const tri = one(searchParams.tri);
  const q = one(searchParams.q)?.slice(0, 80);
  const [{ items, total }, facets] = await Promise.all([
    listProducts({
      category, q,
      sizes: all(searchParams.taille).slice(0, 10),
      colors: all(searchParams.couleur).slice(0, 10),
      min: num(one(searchParams.min)), max: num(one(searchParams.max)),
      promo: one(searchParams.promo) === "1",
      isNew: one(searchParams.nouveau) === "1",
      sort: tri === "prix-croissant" ? "price_asc" : tri === "prix-decroissant" ? "price_desc" : "recent",
      limit: PER_PAGE, offset: (page - 1) * PER_PAGE,
    }),
    getFacets(),
  ]);
  const pages = Math.ceil(total / PER_PAGE);
  const pageHref = (n: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) for (const x of all(v)) if (k !== "page") p.append(k, x);
    if (n > 1) p.set("page", String(n));
    return `?${p}`;
  };

  return (
    <div className="container-page pt-10">
      <div className="mb-8">
        <h1 className="font-serif text-4xl text-forest sm:text-5xl">{q ? `Résultats pour « ${q} »` : title}</h1>
        {intro && !q ? <p className="mt-3 max-w-2xl text-stone">{intro}</p> : null}
      </div>
      <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <Suspense><FilterPanel facets={facets} /></Suspense>
        </aside>
        <div>
          <Suspense><FilterBar facets={facets} total={total} /></Suspense>
          {items.length ? (
            <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3">
              {items.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
            </div>
          ) : (
            <div className="mt-16 text-center">
              <p className="text-stone">Aucun produit ne correspond à votre recherche.</p>
              <Link href="/boutique" className="btn-outline mt-6">Voir tous nos jus</Link>
            </div>
          )}
          {pages > 1 ? (
            <nav className="mt-12 flex justify-center gap-2" aria-label="Pages">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={pageHref(n)} aria-current={n === page ? "page" : undefined}
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm ${n === page ? "bg-ink text-cream" : "border border-line hover:border-ink"}`}>{n}</Link>
              ))}
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}

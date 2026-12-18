import Link from "next/link";
import { asc, desc, ilike, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatPrice } from "@/lib/format";
import { ProductImage } from "@/components/product-image";
import { togglePublishedAction } from "../../actions";

// Référence explicite à la ligne produit dans les sous-requêtes (évite toute ambiguïté avec les colonnes « id »).
const PID = sql.raw('"products"."id"');

export const metadata = { title: "Produits" };

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const p = schema.products;
  const rows = await db.select({
    id: p.id, name: p.name, slug: p.slug, price: p.price, compareAtPrice: p.compareAtPrice, published: p.published, isDemo: p.isDemo,
    stock: sql<number>`coalesce((select sum(stock) from variants v where v.product_id = ${PID} and v.active), 0)::int`,
    variants: sql<number>`(select count(*) from variants v where v.product_id = ${PID} and v.active)::int`,
    image: sql<string | null>`(select url from product_images i where i.product_id = ${PID} order by position, id limit 1)`,
    category: sql<string | null>`(select name from categories c where c.id = "products"."category_id")`,
  }).from(p).where(q ? ilike(p.name, `%${q}%`) : undefined).orderBy(desc(p.createdAt), asc(p.name));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl">Produits et stock</h1>
        <Link href="/admin/produits/nouveau" className="btn-primary">Ajouter un produit</Link>
      </div>
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Rechercher un produit" className="field max-w-md" /><button className="btn-outline">Rechercher</button></form>
      <div className="card overflow-hidden">
        {rows.length ? (
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center gap-4 p-3">
                <div className="relative h-16 w-13 shrink-0 overflow-hidden rounded-lg bg-sand">{r.image ? <ProductImage src={r.image} alt="" fill sizes="52px" className="object-cover" /> : null}</div>
                <Link href={`/admin/produits/${r.id}`} className="min-w-0 flex-1">
                  <p className="truncate font-medium hover:underline">{r.name}{r.isDemo ? <span className="ml-2 rounded bg-sand px-1.5 py-0.5 text-xs text-stone">démo</span> : null}</p>
                  <p className="text-sm text-stone">{r.category ?? "Sans catégorie"} · {formatPrice(r.price)} · {r.variants} variante(s)</p>
                </Link>
                <span className={`text-sm ${r.stock === 0 ? "font-semibold text-danger" : ""}`}>{r.stock} en stock</span>
                <form action={togglePublishedAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <button className={`rounded-full px-3 py-1 text-xs font-semibold ${r.published ? "bg-emerald-100 text-emerald-900" : "bg-stone-200 text-stone-700"}`} title="Cliquer pour changer">
                    {r.published ? "En ligne" : "Masqué"}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : <p className="p-6 text-sm text-stone">Aucun produit. Commencez par en ajouter un.</p>}
      </div>
    </div>
  );
}

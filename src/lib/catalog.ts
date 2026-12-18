import "server-only";
import { and, asc, desc, eq, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";

// Référence explicite à la ligne produit dans les sous-requêtes (évite toute ambiguïté avec les colonnes « id »).
const PID = sql.raw('"products"."id"');

const { products: p, variants: v, productImages: img, categories: c } = schema;

export type ProductCard = {
  id: number;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  isNew: boolean;
  image: string | null;
  imageAlt: string;
  secondImage: string | null;
  inStock: boolean;
  colors: { name: string; hex: string }[];
};

export type ProductFilters = {
  category?: string;
  q?: string;
  sizes?: string[];
  colors?: string[];
  min?: number;
  max?: number;
  promo?: boolean;
  isNew?: boolean;
  featured?: boolean;
  sort?: "recent" | "price_asc" | "price_desc";
  limit?: number;
  offset?: number;
};

export async function getCategories() {
  return db.select().from(c).where(eq(c.active, true)).orderBy(asc(c.position), asc(c.name));
}

export async function getCategoryBySlug(slug: string) {
  const [row] = await db.select().from(c).where(and(eq(c.slug, slug), eq(c.active, true)));
  return row ?? null;
}

export async function listProducts(f: ProductFilters = {}): Promise<{ items: ProductCard[]; total: number }> {
  const where: SQL[] = [eq(p.published, true)];

  if (f.category) {
    const cat = await getCategoryBySlug(f.category);
    if (!cat) return { items: [], total: 0 };
    where.push(sql`(${p.categoryId} = ${cat.id} or ${p.categoryId} in (select id from categories where parent_id = ${cat.id}))`);
  }
  if (f.q) {
    const like = `%${f.q.trim().toLowerCase()}%`;
    where.push(sql`(lower(${p.name}) like ${like} or lower(${p.description}) like ${like})`);
  }
  if (f.sizes?.length) {
    where.push(sql`exists (select 1 from variants vv where vv.product_id = ${PID} and vv.active and vv.stock > 0 and vv.size in (${sql.join(f.sizes.map((s) => sql`${s}`), sql`, `)}))`);
  }
  if (f.colors?.length) {
    where.push(sql`exists (select 1 from variants vv where vv.product_id = ${PID} and vv.active and vv.color in (${sql.join(f.colors.map((s) => sql`${s}`), sql`, `)}))`);
  }
  if (typeof f.min === "number") where.push(sql`${p.price} >= ${f.min}`);
  if (typeof f.max === "number") where.push(sql`${p.price} <= ${f.max}`);
  if (f.promo) where.push(sql`${p.compareAtPrice} is not null and ${p.compareAtPrice} > ${p.price}`);
  if (f.isNew) where.push(eq(p.isNew, true));
  if (f.featured) where.push(eq(p.isFeatured, true));

  const order =
    f.sort === "price_asc" ? [asc(p.price)] :
    f.sort === "price_desc" ? [desc(p.price)] :
    [desc(p.createdAt), desc(p.id)];

  const cond = and(...where);
  const rows = await db.select({
    id: p.id, name: p.name, slug: p.slug, price: p.price, compareAtPrice: p.compareAtPrice, isNew: p.isNew,
    images: sql<{ url: string; alt: string }[] | null>`(select json_agg(json_build_object('url', i.url, 'alt', i.alt) order by i.position, i.id) from product_images i where i.product_id = ${PID})`,
    stock: sql<number>`coalesce((select sum(vv.stock) from variants vv where vv.product_id = ${PID} and vv.active), 0)::int`,
    colors: sql<{ name: string; hex: string }[] | null>`(select json_agg(distinct jsonb_build_object('name', vv.color, 'hex', vv.color_hex)) from variants vv where vv.product_id = ${PID} and vv.active)`,
  }).from(p).where(cond).orderBy(...order).limit(f.limit ?? 24).offset(f.offset ?? 0);

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(p).where(cond);

  return {
    total,
    items: rows.map((r) => ({
      id: r.id, name: r.name, slug: r.slug, price: r.price, compareAtPrice: r.compareAtPrice, isNew: r.isNew,
      image: r.images?.[0]?.url ?? null,
      imageAlt: r.images?.[0]?.alt || r.name,
      secondImage: r.images?.[1]?.url ?? null,
      inStock: r.stock > 0,
      colors: r.colors ?? [],
    })),
  };
}

export async function getFacets() {
  const rows = await db.selectDistinct({ size: v.size, color: v.color, hex: v.colorHex }).from(v)
    .innerJoin(p, eq(p.id, v.productId))
    .where(and(eq(p.published, true), eq(v.active, true)));
  const sizes = [...new Set(rows.map((r) => r.size))].sort(sortSizes);
  const colorMap = new Map<string, string>();
  for (const r of rows) if (!colorMap.has(r.color)) colorMap.set(r.color, r.hex);
  return { sizes, colors: [...colorMap].map(([name, hex]) => ({ name, hex })) };
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "TU"];
/** Volume en millilitres d'un format comme « 25 cl », « 1 L » ou « 500 ml », sinon null. */
function volumeMl(s: string) {
  const m = s.trim().toLowerCase().replace(",", ".").match(/^(\d+(?:\.\d+)?)\s*(ml|cl|l|litres?)$/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return m[2] === "ml" ? n : m[2] === "cl" ? n * 10 : n * 1000;
}

export function sortSizes(a: string, b: string) {
  const va = volumeMl(a), vb = volumeMl(b);
  if (va !== null && vb !== null) return va - vb;
  const ia = SIZE_ORDER.indexOf(a.toUpperCase());
  const ib = SIZE_ORDER.indexOf(b.toUpperCase());
  if (ia !== -1 && ib !== -1) return ia - ib;
  const na = parseFloat(a), nb = parseFloat(b);
  if (!isNaN(na) && !isNaN(nb)) return na - nb;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  return a.localeCompare(b, "fr");
}

export async function getProductBySlug(slug: string, { includeUnpublished = false } = {}) {
  const [prod] = await db.select().from(p).where(
    includeUnpublished ? eq(p.slug, slug) : and(eq(p.slug, slug), eq(p.published, true)),
  );
  if (!prod) return null;
  const [images, vars, cat] = await Promise.all([
    db.select().from(img).where(eq(img.productId, prod.id)).orderBy(asc(img.position), asc(img.id)),
    db.select().from(v).where(and(eq(v.productId, prod.id), eq(v.active, true))).orderBy(asc(v.id)),
    prod.categoryId ? db.select().from(c).where(eq(c.id, prod.categoryId)).then((r) => r[0] ?? null) : Promise.resolve(null),
  ]);
  vars.sort((a, b) => sortSizes(a.size, b.size));
  return { ...prod, images, variants: vars, category: cat };
}

export async function getRelated(productId: number, categorySlug: string | null, limit = 4) {
  const same = categorySlug ? (await listProducts({ category: categorySlug, limit: limit + 1 })).items : [];
  let out = same.filter((x) => x.id !== productId);
  if (out.length < limit) {
    const recent = (await listProducts({ limit: limit + 4 })).items;
    for (const r of recent) if (r.id !== productId && !out.some((o) => o.id === r.id)) out.push(r);
  }
  out = out.slice(0, limit);
  return out;
}

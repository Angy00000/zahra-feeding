import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const [products, cats] = await Promise.all([
    db.select({ slug: schema.products.slug, updatedAt: schema.products.updatedAt }).from(schema.products).where(eq(schema.products.published, true)),
    db.select({ slug: schema.categories.slug }).from(schema.categories).where(eq(schema.categories.active, true)),
  ]);
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/boutique`, changeFrequency: "daily", priority: 0.9 },
    ...cats.map((c) => ({ url: `${base}/categorie/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${base}/produit/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...["contact", "livraison-retours", "a-propos"].map((p) => ({ url: `${base}/${p}`, priority: 0.4 })),
  ];
}

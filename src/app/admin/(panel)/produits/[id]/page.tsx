import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { ProductEditor } from "@/components/admin/product-editor";

export const metadata = { title: "Modifier le produit" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [p] = await db.select().from(schema.products).where(eq(schema.products.id, id));
  if (!p) notFound();
  const [images, variants, cats] = await Promise.all([
    db.select().from(schema.productImages).where(eq(schema.productImages.productId, id)).orderBy(asc(schema.productImages.position)),
    db.select().from(schema.variants).where(and(eq(schema.variants.productId, id), eq(schema.variants.active, true))).orderBy(asc(schema.variants.id)),
    db.select({ id: schema.categories.id, name: schema.categories.name }).from(schema.categories).orderBy(asc(schema.categories.position)),
  ]);
  return (
    <ProductEditor
      categories={cats}
      blobEnabled={Boolean(process.env.BLOB_READ_WRITE_TOKEN)}
      initial={{
        id: p.id, name: p.name, slug: p.slug, description: p.description, details: p.details, categoryId: p.categoryId,
        price: p.price, compareAtPrice: p.compareAtPrice, isNew: p.isNew, isFeatured: p.isFeatured, published: p.published,
        images: images.map((i) => ({ url: i.url, alt: i.alt, color: i.color })),
        variants: variants.map((v) => ({ id: v.id, size: v.size, color: v.color, colorHex: v.colorHex, sku: v.sku, stock: v.stock, price: v.price })),
      }}
    />
  );
}

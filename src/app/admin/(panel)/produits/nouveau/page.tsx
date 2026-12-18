import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { ProductEditor } from "@/components/admin/product-editor";

export const metadata = { title: "Nouveau produit" };

export default async function NewProduct() {
  const cats = await db.select({ id: schema.categories.id, name: schema.categories.name }).from(schema.categories).orderBy(asc(schema.categories.position));
  return <ProductEditor categories={cats} blobEnabled={Boolean(process.env.BLOB_READ_WRITE_TOKEN)} />;
}

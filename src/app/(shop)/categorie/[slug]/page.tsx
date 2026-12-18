import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView, type SearchParams } from "@/components/shop/catalog-view";
import { getCategoryBySlug } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cat = await getCategoryBySlug((await params).slug);
  return cat ? { title: cat.name, description: cat.description || `${cat.name} de Zahra's Feeding.` } : {};
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const cat = await getCategoryBySlug(slug);
  if (!cat) notFound();
  return <CatalogView searchParams={await searchParams} category={slug} title={cat.name} intro={cat.description} />;
}

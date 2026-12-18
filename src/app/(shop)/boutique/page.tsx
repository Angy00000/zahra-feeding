import type { Metadata } from "next";
import { CatalogView, type SearchParams } from "@/components/shop/catalog-view";

export const metadata: Metadata = { title: "Nos jus", description: "Tous les jus naturels de Zahra's Feeding : bissap, bouye, mangue et plus." };

export default async function BoutiquePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const title = sp.promo === "1" ? "Promotions" : sp.nouveau === "1" ? "Nouveautés" : "Nos jus naturels";
  return <CatalogView searchParams={sp} title={title} />;
}

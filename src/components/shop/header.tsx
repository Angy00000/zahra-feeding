import { getCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { HeaderClient } from "./header-client";

export async function Header() {
  const [cats, settings] = await Promise.all([getCategories(), getSettings()]);
  const top = cats.filter((c) => !c.parentId).map((c) => ({ name: c.name, slug: c.slug }));
  return <HeaderClient categories={top} announcement={settings.announcement} />;
}

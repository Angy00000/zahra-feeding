import { cache } from "react";
import { db, schema } from "@/db";

export const SETTING_DEFAULTS = {
  shopName: "Zahra's Feeding",
  tagline: "Jus naturels de fruits locaux, préparés à Dakar",
  announcement: "Livraison à Dakar ou retrait aux Parcelles Assainies, Unité 9",
  heroTitle: "Le goût vrai des fruits d'ici",
  heroSubtitle: "Bissap, bouye, mangue : des jus naturels préparés en petites quantités, avec une hygiène rigoureuse, aux Parcelles Assainies.",
  heroImage: "/visuels/hero.svg",
  whatsapp: "",
  contactEmail: "",
  contactPhone: "",
  address: "Parcelles Assainies, Unité 9, Dakar",
  instagram: "",
  tiktok: "",
  facebook: "",
  ownerNotifyPhone: "",
  ownerNotifyEmail: "",
  waveNumber: "",
  wavePaymentLink: "",
  orangeMoneyNumber: "",
  aboutText:
    "Zahra's Feeding est une entreprise dakaroise dirigée par Fatou Dieye depuis 2022.\n\nNos jus naturels sont préparés aux Parcelles Assainies, à partir de fruits locaux : bissap, bouye, mangue, et d'autres parfums au fil des saisons.\n\nFormée en agroalimentaire et en qualité, hygiène, sécurité et environnement (QHSE), Fatou applique à chaque lot les bonnes pratiques d'hygiène : sélection des fruits, eau adaptée, nettoyage du matériel, contrôle des températures et traçabilité de la production.\n\nNous produisons en petites quantités, pour vous servir des jus frais et réguliers.",
  returnsText:
    "Nos jus sont frais et préparés en petites quantités. Placez-les au réfrigérateur dès réception et consommez-les rapidement après ouverture. Un souci avec votre commande ? Écrivez-nous sur WhatsApp, nous trouvons une solution ensemble.",
} as const;

export type SettingKey = keyof typeof SETTING_DEFAULTS;
export type Settings = Record<SettingKey, string>;

export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await db.select().from(schema.settings);
  const out: Record<string, string> = { ...SETTING_DEFAULTS };
  for (const r of rows) if (r.key in SETTING_DEFAULTS) out[r.key] = r.value;
  return out as Settings;
});

export function whatsappLink(number: string, text?: string) {
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;
  const full = digits.length === 9 ? `221${digits}` : digits;
  return `https://wa.me/${full}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

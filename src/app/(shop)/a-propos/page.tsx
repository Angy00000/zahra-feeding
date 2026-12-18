import type { Metadata } from "next";
import Image from "next/image";
import { InfoPage } from "@/components/shop/info-page";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Notre histoire" };

export default async function Page() {
  const s = await getSettings();
  return (
    <InfoPage title="Notre histoire">
      <Image src="/logo.png" alt="Zahra's Feeding" width={180} height={180} className="mb-2" />
      <p className="whitespace-pre-line text-lg">{s.aboutText}</p>
    </InfoPage>
  );
}

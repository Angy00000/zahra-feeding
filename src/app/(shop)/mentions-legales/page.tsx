import type { Metadata } from "next";
import { InfoPage } from "@/components/shop/info-page";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Mentions légales" };

export default async function Page() {
  const s = await getSettings();
  return (
    <InfoPage title="Mentions légales">
      <h2>Éditeur du site</h2>
      <p>{s.shopName}<br />{s.address}<br />{s.contactEmail}</p>
      <h2>Hébergement</h2>
      <p>Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.</p>
      <h2>Propriété intellectuelle</h2>
      <p>Les textes, photos et le logo de {s.shopName} ne peuvent pas être réutilisés sans autorisation.</p>
    </InfoPage>
  );
}

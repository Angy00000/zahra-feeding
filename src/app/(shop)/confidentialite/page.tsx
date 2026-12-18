import type { Metadata } from "next";
import { InfoPage } from "@/components/shop/info-page";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Politique de confidentialité" };

export default async function Page() {
  const s = await getSettings();
  return (
    <InfoPage title="Politique de confidentialité">
      <p>{s.shopName} collecte seulement les informations nécessaires pour traiter vos commandes : nom, téléphone, adresse de livraison et, si vous le donnez, votre e-mail.</p>
      <h2>Utilisation</h2>
      <p>Ces informations servent à préparer, livrer et suivre votre commande, et à vous contacter à son sujet. Elles ne sont ni vendues ni cédées.</p>
      <h2>Paiement</h2>
      <p>Aucune donnée de carte ou de compte mobile money n&apos;est enregistrée sur ce site.</p>
      <h2>Vos droits</h2>
      <p>Vous pouvez demander à consulter, corriger ou supprimer vos informations en nous écrivant{s.contactEmail ? ` à ${s.contactEmail}` : ""}.</p>
    </InfoPage>
  );
}

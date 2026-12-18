import type { Metadata } from "next";
import { InfoPage } from "@/components/shop/info-page";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Conditions générales de vente" };

export default async function Page() {
  const s = await getSettings();
  return (
    <InfoPage title="Conditions générales de vente">
      <p>Les présentes conditions s&apos;appliquent à toute commande passée sur la boutique en ligne {s.shopName}.</p>
      <h2>Commandes</h2>
      <p>La commande est enregistrée dès sa validation. Un numéro de commande et un lien de suivi sont fournis. {s.shopName} peut contacter le client par téléphone ou WhatsApp pour confirmer la commande.</p>
      <h2>Prix</h2>
      <p>Les prix sont indiqués en francs CFA (FCFA). Les frais de livraison dépendent de la zone et sont affichés avant la validation. Le retrait sur place est gratuit.</p>
      <h2>Paiement</h2>
      <p>Le paiement se fait par Wave, Orange Money ou à la livraison, selon les options proposées. Pour un paiement mobile, la commande est préparée après vérification du paiement.</p>
      <h2>Livraison</h2>
      <p>Les délais sont donnés à titre indicatif pour chaque zone. Le client s&apos;engage à donner une adresse et un numéro de téléphone joignable, et à placer les jus au réfrigérateur dès réception.</p>
      <h2>Conservation et réclamations</h2>
      <p className="whitespace-pre-line">{s.returnsText}</p>
      <h2>Contact</h2>
      <p>Pour toute question : {s.contactEmail || "voir la page Contact"}.</p>
    </InfoPage>
  );
}

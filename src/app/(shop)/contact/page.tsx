import type { Metadata } from "next";
import { getSettings, whatsappLink } from "@/lib/settings";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Contact", description: "Contactez Zahra's Feeding sur WhatsApp ou par message." };

export default async function ContactPage() {
  const s = await getSettings();
  const wa = whatsappLink(s.whatsapp, "Bonjour Zahra's Feeding,");
  return (
    <div className="container-page grid max-w-5xl gap-12 pt-14 md:grid-cols-2">
      <div>
        <h1 className="font-serif text-4xl">Contact</h1>
        <p className="mt-4 text-stone">Une question sur un jus, une commande ou une livraison ? Le plus rapide, c&apos;est WhatsApp.</p>
        {wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-accent mt-6">Écrire sur WhatsApp</a> : null}
        <ul className="mt-8 space-y-2 text-sm">
          {s.contactPhone ? <li>Téléphone : {s.contactPhone}</li> : null}
          {s.contactEmail ? <li>E-mail : <a className="underline" href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a></li> : null}
          {s.address ? <li>{s.address}</li> : null}
        </ul>
      </div>
      <div className="card p-6">
        <h2 className="mb-4 font-serif text-2xl">Nous écrire</h2>
        <ContactForm />
      </div>
    </div>
  );
}

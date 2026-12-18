import Link from "next/link";
import { getSettings, whatsappLink } from "@/lib/settings";
import { Logo } from "@/components/logo";
import { formatPhone } from "@/lib/format";

export async function Footer() {
  const s = await getSettings();
  const wa = whatsappLink(s.whatsapp);
  return (
    <footer className="mt-24 border-t border-line bg-sand bg-grain">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <Logo size={120} />
          <p className="max-w-xs text-sm text-stone">{s.tagline}</p>
        </div>
        <div>
          <p className="eyebrow mb-4">Nos jus</p>
          <ul className="space-y-2 text-sm">
            <li><Link href="/boutique">Tous nos jus</Link></li>
            <li><Link href="/categorie/classiques">Classiques</Link></li>
            <li><Link href="/categorie/fruites">Fruités</Link></li>
            <li><Link href="/categorie/cocktails">Cocktails</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-4">Aide</p>
          <ul className="space-y-2 text-sm">
            <li><Link href="/livraison-retours">Livraison et retrait</Link></li>
            <li><Link href="/contact">Contact</Link></li>
            <li><Link href="/compte">Mon compte</Link></li>
            <li><Link href="/a-propos">Notre histoire</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-4">Nous joindre</p>
          <ul className="space-y-2 text-sm">
            {wa ? <li><a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp : {formatPhone(s.whatsapp.replace(/\D/g, "").slice(-9))}</a></li> : null}
            {s.contactEmail ? <li><a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a></li> : null}
            {s.address ? <li className="text-stone">{s.address}</li> : null}
            <li className="flex gap-4 pt-2">
              {s.instagram ? <a href={s.instagram} target="_blank" rel="noopener noreferrer">Instagram</a> : null}
              {s.tiktok ? <a href={s.tiktok} target="_blank" rel="noopener noreferrer">TikTok</a> : null}
              {s.facebook ? <a href={s.facebook} target="_blank" rel="noopener noreferrer">Facebook</a> : null}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-stone sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {s.shopName}</p>
          <p className="flex gap-4">
            <Link href="/cgv">CGV</Link>
            <Link href="/mentions-legales">Mentions légales</Link>
            <Link href="/confidentialite">Confidentialité</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}

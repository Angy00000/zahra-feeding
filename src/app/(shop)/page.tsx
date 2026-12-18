import Link from "next/link";
import { ArrowRight, Leaf, MessageCircle, ShieldCheck, Store, Truck, Wallet, Sprout } from "lucide-react";
import { ProductImage } from "@/components/product-image";
import { ProductCard } from "@/components/shop/product-card";
import { getCategories, listProducts, type ProductCard as Card } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

const CATEGORY_VISUALS: Record<string, string> = {
  classiques: "/visuels/categorie-classiques.svg",
  fruites: "/visuels/categorie-fruites.svg",
  cocktails: "/visuels/categorie-cocktails.svg",
};

function Row({ title, eyebrow, href, items }: { title: string; eyebrow: string; href: string; items: Card[] }) {
  if (!items.length) return null;
  return (
    <section className="container-page mt-24">
      <div className="mb-10 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow !text-accent">{eyebrow}</p>
          <h2 className="mt-2 font-serif text-4xl sm:text-5xl">{title}</h2>
        </div>
        <Link href={href} className="hidden items-center gap-1 text-sm font-medium hover:text-accent sm:inline-flex">Tout voir <ArrowRight size={16} /></Link>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
        {items.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      <Link href={href} className="btn-outline mt-8 w-full sm:hidden">Tout voir</Link>
    </section>
  );
}

export default async function HomePage() {
  const [s, cats, featured, all] = await Promise.all([
    getSettings(),
    getCategories(),
    listProducts({ featured: true, limit: 4 }),
    listProducts({ limit: 8 }),
  ]);
  const tops = cats.filter((c) => !c.parentId);
  const stars = featured.items.length ? featured.items : all.items.slice(0, 4);

  return (
    <>
      <section className="relative overflow-hidden bg-white bg-grain">
        <div className="container-page grid items-center gap-10 py-12 lg:grid-cols-[1.05fr_1fr] lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-sand px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-accent-dark">
              <Leaf size={14} /> So fresh !
            </p>
            <h1 className="mt-6 font-serif text-5xl leading-[1.02] tracking-tight text-forest sm:text-6xl lg:text-7xl">{s.heroTitle}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/75">{s.heroSubtitle}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/boutique" className="btn bg-forest px-8 py-4 text-white shadow-lg shadow-forest/20 hover:bg-accent">Commander mes jus <ArrowRight size={18} /></Link>
              <Link href="/a-propos" className="btn border border-forest/20 bg-white px-8 py-4 text-forest hover:border-forest">Notre histoire</Link>
            </div>
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-line pt-8">
              {[
                ["7", "parfums de fruits"],
                ["4", "formats, de 25 cl à 1 L"],
                ["Dakar", "livraison ou retrait"],
              ].map(([k, v]) => (
                <div key={v}>
                  <dt className="font-serif text-3xl text-forest">{k}</dt>
                  <dd className="mt-1 text-xs leading-snug text-stone">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[2.5rem] shadow-2xl shadow-forest/15 ring-1 ring-line lg:aspect-[4/3.4]">
              <ProductImage src={s.heroImage} alt="Bouteilles de jus Zahra's Feeding : bouye, bissap et mangue" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
            <div className="animate-floaty absolute -bottom-6 left-4 hidden items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-xl shadow-forest/10 ring-1 ring-line sm:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sand text-accent"><ShieldCheck size={20} /></span>
              <span className="text-sm leading-tight"><span className="block font-semibold text-forest">Hygiène rigoureuse</span><span className="text-stone">Bonnes pratiques d&apos;hygiène à chaque lot</span></span>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-forest text-white">
        <div className="container-page grid grid-cols-2 gap-6 py-7 text-sm lg:grid-cols-4">
          {[
            { icon: Sprout, t: "Fruits de chez nous", d: "Bissap, bouye, mangue, maad…" },
            { icon: Leaf, t: "Préparés en petites quantités", d: "Pour des jus frais et réguliers" },
            { icon: Truck, t: "Livraison à Dakar", d: "Ou retrait aux Parcelles Assainies" },
            { icon: Wallet, t: "Paiement simple", d: "À la livraison, Wave ou Orange Money" },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="flex items-start gap-3">
              <Icon size={20} className="mt-0.5 shrink-0 text-leaf" />
              <div><p className="font-semibold">{t}</p><p className="text-white/70">{d}</p></div>
            </div>
          ))}
        </div>
      </section>

      {tops.length ? (
        <section className="container-page mt-24">
          <div className="mb-10 text-center">
            <p className="eyebrow !text-accent">Nos gammes</p>
            <h2 className="mt-2 font-serif text-4xl sm:text-5xl">Choisissez votre fraîcheur</h2>
          </div>
          <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0">
            {tops.map((c) => (
              <Link key={c.id} href={`/categorie/${c.slug}`} className="group relative aspect-[4/5] w-[75%] shrink-0 snap-start overflow-hidden rounded-[2rem] bg-sand ring-1 ring-line sm:w-auto">
                <ProductImage src={CATEGORY_VISUALS[c.slug] ?? "/visuels/categorie-classiques.svg"} alt="" fill sizes="(min-width: 640px) 33vw, 75vw" className="object-cover transition duration-700 group-hover:scale-[1.04]" />
                <div className="absolute inset-x-3 bottom-3 flex items-center justify-between rounded-2xl bg-white/90 px-5 py-4 backdrop-blur">
                  <span>
                    <span className="block font-serif text-2xl text-forest">{c.name}</span>
                    {c.description ? <span className="block text-xs text-stone">{c.description}</span> : null}
                  </span>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-white transition group-hover:translate-x-1"><ArrowRight size={18} /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <Row eyebrow="Les incontournables" title="Nos jus phares" href="/boutique" items={stars} />

      <section className="container-page mt-28">
        <div className="grid overflow-hidden rounded-[2.5rem] bg-sand bg-grain lg:grid-cols-2">
          <div className="p-8 sm:p-12 lg:p-16">
            <p className="eyebrow !text-accent">Notre savoir-faire</p>
            <h2 className="mt-3 font-serif text-4xl leading-tight text-forest sm:text-5xl">La qualité, de la sélection du fruit à la bouteille</h2>
            <p className="mt-6 leading-relaxed text-ink/80">
              Chaque jus est préparé par Fatou Dieye, formée en agroalimentaire et en qualité, hygiène, sécurité et environnement (QHSE). Sélection des fruits, eau adaptée, matériel nettoyé et désinfecté, contrôle des températures et suivi de chaque lot : rien n&apos;est laissé au hasard.
            </p>
            <Link href="/a-propos" className="mt-8 inline-flex items-center gap-2 font-semibold text-forest hover:text-accent">Découvrir notre histoire <ArrowRight size={16} /></Link>
          </div>
          <div className="grid content-center gap-4 p-8 sm:p-12 lg:p-16">
            {[
              ["01", "Sélection", "Des fruits locaux choisis, triés et lavés avec soin."],
              ["02", "Préparation", "Une transformation artisanale, en petites séries."],
              ["03", "Contrôle", "Températures, propreté et traçabilité suivies à chaque lot."],
              ["04", "Fraîcheur", "Conservés au frais jusqu'à votre commande."],
            ].map(([n, t, d]) => (
              <div key={n} className="flex gap-5 rounded-2xl bg-white/80 p-5 ring-1 ring-line">
                <span className="font-serif text-2xl text-leaf">{n}</span>
                <div><p className="font-semibold text-forest">{t}</p><p className="mt-1 text-sm text-stone">{d}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Row eyebrow="Toute la gamme" title="Trouvez votre parfum" href="/boutique" items={[...all.items].sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.id - b.id)} />

      <section className="container-page mt-28">
        <div className="text-center">
          <p className="eyebrow !text-accent">Commander, c&apos;est simple</p>
          <h2 className="mt-2 font-serif text-4xl sm:text-5xl">En trois gestes</h2>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          {[
            { icon: Leaf, t: "Choisissez vos jus", d: "Parfum et format : 25 cl, 33 cl, 50 cl ou 1 litre." },
            { icon: Store, t: "Livraison ou retrait", d: "Faites-vous livrer à Dakar ou passez les récupérer aux Parcelles Assainies." },
            { icon: MessageCircle, t: "On vous confirme", d: "Nous vous contactons pour confirmer la commande et l'heure de livraison." },
          ].map(({ icon: Icon, t, d }, i) => (
            <div key={t} className="relative rounded-3xl bg-white p-8 ring-1 ring-line">
              <span className="absolute right-6 top-5 font-serif text-5xl text-sand">{i + 1}</span>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-white"><Icon size={22} /></span>
              <p className="mt-6 font-serif text-2xl text-forest">{t}</p>
              <p className="mt-2 text-sm leading-relaxed text-stone">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 text-center">
          <Link href="/boutique" className="btn bg-forest px-10 py-4 text-white hover:bg-accent">Je commande <ArrowRight size={18} /></Link>
        </div>
      </section>
    </>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { useCart } from "./cart-provider";

export function HeaderClient({ categories, announcement }: { categories: { name: string; slug: string }[]; announcement: string }) {
  const { count, setOpen, ready } = useCart();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    setSearch(false);
    setMenu(false);
    router.push(`/boutique?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-white/90 backdrop-blur-md">
      {announcement ? (
        <p className="bg-forest px-4 py-2 text-center text-xs font-medium tracking-wide text-white">{announcement}</p>
      ) : null}
      <div className="container-page grid h-20 grid-cols-[1fr_auto_1fr] items-center">
        <div className="flex items-center gap-1">
          <button className="btn-ghost lg:hidden" onClick={() => setMenu(true)} aria-label="Ouvrir le menu"><Menu size={22} /></button>
          <nav className="hidden items-center gap-6 lg:flex">
            <Link href="/boutique" className="text-sm font-medium hover:text-accent">Nos jus</Link>
            {categories.map((c) => (
              <Link key={c.slug} href={`/categorie/${c.slug}`} className="text-sm font-medium hover:text-accent">{c.name}</Link>
            ))}
            <Link href="/a-propos" className="text-sm font-medium hover:text-accent">Notre histoire</Link>
          </nav>
        </div>
        <Logo size={68} />
        <div className="flex items-center justify-end gap-1">
          <button className="btn-ghost" onClick={() => setSearch((s) => !s)} aria-label="Rechercher"><Search size={20} /></button>
          <Link href="/compte" className="btn-ghost hidden sm:inline-flex" aria-label="Mon compte"><User size={20} /></Link>
          <button className="btn-ghost relative" onClick={() => setOpen(true)} aria-label={`Panier, ${count} article(s)`}>
            <ShoppingBag size={20} />
            {ready && count > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-cream">{count}</span>
            ) : null}
          </button>
        </div>
      </div>
      {search ? (
        <form onSubmit={submit} className="container-page pb-4">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un jus : bissap, mangue…" className="field" aria-label="Rechercher" type="search" />
        </form>
      ) : null}

      {menu ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setMenu(false)} />
          <div className="absolute left-0 top-0 flex h-full w-[85%] max-w-sm flex-col bg-cream p-6">
            <div className="mb-8 flex items-center justify-between">
              <Logo />
              <button className="btn-ghost" onClick={() => setMenu(false)} aria-label="Fermer le menu"><X size={22} /></button>
            </div>
            <nav className="flex flex-col gap-1 font-serif text-2xl" onClick={() => setMenu(false)}>
              <Link href="/boutique" className="py-2">Tous nos jus</Link>
              {categories.map((c) => <Link key={c.slug} href={`/categorie/${c.slug}`} className="py-2">{c.name}</Link>)}
              <Link href="/boutique?nouveau=1" className="py-2">Nouveautés</Link>
              <Link href="/a-propos" className="py-2">Notre histoire</Link>
            </nav>
            <div className="mt-auto flex flex-col gap-3 border-t border-line pt-6 text-sm" onClick={() => setMenu(false)}>
              <Link href="/compte">Mon compte</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/livraison-retours">Livraison et retrait</Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}

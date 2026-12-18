"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, Boxes, FolderTree, LayoutDashboard, Mail, Menu, Settings, ShoppingCart, Tag, Truck, Users, Bike, X } from "lucide-react";
import { Logo } from "@/components/logo";

const LINKS = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/admin/commandes", label: "Commandes", icon: ShoppingCart, badge: "orders" },
  { href: "/admin/produits", label: "Produits et stock", icon: Boxes },
  { href: "/admin/categories", label: "Catégories", icon: FolderTree },
  { href: "/admin/clients", label: "Clients", icon: Users },
  { href: "/admin/promos", label: "Codes promo", icon: Tag },
  { href: "/admin/livraison", label: "Zones de livraison", icon: Truck },
  { href: "/admin/livreurs", label: "Livreurs", icon: Bike },
  { href: "/admin/statistiques", label: "Statistiques", icon: BarChart3 },
  { href: "/admin/messages", label: "Messages", icon: Mail, badge: "messages" },
  { href: "/admin/reglages", label: "Réglages", icon: Settings },
] as const;

export function AdminNav({ counts, name, logout }: { counts: { orders: number; messages: number }; name: string; logout: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

  const list = (
    <nav className="flex flex-col gap-1">
      {LINKS.map(({ href, label, icon: Icon, ...rest }) => {
        const badge = "badge" in rest ? counts[rest.badge] : 0;
        return (
          <Link key={href} href={href} onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${active(href) ? "bg-ink text-cream" : "hover:bg-sand"}`}>
            <Icon size={18} /> <span className="flex-1">{label}</span>
            {badge ? <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-cream">{badge}</span> : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-cream px-4 lg:hidden">
        <button className="btn-ghost" onClick={() => setOpen(true)} aria-label="Menu"><Menu /></button>
        <Logo href="/admin" />
        <Link href="/" className="text-xs underline" target="_blank">Voir le site</Link>
      </header>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-white p-5 lg:flex">
        <div className="mb-8 flex items-baseline gap-2"><Logo href="/admin" /><span className="text-xs text-stone">admin</span></div>
        {list}
        <div className="mt-auto space-y-2 border-t border-line pt-4 text-sm">
          <p className="text-stone">{name}</p>
          <Link href="/" target="_blank" className="block underline">Voir le site</Link>
          {logout}
        </div>
      </aside>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 flex h-full w-72 flex-col bg-white p-5">
            <div className="mb-6 flex items-center justify-between"><Logo href="/admin" /><button className="btn-ghost" onClick={() => setOpen(false)} aria-label="Fermer"><X /></button></div>
            {list}
            <div className="mt-auto border-t border-line pt-4 text-sm"><p className="mb-2 text-stone">{name}</p>{logout}</div>
          </div>
        </div>
      ) : null}
    </>
  );
}

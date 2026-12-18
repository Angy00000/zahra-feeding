import Link from "next/link";
import { and, desc, eq, gte, inArray, lte, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatDateTime, formatPrice } from "@/lib/format";
import { OrderBadge, PaymentBadge } from "@/components/admin/status-badge";
import { deleteDemoProductsAction } from "../actions";
import { ConfirmButton } from "@/components/admin/form";

function startOfDayDakar() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export default async function Dashboard() {
  const today = startOfDayDakar();
  const month = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const o = schema.orders;
  const [[todayStats], [monthStats], [toHandle], [toVerify], lowStock, recent, [demo]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int`, total: sql<number>`coalesce(sum(${o.total}),0)::int` }).from(o).where(and(gte(o.createdAt, today), ne(o.status, "cancelled"))),
    db.select({ n: sql<number>`count(*)::int`, total: sql<number>`coalesce(sum(${o.total}),0)::int` }).from(o).where(and(gte(o.createdAt, month), eq(o.paymentStatus, "succeeded"))),
    db.select({ n: sql<number>`count(*)::int` }).from(o).where(inArray(o.status, ["pending", "paid", "preparing"])),
    db.select({ n: sql<number>`count(*)::int` }).from(o).where(and(eq(o.paymentStatus, "to_verify"), ne(o.status, "cancelled"))),
    db.select({ id: schema.variants.id, size: schema.variants.size, color: schema.variants.color, stock: schema.variants.stock, productId: schema.products.id, name: schema.products.name })
      .from(schema.variants).innerJoin(schema.products, eq(schema.products.id, schema.variants.productId))
      .where(and(eq(schema.variants.active, true), lte(schema.variants.stock, 2), eq(schema.products.published, true))).limit(12),
    db.select().from(o).orderBy(desc(o.createdAt)).limit(8),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.products).where(eq(schema.products.isDemo, true)),
  ]);

  const cards = [
    { label: "Commandes aujourd'hui", value: String(todayStats.n), sub: formatPrice(todayStats.total) },
    { label: "Encaissé ce mois", value: formatPrice(monthStats.total), sub: `${monthStats.n} commande(s) payée(s)` },
    { label: "À traiter", value: String(toHandle.n), sub: "en attente, payées ou en préparation", href: "/admin/commandes?statut=a-traiter" },
    { label: "Paiements à vérifier", value: String(toVerify.n), sub: "Wave ou Orange Money", href: "/admin/commandes?statut=a-verifier", alert: toVerify.n > 0 },
  ];

  return (
    <div className="space-y-8">
      <h1 className="font-serif text-3xl">Tableau de bord</h1>
      {demo.n > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent/5 p-4 text-sm">
          <p>La boutique contient {demo.n} produits de démonstration. Supprimez-les quand les vrais produits sont prêts.</p>
          <form action={deleteDemoProductsAction}><ConfirmButton message="Supprimer tous les produits de démonstration ?" className="btn-outline px-4 py-2">Supprimer la démo</ConfirmButton></form>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => {
          const inner = (
            <div className={`card h-full p-5 ${c.alert ? "border-accent" : ""}`}>
              <p className="text-sm text-stone">{c.label}</p>
              <p className="mt-2 font-serif text-3xl">{c.value}</p>
              <p className="mt-1 text-xs text-stone">{c.sub}</p>
            </div>
          );
          return c.href ? <Link key={c.label} href={c.href}>{inner}</Link> : <div key={c.label}>{inner}</div>;
        })}
      </div>
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-serif text-xl">Dernières commandes</h2><Link href="/admin/commandes" className="text-sm underline">Tout voir</Link></div>
          {recent.length ? (
            <ul className="divide-y divide-line">
              {recent.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/commandes/${r.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-sand/50">
                    <span className="font-medium">{r.number}</span>
                    <span className="text-sm">{r.firstName} {r.lastName}</span>
                    <span className="text-xs text-stone">{formatDateTime(r.createdAt)}</span>
                    <span className="ml-auto flex items-center gap-2"><PaymentBadge status={r.paymentStatus} /><OrderBadge status={r.status} /><span className="text-sm font-semibold">{formatPrice(r.total)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-stone">Aucune commande pour le moment.</p>}
        </section>
        <section className="card p-5">
          <h2 className="mb-4 font-serif text-xl">Stock bas</h2>
          {lowStock.length ? (
            <ul className="space-y-2 text-sm">
              {lowStock.map((v) => (
                <li key={v.id} className="flex justify-between gap-2">
                  <Link href={`/admin/produits/${v.productId}`} className="hover:underline">{v.name} · {v.size} · {v.color}</Link>
                  <span className={v.stock === 0 ? "font-semibold text-danger" : "text-accent"}>{v.stock}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-stone">Rien à signaler.</p>}
        </section>
      </div>
    </div>
  );
}

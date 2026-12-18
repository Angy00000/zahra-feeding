import { and, desc, eq, gte, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { daysAgo, formatPrice } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/labels";

export const metadata = { title: "Statistiques" };

export default async function Stats({ searchParams }: { searchParams: Promise<{ jours?: string }> }) {
  const days = [7, 30, 90, 365].includes(Number((await searchParams).jours)) ? Number((await searchParams).jours) : 30;
  const since = daysAgo(days);
  const o = schema.orders;
  const paid = and(gte(o.createdAt, since), eq(o.paymentStatus, "succeeded"));
  const [[totals], [all], byDay, byMethod, top, byZone] = await Promise.all([
    db.select({ revenue: sql<number>`coalesce(sum(${o.total}),0)::int`, n: sql<number>`count(*)::int`, avg: sql<number>`coalesce(avg(${o.total}),0)::int` }).from(o).where(paid),
    db.select({ n: sql<number>`count(*)::int`, cancelled: sql<number>`count(*) filter (where ${o.status} = 'cancelled')::int` }).from(o).where(gte(o.createdAt, since)),
    db.select({ day: sql<string>`to_char(${o.createdAt} at time zone 'Africa/Dakar', 'YYYY-MM-DD')`, revenue: sql<number>`sum(${o.total})::int`, n: sql<number>`count(*)::int` })
      .from(o).where(paid).groupBy(sql`1`).orderBy(sql`1`),
    db.select({ method: o.paymentMethod, n: sql<number>`count(*)::int`, revenue: sql<number>`sum(${o.total})::int` }).from(o).where(paid).groupBy(o.paymentMethod),
    db.select({ name: schema.orderItems.productName, qty: sql<number>`sum(${schema.orderItems.quantity})::int`, revenue: sql<number>`sum(${schema.orderItems.quantity} * ${schema.orderItems.unitPrice})::int` })
      .from(schema.orderItems).innerJoin(o, eq(o.id, schema.orderItems.orderId))
      .where(and(gte(o.createdAt, since), ne(o.status, "cancelled"))).groupBy(schema.orderItems.productName).orderBy(desc(sql`2`)).limit(10),
    db.select({ zone: o.zoneName, n: sql<number>`count(*)::int` }).from(o).where(and(gte(o.createdAt, since), ne(o.status, "cancelled"))).groupBy(o.zoneName).orderBy(desc(sql`2`)),
  ]);
  const max = Math.max(1, ...byDay.map((d) => d.revenue));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl">Statistiques</h1>
        <div className="flex gap-2">
          {[7, 30, 90, 365].map((d) => <a key={d} href={`?jours=${d}`} className={`rounded-full px-3 py-1.5 text-sm ${d === days ? "bg-ink text-cream" : "border border-line bg-white"}`}>{d === 365 ? "1 an" : `${d} jours`}</a>)}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Chiffre d'affaires encaissé", formatPrice(totals.revenue)],
          ["Commandes payées", String(totals.n)],
          ["Panier moyen", formatPrice(totals.avg)],
          ["Commandes annulées", `${all.cancelled} sur ${all.n}`],
        ].map(([l, v]) => <div key={l} className="card p-5"><p className="text-sm text-stone">{l}</p><p className="mt-2 font-serif text-2xl">{v}</p></div>)}
      </div>
      <section className="card p-5">
        <h2 className="mb-4 font-serif text-xl">Ventes encaissées par jour</h2>
        {byDay.length ? (
          <div className="space-y-1.5">
            {byDay.map((d) => (
              <div key={d.day} className="grid grid-cols-[90px_1fr_120px] items-center gap-3 text-xs">
                <span className="text-stone">{d.day.split("-").reverse().join("/")}</span>
                <div className="h-4 rounded bg-sand"><div className="h-4 rounded bg-ink" style={{ width: `${(d.revenue / max) * 100}%` }} /></div>
                <span className="text-right">{formatPrice(d.revenue)}</span>
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-stone">Pas encore de vente payée sur la période.</p>}
      </section>
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-5">
          <h2 className="mb-3 font-serif text-xl">Meilleures ventes</h2>
          <ol className="space-y-2 text-sm">{top.map((t) => <li key={t.name} className="flex justify-between gap-2"><span>{t.name}</span><span className="text-stone">{t.qty} vendus</span></li>)}</ol>
          {!top.length ? <p className="text-sm text-stone">Aucune vente.</p> : null}
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-serif text-xl">Moyens de paiement</h2>
          <ul className="space-y-2 text-sm">{byMethod.map((m) => <li key={m.method} className="flex justify-between"><span>{PAYMENT_METHOD_LABELS[m.method as PaymentMethod]}</span><span>{m.n} · {formatPrice(m.revenue)}</span></li>)}</ul>
          {!byMethod.length ? <p className="text-sm text-stone">Aucune vente.</p> : null}
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-serif text-xl">Zones de livraison</h2>
          <ul className="space-y-2 text-sm">{byZone.map((z) => <li key={z.zone} className="flex justify-between"><span>{z.zone}</span><span>{z.n}</span></li>)}</ul>
          {!byZone.length ? <p className="text-sm text-stone">Aucune commande.</p> : null}
        </section>
      </div>
    </div>
  );
}

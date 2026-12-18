import { desc, ilike, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatDate, formatPhone, formatPrice } from "@/lib/format";
import { whatsappLink } from "@/lib/settings";

export const metadata = { title: "Clients" };

export default async function Clients({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const o = schema.orders;
  // Tous les clients, avec ou sans compte, regroupés par téléphone.
  const rows = await db.select({
    phone: o.phone,
    name: sql<string>`(array_agg(${o.firstName} || ' ' || ${o.lastName} order by ${o.createdAt} desc))[1]`,
    email: sql<string>`max(${o.email})`,
    orders: sql<number>`count(*)::int`,
    spent: sql<number>`coalesce(sum(${o.total}) filter (where ${o.paymentStatus} = 'succeeded'), 0)::int`,
    last: sql<Date>`max(${o.createdAt})`,
    hasAccount: sql<boolean>`bool_or(${o.customerId} is not null)`,
  }).from(o)
    .where(q ? or(ilike(o.firstName, `%${q}%`), ilike(o.lastName, `%${q}%`), ilike(o.phone, `%${q.replace(/\D/g, "") || q}%`)) : undefined)
    .groupBy(o.phone).orderBy(desc(sql`max(${o.createdAt})`)).limit(300);
  const [{ accounts }] = await db.select({ accounts: sql<number>`count(*)::int` }).from(schema.customers);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Clients</h1>
      <p className="text-sm text-stone">{rows.length} client(s) ayant commandé · {accounts} compte(s) créé(s) sur le site</p>
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Nom ou téléphone" className="field max-w-md" /><button className="btn-outline">Rechercher</button></form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead><tr className="border-b border-line text-left text-xs text-stone"><th className="p-3">Client</th><th className="p-3">Téléphone</th><th className="p-3">Commandes</th><th className="p-3">Payé</th><th className="p-3">Dernière</th><th className="p-3" /></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => {
              const wa = whatsappLink(r.phone);
              return (
                <tr key={r.phone}>
                  <td className="p-3"><p className="font-medium">{r.name}</p>{r.email ? <p className="text-xs text-stone">{r.email}</p> : null}{r.hasAccount ? <span className="text-xs text-success">compte</span> : null}</td>
                  <td className="p-3">{formatPhone(r.phone)}</td>
                  <td className="p-3"><a href={`/admin/commandes?q=${r.phone}`} className="underline">{r.orders}</a></td>
                  <td className="p-3">{formatPrice(r.spent)}</td>
                  <td className="p-3">{formatDate(r.last)}</td>
                  <td className="p-3">{wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className="underline">WhatsApp</a> : null}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length ? <p className="p-5 text-sm text-stone">Aucun client pour le moment.</p> : null}
      </div>
    </div>
  );
}

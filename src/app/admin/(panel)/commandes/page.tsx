import Link from "next/link";
import { and, desc, eq, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatDateTime, formatPhone, formatPrice } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/labels";
import { OrderBadge, PaymentBadge } from "@/components/admin/status-badge";

export const metadata = { title: "Commandes" };

const TABS = [
  { key: "", label: "Toutes" },
  { key: "a-traiter", label: "À traiter" },
  { key: "a-verifier", label: "Paiement à vérifier" },
  { key: "pending", label: "En attente" },
  { key: "paid", label: "Payées" },
  { key: "preparing", label: "En préparation" },
  { key: "shipped", label: "Expédiées" },
  { key: "delivered", label: "Livrées" },
  { key: "cancelled", label: "Annulées" },
] as const;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ statut?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const o = schema.orders;
  const where: SQL[] = [];
  const st = sp.statut ?? "";
  if (st === "a-traiter") where.push(inArray(o.status, ["pending", "paid", "preparing"]));
  else if (st === "a-verifier") where.push(and(eq(o.paymentStatus, "to_verify"), ne(o.status, "cancelled"))!);
  else if (["pending", "paid", "preparing", "shipped", "delivered", "cancelled"].includes(st)) where.push(eq(o.status, st as "pending"));
  const q = sp.q?.trim();
  if (q) {
    const digits = q.replace(/\D/g, "");
    where.push(or(ilike(o.number, `%${q}%`), ilike(o.lastName, `%${q}%`), ilike(o.firstName, `%${q}%`), ...(digits.length >= 4 ? [ilike(o.phone, `%${digits}%`)] : []))!);
  }
  const page = Math.max(1, Number(sp.page) || 1);
  const cond = where.length ? and(...where) : undefined;
  const [rows, [{ total }]] = await Promise.all([
    db.select().from(o).where(cond).orderBy(desc(o.createdAt)).limit(50).offset((page - 1) * 50),
    db.select({ total: sql<number>`count(*)::int` }).from(o).where(cond),
  ]);

  const href = (params: Record<string, string>) => `?${new URLSearchParams(Object.entries({ statut: st, q: q ?? "", ...params }).filter(([, v]) => v))}`;

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Commandes</h1>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {TABS.map((t) => (
          <Link key={t.key} href={href({ statut: t.key, page: "" })}
            className={`shrink-0 rounded-full px-4 py-2 text-sm ${st === t.key ? "bg-ink text-cream" : "border border-line bg-white"}`}>{t.label}</Link>
        ))}
      </div>
      <form className="flex gap-2">
        <input type="hidden" name="statut" value={st} />
        <input name="q" defaultValue={q} placeholder="Numéro, nom ou téléphone" className="field max-w-md" />
        <button className="btn-outline">Rechercher</button>
      </form>
      <p className="text-sm text-stone">{total} commande(s)</p>
      <div className="card overflow-hidden">
        {rows.length ? (
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/commandes/${r.id}`} className="grid gap-1 p-4 hover:bg-sand/50 sm:grid-cols-[150px_1fr_auto] sm:items-center sm:gap-4">
                  <div><p className="font-semibold">{r.number}</p><p className="text-xs text-stone">{formatDateTime(r.createdAt)}</p></div>
                  <div className="text-sm"><p>{r.firstName} {r.lastName} · {formatPhone(r.phone)}</p><p className="text-stone">{r.zoneName} · {PAYMENT_METHOD_LABELS[r.paymentMethod]}</p></div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end"><PaymentBadge status={r.paymentStatus} /><OrderBadge status={r.status} /><span className="font-semibold">{formatPrice(r.total)}</span></div>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="p-6 text-sm text-stone">Aucune commande.</p>}
      </div>
      {total > 50 ? (
        <div className="flex gap-2">
          {page > 1 ? <Link className="btn-outline" href={href({ page: String(page - 1) })}>Précédent</Link> : null}
          {page * 50 < total ? <Link className="btn-outline" href={href({ page: String(page + 1) })}>Suivant</Link> : null}
        </div>
      ) : null}
    </div>
  );
}

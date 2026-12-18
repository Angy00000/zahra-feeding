import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { AdminForm, ConfirmButton, Submit } from "@/components/admin/form";
import { formatPrice } from "@/lib/format";
import { deletePromoAction, savePromoAction } from "../../actions";

export const metadata = { title: "Codes promo" };
type Promo = typeof schema.promoCodes.$inferSelect;
const d = (x: Date | null) => (x ? x.toISOString().slice(0, 10) : "");

function PromoForm({ p }: { p?: Promo }) {
  return (
    <AdminForm action={savePromoAction} resetOnSuccess={!p} className="grid gap-3 md:grid-cols-4 md:items-end">
      {p ? <input type="hidden" name="id" value={p.id} /> : null}
      <div><label className="label text-xs">Code</label><input name="code" defaultValue={p?.code} required placeholder="LANCEMENT10" className="field py-2 uppercase" /></div>
      <div><label className="label text-xs">Type</label><select name="type" defaultValue={p?.type ?? "percent"} className="field py-2"><option value="percent">Pourcentage</option><option value="amount">Montant (FCFA)</option></select></div>
      <div><label className="label text-xs">Valeur</label><input name="value" defaultValue={p?.value} required inputMode="numeric" className="field py-2" /></div>
      <div><label className="label text-xs">Achat minimum (FCFA)</label><input name="minAmount" defaultValue={p?.minAmount ?? 0} inputMode="numeric" className="field py-2" /></div>
      <div><label className="label text-xs">Début</label><input name="startsAt" type="date" defaultValue={d(p?.startsAt ?? null)} className="field py-2" /></div>
      <div><label className="label text-xs">Fin</label><input name="endsAt" type="date" defaultValue={d(p?.endsAt ?? null)} className="field py-2" /></div>
      <div><label className="label text-xs">Utilisations maximum</label><input name="usageLimit" defaultValue={p?.usageLimit ?? ""} inputMode="numeric" placeholder="illimité" className="field py-2" /></div>
      <div className="flex items-center gap-3 pb-2">
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} /> Actif</label>
        <Submit className="btn-primary px-4 py-2">{p ? "Enregistrer" : "Créer"}</Submit>
      </div>
    </AdminForm>
  );
}

export default async function Promos() {
  const list = await db.select().from(schema.promoCodes).orderBy(desc(schema.promoCodes.id));
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Codes promo</h1>
      <section className="card p-5"><h2 className="mb-3 font-medium">Nouveau code</h2><PromoForm /></section>
      <section className="card divide-y divide-line">
        {list.map((p) => (
          <div key={p.id} className="space-y-2 p-5">
            <p className="text-sm"><strong>{p.code}</strong> · {p.type === "percent" ? `${p.value} %` : formatPrice(p.value)} · utilisé {p.usedCount} fois</p>
            <PromoForm p={p} />
            <form action={deletePromoAction}><input type="hidden" name="id" value={p.id} /><ConfirmButton message={`Supprimer le code ${p.code} ?`}>Supprimer</ConfirmButton></form>
          </div>
        ))}
        {!list.length ? <p className="p-5 text-sm text-stone">Aucun code promo.</p> : null}
      </section>
    </div>
  );
}

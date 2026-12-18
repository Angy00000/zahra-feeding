import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { AdminForm, ConfirmButton, Submit } from "@/components/admin/form";
import { deleteCourierAction, saveCourierAction } from "../../actions";

export const metadata = { title: "Livreurs" };
type Courier = typeof schema.couriers.$inferSelect;

function CourierForm({ c }: { c?: Courier }) {
  return (
    <AdminForm action={saveCourierAction} resetOnSuccess={!c} className="grid gap-3 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end">
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <div><label className="label text-xs">Nom</label><input name="name" defaultValue={c?.name} required className="field py-2" /></div>
      <div><label className="label text-xs">Téléphone</label><input name="phone" defaultValue={c?.phone} required className="field py-2" /></div>
      <div><label className="label text-xs">Zones habituelles</label><input name="zones" defaultValue={c?.zones} className="field py-2" /></div>
      <div className="flex items-center gap-3 pb-2">
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} /> Actif</label>
        <Submit className="btn-primary px-4 py-2">{c ? "OK" : "Ajouter"}</Submit>
      </div>
    </AdminForm>
  );
}

export default async function Couriers() {
  const list = await db.select().from(schema.couriers).orderBy(asc(schema.couriers.name));
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Livreurs</h1>
      <section className="card p-5"><h2 className="mb-3 font-medium">Nouveau livreur</h2><CourierForm /></section>
      <section className="card divide-y divide-line">
        {list.map((c) => (
          <div key={c.id} className="space-y-2 p-5">
            <CourierForm c={c} />
            <form action={deleteCourierAction}><input type="hidden" name="id" value={c.id} /><ConfirmButton message={`Supprimer ${c.name} ?`}>Supprimer</ConfirmButton></form>
          </div>
        ))}
        {!list.length ? <p className="p-5 text-sm text-stone">Aucun livreur enregistré.</p> : null}
      </section>
    </div>
  );
}

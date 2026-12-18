import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { AdminForm, ConfirmButton, Submit } from "@/components/admin/form";
import { deleteZoneAction, saveZoneAction } from "../../actions";

export const metadata = { title: "Zones de livraison" };
type Zone = typeof schema.deliveryZones.$inferSelect;

function ZoneForm({ z }: { z?: Zone }) {
  return (
    <AdminForm action={saveZoneAction} resetOnSuccess={!z} className="grid gap-3 md:grid-cols-[1.2fr_1.5fr_110px_1fr_70px] md:items-end">
      {z ? <input type="hidden" name="id" value={z.id} /> : null}
      <div><label className="label text-xs">Zone</label><input name="name" defaultValue={z?.name} required placeholder="Dakar centre" className="field py-2" /></div>
      <div><label className="label text-xs">Quartiers ou villes couverts</label><input name="description" defaultValue={z?.description} placeholder="Plateau, Médina, Fann…" className="field py-2" /></div>
      <div><label className="label text-xs">Tarif (FCFA)</label><input name="fee" defaultValue={z?.fee} required inputMode="numeric" className="field py-2" /></div>
      <div><label className="label text-xs">Délai annoncé</label><input name="delay" defaultValue={z?.delay} placeholder="24 h" className="field py-2" /></div>
      <div><label className="label text-xs">Ordre</label><input name="position" defaultValue={z?.position ?? 0} inputMode="numeric" className="field py-2" /></div>
      <div className="flex flex-wrap items-center gap-4 md:col-span-5">
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="codAllowed" defaultChecked={z?.codAllowed ?? true} /> Paiement à la livraison possible</label>
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="isPickup" defaultChecked={z?.isPickup ?? false} /> Retrait sur place (aucune adresse demandée)</label>
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="active" defaultChecked={z?.active ?? true} /> Active</label>
        <Submit className="btn-primary px-4 py-2">{z ? "Enregistrer" : "Ajouter la zone"}</Submit>
      </div>
    </AdminForm>
  );
}

export default async function Zones() {
  const zones = await db.select().from(schema.deliveryZones).orderBy(asc(schema.deliveryZones.position), asc(schema.deliveryZones.name));
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Zones de livraison</h1>
      <p className="text-sm text-stone">Le client choisit sa zone à la commande ; le tarif s&apos;ajoute automatiquement au total.</p>
      <section className="card p-5"><h2 className="mb-3 font-medium">Nouvelle zone</h2><ZoneForm /></section>
      <section className="card divide-y divide-line">
        {zones.map((z) => (
          <div key={z.id} className="space-y-2 p-5">
            <ZoneForm z={z} />
            <form action={deleteZoneAction}><input type="hidden" name="id" value={z.id} /><ConfirmButton message={`Supprimer la zone ${z.name} ?`}>Supprimer</ConfirmButton></form>
          </div>
        ))}
      </section>
    </div>
  );
}

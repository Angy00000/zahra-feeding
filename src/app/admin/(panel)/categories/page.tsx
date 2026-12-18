import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { AdminForm, ConfirmButton, Submit } from "@/components/admin/form";
import { deleteCategoryAction, saveCategoryAction } from "../../actions";

export const metadata = { title: "Catégories" };

type Cat = typeof schema.categories.$inferSelect;

function CatForm({ c, all }: { c?: Cat; all: Cat[] }) {
  return (
    <AdminForm action={saveCategoryAction} resetOnSuccess={!c} className="grid gap-3 sm:grid-cols-[1fr_1fr_160px_80px_auto] sm:items-end">
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <div><label className="label text-xs">Nom</label><input name="name" defaultValue={c?.name} required className="field py-2" /></div>
      <div><label className="label text-xs">Description</label><input name="description" defaultValue={c?.description} className="field py-2" /></div>
      <div><label className="label text-xs">Dans</label>
        <select name="parentId" defaultValue={c?.parentId ?? ""} className="field py-2">
          <option value="">(principale)</option>
          {all.filter((x) => x.id !== c?.id && !x.parentId).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </div>
      <div><label className="label text-xs">Ordre</label><input name="position" defaultValue={c?.position ?? 0} inputMode="numeric" className="field py-2" /></div>
      <div className="flex items-center gap-3 pb-2">
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} /> Visible</label>
        <Submit className="btn-primary px-4 py-2">{c ? "OK" : "Ajouter"}</Submit>
      </div>
    </AdminForm>
  );
}

export default async function Categories() {
  const cats = await db.select().from(schema.categories).orderBy(asc(schema.categories.position), asc(schema.categories.name));
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Catégories</h1>
      <section className="card p-5"><h2 className="mb-3 font-medium">Nouvelle catégorie</h2><CatForm all={cats} /></section>
      <section className="card divide-y divide-line">
        {cats.map((c) => (
          <div key={c.id} className="space-y-2 p-5">
            <CatForm c={c} all={cats} />
            <form action={deleteCategoryAction}><input type="hidden" name="id" value={c.id} /><ConfirmButton message={`Supprimer la catégorie ${c.name} ? Ses produits resteront, sans catégorie.`}>Supprimer</ConfirmButton></form>
          </div>
        ))}
        {!cats.length ? <p className="p-5 text-sm text-stone">Aucune catégorie.</p> : null}
      </section>
    </div>
  );
}

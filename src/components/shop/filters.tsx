"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";

type Facets = { sizes: string[]; colors: { name: string; hex: string }[] };

function useFilterUrl() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const update = (mutate: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(params.toString());
    mutate(p);
    p.delete("page");
    start(() => router.push(`${pathname}${p.size ? `?${p}` : ""}`, { scroll: false }));
  };
  const toggle = (key: string, value: string) =>
    update((p) => {
      const all = p.getAll(key);
      p.delete(key);
      (all.includes(value) ? all.filter((v) => v !== value) : [...all, value]).forEach((v) => p.append(key, v));
    });
  const setOne = (key: string, value: string) => update((p) => (value ? p.set(key, value) : p.delete(key)));
  return { params, update, toggle, setOne, pending };
}

export function FilterPanel({ facets }: { facets: Facets }) {
  const { params, update, toggle, setOne } = useFilterUrl();
  const sizes = params.getAll("taille");
  const colors = params.getAll("couleur");
  const active = sizes.length + colors.length + ["min", "max", "promo"].filter((k) => params.get(k)).length;

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow mb-3">Format</p>
        <div className="flex flex-wrap gap-2">
          {facets.sizes.map((s) => (
            <button key={s} type="button" onClick={() => toggle("taille", s)} aria-pressed={sizes.includes(s)}
              className={`min-w-11 rounded-full border px-3 py-2 text-sm ${sizes.includes(s) ? "border-ink bg-ink text-cream" : "border-line bg-white hover:border-ink"}`}>{s}</button>
          ))}
          {!facets.sizes.length ? <p className="text-sm text-stone">Aucun format pour le moment.</p> : null}
        </div>
      </div>
      {facets.colors.length > 1 ? <div>
        <p className="eyebrow mb-3">Variante</p>
        <div className="flex flex-wrap gap-2">
          {facets.colors.map((c) => (
            <button key={c.name} type="button" onClick={() => toggle("couleur", c.name)} aria-pressed={colors.includes(c.name)}
              className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm ${colors.includes(c.name) ? "border-ink bg-sand" : "border-line bg-white hover:border-ink"}`}>
              <span className="h-4 w-4 rounded-full border border-line" style={{ backgroundColor: c.hex }} />{c.name}
            </button>
          ))}
        </div>
      </div> : null}
      <div>
        <p className="eyebrow mb-3">Prix (FCFA)</p>
        <form className="flex items-center gap-2" onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          update((p) => {
            for (const k of ["min", "max"]) {
              const v = String(fd.get(k) ?? "").replace(/\D/g, "");
              if (v) p.set(k, v); else p.delete(k);
            }
          });
        }}>
          <input name="min" defaultValue={params.get("min") ?? ""} inputMode="numeric" placeholder="Min" className="field py-2" aria-label="Prix minimum" />
          <span className="text-stone">à</span>
          <input name="max" defaultValue={params.get("max") ?? ""} inputMode="numeric" placeholder="Max" className="field py-2" aria-label="Prix maximum" />
          <button className="btn-outline px-4 py-2">OK</button>
        </form>
      </div>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={!!params.get("promo")} onChange={(e) => setOne("promo", e.target.checked ? "1" : "")} className="h-4 w-4 accent-[#2c8a16]" />
        Seulement les promotions
      </label>
      {active ? (
        <button type="button" className="text-sm underline" onClick={() => update((p) => ["taille", "couleur", "min", "max", "promo"].forEach((k) => p.delete(k)))}>
          Effacer les filtres
        </button>
      ) : null}
    </div>
  );
}

export function FilterBar({ facets, total }: { facets: Facets; total: number }) {
  const { params, setOne, pending } = useFilterUrl();
  const [open, setOpen] = useState(false);
  const active = params.getAll("taille").length + params.getAll("couleur").length + ["min", "max", "promo"].filter((k) => params.get(k)).length;

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <button className="btn-outline px-4 py-2 lg:hidden" onClick={() => setOpen(true)}>
          <SlidersHorizontal size={16} /> Filtres{active ? ` (${active})` : ""}
        </button>
        <p className={`hidden text-sm text-stone sm:block ${pending ? "opacity-50" : ""}`}>{total} produit{total > 1 ? "s" : ""}</p>
        <select aria-label="Trier" value={params.get("tri") ?? ""} onChange={(e) => setOne("tri", e.target.value)}
          className="rounded-full border border-line bg-white px-4 py-2 text-sm">
          <option value="">Plus récents</option>
          <option value="prix-croissant">Prix croissant</option>
          <option value="prix-decroissant">Prix décroissant</option>
        </select>
      </div>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-cream p-6">
            <div className="mb-6 flex items-center justify-between">
              <p className="font-serif text-2xl">Filtres</p>
              <button className="btn-ghost" onClick={() => setOpen(false)} aria-label="Fermer"><X /></button>
            </div>
            <FilterPanel facets={facets} />
            <button className="btn-primary mt-8 w-full" onClick={() => setOpen(false)}>Voir les {total} produits</button>
          </div>
        </div>
      ) : null}
    </>
  );
}

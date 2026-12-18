"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import { ProductImage } from "@/components/product-image";
import { deleteProductAction, saveProductAction, type ProductPayload } from "@/app/admin/actions";
import { ConfirmButton } from "./form";

type Img = ProductPayload["images"][number];
type Variant = ProductPayload["variants"][number] & { key: string };

const EMPTY: ProductPayload = {
  id: null, name: "", slug: "", description: "", details: "", categoryId: null, price: 0, compareAtPrice: null,
  isNew: true, isFeatured: false, published: false, images: [], variants: [],
};

const COMMON_COLORS: Record<string, string> = {
  noir: "#1a1816", blanc: "#ffffff", ecru: "#efe8da", beige: "#d9c7a7", marron: "#6b4a32", camel: "#b68a57",
  rouge: "#a3322a", bordeaux: "#6d1f2a", rose: "#e7a9b5", orange: "#d9772b", jaune: "#e3b93b", vert: "#3f6b4a",
  kaki: "#7a7a4f", bleu: "#2f4f8a", marine: "#1f2a44", ciel: "#9cc3e0", violet: "#6a4c93", gris: "#8a8a8a", or: "#c9a24a",
};
const guessHex = (name: string) => COMMON_COLORS[name.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")] ?? "#cccccc";
const key = () => Math.random().toString(36).slice(2);

/** Réduit la photo dans le navigateur avant l'envoi : plus rapide sur un réseau mobile. */
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) return file;
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const max = 1800;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res) => canvas.toBlob((b) => res(b ?? file), "image/jpeg", 0.85));
}

export function ProductEditor({ initial, categories, blobEnabled }: { initial?: ProductPayload; categories: { id: number; name: string }[]; blobEnabled: boolean }) {
  const router = useRouter();
  const start = initial ?? EMPTY;
  const [f, setF] = useState<ProductPayload>(start);
  const [variants, setVariants] = useState<Variant[]>(start.variants.map((v) => ({ ...v, key: key() })));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [uploading, setUploading] = useState(0);
  const [urlInput, setUrlInput] = useState("");
  const [gen, setGen] = useState({ sizes: "25 cl, 33 cl, 50 cl, 1 L", colors: "Nature", stock: "0" });
  const [pending, startSave] = useTransition();

  const set = <K extends keyof ProductPayload>(k: K, v: ProductPayload[K]) => setF((x) => ({ ...x, [k]: v }));
  const colors = useMemo(() => [...new Set(variants.map((v) => v.color).filter(Boolean))], [variants]);
  const totalStock = variants.reduce((s, v) => s + (v.stock || 0), 0);

  const setImg = (i: number, patch: Partial<Img>) => set("images", f.images.map((im, j) => (j === i ? { ...im, ...patch } : im)));
  const moveImg = (i: number, d: number) => {
    const arr = [...f.images];
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    set("images", arr);
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setError("");
    const added: Img[] = [];
    for (const file of Array.from(files).slice(0, 10)) {
      setUploading((n) => n + 1);
      try {
        const body = new FormData();
        body.append("file", new File([await shrink(file)], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }));
        const res = await fetch("/api/admin/upload", { method: "POST", body });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Échec de l'envoi.");
        added.push({ url: data.url, alt: f.name, color: null });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Échec de l'envoi.");
      } finally {
        setUploading((n) => n - 1);
      }
    }
    setF((x) => ({ ...x, images: [...x.images, ...added] }));
  };

  const generate = () => {
    const sizes = gen.sizes.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    const cols = gen.colors.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    if (!sizes.length || !cols.length) return setError("Indiquez au moins un format et une variante (par défaut : Nature).");
    const next = [...variants];
    for (const c of cols) for (const s of sizes) {
      if (!next.some((v) => v.size.toUpperCase() === s.toUpperCase() && v.color.toLowerCase() === c.toLowerCase())) {
        next.push({ key: key(), id: null, size: s, color: c, colorHex: guessHex(c), sku: "", stock: Number(gen.stock) || 0, price: null });
      }
    }
    setVariants(next);
    setError("");
  };

  const setVar = (k: string, patch: Partial<Variant>) => setVariants((vs) => vs.map((v) => (v.key === k ? { ...v, ...patch } : v)));

  const save = () => {
    setError("");
    setSaved("");
    startSave(async () => {
      const res = await saveProductAction({ ...f, variants: variants.map((v) => ({ id: v.id, size: v.size, color: v.color, colorHex: v.colorHex, sku: v.sku, stock: v.stock, price: v.price })) });
      if (res.error) return setError(res.error);
      setSaved("Produit enregistré.");
      if (!f.id && res.id) router.replace(`/admin/produits/${res.id}`);
      else router.refresh();
    });
  };

  return (
    <div className="space-y-6 pb-24">
      <Link href="/admin/produits" className="text-sm underline">← Produits</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl">{f.id ? f.name || "Produit" : "Nouveau produit"}</h1>
        {f.id ? <Link href={`/produit/${f.slug}`} target="_blank" className="text-sm underline">Voir sur le site</Link> : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section className="card space-y-4 p-5">
            <div><label className="label" htmlFor="name">Nom du produit</label><input id="name" value={f.name} onChange={(e) => set("name", e.target.value)} className="field" placeholder="Ex. : Jus de bissap" /></div>
            <div><label className="label" htmlFor="description">Description</label><textarea id="description" rows={5} value={f.description} onChange={(e) => set("description", e.target.value)} className="field" placeholder="Goût, fruits utilisés, moments pour le déguster…" /></div>
            <div><label className="label" htmlFor="details">Ingrédients et conservation</label><textarea id="details" rows={3} value={f.details} onChange={(e) => set("details", e.target.value)} className="field" placeholder="Ingrédients, conservation au frais…" /></div>
          </section>

          <section className="card p-5">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-serif text-xl">Photos</h2><span className="text-xs text-stone">La première photo est la photo principale</span></div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {f.images.map((im, i) => (
                <div key={im.url + i} className="space-y-2">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-sand">
                    <ProductImage src={im.url} alt="" fill sizes="200px" className="object-cover" />
                    {i === 0 ? <span className="absolute left-2 top-2 rounded-full bg-ink px-2 py-0.5 text-[11px] text-cream">Principale</span> : null}
                  </div>
                  <div className="flex items-center justify-between">
                    <button type="button" onClick={() => moveImg(i, -1)} className="btn-ghost p-1.5" aria-label="Avancer"><ArrowLeft size={16} /></button>
                    <button type="button" onClick={() => set("images", f.images.filter((_, j) => j !== i))} className="btn-ghost p-1.5 text-danger" aria-label="Retirer"><Trash2 size={16} /></button>
                    <button type="button" onClick={() => moveImg(i, 1)} className="btn-ghost p-1.5" aria-label="Reculer"><ArrowRight size={16} /></button>
                  </div>
                  {colors.length ? (
                    <select value={im.color ?? ""} onChange={(e) => setImg(i, { color: e.target.value || null })} className="field py-1.5 text-sm" aria-label="Couleur de la photo">
                      <option value="">Toutes variantes</option>
                      {colors.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  ) : null}
                </div>
              ))}
              {blobEnabled ? (
                <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line text-sm text-stone hover:border-ink">
                  {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />}
                  {uploading ? "Envoi…" : "Ajouter des photos"}
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
                </label>
              ) : null}
            </div>
            {!blobEnabled ? (
              <div className="mt-4 space-y-2">
                <p className="text-xs text-stone">L&apos;envoi de photos depuis le téléphone sera actif quand le stockage sera branché. En attendant, collez l&apos;adresse d&apos;une image.</p>
                <div className="flex gap-2">
                  <input value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="https://…" className="field py-2" />
                  <button type="button" className="btn-outline px-4 py-2" onClick={() => { if (urlInput.trim()) { set("images", [...f.images, { url: urlInput.trim(), alt: f.name, color: null }]); setUrlInput(""); } }}>Ajouter</button>
                </div>
              </div>
            ) : null}
          </section>

          <section className="card p-5">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-serif text-xl">Formats, prix et stock</h2><span className="text-sm text-stone">{totalStock} pièce(s) au total</span></div>
            <div className="mb-5 grid gap-2 rounded-xl bg-sand p-4 sm:grid-cols-[1fr_1fr_90px_auto] sm:items-end">
              <div><label className="label text-xs">Formats</label><input value={gen.sizes} onChange={(e) => setGen({ ...gen, sizes: e.target.value })} className="field py-2" placeholder="25 cl, 33 cl, 50 cl, 1 L" /></div>
              <div><label className="label text-xs">Variantes (laisser « Nature »)</label><input value={gen.colors} onChange={(e) => setGen({ ...gen, colors: e.target.value })} className="field py-2" placeholder="Nature" /></div>
              <div><label className="label text-xs">Stock</label><input value={gen.stock} onChange={(e) => setGen({ ...gen, stock: e.target.value })} inputMode="numeric" className="field py-2" /></div>
              <button type="button" onClick={generate} className="btn-primary px-4 py-2.5"><Plus size={16} /> Créer</button>
            </div>
            {variants.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead><tr className="text-left text-xs text-stone"><th className="pb-2">Format</th><th className="pb-2">Variante</th><th className="pb-2">Teinte</th><th className="pb-2">Stock</th><th className="pb-2">Prix spécial</th><th /></tr></thead>
                  <tbody className="divide-y divide-line">
                    {variants.map((v) => (
                      <tr key={v.key}>
                        <td className="py-2 pr-2"><input value={v.size} onChange={(e) => setVar(v.key, { size: e.target.value })} className="field w-20 px-2 py-1.5" /></td>
                        <td className="py-2 pr-2"><input value={v.color} onChange={(e) => setVar(v.key, { color: e.target.value })} className="field w-32 px-2 py-1.5" /></td>
                        <td className="py-2 pr-2"><input type="color" value={v.colorHex} onChange={(e) => setVar(v.key, { colorHex: e.target.value })} className="h-9 w-12 cursor-pointer rounded border border-line" aria-label="Teinte" /></td>
                        <td className="py-2 pr-2"><input value={v.stock} inputMode="numeric" onChange={(e) => setVar(v.key, { stock: Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0) })} className="field w-20 px-2 py-1.5" /></td>
                        <td className="py-2 pr-2"><input value={v.price ?? ""} inputMode="numeric" placeholder="—" onChange={(e) => setVar(v.key, { price: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null })} className="field w-28 px-2 py-1.5" /></td>
                        <td className="py-2"><button type="button" onClick={() => setVariants((vs) => vs.filter((x) => x.key !== v.key))} className="btn-ghost p-1.5 text-danger" aria-label="Supprimer"><Trash2 size={16} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="text-sm text-stone">Aucun format. Indiquez les formats (ex. : 25 cl, 50 cl, 1 L) ci-dessus puis « Créer ».</p>}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card space-y-4 p-5">
            <label className="flex items-center justify-between gap-3">
              <span><span className="font-medium">En ligne</span><span className="block text-xs text-stone">Visible par les clients</span></span>
              <input type="checkbox" checked={f.published} onChange={(e) => set("published", e.target.checked)} className="h-5 w-5 accent-[#1a1816]" />
            </label>
            <label className="flex items-center justify-between gap-3"><span>Afficher dans les nouveautés</span><input type="checkbox" checked={f.isNew} onChange={(e) => set("isNew", e.target.checked)} className="h-5 w-5 accent-[#1a1816]" /></label>
            <label className="flex items-center justify-between gap-3"><span>Afficher dans les populaires</span><input type="checkbox" checked={f.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} className="h-5 w-5 accent-[#1a1816]" /></label>
          </section>
          <section className="card space-y-4 p-5">
            <div><label className="label" htmlFor="price">Prix (FCFA)</label><input id="price" inputMode="numeric" value={f.price || ""} onChange={(e) => set("price", Number(e.target.value.replace(/\D/g, "")) || 0)} className="field" /></div>
            <div><label className="label" htmlFor="compare">Ancien prix barré (promotion)</label><input id="compare" inputMode="numeric" value={f.compareAtPrice ?? ""} onChange={(e) => set("compareAtPrice", e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null)} className="field" placeholder="Laisser vide sans promotion" /></div>
            <div>
              <label className="label" htmlFor="cat">Catégorie</label>
              <select id="cat" value={f.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value ? Number(e.target.value) : null)} className="field">
                <option value="">Sans catégorie</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className="label" htmlFor="slug">Adresse de la page (facultatif)</label><input id="slug" value={f.slug} onChange={(e) => set("slug", e.target.value)} className="field" placeholder="créée à partir du nom" /></div>
          </section>
          {f.id ? (
            <form action={deleteProductAction} className="text-right">
              <input type="hidden" name="id" value={f.id} />
              <ConfirmButton message="Supprimer définitivement ce produit ? Les anciennes commandes restent intactes.">Supprimer le produit</ConfirmButton>
            </form>
          ) : null}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-cream/95 p-4 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-5xl items-center justify-end gap-4">
          {error ? <p className="text-sm text-danger" role="alert">{error}</p> : null}
          {saved && !error ? <p className="text-sm text-success">{saved}</p> : null}
          <button onClick={save} disabled={pending || uploading > 0} className="btn-primary">{pending ? "Enregistrement…" : "Enregistrer"}</button>
        </div>
      </div>
    </div>
  );
}

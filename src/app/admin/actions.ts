"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db, schema, withTransaction } from "@/db";
import {
  clearAttempts, createSession, destroySession, getAdmin, hashPassword, recordAttempt, requireAdmin, requireOwner, tooManyAttempts, verifyPassword,
} from "@/lib/auth";
import { changeOrderStatus, markPaymentReceived } from "@/lib/orders";
import { slugify } from "@/lib/format";
import { SETTING_DEFAULTS, type SettingKey } from "@/lib/settings";
import type { OrderStatus } from "@/lib/labels";

export type FormState = { ok?: boolean; error?: string; message?: string } | null;

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const n = (fd: FormData, k: string) => {
  const v = s(fd, k).replace(/\s/g, "");
  return v === "" ? null : Number.isFinite(Number(v)) ? Math.round(Number(v)) : null;
};
const b = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";

function revalidateShop() {
  revalidatePath("/", "layout");
}

/* ---------- Connexion ---------- */

export async function adminLoginAction(_p: FormState, fd: FormData): Promise<FormState> {
  const email = s(fd, "email").toLowerCase();
  const key = `admin:${email}`;
  if (await tooManyAttempts(key)) return { error: "Trop de tentatives. Réessayez dans 15 minutes." };
  const [a] = await db.select().from(schema.admins).where(and(eq(schema.admins.email, email), eq(schema.admins.active, true)));
  if (!a || !(await verifyPassword(String(fd.get("password") ?? ""), a.passwordHash))) {
    await recordAttempt(key);
    return { error: "E-mail ou mot de passe incorrect." };
  }
  await clearAttempts(key);
  await createSession("admin", a.id);
  redirect("/admin");
}

export async function adminLogoutAction() {
  await destroySession("admin");
  redirect("/admin/connexion");
}

/**
 * Création du tout premier compte (propriétaire). Ne marche que s'il n'existe aucun compte.
 * Deux façons, au choix :
 *  - SETUP_EMAIL défini dans Vercel : seul cet e-mail peut créer le compte, sans code ;
 *  - sinon, le code SETUP_TOKEN défini dans Vercel.
 * Dès qu'un compte existe, cette page et cette action sont fermées.
 */
export async function setupAction(_p: FormState, fd: FormData): Promise<FormState> {
  const setupEmail = process.env.SETUP_EMAIL?.trim().toLowerCase();
  const expected = process.env.SETUP_TOKEN;
  if (!setupEmail && !expected) return { error: "La création du premier compte n'est pas activée." };
  if (await tooManyAttempts("setup")) return { error: "Trop de tentatives. Réessayez dans 15 minutes." };
  if (setupEmail) {
    if (s(fd, "email").toLowerCase() !== setupEmail) {
      await recordAttempt("setup");
      return { error: "Cette adresse n'est pas celle prévue pour le premier compte." };
    }
  } else if (s(fd, "token") !== expected) {
    await recordAttempt("setup");
    return { error: "Code d'installation incorrect." };
  }
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.admins);
  if (count > 0) return { error: "Un compte administrateur existe déjà. Connectez-vous." };
  const p = z.object({ name: z.string().min(1).max(80), email: z.email(), password: z.string().min(10).max(100) })
    .safeParse({ name: s(fd, "name"), email: s(fd, "email").toLowerCase(), password: String(fd.get("password") ?? "") });
  if (!p.success) return { error: "Nom, e-mail valide et mot de passe de 10 caractères minimum." };
  const [a] = await db.insert(schema.admins).values({
    name: p.data.name, email: p.data.email, passwordHash: await hashPassword(p.data.password), role: "owner",
  }).returning({ id: schema.admins.id });
  await createSession("admin", a.id);
  redirect("/admin");
}

/* ---------- Commandes ---------- */

export async function setOrderStatusAction(_p: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = n(fd, "orderId");
  const to = s(fd, "to") as OrderStatus;
  if (!id) return { error: "Commande inconnue." };
  try {
    await changeOrderStatus(id, to, admin.name, { note: s(fd, "note").slice(0, 300), courierId: n(fd, "courierId") });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur." };
  }
  revalidatePath(`/admin/commandes/${id}`);
  revalidatePath("/admin/commandes");
  return { ok: true };
}

export async function markPaidAction(_p: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = n(fd, "orderId");
  if (!id) return { error: "Commande inconnue." };
  try {
    await markPaymentReceived(id, admin.name, s(fd, "reference") || undefined);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur." };
  }
  revalidatePath(`/admin/commandes/${id}`);
  return { ok: true };
}

export async function setCourierAction(fd: FormData) {
  await requireAdmin();
  const id = n(fd, "orderId");
  if (!id) return;
  await db.update(schema.orders).set({ courierId: n(fd, "courierId"), updatedAt: new Date() }).where(eq(schema.orders.id, id));
  revalidatePath(`/admin/commandes/${id}`);
}

/* ---------- Produits ---------- */

const productSchema = z.object({
  id: z.number().int().positive().nullable(),
  name: z.string().trim().min(1, "Le nom est obligatoire.").max(120),
  slug: z.string().trim().max(90),
  description: z.string().max(5000),
  details: z.string().max(3000),
  categoryId: z.number().int().positive().nullable(),
  price: z.number().int().min(0, "Prix invalide."),
  compareAtPrice: z.number().int().min(0).nullable(),
  isNew: z.boolean(),
  isFeatured: z.boolean(),
  published: z.boolean(),
  images: z.array(z.object({ url: z.string().min(1).max(500), alt: z.string().max(200), color: z.string().max(40).nullable() })).max(15),
  variants: z.array(z.object({
    id: z.number().int().positive().nullable(),
    size: z.string().trim().min(1, "Chaque variante a besoin d'un format.").max(20),
    color: z.string().trim().min(1, "Chaque variante a besoin d'un nom (ex. : Nature).").max(40),
    colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide."),
    sku: z.string().max(60),
    stock: z.number().int().min(0, "Le stock ne peut pas être négatif.").max(100000),
    price: z.number().int().min(0).nullable(),
  })).max(80),
});
export type ProductPayload = z.infer<typeof productSchema>;

export async function saveProductAction(payload: ProductPayload): Promise<{ error?: string; id?: number }> {
  const admin = await requireAdmin();
  const p = productSchema.safeParse(payload);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Données invalides." };
  const d = p.data;
  const combos = new Set(d.variants.map((v) => `${v.size.toUpperCase()}|${v.color.toLowerCase()}`));
  if (combos.size !== d.variants.length) return { error: "Deux lignes ont le même format et la même variante." };
  for (const im of d.images) {
    if (!/^https:\/\//.test(im.url) && !im.url.startsWith("/placeholders/")) return { error: "Adresse d'image invalide." };
  }

  let slug = slugify(d.slug || d.name) || `produit-${Date.now()}`;
  const clash = await db.select({ id: schema.products.id }).from(schema.products)
    .where(d.id ? and(eq(schema.products.slug, slug), ne(schema.products.id, d.id)) : eq(schema.products.slug, slug));
  if (clash.length) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  const id = await withTransaction(async (tx) => {
    const values = {
      name: d.name, slug, description: d.description, details: d.details, categoryId: d.categoryId,
      price: d.price, compareAtPrice: d.compareAtPrice && d.compareAtPrice > d.price ? d.compareAtPrice : null,
      isNew: d.isNew, isFeatured: d.isFeatured, published: d.published, updatedAt: new Date(),
    };
    let productId = d.id;
    if (productId) {
      await tx.update(schema.products).set(values).where(eq(schema.products.id, productId));
    } else {
      const [row] = await tx.insert(schema.products).values(values).returning({ id: schema.products.id });
      productId = row.id;
    }

    await tx.delete(schema.productImages).where(eq(schema.productImages.productId, productId));
    if (d.images.length) {
      await tx.insert(schema.productImages).values(d.images.map((im, i) => ({ productId: productId!, url: im.url, alt: im.alt, color: im.color, position: i })));
    }

    const existing = await tx.select().from(schema.variants).where(eq(schema.variants.productId, productId));
    const keepIds = d.variants.map((v) => v.id).filter((x): x is number => !!x);
    // Variantes retirées : désactivées (et non supprimées) pour garder l'historique des commandes.
    const removed = existing.filter((e) => !keepIds.includes(e.id)).map((e) => e.id);
    if (removed.length) await tx.update(schema.variants).set({ active: false, size: sql`${schema.variants.size} || '~' || ${schema.variants.id}` }).where(inArray(schema.variants.id, removed));

    for (const v of d.variants) {
      const prev = v.id ? existing.find((e) => e.id === v.id) : undefined;
      if (prev) {
        await tx.update(schema.variants).set({ size: v.size, color: v.color, colorHex: v.colorHex, sku: v.sku, stock: v.stock, price: v.price, active: true })
          .where(eq(schema.variants.id, prev.id));
        if (prev.stock !== v.stock) {
          await tx.insert(schema.stockMovements).values({ variantId: prev.id, quantity: v.stock - prev.stock, reason: "adjustment", note: `Modifié par ${admin.name}` });
        }
      } else {
        const [nv] = await tx.insert(schema.variants).values({
          productId, size: v.size, color: v.color, colorHex: v.colorHex, sku: v.sku, stock: v.stock, price: v.price,
        }).returning({ id: schema.variants.id });
        if (v.stock) await tx.insert(schema.stockMovements).values({ variantId: nv.id, quantity: v.stock, reason: "initial", note: `Créé par ${admin.name}` });
      }
    }
    return productId;
  });

  revalidateShop();
  return { id };
}

export async function deleteProductAction(fd: FormData) {
  await requireAdmin();
  const id = n(fd, "id");
  if (id) {
    await db.delete(schema.products).where(eq(schema.products.id, id));
    revalidateShop();
  }
  redirect("/admin/produits");
}

export async function togglePublishedAction(fd: FormData) {
  await requireAdmin();
  const id = n(fd, "id");
  if (!id) return;
  await db.update(schema.products).set({ published: sql`not ${schema.products.published}`, updatedAt: new Date() }).where(eq(schema.products.id, id));
  revalidateShop();
}

export async function deleteDemoProductsAction() {
  await requireAdmin();
  await db.delete(schema.products).where(eq(schema.products.isDemo, true));
  revalidateShop();
}

/* ---------- Catégories ---------- */

export async function saveCategoryAction(_p: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = n(fd, "id");
  const name = s(fd, "name").slice(0, 60);
  if (!name) return { error: "Le nom est obligatoire." };
  const slug = slugify(s(fd, "slug") || name);
  const values = { name, slug, description: s(fd, "description").slice(0, 500), parentId: n(fd, "parentId"), position: n(fd, "position") ?? 0, active: b(fd, "active") };
  const clash = await db.select({ id: schema.categories.id }).from(schema.categories)
    .where(id ? and(eq(schema.categories.slug, slug), ne(schema.categories.id, id)) : eq(schema.categories.slug, slug));
  if (clash.length) return { error: "Une catégorie porte déjà ce nom." };
  if (id) await db.update(schema.categories).set(values).where(eq(schema.categories.id, id));
  else await db.insert(schema.categories).values(values);
  revalidateShop();
  return { ok: true, message: "Enregistré." };
}

export async function deleteCategoryAction(fd: FormData) {
  await requireAdmin();
  const id = n(fd, "id");
  if (!id) return;
  await db.update(schema.categories).set({ parentId: null }).where(eq(schema.categories.parentId, id));
  await db.delete(schema.categories).where(eq(schema.categories.id, id));
  revalidateShop();
}

/* ---------- Livraison ---------- */

export async function saveZoneAction(_p: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = n(fd, "id");
  const name = s(fd, "name").slice(0, 80);
  const fee = n(fd, "fee");
  if (!name || fee === null || fee < 0) return { error: "Nom et tarif obligatoires." };
  const values = { name, description: s(fd, "description").slice(0, 200), fee, delay: s(fd, "delay").slice(0, 80), codAllowed: b(fd, "codAllowed"), isPickup: b(fd, "isPickup"), active: b(fd, "active"), position: n(fd, "position") ?? 0 };
  if (id) await db.update(schema.deliveryZones).set(values).where(eq(schema.deliveryZones.id, id));
  else await db.insert(schema.deliveryZones).values(values);
  revalidateShop();
  return { ok: true, message: "Enregistré." };
}

export async function deleteZoneAction(fd: FormData) {
  await requireAdmin();
  const id = n(fd, "id");
  if (id) await db.delete(schema.deliveryZones).where(eq(schema.deliveryZones.id, id));
  revalidateShop();
}

/* ---------- Livreurs ---------- */

export async function saveCourierAction(_p: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = n(fd, "id");
  const name = s(fd, "name").slice(0, 80);
  const phone = s(fd, "phone").slice(0, 30);
  if (!name || !phone) return { error: "Nom et téléphone obligatoires." };
  const values = { name, phone, zones: s(fd, "zones").slice(0, 200), active: b(fd, "active") };
  if (id) await db.update(schema.couriers).set(values).where(eq(schema.couriers.id, id));
  else await db.insert(schema.couriers).values(values);
  revalidatePath("/admin/livreurs");
  return { ok: true, message: "Enregistré." };
}

export async function deleteCourierAction(fd: FormData) {
  await requireAdmin();
  const id = n(fd, "id");
  if (id) await db.delete(schema.couriers).where(eq(schema.couriers.id, id));
  revalidatePath("/admin/livreurs");
}

/* ---------- Codes promo ---------- */

export async function savePromoAction(_p: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = n(fd, "id");
  const code = s(fd, "code").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 30);
  const type = s(fd, "type") === "amount" ? "amount" : "percent";
  const value = n(fd, "value");
  if (!code || !value || value <= 0 || (type === "percent" && value > 100)) return { error: "Code et valeur valides obligatoires (1 à 100 pour un pourcentage)." };
  const date = (k: string) => (s(fd, k) ? new Date(`${s(fd, k)}T00:00:00Z`) : null);
  const values = { code, type, value, minAmount: n(fd, "minAmount") ?? 0, startsAt: date("startsAt"), endsAt: date("endsAt") ? new Date(date("endsAt")!.getTime() + 86399000) : null, usageLimit: n(fd, "usageLimit"), active: b(fd, "active") } as const;
  const clash = await db.select({ id: schema.promoCodes.id }).from(schema.promoCodes)
    .where(id ? and(eq(schema.promoCodes.code, code), ne(schema.promoCodes.id, id)) : eq(schema.promoCodes.code, code));
  if (clash.length) return { error: "Ce code existe déjà." };
  if (id) await db.update(schema.promoCodes).set(values).where(eq(schema.promoCodes.id, id));
  else await db.insert(schema.promoCodes).values(values);
  revalidatePath("/admin/promos");
  return { ok: true, message: "Enregistré." };
}

export async function deletePromoAction(fd: FormData) {
  await requireAdmin();
  const id = n(fd, "id");
  if (id) await db.delete(schema.promoCodes).where(eq(schema.promoCodes.id, id));
  revalidatePath("/admin/promos");
}

/* ---------- Messages ---------- */

export async function toggleMessageReadAction(fd: FormData) {
  await requireAdmin();
  const id = n(fd, "id");
  if (id) await db.update(schema.contactMessages).set({ read: sql`not ${schema.contactMessages.read}` }).where(eq(schema.contactMessages.id, id));
  revalidatePath("/admin/messages");
}

/* ---------- Réglages et équipe ---------- */

export async function saveSettingsAction(_p: FormState, fd: FormData): Promise<FormState> {
  await requireOwner();
  const keys = Object.keys(SETTING_DEFAULTS) as SettingKey[];
  for (const key of keys) {
    if (!fd.has(key)) continue;
    const value = String(fd.get(key) ?? "").trim().slice(0, 2000);
    await db.insert(schema.settings).values({ key, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value } });
  }
  revalidateShop();
  return { ok: true, message: "Réglages enregistrés." };
}

export async function addAdminAction(_p: FormState, fd: FormData): Promise<FormState> {
  await requireOwner();
  const p = z.object({ name: z.string().min(1).max(80), email: z.email(), password: z.string().min(10).max(100), role: z.enum(["owner", "staff"]) })
    .safeParse({ name: s(fd, "name"), email: s(fd, "email").toLowerCase(), password: String(fd.get("password") ?? ""), role: s(fd, "role") || "staff" });
  if (!p.success) return { error: "Nom, e-mail valide et mot de passe de 10 caractères minimum." };
  const [exists] = await db.select({ id: schema.admins.id }).from(schema.admins).where(eq(schema.admins.email, p.data.email));
  if (exists) return { error: "Ce compte existe déjà." };
  await db.insert(schema.admins).values({ name: p.data.name, email: p.data.email, role: p.data.role, passwordHash: await hashPassword(p.data.password) });
  revalidatePath("/admin/reglages");
  return { ok: true, message: "Accès créé." };
}

export async function toggleAdminAction(fd: FormData) {
  const me = await requireOwner();
  const id = n(fd, "id");
  if (!id || id === me.id) return;
  await db.update(schema.admins).set({ active: sql`not ${schema.admins.active}` }).where(eq(schema.admins.id, id));
  revalidatePath("/admin/reglages");
}

export async function changePasswordAction(_p: FormState, fd: FormData): Promise<FormState> {
  const me = await getAdmin();
  if (!me) redirect("/admin/connexion");
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  if (!(await verifyPassword(current, me.passwordHash))) return { error: "Mot de passe actuel incorrect." };
  if (next.length < 10) return { error: "Le nouveau mot de passe doit faire au moins 10 caractères." };
  await db.update(schema.admins).set({ passwordHash: await hashPassword(next) }).where(eq(schema.admins.id, me.id));
  return { ok: true, message: "Mot de passe modifié." };
}

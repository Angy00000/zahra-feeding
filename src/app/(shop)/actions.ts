"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { quoteCart, type Quote } from "@/lib/pricing";
import { createOrder, CheckoutError, submitPaymentReference } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { getPaymentOptions } from "@/lib/payments";
import { normalizePhone } from "@/lib/format";
import {
  clearAttempts, createSession, destroySession, getCustomer, hashPassword, recordAttempt, tooManyAttempts, verifyPassword,
} from "@/lib/auth";

const cartSchema = z.array(z.object({ variantId: z.coerce.number().int().positive(), quantity: z.coerce.number().int().min(1).max(20) })).max(50);

export async function quoteAction(items: unknown, zoneId?: number | null, promoCode?: string | null): Promise<Quote> {
  const parsed = cartSchema.safeParse(items);
  return quoteCart(parsed.success ? parsed.data : [], { zoneId: zoneId ?? null, promoCode: promoCode ?? null });
}

export type CheckoutState = { ok: false; errors: string[]; fieldErrors?: Record<string, string> } | { ok: true; token: string } | null;

const checkoutSchema = z.object({
  firstName: z.string().trim().min(1, "Indiquez votre prénom.").max(60),
  lastName: z.string().trim().min(1, "Indiquez votre nom.").max(60),
  phone: z.string().trim().min(1, "Indiquez votre téléphone."),
  email: z.union([z.literal(""), z.email("Adresse e-mail invalide.")]),
  zoneId: z.coerce.number().int().positive("Choisissez une zone de livraison."),
  address: z.string().trim().min(4, "Indiquez votre adresse de livraison.").max(300),
  landmark: z.string().trim().max(200),
  note: z.string().trim().max(500),
  paymentMethod: z.enum(["cod", "wave", "orange_money"], { message: "Choisissez un moyen de paiement." }),
  promoCode: z.string().trim().max(40),
  items: z.string(),
});

export async function placeOrderAction(_prev: CheckoutState, fd: FormData): Promise<CheckoutState> {
  const raw = Object.fromEntries(["firstName", "lastName", "phone", "email", "zoneId", "address", "landmark", "note", "paymentMethod", "promoCode", "items"].map((k) => [k, String(fd.get(k) ?? "")]));
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { ok: false, errors: ["Certains champs sont à compléter."], fieldErrors };
  }
  const d = parsed.data;
  const phone = normalizePhone(d.phone);
  if (!phone) return { ok: false, errors: ["Numéro de téléphone invalide."], fieldErrors: { phone: "Numéro sénégalais à 9 chiffres, par exemple 77 123 45 67." } };

  let items;
  try {
    items = cartSchema.parse(JSON.parse(d.items));
  } catch {
    return { ok: false, errors: ["Votre panier n'a pas pu être lu. Rechargez la page."] };
  }

  const settings = await getSettings();
  if (!getPaymentOptions(settings).some((o) => o.method === d.paymentMethod)) {
    return { ok: false, errors: ["Ce moyen de paiement n'est pas disponible."] };
  }
  const customer = await getCustomer();

  try {
    const res = await createOrder({
      items, firstName: d.firstName, lastName: d.lastName, phone, email: d.email.toLowerCase(),
      zoneId: d.zoneId, address: d.address, landmark: d.landmark, note: d.note,
      paymentMethod: d.paymentMethod, promoCode: d.promoCode || null, customerId: customer?.id ?? null,
    });
    revalidatePath("/admin");
    return { ok: true, token: res.trackingToken };
  } catch (e) {
    if (e instanceof CheckoutError) return { ok: false, errors: e.problems };
    console.error("placeOrder", e);
    return { ok: false, errors: ["Une erreur est survenue. Votre commande n'a pas été enregistrée, réessayez dans un instant."] };
  }
}

export async function submitReferenceAction(token: string, _prev: string | null, fd: FormData): Promise<string | null> {
  const ref = String(fd.get("reference") ?? "").trim().slice(0, 80);
  if (ref.length < 4) return "Indiquez la référence de la transaction (au moins 4 caractères).";
  try {
    await submitPaymentReference(token, ref);
  } catch {
    return "Commande introuvable.";
  }
  revalidatePath(`/suivi/${token}`);
  return null;
}

export async function contactAction(_prev: { ok: boolean; error?: string } | null, fd: FormData) {
  const schemaContact = z.object({
    name: z.string().trim().min(1).max(80),
    phone: z.string().trim().max(30),
    email: z.union([z.literal(""), z.email()]),
    message: z.string().trim().min(5).max(2000),
    website: z.string().max(0),
  });
  const p = schemaContact.safeParse(Object.fromEntries(["name", "phone", "email", "message", "website"].map((k) => [k, String(fd.get(k) ?? "")])));
  if (!p.success) return { ok: false, error: "Vérifiez votre nom et votre message." };
  if (!p.data.phone && !p.data.email) return { ok: false, error: "Laissez un téléphone ou un e-mail pour qu'on puisse vous répondre." };
  await db.insert(schema.contactMessages).values({ name: p.data.name, phone: p.data.phone, email: p.data.email, message: p.data.message });
  return { ok: true };
}

/* ---------- Comptes clients ---------- */

export async function registerAction(_prev: string | null, fd: FormData): Promise<string | null> {
  const p = z.object({
    firstName: z.string().trim().min(1).max(60),
    lastName: z.string().trim().min(1).max(60),
    email: z.email(),
    phone: z.string(),
    password: z.string().min(8, "Le mot de passe doit faire au moins 8 caractères.").max(100),
  }).safeParse(Object.fromEntries(["firstName", "lastName", "email", "phone", "password"].map((k) => [k, String(fd.get(k) ?? "")])));
  if (!p.success) return p.error.issues[0]?.message.startsWith("Le mot") ? p.error.issues[0].message : "Vérifiez les informations saisies.";
  const phone = normalizePhone(p.data.phone);
  if (!phone) return "Numéro de téléphone invalide.";
  const email = p.data.email.toLowerCase();
  const [exists] = await db.select({ id: schema.customers.id }).from(schema.customers).where(eq(schema.customers.email, email));
  if (exists) return "Un compte existe déjà avec cette adresse e-mail. Connectez-vous.";
  const [c] = await db.insert(schema.customers).values({
    firstName: p.data.firstName, lastName: p.data.lastName, email, phone, passwordHash: await hashPassword(p.data.password),
  }).returning({ id: schema.customers.id });
  await createSession("customer", c.id);
  const next = String(fd.get("next") || "/compte");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/compte");
}

export async function loginAction(_prev: string | null, fd: FormData): Promise<string | null> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const key = `client:${email}`;
  if (await tooManyAttempts(key)) return "Trop de tentatives. Réessayez dans 15 minutes.";
  const [c] = await db.select().from(schema.customers).where(eq(schema.customers.email, email));
  if (!c || !(await verifyPassword(password, c.passwordHash))) {
    await recordAttempt(key);
    return "E-mail ou mot de passe incorrect.";
  }
  await clearAttempts(key);
  await createSession("customer", c.id);
  const next = String(fd.get("next") || "/compte");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/compte");
}

export async function logoutAction() {
  await destroySession("customer");
  redirect("/");
}

export async function updateProfileAction(_prev: string | null, fd: FormData): Promise<string | null> {
  const c = await getCustomer();
  if (!c) redirect("/compte/connexion");
  const firstName = String(fd.get("firstName") ?? "").trim().slice(0, 60);
  const lastName = String(fd.get("lastName") ?? "").trim().slice(0, 60);
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  if (!firstName || !lastName) return "Indiquez votre prénom et votre nom.";
  if (!phone) return "Numéro de téléphone invalide.";
  await db.update(schema.customers).set({ firstName, lastName, phone }).where(eq(schema.customers.id, c.id));
  revalidatePath("/compte");
  return "Vos informations sont enregistrées.";
}

export async function addAddressAction(_prev: string | null, fd: FormData): Promise<string | null> {
  const c = await getCustomer();
  if (!c) redirect("/compte/connexion");
  const address = String(fd.get("address") ?? "").trim().slice(0, 300);
  const landmark = String(fd.get("landmark") ?? "").trim().slice(0, 200);
  const label = String(fd.get("label") ?? "").trim().slice(0, 40) || "Domicile";
  const zoneId = Number(fd.get("zoneId")) || null;
  const phone = normalizePhone(String(fd.get("phone") ?? "")) ?? c.phone;
  if (address.length < 4) return "Indiquez l'adresse.";
  await db.insert(schema.addresses).values({ customerId: c.id, label, address, landmark, zoneId, phone });
  revalidatePath("/compte");
  return null;
}

export async function deleteAddressAction(fd: FormData) {
  const c = await getCustomer();
  if (!c) redirect("/compte/connexion");
  const id = Number(fd.get("id"));
  await db.delete(schema.addresses).where(and(eq(schema.addresses.id, id), eq(schema.addresses.customerId, c.id)));
  revalidatePath("/compte");
}

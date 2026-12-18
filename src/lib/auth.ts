import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { and, eq, gt, sql } from "drizzle-orm";
import { db, schema } from "@/db";

type Kind = "admin" | "customer";
const COOKIE = { admin: "zf_admin", customer: "zf_client" } as const;
const MAX_AGE = { admin: 60 * 60 * 12, customer: 60 * 60 * 24 * 30 } as const;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET manquant ou trop court (32 caractères minimum).");
  return new TextEncoder().encode(s);
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createSession(kind: Kind, id: number) {
  const token = await new SignJWT({ k: kind })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(id))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE[kind]}s`)
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE[kind], token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE[kind],
  });
}

export async function destroySession(kind: Kind) {
  (await cookies()).delete(COOKIE[kind]);
}

async function readSession(kind: Kind): Promise<number | null> {
  const token = (await cookies()).get(COOKIE[kind])?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.k !== kind || !payload.sub) return null;
    return Number(payload.sub);
  } catch {
    return null;
  }
}

export async function getAdmin() {
  const id = await readSession("admin");
  if (!id) return null;
  const [a] = await db.select().from(schema.admins)
    .where(and(eq(schema.admins.id, id), eq(schema.admins.active, true)));
  return a ?? null;
}

export async function requireAdmin() {
  const a = await getAdmin();
  if (!a) redirect("/admin/connexion");
  return a;
}

export async function requireOwner() {
  const a = await requireAdmin();
  if (a.role !== "owner") redirect("/admin");
  return a;
}

export async function getCustomer() {
  const id = await readSession("customer");
  if (!id) return null;
  const [c] = await db.select().from(schema.customers).where(eq(schema.customers.id, id));
  return c ?? null;
}

/** 5 tentatives par tranche de 15 minutes pour une même clé (e-mail + type). */
export async function tooManyAttempts(key: string): Promise<boolean> {
  const since = new Date(Date.now() - 15 * 60 * 1000);
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.loginAttempts)
    .where(and(eq(schema.loginAttempts.key, key), gt(schema.loginAttempts.createdAt, since)));
  return (row?.n ?? 0) >= 5;
}
export async function recordAttempt(key: string) {
  await db.insert(schema.loginAttempts).values({ key });
}
export async function clearAttempts(key: string) {
  await db.delete(schema.loginAttempts).where(eq(schema.loginAttempts.key, key));
}

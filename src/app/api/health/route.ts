import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db, withTransaction } from "@/db";

export const dynamic = "force-dynamic";

/** Vérifie que la base répond, en lecture simple et en transaction (utilisée pour les commandes). */
export async function GET() {
  try {
    await db.execute(sql`select 1`);
    await withTransaction(async (tx) => tx.execute(sql`select 1`));
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("health", e);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}

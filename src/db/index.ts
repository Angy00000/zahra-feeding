import { neon, neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { drizzle as drizzlePool } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

function url() {
  const u = process.env.DATABASE_URL;
  if (!u) throw new Error("DATABASE_URL manquant : ajoutez-le dans les variables d'environnement.");
  return u;
}

if (typeof globalThis.WebSocket !== "undefined") {
  neonConfig.webSocketConstructor = globalThis.WebSocket;
}

/** Accès rapide (HTTP) pour les lectures et les écritures simples. */
export const db = drizzle(neon(url()), { schema });

function makePoolDb(pool: Pool) {
  return drizzlePool(pool, { schema });
}
type PoolDb = ReturnType<typeof makePoolDb>;
export type Tx = Parameters<Parameters<PoolDb["transaction"]>[0]>[0];

/** Transaction interactive (commandes, stock) : tout passe ou rien ne passe. */
export async function withTransaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  const pool = new Pool({ connectionString: url() });
  try {
    return await makePoolDb(pool).transaction(fn);
  } finally {
    await pool.end();
  }
}

export { schema };

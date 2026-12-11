import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import { Pool } from "pg";
import * as schema from "./schema";
import fs from "fs";
import path from "path";

// Ensure latest .env is loaded if process.env.DATABASE_URL was stale
try {
  const envPath = path.resolve(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf-8");
    for (const line of envContent.split("\n")) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith("#")) {
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx !== -1) {
          const key = trimmed.slice(0, eqIdx).trim();
          let val = trimmed.slice(eqIdx + 1).trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          process.env[key] = val;
        }
      }
    }
  }
} catch {
  // ignore
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __arenaNextJsPostgresqlUrl?: string;
};

if (
  globalForDb.__arenaNextJsPostgresqlPool &&
  globalForDb.__arenaNextJsPostgresqlUrl !== databaseUrl
) {
  globalForDb.__arenaNextJsPostgresqlPool.end().catch(() => {});
  globalForDb.__arenaNextJsPostgresqlPool = undefined;
}

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
  globalForDb.__arenaNextJsPostgresqlUrl = databaseUrl;
}

export const db = drizzle(pool, { schema });

/**
 * Execute database queries inside a transaction scoped with PostgreSQL RLS session variables.
 */
export async function withUserRlsContext<T>(
  user: { id: number; role: string },
  fn: (tx: typeof db) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.current_user_id', ${String(user.id)}, true)`);
    await tx.execute(sql`SELECT set_config('app.current_user_role', ${user.role}, true)`);
    return fn(tx as unknown as typeof db);
  });
}

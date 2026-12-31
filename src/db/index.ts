import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

const cache = globalThis as unknown as { ciaventoDb?: Db };

/** Abre a conexão só no primeiro uso, para o build não precisar do banco. */
export function getDb(): Db {
  if (!cache.ciaventoDb) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL não está definida. Veja .env.example.");
    const pool = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 10_000 });
    pool.on("error", (error) => console.error("Conexão ociosa com o banco caiu:", error.message));
    cache.ciaventoDb = drizzle(pool, { schema });
  }
  return cache.ciaventoDb;
}

export * from "./schema";

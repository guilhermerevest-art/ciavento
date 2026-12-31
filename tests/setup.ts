import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

// Os testes APAGAM o banco, então exigem uma variável própria e um nome terminado em _test.
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || !new URL(url).pathname.endsWith("_test"))
    throw new Error("Defina TEST_DATABASE_URL apontando para um banco com nome terminado em _test.");
  const pool = new Pool({ connectionString: url });
  await pool.query("drop schema public cascade; create schema public; drop schema if exists drizzle cascade;");
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  await pool.end();
  process.env.DATABASE_URL = url;
}

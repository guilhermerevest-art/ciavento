// Roda no fim do build da Vercel. Só a branch main publicada em produção mexe no banco.
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { getDb } from "@/db";
import { ensureFirstAdmin } from "@/services/admin";

async function main() {
  const { VERCEL_ENV, VERCEL_GIT_COMMIT_REF } = process.env;
  if (VERCEL_ENV !== "production" || VERCEL_GIT_COMMIT_REF !== "main") {
    console.log("Não é a produção da main: o banco não foi alterado.");
    return;
  }
  const db = getDb();
  // As migrações rodam em uma transação: se uma falhar, nada muda e a publicação é interrompida.
  await migrate(db, { migrationsFolder: "drizzle" });
  console.log("Banco atualizado.");
  // Um dado de admin errado não impede a publicação: a loja continua no ar e o acesso é criado na próxima.
  const admin = await ensureFirstAdmin(db, process.env).catch((error: Error) => `NÃO CRIADO. ${error.message}`);
  console.log(`Administrador: ${admin}`);
  const { rows } = await db.execute<{ ssl: boolean }>(sql`select ssl from pg_stat_ssl where pid = pg_backend_pid()`);
  if (!rows[0]?.ssl) console.warn("ATENÇÃO: a conexão com o banco não usa TLS. Os dados trafegam sem criptografia.");
}
main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);

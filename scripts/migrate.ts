import { migrate } from "drizzle-orm/node-postgres/migrator";
import { getDb } from "../src/db";

async function main() {
  await migrate(getDb(), { migrationsFolder: "drizzle" });
  console.log("Banco atualizado.");
  process.exit(0);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});

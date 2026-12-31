// Cria um administrador, ou troca a senha de quem já existe, com ADMIN_EMAIL e ADMIN_PASSWORD.
import { getDb } from "@/db";
import { readAdminEnv, saveAdmin } from "@/services/admin";

async function main() {
  const input = readAdminEnv(process.env);
  await saveAdmin(getDb(), input);
  console.log(`Administrador pronto: ${input.email}`);
  process.exit(0);
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

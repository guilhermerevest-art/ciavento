// Cria um administrador, ou troca a senha de quem já existe:
//   ADMIN_EMAIL=voce@exemplo.com ADMIN_PASSWORD='senha longa' npm run db:admin
import { eq } from "drizzle-orm";
import { getDb, sessions, users } from "../src/db";
import { hashPassword } from "../src/lib/crypto";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email?.includes("@") || !password || password.length < 10)
    throw new Error("Defina ADMIN_EMAIL e ADMIN_PASSWORD (mínimo de 10 caracteres).");
  const passwordHash = await hashPassword(password);
  const [user] = await getDb()
    .insert(users)
    .values({ name: process.env.ADMIN_NAME || "Administrador", email, passwordHash, role: "admin" })
    .onConflictDoUpdate({ target: users.email, set: { passwordHash, role: "admin" } })
    .returning({ id: users.id });
  await getDb().delete(sessions).where(eq(sessions.userId, user!.id));
  console.log(`Administrador pronto: ${email}`);
  process.exit(0);
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

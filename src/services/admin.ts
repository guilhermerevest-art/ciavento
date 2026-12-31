import { eq } from "drizzle-orm";
import { sessions, users, type Db } from "@/db";
import { hashPassword } from "@/lib/crypto";

type Env = Record<string, string | undefined>;

export function readAdminEnv(env: Env) {
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.ADMIN_PASSWORD;
  if (!email?.includes("@")) throw new Error("ADMIN_EMAIL está vazio ou não é um e-mail.");
  if (!password || password.length < 10) throw new Error("ADMIN_PASSWORD precisa de pelo menos 10 caracteres.");
  return { email, password, name: env.ADMIN_NAME || "Administrador" };
}

/** Cria o administrador, ou troca a senha de quem já existe e encerra as sessões abertas. */
export async function saveAdmin(db: Db, input: ReturnType<typeof readAdminEnv>) {
  const passwordHash = await hashPassword(input.password);
  const [user] = await db
    .insert(users)
    .values({ name: input.name, email: input.email, passwordHash, role: "admin" })
    .onConflictDoUpdate({ target: users.email, set: { passwordHash, role: "admin" } })
    .returning({ id: users.id });
  await db.delete(sessions).where(eq(sessions.userId, user!.id));
}

/** Na publicação: cria o primeiro administrador e nunca mexe em um que já existe. */
export async function ensureFirstAdmin(db: Db, env: Env): Promise<"existe" | "criado" | "faltam dados"> {
  const [admin] = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin")).limit(1);
  if (admin) return "existe";
  if (!env.ADMIN_EMAIL && !env.ADMIN_PASSWORD) return "faltam dados";
  await saveAdmin(db, readAdminEnv(env));
  return "criado";
}

import { and, count, eq, gt, lt } from "drizzle-orm";
import { attempts, passwordLinks, sessions, users, type Db } from "@/db";
import { hashPassword, hashToken, newToken, verifyPassword } from "@/lib/crypto";
import { AppError } from "@/lib/errors";

const MINUTE = 60_000;
export const SESSION_DAYS = 30;
const LINK_DAYS = 7;

/** Registra uma tentativa e recusa quando a chave passou do limite na janela. */
export async function limit(db: Db, key: string, max: number, minutes: number) {
  const since = new Date(Date.now() - minutes * MINUTE);
  const [row] = await db.select({ n: count() }).from(attempts).where(and(eq(attempts.key, key), gt(attempts.createdAt, since)));
  if (row!.n >= max) throw new AppError("Muitas tentativas. Espere alguns minutos e tente de novo.");
  await db.insert(attempts).values({ key });
  await db.delete(attempts).where(lt(attempts.createdAt, new Date(Date.now() - 24 * 60 * MINUTE)));
}

export async function login(db: Db, email: string, password: string, ip: string) {
  await limit(db, `login:${email}:${ip}`, 8, 15);
  await limit(db, `login:${ip}`, 40, 15);
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!(await verifyPassword(password, user?.passwordHash))) throw new AppError("E-mail ou senha não conferem.");
  await db.delete(attempts).where(eq(attempts.key, `login:${email}:${ip}`));
  return user!;
}

export async function register(db: Db, input: { name: string; email: string; phone: string; password: string }) {
  const passwordHash = await hashPassword(input.password);
  const [user] = await db
    .insert(users)
    .values({ name: input.name, email: input.email, phone: input.phone, passwordHash })
    .onConflictDoNothing()
    .returning();
  // Sem envio de e-mail não há como provar que o endereço é da pessoa, então um cadastro existente nunca é assumido aqui.
  if (!user) throw new AppError("Este e-mail já tem cadastro. Entre com sua senha ou peça à loja um link de acesso.");
  return user;
}

export async function createSession(db: Db, userId: number) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * MINUTE);
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({ tokenHash: hashToken(token), userId, expiresAt });
  return { token, expiresAt };
}

export async function createPasswordLink(db: Db, userId: number) {
  const [user] = await db.select({ role: users.role }).from(users).where(eq(users.id, userId));
  if (user?.role !== "cliente") throw new AppError("Só é possível gerar link para clientes.");
  const token = newToken();
  await db.transaction(async (tx) => {
    await tx.delete(passwordLinks).where(eq(passwordLinks.userId, userId));
    await tx.insert(passwordLinks).values({
      tokenHash: hashToken(token),
      userId,
      expiresAt: new Date(Date.now() + LINK_DAYS * 24 * 60 * MINUTE),
    });
  });
  return token;
}

/** Usa o link uma única vez, troca a senha e encerra as sessões abertas. */
export async function redeemPasswordLink(db: Db, token: string, password: string) {
  const passwordHash = await hashPassword(password);
  return db.transaction(async (tx) => {
    const [link] = await tx
      .delete(passwordLinks)
      .where(and(eq(passwordLinks.tokenHash, hashToken(token)), gt(passwordLinks.expiresAt, new Date())))
      .returning();
    if (!link) throw new AppError("Este link venceu ou já foi usado. Peça outro à loja.");
    await tx.update(users).set({ passwordHash }).where(eq(users.id, link.userId));
    await tx.delete(sessions).where(eq(sessions.userId, link.userId));
    return link.userId;
  });
}

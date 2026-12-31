import "server-only";
import { and, eq, gt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb, sessions, users } from "@/db";
import { hashToken } from "@/lib/crypto";
import { createSession } from "@/services/accounts";

const COOKIE = "sessao";

export const getUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [row] = await getDb()
    .select({ id: users.id, name: users.name, email: users.email, phone: users.phone, role: users.role })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())));
  return row ?? null;
});

/** Toda página e toda action protegida chama uma destas duas; o layout sozinho não protege nada. */
export async function requireUser(backTo = "/conta") {
  return (await getUser()) ?? redirect(`/entrar?voltar=${encodeURIComponent(backTo)}`);
}

export async function requireAdmin() {
  const user = await requireUser("/admin");
  if (user.role !== "admin") redirect("/conta");
  return user;
}

export async function startSession(userId: number) {
  const { token, expiresAt } = await createSession(getDb(), userId);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.APP_URL?.startsWith("https://") ?? false,
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await getDb().delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  jar.delete(COOKIE);
}

/** O último endereço da lista é o que o proxy da frente acrescentou; os anteriores vêm do visitante. */
export async function clientIp() {
  return (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() || "desconhecido";
}

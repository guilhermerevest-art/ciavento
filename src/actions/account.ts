"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, users } from "@/db";
import { clientIp, endSession, requireUser, startSession } from "@/lib/auth";
import { attempt, email, id, parseForm, password, phone, text, optionalText, type FormState } from "@/lib/form";
import { normalizeCode } from "@/lib/format";
import { safePath } from "@/lib/paths";
import { SERVICE_KINDS } from "@/lib/status";
import { limit, login, redeemPasswordLink, register } from "@/services/accounts";
import { changeOrderStatus } from "@/services/orders";
import { answerQuote, createServiceOrder } from "@/services/service-orders";

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  let role = "cliente";
  const result = await attempt(async () => {
    const input = parseForm(z.object({ email, password: z.string().min(1, "Informe a senha.").max(200) }), form);
    const user = await login(getDb(), input.email, input.password, await clientIp());
    await startSession(user.id);
    role = user.role;
  });
  if (result.error) return result;
  redirect(safePath(form.get("voltar")) ?? (role === "admin" ? "/admin" : "/conta"));
}

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  const result = await attempt(async () => {
    const input = parseForm(z.object({ name: text("nome"), email, phone, password }), form);
    await limit(getDb(), `cadastro:${await clientIp()}`, 10, 60);
    await startSession((await register(getDb(), input)).id);
  });
  if (result.error) return result;
  redirect(safePath(form.get("voltar")) ?? "/conta");
}

export async function logoutAction() {
  await endSession();
  redirect("/");
}

export async function setPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const result = await attempt(async () => {
    const input = parseForm(z.object({ token: z.string().max(100), password }), form);
    await startSession(await redeemPasswordLink(getDb(), input.token, input.password));
  });
  if (result.error) return result;
  redirect("/conta");
}

export async function updateProfileAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return attempt(async () => {
    const input = parseForm(z.object({ name: text("nome"), phone }), form);
    await getDb().update(users).set(input).where(eq(users.id, user.id));
    revalidatePath("/conta", "layout");
    return { ok: "Dados salvos." };
  });
}

export async function requestServiceAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/conta/servicos/novo");
  let created = 0;
  const result = await attempt(async () => {
    const input = parseForm(
      z.object({
        kind: z.enum(SERVICE_KINDS, "Escolha o tipo de serviço."),
        equipment: text("ventilador"),
        problem: text("o que está acontecendo", 2000),
        address: optionalText("Endereço", 300),
      }),
      form,
    );
    await limit(getDb(), `os:${user.id}`, 10, 60);
    created = (await createServiceOrder(getDb(), { ...input, userId: user.id, status: "solicitada" })).id;
  });
  if (result.error) return result;
  redirect(`/conta/servicos/${created}`);
}

export async function cancelOrderAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return attempt(async () => {
    const input = parseForm(z.object({ id }), form);
    await changeOrderStatus(getDb(), input.id, "cancelado", "Cancelado pelo cliente.", user.id);
    revalidatePath("/", "layout");
  });
}

const quoteAnswer = z.object({ quote: z.coerce.number().int().positive(), answer: z.enum(["aprovar", "recusar"]) });

export async function answerQuoteAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  return attempt(async () => {
    const input = parseForm(quoteAnswer.extend({ id }), form);
    await answerQuote(getDb(), { id: input.id, userId: user.id }, input.answer === "aprovar", input.quote);
    revalidatePath("/", "layout");
  });
}

/** Sem login: quem tem o código secreto do link pode responder ao orçamento. */
export async function answerQuoteByCodeAction(_: FormState, form: FormData): Promise<FormState> {
  return attempt(async () => {
    const input = parseForm(quoteAnswer.extend({ code: z.string().max(20) }), form);
    await answerQuote(getDb(), { code: normalizeCode(input.code) }, input.answer === "aprovar", input.quote);
    revalidatePath("/", "layout");
  });
}

export async function trackAction(form: FormData) {
  redirect(`/acompanhar/${encodeURIComponent(normalizeCode(String(form.get("code") ?? "")).slice(0, 20) || "-")}`);
}

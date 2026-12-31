import { z } from "zod";
import { AppError } from "./errors";
import { parseMoney } from "./format";

export type FormState = { error?: string; ok?: string };

export function parseForm<T extends z.ZodType>(schema: T, form: FormData): z.output<T> {
  const result = schema.safeParse(Object.fromEntries(form));
  if (!result.success) throw new AppError(result.error.issues[0]!.message);
  return result.data;
}

/** Executa a action e transforma AppError em mensagem para o formulário. Os outros erros seguem adiante. */
export async function attempt(work: () => Promise<FormState | void>): Promise<FormState> {
  try {
    return (await work()) ?? {};
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    throw error;
  }
}

export const text = (label: string, max = 200) =>
  z.string({ error: `Preencha: ${label}.` }).trim().min(1, `Preencha: ${label}.`).max(max, `${label}: use até ${max} caracteres.`);
export const optionalText = (label: string, max = 1000) =>
  z.string().trim().max(max, `${label}: use até ${max} caracteres.`).default("");
export const email = z
  .string({ error: "Informe um e-mail válido." })
  .trim()
  .toLowerCase()
  .max(200, "Informe um e-mail válido.")
  .pipe(z.email("Informe um e-mail válido."));
export const phone = z
  .string({ error: "Informe o telefone com DDD." })
  .trim()
  .regex(/^\+?[\d\s().-]{10,20}$/, "Informe o telefone com DDD.");
export const password = z
  .string({ error: "Informe a senha." })
  .min(8, "A senha precisa de pelo menos 8 caracteres.")
  .max(200, "A senha está longa demais.");
export const id = z.coerce.number().int().positive().max(2_147_483_647);
export const money = (label: string) =>
  z.string({ error: `Informe ${label}.` }).transform((value, ctx) => {
    const cents = parseMoney(value);
    if (cents === null) ctx.addIssue({ code: "custom", message: `Informe ${label} assim: 189,90.` });
    return cents ?? 0;
  });

/** Lê o [id] da URL. Null quando não é um número válido. */
export const parseId = (value: string) => id.safeParse(value).data ?? null;

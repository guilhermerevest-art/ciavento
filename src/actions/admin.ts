"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, images, products, storeSettings, users } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { attempt, email, id, money, optionalText, parseForm, phone, text, type FormState } from "@/lib/form";
import { slugify, whatsappUrl } from "@/lib/format";
import { readImage } from "@/lib/images";
import { ORDER_STATUSES, SERVICE_KINDS, SERVICE_STATUSES } from "@/lib/status";
import { appUrl } from "@/lib/store";
import { createPasswordLink } from "@/services/accounts";
import { changeOrderStatus, setShipping } from "@/services/orders";
import { createServiceOrder, updateServiceOrder } from "@/services/service-orders";

const refresh = () => revalidatePath("/", "layout");

const productForm = z.object({
  name: text("nome"),
  category: text("categoria", 60),
  description: optionalText("Descrição", 4000),
  voltage: optionalText("Tensão", 30),
  diameterCm: z.union([z.literal("").transform(() => null), z.coerce.number("Informe o diâmetro em centímetros.").int().positive().max(1000)]),
  price: money("o preço").refine((cents) => cents > 0, "O preço precisa ser maior que zero."),
  stock: z.coerce.number("Informe o estoque.").int("Informe o estoque sem vírgula.").min(0, "O estoque não pode ser negativo.").max(1_000_000),
  active: z.string().optional().transform((v) => v === "on"),
});

export async function saveProductAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const db = getDb();
  const productId = form.get("id") ? id.parse(form.get("id")) : null;
  const result = await attempt(async () => {
    const { price, stock, ...input } = parseForm(productForm, form);
    const file = form.get("image");
    const image = file instanceof File && file.size > 0 ? await readImage(file) : null;

    await db.transaction(async (tx) => {
      const [current] = productId ? await tx.select().from(products).where(eq(products.id, productId)).for("update") : [];
      if (productId && !current) throw new AppError("Produto não encontrado.");
      // Uma venda pode ter baixado o estoque enquanto a tela estava aberta. Se o campo não foi alterado, vale o atual.
      const seenStock = Number(form.get("seenStock"));
      const changed = !current || stock !== seenStock;
      if (current && changed && current.stock !== seenStock)
        throw new AppError(`O estoque mudou para ${current.stock} enquanto você editava. Recarregue a página.`);

      const [saved] = image ? await tx.insert(images).values(image).returning({ id: images.id }) : [];
      const values = { ...input, priceCents: price, ...(changed && { stock }), ...(saved && { imageId: saved.id }) };
      if (current) {
        await tx.update(products).set(values).where(eq(products.id, current.id));
        if (saved && current.imageId) await tx.delete(images).where(eq(images.id, current.imageId));
      } else {
        const base = slugify(input.name) || "produto";
        const [taken] = await tx.select({ id: products.id }).from(products).where(eq(products.slug, base));
        await tx.insert(products).values({ ...values, stock, slug: taken ? `${base}-${Date.now().toString(36)}` : base });
      }
    });
    refresh();
    return { ok: "Produto salvo." };
  });
  if (result.error || productId) return result;
  redirect("/admin/produtos");
}

export async function orderStatusAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  return attempt(async () => {
    const input = parseForm(z.object({ id, to: z.enum(ORDER_STATUSES), note: optionalText("Mensagem", 500) }), form);
    await changeOrderStatus(getDb(), input.id, input.to, input.note);
    refresh();
    return { ok: "Pedido atualizado." };
  });
}

export async function shippingAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  return attempt(async () => {
    const input = parseForm(z.object({ id, shipping: money("o frete") }), form);
    await setShipping(getDb(), input.id, input.shipping);
    refresh();
    return { ok: "Frete salvo." };
  });
}

export async function createCustomerAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  let created = 0;
  const result = await attempt(async () => {
    const input = parseForm(z.object({ name: text("nome"), email, phone }), form);
    const [row] = await getDb().insert(users).values(input).onConflictDoNothing().returning({ id: users.id });
    if (!row) throw new AppError("Já existe um cadastro com este e-mail.");
    created = row.id;
    refresh();
  });
  if (result.error) return result;
  redirect(`/admin/clientes/${created}`);
}

export async function passwordLinkAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  return attempt(async () => {
    const input = parseForm(z.object({ id }), form);
    return { ok: `${appUrl()}/senha/${await createPasswordLink(getDb(), input.id)}` };
  });
}

export async function createServiceAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  let created = 0;
  const result = await attempt(async () => {
    const input = parseForm(
      z.object({
        userId: z.coerce.number("Escolha o cliente.").int().positive("Escolha o cliente."),
        kind: z.enum(SERVICE_KINDS, "Escolha o tipo de serviço."),
        equipment: text("ventilador"),
        problem: text("problema relatado", 2000),
        address: optionalText("Endereço", 300),
      }),
      form,
    );
    const [customer] = await getDb().select({ id: users.id }).from(users).where(eq(users.id, input.userId));
    if (!customer) throw new AppError("Cliente não encontrado.");
    created = (await createServiceOrder(getDb(), { ...input, status: "recebida" })).id;
    refresh();
  });
  if (result.error) return result;
  redirect(`/admin/servicos/${created}`);
}

export async function updateServiceAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  return attempt(async () => {
    const input = parseForm(
      z.object({
        id,
        to: z.union([z.literal("").transform(() => null), z.enum(SERVICE_STATUSES)]),
        note: optionalText("Mensagem", 1000),
        internal: z.string().optional().transform((v) => v === "on"),
        diagnosis: optionalText("Diagnóstico", 2000),
        quote: z.union([z.literal("").transform(() => null), money("o orçamento")]),
      }),
      form,
    );
    await updateServiceOrder(getDb(), input.id, { ...input, quoteCents: input.quote });
    refresh();
    return { ok: "Ordem de serviço atualizada." };
  });
}

export async function saveStoreAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  return attempt(async () => {
    const input = parseForm(
      z.object({
        name: text("nome da loja", 80),
        whatsapp: optionalText("WhatsApp", 30).refine((v) => !v || whatsappUrl(v), "Informe o WhatsApp com DDD."),
        email: z.union([z.literal(""), email]),
        address: optionalText("Endereço", 300),
        hours: optionalText("Horário", 200),
        pixKey: optionalText("Chave Pix", 140),
      }),
      form,
    );
    await getDb().insert(storeSettings).values({ id: 1, ...input }).onConflictDoUpdate({ target: storeSettings.id, set: input });
    refresh();
    return { ok: "Dados da loja salvos." };
  });
}

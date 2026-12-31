"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { MAX_QTY, readCart, writeCart } from "@/lib/cart";
import { attempt, id, optionalText, parseForm, type FormState } from "@/lib/form";
import { createOrder } from "@/services/orders";

const line = z.object({ productId: id, qty: z.coerce.number().int().min(0).max(MAX_QTY, `Use até ${MAX_QTY} unidades.`).default(1) });

export async function addToCartAction(_: FormState, form: FormData): Promise<FormState> {
  const result = await attempt(async () => {
    const { productId, qty } = parseForm(line, form);
    const cart = await readCart();
    const existing = cart.find((l) => l.productId === productId);
    if (existing) existing.qty = Math.min(existing.qty + qty, MAX_QTY);
    else cart.push({ productId, qty });
    await writeCart(cart);
  });
  if (result.error) return result;
  redirect("/carrinho");
}

/** Quantidade zero remove o item. */
export async function setCartQtyAction(_: FormState, form: FormData): Promise<FormState> {
  return attempt(async () => {
    const { productId, qty } = parseForm(line, form);
    await writeCart((await readCart()).map((l) => (l.productId === productId ? { ...l, qty } : l)));
    revalidatePath("/", "layout");
  });
}

export async function placeOrderAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/finalizar");
  let created = 0;
  const result = await attempt(async () => {
    const { subtotal, ...input } = parseForm(
      z.object({
        delivery: z.enum(["retirada", "entrega"], "Escolha retirada ou entrega."),
        payment: z.enum(["pix", "na_retirada"], "Escolha a forma de pagamento."),
        address: optionalText("Endereço", 300),
        notes: optionalText("Observações", 500),
        subtotal: z.coerce.number().int(),
      }),
      form,
    );
    const order = await createOrder(getDb(), { ...input, userId: user.id, lines: await readCart(), expectedSubtotalCents: subtotal });
    created = order.id;
    await writeCart([]);
  });
  if (result.error) return result;
  redirect(`/conta/pedidos/${created}?novo=1`);
}

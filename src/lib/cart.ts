import "server-only";
import { inArray } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb, products } from "@/db";
import type { CartLine } from "@/services/orders";

const COOKIE = "carrinho";
export const MAX_QTY = 99;
const MAX_LINES = 40;

export async function readCart(): Promise<CartLine[]> {
  const raw = (await cookies()).get(COOKIE)?.value ?? "";
  const lines = new Map<number, number>();
  for (const part of raw.split(".").slice(0, MAX_LINES)) {
    const match = /^(\d{1,9})x(\d{1,2})$/.exec(part);
    if (match && Number(match[2]) > 0) lines.set(Number(match[1]), Number(match[2]));
  }
  return [...lines].map(([productId, qty]) => ({ productId, qty }));
}

export async function writeCart(lines: CartLine[]) {
  const value = lines.filter((l) => l.qty > 0).slice(0, MAX_LINES).map((l) => `${l.productId}x${Math.min(l.qty, MAX_QTY)}`).join(".");
  const jar = await cookies();
  if (value) jar.set(COOKIE, value, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  else jar.delete(COOKIE);
}

/** Itens do carrinho com o produto atual. "problem" explica por que um item impede a compra. */
export async function loadCart() {
  const lines = await readCart();
  const rows = lines.length
    ? await getDb().select().from(products).where(inArray(products.id, lines.map((l) => l.productId)))
    : [];
  const items = lines.flatMap((line) => {
    const product = rows.find((row) => row.id === line.productId);
    if (!product) return [];
    const problem = !product.active || product.stock === 0
      ? "Indisponível no momento. Remova para continuar."
      : product.stock < line.qty ? `Só temos ${product.stock} em estoque. Ajuste a quantidade.` : null;
    return [{ product, qty: line.qty, problem }];
  });
  return {
    items,
    subtotalCents: items.reduce((sum, i) => sum + i.product.priceCents * i.qty, 0),
    ready: items.length > 0 && items.every((i) => !i.problem),
  };
}

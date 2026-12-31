import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { orderEvents, orderItems, orders, products, type Db, type Order } from "@/db";
import { AppError } from "@/lib/errors";
import { formatMoney } from "@/lib/format";
import { nextOrderStatuses, ORDER_LABEL, type OrderStatus } from "@/lib/status";

export type CartLine = { productId: number; qty: number };

export async function createOrder(
  db: Db,
  input: {
    userId: number;
    lines: CartLine[];
    delivery: "retirada" | "entrega";
    payment: "pix" | "na_retirada";
    address: string;
    notes: string;
    /** Subtotal que o cliente viu na tela. Se o preço mudou, ele confere antes de confirmar. */
    expectedSubtotalCents: number;
  },
) {
  if (input.lines.length === 0) throw new AppError("Seu carrinho está vazio.");
  if (input.delivery === "entrega" && !input.address) throw new AppError("Informe o endereço de entrega.");
  if (input.delivery === "entrega" && input.payment === "na_retirada")
    throw new AppError("Pagamento na retirada só vale para quem busca na loja.");

  return db.transaction(async (tx) => {
    // Trava os produtos sempre na mesma ordem para duas compras simultâneas não venderem a mesma unidade.
    const rows = await tx
      .select()
      .from(products)
      .where(inArray(products.id, input.lines.map((line) => line.productId)))
      .orderBy(asc(products.id))
      .for("update");
    const byId = new Map(rows.map((row) => [row.id, row]));

    const items = input.lines.map(({ productId, qty }) => {
      const product = byId.get(productId);
      if (!product?.active) throw new AppError("Um dos produtos saiu de venda. Confira seu carrinho.");
      if (product.stock < qty)
        throw new AppError(
          product.stock === 0 ? `${product.name} esgotou.` : `Só temos ${product.stock} de ${product.name} em estoque.`,
        );
      return { productId, qty, name: product.name, unitCents: product.priceCents };
    });

    const subtotalCents = items.reduce((sum, item) => sum + item.unitCents * item.qty, 0);
    if (subtotalCents !== input.expectedSubtotalCents)
      throw new AppError(`O preço de um produto mudou e o total agora é ${formatMoney(subtotalCents)}. Recarregue a página para conferir.`);

    const [order] = await tx
      .insert(orders)
      .values({
        userId: input.userId,
        delivery: input.delivery,
        payment: input.payment,
        address: input.delivery === "entrega" ? input.address : "",
        notes: input.notes,
        subtotalCents,
        shippingCents: input.delivery === "retirada" ? 0 : null,
      })
      .returning();
    await tx.insert(orderItems).values(items.map((item) => ({ ...item, orderId: order!.id })));
    await tx.insert(orderEvents).values({ orderId: order!.id, status: "recebido" });
    for (const item of items)
      await tx.update(products).set({ stock: sql`${products.stock} - ${item.qty}` }).where(eq(products.id, item.productId));
    return order!;
  });
}

async function lockOrder(tx: Pick<Db, "select">, id: number, userId?: number): Promise<Order> {
  const [order] = await tx
    .select()
    .from(orders)
    .where(and(eq(orders.id, id), userId === undefined ? undefined : eq(orders.userId, userId)))
    .for("update");
  if (!order) throw new AppError("Pedido não encontrado.");
  return order;
}

/** Muda a situação do pedido. Cancelar devolve os itens ao estoque. */
export async function changeOrderStatus(db: Db, id: number, to: OrderStatus, note = "", userId?: number) {
  await db.transaction(async (tx) => {
    const order = await lockOrder(tx, id, userId);
    // O cliente só pode cancelar, e só antes de a loja confirmar o pagamento.
    if (userId !== undefined && (to !== "cancelado" || order.status !== "recebido"))
      throw new AppError("Este pedido já está em andamento. Fale com a loja para cancelar.");
    if (!nextOrderStatuses(order.status, order.delivery).includes(to))
      throw new AppError(`O pedido está em "${ORDER_LABEL[order.status].label}". Recarregue a página.`);
    if (to === "pago" && order.shippingCents === null) throw new AppError("Informe o frete antes de confirmar o pagamento.");

    if (to === "cancelado") {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(asc(orderItems.productId));
      for (const item of items)
        await tx.update(products).set({ stock: sql`${products.stock} + ${item.qty}` }).where(eq(products.id, item.productId));
    }
    await tx.update(orders).set({ status: to }).where(eq(orders.id, id));
    await tx.insert(orderEvents).values({ orderId: id, status: to, note });
  });
}

export async function setShipping(db: Db, id: number, shippingCents: number) {
  await db.transaction(async (tx) => {
    const order = await lockOrder(tx, id);
    if (order.delivery !== "entrega" || order.status !== "recebido")
      throw new AppError("O frete só pode mudar antes do pagamento de um pedido com entrega.");
    await tx.update(orders).set({ shippingCents }).where(eq(orders.id, id));
    await tx.insert(orderEvents).values({ orderId: id, status: order.status, note: `Frete definido: ${formatMoney(shippingCents)}` });
  });
}

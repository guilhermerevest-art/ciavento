import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, test } from "vitest";
import { getDb, orders, products, serviceEvents, serviceOrders, users } from "@/db";
import { createPasswordLink, login, redeemPasswordLink, register } from "@/services/accounts";
import { ensureFirstAdmin } from "@/services/admin";
import { changeOrderStatus, createOrder, setShipping } from "@/services/orders";
import { answerQuote, createServiceOrder, updateServiceOrder } from "@/services/service-orders";

const db = getDb();
let ana: number, bia: number;

beforeAll(async () => {
  ana = (await register(db, { name: "Ana", email: "ana@teste.local", phone: "", password: "senha-da-ana" })).id;
  bia = (await register(db, { name: "Bia", email: "bia@teste.local", phone: "", password: "senha-da-bia" })).id;
});

let n = 0;
const product = async (stock: number, priceCents = 1000) =>
  (await db.insert(products).values({ slug: `p${++n}`, name: `P${n}`, category: "Mesa", priceCents, stock }).returning())[0]!;
const stockOf = async (id: number) => (await db.select().from(products).where(eq(products.id, id)))[0]!.stock;
const buy = (userId: number, productId: number, qty: number, total: number, delivery: "retirada" | "entrega" = "retirada") =>
  createOrder(db, {
    userId, lines: [{ productId, qty }], delivery, payment: "pix", notes: "",
    address: delivery === "entrega" ? "Rua A, 1" : "", expectedSubtotalCents: total,
  });

describe("pedidos", () => {
  test("baixa o estoque e devolve ao cancelar, uma vez só", async () => {
    const p = await product(5);
    const order = await buy(ana, p.id, 2, 2000);
    expect(await stockOf(p.id)).toBe(3);
    await changeOrderStatus(db, order.id, "cancelado", "", ana);
    await expect(changeOrderStatus(db, order.id, "cancelado")).rejects.toThrow();
    expect(await stockOf(p.id)).toBe(5);
  });

  test("duas compras simultâneas da última unidade: só uma passa", async () => {
    const p = await product(1);
    const results = await Promise.allSettled([buy(ana, p.id, 1, 1000), buy(bia, p.id, 1, 1000)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await stockOf(p.id)).toBe(0);
  });

  test("recusa quando o preço mudou desde a tela", async () => {
    const p = await product(5, 1500);
    await expect(buy(ana, p.id, 1, 1000)).rejects.toThrow(/preço/);
    expect(await stockOf(p.id)).toBe(5);
  });

  test("um cliente não mexe no pedido de outro, nem se marca como pago", async () => {
    const order = await buy(ana, (await product(1)).id, 1, 1000);
    await expect(changeOrderStatus(db, order.id, "cancelado", "", bia)).rejects.toThrow(/não encontrado/);
    await expect(changeOrderStatus(db, order.id, "pago", "", ana)).rejects.toThrow();
  });

  test("entrega precisa de frete antes do pagamento", async () => {
    const order = await buy(ana, (await product(1)).id, 1, 1000, "entrega");
    await expect(changeOrderStatus(db, order.id, "pago")).rejects.toThrow(/frete/);
    await setShipping(db, order.id, 2500);
    await changeOrderStatus(db, order.id, "pago");
    await expect(setShipping(db, order.id, 1)).rejects.toThrow();
    const [row] = await db.select().from(orders).where(eq(orders.id, order.id));
    expect(row).toMatchObject({ status: "pago", shippingCents: 2500 });
  });
});

describe("ordens de serviço", () => {
  const open = () =>
    createServiceOrder(db, { userId: ana, kind: "assistencia", equipment: "Mesa 40", problem: "Não gira", address: "", status: "recebida" });
  const update = (id: number, input: Partial<Parameters<typeof updateServiceOrder>[2]>) =>
    updateServiceOrder(db, id, { to: null, note: "", internal: false, diagnosis: "", quoteCents: null, ...input });
  const statusOf = async (id: number) => (await db.select().from(serviceOrders).where(eq(serviceOrders.id, id)))[0]!.status;

  test("orçamento: exige valor, só o dono aprova, e só o valor que viu", async () => {
    const so = await open();
    await update(so.id, { to: "em_analise" });
    await expect(update(so.id, { to: "aguardando_aprovacao" })).rejects.toThrow(/valor/);
    await update(so.id, { to: "aguardando_aprovacao", quoteCents: 9000 });
    await expect(update(so.id, { quoteCents: 12000 })).rejects.toThrow(/análise/);
    await expect(answerQuote(db, { id: so.id, userId: bia }, true, 9000)).rejects.toThrow(/não encontrada/);
    await expect(answerQuote(db, { id: so.id, userId: ana }, true, 8000)).rejects.toThrow(/mudou/);
    await answerQuote(db, { code: so.code }, true, 9000);
    expect(await statusOf(so.id)).toBe("aprovada");
    await expect(answerQuote(db, { code: so.code }, false, 9000)).rejects.toThrow();
  });

  test("não pula etapas e guarda nota interna separada", async () => {
    const so = await open();
    await expect(update(so.id, { to: "concluida" })).rejects.toThrow();
    await update(so.id, { to: "em_analise", note: "motor queimado", internal: true });
    const events = await db.select().from(serviceEvents).where(eq(serviceEvents.serviceOrderId, so.id));
    expect(events.filter((e) => e.note && !e.internal)).toHaveLength(0);
    expect(events.filter((e) => e.internal)).toHaveLength(1);
  });
});

describe("contas", () => {
  test("cadastro não assume um cliente que a loja criou", async () => {
    const [walkIn] = await db.insert(users).values({ name: "Caio", email: "caio@teste.local" }).returning();
    await expect(register(db, { name: "X", email: "caio@teste.local", phone: "", password: "invasor-123" })).rejects.toThrow(/já tem/);
    const token = await createPasswordLink(db, walkIn!.id);
    await redeemPasswordLink(db, token, "senha-do-caio");
    await expect(redeemPasswordLink(db, token, "de-novo-123")).rejects.toThrow(/usado/);
    expect((await login(db, "caio@teste.local", "senha-do-caio", "1.1.1.1")).id).toBe(walkIn!.id);
  });

  test("bloqueia depois de muitas senhas erradas", async () => {
    for (let i = 0; i < 8; i++) await expect(login(db, "ana@teste.local", "errada", "2.2.2.2")).rejects.toThrow(/conferem/);
    await expect(login(db, "ana@teste.local", "senha-da-ana", "2.2.2.2")).rejects.toThrow(/Muitas/);
  });

  test("cria só o primeiro administrador na publicação", async () => {
    const env = { ADMIN_EMAIL: "Dono@teste.local", ADMIN_PASSWORD: "senha-do-dono-1" };
    expect(await ensureFirstAdmin(db, {})).toBe("faltam dados");
    await expect(ensureFirstAdmin(db, { ...env, ADMIN_PASSWORD: "curta" })).rejects.toThrow(/10 caracteres/);
    expect(await ensureFirstAdmin(db, env)).toBe("criado");
    expect(await ensureFirstAdmin(db, { ...env, ADMIN_PASSWORD: "outra-senha-123" })).toBe("existe");
    expect((await login(db, "dono@teste.local", "senha-do-dono-1", "3.3.3.3")).role).toBe("admin");
  });
});

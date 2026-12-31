import { and, eq } from "drizzle-orm";
import { serviceEvents, serviceOrders, type Db } from "@/db";
import { newTrackingCode } from "@/lib/crypto";
import { AppError } from "@/lib/errors";
import { formatMoney } from "@/lib/format";
import { nextServiceStatuses, SERVICE_LABEL, type ServiceKind, type ServiceStatus } from "@/lib/status";

export async function createServiceOrder(
  db: Db,
  input: {
    userId: number;
    kind: ServiceKind;
    equipment: string;
    problem: string;
    address: string;
    /** "solicitada" quando o cliente pede pelo site, "recebida" quando a loja abre no balcão. */
    status: "solicitada" | "recebida";
  },
) {
  return db.transaction(async (tx) => {
    const [row] = await tx.insert(serviceOrders).values({ ...input, code: newTrackingCode() }).returning();
    await tx.insert(serviceEvents).values({ serviceOrderId: row!.id, status: input.status });
    return row!;
  });
}

export async function updateServiceOrder(
  db: Db,
  id: number,
  input: { to: ServiceStatus | null; note: string; internal: boolean; diagnosis: string; quoteCents: number | null },
) {
  await db.transaction(async (tx) => {
    const [current] = await tx.select().from(serviceOrders).where(eq(serviceOrders.id, id)).for("update");
    if (!current) throw new AppError("Ordem de serviço não encontrada.");
    if (nextServiceStatuses(current.status).length === 0) throw new AppError("Esta ordem de serviço já foi encerrada.");

    const to = input.to ?? current.status;
    if (to !== current.status && !nextServiceStatuses(current.status).includes(to))
      throw new AppError(`A ordem está em "${SERVICE_LABEL[current.status].label}". Recarregue a página.`);

    // O valor só pode mudar durante a análise: depois disso o cliente está vendo, ou já aprovou, aquele orçamento.
    const editable = ["solicitada", "recebida", "em_analise"].includes(current.status);
    if (input.quoteCents !== current.quoteCents && !editable)
      throw new AppError('Para mudar o valor, volte a ordem para "Em análise" e envie o orçamento de novo.');
    if (to === "aguardando_aprovacao" && !input.quoteCents)
      throw new AppError("Informe o valor do orçamento antes de enviar para aprovação.");

    await tx
      .update(serviceOrders)
      .set({ status: to, diagnosis: input.diagnosis, quoteCents: input.quoteCents, updatedAt: new Date() })
      .where(eq(serviceOrders.id, id));
    if (to !== current.status) {
      // A mudança de situação é sempre visível; uma nota interna vira um registro separado.
      await tx.insert(serviceEvents).values({ serviceOrderId: id, status: to, note: input.internal ? "" : input.note });
      if (input.internal && input.note)
        await tx.insert(serviceEvents).values({ serviceOrderId: id, status: to, note: input.note, internal: true });
    } else if (input.note) {
      await tx.insert(serviceEvents).values({ serviceOrderId: id, status: to, note: input.note, internal: input.internal });
    }
  });
}

/** Resposta do cliente ao orçamento, pela conta (userId) ou pelo link de acompanhamento (code). */
export async function answerQuote(
  db: Db,
  who: { id: number; userId: number } | { code: string },
  approve: boolean,
  seenQuoteCents: number,
) {
  await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(serviceOrders)
      .where(
        "code" in who ? eq(serviceOrders.code, who.code) : and(eq(serviceOrders.id, who.id), eq(serviceOrders.userId, who.userId)),
      )
      .for("update");
    if (!current) throw new AppError("Ordem de serviço não encontrada.");
    if (current.status !== "aguardando_aprovacao" || current.quoteCents !== seenQuoteCents)
      throw new AppError("Este orçamento mudou ou já foi respondido. Recarregue a página.");
    const status = approve ? "aprovada" : "recusada";
    await tx.update(serviceOrders).set({ status, updatedAt: new Date() }).where(eq(serviceOrders.id, current.id));
    await tx.insert(serviceEvents).values({
      serviceOrderId: current.id,
      status,
      note: `Cliente ${approve ? "aprovou" : "recusou"} o orçamento de ${formatMoney(seenQuoteCents)} ${"code" in who ? "pelo link de acompanhamento" : "pela conta"}.`,
    });
  });
}

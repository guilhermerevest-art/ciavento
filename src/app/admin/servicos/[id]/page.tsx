import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateServiceAction } from "@/actions/admin";
import { ActionForm } from "@/components/action-form";
import { Field, PageHead, ServiceBadge, Timeline } from "@/components/ui";
import { getDb, serviceOrders, users } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { parseId } from "@/lib/form";
import { centsToInput, formatCode, formatMoney, whatsappUrl } from "@/lib/format";
import { allServiceEvents } from "@/lib/queries";
import { KIND_LABEL, nextServiceStatuses, SERVICE_LABEL } from "@/lib/status";
import { appUrl } from "@/lib/store";

export const metadata: Metadata = { title: "Ordem de serviço" };

export default async function AdminService({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = parseId((await params).id);
  const [row] = id
    ? await getDb()
        .select({ order: serviceOrders, customer: users })
        .from(serviceOrders)
        .innerJoin(users, eq(users.id, serviceOrders.userId))
        .where(eq(serviceOrders.id, id))
    : [];
  if (!row) notFound();
  const { order, customer } = row;
  const events = await allServiceEvents(order.id);
  const next = nextServiceStatuses(order.status);
  const quoteEditable = ["solicitada", "recebida", "em_analise"].includes(order.status);
  const link = `${appUrl()}/acompanhar/${order.code}`;
  const whatsapp = whatsappUrl(
    customer.phone,
    `Olá, ${customer.name.split(" ")[0]}! Ordem de serviço nº ${order.id} (${order.equipment}): ${SERVICE_LABEL[order.status].label}. Acompanhe em ${link}`,
  );
  return (
    <>
      <PageHead title={`Ordem de serviço nº ${order.id}`} back={{ href: "/admin/servicos", label: "Ordens de serviço" }}><ServiceBadge status={order.status} /></PageHead>
      <div className="columns">
        <div className="stack-lg">
          {next.length > 0 && (
            <section className="panel">
              <h2>Atualizar</h2>
              <ActionForm action={updateServiceAction} key={`${order.status}-${events.length}`}>
                <input type="hidden" name="id" value={order.id} />
                <Field label="Situação">
                  <select name="to" defaultValue="">
                    <option value="">Manter: {SERVICE_LABEL[order.status].label}</option>
                    {next.map((s) => <option key={s} value={s}>{SERVICE_LABEL[s].label}</option>)}
                  </select>
                </Field>
                <Field label="Diagnóstico" hint="O cliente vê este texto junto com o orçamento.">
                  <textarea name="diagnosis" rows={3} defaultValue={order.diagnosis} maxLength={2000} />
                </Field>
                <Field label="Orçamento (R$)" hint={quoteEditable ? undefined : 'Para mudar o valor, volte para "Em análise".'}>
                  <input name="quote" inputMode="decimal" placeholder="90,00" defaultValue={centsToInput(order.quoteCents)} readOnly={!quoteEditable} />
                </Field>
                <Field label="Mensagem (opcional)"><textarea name="note" rows={2} maxLength={1000} /></Field>
                <label className="check"><input type="checkbox" name="internal" /> Nota interna, o cliente não vê</label>
                <div><button className="button">Salvar</button></div>
              </ActionForm>
            </section>
          )}
          <section className="panel">
            <h2>Histórico</h2>
            <Timeline events={events.map((e) => ({ ...e, label: SERVICE_LABEL[e.status].label }))} />
          </section>
        </div>
        <aside className="panel stack">
          <dl className="facts">
            <div><dt>Cliente</dt><dd><Link href={`/admin/clientes/${customer.id}`}>{customer.name}</Link></dd></div>
            <div><dt>Telefone</dt><dd>{customer.phone || "Não informado"}</dd></div>
            <div><dt>Serviço</dt><dd>{KIND_LABEL[order.kind]}</dd></div>
            <div><dt>Ventilador</dt><dd>{order.equipment}</dd></div>
            <div><dt>Problema relatado</dt><dd className="prewrap">{order.problem}</dd></div>
            {order.address && <div><dt>Atendimento no local</dt><dd className="prewrap">{order.address}</dd></div>}
            {order.quoteCents !== null && <div><dt>Orçamento</dt><dd>{formatMoney(order.quoteCents)}</dd></div>}
            <div><dt>Código de acompanhamento</dt><dd>{formatCode(order.code)}</dd></div>
          </dl>
          <label className="field"><span>Link para o cliente</span><input readOnly value={link} /></label>
          {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" className="button button-quiet">Avisar no WhatsApp</a>}
        </aside>
      </div>
    </>
  );
}

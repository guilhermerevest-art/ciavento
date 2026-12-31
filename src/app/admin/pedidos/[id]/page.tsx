import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { orderStatusAction, shippingAction } from "@/actions/admin";
import { ActionForm } from "@/components/action-form";
import { OrderItems } from "@/components/order-items";
import { Field, OrderBadge, PageHead, Timeline } from "@/components/ui";
import { getDb, orders, users } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { parseId } from "@/lib/form";
import { centsToInput, whatsappUrl } from "@/lib/format";
import { orderDetails } from "@/lib/queries";
import { nextOrderStatuses, ORDER_LABEL } from "@/lib/status";
import { appUrl } from "@/lib/store";

export const metadata: Metadata = { title: "Pedido" };

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = parseId((await params).id);
  const [row] = id
    ? await getDb().select({ order: orders, customer: users }).from(orders).innerJoin(users, eq(users.id, orders.userId)).where(eq(orders.id, id))
    : [];
  if (!row) notFound();
  const { order, customer } = row;
  const { items, events } = await orderDetails(order.id);
  const next = nextOrderStatuses(order.status, order.delivery);
  const whatsapp = whatsappUrl(
    customer.phone,
    `Olá, ${customer.name.split(" ")[0]}! Seu pedido nº ${order.id}: ${ORDER_LABEL[order.status].label}. Veja em ${appUrl()}/conta/pedidos/${order.id}`,
  );
  return (
    <>
      <PageHead title={`Pedido nº ${order.id}`} back={{ href: "/admin/pedidos", label: "Pedidos" }}><OrderBadge status={order.status} /></PageHead>
      <div className="columns">
        <div className="stack-lg">
          {order.delivery === "entrega" && order.status === "recebido" && (
            <section className={`panel ${order.shippingCents === null ? "panel-attention" : ""}`}>
              <h2>Frete</h2>
              <ActionForm action={shippingAction}>
                <input type="hidden" name="id" value={order.id} />
                <div className="row row-end">
                  <Field label="Valor (R$)"><input name="shipping" inputMode="decimal" placeholder="25,00" defaultValue={centsToInput(order.shippingCents)} required /></Field>
                  <button className="button">Salvar frete</button>
                </div>
              </ActionForm>
            </section>
          )}
          {next.length > 0 && (
            <section className="panel">
              <h2>Atualizar pedido</h2>
              <ActionForm action={orderStatusAction} key={order.status}>
                <input type="hidden" name="id" value={order.id} />
                <Field label="Mensagem para o cliente (opcional)"><textarea name="note" rows={2} maxLength={500} /></Field>
                <div className="row">
                  {next.map((s) => (
                    <button key={s} name="to" value={s} className={`button ${s === "cancelado" ? "button-quiet" : ""}`}>
                      {s === "cancelado" ? "Cancelar pedido" : ORDER_LABEL[s].label}
                    </button>
                  ))}
                </div>
              </ActionForm>
            </section>
          )}
          <section className="panel"><OrderItems order={order} items={items} /></section>
          <section className="panel">
            <h2>Histórico</h2>
            <Timeline events={events.map((e) => ({ ...e, label: ORDER_LABEL[e.status].label }))} />
          </section>
        </div>
        <aside className="panel stack">
          <dl className="facts">
            <div><dt>Cliente</dt><dd><Link href={`/admin/clientes/${customer.id}`}>{customer.name}</Link></dd></div>
            <div><dt>Telefone</dt><dd>{customer.phone || "Não informado"}</dd></div>
            <div><dt>Pagamento</dt><dd>{order.payment === "pix" ? "Pix" : "Na retirada"}</dd></div>
            <div><dt>Recebimento</dt><dd>{order.delivery === "retirada" ? "Retirada na loja" : "Entrega"}</dd></div>
            {order.address && <div><dt>Endereço</dt><dd className="prewrap">{order.address}</dd></div>}
            {order.notes && <div><dt>Observações</dt><dd className="prewrap">{order.notes}</dd></div>}
          </dl>
          {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" className="button button-quiet">Avisar no WhatsApp</a>}
        </aside>
      </div>
    </>
  );
}

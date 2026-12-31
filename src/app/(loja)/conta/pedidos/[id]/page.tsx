import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cancelOrderAction } from "@/actions/account";
import { ActionForm } from "@/components/action-form";
import { OrderItems } from "@/components/order-items";
import { OrderBadge, PageHead, Timeline } from "@/components/ui";
import { getDb, orders } from "@/db";
import { requireUser } from "@/lib/auth";
import { parseId } from "@/lib/form";
import { formatMoney } from "@/lib/format";
import { orderDetails } from "@/lib/queries";
import { ORDER_LABEL } from "@/lib/status";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Pedido" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ novo?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const id = parseId((await params).id);
  if (!id) notFound();
  const user = await requireUser(`/conta/pedidos/${id}`);
  const [order] = await getDb().select().from(orders).where(and(eq(orders.id, id), eq(orders.userId, user.id)));
  if (!order) notFound();
  const [{ items, events }, store] = await Promise.all([orderDetails(id), getStore()]);
  const waiting = order.status === "recebido";
  return (
    <div className="wrap page">
      <PageHead title={`Pedido nº ${order.id}`} back={{ href: "/conta", label: "Minha conta" }}><OrderBadge status={order.status} /></PageHead>
      {(await searchParams).novo && waiting && <p className="notice notice-ok">Pedido feito. Os produtos já estão reservados para você.</p>}
      <div className="columns">
        <div className="stack-lg">
          {waiting && (
            <section className="panel panel-attention stack">
              {order.shippingCents === null ? (
                <><h2>Aguardando o frete</h2><p>A loja vai informar o valor da entrega aqui. Espere essa confirmação para pagar.</p></>
              ) : order.payment === "na_retirada" ? (
                <><h2>Pague na retirada</h2><p>Leve {formatMoney(order.subtotalCents)} quando for buscar. A loja avisa aqui quando estiver pronto.</p></>
              ) : (
                <>
                  <h2>Pague {formatMoney(order.subtotalCents + order.shippingCents)} por Pix</h2>
                  {store.pixKey ? (
                    <label className="field"><span>Chave Pix</span><input readOnly value={store.pixKey} /></label>
                  ) : (
                    <p>A loja vai enviar a chave Pix para o seu telefone.</p>
                  )}
                  <p className="muted">A confirmação é feita pela loja e aparece aqui no andamento.</p>
                </>
              )}
            </section>
          )}
          <section className="panel"><OrderItems order={order} items={items} /></section>
          <section className="panel">
            <h2>Andamento</h2>
            <Timeline events={events.map((e) => ({ ...e, label: ORDER_LABEL[e.status].label }))} />
          </section>
        </div>
        <aside className="panel stack">
          <dl className="facts">
            <div><dt>Recebimento</dt><dd>{order.delivery === "retirada" ? "Retirada na loja" : "Entrega"}</dd></div>
            <div><dt>Endereço</dt><dd className="prewrap">{(order.delivery === "entrega" ? order.address : store.address) || "A combinar"}</dd></div>
            {order.notes && <div><dt>Observações</dt><dd className="prewrap">{order.notes}</dd></div>}
          </dl>
          {waiting && (
            <ActionForm action={cancelOrderAction}>
              <input type="hidden" name="id" value={order.id} />
              <button className="button button-quiet">Cancelar pedido</button>
            </ActionForm>
          )}
        </aside>
      </div>
    </div>
  );
}

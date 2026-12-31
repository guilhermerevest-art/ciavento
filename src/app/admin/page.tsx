import { and, asc, eq, inArray, lte } from "drizzle-orm";
import Link from "next/link";
import { Empty, OrderBadge, PageHead, ServiceBadge } from "@/components/ui";
import { getDb, orders, products, serviceOrders, users } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";

const LOW_STOCK = 2;

export default async function Dashboard() {
  await requireAdmin();
  const db = getDb();
  const [services, openOrders, low] = await Promise.all([
    db
      .select({ order: serviceOrders, customer: users.name })
      .from(serviceOrders)
      .innerJoin(users, eq(users.id, serviceOrders.userId))
      .where(inArray(serviceOrders.status, ["solicitada", "recebida", "em_analise", "aprovada", "em_execucao", "recusada", "pronta"]))
      .orderBy(asc(serviceOrders.updatedAt))
      .limit(20),
    db
      .select({ order: orders, customer: users.name })
      .from(orders)
      .innerJoin(users, eq(users.id, orders.userId))
      .where(inArray(orders.status, ["recebido", "pago"]))
      .orderBy(asc(orders.id))
      .limit(20),
    db.select().from(products).where(and(eq(products.active, true), lte(products.stock, LOW_STOCK))).orderBy(asc(products.stock)).limit(20),
  ]);
  return (
    <>
      <PageHead title="O que precisa de você">
        <Link href="/admin/servicos/novo" className="button">Abrir ordem de serviço</Link>
      </PageHead>
      <section className="section">
        <h2>Ordens de serviço paradas há mais tempo</h2>
        {services.length ? (
          <ul className="list">
            {services.map(({ order, customer }) => (
              <li key={order.id}>
                <Link href={`/admin/servicos/${order.id}`}>
                  <span><strong>{order.equipment}</strong><small>Nº {order.id}, {customer}, última mudança em {formatDate(order.updatedAt)}</small></span>
                  <ServiceBadge status={order.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : <Empty><p>Nenhuma ordem de serviço esperando a loja.</p></Empty>}
      </section>
      <section className="section">
        <h2>Pedidos para atender</h2>
        {openOrders.length ? (
          <ul className="list">
            {openOrders.map(({ order, customer }) => (
              <li key={order.id}>
                <Link href={`/admin/pedidos/${order.id}`}>
                  <span>
                    <strong>Pedido nº {order.id}, {formatMoney(order.subtotalCents + (order.shippingCents ?? 0))}</strong>
                    <small>{customer}, {formatDate(order.createdAt)}{order.shippingCents === null && ". Falta informar o frete"}</small>
                  </span>
                  <OrderBadge status={order.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : <Empty><p>Nenhum pedido esperando a loja.</p></Empty>}
      </section>
      {low.length > 0 && (
        <section className="section">
          <h2>Estoque acabando</h2>
          <ul className="list">
            {low.map((p) => (
              <li key={p.id}><Link href={`/admin/produtos/${p.id}`}><strong>{p.name}</strong><span>{p.stock === 0 ? "Esgotado" : `${p.stock} em estoque`}</span></Link></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { logoutAction } from "@/actions/account";
import { Empty, OrderBadge, PageHead, ServiceBadge } from "@/components/ui";
import { getDb, orders, serviceOrders } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Minha conta" };

export default async function Account() {
  const user = await requireUser();
  const [services, purchases] = await Promise.all([
    getDb().select().from(serviceOrders).where(eq(serviceOrders.userId, user.id)).orderBy(desc(serviceOrders.id)),
    getDb().select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.id)),
  ]);
  return (
    <div className="wrap page">
      <PageHead title={`Olá, ${user.name.split(" ")[0]}`}>
        <Link href="/conta/dados" className="button button-quiet">Meus dados</Link>
        <form action={logoutAction}><button className="button button-quiet">Sair</button></form>
      </PageHead>
      <section className="section">
        <div className="section-head">
          <h2>Ordens de serviço</h2>
          <Link href="/conta/servicos/novo">Pedir um serviço</Link>
        </div>
        {services.length ? (
          <ul className="list">
            {services.map((s) => (
              <li key={s.id}>
                <Link href={`/conta/servicos/${s.id}`}>
                  <span><strong>{s.equipment}</strong><small>Nº {s.id}, aberta em {formatDate(s.createdAt)}</small></span>
                  <ServiceBadge status={s.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty><p>Quando você deixar um ventilador para conserto, o andamento aparece aqui.</p></Empty>
        )}
      </section>
      <section className="section">
        <div className="section-head">
          <h2>Pedidos</h2>
          <Link href="/produtos">Ver produtos</Link>
        </div>
        {purchases.length ? (
          <ul className="list">
            {purchases.map((o) => (
              <li key={o.id}>
                <Link href={`/conta/pedidos/${o.id}`}>
                  <span><strong>Pedido nº {o.id}</strong><small>{formatDate(o.createdAt)}, {formatMoney(o.subtotalCents + (o.shippingCents ?? 0))}</small></span>
                  <OrderBadge status={o.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty><p>Você ainda não fez nenhum pedido.</p></Empty>
        )}
      </section>
    </div>
  );
}

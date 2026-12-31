import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Empty, OrderBadge, PageHead } from "@/components/ui";
import { getDb, orders, users } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime, formatMoney } from "@/lib/format";
import { ORDER_LABEL, ORDER_STATUSES } from "@/lib/status";

export const metadata: Metadata = { title: "Pedidos" };
const LIMIT = 200;

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ situacao?: string }> }) {
  await requireAdmin();
  const wanted = (await searchParams).situacao;
  const filter = ORDER_STATUSES.find((s) => s === wanted);
  const rows = await getDb()
    .select({ order: orders, customer: users.name })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.userId))
    .where(filter ? eq(orders.status, filter) : undefined)
    .orderBy(desc(orders.id))
    .limit(LIMIT);
  return (
    <>
      <PageHead title="Pedidos" />
      <nav className="tabs" aria-label="Situação">
        <Link href="/admin/pedidos" aria-current={!filter ? "page" : undefined}>Todos</Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={`/admin/pedidos?situacao=${s}`} aria-current={s === filter ? "page" : undefined}>{ORDER_LABEL[s].label}</Link>
        ))}
      </nav>
      {rows.length ? (
        <div className="scroll">
          <table className="table">
            <thead><tr><th>Pedido</th><th>Cliente</th><th>Data</th><th>Recebimento</th><th className="num">Total</th><th>Situação</th></tr></thead>
            <tbody>
              {rows.map(({ order, customer }) => (
                <tr key={order.id}>
                  <td><Link href={`/admin/pedidos/${order.id}`}>Nº {order.id}</Link></td>
                  <td>{customer}</td>
                  <td>{formatDateTime(order.createdAt)}</td>
                  <td>{order.delivery === "retirada" ? "Retirada" : "Entrega"}</td>
                  <td className="num">{formatMoney(order.subtotalCents + (order.shippingCents ?? 0))}</td>
                  <td><OrderBadge status={order.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty><p>Nenhum pedido aqui.</p></Empty>}
      {rows.length === LIMIT && <p className="muted">Mostrando os {LIMIT} mais recentes.</p>}
    </>
  );
}

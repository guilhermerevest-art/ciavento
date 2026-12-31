import { desc, eq, notInArray } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHead, ServiceBadge } from "@/components/ui";
import { getDb, serviceOrders, users } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { KIND_LABEL, SERVICE_LABEL, SERVICE_STATUSES } from "@/lib/status";

export const metadata: Metadata = { title: "Ordens de serviço" };
const LIMIT = 200;

export default async function AdminServices({ searchParams }: { searchParams: Promise<{ situacao?: string }> }) {
  await requireAdmin();
  const wanted = (await searchParams).situacao;
  const filter = SERVICE_STATUSES.find((s) => s === wanted);
  const all = wanted === "todas";
  const rows = await getDb()
    .select({ order: serviceOrders, customer: users.name })
    .from(serviceOrders)
    .innerJoin(users, eq(users.id, serviceOrders.userId))
    .where(filter ? eq(serviceOrders.status, filter) : all ? undefined : notInArray(serviceOrders.status, ["concluida", "cancelada"]))
    .orderBy(desc(serviceOrders.id))
    .limit(LIMIT);
  return (
    <>
      <PageHead title="Ordens de serviço"><Link href="/admin/servicos/novo" className="button">Abrir ordem de serviço</Link></PageHead>
      <nav className="tabs" aria-label="Situação">
        <Link href="/admin/servicos" aria-current={!filter && !all ? "page" : undefined}>Em aberto</Link>
        {SERVICE_STATUSES.map((s) => (
          <Link key={s} href={`/admin/servicos?situacao=${s}`} aria-current={s === filter ? "page" : undefined}>{SERVICE_LABEL[s].label}</Link>
        ))}
        <Link href="/admin/servicos?situacao=todas" aria-current={all ? "page" : undefined}>Todas</Link>
      </nav>
      {rows.length ? (
        <div className="scroll">
          <table className="table">
            <thead><tr><th>Ordem</th><th>Ventilador</th><th>Cliente</th><th>Serviço</th><th>Aberta em</th><th>Situação</th></tr></thead>
            <tbody>
              {rows.map(({ order, customer }) => (
                <tr key={order.id}>
                  <td><Link href={`/admin/servicos/${order.id}`}>Nº {order.id}</Link></td>
                  <td>{order.equipment}</td>
                  <td>{customer}</td>
                  <td>{KIND_LABEL[order.kind]}</td>
                  <td>{formatDate(order.createdAt)}</td>
                  <td><ServiceBadge status={order.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty><p>Nenhuma ordem de serviço aqui.</p></Empty>}
      {rows.length === LIMIT && <p className="muted">Mostrando as {LIMIT} mais recentes.</p>}
    </>
  );
}

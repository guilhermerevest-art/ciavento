import { and, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { passwordLinkAction } from "@/actions/admin";
import { ActionForm } from "@/components/action-form";
import { Empty, OrderBadge, PageHead, ServiceBadge } from "@/components/ui";
import { getDb, orders, serviceOrders, users } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { parseId } from "@/lib/form";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Cliente" };

export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = parseId((await params).id);
  const db = getDb();
  const [customer] = id ? await db.select().from(users).where(and(eq(users.id, id), eq(users.role, "cliente"))) : [];
  if (!customer) notFound();
  const [services, purchases] = await Promise.all([
    db.select().from(serviceOrders).where(eq(serviceOrders.userId, customer.id)).orderBy(desc(serviceOrders.id)),
    db.select().from(orders).where(eq(orders.userId, customer.id)).orderBy(desc(orders.id)),
  ]);
  return (
    <>
      <PageHead title={customer.name} back={{ href: "/admin/clientes", label: "Clientes" }}>
        <Link href={`/admin/servicos/novo?cliente=${customer.id}`} className="button">Abrir ordem de serviço</Link>
      </PageHead>
      <div className="columns">
        <div className="stack-lg">
          <section>
            <h2>Ordens de serviço</h2>
            {services.length ? (
              <ul className="list">
                {services.map((s) => (
                  <li key={s.id}><Link href={`/admin/servicos/${s.id}`}><span><strong>{s.equipment}</strong><small>Nº {s.id}, {formatDate(s.createdAt)}</small></span><ServiceBadge status={s.status} /></Link></li>
                ))}
              </ul>
            ) : <Empty><p>Nenhuma ordem de serviço.</p></Empty>}
          </section>
          <section>
            <h2>Pedidos</h2>
            {purchases.length ? (
              <ul className="list">
                {purchases.map((o) => (
                  <li key={o.id}><Link href={`/admin/pedidos/${o.id}`}><span><strong>Pedido nº {o.id}</strong><small>{formatDate(o.createdAt)}, {formatMoney(o.subtotalCents + (o.shippingCents ?? 0))}</small></span><OrderBadge status={o.status} /></Link></li>
                ))}
              </ul>
            ) : <Empty><p>Nenhum pedido.</p></Empty>}
          </section>
        </div>
        <aside className="panel stack">
          <dl className="facts">
            <div><dt>Telefone</dt><dd>{customer.phone || "Não informado"}</dd></div>
            <div><dt>E-mail</dt><dd>{customer.email}</dd></div>
            <div><dt>Acesso ao site</dt><dd>{customer.passwordHash ? "Já tem senha" : "Ainda não criou senha"}</dd></div>
          </dl>
          <ActionForm action={passwordLinkAction} okIsLink>
            <input type="hidden" name="id" value={customer.id} />
            <button className="button button-quiet">{customer.passwordHash ? "Gerar link para trocar a senha" : "Gerar link de acesso"}</button>
          </ActionForm>
        </aside>
      </div>
    </>
  );
}

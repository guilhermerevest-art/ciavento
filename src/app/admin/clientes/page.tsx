import { and, asc, eq, ilike, or } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { createCustomerAction } from "@/actions/admin";
import { ActionForm } from "@/components/action-form";
import { Empty, Field, PageHead } from "@/components/ui";
import { getDb, users } from "@/db";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Clientes" };
const LIMIT = 200;

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const raw = (await searchParams).q;
  const q = typeof raw === "string" ? raw.trim().slice(0, 80) : "";
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await getDb()
    .select({ id: users.id, name: users.name, email: users.email, phone: users.phone })
    .from(users)
    .where(and(eq(users.role, "cliente"), q ? or(ilike(users.name, pattern), ilike(users.email, pattern), ilike(users.phone, pattern)) : undefined))
    .orderBy(asc(users.name))
    .limit(LIMIT);
  return (
    <>
      <PageHead title="Clientes">
        <form className="inline-form" role="search">
          <input type="search" name="q" defaultValue={q} placeholder="Nome, e-mail ou telefone" aria-label="Buscar cliente" />
          <button className="button button-quiet">Buscar</button>
        </form>
      </PageHead>
      <div className="columns">
        <div>
          {rows.length ? (
            <ul className="list">
              {rows.map((c) => (
                <li key={c.id}><Link href={`/admin/clientes/${c.id}`}><span><strong>{c.name}</strong><small>{[c.phone, c.email].filter(Boolean).join(", ")}</small></span></Link></li>
              ))}
            </ul>
          ) : <Empty><p>Nenhum cliente encontrado.</p></Empty>}
          {rows.length === LIMIT && <p className="muted">Mostrando {LIMIT}. Use a busca para achar os demais.</p>}
        </div>
        <aside className="panel" id="novo">
          <h2>Cadastrar cliente</h2>
          <ActionForm action={createCustomerAction}>
            <Field label="Nome"><input name="name" required /></Field>
            <Field label="Telefone com DDD"><input type="tel" name="phone" required /></Field>
            <Field label="E-mail"><input type="email" name="email" required /></Field>
            <div><button className="button">Cadastrar</button></div>
          </ActionForm>
        </aside>
      </div>
    </>
  );
}

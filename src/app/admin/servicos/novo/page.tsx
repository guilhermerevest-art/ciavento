import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { createServiceAction } from "@/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ServiceFields } from "@/components/service-fields";
import { Field, PageHead } from "@/components/ui";
import { getDb, users } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { parseId } from "@/lib/form";

export const metadata: Metadata = { title: "Abrir ordem de serviço" };

export default async function AdminNewService({ searchParams }: { searchParams: Promise<{ cliente?: string }> }) {
  await requireAdmin();
  const selected = parseId((await searchParams).cliente ?? "");
  const customers = await getDb()
    .select({ id: users.id, name: users.name, phone: users.phone })
    .from(users)
    .where(eq(users.role, "cliente"))
    .orderBy(asc(users.name));
  return (
    <>
      <PageHead title="Abrir ordem de serviço" back={{ href: "/admin/servicos", label: "Ordens de serviço" }} />
      <ActionForm action={createServiceAction} className="stack form-wide">
        <Field label="Cliente">
          <select name="userId" required defaultValue={selected ?? ""}>
            <option value="" disabled>Escolha o cliente</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{[c.name, c.phone].filter(Boolean).join(", ")}</option>)}
          </select>
        </Field>
        <p>Cliente novo? <Link href="/admin/clientes#novo">Cadastre primeiro</Link> e abra a ordem pela página do cliente.</p>
        <ServiceFields />
        <div><button className="button">Abrir ordem</button></div>
      </ActionForm>
    </>
  );
}

import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { answerQuoteAction } from "@/actions/account";
import { ServiceView } from "@/components/service-view";
import { PageHead } from "@/components/ui";
import { getDb, serviceOrders } from "@/db";
import { requireUser } from "@/lib/auth";
import { parseId } from "@/lib/form";
import { formatCode } from "@/lib/format";
import { publicServiceEvents } from "@/lib/queries";

export const metadata: Metadata = { title: "Ordem de serviço" };

export default async function ServicePage({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  if (!id) notFound();
  const user = await requireUser(`/conta/servicos/${id}`);
  const [order] = await getDb().select().from(serviceOrders).where(and(eq(serviceOrders.id, id), eq(serviceOrders.userId, user.id)));
  if (!order) notFound();
  return (
    <div className="wrap page">
      <PageHead title={`Ordem de serviço nº ${order.id}`} back={{ href: "/conta", label: "Minha conta" }}>
        <span className="muted">Código {formatCode(order.code)}</span>
      </PageHead>
      <ServiceView
        order={order}
        events={await publicServiceEvents(order.id)}
        action={answerQuoteAction}
        identity={<input type="hidden" name="id" value={order.id} />}
      />
    </div>
  );
}

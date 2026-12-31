import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { answerQuoteByCodeAction } from "@/actions/account";
import { ServiceView } from "@/components/service-view";
import { Empty, PageHead } from "@/components/ui";
import { getDb, serviceOrders } from "@/db";
import { normalizeCode } from "@/lib/format";
import { publicServiceEvents } from "@/lib/queries";

export const metadata: Metadata = { title: "Ordem de serviço", robots: { index: false } };

/** Quem tem o código vê o andamento sem login. Nome, telefone e endereço do cliente não aparecem aqui. */
export default async function TrackResult({ params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code);
  const [order] = await getDb().select().from(serviceOrders).where(eq(serviceOrders.code, code));
  if (!order)
    return (
      <div className="wrap narrow page">
        <PageHead title="Código não encontrado" />
        <Empty>
          <p>Confira se digitou as 10 letras e números que a loja enviou.</p>
          <Link href="/acompanhar" className="button">Tentar outro código</Link>
        </Empty>
      </div>
    );
  return (
    <div className="wrap page">
      <PageHead title={`Ordem de serviço nº ${order.id}`} />
      <ServiceView
        order={order}
        events={await publicServiceEvents(order.id)}
        action={answerQuoteByCodeAction}
        identity={<input type="hidden" name="code" value={order.code} />}
      />
    </div>
  );
}

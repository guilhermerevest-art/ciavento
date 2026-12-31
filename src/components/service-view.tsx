import type { ReactNode } from "react";
import type { ServiceOrder } from "@/db";
import type { FormState } from "@/lib/form";
import { formatMoney } from "@/lib/format";
import { KIND_LABEL, SERVICE_LABEL } from "@/lib/status";
import type { ServiceEvent } from "@/lib/queries";
import { ActionForm } from "./action-form";
import { ServiceBadge, Timeline } from "./ui";

/** Ordem de serviço como o cliente vê, na conta ou pelo link. Só recebe eventos públicos. */
export function ServiceView({
  order,
  events,
  action,
  identity,
}: {
  order: ServiceOrder;
  events: ServiceEvent[];
  action: (state: FormState, form: FormData) => Promise<FormState>;
  identity: ReactNode;
}) {
  return (
    <div className="columns">
      <div className="stack-lg">
        {order.status === "aguardando_aprovacao" && order.quoteCents !== null && (
          <section className="panel panel-attention">
            <h2>Orçamento: {formatMoney(order.quoteCents)}</h2>
            {order.diagnosis && <p className="prewrap">{order.diagnosis}</p>}
            <ActionForm action={action}>
              {identity}
              <input type="hidden" name="quote" value={order.quoteCents} />
              <div className="row">
                <button className="button" name="answer" value="aprovar">Aprovar orçamento</button>
                <button className="button button-quiet" name="answer" value="recusar">Recusar</button>
              </div>
            </ActionForm>
          </section>
        )}
        <section className="panel">
          <h2>Andamento</h2>
          <Timeline events={events.map((e) => ({ ...e, label: SERVICE_LABEL[e.status].label }))} />
        </section>
      </div>
      <aside className="panel">
        <dl className="facts">
          <div><dt>Situação</dt><dd><ServiceBadge status={order.status} /></dd></div>
          <div><dt>Serviço</dt><dd>{KIND_LABEL[order.kind]}</dd></div>
          <div><dt>Ventilador</dt><dd>{order.equipment}</dd></div>
          <div><dt>Problema relatado</dt><dd className="prewrap">{order.problem}</dd></div>
          {/* Durante a análise o diagnóstico e o valor ainda são rascunho da loja. */}
          {!["solicitada", "recebida", "em_analise"].includes(order.status) && (
            <>
              {order.diagnosis && <div><dt>Diagnóstico</dt><dd className="prewrap">{order.diagnosis}</dd></div>}
              {order.quoteCents !== null && <div><dt>Orçamento</dt><dd>{formatMoney(order.quoteCents)}</dd></div>}
            </>
          )}
        </dl>
      </aside>
    </div>
  );
}

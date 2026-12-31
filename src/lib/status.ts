export const ORDER_STATUSES = ["recebido", "pago", "pronto", "enviado", "entregue", "cancelado"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const SERVICE_STATUSES = [
  "solicitada",
  "recebida",
  "em_analise",
  "aguardando_aprovacao",
  "aprovada",
  "em_execucao",
  "aguardando_pecas",
  "pronta",
  "recusada",
  "concluida",
  "cancelada",
] as const;
export type ServiceStatus = (typeof SERVICE_STATUSES)[number];

export const SERVICE_KINDS = ["assistencia", "manutencao", "instalacao"] as const;
export type ServiceKind = (typeof SERVICE_KINDS)[number];

export const KIND_LABEL: Record<ServiceKind, string> = {
  assistencia: "Conserto",
  manutencao: "Manutenção e limpeza",
  instalacao: "Instalação",
};

export type Tone = "neutral" | "progress" | "attention" | "done" | "off";

export const ORDER_LABEL: Record<OrderStatus, { label: string; tone: Tone }> = {
  recebido: { label: "Pedido recebido", tone: "attention" },
  pago: { label: "Pagamento confirmado", tone: "progress" },
  pronto: { label: "Pronto para retirada", tone: "progress" },
  enviado: { label: "Saiu para entrega", tone: "progress" },
  entregue: { label: "Entregue", tone: "done" },
  cancelado: { label: "Cancelado", tone: "off" },
};

export const SERVICE_LABEL: Record<ServiceStatus, { label: string; tone: Tone }> = {
  solicitada: { label: "Solicitada", tone: "neutral" },
  recebida: { label: "Recebida pela loja", tone: "progress" },
  em_analise: { label: "Em análise", tone: "progress" },
  aguardando_aprovacao: { label: "Orçamento para aprovar", tone: "attention" },
  aprovada: { label: "Orçamento aprovado", tone: "progress" },
  em_execucao: { label: "Em execução", tone: "progress" },
  aguardando_pecas: { label: "Aguardando peças", tone: "neutral" },
  pronta: { label: "Pronta", tone: "done" },
  recusada: { label: "Orçamento recusado", tone: "off" },
  concluida: { label: "Concluída", tone: "done" },
  cancelada: { label: "Cancelada", tone: "off" },
};

/** Próximos passos de um pedido. Depende da forma de entrega: só retirada fica "pronto", só entrega é "enviado". */
export function nextOrderStatuses(status: OrderStatus, delivery: "retirada" | "entrega"): OrderStatus[] {
  const handoff: OrderStatus = delivery === "retirada" ? "pronto" : "enviado";
  switch (status) {
    case "recebido":
      return delivery === "retirada" ? ["pago", "pronto", "cancelado"] : ["pago", "cancelado"];
    case "pago":
      return [handoff, "cancelado"];
    case "pronto":
    case "enviado":
      return ["entregue", "cancelado"];
    default:
      return [];
  }
}

const SERVICE_FLOW: Record<ServiceStatus, ServiceStatus[]> = {
  solicitada: ["recebida", "em_analise", "cancelada"],
  recebida: ["em_analise", "cancelada"],
  em_analise: ["aguardando_aprovacao", "em_execucao", "cancelada"],
  aguardando_aprovacao: ["aprovada", "recusada", "em_analise", "cancelada"],
  aprovada: ["em_execucao", "aguardando_pecas", "cancelada"],
  em_execucao: ["pronta", "aguardando_pecas", "em_analise", "cancelada"],
  aguardando_pecas: ["em_execucao", "cancelada"],
  pronta: ["concluida", "em_execucao"],
  recusada: ["concluida", "em_analise"],
  concluida: [],
  cancelada: [],
};

export const nextServiceStatuses = (status: ServiceStatus) => SERVICE_FLOW[status];

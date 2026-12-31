import { AppError } from "@/lib/errors";

// Conexão do WhatsApp da loja por um servidor da Evolution API v2 (https://github.com/EvolutionAPI/evolution-api).
// A instância é a sessão do WhatsApp dentro desse servidor. O site usa só uma, sempre com o mesmo nome.

export type WhatsappState =
  | { status: "desconectado" }
  /** qr é uma imagem em data URL. Vem vazio enquanto o servidor ainda está gerando o código. */
  | { status: "aguardando"; qr: string | null }
  | { status: "conectado"; number: string; profile: string };

export type EvolutionConfig = { url: string; key: string; instance: string };

type Env = Record<string, string | undefined>;
type Reply = { status: number; body: unknown };

/** Null quando as variáveis ainda não foram preenchidas. */
export function readEvolutionEnv(env: Env): EvolutionConfig | null {
  const key = env.EVOLUTION_API_KEY?.trim();
  // É comum copiar o endereço do painel, que termina em /manager.
  const url = env.EVOLUTION_URL?.trim().replace(/\/+$/, "").replace(/\/manager$/, "");
  if (!url || !key) return null;
  if (!/^https?:\/\//.test(url) || !URL.canParse(url))
    throw new AppError("EVOLUTION_URL precisa ser o endereço completo do servidor, começando com https://.");
  return { url, key, instance: env.EVOLUTION_INSTANCE?.trim() || "cia-do-vento" };
}

async function call(config: EvolutionConfig, method: "GET" | "POST" | "DELETE", path: string, body?: object): Promise<Reply> {
  try {
    const response = await fetch(`${config.url}${path}`, {
      method,
      headers: { apikey: config.key, ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
      cache: "no-store",
      // Seguir um redirecionamento entregaria a chave a outro endereço.
      redirect: "manual",
      signal: AbortSignal.timeout(20_000),
    });
    return { status: response.status, body: await response.json().catch(() => null) };
  } catch (error) {
    console.error("Evolution sem resposta:", method, path, error);
    throw new AppError("O servidor da Evolution não respondeu. Confira se ele está ligado e se o endereço está certo.");
  }
}

const field = (value: unknown, key: string): unknown =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>)[key] : undefined;

function fail(action: string, { status, body }: Reply): never {
  console.error(`Evolution recusou (${action}):`, status, field(body, "message") ?? field(field(body, "response"), "message"));
  if (status === 401) throw new AppError("A Evolution recusou a chave. Confira EVOLUTION_API_KEY: precisa ser a chave global do servidor.");
  if (body === null || (status >= 300 && status < 400))
    throw new AppError("O endereço em EVOLUTION_URL não parece ser de um servidor da Evolution.");
  throw new AppError(`A Evolution não conseguiu ${action}. Tente de novo em alguns instantes.`);
}

/** "open", "connecting", "close" ou null quando a instância ainda não existe. */
async function connectionState(config: EvolutionConfig) {
  const reply = await call(config, "GET", `/instance/connectionState/${encodeURIComponent(config.instance)}`);
  if (reply.status === 404 && JSON.stringify(reply.body).includes("does not exist")) return null;
  const state = field(field(reply.body, "instance"), "state");
  if (reply.status !== 200 || !field(reply.body, "instance")) fail("informar a situação", reply);
  return typeof state === "string" ? state : "close";
}

function readQr(value: unknown) {
  const image = field(value, "base64");
  return typeof image === "string" && image.startsWith("data:image/") ? image : null;
}

/** Com a instância fechada, este pedido abre uma sessão nova. Com ela conectando, só devolve o QR code atual. */
async function requestQr(config: EvolutionConfig): Promise<WhatsappState> {
  const reply = await call(config, "GET", `/instance/connect/${encodeURIComponent(config.instance)}`);
  // Esta rota devolve erro com status 200.
  if (reply.status !== 200 || reply.body === null || field(reply.body, "error")) fail("gerar o QR code", reply);
  if (field(field(reply.body, "instance"), "state") === "open") return connected(config);
  return { status: "aguardando", qr: readQr(reply.body) };
}

async function connected(config: EvolutionConfig): Promise<WhatsappState> {
  // O número é só informativo: sem ele a tela continua mostrando que está conectado.
  const reply = await call(config, "GET", `/instance/fetchInstances?instanceName=${encodeURIComponent(config.instance)}`).catch(() => null);
  const row: unknown = Array.isArray(reply?.body) ? reply.body[0] : null;
  const owner = field(row, "ownerJid");
  const profile = field(row, "profileName");
  return {
    status: "conectado",
    number: typeof owner === "string" ? owner.replace(/[:@].*$/, "") : "",
    profile: typeof profile === "string" ? profile : "",
  };
}

/** Consulta sem efeito: nunca abre uma sessão nova. */
export async function whatsappState(config: EvolutionConfig): Promise<WhatsappState> {
  const state = await connectionState(config);
  if (state === "open") return connected(config);
  // Logo depois da leitura do QR code a sessão fecha e reabre sozinha. Pedir conexão nesse instante abriria uma segunda.
  if (state === "connecting") return requestQr(config);
  return { status: "desconectado" };
}

/** Cria a instância na primeira vez e devolve o QR code. */
export async function connectWhatsapp(config: EvolutionConfig): Promise<WhatsappState> {
  const state = await connectionState(config);
  if (state === "open") return connected(config);
  if (state !== null) return requestQr(config);
  const reply = await call(config, "POST", "/instance/create", {
    instanceName: config.instance,
    integration: "WHATSAPP-BAILEYS",
    qrcode: true,
  });
  // 403: outra aba criou a instância entre a consulta e este pedido.
  if (reply.status === 403) return requestQr(config);
  if (reply.status !== 201 || !field(reply.body, "instance")) fail("criar a instância", reply);
  return { status: "aguardando", qr: readQr(field(reply.body, "qrcode")) };
}

/** Desliga o aparelho. A instância continua no servidor para a próxima conexão. */
export async function disconnectWhatsapp(config: EvolutionConfig): Promise<WhatsappState> {
  const reply = await call(config, "DELETE", `/instance/logout/${encodeURIComponent(config.instance)}`);
  if (reply.status !== 200) fail("desconectar", reply);
  return { status: "desconectado" };
}

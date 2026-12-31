import { afterEach, beforeEach, expect, test } from "vitest";
import { connectWhatsapp, disconnectWhatsapp, readEvolutionEnv, whatsappState } from "@/services/whatsapp";
import { FAKE_KEY, fakeEvolution } from "./fake-evolution";

let server: Awaited<ReturnType<typeof fakeEvolution>>;
const config = (key = FAKE_KEY) => ({ url: server.url, key, instance: "cia-do-vento" });

beforeEach(async () => { server = await fakeEvolution(); });
afterEach(() => server.close());

test("cria a instância, mostra o QR code e reconhece a conexão", async () => {
  expect(await whatsappState(config())).toEqual({ status: "desconectado" });
  const started = await connectWhatsapp(config());
  expect(started).toMatchObject({ status: "aguardando", qr: expect.stringMatching(/^data:image\//) });
  expect(server.created).toEqual({ instanceName: "cia-do-vento", integration: "WHATSAPP-BAILEYS", qrcode: true });
  server.state = "open";
  // Só estes campos chegam ao navegador; o token da instância não.
  expect(await whatsappState(config())).toEqual({ status: "conectado", number: "5511999990000", profile: "Cia do Vento" });
});

test("reaproveita a instância que já existe depois de desconectar", async () => {
  server.state = "open";
  expect(await disconnectWhatsapp(config())).toEqual({ status: "desconectado" });
  expect((await connectWhatsapp(config())).status).toBe("aguardando");
  expect(server.calls).not.toContain("create");
});

test("consultar com a sessão fechada não abre outra", async () => {
  server.state = "close";
  expect(await whatsappState(config())).toEqual({ status: "desconectado" });
  expect(server.calls).toEqual(["connectionState"]);
});

test("explica chave errada e servidor fora do ar", async () => {
  await expect(connectWhatsapp(config("errada"))).rejects.toThrow(/chave/);
  await expect(whatsappState({ ...config(), url: "http://127.0.0.1:1" })).rejects.toThrow(/não respondeu/);
});

test("lê as variáveis", () => {
  expect(readEvolutionEnv({ EVOLUTION_URL: "https://evo.teste" })).toBeNull();
  expect(readEvolutionEnv({ EVOLUTION_URL: "https://evo.teste/manager/", EVOLUTION_API_KEY: "k" }))
    .toEqual({ url: "https://evo.teste", key: "k", instance: "cia-do-vento" });
  expect(() => readEvolutionEnv({ EVOLUTION_URL: "evo.teste", EVOLUTION_API_KEY: "k" })).toThrow(/https/);
});

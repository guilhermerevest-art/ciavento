import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

export const FAKE_KEY = "chave-global";
const PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/** Imita as rotas e os formatos de resposta da Evolution API v2 que o site usa. */
export async function fakeEvolution(port = 0, qr = PIXEL) {
  const fake = { url: "", state: null as string | null, calls: [] as string[], created: null as unknown, close: () => {} };
  const server = createServer(async (request, response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);
    const send = (status: number, body: unknown) =>
      response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
    const [, , route, name] = new URL(request.url!, "http://x").pathname.split("/");
    fake.calls.push(route!);
    if (request.headers.apikey !== FAKE_KEY) return send(401, { status: 401, error: "Unauthorized" });
    if (route === "create") {
      fake.created = JSON.parse(Buffer.concat(chunks).toString());
      fake.state = "connecting";
      return send(201, { instance: { status: "connecting" }, hash: "SEGREDO", qrcode: { base64: qr, count: 1 } });
    }
    if (route === "fetchInstances")
      return send(200, [{ name: "x", token: "SEGREDO", ownerJid: "5511999990000@s.whatsapp.net", profileName: "Cia do Vento" }]);
    if (fake.state === null)
      return send(404, { status: 404, error: "Not Found", response: { message: [`The "${name}" instance does not exist`] } });
    if (route === "connectionState") return send(200, { instance: { instanceName: name, state: fake.state } });
    if (route === "connect") {
      if (fake.state === "open") return send(200, { instance: { instanceName: name, state: "open" } });
      fake.state = "connecting";
      return send(200, { pairingCode: null, code: "2@x", base64: qr, count: 1 });
    }
    if (route === "logout") {
      fake.state = "close";
      return send(200, { status: "SUCCESS", error: false });
    }
    send(404, null);
  });
  await new Promise<void>((done) => server.listen(port, "127.0.0.1", done));
  fake.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  fake.close = () => server.close();
  return fake;
}

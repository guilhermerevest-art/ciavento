import type { Metadata } from "next";
import { whatsappStateAction } from "@/actions/whatsapp";
import { PageHead } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { WhatsappConnection } from "./connection";

export const metadata: Metadata = { title: "WhatsApp" };

export default async function WhatsappPage() {
  await requireAdmin();
  const configured = process.env.EVOLUTION_URL?.trim() && process.env.EVOLUTION_API_KEY?.trim();
  return (
    <>
      <PageHead title="WhatsApp" />
      {configured ? (
        <WhatsappConnection initial={await whatsappStateAction()} />
      ) : (
        <section className="panel stack form-wide">
          <h2>Falta ligar o site à Evolution</h2>
          <p>Preencha estas variáveis onde o site está hospedado e publique o site de novo:</p>
          <dl className="facts">
            <div><dt>EVOLUTION_URL</dt><dd>Endereço do servidor, começando com https://</dd></div>
            <div><dt>EVOLUTION_API_KEY</dt><dd>Chave global do servidor (AUTHENTICATION_API_KEY na Evolution)</dd></div>
          </dl>
          <p>Depois disso, o QR code para conectar o WhatsApp aparece aqui.</p>
        </section>
      )}
    </>
  );
}

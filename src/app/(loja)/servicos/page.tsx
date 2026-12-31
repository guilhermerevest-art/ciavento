import type { Metadata } from "next";
import Link from "next/link";
import { whatsappUrl } from "@/lib/format";
import { getStore } from "@/lib/store";

export const metadata: Metadata = {
  title: "Assistência e manutenção de ventiladores",
  description: "Conserto, manutenção, limpeza e instalação de ventiladores, com orçamento aprovado por você antes do serviço.",
};

export default async function Services() {
  const store = await getStore();
  const whatsapp = whatsappUrl(store.whatsapp, "Olá! Quero um orçamento para o meu ventilador.");
  return (
    <div className="wrap page">
      <div className="lead">
        <h1>Assistência e manutenção</h1>
        <p>Conte o que o ventilador tem. A loja analisa, envia o orçamento e só começa o serviço depois que você aprovar.</p>
        <div className="row">
          <Link href="/conta/servicos/novo" className="button">Pedir um serviço</Link>
          {whatsapp && <a href={whatsapp} className="button button-quiet">Falar no WhatsApp</a>}
        </div>
      </div>
      <div className="trio">
        <section>
          <h2>Conserto</h2>
          <p>Não liga, gira devagar, faz barulho, esquenta ou está com a hélice quebrada.</p>
        </section>
        <section>
          <h2>Manutenção e limpeza</h2>
          <p>Para o ventilador que ainda funciona, mas perdeu força ou acumulou poeira.</p>
        </section>
        <section>
          <h2>Instalação</h2>
          <p>Ventiladores de teto e de parede, comprados aqui ou não.</p>
        </section>
      </div>
      <section className="steps">
        <h2>Como funciona</h2>
        <ol>
          <li><strong>Você faz o pedido</strong> pelo site ou no balcão e recebe um código.</li>
          <li><strong>A loja analisa</strong> e publica o diagnóstico com o valor.</li>
          <li><strong>Você aprova ou recusa</strong> pelo celular, sem precisar ligar.</li>
          <li><strong>O serviço é feito</strong> e você vê quando estiver pronto.</li>
        </ol>
      </section>
    </div>
  );
}

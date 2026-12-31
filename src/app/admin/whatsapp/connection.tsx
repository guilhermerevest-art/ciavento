"use client";

import { useEffect, useState, useTransition } from "react";
import {
  connectWhatsappAction,
  disconnectWhatsappAction,
  whatsappStateAction,
  type WhatsappResult,
} from "@/actions/whatsapp";
import type { WhatsappState } from "@/services/whatsapp";

const INTERVAL_MS = 3000;
/** Cerca de 3 minutos. Depois disso a tela para de consultar o servidor até alguém pedir outro código. */
const MAX_CHECKS = 60;
/** A sessão fecha e reabre logo depois da leitura, então só vale como desconectado se continuar assim. */
const MAX_CLOSED = 5;

export function WhatsappConnection({ initial }: { initial: WhatsappResult }) {
  const [state, setState] = useState<WhatsappState | null>(initial.error === undefined ? initial.state : null);
  const [error, setError] = useState(initial.error);
  const [expired, setExpired] = useState(false);
  const [pending, startTransition] = useTransition();
  const waiting = state?.status === "aguardando" && !expired && !pending;

  useEffect(() => {
    if (!waiting) return;
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    let checks = 0;
    let closed = 0;
    async function check() {
      const result = await whatsappStateAction().catch((): WhatsappResult => ({ error: "Sem conexão com o site. Tentando de novo." }));
      if (!active) return;
      setError(result.error);
      if (result.error === undefined) {
        closed = result.state.status === "desconectado" ? closed + 1 : 0;
        if (closed === 0) setState(result.state);
      }
      if (++checks >= MAX_CHECKS || closed >= MAX_CLOSED) setExpired(true);
      else timer = setTimeout(check, INTERVAL_MS);
    }
    timer = setTimeout(check, INTERVAL_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [waiting]);

  const run = (action: () => Promise<WhatsappResult>) =>
    startTransition(async () => {
      const result = await action().catch((): WhatsappResult => ({ error: "Sem conexão com o site. Tente de novo." }));
      setError(result.error);
      if (result.error !== undefined) return;
      setExpired(false);
      setState(result.state);
    });

  const connect = (label: string) => (
    <div>
      <button className="button" disabled={pending} onClick={() => run(connectWhatsappAction)}>
        {pending ? "Gerando o QR code..." : label}
      </button>
    </div>
  );

  return (
    <section className="panel stack form-wide" aria-busy={pending}>
      <div aria-live="polite" className="stack">
        {error && <p className="notice notice-error">{error}</p>}
        {state?.status === "conectado" && <p className="notice notice-ok">WhatsApp conectado.</p>}
        {state?.status === "aguardando" && expired && <p className="notice">O QR code venceu sem ser lido.</p>}
      </div>

      {state?.status === "conectado" && (
        <>
          <dl className="facts">
            {state.number && <div><dt>Número</dt><dd>+{state.number}</dd></div>}
            {state.profile && <div><dt>Nome no WhatsApp</dt><dd>{state.profile}</dd></div>}
          </dl>
          <details className="stack">
            <summary>Desconectar ou trocar de número</summary>
            <p>O site perde o acesso a este WhatsApp até alguém ler um QR code de novo.</p>
            <button className="button button-quiet" disabled={pending} onClick={() => run(disconnectWhatsappAction)}>
              {pending ? "Desconectando..." : "Desconectar"}
            </button>
          </details>
        </>
      )}

      {state?.status === "aguardando" && !expired && (
        <div className="whatsapp-qr">
          {state.qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={state.qr} alt="QR code para conectar o WhatsApp" width={280} height={280} />
          ) : (
            <p className="muted" role="status">Gerando o QR code...</p>
          )}
          <div className="steps">
            <h2>Leia o código com o celular da loja</h2>
            <ol>
              <li>Abra o WhatsApp no celular.</li>
              <li>Entre em Dispositivos conectados e toque em Conectar dispositivo.</li>
              <li>Aponte a câmera para o código. Esta tela avisa quando conectar.</li>
            </ol>
          </div>
        </div>
      )}

      {state?.status === "aguardando" && expired && connect("Gerar outro QR code")}
      {(!state || state.status === "desconectado") && (
        <>
          <h2>Conectar o WhatsApp da loja</h2>
          <p>O site mostra um QR code para você ler com o celular da loja, como no WhatsApp Web.</p>
          {connect("Conectar WhatsApp")}
        </>
      )}
    </section>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { loginAction } from "@/actions/account";
import { ActionForm } from "@/components/action-form";
import { Field, PageHead } from "@/components/ui";
import { whatsappUrl } from "@/lib/format";
import { safePath } from "@/lib/paths";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Entrar" };

export default async function Login({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  const back = safePath((await searchParams).voltar);
  const whatsapp = whatsappUrl((await getStore()).whatsapp, "Olá! Preciso de um link para acessar minha conta no site.");
  return (
    <div className="wrap narrow page">
      <PageHead title="Entrar" />
      <ActionForm action={loginAction}>
        {back && <input type="hidden" name="voltar" value={back} />}
        <Field label="E-mail"><input type="email" name="email" required autoComplete="email" /></Field>
        <Field label="Senha"><input type="password" name="password" required autoComplete="current-password" /></Field>
        <div><button className="button">Entrar</button></div>
      </ActionForm>
      <p>Ainda não tem conta? <Link href={`/cadastro${back ? `?voltar=${encodeURIComponent(back)}` : ""}`}>Criar conta</Link></p>
      <p className="muted">
        Esqueceu a senha? {whatsapp ? <a href={whatsapp}>Peça um novo link à loja pelo WhatsApp.</a> : "Peça um novo link à loja."}
      </p>
    </div>
  );
}

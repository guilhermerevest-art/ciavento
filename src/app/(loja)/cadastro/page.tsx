import type { Metadata } from "next";
import Link from "next/link";
import { registerAction } from "@/actions/account";
import { ActionForm } from "@/components/action-form";
import { Field, PageHead } from "@/components/ui";
import { safePath } from "@/lib/paths";

export const metadata: Metadata = { title: "Criar conta" };

export default async function Register({ searchParams }: { searchParams: Promise<{ voltar?: string }> }) {
  const back = safePath((await searchParams).voltar);
  return (
    <div className="wrap narrow page">
      <PageHead title="Criar conta" />
      <ActionForm action={registerAction}>
        {back && <input type="hidden" name="voltar" value={back} />}
        <Field label="Nome"><input name="name" required autoComplete="name" /></Field>
        <Field label="E-mail"><input type="email" name="email" required autoComplete="email" /></Field>
        <Field label="Telefone com DDD"><input type="tel" name="phone" required autoComplete="tel" /></Field>
        <Field label="Senha" hint="Pelo menos 8 caracteres.">
          <input type="password" name="password" required minLength={8} autoComplete="new-password" />
        </Field>
        <div><button className="button">Criar conta</button></div>
      </ActionForm>
      <p>Já tem conta? <Link href={`/entrar${back ? `?voltar=${encodeURIComponent(back)}` : ""}`}>Entrar</Link></p>
    </div>
  );
}

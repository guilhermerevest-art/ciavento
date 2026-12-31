import type { Metadata } from "next";
import { setPasswordAction } from "@/actions/account";
import { ActionForm } from "@/components/action-form";
import { Field, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Criar senha", robots: { index: false } };

export default async function SetPassword({ params }: { params: Promise<{ token: string }> }) {
  return (
    <div className="wrap narrow page">
      <PageHead title="Crie sua senha" />
      <ActionForm action={setPasswordAction}>
        <input type="hidden" name="token" value={(await params).token} />
        <Field label="Nova senha" hint="Pelo menos 8 caracteres.">
          <input type="password" name="password" required minLength={8} autoComplete="new-password" />
        </Field>
        <div><button className="button">Salvar e entrar</button></div>
      </ActionForm>
    </div>
  );
}

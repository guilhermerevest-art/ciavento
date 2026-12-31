import type { Metadata } from "next";
import { updateProfileAction } from "@/actions/account";
import { ActionForm } from "@/components/action-form";
import { Field, PageHead } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Meus dados" };

export default async function Profile() {
  const user = await requireUser("/conta/dados");
  return (
    <div className="wrap narrow page">
      <PageHead title="Meus dados" back={{ href: "/conta", label: "Minha conta" }} />
      <ActionForm action={updateProfileAction}>
        <Field label="Nome"><input name="name" defaultValue={user.name} required autoComplete="name" /></Field>
        <Field label="Telefone com DDD"><input type="tel" name="phone" defaultValue={user.phone} required autoComplete="tel" /></Field>
        <Field label="E-mail" hint="Para trocar o e-mail, fale com a loja."><input value={user.email} readOnly /></Field>
        <div><button className="button">Salvar</button></div>
      </ActionForm>
    </div>
  );
}

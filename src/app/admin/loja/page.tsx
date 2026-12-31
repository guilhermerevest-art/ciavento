import type { Metadata } from "next";
import { saveStoreAction } from "@/actions/admin";
import { ActionForm } from "@/components/action-form";
import { Field, PageHead } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Dados da loja" };

export default async function StorePage() {
  await requireAdmin();
  const store = await getStore();
  return (
    <>
      <PageHead title="Dados da loja" />
      <ActionForm action={saveStoreAction} className="stack form-wide">
        <p className="muted">O que ficar em branco não aparece no site.</p>
        <Field label="Nome da loja"><input name="name" defaultValue={store.name} required /></Field>
        <Field label="WhatsApp com DDD"><input type="tel" name="whatsapp" defaultValue={store.whatsapp} /></Field>
        <Field label="E-mail"><input type="email" name="email" defaultValue={store.email} /></Field>
        <Field label="Endereço"><textarea name="address" rows={2} defaultValue={store.address} /></Field>
        <Field label="Horário de funcionamento"><input name="hours" defaultValue={store.hours} /></Field>
        <Field label="Chave Pix" hint="Aparece para o cliente na página do pedido."><input name="pixKey" defaultValue={store.pixKey} /></Field>
        <div><button className="button">Salvar</button></div>
      </ActionForm>
    </>
  );
}

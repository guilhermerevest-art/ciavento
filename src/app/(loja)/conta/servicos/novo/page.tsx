import type { Metadata } from "next";
import { requestServiceAction } from "@/actions/account";
import { ActionForm } from "@/components/action-form";
import { ServiceFields } from "@/components/service-fields";
import { PageHead } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Pedir um serviço" };

export default async function NewService() {
  await requireUser("/conta/servicos/novo");
  return (
    <div className="wrap narrow page">
      <PageHead title="Pedir um serviço" back={{ href: "/conta", label: "Minha conta" }} />
      <ActionForm action={requestServiceAction}>
        <ServiceFields />
        <div><button className="button">Enviar pedido</button></div>
      </ActionForm>
    </div>
  );
}

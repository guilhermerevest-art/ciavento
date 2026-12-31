import type { Metadata } from "next";
import { trackAction } from "@/actions/account";
import { Field, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Acompanhar conserto" };

export default function Track() {
  return (
    <div className="wrap narrow page">
      <PageHead title="Acompanhar conserto" />
      <form action={trackAction} className="stack">
        <Field label="Código da ordem de serviço" hint="São 10 letras e números. A loja envia o código quando abre a ordem.">
          <input name="code" required placeholder="K7M2P-9XQRT" autoComplete="off" autoCapitalize="characters" />
        </Field>
        <div><button className="button">Acompanhar</button></div>
      </form>
    </div>
  );
}

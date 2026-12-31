import { KIND_LABEL, SERVICE_KINDS } from "@/lib/status";
import { Field } from "./ui";

export function ServiceFields() {
  return (
    <>
      <Field label="Tipo de serviço">
        <select name="kind" required defaultValue="assistencia">
          {SERVICE_KINDS.map((kind) => <option key={kind} value={kind}>{KIND_LABEL[kind]}</option>)}
        </select>
      </Field>
      <Field label="Qual é o ventilador" hint="Marca, modelo e tamanho, se souber.">
        <input name="equipment" required maxLength={200} />
      </Field>
      <Field label="O que está acontecendo"><textarea name="problem" rows={4} required maxLength={2000} /></Field>
      <Field label="Endereço, se o atendimento for no local (opcional)">
        <textarea name="address" rows={2} maxLength={300} />
      </Field>
    </>
  );
}

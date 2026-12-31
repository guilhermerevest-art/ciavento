"use client";

import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/lib/form";

type Props = {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children: ReactNode;
  className?: string;
  /** Mostra o "ok" como um link para copiar, em vez de uma mensagem. */
  okIsLink?: boolean;
};

/** Formulário ligado a uma server action. Mantém o que foi digitado quando a action devolve erro. */
export function ActionForm({ action, children, className = "stack", okIsLink }: Props) {
  const [state, dispatch, pending] = useActionState(action, {});

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // Sem isso o React limpa os campos depois de cada envio.
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(event.currentTarget, submitter);
    startTransition(() => dispatch(data));
  }

  return (
    <form action={dispatch} onSubmit={onSubmit} className={className} aria-busy={pending}>
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
      <div aria-live="polite" className="form-message">
        {state.error && <p className="notice notice-error">{state.error}</p>}
        {state.ok && !okIsLink && <p className="notice notice-ok">{state.ok}</p>}
        {state.ok && okIsLink && (
          <label className="field">
            <span>Envie este link ao cliente. Vale por 7 dias e só funciona uma vez.</span>
            <input readOnly value={state.ok} onFocus={(e) => e.currentTarget.select()} />
          </label>
        )}
      </div>
    </form>
  );
}

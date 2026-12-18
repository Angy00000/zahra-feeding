"use client";

import { useActionState } from "react";
import { submitReferenceAction } from "../../actions";

export function ReferenceForm({ token }: { token: string }) {
  const [error, action, pending] = useActionState(submitReferenceAction.bind(null, token), null);
  return (
    <form action={action} className="mt-5 flex flex-col gap-3 sm:flex-row">
      <input name="reference" required minLength={4} maxLength={80} placeholder="Référence de la transaction" aria-label="Référence de la transaction" className="field" />
      <button className="btn-primary shrink-0" disabled={pending}>{pending ? "Envoi…" : "Envoyer"}</button>
      {error ? <p className="text-sm text-danger sm:basis-full">{error}</p> : null}
    </form>
  );
}

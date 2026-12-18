"use client";

import { useActionState } from "react";
import { contactAction } from "../actions";

export function ContactForm() {
  const [state, action, pending] = useActionState(contactAction, null);
  if (state?.ok) return <p className="text-success">Merci, votre message est bien envoyé. Nous vous répondons très vite.</p>;
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="name">Nom</label><input id="name" name="name" required className="field" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="phone">Téléphone</label><input id="phone" name="phone" type="tel" className="field" /></div>
        <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" className="field" /></div>
      </div>
      <div><label className="label" htmlFor="message">Message</label><textarea id="message" name="message" rows={5} required className="field" /></div>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {state?.error ? <p className="text-sm text-danger">{state.error}</p> : null}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Envoi…" : "Envoyer"}</button>
    </form>
  );
}

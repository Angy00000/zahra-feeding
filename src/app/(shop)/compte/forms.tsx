"use client";

import { useActionState } from "react";
import { addAddressAction, loginAction, registerAction, updateProfileAction } from "../actions";

export function LoginForm({ next }: { next: string }) {
  const [error, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" required className="field" /></div>
      <div><label className="label" htmlFor="password">Mot de passe</label><input id="password" name="password" type="password" autoComplete="current-password" required className="field" /></div>
      {error ? <p className="text-sm text-danger" role="alert">{error}</p> : null}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Connexion…" : "Se connecter"}</button>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [error, action, pending] = useActionState(registerAction, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="firstName">Prénom</label><input id="firstName" name="firstName" autoComplete="given-name" required className="field" /></div>
        <div><label className="label" htmlFor="lastName">Nom</label><input id="lastName" name="lastName" autoComplete="family-name" required className="field" /></div>
      </div>
      <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" required className="field" /></div>
      <div><label className="label" htmlFor="phone">Téléphone</label><input id="phone" name="phone" type="tel" placeholder="77 123 45 67" autoComplete="tel" required className="field" /></div>
      <div><label className="label" htmlFor="password">Mot de passe (8 caractères minimum)</label><input id="password" name="password" type="password" minLength={8} autoComplete="new-password" required className="field" /></div>
      {error ? <p className="text-sm text-danger" role="alert">{error}</p> : null}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Création…" : "Créer mon compte"}</button>
    </form>
  );
}

export function ProfileForm({ c }: { c: { firstName: string; lastName: string; phone: string } }) {
  const [msg, action, pending] = useActionState(updateProfileAction, null);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="pf">Prénom</label><input id="pf" name="firstName" defaultValue={c.firstName} className="field" /></div>
        <div><label className="label" htmlFor="pl">Nom</label><input id="pl" name="lastName" defaultValue={c.lastName} className="field" /></div>
      </div>
      <div><label className="label" htmlFor="pp">Téléphone</label><input id="pp" name="phone" defaultValue={c.phone} className="field" /></div>
      {msg ? <p className="text-sm">{msg}</p> : null}
      <button className="btn-outline" disabled={pending}>Enregistrer</button>
    </form>
  );
}

export function AddressForm({ zones }: { zones: { id: number; name: string }[] }) {
  const [msg, action, pending] = useActionState(addAddressAction, null);
  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="label" placeholder="Nom (Domicile, Bureau…)" className="field" />
        <select name="zoneId" className="field" defaultValue="">
          <option value="">Zone de livraison</option>
          {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
      </div>
      <input name="address" placeholder="Adresse" required className="field" />
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="landmark" placeholder="Point de repère" className="field" />
        <input name="phone" placeholder="Téléphone (si différent)" className="field" />
      </div>
      {msg ? <p className="text-sm text-danger">{msg}</p> : null}
      <button className="btn-outline" disabled={pending}>Ajouter l&apos;adresse</button>
    </form>
  );
}

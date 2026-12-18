import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { Logo } from "@/components/logo";
import { AdminForm, Submit } from "@/components/admin/form";
import { setupAction } from "../../actions";

export const metadata = { title: "Installation" };

export default async function Setup() {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.admins);
  if (count > 0) redirect("/admin/connexion");
  const byEmail = Boolean(process.env.SETUP_EMAIL?.trim());
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="card w-full max-w-sm p-8">
        <Logo href="/" />
        <h1 className="mb-2 mt-4 font-serif text-2xl">Premier compte</h1>
        <p className="mb-6 text-sm text-stone">
          {byEmail
            ? "Ce compte ne peut être créé qu'avec l'adresse e-mail prévue pour le propriétaire. Choisissez votre mot de passe."
            : "Le code d'installation se trouve dans Vercel, variable SETUP_TOKEN du projet."}
        </p>
        <AdminForm action={setupAction} className="space-y-4">
          {!byEmail && (
            <div><label className="label" htmlFor="token">Code d&apos;installation</label><input id="token" name="token" required autoComplete="off" className="field" /></div>
          )}
          <div><label className="label" htmlFor="name">Nom</label><input id="name" name="name" required className="field" /></div>
          <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="username" className="field" /></div>
          <div><label className="label" htmlFor="password">Mot de passe (10 caractères minimum)</label><input id="password" name="password" type="password" minLength={10} required autoComplete="new-password" className="field" /></div>
          <Submit className="btn-primary w-full">Créer le compte</Submit>
        </AdminForm>
      </div>
    </div>
  );
}

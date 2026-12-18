import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import Link from "next/link";
import { db, schema } from "@/db";
import { getAdmin } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { AdminForm, Submit } from "@/components/admin/form";
import { adminLoginAction } from "../../actions";

export const metadata = { title: "Connexion" };

export default async function AdminLogin() {
  if (await getAdmin()) redirect("/admin");
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.admins);
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="card w-full max-w-sm p-8">
        <Logo href="/" />
        <h1 className="mb-6 mt-4 font-serif text-2xl">Espace de gestion</h1>
        {count === 0 ? (
          <p className="text-sm">Aucun compte n&apos;existe encore. <Link href="/admin/installation" className="underline">Créer le premier compte</Link>.</p>
        ) : (
          <AdminForm action={adminLoginAction} className="space-y-4">
            <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="username" required className="field" /></div>
            <div><label className="label" htmlFor="password">Mot de passe</label><input id="password" name="password" type="password" autoComplete="current-password" required className="field" /></div>
            <Submit className="btn-primary w-full" pendingLabel="Connexion…">Se connecter</Submit>
          </AdminForm>
        )}
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/auth";
import { LoginForm } from "../forms";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCustomer()) redirect("/compte");
  const next = (await searchParams).next ?? "/compte";
  return (
    <div className="container-page max-w-md pt-14">
      <h1 className="font-serif text-4xl">Connexion</h1>
      <p className="mb-8 mt-2 text-stone">Retrouvez vos commandes et vos adresses.</p>
      <LoginForm next={next} />
      <p className="mt-6 text-sm">Pas encore de compte ? <Link href={`/compte/inscription?next=${encodeURIComponent(next)}`} className="underline">Créer un compte</Link></p>
      <p className="mt-2 text-sm text-stone">Mot de passe oublié ? Écrivez-nous sur WhatsApp, nous vous aidons.</p>
    </div>
  );
}

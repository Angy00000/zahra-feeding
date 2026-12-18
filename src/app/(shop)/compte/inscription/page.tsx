import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/auth";
import { RegisterForm } from "../forms";

export const metadata: Metadata = { title: "Créer un compte", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCustomer()) redirect("/compte");
  const next = (await searchParams).next ?? "/compte";
  return (
    <div className="container-page max-w-md pt-14">
      <h1 className="font-serif text-4xl">Créer un compte</h1>
      <p className="mb-8 mt-2 text-stone">Commandez plus vite et suivez toutes vos commandes.</p>
      <RegisterForm next={next} />
      <p className="mt-6 text-sm">Déjà un compte ? <Link href={`/compte/connexion?next=${encodeURIComponent(next)}`} className="underline">Se connecter</Link></p>
    </div>
  );
}

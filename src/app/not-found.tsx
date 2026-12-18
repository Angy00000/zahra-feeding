import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <h1 className="font-serif text-3xl">Cette page n&apos;existe pas ou plus.</h1>
      <Link href="/boutique" className="btn-primary">Retour à la boutique</Link>
    </div>
  );
}

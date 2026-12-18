import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <p className="eyebrow">Page introuvable</p>
      <h1 className="mt-3 font-serif text-4xl">Cette page n&apos;existe pas ou plus.</h1>
      <Link href="/boutique" className="btn-primary mt-8">Retour à la boutique</Link>
    </div>
  );
}

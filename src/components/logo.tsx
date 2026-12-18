import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/format";

/** Logo officiel de Zahra's Feeding (public/logo.png), affiché tel quel. */
export function Logo({ className, href = "/", size = 56 }: { className?: string; href?: string; size?: number }) {
  return (
    <Link href={href} aria-label="Zahra's Feeding, accueil" className={cn("inline-flex items-center", className)}>
      <Image src="/logo.png" alt="Zahra's Feeding" width={size} height={size} priority className="h-auto" style={{ width: size }} />
    </Link>
  );
}

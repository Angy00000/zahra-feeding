import { NextResponse, type NextRequest } from "next/server";

/** Vérification rapide : sans cookie de session, l'administration renvoie vers la connexion. Le vrai contrôle se fait côté serveur. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const open = pathname.startsWith("/admin/connexion") || pathname.startsWith("/admin/installation");
  if (!open && !req.cookies.has("zf_admin")) {
    return NextResponse.redirect(new URL("/admin/connexion", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };

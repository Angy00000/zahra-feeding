import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Zahra's Feeding, jus naturels de fruits locaux à Dakar", template: "%s | Zahra's Feeding" },
  description: "Bissap, bouye, mangue et autres jus naturels préparés aux Parcelles Assainies. Commandez en ligne, en livraison ou en retrait.",
  openGraph: { type: "website", locale: "fr_SN", siteName: "Zahra's Feeding", images: ["/logo.png"] },
};

export const viewport: Viewport = {
  themeColor: "#fcfdf9",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}

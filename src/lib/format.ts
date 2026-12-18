const fcfa = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** 12500 -> "12 500 FCFA" */
export function formatPrice(amount: number): string {
  return `${fcfa.format(Math.round(amount)).replace(/\u202f|\u00a0/g, " ")} FCFA`;
}

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Dakar",
});
const dateTimeFmt = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Dakar",
});

export const formatDate = (d: Date | string) => dateFmt.format(new Date(d));
export const formatDateTime = (d: Date | string) => dateTimeFmt.format(new Date(d));

export function slugify(input: string): string {
  return input
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Normalise un numéro sénégalais : "77 123 45 67" -> "771234567". Renvoie null si invalide. */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00221")) digits = digits.slice(5);
  else if (digits.startsWith("221") && digits.length === 12) digits = digits.slice(3);
  if (/^(7[0-8]|3[03])\d{7}$/.test(digits)) return digits;
  return null;
}

export function formatPhone(p: string): string {
  return p.length === 9 ? `${p.slice(0, 2)} ${p.slice(2, 5)} ${p.slice(5, 7)} ${p.slice(7)}` : p;
}

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/** Date d'il y a n jours (calculée côté serveur, à chaque requête). */
export function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 86400000);
}

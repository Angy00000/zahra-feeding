"use client";

export function PrintButton() {
  return <button onClick={() => window.print()} className="btn-outline px-4 py-2 text-sm">Imprimer le bon</button>;
}

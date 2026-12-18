import type { Settings } from "@/lib/settings";
import type { PaymentMethod } from "@/lib/labels";
import { waveApiEnabled } from "./wave";

export type PaymentOption = {
  method: PaymentMethod;
  label: string;
  description: string;
  /** offline : payé à la livraison ; manual : le client paie puis la propriétaire vérifie ; api : confirmation automatique. */
  mode: "offline" | "manual" | "api";
};

/** Moyens de paiement proposés, selon les réglages et les clés disponibles. */
export function getPaymentOptions(settings: Settings): PaymentOption[] {
  const out: PaymentOption[] = [];
  if (waveApiEnabled()) {
    out.push({ method: "wave", label: "Wave", description: "Vous êtes redirigé vers Wave pour payer.", mode: "api" });
  } else if (settings.waveNumber || settings.wavePaymentLink) {
    out.push({
      method: "wave", label: "Wave",
      description: "Vous payez avec Wave, puis vous indiquez la référence de la transaction. La commande est validée après vérification.",
      mode: "manual",
    });
  }
  if (settings.orangeMoneyNumber) {
    out.push({
      method: "orange_money", label: "Orange Money",
      description: "Vous payez avec Orange Money, puis vous indiquez la référence de la transaction. La commande est validée après vérification.",
      mode: "manual",
    });
  }
  out.push({ method: "cod", label: "Paiement à la livraison ou au retrait", description: "Vous payez en espèces, par Wave ou par Orange Money au moment de recevoir vos jus.", mode: "offline" });
  return out;
}

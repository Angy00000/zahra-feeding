import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Wave Checkout API (https://docs.wave.com/checkout).
 * Activé seulement si WAVE_API_KEY est défini. Sinon, Wave fonctionne en confirmation manuelle.
 */
const BASE = "https://api.wave.com";

export function waveApiEnabled() {
  return Boolean(process.env.WAVE_API_KEY && process.env.WAVE_WEBHOOK_SECRET);
}

type WaveSession = {
  id: string;
  amount: string;
  currency: string;
  checkout_status: "open" | "complete" | "expired";
  payment_status: "processing" | "cancelled" | "succeeded";
  client_reference?: string;
  transaction_id?: string;
  wave_launch_url: string;
};

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.WAVE_API_KEY}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Wave ${path} : ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

export function createCheckoutSession(input: {
  amount: number;
  clientReference: string;
  successUrl: string;
  errorUrl: string;
}) {
  return call<WaveSession>("/v1/checkout/sessions", {
    method: "POST",
    body: JSON.stringify({
      amount: String(Math.round(input.amount)),
      currency: "XOF",
      client_reference: input.clientReference,
      success_url: input.successUrl,
      error_url: input.errorUrl,
    }),
  });
}

export function getCheckoutSession(id: string) {
  return call<WaveSession>(`/v1/checkout/sessions/${encodeURIComponent(id)}`);
}

/**
 * En-tête Wave-Signature : "t=<horodatage>,v1=<hmac>[,v1=<hmac>]".
 * HMAC-SHA256 de (horodatage + corps brut) avec le secret du webhook. Rejet au-delà de 5 minutes.
 */
export function verifyWaveSignature(rawBody: string, header: string | null, secret: string, now = Date.now()) {
  if (!header) return false;
  const parts = header.split(",").map((s) => s.trim());
  const t = parts.find((p) => p.startsWith("t="))?.slice(2);
  const sigs = parts.filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !sigs.length) return false;
  const ts = Number(t);
  if (!Number.isFinite(ts) || Math.abs(now / 1000 - ts) > 300) return false;
  const expected = createHmac("sha256", secret).update(t + rawBody).digest("hex");
  const exp = Buffer.from(expected, "hex");
  return sigs.some((s) => {
    const got = Buffer.from(s, "hex");
    return got.length === exp.length && timingSafeEqual(got, exp);
  });
}

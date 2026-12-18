import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCheckoutSession, verifyWaveSignature, waveApiEnabled } from "@/lib/payments/wave";
import { markPaymentReceived } from "@/lib/orders";

/**
 * Webhook Wave (prêt pour le jour où l'API Wave Business sera activée).
 * Sécurité : signature vérifiée, événement traité une seule fois, et la session est relue chez Wave
 * pour comparer montant et devise avant de marquer la commande payée.
 */
export async function POST(req: Request) {
  if (!waveApiEnabled()) return NextResponse.json({ error: "Wave API non activée" }, { status: 404 });
  const raw = await req.text();
  if (!verifyWaveSignature(raw, req.headers.get("wave-signature"), process.env.WAVE_WEBHOOK_SECRET!)) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }
  let event: { id: string; type: string; data: { id?: string; client_reference?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Corps invalide" }, { status: 400 });
  }
  const inserted = await db.insert(schema.paymentEvents)
    .values({ provider: "wave", eventId: event.id, type: event.type, payload: event })
    .onConflictDoNothing().returning({ id: schema.paymentEvents.id });
  if (!inserted.length) return NextResponse.json({ ok: true, duplicate: true });

  if (event.type === "checkout.session.completed" && event.data.id) {
    const session = await getCheckoutSession(event.data.id);
    const [payment] = await db.select().from(schema.payments)
      .where(and(eq(schema.payments.providerReference, session.id), eq(schema.payments.method, "wave")));
    if (payment && session.payment_status === "succeeded" && session.currency === "XOF" && Number(session.amount) === payment.amount) {
      await markPaymentReceived(payment.orderId, "Wave (automatique)", session.id);
    } else {
      console.warn("Wave : session non concordante", { session: session.id, payment: payment?.id });
    }
  }
  await db.update(schema.paymentEvents).set({ processedAt: new Date() }).where(eq(schema.paymentEvents.id, inserted[0].id));
  return NextResponse.json({ ok: true });
}

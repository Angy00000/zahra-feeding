import "server-only";
import { db, schema } from "@/db";
import { formatPrice, formatPhone } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/labels";
import { getSettings } from "@/lib/settings";

type OrderForMessage = {
  id: number;
  number: string;
  firstName: string;
  lastName: string;
  phone: string;
  zoneName: string;
  address: string;
  landmark: string;
  total: number;
  deliveryFee: number;
  paymentMethod: PaymentMethod;
};
type ItemForMessage = { productName: string; size: string; color: string; quantity: number; unitPrice: number };

export function buildOrderMessage(o: OrderForMessage, items: ItemForMessage[]) {
  const lines = items.map((i) => `- ${i.quantity} × ${i.productName} (${i.size}) : ${formatPrice(i.unitPrice * i.quantity)}`);
  return [
    `Nouvelle commande ${o.number}`,
    `Client : ${o.firstName} ${o.lastName}, ${formatPhone(o.phone)}`,
    ...lines,
    `Livraison : ${o.zoneName} (${formatPrice(o.deliveryFee)})`,
    `Adresse : ${o.address}${o.landmark ? `, ${o.landmark}` : ""}`,
    `Paiement : ${PAYMENT_METHOD_LABELS[o.paymentMethod]}`,
    `Total : ${formatPrice(o.total)}`,
  ].join("\n");
}

async function log(orderId: number, channel: string, recipient: string, status: string, detail = "") {
  await db.insert(schema.notifications).values({ orderId, channel, recipient, status, detail: detail.slice(0, 1000) });
}

/**
 * WhatsApp Business (API Cloud de Meta). Un message envoyé à l'initiative de la boutique doit utiliser
 * un modèle validé par Meta (WHATSAPP_TEMPLATE). Sans modèle, on tente un message simple, qui n'arrive
 * que si la propriétaire a écrit au numéro d'envoi dans les 24 dernières heures.
 */
async function sendWhatsApp(to: string, text: string, params: string[]) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) return { status: "skipped", detail: "WhatsApp non configuré" };
  const digits = to.replace(/\D/g, "");
  const recipient = digits.length === 9 ? `221${digits}` : digits;
  const template = process.env.WHATSAPP_TEMPLATE;
  const body = template
    ? {
        messaging_product: "whatsapp", to: recipient, type: "template",
        template: {
          name: template, language: { code: process.env.WHATSAPP_TEMPLATE_LANG ?? "fr" },
          components: [{ type: "body", parameters: params.map((p) => ({ type: "text", text: p.replace(/\s+/g, " ").slice(0, 900) })) }],
        },
      }
    : { messaging_product: "whatsapp", to: recipient, type: "text", text: { body: text } };
  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.ok ? "sent" : "failed", detail: res.ok ? "" : await res.text() };
}

async function sendEmail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { status: "skipped", detail: "E-mail non configuré" };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });
  return { status: res.ok ? "sent" : "failed", detail: res.ok ? "" : await res.text() };
}

/** Prévient la propriétaire. Ne bloque jamais la commande : les erreurs sont seulement journalisées. */
export async function notifyOwner(o: OrderForMessage, items: ItemForMessage[], headline?: string) {
  try {
    const settings = await getSettings();
    const text = (headline ? `${headline}\n` : "") + buildOrderMessage(o, items);
    const params = [
      o.number,
      `${o.firstName} ${o.lastName} (${formatPhone(o.phone)})`,
      items.map((i) => `${i.quantity} × ${i.productName} ${i.size} ${i.color}`).join(" ; "),
      formatPrice(o.total),
      PAYMENT_METHOD_LABELS[o.paymentMethod],
      `${o.zoneName}, ${o.address}${o.landmark ? `, ${o.landmark}` : ""}`,
    ];
    if (settings.ownerNotifyPhone) {
      const r = await sendWhatsApp(settings.ownerNotifyPhone, text, params);
      await log(o.id, "whatsapp", settings.ownerNotifyPhone, r.status, r.detail);
    }
    if (settings.ownerNotifyEmail) {
      const r = await sendEmail(settings.ownerNotifyEmail, headline ?? `Nouvelle commande ${o.number}`, text);
      await log(o.id, "email", settings.ownerNotifyEmail, r.status, r.detail);
    }
  } catch (e) {
    console.error("notifyOwner", e);
  }
}

export async function emailCustomer(orderId: number, to: string, subject: string, text: string) {
  if (!to) return;
  try {
    const r = await sendEmail(to, subject, text);
    await log(orderId, "email", to, r.status, r.detail);
  } catch (e) {
    console.error("emailCustomer", e);
  }
}

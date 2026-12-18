import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings } from "@/lib/settings";
import { getPaymentOptions } from "@/lib/payments";
import { getCustomer } from "@/lib/auth";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Commande", robots: { index: false } };

export default async function CheckoutPage() {
  const [settings, zones, customer] = await Promise.all([
    getSettings(),
    db.select().from(schema.deliveryZones).where(eq(schema.deliveryZones.active, true)).orderBy(asc(schema.deliveryZones.position), asc(schema.deliveryZones.name)),
    getCustomer(),
  ]);
  const addresses = customer
    ? await db.select().from(schema.addresses).where(eq(schema.addresses.customerId, customer.id))
    : [];
  return (
    <CheckoutForm
      zones={zones.map((z) => ({ id: z.id, name: z.name, description: z.description, fee: z.fee, delay: z.delay, codAllowed: z.codAllowed, isPickup: z.isPickup }))}
      payments={getPaymentOptions(settings)}
      customer={customer ? { firstName: customer.firstName, lastName: customer.lastName, phone: customer.phone, email: customer.email } : null}
      addresses={addresses.map((a) => ({ id: a.id, label: a.label, address: a.address, landmark: a.landmark, zoneId: a.zoneId }))}
    />
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCustomer } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { ORDER_STATUS_LABELS } from "@/lib/labels";
import { AddressForm, ProfileForm } from "./forms";
import { deleteAddressAction, logoutAction } from "../actions";

export const metadata: Metadata = { title: "Mon compte", robots: { index: false } };

export default async function AccountPage() {
  const c = await getCustomer();
  if (!c) redirect("/compte/connexion");
  const [orders, addresses, zones] = await Promise.all([
    db.select().from(schema.orders).where(eq(schema.orders.customerId, c.id)).orderBy(desc(schema.orders.createdAt)),
    db.select().from(schema.addresses).where(eq(schema.addresses.customerId, c.id)),
    db.select({ id: schema.deliveryZones.id, name: schema.deliveryZones.name }).from(schema.deliveryZones)
      .where(eq(schema.deliveryZones.active, true)).orderBy(asc(schema.deliveryZones.position)),
  ]);

  return (
    <div className="container-page max-w-4xl pt-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Mon compte</p>
          <h1 className="mt-2 font-serif text-4xl">Bonjour {c.firstName}</h1>
        </div>
        <form action={logoutAction}><button className="btn-ghost text-sm">Se déconnecter</button></form>
      </div>

      <section className="mt-10">
        <h2 className="mb-4 font-serif text-2xl">Mes commandes</h2>
        {orders.length ? (
          <ul className="divide-y divide-line border-y border-line">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/suivi/${o.trackingToken}`} className="flex flex-wrap items-center justify-between gap-2 py-4 hover:bg-sand/50">
                  <span className="font-medium">{o.number}</span>
                  <span className="text-sm text-stone">{formatDate(o.createdAt)}</span>
                  <span className="text-sm">{ORDER_STATUS_LABELS[o.status]}</span>
                  <span className="text-sm font-semibold">{formatPrice(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="text-stone">Vous n&apos;avez pas encore passé de commande.</p>}
      </section>

      <section className="mt-12 grid gap-10 md:grid-cols-2">
        <div>
          <h2 className="mb-4 font-serif text-2xl">Mes informations</h2>
          <p className="mb-4 text-sm text-stone">{c.email}</p>
          <ProfileForm c={c} />
        </div>
        <div>
          <h2 className="mb-4 font-serif text-2xl">Mes adresses</h2>
          <ul className="mb-6 space-y-3">
            {addresses.map((a) => (
              <li key={a.id} className="card flex justify-between gap-3 p-4 text-sm">
                <div><p className="font-medium">{a.label}</p><p>{a.address}</p>{a.landmark ? <p className="text-stone">{a.landmark}</p> : null}</div>
                <form action={deleteAddressAction}><input type="hidden" name="id" value={a.id} /><button className="text-stone underline">Supprimer</button></form>
              </li>
            ))}
          </ul>
          <AddressForm zones={zones} />
        </div>
      </section>
    </div>
  );
}

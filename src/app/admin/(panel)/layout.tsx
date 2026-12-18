import { and, eq, inArray, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin/nav";
import { adminLogoutAction } from "../actions";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [[orders], [messages]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(schema.orders).where(
      or(eq(schema.orders.status, "pending"), and(eq(schema.orders.paymentStatus, "to_verify"), inArray(schema.orders.status, ["pending", "paid"]))),
    ),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.contactMessages).where(eq(schema.contactMessages.read, false)),
  ]);
  return (
    <div className="lg:flex">
      <AdminNav
        counts={{ orders: orders.n, messages: messages.n }}
        name={admin.name}
        logout={<form action={adminLogoutAction}><button className="underline">Se déconnecter</button></form>}
      />
      <main className="min-w-0 flex-1 p-4 sm:p-8">{children}</main>
    </div>
  );
}

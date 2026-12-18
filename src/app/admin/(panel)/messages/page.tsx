import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatDateTime } from "@/lib/format";
import { whatsappLink } from "@/lib/settings";
import { toggleMessageReadAction } from "../../actions";

export const metadata = { title: "Messages" };

export default async function Messages() {
  const list = await db.select().from(schema.contactMessages).orderBy(desc(schema.contactMessages.createdAt)).limit(200);
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Messages</h1>
      <section className="card divide-y divide-line">
        {list.map((m) => {
          const wa = m.phone ? whatsappLink(m.phone) : null;
          return (
            <article key={m.id} className={`space-y-2 p-5 ${m.read ? "opacity-70" : ""}`}>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                {!m.read ? <span className="h-2 w-2 rounded-full bg-accent" /> : null}
                <strong>{m.name}</strong>
                {m.phone ? <span>{m.phone}</span> : null}
                {m.email ? <a href={`mailto:${m.email}`} className="underline">{m.email}</a> : null}
                <span className="text-stone">{formatDateTime(m.createdAt)}</span>
              </div>
              <p className="whitespace-pre-line text-sm">{m.message}</p>
              <div className="flex gap-4 text-sm">
                {wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className="underline">Répondre sur WhatsApp</a> : null}
                <form action={toggleMessageReadAction}><input type="hidden" name="id" value={m.id} /><button className="underline">{m.read ? "Marquer non lu" : "Marquer lu"}</button></form>
              </div>
            </article>
          );
        })}
        {!list.length ? <p className="p-5 text-sm text-stone">Aucun message.</p> : null}
      </section>
    </div>
  );
}

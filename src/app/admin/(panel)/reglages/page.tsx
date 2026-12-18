import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings, type SettingKey } from "@/lib/settings";
import { AdminForm, Submit } from "@/components/admin/form";
import { addAdminAction, changePasswordAction, saveSettingsAction, toggleAdminAction } from "../../actions";

export const metadata = { title: "Réglages" };

const GROUPS: { title: string; hint?: string; fields: { key: SettingKey; label: string; long?: boolean; placeholder?: string }[] }[] = [
  { title: "Boutique", fields: [
    { key: "shopName", label: "Nom de la boutique" },
    { key: "tagline", label: "Phrase de présentation" },
    { key: "announcement", label: "Bandeau en haut du site", placeholder: "Laisser vide pour le masquer" },
  ] },
  { title: "Page d'accueil", fields: [
    { key: "heroTitle", label: "Grand titre" },
    { key: "heroSubtitle", label: "Texte sous le titre", long: true },
    { key: "heroImage", label: "Adresse de la photo principale", placeholder: "https://…" },
  ] },
  { title: "Contact et réseaux", fields: [
    { key: "whatsapp", label: "Numéro WhatsApp affiché aux clients", placeholder: "77 123 45 67" },
    { key: "contactPhone", label: "Téléphone" },
    { key: "contactEmail", label: "E-mail" },
    { key: "address", label: "Adresse" },
    { key: "instagram", label: "Lien Instagram" },
    { key: "tiktok", label: "Lien TikTok" },
    { key: "facebook", label: "Lien Facebook" },
  ] },
  { title: "Paiements mobiles", hint: "Un moyen de paiement apparaît à la commande seulement si son numéro est rempli. Le client paie puis donne la référence ; vous confirmez après avoir vu l'argent arriver.", fields: [
    { key: "waveNumber", label: "Numéro marchand Wave" },
    { key: "wavePaymentLink", label: "Lien de paiement Wave (facultatif)", placeholder: "https://pay.wave.com/…" },
    { key: "orangeMoneyNumber", label: "Numéro marchand Orange Money" },
  ] },
  { title: "Alertes de nouvelle commande", hint: "Le message WhatsApp automatique fonctionnera quand l'API WhatsApp Business sera branchée. L'e-mail fonctionne dès que l'envoi d'e-mails est configuré.", fields: [
    { key: "ownerNotifyPhone", label: "Numéro qui reçoit les alertes WhatsApp" },
    { key: "ownerNotifyEmail", label: "E-mail qui reçoit les alertes" },
  ] },
  { title: "Textes", fields: [
    { key: "aboutText", label: "Page À propos", long: true },
    { key: "returnsText", label: "Conservation et réclamations", long: true },
  ] },
];

export default async function Settings() {
  const me = await requireAdmin();
  const [s, admins] = await Promise.all([getSettings(), db.select().from(schema.admins).orderBy(asc(schema.admins.id))]);
  const owner = me.role === "owner";

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl">Réglages</h1>
      {owner ? (
        <AdminForm action={saveSettingsAction} className="space-y-6">
          {GROUPS.map((g) => (
            <section key={g.title} className="card space-y-4 p-5">
              <h2 className="font-serif text-xl">{g.title}</h2>
              {g.hint ? <p className="text-sm text-stone">{g.hint}</p> : null}
              <div className="grid gap-4 md:grid-cols-2">
                {g.fields.map((f) => (
                  <div key={f.key} className={f.long ? "md:col-span-2" : ""}>
                    <label className="label" htmlFor={f.key}>{f.label}</label>
                    {f.long
                      ? <textarea id={f.key} name={f.key} defaultValue={s[f.key]} rows={4} className="field" />
                      : <input id={f.key} name={f.key} defaultValue={s[f.key]} placeholder={f.placeholder} className="field" />}
                  </div>
                ))}
              </div>
            </section>
          ))}
          <div className="sticky bottom-4 flex justify-end"><Submit>Enregistrer les réglages</Submit></div>
        </AdminForm>
      ) : <p className="text-sm text-stone">Seule la propriétaire peut modifier les réglages.</p>}

      {owner ? (
        <section className="card space-y-4 p-5">
          <h2 className="font-serif text-xl">Équipe</h2>
          <ul className="divide-y divide-line text-sm">
            {admins.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                <span>{a.name} · {a.email} · {a.role === "owner" ? "propriétaire" : "équipe"}{a.active ? "" : " · désactivé"}</span>
                {a.id !== me.id ? <form action={toggleAdminAction}><input type="hidden" name="id" value={a.id} /><button className="underline">{a.active ? "Désactiver" : "Réactiver"}</button></form> : null}
              </li>
            ))}
          </ul>
          <AdminForm action={addAdminAction} resetOnSuccess className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_140px_auto] md:items-end">
            <div><label className="label text-xs">Nom</label><input name="name" required className="field py-2" /></div>
            <div><label className="label text-xs">E-mail</label><input name="email" type="email" required className="field py-2" /></div>
            <div><label className="label text-xs">Mot de passe provisoire</label><input name="password" type="password" minLength={10} required autoComplete="new-password" className="field py-2" /></div>
            <div><label className="label text-xs">Rôle</label><select name="role" className="field py-2"><option value="staff">Équipe</option><option value="owner">Propriétaire</option></select></div>
            <Submit className="btn-primary px-4 py-2">Ajouter</Submit>
          </AdminForm>
        </section>
      ) : null}

      <section className="card max-w-lg space-y-4 p-5">
        <h2 className="font-serif text-xl">Mon mot de passe</h2>
        <AdminForm action={changePasswordAction} resetOnSuccess className="space-y-3">
          <input name="current" type="password" placeholder="Mot de passe actuel" autoComplete="current-password" required className="field" />
          <input name="next" type="password" placeholder="Nouveau mot de passe (10 caractères minimum)" autoComplete="new-password" minLength={10} required className="field" />
          <Submit className="btn-outline">Changer</Submit>
        </AdminForm>
      </section>
    </div>
  );
}

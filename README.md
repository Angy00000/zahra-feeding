# Zahra's Feeding

Site de commande en ligne des jus naturels Zahra's Feeding (Parcelles Assainies, Unité 9, Dakar) : catalogue par parfum et par format (25 cl, 33 cl, 50 cl, 1 L), panier, commande en livraison ou en retrait sur place, paiement à la livraison ou par Wave et Orange Money, comptes clients et espace de gestion.

## Technique

- Next.js 16 (App Router, TypeScript), Tailwind CSS 4
- Postgres chez Neon, accès avec Drizzle ORM
- Hébergement Vercel, photos dans Vercel Blob

## Démarrer en local

```bash
cp .env.example .env.local   # puis remplir DATABASE_URL, AUTH_SECRET, SETUP_TOKEN
npm install
npm run dev
```

## Base de données

Le schéma est dans `src/db/schema.ts`. Après une modification :

```bash
npm run db:generate   # crée la migration SQL dans drizzle/
npm run db:migrate    # l'applique sur la base de DATABASE_URL
```

La migration `0001_seed.sql` ajoute les trois gammes (Classiques, Fruités, Cocktails), le retrait sur place, trois zones de livraison et les 7 jus avec leurs 4 formats. Les prix et les tarifs de livraison sont provisoires : ils se modifient dans l'administration.

## Premier accès à l'administration

1. Ouvrir `/admin/installation`.
2. Si la variable `SETUP_EMAIL` est définie dans Vercel, seule cette adresse peut créer le compte, sans code. Sinon, saisir le code `SETUP_TOKEN`. Puis le nom, l'e-mail et le mot de passe.
3. Ce premier compte est « propriétaire ». Les autres accès se créent ensuite dans Réglages.

La page d'installation ne fonctionne que tant qu'aucun compte n'existe. Une fois le compte créé, `SETUP_EMAIL` peut être supprimée de Vercel.

## Paiements

- **À la livraison** : toujours proposé (désactivable par zone).
- **Wave et Orange Money, mode manuel** : apparaissent dès que les numéros marchands sont remplis dans Réglages. Le client paie, saisit la référence de transaction, et la commande passe « à vérifier ». La propriétaire confirme dans la fiche commande après avoir vu l'argent arriver.
- **Wave automatique** : prêt dans le code (`src/lib/payments/wave.ts`, webhook `/api/webhooks/wave`), activé quand `WAVE_API_KEY` et `WAVE_WEBHOOK_SECRET` sont définis. Le webhook vérifie la signature, refuse les doublons et relit la session chez Wave avant de valider.
- Les montants sont toujours recalculés côté serveur ; le stock est décompté dans une transaction.

## Notifications

À chaque commande, `src/lib/notify.ts` prévient la propriétaire par WhatsApp (API Cloud de Meta, modèle de message validé requis) et par e-mail (Resend), si ces services sont configurés. Chaque envoi est journalisé dans la fiche commande.

Modèle WhatsApp attendu (`WHATSAPP_TEMPLATE`), 6 paramètres dans cet ordre : numéro de commande, client et téléphone, articles, total, moyen de paiement, adresse de livraison.

## Identité visuelle

- Logo officiel : `public/logo.png` (utilisé tel quel), icônes dérivées dans `src/app/icon.png` et `apple-icon.png`.
- Couleurs du logo dans `src/app/globals.css` (`--color-forest`, `--color-accent`, `--color-leaf`).
- Illustrations des bouteilles dans `public/visuels/` : à remplacer par de vraies photos depuis l'administration (fiche produit).

## Retrait sur place

Une zone cochée « Retrait sur place » (Administration > Livraison) ne demande pas d'adresse au client et s'affiche gratuite si son tarif est 0.

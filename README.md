# OfficineMap

Application web mobile-first (**PWA installable**) conçue pour les stagiaires en pharmacie d’officine au Maroc.  
**Objectif :** retrouver en moins de 3 secondes l’emplacement exact d’un médicament dans l’officine et afficher quoi dire au patient au comptoir, même hors connexion.

---

## Fonctionnalités principales

- **Recherche instantanée et tolérante aux fautes** : recherche floue sur nom commercial, DCI, classe thérapeutique et forme galénique (`ogmantin` → *Augmentin*, `colire` → *Tobrex / Maxidrol*).
- **Fiches comptoir & Conseil Comptoir** : posologie, moment de prise, frigo, grossesse, ordonnance/Tableau A, phrase type en français / darija, équivalents même DCI et 9 protocoles sans ordonnance.
- **Plan interactif de la pharmacie** : grille visuelle des meubles/étagères avec bouton **« Voir sur le plan »** qui met en surbrillance la zone et le niveau exact.
- **Ajout rapide `+` & Import/Export `.json`** : ajout sur le terrain en 10 secondes, édition/suppression directe, export/import `.json` (Fusionner ou Remplacer) et sauvegarde locale `localStorage`.
- **PWA prête pour le comptoir** : installable sur l’écran d’accueil (Android & iPhone), mode plein écran (`standalone`) et cache hors ligne automatique si le Wi-Fi coupe.
- **Synchronisation Cloud optionnelle (Supabase)** : synchronise automatiquement vos zones et médicaments entre PC et téléphone, avec repli transparent sur `localStorage` si aucune clé n’est configurée.

---

## Déployer gratuitement sur Vercel en 2 minutes

Le projet détecte automatiquement Vercel (`process.env.VERCEL`) et sert l’application à la racine `/` avec HTTPS (indispensable pour installer la PWA sur smartphone).

1. **Poussez le code sur GitHub** (dépôt public ou privé).
2. Créez ou ouvrez votre compte gratuit sur **[vercel.com](https://vercel.com)** (connexion via GitHub).
3. Cliquez sur **Add New… → Project**, sélectionnez votre dépôt GitHub et cliquez sur **Import**.
4. Vérifiez que Vercel détecte automatiquement :
   - **Framework Preset :** `Vite`
   - **Build Command :** `npm run build`
   - **Output Directory :** `dist`
5. *(Optionnel — uniquement si vous activez la synchro Cloud)* Dans **Environment Variables**, ajoutez :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_SYNC_PHARMACY_ID` (ex. `pharmacie-atlas`)
6. Cliquez sur **Deploy**. En ~45 secondes, votre lien `https://votre-projet.vercel.app` est en ligne !

### Installer sur smartphone juste après le déploiement
- **Sur Android (Chrome)** : ouvrez l’URL Vercel, puis appuyez sur le bouton **Installer** dans l’en-tête (ou **Menu ⋮ → Ajouter à l’écran d’accueil**).
- **Sur iPhone / iPad (Safari)** : ouvrez l’URL Vercel dans Safari, appuyez sur **Partager** puis sur **« Sur l’écran d’accueil »**.

---

## Activer la synchronisation Cloud Supabase (optionnel)

Si vous souhaitez partager la même base entre votre PC et votre téléphone :

1. Créez un projet gratuit sur **[supabase.com](https://supabase.com)**.
2. Dans **SQL Editor**, exécutez :

```sql
create table if not exists public.officine_databases (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.officine_databases enable row level security;

-- Politique simple par code officine partagé
create policy "Lecture et écriture officine_databases"
  on public.officine_databases
  for all
  using (true)
  with check (true);
```

3. Dans **Settings → API**, copiez `Project URL` (`VITE_SUPABASE_URL`) et `anon public` (`VITE_SUPABASE_ANON_KEY`) dans votre fichier `.env` local ou dans les variables d’environnement Vercel.
4. Dans l’onglet **Paramètres** de l’appli, vérifiez que le **Code Officine partagé** est identique sur votre PC et votre téléphone.

> **Sans configuration Supabase**, l’application fonctionne immédiatement à 100 % grâce au stockage local `localStorage` et à l’export/import `.json`.

---

## Commandes de développement

```bash
# Installer les dépendances
npm install --legacy-peer-deps

# Lancer en local (port 3000)
npm run dev

# Vérifier les types TypeScript
npm run lint

# Construire la version production + Service Worker PWA
npm run build

# Lancer les tests unitaires
npx tsx --test src/utils/fuzzySearch.test.ts src/utils/pharmacyStorage.test.ts src/services/sync.test.ts
```

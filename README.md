# MissionBrief

Application web (mobile d'abord) pour rédiger les ordres du chef et visualiser la manœuvre en symbologie OTAN APP-6.

**V1** : chef de groupe (cadre d'ordre SMEPP), carte IGN Géoplateforme, placement guidé des symboles, fiche mission (mémo et notes), comptes et missions enregistrés dans Supabase. Mode jour / nuit.

> Usage avec des ordres **fictifs** uniquement tant que l'emploi n'a pas été validé par la chaîne SSI.

## Pile technique

- Vite (JavaScript, sans framework), Leaflet, milsymbol (APP-6)
- Supabase : authentification et base de données (`supabase/migrations`)
- Vercel : hébergement, déploiement automatique à chaque envoi sur `main`
- Fond de carte et recherche de lieux : IGN Géoplateforme (services ouverts, sans clé)

## Mise en service

### 1. Supabase

1. **SQL Editor > New query** : coller le contenu de `supabase/migrations/0001_init.sql`, puis **Run**.
2. **Authentication > Sign In / Providers > Email** : désactiver **Confirm email** (les comptes sont créés avec un identifiant, sans vraie adresse mail), puis enregistrer.
3. **Project Settings > API Keys** : noter l'**URL du projet** et la **clé publishable** (ou « anon »).

### 2. Vercel

1. **Add New > Project** : importer le dépôt GitHub `MissionBrief` (Vercel détecte Vite automatiquement).
2. **Environment Variables** : ajouter
   - `VITE_SUPABASE_URL` = URL du projet Supabase
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = clé publishable (ou anon)
   - Les noms créés par l'intégration Supabase de Vercel (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) sont aussi acceptés.
   - Les variables sont lues **au moment du déploiement** : après les avoir ajoutées ou modifiées, relancer un déploiement (Deployments > … > Redeploy).
3. **Deploy**. L'adresse sera du type `missionbrief.vercel.app` (nom modifiable dans Settings > Domains).

## Développement local

```bash
cp .env.example .env   # puis renseigner les deux valeurs Supabase
npm install
npm run dev
```

## Comptes

- Création libre depuis l'écran de connexion (onglet « Créer un compte ») : identifiant, mot de passe (8 caractères min.), rôle CDG / CDS / CDU.
- L'identifiant n'est pas une adresse mail. Il est converti en adresse interne `identifiant@missionbrief.app`, jamais affichée ni utilisée pour envoyer des messages.
- Un utilisateur ne voit que ses propres missions (sécurité au niveau des lignes, RLS). Il ne peut modifier ni son rôle ni son identifiant.

## Versions ultérieures

Assignation de missions par un supérieur, Backlog, OPO CDS et CDU, photos dans les notes, modification avancée de la carte.

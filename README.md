# MissionBrief

Application web (mobile d'abord) pour rédiger les ordres du chef et visualiser la manœuvre en symbologie OTAN APP-6.

**V3** : échelon chef de section (OPO CDS, carte de la section au temps 1, extrait « Temps 1 » pour les CDG). Depuis la V2 : sessions mission partagées par code au sein d'une unité constituée (CDU, CDS, CDG), consultation des ordres selon la hiérarchie, enchaînement des missions. Rédaction du chef de groupe (cadre d'ordre SMEPP), carte IGN Géoplateforme, placement guidé des symboles, mémo et notes. Mode jour / nuit.

> Usage avec des ordres **fictifs** uniquement tant que l'emploi n'a pas été validé par la chaîne SSI.

## Pile technique

- Vite (JavaScript, sans framework), Leaflet, milsymbol (APP-6)
- Supabase : authentification et base de données (`supabase/migrations`)
- Vercel : hébergement, déploiement automatique à chaque envoi sur `main`
- Fond de carte et recherche de lieux : IGN Géoplateforme (services ouverts, sans clé)

## Mise en service

### 1. Supabase

1. **SQL Editor > New query** : exécuter, dans l'ordre et une seule fois chacun, `supabase/migrations/0001_init.sql`, `0002_v2_sessions.sql` puis `0003_v3_cds.sql` (coller, puis **Run**). Le 0002 **efface les comptes et missions V1** ; le 0003 supprime les cartes des CDG.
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

- Création libre depuis l'écran de connexion (onglet « Créer un compte ») : identifiant et mot de passe (8 caractères min.). On reste connecté d'une visite à l'autre.
- L'identifiant n'est pas une adresse mail. Il est converti en adresse interne `identifiant@missionbrief.app`, jamais affichée ni utilisée pour envoyer des messages.
- Le rôle (CDU, CDS + section, CDG + groupe) se choisit **à l'entrée de chaque session**, avec le code mission.
- Les règles de consultation des ordres sont appliquées par la base (RLS) : voir la documentation fonctionnelle.

## Documentation fonctionnelle

Fonctionnalités par version et versions ultérieures : [docs/FONCTIONNALITES.md](docs/FONCTIONNALITES.md).

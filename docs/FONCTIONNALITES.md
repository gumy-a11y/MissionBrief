# MissionBrief — Documentation fonctionnelle

Journal des fonctionnalités par version. Mis à jour à chaque évolution.

| Version | Date | Statut | Contenu principal |
|---|---|---|---|
| V0 | 08/12/2026 | Prototype (aperçu Claude) | Parcours CDG complet sur carte fictive, pour itérer |
| V1 | 08/12/2026 | Remplacée par la V2 | Comptes, SMEPP CDG, carte IGN, placement guidé, fiche mission |
| V2 | 10/12/2026 | En ligne | Sessions mission partagées par code (CDU-CDS-CDG), nouvelle navigation, nouveau design |
| V2.1 | 10/12/2026 | **En ligne** | Changement de rôle dans une session ouverte |
| V3 | — | En préparation | Considérations métier, échelon CDS : OPO CDS, temps de la manœuvre, carte du CDS |
| V4 | — | À venir | OPO CDU ; partage d'un baptême terrain, export PDF (à étudier) |

---

## Principes généraux

- **Utilisateurs** : chef de groupe (CDG), chef de section (CDS), commandant d'unité (CDU), réunis en **unité constituée** dans une session.
- **Support** : smartphone sur le terrain (porté en ventral sur le SMB), utilisable aussi sur ordinateur.
- **Interface** : pas de bandeau au nom de l'application, pas de référence à l'identité de l'utilisateur à l'écran (seule la place dans la session est affichée, ex. « Groupe 12 »).
- **Affichage** : mode jour (sable, kaki, coyote, terre de France) et mode nuit (noir, rouge, ambre, gris). En nuit, les symboles amis passent en ambre et l'ennemi en rouge.
- **Design** (depuis la V2) : inspiré des sites Harmattan AI et Alta Ares — barre supérieure noire, titres en capitales condensées, données (codes, heures, coordonnées) en chasse fixe, filets fins, angles nets.
- **Cartographie** : fond IGN Géoplateforme (Plan IGN, photographies aériennes), recherche de lieux IGN ; repli sur une carte d'exercice fictive si l'IGN est inaccessible.
- **Symbologie** : OTAN APP-6 (bibliothèque milsymbol).
- **Données** : usage avec des ordres **fictifs** uniquement tant que la chaîne SSI n'a pas validé l'emploi.

---

## V2.1 — Changer de rôle (10/12/2026)

- Nouvelle entrée **« Changer de rôle »** dans le menu ☰ et dans les réglages ⚙.
- Ouvre l'écran de choix du rôle pour la session en cours, avec la place actuelle rappelée ; « Annuler, revenir à la session » ramène sans rien changer.
- La place quittée devient libre pour un autre chef. Les missions déjà rédigées restent attachées à l'ancienne place (elles réapparaissent si l'on reprend cette place).
- Origine : un rôle choisi par erreur ne pouvait pas être corrigé simplement.

---

## V2 — Sessions mission partagées (10/12/2026)

### Parcours d'accès
1. **Connexion** (identifiant + mot de passe, ou création de compte libre). On reste connecté d'une visite à l'autre.
2. **Code mission** : entrer un code existant, **ou** créer un nouveau code (généré par l'application, format `ABC-123`, à transmettre aux chefs de l'unité). La liste « Mes sessions en cours » permet de revenir directement à une session.
3. **Choix du rôle** : CDU, CDS ou CDG.
   - CDS : numéro de section obligatoire (10, 20, 30 ou 40).
   - CDG : section puis numéro de groupe obligatoire (11 à 14 pour la section 10, 21 à 24 pour la section 20, etc.).
   - Une place (CDU, Section 10, Groupe 12…) ne peut être occupée que par un seul compte ; les places prises sont grisées. Un seul CDU par session.
4. **Page mission.**

Au retour dans l'application, l'utilisateur retrouve directement sa dernière session et sa mission en cours.

### Session
- Une session = une manœuvre ; elle **expire 30 jours** après sa création.
- On peut y **enchaîner plusieurs missions** : un CDG crée une nouvelle mission au sein de la session ouverte (Mission 1, Mission 2…).
- **Changer de session** : depuis le menu ☰ ou les réglages ⚙. On revient à une session avec son code.
- L'assignation de mission par un supérieur est **supprimée** (l'unité travaille en session).

### Navigation
- **Onglets** (en haut) : « Carte », « Note », « Ma mission ».
- **⚙ Réglages** (en haut à droite) : jour / nuit, taille du texte, changer de rôle (V2.1), changer de session, se déconnecter.
- **☰ Menu** (en haut à gauche) :
  - en-tête : code de la session (copiable), place, date d'expiration ;
  - **Les ordres** : sous-menu des ordres que l'on est autorisé à consulter, regroupés par place ;
  - **Backlog** : missions de la session que l'on peut consulter (les siennes, brouillons compris, et celles des autres selon les règles ci-dessous) ;
  - **Nouvelle mission** (CDG) ;
  - **Changer de rôle** (V2.1) ;
  - **Changer de session**.
- **Bandeau d'état** sous les onglets : code de session, place, n° de mission, état de l'enregistrement, heure.

### Règles de consultation

| Rôle | Peut consulter (ordres enregistrés) |
|---|---|
| CDU | Tous les ordres de la session |
| CDS | Les ordres des groupes de sa section, et ceux des autres CDS de la compagnie |
| CDG | Les ordres des autres groupes de sa section |

Chacun voit toujours ses propres missions, brouillons compris. Un brouillon n'est visible que de son auteur. Ces règles sont appliquées par la base de données (RLS), pas seulement par l'écran.

### Rédaction (CDG)
- **Ma mission** : cadre d'ordre SMEPP rubrique par rubrique (S · M · E · P · P · ✓), barre de progression cliquable, relecture finale avec « Ouvrir la carte » et « Enregistrer la mission ». Une fois enregistrée : **mémo** (carte de la manœuvre + points clés), boutons « Copier » (résumé texte) et « Modifier l'ordre ».
- **Carte** : identique à la V1 (zone, placement guidé selon le verbe de mission, fuseaux des unités amies, outils libres), avec « Enregistrer la mission » en bas.
- **Note** : notes horodatées de la mission en cours.
- **Brouillon associé au compte** : chaque saisie est enregistrée automatiquement sur le serveur (environ 1 seconde après la dernière modification) ; l'état est affiché dans le bandeau (« Brouillon · 10:43 », « Enregistrée · 10:45 », ou « Non enregistré · réessayer »).
- **Enregistrer la mission** rend l'ordre visible des chefs autorisés. Les modifications ultérieures d'un ordre enregistré sont visibles immédiatement.
- Bouton « Remplir avec l'exemple fictif » (écran Situation) pour les démonstrations.

### CDS et CDU en V2
Les cadres d'ordre OPO CDS et OPO CDU arrivent en V3. En V2, les onglets « Ma mission », « Carte » et « Note » du CDS et du CDU l'indiquent et renvoient vers **☰ › Les ordres** pour consulter les ordres de leurs subordonnés.

### Ordre consulté (lecture seule)
Place et n° de mission, verbe et libellé, date d'enregistrement, carte de la manœuvre, mémo (comptes rendus attendus, liaisons, zone, ennemi, articulation, conduite à tenir, places, environnement, éléments sur la carte). Les notes de l'auteur ne sont pas affichées.

### Données (Supabase)
- `profiles` : identifiant, préférences d'affichage.
- `sessions` : code, date de création, date d'expiration (+30 jours).
- `members` : place de chaque compte dans chaque session (rôle, section, groupe).
- `missions` : session, auteur, place, n° de mission, cadre d'ordre, statut (brouillon / enregistrée), champs de l'ordre, éléments de carte, zone, notes.
- Script : `supabase/migrations/0002_v2_sessions.sql` (efface les comptes et missions V1).

---

## V1 — en ligne (08/12/2026) — remplacée par la V2

- Comptes par identifiant et mot de passe, **rôle fixé à la création du compte**.
- Questionnaire SMEPP (CDG), carte IGN, placement guidé, outils libres, fuseaux amis.
- Fiche mission avec onglets Mémo / Notes, missions personnelles (chacun ne voyait que les siennes).
- Comptes et missions V1 effacés lors du passage en V2 (décision du 10/12/2026).

## V0 — prototype (08/12/2026)

Prototype interactif publié dans Claude : mêmes écrans que la V1, comptes de démonstration, carte d'exercice fictive. Évolutions : placement guidé, fiche mission (Mémo / Notes), fuseaux amis ; brique IA testée puis abandonnée.

---

## Versions ultérieures

| # | Fonctionnalité | Version | Statut |
|---|---|---|---|
| 1 | Cadre d'ordre **OPO CDS**, avec les temps de la manœuvre (trame et missions de la section reçues le 11/12) | V3 | En préparation |
| 1 ter | Cadre d'ordre **OPO CDU** | V4 | À faire (reporté de la V3 le 11/12) |
| 1 quater | **Carte du CDS** : ses groupes, les autres sections, ENI initial et, le cas échéant, secondaire ; graphismes tactiques OTAN adaptés à sa mission et à celles de ses groupes | V3 | En préparation |
| 1 bis | **Exemple fictif pour chaque cadre d'ordre** (bouton « Remplir avec l'exemple fictif »), sur le modèle du SMEPP : un exemple OPO CDS (V3) puis OPO CDU (V4), cohérents entre eux et avec l'exemple CDG (même terrain, même ennemi) | V3 / V4 | À faire |
| 2 | **Temps 1** : les CDG consultent le Temps 1 (et la carte) de leur CDS (V3) ; le CDS consulte le Temps 1 du CDU (V4) | V3 / V4 | À faire |
| 3 | **Suppression de la carte du CDG** (échelon non pertinent) au profit de la carte du Temps 1 du CDS | V3 | À faire |
| 4 | Modification d'un symbole déjà posé sur la carte (déplacer, éditer) | V3 | À faire |
| 5 | Photos dans les notes | V3 | À faire |
| 6 | Partage d'un **baptême terrain** (étude de cohérence) | V4 | À étudier |
| 7 | **Export PDF** de la mission | V4 | À étudier |
| 8 | Fonctionnement hors réseau | — | Reporté |
| 9 | Nom de domaine propre « MissionBrief » (adresse actuelle fournie par Vercel) | — | À faire (achat du domaine) |
| — | Assignation de mission par un supérieur | — | **Supprimé** (remplacé par les sessions, V2) |
| — | Proposition automatique de la manœuvre par IA | — | Abandonné (V0) |

Réalisé en V2 : sessions partagées par code, Backlog limité aux missions consultables de la session, enchaînement des missions, nouvelle navigation (onglets Carte / Note / Ma mission, menu ☰, réglages ⚙).

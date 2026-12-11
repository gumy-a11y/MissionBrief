# MissionBrief — Documentation fonctionnelle

Journal des fonctionnalités par version. Mis à jour à chaque évolution.

| Version | Date | Statut | Contenu principal |
|---|---|---|---|
| V0 | 08/12/2026 | Prototype (aperçu Claude) | Parcours CDG complet sur carte fictive, pour itérer |
| V1 | 08/12/2026 | Remplacée par la V2 | Comptes, SMEPP CDG, carte IGN, placement guidé, fiche mission |
| V2 | 10/12/2026 | En ligne | Sessions mission partagées par code (CDU-CDS-CDG), nouvelle navigation, nouveau design |
| V2.1 | 10/12/2026 | En ligne | Changement de rôle dans une session ouverte |
| V3 | 11/12/2026 | **En ligne** | Échelon CDS : OPO CDS, carte de la section (temps 1), extrait « Temps 1 » pour les CDG ; suppression de la carte du CDG |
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

## V3 — Échelon chef de section (11/12/2026)

### OPO du chef de section
Le CDS rédige désormais son ordre dans l'onglet « Ma mission » (le CDG garde le SMEPP). Un écran par bloc, barre de progression défilante : SP · 1A · 1B · 1D · 2 · 3A · 3B · 3C · 3D · 3D+ · 4 · 5 · 6 · ✓.

| Écran | Contenu |
|---|---|
| SP | Situation particulière, éventuellement, articulation |
| 1A | ENI : face à la compagnie, face à la section, ENI immédiat, ENI ultérieur, « face à notre action, cherchant à », H1, H2, ENI futur ; menaces particulières (3D, NBC/ART/GE, autres) |
| 1B | Mission du SGTIA ; **autres sections** (un bloc par section de la compagnie : mission, position en début et en fin d'action) ; renforcements |
| 1D | Évaluation de la situation par le CDU ; environnement (population, météo, supériorité aérienne, arme chimique, mines, ressortissants, médias) |
| 2 | En vue de ; **mission de la section** (liste avec recherche) ; mission citée intégralement |
| 3A | Idée de manœuvre : je veux (effet majeur), pour cela, temps préliminaire, 1er, 2e et 3e temps, en mesure de |
| 3B | Missions des subordonnés pour le temps 1 : SOA, puis **un bloc par groupe de la section** (mission du groupe, format ZMSPCP, MOICP ou non engagé, un champ par lettre), groupe en renforcement |
| 3C | Missions aux appuis : génie, AC Milan, mortier, élément sanitaire, autres |
| 3D | Coordination : baptême terrain, lignes de coordination, limites, mots codés, génie, gestion du feu (LATTA) |
| 3D+ | NBC, alerte-identification, repli, conduites à tenir diverses, horaires |
| 4 | Logistique : consommation, ravitaillement, MEC, EVASAN, positions du TC1 |
| 5 | Commandement et liaisons : place des chefs, ordre de remplacement, radio (régime, réseaux, fréquences), indicatifs |
| 6 | Observations et croquis |
| ✓ | Relecture : ordre mis en forme, nombre de champs non renseignés par rubrique, « Ouvrir la carte », « Enregistrer la mission » |

- **Listes fermées sur boutons** : population, arme chimique, mines, LATTA, niveau NBC, repli, régime radio.
- **Formats de mission des groupes** : ZMSPCP (mission statique) = Zone, Mission, Secteur, Point particulier, Conduite à tenir, Place du chef ; MOICP (mission dynamique) = Mission, Objectif, Itinéraire, Conduite à tenir, Place du chef.
- **Missions de la section** (12, en trois familles) : Éclairer, Reconnaître, Surveiller, Couvrir, Guider ; S'emparer de, Fixer, Détruire ; Tenir, Interdire, Appuyer, Rompre le contact. La recherche reconnaît aussi les synonymes (flanc-garder, neutraliser, défendre, soutenir).
- **Exemple fictif** OPO CDS (section 10), cohérent avec l'exemple CDG (même terrain, même ennemi ; le groupe 11 surveille depuis la Cote 182).
- **Mémo** (ordre enregistré) : carte, effet majeur, temps 1, missions des groupes, coordination, liaisons, EVASAN, repli, horaires ; « Ordre complet » dépliable ; « Copier » (résumé texte).
- **Subsidiarité** : l'ordre du CDS ne pré-remplit pas celui du CDG.

### Carte de la section (temps 1)
Une seule carte, celle du temps 1. Placement guidé dans l'ordre : ENI immédiat, ENI ultérieur, H1 (flèche rouge pointillée), position de la section puis les points de sa mission, chaque groupe (position puis points de sa mission), autres sections (début et fin d'action, reliés par une flèche), lignes de coordination (Lima, plusieurs possibles), point EVASAN, renforts (plusieurs, nommés), place du CDS.

Graphismes de mission OTAN (lettres APP-6) : s'emparer de (flèche courbe, S), fixer (flèche à zigzag, F), détruire (croix, D), tenir (arc autour du point, R), interdire (barre en T, B), appuyer (base et deux flèches, SBF), couvrir (deux flèches vers la menace, C) ; secteurs pour surveiller et défendre ; axes pour éclairer, reconnaître, guider, soutenir et rompre le contact. ENI sans indication d'échelon ; chef de section en symbole de PC.

Outils libres adaptés : groupe, section, chef de section, équipe / renfort, ENI, objectif, secteur, axe, limite, Lima, fuseau, point.

### Chef de groupe
- **Plus de carte tactique à réaliser.** Les cartes CDG existantes ont été supprimées.
- L'onglet « Carte » affiche la **carte du temps 1 de son CDS** avec l'extrait de l'OPO.
- **Extrait « Temps 1 »** visible par les CDG de la section : parties 1 (situation) et 2 (mission – but), effet majeur, 1er temps, carte de la section. Le reste de l'OPO (2e et 3e temps, missions des groupes, coordination, logistique…) n'est pas transmis : la base ne renvoie que ces champs.
- Accès : onglet « Carte », menu ☰ › Les ordres (« Section 10 · Temps 1 »), Backlog.

### Règles de consultation (V3)

| Rôle | Peut consulter |
|---|---|
| CDU | Tous les ordres enregistrés de la session (OPO complets et SMEPP) |
| CDS | Les SMEPP des groupes de sa section ; les OPO des autres CDS |
| CDG | Le Temps 1 de son CDS (extrait) ; les SMEPP des autres groupes de sa section |

### CDU
Toujours en consultation seule ; son cadre d'ordre arrive en V4 (création d'ordre refusée par la base en attendant).

### Données
Script `supabase/migrations/0003_v3_cds.sql` : suppression des cartes CDG, cadre d'ordre attribué selon le rôle (SMEPP / OPO_CDS), fonction d'extrait « Temps 1 ».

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
| 1 | Cadre d'ordre **OPO CDS**, avec les temps de la manœuvre | V3 | **Réalisé** (11/12) |
| 1 ter | Cadre d'ordre **OPO CDU** | V4 | À faire (reporté de la V3 le 11/12) |
| 1 quater | **Carte du CDS** (temps 1) avec graphismes de mission OTAN | V3 | **Réalisé** (11/12) |
| 1 quinquies | Formats de mission **ZMSOCC, ESMOF, CALI** (groupes Eryx, AC Milan) | — | À faire plus tard |
| 1 sexies | Libellés des graphismes de mission en français plutôt qu'en lettres APP-6 (S, F, D, R, B, SBF, C), si souhaité | — | À décider |
| 1 bis | **Exemple fictif pour chaque cadre d'ordre** : OPO CDS réalisé en V3 ; OPO CDU en V4 | V3 / V4 | Partiel |
| 2 | **Temps 1** : les CDG consultent le Temps 1 (et la carte) de leur CDS — réalisé en V3 ; le CDS consulte le Temps 1 du CDU — V4 | V3 / V4 | Partiel |
| 3 | **Suppression de la carte du CDG** au profit de la carte du Temps 1 du CDS | V3 | **Réalisé** (11/12) |
| 4 | Modification d'un symbole déjà posé sur la carte (déplacer, éditer) | V3 | À faire (non traité dans cette livraison) |
| 5 | Photos dans les notes | V3 | À faire (non traité dans cette livraison) |
| 6 | Partage d'un **baptême terrain** (étude de cohérence) | V4 | À étudier |
| 7 | **Export PDF** de la mission | V4 | À étudier |
| 8 | Fonctionnement hors réseau | — | Reporté |
| 9 | Nom de domaine propre « MissionBrief » (adresse actuelle fournie par Vercel) | — | À faire (achat du domaine) |
| — | Assignation de mission par un supérieur | — | **Supprimé** (remplacé par les sessions, V2) |
| — | Proposition automatique de la manœuvre par IA | — | Abandonné (V0) |

Réalisé en V2 : sessions partagées par code, Backlog limité aux missions consultables de la session, enchaînement des missions, nouvelle navigation (onglets Carte / Note / Ma mission, menu ☰, réglages ⚙).

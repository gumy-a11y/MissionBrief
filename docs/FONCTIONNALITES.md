# MissionBrief — Documentation fonctionnelle

Journal des fonctionnalités par version. Mis à jour à chaque évolution.

| Version | Date | Statut | Contenu principal |
|---|---|---|---|
| V0 | 08/12/2026 | Prototype (aperçu Claude) | Parcours CDG complet sur carte fictive, pour itérer |
| V1 | 08/12/2026 | En ligne (Vercel + Supabase) | V0 + comptes réels, missions enregistrées, fond IGN |
| V2 | — | **Spécification en cours** | Sessions mission partagées par code (CDU-CDS-CDG) |

---

## Principes généraux

- **Utilisateurs** : chef de groupe (CDG), chef de section (CDS), commandant d'unité (CDU).
- **Support** : smartphone sur le terrain (porté en ventral sur le SMB), utilisable aussi sur ordinateur.
- **Interface** : pas de bandeau au nom de l'application, pas de référence à l'utilisateur à l'écran. Onglets en haut : « Ordres du chef », « Carte », « Backlog », « Réglages », et bouton ⚙ (paramètres).
- **Affichage** : mode jour (coyote, kaki, terre de France) et mode nuit (noir, rouge, ambre, gris). En nuit, les symboles amis passent en ambre et l'ennemi en rouge.
- **Cartographie** : fond IGN Géoplateforme (Plan IGN, photographies aériennes), recherche de lieux IGN. Repli sur une carte d'exercice fictive si l'IGN est inaccessible.
- **Symbologie** : OTAN APP-6 (bibliothèque milsymbol).
- **Données** : usage avec des ordres **fictifs** uniquement tant que la chaîne SSI n'a pas validé l'emploi.

---

## V1 — en ligne (08/12/2026)

### Accès
- Écran d'accueil à deux onglets : **Connexion** et **Créer un compte**.
- Identifiant (pas une adresse mail : 3 à 30 caractères, minuscules sans accent, chiffres, point, tiret) et mot de passe (8 caractères min.).
- Création de compte libre pour toute personne disposant du lien ; choix du rôle CDG / CDS / CDU à la création. Le rôle ne peut plus être modifié ensuite par l'utilisateur.
- Choix du mode jour / nuit dès l'écran d'accueil ; préférence enregistrée avec le compte.
- Session conservée à la réouverture de l'application ; déconnexion par ⚙.
- Comptes CDS et CDU : message « cadre d'ordre OPO prévu en version ultérieure ».

### Questionnaire « Nouvelle mission » (CDG — SMEPP)
Une rubrique par écran, un champ par sous-partie, barre de progression S · M · E · P · P · ✓ · Carte · Fiche, boutons Précédent / Suivant. Brouillon conservé sur l'appareil.

| Rubrique | Champs |
|---|---|
| Situation | ENI initial, ENI secondaire, ENI total ; AMI ; Météo ; Population civile |
| Mission | Liste des missions du groupe avec recherche par saisie et définition affichée, puis libellé de la mission |
| Exécution | Articulation ; Missions aux équipes ; Conduite à tenir : comptes rendus, EVASAN, règles d'engagement ; Liaisons |
| Place du groupe | Place du groupe dans le dispositif de la section |
| Place du chef | Chef de groupe ; Adjoint |
| Relecture | Récapitulatif de tous les champs avant la carte |

Missions du groupe : Éclairer, Reconnaître, Surveiller, Appuyer, Couvrir, Défendre, S'emparer de, Soutenir, Rompre le contact.

Bouton « Remplir avec l'exemple fictif » (écran Situation) pour les démonstrations.

### Carte
1. Recherche du lieu et cadrage de la zone de manœuvre, puis **Valider la zone**.
2. **Placement guidé** (démarre automatiquement) : l'application demande les points un par un selon le verbe de mission ; le chef touche la carte et les symboles APP-6 se dessinent au fur et à mesure. Points facultatifs avec « Passer » ; itinéraires et axes par points successifs puis « Terminer la ligne ».
   - Commun à toutes les missions : position ENI, position du groupe, fuseaux des unités amies (facultatif, plusieurs possibles), place du chef, de l'adjoint, point EVASAN.
   - Spécifique : itinéraire et point à atteindre (Éclairer), itinéraire et point à reconnaître (Reconnaître), zone surveillée avec secteurs du groupe et des équipes (Surveiller), objectif battu par le feu et élément appuyé (Appuyer), direction dangereuse et unité couverte (Couvrir), direction d'attaque et axe d'effort ENI (Défendre), base de départ, axe d'assaut, objectif et position d'appui (S'emparer de), unité soutenue et itinéraire (Soutenir), itinéraire de repli et point de regroupement (Rompre le contact).
3. **Outils libres** : ajout unitaire d'équipe, groupe, chef, adjoint, ENI, objectif, secteur, axe, limite, fuseau ami, point.
4. Liste des éléments placés sous la carte, suppression unitaire.
5. **Enregistrer la mission** → fiche mission.

Éléments représentés : unités amies et ENI (échelons équipe, groupe, section), chef de groupe (symbole PC), adjoint, secteurs de surveillance ou de tir, axes amis et ENI, objectifs, limites, fuseaux des unités amies, points (EVASAN, regroupement…).

### Fiche mission
- En tête : verbe de mission et libellé, puis la carte de la manœuvre (centrée sur les éléments, zone en pointillés).
- Onglet **Mémo** : comptes rendus attendus, liaisons, zone (centre, dimensions, lieux), ennemi, articulation et missions aux équipes, conduite à tenir, places du groupe et du chef, environnement, nombre d'éléments par type.
- Onglet **Notes** : notes horodatées (la plus récente en haut), suppression unitaire.
- Boutons : Modifier la carte, Revoir l'ordre, Copier le résumé, Nouvelle mission.
- Enregistrement en ligne avec message d'état et bouton « Réessayer » en cas d'échec.

### Données (Supabase)
- `profiles` : identifiant, rôle, préférences d'affichage.
- `missions` : cadre d'ordre, verbe, champs de l'ordre, éléments de carte, zone, notes.
- Chaque utilisateur ne voit que ses propres missions (règles RLS).

---

## V0 — prototype (08/12/2026)

Prototype interactif publié dans Claude pour itérer avant le développement : mêmes écrans que la V1, avec comptes de démonstration et données sur l'appareil, carte d'exercice fictive (le fond IGN n'est pas accessible dans l'aperçu Claude).

Évolutions pendant la V0 :
- Placement manuel par outils, puis **placement guidé** selon le verbe de mission.
- Écran « Mission enregistrée » devenu fiche mission avec onglets Mémo / Notes ; suppression du grand titre et des références à l'utilisateur.
- Fuseaux des unités amies.
- Brique IA (proposition automatique de la manœuvre) testée puis **abandonnée** à la demande : placement guidé seul.

---

## Versions ultérieures

Fonctionnalités annoncées pendant les échanges, non encore réalisées.

| # | Fonctionnalité | Origine | Statut |
|---|---|---|---|
| 1 | **Sessions mission partagées par code** : unité constituée CDU-CDS-CDG dans une même session, visibilité croisée des ordres (détail ci-dessous) | 10/12 | Spécification en cours (V2) |
| 2 | Assignation d'une mission par un supérieur à un subordonné | Cahier des charges initial | À faire |
| 3 | Backlog des missions (onglet « Backlog ») | Cahier des charges initial | À faire |
| 4 | Cadres d'ordre **OPO CDS** et **OPO CDU** | Cahier des charges initial (V1 limitée au CDG) | À faire |
| 5 | Modification de la visualisation de la manœuvre par le chef | Cahier des charges initial | Partiel : suppression et ajout d'éléments, relance du placement guidé. Reste : déplacer ou éditer un symbole existant |
| 6 | Contenu des onglets « Ordres du chef », « Carte », « Backlog », « Réglages » (vides depuis la V0) | V0 | À faire |
| 7 | Photos dans les notes | 08/12 | À faire |
| 8 | Fonctionnement hors réseau | 08/12 (« pas pour le moment ») | Reporté |
| 9 | Nom de domaine propre « MissionBrief » (adresse actuelle fournie par Vercel) | 08/12 | À faire (achat du domaine nécessaire) |
| — | Proposition automatique de la manœuvre par IA | 08/12 | Abandonné |

### V2 — Sessions mission partagées (spécification en cours)

**Principe** : chaque mission devient une session distincte, identifiée par un **code mission** et partagée par une unité constituée (CDU, CDS, CDG). Le code remplace l'identifiant et le mot de passe comme mode d'accès.

**Parcours d'accès**
- Entrer un code mission → choisir son rôle (CDU / CDS / CDG) → page mission.
- Créer un nouveau code → entrer le code mission → choisir son rôle → page mission.

**Règles de visibilité**

| Rôle | Peut consulter |
|---|---|
| CDU | Les ordres des CDS |
| CDS | Les ordres des CDG ; le Temps 1 du CDU |
| CDG | Le Temps 1 du CDS ; les ordres des autres CDG |

Points à préciser avant développement : voir la section suivante (questions ouvertes).

### Questions ouvertes (V2)
1. Définition du « Temps 1 » du CDU et du CDS.
2. Identification de chaque participant dans une session (plusieurs CDG et CDS).
3. Périmètre de visibilité : toute la session ou sa seule chaîne hiérarchique.
4. Protection du code mission et durée de vie d'une session.
5. Devenir des comptes et missions V1.
6. Ordres CDS et CDU, qui supposent les cadres OPO (fonctionnalité n° 4).

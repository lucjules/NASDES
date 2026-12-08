# Plan d'évolution détaillé (v3) : OVALIA

> **Statut** : plan, aucune ligne de code modifiée. Documents 01 à 08 écrits le 8 décembre 2026 à partir de la documentation ; **document 09 écrit après lecture du code** (il corrige les points où la documentation et le code divergeaient). Version courte : [`../PLAN_EVOLUTION.md`](../PLAN_EVOLUTION.md).
>
> **Voix du document** : « **Je veux** » = ce que je décide d'obtenir. Le propriétaire n'a rien à fournir ni à décider, sauf les points marqués **[À TOI]**.

## Les fichiers

| Fichier | Contenu |
|---|---|
| [`01-navigation.md`](01-navigation.md) | Accueil, porte Histoire, Saison personnalisée, écrans, sauvegarde, migration |
| [`02-histoire.md`](02-histoire.md) | Le mode Histoire en entier : personnages, saisons, scènes écrites, embranchement, voies, systèmes, trophées |
| [`03-realisme.md`](03-realisme.md) | Physique, pneus, aéro, réglages, IA, règles par série, météo, vérification |
| [`04-graphismes.md`](04-graphismes.md) | Moteur de rendu, matières, lumière, météo visuelle, atelier de fabrication, niveaux graphiques, contrôle qualité |
| [`05-voitures.md`](05-voitures.md) | Les 21 catégories, une par une : ce que je veux voir, entendre et ressentir |
| [`06-circuits.md`](06-circuits.md) | Les décors, puis tous les circuits un par un |
| [`07-interface-son-camera.md`](07-interface-son-camera.md) | HUD, menus, habillage télé, caméras, replay, mode photo, son, musique |
| [`08-feuille-de-route.md`](08-feuille-de-route.md) | Les 17 lots dans l'ordre, tâches, critères de réussite, risques |
| [`09-carte-du-code.md`](09-carte-du-code.md) | **Où se fait chaque chose dans le code** (fichiers, fonctions, lignes) et **la méthode** pour chaque élément du plan ; réponses aux **[À CONFIRMER]** ; pièges connus ; fichiers touchés par lot |

## Étiquettes utilisées

| Étiquette | Sens |
|---|---|
| **[DOC]** | Fait attesté par la documentation du projet |
| **[À CONFIRMER]** | Dépend du code : à vérifier au lot 0. **La plupart ont déjà reçu une réponse** par lecture du code : voir `09-carte-du-code.md` §1.2 |
| **[À SOURCER]** | Valeur réelle (automobile) à recouper avec une source publique avant de l'inscrire dans une fiche |
| **[À TOI]** | Seule décision ou validation qui te revient |

## Ce que j'ai découvert sur l'environnement

| Constat | Conséquence |
|---|---|
| Poly Haven, ambientCG et jsDelivr **ne répondent pas** depuis cet environnement (réseau restreint). | Je ne peux pas télécharger de textures scannées ni de ciels HDR libres de droits **pour l'instant**. Voir D2. |
| PyPI et npm **répondent**. | Je peux installer des outils de fabrication (compression de maillages, simplification, optimisation de textures). |
| Python 3.13, Node 22, ffmpeg, ImageMagick sont installés. **Blender non.** | Je fabrique les assets avec mes propres scripts (voir `04-graphismes.md`). Un Blender en module Python (`bpy`) s'installe peut-être par PyPI : **[À CONFIRMER]**, ses versions dépendent de celle de Python. |
| `vendor/` ne contient que `three.min.js` (Three.js seul). | Les chargeurs de modèles et les passes de post-traitement supplémentaires seront ajoutés au même format (script classique), comme l'a fait le projet pour Three r187. |
| `tools/` ne contient que `sw-version.js`. | Il n'y a pas d'outillage d'assets : c'est un chantier du lot 0. |
| `graphify` n'est pas installé ici. | Le graphe de connaissances ne peut pas être mis à jour depuis cette session. À installer au lot 0 si possible. |

## Décisions

| # | Décision | Qui | Modifiable |
|---|---|---|---|
| D1 | **Histoire** a sa propre porte. **Carrières** devient **Saison personnalisée**, un bouton dans Histoire. Elle ne compte pas dans l'histoire mais reste une vraie carrière. | Toi | Non |
| D2 | **Graphismes : bien meilleur partout** (circuits, voitures, décors, personnages, interface). **Je me débrouille, tu ne fournis rien.** Méthode : je fabrique moi-même les assets avec des scripts (textures de matière, carrosseries, décors), je les compresse et je les range dans le jeu. Aucun asset d'un tiers n'est obligatoire. **Option boost** : si tu autorises le réseau de cet environnement à joindre des sites de textures libres de droits (Poly Haven, ambientCG), j'ajoute des textures scannées pour l'asphalte, l'herbe, le béton et les ciels. C'est un seul clic d'approbation, **[À TOI]**, et ce n'est pas bloquant. | Toi + moi | Oui |
| D3 | Karting en **3 saisons** avant l'embranchement. | Moi | Oui |
| D4 | La question de l'embranchement est **précédée d'une mise en situation jouable**. Version indirecte et version directe écrites toutes les deux (voir `02-histoire.md`). | Toi + moi | **[À TOI]** : le texte final |
| D5 | **Pas de game over** dans l'histoire : un objectif manqué donne une saison de rebond. | Moi | Oui |
| D6 | **Réaliste** par défaut dans l'histoire ; les aides restent disponibles. | Moi | Oui |
| D7 | **Endurance** n'est pas une troisième porte : c'est une **bifurcation de la voie Vitesse** (après la monoplace d'accès : monoplace électrique ou GT). Elle est construite en dernier. | Moi | Oui |
| D8 | Tous les noms de personnes, d'équipes, de lieux et de marques sont **inventés**. | Moi | Oui |
| D9 | Une saison personnalisée partage avec l'histoire : réglages, livrée, trophées, catégories débloquées. Pas l'argent, la réputation, les licences, la progression. | Moi | Oui |
| D10 | Les textes de l'histoire sont écrits **sans accord de genre** (« tu », tournures neutres) : le pilote n'a pas de genre imposé. | Moi | Oui |
| D11 | **Chaque lot se termine par des captures avant / après et un rapport chiffré** dans `docs/`, comme les audits. | Moi | Non |
| D12 | **L'ordre des lots** : navigation → réalisme de base → **moteur graphique pour tout** → karting complet → le reste. Le moteur graphique passe **avant** l'histoire pour que tout ce qui est construit ensuite naisse déjà dans le nouveau look. | Moi | Oui |
| D13 | Le poids du jeu est **plafonné** (voir `04-graphismes.md` §9) et les contenus lourds sont chargés **à la demande** puis gardés pour le hors-ligne. | Moi | Oui |
| D14 | Aucune marque ni voiture réelle n'est copiée. Les voitures sont **inspirées de classes réelles**, avec des noms et des carrosseries inventés (comme les circuits actuels). | Moi | Non |

## Définition de « terminé » pour un lot

1. Les critères de réussite du lot (dans `08-feuille-de-route.md`) sont tenus et mesurés.
2. Les 201 courses du banc de l'audit 6 se rejouent sans erreur (voitures à l'arrivée, 0 NaN, 0 exception).
3. Français et anglais complets (le test de couverture passe).
4. Sauvegardes : celles d'avant s'ouvrent, celles d'après se rechargent, les sauvegardes hostiles du premier audit ne cassent rien.
5. Hors ligne : la liste du service worker est complète (`node tools/sw-version.js`).
6. Captures avant / après dans `docs/`, avec la grille de qualité visuelle remplie.
7. Rapport du lot dans `docs/` et fichier README du jeu mis à jour.
8. Commit et push sur la branche de développement.

## Ce que personne ne peut remplacer

Le jeu **n'a jamais été joué par un humain** [DOC : `ANALYSE_JOUEUR.md`]. Mes mesures utilisent des pilotes simulés et un rendu logiciel sans carte graphique. Tout ce que je décide ici sur la sensation de conduite, les fps réels et le rendu sur téléphone sera **à confirmer à la main** par toi, quelques minutes à la fin de certains lots. Les lots concernés sont signalés **[À TOI]**.

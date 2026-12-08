# 08 · Feuille de route : 17 lots

> Un **lot** = une unité de travail qui se termine par un rapport (chiffres, captures avant / après) et un commit sur la branche de développement. Un lot peut prendre plusieurs séances. Les tailles sont relatives : **S** petit · **M** moyen · **L** gros · **XL** très gros. Aucune estimation en jours.
>
> Ordre voulu : **navigation → réalisme de base → moteur graphique pour tout → karting complet → IA → voies → reste**. Le moteur graphique passe avant l'histoire (D12) pour que tout ce qui est construit ensuite naisse dans le nouveau rendu.

## Vue d'ensemble

| Lot | Titre | Taille | Dépend de |
|---|---|---|---|
| **L0** | État des lieux du code et outillage | M | — |
| **L1** | Navigation : porte Histoire et Saison personnalisée | M | L0 |
| **L2** | Fondations du réalisme : fiches, graine, préréglage | L | L0 |
| **L3** | Moteur de rendu v2 (global) | XL | L0 |
| **L4** | Matières, pistes et carte d'état de piste | XL | L3 |
| **L5** | Karting complet : voiture, 7 kartodromes, conduite | XL | L2, L3, L4 |
| **L6** | Histoire : moteur, prologue, acte 1 | XL | L1, L5 |
| **L7** | IA v2 et physique v2 | XL | L2 |
| **L8** | Voie Ovale | XL | L6, L7 |
| **L9** | Voie Vitesse | XL | L6, L7 |
| **L10** | Saison de terre et embranchement | L | L8, L9 |
| **L11** | Voie Endurance | XL | L9 |
| **L12** | Catégories et circuits spéciaux | XL | L3, L4 |
| **L13** | Interface, caméras, replay, mode Photo | L | L3 |
| **L14** | Son et musique | L | L7 |
| **L15** | Épilogue, album, polish de l'histoire | M | L10, L11 |
| **L16** | Audit final (audit 8) | L | tous |

**Parallélisme** : L2, L3 et L1 sont indépendants (fichiers différents). L7 peut avancer pendant L8 et L9 pour les séries déjà prêtes. L12, L13 et L14 s'intercalent n'importe quand après leurs dépendances.

**Jalons visibles pour toi**
- Après **L1** : la nouvelle navigation.
- Après **L3** : tout le jeu a un nouveau rendu (lumière, ombres, ciel, matières).
- Après **L5** : le kart et ses kartodromes sont à leur nouveau niveau de qualité.
- Après **L6** : **acte 1 jouable** de bout en bout (l'histoire s'arrête sur une carte « À suivre » après le gala).
- Après **L10** : l'histoire entière jusqu'au stock-car et au Grand Prix.

## L0 · État des lieux du code et outillage

**Objectif** : lever tous les **[À CONFIRMER]** et préparer l'outillage.

**Tâches**
- [ ] Installer et lancer le **graphe de connaissances** (`graphify`) ; l'utiliser avant de lire les fichiers [règle du projet].
- [ ] Lire : accueil, hub des carrières, histoire actuelle (8 chapitres), sauvegarde, traduction `T()`, boucle de rendu, voitures, circuits (comment un circuit est décrit), physique.
- [ ] **Lister les circuits d'origine** (une vingtaine non nommés dans la doc) et les calendriers actuels de chaque catégorie.
- [ ] **Mesurer la base** : fiches de réalité actuelles (21 catégories), **note de la grille de qualité** du rendu actuel (12 critères × 6 niveaux), triangles / appels / mémoire par niveau.
- [ ] **Vérifier ce qui est un vrai modèle** dans la physique (pneus, pression, aéro, air sale…).
- [ ] **Tester les chargeurs** : ajouter un chargeur de maillages compressés à `vendor/` au format script classique.
- [ ] **Tester `bpy`** par PyPI sous Python 3.13 (si échec, rester sur les scripts maison).
- [ ] **Créer `tools/atelier/`** : squelette de génération de textures et de maillages, avec un exemple.
- [ ] **Créer le banc de captures** (circuits et voitures) et le **banc de réalité**.
- [ ] **Décider de la consolidation** des surcouches de menus et de carrière (85 fonctions remplacées 178 fois [DOC]) avant L1.

**Livrables** : `docs/ETAT_DES_LIEUX.md` ; `tools/atelier/` ; bancs de captures et de réalité ; note de départ.

**Critères** : tous les **[À CONFIRMER]** des 8 documents du plan ont une réponse ; 0 changement de comportement du jeu.

**Risque** : découvrir que l'histoire actuelle et la carrière sont plus entremêlées que prévu → plan B : lot de consolidation avant L1.

## L1 · Navigation

**Objectif** : porte **Histoire**, bouton **Saison personnalisée**, Course rapide à 7 onglets (`01-navigation.md`).

**Tâches**
- [ ] Accueil à 4 portes (Histoire, Course rapide, Éditeur, Réglages : l'Éditeur existe déjà) ; Entrée = « dernière partie jouée ».
- [ ] Hub Histoire avec cartes (vides tant que l'histoire n'existe pas : message « arrive bientôt »).
- [ ] Saison personnalisée : migration des carrières en « Mes saisons », bandeau permanent.
- [ ] Retrait de l'onglet Histoire de Course rapide ; titre par onglet ; indicateur de défilement.
- [ ] Ancienne histoire : placée dans « Anciens chapitres » (**ou** remplacée, selon L0).
- [ ] Textes FR / EN, lecteurs d'écran.
- [ ] Mise à jour du README, de `sw.js` (liste des fichiers), de `tools/sw-version.js`.

**Critères** : toutes les carrières existantes retrouvées ; **433 boutons** cliqués en FR et EN sans erreur [méthode audit 7] ; navigation clavier et manette ; Entrée reprend la bonne partie ; vérification sur téléphone.

**[À TOI]** : jeter un œil au nouvel accueil.

## L2 · Fondations du réalisme

**Objectif** : fiches de réalité, graine unique, préréglage Réaliste (`03-realisme.md` §1, §11).

**Tâches**
- [ ] **Fiches** de réalité des 21 catégories, avec sources écrites.
- [ ] **Banc de réalité** : tableau jeu / cible / écart.
- [ ] **Corriger** tous les écarts de plus de 10 % (monster truck, Legends, Rétro, Stock-car, Camions, Derby, Grand Prix…).
- [ ] **Hasard** : les 79 appels hors graine passent par la graine de course.
- [ ] **Préréglages** Arcade / Réaliste / Simulation.
- [ ] **Coup de pouce** de course rapide rendu explicite et désactivable.

**Critères** : écart ≤ 10 % partout ; **même graine = même course** (20 courses jouées deux fois) ; 201 courses sans erreur.

## L3 · Moteur de rendu v2 (global)

**Objectif** : un **nouveau moteur de rendu qui améliore tout** (circuits, voitures, décors) avant tout nouveau contenu (`04-graphismes.md` §2).

**Tâches**
- [ ] **Chaîne couleur** (linéaire, courbe de tons, fiches d'étalonnage par ambiance).
- [ ] **Ciel procédural**, nuages, étoiles, éclairs ; **lumière d'environnement** rafraîchie.
- [ ] **Ombres en cascade**, ombres de contact, **occlusion précalculée** et **en temps réel** (Hyper+).
- [ ] **Sondes de lumière** (calcul en atelier, lecture au rendu).
- [ ] **Matériaux physiques** pour les voitures existantes (vernis, métal, caoutchouc, verre).
- [ ] **Post-traitement** étendu (bloom, flou radial des roues, auto-exposition, brume de chaleur, accumulation Photo).
- [ ] **Particules** refondues (embruns, poussière, fumée).
- [ ] **Niveaux** : tableau de `04-graphismes.md` §4 appliqué.
- [ ] **Interrupteur « Rendu v2 »** pour comparer en direct avec l'ancien (retiré à L16).

**Livrables** : rapport de lot ; captures avant / après (3 ambiances × 6 niveaux sur 5 circuits) ; note de la grille.

**Critères** : Hyper Max ≥ 2,0 / 3 en moyenne ; **niveau Ultra bas ≤ 70 000 triangles** ; 0 régression sur 201 courses ; budgets de §4 tenus.

**[À TOI]** : jouer 5 minutes sur PC et téléphone pour confirmer les fps réels.

**Risque** : surcouches de rendu [DOC] → le v2 est **un module qui les remplace**, pas une couche de plus ; lecture et nettoyage d'abord.

## L4 · Matières, pistes et carte d'état de piste

**Objectif** : sols, bordures, murs, décor, **état de la piste** (`04-graphismes.md` §2.8, §5.1).

**Tâches**
- [ ] **Bibliothèque de textures** (§5.1) générée par l'atelier : asphalte (3 états), béton, terre, argile, gravier, herbe (2 hauteurs), sable, neige, glace.
- [ ] **Mélange sans répétition** (rotation par zone, motif de grande échelle).
- [ ] **Relief par parallaxe** (Hyper Max).
- [ ] **Carte d'état de piste** : gomme, humidité, gravillons, traces ; liée à la physique (adhérence).
- [ ] **Bordures, lignes, vibreurs** usés ; **murs et grillages** détaillés.
- [ ] **Terrain** : mélange de matières selon la pente et la distance.
- [ ] **Végétation** (6 espèces d'arbres, herbe au vent), **horizon en couches**.

**Critères** : 0 raccord visible sur 3 circuits témoins ; la trajectoire de gomme apparaît en 10 tours ; **grille de qualité** : critères 2, 3, 4, 5 ≥ 2 à Hyper Max ; **tours d'IA** inchangés à ±3 %.

## L5 · Karting complet

**Objectif** : tranche verticale : **kart**, **7 kartodromes**, **conduite** (`05-voitures.md` §3.1, `06-circuits.md` §3.7, `03-realisme.md` §5.1).

**Tâches**
- [ ] **Atelier de carrosserie** : première version, appliquée au **kart** (modèle, 4 niveaux de détail, roues, pilote).
- [ ] **Livrée et dégâts** sur le nouveau maillage (numéro et logos suivent la tôle).
- [ ] **Conduite du kart** : **pas de différentiel**, roue arrière intérieure qui se lève, freins arrière, poids du pilote.
- [ ] **7 kartodromes** habillés (Kart Arena, Tilleuls, Vignes, Plage des Mouettes, Docks, Valmont, Lac Blanc) avec tous les éléments de `06-circuits.md`.
- [ ] **Moteur du kart** (2 temps) dans le son.
- [ ] **Stands et protections** de karting (pneus empilés) au nouveau niveau.

**Critères** : **dimensions du kart à ±3 %** de la fiche ; **grille de qualité** : Hyper Max ≥ 2,5, Haut ≥ 1,8 ; 7 circuits tournés par l'IA sans erreur ; temps de référence à ±3 % ; kart fiche de réalité conforme.

**[À TOI]** : conduire 5 minutes en kart au clavier et au volant si tu en as un. **Ce sera le test de la direction du projet** : si le style ne te plaît pas, on le corrige ici, avant de répéter 21 fois.

## L6 · Histoire : moteur, prologue, acte 1

**Objectif** : le moteur d'histoire et l'acte 1 complet (`02-histoire.md` §5).

**Tâches**
- [ ] **Moteur de chapitres et de scènes** : cartes de dialogue, choix, effets, déclencheurs.
- [ ] **Sauvegarde « histoire »** (3 emplacements, point de reprise, export / import).
- [ ] **Portraits générés**, décors de scènes rendus par le moteur.
- [ ] **Prologue** (tutoriel intégré).
- [ ] **S1, S2, S3** (calendriers, objectifs, scènes, interludes, glace, endurance de kart).
- [ ] **Réputation, relations, offres** (version karting).
- [ ] **Messagerie** de l'histoire.
- [ ] **Écran « À suivre »** après le gala de la S3 (provisoire jusqu'à L10).
- [ ] **Textes FR et EN**, test de couverture.
- [ ] **Pilote simulé d'histoire** (banc).

**Critères** : **une histoire de karting jouée de bout en bout par le pilote simulé** aux 3 difficultés, 0 erreur, 0 impasse ; rechargement à chaque scène ; export / import ; textes tenant sur 6 formats ; **durée de jeu 2 à 3 h** [estimation].

**[À TOI]** : jouer le prologue et la S1 (30 minutes) pour juger le ton et le rythme.

## L7 · IA v2 et physique v2

**Objectif** : **ligne de course**, personnalités, pneus, air sale, gommage (`03-realisme.md` §2–§8).

**Tâches**
- [ ] **Ligne de course** calculée à la construction du circuit (marche aussi pour les circuits de l'éditeur).
- [ ] **Lignes alternatives** (intérieure, extérieure, défensive, mouillée, dégagée).
- [ ] **Comportement** : suivre, attaquer, défendre (un changement de ligne), laisser la largeur, retardataires.
- [ ] **Modèle d'erreur** et **personnalités**.
- [ ] **Drapeau bleu et pénalités** pour les IA.
- [ ] **Pneus** : courbe d'adhérence, sensibilité à la charge, fenêtre de température, falaise d'usure.
- [ ] **Air sale**, aspiration latérale, **gommage** (lié à la carte d'état de piste).
- [ ] **Réglages et ingénieur** (Sam, essais libres utiles).

**Critères** : métriques de `03-realisme.md` §8.5 ; **201 courses** sans erreur ; **talent** : lien niveau / place ≥ 0,5 ; moins de « trains » ; **même graine = même course**.

## L8 · Voie Ovale

**Objectif** : chapitres A1, A2, A4, A5 (`02-histoire.md` §7.1) et tout ce qu'ils exigent.

**Tâches**
- [ ] **Voitures** : Legends, Late models, Camions, Stock-car (atelier de carrosserie).
- [ ] **Circuits** : ovales courts, moyens et grands, roval, Super-ovale (`06-circuits.md`).
- [ ] **Formats** : spotter, retardataires qui rattrapent, phase finale.
- [ ] **Chapitres** A1, A2, A4, A5 avec scènes, équipes, rivaux, objectifs.
- [ ] **Offres** et réputation pour la voie.

**Critères** : une voie jouée de bout en bout par le pilote simulé ; dimensions des 4 voitures ≤ 3 % ; grille de qualité : Hyper Max ≥ 2,5 sur 6 circuits ; fiches de réalité conformes.

**[À TOI]** : 15 minutes de stock-car.

## L9 · Voie Vitesse

**Objectif** : chapitres B1, B2a, B3 (`02-histoire.md` §7.2).

**Tâches**
- [ ] **Monoplace d'accès** (Formule régionale : version bridée du GP).
- [ ] **Voitures** : Formule électrique, Grand Prix.
- [ ] **Circuits** : Vallon, Saut-de-Mouton, Corniche, Port-Azur, Col des Aiguilles, Mont-Belvédère, Mirage, Viaduc, urbains, Lac Gelé.
- [ ] **Formats** : Q1 / Q2 / Q3, 2 gommes, parc fermé, pénalités en secondes, DRS, mode attaque.
- [ ] **Chapitres** B1, B2a, B3.

**Critères** : idem L8 ; **tunnels** (auto-exposition) et **ponts** fonctionnels.

**[À TOI]** : 15 minutes de Grand Prix.

## L10 · Saison de terre et embranchement

**Objectif** : A3 (terre) et **l'embranchement complet** (`02-histoire.md` §6).

**Tâches**
- [ ] **Voitures de terre** : Midgets, Sprint cars, Modifieds, Super-modifieds.
- [ ] **Circuits de terre** : Terre battue, Terre longue, Terre Rouge, Moissons (ornières, poussière).
- [ ] **Format terre** : manches, repêchage, finale.
- [ ] **Deux mini-séances** (Vallon, Vieux béton).
- [ ] **Tendance** (signaux de §6.5).
- [ ] **Gala** : question (version indirecte et directe), confirmation.
- [ ] **Réveil de Téo** (voie opposée) et **retrouvailles**.

**Critères** : l'embranchement testé **dans les deux sens** ; les deux séances jouables dans les deux ordres ; la tendance **ne bloque jamais** une voie ; point de reprise avant le choix.

**[À TOI]** : valider le texte de la question [D4].

## L11 · Voie Endurance

**Objectif** : C1, C2, C3 (`02-histoire.md` §7.3).

**Tâches**
- [ ] **Voitures** : GT, Prototypes, Hypercars.
- [ ] **Circuits** : Boucle Sauvage, Circuit des Peupliers, Forêt des Brumes.
- [ ] **Relais de pilotes**, temps de conduite, multi-classes, **cycle jour-nuit accéléré**.
- [ ] **Chapitres** C1 à C3, finale de 30 minutes.

**Critères** : 30 min de course sans erreur ; relais correct (voiture, carburant, pneus) ; nuit crédible.

## L12 · Catégories et circuits spéciaux

**Objectif** : remise à niveau des catégories qui ne sont pas dans l'histoire principale.

**Tâches**
- [ ] **Voitures** : Rétro, Indy, Tondeuses, Derby, Monster truck, Drift, Rallycross.
- [ ] **Circuits** : rallycross (3), arènes (4), circuits d'origine non nommés.
- [ ] **Passerelle Indy** dans l'histoire.
- [ ] **Coupes d'intersaison Rétro**.

**Critères** : toutes les voitures passent dimensions, livrée, dégâts, qualité ; **les 21 catégories** tournent sans erreur.

## L13 · Interface, caméras, replay, mode Photo

**Objectif** : `07-interface-son-camera.md` §1 à §3.

**Tâches**
- [ ] Charte, icônes, HUD par famille, habillage télé.
- [ ] Menus à fond 3D vivant ; écran de chargement ; podium.
- [ ] Caméras : cockpit avec mouvements de tête, postes fixes par circuit.
- [ ] Replay avec repères et meilleurs moments.
- [ ] **Mode Photo** avec accumulation temporelle.

**Critères** : 433 boutons FR / EN ; lecteurs d'écran ; la voiture filmée est visible ≥ 97 % du temps [DOC : audit 7] ; mode Photo à 4K.

## L14 · Son et musique

**Objectif** : `07-interface-son-camera.md` §4.

**Tâches**
- [ ] **Moteurs par catégorie** (14 signatures) ; **3 à 4 voitures proches** avec moteur et Doppler.
- [ ] **Surfaces, chocs, vent, pluie, foule, stands**.
- [ ] **Réverbération** par zone, occlusion.
- [ ] **Radio** : spotter, stratégie, voix d'histoire, sous-titres.
- [ ] **Thèmes d'histoire** générés.

**Critères** : bilan de volumes par bus ; absence de saturation ; **[À TOI]** écoute rapide au casque.

## L15 · Épilogue, album, polish

**Objectif** : `02-histoire.md` §9, `01-navigation.md` §2.

**Tâches**
- [ ] Épilogue, relève, Hall of Fame d'histoire.
- [ ] **Album** (captures automatiques), **Palmarès**.
- [ ] **Revivre l'embranchement**.
- [ ] **24 trophées** d'histoire.
- [ ] Relecture complète des textes.

**Critères** : trois voies terminées par le pilote simulé ; trophées déclenchables.

## L16 · Audit final (audit 8)

**Objectif** : même niveau d'exigence que les audits 4 à 7.

**Tâches**
- [ ] **Courses** : 201 + de nouvelles (histoire), 0 erreur.
- [ ] **Carrières** : 6 saisons personnalisées, **3 histoires** (une par voie).
- [ ] **Interface** : FR / EN, PC et téléphone, 6 formats, tous les boutons.
- [ ] **Sauvegardes** : héritées, hostiles, export / import.
- [ ] **Hors ligne** : tous les paquets en cache.
- [ ] **Mémoire** : 18 courses enchaînées, pas de fuite.
- [ ] **Qualité visuelle** : grille complète, 21 voitures, 50 circuits.
- [ ] Retrait de l'interrupteur « Rendu v2 ».

**Livrable** : `docs/AUDIT_8.md`.

## Risques transversaux

| Risque | Gravité | Réponse |
|---|---|---|
| **Surcouches** [DOC] | Élevée | L0 mesure ; consolidation ciblée avant L1 ; le nouveau moteur est un module, pas une couche. |
| **Qualité des voitures** | Élevée | L5 en tranche ; 6 à 8 passes par voiture de référence ; direction décidée par **[À TOI]** à L5. |
| **Perte de sauvegardes** | Élevée | Corpus hostile à chaque lot ; copie de secours ; migration réversible. |
| **Poids du jeu** | Moyenne | Paquets à la demande, plafond de 120 Mo, bouton « tout télécharger ». |
| **Fps sur appareils réels** | Élevée | **[À TOI]** après L3, L5, L9 ; Auto ; niveaux bas gardés légers. |
| **Volume d'écriture** | Moyenne | Données par acte, charte, test de couverture, relecture L15. |
| **Équilibrage** de l'IA | Moyenne | Banc de 201 courses avant / après chaque lot. |
| **Dérive de périmètre** | Moyenne | Un lot n'ajoute rien qui ne soit dans le plan ; ajouts nouveaux = nouveau lot. |

## Règles de travail

1. **Un lot à la fois**, sur la branche de développement `claude/nascar-modernization-plan-cyctm0`.
2. **Commits petits**, messages en français, un rapport par lot dans `docs/`.
3. **Aucune PR** sans ta demande.
4. **README du jeu** et **liste de `sw.js`** mis à jour à chaque lot.
5. **Graphe de connaissances** (`graphify update .`) relancé après chaque modification de code [règle du projet].
6. **Capture avant / après** pour toute modification visible.
7. **Je te dis ce qui n'est pas fait** : les rapports ont une section « Ce que je n'ai pas fait, et pourquoi » comme les audits.

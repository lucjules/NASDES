# Lot 8 · Voie Ovale

Ce que tu as demandé : un **mode Histoire** dans son propre onglet, le karting d'abord, puis **un choix entre les ovales
et la vitesse**. Ce lot ouvre la première des deux routes : la **voie Ovale**, jouable de bout en bout, de la Legends du
garage Aubry à la Coupe des Champions de nuit. Il ajoute aussi les règles que ces courses demandent (voiture repêchée,
phase finale, spotter) et remet les quatre voitures de la voie à leur vraie taille.

## Ce qui a changé pour le joueur
- **L'embranchement** (version courte) : une semaine après le gala, Odile pose les deux lettres sur l'établi. Trois
  réponses : **l'ovale avec Marcel** (la voie s'ouvre), **la vitesse avec Inès** (pas encore dans cette version : un
  message le dit, et l'histoire attend à l'embranchement), ou **« pas encore »**. On peut revenir choisir quand on veut.
  Les deux séances d'essai, la tendance et le gala complet sont au lot 10.
- **La voie Ovale**, six saisons et une course finale, toutes sur les ovales du jeu :
  - **Legends** (15 ans) : le Championnat des Ovales Courts, 10 manches, finale de nuit à Vieux béton en 14 tours.
    Marcel Aubry, Claire Dumas (l'agent), Vic Lacombe (le roi de Vieux béton) ; Sam suit, prêté par Odile.
  - **Late models** (16 ans) : 10 manches, relances au pare-chocs, le premier sponsor national, l'accrochage avec Vic.
  - **Camions** (18 ans) : 12 manches dont deux au Superspeedway, Sam devient ingénieur ; Nils Ferrand, héritier
    d'une famille de pilotes, devient le rival.
  - **Stock-car Régionale, Nationale, Élite** (20 à 23 ans) : courses en manches avec points, accident à pleine vitesse,
    Odile vient voir une course ; en Élite, **phase finale** après la 12e manche (voir plus bas).
  - **La Coupe des Champions** : sur invitation, de nuit au Super-ovale géant, 22 voitures ; Téo y est invité, Nils aussi.
    Puis la fin de la voie (Marcel, Odile, Téo) et le récapitulatif de la carrière.
- **Écuries et offres** : à la fin de chaque saison réussie, Claire présente les écuries qui appellent (6 écuries, chacune
  avec sa voiture et son budget) ; les meilleures n'appellent qu'au-delà d'une **réputation** donnée. On peut aussi, une
  fois par catégorie, **refaire une saison** avant de monter. Une saison ratée se rejoue une fois avec un objectif plus doux
  (saison de rebond), puis l'histoire avance.
- **Relations** affichées au QG : Marcel, Vic, Nils, Sam et l'équipe, selon la saison ; elles changent les scènes et le
  comportement des rivaux (un rival respecté est plus correct en piste).
- **Choix qui comptent** : chaque saison a ses conseils (lire la poussière, relances, rester dans le peloton) et ses
  sponsors ; les bonus restent petits (+0,4 à +0,5 %) et sont écrits sur la carte du QG.
- **Radio de l'ovale** : Sam donne des consignes d'ovale au départ et au dernier tour.
- **6 trophées** : Cœur d'ovale (choisir la voie), Sous les projecteurs (titre des Ovales Courts), Marche franchie
  (5 catégories courues), Rebond, Retrouvailles (battre Téo dans la Coupe des Champions), Phase finale (titre de l'Élite).
- **Voiture repêchée** (stock-car, camions, anciennes, late models, Legends, dans toutes les courses) : à chaque relance
  après un accident, la première voiture à un tour (ou plus) du leader **récupère son tour**. Un message le dit.
- **Phase finale de l'Élite** : après la 12e manche, les 8 premiers repartent à **1000 points + 10 par victoire** ; les
  autres gardent leurs points et ne peuvent plus être titrés. Quatre manches pour le titre.
- **Spotter de l'ovale** : sur un ovale, la radio ne dit plus « à gauche / à droite » mais **« à l'intérieur »**,
  **« à l'extérieur »**, **« trois de front »** et **« dégagé »** quand la voiture est passée ; un appel toutes les 4 s
  au plus (9 s ailleurs).
- **Voitures à leur taille** : la **Legends** est reconstruite à sa vraie largeur (1,55 m au lieu de 2,07 m) ; le
  **stock-car** (5,25 → 4,93 m) et le **camion** (5,65 → 5,30 m) sont raccourcis, les roues restent rondes ; numéros,
  logos, feux stop et phares suivent. La **taille physique** (chocs, ombre, inertie) des quatre voitures est celle de leur
  fiche ; la masse ne change pas.

⟨CHIFFRES⟩

## Où c'est dans le code
- `js/15zt-voie-ovale.js` (nouveau) : **données seulement**, mêmes règles d'écriture que l'acte 1 : personnages
  (`HIST_WHO`), décors et lieux (`HIST_DECOR2`, `HIST_PLACES`), manches sur les ovales (`HIST_VEN`), écuries
  (`HIST_TEAMS`) et offres par étape (`HIST_OFFERS`), saisons `a1`, `a2`, `a4`, `a5r`, `a5n`, `a5e` (champs nouveaux :
  `path`, `cat`, `div`, `rival`, `lv`, `rels`, `bonus`, `spon`, `po`, `ach`, `achIn`), première étape de chaque voie
  (`HIST_PATHS`), course finale (`HIST_PRO[2]` avec `setup` et `result`, `HIST_FINAL`), scènes, bilans, messages,
  radio (`HIST_RADIO_O`) et trophées.
- `js/15zu-ovales.js` (nouveau) : `Hist.offers` et `Hist.renew` (offres d'écuries, saison renouvelée), phase finale
  (enveloppe de `Career.record`), voiture repêchée (`Rules.freePass`, appelée par l'enveloppe de
  `Rules.beginRestart`), taille des voitures (`VEH_DIM`, `FIT_Z` : enveloppes de `buildBody`, `buildBodyDecals` et
  `LOGOS.geometry`, feux stop `BRAKE_POS`).
- `js/15zq-histoire.js` : moteur généralisé aux voies (rival de la saison, catégorie et division de la carrière,
  écurie, bonus et sponsors d'une saison, trophée d'entrée, étapes `fork`, `ofin`, `owait`, course finale, radio de la
  voie, relation avec l'équipe sur la carte du QG, historique de 30 saisons).
- `js/14b-audio2.js` : spotter de l'ovale (`spotIn`, `spotOut`, `spot3`, `spotClear`).
- `js/05g-cats2.js` : Legends reconstruite ; `js/06b-night.js` : phares (stock-car, camion, Legends).
- `js/12-save.js` : une carrière d'histoire garde sa clé d'étape quelle que soit la voie (avant : seulement `s1`, `s2`,
  `s3`, `ice`, ce qui faisait repartir une saison de la voie à zéro au rechargement ; trouvé par le banc, voir plus bas).
- `js/00c-lang-en-2027.js` : anglais du spotter, de la voiture repêchée et de deux textes d'écran.
- `tools/harness/story.js` : le banc joue maintenant l'acte 1 **et** la voie Ovale, et essaie les formats en vraie course.

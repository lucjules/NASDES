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

## Ce que j'ai mesuré
Tout a tourné sur une copie du jeu (`OVALIA_ROOT`), avec le banc du dépôt.

### La voie jouée de bout en bout (`tools/harness/story.js`)
Le pilote simulé joue toute l'histoire, du prologue à la fin de la voie Ovale, en choisissant l'ovale à
l'embranchement. 9 parties (3 difficultés × 3 niveaux de pilotage), **440 s** en tout ; **les 9 arrivent au bout**
(étape finale `owait`, voie `O`, course finale courue, saisons de la voie dans l'historique, trophées Cœur d'ovale et
Marche franchie gagnés).

| Difficulté | Pilote faible (0,3) | Pilote moyen (0,62) | Pilote fort (0,95) |
|---|---|---|---|
| Découverte | 195 manches, 7 trophées | 178 manches, réputation 51, 9 trophées | 110 manches, réputation 100, 74 victoires, 14 trophées |
| Normal | 195 manches, 6 trophées | 208 manches, 10 trophées | 109 manches, 63 victoires, 10 trophées |
| Exigeant | 195 manches, 8 trophées | 198 manches, 8 trophées | 144 manches, 85 victoires, 15 trophées |

Un pilote faible finit la voie aussi (les saisons ratées se rejouent une fois, puis l'histoire avance) ; un pilote fort
la finit en deux fois moins de manches (il ne refait aucune saison).

- **Textes** (acte 1 et voie Ovale ensemble) : 512 phrases bilingues, **0 sans anglais** ; 49 scènes, 296 cartes et
  choix ; carte la plus longue : 187 caractères (171 en anglais) ; 70 textes d'écran du moteur, **0 non traduit**.
  Aucune phrase n'accorde le joueur au masculin ou au féminin (le banc les cherche) ; tous les lieux et personnages
  cités existent.
- **Rechargement** : en Normal, la partie est sauvegardée puis rechargée après chaque manche : **188 rechargements,
  0 différence**, jusqu'à la fin de la voie. Ce test a trouvé une vraie panne (voir « Où c'est dans le code »,
  `12-save.js`) : avant la correction, une saison de la voie repartait de zéro à chaque rechargement.
- **Lecteur de scènes** : 6 tailles d'écran (1920×1080, 1280×720, 1024×768, téléphone en largeur 844×390 et en
  hauteur 390×844, écran large 2560×1080) × 3 cas (carte longue, choix, bilan) : **18 sur 18 dans l'écran, sans
  débordement**, texte de 15 à 22 px. Le banc complet (textes, rechargement, formats) : 1 189 s.

### Les formats de l'ovale, en vraie course (`story.js`, partie « oval »)
- **Coupe des Champions** : Super-ovale géant, stock-cars, 22 voitures, 9 tours, de nuit ; Téo Brandt et Nils Ferrand
  sont sur la grille ; drapeau vert après 40 s.
- **Voiture repêchée** : sur une relance, la première voiture à un tour récupère **2 297 m, soit exactement un tour**
  (le tour fait 2 297 m) ; 1 voiture repêchée ; le compte des tours reste juste ensuite (son dernier tour : 34,1 s).
- **Phase finale** : après la 12e manche, les 8 premiers repartent à 1000 + 10 par victoire (1060, 1040, 1010,
  1010, 1000…) ; après la 15e, le leader a 1158 points ; le bilan de saison affiche la place (P6 dans ce test).
- **Spotter** : 150 s de course en Legends sur l'ovale court : 1 à 11 appels « à l'intérieur », 8 à 12 « à
  l'extérieur », 7 « dégagé », **0 « à gauche / à droite »**. « Trois de front » : 0 (voir plus bas).

### Les voitures à leur taille
Longueur × largeur mesurées sur le modèle 3D (boîte englobante), avant et après ; la largeur de caisse est mesurée sans
les roues.

| Voiture | Fiche | Avant | Après | Largeur de caisse après |
|---|---|---|---|---|
| Legends | 3,40 × 1,55 m | 3,50 × 2,07 m | **3,38 × 1,55 m** | 1,55 m |
| Late model | 4,80 × 1,90 m | 4,74 × 2,23 m | 4,74 × 2,23 m (inchangée) | **1,90 m** |
| Camion | 5,30 × 2,03 m | 5,65 × 2,41 m | **5,30** × 2,41 m | **2,04 m** |
| Stock-car | 4,93 × 1,97 m | 5,25 × 2,28 m | **4,93** × 2,28 m | **1,96 m** |

Longueurs et largeurs de caisse : **toutes à moins de 3 %** de la fiche (le plus grand écart : late model, 1,3 % en
longueur). La largeur hors tout reste trop grande sur trois voitures parce que les roues dépassent de la caisse (voir
« Ce que je n'ai pas fait »).

**Fiches de réalité** (`real-bench.js`, mode Réaliste) : les quatre voitures sont conformes ; vitesse de pointe,
freinage, adhérence latérale et masse à 3 % ou moins, accélération à 4 % ; la taille physique est exactement celle de
la fiche (4,93 × 1,97, 5,30 × 2,03, 4,80 × 1,90, 3,40 × 1,55 m).

### Effet sur les courses
- **40 courses** (`races.js`, Réaliste, 4 tours, IA seule) avant et après les voitures : **0 erreur** des deux côtés ;
  2 courses non finies avant (stock-car au Superspeedway, roval), **0 après**. Meilleur tour : **33 courses sur 40 dans
  ±3 %**, écart moyen **+0,24 %**, médian **0,00 %**. Les 7 autres : stock-car routier +5,9 %, huit −3,3 %, vallon
  +8,8 %, ovale bowl +3,1 % ; camion huit −7,5 %, paper clip +3,1 %, brique −3,2 %.
- **Ces écarts viennent de la circulation**, pas de la voiture : en tour seul (`ai-bench.js`, IA au niveau 100), les
  temps sont **identiques** avant et après pour le stock-car au vallon, sur le routier, au huit, au bowl et pour le
  camion au huit ; seul le camion au paper clip bouge (−2,1 %). Une voiture 32 cm plus courte ne croise pas les autres
  au même endroit, et le meilleur tour d'une course de 4 tours en dépend.
- **Legends** (course à part, 5 ovales) : court +1,1 %, ovale de nuit +0,6 %, paper clip +1,9 %, vieux béton +0,4 %,
  bowl −2,9 % : **5 sur 5 dans ±3 %**.
- **Niveau graphique** (promis au rapport du lot 7) : la même course de stock-car sur l'ovale court, en Ultra bas puis
  en Hyper Max, donne **exactement le même résultat** (85,32 s des deux côtés). Les débris en plus de l'Hyper Max ne
  touchent pas la course.

### Grille de qualité (6 ovales, Hyper Max)
Mêmes 12 critères qu'aux lots 3 à 5, notés par moi sur les captures de la grille de départ en Hyper Max (court en
Legends, ovale de nuit en late models, Vieux béton en Legends, intermédiaire en stock-car, Superspeedway en camions,
Super-ovale géant en stock-car). Seul change le critère que ce lot touche ; les autres gardent leur note (l'Hyper Max ne
change que le relief et les débris par rapport à l'Hyper).

| # | Critère | Ovales avant | Ovales après |
|---|---|---|---|
| 6 | Proportions | 1,5 | 2 |
| | **Moyenne des 12** | **2,13** | **2,17** |

Cible du plan : Hyper Max ≥ 2,5 sur 6 circuits : **pas atteinte**. Ce qui manque, vu sur les captures : les voitures
restent en facettes plates (pas de peinture brillante ni de reflets), les roues dépassent de la caisse sur le
stock-car et le camion, les tribunes sont des blocs de couleur répétés, et les collines au loin sont en grosses
facettes. Le bitume, la lumière et la profondeur sont au niveau.

**Coût en Hyper Max** (grille de départ, mesuré par `shots.js`) : de 0,62 million de triangles (Superspeedway) à
1,67 million (Super-ovale géant), 215 à 281 appels de dessin, 35 à 40 textures.

## Images
(Captures prises par le banc et par moi, non jointes au dépôt.)
- **Voitures avant / après** (mode photo, même cadrage, de profil et de trois quarts) : la Legends, vue de trois
  quarts, est nettement plus étroite (2,07 → 1,55 m hors tout) ; de profil elle change peu (12 cm de moins). Le
  stock-car et le camion, de profil, raccourcissent de 32 et 35 cm : toute la caisse se resserre en longueur, les roues
  gardent leur taille et restent rondes, le numéro reste centré sur la portière.
- **Scènes de la voie** (1280×720) : le garage Aubry (hangar sombre, ampoule au plafond) ; l'ovale court de nuit
  (trois pylônes d'éclairage, tribunes en silhouette) avec Vic Lacombe, « le roi de Vieux béton », en combinaison
  verte ; le grand ovale (drapeaux, virage relevé en silhouette) avec Claire Dumas, l'agent, qui annonce la phase
  finale. Portrait à gauche, nom en jaune, rôle dessous, comme dans l'acte 1.
- **Grille de départ en Hyper Max** sur 6 ovales (court en Legends, ovale de nuit en late models, Vieux béton en
  Legends, intermédiaire en stock-car, Superspeedway en camions, Super-ovale géant en stock-car) : de dos, la Legends du joueur est étroite et haute, le stock-car et le
  camion larges et bas, avec les roues qui dépassent ; le bitume de Vieux béton est grenu, avec des raccords ; les tribunes sont derrière le grillage,
  les collines en grosses facettes ; au Superspeedway, le public est clairsemé. Les captures sont prises de jour (ciel
  fixé par le banc), même sur l'ovale de nuit.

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
  `s3`, `ice`, ce qui faisait repartir une saison de la voie à zéro au rechargement ; trouvé par le banc, voir plus haut).
- `js/00c-lang-en-2027.js` : anglais du spotter, de la voiture repêchée et de deux textes d'écran.
- `tools/harness/story.js` : le banc joue maintenant l'acte 1 **et** la voie Ovale, et essaie les formats en vraie course.

## Ce que je n'ai pas fait, et pourquoi
- **La saison de terre (A3)**, **l'embranchement complet** (les deux séances d'essai, la tendance, le gala) et **la voie
  Vitesse** : ce sont les lots 9 et 10. En attendant, choisir la vitesse affiche un message et l'histoire attend.
- **Pas de travail propre aux circuits ovales** : la voie court sur 12 ovales qui existaient déjà (du court au
  Super-ovale géant, roval compris). Leur image vient des lots 3 et 4 (lumière, matières, gomme) ; je n'y ai rien
  ajouté pour ce lot.
- **Pas d'atelier de carrosserie** : le plan le citait avec les voitures. Les livrées et numéros existants suivent la
  nouvelle taille, mais on ne peut pas encore modifier la carrosserie soi-même.
- **Les roues dépassent de la caisse** sur le stock-car, le late model et le camion : la largeur hors tout reste
  2,28, 2,23 et 2,41 m (au lieu de 1,97, 1,90 et 2,03), d'autant que la jante dépasse elle-même du pneu de 8 à
  10 cm sur toutes les voitures du jeu. Il faudrait des passages de roue (caisse creusée autour de la
  roue) ; changer la voie des roues changerait le comportement, que j'ai voulu garder identique pour ce lot. La
  taille physique (chocs, ombre) est déjà la bonne.
- **Pas de détails de signature en plus** (filets de fenêtre, plaque de restricteur, antennes, tirants de toit) :
  les voitures sont à la bonne taille, pas plus détaillées.
- **« Trois de front » jamais entendu** dans le test de 150 s : la règle est en place, mais l'IA n'a pas roulé à
  trois de front autour du joueur pendant ce test. Je ne peux donc pas dire qu'elle se déclenche au bon moment.
- **Pas de « wave-around »** (les retardataires qui doublent la voiture de sécurité pour se replacer) : seule la
  première voiture à un tour récupère le sien (« les retardataires qui rattrapent » du plan) ; les autres
  restent à un tour.
- **Phase finale sans éliminations** : les 8 premiers repartent à égalité ou presque, puis quatre manches ; pas de
  manches éliminatoires par groupes de 4, qui allongeraient la saison de l'histoire.
- **Grille de qualité** : **Hyper Max à 2,17 sur les 6 ovales, sous la cible de 2,5** (voir « Grille de
  qualité »). Ce qui manque est surtout la matière des voitures (peinture brillante,
  reflets) et les passages de roue ; le plan ne leur donne pas de lot à part : je les reprendrai à l'audit final
  (lot 16) si la grille reste sous la cible.
- **[À TOI] 15 minutes de stock-car** : je ne peux pas juger le ressenti au volant. Si tu veux le faire : Histoire →
  voie Ovale, ou Saison personnalisée → Stock-car, en mode Réaliste.

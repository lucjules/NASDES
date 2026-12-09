# Lot 7 · IA v2 et physique v2

Ce que tu as demandé : un jeu **beaucoup plus réaliste**, qui sorte de l'arcade. Ce lot s'occupe de ce qui se voit en
course sans regarder le décor : **comment les adversaires pilotent** (ils prennent enfin une vraie trajectoire), **comment
les pneus et l'air se comportent** en mode Réaliste, et **un ingénieur** qui t'aide à régler la voiture sans rien
connaître aux réglages. Arcade et Simulation gardent leur physique ; seuls les adversaires y changent.

## Ce qui a changé pour le joueur
- **Les adversaires prennent la trajectoire** : avant, chaque IA roulait dans un couloir parallèle au bord de la piste,
  au même écart du début à la fin du tour. Maintenant chaque circuit a sa **ligne de course** (on entre large, on coupe à
  la corde, on ressort large), calculée à l'ouverture du circuit, **circuits de l'éditeur compris**. Les IA la suivent
  d'autant plus fidèlement qu'elles sont douées et que le niveau des adversaires est haut ; chacune garde un petit écart
  personnel (les moins douées ne sont jamais exactement sur la ligne). Sur ovale, la ligne compte peu (on y court en
  couloirs, comme en vrai) : elle tire seulement un peu vers le bas dans les virages.
- **Dans le trafic, elles gardent leur couloir** : la ligne idéale se prend en air libre. Collée à d'autres voitures,
  une IA reste plutôt dans son couloir, ne rejoint jamais la ligne à travers une voiture qui est à côté, et la rejoint en
  douceur (moins de 1,6 m/s en travers) au lieu de plonger vers la corde.
- **Elles freinent comme des pilotes** : un bon pilote, à haut niveau, freine plus fort et plus tard ; avant un virage,
  le freinage est franc dès que la voiture va trop vite pour la courbe (avant, elle freinait à moitié et sortait large).
  Derrière une voiture sur la même trajectoire, une IA ne freine pas plus tard qu'elle (moins d'accrochages par l'arrière).
  Quand la voiture glisse, elle lève le pied pour rattraper la glissade.
- **Défense d'un seul geste** : celle qui défend ferme la porte **une fois**, du côté de l'attaquant, et s'y tient
  (avant, elle suivait chaque mouvement de l'attaquant, ce qui est interdit en vrai). Un attaquant déjà à côté
  (moins de 5 m) n'est plus bloqué : les règles d'espace s'appliquent.
- **Dépassements plus propres** : une IA n'essaie plus de passer d'un côté où la ligne de l'autre voiture va lui
  fermer la route dans les 60 m (sortie de virage), et abandonne l'attaque si la porte se ferme.
- **Trois sortes d'erreurs** au lieu d'une : **freinage trop tardif** (elle arrive 7 % trop vite et doit élargir),
  **trajectoire élargie** en sortie de virage, ou **tête-à-queue** ailleurs. Leur fréquence suit, comme avant, le niveau
  des adversaires et le trait du pilote.
- **Deux nouveaux traits** de pilote : **Défenseur** (défend même quand il n'est pas agressif, ferme la porte plus longtemps,
  un peu moins d'erreurs) et **Bon départ** (réagit 2,5 fois plus vite aux feux et reste deux fois moins prudent
  dans les premiers virages).
- **Le niveau des adversaires règle aussi leur fidélité à la ligne** : Facile 0,45, Normal 0,7, Difficile 0,9
  (interpolé entre les deux pour chaque niveau de 0 à 100), un cran de plus en Réaliste. C'est ce qui rend les IA d'un
  haut niveau vraiment plus rapides en tour, au lieu de seulement plus agressives.
- **Physique v2, en mode Réaliste seulement** :
  - **pneus froids** : la fenêtre de température est asymétrique ; 20 °C sous la bonne température coûtent autant que
    30 °C au-dessus (des pneus froids accrochent nettement moins, des pneus trop chauds un peu moins) ;
  - **falaise d'usure** : au-delà de 70 % d'usure, l'adhérence chute vite (jusqu'à −22 % sur des pneus lisses) ;
  - **glissade** : une voiture qui glisse accroche moins qu'à la limite (jusqu'à −10 %), il faut la rattraper ;
  - **air sale** : derrière une autre voiture, une voiture à appui (GT, Grand Prix, prototype, Indy…) perd de
    l'adhérence en virage, d'autant plus que l'appui compte pour elle (collée derrière : −11 % en Grand Prix, −4 % en GT,
    −1,5 % en stock-car) ;
  - **aspiration latérale** : deux voitures côte à côte en ligne droite au-dessus de 108 km/h se freinent un peu
    (jusqu'à −0,8 % de vitesse de pointe) ;
  - la **gomme de la piste** (lot 4) se dépose maintenant sur la vraie ligne de course dès le départ.
  L'IA voit exactement les mêmes chiffres que la physique (tout passe par le même calcul de performance).
- **Sam, ton ingénieur**, à l'écran des réglages : pendant la course il regarde comment ta voiture se comporte
  (sous-virage : volant en butée et la voiture glisse de l'avant ; survirage : l'arrière glisse et tu contre-braques ;
  rupteur en ligne droite ; température et usure des pneus), puis il te le dit en une phrase (« Elle sous-vire : 33 % du
  temps en virage, le volant en butée. ») et propose les changements, appliqués d'**un seul bouton**. Rien ne se fait
  sans toi, et il ne regarde rien quand le pilote automatique conduit.
- **Réglage simple**, en tête de l'écran des réglages : trois curseurs, **Stabilité**, **Vitesse de pointe**,
  **Agilité**, qui bougent chacun plusieurs vrais réglages à la fois (le réglage détaillé reste en dessous).
- **Trois préréglages de plus** : Qualif, Course, Départ.
- **En carrière, un réglage par circuit** : la voiture reprend le réglage que tu avais sur ce circuit la dernière fois
  (sauvegardé avec la carrière).
- **Corrigé en passant** :
  - le **tour de référence des qualifications** (le temps des IA quand tu fais les qualifs) se faisait **avec les autres
    voitures en piste** : en karting, la voiture de référence restait coincée derrière la grille (98 s pour un tour de
    42 s), et ses réglages de « pilote à 100 % » étaient tombés dans un commentaire depuis le lot 2 (la référence était
    un pilote au hasard). Il se fait maintenant seule en piste, sans erreur de pilotage, par un vrai pilote à 100 % ;
  - **même graine = même course, aussi en enchaînant les courses** (reporté du lot 2) : les voitures sont réutilisées
    d'une course à l'autre et gardaient des états de la précédente (rapport engagé, régime, élan de relance, aspiration,
    temps hors piste, pénalité de vitesse, suspension, file de départ pour les relances, fenêtre d'arrêt aux stands…).
    Elles repartent maintenant comme neuves. Et les **débris de carrosserie** après un choc partaient dans une direction
    tirée au hasard hors de la graine : comme ils restent sur la piste et décident des drapeaux jaunes et de la voiture
    de sécurité, deux courses identiques pouvaient se séparer au premier accrochage. Leur nombre doublait aussi au
    niveau graphique Hyper Max : les morceaux en plus ne servent plus qu'à l'image ;
  - le **terrain en relief** (col, désert, forêt, montagne, port, rallycross…) avait perdu sa marge de 340 m autour du
    circuit au lot 3 (elle aussi tombée dans un commentaire) : les collines s'arrêtaient au bord du circuit. Elles
    reviennent jusqu'à l'horizon (170 m de marge en Ultra bas, pour tenir le budget de triangles).

## Les chiffres
Tout est mesuré dans un navigateur sans affichage (`tools/harness/`), sur une copie figée du code ; « avant » est le
code du lot 6.

### La ligne de course
- **51 circuits sur 51** ont leur ligne, 0 erreur. Calcul : **7,8 ms en moyenne, 27,5 ms au plus** (Circuit des
  Peupliers, 6 km), une seule fois à l'ouverture du circuit (mesuré sur la machine de test, en rendu logiciel).
- La ligne est bien plus douce que l'axe : la somme des carrés de sa courbure vaut **0,17 à 0,82 fois** celle de
  l'axe selon le circuit (médiane 0,41).
- Convergence : 8 fois plus de balayages ne changent le critère que de **0,4 % au plus** ; la ligne bouge alors de
  0,14 m en karting, 0 sur le super-ovale, jusqu'à 3,9 m à Port-Azur, où plusieurs trajectoires se valent presque.
- Ce qu'elle vaut en théorie (même voiture, modèle quasi statique : vitesse limite en virage, accélération, freinage)
  par rapport à l'axe de la piste :

  | Circuit | Axe | Ligne | Gain |
  |---|---|---|---|
  | Short track | 22,09 s | 18,90 s | 14,4 % |
  | Ovale moyen | 32,92 s | 31,11 s | 5,5 % |
  | Super-ovale | 51,15 s | 50,35 s | 1,6 % |
  | Circuit routier | 57,99 s | 47,28 s | 18,5 % |
  | Roval | 34,38 s | 30,60 s | 11,0 % |
  | Circuit urbain | 43,05 s | 34,40 s | 20,1 % |
  | Kart Arena | 27,10 s | 19,49 s | 28,1 % |
  | Kartodrome des Tilleuls | 38,17 s | 29,67 s | 22,3 % |
  | Port-Azur | 65,11 s | 49,33 s | 24,2 % |
  | Circuit des Peupliers | 116,65 s | 94,48 s | 19,0 % |
  | Mont-Belvédère | 92,35 s | 75,33 s | 18,4 % |
  | Col des Aiguilles | 61,05 s | 51,34 s | 15,9 % |

  C'est l'avance qu'un joueur qui prend la trajectoire avait sur des IA en couloir : sur un circuit routier, une IA
  « parfaite » perdait près d'un cinquième du tour.

### Tour seul en piste, par niveau des adversaires (Arcade, pilote au talent maximal)
| Circuit | Niveau 25 | 50 | 75 | 100 | Avant (25 → 100) |
|---|---|---|---|---|---|
| GT, circuit routier | 49,43 s | 47,93 s | 47,42 s | **46,49 s** | 53,28 → 52,12 s |
| Kart, Tilleuls | 40,12 s | 39,68 s | 39,37 s | 39,67 s | 40,65 → 41,47 s |
| Stock-car, ovale moyen | 33,23 s | 32,92 s | 32,86 s | 32,83 s | 33,47 → 33,26 s |
| Grand Prix, Port-Azur | 49,59 s | 47,17 s | 47,53 s | **47,01 s** | 53,02 → 54,16 s (8,6 s hors piste) |
| Stock-car, roval | 33,27 s | 33,74 s | 33,98 s | 34,02 s | 34,67 → 40,10 s (5,4 s hors piste) |

- Un niveau 100 boucle le circuit routier **11 % plus vite qu'avant** et Port-Azur **13 % plus vite**, sans sortir de
  la piste. Avant, sur le roval et à Port-Azur, les meilleurs niveaux étaient les plus lents (ils sortaient).
- Écart au tour théorique de la ligne (même voiture) au niveau 100 : **7,2 %** (GT, routier), **6,1 %** (ovale
  moyen), **11,8 %** (roval), **14,4 %** (kart), **21,7 %** (Port-Azur) ; au niveau 50 : 10,3 %, 6,4 %, 10,7 %,
  14,3 %, 22,0 %. En Réaliste : 2,3 % (ovale moyen) à 17 % (routier, Port-Azur, roval) au niveau 100.
- Le tour de l'IA dépend très peu de la fréquence de simulation : de 30 à 144 images par seconde, le meilleur tour
  change de 0,06 s (GT, routier, 0,12 %), 0,02 s (ovale) et 0,37 s (kart, 0,9 %).

### Tour de référence des qualifications
| Couple | Avant (Arcade) | Après (Arcade) | Avant (Réaliste) | Après (Réaliste) |
|---|---|---|---|---|
| Stock-car, short track | 22,67 s | **22,59 s** | 26,51 s | **25,95 s** |
| Stock-car, ovale moyen | 34,07 s | **32,33 s** | 38,68 s | **36,86 s** |
| Stock-car, circuit routier | 59,51 s | **53,17 s** | 72,77 s | **64,03 s** |
| GT, circuit routier | 54,63 s | **47,92 s** | 70,16 s | **61,17 s** |
| GT, Col des Aiguilles | 57,57 s | **54,78 s** | 73,96 s | **70,41 s** |
| Grand Prix, Port-Azur | 54,27 s | **48,92 s** | 67,68 s | **57,13 s** |
| Kart, Tilleuls | 98,20 s | **39,73 s** | 46,48 s | **41,77 s** |
| Kart, Karting des Docks | 184,60 s | **39,68 s** | 182,12 s | **46,52 s** |
| Indy, super-ovale | 45,76 s | **43,36 s** | 44,04 s | **40,57 s** |
| Prototype, Peupliers | 109,88 s | **98,88 s** | 137,66 s | **121,98 s** |
| Camion, terre | 30,44 s | **28,25 s** | 33,65 s | **30,59 s** |
| Rallycross, Roche-Grise | 34,92 s | **33,87 s** | 45,42 s | **44,24 s** |

Avant, en karting, la voiture de référence restait coincée derrière la grille (98 s et 185 s pour des tours de 40 s).
Le temps de référence vaut maintenant **0,84 à 0,94 fois** le temps de médaille (lapRef) en Arcade (camion sur terre :
1,07) : la meilleure IA seule en piste est plus rapide que le bronze, comme un vrai pilote de pointe.

### Courses de 150 s, 20 voitures, 4 graines par course (moyennes par course)
**Arcade** (avant → après)

| Course | Contacts ≥ 10 m/s (dont avec le joueur) | Chocs contre un mur | Hors piste (s) | Dépassements | Trains (voitures-s) | Lien talent / place ρ | Erreurs de l'IA |
|---|---|---|---|---|---|---|---|
| GT, routier | 5,5 (1,3) → 4,0 (0,8) | 3,3 → 5,3 | 7 → 15 | 160 → 162 | 2758 → 2397 | 0,74 → 0,70 | 1,0 → 1,0 |
| Kart, Tilleuls | 11,5 (0,3) → 5,3 (0,0) | 36,5 → 21,3 | 0 → 1 | 97 → 49 | 2569 → 2484 | 0,70 → 0,83 | 0,0 → 1,3 |
| Stock-car, ovale moyen | 2,8 (1,3) → 6,8 (1,3) | 4,3 → 2,5 | 2 → 2 | 161 → 177 | 2285 → 2301 | 0,55 → 0,40 | 1,3 → 1,0 |
| Grand Prix, Port-Azur | 29,8 (1,8) → 19,3 (3,0) | 39,0 → 42,3 | 36 → 33 | 208 → 125 | 2908 → 2467 | 0,46 → 0,72 | 0,5 → 1,0 |
| Stock-car, roval | 7,3 (2,8) → 13,8 (3,8) | 4,8 → 9,3 | 40 → 17 | 151 → 194 | 2163 → 2040 | 0,57 → 0,29 | 1,0 → 0,5 |
| **Moyenne** | 11,3 (1,4) → 9,8 (1,8) | 17,6 → 16,1 | 17 → 14 | 155 → 141 | 2536 → 2338 | 0,61 → 0,59 | 0,8 → 0,9 |

**Réaliste** (avant → après)

| Course | Contacts ≥ 10 m/s (dont avec le joueur) | Chocs contre un mur | Hors piste (s) | Dépassements | Trains (voitures-s) | Lien talent / place ρ | Erreurs de l'IA |
|---|---|---|---|---|---|---|---|
| GT, routier | 7,8 (0,5) → 9,5 (2,5) | 2,0 → 3,3 | 9 → 19 | 155 → 154 | 2591 → 2118 | 0,53 → 0,62 | 0,0 → 0,0 |
| Kart, Tilleuls | 43,8 (1,8) → 21,3 (0,8) | 141,5 → 31,5 | 2 → 0 | 132 → 116 | 1897 → 2268 | 0,53 → 0,65 | 0,0 → 0,5 |
| Stock-car, ovale moyen | 13,5 (4,0) → 19,8 (4,3) | 19,8 → 37,3 | 7 → 2 | 114 → 116 | 2016 → 1836 | 0,50 → 0,54 | 0,5 → 0,8 |
| Grand Prix, Port-Azur | 48,8 (2,3) → 28,5 (1,8) | 37,3 → 28,0 | 82 → 54 | 228 → 183 | 2799 → 2414 | 0,30 → 0,54 | 0,0 → 0,0 |
| Stock-car, roval | 30,0 (13,0) → 33,3 (11,8) | 12,0 → 29,3 | 94 → 82 | 227 → 234 | 1497 → 1090 | -0,31 → -0,26 | 0,5 → 0,0 |
| **Moyenne** | 28,8 (4,3) → 22,4 (4,2) | 42,5 → 25,9 | 39 → 31 | 171 → 161 | 2160 → 1945 | 0,31 → 0,42 | 0,2 → 0,3 |

Les contacts baissent de 13 % en Arcade et de 22 % en Réaliste, les chocs contre un mur de 39 % en Réaliste, et le
meilleur pilote finit plus souvent devant (ρ 0,31 → 0,42 en Réaliste). Mais **pas partout** : sur l'**ovale moyen**,
les contacts montent (Arcade 2,8 → 6,8 ; Réaliste 13,5 → 19,8, et les murs 19,8 → 37,3) parce que la ligne tire un peu
vers le bas dans les virages, là où les voitures roulent déjà à deux de front ; sur le **roval** en Arcade, les contacts
doublent (7,3 → 13,8) et le lien talent / place tombe (0,57 → 0,29), et il reste négatif en Réaliste (−0,26). Ces deux
circuits sont à reprendre avec les pelotons de la voie Ovale (lot 8). Les « erreurs de l'IA » comptent les trois sortes
d'erreurs volontaires (freinage tardif, trajectoire élargie, tête-à-queue).

### Même graine = même course
Chaque course est lancée deux fois avec la même graine, en enchaînant les courses dans la même page (comme un joueur
qui enchaîne une carrière), et on compare la distance de chaque voiture toutes les 10 s et l'ordre d'arrivée.
10 couples : stock-car (short track, routier), camion sur terre, GT au col, Grand Prix à Port-Azur, kart, prototype,
rallycross, derby, Indy sur super-ovale.

| | Avant les corrections | Après |
|---|---|---|
| Arcade | 8 sur 10 (Port-Azur se sépare dès 40 s, super-ovale vers 110-120 s) | **9 sur 10** |
| Réaliste | 8 à 9 sur 10 selon l'essai | **10 sur 10, deux fois de suite** |

Le cas restant : le **super-ovale en Arcade** se sépare à **120 s**, dans la dernière seconde de la course (même durée,
120,52 s des deux côtés, même départ, mêmes 12 relevés avant). Je n'ai pas trouvé la cause : la course est identique
jusqu'au drapeau, l'écart apparaît pendant le tour de décélération.
Le niveau graphique ne change pas la course : Port-Azur, circuit routier et col, identiques entre Ultra bas et Haut
(Arcade). La vérification entre Ultra bas et Hyper Max (le seul niveau où les débris en plus apparaissent) était
encore en cours au moment de ce rapport : son résultat est au rapport du lot 8.

### Non-régression : 40 courses complètes
Le banc des 40 courses du lot 0 (`tools/harness/races.js`, pilote automatique, Arcade, graine 1 : 40 courses de stock-car,
camion, terre et rétro sur 25 circuits) :

| | Avant | Après |
|---|---|---|
| Courses finies | 40 / 40 | 40 / 40 |
| Erreurs de page | 0 | 0 |
| Abandons d'IA | 4 | 2 |
| Place moyenne du pilote automatique (sur 21,5 voitures) | 16,3 | 15,4 |

Meilleur tour du pilote automatique, après / avant : médiane **1,007** (de 0,905 à 1,128 selon la course). Le pilote
automatique est une IA comme les autres : il garde son rythme et finit un peu mieux placé.

### Terrain en relief : triangles en Ultra bas (budget 70 000)
| Circuit | Avant (sans marge) | Après (marge 170 m) |
|---|---|---|
| Col des Aiguilles | 61 553 | 64 109 |
| Viaduc des Gorges | 59 815 | 62 875 |
| Mirage | 60 101 | 63 237 |
| Forêt des Brumes | 55 382 | 57 492 |
| Mont-Belvédère | 53 582 | 57 836 |
| Port-Azur | 67 581 | 69 611 |
| Boucle Sauvage | 60 300 | 64 304 |
| Carrière de Roche-Grise | 29 446 | 30 918 |
| Rallycross des Pins | 33 134 | 34 574 |
| Circuit des Peupliers | **76 230** | **81 660** |

Avec toute la marge (340 m) en Ultra bas, Port-Azur passait à 72 603 : d'où la demi-marge à ce niveau. Aux autres
niveaux, la marge entière coûte 6 à 17 % de triangles en plus (Haut : 243 000 → 267 000 au col). Le Circuit des
Peupliers dépassait déjà le budget avant ce lot (voir plus bas).

## Où c'est dans le code
- `js/10b-ligne.js` (nouveau, après `10-ai.js`) : `Line`, la ligne de course. Points tous les ~5 m le long de l'axe ;
  chaque point se déplace en travers entre deux bornes (demi-largeur moins 1,8 m) pour rendre la somme des carrés des
  « coudes » la plus petite possible (courbure minimale). Résolution par Gauss-Seidel projeté avec sur-relaxation
  (ω = 1,7), sur une grille de 40 m puis 20, 10 et 5 m. Donne `latAt(s)` (écart latéral), `kapAt(s)` (courbure signée,
  et la plus forte des 20 m qui suivent), `lapTime(P, 'line' | 'center')` (tour théorique quasi statique, sert au banc),
  `ovalish()`. Recalculée seulement quand le circuit change (`ensure`).
- `js/03-track.js` : `Track.curvAt(s)`, courbure signée de l'axe.
- `js/10-ai.js` : poids de la ligne `lw` (monte et descend en douceur, nul aux stands, en dépassement, en défense, à la
  relance et au départ, réduit dans le trafic) ; `speedLimit` sur la courbure du chemin réellement suivi (mélange
  ligne / couloir décalé de l'écart actuel), marge de virage plafonnée à 0,975 sur la ligne, freinage du pilote qui suit ;
  `roomBy` (place à côté de la voiture à doubler sur 60 m) ; défense d'un seul geste (`blockLat`) ; freinage franc
  (`abK`) ; lever de pied en glissade ; trois sortes d'erreurs (`G.stats.mk` les compte) ; traits `def` et `start`.
- `js/15zr-physique2.js` (nouveau) : `Phys2` (surcouches de `tireTempGrip` et `carPerf`, aspiration latérale branchée
  sur `Game.updateDraft`) ; remise à neuf des voitures au départ de chaque course (surcouche de `Game.startRace`).
- `js/15zs-ingenieur.js` (nouveau) : `Eng` (relevé pendant la course, conseils, réglage simple) ; préréglages ajoutés à
  `SETUP_PRESETS` ; surcouches de `Game.update`, `Game.startRace` (réglage par circuit en carrière),
  `Game.renderSetup` et `Game.setupAct`.
- `js/15c-rules.js` : `Qualy.reference` (seule en piste, sans erreur, pilote à 100 %, clé par catégorie et par niveau) ;
  `diffFromSkill` donne aussi `line`. `js/01-config.js` (`CFG.diff[].line`), `js/02-utils.js` (`Diff.line`),
  `js/15-game.js` et `js/15zq-histoire.js` (le niveau des adversaires règle `Diff.line`).
- `js/13b-meta.js` : traits `def` (Défenseur) et `start` (Bon départ).
- `js/12-save.js` : `setups` (un réglage par circuit) dans le garage, borné et nettoyé au chargement (120 circuits au plus,
  seulement des circuits qui existent). Sauvegarde toujours en version 3.
- `js/15zn-matieres.js` : la gomme se dépose sur `Line.latAt`.
- `js/05h-tracks3.js` : marge du terrain en relief rétablie.
- `js/06-fx.js` : les débris de carrosserie ont leur propre hasard, tiré de la graine de la course (`FX.seed`, `FX.rand`) ;
  `js/15-game.js` (direction des débris après un choc) ; `js/15l-ambiance.js` : au niveau Hyper Max, les morceaux
  en plus sont pour l'image seulement et ne restent pas sur la piste (avant, leur nombre doublait et changeait les
  drapeaux jaunes selon le niveau graphique).
- `js/00c-lang-en-2027.js` : anglais des traits, de Sam et du réglage simple.
- Outil : `tools/harness/ai-bench.js` (banc de l'IA, voir plus bas).

## Vérifié
- **Ligne** : 51 circuits du jeu et les 4 modèles de l'éditeur (Ovale, Routier, Sinueux, Karting : 6,2 / 19,8 / 5,6 /
  1,5 ms) ; une course de 60 s sur chaque modèle de l'éditeur, sans erreur.
- **Coût** : la simulation (20 à 22 voitures, sans rendu) prend **1,0 à 2,4 ms par pas** de 1/60 s après ce lot,
  contre 1,2 à 3,0 ms avant (GT routier, ovale moyen, Port-Azur, kart, deux essais chacun) : pareil, à l'écart près
  entre deux essais (jusqu'à 15 %). La ligne n'est calculée qu'à l'ouverture du circuit.
- **Sam et le réglage simple** : écran des réglages en français et en anglais, en 1280×720 et en 390×844 (téléphone),
  0 erreur. Après 100 s de course, Sam dit « Elle sous-vire : 33 % du temps en virage, le volant en butée. »
  (« It understeers: 33%… » en anglais) ; « Stabilité +1 » et « Appliquer les conseils » changent bien les réglages
  annoncés. Aucun texte de ce lot sans anglais (il ne manque que « DRS » et « Départ lancé : … », qui manquaient déjà).
- **Sauvegarde** : un garage avec 51 réglages de circuit est relu avec 50 (une valeur en texte écartée), les valeurs
  hors bornes ramenées dans les bornes (appui 99 → 5, boîte −9 → −5, gomme 42 → 3, essence 0 → 1), une clé inconnue
  supprimée, les circuits inconnus et `__proto__` ignorés, sans pollution d'objet ; 4,7 Ko en JSON.
- **Terrain** : images avant / après sur le col et le Circuit des Peupliers (collines jusqu'à l'horizon) et décompte
  des triangles sur les 10 circuits en relief (tableau plus haut).
- **Même graine, même course** et **40 courses** : voir plus haut.

## Ce que je n'ai pas fait, et pourquoi
- **L'écart au tour théorique n'atteint pas la cible du plan** (3 % au niveau 100, 8 % au niveau 50) : mesuré 6 à
  22 % au niveau 100 selon le circuit (tableau plus haut). Le tour théorique suppose une voiture qui utilise toute
  son adhérence à chaque mètre et change d'appui instantanément ; l'IA garde une marge (0,975 de la limite sur la
  ligne), braque en douceur et rejoint la ligne à moins de 1,6 m/s en travers. Chaque fois que j'ai réduit ces
  marges, les sorties de piste et les accrochages sont remontés (au niveau 100, l'ancien réglage dépassait de 11 % ce
  que les pneus donnent). En karting, l'écart reste vers 14 % même au niveau 100 : la physique propre au kart
  (essieu rigide, pneus qui frottent) n'est pas dans le modèle théorique. Le gain est réel (−11 à −13 % au niveau 100
  sur circuit routier), la cible exacte demandera la physique de pneu par roue (ci-dessous).
- **Sur le roval, le niveau 100 reste 2 % plus lent que le niveau 25** (34,02 s contre 33,27 s ; avant : 16 % plus
  lent, avec 5 s hors piste). J'ai vérifié que la ligne n'y est pour rien (sur les 33 circuits routiers, la suivre à
  fond est toujours plus rapide que la suivre à moitié) : c'est la marge en virage des hauts niveaux qui est trop
  juste dans l'enchaînement serré du roval.
- **Lignes alternatives** (intérieure, extérieure, défensive, mouillée, dégagée) : une seule ligne, mélangée au couloir
  de chaque IA (ce qui donne déjà des trajectoires intérieures et extérieures dans le trafic). Une ligne mouillée a
  besoin d'une carte d'adhérence sous la pluie ; elle ira avec la météo du lot 11 (Endurance).
- **Drapeau bleu et pénalités pour les IA** : pas fait. C'est la direction de course (plan, réalisme §9), qui touche aux
  règles de chaque série ; prévu avec les formats de la voie Vitesse (lot 9).
- **Pneus : vraie courbe d'adhérence et sensibilité à la charge** : pas faits. La voiture du jeu est un seul corps
  avec une adhérence globale, sans charge par roue ; la sensibilité à la charge demande de réécrire le cœur de la
  physique (`stepCar`). La chute d'adhérence en glissade est une première approximation de la courbe.
- **La Simulation n'a pas changé** (le lot 2 annonçait qu'elle se rapprocherait du réel ici) : sans charge par roue,
  il n'y a pas encore de « vrai modèle de pneu » à lui donner, et la changer aurait déplacé l'équilibre de toutes les
  carrières en Simulation. La physique v2 est réservée au Réaliste.
- **Pas de pas de simulation fixe** : mesuré, le tour dépend peu de la fréquence d'image (0,1 % en voiture, 0,9 % en
  kart de 30 à 144 images/s). Un pas fixe demanderait d'interpoler l'affichage entre deux pas : à faire avec le travail
  sur les caméras (lot 13) si on le juge utile.
- **Moins de trains, mais peu** : −8 % de « voitures-secondes en train » en Arcade comme en Réaliste. La cause
  principale (aspiration, et voitures identiques en course rapide) n'a pas changé ; la ligne fait seulement varier
  les vitesses de passage.
- **Lien talent / place ≥ 0,5** : atteint en Arcade (0,59), pas en Réaliste (0,42, contre 0,31 avant).
- **Médailles du Réaliste** (reporté du lot 2) : rien à recalculer. Les contre-la-montre et les défis se jouent
  toujours en Arcade (le jeu l'impose au départ), donc aucune médaille ne se gagne en Réaliste. En revanche, la durée
  des courses est calculée sur les temps d'Arcade : en Réaliste, les tours en course sont 11 à 42 % plus longs qu'en
  Arcade (médiane des meilleurs tours, tableau des courses plus haut), donc une course « 5 min » dure d'autant plus.
  Je ne l'ai pas corrigé : cela changerait le nombre de tours (et la stratégie d'essence) des carrières en Réaliste
  déjà commencées ; à revoir avec la stratégie du lot 11.
- **Essais libres « utiles »** : Sam n'écoute que les courses (et pas le pilote automatique) ; il n'y a pas de séance
  d'essais dédiée.
- **Circuit des Peupliers au-dessus du budget Ultra bas** (76 230 triangles avant ce lot, 81 660 après) : il le
  dépassait déjà ; le lot 3 annonçait les 51 circuits sous 70 000, mesurés en course et non sur la grille comme ici.
  À reprendre dans l'audit final (lot 16).
- **Deux traits seulement** (Défenseur, Bon départ) : les autres personnalités du plan attendront les pilotes nommés
  des voies Ovale et Vitesse (lots 8 et 9), où elles auront un sens.

# Lot 2 · Fondations du réalisme : fiches, graine, mode Réaliste

Ce que tu as demandé : un jeu « beaucoup plus réaliste », qui sorte du cadre arcade. Ce lot pose les bases :
on sait enfin **ce que vaut la vraie voiture** de chaque catégorie, on peut **conduire avec ces valeurs-là**, et
**une même graine donne la même course** (indispensable pour régler l'IA et la physique aux lots suivants).

## Ce qui a changé pour le joueur
- **Nouveau mode de conduite « Réaliste »**, à côté d'Arcade et Simulation (Course rapide → Mode de conduite ;
  nouvelle saison → choix du mode ; Réglages → Course). C'est la Simulation (température des pneus, carburant,
  réglages à plein effet) **avec la vitesse, l'accélération, le freinage, l'adhérence et la masse de la vraie
  catégorie**, pour toi **et pour toutes les IA** (la course reste à armes égales).
  - Les voitures vont plus vite en ligne droite (stock-car : 268 → 304 km/h en pointe), freinent sur une vraie
    distance (stock-car : 17 m → 31 m de 100 à 0) et tiennent moins en virage (stock-car : 2,36 g → 1,43 g).
  - **Le dévers porte la voiture** : dans un virage relevé, l'inclinaison s'ajoute à l'adhérence, comme en vrai
    (formule du virage relevé avec frottement). Sans ça, les ovales seraient bien trop lents avec une adhérence réelle.
    L'IA et l'aide au freinage en tiennent compte.
  - Arcade et Simulation **ne changent pas** : les sensations que tu connais restent là.
- **Rattrapage de Course rapide** (la voiture du joueur qui gagne jusqu'à 2,5 % de vitesse quand il est loin
  derrière) : il était **actif par défaut et caché**. Il est maintenant **coupé par défaut** pour une nouvelle
  partie, et quand il est actif, le résumé de la course l'affiche (« rattrapage actif »). L'interrupteur existant
  (Course rapide → Règles → Rattrapage) reste là. Une sauvegarde où il était déjà actif le garde.
- **Même graine = même course** : relancer une course avec la même graine rejoue exactement la même course
  (grille, pannes, débris, décisions des commissaires, IA). Invisible en jeu, mais c'est ce qui permet de mesurer
  chaque changement de physique ou d'IA sans que le hasard brouille les résultats.

## Les fiches de réalité (21 catégories)
Dans `js/05m-reel.js` (nouveau), une fiche par discipline : vitesse de pointe, temps de 0 à une vitesse, distance
d'arrêt, adhérence latérale (en g, sans dévers, sur la surface habituelle de la série), masse avec pilote, puissance,
longueur et largeur, et une ligne qui dit **de quelle vraie catégorie on parle** (sans nom de série ni marque, règle du jeu).
Ce sont des ordres de grandeur arrondis tirés des règlements techniques publics et des relevés publiés, pas des
valeurs officielles.

Comment ça marche : `Real.factors(id)` calcule, à partir de la voiture du jeu, les multiplicateurs qui donnent la fiche
(par calcul direct, sans boucle d'essais) ; `Real.apply(car, d)` les applique quand le mode Réaliste est actif
(surcouche de `applyDiscipline`, et dans `reDiscipline` quand une course change de catégorie).

## Le banc de réalité
Nouvel outil `tools/harness/real-bench.js` : pour chaque discipline et chaque mode, il mesure **la vraie voiture du
jeu en course** (avec `carPerf`, pneus à température, piste sèche, sans vent ni aspiration) et la compare à sa fiche.
Tableau complet : [`L2-banc-realite.md`](L2-banc-realite.md).

| Mode | Disciplines avec un écart de plus de 10 % | Pire écart |
|---|---|---|
| Arcade | **21 / 21** | adhérence latérale de +49 % à +218 %, freinage 40 à 60 % trop court |
| Simulation | **21 / 21** | idem (même voiture, réglages à plein effet) |
| **Réaliste** | **0 / 21** | 5 % au plus (temps de 0 à 100 km/h, qui suit la courbe de couple du jeu) |

## Même graine = même course
Nouvel outil `tools/harness/determinism.js` : chaque course est jouée **deux fois avec la même graine** (pilote
automatique, pas fixe), et on compare l'ordre d'arrivée, les meilleurs tours et la position de chaque voiture toutes
les 10 s. Avant ce lot : **0 course identique sur 4**. Après :

| Essai | Courses identiques |
|---|---|
| Avant le lot | 0 / 4 |
| Après, chaque course dans une page neuve (`--fresh=1`) | **10 / 10** (stock-car court et routier, camions sur terre, GT au col, Grand Prix, karting, proto en endurance, rallycross, derby, Indy) |
| Après, les 10 courses à la suite dans la même page | 9 / 10 (voir plus bas) |

### Les causes trouvées (et corrigées)
Ce banc a fait remonter de **vrais défauts de jeu**, pas seulement des questions de hasard :
1. **Les adversaires s'usaient de plus en plus vite course après course** : `AI.make` multipliait l'usure, l'aspiration
   et la solidité des IA par leur coefficient **à partir de la valeur de la course précédente** ; à la 10e course d'une
   session, une IA « fragile » l'était dix fois plus. Les valeurs repartent maintenant de la base à chaque course.
2. **Le tour de référence des commissaires tirait dans le hasard de la course** et décalait la grille : il a son propre tirage.
3. **Le zigzag des IA dépendait de l'heure de jeu absolue** (depuis le lancement du jeu) : il compte depuis le départ.
4. **L'horloge de jeu n'était jamais remise à zéro** : après une heure de jeu, les calculs n'avaient plus les mêmes
   arrondis. Elle repart de 0 à chaque course (avec les minuteries qui en dépendaient : astuces, voyants, aides).
5. **Une voiture replacée sur la grille gardait sa vitesse et ses forces de la course d'avant** pendant la première image.
6. **Le hasard de la simulation** (pannes, débris, cônes, barrières, commissaires, mini-jeu des stands) utilisait le
   hasard du navigateur : il passe par une suite à part tirée de la graine (`Game.srand()`).
   Sur 90 tirages au hasard dans le code, 15 touchaient la course et passent par la graine ; les 75 qui restent ne
   touchent que l'image, le son, l'interface ou les identifiants de sauvegarde (étincelles, fumée, tremblement de
   caméra, confettis, astuce de chargement, graine d'une nouvelle carrière).

## Courses complètes (pilote automatique, 2 tours)
Banc `tools/harness/races.js --max=80 --laps=2` (les 80 premiers couples discipline × circuit, de stock-car à Indy) :

| | Avant le lot (Arcade) | Après (Arcade) | Après (Réaliste) |
|---|---|---|---|
| Courses | 80 | 80 | 80 |
| Erreurs JavaScript | 0 | 0 | 0 |
| Courses non finies | 1 (Hyper au désert, bloquée) | **0** | **0** |
| Abandons d'IA | 6 | 9 | 2 |

**Arcade, avant / après** : même voiture et même physique, mais les meilleurs tours bougent de 2,9 % en moyenne
(écart absolu). Deux raisons, toutes deux attendues :
- à graine égale, la course n'est plus la même (la grille n'est plus décalée par le tour de référence, les pannes et
  débris ont leur propre tirage) ; sur 2 tours, un accrochage ou une neutralisation change le meilleur tour ;
- le défaut n° 1 ci-dessus : dans l'ancien banc (80 courses à la suite), les IA s'abîmaient de plus en plus. L'écart
  médian est nul sur les 40 premières courses (+0,2 % puis +0,5 %) et devient −2,7 % sur les 20 dernières ; la place
  moyenne du pilote automatique passe de 14,7e à 18,4e, parce que les IA ne se dégradent plus au fil de la session.

**Réaliste comparé à Arcade** (meilleur tour, médiane par discipline) : stock-car +15 %, camions +9 %, terre +30 %,
rétro +18 %, hypercar +28 %, late model +19 %, sprint car +23 %, Indy +6 %. C'est l'effet attendu de l'adhérence réelle
(1,4 à 2 g au lieu de 2,3 à 4 g) : les virages se prennent moins vite, les lignes droites un peu plus vite. Exemples :
stock-car sur l'ovale court 22,4 s → 26,4 s, sur le super-ovale 51,7 s → 52,1 s (le dévers compense), sur le routier
58,3 s → 70,7 s ; hypercar au grand circuit d'endurance 99,5 s → 123,0 s.

## Où c'est dans le code
- `js/05m-reel.js` (nouveau, après `05l-ponts.js`) : `REAL` (fiches), `Real.factors / apply / bankK / bankAt / gameSheet`,
  surcouches de `applyDiscipline` et `carPerf` (dévers en Réaliste, `out.bankK`).
- `js/04b-phys.js` : troisième entrée de `PHYS_MODES` (« Réaliste », `real: true`), drapeaux `sim` / `real`, `setPhysMode` accepte 2.
- `js/03-track.js` : `Track.bankAtS(s)` (dévers à une distance donnée, pour que l'IA anticipe).
- `js/10-ai.js` (`speedLimit`, `AI.make`, zigzag), `js/11-assist.js` (`limitAhead`) : vitesse de virage avec dévers en Réaliste ;
  valeurs de base remises à chaque course.
- `js/15-game.js` : `Game.srand()`, suite `simRng` tirée de la graine, horloge remise à 0 dans `startRace`, textes du mode.
- `js/05b-mech.js`, `js/04g-barriers.js`, `js/15z-incidents.js`, `js/15c-rules.js` : hasard de la course par la graine.
- `js/05-car.js` (`place`), `js/15za-joueur.js`, `js/15zk-finitions.js` : remises à zéro.
- `js/15n-race.js` (`reDiscipline`) : retire puis remet les valeurs réelles quand la catégorie change.
- `js/12-save.js` : `phys` va jusqu'à 2 (options, carrière, course rapide) ; rattrapage `cu` à 0 par défaut. Sauvegarde toujours `v:3`.
- `js/14-sound.js`, `js/15i-quick.js`, `js/00c-lang-en-2027.js` : libellés, résumé, traductions anglaises.
- Outils : `tools/harness/real-bench.js`, `tools/harness/determinism.js` (nouveaux) ; `races.js` (`--phys=`),
  `serve.js` (`OVALIA_ROOT` pour mesurer une ancienne version), `ui.js` (survit à une page qui se ferme).

## Vérifié
- **Banc de réalité** : Réaliste 0 / 21 disciplines hors ±10 % (tableau complet dans `L2-banc-realite.md`).
- **Même graine = même course** : 10 / 10 dans une page neuve (20 courses jouées).
- **160 courses complètes** (80 Arcade + 80 Réaliste) : 0 erreur, 0 course non finie.
- **Parcours de tous les menus** (`tools/harness/ui.js --depth=2`, fait pour les lots 1 et 2) : 197 clics depuis
  l'accueil et chaque écran suivant (Histoire, Course rapide, Éditeur, Réglages, plein écran), **0 erreur, 0 bouton sans nom**.
  L'outil tombait quand un clic fermait la page (avant le lot 2, il s'arrêtait dans les Réglages) : il note maintenant
  le chemin et continue.
- **Sauvegarde** : une sauvegarde en Arcade, Simulation ou Réaliste (course rapide et carrière) se recharge avec le
  même mode, sans erreur ; elle reste en version `v:3`.

## Ce que je n'ai pas fait, et pourquoi
- **Arcade et Simulation gardent leurs écarts** (adhérence latérale bien au-dessus du réel, freinages trop courts) :
  c'est voulu. Ce sont les modes que les joueurs connaissent ; les « corriger » aurait changé tout le jeu d'un coup,
  temps de référence, médailles et carrières comprises. Le réalisme est un choix du joueur (mode Réaliste) ; le
  lot 7 (physique v2) rapprochera la Simulation du réel avec un vrai modèle de pneu.
- **Les tailles des voitures ne sont pas corrigées** : 6 catégories ont une longueur ou une largeur de collision à plus
  de 10 % de la vraie (Rétro −11 % en longueur, Grand Prix −14 %, électrique +15 % en largeur, Legends +26 %,
  Derby −13 %, tondeuse +16 %). Ces boîtes suivent les modèles 3D ; les changer sans refaire les modèles ferait
  flotter ou traverser les carrosseries. C'est prévu avec les nouveaux modèles de voitures.
- **Les temps de référence et les médailles ne sont pas recalculés pour le Réaliste** : le tour de référence des
  commissaires l'est (il dépend du mode), mais les médailles des défis et les records gardent les temps d'Arcade.
  Il faudra les recalculer quand la physique v2 (lot 7) sera stable, sinon ce serait à refaire.
- **Le banc « 201 courses »** du plan a été fait en **160 courses complètes** (80 en Arcade, 80 en Réaliste, les
  disciplines de stock-car à Indy) **+ 20 courses jouées deux fois** pour la graine. La machine de test calcule
  l'image sans carte graphique et simule environ une course par minute ; le banc complet reste lançable avec
  `node tools/harness/races.js --max=999`.
- **Une course sur 10 diffère encore quand on enchaîne les courses dans la même page** (GT au col, à partir de 100 s) :
  identique d'une page neuve à l'autre, donc il reste un état qui survit d'une course à la suivante (sans doute dans
  le décor ou les réglages de la course précédente). Je ne l'ai pas trouvé dans ce lot ; le banc le montre, et il sera
  repris au lot 7 (physique v2), qui touche tous ces fichiers.
- **Le pas de simulation variable n'est pas touché** : en jeu réel, la durée d'une image varie, donc deux courses
  jouées « à la main » avec la même graine ne seront pas identiques à la milliseconde. Le banc, lui, joue à pas fixe,
  et c'est ce qui compte pour mesurer. Passer le jeu à pas fixe est prévu au lot 7.

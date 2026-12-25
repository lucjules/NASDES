# Problèmes de conception (chasse du 25 décembre 2026)

Question posée partout : « Est-ce qu'un passionné de cette catégorie trouverait ça normal ? » Méthode en 14 points :
[plan de la recherche](https://claude.ai/artifact/1FeS3nURUyUShJfqJJxZLU). Mesures faites dans le jeu, 24 catégories et 71 circuits.

## Casse le plaisir

| N° | Problème | Preuve | État |
|---|---|---|---|
| 1 | En drift, on ne peut pas drifter | Meilleur angle possible aux commandes : 13° pendant 0,5 s en Arcade, 7° en Réaliste ; les points demandent 14°. Pas de frein à main. L'adversaire, lui, ne glisse qu'à l'image (`driftVis`) et marque 19 090 points | corrigé (lot 1) |
| 2 | Sur la terre, on ne glisse pas non plus en Réaliste | Sprint car 6°, modified 7°, midget 7°, rallycross 8° | corrigé (lot 1) |
| 3 | Rouler à contresens ne provoque rien | 8 catégories essayées, 10 s à contresens : aucun message, aucune règle dans le code | fil « Adapter les règles à chaque sport » |
| 4 | Les mêmes commissaires partout | Foncer dans les autres 30 s : rien en karting ni en tondeuse ; avertissements et pénalités « purgées au prochain arrêt » en drift et en camion monstre, qui n'ont pas d'arrêt ; « pas de dépassement dans la zone » pendant un derby | fil « Adapter les règles à chaque sport » |
| 5 | On attend trop avant de conduire | Course rapide, du chargement au feu vert, sans rien passer : 28 à 63 s (départ lancé : 52 à 63 s) | fait (lot 1) : 9 s au départ arrêté, 25 s au départ lancé |

## Absurde

| N° | Problème | Preuve | État |
|---|---|---|---|
| 6 | Un seul réservoir pour tout le jeu | `FUEL.tank` = 90 L : kart, tondeuse, camion monstre, Grand Prix. La Formule électrique affiche « Carburant 84 L » | corrigé (lot 1) |
| 7 | Le public est à la même distance partout | Premier rang à 28-38 m du bord de la piste sur les 12 lieux mesurés (30 m derrière le mur, fixe dans `04-world.js`) : petit ovale, kartodrome, stade, ville, grand circuit | fil « Rendre chaque lieu crédible » |
| 8 | Le mur suit la piste à distance constante | 57 circuits sur 71 : aucun dégagement plus large au bout des lignes droites ou dans les virages rapides | fil « Rendre chaque lieu crédible » |
| 9 | Le même portique avec feux partout | Pelouse des tondeuses, stade des camions monstres, arène de derby ; bas-côté en asphalte à ligne jaune autour de la terre et de l'herbe | fil « Rendre chaque lieu crédible » |
| 10 | L'écran de stratégie d'une grande équipe partout | Plans à 1 et 2 arrêts en karting, derby, midget ; mélange de carburant et répartition des freins sur une tondeuse | fil « Adapter les règles à chaque sport » |
| 11 | Les mêmes réglages partout, avec les mêmes effets | Appui aérodynamique sur une tondeuse, un kart, une voiture de derby ; effets identiques dans les 6 catégories mesurées | fil « Adapter les règles à chaque sport » |
| 12 | Des Grands Prix sur des circuits trop petits | 14 des 28 circuits font moins de 3,3 km (le plus court : 1,8 km) ; les vrais vont de 3,3 à 7 km | fil du week-end de Grand Prix |
| 13 | Le kart a deux fiches contraires | La fiche décrit un kart à boîte (48 ch, 135 km/h), le jeu lui donne un seul rapport | corrigé (lot 1) : boîte à six rapports |
| 14 | Des qualifications au chrono en derby | Règles « Complet » en course rapide | fil « Adapter les règles à chaque sport » |

## Le test à l'aveugle

La personne avait donné trois repères : le drift, le réservoir du kart, les gradins. Les trois sont ressortis des mesures générales
(n° 1, 6 et 7). Limite : ils étaient connus avant de commencer, le test n'est donc pas complètement aveugle. Pour les gradins, la mesure
est de 28 à 38 m, pas 15.

## Mesures non concluantes

Modes moteur (Puissance, Normal, Économie) : une seule course par mode, écarts dans le bruit. À reprendre avant de conclure.

## Lot 1 : glisse, réservoirs, kart à boîte

**La glisse** (`slideStep`, js/05-car.js). La caisse prend un vrai angle par rapport à la trajectoire (`car.sb`). Le mouvement est calculé
dans l'axe de la trajectoire, puis la caisse est tournée : la voiture reste conduisible à 40° de dérive. Chocs, murs, caméra, traces, fumée,
son et points lisent la vraie caisse. Une vraie perte d'adhérence (`car.vl`) s'ajoute toujours par-dessus.

- Drift, au volant : volant + frein (ou volant à fond gaz ouverts) lance le dérapage. Volant dans le virage : plus d'angle, plus serré.
  Contre-braquage léger : plus large. Contre-braquage franc : la voiture repart de l'autre côté. Gaz coupés, volant droit : elle se remet en ligne.
- Terre (sprint, midget, modified, rallycross, derby, tondeuse, camion monstre) : l'angle vient tout seul avec la charge du virage
  (`SLIDE_DEG`, js/05c-bodies.js), seulement là où le sol est en terre. Les temps au tour ne changent pas.
- L'adversaire de drift glisse pour de vrai et ses points viennent de son vrai angle (avant : une rotation de l'image).
- Trouvé en chemin : la force d'un choc (`car.impact`) ne revenait jamais à zéro. Une seule touchette bloquait le score de drift jusqu'à l'arrivée.

| Meilleur angle tenu | Avant | Après |
|---|---|---|
| Drift | 13° pendant 0,5 s | 36 à 50°, tant qu'on veut |
| Sprint car, midget (Réaliste) | 6 à 7° | 28 à 30° |
| Modified, tondeuse (Réaliste) | 7° | 18 à 22° |

**Les réservoirs** (`FUEL.TANK`, js/04b-phys.js), en litres. Ce sont des ordres de grandeur pris dans les vraies disciplines, pas des fiches
techniques : kart 9, tondeuse 5, derby 20, legends 21, rallycross 25, drift 40, formule régionale 45, midget 60, stock-car et camions 68,
monoplaces d'ovale 70, prototype et camion monstre 75, anciennes et late models 83, hypercar et super-modified 90, sprint car 95,
modified et tourisme 100, GT 120, Grand Prix 145, poids lourds 200. Un plein dure le même temps qu'avant et pèse autant en proportion : l'équilibre des courses
ne bouge pas. Formule électrique : plus aucun carburant affiché ni réglable.

Banc : `node tools/harness/glisse.js`.

### Attente avant de rouler (n° 5)

- Course rapide : la présentation d'avant-course ne se joue en entier que la première fois sur un circuit avec une catégorie, puis une version
  courte. La carrière garde la présentation complète.
- Karts à boîte : départ arrêté sur une grille serrée en quinconce, comme en vrai (`Starts.kartStand`), au lieu d'un tour de lancement.
- Départ lancé : le feu vert tombe au plus tard 14 s après le début du lancement (28 s avant).
- Mesures : 9 s au départ arrêté, 25 s au départ lancé (28 à 63 s avant) ; pas plus d'accrochages dans les 20 secondes qui suivent.

# Problèmes de conception (chasse du 25 décembre 2026)

Question posée partout : « Est-ce qu'un passionné de cette catégorie trouverait ça normal ? » Méthode en 14 points :
[plan de la recherche](https://claude.ai/artifact/1FeS3nURUyUShJfqJJxZLU). Mesures faites dans le jeu, 24 catégories et 71 circuits.

## Casse le plaisir

| N° | Problème | Preuve | État |
|---|---|---|---|
| 1 | En drift, on ne peut pas drifter | Meilleur angle possible aux commandes : 13° pendant 0,5 s en Arcade, 7° en Réaliste ; les points demandent 14°. Pas de frein à main. L'adversaire, lui, ne glisse qu'à l'image (`driftVis`) et marque 19 090 points | à faire |
| 2 | Sur la terre, on ne glisse pas non plus en Réaliste | Sprint car 6°, modified 7°, midget 7°, rallycross 8° | à faire |
| 3 | Rouler à contresens ne provoque rien | 8 catégories essayées, 10 s à contresens : aucun message, aucune règle dans le code | à faire |
| 4 | Les mêmes commissaires partout | Foncer dans les autres 30 s : rien en karting ni en tondeuse ; avertissements et pénalités « purgées au prochain arrêt » en drift et en camion monstre, qui n'ont pas d'arrêt ; « pas de dépassement dans la zone » pendant un derby | à faire |
| 5 | On attend trop avant de conduire | Course rapide, du chargement au feu vert, sans rien passer : 28 à 63 s (départ lancé : 52 à 63 s) | à faire |

## Absurde

| N° | Problème | Preuve | État |
|---|---|---|---|
| 6 | Un seul réservoir pour tout le jeu | `FUEL.tank` = 90 L : kart, tondeuse, camion monstre, Grand Prix. La Formule électrique affiche « Carburant 84 L » | à faire |
| 7 | Le public est à la même distance partout | Premier rang à 28-38 m du bord de la piste sur les 12 lieux mesurés (30 m derrière le mur, fixe dans `04-world.js`) : petit ovale, kartodrome, stade, ville, grand circuit | à faire |
| 8 | Le mur suit la piste à distance constante | 57 circuits sur 71 : aucun dégagement plus large au bout des lignes droites ou dans les virages rapides | à faire |
| 9 | Le même portique avec feux partout | Pelouse des tondeuses, stade des camions monstres, arène de derby ; bas-côté en asphalte à ligne jaune autour de la terre et de l'herbe | à faire |
| 10 | L'écran de stratégie d'une grande équipe partout | Plans à 1 et 2 arrêts en karting, derby, midget ; mélange de carburant et répartition des freins sur une tondeuse | à faire |
| 11 | Les mêmes réglages partout, avec les mêmes effets | Appui aérodynamique sur une tondeuse, un kart, une voiture de derby ; effets identiques dans les 6 catégories mesurées | à faire |
| 12 | Des Grands Prix sur des circuits trop petits | 14 des 28 circuits font moins de 3,3 km (le plus court : 1,8 km) ; les vrais vont de 3,3 à 7 km | à faire (Grand Prix) |
| 13 | Le kart a deux fiches contraires | La fiche décrit un kart à boîte (48 ch, 135 km/h), le jeu lui donne un seul rapport | à faire |
| 14 | Des qualifications au chrono en derby | Règles « Complet » en course rapide | à faire |

## Le test à l'aveugle

La personne avait donné trois repères : le drift, le réservoir du kart, les gradins. Les trois sont ressortis des mesures générales
(n° 1, 6 et 7). Limite : ils étaient connus avant de commencer, le test n'est donc pas complètement aveugle. Pour les gradins, la mesure
est de 28 à 38 m, pas 15.

## Mesures non concluantes

Modes moteur (Puissance, Normal, Économie) : une seule course par mode, écarts dans le bruit. À reprendre avant de conclure.

# Les modes de Course rapide

Code : `js/15zzzi-kartfun.js` (Kart fun), `js/15zzzh-modes4.js` (Élimination, Duels), `js/15w-modes3.js` (championnat, semaine), `js/15i-quick.js` (l'écran). Banc : `node tools/harness/modes.js --out=/tmp/modes`.

## Le menu

Six onglets : Course, Kart fun, Survie et duels, Contre-la-montre, Championnat, Défis. Élimination et Duels partagent un onglet ; « Défi du jour » et « Défis de la semaine » aussi. Un nouveau mode ne doit pas allonger la rangée.

## Kart fun

Inspiré des jeux de kart de Roblox. Le karting de carrière n'en change pas.

- **Course** : 12 karts, environ 3 minutes, départ 8e, sur les kartodromes. Ni dégâts, ni usure, ni arrêt.
- **Dérapage** : freine en tournant (clavier, manette ou écran tactile : aucune touche en plus). La jauge passe au bleu, à l'orange puis au violet ; relâche le frein et le turbo part (0,7, 1,15 ou 1,7 s). Un mur ou l'herbe fait tout perdre.
- **Tapis de turbo** : jusqu'à 5 par tour, plus un dans chaque raccourci.
- **Raccourcis** : jusqu'à 3 par tour. La ligne de pneus s'écarte à l'intérieur du virage, le sol est en terre, un panneau jaune l'annonce. Gain mesuré : 0,1 à 0,35 s chacun.
- **Adversaires** : ils dérapent aussi ; les plus forts ont plus souvent le turbo. Sans déraper, on perd environ 3 s par tour sur un joueur qui dérape bien.
- **Étoiles** : 3 pour la victoire, 2 sur le podium, 1 sinon, 0 en cas d'abandon. Elles débloquent 5 karts et 5 tenues (paliers dans `FUN`). Aucun kart ne va plus vite.

Pièges :

- `KartFun.layout()` calcule raccourcis et tapis depuis `segs` ; `Barriers.build` lit `KartFun.widen`, `stepCar` lit `KartFun.lane`. Le circuit est reconstruit en entrant dans le mode et en en sortant (`pitKey`).
- Un objet du décor posé sur la ligne de pneus doit tester `KartFun.widen`, sinon il reste au milieu du raccourci.
- Un maillage du décor à couleurs simples doit porter `userData.plain`, sinon le rendu y colle les matières du sol et l'ombrage échoue.
- L'angle du dérapage (`fyw`) est pour l'image : la physique garde le cap réel du kart.
- `Save.meta.fun` n'est écrit qu'après une première course ou un choix.

## Élimination

- 8, 12 ou 20 voitures (moins si la catégorie en a moins). Tu pars au milieu.
- La première élimination tombe à 45 s, puis une toutes les 25 s : la dernière voiture ralentit sur le bord et quitte la piste. La dernière en piste gagne. À 12 voitures : environ 5 minutes.
- En haut de l'écran : le temps qui reste et qui est dernier. C'est rouge si c'est toi, avec un bip par seconde sur les cinq dernières. Aucun autre message.
- Une voiture détruite compte comme éliminée.

## Duels

- Tournoi à huit, un contre un, départ arrêté côte à côte : quart, demi, finale. Un duel dure environ 100 s ; un duel perdu et c'est fini.
- L'adversaire est plus fort à chaque tour. Les voitures sont identiques.
- Le tournoi est gardé : l'onglet Duels montre le tableau et reprend où tu en étais.
- Un duel ne compte ni comme victoire ni comme podium dans les statistiques.

## Règles communes

- Pas d'arrêt aux stands, ni usure, ni drapeau jaune, ni rattrapage. Niveau, météo, heure, dégâts et conduite : « Plus d'options ».
- Toutes les catégories, sauf derby et drift, qui ont déjà leur façon de gagner. Pas de tour joker en rallycross, une seule classe en endurance.

## Comment ça marche

`Game.qm` (`{ id: 'elim' }` ou `{ id: 'duel', r, foe }`) dit quel mode tourne ; ce n'est pas un « mode spécial » (`Game.special` reste vide). `Save.quick.last` est remplacé le temps de la course et `Game.m3Restore` le remet.

## Corrigé au passage

- Fermer le jeu pendant une course de championnat ou en ligne gardait les réglages de cette course dans Course rapide.
- Entrée sur les résultats du championnat pouvait relancer la même manche au lieu de la suivante.

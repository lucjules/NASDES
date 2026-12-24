# Les modes de Course rapide

Code : `js/15zzzh-modes4.js` (Élimination, Duels), `js/15w-modes3.js` (championnat, semaine), `js/15i-quick.js` (l'écran). Banc : `node tools/harness/modes.js --out=/tmp/modes`.

## Le menu

Six onglets : Course, Élimination, Duels, Contre-la-montre, Championnat, Défis. « Défi du jour » et « Défis de la semaine » sont réunis dans Défis (Aujourd'hui, Cette semaine) : deux modes de plus, un seul onglet de plus.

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

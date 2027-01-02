# Les modes de Course rapide

Code : `js/15zzzi1-moteur-fun.js` (base commune du fun, voir `docs/MOTEUR-FUN.md`), `js/15zzzi-kartfun.js` (Kart fun), `js/15zzzh-modes4.js` (Élimination, Duels), `js/15w-modes3.js` (championnat, semaine), `js/15i-quick.js` (l'écran). Banc : `node tools/harness/modes.js --out=/tmp/modes`.

## Le menu

Six onglets : Course, Kart fun, Survie et duels, Contre-la-montre, Championnat, Défis. Élimination et Duels partagent un onglet ; « Défi du jour » et « Défis de la semaine » aussi. Un nouveau mode ne doit pas allonger la rangée.

## Course fun et ballons à crever

Toutes les voitures, des objets, des pouvoirs, des tremplins, trois vitesses, et les arènes : tout est dans `docs/MOTEUR-FUN.md`.

## Kart fun

Inspiré des jeux de kart de Roblox. Le karting de carrière n'en change pas.

- **Course** : 12 karts, environ 3 minutes, départ 8e, sur les kartodromes. Ni dégâts, ni usure, ni arrêt.
- **Dérapage** : freine en tournant (clavier, manette ou écran tactile : aucune touche en plus). La jauge passe au bleu, à l'orange puis au violet ; relâche le frein et le turbo part (0,7, 1,15 ou 1,7 s) ; relâché dans la zone dorée, juste après un palier, il est parfait et dure plus longtemps. Un mur ou l'herbe fait tout perdre.
- **Tapis de turbo** : jusqu'à 5 par tour, plus un dans chaque raccourci.
- **Raccourcis** : jusqu'à 3 par tour. La ligne de pneus s'écarte à l'intérieur du virage, le sol est en terre, un panneau jaune l'annonce. Gain mesuré : 0,1 à 0,35 s chacun.
- **Adversaires** : ils dérapent aussi ; les plus forts ont plus souvent le turbo. Sans déraper, on perd environ 3 s par tour sur un joueur qui dérape bien.
- **Objets** : 21, et **atelier** : châssis, roues et moteur à assembler. Détail et mesures : `docs/MOTEUR-FUN.md`.
- **Étoiles** : 3 pour la victoire, 2 sur le podium, 1 sinon, 0 en cas d'abandon. Elles vont dans la bourse commune du jeu et achètent 5 karts et 5 tenues (prix dans `FUN`). Aucun kart acheté ne va plus vite : seules les pièces de l'atelier, gratuites, changent la conduite.

Pièges :

- `KartFun.layout()` calcule raccourcis et tapis depuis `segs` ; `Barriers.build` lit `KartFun.widen`, `stepCar` lit `KartFun.lane`. Le circuit est reconstruit en entrant dans le mode et en en sortant (`pitKey`).
- Un objet du décor posé sur la ligne de pneus doit tester `KartFun.widen`, sinon il reste au milieu du raccourci.
- Un maillage du décor à couleurs simples doit porter `userData.plain`, sinon le rendu y colle les matières du sol et l'ombrage échoue.
- L'angle du dérapage (`fyw`) est pour l'image : la physique garde le cap réel du kart.
- `Save.meta.fun` n'est écrit qu'après une première course ou un choix.

### En ligne

- L'hôte ouvre « Modifier la course » et choisit le mode « Kart fun » : la catégorie, la durée, les dégâts et la conduite sont alors fixés. Le championnat en 3 ou 5 manches marche aussi. Les étoiles comptent comme hors ligne ([`ETOILES-ET-NIVEAU.md`](ETOILES-ET-NIVEAU.md)).
- `NetRoom.cfg.fun` porte le choix, `Game.netFun` le garde pendant la course (`Game.qm` reste vide), et `KartFun.active()` répond pour les deux.
- Chaque position envoyée dit aussi si le kart dérape et s'il a le turbo (trois drapeaux de `NetCodec`) ; le kart et la tenue voyagent avec la peinture (`fk`). `NET_VER` est passé à 5.
- Anti-triche : l'arbitre permet la pointe du turbo seulement quand le turbo est annoncé, et 2,5 s après. Mesuré avec un pilote qui dérape partout et coupe par les raccourcis : jamais signalé ; pointe +30 %, téléportation et jeu accéléré : disqualifiés.
- Limite : un tricheur qui annonce un turbo permanent passe l'arbitre. Le verrou et l'empreinte, chez lui, voient les fonctions et les réglages changés, pas ce compteur.
- Banc : `node tools/harness/modes.js --only=net`.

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

## Soirée en salle

- Même onglet que Kart fun, deux boutons en haut du panneau. Essais, manche 1, manche 2, finale : environ dix minutes. Détail : `docs/SALLES.md`.

## Règles communes

- Pas d'arrêt aux stands, ni usure, ni drapeau jaune, ni rattrapage. Niveau, météo, heure, dégâts et conduite : « Plus d'options ».
- Toutes les catégories, sauf derby et drift, qui ont déjà leur façon de gagner. Pas de tour joker en rallycross, une seule classe en endurance.

## Comment ça marche

`Game.qm` (`{ id: 'elim' }` ou `{ id: 'duel', r, foe }`) dit quel mode tourne ; ce n'est pas un « mode spécial » (`Game.special` reste vide). `Save.quick.last` est remplacé le temps de la course et `Game.m3Restore` le remet.

## Corrigé au passage

- Fermer le jeu pendant une course de championnat ou en ligne gardait les réglages de cette course dans Course rapide.
- Entrée sur les résultats du championnat pouvait relancer la même manche au lieu de la suivante.

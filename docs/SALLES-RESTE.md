# Kart en salle : ce qui reste (pause du 27 décembre 2026)

Branche `claude/project-thread-evzbdw`, pull request 164 (brouillon). Lots 18, 19 et 20 du plan de refonte.

## Lot 18, un étage : codé, à mettre en ligne

But : « On se sent enfermé dans une salle, et la caméra ne touche jamais le toit ».

1. Prendre `main`, lancer `statique`, `salles`, `plafonds --circuits=halle,cinema`, lire « Tout passe » sur GitHub, passer la pull request en prête, fusionner, vérifier la publication.
2. Pas essayé : une course en ligne dans une salle, un vrai téléphone. Au Vieux Cinéma, le premier virage bouchonne au premier tour (essayer 8 karts au lieu de 9).
3. Prévu au plan, pas fait : accueil avec casque et combinaison prêtés, écho du son, scène au comptoir. Aujourd'hui, un ticket à l'écran suffit.

## Lot 19, deux étages : rien dans le code, tracés prêts

But : « Vingt tours sans changer d'étage par erreur, et les 79 circuits du jeu inchangés ». Pull request à part, après le lot 18.

- Hauteurs : `d.niveaux = [[segment, part, h], …]`, droites entre les points puis moyenne glissante d'environ 14 m, dans `buildElev` (`js/03-track.js`). Rampe : environ 45 m pour monter de 4,50 m.
- Rester à son étage : avec `d.etages`, la recherche près de l'indice (`farFromHint`) garde 25 m de marge au lieu de 150. Sans `d.etages`, aucun calcul ne change.
- Les appels à `Track.project` sans indice doivent tenir compte de la hauteur : `06-fx.js`, `05b-mech.js`, `15z-incidents.js`, `04g-barriers.js`, `15zzv-salon.js`, `15i-quick.js`.
- Deux karts l'un au-dessus de l'autre ne se touchent pas, chez les adversaires non plus. Mini-carte : un dessin par étage (`14-sound.js`). Dalle avec un dessous. `libre(x, z, r, a, b)` connaît déjà la hauteur.
- Banc : vingt tours par salle, et l'empreinte des 79 circuits comparée à `main`.

**Parking Moins-Deux** (589 m, 119 × 62 m) : plafond bas, piliers, néons, on entend les autres sans les voir. Étage du bas : segments 0 à 8 ; hélice de 540° (segment 9) qui monte d'environ 4,8 m ; étage du haut : 10 à 18 ; le dernier virage de 180° redescend. Dalle limitée à x ≤ 86.

```js
[['S',70],['A',90,9,0],['S',2],['A',90,9,0],['S',38],['A',-90,9,0],['S',2.5],['A',-90,9,0],['S',64],['A',540,11,0],['S',66],['A',90,9,0],['S',1.5],['A',90,9,0],['S',30],['A',-90,9,0],['S',1],['A',-90,9,0],['S',60],['A',180,12,0]]
```

**Usine Haute** (425 m, 120 × 46 m) : passerelle au-dessus des machines, on voit son rival en dessous. La rampe monte sur le segment 8 (`['S', 40]`), la passerelle croise le bas vers x = 100.

```js
[['S',84],['A',90,9,0],['S',6],['A',90,9,0],['S',22],['A',-90,9,0],['S',4],['A',-90,9,0],['S',40],['A',-90,9,0],['S',16],['A',-90,9,0],['S',60],['A',-90,9,0],['S',8],['A',90,9,0],['S',22],['A',90,11,0],['S',18],['A',90,9,0]]
```

## Lot 20, variété : rien dans le code, tracés prêts

But : « Deux salles ou deux karts ne se conduisent pas pareil ».

**Grande Serre** (372 m, 118 × 64 m) : toit de verre, plantes, lumière du jour ; la pluie tape sur le toit, la piste reste sèche.

```js
[['S',81.229],['A',70.71,18,0],['S',20.043],['A',68.689,14,0],['S',9.495],['A',107.768,13,0],['S',17.879],['A',-46.129,13,0],['S',4.943],['A',-102.291,14,0],['S',4.471],['A',-48.036,10,0],['S',4.977],['A',129.289,9,0],['S',10.139],['A',100.62,14,0],['S',5.223],['A',-82.185,12,0],['S',7.625],['A',71.565,10,0],['S',4.792],['A',90,12,0]]
```

**Hangar Ouvert** (410 m, 124 × 76 m) : la piste sort (x > 70) puis rentre ; sous la pluie, la moitié du tour est mouillée, d'où un choix de pneus. Pont à x = 24, 6 m au-dessus de la ligne de départ. Fiche `salle.ouvert: true` (déjà lue par `dryOnly`) ; reste l'humidité selon l'endroit.

```js
[['S',103],['A',90,12,0],['S',24],['A',90,14,0],['S',4],['A',90,12,0],['S',5],['A',-90,11,0],['S',25],['A',-90,10,0],['S',14],['A',90,10,0],['S',4],['A',90,10,0],['S',56],['A',-90,10,0],['S',5],['A',-90,9,0],['S',2],['A',-90,9,0]]
```

- Karts à ajouter dans `EPOQUES.kart` (`js/05y-epoques.js`) et `KARTS` (`js/05t-kart.js`) : mini-kart enfant (dehors, 50 km/h, le tout premier de la carrière) ; kart d'endurance (lourd, solide, relais de pilotes, dehors et en salle : `indoor: true`).
- Carrière : l'hiver, trois soirées facultatives entre deux saisons (un peu d'argent) ; battre le record d'une salle amène un recruteur ; « La Nuit des Deux Étages », sur invitation, équipes de trois, deux heures ramenées à vingt minutes (voir le lot des épreuves sur invitation). Les salles restent hors du calendrier de championnat.

## Pièges

- Ne pas mettre une salle dans `D.base` : le défi du jour, la semaine et les coupes changeraient de tirage.
- Une salle n'a pas de classement du monde (`planchers.js` et `arrivees-en-ligne.js` l'ignorent).
- Un kart n'est pas une époque : `Epoques.kinds('kart')`, et `Epoques.ages` faux.
- Angle positif = gauche. La ligne de départ est au milieu de la première droite.
- `plafonds.js` compte tout saut de hauteur : en salle, il roule à 12 et 22 m/s.

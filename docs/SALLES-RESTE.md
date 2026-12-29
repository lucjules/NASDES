# Kart en salle : ce qui reste

Lot 20 du plan de refonte. Les lots 18 et 19 sont finis.

## Lot 18, un étage : fini

Accueil avec casque prêté, écho, scène au comptoir, premier virage du Vieux Cinéma redessiné, course en ligne en salle au banc. Détail : `SALLES.md`.
Pas essayé : un vrai téléphone.

## Lot 19, deux étages : fini

Parking Moins-Deux et Usine Haute. Détail : `SALLES.md`, partie « Deux étages ».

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

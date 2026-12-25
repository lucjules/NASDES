# Qualifications de Grand Prix

## Ce que le joueur fait

Chaque partie commence au garage. La retransmission suit les voitures en piste pendant que tu choisis :

- **ton train de pneus**, dans un stock limité (5 tendres, 2 moyens, 2 durs, et les pneus pluie s'il pleut) ;
- **le moment de sortir** : nombre de voitures en piste, temps qu'il reste pour lancer un tour ;
- **attendre plus vite** : le temps avance jusqu'à huit fois plus vite.

`RENTRER` (ou la touche des stands) ramène au garage à tout moment. Après un accident, l'équipe répare et tu peux ressortir. Si une voiture arrive, le feu de sortie reste rouge quelques secondes.

Les adversaires sortent deux fois : une fois pour assurer, une fois vers la fin.

## Le stock suit jusqu'à la course

Un train utilisé garde son usure. Sur l'écran des résultats, on choisit la gomme du départ parmi ce qui reste, et les arrêts aux stands prennent dans le même stock. Sans qualifications, il n'y a pas de stock et tous les trains sont neufs.

## Selon l'époque (`rules` dans `js/05y-epoques.js`)

| `qualy` | Déroulement |
| --- | --- |
| `time` | une seule séance, le meilleur tour compte |
| `solo` | un tour chacun, seul en piste |
| `ko` | Q1, Q2, Q3 |

Les week-ends sprint (`sprint`) et les points de la course (`pts`) viennent aussi de l'époque. En sprint, les parties s'appellent SQ1, SQ2, SQ3, sont plus courtes et ont leur propre stock.

## Code

`js/15zzy-qualifs.js` (garage : `toGarage`, `out`, `garageTick`, `drawGarage`), `js/05z-trains.js` (stock), `js/15zze-weekend.js` (époque). Banc : `tools/harness/qualifs.js`, partie G.

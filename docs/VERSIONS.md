# Versions d'un circuit

Code : `js/05se-versions.js` (circuits), `js/02c-miroir.js` (image). Banc : `node tools/harness/versions.js`.

## Ce que voit le joueur

| Version | Ce qui change | Quand |
|---|---|---|
| À l'endroit | rien | toujours |
| À l'envers | même circuit, parcouru dans l'autre sens | toujours |
| Miroir | gauche et droite échangées | après une victoire sur ce circuit |
| À l'envers et en miroir | les deux | après une victoire sur ce circuit |

Une victoire compte dans une course rapide ou une course de carrière, dans n'importe quelle version du circuit. En ligne, elle ne compte pas.
Records, fantômes et meilleurs temps sont séparés pour chaque version. Les classements du monde ne prennent que la version d'origine.

## Sur quels circuits

- **À l'envers : les 87 circuits**, salles de kart comprises. Une course d'essai a été courue à l'envers sur chacun d'eux, jusqu'à l'arrivée.
- **Miroir : 67 circuits.** Sur les 20 autres, le tour est le même dans les deux sens : miroir et sens inverse donnent la même piste, seul « À l'envers » est proposé.
  Ovales identiques dans les deux sens : `short inter super roval dirt eight fnight dirtlong giant paper oldcon interc lawn bowl brique derbyarena stadium derbyneige dirt3 dirt4`.
- Les circuits créés dans l'éditeur n'ont pas de versions.

## Comment c'est fait

- `TRACKS.road_inv`, `road_mir`, `road_invmir` : vraies définitions, calculées à la demande, non énumérables (aucune liste ne s'allonge). `def.lieuId` ou `Track.lieuId` donne le circuit d'origine : **tout code qui teste un lieu par son nom lit `Track.lieuId`, jamais `Track.def.id`**.
- **Miroir** : rien ne change dans les calculs, c'est l'image qui est retournée (`body.miroir #stage canvas`). Commandes, sons, radio, flèches et carte passent par `Miroir.s` (−1 si l'image est retournée).
- **Sens inverse** : la boucle est relue depuis la ligne dans l'autre sens puis symétrisée, pour que les stands restent à gauche dans les calculs. L'image retournée redonne le vrai circuit.
- **Nouveau panneau, écran ou numéro dessiné sur une toile** : `Miroir.face(toile)`, ou `Miroir.suivi(toile, texture)` si elle sert à plusieurs courses, sinon son texte est à l'envers.
- **Nouveau repère de décor** en segments : `Versions.S(segment, part)` ; en mètres : `Versions.pt(x, z)`.
- Rétroviseur : les textes y sont à l'envers, comme dans un vrai.
- Sauts (`Track.sauts`) : l'IA sait qu'on ne freine pas en l'air et freine avant la bosse, dans les deux sens.

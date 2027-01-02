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

## Les tracés

| Tracé | Ce qui change | Circuits |
|---|---|---|
| Petit | on coupe à travers, ou droites d'ovale plus courtes | 50 |
| Grand | un détour de plus, ou droites d'ovale plus longues | 55 |
| Avec chicane | une chicane dans la plus longue droite (pas celle des stands) | 56 |
| Sans chicane | un passage tortueux remplacé par une route presque droite | 44 |

74 circuits ont au moins un tracé de plus. Chacun se court aussi à l'envers et en miroir, avec ses propres records.

**Pas de tracé de plus, 13 circuits :**
- les 6 salles de kart (`halle cinema parking usine serre hangar`) : le bâtiment entoure la piste, il n'y a pas la place ;
- les arènes et le pré (`derbyarena derbyneige stadium lawn`) : on y tourne dans une enceinte fermée ;
- `eight` : le croisement est tout le circuit, et il est au milieu ;
- `rx2` et `rx5` : tour joker, saut et zones de terre prennent tout le tour.

## Les surfaces

Neige, glace, boue, sable, gravier, herbe : toute la route change de sol, pour **toutes les catégories**. À choisir dans l'écran Circuit (« Surface »), avec n'importe quel tracé et n'importe quel sens ; records séparés.

| Sol | Adhérence (asphalte 1) | Ce qu'on sent |
|---|---|---|
| Gravier | 0,74 | secousses, glisse un peu |
| Herbe | 0,68 | ralentit un peu |
| Sable | 0,66 | ralentit, glisse |
| Neige | 0,64 | glisse en douceur, paysage blanc, pas de pluie |
| Boue | 0,60 | freine la voiture, glisse beaucoup |
| Glace | 0,54 | presque rien ne tient, paysage blanc, pas de pluie |

- Circuits déjà gelés : neige seulement. Pas d'herbe en ville ni au port. Aucune surface de plus dans les 6 salles ni au Stade des Titans (sol fixe).
- Les pneus suivent : cloutés sur neige et glace, pneus terre ailleurs.

## Comment c'est fait

- `TRACKS.road_inv`, `road_mir`, `road_invmir` : vraies définitions, calculées à la demande, non énumérables (aucune liste ne s'allonge). `def.lieuId` ou `Track.lieuId` donne le circuit d'origine : **tout code qui teste un lieu par son nom lit `Track.lieuId`, jamais `Track.def.id`**.
- **Miroir** : rien ne change dans les calculs, c'est l'image qui est retournée (`body.miroir #stage canvas`). Commandes, sons, radio, flèches et carte passent par `Miroir.s` (−1 si l'image est retournée).
- **Sens inverse** : la boucle est relue depuis la ligne dans l'autre sens puis symétrisée, pour que les stands restent à gauche dans les calculs. L'image retournée redonne le vrai circuit.
- **Nouveau panneau, écran ou numéro dessiné sur une toile** : `Miroir.face(toile)`, ou `Miroir.suivi(toile, texture)` si elle sert à plusieurs courses, sinon son texte est à l'envers.
- **Nouveau repère de décor** en segments : `Versions.S(segment, part)` ; en mètres : `Versions.pt(x, z)`.
- Rétroviseur : les textes y sont à l'envers, comme dans un vrai.
- **Tracés** : `js/05sd-traces.js`, écrit par `node tools/audit/traces.js --ecrire` (ne pas le corriger à la main). L'outil cherche une liaison « virage, droite, virage » entre deux droites, loin des stands, des tunnels, des ponts, de l'eau et des villes ; `--svg=fichier.html` dessine tout.
- Un circuit modifié ou ajouté : relancer l'outil, puis `node tools/harness/versions.js`.
- Sauts (`Track.sauts`) : l'IA sait qu'on ne freine pas en l'air et freine avant la bosse, dans les deux sens.
- Décor rangé par numéro de segment (`Track.segRange`, `rails.zones`) : `Versions.seg` donne le bon numéro dans une version, sinon le décor tombe au mauvais virage.
- Contrôle des décors sur tous les tracés : `node tools/harness/route.js --circuits=traces` (et `--sens=inv`).
- **Surfaces** : table `SOLS` (05se-versions.js). L'adhérence passe par `def.gripK`, que lisent la conduite, l'IA et les temps prévus ; le reste (freinage, résistance, secousses, glisse) par `Track.solAt`, lu par `stepCar`. Couleurs : `def.asph` et `def.pal`. Nouveau sol : une ligne de plus dans `SOLS`.

## Les médailles

Chaque version de chaque circuit a ses quatre médailles en contre-la-montre : bronze, argent, or et platine. Une médaille gagnée à l'endroit ne compte pas à l'envers, ni sur la neige.

- Temps à battre : le tour de référence de la catégorie (`lapReal`, qui tient compte du tracé, du sol et de la conduite choisie) multiplié par 1,09, 1,04, 1,01 et 0,98 (`TT_K`, 15c-rules.js).
- Sur chaque surface, le temps est mesuré en piste, catégorie par catégorie et circuit par circuit (`js/05zu-sols.js`, écrit par `node tools/audit/sols-vrais.js --ecrire` ; à relancer après `tours-vrais.js` quand la conduite ou une surface change). L'adhérence seule ne suffit pas : la boue freine aussi, et bien plus un camion qu'une monoplace.
- Le platine demande de tourner 2 % plus vite que le pilote de référence, l'or 1 % moins vite.
- Au passage de la ligne, un record dit la médaille gagnée et ce qui manque pour la suivante. Dans le menu, une pastille marque chaque version où tu as une médaille.
- Le jeu garde 600 temps, et les 40 derniers fantômes (avant : 40 temps en tout, le plus ancien était perdu).
- Défi de la semaine et classements : toujours trois médailles, les appareils des autres joueurs ne connaissent pas le platine.

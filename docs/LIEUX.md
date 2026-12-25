# Les lieux : à chaque type de circuit ses distances et ses équipements

Avant, un kartodrome, un petit ovale, une rue et un grand circuit avaient tous la même chose : public à 30 m derrière le mur (28 à 38 m
mesurés), portique de béton à cinq feux, mur de béton à grillage, ligne jaune au bord. Même les tondeuses.

Tout est dans une seule table : `js/02b-lieux.js`. Le genre du lieu est déduit du circuit (thème, longueur, surface, sens des virages).

| Genre | Recul du public | Rangs (principale / autres) | Départ | Mur | Grillage | Ligne jaune |
|---|---|---|---|---|---|---|
| Grand circuit routier | 12 m | 9 / 5 | portique en dur | béton | partout | non |
| Circuit de campagne | 13 m | 8 / 5 | portique en dur | béton | devant le public | non |
| Grand ovale | 8 m | 9 / 5 | nacelle du starter | béton | partout | oui |
| Petit ovale | 4,5 m | 9 / 5 | nacelle du starter | béton | partout | oui |
| Ovale de terre, foire | 5,5 m | 7 ou 8 / 4 ou 5 | nacelle du starter | béton | partout | non |
| Rue | 4,5 m | 7 / 5 | portique en treillis | béton | partout | non |
| Kartodrome | 5 m | 3 à 6 | petite arche en tube | muret | non | non |
| Rallycross | 9 m | 5 / 4 | portique en treillis | béton | devant le public | non |
| Glace | 7 m | 4 / 3 | arche gonflable | congère | non | non |
| Drift | 9,5 m | 6 / 4 | portique en treillis | béton | devant le public | non |
| Arène, stade | 3,5 m | 9 / 5 | nom du lieu seul | béton | partout | non |
| Pelouse (tondeuses) | 3,5 m | 3 / 2 | banderole sur deux poteaux | clôture en bois | non | non |

Le recul est la distance entre le mur et le premier rang.

## Ce que lit le reste du jeu

- `Track.lieu` : la fiche du lieu. `Track.standGap` : le recul. `Track.standLat` : position du premier rang.
- `Track.stands` : `[début, fin, rangs, principale]`. **Ne jamais réécrire 30 m** dans un décor : prendre `Track.standGap` ou `Track.standLat`.
- `js/04k-depart.js` dessine la ligne de départ. Ses poteaux sont derrière le mur et entre la piste et la voie des stands (avant, un poteau
  se dressait dans la voie sur les circuits étroits).
- Ovales : dans un virage relevé, le premier rang part du haut du mur. Avant, le mur cachait tout le public.
- Le bord d'un toit de tribune reste à plus de 4 m de la piste (`TOIT`, `js/04h-tribunes.js`).
- En ville et au port, il y a des immeubles derrière les tribunes (`cityBlocks`, `js/05h-tracks3.js`).
- Les rochers et objets d'un lieu ne tombent plus dans une tribune (`clear`, `js/05h-tracks3.js`).
- Caméras de télévision : le poste bas tient entre le mur et le premier rang, le poste haut passe au-dessus du toit (`js/15zk-finitions.js`).

## Ajouter un lieu

Un nouveau circuit prend la fiche de son genre. Pour un cas à part, ajouter une ligne dans `ID` (`js/02b-lieux.js`).
`zones` place les tribunes à la main.

## Contrôle

`node tools/audit/tribunes.js --quality=4` (emprise et types, tous les circuits) et `node tools/harness/public.js`.

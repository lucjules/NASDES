# Le kart en salle

Demande du 27 décembre 2026 : « il n'y a pas du tout de kart intérieur. Il faudrait du kart intérieur sur un étage, peut-être 2 étages. »
Code : `js/05sb-salles.js` (lieux), `js/15zzzk-soiree.js` (soirée), `js/15zzzl-comptoir.js` (accueil et comptoir), `js/05t-kart.js` et `js/05y-epoques.js` (kart électrique).

## Les salles

| Salle | Longueur | Ce qu'elle a de particulier |
|---|---|---|
| Halle aux Palettes | 430 m | Entrepôt, béton lissé qui glisse un peu (`gripK`), rayonnages au bord, retour en lacets entre les palettes |
| Le Vieux Cinéma | 429 m | En pente : départ sur la scène, premier virage à angle droit, plongée dans l'orchestre, longue allée du fond en haut, retour en lacets entre les fauteuils |

- On les trouve dans Course rapide (Karting), Kart fun, écran partagé, contre-la-montre, en ligne et dans la soirée.
- Elles ne sont pas tirées au sort par le défi du jour, la semaine ni les coupes (`D.base`, `js/15x-editor.js`) : les tirages d'avant ne changent pas.
- Pas de classement du monde : le record reste sur l'appareil, au mur de la salle.
- Ni pluie ni vent (`dryOnly`, `js/05c-bodies.js`).

## Le kart de la salle

Location électrique : 70 km/h, départ vif, une batterie, un pare-chocs tout autour (il ne perd pas de pièces). En Kart fun, on garde le kart de Kart fun.

## La soirée

1. L'accueil : au comptoir de la salle, on te prête un casque et une combinaison, et on te dit quel kart tu as tiré. Huit secondes, ou un appui.
2. Essais : le meilleur tour donne la grille de la manche 1.
3. Manche 1, puis manche 2 avec la grille à l'envers.
4. Finale : grille aux points, lumières baissées. Il reste les rubans des protections, l'écran des temps et la lueur sous les karts.
5. Le comptoir : les lumières se rallument, la caisse imprime ton ticket, les trois premiers trinquent, et une photo est prise si le record est tombé.
   Le ticket (tes trois temps, ta place, le record) reste sur l'écran des résultats.

À chaque départ, le kart est tiré au sort (`SOIR_KARTS`) : une qualité, un défaut. Après un choc qui laisse un kart arrêté, le commissaire ralentit tous les
karts pendant cinq secondes, deux fois au plus par course. Chaque salle a un record à battre, avec un nom (`salle.record`).

## Le son

Chaque salle a son écho (`salle.echo`) : fort et clair dans la Halle, étouffé par le velours au Cinéma. Le délai vient du toit et du mur le plus proche.
Comme le kart est électrique, ce sont surtout les pneus qu'on entend revenir (`14-sound.js`).

## En ligne

Une salle se choisit dans « Modifier la course » du salon. Le banc fait courir deux joueurs et trois rivaux au Vieux Cinéma : même kart, même arrivée chez
les deux. En ligne, ni soirée, ni commissaire, ni record de salle.

## Ajouter une salle

- Une entrée de `TRACKS` avec une fiche `salle` (commentée en tête de `05sb-salles.js`), son nom dans `SALLES`, son décor dans `DECOR`.
- `sol(x, z)` donne la hauteur du sol ; sans lui, tout est plat.
- La boîte des murs est donnée aux caméras (`userData.salle`, `docs/CAMERAS.md`) : rien à régler.
- Le temps au tour se mesure et s'écrit dans `js/05zt-tours.js`.
- Décor : demander à `libre(x, z, r)` si la place est libre avant de poser un objet.

Banc : `node tools/harness/salles.js` (deux minutes ; `--only=halle`, `soiree`, `enligne`), et `plafonds.js --circuits=…` pour les caméras.

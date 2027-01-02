# La fiche commune des voitures

Toutes les catégories lisent la même fiche. Ajouter une voiture, une époque ou une voiture secrète, c'est ajouter des données, pas du code. Le tourisme (`tour`) est la catégorie d'essai : il utilise toute la fiche sans une ligne à part.

## Ce qu'il y a dans la fiche

| Partie | Où | Ce qu'il faut écrire |
|---|---|---|
| Modèles (4 ou 5 par catégorie) | `MODELES` dans `js/05s-modeles.js` | nom, description, carrosserie, moteur, `fort`, `faible` |
| Voitures d'époque | `EPOQUES` (`js/05y-epoques.js`) et `ERA_BODIES` (noms et points forts : `js/05s-modeles.js` ; formes : `js/05xa-…`, `js/05xb-…`, chargées à la demande) | l'époque, puis ses voitures, avec `fort` et `faible` |
| Voitures secrètes | à la fin de `MODELES[catégorie]` | un modèle avec `secret: { id, hint, test }` |
| Lecture de tout ça | `Fiche` dans `js/05sx-fiche.js` | rien |

`Fiche.cat('tour')` rend tout : modèles, secrètes, époques.

## Points forts et points faibles

Six axes : `v` ligne droite, `hs` virages rapides, `ls` virages lents, `tr` sorties de virage, `pneu` usure des pneus, `sol` solidité. Pour le drift, l'effet est deux fois plus doux.

- Le point fort gagne deux crans, le point faible en perd deux. Un cran est mesuré catégorie par catégorie (`CONCEPT_KD`, `js/13j-concepts.js`) pour valoir le même temps au tour sur tous les axes.
- Aucune voiture n'est donc plus rapide qu'une autre en moyenne : 0,75 % d'écart au plus sur les circuits de sa catégorie (banc `fiche.js`). C'est le circuit et le goût du joueur qui font la différence.
- Les défis à conditions égales (`special`, sauf le duo) ne lisent pas la fiche.
- **Après un changement de conduite (vitesse, pneus), refaire la mesure** : `node tools/audit/concepts.js --calib`.

Textes des puces (« + Ligne droite », « − Virages lents ») : `Fiche.chips`. Elles sont dans le garage, la page de la catégorie et le choix rapide.

## Voitures secrètes

Une secrète ne vaut pas mieux qu'une autre. Elle est cachée (« ? ? ? » et un indice), aucune écurie ne la conduit, et elle se gagne en réussissant son défi en course.

| Voiture | Défi |
|---|---|
| Valdoro Fournil (camionnette de livraison) | gagner sous la pluie, à huit voitures ou plus, sans presque aucun dégât |
| Ironwood Maraude (taxi) | de nuit, partir 10e ou plus loin et gagner huit places |

Le test est lu à la fin de la course (`Fiche.found`). Ce qui est trouvé est gardé dans `meta.sec`. Une secrète non trouvée est refusée à la lecture de la sauvegarde.

## Dégâts et pièces arrachées

Code : `js/05b-mech.js`.

- `Panneaux` retrouve capot, malle, pare-chocs, ailes et portières sur n'importe quelle voiture fermée, à partir des roues et des bouts de la caisse. Rien à dessiner en plus.
- `Parts` fait tomber la pièce avec sa vraie forme : elle tourne, rebondit, glisse, se pose à plat, reste sur la piste, puis les commissaires la ramassent. Sous la tôle, on voit le creux noir. Les logos et le numéro partent avec.
- Une pièce perdue coûte 0,6 % de vitesse de pointe. Au derby et au monster truck, tout s'arrache bien plus facilement.
- **On peut toujours finir** : sauf au niveau de dégâts « Extrêmes » et au derby, 100 % de dégâts ne fait plus abandonner le joueur. La voiture roule au ralenti (`Mech.limp`) et peut rentrer aux stands, où les panneaux sont remis.
- Une tôle ne crève pas un pneu et ne fait pas sortir la voiture de sécurité.

## Personnalisation

Pour toutes les catégories, sans jamais changer la conduite (banc `garage.js`, partie E).

| Élément | Où | Nombre |
|---|---|---|
| Kits de carrosserie (voitures fermées) | `Kits`, `js/15q1-kits.js` | 5 |
| Fumée des pneus | `CUSTOM.SMK`, dessinée par `FX.tyre` | 11 teintes, dont l'arc-en-ciel |
| Modèles de jantes | `CUSTOM.RIMST` | 10, et 8 couleurs |
| Motifs | `LIVERY.PATTERNS` | 33 |
| Autocollants | `CUSTOM.STK` (atlas 4 × 4) | 16 |
| Looks tout prêts | `Kits.LOOKS` | 10 |

- Un kit est mesuré sur la carrosserie (lancers de rayons sur le nez, les flancs, les arches). Il fait partie de la tôle : il se cabosse, et la lame avant part avec le pare-chocs (`userData.kp`).
- `FINE_PAT` : pour ces motifs, les carreaux à cheval sur un bord sont recoupés, pour éviter les marches d'escalier. Une voiture passe alors de 17 000 à 35 000 triangles au plus, au niveau de détail le plus haut, et seulement celle du joueur.
- Le kit et la fumée sont envoyés aux autres joueurs en ligne, et contrôlés à l'arrivée (`netPaintSan`).
- Rien ne se retire d'une liste et rien ne s'insère au milieu : les numéros sont dans les sauvegardes et les codes de partage. On ajoute à la fin.

## Pour les autres catégories (phase 5)

1. Ajouter les modèles qui manquent pour arriver à 4 ou 5, avec `fort` et `faible`.
2. Ajouter deux secrètes et leurs défis.
3. Ajouter deux époques et mesurer `lapK` avec `node tools/harness/epoques.js`.
4. Lancer `node tools/harness/fiche.js --cats=…`.

Bancs : `fiche.js`, `modeles.js`, `garage.js`, `epoques.js`, `niveau.js`, `save-migration.js`.

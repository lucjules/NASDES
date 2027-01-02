# La sauvegarde, version 7

Janvier 2027, lot 1.7 de la grande refonte. Code : `js/12-save.js`, `js/13u-palmares.js`, `js/13t-niveau.js`. Bancs : `save-migration`, `niveau`.

## Ce qui est neuf

| Champ | Contenu |
|---|---|
| `meta.lv` | points du niveau de joueur |
| `meta.et` | étoiles : `t` gagnées, `d` dépensées |
| `meta.ct` | par catégorie (et `fun`) : `[courses finies, victoires]` |
| `meta.fun.ow` | karts et tenues possédés, un bit chacun. `st` garde l'ancien compte |
| `hall` | palmarès des carrières arrêtées (60 au plus) |
| `careers[].rt` | la nouvelle carrière ; absent : carrière d'avant |

## Ouvrir une ancienne sauvegarde

Les versions 3 à 6 s'ouvrent sans rien perdre. La copie brute est gardée sous `ovalia.save.v3.v<version>`. Ce qui a déjà été joué compte :
- niveau : 40 points par course, 30 par victoire, 25 par trophée, 15 par cran de médaille ;
- étoiles : celles du Kart fun, une par cran de médaille, une par victoire en course rapide (200 au plus) ;
- karts et tenues déjà ouverts : à toi, sans rien payer ;
- trophées de catégorie : d'après les places retenues en course rapide et les courses de carrière.

Si l'appareil n'a plus de place, les copies des plus vieilles versions partent d'abord ; la partie passe avant.

## Les carrières d'aujourd'hui, et la prochaine

- Elles continuent comme avant jusqu'à la phase 3. Le jeu prévient : un message dans la boîte de chaque carrière, et un avis en haut de « Mes carrières ».
- Une carrière effacée laisse son palmarès (coupes, titres, records de piste) dans la salle, si elle en a un. « Annuler » la rend entière. La carte « Carrières arrêtées » a un bouton pour retirer un palmarès.
- Le jour venu, la phase 3 appelle `Save.retireOld()` : chaque carrière sans `rt` s'arrête et laisse son palmarès. Rien ne l'appelle aujourd'hui.

Le bloc `rt` (`Route.san`) : `road` la route choisie, `step` l'étape, `path` le chemin parcouru `[catégorie, saison, place]`, `era` et `year` l'époque, `line` la lignée des pilotes `{ name, num, from, to, seasons, wins, titles }` pour le passage de relais. Un champ de plus se déclare là, avec ses bornes.

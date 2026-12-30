# Sponsors

Vingt-quatre marques inventées, avec un nom, une activité, des couleurs et un emblème dessiné. Elles se voient sur les voitures des 25 catégories, les combinaisons, les murs, les panneaux, le podium et les cartes de contrat.

## Où est le code
| Sujet | Fichier |
|---|---|
| Liste des marques, dessin, image unique | `js/04a-marques.js` (`MARQUES`, `Marques`) |
| Pose des logos sur les voitures | `js/05db-logos.js` (`LOGOS`, `setLogos`) |
| Grands panneaux et plaques sur les murs | `js/04c-scenery.js`, `js/15ze-editor2.js` (circuits du joueur) |
| Combinaisons (dos et poitrine) | `js/06c-figures.js`, réglage `br` |
| Garage : mur du fond, tenues des mécaniciens | `js/15zl-accueil.js` (`wallAds`), `js/06e-mecanos.js` (`cloth`) |
| Podium et fêtes d'arrivée | `js/06n-fete-lieux.js` (`K.fond`, `K.pub`) et les fiches `js/15zf*-arrivees-*.js` |
| Cartes de contrat | `Marques.html(nom)` dans `15d`, `15j`, `15zzzc`, `15zzzd` |

## Qui porte quoi
- `Marques.car(voiture, livrée)` donne la liste des marques d'une voiture, la principale d'abord.
- Une écurie garde ses marques d'une course à l'autre. Elles sont choisies dans la famille de la catégorie (`fam`).
- En carrière, la marque principale du joueur est celle du contrat signé. Les partenaires de l'écurie viennent ensuite. Un logo choisi au garage passe devant. La voiture de l'accueil porte les mêmes marques que celle de la course (`Marques.signed`).
- Une ancienne sauvegarde garde son contrat : l'ancien nom est remplacé, toujours par la même nouvelle marque (`Marques.clean`).

## Comment les logos trouvent leur place
Aucune place n'est écrite à la main. La carrosserie finie est regardée des deux côtés, de dessus, de l'arrière et de l'avant. Les plus grandes surfaces plates et libres reçoivent la marque principale, les suivantes les partenaires. Les numéros, vitres, pneus et phares sont évités. Une nouvelle voiture reçoit donc ses logos toute seule : ne pas en dessiner dans son modèle.

- Une pièce arrachée emporte ses logos.
- Sur le dessus arrière, un logo se lit depuis la voiture qui suit ; il paraît donc à l'envers vu de face.
- Au loin, les logos s'effacent avant les numéros (`CarFar`, `js/15zzk-robustesse.js`).

## Ajouter une marque
1. Ajouter une ligne à la fin de `MARQUES` et, s'il le faut, un emblème dans `EMB`. L'ordre compte : le logo choisi au garage est enregistré par son rang.
2. Traduire l'activité dans `js/00c-lang-en-2027.js`.
3. L'image a 24 cases (4 colonnes, 6 rangs de plaques, 6 rangs d'autocollants). Au-delà, il faut l'agrandir.
4. Chercher le nom exact sur le web : pas de vraie marque.

## Vérification des noms
Recherche web du nom exact le 26 décembre 2026 : aucune marque du même nom vue dans les résultats. Ce n'est pas une vérification juridique ; avant une sortie commerciale, voir `docs/PUBLIER.md`.

## Coût mesuré
Trente voitures, 26 décembre 2026, avant et après.

| Cas | Triangles | Appels de dessin |
|---|---|---|
| Grand Prix, niveau 3 | 298 394 → 300 966 (budget 300 000) | 167 → 174 |
| Grand Prix, niveau 6 | 1 103 047 → 1 112 923 (budget 1 200 000) | 206 → 223 |
| GT, niveau 6 | 1 108 377 → 1 111 943 (budget 1 200 000) | 211 → 228 |

L'image des marques prend environ 16 Mo de mémoire graphique, quatre fois moins sur écran tactile. Les mesures du niveau 6 datent d'avant l'effacement plus tôt au loin.

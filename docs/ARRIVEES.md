# Arrivées : une scène d'après-course par sport

Lots 9 et 10 du plan (tableau « L'arrivée et la récompense » de `docs/reprise/PLAN-21-LOTS.md`). La fête se joue sur le vrai circuit de la course, à la même heure et sous le même ciel, avec le lieu, les gens et la récompense de chaque sport. Hors des trois premiers : ta voiture rentre, ton mécano t'attend, une phrase dit ce qui s'est vraiment passé.

## Les fichiers

- `js/06m-fete.js` : le matériel. `Fete.kit()` (formes, panneaux, meubles), les récompenses `Fete.prize`, les bouteilles, les objets tenus, les casques posés.
- `js/15zfa-podium.js` : le moteur (`Podium`). Place sur la piste, personnages et suites de gestes, plans de caméra, particules, préparation par étapes, ombres resserrées, lumières de nuit, voitures garées ou qui roulent.
- `js/15zfb-arrivees.js` : les fiches (`ARRIVEES`) et `RETOUR`, la fin de course hors podium. Le format d'une fiche est en tête du fichier.
- `js/15zf-extras.js` : `PodiumAncien`, l'ancienne fête. Elle ne sert plus qu'aux sports sans fiche ; à supprimer quand les 25 en ont une.

`Podium.on` : une fête est à l'image (nouvelle ou ancienne). `Podium.scene` : c'est une des nouvelles, dans le vrai décor.

## Ajouter un sport

1. Une entrée dans `ARRIVEES`, au nom de la discipline. Gens : `equipier` (l'équipe du sport, à tes couleurs), `proche` (une personne de `Profils.GENS`), `quelquun` (une fiche libre). Les pilotes viennent de `Profils` tout seuls.
2. Les phrases passent par `T(…)`, l'anglais est en bas du fichier.
3. Regarder : `node tools/harness/arrivees.js --only=kart --rang=1,2,9,0 --shots=/tmp/s --t=1.5,5,8.4,13` (Hyper Max, 1 minute par rang ; 0 : abandon). Aussi `--sky=night`, `--pluie`, `--lang=en`, `--lv=3 --w=740 --h=360` (petit téléphone).
4. Le banc `arrivees` (dans `tout.js`) contrôle sans images : la scène s'ouvre, finit, rend les voitures, la caméra et les ombres, et chaque phrase a son anglais.

## Où en est chaque sport

| Sport | État |
| --- | --- |
| Kart | En ligne : gagné, 2e, 9e, abandon, nuit, pluie, anglais, petit téléphone, vus |
| Les 24 autres | Ancienne fête |

## Pièges

- `prepStep` crée un personnage par étape (30 à 80 ms) : jamais pendant la course, seulement sur la grille, au chargement ou après l'arrivée.
- L'écran des résultats attend `_podDone` : le mettre à vrai même quand il n'y a pas de scène.
- `gens(C)` est appelée deux fois (préparation, puis départ) : même nombre et même ordre à chaque fois.
- Le nombre de lumières ne doit pas changer pendant la scène, sinon tout est recompilé.
- Un banc arrête la boucle du jeu avec `window.__fige` posé avant le chargement ; remplacer `requestAnimationFrame` en route déclenche l'anti-triche.
- Une accolade se règle à 40 cm entre les deux personnes, pas à 70.

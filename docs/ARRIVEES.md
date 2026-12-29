# Arrivées : une scène d'après-course par sport

Lots 9 et 10 du plan (tableau « L'arrivée et la récompense » de `docs/reprise/PLAN-21-LOTS.md`). La fête se joue sur le vrai circuit de la course, à la même heure et sous le même ciel, avec le lieu, les gens et la récompense de chaque sport. Hors des trois premiers : ta voiture rentre, ton mécano t'attend, une phrase dit ce qui s'est vraiment passé.

## Les fichiers

- `js/06m-fete.js` : le matériel. `Fete.kit()` (formes, panneaux, meubles), les récompenses `Fete.prize`, les bouteilles, les objets tenus, les casques posés.
- `js/06n-fete-lieux.js` : les lieux et les gens. Marches, panneau de fond, camions, garages, balcon, gradin, écrans, faisceaux, foin, flaque, tracteur, pick-up… (`Fete.LIEUX`, à utiliser par `K.…`) ; objets tenus (`Fete.CHOSES`) ; ce qui se met au cou (laurier, fleurs, moustache, tablier) ; la foule debout (`Fete.foule`) ; les sons (`Fete.son` : hymne, klaxon, cloche, rythme, fanfare).
- `js/15zfa-podium.js` : le moteur (`Podium`). Place sur la piste, personnages et suites de gestes, plans de caméra, particules, préparation par étapes, ombres resserrées, lumières de nuit, voitures garées ou qui roulent.
- `js/15zfb-arrivees.js` : le format d'une fiche (en tête du fichier), le kart, et `RETOUR`, la fin de course hors podium.
- `js/15zfc-arrivees-circuit.js` : les fiches des sports de circuit, avec leur anglais en bas du fichier.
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
| Formule régionale | Podium pliant devant les camions, jus pétillant, l'équipe te lance en l'air, photo du club. En ligne |
| Formule Espoirs | Podium officiel sous le balcon des grands, un patron de Grand Prix te donne sa carte. En ligne |
| Grand Prix | Salle des trois casques, hymne et drapeaux aux couleurs des trois premiers, coupe propre à chaque circuit, champagne, foule sur la piste. En ligne |
| Formule électrique | Scène de concert en ville : écrans géants, projecteurs et marches à la couleur du vainqueur, trophée transparent éclairé. En ligne |
| Monoplaces d'ovale | Allée des vainqueurs : voiture sur un damier, le vainqueur reste assis, laurier, cloche, grand vase. En ligne |
| GT | Podium devant les stands : les deux pilotes de chaque équipage montent ensemble, une coupe par catégorie. En ligne |
| Les 18 autres | Ancienne fête |

## Pièges

- `prepStep` crée un personnage par étape (30 à 80 ms) : jamais pendant la course, seulement sur la grille, au chargement ou après l'arrivée.
- L'écran des résultats attend `_podDone` : le mettre à vrai même quand il n'y a pas de scène.
- `gens(C)` est appelée deux fois (préparation, puis départ) : même nombre et même ordre à chaque fois.
- Le nombre de lumières ne doit pas changer pendant la scène, sinon tout est recompilé.
- Un banc arrête la boucle du jeu avec `window.__fige` posé avant le chargement ; remplacer `requestAnimationFrame` en route déclenche l'anti-triche.
- `y` dans une suite de gestes : la hauteur de la place si le pas donne aussi `x` ou `z`, sinon un réglage du geste. Pour les deux à la fois : `sol: 1`, et le personnage reste au sol.
- La nuit, les phares visent le sol de la piste : une scène en hauteur donne `lampes: { o: [x, y, z] }`.
- Une figure simple coûte 370 triangles, une figure « fine » (`fin: 1` dans `foule`) 11 000 : pas plus d'une quinzaine, tout près de la caméra.
- Asseoir quelqu'un dans une voiture ouverte : `C.baquet(C.car(0), { y, z })`, puis le geste `cockpit`. Se poser sur un toit, une roue, un aileron : `C.haut(C.car(0), x, z)`.
- Une main tient un objet par l'axe y (le pouce en haut) ; −x regarde devant celui qui tend la main (`carte`, 06n).
- Une accolade se règle à 40 cm entre les deux personnes, pas à 70.

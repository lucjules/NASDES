# Arrivées : une scène d'après-course par sport

Lots 9 et 10 du plan (tableau « L'arrivée et la récompense » de `docs/reprise/PLAN-21-LOTS.md`). La fête se joue sur le vrai circuit de la course, à la même heure et sous le même ciel, avec le lieu, les gens et la récompense de chaque sport. Hors des trois premiers : ta voiture rentre, ton mécano t'attend, une phrase dit ce qui s'est vraiment passé.

## Les fichiers

- `js/06m-fete.js` : le matériel. `Fete.kit()` (formes, panneaux, meubles), les récompenses `Fete.prize`, les bouteilles, les objets tenus, les casques posés.
- `js/06n-fete-lieux.js` : les lieux et les gens. Marches, panneau de fond, camions, garages, balcon, gradin, écrans, faisceaux, foin, flaque, tracteur, pick-up… (`Fete.LIEUX`, à utiliser par `K.…`) ; objets tenus (`Fete.CHOSES`) ; ce qui se met au cou (laurier, fleurs, moustache, tablier) ; la foule debout (`Fete.foule`) ; les sons (`Fete.son` : hymne, klaxon, cloche, rythme, fanfare).
- `js/15zfa-podium.js` : le moteur (`Podium`). Place sur la piste, personnages et suites de gestes, plans de caméra, particules, préparation par étapes, ombres resserrées, lumières de nuit, voitures garées ou qui roulent.
- `js/15zfb-arrivees.js` : le format d'une fiche (en tête du fichier), le kart, et `RETOUR`, la fin de course hors podium.
- Les fiches, une famille par fichier, leur anglais en bas de chacun :
  - `js/15zfc-arrivees-circuit.js` : formules, Grand Prix, électrique, monoplaces d'ovale, GT ;
  - `js/15zfd-arrivees-routes.js` : endurance, hypercars, tourisme, poids lourds ;
  - `js/15zfe-arrivees-ovales.js` : stock-car, camions, late models, anciennes (lieu commun : `K.allee`, en trois styles) ;
  - `js/15zff-arrivees-terre.js` : legends, super-modifieds, modifieds, sprint cars, midgets (lieu commun : `K.bordovale`) ;
  - `js/15zfg-arrivees-spectacle.js` : rallycross, drift, derby, tondeuses, camions monstres.

`Podium.on` et `Podium.scene` : une arrivée est à l'image. L'ancienne fête (`PodiumAncien`) est retirée ; un sport qui n'aurait pas de fiche prend celle du stock-car.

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
| Endurance | Balcon au bout de la nuit : un mécano dort sur ses pneus, les autres pleurent, l'horloge montre le vrai temps du vainqueur, une coupe par classe |
| Hypercars | Scène au-dessus de la foule, la voiture sale dessous, phares allumés ; puis ta plaque au mur de l'écurie, à ta vraie place |
| Voitures de tourisme | Podium bas, public à un mètre, le vainqueur debout sur son toit ; le commissaire te donne le lest |
| Poids lourds | La remorque sert de scène, marches en palettes, klaxons, grill, volant doré |
| Stock-car | Ronds de gomme, drapeau pris au commissaire, allée de la victoire, trophée géant, casquettes ; la nuit, feu d'artifice |
| Camions | Ranch et ampoules, toute l'équipe saute dans la benne, ceinturon |
| Late models | La famille descend sur la ligne de départ, trophée plus haut que toi, photo de groupe |
| Anciennes | Planches peintes, image des années 70, moustaches, couronne de fleurs, coupe en laiton |
| Legends | Tour d'honneur au ralenti, drapeau par la fenêtre, plaque en bois, pizzas |
| Super-modifieds | Projecteurs, réponse au micro debout sur la roue avant, enveloppe puis coupe |
| Modifieds | Combinaisons couvertes de boue, marches en pneus de tracteur, coupe en forme de roue |
| Sprint cars | Danse sur le grand aileron, moteur qui fume, coupe levée de là-haut |
| Midgets | Les enfants entourent la voiture, l'un d'eux est au volant, photo avec lui |
| Rallycross | L'équipe court dans les flaques, marches en rochers, coupe scellée sur un caillou |
| Drift | Duel rejoué au ralenti, cercle de voitures et néons, trois juges et leurs notes, pneu doré |
| Derby | Tas d'épaves de la course, le survivant sur son toit, soudeurs, pare-chocs en or |
| Tondeuses | Kermesse : bottes de foin, maire, fanfare, tablier, jambon, nain doré, pluie d'herbe |
| Camions monstres | Salut debout sur la roue, flammes et feu d'artifice, trophée qu'il faut porter à trois |

Les 18 dernières ont été regardées en qualité 6 : gagné, 2e ou 3e sous la pluie, 9e, abandon, nuit ; une image par famille en Hyper Max ; puis toutes au petit téléphone couché, en anglais, à la 2e place. Pas essayés : les sons (écrits, pas écoutés), un vrai téléphone, une fin de course jouée du début à la fin dans ces sports.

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
- Dans un pas avec `x` ou `z`, `y` est la hauteur de la place : un geste qui a son propre réglage `y` (`accoude`, `genou`, `tient_devant`) va dans un pas à part, sinon le personnage flotte.
- `c.wheels[i].x` est la face extérieure de la roue, pas son milieu : pour se poser dessus avec `C.haut`, rentrer de 15 à 25 cm.
- Une voiture qui roule pendant la scène : `{ car, i: 'b', pilote: 1 }` dans `voitures`, puis `C.roule(C.car('b'), …)` ; celle qui reste garée est une autre copie, cachée jusque-là (`C.cache`).
- Personne entre la caméra « moi » et les trois places : vérifier aussi 2e et 3e, la caméra se décale avec toi.
- Sous Hyper Max, les métaux n'ont pas les reflets du vrai décor : `K.mat` limite leur part de métal, sinon les coupes sont noires.
- Chaque phrase dit vrai : temps, tours, place, nombre de survivants viennent de la course.
- Pas d'étreinte face à face avec ton pilote : il peut avoir douze ans, et de profil cela se lit comme un baiser. Le geste `epaule` (côte à côte, à 55 cm, `dy` : écart de taille) dit la même chose. Entre adultes, `embrasse` se règle à 40 cm, chacun décalé à sa gauche.

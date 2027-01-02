# Démarrage du jeu et lancement d'une course

Fil 1.8 de la grande refonte (janvier 2027). Règle : **on ne construit, et on ne charge, que ce qui se voit.**

## Ce qui prenait du temps

Derrière le menu, le jeu construisait une course complète que personne ne voyait : la piste et son décor (deux fois), 36 voitures, la voiture de
sécurité, les reflets, les textures du sol relues par la carte graphique, puis un test de l'appareil. C'était les deux tiers du démarrage.

## Ce qui a changé

- `Game.prepare(seed)` prépare la course du menu **sans décor ni carrosserie** (`Game.fond`). La grille, la météo et les règles existent ;
  les voitures sont « vides » (`car.vide`) : elles ont leur numéro, leur modèle et leur taille, pas leur forme.
- Au lancement (`beginRace`, `startRace`), tout est construit derrière l'écran de chargement. `Game.complete()` finit le travail quand la piste
  se voit sans lancement : podium d'une course simulée, rediffusion, photo.
- `Game.habille(c, kind)` construit (ou note à faire) la carrosserie d'un adversaire. Une voiture absente au départ qui revient en piste est habillée
  à l'image suivante.
- Les plans de circuit des menus lisent seulement l'axe (`Track.sketch`), pas la piste entière.
- La couleur moyenne des matières est lue sans bloquer la carte graphique (`Mat.moyenne`, 15zn-matieres.js).
- Le test de l'appareil (première fois seulement) passe derrière l'écran de chargement de la première course, sur la vraie image à dessiner.
- **Auto vise 60 images par seconde** : il baisse aussi d'un niveau quand la cadence reste sous 85 % de la cible alors que la netteté a déjà baissé
  d'un quart. Un niveau choisi à la main ne bouge pas.

## Fichiers chargés à la demande (js/00a-paquets.js)

Le jeu chargeait ses 255 fichiers de code à chaque démarrage. 25 d'entre eux (1,6 Mo sur 7,6) n'arrivent plus que quand ils servent :

| Paquets | Quand |
|---|---|
| carrosseries : `caisse`, `kart`, `mono`, `terre`, `lourds`, `fermees`, `endurance`, `rallycross`, `epoques`, `epoquesF1` | une voiture de cette sorte est montrée au garage ou prend le départ |
| arrivées : `fete` et l'un de `circuit`, `routes`, `ovales`, `pistes`, `spectacle` ; `grilles`, `gestes` | la course de ce sport |
| `lieux` | une discussion de la carrière |
| `en` | le jeu est en anglais |

- `rebuildCar` demande lui-même la forme qui manque : la voiture reste vide (`car.vide`, `car.attend`) puis se construit dès que le fichier est là.
- Le garage garde l'ancienne voiture à l'écran jusqu'à ce que la nouvelle soit prête.
- L'écran de chargement d'une course attend les paquets demandés (20 secondes au plus). La course préparée au menu les demande en fond.
- Le réseau coupe : le fichier est redemandé, de moins en moins souvent. Hors ligne, tout est déjà dans la copie du jeu (`sw.js`).
- Les noms des voitures d'époque sont dans `05s-modeles.js` ; seules leurs formes arrivent après.

**Ajouter un fichier à la demande** : une ligne dans `LISTE` (00a-paquets.js), une dans `sw.js`, aucune dans `index.html`. Il ne doit ni entourer ni
remplacer une fonction d'un autre fichier, ni modifier une table du jeu (`TRACKS`, `DISC`, `CAT`…) : l'anti-triche les relève au chargement et
croirait à une modification, plus rien ne partirait en ligne. Qui s'en sert teste `Paquets.pret()`, sinon `Paquets.charge()`. Banc : `demarrage.js`.
Les autres bancs chargent tout dès l'ouverture (`lib.js`).

## Mesures

Rendu logiciel (sans carte graphique), même machine, du clic à la première image du menu.

| | Avant | Après |
|---|---|---|
| Réseau local | 4,7 s | 0,9 s |
| Téléphone simulé (processeur ralenti 4 fois, réseau local) | 16,0 s | 3,9 s |
| Téléphone simulé, réseau 9 Mb/s | 16,7 s | 5,5 s |
| Téléchargé pour arriver au menu | 3,15 Mo | 2,67 Mo |
| Mémoire du jeu au menu | 270 Mo | 40 Mo |

La première course se lance en 2 à 3 s (avant : environ 2 s, mais après 4,7 s d'attente au démarrage) ; les suivantes en 0,3 s environ.

## Pièges

- Du code de menu ne doit pas lire la géométrie des voitures ni le décor : au menu, ils n'existent pas. Tester `Game.fond` ou `car.vide`.
- Une course du menu n'est jamais dessinée : pour montrer la piste, passer par `Game.complete()`.

## Lancer une course

`Track.project` (où suis-je sur la piste ?) repart maintenant du dernier tronçon trouvé quand on ne lui donne pas d'indice.
Le décor se pose de proche en proche : la recherche est bien plus courte, le résultat est le même au bit près
(`project-check.js` : 87 circuits, 348 000 points, 0 écart). Premier Grand Prix, qualité 3 : 1,93 s avant, 1,76 s après.

## Clavier, manette et doigt à égalité

Essai de l'accueil jusqu'à la voiture qui roule et tourne (`nav.js --seul=C`), avec les trois.
Défaut trouvé et réparé : après Entrée (ou A) sur « Course », le choix restait sur la barre des menus et rouvrait le même écran sans fin.
`Nav.suit` entre maintenant dans l'écran ouvert.

## Défaut trouvé au passage

Rouler sur le circuit « parking » faisait croire à l'anti-triche que le jeu était modifié (longueur du tour recalculée à 1e-13 m près) :
plus rien n'était envoyé en ligne jusqu'au rechargement. Réparé dans `js/03-track.js` (`longueur`).

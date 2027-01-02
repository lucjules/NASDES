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

## Mesures

Rendu logiciel (sans carte graphique), même machine, du clic à la première image du menu.

| | Avant | Après |
|---|---|---|
| Réseau local | 4,7 s | 0,9 s |
| Téléphone simulé (processeur ralenti 4 fois, réseau local) | 16,0 s | 3,9 s |
| Téléphone simulé, réseau 9 Mb/s | 16,7 s | 7,0 s |
| Mémoire du jeu au menu | 270 Mo | 40 Mo |

La première course se lance en 2 à 3 s (avant : environ 2 s, mais après 4,7 s d'attente au démarrage) ; les suivantes en 0,3 s environ.

## Pièges

- Du code de menu ne doit pas lire la géométrie des voitures ni le décor : au menu, ils n'existent pas. Tester `Game.fond` ou `car.vide`.
- Une course du menu n'est jamais dessinée : pour montrer la piste, passer par `Game.complete()`.

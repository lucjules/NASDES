# Les menus

Maquette retenue : « Autour de la voiture ». La refonte avance écran par écran.

| Lot | Écrans | État |
|---|---|---|
| 1 | Accueil, course rapide | fait |
| 2 | Carrière | à faire |
| 3 | En ligne, garage, réglages | à faire |

## Ce qui n'allait pas

- Contre-la-montre, défis et championnat étaient à deux endroits : « Jouer seul » et les onglets de Course rapide.
- Une course rapide demandait trois étapes, avec 20 catégories et tous les circuits affichés d'un coup.
- L'éditeur de circuits se cachait dans un petit lien en bas de l'accueil.
- Un mécanicien, à genoux devant la voiture, cachait son numéro.

## Lot 1

**La barre des menus** (`#mbar`) : Carrière, Course rapide, En ligne, Éditeur, Garage, Réglages. C'est un seul élément,
que `Game.menuBar(écran, entrée)` pose en bas de l'écran ouvert ; `Game.menuGo` ouvre l'entrée choisie. « Jouer seul » n'existe plus.

**L'accueil** : la voiture de la carrière au centre, la prochaine course en grand, un bouton pour continuer.
« Mes carrières » n'apparaît que s'il y en a une.

**La course rapide** (onglets Course, Contre-la-montre et À deux) :

- la voiture de la catégorie choisie, à tes couleurs, ou à celles de l'écurie pour laquelle tu cours ;
- des flèches sous la voiture pour la catégorie, et à droite pour le circuit ; un appui sur le nom ouvre la liste complète ;
- à droite, la durée (5, 7 ou 10 minutes) et les adversaires (Faciles 30, Normaux 50, Forts 70), puis DÉPART ;
- « Plus d'options » : durées en %, niveau de 0 à 100, place de départ, écurie, options avancées, favoris.

`Game.qView` dit quelle liste est ouverte (`cat`, `trk`, `opt`, ou rien). Échap, B et le bouton retour la referment avant de quitter
l'écran. Les autres onglets (défi du jour, défis de la semaine, championnat) gardent leur présentation.

Au clavier et à la manette, le bouton choisi le reste quand l'écran se redessine : les flèches se tapent plusieurs fois de suite.

Banc : `node tools/harness/nav.js` (barre, flèches, listes, retours).

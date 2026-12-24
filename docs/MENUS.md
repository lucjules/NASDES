# Les menus

Maquette retenue : « Autour de la voiture ». La refonte avance écran par écran.

| Lot | Écrans | État |
|---|---|---|
| 1 | Accueil, course rapide | fait |
| 2 | Carrière | fait |
| 3 | En ligne, réglages | fait |
| 4 | Garage | fait |

Depuis, Course rapide a gagné Élimination et Duels, et ses deux onglets de défis sont réunis : voir `docs/MODES.md`.

## Ce qui n'allait pas

- Contre-la-montre, défis et championnat étaient à deux endroits : « Jouer seul » et les onglets de Course rapide.
- Une course rapide demandait trois étapes, avec 20 catégories et tous les circuits affichés d'un coup.
- L'éditeur de circuits se cachait dans un petit lien en bas de l'accueil.
- En carrière, le bureau en 3D montrait dix étiquettes qui répétaient les huit onglets affichés au-dessus.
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

## Lot 2 : la carrière

**L'écran principal** (`#hub.home`, dans `js/15j-career3.js`) remplace le bureau en 3D : la voiture de la carrière dans son garage et six
boutons, chacun avec ce qu'il y a à y voir (Voiture, Calendrier, Contrat ou Écurie, Classement, Messages, Pilote). La maquette en avait
cinq ; Pilote s'ajoute pour garder la forme, les objectifs, l'école et les trophées.

**La prochaine course** est en bas : circuit, tours, pluie, objectif, étapes du week-end, puis Préparer, Essais et COURSE.
« Préparer » ouvre la page Week-end : réglages, pneus, séances à simuler, niveau et aides.

**Les pages** gardent leurs onglets et tous leurs sous-onglets. Retour, Échap et B ramènent à l'écran principal, puis à l'accueil.
Q et E (LB et RB) passent d'une page à l'autre, aussi depuis l'écran principal.

**La barre des menus** reste en bas (sur téléphone, seulement sur l'écran principal). Une conférence de presse a son bouton quand elle est prévue.

Banc : `node tools/harness/menu-carriere.js`.

## Lot 3 : en ligne et réglages

**En ligne** (`#m2[data-scr=multi]`, dans `js/15zzx-menus.js`) : ta voiture, avec ta livrée, dans le garage. À gauche, Jouer maintenant, Créer un
salon, Salons publics et Deux sur cet écran. À droite, les amis connectés et l'entrée par code. Les autres écrans (salon, amis, compte) ne changent pas.

**Réglages** : la barre des menus reste en bas, sauf sur téléphone et pendant une course. `Game.barBack` retient où la barre était posée,
pour l'y remettre à la fermeture. Depuis Course rapide, les réglages s'ouvraient derrière l'écran, sans qu'on les voie : corrigé.

Bancs : `nav.js`, `en-ligne.js`.

## Lot 4 : le garage

L'ancien écran Personnaliser empilait dix-sept cartes sur deux colonnes, qui cachaient la moitié de la voiture. Il a maintenant sept onglets :
Couleurs, Numéro, Autocollants, Pièces, Pilote, Mes livrées, Collection. La voiture reste entière à droite (en haut sur téléphone).

Chaque carte dit dans `data-gs` où elle se montre ; `Garage.tabs()` (`js/15zzj-garage.js`) cache les autres. Une nouvelle carte doit
porter ce `data-gs` : le banc `garage.js` échoue si une carte n'est dans aucun onglet. L'onglet Pilote s'approche du casque.

La barre des menus reste en bas, sauf sur téléphone, depuis un salon en ligne et après une course.

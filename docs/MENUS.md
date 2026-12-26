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

## Lot 2 : la carrière (refaite aux finitions, lot 1)

La carrière a **son propre menu**, en bas de l'écran (`#cbar`, `HUB_TABS` dans `js/15j-career3.js`). Le menu général (Course rapide, En ligne…)
n'y est plus : « Quitter la carrière » y ramène.

| Page | Ce qu'on y trouve |
|---|---|
| **Course** | la voiture dans son garage, la prochaine course, un seul gros bouton ; à droite, l'objectif de l'écurie, les études de la voiture, la place au championnat |
| **Voiture** | voiture et livrée, points de l'écurie et priorité de développement, études, technique |
| **Saison** | calendrier, classement (pilotes et constructeurs), journal, messages, palmarès, objectifs et trophées |
| **Contrat et argent** | contrat, mon argent (« Comptes » pour un patron), offres et écuries, sponsor, autres catégories, mon pilote (« Écurie et argent » pour un pilote-patron) |

**Le gros bouton dit toujours la suite** : Qualifications, puis Course (ou Course sprint). « Préparer » ouvre les réglages, les pneus, les séances
à simuler, le niveau et les aides. Le gros bouton n'est pas sur les autres pages, et Entrée n'y lance jamais la course.

Q et E (LB et RB) passent d'une page à l'autre. Retour, Échap et B ramènent à « Course », puis à l'accueil. Sur un téléphone en portrait,
« Quitter la carrière » est la flèche en haut de l'écran.

**Retiré** : les essais libres (leurs points de développement viennent des qualifications et de la course), les essais d'hiver (30 points donnés
à chaque nouvelle saison), les pages Pilotes et Mercato, l'école et ses licences, le trait de caractère affiché. Les adversaires gardent leur
caractère en piste. L'école reste en Course rapide.

**Championnats du monde** (Grand Prix, formule électrique, hypercars) : un seul niveau à l'écran, donc plus de « Division Régionale », ni de montée
ou de descente (`Career.divOf`, `Career.divName`).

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

## Finitions, lot 2 : le garage derrière les menus

`Showroom` (`js/15zl-accueil.js`) assemble trois morceaux :

- le décor (`js/06f-garage.js`) : atelier, garage d'usine ou tente au paddock selon la catégorie. Servantes à tiroirs, panneau d'outils, râtelier, cric, compresseur (ou bouteilles d'air), desserte, moteur sur son support, étagères, rideau métallique, bureau des ingénieurs. Un seul maillage. L'étagère et le moteur sont retirés au niveau « Bas » ;
- l'enseigne et le râtelier sont au milieu du mur du fond, et le garage se centre dans la place laissée par les cartes de droite (`hcards`, `js/15zl-accueil.js`). Mur libre pour des logos : fond, de x = 2,9 à 7,9, entre 2,4 et 3,6 m de haut ;
- les mécaniciens (`js/06e-mecanos.js`) : une seule peau habillée, recalculée à chaque image (dos qui se courbe, coudes et genoux arrondis, plis), tissu peint (`cloth`), visage, mains à cinq doigts. Une main se décrit par l'objet tenu : `{ p : point, f : sens des doigts, n : sens de la paume, k : prise }` ; le bras suit. Si le bras est trop court, le personnage se penche ;
- le pistolet se pose sur l'écrou lu sur la voiture (`hub.nut`), son tuyau finit sur la prise d'air (`BoxDecor.OUT`). Banc : `node tools/harness/mecanos.js` (écrou, tuyau, mains, pieds, et les arrêts aux stands) ;
- la voiture, vide : personne au volant, sauf dans la vue « Casque ».

En stock-car, la voiture est sur chandelles, une roue démontée. Un mécanicien va chercher la roue au râtelier, la pose, l'autre serre les cinq écrous, contrôle, desserre, et la roue repart : environ 30 secondes. Ailleurs, l'un resserre les écrous et l'autre essuie la carrosserie. L'ingénieur lit sa tablette. Avec « Moins de mouvements », tout est immobile. Pendant qu'on peint la voiture, les mécaniciens s'écartent.

Trois qualités : matières mates (Bas), reflets (Moyen), ombres et vernis (Haut et plus). `Showroom.clock = secondes` fige l'heure, pour les captures. En réglage Auto, le garage choisit seul : il part de la qualité basse, monte d'un cran si ses images prennent moins de 20 ms, redescend au-delà de 36 ms, et garde le résultat sur l'appareil (`ovalia.garage`).

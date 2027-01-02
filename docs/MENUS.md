# Les menus

## Course en quatre écrans, FUN, page d'une catégorie (janvier 2027)

La barre du bas : **Carrière, Course, FUN, En ligne, Garage, Réglages**. L'éditeur est dans Course (« Mes circuits », et « Dessiner mon circuit » à l'écran des circuits).

| Écran | `Game.qView` | Ce qu'on y fait |
|---|---|---|
| 1. Ton envie | `envie` | Sérieux, Fun ou Défi : un appui sur le mode. Au-dessus : reprendre ta dernière course, le championnat en cours, tes favoris. Dessous : choisir par voiture, mes circuits |
| 2. La voiture | `cat` (`era` : choix de l'époque) | les 25 catégories rangées en six familles de couleur, la voiture en 3D, son époque et son modèle |
| 3. Le circuit | `trk` | la grille des circuits avec ta place et ton temps, le sens et le tracé quand il y en a plusieurs ; « Partir tout de suite » |
| 4. Les options | `opt` | quatre choix, et le reste dans « Avancé » ; la course résumée à droite, DÉPART |

- Le fil en haut de l'écran montre les quatre étapes ; on revient sur une étape d'un appui (Q et E, LB et RB).
- Un second appui (ou Entrée) sur la voiture ou le circuit choisi fait avancer. Entrée sans bouton choisi fait la suite.
- Championnat, défi du jour, défis de la semaine et tournoi en cours tiennent sur un seul écran (`page`).
- **FUN** (`fun`) : un seul écran, trois portes : la barre du bas, Course, la page d'une catégorie.
- **Page d'une catégorie** (`fiche`) : sa conduite, ses voitures, ses époques, ses circuits, tes résultats, et tous les modes qui se lancent de là.
- **Toutes les catégories** (`cats`).

Le code est dans `js/15i1-parcours.js` ; les actions et les départs dans `js/15i-quick.js`.

- Nouveau mode : une ligne dans `QUICK_MODES`, un cas dans `Game.qMode` (ce que montre l'écran 4) et dans `Game.quickGo`.
- Nouvelle carte FUN : une ligne dans `FUN_HUB`.
- Nouvelle catégorie : son id dans `CAT_FAMS`. Oubliée, elle se range quand même (dans Fun ou Tourisme).

**Ce que le jeu retient** (`QMem`, `Save.quick`) : `rec` les trois dernières courses lancées ; `cars` les réglages de chaque voiture (seulement
ce qui change des réglages d'origine) ; `best` par voiture et circuit : courses, victoires, meilleure place, meilleur tour ; `favs` avec leur mode.

Bancs : `nav.js` (clavier, retours), `modes.js` (téléphone et ordinateur).

## Accueil : le paddock (janvier 2027)

Le garage (ou le local de l'écurie, à son niveau) est au milieu d'un paddock. Autour, un lieu par entrée du menu : le motorhome (Carrière), la grille de départ (Course), la fête foraine (FUN), la scène au grand écran (En ligne).

- La caméra glisse vers l'entrée montrée à la souris, au clavier ou à la manette. Au doigt, elle glisse quand l'écran s'ouvre : Course, FUN et En ligne gardent leur lieu en fond. Les boutons, eux, ne bougent jamais.
- Code : `js/06m-paddock.js` (`lieu` : où l'on est ; `vues` : les caméras ; `build` : le décor ; `garer` : les voitures, une par une quand la caméra est posée). Appelé par `Showroom.render`.
- Le décor tient dans deux maillages ; hors de ces écrans il est caché. « Mouvements réduits » : la caméra saute au lieu de glisser.
- Nouvelle entrée du menu : une ligne dans `VERS`, une vue dans `vues`, une place dans `plan`.
- Banc : `tools/harness/paddock.js`.

## Le garage unique, les éditions, les réglages, un nouveau joueur (janvier 2027)

- **Mes voitures** (premier onglet du garage, `js/15zzj1-mesvoitures.js`) : ta livrée de course rapide, tes voitures de carrière, ton kart fun et sa tenue, les éditions à gagner. « Voir » la montre en 3D (`Garage.V.show`).
- **Éditions** : une par catégorie, gagnée avec trois victoires en course rapide (`Editions`, gardée dans `meta.kit.ed_<catégorie>`). C'est un habillage complet, jamais plus rapide. Rien d'autre n'est fermé en course rapide. Nouvelle catégorie : une ligne dans `Editions.L`.
- **Réglages** : six réglages au plus en haut d'une page, le reste sous « Avancé » (`SET_REGROUP`, `SET_FOLDS`).
- **Premier lancement** : créer son pilote et son écurie, puis quelques tours en kart seul en piste (`Tuto.start(G, true)`), puis la carrière. On peut passer, ou seulement apprendre.

Ce qui suit est l'histoire des refontes précédentes : pour Course rapide, le tableau ci-dessus fait foi.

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
| **Contrat et argent** | contrat, mon argent (« Comptes » pour un patron), offres et écuries, sponsor, autres catégories, mon pilote (« Écurie et argent » pour un pilote-patron). Ce n'est plus une page de texte : on s'y promène dans le local de l'écurie, chaque page est un endroit (`docs/LOCAL.md`) |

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

- le décor (`js/06f-garage.js`) : atelier, garage d'usine ou tente au paddock selon la catégorie. **En carrière, c'est le local de l'écurie, à son niveau** (`docs/LOCAL.md`). Servantes à tiroirs, panneau d'outils, râtelier, cric, compresseur (ou bouteilles d'air), desserte, moteur sur son support, étagères, rideau métallique, bureau des ingénieurs. Un seul maillage. L'étagère et le moteur sont retirés au niveau « Bas » ;
- l'enseigne et le râtelier sont au milieu du mur du fond, et le garage se centre dans la place laissée par les cartes de droite (`hcards`, `js/15zl-accueil.js`). Mur libre pour des logos : fond, de x = 2,9 à 7,9, entre 2,4 et 3,6 m de haut ;
- les mécaniciens (`js/06e-mecanos.js`) : le vrai corps du jeu et la tenue de leur sport (`docs/PERSONNAGES.md`) ; au niveau Bas, une peau plus simple dessinée dans ce fichier. Une main se décrit par l'objet tenu : `{ p : point, f : sens des doigts, n : sens de la paume, k : prise }` ; le bras suit. Si le bras est trop court, le personnage se penche ;
- le pistolet se pose sur l'écrou lu sur la voiture (`hub.nut`), son tuyau finit sur la prise d'air (`BoxDecor.OUT`). Banc : `node tools/harness/mecanos.js` (écrou, tuyau, mains, pieds, et les arrêts aux stands) ;
- la voiture, vide : personne au volant, sauf dans la vue « Casque ».

En stock-car, la voiture est sur chandelles, une roue démontée. Un mécanicien va chercher la roue au râtelier, la pose, l'autre serre les cinq écrous, contrôle, desserre, et la roue repart : environ 30 secondes. Ailleurs, l'un resserre les écrous et l'autre essuie la carrosserie. L'ingénieur lit sa tablette. Avec « Moins de mouvements », tout est immobile. Pendant qu'on peint la voiture, les mécaniciens s'écartent.

Trois qualités : matières mates (Bas), reflets (Moyen), ombres et vernis (Haut et plus). `Showroom.clock = secondes` fige l'heure, pour les captures. En réglage Auto, le garage choisit seul : il part de la qualité basse, monte d'un cran si ses images prennent moins de 20 ms, redescend au-delà de 36 ms, et garde le résultat sur l'appareil (`ovalia.garage`).

## Menus allégés (26 décembre 2026)

Règle : un écran ne montre que ce qui sert à ce moment ; le reste a une seule place, facile à deviner.

**Pause** (`js/15zzzl-pause.js`) : Reprendre, Recommencer, Réglages, Quitter la course. « Recommencer » et « Quitter » posent leur question sur place. Pas de « Recommencer » en carrière ni en ligne.

| Retiré de la pause | Nouvelle place |
| --- | --- |
| Replacer la voiture | Touche Retour arrière ; bouton à l'écran seulement si la voiture reste bloquée 2,5 s malgré le gaz ou le frein (`Coince`) |
| Abandonner, Menu principal | « Quitter la course » |
| Photo | Réglages › Graphismes (ouvert depuis la pause) |
| Commandes, aide | Réglages › Commandes, Réglages › Partie |
| Flashback | Sa touche et son bouton en course |
| Plan d'arrêt | Menu rapide de la course |

**Réglages** : sept pages (Partie, Pilotage, Commandes, Course, Affichage, Graphismes, Son). Les réglages rares sont dans des thèmes repliés (`SET_FOLDS`, `js/15h-menus.js`). Un nouveau réglage va dans `SET_REGROUP`, et dans `SET_FOLDS` s'il est rare.

**Course rapide** : « Plus d'options » en six onglets (Course, Météo et dégâts, Voiture, Adversaires, Règles, Aides). La colonne de droite ne répète plus la durée ni les adversaires quand les options sont ouvertes.

**Comment jouer** : quatre onglets, avec les vraies touches du joueur.

**Clavier et manette** : dans une zone de texte vide, les flèches passent au bouton voisin (avant, on y restait coincé).

Bancs : `nav`, `doigt`, `effets-reglages`, `reglages`, `superpositions`.

**Rediffusion** : boutons de 42 px de haut au téléphone (25 à 29 avant).

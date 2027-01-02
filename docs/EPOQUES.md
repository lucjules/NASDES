# Les époques

Toute la grille court avec la même génération de voiture : c'est l'époque. La liste est dans `js/05y-epoques.js`, et tout le jeu la lit là.

| Identifiant | Époque | Moteur | Ce qui change au volant |
| --- | --- | --- | --- |
| `gp60` | Années 60 | V8 | pas d'ailerons, elle glisse |
| `gp70` | Fin des années 70 | V8 | premier effet de sol, boîte à levier |
| `gp80` | Années 80 | V6 turbo | puissance qui arrive d'un coup |
| `gp00` | Début des années 2000 | V10 | ravitaillement, pneus rainurés |
| `gp10` | Début des années 2010 | V8 | petit boost électrique, aileron mobile |
| `gp18` | Fin des années 2010 | V6 hybride | énormément d'appui, batterie |
| `gp22` | 2022 à 2025 | V6 hybride | on suit de près (époque par défaut) |
| `gp26` | 2026 | V6, moitié électrique | ailerons actifs avant et arrière |

Autres catégories (`READY`, dans `js/05y-epoques.js`, dit celles où le choix est ouvert). L'époque par défaut (en gras) est la voiture déjà dans le jeu.

| Catégorie | Identifiants | Ce qui change au volant |
| --- | --- | --- |
| Stock-car | `sk70`, `sk87`, `sk03`, **`sk22`** | lourde, tenue par un grand aileron ; flotte à grande vitesse ; trop de puissance pour ses pneus ; précise |
| Hypercars | `en70`, `en88`, `en14`, **`en23`** | presque sans appui ; turbo et effet de sol ; hybride à très gros appui ; lourde et stable |
| Tourisme | `to70`, `to95`, **`to20`** | légère, sans appui, elle danse ; berline carrée à petit aileron, moteur qui hurle ; la voiture actuelle |
| Rallycross | `rx86`, **`rx15`**, `rxe` | turbo brutal ; supercar ; électrique, un seul rapport |

## Règles

- Un identifiant ne change jamais : il est dans les sauvegardes et sur le réseau. On peut ajouter une époque, pas en renommer ni en retirer.
- Ne jamais enregistrer la place dans la liste, toujours l'identifiant.
- `gp22` est la voiture d'avant les époques. Une vieille sauvegarde ou un identifiant inconnu donne `gp22`.
- Ce qui existe à une époque se lit dans `rules` (aileron mobile, batterie, ravitaillement, radio, voiture de sécurité, qualifications, points…). Ne pas tester l'identifiant quand une règle suffit : une nouvelle époque marchera alors toute seule.

## S'en servir

- `Epoques.now('gp')` : l'époque de la voiture à l'écran, en course comme au menu.
- `Epoques.get('gp', id)` : une époque précise ; `Epoques.clean('gp', id)` : un identifiant sûr.
- `Epoques.list('gp')` : toutes, de la plus ancienne à la plus récente ; `Epoques.has(cat)` : la catégorie a-t-elle des époques ?

Au menu, `Epoques.now` suit la course rapide ; en carrière, l'époque de la saison ; en ligne, celle choisie par l'hôte. `Epoques.sync(Game)` la recale au départ de chaque course.

## Conduite

Le champ `drive` d'une époque (rien pour `gp22`, qui reste identique à la voiture d'avant) :

| Champ | Effet |
| --- | --- |
| `aero`, `stab`, `wear`, `draft` | appui, stabilité, usure des gommes, force de l'aspiration |
| `dirty` | perte d'appui derrière une autre voiture (0 : aucune, 1 : comme `gp22`) |
| `pwr`, `loose` | glisse de l'arrière quand on accélère en virage ; part de cette glisse qui reste malgré les aides |
| `lag` | temps de réponse du turbo |
| `flat` | pas d'ailerons : le réglage d'appui disparaît |
| `ersK` | puissance de la batterie |
| `pushV`, `pushA` | effet du bouton de puissance (vitesse, accélération) |

Le bouton (`push`) sert à la même touche que l'aileron mobile :

- `gp80`, TURBO : une réserve pour toute la course (10 % de sa durée).
- `gp10`, KERS : 6,7 s à chaque tour, dès le deuxième tour. L'aileron mobile passe d'abord s'il est permis.
- `gp26`, DÉPASS. : 7 s quand on suit une voiture à moins d'une seconde. Les ailerons actifs s'ouvrent seuls dans les lignes droites.

`gp60` et `gp70` courent sans arrêt prévu, `gp00` ravitaille en essence.

`lapK` est la durée de tour comparée à `gp22`. Elle sert aux durées annoncées : la remesurer après un changement de conduite (`tools/harness/epoques.js`, partie C).

## Pneus et batterie

- Pneus sales : une seconde dans l'herbe ou le gravier coûte jusqu'à 14 % d'adhérence (6 % en Facile). Ils se nettoient en 220 m environ sur la piste (100 m en Facile), ou au changement de pneus. L'écran affiche « SALES ».
- Gomme brûlée : une longue glissade coûte jusqu'à 8 % (4 % en Facile), puis la gomme refroidit en quelques secondes. L'écran affiche « BRÛLANTS ». Rien sur la terre battue ni en drift.
- Ces deux effets valent pour toutes les catégories sur asphalte (`car.gd`, `car.sf`, dans `stepCar`).
- Batterie : la touche de l'aileron mobile allume le BOOST quand l'aileron et le bouton de dépassement ne sont pas disponibles (`Game.battKey`). Il s'éteint seul, batterie vide. Valable aussi en hypercar.
- Les adversaires déploient leur batterie pour attaquer, pour se défendre, et la vident au dernier tour.

Banc : `tools/harness/piste-gp.js`.

## Où l'époque est gardée

- Course rapide : `Save.quick.last.era`, absent pour `gp22`.
- Contre-la-montre : clé à part (`gp60:road`). Un temps des années 60 n'est jamais comparé à une voiture actuelle.
- Carrière : `c.era` est l'époque de départ ; `Inter.eraOf(c)` donne celle de la saison. Le règlement passe à l'époque suivante tous les 3 à 5 ans.
- En ligne : `cfg.era`, choisi par l'hôte dans le salon.

## Pièges

- Ne jamais écrire dans les tables du jeu (`DISC`, `AERO_OF`, `GEARS`…) : l'anti-triche les surveille. `Epoques.disc()` rend une copie.
- Un réglage de `drive` ajouté doit aussi être effacé dans `applyDiscipline` (`js/05c-bodies.js`), sinon il reste sur la voiture quand on change d'époque.

## Le karting : des karts, pas des années

`EPOQUES.kart` se sert du même mécanisme pour des **sortes de kart** (`Epoques.kinds('kart')`). Rien ne vieillit en carrière (`Epoques.ages`), et une salle
impose son kart (`salleKart`, `Epoques.fit`). Le temps de référence d'une salle est celui du kart de location (`lapK(id, circuit)`). Voir `docs/SALLES.md`.

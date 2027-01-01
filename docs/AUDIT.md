# Audit complet d'OVALIA

> **Document historique (bannière ajoutée le 1er janvier 2027).** Il décrit l'état du jeu à son époque ; les chiffres, promesses et « reste à faire » peuvent être périmés. État actuel : [`ETAT.md`](ETAT.md) et encadré en tête du README. Index : [`HISTORIQUE.md`](HISTORIQUE.md).


Audit demandé après la sortie de l'éditeur de circuits : « tout vérifier, faire des simulations, regarder ce qu'il y a à l'écran, et comprendre pourquoi des boutons remettent la page tout en haut ». Tout ce qui suit a été **exécuté et regardé**, pas deviné : les résultats viennent de vraies sessions de navigateur (Chromium + Playwright, rendu logiciel). Les défauts jugés sûrs à corriger l'ont été ; ce qui ne l'est pas est listé plus bas avec la raison.

## 1. Ce qui a été fait

| Axe | Méthode | Étendue |
|---|---|---|
| Analyse statique | ESLint (références inconnues), html-validate, vérification des traductions, cohérence `index.html` ↔ `sw.js` ↔ manifeste | 63 scripts, 1 page, 78 fichiers en cache |
| Écrans | visite automatique + **captures regardées** + mesures (débordement, cibles tactiles, texte tronqué, polices) | 32 écrans × 6 formats (1920×1080, 1280×720, 768×1024, 390×844, 360×640, 844×390) |
| Défilement | clics à la vraie souris après avoir fait défiler, sur chaque écran à contenu long | Course rapide (8 onglets + options avancées), Réglages (5 groupes), nouvelle carrière, QG (6 onglets), panneaux, garage, réglages voiture |
| Accessibilité | axe-core (WCAG 2 A/AA + bonnes pratiques), clavier réel (Tab, Entrée, Espace), Lighthouse | 29 écrans et états |
| Site | Lighthouse mobile et bureau, analyseurs SEO / sécurité / performance, hors ligne avec service worker | page d'accueil |
| Singe | clics sur les boutons, clics au hasard, touches, molette, glisser ; français et anglais ; bureau, téléphone, paysage | 5 parcours, 2 550 actions, 41 courses démarrées par hasard |
| Courses simulées | pilote IA au volant du joueur, 30 voitures, météo et heure variées | 42 courses, 21 catégories, 19 circuits |
| Carrière longue | le bouton principal de chaque écran est actionné, courses jouées par l'IA | 4 saisons, 48 courses |
| Sauvegarde hostile | 11 contenus invalides, 40 sauvegardes mutées au hasard, 6 imports hostiles, stockage plein / refusé | démarrage + visite de tous les écrans à chaque fois |
| Injection | toutes les chaînes d'une partie de la sauvegarde remplacées par une charge `"><img onerror=…>`, puis visite des écrans | 14 sections de la sauvegarde |
| Politique de sécurité | le jeu parcouru avec une CSP stricte : violations, origines contactées | écrans, course, export, service worker |

## 2. Défauts trouvés et corrigés

| # | Gravité | Symptôme vu | Cause | Correction | Vérifié par |
|---|---|---|---|---|---|
| 1 | **élevée** | **Chaque bouton de Course rapide (circuit, catégorie, durée…) remettait la page tout en haut** | l'écran est entièrement redessiné à chaque clic : les deux colonnes défilantes étaient recréées, donc à zéro | l'enveloppe la plus extérieure de `renderQuick` (`js/15x-editor.js`) mémorise le défilement des deux colonnes et le restitue tant qu'on reste sur le même onglet ; un nouvel onglet ou une réouverture repartent du haut | avant : 7 écrans sautaient en haut ; après : plus aucun (les deux restants sont normaux : l'onglet Défis raccourcit quand on change de défi, « AMÉLIORER ▸ » ouvre le garage) |
| 2 | moyenne | Dans le QG et les Réglages, changer d'onglet laissait la page **au milieu** du nouvel onglet (ex. « Voiture » ouvert à 372 px) | le conteneur défilant n'est pas recréé : sa position était gardée d'un onglet à l'autre | remise à zéro au changement d'onglet / de sous-onglet du QG et de groupe de Réglages (`js/15-game.js`) | clic réel : 400 → 0, 500 → 0 |
| 3 | **élevée** | **Import et export de sauvegarde cassés** dans Réglages › Général : le texte exporté n'apparaissait pas ; coller une sauvegarde puis « Importer » ne lisait pas ce qu'on avait collé ; les messages (« Sauvegarde importée », « Fichier illisible ») n'apparaissaient nulle part | `index.html` contenait un morceau orphelin de l'ancien écran de sauvegarde (`#slText`, `#slMsg`, 2× `#slFile`, `</div>` en trop) placé *avant* les Réglages : `getElementById` renvoyait l'élément caché, invisible, derrière les écrans | morceau supprimé (un seul `#slFile` gardé) | export : 2 142 caractères dans le champ visible ; import par collage : « Save imported » |
| 4 | **élevée** | **Menus inutilisables au clavier** : `Tab` n'atteignait aucun bouton (le focus tombait sur le champ caché du point 3), `Entrée` / `Espace` ne faisaient rien | les boutons des menus (49 dans `index.html`, plus ceux que le script construit) sont des `<div role="button">` qui n'écoutent que le pointeur et n'ont pas de `tabindex` | nouveau `js/15y-a11y.js` : `Tab` rend les boutons visibles focalisables, `Entrée` / `Espace` actionnent le bouton focalisé (sans lancer en plus le raccourci global `Entrée`), le focus est remis sur le même bouton après le redessin, liseré jaune visible ; un bouton cliqué à la souris n'avale pas `Entrée` (le raccourci DÉPART reste) ; aucun coût en course (rien n'observe le DOM) | titre, Course rapide, Réglages : Tab, Entrée, Espace, DÉPART, redessin, défilement conservé |
| 5 | moyenne | **Hors ligne : une page ouverte avec un paramètre** (`?utm_source=…`, lien partagé, `?fixedres=1`) **donnait une erreur du navigateur** au lieu du jeu | le service worker cherchait l'adresse exacte dans son cache | pour les pages seulement, le `?…` est ignoré (`sw.js`) ; la mise en cache n'enregistre plus de variante par paramètre | rechargement hors ligne : 4 adresses sur 4 OK |
| 6 | moyenne | **Injection de HTML par une sauvegarde importée** : les noms des pilotes adverses, légendes et écurie étaient insérés tels quels dans plusieurs écrans (records, classements, résultats) | les noms n'étaient pas nettoyés au chargement (seule la saisie du nom du joueur retirait `<>`) | `str()` de `js/12-save.js` retire `< > " \`` et `Career2.found` aussi | avant : des éléments HTML étrangers apparaissaient dans les écrans à partir des noms de pilotes et d'écurie ; après : 0 élément injecté et 0 exécution de code sur les 14 sections testées |
| 7 | moyenne | Textes peu lisibles : « AMÉLIORER · $ » blanc sur vert (contraste 2,4:1), petites aides du réglage voiture (texte à 60 % d'opacité) | couleurs | texte foncé sur le vert, opacité des aides relevée (`css/style.css`) | axe : plus aucune alerte « sérieuse » sauf une couleur d'équipe (4,35:1, couleur d'écurie) |
| 8 | basse | 31 pastilles de couleur de la livrée sans nom pour un lecteur d'écran | pas d'`aria-label` | « Couleur n » (traduit : « Colour n ») | axe |
| 9 | basse | Menu « Autres catégories » fermé : ses boutons restaient atteignables au clavier et lus par les lecteurs d'écran | tiroir seulement décalé hors de l'écran | `visibility:hidden` tant qu'il est fermé, animation conservée | ouverture / fermeture testées |
| 10 | basse | Titre « CONTRATS EN COURS » seul, sans contrat, dans la pause d'une course rapide | titre toujours affiché | affiché seulement s'il y a des contrats | capture |
| 11 | basse | HTML : 3 paires de `</div>` en trop, `id` dupliqué, pas de titre de niveau 1, pas de balises de partage | — | corrigé (`h1` ARIA sur le logo, Open Graph et Twitter sans URL canonique : l'adresse publique n'est pas connue) | html-validate : plus d'erreur de structure |
| 12 | durcissement | Aucune protection contre l'exécution de code étranger | — | **politique de sécurité du contenu** dans `index.html` (scripts, styles, images, polices et connexions limités à l'origine du jeu, plus `data:` / `blob:` pour les images et sons) | jeu parcouru en entier + course + export + service worker : **0 violation**, aucune origine externe contactée |
| 13 | **moyenne** | **IA figée jusqu'à l'arrivée** : sur la Pelouse du Comté (tondeuses, derby) et à Port, des voitures adverses restaient immobiles à l'entrée de la voie des stands : de 1 à 22 voitures par course sur la Pelouse sous la pluie (6 courses sur 7), 3 à Port (dérive) | l'arrêt aux stands n'avait pas de garde-fou contre une voiture arrêtée loin de sa boîte (l'abandon n'arrivait qu'après 120 s) et la dépanneuse ne passe qu'en drapeau jaune ou sur la piste | une voiture arrêtée loin de sa boîte depuis 12 s abandonne l'arrêt et repart ; une IA immobile depuis 20 s hors stands est évacuée (`js/15-game.js`) | Pelouse sous la pluie : 0 voiture immobile à l'arrivée sur 17 courses (avant : 6 courses sur 7 en avaient) ; Port : 0 sur la nouvelle passe des 42 courses. Reste un cas isolé, voir §4 |
| 14 | **élevée** (téléphone) | **« Nouvelle carrière » illisible sur téléphone en portrait** : le cadre « Ton pilote » passait par-dessus les cartes de catégorie, était lui-même coupé (couleurs du casque et de la combinaison, réglages) et la note de départ sortait de l'écran à gauche | à moins de 760 px, les deux zones de la grille se partageaient la hauteur de l'écran sans pouvoir grandir (`min-height:0`) : leur contenu débordait l'une sur l'autre ; la note du bas était écrasée à 53 px de large par le bouton | lignes de la grille à la hauteur de leur contenu (la page défile), note et bouton « COMMENCER » sur deux lignes (`css/style.css`) | capture avant/après à 360×640 et 390×844 ; plus aucun chevauchement sur les 6 formats (détecteur ajouté à la visite d'écrans) ; toucher une catégorie garde le défilement |
| 15 | basse | Sous-titre (« Course sur route · 2,93 km ») collé aux queues de lettres du nom du circuit dans le QG | marge négative de 6 px | 2 px (`css/style.css`) | capture |

La version du service worker est passée à `ovalia-v23` (nouveau fichier `js/15y-a11y.js`, ajouté à la liste de cache).

## 3. Vérifié sans défaut

- **Aucune erreur JavaScript** pendant les 2 550 actions au hasard (français et anglais, bureau, téléphone, paysage), ni pendant la visite des 192 écrans (32 × 6 formats).
- **Courses simulées** : voir §4 pour les chiffres. Aucune position ou vitesse non numérique, aucune course qui ne finit pas, aucun texte `NaN` / `undefined` à l'arrivée.
- **Sauvegarde hostile** : JSON invalide, `null`, tableau, nombre, objet vide, `__proto__` / `constructor.prototype`, imbrication de 2 000 niveaux, chaîne de 3 Mo, 40 sauvegardes aux champs mutés (null, texte, `1e308`, `-1`, tableaux, objets, charges HTML, suppression) : le jeu démarre chaque fois, tous les écrans s'ouvrent, aucune pollution de prototype. Stockage plein ou refusé : le jeu démarre et affiche « Sauvegarde indisponible ».
- **Hors ligne** : les 78 fichiers du cache existent, l'ordre des scripts de `index.html` et de `sw.js` est identique, les icônes du manifeste existent.
- **Dispositions** : aucun défilement horizontal, aucun texte coupé, aucune cible tactile de moins de 24 px dans les 6 formats ; l'écran d'arrivée tient dans chaque format.
- **Réseau** : le jeu ne contacte aucune autre origine que lui-même.

## 4. Simulations

### 4.1 Courses entières avec pilote automatique (42 courses)

Le pilote automatique du jeu conduit la voiture du joueur ; 30 voitures par course ; 21 catégories, 19 circuits, météo sèche / pluie / orage, ciels jour / nuit / chaud / crépuscule / gris ; chaque course est jouée jusqu'à l'arrivée puis l'écran de résultats est ouvert.

- **42 courses sur 42 terminées**, écran de résultats affiché 42 fois, durée simulée de 133 à 379 s ;
- **0** valeur non numérique (position, vitesse, temps), **0** texte `NaN` / `undefined` à l'écran, **0** erreur JavaScript ;
- mémoire graphique stable d'une course à l'autre (géométries 41 → 13, textures 8 → 8 ; la mémoire JavaScript passe de 65 à 85 Mo sur les 42 courses sans croître en continu) ;
- le rang du joueur varie de 1er à 22e : le pilote automatique n'est pas un expert, ce qui est voulu pour voir toutes les situations ;
- **un cas signalé** : Pelouse du Comté (tondeuses), pluie, ciel gris : deux voitures, dont celle du joueur (conduite par le pilote automatique), sont restées immobiles au moins 25 s au total (mesure cumulée, pas forcément d'un seul tenant). La course s'est terminée normalement. Un humain peut reculer ; seul le pilote automatique reste parfois collé. Les voitures adverses immobiles depuis 20 s sont désormais évacuées, pas celle du joueur.
- **une course lente** : sur 47 courses de la Pelouse sous la pluie rejouées pour ce point, une seule a duré 874 s simulées au lieu de 240–400 s. Non reproduite, cause non identifiée (probablement le pilote automatique du joueur resté collé à un mur) : à surveiller, sans conséquence pour la sauvegarde.

### 4.2 Carrière longue (4 saisons, 48 courses)

Le pilote automatique joue chaque course ; à chaque écran, le bouton principal est actionné : briefing, conférence de presse, qualification et son écran de résultat, course, résultats, offres d'écurie, parrains, récit de fin de saison, retour au QG.

- 4 saisons complètes enchaînées (12 manches chacune), argent de 2 500 à 84 889 $, **0 incident, 0 erreur JavaScript, aucun texte invalide**, aucune dette, 6 succès débloqués ;
- sauvegarde de 9,9 à 24,6 Ko, mémoire graphique stable (géométries 171–210, textures 11–14) ;
- **limites** : la division n'a pas changé en 4 saisons avec ce pilote (rang final non relevé, je n'ai pas vérifié si c'est conforme aux règles de promotion) ; le README annonce 25 saisons : seules 4 ont été jouées ; les carrières « propriétaire d'écurie » et les autres catégories n'ont pas été enchaînées.
- deux « blocages » signalés pendant cette simulation venaient de mon script de test (qualification traitée comme une course, panneau d'offres rouvert en boucle), pas du jeu ; le script a été corrigé.

### 4.3 Singe (clics au hasard)

5 parcours (bureau et téléphone, paysage compris, français et anglais), 2 550 actions au total : boutons visibles, clics à des coordonnées quelconques, touches, molette, glisser ; 41 courses démarrées au hasard ; **0 erreur JavaScript**. Les textes non traduits relevés sont des sigles et noms propres (OVALIA, DRS, noms de pilotes) et des chaînes composées avec des noms de circuits, voulus.

### 4.4 Visite des écrans et vérification des traductions

32 écrans × 6 formats (192 captures, passées en revue en planches puis une à une pour les écrans signalés ; téléphones étroits et paysage compris) :

- 0 défilement horizontal, 0 texte coupé, 0 cible tactile de moins de 24 px ; 34 à 37 px sur tablette et téléphone (voir §5) ;
- **détecteur de chevauchement entre éléments** (ajouté en cours d'audit après la découverte du défaut 14) : 0 chevauchement réel sur les 6 formats (seules des formes SVG qui se recouvrent par dessin et du texte en ligne qui passe à la ligne sont remontés) ;
- **traductions** : 859 chaînes passées à `T(…)` dans le code, 0 sans équivalent anglais (dictionnaire de 2 402 entrées).
- la console du navigateur ne contient que des avertissements de performance du rendu logiciel (« GPU stall due to ReadPixels », 4 occurrences), liés aux vignettes de voitures (§5).


## 5. Constats non corrigés (et pourquoi)

| Constat | Pourquoi pas corrigé / recommandation |
|---|---|
| **Zoom par pincement bloqué** (`maximum-scale=1, user-scalable=no`), signalé par Lighthouse et axe | volontaire : sur iPhone, sans cela, toucher le champ du nom ou d'un code fait zoomer la page et le pincement est de toute façon bloqué par `touch-action:none` (commandes tactiles à plusieurs doigts) — on resterait zoomé. La taille de l'interface et du texte se règle dans Réglages › Affichage |
| Cibles tactiles de 34 à 37 px de haut (onglets, pastilles) sur téléphone | au-dessus du minimum WCAG 2.2 AA (24 px) mais sous les 44 px conseillés ; les agrandir change la densité de tous les menus et fait déborder le paysage : à décider avec des essais sur téléphone |
| **Téléphone en paysage** : dans le QG, l'en-tête, les onglets et le bas se partagent l'écran, il reste environ 115 px de contenu sur 390 px de haut | demande une mise en page dédiée ; le contenu défile |
| Performance au chargement : Lighthouse mobile 33, bureau 58 (rendu logiciel) ; premier affichage ≈ 1 s, mais fil principal bloqué ≈ 5,5 s (bureau) ; décalage de mise en page 0,006 | **non représentatif** : dans ce test, le rendu 3D est calculé par le processeur. À mesurer sur un vrai téléphone avant de conclure. Réel mais mineur : 63 scripts synchrones et 2,2 Mo non minifiés (un empaquetage + compression serait plus rapide, mais sort de la règle « sans compilation »). Autres scores Lighthouse après corrections : accessibilité 93 (91 avant ; seul reste l'avertissement de zoom), bonnes pratiques 100, SEO 100 |
| Vignettes des voitures dans les menus : lecture synchrone de la carte graphique (`readRenderTargetPixels`) | coûteuse seulement sans carte graphique (≈ 0,3 s chacune en logiciel) ; invisible sur matériel réel |
| **En-têtes HTTP** : HTTPS, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, compression, `Cache-Control` | dépendent de l'hébergeur, pas du jeu (mesurés ici sur un serveur Python de test : sans valeur). La CSP ne peut pas interdire l'intégration dans un cadre (`frame-ancestors`) depuis une balise `meta` |
| `div role="button"` au lieu de `<button>` (49 dans `index.html`, bien plus dans le code qui construit les écrans ; html-validate) | fonctionnent désormais au clavier grâce au point 4 ; migrer vers de vrais boutons est un gros chantier de style |
| ESLint : 42 variables inutilisées, 3 comparaisons à soi-même, 1 condition constante | sans effet visible ; à nettoyer à l'occasion |
| Textes anglais inchangés (« DRS », « mph », « OVALIA », noms de langue) | voulus |
| Pas d'URL canonique, pas d'image de partage, pas de données structurées | l'adresse publique n'est pas connue |
| **Non testé** | vrais appareils (sensation de conduite, fps réels, tactile à plusieurs doigts, manettes, volants), vrai lecteur d'écran (NVDA, VoiceOver, TalkBack), Safari et Firefox (tout a tourné sous Chromium) |
| Graphe `graphify` (consigne du projet) | l'outil n'est pas installé dans cet environnement : `graphify update .` n'a pas pu être lancé |

## 6. Rejouer les vérifications

Les scripts d'audit ne sont pas dans le dépôt (ils ne servent qu'à l'audit). Le principe, pour chacun :

- serveur local : `python3 -m http.server 8123` dans le dossier du jeu ;
- Chromium + Playwright avec `--use-gl=swiftshader --enable-unsafe-swiftshader`, adresse `http://127.0.0.1:8123/index.html?fixedres=1` ;
- fermer la fenêtre de première visite en cliquant sur « PLUS TARD » ;
- une course simulée : `Game.setMode('quick')`, régler `quickCfg()`, `Game.showQuick('race'); Game.quickGo()`, avancer avec `Game.update(0.05)`, mettre l'IA au volant avec `AI.make(Game.player, Game.rng, Game.player.pj.lat, false)` puis `Game.player.ctrl = (c, dt) => AI.control(c, dt, Game)` ;
- défilement : faire défiler un conteneur (`.qmain`, `#setRows`, `#hubBody`…), cliquer **avec la souris** un bouton visible, relire `scrollTop`.

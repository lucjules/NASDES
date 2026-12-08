# 09 · Carte du code : où ça se passe et comment on le fait

> **Ce document répond à la demande « identifie chaque endroit dans le code pour chaque chose et la méthode ».** Il relie **chaque élément des documents 01 à 08** aux fichiers, fonctions et lignes du jeu, dit **ce qui existe déjà**, et donne **la méthode** pour le construire.
>
> **Source** : lecture du code réel (OVALIA, 80 fichiers dans `js/`, 1,8 Mo, aucun fichier modifié). Les numéros de ligne sont ceux de la version du dépôt au moment de l'écriture ; ils bougeront, les **noms de fonctions** restent le repère fiable. Le graphe `graphify-out/` (reconstruit avec `graphify update .`) sert à retrouver un symbole ; il est mince sur ce code (1289 nœuds), donc `grep` reste utile.
>
> **Légende** : **[EXISTE]** déjà dans le jeu, on le réutilise · **[ÉTEND]** on le modifie · **[NOUVEAU]** on l'ajoute · **[RISQUE]** point qui peut casser autre chose.

---

## 0. Comment le code est fabriqué (à connaître avant tout)

| Fait | Preuve | Conséquence pour le plan |
|---|---|---|
| **Aucun outil de build.** Scripts « classiques » chargés dans l'ordre de `index.html:196-276` (76 balises). Tout est global (`const Look`, `const Game`…). | `index.html`, `README.md` | Un nouveau fichier = **une balise dans `index.html`** + **une ligne dans `sw.js` (`FILES`)** + `node tools/sw-version.js`. L'**ordre des balises** décide de tout (ex. `04b-phys.js` est chargé *après* `04e-gfx.js` : le numéro du nom ne fait pas l'ordre). |
| **Le jeu est un empilement de « surcouches ».** `Game` est étendu par `Object.assign(Game, {…})` dans ~25 fichiers, et des fichiers récents **remplacent** des méthodes en les enveloppant (`const old = G.x; G.x = function(){ …old… }`). | `15w-modes3.js:364` (`G.showQuick`), `startRace` ×19, `update` ×16 | Pour changer un comportement, on **cherche toutes les surcouches** de la méthode (`grep "G.startRace ="`) avant de toucher. Pour ajouter, on **enveloppe** à notre tour dans un nouveau fichier chargé après. |
| **Pas de dépendance, pas de modules ES.** `vendor/three.min.js` = Three.js r187 **empaqueté par le projet** (`var THREE=(()=>{…})()`, 750 Ko), **sans** GLTFLoader, KTX2Loader, EffectComposer. | `vendor/three.min.js` (entête) | Pour des chargeurs, on **fabrique un second paquet** `vendor/three-extras.js` (npm joignable : `npm pack three@0.187`, empaquetage `esbuild` en IIFE qui s'accroche à `THREE`). Pour les maillages, mon **format maison** (§K) évite même ce besoin. |
| **Tout est procédural**, rien n'est chargé : pas de texture de fichier, pas de modèle, son 100 % WebAudio. 11 usages de `CanvasTexture`/`DataTexture` seulement (bannières, atlas de chiffres, panneaux publicitaires, traces). | `grep CanvasTexture` | La **matière réaliste** (asphalte, herbe, gomme) n'existe pas du tout aujourd'hui : c'est un chantier neuf, pas une amélioration. |
| **Français = clé de traduction.** `T('Texte français')` ; l'anglais est dans `js/00b-lang-en.js` (178 Ko, `Object.assign(I18N.en, {…})`). `I18N.missing` liste les clés sans traduction rencontrées. | `00-i18n.js:6-14` | Chaque phrase nouvelle = une entrée EN. Test automatique : jouer en EN et vérifier `I18N.missing.size === 0`. |
| **Une seule clé de sauvegarde** `ovalia.save.v3` : `{v:3, opt, keys, pad, meta, quick, careers[≤60], cur}`. Les assainisseurs (`sanBox`, `sanCareer`, `sanMeta`…) **reconstruisent** l'objet champ par champ : **tout champ inconnu est supprimé au rechargement.** | `12-save.js:206` (`sanBox`), `:50-70` (`sanCareer`) | **Règle d'or : tout nouveau champ doit être ajouté à l'assainisseur, sinon il disparaît.** Et **ne pas passer en `v:4`** : `readBox` (`12-save.js:219`) jetterait toutes les sauvegardes actuelles dans `.ancienne`. On **reste en `v:3`** et on ajoute des champs optionnels. |
| **PWA hors ligne** : `sw.js` met en cache la liste `FILES` à l'installation (`cache.addAll`). `VERSION` = empreinte calculée par `tools/sw-version.js`. | `sw.js:5-8`, `tools/sw-version.js` | Des assets lourds (textures, maillages) **ne peuvent pas** aller dans `FILES` (installation de plusieurs dizaines de Mo). Il faut un **cache de paquets à la demande** (§O.1). |
| **Paramètres d'URL de test existants** : `?menu=0` (départ direct), `?track=<id>`, `?seed=<n>`, `?fixedres=1`, `?debug=1`, `?touch=1`. | `15-game.js:147-153`, `08-input.js:89` | Les paramètres `?histoire=…`, `?bench=…` du plan se branchent au même endroit (`Game.init`, `15-game.js:147`). |
| **Pas de banc de test dans le dépôt.** `tools/` ne contient que `sw-version.js` ; `docs/` n'a que des `.md` et des captures. Les « simulations de 120 courses » citées par les audits ne sont pas versionnées. | `ls tools docs` | Le lot L0 doit **reconstruire** le banc (Playwright + Chromium sont installés dans l'environnement). |
| **Rendu** : `WebGLRenderer({antialias:true})` (`15-game.js:15`), **aucun `toneMapping`** défini nulle part (sortie sRGB brute), une seule lumière solaire avec ombre PCF, environnement = dégradé statique passé par PMREM, ciel = dôme. | `15-game.js:15`, `04d-look.js`, `grep toneMapping` = 0 | Passer à un **mappage tonal** et à de **vrais matériaux** est le plus gros gain à moindre coût (§J). |

---

## 1. Ce que le code corrige dans le plan (et réponses aux **[À CONFIRMER]**)

### 1.1 Corrections déjà appliquées aux documents
| Plan disait | Le code dit | Fait |
|---|---|---|
| L'accueil a **3 portes** | **4 portes** : Carrières `#tPlay`, Course rapide `#tQuick`, **Éditeur** `#tEditor`, Réglages `#tSettings` (`index.html:85-88`, `15-game.js:93-115`) | `01-navigation.md` et `08-feuille-de-route.md` corrigés |
| Mentor inventé « Gaston Perrin », Téo « fils du gérant d'un kartodrome » | **Odile Marchal** (mentor, ex-préparatrice de voitures de course) et **Téo Brandt, fils du concessionnaire** sont **déjà dans le jeu** (`15w-modes3.js:128-150`, `CHAPTERS`) | `02-histoire.md` et `07-…` corrigés : Gaston → Odile |
| Course rapide : l'Histoire est un onglet | Oui : **8 onglets** (Course, À deux, Contre-la-montre, Défi du jour, Défis de la semaine, Championnat, **Histoire**, Éditeur) (`15i-quick.js:10`, `15w-modes3.js:7`, `15x-editor.js:291`) | Conforme ; l'onglet Histoire sort comme prévu |

### 1.2 Réponses aux **[À CONFIRMER]**
| Question | Réponse du code | Décision |
|---|---|---|
| **Que faire de l'ancienne histoire (8 chapitres) ?** (`01-navigation.md` §6) | Elle vit dans `meta.story = {u, m[]}` (`15w-modes3.js:158`) : **`u`** = chapitres débloqués, **`m[]`** = médaille par chapitre. Les chapitres sont des **courses isolées** (catégorie, circuit, objectif `rank/gain/beat/passes`), **sans carrière derrière**. | **Conservée** sous le nom « **Anciens chapitres** » dans le hub Histoire (zéro migration, zéro risque). Ses personnages (Odile, Téo) deviennent le **socle** de la nouvelle histoire. Le trophée `story_end` (`15w-modes3.js:189`) reste. |
| **Calendriers actuels des catégories** (`02-histoire.md` §7) | Chaque catégorie a `CAT_SEASON[cat] = {races, final}` (`13e-catcareer.js:~20`) et ses circuits viennent de `DISC[disc].tracks` (`05c-bodies.js:6`), tirés **au hasard à graine fixe** par `CatCareer.venues` (`13e-catcareer.js:~50`). Les **manches** sont les `CFG.career.venues` (`01-config.js:77`). | Une saison d'histoire **n'utilisera pas** le tirage aléatoire : elle passera un **calendrier explicite** (liste d'ids de manches) à la carrière-fille (§B). |
| **Niveau des adversaires (S1 30, S2 40…)** (`02-histoire.md` §8.5) | Le niveau vient de `CFG.career.divs[div]` (`pace`, `mist`, `prog`, `pay`, `01-config.js:72`) et de `AIProg` (`10-ai.js:23`) ; `Career.skillOf(seed, id)` donne le talent de chaque pilote. | Les chiffres du plan se traduisent en **`div` + `AIProg.v/g/a`** ; on réglera par simulation (§O), pas à la main. |
| **L'« air sale » existe-t-il ?** (`03-realisme.md` §3) | **Partiellement** : `Game.updateDraft` (`15-game.js:298`) calcule l'**aspiration** (`draftV/A`) et une **perte d'appui** `draftGrip: 0.045` (`01-config.js`). Pas de perte d'appui avant **en virage rapide** distincte. | Étendre `updateDraft` : ajouter `c.dirty` (0-1) selon distance/écart latéral, appliqué à `aeroF` du **train avant** (§F). |
| **Sensibilité à la charge des pneus ?** | **Non.** `stepCar` (`05-car.js:234`) utilise **un seul scalaire `grip`** (`carPerf(car).grip × gripK`), pas de charge par roue, pas d'angle de dérive. | Nouveau modèle de pneu **à côté** de l'ancien (§F). |
| **Ligne de course de l'IA ?** | **Non.** L'IA suit un **couloir latéral** (`ai.baseLat + wob·sin`) avec une vitesse limite calculée depuis la courbure (`AI.speedLimit`, `10-ai.js:~42`, `T.cornerRadius`). | Nouvelle ligne de course précalculée par circuit (§G). |
| **Le karting est-il déjà une catégorie complète ?** | Oui : `kart` (`13d-cats.js:9`), 7 kartodromes (`kart1`, `kart2` dans `05g/05i`, `kart3-7` dans `05j-karts.js`), silhouette `kind==='kart'` (`05g-cats2.js:66`), son `PROF.kart` (`14-sound.js:8`). Il manque : boîte, embrayage, pneus de kart propres, dégâts de kart. | Lot L5 = **enrichir**, pas créer. |
| **Kart Arena : état actuel ?** (`06-circuits.md`) | `kart1`, `theme:'kart'` (`05g-cats2.js:7`), piles de pneus **solides** posées par `Barriers` (`04g-barriers.js:27`), `05g-cats2.js:163-166`. Pas de fanions/tente/tableau. | Détails ajoutés au lot L5 par l'atelier de décor. |
| **Format de maillage ?** (`04-graphismes.md` §5.4) | Pas de chargeur dans le bundle. | **Format maison** (`.ovm`, §K) : zéro dépendance, 3 fois plus simple à valider. glTF reste possible via `three-extras.js` si besoin d'importer un jour. |
| **Nombre de circuits** | **≈ 43** définis (`TRACKS` : 8 de base + 5e/5g/5h/5i/5j/5k/5l ; l'éditeur en crée d'autres). Plan : ~45. | Le plan « ~45 » est cohérent : surtout **refaire** les existants, peu d'ajouts. |
| **Nombre de catégories** | **21** (`CATEGORIES`, `13d-cats.js:7-29`), dont 3 « fun » ouvertes (derby, tondeuses, camions monstres). | Cohérent avec le plan. |

---

## A. Navigation, accueil, hub (plan `01-navigation.md`)

| Élément du plan | Où dans le code | Existant | Méthode |
|---|---|---|---|
| **Accueil à 4 portes**, porte **Histoire** en premier | `index.html:81-91` (`#title`, `.doors`) ; `15-game.js:93-115` (`tap('tPlay',…)`) ; `15-game.js:825` (`showTitle`) ; `15h-menus.js:91-100` (`showTitleInfo`) ; style `css/style.css` (`.door`, `.door.main`, `.dart`) | **[EXISTE]** 4 portes, vignettes **SVG** (`carArt`, `trackSvg`) | **[ÉTEND]** Ajouter `#tStory` en tête (classe `main`), reprendre l'ancien `#tPlay` comme **bouton** du hub (`#sbCustom`, §suivant). `tap('tStory', () => this.showStory())`. Ne **pas** supprimer `showCareers/renderCareers/careerAct` (`15h-menus.js:100-150`) : on les rappelle depuis le hub. |
| **Carte « Continuer »**, Entrée reprend la **dernière partie** | `titleEnter` (`15h-menus.js:105`) ouvre `Save.careers()[0]` (sinon `showCareers()`) | **[EXISTE]** « dernière carrière » | **[ÉTEND]** Ajouter dans la sauvegarde `box.last = {k:'story'|'custom', id}` (assainie dans `sanBox`) ; `titleEnter` lit ce champ. |
| **Hub Histoire** (3 emplacements, palmarès, album) | Aucun | — | **[NOUVEAU]** `index.html` : `<div id="storyHub"><div class="scr">…`. Écran construit **comme `#careers`** (`index.html:108`, `15h-menus.js:renderCareers`) : liste de cartes + boutons ; HTML produit en JS, clics par `tap()`. |
| **Saison personnalisée** (l'ancien onglet Carrières, déménagé) | `#careers` (`index.html:108`), `showCareers`, `renderCareers`, `careerAct` (`15h-menus.js`), création `#newc` (`index.html:121`), `renderNewc/startNewCareer` (`15-game.js:928-942`, `15j-career3.js`) | **[EXISTE]** complet | **[ÉTEND]** **Aucune réécriture** : le bouton « Saison personnalisée » appelle `showCareers()`. Ajouter le bandeau permanent (§B.3). Le bouton ← de `#careers` (`tap('crBack'…)` `15-game.js:93`) doit revenir **au hub** et non à l'accueil : paramètre `this._careersBack`. |
| **Chaîne de retour / Échap** | `15-game.js:72-90` (échelle pause/retour), `overlayOpen()` (`:815`), `syncMenu()` (`:816`), `15y-a11y.js` (clavier/lecteurs d'écran) | **[EXISTE]** | **[RISQUE]** Tout nouvel écran doit s'inscrire dans **trois** endroits : l'échelle de retour, `overlayOpen()` (sinon la course tourne derrière) et `15y-a11y.js` (focus). Ajouter `this.storyHubOpen` aux trois. |
| **Course rapide : l'onglet Histoire sort** | `QUICK_TABS.push([… ['story','Histoire']])` `15w-modes3.js:7` ; rendu de l'onglet dans `15w-modes3.js` | **[EXISTE]** | **[ÉTEND]** Retirer `['story','Histoire']` de `QUICK_TABS`, déplacer le rendu de l'onglet (liste des 8 chapitres) vers la section « Anciens chapitres » du hub. |
| **Fond 3D vivant du menu** | `ChaseCam.orbit` (`09-camera.js:9`) : en menu, la caméra tourne autour de la voiture du joueur **sur la grille** | **[EXISTE]** Le fond est déjà la vraie grille | **[ÉTEND]** Pour le paddock : un petit module `Paddock` (décor de stands + éclairage selon `new Date().getHours()`) activé quand `Game.race.state==='menu'` ; réutilise `Pit`, `buildWorld`. Un seul décor chargé. |
| **Panoramique entre écrans** | Transitions CSS seulement | — | **[NOUVEAU]** `Game.transition(fn)` : anime `ChaseCam.orbit` vers une pose cible (0,4 s) puis appelle `fn`. Coupé par `profile.opt.motion` (réduction des mouvements, `15g-ui.js`). |
| **Écran de chargement amélioré** | `#loading` (`index.html:193`), `15zk-finitions.js` (écran « Chargement » avant le calcul lourd) | **[EXISTE]** fixe | **[ÉTEND]** Y afficher : tracé du circuit (`trackSvg`), longueur (`Track.total`), record (`Save`), astuce d'Odile. Aucune donnée nouvelle. |
| **Paramètres d'URL de test** | `15-game.js:147-153` | `track`, `seed`, `menu`, `debug`… | **[ÉTEND]** Ajouter `histoire`, `chapitre`, `voie`, `bench` dans le même bloc. |

### A.2 Écrans qui changent (plan §5) — pointeur
Les écrans `#hub`, `#season`, `#garage`, `#setup`, `#results` (`index.html:114-166`) sont **remplis en JS** (`renderHub` `15-game.js:955`, `showSeason` `:996`, `renderGarage` `:1068`, `renderSetup` `:1037`, `drawResults` `:1294`). Pour y ajouter des éléments d'histoire, **insérer des cartes** depuis une surcouche (modèle : `15k-careerlife.js:149`, qui ajoute `lifeCards()` à l'onglet « next » du QG) plutôt que de réécrire.

---

## B. Moteur d'histoire (plan `02-histoire.md`)

### B.1 Ce qui existe et se réutilise
| Brique | Où | Rôle actuel | Réemploi |
|---|---|---|---|
| **Séquences de récit** `STORY`, `nextStory`, `storyView`, `markStory` | `13b-meta.js:145-175` ; `storyView` redéfini `15k-careerlife.js:77` | Fin de saison : une suite de cartes texte (`when(c,x)`, `title`, `text`) | Modèle de **déclencheurs** (`when`) pour les scènes d'histoire entre manches. |
| **Overlay `#story`** et **`storyChain`** | `index.html:150` ; `15b-meta-ui.js:18-32` | Affiche une carte, bouton « suite », enchaîne | **Lecteur de scènes de base** : on y ajoute portrait, choix multiples, fond de caméra. |
| **8 chapitres** `CHAPTERS`, `storyCfg(i)`, `storyState` | `15w-modes3.js:128-158` | Courses isolées avec intro/outro (Odile, Téo) | Le **format de scène** (`intro[]`, `out`, `rival`, `need`) est le bon ; on le généralise. |
| **Boucle carrière** (calendrier, points, contrats, rival, divisions) | `13-career.js` (`Career`), `13e-catcareer.js` (`CatCareer`), `13c-career2.js`, `13f-career4.js`, QG `15d/15j/15k/15v` | Une carrière = une catégorie, des saisons | La **carrière-fille** de chaque saison d'histoire. |
| **Rival** `c.rival`, `Career4.rivalFor/startRival` | `12-save.js:56`, `13f-career4.js` | Un rival IA persistant | Téo Brandt devient **le** rival d'histoire (forcer `rival` = id de Téo). |
| **Licences C/B/A** `CAT_LIC`, leçons | `15k-careerlife.js:8-60` | Verrou d'accès aux offres | Réutilisé tel quel pour D4/D13 du plan. |
| **Offres d'écuries**, **mercato**, **vieillissement** | `13b-meta.js:100-114`, `15k-careerlife.js:51-64` (`acceptCross`), `13f-career4.js:114` | Offres de fin de saison | Utilisées pour l'**embranchement** (offre Marcel / Inès). |

### B.2 Structure de données (méthode)
```
box.stories[]   (≤ 3)   — NOUVEAU, assaini dans sanBox
  { id, created, played,
    hero:{name, num, colors…},         // déjà dans career.driver
    age, act, chapter, resume:{…},     // point de reprise
    path: 'none'|'oval'|'speed'|'endu',
    rep, rel:{teo, odile, team},       // réputation et relations
    choices:[ ids courts… ],
    tendency:{o,v,…},                  // §B.5
    careerId: 'c…' }                   // lien vers la carrière-fille en cours
```
- **Une saison d'histoire = une carrière normale** de `box.careers[]` marquée `c.story = {sid, ch}` (champ **à ajouter** à `careerDefaults()` `12-save.js:28` et `sanCareer` `:50`, sinon perdu). Avantage : QG, calendrier, mercato, dégâts, argent, trophées — **tout** reste vrai et testé.
- **Isolation** (« la saison personnalisée ne compte pas ») : la liste « Mes saisons » = `Save.careers().filter(c => !c.story)` ; le hub Histoire lit uniquement `box.stories`. Aucun code ne lit l'autre côté.
- **Plafond** : `MAX_CAREERS = 60` (`12-save.js`) : une histoire en consomme ~15-20 sur la durée → les anciennes carrières-filles terminées sont **archivées en résumé** (`hist[]` existe déjà, 60 entrées).
- **Migration** : aucune. `readBox` accepte `v:3` ; `stories` absent ⇒ `[]`. Export/import : `Game.exportSave` (`15-game.js:1124`) + codes texte de `12-save.js` ; ajouter `stories` au `JSON.stringify`.
- **[RISQUE]** `sanBox` supprime tout champ inconnu : **écrire le test** « sauvegarde avec `stories` → recharger → `stories` identique » **avant** tout contenu.

### B.3 Saison personnalisée : isolement
- Bandeau « *Saison personnalisée · ne compte pas dans ton histoire* » : élément `#customBanner` ajouté dans `#hub`, `#season`, `#garage`, `#setup` ; visible si `!this.career.story`. Posé par `Game.syncMenu()` (`15-game.js:816`) qui alterne déjà des classes de `<body>`.
- Catégories débloquées par l'histoire **ouvertes** dans la saison personnalisée : `CAT[k].open` (`13d-cats.js`) + `Save.meta.unlocked` ; ajouter la lecture de `box.stories` dans la fonction de déblocage (chercher `cond:` dans `15j-career3.js`).

### B.4 Lecteur de scènes (méthode)
- Données : `js/15zo-histoire-donnees.js` (**données pures** : objets `{id, when, cards:[{who, text, portrait, choices:[{t, set:{rel.teo:+1}, goto}]}]}`).
- Moteur : `js/15zm-histoire-moteur.js` : `Story.state(box)`, `Story.next(story)` (quelle scène maintenant), `Story.apply(choice)`, `Story.tendency()`. **Pas de DOM** (testable en Node, comme `Career`).
- Écrans : `js/15zn-histoire-ecrans.js` : hub, lecteur (réutilise `#story` + `storyChain`), cartes d'emplacement.
- Texte : **toutes** les phrases passent par `T()` ; le fichier de contenu ajoute ses traductions dans `js/00c-lang-en-histoire.js` (nouveau, chargé juste après `00b`).
- **Radio en course** : `Chatter` (`14b-audio2.js:279`) a déjà un système de phrases radio/voix (`Voice` `:252`) ; ajouter `Chatter.say(who, text)` pour les voix de Sam/Odile, sous-titres par défaut (plan 07 §4.5).

### B.5 « Ce que le jeu observe » (tendance Ovale / Vitesse)
Mesures déjà disponibles par course : `c.passes` (`detectPasses` `15-game.js:716`), `Replay.record`, contacts (`Impacts`, `processImpacts` `:394`), **temps passé en aspiration** (`car.draft`, `updateDraft` `:298`), **freinage tardif** (`car.brk` + `Track.cornerRadius`), **régularité** (variance des tours dans `onPlayerLap` `:740`), **vitesse moyenne** (`p.topSpeed`). → `Story.tendency()` ne fait que **sommer** ces compteurs dans `box.stories[i].tendency` à la fin de chaque course (`Game.settle` `:759`). **Aucune nouvelle mesure physique.**

### B.6 Calendrier explicite d'une saison d'histoire
`CatCareer.venues(c)` (`13e-catcareer.js:~50`) construit la liste des manches (tirage à graine). Méthode : si `c.story`, retourner `STORY_CAL[c.story.sid]` (liste d'`id` pris dans `CFG.career.venues`, `01-config.js:77`, ou **ajouter** des manches à ce tableau) au lieu du tirage. `races(c)` suit (`CAT_SEASON`).

### B.7 L'embranchement (plan §6)
- **Question du gala** : une carte `#story` avec choix (pas de modal séparé).
- **Offres** : `CareerLife.acceptCross` (`15k-careerlife.js:62`) fait déjà « changer de catégorie + écurie + salaire » ; l'embranchement l'appelle avec `{cat:'stock'…}` (voie Ovale) ou `{cat:'indy'…}` (voie Vitesse).
- **Séance de Vallon / soirée Vieux béton** : ce sont des **courses spéciales** → modèle `Modes` (`15e-modes.js` : médailles, sans argent) ou `CHAPTERS` (`kind:'rank'`). Circuit `vallon` existe (`05e-content.js:10`), `fnight` aussi.
- **Reprendre l'embranchement** : `box.stories[i].resume` = copie JSON de la carrière-fille **avant** le gala ; « Revivre » = recréer la carrière depuis cette copie.

### B.8 Trophées d'histoire (24)
Les trophées s'appellent `ACH` dans le code (`13b-meta.js:178`) ; des fichiers y **ajoutent** par `ACH.push(…)` (`13f-career4.js:326`, `15w-modes3.js:184`, `15x-editor.js:285`), avec leur famille et leurs points dans `ACH_META` (`15w-modes3.js:192`, `ACH_FAM` `13f-career4.js:362`) ; chaque trophée = `{id, name, desc, ok(m)}` où **`m` est `meta` seulement**, évalué par `checkTrophies` (`15-game.js:807`).
**Méthode** : ne **pas** faire lire `box.stories` par `ok()`. À la place, le moteur d'histoire pose des drapeaux dans `meta.sflags = {id:1}` (champ **à ajouter** à `metaDefaults`/`sanMeta`, `12-save.js`) au moment des événements (`Story.award('s1_podium')`), et les 24 trophées sont `{ id, …, ok: (m) => !!(m.sflags && m.sflags.id) }` + une ligne `ACH_META`. Les trophées restent **communs** à l'histoire et aux saisons personnalisées, comme prévu (`01-navigation.md` §3).

---

## C. Sauvegarde et migration (plan `01-navigation.md` §6)

| Besoin | Où | Méthode |
|---|---|---|
| Ajouter `stories`, `last` | `12-save.js` : `emptyBox` (`:205`), `sanBox` (`:206`), `write` (`:247`) | `emptyBox()` + `stories:[], last:null` ; `sanBox` : `b.stories = (Array.isArray(d.stories) ? d.stories : []).slice(0,3).map(sanStory)` ; écrire `sanStory` (champs bornés comme `sanCareer`). |
| Lien carrière-fille | `careerDefaults` (`:28`) et `sanCareer` (`:50`) | Ajouter `story: null` puis `o.story = c.story && typeof c.story==='object' ? {sid:int(...), ch:int(...)} : null`. |
| Copie de secours / données abîmées | `readBox` (`:219`) : `.secours`, `.abimee`, `.ancienne` | **[EXISTE]** couvre déjà tout, y compris les nouveaux champs. Ajouter un test hostile (JSON tronqué avec `stories` corrompu). |
| Point de reprise à chaque chapitre | `Game.persist` (`15-game.js:701`) | Dans `Story.checkpoint()`, copier `JSON.stringify(career)` dans `story.resume` ; **taille** : une carrière ≈ quelques Ko, 3 histoires OK (limite `localStorage` ~5 Mo : vérifier `write()` renvoie `ok`). |
| Export/import d'une histoire | `Game.exportSave` (`:1124`), codes dans `12-save.js` | Ajouter `stories` à l'objet exporté, et plafonds à l'import (`sanStory`). |
| Test « modifier l'une ne change pas l'autre » | — | Test Node : charger `12-save.js` dans un `vm` avec `window.localStorage` factice. |

---

## D. Traduction FR/EN (plan §12 de `02`)

- `T('…')` partout (`00-i18n.js:6`). Les chaînes **avec variables** : `T('Tour {n}', {n:3})`.
- Le texte statique de `index.html` est traduit par `translateDom` (`00-i18n.js:~18`) : tout nouveau bloc HTML statique est repris tout seul.
- Contrôle : ouvrir chaque écran en EN et lire `I18N.missing` (déjà alimenté par `T`). **Test L0** : parcourir tous les écrans et exiger `missing.size === 0`.
- **[RISQUE]** Le français sert de clé : modifier une phrase française **casse** sa traduction. Pour les phrases d'histoire, utiliser des **clés stables** (`T('story.s1.m1.intro1')` avec dictionnaire FR **et** EN) plutôt que de la prose comme clé.

---

## E. Carrière, catégories, voitures — données (plan `02`, `05`)

| Élément | Où | Existant | Méthode |
|---|---|---|---|
| **Liste des 21 catégories** | `CATEGORIES` `13d-cats.js:7-29` : `{id,name,disc,open,eco,col,desc,cond}` | **[EXISTE]** | Ajouter `family` (karting/ovale/monoplace/gt/terre/drift…) pour les HUD par famille (plan 07 §1.3). |
| **Disciplines** (silhouette, physique) | `DISCIPLINES` `05c-bodies.js:6` + `05e/05f/05g` (`Object.assign(DISCIPLINES…)`) ; `k:{vMax,accel,grip,brake,mass,draft,wear}` ; `AERO_OF` | **[EXISTE]** : la physique d'une catégorie = **6 multiplicateurs** + 1 coefficient d'appui | **[ÉTEND]** La « fiche de réalité » (plan 03 §1) = **nouvelle table `REAL[disc]`** (masse réelle, puissance, Cx, Cz, adhérence, freinage) qui **remplace** `k` par catégorie au fur et à mesure (flag `Phys.mode===2`). |
| **3 modèles par catégorie** | `CAR_MODELS` `13e-catcareer.js:27` (`std/sprint/muscle`, `klass 0/1/2`) | **[EXISTE]** identiques pour toutes | Remplacer les noms/effets par **modèle réel fictif** par catégorie : `CAR_MODELS[cat]` (tableau). `selectModel/buyModel` (`:~70`) restent. |
| **Calendriers** | `CAT_SEASON` (`13e-catcareer.js:~20`), `venues` (`01-config.js:77`) | **[EXISTE]** | Voir §B.6. |
| **Argent / économie** | `eco` par catégorie, `costs()` (`13e-catcareer.js`), `CFG.eco` | **[EXISTE]** | Ajouter le **prix de la location de kart** et les dépenses de l'histoire dans `costs`. |
| **Écuries et pilotes fictifs** | `TEAMS`, `LIVERIES` (`10-ai.js:8`), `Meta.teamOf` | **[EXISTE]** | Marques **inventées** (D14) : ajouter les noms dans `TEAMS` ; livrées dans `LIVERIES`. |
| **Livrée** (peinture, motifs, numéro, logos) | `05d-livery.js:40-100` (`bodyColorFn`, `digitAtlas`, `LOGOS`, `setLogos`) ; `15q-custom.js` | **[EXISTE]** motifs par **fonction de couleur par sommet** | Voir §K (voitures). |

---

## F. Physique (plan `03-realisme.md`)

### F.1 Ce que fait le moteur aujourd'hui (réalité du code)
`stepCar(car, h)` — `05-car.js:234-328` — est un **modèle 2D simplifié** :
- **Longitudinal** : `vf += accel·thr·gk·(1 − (vf/vMax)^1,6)·h` ; traînée de lâcher de gaz `coastA + coastB·vf²` ; freinage `vf −= brake·gripK·brk·h` (**pas de transfert de charge, pas de blocage, pas d'ABS**).
- **Latéral** : un **scalaire** `grip` (`carPerf`, `05-car.js:205`), écrêtage de la vitesse latérale, accélération angulaire plafonnée `yawAcc` (`01-config.js:110-126`). **Pas d'angle de dérive, pas de charge par roue, pas de température par pneu.**
- **Boîte** : **4 rapports** (`GEARS`, `05b-mech.js:5`), la poussée reste celle du modèle de base (« les rapports servent au son et à l'affichage »), sauf en manuel (rupteur, embrayage).
- **Gommes** (`COMP` `04b-phys.js:15` : 4 types) : `grip`, `wear`, température idéale `topt` ; `tireTempGrip(car)` (`:46`). Réglages `SETUP_DEF` (`:28` : appui, pression, carrossage, équilibre, raideur, biais, rapports, gommes, carburant) = **9 curseurs −5…+5** qui **modifient les scalaires**.
- **Aéro** : `aeroF(a, v)` (`05-car.js:198`) : 1 + a·(v²/…) ; `AERO_OF[disc]` (`05c-bodies.js`). Pas d'effet de sol, pas de DRS réel (DRS = bonus de `vMax` en `15n-race.js`).
- **Surfaces** : 4 (`surf` 0 asphalte / 1 bas-côté / 2 herbe / 3 gravier) : `gripK`. Glace/terre = `def.gripK`, `def.surface` (`03-track.js`).
- **Météo** : `Weather` (`04b-phys.js:52`) : `rain`, `wet`, `windX/Z`, `tAir`, `tTrack` ; mouillé = facteur `wetK` sur `grip`. **Pas d'état local de piste** (même `wet` partout).
- **Pas de pas de temps fixe** : `n = ceil(dt·PH.hz)` sous-pas (`15-game.js:337`, `PH.hz = 120`), donc **non déterministe** d'une machine à l'autre ; la graine ne rend déterministe que **l'IA et la grille** (`mulberry32`).

### F.2 Méthode : un nouveau modèle **derrière un interrupteur**
1. **Interrupteur** : `PHYS_MODES` (`04b-phys.js:7`) a 2 entrées (Arcade, Simulation). Ajouter une 3ᵉ **« Réaliste »** (`real:true`). `Phys.real` lu par `stepCar`. **Arcade et Simulation ne changent pas d'un octet** : c'est la garantie « 0 régression » du plan.
2. **Nouveau fichier `js/05n-pneus.js`** (chargé après `05-car.js`) : `TireModel.step(car, h)` (modèle à **courbe de Pacejka simplifiée** : `μ(Fz)`, angle de dérive, glissement, température 3 zones, usure). Le **cercle d'adhérence** (CORRECTIONS_6) existe déjà sous forme d'écrêtage ; on le remplace par la force combinée.
3. **Branchement** : dans `stepCar`, juste après le calcul `grip` (`:249`), `if (Phys.real) return stepCarReal(car, h)` : **un seul point d'entrée**, l'ancien code reste le chemin par défaut.
4. **Transfert de charge** : `car.mass`, `car.inertia` (`carInertia`, déjà calculé dans `applyDiscipline`, `05c-bodies.js`), `setVehDim` (empattement/voie) donnent tout ; ajouter `h_cg` par discipline dans `REAL`.
5. **Aéro** : étendre `aeroF` en `{Cx, Cz_avant, Cz_arrière, ground}` ; **air sale** = `car.dirty` calculé dans `Game.updateDraft` (`15-game.js:298`), qui multiplie `Cz_avant`.
6. **Moteur et boîte** : courbe de puissance par catégorie (`REAL[disc].curve` : 8 points) ; **rapports réels** remplacent `GEARS` en mode Réaliste ; la poussée dépend du rapport (la poussée « constante de base » n'a plus cours).
7. **Freins** : température/fading dans `Mech` (`05b-mech.js`) ; `car.brk` → pression → force.
8. **Dégâts mécaniques** : `Mech.step` (`05b-mech.js`) gère déjà **crevaison, surchauffe, casse moteur** ; ajouter casse de suspension/direction (désalignement = `car.toe` ajouté au braquage).
9. **Carte d'état de piste** (humidité/gomme/température **par secteur**) : tableau `Track.state[i]` (i = secteur de 20 m), mis à jour par `Weather.update` et par le passage des voitures ; lu par `stepCar` via `Track.stateAt(s, lat)`. Le rendu lit **le même tableau** (§I.2, « Carte d'état de piste visible »).
10. **Fiches de réalité + banc** : `tools/harness/real-bench.js` : lance un véhicule seul sur un tracé standard (accélération 0-100, 100-0, cercle de 50 m, pente) et **compare aux valeurs de la fiche à ±10 %**. Voir §O.
11. **Kart** (exemple du plan 03 §5.1) : discipline `kart` : pas de différentiel (essieu rigide ⇒ **sous-virage à l'entrée, survirage au lâcher** modélisé par un terme de couple de lacet dû au blocage), moteur 2 temps à **plage étroite de puissance** (courbe à 8 points, pic étroit), embrayage centrifuge. Tout dans `REAL.kart` + un `if (disc==='kart')` dans `stepCarReal`.

### F.3 Réglages et ingénieur (plan 03 §7)
- **UI** : `renderSetup`/`setupAct` (`15-game.js:1037-1058`) ; `SETUP_DEF` est une **table** : ajouter des lignes (pincement, hauteur de caisse, ressorts, barres, amortisseurs, différentiel, frein) **par famille** (`SETUP_DEF` filtré par `CAT[cat].family`).
- **Effet** : aujourd'hui `setupK` pondère des scalaires (`Phys.setupK`) ; en mode Réaliste chaque curseur modifie **un paramètre physique** (ex. raideur ⇒ transfert de charge avant/arrière).
- **Ingénieur Sam** : texte de conseils = fonction pure `advise(car, lapData)` qui lit les **températures, usures, sous/survirage** mesurés (compteurs par tour ajoutés à `onPlayerLap`, `15-game.js:740`) → phrases `T()`. Voir `Chatter` (§B.4).

---

## G. Intelligence artificielle (plan `03-realisme.md` §8)

| Élément | Où | Existant | Méthode |
|---|---|---|---|
| **Structure** | `AI` `10-ai.js:24` : `make`, `speedLimit`, `control`, couloir `LANE_MIN/MAX`, modes `follow/pass`, `blockCool`, `react` | **[EXISTE]** **pure-pursuit sur un couloir latéral** + vitesse limite par courbure (`T.cornerRadius`) | Garder `control` pour la **gestion du trafic** (déjà riche : aspiration, dépassements, drapeaux, stands, croisement en 8, relance). Remplacer **seulement** la cible latérale `latT` et la vitesse cible par une **ligne de course**. |
| **Ligne de course** | — | — | **[NOUVEAU]** `js/10b-ligne.js` : `Line.build(trackId)` calcule **hors-ligne** (au chargement, 20 ms/circuit) une table `{s, lat, v}` tous les 5 m par **optimisation de courbure minimale** (itération : relaxer `lat` vers l'extérieur→corde→extérieur, respecter `±(HW−2,6)`), puis **profil de vitesse** par passes avant/arrière avec `carPerf` + `cornerSpeed` (le même que `speedLimit`). `latT = Line.lat(s + look)`. |
| **Une ligne par catégorie** | `carPerf(car)` donne `grip, brake, vMax` | **[EXISTE]** | La table de vitesse dépend de la voiture : calculer **une fois par (circuit, catégorie)** et la mettre en cache (`Line.cache[id+disc]`). |
| **Pas de rattrapage caché** | `CatchUp` (`15i-quick.js`) : +2,5 % caché, option `Save.quick.last.cu` ; `Meta.paceMul` | **[EXISTE]** et **activé par défaut** (`cu: 1`, `12-save.js:37`) | Mettre `cu: 0` par défaut ; garder l'option « Rattrapage » **visible** (réglage). Les écarts de niveau viennent de `skill`. |
| **Erreurs et personnalités** | `ai.skill`, `ai.aggr`, `TRAITS` (`10-ai.js`), `wob` | **[EXISTE]** bruit sinusoïdal | **[ÉTEND]** Remplacer `wob` par des **erreurs discrètes** : freinage tardif (pic de `lat`), blocage de roue (perte de vitesse), erreur de ligne (décalage 0,5-1,5 m pendant 1 virage) ; tirées de `rng` **seedé**. |
| **Déterminisme** | `mulberry32(seed)` (`10-ai.js:18`) ; `Game.rand()` (`15-game.js:11`) | **[EXISTE]** pour l'IA ; l'audit 6 comptait « 79 hasards hors graine » ; il reste **51 occurrences de `Math.random`** dans 20 fichiers (dont `15-game.js` 11, `14-sound.js` 6, `15s-pitlife.js` 5, `05b-mech.js` 4) : à trier entre **simulation** (à seeder) et **effets** (à laisser) | Remplacer par `Game.rand()` partout où `Math.random` influe sur la **simulation** (pas sur les effets). `grep -c "Math.random" js/*.js` donne la liste. Nécessaire pour les tests du banc. |
| **Métriques d'acceptation** (plan 03 §8.5) | — | — | `tools/harness/ai-bench.js` : 100 courses sans joueur, mesure écart de temps au tour vs référence, dépassements/course, contacts/course, sorties de piste. |

---

## H. Règles, incidents, météo, stratégie (plan `03-realisme.md` §9-10)

| Élément | Où | Existant | Méthode |
|---|---|---|---|
| **Drapeaux, voiture de sécurité, relance** | `Rules` `15c-rules.js:88`, `updateCaution` `15-game.js:470`, `PaceCar` | **[EXISTE]** | Réglages de relance par série dans `RULESETS` (`12-save.js`, `Save.RULESETS`). |
| **Pénalités / commissaires** | `Rules` (direction de course), `15o-rules2.js` (limites de piste, drapeau rouge) | **[EXISTE]** | Ajouter la **durée** et le **barème** (5 s / drive-through / stop-and-go) par série. |
| **Incidents réalistes** | `Incidents` `15z-incidents.js:18` (jaune local, épaves, remorquage, `tow`) | **[EXISTE]** | Compléter : **drapeau bleu** (voiture lapée), **drapeau noir**. |
| **Qualifications** | `Qualy` `15c-rules.js:251`, `15o-rules2.js` | **[EXISTE]** (1 tour, 3 tours, élimination) | OK. |
| **Départs par discipline** | `15n-race.js` (lancé, arrêté aux feux, tour de formation) | **[EXISTE]** | OK. |
| **Stands** | `Pit`/`PitCrew` `07-pit.js`, `03b-pits.js`, `04f-pits.js`, `15s-pitlife.js`, `PitPlay/PitGame` (`15c-rules.js`), `updatePits` `15-game.js:593` | **[EXISTE]** chorégraphie complète | Limiteur, pénalités de vitesse : existent. |
| **Stratégie pneus/carburant à l'échelle** | `15zj-strategie.js` (`RaceK`, `STRAT_WIN`, `TYRE_CAP`…) | **[EXISTE]** | Brancher les **nouvelles gommes** (`COMP` ajouter id) et l'**usure par pneu** (4 valeurs au lieu d'un scalaire `car.tyre`). |
| **Météo** | `Weather` `04b-phys.js:52` ; `Rain` `06b-night.js:100` ; `weatherLook` `15-game.js:667` ; `Drops` `15l-ambiance.js:134` ; `Amb` flaques `:165` | **[EXISTE]** pluie/vent/température, **uniforme** | **[NOUVEAU]** Carte d'état (§F.2.9) ; prévision (`plan.forecast` existe) ; **averse locale** : `Weather.cell = {s, r}` tournant le long du circuit. |
| **Heure et lumière** | `skies` (`SKIES` `12-save.js`), `Game.applyScene` `15-game.js:675`, `raceSky` `:238`, `buildSky` `04-world.js:239` | **[EXISTE]** 6 ciels fixes (jour, nuit, crépuscule…) | **[ÉTEND]** Ciel **continu** : paramètre `t` (0-24 h) ; couleurs/soleil interpolés (§J.2). |

---

## I. Circuits et décor (plan `06-circuits.md`)

### I.1 Comment un circuit est défini
`TRACKS[id]` (`03-track.js:9`, puis `Object.assign(TRACKS,…)` dans `05e/05g/05h/05i/05j/05k`, `05l`, éditeur `15x/15ze`) :

```
{ id, name, width, bankDeg, bankRamp, apron, apronOuter, wallGap, infield,
  lapEst, speedGoal, theme, surface, gripK, noLake, terrain, asph:[2 couleurs],
  pal:{ grass, talus, ground, hills, peaks, snow, trees, mesa, dunes, rock, … },
  segs:[['S', longueur], ['A', angle°, rayon, banked]…],        // droites et ARCS uniquement
  hills:[[u, hauteur, largeur]…], bumps:[[u, hauteur]…], prof:[[u,h]…],
  tunnels:[[seg, début, fin]…], gorge:{…}, bridge:{…}, jumps, mixed, joker, aiR, field… }
```
- **Géométrie** : `Track.configure(def)` (`03-track.js:47`) construit une suite de **segments droits et d'arcs de cercle** (aucune clothoïde, aucune spline), calcule `frame(s)` et `project(x,z)` **analytiquement**, `elevAt(s)` (collines gaussiennes + bosses + profil), dévers par arc (`bank`), pont/croisement.
- **Largeur** : **constante** (`width`). **Pas de bordures (vibreurs) en données**, pas de zone de dégagement par virage, pas de dévers par point.
- **Rendu** : `buildWorld(parent)` (`04-world.js:69`) échantillonne tous les **2,5 m** (`N = total/2.5`), construit des **rubans** (`strip`, `strip2`) en **couleurs de sommets** (aucun UV, aucune texture), murs, bordures, tribunes (`TRACK_STYLES` `:25`, 6 styles tirés du hash de l'id), ciel `buildSky` (`:239`), décor `buildScenery` (`04c-scenery.js:23`), décor de lieu (`15r-tracks3.js`, `15zc-decor.js`), stands (`04f-pits.js`), protections (`04g-barriers.js`).

### I.2 Ce qui change pour « BIEN meilleur » et **comment**
| Chantier | Où | Méthode |
|---|---|---|
| **Tracés réalistes** (courbes douces, largeur variable, dévers variable, dénivelé, épingles) | `03-track.js` `configure`, `frameRaw`, `project`, `cornerRadius`, `heightAt` | **[ÉTEND]** Ajouter un type de segment **`['C', angle°, R0, R1]`** (**clothoïde / rayon variable**) évalué en **intégrale numérique pré-tabulée** (la fermeture analytique disparaît, mais `configure` échantillonne déjà tous les mètres pour le centrage, `O.closeErr`). Ajouter `def.widthAt = [[u,w]…]` et `def.bankAt = [[u,deg]…]`. **`frame()` et `project()` gardent leur signature** : tout le reste du code (physique, IA, caméra) n'a rien à savoir. **[RISQUE]** `project` analytique devient recherche locale par tabulation : à tester sur les 43 circuits. |
| **Reproduire** la sensation de circuits (inventés, inspirés) | données `segs` | Écriture **à la main** dans `js/05o-circuits6.js` d'après des profils de courbure typiques ; vérification : longueur, nombre de virages, temps au tour visé (`lapEst`, `speedGoal`) via le banc. |
| **Textures de piste** (asphalte usé, béton, terre, gravier, herbe, glace) | `strip(...)` produit des quads en couleur de sommet | **[NOUVEAU]** Ajouter **UV** (`u = s/8`, `v = lat/W`) aux quads (`GeoBuilder.quad` `02-utils.js:34` à étendre), matériau **`TrackMat`** (`MeshStandardMaterial` + `map/normalMap/roughnessMap` en **tableau de textures** ou atlas), mélangé par **couleur de sommet = masque** (asphalte/gomme/humide). Textures générées par l'atelier (`04-graphismes.md` §5, `tools/atelier/`) et servies par les paquets (§O.1). |
| **Carte d'état de piste visible** (trace de gomme, humide, huile, poussière) | `Amb` (`15l-ambiance.js:165`) a déjà **une bande de gomme** et **des flaques** | Remplacer la bande unique par une **texture d'état** `RGBA` 1024×16 (s × lat) dont le canal R = gomme, G = humidité, B = débris, A = chaleur ; mise à jour **GPU** (`DataTexture.needsUpdate`) toutes les 0,25 s depuis `Track.state[]`. Le shader de piste la lit (`onBeforeCompile`, comme `Look` `04d-look.js:13`). |
| **Vibreurs, bordures, dégagements** | `buildWorld` (bordures en `strip` de couleurs) | Nouveau champ `def.kerbs = [[s0,s1,lat,w]…]` généré **automatiquement** aux virages de rayon < seuil ; géométrie dentelée + **effet sur la physique** (`stepCar` : bruit vertical, `Rumble` `15u-ui3.js:14`). |
| **Barrières** | `Barriers` `04g-barriers.js:27` : `BARRIER_LIST = wall,safer,rail,tyre,hay` (**solides**, dégâts par matériau) | **[EXISTE]** : ajouter murs de béton à profil, rails à poteaux, filets, **barrières Tecpro**, grillages. Chaque type : `{mat, restitution, dmg}` dans `BARRIER_MATS` (`:17`). |
| **Tribunes et foule** | `crowdQuads` (`04-world.js:35`), `CROWD`, `Podium` | Passer de plans colorés à des **billboards animés** (atlas de foule, instances) ; flash d'appareils déjà en Hyper Max (`15zc-decor.js`). |
| **Décor 3D** (arbres, bâtiments, rochers, terrain) | `buildScenery` `04c-scenery.js:23` (arbres, panneaux publicitaires `makeAdAtlas` `:10`, nuages `buildClouds` `:104`) ; `mountainGeo` (`04-world.js:50`) ; `terrain:true` | **[ÉTEND]** Bibliothèque d'**éléments instanciés** (`InstancedMesh`) fabriqués par l'atelier : 8 espèces d'arbres, rochers, bâtiments modulaires, poteaux ; terrain en **heightmap + splat map**. Respecter les `scen` des niveaux (`GFX_LV`). |
| **Ciel** | `buildSky(scene)` `04-world.js:239` : dôme | Voir §J.2. |
| **Ponts, tunnels** | `05l-ponts.js`, `Track.bridge` (`03-track.js:~95`), `tunnels` + `15r-tracks3.js` (lumière qui baisse à l'entrée) | **[EXISTE]** : ajouter réverbération sonore (§M) et éclairage de tunnel. |
| **Stands** | `makePit` (`03-track.js:51`), `03b-pits.js`, `04f-pits.js`, `15s-pitlife.js` | **[EXISTE]** complet ; l'habillage visuel suit §J. |
| **Éditeur** | `15x-editor.js` (pièces), `15ze-editor2.js` (éditeur 2D, `makeDef` → `TRACKS[c.id]`) | **[ÉTEND]** Seulement si le nouveau type de segment `'C'` doit être éditable (point à décider au lot 12). Sinon l'éditeur reste tel quel : il produit des `segs` S/A valides. |

---

## J. Moteur de rendu v2 et graphismes (plan `04-graphismes.md`)

> L'état actuel est décrit au §0. **Le plus gros gain pour le moins de risque** vient des 4 premières lignes.

| # | Chantier | Où | Existant | Méthode |
|---|---|---|---|---|
| J.1 | **Chaîne couleur + mappage tonal** | `15-game.js:15-18` (création du renderer) ; `Post` `15l-ambiance.js:89` | `renderer.outputColorSpace` par défaut (sRGB) ; **aucun `toneMapping`** ; `Post` écrit directement la couleur | `renderer.toneMapping = THREE.ACESFilmicToneMapping` (ou `AgXToneMapping`, dispo r187) + `toneMappingExposure` piloté par heure. Les matériaux « sans éclairage » (`MeshBasicMaterial`) doivent avoir `toneMapped:false` (HUD, ciel). **[RISQUE]** tout le jeu change de teinte : régler les **palettes** (`pal`, `TRACK_STYLES`) après. Test : banc de captures (§O). |
| J.2 | **Ciel physique** | `buildSky` `04-world.js:239` ; `Game.raceSky` `15-game.js:238`, `applyScene` `:675` | Dôme à dégradé + nuages `buildClouds` | Shader de ciel **analytique (Preetham/Hosek simplifié)** piloté par `sunDir` (donc par l'heure) ; soleil = disque, halo ; nuages en **billboards instanciés** + ombre portée sur la piste via la carte d'état. Réutilise `Look.apply` pour la direction de la lumière. |
| J.3 | **Éclairage par l'image (IBL) et sondes** | `Look.envMap` `04d-look.js:36` (dégradé statique + PMREM) ; `Amb` CubeCamera `15l-ambiance.js:165-232` | 1 env statique, 1 CubeCamera pour le mouillé | À l'ouverture du circuit : **rendre le ciel+décor** dans un `CubeRenderTarget`, `PMREMGenerator.fromCubemap` → `scene.environment`. **Sondes de lumière** : 4-8 cubemaps **précalculées par l'atelier** pour chaque circuit, interpolées selon `s` (deux sondes voisines, mélange dans `onBeforeCompile`). |
| J.4 | **Ombres** | `Look.apply` `04d-look.js:47-60` : une `DirectionalLight` PCF, carte 1024/2048/4096, étendue 70/115 m qui **suit le joueur** (`update` `:64`) | **[EXISTE]** | (a) `PCFSoftShadowMap` → **VSM** ou PCF à rayon réglable ; (b) **2 cascades** : une 2ᵉ `DirectionalLight` (étendue 400 m, 2048², `castShadow` seulement sur la piste/murs) ; (c) **AO précalculé en couleurs de sommets** pour tout le décor statique (calculé par l'atelier ou au chargement dans `buildWorld`), gratuit à l'exécution. |
| J.5 | **Matériaux** | `Look.paintStd` (`04d-look.js:56`, carrosserie `MeshStandardMaterial` vertexColors, metalness 0,28, roughness 0,36) ; `carMat` ; grain via `onBeforeCompile` (`:13`) | Un seul matériau « peinture » | Bibliothèque `Mat` (`js/04h-matieres.js`) : `paint` (**`MeshPhysicalMaterial`** : clearcoat, flakes en normal map), `rubber`, `glass` (transmission simulée), `chrome`, `carbon`, `asphalt`, `concrete`, `grass`, `gravel`, `dirt`, `snow`, `water`. Chaque matériau : un seul `MeshStandardMaterial/Physical` + `onBeforeCompile` partagé (grain, usure). |
| J.6 | **Réflexions** | `Look` (env), `Amb` (flaques, cubecam), `Mirror` (`09b-replay.js:7`) | partiel | Réflexions **plan** sur route mouillée (rendu miroir basse résolution de la scène au-dessus de la piste, **seulement quand `wet > 0,3`**) ; reste par IBL. |
| J.7 | **Post-traitement** | `Post` `15l-ambiance.js:89-133` : **un seul passage plein écran** : flou de mouvement radial, profondeur de champ à 9 prises, vignette, saturation | **[EXISTE]** (niveau Hyper) | Ajouter, dans `Post` (qui a déjà `tColor`, `tDepth` et une cible multi-échantillons `ms`) : **bloom** (chaîne de 5 réductions/agrandissements), **SSAO demi-résolution** (depuis `tDepth`), **correction colorimétrique 3D (LUT 32³)**, **anti-aliasing** : MSAA déjà (`antialias:true` + `ms`) ; ajouter **FXAA/SMAA** pour les niveaux sans MSAA. Chaque effet : un `uniform` activé par niveau (`GFX_LV`). |
| J.8 | **Atmosphère, brume, météo visuelle** | `scene.fog` (réglé dans `weatherLook` `15-game.js:667`) ; `Rain`/`Night` (`06b-night.js`) ; `Drops` (`15l-ambiance.js:134`) ; `FX` (`06-fx.js:5` : fumée, étincelles) | **[EXISTE]** pluie en traînées, gouttes sur l'écran, embruns | Brume de **hauteur** (exp. height fog) dans le shader de décor ; **embruns** derrière les roues (`FX` : émetteur supplémentaire conditionné à `Weather.wet` et `car.speed`) ; reflets de phares sur le mouillé (via la carte d'état). |
| J.9 | **Particules** | `FX` `06-fx.js:5` (**un seul objet instancié** : débris + étincelles, un nuage de points pour fumée/flammes) | **[EXISTE]** performant | Remplacer le **nuage de points** de fumée par des **sprites instanciés orientés caméra** avec atlas de fumée (atelier) et **ombrage** léger. Même interface `FX.emit(...)`. |
| J.10 | **Niveaux graphiques** | `GFX_LV` (`04e-gfx.js:10-18`, 6 niveaux : Ultra bas…Hyper Max : `ratio, look, scen, lod, ss`) ; `Gfx.bench` (`:31`) ; `Game.applyQuality` (`15-game.js:682`), `15m-perf.js` (auto) | **[EXISTE]** | Chaque nouveau chantier **déclare le niveau minimal** (J.1 tous ; J.4(b) Haut+ ; J.3 sondes Hyper ; J.7 bloom Haut+, SSAO Hyper+) dans `GFX_LV` (`bloom:1, ssao:1…`). Le benchmark compte déjà **triangles, appels de dessin** (plan : budgets). |
| J.11 | **Mode Photo / replay cinéma** | `Photo` (`09b-replay.js:154`), `Replay` (`:69`, **enregistre seulement positions**), `Game.openPhoto` `15-game.js:1422` | **[EXISTE]** photo orbitale | Mode Photo : accumulation temporelle (**N rendus avec jitter sous-pixel moyennés** sur une cible `FloatType`) = anti-crénelage parfait, ombres douces ; sliders : exposition, focale, profondeur de champ, filtre. Le **replay** doit enregistrer aussi **angle de volant, roues, dégâts, `dents`** (`Replay.record(dt, cars)` `15-game.js:~358`) pour qu'une rediffusion montre les voitures abîmées. |
| J.12 | **Interface (rendu)** | `css/style.css` ; `Cockpit.overlay` (`15zb-vehicules.js:91`) | CSS | Charte (plan 07) par variables CSS ; icônes en SVG générés. |

**Performance (plan §2.11)** — le code a déjà : instanciation (foule, nuits, pluie, débris), LOD (`lodBox`, `CarLOD` `04e-gfx.js:19`), adaptation de résolution (`Game.adapt` `15-game.js:1449`, `15m-perf.js`), limiteur d'images (`frameCap` `:252`). **À ajouter** : fusion statique du décor par chunk, `renderer.info` affiché en `?debug=1`.

---

## K. Voitures (plan `05-voitures.md`)

### K.1 Comment une voiture est construite aujourd'hui
- **Géométrie** : `buildCarGeometry` (`05-car.js:63`, stock-car) et `buildBody(kind,…)` (`05c-bodies.js:~25`, `05e-content.js`, `05f-gp.js`, `05g-cats2.js`) assemblent des **boîtes arrondies** (`lodBox` `04e-gfx.js:60`, `roundGeo` `:48`) déformées (`deform` `05-car.js:27`) via `GeoBuilder` (`02-utils.js:34`), avec **couleurs de sommets** : tout est **un seul maillage fusionné** + roues/pièces séparées (aileron, lame avant, rétroviseurs = `PART`, `05b-mech.js`).
- **Peinture** : `bodyColorFn(pattern, body, acc, dark, …)` (`05d-livery.js`) : **fonction par sommet** (rayures, damier, flammes…), `digitAtlas` (numéros), `LOGOS`/`setLogos`, autocollants et jantes (`15q-custom.js`).
- **Dégâts** : `dentCar(car, ev)` (`05-car.js:479`) enfonce des **sommets** (CPU), file `car.pend`, `flushDents(car, budget)` (`:539`, 4 par image) ; pièces détachées `Parts` ; fumée/feu `emitSmoke`.
- **Roues** : `15zb-vehicules.js` (os de squelette, roues qui tournent et braquent) ; détails Hyper Max `15zh-details.js` (disque percé, étrier, écrou).
- **Cockpit** : `Cockpit` `15zb-vehicules.js:91` (volant, mains, planche de bord).
- **Son** : `PROF[disc]` `14-sound.js:8`, une signature par discipline.

### K.2 Méthode
| Chantier | Méthode |
|---|---|
| **Qualité de carrosserie** (courbes réelles, pas des boîtes) | L'**atelier** (`tools/atelier/cars/`) produit, pour chaque modèle, un maillage **subdivisé et lissé** (profils de sections + loft) en Python (numpy, déjà disponible via PyPI), exporté au **format `.ovm`** (§K.3). Le jeu **charge** ce maillage au lieu d'appeler `buildBody` ; `buildBody` reste en **secours** (niveau Ultra bas, échec de chargement). |
| **Pièces séparées pour les dégâts** | Le maillage `.ovm` est découpé en **groupes** (aile AV G/D, capot, pare-chocs…, cf. `PART`) ; `dentCar` déforme les sommets d'un groupe ; **détachement** = le groupe devient un mesh indépendant (déjà fait pour 4 pièces). |
| **Matériaux** | Un maillage = ≤ 6 matériaux (`Mat.paint`, `glass`, `rubber`, `chrome`, `carbon`, `light`). La **livrée** devient une **texture 1024² par voiture** (UV du maillage) peinte par une **fonction JS** qui réutilise `bodyColorFn` (même motifs, résolution fine) dans un `canvas`, **plus** un masque de **salissure/usure** commun. |
| **Lumières** | Phares/feux en `MeshBasicMaterial emissive` + **halo** instancié ; piloté par `Night` (`06b-night.js:6`). Freinage : feux arrière allumés (`car.brk`). |
| **Roues, freins** | **Un seul modèle de roue paramétré** (rayon, largeur, jante, pneu) en `.ovm`; disques/étriers/rouge de chauffe (`car.brakeT`) en Hyper Max (`15zh-details.js`). |
| **Intérieur / cockpit** | `Cockpit` : planche de bord par famille ; le volant/afficheur lit `car.rpm`, `car.gear`, `car.vf`. |
| **3 modèles par catégorie** | `CAR_MODELS` (§E) : chaque modèle = un maillage `.ovm` différent **ou** le même maillage avec options (ailerons) ; `Car` reçoit `car.model` et `buildBody` change de **fichier**. |
| **Niveaux de détail** | `CarLOD`, `lodBox(..., kind, r)` : en `.ovm`, 3 LOD (0 = 12 k triangles, 1 = 3 k, 2 = 800) ; choix par distance (`Game.applyLod` `15-game.js:254`). |
| **Dégâts visibles réalistes** | En plus de `dentCar` : **éraflures** (texture de dégâts peinte à l'impact dans une **render target d'état de voiture** 512², UV du modèle), **fumée** (existe), **peinture écaillée**, pièces **arrachées** (existe), **pneu dégonflé** (`Mech`, existe). |

### K.3 Format `.ovm` (mon choix, à valider au L0)
`[entête JSON : groupes, matériaux, bornes] + [positions Int16 quantifiées] + [normales Int8] + [UV Uint16] + [index Uint16]`, compressé en **gzip** (`DecompressionStream`, natif navigateur, **sans bibliothèque**). Chargeur : `Ovm.load(url) → BufferGeometry` (≈ 120 lignes). Avantages : zéro dépendance, 5× plus petit que du glTF non compressé, validable par un test Node.

---

## L. Caméras, replay, mode Photo (plan `07-interface-son-camera.md` §3)

| Élément | Où | Existant | Méthode |
|---|---|---|---|
| **Poursuite, capot, cockpit, TV, hélico** | `ChaseCam` `09-camera.js:5-` (`modes[]`, `update`), `BCam.tv/heli` `09b-replay.js:41` | **[EXISTE]** 6 modes | **Ressort amorti** : remplacer `this.pos.y += (…)·(1−exp(−dt·6))` par un **ressort 2ᵉ ordre** (raideur/amortissement par catégorie dans `modes[i]`) ; **inclinaison en virage** : `cam.rotation.z = −lateralAccel·k` ; **FOV dynamique** : `fovSm` existe (`:8`), ajouter la courbe. |
| **Cockpit** : tête qui tourne, mouvement sous g | `ChaseCam.update` branche `mode===3` (`:25-31`), `car.head`, `Cockpit.down(car)` | position de la tête **fixe**, léger regard | Ajouter `car.headYaw` = ressort vers `−vl/15` (limité ±12°), et `headPitch/roll` = ressort lent sur `ax, ay` (accélérations calculées dans `stepCar`). |
| **Rétroviseur** | `Mirror` `09b-replay.js:7` (`WebGLRenderTarget`, 1 image sur 2, `mirrorWanted` `15-game.js:1346`) | **[EXISTE]** | OK ; ajouter le cadre/reflets (CSS `#mirror`). |
| **Régie télé** (8-12 postes/circuit, règles de coupe) | `BCam.tv(car, cam)` (`09b-replay.js:41`) : **une** caméra fixe qui suit | basique | **[NOUVEAU]** `js/09c-regie.js` : `Director.pick(game)` → `{cam, target}` ; **postes** dans les données du circuit `def.cams = [{x,z,y,fov,s0,s1}…]` (placés à la main ou **générés** : au pied de chaque virage de rayon < seuil, en bout de ligne droite) ; règles : bataille (écart < 1 s), incident (`Incidents`), meneur, joueur ; **min 2 s par plan**, ≤ 19 plans/min. |
| **Replay** (ralenti, repères, meilleurs moments) | `Replay` `09b-replay.js:69` (`record`, `seek`, `P.speed` ×0,25…×4, `P.cam` 4 vues) ; UI `updateReplayUi` `15-game.js:1413` | **[EXISTE]** | Repères : `Replay.marks.push({t, kind})` depuis `detectPasses`, `processImpacts`, `Incidents` ; **montage 30 s** = liste de segments `{t0,t1,cam}` choisis par score d'intérêt, joués par `Replay.seek`. |
| **Mode Photo** | `Photo` `09b-replay.js:154`, `Game.openPhoto` `15-game.js:1422`, `bindPhotoDrag` `:1433` | **[EXISTE]** | Voir J.11. |
| **Podium cinéma** | `Podium` `15zf-extras.js:101` | **[EXISTE]** | Éclairage, voitures **cabossées** (le replay doit conserver `dents`), caméra tournante. |

---

## M. HUD, menus, interface (plan `07` §1-2, §6)

| Élément | Où | Existant | Méthode |
|---|---|---|---|
| **HUD en course** | DOM `#hud` (`index.html:25-43` : `#tower`, `#wx`, `#minimap`), `Game.updateHud` `15-game.js:1209` ; `HudX` `15g-ui.js:14` (spotter, delta, 4 pneus, classement relatif) ; `15u-ui3.js` (`HUD_W`, `HUD_PRESETS` `:44` : 5 préréglages, **éditeur de disposition** déplaçable, `TOUCH_W`) | **[EXISTE]** très complet, **un HUD générique** | **[ÉTEND]** `HUD_PRESETS` gagne une clé `family` ; `HudX.update` choisit `HUD_BY_FAMILY[CAT[cat].family]` par défaut. **Widgets nouveaux** (`HUD_W` est une liste) : écran de volant (LED de régime), spotter ovale, temps de conduite, poussière, points de drift. Chacun = une `<div>` dans `#hud` + fonction de mise à jour. |
| **Minicarte** | `MiniMap` `14-sound.js:97` (dessin canvas) | **[EXISTE]** | Secteurs colorés, rotation : même canvas. |
| **Habillage télé** (tour de chronométrage, bandeaux) | `drawTower` `15-game.js:1285`, `#tower`, `#banner` `setBanner` `:1204` | **[EXISTE]** liste | Option « Télé » : CSS + pastilles de gommes (`COMP[].col` existe) + bandeau de duel (calcul : écart < 0,5 s sur `ranking`). |
| **Écran de résultats** | `drawResults` `15-game.js:1294`, `#results` `index.html:160` | **[EXISTE]** | Tableau animé, meilleur tour violet : CSS + classe. |
| **Menus** | `Game.optRows` (`15-game.js:836`), `SETTINGS` (`14-sound.js:130`) | **[EXISTE]** | Réglages **ambiance** (volume) : ajouter à `SETTINGS` et à `mix` (`Sound`). |
| **Accessibilité** | `15y-a11y.js` (Tab/Entrée/Espace, ARIA), `15g-ui.js` (daltonisme `UIC`, taille de texte, réduction des mouvements), `15zg-phone.js` | **[EXISTE]** | Sous-titres de radio (par défaut), alertes visuelles ; **tester** : le test des 433 boutons (audit 7) à rejouer. |
| **Vibrations** | `Rumble` `15u-ui3.js:14` | **[EXISTE]** par type | Ajouter bordures/gravier/changement de rapport : appels dans `stepCar` (surface) et `Gearbox.shift`. |

---

## N. Son et musique (plan `07` §4)

| Élément | Où | Existant | Méthode |
|---|---|---|---|
| **Moteurs par catégorie** | `Sound` `14-sound.js:5` ; `PROF[disc]` (`:8`, `{b, s, f0, fs, w}` : fondamentale, plage, filtre, grain) pour 21 silhouettes ; `Sound.update(p, cars, …)` | **[EXISTE]** synthèse **à oscillateurs + bruit filtré** | **[ÉTEND]** Pour le réalisme : synthèse **par harmoniques** pilotées par le régime (`car.rpm`) et la **charge** (`car.thr`), avec **ordre de cylindres** (V8 plan croisé = rythme irrégulier : somme de 4 impulsions déphasées), **boîte audible** (bruit de pignons), **pétarades** (`popT` existe). Les `PROF` deviennent `{cyl, firing, harmonics[], intake, exhaust, turbo, whine}`. |
| **Plusieurs voitures** | `14-sound.js:23-24` : moteur **de la voiture la plus proche** avec **Doppler** + `StereoPanner` ; reste en fond | **[EXISTE]** 1 voiture proche | Passer à **3-4 voix** (`Sound` instancie un pool de `{osc, filter, pan}`), classées par distance chaque 100 ms. |
| **Surfaces, bordures, chocs** | `Sound` (`skid`, `rumble`, `thud`), `Sfx` `14b-audio2.js:63`, `FxSound` `:46` | **[EXISTE]** | Brancher `car.surface` (4 types) + `Track.def.surface` sur le **timbre** (filtre de `skid`), vibreurs sur `rumble`, **intensité du choc** sur `lastThud` selon `|vrel|`. |
| **Réverbération par zone** | `ctx` + bus `buses` (`14-sound.js`) | pas de réverbération (**à vérifier** : aucun `ConvolverNode` trouvé) | `ConvolverNode` unique avec **réponse impulsionnelle générée** (bruit exponentiel) ; 4 réglages (plein air, tunnel, pont, stade). Zone déduite de `Track.def.tunnels` et de `Track.bridge` + position. **Occlusion** : filtre passe-bas selon une visibilité simple. |
| **Radio d'équipe / spotter** | `Chatter` `14b-audio2.js:279`, `Voice` `:252` (SpeechSynthesis) | **[EXISTE]** | Ajouter ton (calme/tendu), **voix de secours** (bip + sous-titre si aucune voix de qualité). |
| **Musique** | `Music` `14b-audio2.js:116` (stations générées, radio 6 styles, menus) | **[EXISTE]** | Thèmes d'histoire : motif de 3 notes en `Music.theme(id, mood)` ; **mixage dynamique** : `Sound.mix.mus` (existe) réduit pendant radio/incident. |
| **Test** | `OfflineAudioContext` | `14b-audio2.js` (commentaire : « marchent aussi sur un OfflineAudioContext ») | Banc audio : rendre 5 s par moteur à 3 régimes → **spectre** (FFT) comparé à la cible. |

---

## O. Outils, tests, déploiement (plan `01` §8, `08-feuille-de-route.md`)

| Besoin | Où | Méthode |
|---|---|---|
| **Banc de captures** (12 critères visuels, 6 formats, FR/EN) | rien en dépôt | `tools/harness/shots.js` : **Playwright + Chromium** (`/opt/pw-browsers/chromium`, installé ; rendu logiciel SwiftShader). Ouvre `index.html?menu=0&track=<id>&seed=1`, avance N images en **pas fixe** (hook `Game.step(dt)` à exposer dans `window.NASDES`), prend la capture. **Avertissement du plan 04 §1.2 conservé** : en rendu logiciel, **comptes** fiables, **temps** faux. |
| **Pas fixe déterministe** | `Game.update(dt)` ; boucle `16-main.js:5-` | Ajouter `?fixed=1` : `Game.update(1/60)` fixe, `Math.random` remplacé par `Game.rand` (§G). Condition de tous les bancs. |
| **Banc de réalité (±10 %)** | — | `tools/harness/real-bench.js` (§F.2.10). |
| **Banc IA** | — | `tools/harness/ai-bench.js` (§G). |
| **Pilote simulé d'histoire** | `Control` du joueur : `Game.player.ctrl` (IA du joueur en pilotage auto existe : « le joueur en pilotage auto garde sa voiture », `10-ai.js`) | `?autopilot=1` donne `ctrl = AI.control` au joueur ; le script clique les cartes d'histoire via les ids DOM. |
| **Banc audio / graphique / sauvegarde** | — | Voir §N (audio), §J.10 (graphique), §C (sauvegarde). |
| **Version du service worker** | `tools/sw-version.js` | À lancer **à chaque publication** ; ajouter `--check` en pré-commit. |
| **Mise à jour du graphe** | `CLAUDE.md` du dépôt | `graphify update .` après chaque modification (règle permanente). |
| **Test unitaire sans navigateur** | `Career`, `Save`, `Story` sont **purs** (pas de DOM) | `node --test tools/harness/*.test.js` avec chargement par `vm.runInContext` des fichiers dans l'ordre d'`index.html` (script `tools/harness/load.js`, lit les balises). |

### O.1 Paquets à la demande (assets lourds)
- **Problème** : `sw.js` `install` fait `cache.addAll(FILES)` ; 30 Mo de textures bloqueraient l'installation.
- **Méthode** : `sw.js` : garder `FILES` **minimal** ; ajouter un **second cache** `ovalia-assets` (nom fixe, non purgé à chaque `VERSION`), une règle `fetch` « tout ce qui est sous `assets/` : cache d'abord, sinon réseau puis copie » ; un message `postMessage({pack:'kart'})` qui **précharge** une liste (`assets/packs/kart.json`). Côté jeu : `Packs.ensure('kart')` appelé **avant** d'ouvrir une saison de cette catégorie (écran de chargement). **[RISQUE]** hors ligne sans le paquet : repli sur `buildBody` procédural (c'est pourquoi on le garde).

---

## P. Correspondance **lots ↔ fichiers touchés** (plan `08-feuille-de-route.md`)

| Lot | Fichiers existants touchés | Nouveaux fichiers |
|---|---|---|
| **L0** Outillage | `15-game.js` (params URL, `Game.step`), `16-main.js`, `sw.js` | `tools/harness/{load,shots,real-bench,ai-bench,audio-bench}.js` |
| **L1** Navigation | `index.html` (`#title`, `#storyHub`), `15-game.js` (taps, retour, `overlayOpen`), `15h-menus.js`, `15i-quick.js`/`15w-modes3.js` (onglet), `15y-a11y.js`, `12-save.js` (`last`), `00b-lang-en.js` | `js/15zl-accueil.js` |
| **L2** Fondations du réalisme | `04b-phys.js` (3ᵉ mode), `05-car.js` (point d'entrée), `01-config.js`, `13d-cats.js` (`family`) | `js/05m-reel.js` (table `REAL`) |
| **L3** Rendu v2 (global) | `15-game.js:15`, `04d-look.js`, `04e-gfx.js` (`GFX_LV`), `15l-ambiance.js` (`Post`), `04-world.js` (`buildSky`) | `js/04h-matieres.js`, `js/04i-rendu2.js`, `tools/atelier/` |
| **L4** Matières, pistes, état de piste | `04-world.js` (`buildWorld`, UV), `02-utils.js` (`GeoBuilder`), `15l-ambiance.js` (`Amb`), `03-track.js` (`Track.state`) | `js/04j-etat-piste.js`, `assets/mat/*` |
| **L5** Karting complet | `05g-cats2.js`, `05j-karts.js`, `05b-mech.js`, `14-sound.js` (`PROF.kart`), `04g-barriers.js` | `js/05m-reel.js` (kart), maillages `.ovm` |
| **L6** Histoire : moteur, prologue, acte 1 | `12-save.js`, `15w-modes3.js`, `13e-catcareer.js` (`venues`), `15b-meta-ui.js`, `15k-careerlife.js` | `js/15zm-histoire-moteur.js`, `15zn-histoire-ecrans.js`, `15zo-histoire-donnees.js`, `00c-lang-en-histoire.js` |
| **L7** IA v2 et physique v2 | `10-ai.js`, `05-car.js`, `04b-phys.js`, `15-game.js` (`updateDraft`) | `js/10b-ligne.js`, `js/05n-pneus.js` |
| **L8-L11** Voies | `13d-cats.js`, `13e-catcareer.js` (calendriers), `01-config.js` (`venues`), `05h/05i/05k` (circuits) | `js/15zp-histoire-ovale.js`, `…-vitesse.js`, `…-endu.js` |
| **L12** Catégories et circuits spéciaux | `05g`, `05i`, `05k`, `04g-barriers.js`, `15zd-modes.js` | `js/05o-circuits6.js` |
| **L13** Interface, caméras, replay, photo | `09-camera.js`, `09b-replay.js`, `15g-ui.js`, `15u-ui3.js`, `15zb-vehicules.js`, `15-game.js` (HUD/replay) | `js/09c-regie.js` |
| **L14** Son et musique | `14-sound.js`, `14b-audio2.js`, `15u-ui3.js` (`Rumble`) | `js/14c-audio3.js` |
| **L15** Épilogue, album, polish | `15-game.js` (`settle` photos), `09b-replay.js` (`Photo`) | `js/15zq-album.js` |
| **L16** Audit final | tout | `docs/AUDIT_8.md` |

> **Ordre d'insertion dans `index.html`** : les nouveaux fichiers de rendu/physique juste **après** leur voisin (`04h` après `04e`, `05m/05n` après `05l`, `10b` après `10-ai.js`, `14c` après `14b`) ; les fichiers d'écran/histoire (`15z*`) **avant** `16-main.js`. Le `sw.js` suit la même liste.

---

## Q. Pièges connus du code (à relire avant chaque lot)

1. **Surcouches multiples** : `startRace` est enveloppée **19 fois**, `update` 16. Avant d'en ajouter une, lister les existantes (`grep -n "G.startRace\s*=" js/*.js`) ; **ne jamais** réécrire une méthode de base, toujours envelopper.
2. **Assainisseurs de sauvegarde** : tout champ doit y figurer (§C). C'est la première cause de « ça marche jusqu'au rechargement ».
3. **Le français sert de clé de traduction** (§D).
4. **`PH.hz = 120` : sous-pas variable** → pas déterministe ; ne pas comparer deux courses à la milliseconde avant `?fixed=1`.
5. **`Track.frame/project`** sont appelés **partout** (IA, physique, décor, caméra, sons) : toute modification du tracé doit conserver leur signature et leurs performances (la boucle d'IA en appelle des milliers par image).
6. **Performance sur téléphone** : le projet vise téléphone **et** PC ; chaque chantier visuel porte un niveau minimal ; ne jamais ajouter de coût aux niveaux « Ultra bas » et « Bas ».
7. **Éditeur de circuits** (`15x`, `15ze`) fabrique des `TRACKS[id]` avec des **champs optionnels** : toute nouvelle clé de `TRACKS` doit être **facultative** (sinon les circuits de joueurs cassent).
8. **Aucune copie de circuit réel** (commentaire de `05h-tracks3.js`) : règle déjà du projet, conservée par le plan (D14).

---

## R. Premiers pas concrets (ce que je ferais en premier, dans l'ordre)

1. **L0** : banc de captures + chargeur Node + test de sauvegarde hostile ; `?fixed=1`.
2. **Gain rapide visible** (L3 partiel, 1 journée de travail) : `toneMapping` + exposition, réglage de palettes, bloom simple, ciel analytique : **c'est le changement qui se voit le plus pour le moins de risque**.
3. **L1** : porte Histoire, hub, Saison personnalisée (les écrans existent déjà).
4. **L6 (squelette)** : `box.stories`, assainisseur, carrière-fille, prologue court.
5. Le reste dans l'ordre de `08-feuille-de-route.md`.

*(Rien n'est modifié dans le jeu tant que tu ne donnes pas le feu vert : ce document est une carte.)*

# OVALIA — Analyse du code et du rendu

> **Document daté, à ne pas prendre comme référence actuelle** (bannière ajoutée le 31 décembre 2026).
> Il décrit un dépôt bien plus petit que le jeu actuel : 99–112 fichiers JS à l'époque contre 242
> aujourd'hui, 51–79 circuits contre 87, 22 disciplines/catégories contre 25, 6 niveaux graphiques
> contre Auto + 7, service worker de 116 fichiers contre 280, éditeur `OVT1` contre `OVT2`, et
> « aucune image, aucun son » alors que `perso/` (≈ 2,5 Mo) et `voix/` (≈ 16,8 Mo) existent.
> Pour l'état actuel : encadré en tête du README. Le texte ci-dessous est conservé comme historique.

Document de **compréhension** (pas un audit : rien n'est jugé ni corrigé ici). Il explique comment le jeu est assemblé, ce que fait chaque grande fonction ou constante, et — pour le visuel — ce qui est chargé, par quoi, et comment la carte graphique est prise en compte.

Méthode : lecture du code (99 fichiers JS à l'origine, 112 après la refonte 2027, `index.html`, `css/style.css`, `sw.js`, `tools/`) et **mesures dans un vrai Chromium** (WebGL 2, Three.js r187) en lançant le jeu et en interrogeant `renderer.info`. Les chiffres de rendu viennent de ces mesures ; ceux de temps CPU sont des ordres de grandeur pour la machine de test (pas pour la vôtre).

Repères de lecture : `fichier.js` = fichier dans `js/` · `Objet.méthode()` = fonction · *italique* = ce que j'ai constaté sans que le code le dise explicitement.

---

## 0. Le jeu en dix lignes

- C'est un **jeu web statique** : un `index.html`, un CSS, **99 scripts classiques** chargés par `<script src>` dans un ordre précis, **Three.js r187** en un seul fichier (`vendor/three.min.js`). Pas de bundler, pas de modules ES, pas de build, pas de serveur : tout tourne dans le navigateur.
- Tout partage **le même espace global**. L'ordre des `<script>` est donc l'ordre des dépendances. Environ **550 déclarations de premier niveau** (`const`, `function`, `class`).
- Il n'y a **aucune image, aucun son, aucun modèle 3D à télécharger** : textures dessinées avec `<canvas>`, shaders écrits dans le code, sons synthétisés avec WebAudio, géométries construites par calcul. Seuls fichiers « média » : 7 polices `.woff2` et quelques icônes.
- Le cœur est **`Game`** (`15-game.js`) : l'état d'une course, la boucle `update` / `render`, le HUD. **Presque tous les fichiers suivants le modifient** en enveloppant ses méthodes (voir §1.2).
- La **physique** est un modèle « arcade amélioré » dans `stepCar()` (`05-car.js`), à 120 Hz minimum. Le **circuit** est une suite de segments (droites et arcs) évalués analytiquement (`Track`, `03-track.js`).
- Le **décor** d'un circuit est fusionné en quelques grosses géométries (`GeoBuilder`) : très peu d'appels de dessin.
- Le **rendu** a 6 niveaux (Ultra bas → Hyper Max) qui changent la résolution, les ombres, les shaders, le post-traitement et le détail des voitures ; un test de performance au premier lancement choisit le niveau « Auto ».
- La **carrière / histoire / modes** sont de la logique pure (`13*.js`, `15zq…`) et des écrans HTML construits en chaînes de caractères.
- La **sauvegarde** est dans `localStorage`, validée champ par champ à la lecture.
- C'est une **PWA** : un service worker met tout en cache (jeu hors ligne).

---

## 1. Architecture

### 1.1 Chargement de la page et ordre des scripts

`index.html` contient **tout l'HTML de tous les écrans** (HUD, accueil, course rapide, éditeur, hub carrière, résultats, pause…), masqués par CSS, plus un écran `#loading` visible tant que le jeu n'a pas dessiné sa première image. Une **Content-Security-Policy** stricte interdit tout script en ligne ou venu d'ailleurs (`script-src 'self'`).

Ordre de chargement (les familles de fichiers, dans l'ordre réel) :

| Tranche | Fichiers | Rôle |
|---|---|---|
| Moteur 3D | `vendor/three.min.js` | Three.js r187 (750 Ko) |
| Langues | `00-i18n`, `00b-lang-en`, `00c-lang-en-2027` | `T()` et dictionnaire anglais |
| Fondations | `01-config`, `02-utils` | `CFG`, outils maths, `GeoBuilder` |
| Piste & monde | `03-track`, `03b-pits`, `04-world`, `04f-pits`, `04g-barriers`, `04c-scenery`, `04d-look`, `04e-gfx`, `04b-phys` | géométrie du circuit, décor, niveaux graphiques, météo |
| Voitures | `05-car`, `05b-mech`, `05c-bodies`, `05d-livery` | physique, mécanique, carrosseries, livrées |
| Contenu | `05e…05m` | catégories, circuits, karting, ponts, « fiches de réalité » |
| Effets | `06-fx`, `06b-night`, `07-pit` | particules, nuit/pluie, équipe des stands |
| Entrées / caméras | `08-input`, `09-camera`, `09b-replay` | clavier/manette/tactile, caméras, rétroviseur, replay, photo |
| IA & aides | `10-ai`, `10b-ligne`, `11-assist` | adversaires, ligne de course, aides |
| Données joueur | `12-save`, `13…13f` | sauvegarde, carrière, méta-carrière |
| Son | `14-sound`, `14b-audio2` | moteur, effets, musique, radio |
| **Jeu** | `15-game` | l'objet `Game` |
| Couches sur `Game` | `15b … 15zza` (≈ 60 fichiers) | tout le reste (voir §1.2 et §8) |
| Démarrage | `16-main`, `17-pwa` | boucle principale, service worker |

### 1.2 Le motif central : l'empilement de « surcouches » sur `Game`

C'est la chose la plus importante à comprendre pour lire ce code.

`15-game.js` définit `Game` avec ses méthodes de base. Ensuite, chaque fichier `15x-*.js` **enveloppe** des méthodes existantes, toujours de la même façon :

```js
const rd = G.render;                       // on garde l'ancienne version
G.render = function () { …avant…; const r = rd.apply(this, arguments); …après…; return r; };
```

Conséquence : **le comportement réel d'une méthode = la chaîne de toutes ses surcouches**, dans l'ordre de chargement des fichiers. Nombre de surcouches mesuré :

| Méthode | Couches | Ce que ça veut dire |
|---|---|---|
| `Game.startRace` | **27** | chaque système (règles, météo, stands, histoire, ingénieur…) se branche au lancement d'une course |
| `Game.update` | **18** | chaque système avance d'un pas par image (caution, incidents, ambiance, stratégie, modes…) |
| `Game.drawResults` | 11 | l'écran de résultats est enrichi par chaque mode |
| `Game.updateHud`, `resultsBack` | 7 chacune | |
| `Game.render` | 7 | voir §11.6 |
| `Game.settle`, `onPlayerLap`, `onAgain` | 6 | |

Quelques fichiers (`15b`, `15d`, `15h`, `15i`, `15j`…) utilisent plutôt `Object.assign(Game, { … })` pour **ajouter** des méthodes nouvelles, sans enveloppe.

Ce que cela implique pour la lecture : pour savoir ce que fait réellement `Game.startRace()`, il ne suffit pas de lire `15-game.js:169` ; il faut parcourir les 26 autres définitions (l'outil `graphify` du projet sert précisément à retrouver ces liens).

**État après la refonte 2027 (lots R0 à R16).** Le tableau ci-dessus est celui d'avant la refonte. Les 90 surcouches des 9 méthodes du cœur de la course ont été relevées en R0 (`docs/refonte/R0-surcouches.md`), puis absorbées ou retirées lot par lot, dans leur ordre d'exécution : chaque méthode appelle elle-même, nommément, ce que ses surcouches faisaient (par exemple `this.penReset(); this.carReset(); this.tunReset();` au début de `Game.startRace`). Mesure faite en R16 :

| Méthode | Couches avant la refonte | Après R16 |
|---|---|---|
| `Game.startRace`, `Game.update`, `Game.updateHud`, `Game.drawResults`, `Game.settle`, `Game.resultsBack`, `Game.onPlayerLap`, `Game.onAgain` | 27, 18, 7, 11, 6, 7, 6, 6 | **0** |
| `Game.render` | 7 | 6 (décor, éditeur, extras, finitions, Rendu 2027, matières ; voir §11.6) |

Il reste environ 125 surcouches sur 73 méthodes secondaires (menus de la carrière, modes, stands, éditeur) ; la règle du projet est de ne plus en ajouter.

### 1.3 Exposition pour les tests

`16-main.js` termine en publiant `window.NASDES = { … }` : 89 objets internes (`Game`, `Track`, `Phys`, `Save`, `THREE`…) pour la console, les tests et les outils de `tools/harness/`. C'est aussi ce qui m'a permis de mesurer le rendu.

### 1.4 Les trois dossiers « hors jeu »

- `docs/` — audits, plans, captures (documentation, pas chargée).
- `tools/harness/` — scripts Node de test : `ai-bench` (courses entières avec pilote auto), `real-bench` (« banc de réalité »), `determinism`, `inventory`, `races`, `shots` (captures), `story`, `ui`, `serve` (petit serveur), `lib` (utilitaires communs). La refonte 2027 en a ajouté un par lot ou presque (classement, écran multifonction, radio, week-end, carrière pilote, récit, navigation, télé, podium, temps forts, garage, stratégie, fiches des disciplines, rendu, perte du contexte, mémoire, captures des 22 disciplines) : la liste à jour, avec un exemple pour chacun, est dans `tools/harness/README.md`.
- `tools/sw-version.js` — calcule l'empreinte SHA-1 de tous les fichiers du cache et réécrit `VERSION` dans `sw.js` (§9.3).

---

## 2. Démarrage et boucle principale

### 2.1 `16-main.js`

| Élément | Rôle |
|---|---|
| `gameReady = Game.init()` | Construit tout (voir 2.2). Renvoie `false` si WebGL est absent → le jeu s'arrête avec un message. |
| `frame(now)` | Boucle `requestAnimationFrame`. |
| `Game.frameCap()` | Plafond d'images/s : 30, 60 ou « écran » ; 30 en course et 15 dans les menus avec l'économie de batterie. Si le temps depuis la dernière image est trop court, l'image est sautée. |
| `raw = min((now − last)/1000, 0.25)` | Temps réel écoulé, borné à 0,25 s (onglet gelé). |
| `Game.update(min(raw, 0.05))` | Simulation, avec un pas **maximum de 50 ms** (sinon la physique ferait des bonds). Sautée si le jeu est en pause. |
| `Game.render()` | Dessin. |
| `Game.adapt(raw)` | Mesure les images/s et adapte la résolution (§11.4). |
| `try/catch` | Toute exception arrête la boucle et affiche « Erreur : … » dans `#fatal`. |
| `Game.runBench(false)` (défini dans `15h-menus.js`, appelle `Gfx.bench`) | 700 ms après le démarrage, **si aucun niveau Auto n'est mémorisé** et hors `?fixedres=1` : test de performance. |
| Fin | Retire l'écran `#loading` (fondu 500 ms) après la première image. |

### 2.2 `Game.init()` (`15-game.js:14`) — dans l'ordre

1. **Renderer** : `new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })`. Échec → `fatal("WebGL n'est pas disponible…")`.
2. **Résolution** : `perf.max = perf.ratio = min(devicePixelRatio, 2)`.
3. **Scène** : fond et brouillard ciel de jour (`0xcfe9f7`, brouillard 700 → 2900 m), **caméra** 70° (plans 0,5 → 4500 m), lumière hémisphérique + soleil directionnel (`LUX = π` : l'ancien Three multipliait les lumières par π, le nouveau non).
4. **Monde** : `buildWorld()` (décor du circuit), `buildSky()` (dôme), `buildClouds()`, `Night.init()`, `Rain.init()`.
5. **Ombres simples** : un seul `InstancedMesh` (`blobs`) pour les ombres « taches » de toutes les voitures.
6. **Effets** : `FX.add`, `PitCrew.add`, `Parts.add`, `PaceCar.init`.
7. **Sauvegarde** : `Save.load()` → `this.root`, `linkCareer()`, `profile`.
8. **Voitures** : 1 voiture joueur + `maxCars − 1 = 29` voitures IA, **30 `Car` créées d'avance** (les absentes restent masquées). Le joueur reçoit `playerCtrl` (voir 2.3), les IA `AI.control`.
9. **Entrées & son** : `Input.init()`, `MiniMap.init()`, volume ; le son démarre au premier geste (`Sound.gesture`).
10. **Câblage** : ~100 écouteurs (`tap(id, fn)` = `pointerdown` + `preventDefault`), raccourcis `Input.on('camera' | 'reset' | 'pause' | …)`.
11. Pause automatique si l'onglet est masqué (`visibilitychange`) ou si le téléphone passe en portrait en course.
12. **Options de l'URL** : `?debug=1`, `?fixedres=1` (résolution fixe, pour les tests), `?track=…`, `?seed=N`, `?menu=0` (départ direct sans menu).
13. `resize()`, `startRace(seed)`, puis `showTitle()` et `bindMeta()`.

`Game.init` est lui-même enveloppé 4 fois (`15v`, `15zk`, `15zl`, `15zz`).

### 2.3 `playerCtrl` : de la touche à la voiture

`Input.state` (`{steer, throttle, brake}`) → gaz forcé si « gaz auto » ou « une main » → `Assist.apply()` (aides) → `PitPlay.limit()` (limiteur dans la voie des stands) → `car.thr / car.brk` directs, et **`car.steer` lissé** par une exponentielle de constante `PH.steerTau + PH.steerTauV·(v/70)` : la direction est plus « lourde » à haute vitesse. Verrouillé (commandes à 0) pendant `menu`, `grid`, `countdown`.

### 2.4 `Game.update(dt)` : ce qui se passe à chaque image (ordre du code)

Depuis la refonte (R8 à R16), `Game.update` n'a plus de surcouche ; la chaîne se lit dans `15-game.js` :

- `Game.update(dt)` : ouvre le ralenti instantané demandé à la manette (`Moments.openDue`, R16 : entre deux pas, comme la touche T) ; pendant ce ralenti, la course attend (`simStep` ne fait que rejouer) ; sinon le relais d'endurance (`enduUpdate`, plusieurs pas quand le coéquipier conduit en accéléré) ou `frameStep`.
- `frameStep(dt)` : `loadFrame` (le décompte attend la fin du chargement), `step(dt)`, puis `finAfter` (voitures retenues sous drapeau jaune, fantômes).
- `step(dt)` : `CarDetail.frame`, `racePre` (départ lancé), **`simStep`** (ci-dessous), `tickSystems` (rattrapage, fantôme, vibrations, aide, voiture coincée, drift, télé, temps forts et proposition de ralenti), `racePost` (aides de course), `rulesPost` (drapeau rouge, règles), `incStep` (incidents, cônes), puis `ambStep`, `catsStep`, `pitlifeStep`, `decorStep`, `stratStep`, `trackStateStep`.

`simStep(dt)`, dans l'ordre :

1. **Replay actif** : la simulation est figée, on ne rejoue que les positions enregistrées.
2. `time += dt` ; machine à états de la course : `menu → grid (2 s) → countdown (jusqu'à goTime = 5 s) → green → finished` (+ `qualy`).
3. `Input.update`, `updateDraft` (aspiration).
4. Météo (`Weather.update`) et carburant (`fuelStep`).
5. **Commandes** de chaque voiture (`c.ctrl`) : joueur ou `AI.control`.
6. **Physique** : `n = ceil(dt·PH.hz)` sous-pas (`PH.hz = 120` → 2 sous-pas à 60 i/s), et à chaque sous-pas `stepCar()` pour chaque voiture, puis `collideCars()` (voiture/voiture).
7. `progress()` (tours, secteurs, arrivée), `Mech.step` (pannes), `Parts.update` (pièces détachées).
8. `updateRanking`, `detectPasses` (dépassements = argent), `trackObjectives` (objectifs de sponsors).
9. `processImpacts` (dégâts), `updateCaution` (drapeaux jaunes, voiture de sécurité), `Rules.update`, `Rules.yellowPass`, `Qualy.update`, `PitPlay/PitGame`, `updatePits`, `emitSmoke`.
10. **Déformations de carrosserie** : au plus **4 par image** (`flushDents`), le joueur d'abord (coût CPU).
11. `syncCar` pour chaque voiture : copie l'état physique vers les objets 3D.
12. `Replay.record` (enregistrement pour le replay), meilleure vitesse, et le temps laissé au joueur une fois le vainqueur arrivé (`onTimeLimit`).
13. Caméra (`ChaseCam.update`, sur la voiture que choisit `Tele.subject`), `Look.update` (soleil qui suit le joueur pour les ombres), modes (`Duo`, `Modes`, `HudX`, `Tuto`), `FX.update`, ciel, `weatherLook`, `Night.update`, `Rain.update`.
14. Son (`Sound.update`, `Sfx.update`, `Chatter.update`), radio (`Radio.update`), ingénieur (`Eng.step`) et `updateHud`.


---

## 3. Configuration et outils

### 3.1 `CFG` (`01-config.js`) — « tout l'équilibrage est ici »

| Clé | Contenu |
|---|---|
| `brand` | nom (`OVALIA`) et **clé de sauvegarde** `ovalia.save.v3`. |
| `track` | valeurs par défaut d'un ovale : droites 520 m, rayon 200 m, largeur 24 m, dévers 8°, accotement 4 m, mur à 1 m, infield 44 m. |
| `race` | 22 voitures (30 max), 10 tours, écart de grille 9 m, place du joueur 12, feu vert à 5 s, vitesse voiture de sécurité 30 m/s, caution 35–90 s, `grace` (protection du joueur au départ : durée × multiplicateur de dégâts selon l'aide). |
| `pit` | géométrie des stands (axe de la voie à 20 m, boîtes à 27,2 m, abscisses d'entrée/sortie, limiteur 22,2 m/s = 80 km/h, durée d'arrêt 3 s + 0,11 s par % de dégâts). Réécrit à chaque circuit par `Track.configure`. |
| `ai` | allure, vitesse de changement de couloir, fréquence d'erreurs. |
| `diff` | 3 niveaux (Facile/Normal/Difficile) : `pace`, `mist` (erreurs), `prog`, `pay`, `line` (fidélité à la ligne de course). |
| `dmgLevels` | multiplicateur de dégâts : 0,6 / 1 / 1,4. |
| `damage` | loi des dégâts : `coef·(vitesse d'impact − free)^exp`, absorption des murs, chocs en rafale. |
| `carBase` | voiture de base : `vMax 74,5 m/s` (≈ 268 km/h), `accel 10,6`, `grip 23,4`, `brake 22,5`. |
| `eco` | argent de départ 2 500, gains par position (décroissance ×0,8 par rang), primes de dépassement, 4 branches d'amélioration (moteur/pneus/carrosserie/équipe, 5 niveaux, prix ×1,65 par niveau). |
| `tire` | usure `rate 0,003 ·(base + charge latérale^1,5 + freinage)` ; perte d'adhérence `0,22·usure^1,2`. |
| `career` | 12 manches par saison, 3 niveaux de pilote, **3 divisions** (Régionale/Nationale/Élite : allure, erreurs, gains, montées/descentes), **12 lieux** (`venues` : circuit, tours, ciel, météo, adhérence, usure, gains), 5 ambiances de ciel (`skies`), barème de points, 5 types de contrats, « coach » d'adaptation de niveau. |
| `car` | gabarit par défaut 4,8 × 1,96 m, empattement 2,9 m, masse 1 500 kg. |
| `phys` | voir 5.2. |

### 3.2 `02-utils.js`

| Nom | Rôle |
|---|---|
| `$` (dans `01`) | `document.getElementById`. |
| `TAU`, `clamp`, `lerp`, `smooth01`, `normAngle` | maths courantes ; `normAngle` ramène un angle dans [−π, π]. |
| `rgb(hex)` | `0xRRGGBB` → `[r,g,b]` en 0…1. |
| `S2L`, `lin(x)`, `linArr(a)` | **conversion sRGB → linéaire** (table de 1025 valeurs). Three.js r187 calcule les lumières en linéaire ; les couleurs écrites dans le code sont en sRGB, donc converties à la construction des géométries. |
| `srgbTex(t)` | marque une texture dessinée au canvas comme sRGB. |
| `LUX = π` | facteur d'intensité des lumières. |
| `hash2(a, b)` | **bruit déterministe** entier → [0,1[ (même entrée, même sortie) : sert à placer arbres, gradins, flaques de façon reproductible. |
| `Diff`, `Cond` | **valeurs actives** : réglages de difficulté et conditions de la manche (adhérence, usure, erreurs, gains, points), recalculées par `Game.applyOptions`. |
| `fmtTime`, `ord` | formats (`1:23.4`, `1er`/`2e`/`1st`). |
| `GREY` | teinte du ciel pluvieux. |

### 3.3 `GeoBuilder` — la clé des performances du décor

Classe qui **accumule des triangles colorés** (positions + une couleur par sommet) pour les fusionner en **une seule géométrie** → un seul appel de dessin pour tout un décor. Méthodes :

- `tri`, `quad` : ajoutent un triangle / un quadrilatère (avec orientation de face).
- `addGeo(geo, matrice, colorFn, mask, part)` : ajoute une géométrie Three.js transformée ; `colorFn` calcule la couleur de chaque triangle (ombrage « low-poly » par face) ; `mask` marque les sommets déformables (carrosserie) ; `part` marque une **pièce détachable** (aileron, rétroviseurs). Respecte la **zone interdite** (`GeoBuilder.zone`) : rien du décor ne se pose dans les stands ni sous un pont.
- `buildChunks(cell)` : **découpe en tuiles carrées** (320 m pour le décor) avec chacune sa sphère englobante → le GPU **élimine les tuiles hors champ** (frustum culling).
- `build()` : produit la `BufferGeometry` (normales **par face**, d'où l'aspect « low poly »).

### 3.4 Traduction (`00-i18n.js`)

`T('texte français')` : **le français du code est la clé**. En anglais, `T` cherche la traduction dans `00b-lang-en.js` (178 Ko) et `00c-lang-en-2027.js` (14 Ko) ; sans traduction, on garde le français. `T('Tour {n}', {n: 3})` remplace les paramètres. `I18N.lang`, `setLang`, `detectLang` (langue du navigateur ou réglage).

---

## 4. Le circuit

### 4.1 `TRACKS` et `Track` (`03-track.js`)

`TRACKS` = dictionnaire des circuits (**51** au total une fois tous les fichiers de contenu chargés). Un circuit est une **liste de segments** : `['S', longueur]` = droite, `['A', angle°, rayon, dévers?]` = arc (angle > 0 = gauche). Exemple : le short track = 2 droites de 260 m + 2 demi-tours de rayon 100 m. Autres champs : `width`, `bankDeg` (dévers), `apron`, `wallGap`, `infield`, `lapEst` (temps au tour estimé), `speedGoal`, et selon les cas `pal` (palette du lieu), `terrain`, `tunnels`, `hl` (collines), `mx` (portion de terre), `jk` (tour joker), `bridge`, `gravel`…

`Track` (IIFE) transforme cette description en géométrie **calculée, sans échantillonnage** :

| Fonction | Rôle |
|---|---|
| `configure(def)` | construit les segments à partir de (0,0), **recentre** le tracé, calcule longueur totale, rayon, limites (`apronLat`, `wallLat`, `infLat`), tribunes (`stands`), paramètres des stands (`makePit`), repère les **croisements/ponts**, construit le relief (`buildElev`) et écrit `CFG.pit`. |
| `frame(s, o)` | **abscisse curviligne → point** (`x, z, th` cap, `lx, lz` vecteur « gauche », `bank` dévers). `s = 0` = ligne d'arrivée, au milieu de la 1re droite. |
| `project(x, z, o, hint)` | **point monde → (s, lat)** : segment le plus proche ; `hint` évite de sauter sur l'autre branche d'un circuit en 8. C'est la fonction **la plus appelée** (chaque coin de voiture, chaque mur). |
| `heightAt(bank, lat)` | hauteur du revêtement dans un virage relevé. |
| `surfaceAt(lat)` | 0 asphalte · 1 accotement · 2 herbe. |
| `cornerRadius(s, lat)` | rayon du virage pour un couloir donné (utilisé par l'IA). |
| `curvAt`, `bankAtS`, `slopeAt`, `elevAt` | courbure, dévers, pente, altitude. |
| `sSigned`, `wrap`, `wrapDelta` | abscisses signées / circulaires. |
| `inPit(s, lat)` | sur la dalle des stands ? (adhérence normale). |
| `bridgeZone`, `bridgeLift`, `onOtherRoad`, `nearCross` | ponts et croisements. |

Repère : x, z au sol, y vers le haut ; cap θ → avant = (sin θ, cos θ) ; `lat` positif = vers la gauche ; direction +1 = gauche.

### 4.2 Autour de la piste

| Module | Rôle |
|---|---|
| `PitLayout` (`03b-pits`) | **calcule les stands pour chaque course** : 8 types (garages permanents, ville, ovale, karting, tondeuses…), nombre de boîtes selon le plateau ; `take/free` attribue une boîte. |
| `Barriers`, `Cones` (`04g`) | **lignes de protection solides** avec matériau (mur, SAFER, glissière, pneus, bottes de paille) : rebond et dégâts propres à chaque matériau ; cônes qui se renversent. |
| `PitPaint`, `PitMarker` (`04f`) | peinture des boîtes aux couleurs des équipes ; marqueur de la boîte du joueur. |
| `Bridge` (`05l`) | pont du « Saut-de-Mouton » : tablier, culées, murs de soutien. |
| `Line` (`10b`) | **ligne de course** : trajectoire de courbure minimale, points tous les ~5 m, calculée une fois par circuit. |
| `Weather` (`04b`) | pluie, humidité de piste, vent, températures (air, piste) ; `make()` tire la météo de la course, `update()` la fait évoluer, `head(car)` donne le vent de face. |
| `PHYS_MODES`, `Phys`, `setPhysMode` | modes **Arcade / Simulation / Réaliste** : poids des réglages, température des pneus, carburant, effet de la pluie (`wetK`), aquaplanage, vent. |
| `COMP` | 4 gommes : Tendres (grip 1,04, usure ×1,4), Moyennes, Dures, Pluie. |
| `FUEL` | réservoir 90 L, 0,42 L/s à plein régime, 0,74 kg/L. |
| `SETUP_DEF`, `SETUP_PRESETS` | réglages de voiture : appui, pression, carrossage, équilibre, raideur, freinage, rapports. |

---

## 5. La voiture

### 5.1 La classe `Car` (`05-car.js:130`)

Une voiture = **état physique** (`x, z, th, vx, vz, w` vitesse de rotation) + **commandes** (`thr, brk, steer`) + **suivi de piste** (`pj = {s, lat, th, …}`) + **course** (rang, tours, meilleur tour) + **dégâts** (`dz` par zone avant/arrière/gauche/droite, `dmg` total, `pull` dérive de direction) + **mécanique** (usure `tire`, température `tt`, gomme `comp`, carburant) + **visuel** (`group → pivot → bodyMesh / decals / brakeMesh`). Chaque voiture possède **sa propre géométrie de carrosserie** (`geo`), car les bosses la déforment individuellement ; `restPos` et `baseCol` gardent la forme neuve.

- `place(s, lat)` pose la voiture sur la piste, à l'arrêt.
- `resetDamage()` remet carrosserie et mécanique à neuf.

Gabarits : `VEH_DIM` (longueur, largeur, masse mini par véhicule), `VEH_WB` (empattement), `VEH_REV` (marche arrière), `setVehDim`, `carInertia` (inertie d'un rectangle plein).

### 5.2 `CFG.phys` — constantes de la physique

| Clé | Sens |
|---|---|
| `hz: 120` | pas de simulation minimal. |
| `accelExp: 1.6` | courbe de puissance : `a = accel·(1 − (v/vMax)^1,6)`. |
| `coastA, coastB` | décélération quand on lâche le gaz : `A + B·v²`. |
| `gripApron 0,9`, `gripGrass 0,5`, `grassDrag 0,55` | adhérence relative accotement / herbe, freinage de l'herbe. |
| `scrub 0,05` | vitesse perdue en virage, proportionnelle au dérapage corrigé. |
| `maxSteer 0,6` | braquage max (rad). |
| `yawTau 0,11` | inertie de rotation : la voiture tourne progressivement. |
| `counterLoss 0,5` | perte d'autorité du volant en glissade si on contre-braque (0,92 sinon). |
| `steerTau, steerTauV` | inertie de la direction du joueur. |
| `yawAcc, yawAccLow` | accélération angulaire max que les pneus peuvent imposer. |
| `draft*` | **aspiration** : gain de vitesse (7 %), d'accélération (45 %), perte d'appui, portée 30 m, bonus de « train ». |
| `wallE, wallMu, carE, carMu` | rebond et frottement murs / voitures. |

### 5.3 `carPerf(car)` — les performances effectives

Part des valeurs de base `car.P` (`vMax, accel, grip, brake`) puis applique, dans l'ordre :

1. **Dégâts** : avant → vitesse max (jusqu'à −30 %) ; arrière → accélération ; côtés → adhérence ; total → un peu de tout.
2. **Aspiration** (`car.draft`).
3. **Pneus** : gomme, usure (`gripLoss·usure^exp`), **pluie** (gommes pluie vs slicks, **aquaplanage** à haute vitesse), **température** (`tireTempGrip`), `rainK`.
4. **Appui aérodynamique** (`aeroF`) pour les voitures à ailerons : l'adhérence croît avec le carré de la vitesse.
5. **Réglages** du joueur (`S`) et **carburant** (la masse du carburant alourdit).
6. **Vent**, état de piste (`Track.gripK`, `Cond.grip`), `Mech.perf` (crevaison, surchauffe…).

`cornerSpeed` donne la vitesse de passage d'un virage de rayon r (utile à l'IA).

### 5.4 `stepCar(car, h)` — un pas de physique (`05-car.js:235`)

1. Décompose la vitesse en **avant `vf` / latérale `vl`**.
2. **Surface** sous la voiture → `gripK` (asphalte 1, accotement 0,9, herbe 0,5, gravier ≈ 0,43).
3. **Longitudinal** : poussée `accel·thr·(boîte)·(1 − (vf/vMax)^exp)` ; résistance quand on lève le pied ; **freinage limité par l'adhérence** ; marche arrière ; **plafond de vitesse sous drapeau jaune** ; pente ; traînée de l'herbe ; tonneau.
4. **Direction** : le taux de rotation visé est `braquage × min(géométrique, plafond d'adhérence)`. Plus de grip → plus d'angle. Quand la voiture **dérape** (écart cap/trajectoire), les pneus ne guident plus et la rotation s'éteint lentement : un tête-à-queue dure. Le **contre-braquage** redonne de l'autorité.
5. **Adhérence latérale** : l'écart cap/trajectoire est « mangé » par les pneus dans la limite de `grip` (ellipse d'adhérence : freiner fort laisse moins pour tourner).
6. **Intégration** de la position et du cap.
7. **Pneus** : usure (charge latérale + freinage + temps) et température (virages et freins chauffent, l'air refroidit).
8. `collideWalls(car)`, puis `Track.project` (nouvelle position sur la piste) et valeurs dérivées (`vs`, `aLong`, `aLat`).

### 5.5 Collisions et dégâts

- `collideWalls` : projette les **4 coins** du rectangle orienté sur le repère piste, jusqu'à 3 itérations ; le matériau de la barrière (`Barriers`) décide rebond et dégâts.
- `obbContact` / `collideCars` / `resolveCars` : détection **rectangle orienté contre rectangle orienté**, séparation répartie selon les masses, impulsion avec restitution `carE` et frottement `carMu`.
- Chaque choc est empilé dans `Impacts` ; `Game.processImpacts` le transforme en dégâts (`hurt`, `hitCar`), en bruit, en étincelles et en **déformation visible** (`dentCar` déplace les sommets de la carrosserie avec une gaussienne et noircit leur couleur ; le masque `geo.userData.mask` protège roues et feux).
- Dégâts = `coef·(vitesse d'impact − 3)^1,4`, multipliés par `Diff.dmg`, l'armure, la zone et la protection de départ du joueur.

### 5.6 Mécanique (`05b-mech.js`)

`Gearbox` (4 rapports à 40/60/80/102 % de la vitesse max : sert au son et à l'affichage en automatique ; en manuel, rupteur/sous-régime), `Mech` (**crevaison, surchauffe, casse moteur, tonneau**, `perf()` applique leurs effets), `Parts` (aileron, splitter et rétroviseurs **se détachent** et volent en `InstancedMesh`).

### 5.7 Carrosseries et livrées

`DISCIPLINES`/`DISC` (`05c`, 22 disciplines : stock-car, camion, modified, ancienne, hypercar, GT, monoplace…), `applyDiscipline`, `buildBody(kind, …)` construit la silhouette, `rebuildCar` reconstruit une voiture (en enveloppe : les couches `05d`, `15zh`, `15zo` y ajoutent livrée, détails, kart). `AERO_OF` = appui par discipline. `LIVERY` + `bodyColorFn` (`05d`) **peignent la livrée triangle par triangle** (couleurs de sommets, sans image) ; `CUSTOM`, `STICKERS` (`15q`) ajoutent peinture libre, autocollants, néons, jantes.

### 5.8 `syncCar` : de la physique au 3D

Copie position/cap sur `car.group`, **incline** selon dévers et pente (lissé), ajoute **roulis** (selon `aLat`) et **cabrage** (selon `aLong`), calcule `car.y`, allume le feu stop, gère le tonneau, et place l'**ombre-tache** dans l'`InstancedMesh`.

---

## 6. IA, aides, règles

### 6.1 `AI` (`10-ai.js`)

- `AI.make(car, rng, gridLat, perf)` donne à chaque adversaire une **personnalité** : `skill`, `aggr` (agressivité), couloir de base, « manies » (`trait`), temps de réaction ; en carrière, ces valeurs viennent du pilote (`Career.skillOf`, `aggrOf`) et restent les mêmes toute la carrière. Hors carrière, **tous ont la même voiture** (seul le pilotage diffère).
- `AI.control(car, dt, G)` : **poursuite de point** vers un écart latéral visé, vitesse cible de `speedLimit()` (balaie **260 m devant, tous les 20 m**, limite d'adhérence de chaque virage avec anticipation du freinage), régulation de distance derrière la voiture de devant, décisions de **dépassement** (`sideFree`, `roomBy`) et de **blocage**. Aucune triche : mêmes commandes que le joueur.
- `AIProg` : « âge » des adversaires qui progressent d'une course à l'autre.

### 6.2 `Assist` (`11-assist.js`)

Niveaux 0 (aucune) / 1 (légère) / 2 (forte), **uniquement pour le joueur** : *tenue de couloir* (garde la voiture sur sa trajectoire quand on lâche la direction) et *protection de virage* (coupe le gaz si la vitesse dépasse ce que l'adhérence permet). Chacune a son réglage, comme l'ABS, l'antipatinage et la trajectoire au sol : docs/AIDES.md.

### 6.3 Règles de course (`15c-rules.js`, `15n`, `15o`, `15z`)

`Rules` : taille du plateau (`FIELD`, `fieldSize`), nombre de tours (`laps`), **voiture de sécurité** (`caution`, `beginRestart` = relance en double file), manches à points (`stageEnd`), pénalités (`penalize`, `contact`), drapeau jaune local. `PaceCar` : la voiture de sécurité. `Qualy` : qualifications (un tour, séance, élimination). `PitPlay` : stands pilotés (limiteur). `PitGame` : mini-jeu des mécaniciens. `Starts` (`15n`) : départs lancés, arrêtés (5 feux), tour de formation. `Incidents` (`15z`) : épaves, commissaires, jaunes, débris.

---

## 7. Interface et entrées

- **`Input`** (`08-input.js`) : clavier (`DEFAULT_KEYS` + touches choisies), **manette** (axes appris, vibrations), **tactile** (volant, pédales, flèches, glisser), **inclinaison** du téléphone (`DeviceOrientation`). Réglages : `sens`, `dead` (zone morte), `ret` (retour au centre), `curve`, `speedK`. Événements ponctuels via `Input.on('camera', fn)`.
- **Caméras** (`09-camera`, `09b-replay`) : `ChaseCam` a **7 modes** (docs/CAMERAS.md) ; `BCam` = caméras de retransmission ; **`Mirror`** = rétroviseur (cible de rendu 320 × 96, redessinée **une image sur deux**, sans recalculer les ombres) ; `Replay` enregistre l'état des voitures et le rejoue ; `Photo` = mode photo (fov, rotation, capture).
- **HUD** : vrai HTML/CSS (`#hud`, `#tower`, `#lapBox`…) mis à jour par `Game.updateHud` ; `MiniMap` (canvas 2D, `14-sound.js`) ; `UIC`, `HudX`, `Tuto`, modes daltoniens (`15g`).
- **Écrans** : tous construits en **chaînes HTML** (`innerHTML`) par des fonctions `renderXxx` (`renderHub`, `renderQuick`, `renderSettings`…) et branchés par délégation d'événements (`data-…`). `15y-a11y.js` ajoute la navigation au clavier / lecteurs d'écran (rôles ARIA, `tabindex` posés à la demande).
- **Écran partagé** (`Duo`, `15f`) : 2 à 4 joueurs, une caméra par joueur, rendu en plusieurs zones.
- **Éditeur de circuits** (`15x-editor`, `15ze-editor2`) : plan 2D sur canvas, boucle de points convertie en segments, **code de partage** (`OVT1.` + base64 + somme de contrôle).

---

## 8. Carrière, méta-carrière, histoire, modes

| Couche | Fichiers | Rôle |
|---|---|---|
| Carrière « pure » | `13-career` (`Career`) | calendrier, points, classement, contrat, rival, montée/descente, adaptation du niveau. Pas de DOM. |
| Méta | `13b-meta` (`Meta`, `TRAITS`, `STAFF`, `Ach`) | pilotes (âge, traits, rivalités, retraites, jeunes talents), écuries/contrats, développement, trophées. |
| Compétences & vie | `13c-career2` (`Career2`, `SKILLS`, `BRANCHES`) | 6 compétences à 5 niveaux, fans, messagerie, garage en arbre, retraite, Hall of Fame. |
| Catégories | `13d-cats` (`CATEGORIES`, `CAT`), `13e-catcareer` (`CatCareer`) | **22 catégories**, calendriers et économies propres. |
| 2e époque | `13f-career4` (`Career4`) | transferts, arbre technologique, réseau social, relève, mode manager. |
| Écrans | `15b … 15k`, `15v` | tout l'affichage de ce qui précède. |
| Modes | `15e` (`Modes`), `15i` (`CatchUp`, `Ghost`), `15w` (`GhostShare`, `Week`), `15p`, `15zd` | scénarios, école de pilotage, défi du jour, fantômes, championnat sur mesure, rallycross, formule électrique, drift, derby. |
| **Histoire** | `15zp` (données acte 1), `15zq` (**moteur** `Hist`), `15zt`, `15zv`, `15zx`, `15zy`, `15zz`, `15zza` | chapitres, scènes, choix, voies Ovale / Vitesse / Endurance. **Données séparées du moteur** : un nouveau chapitre = un fichier de données. Une saison d'histoire est une **carrière normale** de la liste (`storySlot`). |

Hasard : `mulberry32(seed)` (`10-ai.js`) — générateur pseudo-aléatoire à graine. `Game.rng` pour la grille et l'IA, `Game.simRng` (graine dérivée) pour les pannes et débris : **même graine = même course** (`tools/harness/determinism.js` le vérifie).

---

## 9. Sauvegarde, langue, PWA

### 9.1 `Save` (`12-save.js`)

- Clé `localStorage` : `ovalia.save.v3` (+ une clé de copie de secours). Boîte `{ v:3, opt, keys, pad, meta, quick, careers[], cur, … }`. Jusqu'à 60 carrières.
- **Lecture défensive** : `sanBox → sanOpt / sanMeta / sanCareer / sanMetaCareer…` bornent et typent **chaque champ** (`num`, `int`, `str` retire `<>"\``) ; `OPT_MAX` donne la valeur maximale de chaque réglage. Une sauvegarde abîmée → copie de secours ; sinon départ à zéro (l'ancienne est gardée à part) et message au joueur.
- Import/export JSON (`#slFile`), `Save.ok` (stockage disponible), `Save.note` (raison d'une restauration).
- `Game.persist()` écrit ; `Game.applyOptions()` relit les réglages et **propage tout** (difficulté, physique, ciel, entrées, langue, volumes, classes CSS d'accessibilité, qualité graphique).

### 9.2 Réglages du joueur

`Save.opt` (88 champs) : qualité (`quality` 0–6, `autoLv`, `autoTop`), résolution/distance (`draw`), plafond d'images (`fpsCap`), batterie, effets (`fxBlur`, `fxDof`, `fxVig`, `fxGrade`, `fxBloom`, `r2` = Rendu 2027), aides, sensibilités, volumes, vibrations, accessibilité (`cb` daltonisme, `txt`, `motion`, `onehand`)…

### 9.3 PWA (`sw.js`, `17-pwa.js`, `manifest*.webmanifest`)

- `sw.js` : à l'installation, **met en cache les 116 fichiers** de la liste `FILES` (en les redemandant au réseau, `cache: 'reload'`). Ensuite, pour chaque requête GET : **sert la copie du cache tout de suite** et **redemande en parallèle au réseau** pour mettre le cache à jour (cache d'abord, mise à jour en arrière-plan). Les pages avec `?paramètres` marchent aussi hors ligne (`ignoreSearch`).
- `VERSION` (`ovalia-xxxxxxxxxx`) = empreinte du contenu ; `node tools/sw-version.js` la recalcule (et vérifie qu'aucun fichier de la liste ne manque).
- `17-pwa.js` : enregistre le worker (http/https seulement) ; quand une nouvelle version prend la main, un bandeau propose de recharger, et la page se recharge toute seule **si l'on est sur l'écran titre** (jamais en course).
- Manifest : plein écran, orientation paysage, icônes 192/512/maskable + SVG ; `manifest.en.webmanifest` pour l'anglais.

---

## 10. Le son

Tout est **synthétisé** avec WebAudio ; aucun fichier audio.

- `Sound` (`14-sound.js`) : moteur de chaque voiture proche (oscillateurs + bruit filtré), profil par silhouette (`PROF` : `b` fréquence de ralenti, `s` plage, `f0/fs` filtre, `w` rugosité — l'électrique siffle, le camion gronde), vent, pneus, chocs (`thud`), rapports (`shiftClick`), pétarades (`pops`), `beep`, klaxon jaune, carillon d'argent. `gesture()` démarre le contexte audio au premier geste (règle des navigateurs). 3 bus de mixage : moteur / effets / musique.
- `14b-audio2.js` : `Synth` (voix de base), `FxSound`, `Sfx` (effets riches), `Music` (musique de menus et de course, plusieurs « stations »), `Voice` (**SpeechSynthesis** du navigateur pour la radio d'équipe et les commentateurs, texte seul si aucune voix), `Chatter` (déclenche radio/commentaires). Les fonctions prennent `(ctx, dest, …)` : elles marchent aussi sur un `OfflineAudioContext` (tests).
- Karting : `KartSound` (`15zo`).
- Vibrations (`Rumble`, `15u`) : manette et téléphone, réglables par type d'événement.

---

# 11. Visuel et rendu : ce qui est chargé, par quoi, et la carte graphique

## 11.1 Ce qui est réellement téléchargé

Mesuré au premier chargement (106 requêtes, **≈ 3,3 Mo** au total) :

| Ressource | Taille | Chargée par | Quand |
|---|---|---|---|
| `index.html` | 20 Ko | navigateur | d'abord |
| `css/style.css` | 111 Ko | `<link>` | avant l'affichage |
| `vendor/three.min.js` | 750 Ko | `<script>` | avant tout le code du jeu |
| 99 fichiers `js/` | 2,32 Mo (dont 192 Ko de traductions anglaises) | `<script>` successifs | dans l'ordre de §1.1 |
| Polices Barlow / Barlow Condensed (7 fichiers `.woff2`, 165 Ko) | ≈ 92 Ko chargés au départ | `@font-face` du CSS, `font-display: swap` | **à la demande** : le navigateur ne prend que les graisses utilisées |
| Icônes, manifest | quelques Ko | `<link>` | |
| Service worker | 4 Ko | `17-pwa.js` | après l'événement `load` |

**Rien d'autre.** Pas de texture image, pas de modèle 3D, pas de son. Les vignettes de voitures dans les menus sont des rendus 3D transformés en `<img>` (`Thumb.car`, `15h-menus.js`).

## 11.2 Ce qui est fabriqué au lancement (et par qui)

Au premier affichage, le code **génère** ses ressources :

| Ressource | Fabriquée par | Comment |
|---|---|---|
| Numéros de portière 0–99 | `DIGITS` (`05-car.js`) | atlas canvas 1024², 10 × 10 cases ; `digitAtlas` (`05d`) en fait des variantes par police/couleur |
| Logos de sponsors | `LOGOS` (`05d`) | canvas 1024 × 512 |
| Ombre-tache sous les voitures | `blobTex` (`05-car.js`) | canvas 64² |
| Panneaux publicitaires | `makeAdAtlas` (`04c`) | canvas 1024 × 480 |
| Bannière du portique | `makeBannerTexture` (`04-world`) | canvas |
| Panneau limite 80 km/h des stands | `makePitSignTexture` (`04f`) | canvas |
| Lumière des projecteurs / phares | `glowTex` (`06b-night`) | canvas (disque doux / faisceau) |
| Livrées personnalisées, néons | `15q-custom.js` | canvas 1024², `NEON_TEX` 64 × 128 |
| Tableau de bord (cockpit) | `Cockpit` (`15zb`) | canvas 256 × 96 |
| Chiffres du podium, arche | `Podium` (`15zf`) | canvas |
| Gouttes sur l'objectif | `Drops` (`15l`) | sprite 64² dessiné en 2D sur un 2e canvas |
| **Texture de matières** (asphalte, terre, béton, brins d'herbe) | `Mat.texture` (`15zn`) | **calculée par la carte graphique** : un shader (bruit de Worley + bruit à octaves) dessiné dans une cible de rendu de **1024²** (512² sur appareil tactile), 4 canaux : R granulat, G mottes, B taches/fissures, A brins ; ses moyennes sont relues (`readRenderTargetPixels`) pour servir de point neutre |
| État de la piste (gomme, gravillons) | `TrackState` (`15zn`) | petite `DataTexture` réécrite pendant la course |
| Reflets du ciel | `Look.envMap` / `R2.envBuild` | scène de ciel rendue puis filtrée par **`PMREMGenerator`** |

Les shaders sont des **chaînes de caractères GLSL dans le code** : ciel (`15zm`), post-traitement et halo (`15l`), pluie et neige (`06b`, `05h`), particules de fumée (`06-fx`), herbe animée et drapeaux (`15zc`), matières, mouillé, relief (injectés dans les matériaux Three par `onBeforeCompile`, voir 11.7).

## 11.3 Le graphe de scène (ce qui existe en 3D)

`Game.scene` contient :

- `envGroup` : **le décor du circuit**, reconstruit à chaque changement de circuit / de niveau de détail (`Game.setTrack` jette l'ancien : `geometry.dispose()`, `material.dispose()`).
  - ~122 `Mesh` mesurés sur l'ovale « inter » : **tuiles** de 320 m du décor fusionné (`buildChunks`), ~108 000 triangles ; sol 9 000 × 9 000 m ; lac ; bannière ; stands ; gradins ; foule 3D (Hyper et plus, `buildCrowd`) ; cônes ; relief (`buildTerrain`) ; projecteurs de nuit (`Night.attach`) ; flaques, bandes de gomme (`Amb`).
- 30 `Car.group` (**≈ 2 700 triangles chacune** au niveau Haut = 81 000 pour les 30), chacune avec carrosserie, numéros, feu stop, roues.
- `blobs` (ombres-taches instanciées), `FX` (débris/étincelles `InstancedMesh` de 320 cubes + 700 particules de fumée en `Points`), `Parts`, `PitCrew` (mécaniciens), `PaceCar`, `Night`, `Rain` (900 traînées, une seule `LineSegments` animée **dans le vertex shader** : zéro travail CPU par image), `sky` (dôme 2 600 m qui suit la caméra), `clouds`.

Matériaux : le décor et les voitures utilisent **`MeshLambertMaterial` avec couleurs de sommets** (éclairage par sommet/diffus, pas de PBR), sauf la **peinture** de Haut en montant, qui passe en `MeshPhysicalMaterial` (métal 0,2–0,28, rugosité 0,36–0,44, **vernis** `clearcoat`, reflets du ciel) partagé par toutes les voitures.

## 11.4 La carte graphique : ce qui est pris en compte

**Création (`Game.init`)** : `WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })`. Le jeu **demande la GPU performante** (sur un portable à double GPU) et l'anticrénelage MSAA du tampon d'affichage. Mesuré ici : **WebGL 2**, MSAA 4 échantillons, texture max 8192 (en SwiftShader, c'est-à-dire sans GPU réelle).

**Ce que le code regarde** :

| Élément | Où | Usage |
|---|---|---|
| `devicePixelRatio` | `init`, `applyQuality`, `Gfx.bench`, minimap, graphiques | définit la résolution interne (écrans « retina » ×2 ou ×3), **plafonnée à 2** |
| Écran tactile (`pointer: coarse` / `Input.state.touch`) | `Gfx.touch()` | téléphone : niveau Auto limité à **Haut (4)**, texture de matières 512², détail des voitures réduit à < 35 m (`15zh`), pas de suréchantillonnage |
| `renderer.capabilities.getMaxAnisotropy()` | `Game.applyQuality`, `AnisoTex` (`02-utils.js`) | filtrage anisotrope selon le niveau (`GFX_LV[n].aniso` : 1, 2, 4, 8, 16, 16), borné par la carte ; appliqué à toutes les textures dessinées et à la texture de matières (refonte R15 ; avant : 4 partout, 8 pour les matières) |
| Évènements `webglcontextlost` / `webglcontextrestored` | `GLGuard` (`15zzk-robustesse.js`) | perte du contexte : pause et message ; retour : les textures calculées par la carte (reflets, matières, cube de reflets) sont refaites (refonte R15) ; quand `R2` refait le reflet du ciel, la peinture, le vitrage et les flaques passent au nouveau avant que l'ancien soit libéré (`Amb.envRefresh`, R16) |
| Extension `EXT_disjoint_timer_query_webgl2` | `GpuTime` (`15zzk-robustesse.js`) | temps GPU de chaque image, affiché avec F3 (développement) ; « GPU — » sans l'extension |
| `renderer.getContext()` + `gl.readPixels` | `Gfx.bench` | **chronomètre réel** de la GPU (voir ci-dessous) |
| Échec du `new WebGLRenderer` | `init` | message d'erreur, arrêt propre |
| Échec de `PMREMGenerator` | `Look`, `R2` | repli silencieux sur le ciel fixe |

**Ce que le code ne regarde pas** (constat, sans jugement) : il ne lit ni le nom de la carte (`WEBGL_debug_renderer_info`), ni la liste des extensions (sauf celle du minutage, en développement), ni la mémoire vidéo ; il n'utilise pas WebGPU. L'adaptation à la machine se fait **uniquement par mesure du temps d'image**.

### Le test de performance (`Gfx.bench`, `04e-gfx.js`)

Au premier lancement (si `autoLv` n'est pas mémorisé), 700 ms après le démarrage : passe au niveau **Haut** en pleine résolution, rend la scène **14 fois** en forçant l'attente de la GPU à chaque image (`readPixels` d'un seul pixel bloque jusqu'à la fin du dessin), ignore les 3 premières, prend le **temps médian** `ms` :

| Médiane | Niveau Auto proposé |
|---|---|
| ≤ 4 ms | Hyper Max (6) |
| ≤ 7 ms | Hyper (5) |
| ≤ 13 ms | Haut (4) |
| ≤ 24 ms | Moyen (3) |
| ≤ 45 ms | Bas (2) |
| au-delà | Ultra bas (1) |

plafonné à Haut (4) sur écran tactile. Le résultat est écrit dans `Save.opt.autoLv` (et `autoTop`).

### Adaptation continue en course (`Game.adapt`, `Game.perfWatch`)

Toutes les **1,5 s**, on calcule les images/s moyennes :

- **Résolution dynamique** (si qualité Auto) : < 48 i/s → ratio −0,15 (plancher `perf.min = 0,55`) ; > 58 i/s trois fois de suite → ratio +0,1 (jusqu'à `perf.max`). `renderer.setPixelRatio` + `resize()`.
- **Niveau Auto** (`15m-perf.js`) : ~9 s de suite sous 34 i/s (et résolution déjà au plancher) → **descend d'un niveau** avec un message ; ~1 min fluide → **remonte d'un niveau** jusqu'au niveau du test ; s'il a dû redescendre peu après une remontée, il ne remonte plus de la session. Avec un niveau fixé à la main, il se contente de suggérer de baisser.
- **Économie de batterie** : résolution ≤ 0,6 dans les menus ; 30 i/s en course, 15 dans les menus.
- `?fixedres=1` désactive tout (tests).

### Les 7 niveaux (`GFX_NAMES` / `GFX_LV`, `04e-gfx.js`)

`Save.opt.quality` : 0 = Auto, 1 à 6 = niveaux fixes. `GFX_LV[n]` = `{ ratio, look, scen, lod, ss }` : résolution max, niveau d'effets (`Look`), niveau de décor, niveau de détail des voitures.

| Réglage | Résolution max | `Look` | Décor | Voitures | Ce que ça active |
|---|---|---|---|---|---|
| 1 Ultra bas | 0,6 × | 0 | −1 (ni gradins, ni arbres, ni décor de lieu) | 0 | rien |
| 2 Bas | 0,8 × | 0 | 0 | 0 | |
| 3 Moyen | 1,25 × | 1 | 1 | 1 | grain procédural du sol, matières, gouttes |
| 4 Haut | 2 × | 2 | 2 | 2 | **ombres** (carte 1 024², ±70 m), peinture à reflets + vernis, reflets du vrai ciel |
| 5 Hyper | 2 × | 3 | 3 | 3 | ombres du décor (2 048², ±115 m), **post-traitement plein écran**, foule 3D, décor dense |
| 6 Hyper Max | 1,5 × l'écran (max 3 ×) | 4 | 3 | 3 | ombres 4 096², **relief calculé des surfaces**, MSAA ×4 sur la passe d'image, reflets temps réel (cube), brins d'herbe 3D |

Mesures (même scène, ovale « inter », 22 voitures, passe d'ombres incluse) :

| Niveau | Appels de dessin | Triangles | Textures | Programmes (shaders compilés) |
|---|---|---|---|---|
| 1 Ultra bas | 122 | 54 000 | 12 | 37 |
| 2 Bas | 125 | 77 000 | 13 | 38 |
| 3 Moyen | 127 | 117 000 | 29 | 41 |
| 4 Haut | 148 | 216 000 | 29 | 42 |
| 5 Hyper | 181 | **1 140 000** | 33 | 59 |
| 6 Hyper Max | 217 | 1 149 000 | 35 | 61 |

Lecture : les **appels de dessin restent bas** (120 à 220) grâce à la fusion de géométrie ; le saut de **Haut à Hyper** (×5 en triangles) vient de la foule 3D, du décor dense et du décor qui **projette aussi des ombres** (il est dessiné deux fois). Refonte R15 : la foule 3D est coupée en morceaux de 150 m, et seuls les morceaux visibles, ou dans la zone des ombres, sont dessinés. Les mesures à 30 voitures, toutes passes comprises, et les budgets par niveau sont dans `docs/plan/04-graphismes.md` et `docs/refonte/R15.md`. Les triangles par niveau de détail des voitures : `LOD_SEG` (4 niveaux de subdivision) et `WHEEL_LOD` / `RIM_LOD` (de 8 à 20 pans).

Temps CPU mesurés sur la machine de test (niveau Haut) : `Game.update` ≈ 1,9 ms, partie CPU de `Game.render` ≈ 2,0 ms. Construction du décor d'un circuit : 90 à 270 ms (ovale 177 ms, circuit routier 269 ms) — c'est la raison de l'écran de chargement (11.8).

## 11.5 `Look` : le coeur du « look » (`04d-look.js`)

IIFE qui applique le niveau graphique :

- `Look.apply(G, l)` : pour chaque matériau du décor à couleurs de sommets, appelle `grain()` ; règle **ombres** (`shadowMap.enabled`, type `PCFShadowMap`, taille 1 024 / 2 048 / 4 096, étendue ±70 ou ±115 m, `bias`, `normalBias`) ; crée le matériau de peinture physique ; remplace le matériau de chaque carrosserie ; **masque les ombres-taches** quand les vraies ombres sont actives ; appelle `Mat.apply` ; force la recompilation (`needsUpdate`).
- `Look.update(G)` : le soleil **suit le joueur** pour que la petite carte d'ombres couvre la zone utile, et son centre avance **par pas d'un texel** (dans le plan du soleil) : les bords des ombres ne scintillent pas en roulant.
- `Look.setSun`, `Look.setEnv`, `Look.reapply`, `Look.envMap` : direction du soleil selon l'heure, carte de reflets, réapplication.
- `grain(mat)` : **injecte du GLSL** dans le matériau Lambert du décor via `onBeforeCompile`, sans changer de type de matériau. Ajouts : bruit en coordonnées monde (aucune coordonnée de texture requise), **herbe** (touffes, brins près de la caméra, jaunes), **matières** (`MATFX` : reconnaît la matière à sa couleur — vert = herbe, chaud = terre, gris sombre = asphalte, gris clair = béton — et lit la texture de détail en vue de dessus pour le sol, de côté pour les murs, avec deux lectures **tournées** l'une par rapport à l'autre pour qu'aucune répétition ne se voie), **relief** (`RELIEF`, `MATREL` : perturbation de normale par dérivées d'écran `dFdx/dFdy`), **mouillé** (`WETFX` : assombrit, et en Hyper Max reflète le cube d'environnement sur les surfaces horizontales grises).
- Uniformes partagés par tous les matériaux : `WET` (humidité, reflets), `MATU` (matières).

## 11.6 Qui dessine, dans quel ordre : la chaîne `Game.render`

Chaque image appelle `Game.render()`. Ses **7 couches** s'exécutent de l'extérieur vers l'intérieur (dernier fichier chargé = le plus à l'extérieur) :

1. `15zn` : `TrackState.frame` (état de la piste) → intérieur.
2. `15zm` : **`R2.frame`** (Rendu 2027 : ciel, soleil, tons, reflets) → intérieur.
3. `15zl` : si l'écran Histoire est ouvert, ne dessine rien.
4. `15zk` : intérieur, **puis `Loader.frame`** (compte les 3 images qui retirent l'écran de chargement).
5. `15zf` : si le **podium** est actif, `Podium.render` à la place.
6. `15ze` : si l'éditeur est ouvert, ne dessine rien.
7. `15zc` : `Decor.sync` (herbe, drapeaux, flashs).
8. **`Game.render` de base** (`15-game.js:1370`), dont le corps fait :
   - ne rien dessiner sous un écran opaque (Carrières, Réglages, Course rapide) ;
   - `Photo.apply`, ciel collé à la caméra ;
   - **effet de vitesse** (`#speedfx`, un `div` CSS qui tremble et tourne légèrement ; pas du GPU) ;
   - **cockpit** : `Cockpit.set` (cache la carrosserie, montre volant, mains, tableau de bord) ;
   - écran partagé : `Duo.render` (plusieurs zones de rendu) ;
   - **`Post.render`** (voir ci-dessous) puis `Cockpit.overlay` ;
   - **rétroviseur** : `Mirror.render` dans un rectangle (`setViewport` + `setScissor`) ;
   - capture photo, **musique** (`Music.update`).

### `Post.render` (`15l-ambiance.js:89`) — une passe plein écran

Si `Look.level < 3` (jusqu'à Haut) : rendu direct `renderer.render(scene, camera)` (le tone mapping Neutre est alors appliqué par le renderer lui-même). À partir de **Hyper** :

1. La scène est dessinée dans une **cible de rendu `HalfFloat`** (16 bits flottants, avec `depthTexture`), **MSAA ×4 seulement à Hyper Max** (à Hyper, c'est la haute résolution qui adoucit les bords).
2. Si le halo est actif : **bloom** à ¼ de la résolution (extraction des zones plus claires que le blanc → flou séparable en 2 passes × 2 tailles).
3. Un seul **quad plein écran** avec le shader `FS` applique, dans l'ordre : *flou de vitesse radial* (7 échantillons), *profondeur de champ* (9 échantillons, rayon de flou selon la profondeur), *occlusion ambiante* (« ombrage d'ambiance » : 8 directions × 2 pas dans le tampon de profondeur, limité à 120 m), *bloom*, **courbe de tons Neutre** (`nTone`), saturation, contraste, **étalonnage propre à chaque heure** (`GRADE` : jour, chaud, doré, crépuscule, aube, couvert, nuit), chaleur, vignettage. Chaque effet a son réglage (`fxBlur`, `fxDof`, `fxGrade`, `fxVig`, `fxBloom`).

### `Mirror.render`

Une **cible de rendu de 320 × 96** ; caméra arrière à 1 m derrière la voiture ; scène redessinée **une image sur deux**, voiture du joueur masquée, mise à jour des ombres coupée (`shadowMap.autoUpdate = false`) ; puis un quad retourné horizontalement est affiché dans la zone du cadre HTML `#mirror`.

## 11.7 `R2` — le Rendu 2027 (`15zm-rendu2.js`)

Actif par défaut (réglage `r2`). Il remplace l'ancien ciel dégradé par un **ciel calculé pixel par pixel** :

- **Matériau de ciel** (`ShaderMaterial`, dôme `BackSide`, `fog: false`) : dégradé zénith → horizon (qui rejoint exactement la couleur du brouillard), **soleil** avec halo et lueur d'horizon quand il est bas, **nuages** (`fbm` à 3, 4 ou 5 octaves selon le niveau) qui **dérivent avec le vent** et sont éclairés du côté du soleil, **étoiles et lune** la nuit.
- `SKY_SUNPOS` : par ambiance (jour, chaud, couvert, doré, crépuscule, aube, nuit) la **hauteur** et la **direction** du soleil, la part de nuit (`nt`) et la couverture nuageuse (`cov`). Écrites dans `CFG.career.skies`.
- `R2.frame(G, dt)` (chaque image) : couleurs du ciel, direction du soleil (jamais sous 4°, sinon sol noir ; la **lune** prend le relais quand `nt` monte), intensité de la lumière, **tone mapping Neutre** (`renderer.toneMapping = NeutralToneMapping`, exposition légèrement plus forte la nuit et dans les tunnels), intensité et rayon des ombres selon couverture/pluie/nuit. **Reflets** : le vrai ciel de la manche est rendu dans une scène, filtré par **`PMREMGenerator`** et utilisé par la peinture, les vitres et les flaques ; reconstruit au départ, quand le ciel a changé, et **au plus toutes les 4 s**.
- Il **s'accroche** sur `Game.applyScene` (ambiance de la manche) et `Game.render`.
- Désactiver `r2` rétablit exactement l'ancien rendu (`uninstall`).

## 11.8 Le temps de chargement d'une course : `Loader` (`15zk-finitions.js`)

Construire une course peut prendre 2 à 3 s en Hyper Max (décor + compilation des shaders). Pour que le joueur voie quelque chose :

1. Un appui sur COURSE / RECOMMENCER… passe par `Loader.run` : affiche l'écran `#raceLoad` (logo, nom du circuit, **astuce au hasard**), attend **2 images** pour qu'il soit réellement peint, **puis** lance le gros calcul.
2. `Loader.after` : `renderer.compile(scene, camera)` **précompile les shaders** derrière l'écran.
3. 3 images sont dessinées, puis l'écran disparaît (`Loader.frame`). Garde-fou : disparaît d'office après 6 s.
4. `G._loadHold` : le compte à rebours des feux ne démarre qu'une fois la course affichée.

## 11.9 Ambiance dynamique (`15l-ambiance.js`, `Amb`)

Le **ciel évolue pendant une longue course** (jour → dorée → crépuscule → nuit : `SKY_PATH`, `skyBlend`) : couleurs, soleil, projecteurs qui s'allument (`Night.apply`), air et piste qui se refroidissent. **Trajectoire** (`bins` : position latérale moyenne des voitures par tranche de 8 m) qui se gomme puis sèche en premier sous la pluie ; **flaques** (`buildPuddles`, `InstancedMesh` de 34 disques en `MeshStandardMaterial` brillant, apparaissent avec la pluie) ; **disques de frein** qui rougissent (instanciés, additifs) ; **salissures** de carrosserie (terre, gomme) appliquées à **une voiture par image** ; en Hyper Max, un **cube de reflets** (`WebGLCubeRenderTarget` 128², `CubeCamera`) autour du joueur, mis à jour **une image sur 5**.

## 11.10 Pluie, nuit, fumée, particules

- `Rain` : 900 traînées dans une boîte (70 × 40 × 70 m) qui suit la caméra ; position calculée dans le **vertex shader** à partir du temps (`fract`), zéro mise à jour CPU.
- `Drops` : gouttes sur l'objectif, sur un 2e canvas 2D superposé, dessin **une image sur deux**.
- `Night` : mâts et projecteurs en `InstancedMesh` (« 3 appels de dessin au plus »), taches de lumière épousant relief et dévers, phares par silhouette (`LAMPS`).
- `FX` : débris, étincelles et éclats (`InstancedMesh` de 400 cubes, trois réserves circulaires ; rien n'est envoyé quand aucun n'est vivant) et un seul nuage de `Points` (2 200 au plus) pour la fumée, la poussière, les embruns, les mottes, les braises et les flammes. Texture de bouffées calculée au lancement, couleur assombrie la nuit et dans les tunnels, vent, seules les particules vivantes envoyées à la carte graphique. Par niveau : nombre (`CAP`), densité (`DENS`), surface couverte à l'écran (`COVER`) ; au-delà du budget, `FX.load` baisse et tout émet moins.
- `CarFx` (`06-fx.js`) : ce que chaque voiture soulève selon le sol (terre, herbe, gravier, sable, neige) et la météo, fumée de pneus (glissade, départ, roues bloquées), et la gerbe d'un choc (`impact`, rejouée par le replay). Pour l'image seulement : hasard à part, aucun effet sur la course.
- `Skid` (`15zf`) : traces de pneus en réserve circulaire ; `Backfire` : flammes.

## 11.11 Détails des voitures selon la distance (`CarDetail`, `WheelRig`)

- `WheelRig` (`15zb`) : roues avec un **squelette** (`THREE.Bone`, `SkinnedMesh`) pour tourner et braquer, seulement pour les voitures proches.
- `CarDetail` (`15zh`) : **Hyper Max seulement**, voitures à moins de 60 m (35 m sur téléphone) : disque de frein percé, étrier, écrou, lettrage de pneu, pilote casqué dans l'habitacle teinté (`splitGlass` dans `15l`).
- `CarLOD.lv` + `lodBox()` + `roundGeo()` (`04e`) : carrosserie en **boîte subdivisée projetée sur une forme de boîte à coins ronds** (superellipsoïde, recherche par dichotomie), plus ou moins subdivisée (4 niveaux). Changer le niveau reconstruit les carrosseries des adversaires (`applyLod`).

---

## 12. Cartes de lecture rapide

### 12.1 « Je veux comprendre X : quel fichier ? »

| Sujet | Fichier(s) |
|---|---|
| Réglages d'équilibrage | `01-config.js` |
| Géométrie d'un circuit, projection | `03-track.js` |
| Ajouter / lire un circuit | `TRACKS` dans `03-track.js`, `05e`, `05h`, `05i`, `05j`, `05k` |
| Décor d'un circuit | `04-world.js` (`buildWorld`), `04c-scenery.js`, thèmes dans `05h`/`05i`, stands `04f`, protections `04g` |
| Physique d'une voiture | `05-car.js` (`stepCar`, `carPerf`) |
| Pannes, boîte, pièces | `05b-mech.js` |
| Types de véhicules | `05c-bodies.js`, `05e-content.js`, `05f-gp.js`, `05g-cats2.js`, `05j-karts.js` |
| IA | `10-ai.js`, `10b-ligne.js` |
| Règles / voiture de sécurité / qualifications | `15c-rules.js`, `15n-race.js`, `15o-rules2.js`, `15z-incidents.js` |
| Niveaux graphiques, test de perfs | `04e-gfx.js`, `15m-perf.js`, `Game.adapt` dans `15-game.js` |
| Ombres, grain, matières, mouillé | `04d-look.js`, `15zn-matieres.js` |
| Ciel, soleil, tons, reflets | `15zm-rendu2.js` |
| Post-traitement, ambiance, flaques | `15l-ambiance.js` |
| Écran de chargement | `15zk-finitions.js` |
| Sauvegarde | `12-save.js` |
| Carrière | `13*.js` (logique), `15b/15d/15j/15k/15v` (écrans) |
| Histoire | `15zp` (acte 1), `15zq` (moteur), `15zt`, `15zv`, `15zx`, `15zy`, `15zz`, `15zza` |
| Éditeur de circuits | `15x-editor.js`, `15ze-editor2.js` |
| Son | `14-sound.js`, `14b-audio2.js` |
| Mode hors ligne | `sw.js`, `17-pwa.js`, `tools/sw-version.js` |
| Accueil (refonte R7) | `15zl-accueil.js` |
| Classement en course, fenêtre relative (R1) | `15zzb-classement.js` |
| Écran multifonction (R2) | `15zzc-mfd.js` |
| Radio de l'ingénieur (R3) | `15zzd-radio.js` |
| Format des week-ends (R4) | `15zze-weekend.js` |
| Carrière pilote et son récit (R5, R6) | `13g-pilote.js`, `15zzf-pilote.js`, `13h-recit.js` |
| Navigation au clavier et à la manette (R7) | `15zzg-nav.js` |
| Retransmission télé : avant-course, bandeaux, caméra (R8) | `15zzh-tele.js` |
| Temps forts, ralenti instantané (R10) | `15zzi-temps-forts.js`, `09b-replay.js` |
| Garage 3D, codes de livrée (R11) | `15zzj-garage.js` |
| Perte du contexte WebGL, temps GPU (R15) | `15zzk-robustesse.js` |

### 12.2 Les objets globaux les plus utiles à connaître

`CFG` (config) · `Game` (tout l'état et la boucle) · `Track` (géométrie) · `Car` / `stepCar` / `carPerf` (voiture) · `AI` / `Line` (adversaires) · `Phys` / `Weather` / `COMP` / `FUEL` (modèle de conduite) · `Look` / `Post` / `R2` / `Mat` / `Gfx` (rendu) · `Save` (stockage) · `Career` / `Meta` / `Hist` (progression) · `Sound` / `Music` / `Sfx` (audio) · `Input` / `ChaseCam` / `Replay` (entrées et caméras) · `GeoBuilder` (construction de géométrie) · `T()` (traduction).

---

## 13. Ce qui n'est pas dans ce document

- Le détail de chacune des ≈ 550 déclarations : j'ai décrit **toutes les familles** et **toutes les fonctions du chemin principal** (démarrage, boucle, physique, circuit, rendu, chargement, sauvegarde), mais pas chaque petite fonction d'écran ou de donnée (les ~25 fichiers de contenu d'histoire et de carrière sont surtout des **tables de données** lues par un moteur commun).
- Les fichiers `00b-lang-en.js`, `00c-lang-en-2027.js`, `05k-circuits5.js`, `15r-tracks3.js`, `15y-a11y.js` ne produisent aucun nœud dans le graphe `graphify` (données ou code sans fonctions nommées) ; je les ai lus à la main pour cette analyse.
- Aucun chiffre de **fps** n'est donné : la machine de test n'a pas de vraie carte graphique (rendu logiciel SwiftShader). Les nombres d'appels de dessin, de triangles, de textures et de programmes sont, eux, indépendants de la GPU.

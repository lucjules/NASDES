# Outils d'analyse pour OVALIA — guide pour les autres sessions

Document écrit pour qu'une autre session de Claude (ou une personne) sache **quels outils existent, lesquels ont réellement été utilisés, et comment s'en servir** sur ce dépôt.
Chaque outil a un statut :

- **Utilisé ici** : installé et exécuté dans une session de ce projet ; la commande indiquée a fonctionné.
- **Dans le dépôt** : script déjà présent dans `tools/`, rien à installer.
- **Recherché seulement** : trouvé par recherche web, **ni installé ni testé** ; les caractéristiques viennent de leur documentation et peuvent avoir changé. Les nombres d'étoiles GitHub sont indicatifs.

Résultats obtenus avec ces outils : `docs/ANALYSE_OUTILLEE.md`. Explication du code : `docs/ANALYSE_CODE.md`. Règle du projet (`CLAUDE.md`) : interroger le graphe (`graphify query/explain/path`) **avant** de grepper ou de lire des fichiers entiers, et lancer `graphify update .` après toute modification de code.

## 0. Préparer l'environnement (session cloud)

Outils installés dans un dossier à part (jamais dans le dépôt) :

```bash
mkdir -p $SCRATCH/tools && cd $SCRATCH/tools && npm init -y
npm i @ast-grep/cli jscpd pixelmatch pngjs      # ~1 min
pip install lizard graphifyy                    # graphifyy = le CLI « graphify »
```

Pièges rencontrés :
- `sg` (alias d'ast-grep) est **déjà pris** par `/usr/bin/sg` (commande système de groupes) : utiliser `node_modules/.bin/ast-grep`.
- `pip install scc` échoue (c'est un outil Go, pas un paquet Python) ; `pip download` dépose des `.whl` dans le dossier courant : les supprimer.
- `pixelmatch` en CommonJS : `let pm = require('pixelmatch'); pm = pm.default || pm;`.
- Playwright et Chromium sont **déjà installés** (`require('playwright')`) : ne pas relancer `playwright install`.
- Servir le jeu : `python3 -m http.server 8766` (noter le PID pour l'arrêter) ou `node tools/harness/serve.js`.

## 1. Outils utilisés ici

### graphify — graphe de connaissances du dépôt (utilisé ici)
- `graphify update .` : (re)construit `graphify-out/` (ignoré par git) sans LLM ; `graphify query "<question>"`, `graphify explain "<X>"`, `graphify path "<A>" "<B>"`.
- Ne pas lire `GRAPH_REPORT.md` en entier ; le consulter par extraits (`grep -n "God Nodes" -A 14`).
- Limite : `js/00b-lang-en.js`, `js/17-pwa.js` et `manifest.webmanifest` ne donnent pas de symboles.

### ast-grep — recherche par structure de code (utilisé ici)
Compter les surcouches de `Game` (le motif central du projet) :
```bash
ast-grep run -l js -p 'G.$M = function($$$A){$$$B}' --json=compact js
```
Autres motifs utiles : `new THREE.$C($$$)`, `$X.addEventListener($E, $$$)`, `requestAnimationFrame($$$)`.
Pourquoi : la recherche texte confond lectures et affectations (`const $O = G.$M` renvoie 308 résultats dont des lectures ; le motif d'affectation en renvoie 277). Les motifs avec méta-variables doivent être entre quotes simples.

### lizard — complexité cyclomatique (utilisé ici)
```bash
lizard js -l javascript --csv > liz.csv      # colonnes : NLOC,CCN,tokens,params,longueur,lieu,fichier,nom,…
lizard js -l javascript -C 20 -w             # seulement les fonctions de CCN > 20
```
Les « fonctions » très longues avec CCN 1 sont des modules IIFE, pas de vraies fonctions.

### jscpd — duplication de code (utilisé ici)
```bash
jscpd js --min-lines 6 --min-tokens 50 --reporters json --output out --silent
```
Avec les seuils par défaut le résultat est 0 doublon : abaisser les seuils.

### pixelmatch + pngjs — comparaison d'images (utilisé ici)
Comparer deux captures PNG pixel par pixel (`threshold 0.1`). Playwright `toHaveScreenshot` s'appuie sur la même bibliothèque (seuil 0,2).
Piège : le jeu avance entre deux captures, les voitures bougent : figer l'état (même image, même graine, caméra fixe) ou comparer une zone sans voiture.

### Instrumentation WebGL maison — équivalent minimal de Spector.js (utilisé ici)
Dans `page.addInitScript`, envelopper les méthodes de `WebGL2RenderingContext.prototype` (`drawElements`, `drawArrays`, `drawElementsInstanced`, `useProgram`, `bindTexture`, `bindFramebuffer`, `texSubImage2D`, `bufferSubData`, `readPixels`…) pour compter les appels et les octets, puis comparer deux instantanés autour de 30 images :
```js
const C = (window.__GLC = { n: {}, bytes: { buf: 0, tex: 0 } });
const P = WebGL2RenderingContext.prototype;
const wrap = (name, fn) => { const o = P[name]; P[name] = function (...a) { C.n[name] = (C.n[name]||0)+1; if (fn) fn(a); return o.apply(this, a); }; };
```
Pour avancer le jeu image par image sans attendre le navigateur : `G.update(1/60); G.render();` dans `page.evaluate` (après `G.race.state = 'green'`). Niveau de qualité : `G.profile.opt.quality = n; G.applyOptions();`.
Pièges : `renderer.info.render.calls` vaut 1 aux niveaux 5-6 (dernière passe = post-traitement) ; chronométrer `compileShader`/`linkProgram` ne sert à rien (compilation différée). Les programmes se lisent dans `renderer.info.programs` (`gl.getProgramInfoLog`, `gl.getAttachedShaders`).

### Profil CPU par le protocole Chrome (CDP) (utilisé ici)
```js
const c = await page.context().newCDPSession(page);
await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 }); await c.send('Profiler.start');
/* … 240 images update+render dans page.evaluate … */
const { profile } = await c.send('Profiler.stop');
```
Agréger `profile.timeDeltas` par `callFrame` ; **exclure `(program)` et `(idle)`** du total, sinon tout est à 99 % « (program) ». `Perfetto` (voir plus bas) lirait le même type de trace.

### Banc d'essai du dépôt (dans le dépôt)
Dossier `tools/harness/` (voir son README) : `real-bench.js` (fidélité aux fiches de réalité), `ai-bench.js` (IA vs ligne de course), `determinism.js` (même graine = même course), `races.js` (non-régression), `shots.js` (captures + `renderer.info` par circuit et niveau), `inventory.js`, `ui.js`, `story.js`. Exemples exécutés ici :
```bash
node tools/harness/real-bench.js --modes=2 --md=real.md
node tools/harness/determinism.js --jobs=stock:short,gt:col --laps=2
node tools/harness/ai-bench.js            # ~4 min
```
Rendu SwiftShader : les images par seconde ne disent rien d'un vrai appareil.

### Playwright + Chromium (déjà installés, utilisé ici)
Lancer avec `['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']`. Pour une capture que quelqu'un regardera : `deviceScaleFactor: 2`.

## 2. Recherchés seulement (non installés, non testés)

### Mesure du rendu et du GPU
- **stats-gl** (RenaudRohlinger/stats-gl) : FPS/CPU/GPU pour WebGL/WebGPU ; temps GPU via `EXT_disjoint_timer_query_webgl2` (absente dans SwiftShader ; sous flag sur Safari ; précision relative). Comblerait l'absence de mesure GPU du jeu.
- **Three.js DevTools** (extension Chrome, v1.15 d'avril 2026 selon la fiche) : inspecte scène, matériaux, textures, renderer. Les anciens forks (`mayacoda/three-devtools`) s'enregistrent via `__THREE_DEVTOOLS__`.
- **Spector.js** (BabylonJS/Spector.js) : capture d'une image WebGL appel par appel ; limite de l'extension : 10 000 appels. L'instrumentation maison ci-dessus en donne l'essentiel sans extension.
- **Chrome DevTools MCP** (ChromeDevTools/chrome-devtools-mcp) : traces de performance pilotées par Claude ; **serveur MCP à ajouter à la configuration de la session**.
- **Perfetto** (ui.perfetto.dev) : ouvre les traces JSON de Chrome et les interroge en SQL.
- RenderDoc : plateformes listées Vulkan/D3D/OpenGL/GLES, pas WebGL en navigateur : non retenu.

### Rendu 3D
- **pmndrs/postprocessing** : SMAA, SSAO, bloom, profondeur de champ, LUT, tone mapping ; point de comparaison pour la classe maison `Post`.
- **three-gpu-pathtracer** (gkjohnson) : rendu de référence par path tracing, pour juger le look temps réel.
- **three-mesh-bvh** (gkjohnson) : raycast accéléré sur maillage ; peu utile tant que `Track` reste analytique.
- **three.quarks** : particules avec éditeur (dépôt de l'éditeur archivé).

### Textures, assets et sites web (à utiliser à la fabrication, pas au runtime : CSP stricte et PWA hors ligne)
- **Poly Haven API** (api.polyhaven.com, OpenAPI sur `/api-docs/swagger.json`) : HDRI, textures, modèles CC0 ; outils de téléchargement `agmmnn/polydown`, `ktkk/polyhaven-hdri-downloader`.
- **ambientCG API v3** (docs.ambientcg.com/api/v3) : `assets` avec `include=downloads`, clé en bearer ; licence CC0 **non confirmée** par mes résultats.
- **Material Maker** (RodZill4/material-maker, MIT) : matériaux procéduraux par graphes, export de shaders.
- **Blender MCP** (ahujasid/blender-mcp) : Blender piloté par Claude, avec Poly Haven et Sketchfab ; exécute du Python arbitraire dans Blender.
- **glTF-Transform**, **gltfpack/meshoptimizer** : compression de maillages, textures KTX2/Basis ; utile seulement si des modèles sont un jour importés.
- Sons : Freesound API (OAuth2 pour télécharger ; licence **fichier par fichier**), OpenGameArt, Kenney (CC0).

### Physique et données réelles pour valider
- **TUMFTM/racetrack-database**, **global_racetrajectory_optimization**, **trajectory_planning_helpers**, **laptime-simulation** : lignes centrales, largeurs et trajectoires à courbure minimale de circuits réels ; à comparer à `Line` (`js/10b-ligne.js`) et aux tracés. Le dépôt GitHub autorisé à une session est limité à ce projet : il faut `add_repo` pour les lire.
- **FastF1** (Python), **OpenF1** (API REST gratuite, non officielle) : temps au tour, télémétrie, pneus, météo ; pour confronter `carPerf` et les fiches `REAL`.
- **OpenStreetMap Overpass** : géométrie réelle (`highway=raceway`) ; ce tag désigne parfois seulement le paddock.
- **VDrift** (GPLv3), **Stunt Rally**, **Speed Dreams**, **TORCS** : références pour les ordres de grandeur ; ne pas copier le code (GPL).
- Rapier, cannon-es : contrôleurs de véhicule ; non recommandés (`stepCar` est calibré par `real-bench.js`).

### Tests, réglage et shaders
- **lil-gui** / **Tweakpane** : panneau de réglage de `CFG` à chaud (à charger en mode debug seulement).
- **glslang validator** + **glslint** : validation GLSL hors navigateur ; en navigateur, les journaux de programme de `renderer.info.programs` ont déjà été lus (aucune erreur sur 79 programmes).
- **glslx** : vérification de types et minification GLSL.

### Génériques
- **Serena** (oraios/serena), **Repomix** (yamadashy/repomix), **code-maat** (adamtornhill), **Mermaid CLI** (mermaid-js/mermaid-cli), **Basic Memory** (basicmachines-co/basic-memory, AGPL-3.0, serveur MCP de notes Markdown), **scc** (binaire Go, à installer à part), **git-of-theseus**, **git-cliff**.
- **claude-mem** : écarté (envoie des données à un service de compression par défaut). **Context7** : optionnel (requêtes vers un service hébergé). **dependency-cruiser / madge / knip** : sans objet (le projet n'a aucun `import`).

## 3. Que choisir selon la question

| Question | Outil |
|---|---|
| Où est défini / qui appelle X ? | `graphify query` / `explain` / `path`, puis lecture ciblée |
| Combien de couches sur `Game.x` ? | ast-grep (`G.$M = function…`) |
| Quelles fonctions sont trop complexes ? | lizard |
| Y a-t-il du code copié ? | jscpd (seuils bas) |
| Que coûte une image en appels GL ? | instrumentation WebGL maison |
| Où passe le temps CPU ? | profil CDP (en excluant `(program)`) |
| Le jeu colle-t-il aux fiches réelles ? | `tools/harness/real-bench.js` |
| L'IA suit-elle la ligne de course ? | `tools/harness/ai-bench.js` |
| Deux courses de même graine sont-elles identiques ? | `tools/harness/determinism.js` |
| Un changement a-t-il cassé le rendu ? | `tools/harness/shots.js` + comparaison d'images (état figé) |

## 4. Règles de prudence pour les sessions suivantes

- Vérifier un chiffre avant de le citer : `ANALYSE_OUTILLEE.md` signale déjà un écart non expliqué (appels de dessin à Hyper Max).
- Les mesures de ce dépôt sont faites sans vrai GPU : ne jamais en déduire un nombre d'images par seconde sur appareil.
- Ne pas installer d'outil dans le dépôt ; ne pas envoyer de nom de projet ou d'adresse à un service externe ; ne committer que `docs/` pour de la documentation.

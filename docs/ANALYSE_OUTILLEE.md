# OVALIA — analyse approfondie outillée

> **Document daté (bannière ajoutée le 31 décembre 2026).** Les mesures décrivent le dépôt de leur époque, pas le jeu actuel. Pour l'état actuel : encadré en tête du README et `node tools/inventaire.js`.

Complète `docs/ANALYSE_CODE.md` (qui explique ce que fait chaque partie du code) avec des **mesures** prises par des outils :
structure du code, complexité, duplication, historique git, appels WebGL, profil CPU, validation des shaders, bancs de réalité et d'IA.
Ce n'est pas un audit : les chiffres décrivent le jeu tel qu'il est. Les outils et les commandes sont dans `docs/OUTILS.md`.

**Conditions de mesure.** Chromium headless + Playwright, rendu logiciel SwiftShader (aucun vrai GPU), 1280×720, circuit « inter », 22 voitures,
course lancée avec `menu=0&fixedres=1&seed=7`. Les temps CPU sont donc représentatifs du JavaScript, **pas** du GPU ni d'un téléphone.

---

## 1. Structure du code (ast-grep)

| Mesure | Valeur |
|---|---|
| Fichiers JS / lignes | 99 / 24 469 |
| Surcharges `G.x = function(){…}` (motif « wrapper ») | **277**, sur **126** méthodes de `Game` |
| Méthodes les plus surchargées | `startRace` 27 · `update` 18 · `drawResults` 11 · `render` 7 · `updateHud` 7 · `resultsBack` 7 · `onPlayerLap` 6 · `settle` 6 · `onAgain` 6 |
| Constructions `new THREE.…` | 821 (Vector3 126, Matrix4 79, BoxGeometry 71, Mesh 64, Color 42, CylinderGeometry 40, MeshBasicMaterial 38, MeshLambertMaterial 37, InstancedMesh 26, CanvasTexture 15, ShaderMaterial 9) |
| Écouteurs d'événements (`addEventListener`) | 129 — `pointerdown` 54, `keydown` 16, `input` 10, `change` 7, `resize` 5 |
| `requestAnimationFrame` | 7 appels |
| `localStorage` | 4 lignes, **toutes dans `js/12-save.js`** (un seul point d'entrée du stockage) |
| `fetch` | 0 (aucun réseau au runtime) |
| `onBeforeCompile` | 5 fichiers : `04-world`, `04d-look`, `15l-ambiance`, `15s-pitlife`, `15zc-decor` |
| `ShaderMaterial` | 9 (dans `05h-tracks3`, `06-fx`, `06b-night`, `15l-ambiance` ×3, `15zm-rendu2`, `15zn-matieres` ×2) |
| `Math.random` | surtout `15-game.js` (12), `14-sound.js` (6), `15s-pitlife.js` (5), `15zo-karting.js` (4) |

Lecture : le jeu s'étend en **empilant des surcouches** sur `Game` plutôt qu'en modifiant ses méthodes. `startRace` traverse 27 couches ;
pour comprendre ce qui se passe au départ d'une course, il faut les lire dans l'ordre de chargement (`index.html`).

## 2. Complexité (lizard)

- 4 141 fonctions, 21 663 lignes de code (hors commentaires/blancs), complexité cyclomatique (CCN) moyenne **4,7**.
- 284 fonctions ont une CCN ≥ 15 et 78 une CCN ≥ 30 ; 37 fonctions dépassent 100 lignes.
- Plus complexes (CCN) :

| CCN | Lignes | Fichier · fonction |
|---|---|---|
| 251 | 181 | `js/10-ai.js` · `control` (le pilote IA : une seule fonction qui décide direction, gaz, frein, dépassement, drapeaux…) |
| 131 | 53 | `js/14b-audio2.js` · `update` |
| 119 | 94 | `js/07-pit.js` · `draw` |
| 102 | 59 | `js/15-game.js` · `updateHud` |
| 99 | 70 | `js/15-game.js` · `startRace` |
| 97 / 82 | 70 / 65 | `js/15z-incidents.js` · `update` / `work` |
| 79 / 77 | 122 / 168 | `js/04f-pits.js` · `buildPitArea` / `js/04-world.js` · `buildWorld` |
| 59 | 91 | `js/05-car.js` · `stepCar` (la physique) |

Les « longueurs » de 200 à 540 lignes relevées pour `Incidents`, `CE2`, `Save`, `AI`, `Career4`… sont des modules entiers (fonctions fléchées englobantes, CCN 1), pas de grosses fonctions.
La physique (`stepCar`, CCN 59) est nettement plus simple que l'IA (`control`, CCN 251) : la complexité du jeu est dans la **décision**, pas dans le calcul.

## 3. Duplication (jscpd)

Avec le réglage par défaut (≥ 50 lignes ou 100 jetons) : 0 doublon. Avec un seuil bas (≥ 6 lignes / 50 jetons) : **9 doublons, 68 lignes, 0,28 %** du code.
Les plus grands : `15x-editor.js` ↔ `15ze-editor2.js` (23 lignes), `05-car.js` ↔ `05d-livery.js` (15 lignes), `15-game.js` ↔ `15j-career3.js` (8 lignes). Le code est très peu copié-collé.

## 4. Historique git

142 commits entre le 1ᵉʳ et le 13 décembre 2026 (pic de 33 commits le 2 décembre). Fichiers JS les plus modifiés : `00b-lang-en.js` (43 modifications), `15-game.js` (38), `12-save.js` (38), `05-car.js` (24), `14-sound.js` (22), `10-ai.js` (17).
Le fichier de traduction anglaise suit chaque nouveau texte ; `15-game.js` et `12-save.js` sont les deux points où presque toute fonctionnalité vient s'accrocher.

## 5. Appels WebGL réels (instrumentation de `WebGL2RenderingContext`, équivalent minimal de Spector.js)

Moyenne sur 30 images (`update` + `render`) par niveau de qualité, SwiftShader :

| Niveau | Appels de dessin/img | `useProgram` | `bindTexture` | Passes (`bindFramebuffer`) | Envoi de texture (`texSubImage2D`, Ko) | `bufferSubData` (Ko) | Programmes | CPU img (ms) |
|---|---|---|---|---|---|---|---|---|
| 1 Ultra bas | 126 | 23 | 26 | 0 | 0 | 22 (56) | 46 | 2,6–4,4 |
| 2 Bas | 126 | 23 | 26 | 0 | 0 | 22 (56) | 46 | 2,6–3,3 |
| 3 Moyen | 127 | 25 | 43 | 0 | 32 (16) | 22 (56) | 48 | 2,8 |
| 4 Haut | 148 | 34 | 65 | 2 | 32 (16) | 20 (54) | 50 | 3,5–4,2 |
| 5 Hyper | 181 | 39 | 76 | 9 | 32 (16) | 20 (54) | 73 | 3,7 |
| 6 Hyper Max | 417 | 85 | 112 | 23 | 68 (34) | 20 (54) | 79 | 6,7 |

(Deux mesures de CPU par image pour certains niveaux : deux passages successifs ; l'écart est du bruit de mesure de quelques dixièmes de ms.)

À noter :
- Le trafic CPU→GPU par image est **minuscule** : ~54 Ko de tampons (les 22 voitures) et 0–34 Ko de textures. Il n'y a pas de goulot de transfert.
- Les niveaux 1 et 2 ont exactement les mêmes appels de dessin : leur différence est la résolution et les options, pas la géométrie.
- Hyper Max : 417 appels de dessin GL par image (181 à Hyper). `renderer.info` donnait 217 pour une seule image à ce niveau dans `ANALYSE_CODE.md` ; l'écart n'est pas expliqué (le rétroviseur, l'ombre et les passes de post-traitement n'y sont peut-être pas comptés de la même façon). À revérifier avant de citer l'un ou l'autre.
- `renderer.info.render.calls` vaut 1 aux niveaux 5 et 6, parce que la dernière passe est le quad de post-traitement : pour compter, il faut passer par `info.autoReset = false` ou instrumenter GL.
- Tas JavaScript après avoir parcouru les 6 niveaux : 139 Mo (86 Mo à l'arrivée sur le circuit, niveau 1).

## 6. Où passe le temps CPU (profil CDP, 240 images, niveau Haut)

Temps actif par image : **≈ 3,8 ms** (ce qui est hors `(program)` et `(idle)`). Répartition du temps propre :

| Part | Où |
|---|---|
| 34 % | `three.min.js` (rendu : `updateMatrixWorld`, `renderBufferDirect`, uniformes…) |
| 21,5 % | natif (dont `matchMedia` 10,6 %, `bindVertexArray` 2,4 %, GC 1,9 %, `bufferSubData` 1,1 %) |
| **18 %** | `03-track.js` : **`Track.project` 13,3 %** + `evalSeg` 3,4 % |
| 3,8 % | `15-game.js` (`updateDraft` 0,9 %…) |
| 3,0 % | `05-car.js` (`stepCar` 1,2 %, `carPerf` 1,1 %) |
| 4,3 % | IA : `10-ai.js` 2,7 % (dont `control` 2,3 %) + `15zd-modes.js` 1,6 % (`AI.control` surchargé 1,2 %) |

Deux points ressortent :

1. **`Track.project`** (`js/03-track.js:167`) cherche le segment le plus proche en parcourant **tous les segments** du circuit, sans index spatial. Seuls les circuits en 8 ou à pont utilisent l'indice `hint` pour en sauter. Il est appelé depuis `05-car.js` (lignes 173, 320, 361 et 449 : position, sondes de roues, après collision) pour chaque voiture. C'est le premier poste de calcul du code propre au jeu (hors Three.js), devant l'IA (4,3 %) et la physique (3 %).
2. **`matchMedia`** (≈ 0,4 ms par image dans cette mesure) : `Details.step(car)` (`js/15zh-details.js:163`) appelle `Gfx.touch()` **par voiture et par image**, et `Gfx.touch()` (`js/04e-gfx.js:21`) interroge `matchMedia('(pointer: coarse)')` à chaque appel quand `Input.state.touch` est faux. Le résultat ne change pas pendant la partie.

Réserves : mesure sur Chromium headless ; `matchMedia` peut coûter moins cher dans un navigateur de bureau, et le temps GPU n'est pas dans ce profil.

## 7. Capacités GPU et robustesse (instrumentation + sonde)

- Extensions disponibles ici : 30 (anisotropie ×16, rendu flottant, `WEBGL_lose_context`, compressions S3TC/ASTC/ETC). **`EXT_disjoint_timer_query_webgl2` absente** dans cet environnement ; le jeu ne l'utilise de toute façon pas (aucun `getExtension` dans le code).
- Limites lues : texture max 8192, 32 unités de texture, 4 échantillons MSAA max.
- **Anisotropie fixée à 4** sur les textures canvas (`04-world`, `04c-scenery`, `04f-pits`, `05-car`, `05d-livery`), quel que soit le niveau, alors que le matériel en offre 16.
- **Perte de contexte** : le jeu n'a pas de gestionnaire `webglcontextlost`. En la provoquant (`loseContext` puis `restoreContext`), Three.js a restauré le contexte seul, l'événement a bien été émis et `render()` a continué sans exception. Je n'ai pas vérifié visuellement que les textures générées sur GPU (`Mat.texture`) et les cibles de rendu étaient identiques après restauration.
- `Gfx.bench` provoque des avertissements Chromium « GPU stall due to ReadPixels » (lecture synchrone voulue, au démarrage).
- Shaders : sur les 6 niveaux, **79 programmes distincts** (46 au niveau 1 → 79 au niveau 6), 3,2 Mo de GLSL assemblé, **aucun avertissement ni erreur** de compilation ou d'édition de liens. 76 programmes n'ont pas de nom (matériaux Three standard modifiés par `onBeforeCompile` ou `ShaderMaterial`), 3 sont les passes PMREM.
- Le temps de compilation n'est pas mesurable ainsi : Chromium compile en différé, les appels `compileShader`/`linkProgram` rendent la main aussitôt.

## 8. Comparaison visuelle des niveaux

Captures du même circuit aux 6 niveaux (`/tmp` de session, non versionnées). Comparées à l'œil : le niveau 1 est plus flou (résolution réduite), à plat, avec des voitures sans détails ; le niveau 6 ajoute la texture de l'asphalte, des reflets sur la carrosserie, des nuages plus doux, un mur en béton texturé et des détails de voiture (antenne, appendices).
Une comparaison automatique par pixels (pixelmatch) a donné 3 à 11 % de pixels différents entre niveaux, mais elle n'est **pas fiable** : la simulation avance entre deux captures et les voitures bougent. Pour une vraie non-régression visuelle, il faut figer l'état (même image, même graine, caméra fixe) ou comparer une zone sans voitures.

## 9. Fidélité au réel (banc `tools/harness/real-bench.js`, mode Réaliste)

Pour chacune des 22 disciplines, le jeu mesure sa voiture et la compare à la fiche `REAL` de `js/05m-reel.js` (qui annonce elle-même des « ordres de grandeur arrondis »).

| Grandeur | Écart type observé |
|---|---|
| Vitesse de pointe | −0 % partout |
| Temps de 0 à v | **+4 %** partout (le jeu est un peu plus lent que la fiche) |
| Distance d'arrêt | **+3 %** partout |
| Adhérence latérale | −1 à −3 % |
| Masse | 0 % |
| Dimensions | écart > 10 % pour 3 disciplines (voir ci-dessous) |

Résultat : **0 discipline avec un écart de performance > 10 %.** Dimensions hors ±10 % : `retro` (longueur 4,80 m contre 5,4 m), `derby` (4,80 contre 5,5 m), `mower` (largeur 1,45 contre 1,25 m). Plus petits écarts : `indy` 4,80 contre 5,2 m, `drift` 4,80 contre 4,5 m, `monster` 5,10×3,40 contre 5,2×3,7.
Le biais systématique (+4 % / +3 %) est cohérent d'une discipline à l'autre : il ressemble à une marge de calibration volontaire plutôt qu'à des erreurs indépendantes. La fiche n'a pas été confrontée à des données externes (FastF1, OpenF1, TUMFTM) dans cette analyse.

## 10. Comportement de l'IA (banc `tools/harness/ai-bench.js`, graine 777, mode 0)

Tour lancé, pilote seul, écart au tour optimal calculé sur la ligne de course (`Line.lapTime`) :

| Course | Écart (niv. 25 → 100) |
|---|---|
| `gt:road` | 16,5 % → 7,2 % |
| `kart:kart2` | 15,9 % → 13,4 % |
| `stock:inter` | ~7 % |
| `stock:roval` | 8 % → 12 % |
| `gp:riviera` | 31 % → 22 % (avec 1 à 2 s hors piste par tour) |

Courses de 150 s (20 voitures) : en moyenne 13,6 contacts (1,4 forts), 13,6 chocs contre un mur, 140 dépassements, corrélation talent/classement 0,65 (de 0,26 sur `stock:roval` à 0,94 sur `gt:road`). `kart:kart2` : 17 chocs contre un mur ; `gp:riviera` : 32 contacts, 36 murs, 28 s hors piste. 0 erreur de page.
Le circuit `gp:riviera` est celui où l'IA s'écarte le plus de la ligne théorique : c'est le meilleur candidat pour observer `speedLimit` et `Line`.

## 11. Reproductibilité

`tools/harness/determinism.js` : 6 courses à graine fixe jouées deux fois (`stock:short`, `gt:col`, `kart:kart2`, `derby:derbyarena`, `gp:riviera`, `stock:inter`) : **toutes identiques** (arrivée, meilleurs tours, positions toutes les 10 s).
Le contrôle « même graine, deux fois » inclus dans `ai-bench.js` (60 s) a en revanche donné **différentes** pour `gp:riviera` (4 identiques sur 5). Les deux bancs n'utilisent pas la même mise en route ; la cause n'a pas été cherchée.

---

## Corrections à `docs/ANALYSE_CODE.md`

- « Aucune gestion de la perte de contexte » : exact pour le code du jeu, mais Three.js restaure le contexte tout seul (section 7 ci-dessus).
- Hyper Max : 217 appels (une image, `renderer.info`) contre 417 appels GL (moyenne `update`+`render`) : à ne pas citer sans réserve.

## Ce que cette analyse n'a pas fait

- Aucune mesure sur un vrai GPU ni un téléphone (tout est SwiftShader).
- Pas de capture d'une image avec Spector.js, pas de `stats-gl`, pas d'extension Three.js DevTools : ces outils demandent un navigateur avec interface ou une extension (voir `docs/OUTILS.md`).
- Aucune donnée externe (FastF1, OpenF1, TUMFTM, OpenStreetMap) : le dépôt GitHub accessible à cette session est limité au projet, et les API de données n'ont pas été jointes.
- Pas de trace Perfetto ni de comparaison avec le path tracer.

# Banc d'essai (lot 0 du plan 2027)

Outils de vérification du jeu dans un vrai navigateur sans affichage (Chromium + Playwright, rendu logiciel SwiftShader, WebGL 2).
Rien à installer de plus dans l'environnement de développement : `require('playwright')` fonctionne depuis n'importe quel dossier.
Les outils servent le dossier du jeu sur `127.0.0.1` (port libre) avec `serve.js`, bloquent le service worker, injectent une
sauvegarde au besoin, et relèvent toutes les erreurs JavaScript de la page.

| Outil | Ce qu'il fait | Exemple |
|---|---|---|
| `lib.js` | briques communes : `server()`, `browser()`, `open(br, query, {storage, w, h, touch, lang})`, `sim(page, s, {auto})` (simulation à pas fixe, ≈ 18 × plus vite que le temps réel, pilote automatique), `shot()` | — |
| `shots.js` | captures par circuit et par niveau graphique, avec triangles, appels de dessin, géométries et textures (`renderer.info`) dans `stats.json` | `node tools/harness/shots.js --out=/tmp/c --tracks=short:stock,kart1:kart --levels=1,4,6 --sec=8` |
| `races.js` | banc de non-régression : une course complète par discipline × circuit, en pilote automatique ; arrivée, place, meilleur tour, abandons, erreurs ; code de sortie 1 s'il y a une erreur | `node tools/harness/races.js --max=80 --laps=2 --out=/tmp/r.json` |
| `ui.js` | méthode de l'audit 7 : clique chaque bouton visible de l'accueil puis de l'écran obtenu (profondeur 2, page rechargée avant chaque chemin) ; erreurs et boutons sans nom accessible | `node tools/harness/ui.js --depth=2 --lang=en` |
| `inventory.js` | inventaire : circuits (longueur, largeur, décor, revêtement), disciplines, catégories | `node tools/harness/inventory.js > inv.json` |
| `serve.js` | petit serveur statique (utilisé par les autres) | `node tools/harness/serve.js` |

Paramètres d'URL utiles (voir le README du jeu) : `menu=0` (course directe), `fixedres=1`, `seed=…`, `track=…`.

Pilote automatique dans la page : `AI.make(G.player, G.rng, 0, false); G.player.ctrl = G.playerCtrl = (c, d) => AI.control(c, d, G)`.
Une course précise : `G.raceDiscId = 'kart'; G.trackOverride = 'kart1'; G.startRace(seed)`.

Limites : le rendu est logiciel, les images par seconde mesurées ici ne disent rien d'un vrai téléphone ; la course contre 20 à 30
voitures n'est pas strictement reproductible (une partie de la simulation tire encore `Math.random`, corrigé au lot 2).

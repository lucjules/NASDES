# Banc d'essai (lot 0 du plan 2027)

Outils de vérification du jeu dans un vrai navigateur sans affichage (Chromium + Playwright, rendu logiciel SwiftShader, WebGL 2).
Rien à installer de plus dans l'environnement de développement : `require('playwright')` fonctionne depuis n'importe quel dossier.
Les outils servent le dossier du jeu sur `127.0.0.1` (port libre) avec `serve.js`, bloquent le service worker, injectent une
sauvegarde au besoin, et relèvent toutes les erreurs JavaScript de la page.

| Outil | Ce qu'il fait | Exemple |
|---|---|---|
| `lib.js` | briques communes : `server()`, `browser()`, `open(br, query, {storage, w, h, touch, lang})`, `sim(page, s, {auto})` (simulation à pas fixe, ≈ 18 × plus vite que le temps réel, pilote automatique), `shot()` | — |
| `shots.js` | captures par circuit et par niveau graphique, avec triangles, appels de dessin, géométries et textures (`renderer.info`) dans `stats.json` | `node tools/harness/shots.js --out=/tmp/c --tracks=short:stock,kart1:kart --levels=1,4,6 --sec=8` |
| `races.js` | banc de non-régression : une course complète par discipline × circuit, en pilote automatique ; arrivée, place, meilleur tour, abandons, erreurs ; code de sortie 1 s'il y a une erreur ; `--phys=0/1/2` (Arcade, Simulation, Réaliste) | `node tools/harness/races.js --max=80 --laps=2 --phys=2 --out=/tmp/r.json` |
| `real-bench.js` | banc de réalité (lot 2) : pour chaque discipline et chaque mode, la voiture du jeu mesurée en course (pointe, 0 à v, arrêt, adhérence, masse, taille) comparée à sa fiche `REAL` ; tableau Markdown | `node tools/harness/real-bench.js --modes=0,2 --md=/tmp/real.md` |
| `determinism.js` | « même graine = même course » (lot 2) : chaque course jouée deux fois, comparaison de l'arrivée, des meilleurs tours et des positions toutes les 10 s ; `--fresh=1` : chaque course dans une page neuve | `node tools/harness/determinism.js --fresh=1 --laps=2` |
| `story.js` | banc de l'histoire (lot 6) : textes (anglais de chaque phrase, longueur, aucun accord de genre pour le pilote, aucun nom réel), acte 1 joué de bout en bout par un pilote simulé (3 difficultés × 3 niveaux, manches simulées par `Game.histSimRound`), rechargement de la partie dans une page neuve après chaque manche, lecteur de scènes sur 6 formats d'écran ; depuis le lot 10 : les quatre réponses aux invitations, « Je réfléchis », le point de reprise, la tendance qui ne bloque jamais, la question directe, les deux séances et une soirée de terre en vraies courses (`--runs=1` : une partie par voie, `--skip=pilot,reload,…` : sauter des parties) ; code de sortie 1 au premier échec | `node tools/harness/story.js --out=/tmp/story` |
| `ai-bench.js` | banc de l'IA (lot 7) : (1) seule en piste, tour de l'IA à chaque niveau comparé au tour théorique de la ligne de course ; (2) courses de 150 s sur plusieurs graines : contacts, murs, hors-piste, dépassements, trains, lien talent/place (ρ), erreurs ; (3) même graine deux fois | `node tools/harness/ai-bench.js --phys=2 --seeds=11,22,33,44 --skip=solo,det` |
| `ui.js` | méthode de l'audit 7 : clique chaque bouton visible de l'accueil puis de l'écran obtenu (profondeur 2, page rechargée avant chaque chemin) ; erreurs et boutons sans nom accessible ; un chemin qui ferme la page est noté et le parcours continue | `node tools/harness/ui.js --depth=2 --lang=en` |
| `inventory.js` | inventaire : circuits (longueur, largeur, décor, revêtement), disciplines, catégories | `node tools/harness/inventory.js > inv.json` |
| `project-check.js` | refonte R0 : `Track.project` (élaguée) comparée à `Track.projectRef` (l'ancienne boucle) sur tous les circuits, points au hasard et jonctions, au bit près ; temps moyen de chacune | `node tools/harness/project-check.js --n=3000` |
| `save-fixtures.js` / `save-migration.js` | refonte R0 : fabrique 5 sauvegardes v3 réelles (réglages, carrière jouée, patron, histoire, manager) ; vérifie la migration v4 (rien de perdu, copie `.v3` gardée, réimport identique) ; `--mkref` avec `OVALIA_ROOT` = ancienne copie écrit les références | `node tools/harness/save-migration.js` |
| `standings.js` | refonte R1 : tour de classement à 30 voitures (1080p, 720p, téléphone en anglais), chevauchements et textes rognés, Tab / G, fenêtre relative dans l'ordre de la piste, coût par image, sélection des rangées (52 000 cas) ; une capture par préréglage | `node tools/harness/standings.js --out=/tmp/r1` |
| `mfd.js` | refonte R2 : écran multifonction au clavier et à la manette simulée (chaque ligne de chaque page, L3 bref / maintenu, croix capturée), effets dans la physique (mode moteur, mélange, hybride), aileron mobile seulement en zone après détection, plans de l'ingénieur, Formule électrique, anglais ; captures | `node tools/harness/mfd.js --out=/tmp/r2` |
| `radio.js` | refonte R3 : 10 courses (5 en français, 5 en anglais) avec une voix simulée au rythme du jeu ; aucune voix ni aucun message par-dessus un autre, aucune fausse annonce (situation recalculée par le banc à chaque message : côtés en 3D, écarts d'après les temps de passage réels, voiture arrêtée, drapeau bleu, fenêtre d'arrêt…), niveaux de bavardage, scénarios forcés (voiture arrêtée, joueur lent, plan d'arrêt, averse) ; journal de chaque course | `node tools/harness/radio.js --out=/tmp/r3` |
| `serve.js` | petit serveur statique (utilisé par les autres) ; `OVALIA_ROOT=dossier` sert une autre copie du jeu (pour mesurer « avant » sur un `git worktree`) | `node tools/harness/serve.js` |

Paramètres d'URL utiles (voir le README du jeu) : `menu=0` (course directe), `fixedres=1`, `seed=…`, `track=…`.

Pilote automatique dans la page : `AI.make(G.player, G.rng, 0, false); G.player.ctrl = G.playerCtrl = (c, d) => AI.control(c, d, G)`.
Une course précise : `G.raceDiscId = 'kart'; G.trackOverride = 'kart1'; G.startRace(seed)`.

Limites : le rendu est logiciel, les images par seconde mesurées ici ne disent rien d'un vrai téléphone ; depuis le lot 2, une course
jouée à pas fixe avec la même graine est reproductible (`determinism.js`) ; en jeu réel, la durée des images varie.

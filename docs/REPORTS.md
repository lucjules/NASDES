# Reports de bug et de pénalité injuste — schéma de relecture (pour Muse / Claude)

Panneau en jeu, pendant une course seulement : touche **F9** par défaut (remappable dans
Réglages → Commandes), **menu pause → SIGNALER UN BUG** (le chemin manette : aucun bouton
par défaut, L3 ouvre déjà le menu rapide ; un bouton se remappe dans le calibrage),
bouton **⚑** tactile en course. Dans les menus, la photo, le replay ou le flashback,
F9 dit où signaler au lieu d'ouvrir un panneau sur un instant qui n'existe pas. Le rapport est pensé pour être relu
par une IA : résumé humain court + dump machine exhaustif. Ce document décrit le format.

## Où vivent les reports

- **Sur l'appareil** : `localStorage`, clé `ovalia.bugreports.v1`, 12 rapports max, purge des plus
  vieux (envoyés d'abord). Liste consultable dans le panneau, suppression et export par rapport.
- **Sur Supabase** (si le joueur connecté clique « Enregistrer et envoyer » et coche la case vie
  privée) : table `ovalia_bug_reports` + bucket Storage **privé** `ovalia-reports` pour la capture.
  SQL à appliquer par le propriétaire : `docs/supabase/ovalia-7-reports.sql`. Sans ce SQL, l'envoi
  échoue en le disant dans le panneau et le rapport reste local, renvoyable plus tard.
- **Export** : JSON complet + JPEG, ou partage système (Web Share) quand il existe.
- Invité sans compte : local seulement (anti-abus). Aucun envoi automatique, jamais.

## Format d'un rapport (JSON, `schemaVersion: 1`)

| Champ | Contenu |
|---|---|
| `schemaVersion` | Version du schéma (1). |
| `id` | Identifiant local (base 36). |
| `at` | Horodatage ISO de création. |
| `cat` | `bug` · `penalty` · `other`. |
| `sev` | `low` · `mid` · `high`. |
| `desc` | Description libre du joueur (obligatoire pour retirer une pénalité, 2000 car. max). |
| `ctx` | Contexte machine complet, voir ci-dessous. |
| `penalty` | `null`, ou le retrait effectué : `label`, `why`, `k`, `s`, `player`, `before`, `after`, `restored` (`full`/`partial`). |
| `img` | Capture JPEG en data URL (export local seulement ; sur Supabase elle va dans Storage, pas dans la table). |
| `imgW`, `imgH`, `imgBytes` | Dimensions et taille de la capture (max 1280×720, ~550 Ko). |
| `sendState` | `local` · `sending` · `sent` · `row-only` (ligne envoyée, capture non) · `failed`. |
| `server` | `{ id, path, image }` après envoi Supabase, sinon `null`. |

## `ctx` : le contexte de l'instant gelé

Résumé interprété d'abord, dump brut ensuite. Unités : distances en mètres, temps en secondes,
angles en radians, températures en °C, carburant en litres, `tire` 0–1, pourcentages 0–100.

- **Session** : `at`, `mode` (`quick`/`career`/`split2..4`/`online`), `special`, `discipline`,
  `disciplineName`, `track`, `trackName`, `raceState`, `flag`, `seed`, `version`, `schemaVersion`.
- **Joueur concerné** : `player` (1–4), `carNum`, `carName`, `rank`, `field`, `lap`, `laps`,
  `raceTime`, `greenTime`, `speedKmh`, `lastLap`, `bestLap`, `finishTime`, `finished`, `out`.
- **Voiture** : `tyre` (gomme), `tyreWearPct`, `tyreTemp`, `fuelL`, `batteryPct`, `hybridPct`,
  `damagePct`, `setup` (réglages), `options`, `aides`.
- **Pénalités** : `penActive` (`pen`, `penS`, `penF`, `penTot`, `penAdded`, `tailEnd`, `demote`),
  `penLog` (historique du joueur : `why`, `k`, `s`, `lap`, `removed`, `served`).
  Codes `k` : secondes purgées à l'arrêt (`s`), secondes ajoutées au temps (`f`),
  passage par les stands (`dt`), stop-and-go (`sg`), queue de file (`tail`), queue de tour (`demote`).
  Codes `why` : voir `Rules.WHY` dans `js/15c-rules.js` (speed, pitline, apron, yellow, contact,
  line, squeeze, brake, rejoin, loss, gain, wrong, late, twoComp, mstop, joker, relayMiss, feAtk,
  blue, jump, start, limits, vsc…).
- **Entrées et erreurs** : `inputs` (dernières touches/touchés), `errors` (journal d'erreurs local),
  `consoleLog` (derniers `console.error/warn` capturés), `screen`.
- **`snapshot`** (instant T exhaustif) :
  - `units` : rappel des unités.
  - `classification` : classement complet (rang, numéro, nom, tour, distance, écart au leader en
    mètres, temps, état, pénalités, dégâts, usure).
  - `subjectCarRaw` : **tous** les champs scalaires de la voiture concernée + sous-objets plats
    `pj` (projection piste : `s`, `lat`, `th`…), `dz` (dégâts par zone), `S` (réglages), `P`
    (performances), `pen`, `ai`. Valeurs brutes du moteur, arrondies à 3 décimales.
  - `allCarsRaw` : même dump pour toutes les voitures du plateau (`pj`, `dz`, `pen`).
  - `raceRaw`, `gameRaw` (+ `plan`, `stats`, `perf`), `optionsRaw`, `weatherRaw` (+ `plan`),
    `trackRaw` (définition du circuit + longueur), `disciplineRaw`.
  - `camera`, `inputState`, `device` (UA, écran, DPR, fps, mémoire JS si exposée, compte ou non),
    `determinism` (graine + note de reproduction).
- **`timeline`** : anneau des ~24 dernières secondes à 4 Hz pour le joueur 1 (temps, rang, tour,
  distance, `s`/`lat`, `x`/`z`, cap, vitesse, pédales, volant, rapport, régime, usure, carburant,
  batterie, dégâts, pénalités, drapeau, fps). Échantillonné toutes les 250 ms hors panneau, coût
  négligeable.
- **`events`** : `penLogAll` (toutes les pénalités de la course), `stewards` (décisions des
  commissaires : `t`, `a`, `b`, `why`, `d`, `vn`, `res`, `s`, `k`, `lap`, `cons`), `inquiries`
  (enquêtes en cours), `moments` (temps forts récents).

Plafond d'envoi : si `ctx` dépasse ~200 Ko, l'envoi retire `allCarsRaw` puis raccourcit la
timeline et pose `truncatedForSend: true` ; l'export local garde toujours le dump complet.
La table refuse au-delà de 256 Ko (`pg_column_size`).

## Capture

Canvas 3D redessiné dans la même image puis lu (pas de `preserveDrawingBuffer` permanent),
HUD essentiel dessiné par-dessus (joueur, position, tour, vitesse, usure, dégâts, pénalité active),
minimap en bas à droite quand elle est affichée. JPEG qualité ~0,74, réduite si besoin pour tenir
~550 Ko. Elle peut montrer le pseudo et la discussion : avertissement + case à cocher avant envoi.

## Pénalité injuste et anti-abus

Retrait immédiat depuis le panneau, explication obligatoire (bloquant si vide), report lié créé en
même temps. Jamais silencieux : bannière « REPORT PÉNALITÉ », ligne `why:'report', k:'removed'`
dans le journal des pénalités, course marquée (`Game._repPen`), temps non classé (le record
contre-la-montre ne part pas), en ligne seul l'hôte retire et le salon est informé quand le texte
libre y est permis (salon privé). Restauration complète quand c'est possible, y compris le temps déjà perdu : passage/stop-and-go déjà purgé
(même purgé, le bouton de retrait reste proposé) = crédit du temps perdu dans la voie des stands
(`Rules.laneLoss`, +10 s d'arrêt pour un stop-and-go), secondes déjà purgées à un arrêt = crédit du même
montant, queue de file déjà relancée = crédit estimé d'après les places perdues (0,7 s par place, plafond
15 s). Le crédit s'applique au temps d'arrivée (tout de suite si le joueur est arrivé, sinon à l'arrivée) et
le classement est recalculé ; la queue de tour se retire et se reclasse même après l'arrivée. Si la course de
carrière est déjà réglée mais la saison non terminée, les points de tous les arrivés dont la place bouge, la
prime de place, la prime rival et les primes d'équipe du patron sont recalculés en delta. Restauration
partielle seulement quand c'est impossible : saison déjà terminée, objectif sponsor déjà jugé à l'ancienne
place, ou sanction déjà convertie en une autre (c'est alors celle-là qu'il faut retirer). Le panneau dit
le crédit rendu (`credit` dans le report, `restored: 'full'|'partial'`).

La marque de carrière est écrite dans la sauvegarde de carrière (`career.repPen` : compteur de retraits et
dernier retrait — saison, manche, catégorie, circuit, motif, sanction, crédit, restauration), bornée par le
sanitiseur (`js/12-save.js`, migration idempotente : absente des anciennes sauvegardes, elle vaut zéro) et
affichée dans « Mon argent ». En salon public, pas de message libre aux autres joueurs (règle du salon) : la
trace reste le journal et le report envoyé.

## Comment reproduire un bug depuis un rapport (agent)

1. Lire `desc`, `cat`, `ctx.discipline`, `ctx.track`, `ctx.mode`, `ctx.seed`.
2. Regarder la capture, puis `ctx.snapshot.classification` et `subjectCarRaw.pj` (où sur la piste).
3. Suivre `ctx.timeline` jusqu'à l'instant T ; croiser avec `ctx.events` (pénalités, commissaires).
4. Relancer la même course avec la graine (`?seed=` en course rapide) et les mêmes réglages
   (`ctx.setup`, `ctx.options`, `ctx.aides`) ; la simulation est déterministe à entrées égales.
5. `ctx.consoleLog` et `ctx.errors` donnent les erreurs JS récentes avec fichier et ligne.

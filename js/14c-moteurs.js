'use strict';
/* =====================================================================
   8d. MOTEURS, PNEUS ET AIR (audit 8, lot H)
   Chaque catégorie a son vrai moteur : l'ordre d'allumage donne le timbre (un V8 à vilebrequin croisé gargouille, un V8 à plat hurle, un
   V12 chante…). Refonte du lot 3 (docs/SON.md) : le son n'est plus une onde répétée à l'identique par un oscillateur, mais une boucle
   d'une centaine de cycles où chaque explosion diffère un peu de la précédente (force, instant, souffle), passée dans l'échappement de la
   voiture (une réponse impulsionnelle : longueur du tube, résonances, sol). Les pneus sont eux aussi des boucles de gomme, avant et arrière
   séparés.
   Toujours 100 % procédural, aucun fichier. Les constructeurs prennent (ctx, dest) : ils marchent aussi sur un OfflineAudioContext
   (banc : tools/audit/son.js). C'est Sound (14-sound.js) qui les pilote à chaque image.
   ===================================================================== */

/* ---------- ordres d'allumage : [angle de vilebrequin, rangée de cylindres] sur un cycle (deux tours en 4 temps, un seul en 2 temps) ---------- */
const FIRE = {
  cross8: [0, 1, 1, 0, 1, 0, 0, 1].map((b, i) => [i * 90, b]),          // V8 américain : jamais une rangée sur deux, d'où le gargouillis
  v10: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1].map((b, i) => [i * 72, b]),
  flat8: [0, 1, 0, 1, 0, 1, 0, 1].map((b, i) => [i * 90, b]),          // V8 à vilebrequin plat : deux quatre-cylindres qui se répondent
  v6: [0, 1, 0, 1, 0, 1].map((b, i) => [i * 120, b]),
  odd6: [[0, 0], [90, 1], [240, 0], [330, 1], [480, 0], [570, 1]],          // V6 à 90° : allumage boiteux (90° puis 150°)
  v4: [[0, 0], [90, 1], [360, 0], [450, 1]],          // V4 à 90° : deux coups rapprochés, puis un silence
  i5: [0, 1, 2, 3, 4].map((i) => [i * 144, 0]),
  i6: [0, 1, 2, 3, 4, 5].map((i) => [i * 120, 0]),
  i4: [0, 1, 2, 3].map((i) => [i * 180, 0]),
  v12: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => [i * 60, i & 1]),
  twin: [[0, 0], [270, 1]],          // bicylindre en V : poum-poum… poum-poum
  one: [[0, 0]]                      // un seul cylindre
};
/* ---------- un moteur par silhouette ----------
   fire : allumage · two : 2 temps · lo / hi : ralenti et zone rouge (tr/min) · bank : force de la deuxième rangée (1 = moteur bien équilibré) ·
   rough : écart entre cylindres · rise : front de l'explosion à pleine charge (degrés : plus court = plus claquant) · fall : fin de l'explosion ·
   tube : longueur de l'échappement (m) · grain : souffle dans chaque explosion · res : résonances de l'échappement [Hz, dB, Q] · drv : saturation · lp : coupure [pied levé, à fond] Hz · air : souffle [volume, Hz] ·
   turbo : [volume, Hz à pleine pression, souffle de décharge] · wh : sifflements mécaniques [multiple du régime, volume, forme] ·
   pop : détonations au lever de pied (0 à 1) · cut : coupure au passage de rapport (s) · g : volume (accordé au banc : tous à ± 2 dB) */
const MOTEURS = {
  stock: { nom: 'V8', fire: 'cross8', lo: 1100, hi: 8900, bank: 0.58, rough: 0.1, rise: 7, fall: 46, tube: 2.2, grain: 0.24, res: [[112, 10, 1.6], [430, 6, 1.4], [2100, 3, 1.2]], drv: 2.4, lp: [1100, 5200], air: [0.16, 900], pop: 0.55, cut: 0.09, g: 1.08 },
  truck: { nom: 'V8', fire: 'cross8', lo: 950, hi: 7600, bank: 0.5, rough: 0.12, rise: 10, fall: 60, tube: 3.2, grain: 0.28, res: [[84, 8, 1.8], [330, 6, 1.6], [1350, 3, 1.2]], drv: 2.2, lp: [800, 3600], air: [0.2, 560], pop: 0.4, cut: 0.12, wh: [[17, 0.01, 'triangle']], g: 1.31 },
  late: { nom: 'V8', fire: 'cross8', lo: 1100, hi: 7800, bank: 0.72, rough: 0.1, rise: 6, fall: 38, tube: 1.7, grain: 0.32, res: [[150, 5, 1.6], [820, 8, 2], [2900, 3, 1.2]], drv: 2.6, lp: [1200, 5400], air: [0.12, 1400], pop: 0.45, cut: 0.1, g: 0.91 },
  mod: { nom: 'V8', fire: 'cross8', lo: 1000, hi: 7300, bank: 0.42, rough: 0.2, rise: 4, fall: 34, tube: 1.1, grain: 0.42, res: [[205, 8, 2], [1180, 7, 1.8], [3300, 6, 1.4]], drv: 3.2, lp: [1500, 7000], air: [0.3, 1900], pop: 0.6, cut: 0.1, g: 1.02 },
  vintage: { nom: 'V8', fire: 'cross8', lo: 750, hi: 6400, bank: 0.34, rough: 0.16, rise: 13, fall: 74, tube: 3.8, grain: 0.2, res: [[72, 8, 1.6], [248, 7, 1.8], [900, 4, 1.4]], drv: 1.8, lp: [650, 2900], air: [0.14, 420], pop: 0.5, cut: 0.2, g: 2.22 },
  sprint: { nom: 'V8', fire: 'cross8', lo: 1500, hi: 9000, bank: 0.86, rough: 0.14, rise: 3, fall: 24, tube: 0.75, grain: 0.42, res: [[310, 6, 1.6], [1700, 9, 2], [4300, 7, 1.4]], drv: 3.6, lp: [2200, 9000], air: [0.34, 3000], pop: 0.7, cut: 0.05, g: 0.76 },
  smod: { nom: 'V8', fire: 'cross8', lo: 900, hi: 7000, bank: 0.3, rough: 0.12, rise: 5, fall: 58, tube: 1.4, grain: 0.42, res: [[98, 7, 1.8], [980, 10, 2.2], [2900, 7, 1.6]], drv: 3.4, lp: [1300, 6000], air: [0.24, 2400], pop: 0.7, cut: 0.08, g: 1.00 },
  derby: { nom: 'V8', fire: 'cross8', lo: 620, hi: 5200, bank: 0.5, rough: 0.45, rise: 9, fall: 66, tube: 2.6, grain: 0.6, res: [[100, 6, 2.4], [430, 9, 3], [1500, 7, 3]], drv: 3.4, lp: [1000, 3800], air: [0.5, 760], pop: 0.75, cut: 0.25, miss: 0.05, g: 1.12 },
  monster: { nom: 'V8', fire: 'cross8', lo: 850, hi: 7400, bank: 0.66, rough: 0.14, rise: 5, fall: 84, tube: 1.3, grain: 0.45, res: [[64, 11, 1.6], [330, 9, 1.6], [1700, 2, 1.2]], drv: 3, lp: [900, 4000], air: [0.26, 1100], wh: [[13.4, 0.3, 'sawtooth'], [26.8, 0.1, 'triangle']], pop: 0.6, cut: 0.15, g: 0.96 },          // le compresseur hurle par-dessus
  gt: { nom: 'V8', fire: 'flat8', lo: 1100, hi: 8700, bank: 0.78, rough: 0.06, rise: 5, fall: 34, tube: 1.9, grain: 0.2, res: [[250, 4, 1.4], [1250, 9, 1.8], [2900, 6, 1.4]], drv: 2.4, lp: [1300, 6200], air: [0.14, 1700], wh: [[23, 0.014, 'triangle']], pop: 0.8, cut: 0.05, g: 0.99 },
  /* les autres modèles d'une catégorie (05s-modeles.js) : le nom est celui de la silhouette suivi du numéro du modèle */
  gt1: { nom: 'V10', fire: 'v10', lo: 1100, hi: 8800, bank: 0.86, rough: 0.05, rise: 5, fall: 30, tube: 1.6, grain: 0.16, res: [[310, 4, 1.3], [1420, 9, 1.8], [3300, 6, 1.4]], drv: 2.2, lp: [1400, 6900], air: [0.12, 2100], wh: [[21, 0.012, 'triangle']], pop: 0.7, cut: 0.04, g: 0.95 },
  gt2: { nom: '6 cylindres à plat', fire: 'v6', lo: 1000, hi: 9300, bank: 0.82, rough: 0.08, rise: 6, fall: 40, tube: 1.4, grain: 0.26, res: [[205, 6, 1.6], [1010, 9, 2.2], [2500, 7, 1.6]], drv: 2.6, lp: [1200, 5800], air: [0.18, 1500], wh: [[27, 0.02, 'triangle']], pop: 0.7, cut: 0.05, g: 1.02 },
  gt3: { nom: 'V8', fire: 'cross8', lo: 850, hi: 7600, bank: 0.52, rough: 0.12, rise: 8, fall: 52, tube: 2.5, grain: 0.24, res: [[100, 9, 1.6], [380, 7, 1.6], [1700, 4, 1.2]], drv: 2.4, lp: [950, 4500], air: [0.16, 780], pop: 0.6, cut: 0.07, g: 1.15 },
  hyper1: { nom: 'V6', fire: 'v6', lo: 1300, hi: 9000, bank: 0.66, rough: 0.06, rise: 7, fall: 40, tube: 1.7, grain: 0.24, res: [[230, 6, 1.6], [900, 7, 1.8], [2300, 4, 1.4]], drv: 2.2, lp: [1100, 4900], air: [0.16, 1700], turbo: [0.045, 9000, 0.6], wh: [[14, 0.02, 'sine'], [23, 0.014, 'sine']], pop: 0.4, cut: 0.03, g: 1.02 },
  hyper2: { nom: 'V8', fire: 'flat8', lo: 1200, hi: 9400, bank: 0.8, rough: 0.05, rise: 5, fall: 34, tube: 1.7, grain: 0.2, res: [[280, 5, 1.4], [1000, 8, 1.8], [2700, 5, 1.4]], drv: 2.4, lp: [1150, 4500], air: [0.14, 2000], turbo: [0.045, 8200, 0.6], wh: [[19, 0.014, 'triangle']], pop: 0.6, cut: 0.03, g: 0.97 },
  hyper: { nom: 'V12', fire: 'v12', lo: 1100, hi: 10800, bank: 0.94, rough: 0.035, rise: 5, fall: 26, tube: 1.5, grain: 0.12, res: [[380, 4, 1.2], [1500, 7, 1.6], [3600, 6, 1.4]], drv: 1.8, lp: [1600, 8200], air: [0.1, 2600], wh: [[19, 0.008, 'triangle']], pop: 0.5, cut: 0.04, g: 0.86 },
  proto: { nom: 'V6', fire: 'v6', lo: 1200, hi: 8400, bank: 0.7, rough: 0.07, rise: 9, fall: 48, tube: 2.3, grain: 0.3, res: [[170, 6, 1.6], [720, 6, 1.6], [1900, 3, 1.2]], drv: 2, lp: [900, 3800], air: [0.16, 1200], turbo: [0.03, 8200, 0.5], wh: [[31, 0.018, 'sine'], [21, 0.012, 'triangle']], pop: 0.35, cut: 0.04, g: 1.06 },
  indy: { nom: 'V6', fire: 'v6', lo: 1800, hi: 12000, bank: 0.5, rough: 0.09, rise: 4, fall: 30, tube: 1.3, grain: 0.28, res: [[290, 6, 1.6], [980, 9, 2.4], [2300, 6, 1.6]], drv: 3, lp: [1500, 6400], air: [0.2, 2100], turbo: [0.045, 9800, 0.7], pop: 0.5, cut: 0.04, g: 0.99 },
  f1: { nom: 'V6', fire: 'odd6', lo: 2600, hi: 13200, bank: 0.86, rough: 0.05, rise: 4, fall: 26, tube: 1.05, grain: 0.16, res: [[340, 4, 1.2], [1650, 8, 2], [3900, 7, 1.6]], drv: 2.6, lp: [1700, 8600], air: [0.14, 3300], turbo: [0.03, 11500, 0.3], wh: [[14, 0.022, 'sine'], [21, 0.012, 'sine']], pop: 0.6, cut: 0.03, g: 0.89 },          // hybride : la machine électrique siffle
  /* les monoplaces des autres époques (05u-epoques.js, même numéro) : hi vaut à peu près engine.rev de leur fiche (05y-epoques.js) */
  f11: { nom: 'V8', fire: 'cross8', lo: 1300, hi: 9500, bank: 0.8, rough: 0.12, rise: 6, fall: 42, tube: 2.6, grain: 0.3, res: [[185, 7, 1.6], [640, 7, 1.8], [2400, 5, 1.4]], drv: 2, lp: [1400, 6400], air: [0.42, 1500], pop: 0.85, cut: 0.16, g: 1.03 },          // années 60 : huit longs tubes, huit trompettes à l'air libre
  f12: { nom: 'V8', fire: 'flat8', lo: 1500, hi: 11000, bank: 0.7, rough: 0.1, rise: 4, fall: 36, tube: 1.5, grain: 0.34, res: [[260, 8, 1.8], [820, 9, 2.2], [3400, 5, 1.4]], drv: 3.2, lp: [1500, 7000], air: [0.24, 2200], pop: 0.7, cut: 0.14, g: 0.87 },          // fin des années 70 : un V8 à plat, rauque et métallique
  f13: { nom: 'V6', fire: 'v6', lo: 1700, hi: 12000, bank: 0.62, rough: 0.14, rise: 5, fall: 50, tube: 0.9, grain: 0.5, res: [[150, 8, 1.6], [520, 7, 1.8], [1700, 4, 1.4]], drv: 3.6, lp: [1100, 5200], air: [0.3, 1100], turbo: [0.075, 8200, 1.3], pop: 1, cut: 0.12, g: 0.9 },          // turbo des années 80 : étouffé, puis un énorme souffle, et des flammes au lever de pied
  f14: { nom: 'V10', fire: 'v10', lo: 4000, hi: 19000, bank: 0.95, rough: 0.03, rise: 3.5, fall: 24, tube: 0.75, grain: 0.1, res: [[790, 5, 1.4], [1600, 9, 1.8], [4700, 8, 1.6]], drv: 2.2, lp: [2600, 12500], air: [0.1, 4600], wh: [[9, 0.01, 'triangle']], pop: 0.55, cut: 0.025, g: 0.62 },          // V10 : le hurlement
  f15: { nom: 'V8', fire: 'flat8', lo: 4000, hi: 18000, bank: 0.74, rough: 0.05, rise: 3, fall: 27, tube: 0.95, grain: 0.18, res: [[600, 8, 1.8], [1200, 7, 2], [3000, 8, 1.8]], drv: 3, lp: [2300, 9800], air: [0.16, 3600], pop: 0.95, cut: 0.02, g: 0.69 },          // V8 : aigu mais plus rêche, il crépite au lever de pied
  f16: { nom: 'V6', fire: 'odd6', lo: 2400, hi: 12500, bank: 0.78, rough: 0.05, rise: 7, fall: 38, tube: 1.7, grain: 0.18, res: [[230, 6, 1.6], [760, 8, 2], [2100, 5, 1.6]], drv: 2, lp: [1200, 5000], air: [0.12, 2000], turbo: [0.045, 10500, 0.4], wh: [[14, 0.03, 'sine'], [28, 0.012, 'sine']], pop: 0.35, cut: 0.025, g: 0.94 },          // premiers hybrides : sourds, le turbo et la machine électrique par-dessus
  f17: { nom: 'V6', fire: 'odd6', lo: 2800, hi: 12800, bank: 0.7, rough: 0.07, rise: 4, fall: 30, tube: 1.2, grain: 0.26, res: [[420, 8, 2], [1050, 6, 1.8], [5000, 7, 1.6]], drv: 2.8, lp: [1600, 7600], air: [0.14, 2700], turbo: [0.03, 9000, 0.5], wh: [[9.3, 0.075, 'sine'], [18.6, 0.04, 'triangle'], [24, 0.02, 'sine']], pop: 0.5, cut: 0.02, g: 0.94 },          // 2026 : la moitié de la puissance est électrique, et ça s'entend siffler
  /* les voitures d'époque du stock-car, de l'endurance et du rallycross (05xa-epoques-fermees.js) : le nom est celui de l'époque */
  sk70: { nom: 'V8', fire: 'cross8', lo: 800, hi: 7000, bank: 0.4, rough: 0.15, rise: 10, fall: 66, tube: 3.4, grain: 0.3, res: [[80, 9, 1.6], [230, 11, 2.2], [760, 9, 2.2]], drv: 2.2, lp: [750, 3300], air: [0.3, 520], pop: 0.7, cut: 0.2, g: 1.5 },          // gros V8 à carburateur : grave, et les trompettes avalent l'air
  sk87: { nom: 'V8', fire: 'cross8', lo: 950, hi: 7600, bank: 0.5, rough: 0.12, rise: 8, fall: 54, tube: 2.7, grain: 0.28, res: [[185, 8, 1.8], [620, 12, 2.6], [2500, 9, 1.8]], drv: 2.7, lp: [950, 4300], air: [0.2, 760], pop: 0.65, cut: 0.15, g: 1.2 },
  sk03: { nom: 'V8', fire: 'cross8', lo: 1300, hi: 9500, bank: 0.7, rough: 0.07, rise: 5, fall: 38, tube: 1.7, grain: 0.24, res: [[140, 3, 1.6], [1450, 12, 2.4], [4200, 9, 1.6]], drv: 3, lp: [1400, 6900], air: [0.16, 1500], pop: 0.6, cut: 0.1, g: 0.92 },          // le plus haut perché des V8 à culbuteurs
  en70: { nom: '12 cylindres à plat', fire: 'v12', lo: 1200, hi: 8500, bank: 0.72, rough: 0.08, rise: 6, fall: 34, tube: 1.3, grain: 0.3, res: [[240, 6, 1.6], [860, 8, 1.8], [2700, 6, 1.4]], drv: 2.6, lp: [1500, 7000], air: [0.3, 1900], wh: [[11, 0.035, 'triangle']], pop: 0.8, cut: 0.16, g: 0.8 },          // la turbine de refroidissement siffle derrière le pilote
  en88: { nom: '6 cylindres à plat', fire: 'v6', lo: 1100, hi: 8400, bank: 0.68, rough: 0.1, rise: 7, fall: 52, tube: 1.9, grain: 0.42, res: [[135, 8, 1.7], [480, 8, 1.8], [1500, 4, 1.4]], drv: 2.9, lp: [950, 4400], air: [0.24, 1000], turbo: [0.07, 7400, 1.2], pop: 0.95, cut: 0.13, g: 1.28 },          // deux turbos : sourd, puis un grand souffle au lever de pied
  en14: { nom: 'V4', fire: 'v4', lo: 1400, hi: 9000, bank: 0.7, rough: 0.09, rise: 6, fall: 44, tube: 1.6, grain: 0.3, res: [[190, 7, 1.8], [620, 7, 2], [2300, 5, 1.6]], drv: 2.6, lp: [1100, 5000], air: [0.16, 1700], turbo: [0.05, 9600, 0.6], wh: [[13, 0.05, 'sine'], [26, 0.025, 'sine']], pop: 0.4, cut: 0.02, g: 1.05 },          // quatre cylindres seulement, et la machine électrique par-dessus
  rx86: { nom: '4 cylindres', fire: 'i4', lo: 1300, hi: 8000, bank: 1, rough: 0.16, rise: 5, fall: 44, tube: 2, grain: 0.42, res: [[175, 9, 1.8], [610, 8, 1.8], [1900, 5, 1.6]], drv: 3.4, lp: [1300, 5600], air: [0.3, 1400], turbo: [0.08, 7000, 1.5], pop: 0.9, cut: 0.13, flut: 1, g: 1.4 },          // très gros turbo, sans anti-retard : il s'essouffle et bafouille entre deux virages
  rxe: { nom: 'Électrique', fire: '', lo: 300, hi: 13000, tube: 0, grain: 0, ord: [[3, 0.3, 0.2], [6, 0.42, 0.3], [9, 0.1, 0.16], [14.5, 0.22, 0.34], [29, 0.06, 0.08]], res: [], drv: 0.8, lp: [4200, 7600], air: [0, 1600], turbo: null, pop: 0, cut: 0, g: 1.45 },          // deux moteurs et leurs réducteurs : plus grave que la monoplace électrique
  fs: { nom: 'V6', fire: 'odd6', lo: 1900, hi: 9000, bank: 0.66, rough: 0.11, rise: 6, fall: 42, tube: 2.4, grain: 0.36, res: [[150, 7, 1.8], [540, 9, 2.2], [1700, 6, 1.7]], drv: 3, lp: [1100, 5200], air: [0.18, 1300], turbo: [0.06, 8200, 0.9], wh: [[21, 0.014, 'triangle']], pop: 0.8, cut: 0.04, g: 1.2 },          // V6 turbo sans batterie : grave et rauque
  fr: { nom: '4 cylindres', fire: 'i4', lo: 1500, hi: 7400, bank: 1, rough: 0.08, rise: 6, fall: 40, tube: 2.1, grain: 0.28, res: [[190, 5, 1.6], [900, 8, 2.2], [2200, 4, 1.4]], drv: 2.4, lp: [1200, 5000], air: [0.14, 1500], turbo: [0.05, 7600, 0.7], wh: [[24, 0.012, 'triangle']], pop: 0.5, cut: 0.05, g: 1.46 },
  rx: { nom: '4 cylindres', fire: 'i4', lo: 1900, hi: 8200, bank: 1, rough: 0.2, rise: 3, fall: 30, tube: 2.4, grain: 0.5, res: [[140, 8, 2], [470, 6, 1.6], [3000, 9, 1.8]], drv: 3.8, lp: [2000, 7600], air: [0.4, 2700], turbo: [0.05, 9000, 1], wh: [[19, 0.03, 'triangle']], pop: 1, cut: 0.05, g: 1.43 },          // anti-retard : ça pétarade au lever de pied
  midget: { nom: '4 cylindres', fire: 'i4', lo: 1600, hi: 9200, bank: 1, rough: 0.12, rise: 4, fall: 28, tube: 0.9, grain: 0.32, res: [[230, 4, 1.4], [1350, 11, 2.8], [3700, 5, 1.4]], drv: 2.8, lp: [1700, 7400], air: [0.24, 2300], pop: 0.6, cut: 0.05, g: 1.21 },
  legends: { nom: '4 cylindres', fire: 'i4', lo: 1500, hi: 10600, bank: 1, rough: 0.05, rise: 8, fall: 36, tube: 1.6, grain: 0.2, res: [[420, 7, 2], [1900, 5, 1.6], [5200, 3, 1.2]], drv: 1.6, lp: [1300, 5600], air: [0.1, 3400], pop: 0.3, cut: 0.06, g: 1.52 },          // moteur de moto
  drift: { nom: '6 cylindres en ligne', fire: 'i6', lo: 950, hi: 7900, bank: 1, rough: 0.05, rise: 6, fall: 44, tube: 2.9, grain: 0.28, res: [[130, 7, 1.8], [620, 7, 2], [1500, 5, 1.6]], drv: 2.2, lp: [1000, 4600], air: [0.12, 1000], turbo: [0.07, 6400, 1.1], pop: 0.7, cut: 0.12, flut: 1, g: 1.15 },          // gros turbo : il « bafouille » au lever de pied
  drift1: { nom: '4 cylindres', fire: 'i4', lo: 1000, hi: 8800, bank: 1, rough: 0.09, rise: 5, fall: 34, tube: 2.2, grain: 0.3, res: [[180, 6, 1.8], [820, 9, 2.2], [2600, 6, 1.5]], drv: 2.6, lp: [1200, 5800], air: [0.2, 1900], pop: 0.7, cut: 0.1, g: 1.3 },          // sans turbo : il chante haut
  drift2: { nom: 'V8', fire: 'cross8', lo: 800, hi: 7200, bank: 0.55, rough: 0.12, rise: 8, fall: 52, tube: 2.8, grain: 0.26, res: [[96, 9, 1.7], [360, 7, 1.6], [1500, 4, 1.3]], drv: 2.4, lp: [900, 4300], air: [0.16, 720], pop: 0.7, cut: 0.12, g: 1.2 },
  tour: { nom: '4 cylindres', fire: 'i4', lo: 1400, hi: 7000, bank: 1, rough: 0.1, rise: 5, fall: 38, tube: 2.3, grain: 0.34, res: [[165, 7, 1.8], [640, 8, 2], [2400, 6, 1.6]], drv: 2.8, lp: [1300, 5400], air: [0.2, 1800], turbo: [0.055, 7800, 0.9], wh: [[17, 0.03, 'sawtooth']], pop: 0.85, cut: 0.05, g: 1.63 },          // boîte à pignons droits : elle chante autant que le moteur
  tour1: { nom: '4 cylindres', fire: 'i4', lo: 1400, hi: 7300, bank: 1, rough: 0.14, rise: 4, fall: 32, tube: 1.5, grain: 0.36, res: [[320, 9, 2.4], [1500, 10, 3.2], [3900, 8, 2.4]], drv: 3, lp: [1700, 7600], air: [0.2, 2200], turbo: [0.05, 8600, 1], wh: [[19, 0.03, 'sawtooth']], pop: 1, cut: 0.05, g: 1.42 },
  tour2: { nom: '4 cylindres', fire: 'i4', lo: 1300, hi: 6800, bank: 1, rough: 0.07, rise: 7, fall: 46, tube: 2.8, grain: 0.3, res: [[135, 8, 1.8], [520, 7, 1.8], [1900, 5, 1.5]], drv: 2.5, lp: [1100, 4800], air: [0.18, 1500], turbo: [0.06, 7000, 0.8], wh: [[15, 0.03, 'sawtooth']], pop: 0.7, cut: 0.05, g: 1.48 },
  tour3: { nom: '5 cylindres', fire: 'i5', lo: 1300, hi: 7200, bank: 1, rough: 0.12, rise: 6, fall: 42, tube: 2, grain: 0.36, res: [[210, 8, 2], [900, 9, 2.4], [2100, 6, 1.8]], drv: 2.9, lp: [1400, 6000], air: [0.22, 1400], turbo: [0.07, 6600, 1.1], wh: [[16, 0.025, 'sawtooth']], pop: 0.95, cut: 0.06, g: 1.4 },
  tour4: { nom: 'V8', fire: 'cross8', lo: 900, hi: 7400, bank: 0.5, rough: 0.12, rise: 7, fall: 50, tube: 2.6, grain: 0.26, res: [[110, 9, 1.8], [420, 8, 1.9], [1700, 5, 1.5]], drv: 2.5, lp: [950, 4600], air: [0.18, 800], wh: [[14, 0.02, 'sawtooth']], pop: 0.8, cut: 0.1, g: 1.15 },
  to70: { nom: '6 cylindres en ligne', fire: 'i6', lo: 1000, hi: 8000, bank: 1, rough: 0.07, rise: 7, fall: 46, tube: 2.3, grain: 0.3, res: [[150, 7, 1.7], [700, 8, 2], [2600, 6, 1.6]], drv: 2.4, lp: [1200, 5600], air: [0.34, 1500], pop: 0.85, cut: 0.16, g: 1.2 },          // six trompettes qui avalent l'air
  to95: { nom: '4 cylindres', fire: 'i4', lo: 1600, hi: 8600, bank: 1, rough: 0.06, rise: 4, fall: 30, tube: 1.3, grain: 0.28, res: [[260, 7, 2], [1250, 10, 2.8], [3600, 8, 2.2]], drv: 3.1, lp: [1800, 8200], air: [0.28, 2600], wh: [[18, 0.035, 'sawtooth']], pop: 0.6, cut: 0.05, g: 1.3 },          // sans turbo : il hurle
  heavy: { nom: '6 cylindres en ligne', fire: 'i6', lo: 650, hi: 2800, bank: 1, rough: 0.12, rise: 3, fall: 70, tube: 3.4, grain: 0.4, res: [[62, 10, 1.6], [210, 8, 1.6], [1150, 5, 1.4]], drv: 3, lp: [800, 3200], air: [0.3, 600], turbo: [0.09, 5200, 1.4], wh: [[29, 0.02, 'triangle']], pop: 0, cut: 0.16, g: 1.56 },          // gros diesel : il cogne grave, et le turbo siffle par-dessus
  kart: { nom: '2 temps', fire: 'one', two: 1, lo: 2600, hi: 15000, bank: 1, rough: 0, rise: 7, fall: 60, tube: 0.85, grain: 0.2, res: [[610, 9, 2.4], [1500, 9, 2.6], [4100, 6, 1.6]], drv: 2.6, lp: [2100, 8000], air: [0.22, 5200], pop: 0.25, cut: 0.05, four: 1, g: 1.02 },          // au lever de pied, il n'allume plus qu'une fois sur deux
  kloc: { nom: 'Électrique', fire: '', lo: 200, hi: 9000, tube: 0, grain: 0, ord: [[4, 0.42, 0.26], [6, 0.16, 0.12], [11, 0.2, 0.3], [22, 0.05, 0.06]], res: [], drv: 0.5, lp: [2600, 5200], air: [0.05, 1500], turbo: null, pop: 0, cut: 0, g: 0.8 },          // kart de location : un sifflement grave et la chaîne
  kmini: { nom: '1 cylindre', fire: 'one', lo: 1300, hi: 4300, bank: 1, rough: 0.12, rise: 9, fall: 70, tube: 0.4, grain: 0.42, res: [[210, 6, 2], [780, 8, 2.4], [1900, 4, 1.8]], drv: 1.8, lp: [1000, 3400], air: [0.28, 1100], pop: 0.1, cut: 0.05, g: 1.3 },          // mini-kart : un petit quatre temps de motoculteur
  kendu: { nom: '2 cylindres', fire: 'twin', lo: 1400, hi: 5400, bank: 0.7, rough: 0.09, rise: 8, fall: 62, tube: 0.7, grain: 0.36, res: [[165, 7, 2], [640, 8, 2.2], [1700, 5, 1.8]], drv: 2.2, lp: [1100, 3900], air: [0.3, 900], pop: 0.18, cut: 0.05, g: 1.35 },          // endurance : ses deux moteurs battent ensemble
  mower: { nom: '1 cylindre', fire: 'twin', lo: 1100, hi: 3900, bank: 0.55, rough: 0.1, rise: 12, fall: 90, tube: 0.5, grain: 0.5, res: [[130, 5, 2], [520, 8, 2.6], [1250, 5, 2]], drv: 2, lp: [900, 2600], air: [0.3, 700], wh: [[8.5, 0.05, 'triangle']], pop: 0.25, cut: 0.1, g: 1.66 },          // la lame tourne
  fe: { nom: 'Électrique', fire: '', lo: 400, hi: 17000, tube: 0, grain: 0, ord: [[4, 0.5, 0.3], [8, 0.1, 0.12], [9.3, 0.24, 0.42], [12, 0.13, 0.08], [18.6, 0.05, 0.1], [24, 0.05, 0.02]], res: [], drv: 0.6, lp: [5200, 9000], air: [0, 2000], turbo: null, pop: 0, cut: 0, g: 1.06 }          // ord : sifflements du moteur et des engrenages [multiple du régime, à fond, en récupération]
};
/* ---------- pneus : hauteur du crissement (Hz), part de chant (le reste est de la râpe), dérive où ça commence et où ça hurle (°), volume ---------- */
const CRISSE = {
  f1: [640, 0.22, 1.2, 9, 0.9], indy: [610, 0.25, 1.2, 9, 0.9], fr: [700, 0.32, 1.4, 10, 0.9], fs: [665, 0.27, 1.3, 9.5, 0.9], fe: [760, 0.4, 1.4, 10, 0.9], kart: [1180, 0.55, 1.6, 10, 0.75], gt: [740, 0.42, 1.6, 12, 0.95], proto: [690, 0.34, 1.4, 11, 0.95], hyper: [780, 0.5, 1.6, 12, 0.95],
  stock: [560, 0.5, 1.8, 14, 1], truck: [480, 0.52, 1.8, 14, 1.05], late: [590, 0.48, 1.8, 14, 1], legends: [830, 0.55, 1.8, 14, 0.85], vintage: [940, 0.85, 2, 15, 1], smod: [500, 0.3, 1.6, 12, 1], rx: [850, 0.55, 2, 18, 0.9], drift: [900, 0.8, 2.5, 26, 1.1],
  mod: [600, 0.35, 2, 16, 0.9], sprint: [620, 0.35, 2, 16, 0.9], midget: [760, 0.4, 2, 16, 0.85], derby: [980, 0.85, 2, 16, 0.95], mower: [1040, 0.3, 2, 14, 0.5], monster: [260, 0.4, 2, 18, 1.1], tour: [810, 0.5, 1.6, 13, 0.95], heavy: [330, 0.5, 1.8, 14, 1.15]
};

const Moteurs = (() => {
  const bufs = new WeakMap(), curves = new Map(), jits = new WeakMap(), TAU = Math.PI * 2;
  const name = (k) => (MOTEURS[k] ? k : 'stock'), of = (k) => MOTEURS[name(k)];          // voiture sans catégorie (scènes de l'histoire) : le V8
  const rnd = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const cache = (ctx, key, make) => { let W = bufs.get(ctx); if (!W) bufs.set(ctx, W = new Map()); let b = W.get(key); if (!b) { sow(key); W.set(key, b = make()); } return b; };
  /* hasard propre à chaque son : une catégorie a exactement le même moteur d'une partie à l'autre */
  let seed = 1; const sow = (k) => { seed = 7; for (const c of k) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0; };
  const rand = () => { seed = (seed + 0x6D2B79F5) >>> 0; let x = Math.imul(seed ^ (seed >>> 15), seed | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => rand() + rand() + rand() - 1.5;
  /* fin de boucle fondue dans son début : aucun claquement à la couture */
  function seam(d, n, m) { for (let i = 0; i < m; i++) { const a = i / m; d[i] = d[i] * Math.sqrt(a) + d[n + i] * Math.sqrt(1 - a); } }
  /* boucle d'un moteur. top : régime de référence (0 = milieu de plage, 1 = zone rouge) ; load : 1 à fond, 0 pied levé. Lue à vitesse variable par voice().
     Chaque explosion monte en `rise` degrés, retombe en `fall`, puis aspire (l'onde de détente) */
  const REF = [0.5, 1];
  function boucle(ctx, kind, top, load) {
    return cache(ctx, kind + top + load, () => {
      const E = of(kind), sr = ctx.sampleRate, el = !E.fire, four = E.four && !load, ref = E.lo + (E.hi - E.lo) * REF[top], hz = ref / (el || E.two ? 60 : 120) / (four ? 2 : 1), N = el ? 10 * Math.round(hz * 0.045) : Math.max(20, Math.round(hz * 0.95)), n = Math.round(N / hz * sr), cyc = n / N;
      const b = ctx.createBuffer(1, n, sr), A = b.getChannelData(0);
      if (el) {          // électrique : pas d'explosion, des sifflements liés au régime, qui ondulent un peu
        for (const [k, on, off] of E.ord) { const v = (load ? on : off), w = TAU * Math.round(k * N) / n, p = rand() * TAU, m = TAU * (2 + (rand() * 5 | 0)) / n, q = TAU * N / n; for (let i = 0; i < n; i++) A[i] += v * (1 + 0.22 * Math.sin(m * i) + 0.18 * Math.sin(q * i)) * Math.sin(w * i + p + 0.8 * Math.sin(m * i * 2)); }
      } else {
        const shots = four ? [[0, 0], [360, 0]] : FIRE[E.fire], deg = cyc / ((E.two ? 360 : 720) * (four ? 2 : 1)), vary = (load ? 0.035 : 0.12) + E.rough * (load ? 0.22 : 0.6) * (top ? 0.7 : 1), swing = (load ? 0.25 : 0.9) + 1.6 * E.rough;
        for (let c = 0; c < N; c++) shots.forEach(([d, bk], i) => {
          const own = rnd(i, E.lo), g = (four && i ? 0.28 : 1) * (bk ? E.bank : 1) * (1 + E.rough * (load ? 1 : 2) * (own * 2 - 1)) * Math.max(0.1, 1 + vary * gauss());
          const rise = Math.max(1, E.rise * (load ? 1 : 2.6) * deg), fall = E.fall * (load ? 1 : 1.3) * (0.88 + 0.24 * rnd(i, E.hi)) * deg, x0 = c * cyc + (d + (bk ? 7 : 0) + swing * gauss()) * deg, i0 = Math.ceil(x0), M = Math.min(n - 1, Math.ceil(fall * 9)), gr = E.grain * (load ? 1 : 0.7);
          const kf = Math.exp(-1 / fall), ks = Math.exp(-1 / (fall * 2)), kr = Math.exp(-1 / rise), f0 = i0 - x0; let a = Math.exp(-f0 / fall), s = Math.exp(-f0 / (fall * 2)), u = Math.exp(-f0 / rise), z = 0;
          for (let j = 0; j < M; j++) { const open = 1 - u; z += (rand() * 2 - 1 - z) * 0.55; A[(i0 + j + n) % n] += g * open * (a * (1 + gr * z) - s * 0.5); a *= kf; s *= ks; u *= kr; }
        });
      }
      let e = 0, m = 0; for (let i = 0; i < n; i++) m += A[i]; m /= n; for (let i = 0; i < n; i++) { A[i] -= m; e += A[i] * A[i]; }
      const k = 0.3 / Math.sqrt(Math.max(e / n, 1e-12)); for (let i = 0; i < n; i++) A[i] *= k;
      b.hz = hz; b.four = four; return b;
    });
  }
  /* l'échappement : le coup direct, ses allers-retours dans le tube (de plus en plus sourds), les résonances du silencieux et de la carrosserie,
     puis le sol et l'air autour. En mono et sur 1024 points : assez pour le timbre, léger pour un téléphone */
  function echap(ctx, kind) {
    return cache(ctx, 'ir' + kind, () => {
      const E = of(kind), sr = ctx.sampleRate, n = 1024, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); d[0] = 1;
      if (E.fire) {
        const T = 2 * E.tube / 480 * sr;          // gaz chauds : le son y va plus vite que dans l'air
        for (let k = 1, a = -0.5; k < 9; k++, a *= -0.62) { const m = k * T, w = 2 + k * 3.5; for (let i = Math.max(0, Math.floor(m - 3 * w)); i < Math.min(n, m + 3 * w); i++) d[i] += a * Math.exp(-0.5 * Math.pow((i - m) / w, 2)) / (w * 1.2); }
        for (const [f, dB, Q] of E.res) { const w = TAU * f / sr, al = w / (2 * Q), G = (Math.pow(10, dB / 20) - 1) * 2 * al; for (let i = 0; i < n; i++) d[i] += G * Math.exp(-al * i) * Math.cos(w * i); }
        let z = 0; for (let i = 0; i < n; i++) { z += (rand() * 2 - 1 - z) * 0.4; d[i] += z * 0.045 * Math.exp(-i / (sr * 0.014)); }
        for (let i = 0, m = n >> 2; i < m; i++) d[n - 1 - i] *= i / m;
      }
      return b;
    });
  }
  /* calcule d'avance les sons d'une catégorie (pendant le chargement et sur la grille) ; renvoie vrai s'il y avait du travail */
  function prepare(ctx, kind) { kind = name(kind); const W = bufs.get(ctx); if (W && W.has('ir' + kind)) return false; for (const top of [0, 1]) for (const load of [1, 0]) if (!W || !W.has(kind + top + load)) { boucle(ctx, kind, top, load); return true; } echap(ctx, kind); return true; }
  function tanhCurve(d) { let c = curves.get(d); if (!c) { const n = 1024; c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = Math.tanh(d * (i / (n - 1) * 2 - 1)) / Math.tanh(d); curves.set(d, c); } return c; }
  /* tremblement lent et irrégulier (±1), en boucle de 3 s : aucun moteur ni aucun pneu ne tient une note parfaitement fixe */
  function jitter(ctx) {
    let b = jits.get(ctx); if (b) return b; const sr = ctx.sampleRate, n = sr * 3, d = (b = ctx.createBuffer(1, n, sr)).getChannelData(0), H = 42 * 3, v = []; for (let i = 0; i < H; i++) v.push(Math.random() * 2 - 1);
    for (let i = 0; i < n; i++) { const x = i / n * H, k = Math.floor(x), a = x - k, s = a * a * (3 - 2 * a); d[i] = v[k % H] * (1 - s) + v[(k + 1) % H] * s; } jits.set(ctx, b); return b;
  }
  const loop = (ctx, buf, off) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, off || 0); return s; };
  const gain = (ctx, v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const biq = (ctx, type, f, q, db) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q == null ? 0.7 : q; if (db != null) b.gain.value = db; return b; };

  /* ---------- la voix d'un moteur ---------- lite : adversaires (à fond seulement, deux résonances à la place de l'échappement complet : trois fois moins de calcul)
     quatre boucles (mi-régime / haut régime, à fond / pied levé) fondues entre elles, puis l'échappement, la saturation et la coupure */
  function voice(ctx, dest, lite) {
    const mix = gain(ctx, 1), ir = lite ? null : ctx.createConvolver(), res = lite ? [biq(ctx, 'peaking', 300, 1.5, 0), biq(ctx, 'peaking', 900, 1.5, 0)] : [], pre = gain(ctx, 1), ws = ctx.createWaveShaper(), lp = biq(ctx, 'lowpass', 1200, 0.5), hp = biq(ctx, 'highpass', 34, 0.6), amp = gain(ctx, 0), jg = gain(ctx, 7);
    loop(ctx, jitter(ctx), Math.random() * 2).connect(jg); if (lite) { mix.connect(res[0]); res[0].connect(res[1]); res[1].connect(pre); } else { ir.normalize = false; mix.connect(ir); ir.connect(pre); }
    pre.connect(ws); ws.connect(lp); lp.connect(hp); hp.connect(amp); amp.connect(dest);
    const V = { amp, lp, kind: null, spool: 0, thr: 0, f: 0 };
    let src = [], nb = null, na = null, ab = null, ag = null, tO = null, tG = null, tB = null, tN = null, wh = [], wG = null;
    if (!lite) {
      const N = loop(ctx, noiseOf(ctx)), nd = gain(ctx, 0), dp = gain(ctx, 1.6, nd.gain); nb = biq(ctx, 'bandpass', 1000, 0.6); na = gain(ctx, 0.1, lp); N.connect(nb); nb.connect(nd); nd.connect(na); mix.connect(dp);          // souffle haché par les explosions
      ab = biq(ctx, 'bandpass', 320, 1.1); ag = gain(ctx, 0, amp); mix.connect(ab); ab.connect(ag);          // admission : la boîte à air résonne sous la charge, surtout vue de l'habitacle
      tO = ctx.createOscillator(); tG = gain(ctx, 0, amp); tO.connect(tG); jg.connect(tO.detune); tO.start(); tB = biq(ctx, 'bandpass', 4000, 9); tN = gain(ctx, 0, amp); N.connect(tB); tB.connect(tN);          // turbo : une note et le souffle autour
      wG = gain(ctx, 1, dest);
    }
    function set(kind) {
      kind = name(kind); if (V.kind === kind) return; const t = ctx.currentTime, E = of(kind), el = !E.fire; V.kind = kind; V.spool = 0;
      for (const s of src) { s.g.gain.setTargetAtTime(0, t, 0.008); s.s.stop(t + 0.06); }
      src = []; for (const load of lite ? [1] : [1, 0]) for (const top of [0, 1]) {          // toutes partent ensemble : elles restent en phase
        const s = ctx.createBufferSource(), g = gain(ctx, 0, mix), b = boucle(ctx, kind, top, load); s.buffer = b; s.loop = true; s.playbackRate.value = E.lo / (el || E.two ? 60 : 120) / (b.four ? 2 : 1) / b.hz; if (s.detune) jg.connect(s.detune); s.connect(g); s.start(t); src.push({ s, g, b, top, load });
      }
      ws.curve = tanhCurve(E.drv); res.forEach((b, i) => { const q = E.res[i]; b.frequency.setValueAtTime(q ? q[0] : 1000, t); b.gain.setValueAtTime(q ? q[1] : 0, t); b.Q.setValueAtTime(q ? q[2] : 1, t); });
      if (lite) return;
      ir.buffer = echap(ctx, kind); nb.frequency.setValueAtTime(E.air[1], t); ab.frequency.setValueAtTime(clamp(E.hi / 120 * 3.4, 170, 460), t);
      for (const w of wh) { w.o.stop(t + 0.05); w.g.gain.setTargetAtTime(0, t, 0.01); } wh = (E.wh || []).map(([k, v, ty]) => { const o = ctx.createOscillator(), g = gain(ctx, 0, wG); o.type = ty; jg.connect(o.detune); o.connect(g); o.start(); return { o, g, k, v }; });
    }
    /* s : { r régime 0..1,05 ; load gaz 0..1 ; vol volume ; dop Doppler ; tone grave/rageur ; damp vue intérieure 0..1 ; dt ; cut coupé ; tc } */
    function run(s) {
      const E = of(V.kind), t = ctx.currentTime, tc = s.tc || 0.03, r = clamp(s.r, 0, 1.06), rpm = Math.max(60, E.lo + (E.hi - E.lo) * r) * (s.tone || 1), el = !E.fire, hz = rpm / (el || E.two ? 60 : 120) * (s.dop || 1), L = s.cut ? 0 : s.load, damp = s.damp || 0, br = s.bright || 1;
      V.f = hz; const a = Math.pow(L, 0.7), u = clamp((r - 0.42) / 0.36, 0, 1), up = u * u * (3 - 2 * u);
      for (const q of src) { q.s.playbackRate.setTargetAtTime(hz / (q.b.four ? 2 : 1) / q.b.hz, t, tc); q.g.gain.setTargetAtTime((q.top ? up : 1 - up) * (lite ? 0.45 + 0.55 * a : q.load ? a : (1 - a) * 1.05), t, 0.022); }
      pre.gain.setTargetAtTime(0.85 + 0.4 * L * (0.5 + 0.5 * r), t, 0.04);
      const C = E.lp, cut = (C[0] + (C[1] - C[0]) * L * (0.35 + 0.65 * r)) * (0.7 + 0.3 * r) * br * (1 - 0.62 * damp); lp.frequency.setTargetAtTime(clamp(Math.min(cut, s.far || 2e4), 120, 16000), t, 0.04);
      amp.gain.setTargetAtTime(s.vol * E.g * (0.62 + 0.38 * L) * (el ? 0.2 + 0.8 * r : 0.74 + 0.26 * r), t, s.tcv || 0.03);
      if (lite) return;
      na.gain.setTargetAtTime(E.air[0] * (0.25 + 0.75 * L) * (0.3 + 0.7 * r), t, 0.05); ag.gain.setTargetAtTime(el ? 0 : L * (0.25 + 0.9 * damp), t, 0.05);
      const wv = s.vol * (0.3 + 0.7 * L) * r * (1 + 0.8 * damp); for (const w of wh) { w.o.frequency.setTargetAtTime(Math.min(rpm / 60 * w.k, 15000), t, tc); w.g.gain.setTargetAtTime(w.v * wv, t, 0.05); }
      if (E.turbo) {          // le turbo prend ses tours avec retard, puis souffle quand on lève le pied
        const go = L * clamp(r * 1.5, 0, 1); V.spool += (go - V.spool) * (1 - Math.exp(-(s.dt || 1 / 60) / (go > V.spool ? 0.45 : 0.3))); const f = 1400 + (E.turbo[1] - 1400) * V.spool, v = E.turbo[0] * V.spool * V.spool; tO.frequency.setTargetAtTime(f, t, 0.04); tB.frequency.setTargetAtTime(f, t, 0.04); tG.gain.setTargetAtTime(v * 0.45, t, 0.05); tN.gain.setTargetAtTime(v * 4, t, 0.05);
      } else { tG.gain.setTargetAtTime(0, t, 0.05); tN.gain.setTargetAtTime(0, t, 0.05); }
    }
    return Object.assign(V, { set, run, quiet(tc) { amp.gain.setTargetAtTime(0, ctx.currentTime, tc || 0.1); if (wG) for (const w of wh) w.g.gain.setTargetAtTime(0, ctx.currentTime, tc || 0.1); } });
  }
  /* décharge du turbo : souffle qui descend ; flut : le gros turbo du drift qui bafouille (« stututu ») */
  function blow(ctx, dest, t, v, flut) {
    const s = ctx.createBufferSource(), f = biq(ctx, 'bandpass', 3600, 1.1), g = gain(ctx, 0, dest), D = flut ? 0.55 : 0.32; s.buffer = noiseOf(ctx); s.connect(f); f.connect(g);
    f.frequency.setValueAtTime(flut ? 2400 : 4600, t); f.frequency.exponentialRampToValueAtTime(flut ? 900 : 1500, t + D); g.gain.setValueAtTime(0.0001, t);
    if (flut) for (let i = 0; i < 9; i++) { const u = t + i * (0.036 + i * 0.0035); g.gain.setTargetAtTime(v * (1 - i / 10), u, 0.004); g.gain.setTargetAtTime(v * 0.08, u + 0.014, 0.006); }
    else { g.gain.exponentialRampToValueAtTime(v, t + 0.02); } g.gain.setTargetAtTime(0, t + D * 0.75, 0.05);
    s.start(t, Math.random() * 0.4, D + 0.3);
  }
  /* détonation d'échappement : un claquement qui s'assourdit très vite, un coup sourd, et parfois un second éclat juste derrière */
  function bang(ctx, dest, t, v, f0) {
    const one = (u, w) => {
      const s = ctx.createBufferSource(), f = biq(ctx, 'lowpass', 3000, 0.9), g = gain(ctx, 0, dest), D = 0.05 + Math.random() * 0.07, c = (f0 || 900) * (0.75 + Math.random() * 0.5); s.buffer = noiseOf(ctx); s.connect(f); f.connect(g);
      f.frequency.setValueAtTime(Math.min(9000, c * 5), u); f.frequency.exponentialRampToValueAtTime(c * 0.5, u + D); g.gain.setValueAtTime(w, u); g.gain.exponentialRampToValueAtTime(0.0008, u + D); s.start(u, Math.random() * 0.5, D + 0.02);
      const o = ctx.createOscillator(), h = gain(ctx, 0, dest), p = 150 + Math.random() * 70; o.frequency.setValueAtTime(p, u); o.frequency.exponentialRampToValueAtTime(p * 0.35, u + 0.06); h.gain.setValueAtTime(w * 0.8, u); h.gain.exponentialRampToValueAtTime(0.0008, u + 0.085); o.connect(h); o.start(u); o.stop(u + 0.1);
    };
    one(t, v); if (Math.random() < 0.4) one(t + 0.018 + Math.random() * 0.03, v * 0.5);
  }

  /* ---------- la gomme ---------- deux boucles de 2 s : le chant (la gomme accroche et lâche : plusieurs notes qui glissent et se coupent) et la
     râpe (elle s'arrache : un grondement rugueux). Une berline chante, un slick de monoplace râpe */
  const GOMME = 800;          // hauteur de référence des boucles (Hz)
  function gommeBuf(ctx, sing) {
    return cache(ctx, 'gomme' + sing, () => {
      const sr = 22050, n = sr * 2, X = Math.round(sr * 0.12), M = n + X, d = new Float32Array(M), w = (hz, k) => { let v = 0, a = 0, b = 0, u = 1; return () => { if (u >= 1) { u -= 1; a = b; b = gauss() * k; } u += hz / sr; const e = u < 1 ? u : 1; return v = a + (b - a) * e * e * (3 - 2 * e); }; };
      if (sing) for (const [q, v] of [[1, 1], [1.065, 0.7], [1.52, 0.3]]) {
        const slow = w(5, 0.05), fast = w(55, 0.022), am = w(24, 0.75); let p = 0;
        for (let i = 0; i < M; i++) { p += TAU * GOMME * q * (1 + slow() + fast()) / sr; const g = v * clamp(0.75 + am(), 0.12, 1.5); d[i] += g * (Math.sin(p) + 0.5 * Math.sin(2 * p + 0.6) + 0.34 * Math.sin(3 * p) + 0.14 * Math.sin(4 * p) + 0.09 * Math.sin(5 * p)); }
      } else for (const [f, Q, v, hz] of [[0.42, 2, 1, 70], [1, 5, 1, 95], [1.7, 5, 0.6, 130], [3.1, 2.5, 0.35, 60]]) {
        const th = TAU * GOMME * f / sr, r = 1 - th / (2 * Q), c = 2 * r * Math.cos(th), am = w(hz, 0.9); let y1 = 0, y2 = 0; const k = v * (1 - r) * 8;
        for (let i = 0; i < M; i++) { const y = c * y1 - r * r * y2 + (rand() * 2 - 1); y2 = y1; y1 = y; const g = clamp(0.6 + am(), 0.05, 2); d[i] += k * g * y; }
      }
      seam(d, n, X); let e = 0; for (let i = 0; i < n; i++) e += d[i] * d[i]; e = 0.3 / Math.sqrt(e / n); const b = ctx.createBuffer(1, n, sr), o = b.getChannelData(0); for (let i = 0; i < n; i++) o[i] = d[i] * e; return b;
    });
  }
  /* une paire de pneus qui glisse. run : k force 0..1 · note Hz · sing part de chant 0..1 · v volume · dry piste sèche 0..1 · pan */
  function gomme(ctx, dest) {
    const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(ctx, 1), f = biq(ctx, 'lowpass', 2600, 0.6), ch = loop(ctx, gommeBuf(ctx, 1), Math.random() * 2), ra = loop(ctx, gommeBuf(ctx, 0), Math.random() * 2), gc = gain(ctx, 0, f), gr = gain(ctx, 0, f); ch.connect(gc); ra.connect(gr); f.connect(pn); pn.connect(dest);
    return {
      run(k, note, sing, v, dry, pan) {
        const t = ctx.currentTime, q = note / GOMME; ch.playbackRate.setTargetAtTime(q, t, 0.05); ra.playbackRate.setTargetAtTime(q, t, 0.05); f.frequency.setTargetAtTime(note * (2.2 + 2.6 * k), t, 0.05);
        gc.gain.setTargetAtTime(k * k * v * sing * dry * dry, t, 0.045); gr.gain.setTargetAtTime(k * v * (1.15 - sing) * dry, t, 0.045); if (pn.pan) pn.pan.setTargetAtTime(pan || 0, t, 0.09);
      },
      quiet() { const t = ctx.currentTime; gc.gain.setTargetAtTime(0, t, 0.06); gr.gain.setTargetAtTime(0, t, 0.06); }
    };
  }
  /* 32 coups de roue, tous un peu différents : vibreur, pneu crevé */
  const coups = (ctx) => cache(ctx, 'coups', () => {
    const sr = ctx.sampleRate, st = Math.round(sr / 30), n = st * 32, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    for (let c = 0; c < 32; c++) { const g = 1 + 0.45 * gauss(), o = c * st + Math.round(st * 0.05 * gauss()), f = 95 * (1 + 0.15 * gauss()); for (let i = 0; i < st * 1.6; i++) { const u = i / sr; d[(o + i + n) % n] += g * (0.75 * Math.exp(-u / 0.011) * Math.sin(TAU * f * u) + 0.6 * Math.exp(-u / 0.0035) * (rand() * 2 - 1)); } }
    b.hz = 30; return b;
  });

  /* ---------- pneus, route et air de la voiture du joueur ---------- */
  function route(ctx, dest) {
    const J = jitter(ctx), N = noiseOf(ctx);
    const band = (type, f, q, off) => { const s = loop(ctx, N, off), b = biq(ctx, type, f, q), g = gain(ctx, 0, dest); s.connect(b); b.connect(g); return { f: b, g }; };
    const grain = (n, rate, depth) => { const s = loop(ctx, J, Math.random()), g = gain(ctx, depth); s.playbackRate.value = rate; s.connect(g); g.connect(n.gain); };
    const av = gomme(ctx, dest), ar = gomme(ctx, dest);          // essieu avant (la voiture tire tout droit, blocage au freinage) et arrière (dérapage, patinage)
    const rl = band('lowpass', 420, 0.5, 0.35), ap = band('bandpass', 210, 0.8, 0.25), su = band('bandpass', 600, 0.6, 0.5), sa = gain(ctx, 0.55, dest), wt = band('highpass', 3400, 0.5, 0.1), sc = band('bandpass', 2900, 1.6, 0.6), air = band('bandpass', 1400, 0.45, 0.8), bf = band('lowpass', 150, 0.8, 0.15);
    su.g.disconnect(); su.g.connect(sa); grain(sa, 1.7, 0.75);          // grain : l'herbe, la terre et le gravier ne sont jamais réguliers
    const ba = gain(ctx, 0.6, dest); bf.g.disconnect(); bf.g.connect(ba); grain(ba, 0.35, 0.6);
    const aa = gain(ctx, 0.75, dest); ap.g.disconnect(); ap.g.connect(aa); grain(aa, 1.2, 0.5);
    const pu = loop(ctx, coups(ctx)), pf = biq(ctx, 'lowpass', 900, 0.7), pg = gain(ctx, 0, dest); pu.connect(pf); pf.connect(pg);          // vibreur, pneu crevé : des coups de roue
    let pops = 0;
    /* s : { kind, v, beta (° au-delà de l'angle normal du pneu), tx (part de cet angle déjà prise : 1 = la limite, 05-car.js), load (0..1 de l'adhérence), side (glisse vers la gauche > 0, m/s), front, brk, spin, surf 0..3, dirt, wet, kerb, flat, drs, draft, scrape, soft, air, damp } */
    function run(s) {
      const t = ctx.currentTime, C = CRISSE[s.kind] || CRISSE.stock, sp = clamp(s.v / 14, 0, 1), on = s.air ? 0 : 1, tar = s.surf <= 1 && !s.dirt ? on : 0, dry = 1 - clamp(s.wet * 1.25, 0, 1), dm = 1 - 0.35 * s.damp, low = 1 - 0.12 * clamp(s.v / 80, 0, 1), pan = Miroir.s * clamp(-(s.side || 0) / 6, -0.45, 0.45);
      /* de la limite d'adhérence (l'avant commence à chanter) à la glissade (l'arrière hurle), plus le patinage au départ et les freinages à la limite */
      const sl = Math.pow(clamp((s.beta - C[2]) / (C[3] - C[2]), 0, 1), 0.6), sing = Math.pow(clamp(((s.tx || 0) - 0.42) / 0.6, 0, 1), 1.1) * (s.front ? 0.75 : 0.6), lock = clamp((s.brk - 0.86) / 0.14, 0, 1) * clamp(s.v / 30, 0, 1) * (s.lock ? 0.26 + 0.6 * s.lock : 0.26);
      const kf = clamp(Math.max(sing, lock, sl * 0.35), 0, 1) * sp * tar, kr = clamp(Math.max(sl, s.spin * 0.8), 0, 1) * sp * tar;
      av.run(kf, C[0] * (0.7 + 0.14 * kf) * low, C[1] * 0.7, C[4] * dm * 0.34, dry, pan);
      const tear = s.dirt && on ? sl * sp * 0.3 : 0; ar.run(Math.max(kr, tear), C[0] * (tear ? 0.4 : 0.84 + 0.2 * kr) * low, tear ? 0 : C[1], C[4] * dm * 0.41, dry, pan);
      rl.f.frequency.setTargetAtTime(260 + s.v * 5, t, 0.1); rl.g.gain.setTargetAtTime(on * 0.045 * clamp(s.v / 70, 0, 1) * (s.surf === 1 ? 1.6 : 1) * (1 + 0.5 * s.damp), t, 0.1);
      ap.f.frequency.setTargetAtTime(150 + s.v * 2.2, t, 0.1); ap.g.gain.setTargetAtTime(tar * 0.2 * Math.pow(clamp((s.load - 0.45) / 0.5, 0, 1), 1.4) * sp * (1 - 0.5 * clamp(s.wet, 0, 1)), t, 0.07);          // appui : la gomme gronde avant de crier, on sent la limite venir
      /* ce qu'il y a sous les roues */
      const g = s.surf === 2 ? [230, 0.5, 0.5] : s.surf === 3 ? [1750, 0.55, 0.62] : s.dirt ? [560 + 500 * sl, 0.5, 0.07 + 0.2 * sl + 0.1 * s.spin] : null, sv = clamp(s.v / 22, 0, 1);
      if (g) { su.f.frequency.setTargetAtTime(g[0], t, 0.05); su.f.Q.setTargetAtTime(g[1], t, 0.05); } su.g.gain.setTargetAtTime(g ? g[2] * sv * on : 0, t, 0.05);
      wt.g.gain.setTargetAtTime(tar * clamp(s.wet, 0, 1) * (0.05 * clamp(s.v / 60, 0, 1) + 0.09 * Math.max(kf, kr)), t, 0.1);
      if (s.surf === 3 && s.v > 4 && on && Math.random() < 0.35) { pops++; Synth.burst(ctx, dest, t, 0.025, 'bandpass', 2600 + Math.random() * 3200, 4, 0.12 + 0.2 * Math.random()); }          // cailloux dans les passages de roue
      const pu1 = s.kerb && on ? 1 : 0, pu2 = s.flat && !pu1 ? 1 : 0; if (pu1 || pu2) { pu.playbackRate.setTargetAtTime(Math.max(2, s.v / (pu1 ? 0.8 : 2.1)) / 30, t, 0.03); pf.frequency.setTargetAtTime(pu1 ? 1500 : 420, t, 0.03); } pg.gain.setTargetAtTime((pu1 * 0.55 + pu2 * 1.4) * clamp(s.v / 12, 0, 1), t, 0.025);
      /* frottement contre le mur (tôle) ou les pneus (gomme), air de l'aileron ouvert, turbulences dans l'aspiration */
      sc.f.frequency.setTargetAtTime(s.soft ? 700 : 2300 + s.v * 14, t, 0.05); sc.g.gain.setTargetAtTime(clamp((s.scrape - 3) / 30, 0, 1) * 0.22, t, 0.04);
      air.f.frequency.setTargetAtTime(700 + s.v * 12, t, 0.08); air.g.gain.setTargetAtTime(s.drs ? 0.11 * clamp(s.v / 70, 0, 1.2) : 0, t, 0.07);
      bf.g.gain.setTargetAtTime(0.3 * clamp(s.draft, 0, 1) * clamp((s.v - 25) / 45, 0, 1), t, 0.2);
    }
    return { run, quiet() { const t = ctx.currentTime; av.quiet(); ar.quiet(); for (const g of [rl.g, ap.g, su.g, wt.g, sc.g, air.g, bf.g, pg]) g.gain.setTargetAtTime(0, t, 0.06); }, get pebbles() { return pops; } };
  }
  /* aileron mobile : le vérin (note qui monte ou descend) puis la butée */
  function flap(ctx, dest, t, open, v) {
    const o = ctx.createOscillator(), g = gain(ctx, 0, dest); o.type = 'triangle'; o.frequency.setValueAtTime(open ? 620 : 1500, t); o.frequency.exponentialRampToValueAtTime(open ? 1700 : 520, t + 0.09); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1 * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(g); o.start(t); o.stop(t + 0.14);
    Synth.burst(ctx, dest, t + 0.08, 0.06, 'bandpass', open ? 2700 : 1500, 2.2, 0.42 * v); Synth.burst(ctx, dest, t + 0.08, open ? 0.34 : 0.2, 'bandpass', open ? 1500 : 700, 0.6, (open ? 0.2 : 0.3) * v);
  }
  return { of, boucle, echap, prepare, voice, gomme, route, blow, bang, flap, jitter, gain, biq };
})();

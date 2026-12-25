'use strict';
/* =====================================================================
   CIRCUITS 8 (refonte, lot 5) : six circuits choisis là où il en manquait (docs/CIRCUITS.md).
   Avant : 33 circuits en GT et 27 en Grand Prix, mais 4 ou 5 en terre, rallycross, Legends et Super-modifieds, aucun grand triangle,
   aucun aérodrome, aucun paysage de volcan. Noms et tracés inventés ; dessinés par points de passage (tools/fermer-circuit.js).
   - Triangle des Moulins : trois virages tous différents (14°, 8° et 6° de dévers) : aucun réglage ne va aux trois.
   - Petit Ovale de la Gare : 900 m, un bout large et un bout serré, plus relevé.
   - Terre du Vieux-Chêne : ovale de terre à la ligne des stands coudée.
   - Rallycross des Sables : terre, asphalte, saut et tour joker au milieu des dunes.
   - Aérodrome de Clairvent : pistes d'avion et voies de roulage, plat et large, béton clair, grands freinages.
   - Circuit du Mont-Cendre : route de lave au pied d'un volcan, 44 m de dénivelé.
   Décors : 15zzzb-lieux.js. Temps de référence : tools/audit/tours-ref.js.
   ===================================================================== */
Object.assign(TRACKS, {
  moulins: { id: 'moulins', name: 'Triangle des Moulins', width: 24, bankDeg: 14, bankRamp: 150, apron: 4, apronOuter: 0, wallGap: 1, infield: 50, lapEst: 58, speedGoal: 78, theme: 'moulins', field: 28,
    segs: [['S', 1072.159], ['A', 143.768, 200, 14], ['S', 865.974], ['A', 94.409, 230, 8], ['S', 610.511], ['A', 121.823, 190, 6]] },
  gare: { id: 'gare', name: 'Petit Ovale de la Gare', width: 20, bankDeg: 13, bankRamp: 45, apron: 3, apronOuter: 0, wallGap: 1, infield: 28, lapEst: 21, speedGoal: 52, theme: 'gare', noLake: true, field: 18,
    segs: [['S', 228.945], ['A', 190.978, 78, 9], ['S', 228.945], ['A', 169.022, 56, 13]] },
  vieuxchene: { id: 'vieuxchene', name: 'Terre du Vieux-Chêne', width: 20, bankDeg: 10, bankRamp: 40, apron: 3, apronOuter: 0, wallGap: 1, infield: 30, lapEst: 26.5, speedGoal: 44, surface: 'dirt', gripK: 0.66, theme: 'vieuxchene', noLake: true, field: 18,
    segs: [['S', 220.833], ['A', 24.236, 170, 0], ['S', 60.598], ['A', 80.375, 64, 1], ['S', 28.934], ['A', 81.656, 64, 1], ['S', 308.648], ['A', 74.505, 62, 1], ['S', 32.935], ['A', 99.227, 62, 1]], bumps: [[0.4, 0.1], [0.62, 0.12]] },
  rx5: { id: 'rx5', aiR: 14, name: 'Rallycross des Sables', width: 13, bankDeg: 0, bankRamp: 1, apron: 9, apronOuter: 3, wallGap: 3, infield: 16, lapEst: 33, lapCat: 'rx', speedGoal: 38, noLake: true, theme: 'sables', terrain: true, jumps: true, field: 6,
    pal: { grass: [0xd9b77f, 0xd2b078], talus: 0xc9a46a, ground: 0xd6b27a, hills: [0xb8693e, 0xc27a4a, 0xa95f38, 0xcc8a58], mesa: true, trees: 'none', rise: 10, dunes: 8, rock: 0xc98f5c },
    mx: [5, 10], jk: [14, 0.12, 0.88], hl: [[8, 0.5, 1.6, 8]],
    segs: [['S', 229.821], ['A', 72.474, 24, 0], ['S', 56.89], ['A', 88.086, 26, 0], ['S', 43.376], ['A', -88.995, 22, 0], ['S', 44.979], ['A', 99.345, 24, 0], ['S', 62.082], ['A', 84.347, 40, 0], ['S', 36.604], ['A', -88.649, 26, 0], ['S', 50.189], ['A', 106.861, 24, 0], ['S', 110.361], ['A', 86.532, 24, 0]] },
  clairvent: { id: 'clairvent', aiR: 14, name: 'Aérodrome de Clairvent', width: 18, bankDeg: 0, bankRamp: 1, apron: 4, apronOuter: 4, wallGap: 8, infield: 14, lapEst: 81, speedGoal: 70, theme: 'aero', noLake: true, scape: 'plaine', asph: [0x63676a, 0x5d6164], field: 24,
    pal: { grass: [0x74994f, 0x6e924a], talus: 0x668a46, ground: 0x70954d, hills: [0x7a9460, 0x86a06a, 0x708a58, 0x90a874], peaks: 0.4, rise: 4, rock: 0x857f72, trees: 'loin' },
    rails: { kind: 'armco', near: 8, run: 'asphalt', depth: 24 },
    segs: [['S', 885], ['A', 90, 30, 0], ['S', 90], ['A', 90, 30, 0], ['S', 422.402], ['A', -135, 28, 0], ['S', 522.94], ['A', 90, 60, 0], ['S', 108.995], ['A', 45, 70, 0], ['S', 333.005], ['A', 90, 38, 0], ['S', 68], ['A', -90, 34, 0], ['S', 148.924], ['A', 48.576, 60, 0], ['S', 154.267], ['A', 41.424, 120, 0], ['S', 349.627], ['A', 90, 45, 0]], bumps: [[0.17, 0.04], [0.42, 0.05], [0.63, 0.04]] },
  cendre: { id: 'cendre', aiR: 14, name: 'Circuit du Mont-Cendre', width: 14, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 4, infield: 6, lapEst: 75, lapCat: 'gp', speedGoal: 84, theme: 'volcan', noLake: true, terrain: true, scape: 'lava', asph: [0x33363b, 0x2f3237], field: 24,
    pal: { grass: [0x55504c, 0x4f4a46], talus: 0x47413d, ground: 0x514b47, hills: [0x4a423e, 0x574b44, 0x423c39, 0x60534a], peaks: 1.2, rise: 30, rock: 0x4a4440, trees: 'none' },
    rails: { kind: 'armco', near: 4, run: 'gravel', depth: 22, zones: [[1, 1, 'tyre'], [11, 11, 'tyre'], [17, 17, 'tyre']] },
    pr: [[2, 0.5, 5], [4, 0.5, 13], [6, 0.5, 21], [8, 0.5, 30], [10, 0.5, 39], [11, 0.5, 44], [12, 0.6, 38], [14, 0.5, 27], [16, 0.4, 13], [16, 0.9, 6], [18, 0.5, 4], [20, 0.5, 2], [22, 0.4, 0]],
    segs: [['S', 938.614], ['A', 106.928, 24, 0], ['S', 84.511], ['A', -63.396, 200, 0], ['S', 63.447], ['A', 55.215, 170, 0], ['S', 115.898], ['A', 65.832, 90, 0], ['S', 195.052], ['A', -29.578, 180, 0], ['S', 259.717], ['A', 106.557, 24, 0], ['S', 213.483], ['A', -27.867, 110, 0], ['S', 139.624], ['A', -27.759, 200, 0], ['S', 689.223], ['A', 107.567, 26, 0], ['S', 177.608], ['A', 41.3, 100, 0], ['S', 76.898], ['A', -19.799, 420, 0], ['S', 251.261], ['A', 45, 70, 0]] }
});
const CIRCUITS8 = ['moulins', 'gare', 'vieuxchene', 'rx5', 'clairvent', 'cendre'];
for (const id of ['rx5', 'cendre']) {          // repères donnés en segments, convertis en fractions du tour (comme 05k-circuits5.js et 05q-circuits6.js)
  const d = TRACKS[id], T = d.segs.reduce((a, q) => a + segLen(q), 0), u = (i, f) => ((segS(d, i, f) % T) + T) % T / T;
  if (d.pr) d.prof = d.pr.map(([i, f, h]) => [u(i, f), h]).sort((a, b) => a[0] - b[0]);
  if (d.hl) d.hills = d.hl.map(([i, f, h, w]) => [u(i, f), h, w / T]);
  if (d.mx) d.mixed = [[u(d.mx[0], 0), u(d.mx[1], 1)]];
  if (d.jk) d.joker = { u0: u(d.jk[0], d.jk[1]), u1: u(d.jk[0], d.jk[2]) };
}
TRACK_ORDER.push(...CIRCUITS8);
/* circuits ajoutés à une discipline ; NEW_ROUNDS (« discipline:circuit ») : une saison déjà commencée garde son calendrier (13e-catcareer.js, champ calC) */
const NEW_ROUNDS = new Set();
function addTracks(disc, ids) { const D = DISC[disc]; for (const t of ids) if (!D.tracks.includes(t)) { D.tracks.push(t); NEW_ROUNDS.add(disc + ':' + t); } }
for (const [d, ts] of [['stock', ['moulins']], ['truck', ['moulins', 'gare', 'vieuxchene']], ['retro', ['moulins']], ['indy', ['moulins']], ['late', ['gare']], ['legends', ['gare']], ['smod', ['gare']], ['midget', ['gare', 'vieuxchene']],
  ['dirt', ['vieuxchene']], ['sprint', ['vieuxchene']], ['rx', ['rx5']], ['monster', ['rx5', 'vieuxchene']], ['gt', ['clairvent', 'cendre']], ['proto', ['clairvent', 'cendre']], ['hyper', ['clairvent', 'cendre']],
  ['gp', ['cendre']], ['fe', ['clairvent']], ['drift', ['clairvent']]]) addTracks(d, ts);
CFG.career.venues.push(
  { id: 'moulins', name: 'Triangle 400', track: 'moulins', laps: 7, sky: 'day', weather: { rainP: 0.15, windMax: 8, temp: 23 }, grip: 1, wear: 1.05, mist: 1.05, pay: 1.15, pts: 1, note: 'Grand triangle · trois virages, trois dévers, une ligne droite de 1 km' },
  { id: 'gare', name: 'Nuit de la Gare', track: 'gare', laps: 18, sky: 'night', weather: { rainP: 0.1, windMax: 3, temp: 20 }, grip: 1, wear: 1.05, mist: 1.1, pay: 1, pts: 1, note: 'Petit ovale en forme d\'œuf · un bout large, un bout serré', tone: 'night' },
  { id: 'vieuxchene', name: 'Classique du Vieux-Chêne', track: 'vieuxchene', laps: 14, sky: 'golden', weather: { rainP: 0.1, windMax: 4, temp: 25 }, grip: 1, wear: 1.1, mist: 1.05, pay: 1.05, pts: 1, note: 'Ovale de terre à la ligne droite coudée · deux bouts serrés' },
  { id: 'sables', name: 'Rallycross des Sables', track: 'rx5', laps: 7, sky: 'hot', weather: { rainP: 0, windMax: 7, temp: 34 }, grip: 0.98, wear: 1.1, mist: 1.05, pay: 1.05, pts: 1, note: 'Désert · terre et asphalte, saut, tour joker' },
  { id: 'clairvent', name: 'Grand Prix de Clairvent', track: 'clairvent', laps: 6, sky: 'day', weather: { rainP: 0.25, windMax: 10, temp: 19 }, grip: 1, wear: 1.1, mist: 1, pay: 1.15, pts: 1, note: 'Ancien aérodrome · plat et large, béton usé, grands freinages' },
  { id: 'montcendre', name: 'Grand Prix du Mont-Cendre', track: 'cendre', laps: 5, sky: 'golden', weather: { rainP: 0.2, windMax: 7, temp: 18 }, grip: 1, wear: 1.05, mist: 1.05, pay: 1.2, pts: 1, note: 'Au pied d\'un volcan · 44 m de dénivelé, S rapides dans la lave' }
);

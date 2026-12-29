'use strict';
/* =====================================================================
   CIRCUITS 5 : deux ovales de terre et deux circuits de rallycross, et des calendriers logiques par discipline.
   Avant : les Modifieds « terre » couraient sur deux ovales goudronnés, le circuit en 8 et la glace ; les Sprint cars dans le stade
   des camions monstres (10 voitures détruites sur 22 en simulation) ; le rallycross sur des ovales et un circuit en 8
   sans tour joker ; les Anciennes des années 70 sur la Boucle Sauvage et ses sauts (225 sorties de piste par course).
   Formats : voir 05i-tracks4.js (hl : collines, mx : terre, jk : tour joker, en segments). Lieux inventés.
   ===================================================================== */
Object.assign(TRACKS, {
  dirt3: { id: 'dirt3', name: 'Bullring de Terre Rouge', width: 18, bankDeg: 14, bankRamp: 40, apron: 3, apronOuter: 0, wallGap: 1, infield: 24, lapEst: 18.5, speedGoal: 38, surface: 'dirt', gripK: 0.64, theme: 'friday', asph: [0x96573c, 0x8f5138], pal: { apron: 0x7f4a34 },          // argile rouge : le nom le promet
    segs: [['S', 150], ['A', 180, 55, 1], ['S', 150], ['A', 180, 55, 1]], bumps: [[0.22, 0.1], [0.72, 0.1]] },
  dirt4: { id: 'dirt4', name: 'Ovale des Moissons', width: 22, bankDeg: 11, bankRamp: 60, apron: 3, apronOuter: 0, wallGap: 1, infield: 34, lapEst: 34, speedGoal: 50, surface: 'dirt', gripK: 0.68, theme: 'hills',
    segs: [['S', 420], ['A', 180, 125, 1], ['S', 420], ['A', 180, 125, 1]], bumps: [[0.12, 0.1], [0.38, 0.12], [0.62, 0.1], [0.88, 0.12]] },
  rx3: { id: 'rx3', aiR: 14, name: 'Rallycross des Pins', width: 13, bankDeg: 0, bankRamp: 1, apron: 9, apronOuter: 3, wallGap: 3, infield: 16, lapEst: 35.5, lapCat: 'rx', speedGoal: 38, noLake: true, theme: 'forest', terrain: true, jumps: true,
    pal: { grass: [0x3f7a3a, 0x3a7236], talus: 0x355f30, ground: 0x3b6a36, hills: [0x2f5e3a, 0x2a5534, 0x356a40, 0x2c5a37], peaks: 1.3, rise: 18, rock: 0x6d7466 },
    mx: [7, 12], jk: [2, 0.15, 0.85], hl: [[8, 0.5, 1.8, 8]],
    segs: [['S', 213.589], ['A', 45, 25, 0], ['S', 123.778], ['A', 67.62, 32, 0], ['S', 87.348], ['A', 87.936, 22, 0], ['S', 45.999], ['A', -62.543, 30, 0], ['S', 103.031], ['A', 57.933, 24, 0], ['S', 93.544], ['A', 95.856, 35, 0], ['S', 47.471], ['A', -74.932, 28, 0], ['S', 57.73], ['A', 86.82, 22, 0], ['S', 71.299], ['A', 56.31, 30, 0]] },
  rx4: { id: 'rx4', aiR: 14, name: 'Rallycross du Val d\'Ombre', width: 13, bankDeg: 0, bankRamp: 1, apron: 9, apronOuter: 3, wallGap: 3, infield: 16, lapEst: 30, lapCat: 'rx', speedGoal: 38, noLake: true, theme: 'rx', jumps: true,
    mx: [9, 13], jk: [6, 0.15, 0.85], hl: [[12, 0.5, 1.6, 8]],
    segs: []          // rempli plus bas (copie exacte du générateur)
  }
});
TRACKS.rx4.segs = [['S', 218.287], ['A', 75.964, 24, 0], ['S', 63.152], ['A', 2.726, 24, 0], ['S', 79.34], ['A', 82.875, 25, 0], ['S', 83.535], ['A', 73.443, 28, 0], ['S', 72.703], ['A', -87.013, 30, 0], ['S', 53.526], ['A', 58.57, 22, 0], ['S', 72.8], ['A', 93.691, 25, 0], ['S', 89.285], ['A', 59.744, 40, 0]];
for (const id of ['rx3', 'rx4']) {          // collines, terre et tour joker : positions données en segments, converties en fractions du tour
  const d = TRACKS[id], T = d.segs.reduce((a, q) => a + segLen(q), 0), u = (i, f) => ((segS(d, i, f) % T) + T) % T / T;
  if (d.hl) d.hills = d.hl.map(([i, f, h, w]) => [u(i, f), h, w / T]);
  if (d.mx) d.mixed = [[u(d.mx[0], 0), u(d.mx[1], 1)]];
  if (d.jk) d.joker = { u0: u(d.jk[0], d.jk[1]), u1: u(d.jk[0], d.jk[2]) };
}
TRACK_ORDER.push('dirt3', 'dirt4', 'rx3', 'rx4');
TRACKS.dirt3.field = 18; TRACKS.rx3.field = 6; TRACKS.rx4.field = 6;

/* calendriers : chaque discipline sur des circuits qui lui ressemblent */
{
  const set = (d, f) => { if (DISC[d]) DISC[d].tracks = f(DISC[d].tracks.slice()); };
  const drop = (...ids) => (ts) => ts.filter((t) => !ids.includes(t));
  const add = (...ids) => (ts) => ts.concat(ids.filter((t) => !ts.includes(t)));
  set('dirt', (ts) => add('dirt3', 'dirt4')(drop('short', 'eight', 'fnight', 'glace')(ts)));          // Modifieds « terre » : que de la terre
  set('sprint', (ts) => add('dirt3', 'dirt4')(drop('stadium', 'glace')(ts)));                         // Sprint cars : terre (et ovales courts goudronnés), plus le stade à sauts ni la glace
  set('midget', (ts) => add('dirt3', 'dirt4')(drop('stadium')(ts)));                                 // Midgets : plus le stade à sauts des camions monstres (2 voitures détruites, plus de 10 % du temps en l'air)
  set('rx', (ts) => add('rx3', 'rx4')(drop('dirt', 'eight', 'dirtlong', 'glace')(ts)));               // Rallycross : seulement des circuits avec tour joker et terre mêlée
  set('monster', (ts) => add('rx3', 'rx4', 'dirt4')(drop('eight')(ts)));                              // Camions monstres : terre, sauts ; plus de circuit en 8 goudronné
  set('truck', add('dirt4'));
  set('retro', drop('ring'));                                                                         // Anciennes : ovales des années 70, pas la Boucle Sauvage
  set('derby', add('dirt3'));
}
CFG.career.venues.push(
  { id: 'terrerouge', name: 'Nuit de Terre Rouge', track: 'dirt3', laps: 20, sky: 'night', weather: { rainP: 0.1, windMax: 3, temp: 22 }, grip: 1, wear: 1.1, mist: 1.1, pay: 1, pts: 1, note: 'Petit ovale de terre très relevé · glisses à pleine charge', tone: 'night' },
  { id: 'moissons', name: 'Classique des Moissons', track: 'dirt4', laps: 10, sky: 'golden', weather: { rainP: 0.15, windMax: 5, temp: 26 }, grip: 0.98, wear: 1.15, mist: 1.05, pay: 1.05, pts: 1, note: 'Grand ovale de terre entre les champs · poussière et ornières' },
  { id: 'pins', name: 'Rallycross des Pins', track: 'rx3', laps: 6, sky: 'grey', weather: { rainP: 0.45, windMax: 4, temp: 11 }, grip: 1, wear: 1.05, mist: 1.1, pay: 1.05, pts: 1, note: 'Forêt · terre et asphalte, saut, tour joker' },
  { id: 'valombre', name: 'Rallycross du Val d\'Ombre', track: 'rx4', laps: 7, sky: 'dusk', weather: { rainP: 0.3, windMax: 5, temp: 14 }, grip: 1, wear: 1, mist: 1.05, pay: 1.05, pts: 1, note: 'Terre et asphalte, saut, tour joker' },
  /* finales propres (13e-catcareer.js) : avant, Late models, Legends et Super-modifieds héritaient du « Championship Final 400 » du super-ovale,
     ramené sur un petit ovale à 8 tours (3 min, plus courte qu'une manche normale) ; les GT finissaient à l'« Hypercar Grand Final » */
  { id: 'fshort', name: 'Championnat des Ovales Courts', track: 'oldcon', laps: 14, sky: 'night', weather: { rainP: 0.15, windMax: 3, temp: 23 }, grip: 1, wear: 1.15, mist: 1.1, pay: 1.4, pts: 1.5, note: 'Finale sous les projecteurs · points ×1,5', tone: 'night' },
  { id: 'fgt', name: 'Finale GT Masters', track: 'vallon', laps: 9, sky: 'golden', weather: { rainP: 0.25, windMax: 5, temp: 22 }, grip: 1, wear: 1.1, mist: 1.1, pay: 1.4, pts: 1.5, note: 'Finale · points ×1,5 · course longue' }
);

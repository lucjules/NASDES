'use strict';
/* =====================================================================
   CIRCUITS 7 (audit 8, lot C) : deux circuits de Grand Prix vraiment rapides, dessinés selon les règles du § 2.6 (tools/audit/virages.js) :
   2 ou 3 épingles, 3 à 5 virages moyens, 3 à 5 virages rapides (rayon de 150 à 400 m), une courbe à fond, une ligne droite de plus de
   700 m. Avant, 13 des 16 circuits d'origine n'avaient aucun virage rapide : une monoplace y passait presque tout entre 100 et 180 km/h.
   Noms et tracés inventés ; dessinés par points de passage (tools/fermer-circuit.js, fromPoints), comme les circuits 6.
   Temps de référence réglé en Formule GP (lapCat) : 1,1 × le tour moyen d'une course de 4 tours (tools/harness/races.js), comme les autres
   circuits de Grand Prix (rapport 1,04 à 1,24, médiane 1,12).
   - Autodrome des Grands Prés : plat, au milieu des champs ; longue ligne des stands, grande courbe rapide, ligne droite de 900 m,
     un S rapide puis deux épingles.
   - Circuit des Hautes-Crêtes : tout en longueur sur une crête ; S rapides qui montent, épingle au sommet, longue descente.
   ===================================================================== */
Object.assign(TRACKS, {
  pres: { id: 'pres', aiR: 14, name: 'Autodrome des Grands Prés', width: 15, bankDeg: 0, bankRamp: 1, apron: 3, apronOuter: 3, wallGap: 6, infield: 8, lapEst: 81, lapCat: 'gp', speedGoal: 86, theme: 'hills', noLake: true, terrain: true, scape: 'country',
    pal: { grass: [0x5c9a45, 0x569240], talus: 0x4f8a3e, ground: 0x5a9644, hills: [0x5f8f4c, 0x6a9a54, 0x557f45, 0x76a25c], peaks: 0.5, rise: 4, rock: 0x7f7a6e },
    rails: { kind: 'armco', near: 6, run: 'asphalt', depth: 26, zones: [[11, 11, 'tyre'], [19, 19, 'tyre']] },
    pr: [[3, 0.5, 2], [7, 0.5, 3], [10, 0.5, 1], [13, 0.5, 2], [17, 0.5, 4], [20, 0.5, 1], [23, 0.5, 0]],
    segs: [['S', 789.673], ['A', 116.565, 20, 0], ['S', 184.587], ['A', -34.16, 240, 0], ['S', 175.538], ['A', 61.341, 90, 0], ['S', 257.121], ['A', 19.94, 350, 0], ['S', 306.711], ['A', 13.451, 500, 0], ['S', 908.606], ['A', 109.052, 24, 0], ['S', 210.648], ['A', 42.847, 200, 0], ['S', 128.797], ['A', -26.565, 110, 0], ['S', 107.951], ['A', -70.346, 180, 0], ['S', 80.287], ['A', 87.06, 22, 0], ['S', 414.398], ['A', 106.04, 110, 0], ['S', 12.309], ['A', -65.225, 200, 0]] },
  cretes: { id: 'cretes', aiR: 14, name: 'Circuit des Hautes-Crêtes', width: 14, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 4, infield: 6, lapEst: 79.5, lapCat: 'gp', speedGoal: 84, theme: 'hills', noLake: true, terrain: true, scape: 'mountain',
    pal: { grass: [0x4c8a40, 0x47823c], talus: 0x426f38, ground: 0x4a853e, hills: [0x46704a, 0x507a50, 0x3e6542, 0x5a8458], peaks: 1.4, rise: 34, rock: 0x7d786c },
    rails: { kind: 'armco', near: 4, run: 'gravel', depth: 22, zones: [[13, 13, 'tyre'], [1, 1, 'tyre']] },
    pr: [[2, 0.5, 2], [4, 0.5, 8], [6, 0.5, 15], [8, 0.5, 22], [10, 0.5, 28], [12, 0.5, 33], [13, 0.5, 35], [14, 0.5, 31], [16, 0.5, 22], [18, 0.3, 12], [18, 0.8, 3], [20, 0.5, 1], [21, 0.5, 0]],
    segs: [['S', 576.118], ['A', 137.726, 24, 0], ['S', 185.287], ['A', 34.679, 160, 0], ['S', 227.776], ['A', -14.207, 200, 0], ['S', 263.522], ['A', 21.801, 180, 0], ['S', 243.308], ['A', -32.735, 75, 0], ['S', 213.301], ['A', 24.459, 450, 0], ['S', 410.767], ['A', 130.281, 22, 0], ['S', 295.049], ['A', -42.31, 90, 0], ['S', 490.016], ['A', 97.442, 30, 0], ['S', 784.207], ['A', 66.297, 280, 0], ['S', 90.738], ['A', -63.435, 100, 0]] }
});
const CIRCUITS7 = ['pres', 'cretes'];
for (const id of CIRCUITS7) {          // relief : points [segment, fraction, hauteur] convertis en profil [fraction du tour, hauteur] (comme 05q-circuits6.js)
  const d = TRACKS[id], T = d.segs.reduce((a, q) => a + segLen(q), 0), u = (i, f) => ((segS(d, i, f) % T) + T) % T / T;
  d.prof = d.pr.map(([i, f, h]) => [u(i, f), h]).sort((a, b) => a[0] - b[0]);
}
TRACK_ORDER.push(...CIRCUITS7);
for (const [d, ts] of [['gp', CIRCUITS7], ['gt', CIRCUITS7], ['hyper', CIRCUITS7], ['proto', CIRCUITS7], ['freg', CIRCUITS7], ['indy', ['pres']]]) {
  const D = DISC[d]; if (!D) continue; for (const t of ts) if (!D.tracks.includes(t)) D.tracks.push(t);
}
CFG.career.venues.push(
  { id: 'grandspres', name: 'Grand Prix des Grands Prés', track: 'pres', laps: 5, sky: 'day', weather: { rainP: 0.25, windMax: 7, temp: 22 }, grip: 1, wear: 1.05, mist: 1.05, pay: 1.2, pts: 1, note: 'En pleine campagne · plat et très rapide, ligne droite de 900 m, deux épingles' },
  { id: 'hautescretes', name: 'Grand Prix des Hautes-Crêtes', track: 'cretes', laps: 5, sky: 'golden', weather: { rainP: 0.3, windMax: 8, temp: 17 }, grip: 1, wear: 1.05, mist: 1.05, pay: 1.2, pts: 1, note: 'Sur une crête · S rapides qui montent, épingle au sommet, longue descente' }
);

/* circuit par défaut (le premier de la liste) : le lieu naturel de la discipline. Avant : le derby sur un circuit en 8, les camions monstres
   sur un grand ovale, le drift sur un circuit de vitesse. surfTrack : la terre de la fiche de réalité des camions monstres ne change pas (05m-reel.js). */
DISC.monster.surfTrack = 'dirtlong';
for (const [d, t] of [['derby', 'derbyarena'], ['monster', 'stadium'], ['drift', 'drift']]) { const L = DISC[d].tracks, i = L.indexOf(t); if (i > 0) L.unshift(L.splice(i, 1)[0]); }

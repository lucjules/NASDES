'use strict';
/* =====================================================================
   GRANDS TRACÉS : les circuits de Grand Prix ont une vraie longueur (docs/CIRCUITS.md)
   14 des 28 circuits offerts au Grand Prix faisaient moins de 3,3 km (le plus court : 1,8 km, un tour de 40 s). Les vrais vont de 3,3
   à 7 km. Ils ne sont plus proposés au Grand Prix ; les huit lieux les plus marquants (rues, port, tunnel, désert, col) y reviennent en
   grand : le même dessin, agrandi de k (les droites ; les virages gardent leur rayon), avec la même largeur de piste. Les autres séries gardent le petit.
   lapEst : temps d'un Grand Prix (lapCat), 1,22 × Qualy.reference.
   ===================================================================== */
const GRANDS = {
  vallong: { of: 'vallon', k: 1.42, name: 'Vallon (grand tracé)', lapEst: 55 },
  cityg: { of: 'city', k: 1.95, name: 'Ville de nuit (grand tracé)', lapEst: 63 },
  urbaing: { of: 'urbain', k: 1.46, name: 'Quartier des Halles (grand tracé)', lapEst: 65 },
  portg: { of: 'port', k: 1.55, name: 'Docks du Levant (grand tracé)', lapEst: 64 },
  rivierag: { of: 'riviera', k: 1.44, name: 'Port-Azur (grand tracé)', lapEst: 67 },
  desertg: { of: 'desert', k: 1.4, name: 'Mirage (grand tracé)', lapEst: 64 },
  viaducg: { of: 'viaduc', k: 1.35, name: 'Viaduc des Gorges (grand tracé)', lapEst: 62 },
  colg: { of: 'col', k: 1.35, name: 'Col des Aiguilles (grand tracé)', lapEst: 65 }
};
/* trop courts pour un Grand Prix (moins de 3,3 km). Une saison déjà commencée les garde (champ calG, 13e-catcareer.js) */
const GP_COURTS = ['road', 'roads', 'rovalin', 'vallon', 'city', 'urbain', 'port', 'riviera', 'desert', 'viaduc', 'col', 'lacets', 'tirebouchon', 'dunes'];
/* un circuit permis dans cette discipline : ceux de la liste, et les anciens du Grand Prix (lien de défi, épreuve déjà commencée), qui ne sont plus proposés */
const trackOk = (D, v) => { const t = Versions.base(v) || v; return D.tracks.includes(t) || Fun.active() && FOUS.includes(t) || D.id === 'gp' && GP_COURTS.includes(t); };
/* agrandir le dessin de k en gardant le rayon des virages (les droites s'allongent d'autant) : la piste reste fermée et les freinages
   restent francs. Tout agrandi, on tournait à 300 km/h de moyenne. Épingles et virages enchaînés sans ligne droite : rayon agrandi aussi. */
function grandir(segs, k) {
  const N = segs.length, S = (i) => segs[(i + N) % N][0] === 'S', tan = (i) => Math.tan(Math.abs(segs[(i + N) % N][1]) * Math.PI / 360), fix = (i) => !S(i) && S(i - 1) && S(i + 1) && Math.abs(segs[(i + N) % N][1]) < 150;
  const add = (i) => (fix(i) ? (k - 1) * segs[(i + N) % N][2] * tan(i) : 0), r = (x) => Math.round(x * 1000) / 1000;
  return segs.map((s, i) => (s[0] === 'S' ? ['S', r(s[1] * k + add(i - 1) + add(i + 1))] : ['A', s[1], r(fix(i) ? s[2] : s[2] * k), s[3] || 0]));
}
for (const id in GRANDS) {
  const g = GRANDS[id], d = TRACKS[g.of];
  const n = TRACKS[id] = Object.assign({}, d, { id, name: g.name, base: g.of, lapEst: g.lapEst, lapCat: 'gp', speedGoal: Math.round(d.speedGoal * 1.3), segs: grandir(d.segs, g.k) });
  n.len = n.segs.reduce((a, s) => a + segLen(s), 0);
}
TRACK_ORDER.push(...Object.keys(GRANDS));
DISC.gp.tracks = DISC.gp.tracks.filter((t) => !GP_COURTS.includes(t)); addTracks('gp', Object.keys(GRANDS));
{ /* une manche de Grand Prix par grand tracé, comme celle du petit ; la finale de nuit en ville aussi */
  const V = CFG.career.venues, L = [['vallonv', 'vallong', 6], ['citynight', 'cityg', 6], ['halles', 'urbaing', 5], ['docks', 'portg', 6], ['azur', 'rivierag', 5], ['mirage', 'desertg', 5], ['gorges', 'viaducg', 5], ['colgp', 'colg', 5]];
  for (const [v, track, laps] of L) { const o = V.find((x) => x.id === v); if (o) V.push(Object.assign({}, o, { id: v + 'g', track, laps })); }
  const f = V.find((x) => x.id === 'fgp'); if (f) { f.track = 'cityg'; f.laps = 9; }
}

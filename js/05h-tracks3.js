'use strict';
/* =====================================================================
   5i. CIRCUITS OVALIA 3 · 1re série (lot 6) : col de montagne, quartier urbain de jour, cuvette très inclinée, lac gelé,
   viaduc et tunnels, désert, forêt, port industriel. Lieux inventés (aucune copie de circuit réel).
   pal : couleurs du lieu (herbe, talus, sol, montagnes lointaines, arbres) · terrain : sol en relief autour de la piste
   tunnels : [segment, début, fin] (fractions du segment) · gorge : vallée et rivière qui passent sous la piste (pont)
   bankBonus : dans les virages très inclinés, le dévers plaque la voiture (plus d'adhérence)
   Niveaux : rien en Ultra bas, décor léger en Bas, complet en Haut, dense en Hyper, petits détails en plus en Hyper Max.
   ===================================================================== */
let WORLD_MAX = false;          // Hyper Max : posé par 15r-tracks3.js avant la construction du décor
Object.assign(TRACKS, {
  col: { id: 'col', aiR: 14, name: 'Col des Aiguilles', width: 14, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 2, infield: 12, lapEst: 66, speedGoal: 56, theme: 'alpine', noLake: true, terrain: true,
    pal: { grass: [0x6a9a52, 0x62914c], talus: 0x7d7a72, ground: 0x5f8550, hills: [0x6f7b86, 0x7c8590, 0x66727d, 0x8a929c], peaks: 2.6, snow: true, rise: 70, rock: 0x86827a, snowLine: 34 },
    rails: { kind: 'armco', near: 2, run: 'gravel', depth: 8 },
    segs: [['S', 450], ['A', 90, 45, 0], ['S', 260], ['A', -165, 24, 0], ['S', 230], ['A', 165, 26, 0], ['S', 327.395], ['A', 70, 80, 0], ['A', -40, 60, 0], ['S', 180], ['A', 110, 50, 0], ['S', 730.505], ['A', 60, 70, 0], ['A', 70, 90, 0]],
    hills: [[0.27, 34, 0.085], [0.45, 26, 0.08], [0.66, 12, 0.07]] },
  urbain: { id: 'urbain', aiR: 14, name: 'Quartier des Halles', width: 13, bankDeg: 0, bankRamp: 1, apron: 1.5, apronOuter: 1.5, wallGap: 1.5, infield: 5, lapEst: 62, speedGoal: 52, theme: 'urban', noLake: true, asph: [0x595b5f, 0x56595c],
    pal: { grass: [0xa9adb3, 0xa2a6ac], talus: 0x8d9198, ground: 0x7d8189, hills: [0x8f9aa8, 0x99a3b0, 0x86919f, 0xa1aab6], peaks: 0.45, trees: 'none' },
    segs: [['S', 420], ['A', 90, 30, 0], ['S', 200], ['A', -90, 28, 0], ['S', 140], ['A', 90, 30, 0], ['S', 260], ['A', 90, 35, 0], ['S', 375.381], ['A', -25, 40, 0], ['A', 50, 40, 0], ['A', -25, 40, 0], ['S', 180], ['A', 90, 30, 0], ['S', 513], ['A', 90, 40, 0]] },
  bowl: { id: 'bowl', name: 'Cuvette de Granit', width: 18, bankDeg: 30, bankRamp: 40, apron: 3, apronOuter: 0, wallGap: 1, infield: 26, lapEst: 18.5, speedGoal: 52, theme: 'bowl', bankBonus: 0.9,
    segs: [['S', 200], ['A', 180, 75, 1], ['S', 200], ['A', 180, 75, 1]] },
  glace: { id: 'glace', aiR: 14, name: 'Lac Gelé', width: 16, bankDeg: 0, bankRamp: 1, apron: 3, apronOuter: 3, wallGap: 4, infield: 18, lapEst: 38.5, speedGoal: 46, theme: 'ice', noLake: true, surface: 'ice', gripK: 0.56, asph: [0xd5e2ee, 0xcbd9e6],
    pal: { grass: [0xeef3f8, 0xe5ecf3], apron: 0xb8c4d0, talus: 0xdfe8f0, ground: 0xe6edf4, hills: [0xdfe7ef, 0xcfd9e3, 0xe8eef4, 0xc5d0dc], peaks: 1.7, snow: true, trees: 'snow' },
    segs: [['S', 300], ['A', 150, 60, 0], ['S', 376.41], ['A', 30, 60, 0], ['S', 100], ['A', 120, 50, 0], ['S', 234.641], ['A', 60, 60, 0]] },
  /* troisième lac du Trophée des Glaces (13p-epreuves.js). Il n'est ni dans TRACK_ORDER ni dans les listes des catégories : on n'y court que sur invitation, il n'a donc pas de classement mondial */
  sapins: { id: 'sapins', aiR: 13, name: 'Étang des Sapins', width: 13, bankDeg: 0, bankRamp: 1, apron: 3, apronOuter: 3, wallGap: 4, infield: 12, lapEst: 45, speedGoal: 30, theme: 'ice', noLake: true, surface: 'ice', gripK: 0.62, asph: [0xcfe0ee, 0xc5d7e6],
    pal: { grass: [0xeef3f8, 0xe5ecf3], apron: 0xb8c4d0, talus: 0xdfe8f0, ground: 0xe6edf4, hills: [0xdfe7ef, 0xcfd9e3, 0xe8eef4, 0xc5d0dc], peaks: 1.4, snow: true, trees: 'snow' },
    segs: [['S', 150], ['A', 120, 30, 0], ['S', 90], ['A', -60, 26, 0], ['S', 110], ['A', 120, 34, 0], ['S', 150], ['A', 120, 30, 0], ['S', 90], ['A', -60, 26, 0], ['S', 110], ['A', 120, 34, 0]] },
  viaduc: { id: 'viaduc', aiR: 14, name: 'Viaduc des Gorges', width: 15, bankDeg: 0, bankRamp: 1, apron: 3, apronOuter: 2, wallGap: 3, infield: 18, lapEst: 62.5, speedGoal: 61, theme: 'gorge', noLake: true, terrain: true,
    pal: { grass: [0x4f8a45, 0x488140], talus: 0x7b766b, ground: 0x4d7d45, hills: [0x5d7a5a, 0x6a6f63, 0x55734f, 0x707a6a], peaks: 1.8, rise: 45, rock: 0x8a8478 },
    rails: { kind: 'armco', near: 3, run: 'gravel', depth: 14 },
    segs: [['S', 500], ['A', 75, 70, 0], ['S', 196.077], ['A', -60, 240, 0], ['S', 96.077], ['A', 120, 45, 0], ['S', 531.763], ['A', 105, 60, 0], ['S', 857.724], ['A', -30, 80, 0], ['A', 150, 55, 0]],          // audit 8, lot C : le virage 3 passe de 60 à 240 m de rayon (même sommet, lignes droites voisines raccourcies : tools/audit/elargir.js)
    tunnels: [[2, 0.12, 0.88], [4, 0.1, 0.9]], gorge: { seg: 6, f: 0.5, w: 70 }, hills: [[0.42, 17, 0.1], [0.2, 8, 0.05]] },
  desert: { id: 'desert', aiR: 14, name: 'Mirage', width: 18, bankDeg: 0, bankRamp: 1, apron: 5, apronOuter: 5, wallGap: 6, infield: 30, lapEst: 60.5, speedGoal: 68, theme: 'desert', noLake: true, terrain: true, asph: [0x5e5a53, 0x5a564f],
    pal: { grass: [0xd9b77f, 0xd2b078], talus: 0xc9a46a, ground: 0xd6b27a, hills: [0xb8693e, 0xc27a4a, 0xa95f38, 0xcc8a58], mesa: true, trees: 'none', rise: 10, dunes: 9, rock: 0xc98f5c },
    rails: { kind: 'armco', near: 6, run: 'gravel', depth: 26 },
    segs: [['S', 800], ['A', 60, 120, 0], ['S', 300], ['A', 120, 60, 0], ['S', 786.296], ['A', -45, 100, 0], ['A', 90, 70, 0], ['S', 427.84], ['A', 135, 80, 0], ['S', 200]],
    hills: [[0.33, 5, 0.06], [0.62, 7, 0.07]] },
  foret: { id: 'foret', aiR: 14, name: 'Forêt des Brumes', width: 13, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 3, infield: 14, lapEst: 44.5, speedGoal: 54, theme: 'forest', noLake: true, terrain: true,
    pal: { grass: [0x3f7a3a, 0x3a7236], talus: 0x355f30, ground: 0x3b6a36, hills: [0x2f5e3a, 0x2a5534, 0x356a40, 0x2c5a37], peaks: 1.3, rise: 18, rock: 0x6d7466 },
    rails: { kind: 'armco', near: 3, run: 'gravel', depth: 12 },
    segs: [['S', 380], ['A', 70, 50, 0], ['A', -50, 60, 0], ['S', 200], ['A', 120, 40, 0], ['S', 57.059], ['A', -80, 45, 0], ['A', 100, 50, 0], ['S', 150], ['A', 60, 80, 0], ['S', 511.779], ['A', 140, 45, 0]],
    hills: [[0.26, 8, 0.06], [0.46, 12, 0.07], [0.72, 9, 0.06]] },
  port: { id: 'port', aiR: 14, name: 'Docks du Levant', width: 16, bankDeg: 0, bankRamp: 1, apron: 3, apronOuter: 3, wallGap: 2, infield: 10, lapEst: 56.5, speedGoal: 54, theme: 'port', noLake: true, asph: [0x5c5e62, 0x595b5f],
    pal: { grass: [0x9a9ea3, 0x94989d], talus: 0x7d8186, ground: 0x878b91, hills: [0x7f8c99, 0x8996a2, 0x76838f, 0x93a0ab], peaks: 0.6, trees: 'none' },
    segs: [['S', 600], ['A', 90, 35, 0], ['S', 250], ['A', 90, 35, 0], ['S', 350], ['A', -90, 30, 0], ['S', 150], ['A', 90, 30, 0], ['S', 200], ['A', 90, 40, 0], ['S', 440], ['A', 90, 50, 0]] }
});
TRACK_ORDER.push('col', 'urbain', 'bowl', 'glace', 'viaduc', 'desert', 'foret', 'port');
for (const [d, ts] of [['stock', ['bowl', 'desert']], ['truck', ['bowl']], ['late', ['bowl']], ['retro', ['bowl']], ['legends', ['bowl']], ['dirt', ['glace']], ['sprint', ['glace']],
  ['gt', ['col', 'urbain', 'viaduc', 'desert', 'foret', 'port']], ['gp', ['urbain', 'viaduc', 'desert', 'port', 'col']], ['hyper', ['col', 'viaduc', 'desert', 'foret', 'port', 'urbain']],
  ['proto', ['desert', 'viaduc', 'col']], ['indy', ['desert', 'urbain', 'port', 'bowl']], ['rx', ['glace']], ['drift', ['port', 'glace', 'urbain']], ['fe', ['urbain', 'port']]]) {
  const D = DISC[d]; if (!D) continue; for (const t of ts) if (!D.tracks.includes(t)) D.tracks.push(t);
}
CFG.career.venues.push(
  { id: 'colgp', name: 'Grand Prix du Col des Aiguilles', track: 'col', laps: 5, sky: 'day', weather: { rainP: 0.25, windMax: 7, temp: 11 }, grip: 0.99, wear: 1.05, mist: 1.1, pay: 1.15, pts: 1, note: 'Col de montagne · épingles, 45 m de dénivelé, air frais' },
  { id: 'halles', name: 'Circuit des Halles', track: 'urbain', laps: 6, sky: 'day', weather: { rainP: 0.25, windMax: 3, temp: 23 }, grip: 0.98, wear: 1, mist: 1, pay: 1.1, pts: 1, note: 'Rues du centre-ville · murs tout près, chicane' },
  { id: 'granite', name: 'Granite Bowl 250', track: 'bowl', laps: 24, sky: 'night', weather: { rainP: 0.1, windMax: 3, temp: 22 }, grip: 1, wear: 1.15, mist: 1.1, pay: 1.05, pts: 1, note: 'Cuvette à 30° de dévers · tours de 20 s, contact garanti', tone: 'night' },
  { id: 'icelake', name: 'Trophée du Lac Gelé', track: 'glace', laps: 9, sky: 'dawn', weather: { rainP: 0, windMax: 4, temp: -9 }, grip: 1, wear: 0.8, mist: 1.15, pay: 1.1, pts: 1, note: 'Course sur glace · adhérence très faible, neige qui tombe' },
  { id: 'gorges', name: 'Viaduc des Gorges', track: 'viaduc', laps: 5, sky: 'golden', weather: { rainP: 0.25, windMax: 6, temp: 18 }, grip: 1, wear: 1, mist: 1, pay: 1.15, pts: 1, note: 'Deux tunnels et un viaduc au-dessus de la rivière' },
  { id: 'mirage', name: 'Mirage 300', track: 'desert', laps: 6, sky: 'hot', weather: { rainP: 0.02, windMax: 8, temp: 39 }, grip: 0.97, wear: 1.2, mist: 1, pay: 1.15, pts: 1, note: 'Désert brûlant · très longue ligne droite, pneus à surveiller' },
  { id: 'brumes', name: 'Forêt des Brumes', track: 'foret', laps: 7, sky: 'dawn', weather: { rainP: 0.35, windMax: 3, temp: 14 }, grip: 1, wear: 1, mist: 1.05, pay: 1.05, pts: 1, note: 'Route étroite sous les arbres · montées et descentes' },
  { id: 'docks', name: 'Docks du Levant GP', track: 'port', laps: 7, sky: 'dusk', weather: { rainP: 0.3, windMax: 7, temp: 20 }, grip: 1, wear: 1, mist: 1, pay: 1.1, pts: 1, note: 'Port industriel · conteneurs, grues et quais' }
);

/* ---------- sections particulières : tunnels, pont au-dessus de la gorge ---------- */
const segLen = (sd) => (sd[0] === 'S' ? sd[1] : Math.abs(sd[1]) * Math.PI / 180 * sd[2]);
function segS(d, i, f) { if (Track.def === d && Track.segPos) return Track.segPos(i, f); let u = 0; for (let k = 0; k < i; k++) u += segLen(d.segs[k]); return u + f * segLen(d.segs[i]) - d.segs[0][1] / 2; }          // lot C : d'après la piste construite (raccordements), sinon d'après le tracé          // abscisse depuis la ligne d'arrivée
const Feat = { tun: [], brg: [], gorge: null };
const inRange = (s, R) => { for (const [a, b] of R) if (Track.wrap(s - a) <= b - a) return true; return false; };
function trackBridge(s) { return Feat.brg.length > 0 && inRange(s, Feat.brg); }
function trackTunnel(s) { return Feat.tun.length > 0 && inRange(s, Feat.tun); }
function gorgeDist(x, z) { const G = Feat.gorge; if (!G) return 1e9; const t = (x - G.x) * G.rx + (z - G.z) * G.rz, d = Math.abs((x - G.x) * G.nx + (z - G.z) * G.nz); return t > G.lin ? Math.hypot(d, t - G.lin) : d; }          // distance à la rivière (elle vient de l'extérieur et finit dans un étang, côté intérieur)
function trackGorge(x, z) { return !!Feat.gorge && gorgeDist(x, z) < Feat.gorge.w + 6; }
{
  const cf = Track.configure;
  Track.configure = function (d) {
    const O = cf.apply(this, arguments); Feat.tun = []; Feat.brg = []; Feat.gorge = null;
    for (const [i, a, b] of d.tunnels || []) Feat.tun.push([segS(d, i, a), segS(d, i, b)]);
    if (d.gorge) {
      const f = Track.frame(segS(d, d.gorge.seg, d.gorge.f), {}); Feat.gorge = { x: f.x, z: f.z, nx: f.lz, nz: -f.lx, rx: f.lx, rz: f.lz, w: d.gorge.w };          // la rivière coule dans l'axe latéral, perpendiculaire à la piste
      const G = Feat.gorge, o = {}, q = {}, sG = segS(d, d.gorge.seg, d.gorge.f); G.lin = 260;
      for (let t = 30; t < 900; t += 4) { Track.project(G.x + G.rx * t, G.z + G.rz * t, q); if (Math.abs(q.lat) < Track.HW + G.w + 40 && Math.abs(Track.wrapDelta(q.s, sG)) > 150) { G.lin = clamp(t - G.w - 50, 50, 260); break; } }          // l'étang reste loin de l'autre côté du circuit
      let st = null;
      for (let s = 0; s <= Track.total; s += 2) { Track.frame(s, o); const on = gorgeDist(o.x, o.z) < d.gorge.w - 4; if (on && st == null) st = s; if (!on && st != null) { Feat.brg.push([st, s]); st = null; } }
      if (st != null) Feat.brg.push([st, Track.total]);
    }
    if (Feat.tun.length || Feat.brg.length) O.stands = O.stands.filter(([a, b]) => { for (let s = a - 20; s <= b + 20; s += 8) if (trackTunnel(s) || trackBridge(s)) return false; return true; });          // pas de tribune dans un tunnel ni sur le pont
    O.stands = standsClear(O); O.gravel = gravelZones(O);
    return O;
  };
}
/* virages très inclinés : le dévers plaque la voiture (l'IA en tient compte par carPerf) */
{
  const cp = carPerf;
  carPerf = function (car, out) {
    const r = cp.apply(this, arguments), k = Track.def && (Track.def.bankBonus || (Track.def.bankDeg > 0 ? 0.6 : 0));          // audit 6 : le dévers aide sur tous les ovales (avant : seulement la Cuvette)
    if (k && car.pj && Math.abs(car.pj.lat) <= Track.HW) { const b = Math.abs(car.pj.bank || 0); if (b > 0.03) r.grip *= 1 + k * Math.tan(b); }
    return r;
  };
}

/* ---------- terrain : grille en relief autour de la piste (même relief que le décor soulevé), vallée de la rivière ---------- */
let FLAT_PADS = [];          // [x, z, rayon] : emplacements de gros objets du décor, où le sol en relief reste plat (pas de dune dessous)
let TERRAIN = null;          // grille de hauteurs du dernier terrain construit (pour poser des objets sur le vrai sol)
/* hauteur du sol en (x, z) : le terrain en relief s'il existe, sinon le relief de la piste qui retombe au loin */
function groundAt(x, z) {
  const T = TERRAIN;
  if (T && T.def === Track.def) {
    const gx = clamp((x - T.x0) / T.cell, 0, T.nx - 1e-6), gz = clamp((z - T.z0) / T.cell, 0, T.nz - 1e-6), i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, H = T.H, W = T.W;
    return (H[j * W + i] * (1 - fx) + H[j * W + i + 1] * fx) * (1 - fz) + (H[(j + 1) * W + i] * (1 - fx) + H[(j + 1) * W + i + 1] * fx) * fz - 0.32;
  }
  if (!Track.hasRelief) return 0;
  const pj = groundAt._pj || (groundAt._pj = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 }); Track.project(x, z, pj, pj.s);
  const a = Math.abs(pj.lat) - (Track.HW + 14); return Track.reliefAt(pj.s) * (a <= 0 ? 1 : 1 - smooth01(a / 90));
}
/* une tribune ne se construit que sur un terrain qui appartient à SA portion de piste : pas coincée entre deux bouts de route
   (avant, au Col, la tribune de la ligne droite arrière était posée entre l'aller et le retour de l'épingle : le sol sous elle
   suivait l'autre route, 22 m plus bas, et son toit penchait comme une grande dalle grise qui flotte) */
function standsClear(O) {
  const lat0 = O.standLat, pj = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 }, f = {}, out = [];
  for (const [a, b, t, main] of O.stands) {
    const l1 = lat0 + 2.5, l2 = lat0 - t * 1.8 - 6;
    const ok = (s) => { const sw = ((s % O.total) + O.total) % O.total, e0 = O.hasRelief || O.bridge ? O.elevAt(sw) : 0; O.frame(sw, f);
      for (let l = l1; l >= l2; l -= 3) { O.project(f.x + f.lx * l, f.z + f.lz * l, pj, sw); if (Math.abs(O.wrapDelta(pj.s, sw)) < 60) continue;
        if (Math.abs(pj.lat) < O.HW + 12 || ((O.hasRelief || O.bridge) && Math.abs(O.elevAt(pj.s) - e0) > 1.5)) return false; }          // une autre route dessous, ou un sol à une autre hauteur
      return true; };
    let st = null; const mn = Math.min(30, b - a - 1);
    for (let s = a; s < b; s += 4) { const g = ok(s); if (g && st === null) st = s; if (!g && st !== null) { if (s - st >= mn) out.push([st, s, t, main]); st = null; } }
    if (st !== null && b - st >= mn) out.push([st, b, t, main]);
  }
  return out;
}
/* bacs à gravier à l'extérieur des virages des circuits routiers (avant : de l'herbe partout, sans terre ni gravier) :
   [s début, s fin, latéral min, latéral max]. Ils ralentissent fort (05-car.js : surface 3) */
const GRAVEL_THEMES = new Set(['city', 'urban', 'port', 'riviera', 'driftzone', 'scrap', 'stadium', 'bowl', 'ice', 'quarry', 'rx', 'ombre', 'fair', 'old', 'friday', 'giant', 'town', 'ring', 'brick', 'aero']);          // aero : autour d'une piste d'avion, de l'herbe rase et du béton
function gravelZones(O) {
  const d = O.def, out = []; if (!d || !d.segs || d.rails || d.bankDeg >= 3 || O.dirt || d.surface === 'ice' || d.mixed || O.cross || GRAVEL_THEMES.has(d.theme)) return out;
  const AO = d.apronOuter || 0;
  for (let k = 0; k < d.segs.length; k++) {
    const g = d.segs[k]; if (g[0] !== 'A' || Math.abs(g[1]) < 30 || g[2] > 170) continue;
    const s0 = segS(d, k, 0.3), s1 = segS(d, k, 1) + clamp(g[2] * 0.45, 14, 45);
    if (g[1] > 0) { const a = O.wallLat + 0.6, b = -(O.HW + AO + 1.2); if (AO > 0 && b - a >= 2.5) out.push([s0, s1, a, b]); }          // (sans bas-côté extérieur, c'est un dégagement en asphalte)          // virage à gauche : l'extérieur est à droite (mur extérieur)
    else { const a = O.apronLat + 1.2, b = Math.min(O.infLat - 0.8, a + 22); if (b - a >= 2.5) out.push([s0, s1, a, b]); }
  }
  return out;
}
Track.gravelAt = (s, lat) => { if (Track.def.rails) return Barriers.runoff(s, lat) === 3;          // rambardes variables : le dégagement dessiné (04g-barriers.js)
  const G = Track.gravel; if (!G || !G.length) return false; for (const g of G) if (lat > g[2] && lat < g[3] && Track.wrap(s - g[0]) <= g[1] - g[0]) return !Track.inPit(s, lat); return false; };
/* dunes : crêtes ondulées poussées par le vent, pente douce au vent et face d'avalanche plus raide ; hauteur 0..1
   (avant : des ellipses plates à 8 facettes, presque enterrées, qui faisaient des taches pâles sur le sable) */
function duneAt(x, z) {
  const u = x * 0.94 + z * 0.34, v = -x * 0.34 + z * 0.94;
  const w = u / 80 + 0.38 * Math.sin(v * 0.0105) + 0.17 * Math.sin(v * 0.027 + 1.3), p = w - Math.floor(w);
  const prof = p < 0.7 ? smooth01(p / 0.7) : 1 - smooth01((p - 0.7) / 0.3);
  return prof * (0.5 + 0.5 * (0.5 + 0.5 * Math.sin(v * 0.0062 + Math.sin(u * 0.0041) * 2)));
}
function buildTerrain(parent, LV) {
  const d = Track.def, P = d.pal || {}, HW = Track.HW, o = {}, pj = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 };
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let s = 0; s < Track.total; s += 8) { Track.frame(s, o); x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); z0 = Math.min(z0, o.z); z1 = Math.max(z1, o.z); }
  const MG = LV >= 0 ? 340 : 170, cell = LV >= 3 ? 8 : LV >= 2 ? 11 : LV >= 0 ? 16 : 22; x0 -= MG; x1 += MG; z0 -= MG; z1 += MG;          // Ultra bas : mailles de 22 m (plan 2027, lot 3 : budget de 70 000 triangles) ; lot 7 : la marge de 340 m (170 m en Ultra bas, pour le budget) était tombée dans ce commentaire depuis le lot 3
  const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), W = nx + 1, n = W * (nz + 1);
  const DH = new Float32Array(n), SABLE = P.sable != null ? rgb(P.sable) : null;          // dunes au milieu de l'herbe : le sable sur les crêtes, l'herbe dans les creux
  const H = new Float32Array(n), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), rise = P.rise || 0, G = Feat.gorge, TN = Feat.tun;
  const fall = (lat, s) => { const a = Math.abs(lat) - (HW + 14) - (s == null ? 0 : Barriers.depth(s, lat)); return a <= 0 ? 1 : 1 - smooth01(a / 90); };          // rambardes variables : le sol reste plat jusqu'au fond du dégagement
  // dunes : pas sous les tribunes (côté extérieur) ni sous les stands (côté intérieur), où le décor doit rester à plat
  const DUNE = P.dunes || 0, PT = CFG.pit, pitMid = (PT.entryS + PT.exitS) / 2, pitHalf = Math.abs(PT.exitS - PT.entryS) / 2;
  const duneMask = (s, lat, x, z) => { let m = 0, pm = 0;
    for (const [px, pz, r] of FLAT_PADS) pm = Math.max(pm, 1 - smooth01((Math.hypot(x - px, z - pz) - r) / 30));
    if (lat < 0) for (const [a, b] of Track.stands || []) { const d = Math.max(0, Track.wrapDelta(a, s), Track.wrapDelta(s, b)); m = Math.max(m, 1 - smooth01((d - 10) / 50)); }
    else { const d = Math.max(0, Math.abs(Track.wrapDelta(s, pitMid)) - pitHalf); m = Math.max(m, 1 - smooth01((d - 30) / 60)); }
    return Math.max(m * (1 - smooth01((Math.abs(lat) - (HW + 95)) / 40)), pm); };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = j * W + i, x = x0 + i * cell, z = z0 + j * cell; Track.project(x, z, pj, pj.s);
    const al = Math.abs(pj.lat); let h = Track.elevAt(pj.s) * fall(pj.lat, pj.s);
    if (rise) h += rise * smooth01((al - 110) / 320) * (0.55 + 0.45 * Math.sin(x * 0.0071 + Math.cos(z * 0.0053) * 2.1) * Math.cos(z * 0.0061 - x * 0.0023));          // les pentes remontent loin de la piste
    if (TN.length) {          // tunnels : la montagne qu'ils traversent (le terrain monte à quelques mètres des parois ; la voûte et ses rochers ferment le dessus)
      let tp = 0; for (const [a, b] of TN) { const ds = Math.max(0, Track.wrapDelta(a, pj.s), Track.wrapDelta(pj.s, b)); tp = Math.max(tp, 1 - smooth01(ds / 60)); }
      if (tp > 0) { const out = pj.lat > 0 ? pj.lat - Track.apronLat : Track.wallLat - pj.lat; h += tp * 30 * smooth01((out - 13) / 26) * (1 - smooth01((al - 220) / 140)) * (0.8 + 0.2 * Math.sin(pj.s * 0.03)); }
    }
    if (DUNE) { const dh = DUNE * duneAt(x, z) * (SABLE ? smooth01((al - (HW + 9) - Barriers.depth(pj.s, pj.lat)) / 20) * (0.45 + 0.55 * smooth01(0.5 + 0.8 * Math.sin(x * 0.019 + Math.sin(z * 0.013) * 2) * Math.cos(z * 0.017 - x * 0.006))) : smooth01((al - (HW + 26) - Barriers.depth(pj.s, pj.lat)) / 46)) * (1 - duneMask(pj.s, pj.lat, x, z)); h += dh; DH[k] = dh; }          // dunes de sable (désert)
    if (G) { const gd = gorgeDist(x, z); if (gd < G.w) h = h * smooth01((gd - 18) / (G.w - 18)) - 1.4 * (1 - smooth01((gd - 14) / 10)); }          // vallée : le sol redescend vers la rivière
    h = Decors.sol(h, x, z, pj);          // cours d'eau, buttes, rivage (05pb-decors.js)
    { const e = Math.min(i, j, nx - i, nz - j) * cell; if (e < 120) h = -1.3 + (h + 1.3) * smooth01(e / 120); }          // le pays redescend en pente douce vers le sol plat (avant : une marche de plusieurs mètres au bord du terrain)
    if (i === 0 || j === 0 || i === nx || j === nz) h = -1.3;          // bord : rejoint le sol plat
    H[k] = h; pos[k * 3] = x; pos[k * 3 + 1] = h - 0.32; pos[k * 3 + 2] = z;
  }
  /* nulle part le sol ne passe au-dessus de la route : entre deux branches d'une épingle en pente, plus proches qu'une maille, un
     triangle allait d'un sommet à la hauteur de la branche du haut jusque sur le bord de la branche du bas (Port-Azur : 40 cm de
     terrain sur l'asphalte). Les sommets du triangle qui couvre chaque point de la route sont redescendus sous elle */
  for (let s = 0; s < Track.total; s += 2) { Track.frame(s, o); const e0 = Track.elevAt(s);
    const tn = TN.some(([a, b]) => Track.wrapDelta(a, s) < 12 && Track.wrapDelta(s, b) < 12), l0 = tn ? -HW - 0.5 : Math.min(-HW - 0.5, Track.wallLat, Barriers.outer(s)) - 0.6, l1 = tn ? HW + 0.5 : Math.max(HW + 0.5, Track.innerAt ? Track.innerAt(s) : Track.infLat) + 0.6, nk = Math.ceil((l1 - l0) / 2.4);          // jusqu'aux protections (sauf dans un tunnel, où la montagne passe au-dessus) : le terrain recouvrait le mur de pneus (Boucle Sauvage)
    for (let k = 0; k <= nk; k++) { const lat = l0 + (l1 - l0) * k / nk, x = o.x + o.lx * lat, z = o.z + o.lz * lat, lim = e0 + Track.heightAt(o.bank || 0, lat) + 0.27;
      const gx = (x - x0) / cell, gz = (z - z0) / cell, i = Math.floor(gx), j = Math.floor(gz); if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
      const fx = gx - i, fz = gz - j, a = j * W + i, tri = fx + fz <= 1 ? [a, a + 1, a + W] : [a + 1, a + W, a + W + 1];
      for (const t of tri) if (H[t] > lim) { H[t] = lim; pos[t * 3 + 1] = lim - 0.32; } } }
  TERRAIN = { def: Track.def, x0, z0, cell, W, nx, nz, H };
  const g1 = rgb(P.grass ? P.grass[0] : 0x3aa25b), g2 = rgb(P.grass ? P.grass[1] : 0x349655), rock = rgb(P.rock || 0x8a8478), snow = [0.94, 0.96, 0.99], snowL = P.snowLine || 1e9, EARTH = rgb(0x6e5a40);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = j * W + i, hx = H[j * W + Math.min(i + 1, nx)] - H[j * W + Math.max(i - 1, 0)], hz = H[Math.min(j + 1, nz) * W + i] - H[Math.max(j - 1, 0) * W + i], sl = Math.hypot(hx, hz) / (2 * cell);
    // plan 2027, lot 4 : la limite herbe / roche ondule (avant : une courbe de niveau de pente nette) et une bande de terre nue fait la transition
    const xw = x0 + i * cell, zw = z0 + j * cell, nn = Math.sin(xw * 0.013 + Math.sin(zw * 0.011) * 1.7) * Math.cos(zw * 0.009 - xw * 0.004), th0 = (DUNE ? 0.7 : 0.32) + nn * 0.08;
    const nse = hash2(i, j), base = nse < 0.5 ? g1 : g2, t = smooth01((sl - th0) / 0.25), te = DUNE ? 0 : smooth01((sl - th0 + 0.12) / 0.12) * (1 - t) * 0.5;
    let c = [base[0] + (EARTH[0] - base[0]) * te, base[1] + (EARTH[1] - base[1]) * te, base[2] + (EARTH[2] - base[2]) * te]; c = [c[0] + (rock[0] - c[0]) * t, c[1] + (rock[1] - c[1]) * t, c[2] + (rock[2] - c[2]) * t];
    if (SABLE) { const u = smooth01((DH[k] / DUNE - 0.22 + nn * 0.12) / 0.3); c = [c[0] + (SABLE[0] - c[0]) * u, c[1] + (SABLE[1] - c[1]) * u, c[2] + (SABLE[2] - c[2]) * u]; }
    if (H[k] > snowL + nse * 8) c = snow;
    let sh = 0.9 + nse * 0.14;
    if (DUNE) { const gu = (hx * 0.94 + hz * 0.34) / (2 * cell); sh *= 1 + clamp(gu * 0.5, -0.2, 0.06); }          // dunes : face sous le vent plus sombre, pente au vent un peu plus claire
    col[k * 3] = lin(c[0] * sh); col[k * 3 + 1] = lin(c[1] * sh); col[k * 3 + 2] = lin(c[2] * sh);
  }
  const idx = new Uint32Array(nx * nz * 6); let q = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * W + i, b = a + 1, c = a + W, e = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = e; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.userData.noLift = true; m.receiveShadow = true; parent.add(m);
  return m;
}

/* le grand sol plat de 9 km s'arrête au bord du terrain en relief (avant : il passait aussi dessous, et recouvrait la route partout où un
   circuit descend plus bas que lui : la piste disparaissait sous l'herbe sur sept circuits). Les lignes de sa grille les plus proches
   du bord du terrain y sont amenées, puis les mailles du milieu sont retirées */
function trouerSol(ground) {
  const T = TERRAIN; if (!T || T.def !== Track.def) return;
  const g = ground.geometry, p = g.attributes.position, X = [T.x0, T.x0 + T.nx * T.cell], Y = [-(T.z0 + T.nz * T.cell), -T.z0], n = Math.round(Math.sqrt(p.count)), xs = [], ys = [];
  for (let i = 0; i < n; i++) { xs.push(p.getX(i)); ys.push(p.getY(i * n)); }
  const caler = (v, [a, b]) => { const pres = (q, no) => { let m = -1; v.forEach((e, i) => { if (i !== no && (m < 0 || Math.abs(e - q) < Math.abs(v[m] - q))) m = i; }); return m; }, i = pres(a, -1), j = pres(b, i); v[i] = a; v[j] = b; v.sort((q, r) => (v0 < 0 ? q - r : r - q)); };
  let v0 = xs[0]; caler(xs, X); v0 = ys[0]; caler(ys, Y);
  for (let k = 0; k < p.count; k++) p.setXY(k, xs[k % n], ys[Math.floor(k / n)]);
  const I = g.index.array, out = [], dans = (v, [a, b]) => v > a - 0.01 && v < b + 0.01;
  for (let k = 0; k < I.length; k += 3) { const t = [I[k], I[k + 1], I[k + 2]]; if (!t.every((e) => dans(p.getX(e), X) && dans(p.getY(e), Y))) out.push(...t); }
  g.setIndex(out); g.computeBoundingSphere();
}

/* ---------- décors des 8 lieux ---------- */
{
  const bt = buildTheme;
  buildTheme = function (B, S, parent) {
    const th = Track.def.theme, fn = THEMES3[th]; if (!fn) return bt(B, S, parent);
    if (S.level < 0) return;          // Ultra bas : pas de décor de lieu
    const { N, ds, pt, E, M, standTiers } = S, LV = S.level == null ? 2 : S.level, MAX = WORLD_MAX && LV >= 3, rnd = (i, k) => hash2(i, k);
    const PT = CFG.pit, pitMid = (PT.entryS + PT.exitS) / 2, pitHalf = Math.abs(PT.exitS - PT.entryS) / 2, nearPit = (s, m) => Math.abs(Track.wrapDelta(s, pitMid)) < pitHalf + m;
    const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 10), CONE = new THREE.ConeGeometry(0.5, 1, 8), DODE = new THREE.DodecahedronGeometry(1, 0), SPH = new THREE.SphereGeometry(0.5, 8, 6);
    const Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), SC = new THREE.Vector3();
    const put = (g, x, y, z, sx, sy, sz, rot, col, Bx) => { if (g === DODE && Tribunes.dedans(x, z)) return; Q.setFromAxisAngle(Y, rot || 0); M.compose(P.set(x, y, z), Q, SC.set(sx, sy, sz)); (Bx || B).addGeo(g, M, typeof col === 'function' ? col : () => col, 0); };
    const yaw = (i) => Math.atan2(S.LX[i], S.LZ[i]), wrapI = (i) => ((i % N) + N) % N;
    const step = Math.max(1, Math.round((LV === 0 ? 60 : 30) / ds)), outer = (i, d) => pt(wrapI(i), E - d, 0), inner = (i, d) => pt(wrapI(i), Track.infLat + d, 0);
    const free = (i, m) => !standTiers(i * ds) && !nearPit(i * ds, m || 30) && !trackTunnel(i * ds) && !trackBridge(i * ds);
    const dansTribune = (q, m) => { if (q.lat > 0) return false; const k = Math.min(m, 14), t = Math.max(standTiers(q.s), standTiers(q.s - k), standTiers(q.s + k)); return t > 0 && q.lat > Track.standLat - t * 1.8 - 2 - k; };          // (avant : des rochers dans les gradins des carrières)
    const clear = (x, z, m) => { const q = Track.project(x, z, {}); return !Decors.vue(x, z) && !dansTribune(q, m || 8) && Math.abs(q.lat) > Track.HW + (m || 8) && !trackGorge(x, z) && !(q.lat > 0 && q.lat < 62 && nearPit(q.s, 45)); };          // loin de la piste, de la rivière et du complexe des stands
    const B2 = new GeoBuilder();          // objets posés au sol réel (non soulevés avec la piste) : rivière, berges
    const pad = (x, z, r) => FLAT_PADS.push([x, z, r]);
    // emprise d'un objet de w (en travers de son axe) × d (le long de son axe) tourné de r : les 4 coins et le centre loin de la piste
    // (avant : seul le centre était testé, et des entrepôts de 34 m débordaient sur la piste ou le mur)
    const fits = (x, z, w, d, r, m) => { const cx = Math.cos(r) * w / 2, cz = -Math.sin(r) * w / 2, ex = Math.sin(r) * d / 2, ez = Math.cos(r) * d / 2;
      return clear(x, z, m) && clear(x + cx + ex, z + cz + ez, m) && clear(x + cx - ex, z + cz - ez, m) && clear(x - cx + ex, z - cz + ez, m) && clear(x - cx - ex, z - cz - ez, m); };          // sol gardé à plat sous un gros objet (dunes : buildTerrain)
    /* un spectateur du décor (petits gradins, épingles) : le même public que les tribunes en Hyper et Hyper Max (avant : une boîte de couleur) ; plus bas, un buste et une tête. r : où il regarde ; h : nombre au hasard */
    const gens = (x, y, z, r, h, col) => { if (GeoBuilder.zone && GeoBuilder.zone(x, z)) return; if (LV >= 3) { S.crowd.push(x, y, z, r, h); return; } put(BOX, x, y + 0.4, z, 0.46, 0.62, 0.34, r, col); put(BOX, x, y + 0.86, z, 0.22, 0.24, 0.22, r, CROWD_SKIN[(h * 331 | 0) % 3]); };
    const ctx = { gens, B, B2, S, N, ds, pt, E, M, LV, MAX, rnd, put, yaw, step, outer, inner, free, clear, nearPit, standTiers, BOX, CYL, CONE, DODE, SPH, parent, wrapI, pad, fits };
    FLAT_PADS = []; fn(ctx);
    if (Feat.tun.length) buildTunnels(ctx);
    if (Feat.gorge) buildGorge(ctx);
    if (B2.p.length) { const m = new THREE.Mesh(B2.build(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.userData.noLift = true; parent.add(m); }
  };
}
/* arbres du décor des lieux : sapin (enneigé ou non) et feuillu, en volume (05pa-arbres.js) ; leafShade reste pour les massifs taillés */
const leafShade = (col, y0, H) => (cx, cy, cz, nx, ny) => { const k = (0.7 + 0.32 * clamp((cy - y0) / H, 0, 1)) * (ny < -0.25 ? 0.74 : 1); return [col[0] * k, col[1] * k, col[2] * k]; };
function pineAt(c, x, z, h, col, snowy) {
  if (Tribunes.treeOk(x, z, h * 0.32)) Arbres.add(x, z, snowy ? 6 : 2, h, Arbres.tint(snowy ? 6 : 2, col));
}
function leafyAt(c, x, z, h, col) {
  if (Tribunes.treeOk(x, z, h * 0.35)) Arbres.add(x, z, hash2(x, z) < 0.4 ? 1 : 0, h, Arbres.tint(0, col));
}
/* touffes de fougères au pied des arbres : n endroits, à une distance d0 à d1 du bord, quatre pieds chacun */
function fougeres(c, n, d0, d1, seed) {
  const { N, rnd, inner, outer, clear } = c;
  for (let k = 0; k < n; k++) { const i = (k * 29 + 11) % N, p = (k & 1 ? inner : outer)(i, d0 + rnd(k, seed) * (d1 - d0));
    for (let q = 0; q < 4; q++) { const a = rnd(k, seed + 2) * 6 + q * 1.9, r = q ? 0.7 + rnd(k * 5 + q, seed + 4) * 1.3 : 0, x = p[0] + Math.cos(a) * r, z = p[2] + Math.sin(a) * r, e = 0.85 + rnd(k * 3 + q, seed + 6) * 0.35; if (clear(x, z, 1.2)) Arbres.add(x, z, 11, 0.7 + rnd(k * 7 + q, seed + 8) * 0.55, [e, e, e * 0.95]); } }
}
/* arbre de ville dans son bac : quatre parois, la terre, un arbre taillé et de petites plantes au pied */
function bacAt(c, x, z, r, h, u) {
  const { put, BOX } = c, W = rgb(0xa7abb0), RIM = rgb(0xc3c6c9), dx = Math.cos(r), dz = -Math.sin(r), ex = Math.sin(r), ez = Math.cos(r);
  for (const [a, b, w, d] of [[0, 0.72, 1.56, 0.12], [0, -0.72, 1.56, 0.12], [0.72, 0, 0.12, 1.32], [-0.72, 0, 0.12, 1.32]]) { const px = x + dx * a + ex * b, pz = z + dz * a + ez * b; put(BOX, px, 0.34, pz, w, 0.68, d, r, W); put(BOX, px, 0.72, pz, w + (a ? 0 : 0.06), 0.08, d + 0.06, r, RIM); }
  put(BOX, x, 0.3, z, 1.34, 0.62, 1.34, r, rgb(0x3d2c1e)); Arbres.add(x, z, 12, h, Arbres.tint(12, rgb(0x5a8a3a)), undefined, 0.6);
  for (let q = 0; q < 4; q++) { const a = q * 1.57 + 0.78, b = a - r; Arbres.add(x + Math.sin(b) * 0.5, z + Math.cos(b) * 0.5, 5, 0.34 + 0.12 * ((u * 7 + q) % 1), q & 1 ? [1.25, 1.15, 0.8] : [0.95, 1.1, 0.9], undefined, 0.58); }
}
/* la ville continue derrière les tribunes (avant : la grande tribune et ses alentours étaient posés dans un grand vide gris) : une rangée
   d'immeubles, dont on voit les étages hauts au-dessus du public */
function cityBlocks(c, WALLS, GLASS) {
  const { N, LV, rnd, put, outer, clear, BOX, yaw, ds, standTiers, nearPit } = c, st = Math.max(1, Math.round((LV >= 2 ? 21 : 32) / ds));
  for (let i = 0; i < N; i += st) {
    const t = standTiers(i * ds); if (!t && !nearPit(i * ds, 18)) continue;
    const w = 14 + rnd(i, 105) * 6, dep = 12 + rnd(i, 107) * 6, h = 20 + rnd(i, 103) * 24, p = outer(i, (t ? Track.standGap + t * 1.8 + 11 : 9) + dep / 2), r = yaw(i); if (!clear(p[0], p[2], dep / 2 + 5)) continue;
    const wc = WALLS[(rnd(i, 109) * WALLS.length) | 0], nx = Math.sin(r), nz = Math.cos(r), tx = Math.cos(r), tz = -Math.sin(r), off = dep / 2 + 0.06;
    put(BOX, p[0], h / 2, p[2], w, h, dep, r, wc); put(BOX, p[0], h + 0.4, p[2], w + 0.4, 0.8, dep + 0.4, r, wc.map((v) => v * 0.8));
    if (LV >= 1) for (let y = 6; y < h - 2; y += 3.4) { if (LV >= 2) for (let k = -w / 2 + 2; k < w / 2 - 1.5; k += 2.8) put(BOX, p[0] + nx * off + tx * k, y, p[2] + nz * off + tz * k, 1.3, 1.7, 0.1, r, rnd(i * 31 + k, y) < 0.18 ? rgb(0xf2d98a) : GLASS); else put(BOX, p[0] + nx * off, y, p[2] + nz * off, w * 0.85, 1.5, 0.1, r, GLASS); }
  }
}
const THEMES3 = {
  /* col de montagne : sapins serrés, rochers, chalets, bornes rouges et blanches aux épingles, vaches au pré (Hyper Max), téléphérique */
  alpine(c) {
    const { N, LV, MAX, rnd, put, step, outer, inner, free, clear, BOX, DODE, CONE, yaw, ds } = c, PINE = [rgb(0x24583a), rgb(0x2b6342), rgb(0x1f4e33)], ROCK = [rgb(0x8a867e), rgb(0x9b968c), rgb(0x77736b)];
    const dens = [0.35, 0.6, 1, 1.5][LV];
    for (let i = 0; i < N; i += Math.max(1, (step / 2) | 0)) {
      for (const side of [0, 1]) {
        if (rnd(i, 3 + side) > 0.55 * dens) continue; const p = side ? inner(i, 6 + rnd(i, 5) * 70) : outer(i, 8 + rnd(i, 7) * 90); if (!clear(p[0], p[2], 9)) continue;
        const h = 7 + rnd(i, 9 + side) * 10, al = Track.elevAt(i * ds); pineAt(c, p[0], p[2], h, PINE[(rnd(i, 11) * 3) | 0], al > 22 && !Track.def.noSnow);          // noSnow : col d'été (finitions 5)
      }
      if (rnd(i, 13) < 0.3 * dens) { const p = rnd(i, 15) < 0.5 ? inner(i, 4 + rnd(i, 17) * 30) : outer(i, 3 + rnd(i, 19) * 30), s = 1 + rnd(i, 21) * 3.5; if (clear(p[0], p[2], 4)) put(DODE, p[0], s * 0.3, p[2], s, s * 0.75, s * 1.2, rnd(i, 23) * 6, ROCK[(rnd(i, 25) * 3) | 0]); }
    }
    const hp = (Track.def.hp || [3, 5].map((k) => [Versions.seg(k), 0.5])).map(([k, f]) => Math.round(((segS(Track.def, k, f) % Track.total + Track.total) % Track.total) / ds));          // épingles : bornes, chalet, spectateurs
    for (const i0 of hp) {
      for (let k = -14; k <= 14; k += 2) { const p = outer(i0 + k, -1.2); put(BOX, p[0], 0.575, p[2], 0.35, 1.15, 0.35, 0, ((k / 2) & 1) ? rgb(0xffffff) : rgb(0xd62839)); }          // 15 cm plus hautes que le mur de pneus de l'épingle (avant : même hauteur, dessus mélangés)
      const q = outer(i0, 26), r = yaw(c.wrapI(i0)); if (clear(q[0], q[2], 10)) { put(BOX, q[0], 2.6, q[2], 10, 5.2, 8, r, rgb(0x8b5a34)); put(BOX, q[0], 0.9, q[2], 10.2, 1.8, 8.2, r, rgb(0xd8d2c4)); put(CONE, q[0], 6.6, q[2], 15, 3.4, 11, r + Math.PI / 4, rgb(0x5a4a3e));
        for (const s of [-1, 1]) put(BOX, q[0] + Math.cos(r) * s * 2.5, 3.2, q[2] - Math.sin(r) * s * 2.5, 1.2, 1.0, 8.3, r, rgb(0xf2ede2)); }
      if (LV >= 2) for (let k = -9; k <= 9; k++) { const p = outer(i0 + k, 2.5 + rnd(i0 + k, 31) * 2); if (Math.abs(Track.project(p[0], p[2], {}).lat) < Track.HW + 1) continue; c.gens(p[0], 0.4, p[2], r, 0.12 + 0.88 * rnd(i0 + k, 35), [rgb(0xd83a3a), rgb(0x2f6fd6), rgb(0xf2c230), rgb(0xffffff)][(rnd(i0 + k, 33) * 4) | 0]); }          // spectateurs : pas sur l'autre branche de l'épingle
    }
    let a = null, b = null;          // téléphérique : ses deux pylônes loin de toute route (avant, l'un tombait sur le bord de la route du dessus)
    for (let t = 0; t < 16 && !a; t++) { const i = Math.round(N * (0.18 + 0.03 * t)) % N, A = inner(i, 60), Bp = outer(i, 140); if (clear(A[0], A[2], 6) && clear(Bp[0], Bp[2], 6)) { a = A; b = Bp; } }
    if (LV >= 2 && a) {          // téléphérique : pylônes et câble au-dessus de la vallée
      for (const p of [a, b]) { put(BOX, p[0], 14, p[2], 1.2, 28, 1.2, 0, rgb(0x9aa3b2)); put(BOX, p[0], 28, p[2], 6, 0.6, 1.0, 0, rgb(0x9aa3b2)); }
      const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), r = Math.atan2(dx, dz); put(BOX, (a[0] + b[0]) / 2, 27.4, (a[2] + b[2]) / 2, 0.08, 0.08, L, r, rgb(0x30343b));
      put(BOX, a[0] + dx * 0.4, 24.5, a[2] + dz * 0.4, 2.2, 2.4, 2.8, r, rgb(0xd62839)); put(BOX, a[0] + dx * 0.4, 26.4, a[2] + dz * 0.4, 0.1, 1.6, 0.1, 0, rgb(0x30343b));
    }
    if (MAX) for (let k = 0; k < 14; k++) {          // vaches dans les prés (Hyper Max)
      const i = (k * 97 + 40) % N, p = inner(i, 18 + rnd(k, 41) * 30); if (!clear(p[0], p[2], 14)) continue; const r = rnd(k, 43) * 6, cw = rnd(k, 45) < 0.5 ? rgb(0x6b4a2b) : rgb(0xf2efe8);
      put(BOX, p[0], 1.1, p[2], 0.9, 0.9, 1.9, r, cw); put(BOX, p[0] + Math.sin(r) * 1.1, 1.35, p[2] + Math.cos(r) * 1.1, 0.5, 0.55, 0.6, r, rgb(0xf2efe8));
      for (const [lx, lz] of [[-0.3, -0.7], [0.3, -0.7], [-0.3, 0.7], [0.3, 0.7]]) put(BOX, p[0] + Math.cos(r) * lx + Math.sin(r) * lz, 0.35, p[2] - Math.sin(r) * lx + Math.cos(r) * lz, 0.18, 0.7, 0.18, r, rgb(0x3a2a1c));
    }
  },
  /* quartier urbain de jour : immeubles à façades et vitrines, auvents, réverbères, feux, arbres en bacs, beffroi */
  urban(c) {
    const { N, LV, MAX, rnd, put, step, outer, inner, free, clear, BOX, CYL, SPH, CONE, yaw, ds, parent } = c, WALLS = [0xc9b7a0, 0xb8664a, 0xd8cfc0, 0x9aa0a8, 0xe2d3b5, 0x8e6e5a].map(rgb), AWN = [0xd62839, 0x2f6fd6, 0x2e9e55, 0xf2c230, 0x8a4fd0].map(rgb), GLASS = rgb(0x2a3a4c);
    for (let i = 0; i < N; i += step) for (const side of [0, 1]) {
      if (!free(i, 18)) continue;
      const h = 12 + rnd(i, 3 + side) * 22, w = 13 + rnd(i, 5 + side) * 9, d0 = 10 + rnd(i, 7 + side) * 8, p = side ? inner(i, 4.3 + d0 / 2) : outer(i, 5.3 + d0 / 2), r = yaw(i);          // façade 30 cm derrière les panneaux publicitaires (avant : dans leur plan)
      if (!clear(p[0], p[2], d0 / 2 + 3)) continue;
      const wc = WALLS[(rnd(i, 9 + side) * WALLS.length) | 0]; put(BOX, p[0], h / 2, p[2], w, h, d0, r, wc); put(BOX, p[0], h + 0.4, p[2], w + 0.4, 0.8, d0 + 0.4, r, wc.map((v) => v * 0.8));
      const fs = side ? -1 : 1, nx = Math.sin(r) * fs, nz = Math.cos(r) * fs, tx = Math.cos(r), tz = -Math.sin(r), off = d0 / 2 + 0.06;          // façade côté piste (normale n, le long de la rue t)
      put(BOX, p[0] + nx * off, 2.2, p[2] + nz * off, w * 0.92, 3.0, 0.12, r, GLASS);          // vitrines
      if (LV >= 1) { const ac = AWN[(rnd(i, 11 + side) * AWN.length) | 0]; put(BOX, p[0] + nx * (off + 0.9), 3.9, p[2] + nz * (off + 0.9), w * 0.9, 0.18, 1.8, r, ac); }
      if (LV >= 2) for (let fy = 6; fy < h - 2; fy += 3.4) for (let k = -w / 2 + 2; k < w / 2 - 1.5; k += 2.8) put(BOX, p[0] + nx * off + tx * k, fy, p[2] + nz * off + tz * k, 1.3, 1.7, 0.1, r, rnd(i * 31 + k, fy) < 0.18 ? rgb(0xf2d98a) : GLASS);          // fenêtres (quelques-unes éclairées)
    }
    cityBlocks(c, WALLS, GLASS);
    for (let i = 0; i < N; i += Math.max(2, step >> 1)) {          // réverbères, bacs à arbres
      const r = yaw(i); if (!free(i, 10)) continue;
      const p = outer(i, 1.6), q = inner(i, 1.2); put(CYL, p[0], 4, p[2], 0.18, 8, 0.18, 0, rgb(0x2b2f36)); put(BOX, p[0] + Math.cos(r) * 0.8, 8, p[2] - Math.sin(r) * 0.8, 1.6, 0.25, 0.4, r, rgb(0x2b2f36));
      if (LV >= 1 && rnd(i, 21) < 0.5) bacAt(c, q[0], q[2], r, 3.9 + rnd(i, 25) * 0.8, rnd(i, 27));
      if (MAX && rnd(i, 23) < 0.25) { const b = outer(i + 1, 2.2); put(BOX, b[0], 0.45, b[2], 1.6, 0.12, 0.5, r, rgb(0x6b4a2b)); put(BOX, b[0], 0.8, b[2] + 0.2, 1.6, 0.5, 0.08, r, rgb(0x6b4a2b)); put(CYL, b[0] + 1.6, 0.5, b[2], 0.5, 1.0, 0.5, 0, rgb(0x2e7d4a)); }          // bancs et poubelles
    }
    const corners = []; for (let k = 0; k < Track.def.segs.length; k++) if (Track.def.segs[k][0] === 'A') corners.push(Math.round(((segS(Track.def, k, 0) % Track.total + Track.total) % Track.total) / ds));
    for (const i0 of corners) { const p = outer(i0 - 4, 1.4), r = yaw(c.wrapI(i0 - 4)); put(BOX, p[0], 2.2, p[2], 0.2, 4.4, 0.2, 0, rgb(0x2b2f36)); put(BOX, p[0], 4.9, p[2], 0.5, 1.4, 0.45, r, rgb(0x1c1f24)); for (let k = 0; k < 3; k++) put(SPH, p[0], 5.35 - k * 0.42, p[2], 0.3, 0.3, 0.3, 0, [rgb(0xff3030), rgb(0xffb020), rgb(0x30e070)][k]); }
    { const f = Track.frame(Track.total * 0.47, {}), x = f.x + f.lx * (Track.infLat + 40), z = f.z + f.lz * (Track.infLat + 40);          // beffroi des Halles
      put(BOX, x, 18, z, 10, 36, 10, 0.3, rgb(0xd8cdb8)); put(BOX, x, 37, z, 7, 4, 7, 0.3, rgb(0xc8bca6)); put(CONE, x, 44, z, 7, 10, 7, 0.3 + Math.PI / 4, rgb(0x4a5a6a)); put(CYL, x, 34, z, 3.2, 3.2, 0.3, 0.3, rgb(0xf2efe8)); }
    void parent;
  },
  /* cuvette très inclinée : couronne de tribunes hautes, tours d'éclairage, écran géant, loges */
  bowl(c) {
    const { N, LV, MAX, rnd, put, outer, BOX, CYL, yaw, standTiers, ds } = c, CON = rgb(0xa9aeb6), SEAT = [0xd62839, 0x2f6fd6, 0xf2c230, 0x8a96a6].map(rgb);
    const back = Track.standGap + 9 * 1.8 + 6;
    for (let i = 0; i < N; i += 2) {          // tribune haute tout autour, derrière les tribunes de la piste
      const p = outer(i, back + 8), r = yaw(i), hgt = 26 + (standTiers(i * ds) ? 6 : 0), seg = ds * 2.05;
      put(BOX, p[0], hgt / 2, p[2], seg, hgt, 14, r + Math.PI / 2, CON);
      if (LV >= 1) for (let k = 0; k < 5; k++) { const q = outer(i, back + 2 + k * 2.6); put(BOX, q[0], 8 + k * 3.4, q[2], seg, 0.6, 2.2, r + Math.PI / 2, SEAT[((i / 12 | 0) + k) % 4]); }
    }
    for (let k = 0; k < 6; k++) {          // tours d'éclairage
      const i = Math.round(k * N / 6 + N / 12) % N, p = outer(i, back + 20), r = yaw(i); put(BOX, p[0], 28, p[2], 1.6, 56, 1.6, 0, rgb(0x8c939e));
      put(BOX, p[0], 56, p[2], 9, 4, 1.2, r, rgb(0x2b2f36)); if (LV >= 1) for (let a = -3; a <= 3; a += 1.5) for (const b of [-1, 1]) put(BOX, p[0] + Math.cos(r) * a, 56 + b * 0.9, p[2] - Math.sin(r) * a, 1.1, 1.1, 1.4, r, rgb(0xfff4d0));
    }
    put(BOX, 0, 16, 0, 12, 7, 12, 0, rgb(0x1c1f24)); put(CYL, 0, 6, 0, 1.2, 12, 1.2, 0, rgb(0x8c939e));          // écran géant à 4 faces au centre
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; put(BOX, Math.sin(a) * 6.05, 16, Math.cos(a) * 6.05, 10.5, 5.6, 0.1, a, rgb(0x1d4a7a)); }
    if (LV >= 2) for (let i = 0; i < N; i += 6) { if (!standTiers(i * ds) || standTiers(i * ds) < 9) continue; const p = outer(i, back + 4), r = yaw(i); put(BOX, p[0], 34, p[2], ds * 6.1, 5, 8, r + Math.PI / 2, rgb(0x2a3a4c)); put(BOX, p[0], 36.8, p[2], ds * 6.2, 0.6, 8.4, r + Math.PI / 2, rgb(0xd8dce2)); }          // loges vitrées
    if (MAX) for (let k = 0; k < 24; k++) { const i = (k * 37) % N, p = outer(i, back + 15); put(BOX, p[0], 36, p[2], 0.12, 8, 0.12, 0, rgb(0xd8dce2)); put(BOX, p[0] + 0.9, 39, p[2], 1.8, 1.1, 0.05, yaw(i), SEAT[k % 4]); }          // drapeaux en haut des tribunes
    void rnd;
  },
  /* lac gelé : congères le long de la piste, sapins enneigés, cabanes de pêche colorées, bonshommes de neige, chute de neige */
  ice(c) {
    const { N, LV, MAX, rnd, put, step, outer, inner, free, clear, BOX, CONE, SPH, yaw, parent } = c, SNOW = rgb(0xf4f8fc), PINE = rgb(0x2a5a40);
    /* congères : un bourrelet de neige continu et irrégulier le long des deux bords, poussé là par la déneigeuse (avant : des galets blancs espacés) */
    for (const side of [0, 1]) {
      const pr = [-1.9, -1.1, -0.3, 0.6, 1.5, 2.3], hp = [0, 0.62, 1, 0.8, 0.35, 0], P = pr.length, pos = [], ix = [], lisse = (i, a, m) => { const x = i / m, k = Math.floor(x), t = x - k, n = Math.round(N / m); return lerp(rnd(k % n, a), rnd((k + 1) % n, a), t * t * (3 - 2 * t)); };
      const ok = Array.from({ length: N }, (_, i) => (free(i, 6) ? 1 : 0)), M0 = LV >= 2 ? 1 : 2;
      for (let q = 0; q <= N; q += M0) { const i = q % N, on = Math.min(ok[i], ok[(i + 1) % N], ok[(i + N - 1) % N]) * (0.35 + 0.65 * Math.min(ok[(i + 2) % N], ok[(i + N - 2) % N])), h = on * (0.55 + 0.75 * lisse(i, 3 + side, 5) + 0.3 * lisse(i, 13 + side, 2)), w = 0.75 + 0.4 * lisse(i, 23 + side, 4);
        for (let j = 0; j < P; j++) { const d = pr[j] * w * (j ? 1 : 0.9 + 0.3 * rnd(i, 33 + side)), p = side ? inner(i, -Track.def.infield + Track.def.apron + 1.2 + d) : outer(i, -Track.def.wallGap + 0.8 - d); pos.push(p[0], p[1] - 0.06 + hp[j] * h * (j > 0 && j < P - 1 ? 0.85 + 0.3 * rnd(i * 7 + j, 43 + side) : 1), p[2]); }
        if (q) for (let j = 0; j < P - 1; j++) { const a = pos.length / 3 - 2 * P + j, b = a + 1, e = a + P, g = e + 1; if (side) ix.push(a, e, b, b, e, g); else ix.push(a, b, e, b, g, e); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); parent.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xf4f8fc, side: THREE.DoubleSide })));
    }
    for (let i = 0; i < N; i += Math.max(1, (step / 2) | 0)) for (const side of [0, 1]) {
      if (rnd(i, 5 + side) > 0.55) continue; const p = side ? inner(i, 8 + rnd(i, 7) * 60) : outer(i, 10 + rnd(i, 9) * 80); if (!clear(p[0], p[2], 8)) continue;
      pineAt(c, p[0], p[2], 6 + rnd(i, 11 + side) * 9, PINE, true);
    }
    const HUT = [0xd62839, 0x2f6fd6, 0xf2c230, 0x2e9e55, 0xff7a1a].map(rgb);
    for (let k = 0; k < (LV >= 2 ? 16 : 7); k++) { const i = (k * 61 + 13) % N, p = inner(i, 12 + rnd(k, 21) * 30), r = rnd(k, 23) * 6; if (!clear(p[0], p[2], 6)) continue; put(BOX, p[0], 1.3, p[2], 2.4, 2.6, 2.2, r, HUT[k % 5]); put(CONE, p[0], 3.1, p[2], 3.4, 1.2, 3.2, r + Math.PI / 4, SNOW); }
    if (MAX) for (let k = 0; k < 10; k++) { const i = (k * 83 + 29) % N, p = outer(i, 6 + rnd(k, 31) * 10); if (!clear(p[0], p[2], 4)) continue; put(SPH, p[0], 0.7, p[2], 1.5, 1.5, 1.5, 0, SNOW); put(SPH, p[0], 1.85, p[2], 1.05, 1.05, 1.05, 0, SNOW); put(SPH, p[0], 2.7, p[2], 0.7, 0.7, 0.7, 0, SNOW); put(CONE, p[0], 2.7, p[2] + 0.45, 0.14, 0.5, 0.14, 0, rgb(0xff7a1a)); }          // bonshommes de neige
    { const ice = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: 0xbcd6ea, roughness: 0.12, metalness: 0.1 })); ice.rotation.x = -Math.PI / 2; ice.scale.set(260, 180, 1); ice.position.set(0, -0.32, 0); ice.userData.noLift = true; parent.add(ice); }          // glace du lac (infield)
    if (LV >= 1) parent.add(snowfall(LV));
    void free;
  },
  /* gorge : falaises, sapins, la rivière, un pont et deux tunnels (construits par buildGorge et buildTunnels) */
  gorge(c) {
    const { N, LV, rnd, put, step, outer, inner, clear, DODE, ds } = c, PINE = [rgb(0x2a5e3a), rgb(0x336a42), rgb(0x24543a)], ROCK = [rgb(0x8a8478), rgb(0x7c766b), rgb(0x968f82)];
    for (let i = 0; i < N; i += Math.max(1, (step / 2) | 0)) {
      for (const side of [0, 1]) { if (rnd(i, 3 + side) > [0.3, 0.5, 0.75, 1][LV]) continue; const p = side ? inner(i, 6 + rnd(i, 5) * 60) : outer(i, 8 + rnd(i, 7) * 80); if (!clear(p[0], p[2], 9) || trackTunnel(i * ds)) continue; pineAt(c, p[0], p[2], 8 + rnd(i, 9 + side) * 10, PINE[(rnd(i, 11) * 3) | 0], false); }
      if (rnd(i, 13) < 0.25) { const p = outer(i, 4 + rnd(i, 15) * 25), s = 1.5 + rnd(i, 17) * 4; if (clear(p[0], p[2], 5)) put(DODE, p[0], s * 0.3, p[2], s, s * 0.8, s * 1.3, rnd(i, 19) * 6, ROCK[(rnd(i, 21) * 3) | 0]); }
    }
  },
  /* désert : dunes, cactus, rochers rouges, buissons secs, arche de pierre, poteaux télégraphiques, pompes à pétrole (Hyper Max) */
  desert(c) {
    const { N, LV, MAX, rnd, put, step, outer, inner, free, clear, BOX, CYL, SPH, DODE, yaw, ds } = c, SAND = [rgb(0xe0c08a), rgb(0xd8b47c), rgb(0xe6c996)], CACT = rgb(0x4f7a3a), RED = [rgb(0xb8693e), rgb(0xc27a4a), rgb(0xa95f38)];
    if (!Track.def.terrain) for (let i = 0; i < N; i += step) for (const side of [0, 1]) {          // dunes (sans sol en relief : petits tas de sable ; sinon les vraies dunes sont dans le terrain, buildTerrain)
      if (rnd(i, 3 + side) > 0.6) continue; const p = side ? inner(i, 20 + rnd(i, 5) * 80) : outer(i, 25 + rnd(i, 7) * 120), w = 14 + rnd(i, 9) * 30; if (!clear(p[0], p[2], w * 0.8)) continue;
      put(SPH, p[0], -w * 0.06, p[2], w, w * 0.32, w * 1.6, rnd(i, 11) * 3, SAND[(rnd(i, 13) * 3) | 0]);
    }
    const cactus = (x, z, h) => { if (Tribunes.treeOk(x, z, 1.8)) Arbres.add(x, z, 13, h * 1.12, Arbres.tint(13, CACT)); };
    for (let i = 0; i < N; i += Math.max(1, (step / 2) | 0)) {
      if (rnd(i, 15) < [0.2, 0.35, 0.5, 0.75][LV]) { const p = rnd(i, 17) < 0.5 ? inner(i, 6 + rnd(i, 19) * 50) : outer(i, 6 + rnd(i, 21) * 70); if (clear(p[0], p[2], 6)) cactus(p[0], p[2], 3.5 + rnd(i, 23) * 4); }
      if (rnd(i, 25) < 0.3) { const p = outer(i, 4 + rnd(i, 27) * 40), s = 1.2 + rnd(i, 29) * 4; if (clear(p[0], p[2], 4)) put(DODE, p[0], s * 0.3, p[2], s * 1.2, s * 0.7, s, rnd(i, 31) * 6, RED[(rnd(i, 33) * 3) | 0]); }
      if (LV >= 2 && rnd(i, 35) < 0.4) { const p = inner(i, 3 + rnd(i, 37) * 20); if (clear(p[0], p[2], 3)) Arbres.add(p[0], p[2], 7, 0.7 + rnd(i, 39) * 0.7, Arbres.tint(7, rgb(0x9a8a5a))); }          // buissons secs
    }
    for (let i = 0; i < N; i += Math.round(40 / ds)) { if (!free(i, 5)) continue; const p = outer(i, 14); put(CYL, p[0], 4.5, p[2], 0.25, 9, 0.25, 0, rgb(0x6b4a2b)); put(BOX, p[0], 8.4, p[2], 2.2, 0.18, 0.18, yaw(i), rgb(0x6b4a2b)); }          // poteaux télégraphiques
    { const f = Track.frame(Track.total * 0.55, {}), x = f.x - f.lx * (-Track.wallLat + 70), z = f.z - f.lz * (-Track.wallLat + 70), r = Math.atan2(f.lx, f.lz);          // arche de pierre
      const arch = new THREE.TorusGeometry(14, 3.2, 8, 20, Math.PI); c.M.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r + Math.PI / 2), new THREE.Vector3(1, 1.15, 1)); c.B.addGeo(arch, c.M, () => RED[0], 0);
      for (const s of [-1, 1]) put(BOX, x + Math.sin(r + Math.PI / 2) * s * 14, 1, z + Math.cos(r + Math.PI / 2) * s * 14, 7, 3, 7, r, RED[1]); c.pad(x, z, 24); }
    if (MAX) for (let k = 0; k < 6; k++) {          // pompes à pétrole
      const i = (k * 131 + 50) % N, p = inner(i, 30 + rnd(k, 41) * 30), r = rnd(k, 43) * 6; if (!clear(p[0], p[2], 8)) continue; c.pad(p[0], p[2], 8);
      put(BOX, p[0], 0.3, p[2], 3, 0.6, 7, r, rgb(0x5a5f66)); put(BOX, p[0], 2.6, p[2], 0.5, 4.6, 0.5, r, rgb(0x2b2f36)); put(BOX, p[0], 4.9, p[2], 0.5, 0.7, 7.5, r + 0.15, rgb(0xd9a62e)); put(BOX, p[0] + Math.sin(r) * 3.6, 3.6, p[2] + Math.cos(r) * 3.6, 0.6, 2.2, 1.2, r, rgb(0xd9a62e));
    }
  },
  /* forêt : feuillus et sapins serrés au bord de la route, troncs empilés, rochers moussus, cabane, tour de guet, fougères et champignons (Hyper Max) */
  forest(c) {
    const { N, LV, MAX, rnd, put, outer, inner, clear, BOX, CYL, SPH, CONE, DODE, yaw } = c, LEAF = [rgb(0x3f7f3a), rgb(0x4c8a3f), rgb(0x356f33), rgb(0x5a8f3a), rgb(0x8a8f2a)], PINE = rgb(0x24503a);
    const stepT = [5, 4, 3, 2][LV];
    for (let i = 0; i < N; i += stepT) for (const side of [0, 1]) for (let row = 0; row < (LV >= 3 ? 3 : 2); row++) {
      if (rnd(i * 3 + row, 3 + side) > 0.7) continue; const d0 = 5 + row * 9 + rnd(i * 3 + row, 5 + side) * 8, p = side ? inner(i, d0) : outer(i, d0 + 2); if (!clear(p[0], p[2], 6)) continue;
      const h = 9 + rnd(i * 3 + row, 7 + side) * 11; if (rnd(i * 3 + row, 9) < 0.4) pineAt(c, p[0], p[2], h * 1.2, PINE, false); else leafyAt(c, p[0], p[2], h, LEAF[(rnd(i * 3 + row, 11) * LEAF.length) | 0]);
    }
    for (let k = 0; k < (LV >= 2 ? 18 : 8); k++) { const i = (k * 53 + 7) % N, p = outer(i, 3 + rnd(k, 13) * 4), r = yaw(i); if (!clear(p[0], p[2], 2)) continue; for (let n = 0; n < 3; n++) put3(c, CYL, p[0] + Math.cos(r) * (n - 1) * 0.36, 0.33 + (n === 1 ? 0.56 : 0), p[2] - Math.sin(r) * (n - 1) * 0.36, 0.65, 4.5, 0.65, Math.PI / 2, r, 0, rgb(0x7a5a3a)); }          // troncs couchés en tas (avant : dressés, comme des poteaux)
    for (let k = 0; k < 30; k++) { const i = (k * 41 + 3) % N, p = (k & 1 ? inner : outer)(i, 2 + rnd(k, 15) * 12), s = 1 + rnd(k, 17) * 2; if (clear(p[0], p[2], 3)) put(DODE, p[0], s * 0.3, p[2], s, s * 0.7, s * 1.1, rnd(k, 19) * 6, (cx, cy, cz, nx, ny) => (ny > 0.4 ? rgb(0x4f7a3a) : rgb(0x6d7466))); }          // rochers moussus
    { const f = Track.frame(Track.total * 0.3, {}), x = f.x + f.lx * (Track.infLat + 22), z = f.z + f.lz * (Track.infLat + 22), r = Math.atan2(f.lx, f.lz);          // cabane en rondins
      put(BOX, x, 2, z, 8, 4, 6, r, rgb(0x8b5a34)); put(CONE, x, 5.2, z, 11, 2.6, 8, r + Math.PI / 4, rgb(0x4a3a2e)); put(BOX, x, 1.4, z, 1.2, 2.4, 6.1, r, rgb(0x5a3a22)); }
    if (LV >= 2) { const f = Track.frame(Track.total * 0.62, {}), x = f.x - f.lx * (-Track.wallLat + 30), z = f.z - f.lz * (-Track.wallLat + 30);          // tour de guet
      for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) put(BOX, x + a, 8, z + b, 0.3, 16, 0.3, 0, rgb(0x6b4a2b)); put(BOX, x, 16.5, z, 4.4, 2.4, 4.4, 0, rgb(0x8b5a34)); put(CONE, x, 18.8, z, 6, 2.2, 6, Math.PI / 4, rgb(0x4a3a2e)); }
    fougeres(c, [0, 50, 130, 260][LV], 2, 18, 21);
    if (MAX) for (let k = 0; k < 60; k += 3) { const i = (k * 29 + 11) % N, p = (k & 1 ? inner : outer)(i, 1.5 + rnd(k, 21) * 5); if (!clear(p[0], p[2], 1.2)) continue;
      put(CYL, p[0], 0.15, p[2], 0.12, 0.3, 0.12, 0, rgb(0xf2ede2)); put(SPH, p[0], 0.32, p[2], 0.4, 0.22, 0.4, 0, rgb(0xd62839)); }          // champignons
  },
  /* port industriel : bassin et quai, navires, piles de conteneurs, portiques, entrepôts, bittes d'amarrage, phare */
  port(c) {
    const { N, LV, MAX, rnd, put, step, outer, inner, free, clear, fits, BOX, CYL, CONE, yaw, ds, parent } = c, CNT = [0xc0392b, 0x2471a3, 0x1e8449, 0xd68910, 0x7d3c98, 0x5d6d7e, 0xe67e22, 0x17a589].map(rgb);
    const f = Track.frame(0, {}), dist = shoreDist(f, 60);          // bassin le long de la ligne droite des stands, côté extérieur, au-delà de toute la piste
    { const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 1400, 8, 3), Decors.eau(0x24506e)); sea.rotation.x = -Math.PI / 2; sea.rotation.z = Math.atan2(-f.lz, f.lx) - Math.PI / 2;
      sea.position.set(f.x - f.lx * (dist + 700), -0.25, f.z - f.lz * (dist + 700)); sea.userData.noLift = true; parent.add(sea); }          // (avant : y -0,5, sous le sol à -0,4 : invisible, navires posés sur l'herbe)
    const r0 = Math.atan2(f.lx, f.lz), qx = f.x - f.lx * dist, qz = f.z - f.lz * dist;
    put(BOX, qx, -0.3, qz, 2400, 1.6, 2.5, r0, rgb(0x6c7380));          // quai, le long de l'eau (avant : tourné de 90°, il traversait la piste)
    for (let k = -6; k <= 6; k++) { const a = Math.sin(r0 + Math.PI / 2), b = Math.cos(r0 + Math.PI / 2); put(CYL, qx + a * k * 24 + f.lx * 0.8, 0.8, qz + b * k * 24 + f.lz * 0.8, 0.5, 0.7, 0.5, 0, rgb(0x2b2f36)); }          // bittes
    for (let k = 0; k < (LV >= 2 ? 3 : 1); k++) {          // navires
      const o = (k - 1) * 220, a = Math.sin(r0 + Math.PI / 2), b = Math.cos(r0 + Math.PI / 2), x = qx - f.lx * 22 + a * o, z = qz - f.lz * 22 + b * o, L = 150 + k * 30;
      put(BOX, x, 3, z, 26, 10, L, r0 + Math.PI / 2, [rgb(0x1f2a3a), rgb(0x7a1f1f), rgb(0x1f4a3a)][k]); put(BOX, x, 8.2, z, 26.5, 0.6, L + 0.5, r0 + Math.PI / 2, rgb(0xd8dce2));
      put(BOX, x + a * (L * 0.38), 15, z + b * (L * 0.38), 20, 14, 14, r0 + Math.PI / 2, rgb(0xf2f4f7)); put(CYL, x + a * (L * 0.42), 24, z + b * (L * 0.42), 3, 6, 3, 0, rgb(0xd62839));
      if (LV >= 1) for (let n = 0; n < 10; n++) for (let h = 0; h < 2; h++) put(BOX, x + a * (-L * 0.4 + n * 9), 10 + h * 2.6, z + b * (-L * 0.4 + n * 9), 20, 2.5, 6, r0 + Math.PI / 2, CNT[(n + h + k) % CNT.length]);
    }
    for (let k = 0; k < 4; k++) {          // portiques à conteneurs sur le quai
      const a = Math.sin(r0 + Math.PI / 2), b = Math.cos(r0 + Math.PI / 2), x = qx + f.lx * 6 + a * (k - 1.5) * 90, z = qz + f.lz * 6 + b * (k - 1.5) * 90, col = k & 1 ? rgb(0xd62839) : rgb(0x2f6fd6);
      for (const [u, v] of [[-8, -10], [8, -10], [-8, 10], [8, 10]]) put(BOX, x + a * u + f.lx * v * 0, 20, z + b * u + f.lz * v, 1.4, 40, 1.4, r0, col);
      put(BOX, x - f.lx * 15, 40, z - f.lz * 15, 4, 3, 70, r0, col); put(BOX, x, 44, z, 17, 6, 6, r0, rgb(0xe8e8ee));
    }
    /* emprises déjà posées (cercle autour de chaque pile ou entrepôt) : dans les virages, deux piles voisines tombaient l'une dans l'autre,
       deux conteneurs de couleurs différentes au même endroit */
    const YARD = [], yardFree = (x, z, rr) => YARD.every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2] + rr);
    for (let i = 0; i < N; i += step) for (const side of [0, 1]) {          // piles de conteneurs et entrepôts
      if (side === 0 && (Track.wrap(i * ds) < 420 || Track.wrap(i * ds) > Track.total - 420)) continue; if (!free(i, 20)) continue;
      const wh = rnd(i, 7 + side) < 0.35, p = side ? inner(i, (wh ? 21 : 14) + rnd(i, 3) * 20) : outer(i, (wh ? 21 : 14) + rnd(i, 5) * 25), r = yaw(i);
      if (!(wh ? fits(p[0], p[2], 25, 35, r, 4) : fits(p[0] + Math.cos(r) * 2.6, p[2] - Math.sin(r) * 2.6, 8.5, 12.5, r, 4))) continue;
      { const cx = wh ? p[0] : p[0] + Math.cos(r) * 2.6, cz = wh ? p[2] : p[2] - Math.sin(r) * 2.6, rr = wh ? 21.6 : 7.6; if (!yardFree(cx, cz, rr)) continue; YARD.push([cx, cz, rr]); }
      if (wh) { put(BOX, p[0], 6, p[2], 24, 12, 34, r, rgb(0x9aa3ad)); put(BOX, p[0], 12.6, p[2], 25, 1.2, 35, r, rgb(0x6c7380)); if (LV >= 2) for (let k = -2; k <= 2; k++) put(BOX, p[0] + Math.cos(r) * 12.1, 3, p[2] - Math.sin(r) * 12.1 + k * 0, 0.1, 5, 4, r, rgb(0x4a5260)); continue; }
      const hmax = 1 + ((rnd(i, 9) * (LV >= 2 ? 4 : 3)) | 0); for (let row = 0; row < 3; row++) for (let h = 0; h < hmax - (row === 2 ? 1 : 0); h++) put(BOX, p[0] + Math.cos(r) * row * 2.6, 1.3 + h * 2.6, p[2] - Math.sin(r) * row * 2.6, 2.45, 2.55, 12, r, CNT[((rnd(i * 7 + row, 11 + h) * CNT.length) | 0)]);
    }
    for (let i = 0; i < N; i += Math.round(45 / ds)) { if (!free(i, 4)) continue; const p = outer(i, 3); put(CYL, p[0], 9, p[2], 0.3, 18, 0.3, 0, rgb(0x8c939e)); put(BOX, p[0], 18.2, p[2], 2.2, 0.5, 1.2, yaw(i), rgb(0x2b2f36)); }          // mâts d'éclairage
    { const x = qx - f.lx * 260 + Math.sin(r0 + Math.PI / 2) * 600, z = qz - f.lz * 260 + Math.cos(r0 + Math.PI / 2) * 600;          // phare au bout de la digue (posé au niveau de l'eau)
      put(CYL, x, 12, z, 5, 24, 5, 0, (cx, cy) => ((cy / 4 | 0) & 1 ? rgb(0xd62839) : rgb(0xf2f4f7)), c.B2); put(CYL, x, 25.5, z, 3.4, 3, 3.4, 0, rgb(0xfff2b0), c.B2); put(CONE, x, 28.5, z, 4.4, 3, 4.4, 0, rgb(0x2b2f36), c.B2); }
    if (MAX) for (let k = 0; k < 20; k++) { const i = (k * 47 + 9) % N, p = inner(i, 4 + rnd(k, 51) * 6); if (!clear(p[0], p[2], 2)) continue; put(CYL, p[0], 0.45, p[2], 0.6, 0.9, 0.6, 0, [rgb(0x2f6fd6), rgb(0xd62839), rgb(0x3a3f47)][k % 3]); put(CYL, p[0] + 0.7, 0.45, p[2], 0.6, 0.9, 0.6, 0, rgb(0x3a3f47)); }          // fûts
  }
};
/* tunnels : parois, voûte, lampes, et une masse de roche par-dessus ; sombre à l'intérieur (ombres en Hyper, lumière baissée par 15r) */
function buildTunnels(c) {
  const { B, N, ds, pt, put, BOX, DODE, rnd, LV } = c, GRS = rgb(((Track.def.pal || {}).grass || [0x4f8a45])[0]), WALL = rgb(0xb9b4aa), ROOF = rgb(0x8e8a82), LAMP = rgb(0xffd27a), ROCK = [rgb(0x8a8478), rgb(0x7c766b), rgb(0x968f82)], H = 7.2;
  const latL = Track.apronLat + 0.4, latR = Track.wallLat - 0.6;
  const quad2 = (a, b, cc, d, col) => { B.quad(a, b, cc, d, col); B.quad(a, d, cc, b, col); };          // deux faces (sans indication d'orientation : les parois sont verticales)
  for (const [s0, s1] of Feat.tun) {
    const i0 = Math.round(Track.wrap(s0) / ds), n = Math.round((s1 - s0) / ds);
    for (let k = 0; k < n; k++) {
      const i = (i0 + k) % N, j = (i + 1) % N;
      quad2(pt(i, latL, 0), pt(j, latL, 0), pt(j, latL, H), pt(i, latL, H), WALL); quad2(pt(i, latR, 0), pt(i, latR, H), pt(j, latR, H), pt(j, latR, 0), WALL);
      quad2(pt(i, latL, H), pt(j, latL, H), pt(j, latR, H), pt(i, latR, H), ROOF);
      if (k % 4 === 0) { const p = pt(i, (latL + latR) / 2, 0); put(BOX, p[0], H - 0.15, p[2], 1.4, 0.15, 0.5, c.yaw(i), LAMP); if (LV >= 2) { const q = pt(i, latL - 0.2, 0), r = pt(i, latR + 0.2, 0); put(BOX, q[0], 1.0, q[2], 0.1, 0.25, 1.2, c.yaw(i), LAMP); put(BOX, r[0], 1.0, r[2], 0.1, 0.25, 1.2, c.yaw(i), LAMP); } }
      if (k % 3 === 0) {          // la montagne : roche au-dessus de la voûte, flancs posés au sol de part et d'autre (jamais dans le tube)
        { const p = pt(i, (latL + latR) / 2, 0), s = 9 + rnd(i, 7) * 7, rc = ROCK[(rnd(i, 11) * 3) | 0]; put(DODE, p[0], H + 0.6 + s * 0.8, p[2], s * 1.25, s * 0.8, s * 1.25, rnd(i, 9) * 6, (cx, cy, cz, nx, ny) => (ny > 0.62 ? GRS : rc)); }          // dessus herbeux : la roche se fond dans la colline
        for (const sd of [1, -1]) { const s = 8 + rnd(i, 13 + sd) * 8, p = pt(i, sd > 0 ? latL + s * 1.3 + 1.5 : latR - s * 1.3 - 1.5, 0); put(DODE, p[0], s * 0.45, p[2], s * 1.3, s * 1.1, s * 1.3, rnd(i, 15 + sd) * 6, ROCK[(rnd(i, 17 + sd) * 3) | 0]); }
      }
    }
    for (const [ie, sg] of [[i0, -1], [(i0 + n) % N, 1]]) {          // portails : cadre de pierre
      const a = pt(ie, latL + 1.2, 0), b = pt(ie, latR - 1.2, 0), r = c.yaw(ie);
      put(BOX, a[0], H / 2, a[2], 2.4, H + 1, 1.2, r, rgb(0xcfc8b8)); put(BOX, b[0], H / 2, b[2], 2.4, H + 1, 1.2, r, rgb(0xcfc8b8));
      const m = pt(ie, (latL + latR) / 2, 0); put(BOX, m[0], H + 1.18, m[2], 1.2, 2.4, Math.abs(latL - latR) + 5, r + Math.PI / 2 * 0, rgb(0xcfc8b8)); void sg;
    }
  }
}
/* gorge : rivière (au sol réel), berges rocheuses, tablier et piles du pont, parapets */
function buildGorge(c) {
  const G = Feat.gorge, { B2, put, BOX, DODE, ds, pt, LV, MAX } = c, ROCK = [rgb(0x8a8478), rgb(0x7c766b), rgb(0x968f82)];
  { const L = 1600 + G.lin, tc = (G.lin - 1600) / 2, wm = Decors.eau(0x2f7492), river = new THREE.Mesh(new THREE.PlaneGeometry(26, L), wm); river.rotation.x = -Math.PI / 2; river.rotation.z = Math.atan2(G.rx, G.rz);
    river.position.set(G.x + G.rx * tc, -0.9, G.z + G.rz * tc); river.userData.noLift = true; c.parent.add(river);
    const pond = new THREE.Mesh(new THREE.CircleGeometry(36, 32), wm); pond.rotation.x = -Math.PI / 2; pond.position.set(G.x + G.rx * G.lin, -0.89, G.z + G.rz * G.lin); pond.userData.noLift = true; c.parent.add(pond); }
  for (let k = -40; k * 40 <= G.lin - 30; k++) for (const sd of [-1, 1]) {          // berges : gros rochers le long de la rivière
    const x = G.x + G.rx * k * 40 + G.nx * sd * (16 + hash2(k, 3) * 6), z = G.z + G.rz * k * 40 + G.nz * sd * (16 + hash2(k, 5) * 6), q = Track.project(x, z, {}); if (Math.abs(q.lat) < Track.HW + 10) continue;
    const s = 2 + hash2(k, 7 + sd) * 4; put(DODE, x, -0.6 + s * 0.2, z, s * 1.4, s * 0.8, s * 1.4, hash2(k, 9) * 6, ROCK[(hash2(k, 11) * 3) | 0], B2);
  }
  for (const [s0, s1] of Feat.brg) {
    const i0 = Math.round(Track.wrap(s0) / ds), n = Math.round((s1 - s0) / ds), N = c.N, latA = Track.apronLat + 0.6, latB = Track.wallLat - 0.6, w = Math.abs(latA - latB);
    for (let k = 0; k < n; k++) {
      const i = (i0 + k) % N, p = pt(i, (latA + latB) / 2, 0), r = c.yaw(i), el = Track.elevAt(i * ds);
      put(BOX, p[0], -0.75, p[2], w, 1.3, ds * 1.05, r, rgb(0x9aa0a8));          // tablier (sous la chaussée)
      const a = pt(i, Track.apronLat + 0.3, 0); put(BOX, a[0], 0.55, a[2], 0.5, 1.1, ds * 1.05, r, rgb(0xc9ced6));          // parapet intérieur
      if (k % Math.round(26 / ds) === 0 && k > 2 && k < n - 3) put(BOX, p[0], -(el + 2) / 2 - 1.2, p[2], w * 0.55, el + 2, 3.2, r, rgb(0xa9aeb6));          // piles jusqu'au fond de la vallée
      if ((LV >= 2) && k % 2 === 0) { const t = k / n, y = -1.6 - Math.sin(t * Math.PI) * -1 * 0 - (1 - Math.sin(t * Math.PI)) * Math.max(el - 3, 0) * 0.85; for (const lat of [latA - 1, latB + 1]) { const q = pt(i, lat, 0); put(BOX, q[0], y, q[2], 1.2, 1.4, ds * 2.2, r, rgb(0xb5bac2)); } }          // arcs sous le tablier
    }
  }
  if (MAX) for (let k = 0; k < 3; k++) { const x = G.x - G.rx * (180 + k * 60) + G.nx * 22, z = G.z - G.rz * (180 + k * 60) + G.nz * 22; put(BOX, x, 6, z, 4, 12, 0.6, Math.atan2(G.nx, G.nz), rgb(0xdff1ff), B2); }          // petites cascades sur la berge
}
/* chute de neige : flocons qui descendent lentement autour de la caméra (calcul dans le shader) */
function snowfall(LV) {
  const n = [0, 900, 1600, 2600][LV] || 1600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = hash2(i, 1); pos[i * 3 + 1] = hash2(i, 2); pos[i * 3 + 2] = hash2(i, 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uBox: { value: new THREE.Vector3(90, 40, 90) }, uSize: { value: 5 } },
    vertexShader: 'uniform vec3 uCam; uniform float uTime; uniform vec3 uBox; uniform float uSize; varying float vA;\nvoid main(){ vec3 q = position + vec3(sin(uTime * 0.7 + position.y * 20.0) * 0.02, -uTime * 0.045, cos(uTime * 0.5 + position.x * 17.0) * 0.02); vec3 p = uCam + (fract(q) - 0.5) * uBox; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(uSize * 12.0 / max(1.0, -mv.z), uSize * 3.0); vA = clamp(1.0 - (-mv.z) / 60.0, 0.0, 1.0) * smoothstep(0.8, 2.5, -mv.z); }',
    fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.15, length(d)); gl_FragColor = vec4(1.0, 1.0, 1.0, a * vA * 0.9); }',
    transparent: true, depthWrite: false
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; const t0 = performance.now();
  pts.onBeforeRender = (r, sc, cam) => { mat.uniforms.uCam.value.copy(cam.position); mat.uniforms.uTime.value = (performance.now() - t0) / 1000; mat.uniforms.uSize.value = r.getPixelRatio() * 4; };
  return pts;
}

'use strict';
/* =====================================================================
   5j. OVALIA 3 · LOT 8 : 10 NOUVEAUX CIRCUITS (2e série)
   Inspirés de lieux célèbres (noms et tracés inventés, jamais copiés) : Port-Azur (ville au bord de l'eau, colline, épingle, tunnel),
   Boucle Sauvage (très longue boucle en forêt, crêtes où l'on décolle, virage relevé), Circuit des Peupliers (lignes droites
   interminables coupées de chicanes), Quadrilatère (ovale rectangulaire plat), Mont-Belvédère (montée, sommet sinueux, longue descente).
   Propres à une discipline : Kartodrome des Tilleuls (karting), Carrière de Roche-Grise (rallycross, terre et saut),
   Arène du Môle (drift), Arène de la Ferraille (derby), Stade des Titans (camions monstres, vrais sauts).
   hl : collines [segment, fraction, hauteur (m), largeur (m)] · mx : terre [segment début, segment fin] · jk : tour joker [segment, de, à]
   ===================================================================== */
Object.assign(TRACKS, {
  riviera: { id: 'riviera', aiR: 12, name: 'Port-Azur', width: 11, bankDeg: 0, bankRamp: 1, apron: 1.5, apronOuter: 1.5, wallGap: 1.5, infield: 5, lapEst: 66, speedGoal: 44, theme: 'riviera', noLake: true, terrain: true, asph: [0x5c5e62, 0x595b5f],
    pal: { grass: [0x93a36b, 0x8a9a62], talus: 0xb5a88c, ground: 0x9aa070, hills: [0x7f9a6a, 0x8aa274, 0x77925f, 0x93a87c], peaks: 1.1, rise: 26, rock: 0xbcae92, trees: 'none' },
    tunnels: [[11, 0.06, 0.94]], hl: [[6, 0.5, 22, 170]], sea: 11,
    segs: [['S', 260], ['A', -90, 25, 0], ['S', 187.349], ['A', 30, 60, 0], ['A', -30, 60, 0], ['S', 84.672], ['A', -90, 25, 0], ['S', 148.763], ['A', 180, 15, 0], ['S', 151.764], ['A', -180, 60, 0], ['S', 300.604], ['A', 35, 18, 0], ['A', -35, 18, 0], ['S', 129.237], ['A', -90, 30, 0], ['S', 146.006], ['A', -40, 25, 0], ['A', 40, 25, 0], ['S', 150.214], ['A', -40, 22, 0], ['A', 40, 22, 0], ['S', 131.89], ['A', -90, 20, 0], ['S', 159.421]] },
  ring: { id: 'ring', aiR: 14, name: 'Boucle Sauvage', width: 13, bankDeg: 14, bankRamp: 20, apron: 2, apronOuter: 2, wallGap: 3, infield: 12, lapEst: 118, speedGoal: 50, theme: 'ring', noLake: true, terrain: true, jumps: true,
    pal: { grass: [0x467f3c, 0x417838], talus: 0x3a6232, ground: 0x3f6e38, hills: [0x2f5e3a, 0x2a5534, 0x356a40, 0x2c5a37], peaks: 1.5, rise: 40, rock: 0x6d7466 },
    hl: [[5, 0.5, 20, 250], [11, 0.55, 3.5, 36], [16, 0.5, 34, 340], [27, 0.5, 16, 200], [32, 0.3, 3, 34], [32, 0.75, 9, 160]],
    rails: { kind: 'armco', near: 3, run: 'gravel', depth: 9 },
    segs: [['S', 400], ['A', 30, 90, 0], ['A', -30, 90, 0], ['S', 240.381], ['A', -90, 50, 0], ['S', 218.376], ['A', 70, 45, 0], ['A', -100, 40, 0], ['S', 192.405], ['A', 60, 60, 0], ['A', -30, 100, 0], ['S', 414.063], ['A', -70, 45, 0], ['A', 70, 45, 0], ['S', 233.251], ['A', -90, 45, 0], ['S', 218.916], ['A', 60, 40, 0], ['A', -60, 40, 0], ['S', 210.448], ['A', -180, 22, 1], ['S', 182.878], ['A', 180, 40, 0], ['S', 173.791], ['A', 50, 60, 0], ['A', -80, 50, 0], ['A', 30, 80, 0], ['S', 128.371], ['A', -90, 50, 0], ['S', 218.665], ['A', -70, 50, 0], ['A', 70, 50, 0], ['S', 672.071], ['A', 70, 40, 0], ['A', -70, 40, 0], ['S', 165.645], ['A', -90, 60, 0], ['S', 100.107]] },
  sarthe: { id: 'sarthe', aiR: 14, name: 'Circuit des Peupliers', width: 14, bankDeg: 0, bankRamp: 1, apron: 3, apronOuter: 3, wallGap: 4, infield: 16, lapEst: 117, speedGoal: 64, theme: 'country', noLake: true, terrain: true,
    pal: { grass: [0x5f9a46, 0x579141], talus: 0x6f8a4c, ground: 0x5a8c44, hills: [0x6d8a5a, 0x789466, 0x667f52, 0x84a070], peaks: 0.8, rise: 8, rock: 0x8a8478 },
    hl: [[5, 0.5, 7, 220], [17, 0.5, 9, 350], [21, 0.5, 6, 180]],
    rails: { kind: 'armco', near: 4, run: 'gravel', depth: 24 },
    segs: [['S', 450], ['A', -35, 98.571, 0], ['S', 71.996], ['A', 42.967, 38.698, 0], ['A', -67.755, 36.515, 0], ['S', 362.678], ['A', -95.329, 31.494, 0], ['S', 771.898], ['A', -25, 30, 0], ['A', 50, 30, 0], ['A', -25, 30, 0], ['S', 709.615], ['A', 25, 30, 0], ['A', -50, 30, 0], ['A', 25, 30, 0], ['S', 670.051], ['A', -115.161, 24.235, 0], ['S', 697.556], ['A', -13.909, 427.345, 0], ['S', 666.16], ['A', -78.31, 44.978, 0], ['S', 332.233], ['A', 42.05, 69.1, 0], ['A', -52.352, 68.45, 0], ['S', 329.375], ['A', -50, 30, 0], ['A', 50, 30, 0], ['S', 103.226], ['A', 12.801, 42.149, 0], ['S', 145.85]] },
  brique: { id: 'brique', name: 'Quadrilatère', width: 22, bankDeg: 9, bankRamp: 110, apron: 4, apronOuter: 0, wallGap: 1, infield: 44, lapEst: 55, speedGoal: 78, theme: 'brick',
    segs: [['S', 1000], ['A', 90, 250, 1], ['S', 200], ['A', 90, 250, 1], ['S', 1000], ['A', 90, 250, 1], ['S', 200], ['A', 90, 250, 1]] },
  mont: { id: 'mont', aiR: 14, name: 'Mont-Belvédère', width: 13, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 2, infield: 12, lapEst: 93, speedGoal: 56, theme: 'mount', noLake: true, terrain: true,
    pal: { grass: [0x8a9a5a, 0x829255], talus: 0x8a7a5a, ground: 0x7f8f52, hills: [0x6f7f5a, 0x7a8a62, 0x667552, 0x84926a], peaks: 1.4, rise: 34, rock: 0x9a8a72 },
    hl: [[8, 0.5, 46, 720]],
    rails: { kind: 'armco', near: 2, run: 'gravel', depth: 14 },
    segs: [['S', 350], ['A', -90, 35.909, 0], ['S', 744.57], ['A', -67.785, 34.492, 0], ['S', 214.363], ['A', 75.438, 21.516, 0], ['A', -89.108, 28.033, 0], ['A', 61.96, 20.865, 0], ['S', 850.155], ['A', -101.892, 16.965, 0], ['A', 52.881, 33.429, 0], ['A', -48.943, 30.575, 0], ['S', 111.65], ['A', -48.6, 61.473, 0], ['S', 129.882], ['A', 40, 35, 0], ['A', -40, 35, 0], ['S', 324.809], ['A', -34.899, 336.716, 0], ['S', 779.599], ['A', 40, 35, 0], ['A', -40, 35, 0], ['S', 213.974], ['A', -69.053, 28.315, 0], ['S', 122.868]] },
  kart2: { id: 'kart2', aiR: 10, name: 'Kartodrome des Tilleuls', width: 9, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 3, infield: 10, lapEst: 42.5, lapCat: 'kart', speedGoal: 27, noLake: true, theme: 'kartpark',
    hl: [[10, 0.5, 2.5, 50]],
    segs: [['S', 140], ['A', -120, 11.679, 0], ['S', 38.542], ['A', 63.938, 21.177, 0], ['A', -103.157, 13.095, 0], ['S', 63.636], ['A', 151.7, 11.676, 0], ['S', 69.226], ['A', -59.036, 22.773, 0], ['A', -68.189, 13.166, 0], ['S', 120.955], ['A', 66.645, 12.233, 0], ['S', 35.977], ['A', -176.884, 13.117, 0], ['S', 330.645], ['A', -115.018, 12.859, 0], ['S', 74.292]] },
  rx2: { id: 'rx2', aiR: 14, name: 'Carrière de Roche-Grise', width: 13, bankDeg: 0, bankRamp: 1, apron: 9, apronOuter: 3, wallGap: 3, infield: 16, lapEst: 39, lapCat: 'rx', speedGoal: 36, noLake: true, theme: 'quarry', terrain: true, jumps: true,
    pal: { grass: [0x9a9384, 0x938c7d], talus: 0x8a8272, ground: 0x968f80, hills: [0x8a8478, 0x958f84, 0x7f796d, 0xa09a8e], peaks: 1.2, rise: 30, rock: 0xa29a8c, trees: 'none' },
    mx: [3, 8], jk: [5, 0.2, 0.8], hl: [[9, 0.5, 1.8, 8]],
    segs: [['S', 220], ['A', -100, 32.495, 0], ['S', 106.877], ['A', 64.414, 28.754, 0], ['A', -175.344, 24.679, 0], ['S', 206.342], ['A', 80.418, 33.965, 0], ['S', 142.317], ['A', -137.475, 30.111, 0], ['S', 161.615], ['A', -92.012, 40.768, 0], ['S', 112.667]] },
  drift: { id: 'drift', aiR: 28, name: 'Arène du Môle', width: 16, bankDeg: 0, bankRamp: 1, apron: 4, apronOuter: 4, wallGap: 2, infield: 12, lapEst: 49.5, lapCat: 'drift', speedGoal: 34, noLake: true, theme: 'driftzone', asph: [0x525457, 0x4f5154],
    pal: { grass: [0x8f9398, 0x898d92], talus: 0x7d8186, ground: 0x84888e, hills: [0x7f8c99, 0x8996a2, 0x76838f, 0x93a0ab], peaks: 0.5, trees: 'none' },
    segs: [['S', 200], ['A', -110, 41.239, 0], ['A', 76.733, 44.517, 0], ['S', 134.496], ['A', -162.639, 31.384, 0], ['S', 174.301], ['A', 97.209, 55.262, 0], ['A', -96.491, 58.768, 0], ['S', 218.999], ['A', -115.921, 42.485, 0], ['S', 185.008], ['A', -48.891, 50.033, 0], ['S', 40.976]] },
  derbyarena: { id: 'derbyarena', aiR: 30, name: 'Arène de la Ferraille', width: 18, bankDeg: 4, bankRamp: 30, apron: 3, apronOuter: 0, wallGap: 1, infield: 14, lapEst: 24.5, lapCat: 'derby', speedGoal: 30, surface: 'dirt', gripK: 0.72, noLake: true, theme: 'scrap',
    segs: [['S', 110], ['A', 180, 32, 1], ['S', 110], ['A', 180, 32, 1]] },
  stadium: { id: 'stadium', name: 'Stade des Titans', width: 18, bankDeg: 0, bankRamp: 1, apron: 3, apronOuter: 0, wallGap: 1, infield: 16, lapEst: 21.5, lapCat: 'monster', speedGoal: 30, surface: 'dirt', gripK: 0.74, noLake: true, theme: 'stadium', jumps: true,
    hl: [[2, 0.3, 2.0, 7], [2, 0.7, 2.0, 7]],
    segs: [['S', 170], ['A', 180, 40, 0], ['S', 170], ['A', 180, 40, 0]] }
});
/* collines, terre et tour joker : positions données en segments, converties en fractions du tour */
for (const id of ['riviera', 'ring', 'sarthe', 'brique', 'mont', 'kart2', 'rx2', 'drift', 'derbyarena', 'stadium']) {
  const d = TRACKS[id], T = d.segs.reduce((a, q) => a + segLen(q), 0), u = (i, f) => ((segS(d, i, f) % T) + T) % T / T;
  if (d.hl) d.hills = d.hl.map(([i, f, h, w]) => [u(i, f), h, w / T]);
  if (d.mx) d.mixed = [[u(d.mx[0], 0), u(d.mx[1], 1)]];
  if (d.jk) d.joker = { u0: u(d.jk[0], d.jk[1]), u1: u(d.jk[0], d.jk[2]) };
}
/* la même arène en plein hiver, pour le Derby d'Hiver seulement (13p-epreuves.js) : ni dans TRACK_ORDER, ni dans les listes des catégories */
TRACKS.derbyneige = Object.assign({}, TRACKS.derbyarena, { id: 'derbyneige', name: 'Arène de la Ferraille', temp: 10, pal: { grass: [0xeef3f8, 0xe5ecf3], apron: 0xb9b2a8, talus: 0xdfe8f0, ground: 0xe6edf4, hills: [0xdfe7ef, 0xcfd9e3, 0xe8eef4, 0xc5d0dc], peaks: 1.2, snow: true, trees: 'snow' } });
TRACK_ORDER.push('riviera', 'ring', 'sarthe', 'brique', 'mont', 'kart2', 'rx2', 'drift', 'derbyarena', 'stadium');
for (const [d, ts] of [['stock', ['brique', 'mont']], ['truck', ['brique']], ['retro', ['brique', 'ring']], ['indy', ['brique', 'riviera']], ['gt', ['ring', 'sarthe', 'mont', 'riviera']],
  ['gp', ['riviera', 'ring', 'mont']], ['proto', ['sarthe', 'ring', 'mont']], ['hyper', ['sarthe', 'ring', 'mont']], ['fe', ['riviera']], ['kart', ['kart2']], ['mower', ['kart2']],
  ['rx', ['rx2']], ['drift', ['drift', 'mont']], ['derby', ['derbyarena', 'stadium']], ['monster', ['stadium', 'rx2']], ['midget', ['stadium']], ['sprint', ['stadium']]]) {
  const D = DISC[d]; if (!D) continue; for (const t of ts) if (!D.tracks.includes(t)) D.tracks.push(t);
}
CFG.career.venues.push(
  { id: 'azur', name: 'Grand Prix de Port-Azur', track: 'riviera', laps: 8, sky: 'golden', weather: { rainP: 0.15, windMax: 4, temp: 24 }, grip: 0.98, wear: 0.95, mist: 1, pay: 1.3, pts: 1, note: 'Ville au bord de l\'eau · murs partout, épingle, tunnel' },
  { id: 'sauvage', name: 'Les 3 Tours de la Boucle Sauvage', track: 'ring', laps: 3, sky: 'grey', weather: { rainP: 0.4, windMax: 5, temp: 13 }, grip: 1, wear: 1.05, mist: 1.1, pay: 1.25, pts: 1, note: '5,2 km en forêt · crêtes où l\'on décolle, virage relevé' },
  { id: 'peupliers', name: 'Classique des Peupliers', track: 'sarthe', laps: 3, sky: 'dusk', weather: { rainP: 0.25, windMax: 6, temp: 19 }, grip: 1, wear: 1.1, mist: 1, pay: 1.25, pts: 1, note: '6 km · lignes droites sans fin, chicanes, endurance' },
  { id: 'quadri', name: 'Quadrilatère 500', track: 'brique', laps: 6, sky: 'day', weather: { rainP: 0.1, windMax: 6, temp: 27 }, grip: 1, wear: 1, mist: 1, pay: 1.2, pts: 1, note: 'Ovale rectangulaire · 4 virages plats, aspiration' },
  { id: 'belvedere', name: 'Mont-Belvédère 1000', track: 'mont', laps: 4, sky: 'day', weather: { rainP: 0.2, windMax: 8, temp: 21 }, grip: 1, wear: 1.05, mist: 1.05, pay: 1.2, pts: 1, note: 'Montée de 46 m · sommet sinueux, longue descente' },
  { id: 'tilleuls', name: 'Coupe des Tilleuls', track: 'kart2', laps: 9, sky: 'day', weather: { rainP: 0.25, windMax: 3, temp: 20 }, grip: 1, wear: 1, mist: 1, pay: 0.9, pts: 1, note: 'Karting · virages serrés sous les arbres' },
  { id: 'rochegrise', name: 'Rallycross de Roche-Grise', track: 'rx2', laps: 6, sky: 'grey', weather: { rainP: 0.35, windMax: 5, temp: 12 }, grip: 1, wear: 1.05, mist: 1.1, pay: 1.1, pts: 1, note: 'Carrière · terre et asphalte, saut, tour joker' },
  { id: 'mole', name: 'Nuit du Môle', track: 'drift', laps: 5, sky: 'night', weather: { rainP: 0.1, windMax: 3, temp: 18 }, grip: 1, wear: 1.2, mist: 1, pay: 1.05, pts: 1, note: 'Arène de drift · courbes longues, béton et conteneurs' },
  { id: 'ferraille', name: 'Derby de la Ferraille', track: 'derbyarena', laps: 20, sky: 'dusk', weather: { rainP: 0.2, windMax: 3, temp: 17 }, grip: 1, wear: 1, mist: 1, pay: 0.95, pts: 1, note: 'Arène en terre · casse autour, dernier qui roule' },
  { id: 'titans', name: 'Nuit des Titans', track: 'stadium', laps: 12, sky: 'night', weather: { rainP: 0, windMax: 2, temp: 20 }, grip: 1, wear: 1, mist: 1, pay: 1, pts: 1, note: 'Stade couvert de terre · deux sauts par tour' }
);

/* ---------- Port-Azur : la mer (au-delà du front de mer), plage ; Peupliers : champs peints sur le relief ---------- */
const Feat4 = { sea: null };
function seaDist(x, z) { const S = Feat4.sea; return S ? (x - S.x) * S.nx + (z - S.z) * S.nz : -1e9; }
{
  const cf = Track.configure;
  Track.configure = function (d) {
    const r = cf.apply(this, arguments); Feat4.sea = null;
    if (d.sea != null) {
      const f = Track.frame(segS(d, d.sea, 0.5), {}); let cx = 0, cz = 0, n = 0; const o = {};
      for (let s = 0; s < Track.total; s += 20) { Track.frame(s, o); cx += o.x; cz += o.z; n++; }
      const sg = (f.x - cx / n) * f.lx + (f.z - cz / n) * f.lz > 0 ? 1 : -1;          // la mer est du côté opposé au reste du circuit
      Feat4.sea = { x: f.x, z: f.z, nx: f.lx * sg, nz: f.lz * sg, d0: Track.HW + 17 };
    }
    return r;
  };
  const btr = buildTerrain;
  buildTerrain = function (parent, LV) {
    const m = btr(parent, LV), d = Track.def; if (!m || !(Feat4.sea || d.fields)) return m;
    const P = m.geometry.attributes.position, C = m.geometry.attributes.color, S = Feat4.sea, sand = rgb(0xd9c9a0), FC = [0xc9b35c, 0x7a5c3c, 0x6fa64c, 0x8fbf5e, 0xd9cb48, 0x9c8a50].map(rgb);
    for (let k = 0; k < P.count; k++) {
      const x = P.getX(k), z = P.getZ(k);
      if (S) { const sd = seaDist(x, z); if (sd > S.d0) P.setY(k, Math.min(P.getY(k), -1.8 - Math.min(5, (sd - S.d0) * 0.08)));
        else if (sd > S.d0 - 16) { const t = (sd - S.d0 + 16) / 16; P.setY(k, P.getY(k) * (1 - t) - 0.9 * t); C.setXYZ(k, sand[0], sand[1], sand[2]); } }
      if (d.fields) { const u = x * 0.8 + z * 0.6, v = -x * 0.6 + z * 0.8, h = hash2(Math.floor(u / 75), Math.floor(v / 115)), c = FC[(h * FC.length) | 0], e = 0.72;          // champs (parcelles de 75 × 115 m)
        C.setXYZ(k, C.getX(k) * (1 - e) + c[0] * e, C.getY(k) * (1 - e) + c[1] * e, C.getZ(k) * (1 - e) + c[2] * e); }
    }
    P.needsUpdate = true; C.needsUpdate = true; m.geometry.computeVertexNormals(); return m;
  };
}
TRACKS.sarthe.fields = true;

/* ---------- objets réutilisables ---------- */
const PYR = new THREE.ConeGeometry(0.7071, 1, 4); PYR.rotateY(Math.PI / 4);          // toit à 4 pans, aligné sur la boîte
const TOR = new THREE.TorusGeometry(1, 0.03, 6, 36), CYL6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
const _E3 = new THREE.Euler(), _Q3 = new THREE.Quaternion(), _V3 = new THREE.Vector3(), _S3 = new THREE.Vector3();
function put3(c, g, x, y, z, sx, sy, sz, rx, ry, rz, col, Bx) { _Q3.setFromEuler(_E3.set(rx, ry, rz, 'YXZ')); c.M.compose(_V3.set(x, y, z), _Q3, _S3.set(sx, sy, sz)); (Bx || c.B).addGeo(g, c.M, typeof col === 'function' ? col : () => col, 0); }
function houseAt(c, x, z, r, w, d, h, wall, roof, Bx) { c.put(c.BOX, x, h / 2, z, w, h, d, r, wall, Bx); c.put(PYR, x, h + 1.1, z, w * 1.12, 2.2, d * 1.12, r, roof, Bx); }
function palmAt(c, x, z, h) {
  if (!Tribunes.treeOk(x, z, 3.6)) return;
  Arbres.add(x, z, 9, h * 1.1, [1, 1, 1]);
}
function wreckAt(c, x, y, z, r, col, Bx) { const { put, BOX } = c; put(BOX, x, y + 0.55, z, 1.8, 0.8, 4.2, r, col, Bx); put(BOX, x, y + 1.15, z - Math.cos(r) * 0.2, 1.5, 0.55, 2, r, (cx, cy, cz, nx, ny) => (ny > 0.5 ? col : rgb(0x2a3038)), Bx); }
/* forêt clairsemée le long du tracé : nombre d'arbres visé selon le niveau, quel que soit la longueur du circuit */
function woods(c, target, rows, d0, spread, pick) {
  const { N, rnd, inner, outer, clear, free } = c, st = Math.max(1, Math.round(N * 2 * rows / Math.max(1, target)));
  for (let i = 0; i < N; i += st) for (const side of [0, 1]) for (let row = 0; row < rows; row++) {
    const k = i * 3 + row; if (rnd(k, 3 + side) > 0.75 || !free(i, 12)) continue;
    const dd = d0 + row * spread + rnd(k, 5 + side) * spread, p = side ? c.inner(i, dd) : c.outer(i, dd + 2); if (!clear(p[0], p[2], 6) || (Feat4.sea && seaDist(p[0], p[2]) > Feat4.sea.d0 - 8)) continue;
    pick(p[0], p[2], rnd(k, 7 + side), rnd(k, 9));
  }
}
const segRange = (i, f0, f1) => { const d = Track.def; return [segS(d, i, f0), segS(d, i, f1)]; };
const inSeg = (s, R) => { const T = Track.total; for (const [a, b] of R) { const u = ((s - a) % T + T) % T; if (u <= b - a) return true; } return false; };

/* ---------- décors des 10 lieux (rien en Ultra bas, allégé en Bas, détails en plus en Hyper Max) ---------- */
Object.assign(THEMES3, {
  /* Port-Azur : mer, quai et yachts, palmiers, immeubles clairs aux toits de tuiles en terrasses, casino à coupole sur la place */
  riviera(c) {
    const { N, LV, MAX, rnd, put, outer, inner, free, clear, BOX, CYL, SPH, CONE, yaw, ds, parent, B2, S } = c, SEA = Feat4.sea;
    const WALL = [0xf3e6cf, 0xe8c9a0, 0xf2d4c2, 0xdfe7ea, 0xf5efe3, 0xe9b98f, 0xf0dcb4].map(rgb), ROOF = [rgb(0xb5562e), rgb(0xa84d2a)], WIN = rgb(0x2f3a48), SHUT = [0x2f7a5a, 0x2a5f8f, 0x8f3a2a].map(rgb);
    const land = (p, m) => seaDist(p[0], p[2]) < SEA.d0 - (m || 6);
    { const g = new THREE.PlaneGeometry(4000, 4000, 8, 8), sea = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2b7ea6, roughness: 0.16, metalness: 0.08 }));          // la mer
      sea.rotation.x = -Math.PI / 2; sea.position.set(SEA.x + SEA.nx * (SEA.d0 + 1998), -0.55, SEA.z + SEA.nz * (SEA.d0 + 1998)); sea.rotation.z = Math.atan2(-SEA.nz, SEA.nx); sea.userData.noLift = true; parent.add(sea); }
    const tx = -SEA.nz, tz = SEA.nx, ry = Math.atan2(SEA.nx, SEA.nz), qx = SEA.x + SEA.nx * (SEA.d0 + 1), qz = SEA.z + SEA.nz * (SEA.d0 + 1);
    put(BOX, qx, -0.2, qz, 900, 1.7, 3, ry, rgb(0xd8cfbf), B2);          // quai
    const nb = [4, 10, 18, 28][LV], fh = Track.frame(segS(Track.def, 14, 0.5), {}), a0 = (fh.x - SEA.x) * tx + (fh.z - SEA.z) * tz;          // centrés sur le port (ligne droite du quai)
    for (let k = 0; k < nb; k++) {          // yachts amarrés en épi
      const along = a0 + (k - nb / 2) * 13 + (rnd(k, 3) - 0.5) * 3, row = k % 2, L = 10 + rnd(k, 5) * 12, off = SEA.d0 + 4 + L / 2 + row * 30, x = SEA.x + tx * along + SEA.nx * off, z = SEA.z + tz * along + SEA.nz * off;
      put(BOX, x, 0.25, z, 3 + L * 0.08, 1.5, L, ry, rgb(0xf7f8fa), B2); put(BOX, x, 1.35, z, 2.2 + L * 0.05, 0.9, L * 0.45, ry, k % 3 ? rgb(0xe9edf2) : rgb(0x1f2a3a), B2);
      if (LV >= 2) put(BOX, x, 0.95, z, 3.1 + L * 0.08, 0.18, L * 1.01, ry, [rgb(0x1f4a8a), rgb(0xd62839), rgb(0x2a3038)][k % 3], B2);
      if (rnd(k, 7) < 0.45) put(CYL6, x, 8, z, 0.18, 14 + L * 0.3, 0.18, 0, rgb(0xd8dde4), B2);
    }
    const st = Math.max(1, Math.round([30, 20, 13, 10][LV] / ds));          // immeubles en terrasses
    for (let i = 0; i < N; i += st) for (const side of [0, 1]) {
      const rg = side ? 0 : c.standTiers(i * ds); if ((!rg && !free(i, 14)) || rnd(i, 3 + side) > 0.82) continue;
      const dep = 9 + rnd(i, 9) * 4, d0 = (rg ? Track.standGap + rg * 1.8 + 7 : 3) + rnd(i, 5 + side) * 5 + dep / 2, p = side ? inner(i, d0) : outer(i, d0); if (!clear(p[0], p[2], 6) || !land(p, dep)) continue;
      const r = yaw(i), w = 9 + rnd(i, 7) * 9, fl = 2 + ((rnd(i, 11) * (LV >= 2 ? 6 : 4)) | 0), h = fl * 3.1, col = WALL[(rnd(i, 13) * WALL.length) | 0];
      put(BOX, p[0], h / 2, p[2], w, h, dep, r, col); put(PYR, p[0], h + 0.8, p[2], w * 1.06, 1.6, dep * 1.06, r, ROOF[i & 1]);
      if (LV >= 1) { const lx = S.LX[i] * (side ? -1 : 1), lz = S.LZ[i] * (side ? -1 : 1), fx = p[0] + lx * (dep / 2 + 0.06), fz = p[2] + lz * (dep / 2 + 0.06);          // fenêtres et volets côté piste
        for (let f = 0; f < fl; f++) { put(BOX, fx, 1.7 + f * 3.1, fz, w * 0.84, 1.25, 0.08, r, WIN); if (LV >= 2) put(BOX, fx + lx * 0.04, 1.7 + f * 3.1, fz + lz * 0.04, w * 0.88, 0.28, 0.06, r, SHUT[(i + f) % 3]); if (MAX && f % 2) put(BOX, fx + lx * 0.5, 0.9 + f * 3.1, fz + lz * 0.5, w * 0.7, 0.15, 1.0, r, col); } }
    }
    const pR = [segRange(14, 0, 1), segRange(12, 0, 1), segRange(7, 0.1, 0.9), segRange(0, 0.35, 0.95)];          // palmiers : port, place du casino, ligne droite
    if (LV >= 1) for (let i = 0; i < N; i += Math.max(1, Math.round((LV >= 2 ? 14 : 24) / ds))) { if (!inSeg(i * ds, pR) || !free(i, 10)) continue;
      for (const side of [0, 1]) { const p = side ? inner(i, 3.2) : outer(i, 3.2); if (clear(p[0], p[2], 2.5)) palmAt(c, p[0], p[2], 8 + rnd(i, 21 + side) * 4); } }
    { const sc = segS(Track.def, 7, 0.5), f = Track.frame(sc, {}), i0 = Math.round(Track.wrap(sc) / ds) % N;          // casino : façade à colonnes, coupole, fontaine
      for (const sg of [1, -1]) { const lat = sg * (Track.HW + 24), x = f.x + f.lx * lat, z = f.z + f.lz * lat; if (!clear(x, z, 16) || !land([x, 0, z], 20)) continue;
        const r = yaw(i0), cream = rgb(0xf4ead2); put(BOX, x, 7, z, 40, 14, 22, r, cream); put(BOX, x, 14.6, z, 42, 1.2, 23, r, rgb(0xe2d3b0)); put(SPH, x, 15, z, 11, 9, 11, 0, rgb(0x6f9a8a));
        for (const e of [-1, 1]) { const ex = x + Math.sin(r + Math.PI / 2) * e * 17, ez = z + Math.cos(r + Math.PI / 2) * e * 17; put(CYL, ex, 10, ez, 4, 20, 4, 0, cream); put(CONE, ex, 21.5, ez, 4.6, 3, 4.6, 0, rgb(0x6f9a8a)); }
        if (LV >= 1) for (let k = -4; k <= 4; k++) put(CYL, x + Math.sin(r + Math.PI / 2) * k * 4 - f.lx * sg * 11.5, 4.5, z + Math.cos(r + Math.PI / 2) * k * 4 - f.lz * sg * 11.5, 0.9, 9, 0.9, 0, rgb(0xfbf6ea));
        const gx = x - f.lx * sg * 18, gz = z - f.lz * sg * 18; put(CYL, gx, 0.35, gz, 8, 0.7, 8, 0, rgb(0xe6dcc8)); put(CYL, gx, 0.52, gz, 7, 0.4, 7, 0, rgb(0x5aa8d0));          // eau 2 cm au-dessus de la margelle (avant : à la même hauteur, l'eau et la pierre se mélangeaient)
        if (LV >= 2) put(CYL, gx, 1.6, gz, 0.5, 2.4, 0.5, 0, rgb(0xe6dcc8));
        break; }
    }
    if (MAX) for (let k = 0; k < 24; k++) { const i = (k * 61 + 17) % N; if (!inSeg(i * ds, pR.slice(0, 2))) continue; const p = (k & 1 ? inner : outer)(i, 7 + rnd(k, 31) * 4); if (!clear(p[0], p[2], 5)) continue;          // parasols du front de mer
      put(CYL6, p[0], 1.1, p[2], 0.08, 2.2, 0.08, 0, rgb(0xdddddd)); put(CONE, p[0], 2.3, p[2], 2.6, 0.6, 2.6, 0, [rgb(0xd62839), rgb(0x2f6fd6), rgb(0xf2b134)][k % 3]); }
  },
  /* Boucle Sauvage : forêt profonde (sapins et feuillus), campings de spectateurs, ruine de château sur une hauteur */
  ring(c) {
    const { N, LV, MAX, rnd, put, inner, outer, clear, free, BOX, CYL, CONE, DODE, yaw } = c, LEAF = [0x3f7f3a, 0x4c8a3f, 0x356f33, 0x5a8f3a].map(rgb), PINE = [rgb(0x24503a), rgb(0x2b5e40)];
    woods(c, [260, 600, 1100, 1500][LV], LV >= 2 ? 3 : 2, 5, 10, (x, z, a, b) => (a < 0.55 ? pineAt(c, x, z, 12 + b * 10, PINE[(b * 2) | 0], false) : leafyAt(c, x, z, 9 + b * 9, LEAF[(a * 7 * LEAF.length | 0) % LEAF.length])));
    for (let k = 0; k < [3, 6, 10, 14][LV]; k++) {          // campings : tentes et caravanes
      const i = (k * 211 + 37) % N, side = k & 1, base = side ? inner(i, 14) : outer(i, 16); if (!clear(base[0], base[2], 10) || !free(i, 20)) continue;
      const r = yaw(i); for (let n = 0; n < 6; n++) { const a = n * 1.1 + k, rr = 4 + (n % 3) * 3, x = base[0] + Math.sin(a) * rr, z = base[2] + Math.cos(a) * rr; if (!clear(x, z, 8)) continue;
        if (n % 3 === 2) { put(BOX, x, 1.3, z, 2.3, 2.3, 5.5, r + a, rgb(0xf2efe6)); put(BOX, x, 1.1, z, 2.35, 0.3, 5.55, r + a, rgb(0x2f6fd6)); }
        else put(PYR, x, 0.8, z, 2.6, 1.6, 2.6, r + a, [rgb(0xd62839), rgb(0xf2b134), rgb(0x2a9d8f), rgb(0x8338ec)][(n + k) % 4]); }
      if (LV >= 2) { put(CYL6, base[0], 3, base[2], 0.08, 6, 0.08, 0, rgb(0xcccccc)); put(BOX, base[0] + 0.7, 5.4, base[2], 1.4, 0.9, 0.05, r, [rgb(0xd62839), rgb(0xf2b134), rgb(0x2f6fd6)][k % 3]); }
    }
    for (let k = 0; k < 24; k++) { const i = (k * 83 + 5) % N, p = (k & 1 ? inner : outer)(i, 3 + rnd(k, 13) * 10), s = 1 + rnd(k, 15) * 2.5; if (clear(p[0], p[2], 3)) put(DODE, p[0], s * 0.3, p[2], s, s * 0.7, s * 1.1, rnd(k, 17) * 6, (cx, cy, cz, nx, ny) => (ny > 0.4 ? rgb(0x4f7a3a) : rgb(0x6d7466))); }
    if (LV >= 2) { const f = Track.frame(segS(Track.def, 16, 0.5), {}), lat = Track.infLat + 90, x = f.x + f.lx * lat, z = f.z + f.lz * lat, ST = rgb(0x8f8a80);          // ruine de château
      if (clear(x, z, 30)) { put(CYL, x, 11, z, 9, 22, 9, 0, ST); for (let k = 0; k < 8; k++) if (k % 2 || MAX) put(BOX, x + Math.sin(k * 0.785) * 4.2, 22.8, z + Math.cos(k * 0.785) * 4.2, 1.6, 1.8, 1.2, k * 0.785, ST);
        put(BOX, x + 12, 5, z, 18, 10, 2.4, 0, ST); put(BOX, x + 18, 7, z + 6, 2.4, 14, 12, 0, ST); }
    }
  },
  /* Circuit des Peupliers : alignements de peupliers, champs, fermes et bottes de foin, passerelle au-dessus de la piste, grande roue */
  country(c) {
    const { N, LV, MAX, rnd, put, inner, outer, clear, free, BOX, yaw, ds, S } = c, d = Track.def, POP = [rgb(0x3f7a35), rgb(0x4a8a3c), rgb(0x35702f)];
    const straights = []; d.segs.forEach((q, k) => { if (q[0] === 'S' && q[1] > 150) straights.push(segRange(k, 0.02, 0.98)); });
    const st = Math.max(1, Math.round([46, 28, 18, 13][LV] / ds));
    for (let i = 0; i < N; i += st) { if (!inSeg(i * ds, straights) || !free(i, 8)) continue;
      for (const side of [0, 1]) { const p = side ? inner(i, 9 + rnd(i, 3) * 2) : outer(i, 11 + rnd(i, 4) * 2); if (!clear(p[0], p[2], 6) || !Tribunes.treeOk(p[0], p[2], 2.5)) continue; const h = 17 + rnd(i, 5 + side) * 8;
        Arbres.add(p[0], p[2], 3, h, Arbres.tint(3, POP[(rnd(i, 7 + side) * 3) | 0])); } }
    woods(c, [60, 140, 260, 380][LV], 1, 40, 60, (x, z, a, b) => leafyAt(c, x, z, 10 + b * 8, POP[(a * 3) | 0]));
    for (let k = 0; k < [3, 6, 10, 14][LV]; k++) {          // fermes : maison, grange, bottes de foin
      const i = (k * 173 + 59) % N, p = (k & 1 ? inner : outer)(i, 40 + rnd(k, 3) * 60), r = yaw(i) + rnd(k, 5); if (!clear(p[0], p[2], 30)) continue;
      houseAt(c, p[0], p[2], r, 12, 9, 6, rgb(0xeee4d2), rgb(0x9a3b2a)); houseAt(c, p[0] + Math.sin(r) * 18, p[2] + Math.cos(r) * 18, r, 20, 12, 7, rgb(0x8a5a3a), rgb(0x5a5f66));
      if (LV >= 1) for (let n = 0; n < 6; n++) Paille.roll(c.B, p[0] + Math.sin(r + 1.6) * (14 + n * 3.5), 0, p[2] + Math.cos(r + 1.6) * (14 + n * 3.5), r + 1.6 + Math.PI / 2, 1.6, 1.3, k * 9 + n);
    }
    { const sb = segS(d, 2, 0.5), f = Track.frame(sb, {}), r = Math.atan2(f.lx, f.lz), w = Track.HW + 6;          // passerelle publicitaire
      for (const sg of [1, -1]) put(BOX, f.x + f.lx * sg * w, 5, f.z + f.lz * sg * w, 1.6, 10, 1.6, r, rgb(0xd8dce2));
      put(BOX, f.x, 10.6, f.z, 2.6, 1.2, 2 * w + 1.6, r, rgb(0xd8dce2)); put(BOX, f.x, 12.4, f.z, 2.8, 2.4, 2 * w + 1.6, r, (cx, cy) => (cy > 12.4 ? rgb(0xf2c230) : rgb(0x1f3a8a))); }
    if (LV >= 2) { const f = Track.frame(segS(d, 0, 0.75), {}), sg = (CFG.pit && 1) ? -1 : 1, lat = sg * (Track.HW + 70), x = f.x + f.lx * lat, z = f.z + f.lz * lat, r = Math.atan2(f.lx, f.lz) + Math.PI / 2;          // grande roue
      if (clear(x, z, 20)) { const R = 18, cy = R + 3, A = rgb(0xe8ecf2);
        put3(c, TOR, x, cy, z, R, R, R * 3, 0, r, 0, A); for (const e of [-1, 1]) { const off = Math.tan(0.32) * cy / 2; put3(c, BOX, x + Math.cos(r) * e * off, cy / 2, z - Math.sin(r) * e * off, 0.6, cy / Math.cos(0.32), 0.6, 0, r, e * 0.32, A); }
        for (let k = 0; k < (MAX ? 16 : 10); k++) { const a = k * Math.PI * 2 / (MAX ? 16 : 10), gx = Math.cos(a) * R, gy = Math.sin(a) * R; put3(c, BOX, x + Math.cos(r) * gx * 0.5, cy + gy * 0.5, z - Math.sin(r) * gx * 0.5, 0.25, R, 0.25, 0, r, a - Math.PI / 2, A);
          put(BOX, x + Math.cos(r) * gx, cy + gy - 1.2, z - Math.sin(r) * gx, 1.8, 1.8, 1.6, r, [rgb(0xd62839), rgb(0xf2b134), rgb(0x2f6fd6), rgb(0x2a9d8f)][k % 4]); } }
    }
    if (MAX) { const f = Track.frame(segS(d, 17, 0.5), {}), lat = Track.infLat + 160, x = f.x + f.lx * lat, z = f.z + f.lz * lat;          // clocher du village voisin
      if (clear(x, z, 30)) { put(BOX, x, 9, z, 6, 18, 6, 0, rgb(0xe2d8c2)); put(PYR, x, 22, z, 6.4, 8, 6.4, 0, rgb(0x5a5f66)); houseAt(c, x + 10, z + 4, 0.3, 14, 10, 7, rgb(0xeee4d2), rgb(0x9a3b2a)); } }
  },
  /* Quadrilatère : bande de briques sur la ligne, tour à étages (pagode), mât des positions, golf dans l'infield */
  brick(c) {
    const { N, LV, MAX, rnd, put, inner, outer, clear, free, BOX, CYL, SPH, yaw, ds } = c, BR = rgb(0x9a4a32);
    { const f = Track.frame(-1.2, {}), r = Math.atan2(f.lx, f.lz); put(BOX, f.x, 0.03, f.z, 0.9, 0.06, Track.HW * 2, r, (cx, cy, cz) => ((Math.floor(cx * 3) + Math.floor(cz * 3)) & 1 ? BR : rgb(0x8a3f2a))); }
    { const f = Track.frame(120, {}), lat = -(-Track.wallLat + 40), x = f.x + f.lx * lat, z = f.z + f.lz * lat, r = Math.atan2(f.lx, f.lz);          // tour à étages
      if (clear(x, z, 12)) for (let k = 0; k < 5; k++) { const w = 16 - k * 2.2, y = k * 6; put(BOX, x, y + 2.6, z, w, 5.2, w * 0.7, r, k % 2 ? rgb(0xeef0f2) : rgb(0x2a3038)); put(BOX, x, y + 5.5, z, w + 3, 0.5, w * 0.7 + 3, r, rgb(0x3a4048)); } }
    { const f = Track.frame(-150, {}), lat = Track.infLat + 20, x = f.x + f.lx * lat, z = f.z + f.lz * lat, r = Math.atan2(f.lx, f.lz);          // mât des positions
      if (clear(x, z, 4)) { put(BOX, x, 15, z, 1.6, 30, 1.2, r, rgb(0x2a3038)); if (LV >= 1) for (let k = 0; k < 10; k++) put(BOX, x - Math.sin(r) * 0, 28 - k * 2.6, z, 1.7, 1.8, 1.25, r, k % 2 ? rgb(0xf2f4f7) : rgb(0xf2c230)); } }
    if (LV >= 1) { let n = 0; for (let k = 0; k < [0, 20, 40, 60][LV]; k++) { const i = (k * 89 + 13) % N, p = inner(i, 30 + rnd(k, 3) * 120); if (!clear(p[0], p[2], 25)) continue; n++;          // golf : arbres, bunkers, étangs
      if (k % 5 === 0) put(CYL, p[0], 0.04, p[2], 14 + rnd(k, 5) * 10, 0.08, 9 + rnd(k, 7) * 6, rnd(k, 9) * 3, rgb(0xe0cf9a));
      else if (k % 7 === 0) put(CYL, p[0], 0.05, p[2], 22, 0.1, 15, rnd(k, 9) * 3, rgb(0x3f7fa6));
      else leafyAt(c, p[0], p[2], 8 + rnd(k, 11) * 6, [rgb(0x3f7f3a), rgb(0x4c8a3f)][k & 1]); } }
    if (MAX) for (let k = 0; k < 12; k++) { const i = (k * 97 + 41) % N, p = inner(i, 34 + rnd(k, 13) * 60); if (clear(p[0], p[2], 20)) { put(CYL6, p[0], 1.2, p[2], 0.05, 2.4, 0.05, 0, rgb(0xdddddd)); put(BOX, p[0] + 0.3, 2.2, p[2], 0.6, 0.4, 0.02, 0, rgb(0xd62839)); } }          // drapeaux de golf
  },
  /* Mont-Belvédère : arbres aux feuillages gris-vert, maisons le long de la montée, rochers au sommet, tour d'observation, panneaux */
  mount(c) {
    const { N, LV, MAX, rnd, put, inner, outer, clear, free, BOX, CYL, CONE, DODE, yaw, ds } = c, d = Track.def, EU = [0x6f8a5a, 0x7a9468, 0x5f7a4f, 0x8a9a6a].map(rgb);
    woods(c, [220, 500, 900, 1250][LV], LV >= 2 ? 3 : 2, 6, 11, (x, z, a, b) => leafyAt(c, x, z, 10 + b * 12, EU[(a * EU.length) | 0]));
    const climb = [segRange(2, 0.05, 0.95)];
    for (let i = 0; i < N; i += Math.max(1, Math.round([60, 40, 28, 22][LV] / ds))) { if (!inSeg(i * ds, climb)) continue;          // maisons le long de la montée
      for (const side of [0, 1]) { if (rnd(i, 3 + side) > 0.7) continue; const p = side ? inner(i, 14) : outer(i, 14); if (!clear(p[0], p[2], 9)) continue;
        houseAt(c, p[0], p[2], yaw(i), 11, 9, 4, [rgb(0xb0553a), rgb(0xeee4d2), rgb(0xc9a77a)][(rnd(i, 5) * 3) | 0], [rgb(0x5a5f66), rgb(0x9a3b2a)][i & 1]);
        if (LV >= 2) put(BOX, p[0] + Math.sin(yaw(i)) * 0, 0.6, p[2], 12, 1.2, 0.15, yaw(i) + Math.PI / 2, rgb(0xeeeeee)); } }
    const top = [segRange(5, 0, 1), segRange(6, 0, 1), segRange(7, 0, 1), segRange(9, 0, 1), segRange(10, 0, 1), segRange(11, 0, 1)];
    for (let i = 0; i < N; i += Math.max(1, Math.round(9 / ds))) { if (!inSeg(i * ds, top) || rnd(i, 7) > [0.2, 0.35, 0.55, 0.7][LV]) continue;          // rochers et falaises du sommet
      const p = (i & 1 ? inner : outer)(i, 3 + rnd(i, 9) * 8), s = 1.5 + rnd(i, 11) * 4; if (clear(p[0], p[2], 3)) put(DODE, p[0], s * 0.35, p[2], s, s * 0.8, s * 1.2, rnd(i, 13) * 6, rgb(0x9a8a72)); }
    if (LV >= 1) { const f = Track.frame(segS(d, 8, 0.5), {}), lat = Track.infLat + 26, x = f.x + f.lx * lat, z = f.z + f.lz * lat;          // tour d'observation au sommet
      if (clear(x, z, 10)) { put(CYL, x, 7, z, 5, 14, 5, 0, rgb(0xb8ad96)); put(CYL, x, 14.6, z, 6.4, 1.2, 6.4, 0, rgb(0x8a7f6a)); put(CONE, x, 17, z, 6.6, 3.6, 6.6, 0, rgb(0x5a5f66)); if (MAX) put(CYL6, x, 20, z, 0.08, 5, 0.08, 0, rgb(0xdddddd)); } }
    { const f = Track.frame(segS(d, 19, 0.35), {}), lat = -(-Track.wallLat + 8), x = f.x + f.lx * lat, z = f.z + f.lz * lat, r = Math.atan2(f.lx, f.lz);          // panneau au bord de la grande descente
      if (clear(x, z, 4)) { put(BOX, x, 4, z, 0.4, 8, 0.4, r, rgb(0x6b7280)); put(BOX, x, 8.5, z, 12, 3.2, 0.3, r + Math.PI / 2, (cx, cy) => (cy > 8.5 ? rgb(0xd62839) : rgb(0xf2f4f7))); } }
  },
  /* Kartodrome des Tilleuls : piles de pneus, tilleuls, club-house et gradins */
  kartpark(c) {
    const { N, LV, MAX, rnd, put, inner, outer, clear, free, BOX, CYL, yaw, ds, S } = c, TY = rgb(0x1a1c20), cyl = new THREE.CylinderGeometry(0.36, 0.36, 0.27, 8);
    for (let i = 0; i < N; i += Math.max(1, Math.round((LV >= 1 ? 3 : 6) / ds))) for (const lat of [Track.HW + 1.6, -(Track.HW + 1.6)]) { if (!free(i, 6) || KartFun.widen(i * ds, lat) > 0.1) continue; const p = c.pt(i, lat, 0);          // pas au milieu d'un raccourci du Kart fun
      for (let h = 0; h < 2; h++) c.B.addGeo(cyl, c.M.makeTranslation(p[0], 0.14 + h * 0.27, p[2]), (cx, cy, cz, nx, ny) => (h === 1 && ny > 0.5 ? (((i / 4) | 0) & 1 ? rgb(0xe8e8e8) : rgb(0xd62839)) : TY), 0); }
    woods(c, [40, 110, 200, 280][LV], 2, 8, 9, (x, z, a, b) => leafyAt(c, x, z, 9 + b * 6, [rgb(0x4f8a3a), rgb(0x5a9640), rgb(0x46803a)][(a * 3) | 0]));
    const f = Track.frame(0, {}), sg = -1, r = Math.atan2(f.lx, f.lz);          // club-house et gradins du côté opposé aux stands
    { const lat = sg * (Track.HW + 16), x = f.x + f.lx * lat, z = f.z + f.lz * lat; if (clear(x, z, 8)) { put(BOX, x, 2.6, z, 26, 5.2, 10, r, rgb(0xeef0f2)); put(BOX, x, 5.4, z, 28, 0.4, 12, r, rgb(0x2a3038));
      if (LV >= 1) put(BOX, x - f.lx * sg * 5.05, 3, z - f.lz * sg * 5.05, 22, 1.6, 0.1, r, rgb(0x2f3a48)); if (LV >= 2) for (let k = -2; k <= 2; k++) put(CYL6, x + Math.sin(r + Math.PI / 2) * k * 5, 8, z + Math.cos(r + Math.PI / 2) * k * 5, 0.06, 5, 0.06, 0, rgb(0xdddddd)); } }
    { const f2 = Track.frame(-45, {}), r2 = Math.atan2(f2.lx, f2.lz); for (let t = 0; t < 4; t++) { const lat = sg * (Track.HW + 8.3 + t * 1.2), x = f2.x + f2.lx * lat, z = f2.z + f2.lz * lat; if (!clear(x, z, 3.5)) continue;
      put(BOX, x, 0.25 + t * 0.5, z, 30, 0.5 + t * 1.0, 1.2, r2, rgb(0x9aa3ad)); if (LV >= 2) for (let k = 0; k < 14; k++) if (rnd(k, t + 3) < 0.6) put(BOX, x + Math.sin(r2 + Math.PI / 2) * (k - 6.5) * 2, 1.0 + t * 0.5 + 0.45, z + Math.cos(r2 + Math.PI / 2) * (k - 6.5) * 2, 0.5, 0.9, 0.4, r2, [rgb(0xd62839), rgb(0x2f6fd6), rgb(0xf2b134), rgb(0x2a9d8f), rgb(0xeeeeee)][(k + t) % 5]); } }
    if (MAX) for (let k = 0; k < 10; k++) { const i = (k * 37 + 3) % N, p = outer(i, 4); if (clear(p[0], p[2], 2.5)) { put(CYL6, p[0], 2.5, p[2], 0.06, 5, 0.06, 0, rgb(0xdddddd)); put(BOX, p[0] + 0.5, 4.5, p[2], 1, 0.7, 0.03, 0, (cx) => ((Math.floor(cx * 4) & 1) ? rgb(0x111111) : rgb(0xffffff))); } }
  },
  /* Carrière de Roche-Grise : falaises en strates, tas de gravier, tombereau, concasseur et tapis, balisage du tour joker */
  quarry(c) {
    const { N, LV, MAX, rnd, put, inner, outer, clear, free, BOX, CYL, CONE, DODE, yaw, ds } = c, ST = [0xa29a8c, 0x938b7c, 0xb3ab9c, 0x8a8272].map(rgb), CONEC = rgb(0xff7a1a);
    for (let i = 0; i < N; i += Math.max(1, Math.round([26, 16, 11, 8][LV] / ds))) for (const side of [0, 1]) {          // falaises
      const p = side ? inner(i, 40 + rnd(i, 3 + side) * 30) : outer(i, 42 + rnd(i, 3 + side) * 30), s = 8 + rnd(i, 5 + side) * 9; if (!clear(p[0], p[2], 30)) continue;
      put(DODE, p[0], s * 0.4, p[2], s * 1.4, s, s * 1.2, rnd(i, 7) * 6, (cx, cy) => ST[(Math.floor(cy / 2.2) & 3)]); }
    for (let k = 0; k < [4, 8, 12, 16][LV]; k++) { const i = (k * 67 + 11) % N, p = (k & 1 ? inner : outer)(i, 16 + rnd(k, 3) * 14), h = 4 + rnd(k, 5) * 5; if (clear(p[0], p[2], 12)) put(CONE, p[0], h / 2, p[2], h * 2.4, h, h * 2.4, rnd(k, 7) * 3, [rgb(0xc9b48a), rgb(0x9a958c), rgb(0x6a655e)][k % 3]); }
    { const f = Track.frame(segS(Track.def, 7, 0.5), {}), lat = Track.infLat + 26, x = f.x + f.lx * lat, z = f.z + f.lz * lat, r = Math.atan2(f.lx, f.lz), Y = rgb(0xf2b134), TY = rgb(0x1a1c20);          // tombereau
      if (clear(x, z, 8)) { put(BOX, x, 2.4, z, 4.2, 1.6, 9, r, Y); put(BOX, x, 3.6, z - Math.cos(r) * 2.8, 4.2, 2.2, 3.2, r, Y); put(BOX, x, 4.1, z + Math.cos(r) * 1.4, 4.4, 1.8, 5.6, r, rgb(0xc98a20));
        for (const [a, b] of [[-1.9, -3], [1.9, -3], [-1.9, 3], [1.9, 3]]) put3(c, CYL, x + Math.cos(r) * a + Math.sin(r) * b, 1.3, z - Math.sin(r) * a + Math.cos(r) * b, 2.6, 1.1, 2.6, 0, r, Math.PI / 2, TY); } }
    if (LV >= 1) { const f = Track.frame(segS(Track.def, 2, 0.5), {}), lat = -(-Track.wallLat + 34), x = f.x + f.lx * lat, z = f.z + f.lz * lat, r = Math.atan2(f.lx, f.lz);          // concasseur et tapis
      if (clear(x, z, 14)) { put(BOX, x, 7, z, 10, 14, 10, r, rgb(0x6c7380)); put3(c, CONE, x, 15.5, z, 8, 3, 8, Math.PI, r, 0, rgb(0x8a9099)); put3(c, BOX, x + Math.sin(r) * 18, 7, z + Math.cos(r) * 18, 1.4, 0.6, 30, -0.42, r, 0, rgb(0x2a3038)); } }
    const J = Track.def.joker; if (J) { const s0 = Track.sOfU(J.u0), s1 = Track.sOfU(J.u1), f = {};          // tour joker : couloir balisé
      Cones.joker();                                                                                    // cônes que l'on peut renverser (04g-barriers.js)
      Track.frame(s0 - 8, f); const lat = Track.HW + 4.5; put(BOX, f.x + f.lx * lat, 1.1, f.z + f.lz * lat, 0.2, 2.2, 0.2, 0, rgb(0xf2f4f7)); put(BOX, f.x + f.lx * lat, 2.5, f.z + f.lz * lat, 2.6, 1.0, 0.1, Math.atan2(f.lx, f.lz) + Math.PI / 2, CONEC); }
    if (MAX) for (let k = 0; k < 16; k++) { const i = (k * 53 + 29) % N, p = (k & 1 ? inner : outer)(i, 6 + rnd(k, 9) * 6), s = 0.6 + rnd(k, 11); if (clear(p[0], p[2], 3)) put(DODE, p[0], s * 0.3, p[2], s, s * 0.7, s, rnd(k, 13) * 6, ST[k & 3]); }          // blocs éboulés
  },
  /* Arène du Môle : conteneurs empilés, mâts d'éclairage, panneaux graffés, murs de pneus dans les virages, écran géant */
  driftzone(c) {
    /* conteneurs : la 2e rangée est posée à côté de la 1re, dans le sens de leur largeur (avant : dans le sens de leur longueur, les deux
       rangées se recouvraient sur 9 m, deux couleurs dans le même mur) */
    const { N, LV, MAX, rnd, put, inner, outer, clear, free, BOX, CYL, yaw, ds } = c, CNT = [0xc0392b, 0x2471a3, 0x1e8449, 0xd68910, 0x7d3c98, 0x5d6d7e, 0xe67e22, 0x17a589].map(rgb), GR = [0xff006e, 0x3a86ff, 0xffbe0b, 0x8338ec, 0x06d6a0, 0xfb5607].map(rgb);
    const YARD = [];          // emprise de chaque pile (cercle) : deux piles voisines ne tombent plus l'une dans l'autre dans les virages
    for (let i = 0; i < N; i += Math.max(1, Math.round([40, 26, 18, 14][LV] / ds))) for (const side of [0, 1]) { if (!free(i, 14)) continue;
      const p = side ? inner(i, 12 + rnd(i, 3) * 10) : outer(i, 12 + rnd(i, 5) * 10), r = yaw(i); if (!clear(p[0], p[2], 10)) continue;
      { const cx = p[0] + Math.sin(r) * 1.3, cz = p[2] + Math.cos(r) * 1.3; if (YARD.some((q) => Math.hypot(q[0] - cx, q[1] - cz) < 13)) continue; YARD.push([cx, cz]); }
      const hm = 1 + ((rnd(i, 9) * (LV >= 2 ? 3 : 2)) | 0); for (let row = 0; row < 2; row++) for (let h = 0; h < hm - row; h++) put(BOX, p[0] + Math.sin(r) * row * 2.6, 1.3 + h * 2.6, p[2] + Math.cos(r) * row * 2.6, 12, 2.55, 2.45, r, CNT[((rnd(i * 7 + row, 11 + h) * CNT.length) | 0)]); }
    for (let i = 0; i < N; i += Math.max(1, Math.round(38 / ds))) { if (!free(i, 4)) continue; for (const side of [0, 1]) { const p = side ? inner(i, 4) : outer(i, 4); if (!clear(p[0], p[2], 3)) continue; put(CYL6, p[0], 10, p[2], 0.35, 20, 0.35, 0, rgb(0x8c939e)); put(BOX, p[0], 20.3, p[2], 2.4, 0.8, 1.4, yaw(i), rgb(0xf6f3dc)); } }
    if (LV >= 1) for (let i = 0; i < N; i += Math.max(1, Math.round(30 / ds))) { if (!free(i, 8) || rnd(i, 13) > 0.6) continue; const p = outer(i, 2.2); if (!clear(p[0], p[2], 1.5)) continue;          // panneaux graffés
      const a = GR[(rnd(i, 15) * 6) | 0], b = GR[(rnd(i, 17) * 6) | 0], k0 = rnd(i, 19) * 6; put(BOX, p[0], 2.2, p[2], 10, 4.4, 0.25, yaw(i) + Math.PI / 2, (cx, cy, cz) => (Math.sin(cx * 0.9 + cz * 0.9 + cy * 1.7 + k0) > 0.2 ? a : b)); }
    // murs de pneus des virages serrés : solides, posés par 04g-barriers.js
    { const f = Track.frame(Track.total * 0.5, {}), lat = Track.infLat + 30, x = f.x + f.lx * lat, z = f.z + f.lz * lat, r = Math.atan2(f.lx, f.lz);          // écran géant
      if (clear(x, z, 10)) { put(BOX, x, 9, z, 0.8, 18, 0.8, r, rgb(0x2a3038)); put(BOX, x, 16, z, 16, 9, 0.6, r + Math.PI / 2, (cx, cy, cz, nx, ny, nz) => (Math.abs(ny) > 0.5 || Math.abs(nx * Math.cos(r) - nz * Math.sin(r)) > 0.5 ? rgb(0x1a1c20) : rgb(0x3a86ff))); } }
    if (MAX) for (let k = 0; k < 8; k++) { const i = (k * 131 + 17) % N, p = inner(i, 10); if (!clear(p[0], p[2], 6)) continue; const r = yaw(i), col = GR[k % 6];          // tentes des équipes
      for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) put(CYL6, p[0] + a, 1.2, p[2] + b, 0.06, 2.4, 0.06, 0, rgb(0xcccccc)); put(PYR, p[0], 2.8, p[2], 3.4, 0.9, 3.4, r, col); }
  },
  /* Arène de la Ferraille : montagnes d'épaves, grue à aimant, piles de pneus, hangars, projecteurs */
  scrap(c) {
    const { N, LV, MAX, rnd, put, inner, outer, clear, free, BOX, CYL, yaw, ds } = c, CC = [0xb03a2e, 0x2e6fb0, 0x3a8a4a, 0xc9a227, 0x6c7380, 0x8a5a3a, 0xd8dce2, 0x5a3a8a].map((h) => rgb(h).map((v) => v * 0.8));
    for (let i = 0; i < N; i += Math.max(1, Math.round([18, 11, 7, 5][LV] / ds))) for (const side of [0, 1]) { if (!free(i, 8)) continue;          // épaves empilées
      const p = side ? inner(i, 8 + rnd(i, 3) * 8) : outer(i, 6 + rnd(i, 5) * 8); if (!clear(p[0], p[2], 5)) continue; const hm = 1 + ((rnd(i, 7 + side) * (LV >= 2 ? 3 : 2)) | 0);
      for (let h = 0; h < hm; h++) wreckAt(c, p[0] + (rnd(i, 9 + h) - 0.5) * 1.2, h * 1.45, p[2] + (rnd(i, 11 + h) - 0.5) * 1.2, rnd(i, 13 + h) * 6, CC[((rnd(i, 15 + h) * CC.length) | 0)]); }
    { const f = Track.frame(Track.total * 0.25, {}), lat = -(-Track.wallLat + 22), x = f.x + f.lx * lat, z = f.z + f.lz * lat, r = Math.atan2(f.lx, f.lz) + 0.6, Y = rgb(0xf2b134);          // grue à aimant
      if (clear(x, z, 10)) { put(BOX, x, 11, z, 1.6, 22, 1.6, r, Y); put(BOX, x + Math.sin(r) * 7, 22.5, z + Math.cos(r) * 7, 1.4, 1.4, 20, r, Y); put(CYL6, x + Math.sin(r) * 15, 17, z + Math.cos(r) * 15, 0.06, 10, 0.06, 0, rgb(0x333333)); put(CYL, x + Math.sin(r) * 15, 11.6, z + Math.cos(r) * 15, 2.6, 0.6, 2.6, 0, rgb(0x2a3038));
        if (LV >= 1) wreckAt(c, x + Math.sin(r) * 15, 9.4, z + Math.cos(r) * 15, r, CC[1]); } }
    for (let k = 0; k < [2, 4, 6, 8][LV]; k++) { const i = (k * 71 + 23) % N, p = (k & 1 ? inner : outer)(i, 22 + rnd(k, 3) * 10); if (!clear(p[0], p[2], 10)) continue; const r = yaw(i);          // hangars en tôle
      put(BOX, p[0], 3, p[2], 14, 6, 10, r, rgb(0x8a9099)); put3(c, BOX, p[0], 6.6, p[2], 15, 0.3, 11, 0.12, r, 0, rgb(0x6c7380)); }
    for (let i = 0; i < N; i += Math.max(1, Math.round(28 / ds))) { if (!free(i, 4)) continue; const p = outer(i, 3); if (clear(p[0], p[2], 2)) { put(CYL6, p[0], 8, p[2], 0.3, 16, 0.3, 0, rgb(0x6c7380)); put(BOX, p[0], 16.2, p[2], 1.8, 0.7, 1.2, yaw(i), rgb(0xf6f3dc)); } }
    if (LV >= 1) for (let k = 0; k < [0, 6, 10, 16][LV]; k++) { const i = (k * 41 + 7) % N, p = (k & 1 ? inner : outer)(i, 3 + rnd(k, 5) * 3); if (!clear(p[0], p[2], 2)) continue; for (let h = 0; h < 4; h++) put(CYL, p[0], 0.17 + h * 0.34, p[2], 0.9, 0.32, 0.9, 0, rgb(0x1a1c20)); }
  },
  /* Stade des Titans : tribunes tout autour, toit, pylônes d'éclairage, écran géant, carcasses écrasées près des sauts */
  stadium(c) {
    const { N, LV, MAX, rnd, put, inner, outer, clear, free, standTiers, BOX, CYL, yaw, ds, S } = c, CROWD = [0xd62839, 0x2f6fd6, 0xf2b134, 0x2a9d8f, 0xeeeeee, 0x8338ec, 0x1a1c20].map(rgb), tiers = [3, 4, 6, 7][LV], gens = [];
    for (let i = 0; i < N; i += Math.max(1, Math.round(6 / ds))) { if (standTiers(i * ds)) continue; const r = yaw(i);          // tribunes continues
      for (let t = 0; t < tiers; t++) { const p = outer(i, 3 + t * 2.4); put(BOX, p[0], 0.6 + t * 1.1, p[2], 6.3, 1.2 + t * 2.2, 2.45, r, t & 1 ? rgb(0x8a929c) : rgb(0x9aa3ad));
        if (LV >= 3) { for (let k = 0; k < 5; k++) { const u = (k - 2) * 1.22 + (rnd(i * 5 + t, k + 40) - 0.5) * 0.5; if (rnd(i * 9 + t, k) < 0.82) gens.push(p[0] + Math.cos(r) * u, 1.54 + t * 2.2, p[2] - Math.sin(r) * u, r, rnd(i * 7 + t * 13, k + 60)); } }          // de vrais spectateurs (06d-public.js) ; avant, des boîtes de couleur
        else if (LV >= 2) for (let k = 0; k < 3; k++) if (rnd(i * 9 + t, k) < 0.75) put(BOX, p[0] + Math.cos(r) * (k - 1) * 2, 1.65 + t * 2.2, p[2] - Math.sin(r) * (k - 1) * 2, 0.55, 0.9, 0.45, r, CROWD[((rnd(i + t * 31, k + 5) * CROWD.length) | 0)]); }
      if (LV >= 1) { const p = outer(i, 3 + tiers * 2.4); put(BOX, p[0], 3 + tiers * 2.2, p[2], 6.3, 0.5, tiers * 2.4 + 2, r, rgb(0x3a4048)); } }
    if (gens.length) { const g0 = CROWD_GRP; c.parent.add(Foule.build3D(gens)); CROWD_GRP = g0 || CROWD_GRP; }
    const o = {}; for (const u of [0.125, 0.375, 0.625, 0.875]) { Track.frame(Track.total * u, o); const lat = Track.wallLat - 4 - tiers * 2.4 - 6, x = o.x + o.lx * lat, z = o.z + o.lz * lat;          // pylônes d'éclairage
      put(CYL6, x, 20, z, 0.8, 40, 0.8, 0, rgb(0x8c939e)); put(BOX, x, 40.5, z, 6, 3, 1.2, Math.atan2(o.lx, o.lz) + Math.PI / 2, rgb(0xf6f3dc)); }
    { Track.frame(Track.total * 0.5, o); const lat = Track.wallLat - 4 - tiers * 2.4 - 2, x = o.x + o.lx * lat, z = o.z + o.lz * lat, r = Math.atan2(o.lx, o.lz);          // écran géant au bout du stade
      put(BOX, x, 14 + tiers, z, 20, 11, 0.8, r + Math.PI / 2, (cx, cy, cz, nx, ny, nz) => (Math.abs(ny) > 0.5 || Math.abs(nx * Math.cos(r) - nz * Math.sin(r)) > 0.5 ? rgb(0x1a1c20) : rgb(0xff006e))); }
    const J = [segRange(2, 0.3, 0.3)[0], segRange(2, 0.7, 0.7)[0]];          // carcasses écrasées près des sauts (dans l'infield)
    for (const s of J) { Track.frame(s, o); const r = Math.atan2(o.lx, o.lz); for (let k = 0; k < (LV >= 2 ? 6 : 3); k++) { const lat = Track.HW + 6 + k * 2.3, x = o.x + o.lx * lat, z = o.z + o.lz * lat; wreckAt(c, x, 0, z, r + Math.PI / 2 + (rnd(k, 3) - 0.5) * 0.3, CROWD[k % 6].map((v) => v * 0.7)); } }
    if (MAX) for (let k = 0; k < 10; k++) { const i = (k * 47 + 9) % N, p = inner(i, 4 + rnd(k, 7) * 6); if (clear(p[0], p[2], 3)) put(CYL, p[0], 0.7, p[2], 1.2, 1.4, 1.2, 0, [rgb(0xd62839), rgb(0x2f6fd6), rgb(0xf2b134)][k % 3]); }          // fûts
  }
});

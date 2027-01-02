'use strict';
/* =====================================================================
   05sb. KART EN SALLE (docs/SALLES.md)
   Une salle est un circuit de kart comme les autres (TRACKS) avec une fiche `salle` : le lieu n'a ni pelouse, ni montagnes, ni
   tribunes, mais un sol, des murs, un toit, des lampes et un salon vitré pour le public. Tout est bâti ici (Salles.world), à la
   place du décor de plein air de 04-world.js.
   fiche `salle` :
     h        hauteur sous plafond (m) · marge : du bord de la piste aux murs [x-, x+, z-, z+] ; le salon est du côté z+, le long de la ligne de départ
     ciel     éclairage (CFG.career.skies) · lum : [au plus sombre, sous une lampe] · pas : écart entre les lampes (m)
     echo     [force, retour, aigus gardés (Hz)] : béton et tôle renvoient tout, le velours étouffe ; le délai vient de la taille de la salle
     sol, mur, plafond, bloc : couleurs · blocs : les deux couleurs des protections · filet : couleur du ruban lumineux (facultatif)
   d.sol(x, z) : hauteur du sol (m) à x et z comptés depuis le coin x-, z- de la piste ; absent, le sol est plat.
     porte    salle ouverte sur dehors (avec ouvert: true) : le bâtiment s'arrête à cette abscisse x (m), la piste continue au-delà, sous la pluie s'il pleut
     verre    toit de verre : la pluie tape dessus, la piste reste sèche · murs, toit : false quand le lieu bâtit les siens (BATI, 05sd-serre-hangar.js)
   deux étages : 05sc-etages.js.
   ===================================================================== */
Object.assign(CFG.career.skies, {          // el, az, nt, cov : 15zm-rendu2.js (le soleil au zénith donne l'ombre des lampes, juste sous le kart)
  salle: { bg: 0x23272e, hemi: 1.05, sun: 0.55, sol: 0xa9adb2, sunCol: 0xfff4e2, tint: 0x8c97a4, el: 78, az: 20, nt: 0, cov: 1 },
  /* finale d'une soirée : lumières baissées, il reste les rubans des protections, l'écran et le salon */
  salleN: { bg: 0x0a0c11, hemi: 0.3, sun: 0.12, sunCol: 0x9fb8ff, sol: 0x3a4660, tint: 0x20262e, el: 78, az: 20, nt: 0, cov: 1 },
  sceneN: { bg: 0x0b070a, hemi: 0.3, sun: 0.12, sunCol: 0xffb090, sol: 0x5a3a44, tint: 0x20262e, el: 74, az: 30, nt: 0, cov: 1 },
  scene: { bg: 0x1a1214, hemi: 0.98, sun: 0.5, sol: 0xa08a80, sunCol: 0xffd9b0, tint: 0x6e5a56, el: 74, az: 30, nt: 0, cov: 1 }
});
{
  const K = { aiR: 8, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 3, infield: 10, lapCat: 'kart', noLake: true, theme: 'salle', kart: true, salleKart: 'kloc' };
  Object.assign(TRACKS, {
    /* une logistique désaffectée : béton lissé qui glisse, grand virage à fond le long des quais, retour en lacets entre les palettes */
    halle: Object.assign({}, K, { id: 'halle', name: 'Halle aux Palettes', width: 8.5, lapEst: 31.5, speedGoal: 30, field: 10, gripK: 0.94, asph: [0x6b7077, 0x666b72],
      salle: { record: 'Mado Vasseur', h: 9, marge: [9, 9, 9, 15], ciel: 'salle', echo: [0.4, 0.6, 3200], lum: [0.66, 1.12], pas: 15, sol: 0x8b8f94, mur: 0xaeb4ba, bande: 0x2f6fd6, plafond: 0x757b84, blocs: [0xf2b134, 0x2f6fd6] },
      segs: [['S', 94], ['A', 90, 10, 0], ['S', 38], ['A', 90, 10, 0], ['A', 90, 9, 0], ['S', 18.194], ['A', -81.87, 9, 0], ['S', 4.043], ['A', -86.241, 10, 0], ['S', 21.354], ['A', 78.111, 10, 0], ['S', 2.257], ['A', 114.775, 10, 0], ['S', 6.731], ['A', -69.775, 9, 0], ['S', 8.407], ['A', -82.875, 9, 0], ['S', 9.518], ['A', -56.211, 10, 0], ['S', 13.065], ['A', 94.086, 9, 0], ['S', 0.334], ['A', 90, 10, 0], ['S', 38], ['A', 90, 10, 0]] }),
    /* départ sur la scène, plongée dans l'orchestre, montée vers le balcon, longue allée du fond, puis deux lacets entre les fauteuils jusqu'à la scène.
       Premier virage à 33 m de la ligne, à angle droit et large : le premier tracé (deux épingles à la file, 22 m après la ligne) arrêtait tout le peloton cinq secondes */
    cinema: Object.assign({}, K, { id: 'cinema', name: 'Le Vieux Cinéma', width: 8, lapEst: 31, speedGoal: 30, field: 9, asph: [0x64545a, 0x5f5056],
      sol: (x, z) => { const y = 57 - z; return y < 8 ? 1.8 : y < 22 ? 1.8 * (1 - smooth01((y - 8) / 14)) : 3.4 * smooth01((y - 22) / 35); },
      salle: { record: 'Le Projectionniste', h: 13, marge: [8, 8, 8, 13], ciel: 'scene', echo: [0.24, 0.32, 1300], lum: [0.62, 1.1], pas: 17, sol: 0x6a2830, mur: 0x7a3a34, bande: 0xc79a4a, plafond: 0x5a3f42, blocs: [0xb3202c, 0xf0dcae], filet: 0xffc873, ecran: [21, 6.4] },
      segs: [['S', 66], ['A', 90, 11, 0], ['S', 17], ['A', -90, 10, 0], ['S', 10], ['A', 90, 10, 0], ['A', 90, 9, 0], ['S', 92], ['A', 90, 9.5, 0], ['A', 90, 9.5, 0], ['S', 49], ['A', -90, 9.5, 0], ['A', -90, 9.5, 0], ['S', 55], ['A', 90, 9.5, 0], ['A', 90, 9.5, 0]] })
  });
}
const SALLES = ['halle', 'cinema'];
TRACK_ORDER.push(...SALLES);
addTracks('kart', SALLES);

const Salles = (() => {
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 10), SPH = new THREE.SphereGeometry(0.5, 8, 6), UP = [0, 1, 0], DOWN = [0, -1, 0];
  const on = () => !!(Track.def && Track.def.salle), C = (h) => rgb(h), WH = C(0xf2f4f7), DK = C(0x24282e), STEEL = C(0x9aa3ad), TY = C(0x1a1c20);
  const SKIN = [0xf1c9a5, 0xd9a47a, 0xa8714f, 0x6e4a33].map(C), CLOTH = [0x2f6fd6, 0xd62839, 0x2a3038, 0xf2b134, 0x1d3f72, 0xe8e8e8, 0x7d3c98, 0xe67e22].map(C);
  const JAMBES = [0x2a3038, 0x33415c, 0x4a5568, 0x6b5b4a, 0x1f2329, 0x7d8590].map(C), CHEVEUX = [0x1c1512, 0x3a2618, 0x6b4526, 0x9a7440, 0x8d8a86, 0x2a1d18].map(C), SPH2 = new THREE.SphereGeometry(0.5, 10, 8);
  let lampes = [], rubans = [], halo = null, board = null, guichet = null;          // le tableau des temps

  /* ---------- la salle : ses murs, et de la place pour le décor ---------- */
  function plan() {
    const d = Track.def, S = d.salle, f = {}, P = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let s = 0; s < Track.total; s += 1) { Track.frame(s, f); P.push([f.x, f.z, Track.elevAt(s), f.lx, f.lz]); x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); z0 = Math.min(z0, f.z); z1 = Math.max(z1, f.z); }
    const m = S.marge.map((v) => v + Track.HW);
    /* sol : hauteur au point (x, z) ; hors du tracé, celle du bord le plus proche. Sous la piste et ses protections, la hauteur de la piste elle-même :
       elle est plate en travers, alors qu'une salle en pente continue de monter (avant : la moquette couvrait la moitié de la piste, les karts s'y enfonçaient) */
    const brut = d.sol ? (x, z) => d.sol(clamp(x - x0, 0, x1 - x0), clamp(z - z0, 0, z1 - z0)) : () => 0, R0 = Track.HW + 4;
    const sol = d.sol ? (x, z) => { let bd = 1e9, y = 0; for (const p of P) { const q = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (q < bd) { bd = q; y = p[2]; } } bd = Math.sqrt(bd); return bd > R0 + 4 ? brut(x, z) : lerp(y, brut(x, z), smooth01((bd - R0) / 4)); } : brut;
    /* aucune piste à moins de r mètres du bord, entre les hauteurs a et b (deux étages : chacun son décor) */
    const libre = (x, z, r, a, b) => { const q = (Track.HW + 1.8 + r) ** 2; for (const p of P) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < q && (a == null || (p[2] > a - 3 && p[2] < b + 0.5))) return false; return true; };
    const H = { def: d, S, x0: x0 - m[0], x1: S.porte ? x0 + S.porte : x1 + m[1], z0: z0 - m[2], z1: z1 + m[3], tx0: x0, tx1: x1, tz0: z0, tz1: z1, h: S.h, sol, libre, P }; H.dalle = S.dalle ? Etages.plan(H, S.dalle) : null; return H;          // dalle : le plancher de l'étage du haut (05sc-etages.js)
  }
  /* ---------- construction ---------- */
  /* à l'envers (05se-versions.js), la salle est le même bâtiment vu dans une glace : murs, étages et décor sont montés d'après le circuit d'origine,
     dans un groupe retourné (rv) ; piste, protections, stands et départ le sont ensuite d'après la version. */
  let MX = 0, MZ = 0;
  function world(dehors) {
    const ver = Track.def, rv = !!ver.rev, parent = rv ? new THREE.Group() : dehors;
    if (rv) { const a = Track.frame(0, {}); Track.configure(TRACKS[ver.lieuId]); const b = Track.frame(0, {}); MX = a.x + b.x; MZ = a.z - b.z; parent.scale.x = -1; parent.position.set(MX, 0, MZ); parent.userData.noLift = true; dehors.add(parent); }
    const fin = () => { if (rv && Track.def !== ver) Track.configure(ver); };
    try { return batir(dehors, parent, ver, rv); } finally { fin(); Arbres.repere(null); }
  }
  function batir(dehors, parent, ver, rv) {
    Arbres.reset(); if (rv) Arbres.repere((x, z) => [MX - x, z + MZ]); const LV = Game.worldLevel = Game.sceneryLevel ? Game.sceneryLevel() : 2, d = Track.def, S = d.salle, H = plan(), HW = Track.HW, f = {};
    const B = new GeoBuilder(), D = new GeoBuilder(), G = new GeoBuilder(), LA = new GeoBuilder(), FI = new GeoBuilder(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Z = new THREE.Vector3();          // B : sol et piste (matières, ombres) · D : le reste · G : ce qui brille · LA : les lampes du toit · FI : le ruban des protections
    /* lumière peinte : plus claire sous chaque lampe */
    const nx = Math.max(1, Math.round((H.x1 - H.x0) / S.pas)), nz = Math.max(1, Math.round((H.z1 - H.z0) / S.pas)), px = (H.x1 - H.x0) / nx, pz = (H.z1 - H.z0) / nz;
    const lum0 = (x, z, y) => { if (y != null && H.dalle && y < H.dalle.y - 1.2 && H.dalle.a(x, z)) return Etages.lum(H, x, z); const u = (x - H.x0) / px - 0.5, v = (z - H.z0) / pz - 0.5, a = 0.5 + 0.5 * Math.cos(TAU * u), b = 0.5 + 0.5 * Math.cos(TAU * v); return lerp(S.lum[0], S.lum[1], a * b * 0.75 + (a + b) * 0.125); };
    const lum = !S.porte ? lum0 : (x, z, y) => { const e = H.x1 - x; return e < 0 ? 1 : e > 30 ? lum0(x, z, y) : lerp(1, lum0(x, z, y), smooth01(e / 30)); };          // porte ouverte : le jour entre
    const lit = (c, x, z, k, y) => { const l = lum(x, z, y) * (k || 1);          // y : hauteur du point ; sous une dalle, la lumière vient de ses néons
      return [Math.min(1, c[0] * l), Math.min(1, c[1] * l), Math.min(1, c[2] * l)]; };
    const put = (g, x, y, z, sx, sy, sz, rot, col, on2) => { Q.setFromEuler(E.set(0, rot || 0, 0)); M.compose(V.set(x, y, z), Q, Z.set(sx, sy, sz)); (on2 || D).addGeo(g, M, typeof col === 'function' ? col : () => col, 0); };
    const put3 = (g, x, y, z, sx, sy, sz, rx, ry, rz, col, on2) => { Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')); M.compose(V.set(x, y, z), Q, Z.set(sx, sy, sz)); (on2 || D).addGeo(g, M, typeof col === 'function' ? col : () => col, 0); };
    const glow = (x, y, z, sx, sy, sz, rot, col) => put(BOX, x, y, z, sx, sy, sz, rot, col, G);

    const BV = rv ? new GeoBuilder() : B, DV = rv ? new GeoBuilder() : D, FV = rv ? new GeoBuilder() : FI, xo = (x) => (rv ? MX - x : x);          // ce qui suit la piste de la version
    if (!rv) { Paille.reset(LV); buildPitArea(B, LV, parent); } Barriers.build(PitLayout.want.disc); if (!rv) { Cones.reset(); piste(); }
    const monte = () => {
    guichet = null; sol(); murs(); toit(); if (d.niveaux) Etages.batir({ parent, LV, H, S, B, D, G, LA, FI, put, put3, lit, BOX, CYL });
    const c = { parent, LV, H, S, B, D, G, FI, LA, put, put3, glow, lit, lum, BOX, CYL, SPH, rnd: hash2, personne };
    if (BATI[Track.lieuId]) BATI[Track.lieuId](c);
    if (LV >= 0) { salon(c); (DECOR[Track.lieuId] || (() => {}))(c); }
    };
    if (rv) { B.tk = new Map(); Miroir.envers(monte); Track.configure(ver); Arbres.repere(null); Paille.reset(LV); buildPitArea(BV, LV, dehors); Barriers.build(PitLayout.want.disc); Cones.reset(); piste(); if (guichet) { guichet.x = MX - guichet.x; guichet.z += MZ; } } else monte();
    { const g = new THREE.Group(), DB = new GeoBuilder(); Depart.build(DB, g, LV); if (DB.p.length) g.add(new THREE.Mesh(DB.build(), new THREE.MeshLambertMaterial({ vertexColors: true }))); g.position.y = Track.elevAt(0); g.traverse((o) => { o.userData.plain = true; }); dehors.add(g); }

    const add = (b, mat, plain, L, ou) => { if (!b.p.length) return; for (const g of b.buildChunks(48)) { const m = new THREE.Mesh(g, mat); if (L) L.push(m); m.userData.noLift = true; if (plain) m.userData.plain = true; (ou || parent).add(m); } };
    add(B, new THREE.MeshLambertMaterial({ vertexColors: true })); add(D, new THREE.MeshLambertMaterial({ vertexColors: true }), true); const BR = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); add(G, BR, true); lampes = []; rubans = []; add(LA, BR, true, lampes); add(FI, BR, true, rubans); halos(dehors);
    if (rv) { const ML = new THREE.MeshLambertMaterial({ vertexColors: true }); add(BV, ML, false, null, dehors); add(DV, ML, true, null, dehors); add(FV, BR, true, rubans, dehors); }
    if (S.porte) Night.attach(dehors);
    { const o = new THREE.Object3D(); o.userData.salle = { x: xo((H.x0 + H.x1) / 2), z: (H.z0 + H.z1) / 2 + (rv ? MZ : 0), a: Math.PI / 2, hw: (H.z1 - H.z0) / 2, hl: (H.x1 - H.x0) / 2, y: H.h, ouvert: !!S.porte }; dehors.add(o); }          // les caméras restent dans la salle (09c-plafonds.js)
    Arbres.flush(dehors, LV); CROWD_GRP = null;
    return { world: dehors };

    /* la chaussée, ses lignes, le damier, les protections */
    function piste() {
      const N = Math.round(Track.total / 1.5), ds = Track.total / N, A1 = C(d.asph[0]), A2 = C(d.asph[1]), BL = S.blocs.map(C), bh = 0.55, FIL = C(S.filet || 0x37e0ff), TO = S.tole && S.tole.map(C);          // tole : une passerelle est en plaques de métal
      BV.tk = new Map();
      const X = []; for (let i = 0; i <= N; i++) { Track.frame(i * ds, f); X.push([f.x, f.z, f.lx, f.lz, Track.elevAt(i * ds)]); }
      const pt = (i, lat, y) => { const q = X[i]; return [q[0] + q[2] * lat, q[4] + y, q[1] + q[3] * lat]; }, tk = (i, lat, y) => { const p = pt(i, lat, y); p.push(1 + clamp((lat + HW) / (2 * HW), 0, 1), i / N); return p; };
      const ruban = (a, b, y, col) => { for (let i = 0; i < N; i++) { const k = col(i); if (!k) continue; const m = pt(i, (a + b) / 2, 0); BV.quad(tk(i, a, y), tk(i, b, y), tk(i + 1, b, y), tk(i + 1, a, y), lit(k, xo(m[0]), m[2], 0, m[1]), UP); } };
      const wo = (i) => Barriers.outer((i + 0.5) * ds), wi = (i) => Barriers.inner((i + 0.5) * ds);
      for (let q = 0; q < 4; q++) ruban(-HW + q * HW / 2, -HW + (q + 1) * HW / 2, 0, (i) => (TO && X[i][4] > 0.8 ? TO[(i >> 1) & 1] : ((i / 8) | 0) & 1 ? A1 : A2));          // quatre bandes : la lumière des lampes varie aussi en travers
      const AP = A1.map((v) => v * 0.86); ruban(-HW - 1.3, -HW, 0, () => AP); ruban(HW, HW + 1.3, 0, () => AP);
      ruban(-HW + 0.12, -HW + 0.24, 0.012, () => WH); ruban(HW - 0.24, HW - 0.12, 0.012, () => WH);
      /* cordes des virages : peintes au sol, sans relief (une salle n'a pas de vibreurs) */
      for (const sd of [1, -1]) ruban(sd * (HW - 0.1), sd * (HW + 0.75), 0.014, (i) => (Track.kerbAt((i + 0.5) * ds, sd * HW, true) ? BL[(i >> 1) & 1] : null));
      { const n = 8, cw = 2 * HW / n; for (let c2 = 0; c2 < n; c2++) for (let r = 0; r < 2; r++) { const p = (s, l) => { Track.frame(s, f); return [f.x + f.lx * l, Track.elevAt(s) + 0.02, f.z + f.lz * l]; }, s0 = -0.8 + r * 0.8, l0 = -HW + c2 * cw; BV.quad(p(s0, l0), p(s0, l0 + cw), p(s0 + 0.8, l0 + cw), p(s0 + 0.8, l0), (c2 + r) & 1 ? C(0x101010) : WH, UP); } }
      /* protections : des blocs de plastique emboîtés, bas et continus, deux couleurs dans les virages, une seule le long des lignes droites */
      for (let i = 0; i < N; i++) {
        const s = (i + 0.5) * ds, turn = Track.curvAt(s) !== 0;
        for (const sd of [-1, 1]) {
          const l = sd < 0 ? wo(i) : wi(i), e = l + sd * 0.5, k = turn ? BL[(i >> 1) & 1] : BL[1], m = pt(i, l, 0), X0 = xo(m[0]), K1 = lit(k, X0, m[2], 1, m[1]), K2 = lit(k, X0, m[2], 1.15, m[1]), K3 = lit(k, X0, m[2], 0.7, m[1]), q = X[i];
          DV.quad(pt(i, l, -0.05), pt(i, l, bh), pt(i + 1, l, bh), pt(i + 1, l, -0.05), K1, [-sd * q[2], 0, -sd * q[3]]);
          DV.quad(pt(i, l, bh), pt(i, e, bh), pt(i + 1, e, bh), pt(i + 1, l, bh), K2, UP);
          if (LV >= 0) DV.quad(pt(i, e, -0.1), pt(i, e, bh), pt(i + 1, e, bh), pt(i + 1, e, -0.1), K3, [sd * q[2], 0, sd * q[3]]);
          if (LV >= 0) FV.quad(pt(i, l + sd * 0.16, bh + 0.012), pt(i, l + sd * 0.24, bh + 0.012), pt(i + 1, l + sd * 0.24, bh + 0.012), pt(i + 1, l + sd * 0.16, bh + 0.012), FIL, UP);
        }
      }
    }
    /* le sol de la salle, par carreaux ; un peu sous la piste, et absent dessous */
    function sol() {
      const st = d.sol ? (LV < 2 ? 3 : 2) : LV < 0 ? 6 : LV < 2 ? 3 : 2, F = C(S.sol), F2 = F.map((v) => v * 0.965), bas = d.sol ? 0.08 : 0.02, sec = S.porte ? (rv ? 1 - 10 / Track.total : 10 / Track.total) : 0;          // sec : une rangée de piste à l'abri, le sol de la salle est aussi sec qu'elle (TrackState)
      for (let x = H.x0, i = 0; x < H.x1; x += st, i++) for (let z = H.z0, j = 0; z < H.z1; z += st, j++) {
        const X1 = Math.min(H.x1, x + st), Z1 = Math.min(H.z1, z + st), y = (a, b) => H.sol(a, b) - bas, q = (a, b) => (sec ? [a, y(a, b), b, 1.5, sec] : [a, y(a, b), b]);
        B.quad(q(x, z), q(x, Z1), q(X1, Z1), q(X1, z), lit(((i >> 1) + (j >> 1)) & 1 ? F : F2, (x + X1) / 2, (z + Z1) / 2, 1, 0), UP);
      }
    }
    /* murs : bas foncé, bande de couleur, haut clair ; tournés vers l'intérieur (vus de dehors, ils ne cachent rien : caméra hélico) */
    function murs() {
      const st = 6, W = C(S.mur), W0 = W.map((v) => v * 0.6), BD = C(S.bande);
      const pan = (ax, az, bx, bz, n) => {
        const L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(L / st));
        for (let i = 0; i < k; i++) { const p = [ax + (bx - ax) * i / k, az + (bz - az) * i / k], q = [ax + (bx - ax) * (i + 1) / k, az + (bz - az) * (i + 1) / k], mx = (p[0] + q[0]) / 2 + n[0] * 3, mz = (p[1] + q[1]) / 2 + n[2] * 3, y0 = Math.min(H.sol(p[0], p[1]), H.sol(q[0], q[1])) - 0.2;
          let y = y0; for (const [h, col] of [[y0 + 1.6, W0], [y0 + 1.95, BD], [y0 + 2 + (H.h - y0) * 0.45, W], [H.h, W.map((v) => v * 0.78)]]) { D.quad([p[0], y, p[1]], [p[0], h, p[1]], [q[0], h, q[1]], [q[0], y, q[1]], lit(col, mx, mz, 0.92), n); y = h; } }
      };
      if (S.murs !== false) { pan(H.x0, H.z0, H.x1, H.z0, [0, 0, 1]); pan(H.x0, H.z1, H.x1, H.z1, [0, 0, -1]); pan(H.x0, H.z0, H.x0, H.z1, [1, 0, 0]); pan(H.x1, H.z0, H.x1, H.z1, [-1, 0, 0]); }
    }
    /* toit, fermes métalliques et lampes suspendues */
    function toit() {
      if (S.toit === false) return; const T = C(S.plafond), T2 = T.map((v) => v * 1.25), LP = C(S.lampe || 0xfff6e0), yl = H.h - (S.pend == null ? 1.1 : S.pend);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = H.x0 + i * px, z = H.z0 + j * pz, cx = x + px / 2, cz = z + pz / 2;
        D.quad([x, H.h, z], [x + px, H.h, z], [x + px, H.h, z + pz], [x, H.h, z + pz], T, DOWN);
        if (S.lampes === false) continue;
        put(BOX, cx, yl, cz, S.neon ? px * 0.5 : 1.5, 0.08, S.neon ? 0.2 : 1.5, 0, LP, LA); if (LV >= 1) { put(BOX, cx, yl + 0.14, cz, S.neon ? px * 0.5 + 0.1 : 1.7, 0.18, S.neon ? 0.3 : 1.7, 0, STEEL); if (yl < H.h - 0.5) for (const e of [-0.5, 0.5]) put(BOX, cx + e, (yl + H.h) / 2 + 0.1, cz, 0.03, H.h - yl - 0.2, 0.03, 0, DK); }
      }
      if (S.fermes !== false && LV >= 0) for (let i = 0; i <= nx; i++) { const x = H.x0 + i * px; for (const y of [H.h - 0.12, H.h - 0.85]) put(BOX, x, y, (H.z0 + H.z1) / 2, 0.16, 0.14, H.z1 - H.z0, 0, T2);
        if (LV >= 1) for (let z = H.z0, k = 0; z < H.z1 - 0.5; z += 2.4, k++) put3(BOX, x, H.h - 0.48, z + 1.2, 0.06, 0.06, 2.5, (k & 1 ? 1 : -1) * 0.29, 0, 0, T2); }
    }
    /* quelqu'un debout, tourné vers r : des membres ronds et une posture parmi cinq (bras ballants, croisés, levé, téléphone, mains sur la rambarde) ; de loin (Moyen et moins), trois blocs suffisent */
    function personne(x, y, z, r, k, h, B2) {
      const cl = CLOTH[(hash2(k, 3) * CLOTH.length) | 0], sk = SKIN[(hash2(k, 5) * SKIN.length) | 0], pa = JAMBES[(hash2(k, 7) * JAMBES.length) | 0], G2 = B2 || D; h = h || 1.58 + hash2(k, 9) * 0.24;
      if (LV < 2) { put(BOX, x, y + h * 0.25, z, 0.3, h * 0.5, 0.2, r, pa, B2); put(BOX, x, y + h * 0.63, z, 0.4, h * 0.3, 0.24, r, cl, B2); put(SPH, x, y + h * 0.88, z, 0.21, 0.26, 0.22, 0, sk, B2); return; }
      const cs = Math.cos(r), sn = Math.sin(r), q = h / 1.75, W = (p) => [x + (cs * p[0] + sn * p[2]) * q, y + p[1] * q, z + (cs * p[2] - sn * p[0]) * q], ha = CHEVEUX[(hash2(k, 11) * CHEVEUX.length) | 0], f = hash2(k, 13) < 0.5, pose = (hash2(k, 15) * 5) | 0;
      /* une suite d'anneaux [x, y, z, demi-largeur, demi-profondeur], à n côtés, en travers de l'axe d (0 : debout, 1 : vers l'avant) */
      const tube = (L, n, col, d) => { let P = null; for (const [a, b, c, u, v] of L) { const R = []; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * TAU, e = Math.cos(t) * u, g = Math.sin(t) * v; R.push(d ? [a + e, b + g, c] : [a + e, b, c + g]); } if (P) for (let i = 0; i < n; i++) { const j = (i + 1) % n, m = [(P[i][0] + R[i][0] + P[j][0] + R[j][0]) / 4, (P[i][1] + R[i][1] + P[j][1] + R[j][1]) / 4, (P[i][2] + R[i][2] + P[j][2] + R[j][2]) / 4], H3 = d ? [m[0] - a, m[1] - b, 0] : [m[0] - (a + P.a) / 2, 0.02, m[2] - (c + P.c) / 2]; G2.quad(W(P[i]), W(R[i]), W(R[j]), W(P[j]), col, [cs * H3[0] + sn * H3[2], H3[1], cs * H3[2] - sn * H3[0]]); } R.a = a; R.c = c; P = R; } };
      const so = hash2(k, 17) * 0.05, SH = C(0x2a2422); for (const e of [-1, 1]) { tube([[e * 0.09, 0.86, 0, 0.095, 0.1], [e * (0.1 + so), 0.48, 0.01, 0.065, 0.07], [e * (0.105 + so), 0.08, -0.01, 0.048, 0.052]], 6, pa); tube([[e * (0.105 + so), 0.1, 0, 0.05, 0.07], [e * (0.11 + so), 0, 0.045, 0.055, 0.14]], 6, SH); }
      tube(f ? [[0, 0.8, 0, 0.17, 0.12], [0, 0.98, 0, 0.135, 0.1], [0, 1.2, 0, 0.165, 0.12], [0, 1.4, 0, 0.17, 0.1], [0, 1.47, 0, 0.07, 0.06]] : [[0, 0.82, 0, 0.165, 0.115], [0, 1.02, 0, 0.165, 0.115], [0, 1.26, 0, 0.2, 0.125], [0, 1.41, 0, 0.195, 0.1], [0, 1.48, 0, 0.075, 0.065]], 8, cl);
      const bras = (e, co, ma) => { const ep = [e * 0.205, 1.38, 0]; for (const [a, b, c1, r0, r1] of [[ep, co, cl, 0.058, 0.046], [co, ma, hash2(k, 19) < 0.5 ? sk : cl, 0.044, 0.034]]) { const dz = Math.abs(b[2] - a[2]) > Math.abs(b[1] - a[1]) ? 1 : 0; tube([[a[0], a[1], a[2], r0, r0], [b[0], b[1], b[2], r1, r1]], 5, c1, dz); } put(SPH, W(ma)[0], W(ma)[1], W(ma)[2], 0.085 * q, 0.1 * q, 0.085 * q, r, sk, B2); };
      if (pose === 1) { bras(-1, [-0.25, 1.12, 0.06], [0.08, 1.16, 0.2]); bras(1, [0.25, 1.12, 0.06], [-0.08, 1.12, 0.22]); } else if (pose === 2) { bras(-1, [-0.27, 1.1, 0], [-0.25, 0.84, 0.05]); bras(1, [0.33, 1.6, 0.03], [0.27, 1.88, 0.06]); } else if (pose === 3) { bras(-1, [-0.26, 1.1, 0], [-0.24, 0.84, 0.06]); bras(1, [0.25, 1.17, 0.1], [0.08, 1.44, 0.28]); put(BOX, W([0.08, 1.5, 0.31])[0], W([0.08, 1.5, 0.31])[1], W([0.08, 1.5, 0.31])[2], 0.075, 0.14, 0.012, r, TY, B2); } else if (pose === 4) { bras(-1, [-0.27, 1.13, 0.05], [-0.2, 1.03, 0.3]); bras(1, [0.27, 1.13, 0.05], [0.2, 1.03, 0.3]); } else { bras(-1, [-0.26, 1.1, -0.01], [-0.25, 0.84, 0.04]); bras(1, [0.26, 1.1, -0.01], [0.25, 0.84, 0.04]); }
      tube([[0, 1.45, 0, 0.05, 0.05], [0, 1.55, 0.01, 0.048, 0.05]], 6, sk); { const t = W([0, 1.64, 0.015]); put(SPH2, t[0], t[1], t[2], 0.185 * q, 0.25 * q, 0.21 * q, r, sk, B2); const c1 = W([0, 1.675, -0.018]); put(SPH2, c1[0], c1[1], c1[2], 0.2 * q, 0.22 * q, 0.215 * q, r, ha, B2); if (f) { const c2 = W([0, 1.55, -0.075]); put(SPH2, c2[0], c2[1], c2[2], 0.17 * q, 0.26 * q, 0.1 * q, r, ha, B2); } else if (hash2(k, 21) < 0.3) { const c2 = W([0, 1.72, 0.1]); put(BOX, c2[0], c2[1], c2[2], 0.16 * q, 0.02, 0.12 * q, r, cl, B2); } }
    }
  }

  /* ---------- le salon : derrière la ligne de départ, à l'abri d'une vitre ; les karts en charge, les casques, le tableau des temps ---------- */
  function salon(c) {
    const { H, LV, put, put3, glow, lit, rnd, personne, parent } = c, y0 = H.sol(0, H.z1), f = Track.frame(0, {}), zv = H.z1 - 5.2, L = Math.min(44, H.x1 - H.x0 - 16), xa = clamp(f.x - L / 2, H.x0 + 6, H.x1 - 6 - L), xb = xa + L, yf = y0 + 0.5, top = Math.min(H.h - 0.6, yf + 3.2);
    const BOIS = C(0x9a7048), FD = C(0x3a4048), CHAUD = C(0xffdfae);
    put(BOX, (xa + xb) / 2, y0 + 0.25, (zv + H.z1) / 2, L, 0.5, H.z1 - zv, 0, BOIS); put(BOX, (xa + xb) / 2, top + 0.15, (zv + H.z1) / 2, L + 0.4, 0.3, H.z1 - zv + 0.3, 0, FD);
    for (const x of [xa, xb]) put(BOX, x, (y0 + top) / 2, (zv + H.z1) / 2, 0.2, top - y0, H.z1 - zv, 0, FD);
    for (let x = xa + 4; x < xb - 2; x += 5.5) glow(x, top - 0.06, zv + 2.4, 2.4, 0.05, 0.4, 0, CHAUD);
    for (let x = xa; x <= xb + 0.01; x += L / 10) put(BOX, x, (yf + top) / 2, zv, 0.09, top - yf, 0.09, 0, DK); put(BOX, (xa + xb) / 2, yf + 0.45, zv - 0.02, L, 0.08, 0.1, 0, DK);
    if (LV >= 1) { const g = new THREE.Mesh(new THREE.PlaneGeometry(L, top - yf), new THREE.MeshBasicMaterial({ color: 0xcfe4f2, transparent: true, opacity: 0.1, depthWrite: false })); g.position.set((xa + xb) / 2, (yf + top) / 2, zv); g.rotation.y = Math.PI; g.userData.noLift = g.userData.plain = true; parent.add(g); }
    /* le public derrière la vitre ; le comptoir au fond, les verres et la machine à tickets */
    const cx = xb - 7, n = [8, 14, 24, 34][clamp(LV, 0, 3)]; for (let k = 0; k < n; k++) { const x = xa + 1 + (k + 0.2 + 0.6 * rnd(k, 21)) * (L - 2) / n; if (Math.abs(x - cx) > 3.4) personne(x, yf, zv + 0.6 + rnd(k, 23) * 1.2, Math.PI, k + 40); }          // devant le comptoir, la place reste libre (15zzzl-comptoir.js)
    put(BOX, cx, yf + 0.55, H.z1 - 1.5, 8, 1.1, 0.7, 0, C(0x2f3b4c)); put(BOX, cx, yf + 1.13, H.z1 - 1.5, 8.2, 0.07, 0.85, 0, BOIS); { const GB = new GeoBuilder(); personne(cx - 1, yf, H.z1 - 0.7, Math.PI, 77, 0, GB); personne(cx + 2, yf, H.z1 - 0.7, Math.PI, 78, 0, GB); const m = new THREE.Mesh(GB.build(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.userData.noLift = m.userData.plain = true; parent.add(m); guichet = { x: cx, y: yf, z: H.z1 - 1.5, gens: m }; }
    if (LV >= 1) { for (let k = 0; k < 8; k++) { const x = cx - 3.7 + (k % 4) * 0.34 + (k > 3 ? 5.6 : 0), z = H.z1 - 1.45 + rnd(k, 31) * 0.16; put(CYL, x, yf + 1.225, z, 0.066, 0.12, 0.066, 0, WH); put(CYL, x, yf + 1.215, z, 0.07, 0.085, 0.07, 0, [C(0xf2b134), C(0xe0606c), C(0x9fd3ff)][k % 3]); } for (let y = 1.6; y < 2.7; y += 0.45) put(BOX, cx, yf + y, H.z1 - 0.25, 7, 0.05, 0.3, 0, BOIS);
      /* sur les étagères : les casques prêtés, aux couleurs de la salle, et des piles de combinaisons pliées */
      for (let j = 0; j < 3; j++) for (let k = 0; k < 16; k++) { if (rnd(k + 20 * j, 51) < 0.16) continue; const x = cx - 3.25 + k * 0.433, y = yf + 1.625 + j * 0.45, z = H.z1 - 0.24, a2 = C(c.S.blocs[(k + j) & 1]), pli = j === 2 || (k >> 2) % 3 === 2;
        if (pli) { for (let q = 0; q < 3; q++) put(BOX, x, y + 0.035 + q * 0.066, z, 0.3, 0.056, 0.22, 0, C(c.S.blocs[(k + q) & 1])); } else { put(SPH, x, y + 0.125, z, 0.24, 0.25, 0.27, 0, a2); put(BOX, x, y + 0.13, z - 0.113, 0.18, 0.07, 0.05, 0, TY); put(BOX, x, y + 0.03, z, 0.19, 0.06, 0.2, 0, TY); } } glow(cx, yf + 2.85, H.z1 - 0.2, 7, 0.06, 0.06, 0, CHAUD);
      /* le mur des records : une photo par gagnant */
      for (let k = 0; k < 8; k++) { const x = xa + 3 + k * 1.6; if (x > cx - 5) break; put(BOX, x, yf + 1.9, H.z1 - 0.06, 1.1, 0.8, 0.05, 0, C(0xd9b25a)); put(BOX, x, yf + 1.9, H.z1 - 0.1, 0.98, 0.68, 0.04, 0, CLOTH[k % CLOTH.length]); put(SPH, x, yf + 1.98, H.z1 - 0.13, 0.24, 0.28, 0.06, 0, SKIN[k % 4]); } }
    /* karts de location au bord, branchés pour la nuit ; casques et combinaisons au portant */
    const zk = zv - 1.7, KC = [0xd62839, 0x2f6fd6, 0xf2b134, 0xe8eef4, 0xe67e22].map(C);
    if (LV >= 0) for (let k = 0, x = xa + 2; k < 9 && x < xb - 12; k++, x += 2.3) { if (!H.libre(x, zk, 0.9)) continue; const y = y0, kc = KC[k % KC.length];
      put(BOX, x, y + 0.16, zk, 1.25, 0.16, 1.8, 0, DK); put(BOX, x, y + 0.27, zk - 0.72, 1.1, 0.16, 0.4, 0, kc); for (const e of [-1, 1]) { put(BOX, x + e * 0.52, y + 0.26, zk, 0.24, 0.17, 0.9, 0, kc); for (const a of [-0.55, 0.6]) put3(CYL, x + e * 0.55, y + 0.14, zk + a, 0.28, 0.17, 0.28, 0, 0, Math.PI / 2, TY); }
      put(BOX, x, y + 0.42, zk + 0.3, 0.42, 0.42, 0.1, 0, TY); put(BOX, x, y + 0.3, zk + 0.1, 0.42, 0.1, 0.45, 0, TY); put3(CYL, x, y + 0.5, zk - 0.25, 0.32, 0.03, 0.32, 0.9, 0, 0, TY);
      if (LV >= 1) { put(BOX, x + 0.9, y + 0.6, zk + 1.25, 0.24, 1.2, 0.2, 0, WH); glow(x + 0.9, y + 1.05, zk + 1.14, 0.12, 0.05, 0.02, 0, C(k % 3 ? 0x5cff9d : 0xffb13a)); } }
    { const x0 = xb - 9; if (H.libre(x0 + 3, zk, 2)) { put(BOX, x0 + 3, y0 + 1.75, zk + 0.8, 6, 0.06, 0.06, 0, STEEL); for (const e of [0, 6]) put(BOX, x0 + e, y0 + 0.88, zk + 0.8, 0.06, 1.76, 0.06, 0, STEEL);
      for (let k = 0; k < 12; k++) { put(BOX, x0 + 0.4 + k * 0.47, y0 + 1.2, zk + 0.8, 0.12, 1.0, 0.42, 0, KC[k % 3]); if (LV >= 1) put(SPH, x0 + 0.4 + k * 0.47, y0 + 1.95, zk + 0.8, 0.26, 0.27, 0.3, 0, KC[(k + 2) % 5]); } } }
    /* le grand écran : les temps, tour après tour */
    const [bw, bhh] = c.S.ecran || [7.6, 3.8], by = Math.min(H.h - 0.7 - bhh / 2, top + 0.5 + bhh / 2), bx = clamp(f.x + (c.S.ecran ? 0 : 13), xa + bw / 2, xb - bw / 2), cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    if (by - bhh / 2 < yf + 2) { board = null; return; }
    const tex = srgbTex(new THREE.CanvasTexture(cv)), m = new THREE.Mesh(new THREE.PlaneGeometry(bw, bhh), new THREE.MeshBasicMaterial({ map: tex, fog: false })); m.position.set(bx, by, zv - 0.45); m.rotation.y = Math.PI; m.userData.noLift = m.userData.plain = true; parent.add(m);
    put(BOX, bx, by, zv - 0.28, bw + 0.3, bhh + 0.3, 0.28, 0, DK); board = { cv, tex, def: TRACKS[Track.lieuId], t: -9, k: '' }; Miroir.suivi(cv, tex); ecran(null);
  }
  /* ce que montre le grand écran : place, nom, dernier tour, meilleur tour */
  function ecran(G) {
    if (!board || board.def !== TRACKS[Track.lieuId]) return; const g = board.cv.getContext('2d'), L = G ? G.cars.filter((c) => !c.absent).sort((a, b) => a.rank - b.rank).slice(0, 8) : [], tm = (t) => (t > 0 && isFinite(t) ? fmtTime(t) : '–');
    const rows = L.map((c) => [c.rank, c === G.player ? T('Toi') : c.tag || c.name, tm(c.lastLap), tm(c.bestLap)]), k = JSON.stringify(rows); if (k === board.k) return; board.k = k;
    g.fillStyle = '#0b0e14'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#ffd23f'; g.font = 'bold 26px Arial,sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(T(TRACKS[Track.lieuId].name).toUpperCase(), 14, 20); const RC = Soiree.record(Track.lieuId); g.font = '14px Arial,sans-serif'; g.fillStyle = '#9fb3c8'; g.fillText(T('Record de la salle : {t}, {n}', { t: fmtTime(RC.t), n: RC.name }), 14, 247); g.textAlign = 'right'; g.font = '15px Arial,sans-serif'; g.fillText(T('Dernier'), 388, 22); g.fillText(T('Meilleur'), 498, 22);
    let best = Infinity; for (const c of L) if (c.bestLap < best) best = c.bestLap;
    rows.forEach((r, i) => { const y = 48 + i * 24.5, me = G && L[i] === G.player; if (me) { g.fillStyle = '#26324a'; g.fillRect(6, y - 12, 500, 24); } g.fillStyle = me ? '#ffd23f' : '#e8eef4'; g.font = 'bold 20px Arial,sans-serif'; g.textAlign = 'left'; g.fillText(String(r[0]), 14, y); g.fillText(String(r[1]).slice(0, 15), 48, y); g.textAlign = 'right'; g.fillText(r[2], 388, y); g.fillStyle = L[i].bestLap === best ? '#c77dff' : g.fillStyle; g.fillText(r[3], 498, y); });
    Miroir.face(board.cv); board.tex.needsUpdate = true;
  }
  /* finale : une lueur de couleur sous chaque kart */
  function halos(parent) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.5, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 30); halo.count = 0; halo.frustumCulled = false; halo.userData.noLift = halo.userData.plain = true; parent.add(halo);
  }
  const HM = new THREE.Matrix4(), HC = new THREE.Color();
  function lueurs(G) {
    if (!halo) return; let n = 0; if (Soiree.finale()) for (const c of G.cars) { if (c.absent || c.gone || n >= 30) continue; const g = c.group; HM.makeRotationY(g.rotation.y).setPosition(g.position.x, g.position.y + 0.05, g.position.z); halo.setMatrixAt(n, HM); halo.setColorAt(n, HC.setHex(c.color).lerp(HW1, 0.15)); n++; }
    halo.count = n; if (n) { halo.instanceMatrix.needsUpdate = true; halo.instanceColor.needsUpdate = true; }
  }
  const HW1 = new THREE.Color(1, 1, 1);
  /* éclairage : celui de la salle, ou celui de la finale */
  let noir = false;
  function sky(id, clair) { noir = false; if (!on()) return id; const f = noir = !!(Soiree.finale() && !clair); Game._hemiC = null; for (const m of lampes) m.visible = !f; for (const m of rubans) m.visible = f || !!Track.def.salle.filet; const ci = Track.def.salle.ciel; return ci ? ci + (f ? 'N' : '') : f ? 'night' : Track.def.salle.verre && Weather.verre > 0.1 && id !== 'night' ? 'grey' : id; }          // sans ciel à elle (verrière, porte ouverte) : celui de la course
  /* salle ouverte (fiche porte) : de quel côté de la porte est-on ? prof : mètres depuis la porte vers le fond, négatif dehors ; null si la salle est fermée */
  const PF = {}; let pk = '', px = 0;
  function prof(x) { const d = Track.def; if (!d || !d.salle || !d.salle.porte) return null; if (d.rev) { const q = TRACKS[d.lieuId]; if (pk !== d.id) { pk = d.id; const P = [], a = Track.frame(0, PF).x; let b = -1e9; for (let s = 0; s < Track.total; s += 1) { Track.frame(s, PF); b = Math.max(b, PF.x); } px = b - q.salle.porte; } return x - px; } const k = Track.id + Track.total; if (k !== pk) { pk = k; px = 1e9; for (let s = 0; s < Track.total; s += 1) { Track.frame(s, PF); px = Math.min(px, PF.x); } px += d.salle.porte; } return px - x; }
  const abri = (s) => { const d = Track.def; if (!d || !d.salle) return 0; if (!d.salle.porte) return 1; Track.frame(s, PF); return prof(PF.x) > 0 ? 1 : 0; };          // 1 : la piste est sous un toit à cette abscisse
  const part = () => { if (!on() || !Track.def.salle.porte) return 0; let n = 0; for (let s = 0; s < Track.total; s += 2) n += abri(s) * 2; return Math.min(1, n / Track.total); };          // part du tour à l'abri de la pluie
  const ferme = () => on() && !Track.def.salle.ouvert;
  function update(G, dt) { if (!on()) return; lueurs(G); if (VIE[Track.lieuId]) VIE[Track.lieuId](G, dt); if (!board) return; board.t += dt; if (board.t < 1 && board.t >= 0) return; board.t = 0; ecran(G); }

  /* l'écho de la salle pour la voiture c (14-sound.js) : aller et retour jusqu'au toit ou au mur le plus proche ; null hors d'une salle */
  function echo(c) {
    const S = on() && Track.def.salle, R = S && Plafonds.salles[0]; if (!S || (S.porte && prof(c.x) < 0)) return null; const E = S.echo || [0.35, 0.5, 2600], m = R ? Math.min(R.y - c.y, Plafonds.libre(c.pj.s), R.hl - Math.abs((c.x - R.x) * Math.sin(R.a) + (c.z - R.z) * Math.cos(R.a)), R.hw - Math.abs((c.x - R.x) * Math.cos(R.a) - (c.z - R.z) * Math.sin(R.a))) : S.h;
    return { g: E[0], fb: E[1], lp: E[2], d: clamp(2 * (Math.max(1, m) + 0.6 * S.h) / 343, 0.02, 0.2) };
  }

  /* ---------- le bâtiment propre à une salle (murs et toit, à tous les niveaux), ce qui y bouge, son décor ---------- */
  const BATI = {}, VIE = {};
  const DECOR = {
    halle(c) {
      const { H, LV, put, put3, glow, lit, rnd } = c, MONT = C(0x2458b8), LISSE = C(0xe8711c), PAL = C(0xb98d5a), CART = [0xc79f6c, 0xb98f5c, 0xd2ae7e, 0x8fa6b8, 0xe3e5e6].map(C), FILM = C(0xdfe7ec);
      /* rayonnages le long des murs : trois niveaux, un bout de palette dans chaque case */
      const rack = (x, z, r, k0, n) => { const ux = Math.cos(r), uz = -Math.sin(r), nx = Math.sin(r), nz = Math.cos(r), W = 2.7, ht = Math.min(7, H.h - 2);
        for (let b = 0; b <= n; b++) for (const e of [-0.5, 0.5]) put(BOX, x + ux * b * W + nx * e, ht / 2, z + uz * b * W + nz * e, 0.1, ht, 0.1, r, MONT);
        for (let l = 0; l < 4; l++) { const y = l * 1.75 + 0.1; if (l) for (const e of [-0.5, 0.5]) put(BOX, x + ux * n * W / 2 + nx * e, y, z + uz * n * W / 2 + nz * e, n * W, 0.12, 0.06, r, LISSE);
          for (let b = 0; b < n; b++) for (const u of [0.72, 1.98]) { const q = k0 * 97 + b * 13 + l * 5 + u * 3; if (rnd(q, 31) < 0.18) continue; const px = x + ux * (b * W + u), pz = z + uz * (b * W + u), h = 0.7 + rnd(q, 33) * 0.7, col = CART[(rnd(q, 35) * CART.length) | 0]; if (LV >= 1) put(BOX, px, y + 0.13, pz, 1.1, 0.13, 1.0, r, PAL); put(BOX, px, y + 0.2 + h / 2, pz, 1.04, h, 0.94, r, lit(col, px, pz)); } } };
      for (let x = H.x0 + 3, k = 0; x < H.x1 - 12; x += 13.5, k++) rack(x, H.z0 + 0.9, 0, k, 4);
      for (let z = H.z1 - 16, k = 20; z > H.z0 + 14; z -= 13.5, k++) { rack(H.x0 + 0.9, z, Math.PI / 2, k, 4); rack(H.x1 - 0.9, z, Math.PI / 2, k + 20, 4); }
      /* îlots : palettes basses, on voit par-dessus ; un chariot élévateur */
      const pal = (x, z, r, k) => { put(BOX, x, 0.07, z, 1.2, 0.14, 1.0, r, PAL); const h = 0.35 + rnd(k, 41) * 0.65, col = CART[(rnd(k, 43) * CART.length) | 0]; put(BOX, x, 0.14 + h / 2, z, 1.12, h, 0.92, r, lit(col, x, z)); if (LV >= 1 && rnd(k, 45) < 0.4) put(BOX, x, 0.16 + h / 2, z, 1.15, h * 0.7, 0.95, r, lit(FILM, x, z)); };
      let n = 0; const st = LV >= 2 ? 1.7 : 2.6; for (let x = H.tx0; x < H.tx1; x += st) for (let z = H.tz0; z < H.tz1; z += st) { const k = Math.round(x * 31 + z * 17); if (rnd(k, 51) < 0.55 && H.libre(x, z, 1.0)) { pal(x, z, rnd(k, 53) < 0.85 ? 0 : 0.3, k); n++; } }
      const fork = (x, z, r) => { const JA = C(0xf2b134), ux = Math.sin(r), uz = Math.cos(r); put(BOX, x, 0.62, z, 1.1, 0.8, 2.0, r, JA); put(BOX, x - ux * 0.8, 1.05, z - uz * 0.8, 1.1, 0.5, 0.5, r, DK); for (const e of [-0.45, 0.45]) { put(BOX, x + ux * 1.1 + uz * e, 1.4, z + uz * 1.1 - ux * e, 0.1, 2.6, 0.14, r, DK); put(BOX, x + ux * 1.8 + uz * e * 0.6, 0.12, z + uz * 1.8 - ux * e * 0.6, 0.12, 0.06, 1.2, r, STEEL); put(BOX, x + uz * e - ux * 0.3, 1.6, z - ux * e - uz * 0.3, 0.06, 1.3, 0.06, r, DK); } put(BOX, x - ux * 0.2, 2.25, z - uz * 0.2, 1.1, 0.06, 1.3, r, DK); for (const a of [-0.65, 0.65]) for (const e of [-0.5, 0.5]) put3(CYL, x + ux * a + uz * e, 0.26, z + uz * a - ux * e, 0.52, 0.22, 0.52, 0, r, Math.PI / 2, TY); };
      fork(H.x1 - 5, H.z1 - 6, -2.4); fork(H.x0 + 4.5, H.z1 - 5, 2.6);
      /* quais : grandes portes numérotées, de part et d'autre du salon */
      for (const x of [H.x0 + 9, H.x1 - 9]) { put(BOX, x, 2.4, H.z1 - 0.12, 4.4, 4.8, 0.16, 0, C(0xe67e22)); for (let y = 0.6; y < 4.6; y += 0.6) put(BOX, x, y, H.z1 - 0.22, 4.3, 0.04, 0.05, 0, C(0xa85812)); glow(x, 5.2, H.z1 - 0.2, 1.2, 0.35, 0.1, 0, C(0x5cff9d)); }
      /* poteaux : là où aucune piste ne passe */
      for (let x = H.x0 + 20; x < H.x1 - 8; x += 20) for (let z = H.z0 + 16; z < H.z1 - 8; z += 16) for (const e of [0, 3, -3, 6]) if (H.libre(x + e, z, 0.4)) { put(BOX, x + e, H.h / 2, z, 0.4, H.h, 0.4, 0, lit(STEEL, x, z)); put(BOX, x + e, 0.75, z, 0.62, 1.5, 0.62, 0, C(0xf2b134)); break; }
    },
    cinema(c) {
      const { H, LV, put, put3, glow, lit, rnd, parent } = c, RO = C(0xa31f2b), RO2 = C(0x7d1620), OR = C(0xd9ac54), BOIS = C(0x6d4527);
      /* l'écran de cinéma est le tableau des temps (salon) ; rideaux de velours de part et d'autre, derrière la scène */
      const zE = H.z1 - 5.5, f = Track.frame(0, {}), xE = f.x, y1 = H.h - 0.3, yR = H.sol(xE, H.z1) + 3.9;
      const rideau = (xa, xb, y0, y1, z, dir) => { for (let x = xa, k = 0; x < xb; x += 0.7, k++) put(BOX, x + 0.35, (y0 + y1) / 2, z + (k & 1 ? 0.16 : 0) * dir, 0.7, y1 - y0, 0.34, 0, lit(k & 1 ? RO : RO2, x, z + dir * 3)); };
      const xg = Math.max(H.x0 + 1, xE - 24), xd = Math.min(H.x1 - 1, xE + 24); rideau(xg, xE - 11, yR, y1, zE, -1); rideau(xE + 11, xd, yR, y1, zE, -1); rideau(xE - 11, xE + 11, H.h - 1.3, y1, zE - 0.3, -1);
      put(BOX, (xg + xd) / 2, H.h - 0.35, zE - 0.4, xd - xg, 0.7, 0.4, 0, OR);
      /* au fond : le balcon et la cabine de projection, faisceau allumé */
      { const zb = H.z0 + 2.2, yb = H.sol(xE, H.z0) + 5; put(BOX, xE, yb, zb, 46, 0.35, 4.4, 0, BOIS); put(BOX, xE, yb + 0.65, zb + 2.2, 46, 1.1, 0.25, 0, lit(RO, xE, zb)); put(BOX, xE, yb + 1.24, zb + 2.2, 46, 0.1, 0.35, 0, OR); for (let k = 0; k < [10, 18, 30, 40][clamp(LV, 0, 3)]; k++) c.personne(xE - 21 + rnd(k, 61) * 42, yb + 0.15, zb + 1.2 - rnd(k, 63), 0, k + 300); put(BOX, xE, yb + 2.6, H.z0 + 0.3, 3, 1.5, 0.5, 0, DK); glow(xE, yb + 2.6, H.z0 + 0.58, 0.7, 0.5, 0.05, 0, WH); }
      const zs = H.tz1 - 10;
      /* fauteuils : des rangs qui montent avec la salle, tournés vers la scène */
      const seat = new GeoBuilder(), PM = new THREE.Matrix4(), sb = (x, y, z, a, b, d2, col) => seat.addGeo(BOX, PM.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(a, b, d2)), () => col, 0);
      sb(0, 0.42, 0, 0.5, 0.12, 0.46, RO); sb(0, 0.76, -0.24, 0.5, 0.62, 0.1, RO2); for (const e of [-0.28, 0.28]) sb(e, 0.36, -0.02, 0.05, 0.62, 0.42, BOIS);
      const L = [], dz = LV >= 2 ? 1.05 : 1.6, dx = LV >= 1 ? 0.62 : 1.24; for (let z = H.tz0 + 1; z < zs; z += dz) for (let x = H.tx0 + 1; x < H.tx1 - 1; x += dx) if (H.libre(x, z, 0.35)) L.push([x, z]);
      if (L.length) { const m = new THREE.InstancedMesh(seat.build(), new THREE.MeshLambertMaterial({ vertexColors: true }), L.length), T4 = new THREE.Matrix4(), K = new THREE.Color(); L.forEach(([x, z], i) => { m.setMatrixAt(i, T4.makeTranslation(x, H.sol(x, z) - 0.05, z)); const l = c.lum(x, z); m.setColorAt(i, K.setRGB(l, l, l)); }); m.computeBoundingSphere(); m.userData.noLift = m.userData.plain = true; parent.add(m); }
      /* murs : pilastres dorés et appliques ; bandeau de lumière au plafond */
      for (let z = H.z0 + 9; z < H.z1 - 8; z += 9) for (const [x, s] of [[H.x0 + 0.2, 1], [H.x1 - 0.2, -1]]) { const y = H.sol(x, z); put(BOX, x, (y + H.h) / 2, z, 0.4, H.h - y, 0.9, 0, lit(OR, x + s * 3, z, 0.75)); glow(x + s * 0.35, y + 3.4, z, 0.2, 0.7, 0.45, 0, C(0xffd9a0)); if (LV >= 1) put(BOX, x + s * 0.25, y + 2.95, z, 0.3, 0.12, 0.6, 0, OR); }
      for (const z of [H.z0 + 4, H.z1 - 7]) glow((H.x0 + H.x1) / 2, H.h - 0.25, z, H.x1 - H.x0 - 10, 0.1, 0.25, 0, C(0xff9a5c));
      /* projecteurs de scène braqués sur la ligne de départ */
      for (let k = -4; k <= 4; k++) { const x = f.x + k * 4; put3(CYL, x, H.h - 1.6, f.z - 5, 0.42, 0.7, 0.42, 0.5, 0, 0, DK); glow(x, H.h - 1.92, f.z - 4.84, 0.3, 0.05, 0.3, 0, [C(0xffe2b0), C(0xff8a6a), C(0x9fc8ff)][(k + 6) % 3]); } put(BOX, f.x, H.h - 1.2, f.z - 5, 40, 0.1, 0.1, 0, STEEL);
      /* devant de la scène : bois et ampoules, au bord de la plongée */
      for (let x = H.tx0 + 14; x < H.tx1 - 26; x += 1.1) { const z = H.tz1 - 8.2; if (H.libre(x, z, 0.4)) { put(BOX, x, H.sol(x, z) - 0.2, z, 1.1, 0.7, 0.3, 0, BOIS); glow(x, H.sol(x, z) + 0.2, z, 0.16, 0.12, 0.16, 0, C(0xffd28a)); } }
    }
  };
  return { on, ferme, prof, abri, part, world, update, DECOR, BATI, VIE, sky, eteint: () => noir, echo, get guichet() { return on() ? guichet : null; } };
})();

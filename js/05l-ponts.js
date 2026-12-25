'use strict';
/* =====================================================================
   PONTS (OVALIA 5) : un circuit en 8 dont une branche passe au-dessus de l'autre.
   Avant, le seul circuit qui se croisait (« eight ») le faisait à plat : les voitures des deux branches se traversaient
   au croisement, et l'éditeur refusait tout tracé qui se recoupe.
   Ici, la branche du dessus monte en douceur (03-track.js : Track.bridge, bridgeLift), passe sur un tablier au-dessus de
   l'autre et redescend. La physique suit (hauteur et pente de la route), les murs restent continus des deux côtés,
   et un parapet de béton remplace la barrière intérieure sur le pont et dans le passage dessous.
   Ce fichier : le circuit « Saut-de-Mouton », la largeur des parapets, le tablier, les culées et les murs de soutènement,
   et le relevage du décor posé le long des rampes.
   ===================================================================== */
TRACKS.pont = { id: 'pont', name: 'Saut-de-Mouton', width: 16, bankDeg: 0, bankRamp: 1, apron: 5, apronOuter: 5, wallGap: 6, infield: 24, lapEst: 72, speedGoal: 62, theme: 'hills', noLake: true,
  rails: { kind: 'armco', near: 6, run: 'gravel', depth: 20 },
  pal: { grass: [0x4a9a52, 0x43904c], hills: [0x4f8a5e, 0x457e55, 0x5a9468, 0x3f7550] },
  bridge: { h: 8, flat: 40, ramp: 125 },
  segs: [['S', 560], ['A', -45, 160, 0], ['A', -90, 65, 0], ['S', 860.94], ['A', 70, 90, 0], ['S', 160], ['A', 65, 75, 0], ['S', 120], ['A', -25, 90, 0], ['A', 50, 90, 0], ['A', -25, 90, 0], ['S', 110],
    ['A', 100, 95, 0], ['A', 35, 170, 0], ['S', 1003.398], ['A', -90, 60, 0], ['A', -45, 140, 0]] };
TRACK_ORDER.push('pont');
{
  const set = (d, f) => { if (DISC[d]) DISC[d].tracks = f(DISC[d].tracks.slice()); };
  const add = (...ids) => (ts) => ts.concat(ids.filter((t) => !ts.includes(t)));
  for (const d of ['gt', 'gp', 'proto', 'hyper', 'stock']) set(d, add('pont'));
}
CFG.career.venues.push({ id: 'mouton', name: 'Grand Prix du Saut-de-Mouton', track: 'pont', laps: 6, sky: 'day', weather: { rainP: 0.25, windMax: 5, temp: 19 }, grip: 1, wear: 1, mist: 1, pay: 1.1, pts: 1, note: 'Circuit en 8 · une branche passe sur un pont au-dessus de l\'autre' });

const Bridge = (() => {
  const B = { inner: null };
  /* parapet intérieur : sur le pont (là où la route est en l'air) et dans le passage dessous, la barrière intérieure se rapproche
     de la piste (béton au bord du bas-côté), en biais sur 30 m pour guider ceux qui roulent dans l'herbe */
  function plan() {
    const br = Track.bridge; B.inner = null; B.open = null; if (!br) return;
    const lowHalf = (Math.max(-Track.wallLat, Track.apronLat + 0.6) + 2) / Math.max(0.35, Math.sin(br.ang || 1.57)) + 16;
    B.inner = [
      { c: br.sUp, half: br.flat + br.ramp, up: true },          // toute la partie relevée
      { c: br.sLow, half: lowHalf, up: false }                   // le passage sous le tablier
    ];
    B.par = Track.apronLat + 0.3;
    B.open = openRange();
  }
  /* écart de la barrière intérieure imposé par le pont à l'abscisse s (null : rien d'imposé) */
  function innerLat(s) {
    if (!B.inner || B.def !== Track.def) return null;
    let lat = null;
    for (const r of B.inner) {
      const d = Math.abs(Track.wrapDelta(s, r.c)) - r.half; if (d > 30) continue;
      const v = d <= 0 ? B.par : lerp(B.par, Track.infLat, smooth01(d / 30)); lat = lat == null ? v : Math.min(lat, v);
    }
    return lat;
  }
  /* portion de la branche du dessus qui enjambe la route du dessous (entre les deux culées) */
  function openRange() {
    const br = Track.bridge, f = {}, q = { s: br.sLow, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 }; let a = null, b = null;
    const lowIn = Track.apronLat + 0.3 + 1.5, lowOut = Track.wallLat - 1.5;
    for (let d = -br.flat; d <= br.flat; d += 0.5) {
      const s = Track.wrap(br.sUp + d); Track.frame(s, f); let hit = false;
      for (const lat of [Track.wallLat - 0.3, 0, Track.apronLat + 0.6]) {
        q.s = br.sLow; Track.project(f.x + f.lx * lat, f.z + f.lz * lat, q, br.sLow);
        if (Math.abs(Track.wrapDelta(q.s, br.sLow)) < 90 && q.lat > lowOut && q.lat < lowIn) hit = true;
      }
      if (hit) { if (a == null) a = d; b = d; }
    }
    return a == null ? [-20, 20] : [a, b];
  }
  B.plan = plan; B.innerLat = innerLat;

  /* ---------- relevage du décor : tout ce qui est posé le long des rampes, hors de la zone du croisement (montée directement) ---------- */
  function liftDecor(parent) {
    const br = Track.bridge; if (!br) return;
    const Rm = br.flat + br.ramp + 40, pj = { s: br.sUp, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 }, T = new THREE.Matrix4();
    const lift = (x, z) => {
      const dx = x - br.x, dz = z - br.z; if (dx * dx + dz * dz > Rm * Rm || Track.bridgeZone(x, z)) return 0;
      Track.project(x, z, pj); const l = Track.bridgeLift(pj.s); if (l <= 0) return 0;
      const inn = Track.innerAt ? Track.innerAt(pj.s) : Track.infLat;
      return pj.lat > Track.wallLat - 1.6 && pj.lat < Math.max(inn, Track.apronLat) + 1.2 ? l : 0;          // la route, ses murs et ce qui est posé dessus ; le reste reste au sol
    };
    parent.traverse((o) => {
      if (!o.isMesh || !o.geometry || o.userData.noLift) return;
      if (o.isInstancedMesh) { let ch = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, T); const e = T.elements, l = lift(e[12], e[14]); if (l) { e[13] += l; o.setMatrixAt(i, T); ch = true; } } if (ch) { o.instanceMatrix.needsUpdate = true; if (o.boundingSphere) o.computeBoundingSphere(); } return; }
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius > 2500) return;
      const placed = o.position.lengthSq() > 1e-6 || o.rotation.x || o.rotation.y || o.rotation.z;
      if (placed) { o.position.y += lift(o.position.x, o.position.z); return; }
      const p = g.attributes.position; let ch = false;
      for (let i = 0; i < p.count; i++) { const l = lift(p.getX(i), p.getZ(i)); if (l) { p.setY(i, p.getY(i) + l); ch = true; } }
      if (ch) { p.needsUpdate = true; g.computeBoundingSphere(); if (g.boundingBox) g.computeBoundingBox(); }
    });
  }

  /* ---------- l'ouvrage : murs de soutènement des rampes, tablier, culées, parapets, ombre sur la route du dessous ---------- */
  function build(parent) {
    const br = Track.bridge; if (!br) return;
    const G = new GeoBuilder(), f = {}, step = 2, open = B.open || [-20, 20];
    const CON = rgb(0xb9bcc0), COND = rgb(0x9da1a6), CONL = rgb(0xd2d4d6), CAP = rgb(0xe4e5e6), UNDER = rgb(0x6b6f75), BEAM = rgb(0x4a5058), FAS = rgb(0x24406e), STRIPE = rgb(0xf2f4f7), SHADE = rgb(0x2a2e35);
    const P = (s, lat, y) => { Track.frame(s, f); return [f.x + f.lx * lat, y, f.z + f.lz * lat]; };
    const nrm = (s, dir) => { Track.frame(s, f); return [f.lx * dir, 0, f.lz * dir]; };
    const outL = Track.wallLat - 0.3, inB = B.par + 0.35, deckIn = Track.apronLat;
    const Y0 = (q) => Track.reliefAt(q) - 0.6, inOpen = (d) => d > open[0] && d < open[1], thick = 1.25;
    // parapet intérieur (béton), de son pied (sol, ou dessous du tablier) jusqu'à 1 m au-dessus de la route, sur une branche
    const parapet = (c, half, up) => {
      for (let d = -half - 30; d < half + 30; d += step) {
        const s0 = Track.wrap(c + d), s1 = Track.wrap(c + d + step), l0 = innerLat(s0), l1 = innerLat(s1);
        if (l0 == null || l1 == null || (l0 >= Track.infLat - 0.01 && l1 >= Track.infLat - 0.01)) continue;
        const h0 = Track.elevAt(s0), h1 = Track.elevAt(s1), op = up && inOpen(d + step / 2), b0 = op ? h0 - thick : Y0(s0), b1 = op ? h1 - thick : Y0(s1);
        if (up) G.quad(P(s0, deckIn, h0 + 0.02), P(s1, deckIn, h1 + 0.02), P(s1, l1, h1 + 0.02), P(s0, l0, h0 + 0.02), rgb(0x59606c), [0, 1, 0]);          // bout de tablier entre le bas-côté et le parapet
        G.quad(P(s0, l0, h0), P(s1, l1, h1), P(s1, l1, h1 + 1.0), P(s0, l0, h0 + 1.0), CONL, nrm(s0, -1));
        G.quad(P(s0, l0, h0 + 1.0), P(s1, l1, h1 + 1.0), P(s1, l1 + 0.35, h1 + 1.0), P(s0, l0 + 0.35, h0 + 1.0), CAP, [0, 1, 0]);
        G.quad(P(s0, l0 + 0.35, b0), P(s1, l1 + 0.35, b1), P(s1, l1 + 0.35, h1 + 1.0), P(s0, l0 + 0.35, h0 + 1.0), op ? FAS : ((d / 6) | 0) & 1 ? CON : COND, nrm(s0, 1));
        if (op) G.quad(P(s0, l0 + 0.36, h0 - 0.55), P(s1, l1 + 0.36, h1 - 0.55), P(s1, l1 + 0.36, h1 - 0.3), P(s0, l0 + 0.36, h0 - 0.3), STRIPE, nrm(s0, 1));
      }
    };
    parapet(br.sUp, B.inner[0].half, true); parapet(br.sLow, B.inner[1].half, false);
    // 1. branche du dessus, côté extérieur : mur de soutènement des rampes, bandeau du tablier ; dessous du tablier et poutres
    const span = br.flat + br.ramp;
    for (let d = -span; d < span; d += step) {
      const s0 = Track.wrap(br.sUp + d), s1 = Track.wrap(br.sUp + d + step), h0 = Track.elevAt(s0), h1 = Track.elevAt(s1);
      if (h0 < 0.05 && h1 < 0.05) continue;
      const op = inOpen(d + step / 2), b0 = op ? h0 - thick : Y0(s0), b1 = op ? h1 - thick : Y0(s1), panel = ((d / 6) | 0) & 1 ? CON : COND;
      G.quad(P(s0, outL, b0), P(s1, outL, b1), P(s1, outL, h1 + 1.31), P(s0, outL, h0 + 1.31), op ? FAS : panel, nrm(s0, -1));
      G.quad(P(s0, outL, h0 + 1.31), P(s1, outL, h1 + 1.31), P(s1, Track.wallLat, h1 + 1.31), P(s0, Track.wallLat, h0 + 1.31), CAP, [0, 1, 0]);          // 1 cm au-dessus du dessus du mur extérieur (04-world.js), qui passe au même endroit
      if (op) {
        G.quad(P(s0, outL - 0.01, h0 - 0.55), P(s1, outL - 0.01, h1 - 0.55), P(s1, outL - 0.01, h1 - 0.3), P(s0, outL - 0.01, h0 - 0.3), STRIPE, nrm(s0, -1));
        G.quad(P(s0, outL, b0), P(s1, outL, b1), P(s1, inB, b1), P(s0, inB, b0), UNDER, [0, -1, 0]);
        for (let k = 1; k <= 4; k++) { const l = outL + (inB - outL) * k / 5; for (const sd of [-1, 1]) G.quad(P(s0, l + sd * 0.25, b0), P(s1, l + sd * 0.25, b1), P(s1, l + sd * 0.25, b1 - 0.7), P(s0, l + sd * 0.25, b0 - 0.7), BEAM, nrm(s0, sd)); G.quad(P(s0, l - 0.25, b0 - 0.7), P(s1, l - 0.25, b1 - 0.7), P(s1, l + 0.25, b1 - 0.7), P(s0, l + 0.25, b0 - 0.7), BEAM, [0, -1, 0]); }
      }
    }
    // culées : murs en travers aux deux bouts du tablier, face à la route du dessous, avec leurs joints et le sommier
    for (const [d, dir] of [[open[0], 1], [open[1], -1]]) {
      const s = Track.wrap(br.sUp + d), h = Track.elevAt(s) - thick; Track.frame(s, f); const ax = Math.sin(f.th) * dir, az = Math.cos(f.th) * dir;
      const y0 = Math.min(Y0(s), Track.reliefAt(br.sLow) - 0.6); G.quad(P(s, outL, y0), P(s, inB, y0), P(s, inB, h), P(s, outL, h), CON, [ax, 0, az]);
      for (let k = 0; k < 6; k++) { const l = outL + (inB - outL) * (k + 0.5) / 6, p0 = P(s, l - 0.12, y0), p1 = P(s, l + 0.12, y0), p2 = P(s, l + 0.12, h), p3 = P(s, l - 0.12, h); for (const q of [p0, p1, p2, p3]) { q[0] += ax * 0.02; q[2] += az * 0.02; } G.quad(p0, p1, p2, p3, COND, [ax, 0, az]); }
      const e0 = P(s, outL, h - 0.02), e1 = P(s, inB, h - 0.02); G.quad(e0, e1, [e1[0] + ax * 0.8, h - 0.02, e1[2] + az * 0.8], [e0[0] + ax * 0.8, h - 0.02, e0[2] + az * 0.8], CAP, [0, -1, 0]);
    }
    // 2. ombre portée du tablier sur la route du dessous (emprise réelle du tablier, projetée sur la branche du dessous)
    const q = { s: br.sLow, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 }; let m0 = 1e9, m1 = -1e9;
    for (const d of [open[0], open[1]]) for (const lat of [outL, inB]) { const p = P(Track.wrap(br.sUp + d), lat, 0); q.s = br.sLow; Track.project(p[0], p[2], q, br.sLow); const w = Track.wrapDelta(q.s, br.sLow); m0 = Math.min(m0, w); m1 = Math.max(m1, w); }
    for (let d = Math.max(m0, -40); d < Math.min(m1, 40); d += step) { const s0 = Track.wrap(br.sLow + d), s1 = Track.wrap(br.sLow + Math.min(d + step, m1)); const y0 = Track.reliefAt(s0) + 0.03, y1 = Track.reliefAt(s1) + 0.03; G.quad(P(s0, Track.wallLat, y0), P(s1, Track.wallLat, y1), P(s1, B.par, y1), P(s0, B.par, y0), SHADE, [0, 1, 0]); }
    const mesh = new THREE.Mesh(G.build(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.userData.noLift = true; mesh.name = 'pont';
    parent.add(mesh);
  }
  B.build = build; B.liftDecor = liftDecor;
  return B;
})();

{
  // le plan des parapets suit chaque changement de circuit ; les sections relevées comptent comme « en pont » (pas d'herbe intérieure, béton dehors)
  const cf = Track.configure;
  Track.configure = function (d) {
    const O = cf.apply(this, arguments); Bridge.def = null;
    if (O.bridge) {
      Bridge.plan(); Bridge.def = O.def;
      const br = O.bridge, reach = br.flat + br.ramp * 0.86;          // au-delà, la route est à moins de 30 cm du sol
      Feat.brg.push([Track.wrap(br.sUp - reach), Track.wrap(br.sUp - reach) + 2 * reach]);
      const low = Bridge.inner[1].half + 30; Feat.brg.push([Track.wrap(br.sLow - low), Track.wrap(br.sLow - low) + 2 * low]);          // passage dessous : béton jusqu'au mur, pas d'herbe derrière le parapet (sinon relevée par erreur)
      O.stands = O.stands.filter(([a, b]) => { for (let s = a - 20; s <= b + 20; s += 8) if (trackBridge(s) || Math.abs(Track.wrapDelta(s, br.sLow)) < 60) return false; return true; });
    }
    return O;
  };
  const ia = Track.innerAt;
  Track.innerAt = function (s) { const v = ia.call(this, s), b = Track.bridge ? Bridge.innerLat(s) : null; return b == null ? v : Math.min(v, b); };
  const bw = buildWorld;
  buildWorld = function (parent) {
    const r = bw.apply(this, arguments);
    if (Track.bridge) { Bridge.liftDecor(parent); Bridge.build(parent); }
    return r;
  };
}

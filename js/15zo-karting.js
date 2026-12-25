'use strict';
/* =====================================================================
   15zo. KARTING COMPLET (plan 2027, lot 5)
   1. Le modèle du kart et de son pilote : js/05t-kart.js.
   2. Conduite : pas de différentiel (essieu rigide : le kart « pousse » tant que la roue arrière intérieure touche le sol,
      puis tourne mieux quand elle se lève), freins sur l'arrière seulement (un gros freinage en courbe fait partir l'arrière),
      poids du pilote (lest jusqu'au poids minimum de 175 kg, au-delà le kart est plus lourd). La roue intérieure se lève à l'image.
   3. Son : moteur 2 temps, dans 14c-moteurs.js avec les autres (audit 8, lot H).
   4. Kartodromes : tente de départ, tableau des temps, fanions, paddock (camionnettes, auvents, karts sur chariot), rambarde
      avec les parents ; et le décor propre à chacun (vignes, cabines de plage, grue, portique et podium, chalet).
   ===================================================================== */
/* ---------- branchements : silhouette, numéros ---------- */
{
  const bb = buildBody;
  buildBody = function (kind, bodyHex, accentHex, lv) {
    if (kind !== 'kart') return bb.apply(this, arguments);
    const prev = CUR_LV; CUR_LV = lv && lv.cust ? Object.assign({ _body: bodyHex, _acc: accentHex }, lv) : null;          // la livrée du joueur : casque, combinaison, gants (comme 15q-custom.js)
    try { return Kart.build(bodyHex, accentHex, lv); } finally { CUR_LV = prev; }
  };
}

/* ---------- conduite du kart ----------
   - pas de différentiel : tant que la roue arrière intérieure touche le sol, l'essieu rigide frotte (le kart perd de la
     vitesse dans les courbes moyennes et reste « planté ») ; au-delà d'environ 1,1 g elle se lève et le kart tourne librement ;
   - freins sur l'arrière seulement : freiner fort en courbe fait partir l'arrière (kBias, lu par stepCar) ;
   - poids du pilote : lest jusqu'au minimum de 175 kg (kart + pilote) ; au-delà, le kart accélère moins.
   Tout dépend de l'état de la voiture (vitesse, rotation, nom du pilote) : les courses restent reproductibles. */
const KartDyn = (() => {
  const MIN = 175, BASE = 105, REF = 177;          // poids minimum, kart sans pilote, référence (pilote de 72 kg)
  function driverKg(car) {
    if (car === Game.player) return Game.profile && Game.profile.kartKg ? clamp(Game.profile.kartKg, 45, 110) : 70;          // 70 kg : kart + pilote au poids minimum, comme la plupart des adversaires (avant 72 : 2 kg de trop, 1 % de reprises en moins)
    const nm = car.name || String(car.idx); if (car._kgName === nm) return car._kg;
    let h = 2166136261; for (let i = 0; i < nm.length; i++) { h ^= nm.charCodeAt(i); h = Math.imul(h, 16777619); }
    car._kgName = nm; car._kg = 58 + ((h >>> 0) % 23);          // 58 à 80 kg
    return car._kg;
  }
  const mass = (car) => Math.max(MIN, BASE + driverKg(car));
  /* appelé à chaque calcul des performances (stepCar le fait avant de tourner) */
  function perf(car, o) {
    const g = Math.abs(car.vf * car.w) / 9.81, lift = smooth01((g - 1.1) / 0.6);
    car.kLift = lift;
    car.kBal = -6 * (1 - lift) * smooth01(g / 0.6);          // stable tant que l'essieu frotte, libre quand la roue se lève
    car.kBias = 5;                                           // freins arrière seulement
    car.kScrub = 1 + 0.6 * (1 - lift);
    o.accel *= REF / mass(car);
    if (car.fun) KartFun.perf(car, o);          // mode Kart fun (15zzzi-kartfun.js)
  }
  /* pose : un kart n'a pas de suspension, il roule peu ; il pivote autour de la ligne de ses roues extérieures, et la roue
     arrière intérieure se lève dans les virages rapides (jusqu'à 6,5 cm). La roue avant intérieure reste au sol. */
  const RISE = (q, a) => (Math.abs(q.cx) + 0.68) * Math.sin(a);
  function pose(car) {
    const R = car.wRig, off = car.flip || car.roof || car.ovRoll != null || car._sunk || car._jk || car.landT > 0;
    if (car.fun) car.pivot.rotation.y = car.fyw;          // dérapage du mode Kart fun : le kart se met en travers
    if (off) {
      if (car._kPose) { car.pivot.position.x = 0; car.pivot.position.y = 0; car._kPose = false; if (R) for (let k = 0; k < R.W.length; k++) R.bones[k + 1].position.y = R.W[k].cy; }
      return;
    }
    const sIn = Math.sign(car.aLat || 0) || 1, pd = Math.max(0, 0.5 * car.dr * sIn), pl = 0.065 * (car.kLift || 0) / 1.3, a = pd + pl, xo = -sIn * 0.68, phi = sIn * a;
    car.pivot.rotation.z = phi; car.pivot.position.x = xo * (1 - Math.cos(phi)); car.pivot.position.y = -xo * Math.sin(phi); car._kPose = true;
    if (R) for (let k = 0; k < R.W.length; k++) {
      const q = R.W[k], inner = Math.sign(q.cx) === sIn;
      R.bones[k + 1].position.y = inner ? q.cy - RISE(q, q.front ? a : pd) : q.cy;
    }
  }
  return { perf, pose, mass, driverKg };
})();

{
  const cp = carPerf;
  /* les voitures sont réutilisées d'une course à l'autre : hors kart, on efface les réglages du kart (sinon une GT courue
     après un kart garderait des freins arrière seuls et le frottement de l'essieu) */
  carPerf = function (car, out) {
    const o = cp.apply(this, arguments);
    if (car.kind === 'kart') KartDyn.perf(car, o); else if (car.kBias != null) { car.kBal = car.kLift = 0; car.kScrub = 1; car.kBias = null; }
    return o;
  };
  const sc = syncCar;
  syncCar = function (car) { const r = sc.apply(this, arguments); if (car.kind === 'kart') KartDyn.pose(car); else if (car._kPose) { car.pivot.position.x = car.pivot.position.y = 0; car._kPose = false; } return r; };
}

/* ---------- kartodromes : le décor du karting ----------
   Sur les 7 kartodromes, du côté extérieur de la ligne droite de départ (entre le mur et les tribunes) :
   rambarde où les parents regardent, fanions, tableau des temps, tente de départ ; plus loin, là où il n'y a ni tribune ni
   piste, le paddock (camionnettes, auvents, karts sur chariot, caisses à outils, pneus). Puis le décor propre à chacun.
   Tout est fusionné dans la géométrie du décor (aucun appel de dessin en plus). Rien en Ultra bas ; plus de détails à
   chaque niveau. */
const KartDecor = (() => {
  let pad = null;          // milieu du paddock [x, z] (pour les captures de contrôle)
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 8), C6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), SPH = new THREE.SphereGeometry(0.5, 6, 4);
  const FLAG = new THREE.ConeGeometry(0.5, 1, 3).rotateX(Math.PI);          // fanion : triangle pointe en bas
  const Qa = new THREE.Quaternion(), Ya = new THREE.Vector3(0, 1, 0), Pa = new THREE.Vector3(), Sa = new THREE.Vector3(), Ea = new THREE.Euler();
  const C = (h) => rgb(h), WH = C(0xf2f4f7), DK = C(0x24282e), TY = C(0x1a1c20), STEEL = C(0xb9c0c8);
  const SKIN = [0xf1c9a5, 0xd9a47a, 0xa8714f, 0x6e4a33].map(C), CLOTH = [0x2f6fd6, 0xd62839, 0x2a3038, 0xf2b134, 0x1d3f72, 0xe8e8e8, 0x7d3c98, 0xe67e22, 0x5d6d7e].map(C);          // pas de vert : le shader des matières le prendrait pour de l'herbe
  const VAN = [0xf2f4f7, 0xc9ced6, 0x2f4f8a, 0xb02a30, 0x2a3038, 0xe8e2d0].map(C), AWN = [0xd62839, 0x2f6fd6, 0xf2b134, 0x7d3c98, 0x2a3038, 0xe67e22].map(C);
  /* positions de l'ensemble de départ, par piste (décalages en mètres le long de la piste), à l'écart des constructions existantes */
  const SPOT = { kart2: { rail: [-26, 44], pen: [-26, 60], tower: -20, tent: 20 }, kart3: { rail: [-26, 44], pen: [-26, 60], tower: -20, tent: 20 } };
  const DEF = { rail: [-45, 45], pen: [-60, 60], tower: -14, tent: 16 };
  /* emplacement du paddock : la plus longue suite de places libres (ni piste, ni tribune) à 19 m derrière le mur, la plus proche du départ */
  const fq = {}, atQ = (s, lat) => { Track.frame(s, fq); return [fq.x + fq.lx * lat, fq.z + fq.lz * lat]; }, clearQ = (x, z, m) => Math.abs(Track.project(x, z, {}).lat) > Track.HW + m;
  let planned = null;
  function plan(S) {
    if (planned && planned.def === Track.def && planned.lv === S.level) return planned.r;
    const LV = S.level == null ? 2 : S.level, E = Track.wallLat - 0.5, nVan = [3, 6, 9, 12][LV], step = 8, lat = E - 19, cand = [];
    for (let s = 0; s < Track.total; s += step) cand.push(!S.standTiers(s) && [[0, 0], [0, 5], [0, -5], [6, 0], [-6, 0]].every(([ds, dl]) => { const p = atQ(s + ds, lat + dl); return clearQ(p[0], p[1], 9); }));
    let best = null;
    for (let i = 0; i < cand.length; i++) { if (!cand[i] || cand[(i - 1 + cand.length) % cand.length]) continue; let n = 0; while (n < cand.length && cand[(i + n) % cand.length]) n++;
      const dist = Math.min(i, cand.length - i), sc = Math.min(n, nVan) * 100 - dist; if (!best || sc > best.sc) best = { i, n: Math.min(n, nVan), sc, lat, step }; }
    planned = { def: Track.def, lv: S.level, r: best }; return best;
  }
  /* zone réservée pendant la pose du reste du décor (les arbres ne poussent pas au milieu des auvents) */
  function reserve(S) {
    const P0 = plan(S); if (!P0) return null;
    const s0 = P0.i * P0.step - 8, s1 = (P0.i + P0.n - 1) * P0.step + 8, l0 = P0.lat - 6, l1 = P0.lat + 9;
    return (x, z) => { const q = Track.project(x, z, {}); if (q.lat < l0 || q.lat > l1) return false; const u = Track.wrapDelta(q.s, s0); return u >= 0 && u <= s1 - s0; };
  }
  function build(B, S) {
    const LV = S.level == null ? 2 : S.level, M = S.M, d = Track.def, sp = SPOT[d.id] || DEF, E = Track.wallLat - 0.5, f = {}, rnd = (i, k) => hash2(i, k);
    const put = (g, x, y, z, sx, sy, sz, rot, col) => { Qa.setFromAxisAngle(Ya, rot || 0); M.compose(Pa.set(x, y, z), Qa, Sa.set(sx, sy, sz)); B.addGeo(g, M, typeof col === 'function' ? col : () => col, 0); };
    const put3 = (g, x, y, z, sx, sy, sz, rx, ry, rz, col) => { Qa.setFromEuler(Ea.set(rx, ry, rz, 'YXZ')); M.compose(Pa.set(x, y, z), Qa, Sa.set(sx, sy, sz)); B.addGeo(g, M, typeof col === 'function' ? col : () => col, 0); };
    const at = (s, lat) => { Track.frame(s, f); return [f.x + f.lx * lat, f.z + f.lz * lat, Math.atan2(f.lx, f.lz)]; };          // [x, z, angle : z local = en travers de la piste]
    const fwd = (s) => { const a = at(s - 0.5, 0), b = at(s + 0.5, 0), r = a[2]; return Math.sign((b[0] - a[0]) * Math.cos(r) - (b[1] - a[1]) * Math.sin(r)) || 1; };          // +1 si (cos r, -sin r) va dans le sens de la course
    const clear = (x, z, m) => { const q = Track.project(x, z, {}); return Math.abs(q.lat) > Track.HW + (m || 8); };
    const beam = (a, b, y, w, h, col) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); put(BOX, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, w, h, L, Math.atan2(dx, dz), col); };
    const person = (x, z, r, k, h) => {          // un spectateur debout (h : taille), face à la piste
      const cl = CLOTH[(rnd(k, 3) * CLOTH.length) | 0], sk = SKIN[(rnd(k, 5) * SKIN.length) | 0], pa = CLOTH[(rnd(k, 7) * 3) | 0];
      put(BOX, x, h * 0.25, z, 0.32, h * 0.5, 0.2, r, pa);
      put(BOX, x, h * 0.62, z, 0.42, h * 0.3, 0.24, r, cl);
      put(SPH, x, h * 0.86, z, 0.22, 0.26, 0.22, 0, sk);
      if (LV >= 3 && rnd(k, 9) < 0.3) put(C6, x, h * 0.98, z, 0.26, 0.08, 0.26, 0, CLOTH[(rnd(k, 11) * CLOTH.length) | 0]);          // casquette
    };
    // --- rambarde des parents (et leurs enfants), le long de la ligne droite
    { const lat = E - 3, posts = []; for (let s = sp.rail[0]; s <= sp.rail[1]; s += 2.5) posts.push(at(s, lat));
      for (const p of posts) put(C6, p[0], 0.55, p[1], 0.06, 1.1, 0.06, 0, STEEL);
      for (let k = 0; k + 1 < posts.length; k++) { beam(posts[k], posts[k + 1], 1.08, 0.05, 0.05, STEEL); if (LV >= 1) beam(posts[k], posts[k + 1], 0.6, 0.04, 0.04, STEEL); }
      if (LV >= 1) { const fill = [0, 0.35, 0.55, 0.75][LV]; let k = 0;
        for (let s = sp.rail[0] + 0.6; s < sp.rail[1]; s += 0.9, k++) { if (rnd(k, 13) > fill) continue; const p = at(s, lat - 0.55 - rnd(k, 15) * 0.5); person(p[0], p[1], p[2], k + 100 * d.id.length, rnd(k, 17) < 0.2 ? 1.25 : 1.6 + rnd(k, 19) * 0.25); } } }
    // --- fanions : mâts derrière le mur, guirlandes entre leurs sommets
    if (LV >= 1) { const lat = E - 1.2, H = 4.2, tops = [];
      for (let s = sp.pen[0]; s <= sp.pen[1]; s += 15) { const p = at(s, lat); tops.push(p); put(C6, p[0], H / 2, p[1], 0.09, H, 0.09, 0, WH); }
      const COLS = [0xd62839, 0xf2b134, 0x2f6fd6, 0xf2f4f7, 0x1f8a4a].map(C);
      for (let k = 0; k + 1 < tops.length; k++) { const a = tops[k], b = tops[k + 1], n = LV >= 2 ? 18 : 10;
        for (let j = 0; j < n; j++) { const u = (j + 0.5) / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, y = H - 0.05 - 0.9 * 4 * u * (1 - u), r = Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2;
          put(FLAG, x, y - 0.22, z, 0.42, 0.44, 0.03, r, COLS[(k * n + j) % COLS.length]); }
        if (LV >= 2) for (let j = 0; j < 6; j++) { const u0 = j / 6, u1 = (j + 1) / 6, y0 = H - 0.05 - 0.9 * 4 * u0 * (1 - u0), y1 = H - 0.05 - 0.9 * 4 * u1 * (1 - u1);
          const p0 = [a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0], p1 = [a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
          put3(BOX, (p0[0] + p1[0]) / 2, (y0 + y1) / 2, (p0[1] + p1[1]) / 2, 0.015, 0.015, Math.hypot(L, y1 - y0), -Math.atan2(y1 - y0, L), Math.atan2(p1[0] - p0[0], p1[1] - p0[1]), 0, DK); } } }
    // --- tableau des temps : deux pieds, un panneau noir, des lignes de diodes (positions, numéros, écarts)
    { const big = d.id === 'kart6' ? 1.4 : 1, p = at(sp.tower, E - 7 * big), r = p[2], W = 3.2 * big, Hh = 3.8 * big, y0 = 3.2 * big, ox = Math.sin(r + Math.PI / 2), oz = Math.cos(r + Math.PI / 2), nx = Math.sin(r), nz = Math.cos(r);
      for (const e of [-1, 1]) put(BOX, p[0] + nx * e * W * 0.4, y0 / 2, p[1] + nz * e * W * 0.4, 0.22, y0, 0.22, r, C(0x6b7280));
      put(BOX, p[0], y0 + Hh / 2, p[1], W, Hh, 0.3, r + Math.PI / 2, DK);
      put(BOX, p[0], y0 + Hh + 0.3, p[1], W, 0.5, 0.32, r + Math.PI / 2, C(0xd62839));
      if (LV >= 1) { const rows = 8, rh = Hh / (rows + 1);
        const sg = -fwd(sp.tower);
        for (let k = 0; k < rows; k++) { const y = y0 + Hh - rh * (k + 1), fx = p[0] + ox * sg * 0.16, fz = p[1] + oz * sg * 0.16;
          put(BOX, fx + nx * W * 0.38, y, fz + nz * W * 0.38, 0.22 * big, rh * 0.55, 0.02, r + Math.PI / 2, C(0xffd23a));
          put(BOX, fx + nx * W * 0.06, y, fz + nz * W * 0.06, W * 0.44, rh * 0.5, 0.02, r + Math.PI / 2, k === 0 ? C(0xffd23a) : C(0xe8eef4));
          if (LV >= 2) put(BOX, fx - nx * W * 0.33, y, fz - nz * W * 0.33, W * 0.2, rh * 0.5, 0.02, r + Math.PI / 2, C(0x5cff9d)); } } }
    // --- tente de départ (direction de course) : toit blanc, bandeau de couleur, table, chaises
    const tent = (s, lat, col, w) => { const p = at(s, lat), r = p[2], ox = Math.sin(r + Math.PI / 2), oz = Math.cos(r + Math.PI / 2), nx = Math.sin(r), nz = Math.cos(r);
      put(BOX, p[0], 2.55, p[1], w, 0.12, w, r, WH); put3(BOX, p[0], 2.95, p[1], w * 0.72, 0.6, w * 0.72, 0, r + Math.PI / 4, 0, WH);
      if (LV >= 1) put(BOX, p[0] + nx * w / 2, 2.35, p[1] + nz * w / 2, w, 0.3, 0.04, r, col);
      for (const a of [-1, 1]) for (const b of [-1, 1]) put(C6, p[0] + ox * a * w * 0.47 + nx * b * w * 0.47, 1.25, p[1] + oz * a * w * 0.47 + nz * b * w * 0.47, 0.06, 2.5, 0.06, 0, STEEL);
      if (LV >= 1) { put(BOX, p[0] + nx * 0.8, 0.75, p[1] + nz * 0.8, w * 0.6, 0.06, 0.8, r, WH); put(BOX, p[0] + nx * 0.8, 0.37, p[1] + nz * 0.8, w * 0.56, 0.72, 0.7, r, C(0x9aa3ad)); }
      if (LV >= 2) for (let k = 0; k < 3; k++) person(p[0] - ox * (k - 1) * 1.1 - nx * 0.2, p[1] - oz * (k - 1) * 1.1 - nz * 0.2, r, 900 + k + s, 1.7); };
    tent(sp.tent, E - 8, C(0xd62839), 5);
    if (LV >= 2) tent(sp.tent + 7, E - 8, C(0x2f6fd6), 4);
    // --- paddock : là où il n'y a ni piste ni tribune, une rangée de camionnettes avec auvent, kart sur chariot, outils
    { const P0 = plan(S), best = P0, nVan = P0 ? P0.n : 0, step = 8, lat = E - 19;
      pad = null; if (best) { const m = at((best.i + nVan / 2) * step, lat); pad = [m[0], m[1], m[2]]; }
      let last = null;          // en courbe, les emplacements se resserrent : deux camionnettes se rentraient dedans
      if (best) for (let k = 0; k < nVan; k++) {
        const s = (best.i + k) * step, p = at(s, lat); if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 7.2) continue; last = p;
        const r = p[2], ox = Math.sin(r + Math.PI / 2), oz = Math.cos(r + Math.PI / 2), nx = Math.sin(r), nz = Math.cos(r), vc = VAN[(rnd(k, 21 + d.id.length) * VAN.length) | 0];
        // camionnette (long côté le long de la piste, porte latérale côté piste)
        put(BOX, p[0], 1.35, p[1], 5.2, 2.1, 2.0, r, vc); put(BOX, p[0] + ox * 3.1, 0.95, p[1] + oz * 3.1, 1.2, 1.3, 1.96, r, vc);
        if (LV >= 1) { put(BOX, p[0] + ox * 3.55, 1.25, p[1] + oz * 3.55, 0.1, 0.5, 1.7, r, C(0x2b3440));
          for (const a of [-1.8, 2.9]) for (const b of [-0.95, 0.95]) put3(CYL, p[0] + ox * a + nx * b, 0.34, p[1] + oz * a + nz * b, 0.68, 0.22, 0.68, 0, r + Math.PI / 2, Math.PI / 2, TY); }
        // auvent vers la piste
        const ac = AWN[(rnd(k, 23) * AWN.length) | 0], ax = p[0] + nx * 2.6, az = p[1] + nz * 2.6;
        put3(BOX, ax, 2.3, az, 4.6, 0.06, 3.2, 0.08, r, 0, (cx, cy, cz, Nx, Ny) => (Ny > 0.5 ? ac : WH));
        if (LV >= 1) for (const a of [-1, 1]) put(C6, ax + ox * a * 2.2 + nx * 1.5, 1.1, az + oz * a * 2.2 + nz * 1.5, 0.05, 2.2, 0.05, 0, STEEL);
        // kart sur son chariot, caisse à outils, pneus
        if (LV >= 1) { const kx = ax - ox * 0.6, kz = az - oz * 0.6, kc = AWN[(rnd(k, 25) * AWN.length) | 0];
          put(BOX, kx, 0.35, kz, 0.5, 0.7, 0.5, r, C(0x6b7280));
          put(BOX, kx, 0.82, kz, 1.75, 0.12, 0.95, r + Math.PI / 2, kc); put(BOX, kx - ox * 0.15, 0.98, kz - oz * 0.15, 0.4, 0.3, 0.4, r, TY);
          for (const a of [-0.6, 0.6]) for (const b of [-0.6, 0.6]) put3(CYL, kx + ox * a + nx * b, 0.78, kz + oz * a + nz * b, 0.27, 0.16, 0.27, 0, r, Math.PI / 2, TY);
          put(BOX, ax + ox * 1.6, 0.45, az + oz * 1.6, 0.6, 0.9, 0.45, r, C(0xc0392b));
          if (LV >= 2) for (let h = 0; h < 3; h++) put(CYL, ax + ox * 1.6 - nx * 1.0, 0.14 + h * 0.27, az + oz * 1.6 - nz * 1.0, 0.56, 0.26, 0.56, 0, TY);
          if (LV >= 2 && rnd(k, 27) < 0.6) person(ax + nx * 0.9 + ox * 0.9, az + nz * 0.9 + oz * 0.9, r + Math.PI, 500 + k, 1.7); }
      } }
    special(d.id, { put, put3, at, clear, rnd, LV, E, BOX, CYL, C6, SPH, person });
  }
  /* le décor propre à chaque kartodrome */
  function special(id, c) {
    const { put, put3, at, clear, rnd, LV, E, BOX, CYL, C6 } = c;
    if (id === 'kart3') {          // Vignes : parcelles de rangs de vigne autour du circuit, tonneaux près de la tente
      const GV = [0x4f7d32, 0x5f8a3a, 0x56823a, 0x6a8f3e].map(C), STK = C(0x7a5c3c), EARTH = C(0x8a6a48), n = [3, 6, 10, 14][LV], o = {}; Track.frame(0, o);
      let made = 0;
      for (let k = 0; k < 600 && made < n; k++) {
        const a = rnd(k, 37) * Math.PI, ux = Math.sin(a), uz = Math.cos(a), vx = Math.cos(a), vz = -Math.sin(a);          // u : le long des rangs, v : en travers
        const gx = o.x + (rnd(k, 31) - 0.5) * 460, gz = o.z + (rnd(k, 33) - 0.5) * 460, L = 18 + rnd(k, 35) * 14, R = 7 + ((rnd(k, 39) * 6) | 0), Wd = (R - 1) * 2.4;
        const corners = [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, 0]].every(([i, j]) => clear(gx + ux * L / 2 * i + vx * Wd / 2 * j, gz + uz * L / 2 * i + vz * Wd / 2 * j, 12));
        if (!corners) continue;
        put(BOX, gx, 0.03, gz, Wd + 2.4, 0.06, L + 2, a, EARTH);          // terre entre les rangs
        for (let rr = 0; rr < R; rr++) { const t = (rr - (R - 1) / 2) * 2.4, x = gx + vx * t, z = gz + vz * t;
          put(BOX, x, 0.75, z, 0.75, 1.1, L, a, GV[(rr + made) % GV.length]);
          if (LV >= 2) for (const q of [-L / 2 - 0.3, L / 2 + 0.3]) put(BOX, x + ux * q, 0.7, z + uz * q, 0.08, 1.4, 0.08, a, STK); }          // piquets en bout de rang
        made++; }
      if (LV >= 1) { const BAR = C(0x8a5a32), HOOP = C(0x3a3f46); for (let k = 0; k < 5; k++) { const p = at(16 - 4 + k * 1.1, E - 13.5); put(CYL, p[0], 0.5, p[1], 0.9, 1.0, 0.9, 0, BAR); if (LV >= 2) for (const y of [0.18, 0.82]) put(CYL, p[0], y, p[1], 0.93, 0.06, 0.93, 0, HOOP); } }
    } else if (id === 'kart4') {          // plage : cabines de bain rayées le long du sable, parasols
      const f = Track.frame(0, {}), dist = shoreDist(f, 70), f1 = Track.frame(1, {}), tx = f1.x - f.x, tz = f1.z - f.z, tl = Math.hypot(tx, tz) || 1, ux = tx / tl, uz = tz / tl, r = Math.atan2(-f.lx, -f.lz);
      const ST = [0x2f6fd6, 0xd62839, 0x1f8a4a, 0xf2b134, 0x17a589].map(C), n = [8, 14, 20, 26][LV];
      for (let k = 0; k < n; k++) { const u = (k - n / 2) * 4.4, x = f.x + ux * u - f.lx * (dist + 6), z = f.z + uz * u - f.lz * (dist + 6), sc = ST[k % ST.length];
        const stripe = (cx, cy, cz) => ((Math.floor(((cx - x) * ux + (cz - z) * uz) * 2.6 + 10) & 1) ? sc : WH);
        put(new THREE.BoxGeometry(1, 1, 1, 6, 1, 1), x, 0.95, z, 2.2, 2.4, 2.2, Math.atan2(ux, uz) + Math.PI / 2, stripe);
        put(PYR, x, 2.55, z, 2.5, 0.8, 2.5, Math.atan2(ux, uz), sc);
        if (LV >= 1) put(BOX, x - f.lx * 1.12, 0.95, z - f.lz * 1.12, 0.9, 1.9, 0.05, Math.atan2(ux, uz) + Math.PI / 2, C(0x6d4c33));
        if (LV >= 2 && k % 3 === 1) { const px = x - f.lx * 6, pz = z - f.lz * 6; put(C6, px, 1.1, pz, 0.05, 2.2, 0.05, 0, WH); put(CONE_U, px, 2.3, pz, 2.2, 0.5, 2.2, 0, ST[(k + 2) % ST.length]); } }
    } else if (id === 'kart5') {          // Docks : bureau de course dans deux conteneurs empilés, avec balcon
      const p = at(-30, E - 12), r = p[2], nx = Math.sin(p[2]), nz = Math.cos(p[2]);
      if (clear(p[0], p[1], 9)) { put(BOX, p[0], 1.3, p[1], 6.1, 2.6, 2.44, r, C(0x2471a3)); put(BOX, p[0], 3.9, p[1], 6.1, 2.6, 2.44, r, C(0xe67e22));
        if (LV >= 1) { put(BOX, p[0] + nx * 1.23, 3.95, p[1] + nz * 1.23, 4.6, 1.0, 0.04, r, C(0x9fd3ff)); put(BOX, p[0] + nx * 1.9, 2.62, p[1] + nz * 1.9, 6.1, 0.1, 1.3, r, C(0x6b7280)); put(BOX, p[0] + nx * 2.5, 3.1, p[1] + nz * 2.5, 6.1, 0.9, 0.05, r, C(0xf2b134)); } }
    } else if (id === 'kart6') {          // Valmont : portique de départ au-dessus de la piste, feux, podium
      const p0 = at(-3, 0), r = p0[2], ox = Math.sin(r), oz = Math.cos(r), hw = Track.HW + 2.5;
      for (const e of [-1, 1]) put(BOX, p0[0] + ox * e * hw, 3.2, p0[1] + oz * e * hw, 0.5, 6.4, 0.5, r, C(0x2a3038));
      put(BOX, p0[0], 6.1, p0[1], 0.6, 1.1, hw * 2 + 0.5, r, C(0x2a3038));
      if (LV >= 1) { put(BOX, p0[0] + Math.sin(r + Math.PI / 2) * 0.32, 6.1, p0[1] + Math.cos(r + Math.PI / 2) * 0.32, 0.04, 0.8, hw * 1.4, r, C(0x2f6fd6));
        for (let k = -2; k <= 2; k++) put3(CYL, p0[0] - Math.sin(r + Math.PI / 2) * 0.33 + ox * k * 0.7, 5.6, p0[1] - Math.cos(r + Math.PI / 2) * 0.33 + oz * k * 0.7, 0.4, 0.06, 0.4, Math.PI / 2, r + Math.PI / 2, 0, C(0x5a0d12)); }
      const pp = at(30, E - 9), pr = pp[2], qx = Math.sin(pr + Math.PI / 2), qz = Math.cos(pr + Math.PI / 2);
      if (clear(pp[0], pp[1], 8)) for (const [k, h, col] of [[0, 0.9, 0xf2b134], [-1, 0.65, 0xc9ced6], [1, 0.45, 0xb5733a]]) { put(BOX, pp[0] + qx * k * 1.3, h / 2, pp[1] + qz * k * 1.3, 1.25, h, 1.1, pr, WH); if (LV >= 1) put(BOX, pp[0] + qx * k * 1.3 + Math.sin(pr) * 0.56, h * 0.55, pp[1] + qz * k * 1.3 + Math.cos(pr) * 0.56, 0.5, h * 0.5, 0.02, pr, C(col)); }
    } else if (id === 'kart7') {          // Lac Blanc : chalet de bois au toit enneigé, cheminée, fenêtres éclairées
      const p = at(-32, E - 13), r = p[2], nx = Math.sin(p[2]), nz = Math.cos(p[2]), ox = Math.cos(r), oz = -Math.sin(r);
      if (clear(p[0], p[1], 10)) { put(BOX, p[0], 1.6, p[1], 9, 3.2, 6, r, C(0x7a5236)); put(PYR, p[0], 4.4, p[1], 10.4, 2.6, 7.4, r, WH);
        if (LV >= 1) { put(BOX, p[0] + ox * 2.6, 4.6, p[1] + oz * 2.6, 0.6, 2.2, 0.6, r, C(0x6b6f76)); for (const a of [-2.6, 0, 2.6]) put(BOX, p[0] + nx * 3.02 + ox * a, 1.8, p[1] + nz * 3.02 + oz * a, 1.3, 1.1, 0.05, r, C(0xffd98a)); }
        if (LV >= 2) put(BOX, p[0] + nx * 3.6, 0.12, p[1] + nz * 3.6, 9, 0.24, 1.4, r, C(0x8a6a48)); }
    }
  }
  const CONE_U = new THREE.ConeGeometry(0.5, 1, 8);          // parasol
  const PYR = new THREE.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4);
  return { build, reserve, get paddock() { return pad; } };
})();

{
  const bt = buildTheme;
  buildTheme = function (B, S, parent) {
    const kart = !!(Track.def && Track.def.lapCat === 'kart' && S.level >= 0), z0 = GeoBuilder.zone;
    if (kart) { const ex = KartDecor.reserve(S); if (ex) GeoBuilder.zone = (x, z) => ex(x, z) || (!!z0 && z0(x, z)); }
    let r; try { r = bt.apply(this, arguments); } finally { GeoBuilder.zone = z0; }
    if (kart) { try { KartDecor.build(B, S); } catch (e) { console.warn(e); } }
    return r;
  };
}

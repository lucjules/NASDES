'use strict';
/* =====================================================================
   5g. GRAND PRIX ET ENDURANCE (OVALIA 3 · lot 2) : disciplines, silhouettes (monoplace de Grand Prix, prototype d'endurance), manches.
   start : 'standing' (départ arrêté aux feux) ou 'rolling' (départ lancé derrière la voiture de sécurité, par défaut).
   multi : course multi-classes (une part du plateau court dans une autre discipline, plus lente).
   ===================================================================== */
DISCIPLINES.push(
  { id: 'gp', name: 'Grand Prix', desc: 'Monoplaces de Grand Prix : départ arrêté, aileron mobile, deux gommes obligatoires.', tracks: ['road', 'roads', 'roadl', 'vallon', 'city', 'corniche', 'rovalin'], body: 'f1', start: 'standing', drs: true, twoComp: true,
    k: { vMax: 1.3, accel: 1.45, grip: 1.6, brake: 1.7, mass: -550, draft: 0.55, wear: 1.2 } },
  { id: 'proto', name: 'Endurance', desc: 'Prototypes et GT sur la même piste : relais, nuit, trafic à gérer.', tracks: ['road', 'roadl', 'vallon', 'corniche', 'roval', 'rovalin', 'roads'], body: 'proto', start: 'rolling', relay: true, multi: { disc: 'gt', share: 0.45 },
    k: { vMax: 1.2, accel: 1.3, grip: 1.45, brake: 1.55, mass: -300, draft: 0.6, wear: 0.9 } }
);
for (const D of DISCIPLINES) DISC[D.id] = D;
DISC.gt.start = 'standing';          // GT : départ arrêté des courses sprint (série européenne « Sprint », championnat allemand)
DISC.hyper.start = 'rolling'; DISC.hyper.relay = true;          // refonte R14 : comme au championnat du monde d'endurance, départ lancé et relais de pilotes (avant : départ arrêté, sans relais)

CFG.career.venues.push(
  { id: 'fgp', name: 'Grand Prix de la Ville Lumière', track: 'city', laps: 11, sky: 'night', weather: { rainP: 0.2, windMax: 3, temp: 22 }, grip: 1, wear: 1.1, mist: 1.05, pay: 1.4, pts: 1.5, note: 'Finale de nuit en ville · points ×1,5', tone: 'night' },
  { id: 'fendu', name: 'Grande Finale d\'Endurance', track: 'roadl', laps: 16, sky: 'golden', weather: { rainP: 0.35, windMax: 5, temp: 21 }, grip: 1, wear: 1.1, mist: 1.1, pay: 1.5, pts: 1.5, note: 'Du soleil couchant à la nuit · points ×1,5 · relais' }
);

/* ---------- silhouettes ---------- */
function gpBody(kind, bodyHex, accentHex, lv) {
  lv = lv || {}; if (kind !== 'proto') return Monoplace.build(kind, bodyHex, accentHex, lv);          // Grand Prix, Formule régionale : 05u-monoplaces.js
  const body = rgb(bodyHex), acc = rgb(accentHex), dark = [0.07, 0.08, 0.1], glass = [0.13, 0.19, 0.27], tire = [0.05, 0.05, 0.06], flank = [0.1, 0.1, 0.12];
  const hub = lv.rim === -1 ? acc : lv.rim != null ? rgb(lv.rim) : [0.62, 0.65, 0.7], B = new GeoBuilder(), M = new THREE.Matrix4(), S = new THREE.Matrix4();
  const box = (w, h, l, x, y, z, col, mask, part) => B.addGeo(mask ? lodBox(w, h, l, 'shell', 0.1) : new THREE.BoxGeometry(w, h, l), M.makeTranslation(x, y, z), typeof col === 'function' ? col : () => col, mask ? 1 : 0, part);
  const wheel = (x, z, r, w, fl) => {          // fl (lot 9) : jante presque à fleur du pneu (2 cm au lieu de 8), pour les monoplaces à leur largeur réelle
    S.makeScale(w / 0.34, r / 0.33, r / 0.33).premultiply(M.makeTranslation(x, r, z)); B.addGeo(wheelG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? flank : tire), 0);
    const rx = x + Math.sign(x) * (w / 2 - 0.17); S.makeScale(1, r / 0.33, r / 0.33).premultiply(M.makeTranslation(rx, r, z)); B.addGeo(rimG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 && CarLOD.lv < 3 ? hub : dark), 0);
    rimSpokes(B, M, rx + Math.sign(x) * 0.185, r, z, r * 0.6, hub); WHEEL_LOG.push({ x: rx + Math.sign(x) * 0.16, y: r, z, r: r * 0.52, xi: x - Math.sign(x) * w / 2 }); CarFinish.tyreBand(B, x + Math.sign(x) * w / 2, r, z);
  };
  {                                                        // prototype d'endurance : très bas, ailes au-dessus des roues, bulle de cockpit, aileron sur dérive
    // lot 11 (plan 2027) : à la fiche (4,75 × 1,90 m, empattement 3,00 m) ; avant, 2 m de caisse et des roues qui dépassaient
    let g = lodBox(1.86, 0.42, 4.72, 'body', 0.24);
    deform(g, (p) => { if (p.z > 1.2) { const t = Math.min((p.z - 1.2) / 1.2, 1); p.y -= yDrop(p.y, 0.21, 0.16, 0) * t; } if (Math.abs(p.x) < 0.55 && p.y > 0 && Math.abs(p.z) < 1.4) p.y -= 0.06; });
    B.addGeo(g, M.makeTranslation(0, 0.36, 0), bodyColorFn(lv.pat || 'stripe', body, acc, dark, 0.26, 0.42));
    for (const sx of [-1, 1]) for (const sz of [1.5, -1.5]) { g = lodBox(0.6, 0.26, 1.2, 'shell', 0.12); B.addGeo(g, M.makeTranslation(sx * 0.62, 0.62, sz), (cx, cy, cz, nx, ny) => (ny > 0.5 ? body : ny < -0.5 ? dark : acc), 1); }
    g = lodBox(1.05, 0.44, 1.9, 'cab', 0.18); deform(g, (p) => { if (p.y > 0) { p.x *= 0.76; if (p.z > 0) p.z -= 0.55 * (p.z / 0.95); else p.z += 0.4 * (-p.z / 0.95); } });
    B.addGeo(g, M.makeTranslation(0, 0.74, -0.15), (cx, cy, cz, nx, ny) => (ny > 0.65 ? body : ny < -0.5 ? dark : glass));
    box(0.05, 0.42, 1.5, 0, 0.82, -1.55, body, 0, 1);
    if (CarLOD.lv < 1) box(1.8, 0.05, 0.45, 0, 1.06, -2.1, acc, 0, 1); else { CarFinish.wing(B, 1.8, 0.42, 0.05, 0, 1.05, -2.12, 0.12, acc, 1); CarFinish.wing(B, 1.76, 0.16, 0.03, 0, 1.13, -2.0, 0.5, dark, 1); }
    for (const sx of [-1, 1]) box(0.04, 0.4, 0.55, sx * 0.9, 0.9, -2.1, acc, 0, 1);
    box(1.84, 0.04, 0.3, 0, 0.1, 2.2, dark, 0, 2);
    for (const sx of [-1, 1]) { wheel(sx * 0.73, 1.5, 0.34, 0.34, 1); wheel(sx * 0.71, -1.5, 0.35, 0.38, 1); box(0.16, 0.08, 0.1, sx * 0.55, 0.92, 0.35, dark, 0, sx > 0 ? 3 : 4); box(0.4, 0.07, 0.06, sx * 0.64, 0.55, 2.28, [0.9, 0.95, 1], 0); if (CarLOD.lv < 1) box(0.7, 0.06, 0.06, sx * 0.45, 0.62, -2.33, [1, 0.12, 0.12], 0); }
    if (CarLOD.lv >= 1) {          // R12 : bandeau de feux arrière sur toute la largeur, feux de jour verticaux, ailettes de plongée, ouïes des ailes, diffuseur
      box(1.62, 0.035, 0.04, 0, 0.62, -2.35, [1, 0.12, 0.12], 0);
      for (const sx of [-1, 1]) { box(0.035, 0.13, 0.03, sx * 0.78, 0.5, 2.27, [0.9, 0.95, 1], 0); box(0.2, 0.014, 0.13, sx * 0.84, 0.36, 2.08, dark, 0, 2); for (let k = 0; k < 4; k++) box(0.42, 0.01, 0.028, sx * 0.62, 0.755, 1.12 + k * 0.07, dark, 0); }
      for (let k = -2; k <= 2; k++) box(0.016, 0.16, 0.42, k * 0.26, 0.2, -2.2, dark, 0);
    }
    helmet(B, 0.25, 0.76, -0.15, 0.85, acc);
  }
  return B.build();
}
/* volet de l'aileron arrière (audit 8, lot D) : quand le DRS s'ouvre, il pivote autour de son bord de fuite et son bord d'attaque se lève
   d'environ 8 cm (la fente entre le plan principal et le volet s'ouvre, comme en vrai) ; il se referme en 0,1 s au freinage.
   Le volet est l'élément d'aileron (pièce 1) posé en (y, z) avec l'angle a et la corde c ci-dessous (Monoplace.FLAP, 05u-monoplaces.js ; niveau de détail ≥ 1) ;
   ses sommets sont repérés une fois sur la forme au repos, puis tournés (positions et normales) seulement quand l'angle change */
const DRS_FLAP = { get f1() { return Monoplace.FLAP; } };
function drsFlap(car, dt) {
  const F = DRS_FLAP[car.kind]; if (!F || !(car.lod >= 1) || !car.geo || (car.lost | 0) & 2) return;
  const geo = car.geo, P = geo.attributes.position, N = geo.attributes.normal;
  let S = car._flap;
  if (!S || S.geo !== geo) {
    const R = car.restPos, part = geo.userData.part, ca = Math.cos(F.a), sa = Math.sin(F.a), idx = [];
    if (!R || !part) return;
    for (let i = 0, n = R.length / 3; i < n; i++) {
      if (part[i] !== 1 || Math.abs(R[i * 3]) > F.w / 2 + 0.005) continue;
      const dy = R[i * 3 + 1] - F.y, dz = R[i * 3 + 2] - F.z, ly = dy * ca + dz * sa, lz = -dy * sa + dz * ca;
      if (Math.abs(ly) < 0.028 && Math.abs(lz) < F.c / 2 + 0.006) idx.push(i);
    }
    S = car._flap = { geo, idx: Int32Array.from(idx), a: 0, hy: F.y + F.c / 2 * sa, hz: F.z - F.c / 2 * ca, py: 0, pz: 0 };
  }
  if (!S.idx.length) return;
  const A = P.array, i0 = S.idx[0] * 3;
  if (S.a !== 0 && (Math.abs(A[i0 + 1] - S.py) > 1e-5 || Math.abs(A[i0 + 2] - S.pz) > 1e-5)) {          // forme remise au repos (flashback, réparation) : le volet est fermé
    const R = car.restPos; if (Math.abs(A[i0 + 1] - R[i0 + 1]) < 1e-5 && Math.abs(A[i0 + 2] - R[i0 + 2]) < 1e-5) S.a = 0;
  }
  const want = car.drs ? F.open : 0; if (Math.abs(want - S.a) < 1e-4) return;
  const na = want > S.a ? Math.min(want, S.a + 5 * dt) : Math.max(want, S.a - 6 * dt), d = -(na - S.a), cd = Math.cos(d), sd = Math.sin(d), NA = N ? N.array : null;
  for (const i of S.idx) {
    const o = i * 3, dy = A[o + 1] - S.hy, dz = A[o + 2] - S.hz;
    A[o + 1] = S.hy + dy * cd - dz * sd; A[o + 2] = S.hz + dy * sd + dz * cd;
    if (NA) { const ny = NA[o + 1], nz = NA[o + 2]; NA[o + 1] = ny * cd - nz * sd; NA[o + 2] = ny * sd + nz * cd; }
  }
  S.a = na; S.py = A[i0 + 1]; S.pz = A[i0 + 2];
  P.needsUpdate = true; if (N) N.needsUpdate = true;
}
Object.assign(NEW_BODIES, { f1: { sx: 0.4, y: 0.4, top: 0.62 }, fr: { sx: 0.36, y: 0.4, top: 0.6 }, proto: { sx: 0.94, y: 0.42, top: 0.98 } });
{
  const bb = buildBody; buildBody = function (kind, bodyHex, accentHex, lv) { return kind === 'f1' || kind === 'fr' || kind === 'proto' ? gpBody(kind, bodyHex, accentHex, lv) : bb(kind, bodyHex, accentHex, lv); };
}

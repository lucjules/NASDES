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
  lv = lv || {};
  const body = rgb(bodyHex), acc = rgb(accentHex), dark = [0.07, 0.08, 0.1], glass = [0.13, 0.19, 0.27], tire = [0.05, 0.05, 0.06], flank = [0.1, 0.1, 0.12];
  const hub = lv.rim === -1 ? acc : lv.rim != null ? rgb(lv.rim) : [0.62, 0.65, 0.7], B = new GeoBuilder(), M = new THREE.Matrix4(), S = new THREE.Matrix4();
  const box = (w, h, l, x, y, z, col, mask, part) => B.addGeo(mask ? lodBox(w, h, l, 'shell', 0.1) : new THREE.BoxGeometry(w, h, l), M.makeTranslation(x, y, z), typeof col === 'function' ? col : () => col, mask ? 1 : 0, part);
  const wheel = (x, z, r, w, fl) => {          // fl (lot 9) : jante presque à fleur du pneu (2 cm au lieu de 8), pour les monoplaces à leur largeur réelle
    S.makeScale(w / 0.34, r / 0.33, r / 0.33).premultiply(M.makeTranslation(x, r, z)); B.addGeo(wheelG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? flank : tire), 0);
    const rx = x + Math.sign(x) * (w / 2 - 0.17); S.makeScale(1, r / 0.33, r / 0.33).premultiply(M.makeTranslation(rx, r, z)); B.addGeo(rimG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 && CarLOD.lv < 3 ? hub : dark), 0);
    rimSpokes(B, M, rx + Math.sign(x) * 0.185, r, z, r * 0.6, hub); WHEEL_LOG.push({ x: rx + Math.sign(x) * 0.16, y: r, z, r: r * 0.52, xi: x - Math.sign(x) * w / 2 }); CarFinish.tyreBand(B, x + Math.sign(x) * w / 2, r, z);
  };
  const head = (x, y, z, s) => { HEAD_LOG = [x, y, z]; if (CarLOD.park) return; const hcol = helmCol(acc), H = new THREE.Matrix4().makeScale(s, s, s).premultiply(new THREE.Matrix4().makeTranslation(x, y, z)); B.addGeo(new THREE.SphereGeometry(0.16, CarLOD.lv >= 2 ? 10 : 6, CarLOD.lv >= 2 ? 8 : 4), H, (cx, cy, cz, nx, ny, nz) => (nz > 0.45 && Math.abs(ny) < 0.45 ? dark : hcol), 0); };
  if (kind === 'f1' || kind === 'fr') {
    /* monoplace de Grand Prix (f1) et Formule régionale (fr, lot 9 : sa petite sœur, plus courte, ailerons simples).
       Lot 9 : à la taille des fiches (05m-reel.js) : Grand Prix 5,60 × 2,00 m, empattement 3,60 m, pneus de 72 cm ;
       Formule régionale 4,86 × 1,85 m, empattement 2,75 m (avant : une seule silhouette de 5,19 × 2,51 m). */
    const gp = kind === 'f1', L = gp ? 5.2 : 4.5, zF = gp ? 1.85 : 1.4, zR = gp ? -1.75 : -1.35;
    let g = lodBox(gp ? 0.78 : 0.7, gp ? 0.44 : 0.42, L, 'body', 0.16);
    deform(g, (p) => {
      if (p.z > 0.4) { const t = Math.min((p.z - 0.4) / (L / 2 - 0.4), 1); p.y -= yDrop(p.y, gp ? 0.22 : 0.21, 0.2, -0.08) * t; p.x *= 1 - 0.62 * t; }          // nez effilé et bas
      if (p.z < -1.2) { const t = Math.min((-p.z - 1.2) / (L / 2 - 1.2), 1); p.x *= 1 - 0.35 * t; p.y -= yDrop(p.y, gp ? 0.22 : 0.21, 0.1, 0) * t; }          // arrière resserré entre les roues
    });
    B.addGeo(g, M.makeTranslation(0, 0.36, 0.05), bodyColorFn(lv.pat || 'stripe', body, acc, dark, 0.26, 0.42));
    for (const sx of [-1, 1]) {          // pontons : creusés vers le bas, fuyants vers l'arrière (ils passent devant les roues arrière)
      g = lodBox(gp ? 0.5 : 0.42, gp ? 0.34 : 0.3, gp ? 1.9 : 1.5, 'shell', 0.12);
      deform(g, (p) => { if (p.y < 0) p.x *= 0.75; if (p.z < -0.3) { const t = Math.min((-p.z - 0.3) / 0.65, 1); p.y *= 1 - 0.25 * t; p.x = p.x * (1 - 0.45 * t) - sx * 0.1 * t; } });
      B.addGeo(g, M.makeTranslation(sx * (gp ? 0.6 : 0.52), 0.32, gp ? -0.35 : -0.3), (cx, cy, cz, nx, ny, nz) => (nz > 0.7 && CarLOD.lv >= 1 ? dark : ny > 0.5 ? body : ny < -0.5 ? dark : acc), 1);          // R12 : entrée des radiateurs
    }
    g = lodBox(gp ? 0.42 : 0.36, gp ? 0.42 : 0.36, gp ? 1.7 : 1.3, 'cab', 0.12); deform(g, (p) => { if (p.y > 0) p.x *= 0.7; if (p.z > 0) p.y -= yDrop(p.y, gp ? 0.21 : 0.18, 0.25, 0) * (p.z / 0.75); if (p.z < -0.3) p.y *= 0.85; });
    B.addGeo(g, M.makeTranslation(0, gp ? 0.74 : 0.7, gp ? -1.15 : -0.95), () => body);                         // prise d'air au-dessus du pilote, capot moteur
    box(0.44, 0.05, 0.75, 0, 0.6, -0.05, dark, 0);                                                              // ouverture du cockpit
    CarFinish.halo(B, gp ? 0 : -0.02, 0);          // halo : même forme à tous les niveaux (05n-finition.js)
    if (CarLOD.lv >= 1) {
      CarFinish.wing(B, 0.44, 0.34, 0.03, 0, 0.11, 2.3, 0, dark);          // dessous du nez
      box(gp ? 1.42 : 1.26, 0.025, gp ? 2.7 : 2.2, 0, 0.075, -0.35, dark, 0); for (const sx of [-1, 1]) box(0.02, 0.07, gp ? 2.4 : 1.9, sx * (gp ? 0.71 : 0.63), 0.11, -0.35, dark, 0);          // fond plat et ses bords
      const zf = gp ? 1.85 : 1.4, zr = gp ? -1.75 : -1.35, wf = gp ? 0.645 : 0.655, wr = gp ? 0.555 : 0.565;          // suspensions : triangles avant et arrière, biellette
      for (const sx of [-1, 1]) {
        for (const [y0, y1, dz] of [[0.44, 0.44, 0.14], [0.3, 0.26, 0.16]]) { CarFinish.bar(B, [sx * 0.2, y0, zf + dz], [sx * wf, y1, zf], 0.026, dark); CarFinish.bar(B, [sx * 0.2, y0, zf - dz], [sx * wf, y1, zf], 0.026, dark); }
        CarFinish.bar(B, [sx * 0.2, 0.52, zf - 0.05], [sx * wf, 0.3, zf], 0.022, dark);
        for (const [y0, y1, dz] of [[0.5, 0.48, 0.14], [0.3, 0.26, 0.16]]) { CarFinish.bar(B, [sx * 0.26, y0, zr + dz], [sx * wr, y1, zr], 0.026, dark); CarFinish.bar(B, [sx * 0.26, y0, zr - dz], [sx * wr, y1, zr], 0.026, dark); }
      }
      B.addGeo(CarFinish.rbox(0.24, 0.2, 0.36, 0.07), M.makeTranslation(0, 0.9, -0.52), (cx, cy, cz, nx, ny, nz) => (nz > 0.6 ? dark : body), 1);          // prise d'air au-dessus de la tête du pilote
      box(0.13, 0.035, 0.07, 0, 1.015, -0.58, acc, 0);          // caméra embarquée
      box(0.02, 0.2, 0.86, 0, 0.94, -1.72, body, 0);          // dérive sur le capot moteur
    }
    if (gp) {          // aileron avant à deux éléments sur toute la largeur ; aileron arrière à deux éléments (audit 8, lot D : le volet du haut s'ouvre avec le DRS, drsFlap ci-dessous)
      if (CarLOD.lv < 1) { box(1.95, 0.04, 0.42, 0, 0.1, 2.6, acc, 0, 2); box(1.85, 0.04, 0.22, 0, 0.17, 2.46, acc, 0, 2); }
      else {          // R12 : aileron avant à 4 éléments profilés qui remontent vers les dérives ; aileron arrière : plan principal, volet mobile, petit aileron bas
        CarFinish.wing(B, 1.95, 0.42, 0.04, 0, 0.1, 2.6, 0.05, acc, 2);
        for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) CarFinish.wing(B, 0.66 - k * 0.04, 0.2 - k * 0.035, 0.03, sx * (0.6 + k * 0.02), 0.15 + k * 0.045, 2.46 - k * 0.09, 0.22 + k * 0.2, k === 2 ? dark : acc, 2);
      }
      for (const sx of [-1, 1]) box(0.04, 0.22, 0.5, sx * 0.955, 0.18, 2.56, dark, 0, 2);
      if (CarLOD.lv < 1) { box(1.0, 0.05, 0.38, 0, 0.78, -2.6, acc, 0, 1); box(0.96, 0.04, 0.2, 0, 0.9, -2.55, acc, 0, 1); }
      else { CarFinish.wing(B, 1.0, 0.36, 0.045, 0, 0.79, -2.62, 0.14, acc, 1); CarFinish.wing(B, 0.98, 0.2, 0.03, 0, 0.92, -2.5, 0.55, acc, 1); CarFinish.wing(B, 0.72, 0.17, 0.03, 0, 0.42, -2.52, 0.25, dark, 1); box(0.04, 0.42, 0.1, 0, 0.58, -2.5, dark, 0, 1); }
      for (const sx of [-1, 1]) box(0.04, 0.44, 0.56, sx * 0.52, 0.76, -2.53, acc, 0, 1);
      for (const sx of [-1, 1]) { wheel(sx * 0.8, zF, 0.36, 0.305, 1); wheel(sx * 0.76, zR, 0.36, 0.405, 1); box(0.12, 0.07, 0.08, sx * 0.4, 0.74, 0.22, dark, 0, sx > 0 ? 3 : 4); }
    } else {          // Formule régionale : un seul élément devant et derrière, plus étroits que les voies
      if (CarLOD.lv < 1) { box(1.62, 0.04, 0.36, 0, 0.1, 2.24, acc, 0, 2); box(1.5, 0.03, 0.14, 0, 0.15, 2.12, acc, 0, 2); } else { CarFinish.wing(B, 1.62, 0.36, 0.04, 0, 0.1, 2.24, 0.05, acc, 2); CarFinish.wing(B, 1.5, 0.15, 0.03, 0, 0.16, 2.1, 0.3, acc, 2); } for (const sx of [-1, 1]) box(0.04, 0.18, 0.4, sx * 0.81, 0.16, 2.22, dark, 0, 2);
      box(0.9, 0.05, 0.32, 0, 0.8, -2.18, acc, 0, 1); for (const sx of [-1, 1]) box(0.04, 0.36, 0.46, sx * 0.47, 0.74, -2.15, acc, 0, 1); box(0.05, 0.3, 0.05, 0, 0.6, -2.12, dark, 0, 1);
      for (const sx of [-1, 1]) { wheel(sx * 0.77, zF, 0.28, 0.23, 1); wheel(sx * 0.725, zR, 0.29, 0.32, 1); box(0.1, 0.06, 0.07, sx * 0.38, 0.72, 0.2, dark, 0, sx > 0 ? 3 : 4); }
    }
    head(0, 0.72, -0.18, 0.88);
  } else {                                                        // prototype d'endurance : très bas, ailes au-dessus des roues, bulle de cockpit, aileron sur dérive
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
   Le volet est l'élément d'aileron (pièce 1) posé en (y, z) avec l'angle a et la corde c ci-dessous (gpBody, niveau de détail ≥ 1) ;
   ses sommets sont repérés une fois sur la forme au repos, puis tournés (positions et normales) seulement quand l'angle change */
const DRS_FLAP = { f1: { y: 0.92, z: -2.5, a: 0.55, c: 0.2, w: 0.98, open: 0.45 } };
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

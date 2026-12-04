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
DISC.gt.start = 'standing'; DISC.hyper.start = 'standing';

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
  const wheel = (x, z, r, w) => {
    S.makeScale(w / 0.34, r / 0.33, r / 0.33).premultiply(M.makeTranslation(x, r, z)); B.addGeo(wheelG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? flank : tire), 0);
    const rx = x + Math.sign(x) * (w / 2 - 0.1); S.makeScale(1, r / 0.33, r / 0.33).premultiply(M.makeTranslation(rx, r, z)); B.addGeo(rimG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 && CarLOD.lv < 3 ? hub : dark), 0);
    rimSpokes(B, M, rx + Math.sign(x) * 0.185, r, z, r * 0.6, hub); WHEEL_LOG.push({ x: rx + Math.sign(x) * 0.16, y: r, z, r: r * 0.52, xi: x - Math.sign(x) * w / 2 });
  };
  const head = (x, y, z, s) => { HEAD_LOG = [x, y, z]; const hcol = helmCol(acc), H = new THREE.Matrix4().makeScale(s, s, s).premultiply(new THREE.Matrix4().makeTranslation(x, y, z)); B.addGeo(new THREE.SphereGeometry(0.16, CarLOD.lv >= 2 ? 10 : 6, CarLOD.lv >= 2 ? 8 : 4), H, (cx, cy, cz, nx, ny, nz) => (nz > 0.45 && Math.abs(ny) < 0.45 ? dark : hcol), 0); };
  if (kind === 'f1') {                                            // monoplace de Grand Prix : nez très effilé, grand aileron avant, pontons creusés, prise d'air, arceau de protection
    let g = lodBox(0.78, 0.44, 4.9, 'body', 0.16);
    deform(g, (p) => { if (p.z > 0.4) { const t = Math.min((p.z - 0.4) / 2.05, 1); p.y -= (p.y > 0 ? 0.2 : -0.08) * t; p.x *= 1 - 0.62 * t; } });
    B.addGeo(g, M.makeTranslation(0, 0.36, 0), bodyColorFn(lv.pat || 'stripe', body, acc, dark, 0.26, 0.42));
    for (const sx of [-1, 1]) { g = lodBox(0.5, 0.34, 1.9, 'shell', 0.12); deform(g, (p) => { if (p.y < 0) p.x *= 0.75; if (p.z < -0.6) p.y *= 0.8; }); B.addGeo(g, M.makeTranslation(sx * 0.62, 0.32, -0.5), (cx, cy, cz, nx, ny) => (ny > 0.5 ? body : ny < -0.5 ? dark : acc), 1); }
    g = lodBox(0.42, 0.42, 1.5, 'cab', 0.12); deform(g, (p) => { if (p.y > 0) p.x *= 0.7; if (p.z > 0 && p.y > 0) p.y -= 0.25 * (p.z / 0.75); });
    B.addGeo(g, M.makeTranslation(0, 0.74, -1.05), () => body);                                                // prise d'air au-dessus du pilote
    box(0.44, 0.05, 0.75, 0, 0.6, -0.05, dark, 0);                                                              // ouverture du cockpit
    for (const sx of [-1, 1]) box(0.05, 0.05, 0.62, sx * 0.24, 0.86, 0.02, dark, 0); box(0.05, 0.3, 0.05, 0, 0.72, 0.34, dark, 0); box(0.5, 0.05, 0.05, 0, 0.87, -0.29, dark, 0);      // arceau de protection
    box(2.0, 0.04, 0.42, 0, 0.1, 2.38, acc, 0, 2); box(1.9, 0.04, 0.22, 0, 0.17, 2.24, acc, 0, 2); for (const sx of [-1, 1]) box(0.04, 0.22, 0.52, sx * 1.0, 0.18, 2.36, dark, 0, 2);
    box(1.05, 0.05, 0.4, 0, 1.02, -2.3, acc, 0, 1); box(1.0, 0.04, 0.22, 0, 0.88, -2.3, acc, 0, 1); for (const sx of [-1, 1]) box(0.04, 0.48, 0.55, sx * 0.53, 0.82, -2.3, acc, 0, 1);
    for (const sx of [-1, 1]) { wheel(sx * 0.95, 1.72, 0.33, 0.36); wheel(sx * 0.92, -1.6, 0.36, 0.46); box(0.12, 0.07, 0.08, sx * 0.4, 0.74, 0.22, dark, 0, sx > 0 ? 3 : 4); }
    head(0, 0.72, -0.18, 0.88);
  } else {                                                        // prototype d'endurance : très bas, ailes au-dessus des roues, bulle de cockpit, aileron sur dérive
    let g = lodBox(2.0, 0.42, 4.8, 'body', 0.24);
    deform(g, (p) => { if (p.z > 1.2) { const t = Math.min((p.z - 1.2) / 1.2, 1); p.y -= (p.y > 0 ? 0.16 : 0) * t; } if (Math.abs(p.x) < 0.55 && p.y > 0 && Math.abs(p.z) < 1.4) p.y -= 0.06; });
    B.addGeo(g, M.makeTranslation(0, 0.36, 0), bodyColorFn(lv.pat || 'stripe', body, acc, dark, 0.26, 0.42));
    for (const sx of [-1, 1]) for (const sz of [1.5, -1.5]) { g = lodBox(0.6, 0.26, 1.2, 'shell', 0.12); B.addGeo(g, M.makeTranslation(sx * 0.7, 0.62, sz), (cx, cy, cz, nx, ny) => (ny > 0.5 ? body : ny < -0.5 ? dark : acc), 1); }
    g = lodBox(1.05, 0.44, 1.9, 'cab', 0.18); deform(g, (p) => { if (p.y > 0) { p.x *= 0.76; if (p.z > 0) p.z -= 0.55 * (p.z / 0.95); else p.z += 0.4 * (-p.z / 0.95); } });
    B.addGeo(g, M.makeTranslation(0, 0.74, -0.15), (cx, cy, cz, nx, ny) => (ny > 0.65 ? body : ny < -0.5 ? dark : glass));
    box(0.05, 0.42, 1.5, 0, 0.82, -1.55, body, 0, 1); box(1.9, 0.05, 0.45, 0, 1.06, -2.25, acc, 0, 1); for (const sx of [-1, 1]) box(0.04, 0.4, 0.55, sx * 0.95, 0.9, -2.25, acc, 0, 1);
    box(2.05, 0.04, 0.4, 0, 0.1, 2.35, dark, 0, 2);
    for (const sx of [-1, 1]) { wheel(sx * 0.82, 1.5, 0.34, 0.34); wheel(sx * 0.82, -1.5, 0.35, 0.38); box(0.16, 0.08, 0.1, sx * 0.55, 0.92, 0.35, dark, 0, sx > 0 ? 3 : 4); box(0.4, 0.07, 0.06, sx * 0.7, 0.55, 2.3, [0.9, 0.95, 1], 0); box(0.7, 0.06, 0.06, sx * 0.45, 0.62, -2.41, [1, 0.12, 0.12], 0); }
    helmet(B, 0.25, 0.76, -0.15, 0.85, acc);
  }
  return B.build();
}
Object.assign(NEW_BODIES, { f1: { sx: 0.4, y: 0.4, top: 0.62 }, proto: { sx: 1.01, y: 0.42, top: 0.98 } });
{
  const bb = buildBody; buildBody = function (kind, bodyHex, accentHex, lv) { return kind === 'f1' || kind === 'proto' ? gpBody(kind, bodyHex, accentHex, lv) : bb(kind, bodyHex, accentHex, lv); };
}

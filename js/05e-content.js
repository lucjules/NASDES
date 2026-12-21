'use strict';
/* =====================================================================
   5f. CONTENU OVALIA 2 (lot 7) : 4 nouvelles disciplines (Late models, Sprint cars, Monoplaces, GT) avec leurs silhouettes,
   8 nouveaux circuits et 4 variantes, relief doux et bosses (moteur de piste), décor propre à chaque lieu.
   Les tracés sont des suites de droites et d'arcs refermées par le calcul (outil hors du jeu) ; les temps au tour sont des estimations.
   hills : [position (fraction du tour depuis la ligne), hauteur (m), largeur (fraction du tour)] · bumps : [position, amplitude (m)]
   La ligne droite des stands reste toujours plate.
   ===================================================================== */
Object.assign(TRACKS, {
  vallon: { id: 'vallon', name: 'Vallon', width: 16, bankDeg: 0, bankRamp: 1, apron: 4, apronOuter: 4, wallGap: 6, infield: 30, lapEst: 54, speedGoal: 60, theme: 'hills',
    segs: [['S', 520], ['A', 90, 60, 0], ['S', 150], ['A', -45, 90, 0], ['A', 75, 80, 0], ['S', 488.635], ['A', 120, 55, 0], ['S', 517.743], ['A', -60, 70, 0], ['A', 90, 60, 0], ['S', 150], ['A', 90, 100, 0]],
    hills: [[0.3, 7, 0.07], [0.48, 10, 0.06], [0.64, 5, 0.05], [0.8, 6, 0.06]], bumps: [[0.42, 0.18], [0.7, 0.15]] },
  fnight: { id: 'fnight', name: 'Ovale sous projecteurs', width: 20, bankDeg: 10, bankRamp: 50, apron: 3, apronOuter: 0, wallGap: 1, infield: 30, lapEst: 22.5, speedGoal: 54, theme: 'friday',
    segs: [['S', 240], ['A', 180, 80, 1], ['S', 240], ['A', 180, 80, 1]] },
  dirtlong: { id: 'dirtlong', name: 'Terre longue', width: 22, bankDeg: 8, bankRamp: 60, apron: 3, apronOuter: 0, wallGap: 1, infield: 32, lapEst: 32, speedGoal: 47, surface: 'dirt', gripK: 0.68, theme: 'fair',
    segs: [['S', 330], ['A', 180, 110, 1], ['S', 330], ['A', 180, 110, 1]], bumps: [[0.3, 0.12], [0.33, 0.1], [0.78, 0.12], [0.81, 0.1]] },
  city: { id: 'city', name: 'Ville de nuit', width: 16, bankDeg: 0, bankRamp: 1, apron: 1.5, apronOuter: 1.5, wallGap: 1.5, infield: 4, lapEst: 46, speedGoal: 52, theme: 'city', asph: [0x30343b, 0x2d3138], noLake: true,
    pal: { grass: [0x8e9298, 0x878b91], talus: 0x7a7e85, ground: 0x6c7077, hills: [0x7f8a98, 0x8994a2, 0x76818f, 0x919aa6], peaks: 0.45, trees: 'none' },          // trottoirs et places en béton, pas de pelouse (avant : un stade au milieu de l'herbe)
    segs: [['S', 400], ['A', 90, 45, 0], ['S', 160], ['A', 90, 42, 0], ['S', 110], ['A', -90, 42, 0], ['S', 150], ['A', 90, 42, 0], ['S', 214], ['A', 90, 45, 0], ['S', 386], ['A', 90, 50, 0]],
    hills: [[0.45, 2.5, 0.08]], bumps: [[0.36, 0.1], [0.62, 0.12]] },
  giant: { id: 'giant', name: 'Super-ovale géant', width: 28, bankDeg: 16, bankRamp: 260, apron: 4, apronOuter: 0, wallGap: 1, infield: 54, lapEst: 67, speedGoal: 82, theme: 'giant',
    segs: [['S', 1100], ['A', 180, 380, 1], ['S', 1100], ['A', 180, 380, 1]] },
  paper: { id: 'paper', name: 'Trombone', width: 20, bankDeg: 3, bankRamp: 40, apron: 3, apronOuter: 0, wallGap: 1, infield: 30, lapEst: 27, speedGoal: 55, theme: 'town',
    segs: [['S', 380], ['A', 180, 55, 1], ['S', 380], ['A', 180, 55, 1]] },
  corniche: { id: 'corniche', name: 'Corniche', width: 17, bankDeg: 0, bankRamp: 1, apron: 4, apronOuter: 3, wallGap: 5, infield: 30, lapEst: 64, speedGoal: 72, theme: 'sea', noLake: true,
    segs: [['S', 1200], ['A', 90, 45, 0], ['S', 80], ['A', 60, 120, 0], ['A', -40, 90, 0], ['S', 86.903], ['A', 70, 60, 0], ['S', 1054.324], ['A', -30, 100, 0], ['A', 120, 70, 0], ['S', 200], ['A', 90, 150, 0]],
    hills: [[0.45, 4, 0.06], [0.7, 5, 0.08]] },
  oldcon: { id: 'oldcon', name: 'Vieux béton', width: 20, bankDeg: 10, bankRamp: 90, apron: 2, apronOuter: 0, wallGap: 0.5, infield: 34, lapEst: 31, speedGoal: 70, theme: 'old', asph: [0x6a6e72, 0x64686c],
    segs: [['S', 420], ['A', 180, 140, 1], ['S', 420], ['A', 180, 140, 1]],
    bumps: [[0.18, 0.12], [0.26, 0.16], [0.34, 0.1], [0.61, 0.14], [0.69, 0.18], [0.77, 0.12], [0.92, 0.1]] },
  /* variantes */
  rovalin: { id: 'rovalin', aiR: 14, name: 'Roval intérieur', width: 22, bankDeg: 0, bankRamp: 1, apron: 5, apronOuter: 5, wallGap: 5, infield: 30, lapEst: 50, speedGoal: 64, noLake: true,
    segs: [['S', 520], ['A', 180, 170, 0], ['S', 120], ['A', 90, 40, 0], ['S', 110], ['A', -180, 35, 0], ['S', 110], ['A', 90, 40, 0], ['S', 250], ['A', 180, 170, 0]] },
  roads: { id: 'roads', name: 'Routier court', width: 18, bankDeg: 0, bankRamp: 1, apron: 5, apronOuter: 5, wallGap: 6, infield: 30, lapEst: 45.5, speedGoal: 60,
    segs: [['S', 600], ['A', 90, 50, 0], ['S', 80], ['A', 90, 200, 0], ['S', 280], ['A', -30, 60, 0], ['A', 60, 60, 0], ['A', -30, 60, 0], ['S', 100], ['A', 90, 40, 0], ['S', 200], ['A', 90, 90, 0]],          // audit 8, lot C : le virage 3 passe de 70 à 200 m de rayon (même sommet, lignes droites voisines raccourcies : tools/audit/elargir.js)
    hills: [[0.5, 2.5, 0.1]] },
  roadl: { id: 'roadl', name: 'Routier long', width: 18, bankDeg: 0, bankRamp: 1, apron: 5, apronOuter: 5, wallGap: 6, infield: 30, lapEst: 75, speedGoal: 62,
    segs: [['S', 700], ['A', 90, 50, 0], ['S', 350], ['A', -35, 110, 0], ['A', 35, 110, 0], ['S', 130], ['A', 90, 200, 0], ['S', 385.081], ['A', -90, 60, 0], ['A', 90, 60, 0], ['S', 200], ['A', 90, 45, 0], ['S', 521.481], ['A', 45, 120, 0], ['A', -45, 120, 0], ['S', 150], ['A', 90, 90, 0]],          // audit 8, lot C : le virage 6 passe de 70 à 200 m de rayon (même sommet, lignes droites voisines raccourcies : tools/audit/elargir.js)
    hills: [[0.35, 3, 0.07], [0.62, 4, 0.08]] },
  interc: { id: 'interc', name: 'Ovale moyen (chicane)', width: 24, bankDeg: 8, bankRamp: 160, apron: 4, apronOuter: 0, wallGap: 1, infield: 44, lapEst: 40, speedGoal: 74,
    segs: [['S', 520], ['A', 180, 200, 1], ['S', 200], ['A', -30, 60, 0], ['A', 60, 60, 0], ['A', -30, 60, 0], ['S', 200], ['A', 180, 200, 1]] }
});
TRACK_ORDER.push('fnight', 'paper', 'oldcon', 'giant', 'dirtlong', 'interc', 'rovalin', 'roads', 'roadl', 'vallon', 'city', 'corniche');

/* ---------- disciplines : les 4 nouvelles, et les nouveaux circuits des anciennes ---------- */
DISCIPLINES.push(
  { id: 'late', name: 'Late models', desc: 'L\'entrée en carrière : légères et nerveuses, sur les ovales courts.', tracks: ['short', 'fnight', 'paper', 'oldcon', 'inter'], body: 'late',
    k: { vMax: 0.88, accel: 0.98, grip: 1.02, brake: 1.02, mass: -250, draft: 0.8, wear: 0.95 } },
  { id: 'sprint', name: 'Sprint cars', desc: 'Très puissantes et légères, ailerons géants : on les jette en glisse sur la terre.', tracks: ['dirt', 'dirtlong', 'short', 'fnight'], body: 'sprint',
    k: { vMax: 0.96, accel: 1.35, grip: 1.15, brake: 1.0, mass: -600, draft: 0.4, wear: 1.15, dirt: 1.3 } },
  { id: 'indy', name: 'Monoplaces ovales', desc: 'Roues découvertes, très rapides : aspiration en ovale, précision sur les routiers.', tracks: ['inter', 'super', 'tri', 'giant', 'interc', 'road', 'roads', 'corniche'], body: 'indy',
    k: { vMax: 1.24, accel: 1.3, grip: 1.35, brake: 1.4, mass: -500, draft: 1.15, wear: 1.1 } },
  { id: 'gt', name: 'GT', desc: 'Voitures de sport : freinages, relances et trajectoires sur les circuits routiers.', tracks: ['road', 'roads', 'roadl', 'roval', 'rovalin', 'vallon', 'city', 'corniche'], body: 'gt',
    k: { vMax: 1.08, accel: 1.15, grip: 1.2, brake: 1.3, mass: -100, draft: 0.7, wear: 1.05 } }
);
for (const [d, ts] of [['stock', ['fnight', 'paper', 'oldcon', 'giant', 'interc', 'rovalin', 'roads', 'roadl', 'vallon']], ['truck', ['fnight', 'paper', 'interc', 'dirtlong']], ['dirt', ['dirtlong', 'fnight']], ['retro', ['oldcon', 'paper', 'giant']], ['hyper', ['roads', 'roadl', 'rovalin', 'vallon', 'city', 'corniche']]]) {
  const D = DISC[d] || DISCIPLINES.find((x) => x.id === d); for (const t of ts) if (!D.tracks.includes(t)) D.tracks.push(t);
}
for (const D of DISCIPLINES) DISC[D.id] = D;

/* ---------- manches de carrière sur les nouveaux circuits ---------- */
CFG.career.venues.push(
  { id: 'vallonv', name: 'Vallon Hills GP', track: 'vallon', laps: 6, sky: 'golden', weather: { rainP: 0.25, windMax: 4, temp: 22 }, grip: 1, wear: 1, mist: 1, pay: 1.05, pts: 1, note: 'Routier en collines · montées, descentes, enchaînements' },
  { id: 'friday', name: 'Friday Night 150', track: 'fnight', laps: 16, sky: 'night', weather: { rainP: 0.15, windMax: 3, temp: 21 }, grip: 1, wear: 1, mist: 1.1, pay: 1, pts: 1, note: 'Ovale court sous les projecteurs · ambiance de vendredi soir', tone: 'night' },
  { id: 'halfmile', name: 'Half-Mile Dirt Classic', track: 'dirtlong', laps: 13, sky: 'dusk', weather: { rainP: 0.15, windMax: 4, temp: 26 }, grip: 1, wear: 1.1, mist: 1.1, pay: 1, pts: 1, note: 'Demi-mile de terre · glisses rapides' },
  { id: 'citynight', name: 'Ville Lumière Night GP', track: 'city', laps: 7, sky: 'night', weather: { rainP: 0.3, windMax: 3, temp: 19 }, grip: 0.98, wear: 1, mist: 1, pay: 1.1, pts: 1, note: 'Routier urbain entre les murs · néons', tone: 'night' },
  { id: 'giant500', name: 'Giant 500', track: 'giant', laps: 7, sky: 'golden', weather: { rainP: 0.2, windMax: 7, temp: 27 }, grip: 1, wear: 1.05, mist: 1, pay: 1.15, pts: 1, note: 'Super-ovale géant · peloton en train, aspiration' },
  { id: 'paperclip', name: 'Paperclip 200', track: 'paper', laps: 14, sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 24 }, grip: 1, wear: 1.1, mist: 1.1, pay: 1, pts: 1, note: 'Ovale plat aux virages serrés · beaucoup de contact' },
  { id: 'cornichev', name: 'Corniche GP', track: 'corniche', laps: 6, sky: 'golden', weather: { rainP: 0.2, windMax: 8, temp: 25 }, grip: 1, wear: 1, mist: 1, pay: 1.1, pts: 1, note: 'Bord de mer · très longue ligne droite, vent du large' },
  { id: 'oldconc', name: 'Old Concrete 300', track: 'oldcon', laps: 12, sky: 'hot', weather: { rainP: 0.15, windMax: 4, temp: 30 }, grip: 0.98, wear: 1.15, mist: 1.1, pay: 1, pts: 1, note: 'Vieil ovale bosselé · murs tout près' },
  { id: 'dawnroval', name: 'Infield Roval Dawn', track: 'rovalin', laps: 8, sky: 'dawn', weather: { rainP: 0.25, windMax: 4, temp: 17 }, grip: 1, wear: 1, mist: 1, pay: 1.05, pts: 1, note: 'Roval par l\'intérieur · épingle et brume du matin' },
  { id: 'shortgp', name: 'Short Course Sprint', track: 'roads', laps: 9, sky: 'day', weather: { rainP: 0.3, windMax: 4, temp: 21 }, grip: 1, wear: 1, mist: 1, pay: 1, pts: 1, note: 'Routier court · chicane et freinages' },
  { id: 'longgp', name: 'Grand Circuit Endurance', track: 'roadl', laps: 6, sky: 'dusk', weather: { rainP: 0.3, windMax: 5, temp: 20 }, grip: 1, wear: 1.05, mist: 1, pay: 1.1, pts: 1, note: 'Routier long · usure et carburant comptent' },
  { id: 'chicane', name: 'Chicane 250', track: 'interc', laps: 9, sky: 'dusk', weather: { rainP: 0.25, windMax: 5, temp: 23 }, grip: 1, wear: 1, mist: 1.05, pay: 1.05, pts: 1, note: 'Ovale moyen avec chicane · on freine sur la ligne arrière' }
);

/* ---------- silhouettes : Late model, Sprint car, Monoplace, GT ---------- */
function contentBody(kind, bodyHex, accentHex, lv) {
  lv = lv || {};
  const body = rgb(bodyHex), acc = rgb(accentHex), dark = [0.07, 0.08, 0.1], glass = [0.13, 0.19, 0.27], tire = [0.05, 0.05, 0.06], flank = [0.1, 0.1, 0.12], chrome = [0.82, 0.84, 0.88];
  const hub = lv.rim === -1 ? acc : lv.rim != null ? rgb(lv.rim) : [0.62, 0.65, 0.7], LITE = [1, 0.95, 0.7], TAIL = [1, 0.15, 0.15];
  const B = new GeoBuilder(), M = new THREE.Matrix4(), S = new THREE.Matrix4();
  const box = (w, h, l, x, y, z, col, mask, part) => B.addGeo(mask ? lodBox(w, h, l, 'shell', 0.1) : new THREE.BoxGeometry(w, h, l), M.makeTranslation(x, y, z), typeof col === 'function' ? col : () => col, mask ? 1 : 0, part);
  const wheel = (x, z, r, w, fl) => {          // fl (lot 10) : jante presque à fleur du pneu (2 cm au lieu de 8), comme les monoplaces du lot 9
    S.makeScale(w / 0.34, r / 0.33, r / 0.33).premultiply(M.makeTranslation(x, r, z)); B.addGeo(wheelG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? flank : tire), 0);
    const rx = x + Math.sign(x) * (w / 2 - 0.17); S.makeScale(1, r / 0.33, r / 0.33).premultiply(M.makeTranslation(rx, r, z)); B.addGeo(rimG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 && CarLOD.lv < 3 ? hub : dark), 0);
    if (typeof rimSpokes === 'function') { rimSpokes(B, M, rx + Math.sign(x) * 0.185, r, z, r * 0.6, hub); WHEEL_LOG.push({ x: rx + Math.sign(x) * 0.16, y: r, z, r: r * 0.52, xi: x - Math.sign(x) * w / 2 }); } CarFinish.tyreBand(B, x + Math.sign(x) * w / 2, r, z);
  };
  const head = (x, y, z, s, always) => { HEAD_LOG = [x, y, z];          // casque : toujours visible dans un cockpit ouvert
    if (!always) { if (typeof helmet === 'function') helmet(B, x, y, z, s, acc); return; }
    const hcol = helmCol(acc), H = new THREE.Matrix4().makeScale(s, s, s).premultiply(new THREE.Matrix4().makeTranslation(x, y, z));
    B.addGeo(new THREE.SphereGeometry(0.16, CarLOD.lv >= 2 ? 10 : 6, CarLOD.lv >= 2 ? 8 : 4), H, (cx, cy, cz, nx, ny, nz) => (nz > 0.45 && Math.abs(ny) < 0.45 ? dark : hcol), 0);
  };
  const cab = (ny) => (ny > 0.6 ? body : ny < -0.5 ? dark : glass);
  if (kind === 'late') {                                         // late model : caisse en coin, nez bas, grand becquet plat
    let g = lodBox(1.9, 0.56, 4.5, 'body', 0.14);
    deform(g, (p) => { if (p.z > 0.8) { const t = Math.min((p.z - 0.8) / 1.45, 1); p.y -= yDrop(p.y, 0.28, 0.22, 0.02) * t; } if (p.z < -1.5 && p.y > 0) p.y += 0.06 * Math.min((-1.5 - p.z) / 0.75, 1); });
    B.addGeo(g, M.makeTranslation(0, 0.48, 0), bodyColorFn(lv.pat || 'stripe', body, acc, dark, 0.36, 0.56));
    /* audit 8 (lot F, § 2.15) : cabine en pente d'un bout à l'autre, vitres rentrées dès le bas (avant : coupée à mi-hauteur, le bas
       de la cabine dépassait comme le bord d'un chapeau, comme sur la stock-car et la rétro) */
    g = lodBox(1.45, 0.46, 1.9, 'cab', 0.12); deform(g, (p) => { const k = (p.y + 0.23) / 0.46; p.x *= 1 - 0.22 * k; if (p.z > 0) p.z -= 0.7 * k * (p.z / 0.95); else p.z += 0.12 * k * (-p.z / 0.95); });
    B.addGeo(g, M.makeTranslation(0, 0.98, -0.45), (cx, cy, cz, nx, ny) => cab(ny));
    box(1.86, 0.32, 0.06, 0, 0.93, -2.24, acc, 0, 1); for (const sx of [-1, 1]) box(0.05, 0.32, 0.3, sx * 0.92, 0.93, -2.12, acc, 0, 1);
    box(1.8, 0.05, 0.3, 0, 0.17, 2.3, dark, 0, 2);
    for (const sx of [-1, 1]) { wheel(sx * 0.84, 1.42, 0.32, 0.32); wheel(sx * 0.84, -1.42, 0.32, 0.34); box(0.2, 0.1, 0.1, sx * 0.8, 0.95, 0.12, dark, 0, sx > 0 ? 3 : 4); box(0.3, 0.1, 0.06, sx * 0.55, 0.4, 2.26, LITE, 0); box(0.36, 0.1, 0.06, sx * 0.6, 0.6, -2.26, TAIL, 0); }
    head(0.32, 0.97, -0.45, 1, false);
  } else if (kind === 'sprint') {                                // sprint car : caisse étroite, cockpit ouvert en cage, aileron géant
    /* lot 10 : à la taille de la fiche (4,3 m, empattement 2,2 m) ; R14 : 1,96 m hors tout (77 pouces, fiche de la principale série ; avant 2,3 m) */
    box(1.0, 0.55, 3.0, 0, 0.75, -0.25, bodyColorFn(lv.pat || 'stripe', body, acc, dark, 0.62, 0.8), 1);
    box(0.7, 0.36, 0.9, 0, 0.62, 1.65, body, 1);
    box(0.98, 0.05, 1.0, 0, 1.58, -0.5, body, 0);                                                     // toit de la cage
    for (const sx of [-1, 1]) for (const sz of [0, -1]) box(0.05, 0.55, 0.05, sx * 0.46, 1.3, -0.02 + sz * 0.96, dark, 0);
    box(1.75, 0.06, 1.75, 0, 2.2, -0.45, acc, 0, 1); for (const sx of [-1, 1]) box(0.05, 0.95, 1.75, sx * 0.88, 1.8, -0.45, acc, 0, 1);
    box(1.1, 0.04, 0.5, 0, 1.06, 1.85, acc, 0, 2); for (const sx of [-1, 1]) box(0.04, 0.25, 0.5, sx * 0.55, 0.95, 1.85, acc, 0, 2);
    for (const sx of [-1, 1]) { wheel(sx * 0.8, 1.1, 0.36, 0.3, 1); wheel(sx * 0.72, -1.1, 0.47, 0.52, 1); box(0.08, 0.08, 1.2, sx * 0.76, 0.45, 0.0, chrome, 0); }
    box(0.4, 0.3, 0.6, 0, 0.95, -1.9, dark, 0);                                                        // réservoir arrière
    head(0, 1.2, -0.45, 1, true);
  } else if (kind === 'indy') {                                  // monoplace : nez effilé, pontons, roues découvertes, ailerons
    let g = lodBox(0.82, 0.5, 4.4, 'body', 0.18);
    deform(g, (p) => { if (p.z > 0.5) { const t = Math.min((p.z - 0.5) / 1.7, 1); p.y -= yDrop(p.y, 0.25, 0.2, -0.06) * t; p.x *= 1 - 0.55 * t; } });
    B.addGeo(g, M.makeTranslation(0, 0.42, 0.1), bodyColorFn(lv.pat || 'stripe', body, acc, dark, 0.3, 0.5));
    for (const sx of [-1, 1]) box(0.55, 0.38, 1.8, sx * 0.64, 0.36, -0.6, (cx, cy, cz, nx, ny) => (ny > 0.5 ? body : ny < -0.5 ? dark : acc), 1);
    g = lodBox(0.6, 0.5, 1.6, 'cab', 0.14); deform(g, (p) => { if (p.y > 0) p.x *= 0.7; if (p.z > 0) p.y -= yDrop(p.y, 0.25, 0.2, 0) * (p.z / 0.8); });
    B.addGeo(g, M.makeTranslation(0, 0.78, -1.2), () => body);
    box(0.48, 0.05, 0.8, 0, 0.68, -0.15, dark, 0);
    if (CarLOD.lv < 1) { box(1.9, 0.05, 0.45, 0, 0.12, 2.35, acc, 0, 2); box(1.2, 0.05, 0.45, 0, 1.02, -2.25, acc, 0, 1); }
    else {          // R12 : écran de protection (vitre bombée dans un cadre), ailerons profilés, fond plat, protections des roues arrière, suspensions
      /* écran : une seule face, tournée vers l'extérieur ; vu des yeux du pilote, elle est invisible (avant : plaque épaisse,
         opaque en dessous du niveau Hyper, qui bouchait toute la vue cockpit) */
      const sg = new THREE.PlaneGeometry(0.6, 0.46, 6, 3).rotateX(-Math.PI / 2), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i); sp.setY(i, sp.getY(i) - 0.5 * x * x); }
      B.addGeo(sg, new THREE.Matrix4().makeTranslation(0, 0.86, 0.16).multiply(new THREE.Matrix4().makeRotationX(0.85)), () => glass, 0);
      CarFinish.tube(B, [[-0.29, 0.69, 0.33], [-0.2, 1.0, 0.0], [0, 1.03, -0.05], [0.2, 1.0, 0.0], [0.29, 0.69, 0.33]], 0.022, dark); CarFinish.tube(B, [[0, 0.66, 0.42], [0, 0.85, 0.2], [0, 1.03, -0.05]], 0.018, dark);
      CarFinish.wing(B, 1.9, 0.45, 0.045, 0, 0.12, 2.35, 0.05, acc, 2); for (const sx of [-1, 1]) CarFinish.wing(B, 0.6, 0.16, 0.03, sx * 0.62, 0.17, 2.22, 0.35, acc, 2);
      CarFinish.wing(B, 1.2, 0.42, 0.05, 0, 1.02, -2.27, 0.12, acc, 1); CarFinish.wing(B, 1.16, 0.15, 0.03, 0, 1.1, -2.14, 0.5, dark, 1); box(0.05, 0.36, 0.1, 0, 0.84, -2.2, dark, 0, 1);
      box(1.3, 0.025, 2.6, 0, 0.08, -0.4, dark, 0);
      for (const sx of [-1, 1]) {
        box(0.2, 0.26, 0.42, sx * 0.92, 0.3, -1.98, dark, 0);
        for (const [zz, ww] of [[1.55, 0.75], [-1.45, 0.7]]) { CarFinish.bar(B, [sx * 0.24, 0.44, zz + 0.14], [sx * ww, 0.42, zz], 0.026, dark); CarFinish.bar(B, [sx * 0.24, 0.44, zz - 0.14], [sx * ww, 0.42, zz], 0.026, dark); CarFinish.bar(B, [sx * 0.24, 0.28, zz + 0.15], [sx * ww, 0.24, zz], 0.026, dark); CarFinish.bar(B, [sx * 0.24, 0.28, zz - 0.15], [sx * ww, 0.24, zz], 0.026, dark); }
      }
    }
    for (const sx of [-1, 1]) box(0.04, 0.2, 0.5, sx * 0.95, 0.2, 2.35, acc, 0, 2);
    for (const sx of [-1, 1]) box(0.04, 0.42, 0.55, sx * 0.6, 0.84, -2.25, acc, 0, 1);
    for (const sx of [-1, 1]) { wheel(sx * 0.8, 1.55, 0.31, 0.34); wheel(sx * 0.77, -1.45, 0.34, 0.42);          // R14 : largeur hors tout 1,97 m (fiche REAL ; avant 2,42 m)
      box(0.12, 0.07, 0.08, sx * 0.42, 0.78, 0.25, dark, 0, sx > 0 ? 3 : 4); }
    head(0, 0.8, -0.25, 0.9, true);
  } else {                                                       // GT : large et basse, long capot, cabine reculée, poupe fuyante, aileron sur mâts
    /* lot 11 (plan 2027) : à la fiche (4,60 × 2,04 m, empattement 2,70 m) ; avant, roues 10 cm hors de la caisse et empattement de 2,90 m.
       Audit 8 (lot F, § 2.15) : basse et longue. Caisse de 46 cm (avant 52), toit à 1,0 m (avant 1,09), cabine reculée de 35 cm derrière
       un capot de 1,7 m, pare-brise couché et lunette qui file jusqu'à la poupe ; ailes qui dépassent du capot et de la malle (vues de
       profil, les bosses des roues), nez plongeant. Avant, la même coque que la stock-car et l'Hypercar, un peu plus basse. */
    let g = lodBox(2.0, 0.46, 4.62, 'body', 0.2);
    deform(g, (p) => { if (p.z > 1.0) { const t = Math.min((p.z - 1.0) / 1.31, 1); p.y -= yDrop(p.y, 0.23, 0.2, 0) * t * t; } if (p.z < -1.85) p.y -= yDrop(p.y, 0.23, 0.06, 0) * Math.min((-1.85 - p.z) / 0.46, 1); });
    const hood = (x, z) => 0.4 + topAt(g, x, z);
    B.addGeo(g, M.makeTranslation(0, 0.4, 0), bodyColorFn(lv.pat || 'stripe', body, acc, dark, 0.3, 0.5));
    g = lodBox(1.36, 0.4, 2.3, 'cab', 0.15); deform(g, (p) => { const k = (p.y + 0.2) / 0.4; p.x *= 1 - 0.24 * k; if (p.z > 0) p.z -= 0.78 * k * (p.z / 1.15); else p.z += 0.82 * k * (-p.z / 1.15); });
    B.addGeo(g, M.makeTranslation(0, 0.82, -0.55), (cx, cy, cz, nx, ny) => (ny > 0.65 ? body : ny < -0.5 ? dark : glass));
    /* ailes : au-dessus du capot et de la malle (avant : sous le niveau Bas, il n'y en avait pas) */
    for (const sx of [-1, 1]) for (const zz of [1.35, -1.35]) { const g2 = CarFinish.rbox(0.36, 0.3, 1.06, 0.12); deform(g2, (p) => { if (p.y < 0) p.x *= 0.7; p.y -= 0.05 * (p.z / 0.53) * (p.z / 0.53); }); B.addGeo(g2, M.makeTranslation(sx * 0.82, 0.6, zz), bodyColorFn(lv.pat || 'stripe', body, acc, dark, 0.3, 0.5), 1); }
    const post = (sx) => { const yb = hood(sx * 0.5, -1.97) - 0.02; box(0.05, 1.12 - yb, 0.12, sx * 0.5, (1.12 + yb) / 2, -1.97, dark, 0, 1); };          // mâts posés sur la malle (avant : 18 cm au-dessus)
    if (CarLOD.lv < 1) box(1.8, 0.05, 0.4, 0, 1.14, -2.02, acc, 0, 1);
    else {          // R12 : aileron profilé sur mâts en col de cygne, dérives, ailettes de plongée, ouïes du capot, diffuseur
      CarFinish.wing(B, 1.8, 0.38, 0.05, 0, 1.14, -2.02, 0.12, acc, 1); for (const sx of [-1, 1]) box(0.03, 0.22, 0.44, sx * 0.91, 1.12, -2.02, dark, 0, 1);
      for (const sx of [-1, 1]) { box(0.06, 0.05, 0.3, sx * 0.5, 1.2, -1.9, dark, 0, 1);
        box(0.24, 0.014, 0.12, sx * 0.86, 0.3, 2.2, dark, 0, 2); for (let k = 0; k < 3; k++) { const zz = 1.2 - k * 0.09; box(0.34, 0.01, 0.03, sx * 0.42, hood(sx * 0.42, zz) + 0.004, zz, dark, 0); } }
      for (let k = -2; k <= 2; k++) box(0.016, 0.14, 0.36, k * 0.3, 0.2, -2.15, dark, 0);
    }
    for (const sx of [-1, 1]) post(sx);
    box(1.96, 0.04, 0.32, 0, 0.12, 2.28, dark, 0, 2);
    for (const sx of [-1, 1]) { wheel(sx * 0.79, 1.35, 0.34, 0.36, 1); wheel(sx * 0.775, -1.35, 0.35, 0.4, 1); box(0.18, 0.1, 0.1, sx * 0.8, hood(sx * 0.8, 0.3) + 0.07, 0.3, dark, 0, sx > 0 ? 3 : 4);
      const hy = hood(sx * 0.6, 2.05), hl = new THREE.BoxGeometry(0.4, 0.05, 0.24).rotateX(Math.atan2(hood(sx * 0.6, 1.93) - hood(sx * 0.6, 2.17), 0.24)); B.addGeo(hl, M.makeTranslation(sx * 0.6, hy + 0.005, 2.05), () => [0.9, 0.95, 1], 0);          // phares couchés sur le nez, dans sa pente
      box(0.6, 0.07, 0.06, sx * 0.5, 0.5, -2.32, TAIL, 0); }
    head(0.3, 0.78, -0.62, 0.9, false);
  }
  return B.build();
}
const NEW_BODIES = { late: { sx: 0.96, y: 0.48, top: 1.22 }, sprint: { sx: 0.51, y: 0.75, top: 2.24 }, indy: { sx: 0.42, y: 0.42, top: 0.7 }, gt: { sx: 1.01, y: 0.44, top: 1.04, tsc: 0.8, tz: -0.53 } };          // lot F : toit plus court et plus bas
{
  const bb = buildBody; buildBody = function (kind, bodyHex, accentHex, lv) { return NEW_BODIES[kind] ? contentBody(kind, bodyHex, accentHex, lv) : bb(kind, bodyHex, accentHex, lv); };
  /* numéros des nouvelles silhouettes (table NEW_BODIES) : buildBodyDecals, 05c-bodies.js (audit 8, lot F : avant, une surcouche ici) */
}

/* ---------- décor propre à chaque lieu (appelé par buildWorld après le décor commun) ---------- */
function buildTheme(B, S, parent) {
  const th = Track.def.theme; if (!th || S.level < 0) return;          // Ultra bas : pas de décor de lieu
  const { N, ds, pt, E, M, standTiers } = S, LV = S.level == null ? 2 : S.level, rnd = (i, k) => hash2(i, k);
  const PT = CFG.pit, pitMid = (PT.entryS + PT.exitS) / 2, pitHalf = Math.abs(PT.exitS - PT.entryS) / 2, nearPit = (s, m) => Math.abs(Track.wrapDelta(s, pitMid)) < pitHalf + m;
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 10), CONE = new THREE.ConeGeometry(0.5, 1, 8), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), SC = new THREE.Vector3();
  /* un objet du décor posé pour une portion peut tomber sur la chaussée d'une autre (circuit qui passe sur lui-même, épingles) :
     avant, des sapins se dressaient au milieu de la route du Saut-de-Mouton. Un objet bas (moins de 5 m) dont le centre tombe sur
     une piste n'est pas posé */
  const PJ5 = { s: 0, lat: 0 }, nearRoad = (x, z, m) => { Track.project(x, z, PJ5); return Math.abs(PJ5.lat) < Track.HW + m; };
  const put = (g, x, y, z, sx, sy, sz, rot, col) => { if (y - sy / 2 < 5 && nearRoad(x, z, 0.5)) return; Q.setFromAxisAngle(Y, rot || 0); M.compose(P.set(x, y, z), Q, SC.set(sx, sy, sz)); B.addGeo(g, M, typeof col === 'function' ? col : () => col, 0); };
  const yaw = (i) => Math.atan2(S.LX[i], S.LZ[i]);
  const step = Math.max(1, Math.round((LV === 0 ? 60 : 30) / ds)), outer = (i, d) => pt(i, E - d, 0), inner = (i, d) => pt(i, Track.infLat + d, 0);
  const free = (i, m) => !standTiers(i * ds) && !nearPit(i * ds, m || 30);
  if (th === 'city') {                                           // immeubles des deux côtés, fenêtres éclairées, néons ; murets de béton à l'intérieur
    const WALLS = [rgb(0x5b616b), rgb(0x6d6560), rgb(0x4e5560), rgb(0x7a7f86)], WIN = rgb(0xffd98a), NEON = [rgb(0xff3fa4), rgb(0x34e2ff), rgb(0xb05cff), rgb(0x5cff9d)];
    const wins = [];
    for (let i = 0; i < N; i += step) {
      for (const side of [0, 1]) {
        if (side === 0 && !free(i, 20)) continue;
        const h = 10 + rnd(i, 3 + side) * 34, w = 12 + rnd(i, 5 + side) * 10, d0 = 10 + rnd(i, 7 + side) * 8, p = side ? inner(i, 9 + d0 / 2) : outer(i, 6 + d0 / 2), r = yaw(i);
        if (side && Track.infLat + 9 + d0 > Track.HW + 120) continue;
        if (GeoBuilder.zone && (GeoBuilder.zone(p[0], p[2]) || GeoBuilder.zone(p[0] + Math.sin(r) * d0 / 2, p[2] + Math.cos(r) * d0 / 2) || GeoBuilder.zone(p[0] - Math.sin(r) * d0 / 2, p[2] - Math.cos(r) * d0 / 2))) continue;          // pas d'immeuble sur les stands
        put(BOX, p[0], h / 2, p[2], w, h, d0, r, WALLS[(rnd(i, 9 + side) * 4) | 0]);
        if (LV >= 1) for (let fy = 3; fy < h - 2; fy += 3.2) for (let fx = -w / 2 + 2; fx < w / 2 - 1; fx += 2.6) if (rnd(i * 7 + fx * 3, fy * 5 + side) < 0.55) wins.push(p[0], fy, p[2], r, fx, side ? -1 : 1, d0);
        if (rnd(i, 11 + side) < 0.35) put(BOX, p[0], Math.min(h - 2, 8 + rnd(i, 13) * 6), p[2], w * 0.6, 1.2, d0 + 0.3, r, NEON[(rnd(i, 15 + side) * 4) | 0]);
      }
    }
    /* blocs de béton le long de l'intérieur, sauf là où un mur de pneus (04g-barriers.js) est déjà posé : les deux se traversaient,
       leurs dessus à la même hauteur */
    const tyreIn = (s) => typeof Barriers !== 'undefined' && Barriers.runs && Barriers.runs.some((r) => r.side > 0 && Math.abs(r.lat - Track.infLat) < 2.5 && Track.wrap(s - r.s0) <= Track.wrap(r.s1 - r.s0));
    for (let i = 0; i < N; i += 2) { if (tyreIn(i * ds) || tyreIn((i + 2) * ds)) continue; const p = pt(i, Track.infLat + 0.45, 0); const cA = ((i / 6) | 0) & 1, cB = (((i + 2) / 6) | 0) & 1, hb = 1.0 + 0.02 * cA; put(BOX, p[0], 0.5, p[2], 0.6, hb, ds * (cA === cB ? 2.05 : 2.0), yaw(i) + Math.PI / 2, cA ? rgb(0xc9ced6) : rgb(0xb3b9c2)); }          // deux teintes : pas de recouvrement, et l'une dépasse de 1 cm en haut et en bas (sur le pont, le dessous se voit aussi)
    if (wins.length) {                                          // fenêtres : un maillage sans éclairage (elles brillent la nuit)
      const n = wins.length / 7, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.4, 1.6), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), n), T = new THREE.Matrix4(), C = new THREE.Color(), off = new THREE.Vector3();
      for (let k = 0; k < n; k++) { const o = k * 7, r = wins[o + 3]; off.set(wins[o + 4], 0, wins[o + 5] * (wins[o + 6] / 2 + 0.05)).applyAxisAngle(Y, r); Q.setFromAxisAngle(Y, r); T.compose(P.set(wins[o] + off.x, wins[o + 1], wins[o + 2] + off.z), Q, SC.set(1, 1, 1)); m.setMatrixAt(k, T); m.setColorAt(k, C.setRGB(WIN[0] * (0.7 + hash2(k, 3) * 0.3), WIN[1] * (0.7 + hash2(k, 5) * 0.3), WIN[2], THREE.SRGBColorSpace)); }
      parent.add(m);
    }
  } else if (th === 'sea') {                                     // mer le long de la grande ligne droite, plage, rochers, palmiers
    const f = Track.frame(0, {}), dist = shoreDist(f, 70), cx = f.x - f.lx * (dist + 3000), cz = f.z - f.lz * (dist + 3000);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 6000, 16, 12), new THREE.MeshStandardMaterial({ color: 0x1f6fa3, roughness: 0.18, metalness: 0.05 }));
    sea.rotation.x = -Math.PI / 2; sea.rotation.z = Math.atan2(-f.lz, f.lx) - Math.PI / 2;          // grand côté le long de la ligne droite
    sea.position.set(cx, -0.25, cz); sea.userData.noLift = true; parent.add(sea);          // (avant : cette ligne était restée dans le commentaire ci-dessus : pas de mer du tout)
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(9000, 50, 16, 1), new THREE.MeshLambertMaterial({ color: 0xe8d6a8 })); sand.rotation.x = -Math.PI / 2; sand.rotation.z = sea.rotation.z;
    sand.position.set(f.x - f.lx * (dist + 20), -0.22, f.z - f.lz * (dist + 20)); parent.add(sand);
    const ROCK = [rgb(0x8a8378), rgb(0x9a9284), rgb(0x7b756c)], TRUNK = rgb(0x8b6a43), PALM = rgb(0x2f8f46), DODE = new THREE.DodecahedronGeometry(1, 0);
    for (let i = 0; i < N; i += step) {
      if (rnd(i, 21) < 0.5 && free(i)) { const p = outer(i, 10 + rnd(i, 23) * 20), h = 5 + rnd(i, 25) * 4; put(CYL, p[0], h / 2, p[2], 0.35, h, 0.35, 0, TRUNK); for (let k = 0; k < 5; k++) put(CONE, p[0] + Math.cos(k * 1.26) * 1.4, h + 0.1, p[2] + Math.sin(k * 1.26) * 1.4, 1.1, 0.5, 3.0, k * 1.26, PALM); }
      if (rnd(i, 27) < 0.35) { const p = inner(i, 20 + rnd(i, 29) * 40), s = 2 + rnd(i, 31) * 5; put(DODE, p[0], s * 0.4, p[2], s, s * 0.8, s, rnd(i, 33) * 6, ROCK[(rnd(i, 35) * 3) | 0]); }
    }
  } else if (th === 'hills') {                                   // collines : sapins serrés, clôtures de prés
    const PINE = [rgb(0x24683c), rgb(0x2c7444), rgb(0x1f5c35)], TRUNK = rgb(0x6b4b2f), FENCE = rgb(0xa58a63);
    for (let i = 0; i < N; i += Math.max(1, (step / 2) | 0)) {
      for (const side of [0, 1]) { if (rnd(i, 41 + side) > 0.7) continue; const p = side ? inner(i, 12 + rnd(i, 43) * 50) : outer(i, 14 + rnd(i, 45) * 70), h = 7 + rnd(i, 47 + side) * 9; if (nearRoad(p[0], p[2], 1 + h * 0.23)) continue; put(CYL, p[0], 1, p[2], 0.5, 2, 0.5, 0, TRUNK); put(CONE, p[0], 2 + h / 2, p[2], h * 0.45, h, h * 0.45, 0, PINE[(rnd(i, 49) * 3) | 0]); }          // ni le tronc ni les branches sur une autre portion de piste
      if (i % (step * 2) === 0 && free(i) && !(Track.def.rails && [-step, 0, step].some((k) => { const q = outer((i + k + N) % N, 9); return Barriers.inRunoff(q[0], q[2]); }))) { const p = outer(i, 9);          // pas à travers un dégagement (rambardes variables)
        const L = ds * step * 2, r = yaw(i) + Math.PI / 2, ux = Math.sin(r), uz = Math.cos(r);
        if ([-0.5, -0.25, 0, 0.25, 0.5].some((t) => nearRoad(p[0] + ux * L * t, p[2] + uz * L * t, 2))) continue;          // circuit sinueux : la clôture tombait sur une autre portion de la piste          // clôture de pré : deux lisses sur des piquets (avant : une planche pleine de 1,4 m, comme un mur)
        for (const y of LV >= 1 ? [0.55, 1.15] : [0.9]) put(BOX, p[0], y, p[2], 0.07, 0.09, L, r, FENCE);
        if (LV >= 0) for (let t = -L / 2; t <= L / 2 + 0.01; t += L / Math.max(1, Math.round(L / (LV >= 2 ? 3 : 6)))) put(BOX, p[0] + ux * t, 0.62, p[2] + uz * t, 0.1, 1.24, 0.1, r, FENCE); }
    }
  } else if (th === 'fair') {                                    // foire de comté : granges rouges, bottes de foin, grande roue
    const RED = rgb(0xa8322d), ROOF = rgb(0x4b4f57), HAY = rgb(0xd9b55a), TRIM = rgb(0xf2f0e8);
    for (let i = 0; i < N; i += step * 2) { if (!free(i)) continue; const p = outer(i, 30 + rnd(i, 51) * 30), r = yaw(i); put(BOX, p[0], 4, p[2], 14, 8, 10, r, RED); put(BOX, p[0], 8.6, p[2], 14.6, 1.2, 10.6, r, ROOF); put(BOX, p[0], 3, p[2], 4, 6, 10.2, r, TRIM);
      for (let k = 0; k < 3; k++) { const q = outer(i + k, 14 + rnd(i + k, 53) * 6); put(CYL, q[0], 0.7, q[2], 1.4, 1.4, 1.4, rnd(i, 55 + k) * 3, HAY); } }
    const f = Track.frame(Track.total * 0.25, {}), cx = f.x - f.lx * (-Track.wallLat + 60), cz = f.z - f.lz * (-Track.wallLat + 60), RIM = rgb(0xe8e8ee), CAB = [rgb(0xff5a5a), rgb(0x4fa3ff), rgb(0xffd23f), rgb(0x5cd67a)];
    const ring = new THREE.TorusGeometry(12, 0.35, 6, 32), rr = Math.atan2(f.lx, f.lz);
    Q.setFromAxisAngle(Y, rr); M.compose(P.set(cx, 14, cz), Q, SC.set(1, 1, 1)); B.addGeo(ring, M, () => RIM, 0);
    for (let k = 0; k < 12; k++) { const a = k * TAU / 12, ox = Math.cos(a) * 12, oy = Math.sin(a) * 12, lx = Math.cos(rr) * ox, lz = -Math.sin(rr) * ox; put(BOX, cx + lx, 14 + oy - 1.2, cz + lz, 1.4, 1.6, 1.4, rr, CAB[k % 4]); }
    for (const s of [-1, 1]) put(BOX, cx + Math.cos(rr) * s * 3, 7, cz - Math.sin(rr) * s * 3, 0.4, 14, 0.4, 0, RIM);
  } else if (th === 'friday') {                                  // vendredi soir : buvettes éclairées, guirlandes
    const BOOTH = [rgb(0xd94f3d), rgb(0x2f7dd1), rgb(0xf2c230)], LAMP = rgb(0xfff2b0);
    for (let i = 0; i < N; i += step) { if (!free(i, 20) || rnd(i, 61) > 0.5) continue; const p = outer(i, 34 + rnd(i, 63) * 8), r = yaw(i); put(BOX, p[0], 1.5, p[2], 5, 3, 4, r, rgb(0xe9e4da)); put(BOX, p[0], 3.3, p[2], 5.6, 0.6, 4.6, r, BOOTH[(rnd(i, 65) * 3) | 0]); put(BOX, p[0], 3.9, p[2], 0.6, 0.6, 0.6, r, LAMP); }
  } else if (th === 'giant') {                                   // super-ovale géant : tours de loges et mâts de drapeaux
    const TOWER = rgb(0x9aa3b2), GLASS = rgb(0x1c2a3a), FLAG = [rgb(0xd62839), rgb(0xffffff), rgb(0x2f6fd6), rgb(0xffd23f)];
    for (let i = 0; i < N; i += step) { if (!standTiers(i * ds)) continue; const p = outer(i, 30 + 9 * 1.8 + 14), r = yaw(i); if (rnd(i, 71) < 0.4) { put(BOX, p[0], 17, p[2], 12, 34, 8, r, TOWER); put(BOX, p[0], 26, p[2], 12.2, 5, 8.2, r, GLASS); } const q = outer(i, 30 + 9 * 1.8 + 4); put(BOX, q[0], 9, q[2], 0.2, 18, 0.2, 0, TOWER); put(BOX, q[0], 17, q[2], 0.05, 1.4, 2.2, r, FLAG[i % 4]); }
  } else if (th === 'town') {                                    // petite ville : château d'eau, maisons
    const HOUSE = [rgb(0xe6dccb), rgb(0xc9d6e3), rgb(0xe8c9a8)], ROOF = [rgb(0x7a3b2e), rgb(0x3d4652)], TANK = rgb(0xcfd6de);
    for (let i = 0; i < N; i += step) { if (!free(i) || rnd(i, 81) > 0.55) continue; const p = outer(i, 40 + rnd(i, 83) * 40), r = yaw(i); put(BOX, p[0], 2.5, p[2], 8, 5, 7, r, HOUSE[(rnd(i, 85) * 3) | 0]); put(CONE, p[0], 6.3, p[2], 8, 2.6, 7, r + Math.PI / 4, ROOF[(rnd(i, 87) * 2) | 0]); }
    const f = Track.frame(Track.total * 0.5, {}), x = f.x + f.lx * (Track.infLat + 40), z = f.z + f.lz * (Track.infLat + 40);
    for (let k = 0; k < 4; k++) put(BOX, x + Math.cos(k * TAU / 4) * 3, 9, z + Math.sin(k * TAU / 4) * 3, 0.35, 18, 0.35, 0, TANK);
    put(CYL, x, 21, z, 9, 6, 9, 0, TANK); put(CONE, x, 25, z, 9.4, 2.5, 9.4, 0, rgb(0x9aa3b2));
  } else if (th === 'old') {                                     // vieux béton : grillages rouillés, herbes folles, vieux bus
    const RUST = rgb(0x8a4b2a), WEED = rgb(0x6f8a3a), BUS = rgb(0xd9a62e);
    for (let i = 0; i < N; i += Math.max(1, (step / 2) | 0)) { if (rnd(i, 91) < 0.5) { const p = outer(i, 2 + rnd(i, 93) * 4); put(CONE, p[0], 0.4, p[2], 0.9, 0.8, 0.9, 0, WEED); } if (i % (step * 3) === 0 && free(i)) { const p = outer(i, 24), r = yaw(i); put(BOX, p[0], 2, p[2], 0.1, 4, ds * step * 3, r + Math.PI / 2, RUST); } }
    const f = Track.frame(Track.total * 0.5, {}), x = f.x + f.lx * (Track.infLat + 25), z = f.z + f.lz * (Track.infLat + 25); put(BOX, x, 1.6, z, 2.6, 2.8, 10, 0.4, BUS); put(BOX, x, 2.2, z, 2.65, 0.8, 9, 0.4, rgb(0x2a3340));
  }
}

/* ---------- relief : pente (la gravité freine en montée, pousse en descente) et bosses (la voiture se dérobe un peu, la caméra tremble) ---------- */
{
  const st = stepCar;
  stepCar = function (car, h) {
    st(car, h);
    if ((!Track.hasRelief && !Track.bridge) || car.hold || !car.pj) return;
    const sinT = Math.sin(car.th), cosT = Math.cos(car.th), pj = car.pj, dot = pj.lx * cosT - pj.lz * sinT, a = -9.81 * Track.slopeAt(pj.s) * dot;
    car.vx += a * sinT * h; car.vz += a * cosT * h;
    const b = Track.bumpAt(pj.s), v = Math.hypot(car.vx, car.vz);
    if (b > 0.02 && v > 15) {
      const k = b * Math.min(1, v / 50); car.w += (hash2((pj.s * 7) | 0, car.idx || 0) - 0.5) * k * 3.2 * h * 10;
      if (typeof Game !== 'undefined' && car === Game.player && typeof ChaseCam !== 'undefined') ChaseCam.shake = Math.max(ChaseCam.shake, k * 1.6);
    }
  };
}
/* distance (vers l'extérieur de la ligne droite des stands) où poser un rivage : au-delà de TOUTE la piste, + marge.
   Avant : mur + 70 m, et sur un tracé libre (éditeur) la mer pouvait recouvrir un autre bout de la piste */
function shoreDist(f, margin) {
  let d = -Track.wallLat; const o = {};
  for (let s = 0; s < Track.total; s += 6) { Track.frame(s, o); d = Math.max(d, -((o.x - f.x) * f.lx + (o.z - f.z) * f.lz) - Track.wallLat); }
  return d + margin;
}
/* tout le décor du circuit suit la hauteur de la piste (et retombe doucement au niveau du sol au loin) */
let DECOR_LIFT = null;
/* hauteur du décor posé au sol en (x, z) : 0 sans relief */
function decorLift(x, z) { return (Track.hasRelief || hasTerrain()) && DECOR_LIFT && DECOR_LIFT.def === Track.def ? DECOR_LIFT.lift(x, z) : 0; }
/* sol en relief construit pour la piste en cours (désert, montagne, forêt… même avec un relief « Plat » dans l'éditeur) :
   avant, sans relief de piste, le décor n'était jamais posé dessus (cactus et sapins enterrés dans les pentes) */
function hasTerrain() { return typeof TERRAIN !== 'undefined' && !!TERRAIN && TERRAIN.def === Track.def; }
function liftWorld(parent) {
  const pj = { s: 0, lat: 0, th: 0, lx: 0, lz: 0, bank: 0 }, HW = Track.HW, T = new THREE.Matrix4();
  const fall = (lat, s) => { const a = Math.abs(lat) - (HW + 14) - (s == null ? 0 : Barriers.depth(s, lat)); return a <= 0 ? 1 : 1 - smooth01(a / 90); };          // comme le terrain (05h-tracks3.js)
  // loin de la piste, le décor se pose sur le vrai sol en relief (vallée, épingles) ; près de la piste, il suit la hauteur de la route
  // (avant : tout suivait la route, et des tribunes ou des sapins flottaient à 10 m au-dessus du terrain)
  const terr = typeof TERRAIN !== 'undefined' && TERRAIN && TERRAIN.def === Track.def;
  /* les stands restent à la hauteur de la piste : avant, le sol des boxes descendait vers le terrain (jusqu'à 24 cm au désert),
     les voitures arrêtées y flottaient et les marquages passaient sous l'asphalte */
  const pitZone = terr && typeof pitFootprint === 'function' ? pitFootprint() : null;
  const cache = new Map(), at = (ix, iz) => { const key = ix * 100003 + iz; let v = cache.get(key); if (v === undefined) { Track.project(ix * 2, iz * 2, pj, pj.s); v = Track.reliefAt(pj.s) * fall(pj.lat, pj.s);          // le pont est monté à part (05l-ponts.js)
    if (terr && !(pitZone && pitZone(ix * 2, iz * 2))) { const w = smooth01((Math.abs(pj.lat) - (HW + 10)) / 12); if (w > 0) v = v * (1 - w) + groundAt(ix * 2, iz * 2) * w; }
    cache.set(key, v); } return v; };
  const lift = (x, z) => { const gx = x * 0.5, gz = z * 0.5, ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;          // grille de 2 m, interpolée (pas de marches)
    return (at(ix, iz) * (1 - fx) + at(ix + 1, iz) * fx) * (1 - fz) + (at(ix, iz + 1) * (1 - fx) + at(ix + 1, iz + 1) * fx) * fz; };
  DECOR_LIFT = { def: Track.def, lift };          // gardé pour le décor ajouté après coup (touffes d'herbe, drapeaux…)
  parent.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.userData.noLift) return;
    const g = o.geometry;
    if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, T); const e = T.elements; e[13] += lift(e[12], e[14]); o.setMatrixAt(i, T); } o.instanceMatrix.needsUpdate = true; if (o.boundingSphere) o.computeBoundingSphere(); return; }
    if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius > 2500) return;          // sol, mer, plage
    const placed = o.position.lengthSq() > 1e-6 || o.rotation.x || o.rotation.y || o.rotation.z;
    if (placed) { o.position.y += lift(o.position.x, o.position.z); return; }
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + lift(p.getX(i), p.getZ(i)));
    p.needsUpdate = true; if (g.attributes.normal && !g.index) g.computeVertexNormals(); g.computeBoundingSphere();
  });
}

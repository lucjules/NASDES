'use strict';
/* =====================================================================
   5h. NOUVELLES CATÉGORIES (OVALIA 3 · lot 4) : Karting, Rallycross, Formule électrique, Midgets, Legends, Super-modifieds, Drift
   et les catégories « fun » (derby de démolition, tondeuses à gazon, camions monstres), avec leurs silhouettes et leurs pistes.
   ===================================================================== */
Object.assign(TRACKS, {
  kart1: { id: 'kart1', aiR: 14, name: 'Kart Arena', width: 12, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 3, infield: 12, lapEst: 29, lapCat: 'kart', speedGoal: 30, noLake: true, theme: 'kart',
    segs: [['S', 225], ['A', 90, 21, 0], ['S', 113.97], ['A', 90, 27, 0], ['S', 109.506], ['A', -40, 21, 0], ['A', 80, 21, 0], ['A', -40, 21, 0], ['S', 45], ['A', 90, 18, 0], ['S', 75], ['A', -60, 22.5, 0], ['A', 60, 22.5, 0], ['A', 90, 30, 0]] },
  rx1: { id: 'rx1', aiR: 14, name: 'Rallycross Park', width: 14, bankDeg: 0, bankRamp: 1, apron: 9, apronOuter: 3, wallGap: 3, infield: 16, lapEst: 30, lapCat: 'rx', speedGoal: 42, noLake: true, theme: 'rx',
    mixed: [[0.3, 0.78]], joker: { u0: 0.12, u1: 0.22 }, bumps: [[0.45, 0.14], [0.6, 0.18]],
    segs: [['S', 250], ['A', 120, 35, 0], ['S', 235.566], ['A', -60, 40, 0], ['A', 180, 30, 0], ['S', 299.075], ['A', 120, 45, 0]] },
  lawn: { id: 'lawn', aiR: 14, name: 'Pelouse du Comté', width: 10, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 2, infield: 10, lapEst: 18, lapCat: 'mower', speedGoal: 18, surface: 'dirt', gripK: 0.8, asph: [0x4f9a3e, 0x4a9339], noLake: true, theme: 'fair',
    segs: [['S', 90], ['A', 180, 28, 0], ['S', 90], ['A', 180, 28, 0]] }
});
TRACK_ORDER.push('kart1', 'rx1', 'lawn');
/* surface mixte (rallycross) : portions de terre, en fraction du tour depuis la ligne */
Track.dirtAt = (s) => { const m = Track.def && Track.def.mixed; if (!m) return !!Track.dirt; const w = Track.wrap(s); return m.some(([a, b]) => w >= Track.sOfU(a) && w <= Track.sOfU(b)); };

DISCIPLINES.push(
  { id: 'kart', name: 'Karting', desc: 'Petits, légers et nerveux : la porte d\'entrée de la course.', tracks: ['kart1', 'paper', 'fnight', 'roads'], body: 'kart', field: 30, dmgK: 0.5,
    k: { vMax: 0.45, accel: 1.0, grip: 1.35, brake: 1.3, mass: -1330, draft: 0.3, wear: 0.8 } },
  { id: 'rx', name: 'Rallycross', desc: 'Terre et asphalte mêlés, départs à 6, tour joker obligatoire.', tracks: ['rx1', 'dirt', 'eight', 'dirtlong'], body: 'rx', start: 'standing', field: 6, joker: true,
    k: { vMax: 0.86, accel: 1.4, grip: 1.05, brake: 1.15, mass: -200, draft: 0.4, wear: 1.1, dirt: 1.3 } },
  { id: 'fe', name: 'Formule électrique', desc: 'Silencieuse et rapide : gère ta batterie, déclenche le mode attaque au bon moment.', tracks: ['city', 'roads', 'rovalin', 'corniche'], body: 'fe', start: 'standing', energy: true,
    k: { vMax: 1.12, accel: 1.35, grip: 1.4, brake: 1.45, mass: -350, draft: 0.7, wear: 0.9 } },
  { id: 'midget', name: 'Midgets', desc: 'Minuscules monoplaces de terre, très puissantes pour leur poids.', tracks: ['dirt', 'dirtlong', 'short', 'fnight'], body: 'midget', field: 24,
    k: { vMax: 0.82, accel: 1.3, grip: 1.1, brake: 1.0, mass: -1000, draft: 0.5, wear: 1.1, dirt: 1.25 } },
  { id: 'legends', name: 'Legends', desc: 'Répliques de voitures des années 30 sur ovales courts : du contact et des sourires.', tracks: ['short', 'fnight', 'paper', 'oldcon'], body: 'legends',
    k: { vMax: 0.62, accel: 0.95, grip: 0.95, brake: 0.9, mass: -880, draft: 0.9, wear: 1.0 } },
  { id: 'smod', name: 'Super-modifieds', desc: 'Aileron géant décalé, moteur énorme : les plus folles des ovales.', tracks: ['short', 'inter', 'oldcon', 'fnight'], body: 'smod',
    k: { vMax: 1.05, accel: 1.4, grip: 1.2, brake: 1.05, mass: -700, draft: 0.6, wear: 1.2 } },
  { id: 'drift', name: 'Drift', desc: 'Ce qui compte, c\'est la glisse : angle, vitesse, enchaînements. Le classement se fait aux points.', tracks: ['roads', 'vallon', 'road', 'city', 'corniche'], body: 'drift', start: 'standing', scoring: 'drift',
    k: { vMax: 0.95, accel: 1.2, grip: 0.82, brake: 1.1, mass: -150, draft: 0.6, wear: 1.5 } },
  { id: 'derby', name: 'Derby de démolition', desc: 'Une arène, 3 minutes au plus : percute les autres, le dernier qui roule gagne.', tracks: ['eight', 'lawn', 'dirt'], body: 'derby', fun: true, dmgK: 2.2, field: 20,
    k: { vMax: 0.7, accel: 0.6, grip: 0.9, brake: 0.9, mass: 300, draft: 1, wear: 1 } },
  { id: 'mower', name: 'Tondeuses à gazon', desc: 'Des tondeuses autoportées, de l\'herbe et beaucoup de sérieux.', tracks: ['lawn', 'short', 'kart1'], body: 'mower', fun: true, field: 16,
    k: { vMax: 0.3, accel: 0.55, grip: 1.0, brake: 0.9, mass: -1240, draft: 0.2, wear: 0.5 } },
  { id: 'monster', name: 'Camions monstres', desc: 'Roues géantes et bosses : ça saute et ça rebondit.', tracks: ['dirtlong', 'dirt', 'eight', 'rx1'], body: 'monster', fun: true, field: 12,
    k: { vMax: 0.5, accel: 0.8, grip: 0.95, brake: 0.85, mass: 1200, draft: 0.3, wear: 0.8, dirt: 1.25 } }
);
for (const D of DISCIPLINES) DISC[D.id] = D;

CFG.career.venues.push(
  { id: 'kartcup', name: 'Kart Arena Cup', track: 'kart1', laps: 12, sky: 'day', weather: { rainP: 0.2, windMax: 3, temp: 22 }, grip: 1, wear: 1, mist: 1, pay: 1, pts: 1, note: 'Karting · enchaînements serrés' },
  { id: 'fkart', name: 'Kart Grand Final', track: 'kart1', laps: 16, sky: 'dusk', weather: { rainP: 0.2, windMax: 3, temp: 21 }, grip: 1, wear: 1.1, mist: 1.1, pay: 1.4, pts: 1.5, note: 'Finale · points ×1,5' },
  { id: 'rxpark', name: 'Rallycross Park', track: 'rx1', laps: 6, sky: 'grey', weather: { rainP: 0.4, windMax: 5, temp: 15 }, grip: 1, wear: 1, mist: 1.1, pay: 1, pts: 1, note: 'Terre et asphalte · tour joker obligatoire' },
  { id: 'frx', name: 'Rallycross Supercup', track: 'rx1', laps: 8, sky: 'dusk', weather: { rainP: 0.4, windMax: 5, temp: 14 }, grip: 1, wear: 1.1, mist: 1.1, pay: 1.4, pts: 1.5, note: 'Finale · points ×1,5 · tour joker' },
  { id: 'ffe', name: 'E-Prix de la Ville Lumière', track: 'city', laps: 10, sky: 'night', weather: { rainP: 0.2, windMax: 3, temp: 20 }, grip: 1, wear: 1, mist: 1, pay: 1.4, pts: 1.5, note: 'Finale électrique de nuit · points ×1,5', tone: 'night' },
  { id: 'fdrift', name: 'Drift Masters du Vallon', track: 'vallon', laps: 4, sky: 'golden', weather: { rainP: 0.1, windMax: 3, temp: 23 }, grip: 1, wear: 1, mist: 1, pay: 1.4, pts: 1.5, note: 'Finale de drift · points ×1,5' }
);

/* ---------- silhouettes ---------- */
function cats2Body(kind, bodyHex, accentHex, lv) {
  lv = lv || {}; const mo = Modeles.build(kind, bodyHex, accentHex, lv); if (mo) return mo;          // un autre modèle de la catégorie (05s-modeles.js)
  const body = rgb(bodyHex), acc = rgb(accentHex), dark = [0.07, 0.08, 0.1], glass = [0.13, 0.19, 0.27], tire = [0.05, 0.05, 0.06], flank = [0.1, 0.1, 0.12], chrome = [0.82, 0.84, 0.88], skin = [0.93, 0.76, 0.62];
  const hub = lv.rim === -1 ? acc : lv.rim != null ? rgb(lv.rim) : [0.62, 0.65, 0.7], B = new GeoBuilder(), M = new THREE.Matrix4(), S = new THREE.Matrix4(), LITE = [1, 0.95, 0.7], TAIL = [1, 0.15, 0.15];
  const box = (w, h, l, x, y, z, col, mask, part) => B.addGeo(mask ? lodBox(w, h, l, 'shell', 0.1) : new THREE.BoxGeometry(w, h, l), M.makeTranslation(x, y, z), typeof col === 'function' ? col : () => col, mask ? 1 : 0, part);
  const wheel = (x, z, r, w, fl) => {          // fl (lot 9) : jante presque à fleur du pneu (2 cm au lieu de 8), pour les monoplaces à leur largeur réelle
    S.makeScale(w / 0.34, r / 0.33, r / 0.33).premultiply(M.makeTranslation(x, r, z)); B.addGeo(wheelG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? flank : tire), 0);
    const rx = x + Math.sign(x) * (w / 2 - 0.17); S.makeScale(1, r / 0.33, r / 0.33).premultiply(M.makeTranslation(rx, r, z)); B.addGeo(rimG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 && CarLOD.lv < 3 ? hub : dark), 0);
    rimSpokes(B, M, rx + Math.sign(x) * 0.185, r, z, r * 0.6, hub); WHEEL_LOG.push({ x: rx + Math.sign(x) * 0.16, y: r, z, r: r * 0.52, xi: x - Math.sign(x) * w / 2 }); CarFinish.tyreBand(B, x + Math.sign(x) * w / 2, r, z);
  };
  const head = (x, y, z, s) => { HEAD_LOG = [x, y, z]; if (CarLOD.park) return; const hcol = helmCol(acc), H = new THREE.Matrix4().makeScale(s, s, s).premultiply(new THREE.Matrix4().makeTranslation(x, y, z)); B.addGeo(new THREE.SphereGeometry(0.16, CarLOD.lv >= 2 ? 10 : 6, CarLOD.lv >= 2 ? 8 : 4), H, (cx, cy, cz, nx, ny, nz) => (nz > 0.45 && Math.abs(ny) < 0.45 ? dark : hcol), 0); };
  const side = (a, b) => bodyColorFn(lv.pat || 'stripe', body, acc, dark, a, b);
  const shell = (w, h, l, x, y, z, r, col, kind2, fn) => { const g = lodBox(w, h, l, kind2 || 'body', r); if (fn) deform(g, fn); B.addGeo(g, M.makeTranslation(x, y, z), col); };
  if (kind === 'kart') {          // kart aux vraies proportions (1,85 × 1,40 m, empattement 1,05 m) : châssis tubulaire au ras du sol, nez, pontons,
    // pilote assis à l'air libre, moteur à sa droite (pas derrière), échappement et silencieux derrière le siège ; pas de feux stop
    const steel = [0.55, 0.57, 0.6], suit = suitCol(acc);
    const kw = (x, z, r, w) => {                                   // petite roue : jante aussi large que le pneu
      S.makeScale(w / 0.34, r / 0.33, r / 0.33).premultiply(M.makeTranslation(x, r, z)); B.addGeo(wheelG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? flank : tire), 0);
      S.makeScale((w + 0.02) / 0.36, r * 0.62 / 0.2, r * 0.62 / 0.2).premultiply(M.makeTranslation(x, r, z)); B.addGeo(rimG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 && CarLOD.lv < 3 ? hub : dark), 0);
      WHEEL_LOG.push({ x: x + Math.sign(x) * w * 0.5, y: r, z, r: r * 0.5, w, tr: r, xi: x - Math.sign(x) * w * 0.5 });
    };
    box(0.86, 0.03, 1.15, 0, 0.055, -0.02, dark, 0);                                                   // plancher
    for (const sx of [-1, 1]) box(0.035, 0.035, 1.3, sx * 0.3, 0.085, 0, steel, 0);                    // tubes du châssis
    box(1.2, 0.045, 0.045, 0, 0.15, -0.53, steel, 0); box(0.95, 0.035, 0.035, 0, 0.14, 0.52, steel, 0); // essieux
    shell(0.9, 0.15, 0.34, 0, 0.13, 0.72, 0.06, () => body, 'shell'); box(1.0, 0.07, 0.06, 0, 0.1, 0.895, acc, 0, 2);   // nez, pare-chocs avant
    box(0.34, 0.2, 0.03, 0, 0.3, 0.46, body, 1);                                                      // panneau avant (plaque du numéro)
    for (const sx of [-1, 1]) { box(0.18, 0.12, 0.6, sx * 0.47, 0.15, -0.01, side(0.1, 0.2), 1); kw(sx * 0.52, 0.52, 0.14, 0.13); kw(sx * 0.6, -0.53, 0.15, 0.2); }
    box(1.18, 0.08, 0.08, 0, 0.16, -0.885, dark, 0, 1);                                               // pare-chocs arrière
    box(0.36, 0.3, 0.3, 0.06, 0.24, -0.31, dark, 0);                                                   // siège
    box(0.3, 0.13, 0.6, 0.06, 0.2, 0.12, suit, 0); box(0.42, 0.44, 0.24, 0.06, 0.6, -0.28, suit, 0);   // jambes vers les pédales, buste
    for (const sx of [-1, 1]) box(0.08, 0.08, 0.34, 0.06 + sx * 0.2, 0.63, -0.05, suit, 0);           // bras tendus vers le volant
    box(0.03, 0.03, 0.36, 0.06, 0.44, 0.3, steel, 0); box(0.3, 0.035, 0.035, 0.06, 0.6, 0.13, dark, 0); // colonne et volant
    head(0.06, 1.0, -0.27, 1);
    box(0.2, 0.22, 0.26, -0.37, 0.24, -0.35, steel, 0);                                                // moteur (carter), à droite du pilote
    for (let k = 0; k < 4; k++) box(0.24, 0.022, 0.2, -0.37, 0.38 + k * 0.04, -0.35, dark, 0);         // cylindre à ailettes
    box(0.16, 0.14, 0.2, -0.37, 0.3, -0.07, dark, 0);                                                  // boîte à air
    box(0.04, 0.12, 0.3, -0.49, 0.17, -0.47, dark, 0);                                                 // carter de chaîne
    B.addGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 8).rotateX(Math.PI / 2), M.makeTranslation(-0.38, 0.44, -0.6), () => steel, 0);   // tube d'échappement
    B.addGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 10).rotateZ(Math.PI / 2), M.makeTranslation(-0.2, 0.44, -0.78), () => steel, 0);  // silencieux
  } else if (kind === 'rx') {                                     // rallycross : petite traction haute, grand becquet, bavettes
    shell(1.88, 0.68, 4.0, 0, 0.66, 0, 0.2, side(0.48, 0.7), 'body', (p) => { if (p.z > 1.0) { const t = Math.min((p.z - 1) / 1.0, 1); p.y -= yDrop(p.y, 0.34, 0.16, 0) * t; } });
    shell(1.55, 0.56, 2.0, 0, 1.28, -0.45, 0.14, (cx, cy, cz, nx, ny) => (ny > 0.6 ? body : ny < -0.5 ? dark : glass), 'cab', (p) => { if (p.y > 0) { p.x *= 0.85; if (p.z > 0) p.z -= 0.55 * (p.z / 1.0); } });
    box(1.6, 0.06, 0.5, 0, 1.6, -1.5, acc, 0, 1); for (const sx of [-1, 1]) box(0.05, 0.25, 0.5, sx * 0.8, 1.5, -1.5, acc, 0, 1);
    box(0.5, 0.12, 0.5, 0, 1.6, 0.2, dark, 0); box(1.9, 0.1, 0.3, 0, 0.25, 2.05, dark, 0, 2);
    for (const sx of [-1, 1]) { wheel(sx * 0.8, 1.3, 0.34, 0.34); wheel(sx * 0.8, -1.25, 0.34, 0.34); /* R14 : voies resserrées, roues sous la caisse */ box(0.36, 0.35, 0.04, sx * 0.84, 0.28, -1.72, dark, 0); box(0.2, 0.1, 0.1, sx * 0.82, 1.05, 0.35, dark, 0, sx > 0 ? 3 : 4); box(0.3, 0.14, 0.06, sx * 0.6, 0.72, 2.02, LITE, 0); box(0.3, 0.12, 0.06, sx * 0.62, 0.86, -2.02, TAIL, 0); }
    helmet(B, 0.35, 1.2, -0.45, 1, acc);
  } else if (kind === 'fe') {                                     // formule électrique : nez bas, ailes au-dessus des roues arrière, aileron arrière bas
    /* lot 9 : à la taille de la fiche (5,0 × 1,7 m, empattement 2,97 m ; 05m-reel.js) ; avant : 4,92 × 2,54 m, carénages hors des roues */
    shell(0.78, 0.42, 4.7, 0, 0.36, 0.1, 0.16, side(0.26, 0.42), 'body', (p) => { if (p.z > 0.4) { const t = Math.min((p.z - 0.4) / 1.95, 1); p.y -= yDrop(p.y, 0.21, 0.18, -0.06) * t; p.x *= 1 - 0.55 * t; } if (p.z < -1.3) { const t = Math.min((-p.z - 1.3) / 1.05, 1); p.x *= 1 - 0.3 * t; } });
    for (const sx of [-1, 1]) {
      box(0.42, 0.3, 1.5, sx * 0.52, 0.32, -0.35, (cx, cy, cz, nx, ny) => (ny > 0.5 ? body : ny < -0.5 ? dark : acc), 1);          // pontons
      box(0.3, 0.06, 0.86, sx * 0.66, 0.74, -1.4, acc, 0, 1); box(0.3, 0.26, 0.06, sx * 0.66, 0.6, -1.83, acc, 0, 1);              // aile au-dessus de la roue arrière, qui retombe derrière
    }
    box(0.44, 0.05, 0.75, 0, 0.6, -0.05, dark, 0); CarFinish.halo(B, 0, 0.03);          // halo des Grand Prix (avant : arceau en boîtes, sans pilier)
    box(1.6, 0.04, 0.4, 0, 0.1, 2.35, acc, 0, 2); for (const sx of [-1, 1]) box(0.04, 0.16, 0.42, sx * 0.8, 0.14, 2.33, dark, 0, 2);
    box(1.2, 0.05, 0.32, 0, 0.82, -2.32, acc, 0, 1); for (const sx of [-1, 1]) box(0.04, 0.3, 0.4, sx * 0.6, 0.74, -2.3, acc, 0, 1);
    for (const sx of [-1, 1]) { wheel(sx * 0.675, 1.62, 0.33, 0.27, 1); wheel(sx * 0.66, -1.35, 0.34, 0.3, 1); }
    head(0, 0.72, -0.15, 0.88);
  } else if (kind === 'midget') {                                 // midget : toute petite monoplace de terre avec arceau
    /* lot 10 : à la taille de la fiche ; R14 : fiche revérifiée (3,05 × 1,65 m, empattement 1,9 m, règlement de la série nationale) ; avant : 3,3 × 1,9 m, empattement 2,1 m */
    box(0.8, 0.5, 2.4, 0, 0.6, 0, side(0.5, 0.68), 1); box(0.6, 0.3, 0.5, 0, 0.55, 1.35, body, 1);
    for (const sx of [-1, 1]) for (const sz of [0.2, -0.55]) box(0.05, 0.6, 0.05, sx * 0.38, 1.15, sz, dark, 0); box(0.84, 0.05, 0.85, 0, 1.45, -0.17, body, 0);
    for (const sx of [-1, 1]) { wheel(sx * 0.64, 0.98, 0.3, 0.26, 1); wheel(sx * 0.62, -0.92, 0.4, 0.42, 1); box(0.06, 0.06, 1.0, sx * 0.52, 0.4, 0.03, chrome, 0); }
    box(0.5, 0.2, 0.3, 0, 0.6, -1.3, dark, 0, 1); head(0, 1.05, -0.2, 0.95);
  } else if (kind === 'legends') {                                // legends : petit coupé des années 30, ailes rondes, calandre chromée
    /* lot 8 : à la taille de la fiche ; R14 : fiche revérifiée (3,2 × 1,55 m, empattement 1,85 m) ; avant : 3,4 m, empattement 2,2 m */
    shell(1.1, 0.6, 3.1, 0, 0.62, 0, 0.24, side(0.5, 0.66), 'body');
    shell(0.92, 0.6, 1.3, 0, 1.2, -0.35, 0.14, (cx, cy, cz, nx, ny) => (ny > 0.6 ? body : ny < -0.5 ? dark : glass), 'cab');
    for (const sx of [-1, 1]) for (const sz of [0.93, -0.93]) { const g = lodBox(0.36, 0.34, 1.0, 'shell', 0.15); B.addGeo(g, M.makeTranslation(sx * 0.56, 0.72, sz), () => acc, 1); }
    box(0.62, 0.4, 0.06, 0, 0.66, 1.56, chrome, 0, 2);
    for (const sx of [-1, 1]) { wheel(sx * 0.55, 0.93, 0.3, 0.22); wheel(sx * 0.55, -0.93, 0.3, 0.24); box(0.2, 0.2, 0.06, sx * 0.36, 0.85, 1.56, LITE, 0); box(0.12, 0.1, 0.05, sx * 0.4, 0.7, -1.56, TAIL, 0); }
    helmet(B, 0.2, 1.15, -0.35, 0.95, acc);
  } else if (kind === 'smod') {                                   // super-modified : aileron géant décalé à gauche, moteur à l'air
    /* lot 10 : à la taille de la fiche (4,0 × 2,1 m, empattement 2,6 m ; 05m-reel.js) ; avant : 4,10 × 2,60 m (aileron de 1,9 m décalé de 35 cm, jantes hors des pneus) */
    box(1.0, 0.55, 3.5, 0, 0.62, -0.05, side(0.55, 0.72), 1); box(0.7, 0.32, 0.7, 0, 0.52, 1.75, body, 1);
    box(0.44, 0.26, 0.9, -0.3, 0.87, 0.9, dark, 0); for (const sx of [-1, 1]) box(0.08, 0.08, 0.7, -0.3 + sx * 0.26, 0.95, 0.85, chrome, 0);          // moteur décalé à gauche, pilote un peu à droite, sommet 20 cm sous les yeux (avant : moteur au milieu et à hauteur des yeux, il bouchait la vue cockpit)
    box(1.5, 0.06, 1.7, -0.25, 2.15, -0.6, acc, 0, 1); for (const sx of [-1, 1]) box(0.05, 0.9, 1.7, -0.25 + sx * 0.75, 1.75, -0.6, acc, 0, 1);
    for (const sx of [-1, 1]) { wheel(sx * 0.84, 1.25, 0.36, 0.3, 1); wheel(sx * 0.76, -1.35, 0.44, 0.5, 1); }
    head(0.1, 1.15, -0.55, 1);
  } else if (kind === 'drift') {                                  // drift : coupé de série élargi, grand aileron
    /* audit 8 (lot F, § 2.15) : un coupé de série à trois volumes (capot, habitacle, malle) : caisse de série de 1,72 m (avant 1,86),
       lunette arrière plus droite qui s'arrête sur une vraie malle, custodes à la couleur de la caisse ; élargisseurs d'ailes noirs
       rapportés en arc autour de chaque roue (1,98 m hors tout ; avant, quatre pavés de couleur), bas de caisse, aileron sur mâts
       posés sur la malle. Avant : la caisse en coin des GT, un peu plus étroite. */
    let gb = lodBox(1.72, 0.6, 4.4, 'body', 0.12); deform(gb, (p) => { if (p.z > 1.3) { const t = Math.min((p.z - 1.3) / 0.9, 1); p.y -= yDrop(p.y, 0.3, 0.15, 0.03) * t; } if (p.z < -1.25 && p.y > 0) p.y += 0.04 * Math.min((-1.25 - p.z) / 0.5, 1); });
    const top = (x, z) => 0.45 + topAt(gb, x, z);
    B.addGeo(gb, M.makeTranslation(0, 0.45, 0), side(0.34, 0.54));          // caisse rabaissée : 15 cm du sol (avant 26)
    shell(1.36, 0.4, 1.8, 0, 0.95, -0.3, 0.1, (cx, cy, cz, nx, ny) => (ny > 0.6 ? body : ny < -0.5 ? dark : cz < -0.75 && Math.abs(nx) > 0.5 ? body : glass), 'cab', (p) => { const k = (p.y + 0.2) / 0.4; p.x *= 1 - 0.24 * k; if (p.z > 0) p.z -= 0.62 * k * (p.z / 0.9); else p.z += 0.3 * k * (-p.z / 0.9); });          // pavillon bas de coupé (1,15 m), vitres très rentrées
    /* élargisseurs : un arc autour de chaque roue, de 0,81 à 0,99 m du milieu, de 37 à 47 cm de l'axe de la roue, sur ± 72° */
    for (const sx of [-1, 1]) for (const sz of [1.35, -1.35]) { const fl = new THREE.BoxGeometry(0.18, 1, 1, 1, 1, CarLOD.lv >= 2 ? 10 : 6); deform(fl, (p) => { const th = p.z * 2.5, r = 0.37 + 0.1 * (p.y + 0.5); p.x = sx * 0.9 + p.x; p.y = 0.33 + r * Math.cos(th); p.z = sz + r * Math.sin(th); }); B.addGeo(fl, M.identity(), () => dark, 1); }
    for (const sx of [-1, 1]) { box(0.06, 0.1, 1.7, sx * 0.87, 0.18, 0, dark, 0); const yb = top(sx * 0.55, -2.0) - 0.01; box(0.05, 1.22 - yb, 0.12, sx * 0.55, (1.22 + yb) / 2, -2.0, dark, 0, 1); }          // bas de caisse ; mâts posés sur la malle (avant : 5 cm au-dessus)
    box(1.9, 0.06, 0.4, 0, 1.25, -2.05, acc, 0, 1);
    box(1.8, 0.06, 0.3, 0, 0.18, 2.2, dark, 0, 2);
    for (const sx of [-1, 1]) { wheel(sx * 0.8, 1.35, 0.33, 0.36); wheel(sx * 0.78, -1.35, 0.33, 0.4); /* R14 : voies resserrées, roues sous la caisse */ box(0.2, 0.1, 0.1, sx * 0.76, 0.88, 0.4, dark, 0, sx > 0 ? 3 : 4); box(0.42, 0.08, 0.06, sx * 0.55, 0.56, 2.21, LITE, 0); box(0.42, 0.1, 0.06, sx * 0.55, 0.66, -2.21, TAIL, 0); }
    helmet(B, 0.35, 0.92, -0.32, 0.95, acc);
  } else if (kind === 'derby') {                                  // derby : grosse berline cabossée, vitres retirées, pare-chocs renforcés
    shell(2.0, 0.72, 5.0, 0, 0.62, 0, 0.12, side(0.4, 0.66), 'body', (p) => { const h = hash2(Math.round(p.x * 7 + 50), Math.round(p.z * 5 + p.y * 9 + 50)); if (p.y > 0 || Math.abs(p.x) > 0.9) { p.y -= h * 0.08; p.x *= 1 - h * 0.04; } });
    shell(1.7, 0.6, 2.4, 0, 1.25, -0.3, 0.1, (cx, cy, cz, nx, ny) => (ny > 0.6 ? body : dark), 'cab');
    box(2.1, 0.3, 0.3, 0, 0.45, 2.55, chrome, 0, 2); box(2.1, 0.3, 0.3, 0, 0.45, -2.55, chrome, 0);
    for (const sx of [-1, 1]) { wheel(sx * 0.86, 1.6, 0.34, 0.32); wheel(sx * 0.86, -1.6, 0.34, 0.32); /* R14 : roues sous la caisse */ box(0.3, 0.2, 0.05, sx * 0.62, 0.72, 2.51, LITE, 0); }
    helmet(B, 0.42, 1.2, -0.3, 1, acc);
  } else if (kind === 'mower') {                                  // tondeuse autoportée : capot, siège, pilote, plateau de coupe
    shell(1.0, 0.55, 1.3, 0, 0.62, 0.55, 0.14, side(0.5, 0.72), 'body');
    box(1.12, 0.16, 1.0, 0, 0.22, 0.1, dark, 0); box(0.7, 0.18, 0.6, 0, 0.7, -0.5, dark, 0); box(0.7, 0.6, 0.1, 0, 1.0, -0.78, dark, 0);          // refonte R14 : plateau et voies resserrés à 1,25 m hors tout (fiche REAL ; avant 1,58 m)
    if (!CarLOD.park) box(0.5, 0.55, 0.36, 0, 1.12, -0.5, acc, 0); B.addGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 12).rotateX(-0.9), M.makeTranslation(0, 1.08, 0.05), () => dark, 0);
    for (const sx of [-1, 1]) { wheel(sx * 0.38, 0.75, 0.2, 0.18); wheel(sx * 0.46, -0.55, 0.34, 0.3); }
    const H = new THREE.Matrix4().makeTranslation(0, 1.55, -0.48); HEAD_LOG = [0, 1.55, -0.48]; if (!CarLOD.park) { B.addGeo(new THREE.SphereGeometry(0.15, 8, 6), H, () => skin, 0); box(0.36, 0.1, 0.36, 0, 1.68, -0.48, acc, 0); }      // visage et casquette
  } else {                                                        // camion monstre : roues géantes, châssis haut, pick-up perché
    for (const sx of [-1, 1]) for (const sz of [1.6, -1.6]) wheel(sx * 1.3, sz, 0.95, 0.8);
    box(1.6, 0.25, 4.2, 0, 1.15, 0, dark, 0); for (const sx of [-1, 1]) for (const sz of [1.6, -1.6]) box(0.12, 0.9, 0.12, sx * 0.7, 1.55, sz, chrome, 0);
    shell(2.3, 0.8, 4.6, 0, 2.15, 0, 0.18, side(1.95, 2.3), 'body');
    shell(1.9, 0.72, 1.6, 0, 2.9, 0.15, 0.14, (cx, cy, cz, nx, ny, nz) => (ny > 0.6 ? body : nz > 0.5 || Math.abs(nx) > 0.5 ? glass : dark), 'cab');
    box(2.2, 0.1, 0.4, 0, 2.55, -2.35, acc, 0, 1); for (const sx of [-1, 1]) { box(0.3, 0.16, 0.06, sx * 0.7, 2.25, 2.32, LITE, 0); box(0.4, 0.14, 0.06, sx * 0.8, 2.3, -2.32, TAIL, 0); }
    helmet(B, 0.4, 2.86, 0.15, 1, acc);          // 1 cm plus haut : les gants ne touchent plus le plancher de la cabine (deux faces à 2 mm)
  }
  return B.build();
}
Object.assign(NEW_BODIES, { kart: { sx: 0.565, y: 0.15, top: 0.21, sc: 0.2, tz: 0.72, tsc: 0.3 }, rx: { sx: 0.95, y: 0.62, top: 1.57 }, fe: { sx: 0.4, y: 0.4, top: 0.62 }, midget: { sx: 0.41, y: 0.62, top: 1.48 }, legends: { sx: 0.56, y: 0.6, top: 1.51 }, smod: { sx: 0.51, y: 0.64, top: 2.19 }, drift: { sx: 0.86, y: 0.46, top: 1.17, sc: 0.85 }, derby: { sx: 1.01, y: 0.62, top: 1.56 }, mower: { sx: 0.51, y: 0.62, top: 0.9 }, tour: { sx: 0.92, y: 0.6, top: 1.42, tsc: 0.85, tz: -0.4 }, heavy: { sx: 1.2, y: 1.42, top: 2.62 }, monster: { sx: 1.16, y: 2.1, top: 3.27 } });
{
  const K2 = ['kart', 'rx', 'fe', 'midget', 'legends', 'smod', 'drift', 'derby', 'mower', 'monster'];
  const bb = buildBody; buildBody = function (kind, bodyHex, accentHex, lv) { return K2.includes(kind) ? cats2Body(kind, bodyHex, accentHex, lv) : bb(kind, bodyHex, accentHex, lv); };
}

/* ---------- décor : karting (piles de pneus), rallycross (balisage du tour joker) ---------- */
{
  const bt = buildTheme; buildTheme = function (B, S, parent) {
    const th = Track.def.theme; if (th !== 'kart' && th !== 'rx') return bt(B, S, parent);
    if (S.level < 0) return;
    const { N, ds, pt, M } = S, TY = rgb(0x1a1c20), TYW = rgb(0xe8e8e8), CONE = rgb(0xff7a1a), WH = rgb(0xf2f4f7), cyl = new THREE.CylinderGeometry(0.36, 0.36, 0.27, 8), cone = new THREE.ConeGeometry(0.22, 0.6, 8);
    if (th === 'kart') return;                                                    // piles de pneus : solides, posées par 04g-barriers.js
    const J = Track.def.joker; if (!J) return;
    const s0 = Track.sOfU(J.u0), f = {};
    Cones.joker();                                                                // cônes que l'on peut renverser (04g-barriers.js)
    Track.frame(s0 - 8, f); const lat = Track.HW + 4.5; B.addGeo(new THREE.BoxGeometry(0.2, 2.2, 0.2), M.makeTranslation(f.x + f.lx * lat, 1.1, f.z + f.lz * lat), () => WH, 0);
    B.addGeo(new THREE.BoxGeometry(2.6, 1.0, 0.1), M.makeTranslation(f.x + f.lx * lat, 2.5, f.z + f.lz * lat), () => CONE, 0);
  };
}
/* départs (OVALIA 4) : karting en file indienne, catégories de fête au drapeau */
DISC.kart.start = 'single'; DISC.mower.start = 'flag'; DISC.derby.start = 'flag'; DISC.monster.start = 'flag';

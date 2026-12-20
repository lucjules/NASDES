'use strict';
/* =====================================================================
   5e. DISCIPLINES ET CARROSSERIES : stock-car, camion, modified (terre), ancienne, hypercar
   Chaque discipline a ses circuits, ses caractéristiques (vitesse, adhérence, masse, aspiration) et sa silhouette.
   ===================================================================== */
const DISCIPLINES = [
  { id: 'stock', name: 'Stock-car', desc: 'La catégorie reine : aspiration, pelotons serrés, ovales et circuits routiers.', tracks: ['short', 'inter', 'super', 'tri', 'roval', 'road', 'eight'], body: 'stock',
    k: { vMax: 1, accel: 1, grip: 1, brake: 1, mass: 0, draft: 1, wear: 1 } },
  { id: 'truck', name: 'Camions', desc: 'Lourds et larges : beaucoup d\'aspiration, bagarres au contact, freinages longs.', tracks: ['short', 'inter', 'tri', 'dirt', 'eight'], body: 'truck',
    k: { vMax: 0.9, accel: 0.72, grip: 0.85, brake: 0.85, mass: 700, draft: 1.3, wear: 0.9 } },
  { id: 'dirt', name: 'Modifieds (terre)', desc: 'Légères, roues apparentes, grand aileron : faites pour glisser sur la terre battue.', tracks: ['dirt', 'short', 'eight'], body: 'mod',
    k: { vMax: 0.84, accel: 1.12, grip: 1.12, brake: 1.05, mass: -450, draft: 0.55, wear: 1.1, dirt: 1.25 } },
  { id: 'retro', name: 'Anciennes (années 70)', desc: 'Moins d\'adhérence et de freins, du chrome et du caractère : il faut les piloter.', tracks: ['short', 'inter', 'super', 'tri', 'eight'], body: 'vintage',
    k: { vMax: 0.88, accel: 0.86, grip: 0.72, brake: 0.74, mass: 150, draft: 1.1, wear: 1.15 } },
  { id: 'hyper', name: 'Hypercars', desc: 'Très rapides, énormément d\'appui et de freinage : réservées aux circuits routiers et au roval.', tracks: ['road', 'roval'], body: 'hyper',
    k: { vMax: 1.22, accel: 1.45, grip: 1.45, brake: 1.6, mass: -350, draft: 0.5, wear: 1.2 } }
];
const DISC = Object.fromEntries(DISCIPLINES.map((d) => [d.id, d]));
/* refonte R14 : séries américaines (ovales, terre, monoplaces d'ovale) : neutralisation complète sur tous les circuits (15z-incidents.js),
   « start your engines » à l'avant-course (15zzh-tele.js) */
const US_SERIES = new Set(['stock', 'truck', 'retro', 'late', 'legends', 'smod', 'dirt', 'sprint', 'midget', 'indy']);

/* appui aérodynamique par discipline (audit 6) : 0 = aucun ; les monoplaces et prototypes en ont beaucoup (voir aeroF, 05-car.js) */
const AERO_OF = { gp: 0.45, hyper: 0.4, proto: 0.32, indy: 0.3, sprint: 0.2, fe: 0.18, gt: 0.15, smod: 0.12, dirt: 0.08, stock: 0.06, truck: 0.04, late: 0.04, midget: 0.04, rx: 0.04, drift: 0.03 };
/* seuil de décrochage par discipline (audit 8, lot B) : [b0, b1, cl], dérive en degrés. En survirage, au-delà de b0 la rotation visée n'est plus
   plafonnée à 1,1 × l'adhérence : le plafond descend vers cl × l'adhérence (atteint à b1), le braquage en trop élargit la trajectoire
   (sous-virage) au lieu de faire partir l'arrière. Voitures à appui : fenêtre étroite ; GT, ovales, anciennes : de plus en plus large ;
   rien pour le karting (glisse propre au kart, 15zo-karting.js). Le drift, la terre, le rallycross, les sprint cars, les midgets et les
   engins de foire glissent exprès : l'aide de stabilité du joueur ne s'y applique pas (SLIDE_DISC). Voir stepCar (05-car.js). */
const STAB_OF = { gp: [1.5, 4, 0.95], freg: [1.5, 4, 0.95], indy: [1.5, 4, 0.95], fe: [1.5, 4, 0.95], hyper: [1.5, 4, 0.95], proto: [1.8, 4.5, 0.95], gt: [2, 5, 0.96],
  stock: [2.5, 6, 0.97], truck: [2.5, 6, 0.97], late: [3, 7, 0.97], smod: [3, 7, 0.97], legends: [3.5, 8, 0.98], retro: [3.5, 8, 0.98] };
const SLIDE_DISC = new Set(['drift', 'dirt', 'rx', 'sprint', 'midget', 'derby', 'mower', 'monster']);
/* applique la discipline aux caractéristiques d'une voiture (après le calcul de base) */
function applyDiscipline(car, d) {
  const k = (d || DISCIPLINES[0]).k, P = car.P, dirt = Track.def && Track.def.surface === 'dirt';
  P.aero = AERO_OF[(d || DISCIPLINES[0]).id] || 0; P.stab = STAB_OF[(d || DISCIPLINES[0]).id] || null; P.slide = SLIDE_DISC.has((d || DISCIPLINES[0]).id);
  P.vMax *= k.vMax; P.accel *= k.accel; P.grip *= k.grip * (dirt && k.dirt ? k.dirt : 1); P.brake *= k.brake; P.wear *= k.wear; P.draftK = (P.draftK || 1) * k.draft;
  setVehDim(car, (d || DISCIPLINES[0]).body); car.mass = Math.max(car.minMass, (car.mass || CFG.car.mass) + k.mass); car.inertia = carInertia(car);         // taille et poids réels du véhicule
}

/* ---------- silhouettes : même découpage en pièces (1 aileron, 2 lame avant, 3-4 rétroviseurs), mêmes roues ---------- */
function buildBody(kind, bodyHex, accentHex, lv) {
  lv = lv || {};
  if (!kind || kind === 'stock') return buildCarGeometry(bodyHex, accentHex, lv);
  const body = rgb(bodyHex), acc = rgb(accentHex), dark = [0.07, 0.08, 0.1], glass = [0.13, 0.19, 0.27], tire = [0.05, 0.05, 0.06], hub = lv.rim === -1 ? acc : lv.rim != null ? rgb(lv.rim) : [0.62, 0.65, 0.7], chrome = [0.82, 0.84, 0.88], flank = [0.1, 0.1, 0.12];
  const B = new GeoBuilder(), M = new THREE.Matrix4(), S = new THREE.Matrix4(), box = (w, h, l, x, y, z, col, mask, part) => B.addGeo(mask ? lodBox(w, h, l, 'shell', 0.12) : new THREE.BoxGeometry(w, h, l), M.makeTranslation(x, y, z), typeof col === 'function' ? col : () => col, mask ? 1 : 0, part);
  /* R14 : la jante affleure le pneu (1 cm en dehors ; avant 8 cm, 2 cm pour les roues apparentes) */
  const wheel = (x, z, r, w, fl) => { S.makeScale(w / 0.34, r / 0.33, r / 0.33).premultiply(M.makeTranslation(x, r, z)); B.addGeo(wheelG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? flank : tire), 0); S.makeScale(1, r / 0.33, r / 0.33).premultiply(M.makeTranslation(x + Math.sign(x) * (w / 2 - 0.17), r, z)); B.addGeo(rimG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 && CarLOD.lv < 3 ? hub : dark), 0); const rx = x + Math.sign(x) * (w / 2 - 0.17); rimSpokes(B, M, rx + Math.sign(x) * 0.185, r, z, r * 0.6, hub); WHEEL_LOG.push({ x: rx + Math.sign(x) * 0.16, y: r, z, r: r * 0.52, xi: x - Math.sign(x) * w / 2 }); CarFinish.tyreBand(B, x + Math.sign(x) * w / 2, r, z); };
  const side = bodyColorFn(lv.pat || 'stripe', body, acc, dark, kind === 'truck' ? 0.6 : kind === 'hyper' ? 0.3 : 0.45, kind === 'truck' ? 0.9 : kind === 'hyper' ? 0.5 : 0.66);
  if (kind === 'truck') {
    box(2.04, 0.95, 5.5, 0, 0.78, 0, side, 1);                                           // châssis + benne
    if (CarLOD.lv < 1) box(1.96, 0.85, 1.9, 0, 1.68, 0.55, (cx, cy, cz, nx, ny, nz) => (ny > 0.6 ? body : nz > 0.5 || Math.abs(nx) > 0.5 ? glass : dark), 1);   // cabine
    else {          // R12 : cabine au pare-brise incliné, vitres en haut seulement, portières et montants à la couleur de la caisse
      const g = lodBox(1.96, 0.85, 1.9, 'cab', 0.12); deform(g, (p) => { if (p.y > 0) { p.x *= 0.95; if (p.z > 0) p.z -= 0.42 * (p.y / 0.425) * (p.z / 0.95); } });
      B.addGeo(g, M.makeTranslation(0, 1.68, 0.55), (cx, cy, cz, nx, ny, nz) => (ny > 0.6 ? body : cy > 1.62 && (nz > 0.35 || (Math.abs(nx) > 0.5 && cz < 1.2 && cz > -0.2)) ? glass : ny < -0.5 ? dark : body), 1);
    }
    box(1.9, 0.5, 0.06, 0, 0.75, 2.76, dark, 0); box(1.9, 0.12, 0.3, 0, 0.3, 2.7, dark, 0, 2);
    if (CarLOD.lv >= 1) {          // R12 : calandre chromée, pare-chocs, couvre-benne et hayon, ailes élargies, montants de pare-brise, déflecteur
      for (let k = 0; k < 4; k++) box(1.3, 0.035, 0.03, 0, 0.6 + k * 0.1, 2.79, chrome, 0);
      box(2.0, 0.16, 0.12, 0, 0.42, 2.8, dark, 0, 2); box(1.96, 0.02, 2.2, 0, 1.265, -1.45, dark, 0); box(1.96, 0.5, 0.03, 0, 1.0, -2.765, side, 0);
      for (const sx of [-1, 1]) { for (const zz of [1.7, -1.75]) box(0.12, 0.14, 1.1, sx * 1.04, 0.86, zz, dark, 0); CarFinish.bar(B, [sx * 0.94, 1.64, 1.51], [sx * 0.92, 2.08, 1.08], 0.06, dark, 0); }          // montant le long du pare-brise incliné (avant : un poteau droit qui le dépassait)
      box(1.7, 0.04, 0.3, 0, 2.12, 0.0, dark, 0);
    }
    box(1.95, 0.1, 0.4, 0, 1.36, -2.6, acc, 0, 1); helmet(B, 0.4, 1.62, 0.55, 1, acc);
    for (const sx of [-1, 1]) { wheel(sx * 0.84, 1.7, 0.42, 0.4); wheel(sx * 0.84, -1.75, 0.42, 0.4);          // R14 : roues sous la caisse (2,08 m hors tout ; avant 2,36 m)
      box(0.24, 0.14, 0.1, sx * 1.08, 1.7, 1.3, dark, 0, sx > 0 ? 3 : 4); box(0.36, 0.14, 0.06, sx * 0.62, 0.95, 2.79, [1, 0.95, 0.7], 0); box(0.4, 0.12, 0.06, sx * 0.62, 1.05, -2.76, [1, 0.15, 0.15], 0); }
  } else if (kind === 'mod') {
    /* lot 10 : à la taille de la fiche (4,3 × 2,2 m, empattement 2,7 m ; 05m-reel.js) ; avant : 4,43 × 2,65 m, roues trop écartées et jantes hors des pneus */
    box(1.16, 0.5, 3.9, 0, 0.62, -0.05, side, 1);                                        // caisse étroite (finit 10 cm plus tôt : les échappements du niveau 6 dépassent derrière)
    box(1.0, 0.5, 1.2, 0, 1.1, -0.5, (cx, cy, cz, nx, ny) => (ny > 0.6 ? body : glass), 1);
    box(1.7, 0.06, 1.8, 0, 1.95, -0.6, acc, 0, 1); helmet(B, 0, 1.08, -0.45, 1, acc);       // grand aileron de toit
    for (const sx of [-1, 1]) { box(0.06, 0.9, 1.5, sx * 0.82, 1.55, -0.6, acc, 0, 1); wheel(sx * 0.88, 1.35, 0.36, 0.36, 1); wheel(sx * 0.83, -1.35, 0.4, 0.46, 1); box(0.2, 0.1, 0.1, sx * 0.62, 1.05, 0.3, dark, 0, sx > 0 ? 3 : 4); }
    box(1.3, 0.05, 0.3, 0, 0.32, 2.05, dark, 0, 2); box(0.3, 0.1, 0.06, 0.35, 0.65, 1.93, [1, 0.95, 0.7], 0); box(0.3, 0.1, 0.06, -0.35, 0.65, 1.93, [1, 0.95, 0.7], 0);
  } else if (kind === 'vintage') {
    let g = lodBox(1.92, 0.62, 5.0, 'body', 0.2);
    deform(g, (p) => { const r = Math.min(1, Math.abs(p.z) / 2.5); p.y -= yDrop(p.y, 0.31, 0.12, 0) * r * r; p.x *= 1 - 0.06 * r * r; if (p.y > 0) p.x *= 0.96; });
    B.addGeo(g, M.makeTranslation(0, 0.53, 0), side);
    g = lodBox(1.6, 0.52, 2.0, 'cab', 0.14); deform(g, (p) => { if (p.y > 0) { p.x *= 0.82; if (p.z > 0) p.z -= 0.35 * (p.z / 1.0); else p.z += 0.2 * (-p.z / 1.0); } });
    B.addGeo(g, M.makeTranslation(0, 1.09, -0.3), (cx, cy, cz, nx, ny) => (ny > 0.6 ? acc : ny < -0.5 ? dark : glass));
    box(2.0, 0.16, 0.18, 0, 0.36, 2.55, chrome, 0, 2); box(2.0, 0.16, 0.18, 0, 0.36, -2.55, chrome, 0);
    box(1.7, 0.06, 0.25, 0, 0.88, -2.35, acc, 0, 1); helmet(B, 0.35, 1.04, -0.3, 1, acc);
    for (const sx of [-1, 1]) { wheel(sx * 0.88, 1.55, 0.34, 0.32); wheel(sx * 0.88, -1.55, 0.34, 0.32); box(0.2, 0.12, 0.1, sx * 0.86, 0.98, 0.35, chrome, 0, sx > 0 ? 3 : 4); box(0.3, 0.3, 0.05, sx * 0.62, 0.6, 2.51, [1, 0.95, 0.7], 0); box(0.36, 0.12, 0.05, sx * 0.62, 0.66, -2.52, [1, 0.15, 0.15], 0); }
  } else if (kind === 'hyper') {                                // lot 11 (plan 2027) : à la fiche (5,00 × 2,00 m) ; avant, roues 11 cm hors de la caisse
    let g = lodBox(1.96, 0.46, 4.9, 'body', 0.2);
    deform(g, (p) => { if (p.z > 1.0) { const t = Math.min((p.z - 1.0) / 1.45, 1); p.y -= yDrop(p.y, 0.23, 0.26, 0) * t; } if (Math.abs(p.x) > 0.6) p.y -= yDrop(p.y, 0.23, 0.08, 0) * clamp((Math.abs(p.x) - 0.6) / 0.08, 0, 1); });
    B.addGeo(g, M.makeTranslation(0, 0.4, 0), side);
    g = lodBox(1.1, 0.42, 1.7, 'cab', 0.16); deform(g, (p) => { if (p.y > 0) { p.x *= 0.75; if (p.z > 0) p.z -= 0.5 * (p.z / 0.85); } });
    B.addGeo(g, M.makeTranslation(0, 0.82, -0.2), (cx, cy, cz, nx, ny) => (ny > 0.65 ? body : ny < -0.5 ? dark : glass));
    box(1.88, 0.06, 0.5, 0, 1.22, -2.15, acc, 0, 1); for (const sx of [-1, 1]) { box(0.05, 0.4, 0.6, sx * 0.94, 1.06, -2.15, acc, 0, 1); box(0.06, 0.55, 0.08, sx * 0.45, 0.92, -2.15, dark, 0, 1); }
    box(1.94, 0.05, 0.3, 0, 0.14, 2.32, dark, 0, 2); helmet(B, 0, 0.82, -0.2, 0.85, acc);          // lame avant : 2 cm devant la caisse (avant : sa face avant affleurait celle de la caisse)
    for (const sx of [-1, 1]) { wheel(sx * 0.77, 1.5, 0.34, 0.36, 1); wheel(sx * 0.74, -1.55, 0.35, 0.42, 1); box(0.2, 0.08, 0.12, sx * 0.62, 0.92, 0.6, dark, 0, sx > 0 ? 3 : 4); box(0.5, 0.06, 0.05, sx * 0.6, 0.42, 2.4, [0.9, 0.95, 1], 0); box(0.8, 0.07, 0.05, sx * 0.45, 0.55, -2.42, [1, 0.12, 0.12], 0); }
  }
  return B.build();
}
/* numéros sur les flancs et le toit, adaptés à la silhouette */
function buildBodyDecals(kind, num) {
  if (!kind || kind === 'stock') return buildDecalGeometry(num);
  const g = buildDecalGeometry(num), p = g.attributes.position, sx = { truck: 1.03, mod: 0.64, vintage: 0.97, hyper: 0.99 }[kind] || 1, y = { truck: 0.85, mod: 0.62, vintage: 0.52, hyper: 0.42 }[kind] || 0.52, top = { truck: 2.11, mod: 2.0, vintage: 1.36, hyper: 1.04 }[kind] || 1.325;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), yy = p.getY(i); if (Math.abs(x) > 0.9) { p.setX(i, Math.sign(x) * sx); p.setY(i, yy - 0.52 + y); } else p.setY(i, top); }
  p.needsUpdate = true; return g;
}
/* reconstruit la carrosserie d'une voiture (changement de discipline ou de peinture) */
function rebuildCar(car, kind, lv) {
  CarFinish.begin(kind, car.comp); let g; try { g = buildBody(kind, car.color, car.accent, lv); } finally { CarFinish.end(); }          // R12 : matières des sommets, bande des pneus
  CarFinish.prep(g); car._bandComp = car.comp; car.bodyMesh.geometry.dispose(); car.geo = g; car.bodyMesh.geometry = g;
  car.restPos = g.attributes.position.array.slice(); car.baseCol = g.attributes.color.array.slice(); car.dentAmt = new Float32Array(g.attributes.position.count);
  car.decals.geometry.dispose(); car.decals.geometry = buildBodyDecals(kind, car.num); car.kind = kind || 'stock'; setVehDim(car, car.kind); { const bg = brakeGeoFor(car.kind); car.noBrakeLt = !bg; if (bg) car.brakeMesh.geometry = bg; } car.lost = 0; car.lod = CarLOD.lv;
  car.decals.material = lv && (lv.font || (lv.ncol != null && lv.ncol !== 0xffffff)) ? digitAtlas(lv.font | 0, lv.ncol == null ? 0xffffff : lv.ncol) : decalMat;
  car.livery = lv || null; setLogos(car, lv && lv.logo != null ? lv.logo : car.logoK != null ? car.logoK : car.idx % 8);          // logoK : sponsor de l'écurie (audit 8, lot A3)
}

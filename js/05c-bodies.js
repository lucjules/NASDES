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
/* radio d'équipe : aucune en karting, derby, tondeuses et camions monstres ; à sens unique (direction de course) en sprint cars et midgets (14b-audio2.js) */
const RADIO_NONE = new Set(['kart', 'derby', 'mower', 'monster']), RADIO_ONEWAY = new Set(['sprint', 'midget']);
/* pas de chronos par secteur sur les petits ovales, la terre et les catégories pour rire : un tour y dure 15 à 30 s (15zzb-classement.js) */
const NO_SECTORS = new Set(['late', 'legends', 'smod', 'dirt', 'sprint', 'midget', 'mower', 'monster', 'derby', 'drift']);
/* séries sans arrêt prévu : les stands ne servent qu'à réparer */
const NO_STOPS = new Set(['kart', 'rx', 'drift', 'derby', 'mower', 'monster', 'late', 'legends', 'smod', 'dirt', 'sprint', 'midget', 'freg', 'fe', 'tour', 'heavy']);
/* les séries américaines ne courent pas sous la pluie sur ovale ni sur terre : la course attend que la piste sèche */
const dryOnly = (discId, trackId) => { const d = TRACKS[trackId]; return US_SERIES.has(discId) && !!d && !!d.segs && (d.surface === 'dirt' || !d.segs.some((s) => s[0] === 'A' && s[1] < 0)); };

/* appui aérodynamique par discipline (audit 6) : 0 = aucun ; les monoplaces et prototypes en ont beaucoup (voir aeroF, 05-car.js) */
const AERO_OF = { gp: 0.45, hyper: 0.4, proto: 0.32, indy: 0.3, sprint: 0.2, fe: 0.18, gt: 0.15, smod: 0.12, dirt: 0.08, stock: 0.06, truck: 0.04, late: 0.04, midget: 0.04, rx: 0.04, drift: 0.03, tour: 0.08 };
/* seuil de décrochage par discipline (audit 8, lot B) : [b0, b1, cl], dérive en degrés. En survirage, au-delà de b0 la rotation visée n'est plus
   plafonnée à 1,1 × l'adhérence : le plafond descend vers cl × l'adhérence (atteint à b1), le braquage en trop élargit la trajectoire
   (sous-virage) au lieu de faire partir l'arrière. Voitures à appui : fenêtre étroite ; GT, ovales, anciennes : de plus en plus large ;
   rien pour le karting (glisse propre au kart, 15zo-karting.js). Le drift, la terre, le rallycross, les sprint cars, les midgets et les
   engins de foire glissent exprès : l'aide de stabilité du joueur ne s'y applique pas (SLIDE_DISC). Voir stepCar (05-car.js). */
const STAB_OF = { gp: [1.5, 4, 0.95], freg: [1.5, 4, 0.95], indy: [1.5, 4, 0.95], fe: [1.5, 4, 0.95], hyper: [1.5, 4, 0.95], proto: [1.8, 4.5, 0.95], gt: [2, 5, 0.96],
  stock: [2.5, 6, 0.97], truck: [2.5, 6, 0.97], late: [3, 7, 0.97], smod: [3, 7, 0.97], legends: [3.5, 8, 0.98], retro: [3.5, 8, 0.98], tour: [2.5, 6, 0.97], heavy: [3, 7, 0.97] };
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
  const mo = Modeles.build(kind, bodyHex, accentHex, lv); if (mo) return mo;          // un autre modèle de la catégorie (05s-modeles.js)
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
    /* audit 8 (lot F, § 2.15) : formes rondes des années 1970. Arrondis de 28 cm (avant 20), capot et malle bombés, hanches au-dessus
       des roues, bouts arrondis ; toit en vinyle bombé, lunette fuyante ; pare-chocs chromés qui s'enroulent, quatre phares ronds
       cerclés de chrome, becquet de malle. 5,40 m hors tout comme la fiche (avant 5,28). Avant : la caisse en coin des autres. */
    const hip = (z) => Math.exp(-(((Math.abs(z) - 1.6) / 0.55) ** 2));
    let g = lodBox(1.94, 0.64, 5.1, 'body', 0.28);
    deform(g, (p) => { const r = Math.min(1, Math.abs(p.z) / 2.55), h = hip(p.z), up = clamp((p.y + 0.1) / 0.42, 0, 1);
      p.y -= yDrop(p.y, 0.32, 0.12, 0) * r * r * r; p.x *= (1 - 0.07 * r * r) * (1 + 0.016 * h * up); if (Math.abs(p.x) > 0.5) p.y += 0.045 * h * up * clamp((Math.abs(p.x) - 0.5) / 0.3, 0, 1);
      if (p.y > 0) p.y += 0.035 * (1 - Math.min(1, (p.x / 0.97) ** 2)); });
    const top = (x, z) => 0.54 + topAt(g, x, z);
    B.addGeo(g, M.makeTranslation(0, 0.54, 0), side);
    g = lodBox(1.56, 0.48, 2.3, 'cab', 0.18); deform(g, (p) => { const k = (p.y + 0.24) / 0.48; p.x *= 1 - 0.15 * k; if (p.z > 0) p.z -= 0.5 * k * (p.z / 1.15); else p.z += 0.22 * k * (-p.z / 1.15); if (p.y > 0) p.y += 0.02 * k * (1 - Math.min(1, (p.x / 0.7) ** 2)); });
    B.addGeo(g, M.makeTranslation(0, 1.12, -0.62), (cx, cy, cz, nx, ny) => (ny > 0.6 ? acc : ny < -0.5 ? dark : glass));          // toit long et droit, reculé : long capot, malle courte
    for (const sz of [1, -1]) { const b = new THREE.BoxGeometry(2.0, 0.16, 0.18, 8, 1, 1); if (CarLOD.lv > 0) roundGeo(b, 1.0, 0.08, 0.09, 0.07); deform(b, (p) => { p.z -= sz * 0.14 * (p.x / 1.0) ** 2; });          /* 8 tranches à tous les niveaux : avec une seule (niveau Bas), les coins reculaient et le pare-chocs rentrait dans la caisse */ B.addGeo(b, M.makeTranslation(0, 0.36, sz * 2.6), () => chrome, 0, sz > 0 ? 2 : 0); }
    box(1.6, 0.05, 0.16, 0, top(0, -2.38) + 0.02, -2.38, acc, 0, 1); helmet(B, 0.35, 1.05, -0.6, 1, acc);          // becquet de malle
    box(0.62, 0.2, 0.04, 0, 0.6, 2.52, dark, 0); for (let k = 0; k < 3; k++) box(0.6, 0.012, 0.02, 0, 0.53 + k * 0.07, 2.545, chrome, 0);          // calandre
    const lamp = new THREE.CylinderGeometry(0.095, 0.095, 0.04, CarLOD.lv >= 2 ? 16 : 10).rotateX(Math.PI / 2), ring = new THREE.CylinderGeometry(0.115, 0.115, 0.03, CarLOD.lv >= 2 ? 16 : 10).rotateX(Math.PI / 2);
    for (const sx of [-1, 1]) { wheel(sx * 0.88, 1.55, 0.34, 0.32); wheel(sx * 0.88, -1.55, 0.34, 0.32); box(0.2, 0.12, 0.1, sx * 0.86, 1.0, 0.3, chrome, 0, sx > 0 ? 3 : 4);
      for (const lx of [0.46, 0.72]) { B.addGeo(ring, M.makeTranslation(sx * lx, 0.62, 2.5), () => chrome, 0); B.addGeo(lamp, M.makeTranslation(sx * lx, 0.62, 2.525), () => [1, 0.95, 0.7], 0); }
      box(0.42, 0.12, 0.05, sx * 0.6, 0.64, -2.53, [1, 0.15, 0.15], 0); }
  } else if (kind === 'hyper') {                                // lot 11 (plan 2027) : à la fiche (5,00 × 2,00 m) ; avant, roues 11 cm hors de la caisse
    /* audit 8 (lot F, § 2.15) : silhouette d'hypercar d'endurance. Nez bas entre deux ailes avant hautes, bulle du cockpit, ailes
       arrière bombées, capot moteur prolongé par une dérive dorsale jusqu'à l'aileron, barre de feux sur toute la largeur. Avant : une
       caisse en coin et une cabine posée dessus, comme la GT et la stock-car. */
    let g = lodBox(1.96, 0.42, 4.9, 'body', 0.18);
    deform(g, (p) => { if (p.z > 0.9) { const t = Math.min((p.z - 0.9) / 1.55, 1); p.y -= yDrop(p.y, 0.21, 0.2, 0) * t; } });
    const top = (x, z) => 0.36 + topAt(g, x, z);
    B.addGeo(g, M.makeTranslation(0, 0.36, 0), side);
    for (const sx of [-1, 1]) {          // ailes avant (plongent vers le nez) et arrière (jusqu'à la poupe)
      let f = lodBox(0.44, 0.3, 1.6, 'shell', 0.12); deform(f, (p) => { const u = p.z / 0.8; if (u > 0.1) p.y -= yDrop(p.y, 0.15, 0.17, 0.02) * Math.min(1, (u - 0.1) / 0.9) ** 1.5; if (u < -0.6) p.y -= yDrop(p.y, 0.15, 0.06, 0) * (-u - 0.6) / 0.4; });
      B.addGeo(f, M.makeTranslation(sx * 0.78, 0.55, 1.5), side, 1);
      f = lodBox(0.46, 0.32, 1.8, 'shell', 0.12); deform(f, (p) => { const u = p.z / 0.9; if (u > 0.5) p.y -= yDrop(p.y, 0.16, 0.08, 0) * (u - 0.5) / 0.5; if (u < -0.4) p.y -= yDrop(p.y, 0.16, 0.08, 0) * (-u - 0.4) / 0.6; });
      B.addGeo(f, M.makeTranslation(sx * 0.77, 0.56, -1.55), side, 1);
    }
    g = lodBox(1.08, 0.42, 1.8, 'cab', 0.16); deform(g, (p) => { const k = (p.y + 0.21) / 0.42; p.x *= 1 - 0.3 * k; if (p.z > 0) p.z -= 0.62 * k * (p.z / 0.9); else p.z += 0.25 * k * (-p.z / 0.9); });
    B.addGeo(g, M.makeTranslation(0, 0.76, -0.15), (cx, cy, cz, nx, ny) => (ny > 0.65 ? body : ny < -0.5 ? dark : glass));
    g = lodBox(0.8, 0.22, 1.5, 'shell', 0.1); deform(g, (p) => { if (p.y > 0) p.y -= 0.07 * clamp((-p.z + 0.2) / 0.95, 0, 1); });          // capot moteur
    B.addGeo(g, M.makeTranslation(0, 0.62, -1.42), side, 1);
    /* dérive : du haut de la bulle (0,95 m) au-dessous de l'aileron (1,19 m), posée sur le capot moteur */
    g = new THREE.BoxGeometry(0.03, 1, 1, 1, 1, 4); deform(g, (p) => { const u = 0.5 - p.z, v = p.y + 0.5; p.z = -0.72 - 1.4 * u; p.y = 0.62 + (0.94 + 0.25 * u - 0.62) * v; });
    B.addGeo(g, M.identity(), () => body, 0);
    box(1.88, 0.06, 0.5, 0, 1.22, -2.15, acc, 0, 1); for (const sx of [-1, 1]) { box(0.05, 0.4, 0.6, sx * 0.94, 1.06, -2.15, acc, 0, 1); const yb = top(sx * 0.45, -2.15); box(0.06, 1.2 - yb, 0.08, sx * 0.45, (1.2 + yb) / 2, -2.15, dark, 0, 1); }
    box(1.94, 0.05, 0.3, 0, 0.14, 2.32, dark, 0, 2); helmet(B, 0, 0.78, -0.15, 0.85, acc);          // lame avant : 2 cm devant la caisse (avant : sa face avant affleurait celle de la caisse)
    box(1.7, 0.05, 0.05, 0, 0.5, -2.465, [1, 0.12, 0.12], 0);          // barre de feux arrière
    for (const sx of [-1, 1]) { wheel(sx * 0.77, 1.5, 0.34, 0.36, 1); wheel(sx * 0.74, -1.55, 0.35, 0.42, 1); box(0.2, 0.08, 0.12, sx * 0.74, 0.72, 0.9, dark, 0, sx > 0 ? 3 : 4);          /* rétroviseurs posés sur les ailes */ box(0.34, 0.06, 0.05, sx * 0.78, 0.5, 2.3, [0.9, 0.95, 1], 0); }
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
/* numéros sur les flancs et le toit, adaptés à la silhouette.
   Audit 8 (lot F, § 2.13) : une seule fonction pour toutes les carrosseries (avant, la table NEW_BODIES de 05e-content.js passait par
   une surcouche) ; DECAL_AT donne aux monoplaces leurs propres emplacements : le dessus du nez, lisible de face, et les flancs du capot
   moteur, au-dessus des pontons (Formule E, sans capot : le flanc des pontons) ; la tondeuse, son capot. Avant, les numéros étaient sur les pontons, à moitié
   cachés par le cockpit ou enfoncés dedans (22 à 45 % visibles). x, y : première estimation ; fitDecals pose ensuite chaque numéro
   sur la coque. s : taille (m) ; front : numéro du dessus lisible de face (sinon, comme le toit d'une voiture fermée, de côté) */
const DECAL_AT = {
  hyper: { side: { x: 0.99, y: 0.36, z: -0.05, s: 0.38 }, top: { y: 0.5, z: 1.95, s: 0.34, front: 1 }, fin: { x: 0.016, y: 0.9, z: -1.5, s: 0.28 } },
  f1: { side: { x: 0.2, y: 0.75, z: -1.0, s: 0.3 }, top: { y: 0.5, z: 1.3, s: 0.32, front: 1 } },
  fr: { side: { x: 0.18, y: 0.71, z: -0.72, s: 0.26 }, top: { y: 0.48, z: 0.95, s: 0.28, front: 1 } },
  indy: { side: { x: 0.2, y: 0.76, z: -1.05, s: 0.32 }, top: { y: 0.5, z: 1.3, s: 0.32, front: 1 } },
  fe: { side: { x: 0.55, y: 0.36, z: -0.35, s: 0.28 }, top: { y: 0.5, z: 1.2, s: 0.3, front: 1 } },
  heavy: { side: { x: 1.2, y: 1.42, z: 0.72, s: 0.62 }, top: { y: 2.62, z: 0.9, s: 0.85, front: 1 } },          // portière et toit de la cabine
  kart: { side: { x: 0.64, y: 0.135, z: -0.04, s: 0.13 }, plate: [[0.05, 0.374, 0.505], [1, 0, 0], [0, 0.912, -0.41], 0.21], rear: [[0, 0.152, -0.921], [-1, 0, 0], [0, 1, 0], 0.125] },          // pontons, plaque frontale et pare-chocs arrière (posés tels quels)
  mower: { side: { x: 0.51, y: 0.62, z: -0.15, s: 0.62 }, top: { y: 0.9, z: 0.55, s: 0.5, front: 1 } }          // tondeuse : sur le capot, lisible de face (avant : sous le siège, 35 à 47 % visible)
};
function buildBodyDecals(kind, num, mdl) {
  kind = kind || 'stock';
  const A = DECAL_AT[kind];
  if (A) {
    const S = A.side, U = A.top, F = A.fin, Q = [[[S.x, S.y, S.z], [0, 0, -1], [0, 1, 0], S.s], [[-S.x, S.y, S.z], [0, 0, 1], [0, 1, 0], S.s],
      A.plate || (U.front ? [[0, U.y, U.z], [1, 0, 0], [0, 0, -1], U.s] : [[0, U.y, U.z], [0, 0, -1], [-1, 0, 0], U.s])];
    if (A.rear) Q.push(A.rear);
    if (F && !mdl) Q.push([[F.x, F.y, F.z], [0, 0, -1], [0, 1, 0], F.s], [[-F.x, F.y, F.z], [0, 0, 1], [0, 1, 0], F.s]);          // dérive (Hypercar) : ses deux faces
    return buildDecalGeometry(num, Q);
  }
  if (kind === 'stock') return buildDecalGeometry(num);
  const g = buildDecalGeometry(num), p = g.attributes.position, K = typeof NEW_BODIES !== 'undefined' ? NEW_BODIES[kind] : null;
  if (K) {          // nouvelles silhouettes (05e-content.js, 05f-gp.js, 05g-cats2.js) : sc, tsc : échelle des numéros (côtés, dessus) ; tz : position du numéro du dessus (petits véhicules)
    const sc = K.sc || 1, ts = K.tsc || 1;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), yy = p.getY(i), z = p.getZ(i);
      if (Math.abs(x) > 0.9) { p.setX(i, Math.sign(x) * K.sx); p.setY(i, (yy - 0.52) * sc + K.y); if (sc !== 1) p.setZ(i, (z + 0.15) * sc - 0.15); }
      else { p.setY(i, K.top); if (ts !== 1 || K.tz != null) { p.setX(i, x * ts); p.setZ(i, (z + 0.5) * ts + (K.tz != null ? K.tz : -0.5)); } } }
  } else {
    const sx = { truck: 1.03, mod: 0.64, vintage: 0.97, hyper: 0.99 }[kind] || 1, y = { truck: 0.85, mod: 0.62, vintage: 0.52, hyper: 0.42 }[kind] || 0.52, top = { truck: 2.11, mod: 2.0, vintage: 1.36, hyper: 1.04 }[kind] || 1.325;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), yy = p.getY(i); if (Math.abs(x) > 0.9) { p.setX(i, Math.sign(x) * sx); p.setY(i, yy - 0.52 + y); } else p.setY(i, top); }
  }
  p.needsUpdate = true; return g;
}
/* audit 8 (lot F, § 2.13) : chaque numéro plaqué sur la coque. Pour chaque sommet de sa grille, un rayon parallèle à l'axe de sa face
   (x pour un flanc, y pour le dessus) revient de l'extérieur vers la carrosserie : le sommet se pose à 2 cm au-dessus de la surface la
   plus extérieure trouvée à moins de WIN de sa place prévue (les autocollants sont à 1,2-1,4 cm, sous lui). Les roues ne comptent pas.
   Référence de la grille : la surface la plus extérieure touchée par au moins un cinquième de ses sommets (une barre fine, un
   rétroviseur ne comptent pas). Un sommet qui ne touche rien, qui touche plus à l'extérieur qu'elle ou plus de 8 cm en retrait
   (la vitre au-dessus d'une portière basse) prend la référence : le numéro reste d'un seul tenant, jamais enfoncé. Avant : à une cote fixe par carrosserie, au-dessus de la tôle ou enfoncé dedans */
function fitDecals(dg, body, wheels, G) {
  G = G || 25; const C1 = G === 25 ? 4 : 1, C2 = G === 25 ? 20 : 3;          // G : sommets par pièce (25 : grille d'un numéro ; 4 : logo, coins dans l'ordre bas-gauche, bas-droite, haut-droite, haut-gauche)
  const a = dg.attributes.position.array, n = dg.attributes.position.count, B = body && body.attributes.position ? body.attributes.position.array : null; if (!B) return;
  const nt = Math.floor(B.length / 9), OFF = 0.02, D = new Float32Array(G), H = new Uint8Array(G), cand = [];
  const W = (wheels || []).map((w) => ({ s: Math.sign(w.x || w.xi || 1), lo: Math.min(Math.abs(w.xi), Math.abs(w.x)) - 0.06, hi: Math.max(Math.abs(w.xi), Math.abs(w.x)) + 0.12, y: w.y, z: w.z, r2: (w.tr || w.y) * (w.tr || w.y) * 1.21 }));
  const inWheel = (x, y, z) => { for (const w of W) if (Math.sign(x) === w.s && Math.abs(x) > w.lo && Math.abs(x) < w.hi && (y - w.y) ** 2 + (z - w.z) ** 2 < w.r2) return true; return false; };
  for (let g0 = 0; g0 + G <= n; g0 += G) {
    const o0 = g0 * 3, o4 = (g0 + C1) * 3, o20 = (g0 + C2) * 3;
    const rx = a[o4] - a[o0], ry = a[o4 + 1] - a[o0 + 1], rz = a[o4 + 2] - a[o0 + 2], ux = a[o20] - a[o0], uy = a[o20 + 1] - a[o0 + 1], uz = a[o20 + 2] - a[o0 + 2];
    const N = [ry * uz - rz * uy, rz * ux - rx * uz, rx * uy - ry * ux], ax = Math.abs(N[0]) > Math.abs(N[1]) ? (Math.abs(N[0]) > Math.abs(N[2]) ? 0 : 2) : (Math.abs(N[1]) > Math.abs(N[2]) ? 1 : 2);
    if (ax === 2 || !(Math.abs(N[ax]) > 1e-9)) continue;
    const sg = Math.sign(N[ax]), ib = ax === 0 ? 1 : 0, ic = 2, WIN = ax === 0 ? 0.5 : 0.35;
    let b0 = 1e9, b1 = -1e9, c0 = 1e9, c1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (let i = 0; i < G; i++) { const o = (g0 + i) * 3; b0 = Math.min(b0, a[o + ib]); b1 = Math.max(b1, a[o + ib]); c0 = Math.min(c0, a[o + ic]); c1 = Math.max(c1, a[o + ic]); v0 = Math.min(v0, a[o + ax]); v1 = Math.max(v1, a[o + ax]); }
    cand.length = 0;
    for (let t = 0; t < nt; t++) {
      const o = t * 9;
      if (Math.max(B[o + ib], B[o + 3 + ib], B[o + 6 + ib]) < b0 || Math.min(B[o + ib], B[o + 3 + ib], B[o + 6 + ib]) > b1 || Math.max(B[o + ic], B[o + 3 + ic], B[o + 6 + ic]) < c0 || Math.min(B[o + ic], B[o + 3 + ic], B[o + 6 + ic]) > c1) continue;
      if (Math.max(B[o + ax], B[o + 3 + ax], B[o + 6 + ax]) < v0 - WIN || Math.min(B[o + ax], B[o + 3 + ax], B[o + 6 + ax]) > v1 + WIN) continue;
      if (W.length && inWheel(B[o], B[o + 1], B[o + 2]) && inWheel(B[o + 3], B[o + 4], B[o + 5]) && inWheel(B[o + 6], B[o + 7], B[o + 8])) continue;          // pneu, jante : les trois sommets dans la roue (un grand panneau de portière peut avoir son centre près d'elle)
      cand.push(o);
    }
    let nh = 0;
    for (let i = 0; i < G; i++) {
      const o = (g0 + i) * 3, tb = a[o + ib], tc = a[o + ic], va = a[o + ax]; let best = -1e9;
      for (const q of cand) {
        const a1 = B[q + ib], c1_ = B[q + ic], a2 = B[q + 3 + ib], c2 = B[q + 3 + ic], a3 = B[q + 6 + ib], c3 = B[q + 6 + ic];
        const d = (c2 - c3) * (a1 - a3) + (a3 - a2) * (c1_ - c3); if (Math.abs(d) < 1e-12) continue;
        const l1 = ((c2 - c3) * (tb - a3) + (a3 - a2) * (tc - c3)) / d, l2 = ((c3 - c1_) * (tb - a3) + (a1 - a3) * (tc - c3)) / d, l3 = 1 - l1 - l2;
        if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
        const v = l1 * B[q + ax] + l2 * B[q + 3 + ax] + l3 * B[q + 6 + ax];
        if (Math.abs(v - va) <= WIN && v * sg > best) best = v * sg;
      }
      H[i] = best > -1e8 ? 1 : 0; if (H[i]) { D[i] = best * sg + sg * OFF - va; nh++; }
    }
    if (!nh) continue;
    const hs = []; for (let i = 0; i < G; i++) if (H[i]) hs.push(sg * D[i]); hs.sort((x, y) => y - x); const ref = hs[Math.floor(0.2 * (hs.length - 1))];          // vers l'extérieur ; la surface la plus extérieure qui porte au moins un cinquième de la grille
    for (let i = 0; i < G; i++) { const e = H[i] ? sg * D[i] : ref; a[(g0 + i) * 3 + ax] += sg * (e > ref || e < ref - 0.08 ? ref : e); }
  }
  dg.attributes.position.needsUpdate = true; dg.computeBoundingSphere();
}
/* reconstruit la carrosserie d'une voiture (changement de discipline ou de peinture) */
function rebuildCar(car, kind, lv) {
  car.mdl = lv && lv.mdl != null ? Modeles.fit(kind, lv.mdl) : Modeles.forCar(kind, car, Game);          // modèle de la catégorie (05s-modeles.js)
  CarFinish.begin(kind, car.comp); let g; try { g = buildBody(kind, car.color, car.accent, car.mdl || car.fk ? Object.assign({}, lv, car.mdl ? { mdl: car.mdl } : { fk: car.fk }) : lv); } finally { CarFinish.end(); }          // R12 : matières des sommets, bande des pneus
  CarFinish.prep(g); car._bandComp = car.comp; car.bodyMesh.geometry.dispose(); car.geo = g; car.bodyMesh.geometry = g;
  car.restPos = g.attributes.position.array.slice(); car.baseCol = g.attributes.color.array.slice(); car.dentAmt = new Float32Array(g.attributes.position.count);
  car.decals.geometry.dispose(); car.decals.geometry = buildBodyDecals(kind, car.num, car.mdl); fitDecals(car.decals.geometry, g, typeof WHEEL_LOG !== 'undefined' ? WHEEL_LOG : null); car.kind = kind || 'stock'; setVehDim(car, car.kind); { const bg = brakeGeoFor(car.kind, car.mdl); car.noBrakeLt = !bg; if (bg) car.brakeMesh.geometry = bg; } car.lost = 0; car.lod = CarLOD.lv;
  car.decals.material = lv && (lv.font || (lv.ncol != null && lv.ncol !== 0xffffff)) ? digitAtlas(lv.font | 0, lv.ncol == null ? 0xffffff : lv.ncol) : decalMat;
  car.livery = lv || null; setLogos(car, lv && lv.logo != null ? lv.logo : car.logoK != null ? car.logoK : car.idx % 8);          // logoK : sponsor de l'écurie (audit 8, lot A3)
  if (car.logoMesh) fitDecals(car.logoMesh.geometry, g, typeof WHEEL_LOG !== 'undefined' ? WHEEL_LOG : null, 4);          // lot F : logos posés sur la coque, comme les numéros (avant : à hauteur fixe)
}

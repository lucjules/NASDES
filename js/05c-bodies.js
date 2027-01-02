'use strict';
/* =====================================================================
   5e. DISCIPLINES ET CARROSSERIES : stock-car, camion, modified (terre), ancienne, hypercar
   Chaque discipline a ses circuits, ses caractéristiques (vitesse, adhérence, masse, aspiration) et sa silhouette.
   ===================================================================== */
const DISCIPLINES = [
  { id: 'stock', name: 'Stock-car', desc: 'La catégorie reine : aspiration, pelotons serrés, ovales et circuits routiers.', tracks: ['short', 'inter', 'super', 'tri', 'roval', 'road', 'eight'], body: 'stock', field: 36,
    k: { vMax: 1, accel: 1, grip: 1, brake: 1, mass: 0, draft: 1, wear: 1 } },
  { id: 'truck', name: 'Pick-up', desc: 'Lourds et larges : beaucoup d\'aspiration, bagarres au contact, freinages longs.', tracks: ['short', 'inter', 'tri', 'dirt', 'eight'], body: 'truck', field: 36,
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
const dryOnly = (discId, trackId) => { const d = TRACKS[trackId]; if (d && d.salle) return !d.salle.ouvert; return US_SERIES.has(discId) && !!d && !!d.segs && (d.surface === 'dirt' || !d.segs.some((s) => s[0] === 'A' && s[1] < 0)); };

/* appui aérodynamique par discipline (audit 6) : 0 = aucun ; les monoplaces et prototypes en ont beaucoup (voir aeroF, 05-car.js) */
const AERO_OF = { gp: 0.45, fesp: 0.38, hyper: 0.4, proto: 0.32, indy: 0.3, sprint: 0.2, fe: 0.18, gt: 0.15, smod: 0.12, dirt: 0.08, stock: 0.06, truck: 0.04, late: 0.04, midget: 0.04, rx: 0.04, drift: 0.03, tour: 0.08 };
/* seuil de décrochage par discipline (audit 8, lot B) : [b0, b1, cl], dérive en degrés. En survirage, au-delà de b0 la rotation visée n'est plus
   plafonnée à 1,1 × l'adhérence : le plafond descend vers cl × l'adhérence (atteint à b1), le braquage en trop élargit la trajectoire
   (sous-virage) au lieu de faire partir l'arrière. Voitures à appui : fenêtre étroite ; GT, ovales, anciennes : de plus en plus large ;
   rien pour le karting (glisse propre au kart, 15zo-karting.js). Le drift, la terre, le rallycross, les sprint cars, les midgets et les
   engins de foire glissent exprès : l'aide de stabilité du joueur ne s'y applique pas (SLIDE_DISC). Voir stepCar (05-car.js). */
const STAB_OF = { gp: [1.5, 4, 0.95], freg: [1.5, 4, 0.95], fesp: [1.5, 4, 0.95], indy: [1.5, 4, 0.95], fe: [1.5, 4, 0.95], hyper: [1.5, 4, 0.95], proto: [1.8, 4.5, 0.95], gt: [2, 5, 0.96],
  stock: [2.5, 6, 0.97], truck: [2.5, 6, 0.97], late: [3, 7, 0.97], smod: [3, 7, 0.97], legends: [3.5, 8, 0.98], retro: [3.5, 8, 0.98], tour: [2.5, 6, 0.97], heavy: [3, 7, 0.97] };
const SLIDE_DISC = new Set(['drift', 'dirt', 'rx', 'sprint', 'midget', 'derby', 'mower', 'monster']);
/* angle de caisse en glissade (degrés, voir slideStep, 05-car.js) : en virage, ces voitures roulent vraiment en travers.
   terre : l'angle vient tout seul avec la charge du virage, là où le sol est en terre ou en herbe ; drift : dérapage tenu, commandé par le joueur */
const SLIDE_DEG = { drift: 46, sprint: 26, midget: 28, dirt: 20, rx: 26, derby: 20, mower: 16, monster: 14 };
/* applique la discipline aux caractéristiques d'une voiture (après le calcul de base) */
function applyDiscipline(car, d) {
  if (typeof Fun !== 'undefined' && Fun.party()) { setVehDim(car, (d || DISCIPLINES[0]).body); Fun.fit(car, d || DISCIPLINES[0]); return; }          // Course fun : la même conduite pour toutes (15zzzi1-moteur-fun.js)
  const D0 = d || DISCIPLINES[0], k = D0.kf && !Phys.real && typeof KartFun !== 'undefined' && KartFun.active() ? D0.kf : D0.k, P = car.P, dirt = Track.def && Track.def.surface === 'dirt';
  P.aero = d && d.era ? d.aero : AERO_OF[(d || DISCIPLINES[0]).id] || 0; P.stab = d && d.era ? d.stab : STAB_OF[(d || DISCIPLINES[0]).id] || null; P.slide = SLIDE_DISC.has((d || DISCIPLINES[0]).id);
  P.slDeg = SLIDE_DEG[(d || DISCIPLINES[0]).id] || 0; P.drift = (d || DISCIPLINES[0]).scoring === 'drift'; P.wetK = Sport.of((d || DISCIPLINES[0]).id).tyres === 'one' && !P.drift ? 0.5 : 1;          // wetK : pneu unique, taillé pour tous les temps ; le drift garde ses semi-slicks et glisse davantage
  P.vMax *= k.vMax; P.accel *= k.accel; P.grip *= k.grip * (dirt && k.dirt ? k.dirt : 1); P.brake *= k.brake; P.wear *= k.wear; P.draftK = (P.draftK || 1) * k.draft;
  setVehDim(car, (d || DISCIPLINES[0]).body); car.mass = Math.max(car.minMass, (car.mass || CFG.car.mass) + k.mass); car.inertia = carInertia(car);         // taille et poids réels du véhicule
  for (const x of ['dirty', 'pwr', 'lag', 'loose', 'flat', 'ersK', 'pushV', 'pushA']) { if (d && d.drive && d.drive[x]) P[x] = d.drive[x]; else delete P[x]; }          // conduite de l'époque (05y-epoques.js) ; rien ne reste de la précédente
  if (d && d.drive && !d.drive.dirty) P.dirty = 0;
  Conduite.apply(P, d || DISCIPLINES[0]);
}

/* ---------- silhouettes : même découpage en pièces (1 aileron, 2 lame avant, 3-4 rétroviseurs), mêmes roues ---------- */
function buildBody(kind, bodyHex, accentHex, lv) {
  lv = lv || {}; if (Paquets.forme(kind) === 'terre') return Terre.build(kind, bodyHex, accentHex, lv);          // voitures de terre (05v-terre.js)
  return Modeles.build(kind, bodyHex, accentHex, lv) || buildCarGeometry(bodyHex, accentHex, lv);          // voitures à carrosserie creuse et autres modèles (05s-modeles.js), sinon la voiture d'origine
}
/* numéros sur les flancs et le toit, adaptés à la silhouette.
   Audit 8 (lot F, § 2.13) : une seule fonction pour toutes les carrosseries (avant, la table NEW_BODIES de 05e-content.js passait par
   une surcouche) ; DECAL_AT donne aux monoplaces leurs propres emplacements : le dessus du nez, lisible de face, et les flancs du capot
   moteur, au-dessus des pontons ; la tondeuse, son capot. Avant, les numéros étaient sur les pontons, à moitié
   cachés par le cockpit ou enfoncés dedans (22 à 45 % visibles). x, y : première estimation ; fitDecals pose ensuite chaque numéro
   sur la coque. s : taille (m) ; front : numéro du dessus lisible de face (sinon, comme le toit d'une voiture fermée, de côté) */
const DECAL_AT = {
  hyper: { side: { x: 0.99, y: 0.36, z: -0.05, s: 0.38 }, top: { y: 0.45, z: 1.78, s: 0.32, front: 1 }, fin: { x: 0.016, y: 0.965, z: -1.5, s: 0.17 } },
  f1: { side: { x: 0.24, y: 0.73, z: -0.88, s: 0.26 }, top: { y: 0.55, z: 1.2, s: 0.3, front: 1 } },
  fr: { side: { x: 0.22, y: 0.71, z: -0.78, s: 0.25 }, top: { y: 0.55, z: 0.98, s: 0.28, front: 1 } },
  fs: { side: { x: 0.23, y: 0.72, z: -0.84, s: 0.25 }, top: { y: 0.55, z: 1.08, s: 0.28, front: 1 } },
  indy: { side: { x: 0.25, y: 0.72, z: -0.95, s: 0.26 }, top: { y: 0.55, z: 1.2, s: 0.3, front: 1 } },
  fe: { side: { x: 0.25, y: 0.68, z: -0.84, s: 0.21 }, top: { y: 0.5, z: 1.1, s: 0.28, front: 1 } },
  smod: { side: { x: 0.46, y: 0.66, z: -0.2, s: 0.32 }, top: { y: 2.0, z: -0.4, s: 0.8 } },          // flanc au-dessus de l'échappement, dessus de l'aileron
  heavy: { side: { x: 1.2, y: 1.42, z: 0.72, s: 0.62 }, top: { y: 2.65, z: 1.95, s: 0.6, front: 1 } },          // portière et avant du toit de la cabine
  kart: { side: { x: 0.64, y: 0.135, z: -0.04, s: 0.13 }, plate: [[0.05, 0.374, 0.505], [1, 0, 0], [0, 0.912, -0.41], 0.21], rear: [[0, 0.152, -0.921], [-1, 0, 0], [0, 1, 0], 0.125] },          // pontons, plaque frontale et pare-chocs arrière (posés tels quels)
  sprint: { side: { x: 0.84, y: 1.97, z: -0.42, s: 0.5 }, top: { y: 2.15, z: -0.5, s: 0.66 }, fin: { x: 0.36, y: 0.96, z: -1.34, s: 0.34 } },          // joues et dessus de l'aileron, flancs du réservoir
  mod: { side: { x: 0.7, y: 0.58, z: -0.08, s: 0.5 }, top: { y: 1.95, z: -0.6, s: 0.66 }, fin: { x: 0.83, y: 1.76, z: -0.6, s: 0.4 } },          // portières, dessus et joues de l'aileron
  midget: { side: { x: 0.32, y: 0.71, z: 0.66, s: 0.3 }, top: { y: 0.98, z: -0.93, s: 0.36 }, fin: { x: 0.31, y: 0.82, z: -0.86, s: 0.3 } },          // capot et réservoir
  mower: { side: { x: 0.26, y: 0.56, z: 0.62, s: 0.32 }, top: { y: 0.78, z: 0.6, s: 0.34, front: 1 } }          // tondeuse : sur le capot
};
function buildBodyDecals(kind, num, mdl) {
  kind = kind || 'stock';
  const A = (Modeles.get(kind, mdl) || {}).decal || DECAL_AT[kind];          // voitures d'époque : leur place à elles (05u-epoques.js, 05xa-epoques-fermees.js)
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
    const sx = { truck: 1.03, vintage: 0.97, hyper: 0.99 }[kind] || 1, y = { truck: 0.85, vintage: 0.52, hyper: 0.42 }[kind] || 0.52, top = { truck: 2.11, vintage: 1.36, hyper: 1.04 }[kind] || 1.325;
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
function fitDecals(dg, body, wheels) {
  const G = 25, C1 = 4, C2 = 20;          // sommets par pièce (grille d'un numéro)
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
  dg.attributes.position.needsUpdate = true; dg.computeVertexNormals(); dg.computeBoundingSphere();
}
/* reconstruit la carrosserie d'une voiture (changement de discipline ou de peinture) */
function rebuildCar(car, kind, lv) {
  /* car.pivot.scale : le mini-kart est le même kart, plus petit (KARTS[].k, 05t-kart.js) */
  car.mdl = lv && lv.mdl != null ? Modeles.any(kind, lv.mdl) : Modeles.forCar(kind, car, Game);          // modèle de la catégorie (05s-modeles.js)
  /* la forme n'est pas encore chargée (00a-paquets.js) : une voiture vide, refaite dès que le fichier est là, sauf si elle a changé entre-temps */
  const P = Paquets.forme(kind, car.mdl), la = Paquets.pret(P), a = car.attend = la ? null : {}; car.vide = !la; if (!la) Paquets.charge(P).then(() => { if (car.attend === a) rebuildCar(car, kind, lv); });
  CarFinish.begin(kind, car.comp); let g; try { g = !la ? carVide() : buildBody(kind, car.color, car.accent, Object.assign(lv ? {} : teamLook(car), lv, car.mdl ? { mdl: car.mdl } : car.fk ? { fk: car.fk } : null)); } finally { CarFinish.end(); }          // R12 : matières des sommets, bande des pneus
  CarFinish.prep(g); car._bandComp = car.comp; car.bodyMesh.geometry.dispose(); car.geo = g; car.bodyMesh.geometry = g;
  car.restPos = g.attributes.position.array.slice(); car.baseCol = g.attributes.color.array.slice(); car.dentAmt = new Float32Array(g.attributes.position.count);
  car.decals.geometry.dispose(); car.decals.geometry = buildBodyDecals(kind, car.num, car.mdl); fitDecals(car.decals.geometry, g, typeof WHEEL_LOG !== 'undefined' ? WHEEL_LOG : null); car.kind = kind || 'stock'; setVehDim(car, car.kind); if (car.pivot) car.pivot.scale.setScalar(car.kind === 'kart' && car.mdl > 0 && KARTS[car.mdl - 1] && KARTS[car.mdl - 1].k || 1); { const bg = brakeGeoFor(car.kind, car.mdl); car.noBrakeLt = !bg; if (bg) car.brakeMesh.geometry = bg; } car.lost = 0; car.lod = CarLOD.lv;
  const ink = Modeles.isEra(car.kind, car.mdl) ? Modeles.get(car.kind, car.mdl).ink : null;          // voiture d'époque : chiffres noirs sur pastille blanche
  car.decals.material = lv && (lv.font || (lv.ncol != null && lv.ncol !== 0xffffff)) ? digitAtlas(lv.font | 0, lv.ncol == null ? 0xffffff : lv.ncol) : ink != null ? digitAtlas(0, ink) : decalMat;
  car.livery = lv || null; setLogos(car);          // sponsors (05db-logos.js), une fois la tôle et les numéros en place
}

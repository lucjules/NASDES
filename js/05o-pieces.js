/* ===================== pièces de la voiture (façon F1 25) =====================
   Chaque choc abîme les pièces proches du point d'impact : un choc à l'arrière n'atteint pas un moteur placé à l'avant,
   un choc sur le flanc d'une monoplace touche le ponton et ses radiateurs, pas l'aileron avant.
   Douze pièces notées de 0 (neuve) à 100 (détruite) : aileron (ou pare-chocs) avant et arrière, moteur, refroidissement,
   boîte de vitesses, fond plat, flancs gauche et droit, suspensions des quatre roues.
   Elles décident des performances perdues (carPerf, 05-car.js), de la fumée (moteur seulement) et de la vapeur (radiateurs),
   du schéma de la voiture affiché en course (15zzm-schema.js) et des pièces que les mécaniciens changent aux stands. */
const PIECES = ['fw', 'rw', 'eng', 'cool', 'gbx', 'floor', 'sideL', 'sideR', 'sFL', 'sFR', 'sRL', 'sRR'];
const OPEN_WHEEL = new Set(['f1', 'fr', 'fs', 'fe', 'indy', 'sprint', 'midget', 'kart', 'mower', 'mod']);
const Pieces = (() => {
  /* fragilité : part du choc qu'une pièce encaisse quand il la touche en plein */
  const K = { fw: 2.1, rw: 1.8, eng: 1.0, cool: 1.3, gbx: 1.1, floor: 0.25, sideL: 1.3, sideR: 1.3, sFL: 1.25, sFR: 1.25, sRL: 1.25, sRR: 1.25 };
  const ZERO = Object.freeze(Object.fromEntries(PIECES.map((k) => [k, 0])));
  const lay = new Map();
  /* emplacement de chaque pièce (repère de la voiture : x vers la gauche, z vers l'avant) et rayon d'atteinte (m) */
  function layout(car) {
    const hl = car.hl || 2.4, hw = car.hw || 0.98, key = car.kind + ':' + hl.toFixed(2) + ':' + hw.toFixed(2);
    let L = lay.get(key); if (L) return L;
    const wb = (car.wb || 2.7) / 2, E = engineAt(car), rear = E[2] < 0, side = Math.abs(E[0]) > 0.2, sw = Math.max(0.8, hl * 0.42);
    L = {
      fw: [[0, hl - 0.15, 0.8]], rw: [[0, -hl + 0.2, 0.8]], eng: [[E[0], E[2], 0.85]],
      gbx: [[E[0] * 0.5, rear ? Math.max(-hl + 0.4, E[2] - 0.75) : side ? E[2] - 0.2 : Math.max(-0.3, E[2] - 1.4), 0.7]],
      cool: side ? [[E[0], E[2] + 0.3, 0.6]] : rear ? [[hw * 0.62, -0.15, 0.7], [-hw * 0.62, -0.15, 0.7]] : [[0, Math.min(hl - 0.35, E[2] + 0.6), 0.7]],          // radiateurs : à côté du moteur d'un kart, dans les pontons d'une monoplace, derrière la calandre ailleurs
      sideL: [[hw, 0, sw]], sideR: [[-hw, 0, sw]],
      sFL: [[hw * 0.9, wb, 0.75]], sFR: [[-hw * 0.9, wb, 0.75]], sRL: [[hw * 0.9, -wb, 0.75]], sRR: [[-hw * 0.9, -wb, 0.75]]
    };
    lay.set(key, L); return L;
  }
  const ensure = (car) => car.pz || (car.pz = Object.assign({}, ZERO));
  function weight(pts, lx, lz) {
    let w = 0;
    for (const p of pts) { const dx = lx - p[0], dz = lz - p[1]; w = Math.max(w, Math.exp(-(dx * dx + dz * dz) / (2 * p[2] * p[2]))); }
    return w;
  }
  /* un choc de force amount au point (lx, lz) de la voiture */
  function hit(car, amount, lx, lz) {
    const Z = ensure(car), L = layout(car);
    for (const k of PIECES) {
      if (k === 'floor') { if (amount >= 8) Z.floor = Math.min(100, Z.floor + amount * K.floor); continue; }          // le fond ne prend que les gros chocs
      const w = weight(L[k], lx, lz); if (w < 0.03) continue;
      Z[k] = Math.min(100, Z[k] + amount * K[k] * w);
    }
    if (Z.eng >= 100 && Mech.limp(car)) Z.eng = 99; if (Z.eng >= 100 && !car.out) { car.out = true; car.failMsg = 'engine'; }          // moteur détruit par le choc : voiture arrêtée
  }
  /* frottement contre un mur ou une autre voiture : flancs et fond */
  function scrape(car, d) { const Z = ensure(car); Z.sideL = Math.min(100, Z.sideL + d * 0.35); Z.sideR = Math.min(100, Z.sideR + d * 0.35); Z.floor = Math.min(100, Z.floor + d * 0.2); }
  /* débris roulés : l'avant prend, la calandre se bouche */
  function debris(car) { const Z = ensure(car); Z.fw = Math.min(100, Z.fw + 3); Z.floor = Math.min(100, Z.floor + 2); Z.cool = Math.min(100, Z.cool + 2); }
  /* tonneau : tout prend, l'aileron arrière surtout */
  function flip(car) { const Z = ensure(car); for (const k of PIECES) Z[k] = Math.min(100, Z[k] + (k === 'rw' ? 45 : k === 'eng' || k === 'gbx' ? 10 : 18)); }
  /* départ avec une voiture déjà abîmée (défis) : carrosserie et suspensions, mécanique intacte */
  function preset(car, dmg) { const Z = ensure(car); Z.fw = Math.min(100, dmg * 1.3); Z.rw = Math.min(100, dmg * 1.1); Z.floor = Math.min(100, dmg * 0.6); Z.sideL = Z.sideR = Math.min(100, dmg * 0.5); Z.sFL = Z.sRR = Math.min(100, dmg * 0.4); }
  function reset(car) { const Z = ensure(car); for (const k of PIECES) Z[k] = 0; }
  function scale(car, k) { const Z = ensure(car); for (const p of PIECES) Z[p] *= k; }
  /* pièces que les mécaniciens changent pendant un arrêt (au-delà de ce seuil, on remplace au lieu de redresser) */
  function toChange(car, min) {
    const Z = car.pz; if (!Z) return [];
    const m = min == null ? 30 : min, out = [];
    if (Z.fw >= m || (car.lost & 4)) out.push('fw');
    if (Z.rw >= m || (car.lost & 2)) out.push('rw');
    for (const k of ['sFL', 'sFR', 'sRL', 'sRR']) if (Z[k] >= m + 15) out.push(k);
    return out;
  }
  /* effets sur les performances, en plus de ceux de la carrosserie (appelé par Mech.perf) : l'appui perdu se sent à haute vitesse */
  function perf(car, out, vr) {
    const Z = car.pz; if (!Z) return;
    const aeroK = 0.4 + 1.5 * (car.P.aero || 0);
    out.grip *= 1 - (0.06 * Z.fw + 0.07 * Z.rw + 0.04 * Z.floor) / 100 * vr * vr * aeroK;
  }
  /* boîte englobante d'une pièce détachable de la carrosserie (repère de la voiture), au repos : les mécaniciens portent une pièce de cette taille */
  function partBox(car, id) {
    const geo = car.geo, part = geo && geo.userData.part, rp = car.restPos; if (!part || !rp) return null;
    const key = '_pb' + id; if (car[key] && car[key].geo === geo) return car[key].b;
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, n = 0;
    for (let i = 0; i < part.length; i++) if (part[i] === id) { const x = rp[i * 3], y = rp[i * 3 + 1], z = rp[i * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; n++; }
    const b = n ? { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, cz: (z0 + z1) / 2, sx: Math.max(0.1, x1 - x0), sy: Math.max(0.04, y1 - y0), sz: Math.max(0.08, z1 - z0) } : null;
    car[key] = { geo, b }; return b;
  }
  /* pièce neuve posée : la carrosserie de cette pièce revient à l'état neuf (forme et couleur), elle n'est plus perdue */
  function restorePart(car, id) {
    const geo = car.geo, part = geo && (id > 4 ? Panneaux.tag(car) : geo.userData.part), rp = car.restPos, bc = car.baseCol; if (!part || !rp) return false;
    const a = geo.attributes.position.array, c = geo.attributes.color.array; let n = 0;
    for (let i = 0; i < part.length; i++) if (part[i] === id) { for (let k = 0; k < 3; k++) { a[i * 3 + k] = rp[i * 3 + k]; if (bc) c[i * 3 + k] = bc[i * 3 + k]; } if (car.dentAmt) car.dentAmt[i] = 0; n++; }
    car.lost &= ~(1 << id); if (!n) return false;
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; if (typeof CarFinish !== 'undefined') CarFinish.normals(geo);
    if (typeof overlayFollow === 'function') overlayFollow(car);
    return true;
  }
  /* pire état parmi les pièces (pour la radio et le schéma) */
  function worst(car) { const Z = car.pz; if (!Z) return ['', 0]; let k = '', v = 0; for (const p of PIECES) if (Z[p] > v) { v = Z[p]; k = p; } return [k, v]; }
  return { PIECES, ZERO, K, layout, ensure, hit, scrape, debris, flip, preset, reset, scale, toChange, perf, worst, partBox, restorePart };
})();

/* nom de chaque pièce selon le véhicule : un aileron sur une monoplace, un pare-chocs sur une voiture de série */
function pieceName(car, k) {
  if (Miroir.s < 0) k = k.replace(/(L|R)$/, (c) => (c === 'L' ? 'R' : 'L'));          // course en miroir : la gauche est à droite
  const ow = OPEN_WHEEL.has(car.kind), kd = car.kind;
  if (k === 'fw') return kd === 'kart' || kd === 'mower' ? 'Carénage avant' : ow && kd !== 'sprint' && kd !== 'midget' && kd !== 'mod' ? 'Aileron avant' : 'Avant';
  if (k === 'rw') return kd === 'sprint' || kd === 'mod' ? 'Aileron de toit' : kd === 'heavy' ? 'Déflecteur' : ow && kd !== 'midget' && kd !== 'kart' && kd !== 'mower' ? 'Aileron arrière' : ['gt', 'hyper', 'proto', 'drift', 'monster', 'truck', 'tour'].includes(kd) ? 'Aileron arrière' : 'Arrière';
  return { eng: 'Moteur', cool: 'Refroidissement', gbx: 'Boîte de vitesses', floor: 'Fond plat', sideL: ow ? 'Ponton gauche' : 'Flanc gauche', sideR: ow ? 'Ponton droit' : 'Flanc droit',
    sFL: 'Suspension avant gauche', sFR: 'Suspension avant droite', sRL: 'Suspension arrière gauche', sRR: 'Suspension arrière droite' }[k] || k;
}

Object.assign(I18N.en, {
  'Carénage avant': 'Front fairing', 'Aileron avant': 'Front wing', 'Avant': 'Front', 'Aileron de toit': 'Top wing', 'Déflecteur': 'Roof deflector', 'Aileron arrière': 'Rear wing',
  'Moteur': 'Engine', 'Refroidissement': 'Cooling', 'Boîte de vitesses': 'Gearbox', 'Ponton gauche': 'Left sidepod', 'Ponton droit': 'Right sidepod',
  'Flanc gauche': 'Left side', 'Flanc droit': 'Right side', 'Suspension avant gauche': 'Front-left suspension', 'Suspension avant droite': 'Front-right suspension',
  'Suspension arrière gauche': 'Rear-left suspension', 'Suspension arrière droite': 'Rear-right suspension',
  'perdu': 'lost', 'Dégâts {n} % : {list}.': 'Damage {n}%: {list}.', 'Dégâts {n} %.': 'Damage {n}%.', 'Le moteur est intact.': 'The engine is intact.'
});

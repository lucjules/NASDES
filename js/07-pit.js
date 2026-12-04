'use strict';
/* =====================================================================
   5c. STANDS : équipe de mécaniciens (6 par boîte, visibles seulement pendant l'arrêt) et trajectoire dans la voie
   ===================================================================== */
const PitCrew = (() => {
  /* OVALIA 4 : nombre de mécaniciens selon le type de stands (2 en karting, 8 aux garages), boîtes jusqu'à 30 */
  const PT = CFG.pit, PER = 8, N = CFG.race.maxCars * PER;
  const bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.95, 0.38), new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  bodies.frustumCulled = heads.frustumCulled = false;
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), col = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0), fr = {};
  /* [décalage le long de la voie, décalage vers le fond de la boîte, rôle] — les premiers servent d'abord : 2 en karting (roues), 8 aux garages */
  const SPOT = [[-1.7, 1.6, 0], [1.7, 1.6, 0], [3.4, 0, 1], [-1.7, -1.6, 0], [1.7, -1.6, 0], [-3.4, 0, 1], [-0.4, 1.8, 2], [4.4, 2.2, 3]];
  for (let i = 0; i < N; i++) { bodies.setMatrixAt(i, ZERO); heads.setMatrixAt(i, ZERO); bodies.setColorAt(i, col.setRGB(1, 1, 1)); heads.setColorAt(i, col.setRGB(0.95, 0.78, 0.6, THREE.SRGBColorSpace)); }
  let dirty = true;
  function show(stall, car, t) {
    if (stall < 0 || stall >= CFG.race.maxCars) return;
    const f = Track.frame(PT.stall0 + PT.gap * stall, fr), fx = Math.sin(f.th), fz = Math.cos(f.th), n = clamp(PT.crew || 6, 1, PER), sm = PT.kind === 'kart' || PT.kind === 'mower' ? 0.6 : 1;
    for (let j = 0; j < PER; j++) {
      const i = stall * PER + j;
      if (j >= n) { bodies.setMatrixAt(i, ZERO); heads.setMatrixAt(i, ZERO); continue; }
      const ds = SPOT[j][0] * sm, dl = SPOT[j][1] * sm, role = SPOT[j][2], jump = Math.abs(Math.sin(t * 8 + j * 1.3)) * (role === 0 ? 0.2 : 0.1);
      const x = f.x + f.lx * (PT.stallLat + dl) + fx * ds, z = f.z + f.lz * (PT.stallLat + dl) + fz * ds;
      const face = role !== 1 ? Math.atan2(-f.lx * Math.sign(dl || 1), -f.lz * Math.sign(dl || 1)) : Math.atan2(ds > 0 ? -fx : fx, ds > 0 ? -fz : fz);      // tournés vers la voiture
      q.setFromAxisAngle(Y, face);
      m.compose(v.set(x, 0.48 + jump, z), q, sc); bodies.setMatrixAt(i, m);
      m.compose(v.set(x, 1.2 + jump, z), q, sc); heads.setMatrixAt(i, m);
      bodies.setColorAt(i, col.setHex(role === 0 ? car.color : role === 3 ? 0xffd23f : 0xf2f4f7));
      heads.setColorAt(i, col.setHex(role === 0 ? 0xf2f4f7 : 0xffd23f));
    }
    dirty = true;
  }
  function hide(stall) { if (stall < 0 || stall >= CFG.race.maxCars) return; for (let j = 0; j < PER; j++) { bodies.setMatrixAt(stall * PER + j, ZERO); heads.setMatrixAt(stall * PER + j, ZERO); } dirty = true; }
  function flush() {
    if (!dirty) return; dirty = false;
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; bodies.instanceColor.needsUpdate = heads.instanceColor.needsUpdate = true;
  }
  function clear() { for (let k = 0; k < CFG.race.maxCars; k++) hide(k); flush(); }
  return { add(scene) { scene.add(bodies); scene.add(heads); }, show, hide, flush, clear };
})();

/* trajectoire dans la voie des stands, en (abscisse signée ss, écart latéral) : bretelle d'entrée, voie, approche de la boîte, sortie */
const Pit = (() => {
  const PT = CFG.pit, apr = () => Track.apronLat - 1.5;      // sur l'accotement, juste avant la bretelle
  const stallS = (k) => PT.stall0 + PT.gap * k;
  /* boîte attribuée au départ (PitLayout.assign) ou place prise dans la zone commune (PitLayout.take) */
  const stallOf = (car) => (car.pitSpot != null ? car.pitSpot : car.pitStall != null ? car.pitStall : Math.abs(car.idx | 0) % Math.max(1, PT.count));
  function targetLat(p, ss) {
    if (p.stage === 'in') {
      if (ss < PT.entryS) return lerp(p.lat0, apr(), smooth01((ss - p.takeS) / (PT.entryS - p.takeS)));
      if (ss < PT.laneStart) return lerp(apr(), PT.lat, smooth01((ss - PT.entryS) / (PT.laneStart - PT.entryS)));
      if (ss < p.sStall - 30 || p.pass || p.queue) return PT.lat;          // pénalité : on traverse la voie sans s'arrêter ; zone commune pleine : on attend dans la voie
      return lerp(PT.lat, PT.stallLat, smooth01((ss - (p.sStall - Math.min(30, PT.gap * 2.2 + 8))) / Math.min(23, PT.gap * 2.2 + 1)));     // axe de la boîte atteint 7 m avant l'arrêt (plus court quand les boîtes sont serrées)
    }
    if (ss < p.sStall + 21) return lerp(PT.stallLat, PT.lat, smooth01((ss - (p.sStall - 1.5)) / Math.min(14, PT.gap * 1.3 + 3)));          // on braque tout de suite vers la voie
    if (ss < PT.laneEnd) return PT.lat;
    if (ss < PT.exitS) return lerp(PT.lat, apr(), smooth01((ss - PT.laneEnd) / (PT.exitS - PT.laneEnd)));
    return lerp(apr(), Track.HW * 0.5, smooth01((ss - PT.exitS) / 50));
  }
  /* vitesse maximale à cette abscisse : freinage avant la voie (10 m/s²), 60 km/h dans la voie, arrêt précis dans la boîte */
  function speedCap(p, ss) {
    let v = 1e9;
    if (ss < PT.laneStart) v = Math.sqrt(PT.limit * PT.limit + 2 * 6 * (PT.laneStart - ss));     // freinage progressif (6 m/s²) : ceux qui suivent ont le temps de réagir
    else if (ss < PT.laneEnd) v = PT.limit;
    if (p.stage === 'in' && !p.pass) { const d = p.sStall - ss; if (d < 60) v = Math.min(v, Math.sqrt(2 * 5 * Math.max(d - 0.3, 0)) + 0.3); }
    return v;
  }
  return { stallS, stallOf, targetLat, speedCap };
})();


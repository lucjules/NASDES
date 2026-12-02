'use strict';
/* =====================================================================
   5c. STANDS : équipe de mécaniciens (6 par boîte, visibles seulement pendant l'arrêt) et trajectoire dans la voie
   ===================================================================== */
const PitCrew = (() => {
  const PT = CFG.pit, PER = 6, N = PT.count * PER;
  const bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.95, 0.38), new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  bodies.frustumCulled = heads.frustumCulled = false;
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), col = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0), fr = {};
  const SPOT = [[-1.7, 2.3], [-0.55, 2.3], [0.55, 2.3], [1.7, 2.3], [3.4, 0], [-3.4, 0]];     // [décalage le long de la voie, décalage vers le mur des boîtes]
  for (let i = 0; i < N; i++) { bodies.setMatrixAt(i, ZERO); heads.setMatrixAt(i, ZERO); bodies.setColorAt(i, col.setRGB(1, 1, 1)); heads.setColorAt(i, col.setRGB(0.95, 0.78, 0.6, THREE.SRGBColorSpace)); }
  let dirty = true;
  function show(stall, car, t) {
    const f = Track.frame(PT.stall0 + PT.gap * stall, fr), fx = Math.sin(f.th), fz = Math.cos(f.th);
    for (let j = 0; j < PER; j++) {
      const i = stall * PER + j, ds = SPOT[j][0], dl = SPOT[j][1], jump = Math.abs(Math.sin(t * 8 + j * 1.3)) * (j < 4 ? 0.2 : 0.1);
      const x = f.x + f.lx * (PT.stallLat + dl) + fx * ds, z = f.z + f.lz * (PT.stallLat + dl) + fz * ds;
      const face = j < 4 ? Math.atan2(-f.lx, -f.lz) : Math.atan2(j === 4 ? -fx : fx, j === 4 ? -fz : fz);      // tournés vers la voiture
      q.setFromAxisAngle(Y, face);
      m.compose(v.set(x, 0.48 + jump, z), q, sc); bodies.setMatrixAt(i, m);
      m.compose(v.set(x, 1.2 + jump, z), q, sc); heads.setMatrixAt(i, m);
      bodies.setColorAt(i, col.setHex(j < 4 ? car.color : 0xf2f4f7));
      heads.setColorAt(i, col.setHex(j < 4 ? 0xf2f4f7 : 0xffd23f));
    }
    dirty = true;
  }
  function hide(stall) { for (let j = 0; j < PER; j++) { bodies.setMatrixAt(stall * PER + j, ZERO); heads.setMatrixAt(stall * PER + j, ZERO); } dirty = true; }
  function flush() {
    if (!dirty) return; dirty = false;
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; bodies.instanceColor.needsUpdate = heads.instanceColor.needsUpdate = true;
  }
  function clear() { for (let k = 0; k < PT.count; k++) hide(k); flush(); }
  return { add(scene) { scene.add(bodies); scene.add(heads); }, show, hide, flush, clear };
})();

/* trajectoire dans la voie des stands, en (abscisse signée ss, écart latéral) : bretelle d'entrée, voie, approche de la boîte, sortie */
const Pit = (() => {
  const PT = CFG.pit, apr = () => Track.apronLat - 1.5;      // sur l'accotement, juste avant la bretelle
  const stallS = (k) => PT.stall0 + PT.gap * k;
  const stallOf = (car) => (car.idx + 11) % PT.count;  // la voiture idx a la boîte (idx+11) % 22 : le joueur (idx 0) a celle du milieu
  function targetLat(p, ss) {
    if (p.stage === 'in') {
      if (ss < PT.entryS) return lerp(p.lat0, apr(), smooth01((ss - p.takeS) / (PT.entryS - p.takeS)));
      if (ss < PT.laneStart) return lerp(apr(), PT.lat, smooth01((ss - PT.entryS) / (PT.laneStart - PT.entryS)));
      if (ss < p.sStall - 30 || p.pass) return PT.lat;                     // pénalité : on traverse la voie sans s'arrêter
      return lerp(PT.lat, PT.stallLat, smooth01((ss - (p.sStall - 30)) / 23));     // axe de la boîte atteint 7 m avant l'arrêt
    }
    if (ss < p.sStall + 21) return lerp(PT.stallLat, PT.lat, smooth01((ss - (p.sStall + 1)) / 20));
    if (ss < PT.laneEnd) return PT.lat;
    if (ss < PT.exitS) return lerp(PT.lat, 12.5, smooth01((ss - PT.laneEnd) / (PT.exitS - PT.laneEnd)));
    return lerp(12.5, 6, smooth01((ss - PT.exitS) / 50));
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


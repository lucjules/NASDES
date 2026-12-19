'use strict';
/* =====================================================================
   4g. PROTECTIONS SOLIDES (OVALIA 4)
   Avant : seuls le mur extérieur et la barrière intérieure arrêtaient les voitures ; les piles de pneus du karting, les murs de
   pneus des virages et les autres protections n'étaient que du décor (on passait au travers), et tous les chocs faisaient
   les mêmes dégâts, contre du béton comme contre des pneus.
   Maintenant chaque bord de piste a une LIGNE DE PROTECTION solide, avec son matériau :
   - béton (murs de ville, ovales de terre, arènes) : rebond franc, dégâts pleins ;
   - mur absorbant des ovales goudronnés (type SAFER) : moins de rebond, dégâts réduits ;
   - rail (barrière intérieure rouge et blanche des circuits routiers) : un peu plus souple que le béton ;
   - pneus (karting, virages serrés des circuits routiers, arène de drift, karts et tondeuses partout) : la voiture s'enfonce
     et ralentit, peu de rebond, beaucoup moins de dégâts ;
   - bottes de paille (pelouse des tondeuses) : la protection la plus douce ;
   - cônes (tour joker du rallycross) : on peut les renverser, ils volent et restent couchés jusqu'à la course suivante.
   La ligne suit exactement ce qui est dessiné : on ne traverse plus des pneus, et on ne bute plus contre un mur invisible.
   ===================================================================== */
const BARRIER_MATS = {
  //        rebond  frottement  dégâts  absorption  dur (étincelles)
  wall:  { e: 0.25, mu: 0.30, k: 1.00, soak: 0.00, hard: true, name: 'béton' },
  safer: { e: 0.16, mu: 0.30, k: 0.70, soak: 0.08, hard: true, name: 'mur absorbant' },
  rail:  { e: 0.30, mu: 0.25, k: 0.90, soak: 0.03, hard: true, name: 'rail' },
  tyre:  { e: 0.10, mu: 0.55, k: 0.45, soak: 0.22, hard: false, puff: [0.16, 0.16, 0.17], name: 'pneus' },
  hay:   { e: 0.04, mu: 0.70, k: 0.30, soak: 0.35, hard: false, puff: [0.86, 0.74, 0.40], name: 'paille' }
};
const BARRIER_LIST = ['wall', 'safer', 'rail', 'tyre', 'hay'];

const Barriers = (() => {
  const STREET = /^(city|urban|port|riviera)$/, KART = /^(kart|kartpark)$/;
  const R = { def: null, total: 0, n: 0, oLat: null, oMat: null, iLat: null, iMat: null, runs: [], disc: null, key: '' };
  const f = {}, g = {}, h = {};
  /* côté vers lequel tourne la piste en s : +1 (vers l'intérieur, lat > 0), -1 (vers l'extérieur), 0 en ligne droite ; rayon */
  function turn(s) {
    Track.frame(s - 6, f); Track.frame(s, g); Track.frame(s + 6, h);
    const mx = (f.x + h.x) / 2 - g.x, mz = (f.z + h.z) / 2 - g.z, d = Math.hypot(mx, mz);
    if (d < 1e-4) return { side: 0, r: Infinity };
    const chord = Math.hypot(h.x - f.x, h.z - f.z) / 2, r = (chord * chord + d * d) / (2 * d);
    return { side: mx * g.lx + mz * g.lz > 0 ? 1 : -1, r };
  }
  /* règles : type de circuit et catégorie */
  function plan(d, disc) {
    const th = d.theme || '', dirt = !!Track.dirt, bank = d.bankDeg > 0, road = !!(d.segs && d.segs.some((q) => q[0] === 'A' && q[1] < 0)) && !bank;
    const small = /^(kart|mower)$/.test(disc || '');
    const P = { outer: 'wall', inner: road && !STREET.test(th) ? 'rail' : 'wall', kartLine: KART.test(th) || !!d.kart, hayLine: d.id === 'lawn', cornerTyres: 0 };
    if (bank && !dirt && !/^(scrap|stadium)$/.test(th)) P.outer = 'safer';                                   // ovale goudronné : murs absorbants
    if (th === 'driftzone') P.cornerTyres = 60;                                                               // arène de drift : pneus dans les virages serrés
    else if (road && !STREET.test(th) && d.apronOuter > 0 && d.wallGap >= 2) P.cornerTyres = 120;            // circuit routier : pneus devant les murs des virages
    if (small && !P.kartLine && !P.hayLine) P.cornerTyres = Math.max(P.cornerTyres, 400);                     // karts et tondeuses sur un grand circuit : pneus dans tous les virages
    return P;
  }
  const idx = (s) => { const k = Math.floor(Track.wrap(s)); return k >= R.n ? R.n - 1 : k; };
  /* zone des stands, côté intérieur : on n'y met ni pneus ni paille (la voie doit rester ouverte) */
  function pitZone(s) { const PT = CFG.pit; if (!PT.K || PT.none) return false; const ss = Track.sSigned(s); return ss > PT.entryS - 12 && ss < PT.exitS + 12; }
  function build(disc) {
    const d = Track.def, n = Math.max(8, Math.ceil(Track.total)), P = plan(d, disc), HW = Track.HW;
    Object.assign(R, { def: d, total: Track.total, n, disc, oLat: new Float32Array(n), oMat: new Uint8Array(n), iLat: new Float32Array(n), iMat: new Uint8Array(n), runs: [], plan: P });
    const M = (m) => BARRIER_LIST.indexOf(m);
    const tyreR = new Float32Array(n), tyreS = new Int8Array(n), regL = new Float32Array(n), regM = new Uint8Array(n);
    if (P.cornerTyres) for (let k = 0; k < n; k++) { const t = turn(k + 0.5); if (t.r < P.cornerTyres) { tyreR[k] = 1; tyreS[k] = t.side; } }
    // un virage de quelques mètres ne fait pas un mur de pneus ; on prolonge un peu en sortie de virage (là où l'on tire tout droit)
    if (P.cornerTyres) { const ext = new Int8Array(n); for (let k = 0; k < n; k++) if (tyreR[k]) for (let j = 0; j <= 18; j++) { const q = (k + j) % n; if (!tyreR[q] && !ext[q]) ext[q] = tyreS[k]; } for (let k = 0; k < n; k++) if (ext[k] && !tyreR[k]) { tyreR[k] = 1; tyreS[k] = ext[k]; } }
    for (let k = 0; k < n; k++) {
      const s = k + 0.5, pitIn = Track.innerAt ? Track.innerAt(s) : Track.infLat, pz = pitZone(s);
      let oL = Track.wallLat, oM = M(P.outer), iL = pitIn, iM = pitIn !== Track.infLat ? M('wall') : M(P.inner);
      if (P.kartLine) { oL = -(HW + 1.6) + 0.42; oM = M('tyre'); if (!pz) { iL = Math.min(iL, HW + 1.6 - 0.42); iM = M('tyre'); } }
      else if (P.hayLine) { oL = -(HW + 1.3) + 0.3; oM = M('hay'); if (!pz) { iL = Math.min(iL, HW + 1.3 - 0.3); iM = M('hay'); } }
      else if (tyreR[k]) {
        if (tyreS[k] > 0) { oL = Track.wallLat + 1.25; oM = M('tyre'); }                                      // virage vers l'intérieur : pneus devant le mur extérieur
        else if (!pz && pitIn === Track.infLat) { iL = Track.infLat - 1.25; iM = M('tyre'); }                 // virage à droite : pneus devant la barrière intérieure
      }
      R.oLat[k] = oL; R.oMat[k] = oM; R.iLat[k] = iL; R.iMat[k] = iM;
      // barrière intérieure « normale » (sans les stands) : sert aux biais d'entrée et de sortie
      let rL = Track.infLat, rM = M(P.inner);
      if (P.kartLine) { rL = HW + 1.6 - 0.42; rM = M('tyre'); } else if (P.hayLine) { rL = HW + 1.3 - 0.3; rM = M('hay'); } else if (tyreR[k] && tyreS[k] < 0) { rL = Track.infLat - 1.25; rM = M('tyre'); }
      regL[k] = rL; regM[k] = rM;
    }
    // entrée et sortie des stands : la barrière intérieure rejoint la ligne du circuit en biais (avant : elle passait d'un coup
    // de 18 m à 7 m, 12 m après la sortie, et éjectait le kart encore dans la voie) ; une ligne de pneus guide vers la piste
    const PT = CFG.pit;
    if (PT.K && !PT.none) {
      const T = clamp(Track.HW * 3, 18, 40), wide = PT.laneOut + 1.2, tyre = M('tyre'), soft = (m) => (BARRIER_LIST[m] === 'hay' ? m : tyre);
      for (let d = 0; d <= T; d += 0.5) {
        const t = smooth01(d / T);
        for (const s of [PT.exitS + d, PT.entryS - d]) {
          const k = idx(s); if (!(regL[k] < wide)) continue;
          R.iLat[k] = lerp(wide, regL[k], t); R.iMat[k] = soft(regM[k]);
        }
      }
    }
    // tronçons continus (pour le dessin)
    for (const side of [-1, 1]) {
      const L = side < 0 ? R.oLat : R.iLat, Mt = side < 0 ? R.oMat : R.iMat; let a = -1;
      const base = (k) => (side < 0 ? Math.abs(L[k] - Track.wallLat) < 0.01 : Math.abs(L[k] - (Track.innerAt ? Track.innerAt(k + 0.5) : Track.infLat)) < 0.01);
      for (let k = 0; k <= n; k++) {
        const on = k < n && !base(k) && (BARRIER_LIST[Mt[k]] === 'tyre' || BARRIER_LIST[Mt[k]] === 'hay');
        if (on && a < 0) a = k;
        if ((!on || (k < n && a >= 0 && (Mt[k] !== Mt[a] || Math.abs(L[k] - L[a]) > 0.01))) && a >= 0) { R.runs.push({ side, s0: a, s1: k, lat: L[a], mat: BARRIER_LIST[Mt[a]] }); a = on ? k : -1; }
      }
    }
    R.key = d.id + '|' + Track.total + '|' + (disc || '') + '|' + (PitLayout.key || '');
    return R;
  }
  /* limites et matériaux à l'abscisse s (repli sur les murs du circuit si rien n'est construit pour ce circuit) */
  const ok = () => R.def === Track.def && R.total === Track.total;
  function outer(s) { return ok() ? R.oLat[idx(s)] : Track.wallLat; }
  function inner(s) { return ok() ? R.iLat[idx(s)] : (Track.innerAt ? Track.innerAt(s) : Track.infLat); }
  function outerMat(s) { return BARRIER_MATS[ok() ? BARRIER_LIST[R.oMat[idx(s)]] : 'wall']; }
  function innerMat(s) { return BARRIER_MATS[ok() ? BARRIER_LIST[R.iMat[idx(s)]] : 'wall']; }
  /* séparation entre la piste et la voie des stands (karting, tondeuses, circuits routiers et de ville), ouverte aux bretelles ; NaN : aucune */
  const DIV_KINDS = { kart: 'tyre', mower: 'hay', garage: 'wall', street: 'wall' };
  let dvC = null, dvA = NaN, dvB = NaN, dvL = NaN, dvKind = '';
  function dividerSpan() { const PT = CFG.pit; if (PT.laneStart === dvA && PT.laneEnd === dvB && PT.laneIn === dvL && PT.kind === dvKind && !PT.none) return dvC; dvA = PT.laneStart; dvB = PT.laneEnd; dvL = PT.laneIn; dvKind = PT.kind; dvC = dividerCalc(); return dvC; }
  function dividerCalc() { const PT = CFG.pit; if (!PT.K || PT.none || !DIV_KINDS[PT.kind] || PT.laneEnd - PT.laneStart < 25) return null; const mat = DIV_KINDS[PT.kind], half = mat === 'tyre' ? 0.42 : mat === 'hay' ? 0.3 : 0.2; return { s0: PT.laneStart + 10, s1: PT.laneEnd - 3, lat: PT.laneIn - 0.2 - half, half, mat }; }
  function divider(s) { const d = dividerSpan(); if (!d) return NaN; const ss = Track.sSigned(s); return ss > d.s0 && ss < d.s1 ? d.lat : NaN; }
  function dividerMat() { const d = dividerSpan(); return BARRIER_MATS[d ? d.mat : 'wall']; }
  return { build, outer, inner, outerMat, innerMat, divider, dividerMat, dividerSpan, plan, turn, get runs() { return R.runs; }, get data() { return R; } };
})();

/* ---------- cônes que l'on peut renverser ---------- */
const Cones = (() => {
  const L = [], MAX = 160, ZERO = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), pj = {};
  let mesh = null, dirty = false;
  function reset() { L.length = 0; mesh = null; }
  function add(x, z, y) { if (L.length < MAX) L.push({ x0: x, z0: z, y0: y || 0, x, z, y: y || 0, vx: 0, vz: 0, vy: 0, rx: 0, ry: 0, w: 0, down: false, fly: false }); }
  function build(parent) {
    if (!L.length) return;
    const geo = new THREE.ConeGeometry(0.22, 0.62, 10).translate(0, 0.31, 0), col = new Float32Array(geo.attributes.position.count * 3), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), band = y > 0.32 && y < 0.44; col[i * 3] = band ? 0.95 : 1; col[i * 3 + 1] = band ? 0.95 : 0.24; col[i * 3 + 2] = band ? 0.95 : 0.02; }          // orange, bande blanche
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), L.length); mesh.frustumCulled = false; parent.add(mesh);
    restore();
  }
  function restore() { for (const c of L) Object.assign(c, { x: c.x0, z: c.z0, y: c.y0, vx: 0, vz: 0, vy: 0, rx: 0, ry: 0, w: 0, down: false, fly: false }); dirty = true; draw(); }
  function draw() {
    if (!mesh) return;
    L.forEach((c, i) => { E.set(c.rx, c.ry, 0, 'YXZ'); Q.setFromEuler(E); M.compose(V.set(c.x, c.y, c.z), Q, S1); mesh.setMatrixAt(i, M); });
    mesh.instanceMatrix.needsUpdate = true; dirty = false;
  }
  function update(dt, cars) {
    if (!mesh || !L.length) return;
    for (const c of L) {
      for (const car of cars) {
        if (car.gone) continue; const dx = c.x - car.x, dz = c.z - car.z; if (dx * dx + dz * dz > 2.9 * 2.9) continue;
        const sn = Math.sin(car.th), cs = Math.cos(car.th), fwd = dx * sn + dz * cs, side = dx * cs - dz * sn;
        if (Math.abs(fwd) > (car.hl || 2.4) + 0.2 || Math.abs(side) > (car.hw || 0.98) + 0.2) continue;
        const v = Math.hypot(car.vx, car.vz); if (v < 0.8 || c.fly) continue;
        // renversé : il part devant la voiture, tourne sur lui-même et retombe couché
        c.fly = true; c.down = true; c.vx = car.vx * 0.9 + (Game.srand() - 0.5) * 3 + (side >= 0 ? cs : -cs) * 1.5; c.vz = car.vz * 0.9 + (Game.srand() - 0.5) * 3 - (side >= 0 ? sn : -sn) * 1.5; c.vy = 1.5 + Math.min(5, v * 0.12); c.w = 6 + Game.srand() * 8; c.ry = Math.atan2(c.vx, c.vz);
        car.vx *= 0.997; car.vz *= 0.997;                                                                      // un cône ne pèse rien : à peine un frein
        if (car === Game.player && v > 4) Sound.beep && Sound.beep(260, 0.05, 0.08);
      }
      if (c.fly) {
        c.vy -= 18 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += c.w * dt;
        Track.project(c.x, c.z, pj); const gy = (Track.elevAt ? Track.elevAt(pj.s) : 0) + Track.heightAt(pj.bank || 0, pj.lat);
        if (c.y <= gy) { c.y = gy; if (c.vy < -2.5) { c.vy *= -0.25; c.vx *= 0.6; c.vz *= 0.6; } else { c.fly = false; c.rx = Math.PI / 2; c.vx = c.vz = c.vy = c.w = 0; } }
        dirty = true;
      }
    }
    if (dirty) draw();
  }
  /* rallycross : couloir du tour joker balisé de cônes (des deux côtés) */
  function joker() {
    const J = Track.def.joker; if (!J) return; const s0 = J.u0 * Track.total, s1 = J.u1 * Track.total, f = {};
    for (let s = s0; s <= s1; s += 6) { Track.frame(s, f); for (const lat of [Track.HW + 0.9, Track.HW + 8.2]) add(f.x + f.lx * lat, f.z + f.lz * lat, (Track.elevAt ? Track.elevAt(s) : 0) + Track.heightAt(f.bank, lat)); }
  }
  return { reset, add, build, restore, update, joker, get list() { return L; }, fbState: () => ({ L }), fbSet() { dirty = true; draw(); } };          // flashback (15zzl-flashback.js)
})();

/* ---------- dessin des pneus et de la paille (le béton et la barrière intérieure sont dessinés par 04-world.js) ---------- */
function buildBarriers(B, LEVEL) {
  const f = {}, TY = rgb(0x1a1c20), TYD = rgb(0x111214), RED = rgb(0xd62839), WH = rgb(0xf2f4f7), HAY = rgb(0xd9b55a), HAYD = rgb(0xb8933e), BELT = [rgb(0xd62839), rgb(0xf2f4f7)];
  // pile de 2 pneus = un seul cylindre ouvert + le dessus (plan 2027, lot 3) : le dessous et le contact entre les deux pneus ne se voient jamais ;
  // avant : 2 cylindres fermés, 56 triangles par pile en Ultra bas (115 000 sur un kartodrome), maintenant 21, à l'image identique.
  // En Ultra bas, les bordures de karting deviennent un muret continu de même hauteur (6 triangles tous les 2 m au lieu de 50)
  const segs = LEVEL >= 2 ? 10 : 7, cyl = new THREE.CylinderGeometry(0.42, 0.42, 0.6, segs, 1, true).toNonIndexed(), cap = new THREE.CircleGeometry(0.42, segs).rotateX(-Math.PI / 2).translate(0, 0.3, 0).toNonIndexed(), bale = new THREE.BoxGeometry(1.1, 0.48, 0.55), Mx = new THREE.Matrix4(), Qy = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  const P = (s, lat, y) => { Track.frame(s, f); const x = f.x + f.lx * lat, z = f.z + f.lz * lat; return [x, y + Track.heightAt(f.bank, lat) + Track.bridgeY(s, x, z), z]; };          // pont : voir 04-world.js
  const tyreStack = (x, y0, z, top) => { Mx.makeTranslation(x, y0 + 0.3, z); B.addGeo(cyl, Mx, () => TY); B.addGeo(cap, Mx, () => top); };
  const D = Barriers.data, kartish = D.plan && (D.plan.kartLine);
  const STK = new Map(), sk = (x, z) => Math.floor(x) + ',' + Math.floor(z);
  const stackNear = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = STK.get(sk(x + a, z + b)); if (L) for (const q of L) if (Math.hypot(q[0] - x, q[1] - z) < 0.86) return true; } return false; };
  const stackAdd = (x, z) => { const k = sk(x, z); let L = STK.get(k); if (!L) STK.set(k, L = []); L.push([x, z]); };
  for (const r of Barriers.runs) {
    const toTrack = r.side < 0 ? 1 : -1, back = r.lat - toTrack * (r.mat === 'hay' ? 0.6 : 0.84);          // face côté piste à r.lat ; épaisseur vers l'extérieur
    if (r.mat === 'tyre' && kartish && LEVEL >= 0) {
      // karting : vraies piles de pneus (2 de haut), bande rouge et blanche sur le dessus
      /* piles espacées de 86 cm mesurés sur place (avant : 86 cm le long de la piste ; à l'intérieur d'un virage serré, ou là où deux
         alignements se rejoignent, les piles s'emboîtaient et leurs dessus rouge et blanc se mélangeaient) */
      for (let s = r.s0; s < r.s1; s += 0.08) { const c = r.lat - toTrack * 0.42; Track.frame(s, f); const x = f.x + f.lx * c, z = f.z + f.lz * c;
        if (stackNear(x, z)) continue;
        const y0 = Track.heightAt(f.bank, c) + Track.bridgeY(s, x, z); stackAdd(x, z); tyreStack(x, y0, z, ((s / 6) | 0) & 1 ? WH : RED); }
    } else if (r.mat === 'tyre') {
      // mur de pneus (3 de haut, 2 rangées) recouvert d'une bande rouge et blanche, comme sur les grands circuits
      const H = kartish ? 0.6 : 1.0;          // Ultra bas au karting : muret à la hauteur des piles de 2 pneus
      for (let s = r.s0; s < r.s1; s += 2) { const s2 = Math.min(r.s1, s + 2), col = BELT[((s / 4) | 0) & 1]; Track.frame(s, f); const nf = [f.lx * toTrack, 0, f.lz * toTrack], nb = [-nf[0], 0, -nf[2]];
        B.quad(P(s, r.lat, 0), P(s, r.lat, H), P(s2, r.lat, H), P(s2, r.lat, 0), col, nf);
        B.quad(P(s, r.lat, H), P(s, back, H), P(s2, back, H), P(s2, r.lat, H), TYD, [0, 1, 0]);
        B.quad(P(s, back, 0), P(s2, back, 0), P(s2, back, H), P(s, back, H), TY, nb); }
      for (const [s, dir] of [[r.s0, -1], [r.s1, 1]]) { Track.frame(s, f); B.quad(P(s, r.lat, 0), P(s, back, 0), P(s, back, H), P(s, r.lat, H), TY, [Math.sin(f.th) * dir, 0, Math.cos(f.th) * dir]); }
    } else if (r.mat === 'hay') {
      // bottes de paille, deux rangs décalés
      const step = 1.15, c = r.lat - toTrack * 0.3;
      for (let s = r.s0; s < r.s1; s += step) { Track.frame(s, f); const yaw = Math.atan2(f.lx, f.lz) + Math.PI / 2, y0 = Track.heightAt(f.bank, c) + Track.bridgeY(s, f.x + f.lx * c, f.z + f.lz * c);
        for (let k = 0; k < (LEVEL >= 1 ? 2 : 1); k++) { const ds = k ? step / 2 : 0; Track.frame(s + ds, f); Qy.setFromAxisAngle(Y, yaw + (hash2(s | 0, k) - 0.5) * 0.12); Mx.compose(V.set(f.x + f.lx * c, y0 + 0.24 + k * 0.48, f.z + f.lz * c), Qy, S); B.addGeo(bale, Mx, (cx, cy, cz, nx, ny) => (ny > 0.5 ? HAY : HAYD)); } }
    }
  }
  // séparation entre la piste et la voie des stands : piles de pneus (karting), bottes de paille (tondeuses), muret de béton (circuits)
  const dv = Barriers.dividerSpan && Barriers.dividerSpan();
  if (dv) {
    const GR = rgb(0xc9ccd2), GRD = rgb(0x9a9ea6);
    for (let s = dv.s0; s < dv.s1; s += dv.mat === 'wall' ? 2 : dv.mat === 'hay' ? 1.15 : 0.86) {
      const sw = Track.wrap(s); Track.frame(sw, f); const x = f.x + f.lx * dv.lat, z = f.z + f.lz * dv.lat, y0 = Track.heightAt(f.bank, dv.lat);
      if (dv.mat === 'tyre') tyreStack(x, y0, z, ((s / 6) | 0) & 1 ? WH : RED);
      else if (dv.mat === 'hay') { Qy.setFromAxisAngle(Y, Math.atan2(f.lx, f.lz) + Math.PI / 2); Mx.compose(V.set(x, y0 + 0.24, z), Qy, S); B.addGeo(bale, Mx, (cx, cy, cz, nx, ny) => (ny > 0.5 ? HAY : HAYD)); }
      else { const s2 = Track.wrap(Math.min(dv.s1, s + 2)), a = dv.lat - dv.half, b = dv.lat + dv.half, H = 0.9, col = ((s / 8) | 0) & 1 ? GR : GRD;
        B.quad(P(sw, a, 0), P(sw, a, H), P(s2, a, H), P(s2, a, 0), col, [-f.lx, 0, -f.lz]); B.quad(P(sw, a, H), P(sw, b, H), P(s2, b, H), P(s2, a, H), GR, [0, 1, 0]); B.quad(P(sw, b, 0), P(s2, b, 0), P(s2, b, H), P(sw, b, H), col, [f.lx, 0, f.lz]); }
    }
  }
}

'use strict';
/* =====================================================================
   9zb. AUDIT JOUEUR · Lot 4 : véhicules
   - les roues tournent avec la vitesse et les roues avant braquent avec le volant (avant : collées à la carrosserie, figées) ;
     chaque roue reçoit un « os » (squelette three.js) : pas de dessin en plus, seulement pour les voitures proches de la caméra ;
   - la position du casque est notée à la construction : la vue cockpit se place dans les yeux du pilote (Lot 4, vue cockpit).
   ===================================================================== */
const WheelRig = (() => {
  const NEAR = 75;          // au-delà, les roues ne se voient plus tourner : la carrosserie fixe suffit (plus léger)
  const V = new THREE.Vector3();
  /* repère les triangles qui appartiennent à chaque roue (pneu, jante, rayons : pièces rigides dans le cylindre de la roue) */
  function tag(car) {
    const g = car.geo, ws = car.wheels; if (!g || !ws || !ws.length) return null;
    const P0 = g.attributes.position.array, P = car.restPos && car.restPos.length === P0.length ? car.restPos : P0;          // forme au repos : une roue déplacée par un choc reste reconnue (15zzyb-chassis.js)
    const mk = g.userData.mask, n = P.length / 9, wi = new Uint16Array(P.length / 3);
    const W = ws.map((w) => {
      const sg = Math.sign(w.x) || 1, xi = w.xi != null ? w.xi : w.x - sg * 0.45, xo = w.x + sg * 0.08;
      return { lo: Math.min(xi, xo) - 0.03, hi: Math.max(xi, xo) + 0.03, cx: (xi + w.x) / 2, cy: w.y, cz: w.z, R: (w.tr || w.y) * 1.05 + 0.02, w };
    });
    let any = 0;
    for (let t = 0; t < n; t++) {
      const o = t * 9; if (mk && (mk[t * 3] > 0.5)) continue;          // la carrosserie (déformable) n'est jamais une roue
      for (let k = 0; k < W.length; k++) {
        const q = W[k]; let ok = true;
        for (let v = 0; v < 3 && ok; v++) { const x = P[o + v * 3], y = P[o + v * 3 + 1], z = P[o + v * 3 + 2]; if (x < q.lo || x > q.hi || (y - q.cy) * (y - q.cy) + (z - q.cz) * (z - q.cz) > q.R * q.R) ok = false; }
        if (ok) { wi[t * 3] = wi[t * 3 + 1] = wi[t * 3 + 2] = k + 1; any++; break; }
      }
    }
    return any ? { wi, W } : null;
  }
  function drop(car) { if (car.wRig) { car.pivot.remove(car.wRig.mesh); car.wRig.mesh.skeleton.dispose(); car.wRig = null; } car.bodyMesh.visible = true; }          // audit 4 : le squelette garde une texture d'os sur la carte graphique ; sans dispose(), 14 à 16 textures de plus à chaque course
  /* chaque sommet suit l'os de sa roue (0 : la caisse) */
  function skin(g, wi) {
    const nv = wi.length, si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
    for (let i = 0; i < nv; i++) { si[i * 4] = wi[i]; sw[i * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  }
  function setup(car) {
    drop(car); car._wrGeo = car.geo;
    const t = tag(car); if (!t) return;
    const g = car.geo; skin(g, t.wi);
    const root = new THREE.Bone(), bones = [root], inv = [new THREE.Matrix4()];
    const zf = Math.max(...t.W.map((q) => q.cz));
    for (const q of t.W) {
      const b = new THREE.Bone(); b.position.set(q.cx, q.cy, q.cz); b.rotation.order = 'YXZ'; root.add(b); bones.push(b); inv.push(new THREE.Matrix4().makeTranslation(-q.cx, -q.cy, -q.cz));
      q.front = q.cz > 0 && q.cz > zf - 0.4; q.w.cx = q.cx;
    }
    const mesh = new THREE.SkinnedMesh(g, car.bodyMesh.material); mesh.add(root); mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
    mesh.castShadow = car.bodyMesh.castShadow; mesh.receiveShadow = car.bodyMesh.receiveShadow; mesh.visible = false;
    car.pivot.add(mesh); car.wRig = { mesh, bones, W: t.W, spin: 0 };
  }
  /* chaque image, après la pose de la voiture */
  function step(car, dt, camPos, allow) {
    if (car._wrGeo !== car.geo) { if (car.wRig || car._wrGeo) drop(car); car._wrGeo = null; }
    const near = allow && car.group.visible && camPos && (car.x - camPos.x) ** 2 + (car.z - camPos.z) ** 2 < NEAR * NEAR;
    if (near && !car.wRig && car._wrGeo !== car.geo && car.wheels) setup(car);
    const R = car.wRig;
    // distance parcourue vers l'avant (marche aussi au ralenti : on suit la position, pas la physique)
    const sn = Math.sin(car.th), cs = Math.cos(car.th), dx = car.x - (car._wpx == null ? car.x : car._wpx), dz = car.z - (car._wpz == null ? car.z : car._wpz);
    car._wpx = car.x; car._wpz = car.z;
    let d = dx * sn + dz * cs; if (Math.abs(d) > 6) d = 0;          // remise en piste : pas de tour de roue
    if (!R) return;
    R.mesh.visible = near; car.bodyMesh.visible = !near;
    if (!near) return;
    if (R.mesh.material !== car.bodyMesh.material) R.mesh.material = car.bodyMesh.material;
    R.mesh.castShadow = car.bodyMesh.castShadow; R.mesh.receiveShadow = car.bodyMesh.receiveShadow;
    const sp = Math.hypot(car.vx, car.vz);
    const st = clamp((car.steer || 0) + (car.pull || 0) * 0.5, -1, 1), ang = clamp(st * PH.maxSteer * (1 - Math.min(0.55, sp / 90)) - (car.sb || 0), -0.75, 0.75);          // en travers, les roues avant regardent la trajectoire
    for (let k = 0; k < R.W.length; k++) {
      const q = R.W[k], b = R.bones[k + 1], r = Math.max(0.12, q.w.tr || q.w.y);
      b.rotation.x = (b.rotation.x + d / r) % (Math.PI * 2);
      b.rotation.y = q.front ? ang : 0; b.scale.setScalar(car._whOff && (car._whOff >> k) & 1 ? 0.001 : 1);          // roue démontée pendant un arrêt (07-pit.js)
      q.w.ry = b.rotation.y;
    }
    place(car);
  }
  /* roue déplacée par un choc (15zzyb-chassis.js) : elle tourne et braque autour de son nouveau moyeu. Aussi appelé avant chaque
     rendu : un flashback ou une remise à neuf en pause changent la tôle sans faire avancer la course */
  function place(car) {
    const R = car.wRig; if (!R || typeof Chassis === 'undefined') return;
    for (let k = 0; k < R.W.length; k++) {
      const q = R.W[k], b = R.bones[k + 1], o = Chassis.off(car, k), x = q.cx + o[0], y = q.cy + o[1], z = q.cz + o[2];
      if (q.px !== x || q.py !== y || q.pz !== z) { q.px = x; q.py = y; q.pz = z; R.mesh.skeleton.boneInverses[k + 1].makeTranslation(-x, -y, -z); }
      q.w.sy = car.kind === 'kart' ? q.w.sy || 0 : debat(car, x, y, z); b.position.set(x, y + q.w.sy, z);          // kart : pas de suspension, c'est KartDyn.pose qui lève la roue intérieure
    }
  }
  /* débattement de la suspension : la caisse plonge et se penche (dp, dr), la roue garde sa hauteur au-dessus de la route.
     Avant, les roues basculaient avec la caisse : au freinage, l'avant s'enfonçait de 3 à 12 cm dans la piste */
  function debat(car, x, y, z) {
    if (car.ovRoll != null ? car.ovRoll : car.flip || car.roof) return 0;          // tonneau, sur le toit (ovRoll : replay, flashback ; avant, les roues s'y enfonçaient à chaque freinage)
    const p = car.dp || 0, r = car.dr || 0; return clamp((y + z * Math.sin(p) - x * Math.sin(r) * Math.cos(p)) / (Math.cos(r) * Math.cos(p)) - y, -0.3, 0.3);
  }
  return { step, drop, setup, place, tag, skin, NEAR };
})();

{
  /* la tête du pilote, notée à chaque construction (helmet est aussi utilisé par les silhouettes à cockpit ouvert) */
  const hm = helmet; helmet = function (B, x, y, z) { HEAD_LOG = [x, y, z]; return hm.apply(this, arguments); };
  const rb = rebuildCar; rebuildCar = function (car) { HEAD_LOG = WIPE_LOG = CABIN_LOG = null; const r = rb.apply(this, arguments); car.head = HEAD_LOG; car.wipe = WIPE_LOG; car.cabin = CABIN_LOG; car._wp = null; car._wrGeo = null; car._hoodY = null; if (car.wRig) WheelRig.drop(car); return r; };
  const sc = syncCar;
  syncCar = function (car, dt) {
    sc.apply(this, arguments);
    try { const G = Game; WheelRig.step(car, dt || 0, G.camera ? G.camera.position : null, G.lookLevel() >= 1); }
    catch (e) { if (!syncCar._werr) { syncCar._werr = 1; console.warn(e); } }
  };
}

/* =====================================================================
   Essuie-glaces : sous la pluie, les deux bras balaient le pare-brise des voitures à carrosserie creuse (05t-stockcar.js), pour le
   joueur et les voitures toutes proches, dans toutes les vues. Au sec, ils finissent leur course et se couchent.
   Les sommets des bras (pièces 5 et 6 de la carrosserie) tournent autour de leur axe : aucun objet en plus.
   ===================================================================== */
const Wipers = (() => {
  const NEAR = 22, OPEN = 1.5, A = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(); let last = 0, list = [];
  /* sommets de chaque bras, axe (perpendiculaire au pare-brise), repérés une fois par carrosserie */
  function prep(c) {
    const g = c.geo, pt = g.userData.part; if (!pt || !c.wipe || !c.restPos) return null;
    const arms = c.wipe.map(([tag, a, e, u]) => { const v = []; for (let i = 0; i < pt.length; i++) if (pt[i] === tag) v.push(i); U.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]); W.set(u[0] - a[0], u[1] - a[1], u[2] - a[2]); A.crossVectors(U, W); if (A.z < 0) A.negate(); return { v, a, ax: A.clone().normalize() }; });
    return { g, arms, ph: 0, at: 0, ver: -1 };
  }
  function turn(c, w, ang) {
    const P = w.g.attributes.position, R = c.restPos; if (R.length !== P.array.length) return;
    const full = P.version !== w.ver; P.clearUpdateRanges();          // la tôle vient de changer (choc) : tout renvoyer
    for (const m of w.arms) {
      if (!m.v.length) continue; Q.setFromAxisAngle(m.ax, ang); let lo = 1e9, hi = -1;
      for (const i of m.v) { U.set(R[i * 3] - m.a[0], R[i * 3 + 1] - m.a[1], R[i * 3 + 2] - m.a[2]).applyQuaternion(Q); P.array[i * 3] = U.x + m.a[0]; P.array[i * 3 + 1] = U.y + m.a[1]; P.array[i * 3 + 2] = U.z + m.a[2]; if (i < lo) lo = i; if (i > hi) hi = i; }
      if (!full) P.addUpdateRange(lo * 3, (hi - lo + 1) * 3);
    }
    P.needsUpdate = true; w.ver = P.version; w.at = ang;
  }
  function update(G) {
    const now = performance.now(), dt = clamp((now - last) / 1000, 0, 0.05); last = now;
    const st = G.race && G.race.state, rain = st && st !== 'menu' && !(G._tunIn > 0.5) ? Weather.rain : 0, p = G.player; if (!p) return;
    if (rain > 0.05 && Look.level >= 2) { list = [p]; for (const c of G.cars) if (c !== p && !c.gone && c.wipe && list.length < 4 && (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < NEAR * NEAR) list.push(c); }
    const all = new Set(list); for (const c of G.cars) if (c._wp && c._wp.at) all.add(c);
    for (const c of all) {
      if (!c.wipe) continue; let w = c._wp; if (!w || w.g !== c.geo) w = c._wp = prep(c); if (!w) continue;
      const go = rain > 0.05 && list.includes(c); if (!go && !w.ph) { if (w.at) turn(c, w, 0); continue; }
      w.ph += dt * TAU / (rain > 0.45 ? 0.95 : 1.5); if (w.ph >= TAU) w.ph = go ? w.ph - TAU : 0;
      turn(c, w, OPEN * (0.5 - 0.5 * Math.cos(w.ph)));
    }
    if (rain <= 0.05) list = [];
  }
  return { update };
})();

/* =====================================================================
   Vue cockpit (touche C) : avant, toute la voiture du joueur était cachée et l'écran était vide.
   Maintenant : les yeux à la place du casque, la voiture reste visible (capot, nez, roues avant qui braquent),
   avec un volant qui tourne, des gants, des bras, et un tableau de bord (compte-tours, vitesse, rapport).
   Voitures fermées : montants, haut du pare-brise, pavillon et bas des vitres.
   ===================================================================== */
const Cockpit = (() => {
  const CLOSED = { stock: 1, late: 1, gt: 1, hyper: 1, proto: 1, vintage: 1, truck: 1, legends: 1, derby: 1, drift: 1, rx: 1, monster: 1, mod: 1, tour: 1, heavy: 1 };
  const NONE = {};
  /* un peu de lumière propre : à l'ombre du toit, l'habitacle reste lisible (avant : tout noir) */
  const mt = (c, k) => new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(k == null ? 0.35 : k), side: THREE.DoubleSide });
  const dark = mt(0x24272e), trim = mt(0x4a4f5a), glove = mt(0x363a44), roof = mt(0x343840), pad = mt(0x2b2e36), panel = mt(0x3d424c);
  const BOX = new THREE.BoxGeometry(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), W2 = new THREE.Vector3(), Q = new THREE.Quaternion();
  let car = null, kind = '', root = null, spin = null, gloves = [], arms = [], shoulders = [], cv = null, cx = null, tex = null, txt = '', on = false, near0 = 0, noMfd = false;
  /* audit 6 : l'habitacle a sa propre scène, dessinée par-dessus l'image (avant : volant, mains et planche de bord étaient
     sous le capot de la carrosserie, donc invisibles ; on ne voyait qu'un bout de planche qui flottait à gauche) */
  const cs = new THREE.Scene(), holder = new THREE.Group(), hemi = new THREE.HemisphereLight(0xffffff, 0x8ea083, 1), sunL = new THREE.DirectionalLight(0xffffff, 1);
  holder.matrixAutoUpdate = false; cs.add(holder, hemi, sunL);
  const eye = (c) => { const h = c.head; return h ? [h[0], h[1] + 0.06, h[2] + 0.12] : [0, 1.12, 0.15]; };
  const box = (parent, w, h, d, x, y, z, m) => { const o = new THREE.Mesh(BOX, m); o.scale.set(w, h, d); o.position.set(x, y, z); parent.add(o); return o; };
  /* gants et bras (finitions, lot 5) ; avant : trois boîtes */
  const LIMB = new THREE.CylinderGeometry(0.4, 0.56, 1, 14, 1, true), CUFF = new THREE.CylinderGeometry(0.5, 0.6, 1, 14, 1, true), ELB = new THREE.SphereGeometry(0.56, 12, 8);          // du bas (épaule, coude) vers le haut (poignet)
  /* une main fermée sur la jante, qui passe selon y : dos de la main côté pilote (−z), quatre doigts devant, pouce le long de la jante ; sd : côté du volant */
  const HAND = [1, -1].map((sd) => {
    const P = [], N = [], I = [], M = new THREE.Matrix4(), R = new THREE.Quaternion(), E = new THREE.Euler();
    const put = (g, x, y, z, rx, ry, rz) => { g.applyMatrix4(M.compose(V.set(x, y, z), R.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + o); g.dispose(); };
    put(new THREE.SphereGeometry(1, 14, 10).scale(0.03, 0.047, 0.026), sd * 0.012, 0, -0.022, 0, sd * 0.35, 0);          // paume et dos de la main
    for (let k = 0; k < 4; k++) { const y = 0.031 - k * 0.0205, l = [0.036, 0.042, 0.04, 0.03][k], q = [0.0105, 0.011, 0.0107, 0.0095][k];
      put(new THREE.CapsuleGeometry(q, l, 4, 8), sd * 0.03, y, 0.004, Math.PI / 2, 0, 0);          // phalange, sur le côté extérieur
      put(new THREE.CapsuleGeometry(q * 0.95, l * 0.7, 4, 8), sd * 0.008, y, 0.03, 0, 0, Math.PI / 2); }          // bout du doigt, devant la jante
    put(new THREE.CapsuleGeometry(0.012, 0.034, 4, 8), -sd * 0.014, 0.032, -0.022, 0.15, 0, sd * 0.3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
  });
  const E1 = new THREE.Vector3(), E2 = new THREE.Vector3(); let car0 = 0, main = 0, mir = null;          // car0 : milieu du volant ; main : rayon où se tiennent les mains (volant rond), 0 : poignées fixes
  /* le bras : épaule, coude un peu en dehors et plus bas, poignet serré dans le gant */
  /* plus la main passe du mauvais côté (volant très tourné), plus le coude s'écarte : l'avant-bras arrive par le côté au lieu de barrer l'écran du volant */
  function limb(A, a, b, sd) { const k = clamp(1 - (b.x - car0) * sd / 0.12, 0, 1.6); E1.copy(a).lerp(b, 0.48); E1.x += sd * (0.05 + 0.13 * k); E1.y -= 0.045 + 0.02 * k; bar(A[0], a, E1, 0.1); bar(A[1], E1, b, 0.082); A[2].position.copy(E1); E2.copy(b).lerp(E1, 0.28); bar(A[3], E2, b, 0.072); }
  /* barre entre deux points (montant, bras) */
  function bar(o, a, b, t) { V.subVectors(b, a); const L = V.length(); o.position.copy(a).addScaledVector(V, 0.5); o.scale.set(t, L, t); Q.setFromUnitVectors(Y, V.normalize()); o.quaternion.copy(Q); }
  /* Finitions 9 : un volant par famille de voitures.
     f1 : volant papillon (écran, 15 diodes de changement de rapport, boutons de couleur, molettes, palettes) ;
     formule / proto : même principe, plus simple ou plus large ; gt : jante à bas plat, boutons sur le moyeu, diodes ;
     stock (ovales, NASCAR) : grand volant rond à trois branches, moyeu à démontage rapide, compteurs à aiguilles, voyant de rapport,
     interrupteurs et filet de fenêtre ; kart : petit volant avec un chronomètre au centre ; rallye, drift : jante creuse en suédine */
  const STYLE = { f1: 'f1', fr: 'formula', fs: 'formula', fe: 'formula', indy: 'formula', proto: 'proto', hyper: 'proto', gt: 'gt', stock: 'stock', late: 'stock', legends: 'stock', truck: 'stock', vintage: 'stock', mod: 'stock', derby: 'stock', smod: 'stock', sprint: 'stock', midget: 'stock', kart: 'kart', mower: 'kart', tour: 'gt', heavy: 'stock' };
  const NET = { stock: 1, late: 1, legends: 1, truck: 1 };          // filet de fenêtre côté pilote (à gauche)
  const styleOf = (k) => STYLE[k] || 'rally';
  const LEDC = { g: 0x2cff6a, r: 0xff2a2a, b: 0x3a7bff, y: 0xffd23f, off: 0x15181d };
  const carbon = mt(0x1c1e23), rubber = mt(0x16181c), metal = mt(0x8a9099, 0.15), netM = new THREE.MeshLambertMaterial({ color: 0x0b0c0e });
  const GRIP = new THREE.CylinderGeometry(0.021, 0.024, 0.125, 10), BTN = new THREE.CylinderGeometry(0.0075, 0.0075, 0.006, 10), ROT = new THREE.CylinderGeometry(0.011, 0.011, 0.012, 12), HUB = new THREE.CylinderGeometry(0.036, 0.036, 0.05, 14);
  const BCOL = [0xff3b3b, 0x3a7bff, 0x2fd36b, 0xffd23f, 0xf2f4f7, 0xff8a1f, 0xb05cff, 0x2fd3c8];
  const SC = 1.5;          // l'écran est dessiné en 256 × 96 points, dans une toile 1,5 fois plus fine
  let mdl0 = 0, style = '', old = '', leds = [], btns = [], rots = [], shift = null, ledK = '';
  function screen() {
    if (!cv) { cv = document.createElement('canvas'); cv.width = 256 * SC; cv.height = 96 * SC; cx = cv.getContext('2d'); tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; }
    return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  }
  /* ---------- écrans : numérique, compteurs à aiguilles (stock), chronomètre (kart), page de l'écran multifonction ---------- */
  const fit = (s, w) => { s = String(s); if (cx.measureText(s).width <= w) return s; while (s.length > 1 && cx.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; };
  function dial(x, y, r, f, lab, red) {
    cx.lineWidth = r > 20 ? 2.5 : 1.6; cx.strokeStyle = '#3a3f47'; cx.beginPath(); cx.arc(x, y, r, Math.PI * 0.75, Math.PI * 2.25); cx.stroke();
    if (red) { cx.strokeStyle = '#ff3b3b'; cx.beginPath(); cx.arc(x, y, r, Math.PI * (0.75 + 1.5 * red), Math.PI * 2.25); cx.stroke(); }
    if (r > 20) { cx.strokeStyle = '#c8ccd2'; cx.lineWidth = 1.5; for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.75 + 0.15 * i); cx.beginPath(); cx.moveTo(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6)); cx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); cx.stroke(); } cx.fillStyle = '#9aa3ad'; cx.font = 'bold 9px sans-serif'; cx.textAlign = 'center'; for (let i = 0; i <= 10; i += 2) { const a = Math.PI * (0.75 + 0.15 * i); cx.fillText(String(i), x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13) + 3); } }
    const a = Math.PI * (0.75 + 1.5 * clamp(f, 0, 1)); cx.strokeStyle = '#ff8a1f'; cx.lineWidth = r > 20 ? 3 : 2; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3)); cx.stroke();
    cx.fillStyle = '#c8ccd2'; cx.beginPath(); cx.arc(x, y, r > 20 ? 4 : 2.5, 0, Math.PI * 2); cx.fill();
    if (lab) { cx.fillStyle = '#9aa3ad'; cx.font = 'bold ' + (r > 20 ? 9 : 8) + 'px sans-serif'; cx.textAlign = 'center'; cx.fillText(lab, x, y + r * 0.62 + 4); }
  }
  function drawAnalog(c, g, rpm) {
    dial(50, 50, 42, rpm / 1.05, 'x1000', 0.85);
    cx.fillStyle = '#ffffff'; cx.font = 'bold 40px sans-serif'; cx.textAlign = 'center'; cx.fillText(g, 123, 66);
    const heat = c.heat || 88, fuel = Phys.fuel && RaceK.fuel > 0 ? clamp((c.fuel || 0) / FUEL.tank, 0, 1) : 0.8;
    dial(172, 27, 17, 0.55 + 0.25 * clamp(rpm, 0, 1), T('HUILE')); dial(222, 27, 17, (heat - 50) / 90, T('EAU'));
    dial(172, 73, 17, fuel, T('ESS.')); dial(222, 73, 17, 0.62, 'V');
  }
  /* place et tour écrits sur le volant : ceux de la partie en cours en qualifications (avant : la place de la grille et « T1/50 ») */
  let iciT = -1, iciV = null;
  const ici = (G, c) => { const q = G.race.state === 'qualy' && G.qualy && G.qualy.segs; if (q && iciV && Math.abs(G.time - iciT) < 0.25) return iciV; const Q = q ? Qualy.board(G) : null; if (!Q) return ['P' + (c.rank || 1), T('T{l}', { l: Math.min(c.lapNo || 1, G.race.laps || 1) }) + '/' + (G.race.laps || 1)]; const h = Qualy.hud(G); iciT = G.time; return (iciV = [/^P/.test(h.pos) ? h.pos : '—', Q.name + ' ' + Q.clock]); };
  function drawKart(G, c, g, rpm) {
    cx.fillStyle = '#c9e7c0'; cx.fillRect(4, 4, 248, 88); cx.fillStyle = '#0d1a10'; cx.textAlign = 'left';          // écran à cristaux liquides, fond vert
    cx.font = 'bold 15px monospace'; cx.fillText(String(Math.round(rpm * 15000 / 50) * 50).padStart(5, ' ') + ' RPM', 12, 24);
    cx.textAlign = 'right'; cx.fillText(ici(G, c).join('  '), 244, 24);
    cx.textAlign = 'center'; cx.font = 'bold 44px monospace'; cx.fillText(g, 28, 70);          // kart à boîte : le rapport, puis le dernier tour
    cx.font = 'bold 32px monospace'; cx.fillText(isFinite(c.lastLap) && c.lastLap > 0 && c.lastLap < 1e5 ? fmtTime(c.lastLap) : '-:--.---', 150, 68);
    for (let i = 0; i < 10; i++) { cx.fillStyle = i < Math.round(clamp((rpm - 0.4) / 0.6, 0, 1) * 10) ? '#0d1a10' : 'rgba(13,26,16,.15)'; cx.fillRect(12 + i * 23.5, 80, 20, 6); }
  }
  function drawDigital(G, c, v, g, rpm, bar) {
    if (bar) { const n = Math.round(rpm * 12); for (let i = 0; i < 12; i++) { cx.fillStyle = i < n ? (i < 6 ? '#3ddc84' : i < 10 ? '#ffd23f' : '#ff3b3b') : '#1c2026'; cx.fillRect(10 + i * 20, 6, 16, 10); } }
    const y0 = bar ? 8 : 0;
    cx.fillStyle = '#ffffff'; cx.font = 'bold 54px sans-serif'; cx.textAlign = 'center'; cx.fillText(g, 128, 66 + y0 / 2);
    cx.textAlign = 'right'; cx.font = 'bold 30px sans-serif'; cx.fillText(String(v), 226, 50 + y0); cx.font = 'bold 12px sans-serif'; cx.fillStyle = '#9aa3ad'; cx.fillText(G.profile.opt.units ? 'mph' : 'km/h', 226, 66 + y0);          // à 22 points du bord : la jante du volant cachait le « P » et le dernier chiffre de la vitesse
    cx.textAlign = 'left'; cx.fillStyle = '#ffffff'; cx.font = 'bold 24px sans-serif'; const I = ici(G, c); cx.fillText(I[0], 30, 46 + y0);
    cx.font = 'bold 12px sans-serif'; cx.fillStyle = '#9aa3ad'; cx.fillText(I[1], 30, 64 + y0);
    if (c.ers != null) { cx.fillStyle = '#1c2026'; cx.fillRect(8, 82, 240, 8); cx.fillStyle = c.ersMode === 2 ? '#ffd23f' : '#3ddc84'; cx.fillRect(8, 82, 240 * clamp(c.ers / 100, 0, 1), 8); }
    else if (c.energy != null) { cx.fillStyle = '#1c2026'; cx.fillRect(8, 82, 240, 8); cx.fillStyle = '#4db5ff'; cx.fillRect(8, 82, 240 * clamp(c.energy / 100, 0, 1), 8); }
    if (c.drs) { cx.fillStyle = '#2fd36b'; cx.fillRect(84, 4 + y0, 88, 18); cx.fillStyle = '#05070a'; cx.textAlign = 'center'; const act = G.curDisc && G.curDisc.active; cx.font = 'bold ' + (act ? 11 : 14) + 'px sans-serif'; cx.fillText(act ? T('LIGNE DROITE') : 'DRS', 128, (act ? 17 : 18) + y0, 84); }
    else if (c.p2pT > 0) { cx.fillStyle = '#ff8a1f'; cx.fillRect(84, 4 + y0, 88, 18); cx.fillStyle = '#05070a'; cx.font = 'bold 14px sans-serif'; cx.textAlign = 'center'; cx.fillText('P2P', 128, 18 + y0); }          // push-to-pass (audit 8, lot D)
    else if (c.attackT > 0) { cx.fillStyle = '#b05cff'; cx.fillRect(84, 4 + y0, 88, 18); cx.fillStyle = '#ffffff'; cx.font = 'bold 13px sans-serif'; cx.textAlign = 'center'; cx.fillText(T('ATTAQUE'), 128, 18 + y0); }
  }
  function drawMfd(m) {
    cx.fillStyle = '#ffd23f'; cx.fillRect(0, 0, 256, 20); cx.fillStyle = '#05070a'; cx.font = 'bold 13px sans-serif'; cx.textAlign = 'center'; cx.fillText(fit(m.page, 240), 128, 15);
    cx.fillStyle = '#c8ccd2'; cx.font = 'bold 15px sans-serif'; cx.fillText(fit(m.label || '', 244), 128, 42);
    cx.fillStyle = '#ffffff'; cx.font = 'bold 26px sans-serif'; cx.fillText(fit('‹ ' + (m.val || '') + ' ›', 248), 128, 72);
    if (m.tip) { cx.fillStyle = '#ffd23f'; cx.font = 'bold 12px sans-serif'; cx.fillText(fit('★ ' + m.tip, 244), 128, 91); }
  }
  function draw(G, c) {
    const v = G.speedOut ? G.speedOut(Math.hypot(c.vx, c.vz)) : Math.round(Math.hypot(c.vx, c.vz) * 3.6), g = c.gear ? String(c.gear) : 'N', rpm = clamp(c.rpm || 0, 0, 1.05);
    const m = !noMfd && typeof MFD !== 'undefined' && MFD.open && MFD.screen ? MFD.screen() : null, an = style === 'stock';          // écran partagé : le menu rapide du joueur 1 ne s'affiche pas sur le volant des autres
    const t = style + '|' + v + '|' + g + '|' + Math.round(rpm * (an ? 60 : 24)) + '|' + (m ? m.k : '') + '|' + (c.drs ? 1 : 0) + (c.attackT > 0 ? 1 : 0) + (c.p2pT > 0 ? 1 : 0) + '|' + ici(G, c).join() + '|' + Math.round(c.ers != null ? c.ers / 4 : c.energy != null ? c.energy / 4 : -1) + '|' + Math.round((c.heat || 0) / 4) + '|' + Math.round(c.fuel || 0);
    if (t === txt) return; txt = t;
    cx.setTransform(SC, 0, 0, SC, 0, 0); cx.fillStyle = '#05070a'; cx.fillRect(0, 0, 256, 96);
    if (m) drawMfd(m); else if (an) drawAnalog(c, g, rpm); else if (style === 'kart') drawKart(G, c, g, rpm); else drawDigital(G, c, v, g, rpm, !leds.length);
    Miroir.face(cv); tex.needsUpdate = true;
  }
  /* ---------- pièces du volant ---------- */
  function led(parent, w, x, y, z) { const m = new THREE.MeshBasicMaterial({ color: LEDC.off, toneMapped: false }); const o = box(parent, w, 0.008, 0.006, x, y, z, m); leds.push(o); return o; }
  function button(parent, i, x, y, z) {
    const m = new THREE.MeshLambertMaterial({ color: BCOL[i % BCOL.length] }), o = new THREE.Mesh(BTN, m);
    o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); parent.add(o);
    o.userData = { z, m, hot: new THREE.MeshBasicMaterial({ color: BCOL[i % BCOL.length], toneMapped: false }), t: 0 }; btns.push(o); return o;
  }
  function rotary(parent, x, y, z, col) {
    const o = new THREE.Mesh(ROT, trim); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); parent.add(o);
    box(o, 0.003, 0.004, 0.007, 0, 0.0065, 0.006, new THREE.MeshBasicMaterial({ color: col || 0xffffff, toneMapped: false }));          // repère de la molette
    o.userData = { a: 0 }; rots.push(o); return o;
  }
  /* volant papillon : f1, formule, proto */
  function buildYoke(st, acc) {
    const f1 = st === 'f1', pr = st === 'proto', hw = pr ? 0.16 : f1 ? 0.145 : 0.135;
    box(spin, hw * 1.7, 0.115, 0.034, 0, 0.004, 0, carbon);                                                  // corps en carbone
    box(spin, hw * 1.25, 0.03, 0.03, 0, -0.062, 0.002, carbon);                                              // bas, entre les poignées
    box(spin, hw * 1.5, 0.006, 0.036, 0, 0.0625, 0, acc);                                                    // liseré aux couleurs de l'équipe
    for (const sd of [1, -1]) {
      const g = new THREE.Mesh(GRIP, rubber); g.position.set(sd * hw, -0.004, 0.004); g.rotation.z = sd * 0.12; spin.add(g);   // poignées
      box(spin, 0.05, 0.065, 0.006, sd * (hw - 0.055), 0.01, 0.026, metal);                                 // palettes, derrière
    }
    const n = f1 ? 15 : pr ? 12 : 10, w = hw * 1.25;
    for (let i = 0; i < n; i++) led(spin, w / n * 0.7, w / 2 - (i + 0.5) * w / n, 0.052, -0.018);
    const sw = pr ? 0.12 : f1 ? 0.1 : 0.085, s = screen(); s.scale.set(sw, sw * 0.42, 1); s.position.set(0, 0.012, -0.0185); s.rotation.y = Math.PI; spin.add(s);
    const bx = sw / 2 + 0.016, nb = f1 || pr ? 8 : 4, bp = [[-bx, 0.028], [bx, 0.028], [-bx, -0.004], [bx, -0.004], [-bx, -0.036], [bx, -0.036], [-0.024, -0.045], [0.024, -0.045]];
    for (let i = 0; i < nb; i++) button(spin, i, bp[i][0], bp[i][1], -0.019);
    const rx = hw - 0.047, rp = [[-rx, -0.03], [rx, -0.03], [-rx, 0.024], [rx, 0.024]];
    for (let i = 0; i < (f1 ? 4 : 2); i++) rotary(spin, rp[i][0], rp[i][1], -0.019, i ? 0xffffff : 0xffd23f);
    return hw;
  }
  /* volants ronds : gt (bas plat), stock (trois branches, moyeu à démontage rapide), kart (petit, chronomètre), rallye (creux) */
  function buildRound(st, rr, acc, closed) {
    const dish = st === 'rally' ? -0.045 : 0, tube = st === 'kart' ? 0.016 : st === 'stock' ? 0.022 : 0.02, rim = st === 'stock' || st === 'kart' ? dark : rubber;
    let ring;
    if (st === 'gt') { ring = new THREE.Mesh(new THREE.TorusGeometry(rr, tube, 6, 28, Math.PI * 5 / 3), rim); ring.rotation.z = -Math.PI / 3; box(spin, rr, tube * 1.6, tube * 1.6, 0, -rr * 0.866, 0, rim); }
    else ring = new THREE.Mesh(new THREE.TorusGeometry(rr, tube, 6, 28), rim);
    ring.position.z = dish; spin.add(ring);
    box(spin, 0.03, 0.035, 0.03, 0, rr, dish, acc);                                                         // repère du haut
    const sp = st === 'stock' ? metal : st === 'gt' ? carbon : trim, hub = new THREE.Vector3(0, 0, 0);
    for (const a of [0, Math.PI, -Math.PI / 2]) bar(box(spin, 1, 1, 1, 0, 0, 0, sp), hub, new THREE.Vector3(Math.cos(a) * (rr - tube), Math.sin(a) * (rr - tube), dish), st === 'kart' ? 0.018 : 0.026);
    if (st === 'gt') {
      box(spin, 0.13, 0.085, 0.03, 0, -0.004, 0.002, carbon);                                               // moyeu en carbone, boutons et diodes
      for (let i = 0; i < 9; i++) led(spin, 0.008, 0.044 - i * 0.011, 0.031, -0.0145);
      const bp = [[-0.045, 0.012], [0.045, 0.012], [-0.045, -0.016], [0.045, -0.016], [-0.016, -0.034], [0.016, -0.034]];
      bp.forEach((b, i) => button(spin, i, b[0], b[1], -0.015));
      rotary(spin, -0.1, -0.012, -0.012); rotary(spin, 0.1, -0.012, -0.012, 0xffd23f);
      for (const sd of [1, -1]) box(spin, 0.05, 0.06, 0.006, sd * (rr - 0.06), 0.01, 0.03, metal);        // palettes
    } else if (st === 'stock') {
      const h = new THREE.Mesh(HUB, metal); h.rotation.x = Math.PI / 2; h.position.z = 0.012; spin.add(h);   // moyeu à démontage rapide
      if (old) { const e = new THREE.Mesh(HUB, dark); e.rotation.x = Math.PI / 2; e.scale.multiplyScalar(0.62); e.position.z = -0.004; spin.add(e); }          // voitures d'autrefois (gp60 à gp80, sk70, en70…) : un volant nu, sans bouton
      else { box(spin, 0.05, 0.05, 0.008, 0, 0, -0.016, acc);
      button(spin, 0, -rr * 0.55, 0.012, -0.016); button(spin, 1, rr * 0.55, 0.012, -0.016); }               // radio, boisson
    } else if (st === 'kart') {
      box(spin, 0.09, 0.06, 0.025, 0, 0.004, 0.004, dark);
      const s = screen(); s.scale.set(0.078, 0.03, 1); s.position.set(0, 0.008, -0.0095); s.rotation.y = Math.PI; spin.add(s);   // chronomètre au centre
    } else {
      box(spin, 0.06, 0.06, 0.03, 0, 0, 0.004, dark); button(spin, 0, 0, 0, -0.012);                         // klaxon au centre
    }
    if (!closed && st === 'stock') {          // monoplace à volant rond (sprint, midget) : petit bloc de compteurs derrière le haut du volant
      box(spin.parent, 0.15, 0.06, 0.03, 0, rr * 0.5, 0.07, dark);
      const s = screen(); s.scale.set(0.13, 0.049, 1); s.position.set(0, rr * 0.5, 0.054); s.rotation.y = Math.PI; spin.parent.add(s);
    }
    return rr;
  }
  /* planche de bord : un profil arrondi tiré sur toute la largeur, creusé devant le pilote ; dessus mat contre les reflets,
     aérateurs, panneau d'interrupteurs, écran des chronos, plaque au nom de la voiture */
  function dash(c, E, hw, acc) {
    const C = c.cabin, xw = C ? C.xb - 0.02 : hw * 0.95, zf = C ? Math.max(C.cf - 0.03, E[2] + 1.0) : E[2] + 1.28, y = C ? Math.min(C.yA - 0.005, E[1] - 0.19) : E[1] - 0.36, zd = E[2] + 0.86;
    const P = [[zf, y - 0.015], [zf - (zf - zd) * 0.5, y + 0.006], [zd + 0.05, y], [zd + 0.012, y - 0.014], [zd, y - 0.04], [zd + 0.012, y - 0.13], [zd + 0.05, y - 0.2], [zd + 0.1, y - 0.36]], nx = 14, pos = [], idx = [];
    for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, x = u * xw; for (let j = 0; j < P.length; j++) pos.push(x, P[j][1], P[j][0] - (j ? 0.07 * u * u : 0)); }
    const nP = P.length; for (let i = 0; i < nx; i++) for (let j = 0; j + 1 < nP; j++) { const a = i * nP + j, b = a + nP; idx.push(a, b, b + 1, a, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); root.add(new THREE.Mesh(g, pad));
    const fz = (x) => zd - 0.07 * (x / xw) ** 2 - 0.004, SG = E[0] >= 0 ? -1 : 1, cx0 = E[0] + SG * 0.36;          // côté du passager
    for (let i = 0; i < 12; i++) { const x = (i / 11 * 2 - 1) * (xw - 0.05); box(root, 0.055, 0.004, 0.004, x, y - 0.03, fz(x) - 0.002, acc); }          // couture
    for (const x of [E[0] - SG * 0.27, cx0 + SG * 0.17]) if (Math.abs(x) < xw - 0.04) {          // aérateurs
      const r = new THREE.Mesh(VENT, metal); r.position.set(x, y - 0.085, fz(x)); root.add(r); box(root, 0.056, 0.056, 0.004, x, y - 0.085, fz(x) + 0.004, rubber); for (const k of [-1, 0, 1]) box(root, 0.052, 0.005, 0.008, x, y - 0.085 + k * 0.015, fz(x), panel);
    }
    /* panneau central, tourné vers le pilote : interrupteurs à voyant, coupe-circuit, tirette d'extincteur */
    const pn = new THREE.Group(); pn.position.set(cx0, y - 0.1, fz(cx0) - 0.012); pn.rotation.y = -SG * 0.28; root.add(pn); box(pn, 0.2, 0.15, 0.012, 0, 0, 0, panel);
    if (style === 'stock') for (let i = 0; i < 5; i++) { const x = -0.07 + i * 0.035; box(pn, 0.022, 0.05, 0.004, x, -0.01, -0.008, rubber); const t = box(pn, 0.009, 0.03, 0.01, x, -0.004, -0.018, i ? metal : acc); t.rotation.x = -0.5; }          // rangée d'interrupteurs
    else for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = -0.066 + i * 0.044, yy = 0.018 - r * 0.052; box(pn, 0.03, 0.034, 0.008, x, yy, -0.008, rubber); const l = new THREE.MeshBasicMaterial({ color: [0x3ddc84, 0x3ddc84, 0xffb020, 0x4db5ff, 0x3ddc84, 0x2a2e36, 0xff4b3e, 0x2a2e36][r * 4 + i], toneMapped: false }); box(pn, 0.018, 0.005, 0.004, x, yy + 0.009, -0.0135, l); }
    box(pn, 0.05, 0.02, 0.01, 0.06, 0.055, -0.008, RED); box(pn, 0.05, 0.02, 0.01, -0.06, 0.055, -0.008, YEL);
    /* plaque au nom de la voiture, côté passager */
    const n = Modeles.get(kind, c.mdl); if (n && Math.abs(cx0 + SG * 0.42) < xw - 0.1) {
      const k = document.createElement('canvas'); k.width = 256; k.height = 48; const q = k.getContext('2d'); q.fillStyle = '#c9ced6'; q.font = 'italic 700 26px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(n.name, 128, 25, 246);
      const t = Miroir.suivi(k, new THREE.CanvasTexture(k)); t.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.049), new THREE.MeshBasicMaterial({ map: t, transparent: true })), x = cx0 + SG * 0.42; o.position.set(x, y - 0.075, fz(x) - 0.008); o.rotation.y = Math.PI; root.add(o);
    }
    if (C) return;
    box(root, 0.24, 0.3, 0.7, 0, y - 0.36, E[2] + 0.5, dark);          // tunnel
  }
  /* casquette des compteurs */
  function cowl(x, y, z, w) {
    const g = new THREE.CylinderGeometry(w * 0.62, w * 0.66, 0.2, 20, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.62, 1), o = new THREE.Mesh(g, pad); o.position.set(x, y - w * 0.16, z - 0.015); root.add(o);
    box(root, w * 1.22, w * 0.62, 0.03, x, y - w * 0.12, z - 0.055, dark);
  }
  const VENT = new THREE.TorusGeometry(0.036, 0.006, 6, 20), RED = mt(0xc8242c), YEL = mt(0xd8a21c);
  function build(c) {
    clear(); car = c; kind = c.kind; mdl0 = c.mdl | 0; if (NONE[kind]) return;
    const E = eye(c), closed = CLOSED[kind], hw = (c.hw || 1) * 0.8, acc = new THREE.MeshLambertMaterial({ color: c.accent != null ? c.accent : 0xffd23f });
    root = new THREE.Group(); holder.add(root); root.userData.acc = acc;
    old = Modeles.isEra(kind, mdl0) && (Modeles.get(kind, mdl0) || {}).volant || ''; style = old || styleOf(kind); leds = []; btns = []; rots = []; shift = null; ledK = '';
    const yoke = style === 'f1' || style === 'formula' || style === 'proto';
    // volant : incliné vers le pilote, il tourne avec la direction
    const rr = style === 'stock' ? (closed ? 0.19 : 0.14) : style === 'kart' ? 0.13 : closed ? 0.165 : 0.125, tilt = new THREE.Group(); root.add(tilt);
    /* monoplace à volant papillon : 3 cm plus haut (l'écran et les diodes se voient) ; kart : 5 cm plus haut (le chronomètre se voit) ;
       sprint, midget : volant rond plus bas, sinon il cachait la piste */
    if (closed) tilt.position.set(E[0], E[1] - 0.34, E[2] + 0.66); else if (kind === 'kart') tilt.position.set(E[0], E[1] - 0.31, E[2] + 0.45); else if (yoke) tilt.position.set(E[0], E[1] - 0.2, E[2] + 0.42); else tilt.position.set(E[0], E[1] - 0.27, E[2] + 0.42);          // monoplace : volant bas et proche (l'habitacle est dessiné par-dessus la coque)
    tilt.rotation.x = closed ? (yoke ? 0.35 : 0.5) : kind === 'kart' ? 0.7 : 0.25;
    spin = new THREE.Group(); tilt.add(spin);
    const gx = yoke ? buildYoke(style, acc) : buildRound(style, rr, acc, closed), gz = style === 'rally' ? -0.065 : -0.02;
    gloves = [1, -1].map((sd, i) => { const o = new THREE.Mesh(HAND[i], glove); o.position.set(sd * gx, -0.01, gz + 0.015); spin.add(o); return o; }); car0 = E[0]; main = yoke ? 0 : gx;
    // bras : des épaules aux gants (recalculés à chaque image)
    const suit = new THREE.MeshLambertMaterial({ color: c.accent != null ? c.accent : 0x334455 });
    arms = [0, 1].map(() => [[LIMB, suit], [LIMB, suit], [ELB, suit], [CUFF, glove]].map(([g, m], i) => { const o = new THREE.Mesh(g, m); if (i === 2) o.scale.setScalar(0.088); root.add(o); return o; }));
    shoulders = [new THREE.Vector3(E[0] + 0.21, E[1] - 0.45, E[2] - 0.08), new THREE.Vector3(E[0] - 0.21, E[1] - 0.45, E[2] - 0.08)];
    if (closed) {
      dash(c, E, hw, acc);
      if (!yoke) {          // proto, hypercar : l'écran est sur le volant (pas de second écran sur la planche)
        const gw = style === 'gt' ? 0.21 : 0.3, gy = E[1] - (style === 'gt' ? 0.275 : 0.29); cowl(E[0], gy, E[2] + 0.9, gw);          // bloc des compteurs sous sa casquette
        const s = screen(); s.scale.set(gw, gw * 0.34, 1); s.position.set(E[0], gy, E[2] + 0.818); s.rotation.y = Math.PI; root.add(s);
      }
      if (style === 'stock') {
        if (!old) shift = box(root, 0.05, 0.03, 0.025, E[0], E[1] - 0.228, E[2] + 0.86, new THREE.MeshBasicMaterial({ color: 0x2a0b0b, toneMapped: false }));   // voyant de changement de rapport
        if (NET[kind] && !c.cabin) {          // filet de fenêtre, côté pilote (carrosserie creuse : le sien se voit déjà)
          const x = hw * 1.17, y0 = E[1] - 0.27, y1 = E[1] + 0.12, z0 = E[2] - 0.3, z1 = E[2] + 0.6;
          for (let i = 0; i <= 5; i++) { const z = z0 + (z1 - z0) * i / 5; box(root, 0.008, y1 - y0, 0.012, x, (y0 + y1) / 2, z, netM); }
          for (let i = 0; i <= 3; i++) { const y = y0 + (y1 - y0) * i / 3; box(root, 0.008, 0.012, z1 - z0, x, y, (z0 + z1) / 2, netM); }
        }
      }
      /* pavillon, haut du pare-brise et montants : la caisse vue de l'intérieur n'existe pas (ses faces regardent dehors), on
         voyait donc le ciel à travers le toit et le haut du pare-brise flottait hors de l'écran (31 cm au-dessus des yeux) */
      const yt = E[1] + 0.17, zt = E[2] + 0.55; if (!c.cabin) {          // carrosserie creuse (05t-stockcar.js) : ses vrais montants, son toit et son arceau se voient déjà
      for (const sd of [1, -1]) {
        bar(box(root, 1, 1, 1, 0, 0, 0, dark), new THREE.Vector3(sd * hw * 1.18, E[1] - 0.36, E[2] + 1.15), new THREE.Vector3(sd * hw * 1.06, yt, zt), 0.05);   // montants de pare-brise
        bar(box(root, 1, 1, 1, 0, 0, 0, dark), new THREE.Vector3(sd * hw * 1.2, E[1] - 0.3, E[2] + 1.05), new THREE.Vector3(sd * hw * 1.2, E[1] - 0.3, E[2] - 0.6), 0.07);   // bas des vitres de portière
        bar(box(root, 1, 1, 1, 0, 0, 0, dark), new THREE.Vector3(sd * hw * 1.2, E[1] - 0.3, E[2] - 0.45), new THREE.Vector3(sd * hw * 1.1, yt, E[2] - 0.35), 0.09);   // montant central, juste derrière le pilote
      }
      box(root, hw * 2.1, 0.06, 0.12, 0, yt, zt, dark);                                                     // haut du pare-brise
      box(root, hw * 2.3, 0.04, 1.6, 0, yt + 0.03, zt - 0.86, roof);                                        // pavillon
      }
      mir = box(root, 0.2, 0.05, 0.02, 0, yt - 0.06, zt - 0.03, trim);                                      // rétroviseur intérieur : seulement si celui de l'écran est coupé
    }
    root.visible = false;
  }
  function clear() { if (root && root.parent) root.parent.remove(root); root = null; spin = null; mir = null; gloves = []; arms = []; car = null; txt = ''; leds = []; btns = []; rots = []; shift = null; ledK = ''; }
  /* diodes : vertes, rouges puis bleues avec le régime ; tout clignote en bleu au rupteur, en alternance dans la voie des stands (limiteur) */
  function lights(p) {
    const r = clamp(p.rpm || 0, 0, 1.05), pit = !!p.pit, n = leds.length, bl = (performance.now() / 110 | 0) & 1;
    const lit = pit ? -1 : Math.round(clamp((r - 0.72) / 0.25, 0, 1) * n), top = !pit && r > 0.985, key = pit ? 'p' + bl : lit + (top ? 'x' + bl : '');
    if (key === ledK) return; ledK = key;
    for (let i = 0; i < n; i++) {
      const col = pit ? ((i + bl) % 2 ? LEDC.b : LEDC.off) : top ? (bl ? LEDC.b : LEDC.off) : i < lit ? (i < n / 3 ? LEDC.g : i < n * 2 / 3 ? LEDC.r : LEDC.b) : LEDC.off;
      leds[i].material.color.setHex(col);
    }
    if (shift) shift.material.color.setHex(pit ? (bl ? 0x3a7bff : 0x0b0b2a) : r > 0.93 ? 0xff2a2a : 0x2a0b0b);
  }
  /* boutons qui s'enfoncent et s'allument, molettes qui tournent (écran multifonction) */
  function anim() {
    const now = performance.now();
    for (const o of btns) { const u = o.userData, hot = u.t > now; o.position.z = u.z + (hot ? 0.004 : 0); o.material = hot ? u.hot : u.m; }
    for (const o of rots) { const u = o.userData; o.rotation.y += (u.a - o.rotation.y) * 0.35; }
  }
  function press(k) {
    if (!root) return;
    const now = performance.now(), b = (i) => { if (btns.length) btns[i % btns.length].userData.t = now + 180; };
    if (k === 'left' || k === 'right') { if (rots.length) rots[0].userData.a += (k === 'left' ? 1 : -1) * Math.PI / 6; else b(k === 'left' ? 0 : 1); }
    else b({ up: 0, down: 2, next: 1, prev: 3, ok: 4, open: 5 }[k] || 0);
  }
  /* appelée par le rendu : p = voiture du joueur en vue cockpit, ou null */
  /* opts (écran partagé) : cam = caméra du quadrant · reuseKind = même famille de voiture, on garde l'habitacle construit
     (le reconstruire à chaque quadrant et chaque image coûterait plus que le rendu) · noMfd = pas le menu du joueur 1 */
  function set(G, p, opts) {
    const cam = (opts && opts.cam) || G.camera, mainCam = cam === G.camera;
    noMfd = !!(opts && opts.noMfd);
    if (p) {
      if (car && car !== p) { if (car.decals) car.decals.visible = true; if (car.glassMesh) car.glassMesh.visible = true; }          // la voiture précédente retrouve ses décalques et ses vitres
      if (kind !== p.kind || (!(opts && opts.reuseKind) && (car !== p || (p.mdl | 0) !== mdl0))) build(p);
      car = p;
      if (!on) { on = true; if (mainCam) { near0 = cam.near; cam.near = p.kind === 'kart' ? 0.6 : 0.2; cam.updateProjectionMatrix(); document.body.classList.add('cockpit'); } }          // kart : son propre volant et les bras du pilote, dans la carrosserie, restent derrière le plan proche (sinon deux volants)
      p.group.visible = !p.gone;
      if (p.decals) p.decals.visible = false; if (p.glassMesh) p.glassMesh.visible = false;
      if (root) {
        root.visible = true; if (mir) mir.visible = !Mirror.on;
        spin.rotation.z = -clamp(p.steer || 0, -1, 1) * (main ? 1.7 : 1.45) + ChaseCam.hs.vib * 0.035;          // il tremble sur les vibreurs et dans l'herbe
        if (main) { const a = spin.rotation.z, d = clamp(a, -0.9, 0.9) - a; gloves.forEach((o, i) => { const x = (i ? -1 : 1) * main; o.position.x = x * Math.cos(d) + 0.01 * Math.sin(d); o.position.y = x * Math.sin(d) - 0.01 * Math.cos(d); o.rotation.z = d; }); }          // volant rond : au-delà d'un quart de tour, les mains glissent sur la jante ; elles ne passent plus devant les compteurs
        root.updateMatrixWorld(true);
        for (let i = 0; i < 2; i++) { gloves[i].getWorldPosition(W2); root.worldToLocal(W2); limb(arms[i], shoulders[i], W2, i ? -1 : 1); }
        if (cv) draw(G, p);
        if (leds.length || shift) lights(p);
        if (btns.length || rots.length) anim();
      }
    } else if (on) {
      on = false; if (mainCam) { cam.near = near0 || 0.5; cam.updateProjectionMatrix(); document.body.classList.remove('cockpit'); }
      if (car) { if (car.decals) car.decals.visible = true; if (car.glassMesh) car.glassMesh.visible = true; car.group.visible = !car.gone; }
      if (root) root.visible = false;
    }
  }
  /* dessin de l'habitacle par-dessus la scène (après le rendu principal, même caméra, même cadre) :
     rien ne peut se trouver entre le pilote et son volant, donc on efface seulement la profondeur */
  function overlay(G, cam) {
    if (!on || !root || !car) return;
    const r = G.renderer, ac = r.autoClear;
    car.pivot.updateWorldMatrix(true, false); holder.matrix.copy(car.pivot.matrixWorld); holder.updateMatrixWorld(true);
    if (G.hemi) { hemi.color.copy(G.hemi.color); hemi.groundColor.copy(G.hemi.groundColor); hemi.intensity = G.hemi.intensity; }
    if (G.sun) { sunL.color.copy(G.sun.color); sunL.intensity = G.sun.intensity; sunL.position.copy(G.sun.position).sub(G.sun.target.position); }
    const nr = cam.near; if (nr > 0.2) { cam.near = 0.2; cam.updateProjectionMatrix(); }          // l'habitacle est tout près : le plan proche du kart (0,6 m) couperait le volant et les mains
    r.autoClear = false; r.clearDepth(); r.render(cs, cam); r.autoClear = ac;
    if (nr !== cam.near) { cam.near = nr; cam.updateProjectionMatrix(); }
  }
  /* regard vers le bas (degrés) : on voit son volant et l'avant du véhicule */
  const down = (c) => (c.kind === 'kart' ? 12 : CLOSED[c.kind] ? 4 : 7);
  /* vue Capot : hauteur de la caméra, 70 cm devant le centre. 1,35 m convient à presque tout ; un véhicule plus haut à cet endroit
     (camion monstre, camion de course) avait la caméra dans son châssis ou sa cabine : on voyait l'intérieur noir des pièces.
     La caméra passe alors 12 cm au-dessus de la caisse (mesuré une fois par construction de la voiture) */
  const RC = new THREE.Raycaster(), RO = new THREE.Vector3(), RD = new THREE.Vector3(), RI = new THREE.Matrix4();
  function hood(c) {
    if (c._hoodY != null) return c._hoodY;
    let top = 0; c.pivot.updateWorldMatrix(true, true); RI.copy(c.pivot.matrixWorld).invert();
    for (const x of [-0.3, 0, 0.3]) {
      RO.set(x, 9, 0.7).applyMatrix4(c.pivot.matrixWorld); RD.set(0, -1, 0).transformDirection(c.pivot.matrixWorld); RC.set(RO, RD);
      const h = RC.intersectObject(c.pivot, true).find((i) => i.object.isMesh && i.object.visible && !(i.object.material && i.object.material.transparent));
      if (h) top = Math.max(top, h.point.applyMatrix4(RI).y);
    }
    return (c._hoodY = Math.max(1.35, top + 0.12));
  }
  return { set, eye, clear, down, closed: (c) => !!CLOSED[c.kind], overlay, hood, press, styleOf, get style() { return root ? style : ''; }, get piece() { return on && root ? holder : null; }, get parts() { return { leds: leds.length, btns: btns.length, rots: rots.length, shift: !!shift }; },
    ledsOn: () => leds.filter((o) => o.material.color.getHex() !== LEDC.off).length, pressedN: () => btns.filter((o) => o.userData.t > performance.now()).length };
})();

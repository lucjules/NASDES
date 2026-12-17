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
  function setup(car) {
    drop(car); car._wrGeo = car.geo;
    const t = tag(car); if (!t) return;
    const g = car.geo, nv = t.wi.length, si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
    for (let i = 0; i < nv; i++) { si[i * 4] = t.wi[i]; sw[i * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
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
    const st = clamp((car.steer || 0) + (car.pull || 0) * 0.5, -1, 1), ang = st * PH.maxSteer * (1 - Math.min(0.55, sp / 90));
    for (let k = 0; k < R.W.length; k++) {
      const q = R.W[k], b = R.bones[k + 1], r = Math.max(0.12, q.w.tr || q.w.y);
      b.rotation.x = (b.rotation.x + d / r) % (Math.PI * 2);
      b.rotation.y = q.front ? ang : 0; q.w.ry = b.rotation.y;
    }
    place(car);
  }
  /* roue déplacée par un choc (15zzyb-chassis.js) : elle tourne et braque autour de son nouveau moyeu. Aussi appelé avant chaque
     rendu : un flashback ou une remise à neuf en pause changent la tôle sans faire avancer la course */
  function place(car) {
    const R = car.wRig; if (!R || typeof Chassis === 'undefined') return;
    for (let k = 0; k < R.W.length; k++) {
      const q = R.W[k], b = R.bones[k + 1], o = Chassis.off(car, k), x = q.cx + o[0], y = q.cy + o[1], z = q.cz + o[2];
      if (b.position.x !== x || b.position.y !== y || b.position.z !== z) { b.position.set(x, y, z); R.mesh.skeleton.boneInverses[k + 1].makeTranslation(-x, -y, -z); }
    }
  }
  return { step, drop, setup, place };
})();

{
  /* la tête du pilote, notée à chaque construction (helmet est aussi utilisé par les silhouettes à cockpit ouvert) */
  const hm = helmet; helmet = function (B, x, y, z) { HEAD_LOG = [x, y, z]; return hm.apply(this, arguments); };
  const rb = rebuildCar; rebuildCar = function (car) { HEAD_LOG = null; const r = rb.apply(this, arguments); car.head = HEAD_LOG; car._wrGeo = null; car._hoodY = null; if (car.wRig) WheelRig.drop(car); return r; };
  const sc = syncCar;
  syncCar = function (car, dt) {
    sc.apply(this, arguments);
    try { const G = Game; WheelRig.step(car, dt || 0, G.camera ? G.camera.position : null, G.lookLevel() >= 1); }
    catch (e) { if (!syncCar._werr) { syncCar._werr = 1; console.warn(e); } }
  };
}

/* =====================================================================
   Vue cockpit (touche C) : avant, toute la voiture du joueur était cachée et l'écran était vide.
   Maintenant : les yeux à la place du casque, la voiture reste visible (capot, nez, roues avant qui braquent),
   avec un volant qui tourne, des gants, des bras, et un tableau de bord (compte-tours, vitesse, rapport).
   Voitures fermées : montants, haut du pare-brise, pavillon et bas des vitres.
   ===================================================================== */
const Cockpit = (() => {
  const CLOSED = { stock: 1, late: 1, gt: 1, hyper: 1, proto: 1, vintage: 1, truck: 1, legends: 1, derby: 1, drift: 1, rx: 1, monster: 1, mod: 1 };
  const NONE = {};
  const dark = new THREE.MeshLambertMaterial({ color: 0x1a1c21 }), trim = new THREE.MeshLambertMaterial({ color: 0x3a3e47 }), glove = new THREE.MeshLambertMaterial({ color: 0x17181c }), roof = new THREE.MeshLambertMaterial({ color: 0x2a2d34 });
  const BOX = new THREE.BoxGeometry(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), W2 = new THREE.Vector3(), Q = new THREE.Quaternion();
  let car = null, kind = '', root = null, spin = null, gloves = [], arms = [], shoulders = [], cv = null, cx = null, tex = null, txt = '', on = false, near0 = 0;
  /* audit 6 : l'habitacle a sa propre scène, dessinée par-dessus l'image (avant : volant, mains et planche de bord étaient
     sous le capot de la carrosserie, donc invisibles ; on ne voyait qu'un bout de planche qui flottait à gauche) */
  const cs = new THREE.Scene(), holder = new THREE.Group(), hemi = new THREE.HemisphereLight(0xffffff, 0x8ea083, 1), sunL = new THREE.DirectionalLight(0xffffff, 1);
  holder.matrixAutoUpdate = false; cs.add(holder, hemi, sunL);
  const eye = (c) => { const h = c.head; return h ? [h[0], h[1] + 0.06, h[2] + 0.12] : [0, 1.12, 0.15]; };
  const box = (parent, w, h, d, x, y, z, m) => { const o = new THREE.Mesh(BOX, m); o.scale.set(w, h, d); o.position.set(x, y, z); parent.add(o); return o; };
  /* barre entre deux points (montant, bras) */
  function bar(o, a, b, t) { V.subVectors(b, a); const L = V.length(); o.position.copy(a).addScaledVector(V, 0.5); o.scale.set(t, L, t); Q.setFromUnitVectors(Y, V.normalize()); o.quaternion.copy(Q); }
  function screen() {
    if (!cv) { cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; cx = cv.getContext('2d'); tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; }
    return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  }
  function draw(c) {
    const v = Math.round(Math.hypot(c.vx, c.vz) * 3.6), g = c.gear ? String(c.gear) : 'N', rpm = clamp(c.rpm || 0, 0, 1.05), n = Math.round(rpm * 12), t = v + '|' + g + '|' + n;
    if (t === txt) return; txt = t;
    cx.fillStyle = '#05070a'; cx.fillRect(0, 0, 256, 96);
    for (let i = 0; i < 12; i++) { cx.fillStyle = i < n ? (i < 6 ? '#3ddc84' : i < 10 ? '#ffd23f' : '#ff3b3b') : '#1c2026'; cx.fillRect(10 + i * 20, 6, 16, 12); }
    cx.fillStyle = '#ffffff'; cx.font = 'bold 54px sans-serif'; cx.textAlign = 'left'; cx.fillText(g, 14, 84);
    cx.textAlign = 'right'; cx.fillText(String(v), 244, 84); cx.font = 'bold 16px sans-serif'; cx.fillStyle = '#9aa3ad'; cx.fillText('km/h', 244, 40);
    tex.needsUpdate = true;
  }
  function build(c) {
    clear(); car = c; kind = c.kind; if (NONE[kind]) return;
    const E = eye(c), closed = CLOSED[kind], hw = (c.hw || 1) * 0.8, acc = new THREE.MeshLambertMaterial({ color: c.accent != null ? c.accent : 0xffd23f });
    root = new THREE.Group(); holder.add(root); root.userData.acc = acc;
    // volant : incliné vers le pilote, il tourne avec la direction ; repère de couleur en haut
    const rr = closed ? 0.16 : 0.125, tilt = new THREE.Group(); root.add(tilt);
    if (closed) tilt.position.set(E[0], E[1] - 0.34, E[2] + 0.66); else if (kind === 'kart') tilt.position.set(E[0], E[1] - 0.36, E[2] + 0.45); else tilt.position.set(E[0], E[1] - 0.23, E[2] + 0.42);          // monoplace : volant bas et proche (l'habitacle est dessiné par-dessus la coque)
    tilt.rotation.x = closed ? 0.5 : kind === 'kart' ? 0.7 : 0.25;
    spin = new THREE.Group(); tilt.add(spin);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.02, 6, 28), dark); spin.add(ring);
    box(spin, 0.03, 0.035, 0.03, 0, rr, 0, acc);
    box(spin, rr * 1.9, 0.03, 0.02, 0, 0, 0.005, trim); box(spin, 0.03, rr, 0.02, 0, -rr / 2, 0.005, trim);
    gloves = [box(spin, 0.06, 0.1, 0.07, rr, -0.01, -0.02, glove), box(spin, 0.06, 0.1, 0.07, -rr, -0.01, -0.02, glove)];
    if (!closed) { const s = screen(); s.scale.set(0.13, 0.05, 1); s.position.set(0, 0.045, -0.016); s.rotation.y = Math.PI; spin.add(s); }          // monoplace : l'écran est sur le volant
    // bras : des épaules aux gants (recalculés à chaque image)
    const suit = new THREE.MeshLambertMaterial({ color: c.accent != null ? c.accent : 0x334455 });
    arms = [box(root, 1, 1, 1, 0, 0, 0, suit), box(root, 1, 1, 1, 0, 0, 0, suit)];
    shoulders = [new THREE.Vector3(E[0] + 0.21, E[1] - 0.45, E[2] - 0.08), new THREE.Vector3(E[0] - 0.21, E[1] - 0.45, E[2] - 0.08)];
    if (closed) {
      box(root, hw * 1.9, 0.1, 0.55, 0, E[1] - 0.41, E[2] + 1.0, dark);                                     // planche de bord
      box(root, 0.42, 0.13, 0.16, E[0], E[1] - 0.31, E[2] + 0.9, dark);                                     // bloc des compteurs
      const s = screen(); s.scale.set(0.3, 0.1, 1); s.position.set(E[0], E[1] - 0.3, E[2] + 0.818); s.rotation.y = Math.PI; root.add(s);
      /* pavillon, haut du pare-brise et montants : la caisse vue de l'intérieur n'existe pas (ses faces regardent dehors), on
         voyait donc le ciel à travers le toit et le haut du pare-brise flottait hors de l'écran (31 cm au-dessus des yeux) */
      const yt = E[1] + 0.17, zt = E[2] + 0.55;
      for (const sd of [1, -1]) {
        bar(box(root, 1, 1, 1, 0, 0, 0, dark), new THREE.Vector3(sd * hw * 1.18, E[1] - 0.36, E[2] + 1.15), new THREE.Vector3(sd * hw * 1.06, yt, zt), 0.05);   // montants de pare-brise
        bar(box(root, 1, 1, 1, 0, 0, 0, dark), new THREE.Vector3(sd * hw * 1.2, E[1] - 0.3, E[2] + 1.05), new THREE.Vector3(sd * hw * 1.2, E[1] - 0.3, E[2] - 0.6), 0.07);   // bas des vitres de portière
        bar(box(root, 1, 1, 1, 0, 0, 0, dark), new THREE.Vector3(sd * hw * 1.2, E[1] - 0.3, E[2] - 0.45), new THREE.Vector3(sd * hw * 1.1, yt, E[2] - 0.35), 0.09);   // montant central, juste derrière le pilote
      }
      box(root, hw * 2.1, 0.06, 0.12, 0, yt, zt, dark);                                                     // haut du pare-brise
      box(root, hw * 2.3, 0.04, 1.6, 0, yt + 0.03, zt - 0.86, roof);                                        // pavillon
      box(root, 0.2, 0.05, 0.02, 0, yt - 0.06, zt - 0.03, trim);                                            // rétroviseur intérieur
    }
    root.visible = false;
  }
  function clear() { if (root && root.parent) root.parent.remove(root); root = null; spin = null; gloves = []; arms = []; car = null; txt = ''; }
  /* appelée par le rendu : p = voiture du joueur en vue cockpit, ou null */
  function set(G, p) {
    const cam = G.camera;
    if (p) {
      if (car !== p || kind !== p.kind) build(p);
      if (!on) { on = true; near0 = cam.near; cam.near = 0.2; cam.updateProjectionMatrix(); }
      p.group.visible = !p.gone;
      if (p.decals) p.decals.visible = false; if (p.glassMesh) p.glassMesh.visible = false;
      if (root) {
        root.visible = true;
        spin.rotation.z = -clamp(p.steer || 0, -1, 1) * 1.7;
        root.updateMatrixWorld(true);
        for (let i = 0; i < 2; i++) { gloves[i].getWorldPosition(W2); root.worldToLocal(W2); bar(arms[i], shoulders[i], W2, 0.085); }
        if (cv) draw(p);
      }
    } else if (on) {
      on = false; cam.near = near0 || 0.5; cam.updateProjectionMatrix();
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
    r.autoClear = false; r.clearDepth(); r.render(cs, cam); r.autoClear = ac;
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
  return { set, eye, clear, down, overlay, hood };
})();

'use strict';
/* =====================================================================
   6e. LES MÉCANICIENS DU GARAGE (Showroom, 15zl-accueil.js ; docs/MENUS.md)
   Des silhouettes détaillées, vues de près : les personnages de la piste (06c-figures.js) sont faits de boîtes et se voient de loin.
   Chacun a un vrai geste, du début à la fin : la main va à l'outil, le coude et le genou plient dans le bon sens (deux os,
   calculés d'après la main et le pied), les pieds restent posés au sol. Avant : l'un agitait les mains, l'autre ne bougeait pas.
   - pose(m, o) : bassin, poitrine, tête, mains, pieds, dans le repère du personnage (x vers sa gauche, y haut, z devant).
   ===================================================================== */
const Mecanos = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), A = V(0, 0, 0), C = V(0, 0, 0), D = V(0, 0, 0), E = V(0, 0, 0), Q = new THREE.Quaternion();
  const SKIN = [0xc98f68, 0xe2b48f, 0x7d4f35];
  let G = null;
  function geos() {
    if (G) return G;
    const limb = (r1, r2) => new THREE.CylinderGeometry(r2, r1, 1, 14, 1);          // du début (bas) vers la fin (haut), longueur 1
    G = { arm: limb(0.062, 0.048), fore: limb(0.045, 0.034), thigh: limb(0.088, 0.064), shin: limb(0.062, 0.046), neck: limb(0.052, 0.048), ball: new THREE.SphereGeometry(1, 14, 10),
      hand: new THREE.CapsuleGeometry(0.036, 0.055, 4, 10), foot: new THREE.CapsuleGeometry(0.046, 0.16, 4, 10).rotateX(Math.PI / 2), sole: new THREE.BoxGeometry(0.095, 0.022, 0.27) };
    /* buste : sections ovales de la taille aux épaules ; bassin */
    const oval = (S) => { const n = 18, p = [], ix = []; S.forEach(([y, a, b, z]) => { for (let i = 0; i <= n; i++) { const t = i / n * TAU; p.push(Math.cos(t) * a, y, Math.sin(t) * b + (z || 0)); } }); for (let j = 0; j + 1 < S.length; j++) for (let i = 0; i < n; i++) { const q = j * (n + 1) + i; ix.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    G.torso = oval([[-0.02, 0.01, 0.01], [-0.02, 0.15, 0.105], [0.1, 0.15, 0.108], [0.24, 0.172, 0.118], [0.36, 0.188, 0.118], [0.44, 0.178, 0.1], [0.49, 0.12, 0.075], [0.515, 0.055, 0.052], [0.515, 0.001, 0.001]]);
    G.hips = oval([[-0.13, 0.001, 0.001], [-0.13, 0.12, 0.09], [-0.06, 0.158, 0.118], [0.03, 0.155, 0.11], [0.05, 0.15, 0.106], [0.05, 0.001, 0.001]]);
    G.head = new THREE.SphereGeometry(0.105, 22, 16).scale(0.86, 1.18, 1); G.nose = new THREE.SphereGeometry(0.017, 8, 6); G.ear = new THREE.SphereGeometry(0.023, 8, 6).scale(0.5, 1, 0.8); G.eye = new THREE.SphereGeometry(0.0105, 8, 6);
    G.cap = new THREE.SphereGeometry(0.113, 20, 10, 0, TAU, 0, 1.42).scale(0.92, 1.02, 1.03); G.peak = new THREE.CylinderGeometry(0.085, 0.085, 0.011, 20, 1, false, -Math.PI / 2, Math.PI).scale(0.95, 1, 1.15); G.muff = new THREE.CylinderGeometry(0.036, 0.036, 0.03, 14).rotateZ(Math.PI / 2);
    return G;
  }
  /* un personnage : ses pièces, accrochées à un groupe placé au sol */
  function make(mat, i) {
    const g = geos(), o = { root: new THREE.Group(), i }, M = o.mats = { top: mat(0x1b78cf, 0.8), pants: mat(0x1b2130, 0.85), skin: mat(SKIN[i % 3], 0.6), glove: mat(0x1a1c21, 0.8), shoe: mat(0x0f1013, 0.6), cap: mat(0x111827, 0.75), eye: mat(0x101014, 0.4), trim: mat(0x2a2e36, 0.6) };
    const add = (geo, m, p) => { const k = new THREE.Mesh(geo, m); k.castShadow = k.receiveShadow = true; (p || o.root).add(k); return k; };
    o.torso = add(g.torso, M.top); o.hips = add(g.hips, M.pants); o.neck = add(g.neck, M.skin); o.head = new THREE.Group(); o.root.add(o.head);
    const h = add(g.head, M.skin, o.head); h.position.y = 0.1; add(g.nose, M.skin, o.head).position.set(0, 0.085, 0.104);
    for (const s of [1, -1]) { add(g.eye, M.eye, o.head).position.set(s * 0.036, 0.115, 0.088); add(g.ear, M.skin, o.head).position.set(s * 0.09, 0.09, 0); if (i !== 1) add(g.muff, M.trim, o.head).position.set(s * 0.1, 0.095, 0); }
    add(g.cap, M.cap, o.head).position.y = 0.128; const pk = add(g.peak, M.cap, o.head); pk.position.set(0, 0.142, 0.075); pk.rotation.x = 0.12;
    o.L = [1, -1].map((s) => ({ s, arm: add(g.arm, M.top), fore: add(g.fore, M.top), sh: add(g.ball, M.top), el: add(g.ball, M.top), hand: add(g.hand, M.glove), thigh: add(g.thigh, M.pants), shin: add(g.shin, M.pants), hp: add(g.ball, M.pants), kn: add(g.ball, M.pants), foot: add(g.foot, M.shoe), sole: add(g.sole, M.eye) }));
    for (const l of o.L) { l.sh.scale.setScalar(0.064); l.el.scale.setScalar(0.049); l.hp.scale.setScalar(0.089); l.kn.scale.setScalar(0.065); }
    return o;
  }
  const seg = (k, a, b) => { A.subVectors(b, a); const n = A.length() || 1e-4; k.position.copy(a).addScaledVector(A, 0.5); k.scale.set(1, n, 1); k.quaternion.setFromUnitVectors(UP, A.divideScalar(n)); };
  /* articulation du milieu (coude, genou) : os de longueurs l1 et l2 entre a et b, plié du côté de `pole` ; b est ramené à portée */
  function joint(a, b, l1, l2, pole, out) {
    C.subVectors(b, a); let d = C.length(); const mx = (l1 + l2) * 0.998; if (d > mx) { C.multiplyScalar(mx / d); b.copy(a).add(C); d = mx; }
    C.divideScalar(d || 1); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    D.copy(pole).addScaledVector(C, -pole.dot(C)).normalize(); return out.copy(a).addScaledVector(C, x).addScaledVector(D, h);
  }
  const P = { sh: V(0, 0, 0), el: V(0, 0, 0), hd: V(0, 0, 0), hp: V(0, 0, 0), kn: V(0, 0, 0), ft: V(0, 0, 0), ch: V(0, 0, 0), pl: V(0, 0, 0) }, EU = new THREE.Euler(0, 0, 0, 'YXZ');
  /* o : { x, z, yaw, hip [x, y, z], lean, twist, roll, look [haut-bas, gauche-droite], hands [[x, y, z], …] (gauche, droite), feet [[x, y, z, pointe], …], out (coudes écartés) } */
  function pose(m, o) {
    m.root.visible = true; m.root.position.set(o.x, o.y || 0, o.z); m.root.rotation.y = o.yaw || 0;
    const [hx, hy, hz] = o.hip; Q.setFromEuler(EU.set(o.lean || 0, o.twist || 0, o.roll || 0));
    m.hips.position.set(hx, hy, hz); m.hips.rotation.set((o.lean || 0) * 0.35, (o.twist || 0) * 0.4, 0);
    m.torso.position.set(hx, hy + 0.04, hz); m.torso.quaternion.copy(Q);
    P.ch.set(0, 0.5, 0).applyQuaternion(Q).add(m.torso.position); E.set(0, 0.59, 0.012).applyQuaternion(Q).add(m.torso.position); seg(m.neck, P.ch, E);
    m.head.position.copy(E); const lk = o.look || [0, 0]; m.head.rotation.set((o.lean || 0) * 0.35 + lk[0], (o.twist || 0) + lk[1], 0, 'YXZ');
    m.L.forEach((l, k) => {
      const s = l.s, H = o.hands[k], F = o.feet[k];
      P.sh.set(s * 0.185, 0.42, 0).applyQuaternion(Q).add(m.torso.position); P.hd.set(H[0], H[1], H[2]); P.pl.set(s * (o.out == null ? 0.5 : o.out), -0.8, -0.5); joint(P.sh, P.hd, 0.29, 0.27, P.pl, P.el);
      l.sh.position.copy(P.sh); l.el.position.copy(P.el); seg(l.arm, P.sh, P.el); seg(l.fore, P.el, P.hd); l.hand.position.copy(P.hd); l.hand.quaternion.copy(l.fore.quaternion);
      P.hp.set(hx + s * 0.088, hy - 0.05, hz); P.ft.set(F[0], F[1] + 0.085, F[2]); P.pl.set(s * 0.12, 0.1, 1); joint(P.hp, P.ft, 0.44, 0.43, P.pl, P.kn);
      l.hp.position.copy(P.hp); l.kn.position.copy(P.kn); seg(l.thigh, P.hp, P.kn); seg(l.shin, P.kn, P.ft);
      const t = F[3] || 0; l.foot.position.set(P.ft.x, P.ft.y - 0.035 + Math.sin(t) * 0.03, P.ft.z + 0.055 * Math.cos(t)); l.foot.rotation.x = t; l.sole.position.set(P.ft.x, P.ft.y - 0.074 + Math.sin(t) * 0.02, P.ft.z + 0.05 * Math.cos(t)); l.sole.rotation.x = t;
    });
  }
  function dress(m, top, cap) { m.mats.top.color.setHex(top); m.mats.cap.color.setHex(cap); }

  /* ---------- les gestes ---------- */
  const mix = (a, b, k) => a + (b - a) * k, ss = (k) => smooth01(k), sh = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const toLoc = (x0, z0, yaw, p) => { const dx = p[0] - x0, dz = p[2] - z0, c = Math.cos(yaw), s = Math.sin(yaw); return [dx * c - dz * s, p[1], dx * s + dz * c]; };
  /* 1. à genoux devant le moyeu, pistolet à la main. o : { hub {x, y, z}, side (+1 : flanc gauche), n : écrou visé (0 à 4, −1 : pistolet baissé), k : avancée sur cet écrou (0 à 1), far (0 : au moyeu, 1 : il a reculé) } */
  const nut = (i) => { const a = i * TAU / 5 + 0.3; return [Math.cos(a) * 0.04, Math.sin(a) * 0.04]; };
  function kneel(m, gun, o, t, still) {
    const { hub, side } = o, gap = o.gap == null ? 0.3 : o.gap, br = still ? 0 : Math.sin(t * 1.5) * 0.006, back = ss(o.far || 0), px = hub.x + side * (gap + 0.32 + 0.2 * back), pz = hub.z - 0.42 - 0.24 * back, yaw = Math.atan2(hub.x - px, hub.z - 0.02 - pz);          // du côté de l'arrière : le moyeu reste visible de la caméra
    const low = clamp((0.42 - hub.y) / 0.3, 0, 1), work = o.n >= 0, u = o.k || 0, A1 = nut(Math.max(0, o.n)), A0 = o.n > 0 ? nut(o.n - 1) : A1, mv = ss(u / 0.25), press = work ? ss((u - 0.25) / 0.12) * (1 - ss((u - 0.82) / 0.16)) : 0, on = press > 0.9 && !still;
    /* au travail : le bout du pistolet sur l'écrou ; sinon le pistolet repose sur la cuisse */
    const w = ss(o.up == null ? (work ? 1 : 0) : o.up), gw = [hub.x + side * (gap + 0.06 * (1 - press) + (on ? Math.sin(t * 150) * 0.002 : 0)), hub.y + mix(A0[1], A1[1], mv), hub.z + mix(A0[0], A1[0], mv)], rest = [px - side * 0.3, 0.44, pz + 0.12], g = [mix(rest[0], gw[0], w), mix(rest[1], gw[1], w), mix(rest[2], gw[2], w)];
    const L = (p) => toLoc(px, pz, yaw, p), hR = L([g[0] + side * 0.02, g[1] - 0.12, g[2]]), hL = w > 0.5 ? L([g[0] - side * 0.06, g[1] - 0.045, g[2] - 0.03]) : L([hub.x + side * (0.12 + 0.3 * back), hub.y + 0.02 + (still ? 0 : Math.sin(t * 2.3) * 0.09), hub.z - 0.03 + (still ? 0 : Math.cos(t * 2.3) * 0.09)]);
    pose(m, { x: px, z: pz, yaw, hip: [0, 0.47 - 0.06 * low + br * 0.4, -0.12], lean: 0.42 + 0.28 * low + br + 0.05 * w - 0.12 * back, twist: 0.06, look: [0.1 + 0.22 * low - 0.3 * back, 0.25 * back], out: 0.6, hands: [hL, hR], feet: [[0.16, 0, 0.3], [-0.13, 0.03, -0.52, 1.1]] });
    gun.visible = true; gun.position.set(g[0], g[1], g[2]); gun.rotation.set(0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0); gun.rotateX(mix(0.5, 0, w));
    return on;
  }
  /* 2. debout, il marche de a vers b (une fraction s du chemin), tourné vers yaw ; bend : accroupi (0 à 1) ; hands : mains en coordonnées du monde, ou null (bras le long du corps) */
  function stand(m, o, t, still) {
    const amp = o.amp || 0, ph = (o.dist || 0) / 0.62 * Math.PI, b = o.bend || 0, id = still ? 0 : Math.sin(t * 0.8 + m.i * 2) * 0.012 * (1 - amp) * (1 - b);
    const foot = (k) => { const q = ((ph / Math.PI + k) % 2 + 2) % 2, st = q < 1, w = st ? 0.31 - q * 0.62 : -0.31 + (q - 1) * 0.62; return [(k ? -1 : 1) * (0.1 + 0.07 * b), st ? 0 : Math.sin((q - 1) * Math.PI) * 0.09 * amp, w * amp + (k ? -0.12 : 0.1) * b, st ? 0 : 0.35 * amp * Math.cos((q - 1) * Math.PI)]; };
    const bob = Math.abs(Math.sin(ph)) * 0.018 * amp, sw = Math.sin(ph) * 0.2 * amp, H = o.hands ? o.hands.map((p) => toLoc(o.x, o.z, o.yaw, p)) : [[0.25, 0.86 + bob, 0.06 - sw], [-0.25, 0.86 + bob, 0.06 + sw]];
    pose(m, { x: o.x, z: o.z, yaw: o.yaw, hip: [id, 0.965 - 0.02 * amp + bob - 0.485 * b, -0.12 * b], lean: (o.lean || 0) + 0.03 * amp + 0.55 * b, roll: id, look: o.look || [0.1, 0], out: o.hands ? 0.8 : 0.3, hands: H, feet: [foot(0), foot(1)] });
    return bob;
  }
  /* 3. l'ingénieur : il lit sa tablette, touche l'écran, relève la tête vers la voiture, change d'appui */
  function engineer(m, pad, o, t, still) {
    const u = still ? 0 : t % 11, up = ss((u - 5) / 0.8) * (1 - ss((u - 9.4) / 0.9)), tap = u < 5 ? Math.max(0, Math.sin(u * 4.4)) ** 6 * (Math.floor(u / 1.43) % 2 ? 1 : 0.2) : 0, sw = still ? 0 : Math.sin(t * 0.37), hx = sw * 0.03;
    pose(m, { x: o.x, z: o.z, yaw: o.yaw, hip: [hx, 0.965 - Math.abs(sw) * 0.006, 0], lean: 0.06 - up * 0.05, roll: -sw * 0.03, twist: up * 0.12, look: [0.42 * (1 - up) - 0.02 * up, up * 0.25], out: 0.35,
      hands: [[0.13, 1.18, 0.31], [-0.05 - up * 0.1, 1.25 - tap * 0.015 - up * 0.1, 0.27 + 0.03 * (1 - tap)]], feet: [[0.12, 0, 0.03], [-0.12, 0, -0.05]] });
    if (pad.parent !== m.root) m.root.add(pad); pad.position.set(0.04, 1.2, 0.35); pad.rotation.set(0.7, 0, 0);
  }

  /* ---------- le changement de roue, d'un bout à l'autre (voiture sur chandelles, roue démontée) ----------
     le porteur prend une roue au râtelier, l'apporte, la présente sur le moyeu ; l'autre serre les cinq écrous, contrôle, desserre ;
     la roue repart au râtelier, et on recommence. Renvoie vrai quand le pistolet tourne. */
  const T0 = { take: 2.2, turn: 1.2, mount: 1.6, nut: 1.15, check: 2.6, un: 0.8 };
  function wheelJob(A2, B2, gun, wheel, o, t, still) {
    const { hub, side, rack } = o, S = [rack.x, rack.z + 0.75], E1 = [hub.x + side * 1.02, hub.z + 0.12], dist = Math.hypot(E1[0] - S[0], E1[1] - S[1]), tw = dist / 0.95, yW = Math.atan2(E1[0] - S[0], E1[1] - S[1]), yH = Math.atan2(hub.x - E1[0], hub.z - E1[1]), P1 = [];
    const D1 = [T0.take, T0.turn, tw, T0.mount, T0.nut * 5, T0.check, T0.un * 5, T0.mount, T0.turn, tw, T0.turn]; let c = 0; for (const d of D1) { P1.push(c); c += d; }
    let u = still ? P1[4] + T0.nut * 2.5 : (t + P1[3]) % c, k = D1.length - 1; while (k > 0 && u < P1[k]) k--; const f = clamp((u - P1[k]) / D1[k], 0, 1);
    /* le porteur */
    let x = S[0], z = S[1], yaw = Math.PI, amp = 0, d = 0, bend = 0, w = null, look = [0.1, 0]; const HB = [hub.x + side * 0.02, hub.y, hub.z];
    const held = (x0, z0, y0, h) => [x0 + Math.sin(y0) * 0.37, h, z0 + Math.cos(y0) * 0.37, y0], RK = [rack.x, rack.y, rack.z, Math.PI];
    const blend = (a, b, q) => [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q), a[3] + sh(b[3] - a[3]) * q], onHub = [HB[0], HB[1], HB[2], side > 0 ? -Math.PI / 2 : Math.PI / 2];
    if (k === 0) { w = blend(RK, held(x, z, yaw, 1.08), ss((f - 0.45) / 0.5)); if (f < 0.45) w = RK; }
    else if (k === 1) { yaw = Math.PI + sh(yW - Math.PI) * ss(f); w = held(x, z, yaw, 1.08); }
    else if (k === 2 || k === 9) { const s = k === 2 ? f : 1 - f, e = clamp(s, 0, 1); x = mix(S[0], E1[0], e); z = mix(S[1], E1[1], e); d = dist * (k === 2 ? e : 1 - e); amp = Math.min(1, Math.min(f, 1 - f) * 10 + 0.05); yaw = k === 2 ? yW + sh(yH - yW) * ss((f - 0.8) / 0.2) : yW + Math.PI; w = held(x, z, yaw, 1.08); }
    else if (k === 3 || k === 7) { x = E1[0]; z = E1[1]; yaw = yH; const q = k === 3 ? f : 1 - f, dn = ss(q / 0.7), e = ss((q - 0.45) / 0.5); bend = dn * clamp((1.0 - hub.y) / 0.55, 0, 1); w = blend(held(x, z, yaw, mix(1.08, hub.y + 0.06, dn)), onHub, e); }
    else if (k >= 4 && k <= 6) { x = E1[0]; z = E1[1]; yaw = yH; w = onHub; const s = k === 4 ? ss((u - P1[4]) / 1) : k === 6 ? 1 - ss((f - 0.7) / 0.3) : 1; bend = (1 - s) * clamp((1.0 - hub.y) / 0.55, 0, 1); x += side * 0.35 * s; z += 0.1 * s; amp = 0; look = [0.45, 0]; }
    else if (k === 8) { x = E1[0]; z = E1[1]; yaw = yH + sh(yW + Math.PI - yH) * ss(f); w = held(x, z, yaw, 1.08); }
    else { yaw = yW + Math.PI + sh(Math.PI - yW - Math.PI) * ss(f / 0.5); w = blend(held(x, z, yaw, 1.08), RK, ss((f - 0.5) / 0.5)); }
    /* les mains tiennent la roue par les côtés tant qu'il la porte ; au moyeu, elles la lâchent */
    let hands = null; const free = k >= 4 && k <= 6 ? 1 : k === 0 ? 1 - ss((f - 0.15) / 0.3) : 0;
    if (free < 1) { const c1 = Math.cos(w[3]), s1 = Math.sin(w[3]); hands = [1, -1].map((s) => { const h = [w[0] + c1 * s * 0.3 - s1 * 0.05, w[1] - 0.1, w[2] - s1 * s * 0.3 - c1 * 0.05]; if (!free) return h; const r = [x + Math.cos(yaw) * s * 0.25, 0.8, z - Math.sin(yaw) * s * 0.25]; return h.map((v, j) => mix(v, r[j], free)); }); }
    stand(B2, { x, z, yaw, amp, dist: d, bend, hands, look }, t, still);
    wheel.visible = true; wheel.position.set(w[0], w[1], w[2]); wheel.rotation.set(0, w[3] + Math.PI / 2, 0);
    /* celui qui serre */
    let n = -1, q = 0, up = 0, far = 0; const tk = k === 4 ? T0.nut : T0.un;
    if (k === 4 || k === 6) { const v = u - P1[k]; n = Math.min(4, Math.floor(v / tk)); q = clamp(v / tk - n, 0, 1); up = Math.min(ss(v / 0.5), ss((D1[k] - v) / 0.4)); far = 0; }
    else if (k === 2) far = ss((f - 0.8) / 0.2); else if (k === 3) far = 1 - ss((f - 0.75) / 0.25); else if (k === 7) far = ss(f / 0.2) - ss((f - 0.8) / 0.2);          // le reste du temps, il essuie le moyeu
    return kneel(A2, gun, { hub, side, n, k: q, up, far }, t, still);
  }
  /* voiture entière (autres catégories) : l'un resserre les écrous en place, l'autre essuie la carrosserie au chiffon */
  function tighten(m, gun, o, t, still) { const T = 1.15, c = T * 5 + 3, u = still ? T * 2.5 : t % c, v = Math.min(u, T * 5), n = u < T * 5 ? Math.min(4, Math.floor(v / T)) : -1; return kneel(m, gun, { hub: o.hub, side: o.side, gap: 0.21, n, k: clamp(v / T - n, 0, 1), up: Math.min(ss(u / 0.5), ss((T * 5 + 0.3 - u) / 0.5)), far: 0 }, t, still); }
  function polish(m, rag, o, t, still) {          // o : { p : point de la carrosserie, side }
    const a = still ? 0 : t * 2.6, r = still ? 0 : 0.075, lx = Math.sin((still ? 0 : t) * 0.35) * 0.13, h = [o.p.x + o.side * 0.04, o.p.y + Math.sin(a) * r * 0.6, o.p.z + Math.cos(a) * r + lx], x = o.p.x + o.side * 0.52, b = clamp((0.95 - o.p.y) / 0.6, 0, 1);
    const yaw = o.side > 0 ? -Math.PI / 2 : Math.PI / 2, z = o.p.z + o.side * -0.12, rest = [x - o.side * 0.2, 0.62 + 0.25 * (1 - b), z + o.side * 0.24];
    stand(m, { x, z, yaw, bend: b * 0.8, lean: 0.22, hands: [rest, h], look: [0.35, 0] }, t, still);
    rag.visible = true; rag.position.set(h[0] - o.side * 0.03, h[1] - 0.01, h[2]);
  }
  return { make, pose, dress, engineer, stand, wheelJob, tighten, polish };
})();

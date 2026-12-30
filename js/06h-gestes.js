'use strict';
/* =====================================================================
   6h. LES GESTES des personnages (docs/PERSONNAGES.md)
   Un geste est une fonction (t, p, o) → pose. Une pose dit où vont le bassin, les mains et les pieds ; le corps suit (épaules, coudes, genoux).
   p.geste('salue', { … }) lance un geste, avec un fondu depuis le précédent ; p.update(dt) l'avance ; p.pose({ … }) pose sans animer.
   Pose : { hip [côté, haut, devant] en mètres, hipR [avant, tourné, penché], sp dos [avant, tourné, penché], hd tête [bas, gauche, penchée],
     aL, aR : { t : où va le poignet, r : repère, f : vers où vont les doigts, n : vers où regarde la paume, p : vers où pointe le coude, g : prise },
     lL, lR : { t : [écart, levée, devant] en mètres, yaw, pitch (talon levé), kx (genou écarté) } }
   Repères d'une main : 'e' épaule, 'c' milieu du buste, 'h' yeux, 'b' bassin (unité : la longueur du bras), 'r' le sol sous le personnage (mètres),
   'm' le monde (mètres). Dans e, c, h, b et r, x va vers l'extérieur : un même nombre sert aux deux mains.
   ===================================================================== */
const Gestes = (() => {
  const V = Perso.V, ss = smooth01, mix = (a, b, k) => a + (b - a) * k, UP = V(0, 1, 0), S2 = ['L', 'R'];
  const q0 = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qi = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), M = new THREE.Matrix4(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), ax = V(), ay = V(), az = V();
  const eul = (q, a) => q.setFromEuler(E.set(a[0] || 0, a[1] || 0, a[2] || 0));
  /* repère (y le long de d, z du côté de k) */
  function frame(d, k, q) { ay.copy(d).normalize(); az.copy(k).addScaledVector(ay, -k.dot(ay)); if (az.lengthSq() < 1e-6) az.set(ay.y, -ay.x, 0.01); az.normalize(); ax.crossVectors(ay, az); return q.setFromRotationMatrix(M.makeBasis(ax, ay, az)); }
  /* prises : angles des trois phalanges, pour [pouce, index, majeur, annulaire, auriculaire] ; e : doigts écartés */
  const PRISE = {
    repos: { c: [[0.15, 0.2, 0.1], [0.15, 0.25, 0.15], [0.22, 0.3, 0.2], [0.28, 0.35, 0.2], [0.32, 0.35, 0.2]] }, plat: { c: [[0, 0.05, 0], [-0.1, 0.03, 0], [-0.1, 0.03, 0], [-0.08, 0.03, 0], [-0.06, 0.05, 0]] },
    ouverte: { c: [[-0.25, 0, 0], [-0.12, 0.05, 0.05], [-0.1, 0.08, 0.05], [-0.06, 0.1, 0.05], [0, 0.12, 0.05]], e: 0.12 }, poing: { c: [[0.45, 0.7, 0.75], [1.25, 1.55, 1.0], [1.3, 1.6, 1.0], [1.35, 1.6, 1.0], [1.35, 1.6, 1.0]] },
    tient: { c: [[0.35, 0.45, 0.4], [0.75, 1.0, 0.6], [0.8, 1.05, 0.65], [0.85, 1.05, 0.65], [0.9, 1.05, 0.65]] }, large: { c: [[0.05, 0.25, 0.25], [0.3, 0.5, 0.4], [0.32, 0.55, 0.4], [0.35, 0.55, 0.4], [0.4, 0.5, 0.4]], e: 0.08 },
    pointe: { c: [[0.45, 0.6, 0.5], [0.02, 0.05, 0.02], [1.25, 1.55, 1.0], [1.3, 1.6, 1.0], [1.3, 1.6, 1.0]] }, pouce: { c: [[-0.35, -0.1, -0.1], [1.25, 1.55, 1.0], [1.3, 1.6, 1.0], [1.35, 1.6, 1.0], [1.35, 1.6, 1.0]] },
    victoire: { c: [[0.5, 0.8, 0.7], [-0.05, 0.02, 0.02], [-0.05, 0.02, 0.02], [1.35, 1.6, 1.0], [1.35, 1.6, 1.0]], e: 0.18 }, cornes: { c: [[0.5, 0.8, 0.7], [-0.05, 0.02, 0.02], [1.3, 1.6, 1.0], [1.35, 1.6, 1.0], [0, 0.05, 0.05]] },
  };
  const idx = {}; let nB = 0;
  function initPose() {
    const p = this, B = p.bones, J = p.J; if (!nB) { nB = p.sk.bones.length; p.sk.bones.forEach((b, i) => { idx[b.name] = i; }); }
    p.cur = p.sk.bones.map(() => new THREE.Quaternion()); p.tgt = p.sk.bones.map(() => new THREE.Quaternion()); p.from = p.sk.bones.map(() => new THREE.Quaternion()); p.W = p.sk.bones.map(() => new THREE.Quaternion()); p.X = p.sk.bones.map((b) => J[b.name].clone());
    p.hipT = V(); p.hipC = V(); p.hipF = V(); p.fade = 1; p.fadeT = 0.35; p.g = null; p.o = {}; p.gt = 0; p.dist = 0; p.arm = {}; p.leg = {}; p.fing = {};
    for (const s of S2) {
      const sg = s === 'L' ? 1 : -1, a = J['arm' + s], f = J['fore' + s], h = J['hand' + s], d1 = V().subVectors(f, a), d2 = V().subVectors(h, f), back = V(0, -0.25, -1);
      p.arm[s] = { sg, l1: d1.length(), l2: d2.length(), r1: frame(d1, back, new THREE.Quaternion()).clone().invert(), r2: frame(d2, back, new THREE.Quaternion()).clone().invert(), e2: d2.clone().normalize(), hq: p.hb[s].q.clone().invert() };
      const l = J['leg' + s], k = J['shin' + s], ft = J['foot' + s], b1 = V().subVectors(k, l), b2 = V().subVectors(ft, k), fw = V(0, 0, 1); p.leg[s] = { sg, l1: b1.length(), l2: b2.length(), r1: frame(b1, fw, new THREE.Quaternion()).clone().invert(), r2: frame(b2, fw, new THREE.Quaternion()).clone().invert(), toe: V().subVectors(J['toe' + s], ft) };
      p.fing[s] = []; for (let i = 1; i <= 5; i++) for (let j = 1; j <= 3; j++) { const n = 'f' + i + j + s, e = j < 3 ? J['f' + i + (j + 1) + s] : J['tip' + ((s === 'L' ? 0 : 5) + i - 1)], d = V().subVectors(e, J[n]).normalize(), nz = p.hb[s].z.clone(); if (i === 1) nz.multiplyScalar(0.75).addScaledVector(p.hb[s].x, -0.65).normalize(); p.fing[s].push({ i: idx[n], f: i - 1, j: j - 1, a: V().crossVectors(d, nz).normalize(), z: p.hb[s].z.clone().multiplyScalar(s === 'L' ? 1 : -1) }); }
    }
    p.AL = (p.arm.L.l1 + p.arm.L.l2 + p.arm.R.l1 + p.arm.R.l2) / 2; p.s = p.H / 1.78; p.pose(stance(0, p, {})); }
  /* pose → rotations de tous les os (p.tgt) */
  function solve(p, o) {
    const J = p.J, W = p.W, X = p.X, T = p.tgt, s = p.s, par = p.sk.bones, set = (n, q) => { const i = idx[n]; W[i].copy(q); }, wp = (n, pn) => { const i = idx[n], k = idx[pn]; return X[i].subVectors(J[n], J[pn]).applyQuaternion(W[k]).add(X[k]); };
    const rel = (n, pn, a) => { const i = idx[n]; eul(T[i], a); W[i].multiplyQuaternions(W[idx[pn]], T[i]); wp(n, pn); };
    const h = o.hip || [0, 0, 0], hr = o.hipR || [0, 0, 0], sp = o.sp || [0, 0, 0], hd = o.hd || [0, 0, 0];
    eul(T[0], hr); W[0].copy(T[0]); X[0].copy(J.hips); X[0].x += h[0] * s; X[0].y += h[1] * s; X[0].z += h[2] * s;
    /* les jambes d'abord : si un pied n'est pas à portée, le bassin descend */
    const FT = p._ft || (p._ft = { L: V(), R: V() }); if (!o.vol) for (const k of S2) {
      const l = o['l' + k] || {}, t = l.t || [0.1, 0, 0], g = p.leg[k], pt = l.pitch || 0, a = FT[k]; a.set(J.hips.x + g.sg * t[0] * s, J['foot' + k].y + t[1] * s, t[2] * s + J['foot' + k].z);
      if (pt > 0) { a.y += Math.sin(pt) * g.toe.z * 0.95; a.z += (1 - Math.cos(pt)) * g.toe.z; } else if (pt < 0) a.y += Math.sin(-pt) * 0.05 * s;
      v1.subVectors(J['leg' + k], J.hips).applyQuaternion(W[0]).add(X[0]); const L = (g.l1 + g.l2) * 0.9985, dx = Math.hypot(a.x - v1.x, a.z - v1.z), my = a.y + Math.sqrt(Math.max(0, L * L - dx * dx)); if (v1.y > my) X[0].y -= v1.y - my;
    }
    rel('sp1', 'hips', [sp[0] * 0.3, sp[1] * 0.3, sp[2] * 0.35]); rel('sp2', 'sp1', [sp[0] * 0.35, sp[1] * 0.35, sp[2] * 0.35]); rel('chest', 'sp2', [sp[0] * 0.35, sp[1] * 0.35, sp[2] * 0.3]);
    rel('neck', 'chest', [hd[0] * 0.4 - sp[0] * 0.12, hd[1] * 0.4, hd[2] * 0.4]); rel('head', 'neck', [hd[0] * 0.6 - sp[0] * 0.2, hd[1] * 0.6, hd[2] * 0.6]); const ey = o.ey || [0, 0]; for (const k of ['eyeL', 'eyeR']) rel(k, 'head', [ey[0], ey[1], 0]);
    for (const k of S2) {
      const A = p.arm[k], g = A.sg, a = o['a' + k] || HANG, t = a.t || HANG.t, L = p.AL, qc = W[idx.chest];
      /* clavicule : elle monte et avance avec le bras */
      wp('clav' + k, 'chest'); v1.subVectors(J['arm' + k], J.chest).applyQuaternion(qc).add(X[idx.chest]);          // épaule au repos
      const at = v2, sp0 = a.r || 'e'; at.set(t[0] * g, t[1], t[2]);
      if (sp0 === 'e') at.multiplyScalar(L).applyQuaternion(qc).add(v1); else if (sp0 === 'c') at.multiplyScalar(L).add(v3.addVectors(J.armL, J.armR).multiplyScalar(0.5).sub(J.chest)).applyQuaternion(qc).add(X[idx.chest]);
      else if (sp0 === 'h') at.multiplyScalar(L).add(v3.copy(p.G.eye).sub(J.head)).applyQuaternion(W[idx.head]).add(X[idx.head]); else if (sp0 === 'b') at.multiplyScalar(L).applyQuaternion(W[0]).add(X[0]); else if (sp0 === 'r') at.multiplyScalar(a.k === 1 ? 1 : s); else { at.set(t[0], t[1], t[2]); p.root.worldToLocal(at); }
      let hq = null; if (a.f) {          // orientation voulue de la main, dans le même repère que le point
        v3.set(a.f[0] * g, a.f[1], a.f[2]); v4.set(a.n[0] * g, a.n[1], a.n[2]); if (sp0 === 'm') { v3.set(...a.f); v4.set(...a.n); p.root.getWorldQuaternion(qa).invert(); v3.applyQuaternion(qa); v4.applyQuaternion(qa); } else { const q = sp0 === 'h' ? W[idx.head] : sp0 === 'b' ? W[0] : sp0 === 'r' ? null : qc; if (q) { v3.applyQuaternion(q); v4.applyQuaternion(q); } }
        hq = frame(v3, v4, qb).multiply(A.hq); if (a.palm) at.sub(v5.copy(p.hold[k].position).applyQuaternion(hq));          // le point donné est celui de la paume, pas du poignet
      }
      v3.subVectors(at, v1).multiplyScalar(1 / L); qi.copy(qc).invert(); v3.applyQuaternion(qi); const up = clamp((v3.y + 0.15) * 0.42, 0, 0.5), fw = clamp(v3.z * 0.28, -0.12, 0.3); T[idx['clav' + k]].setFromEuler(E.set(0, -g * fw, g * up, 'YXZ')); W[idx['clav' + k]].multiplyQuaternions(qc, T[idx['clav' + k]]); if (a.sh) { qa.setFromAxisAngle(v5.set(0, 0, 1), g * a.sh); T[idx['clav' + k]].multiply(qa); W[idx['clav' + k]].multiplyQuaternions(qc, T[idx['clav' + k]]); }
      const sh = wp('arm' + k, 'clav' + k); v3.subVectors(at, sh); let d = v3.length(); const mx = (A.l1 + A.l2) * 0.997; if (d > mx) { v3.multiplyScalar(mx / d); d = mx; } d = Math.max(d, Math.abs(A.l1 - A.l2) + 0.03); v3.normalize(); at.copy(sh).addScaledVector(v3, d);
      const po = a.p || [0.45, -0.75, -0.6]; v4.set(po[0] * g, po[1], po[2]).applyQuaternion(qc); v4.addScaledVector(v3, -v4.dot(v3)); if (v4.lengthSq() < 1e-5) v4.set(g, 0, -0.2); v4.normalize(); const x = (A.l1 * A.l1 - A.l2 * A.l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, A.l1 * A.l1 - x * x)); v5.copy(sh).addScaledVector(v3, x).addScaledVector(v4, hh);          // le coude
      v1.subVectors(v5, sh); const iA = idx['arm' + k], iF = idx['fore' + k], iT = idx['twist' + k], iH = idx['hand' + k]; frame(v1, v4, W[iA]).multiply(A.r1); T[iA].copy(W[idx['clav' + k]]).invert().multiply(W[iA]);
      v1.subVectors(at, v5); frame(v1, v4, W[iF]).multiply(A.r2); T[iF].copy(W[iA]).invert().multiply(W[iF]); X[iF].copy(v5); X[iH].copy(at);
      if (hq) { T[iH].copy(W[iF]).invert().multiply(hq); limit(T[iH], 1.45, A.e2); } else eul(T[iH], [0, 0, 0]); if (a.w) { eul(qa, [a.w[0], a.w[1] * g, a.w[2] * g]); T[iH].multiply(qa); }
      /* la moitié de la rotation du poignet se fait dans l'avant-bras */
      { const q = T[iH], c = q.x * A.e2.x + q.y * A.e2.y + q.z * A.e2.z, tw = 2 * Math.atan2(c, q.w), an = tw > Math.PI ? tw - TAU : tw < -Math.PI ? tw + TAU : tw; T[iT].setFromAxisAngle(A.e2, an * 0.55); }
      W[iH].multiplyQuaternions(W[iF], T[iH]);
      const G = PRISE[a.g || 'repos'] || PRISE.repos; for (const f of p.fing[k]) { T[f.i].setFromAxisAngle(f.a, G.c[f.f][f.j]); if (G.e && f.j === 0 && f.f) { qa.setFromAxisAngle(f.z, (2.5 - f.f) * -G.e); T[f.i].premultiply(qa); } }
    }
    for (const k of S2) {
      const g = p.leg[k], l = o['l' + k] || {}, iL = idx['leg' + k], iS = idx['shin' + k], iF = idx['foot' + k]; if (o.vol) { T[iL].identity(); T[iS].identity(); T[iF].identity(); continue; }
      const hp = wp('leg' + k, 'hips'), a = FT[k]; v3.subVectors(a, hp); let d = v3.length(); d = clamp(d, Math.abs(g.l1 - g.l2) + 0.04, (g.l1 + g.l2) * 0.9995); v3.normalize(); v4.set(g.sg * (l.kx == null ? 0.14 : l.kx), l.ky || 0, 1); if (l.kw !== 1) v4.applyQuaternion(W[0]); v4.addScaledVector(v3, -v4.dot(v3)).normalize();
      const x = (g.l1 * g.l1 - g.l2 * g.l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, g.l1 * g.l1 - x * x)); v5.copy(hp).addScaledVector(v3, x).addScaledVector(v4, hh); v1.subVectors(v5, hp); frame(v1, v4, W[iL]).multiply(g.r1); T[iL].copy(W[0]).invert().multiply(W[iL]); v1.copy(hp).addScaledVector(v3, d).sub(v5); frame(v1, v4, W[iS]).multiply(g.r2); T[iS].copy(W[iL]).invert().multiply(W[iS]);
      const pt = l.pitch || 0; qa.setFromEuler(E.set(pt, g.sg * (l.yaw == null ? 0.16 : l.yaw), 0, 'YXZ')); T[iF].copy(W[iS]).invert().multiply(qa); const iO = idx['toe' + k]; T[iO].setFromEuler(E.set(l.toe != null ? l.toe : -Math.max(0, pt) * 0.9, 0, 0, 'YXZ'));
    }
    p.hipT.copy(X[0]);
  }
  /* un poignet ne plie pas au-delà de son angle : le reste est rendu à l'avant-bras par la torsion */
  function limit(q, max, axis) {
    if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const c = q.x * axis.x + q.y * axis.y + q.z * axis.z, tl = Math.hypot(c, q.w) || 1; qa.set(axis.x * c / tl, axis.y * c / tl, axis.z * c / tl, q.w / tl); qb.copy(q).multiply(qi.copy(qa).invert()); const an = 2 * Math.acos(clamp(Math.abs(qb.w), 0, 1)); if (an > max) { if (qb.w < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w); q0.identity(); qb.copy(q0.slerp(qb, max / an)); q.copy(qb).multiply(qa); }
  }
  function apply(p) { const b = p.sk.bones; for (let i = 0; i < b.length; i++) b[i].quaternion.copy(p.cur[i]); b[0].position.copy(p.hipC); }

  /* ---------- bouts de pose ---------- */
  const HANG = { t: [0.17, -0.955, 0.1], f: [0.03, -1, 0.12], n: [-0.96, 0, -0.28], g: 'repos', p: [0.35, 0, -1] };
  const n1 = (t, a, b) => Math.sin(t * a + b) * 0.6 + Math.sin(t * a * 1.73 + b * 2.1) * 0.4;
  /* debout, vivant : il respire et change d'appui */
  function stance(t, p, o) {
    const w = n1(t, 0.42, p.id), br = Math.sin(t * 1.6 + p.id), f = p.look.sexe === 'f' ? 0.85 : 1, e = o.ecart || 0.115; return { hip: [w * 0.026, 0, 0], hipR: [0, w * 0.05, -w * 0.035], sp: [0.015 + br * 0.008, -w * 0.04, w * 0.05], hd: [n1(t, 0.5, p.id + 2) * 0.04, n1(t, 0.33, p.id + 4) * 0.12, -w * 0.02],
      aL: Object.assign({}, HANG, { t: [0.17, -0.955 + br * 0.003, 0.09 + w * 0.02] }), aR: Object.assign({}, HANG, { t: [0.17, -0.955 + br * 0.003, 0.09 - w * 0.02] }), lL: { t: [e * f, 0, 0.02], yaw: 0.2 }, lR: { t: [e * f, 0, -0.03], yaw: 0.24 } };
  }
  const st = (t, p, o, x) => Object.assign(stance(t, p, o), x);
  const both = (a, x) => ({ aL: a, aR: Object.assign({}, a, x || {}) });
  /* marche et course : foulée réglée sur la distance parcourue (p.dist), pour que les pieds ne glissent pas */
  function walk(t, p, o) {
    const v = o.v == null ? 1.35 : o.v, run = v > 2.6, len = (run ? 1.0 + v * 0.16 : 0.55 + v * 0.14) * p.s, ph = p.dist / len, W = run ? 0.36 : 0.6, foot = (k) => {          // un cycle : deux pas ; W : part au sol
      const u = ((ph / 2 + k * 0.5) % 1 + 1) % 1, st0 = len * W * (run ? 1 : 1) / p.s; if (u < W) { const q = u / W; return { t: [run ? 0.05 : 0.075, 0, st0 * (0.5 - q) * (run ? 1 : 1) * 1.66 * (run ? 0.75 : 1)], pitch: q < 0.14 && !run ? -(1 - q / 0.14) * 0.32 : q > 0.55 ? (q - 0.55) * (run ? 1.7 : 1.35) : 0, yaw: 0.08 }; }
      const q = (u - W) / (1 - W), a = st0 * 1.66 * (run ? 0.75 : 1); return { t: [run ? 0.05 : 0.07, Math.sin(Math.min(1, q * 1.1) * Math.PI) * (run ? 0.3 : 0.09) + (run ? 0.03 : 0), mix(-0.5, 0.5, ss(q)) * a], pitch: mix(run ? 0.9 : 0.6, run ? -0.05 : -0.32, ss(q)), yaw: 0.06, kx: 0.05 };
    };
    const c = Math.sin(ph * Math.PI), sw = Math.cos(ph * Math.PI), am = run ? 0.42 : 0.26; const arm = (g) => (run ? { t: [0.1 - sw * g * 0.06, -0.52 + Math.abs(sw) * 0.05, 0.28 + sw * g * am * 0.8], f: [-0.15, 0.35, 1], n: [-1, 0, 0], g: 'poing', p: [0.25, -0.5, -1] } : { t: [0.15, -0.95 + Math.abs(sw) * 0.02, 0.12 + sw * g * am], f: [0, -1, 0.25 + sw * g * 0.2], n: [-1, 0, -0.15], g: 'repos', p: [0.3, 0, -1] });
    return { hip: [c * 0.018, (run ? -0.07 : -0.022) + Math.abs(c) * (run ? 0.07 : 0.028), 0], hipR: [run ? 0.1 : 0.02, -sw * 0.1, -c * 0.04], sp: [run ? 0.14 : 0.03, sw * 0.2, c * 0.05], hd: [run ? 0 : 0.02, -sw * 0.08, 0], aL: arm(-1), aR: arm(1), lL: foot(0), lR: foot(1) };
  }
  function sit(t, p, o) {          // assis : h, hauteur du siège ; d, dos (+ en avant)
    const h = (o.h == null ? 0.46 : o.h) / p.s, lean = o.d || 0, br = Math.sin(t * 1.5 + p.id) * 0.01, zf = o.pieds == null ? 0.42 : o.pieds; return { hip: [0, h + 0.075 - p.J.hips.y / p.s, 0], hipR: [-0.12, 0, 0], sp: [0.1 + lean + br, 0, n1(t, 0.3, p.id) * 0.03], hd: [n1(t, 0.5, p.id) * 0.05, n1(t, 0.35, p.id + 3) * 0.2, 0], ...both({ r: 'b', t: [0.24, 0.13, 0.62], f: [-0.2, -0.15, 1], n: [0, -1, 0], g: 'repos', p: [0.8, -0.2, -0.6] }), lL: { t: [0.13, 0, zf], yaw: 0.12, kx: 0.25 }, lR: { t: [0.15, 0, zf + 0.04], yaw: 0.16, kx: 0.25 } };
  }
  const knee = (x) => Object.assign({ hip: [0, -0.41, 0], hipR: [0.05, 0, 0], sp: [0.12, 0, 0], lL: { t: [0.12, 0, 0.36], yaw: 0.1 }, lR: { t: [0.12, 0, -0.42], pitch: 1.15, kx: 0.1, ky: -0.6 } }, x);

  /* ---------- la liste ; o.k (0 à 1) règle souvent l'ampleur ---------- */
  const G = {
    repos: stance,
    ecoute: (t, p, o) => { const q = Math.max(0, Math.sin(t * 0.9 + p.id)) ** 8 * Math.sin(t * 9) * 0.07, s = stance(t, p, o); s.hd = [0.05 + q, (o.vers || 0) + Math.sin(t * 0.4) * 0.05, 0.05]; return s; },
    parle: (t, p, o) => {          // il explique avec les mains, une phrase à la fois
      const u = t * 0.62 + p.id * 0.3, c = Math.floor(u), f = u - c, on = ss(f / 0.18) * (1 - ss((f - 0.78) / 0.22)), w = c % 3, s = stance(t, p, o), b = Math.sin(t * 5.2) * 0.05 * on, A = (k) => ({ t: [mix(0.17, 0.12 + 0.08 * Math.sin(c * 2.3), k), mix(-0.955, -0.52 + b, k), mix(0.1, 0.55 + 0.05 * Math.sin(t * 3.1), k)], f: [mix(0.03, -0.1, k), mix(-1, 0.25 + b * 2, k), mix(0.12, 1, k)], n: [mix(-0.96, -0.55, k), mix(0, 0.75, k), mix(-0.28, 0, k)], g: k > 0.4 ? 'ouverte' : 'repos', p: [0.4, -0.5, -0.8] });
      s.aL = A(w === 0 ? on * 0.05 : on); s.aR = A(w === 1 ? on * 0.05 : on); s.hd = [0.03 + Math.sin(t * 2.7) * 0.04, Math.sin(t * 1.1 + p.id) * 0.12, Math.sin(t * 0.9) * 0.05]; s.sp[0] += 0.05 * on; return s; },
    bras_croises: (t, p, o) => st(t, p, o, { aL: { r: 'c', t: [-0.06, -0.42, 0.44], f: [-1, 0.12, 0.05], n: [0, 0.1, -1], g: 'large', p: [0.7, -0.75, 0.15] }, aR: { r: 'c', t: [-0.04, -0.49, 0.5], f: [-1, 0.3, -0.15], n: [0, 0.2, -1], g: 'large', p: [0.7, -0.75, 0.15] } }),
    hanches: (t, p, o) => st(t, p, o, both({ r: 'b', t: [0.36, 0.25, -0.02], f: [-0.45, -0.35, 0.8], n: [-0.9, 0, -0.4], g: 'large', p: [1, 0, -0.35] })),
    mains_dos: (t, p, o) => st(t, p, o, both({ r: 'b', t: [0.07, 0.1, -0.33], f: [-0.8, -0.6, 0], n: [0, 0, -1], g: 'repos', p: [0.7, 0, -0.7] })),
    poches: (t, p, o) => st(t, p, o, both({ r: 'b', t: [0.3, 0.1, 0.13], f: [-0.1, -1, 0.15], n: [-1, 0, 0], g: 'repos', p: [0.8, 0, -0.7] })),
    salue: (t, p, o) => { const w = Math.sin(t * 7); return st(t, p, o, { hd: [-0.06, 0, w * 0.03], sp: [-0.03, 0, -0.04], aR: { t: [0.42 + w * 0.09, 0.62, 0.28], f: [w * 0.45, 1, 0.05], n: [0, -0.1, 1], g: 'ouverte', p: [0.9, -0.6, 0] } }); },
    applaudit: (t, p, o) => { const k = Math.abs(Math.sin(t * (o.v || 8.5) + p.id)), h = o.haut ? 0.25 : -0.3; return st(t, p, o, both({ r: 'c', t: [0.055 + 0.17 * k, h, 0.62], f: [-0.12, 0.65, 0.75], n: [-1, 0, 0.1], g: 'plat', p: [0.8, -0.7, -0.2] }, { t: [0.05 + 0.17 * k, h - 0.02, 0.6] })); },
    acclame: (t, p, o) => { const j = Math.max(0, Math.sin(t * 6.4 + p.id)), a = o.saut == null ? 0.1 : o.saut, w = Math.sin(t * 6.4 + p.id + 0.6) * 0.08; const s = st(t, p, o, { sp: [-0.1, 0, w * 0.5], hd: [-0.15, 0, 0], ...both({ t: [0.32 + w * 0.4, 0.84 + w, 0.08], f: [0.1, 1, 0], n: [0, 0, 1], g: 'poing', p: [1, -0.2, 0.1] }) }); const y = j * a; s.hip[1] = y - 0.05 * (1 - j); for (const k of ['lL', 'lR']) { s[k].t = [0.13, y, k === 'lL' ? 0.02 : -0.04]; s[k].pitch = j * 0.6 * (a > 0 ? 1 : 0); } return s; },
    poing: (t, p, o) => { const k = Math.sin(t * 8) * 0.07; return st(t, p, o, { sp: [-0.06, 0.12, 0], hd: [-0.12, 0, 0], aR: { t: [0.18, 0.86 + k, 0.12], f: [0, 1, 0.1], n: [-0.7, 0, 0.6], g: 'poing', p: [1, -0.1, 0.1] }, aL: { t: [0.2, -0.45, 0.42], f: [-0.2, 0.4, 0.9], n: [-1, 0, 0], g: 'poing' } }); },
    /* deux mains autour d'un objet au-dessus de la tête, puis devant soi ; l'objet se place avec p.entre(point) */
    leve: (t, p, o) => { const w = Math.sin(t * 4.6) * 0.03, l = o.large == null ? 0.2 : o.large; return st(t, p, o, { sp: [-0.12, 0, w], hd: [-0.28, 0, 0], ...both({ r: 'h', t: [l, 0.78 + w, 0.24], f: [-0.1, 1, 0.25], n: [-1, 0, 0], g: 'large', p: [1, -0.2, 0.25], palm: 1 }) }); },
    tient_devant: (t, p, o) => { const l = o.large == null ? 0.2 : o.large; return st(t, p, o, { hd: [0.2 * (o.regarde || 0), 0, 0], ...both({ r: 'c', t: [l, o.y == null ? -0.42 : o.y, 0.66], f: [-0.1, 0.15, 1], n: [-1, 0.1, 0], g: 'large', p: [0.7, -0.8, -0.3], palm: 1 }) }); },
    ramasse: (t, p, o) => { const k = o.k == null ? 0.5 - 0.5 * Math.cos(t * 1.8) : o.k; return { hip: [0, -0.3 * k, -0.2 * k], hipR: [0.5 * k, 0, 0], sp: [0.75 * k, 0, 0], hd: [0.1, 0, 0], ...both({ r: 'r', t: [0.17, mix(0.8, o.y == null ? 0.2 : o.y, k), mix(0.12, o.z == null ? 0.42 : o.z, k)], f: [-0.1, -0.6, 0.7], n: [-1, 0, 0], g: 'large', p: [0.8, 0, -0.5] }), lL: { t: [0.15, 0, 0.03] }, lR: { t: [0.15, 0, -0.05] } }; },
    secoue: (t, p, o) => { const w = Math.sin(t * 24) * 0.06; return st(t, p, o, { sp: [0.05, 0, 0], aR: { r: 'c', t: [0.06, -0.2 + w, 0.62], f: [-0.8, 0.5, 0.5], n: [-0.4, 0, 1], g: 'tient', p: [0.9, -0.4, 0] }, aL: { r: 'c', t: [0.05, -0.42 + w, 0.62], f: [-0.8, 0.4, 0.5], n: [-0.4, 0, 1], g: 'tient', p: [0.9, -0.4, 0] } }); },
    arrose: (t, p, o) => { const w = Math.sin(t * 2.6) * 0.5 + Math.sin(t * 5.3) * 0.15; return st(t, p, o, { hip: [0, -0.03, 0], hipR: [0, w * 0.25, 0], sp: [-0.1, w * 0.6, 0], hd: [-0.05, 0.2 * w, 0], aR: { r: 'c', t: [0.02, 0.02, 0.72], f: [-0.8, 0.5, 0.4], n: [-0.4, 0.2, 1], g: 'tient', p: [1, -0.3, 0] }, aL: { r: 'c', t: [0.02, -0.2, 0.6], f: [-0.8, 0.4, 0.5], n: [-0.3, 0, 1], g: 'tient', p: [1, -0.4, 0] }, lL: { t: [0.19, 0, 0.12] }, lR: { t: [0.19, 0, -0.1] } }); },
    boit: (t, p, o) => { const k = o.k == null ? ss((Math.sin(t * 0.9) + 0.3) * 2) : o.k; return st(t, p, o, { hd: [-0.2 * k, 0, 0], aR: { r: 'h', palm: 1, t: [mix(0.2, 0.03, k), mix(-0.72, -0.19, k), mix(0.5, 0.27, k)], f: [-0.95, 0.05, 0.15], n: [-0.1, mix(0, -0.35, k), -1], g: 'tient', p: [0.8, -0.65, 0.1] } }); },
    /* caméra à l'épaule droite ; un pneu porté devant soi */
    filme: (t, p, o) => st(t, p, o, { hd: [0.03, -0.1, 0.12], aR: { r: 'h', palm: 1, t: [0.2, -0.16, 0.42], f: [-0.2, 0.5, 0.8], n: [-1, 0, 0.1], g: 'tient', p: [0.75, -0.9, 0] }, aL: { r: 'h', palm: 1, t: [-0.16, -0.24, 0.62], f: [-0.75, 0.3, 0.5], n: [0, 1, 0], g: 'large', p: [0.5, -0.95, 0] } }),
    pneu: (t, p, o) => G.tient_devant(t, p, Object.assign({ large: 0.52, y: -0.5 }, o)),
    pointe: (t, p, o) => st(t, p, o, { sp: [0.02, 0.1, 0], aR: { t: [o.x == null ? 0.05 : o.x, (o.y || 0.05) + Math.sin(t * 3) * 0.015, 0.95], f: [0, 0.03, 1], n: [-0.5, -0.8, 0], g: 'pointe', p: [0.8, -0.6, 0] } }),
    pouce: (t, p, o) => st(t, p, o, { hd: [0, 0, 0.06], aR: { t: [0.05, -0.28 + Math.sin(t * 5) * 0.015, 0.68], f: [-0.45, 0, 0.9], n: [-0.9, 0, -0.45], g: 'pouce', p: [0.7, -0.8, 0] } }),
    victoire: (t, p, o) => st(t, p, o, { hd: [-0.04, 0, 0.08], aR: { t: [0.3, 0.25, 0.5], f: [0.1, 1, 0], n: [0, 0, 1], g: 'victoire', p: [0.8, -0.8, 0] } }),
    mains_tete: (t, p, o) => { const w = Math.sin(t * 1.3) * 0.05; return st(t, p, o, { sp: [0.08, w, 0], hd: [0.18, w * 2, 0], ...both({ r: 'h', t: [0.25, -0.04, 0.02], f: [-0.4, 0.62, -0.68], n: [-0.85, -0.45, 0], g: 'plat', p: [1, 0.1, 0.35] }) }); },
    pleure: (t, p, o) => { const w = Math.sin(t * 9) * 0.012; return st(t, p, o, { sp: [0.2, 0, 0], hd: [0.42 + w, 0, 0], aR: { r: 'h', t: [0.1, -0.28, 0.22], f: [-0.45, 0.85, -0.1], n: [-0.2, 0, -1], g: 'plat', p: [0.7, -0.7, 0.2] }, aL: { r: 'b', t: [0.36, 0.25, 0], f: [-0.45, -0.35, 0.8], n: [-0.9, 0, -0.4], g: 'large', p: [1, 0, -0.35] } }); },
    hausse: (t, p, o) => { const k = ss(Math.sin(t * 1.5) * 1.6), s = stance(t, p, o); for (const q of ['aL', 'aR']) s[q] = { t: [mix(0.17, 0.34, k), mix(-0.94, -0.52, k), mix(0.1, 0.42, k)], f: [mix(0, 0.65, k), mix(-1, 0.1, k), mix(0.12, 0.7, k)], n: [mix(-1, 0, k), k, 0.1], g: k > 0.5 ? 'ouverte' : 'repos', sh: 0.22 * k, p: [0.1, -0.6, -0.8] }; s.hd = [0, 0, 0.12 * k]; return s; },
    main_coeur: (t, p, o) => st(t, p, o, { hd: [-0.06, 0, 0], aR: { r: 'c', t: [-0.0, -0.3, 0.32], f: [-1, 0.25, 0], n: [0, 0, -1], g: 'plat', p: [0.8, -0.7, 0] } }),
    priere: (t, p, o) => st(t, p, o, { hd: [0.45, 0, 0], sp: [0.08, 0, 0], ...both({ r: 'b', t: [0.07, 0.12, 0.42], f: [-0.75, -0.6, 0.2], n: [0, 0, -1], g: 'repos', p: [0.9, -0.2, -0.4] }) }),
    telephone: (t, p, o) => st(t, p, o, { hd: [0, 0, -0.1], aR: { r: 'h', t: [0.24, -0.26, -0.03], f: [-0.12, 0.97, -0.12], n: [-0.95, -0.2, 0.1], g: 'large', p: [0.7, -0.75, 0.2] } }),
    radio: (t, p, o) => st(t, p, o, { hd: [0.05, 0.1, -0.08], aL: { r: 'h', t: [0.24, -0.08, 0.02], f: [-0.2, 0.95, -0.1], n: [-1, -0.2, 0], g: 'plat', p: [0.8, -0.5, 0.3] } }),
    tablette: (t, p, o) => { const k = Math.max(0, Math.sin(t * 4.4)) ** 6; return st(t, p, o, { sp: [0.06, 0, 0], hd: [0.38, 0.05, 0], aL: { r: 'c', t: [0.1, -0.5, 0.52], f: [-0.75, 0.05, 0.65], n: [0, 1, 0], g: 'large', p: [0.6, -0.8, -0.2] }, aR: { r: 'c', t: [0.12, -0.32 - 0.03 * k, 0.5], f: [-0.45, -0.45, 0.75], n: [0, -0.9, -0.3], g: 'pointe', p: [0.8, -0.5, 0] } }); },
    casque_bras: (t, p, o) => st(t, p, o, { aL: { r: 'b', t: [0.46, 0.18, 0.3], f: [-0.25, -0.15, 1], n: [-0.95, 0.1, -0.2], g: 'large', p: [0.9, 0.1, -0.8] } }),
    /* une étreinte : chacun se décale à sa gauche, les têtes passent l'une à côté de l'autre */
    embrasse: (t, p, o) => { const w = Math.sin(t * 5) * 0.02; return st(t, p, o, { hip: [0.09, 0, 0.02], sp: [0.12, 0, -0.12], hd: [0.08, 0.12, -0.06], aL: { r: 'c', t: [-0.1, 0.02 + w, 0.68], f: [-0.9, 0.1, -0.4], n: [0, 0, -1], g: 'plat', p: [1, 0, 0.2] }, aR: { r: 'c', t: [-0.08, -0.3 + w, 0.66], f: [-0.9, -0.1, -0.4], n: [0, 0, -1], g: 'plat', p: [1, -0.2, 0.2] } }); },
    porte: (t, p, o) => st(t, p, o, { sp: [-0.05, 0, 0], ...both({ r: 'e', t: [0.12, 0.35, 0.05], f: [-0.4, 0.9, 0], n: [-0.4, 0.2, 0.8], g: 'large', p: [1, -0.4, 0.4] }) }),          // il porte quelqu'un sur ses épaules
    pousse: (t, p, o) => { const s = walk(t, p, Object.assign({ v: 0.9 }, o)); s.hip[2] = -0.1; s.sp = [0.6, s.sp[1] * 0.4, 0]; s.hipR[0] = 0.25; s.hd = [-0.2, 0, 0]; const y = o.y == null ? 0.55 : o.y, z = o.z == null ? 0.72 : o.z; Object.assign(s, both({ r: 'r', t: [0.18, y, z], f: [0, 0.35, 0.9], n: [0, -0.6, 0.8], g: 'large', p: [0.7, 0.2, -0.6] })); return s; },
    danse: (t, p, o) => { const b = t * (o.v || 6.2) + p.id * 0.2, a = Math.sin(b), c = Math.sin(b * 0.5); return { hip: [c * 0.07, -0.05 - 0.04 * Math.abs(Math.sin(b)), 0], hipR: [0, c * 0.25, c * 0.1], sp: [0.03, -c * 0.3, -c * 0.12], hd: [a * 0.06, c * 0.2, 0], aL: { t: [0.3, -0.2 + a * 0.12 + c * 0.35, 0.45], f: [0, 0.8, 0.5], n: [-1, 0, 0], g: 'poing', p: [0.9, -0.6, -0.2] }, aR: { t: [0.3, -0.2 - a * 0.12 - c * 0.35, 0.45], f: [0, 0.8, 0.5], n: [-1, 0, 0], g: 'poing', p: [0.9, -0.6, -0.2] }, lL: { t: [0.16, 0, 0.05], pitch: Math.max(0, -c) * 0.5 }, lR: { t: [0.16, 0, -0.03], pitch: Math.max(0, c) * 0.5 } }; },
    marche: walk, court: (t, p, o) => walk(t, p, Object.assign({ v: 4 }, o)),
    saute: (t, p, o) => G.acclame(t, p, Object.assign({ saut: 0.25 }, o)),
    assis: sit,
    dort: (t, p, o) => { const s = sit(t, p, Object.assign({ d: -0.1, pieds: 0.6 }, o)), r = Math.sin(t * 0.9 + p.id) * 0.02; s.hd = [0.5 + r, 0, 0.22]; s.sp[0] = 0.12 + r; Object.assign(s, { aL: { r: 'c', t: [-0.02, -0.55, 0.4], f: [-1, 0, 0.1], n: [0, 0, -1], g: 'repos', p: [0.8, -0.7, 0] }, aR: { r: 'c', t: [0, -0.62, 0.42], f: [-1, 0, 0.1], n: [0, 0, -1], g: 'repos', p: [0.8, -0.7, 0] } }); return s; },
    /* au volant : o.siege [hauteur, recul], o.dos (− en arrière), o.volant [x, y, z, rayon, inclinaison], o.pieds [écart, hauteur, devant], o.braque, o.coude (vers où pointent les coudes), o.genoux (écartés),
       o.prise (angle des mains sur la jante, 0,1 : 3 h moins 10), o.tour (part du braquage que suivent les mains : 0,3 sur un volant plat) ; en mètres, dans le repère du personnage */
    volant: (t, p, o) => { const vl = o.volant || [0, 0.62, 0.5, 0.15, 0.6], b = (o.braque || 0) * (o.tour == null ? 1 : o.tour), pi = o.pieds || [0.12, 0.05, 0.85], si = o.siege || [0.2, 0], h = (g) => { const pr = o.prise == null ? 0.1 : o.prise, a = (g > 0 ? pr : Math.PI - pr) - b, c = Math.cos(a) * vl[3], d = Math.sin(a) * vl[3], ci = Math.cos(vl[4]), sn = Math.sin(vl[4]); return { r: 'r', k: 1, palm: 1, t: [(vl[0] + c) * g, vl[1] + d * ci, vl[2] + d * sn], f: [-0.35, 0.55, 0.75], n: [-0.75, -0.15, 0.6], g: 'tient', p: o.coude || [0.85, -0.6, -0.1] }; };
      return { hip: [0, si[0] / p.s + 0.09 - p.J.hips.y / p.s, (si[1] || 0) / p.s], hipR: [(o.dos || -0.3) * 0.6, 0, 0], sp: [0.12 + (o.dos || -0.3) * 0.25, 0, 0], hd: [-(o.dos || -0.3) * 0.7 + (o.tete || 0), o.regard || 0, 0], aL: h(1), aR: h(-1), lL: { t: [pi[0], pi[1], pi[2]], pitch: o.cheville == null ? -0.7 : o.cheville, yaw: 0, kx: o.genoux == null ? 0.35 : o.genoux, ky: 0.8, kw: 1 }, lR: { t: [pi[0], pi[1], pi[2]], pitch: o.cheville == null ? -0.7 : o.cheville, yaw: 0, kx: o.genoux == null ? 0.35 : o.genoux, ky: 0.8, kw: 1 } }; },
    genou: (t, p, o) => knee({ hd: [0.15, 0, 0], ...both({ r: 'r', t: [0.2, o.y == null ? 0.55 : o.y, o.z == null ? 0.62 : o.z], f: [-0.2, 0, 1], n: [-0.7, -0.6, 0], g: o.g || 'large', p: [0.8, -0.4, -0.3] }) }),
    accroupi: (t, p, o) => ({ hip: [0, -0.52, -0.1], hipR: [0.25, 0, 0], sp: [0.35, 0, 0], hd: [-0.2, 0, 0], ...both({ r: 'b', t: [0.3, 0.3, 0.8], f: [-0.3, -0.5, 0.8], n: [0, -1, 0], g: 'repos', p: [0.8, 0, -0.5] }), lL: { t: [0.16, 0, 0.06], pitch: 0.35, kx: 0.35 }, lR: { t: [0.16, 0, -0.06], pitch: 0.5, kx: 0.35 } }),
    accoude: (t, p, o) => { const y = o.y == null ? 1.02 : o.y; return st(t, p, o, { hip: [0, -0.02, -0.12], hipR: [0.15, 0, 0], sp: [0.3, 0, 0.03], hd: [-0.15, Math.sin(t * 0.4) * 0.2, 0], ...both({ r: 'r', k: 1, t: [-0.02, y + 0.03, 0.3], f: [-1, 0, 0.2], n: [0, -1, 0], g: 'repos', p: [1, -0.3, 0] }) }); },          // sur une barrière ou un muret, haut de y
    montre: (t, p, o) => st(t, p, o, { hd: [0.35, 0.25, 0], aL: { r: 'c', t: [-0.12, -0.32, 0.5], f: [-1, 0.05, 0.2], n: [0, -0.8, -0.5], g: 'poing', p: [0.8, -0.6, 0] } }),
    essuie: (t, p, o) => { const w = Math.sin(t * 5) * 0.08; return st(t, p, o, { hd: [0.05, 0, w], aR: { r: 'h', t: [0.12 + w, 0.08, 0.22], f: [-0.9, 0.3, -0.1], n: [0, 0, -1], g: 'plat', p: [0.9, -0.3, 0.3] } }); },
    cornes: (t, p, o) => { const w = Math.sin(t * 7) * 0.05; return st(t, p, o, { hd: [w * 2, 0, 0], aR: { t: [0.3, 0.75 + w, 0.2], f: [0, 1, 0.1], n: [0, 0, 1], g: 'cornes', p: [1, -0.3, 0] } }); },
  };

  /* ---------- objets des gestes : { s : main, g, pos, rot } ; sans main, entre les deux paumes ---------- */
  const OBJ = {}, obj = (k, f) => { const q = OBJ[k] || (OBJ[k] = Coiffes.join(f())); return Coiffes.mesh(q, Coiffes.gloss(Perso.finOn())); }, T3 = (g, c) => Coiffes.tint(g, c);
  const OUTIL = {
    boit: () => ({ s: 'R', g: obj('gobelet', () => [T3(new THREE.CylinderGeometry(0.036, 0.027, 0.1, 18, 1, true), 0xf0f2f5), T3(new THREE.CylinderGeometry(0.0275, 0.0275, 0.003, 18).translate(0, -0.049, 0), 0xf0f2f5), T3(new THREE.CylinderGeometry(0.0345, 0.0345, 0.002, 18).translate(0, 0.036, 0), 0x5a3a20), T3(new THREE.CylinderGeometry(0.0345, 0.0315, 0.03, 18, 1, true).scale(1.02, 1, 1.02), 0xc8202c)]), pos: [0, 0, 0.012] }),
    telephone: () => ({ s: 'R', g: obj('tel', () => [T3(new THREE.BoxGeometry(0.074, 0.152, 0.009), 0x16181d), T3(new THREE.BoxGeometry(0.066, 0.142, 0.001).translate(0, 0, 0.005), 0x3a6a9a)]), pos: [0, 0.03, -0.004], rot: [0, 0, 0] }),
    tablette: () => ({ s: 'L', g: obj('tab', () => [T3(new THREE.BoxGeometry(0.19, 0.265, 0.009), 0x1b1d22), T3(new THREE.BoxGeometry(0.17, 0.24, 0.001).translate(0, 0, 0.005), 0xb8d8ee), ...[0, 1, 2, 3].map((i) => T3(new THREE.BoxGeometry(0.13 - i * 0.02, 0.012, 0.001).translate(-0.01, 0.08 - i * 0.04, 0.0058), i % 2 ? 0x2a9d5c : 0x1d4f8a))]), pos: [0, 0.06, 0.004], rot: [0, 0, 0] }),
    filme: (p) => { const g = obj('cam', () => [T3(new THREE.BoxGeometry(0.1, 0.15, 0.34), 0x22242a), T3(new THREE.CylinderGeometry(0.045, 0.05, 0.17, 20).rotateX(Math.PI / 2).translate(0, 0.01, 0.25), 0x111317), T3(new THREE.CylinderGeometry(0.04, 0.04, 0.004, 20).rotateX(Math.PI / 2).translate(0, 0.01, 0.336), 0x4a6a8a), T3(new THREE.BoxGeometry(0.03, 0.03, 0.2).translate(0, 0.11, 0.02), 0x111317), T3(new THREE.BoxGeometry(0.05, 0.035, 0.09).translate(0.07, 0.04, 0.05), 0x111317), T3(new THREE.BoxGeometry(0.018, 0.018, 0.006).translate(0.03, 0.06, 0.171), 0xe02020)]); g.position.set(-0.17 * p.G.s, p.G.eye.y - 0.06, p.G.eye.z + 0.1); const h = new THREE.Group(); h.add(g); h.position.copy(p.J.chest).negate(); const q = new THREE.Group(); q.add(h); q.fixe = 1; return { g: q, os: 'chest' }; },
    pneu: () => ({ g: obj('pneu', () => [T3(new THREE.TorusGeometry(0.235, 0.085, 14, 32).scale(1, 1, 1.35), 0x17181b), T3(new THREE.CylinderGeometry(0.165, 0.165, 0.16, 24, 1, true).rotateX(Math.PI / 2), 0x8a9098), ...[0, 1, 2, 3, 4].map((i) => T3(new THREE.BoxGeometry(0.035, 0.32, 0.03).translate(0, 0, 0.05).rotateZ(i / 5 * TAU), 0xa8aeb6))]) }),
  };
  Object.assign(Perso.METHODS, {
    initPose,
    /* pose figée, sans animation ; k (0 à 1) : ne fait qu'une part du chemin depuis la pose d'avant */
    pose(o, k) { solve(this, o); if (k < 1) { for (let i = 0; i < this.cur.length; i++) this.cur[i].slerp(this.tgt[i], k); this.hipC.lerp(this.hipT, k); } else { for (let i = 0; i < this.cur.length; i++) this.cur[i].copy(this.tgt[i]); this.hipC.copy(this.hipT); } apply(this); return this; },
    /* lance un geste ; opt.fondu : durée du passage (0,35 s) ; même geste redemandé : ses réglages changent, il continue */
    geste(n, o) { const f = typeof n === 'function' ? n : G[n] || G.repos; this.o = o || {}; if (f !== this.g) { this.g = f; this.gt = 0; this.fade = 0; this.fadeT = this.o.fondu == null ? 0.35 : this.o.fondu; for (let i = 0; i < this.cur.length; i++) this.from[i].copy(this.cur[i]); this.hipF.copy(this.hipC); this.outil(typeof n === 'function' || this.o.objet === false ? null : OUTIL[n]); } return this; },
    /* l'objet qui va avec le geste (gobelet, téléphone…) ; o.objet = false : la scène donne le sien */
    outil(f) { const a = this._ou; if (a) { if (a.os) this.bones[a.os].remove(a.g); else if (a.s) { if (this.held[a.s] === a.g) this.tient(null, a.s); } else this.root.remove(a.g); this._ou = null; } if (!f) return; const q = f(this); if (q.s && this.held[q.s]) return; this._ou = q; if (q.os) this.bones[q.os].add(q.g); else if (q.s) this.tient(q.g, q.s, q.pos, q.rot); else this.root.add(q.g); },
    update(dt) {
      this.t += dt; this.gt += dt; if (!this.g) this.geste('repos'); const o = this.o; if (this.g === walk || this.g === G.court || this.g === G.pousse) this.dist += dt * (o.v == null ? (this.g === G.court ? 4 : this.g === G.pousse ? 0.9 : 1.35) : o.v);
      const s = this.g(o.sync ? o.sync() : this.t, this, o); if (o.plus) o.plus(s, this);          // plus : retouche de la pose par la scène
      if (this.eyeTo) {          // le regard : la tête fait la moitié du chemin, les yeux le reste
        v1.copy(this.eyeTo); this.root.worldToLocal(v1).sub(v2.copy(this.G.eye).setY(this.G.eye.y + this.hipC.y - this.J.hips.y)); const yw = clamp(Math.atan2(v1.x, v1.z), -1.15, 1.15), pt = clamp(-Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -0.6, 0.6); s.hd = [pt * 0.75 + (s.hd ? s.hd[0] * 0.3 : 0), yw * 0.8, s.hd ? s.hd[2] : 0]; s.ey = [pt * 0.25, yw * 0.2];
      } else if (!s.ey) { const k = Math.floor(this.t * 0.7 + this.id) * 1.7; s.ey = [Math.sin(k * 3.1) * 0.06, Math.sin(k * 5.7) * 0.16]; }
      solve(this, s); if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt / Math.max(0.001, this.fadeT)); const k = ss(this.fade); for (let i = 0; i < this.cur.length; i++) this.cur[i].copy(this.from[i]).slerp(this.tgt[i], k); this.hipC.copy(this.hipF).lerp(this.hipT, k); } else { for (let i = 0; i < this.cur.length; i++) this.cur[i].copy(this.tgt[i]); this.hipC.copy(this.hipT); }
      apply(this); if (this._ou && !this._ou.s && !this._ou.os) { this.entre(this._ou.g.position); this.root.worldToLocal(this._ou.g.position); } this.traits(dt); return this;
    },
    /* milieu des deux paumes, dans le monde : là où se tient un objet à deux mains */
    entre(out) { this.root.updateMatrixWorld(true); this.paume('L', out); return out.add(this.paume('R', v5)).multiplyScalar(0.5); },
  });
  return { liste: G, PRISE, stance, walk, both, solve };
})();
Perso.GESTES = Gestes.liste;

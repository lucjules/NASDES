'use strict';
/* =====================================================================
   9zzzi4. LES RÈGLES DES IDÉES FUN, UNE PAR VOITURE (docs/IDEES-FUN.md) ; fichier chargé à la demande (paquet « idees »)
   Chaque ligne de J est une catégorie. Ce qu'une règle peut donner, tout facultatif :
     plan(L) boîtes et zones, avant le décor · tapis(pads) · decor(parent) formes fixes · start(E, G) départ · step(E, G, dt) une fois par pas ·
     car(c, dt, humain, E) chaque voiture en course · perf(c, o, E) conduite · touch(a, b) contact · blesse(c, how, par, E) objet reçu ou poussée ·
     prend(c, i) une boîte ramassée · bouton(c) le bouton d'objet · touche(c) ce que montre ce bouton · pose(c, temps) réception d'un saut ·
     sol(s, lat, h) hauteur du sol · toit(c) plafond de la caméra · pli(s, lat, o) route enroulée · cible(c, proie) où vont les adversaires d'une arène ·
     montre(E, G, poser) objets à dessiner · hud(p, E) le panneau du haut · image(c, g) retouche de l'image d'une voiture
   Règle d'or : jamais Math.random ici, sauf dans la fumée. Le hasard vient de hash2, pour que le flashback retombe sur la même course.
   ===================================================================== */
(() => {
  const J = Idees.J, E = Idees.E, HW = () => Track.HW, cv = (s) => Math.abs(Track.curvAt(Track.wrap(s))), ligne = (s) => Math.abs(Track.sSigned(Track.wrap(s))), D = (a, b) => Track.wrapDelta(a, b);
  const moi = (c) => c === Game.player, vifs = () => Game.cars.filter((c) => Fun.alive(c) && !c.finished), h01 = (a, b) => hash2(a + 1, b + 7 + (Game.seed % 89)), dir = (c) => (Math.cos(c.th - c.pj.th) >= 0 ? 1 : -1);
  const _f = {}, _t = { x: 0, z: 0, vx: 0, vz: 0 }, dit = (c, t, v) => { if (moi(c)) Game.detail(T(t, v), 1400); }, son = (c, ...L) => { if (moi(c)) L.forEach((f, i) => Sound.beep(f, 0.08 + 0.06 * i, 0.18)); };
  const la = (s, lat) => { Track.frame(Track.wrap(s), _f); _t.x = _f.x + _f.lx * lat; _t.z = _f.z + _f.lz * lat; return _t; };
  const COUL = [0x2f8bff, 0xff4d5e, 0xffc629, 0x35c47c, 0xb45cff, 0xff8a3d, 0x38d6ff, 0xff7ad1, 0x9bd33a, 0xe6ecff, 0xa9744a, 0x12a594], coul = (i) => COUL[(i - Game.player.idx + 48) % 12], hex = (n) => '#' + n.toString(16).padStart(6, '0');          // le joueur est toujours bleu
  const ciel = (s) => [0, 1, 2, 3].every((i) => Plafonds.libre(Track.wrap(s + i)) > 60);          // rien au-dessus de la route (hauteur vraie : Plafonds.at, adoucie pour la caméra, baisse à plus d'un kilomètre d'un portique)
  /* morceaux assez droits (rayon > r), hors du départ : { s, len }, les plus longs d'abord */
  function droits(min, r, marge) {
    const out = [], ds = 4, m = marge || 70, n = Math.floor(Track.total / ds); let a = -1; for (let i = 0; i <= n; i++) { const s = i * ds, ok = i < n && cv(s) < 1 / (r || 400) && ligne(s) > m && ciel(s); if (ok && a < 0) a = s; if (!ok && a >= 0) { if (s - a >= min) out.push({ s: a, len: s - a }); a = -1; } }
    return out.sort((x, y) => y.len - x.len || x.s - y.s);
  }
  /* ---------- où vont les adversaires (sur circuit : un côté de la piste) ---------- */
  const vise = (c, lat) => { c.restartLat = lat == null ? null : clamp(lat, 1.3 - HW(), HW() - 1.3); };
  function chemin(c, L, hi) { let b = null, bd = hi || 75; if (cv(c.pj.s + 12) < 1 / 80) for (const o of L) { const d = D(o.s, c.pj.s); if (d > 5 && d < bd) { bd = d; b = o; } } vise(c, b ? b.lat : null); return b; }
  /* la voiture ne sort pas de la route (tube, bol, étage) */
  function rive(c, m) { const e = Math.abs(c.pj.lat) - (HW() - m); if (e <= 0) return; const k = Math.sign(c.pj.lat), x = c.pj.lx * k, z = c.pj.lz * k, v = c.vx * x + c.vz * z; c.x -= x * e; c.z -= z * e; if (v > 0) { c.vx -= x * v; c.vz -= z * v; } }

  /* ---------- formes : des boîtes et des cylindres réunis, une couleur chacun ---------- */
  const B = (w, h, d, x, y, z, col, ry, rx) => ({ g: new THREE.BoxGeometry(w, h, d).toNonIndexed(), x, y, z, col, ry, rx }), C = (r, r2, h, x, y, z, col, n, rx, rz) => ({ g: new THREE.CylinderGeometry(r, r2, h, n || 10).toNonIndexed(), x, y, z, col, rx, rz }), S3 = (r, x, y, z, col, sy) => ({ g: new THREE.SphereGeometry(r, 10, 7).scale(1, sy || 1, 1).toNonIndexed(), x, y, z, col });
  const TO = (R, r, x, y, z, col, arc, rx, ry) => ({ g: new THREE.TorusGeometry(R, r, 8, 24, arc || Math.PI * 2).toNonIndexed(), x, y, z, col, rx, ry });
  function unir(L) {
    const p = [], n = [], c = []; for (const q of L) { const g = q.g; if (q.rx) g.rotateX(q.rx); if (q.rz) g.rotateZ(q.rz); if (q.ry) g.rotateY(q.ry); g.translate(q.x, q.y, q.z); const P = g.attributes.position.array, N = g.attributes.normal.array, k = rgb(q.col).map(lin); for (let i = 0; i < P.length; i += 3) { p.push(P[i], P[i + 1], P[i + 2]); n.push(N[i], N[i + 1], N[i + 2]); c.push(k[0], k[1], k[2]); } g.dispose(); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return o;
  }
  const roues = (w, l, r) => [-1, 1].flatMap((a) => [-1, 1].map((b) => C(r, r, 0.22, a * w, r, b * l, 0x15181d, 10, 0, Math.PI / 2)));
  const FORMES = {
    cone: [() => [C(0.05, 0.3, 0.8, 0, 0.45, 0, 0xff6a1a), C(0.13, 0.2, 0.18, 0, 0.5, 0, 0xffffff), B(0.7, 0.07, 0.7, 0, 0.04, 0, 0x22262c)]],
    fut: [() => [C(0.42, 0.42, 1.15, 0, 0.58, 0, 0x2f7fd6, 12), C(0.44, 0.44, 0.08, 0, 0.35, 0, 0xdfe6f0, 12), C(0.44, 0.44, 0.08, 0, 0.82, 0, 0xdfe6f0, 12)]],
    caisse: [() => [B(1.1, 1, 1.1, 0, 0.5, 0, 0xb9834a), B(1.14, 0.12, 1.14, 0, 0.1, 0, 0x7a5228), B(1.14, 0.12, 1.14, 0, 0.9, 0, 0x7a5228)]],
    cabine: [() => [B(1.4, 2.4, 1.4, 0, 1.2, 0, 0x2a9d6f), B(1.6, 0.2, 1.6, 0, 2.5, 0, 0x1c6e4d), B(0.9, 1.9, 0.06, 0, 1.05, 0.71, 0xe9f3ee)]],
    auto: [() => [B(1.8, 0.6, 4, 0, 0.65, 0, 0xffffff), B(1.55, 0.6, 2, 0, 1.2, -0.2, 0x39434f), B(1.5, 0.1, 1.7, 0, 1.52, -0.2, 0xffffff), ...roues(0.85, 1.25, 0.36)]],
    caravane: [() => [B(2.3, 1.9, 5, 0, 1.5, 0, 0xf3efe2), B(2.34, 0.4, 5.04, 0, 1.3, 0, 0xd9803a), B(1.2, 0.7, 0.06, 0, 1.9, 2.5, 0x3a4a58), B(0.06, 0.7, 2.6, 1.16, 1.95, 0, 0x3a4a58), B(0.06, 0.7, 2.6, -1.16, 1.95, 0, 0x3a4a58), ...roues(1, 0, 0.36)]],
    piano: [() => [B(2.2, 0.5, 1.6, 0, 1, 0, 0x17191d), B(2, 0.1, 0.4, 0, 1.05, 0.95, 0xffffff), B(2.2, 0.08, 1.4, 0, 1.9, -0.3, 0x17191d, 0, -0.5), C(0.08, 0.06, 0.9, -0.9, 0.4, 0.6, 0x17191d), C(0.08, 0.06, 0.9, 0.9, 0.4, 0.6, 0x17191d), C(0.08, 0.06, 0.9, 0, 0.4, -0.6, 0x17191d)]],
    canard: [() => [S3(1.1, 0, 0.9, 0, 0xffd21f, 0.8), S3(0.62, 0, 2, 0.6, 0xffd21f), B(0.5, 0.16, 0.5, 0, 1.95, 1.3, 0xff7a1a), S3(0.1, 0.3, 2.2, 1.08, 0x111111), S3(0.1, -0.3, 2.2, 1.08, 0x111111)]],
    nain: [() => [C(0.3, 0.38, 0.7, 0, 0.4, 0, 0x2f6fd6), S3(0.3, 0, 0.95, 0, 0xf2c19a), C(0.01, 0.33, 0.75, 0, 1.45, 0, 0xd6283a), S3(0.26, 0, 0.78, 0.14, 0xffffff), S3(0.08, 0, 0.98, 0.3, 0xe79a72)]],
    roue: [() => [C(0.4, 0.4, 0.3, 0, 0.4, 0, 0x16191e, 14, 0, Math.PI / 2), C(0.2, 0.2, 0.32, 0, 0.4, 0, 0xffc629, 10, 0, Math.PI / 2)]], capot: [() => [B(1.3, 0.1, 1.1, 0, 0.35, 0, 0xffffff, 0, 0.25)]], volant: [() => [TO(0.42, 0.07, 0, 0.55, 0, 0x8a5a2c, 0, -0.9), B(0.75, 0.06, 0.1, 0, 0.55, 0, 0xcfd6df, 0, -0.9)]],
    couronne: [() => [C(0.55, 0.45, 0.35, 0, 0.18, 0, 0xffc400, 12), ...[0, 1, 2, 3, 4, 5].map((i) => C(0.01, 0.16, 0.45, 0.48 * Math.cos(i * Math.PI / 3), 0.55, 0.48 * Math.sin(i * Math.PI / 3), i % 2 ? 0xffd94a : 0xffc400, 5)), ...[0, 2, 4].map((i) => S3(0.09, 0.5 * Math.cos(i * Math.PI / 3), 0.18, 0.5 * Math.sin(i * Math.PI / 3), 0xff3b5c))], 1],
    voile: [() => [C(0.05, 0.05, 2.6, 0, 1.3, 0, 0x6b4a2a), { g: new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0.35, 0, 0, 2.55, 0, 0, 0.35, -1.9, 0, 0.35, 0, 0, 0.35, -1.9, 0, 2.55, 0], 3)).setAttribute('normal', new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0], 3)), x: 0, y: 0, z: 0, col: 0xffffff }]],
    bouee: [() => [TO(1, 0.2, 0, 0, 0, 0xffffff, 0, Math.PI / 2)]], anneau: [() => [TO(1, 0.12, 0, 0, 0, 0xffffff, 0, Math.PI / 2)], 1], maillon: [() => [B(0.35, 0.16, 1, 0, 0.5, 0, 0xffc14a)], 1, 0.75],
    arc: [() => [TO(2.3, 0.2, 0, 0, 0, 0x4df0ff, Math.PI), TO(2.3, 0.34, 0, 0, 0, 0x1676ff, Math.PI)], 1, 0.8], roi: [() => [{ g: new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0).toNonIndexed(), x: 0, y: 0, z: 0, col: 0xffffff }], 1, 0.34], flaque: [() => [C(1, 1, 0.05, 0, 0, 0, 0x4a2d14, 18), C(0.6, 0.6, 0.06, 0.2, 0.01, 0.1, 0x6e4522, 14)]],
    trou: [() => [C(1, 1, 0.05, 0, 0, 0, 0x05070a, 24), TO(1.05, 0.1, 0, 0.05, 0, 0xffffff, 0, Math.PI / 2)], 1], trappe: [() => [B(2.6, 0.05, 4.4, 0, 0, 0, 0x140c06), B(3, 0.12, 0.3, 0, 0.03, -2.2, 0xffb020), B(0.25, 0.12, 4.4, 1.4, 0.03, 0, 0xffb020), B(0.25, 0.12, 4.4, -1.4, 0.03, 0, 0xffb020), C(0.01, 0.5, 0.9, 0, 3.2, 0, 0xffb020, 4, Math.PI)], 1],
    vent: [() => [TO(1.6, 0.07, 0, 1.4, 0, 0xffffff), TO(1.1, 0.06, 0, 1.4, -1, 0xffffff), TO(0.7, 0.05, 0, 1.4, -1.9, 0xffffff)], 1, 0.6]
  };
  let grp = null; const pools = new Map(), portes = new Map(), _o = new THREE.Object3D(), _c = new THREE.Color(), CAP = 170;
  const forme = (k) => { const F = FORMES[k]; if (!F.g) { F.g = unir(F[0]()); F.m = F[1] ? new THREE.MeshBasicMaterial({ vertexColors: true, transparent: F[2] < 1, opacity: F[2] || 1, side: F[2] < 1 ? THREE.DoubleSide : THREE.FrontSide, depthWrite: !(F[2] < 1) }) : new THREE.MeshLambertMaterial({ vertexColors: true }); } return F; };
  /* un objet au mètre s, à lat du milieu, h au-dessus : taille, couleur, rotation en plus */
  const _q = new THREE.Object3D(); _q.rotation.order = 'YXZ';
  function ecrit(k, o) {
    let p = pools.get(k); if (!p) { const F = forme(k), im = new THREE.InstancedMesh(F.g, F.m, CAP); im.frustumCulled = false; im.count = 0; im.castShadow = !F[1]; im.userData.plain = !!F[1]; for (let i = 0; i < CAP; i++) im.setColorAt(i, _c.setHex(0xffffff)); grp.add(im); pools.set(k, p = { im, n: 0 }); } if (p.n >= CAP) return;
    const r = (o && o.sc) || 1; _q.scale.set(r * ((o && o.sx) || 1), r * ((o && o.sy) || 1), r * ((o && o.sz) || 1)); if (o && o.ry) _q.rotation.y += o.ry; _q.rotation.x = (o && o.rx) || 0; _q.updateMatrix(); p.im.setMatrixAt(p.n, _q.matrix); p.im.setColorAt(p.n, _c.setHex(o && o.col != null ? o.col : 0xffffff)); p.n++;
  }
  const poser = (k, s, lat, h, o) => { Fun.at(Track.wrap(s), lat, h || 0, _q); ecrit(k, o); }, libre = (k, x, y, z, ry, o) => { _q.position.set(x, y, z); _q.rotation.set(0, ry, 0); ecrit(k, o); };
  /* un objet que la voiture porte (couronne, voile, caisses) : il suit tous ses mouvements */
  function porte(c, k, n, x, y, z, o) {
    const id = c.idx + k + n; let m = portes.get(id); if (!m) { const F = forme(k); m = new THREE.Mesh(F.g, F.m); if (o && o.col != null) { m.material = F.m.clone(); m.userData.mien = 1; } c.pivot.add(m); portes.set(id, m); } m.visible = !(o && o.off); if (!m.visible) return; m.position.set(x, y, z); m.rotation.set(0, (o && o.ry) || 0, 0); const r = (o && o.sc) || 1; m.scale.set(r * ((o && o.sx) || 1), r, r * ((o && o.sz) || 1)); if (o && o.col != null) m.material.color.setHex(o.col);
  }
  const haut = (c) => (c.head ? c.head[1] : 1.1);
  function efface() { if (grp) { Game.scene.remove(grp); for (const p of pools.values()) p.im.dispose(); } grp = null; pools.clear(); for (const m of portes.values()) { if (m.parent) m.parent.remove(m); if (m.userData.mien) m.material.dispose(); } portes.clear(); }

  /* ---------- la piste en cases (peinture, boue, herbe) ---------- */
  const Q = { n: 0, m: 0, ds: 1, dl: 1, v: null, t: null, j: [], a: null, mesh: null, teinte: null };          // v : 0 libre, rang + 1 sinon ; j : journal, pour le flashback (case, avant, heure d'avant)
  function grille(parent, ds, dl, teinte) {
    const W = HW() - 0.25; Q.n = Math.round(Track.total / ds); Q.ds = Track.total / Q.n; Q.m = Math.max(3, Math.round(2 * W / dl)); Q.dl = 2 * W / Q.m; Q.v = new Uint8Array(Q.n * Q.m); Q.t = new Float32Array(Q.n * Q.m); Q.j = []; Q.teinte = teinte; const K = FunSol(), N = Q.n * Q.m, p = new Float32Array(N * 12), ix = new Uint32Array(N * 6);
    for (let i = 0; i < Q.n; i++) for (let k = 0; k < Q.m; k++) { const c = i * Q.m + k, s0 = i * Q.ds, l0 = -W + k * Q.dl; [[s0, l0], [s0, l0 + Q.dl], [s0 + Q.ds, l0 + Q.dl], [s0 + Q.ds, l0]].forEach((a, v) => { const x = K.pt(a[0], a[1], 0.045); p.set(x, c * 12 + v * 3); }); const b = c * 4; ix.set([b, b + 1, b + 2, b, b + 2, b + 3], c * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); Q.a = new THREE.BufferAttribute(new Uint8Array(N * 16), 4, true); g.setAttribute('color', Q.a); g.setIndex(new THREE.BufferAttribute(ix, 1));
    Q.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide })); Q.mesh.userData.plain = true; Q.mesh.renderOrder = 1; Q.mesh.frustumCulled = false; parent.add(Q.mesh);
  }
  function teint(c) { const q = Q.teinte(Q.v[c], c), A = Q.a.array; for (let v = 0; v < 4; v++) { const o = c * 16 + v * 4; A[o] = q[0]; A[o + 1] = q[1]; A[o + 2] = q[2]; A[o + 3] = q[3]; } Q.a.needsUpdate = true; }
  const RGBA = (h, a) => [(lin(((h >> 16) & 255) / 255) * 255) | 0, (lin(((h >> 8) & 255) / 255) * 255) | 0, (lin((h & 255) / 255) * 255) | 0, a];
  const vide = () => { Q.v.fill(0); Q.t.fill(0); Q.j = []; for (let c = 0; c < Q.v.length; c++) teint(c); }, caseDe = (s, lat) => { const k = Math.floor((lat + HW() - 0.25) / Q.dl); return k < 0 || k >= Q.m ? -1 : Math.floor(Track.wrap(s) / Q.ds) % Q.n * Q.m + k; };
  const aire = () => Q.ds * Q.dl;
  function prendCase(c, w) { const was = Q.v[c]; if (was === w) return false; Q.j.push(c, was, Q.t[c]); E.n = Q.j.length; if (was) Game.cars[was - 1].fpt -= aire(); if (w) Game.cars[w - 1].fpt += aire(); Q.v[c] = w; Q.t[c] = E.t; teint(c); return true; }
  function peint(c, r, s, lat) { const s0 = s == null ? c.pj.s : s, l0 = lat == null ? c.pj.lat : lat; let n = 0; for (let a = -r; a <= r + 0.01; a += Q.ds * 0.9) for (let b = -r; b <= r + 0.01; b += Q.dl * 0.9) { const i = caseDe(s0 + a, l0 + b); if (i >= 0 && prendCase(i, c.idx + 1)) n++; } return n; }
  const chez = (c) => { const i = caseDe(c.pj.s, c.pj.lat); return i < 0 ? 0 : Q.v[i]; };
  /* un adversaire cherche la file la moins à lui, un peu plus loin */
  function file(c) { let b = c.pj.lat, bn = 1e9; for (let k = 1; k < 6; k++) { const lat = -HW() + 2 * HW() * k / 6; let n = Math.abs(lat - c.pj.lat) * 0.25; for (const d of [14, 20, 26, 32]) { const i = caseDe(c.pj.s + d, lat); if (i >= 0 && Q.v[i] === c.idx + 1) n += 1; } if (n < bn) { bn = n; b = lat; } } return b; }

  /* ---------- formes peintes au sol ---------- */
  const MAT = (o) => new THREE.MeshBasicMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide }, o)), LAM = (em) => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: em || 0 });
  function bande(K, g, s, len, lat, w, h, col, col2, pas) { const P = pas || 3; for (let u = 0, i = 0; u < len - 0.01; u += P, i++) { const a = s + u, b = s + Math.min(len, u + P); K.quad(g, K.pt(a, lat - w / 2, h), K.pt(a, lat + w / 2, h), K.pt(b, lat + w / 2, h), K.pt(b, lat - w / 2, h), i % 2 && col2 ? col2 : col); } }
  /* liseré de couleur au bord intérieur des vrais virages */
  function lisere(parent, c1, c2, r) { const K = FunSol(), g = K.geo(), A = K.C(c1), B2 = K.C(c2); for (let s = 0, i = 0; s < Track.total; s += 3, i++) { const k = Track.curvAt(s); if (Math.abs(k) < 1 / r) continue; for (const e of [Math.sign(k) * (HW() - 0.5)]) bande(K, g, s, 3, e, 0.8, 0.05, i % 2 ? A : B2); } K.mesh(parent, g, MAT()); }

  /* =====================================================================  LES 24 RÈGLES  ===================================================================== */

  /* ---------- Formule régionale : la série de virages propres ---------- fi1 temps dans le virage · fi2 faute · fi3 série */
  J.freg = {
    decor: (p) => lisere(p, 0x5c9dff, 0xffffff, 150),
    car(c, dt) {
      const k = cv(c.pj.s); if (c.fsT > 0 || c.surface >= 2 || (c.touchT > 0.3 && c.impact > 3)) { if (c.fi3 && !c.fi2) { c.fi3 = 0; dit(c, 'Série perdue'); } c.fi2 = 1; }
      if (k > 1 / 150) { c.fi1 += dt; return; } if (k > 1 / 260) return;
      if (c.fi1 > 0.45) { const ok = !c.fi2 && (!c.ai || moi(c) || h01(c.idx * 7, Math.floor(c.pj.s / 9) + 40 * c.lapNo) < 0.35 + 0.45 * c.ai.skill); if (ok) { c.fi3 = Math.min(6, c.fi3 + 1); Fun.boost(c, 0.45 + 0.38 * c.fi3); Fun.fill(c, 0.05); son(c, 440 + 90 * c.fi3, 660 + 130 * c.fi3); dit(c, 'Virage propre × {n}', { n: c.fi3 }); } else if (!c.fi2) c.fi3 = 0; }
      c.fi1 = 0; c.fi2 = 0;
    },
    hud: (p) => ({ n: 'SÉRIE', v: '×' + p.fi3, s: p.fi3 > 5 ? T('Turbo maximum') : T('Prochain turbo : {n} s', { n: (0.45 + 0.38 * Math.min(6, p.fi3 + 1)).toFixed(1).replace('.', ',') }), g: p.fi3 / 6, col: '#5c9dff' })
  };

  /* ---------- Formule Espoirs : les ponts suspendus ---------- */
  let ponts = []; const MONTE = 30, CH = 5.2;          // longueur de la montée, hauteur d'un étage
  const hPont = (q, u) => { if (u < 0 || u > q.len) return -1; const k = q.n * CH, m = MONTE * q.n; return u < m ? k * smooth01(u / m) : k + (u > q.len - 9 ? 1.3 * Math.pow((u - q.len + 9) / 9, 1.6) : 0); };
  J.fesp = {
    plan(L) {
      ponts = []; let sg = 1; for (const z of [500, 280, 170].flatMap((r) => droits(105, r))) { if (ponts.length > 4 || ponts.some((q) => { const u = D(z.s, q.s); return u > -z.len - 60 && u < q.len + 60; })) continue; const w = HW() * 0.92, n = z.len > 260 && ponts.length < 2 ? 2 : 1, len = Math.min(z.len - 45, n > 1 ? 210 : 130); if (len < 62) continue; ponts.push({ s: z.s + 6, len, lat: sg * (HW() - w / 2 - 0.2), w, n }); sg = -sg; }
      for (const q of ponts) for (const k of [-0.28, 0.28]) { L.boxes.push({ s: Track.wrap(q.s + MONTE * q.n + (q.len - MONTE * q.n) * 0.35), lat: q.lat + k * q.w, c: k > 0 ? 1 : 3, h: q.n * CH }); }
    },
    tapis(P) { for (const q of ponts) for (const u of [0.15, 0.62]) P.push({ s: Track.wrap(q.s + MONTE * q.n + (q.len - MONTE * q.n) * u), lat: q.lat, h: q.n * CH }); },
    decor(p) {
      const K = FunSol(), g = K.geo(), A = K.C(0x2f6fd6), B2 = K.C(0x24579f), W = K.C(0xe9f1ff), Y = K.C(0xffd23f), S = K.C(0x1b2c49);
      for (const q of ponts) { const a = q.lat - q.w / 2, b = q.lat + q.w / 2; for (let u = 0, i = 0; u < q.len; u += 3, i++) { const v = Math.min(q.len, u + 3), y0 = hPont(q, u) + 0.05, y1 = hPont(q, v) + 0.05, s0 = q.s + u, s1 = q.s + v, c = u < MONTE * q.n ? (i % 2 ? Y : S) : i % 2 ? A : B2;
        K.quad(g, K.pt(s0, a, y0), K.pt(s0, b, y0), K.pt(s1, b, y1), K.pt(s1, a, y1), c); K.quad(g, K.pt(s0, a, y0 - 0.5), K.pt(s1, a, y1 - 0.5), K.pt(s1, b, y1 - 0.5), K.pt(s0, b, y0 - 0.5), S);
        for (const e of [a, b]) K.quad(g, K.pt(s0, e, Math.max(0, y0 - 0.55)), K.pt(s0, e, y0 + 0.28), K.pt(s1, e, y1 + 0.28), K.pt(s1, e, Math.max(0, y1 - 0.55)), W);
        if (i % 6 === 5 && y0 > 2) for (const e of [a + 0.15, b - 0.15]) { K.quad(g, K.pt(s0, e - 0.2, 0), K.pt(s0, e + 0.2, 0), K.pt(s0, e + 0.2, y0 - 0.5), K.pt(s0, e - 0.2, y0 - 0.5), W); K.quad(g, K.pt(s0 - 0.2, e, 0), K.pt(s0 + 0.2, e, 0), K.pt(s0 + 0.2, e, y0 - 0.5), K.pt(s0 - 0.2, e, y0 - 0.5), W); } } }
      const m = K.mesh(p, g, LAM(0x1a2436)); if (m) m.castShadow = true;
    },
    sol(s, lat, h) { let y = 0; for (const q of ponts) { if (Math.abs(lat - q.lat) > q.w / 2 + 0.25) continue; const k = hPont(q, D(s, q.s)); if (k > y && h > k - 0.9) y = k; } return y; },
    toit(c) { for (const q of ponts) { const u = D(c.pj.s, q.s); if (u > 2 && u < q.len + 12 && Math.abs(c.pj.lat - q.lat) < q.w / 2 + 0.8) { const k = hPont(q, Math.min(u, q.len)); if (k > c.fh + 1.5) return Math.max(1.8, k - 1.4); } } return 99; },
    car(c, dt, human) {
      for (const q of ponts) { const u = D(c.pj.s, q.s); if (u < 0 || u > q.len) continue; const k = hPont(q, u), e = c.pj.lat - q.lat; if (Math.abs(e) < q.w / 2 + 0.3 && k > 0.9 && k < 2.6 && c.fh < k - 0.9) { const x = (Math.sign(e || 1) * 6) * dt; c.x += c.pj.lx * x; c.z += c.pj.lz * x; } }          // sous la montée, trop basse : on glisse à côté
      if (!human) { const q = ponts.find((z) => { const u = D(c.pj.s, z.s); return u > -80 && u < z.len && h01(c.idx, Math.floor(z.s) + c.lapNo) < 0.65; }); vise(c, q && (D(c.pj.s, q.s) < 6 || c.ffl > 0.5) ? q.lat + (h01(c.idx, 3) - 0.5) * q.w * 0.5 : null); }
      if (moi(c)) { const e = c.ffl > CH * 1.5 ? 2 : c.ffl > CH * 0.6 ? 1 : 0; if (e > c.fi1) { son(c, 660, 880); if (e > c.fi2) c.fi2 = e; } c.fi1 = e; }
    },
    pose(c, t) { if (t > 0.55) { Fun.boost(c, Math.min(1.8, 0.4 + 0.7 * t)); Fun.fill(c, 0.06); dit(c, 'Grand saut : turbo !'); } },
    hud: (p) => ({ n: 'ÉTAGE', v: '' + p.fi1, s: T(p.fi1 ? 'Turbos et boîtes sont ici' : 'Prends une rampe jaune'), col: '#2f9bff' })
  };

  /* ---------- Grand Prix : le tube ---------- */
  let tubes = []; const calme = () => !!(Game.profile && Game.profile.opt.motion);
  const force = (L, s, r) => { for (const z of L) { const u = D(s, z.s); if (u > 0 && u < z.len) return smooth01(Math.min(u, z.len - u) / r); } return 0; };
  J.gp = {
    plan(L) { tubes = droits(150, 900, 60).slice(0, 4).map((z) => ({ s: z.s + 4, len: Math.min(420, z.len - 8) })); for (const z of tubes) for (const k of [-0.93, -0.8, 0.8, 0.93]) L.boxes.push({ s: Track.wrap(z.s + z.len * 0.5), lat: k * HW(), c: k < 0 ? 1 : 2 }); },
    tapis(P) { for (let i = P.length - 1; i >= 0; i--) if (force(tubes, P[i].s, 45) > 0) P.splice(i, 1); for (const z of tubes) for (let u = 50, i = 0; u < z.len - 45; u += 32, i++) for (const k of i % 2 ? [0.9, -0.9] : [0.62, -0.62]) P.push({ s: Track.wrap(z.s + u), lat: k * (HW() - 0.6) }); },
    pli(s, lat, o) { const k = force(tubes, s, 50); if (k < 0.004) return false; const F = (calme() ? 75 : 152) * Math.PI / 180 * k, H = HW(), L = H * (1 + 1.3 * k * k), a = F * clamp(lat / H, -1.06, 1.06), R = L / F; o.x = R * Math.sin(a); o.y = R * (1 - Math.cos(a)); o.r = a; return true; },
    decor(p) {
      const K = FunSol(), g = K.geo(), col = [0x1f2a44, 0x263555].map(K.C), R = K.C(0xff4d5e), W = K.C(0xffffff), N = 22; for (const z of tubes) for (let u = 0, i = 0; u < z.len; u += 4, i++) for (let j = 0; j < N; j++) { const a = (j / N * 2 - 1) * HW(), b = ((j + 1) / N * 2 - 1) * HW(), s0 = z.s + u, s1 = z.s + Math.min(z.len, u + 4); K.quad(g, K.pt(s0, a, 0.03), K.pt(s0, b, 0.03), K.pt(s1, b, 0.03), K.pt(s1, a, 0.03), i % 8 === 0 ? R : (j === 5 || j === 16) && i % 2 ? W : col[(i >> 1) % 2]); }
      K.mesh(p, g, LAM(0x1c2233));
    },
    car(c, dt, human) { const k = force(tubes, c.pj.s, 50); if (k > 0) rive(c, 0.9); const haut2 = k > 0.5 && Math.abs(c.pj.lat) > HW() * 0.6; if (haut2) { c.fi1 += dt; Fun.fill(c, dt / 14); } if (!human) vise(c, k > 0 || force(tubes, c.pj.s + 30, 50) > 0 ? (h01(c.idx, c.lapNo) < 0.5 ? -1 : 1) * HW() * (0.62 + 0.28 * h01(c.idx + 4, c.lapNo)) : null); },
    hud: (p) => ({ n: 'LA TÊTE EN BAS', v: Math.floor(p.fi1) + ' s', s: T('Au plafond, ton pouvoir se remplit plus vite'), g: p.fpw, col: '#ff4d5e' })
  };

  /* ---------- Formule électrique : les arcs ---------- fi1 batterie · fi2 repos entre deux arcs */
  let arcs = [];
  J.fe = {
    plan() { arcs = []; const n = clamp(Math.round(Track.total / 260), 4, 12); for (let i = 0; i < n; i++) { const s = Track.total * (i + 0.7) / n; for (let d = 0; d < 90; d += 6) if (cv(s + d) < 1 / 150 && ciel(s + d)) { arcs.push({ s: Track.wrap(s + d), lat: (i % 2 ? 1 : -1) * (HW() - 2.9) }); break; } } },
    decor(p) { const K = FunSol(), g = K.geo(), A = K.C(0x1676ff), B2 = K.C(0x4df0ff); for (const a of arcs) for (let i = 0; i < 5; i++) bande(K, g, a.s - 22 + i * 4.4, 2.2, a.lat, 3.6, 0.05, i % 2 ? A : B2); K.mesh(p, g, MAT()); },
    start() { for (const c of Game.cars) c.fi1 = 0.8; },
    car(c, dt, human) {
      c.fi1 = Math.max(0, c.fi1 - dt / 27 * (0.35 + 0.65 * (c.thr || 0)) * (c.fbT > 0 ? 1.5 : 1)); if (c.fi2 > 0) c.fi2 -= dt; else for (const a of arcs) if (Math.abs(D(c.pj.s, a.s)) < 2.2 && Math.abs(c.pj.lat - a.lat) < 2.2) { c.fi1 = Math.min(1, c.fi1 + 0.36); c.fi2 = 1.2; Fun.boost(c, 0.45); Fun.fill(c, 0.05); son(c, 700, 1050, 1400); dit(c, 'Batterie : {n} %', { n: Math.round(c.fi1 * 100) }); break; }
      if (!human) { if (c.fi1 < 0.72) chemin(c, arcs, 95); else vise(c, null); }
    },
    perf(c, o) { const b = c.fi1; o.vMax *= b < 0.02 ? 0.68 : 0.88 + 0.2 * b; o.accel *= b < 0.02 ? 0.5 : 0.8 + 0.35 * b; }, pouvoir(c) { c.fi1 = Math.min(1, c.fi1 + 0.25); },
    montre: (E2, G) => { for (const a of arcs) poser('arc', a.s, a.lat, 0, { sc: 1 + 0.03 * Math.sin(G.time * 9 + a.s) }); },
    hud: (p) => ({ n: 'BATTERIE', v: Math.round(p.fi1 * 100) + ' %', s: T(p.fi1 < 0.25 ? 'Vite, un arc bleu !' : 'Plus elle est pleine, plus tu vas vite'), g: p.fi1, col: p.fi1 < 0.25 ? '#ff5040' : '#4df0ff', hot: p.fi1 < 0.25 })
  };

  /* ---------- Monoplaces américaines : le bol ---------- fi1 hauteur · fi2 sommet atteint */
  const bol = (s) => 0.22 + 0.78 * smooth01((ligne(s) - 50) / 110);
  function courbe(s, lat, o) {
    const k = bol(s), H = HW(), v = clamp((H - lat) / (2 * H), 0, 1.04); Track.frame(Track.wrap(s), _f); const F = Math.max(0.3, ((calme() ? 45 : 80) * Math.PI / 180 - (_f.bank || 0) * 0.9)) * k, W = 2 * H * (1 + 0.55 * k * k), N = 8; let x = Math.min(lat, H) + 0, y = 0; if (lat >= H) { o.x = lat; o.y = 0; o.r = 0; return; }
    x = H; for (let i = 0; i < N; i++) { const a = F * Math.pow(v * (i + 0.5) / N, 1.5); x -= Math.cos(a) * W * v / N; y += Math.sin(a) * W * v / N; } o.x = x; o.y = y; o.r = -F * Math.pow(v, 1.5);
  }
  J.indy = {
    pli(s, lat, o) { courbe(s, lat, o); return true; },
    decor(p) { const K = FunSol(), g = K.geo(), N = 14, A = [0x4a5364, 0x434b5b].map(K.C), R = K.C(0x7ad7ff), Y = K.C(0xffc629); for (let s = 0, i = 0; s < Track.total; s += 5, i++) for (let j = 0; j < N; j++) { const a = HW() - 2 * HW() * j / N, b = HW() - 2 * HW() * (j + 1) / N, e = Math.min(Track.total, s + 5); K.quad(g, K.pt(s, a, 0.04), K.pt(s, b, 0.04), K.pt(e, b, 0.04), K.pt(e, a, 0.04), j === N - 1 ? (i % 2 ? Y : R) : j === 6 && i % 2 ? R : A[(j + (i >> 2)) % 2]); } K.mesh(p, g, LAM(0x141a24)); },
    car(c, dt, human) {
      courbe(c.pj.s, c.pj.lat, _p); const y = _p.y, v = Math.hypot(c.vx, c.vz), dy = clamp(y - c.fi1, -1.5, 1.5); if (c.fi1 || y > 0.5) { const e = v * v - 2 * 10 * dy * (dy > 0 ? 0.7 : 2.2), k = v > 6 ? clamp(Math.sqrt(Math.max(1, e)) / v, 0.97, 1.03) : 1; c.vx *= k; c.vz *= k; } c.fi1 = y;
      if (y > c.fi2) c.fi2 = y; else if (c.fi2 - y > 3.5) { Fun.boost(c, Math.min(2.2, c.fbT + 0.14 * (c.fi2 - y))); Fun.fill(c, 0.012 * (c.fi2 - y)); if (moi(c) && c.fi2 - y > 3.5 && !(c.fi3 > 0)) { son(c, 300, 500); c.fi3 = 1; } c.fi2 = y; } if (c.fi3 > 0) c.fi3 -= dt;
      rive(c, 0.9); if (!human) vise(c, HW() * 0.78 * Math.sin(E.t * (0.62 + 0.16 * h01(c.idx, 2)) + c.idx * 1.9));
    },
    hud: (p) => ({ n: 'HAUTEUR', v: Math.round(p.fi1) + ' m', s: T(p.fi1 > 8 ? 'Plonge !' : 'Monte à l\'extérieur, puis plonge'), g: p.fi1 / 15, col: '#7ad7ff', hot: p.fi1 > 8 })
  }; const _p = { x: 0, y: 0, r: 0 };

  /* ---------- Tourisme : auto-tamponneuses ---------- fi1 repos après un vol */
  const vers = (a, b) => { const x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z) || 1; return (a.vx * x + a.vz * z) / d; };          // vitesse de a vers b
  const vole = (de, a, n) => { const k = Math.min(n, Math.floor(de.fpt)); if (k <= 0) return; de.fpt -= k; a.fpt += k; dit(a, '+{n} : pris à {x}', { n: k, x: de.tag || de.name }); if (moi(de)) Game.detail(T('{x} te prend {n} point(s)', { n: k, x: a.tag || a.name }), 1400); son(a, 880, 1180); if (moi(de)) Sound.beep(200, 0.2, 0.22); };
  J.tour = {
    start() { for (const c of Game.cars) c.fpt = 10; },
    car(c, dt) { if (c.fi1 > 0) c.fi1 -= dt; },
    touch(a, b) { const u = vers(a, b), v = vers(b, a), [x, y, k] = u > v ? [a, b, u] : [b, a, v]; if (k < 5 || y.fi1 > 0 || x.fi1 > 0.7) return; y.fi1 = 1.3; x.fi1 = Math.max(x.fi1, 0.3); vole(y, x, x.fbT > 0 ? 2 : 1); const d = Math.hypot(y.x - x.x, y.z - x.z) || 1; Fun.pousse(y, (y.x - x.x) / d, (y.z - x.z) / d, 9, null); },
    blesse(c, how, by) { if (by && by !== c) vole(c, by, how === 'pousse' ? 2 : 1); }, cible: (c, p) => Arene.cible(c, p),
    image: (c) => porte(c, 'bouee', 0, 0, 0.42, 0, { col: coul(c.idx), sx: c.fB ? c.fB[1] / c.fbs * 1.12 : 1, sz: c.fB ? c.fB[0] / c.fbs * 1.06 : 2 }),
    hud: (p) => ({ n: 'TES POINTS', v: '' + Math.floor(p.fpt), s: T('Fonce : le plus rapide vole. En turbo, c\'est double.'), col: '#35c47c' })
  };

  /* ---------- GT : longues glissades ---------- fi1 durée · fi2 enchaînement · fi3 temps pour enchaîner · fi4 sens */
  J.gt = {
    decor: (p) => lisere(p, 0xffc629, 0x15181d, 120),
    car(c, dt) {
      const d = c.fdir || c.fvs, hit = c.fsT > 0 || (c.touchT > 0.3 && c.impact > 5) || c.surface >= 2; if (c.fi3 > 0) c.fi3 -= dt; if (d && c.fi4 && d !== c.fi4) { fin(c, hit); }
      if (d) { if (!c.fi4) { if (c.fi3 > 0 && d !== c.fi5) { c.fi2 = Math.min(5, c.fi2 + 1); dit(c, 'Enchaîné × {n}', { n: c.fi2 + 1 }); } else if (c.fi3 <= 0) c.fi2 = 0; } c.fi4 = d; c.fi1 += dt; } else if (c.fi4) fin(c, hit);
      if (hit) { c.fi2 = 0; c.fi3 = 0; }
    },
    hud: (p) => ({ n: 'GLISSADE', v: p.fi1.toFixed(1).replace('.', ',') + ' s', s: p.fi2 ? T('Enchaîné × {n}', { n: p.fi2 + 1 }) : T('Tiens-la longtemps, puis lâche le frein'), g: Math.min(1, p.fi1 / 4), col: '#ffc629', hot: p.fi1 > 2 })
  };
  function fin(c, hit) { const t = c.fi1; c.fi5 = c.fi4; c.fi1 = 0; c.fi4 = 0; if (hit || t < 0.5) return; c.fi3 = 1.1; const b = Math.min(5, t * (moi(c) ? 0.95 : 0.6) * (1 + 0.3 * c.fi2)); Fun.boost(c, b); Fun.fill(c, 0.05 * t); if (t > 1.2) { son(c, 500, 760, 1000); dit(c, 'Turbo de {n} s', { n: b.toFixed(1).replace('.', ',') }); } }

  /* ---------- Endurance : vingt-quatre heures ---------- feu état de la voiture */
  const HEURES = [['Départ', 'Tout le monde part groupé'], ['Heure de pointe', 'Tout le monde accélère'], ['La nuit', 'Les tapis donnent des turbos deux fois plus longs'], ['Minuit', 'La Lune est pleine : presque plus de poids'], ['Les fantômes', 'Trois heures du matin : on passe à travers les autres'], ['Pluie de boîtes', 'Les boîtes reviennent tout de suite'], ['Heure folle', 'Une vitesse absurde'], ['Dernier relais', 'Ceux de derrière reçoivent des turbos']]; let atelier = [];
  J.proto = {
    plan() { atelier = droits(75, 350).slice(0, clamp(Math.round(Track.total / 1200), 1, 4)).map((z, i) => ({ s: z.s + 8, len: Math.min(60, z.len - 16), lat: (i % 2 ? -1 : 1) * (HW() - 1.6) })); },
    decor(p) { const K = FunSol(), g = K.geo(), A = K.C(0x2fbf5a), B2 = K.C(0xd9ffe3); for (const z of atelier) bande(K, g, z.s, z.len, z.lat, 2.5, 0.05, A, B2, 2.5); K.mesh(p, g, MAT()); },
    start(E2, G) { Amb.setPath(G, ['day', 'dusk', 'night', 'night', 'dawn', 'day', 'day'], 1); E.k = 0; },
    step(E2, G, dt) { E.a = Math.max(E.a, Amb.progress(G)); const k = Math.min(7, Math.floor(E.a * 8)); if (k !== E.k) { E.k = k; G.toast(HEURE(E.a) + ' · ' + T(HEURES[k][0]) + '. ' + T(HEURES[k][1]), 4200); Sound.beep(880, 0.3, 0.2); } if (k === 5) for (let i = 0; i < Fun.S.cd.length; i++) if (Fun.S.cd[i] > 1) Fun.S.cd[i] = 1; },
    lune: () => E.k === 3, loin: () => E.k === 4,
    car(c, dt, human) {
      c.feu = Math.max(0.3, c.feu - dt / 75 * (Math.hypot(c.vx, c.vz) > 8 ? 1 : 0) - (c.touchT > 0.3 && c.impact > 4 ? dt * 0.3 : 0)); let la2 = 0; for (const z of atelier) { const u = D(c.pj.s, z.s); if (u > 0 && u < z.len && Math.abs(c.pj.lat - z.lat) < 1.6) la2 = 1; }
      if (la2) { if (c.feu < 0.97 && c.feu + dt * 0.5 >= 0.97) { dit(c, 'Voiture réparée'); son(c, 620, 930); } c.feu = Math.min(1, c.feu + dt * 0.5); } c.fi1 = la2; if (E.k === 2 && c.fbT > 0.7 && c.fbT < 0.81) c.fbT = 1.6;
      if (E.k === 3 && Fun.alt(c) <= 0 && Math.floor((E.t + c.idx) / 5) !== Math.floor((E.t + c.idx - dt) / 5)) Fun.hop(c, 5); if (E.k === 7) { c.fi2 += dt; if (c.fi2 > 7) { c.fi2 = 0; if ((c.rank || 1) > Game.cars.length / 2) { Fun.boost(c, 1.6); dit(c, 'Coup de pouce'); } } }
      if (!human) { if (c.feu < 0.62) chemin(c, atelier.flatMap((z) => [z, { s: Track.wrap(z.s + z.len / 2), lat: z.lat }, { s: Track.wrap(z.s + z.len), lat: z.lat }]), 90); else vise(c, null); }
    },
    perf(c, o) { const k = 0.8 + 0.2 * Math.min(1, c.feu * 1.35); o.vMax *= k * (E.k === 1 ? 1.12 : E.k === 6 ? 1.26 : 1); o.accel *= k * (E.k === 6 ? 1.6 : 1); o.grip *= E.k === 6 ? 1.3 : 1; },
    hud: (p) => ({ n: T(HEURES[Math.max(0, E.k)][0]).toUpperCase(), v: HEURE(E.a), s: T(p.feu < 0.55 ? 'Voiture usée : passe sur la bande verte' : 'État de la voiture'), g: p.feu, col: p.feu < 0.55 ? '#ff5040' : '#7cfc6a', hot: p.feu < 0.55, raw: 1 })
  }; const HEURE = (a) => { const h = 15 + 24 * Math.min(1, a), m = Math.floor((h % 1) * 6) * 10; return String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };

  /* ---------- Hypercars : les rails aimantés ---------- fi1 pôle (1 rouge, -1 bleu) · fi2 aspirée encore · fi3 repos · fi4 le rail dessous (pôle) */
  let rails = []; const ROUGE = 0xff3b4d, BLEU = 0x2f8bff;
  J.hyper = {
    plan() { rails = []; let n = 0; for (const z of droits(60, 130, 40).sort((a, b) => a.s - b.s)) for (let u = 2; u + 42 < z.len; u += 56, n++) for (const k of [-1, 1]) rails.push({ s: Track.wrap(z.s + u), len: Math.min(50, z.len - u - 2), lat: k * HW() * 0.46, p: (n % 2 ? 1 : -1) * k }); },
    decor(p) { const K = FunSol(), g = K.geo(), R = K.C(ROUGE), R2 = K.C(0xffa0a8), B2 = K.C(BLEU), B3 = K.C(0xa0ccff); for (const r of rails) { bande(K, g, r.s, r.len, r.lat, 2.1, 0.05, r.p > 0 ? R : B2, r.p > 0 ? R2 : B3, 2.5); } K.mesh(p, g, MAT()); },
    start() { for (const c of Game.cars) c.fi1 = c.idx % 2 ? 1 : -1; Game.player.fi1 = 1; },
    bouton(c) { if (c.fi3 > 0 || !Fun.alive(c)) return; c.fi1 = -(c.fi1 || 1); c.fi3 = 0.3; if (moi(c)) Sound.beep(c.fi1 > 0 ? 520 : 390, 0.1, 0.22); },
    car(c, dt, human) {
      if (c.fi2 > 0) c.fi2 -= dt; if (c.fi3 > 0) c.fi3 -= dt; c.fi4 = 0; let r = null; for (const q of rails) { const u = D(c.pj.s, q.s); if (u > 0 && u < q.len && Math.abs(c.pj.lat - q.lat) < 1.9) { r = q; break; } }
      if (r) { c.fi4 = r.p; const e = r.lat - c.pj.lat, k = r.p !== c.fi1 ? 1 : -1, x = (k > 0 ? e * 2.2 : -Math.sign(e || 1) * 4) * dt; c.x += c.pj.lx * x; c.z += c.pj.lz * x; if (k > 0) { if (c.fi2 <= 0) son(c, 300, 620); c.fi2 = 0.35; Fun.fill(c, dt / 16); } }
      if (!human) { const n = chemin(c, rails, 70); if (r && r.p === c.fi1) { c.fi5 += dt; if (c.fi5 > 0.22 + 0.9 * (1 - c.ai.skill) + 0.3 * h01(c.idx, Math.floor(c.pj.s / 30))) { J.hyper.bouton(c); c.fi5 = 0; } } else c.fi5 = 0; if (r) vise(c, r.lat); else if (!n) vise(c, null); }
    },
    perf(c, o) { if (c.fi2 > 0) { o.vMax *= 1.38; o.accel *= 3; } else if (c.fi4) o.accel *= 0.8; },
    image: (c) => porte(c, 'anneau', 0, 0, 0.2, 0, { col: c.fi1 > 0 ? ROUGE : BLEU, sx: 1.25, sz: 2.5 }),
    touche: (p) => ({ k: 'pole' + p.fi1, col: p.fi1 > 0 ? '#ff3b4d' : '#2f8bff', art: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M5 3h5v9a2 2 0 0 0 4 0V3h5v9a7 7 0 0 1-14 0zM5 3h5v3H5zM14 3h5v3h-5z"/></svg>' }),
    hud: (p) => ({ n: 'TON PÔLE', v: T(p.fi1 > 0 ? 'ROUGE' : 'BLEU'), s: T(p.fi4 ? (p.fi4 !== p.fi1 ? 'Aspiré !' : 'Même couleur : change de pôle !') : p.fi1 > 0 ? 'Cherche un rail bleu' : 'Cherche un rail rouge'), col: p.fi1 > 0 ? '#ff3b4d' : '#2f8bff', hot: !!p.fi4 && p.fi4 === p.fi1 })
  };

  /* ---------- Stock-car : le train ---------- fi1 wagons · fi2 voiture de devant (rang + 1) */
  J.stock = {
    step() {
      const L = vifs().sort((a, b) => b.dist - a.dist), P = L.map(() => -1); for (const c of L) { c.fi1 = 1; c.fi2 = 0; }
      for (let i = 1; i < L.length; i++) for (let j = i - 1; j >= 0 && j > i - 5; j--) { const d = D(L[j].pj.s, L[i].pj.s) - L[i].hl - L[j].hl; if (d < 8 && d > -1.5 && Math.abs(L[i].pj.lat - L[j].pj.lat) < 2) { P[i] = j; L[i].fi2 = L[j].idx + 1; break; } }
      const R = L.map((_, i) => { let k = i; while (P[k] >= 0) k = P[k]; return k; }), n = {}; for (const r of R) n[r] = (n[r] || 0) + 1; L.forEach((c, i) => { const k = n[R[i]]; if (moi(c) && k > c.fi3) { if (k > 2) { Game.detail(T('Train de {n} voitures', { n: k }), 1200); Sound.beep(300 + 60 * k, 0.1, 0.18); } } if (moi(c)) c.fi3 = k; c.fi1 = k; });
    },
    car(c, dt, human) { if (c.fi1 > 1) Fun.fill(c, dt * 0.012 * c.fi1); if (human) return; let b = null, bd = 60; for (const o of vifs()) { const d = D(o.pj.s, c.pj.s); if (o !== c && d > 1.5 && d < bd) { bd = d; b = o; } } const last = c.lapNo >= Game.race.laps && Track.total - Track.wrap(c.pj.s) < 220; vise(c, b && !last ? b.pj.lat : last && c.fi2 ? (b && b.pj.lat > 0 ? b.pj.lat - 3 : (b ? b.pj.lat : 0) + 3) : null); },
    perf(c, o) { const k = Math.min(6, c.fi1 - 1); o.vMax *= 1 + 0.035 * k; o.accel *= 1 + 0.12 * k; if (c.fi2) { o.vMax *= 1.03; } },
    montre() { for (const c of Game.cars) { if (!c.fi2 || c.gone) continue; const o = Game.cars[c.fi2 - 1], d = Math.hypot(o.x - c.x, o.z - c.z); if (d < 16) libre('maillon', (o.x + c.x) / 2, c.y + 0.1, (o.z + c.z) / 2, Math.atan2(o.x - c.x, o.z - c.z), { sz: Math.max(0.5, d - o.hl - c.hl) }); } },
    hud: (p) => ({ n: 'TON TRAIN', v: '' + p.fi1, s: p.fi1 > 1 ? T('Vitesse : +{n} %', { n: Math.round(3.5 * Math.min(6, p.fi1 - 1)) }) : T('Colle-toi derrière quelqu\'un'), g: p.fi1 / 7, col: '#ffb040', hot: p.fi1 > 3 })
  };

  /* ---------- Pick-up : la benne ---------- fi1 caisses · fi2 repos */
  J.truck = {
    plan(L) { for (const b of L.boxes.slice()) if (Math.abs(b.lat) < 1) L.boxes.push({ s: Track.wrap(b.s + 9), lat: b.lat, c: b.c }); },
    prend(c) { if (c.fi1 < 5) { c.fi1++; son(c, 520 + 60 * c.fi1); dit(c, c.fi1 > 4 ? 'Benne pleine' : 'Caisses : {n} sur 5', { n: c.fi1 }); } else Fun.boost(c, 0.5); return true; },
    bouton(c) { if (c.fi2 > 0 || !(c.fi1 > 0) || !Fun.alive(c) || c.fsT > 0) return; c.fi1--; c.fi2 = 0.3; Fun.S.seq = (Fun.S.seq + 1) % 4096; Fun.poser(c, 'caisse', c.idx * 4096 + Fun.S.seq, -c.hl - 1.5, 0, 18); Fun.boost(c, 0.55); if (moi(c)) { Fun.run.items++; Sound.beep(190, 0.1, 0.25); } },
    car(c, dt, human) { if (c.fi2 > 0) c.fi2 -= dt; if (!human && c.fi1 > 0 && !(c.fi2 > 0) && Fun.near(c, -24, -3)) { J.truck.bouton(c); c.fi2 = 0.9 + 2 * h01(c.idx, Math.floor(E.t)); } },
    perf(c, o) { o.vMax *= 1 - 0.008 * c.fi1; }, blesse(c) { if (c.fi1 > 0) { c.fi1--; dit(c, 'Une caisse est tombée !'); } },
    image(c) { const P = [[-0.4, 0], [0.4, 0], [-0.4, -0.85], [0.4, -0.85], [0, -0.42]]; for (let i = 0; i < 5; i++) porte(c, 'caisse', i, P[i][0], 0.95 + (i > 3 ? 0.68 : 0), -1.05 + P[i][1], { off: i >= c.fi1, sc: 0.66 }); },
    touche: (p) => ({ k: 'benne' + p.fi1, col: p.fi1 ? '#e0894a' : '#8b94a3', art: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M4 5h16v3H4zM5 9h14v11H5zM7 11v7h2v-7zm8 0v7h2v-7z"/></svg>' }),
    hud: (p) => ({ n: 'DANS LA BENNE', v: p.fi1 + ' / 5', s: T(p.fi1 ? 'Largue une caisse : elle te donne un petit turbo' : 'Passe dans les boîtes'), g: p.fi1 / 5, col: '#e0894a', hot: p.fi1 > 4 })
  };

  /* ---------- Late models : la couronne ---------- E.k porteur, -1 au sol en (E.a, E.b) · E.n protégée encore */
  function couronne(c, by) { E.k = c.idx; E.n = 1.6; if (moi(c)) { Game.toast(T('Tu as la couronne : fuis !'), 1700); Sound.beep(780, 0.12, 0.22); Sound.beep(1170, 0.26, 0.2); } else if (by && moi(by)) { Game.toast(T('{x} t\'a pris la couronne !', { x: c.tag || c.name }), 1700); Sound.beep(220, 0.25, 0.22); } else Game.detail(T('{x} a la couronne', { x: c.tag || c.name }), 1100); }
  J.late = {
    start() { E.k = -1; E.a = Track.total * 0.25; E.b = 0; },
    step(E2, G, dt) { if (E.n > 0) E.n -= dt; const c = E.k >= 0 ? G.cars[E.k] : null; if (c && Fun.alive(c)) { c.fpt += dt; if (moi(c) && Math.floor(c.fpt) !== Math.floor(c.fpt - dt)) Sound.beep(1320, 0.03, 0.08); } else if (!c) for (const o of vifs()) if (Math.abs(D(o.pj.s, E.a)) < 3 && Math.abs(o.pj.lat - E.b) < 2.6) { couronne(o); break; } },
    touch(a, b) { if (E.n > 0) return; if (a.idx === E.k && !(a.fim > 0)) couronne(b, a); else if (b.idx === E.k && !(b.fim > 0)) couronne(a, b); },
    blesse(c, how, by) { if (c.idx !== E.k) return; if (by && by !== c) couronne(by, c); else { E.k = -1; E.a = c.pj.s; E.b = c.pj.lat; E.n = 0; } },
    perf(c, o) { if (c.idx === E.k) { o.vMax *= 0.9; o.accel *= 0.95; } },
    cible(c) { if (E.k < 0) return la(E.a, E.b); if (c.idx === E.k) { const w = Math.sin(E.t * 0.9 + c.idx) * (HW() - 3); return la(c.pj.s + dir(c) * 24, w); } return G2(E.k); },
    montre(E2, G) { if (E.k < 0) poser('couronne', E.a, E.b, 0.8 + 0.2 * Math.sin(G.time * 3), { sc: 1.7, ry: G.time * 2 }); },
    image: (c) => porte(c, 'couronne', 0, 0, haut(c) + 0.75 + 0.12 * Math.sin(Game.time * 4), 0, { off: c.idx !== E.k, sc: 1.5, ry: Game.time * 1.5 }),
    hud: (p) => ({ n: 'COURONNE', v: Math.floor(p.fpt) + ' s', s: E.k === p.idx ? T('Elle est à toi : évite tout le monde') : E.k < 0 ? T('Elle est par terre : fonce !') : T('{x} la porte : touche-le', { x: Game.cars[E.k].tag || Game.cars[E.k].name }), col: '#ffc400', hot: E.k === p.idx }), unite: 's'
  }; const G2 = (i) => Game.cars[i];

  /* ---------- Anciennes : le film burlesque ---------- fi1 pièces perdues · fi2 pièces en plus · fi3 repos */
  const PIECES = ['roue', 'capot', 'volant'];
  function perd(c) { if (c.fi3 > 0) return; c.fi3 = 3; if (c.fi2 > 0) c.fi2--; else if (c.fi1 < 5) c.fi1++; else return; E.P.push({ k: (c.idx + E.P.length) % 3, s: Track.wrap(c.pj.s - dir(c) * (c.hl + 2)), lat: clamp(c.pj.lat + 2.4 * (h01(c.idx, E.P.length) - 0.5), 1 - HW(), HW() - 1), gr: 1.5, t: 60 }); if (E.P.length > 60) E.P.shift(); if (moi(c)) { Game.detail(T('Une pièce est tombée !'), 1300); Sound.beep(240, 0.08, 0.25); Sound.beep(180, 0.16, 0.22); } }
  J.retro = {
    start() { for (let i = 0; i < 12; i++) E.P.push({ k: i % 3, s: Track.wrap(Track.total * (i + 0.6) / 12), lat: (h01(i, 5) - 0.5) * 1.5 * HW(), gr: 0, t: 1e6 }); },
    step(E2, G, dt) { for (let i = E.P.length - 1; i >= 0; i--) { const p = E.P[i]; p.t -= dt; if (p.gr > 0) { p.gr -= dt; continue; } let d = p.t <= 0; if (!d) for (const c of vifs()) if (Math.abs(D(c.pj.s, p.s)) < c.hl + 0.8 && Math.abs(c.pj.lat - p.lat) < c.hw + 0.8 && Fun.alt(c) < 1 && (c.fi1 > 0 || c.fi2 < 2)) { if (c.fi1 > 0) c.fi1--; else c.fi2++; Fun.boost(c, 0.6); Fun.fill(c, 0.06); son(c, 620, 930); dit(c, c.fi1 ? 'Pièce remontée, il en manque {n}' : 'Voiture complète', { n: c.fi1 }); d = true; break; } if (d) E.P.splice(i, 1); } },
    car(c, dt, human) { if (c.fi3 > 0) c.fi3 -= dt; else if (c.touchT > 0.3 && c.impact > 6) perd(c); if (c.fi1 > 2 && Math.random() < dt * 6) FX.smoke(c.x + Math.sin(c.th) * c.hl * 0.6, c.y + 0.8, c.z + Math.cos(c.th) * c.hl * 0.6, c.vx * 0.5, 1.5, c.vz * 0.5, 0.5, 0.9, 0.8, 0.8, 0.8, 0.5); if (!human) chemin(c, E.P, c.fi1 ? 70 : 30); },
    touch(a, b) { if (Math.hypot(a.vx - b.vx, a.vz - b.vz) > 7) { perd(a); perd(b); } }, blesse: (c) => perd(c), perf(c, o) { const k = 1 - 0.06 * c.fi1 + 0.05 * c.fi2; o.vMax *= k; o.accel *= k; },
    montre() { for (const p of E.P) poser(PIECES[p.k], p.s, p.lat, 0.05, { sc: 1.35, ry: Game.time * 1.5 + p.s }); },
    image(c, g) { const k = c.fi1; if (k && c.vf > 2) { const t = Game.time * 17 + c.idx; g.rotation.z += 0.022 * k * Math.sin(t); g.position.y += 0.02 * k * Math.abs(Math.sin(t * 0.7)); } },
    hud: (p) => ({ n: 'PIÈCES', v: p.fi1 ? '-' + p.fi1 : p.fi2 ? '+' + p.fi2 : 'OK', s: T(p.fi1 ? 'Ramasse des pièces pour repartir plus vite' : 'Évite les chocs'), g: 1 - p.fi1 / 5, col: p.fi1 > 2 ? '#ff5040' : '#e6ddc8', hot: p.fi1 > 2 })
  };

  /* ---------- Legends : bosses ---------- fi1 meilleur saut */
  let bosses = []; const LB = 25, HB = 1.5;
  const bosse = (s) => { for (const z of bosses) { const u = D(s, z.s); if (u > 0 && u < z.n * LB) return HB * (1 + 0.35 * z.g) * (1 - Math.cos(u / LB * 2 * Math.PI)) / 2; } return 0; };
  J.legends = {
    plan(L) { bosses = droits(30, 60, 28).map((z, i) => ({ s: z.s, n: Math.floor(z.len / LB), g: i % 2 })).filter((z) => z.n > 0); for (const b of L.boxes) b.h = bosse(b.s); L.ramps = L.ramps.filter((r) => !bosses.some((z) => { const u = D(r.s, z.s); return u > -10 && u < z.n * LB + 6; })); },
    tapis(P) { for (const p of P) p.h = bosse(p.s); }, sol: (s) => bosse(s),
    decor(p) { const K = FunSol(), g = K.geo(), C1 = [0x3fa34d, 0x368c42, 0x7cfc6a].map(K.C), H = HW() + 0.3; for (const z of bosses) for (let u = 0, i = 0; u < z.n * LB - 0.01; u += LB / 10, i++) { const v = u + LB / 10, a = bosse(z.s + u + 0.001) + 0.04, b = bosse(z.s + v - 0.001) + 0.04; for (let j = 0; j < 4; j++) { const l = -H + j * H / 2, m = l + H / 2; K.quad(g, K.pt(z.s + u, l, a), K.pt(z.s + u, m, a), K.pt(z.s + v, m, b), K.pt(z.s + v, l, b), i % 10 === 4 || i % 10 === 5 ? C1[2] : C1[(i >> 1) % 2]); } for (const e of [-H, H]) K.quad(g, K.pt(z.s + u, e, 0), K.pt(z.s + u, e, a), K.pt(z.s + v, e, b), K.pt(z.s + v, e, 0), C1[1]); } K.mesh(p, g, LAM()); },
    pose(c, t) { if (t < 0.3) return; Fun.boost(c, Math.min(2.2, 0.25 + 1.3 * t)); Fun.fill(c, 0.04 + 0.05 * t); if (t > c.fi1) c.fi1 = t; if (t > 0.5) { son(c, 420, 700); dit(c, '{n} s en l\'air', { n: t.toFixed(1).replace('.', ',') }); } },
    hud: (p) => ({ n: 'EN L\'AIR', v: (Fun.alt(p) > 0.05 ? p.fta || 0 : 0).toFixed(1).replace('.', ',') + ' s', s: T('Ton plus long saut : {n} s', { n: p.fi1.toFixed(1).replace('.', ',') }), g: Math.min(1, (p.fta || 0) / 1.5), col: '#7cfc6a', hot: Fun.alt(p) > 0.8 })
  };

  /* ---------- Super-modifieds : la voile ---------- fi1 vent dans le dos (-1 à 1) · fi2 repos */
  const vent = () => E.b + 0.11 * E.t + 0.5 * Math.sin(E.t * 0.17);
  J.smod = {
    start(E2, G) { E.b = 6.28 * h01(3, G.seed % 50); for (let i = 0; i < 7; i++) E.P.push({ s: Track.total * (i + 0.5) / 7, lat: 0 }); },
    step(E2, G, dt) { for (let i = 0; i < E.P.length; i++) { const p = E.P[i]; p.s = Track.wrap(p.s + (i % 2 ? 5 : -5) * dt); p.lat = (HW() - 1.8) * Math.sin(E.t * (0.5 + 0.07 * i) + i * 2); } },
    car(c, dt, human) { c.fi1 += (Math.cos(c.th - vent()) - c.fi1) * (1 - Math.exp(-dt * 4)); if (c.fi2 > 0) c.fi2 -= dt; else for (const p of E.P) if (Math.abs(D(c.pj.s, p.s)) < 2.6 && Math.abs(c.pj.lat - p.lat) < 2.2) { c.fi2 = 1.2; Fun.boost(c, 1.5); Fun.fill(c, 0.08); son(c, 380, 560, 760); dit(c, 'Rafale !'); break; } if (c.fi1 > 0) Fun.fill(c, dt * 0.02 * c.fi1); if (!human) chemin(c, E.P, 45); },
    perf(c, o) { o.vMax *= 1 + 0.15 * c.fi1; o.accel *= 1 + 0.5 * c.fi1; }, montre(E2, G) { for (const p of E.P) poser('vent', p.s, p.lat, 0.1 * Math.sin(G.time * 5 + p.s), { ry: vent() - Track.frame(p.s, _f).th, col: 0x9be7ff }); },
    image(c) { const a = normAngle(vent() - c.th); porte(c, 'voile', 0, 0, haut(c) * 0.6, 0.1, { ry: clamp(a * 0.5, -1.2, 1.2), col: coul(c.idx), sc: 1.05 }); },
    hud: (p) => { const a = normAngle(vent() - p.th), i = Math.round(a / (Math.PI / 4)) & 7; return { n: 'VENT', v: ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][i], s: p.fi1 > 0.3 ? T('Dans le dos : +{n} %', { n: Math.round(15 * p.fi1) }) : p.fi1 < -0.3 ? T('De face : {n} %', { n: Math.round(15 * p.fi1) }) : T('De côté'), g: (p.fi1 + 1) / 2, col: p.fi1 < -0.3 ? '#ff8a3d' : '#9be7ff', hot: p.fi1 > 0.6 }; }
  };

  /* ---------- Modifieds : peindre en boue ---------- fi1 réservoir · fi2 file visée · fi3 temps avant d'en changer */
  const TEINTE = (v) => (v ? RGBA(coul(v - 1), 205) : [0, 0, 0, 0]); let flaques = [];
  J.dirt = {
    plan() { flaques = []; const n = clamp(Math.round(Track.total / 85), 5, 14); for (let i = 0; i < n; i++) flaques.push({ s: Track.total * (i + 0.5) / n, lat: (h01(i, 11) - 0.5) * 1.5 * (HW() - 1.5) }); }, decor: (p) => grille(p, 2.4, 1.5, TEINTE),
    start() { vide(); for (const c of Game.cars) c.fi1 = 1; },
    car(c, dt, human) {
      for (const f of flaques) if (Math.abs(D(c.pj.s, f.s)) < 2.6 && Math.abs(c.pj.lat - f.lat) < 2.6) { if (c.fi1 < 0.7) { son(c, 250, 400); dit(c, 'Réservoir plein'); } c.fi1 = 1; } if (c.vf > 3 && c.fi1 > 0 && Fun.alt(c) < 0.5) { peint(c, 1.5); c.fi1 = Math.max(0, c.fi1 - dt / 13); if (c.fi1 === 0) dit(c, 'Plus de boue : trouve une flaque'); }
      if (!human) { c.fi3 -= dt; if (c.fi1 < 0.25) chemin(c, flaques, 120); else { if (c.fi3 <= 0) { c.fi3 = 0.8; c.fi2 = file(c); } vise(c, c.fi2); } }
    },
    geyser(c, s, lat) { peint(c, 6.5, s, lat); }, perf(c, o) { if (chez(c) === c.idx + 1) o.vMax *= 1.06; }, montre() { for (const f of flaques) poser('flaque', f.s, f.lat, 0.07, { sc: 2.1 }); },
    hud: (p) => ({ n: 'TA SURFACE', v: Math.round(p.fpt) + ' m²', s: T(p.fi1 <= 0 ? 'Plus de boue : trouve une flaque' : 'Réservoir de boue'), g: p.fi1, col: p.fi1 < 0.25 ? '#ff5040' : '#2f8bff', hot: p.fi1 < 0.25 }), unite: 'm²'
  };

  /* ---------- Sprint cars : roues levées ---------- fi1 angle (0 à 1, au-delà on se retourne) · fi2 points de ce lever · fi3 angle visé */
  J.sprint = {
    car(c, dt, human) {
      const k = cv(c.pj.s + 6), ok = k < 1 / 170 && c.vf > 9 && !(c.fsT > 0) && Fun.alt(c) < 0.3, v = human ? Input.state.brake > 0.35 : ok && cv(c.pj.s + 38) < 1 / 170 && c.fi1 < c.fi3;
      if (ok && v) { if (!human || c.fi1 > 0 || c.vf > 9) { c.fi1 += dt * (0.5 + 0.75 * c.fi1); c.brk = 0; c.thr = 1; } } else c.fi1 = Math.max(0, c.fi1 - dt * (ok ? 0.85 : 2.6)); if (!human && c.fi1 <= 0) c.fi3 = 0.45 + 0.4 * c.ai.skill + 0.25 * (h01(c.idx, Math.floor(E.t / 3)) - 0.5); if (c.fi1 > 0.1) c.steer *= 0.55;
      if (c.fi1 > 1) { c.fi1 = 0; c.fi2 = 0; c.fsT = c.fsD = 1.3; c.fim = 2; dit(c, 'Trop haut : retourné !'); if (moi(c)) Sound.beep(160, 0.3, 0.25); return; } if (c.fi1 > 0.22) { c.fi2 += dt * 14 * c.fi1 * c.fi1 + dt * 2; Fun.fill(c, dt * 0.05 * c.fi1); }
      if (c.fi1 <= 0.05 && c.fi2 > 0) { const n = Math.round(c.fi2); c.fi2 = 0; if (n > 0) { c.fpt += n; Fun.boost(c, Math.min(2, 0.12 * n)); son(c, 600, 900); dit(c, 'Roues levées : +{n}', { n }); } }
    },
    pouvoir(c) { c.fpt += 5; }, image(c, g) { if (c.fi1 > 0) { const a = 0.95 * c.fi1; g.rotation.x -= a; g.position.y += Math.sin(a) * c.hl * 0.72; } },
    hud: (p) => ({ n: 'ROUES LEVÉES', v: p.fi2 > 0 ? '+' + Math.round(p.fi2) : '' + Math.round(p.fpt), s: T(p.fi1 > 0.78 ? 'Lâche le frein !' : p.fi1 > 0 ? 'Tiens l\'équilibre' : 'En ligne droite, tiens le frein'), g: p.fi1, col: p.fi1 > 0.78 ? '#ff5040' : p.fi1 > 0.5 ? '#7cfc6a' : '#ff8a3d', hot: p.fi1 > 0.78 })
  };

  /* ---------- Midgets : le billard ---------- fi1 repos · fi2 dernier qui l'a touché (rang + 1) · fi3 temps qu'il en reste */
  const trous = () => [0, 1, 2, 3, 4, 5].map((i) => ({ s: Track.total * (i + 0.5) / 6, lat: (i % 2 ? 1 : -1) * (HW() - 3) })); let TR = [];
  J.midget = {
    plan(L) { TR = trous(); L.boxes = L.boxes.filter((b) => !TR.some((t) => Math.abs(D(b.s, t.s)) < 5 && Math.abs(b.lat - t.lat) < 3.5)); },
    car(c, dt) {
      if (c.fi1 > 0) c.fi1 -= dt; if (c.fi3 > 0) c.fi3 -= dt; else c.fi2 = 0; if (c.touchT > 0.3 && c.impact > 2 && c.fi1 <= 0 && Math.abs(c.pj.lat) > HW() - 1.8) { const k = -Math.sign(c.pj.lat); c.vx += c.pj.lx * k * 6; c.vz += c.pj.lz * k * 6; c.fi1 = 0.4; son(c, 500); }
      if (!(c.fim > 0) && !(c.frt > 0) && Fun.alt(c) < 0.5) for (const t of TR) if (Math.hypot(D(c.pj.s, t.s), c.pj.lat - t.lat) < 2.1) { const o = c.fi2 ? G2(c.fi2 - 1) : null; c.frt = 1.5; c.fim = 3; c.fpt = Math.max(0, c.fpt - 1); dit(c, 'Dans le trou !'); if (moi(c)) Sound.beep(140, 0.4, 0.28); if (o && o !== c) { o.fpt += 3; dit(o, 'Dans le trou : +3'); son(o, 660, 990, 1320); } c.fi2 = 0; break; }
    },
    touch(a, b) { for (const [x, y] of [[a, b], [b, a]]) { if (y.fi1 > 0 || y.fgh > 0) continue; const k = vers(x, y); if (k < 1.5) continue; const dx = y.x - x.x, dz = y.z - x.z, d = Math.hypot(dx, dz) || 1, v = Math.min(15, 5 + 0.7 * k); y.vx += dx / d * v; y.vz += dz / d * v; y.fi1 = 0.35; y.fi2 = x.idx + 1; y.fi3 = 4; son(moi(y) ? y : x, 1250); } },
    blesse(c, how, by) { if (by) { c.fi2 = by.idx + 1; c.fi3 = 4; } },
    cible(c, p) { const d = dir(c); for (const t of TR) { const u = D(t.s, c.pj.s) * d; if (u > 0 && u < 11 && Math.abs(t.lat - c.pj.lat) < 2.8 && h01(c.idx, Math.floor(E.t / 2)) < 0.8) return la(c.pj.s + d * 10, t.lat - Math.sign(t.lat) * 5); } return Arene.cible(c, p); },
    montre() { for (const t of TR) poser('trou', t.s, t.lat, 0.06, { sc: 2.2 }); },
    image: (c) => porte(c, 'bouee', 0, 0, 0.35, 0, { col: coul(c.idx), sx: 1.15, sz: 1.75 }),
    hud: (p) => ({ n: 'TES POINTS', v: '' + Math.round(p.fpt), s: T('Pousse les autres dans les trous : +3'), col: '#ff7ad1' })
  };

  /* ---------- Rallycross : les trappes ---------- fi1 dessous encore · fi2 passages trouvés */
  const placeTrappes = (n) => { E.P = []; const L = droits(40, 90, 45), k = Math.max(1, L.length); for (let i = 0; i < 3; i++) { const z = L[Math.floor(h01(i * 5 + n * 3, 21) * k)] || { s: Track.total * (i + 1) / 4, len: 20 }; let s = Track.wrap(z.s + z.len * (0.1 + 0.5 * h01(i, n * 7 + 2))); for (const p of E.P) if (Math.abs(D(s, p.s)) < 60) s = Track.wrap(s + Track.total / 3); E.P.push({ s, lat: (h01(i, n * 13 + 5) < 0.5 ? -1 : 1) * (HW() - 1.7) }); } };
  J.rx = {
    start() { E.k = 1; placeTrappes(1); }, step(E2, G) { let m = 1; for (const c of vifs()) m = Math.max(m, c.lapNo || 1); if (m > E.k) { E.k = m; placeTrappes(m); Game.detail(T('Trois nouvelles trappes !'), 1700); Sound.beep(520, 0.1, 0.18); Sound.beep(780, 0.2, 0.16); } },
    car(c, dt, human) {
      if (c.fi1 > 0) { c.fi1 -= dt; return; } for (const p of E.P) if (Math.abs(D(c.pj.s, p.s)) < 2.8 && Math.abs(c.pj.lat - p.lat) < 1.9 && Fun.alt(c) < 0.9) { c.fi1 = c.frt = 2.1; Fun.boost(c, 2.6); Fun.fill(c, 0.12); c.fi2++; son(c, 180, 260, 380); dit(c, 'Passage secret !'); return; }
      if (!human) { const b = h01(c.idx * 3, Math.floor(E.t / 11)) < 0.25 + 0.35 * c.ai.skill ? chemin(c, E.P, 60) : null; if (!b) vise(c, null); }
    },
    perf(c, o) { if (c.fi1 > 0) { o.vMax *= 1.35; o.accel *= 2; } }, montre(E2, G) { for (const p of E.P) poser('trappe', p.s, p.lat, 0.07 + 0.02 * Math.sin(G.time * 6)); },
    hud(p) { let b = 1e9; for (const q of E.P) { const d = Track.wrap(q.s - p.pj.s); if (d < b) b = d; } return { n: 'TRAPPE DANS', v: Math.round(b) + ' m', s: T('Passages trouvés : {n}', { n: p.fi2 }), g: 1 - Math.min(1, b / 200), col: '#ffb020', hot: b < 70 }; }
  };

  /* ---------- Drift : la fumée peint ---------- */
  J.drift = {
    decor: (p) => grille(p, Math.max(2.6, Track.total / 900), 1.7, (v) => (v ? RGBA(coul(v - 1), 190) : [0, 0, 0, 0])), start: () => vide(),
    car(c, dt) { const g = c.fdir || c.fvs || Math.abs(c.vl || 0) > 5; if (g && c.vf > 5 && Fun.alt(c) < 0.6) { peint(c, 2.3, c.pj.s - dir(c) * 1.5); Fun.fill(c, dt * 0.03); if (Math.random() < dt * 25) { const q = rgb(coul(c.idx)); FX.smoke(c.x - Math.sin(c.th) * c.hl, c.y + 0.3, c.z - Math.cos(c.th) * c.hl, c.vx * 0.2, 1.4, c.vz * 0.2, 0.9, 1, q[0], q[1], q[2], 0.7); } } },
    pouvoir(c) { for (let i = 1; i < 7; i++) peint(c, 2.6, c.pj.s + dir(c) * i * 5, c.pj.lat); },
    perf(c, o) { const v = chez(c); if (!v) return; if (v === c.idx + 1) { o.vMax *= 1.14; o.accel *= 1.4; } else { o.vMax *= 0.9; o.accel *= 0.85; } },
    hud(p) { const v = chez(p); return { n: 'TA SURFACE', v: Math.round(p.fpt) + ' m²', s: T(v === p.idx + 1 ? 'Ta couleur : tu vas plus vite' : v ? 'Couleur d\'un autre : tu ralentis' : 'Dérape pour peindre'), col: v && v !== p.idx + 1 ? '#ff8a3d' : '#2f8bff', hot: v === p.idx + 1 }; }, unite: 'm²'
  };

  /* ---------- objets du décor qu'on bouscule (camions) ou qu'on écrase (camions monstres) ---------- */
  const CHOSES = [['cone', 1, 0.5], ['fut', 2, 0.6], ['caisse', 2, 0.8], ['canard', 4, 1.2], ['piano', 6, 1.2], ['cabine', 4, 0.9], ['auto', 8, 1.6], ['caravane', 12, 2]], TEINTES = [0xd94a3a, 0x3a7bd9, 0xe2b53a, 0x5aa85a, 0xb8c0cc];
  const pose1 = (i, n, arene) => { const r = h01(i * 7, n * 3 + 1); let s = Track.wrap(Track.total * h01(i, n * 11 + 4)); if (!arene && ligne(s) < 50) s = Track.wrap(s + 110); const t = arene ? (r < 0.5 ? 6 : r < 0.68 ? 7 : r < 0.82 ? 5 : r < 0.92 ? 4 : 3) : Math.min(7, Math.floor(8 * Math.pow(r, 1.5))), lat = (h01(i + 3, n * 5) - 0.5) * 2 * (HW() - 1.5), p = la(s, lat); return { t, s, lat, x: p.x, z: p.z, y: 0, vx: 0, vz: 0, vy: 0, a: 6.28 * h01(i, n), r: 0, e: 0, n, c: i % 5 }; };          // e : 0 debout, sinon secondes depuis le choc
  const depart = (n, ar) => { for (let i = 0; i < n; i++) E.P.push(pose1(i, 0, ar)); };
  J.heavy = {
    start() { depart(clamp(Math.round(Track.total / 22), 40, 110)); },
    step(E2, G, dt) {
      const L = vifs(); E.P.forEach((p, i) => {
        if (p.e > 0) { p.e += dt; p.x += p.vx * dt; p.z += p.vz * dt; p.vy -= 14 * dt; p.y += p.vy * dt; p.r += 7 * dt; if (p.y < 0) { p.y = 0; p.vy *= -0.4; p.vx *= 0.7; p.vz *= 0.7; } if (p.e > 7) Object.assign(p, pose1(i, p.n + 1)); return; }
        const K = CHOSES[p.t]; for (const c of L) { if (Math.abs(D(c.pj.s, p.s)) > c.hl + K[2] || Math.abs(c.pj.lat - p.lat) > c.hw + K[2] || Fun.alt(c) > 1.5) continue; const v = Math.hypot(c.vx, c.vz); if (v < 3) continue; p.e = 0.01; p.vx = c.vx * 1.25 + c.pj.lx * (p.lat - c.pj.lat) * 4; p.vz = c.vz * 1.25 + c.pj.lz * (p.lat - c.pj.lat) * 4; p.vy = 5 + 5 * h01(i, p.n); c.fpt += K[1]; Fun.fill(c, 0.012 * K[1]); const q = 1 - 0.006 * K[1]; c.vx *= q; c.vz *= q; if (moi(c)) { Sound.beep(150 + 20 * K[1], 0.07, 0.22); if (K[1] > 3) dit(c, '+{n}', { n: K[1] }); } break; } });
    },
    car(c, dt, human) { if (c.fi1 > 0) c.fi1 -= dt; if (!human) { c.fi2 -= dt; if (c.fi2 <= 0) { c.fi2 = 0.4; let b = null, q = 0; for (const p of E.P) { const d = D(p.s, c.pj.s); if (p.e || d < 8 || d > 60) continue; const v = CHOSES[p.t][1] / (6 + Math.abs(p.lat - c.pj.lat) * 1.5 + d * 0.15); if (v > q) { q = v; b = p; } } c.fi3 = b ? b.lat : 0; } vise(c, c.fi3); } },
    touch(a, b) { const u = vers(a, b), v = vers(b, a), x = u > v ? a : b, y = x === a ? b : a; if (Math.max(u, v) < 4 || x.fi1 > 0) return; x.fi1 = 1.5; x.fpt += 3; dit(x, 'Camion bousculé : +3'); },
    montre() { for (const p of E.P) { const o = { col: p.t > 5 ? TEINTES[p.c] : 0xffffff, rx: p.r }; if (p.e) libre(CHOSES[p.t][0], p.x, Track.heightAt(0, 0) + (Track.hasRelief ? Track.elevAt(p.s) : 0) + p.y, p.z, p.a, o); else poser(CHOSES[p.t][0], p.s, p.lat, 0, { col: o.col, ry: p.a }); } },
    hud: (p) => ({ n: 'RENVERSÉ', v: '' + Math.round(p.fpt), s: T('Cône 1, canard 4, piano 6, caravane 12'), col: '#ffd23f' })
  };
  J.monster = {
    start() { depart(22, 1); },
    step(E2, G, dt) {
      const L = vifs(); E.P.forEach((p, i) => {
        if (p.e > 0) { p.e += dt; if (p.e > 9) Object.assign(p, pose1(i, p.n + 1, 1)); return; } const K = CHOSES[p.t];
        for (const c of L) { if (Math.abs(D(c.pj.s, p.s)) > c.hl + K[2] * 0.6 || Math.abs(c.pj.lat - p.lat) > c.hw + K[2] * 0.6 || c.fh > 2.6 || Math.hypot(c.vx, c.vz) < 2) continue; const k = (Fun.alt(c) > 0.35 || c.fi1 > 0 ? 2 : 1) * (c.fgT > 0 ? 2 : 1), n = K[1] * k; p.e = 0.01; p.r = c.idx; c.fpt += n; c.fi1 = 0; Fun.fill(c, 0.02 * K[1]); if (Fun.alt(c) <= 0) { c.fh += 0.01; c.fhv = 3.4; } else c.fhv = Math.max(c.fhv, 2.6); dit(c, k > 1 ? 'Écrasé en retombant : +{n}' : 'Écrasé : +{n}', { n }); if (moi(c)) { Sound.beep(95, 0.2, 0.3); Sound.beep(150, 0.1, 0.25); if (Game.rumble) Game.rumble('hit', 0.5, 140); }
          for (let j = 0; j < 9; j++) FX.smoke(c.x + (Math.random() - 0.5) * 3, c.y + 0.5, c.z + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 8, 3 + Math.random() * 3, (Math.random() - 0.5) * 8, 0.3, 0.6, 0.7, 0.7, 0.72, 0.8, 6); break; } });
    },
    car(c, dt) { if (c.fi1 > 0) c.fi1 -= dt; }, pose(c, t) { if (t > 0.3) c.fi1 = 0.25; }, cible(c) { let b = null, q = 1e9; for (const p of E.P) { if (p.e) continue; const x = p.x - c.x, z = p.z - c.z, d = Math.hypot(x, z), v = d * (1.6 - 0.6 * (x * Math.sin(c.th) + z * Math.cos(c.th)) / Math.max(1, d)) - CHOSES[p.t][1]; if (v < q) { q = v; b = p; } } if (!b) return null; _t.x = b.x; _t.z = b.z; return _t; },
    montre() { for (const p of E.P) poser(CHOSES[p.t][0], p.s, p.lat, 0, { col: p.t > 5 ? TEINTES[p.c] : 0xffffff, ry: p.a, sy: p.e ? Math.max(0.2, 1 - p.e * 8) : 1, sc: p.e > 8 ? Math.max(0.05, 9 - p.e) : 1, sx: p.e ? 1.15 : 1 }); },
    hud: (p) => ({ n: 'ÉCRASÉ', v: '' + Math.round(p.fpt), s: T('En retombant d\'un saut, ça compte double'), col: '#ff7a45', hot: Fun.alt(p) > 0.8 })
  };

  /* ---------- Derby : le roi de l'arène ---------- E.a E.b centre · E.k rang du roi (le plus près du centre), -1 personne · E.r combien dans le cercle */
  const RAY = 6.5, dedans = (c) => { Track.frame(E.a, _f); return Math.hypot(c.x - _f.x - _f.lx * E.b, c.z - _f.z - _f.lz * E.b) < RAY; }, place = (n) => { E.a = Track.total * ((0.2 + 0.381 * n) % 1); E.b = (h01(n, 31) - 0.5) * Math.max(0, HW() - 5); };
  J.derby = {
    start() { place(0); E.k = -1; },
    step(E2, G, dt) { const n = Math.floor(E.t / 20); if (n !== E.n) { E.n = n; place(n); Game.detail(T('Le cercle a bougé !'), 1500); Sound.beep(620, 0.12, 0.2); } const L = vifs().filter((c) => dedans(c) && Fun.alt(c) < 2.5); let c = null, q = 99; for (const o of L) { Track.frame(E.a, _f); const d = Math.hypot(o.x - _f.x - _f.lx * E.b, o.z - _f.z - _f.lz * E.b); if (d < q) { q = d; c = o; } } E.k = c ? c.idx : -1; E.r = L.length; if (c) { const v = L.length > 1 ? 1 : 3; c.fpt += dt * v; Fun.fill(c, dt * 0.03); if (moi(c) && Math.floor(c.fpt) !== Math.floor(c.fpt - dt * v)) Sound.beep(1100, 0.04, 0.12); } },
    touch(a, b) { for (const [x, y] of [[a, b], [b, a]]) { const k = vers(x, y); if (k > 6 && !(y.fi1 > 0) && !(y.fbd > 0)) { y.fi1 = 0.8; const d = Math.hypot(y.x - x.x, y.z - x.z) || 1; y.vx += (y.x - x.x) / d * 6; y.vz += (y.z - x.z) / d * 6; } } }, car(c, dt) { if (c.fi1 > 0) c.fi1 -= dt; },
    cible(c, p) { if (!dedans(c)) return la(E.a, E.b); let b = null, q = 20; for (const o of vifs()) if (o !== c && dedans(o)) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d < q) { q = d; b = o; } } if (b) return b; const w = E.t * 1.2 + c.idx; la(E.a, E.b); _t.x += 3 * Math.cos(w); _t.z += 3 * Math.sin(w); return _t; },
    montre(E2, G) { const k = 20 - (E.t % 20), c = E.k >= 0 ? coul(E.k) : 0xffc400; if (k > 3 || Math.floor(k * 6) % 2) poser('roi', E.a, E.b, 0, { sx: RAY, sz: RAY, sy: 2.4, col: c }); poser('couronne', E.a, E.b, 4.4 + 0.3 * Math.sin(G.time * 2), { sc: 2.4, ry: G.time }); },
    hud: (p) => ({ n: 'ROI DE L\'ARÈNE', v: Math.floor(p.fpt) + '', s: T(E.k === p.idx ? (E.r > 1 ? 'Roi, mais disputé : +1' : 'Seul dans le cercle : +3') : dedans(p) ? 'Un autre est plus près du centre' : 'Va dans le cercle'), g: 1 - (E.t % 20) / 20, col: '#ffc400', hot: E.k === p.idx })
  };

  /* ---------- Tondeuses : la tonte ---------- fi1 visée · E.a journal déjà revu pour la repousse */
  let brins = null; const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _e = new THREE.Quaternion(), _s = new THREE.Vector3();
  function brin(c, h) { if (!brins) return; const i = Math.floor(c / Q.m), k = c % Q.m, a = h01(c, 3); Fun.at(Q.ds * (i + 0.5 + 0.5 * (a - 0.5)), -HW() + 0.25 + Q.dl * (k + 0.5), 0, _q); _q.rotation.y += a * 6; _q.scale.set(1.25, h ? 0.8 + 0.5 * a : 0.001, 1.25); _q.updateMatrix(); brins.setMatrixAt(c, _q.matrix); brins.instanceMatrix.needsUpdate = true; }
  J.mower = {
    decor(p) {
      grille(p, 1.9, 1.5, (v, c) => { const r = (Math.floor(c / Q.m) >> 1) % 2; return v ? RGBA(v - 1 === Game.player.idx ? (r ? 0xa6e05a : 0x93d048) : (r ? 0xd8dc7a : 0xc6cb66), 225) : RGBA(0x2c6b1f, 190); }); const L = []; for (let i = 0; i < 5; i++) { const a = i * 1.3, x = 0.5 * Math.cos(a * 2), z = 0.5 * Math.sin(a * 2); L.push({ g: new THREE.ConeGeometry(0.09, 0.75, 3).toNonIndexed(), x, y: 0.37, z, col: i % 2 ? 0x3f8f2c : 0x2f7a22 }); }
      brins = new THREE.InstancedMesh(unir(L), new THREE.MeshLambertMaterial({ vertexColors: true }), Q.v.length); brins.frustumCulled = false; p.add(brins);
    },
    start() { vide(); for (let c = 0; c < Q.v.length; c++) brin(c, 1); for (let i = 0; i < 14; i++) E.P.push({ s: Track.total * (i + 0.5) / 14, lat: (h01(i, 9) - 0.5) * 1.6 * (HW() - 1), e: 0, n: 0 }); },
    step(E2, G, dt) {
      while (E.a < Q.j.length) { const c = Q.j[E.a]; if (Q.t[c] + 38 > E.t && Q.v[c]) break; E.a += 3; if (Q.v[c] && Q.t[c] + 38 <= E.t) { prendCase(c, 0); brin(c, 1); } }          // l'herbe repousse
      E.P.forEach((p, i) => { if (p.e > 0) { p.e += dt; if (p.e > 6) { p.e = 0; p.n++; p.s = Track.total * h01(i, p.n * 5 + 2); p.lat = (h01(i + 2, p.n * 3) - 0.5) * 1.6 * (HW() - 1); } return; } for (const c of vifs()) if (Math.abs(D(c.pj.s, p.s)) < c.hl + 0.4 && Math.abs(c.pj.lat - p.lat) < c.hw + 0.4 && Fun.alt(c) < 0.9) { p.e = 0.01; c.fi2 += 15; c.frl = Math.max(c.frl, 1); dit(c, 'Un nain ! -15'); if (moi(c)) { Sound.beep(700, 0.06, 0.2); Sound.beep(350, 0.2, 0.2); } break; } });
    },
    car(c) { if (c.vf < 1.5 && Math.abs(c.vf) < 1.5) return; const r = 1.1 * (c.fgT > 0 ? 2 : 1); for (let b = -r; b <= r + 0.01; b += Q.dl * 0.8) { const i = caseDe(c.pj.s, c.pj.lat + b); if (i >= 0 && !Q.v[i]) { prendCase(i, c.idx + 1); brin(i, 0); c.fi3 += aire(); if (Math.random() < 0.4) FX.smoke(c.x, c.y + 0.4, c.z, (Math.random() - 0.5) * 5, 2.5, (Math.random() - 0.5) * 5, 0.16, 0.6, 0.3, 0.65, 0.15, 0.9, 7); } else if (i >= 0 && Q.v[i]) Q.t[i] = Math.max(Q.t[i], 0); } c.fpt = Math.max(0, c.fi3 - c.fi2); },
    cible(c) { const d = dir(c); let b = null, q = 1e9; for (let j = 0; j < 14; j++) { const s = c.pj.s + d * (5 + 3 * (j >> 1)), lat = -HW() + 1 + (2 * HW() - 2) * h01(j + c.idx * 3, Math.floor(E.t * 1.5)), i = caseDe(s, lat); if (i < 0) continue; const v = (Q.v[i] ? 30 : 0) + (j >> 1) * 2 + 2 * Math.abs(lat - c.pj.lat) + (E.P.some((p) => !p.e && Math.abs(D(p.s, s)) < 3 && Math.abs(p.lat - lat) < 1.6) ? 60 : 0); if (v < q) { q = v; b = [s, lat]; } } return b ? la(b[0], b[1]) : null; },
    montre() { for (const p of E.P) if (p.e) poser('nain', p.s, p.lat, Math.max(0, 6 * p.e - 8 * p.e * p.e), { sc: 1.1, rx: p.e * 9 }); else poser('nain', p.s, p.lat, 0, { sc: 1.15, ry: p.s }); },
    hud: (p) => ({ n: 'HERBE TONDUE', v: Math.round(p.fpt) + ' m²', s: T('Les bandes claires sont déjà tondues. Évite les nains.'), col: '#7ccf3a' }), unite: 'm²'
  };
  J.mower.refait = () => { for (let c = 0; c < Q.v.length; c++) brin(c, Q.v[c] ? 0 : 1); };

  /* ===================================================================== le dessin et les branchements ===================================================================== */
  const _b = new THREE.Vector3(), _ax = new THREE.Vector3(), _qq = new THREE.Quaternion(), _pl = {};
  Object.assign(Idees, {
    efface,
    scene(parent, R) { brins = null; Q.v = null; if (R.decor) R.decor(parent); },
    pose3d(G) { efface(); grp = new THREE.Group(); G.scene.add(grp); this.montre(G, 0); },
    montre(G, dt) { const R = J[Idees.id]; if (!grp || !R) return; for (const p of pools.values()) p.n = 0; if (R.montre) R.montre(E, G, dt); for (const p of pools.values()) { p.im.count = p.n; p.im.instanceMatrix.needsUpdate = true; if (p.im.instanceColor) p.im.instanceColor.needsUpdate = true; } },
    /* après un flashback : les cases reprennent leur couleur d'avant */
    repeint() { const R = J[Idees.id]; if (Q.v && Q.j.length > E.n) { while (Q.j.length > E.n) { const t = Q.j.pop(), v = Q.j.pop(), c = Q.j.pop(); Q.v[c] = v; Q.t[c] = t; teint(c); } if (R.refait) R.refait(); } this.montre(Game, 0); },
    /* l'image d'une voiture (syncCar) : là où la route enroulée la montre, et ce que l'idée lui ajoute */
    dessine(c, rp, R) {
      const g = c.group; if (R.pli) { const s = c.pj.s, lat = c.pj.lat; if (R.pli(s, lat, _pl)) { const h = rp ? c.ovAir || 0 : c.fh, l = _pl.x - Math.sin(_pl.r) * h - lat; c.fox = c.pj.lx * l; c.foz = c.pj.lz * l; c.foy = _pl.y - h * (1 - Math.cos(_pl.r)); c.fro = _pl.r * Math.cos(c.th - c.pj.th); g.position.x += c.fox; g.position.y += c.foy; g.position.z += c.foz; g.rotation.z += c.fro; } else c.fox = c.foy = c.foz = c.fro = 0; }
      if (R.image) R.image(c, g);
    },
    /* la caméra tourne avec la route : tout ce qui est vrai à plat le reste au plafond */
    penche(c, cam) {
      const y = c.y; _ax.set(Math.sin(c.pj.th), 0, Math.cos(c.pj.th)); const r = c.fro * (Math.cos(c.th - c.pj.th) >= 0 ? 1 : -1); _qq.setFromAxisAngle(_ax, r); _b.set(cam.position.x - c.x, cam.position.y - y, cam.position.z - c.z).applyQuaternion(_qq); cam.position.set(c.x + c.fox + _b.x, y + c.foy + _b.y, c.z + c.foz + _b.z); cam.quaternion.premultiply(_qq);
    },
    /* le panneau de l'idée, en haut de l'écran */
    ecran(G, id, R, I, E2) {
      let el = $('ideeHud'); const p = G.player, on = !!(id && R.hud && p.fun && G.race.state === 'green' && !p.finished && !p.out); if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'ideeHud'; el.innerHTML = '<small></small><b></b><span></span><i><u></u></i>'; document.body.appendChild(el); }
      if (!on) { if (el._k) { el._k = ''; el.className = ''; } return; } const h = R.hud(p, E2), g = h.g == null ? -1 : Math.round(clamp(h.g, 0, 1) * 50), k = h.n + '|' + h.v + '|' + h.s + '|' + g + '|' + h.col + '|' + (h.hot ? 1 : 0); if (el._k === k) return; el._k = k; el.className = 'on' + (h.hot ? ' hot' : '') + (g < 0 ? ' ng' : ''); el.style.setProperty('--ic', h.col);
      el.children[0].textContent = h.raw ? h.n : T(h.n); el.children[1].textContent = h.v; el.children[2].textContent = h.s; if (g >= 0) el.children[3].firstChild.style.width = g * 2 + '%';
    }
  });
})();

Object.assign(I18N.en, {
  'Série perdue': 'Streak lost', 'Virage propre × {n}': 'Clean corner × {n}', 'SÉRIE': 'STREAK', 'Turbo maximum': 'Maximum turbo', 'Prochain turbo : {n} s': 'Next turbo: {n} s', 'Grand saut : turbo !': 'Big jump: turbo!', 'ÉTAGE': 'LEVEL', 'Turbos et boîtes sont ici': 'Turbos and boxes are up here', 'Prends une rampe jaune': 'Take a yellow ramp',
  'LA TÊTE EN BAS': 'UPSIDE DOWN', 'Au plafond, ton pouvoir se remplit plus vite': 'On the ceiling your power fills faster', 'Batterie : {n} %': 'Battery: {n}%', 'BATTERIE': 'BATTERY', 'Vite, un arc bleu !': 'Quick, a blue arch!', 'Plus elle est pleine, plus tu vas vite': 'The fuller it is, the faster you go', 'HAUTEUR': 'HEIGHT', 'Plonge !': 'Dive!', 'Monte à l\'extérieur, puis plonge': 'Climb on the outside, then dive',
  '+{n} : pris à {x}': '+{n}: taken from {x}', '{x} te prend {n} point(s)': '{x} takes {n} point(s) from you', 'TES POINTS': 'YOUR POINTS', 'Fonce : le plus rapide vole. En turbo, c\'est double.': 'Ram them: the faster car steals. Double with a turbo.', 'Enchaîné × {n}': 'Linked × {n}', 'GLISSADE': 'SLIDE', 'Tiens-la longtemps, puis lâche le frein': 'Hold it, then release the brake', 'Turbo de {n} s': '{n} s turbo',
  'Départ': 'Start', 'Tout le monde part groupé': 'Everyone starts together', 'Heure de pointe': 'Rush hour', 'Tout le monde accélère': 'Everyone speeds up', 'La nuit': 'Night', 'Les tapis donnent des turbos deux fois plus longs': 'Pads give turbos twice as long', 'Minuit': 'Midnight', 'La Lune est pleine : presque plus de poids': 'Full moon: almost no weight', 'Les fantômes': 'The ghosts', 'Trois heures du matin : on passe à travers les autres': 'Three in the morning: you drive through the others',
  'Pluie de boîtes': 'Raining boxes', 'Les boîtes reviennent tout de suite': 'Boxes come straight back', 'Heure folle': 'Crazy hour', 'Une vitesse absurde': 'An absurd speed', 'Dernier relais': 'Last stint', 'Ceux de derrière reçoivent des turbos': 'Those at the back get turbos', 'Voiture réparée': 'Car repaired', 'Coup de pouce': 'A little push', 'Voiture usée : passe sur la bande verte': 'Worn car: drive on the green strip', 'État de la voiture': 'Car condition',
  'TON PÔLE': 'YOUR POLE', 'ROUGE': 'RED', 'BLEU': 'BLUE', 'Aspiré !': 'Pulled along!', 'Même couleur : change de pôle !': 'Same colour: flip your pole!', 'Cherche un rail bleu': 'Look for a blue rail', 'Cherche un rail rouge': 'Look for a red rail', 'Train de {n} voitures': '{n}-car train', 'TON TRAIN': 'YOUR TRAIN', 'Vitesse : +{n} %': 'Speed: +{n}%', 'Colle-toi derrière quelqu\'un': 'Get right behind someone',
  'Benne pleine': 'Bed full', 'Caisses : {n} sur 5': 'Crates: {n} of 5', 'Une caisse est tombée !': 'A crate fell off!', 'DANS LA BENNE': 'IN THE BED', 'Largue une caisse : elle te donne un petit turbo': 'Drop a crate: it gives you a small turbo', 'Passe dans les boîtes': 'Drive through the boxes', 'Tu as la couronne : fuis !': 'You have the crown: run!', '{x} t\'a pris la couronne !': '{x} took your crown!', '{x} a la couronne': '{x} has the crown', 'COURONNE': 'CROWN', 'Elle est à toi : évite tout le monde': 'It is yours: avoid everyone', 'Elle est par terre : fonce !': 'It is on the ground: go!', '{x} la porte : touche-le': '{x} has it: touch them',
  'Une pièce est tombée !': 'A part fell off!', 'Pièce remontée, il en manque {n}': 'Part back on, {n} missing', 'Voiture complète': 'Car complete', 'PIÈCES': 'PARTS', 'Ramasse des pièces pour repartir plus vite': 'Pick up parts to go faster', 'Évite les chocs': 'Avoid knocks', '{n} s en l\'air': '{n} s in the air', 'EN L\'AIR': 'AIR TIME', 'Ton plus long saut : {n} s': 'Your longest jump: {n} s', 'Rafale !': 'Gust!', 'VENT': 'WIND', 'Dans le dos : +{n} %': 'Tailwind: +{n}%', 'De face : {n} %': 'Headwind: {n}%', 'De côté': 'Crosswind',
  'Réservoir plein': 'Tank full', 'Plus de boue : trouve une flaque': 'No mud left: find a puddle', 'TA SURFACE': 'YOUR AREA', 'Réservoir de boue': 'Mud tank', 'Trop haut : retourné !': 'Too high: flipped!', 'Roues levées : +{n}': 'Wheels up: +{n}', 'ROUES LEVÉES': 'WHEELS UP', 'Lâche le frein !': 'Release the brake!', 'Tiens l\'équilibre': 'Keep the balance', 'En ligne droite, tiens le frein': 'On a straight, hold the brake', 'Dans le trou !': 'In the hole!', 'Dans le trou : +3': 'In the hole: +3', 'Pousse les autres dans les trous : +3': 'Knock the others into the holes: +3',
  'Trois nouvelles trappes !': 'Three new hatches!', 'Passage secret !': 'Secret passage!', 'TRAPPE DANS': 'HATCH IN', 'Passages trouvés : {n}': 'Passages found: {n}', 'Ta couleur : tu vas plus vite': 'Your colour: you go faster', 'Couleur d\'un autre : tu ralentis': 'Someone else\'s colour: you slow down', 'Dérape pour peindre': 'Drift to paint', 'Camion bousculé : +3': 'Truck knocked: +3', 'RENVERSÉ': 'KNOCKED OVER', 'Cône 1, canard 4, piano 6, caravane 12': 'Cone 1, duck 4, piano 6, caravan 12',
  'Écrasé : +{n}': 'Crushed: +{n}', 'Écrasé en retombant : +{n}': 'Crushed on landing: +{n}', 'ÉCRASÉ': 'CRUSHED', 'En retombant d\'un saut, ça compte double': 'Landing from a jump counts double', 'Le cercle a bougé !': 'The circle moved!', 'ROI DE L\'ARÈNE': 'KING OF THE ARENA', 'Seul dans le cercle : +3': 'Alone in the circle: +3', 'Roi, mais disputé : +1': 'King, but contested: +1', 'Un autre est plus près du centre': 'Someone is closer to the centre', 'Va dans le cercle': 'Get into the circle', 'Un nain ! -15': 'A gnome! -15', 'HERBE TONDUE': 'GRASS MOWN', 'Les bandes claires sont déjà tondues. Évite les nains.': 'Light stripes are already mown. Avoid the gnomes.'
});

'use strict';
/* =====================================================================
   05sh. LIEUX FOUS : le décor des circuits du fun (docs/CIRCUITS-FUN.md)
   Chargé à la demande (00a-paquets.js, paquet « fous »). La piste, ses bords et ses pièges sont bâtis ici pour tous ; chaque lieu n'écrit que son décor :
   LIEU[id](c), avec c.put, c.put3, c.glow (pose une forme), c.at (un point de la route), c.libre (loin de toute piste), c.bouge (ce qui s'anime).
   Repère du décor : x et z du tracé, centré sur le circuit. Tout peut être peint en couleurs vives : ici, rien n'imite un vrai lieu de course.
   ===================================================================== */
const LieuxFous = (() => {
  const C = (h) => rgb(h), UP = [0, 1, 0], BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 20), CYL6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), CONE = new THREE.ConeGeometry(0.5, 1, 18), SPH = new THREE.SphereGeometry(0.5, 20, 14), TORE = new THREE.TorusGeometry(0.5, 0.16, 8, 24), ICO = new THREE.IcosahedronGeometry(0.5, 1), ICO0 = new THREE.IcosahedronGeometry(0.5, 0), SPH8 = new THREE.SphereGeometry(0.5, 10, 7), CYL8 = new THREE.CylinderGeometry(0.5, 0.5, 1, 7);
  const WH = C(0xf4f6f8), NO = C(0x14181f);
  let bouge = [], pieges = [], cases = [];          // ce qui s'anime : fonctions (temps, pas)
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Z = new THREE.Vector3();
  const mats = () => ({ sol: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), lam: new THREE.MeshLambertMaterial({ vertexColors: true }), vif: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }) });
  /* lumière peinte : le dessous et les côtés un peu plus sombres, sans calcul de plus */
  const teinte = (col) => (x, y, z, nx, ny) => { const k = 0.86 + 0.14 * ny; return [col[0] * k, col[1] * k, col[2] * k]; };

  function contexte(parent, LV) {
    const d = Track.def, B = new GeoBuilder(), D = new GeoBuilder(), G = new GeoBuilder(), f = {}, P = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let s = 0; s < Track.total; s += 2) { const p = Fou.at(s, 0, 0); Track.frame(s, f); P.push([f.x, f.z, p[1], p[0], p[2]]); x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); z0 = Math.min(z0, f.z); z1 = Math.max(z1, f.z); }
    const libre = (x, z, r) => { const q = (Track.HW + 2.5 + r) ** 2; for (const p of P) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < q || (p[3] - x) ** 2 + (p[4] - z) ** 2 < q) return false; return true; };
    /* un petit objet n'a pas besoin de toutes ses facettes */
    const leger = (g, x, y, z) => { const m = Math.max(x, y, z); return g === SPH ? (m < 1.6 ? ICO0 : m < 5 || LV < 1 && m < 14 ? SPH8 : g) : g === ICO ? (m < 2.6 ? ICO0 : g) : g === CYL ? (Math.max(x, z) < 2.2 || LV < 1 && Math.max(x, z) < 8 ? CYL8 : g) : g; };
    const put = (g, x, y, z, sx, sy, sz, rot, col, b) => { Q.setFromEuler(E.set(0, rot || 0, 0)); M.compose(V.set(x, y, z), Q, Z.set(sx, sy, sz)); (b || D).addGeo(leger(g, sx, sy, sz), M, typeof col === 'function' ? col : teinte(col), 0); };
    const put3 = (g, x, y, z, sx, sy, sz, rx, ry, rz, col, b) => { Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')); M.compose(V.set(x, y, z), Q, Z.set(sx, sy, sz)); (b || D).addGeo(leger(g, sx, sy, sz), M, typeof col === 'function' ? col : teinte(col), 0); };
    /* de a à b : une barre ronde (ou l'objet g, debout) de largeur w */
    const barre = (a, b, w, col, g, bb) => { V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = V.length(); Q.setFromUnitVectors(UPV, V.normalize()); M.compose(V.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, Z.set(w, L, w)); (bb || D).addGeo(g || (w < 2.5 ? CYL8 : CYL), M, teinte(col), 0); };
    const glow = (g, x, y, z, sx, sy, sz, rot, col) => put(g, x, y, z, sx, sy, sz, rot, () => col, G);
    const bloc = (x, y, z, r, s, c1, c2) => { put(BOX, x, y + s / 2, z, s, s, s, r, c1); if (LV >= 1) for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const ux = Math.cos(r) * a + Math.sin(r) * b, uz = -Math.sin(r) * a + Math.cos(r) * b; put(BOX, x + ux * s / 2, y + s / 2, z + uz * s / 2, a ? 0.06 * s : 0.62 * s, 0.62 * s, a ? 0.62 * s : 0.06 * s, r, c2); } };          // cube de bois, une face peinte de chaque côté
    return { d, LV, B, D, G, parent, put, put3, glow, barre, bloc, libre, P, at: Fou.at, haut: Fou.haut, x0, x1, z0, z1, rnd: hash2, C, BOX, CYL, CYL6, CONE, SPH, TORE, ICO, bouge: (fn) => bouge.push(fn), mob, dome, sol, guirlande };
    /* un objet à part, qu'on peut faire bouger : fn(m) le dessine autour de l'origine (m.put, m.put3, m.barre, m.glow, m.glow3) */
    function mob(fn, x, y, z, ry) {
      const A = new GeoBuilder(), L = new GeoBuilder(), g = new THREE.Group(); fn({ put: (a, x, y, z, sx, sy, sz, r, col) => put(a, x, y, z, sx, sy, sz, r, col, A), put3: (a, x, y, z, sx, sy, sz, rx, ry, rz, col) => put3(a, x, y, z, sx, sy, sz, rx, ry, rz, col, A), glow: (a, x, y, z, sx, sy, sz, r, col) => put(a, x, y, z, sx, sy, sz, r, () => col, L), barre: (a, b, w, col, q) => barre(a, b, w, col, q, A), B: A });
      for (const [b, mt] of [[A, LMOB], [L, VMOB]]) if (b.p.length) g.add(new THREE.Mesh(b.build(), mt)); g.position.set(x || 0, y || 0, z || 0); g.rotation.y = ry || 0; g.traverse((o) => { o.userData.plain = o.userData.noLift = true; }); parent.add(g); return g;
    }
    /* ciel peint : du haut vers l'horizon, puis sous l'horizon ; étoiles */
    function dome(haut, bas, dessous, n, taille) {
      const g = new THREE.SphereGeometry(760, 24, 16), p = g.attributes.position, K = [haut, bas, dessous == null ? bas : dessous].map((h) => C(h).map(lin)), col = []; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 760, a = K[t > 0 ? 0 : 2], k = Math.pow(Math.abs(t), 0.6); for (let j = 0; j < 3; j++) col.push(K[1][j] + (a[j] - K[1][j]) * k); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.BackSide, depthWrite: false })); m.renderOrder = -5; m.userData.plain = m.userData.ciel = true; parent.add(m);
      if (n) { const q = []; for (let i = 0; i < n; i++) { const a = hash2(i, 5) * TAU, h = dessous == null ? hash2(i, 9) * 0.95 : hash2(i, 9) * 1.9 - 0.95, r = Math.sqrt(1 - h * h) * 740; q.push(Math.cos(a) * r, h * 740, Math.sin(a) * r); } const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); const e = new THREE.Points(s, new THREE.PointsMaterial({ color: 0xffffff, size: taille || 2.2, sizeAttenuation: false, fog: false })); e.userData.plain = e.userData.ciel = true; parent.add(e); }
    }
    /* un grand sol en carreaux irréguliers, à la hauteur y ; R : rayon */
    function sol(y, c1, c2, R, pas) { const a = C(c1), b = C(c2), p = pas || 24; for (let x = -R; x < R; x += p) for (let z = -R; z < R; z += p) { const q = Math.hypot(x + p / 2, z + p / 2); if (q > R) continue; const k = hash2(x, z); D.quad([x, y, z], [x + p, y, z], [x + p, y, z + p], [x, y, z + p], [0, 1, 2].map((j) => lerp(a[j], b[j], k)), UP); } }
    /* ampoules pendues de a à b */
    function guirlande(a, b, n, cols, creux) { for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(a[1], b[1], t) - (creux == null ? 3 : creux) * 4 * t * (1 - t); glow(ICO, lerp(a[0], b[0], t), y, lerp(a[2], b[2], t), 0.9, 0.9, 0.9, 0, cols[i % cols.length]); } }
  }
  const LMOB = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), VMOB = new THREE.MeshBasicMaterial({ vertexColors: true });
  const UPV = new THREE.Vector3(0, 1, 0);

  function world(parent) {
    bouge = []; pieges = []; cases = []; const LV = Game.worldLevel = Game.sceneryLevel ? Game.sceneryLevel() : 2, d = Track.def, m = mats(); Arbres.reset(); Cones.reset(); Paille.reset(LV); PitPaint.reset(); Barriers.build(PitLayout.want.disc); CROWD_GRP = null;
    const c = contexte(parent, LV), st = Object.assign({ bord: [0xf4f6f8, 0xff5c8a], ligne: 0xf4f6f8, rail: 0.75, dessous: 0x3a3f48 }, STYLE[d.id]); piste(c, st); tremplins(c, st); tapis(c); LIEU[d.id](c); pieges_(c);
    { const g = new THREE.Group(), DB = new GeoBuilder(); Depart.build(DB, g, LV); if (DB.p.length) g.add(new THREE.Mesh(DB.build(), m.lam)); g.position.y = Track.elevAt(0); g.traverse((o) => { o.userData.plain = true; }); parent.add(g); }
    const add = (b, mat, o) => { if (!b.p.length) return; for (const g of b.buildChunks(70)) { const q = new THREE.Mesh(g, mat); q.userData.noLift = q.userData.plain = true; if (o) q.userData.ceilOff = true; q.receiveShadow = mat !== m.vif; parent.add(q); } };
    add(c.B, m.sol, 1); add(c.D, m.lam); add(c.G, m.vif); parent.traverse((o) => { o.userData.noLift = true; });
    return { world: parent };
  }

  /* ---------- la route : elle suit les loopings (Fou.at) ; ses bords, sa ligne de départ ---------- */
  function piste(c, st) {
    const { B, LV } = c, T = Track.total, N = Math.round(T / (LV < 1 ? 3 : 2)), ds = T / N, HW = Track.HW, A = c.d.asph.map(C), BO = st.bord.map(C), LI = C(st.ligne), DE = C(st.dessous), VO = (st.voies || []).map(C), W = HW + 1.18, hr = st.rail;
    const quad = (i, l0, h0, l1, h1, col, hint) => { const s0 = i * ds, s1 = (i + 1) * ds; B.quad(c.at(s0, l0, h0), c.at(s0, l1, h1), c.at(s1, l1, h1), c.at(s1, l0, h0), col, hint); };
    const vers = (n, l) => [n[0], n[1], n[2]];
    for (let i = 0; i < N; i++) {
      const s = (i + 0.5) * ds, z = Fou.zone(s), n = c.haut(s, 0), tr = Fou.trouA(s, 0.01) || Fou.trouA(s, -0.01); if (!Fou.ouvreVide(s)) {
        const k = st.carreau ? ((i / st.carreau) | 0) & 1 : ((i / 6) | 0) & 1, nb = st.voies ? 2 * VO.length : z ? 6 : 4;
        for (let j = 0; j < nb; j++) { const a = -W + 2 * W * j / nb, b = a + 2 * W / nb, h = tr && Fou.trouA(s, (a + b) / 2), col = st.voies ? VO[j % VO.length] : st.damier ? A[(j + k) & 1] : A[k]; if (n[1] < 0.3 && !h) { const q = 1 + 1.1 * (0.3 - n[1]); quad(i, a, 0, b, 0, col.map((v) => Math.min(1, v * q)), n); continue; } if (!h) { quad(i, a, 0, b, 0, col, n); continue; } if (!h.q.tour && !h.q.per) continue; const K = h.K = h.K || new GeoBuilder(), s0 = i * ds, s1 = s0 + ds, cc = h.q.per ? C(k ? 0xff4fd8 : 0x3ff0ff) : col.map((v) => v * 0.9), d2 = DE.map((v) => v * 0.9); K.quad(c.at(s0, a, 0), c.at(s0, b, 0), c.at(s1, b, 0), c.at(s1, a, 0), cc, n); K.quad(c.at(s0, a, -0.7), c.at(s0, b, -0.7), c.at(s1, b, -0.7), c.at(s1, a, -0.7), d2, n.map((v) => -v)); for (const e of [a, b]) K.quad(c.at(s0, e, -0.7), c.at(s0, e, 0), c.at(s1, e, 0), c.at(s1, e, -0.7), d2); }
        for (const e of [-1, 1]) if (!(tr && Fou.trouA(s, e * (HW - 0.2)))) quad(i, e * (HW - 0.35), 0.02, e * (HW - 0.1), 0.02, n[1] < 0.3 ? LI.map((v) => Math.min(1, v * 1.9)) : LI, n);
        if (st.milieu && !tr && i % 4 < 2) quad(i, -0.15, 0.02, 0.15, 0.02, LI, n);
        if ((z || st.epais) && !tr) { const ep = st.epais || 0.5; for (let j = 0; j < nb; j++) quad(i, (-W - 0.3) * (1 - 2 * j / nb), -ep, (-W - 0.3) * (1 - 2 * (j + 1) / nb), -ep, DE, n.map((v) => -v)); for (const e of [-1, 1]) quad(i, e * (W + 0.3), -ep, e * (W + 0.3), 0, DE); }
      }
      /* bords : une lisse basse, deux couleurs */
      for (const e of [-1, 1]) { const sl = Track.wrap(s), lim = e < 0 ? -Barriers.outer(sl) : Barriers.inner(sl), w = Math.min(lim, HW + 9); if (Fou.ouverture(s, e) || Fou.ouvreVide(s)) continue; const col = BO[(i >> 1) & 1]; quad(i, e * w, 0, e * w, hr, col); quad(i, e * w, hr, e * (w + 0.5), hr, col.map((v) => Math.min(1, v * 1.08)), n); quad(i, e * (w + 0.5), -0.2, e * (w + 0.5), hr, col.map((v) => v * 0.8)); if (w > W + 0.1) quad(i, e * W, 0, e * w, 0, A[1].map((v) => v * 0.9), n); }
    }
    /* chaque vide : une bande rayée juste avant ; les morceaux qui tombent ou clignotent sont des objets à part */
    for (const h of Fou.trous) { const n = 8, a = Math.max(-W, h.lo), b = Math.min(W, h.hi), w = (b - a) / n; if (!h.q.per) for (let j = 0; j < n; j++) B.quad(c.at(h.s0 - 2.2, a + j * w, 0.03), c.at(h.s0 - 2.2, a + (j + 1) * w, 0.03), c.at(h.s0 - 0.9, a + (j + 1) * w, 0.03), c.at(h.s0 - 0.9, a + j * w, 0.03), j & 1 ? NO : C(0xffd23f), c.haut(h.s0, 0));
      if (!h.K) continue; const m = new THREE.Mesh(h.K.build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); h.K = null; if (h.q.per) m.material = VMOB; m.userData.plain = m.userData.noLift = m.userData.piege = true; c.parent.add(m); cases.push({ h, m, t: -1 }); }
    { const n = 10, cw = 2 * HW / n; for (let a = 0; a < n; a++) for (let r = 0; r < 3; r++) { const s0 = -1.2 + r * 0.8, l = -HW + a * cw; B.quad(c.at(s0, l, 0.03), c.at(s0, l + cw, 0.03), c.at(s0 + 0.8, l + cw, 0.03), c.at(s0 + 0.8, l, 0.03), (a + r) & 1 ? NO : WH, UP); } }
  }
  /* flèches au sol avant chaque grand saut */
  function tremplins(c) { for (const q of Fou.sauts) for (let k = 0; k < 3; k++) { const s = q.s - 7 - k * 6; for (const e of [-1, 1]) c.B.quad(c.at(s, 0, 0.03), c.at(s - 2.4, e * 2.6, 0.03), c.at(s - 0.9, e * 2.6, 0.03), c.at(s + 1.5, 0, 0.03), C(0xffd23f), c.haut(s, 0)); } }

  /* tapis roulants : des chevrons qui défilent dans le sens où ils poussent */
  function tapis(c) {
    for (const q of Fou.tapis) {
      const K = new GeoBuilder(), x = q.q.x || 0, v = q.q.v || 0, lg = Math.abs(x) > Math.abs(v), HW = Track.HW - 0.5, s1 = q.s0 + q.len, CO = C(lg ? 0x3ff0ff : 0x7cfc00), FO = C(0x2b2f3a), P = (s, l, h) => c.at(s, l, h); for (let s = q.s0; s < s1 - 0.1; s += 2) c.B.quad(P(s, -HW, 0.015), P(s, HW, 0.015), P(Math.min(s1, s + 2), HW, 0.015), P(Math.min(s1, s + 2), -HW, 0.015), FO, UP);
      if (lg) { const e = Math.sign(x); for (let s = q.s0 + 2; s < s1 - 2; s += 5) for (let l = -HW + 1; l < HW - 2.4; l += 3.2) for (const f of [-1, 1]) K.quad(P(s, l + e * 0.9, 0.03), P(s + f * 1.5, l - e * 0.5, 0.03), P(s + f * 1.5, l, 0.03), P(s, l + e * 1.4, 0.03), CO, UP); }
      else { const e = Math.sign(v); for (let s = q.s0 + 2; s < s1 - 4; s += 4) for (const l of [-HW * 0.55, 0, HW * 0.55]) for (const f of [-1, 1]) K.quad(P(s + e * 0.9, l, 0.03), P(s - e * 0.5, l + f * 1.5, 0.03), P(s, l + f * 1.5, 0.03), P(s + e * 1.4, l, 0.03), CO, UP); }
      const m = new THREE.Mesh(K.build(), VMOB), g = Track.frame(Track.wrap(q.s0 + q.len / 2), {}), dx = lg ? g.lx : Math.sin(g.th), dz = lg ? g.lz : Math.cos(g.th), pas = lg ? 3.2 : 4, w = lg ? x : v; m.userData.plain = m.userData.noLift = true; c.parent.add(m); bouge.push((t) => { const d = (((t * w) % pas) + pas) % pas; m.position.set(dx * d, 0, dz * d); });
    }
  }

  /* ---------- pièges : un objet THREE par piège, placé à chaque image d'après PIEGES[k].ou ---------- */
  const o = { lat: 0, h: 0, s: 0, on: false, tour: 0 };
  function pieges_(c) { for (const b of Fou.pieges) { const g = (FORME[b.q.forme] || FORME[b.q.k])(c, b); g.traverse((x) => { x.userData.plain = x.userData.noLift = x.userData.ceilOff = x.userData.piege = true; }); c.parent.add(g); pieges.push([b, g]); } }
  const maille = (fn, mat) => { const D = new GeoBuilder(), c = { put: (g, x, y, z, sx, sy, sz, r, col) => { Q.setFromEuler(E.set(0, r || 0, 0)); M.compose(V.set(x, y, z), Q, Z.set(sx, sy, sz)); D.addGeo(g, M, typeof col === 'function' ? col : teinte(col), 0); }, put3: (g, x, y, z, sx, sy, sz, a, b, r, col) => { Q.setFromEuler(E.set(a, b, r, 'YXZ')); M.compose(V.set(x, y, z), Q, Z.set(sx, sy, sz)); D.addGeo(g, M, typeof col === 'function' ? col : teinte(col), 0); } }; fn(c); return new THREE.Mesh(D.build(), mat || new THREE.MeshLambertMaterial({ vertexColors: true })); };
  const FORME = {
    ballon: (c, b) => { const g = new THREE.SphereGeometry(2.3, 24, 16), P = g.attributes.position, K = [0xe63946, 0xf4f6f8, 0x2f6fd6, 0xffd23f].map((h) => C(h).map(lin)), col = []; const h = g.toNonIndexed(), p = h.attributes.position; for (let i = 0; i < p.count; i += 3) { const a = Math.atan2(p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2), p.getX(i) + p.getX(i + 1) + p.getX(i + 2)), q = K[Math.floor((a / TAU + 0.5) * 8) % 4]; for (let j = 0; j < 3; j++) col.push(...q); } h.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); h.computeVertexNormals(); return new THREE.Mesh(h, new THREE.MeshLambertMaterial({ vertexColors: true })); }
  };
  const fr = {};
  function anime(G, dt) {
    if (!Fou.on()) return; const t = G.time; for (const [b, g] of pieges) { b.k.ou(b.q, t, o); const s = Track.wrap(b.s + o.s), p = Fou.at(s, o.lat, o.h); Track.frame(s, fr); g.position.set(p[0], p[1], p[2]); g.rotation.set(0, fr.th, 0); if (g.userData.joue) g.userData.joue(g, o, b.q, t); else if (o.tour) g.rotateZ(o.tour); }
    for (const q of cases) { const ou = Fou.ouvert(q.h), m = q.m; if (q.h.q.per) { const u = ((t / q.h.q.per + (q.h.q.ph || 0)) % 1); m.visible = !ou && !(u > 0.82 && ((t * 9) | 0) & 1); continue; } if (!ou) { q.t = -1; m.visible = true; m.position.y = Fou.mene === q.h.q.tour - 1 ? 0.07 * Math.sin(t * 31) * Math.max(0, Math.sin(t * 1.7)) : 0; m.rotation.set(0, 0, 0); } else { if (q.t < 0) q.t = t; const d = t - q.t; m.position.y = -7 * d * d; m.visible = d < 4; } }          // la piste tremble un tour avant, puis s'effondre
    for (const f of bouge) f(t, dt);
  }

  /* ---------- couleurs de la route de chaque lieu ---------- */
  const STYLE = { chambre: { bord: [0xffffff, 0xf07a1c], ligne: 0xffe9c9, dessous: 0xb8560f, epais: 0.5, rail: 0.9 } };

  /* ---------- les lieux ---------- */
  const LIEU = {
    chambre(c) {
      const { put, put3, glow, barre, bloc, rnd, LV } = c, X0 = -195, X1 = 195, Z0 = -150, Z1 = 145, H = 118;
      const MUR = C(0x9cc9e8), MUR2 = C(0x8fbfe0), PL = C(0xf6f3ea), BOIS = C(0xc98f55), BOIS2 = C(0xb97f48), VIF = [0xe63946, 0xffd23f, 0x2f9e6e, 0x2f6fd6, 0xff8fb3, 0x8b5cf6, 0xff8c2e].map(C);
      /* parquet : des lames larges comme une route */
      for (let z = Z0, i = 0; z < Z1; z += 13, i++) for (let x = X0 - rnd(i, 1) * 60; x < X1; x += 78) { const a = Math.max(X0, x), b = Math.min(X1, x + 78); if (b > a) { const k = 0.86 + 0.16 * rnd(i, Math.round(x)); c.D.quad([a, -0.55, z], [b, -0.55, z], [b, -0.55, Math.min(Z1, z + 12.7)], [a, -0.55, Math.min(Z1, z + 12.7)], (i & 1 ? BOIS : BOIS2).map((v) => v * k), UP); } }
      c.D.quad([X0, -0.7, Z0], [X1, -0.7, Z0], [X1, -0.7, Z1], [X0, -0.7, Z1], C(0x5d3c20), UP);
      /* murs à rayures, plinthe, plafond */
      const pan = (ax, az, bx, bz, n) => { const L = Math.hypot(bx - ax, bz - az), k = Math.round(L / 15); for (let i = 0; i < k; i++) { const p = (t) => [ax + (bx - ax) * t / k, az + (bz - az) * t / k], a = p(i), b = p(i + 1); c.D.quad([a[0], 9, a[1]], [a[0], H, a[1]], [b[0], H, b[1]], [b[0], 9, b[1]], i & 1 ? MUR : MUR2, n); c.D.quad([a[0] + n[0], -1, a[1] + n[2]], [a[0] + n[0], 9, a[1] + n[2]], [b[0] + n[0], 9, b[1] + n[2]], [b[0] + n[0], -1, b[1] + n[2]], PL, n); } c.D.quad([ax, 9, az], [ax + n[0], 9, az + n[2]], [bx + n[0], 9, bz + n[2]], [bx, 9, bz], PL, UP); };
      pan(X0, Z0, X1, Z0, [0, 0, 1]); pan(X0, Z1, X1, Z1, [0, 0, -1]); pan(X0, Z0, X0, Z1, [1, 0, 0]); pan(X1, Z0, X1, Z1, [-1, 0, 0]); c.D.quad([X0, H, Z0], [X1, H, Z0], [X1, H, Z1], [X0, H, Z1], C(0xf3f6f8), [0, -1, 0]);
      for (let k = 0; k < (LV < 1 ? 20 : 46); k++) { const x = X0 + 15 + rnd(k, 71) * 360, z = Z0 + 15 + rnd(k, 73) * 265, r = 1.2 + rnd(k, 75) * 1.6; for (const a of [0, 1, 2]) put3(BOX, x, H - 0.3, z, r * 0.45, 0.1, r * 2, 0, a * Math.PI / 3, 0, () => C(0xffe98a), c.G); }          // étoiles collées au plafond
      /* fenêtre et rideaux, au fond */
      { const z = Z0 + 0.6, x = 70; glow(BOX, x, 66, z, 74, 62, 0.6, 0, C(0xd8f0ff)); glow(SPH, x + 20, 82, z + 0.5, 11, 11, 0.6, 0, C(0xfff3b0)); for (const [a, w] of [[-14, 20], [12, 15], [-4, 13]]) glow(SPH, x + a, 60 + a * 0.5, z + 0.6, w, 7, 0.8, 0, WH); for (const e of [-37, 0, 37]) put(BOX, x + e, 66, z + 1, 2.4, 66, 1.6, 0, PL); for (const e of [-32, 0, 32]) put(BOX, x, 66 + e, z + 1, 78, 2.4, 1.6, 0, PL);
        for (const e of [-1, 1]) for (let k = 0; k < 8; k++) put(CYL, x + e * (41 + k * 3.1), 58, z + 3.5 + (k & 1), 4, 84, 4, 0, VIF[k & 1 ? 6 : 1].map((v) => v * 0.95)); put3(CYL, x, 101, z + 4, 1.6, 140, 1.6, 0, 0, Math.PI / 2, BOIS); }
      /* le lit : la piste passe deux fois dessous */
      { const x0 = -126, x1 = -36, z0 = -50, z1 = 47, y = 15, CO = C(0x3b6fd1), CO2 = C(0xffffff); for (const x of [x0 + 4, x1 - 4]) for (const z of [z0 + 3.2, z1 - 3.2]) put(BOX, x, y / 2, z, 6, y, 5.2, 0, BOIS2); put(BOX, (x0 + x1) / 2, y + 2, (z0 + z1) / 2, x1 - x0, 4, z1 - z0, 0, BOIS); put(BOX, (x0 + x1) / 2, y + 9, (z0 + z1) / 2, x1 - x0 - 3, 11, z1 - z0 - 3, 0, CO2);
        put(BOX, x0 - 1.5, 38, (z0 + z1) / 2, 4, 46, z1 - z0 + 2, 0, BOIS2); put(BOX, x1 + 1, 18, (z0 + z1) / 2, 3.4, 22, z1 - z0 + 2, 0, BOIS2);
        for (let k = 0; k < 8; k++) put(BOX, x0 + 41 + k * 6.2, y + 15.4, (z0 + z1) / 2, 6.2, 2.6, z1 - z0 + 1, 0, k & 1 ? CO : C(0xffd23f)); for (const e of [-1, 1]) for (let k = 0; k < 8; k++) put(BOX, x0 + 41 + k * 6.2, y + 7.5 + (k % 3), (z0 + z1) / 2 + e * ((z1 - z0) / 2 + 0.4), 6.2, 17, 1, 0, k & 1 ? CO : C(0xffd23f));
        for (const z of [-26, 22]) put(SPH, x0 + 17, y + 19, z, 27, 12, 40, 0, C(0xfdf6e3)); }
      /* l'ours en peluche, assis au milieu du circuit, et sa montagne de cubes */
      { const x = 95, z = 12, BR = C(0xa9713f), BR2 = C(0xd9ab74); put(SPH, x, 15, z, 30, 32, 27, 0, BR); put(SPH, x - 8, 14, z, 20, 22, 20, 0, BR2); put(SPH, x - 2, 38, z, 25, 23, 25, 0, BR); put(SPH, x - 13, 35, z, 10, 9, 12, 0, BR2); put(SPH, x - 17.6, 37, z, 3, 2.6, 4, 0, NO); for (const e of [-1, 1]) { put(SPH, x, 49, z + e * 10, 8, 9, 8, 0, BR); put(SPH, x - 2.6, 49, z + e * 10, 5, 6, 5.5, 0, BR2); put(SPH, x - 12, 41.5, z + e * 5, 2.4, 2.8, 2.4, 0, NO); put3(SPH, x - 9, 20, z + e * 17, 11, 22, 11, 0, 0, -0.9, BR); put3(SPH, x - 15, 6, z + e * 10, 25, 12, 12, 0, e * 0.3, 0, BR); put(SPH, x - 27, 7, z + e * 14, 3, 9, 9, 0, BR2); } put(SPH, x - 12, 25, z, 4, 6, 14, 0, VIF[0]); }
      for (const [x, z, n, r] of [[74, -52, 3, 0.3], [118, -48, 2, -0.2], [84, 62, 3, 0.15], [116, 58, 2, 0.5], [-70, 64, 2, 0.1], [-20, 70, 3, 0.4], [-165, 60, 3, 0.2], [170, 100, 3, 0.1], [172, -20, 2, 0.5], [165, -122, 3, -0.2], [-165, -20, 2, 0.3]]) { let k = Math.abs(Math.round(x * 3 + z)); for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) { const s = 9, a = (i - (n - j - 1) / 2) * (s + 0.8); bloc(x + Math.cos(r) * a, -0.5 + j * s, z - Math.sin(r) * a, r + (rnd(k, j) - 0.5) * 0.3, s, VIF[(k + i + j * 2 + 70) % 7], PL); k++; } }
      /* le looping : deux tours de cubes et une barre le tiennent */
      { const z = Fou.plis[0], s = z.s0 + z.len / 2, a = Fou.at(s, 0, 0), e = Track.HW + 2.2; for (const sd of [-1, 1]) { const p = Fou.at(s, sd * e, -0.8); for (let y = 0, k = 0; y < p[1] + 1; y += 7, k++) put(BOX, p[0], y + 3.5 - 0.5, p[2] + (p[2] > a[2] ? 12 : -12), 7, 6.9, 7, k * 0.02, VIF[(k * 2 + (sd > 0 ? 1 : 0)) % 7]); } const p = Fou.at(s, -e, 0), q = Fou.at(s, e, 0), u = p[2] < q[2] ? [p, q] : [q, p]; barre([p[0], p[1] + 2.6, u[0][2] - 15], [p[0], p[1] + 2.6, u[1][2] + 15], 2.4, VIF[1]); }
      /* crayons, règle, dominos, billes */
      const crayon = (x, z, r, col, L) => { const ux = Math.sin(r), uz = Math.cos(r); put3(CYL6, x, 1.5, z, 4, L, 4, Math.PI / 2, r, 0, col); put3(CONE, x + ux * (L / 2 + 2.6), 1.5, z + uz * (L / 2 + 2.6), 4, 5.2, 4, Math.PI / 2, r, 0, C(0xf0cf9a)); put3(CONE, x + ux * (L / 2 + 4.6), 1.5, z + uz * (L / 2 + 4.6), 1.3, 1.7, 1.3, Math.PI / 2, r, 0, col); put3(CYL, x - ux * (L / 2 + 1), 1.5, z - uz * (L / 2 + 1), 4, 2.6, 4, Math.PI / 2, r, 0, C(0xff9db0)); };
      crayon(-5, -118, 1.5, VIF[0], 52); crayon(70, -121, 1.66, VIF[3], 52); crayon(-95, -122, 1.45, VIF[2], 46); crayon(-172, 10, 0.1, VIF[5], 44); crayon(172, 50, 0.2, VIF[6], 44); crayon(0, 122, 1.52, VIF[1], 52);
      for (let k = 0; k < 9; k++) { const x = -60 + k * 5.5, z = 117; put3(BOX, x, 5.2, z, 1.9, 10.4, 5.4, 0, 0, k < 4 ? 0 : 0.0, WH); for (const y of [2.6, 7.8]) put(SPH, x - 0.95, y, z, 0.3, 1.3, 1.3, 0, NO); put(BOX, x - 0.95, 5.2, z, 0.2, 0.3, 4.4, 0, NO); }
      for (let k = 0; k < (LV < 1 ? 8 : 26); k++) { const x = X0 + 12 + rnd(k, 31) * 366, z = Z0 + 12 + rnd(k, 33) * 270, r = 1.8 + rnd(k, 35) * 2.2; if (c.libre(x, z, r) && !(x > 62 && x < 125 && z > -25 && z < 45) && !(x > -142 && x < -30 && z > -54 && z < 52)) put(SPH, x, r - 0.5, z, 2 * r, 2 * r, 2 * r, 0, VIF[k % 7]); }
      /* armoire, bureau et sa lampe, coffre à jouets, porte */
      put(BOX, -178, 44, 105, 30, 90, 62, 0, C(0xf3e3c8)); put(BOX, -162.6, 44, 90, 1, 82, 28, 0, C(0xeed3a9)); put(BOX, -162.6, 44, 120, 1, 82, 28, 0, C(0xeed3a9)); for (const z of [101, 109]) put(SPH, -161, 44, z, 3, 3, 3, 0, C(0x8b6b3c));
      for (const [x, z] of [[-60, -142], [0, -142]]) for (const e of [0, 1]) put(BOX, x, 21, z + e * 0, 4, 42, 4, 0, BOIS2); put(BOX, -30, 43, -134, 72, 4, 30, 0, BOIS); put(CYL, -52, 46, -136, 12, 2, 12, 0, VIF[0]); barre([-52, 46, -136], [-44, 66, -134], 1.4, VIF[0]); barre([-44, 66, -134], [-30, 74, -130], 1.4, VIF[0]); put3(CONE, -27, 72, -128, 15, 13, 15, 0.3, 0, 0.5, VIF[0]); glow(SPH, -26, 67, -126, 7, 6, 7, 0, C(0xfff3c4)); for (let k = 0; k < 7; k++) put(BOX, -20 + k * 3, 53 + (k % 3), -140, 2.6, 17 + 2 * (k % 3), 12, 0, VIF[k]);
      put(BOX, 150, 46, Z1 - 1, 54, 94, 2, 0, PL); put(BOX, 150, 46, Z1 - 2, 46, 86, 1.4, 0, C(0xe8dcc2)); put(SPH, 131, 44, Z1 - 4, 4, 4, 4, 0, C(0xd9b25a));
      for (const [x, y, w, h, col, k] of [[-60, 70, 40, 30, 0xff8fb3, 0], [-10, 76, 30, 40, 0x2f9e6e, 1], [50, 68, 44, 30, 0x8b5cf6, 2]]) { put(BOX, x, y, Z1 - 0.8, w, h, 1, 0, WH); put(BOX, x, y, Z1 - 1.5, w - 3, h - 3, 0.6, 0, C(col)); for (let j = 0; j < 5; j++) put(SPH, x - w * 0.3 + j * w * 0.15, y + Math.sin(j * 2 + k) * h * 0.25, Z1 - 2, w * 0.16, w * 0.16, 0.6, 0, VIF[(j + k) % 7]); }
      /* le tube en carton : il relie les deux longueurs sous le bord du lit */
      for (const p of Fou.passages) tube(c, p, 5.2, [C(0xc9a06a), C(0xb98e58)], [0.9, 0.62, 0.38]);
      /* un mobile qui tourne au-dessus de l'ours */
      { const g = maille((m) => { m.put3(CYL, 0, 0, 0, 1, 44, 1, 0, 0, Math.PI / 2, BOIS); m.put3(CYL, 0, 0, 0, 1, 44, 1, Math.PI / 2, 0, 0, BOIS); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, x = Math.cos(a) * 21, z = Math.sin(a) * 21; m.put(CYL, x, -7, z, 0.3, 14, 0.3, 0, WH); m.put(SPH, x, -16, z, 7, 7, 7, 0, VIF[k]); m.put(TORE, x, -16, z, 13, 13, 13, 0, VIF[k + 2]); } }); g.position.set(95, 92, 12); c.parent.add(g); g.userData.plain = true; c.bouge((t) => { g.rotation.y = t * 0.25; }); barre([95, 92, 12], [95, H, 12], 0.5, WH); }
    }
  };
  /* tube d'un passage secret : on voit la bouche depuis la route */
  function tube(c, p, r, cols, fond) {
    const n = 14, P = p.P, N = P.length, K = (i, k, R) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]), lx = -(b[1] - a[1]) / m, lz = (b[0] - a[0]) / m, t = k / n * TAU, y = lerp(p.y0, p.y1, i / (N - 1)); return [P[i][0] + lx * Math.cos(t) * R, y + R * 0.8 + Math.sin(t) * R, P[i][1] + lz * Math.cos(t) * R]; };
    const a = 5, b = N - 6; for (let i = a; i < b; i++) for (let k = 0; k < n; k++) { const q = [K(i, k, r), K(i, k + 1, r), K(i + 1, k + 1, r), K(i + 1, k, r)]; c.B.quad(...q, cols[(i >> 1) & 1]); }
    for (const [i, s] of [[a, 1], [b, -1]]) for (let k = 0; k < n; k++) c.B.quad(K(i, k, r), K(i, k + 1, r), K(i, k + 1, r + 0.5), K(i, k, r + 0.5), C(0xffd23f));
    for (const [g, cote] of [[p.sa, p.ca], [p.sb, p.cb]]) for (const e of [-1, 1]) { const q = Fou.at(g + e * (p.l / 2 + 0.4), cote * (Track.HW + 1.4), 0); c.put(c.CYL, q[0], q[1] + 1, q[2], 0.9, 2, 0.9, 0, C(0xffd23f)); }
  }
  return { world, anime, LIEU, STYLE, FORME, tube, maille, G: { C, UP, BOX, CYL, CYL6, CONE, SPH, TORE, ICO, WH, NO } };
})();

'use strict';
/* =====================================================================
   4j. BOTTES DE PAILLE (finitions, lot 6 ; docs/PUBLIC-ET-STANDS.md)
   Avant : des boîtes jaunes unies, posées en travers (le petit côté le long de la piste, donc des trous entre elles). Maintenant :
   - botte carrée (1,12 × 0,46 × 0,58 m) aux arêtes usées, brins de paille, deux ficelles, bouts coupés sur le dessus ;
   - botte ronde : filet autour, spirale sur les bouts ;
   - quelques brins tombés au pied (Haut et plus).
   Une image dessinée une seule fois, trois maillages en tout. En Bas et Ultra bas : de simples boîtes de couleur dans le décor fusionné.
   ===================================================================== */
const Paille = (() => {
  const BL = 1.12, BH = 0.46, BW = 0.58, W = 1024, H = 512, SIDE = [0, 0, 512, 210], TOP = [0, 256, 512, 256], END = [512, 0, 256, 210], NET = [768, 0, 256, 256], SPIR = [512, 256, 256, 256], BRINS = [768, 256, 256, 256];
  const STRAW = rgb(0xcdb06c), STRAWD = rgb(0xa98a4a), Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  let lv = 2, tex = null, list = { bale: [], round: [], litter: [] }; const geos = {}, low = {};
  function reset(level) { lv = level; list = { bale: [], round: [], litter: [] }; }

  /* ---------- l'image ---------- */
  function draw() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = mulberry32(4711), COL = ['#dcc284', '#cdac62', '#e8d59c', '#b08d4a', '#94733a', '#d3b56c', '#c19d55'];
    const cell = ([x, y, w, h], base, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); if (base) { g.fillStyle = base; g.fillRect(x, y, w, h); } f(x, y, w, h); g.restore(); };
    const brin = (x, y, a, l, w, col) => { g.strokeStyle = col || COL[(R() * COL.length) | 0]; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l / 2 + (R() - 0.5) * 6, y + Math.sin(a) * l / 2 + (R() - 0.5) * 6, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); };
    const tas = (n, a0, da, l0, l1) => (x, y, w, h) => { for (let i = 0; i < n; i++) brin(x + (R() * 1.2 - 0.1) * w, y + R() * h, a0 + (R() - 0.5) * da + (R() < 0.5 ? Math.PI : 0), l0 + R() * l1, 1 + R() * 1.8); };
    const ombre = (x, y, w, h) => { const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, 'rgba(255,240,200,.16)'); s.addColorStop(0.6, 'rgba(60,40,10,0)'); s.addColorStop(1, 'rgba(50,32,8,.42)'); g.fillStyle = s; g.fillRect(x, y, w, h); };
    const ficelle = (x, y, w, h, ks) => { for (const k of ks) { const yy = y + h * k; g.fillStyle = 'rgba(50,32,8,.55)'; g.fillRect(x, yy + 3, w, 6); g.fillStyle = '#d9622b'; g.fillRect(x, yy - 2, w, 5); g.fillStyle = 'rgba(255,220,180,.5)'; for (let i = 0; i < w; i += 9) g.fillRect(x + i, yy - 2, 3, 2); } };
    // long côté : galettes pressées (des sillons verticaux), brins couchés, deux ficelles
    cell(SIDE, '#a88748', (x, y, w, h) => { tas(1500, 0, 1.1, 18, 46)(x, y, w, h); for (let i = 1; i < 11; i++) { const xx = x + w * (i + (R() - 0.5) * 0.4) / 11; g.strokeStyle = 'rgba(70,46,14,.38)'; g.lineWidth = 3 + R() * 3; g.beginPath(); g.moveTo(xx, y); g.quadraticCurveTo(xx + (R() - 0.5) * 16, y + h / 2, xx + (R() - 0.5) * 8, y + h); g.stroke(); } ombre(x, y, w, h); ficelle(x, y, w, h, [0.3, 0.7]); });
    cell(END, '#a88748', (x, y, w, h) => { tas(900, Math.PI / 2, 2.6, 14, 34)(x, y, w, h); ombre(x, y, w, h); ficelle(x, y, w, h, [0.3, 0.7]); });
    // dessus : brins coupés, vus par le bout, et quelques-uns couchés
    cell(TOP, '#9d7c40', (x, y, w, h) => { for (let i = 0; i < 5200; i++) { g.fillStyle = COL[(R() * COL.length) | 0]; const r = 1.2 + R() * 2.2; g.fillRect(x + R() * w, y + R() * h, r, r * (0.7 + R())); } tas(420, 0.4, 3, 12, 26)(x, y, w, h); for (let i = 1; i < 11; i++) { g.strokeStyle = 'rgba(70,46,14,.3)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + w * i / 11, y); g.lineTo(x + w * i / 11 + (R() - 0.5) * 14, y + h); g.stroke(); } });
    cell(NET, '#b3924f', (x, y, w, h) => { tas(1300, 0, 0.5, 26, 60)(x, y, w, h); g.strokeStyle = 'rgba(245,248,240,.28)'; g.lineWidth = 1.5; for (let i = -h; i < w; i += 21.333) { g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i + h, y + h); g.stroke(); g.beginPath(); g.moveTo(x + i + h, y); g.lineTo(x + i, y + h); g.stroke(); } });
    cell(SPIR, '#a88748', (x, y, w, h) => { const cx = x + w / 2, cy = y + h / 2; for (let i = 0; i < 1700; i++) { const r = Math.sqrt(R()) * w * 0.52, a = R() * TAU; brin(cx + Math.cos(a) * r, cy + Math.sin(a) * r, a + Math.PI / 2 + (R() - 0.5) * 0.5, 10 + R() * 22, 1 + R() * 1.6); } g.strokeStyle = 'rgba(66,42,12,.5)'; g.lineWidth = 3.4; g.beginPath(); for (let a = 0; a < TAU * 8; a += 0.12) { const r = a / (TAU * 8) * w * 0.5, k = 1 + Math.sin(a * 3.1) * 0.015; g.lineTo(cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k); } g.stroke(); });
    cell(BRINS, null, (x, y, w, h) => { for (let i = 0; i < 420; i++) { const a = R() * TAU, r = Math.sqrt(R()) * w * 0.38; brin(x + w / 2 + Math.cos(a) * r, y + h / 2 + Math.sin(a) * r, R() * TAU, 8 + R() * 14, 1.4 + R() * 1.1); } });
    tex = AnisoTex.add(srgbTex(new THREE.CanvasTexture(c)));
  }
  const map = () => { if (!tex) draw(); return tex; };

  /* ---------- les formes ---------- */
  const uvIn = (cel, u, v) => [(cel[0] + 3 + clamp(u, 0, 1) * (cel[2] - 6)) / W, 1 - (cel[1] + 3 + (1 - clamp(v, 0, 1)) * (cel[3] - 6)) / H];
  /* botte carrée : longueur selon x ; arêtes abattues (hiRes), pas de dessous */
  function square(hiRes) {
    const p = [], n = [], uv = [], e = hiRes ? 0.045 : 0, h = [BL / 2, BH / 2, BW / 2];
    const face = (ax, s) => (ax === 0 ? [END, (q) => [0.5 - s * q[2] / BW, 0.5 + q[1] / BH]] : ax === 1 ? [TOP, (q) => [0.5 + q[0] / BL, 0.5 + q[2] / BW]] : [SIDE, (q) => [0.5 + s * q[0] / BL, 0.5 + q[1] / BH]]);
    const pt = (ax, sg) => { const q = [0, 1, 2].map((k) => sg[k] * (h[k] - (k === ax ? 0 : e))), nn = [0, 0, 0]; nn[ax] = sg[ax]; return { q, nn }; };
    const tri = (a, b, c, ax, s) => { const [cel, f] = face(ax, s);
      const U = [b.q[0] - a.q[0], b.q[1] - a.q[1], b.q[2] - a.q[2]], Z = [c.q[0] - a.q[0], c.q[1] - a.q[1], c.q[2] - a.q[2]], N = [U[1] * Z[2] - U[2] * Z[1], U[2] * Z[0] - U[0] * Z[2], U[0] * Z[1] - U[1] * Z[0]];
      const out = N[0] * (a.nn[0] + b.nn[0] + c.nn[0]) + N[1] * (a.nn[1] + b.nn[1] + c.nn[1]) + N[2] * (a.nn[2] + b.nn[2] + c.nn[2]);
      for (const v of out < 0 ? [a, c, b] : [a, b, c]) { p.push(...v.q); n.push(...v.nn); uv.push(...uvIn(cel, ...f(v.q))); } };
    const quad = (a, b, c, d, ax, s) => { tri(a, b, c, ax, s); tri(a, c, d, ax, s); };
    const sg = (ax, s, o1, o2) => { const r = [0, 0, 0]; r[ax] = s; r[(ax + 1) % 3] = o1; r[(ax + 2) % 3] = o2; return r; };
    for (const [ax, s] of [[0, 1], [0, -1], [2, 1], [2, -1], [1, 1]]) quad(pt(ax, sg(ax, s, -1, -1)), pt(ax, sg(ax, s, 1, -1)), pt(ax, sg(ax, s, 1, 1)), pt(ax, sg(ax, s, -1, 1)), ax, s);
    if (e) {
      for (const x of [-1, 1]) for (const z of [-1, 1]) { quad(pt(2, [x, -1, z]), pt(2, [x, 1, z]), pt(0, [x, 1, z]), pt(0, [x, -1, z]), 2, z); tri(pt(0, [x, 1, z]), pt(1, [x, 1, z]), pt(2, [x, 1, z]), 1, 1); }
      for (const z of [-1, 1]) quad(pt(2, [-1, 1, z]), pt(2, [1, 1, z]), pt(1, [1, 1, z]), pt(1, [-1, 1, z]), 1, 1);
      for (const x of [-1, 1]) quad(pt(0, [x, 1, -1]), pt(0, [x, 1, 1]), pt(1, [x, 1, 1]), pt(1, [x, 1, -1]), 1, 1);
    }
    return mk(p, n, uv);
  }
  /* botte ronde de diamètre 1 et de longueur 1, couchée selon x */
  function round(N, far) {          // far (prés) : 8 côtés, bouts plats, 32 triangles
    const p = [], n = [], uv = [], v = (x, y, z, a, b, c, t) => { p.push(x, y, z); n.push(a, b, c); uv.push(...t); };
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, b = (i + 1) / N * TAU, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)], r = 0.5, e = far ? 0.5 : 0.47, k = 3, u0 = (i * k / N) % 1, u1 = u0 + k / N;
      const q = [[-e, A, u0, 0], [e, A, u0, 1], [e, B, u1, 1], [-e, B, u1, 0]]; for (const j of [0, 1, 2, 0, 2, 3]) { const [x, c, s, t] = q[j]; v(x, c[1] * r, c[0] * r, 0, c[1], c[0], uvIn(NET, s, t)); }
      for (const s of [1, -1]) { const m = far ? 0.5 : 0.46, end = (c) => uvIn(SPIR, 0.5 + c[0] * 0.46, 0.5 + c[1] * 0.46), T = (c, in_) => (in_ ? v(s * 0.5, c[1] * m, c[0] * m, s, 0, 0, end(c)) : v(s * e, c[1] * r, c[0] * r, 0, c[1], c[0], uvIn(SPIR, 0.5 + c[0] * 0.5, 0.5 + c[1] * 0.5)));
        const f = s > 0 ? [B, A] : [A, B]; v(s * 0.5, 0, 0, s, 0, 0, uvIn(SPIR, 0.5, 0.5)); T(f[0], 1); T(f[1], 1); if (far) continue; T(f[0], 1); T(f[0], 0); T(f[1], 0); T(f[0], 1); T(f[1], 0); T(f[1], 1); }
    }
    return mk(p, n, uv);
  }
  const litterGeo = () => { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const t = uvIn(BRINS, u.getX(i), u.getY(i)); u.setXY(i, t[0], t[1]); } return g; };
  function mk(p, n, uv) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; }
  const geo = (k, far) => { const hi = lv >= 2 && !far, key = k + (far ? 'f' : hi ? 1 : 0); return geos[key] || (geos[key] = k === 'bale' ? square(hi) : k === 'round' ? far ? round(8, true) : round(hi ? 18 : 10) : litterGeo()); };
  const mat = (k) => new THREE.MeshLambertMaterial(k === 'litter' ? { map: map(), alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } : { map: map() });

  /* ---------- poser ---------- */
  /* yaw : la longueur suit l'axe x tourné ; y : le bas de la botte ; seed : teinte et petit désordre ; au sol : brins au pied */
  function bale(B, x, y, z, yaw, seed, ground, k) {
    if (GeoBuilder.zone && GeoBuilder.zone(x, z)) return; const s = k || 1;
    if (lv < 1) { if (!low.b) low.b = new THREE.BoxGeometry(BL, BH, BW); M.compose(V.set(x, y + BH / 2 * s, z), Q.setFromAxisAngle(Y, yaw), S.set(s, s, s)); B.addGeo(low.b, M, (cx, cy, cz, nx, ny) => (ny > 0.5 ? STRAW : STRAWD), 0); return; }
    list.bale.push([x, y + BH / 2 * s, z, yaw + (hash2(seed, 5) - 0.5) * 0.09, s, s * (0.97 + hash2(seed, 7) * 0.06), s, seed]);
    if (ground && lv >= 2) list.litter.push([x, y + 0.025, z, hash2(seed, 9) * 6.28, 1.7 + hash2(seed, 11) * 0.8, 1, 1.3 + hash2(seed, 13) * 0.5, seed]);
  }
  /* trois bottes en tas, posées au sol */
  function pile(B, x, z, a, seed) { for (const [u, h] of [[-0.58, 0], [0.58, 0], [0, 1]]) bale(B, x + Math.cos(a) * u, h * BH, z - Math.sin(a) * u, a + h * 0.3, seed + h + (u > 0 ? 2 : 0), !h); }
  /* botte ronde : diamètre d, longueur l */
  function roll(B, x, y, z, yaw, d, l, seed, fixed) {
    if (GeoBuilder.zone && GeoBuilder.zone(x, z)) return;
    if (lv < 1) { if (!low.r) low.r = new THREE.CylinderGeometry(0.5, 0.5, 1, 8).rotateZ(Math.PI / 2); M.compose(V.set(x, y + d / 2, z), Q.setFromAxisAngle(Y, yaw), S.set(l, d, d)); B.addGeo(low.r, M, (cx, cy, cz, nx, ny) => (ny > 0.5 ? STRAW : STRAWD), 0); return; }
    list.round.push([x, y + d / 2 - 0.02, z, yaw, l, d, d, seed, fixed]);
  }
  function inst(k, L, far) {
    const m = new THREE.InstancedMesh(geo(k, far), mat(k), L.length); m.name = 'paille-' + k;
    L.forEach((e, i) => { M.compose(V.set(e[0], e[1], e[2]), Q.setFromAxisAngle(Y, e[3]), S.set(e[4], e[5], e[6])); m.setMatrixAt(i, M); const t = 0.86 + hash2(e[7], 17) * 0.24, o = hash2(e[7], 19) * 0.08; m.setColorAt(i, C.setRGB(t, t * (1 - o * 0.6), t * (1 - o * 1.6))); });
    m.computeBoundingSphere(); m.receiveShadow = true; m.castShadow = k !== 'litter'; return m;
  }
  /* pose les bottes en attente ; celles des prés (fixed) sont déjà à la hauteur du sol */
  function flush(parent) {
    for (const k of ['bale', 'round', 'litter']) for (const fx of [false, true]) { const L = list[k].filter((e) => !!e[8] === fx); if (!L.length) continue; const m = inst(k, L, fx); m.userData.noLift = fx; parent.add(m); }
    list = { bale: [], round: [], litter: [] };
  }
  /* une botte seule, pour une scène à part (podium des tondeuses) */
  const one = (k, d, l) => { const m = new THREE.Mesh(geo(k), mat(k)); if (k === 'round') m.scale.set(l, d, d); return m; };
  return { reset, bale, pile, roll, flush, one, BL, BH, BW };
})();

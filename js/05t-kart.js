'use strict';
/* =====================================================================
   5t (suite). LE KART (docs/VOITURES.md) : un vrai kart de course, pièce par pièce
   Avant : des boîtes arrondies, un pilote au long cou, des roues pleines, une plaque vide.
   - Carénages en coque : nez enveloppant et ses prises d'air, plaque frontale galbée, pontons qui suivent les roues, pare-chocs arrière.
   - Mécanique : châssis en tubes cintrés, fusées et biellettes, freins avant et arrière, essieu, chaîne, moteur à eau, boîte à air,
     pot de détente et silencieux, radiateur et ses durites, réservoir, pédales.
   - Baquet creux, volant à méplat avec son écran, pilote aux bonnes proportions : genoux de part et d'autre du volant, doigts sur la
     jante, gilet, bottines, casque à mentonnière et visière.
   - Roues : pneu large aux épaules rondes, jante creuse d'une pièce, trois écrous.
   Tout reste dans la seule géométrie du kart (GeoBuilder) : aucun appel de dessin en plus. Mêmes roues et même taille qu'avant.
   CarLOD.park : kart au garage, sans pilote, le casque posé dans le baquet.
   ===================================================================== */
const Kart = (() => {
  const BLACK = [0.03, 0.033, 0.04], CARB = [0.07, 0.08, 0.1], TIRE = [0.05, 0.05, 0.06], FLANK = [0.1, 0.1, 0.12], CHROME = [0.82, 0.84, 0.88], STEEL = [0.72, 0.74, 0.78], GUN = [0.34, 0.34, 0.36], VISOR = [0.06, 0.07, 0.09];
  const PLAS = [0.13, 0.135, 0.15], TANK = [0.86, 0.87, 0.84], BLUE = [0.1, 0.26, 0.62], RED = [0.72, 0.09, 0.12], BRASS = [0.8, 0.62, 0.22], SCREEN = [0.55, 0.78, 0.62], WHITE = [0.94, 0.95, 0.96], GOLD = [0.98, 0.78, 0.16];
  const WF0 = { x: 0.52, z: 0.52, r: 0.14, w: 0.13 }, WB0 = { x: 0.6, z: -0.53, r: 0.145, w: 0.2 };          // roues avant et arrière
  const HEAD = [0.07, 0.795, -0.385];
  const mixn = (a, b, t) => a + (b - a) * t, V3 = (p) => new THREE.Vector3(p[0], p[1], p[2]);

  function build(bodyHex, accentHex, lv) {
    lv = lv || {};
    const L = Math.min(4, CarLOD.lv), B = new GeoBuilder(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), body = rgb(bodyHex), acc = rgb(accentHex), cust = CUR_LV, [FK, FS, CH, RO, MO] = (String(lv.fk || '0,0') + ',0,0,0').split(',').map(Number);          // mode Kart fun : le genre du kart, la tenue, le châssis, les roues, le moteur (15zzzi-kartfun.js)
    const WF = Object.assign({}, WF0), WB = Object.assign({}, WB0); { const [kr, kw] = [[1, 1], [1.02, 1.4], [1.14, 0.62], [1.12, 1.12], [1, 1.1]][RO] || [1, 1]; for (const w of [WF, WB]) { w.x += w.w * (kw - 1) / 2; w.r *= kr; w.w *= kw; } }
    const type = KARTS[(lv.mdl | 0) - 1] || null, el = (!!type && !!type.el) || (!type && MO === 1), eau = !type && !el;          // el : kart de location électrique, ni moteur, ni pot, ni radiateur, ni réservoir ; eau : le 125, refroidi par eau
    const frame = lv.chassis != null ? rgb(lv.chassis) : STEEL, hub = lv.rim === -1 ? acc : lv.rim != null ? rgb(lv.rim) : STEEL;
    const paint0 = bodyColorFn(lv.pat || 'stripe', body, acc, CARB, -1, 0.155), paint = (x, y, z, nx, ny, nz) => paint0(x * 1.9, y, z * 2.2, nx, ny, nz);          // motifs pensés pour une voiture : ramenés à la taille du kart
    /* ---------- petites formes ---------- */
    const tri = (a, b, c, col, h, mask, part) => {
      if ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 < 1e-9 || (c[0] - b[0]) ** 2 + (c[1] - b[1]) ** 2 + (c[2] - b[2]) ** 2 < 1e-9 || (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 + (a[2] - c[2]) ** 2 < 1e-9) return;
      B.tri(a, b, c, col, h); const n = B.m.length; for (let i = n - 3; i < n; i++) { if (!mask) B.m[i] = 0; if (part) B.q[i] = part; }
    };
    /* nappe de points P[i][j] ; out(cx, cy, cz, i, j) : direction vers l'extérieur ; couleur par carreau */
    const skin = (P, col, out, mask, part) => {
      for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[i].length; j++) {
        const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1], x = (a[0] + b[0] + c[0] + d[0]) / 4, y = (a[1] + b[1] + c[1] + d[1]) / 4, z = (a[2] + b[2] + c[2] + d[2]) / 4;
        const h = out(x, y, z, i, j), k = typeof col === 'function' ? col(x, y, z, i, j, h) : col; tri(a, b, c, k, h, mask, part); tri(a, c, d, k, h, mask, part);
      }
    };
    /* anneaux fermés (le dernier point rejoint le premier) : l'extérieur est à l'opposé du centre de l'anneau ; bouts fermés */
    const loft = (R, col, mask, part, caps) => {
      const C = R.map((r) => { const c = [0, 0, 0]; for (const p of r) for (let k = 0; k < 3; k++) c[k] += p[k] / r.length; return c; });
      skin(R.map((r) => r.concat([r[0]])), col, (x, y, z, i) => { const a = C[i], b = C[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = [x - (a[0] + b[0]) / 2, y - (a[1] + b[1]) / 2, z - (a[2] + b[2]) / 2], k = (h[0] * d[0] + h[1] * d[1] + h[2] * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1); return [h[0] - d[0] * k, h[1] - d[1] * k, h[2] - d[2] * k]; }, mask, part);
      if (caps !== false) for (const [i, k] of [[0, 1], [R.length - 1, R.length - 2]]) { const c = C[i], h = [c[0] - C[k][0], c[1] - C[k][1], c[2] - C[k][2]], r = R[i]; for (let j = 0; j < r.length; j++) { const p = r[j], q = r[(j + 1) % r.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; tri(c, p, q, typeof col === 'function' ? col(m[0], m[1], m[2], Math.min(i, k), j, h) : col, h, mask, part); } }
    };
    /* tuyau cintré, de rayon variable (r : nombre, ou une valeur par point) */
    const pipe = (pts, r, col, n, seg, caps) => {
      const c = new THREE.CatmullRomCurve3(pts.map(V3), false, 'catmullrom', 0.35), fin = !Array.isArray(r) && r < 0.018, N = seg || Math.max(1, (pts.length - 1) * (fin ? [1, 1, 2, 2, 3] : [1, 2, 2, 3, 4])[L]), S = n || (fin ? [3, 3, 4, 5, 6] : [3, 4, 6, 8, 9])[L], F = c.computeFrenetFrames(N, false), R = [];
      for (let i = 0; i <= N; i++) { const t = i / N, p = c.getPoint(t), u = t * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k, q = Array.isArray(r) ? mixn(r[k], r[k + 1], f * f * (3 - 2 * f)) : r, o = []; for (let j = 0; j < S; j++) { const a = j / S * TAU, x = Math.cos(a) * q, y = Math.sin(a) * q; o.push([p.x + F.normals[i].x * x + F.binormals[i].x * y, p.y + F.normals[i].y * x + F.binormals[i].y * y, p.z + F.normals[i].z * x + F.binormals[i].z * y]); } R.push(o); }
      loft(R, col, 0, 0, caps === true);
    };
    const geo = (g, x, y, z, col, rx, ry, rz) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); B.addGeo(g, M.makeTranslation(x, y, z), typeof col === 'function' ? col : () => col, 0); };
    const box = (w, h, l, x, y, z, col, rx, ry, rz) => geo(new THREE.BoxGeometry(w, h, l), x, y, z, col, rx, ry, rz);
    const rb = (w, h, l, r, x, y, z, col, rx) => { if (L < 2) return box(w, h, l, x, y, z, col, rx); const k = L >= 4 ? 4 : 3, g = roundGeo(new THREE.BoxGeometry(w, h, l, k, k, k), w / 2, h / 2, l / 2, r); g.deleteAttribute('orig'); geo(g, x, y, z, col, rx); };
    const sg = [5, 7, 13, 18, 22][L], ns0 = (r) => (r < 0.013 ? Math.min(6, sg) : r < 0.042 ? Math.min(L >= 4 ? 12 : 10, sg) : sg);          // côtés d'un cylindre : selon sa taille à l'écran
    const cylX = (r, l, x, y, z, col, n, r2) => geo(new THREE.CylinderGeometry(r2 == null ? r : r2, r, l, n || ns0(r)), x, y, z, col, 0, 0, Math.PI / 2);
    const cylY = (r, l, x, y, z, col, n, r2) => geo(new THREE.CylinderGeometry(r2 == null ? r : r2, r, l, n || ns0(r)), x, y, z, col);
    const cylZ = (r, l, x, y, z, col, n) => geo(new THREE.CylinderGeometry(r, r, l, n || ns0(r)), x, y, z, col, Math.PI / 2);
    const ball = (r, x, y, z, col, sx, sy, sz) => { const n = L >= 3 ? sg - 6 : Math.min(8, sg), g = new THREE.SphereGeometry(r, n, Math.max(4, n >> 1)); if (sx) g.scale(sx, sy, sz); geo(g, x, y, z, col); };

    /* ---------- carénages (tôle : ils se froissent et s'arrachent) ---------- */
    nose(); pods(); bumper(); plate();
    function nose() {          // nez : il enveloppe l'avant des roues, bouche noire au milieu, lèvre basse
      const n = [4, 8, 12, 18, 26][L], R = [], W = 0.545;
      const zf = (u) => 0.925 - 0.05 * u * u - 0.12 * Math.abs(u) ** 4, up = (u) => 1 + 0.16 * Math.exp(-(((Math.abs(u) - 0.66) / 0.2) ** 2)) - 0.3 * smooth01((Math.abs(u) - 0.8) / 0.2), scoop = (u) => smooth01((0.36 - Math.abs(u)) / 0.07);
      for (let i = 0; i <= n; i++) {
        const u = clamp(i / n * 2 - 1, -1, 1), e = 1 - 0.4 * smooth01((Math.abs(u) - 0.86) / 0.14), x = u * W, f = zf(u), b = Math.min(f - 0.11, 0.7 + 0.03 * u * u), k = up(u), s = scoop(u) * 0.03, y0 = 0.045, D = Math.min(1, (f - b) / 0.2), Y = (y) => y0 + (y - y0) * k * e;
        R.push([[x, y0, b], [x, y0, f - 0.03], [x, y0 + 0.008, f - 0.004], [x, 0.068, f], [x, 0.074, f - 0.008], [x, Y(0.09), f - 0.01 - s], [x, Y(0.128), f - 0.018 - s], [x, Y(0.142), f - 0.022], [x, Y(0.172), f - 0.022 - 0.023 * D], [x, Y(0.197), f - 0.022 - 0.063 * D], [x, Y(0.212), f - 0.022 - 0.11 * D], [x, Y(0.214), b + 0.006], [x, Y(0.2), b]]);
      }
      loft(R, (x, y, z, i, j) => (j <= 2 || j >= 11 ? CARB : j === 3 ? BLACK : j === 4 || j === 5 || j === 6 ? (Math.abs(x) < 0.17 ? BLACK : paint(0, y, z, 0, 0, 1) === CARB ? body : j === 4 ? acc : body) : paint(x, y, z, 0, 1, 0)), 1, 2);
      if (L >= 2) for (const x of [-0.085, 0, 0.085]) box(0.008, 0.05, 0.02, x, 0.108, 0.892, PLAS);          // lames de la bouche
    }
    function pods() {          // pontons : entre les roues, plus larges vers l'arrière, dessus creusé
      const n = [3, 5, 8, 12, 18][L], z0 = -0.352, z1 = 0.352;
      for (const s of [1, -1]) {
        const R = [];
        for (let i = 0; i <= n; i++) {
          const t = 0.5 - 0.5 * Math.cos(Math.PI * i / n), z = mixn(z0, z1, L < 2 ? i / n : t), e = Math.max(0, Math.abs(z) - 0.27) / 0.082, q = 1 - Math.sqrt(Math.max(0, 1 - e * e)), xo = mixn(0.668, 0.582, smooth01((z - z0) / 0.62)) - 0.06 * q, xi = xo - mixn(0.19, 0.14, (z - z0) / (z1 - z0)) + 0.05 * q, h = mixn(0.225, 0.175, smooth01((z + 0.25) / 0.5)) - 0.055 * q, y0 = 0.045 + 0.02 * q;
          R.push([[xi, y0 + 0.01, z], [xo - 0.05, y0, z], [xo - 0.012, y0 + 0.008, z], [xo, y0 + 0.028, z], [xo + 0.004, mixn(y0, h, 0.55), z], [xo - 0.004, h - 0.035, z], [xo - 0.022, h - 0.01, z], [xo - 0.05, h, z], [mixn(xi, xo - 0.05, 0.45), h - 0.014, z], [xi, h - 0.002, z], [xi - 0.006, h - 0.02, z]].map((p) => [s * p[0], p[1], p[2]]));
        }
        loft(R, (x, y, z, i, j) => (j <= 1 || j >= 9 ? CARB : j >= 5 ? paint(0.4, 0.2, z, 0, 1, 0) : paint(x, j < 4 ? 0.1 : 0.18, z, 1, 0, 0)), 1, 0);
        if (L >= 1) for (const z of [0.19, -0.2]) pipe([[s * 0.3, 0.075, z], [s * 0.42, 0.08, z], [s * 0.55, 0.1, z]], 0.01, CHROME, 0, 0);          // barres de ponton
      }
    }
    function bumper() {          // pare-chocs arrière : d'une roue à l'autre, bouts arrondis vers l'avant, deux alvéoles
      const n = [4, 6, 12, 18, 26][L], R = [], W = 0.68;
      for (let i = 0; i <= n; i++) {
        const u = i / n * 2 - 1, a = Math.abs(u), x = u * W, e = a > 0.99 ? 0.65 : 1, zb = -0.918 + 0.09 * a ** 5 + 0.012 * a * a, zi = Math.max(zb + 0.09, -0.79) + 0.06 * a ** 6, h = 0.235 + 0.02 * smooth01((a - 0.55) / 0.2), y0 = 0.062, ym = (y0 + h) / 2, Y = (y) => ym + (y - ym) * e, s = 0.026 * smooth01((0.2 - Math.abs(a - 0.44)) / 0.05);
        R.push([[x, Y(y0), zi], [x, Y(y0), zb + 0.025], [x, Y(y0 + 0.012), zb + 0.006], [x, Y(y0 + 0.035), zb], [x, Y(y0 + 0.045), zb + s], [x, Y(h - 0.062), zb + s], [x, Y(h - 0.052), zb + 0.001], [x, Y(h - 0.02), zb + 0.008], [x, Y(h - 0.003), zb + 0.028], [x, Y(h), zi - 0.012], [x, Y(h - 0.012), zi]]);
      }
      loft(R, (x, y, z, i, j) => (j <= 1 || j >= 9 ? CARB : j === 4 && Math.abs(Math.abs(x) / W - 0.44) < 0.16 ? BLACK : j === 6 || j === 7 ? acc : body), 1, 1);
      if (L) for (const x of [-0.29, 0.29]) pipe([[x, 0.075, -0.6], [x, 0.09, -0.7], [x, 0.14, -0.83]], 0.012, CHROME);
    }
    /* plaque frontale : galbée, inclinée, numéro sur sa partie plate */
    function plate() {
      const nx = [4, 4, 6, 10, 14][L], ny = [1, 2, 4, 6, 8][L], at = (u, v, d) => { const w = mixn(0.1, 0.175, smooth01(v * 1.1)) - 0.03 * smooth01((v - 0.86) / 0.14), a = Math.abs(u), k = Math.max(0, a - 0.55) / 0.45; return [0.05 + u * w, 0.215 + v * 0.3 + d * 0.35, 0.565 - v * 0.135 - 0.045 * k * k + d * 0.93]; };
      const P = [], Q = [], us = (j) => { const u = j / nx * 2 - 1; return nx === 4 && Math.abs(u) === 0.5 ? u * 1.5 : u; }; for (let i = 0; i <= ny; i++) { P.push([]); Q.push([]); for (let j = 0; j <= nx; j++) { P[i].push(at(us(j), i / ny, 0)); Q[i].push(at(us(j), i / ny, -0.012)); } }
      skin(P, (x, y, z, i, j) => (Math.abs(us(j) + us(j + 1)) > 1.48 ? body : i === 0 && ny > 2 ? acc : i === ny - 1 && ny > 2 ? body : BLACK), () => [0, 0.35, 1], 1); skin(Q, CARB, () => [0, -0.35, -1], 1);
      const edge = (a, b, h) => skin([a, b], CARB, () => h, 1); edge(P[ny], Q[ny], [0, 1, 0]); edge(P[0], Q[0], [0, -1, 0]); edge(P.map((r) => r[0]), Q.map((r) => r[0]), [-1, 0, 0]); edge(P.map((r) => r[nx]), Q.map((r) => r[nx]), [1, 0, 0]);
      if (L >= 1) { for (const s of [1, -1]) pipe([[0.05 + s * 0.07, 0.09, 0.68], [0.05 + s * 0.07, 0.17, 0.62], [0.05 + s * 0.06, 0.26, 0.535]], 0.008, CHROME, 0, 2); pipe([[0.05, 0.42, 0.455], [0.05, 0.4, 0.27]], 0.009, CHROME, 0, 1); }
    }

    /* ---------- châssis en tubes, plancher, train avant, essieu ---------- */
    for (const s of [1, -1]) {
      pipe([[s * 0.17, 0.072, 0.75], [s * 0.19, 0.072, 0.6], [s * 0.3, 0.072, 0.22], [s * 0.31, 0.072, -0.25], [s * 0.29, 0.072, -0.64]], 0.016, frame);
      pipe([[s * 0.21, 0.072, 0.55], [s * 0.33, 0.085, 0.53], [s * 0.405, 0.1, 0.52]], 0.014, frame, 0, L < 2 ? 1 : 0);
      if (L >= 1) {
        for (const y of [0.09, 0.19]) box(0.05, 0.012, 0.036, s * 0.412, y, WF.z, frame); box(0.012, 0.11, 0.036, s * 0.392, 0.14, WF.z, frame);          // chape
        cylY(0.009, 0.14, s * 0.424, 0.14, WF.z, CHROME, 8); cylX(0.013, 0.06, s * 0.45, WF.r, WF.z, STEEL, 10);          // pivot et fusée
        pipe([[s * 0.418, 0.115, WF.z], [s * 0.4, 0.112, WF.z - 0.075]], 0.008, GUN, 5, 1); pipe([[0.05 + s * 0.02, 0.112, WF.z - 0.05], [s * 0.4, 0.114, WF.z - 0.075]], 0.007, CHROME, 6, 1);          // levier et biellette
      }
      if (L >= 2) { cylX(0.068, 0.006, s * 0.438, WF.r, WF.z, GUN); box(0.024, 0.05, 0.035, s * 0.428, WF.r + 0.045, WF.z - 0.045, acc, 0.7); }          // frein avant
      if (L) rb(0.03, 0.085, 0.075, 0.012, s * 0.3, 0.13, WB.z, STEEL);          // palier d'essieu
      if (L >= 3) pipe([[0.05, 0.115, 0.6], [s * 0.2, 0.1, 0.5], [s * 0.36, 0.13, 0.49], [s * 0.42, 0.19, 0.49]], 0.004, BLACK, 5);          // durite de frein
    }
    if (L) for (const [z, x] of [[0.73, 0.17], [0.22, 0.3], [-0.6, 0.29]]) pipe([[-x, 0.072, z], [x, 0.072, z]], 0.014, frame, 0, 1);
    if (L) pipe([[-0.17, 0.072, 0.74], [-0.2, 0.09, 0.82], [0.2, 0.09, 0.82], [0.17, 0.072, 0.74]], 0.01, CHROME);
    { const F = [[0.17, 0.74], [0.19, 0.6], [0.29, 0.24], [0.29, 0.02]]; for (const [y, h] of [[0.052, -1], [0.06, 1]]) skin(F.map(([x, z]) => [[-x, y, z], [x, y, z]]), CARB, () => [0, h, 0], 0); }          // plancher
    cylX(0.025, 1.0, 0, WB.r, WB.z, CHROME, Math.max(8, sg >> 1));
    /* frein arrière et transmission */
    if (L) cylX(0.094, 0.012, 0.2, WB.r, WB.z, GUN); if (L >= 2) cylX(0.045, 0.03, 0.2, WB.r, WB.z, acc);
    if (L >= 2) { if (L >= 3) for (let k = 0; k < 12; k++) { const a = k * TAU / 12; cylX(0.006, 0.0135, 0.2, WB.r + Math.cos(a) * 0.074, WB.z + Math.sin(a) * 0.074, BLACK, 6); } rb(0.055, 0.06, 0.08, 0.014, 0.2, 0.228, WB.z + 0.03, acc); box(0.02, 0.09, 0.03, 0.235, 0.17, WB.z + 0.085, STEEL); }
    if (L >= 1) {
      cylX(0.082, 0.006, -0.455, WB.r, WB.z, BRASS); cylX(0.04, 0.02, -0.45, WB.r, WB.z, GUN); cylX(0.026, 0.008, -0.455, 0.165, -0.27, GUN, 10);
      box(0.013, 0.007, 0.26, -0.455, 0.209, -0.4, BLACK, -0.14); box(0.013, 0.007, 0.26, -0.455, 0.1, -0.4, BLACK, 0.28);          // chaîne
      if (L >= 2) { const P = [[-0.12, 0.06], [-0.08, 0.1], [0, 0.112], [0.1, 0.09], [0.22, 0.062], [0.3, 0.05]].map(([z, y]) => [[-0.468, y + WB.r - 0.03, WB.z + z], [-0.468, y + WB.r + 0.008, WB.z + z], [-0.432, y + WB.r + 0.008, WB.z + z]]); skin(P, PLAS, (x, y, z, i, j) => (j ? [0, 1, 0] : [-1, 0, 0]), 0); skin(P, BLACK, (x, y, z, i, j) => (j ? [0, -1, 0] : [1, 0, 0]), 0); }          // carter de chaîne
    }

    /* ---------- roues ---------- */
    for (const s of [1, -1]) { wheel(s, WF, 0.05); wheel(s, WB, 0.1); }
    function wheel(s, w, dish) {
      const h = w.w / 2, x = s * w.x, r = w.r;
      WHEEL_LOG.push({ x: x + s * h, y: r, z: w.z, r: r * 0.5, w: w.w, tr: r, xi: x - s * h });
      if (L < 1) {
        const S = new THREE.Matrix4(); S.makeScale(w.w / 0.34, r / 0.33, r / 0.33).premultiply(M.makeTranslation(x, r, w.z)); B.addGeo(wheelG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? FLANK : TIRE), 0);
        S.makeScale((w.w + 0.008) / 0.36, r * 0.5 / 0.2, r * 0.5 / 0.2).premultiply(M.makeTranslation(x, r, w.z)); B.addGeo(rimG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? hub : CARB), 0); return;
      }
      const n = [0, 8, 13, 19, 27][L], turn = (P, col) => { const g = new THREE.LatheGeometry((L < 3 ? P.filter((p, i) => !p[2]) : P).map((p) => new THREE.Vector2(p[0], p[1])), n); g.rotateZ(s > 0 ? -Math.PI / 2 : Math.PI / 2); B.addGeo(g, M.makeTranslation(x, r, w.z), col, 0); };
      turn([[r * 0.5, -h], [r * 0.64, -h - 0.001, 1], [r * 0.88, -h], [r * 0.96, -h + 0.008, 1], [r, -h + 0.028], [r + 0.0008, 0, 1], [r, h - 0.028], [r * 0.96, h - 0.008, 1], [r * 0.88, h], [r * 0.64, h + 0.001, 1], [r * 0.52, h - 0.003]], (cx, cy, cz, nx) => (Math.abs(nx) > 0.75 ? FLANK : TIRE));
      turn([[r * 0.525, h - 0.006], [r * 0.52, h + 0.003], [r * 0.49, h + 0.002, 1], [r * 0.465, h - 0.012], [r * 0.44, h - dish + 0.012], [r * 0.4, h - dish, 1], [r * 0.2, h - dish + 0.004], [0, h - dish + 0.004]], () => hub);
      turn([[0, -h + 0.004], [r * 0.52, -h + 0.004]].reverse(), () => BLACK);
      cylX(r * 0.19, 0.03, x + s * (h - dish + 0.018), r, w.z, w === WF ? GUN : CHROME, Math.max(8, sg >> 1)); if (L >= 2) cylX(r * 0.1, 0.012, x + s * (h - dish + 0.036), r, w.z, w === WF ? STEEL : BLACK, 6);
      if (L >= 2) for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5; cylX(0.0075, 0.02, x + s * (h - dish + 0.012), r + Math.cos(a) * r * 0.31, w.z + Math.sin(a) * r * 0.31, GOLD, 6); }
      if (L >= 4) for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.2; cylX(0.0035, 0.008, x + s * (h + 0.001), r + Math.cos(a) * r * 0.49, w.z + Math.sin(a) * r * 0.49, GUN, 5); }          // vis de jante
      CarFinish.tyreBand(B, x + s * (h + 0.001), r, w.z);
    }

    /* ---------- baquet : coque creuse, rebord, garniture ---------- */
    {
      const S = [[0.03, 0.125, 0.12, 0.05], [-0.06, 0.075, 0.15, 0.09], [-0.18, 0.048, 0.178, 0.15], [-0.31, 0.062, 0.188, 0.19], [-0.41, 0.14, 0.19, 0.2], [-0.465, 0.27, 0.19, 0.18], [-0.51, 0.41, 0.184, 0.12], [-0.53, 0.5, 0.15, 0.05]];          // [z, y, demi-largeur, hauteur des bords]
      const nv = [2, 4, 7, 11, 15][L], nu = [4, 4, 6, 8, 12][L], K = (t, k) => { const u = t * (S.length - 1), i = Math.min(S.length - 2, Math.floor(u)), f = u - i, a = S[Math.max(0, i - 1)][k], b = S[i][k], c = S[i + 1][k], d = S[Math.min(S.length - 1, i + 2)][k]; return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); };
      const pt = (i, j, th) => { const t = i / nv, u = j / nu * 2 - 1, a = u * Math.PI / 2, z = K(t, 0), y = K(t, 1), dz = K(Math.min(1, t + 0.02), 0) - K(Math.max(0, t - 0.02), 0), dy = K(Math.min(1, t + 0.02), 1) - K(Math.max(0, t - 0.02), 1), n = Math.hypot(dz, dy), d = K(t, 3) * (1 - Math.cos(a)) - th * Math.cos(a); return [0.07 + (K(t, 2) + th) * Math.sin(a), y - dz / n * d, z + dy / n * d]; };
      const P = [], Q = []; for (let i = 0; i <= nv; i++) { P.push([]); Q.push([]); for (let j = 0; j <= nu; j++) { P[i].push(pt(i, j, 0)); Q[i].push(pt(i, j, 0.012)); } }
      const inward = (x, y, z) => [0.07 - x, 0.36 - y, -0.17 - z]; skin(P, L >= 2 ? (x, y, z, i, j) => (Math.abs(j + 0.5 - nu / 2) < nu * 0.2 && i > nv * 0.12 && i < nv * 0.9 ? [0.17, 0.175, 0.19] : PLAS) : PLAS, inward, 0); skin(Q, CARB, (x, y, z) => { const h = inward(x, y, z); return [-h[0], -h[1], -h[2]]; }, 0);
      const rim = (a, b, h) => skin([a, b], GUN, () => h, 0); if (L) rim(P[0], Q[0], [0, 0.3, 1]); rim(P[nv], Q[nv], [0, 1, 0]); if (L) for (const j of [0, nu]) rim(P.map((r) => r[j]), Q.map((r) => r[j]), [0, 1, 1]);
      if (L >= 1) for (const s of [1, -1]) { pipe([[0.07 + s * 0.2, 0.3, -0.36], [0.07 + s * 0.23, 0.2, -0.46], [s * 0.29 + 0.02, 0.1, -0.57]], 0.009, CHROME); pipe([[0.07 + s * 0.195, 0.12, -0.2], [s * 0.3, 0.085, -0.14]], 0.009, CHROME, 0, 1); }
    }

    /* ---------- kart électrique : une batterie de chaque côté du baquet, le moteur sur l'essieu, un pare-chocs qui fait tout le tour ---------- */
    if (el) {
      for (const s of [1, -1]) {
        const x = 0.4 * s; rb(0.2, 0.17, 0.52, 0.025, x, 0.175, -0.1, PLAS); rb(0.206, 0.03, 0.526, 0.012, x, 0.262, -0.1, acc);
        if (L >= 1) { box(0.004, 0.045, 0.3, x + s * 0.103, 0.18, -0.1, [0.3, 0.95, 0.6]); pipe([[x, 0.28, 0.1], [x, 0.31, 0.02], [x, 0.31, -0.2], [x, 0.28, -0.28]], 0.009, CHROME); }          // témoin de charge et poignée
        if (L >= 2) { for (const z of [-0.26, -0.1, 0.06]) box(0.21, 0.175, 0.012, x, 0.175, z, GUN); pipe([[x, 0.23, -0.35], [x * 0.9, 0.2, -0.42], [-0.3 + 0.12 * (s + 1), 0.2, -0.44]], 0.011, s > 0 ? RED : BLUE, 6); }
      }
      cylX(0.075, 0.2, -0.28, 0.2, -0.4, STEEL); if (L >= 1) { cylX(0.079, 0.02, -0.19, 0.2, -0.4, GUN); cylX(0.079, 0.02, -0.37, 0.2, -0.4, GUN); }
      const BUMP = []; for (let k = 0; k <= 20; k++) { const a = k / 20 * TAU, c = Math.cos(a), n = Math.sin(a), e = 0.42; BUMP.push([0.69 * Math.sign(c) * Math.pow(Math.abs(c), e), 0.13, 0.94 * Math.sign(n) * Math.pow(Math.abs(n), e)]); }
      pipe(L ? BUMP : BUMP.filter((q, i) => !(i % 2)), 0.036, PLAS, [4, 5, 7, 8, 10][L]); if (L >= 1) pipe(BUMP.map(([x, y, z]) => [x * 1.035, y + 0.012, z * 1.028]), 0.02, acc, [3, 4, 5, 6, 7][L]);
    } else if (type) quatreTemps();
    else {
    /* ---------- moteur (à droite), admission, échappement, refroidissement (à gauche) ---------- */
    rb(0.15, 0.13, 0.22, 0.03, -0.37, 0.165, -0.27, STEEL); if (L) box(0.2, 0.02, 0.12, -0.34, 0.095, -0.27, GUN);
    rb(0.125, 0.13, 0.13, 0.022, -0.37, 0.285, -0.27, PLAS, -0.12); rb(0.13, 0.045, 0.135, 0.016, -0.37, 0.362, -0.262, acc, -0.12);
    if (L >= 1) { cylX(0.05, 0.03, -0.29, 0.17, -0.3, GUN); if (L >= 2) { cylX(0.03, 0.034, -0.288, 0.17, -0.3, BLACK); cylX(0.055, 0.02, -0.452, 0.17, -0.27, STEEL); for (const x of [-0.042, 0.042]) for (const z of [-0.045, 0.045]) cylY(0.007, 0.012, -0.37 + x, 0.39, -0.262 + z, CHROME, 6); } }
    if (L >= 2) { cylY(0.011, 0.04, -0.37, 0.4, -0.262, WHITE, 8); pipe([[-0.37, 0.418, -0.262], [-0.36, 0.45, -0.24], [-0.32, 0.4, -0.2], [-0.29, 0.24, -0.24]], 0.0065, RED, 6); const nf = L >= 3 ? 5 : 4; for (let k = 0; k < nf; k++) box(0.146, 0.007, 0.152, -0.37, 0.24 + k * 0.1 / (nf - 1), -0.268 - k * 0.012 / (nf - 1), STEEL, -0.12); }          // ailettes du cylindre
    if (L) cylZ(0.026, 0.09, -0.38, 0.235, -0.12, GUN); if (L >= 2) { cylY(0.022, 0.05, -0.38, 0.195, -0.12, STEEL); cylZ(0.031, 0.02, -0.38, 0.235, -0.095, BLACK); }          // carburateur
    rb(0.12, 0.13, 0.2, 0.03, -0.385, 0.285, 0.035, PLAS); if (L >= 1) for (const x of [-0.415, -0.355]) cylZ(0.02, 0.07, x, 0.325, 0.155, BLACK); if (L >= 2) box(0.085, 0.004, 0.1, -0.385, 0.351, 0.03, acc);          // boîte à air et ses deux entrées
    const EXH = [[-0.36, 0.3, -0.33], [-0.35, 0.31, -0.42], [-0.31, 0.3, -0.54], [-0.2, 0.3, -0.65], [-0.05, 0.3, -0.69], [0.09, 0.3, -0.7]];
    if (L < 2) { pipe(EXH.filter((p, i) => i !== 1 && i !== 4), [0.025, 0.05, 0.065, 0.025], GUN, L ? 6 : 4, L ? 5 : 3); } else pipe(EXH, [0.022, 0.026, 0.05, 0.066, 0.05, 0.022], (x, y, z, i) => (L >= 3 && i < 4 ? [0.42, 0.34, 0.3] : GUN), L >= 3 ? 16 : 10);          // pot de détente : il se renfle puis s'affine
    cylX(0.047, 0.26, 0.21, 0.3, -0.7, CARB); if (L >= 1) { for (const x of [0.085, 0.335]) cylX(0.049, 0.014, x, 0.3, -0.7, STEEL); cylX(0.017, 0.05, 0.36, 0.3, -0.7, GUN, 10); for (const x of [0.13, -0.16]) pipe([[x, 0.265, -0.7], [x, 0.16, -0.66], [x, 0.075, -0.61]], 0.007, CHROME); }
    if (L >= 2) for (const x of [0.13, 0.29]) cylX(0.0495, 0.012, x, 0.3, -0.7, CHROME);
    { const rx = 0.455, rz = -0.13, t = -0.18; box(0.032, 0.2, 0.25, rx, 0.29, rz, GUN, 0, 0, t); box(0.05, 0.026, 0.27, rx + 0.02, 0.398, rz, STEEL, 0, 0, t); box(0.05, 0.026, 0.27, rx - 0.02, 0.182, rz, STEEL, 0, 0, t);          // radiateur incliné
      if (L >= 2) { const nf = L >= 3 ? 11 : 6; for (let k = 0; k < nf; k++) { const f = (k + 0.5) / nf - 0.5; box(0.042, 0.004, 0.246, rx + f * 0.17 * 0.18, 0.29 + f * 0.17, rz, BLACK, 0, 0, t); } cylY(0.016, 0.02, rx + 0.022, 0.42, rz + 0.09, CHROME, 10); }
      if (L >= 1) { pipe([[rx + 0.01, 0.395, rz - 0.13], [rx - 0.03, 0.42, -0.36], [0.28, 0.4, -0.56], [0.05, 0.43, -0.59], [-0.2, 0.42, -0.54], [-0.34, 0.375, -0.32]], 0.0125, BLUE); pipe([[rx - 0.02, 0.185, rz - 0.12], [0.42, 0.13, -0.3], [0.32, 0.1, -0.45], [0, 0.1, -0.62], [-0.24, 0.12, -0.45], [-0.31, 0.2, -0.33]], 0.0125, BLUE); } }
    }

    /* mini-kart et kart d'endurance : un ou deux petits moteurs quatre temps à lanceur, un pare-chocs tout autour ; l'endurance a un carénage plein, des phares et un gros réservoir */
    function quatreTemps() {
      for (const s of type.endu ? [1, -1] : [-1]) {
        const x = 0.37 * s, z = -0.27; rb(0.17, 0.15, 0.2, 0.03, x, 0.175, z, GUN); if (L) box(0.21, 0.02, 0.16, x * 0.93, 0.095, z, STEEL); rb(0.13, 0.09, 0.15, 0.02, x - s * 0.01, 0.285, z - 0.02, PLAS);
        cylX(0.083, 0.03, x + s * 0.095, 0.185, z, RED); if (L >= 1) { cylX(0.05, 0.036, x + s * 0.097, 0.185, z, BLACK); rb(0.14, 0.075, 0.13, 0.025, x, 0.355, z + 0.03, type.endu ? acc : WHITE); cylY(0.022, 0.02, x, 0.4, z + 0.03, BLACK, 10); }          // lanceur, réservoir
        if (L >= 2) { for (let k = 0; k < 5; k++) box(0.004, 0.1, 0.012, x + s * 0.113, 0.185, z - 0.05 + k * 0.025, GUN); box(0.05, 0.016, 0.02, x + s * 0.12, 0.25, z + 0.07, BLACK); rb(0.08, 0.08, 0.07, 0.015, x, 0.27, z + 0.13, BLACK); }          // grille, poignée, filtre à air
        rb(0.1, 0.09, 0.17, 0.025, x - s * 0.02, 0.29, z - 0.2, STEEL); if (L >= 2) for (let k = 0; k < 4; k++) box(0.06, 0.004, 0.02, x - s * 0.02, 0.336, z - 0.26 + k * 0.035, BLACK); if (L >= 1) pipe([[x, 0.22, z - 0.1], [x - s * 0.015, 0.25, z - 0.14], [x - s * 0.02, 0.28, z - 0.17]], 0.016, GUN); if (L) cylX(0.012, 0.05, x - s * 0.09, 0.29, z - 0.24, GUN, 8);
      }
      const BUMP = [], e = 0.42; for (let k = 0; k <= 20; k++) { const a = k / 20 * TAU, c = Math.cos(a), n = Math.sin(a); BUMP.push([0.69 * Math.sign(c) * Math.pow(Math.abs(c), e), 0.13, 0.94 * Math.sign(n) * Math.pow(Math.abs(n), e)]); }
      const BL = L ? BUMP : BUMP.filter((q, i) => !(i % 2)), nb = [4, 5, 7, 8, 10][L];
      if (type.endu) {          // carénage plein : un boudin large, une jupe à la couleur de l'équipe, des phares et un feu
        pipe(BL, 0.045, PLAS, nb); pipe(BL.map(([x, y, z]) => [x * 0.985, y + 0.07, z * 0.985]), 0.034, body, nb); if (L >= 1) pipe(BL.map(([x, y, z]) => [x * 1.05, y + 0.03, z * 1.035]), 0.014, acc, [3, 4, 5, 6, 7][L]);
        for (const s of [1, -1]) { rb(0.15, 0.08, 0.08, 0.02, s * 0.33, 0.245, 0.83, PLAS); cylZ(0.031, 0.014, s * 0.295, 0.247, 0.872, [1, 0.97, 0.86]); cylZ(0.031, 0.014, s * 0.365, 0.247, 0.872, [1, 0.97, 0.86]); }
        rb(0.42, 0.05, 0.035, 0.012, 0, 0.3, -0.93, PLAS); box(0.34, 0.028, 0.006, 0, 0.3, -0.949, [1, 0.16, 0.12]); if (L >= 1) for (const s of [1, -1]) pipe([[s * 0.17, 0.3, -0.92], [s * 0.2, 0.17, -0.9]], 0.01, CHROME);
      } else {          // mini : boudin de mousse, fanion orange au bout d'une tige souple
        pipe(BL, 0.05, BLACK, nb); if (L >= 1) pipe(BL.map(([x, y, z]) => [x * 1.05, y, z * 1.04]), 0.018, acc, [3, 4, 5, 6, 7][L]);
        pipe([[-0.33, 0.12, -0.78], [-0.335, 0.7, -0.82], [-0.34, 1.32, -0.92]], [0.006, 0.0045, 0.003], WHITE, 5, 4); const F = [[-0.34, 1.3, -0.918], [-0.34, 1.12, -0.885], [-0.33, 1.2, -1.17]]; for (const h of [1, -1]) tri(F[0], F[1], F[2], [1, 0.42, 0.08], [h, 0, 0], 0);
      }
    }

    if (L >= 2) {          // petites pièces : supports de pontons, colliers, durites, sangles, poignée de démarreur, boulons du plancher et du siège
      for (const s of [1, -1]) {
        for (const z of [0.12, -0.22]) pipe([[s * 0.3, 0.075, z], [s * 0.44, 0.085, z]], 0.01, CHROME, 6, 1);
        for (const [x, z] of [[0.13, 0.66], [0.16, 0.42], [0.2, 0.16]]) cylY(0.009, 0.006, s * x, 0.064, z, CHROME, 6);
        cylX(0.02, 0.022, 0.07 + s * 0.245, 0.215, -0.33, STEEL, 8); cylX(0.034, 0.02, s * 0.475, WF.r, WF.z, STEEL, 6);          // boulon de siège, moyeu avant
        for (const y of [0.095, 0.185]) cylY(0.013, 0.008, s * 0.424, y + 0.011, WF.z, GOLD, 6);
        cylX(0.0315, 0.018, s * 0.34, WB.r, WB.z, GUN, 10);
      }
      if (eau) for (const q of [[0.45, 0.414, -0.265], [-0.29, 0.392, -0.38]]) ball(0.0185, q[0], q[1], q[2], STEEL);          // colliers des durites d'eau
      if (!el) box(0.205, 0.006, 0.018, 0.05, 0.196, 0.27, BLACK), box(0.205, 0.006, 0.018, 0.05, 0.196, 0.4, BLACK);          // sangles du réservoir
      rb(0.07, 0.05, 0.04, 0.01, 0.12, 0.09, 0.47, BLACK); pipe([[0.12, 0.1, 0.49], [0.15, 0.09, 0.55], [0.17, 0.11, 0.62]], 0.005, RED, 5);          // boîtier et faisceau
      for (const x of [-0.04, 0, 0.04]) cylZ(0.0045, 0.004, 0.05 + x, 0.045 + 0.062, 0.832, CHROME, 6);
      for (let k = 0; k < (L >= 3 ? 9 : 5); k++) { const n = L >= 3 ? 9 : 5, z = -0.29 - 0.22 * k / (n - 1); box(0.017, 0.006, 0.012, -0.455, 0.2145 - 0.0305 * (k / (n - 1) - 0.5) * 1.0, z, STEEL, -0.14); }          // maillons
    }

    /* ---------- réservoir, pédales, colonne, volant ---------- */
    if (!el) rb(0.2, 0.13, 0.2, 0.03, 0.05, 0.128, 0.32, TANK); if (L >= 1 && !el) cylY(0.028, 0.022, 0.09, 0.203, 0.35, RED, 12); if (L >= 3 && !el) pipe([[0.0, 0.2, 0.3], [-0.12, 0.17, 0.2], [-0.3, 0.12, 0.05], [-0.36, 0.19, -0.08]], 0.005, BRASS, 6);
    if (L >= 1) for (const s of [1, -1]) { pipe([[0.05 + s * 0.11, 0.075, 0.7], [0.05 + s * 0.12, 0.16, 0.7], [0.05 + s * 0.12, 0.235, 0.675]], 0.0075, CHROME, 0, 2); box(0.06, 0.05, 0.01, 0.05 + s * 0.12, 0.215, 0.672, s > 0 ? RED : acc, -0.35); }
    pipe([[0.05, 0.105, 0.52], [0.05, 0.463, 0.2]], 0.0095, CHROME, 0, 1);
    { const V = new THREE.Matrix4().makeRotationX(0.84).premultiply(M.makeTranslation(0.05, 0.472, 0.192).clone()), ad = (g, col) => B.addGeo(g, V, () => col, 0), rr = 0.148, ns = [6, 8, 14, 22, 32][L], pts = [];
      for (let i = 0; i < ns; i++) { const a = i / ns * TAU + Math.PI / 2; pts.push(new THREE.Vector3(Math.cos(a) * rr, Math.min(rr * 0.82, Math.max(-rr, Math.sin(a) * rr)), 0)); }
      ad(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5), ns, 0.0135, [3, 4, 5, 6, 8][L], true), BLACK);
      if (L >= 1) for (const a of [0.1, Math.PI - 0.1, -Math.PI / 2]) ad(new THREE.BoxGeometry(rr - 0.01, 0.026, 0.006).translate((rr - 0.01) / 2, 0, 0).rotateZ(a), STEEL);
      ad(new THREE.BoxGeometry(0.085, 0.06, 0.022).translate(0, 0.005, -0.012), BLACK); if (L >= 2) { ad(new THREE.BoxGeometry(0.068, 0.034, 0.003).translate(0, 0.012, -0.0245), SCREEN); for (const x of [-0.024, 0, 0.024]) ad(new THREE.CylinderGeometry(0.005, 0.005, 0.005, 8).rotateX(Math.PI / 2).translate(x, -0.015, -0.0245), x ? RED : GOLD); ad(new THREE.BoxGeometry(0.03, 0.012, 0.029).translate(0, rr * 0.82, 0), acc); } }

    /* ---------- mode Kart fun : ce qui change d'un kart à l'autre (rien en carrière) ---------- */
    function slab(P, x, t, col) {          // plaque découpée, debout dans l'axe : P = [y, z] du contour, convexe
      const A = P.map(([y, z]) => [x + t / 2, y, z]), C = P.map(([y, z]) => [x - t / 2, y, z]), n = P.length;
      for (let i = 1; i + 1 < n; i++) { tri(A[0], A[i], A[i + 1], col, [1, 0, 0], 0); tri(C[0], C[i], C[i + 1], col, [-1, 0, 0], 0); }
      const cy = P.reduce((a, p) => a + p[0], 0) / n, cz = P.reduce((a, p) => a + p[1], 0) / n;
      for (let i = 0; i < n; i++) { const k = (i + 1) % n, h = [0, (P[i][0] + P[k][0]) / 2 - cy, (P[i][1] + P[k][1]) / 2 - cz]; tri(A[i], C[i], C[k], col, h, 0); tri(A[i], C[k], A[k], col, h, 0); }
    }
    function cone(r, h, x, y, z, col, rx, rz) { geo(new THREE.CylinderGeometry(0, r, h, Math.max(4, Math.min(10, sg))), x, y, z, col, rx, 0, rz); }
    function extras() {
      if (FK === 1) {          // requin : aileron, yeux, dents
        slab([[0.24, -0.8], [0.24, -0.99], [0.66, -1.04], [0.62, -0.95]], 0, 0.03, body);
        for (const s of [1, -1]) { ball(0.05, s * 0.25, 0.225, 0.8, WHITE); ball(0.026, s * 0.262, 0.238, 0.838, BLACK); for (let i = 0; i < 3; i++) cone(0.02, 0.05, s * (0.03 + i * 0.056), 0.125, 0.915, WHITE, Math.PI, 0); }
      } else if (FK === 2) {          // fusée : deux réacteurs et leurs ailettes
        for (const s of [1, -1]) {
          const x = s * 0.33; cylZ(0.085, 0.5, x, 0.56, -0.78, WHITE); cone(0.085, 0.16, x, 0.56, -0.45, RED, Math.PI / 2, 0); cylZ(0.066, 0.06, x, 0.56, -1.045, GUN); cylZ(0.05, 0.064, x, 0.56, -1.046, GOLD);
          slab([[0.62, -0.72], [0.62, -0.98], [0.8, -1.02], [0.76, -0.94]], x, 0.02, RED); pipe([[x, 0.5, -0.7], [s * 0.3, 0.3, -0.72]], 0.016, STEEL);
        }
      } else if (FK === 3) {          // rétro : gros phares, calandre, pots verticaux
        for (const s of [1, -1]) { ball(0.075, s * 0.3, 0.27, 0.78, CHROME, 1, 1, 0.8); cylZ(0.06, 0.012, s * 0.3, 0.27, 0.842, [1, 0.95, 0.78]); cylY(0.026, 0.52, s * 0.42, 0.45, -0.84, CHROME); cylY(0.032, 0.03, s * 0.42, 0.72, -0.84, GUN); }
        rb(0.26, 0.17, 0.05, 0.02, 0, 0.27, 0.82, CHROME); for (let i = -2; i <= 2; i++) box(0.014, 0.13, 0.01, i * 0.045, 0.27, 0.848, BLACK);
      } else if (FK === 4) {          // taureau : cornes et anneau
        for (const s of [1, -1]) pipe([[s * 0.13, 0.24, 0.8], [s * 0.3, 0.3, 0.83], [s * 0.39, 0.42, 0.87], [s * 0.36, 0.53, 0.92]], [0.045, 0.04, 0.026, 0.006], (x, y) => (y > 0.46 ? GUN : [0.93, 0.88, 0.76]), 7);
        { const g = new THREE.TorusGeometry(0.045, 0.01, 6, L >= 2 ? 16 : 8); geo(g, 0, 0.09, 0.945, GOLD); }
        for (const s of [1, -1]) box(0.09, 0.02, 0.02, s * 0.13, 0.225, 0.86, BLACK, 0, 0, s * 0.35);
      } else if (FK === 5) {          // dragon : ailes, crête, naseaux
        for (const s of [1, -1]) {
          const a = [s * 0.36, 0.42, -0.62], F = [[s * 0.62, 0.86, -0.72], [s * 0.86, 0.72, -0.86], [s * 0.82, 0.56, -0.95], [s * 0.6, 0.42, -0.96]];
          for (let i = 0; i + 1 < F.length; i++) for (const h of [-1, 1]) tri(a, F[i], F[i + 1], i & 1 ? acc : body, [0, h * 0.2, h], 0); for (const q of F) pipe([a, q], [0.014, 0.006], PLAS);
          ball(0.022, s * 0.06, 0.2, 0.86, BLACK); cone(0.03, 0.1, s * 0.22, 0.27, 0.74, GOLD, -0.5, 0);
        }
        for (let i = 0; i < 4; i++) cone(0.04, 0.12, 0, 0.29 + 0.01 * i, -0.8 - i * 0.055, i & 1 ? acc : GOLD, -0.35, 0);
      }
    }
    /* pièces assemblées : on les reconnaît de loin, et de dos */
    function parts() {
      if (CH === 1) for (const s of [1, -1]) for (const [u, v] of [[0, 1], [0.1, 0.8], [0.2, 0.6]]) tri([s * 0.5, 0.2, -0.5 - u], [s * (0.56 + 0.16 * v), 0.3 + 0.36 * v, -0.86 - u], [s * 0.5, 0.2, -0.64 - u], u === 0.1 ? acc : WHITE, [s, 0.3, 0], 0), tri([s * 0.5, 0.2, -0.5 - u], [s * (0.56 + 0.16 * v), 0.3 + 0.36 * v, -0.86 - u], [s * 0.5, 0.2, -0.64 - u], u === 0.1 ? acc : WHITE, [-s, -0.3, 0], 0);          // plume : deux petites ailes
      else if (CH === 2) { rb(1.34, 0.2, 0.06, 0.02, 0, 0.16, 1, GOLD); for (let i = -4; i <= 4; i++) if (i & 1) box(0.11, 0.2, 0.008, i * 0.148, 0.16, 1.034, BLACK, 0, 0, 0.5); for (const s of [1, -1]) { box(0.06, 0.06, 0.18, s * 0.34, 0.14, 0.9, GUN); rb(0.09, 0.16, 0.66, 0.03, s * 0.72, 0.16, 0, GOLD); } }          // bulldozer : la lame et les flancs
      else if (CH === 3) { cone(0.13, 0.5, 0, 0.16, 1.1, acc, Math.PI / 2, 0); for (const s of [1, -1]) slab([[0.22, -0.62], [0.22, -0.98], [0.5, -1.1], [0.46, -0.98]], s * 0.56, 0.025, acc); }          // flèche : un nez pointu, deux dérives
      else if (CH === 4) { rb(1.3, 0.03, 0.24, 0.012, 0, 0.78, -0.92, acc, -0.18); for (const s of [1, -1]) { slab([[0.66, -0.8], [0.66, -1.06], [0.86, -1.08], [0.84, -0.8]], s * 0.65, 0.02, body); pipe([[s * 0.3, 0.2, -0.8], [s * 0.32, 0.77, -0.92]], 0.014, GUN); } }          // glisseur : grand aileron
      if (RO === 3 && L >= 1) for (const w of [WF, WB]) for (const s of [1, -1]) for (let k = 0; k < 10; k++) { const a = k * TAU / 10; geo(new THREE.BoxGeometry(w.w * 0.9, 0.022, 0.03), s * w.x, w.r + Math.cos(a) * w.r, w.z + Math.sin(a) * w.r, GUN, a); }          // crampons
      if (RO === 4) for (const w of [WF, WB]) for (const s of [1, -1]) geo(new THREE.TorusGeometry(w.r * 0.76, w.r * 0.16, L >= 2 ? 5 : 3, L >= 2 ? 22 : 9).scale(1, 1, 0.3), s * (w.x + w.w / 2), w.r, w.z, [1, 0.45, 0.78], 0, Math.PI / 2);          // savonnettes : flancs roses
      if (MO === 1) cylX(0.085, 0.03, -0.28, 0.2, -0.4, [0.3, 0.95, 0.6]);
      else if (MO === 2) { rb(0.34, 0.2, 0.26, 0.03, 0, 0.5, -0.78, GUN); for (const s of [1, -1]) for (let i = 0; i < 3; i++) pipe([[s * 0.15, 0.53, -0.7 - i * 0.08], [s * 0.27, 0.56, -0.7 - i * 0.08], [s * 0.3, 0.76, -0.76 - i * 0.08]], 0.026, CHROME, 7); rb(0.16, 0.1, 0.2, 0.03, 0, 0.65, -0.78, acc); }          // gros bloc : six pots debout
      else if (MO === 3) { geo(new THREE.TorusGeometry(0.13, 0.055, L >= 2 ? 8 : 5, L >= 2 ? 18 : 9), 0, 0.5, -0.84, CHROME); cylZ(0.1, 0.1, 0, 0.5, -0.84, BLACK); for (let k = 0; k < 6; k++) box(0.016, 0.17, 0.014, 0, 0.5, -0.9, GOLD, 0, 0, k * Math.PI / 6); pipe([[0, 0.38, -0.82], [0, 0.28, -0.76]], 0.03, GUN); }          // turbine
      else if (MO === 4) { for (const s of [1, -1]) { cylZ(0.036, 0.3, s * 0.14, 0.42, -0.88, RED); cylZ(0.028, 0.304, s * 0.14, 0.42, -0.882, BLACK); } rb(0.2, 0.09, 0.14, 0.03, 0, 0.42, -0.76, RED); }          // nerveux : petit moteur rouge à deux sorties
    }
    function hat(x, y, z) {
      if (FS === 1) for (let i = 0; i < 7; i++) { const a = -0.75 + i * 0.3, h = 0.07 + 0.03 * Math.sin(i / 6 * Math.PI); box(0.022, h + 0.03, 0.05, x, y + Math.cos(a) * (0.13 + h / 2), z - Math.sin(a) * (0.145 + h / 2), i & 1 ? GOLD : RED, -a); }          // crête
      else if (FS === 2) for (const s of [1, -1]) { cone(0.045, 0.11, x + s * 0.075, y + 0.155, z, [0.9, 0.42, 0.1], 0, -s * 0.3); cone(0.026, 0.07, x + s * 0.076, y + 0.15, z + 0.024, WHITE, 0, -s * 0.3); }          // oreilles de renard
      else if (FS === 3) { cylY(0.082, 0.04, x, y + 0.135, z - 0.01, GOLD, 12, 0.092); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cone(0.024, 0.06, x + Math.sin(a) * 0.078, y + 0.182, z - 0.01 + Math.cos(a) * 0.078, GOLD, 0, 0); if (L >= 2) ball(0.011, x + Math.sin(a) * 0.08, y + 0.218, z - 0.01 + Math.cos(a) * 0.08, RED); } }          // couronne
      else if (FS === 4) { for (const s of [1, -1]) pipe([[x + s * 0.11, y + 0.05, z - 0.01], [x + s * 0.18, y + 0.07, z - 0.01], [x + s * 0.21, y + 0.16, z], [x + s * 0.17, y + 0.23, z + 0.01]], [0.034, 0.03, 0.018, 0.004], [0.93, 0.88, 0.76], 7); }          // cornes de Viking
      else if (FS === 5) { cylY(0.009, 0.08, x, y + 0.17, z, STEEL, 6); for (const a of [0.5, 0.5 + Math.PI / 2]) box(0.3, 0.006, 0.034, x, y + 0.212, z, a > 1 ? GOLD : RED, 0, a, 0); ball(0.018, x, y + 0.218, z, WHITE); }          // hélice
    }

    /* ---------- pilote ---------- */
    extras(); if (CH || RO || MO) parts();
    HEAD_LOG = HEAD.map((v) => v * (type && type.k || 1)); if (CarLOD.park) helm([0.07, 0.215, -0.2], 0); else pilot();
    function pilot() {
      const X = 0.07, suit = cust ? suitCol(body) : body, dark = suit.map((v) => v * 0.72), trim = Math.abs(lumOf(acc) - lumOf(suit)) > 0.12 ? acc : WHITE, boot = PLAS, gs = cust ? cust.gst | 0 : 0, glove = gs === 2 ? GOLD : gs === 3 ? [0.8, 0.84, 0.9] : gs === 4 ? [0.2, 1, 0.35] : cust && cust.glv >= 0 ? rgb(cust.glv) : BLACK, cuff = gs === 4 ? [1, 0.2, 0.7] : gs === 1 ? (cust.hc2 >= 0 ? rgb(cust.hc2) : WHITE) : trim;
      B.arms = true;
      if (Pilotes.prend(L, Object.assign((lv.mdl | 0) === 2 ? { hip: [X, 0.235, -0.197], wheel: [0.05, 0.472, 0.18, 0.148, 0.84], feet: [0.21, 0.16, 0.57] } : { hip: [X, 0.198, -0.197], wheel: [0.05, 0.472, 0.18, 0.148, 0.84], feet: [0.2, 0.13, 0.6] }, { head: HEAD, suit, trim, glove }))) { helm(HEAD, 1); return; }          // le vrai corps ; mini-kart (modèle 2) : assis plus haut, sinon les jambes traversaient sa petite coque (06k-pilotes.js)
      /* buste : anneaux ovales le long du dos, du bassin au cou */
      const T = [[0.115, -0.2, 0.11, 0.085], [0.17, -0.27, 0.152, 0.112], [0.27, -0.315, 0.142, 0.1], [0.37, -0.345, 0.15, 0.106], [0.47, -0.372, 0.168, 0.112], [0.545, -0.39, 0.172, 0.1], [0.595, -0.4, 0.135, 0.082], [0.635, -0.403, 0.072, 0.066], [0.705, -0.396, 0.062, 0.062]].filter((r, i) => L >= 2 || i % 2 === 0), ns = [6, 6, 12, 16, 20][L], R = [];
      T.forEach(([y, z, a, b], i) => { const p = T[Math.max(0, i - 1)], q = T[Math.min(T.length - 1, i + 1)], dy = q[0] - p[0], dz = q[1] - p[1], n = Math.hypot(dy, dz), o = []; for (let j = 0; j < ns; j++) { const t = (j + 0.5) / ns * TAU, c = Math.cos(t) * a, d = Math.sin(t) * b * (Math.sin(t) > 0 ? 1 : 0.85); o.push([X + c, y - dz / n * d, z + dy / n * d]); } R.push(o); });
      const nr = R.length, NP = [2, 4, 7, 11, 14][L]; loft(R, (x, y, z, i, j) => (i >= nr - 2 ? dark : i < nr - 3 && Math.abs(Math.cos((j + 1) / ns * TAU)) > 0.8 ? trim : L >= 2 && i === 0 ? dark : L >= 2 && i === 4 ? trim : suit), 0);
      for (const s of [1, -1]) {
        /* bras : épaule, coude écarté, poignet ; main refermée sur la jante */
        const sh = [X + s * 0.165, 0.55, -0.385], el = [X + s * 0.265, 0.405, -0.13], wr = [0.05 + s * 0.168, 0.468, 0.115], hd = [0.05 + s * 0.148, 0.474, 0.168], n = [4, 5, 8, 11, 12][L];
        if (L) ball(0.06, sh[0], sh[1], sh[2], suit); pipe([sh, [mixn(sh[0], el[0], 0.55), mixn(sh[1], el[1], 0.5) + 0.004, mixn(sh[2], el[2], 0.5)], el, [mixn(el[0], wr[0], 0.5), mixn(el[1], wr[1], 0.5), mixn(el[2], wr[2], 0.5)], wr], [0.058, 0.05, 0.043, 0.041, 0.031], (x, y, z, i) => (L >= 2 && i === Math.round(NP * 0.2) ? trim : suit), n, NP, true);
        if (L >= 1) pipe([[mixn(el[0], wr[0], 0.8), mixn(el[1], wr[1], 0.8), mixn(el[2], wr[2], 0.8)], wr], [0.039, 0.036], cuff, n, 1, true);
        ball(0.036, hd[0], hd[1], hd[2] - 0.006, glove, 0.8, 0.95, 1.15);
        if (L >= 4) for (let k = 0; k < 4; k++) { const f = -0.036 + k * 0.021, y = hd[1] + f * 0.75, z = hd[2] - f * 0.66; pipe([[hd[0] + s * 0.026, y + 0.008, z + 0.008], [hd[0] + s * 0.012, y + 0.026, z + 0.028], [hd[0] - s * 0.012, y + 0.022, z + 0.022], [hd[0] - s * 0.018, y + 0.002, z]], 0.0098, glove, 6, 4, true); }          // doigts
        /* jambes : genoux de part et d'autre du volant, mollets sous la plaque, bottines sur les pédales */
        const hp = [X + s * 0.085, 0.135, -0.2], kn = [X + s * 0.18, 0.315, 0.2], an = [0.05 + s * 0.125, 0.145, 0.565];
        pipe([hp, [mixn(hp[0], kn[0], 0.5) + s * 0.012, mixn(hp[1], kn[1], 0.5) + 0.004, 0], kn, [mixn(kn[0], an[0], 0.35), mixn(kn[1], an[1], 0.35), mixn(kn[2], an[2], 0.35)], an], [0.082, 0.07, 0.056, 0.054, 0.038], (x, y, z, i, j) => (L >= 2 && i >= NP * 0.44 && i < NP * 0.58 ? dark : L >= 2 && i === Math.round(NP * 0.28) ? trim : suit), n, NP, true);
        pipe([[an[0], an[1] + 0.03, an[2] - 0.045], [an[0], an[1] - 0.004, an[2] + 0.02]], [0.043, 0.04], boot, n, 1, true);
        { const f = [[an[0], 0.105, 0.56, 0.034, 0.03], [an[0], 0.13, 0.6, 0.038, 0.036], [an[0], 0.17, 0.638, 0.04, 0.028], [an[0], 0.215, 0.652, 0.03, 0.018]], m = [4, 5, 7, 10, 12][L]; loft(f.map(([x, y, z, a, b]) => { const o = []; for (let j = 0; j < m; j++) { const t = (j + 0.5) / m * TAU, c = Math.cos(t) * a, d = Math.sin(t) * b; o.push([x + c, y + d * 0.55, z - d * 0.83]); } return o; }), (x, y, z, i, j) => (Math.sin((j + 1) / m * TAU) < -0.5 ? WHITE : i === 1 ? trim : boot), 0); }
      }
      if (L >= 2) {          // combinaison : fermeture et col
        const at = (t, w) => { const k = t * (T.length - 1), i = Math.min(T.length - 2, Math.floor(k)), f = k - i, a = T[i], b = T[i + 1], y = mixn(a[0], b[0], f), z = mixn(a[1], b[1], f), d = mixn(a[3], b[3], f) + 0.004; return [X + w, y + d * 0.25, z + d]; };
        for (let k = 2; k < 6; k++) { const a = at(k / 8, 0), b = at((k + 1) / 8, 0); pipe([a, b], 0.0045, WHITE, 4, 1); }
        { const g = new THREE.TorusGeometry(0.066, 0.016, 5, L >= 3 ? 16 : 10).rotateX(Math.PI / 2 - 0.1); geo(g, X, 0.632, -0.4, trim); }
      }
      helm(HEAD, 1);
    }
    /* casque : calotte, mentonnière, visière et son joint, aileron, prises d'air */
    function helm([x, y, z], worn) {
      const c1 = cust && cust.hc1 >= 0 ? rgb(cust.hc1) : cust ? acc : mix3(acc, [1, 1, 1], 0.12), c2 = cust && cust.hc2 >= 0 ? rgb(cust.hc2) : Math.abs(lumOf(c1) - lumOf(body)) > 0.15 ? body : WHITE, hp = cust ? cust.hpat | 0 : 1;
      const fine = hp >= 7 && L >= 2 && !!CUR_LV, tone = fine ? helmTone(x, y, z, 0.86, c1) : null;          // décors de créateur : le dessin commun à toutes les voitures (05d-livery.js), sur des facettes plus fines
      const E0 = L >= 3 ? [-0.8, -0.68, -0.52, -0.36, -0.2, -0.16, 0, 0.18, 0.34, 0.38, 0.52, 0.66, 0.8, 0.92, 0.985, 1] : L === 2 ? [-0.8, -0.5, -0.18, 0.1, 0.36, 0.62, 0.86, 1] : L ? [-0.8, -0.18, 0.36, 0.78, 1] : [-0.8, -0.18, 0.36, 1], nA = fine ? (hp >= 13 ? 96 : 48) : [8, 10, 18, 24, 30][L], AV = 1.22;          // hauteurs (sinus) ; la visière va de -0,18 à 0,36, sur ±70°
      const E = fine && hp >= 13 ? E0.flatMap((e, i) => { if (!i) return [e]; const a = E0[i - 1], n = Math.ceil((e - a) / 0.05); return Array.from({ length: n }, (_, k) => (k === n - 1 ? e : a + (e - a) * (k + 1) / n)); }) /* dessins fins des épreuves sur invitation */ : fine ? E0.flatMap((e, i) => (i && e - E0[i - 1] > 0.1 ? [(e + E0[i - 1]) / 2, e] : [e])) : E0;
      const az = []; const nv = Math.round(nA * AV / Math.PI / 2) * 2; for (let i = 0; i <= nv; i++) az.push(-AV + 2 * AV * i / nv); for (let i = 1; i < nA - nv; i++) az.push(AV + (TAU - 2 * AV) * i / (nA - nv)); az.push(TAU - AV);
      const P = E.map((s) => { const c = Math.sqrt(Math.max(0, 1 - s * s)); return az.map((a) => { const f = Math.cos(a), jaw = s < 0 ? smooth01(-s / 0.5) * smooth01((f - 0.1) / 0.8) : 0; return [x + Math.sin(a) * c * 0.126 * (1 - 0.05 * jaw), y + s * 0.138, z + f * c * (f > 0 ? 0.142 : 0.158) + jaw * 0.05]; }); });
      const mid = (a, b) => (a + b) / 2, isV = (i, j) => j < nv && mid(E[i], E[i + 1]) > -0.19 && mid(E[i], E[i + 1]) < 0.37;
      skin(P, (cx, cy, cz, i, j) => {
        const s = mid(E[i], E[i + 1]); if (isV(i, j)) return L >= 3 && (E[i] === -0.2 || E[i] === 0.34 || j === 0 || j === nv - 1) ? BLACK : VISOR; if (i === 0 && L >= 2) return BLACK;
        if (tone) return tone(cx, cy, cz, 0, 0, 0);
        const lx = cx - x, ly = cy - y, nz = (cz - z) / 0.15, w = Math.atan2(lx, cz - z);
        if (hp === 1) return (Math.abs(az[j] + az[j + 1]) < 0.35 || Math.abs(az[j] + az[j + 1] - TAU) < 0.35) && s > 0.3 ? c2 : c1; if (hp === 2) return ly > 0.01 ? c1 : c2; if (hp === 3) return nz > 0.15 && s < 0.62 ? c2 : c1;
        if (hp === 4) return ly > 0.075 ? (Math.abs(Math.sin(w * 5)) > 0.55 && ly > 0.1 ? GOLD : [0.9, 0.68, 0.12]) : c1; if (hp === 5) return (Math.floor(lx * 24 + 10) + Math.floor(ly * 24 + 10)) & 1 ? c2 : c1; if (hp === 6) return Math.abs(ly - 0.035 * (2 * Math.abs(((lx * 9 + 10) % 2) - 1) - 1)) < 0.022 ? c2 : c1; return c1;
      }, (cx, cy, cz) => [cx - x, cy - y, cz - z], 0);
      { const lo = P[0], c = [x, lo[0][1], z + 0.02]; for (let j = 0; j + 1 < lo.length; j++) tri(c, lo[j], lo[j + 1], BLACK, [0, -1, 0], 0); }
      if (FS) hat(x, y, z);
      if (L < 2) return;
      for (const s of [1, -1]) cylX(0.017, 0.012, x + s * 0.121, y + 0.014, z + 0.036, GUN, 12);          // pivots de visière
      { const Q = [[0.115, -0.1], [0.123, -0.15], [0.128, -0.192]].map(([h, d]) => [-0.075, -0.04, 0, 0.04, 0.075].map((q) => [x + q, y + h - Math.abs(q) * 0.45 - (d + 0.1) * 0.0, z + d + Math.abs(q) * 0.4])); skin(Q, c2, () => [0, 1, -0.2], 0); skin(Q, BLACK, () => [0, -1, 0.2], 0); }          // aileron
      if (L >= 3) { for (const q of [-0.034, 0, 0.034]) box(0.02, 0.012, 0.012, x + q, y - 0.075, z + 0.166 - Math.abs(q) * 0.3, BLACK); for (const s of [1, -1]) box(0.022, 0.01, 0.04, x + s * 0.045, y + 0.126, z + 0.03, BLACK, 0.25, 0, -s * 0.35); }          // prises d'air
      if (!worn) return;
    }
    return B.build();
  }
  const lumOf = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  return { build, HEAD };
})();

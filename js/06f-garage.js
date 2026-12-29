'use strict';
/* =====================================================================
   6f. LE DÉCOR DU GARAGE (Showroom, 15zl-accueil.js ; docs/MENUS.md)
   Trois lieux, selon la catégorie : l'atelier (ovales, terre, rallycross), le garage d'usine (circuits haut de gamme), la tente
   au paddock (kart, catégories pour rire). Tout le décor fixe tient dans un seul maillage, avec les matières des voitures
   (05n-finition.js : gomme, métal, carbone) : servantes à tiroirs, panneau d'outils, râtelier de roues, cric, compresseur, câbles.
   Le local de ton écurie, niveau par niveau, reprend ces meubles : 06l-locaux.js.
   Le râtelier garde une place libre (RACK) : le mécanicien y prend et y repose la roue qu'il change (06e-mecanos.js).
   ===================================================================== */
const BoxDecor = (() => {
  const RUB = [0.05, 0.05, 0.06], FLANK = [0.1, 0.1, 0.12], STEEL = [0.72, 0.74, 0.78], CHROME = [0.82, 0.84, 0.88], GUN = [0.34, 0.34, 0.36], BLACK = [0.035, 0.038, 0.045], CARB = [0.07, 0.08, 0.1];
  const RED = [0.62, 0.09, 0.11], GRAPH = [0.13, 0.15, 0.18], YEL = [0.95, 0.72, 0.05], ORANGE = [0.9, 0.4, 0.05], WHITE = [0.86, 0.88, 0.9], WOOD = [0.5, 0.36, 0.22];
  const RACK = { x: 0.4, y: 1.42, z: -6.45 };          // au milieu du mur du fond : les cartes du menu, à droite, ne le cachent plus
  const OUT = { shop: [4.2, 0.36, -3.26], factory: [4.2, 1.24, -3.3], paddock: [2.3, 0.36, -4.16] };          // la prise d'air où se branche le tuyau du pistolet (06e-mecanos.js)
  const arr = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
  /* petite boîte à outils de formes, posée sur un GeoBuilder */
  function kit(B) {
    const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), L = Math.max(1, CarLOD.lv), sg = [8, 12, 18, 24, 30][Math.min(4, L)];
    let ox = 0, oy = 0, oz = 0, ry = 0;
    const put = (g, x, y, z, c, rx, r2, rz) => { Q.setFromEuler(E.set(rx || 0, r2 || 0, rz || 0)); M.compose(P.set(x, y, z), Q, ONE); if (ry || ox || oy || oz) M.premultiply(new THREE.Matrix4().makeRotationY(ry).setPosition(ox, oy, oz)); B.addGeo(g, M, typeof c === 'function' ? c : () => c, 0); };
    const K = { L, put, at(x, y, z, r) { ox = x; oy = y; oz = z; ry = r || 0; return K; } };
    K.box = (w, h, d, x, y, z, c, a, b, e) => put(new THREE.BoxGeometry(w, h, d), x, y, z, c, a, b, e);
    /* boîte aux arêtes cassées : accroche la lumière */
    K.rbox = (w, h, d, r, x, y, z, c, a, b, e) => { const s = new THREE.Shape(), X = w / 2 - r, Y = h / 2 - r; s.moveTo(-X, -h / 2 + 0); s.lineTo(X, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -Y); s.lineTo(w / 2, Y); s.quadraticCurveTo(w / 2, h / 2, X, h / 2); s.lineTo(-X, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, Y); s.lineTo(-w / 2, -Y); s.quadraticCurveTo(-w / 2, -h / 2, -X, -h / 2); const g = new THREE.ExtrudeGeometry(s, { depth: d - r, bevelEnabled: true, bevelSize: r * 0.5, bevelThickness: r * 0.5, bevelOffset: -r * 0.5, bevelSegments: 2, curveSegments: 3 }); g.translate(0, 0, -(d - r) / 2); put(g, x, y, z, c, a, b, e); };
    K.cyl = (r, h, x, y, z, c, a, e, r2, n) => put(new THREE.CylinderGeometry(r2 == null ? r : r2, r, h, n || sg), x, y, z, c, a, 0, e);
    K.ball = (r, x, y, z, c) => put(new THREE.SphereGeometry(r, sg, Math.max(6, sg >> 1)), x, y, z, c);
    K.tube = (pts, r, c, n) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.4), n || Math.max(6, pts.length * 5), r, L >= 2 ? 8 : 5), 0, 0, 0, c);
    return K;
  }
  /* pneu (axe selon x ou debout), avec sa jante */
  function tyre(K, x, y, z, r, w, col, up, ry) {
    const h = w / 2, n = [10, 14, 20, 30, 40][Math.min(4, K.L)], P = [[r * 0.64, -h], [r * 0.88, -h], [r * 0.985, -h * 0.8], [r, 0], [r * 0.985, h * 0.8], [r * 0.9, h * 0.98], [r * 0.68, h], [r * 0.64, h * 0.88]];
    const g = new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(p[0], p[1])), n), rim = new THREE.LatheGeometry([[r * 0.65, h * 0.9], [r * 0.62, h * 0.7], [r * 0.58, -h * 0.4], [0.03, -h * 0.4]].map((p) => new THREE.Vector2(p[0], p[1])), n);
    if (!up) { g.rotateX(Math.PI / 2); rim.rotateX(Math.PI / 2); if (ry) { g.rotateY(ry); rim.rotateY(ry); } }
    K.put(g, x, y, z, col || RUB); K.put(rim, x, y, z, GUN);
    for (let i = 0; i < 5; i++) { const s = new THREE.BoxGeometry(r * 0.11, w * 0.16, r * 0.56); s.translate(0, h * 0.35, r * 0.31); s.rotateY(i * TAU / 5); if (!up) { s.rotateX(Math.PI / 2); if (ry) s.rotateY(ry); } K.put(s, x, y, z, STEEL); }
  }
  /* servante d'atelier : tiroirs, poignées, roulettes, outils posés dessus */
  function chest(K, x, z, ry, col, w, full) {
    K.at(x, 0, z, ry); const H = full ? 1.45 : 0.98;
    K.rbox(w, H - 0.14, 0.58, 0.02, 0, 0.14 + (H - 0.14) / 2, 0, col); let y = 0.2; const hs = full ? [0.26, 0.2, 0.2, 0.15, 0.12, 0.12, 0.1] : [0.22, 0.18, 0.14, 0.1, 0.08];
    for (const h of hs) { K.rbox(w - 0.09, h - 0.014, 0.02, 0.006, 0, y + h / 2, 0.292, (cx, cy, cz, nx, ny, nz) => (nz > 0.5 ? col.map((v) => v * 1.12) : BLACK)); K.rbox(w - 0.16, 0.022, 0.026, 0.006, 0, y + h - 0.03, 0.312, STEEL); y += h; }
    K.rbox(w + 0.05, 0.035, 0.63, 0.01, 0, H + 0.02, 0, BLACK); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { K.cyl(0.06, 0.04, sx * (w / 2 - 0.1), 0.06, sz * 0.2, RUB, 0, Math.PI / 2); K.box(0.05, 0.06, 0.05, sx * (w / 2 - 0.1), 0.115, sz * 0.2, STEEL); }
    K.tube([[w / 2, H - 0.12, -0.18], [w / 2 + 0.07, H - 0.12, -0.18], [w / 2 + 0.07, H - 0.12, 0.18], [w / 2, H - 0.12, 0.18]], 0.012, CHROME);
    const t = H + 0.045; if (!full) { K.cyl(0.032, 0.17, -w * 0.32, t + 0.085, -0.12, [0.1, 0.35, 0.75]); K.cyl(0.012, 0.05, -w * 0.32, t + 0.19, -0.12, WHITE); K.cyl(0.035, 0.2, -w * 0.2, t + 0.1, -0.16, ORANGE); K.cyl(0.045, 0.1, w * 0.36, t + 0.05, -0.14, WHITE); K.box(0.3, 0.015, 0.2, w * 0.1, t + 0.008, 0.02, GRAPH); for (let i = 0; i < 4; i++) K.cyl(0.013 + i * 0.002, 0.05, w * 0.02 + i * 0.05, t + 0.035, 0.0, CHROME); K.box(0.02, 0.012, 0.26, -w * 0.02, t + 0.01, 0.14, CHROME, 0, 1.1); K.box(0.16, 0.05, 0.11, w * 0.28, t + 0.025, 0.12, [0.75, 0.12, 0.12], 0, 0.3); }
    K.at(0, 0, 0);
  }
  /* panneau d'outils accroché au mur : clés plates, marteaux, tournevis, pinces */
  function toolBoard(K, x, y, z, w) {
    K.at(x, y, z); K.rbox(w, 1.1, 0.03, 0.01, 0, 0, 0, [0.2, 0.23, 0.28]);
    if (K.L >= 2) for (let i = 0; i < Math.floor(w / 0.14); i++) for (let j = 0; j < 7; j++) K.box(0.012, 0.012, 0.004, -w / 2 + 0.09 + i * 0.14, -0.45 + j * 0.15, 0.017, BLACK);
    let u = -w / 2 + 0.13; const n = Math.floor((w * 0.56) / 0.085);
    for (let i = 0; i < n; i++) { const h = 0.42 - i * 0.019; K.box(0.018, h - 0.04, 0.01, u, 0.43 - h / 2, 0.03, STEEL); K.cyl(0.022, 0.012, u, 0.43, 0.03, STEEL, Math.PI / 2, 0, null, 10); K.box(0.045, 0.045, 0.012, u, 0.43 - h, 0.03, STEEL, 0, 0, 0.6); K.box(0.012, 0.03, 0.014, u, 0.42 - h, 0.031, [0.2, 0.23, 0.28], 0, 0, 0.6); u += 0.085; }
    for (let i = 0; i < 4; i++) { const px = u + 0.06 + i * 0.12, c = [RED, YEL, [0.1, 0.35, 0.75], RED][i]; K.cyl(0.016, 0.12, px, 0.36, 0.035, c); K.cyl(0.006, 0.16, px, 0.22, 0.035, CHROME); }
    for (let i = 0; i < 3; i++) { const px = -w / 2 + 0.24 + i * 0.3; K.cyl(0.013, 0.32, px, -0.26, 0.035, i === 1 ? [0.8, 0.5, 0.2] : BLACK); K.box(0.13, 0.05, 0.045, px, -0.1, 0.04, GUN); }
    for (let i = 0; i < 3; i++) { const px = w / 2 - 0.2 - i * 0.24; for (const s of [-1, 1]) K.tube([[px + s * 0.005, -0.12, 0.035], [px + s * 0.03, -0.22, 0.035], [px + s * 0.022, -0.36, 0.035]], 0.01, i % 2 ? RED : ORANGE); K.box(0.035, 0.07, 0.015, px, -0.08, 0.035, STEEL); }
    K.at(0, 0, 0);
  }
  /* râtelier : deux étages de roues, une place libre ; w : constructeur de roue propre à la catégorie, ou rien */
  function rack(K, blanket) {
    const n = 4, st = 0.74, x0 = RACK.x - st, yB = RACK.y - 0.86;
    for (const y of [yB - 0.31, yB + 0.55]) for (const z of [-6.62, -6.3]) K.cyl(0.02, n * st + 0.1, x0 + (n - 1) * st / 2, y, z, STEEL, 0, Math.PI / 2);
    for (let i = 0; i <= n; i += 2) for (const z of [-6.68, -6.24]) { const x = x0 - st / 2 + i * st; K.box(0.045, 1.95, 0.045, x, 0.975, z, GUN); K.box(0.12, 0.02, 0.12, x, 0.01, z, GUN); }
    const L = []; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) if (!(j === 1 && i === 1)) L.push([x0 + i * st, yB + j * 0.86]);
    if (blanket !== 'own') for (const [x, y] of L) tyre(K, x, y, RACK.z, 0.33, 0.3, blanket);
    return L;
  }
  /* cric rouleur, pistolet pneumatique au sol, compresseur, extincteur, poubelle, chandelles */
  function jack(K, x, z, ry) { K.at(x, 0, z, ry); K.rbox(0.3, 0.09, 0.78, 0.02, 0, 0.1, 0, RED); K.box(0.1, 0.05, 0.42, 0, 0.17, 0.1, STEEL, -0.12); K.cyl(0.055, 0.03, 0, 0.21, 0.3, GUN); for (const sx of [-1, 1]) for (const [zz, r] of [[0.32, 0.05], [-0.32, 0.04]]) K.cyl(r, 0.04, sx * 0.17, r, zz, GUN, 0, Math.PI / 2); K.tube([[0, 0.14, -0.36], [0, 0.5, -0.6], [0, 0.95, -0.82]], 0.016, CHROME); K.cyl(0.018, 0.26, 0, 0.95, -0.82, BLACK, 0, Math.PI / 2); K.at(0, 0, 0); }
  /* compresseur : cuve sur roues, moteur, courroie et son carter, manomètres, prise d'air en laiton face à la voiture (OUT) */
  function compressor(K, x, z) {
    const T = [0.12, 0.3, 0.62]; K.at(x, 0, z, 0); K.cyl(0.21, 0.85, 0, 0.36, 0, T, 0, Math.PI / 2); for (const s of [-1, 1]) K.ball(0.2, s * 0.42, 0.36, 0, T);
    K.rbox(0.3, 0.24, 0.24, 0.03, 0.12, 0.72, 0, GRAPH); if (K.L >= 2) for (let i = 0; i < 7; i++) K.box(0.012, 0.2, 0.26, 0.02 + i * 0.034, 0.72, 0, GUN); K.cyl(0.085, 0.24, -0.22, 0.68, 0, GUN, 0, Math.PI / 2); K.rbox(0.05, 0.34, 0.3, 0.02, -0.38, 0.72, 0, RED);
    for (const s of [-1, 1]) K.cyl(0.09, 0.05, 0.34 * s, 0.09, -0.19, RUB, Math.PI / 2, 0); for (const s of [-1, 1]) K.box(0.04, 0.17, 0.04, 0.34 * s, 0.085, 0.17, BLACK); K.tube([[0.5, 0.5, -0.12], [0.72, 0.72, -0.12], [0.74, 0.74, 0], [0.72, 0.72, 0.12], [0.5, 0.5, 0.12]], 0.014, CHROME);
    for (const s of [0, 1]) { K.cyl(0.036, 0.022, 0.12 + s * 0.11, 0.6, 0.2, BLACK, Math.PI / 2, 0); K.cyl(0.03, 0.004, 0.12 + s * 0.11, 0.6, 0.213, WHITE, Math.PI / 2, 0); K.box(0.003, 0.024, 0.003, 0.12 + s * 0.11, 0.606, 0.217, RED, 0, 0, s ? 0.8 : -0.5); } K.tube([[0.25, 0.7, 0.12], [0.22, 0.66, 0.2], [0.17, 0.6, 0.18]], 0.008, CHROME);
    K.cyl(0.022, 0.07, 0, 0.36, 0.215, [0.78, 0.58, 0.2], Math.PI / 2, 0); K.cyl(0.016, 0.03, 0, 0.36, 0.25, CHROME, Math.PI / 2, 0); K.at(0, 0, 0);
  }
  /* deux bouteilles d'air sur leur chariot, détendeur et manomètres (garage d'usine) */
  function bottles(K, x, z) {
    K.at(x, 0, z); for (const s of [-1, 1]) { K.cyl(0.115, 1.12, s * 0.13, 0.68, 0, s < 0 ? GRAPH : [0.55, 0.58, 0.62]); K.ball(0.114, s * 0.13, 1.24, 0, s < 0 ? GRAPH : [0.55, 0.58, 0.62]); K.cyl(0.03, 0.12, s * 0.13, 1.38, 0, [0.78, 0.58, 0.2]); K.cyl(0.045, 0.02, s * 0.13, 1.45, 0, BLACK); K.cyl(0.1, 0.05, s * 0.29, 0.1, -0.14, RUB, 0, Math.PI / 2); }
    K.box(0.56, 0.03, 0.32, 0, 0.1, 0, RED); for (const y of [0.45, 0.95]) K.box(0.54, 0.045, 0.012, 0, y, 0.122, STEEL); for (const s of [-1, 1]) K.tube([[s * 0.27, 0.1, -0.14], [s * 0.27, 1.3, -0.14], [s * 0.2, 1.42, -0.2]], 0.014, RED, 4);
    K.tube([[-0.13, 1.4, 0], [-0.08, 1.4, 0.1], [0, 1.3, 0.13]], 0.01, [0.78, 0.58, 0.2]); K.tube([[0.13, 1.4, 0], [0.08, 1.4, 0.1], [0, 1.3, 0.13]], 0.01, [0.78, 0.58, 0.2]); K.rbox(0.07, 0.07, 0.06, 0.015, 0, 1.28, 0.14, [0.78, 0.58, 0.2]);
    for (const s of [-1, 1]) { K.cyl(0.034, 0.022, s * 0.065, 1.31, 0.16, BLACK, Math.PI / 2, 0); K.cyl(0.029, 0.004, s * 0.065, 1.31, 0.173, WHITE, Math.PI / 2, 0); } K.cyl(0.014, 0.05, 0, 1.24, 0.18, CHROME, Math.PI / 2, 0); K.at(0, 0, 0);
  }
  /* moteur en V sur son support : bloc, culasses, cache-culbuteurs, collecteurs, poulies, admission */
  function engine(K, x, z, ry) {
    if (K.L < 2) return;
    K.at(x, 0, z, ry); for (const s of [-1, 1]) { K.box(0.06, 0.06, 0.95, s * 0.3, 0.09, 0, GUN); for (const e of [-1, 1]) K.cyl(0.05, 0.035, s * 0.3, 0.05, e * 0.42, RUB, 0, Math.PI / 2); K.box(0.05, 0.62, 0.05, s * 0.26, 0.4, -0.05, GUN); } K.box(0.62, 0.06, 0.06, 0, 0.09, -0.1, GUN);
    K.rbox(0.36, 0.34, 0.56, 0.03, 0, 0.82, 0, [0.4, 0.42, 0.45]); K.rbox(0.28, 0.14, 0.5, 0.03, 0, 0.6, 0, GRAPH);
    for (const s of [-1, 1]) { K.rbox(0.17, 0.2, 0.55, 0.02, s * 0.2, 1.02, 0, STEEL, 0, 0, -s * 0.75); K.rbox(0.13, 0.07, 0.52, 0.02, s * 0.29, 1.12, 0, RED, 0, 0, -s * 0.75); for (let i = 0; i < 4; i++) K.tube([[s * 0.29, 0.95, -0.2 + i * 0.135], [s * 0.42, 0.86, -0.2 + i * 0.12], [s * 0.4, 0.66, -0.12 + i * 0.06]], 0.021, [0.55, 0.45, 0.36]); K.tube([[s * 0.4, 0.68, 0.1], [s * 0.39, 0.6, -0.1], [s * 0.36, 0.55, -0.42]], 0.036, [0.5, 0.42, 0.35]); }
    K.rbox(0.2, 0.1, 0.42, 0.03, 0, 1.13, 0, [0.6, 0.62, 0.66]); K.cyl(0.15, 0.08, 0, 1.25, 0, BLACK); K.cyl(0.155, 0.015, 0, 1.3, 0, CHROME); for (const [a, b, q] of [[0, 0.68, 0.085], [0.14, 0.85, 0.055], [-0.12, 0.88, 0.05], [0, 1.0, 0.045]]) K.cyl(q, 0.035, a, b, 0.31, GUN, Math.PI / 2, 0); K.tube([[-0.08, 0.68, 0.32], [-0.165, 0.89, 0.32], [0, 1.045, 0.32], [0.19, 0.86, 0.32], [0.08, 0.66, 0.32], [-0.08, 0.68, 0.32]], 0.008, BLACK, 24);
    K.at(0, 0, 0);
  }
  /* étagère : montants, quatre tablettes, cartons, bidons, caisses */
  function shelf(K, x, z, ry, w) {
    if (K.L < 2) return;          // niveau « Bas » : le fond reste nu
    K.at(x, 0, z, ry); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(0.04, 2.2, 0.04, a * w / 2, 1.1, b * 0.22, GUN);
    const C = [[0.62, 0.47, 0.3], [0.1, 0.3, 0.62], GRAPH, RED, [0.55, 0.42, 0.27], ORANGE]; for (let j = 0; j < 4; j++) { const y = 0.12 + j * 0.62; K.box(w + 0.02, 0.03, 0.48, 0, y, 0, STEEL); let u = -w / 2 + 0.08, i = j * 2; while (u < w / 2 - 0.25 && j < 4) { const b = 0.2 + ((i * 7) % 5) * 0.045, h = 0.18 + ((i * 5) % 4) * 0.06, c = C[i % 6]; if (i % 3 === 2) { K.cyl(0.08, 0.24, u + 0.09, y + 0.135, 0, c); K.cyl(0.025, 0.04, u + 0.09, y + 0.27, 0, BLACK); u += 0.21; } else { K.box(b, h, 0.36, u + b / 2, y + 0.015 + h / 2, 0, c); K.box(b * 0.5, h * 0.35, 0.004, u + b / 2, y + 0.015 + h * 0.5, 0.186, WHITE); u += b + 0.05; } i++; } }
    K.at(0, 0, 0);
  }
  /* petite desserte à roulettes, près de la voiture : douilles, écrous, chiffon, clé dynamométrique */
  function cart(K, x, z, ry, col) {
    K.at(x, 0, z, ry); for (const y of [0.24, 0.84]) { K.rbox(0.72, 0.03, 0.46, 0.01, 0, y, 0, col); for (const s of [-1, 1]) { K.box(0.72, 0.06, 0.012, 0, y + 0.03, s * 0.23, col); K.box(0.012, 0.06, 0.46, s * 0.36, y + 0.03, 0, col); } }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { K.box(0.03, 0.72, 0.03, a * 0.34, 0.5, b * 0.21, STEEL); K.cyl(0.05, 0.03, a * 0.32, 0.05, b * 0.19, RUB, 0, Math.PI / 2); K.box(0.02, 0.09, 0.03, a * 0.34, 0.11, b * 0.2, GUN); }
    for (let i = 0; i < 6; i++) K.cyl(0.014 + i * 0.0025, 0.05, -0.27 + i * 0.055, 0.88, -0.13, CHROME); K.cyl(0.012, 0.44, 0.02, 0.875, 0.1, CHROME, 0, Math.PI / 2); K.cyl(0.017, 0.12, -0.2, 0.875, 0.1, RED, 0, Math.PI / 2); K.cyl(0.024, 0.04, 0.24, 0.875, 0.1, GUN);
    K.rbox(0.15, 0.035, 0.12, 0.012, 0.22, 0.875, -0.08, WHITE, 0, 0.4); K.cyl(0.035, 0.18, 0.06, 0.95, -0.02, [0.1, 0.35, 0.75]); K.rbox(0.3, 0.16, 0.24, 0.02, -0.12, 0.34, 0, GRAPH); K.cyl(0.07, 0.2, 0.2, 0.36, 0, ORANGE); K.at(0, 0, 0);
  }
  /* rideau métallique sur le mur de gauche, avec ses glissières et son coffre */
  function shutter(K, z, w, h, X) { X = (X || -8.95) + 8.95; K.at(X, 0, 0); for (let i = 0; i < Math.round(h / 0.16); i++) K.box(0.05, 0.13, w, -8.95, 0.1 + i * 0.16, z, [0.62, 0.65, 0.7], 0, 0, 0.12); for (const s of [-1, 1]) K.box(0.12, h, 0.1, -8.94, h / 2, z + s * (w / 2 + 0.05), GUN); K.rbox(0.4, 0.42, w + 0.3, 0.03, -8.85, h + 0.2, z, GRAPH); K.box(0.08, 0.05, 0.4, -8.9, 0.6, z, BLACK); for (let i = 0; i < 6; i++) K.box(0.012, 0.2, 0.09, -8.87, 1.0, z - w / 2 - 0.05 + (i % 2) * (w + 0.1), i < 2 ? YEL : BLACK); K.at(0, 0, 0); }
  function stand(K, x, z, h) { for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; K.tube([[x + Math.cos(a) * 0.035, h - 0.05, z + Math.sin(a) * 0.035], [x + Math.cos(a) * 0.13, 0.012, z + Math.sin(a) * 0.13]], 0.013, RED, 2); } K.cyl(0.022, 0.12, x, h - 0.06, z, STEEL); K.box(0.09, 0.02, 0.05, x, h - 0.01, z, GUN); }
  /* lampe d'atelier sur pied */
  function lampStand(K, x, z, ry) { K.at(x, 0, z, ry); for (const a of [0, 2.1, 4.2]) K.tube([[0, 0.5, 0], [Math.cos(a) * 0.38, 0.02, Math.sin(a) * 0.38]], 0.012, YEL, 2); K.cyl(0.016, 1.5, 0, 1.2, 0, YEL); K.rbox(0.62, 0.05, 0.05, 0.01, 0, 1.95, 0, YEL); for (const s of [-1, 1]) { K.rbox(0.27, 0.2, 0.07, 0.015, s * 0.17, 1.86, 0.05, YEL, -0.15); K.box(0.22, 0.15, 0.01, s * 0.17, 1.855, 0.093, [0.9, 0.95, 1], -0.15); } K.at(0, 0, 0); }

  /* tout le décor fixe d'un lieu ; ti : couleurs de l'écurie ; o : { off : voiture sur chandelles, size : taille de la voiture, own : le râtelier reçoit les roues de la catégorie } */
  function build(tier, ti, o) {
    const old = GeoBuilder.tagMat; GeoBuilder.tagMat = true; const B = new GeoBuilder(); GeoBuilder.tagMat = old;
    const K = kit(B), GL = o.lv ? new GeoBuilder() : null, L = o.lv ? Locaux.fill(K, kit(GL), ti, o) : fill(K, tier, ti, o);          // o.lv : le local de l'écurie, de 1 à 5 (06l-locaux.js)
    const g = B.build(); CarFinish.prep(g); g.userData.rack = L; if (GL) g.userData.glow = GL.build(); return g;
  }
  /* o.lv : la même salle dans un local à plusieurs pièces ; le mur de gauche s'ouvre alors sur la suite */
  function fill(K, tier, ti, o) {
    const body = arr(ti.body), fx = tier === 'factory', pd = tier === 'paddock', suite = o.lv >= 3; let L = [];
    if (!pd) {
      const wall = fx ? [0.78, 0.81, 0.85] : [0.47, 0.51, 0.57], wal2 = wall.map((v) => v * 0.8), low = fx ? [0.2, 0.23, 0.28] : [0.13, 0.15, 0.19];
      /* murs en panneaux, plinthe, bande à la couleur de l'écurie, poteaux, poutres du plafond ; le côté de la caméra reste ouvert */
      const W = suite ? 20.05 : 22, X = suite ? 0.975 : 0;          // suite : le mur du fond s'arrête à la pièce voisine, qui a le sien
      for (let i = 0; i < 10; i++) { const c = suite && !i, w = c ? 0.25 : 2.17, x = c ? -8.93 : -9.9 + i * 2.2; K.box(w, 5.9, 0.06, x, 4.15, -7.03, wall); K.box(w, 1.16, 0.08, x, 0.6, -7.02, low); }
      K.box(W, 7.2, 0.02, X, 3.6, -7.08, wal2); K.box(W, 0.13, 0.1, X, 1.25, -7.0, body); K.box(W, 0.12, 0.12, X, 0.06, -6.98, BLACK);
      if (suite) {          // deux grandes ouvertures vers la suite, un pilier entre elles
        for (const [z, d] of [[-6.75, 0.6], [-3.45, 1.5], [0.6, 1.8]]) { K.box(0.16, 5.9, d, -9.03, 4.15, z, wall); K.box(0.18, 1.2, d, -9.02, 0.6, z, low); K.box(0.2, 0.13, d, -9.0, 1.25, z, body); K.box(0.2, 0.12, d, -8.98, 0.06, z, BLACK); }
        for (const [z, d] of [[-5.33, 2.26], [-1.5, 2.4]]) { K.box(0.16, 4.2, d, -9.03, 5.0, z, wall); K.box(0.24, 0.14, d + 0.1, -9.02, 2.87, z, GRAPH); for (const e of [-1, 1]) K.box(0.24, 2.9, 0.08, -9.02, 1.45, z + e * d / 2, GRAPH); }
      } else {
        for (let i = 0; i < 6; i++) { const z = -6 + i * 2.2; K.box(0.06, 5.9, 2.17, -9.03, 4.15, z, wall); K.box(0.08, 1.16, 2.17, -9.02, 0.6, z, low); }
        K.box(0.1, 0.13, 13.4, -9.0, 1.25, -0.4, body); K.box(0.12, 0.12, 13.4, -8.98, 0.06, -0.4, BLACK);
      }
      for (const z of [-4.9, -1.4, 2.1]) { K.box(W + 2 * !suite, 0.34, 0.16, X, 6.95, z, GRAPH); K.box(W + 2 * !suite, 0.03, 0.3, X, 6.77, z, GRAPH); }
      /* gaines et chemins de câbles au mur */
      K.cyl(0.16, W, X, 6.1, -6.75, STEEL, 0, Math.PI / 2); K.tube([[-8.9, 3.9, -6.9], [-3, 3.9, -6.9], [9, 3.9, -6.9]], 0.025, STEEL); K.tube([[-8.2, 3.9, -6.92], [-8.2, 1.4, -6.92]], 0.025, STEEL, 3); K.rbox(0.5, 0.7, 0.16, 0.02, -8.2, 1.95, -6.9, [0.55, 0.58, 0.62]);
      /* extincteur, trousse de secours */
      K.cyl(0.075, 0.42, -7.4, 1.72, -6.88, RED); K.ball(0.075, -7.4, 1.93, -6.88, RED); K.cyl(0.02, 0.08, -7.4, 2.03, -6.88, BLACK); K.tube([[-7.38, 2.03, -6.86], [-7.27, 1.9, -6.84], [-7.3, 1.6, -6.84]], 0.011, BLACK);
    }
    if (tier === 'shop') {
      chest(K, -6.3, -6.5, 0, RED, 1.25, true); chest(K, -4.85, -6.5, 0, RED, 1.35); chest(K, -3.35, -6.5, 0, RED, 1.35); toolBoard(K, -5.0, 2.16, -6.95, 2.7);
      L = rack(K, o.own ? 'own' : RUB); compressor(K, OUT.shop[0], OUT.shop[2] - 0.265); jack(K, -3.1, 1.7, 2.3); lampStand(K, -4.4, -3.1, 0.95); engine(K, 3.75, -6.1, -0.5); shelf(K, 5.6, -6.65, 0, 1.7); shelf(K, 7.5, -6.65, 0, 1.7); cart(K, -2.15, -1.75, 0.35, RED); if (!suite) shutter(K, 1.5, 3.4, 3.3);
      K.rbox(1.3, 0.8, 0.05, 0.02, -1.6, 0.42, -6.78, body, -0.12); K.rbox(1.2, 0.3, 0.05, 0.02, -1.5, 0.17, -6.62, GRAPH, -0.16);          // panneaux de carrosserie de rechange, contre le mur
      if (!suite) for (let i = 0; i < 3; i++) K.cyl(0.29, 0.86, -8.3, 0.43, -4.2 + i * 0.68, i === 1 ? [0.1, 0.28, 0.55] : GRAPH);
      { const z = suite ? 0.35 : -1.4; for (let i = 0; i < 4; i++) tyre(K, -8.35, 0.16 + i * 0.31, z, 0.34, 0.3, RUB, true); for (let i = 0; i < 3; i++) tyre(K, -8.25, 0.16 + i * 0.31, z + 0.8, 0.34, 0.3, RUB, true); }
    } else if (fx) {
      chest(K, -6.5, -6.5, 0, GRAPH, 1.3, true); chest(K, -5.05, -6.5, 0, GRAPH, 1.4); L = rack(K, o.own ? 'own' : body); jack(K, -3.1, 1.7, 2.3); bottles(K, OUT.factory[0], OUT.factory[2] - 0.205); cart(K, -2.3, -2.35, 0.35, GRAPH); shelf(K, 5.6, -6.65, 0, 1.7); if (!suite) shutter(K, 1.5, 3.4, 3.3); engine(K, 3.75, -6.1, -0.5);
      K.rbox(3.4, 0.05, 0.8, 0.01, -2.0, 0.76, -6.45, [0.16, 0.18, 0.22]); for (const x of [-3.6, -0.4]) { K.box(0.05, 0.74, 0.7, x, 0.37, -6.45, GUN); } K.box(3.1, 0.4, 0.03, -2.0, 0.5, -6.75, GRAPH);
      for (const x of [-3.05, -2.0, -0.95]) { K.rbox(0.98, 0.6, 0.04, 0.012, x, 1.2, -6.6, BLACK); K.box(0.05, 0.3, 0.05, x, 0.85, -6.65, GUN); K.box(0.3, 0.015, 0.18, x, 0.79, -6.62, GUN); K.box(0.42, 0.018, 0.14, x, 0.795, -6.25, BLACK); K.rbox(0.06, 0.03, 0.1, 0.008, x + 0.3, 0.8, -6.25, BLACK); }
      for (const x of [-2.75, -1.2]) { K.at(x, 0, -5.75, x > -2 ? 2.7 : 3.5); K.rbox(0.44, 0.07, 0.42, 0.02, 0, 0.5, 0, GRAPH); K.rbox(0.42, 0.5, 0.05, 0.02, 0, 0.84, -0.2, GRAPH, -0.1); K.cyl(0.025, 0.4, 0, 0.28, 0, GUN); for (let i = 0; i < 5; i++) K.tube([[0, 0.1, 0], [Math.cos(i * TAU / 5) * 0.27, 0.05, Math.sin(i * TAU / 5) * 0.27]], 0.014, GUN, 2); K.at(0, 0, 0); }
      { const z = suite ? 0.2 : -2.4; for (const d of [0, 0.9]) for (let i = 0; i < 4; i++) tyre(K, -8.3, 0.17 + i * 0.33, z + d, 0.35, 0.32, body, true); }
    } else {
      /* paddock : la nuit, sous l'auvent accroché au flanc du camion de l'écurie */
      const TR = [0.09, 0.11, 0.15]; K.rbox(14, 3.2, 2.4, 0.06, 0, 2.05, -8.25, TR); K.box(13.9, 0.5, 0.02, 0, 1.55, -7.03, body); K.box(13.6, 0.35, 2.2, 0, 0.32, -8.25, BLACK);
      for (let i = 0; i < 12; i++) K.box(0.02, 2.9, 0.012, -6.4 + i * 1.16, 2.05, -7.04, [0.2, 0.22, 0.26]); for (const x of [-5.2, -4.2, 4.2, 5.2]) { tyre(K, x, 0.48, -7.22, 0.48, 0.3, RUB); K.box(1.0, 0.04, 0.4, x, 1.02, -7.2, BLACK); }
      if (!o.tall) { K.box(6.1, 0.04, 8.4, 0, 3.17, -2.8, body); for (const x of [-3.05, 3.05]) K.box(0.03, 0.3, 8.4, x, 3.02, -2.8, body); K.box(6.1, 0.3, 0.03, 0, 3.02, 1.4, body);
      for (const x of [-2.95, 2.95]) { for (const z of [1.3, -2.8]) { K.cyl(0.03, 3.1, x, 1.57, z, STEEL); K.box(0.2, 0.02, 0.2, x, 0.01, z, STEEL); } K.cyl(0.025, 8.3, x, 3.1, -2.8, STEEL, Math.PI / 2, 0); } for (const z of [1.3, -0.8, -2.8, -4.8]) K.cyl(0.025, 5.9, 0, 3.12, z, STEEL, 0, Math.PI / 2);
        for (const z of [-0.8, -2.8]) { K.rbox(2.6, 0.06, 0.12, 0.01, 0, 3.06, z, GRAPH); K.box(2.5, 0.012, 0.08, 0, 3.025, z, [1, 0.95, 0.7]); } }          // rampes sous l'auvent (un camion monstre est trop haut pour la tente)
      K.rbox(2.0, 0.045, 0.8, 0.01, -5.4, 0.74, -6.1, WHITE); for (const x of [-6.25, -4.55]) for (const s of [-1, 1]) K.tube([[x, 0.72, -6.1 + s * 0.3], [x, 0.01, -6.1 - s * 0.3]], 0.014, STEEL, 2);
      K.rbox(0.5, 0.24, 0.26, 0.02, -5.9, 0.89, -6.1, RED); K.cyl(0.05, 0.22, -5.3, 0.87, -6.2, ORANGE); K.cyl(0.035, 0.18, -5.1, 0.85, -6.05, [0.1, 0.35, 0.75]); K.box(0.32, 0.02, 0.22, -4.8, 0.775, -6.05, BLACK);
      chest(K, -2.2, -6.3, 0, RED, 1.1); K.rbox(0.34, 0.42, 0.18, 0.03, -3.4, 0.21, -6.4, RED); K.tube([[-3.5, 0.42, -6.4], [-3.4, 0.5, -6.4], [-3.3, 0.42, -6.4]], 0.014, RED);
      compressor(K, OUT.paddock[0], OUT.paddock[2] - 0.265); for (const [x, z, n] of [[1.2, -6.4, 6], [1.62, -6.4, 5], [1.4, -6.05, 4]]) for (let i = 0; i < n; i++) tyre(K, x, 0.075 + i * 0.145, z, 0.15, 0.14, RUB, true);
      for (const [x, z] of [[-14, -16], [7, -19], [-26, -4]]) { K.box(0.16, 9, 0.16, x, 4.5, z, GRAPH); K.box(1.4, 0.5, 0.3, x, 9, z + 0.2, [1, 0.95, 0.7]); }
    }
    if (o.off) { const S = o.size, h = 0.33; for (const x of [-1, 1]) for (const z of [-0.95, 1.0]) stand(K, x * 0.5, z, h); }
    /* bandes au sol : la place de la voiture */
    if (!pd) { for (const s of [-1, 1]) K.box(0.1, 0.004, 7.2, s * 2.55, 0.003, 0, YEL); K.box(5.2, 0.004, 0.1, 0, 0.003, -3.6, YEL); }
    return L;
  }
  /* sol peint : dalles, joints, usure ; peint une fois par lieu */
  function floorTex(pd) {
    const c = document.createElement('canvas'), n = pd ? 512 : 1024; c.width = c.height = n; const x = c.getContext('2d'), rnd = (i) => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
    const T = pd ? 1 : 4, d0 = n / T;
    if (pd) { x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, n, n); } else for (let i = 0; i < T * T; i++) { const v = 214 + Math.round(rnd(i + 0.5) * 18); x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect((i % T) * d0, Math.floor(i / T) * d0, d0, d0); }          // chaque dalle a sa teinte
    for (let i = 0; i < (pd ? 5200 : 9000); i++) { const v = rnd(i), d = pd ? 90 + v * 110 : 195 + v * 55; x.fillStyle = 'rgba(' + d + ',' + d + ',' + d + ',' + (pd ? 0.55 : 0.3) + ')'; x.fillRect(rnd(i + 0.3) * n, rnd(i + 0.7) * n, pd ? 2 : 1 + v * 2, pd ? 2 : 1); }
    if (!pd) {          // joints, traces de roulage, taches d'huile effacées
      for (let i = 0; i < 9; i++) { x.strokeStyle = 'rgba(50,52,58,' + (0.05 + rnd(i) * 0.06) + ')'; x.lineWidth = 9; x.beginPath(); const X = rnd(i + 0.2) * n, Y = rnd(i + 0.6) * n; x.moveTo(X, Y); x.quadraticCurveTo(X + (rnd(i + 0.8) - 0.5) * 200, Y + 90, X + (rnd(i + 0.4) - 0.5) * 260, Y + 220); x.stroke(); }
      for (let i = 0; i < 7; i++) { const X = 60 + rnd(i + 5) * (n - 120), Y = 60 + rnd(i + 5.5) * (n - 120), R = 12 + rnd(i + 5.2) * 34, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(60,58,56,.2)'); g.addColorStop(0.8, 'rgba(60,58,56,.1)'); g.addColorStop(1, 'rgba(60,58,56,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, 2 * R, 2 * R); }
      x.strokeStyle = 'rgba(40,42,48,.5)'; x.lineWidth = 3; for (let i = 0; i <= T; i++) { x.beginPath(); x.moveTo(i * d0, 0); x.lineTo(i * d0, n); x.moveTo(0, i * d0); x.lineTo(n, i * d0); x.stroke(); }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(pd ? 24 : 4.5, pd ? 24 : 4.5); t.anisotropy = 8; return t;
  }
  /* pistolet pneumatique (nez vers +z), tablette, chiffon */
  function gunMesh(mat) { const old = GeoBuilder.tagMat; GeoBuilder.tagMat = true; const B = new GeoBuilder(); GeoBuilder.tagMat = old; const K = kit(B); K.cyl(0.042, 0.17, 0, 0, 0, RED, Math.PI / 2, 0); K.cyl(0.046, 0.03, 0, 0, -0.09, BLACK, Math.PI / 2, 0); K.cyl(0.036, 0.05, 0, 0, 0.1, STEEL, Math.PI / 2, 0, 0.024); K.cyl(0.02, 0.095, 0, 0, 0.1675, CHROME, Math.PI / 2, 0); K.cyl(0.0225, 0.012, 0, 0, 0.18, GUN, Math.PI / 2, 0); K.cyl(0.047, 0.012, 0, 0, 0.03, BLACK, Math.PI / 2, 0); K.box(0.03, 0.012, 0.09, 0, 0.044, -0.02, GRAPH); K.rbox(0.036, 0.15, 0.048, 0.012, 0, -0.1, -0.02, BLACK, 0.12); K.box(0.014, 0.035, 0.014, 0, -0.06, 0.02, STEEL); K.cyl(0.013, 0.035, 0, -0.18, -0.034, [0.78, 0.58, 0.2], 0.12, 0); /* raccord d'air : le tuyau (06e-mecanos.js) part d'ici */ const g = B.build(); CarFinish.prep(g); return new THREE.Mesh(g, mat); }
  return { build, fill, floorTex, gunMesh, kit, RACK, OUT, arr, C: { RUB, STEEL, CHROME, GUN, BLACK, RED, GRAPH, YEL, ORANGE, WHITE, WOOD }, P: { tyre, chest, toolBoard, rack, jack, compressor, engine, shelf, cart, shutter, lampStand } };
})();

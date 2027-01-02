'use strict';
/* =====================================================================
   6m. LE PADDOCK DU MENU PRINCIPAL (docs/MENUS.md)
   Le garage (06f-garage.js) ou le local de l'écurie (06l-locaux.js) est au milieu ; autour, un endroit par grande entrée du menu :
   la grille de départ (Course), le motorhome de l'écurie (Carrière), la fête foraine (FUN) et la scène au grand écran (En ligne).
   Paddock.lieu(G) dit où la caméra doit être ; Paddock.camera l'y fait glisser ; hors de ces écrans, tout est caché et ne coûte rien.
   Le décor tient dans deux maillages : ce que la lumière éclaire, et ce qui brille tout seul. Appelé à chaque image par Showroom.render.
   ===================================================================== */
const Paddock = (() => {
  const C = BoxDecor.C, { STEEL, GUN, BLACK, RED, GRAPH, YEL, WHITE, RUB } = C, mul = (c, k) => c.map((v) => v * k);
  const ASPH = [0.15, 0.155, 0.17], TRACK = [0.085, 0.088, 0.1], GRASS = [0.1, 0.19, 0.08], LEAF = [0.09, 0.2, 0.1], WARM = [1, 0.8, 0.48], COLD = [0.8, 0.9, 1], LAMP = [1, 0.97, 0.88];
  const BOW = [[0.95, 0.2, 0.3], [1, 0.55, 0.1], [1, 0.82, 0.12], [0.2, 0.78, 0.4], [0.15, 0.55, 0.95], [0.62, 0.3, 0.9]];
  /* ---------- où est quoi : x du centre de chaque endroit, selon la largeur du local ---------- */
  function plan(lv) { const l = lv >= 3 ? Locaux.plan(lv).end - 1.5 : lv ? -11 : -10, o = { l, carriere: l - 9, course: l - 35, fun: 23.5, ligne: 48 }; return o; }
  /* c, la place de la caméra ; a, ce qu'elle regarde */
  function vues(lv) {
    const P = plan(lv), at = (x, c, a) => ({ c: [x + c[0], c[1], c[2]], a: [x + a[0], a[1], a[2]] });
    return { accueil: at(0, lv === 1 ? [4.6, 2.3, 11] : [5.2, 2.1, lv === 2 ? 18.5 : 20.5], [1.1, lv === 1 ? 1.35 : 2.3, -1.5]), garage: at(0, [3.9, 1.7, 7.4], [0, 0.8, 0]), carriere: at(P.carriere, [3.6, 2.1, 11], [0, 1.75, -3]), course: at(P.course, [3.8, 1.5, 11.5], [-0.3, 2.6, -6]), fun: at(P.fun, [-3.8, 2.0, 13], [0, 3.1, -3]), ligne: at(P.ligne, [-3.4, 1.8, 13], [0, 2.9, -4]) };
  }
  /* l'entrée du menu montrée du doigt, de la souris ou au clavier ; les écrans qu'elle ouvre gardent le même lieu */
  const VERS = { tHome: 'carriere', tStory: 'carriere', tQuick: 'course', tFun: 'fun', tMulti: 'ligne', tGar: 'garage' };
  let vise = '';
  function lieu(G) {
    if (!G.titleOpen) vise = '';
    if (G.newcOpen || Garage.on(G)) return '';
    if (G.quickOpen) return G.qView === 'fun' ? 'fun' : G.qView === 'envie' || G.qView === 'cats' ? 'course' : '';
    if (G.m2Open) return G.m2Scr === 'multi' ? 'ligne' : '';
    return G.titleOpen ? VERS[vise] || 'accueil' : '';
  }
  /* la souris, puis le choix au clavier ou à la manette (15zzg-nav.js) ; au doigt, l'écran ouvert fait glisser la caméra */
  addEventListener('pointerover', (e) => { if (e.pointerType !== 'touch' && typeof Game !== 'undefined' && Game.titleOpen && e.target.closest) montre(e.target.closest('#title .mb,#title .tgo>*')); }, { passive: true });
  const montre = (e) => { if (Game.titleOpen) vise = e && VERS[e.id] ? e.id : ''; };

  /* ---------- le décor ---------- */
  function build(lv, tier, ti) {
    const old = GeoBuilder.tagMat; GeoBuilder.tagMat = true; const B = new GeoBuilder(); GeoBuilder.tagMat = old; const S = new GeoBuilder(), K = BoxDecor.kit(B), E = BoxDecor.kit(S), M = Locaux.meubles(K, E), P = plan(lv), body = BoxDecor.arr(ti.body), acc = BoxDecor.arr(ti.acc == null ? 0xffffff : ti.acc), at = (x, y, z, r) => { K.at(x, y, z, r); E.at(x, y, z, r); }, lo = K.L < 2;
    const rnd = (i) => { const v = Math.sin(i * 91.7) * 43758.5453; return v - Math.floor(v); }, x0 = P.course - 34, x1 = P.ligne + 30, w = x1 - x0, mx = (x0 + x1) / 2;
    /* sol, allée, places ; arbres et collines au loin */
    K.box(w, 0.02, 64, mx, -0.05, 6, ASPH); K.box(w + 160, 0.02, 200, mx, -0.09, -40, GRASS); K.box(w, 0.006, 0.14, mx, -0.035, 8.6, [0.6, 0.62, 0.64]);
    for (let i = 0; i < (lo ? 26 : 60); i++) { const x = x0 - 20 + (w + 40) * rnd(i), z = -34 - 40 * rnd(i + 0.5), h = 4 + 5 * rnd(i + 0.2); if (Math.abs(x - P.course) < 12) continue; K.cyl(0.22, h * 0.3, x, h * 0.15, z, [0.16, 0.11, 0.07], 0, 0, 0.16, 6); for (let j = 0; j < (lo ? 1 : 3); j++) K.cyl(h * (0.25 - j * 0.05), h * (lo ? 0.8 : 0.42), x, h * (lo ? 0.62 : 0.42 + j * 0.24), z, mul(LEAF, 0.8 + 0.5 * rnd(i + 0.8)), 0, 0, 0.02, 7); }
    for (let i = 0; i < 9; i++) { const g = new THREE.SphereGeometry(1, 16, 6, 0, TAU, 0, Math.PI / 2); g.scale(26 + 22 * rnd(i), 7 + 9 * rnd(i + 0.4), 14); K.put(g, x0 - 20 + i * (w + 40) / 8, -1, -105, [0.1, 0.13, 0.17]); }
    /* mâts d'éclairage */
    for (const x of [P.course + 11, P.carriere - 9.5, 12.4, 36, P.ligne + 12]) { K.cyl(0.13, 10, x, 5, -11.5, GRAPH, 0, 0, 0.09, 8); K.rbox(1.9, 0.9, 0.18, 0.03, x, 10, -11.4, GRAPH); for (let i = 0; i < 6; i++) E.box(0.46, 0.3, 0.03, x - 0.6 + (i % 3) * 0.6, 9.8 + Math.floor(i / 3) * 0.42, -11.29, LAMP); }
    if (lv !== 1 && tier !== 'paddock') facade(lv, K, E, body);
    grille(at, K, E, P.course, rnd, lo, body); motorhome(at, K, E, M, P.carriere, body, acc); foire(at, K, E, P.fun, rnd, lo); scene(at, K, E, M, P.ligne, body, acc);
    /* au bout du paddock, des tentes de voisins */
    for (let i = 0; i < 3; i++) { const x = P.ligne + 14 + i * 5.2, c = BOW[(i * 2 + 1) % 6]; at(x, 0, -6, 0); K.put(new THREE.ConeGeometry(3.1, 1.3, 4, 1).rotateY(Math.PI / 4), 0, 3.05, 0, c); K.box(4.3, 0.3, 4.3, 0, 2.3, 0, mul(c, 0.85)); for (const a of [-2.1, 2.1]) for (const b of [-2.1, 2.1]) K.cyl(0.05, 2.3, a, 1.15, b, STEEL, 0, 0, null, 6); } at(0, 0, 0, 0);
    const g = B.build(); CarFinish.prep(g); return { g, e: S.build() };
  }
  /* la façade du garage, son enseigne, le mur de droite vu du dehors */
  function facade(lv, K, E, body) {
    const h = lv === 2 ? 4.1 : 4.9, z = lv >= 3 ? 3.3 : lv === 2 ? 2.0 : 6.1, a = lv >= 3 ? -9.1 : lv === 2 ? -6.3 : -9.3, b = lv === 2 ? 6.3 : 11.2, w = b - a, m = (a + b) / 2, d = z + 7.1, c = [0.3, 0.33, 0.38];
    K.box(w + 0.3, 0.14, d + 0.2, m, h + 0.16, z - d / 2, [0.2, 0.22, 0.26]); K.rbox(w + 0.5, 1.5, 0.3, 0.04, m, h + 0.55, z + 0.1, [0.13, 0.15, 0.19]); K.box(w + 0.5, 0.12, 0.32, m, h - 0.16, z + 0.11, body); E.box(w - 0.4, 0.05, 0.05, m, h - 0.26, z + 0.2, LAMP);
    /* le garage d'une course rapide est large : deux portes fermées resserrent l'ouverture (on voit le paddock de chaque côté) */
    if (!lv) { const o = h - 0.2, p = -6.6, q = 8.4;
      for (const [u, v] of [[a, p], [q, b]]) if (v - u > 0.5) { const e = v - u, n = Math.round(o / 0.22); for (let i = 0; i < n; i++) K.box(e, o / n - 0.02, 0.1, (u + v) / 2, (i + 0.5) * o / n, z, i > n - 5 && i < n - 2 ? body : [0.62, 0.65, 0.7]); K.rbox(0.3, o, 0.3, 0.03, u < 0 ? v : u, o / 2, z, [0.2, 0.22, 0.26]); } }
    for (const x of [a, b]) { K.rbox(0.45, h, 0.45, 0.03, x, h / 2, z, [0.2, 0.22, 0.26]); K.box(0.06, h, d, x + (x > 0 ? 0.1 : -0.1), h / 2, z - d / 2, c); }
  }
  /* COURSE : la ligne droite des stands, le portique et ses feux, la tribune */
  function grille(at, K, E, x, rnd, lo, body) {
    at(x, 0, 0, 0); K.box(14, 0.02, 120, 0, -0.03, -44, TRACK); for (const s of [-1, 1]) { K.box(0.18, 0.006, 120, s * 6.6, -0.015, -44, WHITE); for (let i = 0; i < (lo ? 20 : 44); i++) K.box(0.7, 0.05, 1, s * 7.3, -0.01, 14 - i * 1.0 * (lo ? 2 : 1), i % 2 ? WHITE : RED); }
    for (let i = 0; i < 26; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) K.box(0.5, 0.006, 0.5, -6.25 + i * 0.5, -0.013, 2.9 + j * 0.5, WHITE);
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, z = 2 - i * 4; K.box(2.3, 0.006, 0.12, s * 2.9, -0.013, z, WHITE); for (const e of [-1, 1]) K.box(0.12, 0.006, 1.1, s * 2.9 + e * 1.1, -0.013, z - 0.5, WHITE); }
    /* portique en treillis : cinq paires de feux */
    for (const s of [-1, 1]) { for (const e of [-0.35, 0.35]) for (const f of [-0.35, 0.35]) K.cyl(0.05, 6.4, s * 7.9 + e, 3.2, -9 + f, STEEL, 0, 0, null, 6); for (let i = 0; i < 7; i++) K.tube([[s * 7.9 - 0.35, i * 0.9 + 0.1, -8.65], [s * 7.9 + 0.35, i * 0.9 + 0.9, -8.65]], 0.03, STEEL, 1); K.rbox(1.3, 0.5, 1.3, 0.05, s * 7.9, 0.25, -9, [0.55, 0.56, 0.58]); }
    K.rbox(16.6, 1.5, 0.7, 0.05, 0, 6.5, -9, [0.07, 0.08, 0.11]); K.box(16.6, 0.12, 0.72, 0, 5.72, -9, body); for (let i = 0; i < 5; i++) { const u = (i - 2) * 0.95; K.rbox(0.72, 1.3, 0.3, 0.05, u, 4.95, -8.8, BLACK); for (const y of [4.65, 5.25]) { K.cyl(0.24, 0.1, u, y, -8.63, BLACK, Math.PI / 2, 0, 0.28); E.cyl(0.2, 0.03, u, y, -8.58, i < 3 ? [1, 0.12, 0.08] : [0.22, 0.03, 0.03], Math.PI / 2); } }
    /* muret des stands à droite, tribune pleine à gauche */
    K.box(0.35, 1.0, 46, 8.5, 0.5, -14, [0.7, 0.71, 0.73]); for (let i = 0; i < 9; i++) K.box(0.37, 0.5, 2.4, 8.5, 0.62, 4 - i * 5, BOW[i % 6]); K.box(0.35, 1.0, 60, -8.7, 0.5, -20, [0.7, 0.71, 0.73]);
    const n = lo ? 5 : 8, L = 42; for (let i = 0; i < n; i++) K.box(1.1, 0.5 + i * 0.62, L, -11.4 - i * 1.1, 0.25 + i * 0.31, -18, mul([0.36, 0.38, 0.42], 1 - i * 0.03)); K.box(n * 1.1 + 2.5, 0.16, L + 1, -11.2 - n * 0.55, n * 0.62 + 3.4, -18, [0.82, 0.84, 0.88], 0, 0, -0.1); for (let i = 0; i < 6; i++) K.cyl(0.11, n * 0.62 + 3.2, -11.4 - n * 1.1, (n * 0.62 + 3.2) / 2, 2 - i * 8, GRAPH, 0, 0, null, 6);
    for (let i = 0; i < n; i++) for (let j = 0; j < (lo ? 28 : 62); j++) { if (rnd(i * 77 + j) < 0.16) continue; const z = 2.4 - j * L / (lo ? 28 : 62), X = -11.4 - i * 1.1, y = 0.5 + i * 0.62, c = [BOW[(i * 5 + j * 3) % 6], WHITE, body, [0.2, 0.25, 0.35]][(i * 3 + j * 7) % 4]; K.box(0.34, 0.62, 0.4, X, y + 0.31, z, c); K.box(0.2, 0.22, 0.2, X + 0.03, y + 0.75, z, [[0.85, 0.66, 0.52], [0.45, 0.3, 0.22], [0.93, 0.76, 0.62]][(i + j) % 3]); }
    for (let i = 0; i < 5; i++) E.box(0.1, 0.06, 6, -12 - n * 0.5, n * 0.62 + 3.1, -2 - i * 8, LAMP); at(0, 0, 0, 0);
  }
  /* CARRIÈRE : le motorhome de l'écurie, sa terrasse, les coupes sur la table */
  function motorhome(at, K, E, M, x, body, acc) {
    const dk = [0.1, 0.12, 0.16]; at(x, 0, -5.4, 0); K.rbox(14.5, 3.5, 2.7, 0.12, 0, 2.15, 0, WHITE); K.box(14.52, 0.9, 2.72, 0, 1.0, 0, body); K.box(14.53, 0.1, 2.73, 0, 1.52, 0, acc); K.rbox(9.5, 1.5, 2.5, 0.1, -1.6, 4.6, 0, dk); K.box(9.6, 0.08, 2.62, -1.6, 5.37, 0, body); E.box(8.8, 0.95, 0.03, -1.6, 4.65, 1.26, [0.78, 0.6, 0.34]); for (let i = 0; i < 7; i++) K.box(0.08, 0.98, 0.05, -5.6 + i * 1.35, 4.65, 1.27, dk);
    for (const u of [-5.2, 3.4, 5.6]) { K.rbox(1.7, 1.0, 0.04, 0.03, u, 2.65, 1.36, dk); E.box(1.55, 0.85, 0.02, u, 2.65, 1.385, WARM); K.box(0.04, 0.85, 0.03, u, 2.65, 1.39, dk); } K.box(1.15, 2.3, 0.04, -0.6, 1.75, 1.36, dk); E.box(1.0, 2.15, 0.02, -0.6, 1.72, 1.385, [0.95, 0.74, 0.44]);
    for (const u of [-5.6, -4.4, 4.4, 5.6]) BoxDecor.P.tyre(K, u, 0.5, 1.3, 0.5, 0.3, RUB, false, 0);
    /* la terrasse en bois, l'auvent, la rambarde en verre */
    at(x, 0, -1.9, 0); K.rbox(11, 0.06, 4.2, 0.02, 0, 0.03, 0, [0.46, 0.33, 0.21]); for (let i = 0; i < 13; i++) K.box(0.03, 0.004, 4.15, -5.1 + i * 0.85, 0.062, 0, [0.24, 0.17, 0.11]);
    K.box(11.4, 0.1, 4.6, 0, 3.72, -0.1, body, 0.06); K.box(11.4, 0.34, 0.06, 0, 3.44, 2.2, body); K.box(11.42, 0.07, 0.07, 0, 3.28, 2.21, acc); for (const s of [-1, 1]) K.cyl(0.05, 3.5, s * 5.5, 1.75, 2.1, STEEL); for (let i = 0; i < 15; i++) { K.cyl(0.006, 0.12, -5.2 + i * 0.74, 3.2, 2.15, BLACK, 0, 0, null, 5); E.ball(0.06, -5.2 + i * 0.74, 3.12, 2.15, WARM); } E.box(9, 0.03, 0.1, 0, 3.5, 0, LAMP); at(0, 0, 0, 0);
    M.canape(x - 3.4, -2.6, 0.25, 2.4, mul(body, 0.7)); M.plante(x - 5.1, -0.4, 1.5); M.plante(x + 5.1, -3.2, 1.5); M.coupe(x + 2.5, 0.86, -1.6, 0.85, [0.85, 0.62, 0.2]); M.coupe(x + 3.35, 0.86, -1.75, 0.6, [0.72, 0.75, 0.8]); M.coupe(x + 1.75, 0.86, -1.75, 0.5, [0.66, 0.4, 0.22]);
    at(x + 2.5, 0.06, -1.7, 0); K.rbox(2.5, 0.06, 0.8, 0.02, 0, 0.77, 0, WHITE); K.box(2.4, 0.72, 0.7, 0, 0.38, 0, body); K.box(2.42, 0.06, 0.72, 0, 0.5, 0, acc);
    for (const s of [-1, 1]) { at(x + s * 6.9, 0, 0.6, 0); K.cyl(0.05, 6, 0, 3, 0, STEEL, 0, 0, 0.035); K.cyl(0.2, 0.06, 0, 0.03, 0, GRAPH); } at(0, 0, 0, 0);          // les deux drapeaux portent le blason (posés par Showroom)
  }
  /* FUN : l'arche gonflable, les quilles géantes, le canard, le stand rayé, les guirlandes */
  function foire(at, K, E, x, rnd, lo) {
    at(x, 0, 0, 0); for (let i = 5; i >= 0; i--) K.cyl(1.3 + i * 0.95, 0.012, 0, -0.03 + (5 - i) * 0.006, 1.2, mul(BOW[i], 0.62), 0, 0, null, 48);
    for (let i = 0; i < 5; i++) K.put(new THREE.TorusGeometry(5.1 - i * 0.56, 0.34, lo ? 6 : 12, lo ? 18 : 40, Math.PI), 0, 0.1, -5.5, BOW[i]); for (const s of [-1, 1]) K.rbox(3, 0.5, 1.2, 0.2, s * 4, 0.2, -5.5, WHITE);
    /* les trois lettres, bordées d'ampoules */
    const F = [['111', '100', '110', '100', '100'], ['101', '101', '101', '101', '111'], ['1001', '1101', '1011', '1001', '1001']], PX = 0.36; F.forEach((f, k) => f.forEach((l, j) => [...l].forEach((v, i) => { if (v === '0') return; const a = [-1.98, -0.54, 0.9][k] + i * PX, y = 7.35 - j * PX; K.box(PX, PX, 0.34, a, y, -5.5, BOW[[0, 2, 4][k]]); E.ball(0.085, a, y, -5.3, k === 1 ? WHITE : WARM); })));
    for (const s of [-1, 1]) K.cyl(0.07, 1.0, s * 1.6, 5.4, -5.55, STEEL, 0, 0, null, 8);
    /* guirlandes entre quatre mâts */
    const PO = [[-8.6, 3.4], [-8.6, -7.5], [8.6, -7.5], [8.6, 3.4]]; for (const [a, b] of PO) { K.cyl(0.07, 5.4, a, 2.7, b, WHITE, 0, 0, null, 8); K.ball(0.16, a, 5.45, b, BOW[0]); } for (let s = 0; s < 3; s++) { const [a, b] = PO[s], [c, d] = PO[s + 1], n = lo ? 10 : 18; for (let i = 1; i < n; i++) { const u = i / n, y = 5.3 - 1.1 * Math.sin(u * Math.PI); E.ball(0.085, a + (c - a) * u, y, b + (d - b) * u, [...BOW[i % 6]].map((v) => Math.min(1, v * 1.25))); } }
    /* quilles */
    const V = [[0, 0], [0.24, 0], [0.34, 0.35], [0.4, 0.7], [0.33, 1.1], [0.17, 1.5], [0.15, 1.75], [0.22, 2.0], [0.2, 2.2], [0, 2.32]].map((p) => new THREE.Vector2(p[0], p[1])); for (const [a, b, r] of [[-5.9, -2.6, 0], [-6.9, -3.6, 0], [-5.0, -3.8, 0], [-6.3, -0.7, 1.45]]) K.put(new THREE.LatheGeometry(V, lo ? 10 : 20), a, r ? 0.36 : -0.03, b, (p, y) => (r ? WHITE : y > 1.45 && y < 1.75 ? RED : WHITE), 0, r ? 0.7 : 0, r);
    K.ball(0.55, -4.6, 0.52, -1.0, [0.14, 0.2, 0.6]);
    /* canard de trois mètres */
    const el = (a, b, c, X, Y, Z, col, rx) => { const g = new THREE.SphereGeometry(1, lo ? 10 : 22, lo ? 7 : 14); g.scale(a, b, c); K.put(g, X, Y, Z, col, rx || 0); }, DU = [1, 0.8, 0.1]; at(x + 6.1, 0, -3.1, -0.55); el(1.15, 0.9, 1.5, 0, 0.85, 0, DU); el(0.3, 0.5, 0.9, 1.05, 1.0, -0.2, mul(DU, 0.9)); el(0.3, 0.5, 0.9, -1.05, 1.0, -0.2, mul(DU, 0.9)); el(0.35, 0.3, 0.6, 0, 1.45, -1.45, DU, -0.6); el(0.74, 0.74, 0.74, 0, 2.2, 0.75, DU); el(0.36, 0.13, 0.42, 0, 2.08, 1.55, [1, 0.45, 0.05]); for (const s of [-1, 1]) { el(0.11, 0.14, 0.07, s * 0.3, 2.42, 1.38, BLACK); el(0.035, 0.045, 0.03, s * 0.3 + 0.03, 2.47, 1.45, WHITE); }
    /* stand à glaces */
    at(x + 8.9, 0, -0.9, -0.6); K.rbox(2.6, 1.05, 1.2, 0.04, 0, 0.52, 0, WHITE); for (let i = 0; i < 7; i++) { K.box(0.19, 1.06, 1.22, -1.12 + i * 0.373, 0.52, 0, BOW[0]); K.box(0.4, 0.06, 1.7, -1.2 + i * 0.4, 2.5, 0.2, i % 2 ? WHITE : BOW[0], 0.22); K.cyl(0.2, 0.05, -1.2 + i * 0.4, 2.3, 1.03, i % 2 ? WHITE : BOW[0], Math.PI / 2, 0, null, 10); } for (const a of [-1.2, 1.2]) for (const b of [-0.5, 0.5]) K.cyl(0.035, 1.5, a, 1.8, b, STEEL, 0, 0, null, 6); E.box(2.2, 0.04, 0.08, 0, 2.35, 0.3, LAMP); K.cyl(0.02, 0.7, 0, 3.5, 0, [0.85, 0.6, 0.3], 0, 0, 0.3, 14); [[0, 4.0, [1, 0.6, 0.7]], [0.2, 3.9, [0.95, 0.9, 0.75]], [-0.2, 3.9, [0.5, 0.3, 0.2]]].forEach(([a, b, c]) => K.ball(0.26, a, b, 0, c));
    /* ballons, piles de pneus peints */
    for (let i = 0; i < 9; i++) { const a = x - 8.4 + 0.8 * Math.cos(i * 2.4) * (0.4 + rnd(i) * 0.6), y = 3.2 + rnd(i + 0.3) * 1.5, b = -1.2 + 0.7 * Math.sin(i * 2.4); at(0, 0, 0, 0); const g = new THREE.SphereGeometry(0.3, 12, 10); g.scale(1, 1.18, 1); K.put(g, a, y, b, BOW[i % 6]); K.tube([[a, y - 0.35, b], [x - 8.4, 0.3, -1.2]], 0.008, WHITE, 2); } K.rbox(0.5, 0.35, 0.5, 0.04, x - 8.4, 0.15, -1.2, BOW[4]);
    for (const [a, b, n] of [[-3.6, 4.2, 2], [3.9, 4.0, 3], [-7.6, 2.6, 3]]) for (let i = 0; i < n; i++) { at(0, 0, 0, 0); K.put(new THREE.TorusGeometry(0.28, 0.13, lo ? 6 : 10, lo ? 12 : 22).rotateX(Math.PI / 2), x + a, 0.1 + i * 0.25, b, BOW[(i + n) % 6]); } at(0, 0, 0, 0);
  }
  /* EN LIGNE : la scène, l'écran géant, deux simulateurs face à face */
  function scene(at, K, E, M, x, body, acc) {
    const DK = [0.07, 0.08, 0.12], BL = [0.15, 0.55, 1]; at(x, 0, -4.6, 0); K.rbox(14, 0.7, 5, 0.05, 0, 0.33, 0, DK); E.box(13.8, 0.06, 0.03, 0, 0.55, 2.52, BL); for (let i = 0; i < 3; i++) K.rbox(2.6, 0.2, 0.4, 0.02, 0, 0.56 - i * 0.2, 2.7 + i * 0.36, [0.2, 0.22, 0.28]);
    K.rbox(9.6, 5.5, 0.35, 0.05, 0, 4.0, -1.9, BLACK); for (const s of [-1, 1]) { for (const e of [-0.3, 0.3]) for (const f of [-0.3, 0.3]) K.cyl(0.045, 8, s * 6.3 + e, 4, -1.6 + f, STEEL, 0, 0, null, 6); for (let i = 0; i < 8; i++) K.tube([[s * 6.3 - 0.3, 0.2 + i, -1.3], [s * 6.3 + 0.3, 1.1 + i, -1.3]], 0.028, STEEL, 1); K.rbox(1.0, 2.3, 0.9, 0.04, s * 6.3, 1.9, -0.6, BLACK); for (const y of [1.3, 2.1, 2.7]) K.cyl(0.3, 0.04, s * 6.3, y, -0.13, GRAPH, Math.PI / 2, 0, null, 18); }
    K.box(13.4, 0.5, 0.6, 0, 7.9, -1.6, STEEL); for (let i = 0; i < 8; i++) { const u = -5.6 + i * 1.6; K.cyl(0.2, 0.4, u, 7.45, -1.3, BLACK, 0.5, 0, 0.15, 12); E.cyl(0.17, 0.02, u, 7.27, -1.2, i % 2 ? BL : [1, 0.35, 0.75], 0.5); }
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.28; E.at(x + Math.sin(a) * 5.4, 0, -4.6 + 2.6 + Math.cos(a) * 3.4, a); E.box(0.07, 0.008, 4.2, 0, -0.03, 0, i % 2 ? [0.1, 0.35, 0.7] : [0.6, 0.18, 0.5]); }
    /* deux baquets, leurs volants et leurs écrans */
    for (const s of [-1, 1]) { const c = s < 0 ? [0.12, 0.42, 0.9] : [0.9, 0.2, 0.55]; at(x + s * 3.9, 0.68, -3.9, s * 0.5); K.rbox(0.9, 0.12, 1.9, 0.03, 0, 0.08, 0, GUN); K.rbox(0.56, 0.16, 0.6, 0.06, 0, 0.36, -0.45, c); K.rbox(0.56, 0.95, 0.16, 0.06, 0, 0.82, -0.8, c, -0.22); K.rbox(0.3, 0.26, 0.14, 0.05, 0, 1.35, -0.92, c, -0.22); K.box(0.1, 0.7, 0.1, 0.3, 0.42, 0.3, GUN); K.box(0.1, 0.7, 0.1, -0.3, 0.42, 0.3, GUN); K.box(0.7, 0.07, 0.3, 0, 0.78, 0.3, GUN); K.put(new THREE.TorusGeometry(0.15, 0.022, 8, 20), 0, 0.95, 0.1, BLACK, 0.3); K.rbox(1.25, 0.66, 0.05, 0.02, 0, 1.25, 0.85, BLACK); E.box(1.25, 0.03, 0.03, 0, 0.9, 0.88, c); }
    at(0, 0, 0, 0);
  }

  /* ---------- ce qui porte du texte ou une image ---------- */
  function toile(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function ecran(x, W, H) {
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0a1a44'); g.addColorStop(0.6, '#132a6b'); g.addColorStop(1, '#4a1a5e'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    /* une carte du monde en points, et des départs qui se répondent */
    const LAND = ['0000011111000000011111111111100', '0111111110000011111111111111110', '0011111100000011111111111111100', '0001111000000011110111111111000', '0000110000000111111001111100000', '0000011100000111110000101110000', '0000011110000011110000000111100', '0000011100000011100000001111100', '0000011000000001000000000110010', '0000010000000000000000000000000'], px = W / 33, py = H * 0.62 / 10; x.fillStyle = 'rgba(140,190,255,.42)'; LAND.forEach((l, j) => { for (let i = 0; i < l.length; i++) if (l[i] === '1') for (const a of [0.25, 0.75]) for (const b of [0.25, 0.75]) { x.beginPath(); x.arc((i + 1 + a) * px, H * 0.07 + (j + b) * py, px * 0.15, 0, 7); x.fill(); } });
    const Q = [[6, 2.5], [17.5, 1.6], [26, 2.4], [9, 6.3], [27.5, 7.2], [18, 5]].map(([a, b]) => [(a + 1) * px, H * 0.07 + b * py]); x.lineWidth = 3; Q.forEach((p, i) => { const q = Q[(i + 1) % 6]; x.strokeStyle = i % 2 ? 'rgba(255,110,190,.8)' : 'rgba(110,210,255,.8)'; x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo((p[0] + q[0]) / 2, Math.min(p[1], q[1]) - 70, q[0], q[1]); x.stroke(); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(p[0], p[1], 9, 0, 7); x.fill(); });
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = 'italic 900 104px sans-serif'; x.fillText(T('EN LIGNE'), W / 2, H * 0.9, W * 0.9);
  }
  function panneau(x, W, H) { x.fillStyle = '#0d1119'; x.fillRect(0, 0, W, H); for (const s of [0, W - 120]) for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = (i + j) % 2 ? '#f4f6fa' : '#11151f'; x.fillRect(s + i * 20, j * H / 6, 20, H / 6); } x.fillStyle = '#ffd23f'; x.textAlign = 'center'; x.font = 'italic 900 92px sans-serif'; x.fillText(T('GRILLE DE DÉPART'), W / 2, H * 0.75, W - 280); }

  /* ---------- en scène : maillages, ciel, voitures garées ---------- */
  let grp = null, key = '', cars = [], V = null, Lv = 0;
  function ciel() {
    const g = new THREE.SphereGeometry(190, 24, 14, 0, TAU, 0, Math.PI * 0.56), p = g.attributes.position, c = new Float32Array(p.count * 3), ST = [[0, [0.93, 0.5, 0.3]], [0.1, [0.72, 0.36, 0.38]], [0.28, [0.26, 0.2, 0.42]], [0.65, [0.07, 0.1, 0.26]], [1, [0.03, 0.05, 0.14]]];
    for (let i = 0; i < p.count; i++) { const h = Math.max(0, p.getY(i) / 190), k = Math.max(1, ST.findIndex((s) => s[0] >= h)), a = ST[k - 1], b = ST[k], u = clamp((h - a[0]) / (b[0] - a[0]), 0, 1); for (let j = 0; j < 3; j++) c[i * 3 + j] = lin(a[1][j] + (b[1][j] - a[1][j]) * u); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false }));
  }
  function vide() {
    for (const c of cars) if (c && c.o) { const o = c.o; Pilotes.drop(o); o.bodyMesh.geometry.dispose(); o.decals.geometry.dispose(); if (o.glassMesh) o.glassMesh.geometry.dispose(); } cars = [];
    if (grp) { grp.removeFromParent(); for (const m of grp.userData.own) { m.geometry.dispose(); if (m.userData.mat) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } } } grp = null; key = '';
  }
  /* o : { sc, q, lv, tier, ti, deco, glow, sign } ; refait si le local, les couleurs, la qualité ou la langue changent */
  function pose(o) {
    const k = [o.lv, o.tier === 'paddock', o.ti.body, o.ti.acc, o.q, I18N.lang].join('|'); if (grp && k === key && grp.parent === o.sc) return; vide(); key = k; Lv = o.lv; V = vues(Lv); const P = plan(Lv);
    grp = new THREE.Group(); const own = grp.userData.own = [], old = CarLOD.lv; CarLOD.lv = o.q ? 2 : 1; let b; try { b = build(o.lv, o.tier, o.ti); } finally { CarLOD.lv = old; }
    const add = (g, m, mine) => { const s = new THREE.Mesh(g, m); s.userData.mat = mine; own.push(s); grp.add(s); return s; }, img = (w, h, t, x, y, z, r, mine) => { const s = add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.DoubleSide }), true); if (!mine) s.userData.mat = false; s.position.set(x, y, z); s.rotation.y = r || 0; return s; };
    const m = add(b.g, o.deco); m.receiveShadow = m.castShadow = o.q === 2; add(b.e, o.glow); const c = ciel(); c.userData.mat = true; own.push(c); grp.add(c); c.renderOrder = -1; c.position.x = (P.course + P.ligne) / 2;
    img(9.1, 5.1, toile(1024, 576, ecran), P.ligne, 4.0, -6.3, 0, true); img(10.5, 1.15, toile(1024, 112, panneau), P.course, 6.55, -8.63, 0, true);
    if (Lv !== 1 && o.tier !== 'paddock') img(7.6, 1.187, o.sign, Lv === 2 ? 0 : 1, (Lv === 2 ? 4.1 : 4.9) + 0.6, (Lv >= 3 ? 3.3 : Lv === 2 ? 2.0 : 6.1) + 0.27);
    img(5.6, 0.875, o.sign, P.carriere - 1.6, 5.95, -4.1); for (const s of [-1, 1]) img(2.4, 0.375, o.sign, P.carriere + s * 6.9 + 1.23, 5.6, 0.6);
    o.sc.add(grp);
  }
  /* les voitures garées : ta dernière voiture et un rival sur la grille, un camion monstre et un kart à la fête, ta voiture devant la scène.
     Une seule est construite à la fois, quand la caméra est posée : rien ne saccade pendant qu'elle glisse */
  const PLACES = [['course', -2.9, -0.6, 0.06, 0], ['fun', 0.2, 0.6, 0.35, 0], ['ligne', 0, 1.9, 0.5, 0], ['course', 2.9, -4.7, 0.06, 1], ['fun', -3.1, 2.3, 0.75, 1]];
  let repos = 0;
  function garer(G, o, dt, calme) {
    repos = calme ? repos + dt : 0; if (repos < 0.3 || !grp) return; const P = plan(Lv), ici = cars.here, L = PLACES.slice(0, o.q ? 5 : 3).sort((a, b) => (b[0] === ici) - (a[0] === ici)), p = L.find((e) => !cars.some((c) => c.p === e)); if (!p) return; repos = 0;
    const ql = CAT[Save.quick.last.cat] || CAT.stock, body = (c) => (DISC[c.disc] || DISC.stock).body || 'stock', fun = ql.fun ? 'stock' : body(ql), kind = p[0] === 'fun' ? (p[4] ? 'kart' : 'monster') : fun, me = !p[4] && p[0] !== 'fun', mdl = me ? Modeles.own(G, kind) : Modeles.ofTeam(kind, 3), F = Paquets.forme(kind, mdl); if (!Paquets.pret(F)) { Paquets.charge(F); return; }
    const old = CarLOD.lv; CarLOD.lv = o.q === 2 ? 2 : o.q; CarLOD.park = { off: -1 }; let c = null;
    try { const t = Meta.team(3); c = new Car({ num: me ? G.root.meta.paint.num : p[0] === 'fun' ? (p[4] ? 7 : 88) : 12, color: me ? o.ti.body : p[0] === 'fun' ? (p[4] ? 0x18a8e8 : 0xe83a8c) : t.body, accent: me ? o.ti.acc : p[0] === 'fun' ? 0xffd23f : t.acc }); rebuildCar(c, kind, Object.assign(G.playerLivery(kind), me ? { mdl } : { pat: LIVERY.PATTERNS[p[4] ? 2 : 1].id, stk: [], mdl })); } catch (e) { console.warn('paddock', e.message); cars.push({ p }); return; } finally { CarLOD.lv = old; CarLOD.park = null; }
    c.brakeMesh.visible = false; c.bodyMesh.material = o.car; const g = c.group; g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), m = b.getCenter(new THREE.Vector3()); g.position.set(-m.x, -b.min.y - 0.02, -m.z); const h = new THREE.Group(); h.add(g); h.position.set(P[p[0]] + p[1], 0, p[2]); h.rotation.y = p[3]; if (o.q === 2) c.bodyMesh.castShadow = true; grp.add(h); cars.push({ p, o: c });
  }

  /* ---------- la caméra : elle glisse, sans à-coup, d'un lieu à l'autre ; hors du paddock elle rejoint l'image de l'écran ouvert ---------- */
  let cur = null, vel = null, sort = 0, t1 = 0, der = ''; const _a = new THREE.Vector3(), _b = new THREE.Vector3(), Q = new THREE.Quaternion();
  const suit = (i, to, T0, dt) => { const w = 2 / T0, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = cur[i] - to, t = (vel[i] + w * c) * dt; vel[i] = (vel[i] - w * t) * e; cur[i] = to + (c + t) * e; };
  function camera(cam, id, size, dt, reduce) {
    const wide = size.x / Math.max(1, size.y) >= 1.2, v = V[id], tall = wide ? 1 : id === 'accueil' || id === 'garage' ? 1.15 : 1.5; t1 += dt; cars.here = id;
    const sw = reduce ? 0 : Math.sin(t1 * 0.3) * (id === 'accueil' ? 0.9 : 0.45), w = [v.a[0] + (v.c[0] - v.a[0]) * tall + sw, v.a[1] + (v.c[1] - v.a[1]) * tall, v.a[2] + (v.c[2] - v.a[2]) * tall, v.a[0], v.a[1], v.a[2], wide ? (id === 'accueil' && Lv !== 1 ? 42 : 38) : 50];
    if (!cur) { if (der) { cam.getWorldDirection(_b); _a.copy(cam.position).addScaledVector(_b, 9); cur = [cam.position.x, cam.position.y, cam.position.z, _a.x, _a.y, _a.z, cam.fov]; } else cur = w.slice(); vel = w.map(() => 0); }
    if (reduce) cur = w.slice(); else for (let i = 0; i < 7; i++) suit(i, w[i], i > 2 && i < 6 ? 0.42 : 0.5, dt);
    cam.aspect = size.x / Math.max(1, size.y); cam.position.set(cur[0], cur[1], cur[2]); cam.lookAt(cur[3], cur[4], cur[5]); cam.fov = cur[6]; cam.setViewOffset(size.x, size.y, 0, size.y * (wide ? 0.07 : 0.05), size.x, size.y); cam.updateProjectionMatrix(); sort = 1; der = id;
    return Math.abs(cur[0] - w[0]) + Math.abs(cur[3] - w[3]) < 0.25;
  }
  /* un écran qui a sa propre caméra vient de s'ouvrir : on y glisse depuis le paddock. Rend vrai tant que le paddock se voit encore */
  function quitte(cam, dt, reduce) {
    der = 'x'; if (!cur || !sort) return false; sort = reduce ? 0 : Math.max(0, sort - dt / 0.75); if (!sort) { cur = null; return false; }
    const e = sort * sort * (3 - 2 * sort); _a.set(cur[0], cur[1], cur[2]); const M = new THREE.Matrix4().lookAt(_a, _b.set(cur[3], cur[4], cur[5]), cam.up); Q.setFromRotationMatrix(M); cam.position.lerp(_a, e); cam.quaternion.slerp(Q, e); cam.fov += (cur[6] - cam.fov) * e; cam.updateProjectionMatrix(); return true;
  }
  return { lieu, plan, vues, pose, garer, camera, quitte, vide, montre, set visible(v) { if (grp) grp.visible = v; }, get groupe() { return grp; }, get cur() { return cur; }, get cars() { return cars; }, get vise() { return vise; }, set vise(v) { vise = v; } };
})();
Object.assign(I18N.en, { 'GRILLE DE DÉPART': 'STARTING GRID' });

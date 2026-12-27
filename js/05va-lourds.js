'use strict';
/* =====================================================================
   5va. LES POIDS LOURDS (docs/VOITURES.md) : les trois tracteurs de course, avec la précision des voitures de terre (05v-terre.js)
   Avant : deux boîtes arrondies empilées en guise de cabine, des enjoliveurs plats, des cheminées sans attache.
   - Cabine creuse faite d'une seule tôle : des tours (lv) empilés du plancher au toit, avec de vrais montants, un pare-brise et des
     vitres dans leurs joints ; derrière les vitres, planche de bord, baquet, arceau et pilote.
   - Sous la cabine : pare-chocs qui tourne jusqu'à la roue, passage de roue, ailes ; châssis en longerons, essieux, coussins d'air,
     réservoirs, flexibles, sellette fendue, feux ronds.
   - Pneus rainurés, jumelés à l'arrière ; jante avant bombée et jante arrière creuse, dix goujons.
   - Tout reste dans la seule géométrie de la voiture : aucun appel de dessin en plus. Essieux, tailles et cheminées aux mêmes places.
   Pièces détachables : 1 déflecteur de toit, 2 pare-chocs avant, 3 et 4 rétroviseurs, 5 et 6 essuie-glaces.
   ===================================================================== */
const Lourds = (() => {
  const DARK = [0.07, 0.08, 0.1], GLASS = [0.13, 0.19, 0.27], TIRE = [0.05, 0.05, 0.06], FLANK = [0.1, 0.1, 0.12], CHROME = [0.82, 0.84, 0.88], STEEL = [0.72, 0.74, 0.78], GUN = [0.34, 0.34, 0.36];
  const BLACK = [0.03, 0.033, 0.04], INNER = [0.16, 0.17, 0.19], SEAT = [0.085, 0.09, 0.105], CAGE = [0.78, 0.8, 0.82], ALU = [0.62, 0.64, 0.67], AMBER = [0.95, 0.5, 0.08], LITE = [0.9, 0.95, 1], WARM = [1, 0.95, 0.7], TAIL = [1, 0.15, 0.15], SCREEN = [0.1, 0.32, 0.6], RED = [0.72, 0.09, 0.12], BLUE = [0.14, 0.32, 0.72], YEL = [0.86, 0.66, 0.1];
  const mix = (a, b, t) => a + (b - a) * t, SG = [1, -1], ZF = 1.75, ZR = -1.85, R = 0.5;

  function truck(K, S) {
    const { B, L, box, pair, tube, sym, cyl, grid, body, acc, hub } = K, M = new THREE.Matrix4(), open = L >= 3, pt = K.paint(S.mid || 0.4);
    const seg = [6, 8, 14, 18, 30][L], back = open ? INNER : null;

    /* ---------- cabine : lv, tours [hauteur, demi-largeur, avant, arrière, rayon des coins avant, rayon des coins arrière] ----------
       side : montants et vitres du flanc, en parts de l'avant (0) vers l'arrière (1) ; ws, sw : bas et haut du pare-brise et des vitres ; wc : part du coin avant vitrée */
    const nc = [1, 2, 3, 5, 8][L], C = S.cab, cv = [1, 2, 3, 4, 5].map((k) => K.curve(C.lv.map((q) => [q[0], q[k]]))), yB = C.lv[0][0], yT = C.lv[C.lv.length - 1][0];
    const ring = (y) => {
      const [W, F, Z, rf, rr] = cv.map((f) => f(y)), o = []; for (const x of [0, 0.33, mix(0.33, W - rf, 0.5), W - rf]) o.push([x, F]);
      for (let i = 1; i <= nc; i++) { const a = Math.PI / 2 * i / nc; o.push([W - rf + rf * Math.sin(a), F - rf + rf * Math.cos(a)]); }
      for (const f of C.side) o.push([W, mix(F - rf, Z + rr, f)]);
      for (let i = 1; i <= nc; i++) { const a = Math.PI / 2 * i / nc; o.push([W - rr + rr * Math.cos(a), Z + rr - rr * Math.sin(a)]); }
      o.push([0.33, Z], [0, Z]); return o;
    };
    const ys = [...new Set([...C.lv.map((q) => q[0]), C.ws[0], C.ws[1], C.sw[0], C.sw[1], ...(L > 2 ? C.more || [] : [])])].sort((a, b) => a - b), RG = ys.map(ring), n = RG[0].length, j0 = 3 + nc, jw = 3 + Math.round((C.wc || 0) * nc), [g0, g1] = C.win.map((k) => j0 + k);
    const dir = (j, s) => (j < 3 ? [0, 0, 1] : j < j0 ? [s * Math.sin(Math.PI / 2 * (j - 2.5) / nc), 0, Math.cos(Math.PI / 2 * (j - 2.5) / nc)] : j < j0 + C.side.length ? [s, 0, 0] : j < n - 2 ? [s * 0.7, 0, -0.7] : [0, 0, -1]);
    for (const s of SG) for (let i = 0; i + 1 < ys.length; i++) for (let j = 0; j + 1 < n; j++) {
      const ym = (ys[i] + ys[i + 1]) / 2, gl = (j < jw && ym > C.ws[0] && ym < C.ws[1]) || (j >= g0 && j < g1 && ym > C.sw[0] && ym < C.sw[1]), q = (k, m) => [s * RG[k][m][0], ys[k], RG[k][m][1]];
      const a = q(i, j), b = q(i + 1, j), c = q(i, j + 1), d = q(i + 1, j + 1), h = dir(j, s), col = gl ? GLASS : pt(h[2] > 0.6 ? 0.9 : (a[0] + c[0]) / 2, (ym - yB) / (C.belt - yB) * 0.62, (a[2] + c[2]) / 2, Math.abs(h[0]) > 0.5 ? h : [0, 0, h[2]]);
      grid([[a, b], [c, d]], col, h, 1, 0, gl || ym < C.belt - 0.2 ? null : back);
    }
    /* toit bombé : une rangée par point du contour, il se raccorde exactement au dernier tour */
    { const T = RG[RG.length - 1], P = [], za = T[3][1], zb = T[n - 2][1]; for (let j = 3; j < n - 1; j++) { const [w, z] = T[j], v = clamp(2 * (z - zb) / (za - zb) - 1, -1, 1); P.push([-1, -0.62, 0, 0.62, 1].flatMap((u) => (Math.abs(u) === 0.62 ? [Math.sign(u) * 0.33] : [u * w])).map((x) => [x, yT + C.crown * (1 - (x / w) ** 2) * (1 - v ** 4), z])); }
      grid(P, (x, y, z) => pt(x, 1, z, [0, 1, 0]), [0, 1, 0], 1, 0, back); grid(RG[0].slice(3, n - 1).map(([x, z]) => [[-x, yB, z], [x, yB, z]]), DARK, [0, -1, 0], 1, 0, back); }
    const sideZ = (y, f) => { const [, F, Z, rf, rr] = cv.map((q) => q(y)); return mix(F - rf, Z + rr, f); }, W = (y) => cv[0](y), F = (y) => cv[1](y);
    if (L > 1) {          // joints des vitres, portières, poignées, rainure de toit
      const jr = L > 2 ? 0.012 : 0.014, at = (y, j, s) => { const p = ring(y)[j], h = dir(Math.max(0, j - 1), s); return [s * p[0] + h[0] * 0.004, y, p[1] + h[2] * 0.004]; };
      for (const y of C.ws) { const P = []; for (let j = jw; j > 0; j--) P.push(at(y, j, -1)); for (let j = 0; j <= jw; j++) P.push(at(y, j, 1)); tube(P, jr, BLACK); }
      for (const s of SG) { tube([at(C.ws[0], jw, s), at((C.ws[0] + C.ws[1]) / 2, jw, s), at(C.ws[1], jw, s)], jr, BLACK); const w = C.sw, P = []; for (const [y, j] of [[w[0], g0], [w[1], g0], [w[1], g1], [w[0], g1], [w[0], g0]]) P.push([s * (W(y) + 0.003), y, sideZ(y, C.side[j - j0])]); for (let i = 0; i < 4; i++) CarFinish.bar(B, P[i], P[i + 1], jr * 2.2, BLACK); }
      const [fa, fb] = C.door, yl = yB + 0.05, yh = C.sw[1] + 0.05; K.seam([[sideZ(C.sw[0], fa), C.sw[0] - 0.03], [sideZ(yl, fa), yl], [sideZ(yl, fb), yl], [sideZ(yh, fb), yh], [sideZ(yh, fa + 0.02), yh]], (z, y) => W(y) + 0.003);
      const zh = sideZ(C.belt, fb) + 0.14; pair(0.02, 0.035, 0.17, W(C.belt - 0.12) + 0.012, C.belt - 0.12, zh, BLACK); pair(0.02, 0.075, 0.2, W(C.belt - 0.12) + 0.001, C.belt - 0.12, zh, DARK);
      sym([[W(C.belt) + 0.035, C.belt - 0.25, sideZ(C.belt, fb) - 0.07], [W(C.belt + 0.4) + 0.04, C.belt + 0.4, sideZ(C.belt + 0.4, fb) - 0.07]], 0.013, CHROME);          // barre d'appui
      /* essuie-glaces */
      const scr = (x, k) => { const y = mix(C.ws[0], C.ws[1], k); return [x, y, F(y) + 0.022]; }; for (const x of [0.62, -0.12]) { const tg = x > 0 ? 5 : 6, a = scr(x, -0.02), e = scr(x - 0.62, 0.1); CarFinish.bar(B, a, scr(x - 0.3, 0.06), 0.022, BLACK, tg); CarFinish.bar(B, scr(x - 0.02, 0.07), e, 0.016, BLACK, tg); (WIPE_LOG = WIPE_LOG || []).push([tg, a, e, scr(x, 0.6)]); }
    }

    /* ---------- habitacle ---------- */
    const [hx, hy, hz] = S.head; HEAD_LOG = S.head.slice();
    if (open) {
      const yf = yB + 0.02, wb = W(C.belt), zd = hz + 0.62, zf = F(C.belt), rc = cv[3](C.belt) * 0.4; CABIN_LOG = { cf: zf, rf: F(C.ws[1]), xb: wb, xr: W(C.ws[1]), yA: C.belt, yr: C.ws[1], z1: 2.8 };
      box((wb - rc) * 2 - 0.02, 0.16, zf - rc - zd - 0.02, 0, C.belt - 0.12, (zf - rc + zd) / 2, SEAT); box(0.5, 0.17, 0.12, hx, C.belt - 0.07, zd, BLACK); box(0.34, 0.11, 0.01, hx, C.belt - 0.05, zd - 0.065, SCREEN); box(0.36, 0.3, 0.12, 0.02, C.belt - 0.18, zd, BLACK); for (let i = 0; i < 6; i++) box(0.022, 0.022, 0.03, -0.07 + (i % 3) * 0.08, C.belt - 0.12 - (i > 2 ? 0.08 : 0), zd - 0.065, i & 1 ? TAIL : CHROME);
      const h = hy - 0.72 - yf; if (h > 0.05) box(0.42, h, 0.42, hx, yf + h / 2, hz + 0.05, INNER);          // socle du siège
      const x1 = wb - 0.1, x2 = Math.min(W(C.sw[1]) - 0.09, W(yT - 0.1) - 0.08), zb = Math.max(cv[2](C.belt) + 0.12, hz - 0.5), zt = Math.min(F(C.sw[1]) - 0.16, F(yT - 0.1) - 0.14), yt = yT - 0.1 - rc * 0.35;
      for (const s of SG) { tube([[s * x1, yf, zb], [s * x1, C.belt, zb], [s * x2, yt, zb]], 0.028, CAGE); tube([[s * x2, yt, zb], [s * (x2 - rc * 0.5), yt, zt], [s * (wb - 0.05 - rc), C.belt, zf - rc - 0.06]], 0.028, CAGE); } tube([[-x2, yt, zb], [x2, yt, zb]], 0.028, CAGE); tube([[rc * 0.5 - x2, yt, zt], [x2 - rc * 0.5, yt, zt]], 0.028, CAGE); tube([[-x2, yt, zb], [x1, C.belt - 0.3, zb]], 0.024, CAGE);
      K.driver(S.head, hy - 0.2, hz + 0.5, 1);
    }

    /* ---------- châssis ---------- */
    pair(0.09, 0.27, 5.1, 0.42, 0.72, -0.15, DARK); for (const z of L > 1 ? [-2.55, -1.1, -0.4, 0.4] : [-2.55]) box(0.76, 0.16, 0.12, 0, 0.72, z, GUN);
    if (L > 1) { pair(0.012, 0.03, 4.9, 0.47, 0.84, -0.2, GUN); cyl('z', 0.05, 2.6, 0, 0.6, -0.5, STEEL, 8); cyl('x', 0.075, 1.4, 0, R, ZR, GUN); cyl('x', 0.2, 0.34, 0, R, ZR, GUN, L > 2 ? 20 : 12); cyl('z', 0.13, 0.2, 0, R + 0.02, ZR + 0.2, GUN, 12); cyl('x', 0.06, 1.5, 0, R - 0.06, ZF, GUN); for (const s of SG) { cyl('y', 0.1, 0.2, s * 0.52, 0.72, ZR - 0.36, BLACK); cyl('y', 0.11, 0.03, s * 0.52, 0.74, ZR - 0.36, GUN); tube([[s * 0.5, R + 0.02, ZR], [s * 0.46, 0.66, ZR + 0.72]], 0.035, GUN); } }
    box(0.76, 0.5, 1.5, 0, 0.78, 1.55, GUN);          // moteur, vu dans les passages de roue
    for (const s of SG) {          // roues ; à l'arrière, elles sont jumelées
      wheel(s, 1.03, ZF, 0.36, 0); wheel(s, 0.93, ZR, 0.62, 1);
      fender(s, ZR, { in: 0.6, out: 1.25, r: R + 0.1, a0: -1.45, a1: 1.45, lip: 0.07 });
    }
    /* carénages latéraux : flanc, dessus en tôle antidérapante, marche, ouïes */
    const [ka, kb] = S.skirt, kx = 1.2, kt = 1.0; for (const s of SG) {
      const N = [1, 2, 4, 6, 8][L], P = []; for (let i = 0; i <= N; i++) { const z = mix(ka, kb, i / N); P.push([[kx - 0.03, 0.28], [kx, 0.36], [kx, 0.56], [kx, 0.76], [kx, 0.94], [kx - 0.018, 0.985], [kx - 0.06, kt]].map(([x, y]) => [s * x, y, z])); }
      if (S.tanks) continue;
      grid(P, (x, y, z) => pt(s, y < 0.34 ? -0.7 : (y - 0.3) / 0.7 * 0.8, z, [s, 0, 0]), (x, y) => [s, y > 0.97 ? 1.5 : 0, 0], 1);
      grid([[[s * 0.46, kt, ka], [s * (kx - 0.06), kt, ka]], [[s * 0.46, kt, kb], [s * (kx - 0.06), kt, kb]]], DARK, [0, 1, 0], 1);
      for (const [z, d] of [[ka, -1], [kb, 1]]) grid([[[s * 0.46, 0.28, z], [s * 0.46, kt, z]], [[s * kx, 0.28, z], [s * kx, 0.97, z]]], body, [0, 0, d], 1);
      if (L > 1) { const zc = mix(ka, kb, 0.72); box(0.012, 0.2, 0.42, s * (kx + 0.001), 0.76, zc, BLACK); for (let i = 0; i < 4; i++) box(0.028, 0.014, 0.4, s * (kx + 0.006), 0.69 + i * 0.045, zc, ALU, 0, 0); box(0.012, 0.1, 0.34, s * (kx + 0.001), 0.46, zc, BLACK); box(0.05, 0.018, 0.34, s * (kx + 0.004), 0.415, zc, CHROME);
        for (const f of [0.08, 0.5, 0.94]) CarFinish.bar(B, [s * (kx + 0.003), 0.37, mix(ka, kb, f)], [s * (kx + 0.003), 0.94, mix(ka, kb, f)], 0.009, BLACK); if (L > 2) for (const f of [0.11, 0.3, 0.47]) for (const y of [0.4, 0.92]) cyl('x', 0.013, 0.01, s * (kx + 0.004), y, mix(ka, kb, f), CHROME, 6); }
    }
    /* derrière la cabine : réservoir d'eau des freins et ses sangles, bouteilles d'air, passerelle, flexibles */
    cyl('x', 0.23, 1.46, 0, 1.25, -0.8, ALU, L > 1 ? seg : 8); if (L > 1) { for (const x of [-0.42, 0, 0.42]) { cyl('x', 0.236, 0.045, x, 1.25, -0.8, GUN, seg); } for (const s of SG) { cyl('x', 0.19, 0.03, s * 0.74, 1.25, -0.8, STEEL, seg, 0.23); box(0.06, 0.2, 0.36, s * 0.42, 0.98, -0.8, GUN); } cyl('y', 0.055, 0.05, 0.22, 1.49, -0.8, RED, 10); }
    box(1.0, 0.03, 0.7, 0, 0.9, -0.78, GUN); if (L > 2) for (let i = 0; i < 7; i++) box(0.94, 0.008, 0.02, 0, 0.918, -0.5 - i * 0.09, ALU);
    if (L > 1) { const zc = cv[2](1.4) - 0.02; [[-0.16, RED], [0, YEL], [0.16, BLUE]].forEach(([x, c]) => { box(0.07, 0.07, 0.04, x, 1.62, zc, GUN); tube([[x, 1.6, zc - 0.03], [x * 1.5, 1.52, zc - 0.34], [x, 1.12, -1.12], [x * 0.7, 0.98, -1.3]], 0.016, c); }); }
    /* sellette : plateau fendu vers l'arrière, sur ses supports */
    box(1.24, 0.03, 1.4, 0, 0.93, ZR, DARK); pair(0.12, 0.12, 0.42, 0.36, 1.0, -1.8, GUN);
    if (L > 1) { B.addGeo(new THREE.CylinderGeometry(0.46, 0.48, 0.065, seg, 1, false, Math.PI + 0.22, TAU - 0.44), M.makeTranslation(0, 1.08, -1.8), () => STEEL, 0); for (const s of SG) { const g = new THREE.BoxGeometry(0.24, 0.04, 0.34).rotateX(-0.32); B.addGeo(g, M.makeTranslation(s * 0.24, 1.03, -2.3), () => STEEL, 0); } cyl('y', 0.09, 0.012, 0, 1.116, -1.8, BLACK, 14); if (L > 2) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5; cyl('y', 0.022, 0.012, Math.sin(a) * 0.36, 1.117, -1.8 + Math.cos(a) * 0.36, GUN, 6); } } else cyl('y', 0.46, 0.07, 0, 1.08, -1.8, STEEL, 10);
    /* poupe : barre anti-encastrement, feux ronds, bavettes, crochet */
    box(2.3, 0.24, 0.1, 0, 0.6, -2.74, acc); pair(0.1, 0.3, 0.3, 0.42, 0.72, -2.62, DARK); box(2.3, 0.2, 0.05, 0, 0.86, -2.79, DARK); if (L > 1) { box(2.32, 0.02, 0.12, 0, 0.725, -2.745, CHROME); for (const s of SG) { [[1.03, TAIL], [0.87, TAIL], [0.71, AMBER]].forEach(([x, c]) => { cyl('z', 0.073, 0.03, s * x, 0.86, -2.82, CHROME, seg); cyl('z', 0.058, 0.02, s * x, 0.86, -2.835, c, seg); }); box(0.5, 0.42, 0.014, s * 0.92, 0.42, -2.48, BLACK); box(0.5, 0.05, 0.02, s * 0.92, 0.6, -2.49, STEEL); } box(0.3, 0.13, 0.02, 0, 0.6, -2.8, BLACK); tube([[-0.07, 0.72, -2.78], [-0.07, 0.72, -2.86], [0.07, 0.72, -2.86], [0.07, 0.72, -2.78]], 0.02, RED); } else pair(0.36, 0.13, 0.04, 0.92, 0.86, -2.83, TAIL);
    /* cheminées : tube, manchon percé, colliers qui les tiennent à la cabine */
    { const [sx, sy, sz] = S.stack, pr = S.chrome ? CHROME : STEEL, Y = sy; for (const s of SG) { const x = s * sx; cyl('y', 0.07, Y - 0.98, x, (Y + 0.98) / 2, sz, pr, L > 1 ? seg : 6); cyl('y', 0.108, (Y - 1) * 0.55, x, 1.02 + (Y - 1) * 0.36, sz, S.chrome ? STEEL : GUN, L > 1 ? seg : 6); tube([[x, 1.02, sz], [x * 0.8, 0.88, sz], [s * 0.45, 0.82, sz + 0.14]], 0.06, GUN);
      if (L > 1) { cyl('y', 0.058, 0.01, x, Y + 0.002, sz, BLACK, seg); for (const y of [1.18, 1.3 + (Y - 1) * 0.3]) { cyl('y', 0.115, 0.03, x, y, sz, CHROME, seg); CarFinish.bar(B, [x, y, sz], [s * 0.7, y, Math.max(sz + 0.02, cv[2](Math.max(yB, y)) + 0.01)], 0.03, GUN); } if (L > 2) for (let i = 0; i < 5; i++) for (const a of [-0.9, 0, 0.9]) { const q = 0.109, y = 1.24 + i * (Y - 1) * 0.085; box(0.035, 0.05, 0.012, x + Math.sin(a) * q * s, y, sz - Math.cos(a) * q, BLACK, 0, 0, -a * s); } } } }

    /* roue : pneu rainuré, jante avant bombée ou arrière creuse, goujons */
    function wheel(s, x, z, w, dual) {
      const h = w / 2, X = s * x, rr = 0.3, off = CarLOD.park && CarLOD.park.off === WHEEL_LOG.length; WHEEL_LOG.push({ x: s * (x + h - 0.02), y: R, z, r: 0.26, xi: s * (x - h) });
      if (off) { cyl('x', 0.11, 0.2, s * (x - h + 0.1), R, z, GUN, 16); cyl('x', 0.21, 0.04, s * (x - h + 0.08), R, z, STEEL, 24); return; }
      const lathe = (P, col, dx) => { const g = new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(p[0], p[1])), seg); g.rotateZ(s > 0 ? -Math.PI / 2 : Math.PI / 2); B.addGeo(g, M.makeTranslation(X + s * (dx || 0), R, z), typeof col === 'function' ? col : () => col, 0); };
      const tyre = (dx, q, bare) => { const G = L > 2 && !bare ? [-0.36, 0.36].flatMap((u) => [[R, u * q - 0.016], [R - 0.022, u * q - 0.012], [R - 0.022, u * q + 0.012], [R, u * q + 0.016]]) : [];
        lathe(L < 1 ? [[rr, -q], [R, -q], [R, q], [rr, q]] : [[rr, -q], [R - 0.05, -q], [R - 0.012, -q + 0.02], [R, -q + 0.045], ...G, [R, q - 0.045], [R - 0.012, q - 0.02], [R - 0.05, q], [rr + 0.03, q + 0.004], [rr, q - 0.01]], (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? FLANK : Math.hypot(cy - R, cz - z) < R * Math.cos(Math.PI / seg) - 0.014 && Math.abs(cx - X - s * dx) < q * 0.6 ? BLACK : TIRE), dx); };
      if (dual && L > 0) { tyre(h - 0.145, 0.145); tyre(-h + 0.145, 0.145, 1); cyl('x', rr, 0.06, X, R, z, BLACK, seg); } else tyre(0, h);
      const cust = CUR_LV && (CUR_LV.rimSt | 0), dish = dual ? 0.15 : 0.035;          // dish : creux du voile
      lathe([[rr, h - 0.012], [rr + 0.012, h + 0.006], [rr - 0.012, h + 0.008], [rr - 0.03, h - 0.03], [rr - 0.045, h - dish], [0.17, h - dish + 0.005], [0.15, h - dish + 0.03], [0, h - dish + 0.03]].slice(L < 1 ? 3 : 0), (cx, cy, cz) => (Math.hypot(cy - R, cz - z) > rr - 0.02 && L > 1 ? CHROME : hub)); lathe([[0, -h + 0.012], [rr, -h + 0.012]], BLACK);
      const xo = x + h - dish; if (cust) rimSpokes(B, M, s * (xo + 0.03), R, z, rr * 0.9, hub);
      if (L > 1) {
        const N = L > 2 ? 10 : 8, disc = (g, dx, y, z1, col) => B.addGeo(g.rotateY(s * Math.PI / 2), M.makeTranslation(s * dx, y, z1), () => col, 0); for (let i = 0; i < N; i++) { const a = (i + 0.5) * TAU / N; if (!cust) disc(new THREE.CircleGeometry(0.027, L > 2 ? 10 : 6), xo + 0.009, R + Math.cos(a) * 0.212, z + Math.sin(a) * 0.212, BLACK); }
        for (let i = 0; i < 10; i++) { const a = i * TAU / 10; if (L > 2 || !(i & 1)) disc(new THREE.ConeGeometry(0.017, 0.045, 6, 1, true).rotateX(Math.PI / 2), xo + 0.05, R + Math.cos(a) * 0.125, z + Math.sin(a) * 0.125, CHROME); }
        const hl = dual ? 0.12 : 0.07; cyl('x', 0.085, hl, s * (xo + 0.03 + hl / 2), R, z, dual ? hub : CHROME, seg); cyl('x', 0.05, 0.014, s * (xo + 0.036 + hl), R, z, dual ? CHROME : acc, 12);
      }
      CarFinish.tyreBand(B, s * (x + h + 0.006), R, z);
    }
    /* aile : bande roulée autour de la roue, bord retombant ; o : bords, rayon, angles depuis la verticale (vers l'avant : positif) */
    function fender(s, z, o) {
      const N = [4, 6, 9, 14, 20][L], P = [], w = o.out - o.in, z0 = o.zc || 0; for (let i = 0; i <= N; i++) { const a = mix(o.a0, o.a1, i / N), at = (r, x) => [s * x, R + r * Math.cos(a) * (o.ky || 1), z + z0 + r * Math.sin(a) * (o.kz || 1)]; P.push([at(o.r, o.in), at(o.r + 0.012, o.in + w * 0.45), at(o.r + 0.008, o.out - 0.07), at(o.r - 0.012, o.out - 0.02), at(o.r - o.lip, o.out)]); }
      grid(P, (x) => (L > 1 && Math.abs(x) > o.out - 0.022 ? o.edge || acc : o.col || body), (x, y, zz) => { const e = clamp((Math.abs(x) - o.out + 0.08) / 0.07, 0, 1); return [s * e * 1.4, (y - R) * (1 - e * 0.6), (zz - z) * (1 - e * 0.6)]; }, 1, 0, L > 1 ? DARK : null);
    }
    K.fender = fender;
    /* bandeau posé sur la tôle de l'avant, coins compris */
    K.band = (y0, y1, col, off) => { for (const s of SG) { const at = (y) => ring(y).slice(0, j0).map(([x, z], j) => { const h = dir(Math.max(0, j - 1), s); return [s * x + h[0] * off, y, z + h[2] * off]; }); const a = at(y0), b = at(y1); for (let j = 0; j + 1 < a.length; j++) grid([[a[j], b[j]], [a[j + 1], b[j + 1]]], col, dir(j, s), 1); } };

    /* ---------- outils des trois avants ---------- */
    /* bandeau qui fait le tour de l'avant : rows [hauteur, demi-largeur, avant, rayon], jusqu'à zE ; col(hauteur, x) */
    const wrap = (rows, zE, col, part) => { for (const s of SG) { const P = rows.map(([y, w, f, r]) => { const o = [[0, f], [0.33, f], [0.62, f], [w - r, f]]; for (let i = 1; i <= nc; i++) { const a = Math.PI / 2 * i / nc; o.push([w - r + r * Math.sin(a), f - r + r * Math.cos(a)]); } o.push([w, zE]); return o.map(([x, z]) => [s * x, y, z]); });
      for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[i].length; j++) grid([[P[i][j], P[i][j + 1]], [P[i + 1][j], P[i + 1][j + 1]]], col((rows[i][0] + rows[i + 1][0]) / 2, Math.abs(P[i][j][0] + P[i][j + 1][0]) / 2), dir(j, s), part ? 0 : 1, part, L > 1 ? DARK : null);
      for (const [q, d] of [[P[0], -1], [P[P.length - 1], 1]]) grid([q, q.map((p) => [p[0] * 0.8, p[1], p[2] - 0.22])], col(q[0][1], 0.5), [0, d, 0], part ? 0 : 1, part); } };
    /* flanc entre le passage de roue avant et le plancher de la cabine */
    const arch = (x, za, zb, yt, r) => { const N = L > 1 ? [0, 0, 12, 18, 26][L] : 6; for (const s of SG) { const P = []; for (let i = 0; i <= N; i++) { const a = mix(-Math.PI / 2, Math.PI / 2, i / N), c = Math.cos(a), q = Math.sin(a), k = Math.min(c > 1e-6 ? (yt - R) / c : 1e9, q > 0 ? (zb - ZF) / q : q < 0 ? (ZF - za) / -q : 1e9); P.push([[s * x, R + r * c, ZF + r * q], [s * x, R + k * c, ZF + k * q]]); } grid(P, (a, y, z) => pt(s, 0.1, z, [s, 0, 0]), [s, 0, 0], 1, 0, DARK); } };
    const lamp = (x, y, z, r, c) => { for (const s of SG) { if (L > 1) { cyl('z', r * 1.16, 0.06, s * x, y, z, CHROME, seg); cyl('z', r * 0.98, 0.012, s * x, y, z + 0.028, GUN, seg); B.addGeo(new THREE.SphereGeometry(r * 0.78, seg, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.4, 1).rotateX(Math.PI / 2), M.makeTranslation(s * x, y, z + 0.03), () => c || LITE, 0); } else cyl('z', r, 0.05, s * x, y, z, c || LITE, 8); } };
    const mirror = (x, y, z, w, h, col, y1) => { for (const s of SG) { const q = s > 0 ? 3 : 4, g = L > 1 ? CarFinish.rbox(w, h, 0.12, 0.03) : new THREE.BoxGeometry(w, h, 0.1); B.addGeo(g, M.makeTranslation(s * x, y, z), () => col, 0, q); if (L > 1) { box(w - 0.04, h * 0.6, 0.008, s * x, y + h * 0.15, z - 0.062, CHROME, q); box(w - 0.04, h * 0.2, 0.008, s * x, y - h * 0.32, z - 0.062, CHROME, q); } for (const k of [h * 0.36, -h * 0.36]) CarFinish.bar(B, [s * x, y + k, z], [s * (W(y + k) - 0.02), y + k * 1.15, y1 != null ? y1 : z - 0.16], 0.026, BLACK, q); } };
    const horns = (x, y, z) => { if (L > 1) for (const s of SG) { cyl('z', 0.045, 0.32, s * x, y + 0.05, z, CHROME, 12, 0.018); cyl('z', 0.038, 0.006, s * x, y + 0.05, z + 0.161, BLACK, 12); box(0.03, 0.05, 0.05, s * x, y + 0.01, z - 0.08, GUN); } };
    const visor = (x, y, z, col) => { const P = []; for (let i = 0; i <= 8; i++) { const u = i / 4 - 1, k = 1 - 0.18 * u ** 4; P.push([[u * x, y, z - 0.02 - 0.05 * u ** 4], [u * x, y - 0.075, z + 0.21 * k]]); } grid(P, col, [0, 1, 0.5], 0, 0, BLACK); };
    S.draw(Object.assign(K, { S, wrap, arch, lamp, mirror, horns, visor, W, F, pt, seg, yT, C: { DARK, BLACK, CHROME, STEEL, GUN, ALU, LITE, WARM, AMBER, RED } }));
    return B.build();
  }

  /* ---------- les trois tracteurs ---------- */
  const SPEC = [
    /* Rheinau Kolossal : cabine avancée, haute et carrée, calandre à lames, casquette, rampe de phares */
    { skirt: [-1.2, 1.14], stack: [1.08, 2.75, 0.1], head: [0.5, 2.1, 1.7],
      cab: { lv: [[1.07, 1.19, 2.78, 0.3, 0.16, 0.06], [1.4, 1.2, 2.78, 0.3, 0.16, 0.06], [1.72, 1.19, 2.76, 0.3, 0.16, 0.06], [2.46, 1.12, 2.58, 0.32, 0.15, 0.06], [2.56, 1.09, 2.52, 0.34, 0.16, 0.08], [2.61, 1.02, 2.43, 0.4, 0.16, 0.1]], more: [2.1, 2.52], belt: 1.72, crown: 0.045, ws: [1.72, 2.42], sw: [1.76, 2.38], wc: 0, side: [0.04, 0.14, 0.18, 0.55, 0.62, 1], win: [1, 4], door: [0.1, 0.6] },
      draw(K) {
        const { L, box, pair, cyl, C, acc, body, W, F, pt, yT, tube, sym } = K, { BLACK, CHROME, DARK, GUN, ALU, LITE, WARM, AMBER, RED } = C;
        K.wrap([[0.76, 1.2, 2.78, 0.17], [0.9, 1.2, 2.785, 0.17], [1.08, 1.19, 2.78, 0.16]], 2.36, (y, x) => (x > 0.62 ? body : BLACK)); K.wrap([[0.27, 1.17, 2.76, 0.2], [0.34, 1.2, 2.84, 0.2], [0.6, 1.21, 2.86, 0.2], [0.75, 1.2, 2.82, 0.2]], 2.36, () => acc, 2); K.arch(1.2, 1.14, 2.36, 1.08, 0.56); for (const s of [1, -1]) K.fender(s, ZF, { in: 0.8, out: 1.24, r: 0.6, a0: -1.5, a1: 1.5, lip: 0.06, col: DARK, edge: DARK });
        /* calandre : fond noir, lames, jonc */
        box(1.62, 0.73, 0.03, 0, 1.2025, 2.775, BLACK); const n = L > 1 ? 6 : 4; for (let i = 0; i < n; i++) { const y = 0.9 + i * 0.6 / (n - 1); box(1.52, L > 1 ? 0.05 : 0.07, 0.05, 0, y, 2.8, i & 1 ? body : CHROME, 0, 0.35); }
        if (L > 1) { for (const y of [0.83, 1.575]) box(1.66, 0.024, 0.06, 0, y, 2.785, CHROME); pair(0.022, 0.75, 0.06, 0.82, 1.2, 2.785, CHROME); for (const x of [-0.42, 0, 0.42]) box(0.018, 0.66, 0.05, x, 1.2, 2.782, GUN); cyl('z', 0.085, 0.05, 0, 1.4, 2.82, CHROME, K.seg); cyl('z', 0.062, 0.054, 0, 1.4, 2.822, acc, K.seg); }
        /* phares doubles, veilleuses, pare-chocs : bouche, antibrouillards, crochet, lame */
        pair(0.36, 0.2, 0.05, 0.94, 0.87, 2.775, BLACK); K.lamp(0.86, 0.87, 2.8, 0.062); K.lamp(1.02, 0.87, 2.79, 0.062); if (L > 1) pair(0.34, 0.016, 0.06, 0.94, 0.99, 2.79, WARM); box(1.0, 0.17, 0.03, 0, 0.48, 2.85, BLACK, 2); if (L > 1) { for (let i = 0; i < 3; i++) box(0.96, 0.012, 0.02, 0, 0.43 + i * 0.05, 2.868, GUN, 2); for (const s of [1, -1]) { box(0.24, 0.14, 0.03, s * 0.74, 0.48, 2.85, BLACK, 2); cyl('z', 0.05, 0.03, s * 0.74, 0.48, 2.87, WARM, 14); } tube([[0.4, 0.62, 2.83], [0.4, 0.62, 2.9], [0.5, 0.62, 2.9], [0.5, 0.62, 2.83]], 0.018, RED); } box(2.06, 0.03, 0.2, 0, 0.255, 2.78, DARK, 2);
        K.visor(1.02, 2.53, 2.5, DARK); if (L > 1) for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) box(0.11, 0.03, 0.03, x, 2.5, 2.7, AMBER);
        /* déflecteur de toit et cornes */
        const N = L > 1 ? 7 : 2, P = []; for (let i = 0; i <= N; i++) { const u = i / N, z = 1.05 - 0.6 * u, y = yT + 0.03 + 0.29 * u ** 0.7; P.push([-0.95, -0.33, 0.33, 0.95].map((x) => [x, y, z])); } K.grid(P, (x) => (Math.abs(x) < 0.33 ? body : acc), [0, 1, 1], 0, 1, DARK); for (const s of [1, -1]) K.grid(P.map((r) => [r[0], [r[0][0], yT - 0.03, r[0][2]]]).map((r) => r.map((p) => [s * 0.95, p[1], p[2]])), acc, [s, 0, 0], 0, 1, DARK); K.horns(0.55, yT + 0.03, 1.5);
        K.mirror(1.24, 2.06, 2.55, 0.19, 0.46, DARK, 2.36);
        if (L > 1) { sym([[1.205, 1.2, 2.5], [1.2, 1.2, 2.3]], 0.012, CHROME); pair(0.02, 0.06, 0.1, 1.2, 1.18, 0.42, AMBER); }
      } },
    /* Redstone Convoy : le long nez américain, ailes rondes séparées, réservoirs chromés, double cheminée */
    { skirt: [-1.2, 0.95], tanks: 1, chrome: 1, stack: [1.08, 2.75, -0.62], head: [0.45, 2.08, 0.06], mid: 0.42, 
      cab: { lv: [[0.92, 1.09, 0.8, -0.52, 0.08, 0.06], [1.3, 1.1, 0.8, -0.52, 0.08, 0.06], [1.72, 1.09, 0.78, -0.52, 0.1, 0.06], [2.42, 1.03, 0.52, -0.5, 0.1, 0.06], [2.54, 1.0, 0.46, -0.48, 0.12, 0.1], [2.6, 0.92, 0.38, -0.42, 0.13, 0.12]], more: [2.05, 2.49], belt: 1.72, crown: 0.05, ws: [1.8, 2.4], sw: [1.78, 2.38], wc: 0, side: [0.06, 0.2, 0.25, 0.86, 1], win: [1, 3], door: [0.1, 0.9] },
      draw(K) {
        const { L, box, pair, cyl, C, acc, body, W, F, pt, yT, tube, sym, pod, curve, B } = K, { BLACK, CHROME, DARK, GUN, ALU, WARM, AMBER, STEEL } = C, seg = K.seg;
        /* capot : arête centrale, ouïes, attaches ; calandre chromée à barreaux */
        const hT = [[0.7, 1.77], [1.6, 1.7], [2.56, 1.58]], hW = [[0.7, 0.8], [1.5, 0.7], [2.56, 0.6]]; pod({ z: [0.7, 2.56], w: hW, top: hT, bot: 0.86, e: 7, n: [8, 12, 16, 24, 32][L], paint: pt, caps: [BLACK, BLACK] });
        pod({ z: [2.52, 2.68], w: [[2.52, 0.64], [2.64, 0.64], [2.68, 0.6]], top: [[2.52, 1.62], [2.64, 1.62], [2.68, 1.58]], bot: 0.62, e: 8, n: [8, 12, 16, 28, 36][L], m: 2, col: CHROME, caps: [CHROME, CHROME] }); box(1.04, 0.82, 0.02, 0, 1.1, 2.68, BLACK); const nb = L > 1 ? 13 : 7; for (let i = 0; i < nb; i++) box(L > 1 ? 0.026 : 0.04, 0.8, 0.03, (i / (nb - 1) - 0.5) * 0.96, 1.1, 2.695, CHROME);
        if (L > 1) { box(0.03, 0.03, 1.8, 0, 1.735, 1.62, CHROME, 0, 0.104); for (const s of [1, -1]) { for (let i = 0; i < 6; i++) box(0.012, 0.3, 0.035, s * (curve(hW)(1.5 + i * 0.1) + 0.002), 1.33, 1.5 + i * 0.1, BLACK); for (const z of [1.0, 2.3]) { box(0.03, 0.09, 0.04, s * (curve(hW)(z) + 0.004), 1.14, z, CHROME); } } box(0.16, 0.09, 0.02, 0, 1.52, 2.7, acc); }
        /* ailes avant qui descendent vers le marchepied */
        for (const s of [1, -1]) { K.fender(s, ZF, { in: 0.6, out: 1.24, r: 0.64, a0: -1.62, a1: 1.42, lip: 0.09, kz: 1.05 }); const P = []; const N = L > 1 ? 8 : 4; for (let i = 0; i <= N; i++) { const a = -1.62 + (1.42 + 1.62) * i / N, y = 0.5 + 0.63 * Math.cos(a), z = ZF + 0.67 * Math.sin(a); P.push([[s * 0.61, y, z], [s * 0.61, Math.max(0.9, y), z]]); } K.grid(P, DARK, [s, 0, 0], 1); }
        K.lamp(1.0, 1.0, 2.6, 0.12, WARM); if (L > 1) for (const s of [1, -1]) { cyl('z', 0.075, 0.24, s * 1.0, 1.0, 2.46, CHROME, seg, 0.135); tube([[s * 1.0, 0.92, 2.46], [s * 0.9, 0.72, 2.5], [s * 0.62, 0.72, 2.5]], 0.03, CHROME); box(0.1, 0.05, 0.05, s * 1.0, 1.16, 2.44, AMBER); } else pair(0.34, 0.06, 0.06, 0.8, 1.0, 2.5, CHROME);
        K.wrap([[0.32, 1.16, 2.76, 0.2], [0.36, 1.19, 2.82, 0.2], [0.58, 1.19, 2.82, 0.2], [0.62, 1.16, 2.76, 0.2]], 2.46, () => CHROME, 2); pair(0.12, 0.14, 0.4, 0.42, 0.5, 2.5, DARK, 2); if (L > 1) { for (const s of [1, -1]) { cyl('z', 0.05, 0.02, s * 0.72, 0.47, 2.83, WARM, 14, 0.055); cyl('z', 0.028, 0.02, s * 0.35, 0.47, 2.83, GUN, 8); } box(0.36, 0.13, 0.016, 0, 0.47, 2.83, BLACK, 2); }
        /* filtres à air, réservoirs, marchepieds */
        for (const s of [1, -1]) { cyl('z', 0.16, 0.46, s * 0.94, 1.42, 1.1, CHROME, L > 1 ? seg : 8); if (L > 1) { cyl('z', 0.12, 0.06, s * 0.94, 1.42, 1.36, STEEL, seg, 0.16); cyl('z', 0.166, 0.03, s * 0.94, 1.42, 0.96, GUN, seg); cyl('z', 0.166, 0.03, s * 0.94, 1.42, 1.24, GUN, seg); tube([[s * 0.94, 1.42, 0.88], [s * 0.86, 1.42, 0.84], [s * 0.7, 1.4, 0.9]], 0.06, BLACK); }
          cyl('z', 0.29, 1.5, s * 0.91, 0.6, -0.26, CHROME, L > 1 ? seg : 8); if (L > 1) { for (const z of [-0.8, -0.26, 0.28]) cyl('z', 0.296, 0.05, s * 0.91, 0.6, z, GUN, seg); for (const z of [-1.0, 0.48]) cyl('z', 0.24, 0.03, s * 0.91, 0.6, z, STEEL, seg, z < 0 ? 0.24 : 0.24); cyl('y', 0.045, 0.05, s * 0.95, 0.9, -0.7, BLACK, 10); }
          box(0.62, 0.035, 1.62, s * 0.86, 0.915, -0.26, DARK); box(0.05, 0.05, 1.62, s * 1.18, 0.905, -0.26, acc); box(0.3, 0.42, 0.34, s * 0.98, 0.62, 0.68, DARK); if (L > 1) for (const y of [0.45, 0.72]) { box(0.03, 0.03, 0.34, s * 1.145, y, 0.68, CHROME); box(0.2, 0.012, 0.3, s * 1.04, y + 0.012, 0.68, ALU); } }
        /* pare-brise en deux glaces, casquette, feux de gabarit, cornes, déflecteur */
        if (L > 1) CarFinish.bar(B, [0, 1.8, F(1.8) + 0.006], [0, 2.4, F(2.4) + 0.006], 0.035, body); K.visor(0.94, 2.5, 0.46, body); for (const x of L > 1 ? [-0.7, -0.35, 0, 0.35, 0.7] : [-0.5, 0.5]) { const g = new THREE.CapsuleGeometry(0.028, 0.06, L > 2 ? 3 : 1, L > 2 ? 8 : 5).rotateX(Math.PI / 2); B.addGeo(g, new THREE.Matrix4().makeTranslation(x, yT + 0.035, 0.3), () => AMBER, 0); } K.horns(0.5, yT + 0.04, 0.05);
        const N = L > 1 ? 6 : 2, P = []; for (let i = 0; i <= N; i++) { const u = i / N; P.push([-0.9, -0.33, 0.33, 0.9].map((x) => [x, yT + 0.03 + 0.25 * u ** 0.8, -0.08 - 0.36 * u])); } K.grid(P, (x) => (Math.abs(x) < 0.33 ? body : acc), [0, 1, 1], 0, 1, DARK); for (const s of [1, -1]) K.grid(P.map((r) => [[s * 0.9, r[0][1], r[0][2]], [s * 0.9, yT - 0.03, r[0][2]]]), acc, [s, 0, 0], 0, 1, DARK);
        K.mirror(1.23, 2.05, 0.64, 0.17, 0.42, CHROME, 0.5);
      } },
    /* Morvane Cyclope : la cabine-bulle, coins très ronds, pare-brise géant qui tourne sur les côtés, bandeau de feux */
    { skirt: [-1.2, 1.14], stack: [1.08, 2.6, 0.1], head: [0.5, 1.98, 1.55],
      cab: { lv: [[1.07, 1.18, 2.8, 0.3, 0.36, 0.1], [1.32, 1.19, 2.79, 0.3, 0.38, 0.1], [1.5, 1.185, 2.75, 0.3, 0.42, 0.1], [2.0, 1.14, 2.5, 0.31, 0.44, 0.14], [2.34, 1.08, 2.24, 0.34, 0.44, 0.2], [2.45, 1.01, 2.1, 0.4, 0.44, 0.24], [2.51, 0.88, 1.92, 0.5, 0.42, 0.26]], more: [1.75, 2.17, 2.4], belt: 1.5, crown: 0.07, ws: [1.5, 2.3], sw: [1.56, 2.26], wc: 0.62, side: [0.05, 0.14, 0.52, 0.6, 1], win: [1, 3], door: [0.08, 0.58] },
      draw(K) {
        const { L, box, pair, cyl, C, acc, body, W, F, pt, yT, tube, grid, B } = K, { BLACK, CHROME, DARK, GUN, LITE, WARM, AMBER, RED } = C;
        K.wrap([[0.7, 1.19, 2.79, 0.36], [0.88, 1.19, 2.8, 0.36], [1.08, 1.18, 2.8, 0.36]], 2.36, () => body); K.wrap([[0.27, 1.15, 2.72, 0.38], [0.34, 1.19, 2.8, 0.38], [0.52, 1.2, 2.82, 0.38], [0.69, 1.19, 2.8, 0.38]], 2.36, (y) => (y < 0.3 ? DARK : acc), 2); K.arch(1.19, 1.14, 2.36, 1.08, 0.56); for (const s of [1, -1]) K.fender(s, ZF, { in: 0.8, out: 1.23, r: 0.6, a0: -1.5, a1: 1.5, lip: 0.06, edge: DARK });
        /* bouche large, bandeau de feux, phares ronds sous leur sourcil */
        const mouth = (w, y0, y1, z, col) => K.grid([[-w, -w * 0.6, 0, w * 0.6, w], [-w * 0.92, -w * 0.58, 0, w * 0.58, w * 0.92]].map((r, i) => r.map((x) => [x, i ? y0 : y1, z])), col, [0, 0, 1], 0);
        mouth(0.72, 0.76, 1.06, 2.815, BLACK); if (L > 1) { for (let i = 0; i < 5; i++) box(1.3, 0.014, 0.024, 0, 0.8 + i * 0.056, 2.822, GUN); cyl('z', 0.1, 0.04, 0, 0.91, 2.83, CHROME, K.seg); cyl('z', 0.075, 0.046, 0, 0.91, 2.832, acc, K.seg); }
        K.band(1.23, 1.275, LITE, 0.012); if (L > 1) K.band(1.195, 1.31, BLACK, 0.006);
        pair(0.3, 0.17, 0.12, 0.86, 0.8, 2.72, BLACK); K.lamp(0.79, 0.8, 2.79, 0.056); K.lamp(0.93, 0.8, 2.775, 0.056); if (L > 1) pair(0.3, 0.03, 0.14, 0.86, 0.895, 2.735, acc);
        box(0.9, 0.13, 0.03, 0, 0.48, 2.81, BLACK, 2); if (L > 1) { for (const s of [1, -1]) { cyl('z', 0.045, 0.03, s * 0.62, 0.48, 2.82, WARM, 14); } tube([[0.24, 0.6, 2.79], [0.24, 0.6, 2.87], [0.34, 0.6, 2.87], [0.34, 0.6, 2.79]], 0.018, RED); box(1.6, 0.025, 0.2, 0, 0.255, 2.7, DARK, 2); }
        /* déflecteur fondu dans le toit, avec sa prise d'air */
        const N = [2, 3, 6, 10, 14][L], P = []; for (let i = 0; i <= N; i++) { const u = i / N, z = 1.72 - 1.3 * u, h = 0.34 * smooth01(u) ** 0.8 + 0.01, w = 0.62 + 0.26 * u; P.push([-1, -0.94, -0.33 / w, 0, 0.33 / w, 0.94, 1].map((q) => [q * w, yT + 0.07 - 0.05 * q * q + h * (Math.abs(q) === 1 ? 0 : 1 - 0.12 * q * q), z])); } K.grid(P, (x) => (Math.abs(x) < 0.33 ? body : acc), (x, y, z) => [x * 1.2, 0.6, 0.3], 0, 1); K.grid([P[N], P[N].map((p) => [p[0], yT, p[2] - 0.02])], BLACK, [0, 0, -1], 0, 1);
        if (L > 1) { K.grid([[[-0.28, yT + 0.13, 1.27], [0.28, yT + 0.13, 1.27]], [[-0.28, yT + 0.2, 1.14], [0.28, yT + 0.2, 1.14]]].map((r) => r.map((p) => [p[0], p[1] + 0.035, p[2]])), BLACK, [0, 1, 1], 0, 1); for (const x of [-0.6, -0.3, 0.3, 0.6]) box(0.09, 0.03, 0.05, x, yT + 0.03, 1.78, AMBER); }
        K.mirror(1.21, 1.95, 2.3, 0.18, 0.4, body, 2.0);
      } }
  ];
  const build = (bodyHex, accentHex, lv) => truck(Terre.kit(bodyHex, accentHex, lv), SPEC[clamp((lv && lv.mdl) | 0, 0, SPEC.length - 1)]);
  return { build, SPEC };
})();

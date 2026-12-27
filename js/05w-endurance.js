'use strict';
/* =====================================================================
   5w. HYPERCARS, PROTOTYPE, ANCIENNES ET VOITURES DE DRIFT (docs/VOITURES.md), sur la coque creuse commune (05t-stockcar.js),
   avec les outils de détail des autres voitures fermées (05u-fermees.js).
   Avant : des boîtes arrondies, des ailes en saucisse posées dessus, des phares et des feux qui flottaient devant la caisse, des roues
   qui dépassaient. Maintenant : ailes et cabine dans la tôle, habitacle visible, passages de roues creux, feux dans la carrosserie.
   ===================================================================== */
{
  const { skin, rect, lens, mouth, almond, splitter, diffuser, swan, seams, vents, rearSkin, pipes, sidePipe, lip } = Fermees.T;
  const WARM = [1, 0.95, 0.7], AMBER = [1, 0.55, 0.12];
  /* hauteur du dessus dans l'axe : malle, capot moteur ou toit */
  const spine = (K, z) => { if (z <= K.cb) return K.deckY(0, z); if (z >= K.rb) return K.roofY(0, z); const t = (z - K.cb) / (K.rb - K.cb); return K.back(t)[1] + 0.03 * t; };
  /* dérive dorsale : une plaque dressée sur l'axe ; P : [z, hauteur du bord], de l'arrière vers l'avant */
  const fin = (K, P, col, part) => {
    const w = 0.013, H = Modeles.curve(P), z0 = P[0][0], z1 = P[P.length - 1][0], n = [2, 3, 5, 8, 12][K.L], R = []; for (let i = 0; i <= n; i++) { const z = K.sp(z0, z1, i / n); R.push([z, Math.min(spine(K, z), H(z)) - 0.02, H(z)]); }
    for (const s of [1, -1]) K.grid(R.map(([z, a, b]) => [[s * w, a, z], [s * w, b, z]]), col, () => [s, 0, 0], !part);
    K.grid(R.map(([z, , b]) => [[-w, b, z], [w, b, z]]), col, () => [0, 1, 0], !part); K.grid([[-w, w].map((x) => [x, R[0][1], z0]), [-w, w].map((x) => [x, R[0][2], z0])], col, () => [0, 0, -1], !part);
  };
  /* cloison derrière le pilote, sous le capot moteur */
  const wall = (K) => { if (K.L >= 3) K.box(2 * K.XR(K.rb) - 0.02, K.yrB - K.y0 - 0.1, 0.02, 0, (K.yrB + K.y0) / 2, K.rb - 0.03, K.C.INNER); };
  /* phare ou feu rond dans la tôle : cercle chromé, verre bombé */
  const round = (K, x, y, r, col, z, dir, ring) => { const d = dir || 1, zz = z == null ? K.face(x, y) : z, n = K.L >= 3 ? 26 : K.L > 1 ? 14 : 8; for (const s of [1, -1]) { K.cyl(r * 1.22, 0.05, s * x, y, zz + d * 0.012, ring || K.C.CHROME, 'z', n); if (K.L >= 2) K.cyl(r * 1.04, 0.01, s * x, y, zz + d * 0.036, K.C.BLACK, 'z', n); } lens(K, x, y, r, col, zz + d * 0.034, d); };
  /* pare-chocs : une lame qui suit l'arrondi du nez ou de la poupe, posée sur deux butoirs */
  const bumper = (K, w, h, y, dir, col, part, ov) => {
    const z = dir > 0 ? K.z1 + 0.075 : K.z0 - 0.085, n = [4, 6, 8, 12, 18][K.L], g = new THREE.BoxGeometry(w, h, 0.075, n, 2, 1); deform(g, (p) => { p.z -= dir * 0.09 * smooth01((Math.abs(p.x) - w / 2 + 0.16) / 0.16); if (Math.abs(p.y) < 0.01) p.z += dir * 0.014; });
    K.B.addGeo(g, new THREE.Matrix4().makeTranslation(0, y, z), () => col, 0, part || 0); if (K.L >= 1) K.pair(0.06, h * 0.6, 0.12, 0.45, y, z - dir * 0.06, K.C.DARK, part || 0); if (ov && K.L >= 1) K.pair(0.045, h + 0.1, 0.06, ov, y + 0.01, z + dir * 0.035, col, part || 0);
  };
  /* baguette le long des flancs, interrompue aux passages de roues */
  const strip = (K, y, t, col, off) => { if (K.L < 1) return; const n = K.L >= 3 ? 26 : 14, Z = (i) => K.sp(K.z0 + 0.2, K.z1 - 0.2, i / n), ok = (z) => [K.AF, K.AR].every((a) => (z - a.z) ** 2 + (y - a.r) ** 2 > (a.ra + 0.04) ** 2); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = Z(i), b = Z(i + 1); if (ok(a) && ok(b)) K.bar([s * (K.side(a, y) + (off || 0.004)), y, a], [s * (K.side(b, y) + (off || 0.004)), y, b], t, col); } };
  /* toit en vinyle : une peau mate sur le pavillon, avec ses coutures */
  const vinyl = (K, col) => { const n = [1, 2, 4, 6, 9][K.L], m = [2, 4, 6, 8, 12][K.L], P = []; for (let i = 0; i <= n; i++) { const z = K.sp(K.rb + 0.015, K.rf - 0.015, i / n), r = []; for (let j = 0; j <= m; j++) { const x = K.sp(-1, 1, j / m) * (K.XR(z) - 0.012); r.push([x, K.roofY(x, z) + 0.006, z]); } P.push(r); } K.grid(P, col, () => [0, 1, 0], 1); };
  /* élargisseur d'aile rapporté : un arc rivé autour de la roue ; out : bord extérieur, th : épaisseur */
  const flares = (K, out, th, col, rivet) => {
    const n = [5, 8, 12, 18, 26][K.L]; for (const A of [K.AF, K.AR]) for (const s of [1, -1]) {
      const at = (r, a) => [A.r + r * Math.cos(a), A.z + r * Math.sin(a)], P = []; for (let i = 0; i <= n; i++) { const a = K.sp(-1.62, 1.62, i / n), k = 0.55 + 0.45 * Math.cos(a * 0.9), r0 = A.ra - 0.004; P.push([[0, r0 + th * 1.5 * k + 0.02], [0.75, r0 + th * k], [1, r0 + th * 0.55 * k], [1, r0], [0, r0]].map(([u, r]) => { let [y, z] = at(r, a); if (u < 1) y = Math.min(y, K.top(z) - 0.035); const x0 = K.side(z, Math.max(y, K.y0)) - 0.012; return [s * K.sp(x0, out, u), y, z]; })); }
      K.grid(P, col, (x, y, z, j) => { const d = [y - A.r, z - A.z], l = Math.hypot(d[0], d[1]) || 1, q = j < 2 ? 1 : j === 2 ? 0.01 : -1; return [j === 2 ? s : j < 2 ? s * 0.7 : 0, q * d[0] / l, q * d[1] / l]; }, 1);
      for (const e of [P[0], P[n]]) for (let j = 1; j < 3; j++) K.tri(e[0], e[j], e[j + 1], col, [0, -1, 0], 1);
      if (rivet && K.L >= 3) for (let i = 0; i < 9; i++) { const a = K.sp(-1.3, 1.3, i / 8), k = 0.55 + 0.45 * Math.cos(a * 0.9), [y, z] = at(A.ra + th * 1.5 * k + 0.002, a); if (y < K.top(z) - 0.05) K.cyl(0.011, 0.02, s * (K.side(z, y) + 0.012), y, z, K.C.STEEL, 'x', 8); }
    }
  };
  /* prise d'air sur le toit */
  const scoop = (K, w, h, l, z) => { const y = K.roofY(0, z) - 0.01, g = CarFinish.rbox(w, h, l, h * 0.42); deform(g, (p) => { if (p.z < 0 && p.y > 0) p.y *= 1 - 0.75 * (-2 * p.z / l) ** 2; }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(0, y + h / 2, z), () => K.body, 0); K.box(w * 0.78, h * 0.6, 0.012, 0, y + h * 0.52, z + l / 2 + 0.002, K.C.BLACK); };
  const row = (K, x0, x1, y, h, col, off, one) => rearSkin(K, rect(x0, x1, y - h / 2, y + h / 2), col, off, one);

  /* ---------- endurance : deux grandes ailes, une bulle étroite entre elles, un capot moteur qui file jusqu'à la poupe ---------- */
  const endu = (o) => Object.assign({ gap: 0.04, y0: 0.1, up: 0.28, wm: 0.995, fl: [0.028, 0.46], hx: [0.36, 0.16], win: 1, sill: [0.13, 0.045], zd: 0.72, mid: 0.4, xi: 0.522, wbow: 0.12, crown: 0.025, q: [1, 1], bg: [1, 1], arch: 0.05, bow: [0.16, 0.05], zm: 0.36, xm: 0.76, ym: 0.17, tum: 0.05, reach: 0.6, spk: 12, hs: 0.86, pr: 0.9 }, o);
  const HAX = [[1.5, 0.77, 0.34, 0.36], [-1.55, 0.74, 0.35, 0.42]];
  /* ouïes au-dessus des roues, prise d'air derrière la roue avant, trappes et prises rapides */
  const enduTrim = (K) => {
    const { BLACK, CHROME } = K.C; K.yrB = K.YR(K.rb); wall(K); vents(K, 0.62, 0.84, K.AF.z + 0.16, 5, 0.07); vents(K, 0.62, 0.84, K.AR.z + 0.14, 4, 0.075);
    skin(K, 'side', [[0.78, 0.24], [0.98, 0.2], [0.94, 0.5], [0.84, 0.54]], BLACK); if (K.L >= 2) for (const x of [-0.24, 0.24]) K.cyl(0.02, 0.012, x, K.deckY(0.24, K.z1 - 0.5) + 0.005, K.z1 - 0.5, CHROME, 'y', 10);
    if (K.L >= 2) { K.cyl(0.05, 0.012, 0.3, K.deckY(0.3, K.cf + 0.16) + 0.004, K.cf + 0.16, BLACK, 'y', 14); K.bar([0.08, K.roofY(0.08, K.rb + 0.1), K.rb + 0.1], [0.08, K.roofY(0.08, K.rb + 0.1) + 0.16, K.rb + 0.04], 0.007, BLACK); }
  };
  const HYPER = [
    /* Morvane Zénith : dérive dorsale et grand aileron. Nez court entre deux ailes hautes, bandeau de feux d'une aile à l'autre */
    endu({ ax: HAX, z: [-2.34, 2.24], top: [[-2.34, 0.66], [-1.95, 0.79], [-1.5, 0.83], [-0.7, 0.7], [0.15, 0.56], [0.8, 0.66], [1.4, 0.82], [1.75, 0.77], [2.04, 0.58], [2.24, 0.4]], cen: [[-2.34, 0.64], [-1.6, 0.61], [-0.6, 0.57], [0.5, 0.56], [1.05, 0.52], [1.7, 0.43], [2.24, 0.34]],
      wid: [[-2.34, 0.93], [-1.55, 0.955], [-0.4, 0.88], [0.5, 0.84], [1.5, 0.955], [2.24, 0.84]], cab: [-2.2, -0.62, 0.0, 0.98], yr: 1.04, yrR: 1.02, xr: 0.35, xrR: 0.31, xb: 0.53, xbR: 0.13, head: [0.17, 0.81, -0.2],
      front(K) {
        const { BLACK, LITE } = K.C; splitter(K, 1.9, 0.09, 0.12, { rod: 0.34, canard: [[0.3, 0.3], [0.42, 0.24]] }); mouth(K, [[-0.3, 0.15], [0.3, 0.15], [0.26, 0.25], [-0.26, 0.25]], 3, { one: 1 }); mouth(K, [[0.42, 0.15], [0.78, 0.16], [0.76, 0.3], [0.44, 0.27]], 4, {});
        almond(K, [[0.56, 0.43], [0.8, 0.44], [0.82, 0.6], [0.6, 0.55]], [[0.57, 0.435], [0.7, 0.44], [0.805, 0.45], [0.82, 0.59]], 0.04); if (K.L >= 2) skin(K, 'nose', rect(0, 0.34, 0.29, 0.302), LITE, { off: 0.012 });
      },
      rear(K) {
        const { BLACK, TAIL } = K.C; row(K, -0.88, 0.88, 0.5, 0.18, BLACK, 0.006, 1); row(K, -0.87, 0.87, 0.545, 0.028, TAIL, 0.014, 1); rearSkin(K, [[0.8, 0.44], [0.87, 0.44], [0.87, 0.53], [0.8, 0.53]], TAIL, 0.014); pipes(K, [[0.1, 0.46]], 0.05);
        diffuser(K, 1.6, 0.36, 9, 0.62); swan(K, 1.88, 0.4, 1.17, -2.06, 0.3, { ep: 0.34, dz: 0.3 }); if (K.L >= 1) CarFinish.wing(K.B, 1.86, 0.14, 0.03, 0, 1.25, -2.3, 0.5, K.C.DARK, 1);
      },
      trim(K) { enduTrim(K); fin(K, [[-2.26, 1.12], [-1.7, 1.07], [-1.0, 1.05], [-0.5, 1.05]], K.body); seams(K, [[0.36, 1.14], [0.32, 1.36], [0.26, 1.52], [0, 1.55]], null); } }),
    /* Valdoro Ombra : pas d'aileron. Ailes galbées, nez au ras du sol, poupe haute coupée net entre deux petites dérives */
    endu({ ax: HAX, z: [-2.34, 2.24], top: [[-2.34, 0.8], [-1.95, 0.84], [-1.5, 0.84], [-0.7, 0.7], [0.1, 0.53], [0.8, 0.64], [1.4, 0.81], [1.8, 0.73], [2.04, 0.52], [2.24, 0.33]], cen: [[-2.34, 0.78], [-1.7, 0.7], [-0.6, 0.57], [0.5, 0.53], [1.05, 0.48], [1.7, 0.37], [2.24, 0.28]],
      wid: [[-2.34, 0.9], [-1.55, 0.96], [-0.5, 0.86], [0.4, 0.83], [1.5, 0.955], [2.24, 0.8]], cab: [-2.3, -0.66, -0.04, 1.02], yr: 1.02, yrR: 1.0, xr: 0.36, xrR: 0.32, xb: 0.54, xbR: 0.2, arch: 0.03, head: [0.17, 0.8, -0.24], bow: [0.22, 0.03], mid: 0.36,
      front(K) {
        const { BLACK, LITE } = K.C; splitter(K, 1.84, 0.085, 0.12, { canard: [[0.28, 0.26]] }); mouth(K, [[-0.7, 0.14], [0.7, 0.14], [0.56, 0.23], [-0.56, 0.23]], 3, { one: 1 });
        for (const [y, a, b] of [[0.4, 0.56, 0.78], [0.48, 0.58, 0.81], [0.56, 0.61, 0.83]]) { skin(K, 'nose', [[a - 0.015, y - 0.022], [b + 0.01, y - 0.018], [b + 0.01, y + 0.03], [a - 0.005, y + 0.02]], BLACK); skin(K, 'nose', [[a, y - 0.01], [b, y - 0.006], [b, y + 0.018], [a + 0.01, y + 0.01]], LITE, { off: 0.014 }); }          // trois griffes
      },
      rear(K) {
        const { BLACK, TAIL, DARK } = K.C; row(K, -0.84, 0.84, 0.58, 0.24, BLACK, 0.006, 1); for (const y of [0.5, 0.58, 0.66]) rearSkin(K, [[0.5, y - 0.012], [0.84, y - 0.016], [0.84, y + 0.016], [0.54, y + 0.012]], TAIL, 0.014); pipes(K, [[0, 0.56]], 0.07);
        diffuser(K, 1.66, 0.42, 9, 0.72); for (const s of [1, -1]) { const y = K.deckY(0.84, -2.2); K.box(0.02, 0.26, 0.5, s * 0.86, y + 0.09, -2.1, K.acc, 1); } K.box(1.7, 0.02, 0.2, 0, 0.84, -2.3, DARK, 1); if (K.L >= 1) K.pair(0.02, 0.08, 0.16, 0.3, 0.8, -2.27, DARK, 1);
      },
      trim(K) { enduTrim(K); seams(K, [[0.36, 1.16], [0.32, 1.36], [0.26, 1.52], [0, 1.55]], null); const { DARK } = K.C; if (K.L >= 1) for (let i = 0; i < 6; i++) { const t = 0.3 + i * 0.09, [x, y, z] = K.back(t); K.box(x * 1.1, 0.012, 0.05, 0, y + 0.03 * t + 0.012, z, DARK, 0, 0.2); } fin(K, [[-2.24, 0.86], [-1.6, 0.93], [-0.9, 1.0]], K.acc); } }),
    /* Kitano Raijin : tout en angles. Ailes plates comme des ponts, prise d'air sur le toit, aileron en pont porté par ses joues */
    endu({ ax: HAX, z: [-2.34, 2.22], fl: [0.045, 0.5, 0.86], hx: [0.42, 0.1], top: [[-2.34, 0.76], [-1.9, 0.83], [-1.2, 0.82], [-0.75, 0.68], [0.1, 0.56], [0.75, 0.66], [1.15, 0.81], [1.85, 0.79], [2.05, 0.68], [2.22, 0.5]], cen: [[-2.34, 0.66], [-1.6, 0.6], [-0.5, 0.56], [0.5, 0.55], [1.05, 0.52], [1.7, 0.46], [2.22, 0.4]],
      wid: [[-2.34, 0.93], [-1.55, 0.93], [-0.6, 0.87], [0.4, 0.84], [1.5, 0.93], [2.22, 0.88]], cab: [-2.1, -0.6, 0.02, 0.92], yr: 1.02, yrR: 1.0, xr: 0.36, xrR: 0.32, xb: 0.53, xbR: 0.18, arch: 0.03, head: [0.17, 0.8, -0.18], bow: [0.1, 0.03], mid: 0.44, crown: 0.015, spk: 6,
      front(K) {
        const { BLACK, LITE } = K.C; splitter(K, 1.92, 0.09, 0.12, { rod: 0.4, canard: [[0.32, 0.32]] }); mouth(K, [[-0.36, 0.15], [0.36, 0.15], [0.36, 0.3], [-0.36, 0.3]], 4, { one: 1 }); mouth(K, [[0.46, 0.15], [0.82, 0.15], [0.82, 0.32], [0.46, 0.32]], 4, {});
        skin(K, 'nose', [[0.52, 0.46], [0.84, 0.46], [0.84, 0.64], [0.52, 0.6]], BLACK, { off: 0.008 }); skin(K, 'nose', [[0.77, 0.47], [0.83, 0.47], [0.83, 0.63], [0.77, 0.625]], LITE, { off: 0.016 }); for (const x of [0.58, 0.69]) lens(K, x, 0.53, 0.036, LITE, K.face(x, 0.53) + 0.012); if (K.L >= 1) skin(K, 'nose', rect(-0.36, 0.36, 0.345, 0.36), LITE, { off: 0.012, one: 1 });
      },
      rear(K) {
        const { BLACK, TAIL, DARK } = K.C; row(K, -0.89, 0.89, 0.57, 0.22, BLACK, 0.006, 1); rearSkin(K, rect(0.83, 0.885, 0.47, 0.67), TAIL, 0.014); row(K, -0.84, 0.84, 0.655, 0.02, TAIL, 0.014, 1); pipes(K, [[0.24, 0.53]], 0.048);
        diffuser(K, 1.62, 0.38, 7, 0.62); const y0 = K.deckY(0.88, -2.1) - 0.05; K.pair(0.022, 1.24 - y0, 0.56, 0.925, (1.24 + y0) / 2, -2.06, K.acc, 1); if (K.L < 1) K.box(1.84, 0.05, 0.44, 0, 1.17, -2.06, K.acc, 1); else { CarFinish.wing(K.B, 1.84, 0.42, 0.05, 0, 1.15, -2.02, 0.1, K.acc, 1); CarFinish.wing(K.B, 1.84, 0.15, 0.03, 0, 1.22, -2.27, 0.5, DARK, 1); K.pair(0.03, 0.42, 0.16, 0.2, 0.94, -2.04, DARK, 1); }
      },
      trim(K) { enduTrim(K); scoop(K, 0.36, 0.12, 0.46, -0.36); seams(K, [[0.4, 1.08], [0.38, 1.4], [0.34, 1.55], [0, 1.58]], null); skin(K, 'side', [[-0.98, 0.3], [-0.72, 0.26], [-0.72, 0.56], [-0.94, 0.62]], K.C.BLACK); } })
  ];
  /* Prototype : la caisse étroite et toute ronde des équipes privées. Optiques debout au bout des ailes, feux ronds, aileron bas */
  const PROTO = [
    endu({ ax: [[1.5, 0.73, 0.34, 0.34], [-1.5, 0.71, 0.35, 0.38]], wm: 0.946, z: [-2.24, 2.14], top: [[-2.24, 0.7], [-1.9, 0.8], [-1.45, 0.85], [-0.75, 0.74], [0.1, 0.62], [0.75, 0.68], [1.4, 0.84], [1.8, 0.79], [1.98, 0.64], [2.14, 0.46]], cen: [[-2.24, 0.66], [-1.6, 0.66], [-0.5, 0.62], [0.5, 0.62], [1.1, 0.58], [1.7, 0.5], [2.14, 0.42]], hx: [0.34, 0.17],
      wid: [[-2.24, 0.88], [-1.5, 0.905], [-0.4, 0.84], [0.5, 0.82], [1.5, 0.905], [2.14, 0.78]], cab: [-2.05, -0.56, 0.06, 0.92], yr: 1.06, yrR: 1.04, xr: 0.36, xrR: 0.32, xb: 0.52, xbR: 0.13, crown: 0.045, arch: 0.07, wbow: 0.15, head: [0.17, 0.83, -0.14], xm: 0.72, bow: [0.2, 0.06], fl: [0.03, 0.42], mid: 0.44, spk: 10,
      front(K) {
        const { BLACK, LITE } = K.C; splitter(K, 1.8, 0.09, 0.12, { rod: 0.3, canard: [[0.3, 0.26], [0.42, 0.2]] }); mouth(K, [[-0.24, 0.17], [0.24, 0.17], [0.2, 0.3], [-0.2, 0.3]], 3, { one: 1 }); mouth(K, [[0.36, 0.16], [0.72, 0.17], [0.7, 0.34], [0.4, 0.31]], 5, {});
        skin(K, 'nose', [[0.58, 0.47], [0.74, 0.47], [0.76, 0.7], [0.62, 0.7]], BLACK, { off: 0.008 }); for (const y of [0.53, 0.6]) lens(K, 0.655, y, 0.034, LITE, K.face(0.655, y) + 0.012); skin(K, 'nose', [[0.715, 0.48], [0.735, 0.48], [0.752, 0.69], [0.732, 0.69]], LITE, { off: 0.016 });
      },
      rear(K) {
        // rien d'une hypercar, vu de derrière : poupe grillagée, feux ronds empilés aux deux bouts, deux grosses sorties, un seul aileron bas posé sur ses joues
        const { BLACK, TAIL, CHROME, DARK } = K.C; row(K, -0.56, 0.56, 0.53, 0.24, BLACK, 0.006, 1); if (K.L >= 1) for (let i = 0; i < 4; i++) row(K, -0.54, 0.54, 0.46 + i * 0.05, 0.01, CHROME, 0.014, 1);
        rearSkin(K, rect(0.63, 0.8, 0.41, 0.66), BLACK, 0.006); for (const y of [0.475, 0.595]) lens(K, 0.715, y, 0.05, TAIL, K.z0 - 0.016, -1); pipes(K, [[0.3, 0.4]], 0.055);
        diffuser(K, 1.5, 0.34, 5, 0.55); const y0 = K.deckY(0.84, -2.0) - 0.05; K.pair(0.02, 1.0 - y0, 0.5, 0.845, (1.0 + y0) / 2, -2.0, K.acc, 1); if (K.L < 1) K.box(1.68, 0.05, 0.36, 0, 0.95, -2.04, K.acc, 1); else CarFinish.wing(K.B, 1.68, 0.36, 0.05, 0, 0.94, -2.02, 0.14, K.acc, 1);
        if (K.L >= 1) K.pair(0.02, 0.2, 0.14, 0.3, 0.84, -2.02, DARK, 1);
      },
      trim(K) { enduTrim(K); fin(K, [[-2.2, 1.05], [-1.5, 1.09], [-0.8, 1.09], [-0.42, 1.06]], K.body); seams(K, [[0.34, 1.08], [0.28, 1.36], [0.22, 1.56], [0, 1.6]], null); } })
  ];

  /* ---------- anciennes : grands coupés des années 1970, chromes, filet à la fenêtre du pilote ---------- */
  const vint = (o) => Object.assign({ ax: [[1.55, 0.81, 0.34, 0.29], [-1.55, 0.81, 0.34, 0.29]], gap: 0.08, y0: 0.23, up: 0.16, rc: 0.06, wm: 0.99, fl: [0.02, 0.5], mid: 0.58, zd: 0.72, bow: [0.1, 0.07], spk: 5, crown: 0.05, wbow: 0.09, zm: 0.12, xm: 0.95, reach: 0.7, hs: 1 }, o);
  /* capot et malle : joints, attaches, entrée d'air ; sorties d'échappement sous les portières */
  const vintTrim = (K, w) => { sidePipe(K, -0.72, 0.235); if (K.L >= 2) { const { CHROME } = K.C; for (const s of [1, -1]) for (const z of [K.z1 - 0.42, K.z0 + 0.3]) { K.cyl(0.024, 0.014, s * w, K.deckY(w, z) + 0.006, z, CHROME, 'y', 10); K.bar([s * w, K.deckY(w, z) + 0.012, z], [s * (w - 0.09), K.deckY(w, z) + 0.012, z + 0.02], 0.007, CHROME); } K.cyl(0.05, 0.012, -(K.wid(-1.0) - 0.12), K.deckY(0.8, -2.0) + 0.004, -2.0, CHROME, 'y', 16); } };
  const VINTAGE = [
    /* Redstone Sultan : le coupé rond. Hanches au-dessus des roues, lunette fuyante, quatre phares dans la calandre */
    vint({ z: [-2.52, 2.54], top: [[-2.52, 0.82], [-2.1, 0.92], [-1.55, 0.97], [-0.7, 0.88], [0.3, 0.88], [1.3, 0.92], [2.0, 0.88], [2.54, 0.77]], cen: [[-2.52, 0.83], [-1.8, 0.92], [-0.7, 0.89], [0.6, 0.91], [1.5, 0.93], [2.1, 0.88], [2.54, 0.78]], hx: [0.52, 0.2],
      wid: [[-2.52, 0.86], [-1.55, 0.965], [-0.3, 0.915], [1.5, 0.955], [2.54, 0.87]], cab: [-2.0, -1.02, -0.12, 0.56], yr: 1.35, yrR: 1.33, xr: 0.66, xrR: 0.62, xb: 0.81, xbR: 0.72, q: [0.55, 0.5], arch: 0.045, bg: [0.12, 1], head: [0.35, 1.05, -0.66],
      front(K) {
        const { BLACK, CHROME } = K.C; skin(K, 'nose', rect(-0.84, 0.84, 0.51, 0.71), BLACK, { one: 1 }); mouth(K, [[-0.34, 0.53], [0.34, 0.53], [0.34, 0.69], [-0.34, 0.69]], 6, { one: 1, col: CHROME, off: 0.012 }); for (const x of [0.48, 0.71]) round(K, x, 0.61, 0.078, WARM);
        bumper(K, 1.86, 0.13, 0.41, 1, CHROME, 2, 0.3); K.box(1.6, 0.1, 0.05, 0, 0.27, K.z1 - 0.04, BLACK, 2); if (K.L >= 1) skin(K, 'nose', rect(0.62, 0.76, 0.3, 0.34), AMBER, { off: 0.01 });
      },
      rear(K) {
        const { BLACK, CHROME, TAIL } = K.C; rearSkin(K, rect(-0.82, 0.82, 0.55, 0.73), CHROME, 0.006, 1); rearSkin(K, rect(-0.8, 0.8, 0.57, 0.71), BLACK, 0.01, 1); for (const x of [0.4, 0.55, 0.7]) rearSkin(K, rect(x - 0.06, x + 0.06, 0.585, 0.695), TAIL, 0.018);
        bumper(K, 1.86, 0.13, 0.42, -1, CHROME); K.B.addGeo(new THREE.BoxGeometry(1.5, 0.1, 0.02, K.L >= 2 ? 6 : 1, 1, 1).rotateX(-0.6), new THREE.Matrix4().makeTranslation(0, K.deckY(0.3, K.z0 + 0.06) + 0.045, K.z0 + 0.05), () => K.acc, 0, 1);
      },
      trim(K) {
        const { CHROME, BLACK } = K.C; vintTrim(K, 0.5); seams(K, [[0.68, 0.72], [0.68, 1.4], [0.62, 2.22], [0, 2.26]], [[0.58, -2.06], [0.6, -2.38], [0, -2.4]]); strip(K, 0.44, 0.014, CHROME);
        const y = K.deckY(0, 1.0), g = CarFinish.rbox(0.5, 0.09, 0.5, 0.035); deform(g, (p) => { if (p.y > 0) p.y -= 0.05 * clamp(0.5 - p.z / 0.5, 0, 1); }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(0, y + 0.02, 1.0), (a, b, c) => K.paint(a, b, c, 0, 1, 0), 0); K.box(0.42, 0.045, 0.012, 0, y + 0.035, 1.253, BLACK);
        skin(K, 'side', [[0.84, 0.5], [0.94, 0.5], [0.92, 0.72], [0.86, 0.72]], BLACK);
      } }),
    /* Halcyon Condor : l'ancienne des grands ovales. Nez en pointe rapporté, lunette fuyante, aileron plus haut que le toit */
    vint({ z: [-2.54, 2.62], top: [[-2.54, 0.84], [-1.55, 0.92], [0.3, 0.87], [1.3, 0.87], [1.8, 0.78], [2.2, 0.62], [2.62, 0.4]], wid: [[-2.54, 0.88], [-1.55, 0.965], [0, 0.94], [1.5, 0.95], [2.0, 0.86], [2.62, 0.52]], cab: [-2.06, -1.0, -0.06, 0.62], yr: 1.34, yrR: 1.32, xr: 0.64, xrR: 0.58, xb: 0.8, xbR: 0.68, q: [0.5, 0.42], arch: 0.02, bg: [0.06, 1], head: [0.35, 1.04, -0.6], bow: [0.06, 0.05], xb2: 0,
      front(K) {
        const { BLACK, DARK, CHROME } = K.C; mouth(K, [[-0.34, 0.27], [0.34, 0.27], [0.32, 0.33], [-0.32, 0.33]], 2, { one: 1 }); K.box(0.94, 0.024, 0.34, 0, 0.215, K.z1 - 0.1, DARK, 2); if (K.L >= 1) for (const s of [1, -1]) K.bar([s * 0.3, 0.3, K.z1 - 0.02], [s * 0.3, 0.22, K.z1 + 0.05], 0.014, DARK, 2);
        for (const s of [1, -1]) { const z = 2.18, x = 0.46, y = K.deckY(x, z); K.box(0.32, 0.13, 0.16, s * x, y + 0.03, z - 0.06, K.body, 0, 0.12); K.box(0.29, 0.1, 0.012, s * x, y + 0.032, z + 0.028, BLACK); }          // phares escamotables, ouverts
        for (const x of [0.395, 0.525]) { const y = K.deckY(0.46, 2.18) + 0.032; round(K, x, y, 0.04, WARM, 2.19); }
        const p = [[0, 2.5], [0.4, 2.5], [0.62, 2.3], [0.8, 1.98]].map(([x, z]) => [Math.min(x, K.side(z, K.top(z) - 0.06) - 0.06), z]); if (K.L >= 2) for (const s of [1, -1]) for (let i = 0; i + 1 < p.length; i++) K.bar([s * p[i][0], K.deckY(p[i][0], p[i][1]) + 0.003, p[i][1]], [s * p[i + 1][0], K.deckY(p[i + 1][0], p[i + 1][1]) + 0.003, p[i + 1][1]], 0.01, BLACK);          // joint du nez rapporté
      },
      rear(K) {
        const { BLACK, CHROME, TAIL } = K.C; rearSkin(K, rect(-0.82, 0.82, 0.57, 0.74), BLACK, 0.006, 1); rearSkin(K, rect(0.14, 0.78, 0.605, 0.705), TAIL, 0.014); if (K.L >= 1) for (const x of [0.35, 0.57]) rearSkin(K, rect(x - 0.008, x + 0.008, 0.605, 0.705), BLACK, 0.02);
        bumper(K, 1.84, 0.12, 0.42, -1, CHROME);
        const c = K.acc, x = 0.74; for (const s of [1, -1]) { const g = new THREE.BoxGeometry(0.05, 0.96, 0.44, 1, 4, 1); deform(g, (p) => { const k = p.y / 0.96 + 0.5; p.z = p.z * (1 - 0.25 * k) - 0.1 * k; p.x *= 1 - 0.3 * k; }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(s * x, K.deckY(x, -2.2) + 0.45, -2.16), () => c, 0, 1); }
        const yw = K.deckY(x, -2.2) + 0.92; if (K.L < 1) K.box(1.6, 0.05, 0.34, 0, yw, -2.27, c, 1); else CarFinish.wing(K.B, 1.6, 0.34, 0.05, 0, yw, -2.27, 0.1, c, 1);          // l'aileron géant
      },
      trim(K) {
        const { BLACK } = K.C; vintTrim(K, 0.5); seams(K, [[0.7, 0.78], [0.7, 1.3], [0.62, 1.86], [0, 1.92]], [[0.56, -2.12], [0.58, -2.38], [0, -2.4]]);
        for (const s of [1, -1]) { const x = 0.7, z = 1.5, y = K.deckY(x, z), g = CarFinish.rbox(0.24, 0.1, 0.4, 0.035); deform(g, (p) => { if (p.y > 0) p.y -= 0.06 * clamp(p.z / 0.4 + 0.5, 0, 1); }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(s * x, y + 0.015, z), () => K.body, 0); K.box(0.19, 0.05, 0.012, s * x, y + 0.025, z - 0.2, BLACK); }          // bosses au-dessus des roues, ouvertes vers l'arrière
      } }),
    /* Ironwood Baron : la berline officielle des années 70. Arêtes vives, capot interminable, phares superposés, toit en vinyle */
    vint({ z: [-2.52, 2.52], top: [[-2.52, 0.88], [-1.4, 0.91], [0.4, 0.91], [2.1, 0.9], [2.52, 0.86]], wid: [[-2.52, 0.93], [0, 0.95], [2.52, 0.93]], cab: [-1.58, -1.24, -0.06, 0.5], yr: 1.37, xr: 0.72, xrR: 0.71, xb: 0.84, xbR: 0.83, q: [0.55, 0.62], head: [0.37, 1.06, -0.62], bow: [0.03, 0.02], tum: 0.02, fl: [0.012, 0.6], crown: 0.02, mid: 0.6,
      front(K) {
        const { BLACK, CHROME } = K.C, z = K.z1 + 0.03, n = K.L >= 3 ? 13 : 7; K.box(1.06, 0.4, 0.05, 0, 0.64, z, CHROME); K.box(0.98, 0.33, 0.03, 0, 0.64, z + 0.02, BLACK); for (let k = 0; k < n; k++) K.box(0.016, 0.33, 0.026, (k / (n - 1) - 0.5) * 0.94, 0.64, z + 0.034, CHROME); if (K.L >= 2) K.box(0.06, 0.44, 0.05, 0, 0.65, z + 0.03, CHROME);
        K.pair(0.27, 0.4, 0.04, 0.74, 0.64, z - 0.005, CHROME); K.pair(0.24, 0.37, 0.02, 0.74, 0.64, z + 0.015, BLACK); for (const y of [0.73, 0.55]) round(K, 0.74, y, 0.072, WARM, z + 0.02);
        bumper(K, 1.9, 0.15, 0.36, 1, CHROME, 2, 0.4); K.box(1.7, 0.08, 0.05, 0, 0.26, K.z1 - 0.04, BLACK, 2);
      },
      rear(K) {
        const { BLACK, CHROME, TAIL } = K.C; rearSkin(K, rect(-0.88, 0.88, 0.56, 0.75), CHROME, 0.006, 1); rearSkin(K, rect(0.3, 0.86, 0.575, 0.735), BLACK, 0.012); for (const [a, b] of [[0.31, 0.48], [0.5, 0.67], [0.69, 0.85]]) rearSkin(K, rect(a, b, 0.59, 0.72), TAIL, 0.02); if (K.L >= 2) for (let k = 0; k < 3; k++) rearSkin(K, rect(-0.27, 0.27, 0.6 + k * 0.045, 0.612 + k * 0.045), BLACK, 0.012, 1);
        bumper(K, 1.9, 0.15, 0.4, -1, CHROME, 0, 0.4); K.box(1.7, 0.05, 0.1, 0, K.deckY(0.4, K.z0 + 0.08) + 0.02, K.z0 + 0.08, K.acc, 1);
      },
      trim(K) {
        const { CHROME, BLACK } = K.C; vintTrim(K, 0.56); vinyl(K, K.acc); seams(K, [[0.76, 0.62], [0.76, 1.4], [0.76, 2.3], [0, 2.34]], [[0.74, -1.66], [0.74, -2.38], [0, -2.4]]); strip(K, 0.56, 0.018, CHROME); if (K.L >= 1) for (const s of [1, -1]) K.bar([s * 0.74, K.deckY(0.74, 0.7) + 0.012, 0.7], [s * 0.74, K.deckY(0.74, 2.4) + 0.012, 2.4], 0.014, CHROME);
        if (K.L >= 2) { K.bar([0, K.deckY(0, 2.42), 2.42], [0, K.deckY(0, 2.42) + 0.09, 2.4], 0.012, CHROME); K.pair(0.05, 0.045, 1.5, 0.93, 0.29, 0, CHROME); } vents(K, 0.3, 0.6, 1.2, 3, 0.09);
      } })
  ];

  /* ---------- drift : voitures de série élargies, posées au sol, l'échangeur derrière le pare-chocs ---------- */
  const dri = (o) => Object.assign({ ax: [[1.35, 0.8, 0.33, 0.3], [-1.35, 0.79, 0.33, 0.33]], gap: 0.05, y0: 0.14, up: 0.24, wm: 0.985, fl: [0.004, 0.5], win: 1, sill: [0.08, 0.08], zd: 0.7, mid: 0.5, wbow: 0.07, bow: [0.1, 0.05], spk: 6, zm: 0.2, xm: 0.88, ym: 0.09, tum: 0.05, reach: 0.64, crown: 0.03, hs: 0.95 }, o);
  /* échangeur : une boîte d'aluminium à fines lames, au fond du pare-chocs ; crochets et sangles de remorquage */
  const cooler = (K, w, y, h) => { const { STEEL, BLACK, GUN } = K.C; skin(K, 'nose', rect(-w - 0.05, w + 0.05, y - h / 2 - 0.03, y + h / 2 + 0.03), BLACK, { one: 1 }); skin(K, 'nose', rect(-w, w, y - h / 2, y + h / 2), STEEL, { one: 1, off: 0.014 }); if (K.L >= 2) for (let i = 1; i < 6; i++) { const yy = y - h / 2 + h * i / 6; for (const s of [1, -1]) for (const [a, b] of [[0, 0.5], [0.5, 1]]) K.bar([s * a * w, yy, K.face(a * w, yy) + 0.018], [s * b * w, yy, K.face(b * w, yy) + 0.018], 0.008, GUN); } if (K.L >= 1) K.pair(0.045, h * 0.9, 0.03, w + 0.01, y, K.face(w, y) + 0.012, GUN); };
  const strap = (K) => { if (K.L >= 1) { K.box(0.045, 0.13, 0.014, 0.52, 0.25, K.z1 + 0.09, [0.85, 0.1, 0.12]); K.box(0.045, 0.13, 0.014, -0.2, 0.27, K.z0 - 0.09, [0.85, 0.1, 0.12]); } };
  const hoodPins = (K, x, z) => { if (K.L >= 2) for (const s of [1, -1]) K.cyl(0.022, 0.014, s * x, K.deckY(x, z) + 0.006, z, K.C.CHROME, 'y', 10); };
  const DRIFT = [
    /* Kitano Sora : coupé à malle. Phares fins, élargisseurs noirs rivés, aileron en col de cygne */
    dri({ z: [-2.1, 2.08], top: [[-2.1, 0.9], [-1.5, 0.935], [0.4, 0.87], [1.35, 0.82], [1.83, 0.72], [2.08, 0.6]], wid: [[-2.1, 0.79], [-1.35, 0.86], [0, 0.855], [1.35, 0.855], [2.08, 0.76]], cab: [-1.56, -0.92, -0.06, 0.74], yr: 1.24, yrR: 1.22, xr: 0.56, xrR: 0.53, xb: 0.74, xbR: 0.68, q: [0.42, 0.32], arch: 0.02, head: [0.32, 0.98, -0.42],
      front(K) {
        const { BLACK } = K.C; splitter(K, 1.72, 0.1, 0.14, { rod: 0.5, canard: [[0.36, 0.26], [0.47, 0.2]] }); cooler(K, 0.46, 0.27, 0.15); almond(K, [[0.36, 0.53], [0.7, 0.55], [0.72, 0.645], [0.38, 0.605]], [[0.37, 0.535], [0.54, 0.543], [0.69, 0.557]], 0.034); mouth(K, [[-0.3, 0.45], [0.3, 0.45], [0.28, 0.52], [-0.28, 0.52]], 3, { one: 1 }); skin(K, 'nose', [[0.6, 0.2], [0.72, 0.21], [0.72, 0.36], [0.58, 0.34]], BLACK); strap(K);
      },
      rear(K) {
        const { BLACK, TAIL, CHROME } = K.C; rearSkin(K, [[0.32, 0.66], [0.76, 0.66], [0.75, 0.81], [0.32, 0.79]], BLACK, 0.006); rearSkin(K, [[0.35, 0.685], [0.55, 0.685], [0.55, 0.77], [0.35, 0.765]], TAIL, 0.014); rearSkin(K, [[0.58, 0.685], [0.74, 0.685], [0.735, 0.785], [0.58, 0.775]], TAIL, 0.014); rearSkin(K, rect(-0.26, 0.26, 0.52, 0.64), K.C.DARK, 0.008, 1);
        diffuser(K, 1.3, 0.3, 6, 0.4); pipes(K, [[0.5, 0.36]], 0.06); swan(K, 1.72, 0.36, 1.3, -2.0, 0.46, { ep: 0.24, dz: 0.2 }); K.B.addGeo(new THREE.BoxGeometry(1.36, 0.09, 0.02, K.L >= 2 ? 6 : 1, 1, 1).rotateX(-0.7), new THREE.Matrix4().makeTranslation(0, K.deckY(0.3, K.z0 + 0.05) + 0.03, K.z0 + 0.03), () => K.body, 0, 1); strap(K);
      },
      trim(K) { flares(K, 0.972, 0.075, K.C.DARK, 1); seams(K, [[0.6, 0.86], [0.6, 1.3], [0.54, 1.82], [0, 1.86]], [[0.56, -1.64], [0.58, -2.0], [0, -2.02]]); vents(K, 0.16, 0.44, 1.42, 4, 0.085); hoodPins(K, 0.4, 1.74); skin(K, 'side', [[0.74, 0.52], [0.84, 0.52], [0.82, 0.68], [0.76, 0.68]], K.C.BLACK); } }),
    /* Kitano Hachi : le petit coupé anguleux des années 80. Phares escamotables ouverts, hayon vitré, becquet, un seul gros échappement */
    dri({ z: [-2.06, 2.06], top: [[-2.06, 0.87], [-1.4, 0.89], [0.4, 0.84], [1.35, 0.775], [2.06, 0.65]], wid: [[-2.06, 0.79], [-1.35, 0.835], [0, 0.83], [1.35, 0.83], [2.06, 0.77]], cab: [-1.94, -0.94, -0.12, 0.66], yr: 1.23, yrR: 1.2, xr: 0.56, xrR: 0.53, xb: 0.72, xbR: 0.66, q: [0.2, 0.2], arch: 0.02, bg: [0.08, 1], head: [0.32, 0.97, -0.46], bow: [0.05, 0.03], spk: 8, tum: 0.03, crown: 0.02,
      front(K) {
        const { BLACK, DARK } = K.C; splitter(K, 1.7, 0.1, 0.12, { rod: 0.46 }); cooler(K, 0.4, 0.28, 0.13); skin(K, 'nose', rect(-0.74, 0.74, 0.42, 0.52), DARK, { one: 1 }); if (K.L >= 1) skin(K, 'nose', rect(0.52, 0.72, 0.435, 0.5), AMBER, { off: 0.014 }); skin(K, 'nose', rect(-0.4, 0.4, 0.55, 0.59), BLACK, { one: 1 });
        const z = 1.76, x = 0.53, y = K.deckY(x, z); for (const s of [1, -1]) { K.box(0.34, 0.15, 0.13, s * x, y + 0.055, z - 0.03, K.body, 0, 0.08); K.box(0.3, 0.115, 0.012, s * x, y + 0.058, z + 0.04, BLACK); } skinBox(K, x, y + 0.058, z + 0.05); strap(K);
      },
      rear(K) {
        const { BLACK, TAIL, CHROME, STEEL } = K.C; rearSkin(K, rect(-0.75, 0.75, 0.62, 0.77), BLACK, 0.006, 1); rearSkin(K, rect(0.32, 0.6, 0.64, 0.75), TAIL, 0.014); rearSkin(K, rect(0.63, 0.73, 0.64, 0.75), AMBER, 0.014); K.box(1.44, 0.08, 0.06, 0, 0.46, K.z0 - 0.04, K.C.DARK);
        K.cyl(0.062, 0.34, -0.48, 0.25, K.z0 - 0.02, STEEL, 'z', K.L >= 3 ? 20 : 10); K.cyl(0.05, 0.012, -0.48, 0.25, K.z0 - 0.188, BLACK, 'z', K.L >= 3 ? 20 : 10); K.B.addGeo(new THREE.BoxGeometry(1.36, 0.13, 0.024, K.L >= 2 ? 6 : 1, 1, 1).rotateX(-0.75), new THREE.Matrix4().makeTranslation(0, K.deckY(0.3, K.z0 + 0.06) + 0.045, K.z0 + 0.03), () => K.acc, 0, 1); strap(K);
      },
      trim(K) { flares(K, 0.972, 0.08, K.C.DARK, 1); seams(K, [[0.62, 0.78], [0.62, 1.3], [0.62, 1.92], [0, 1.94]], null); strip(K, 0.52, 0.02, K.C.DARK); hoodPins(K, 0.3, 1.84); vents(K, 0.12, 0.36, 1.3, 3, 0.09); } }),
    /* Rheinau Kombi : le break de famille. Long toit jusqu'au hayon, barres de toit, calandre à deux naseaux, ailes élargies dans la tôle */
    dri({ z: [-2.12, 2.14], fl: [0.12, 0.42, 0.8], top: [[-2.12, 0.92], [-1.2, 0.93], [0.5, 0.88], [1.35, 0.84], [1.9, 0.77], [2.14, 0.68]], wid: [[-2.12, 0.8], [-1.35, 0.855], [0, 0.85], [1.35, 0.855], [2.14, 0.78]], cab: [-2.05, -1.8, -0.06, 0.72], yr: 1.35, yrR: 1.32, xr: 0.6, xrR: 0.58, xb: 0.75, xbR: 0.72, q: [0.14, 0.14], head: [0.34, 1.04, -0.38], spk: 5, crown: 0.025,
      front(K) {
        const { BLACK, CHROME, LITE } = K.C; splitter(K, 1.76, 0.1, 0.14, { rod: 0.5, canard: [[0.34, 0.24]] }); cooler(K, 0.42, 0.27, 0.15); skin(K, 'nose', rect(-0.76, 0.76, 0.51, 0.65), BLACK, { one: 1 });
        for (const s of [1, -1]) { K.box(0.17, 0.17, 0.03, s * 0.1, 0.57, K.z1 + 0.04, CHROME); K.box(0.145, 0.145, 0.02, s * 0.1, 0.57, K.z1 + 0.05, BLACK); if (K.L >= 2) for (let k = -2; k <= 2; k++) K.box(0.007, 0.145, 0.012, s * 0.1 + k * 0.026, 0.57, K.z1 + 0.06, CHROME); } for (const x of [0.4, 0.61]) { round(K, x, 0.58, 0.056, LITE); } skin(K, 'nose', rect(0.6, 0.72, 0.21, 0.34), BLACK); strap(K);
      },
      rear(K) {
        const { BLACK, TAIL, DARK, CHROME } = K.C; rearSkin(K, [[0.54, 0.6], [0.78, 0.6], [0.77, 0.85], [0.6, 0.85]], BLACK, 0.006); rearSkin(K, [[0.57, 0.62], [0.765, 0.62], [0.76, 0.7], [0.59, 0.7]], TAIL, 0.014); rearSkin(K, [[0.6, 0.76], [0.755, 0.76], [0.75, 0.83], [0.62, 0.83]], TAIL, 0.014); if (K.L >= 1) rearSkin(K, [[0.595, 0.712], [0.76, 0.712], [0.755, 0.748], [0.6, 0.748]], CHROME, 0.014); rearSkin(K, rect(-0.27, 0.27, 0.6, 0.72), DARK, 0.008, 1);
        diffuser(K, 1.3, 0.3, 6, 0.4); pipes(K, [[0.46, 0.35], [0.6, 0.35]], 0.045); const z = K.rb - 0.1, y = K.YR(K.rb) + 0.05; if (K.L < 1) K.box(1.24, 0.05, 0.3, 0, y, z, K.acc, 1); else CarFinish.wing(K.B, 1.26, 0.34, 0.045, 0, y, z, 0.08, K.acc, 1); K.pair(0.02, 0.13, 0.36, 0.63, y - 0.02, z, DARK, 1); K.pair(0.03, 0.07, 0.18, 0.34, y - 0.03, z + 0.12, DARK, 1); strap(K);
      },
      trim(K) {
        const { STEEL, BLACK } = K.C; seams(K, [[0.62, 0.84], [0.62, 1.3], [0.56, 1.86], [0, 1.9]], null); const x = 0.5; for (const s of [1, -1]) { K.bar([s * x, K.roofY(x, -1.5) + 0.05, -1.5], [s * x, K.roofY(x, -0.3) + 0.05, -0.3], 0.028, STEEL); for (const z of [-1.46, -0.9, -0.34]) K.box(0.03, 0.06, 0.05, s * x, K.roofY(x, z) + 0.022, z, STEEL); }          // barres de toit
        if (K.L >= 1) { const zm = -1.12, f = (t) => [K.sp(K.XB(zm), K.XR(zm), t), K.sp(K.belt(zm), K.YR(zm), t)]; for (const s of [1, -1]) K.bar([s * (f(0)[0] + 0.004), f(0)[1], zm - 0.04], [s * (f(1)[0] + 0.004), f(1)[1], zm + 0.02], 0.045, K.body); }          // montant de la portière arrière
        vents(K, 0.18, 0.42, 1.4, 3, 0.09); hoodPins(K, 0.42, 1.78);
      } })
  ];
  /* glace du phare escamotable : deux carrés dans un cadre noir */
  function skinBox(K, x, y, z) { for (const s of [1, -1]) for (const d of [-0.07, 0.07]) K.box(0.125, 0.085, 0.012, s * x + d, y, z, WARM); }
  Object.assign(Fermees.ALL, { hyper: HYPER, proto: PROTO, vintage: VINTAGE, drift: DRIFT });
  Object.assign(Fermees.T, { fin, wall, round, bumper, strip, scoop, row, endu, vint });          // pour les voitures d'époque (05xa-epoques-fermees.js)
}

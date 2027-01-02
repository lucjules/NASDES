'use strict';
/* =====================================================================
   5u. LES AUTRES VOITURES FERMÉES (docs/VOITURES.md) : GT, tourisme et camions, sur la coque creuse de la stock-car (05t-stockcar.js)
   Avant : des blocs pleins, vitres peintes, phares et roues posés dessus. Maintenant : portières, capot et malle marqués par leurs joints,
   habitacle visible à travers les vitres, passages de roues creux, essuie-glaces, feux dans la forme de la carrosserie.
   Un modèle : quelques courbes (réglages : voir shell, 05t-stockcar.js) et trois dessins, front (nez), rear (poupe), trim (dessus et flancs).
   Les phares, grilles et ouïes sont des morceaux de peau posés sur la tôle : ils en suivent la courbe.
   ===================================================================== */
const Fermees = (() => {
  /* ---------- peau : un quadrilatère posé sur la tôle, à off mètres au-dessus ----------
     on : « deck » [x, z], « side » [z, y], « nose » et « tail » [x, y] ; des deux côtés de la voiture sauf si one */
  const skin = (K, on, q, col, o) => {
    o = o || {}; const off = o.off || (on === 'side' || on === 'deck' ? 0.0085 : 0.006), sp = K.sp, wide = on === 'nose' || on === 'tail' ? Math.max(Math.abs(q[1][0] - q[0][0]), Math.abs(q[2][0] - q[3][0])) : 0, n = o.n || Math.max([1, 1, 2, 3, 5][K.L], K.L ? Math.ceil(wide / [1, 0.42, 0.21, 0.14, 0.1][K.L]) : 0);          // une pièce large suit l'arrondi du nez ou de la poupe : avant, elle coupait tout droit et la tôle la mangeait
    for (const s of o.one ? [1] : [1, -1]) {
      const P = []; const m = o.n || [1, 1, 2, 3, 5][K.L]; for (let i = 0; i <= n; i++) { const r = []; for (let j = 0; j <= m; j++) { const u = i / n, v = j / m, a = sp(sp(q[0][0], q[1][0], u), sp(q[3][0], q[2][0], u), v), b = sp(sp(q[0][1], q[1][1], u), sp(q[3][1], q[2][1], u), v);
        r.push(on === 'deck' ? [s * a, K.deckY(a, b) + off, b] : on === 'side' ? [s * (K.side(a, b) + off), b, a] : on === 'nose' ? [s * a, b + off * 0.5, K.face(a, b) + off] : [s * a, b, K.z0 - 0.035 * (1 - Math.min(1, a / K.side(K.z0, b)) ** 2) - off]); } P.push(r); }
      K.grid(P, col, on === 'deck' ? () => [0, 1, 0] : on === 'side' ? () => [s, 0, 0] : on === 'nose' ? () => [0, 0.5, 1] : () => [0, 0, -1], 0);
    }
  };
  const rect = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
  /* lentille : une calotte posée dans la tôle, cerclée ; se lit de tous les côtés */
  const lens = (K, x, y, r, col, z, dir) => { const seg = K.L >= 3 ? 16 : 8; for (const s of [1, -1]) { const zz = z == null ? K.face(x, y) : z; K.B.addGeo(new THREE.SphereGeometry(r, seg, K.L >= 3 ? 5 : 3, 0, TAU, 0, Math.PI / 2).rotateX((dir || 1) * Math.PI / 2).scale(1, 1, 0.55), new THREE.Matrix4().makeTranslation(s * x, y, zz + (dir || 1) * r * 0.1), () => col, 0); } };
  /* prise d'air ou calandre : fond noir, lames */
  const mouth = (K, q, n, o) => { const { BLACK, GUN } = K.C; skin(K, 'nose', q, BLACK, Object.assign({ one: 1 }, o)); if (K.L === 2) n = Math.ceil(n / 2); if (K.L >= 2) for (let i = 1; i < n; i++) { const v = i / n, a = K.sp(q[0][0], q[3][0], v), b = K.sp(q[1][0], q[2][0], v), y = K.sp(q[0][1], q[3][1], v); for (const s of o && !o.one ? [1, -1] : [1]) for (const [x0, x1] of o && !o.one ? [[a, b]] : [[a, 0], [0, b]]) for (let c = K.L >= 3 ? 3 : 1, j = 0; j < c; j++) { const xa = K.sp(x0, x1, j / c), xb = K.sp(x0, x1, (j + 1) / c); K.bar([s * xa, y, K.face(xa, y) + 0.02], [s * xb, y, K.face(xb, y) + 0.02], 0.009, (o && o.col) || GUN); } } };
  /* phare en amande : logement noir, deux projecteurs, signature de jour */
  const almond = (K, q, day, r) => {
    const { BLACK, LITE, CHROME } = K.C; skin(K, 'nose', q, BLACK, { off: 0.008 });
    if (K.L < 2) { const c = q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]); skin(K, 'nose', q.map((p) => [K.sp(c[0], p[0], 0.62), K.sp(c[1], p[1], 0.62)]), LITE, { off: 0.016 }); return; }
    for (const t of [0.3, 0.68]) { const x = K.sp((q[0][0] + q[3][0]) / 2, (q[1][0] + q[2][0]) / 2, t), y = K.sp((q[0][1] + q[3][1]) / 2, (q[1][1] + q[2][1]) / 2, t); lens(K, x, y, r * 1.25, CHROME, K.face(x, y) - r * 0.2); lens(K, x, y, r * 0.85, LITE, K.face(x, y) + r * 0.3); }
    const p = day.map(([x, y]) => [x, y, K.face(x, y) + 0.02]); for (const s of [1, -1]) for (let i = 0; i + 1 < p.length; i++) K.bar([s * p[i][0], p[i][1], p[i][2]], [s * p[i + 1][0], p[i + 1][1], p[i + 1][2]], 0.013, LITE);
  };
  /* phare rond couché dans l'aile : cuvelage à la couleur de la caisse, cercle, quatre projecteurs sous une glace */
  const roundLamp = (K, x, y, z, r, tilt) => {
    const { CHROME, LITE, BLACK } = K.C, seg = K.L >= 3 ? 28 : K.L > 1 ? 14 : 8, R = new THREE.Matrix4();
    for (const s of [1, -1]) {
      const G = new THREE.Matrix4().makeRotationX(-tilt).setPosition(s * x, y, z), put = (g, a, b, c, col) => K.B.addGeo(g, R.makeTranslation(a, b, c).premultiply(G), () => col, 0), disc = (r0, r1, h) => new THREE.CylinderGeometry(r0, r1, h, seg).rotateX(Math.PI / 2);
      put(disc(r + 0.014, r + 0.03, 0.2), 0, 0, -0.03, K.body); put(disc(r, r, 0.02), 0, 0, 0.07, K.L ? BLACK : LITE); if (K.L < 1) continue;
      if (K.L >= 2) put(new THREE.TorusGeometry(r, 0.008, 6, seg), 0, 0, 0.08, CHROME);
      for (const [a, b] of [[0.42, 0.42], [-0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]]) { put(disc(r * 0.33, r * 0.33, 0.02), a * r, b * r, 0.076, CHROME); put(disc(r * 0.24, r * 0.24, 0.02), a * r, b * r, 0.082, LITE); }
    }
  };
  /* lame avant : une plaque qui suit le nez, ses tirants, les ailettes de plongée */
  const splitter = (K, w, y, len, o) => {
    o = o || {}; const { DARK, CHROME } = K.C, n = K.S.bow ? [2, 4, 6, 8, 12][K.L] : 1;
    K.B.addGeo(new THREE.BoxGeometry(w, 0.026, len + 0.2, n, 1, 1), new THREE.Matrix4().makeTranslation(0, y, K.z1 + (len - 0.2) / 2), () => DARK, 0, 2);
    if (K.L >= 1) for (const s of [1, -1]) K.box(0.02, 0.09, len + 0.12, s * (w / 2 - 0.01), y + 0.045, K.z1 + (len - 0.24) / 2, DARK, 2);
    if (K.L >= 2 && o.rod) for (const s of [1, -1]) K.bar([s * o.rod, y + 0.17, K.z1 + 0.03], [s * o.rod, y + 0.01, K.z1 + len - 0.03], 0.012, CHROME, 2);
    if (K.L >= 2 && o.canard) for (const [cy, l] of o.canard) for (const s of [1, -1]) { const zc = K.z1 - 0.16, g = new THREE.BoxGeometry(0.13, 0.014, l).rotateX(-0.22).rotateZ(s * -0.12); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(s * (K.side(zc, cy) + 0.045), cy, zc), () => DARK, 0, 2); }
  };
  /* extracteur : fond noir qui remonte, ailettes verticales */
  /* il tient entre les pneus arrière, que l'on voit de derrière ; ses ailettes pendent sous la rampe et la suivent (avant : un peigne plus large que les roues, qui traînait sous la caisse) */
  const diffuser = (K, w, y1, n, l) => {
    const { BLACK, DARK } = K.C, z = K.z0; w = Math.min(w, 2 * (K.AR.x - K.AR.w / 2) - 0.05); K.tri([-w / 2, K.y0, z + l], [w / 2, K.y0, z + l], [w / 2, y1, z - 0.07], BLACK, [0, -1, -0.3], 0); K.tri([-w / 2, K.y0, z + l], [w / 2, y1, z - 0.07], [-w / 2, y1, z - 0.07], BLACK, [0, -1, -0.3], 0); K.box(w, 0.022, 0.08, 0, y1, z - 0.05, DARK);
    if (K.L < 1) return; n = Math.min(n, K.L >= 2 ? 7 : 5); const ya = (t) => K.sp(K.y0, y1, t), za = (t) => K.sp(z + l, z - 0.07, t);
    for (let i = 0; i < n; i++) { const e = i === 0 || i === n - 1, x = (i / (n - 1) - 0.5) * (w - 0.02), h = e ? 0.13 : 0.085, P = [0.12, 0.6, 1].map((t) => [ya(t) + 0.004, Math.max(K.y0 - 0.02, ya(t) - h), za(t)]); for (const s of [1, -1]) K.grid(P.map(([a, b, c]) => [[x + s * 0.007, a, c], [x + s * 0.007, b, c]]), DARK, () => [s, 0, 0], 0); K.grid([[[x - 0.007, P[2][0], P[2][2]], [x + 0.007, P[2][0], P[2][2]]], [[x - 0.007, P[2][1], P[2][2]], [x + 0.007, P[2][1], P[2][2]]]], K.C.GUN, () => [0, 0, -1], 0); }
  };
  /* aileron sur mâts en col de cygne : ils partent de la malle et tiennent l'aile par le dessus */
  const swan = (K, span, chord, y, z, x, o) => {
    o = o || {}; const { DARK } = K.C, L = K.L, col = K.acc, zb = z + (o.dz || 0.24), yb = K.deckY(x, Math.max(K.z0 + 0.03, zb)) - 0.03;
    if (L < 1) { K.box(span, 0.05, chord, 0, y, z, col, 1); K.pair(0.05, y - yb, 0.1, x, (y + yb) / 2, z + 0.1, DARK, 1); }
    else { CarFinish.wing(K.B, span, chord, 0.045, 0, y, z, o.ang == null ? 0.12 : o.ang, col, 1); for (const s of [1, -1]) for (const [a, b] of [[[yb, zb], [y - 0.03, zb + 0.05]], [[y - 0.03, zb + 0.05], [y + 0.085, zb - 0.03]], [[y + 0.085, zb - 0.03], [y + 0.07, z - 0.02]], [[y + 0.07, z - 0.02], [y + 0.01, z - 0.05]]]) K.bar([s * x, a[0], a[1]], [s * x, b[0], b[1]], 0.036, DARK, 1); }
    const h = o.ep || 0.2; K.pair(0.018, h, chord + 0.1, span / 2 + 0.008, y - h * 0.2, z, DARK, 1); if (L >= 3) K.pair(0.005, h * 0.5, chord * 0.6, span / 2 + 0.018, y - h * 0.16, z, col, 1);
  };
  /* joints : capot (à deux bords, fermé devant), malle, attaches */
  const seams = (K, hood, boot) => {
    const { BLACK, CHROME } = K.C, w = K.L >= 3 ? 0.009 : 0.013, line = (P) => { for (const s of [1, -1]) for (let i = 0; i + 1 < P.length; i++) { const n = 3; for (let k = 0; k < n; k++) { const f = (t) => { const x = K.sp(P[i][0], P[i + 1][0], t), z = K.sp(P[i][1], P[i + 1][1], t); return [s * x, K.deckY(x, z) + 0.003, z]; }; K.bar(f(k / n), f((k + 1) / n), w, BLACK); } } };
    if (hood) { line(hood); const [x, z] = hood[hood.length - 2]; for (const [a, b] of [[x - 0.12, z - 0.06]]) for (const s of [1, -1]) K.cyl(0.022, 0.014, s * a, K.deckY(a, b) + 0.007, b, CHROME, 'y', 10); }
    if (boot) line(boot);
  };
  const vents = (K, x0, x1, z, n, step, on) => { for (let i = 0; i < n; i++) skin(K, on || 'deck', rect(x0, x1, z - i * step, z - i * step + step * 0.55), K.C.BLACK, { n: 2, off: 0.007 }); };
  const rearSkin = (K, q, col, off, one) => skin(K, 'tail', q, col, { off: off || 0.01, one });
  /* sortie d'échappement ronde, vue de derrière */
  const pipes = (K, list, r) => { if (K.L >= 1) for (const [x, y] of list) for (const s of x ? [1, -1] : [1]) { K.cyl(r, 0.16, s * x, y, K.z0 - 0.05, K.C.STEEL, 'z', K.L >= 3 ? 18 : 8); K.cyl(r * 0.8, 0.012, s * x, y, K.z0 - 0.128, K.C.BLACK, 'z', K.L >= 3 ? 18 : 8); } };
  const sidePipe = (K, z, y) => { if (K.L >= 1) for (const s of [1, -1]) { K.cyl(0.042, 0.14, s * (K.wid(z) + 0.0), y, z, K.C.STEEL, 'x'); if (K.L >= 3) K.cyl(0.034, 0.01, s * (K.wid(z) + 0.068), y, z, K.C.BLACK, 'x'); } };
  /* feuillure du parechoc arrière */
  const lip = (K, w, h) => { const z = K.z0 + 0.05; K.B.addGeo(new THREE.BoxGeometry(w, h, 0.03, K.L >= 2 ? 6 : 1, 1, 1).rotateX(-0.5), new THREE.Matrix4().makeTranslation(0, K.deckY(0.3, z) + h * 0.35, z - 0.03), () => K.body, 0, 1); };

  /* ---------- GT ---------- */
  const GTA = [[1.35, 0.79, 0.34, 0.36], [-1.35, 0.775, 0.35, 0.4]];
  const gt = (o) => Object.assign({ ax: GTA, gap: 0.06, y0: 0.13, up: 0.25, wm: 1.0, fl: [0.055, 0.46], hx: [0.42, 0.24], win: 1, sill: [0.09, 0.07], zd: 0.86, mid: 0.48, wbow: 0.09, crown: 0.03, bow: [0.16, 0.07], xi: 0.5, spk: 10, zm: 0.2, xm: 0.9, ym: 0.1, tum: 0.05, reach: 0.62 }, o);
  const GT = [
    /* Morvane Tempête : moteur à l'avant. Très long capot entre deux ailes hautes, cabine reculée, poupe courte et tombante */
    gt({ z: [-2.16, 2.12], top: [[-2.16, 0.78], [-1.7, 0.88], [-1.35, 0.905], [-0.6, 0.83], [0.4, 0.82], [1.0, 0.85], [1.35, 0.86], [1.8, 0.74], [2.12, 0.52]], cen: [[-2.16, 0.78], [-1.5, 0.84], [0.4, 0.83], [1.2, 0.79], [1.75, 0.68], [2.12, 0.5]],
      wid: [[-2.16, 0.88], [-1.35, 0.945], [-0.4, 0.9], [0.6, 0.89], [1.35, 0.93], [2.12, 0.8]], cab: [-1.95, -1.0, -0.42, 0.42], yr: 1.2, yrR: 1.17, xr: 0.52, xrR: 0.48, xb: 0.72, xbR: 0.62, q: [0.5, 0.42], arch: 0.045, bg: [0.3, 1], head: [0.3, 0.93, -0.66],
      front(K) {
        const { BLACK, CHROME } = K.C; splitter(K, 1.86, 0.1, 0.17, { rod: 0.5, canard: [[0.36, 0.3], [0.48, 0.24]] });
        mouth(K, [[-0.46, 0.2], [0.46, 0.2], [0.36, 0.43], [-0.36, 0.43]], 7, { one: 1 }); mouth(K, [[0.56, 0.21], [0.78, 0.23], [0.76, 0.36], [0.54, 0.33]], 4, {});
        almond(K, [[0.48, 0.5], [0.76, 0.52], [0.74, 0.68], [0.52, 0.6]], [[0.49, 0.505], [0.62, 0.515], [0.75, 0.53], [0.745, 0.66]], 0.05);
      },
      rear(K) {
        const { BLACK, TAIL } = K.C; rearSkin(K, [[-0.8, 0.52], [0.8, 0.52], [0.78, 0.68], [-0.78, 0.68]], BLACK, 0.006, 1); rearSkin(K, [[0.34, 0.6], [0.78, 0.61], [0.77, 0.655], [0.34, 0.64]], TAIL, 0.014); if (K.L >= 2) rearSkin(K, [[0.34, 0.55], [0.7, 0.55], [0.7, 0.565], [0.34, 0.565]], TAIL, 0.014);
        diffuser(K, 1.5, 0.38, 7, 0.5); pipes(K, [[0.62, 0.45]], 0.05); sidePipe(K, -0.72, 0.2); lip(K, 1.5, 0.05); swan(K, 1.84, 0.36, 1.2, -2.06, 0.42);
      },
      trim(K) {
        seams(K, [[0.62, 0.56], [0.6, 1.1], [0.52, 1.72], [0, 1.78]], null); vents(K, 0.14, 0.44, 1.36, 4, 0.085); vents(K, 0.66, 0.86, 1.52, 4, 0.075);
        skin(K, 'side', [[0.72, 0.36], [0.9, 0.36], [0.86, 0.66], [0.76, 0.64]], K.C.BLACK);          // sortie d'air derrière la roue avant
      } }),
    /* Valdoro Vespro : moteur au milieu. Nez court et plongeant, pare-brise avancé, plage arrière à lames, prises d'air dans les flancs */
    gt({ z: [-2.2, 2.14], top: [[-2.2, 0.8], [-1.75, 0.9], [-1.35, 0.915], [-0.6, 0.8], [0.4, 0.75], [1.0, 0.82], [1.35, 0.835], [1.8, 0.68], [2.14, 0.42]], cen: [[-2.2, 0.8], [-1.5, 0.84], [-0.5, 0.8], [0.6, 0.76], [1.1, 0.68], [1.6, 0.54], [2.14, 0.38]],
      wid: [[-2.2, 0.9], [-1.35, 0.955], [-0.3, 0.88], [0.5, 0.88], [1.35, 0.93], [2.14, 0.78]], cab: [-1.72, -0.58, 0.02, 0.98], yr: 1.13, yrR: 1.11, xr: 0.5, xrR: 0.44, xb: 0.7, xbR: 0.52, q: [1, 1], arch: 0.03, bg: [0.78, 1], head: [0.28, 0.87, -0.22], zd: 0.8, hx: [0.36, 0.26], zm: 0.42, bow: [0.2, 0.05],
      front(K) {
        splitter(K, 1.84, 0.1, 0.16, { rod: 0.42, canard: [[0.34, 0.26]] }); mouth(K, [[0.34, 0.18], [0.76, 0.2], [0.72, 0.33], [0.4, 0.29]], 5, {}); if (K.L >= 1) skin(K, 'nose', [[-0.2, 0.18], [0.2, 0.18], [0.14, 0.26], [-0.14, 0.26]], K.C.BLACK, { one: 1 });
        almond(K, [[0.54, 0.46], [0.74, 0.44], [0.8, 0.7], [0.68, 0.7]], [[0.56, 0.47], [0.66, 0.46], [0.75, 0.45], [0.79, 0.58], [0.795, 0.69]], 0.042);
      },
      rear(K) {
        const { BLACK, TAIL, CHROME } = K.C; rearSkin(K, [[-0.82, 0.5], [0.82, 0.5], [0.8, 0.72], [-0.8, 0.72]], BLACK, 0.006, 1); const z = K.z0 - 0.02;
        for (const x of [0.47, 0.67]) { lens(K, x, 0.62, 0.08, CHROME, z + 0.02, -1); lens(K, x, 0.62, 0.066, TAIL, z - 0.005, -1); }
        diffuser(K, 1.56, 0.4, 8, 0.55); pipes(K, [[0.1, 0.56]], 0.052); lip(K, 1.5, 0.05); swan(K, 1.84, 0.36, 1.18, -2.06, 0.42);
      },
      trim(K) {
        const { BLACK, DARK } = K.C; seams(K, [[0.5, 1.06], [0.46, 1.4], [0.34, 1.7], [0, 1.74]], null); vents(K, 0.12, 0.34, 1.6, 2, 0.12);
        for (let i = 0; i < 5; i++) { const t = 0.06 + i * 0.145, [x, y, z] = K.back(t); K.box(2 * x - 0.24, 0.016, 0.11, 0, y + 0.05, z, DARK, 0, 0.12); if (i < 4) K.box(2 * x - 0.3, 0.004, 0.13, 0, y + 0.022, z + 0.08, BLACK, 0, 0.35); }          // lames au-dessus du moteur
        skin(K, 'side', [[-0.88, 0.42], [-0.64, 0.4], [-0.5, 0.7], [-0.86, 0.74]], BLACK); for (const s of [1, -1]) { K.bar([s * (K.side(-0.64, 0.4) + 0.012), 0.4, -0.64], [s * (K.side(-0.5, 0.7) + 0.012), 0.7, -0.5], 0.022, K.body); K.bar([s * (K.side(-0.5, 0.71) + 0.012), 0.71, -0.5], [s * (K.side(-0.86, 0.75) + 0.012), 0.75, -0.86], 0.02, K.body); }
        vents(K, 0.7, 0.88, 1.5, 4, 0.07);
      } }),
    /* Rheinau Habicht : moteur derrière. Phares ronds et droits au bout des ailes, toit rond qui file jusqu'à la poupe, hanches larges */
    gt({ z: [-2.16, 2.06], top: [[-2.16, 0.74], [-1.75, 0.9], [-1.35, 0.93], [-0.5, 0.86], [0.4, 0.82], [1.0, 0.86], [1.4, 0.87], [1.75, 0.78], [2.06, 0.54]], cen: [[-2.16, 0.74], [-1.6, 0.86], [-0.5, 0.86], [0.7, 0.8], [1.2, 0.72], [1.7, 0.58], [2.06, 0.47]],
      wid: [[-2.16, 0.84], [-1.35, 0.955], [-0.2, 0.88], [0.6, 0.87], [1.35, 0.92], [2.06, 0.76]], cab: [-2.02, -0.72, 0.1, 0.74], yr: 1.23, yrR: 1.2, xr: 0.53, xrR: 0.5, xb: 0.7, xbR: 0.55, q: [0.42, 0.2], arch: 0.115, bg: [0.52, 1], head: [0.3, 0.95, -0.32], hx: [0.36, 0.2], crown: 0.045, bow: [0.2, 0.12],
      front(K) {
        const { LITE } = K.C, x = 0.66, y = 0.68, z = K.face(x, y); splitter(K, 1.78, 0.1, 0.16, { rod: 0.4, canard: [[0.34, 0.24]] });
        roundLamp(K, x, y, z - 0.055, 0.12, 0.5);
        mouth(K, [[-0.4, 0.2], [0.4, 0.2], [0.36, 0.33], [-0.36, 0.33]], 5, { one: 1 }); mouth(K, [[0.48, 0.21], [0.72, 0.22], [0.71, 0.34], [0.46, 0.33]], 4, {}); skin(K, 'nose', rect(0.5, 0.68, 0.385, 0.4), LITE, { off: 0.012 });
      },
      rear(K) {
        const { BLACK, TAIL, DARK } = K.C; rearSkin(K, [[-0.78, 0.6], [0.78, 0.6], [0.76, 0.69], [-0.76, 0.69]], BLACK, 0.006, 1); rearSkin(K, [[-0.77, 0.63], [0.77, 0.63], [0.76, 0.665], [-0.76, 0.665]], TAIL, 0.014, 1);
        if (K.L >= 1) for (let i = 0; i < 3; i++) rearSkin(K, rect(0.56, 0.74, 0.44 + i * 0.045, 0.462 + i * 0.045), DARK, 0.01); diffuser(K, 1.4, 0.36, 6, 0.42); pipes(K, [[0.09, 0.42]], 0.055); swan(K, 1.84, 0.38, 1.28, -2.0, 0.45, { dz: 0.2 });
      },
      trim(K) {
        const { BLACK, DARK } = K.C; seams(K, [[0.44, 0.86], [0.42, 1.2], [0.36, 1.62], [0, 1.68]], null); skin(K, 'deck', [[0, 1.2], [0.3, 1.2], [0.24, 1.42], [0, 1.42]], BLACK);
        for (let i = 0; i < 6; i++) { const t = 0.1 + i * 0.06, [x, y, z] = K.back(t); K.box(0.8, 0.012, 0.03, 0, y + 0.035 + 0.03 * t, z, DARK, 0, 0.3); }          // grille du moteur
        skin(K, 'side', [[-0.86, 0.5], [-0.74, 0.5], [-0.72, 0.76], [-0.84, 0.76]], BLACK); vents(K, 0.68, 0.86, 1.46, 4, 0.07);
      } }),
    /* Redstone Bison : la grosse américaine. Calandre haute et noire, capot bosselé, épaules carrées, lunette en pente */
    gt({ z: [-2.2, 2.2], top: [[-2.2, 0.92], [-1.6, 0.965], [-0.5, 0.92], [0.7, 0.9], [1.4, 0.89], [1.95, 0.83], [2.2, 0.72]], cen: [[-2.2, 0.92], [-1.5, 0.95], [-0.4, 0.92], [0.6, 0.92], [1.4, 0.9], [1.95, 0.83], [2.2, 0.71]],
      wid: [[-2.2, 0.9], [-1.35, 0.955], [0, 0.91], [1.35, 0.945], [2.2, 0.87]], cab: [-1.78, -0.92, -0.1, 0.66], yr: 1.3, yrR: 1.27, xr: 0.6, xrR: 0.56, xb: 0.77, xbR: 0.7, q: [0.45, 0.3], bg: [0, 1], arch: 0.02, head: [0.33, 1.0, -0.46], fl: [0.045, 0.5], hx: [0.5, 0.2], tum: 0.04, bow: [0.08, 0.04], xm: 0.95, mid: 0.52,
      front(K) {
        const { LITE, CHROME } = K.C; splitter(K, 1.92, 0.1, 0.17, { rod: 0.55, canard: [[0.4, 0.3]] });
        mouth(K, [[-0.56, 0.44], [0.56, 0.44], [0.52, 0.66], [-0.52, 0.66]], 8, { one: 1 }); mouth(K, [[-0.7, 0.19], [0.7, 0.19], [0.62, 0.36], [-0.62, 0.36]], 5, { one: 1 });
        almond(K, [[0.6, 0.57], [0.84, 0.58], [0.84, 0.7], [0.58, 0.66]], [[0.6, 0.58], [0.72, 0.585], [0.835, 0.592]], 0.04); if (K.L >= 3) for (const x of [-0.32, 0, 0.32]) K.cyl(0.018, 0.02, x, 0.69, K.face(x, 0.69) + 0.01, [1, 0.6, 0.1], 'z', 8);
      },
      rear(K) {
        const { BLACK, TAIL } = K.C; rearSkin(K, [[-0.86, 0.6], [0.86, 0.6], [0.85, 0.82], [-0.85, 0.82]], BLACK, 0.006, 1); for (const x of [0.46, 0.6, 0.74]) rearSkin(K, [[x - 0.045, 0.63], [x + 0.045, 0.63], [x + 0.055, 0.8], [x - 0.035, 0.8]], TAIL, 0.014);
        diffuser(K, 1.6, 0.4, 7, 0.5); pipes(K, [[0.56, 0.48]], 0.055); sidePipe(K, -0.72, 0.2); lip(K, 1.6, 0.09); swan(K, 1.86, 0.4, 1.36, -2.08, 0.55);
      },
      trim(K) {
        const { BLACK } = K.C; seams(K, [[0.68, 0.76], [0.68, 1.3], [0.62, 1.94], [0, 1.98]], [[0.6, -1.84], [0.62, -2.1], [0, -2.12]]);
        const g = CarFinish.rbox(0.6, 0.1, 1.05, 0.04); K.B.addGeo(g, new THREE.Matrix4().makeRotationX(0.04).setPosition(0, K.deckY(0, 1.3) + 0.01, 1.3), (x, y, z) => K.paint(x, y, z, 0, 1, 0), 1); K.box(0.44, 0.05, 0.02, 0, K.deckY(0, 1.83) + 0.05, 1.825, BLACK);          // bosse du capot, prise d'air
        vents(K, 0.42, 0.6, 1.5, 4, 0.08); skin(K, 'side', [[0.76, 0.5], [0.88, 0.5], [0.86, 0.76], [0.78, 0.74]], BLACK);
      } })
  ];

  /* ---------- tourisme : ailes carrées rapportées, lame, jupes, prise d'air de toit ---------- */
  const tour = (o) => Object.assign({ ax: [[1.35, 0.8, 0.33, 0.3], [-1.35, 0.8, 0.33, 0.3]], gap: 0.055, y0: 0.14, up: 0.25, wm: 0.985, fl: [0.075, 0.44, 0.75], win: 1, sill: [0.09, 0.09], zd: 0.84, mid: 0.52, wbow: 0.06, bow: [0.09, 0.04], spk: 5, xm: 0.94, tum: 0.05, reach: 0.66, crown: 0.035 }, o);
  const tourRear = (K) => { diffuser(K, 1.36, 0.42, 6, 0.4); pipes(K, [[0.44, 0.36]], 0.045); };
  const roofScoop = (K) => { const z = K.rf - 0.12, y = K.roofY(0, z); K.box(0.34, 0.05, 0.26, 0, y + 0.02, z - 0.04, K.C.DARK); K.box(0.3, 0.035, 0.01, 0, y + 0.022, z + 0.092, K.C.BLACK); K.bar([-0.32, K.roofY(0.32, K.rb + 0.2), K.rb + 0.2], [-0.32, K.roofY(0.32, K.rb + 0.2) + 0.28, K.rb + 0.12], 0.008, K.C.BLACK); };
  /* deuxième portière, sous la custode */
  const rearDoor = (K) => { const w = K.L >= 3 ? 0.009 : 0.013, z = K.mb - 0.1, a = K.y0 + 0.34, P = [[z, K.y0 + 0.09], [K.AR.z + K.AR.ra + 0.07, K.y0 + 0.09], [K.AR.z + K.AR.ra + 0.06, a]]; for (const s of [1, -1]) { K.box(0.016, 0.026, 0.13, s * (K.side(-0.7, K.top(-0.7) - 0.155) + 0.004), K.top(-0.7) - 0.155, -0.7, K.C.DARK); for (let i = 0; i < 2; i++) K.bar([s * (K.side(...P[i]) + 0.002), P[i][1], P[i][0]], [s * (K.side(...P[i + 1]) + 0.002), P[i + 1][1], P[i + 1][0]], w, K.C.BLACK); } };
  const TOUR = [
    /* Morvane Bourrasque : la berline. Trois volumes, calandre basse, grand aileron en col de cygne */
    tour({ z: [-2.24, 2.22], top: [[-2.24, 0.96], [-1.6, 1.0], [0.6, 0.95], [1.45, 0.89], [2.0, 0.8], [2.22, 0.7]], wid: [[-2.24, 0.86], [-1.35, 0.905], [0, 0.89], [1.35, 0.905], [2.22, 0.82]], cab: [-1.66, -1.12, -0.02, 0.84], yr: 1.42, yrR: 1.39, xr: 0.63, xrR: 0.6, xb: 0.79, xbR: 0.75, q: [0, 0], head: [0.34, 1.1, -0.36], hs: 0.98,
      front(K) {
        splitter(K, 1.8, 0.11, 0.14, { rod: 0.5 }); mouth(K, [[-0.36, 0.54], [0.36, 0.54], [0.4, 0.66], [-0.4, 0.66]], 5, { one: 1, col: K.C.CHROME }); mouth(K, [[-0.62, 0.2], [0.62, 0.2], [0.54, 0.42], [-0.54, 0.42]], 6, { one: 1, off: 0.015 });
        almond(K, [[0.45, 0.55], [0.76, 0.56], [0.77, 0.67], [0.46, 0.665]], [[0.46, 0.56], [0.6, 0.562], [0.755, 0.57], [0.76, 0.65]], 0.046); skin(K, 'nose', [[0.66, 0.24], [0.78, 0.25], [0.78, 0.42], [0.7, 0.4]], K.C.BLACK);
      },
      rear(K) {
        const { BLACK, TAIL, DARK } = K.C; rearSkin(K, [[0.36, 0.72], [0.8, 0.72], [0.8, 0.86], [0.4, 0.86]], BLACK, 0.006); rearSkin(K, [[0.42, 0.8], [0.785, 0.8], [0.785, 0.84], [0.42, 0.84]], TAIL, 0.014); rearSkin(K, [[0.62, 0.735], [0.785, 0.735], [0.785, 0.785], [0.62, 0.785]], TAIL, 0.014); rearSkin(K, rect(-0.3, 0.3, 0.6, 0.72), DARK, 0.008, 1);
        tourRear(K); lip(K, 1.4, 0.05); swan(K, 1.72, 0.34, 1.34, -2.12, 0.46, { ep: 0.24, dz: 0.2 });
      },
      trim(K) { seams(K, [[0.7, 0.94], [0.68, 1.4], [0.6, 1.98], [0, 2.02]], [[0.62, -1.74], [0.62, -2.14], [0, -2.16]]); rearDoor(K); vents(K, 0.24, 0.52, 1.5, 3, 0.09); roofScoop(K); } }),
    /* Valdoro Lesto : la compacte. Hayon presque droit, toit long, aileron posé au bout du toit */
    tour({ z: [-2.16, 2.16], top: [[-2.16, 0.98], [-1.4, 1.02], [0.6, 0.96], [1.4, 0.9], [1.9, 0.8], [2.16, 0.64]], wid: [[-2.16, 0.84], [-1.35, 0.905], [0, 0.89], [1.35, 0.905], [2.16, 0.78]], cab: [-2.06, -1.62, 0.04, 0.86], yr: 1.47, yrR: 1.42, xr: 0.63, xrR: 0.58, xb: 0.79, xbR: 0.73, q: [0.34, 0.24], head: [0.34, 1.13, -0.32], hs: 0.98, bow: [0.14, 0.06],
      front(K) {
        const { CHROME, LITE, BLACK } = K.C; splitter(K, 1.74, 0.11, 0.14, { rod: 0.46 }); mouth(K, [[-0.66, 0.2], [0.66, 0.2], [0.5, 0.46], [-0.5, 0.46]], 7, { one: 1 }); mouth(K, [[-0.26, 0.56], [0.26, 0.56], [0.24, 0.62], [-0.24, 0.62]], 2, { one: 1 });
        const q = [[0.4, 0.55], [0.7, 0.58], [0.72, 0.74], [0.5, 0.71]]; almond(K, q, [[0.42, 0.56], [0.56, 0.575], [0.69, 0.59], [0.71, 0.72], [0.52, 0.7]], 0.052);
      },
      rear(K) {
        const { BLACK, TAIL, DARK } = K.C; rearSkin(K, [[0.54, 0.66], [0.8, 0.66], [0.79, 0.93], [0.6, 0.93]], BLACK, 0.006); rearSkin(K, [[0.68, 0.69], [0.785, 0.69], [0.78, 0.91], [0.7, 0.91]], TAIL, 0.014); rearSkin(K, [[0.59, 0.77], [0.66, 0.77], [0.66, 0.83], [0.6, 0.83]], TAIL, 0.014); rearSkin(K, rect(-0.3, 0.3, 0.56, 0.68), DARK, 0.008, 1);
        tourRear(K); const z = K.rb - 0.12, y = K.YR(K.rb) + 0.045; if (K.L < 1) K.box(1.36, 0.05, 0.36, 0, y, z, K.acc, 1); else CarFinish.wing(K.B, 1.4, 0.38, 0.045, 0, y + 0.03, z, 0.1, K.acc, 1); K.pair(0.022, 0.2, 0.44, 0.7, y - 0.02, z, DARK, 1); K.pair(0.03, 0.07, 0.2, 0.36, y - 0.01, z + 0.1, DARK, 1);
      },
      trim(K) { seams(K, [[0.68, 0.94], [0.66, 1.4], [0.56, 1.9], [0, 1.94]], null); vents(K, 0.2, 0.46, 1.42, 3, 0.09); roofScoop(K); } }),
    /* Kitano Hayai : le nez bas, le toit fuyant, un bandeau de feux sur toute la poupe */
    tour({ z: [-2.24, 2.22], top: [[-2.24, 0.98], [-1.6, 0.985], [-0.4, 0.93], [0.6, 0.89], [1.4, 0.85], [1.9, 0.7], [2.22, 0.5]], cen: [[-2.24, 0.98], [-1.6, 0.985], [-0.4, 0.93], [0.6, 0.89], [1.3, 0.8], [1.9, 0.63], [2.22, 0.48]], hx: [0.42, 0.22], wid: [[-2.24, 0.84], [-1.35, 0.905], [0, 0.88], [1.35, 0.905], [2.22, 0.76]], cab: [-1.98, -0.98, -0.02, 0.88], yr: 1.36, yrR: 1.33, xr: 0.58, xrR: 0.54, xb: 0.76, xbR: 0.68, q: [0.36, 0.26], arch: 0.045, head: [0.33, 1.06, -0.4], hs: 0.97, bow: [0.16, 0.06], mid: 0.5, zm: 0.24,
      front(K) {
        splitter(K, 1.76, 0.11, 0.14, { rod: 0.44, canard: [[0.36, 0.22]] }); mouth(K, [[-0.5, 0.2], [0.5, 0.2], [0.42, 0.36], [-0.42, 0.36]], 5, { one: 1 }); mouth(K, [[0.58, 0.21], [0.74, 0.22], [0.74, 0.37], [0.54, 0.35]], 4, {});
        almond(K, [[0.44, 0.52], [0.72, 0.54], [0.74, 0.65], [0.46, 0.58]], [[0.45, 0.525], [0.6, 0.535], [0.72, 0.55], [0.73, 0.63]], 0.036);
      },
      rear(K) {
        const { BLACK, TAIL, DARK } = K.C; rearSkin(K, [[-0.8, 0.79], [0.8, 0.79], [0.79, 0.91], [-0.79, 0.91]], BLACK, 0.006, 1); rearSkin(K, [[-0.785, 0.835], [0.785, 0.835], [0.78, 0.88], [-0.78, 0.88]], TAIL, 0.014, 1); rearSkin(K, rect(-0.3, 0.3, 0.58, 0.7), DARK, 0.008, 1);
        tourRear(K); lip(K, 1.4, 0.06); swan(K, 1.72, 0.32, 1.3, -2.12, 0.42, { ep: 0.26, dz: 0.2 });
      },
      trim(K) { seams(K, [[0.62, 0.98], [0.58, 1.4], [0.5, 1.84], [0, 1.88]], [[0.56, -2.03], [0.56, -2.16], [0, -2.17]]); vents(K, 0.12, 0.38, 1.5, 3, 0.09); roofScoop(K); } }),
    /* Rheinau Kantor : le break. Un long toit plat jusqu'à une poupe droite, des galeries de toit, des feux hauts */
    tour({ z: [-2.26, 2.24], top: [[-2.26, 1.0], [-1.5, 1.02], [0.6, 0.96], [1.45, 0.9], [2.0, 0.81], [2.24, 0.7]], wid: [[-2.26, 0.86], [-1.35, 0.905], [0, 0.89], [1.35, 0.905], [2.24, 0.82]], cab: [-2.2, -1.98, -0.02, 0.84], yr: 1.44, yrR: 1.42, xr: 0.63, xrR: 0.61, xb: 0.79, xbR: 0.76, q: [0.14, 0.12], head: [0.34, 1.11, -0.36], hs: 0.98, bow: [0.08, 0.03],
      front(K) {
        const { BLACK, LITE } = K.C; splitter(K, 1.8, 0.11, 0.14, { rod: 0.5 }); for (const x of [0.17]) mouth(K, [[x - 0.12, 0.53], [x + 0.12, 0.53], [x + 0.13, 0.67], [x - 0.13, 0.67]], 4, { col: K.C.CHROME }); mouth(K, [[-0.64, 0.19], [0.64, 0.19], [0.6, 0.4], [-0.6, 0.4]], 5, { one: 1, off: 0.015 });
        skin(K, 'nose', [[0.42, 0.55], [0.77, 0.55], [0.77, 0.68], [0.42, 0.67]], BLACK, { off: 0.008 }); for (const x of [0.5, 0.67]) lens(K, x, 0.612, 0.05, LITE, K.face(x, 0.612) + 0.012);
      },
      rear(K) {
        const { BLACK, TAIL, DARK } = K.C; rearSkin(K, [[0.62, 0.66], [0.82, 0.66], [0.81, 0.97], [0.7, 0.97]], BLACK, 0.006); rearSkin(K, [[0.72, 0.68], [0.8, 0.68], [0.8, 0.95], [0.74, 0.95]], TAIL, 0.014); rearSkin(K, [[0.64, 0.68], [0.7, 0.68], [0.71, 0.76], [0.65, 0.76]], TAIL, 0.014); rearSkin(K, rect(-0.3, 0.3, 0.62, 0.74), DARK, 0.008, 1);
        tourRear(K); const z = K.rb - 0.06, y = K.YR(K.rb) + 0.05; if (K.L < 1) K.box(1.4, 0.05, 0.34, 0, y, z, K.acc, 1); else CarFinish.wing(K.B, 1.42, 0.34, 0.045, 0, y, z, 0.14, K.acc, 1); K.pair(0.022, 0.2, 0.4, 0.72, y - 0.03, z, DARK, 1);
      },
      trim(K) {
        seams(K, [[0.7, 0.94], [0.68, 1.4], [0.6, 2.0], [0, 2.04]], null); rearDoor(K); vents(K, 0.24, 0.5, 1.5, 3, 0.09); roofScoop(K);
        if (K.L >= 1) for (const s of [1, -1]) { const x = K.XR(-1) - 0.06, y = (z) => K.roofY(x, z) + 0.055; K.bar([s * x, y(-0.35), -0.35], [s * x, y(-1.8), -1.8], 0.022, K.C.STEEL); for (const z of [-0.35, -1.08, -1.8]) K.bar([s * x, y(z) - 0.06, z], [s * x, y(z), z], 0.022, K.C.DARK); }          // galerie
      } }),
    /* Redstone Colt : le gros coupé. Capot long et plat, deux grosses bosses, feux en barres, becquet de malle */
    tour({ z: [-2.26, 2.26], top: [[-2.26, 0.98], [-1.5, 1.0], [0.4, 0.96], [1.4, 0.93], [2.0, 0.87], [2.26, 0.78]], wid: [[-2.26, 0.87], [-1.35, 0.91], [0, 0.89], [1.35, 0.91], [2.26, 0.85]], cab: [-1.9, -0.92, -0.14, 0.66], yr: 1.38, yrR: 1.34, xr: 0.61, xrR: 0.56, xb: 0.79, xbR: 0.72, q: [0.5, 0.42], head: [0.34, 1.07, -0.5], hs: 0.98, bow: [0.05, 0.03], fl: [0.08, 0.45, 0.7],
      front(K) {
        const { BLACK, LITE, CHROME } = K.C; splitter(K, 1.84, 0.11, 0.16, { rod: 0.56 }); mouth(K, [[-0.78, 0.53], [0.78, 0.53], [0.76, 0.72], [-0.76, 0.72]], 5, { one: 1 }); for (const x of [0.48, 0.65]) { lens(K, x, 0.625, 0.07, CHROME, K.face(x, 0.625) + 0.012); lens(K, x, 0.625, 0.056, LITE, K.face(x, 0.625) + 0.03); } mouth(K, [[-0.5, 0.2], [0.5, 0.2], [0.56, 0.38], [-0.56, 0.38]], 4, { one: 1, off: 0.015 }); skin(K, 'nose', [[0.64, 0.22], [0.8, 0.22], [0.8, 0.38], [0.68, 0.38]], BLACK);
      },
      rear(K) {
        const { BLACK, TAIL, DARK } = K.C; rearSkin(K, [[-0.82, 0.68], [0.82, 0.68], [0.81, 0.88], [-0.81, 0.88]], BLACK, 0.006, 1); for (const x of [0.46, 0.59, 0.72]) rearSkin(K, rect(x - 0.045, x + 0.045, 0.7, 0.86), TAIL, 0.014);
        diffuser(K, 1.4, 0.4, 6, 0.4); pipes(K, [[0.5, 0.38], [0.62, 0.38]], 0.04); const z = -2.08, y = K.deckY(0.4, z) + 0.2; if (K.L < 1) K.box(1.66, 0.05, 0.32, 0, y, z, K.acc, 1); else CarFinish.wing(K.B, 1.66, 0.32, 0.045, 0, y, z, 0.16, K.acc, 1); K.pair(0.024, 0.28, 0.4, 0.84, y - 0.05, z, K.acc, 1); K.pair(0.03, 0.22, 0.12, 0.4, y - 0.1, z + 0.04, DARK, 1);
      },
      trim(K) {
        const { BLACK } = K.C; seams(K, [[0.7, 0.76], [0.68, 1.3], [0.64, 2.02], [0, 2.06]], [[0.6, -1.96], [0.62, -2.18], [0, -2.2]]); vents(K, 0.14, 0.32, 1.1, 2, 0.1); roofScoop(K);
        for (const s of [1, -1]) { const g = CarFinish.rbox(0.3, 0.07, 1.0, 0.03); K.B.addGeo(g, new THREE.Matrix4().makeRotationX(0.03).setPosition(s * 0.42, K.deckY(0.42, 1.45) + 0.005, 1.45), (x, y, z) => K.paint(x, y, z, 0, 1, 0), 1); }          // les deux bosses du capot
        skin(K, 'side', [[-1.02, 0.66], [-0.86, 0.66], [-0.86, 0.8], [-1.02, 0.82]], BLACK);
      } }),
    /* Valdoro Fournil : la fourgonnette du boulanger (voiture secrète). Une caisse haute, un nez court, un pain sur le toit */
    tour({ z: [-2.22, 2.18], top: [[-2.22, 1.04], [-1.4, 1.05], [0.7, 1.0], [1.4, 0.94], [1.9, 0.84], [2.18, 0.68]], wid: [[-2.22, 0.88], [-1.35, 0.905], [0, 0.89], [1.35, 0.905], [2.18, 0.8]], cab: [-2.2, -2.12, 0.34, 1.14], yr: 1.7, yrR: 1.7, xr: 0.7, xrR: 0.72, xb: 0.82, xbR: 0.84, q: [0.1, 0.05], bg: [0.34, 0.9], head: [0.36, 1.2, -0.06], hs: 1, bow: [0.14, 0.03], zd: 1.06,
      front(K) {
        const { BLACK, LITE, CHROME } = K.C; splitter(K, 1.72, 0.12, 0.12, { rod: 0.46 }); for (const x of [0.6]) { lens(K, x, 0.68, 0.125, CHROME, K.face(x, 0.68) - 0.01); lens(K, x, 0.68, 0.1, LITE, K.face(x, 0.68) + 0.022); } mouth(K, [[-0.34, 0.56], [0.34, 0.56], [0.26, 0.72], [-0.26, 0.72]], 4, { one: 1, col: CHROME }); mouth(K, [[-0.6, 0.2], [0.6, 0.2], [0.52, 0.4], [-0.52, 0.4]], 5, { one: 1 });
      },
      rear(K) {
        const { BLACK, TAIL, DARK } = K.C; rearSkin(K, rect(0.7, 0.84, 0.66, 0.98), BLACK, 0.006); rearSkin(K, rect(0.72, 0.82, 0.68, 0.84), TAIL, 0.014); rearSkin(K, rect(0.72, 0.82, 0.86, 0.96), [1, 0.55, 0.12], 0.014); if (K.L >= 1) { K.bar([0, 0.5, K.z0 - 0.008], [0, 1.02, K.z0 - 0.008], 0.012, BLACK); K.box(0.16, 0.03, 0.03, 0.14, 0.82, K.z0 - 0.02, DARK); }
        tourRear(K); const y = K.YR(K.rb) + 0.03, z = K.rb - 0.02; if (K.L < 1) K.box(1.4, 0.05, 0.28, 0, y, z, K.acc, 1); else CarFinish.wing(K.B, 1.44, 0.28, 0.04, 0, y, z, 0.16, K.acc, 1);
      },
      trim(K) {
        const { BLACK } = K.C, CROUTE = [0.72, 0.42, 0.16], MIE = [0.93, 0.76, 0.46]; seams(K, [[0.66, 1.2], [0.62, 1.5], [0.5, 1.92], [0, 1.95]], null);
        for (const s of [1, -1]) if (K.L >= 1) { K.bar([s * (K.side(-1.9, 0.96) + 0.004), 0.96, -1.9], [s * (K.side(-0.3, 0.96) + 0.004), 0.96, -0.3], 0.016, BLACK); K.box(0.02, 0.03, 0.14, s * (K.side(-0.36, 0.86) + 0.006), 0.86, -0.36, K.C.DARK); }          // rail de la porte coulissante
        const y = K.roofY(0, -0.5) + 0.13, n = K.L >= 3 ? 18 : 8; K.B.addGeo(new THREE.SphereGeometry(0.16, n, K.L >= 3 ? 12 : 6).scale(1, 0.75, 3.1), new THREE.Matrix4().makeTranslation(0, y, -0.55), () => CROUTE, 0); if (K.L >= 1) for (let i = 0; i < 4; i++) K.bar([-0.09, y + 0.1, -0.86 + i * 0.2], [0.09, y + 0.1, -0.78 + i * 0.2], 0.035, MIE); K.box(0.1, 0.1, 0.5, 0, y - 0.1, -0.55, K.C.DARK);          // le pain, et son support
      } }),
    /* Ironwood Maraude : le taxi de nuit (voiture secrète). Une berline ronde, des chromes, un damier et une lanterne sur le toit */
    tour({ z: [-2.26, 2.22], top: [[-2.26, 0.94], [-1.6, 1.01], [0.6, 0.98], [1.4, 0.96], [1.9, 0.9], [2.22, 0.76]], cen: [[-2.26, 0.92], [-1.5, 1.03], [0.7, 1.02], [1.5, 1.0], [2.22, 0.8]], hx: [0.44, 0.2], wid: [[-2.26, 0.82], [-1.35, 0.905], [0, 0.89], [1.35, 0.905], [2.22, 0.8]], cab: [-1.72, -1.1, 0.04, 0.7], yr: 1.48, yrR: 1.44, crown: 0.07, xr: 0.63, xrR: 0.59, xb: 0.79, xbR: 0.74, q: [0.34, 0.34], fl: [0.08, 0.46], head: [0.34, 1.14, -0.34], hs: 0.98, bow: [0.1, 0.07],
      front(K) {
        const { LITE, CHROME, DARK } = K.C; for (const x of [0.62]) { lens(K, x, 0.7, 0.12, CHROME, K.face(x, 0.7) - 0.005); lens(K, x, 0.7, 0.098, LITE, K.face(x, 0.7) + 0.022); } mouth(K, [[-0.44, 0.5], [0.44, 0.5], [0.4, 0.72], [-0.4, 0.72]], 6, { one: 1, col: CHROME }); K.box(1.66, 0.1, 0.08, 0, 0.4, K.z1 + 0.04, CHROME, 2); K.pair(0.05, 0.18, 0.06, 0.3, 0.42, K.z1 + 0.07, CHROME, 2); splitter(K, 1.7, 0.12, 0.1, {}); K.box(1.4, 0.14, 0.03, 0, 0.26, K.z1 - 0.03, DARK, 2);
      },
      rear(K) {
        const { TAIL, DARK, CHROME } = K.C; for (const s of [1, -1]) { K.cyl(0.085, 0.05, s * 0.64, 0.74, K.z0 + 0.01, CHROME, 'z', K.L >= 3 ? 20 : 8); K.cyl(0.066, 0.03, s * 0.64, 0.74, K.z0 - 0.02, TAIL, 'z', K.L >= 3 ? 20 : 8); } K.box(1.66, 0.1, 0.08, 0, 0.48, K.z0 - 0.04, CHROME); rearSkin(K, rect(-0.26, 0.26, 0.6, 0.71), DARK, 0.008, 1);
        tourRear(K); lip(K, 1.4, 0.1);
      },
      trim(K) {
        const { BLACK } = K.C, JAUNE = [1, 0.84, 0.3]; seams(K, [[0.56, 0.84], [0.54, 1.4], [0.46, 1.9], [0, 1.94]], [[0.5, -1.8], [0.5, -2.1], [0, -2.14]]); rearDoor(K);
        const n = K.L >= 2 ? 14 : 7, a = 0.92, b = -0.86, h = 0.055; if (K.L >= 1) for (let i = 0; i < n; i++) for (const r of [0, 1]) { const z0 = K.sp(a, b, i / n), z1 = K.sp(a, b, (i + 1) / n), y = 0.62 + r * h; skin(K, 'side', rect(z1, z0, y, y + h), (i + r) % 2 ? BLACK : [0.95, 0.95, 0.93], { n: 1, off: 0.007 }); }          // le damier
        const z = -0.42, y = K.roofY(0, z); K.box(0.52, 0.03, 0.24, 0, y + 0.015, z, K.C.DARK); K.box(0.46, 0.15, 0.16, 0, y + 0.1, z, JAUNE); K.box(0.3, 0.05, 0.166, 0, y + 0.1, z, BLACK);          // la lanterne
      } })
  ];

  /* ---------- camions : pick-up de course, cabine courte, benne bâchée ---------- */
  const truck = (o) => Object.assign({ ax: [[1.7, 0.84, 0.42, 0.4], [-1.75, 0.84, 0.42, 0.4]], gap: 0.075, y0: 0.36, up: 0.18, rc: 0, wm: 1.045, fl: [0.03, 0.62], mid: 0.72, zd: 1.06, xi: 0.58, wbow: 0.05, bow: [0.08, 0.02], xm: 1.03, ym: 0.12, spk: 8, seat: 0.84, reach: 0.7, crown: 0.045, pr: 1.35 }, o);
  /* benne : bâche tendue sous ses rebords, joint de cabine, hayon et poignée, becquet */
  const bed = (K, w) => {
    const { BLACK, DARK, CHROME } = K.C, za = K.z0 + 0.1, zb = K.cb - 0.05, lv = K.lv.wing | 0, y = K.deckY(0.4, K.z0 + 0.08);
    skin(K, 'deck', rect(0, w, za, zb), DARK, { off: 0.022, n: Math.max(2, [1, 2, 3, 4, 6][K.L]) }); if (K.L >= 2) { for (let i = 1; i < 5; i++) K.bar([-w, K.deckY(w, K.sp(za, zb, i / 5)) + 0.03, K.sp(za, zb, i / 5)], [w, K.deckY(w, K.sp(za, zb, i / 5)) + 0.03, K.sp(za, zb, i / 5)], 0.014, BLACK); K.pair(0.035, 0.03, zb - za, w + 0.015, K.deckY(w, -1.4) + 0.012, (za + zb) / 2, K.body); }
    if (lv === 3) return; const wy = lv === 1 ? y + 0.24 : lv === 2 ? y + 0.42 : 0;
    if (lv) { CarFinish.wing(K.B, 1.8, 0.36, 0.045, 0, wy, K.z0 + 0.18, 0.12, K.acc, 1); K.pair(0.024, 0.2, 0.42, 0.91, wy - 0.02, K.z0 + 0.18, DARK, 1); K.pair(0.04, wy - y + 0.04, 0.12, 0.55, (wy + y) / 2 - 0.02, K.z0 + 0.22, DARK, 1); }
    else { K.B.addGeo(new THREE.BoxGeometry(1.86, 0.22, 0.018, K.L >= 3 ? 8 : 1, 1, 1).rotateX(-0.36), new THREE.Matrix4().makeTranslation(0, y + 0.09, K.z0 + 0.03), () => K.acc, 0, 1); if (K.L >= 1) for (const x of [-0.7, -0.24, 0.24, 0.7]) K.bar([x, y, K.z0 + 0.24], [x, y + 0.14, K.z0 + 0.05], 0.018, DARK, 1); K.pair(0.018, 0.18, 0.22, 0.93, y + 0.06, K.z0 + 0.1, K.acc, 1); }
  };
  const cabSeam = (K) => { if (K.L < 2) return; const z = K.cb - 0.02, w = K.L >= 3 ? 0.012 : 0.016; for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const a = K.sp(K.y0 + 0.02, K.top(z) - 0.03, i / 5), b = K.sp(K.y0 + 0.02, K.top(z) - 0.03, (i + 1) / 5); K.bar([s * (K.side(z, a) + 0.002), a, z], [s * (K.side(z, b) + 0.002), b, z], w, K.C.BLACK); } };
  const gate = (K, y0, y1) => { const { BLACK, DARK, CHROME } = K.C; if (K.L >= 2) { const w = 0.72, z = K.z0 - 0.024; for (const s of [1, -1]) K.bar([s * w, y0, z + 0.008], [s * w, y1, z + 0.008], 0.012, BLACK); K.bar([-w, y0, z], [w, y0, z], 0.012, BLACK); K.box(0.22, 0.045, 0.02, 0, y1 - 0.09, z - 0.014, DARK); } };
  const TRUCK = [
    /* Redstone Hauler : le pick-up de travail, tout en angles */
    truck({ z: [-2.72, 2.68], top: [[-2.72, 1.27], [0.6, 1.27], [1.7, 1.25], [2.4, 1.2], [2.68, 1.13]], wid: [[-2.72, 0.98], [-1.75, 1.005], [0, 0.995], [1.7, 1.005], [2.68, 0.95]], cab: [-0.5, -0.36, 0.72, 1.4], yr: 2.05, xr: 0.8, xrR: 0.79, xb: 0.92, q: [0.2, 0.2], head: [0.42, 1.62, 0.28],
      front(K) {
        const { LITE, CHROME, BLACK, DARK } = K.C; mouth(K, [[-0.86, 0.72], [0.86, 0.72], [0.86, 1.06], [-0.86, 1.06]], 6, { one: 1, col: CHROME });
        for (const y of [0.97, 0.82]) { skin(K, 'nose', rect(0.56, 0.84, y - 0.065, y + 0.065), DARK, { off: 0.016 }); if (K.L < 2) skin(K, 'nose', rect(0.6, 0.8, y - 0.04, y + 0.04), LITE, { off: 0.024 }); else { for (const x of [0.63, 0.77]) { lens(K, x, y, 0.055, CHROME, K.face(x, y) + 0.02); lens(K, x, y, 0.038, LITE, K.face(x, y) + 0.04); } } }
        K.box(1.98, 0.17, 0.1, 0, 0.56, K.z1 + 0.05, DARK, 2); if (K.L >= 2) K.box(1.996, 0.02, 0.105, 0, 0.6, K.z1 + 0.061, CHROME, 2); splitter(K, 1.9, 0.27, 0.14, { rod: 0.6 }); K.box(1.8, 0.2, 0.04, 0, 0.37, K.z1 - 0.02, BLACK, 2);
      },
      rear(K) {
        const { BLACK, TAIL, DARK } = K.C; rearSkin(K, rect(0.78, 0.94, 0.8, 1.16), BLACK, 0.006); rearSkin(K, rect(0.795, 0.925, 0.98, 1.145), TAIL, 0.014); rearSkin(K, rect(0.795, 0.925, 0.815, 0.88), TAIL, 0.014); if (K.L >= 1) rearSkin(K, rect(0.795, 0.925, 0.895, 0.965), K.C.CHROME, 0.014);
        K.box(1.96, 0.16, 0.12, 0, 0.56, K.z0 - 0.05, DARK); pipes(K, [[0.66, 0.42]], 0.05); gate(K, 0.7, 1.22);
      },
      trim(K) { bed(K, 0.86); cabSeam(K); seams(K, [[0.8, 1.5], [0.8, 2.1], [0.76, 2.5], [0, 2.53]], null); vents(K, 0.36, 0.66, 1.8, 3, 0.1); } }),
    /* Ironwood Timber : le pick-up moderne. Capot haut et bombé, double cabine, benne courte et bâchée */
    truck({ z: [-2.7, 2.66], top: [[-2.7, 1.29], [0.6, 1.29], [1.7, 1.28], [2.3, 1.2], [2.66, 1.04]], cen: [[-2.7, 1.29], [0.6, 1.29], [1.4, 1.33], [2.2, 1.26], [2.66, 1.06]], hx: [0.5, 0.1], wid: [[-2.7, 0.96], [-1.75, 1.0], [0, 0.985], [1.7, 1.005], [2.66, 0.92]], cab: [-1.08, -0.9, 0.72, 1.6], yr: 2.07, yrR: 2.04, xr: 0.8, xrR: 0.77, xb: 0.92, xbR: 0.9, q: [0.24, 0.24], head: [0.42, 1.63, 0.42], fl: [0.045, 0.6, 0.8], bow: [0.14, 0.03], win: 1,
      front(K) {
        const { LITE, CHROME, BLACK, DARK } = K.C; mouth(K, [[-0.56, 0.66], [0.56, 0.66], [0.62, 1.02], [-0.62, 1.02]], 5, { one: 1, col: CHROME }); if (K.L >= 2) K.box(1.18, 0.05, 0.03, 0, 0.84, K.z1 + 0.055, CHROME);
        almond(K, [[0.62, 0.78], [0.9, 0.78], [0.9, 1.05], [0.67, 1.03]], [[0.64, 0.79], [0.89, 0.795], [0.892, 1.03], [0.7, 1.02]], 0.058);
        K.box(1.94, 0.18, 0.1, 0, 0.54, K.z1 + 0.04, DARK, 2); K.pair(0.2, 0.07, 0.02, 0.76, 0.54, K.z1 + 0.09, K.L >= 2 ? LITE : DARK, 2); splitter(K, 1.86, 0.27, 0.14, { rod: 0.6 }); K.box(1.76, 0.18, 0.04, 0, 0.36, K.z1 - 0.02, BLACK, 2);
      },
      rear(K) {
        const { BLACK, TAIL, DARK } = K.C; rearSkin(K, [[0.74, 0.76], [0.93, 0.76], [0.92, 1.2], [0.8, 1.2]], BLACK, 0.006); rearSkin(K, [[0.84, 0.79], [0.915, 0.79], [0.91, 1.18], [0.85, 1.18]], TAIL, 0.014); rearSkin(K, rect(0.77, 0.83, 0.79, 0.86), TAIL, 0.014);
        K.box(1.92, 0.16, 0.12, 0, 0.55, K.z0 - 0.05, DARK); pipes(K, [[0.66, 0.42]], 0.05); gate(K, 0.68, 1.23);
      },
      trim(K) { bed(K, 0.84); cabSeam(K); rearDoorT(K); seams(K, [[0.78, 1.7], [0.76, 2.1], [0.7, 2.42], [0, 2.46]], null); vents(K, 0.2, 0.42, 1.95, 2, 0.12); } }),
    /* Halcyon Drover : le vieux pick-up. Capot étroit entre deux ailes rondes, cabine en boule, benne à ailes séparées */
    truck({ z: [-2.66, 2.62], top: [[-2.66, 1.2], [-0.5, 1.22], [0.7, 1.2], [1.25, 1.06], [1.75, 1.03], [2.2, 0.9], [2.62, 0.66]], cen: [[-2.66, 1.2], [-0.4, 1.22], [0.9, 1.29], [1.7, 1.28], [2.3, 1.2], [2.62, 1.08]], hx: [0.4, 0.17], wid: [[-2.66, 0.85], [-1.75, 0.9], [-0.4, 0.92], [0.8, 0.93], [1.7, 0.96], [2.62, 0.78]], cab: [-0.52, -0.34, 0.66, 1.22], yr: 2.05, yrR: 1.98, xr: 0.72, xrR: 0.68, xb: 0.88, xbR: 0.86, q: [0.3, 0.42], arch: 0.02, head: [0.38, 1.62, 0.24], fl: [0.14, 0.5], tum: 0.09, crown: 0.09, bow: [0.1, 0.05], wm: 1.045, mid: 0.7, zd: 1.0, spk: 5,
      front(K) {
        const { LITE, CHROME, BLACK, DARK } = K.C, zg = K.z1 + 0.04; for (let i = 0; i < (K.L >= 1 ? 7 : 1); i++) { const y = 0.6 + i * 0.066; K.box(0.74 - i * 0.03, K.L >= 1 ? 0.03 : 0.36, 0.05, 0, K.L >= 1 ? y : 0.8, zg, CHROME); } K.box(0.7, 0.5, 0.03, 0, 0.8, K.z1 + 0.02, BLACK);
        { const x = 0.7, y = 0.94, z = K.face(x, y); if (K.L) for (const s of [1, -1]) K.B.addGeo(new THREE.SphereGeometry(0.17, K.L >= 3 ? 18 : 8, K.L >= 3 ? 12 : 5).scale(1, 1, 1.5), new THREE.Matrix4().makeTranslation(s * x, y, z - 0.06), () => K.body, 0); lens(K, x, y, 0.155, CHROME, z + 0.13); lens(K, x, y, 0.13, LITE, z + 0.152); }
        K.box(1.8, 0.13, 0.08, 0, 0.47, K.z1 + 0.1, CHROME, 2); K.pair(0.05, 0.24, 0.07, 0.34, 0.5, K.z1 + 0.13, CHROME, 2); K.pair(0.06, 0.06, 0.16, 0.5, 0.47, K.z1 + 0.02, DARK, 2);
      },
      rear(K) {
        const { BLACK, TAIL, DARK, CHROME } = K.C, z = K.z0 - 0.02; for (const s of [1, -1]) { K.cyl(0.085, 0.05, s * 0.72, 0.9, z, CHROME, 'z', K.L >= 3 ? 20 : 8); K.cyl(0.07, 0.03, s * 0.72, 0.9, z - 0.02, TAIL, 'z', K.L >= 3 ? 20 : 10); }
        K.box(1.7, 0.13, 0.09, 0, 0.5, K.z0 - 0.07, CHROME); pipes(K, [[0.6, 0.4]], 0.045); gate(K, 0.66, 1.15);
      },
      trim(K) { bed(K, 0.7); cabSeam(K); seams(K, [[0.36, 1.36], [0.36, 2.0], [0.32, 2.5], [0, 2.53]], null); K.pair(0.2, 0.04, 1.7, 1.0, 0.4, 0, K.C.DARK); } })
  ];
  const rearDoorT = (K) => { const w = K.L >= 3 ? 0.01 : 0.014, z = K.mb - 0.05, y = K.top(z) - 0.17; for (const s of [1, -1]) K.box(0.018, 0.03, 0.16, s * (K.side(z - 0.55, y) + 0.004), y, z - 0.55, K.C.DARK); };

  const ALL = { gt: GT, tour: TOUR, truck: TRUCK };
  const has = (kind) => !!ALL[kind];
  const build = (kind, bodyHex, accentHex, lv) => { const a = ALL[kind]; return StockCar.shell(a[clamp((lv && lv.mdl) | 0, 0, a.length - 1)], bodyHex, accentHex, lv); };
  return { has, build, ALL, T: { skin, rect, lens, mouth, almond, roundLamp, splitter, diffuser, swan, seams, vents, rearSkin, pipes, sidePipe, lip, bed, cabSeam, gate, rearDoor, roofScoop, tour, tourRear } };          // T : outils de détail, pour les autres fichiers, qui ajoutent aussi leurs voitures à ALL (05w-endurance.js, 05x-terre-fermees.js)
})();

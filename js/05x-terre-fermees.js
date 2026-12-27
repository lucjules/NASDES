'use strict';
/* =====================================================================
   5x. TERRE ET FÊTE, VOITURES FERMÉES (docs/VOITURES.md) : rallycross, late models, legends, derby et camions monstres,
   sur la coque creuse de la stock-car (05t-stockcar.js) et avec les outils de détail des GT (05u-fermees.js).
   Avant : des pavés arrondis, vitres peintes, phares en plaques, ailerons et bavettes qui flottaient.
   Un modèle : quelques courbes et ses dessins, front (nez), rear (poupe), trim (dessus et flancs), after (retouche de toute la voiture).
   ===================================================================== */
const TerreFermees = (() => {
  const { skin, rect, lens, almond, roundLamp, splitter, seams, vents, rearSkin, pipes, lip, rearDoor } = Fermees.T;
  const mouth = (K, q, n, o) => Fermees.T.mouth(K, q, n, o.one ? Object.assign({ n: [1, 2, 4, 8, 10][K.L] }, o) : o);          // calandre large : assez de facettes pour suivre un nez arrondi
  const CAGE = [0.78, 0.8, 0.82], RED = [0.72, 0.09, 0.12], MESH = [0.2, 0.21, 0.23], WOOD = [0.42, 0.27, 0.15], RUST = [0.36, 0.2, 0.12];

  /* ---------- rallycross : compactes à quatre roues motrices, hautes sur pattes ---------- */
  const rx = (o) => Object.assign({ ax: [[1.3, 0.785, 0.34, 0.32], [-1.25, 0.785, 0.34, 0.32]], gap: 0.075, y0: 0.2, up: 0.2, rc: 0.05, wm: 0.97, xi: 0.585, fl: [0.075, 0.46, 0.72], win: 1, sill: [0.08, 0.1], zd: 0.8, mid: 0.6, wbow: 0.07, spk: 6, xm: 0.94, tum: 0.05, reach: 0.66, crown: 0.035, hs: 0.98 }, o);
  /* bavettes, sabot, rampe de crochets, évent de toit */
  const rxCommon = (K) => {
    const { DARK, BLACK, CHROME, STEEL } = K.C, L = K.L;
    for (const a of [K.AF, K.AR]) { const z = a.z - a.ra - 0.012; K.pair(0.27, 0.3, 0.014, 0.8, K.y0 + 0.06, z, RED); if (L >= 3) K.pair(0.2, 0.03, 0.004, 0.8, K.y0 + 0.02, z - 0.01, K.C.LITE); }
    K.box(1.1, 0.02, 0.5, 0, K.y0 - 0.01, K.z1 - 0.2, STEEL, 0, 0.12);          // sabot en aluminium
    const z = K.rf - 0.16, y = K.roofY(0, z); if (L >= 1) { const g = new THREE.BoxGeometry(0.4, 0.11, 0.42); deform(g, (p) => { if (p.z < 0 && p.y > 0) p.y -= 0.09; if (p.z < 0) p.x *= 0.8; }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(0, y + 0.045, z - 0.08), () => K.acc, 0); K.box(0.34, 0.07, 0.01, 0, y + 0.052, z + 0.132, BLACK); }
    if (L >= 2) { K.box(0.03, 0.05, 0.16, 0.2, K.y0 + 0.1, K.z1 + 0.05, RED, 2); K.bar([-0.34, K.roofY(0.34, K.rb + 0.3), K.rb + 0.3], [-0.34, K.roofY(0.34, K.rb + 0.3) + 0.3, K.rb + 0.18], 0.008, BLACK); }          // crochet de remorquage, antenne
  };
  /* aileron de rallycross : deux plans entre de grandes joues, sur mâts */
  const rxWing = (K, y, z, x, two) => {
    const { DARK } = K.C, span = 1.62, on = (zz) => (zz > K.cb ? K.YR(Math.max(K.rb, zz)) : K.deckY(x, Math.max(K.z0 + 0.03, zz))), zb = z + 0.16, yb = zb > K.cb && zb < K.rb ? K.sp(K.yC, K.YR(K.rb), (zb - K.cb) / (K.rb - K.cb)) : on(zb);
    if (K.L < 1) { K.box(span, 0.05, 0.4, 0, y, z, K.acc, 1); K.pair(0.05, y - yb + 0.06, 0.12, x, (y + yb) / 2, zb, DARK, 1); }
    else { CarFinish.wing(K.B, span, 0.36, 0.045, 0, y, z, 0.16, K.acc, 1); if (two) CarFinish.wing(K.B, span, 0.2, 0.03, 0, y + 0.13, z - 0.14, 0.4, K.acc, 1); for (const s of [1, -1]) for (const d of [0.05, -0.1]) K.bar([s * x, yb - 0.04, zb + d], [s * x, y - 0.01, z + d], 0.03, DARK, 1); }
    const g = new THREE.BoxGeometry(0.02, 0.34, 0.56); deform(g, (p) => { if (p.z > 0 && p.y > 0) p.y -= 0.13; if (p.z > 0 && p.y < 0) p.y += 0.06; }); for (const s of [1, -1]) K.B.addGeo(g.clone(), new THREE.Matrix4().makeTranslation(s * (span / 2 + 0.006), y + 0.03, z - 0.05), () => DARK, 0, 1);
    if (K.L >= 3) K.pair(0.006, 0.1, 0.3, span / 2 + 0.018, y + 0.03, z - 0.1, K.acc, 1);
  };
  const valance = (K, w) => { rearSkin(K, [[-w, 0.41], [w, 0.41], [w - 0.06, 0.54], [0.06 - w, 0.54]], K.C.BLACK, 0.006, 1); if (K.L >= 2) for (const x of [-0.66, -0.33, 0, 0.33, 0.66]) rearSkin(K, rect(x * w - 0.008, x * w + 0.008, 0.41, 0.54), K.C.DARK, 0.02, 1); };          // bas de parechoc
  const RX = [
    /* Morvane Cigale : compacte haute, nez court, hayon droit, deux projecteurs par phare */
    rx({ z: [-2.02, 2.02], top: [[-2.02, 1.02], [-1.3, 1.07], [0.6, 1.02], [1.3, 0.97], [1.72, 0.88], [2.02, 0.74]], wid: [[-2.02, 0.84], [-1.25, 0.9], [0, 0.88], [1.3, 0.9], [2.02, 0.8]], cab: [-1.94, -1.5, 0.06, 0.82], yr: 1.5, yrR: 1.46, xr: 0.63, xrR: 0.59, xb: 0.78, xbR: 0.73, q: [0.3, 0.22], head: [0.34, 1.17, -0.36], bow: [0.13, 0.06],
      front(K) {
        splitter(K, 1.66, 0.2, 0.1, { rod: 0.5 }); mouth(K, [[-0.62, 0.3], [0.62, 0.3], [0.5, 0.52], [-0.5, 0.52]], 6, { one: 1 }); mouth(K, [[-0.3, 0.63], [0.3, 0.63], [0.32, 0.7], [-0.32, 0.7]], 2, { one: 1 });
        almond(K, [[0.42, 0.62], [0.74, 0.64], [0.75, 0.8], [0.46, 0.73]], [[0.43, 0.625], [0.58, 0.635], [0.735, 0.65], [0.745, 0.79]], 0.05); skin(K, 'nose', [[0.66, 0.32], [0.77, 0.33], [0.77, 0.5], [0.68, 0.48]], K.C.BLACK);
      },
      rear(K) {
        const { BLACK, TAIL, DARK } = K.C; rearSkin(K, [[0.56, 0.72], [0.8, 0.72], [0.79, 0.98], [0.6, 0.98]], BLACK, 0.006); rearSkin(K, [[0.67, 0.75], [0.785, 0.75], [0.78, 0.96], [0.69, 0.96]], TAIL, 0.014); rearSkin(K, [[0.585, 0.82], [0.655, 0.82], [0.655, 0.88], [0.6, 0.88]], TAIL, 0.014); rearSkin(K, rect(-0.3, 0.3, 0.6, 0.72), DARK, 0.008, 1);
        valance(K, 0.6); pipes(K, [[0, 0.5]], 0.055); rxWing(K, 1.66, -1.78, 0.42, 1);
      },
      trim(K) { seams(K, [[0.66, 0.9], [0.64, 1.3], [0.54, 1.76], [0, 1.8]], null); vents(K, 0.18, 0.46, 1.42, 3, 0.09); rearDoor(K); rxCommon(K); } }),
    /* Valdoro Puce : toute petite, toute ronde, phares ronds sortis des ailes */
    rx({ z: [-1.88, 1.84], ax: [[1.3, 0.785, 0.34, 0.32], [-1.25, 0.785, 0.34, 0.32]], top: [[-1.88, 0.94], [-1.5, 1.05], [-1.2, 1.08], [-0.4, 1.02], [0.5, 1.02], [1.0, 1.02], [1.35, 0.98], [1.65, 0.88], [1.84, 0.74]], cen: [[-1.88, 0.94], [-1.2, 1.06], [0.4, 1.04], [0.9, 1.0], [1.4, 0.88], [1.84, 0.68]], hx: [0.4, 0.22], wid: [[-1.88, 0.76], [-1.25, 0.9], [0, 0.86], [1.3, 0.9], [1.84, 0.74]], fl: [0.085, 0.4], cab: [-1.78, -1.12, 0.06, 0.8], yr: 1.54, yrR: 1.44, xr: 0.58, xrR: 0.52, xb: 0.76, xbR: 0.68, q: [0.4, 0.32], arch: 0.07, crown: 0.07, head: [0.32, 1.2, -0.3], bow: [0.2, 0.14],
      front(K) {
        const x = 0.6, y = 0.8, z = K.face(x, y); splitter(K, 1.5, 0.2, 0.08, {}); roundLamp(K, x, y, z - 0.07, 0.115, 0.3);
        mouth(K, [[-0.5, 0.3], [0.5, 0.3], [0.4, 0.44], [-0.4, 0.44]], 4, { one: 1 }); if (K.L >= 1) K.box(0.5, 0.022, 0.02, 0, 0.62, K.face(0, 0.62) + 0.01, K.C.CHROME); if (K.L >= 2) for (const s of [1, -1]) { K.cyl(0.075, 0.05, s * 0.3, 0.54, K.face(0.3, 0.54) + 0.015, K.C.CHROME, 'z'); K.cyl(0.062, 0.02, s * 0.3, 0.54, K.face(0.3, 0.54) + 0.045, [1, 0.82, 0.3], 'z'); }          // antibrouillards jaunes
      },
      rear(K) {
        const { BLACK, TAIL, CHROME, DARK } = K.C, z = K.z0 - 0.02; for (const y of [0.88, 0.74]) { if (K.L >= 2) lens(K, 0.62, y, 0.066, CHROME, z + 0.02, -1); lens(K, 0.62, y, 0.054, TAIL, z - 0.004, -1); } rearSkin(K, rect(-0.26, 0.26, 0.62, 0.74), DARK, 0.008, 1);
        valance(K, 0.5); pipes(K, [[0.1, 0.48]], 0.045); rxWing(K, 1.6, -1.62, 0.36);
      },
      trim(K) { seams(K, [[0.56, 0.9], [0.52, 1.25], [0.42, 1.6], [0, 1.66]], null); vents(K, 0.12, 0.3, 1.3, 3, 0.08); rxCommon(K); } }),
    /* Kitano Yama : la berline de rallye. Trois volumes, prise d'air sur le capot, aileron haut sur la malle */
    rx({ z: [-2.06, 2.04], top: [[-2.06, 1.04], [-1.4, 1.06], [0.6, 1.0], [1.3, 0.96], [1.76, 0.88], [2.04, 0.72]], wid: [[-2.06, 0.84], [-1.25, 0.9], [0, 0.88], [1.3, 0.9], [2.04, 0.8]], cab: [-1.5, -1.0, 0.02, 0.78], yr: 1.47, yrR: 1.44, xr: 0.61, xrR: 0.58, xb: 0.77, xbR: 0.72, q: [0, 0], head: [0.33, 1.15, -0.4], bow: [0.12, 0.05],
      front(K) {
        splitter(K, 1.68, 0.2, 0.1, { rod: 0.46 }); mouth(K, [[-0.34, 0.62], [0.34, 0.62], [0.26, 0.74], [-0.26, 0.74]], 3, { one: 1, col: K.C.CHROME }); mouth(K, [[-0.44, 0.3], [0.44, 0.3], [0.38, 0.5], [-0.38, 0.5]], 5, { one: 1 });
        almond(K, [[0.44, 0.64], [0.75, 0.66], [0.75, 0.79], [0.42, 0.76]], [[0.75, 0.665], [0.6, 0.655], [0.45, 0.65], [0.43, 0.75]], 0.048);
        for (const s of [1, -1]) { const x = s * 0.62, y = 0.41, z = K.face(0.62, y); K.cyl(0.1, 0.04, x, y, z + 0.005, K.C.BLACK, 'z'); if (K.L) K.cyl(0.08, 0.02, x, y, z + 0.03, [0.95, 0.85, 0.4], 'z'); }          // longue portée
      },
      rear(K) {
        const { BLACK, TAIL, DARK, CHROME } = K.C; rearSkin(K, [[0.42, 0.78], [0.8, 0.78], [0.8, 0.94], [0.46, 0.94]], BLACK, 0.006); rearSkin(K, [[0.47, 0.81], [0.785, 0.81], [0.785, 0.91], [0.49, 0.91]], TAIL, 0.014); rearSkin(K, rect(0.44, 0.465, 0.81, 0.91), CHROME, 0.012); rearSkin(K, rect(-0.3, 0.3, 0.66, 0.78), DARK, 0.008, 1);
        valance(K, 0.6); pipes(K, [[0.5, 0.36]], 0.05); rxWing(K, 1.46, -1.86, 0.5, 1);
      },
      trim(K) {
        seams(K, [[0.66, 0.88], [0.64, 1.3], [0.56, 1.8], [0, 1.84]], [[0.6, -1.56], [0.6, -1.96], [0, -1.98]]); rearDoor(K); const z = 1.08, y = K.deckY(0, z), g = new THREE.BoxGeometry(0.46, 0.1, 0.36); deform(g, (p) => { if (p.z < 0 && p.y > 0) p.y -= 0.075; }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(0, y + 0.03, z), () => K.body, 0); K.box(0.4, 0.06, 0.01, 0, y + 0.035, z + 0.182, K.C.BLACK);
        vents(K, 0.34, 0.54, 1.5, 3, 0.08); rxCommon(K);
      } })
  ];

  /* ---------- late models : une planche de tôle, flancs plats, grand becquet transparent ---------- */
  const late = (o) => Object.assign({ fan: 2, ax: [[1.42, 0.79, 0.32, 0.32], [-1.42, 0.785, 0.32, 0.34]], gap: 0.07, y0: 0.15, up: 0.24, wm: 0.968, fl: [0.02, 0.5], zd: 0.86, wbow: 0.05, xm: 0.88, ym: 0.12, tum: 0.03, reach: 0.64, spk: 8, bow: [0.1, 0.03] }, o);
  const lateSpoiler = (K, h) => {          // becquet : tôle inclinée, jambes de force, dérives
    const { DARK } = K.C, z = K.z0 + 0.05, y = K.deckY(0.4, z); K.B.addGeo(new THREE.BoxGeometry(1.76, h, 0.016, K.L >= 3 ? 8 : 1, 1, 1).rotateX(-0.4), new THREE.Matrix4().makeTranslation(0, y + h * 0.44, z - 0.05), () => K.acc, 0, 1);
    if (K.L >= 1) for (const x of [-0.75, -0.25, 0.25, 0.75]) K.bar([x, y - 0.01, z + 0.3], [x, y + h * 0.66, z - 0.05], 0.015, DARK, 1); const g = new THREE.BoxGeometry(0.014, h, 0.42); deform(g, (p) => { if (p.z > 0 && p.y > 0) p.y -= h * 0.86; }); for (const s of [1, -1]) K.B.addGeo(g.clone(), new THREE.Matrix4().makeTranslation(s * 0.885, y + h * 0.46, z + 0.1), () => K.acc, 0, 1);
  };
  const LATE = [
    /* Redstone Flint : caisse en coin, calandre en deux ouvertures, phares en autocollant */
    late({ z: [-2.24, 2.26], top: [[-2.24, 0.88], [-1.4, 0.91], [0.4, 0.87], [1.1, 0.82], [1.45, 0.77], [1.85, 0.62], [2.26, 0.44]], wid: [[-2.24, 0.9], [-1.42, 0.95], [0, 0.945], [1.42, 0.95], [2.26, 0.84]], cab: [-1.4, -0.86, 0.02, 0.8], yr: 1.28, yrR: 1.27, xr: 0.62, xb: 0.78, xbR: 0.74, q: [0.4, 0.3], mid: 0.5, head: [0.31, 1.0, -0.4],
      front(K) {
        splitter(K, 1.72, 0.12, 0.07, {}); mouth(K, [[-0.42, 0.2], [0.42, 0.2], [0.36, 0.36], [-0.36, 0.36]], 5, { one: 1 }); mouth(K, [[0.52, 0.2], [0.72, 0.21], [0.72, 0.31], [0.5, 0.3]], 3, {});
        skin(K, 'nose', [[0.42, 0.44], [0.76, 0.42], [0.78, 0.54], [0.48, 0.55]], K.C.BLACK, { off: 0.006 }); skin(K, 'nose', [[0.46, 0.455], [0.74, 0.44], [0.755, 0.525], [0.51, 0.535]], K.C.LITE, { off: 0.012 });
      },
      rear(K) { const { BLACK, TAIL, DARK } = K.C; rearSkin(K, rect(-0.82, 0.82, 0.62, 0.78), BLACK, 0.006, 1); rearSkin(K, rect(0.46, 0.8, 0.65, 0.75), TAIL, 0.014); if (K.L >= 1) for (let i = 0; i < 9; i++) rearSkin(K, rect(-0.72 + i * 0.16, -0.62 + i * 0.16, 0.42, 0.56), DARK, 0.008, 1); K.box(1.3, 0.05, 0.05, 0, 0.385, K.z0 - 0.02, CAGE); lateSpoiler(K, 0.24); },
      trim(K) { lateTrim(K); } }),
    /* Ironwood Splinter : un vrai coin. Nez au sol, poupe très haute, panneaux de custode en aileron de requin */
    late({ z: [-2.24, 2.28], top: [[-2.24, 1.0], [-1.4, 0.97], [0.3, 0.87], [1.1, 0.81], [1.45, 0.765], [1.85, 0.57], [2.28, 0.34]], wid: [[-2.24, 0.92], [-1.42, 0.95], [0, 0.945], [1.42, 0.95], [2.28, 0.88]], cab: [-1.12, -0.7, 0.1, 0.84], yr: 1.27, yrR: 1.26, xr: 0.6, xb: 0.77, xbR: 0.73, q: [1, 1], mid: 0.54, head: [0.3, 1.0, -0.3], bow: [0.07, 0.02],
      front(K) { splitter(K, 1.8, 0.11, 0.07, {}); mouth(K, [[-0.6, 0.17], [0.6, 0.17], [0.54, 0.27], [-0.54, 0.27]], 4, { one: 1 }); skin(K, 'nose', [[0.5, 0.42], [0.8, 0.39], [0.82, 0.47], [0.56, 0.52]], K.C.BLACK, { off: 0.006 }); skin(K, 'nose', [[0.54, 0.43], [0.78, 0.405], [0.8, 0.46], [0.59, 0.505]], K.C.LITE, { off: 0.012 }); },
      rear(K) { const { BLACK, TAIL, DARK } = K.C; rearSkin(K, rect(-0.84, 0.84, 0.72, 0.88), BLACK, 0.006, 1); rearSkin(K, rect(0.4, 0.82, 0.76, 0.84), TAIL, 0.014); rearSkin(K, rect(-0.7, 0.7, 0.42, 0.62), DARK, 0.008, 1); K.box(1.3, 0.05, 0.05, 0, 0.385, K.z0 - 0.02, CAGE); lateSpoiler(K, 0.2); },
      trim(K) {
        lateTrim(K); for (const s of [1, -1]) { const n = 8, P = []; for (let i = 0; i <= n; i++) { const t = i / n, z = K.sp(K.rb - 0.05, -2.1, t), x = K.sp(K.XR(K.rb), 0.74, t), y0 = z > K.cb ? K.sp(K.yC, K.YR(K.rb), (z - K.cb) / (K.rb - K.cb)) : K.deckY(x, z); P.push([[s * x, y0 - 0.02, z], [s * x, Math.max(y0 + 0.01, K.sp(K.YR(K.rb), K.deckY(x, -2.1) + 0.02, t ** 0.8)), z]]); } K.grid(P, K.body, () => [s, 0, 0], 0); K.grid(P.map((r) => r.map((p) => [p[0] - s * 0.012, p[1], p[2]])), K.body, () => [-s, 0, 0], 0); }
      } })
  ];
  function lateTrim(K) {
    const { BLACK, DARK, CHROME } = K.C; seams(K, [[0.7, 0.9], [0.68, 1.4], [0.6, 1.96], [0, 2.0]], [[0.66, -1.5], [0.66, -2.02], [0, -2.04]]); skin(K, 'deck', rect(0.12, 0.4, 0.94, 1.1), BLACK, {});
    if (K.L >= 3) for (const s of [1, -1]) for (const z of [-1.95, -0.95, 0.55, 1.95]) { const y = K.y0 + 0.16; K.cyl(0.011, 0.01, s * (K.side(z, y) + 0.002), y, z, CHROME, 'x', 8); }          // rivets de tôle
    if (K.L >= 1) K.cyl(0.05, 0.16, 0.93, K.y0 + 0.02, -0.5, K.C.STEEL, 'x');          // échappement latéral
  }

  /* ---------- legends : coupé des années 30 à l'échelle 5/8 ---------- */
  const LEGENDS = [{
    fan: 2, ax: [[0.93, 0.6, 0.3, 0.22], [-0.93, 0.6, 0.3, 0.24]], gap: 0.06, y0: 0.17, up: 0.16, rc: 0, pin: 0, wm: 0.775, fl: [0.09, 0.3], xi: 0.455, z: [-1.47, 1.5], mid: 0.62, spk: 5,
    top: [[-1.58, 0.56], [-1.25, 0.76], [-0.93, 0.82], [-0.45, 0.88], [0.3, 0.9], [0.6, 0.76], [0.93, 0.74], [1.25, 0.66], [1.58, 0.46]], cen: [[-1.58, 0.62], [-1.2, 0.86], [-0.6, 0.94], [0.4, 0.98], [1.0, 0.98], [1.4, 0.94], [1.58, 0.88]], hx: [0.27, 0.13], wid: [[-1.58, 0.56], [-0.93, 0.68], [-0.3, 0.64], [0.35, 0.64], [0.93, 0.68], [1.58, 0.54]],
    cab: [-1.22, -0.72, 0.08, 0.4], yr: 1.47, yrR: 1.4, xr: 0.47, xrR: 0.42, xb: 0.56, xbR: 0.46, q: [0.5, 0.5], arch: 0.07, bg: [0.42, 0.9], crown: 0.055, win: 1, sill: [0.09, 0.05], zd: 0.38, zm: 0.08, xm: 0.72, ym: 0.12, tum: 0.02, wbow: 0.03, head: [0.2, 1.14, -0.38], hs: 0.9, reach: 0.5, bow: [0.05, 0.12],
    front(K) {
      const { LITE, CHROME, BLACK, DARK } = K.C, z = K.z1 + 0.05, L = K.L, zz = K.face(0, 0.6);
      { const w = (t) => 0.2 * Math.sin(Math.PI * (0.24 + 0.62 * t)) ** 0.8, P = []; for (let i = 0; i <= 6; i++) { const t = i / 6; P.push([[-w(t), K.sp(0.36, 0.88, t), z + 0.03], [0, K.sp(0.36, 0.88, t), z + 0.075 - 0.03 * t], [w(t), K.sp(0.36, 0.88, t), z + 0.03]]); } K.grid(P, BLACK, () => [0, 0, 1], 0); K.box(0.36, 0.5, 0.1, 0, 0.62, z - 0.02, K.body);          // calandre en écu
        if (L >= 1) for (const s of [1, -1]) K.tube(P.map((r) => [s * r[2][0], r[2][1], r[2][2]]), 0.013, CHROME, 6); if (L >= 1) for (let i = 1; i < (L > 2 ? 12 : 6); i++) { const t = i / (L > 2 ? 12 : 6); K.bar([-w(t), K.sp(0.36, 0.88, t), z + 0.036], [0, K.sp(0.36, 0.88, t), z + 0.082 - 0.03 * t], 0.008, CHROME); K.bar([w(t), K.sp(0.36, 0.88, t), z + 0.036], [0, K.sp(0.36, 0.88, t), z + 0.082 - 0.03 * t], 0.008, CHROME); } if (L >= 2) K.bar([0, 0.36, z + 0.085], [0, 0.9, z + 0.055], 0.014, CHROME); }
      const x = 0.42, y = 0.82; for (const s of [1, -1]) { K.B.addGeo(new THREE.SphereGeometry(0.095, L >= 3 ? 16 : 8, L >= 3 ? 10 : 5).scale(1, 1, 1.5), new THREE.Matrix4().makeTranslation(s * x, y, 1.34), () => K.body, 0); K.bar([s * x, y - 0.06, 1.33], [s * x, K.deckY(x, 1.33) - 0.02, 1.33], 0.05, CHROME); } lens(K, x, y, 0.094, CHROME, 1.43); lens(K, x, y, 0.078, LITE, 1.445);
      K.box(1.16, 0.05, 0.05, 0, 0.34, K.z1 + 0.11, CHROME, 2); K.pair(0.03, 0.04, 0.2, 0.3, 0.34, K.z1 + 0.02, DARK, 2);
    },
    rear(K) {
      const { CHROME, TAIL, DARK } = K.C; for (const s of [1, -1]) { K.cyl(0.048, 0.05, s * 0.44, 0.52, K.z0 - 0.03, CHROME, 'z'); K.cyl(0.038, 0.02, s * 0.44, 0.52, K.z0 - 0.06, TAIL, 'z'); } K.box(1.06, 0.05, 0.05, 0, 0.36, K.z0 - 0.058, CHROME); K.pair(0.03, 0.04, 0.12, 0.28, 0.36, K.z0 - 0.01, DARK); if (K.L >= 1) for (const s of [1, -1]) { K.cyl(0.03, 0.12, s * 0.2, 0.28, K.z0 + 0.01, K.C.STEEL, 'z'); K.cyl(0.024, 0.01, s * 0.2, 0.28, K.z0 - 0.052, K.C.BLACK, 'z'); }          // tubes en retrait du pare-chocs
    },
    trim(K) {
      const { BLACK, CHROME, DARK } = K.C; if (K.L >= 2) { K.bar([0, K.deckY(0, 0.48) + 0.004, 0.48], [0, K.deckY(0, 1.46) + 0.004, 1.46], 0.012, CHROME); vents(K, 0.13, 0.23, 1.26, 6, 0.1); }          // charnière et ouïes du capot
      seams(K, null, [[0.24, -1.24], [0.22, -1.42], [0, -1.44]]);
    }
  }];

  /* ---------- derby : grosses américaines, sans vitres, déjà pliées ---------- */
  const derby = (o) => Object.assign({ fan: 2, ax: [[1.6, 0.83, 0.34, 0.3], [-1.6, 0.83, 0.34, 0.3]], gap: 0.09, y0: 0.26, up: 0.12, rc: 0, wm: 1.0, fl: [0.02, 0.5], bare: 1, mid: 0.62, zd: 0.9, tum: 0.03, reach: 0.66, spk: 5, head: [0.4, 1.18, -0.36] }, o);
  const derbyCommon = (K) => {
    const { BLACK, STEEL, GUN, CHROME } = K.C, L = K.L; if (L < 1) return;
    /* barreaux à la place du pare-brise, chaînes de capot, croix de peinture, portières soudées par des plats */
    for (const x of [-0.42, -0.14, 0.14]) K.bar([x, K.deckY(x, K.cf) - 0.01, K.cf], [x * 0.86, K.roofY(x * 0.86, K.rf) - 0.01, K.rf], 0.024, STEEL);
    if (L >= 2) { for (const x of [0.5, -0.5]) { const n = L >= 3 ? 16 : 7; for (let i = 0; i < n; i++) { const a = K.z1 - 0.52 + i / n * 0.46, q = (z) => K.deckY(x, Math.min(z, K.z1 - 0.02)) + 0.018; K.bar([x + (i & 1 ? 0.012 : -0.012), q(a), a], [x + (i & 1 ? -0.012 : 0.012), q(a + 0.036), a + 0.036], 0.017, GUN); } } }
    for (const s of [1, -1]) { for (const [z, y] of [[0.92, 0.62], [0.92, 0.42], [K.mb - 0.02, 0.62]]) { K.box(0.02, 0.07, 0.2, s * (K.side(z, y) + 0.004), y, z, GUN); if (L >= 3) for (const d of [-0.07, 0.07]) K.cyl(0.012, 0.012, s * (K.side(z, y) + 0.018), y, z + d, CHROME, 'x', 6); } }
    skin(K, 'deck', [[-0.02, K.cf + 0.5], [0.24, K.cf + 0.44], [0.2, K.cf + 0.7], [0.04, K.cf + 0.74]], BLACK, { one: 1 });          // trou découpé dans le capot
    if (L >= 3) for (const [z, y] of [[-2.2, 0.5], [-0.95, 0.42], [2.15, 0.52], [1.0, 0.45]]) skin(K, 'side', [[z, y], [z + 0.22, y - 0.03], [z + 0.17, y + 0.12], [z + 0.04, y + 0.09]], RUST, { n: 2, off: 0.004 });          // rouille
  };
  /* tôle froissée : un bosselage continu, plus fort aux deux bouts ; les roues, le pilote et l'arceau n'y passent pas */
  const crush = (K, amp, seed) => {
    const P = K.B.p, m = K.B.m, w = (x, y, z) => Math.sin(x * 5.1 + z * 3.7 + seed) * Math.sin(z * 6.3 - y * 4.2 + seed * 2.1) + 0.55 * Math.sin(z * 13.1 + x * 9.7 + seed * 0.7) * Math.sin(y * 11.3 + seed);
    for (let i = 0, k = 0; i < P.length; i += 3, k++) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (!m[k] && Math.abs(z) < 2.3) continue; if (y < K.y0 + 0.06) continue; const e = 0.35 + 0.9 * smooth01((Math.abs(z) - 1.5) / 0.9), d = w(Math.abs(x) < 0.05 ? 0 : x, y, z) * amp * e, side = smooth01((Math.abs(x) - 0.6) / 0.3); if (y < K.top(clamp(z, K.z0, K.z1)) + 0.02) P[i] -= Math.sign(x) * Math.abs(d) * 0.8 * side; P[i + 1] -= Math.abs(d) * (y > 0.7 ? 0.8 : 0); P[i + 2] -= Math.sign(z) * Math.max(0, d) * 1.4 * smooth01((Math.abs(z) - 2.1) / 0.3); }
  };
  const DERBY = [
    /* Redstone Grizzly 78 : la grande berline. Calandre droite, malle repliée vers le haut */
    derby({ z: [-2.46, 2.46], top: [[-2.46, 1.0], [-2.1, 0.96], [-1.3, 0.97], [0.8, 0.97], [2.0, 0.93], [2.46, 0.88]], wid: [[-2.46, 0.92], [-1.6, 0.96], [0, 0.965], [1.6, 0.96], [2.46, 0.92]], cab: [-1.42, -1.06, 0.2, 0.84], yr: 1.5, xr: 0.74, xb: 0.86, q: [0.3, 0.3],
      front(K) {
        const { CHROME, LITE, BLACK, GUN } = K.C, z = K.z1 + 0.03; mouth(K, rect(-0.42, 0.42, 0.56, 0.8).map(([x, y]) => [x, y]), 1, { one: 1 }); if (K.L >= 1) for (let i = 0; i < 9; i++) if (i !== 3 && i !== 6) K.bar([-0.38 + i * 0.095, 0.57, z + 0.012], [-0.38 + i * 0.095 + (i === 4 ? 0.04 : 0), 0.79, z + 0.012], 0.014, CHROME);
        skin(K, 'nose', rect(0.48, 0.84, 0.58, 0.8), BLACK, { off: 0.008 }); lens(K, 0.74, 0.69, 0.082, CHROME, z + 0.0); lens(K, 0.74, 0.69, 0.066, LITE, z + 0.012); if (K.L >= 2) K.cyl(0.078, 0.03, -0.57, 0.69, z, GUN, 'z');
        derbyBumper(K, 1);
      },
      rear(K) { const { TAIL, BLACK, CHROME } = K.C; rearSkin(K, rect(0.5, 0.88, 0.64, 0.82), BLACK, 0.006); rearSkin(K, rect(0.53, 0.68, 0.67, 0.79), TAIL, 0.014); rearSkin(K, rect(0.71, 0.85, 0.67, 0.79), TAIL, 0.014); rearSkin(K, rect(-0.3, 0.3, 0.64, 0.8), CHROME, 0.008, 1); derbyBumper(K, -1); },
      trim(K) { seams(K, [[0.76, 0.96], [0.74, 1.5], [0.7, 2.16], [0, 2.2]], [[0.7, -1.52], [0.7, -2.26], [0, -2.28]]); derbyCommon(K); K.B.addGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.5, 10), new THREE.Matrix4().makeRotationX(-0.25).setPosition(-0.3, K.deckY(0.3, 1.5) + 0.2, 1.5), () => RUST, 0); if (K.L >= 3) K.B.addGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 10), new THREE.Matrix4().makeRotationX(-0.25).setPosition(-0.3, K.deckY(0.3, 1.5) + 0.446, 1.436), () => K.C.BLACK, 0); },
      after(K) { crush(K, 0.06, 1.7); } }),
    /* Ironwood Familiale : le long break à panneaux de bois */
    derby({ z: [-2.48, 2.44], top: [[-2.48, 0.95], [-1.3, 0.97], [0.8, 0.96], [2.0, 0.92], [2.44, 0.84]], wid: [[-2.48, 0.92], [-1.6, 0.96], [0, 0.965], [1.6, 0.96], [2.44, 0.9]], cab: [-2.42, -2.2, 0.2, 0.86], yr: 1.5, xr: 0.74, xb: 0.86, q: [0, 0], wall: -1.2,
      front(K) { const { CHROME, LITE, BLACK } = K.C, z = K.z1 + 0.03; mouth(K, rect(-0.86, 0.86, 0.56, 0.78), 6, { one: 1, col: CHROME }); for (const [x, on] of [[0.76, 1], [0.58, 0]]) { lens(K, x, 0.69, 0.082, CHROME, z + 0.0); lens(K, x, 0.69, 0.064, on ? LITE : BLACK, z + 0.014); } derbyBumper(K, 1); },
      rear(K) { const { TAIL, BLACK } = K.C; rearSkin(K, rect(0.74, 0.89, 0.6, 0.86), BLACK, 0.006); rearSkin(K, rect(0.76, 0.875, 0.62, 0.84), TAIL, 0.014); rearSkin(K, rect(-0.7, 0.7, 0.58, 0.84), WOOD, 0.008, 1); derbyBumper(K, -1); },
      trim(K) {
        const { CHROME } = K.C; seams(K, [[0.76, 0.98], [0.74, 1.5], [0.7, 2.12], [0, 2.16]], null); const W = rect(-1.06, 0.78, 0.48, 0.74); skin(K, 'side', W, WOOD, { off: 0.006 }); skin(K, 'side', rect(-2.42, -2.1, 0.5, 0.76), WOOD, { off: 0.006 }); if (K.L >= 2) for (const y of [0.47, 0.75]) for (const s of [1, -1]) K.bar([s * (K.side(-1.08, y) + 0.01), y, -1.08], [s * (K.side(0.8, y) + 0.01), y, 0.8], 0.02, CHROME);
        derbyCommon(K); for (const s of [1, -1]) { K.bar([s * 0.54, 1.6, -0.3], [s * 0.54, 1.57, -2.0], 0.03, CHROME); for (const z of [-0.4, -1.1, -1.9]) K.bar([s * 0.54, K.roofY(0.54, z) - 0.01, z], [s * 0.54, 1.59, z], 0.03, CHROME); } for (const z of [-0.7, -1.4]) K.bar([-0.54, 1.59, z], [0.54, 1.59, z], 0.024, CHROME);          // galerie
        for (const s of [1, -1]) K.bar([s * K.XB(-1.5), K.belt(-1.5) - 0.02, -1.5], [s * K.XR(-1.45), K.YR(-1.45), -1.45], 0.06, K.body);          // montant du coffre
      },
      after(K) { crush(K, 0.065, 4.2); } })
  ];
  function derbyBumper(K, d) {          // pare-chocs chromé cintré, renforts soudés
    const { CHROME, GUN } = K.C, z = d > 0 ? K.z1 : K.z0, n = K.L >= 2 ? 8 : 2, g = new THREE.BoxGeometry(1.94, 0.19, 0.12, n, 1, 1); deform(g, (p) => { const u = p.x / 0.97; p.z -= d * 0.1 * u * u; p.y += 0.02 * Math.sin(p.x * 5 + d); }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(0, 0.44, z + d * 0.1), () => CHROME, 0, d > 0 ? 2 : 0); K.pair(0.09, 0.12, 0.2, 0.5, 0.44, z - d * 0.02, GUN, d > 0 ? 2 : 0); if (K.L >= 2) K.pair(0.07, 0.24, 0.05, 0.34, 0.45, z + d * 0.165, GUN, d > 0 ? 2 : 0);
  }

  /* ---------- camions monstres : carrosserie de pick-up ou de fourgon, perchée sur un châssis en tubes ---------- */
  const UP = 1.3, RT = 0.95;          // hauteur dont la carrosserie est montée ; rayon des pneus
  const monster = (o) => Object.assign({ ax: [[1.6, 1.3, RT - UP, 0.8], [-1.6, 1.3, RT - UP, 0.8]], gap: 1.4, rolling: false, y0: 0.52, up: 0.06, wm: 1.12, fl: [0, 0.5], mid: 0.86, xi: 0.62, xm: 1.18, ym: 0.12, reach: 0.68, pr: 1.2, zd: 0.94, tum: 0.03, after: rig }, o);
  function rig(K) {
    const { B } = K, L = K.L, P = B.p; for (let i = 1; i < P.length; i += 3) P[i] += UP;
    HEAD_LOG = [HEAD_LOG[0], HEAD_LOG[1] + UP, HEAD_LOG[2]]; if (CABIN_LOG) { CABIN_LOG.yA += UP; CABIN_LOG.yr += UP; } if (WIPE_LOG) WIPE_LOG = WIPE_LOG.map((w) => w.map((p) => (p.length ? [p[0], p[1] + UP, p[2]] : p)));
    const T = Terre.kit(0, 0, K.lv, B), { STEEL, GUN, DARK, CHROME, YEL, BLACK } = K.C, tread = { n: 2, k: [14, 18], h: 0.09, a: 0.42, w: 0.96, l: 0.42 }, ch = K.acc;
    /* châssis en tubes : deux étages de longerons, montants, diagonales, moteur au milieu */
    T.sym([[0.5, 1.2, -2.1], [0.52, 1.12, -0.9], [0.52, 1.12, 0.9], [0.5, 1.2, 2.1]], 0.05, ch); T.sym([[0.5, 1.78, -2.05], [0.5, 1.72, 0], [0.5, 1.78, 2.05]], 0.045, ch);
    for (const z of [-2.05, -1.0, 0, 1.0, 2.05]) { const a = Math.abs(z) > 1.5 ? 1.2 : 1.12; T.sym([[0.5, a, z], [0.5, 1.76, z]], 0.035, ch); if (L >= 1) { T.tube([[-0.5, a, z], [0.5, a, z]], 0.035, ch); T.tube([[-0.5, 1.75, z], [0.5, 1.75, z]], 0.035, ch); } }
    if (L >= 2) for (const [a, b] of [[-2.05, -1.0], [-1.0, 0], [1.0, 0], [2.05, 1.0]]) T.sym([[0.5, 1.16, a], [0.5, 1.74, b]], 0.026, ch); T.sym([[0.5, 1.76, -1.0], [0.56, 1.86, -0.95]], 0.03, ch); T.sym([[0.5, 1.76, 1.0], [0.56, 1.86, 0.95]], 0.03, ch);
    T.box(0.66, 0.46, 0.9, 0, 1.5, 0.52, GUN); T.box(0.5, 0.06, 0.8, 0, 1.3, -0.4, DARK); if (L >= 2) { T.cyl('z', 0.2, 0.7, 0, 1.4, -0.3, STEEL); T.sym([[0.33, 1.6, 0.8], [0.58, 1.5, 0.6], [0.66, 1.3, 0.1], [0.68, 1.26, -0.5]], 0.05, CHROME); }          // moteur, boîte, échappements
    for (const z of [1.6, -1.6]) {
      const d = Math.sign(z); T.cyl('x', 0.12, 1.9, 0, RT, z, GUN); T.cyl('z', 0.25, 0.34, 0, RT, z, GUN, null, L > 1 ? 0.18 : 0.25); T.cyl('z', 0.05, Math.abs(z) - 0.1, 0, 1.08, z / 2 - d * 0.05, STEEL);          // pont, différentiel, arbre de transmission
      for (const s of [1, -1]) T.wheel(s, 1.3, z, RT, 0.8, 0.42, null, tread);
      T.sym([[0.74, 0.86, z], [0.52, 1.16, z - d * 1.25]], 0.042, CHROME); if (L >= 1) T.sym([[0.3, 1.12, z], [0.5, 1.7, z - d * 1.1]], 0.036, CHROME);          // quatre bras par pont
      for (const q of L >= 2 ? [0.17, -0.17] : [0]) { const a = [0.68, 0.98, z + q], b = [0.52, 1.92, z + q * 0.7 - d * 0.12]; for (const s of [1, -1]) { const p = (t) => [s * K.sp(a[0], b[0], t), K.sp(a[1], b[1], t), K.sp(a[2], b[2], t)]; T.tube([p(0), p(1)], 0.032, CHROME); T.tube([p(0.42), p(1)], 0.06, YEL); if (L >= 3) T.tube([p(0.9), p(0.96)], 0.068, DARK); } } T.sym([[0.5, 1.76, z - d * 0.12], [0.52, 1.94, z - d * 0.12]], 0.035, ch);
    }
    if (L >= 1) { T.sym([[0.5, 1.2, 2.1], [0.5, 1.5, 2.2], [0.5, 1.78, 2.05]], 0.04, ch); T.tube([[-0.5, 1.5, 2.2], [0.5, 1.5, 2.2]], 0.04, ch); T.sym([[0.5, 1.2, -2.1], [0.5, 1.5, -2.2], [0.5, 1.78, -2.05]], 0.04, ch); T.tube([[-0.5, 1.5, -2.2], [0.5, 1.5, -2.2]], 0.04, ch); }
  }
  const MONSTER = [
    /* Redstone Goliath : le pick-up. Calandre droite, arceau et projecteurs derrière la cabine, moteur soufflé qui sort du capot */
    monster({ z: [-2.34, 2.32], top: [[-2.34, 1.28], [0.3, 1.28], [1.6, 1.26], [2.1, 1.2], [2.32, 1.12]], wid: [[-2.34, 1.04], [-1.6, 1.09], [0, 1.07], [1.6, 1.09], [2.32, 1.0]], cab: [-0.62, -0.5, 0.5, 1.02], yr: 1.98, xr: 0.82, xrR: 0.81, xb: 0.96, q: [0.2, 0.2], head: [0.4, 1.58, 0.06],
      front(K) {
        const { LITE, CHROME, BLACK, DARK } = K.C; mouth(K, rect(-0.5, 0.5, 0.8, 1.04), 5, { one: 1, col: CHROME }); skin(K, 'nose', rect(0.56, 0.92, 0.82, 1.03), DARK, { off: 0.008 }); if (K.L < 2) skin(K, 'nose', rect(0.6, 0.88, 0.87, 0.98), LITE, { off: 0.018 }); else for (const x of [0.65, 0.83]) { lens(K, x, 0.925, 0.075, CHROME, K.face(x, 0.925) + 0.0); lens(K, x, 0.925, 0.056, LITE, K.face(x, 0.925) + 0.014); }
        K.box(2.0, 0.14, 0.1, 0, 0.64, K.z1 + 0.06, CHROME, 2);
      },
      rear(K) { const { BLACK, TAIL, CHROME } = K.C; rearSkin(K, rect(0.82, 1.0, 0.86, 1.18), BLACK, 0.006); rearSkin(K, rect(0.84, 0.98, 0.98, 1.16), TAIL, 0.014); rearSkin(K, rect(0.84, 0.98, 0.88, 0.96), CHROME, 0.014); K.box(1.96, 0.12, 0.1, 0, 0.62, K.z0 - 0.06, CHROME); Fermees.T.gate(K, 0.72, 1.22); },
      trim(K) {
        const { STEEL, CHROME, GUN, BLACK } = K.C, L = K.L; Fermees.T.cabSeam(K); seams(K, [[0.86, 1.1], [0.84, 1.7], [0.78, 2.14], [0, 2.17]], null);
        skin(K, 'deck', rect(0, 0.84, K.z0 + 0.12, K.cb - 0.06), BLACK, { off: 0.012 }); for (const s of [1, -1]) K.tube([[s * 0.8, 1.26, -0.8], [s * 0.78, 1.9, -0.8], [s * 0.7, 2.06, -0.82], [0, 2.08, -0.82]], 0.04, CHROME); for (const s of [1, -1]) K.tube([[s * 0.76, 1.96, -0.8], [s * 0.78, 1.28, -1.7]], 0.036, CHROME);          // arceau de benne
        for (const x of [-0.48, -0.16, 0.16, 0.48]) { K.cyl(0.1, 0.09, x, 2.17, -0.8, GUN, 'z'); if (L >= 1) K.cyl(0.086, 0.02, x, 2.17, -0.75, [1, 0.9, 0.6], 'z'); }
        const y = K.deckY(0, 1.56); K.box(0.42, 0.1, 0.5, 0, y + 0.03, 1.56, STEEL); K.box(0.36, 0.08, 0.32, 0, y + 0.115, 1.54, GUN); if (L >= 2) { for (let i = 0; i < 3; i++) K.box(0.38, 0.012, 0.34, 0, y + 0.09 + i * 0.026, 1.54, STEEL); for (const s of [0.09, -0.09]) K.cyl(0.075, 0.03, s, y + 0.165, 1.6, BLACK, 'y'); }          // compresseur
      } }),
    /* Ironwood Mammouth : le fourgon tôlé. Volume entier jusqu'à la poupe, nez court, rampe de toit */
    monster({ z: [-2.34, 2.28], top: [[-2.34, 1.28], [1.2, 1.28], [1.8, 1.22], [2.28, 1.06]], wid: [[-2.34, 1.06], [-1.6, 1.09], [0, 1.08], [1.6, 1.09], [2.28, 0.96]], cab: [-2.28, -2.18, 0.86, 1.44], yr: 2.02, xr: 0.92, xrR: 0.92, xb: 1.0, q: [1, 1], wall: -0.6, head: [0.42, 1.6, 0.42], bow: [0.1, 0.02], crown: 0.03,
      front(K) {
        const { LITE, CHROME, DARK } = K.C; mouth(K, rect(-0.56, 0.56, 0.74, 0.94), 5, { one: 1, col: CHROME }); { const x = 0.76, y = 0.88, z = K.face(x, y); if (K.L) for (const s of [1, -1]) K.cyl(0.125, 0.05, s * x, y, z, DARK, 'z'); lens(K, x, y, 0.105, CHROME, z + 0.015); lens(K, x, y, 0.088, LITE, z + 0.03); } K.box(1.86, 0.14, 0.1, 0, 0.62, K.z1 + 0.11, CHROME, 2);
      },
      rear(K) { const { BLACK, TAIL, CHROME } = K.C; rearSkin(K, rect(0.86, 1.0, 0.8, 1.2), BLACK, 0.006); rearSkin(K, rect(0.875, 0.985, 0.83, 1.17), TAIL, 0.014); if (K.L >= 1) K.bar([0, 0.6, K.z0 - 0.045], [0, 1.24, K.z0 - 0.045], 0.014, BLACK); K.pair(0.03, 0.14, 0.03, 0.08, 1.0, K.z0 - 0.05, CHROME); K.box(1.96, 0.12, 0.1, 0, 0.62, K.z0 - 0.06, CHROME); },
      trim(K) {
        const { CHROME, GUN, BLACK, DARK } = K.C, L = K.L; K.bar([0, K.yC, K.cb - 0.05], [0, K.YR(K.rb), K.rb - 0.02], 0.09, K.body); Fermees.T.seams(K, [[0.78, 1.5], [0.74, 1.9], [0.64, 2.12], [0, 2.15]], null); for (const s of [1, -1]) { K.bar([s * (K.side(-1.0, 0.9) + 0.002), 0.98, -0.62], [s * (K.side(-1.6, 1.0) + 0.002), 0.98, -2.2], 0.02, DARK); }          // rail de porte coulissante
        const z = K.rf - 0.12, y = K.roofY(0, z) + 0.12; K.bar([-0.72, y - 0.1, z], [0.72, y - 0.1, z], 0.05, GUN); for (const x of [-0.58, -0.2, 0.2, 0.58]) { K.cyl(0.095, 0.09, x, y - 0.0, z, GUN, 'z'); if (L >= 1) K.cyl(0.08, 0.02, x, y, z + 0.05, [1, 0.9, 0.6], 'z'); }
        if (L >= 1) for (const s of [1, -1]) { K.bar([s * 0.74, 2.12, 0.1], [s * 0.74, 2.12, -2.0], 0.036, CHROME); for (const q of [0, -0.95, -1.9]) K.bar([s * 0.74, K.roofY(0.74, q) - 0.01, q], [s * 0.74, 2.11, q], 0.036, CHROME); }          // galerie
      } })
  ];
  Object.assign(Fermees.ALL, { rx: RX, late: LATE, legends: LEGENDS, derby: DERBY, monster: MONSTER });
  Object.assign(Fermees.T, { rx, rxCommon, rxWing, valance });          // pour les rallycross d'époque (05xa-epoques-fermees.js)
  return { RX, LATE, LEGENDS, DERBY, MONSTER };
})();

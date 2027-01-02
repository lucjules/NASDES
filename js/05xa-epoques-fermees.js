'use strict';
/* =====================================================================
   5xa. VOITURES FERMÉES D'ÉPOQUE (docs/VOITURES.md) : stock-cars, prototypes d'endurance et rallycross des générations passées,
   ou à venir, de la liste EPOQUES (05y-epoques.js). Coque creuse commune (05t-stockcar.js) et outils des autres voitures fermées.
   Une entrée de ERA_BODIES :
     id    époque · name, desc : la voiture (noms inventés) · S : ses formes (réglages : voir shell, 05t-stockcar.js)
     lamp  phares, la nuit · brake : feux stop (05-car.js) · eng : place du moteur (fumée) · decal : place des numéros (05c-bodies.js)
   Plusieurs entrées par époque : une écurie garde toujours la même (Modeles.ofTeam).
   ===================================================================== */
const ERA_BODIES = (() => {
  const { skin, rect, lens, mouth, almond, roundLamp, splitter, diffuser, swan, seams, vents, rearSkin, pipes, sidePipe, lip, rearDoor, fin, wall, round, bumper, strip, scoop, row, endu, vint, rx, rxCommon, rxWing, valance } = Fermees.T;
  const WARM = [1, 0.95, 0.7], AMBER = [1, 0.55, 0.12], BLUE = [0.2, 0.55, 1], RED = [0.72, 0.09, 0.12];

  /* ---------- outils communs ---------- */
  /* becquet de stock-car : une lame inclinée au bout de la malle, jambes de force et petites joues */
  const blade = (K, w, h, ang, clear) => {
    const z = K.z0 + 0.04, y = K.deckY(0.4, z), { DARK } = K.C; K.B.addGeo(new THREE.BoxGeometry(w, h, 0.016, K.L >= 3 ? 8 : 1, 1, 1).rotateX(-ang), new THREE.Matrix4().makeTranslation(0, y + h * 0.42, z - 0.02), () => K.acc, 0, 1);
    if (K.L >= 1) for (const x of [-0.6, -0.2, 0.2, 0.6]) K.bar([x * w / 1.6, K.deckY(Math.abs(x), z + 0.19) - 0.01, z + 0.19], [x * w / 1.6, y + h * 0.62, z + 0.012], 0.016, DARK, 1); if (clear) K.pair(0.014, h * 0.8, 0.17, w / 2, y + h * 0.3, z + 0.06, K.acc, 1);
  };
  /* attaches de capot et de malle */
  const pins = (K, list) => { if (K.L >= 2) for (const [x, z] of list) for (const s of x ? [1, -1] : [1]) K.cyl(0.022, 0.014, s * x, K.deckY(x, z) + 0.006, z, K.C.CHROME, 'y', 10); };
  /* volets couchés sur le toit et la jupe d'une stock-car récente */
  const flaps = (K) => { if (K.L >= 2) for (const s of [1, -1]) { const z = K.rb + 0.24; K.box(0.36, 0.01, 0.22, s * 0.24, K.roofY(0.24, z) + 0.004, z, K.C.DARK); K.bar([s * (K.XR(K.rf) - 0.09), K.roofY(K.XR(K.rf) - 0.09, K.rf - 0.1) + 0.01, K.rf - 0.1], [s * (K.XR(K.rb) - 0.09), K.roofY(K.XR(K.rb) - 0.09, K.rb + 0.1) + 0.01, K.rb + 0.1], 0.018, K.C.DARK); } };
  /* phare rectangulaire : boîtier, glaces */
  const sealed = (K, x, y, w, h, n) => { const { BLACK, CHROME } = K.C; skin(K, 'nose', rect(x - w / 2 - 0.012, x + w / 2 + 0.012, y - h / 2 - 0.012, y + h / 2 + 0.012), CHROME, { off: 0.013 }); for (let i = 0; i < n; i++) { const a = x - w / 2 + w * i / n, b = a + w / n; skin(K, 'nose', rect(a + 0.006, b - 0.006, y - h / 2, y + h / 2), K.L >= 2 ? BLACK : WARM, { off: 0.018 }); if (K.L >= 2) skin(K, 'nose', rect(a + 0.014, b - 0.014, y - h / 2 + 0.008, y + h / 2 - 0.008), WARM, { off: 0.024 }); } };
  /* pare-chocs moulé à la couleur de la caisse : un jonc noir qui le souligne */
  const moulded = (K, y) => { if (K.L >= 1) { skin(K, 'nose', rect(-0.8, 0.8, y - 0.01, y + 0.01), K.C.BLACK, { one: 1 }); rearSkin(K, rect(-0.86, 0.86, y - 0.01, y + 0.01), K.C.BLACK, 0.006, 1); } };
  /* capot moteur à lamelles : la lunette d'un prototype des années 70 */
  const slats = (K, n, t0, t1) => { if (K.L < 1) return; if (K.L < 3) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const t = K.sp(t0, t1, i / Math.max(1, n - 1)), [x, y, z] = K.back(t); K.box(x * 1.5, 0.014, 0.075, 0, y + 0.022 + 0.02 * t, z, K.C.DARK, 0, 0.16); } };
  /* glace d'un phare caréné dans l'aile, et ses deux projecteurs */
  const cowled = (K, q, x, y, r, col) => { const { BLACK, CHROME } = K.C; skin(K, 'nose', q, BLACK, { off: 0.015 }); for (const [a, b] of x.map((v, i) => [v, y[i]])) { if (K.L >= 2) lens(K, a, b, r * 1.25, CHROME, K.face(a, b) - r * 0.25); lens(K, a, b, r, col, K.face(a, b) + r * 0.05); } };
  /* carénage de roue arrière : la tôle descend devant la roue */
  const spats = (K, a, y0) => { const n = [4, 6, 8, 14, 18][K.L]; for (const s of [1, -1]) { const R = []; for (let i = 0; i <= n; i++) { const z = K.sp(a.z - a.ra + 0.004, a.z + a.ra - 0.004, i / n), h = a.r + Math.sqrt(Math.max(0, a.ra * a.ra - (z - a.z) ** 2)); R.push([0, 0.5, 1].map((t) => { const y = K.sp(y0, Math.max(y0 + 0.01, h), t); return [s * (K.side(z, y) + 0.004), y, z]; })); } K.grid(R, (x, y, z) => K.paint(x, y, z, 1, 0, 0), () => [s, 0, 0], 1); if (K.L >= 2) for (let i = 0; i < n; i++) K.bar(R[i][2], R[i + 1][2], 0.008, K.C.BLACK); } };
  /* antenne et coupe-circuit, bouchons de réservoir */
  const caps = (K, x, z) => { const { CHROME, BLACK } = K.C; if (K.L >= 2) for (const s of [1, -1]) { K.cyl(0.06, 0.016, s * x, K.deckY(x, z) + 0.006, z, CHROME, 'y', 16); K.cyl(0.035, 0.012, s * x, K.deckY(x, z) + 0.018, z, BLACK, 'y', 12); } };

  /* ================================================================== STOCK-CAR */
  /* ---------- sk70, 1969-1970 : de vraies voitures de route, et la guerre de l'aérodynamique ---------- */
  const old = (o) => vint(Object.assign({ fan: 2, ax: [[1.5, 0.805, 0.34, 0.29], [-1.47, 0.805, 0.34, 0.29]] }, o));
  const FAUCON = old({ z: [-2.56, 2.7], top: [[-2.56, 0.85], [-1.47, 0.93], [0.3, 0.88], [1.3, 0.87], [1.8, 0.77], [2.25, 0.6], [2.7, 0.4]], wid: [[-2.56, 0.88], [-1.47, 0.96], [0, 0.935], [1.5, 0.945], [2.02, 0.85], [2.7, 0.5]], cab: [-2.02, -0.98, -0.08, 0.6], yr: 1.33, yrR: 1.31, xr: 0.64, xrR: 0.58, xb: 0.8, xbR: 0.68, q: [0.5, 0.42], arch: 0.02, bg: [0.06, 1], head: [0.35, 1.03, -0.6], bow: [0.06, 0.05],
    front(K) {
      const { BLACK, DARK } = K.C; mouth(K, [[-0.32, 0.25], [0.32, 0.25], [0.3, 0.31], [-0.3, 0.31]], 2, { one: 1 }); K.box(1.0, 0.024, 0.36, 0, 0.2, K.z1 - 0.12, DARK, 2); if (K.L >= 1) for (const s of [1, -1]) K.bar([s * 0.3, 0.3, K.z1 - 0.02], [s * 0.3, 0.205, K.z1 + 0.04], 0.014, DARK, 2);
      skin(K, 'deck', [[0.22, 2.1], [0.62, 2.1], [0.6, 2.3], [0.22, 2.32]], K.acc, { off: 0.005 }); if (K.L >= 2) for (const z of [2.12, 2.3]) K.pair(0.37, 0.008, 0.01, 0.41, K.deckY(0.41, z) + 0.006, z, BLACK);          // trappes des phares, collées pour la course
    },
    rear(K) {
      const { BLACK, CHROME, TAIL } = K.C; rearSkin(K, rect(-0.84, 0.84, 0.55, 0.74), BLACK, 0.006, 1); rearSkin(K, rect(0.36, 0.8, 0.585, 0.705), TAIL, 0.014); if (K.L >= 1) for (const x of [0.5, 0.65]) rearSkin(K, rect(x - 0.008, x + 0.008, 0.585, 0.705), CHROME, 0.02); bumper(K, 1.82, 0.12, 0.42, -1, CHROME);
      const c = K.acc, x = 0.83, zb = -2.2, yb = K.deckY(x - 0.08, zb), top = 1.62; for (const s of [1, -1]) { const h = top - yb + 0.06, g = new THREE.BoxGeometry(0.06, h, 0.5, 1, 5, 1); deform(g, (p) => { const k = p.y / h + 0.5; p.z = p.z * (1 - 0.36 * k) - 0.1 * k; p.x *= 1 - 0.3 * k; }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(s * x, yb - 0.06 + h / 2, zb), () => c, 0, 1); }
      if (K.L < 1) K.box(1.72, 0.05, 0.36, 0, top, zb - 0.12, c, 1); else CarFinish.wing(K.B, 1.74, 0.36, 0.055, 0, top, zb - 0.12, 0.1, c, 1);
    },
    trim(K) {
      const { BLACK } = K.C; sidePipe(K, -0.72, 0.235); seams(K, [[0.7, 0.76], [0.7, 1.3], [0.62, 1.86], [0, 1.9]], [[0.56, -2.08], [0.58, -2.4], [0, -2.42]]); pins(K, [[0.5, 1.78], [0.45, -2.34]]); strip(K, 0.5, 0.012, K.acc);
      for (const s of [1, -1]) { const x = 0.7, z = 1.46, y = K.deckY(x, z), g = CarFinish.rbox(0.24, 0.1, 0.42, 0.035); deform(g, (p) => { if (p.y > 0) p.y -= 0.06 * clamp(p.z / 0.42 + 0.5, 0, 1); }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(s * x, y + 0.015, z), () => K.body, 0); K.box(0.19, 0.05, 0.012, s * x, y + 0.025, z - 0.21, BLACK); }          // bosses au-dessus des roues
      skin(K, 'side', [[-1.96, 0.3], [-1.86, 0.3], [-1.92, K.top(-1.9) - 0.08], [-2.06, K.top(-2.05) - 0.08]], K.acc);          // bande de la poupe
    } });
  const MUSTANG = old({ z: [-2.5, 2.52], top: [[-2.5, 0.86], [-1.9, 0.93], [-1.4, 0.955], [-0.6, 0.9], [0.4, 0.9], [1.5, 0.9], [2.1, 0.86], [2.52, 0.78]], cen: [[-2.5, 0.85], [-1.4, 0.92], [0.5, 0.92], [1.5, 0.9], [2.52, 0.76]], hx: [0.5, 0.2], wid: [[-2.5, 0.9], [-1.47, 0.96], [-0.2, 0.925], [1.5, 0.95], [2.52, 0.9]], cab: [-2.24, -0.86, -0.1, 0.56], yr: 1.31, yrR: 1.27, xr: 0.65, xrR: 0.6, xb: 0.81, xbR: 0.72, q: [0.6, 0.5], arch: 0.03, bg: [0.24, 1], head: [0.35, 1.02, -0.62], bow: [0.05, 0.03],
    front(K) {
      const { BLACK, CHROME, GUN } = K.C; skin(K, 'nose', rect(-0.84, 0.84, 0.48, 0.69), CHROME, { one: 1 }); mouth(K, [[-0.81, 0.5], [0.81, 0.5], [0.81, 0.67], [-0.81, 0.67]], 6, { one: 1, off: 0.014, col: GUN }); for (const x of [0.52, 0.71]) round(K, x, 0.585, 0.066, WARM); if (K.L >= 2) K.box(0.1, 0.1, 0.02, 0, 0.585, K.z1 + 0.075, K.acc);
      bumper(K, 1.84, 0.11, 0.42, 1, CHROME, 2, 0.44); K.box(1.5, 0.12, 0.03, 0, 0.27, K.z1 - 0.05, BLACK, 2);
    },
    rear(K) {
      const { BLACK, CHROME, TAIL } = K.C; rearSkin(K, rect(-0.84, 0.84, 0.55, 0.73), BLACK, 0.006, 1); for (const x of [0.36, 0.52, 0.68]) rearSkin(K, rect(x - 0.05, x + 0.05, 0.565, 0.715), TAIL, 0.014); bumper(K, 1.84, 0.12, 0.42, -1, CHROME, 0, 0.36); blade(K, 1.56, 0.1, 0.5);
    },
    trim(K) {
      const { BLACK, CHROME } = K.C; sidePipe(K, -0.72, 0.235); seams(K, [[0.7, 0.74], [0.7, 1.4], [0.64, 2.24], [0, 2.28]], [[0.58, -2.28], [0.58, -2.42], [0, -2.43]]); pins(K, [[0.45, 2.12]]); strip(K, 0.42, 0.012, CHROME);
      const z = 1.12, y = K.deckY(0, z), g = CarFinish.rbox(0.62, 0.1, 0.62, 0.035); deform(g, (p) => { if (p.y > 0) p.y -= 0.055 * clamp(0.5 - p.z / 0.62, 0, 1); }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(0, y + 0.02, z), () => K.acc, 0); K.box(0.52, 0.05, 0.012, 0, y + 0.036, z + 0.314, BLACK);          // prise d'air du gros V8
      skin(K, 'side', [[-0.86, 0.6], [-0.7, 0.56], [-0.74, 0.78], [-0.9, 0.8]], BLACK); if (K.L >= 1) for (let i = 0; i < 4; i++) { const [x, yy, zz] = K.back(0.42 + i * 0.13); K.box(x * 1.62, 0.014, 0.07, 0, yy + 0.02 + 0.012 * i, zz, BLACK, 0, 0.1); }          // persienne sur la lunette
    } });

  /* ---------- sk87, fin des années 80 : des berlines carrées et le plus gros V8 libre ---------- */
  const box87 = (o) => Object.assign({ fan: 2, ax: [[1.4, 0.785, 0.335, 0.29], [-1.39, 0.785, 0.335, 0.29]], gap: 0.075, y0: 0.19, up: 0.18, wm: 0.955, fl: [0.018, 0.5], xi: 0.56, mid: 0.56, zd: 0.82, bow: [0.06, 0.03], spk: 5, crown: 0.03, wbow: 0.06, xm: 0.93, tum: 0.03 }, o);
  const REGENT = box87({ z: [-2.46, 2.46], top: [[-2.46, 0.95], [-1.4, 0.955], [0.4, 0.93], [1.5, 0.91], [2.3, 0.88], [2.46, 0.83]], wid: [[-2.46, 0.915], [-1.4, 0.935], [1.4, 0.935], [2.46, 0.9]], cab: [-1.36, -1.08, -0.02, 0.42], yr: 1.4, yrR: 1.4, xr: 0.73, xrR: 0.72, xb: 0.82, xbR: 0.81, q: [0.5, 0.6], head: [0.36, 1.08, -0.5], tum: 0.015, crown: 0.015, bow: [0.02, 0.015],
    front(K) {
      const { BLACK, CHROME } = K.C; const z = K.z1 + 0.05; mouth(K, [[-0.36, 0.5], [0.36, 0.5], [0.34, 0.69], [-0.34, 0.69]], 2, { one: 1 }); if (K.L >= 1) for (let i = -5; i <= 5; i++) K.box(0.01, 0.18, 0.012, i * 0.062, 0.595, K.face(Math.abs(i) * 0.062, 0.595) + 0.014, CHROME); if (K.L >= 2) K.box(0.03, 0.2, 0.02, 0, 0.6, K.face(0, 0.6) + 0.02, K.acc);
      sealed(K, 0.6, 0.6, 0.36, 0.11, 2); moulded(K, 0.46); mouth(K, [[-0.5, 0.27], [0.5, 0.27], [0.46, 0.39], [-0.46, 0.39]], 4, { one: 1 }); K.box(1.66, 0.12, 0.03, 0, 0.17, K.z1 - 0.06, BLACK, 2); K.box(1.68, 0.02, 0.18, 0, 0.115, K.z1 - 0.02, K.C.DARK, 2);
    },
    rear(K) {
      const { BLACK, TAIL, CHROME } = K.C; rearSkin(K, rect(-0.84, 0.84, 0.6, 0.79), BLACK, 0.006, 1); rearSkin(K, rect(0.44, 0.82, 0.62, 0.77), TAIL, 0.014); if (K.L >= 1) for (const y of [0.67, 0.72]) rearSkin(K, rect(0.44, 0.82, y - 0.005, y + 0.005), CHROME, 0.02); blade(K, 1.56, 0.13, 0.42, 1); pipesUnder(K);
    },
    trim(K) { const { BLACK } = K.C; seams(K, [[0.72, 0.84], [0.7, 1.4], [0.66, 2.16], [0, 2.2]], [[0.7, -1.44], [0.7, -2.36], [0, -2.38]]); pins(K, [[0.4, 2.08], [0.2, 2.1], [0.4, -2.3]]); vents(K, 0.2, 0.52, 0.86, 2, 0.07); strip(K, 0.52, 0.014, BLACK); if (K.L >= 1) K.bar([-(K.side(-1.0, 0.8) + 0.004), 0.8, -1.02], [-(K.side(-1.0, 0.8) + 0.004), 0.8, -0.9], 0.07, BLACK); } });
  const ZEPHYR = box87({ z: [-2.44, 2.48], top: [[-2.44, 0.9], [-1.4, 0.93], [0.4, 0.9], [1.4, 0.83], [2.0, 0.72], [2.48, 0.56]], wid: [[-2.44, 0.86], [-1.4, 0.925], [0, 0.915], [1.4, 0.92], [2.0, 0.89], [2.48, 0.78]], cab: [-1.98, -0.94, 0.06, 0.8], yr: 1.29, yrR: 1.27, xr: 0.66, xrR: 0.6, xb: 0.8, xbR: 0.7, q: [0.36, 0.3], arch: 0.025, bow: [0.13, 0.05], crown: 0.045, tum: 0.05, head: [0.34, 1.01, -0.4],
    front(K) {
      const { BLACK } = K.C; skin(K, 'nose', [[0.4, 0.55], [0.74, 0.55], [0.75, 0.66], [0.42, 0.64]], BLACK, { off: 0.007 }); skin(K, 'nose', [[0.42, 0.562], [0.64, 0.562], [0.64, 0.64], [0.44, 0.63]], WARM, { off: 0.014 }); skin(K, 'nose', [[0.655, 0.562], [0.73, 0.562], [0.74, 0.648], [0.655, 0.642]], AMBER, { off: 0.014 }); mouth(K, [[-0.3, 0.5], [0.3, 0.5], [0.3, 0.55], [-0.3, 0.55]], 2, { one: 1 });
      moulded(K, 0.45); mouth(K, [[-0.56, 0.25], [0.56, 0.25], [0.5, 0.39], [-0.5, 0.39]], 5, { one: 1 }); K.box(1.56, 0.12, 0.03, 0, 0.17, K.z1 - 0.06, BLACK, 2); K.box(1.58, 0.02, 0.18, 0, 0.115, K.z1 - 0.02, K.C.DARK, 2);
    },
    rear(K) { const { BLACK, TAIL } = K.C; row(K, -0.82, 0.82, 0.68, 0.14, BLACK, 0.006, 1); rearSkin(K, rect(0.12, 0.8, 0.63, 0.73), TAIL, 0.014); if (K.L >= 1) K.box(0.16, 0.07, 0.02, 0, 0.68, K.z0 - 0.1, K.C.CHROME); blade(K, 1.5, 0.12, 0.5, 1); pipesUnder(K); },
    trim(K) { const { BLACK } = K.C; seams(K, [[0.72, 0.98], [0.68, 1.5], [0.58, 2.02], [0, 2.06]], [[0.62, -2.04], [0.62, -2.34], [0, -2.36]]); pins(K, [[0.4, 1.92], [0.4, -2.28]]); vents(K, 0.2, 0.5, 1.02, 2, 0.07); strip(K, 0.44, 0.02, BLACK); } });
  /* échappements sous les portières, du côté gauche */
  function pipesUnder(K) { sidePipe(K, -0.68, 0.2); }

  /* ---------- sk03, début des années 2000 : des coques toutes rondes, phares en autocollants ---------- */
  const smooth03 = (o) => Object.assign({ fan: 2, ax: [[1.4, 0.785, 0.335, 0.29], [-1.39, 0.785, 0.335, 0.29]], gap: 0.07, y0: 0.17, up: 0.2, wm: 0.955, fl: [0.02, 0.52], xi: 0.56, mid: 0.54, zd: 0.88, bow: [0.16, 0.05], spk: 5, crown: 0.055, wbow: 0.1, xm: 0.92, tum: 0.055 }, o);
  const nose03 = (K, grille, lampQ, dayQ) => {
    const { BLACK, LITE, GUN, DARK } = K.C; mouth(K, grille, 3, { one: 1 }); skin(K, 'nose', lampQ, GUN, { off: 0.006 }); skin(K, 'nose', dayQ, LITE, { off: 0.012 }); if (K.L >= 2) { const [a, b] = [K.sp(dayQ[0][0], dayQ[1][0], 0.35), K.sp(dayQ[0][0], dayQ[1][0], 0.72)], y = (dayQ[0][1] + dayQ[2][1]) / 2; for (const x of [a, b]) skin(K, 'nose', rect(x - 0.024, x + 0.024, y - 0.024, y + 0.024), BLACK, { off: 0.018, n: 1 }); }          // phares peints
    mouth(K, [[-0.5, 0.22], [0.5, 0.22], [0.42, 0.36], [-0.42, 0.36]], 5, { one: 1 }); for (const s of [1]) skin(K, 'nose', rect(0.6, 0.7, 0.24, 0.34), BLACK); K.box(1.56, 0.1, 0.03, 0, 0.15, K.z1 - 0.06, BLACK, 2); K.box(1.6, 0.02, 0.2, 0, 0.1, K.z1 - 0.02, DARK, 2);
  };
  const trim03 = (K) => { const { BLACK } = K.C; flaps(K); pins(K, [[0.36, 2.0], [0.16, 2.02], [0.36, -2.28]]); vents(K, 0.24, 0.5, 1.06, 2, 0.06); K.bar([-(K.side(-0.98, 0.78) + 0.004), 0.78, -1.02], [-(K.side(-0.98, 0.78) + 0.004), 0.78, -0.9], 0.07, BLACK); if (K.L >= 1) for (const x of [-0.2, 0.2]) K.bar([K.back(0.04)[0] * x * 2, K.back(0.04)[1] + 0.035, K.back(0.04)[2]], [K.back(0.96)[0] * x * 2, K.back(0.96)[1] + 0.03, K.back(0.96)[2]], 0.014, BLACK); };          // baguettes de la lunette
  const COMETE = smooth03({ z: [-2.46, 2.46], top: [[-2.46, 0.97], [-1.9, 1.0], [-1.4, 0.98], [0.4, 0.88], [1.4, 0.79], [2.0, 0.64], [2.46, 0.44]], wid: [[-2.46, 0.8], [-1.4, 0.93], [0, 0.915], [1.4, 0.925], [2.0, 0.86], [2.46, 0.68]], cab: [-2.2, -0.72, 0.0, 1.06], yr: 1.31, yrR: 1.29, crown: 0.07, xr: 0.62, xrR: 0.56, xb: 0.8, xbR: 0.62, q: [0.34, 0.26], arch: 0.055, bow: [0.24, 0.08], head: [0.34, 1.0, -0.36],
    front(K) { nose03(K, [[-0.3, 0.38], [0.3, 0.38], [0.24, 0.43], [-0.24, 0.43]], [[0.36, 0.42], [0.68, 0.45], [0.74, 0.63], [0.44, 0.55]], [[0.39, 0.44], [0.66, 0.465], [0.71, 0.6], [0.46, 0.535]]); },
    rear(K) { const { TAIL, BLACK, GUN } = K.C; rearSkin(K, [[0.36, 0.66], [0.8, 0.64], [0.8, 0.8], [0.4, 0.78]], GUN, 0.006); rearSkin(K, [[0.4, 0.675], [0.78, 0.66], [0.78, 0.785], [0.43, 0.765]], TAIL, 0.013); rearSkin(K, rect(-0.52, 0.52, 0.38, 0.46), BLACK, 0.006, 1); blade(K, 1.5, 0.17, 0.62, 1); pipesUnder(K); },
    trim(K) { seams(K, [[0.72, 1.2], [0.66, 1.6], [0.5, 2.04], [0, 2.08]], [[0.56, -2.24], [0.56, -2.38], [0, -2.4]]); trim03(K); } });
  const VAILLANT = smooth03({ z: [-2.46, 2.44], top: [[-2.46, 0.95], [-1.4, 0.96], [0.4, 0.89], [1.4, 0.83], [2.1, 0.75], [2.44, 0.64]], wid: [[-2.46, 0.87], [-1.4, 0.93], [0, 0.915], [1.4, 0.925], [2.1, 0.88], [2.44, 0.78]], cab: [-1.88, -0.9, 0.1, 0.88], yr: 1.318, yrR: 1.29, xr: 0.65, xrR: 0.6, xb: 0.8, xbR: 0.7, q: [0.46, 0.4], arch: 0.02, bow: [0.12, 0.04], head: [0.34, 1.02, -0.38],
    front(K) { nose03(K, [[-0.34, 0.46], [0.34, 0.46], [0.38, 0.61], [-0.38, 0.61]], [[0.46, 0.55], [0.76, 0.56], [0.76, 0.7], [0.48, 0.68]], [[0.48, 0.565], [0.74, 0.575], [0.74, 0.685], [0.5, 0.665]]); if (K.L >= 1) for (const s of [1, -1]) K.bar([s * 0.02, 0.535, K.face(0.02, 0.535) + 0.016], [s * 0.33, 0.535, K.face(0.33, 0.535) + 0.016], 0.022, K.C.CHROME); },
    rear(K) { const { TAIL, BLACK, GUN } = K.C; rearSkin(K, rect(0.56, 0.84, 0.6, 0.84), GUN, 0.006); rearSkin(K, rect(0.58, 0.82, 0.68, 0.82), TAIL, 0.013); rearSkin(K, rect(0.58, 0.82, 0.62, 0.665), K.C.LITE, 0.013); rearSkin(K, rect(-0.52, 0.52, 0.38, 0.46), BLACK, 0.006, 1); blade(K, 1.52, 0.17, 0.62, 1); pipesUnder(K); },
    trim(K) { seams(K, [[0.74, 1.02], [0.68, 1.6], [0.6, 2.1], [0, 2.14]], [[0.64, -1.96], [0.64, -2.36], [0, -2.38]]); trim03(K); } });

  /* ================================================================== ENDURANCE
     Quatre générations qui se reconnaissent de loin, à la silhouette seule :
     en70 : petites et rondes, pastilles blanches, moteur à l'air ; l'une fermée à la poupe relevée, l'autre sans toit ;
     en88 : longues et lisses, roues arrière cachées, flasques pleines, l'arrière qui n'en finit pas ;
     en14 : le nez détaché, suspendu entre deux ailes séparées, une cabine étroite et une dérive jusqu'à l'aileron ;
     en23 : larges et basses, les voitures d'aujourd'hui (05w-endurance.js). */
  /* pastille ronde des numéros */
  const WHITE = [0.94, 0.94, 0.92], roundel = (K, on, a, b, r) => {
    const n = [8, 12, 18, 28, 36][K.L], m = K.L >= 2 ? 3 : 1; for (const s of on === 'deck' ? [1] : [1, -1]) { const P = []; for (let i = 0; i <= n; i++) { const t = i / n * TAU, o = []; for (let j = 0; j <= m; j++) { const u = a + r * j / m * Math.cos(t), v = b + r * j / m * Math.sin(t); o.push(on === 'deck' ? [u, K.deckY(Math.abs(u), v) + 0.009, v] : [s * (K.side(u, v) + 0.009), v, u]); } P.push(o); } K.grid(P, WHITE, on === 'deck' ? () => [0, 1, 0] : () => [s, 0, 0], 0); }
  };
  /* trompettes d'admission, une rangée de chaque côté ; f(z) : hauteur du capot */
  const stacks = (K, x, z0, dz, n, f) => { const { CHROME, BLACK, GUN } = K.C, m = K.L >= 3 ? 14 : 8; if (K.L < 1) { K.box(2 * x + 0.1, 0.1, dz * n, 0, f(z0) + 0.04, z0 - dz * (n - 1) / 2, CHROME); return; } K.box(2 * x - 0.02, 0.05, dz * n, 0, f(z0 - dz * n / 2) + 0.01, z0 - dz * (n - 1) / 2, GUN); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const z = z0 - i * dz, y = f(z); K.cyl(0.028, 0.12, s * x, y + 0.045, z, CHROME, 'y', m, 0.043); K.cyl(0.036, 0.008, s * x, y + 0.104, z, BLACK, 'y', m); } };
  /* pots d'échappement droits */
  const zorst = (K, L, y, r) => { const { STEEL, BLACK } = K.C, m = K.L >= 3 ? 18 : 8; if (K.L >= 1) for (const s of [1, -1]) for (const x of L) { K.cyl(r, 0.26, s * x, y, K.z0 - 0.07, STEEL, 'z', m, r * 1.25); K.cyl(r * 0.88, 0.01, s * x, y, K.z0 - 0.202, BLACK, 'z', m); } };

  /* ---------- en70, vers 1970 : petites et rondes, sans appui, le douze cylindres dans le dos ---------- */
  const low70 = (o) => endu(Object.assign({ ax: [[1.15, 0.8, 0.3, 0.27], [-1.15, 0.755, 0.33, 0.37]], hd: 1, gap: 0.045, y0: 0.1, up: 0.2, wm: 0.985, spk: 5, xi: 0.55, hx: [0.3, 0.3], bow: [0.22, 0.06], zd: 0.62, zm: 0.3, xm: 0.78, ym: 0.13, reach: 0.56, hs: 0.84, pr: 0.8, crown: 0.05, arch: 0.05, wbow: 0.14, pin: 0 }, o));
  const trim70 = (K) => { const { BLACK, CHROME } = K.C; caps(K, 0.7, 0.42); vents(K, 0.68, 0.86, 1.2, 4, 0.045); if (K.L >= 2) for (const s of [1, -1]) { K.bar([s * (K.side(0, 0.56) + 0.004), 0.56, -0.24], [s * (K.side(0, 0.56) + 0.004), 0.56, -0.12], 0.018, CHROME); for (const z of [1.62, -1.72]) K.cyl(0.018, 0.012, s * 0.34, K.deckY(0.34, z) + 0.004, z, CHROME, 'y', 10); } skin(K, 'side', [[-0.6, 0.3], [-0.34, 0.26], [-0.38, 0.5], [-0.58, 0.55]], BLACK); };
  const ZWOLF = low70({ z: [-1.95, 1.9], fl: [0.03, 0.42], top: [[-1.95, 0.93], [-1.72, 0.87], [-1.2, 0.8], [-0.62, 0.64], [0.1, 0.53], [0.6, 0.58], [1.12, 0.76], [1.5, 0.66], [1.9, 0.3]], cen: [[-1.95, 0.92], [-1.68, 0.8], [-1.25, 0.7], [-0.6, 0.62], [0.3, 0.52], [0.9, 0.43], [1.4, 0.32], [1.9, 0.2]], wid: [[-1.95, 0.92], [-1.15, 0.955], [-0.3, 0.88], [0.5, 0.86], [1.15, 0.95], [1.6, 0.86], [1.9, 0.62]], cab: [-1.32, -0.3, 0.2, 0.84], yr: 0.95, yrR: 0.93, xr: 0.36, xrR: 0.32, xb: 0.62, xbR: 0.42, head: [0.18, 0.75, -0.1], mid: 0.4,
    front(K) {
      const { BLACK } = K.C; cowled(K, [[0.46, 0.4], [0.74, 0.38], [0.78, 0.56], [0.54, 0.56]], [0.56, 0.68], [0.47, 0.46], 0.052, WARM); mouth(K, [[-0.26, 0.14], [0.26, 0.14], [0.22, 0.19], [-0.22, 0.19]], 2, { one: 1 }); if (K.L >= 1) skin(K, 'nose', rect(0.4, 0.5, 0.25, 0.29), AMBER, { off: 0.01 }); K.box(1.1, 0.02, 0.2, 0, 0.1, K.z1 - 0.08, K.C.DARK, 2);
    },
    rear(K) {
      const { BLACK, TAIL, GUN } = K.C; row(K, -0.84, 0.84, 0.5, 0.28, BLACK, 0.006, 1); for (const x of [0.58, 0.74]) lens(K, x, 0.57, 0.056, TAIL, K.z0 - 0.05, -1); if (K.L >= 2) for (let i = 0; i < 6; i++) rearSkin(K, rect(-0.46, 0.46, 0.4 + i * 0.04, 0.408 + i * 0.04), GUN, 0.014, 1); zorst(K, [0.22, 0.34], 0.33, 0.05);
      for (const s of [1, -1]) { const x = 0.84, g = new THREE.BoxGeometry(0.02, 0.24, 0.5); deform(g, (p) => { if (p.z > 0 && p.y > 0) p.y -= 0.21; }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(s * x, K.deckY(x, -1.82) + 0.08, -1.78), () => K.acc, 0, 1); }          // deux dérives au bout de la poupe relevée
    },
    trim(K) {
      const { BLACK, GUN, STEEL } = K.C; K.yrB = K.YR(K.rb); wall(K); trim70(K); slats(K, 4, 0.42, 0.9); seams(K, [[0.36, 0.98], [0.34, 1.2], [0.28, 1.5], [0, 1.54]], null); roundel(K, 'deck', 0, 1.24, 0.19);
      roundel(K, 'side', -0.1, 0.355, 0.2);
      if (K.L >= 1) { const z = -1.5, y = K.deckY(0, z) + 0.02, n = K.L >= 3 ? 28 : 12; K.cyl(0.21, 0.07, 0, y, z, K.body, 'y', n); K.cyl(0.18, 0.02, 0, y + 0.03, z, BLACK, 'y', n); K.cyl(0.045, 0.03, 0, y + 0.036, z, GUN, 'y', 12); if (K.L >= 2) for (let i = 0; i < 9; i++) { const a = i * TAU / 9; K.box(0.13, 0.006, 0.026, Math.cos(a) * 0.1, y + 0.044, z + Math.sin(a) * 0.1, STEEL, 0, 0, -a); } }          // la turbine qui refroidit le moteur
    } });
  /* barquette : pas de toit, un saute-vent, l'arceau et le casque en plein air ; le moteur nu derrière */
  const DODICI = low70({ spy: 0.36, z: [-1.98, 1.92], fl: [0.03, 0.42], top: [[-1.98, 0.7], [-1.6, 0.76], [-1.12, 0.79], [-0.5, 0.67], [0.2, 0.58], [0.6, 0.6], [1.12, 0.73], [1.5, 0.62], [1.92, 0.3]], cen: [[-1.98, 0.62], [-1.2, 0.56], [-0.55, 0.62], [0.1, 0.6], [0.6, 0.54], [1, 0.45], [1.5, 0.33], [1.92, 0.21]], hx: [0.4, 0.2], wid: [[-1.98, 0.88], [-1.15, 0.955], [-0.2, 0.92], [0.5, 0.9], [1.15, 0.95], [1.6, 0.9], [1.92, 0.74]], cab: [-0.52, -0.4, 0.24, 0.66], yr: 0.98, yrR: 0.98, xr: 0.5, xrR: 0.5, xb: 0.62, xbR: 0.58, bow: [0.18, 0.03], head: [0.22, 0.76, -0.14], hs: 0.9, mid: 0.38,
    front(K) {
      const { BLACK } = K.C; mouth(K, [[-0.42, 0.14], [0.42, 0.14], [0.38, 0.2], [-0.38, 0.2]], 2, { one: 1 }); cowled(K, [[0.52, 0.37], [0.8, 0.36], [0.82, 0.53], [0.58, 0.52]], [0.62, 0.74], [0.44, 0.44], 0.048, WARM); K.box(1.3, 0.02, 0.2, 0, 0.1, K.z1 - 0.06, K.C.DARK, 2);
      if (K.L >= 1) for (const s of [1, -1]) { const z = 1.62; K.B.addGeo(new THREE.BoxGeometry(0.02, 0.08, 0.32), new THREE.Matrix4().makeTranslation(s * 0.46, K.deckY(0.46, z) + 0.03, z), () => BLACK, 0, 2); }
    },
    rear(K) {
      const { BLACK, TAIL } = K.C; row(K, -0.82, 0.82, 0.48, 0.2, BLACK, 0.006, 1); for (const x of [0.56, 0.7]) lens(K, x, 0.5, 0.05, TAIL, K.z0 - 0.05, -1); zorst(K, [0.1, 0.22], 0.4, 0.046); K.box(1.6, 0.02, 0.2, 0, K.deckY(0.7, -1.9) + 0.05, -1.95, K.acc, 1, 0.3); if (K.L >= 1) K.pair(0.02, 0.1, 0.16, 0.7, K.deckY(0.7, -1.9) + 0.02, -1.92, BLACK, 1);
    },
    trim(K) {
      const { BLACK, STEEL } = K.C; trim70(K); seams(K, [[0.4, 0.82], [0.4, 1.2], [0.34, 1.5], [0, 1.54]], [[0.5, -0.6], [0.52, -1.5], [0, -1.54]]); roundel(K, 'side', -0.02, 0.36, 0.19); roundel(K, 'deck', 0, 1.14, 0.19);
      skin(K, 'deck', rect(0, 0.3, -1.5, -0.66), BLACK, { off: 0.006 }); stacks(K, 0.12, -0.74, 0.12, 6, (z) => K.deckY(0.12, z)); if (K.L >= 1) for (const s of [1, -1]) K.bar([s * 0.26, K.deckY(0.26, -0.7) + 0.03, -0.7], [s * 0.26, K.deckY(0.26, -1.44) + 0.03, -1.44], 0.03, STEEL);          // douze trompettes à l'air libre
    } });

  /* ---------- en88, fin des années 80 : effet de sol et turbo, une goutte d'eau de près de cinq mètres ---------- */
  const grc = (o) => endu(Object.assign({ ax: [[1.4, 0.8, 0.32, 0.3], [-1.4, 0.745, 0.35, 0.34]], gap: 0.045, y0: 0.08, up: 0.22, wm: 0.99, fan: 1, xi: 0.54, hx: [0.5, 0.26], zd: 0.7, zm: 0.34, xm: 0.86, ym: 0.12, reach: 0.58, hs: 0.85, crown: 0.05, arch: 0.05, wbow: 0.18, fl: [0.012, 0.5] }, o));
  /* tunnels : deux grands canaux qui remontent de chaque côté de la boîte */
  const tunnels = (K, y1) => { const { BLACK, DARK } = K.C; for (const s of [1, -1]) { const x0 = s * 0.2, x1 = s * 0.8, z = K.z0; K.grid([[[x0, 0.1, z + 0.8], [x1, 0.1, z + 0.8]], [[x0, 0.16, z + 0.45], [x1, 0.16, z + 0.45]], [[x0, y1, z - 0.02], [x1, y1, z - 0.02]]], BLACK, () => [0, -1, -0.4], 0); for (const x of [x0, x1]) K.box(0.016, y1 - 0.06, 0.5, x, (y1 + 0.08) / 2, z + 0.2, DARK); } K.box(0.3, 0.2, 0.3, 0, 0.26, K.z0 + 0.12, K.C.GUN); };
  const trimC = (K) => { const { BLACK, CHROME } = K.C; K.yrB = K.YR(K.rb); wall(K); spats(K, K.AR, 0.17); vents(K, 0.66, 0.88, K.AF.z + 0.14, 5, 0.05); if (K.L >= 1) K.bar([0.12, K.roofY(0.12, K.rf - 0.2), K.rf - 0.2], [0.12, K.roofY(0.12, K.rf - 0.2) + 0.16, K.rf - 0.26], 0.007, BLACK); if (K.L >= 2) for (const s of [1, -1]) { for (const z of [K.z1 - 0.4, K.z0 + 0.5]) K.cyl(0.02, 0.012, s * 0.4, K.deckY(0.4, z) + 0.005, z, CHROME, 'y', 10); K.cyl(0.05, 0.02, s * (K.side(-1.4, 0.36) + 0.012), 0.36, -1.4, K.C.DARK, 'x', 14); } caps(K, 0.76, 0.3); };
  const KOMET = grc({ z: [-2.655, 2.0], top: [[-2.655, 0.7], [-2.3, 0.77], [-1.4, 0.81], [-0.6, 0.76], [0.2, 0.68], [0.9, 0.72], [1.4, 0.785], [1.78, 0.63], [2.0, 0.32]], cen: [[-2.655, 0.68], [-2.0, 0.75], [-1.2, 0.78], [-0.4, 0.74], [0.5, 0.64], [1.0, 0.54], [1.6, 0.36], [2.0, 0.2]], wid: [[-2.655, 0.86], [-1.4, 0.965], [0, 0.96], [1.4, 0.96], [1.75, 0.93], [2.0, 0.78]], hx: [0.3, 0.2], cab: [-1.62, -0.42, 0.06, 1.06], yr: 1.03, yrR: 1.02, xr: 0.45, xrR: 0.42, xb: 0.74, xbR: 0.5, bow: [0.26, 0.05], head: [0.2, 0.8, -0.16], mid: 0.42, bg: [0.55, 1],
    front(K) { const { BLACK } = K.C; cowled(K, [[0.48, 0.39], [0.76, 0.39], [0.8, 0.54], [0.54, 0.54]], [0.575, 0.695], [0.46, 0.46], 0.05, WARM); mouth(K, [[-0.3, 0.13], [0.3, 0.13], [0.26, 0.19], [-0.26, 0.19]], 2, { one: 1 }); splitter(K, 1.3, 0.085, 0.05, {}); if (K.L >= 1) skin(K, 'nose', rect(0.42, 0.54, 0.24, 0.27), AMBER, { off: 0.01 }); },
    rear(K) {
      const { BLACK, TAIL, DARK } = K.C; row(K, -0.82, 0.82, 0.53, 0.14, BLACK, 0.006, 1); rearSkin(K, rect(0.44, 0.8, 0.5, 0.565), TAIL, 0.014); if (K.L >= 1) rearSkin(K, rect(0.6, 0.62, 0.5, 0.565), BLACK, 0.02); tunnels(K, 0.42);
      for (const s of [1, -1]) { const g = new THREE.BoxGeometry(0.022, 0.4, 0.95); deform(g, (p) => { if (p.z > 0 && p.y > 0) p.y -= 0.3; }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(s * 0.87, K.deckY(0.8, -2.55) + 0.1, -2.36), () => K.acc, 0, 1); } const y = K.deckY(0.8, -2.55) + 0.25; if (K.L < 1) K.box(1.72, 0.045, 0.32, 0, y, -2.64, K.acc, 1); else { CarFinish.wing(K.B, 1.72, 0.32, 0.045, 0, y, -2.64, 0.12, K.acc, 1); K.box(0.05, y - 0.5, 0.18, 0, (y + 0.5) / 2 + 0.02, -2.6, DARK, 1); }
    },
    trim(K) { const { BLACK } = K.C; trimC(K); seams(K, [[0.44, 1.16], [0.42, 1.36], [0.36, 1.6], [0, 1.64]], [[0.6, -1.72], [0.6, -2.5], [0, -2.52]]); skin(K, 'side', [[-0.74, 0.36], [-0.3, 0.42], [-0.3, 0.5], [-0.74, 0.6]], BLACK); if (K.L >= 1) K.pair(0.09, 0.012, 0.5, 0.3, K.deckY(0.3, -2.1) + 0.004, -2.1, BLACK); skin(K, 'deck', [[0.56, -0.86], [0.76, -0.86], [0.72, -0.6], [0.6, -0.6]], BLACK, { off: 0.008 }); if (K.L >= 1) for (const s of [1, -1]) K.box(0.12, 0.05, 0.02, s * 0.93, 0.2, -0.75, K.C.STEEL); } });
  const SHINDEN = grc({ z: [-2.5, 2.1], bow: [0.12, 0.03], hx: [0.46, 0.14], fl: [0.02, 0.5, 0.88], top: [[-2.5, 0.8], [-1.4, 0.82], [-0.6, 0.76], [0.2, 0.68], [0.9, 0.71], [1.4, 0.785], [1.8, 0.64], [2.1, 0.36]], cen: [[-2.5, 0.62], [-1.4, 0.7], [-0.5, 0.72], [0.5, 0.64], [1.0, 0.55], [1.6, 0.38], [2.1, 0.24]], wid: [[-2.5, 0.92], [-1.4, 0.955], [0, 0.945], [1.4, 0.955], [2.1, 0.86]], cab: [-1.5, -0.5, -0.02, 0.94], yr: 1.06, yrR: 1.04, xr: 0.42, xrR: 0.4, xb: 0.7, xbR: 0.5, head: [0.2, 0.82, -0.22], mid: 0.46, bg: [0.5, 1],
    front(K) { const { BLACK } = K.C; mouth(K, [[-0.46, 0.14], [0.46, 0.14], [0.44, 0.22], [-0.44, 0.22]], 3, { one: 1 }); skin(K, 'nose', [[0.5, 0.4], [0.84, 0.4], [0.84, 0.51], [0.52, 0.5]], BLACK, { off: 0.007 }); for (const [a, b] of [[0.53, 0.66], [0.68, 0.82]]) skin(K, 'nose', rect(a, b, 0.415, 0.49), WARM, { off: 0.014 }); splitter(K, 1.7, 0.085, 0.09, { rod: 0.36 }); skin(K, 'nose', rect(0.56, 0.78, 0.17, 0.27), BLACK); },
    rear(K) {
      const { BLACK, TAIL, DARK } = K.C; row(K, -0.88, 0.88, 0.52, 0.18, BLACK, 0.006, 1); for (const x of [0.6, 0.76]) rearSkin(K, rect(x - 0.06, x + 0.06, 0.47, 0.57), TAIL, 0.014); tunnels(K, 0.42); pipes(K, [[0, 0.5]], 0.07);
      const c = K.acc; if (K.L < 1) K.box(1.8, 0.05, 0.4, 0, 1.12, -2.44, c, 1); else { CarFinish.wing(K.B, 1.8, 0.34, 0.045, 0, 1.12, -2.44, 0.12, c, 1); CarFinish.wing(K.B, 1.8, 0.18, 0.03, 0, 1.21, -2.62, 0.42, c, 1); CarFinish.wing(K.B, 1.76, 0.2, 0.03, 0, 0.9, -2.52, 0.2, DARK, 1); } K.pair(0.02, 0.48, 0.6, 0.905, 1.03, -2.46, c, 1); K.pair(0.04, 0.5, 0.2, 0.3, 0.88, -2.36, DARK, 1);
    },
    trim(K) { const { BLACK } = K.C; trimC(K); seams(K, [[0.46, 1.04], [0.46, 1.4], [0.42, 1.68], [0, 1.72]], [[0.44, -1.6], [0.44, -2.3], [0, -2.32]]); skin(K, 'side', [[-0.76, 0.34], [-0.3, 0.34], [-0.36, 0.58], [-0.76, 0.64]], BLACK); scoop(K, 0.4, 0.13, 0.5, -0.3); vents(K, 0.12, 0.4, 1.34, 4, 0.07); slats(K, 3, 0.1, 0.42); } });

  /* ---------- en14, milieu des années 2010 : hybrides à quatre roues motrices. Le nez pend entre deux ailes séparées ---------- */
  const hyb = (o) => endu(Object.assign({ nez: 1, ax: [[1.5, 0.755, 0.35, 0.34], [-1.45, 0.755, 0.35, 0.34]], wm: 0.95, y0: 0.1, fl: [0.025, 0.42], hx: [0.5, 0.05], xc: [0.74, 0.62, 0.555, 0.545, 0.505, 0.495, 0.3], zd: 0.76, spk: 14, xm: 0.72, ym: 0.13, bow: [0.1, 0.04], crown: 0.05, arch: 0.07, wbow: 0.14, deckCol: (x, z) => (Math.abs(x) < 0.5 && z > 1.02 ? [0.03, 0.033, 0.04] : null) }, o));
  const louver = (K, a) => { for (const s of [1, -1]) { const z = a.z, x = 0.755, y = K.top(z); K.box(0.2, 0.012, 0.26, s * x, y + 0.012, z, K.C.BLACK); if (K.L >= 2) for (let i = 0; i < 4; i++) K.box(0.2, 0.01, 0.03, s * x, y + 0.024, z - 0.1 + i * 0.066, K.C.DARK, 0, 0.5); } };          // ouïes sur les roues : elles empêchent la voiture de décoller
  /* le nez : une coque étroite, haute au-dessus du sol, les bras de suspension à nu de chaque côté, une aile avant qui relie le tout */
  const podH = (K, R, e) => {
    const { DARK, BLACK, GUN, CHROME } = K.C; K.loft(R, (x, y, z) => K.paint(x, y, z, 0, 1, 0), e); const at = (z) => { let i = 0; while (i < R.length - 2 && R[i + 1][0] < z) i++; const t = (z - R[i][0]) / (R[i + 1][0] - R[i][0]); return [1, 2, 3].map((k) => K.sp(R[i][k], R[i + 1][k], t)); };
    if (K.L >= 1) for (const s of [1, -1]) for (const [z, y] of [[1.38, 0.34], [1.6, 0.34], [1.42, 0.5], [1.58, 0.5]]) { const [w, a, b] = at(z); K.bar([s * (w - 0.03), clamp(y, a + 0.03, b - 0.03), z], [s * 0.57, y - 0.02, 1.5 + (z - 1.5) * 0.3], 0.032, y > 0.4 ? GUN : DARK); }
    const z = R[R.length - 1][0] - 0.14, y = at(z)[1] - 0.05; CarFinish.wing(K.B, 1.12, 0.26, 0.03, 0, y, z, -0.1, DARK, 2); if (K.L >= 1) K.pair(0.02, 0.1, 0.2, 0.1, y + 0.04, z, DARK, 2); if (K.L >= 2) K.cyl(0.03, 0.012, 0, at(1.2)[2] + 0.003, 1.2, CHROME, 'y', 12);
  };
  const trimH = (K) => { const { BLACK } = K.C; K.yrB = K.YR(K.rb); wall(K); louver(K, K.AF); louver(K, K.AR); fin(K, [[-2.24, 1.1], [-1.5, 1.14], [-0.8, 1.13], [-0.36, 1.08]], K.body); skin(K, 'side', [[0.72, 0.22], [1.0, 0.2], [0.98, 0.52], [0.8, 0.56]], BLACK); if (K.L >= 1) { K.box(0.05, 0.05, 0.06, 0, K.roofY(0, K.rf - 0.1) + 0.03, K.rf - 0.1, BLACK); for (const s of [1, -1]) K.box(0.03, 0.03, 0.01, s * (K.side(0.3, 0.5) + 0.005), 0.5, 0.3, BLUE); } };
  const swanH = (K) => { const { DARK } = K.C; swan(K, 1.78, 0.38, 1.12, -1.98, 0.34, { ep: 0.42, dz: 0.28 }); if (K.L >= 1) CarFinish.wing(K.B, 1.76, 0.12, 0.028, 0, 1.19, -2.19, 0.5, DARK, 1); };
  const ECLAIR = hyb({ z: [-2.2, 2.14], top: [[-2.2, 0.74], [-1.85, 0.84], [-1.45, 0.87], [-0.8, 0.72], [0.1, 0.6], [0.8, 0.68], [1.45, 0.87], [1.85, 0.8], [2.14, 0.5]], cen: [[-2.2, 0.5], [-1.6, 0.5], [-0.8, 0.56], [0.1, 0.6], [0.8, 0.6], [0.94, 0.56], [1.1, 0.19], [2.14, 0.17]], wid: [[-2.2, 0.88], [-1.45, 0.915], [-0.4, 0.78], [0.5, 0.77], [1.5, 0.915], [2.14, 0.84]], cab: [-2.02, -0.5, 0.1, 0.9], yr: 1.06, yrR: 1.05, xr: 0.32, xrR: 0.29, xb: 0.48, xbR: 0.13, head: [0.15, 0.83, -0.08], mid: 0.44,
    front(K) { const { BLACK, LITE } = K.C; podH(K, [[0.84, 0.46, 0.2, 0.6], [1.1, 0.38, 0.26, 0.6], [1.5, 0.29, 0.29, 0.56], [1.9, 0.23, 0.28, 0.48], [2.16, 0.17, 0.27, 0.41], [2.22, 0.1, 0.3, 0.38]], 3); splitter(K, 1.84, 0.09, 0.09, { canard: [[0.3, 0.3], [0.42, 0.22]] }); mouth(K, [[0.6, 0.14], [0.8, 0.15], [0.8, 0.3], [0.6, 0.3]], 4, {}); skin(K, 'nose', [[0.6, 0.38], [0.82, 0.38], [0.84, 0.72], [0.64, 0.7]], BLACK, { off: 0.008 }); for (const y of [0.43, 0.505, 0.58, 0.655]) skin(K, 'nose', [[0.63, y - 0.018], [0.8, y - 0.022], [0.8, y + 0.022], [0.645, y + 0.018]], LITE, { off: 0.015 }); },
    rear(K) { const { BLACK, TAIL } = K.C; row(K, -0.84, 0.84, 0.4, 0.14, BLACK, 0.006, 1); rearSkin(K, rect(0.76, 0.83, 0.42, 0.68), TAIL, 0.014); rearSkin(K, rect(0.6, 0.76, 0.64, 0.68), TAIL, 0.014); diffuser(K, 1.5, 0.34, 9, 0.55); pipes(K, [[0, 0.44]], 0.05); swanH(K); },
    trim(K) { trimH(K); } });
  const VOLTA = hyb({ z: [-2.2, 2.14], fl: [0.03, 0.44, 0.86], top: [[-2.2, 0.78], [-1.45, 0.86], [-0.8, 0.72], [0.1, 0.61], [0.85, 0.7], [1.2, 0.84], [1.8, 0.84], [2.0, 0.72], [2.14, 0.52]], cen: [[-2.2, 0.52], [-1.6, 0.52], [-0.8, 0.58], [0.1, 0.61], [0.8, 0.6], [0.94, 0.56], [1.1, 0.19], [2.14, 0.17]], wid: [[-2.2, 0.89], [-1.45, 0.91], [-0.4, 0.79], [0.5, 0.78], [1.5, 0.91], [2.14, 0.86]], cab: [-2.0, -0.5, 0.1, 0.9], yr: 1.06, yrR: 1.05, xr: 0.33, xrR: 0.3, xb: 0.48, xbR: 0.14, bow: [0.06, 0.03], head: [0.15, 0.83, -0.08], mid: 0.48, spk: 10,
    front(K) { const { BLACK, LITE } = K.C; podH(K, [[0.84, 0.47, 0.2, 0.61], [1.1, 0.4, 0.24, 0.6], [1.5, 0.33, 0.26, 0.54], [1.9, 0.29, 0.25, 0.45], [2.18, 0.25, 0.25, 0.37], [2.23, 0.2, 0.27, 0.35]], 5); splitter(K, 1.84, 0.09, 0.09, { canard: [[0.34, 0.32]] }); mouth(K, [[0.6, 0.15], [0.82, 0.15], [0.82, 0.34], [0.6, 0.34]], 4, {}); skin(K, 'nose', rect(0.58, 0.85, 0.43, 0.68), BLACK, { off: 0.008 }); for (const x of [0.65, 0.78]) for (const y of [0.495, 0.61]) skin(K, 'nose', rect(x - 0.048, x + 0.048, y - 0.036, y + 0.036), LITE, { off: 0.016 }); },
    rear(K) { const { BLACK, TAIL } = K.C; row(K, -0.86, 0.86, 0.42, 0.14, BLACK, 0.006, 1); for (const y of [0.56, 0.62, 0.68]) rearSkin(K, rect(0.6, 0.85, y - 0.014, y + 0.014), TAIL, 0.014); diffuser(K, 1.54, 0.36, 7, 0.6); pipes(K, [[0.16, 0.45]], 0.045); swanH(K); },
    trim(K) { trimH(K); scoop(K, 0.28, 0.12, 0.44, -0.22); } });

  /* ================================================================== RALLYCROSS */
  /* ---------- rx86 : les monstres de 1986, moteur au milieu, ailerons partout ---------- */
  const spots = (K, xs, y, r, dz) => { for (const x of xs) { const z = K.face(x, y) + (dz || 0.03); for (const s of x ? [1, -1] : [1]) { K.cyl(r, 0.07, s * x, y, z, K.C.BLACK, 'z', K.L >= 3 ? 20 : 10); if (K.L >= 1) K.cyl(r * 0.86, 0.014, s * x, y, z + 0.04, [1, 0.94, 0.72], 'z', K.L >= 3 ? 20 : 10); } } };
  const mudflap = (K) => { for (const a of [K.AF, K.AR]) { const z = a.z - a.ra - 0.012; K.pair(0.27, 0.26, 0.014, a.x, K.y0 + 0.05, z, RED); } };
  const FUREUR = rx({ z: [-1.9, 1.86], ax: [[1.2, 0.77, 0.32, 0.29], [-1.2, 0.76, 0.33, 0.34]], fl: [0.1, 0.45, 0.84], wm: 0.94, top: [[-1.9, 0.94], [-1.2, 0.98], [0.5, 0.92], [1.3, 0.84], [1.86, 0.7]], wid: [[-1.9, 0.8], [-1.2, 0.84], [0, 0.82], [1.2, 0.83], [1.86, 0.78]], cab: [-1.78, -1.16, 0.0, 0.66], yr: 1.35, yrR: 1.32, xr: 0.58, xrR: 0.55, xb: 0.72, xbR: 0.68, q: [1, 1], bg: [0.42, 1], head: [0.32, 1.04, -0.36], bow: [0.05, 0.02], mid: 0.54, spk: 6, crown: 0.02, tum: 0.03, y0: 0.2,
    front(K) {
      const { BLACK, DARK } = K.C; K.box(1.62, 0.02, 0.24, 0, 0.18, K.z1 + 0.0, DARK, 2); mouth(K, [[-0.66, 0.27], [0.66, 0.27], [0.62, 0.42], [-0.62, 0.42]], 4, { one: 1 }); mouth(K, [[-0.36, 0.55], [0.36, 0.55], [0.36, 0.65], [-0.36, 0.65]], 3, { one: 1 }); sealed(K, 0.57, 0.6, 0.32, 0.1, 1); spots(K, [0.16, 0.42], 0.5, 0.085, 0.05);
      const z = 1.62; if (K.L < 1) K.box(1.3, 0.03, 0.2, 0, K.deckY(0, z) + 0.12, z, K.acc, 2); else { CarFinish.wing(K.B, 1.34, 0.22, 0.03, 0, K.deckY(0, z) + 0.12, z, 0.14, K.acc, 2); K.pair(0.016, 0.17, 0.26, 0.675, K.deckY(0.6, z) + 0.07, z, DARK, 2); }          // l'aileron avant, sur le capot
    },
    rear(K) { const { BLACK, TAIL } = K.C; rearSkin(K, rect(0.5, 0.78, 0.68, 0.86), BLACK, 0.006); rearSkin(K, rect(0.52, 0.68, 0.7, 0.84), TAIL, 0.014); rearSkin(K, rect(0.69, 0.77, 0.7, 0.84), AMBER, 0.014); valance(K, 0.7); pipes(K, [[0.16, 0.38]], 0.06); mouth2(K); rxWing(K, 1.5, -1.72, 0.44, 1); },
    trim(K) { const { BLACK } = K.C; seams(K, [[0.62, 0.76], [0.6, 1.2], [0.58, 1.42], [0, 1.46]], null); mudflap(K); rearDoor2(K); for (const s of [1, -1]) { const z = -0.84, y = 0.93, x = K.side(z, 0.86); const g = CarFinish.rbox(0.13, 0.22, 0.46, 0.04); deform(g, (p) => { if (p.z < 0) { p.x -= s * 0.1 * (-p.z / 0.23); if (p.y > 0) p.y -= 0.1 * (-p.z / 0.23); } }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(s * (x - 0.02), y, z), () => K.body, 0); K.box(0.09, 0.16, 0.012, s * (x - 0.015), y, z + 0.232, BLACK); } if (K.L >= 1) K.bar([0.3, K.roofY(0.3, K.rb + 0.2), K.rb + 0.2], [0.3, K.roofY(0.3, K.rb + 0.2) + 0.32, K.rb + 0.1], 0.008, BLACK); vents(K, 0.14, 0.46, 1.16, 4, 0.08); } });
  /* grille du moteur central, sur la poupe */
  function mouth2(K) { const { BLACK, GUN } = K.C; rearSkin(K, rect(-0.44, 0.44, 0.5, 0.84), BLACK, 0.006, 1); if (K.L >= 1) for (let i = 0; i < (K.L >= 3 ? 8 : 4); i++) { const y = 0.53 + i * (K.L >= 3 ? 0.038 : 0.08); rearSkin(K, rect(-0.42, 0.42, y, y + 0.012), GUN, 0.014, 1); } }
  function rearDoor2(K) { if (K.L >= 2) for (const s of [1, -1]) K.box(0.016, 0.026, 0.13, s * (K.side(-0.3, 0.78) + 0.006), 0.78, -0.3, K.C.DARK); }
  const STURM = rx({ z: [-1.92, 1.92], ax: [[1.22, 0.775, 0.32, 0.29], [-1.18, 0.775, 0.32, 0.3]], fl: [0.09, 0.46, 0.8], wm: 0.94, top: [[-1.92, 0.95], [-1.2, 0.96], [0.5, 0.91], [1.4, 0.86], [1.92, 0.76]], wid: [[-1.92, 0.8], [-1.2, 0.84], [0, 0.83], [1.2, 0.84], [1.92, 0.79]], cab: [-1.72, -0.96, -0.02, 0.62], yr: 1.33, yrR: 1.3, xr: 0.58, xrR: 0.56, xb: 0.74, xbR: 0.7, q: [0.46, 0.56], head: [0.32, 1.03, -0.4], bow: [0.04, 0.02], mid: 0.56, spk: 8, crown: 0.02, tum: 0.03,
    front(K) {
      const { BLACK, DARK } = K.C; skin(K, 'nose', rect(-0.76, 0.76, 0.54, 0.7), BLACK, { one: 1 }); sealed(K, 0.55, 0.62, 0.34, 0.11, 2); if (K.L >= 1) for (const y of [0.58, 0.62, 0.66]) skin(K, 'nose', rect(-0.36, 0.36, y - 0.005, y + 0.005), K.C.GUN, { one: 1, off: 0.014 }); mouth(K, [[-0.68, 0.24], [0.68, 0.24], [0.68, 0.46], [-0.68, 0.46]], 5, { one: 1 }); spots(K, [0.2, 0.5], 0.36, 0.09, 0.05);
      const z = K.z1 + 0.02; K.box(1.72, 0.03, 0.28, 0, 0.17, z, K.acc, 2); K.pair(0.03, 0.3, 0.3, 0.86, 0.3, z - 0.02, K.acc, 2); if (K.L >= 1) K.bar([-0.86, 0.2, z + 0.14], [0.86, 0.2, z + 0.14], 0.05, K.acc, 2);          // la pelle géante
    },
    rear(K) { const { BLACK, TAIL } = K.C; row(K, -0.78, 0.78, 0.76, 0.17, BLACK, 0.006, 1); rearSkin(K, rect(0.42, 0.74, 0.69, 0.83), TAIL, 0.014); rearSkin(K, rect(0.3, 0.4, 0.69, 0.83), AMBER, 0.014); valance(K, 0.7); pipes(K, [[-0.44, 0.36]], 0.06);
      const y = K.deckY(0.3, -1.8), h = 0.42; for (const s of [1, -1]) { const g = new THREE.BoxGeometry(0.03, h + 0.1, 0.5); deform(g, (p) => { if (p.z > 0 && p.y > 0) p.z -= 0.22; }); K.B.addGeo(g, new THREE.Matrix4().makeTranslation(s * 0.76, y + h / 2 - 0.03, -1.76), () => K.acc, 0, 1); } if (K.L < 1) K.box(1.56, 0.05, 0.34, 0, y + h, -1.87, K.acc, 1); else { CarFinish.wing(K.B, 1.55, 0.34, 0.045, 0, y + h, -1.87, 0.16, K.acc, 1); CarFinish.wing(K.B, 1.5, 0.22, 0.035, 0, y + 0.2, -1.88, 0.3, K.C.DARK, 1); } },
    trim(K) { const { BLACK } = K.C; seams(K, [[0.66, 0.72], [0.64, 1.3], [0.6, 1.68], [0, 1.72]], [[0.6, -1.74], [0.6, -1.86], [0, -1.87]]); mudflap(K); rearDoor2(K); vents(K, 0.14, 0.5, 1.44, 5, 0.09); scoop(K, 0.36, 0.09, 0.36, K.rf - 0.26); strip(K, 0.5, 0.02, BLACK); pins(K, [[0.4, 1.6]]); skin(K, 'side', [[-0.86, 0.62], [-0.68, 0.6], [-0.68, 0.8], [-0.86, 0.82]], BLACK, { off: 0.012 }); } });

  /* ---------- rxe : la voiture électrique, face pleine et bandeaux de lumière ---------- */
  const elec = (o) => rx(Object.assign({ ax: [[1.3, 0.775, 0.34, 0.31], [-1.25, 0.775, 0.34, 0.31]], fl: [0.08, 0.46, 0.76], wm: 0.95, y0: 0.19, spk: 5, tum: 0.05, mid: 0.56 }, o));
  const badge = (K) => { const { BLACK } = K.C; if (K.L >= 1) for (const s of [1, -1]) { const x = K.side(0.68, 0.78) + 0.006; K.bar([s * x, 0.86, 0.72], [s * x, 0.79, 0.65], 0.026, YELL); K.bar([s * x, 0.8, 0.66], [s * x, 0.79, 0.73], 0.026, YELL); K.bar([s * x, 0.79, 0.73], [s * x, 0.71, 0.65], 0.026, YELL); } K.box(0.05, 0.05, 0.07, 0, K.roofY(0, K.rf - 0.56) + 0.03, K.rf - 0.56, [0.1, 0.9, 0.35]); };          // éclair, et témoin vert : le circuit électrique est sûr
  const YELL = [0.98, 0.82, 0.1];
  const RAIDEN = elec({ z: [-1.92, 1.92], top: [[-1.92, 1.03], [-1.25, 1.05], [0.6, 0.99], [1.3, 0.93], [1.72, 0.82], [1.92, 0.68]], wid: [[-1.92, 0.84], [-1.25, 0.88], [0, 0.86], [1.3, 0.88], [1.92, 0.8]], cab: [-1.9, -1.64, 0.3, 1.36], yr: 1.5, yrR: 1.42, fan: 1, xr: 0.61, xrR: 0.56, xb: 0.77, xbR: 0.7, q: [0.4, 0.34], head: [0.33, 1.12, -0.32], bow: [0.09, 0.04],
    front(K) { const { BLACK, LITE } = K.C; splitter(K, 1.7, 0.18, 0.08, { rod: 0.5 }); skin(K, 'nose', [[-0.76, 0.6], [0.76, 0.6], [0.74, 0.69], [-0.74, 0.69]], BLACK, { one: 1, off: 0.007 }); skin(K, 'nose', rect(-0.72, 0.72, 0.655, 0.675), LITE, { one: 1, off: 0.015 }); for (const x of [0.54, 0.66]) skin(K, 'nose', rect(x - 0.045, x + 0.045, 0.61, 0.645), LITE, { off: 0.015 }); mouth(K, [[-0.5, 0.27], [0.5, 0.27], [0.4, 0.4], [-0.4, 0.4]], 4, { one: 1 }); skin(K, 'nose', [[0.62, 0.28], [0.76, 0.28], [0.76, 0.5], [0.66, 0.48]], K.acc, { off: 0.008 }); },
    rear(K) { const { BLACK, TAIL } = K.C; row(K, -0.8, 0.8, 0.86, 0.09, BLACK, 0.006, 1); row(K, -0.78, 0.78, 0.865, 0.028, TAIL, 0.014, 1); rearSkin(K, rect(0.68, 0.78, 0.72, 0.85), TAIL, 0.014); valance(K, 0.6); if (K.L >= 1) for (const x of [0.3, 0.42, 0.54]) rearSkin(K, [[x, 0.52], [x + 0.06, 0.52], [x + 0.09, 0.64], [x + 0.03, 0.64]], BLACK, 0.01); rxWing(K, 1.6, -1.72, 0.36, 1); },
    trim(K) { seams(K, [[0.66, 1.42], [0.62, 1.56], [0.52, 1.78], [0, 1.8]], null); rearDoor(K); rxCommon(K); badge(K); } });
  const LUCIOLE = elec({ z: [-1.9, 1.9], fl: [0.085, 0.44], top: [[-1.9, 1.02], [-1.25, 1.06], [0.5, 1.0], [1.3, 0.96], [1.7, 0.88], [1.9, 0.76]], cen: [[-1.9, 1.02], [-1.0, 1.05], [0.6, 1.0], [1.3, 0.92], [1.9, 0.7]], hx: [0.46, 0.2], wid: [[-1.9, 0.8], [-1.25, 0.88], [0, 0.86], [1.3, 0.88], [1.9, 0.78]], cab: [-1.88, -1.3, 0.1, 1.24], yr: 1.54, yrR: 1.46, crown: 0.07, fan: 1, xr: 0.61, xrR: 0.57, xb: 0.76, xbR: 0.71, q: [0.24, 0.2], head: [0.33, 1.14, -0.36], bow: [0.14, 0.06], spk: 8,
    front(K) { const { BLACK, LITE } = K.C; splitter(K, 1.62, 0.18, 0.08, { rod: 0.46 }); for (const x of [0.6]) { if (K.L >= 1) lens(K, x, 0.68, 0.115, BLACK, K.face(x, 0.68) - 0.02); lens(K, x, 0.68, 0.075, LITE, K.face(x, 0.68) + 0.022); } skin(K, 'nose', rect(-0.42, 0.42, 0.66, 0.68), LITE, { one: 1, off: 0.012 }); mouth(K, [[-0.56, 0.27], [0.56, 0.27], [0.46, 0.45], [-0.46, 0.45]], 5, { one: 1 }); if (K.L >= 2) skin(K, 'nose', rect(-0.05, 0.05, 0.54, 0.6), K.acc, { one: 1, off: 0.012 }); },
    rear(K) { const { BLACK, TAIL, DARK } = K.C; for (const y of [0.88, 0.74]) { rearSkin(K, rect(0.6, 0.76, y - 0.055, y + 0.055), BLACK, 0.006); rearSkin(K, rect(0.62, 0.74, y - 0.04, y + 0.04), TAIL, 0.014); } rearSkin(K, rect(-0.3, 0.3, 0.6, 0.72), DARK, 0.008, 1); valance(K, 0.56); rxWing(K, 1.62, -1.68, 0.36); },
    trim(K) { seams(K, [[0.62, 1.3], [0.58, 1.46], [0.48, 1.72], [0, 1.76]], null); rearDoor(K); rxCommon(K); badge(K); } });

  /* ---------- places des numéros ---------- */
  const nums = (y, z, s, ty, tz, ts) => ({ side: { x: 0.99, y, z, s }, top: { y: ty, z: tz, s: ts, front: 1 } });
  /* point fort et point faible (05sx-fiche.js) : dans une même époque, l'une rend ce que l'autre prend */
  const FORT = { 'Halcyon Faucon': 'v-ls', 'Redstone Sultan 500': 'ls-v', 'Ironwood Regent': 'tr-v', 'Redstone Comète': 'v-ls', 'Ironwood Vaillant': 'ls-v', 'Rheinau Zwölf': 'v-ls', 'Valdoro Dodici': 'ls-v', 'Rheinau Komet': 'v-ls', 'Kitano Shinden': 'hs-v', 'Morvane Éclair': 'tr-hs', 'Rheinau Volta': 'hs-tr', 'Halcyon Zéphyr': 'v-tr', 'Morvane Fureur': 'tr-ls', 'Rheinau Sturm': 'ls-tr', 'Kitano Raiden': 'tr-ls', 'Morvane Luciole': 'ls-tr' };
  const duo = (n) => { const [fort, faible] = (FORT[n] || '').split('-'); return faible ? { fort, faible } : null; };
  const car = (id, name, desc, S, lamp, brake, o) => Object.assign({ id, name, desc, S, lamp, brake }, duo(name), OLD[id] && { volant: 'stock' }, o), OLD = { sk70: 1, en70: 1, en88: 1, rx86: 1 }, MID = { eng: [0, 0.8, -1.2] };
  return {
    stock: [
      car('sk70', 'Halcyon Faucon', 'Nez en pointe et aileron géant : dessinée pour l\'aspiration.', FAUCON, [0.42, 0.62, 2.3], [0.58, 0.645, -2.64, 0.44, 0.12, 0, 0, 0.1]),
      car('sk70', 'Redstone Sultan 500', 'Le grand coupé fuyant, une prise d\'air sur le capot.', MUSTANG, [0.61, 0.585, 2.55], [0.52, 0.64, -2.56, 0.42, 0.15, 0, 0, 0.07]),
      car('sk87', 'Ironwood Regent', 'Une vraie brique : trois volumes, lunette droite, jantes en tôle.', REGENT, [0.6, 0.6, 2.52], [0.63, 0.695, -2.52, 0.38, 0.15, 0, 0, 0.07]),
      car('sk87', 'Halcyon Zéphyr', 'La première dessinée en soufflerie : tout est arrondi.', ZEPHYR, [0.55, 0.6, 2.46], [0.46, 0.68, -2.5, 0.68, 0.1, 0, 0, 0.09]),
      car('sk03', 'Redstone Comète', 'Lisse comme un galet, le toit file jusqu\'à l\'aileron. Phares en autocollants.', COMETE, [0.57, 0.52, 2.44], [0.6, 0.72, -2.555, 0.36, 0.12, 0, 0, 0.09]),
      car('sk03', 'Ironwood Vaillant', 'Nez haut et poupe carrée.', VAILLANT, [0.61, 0.62, 2.51], [0.7, 0.75, -2.5, 0.24, 0.14, 0, 0, 0.09])
    ],
    hyper: [
      car('en70', 'Rheinau Zwölf', 'Toute ronde, la poupe relevée entre deux dérives, une turbine sur le moteur.', ZWOLF, [0.62, 0.47, 1.8], [0.66, 0.57, -2.085, 0.1, 0.1, [0.58, 0.74], 1], { ...MID, ink: 0x14161a, decal: nums(0.355, -0.1, 0.3, 0.45, 1.24, 0.28) }),
      car('en70', 'Valdoro Dodici', 'Pas de toit : le pilote et les douze trompettes du moteur à l\'air libre.', DODICI, [0.68, 0.44, 1.8], [0.63, 0.5, -2.085, 0.1, 0.1, [0.56, 0.7], 1], { ...MID, ink: 0x14161a, decal: nums(0.36, -0.02, 0.29, 0.42, 1.14, 0.28) }),
      car('en88', 'Rheinau Komet', 'Longue et lisse, roues arrière cachées, une queue interminable.', KOMET, [0.64, 0.46, 1.99], [0.62, 0.532, -2.755, 0.34, 0.06, 0, 0, 0.09], { ...MID, decal: nums(0.34, 0.12, 0.36, 0.4, 1.6, 0.28) }),
      car('en88', 'Kitano Shinden', 'Un coin tout en angles et un aileron à trois étages.', SHINDEN, [0.68, 0.455, 2.07], [0.68, 0.52, -2.55, 0.28, 0.1, 0, 0, 0.08], { ...MID, decal: nums(0.34, 0.12, 0.36, 0.4, 1.62, 0.28) }),
      car('en14', 'Morvane Éclair', 'Le nez suspendu entre deux ailes séparées, une dérive jusqu\'à l\'aileron.', ECLAIR, [0.72, 0.56, 2.14], [0.8, 0.54, -2.25, 0.05, 0.24, 0, 0, 0.1], { ...MID, decal: nums(0.34, -0.1, 0.34, 0.6, 1.5, 0.28) }),
      car('en14', 'Rheinau Volta', 'Nez large détaché des ailes, quatre phares carrés, prise d\'air sur le toit.', VOLTA, [0.71, 0.55, 2.16], [0.725, 0.62, -2.255, 0.24, 0.12, 0, 0, 0.08], { ...MID, decal: nums(0.34, -0.1, 0.34, 0.5, 1.6, 0.3) })
    ],
    rx: [
      car('rx86', 'Morvane Fureur', 'Un moteur central dans une citadine, des ailerons devant et derrière.', FUREUR, [0.57, 0.6, 1.9], [0.6, 0.77, -1.96, 0.16, 0.14], { eng: [0, 0.8, -1.1] }),
      car('rx86', 'Rheinau Sturm', 'Le coupé carré à la pelle géante.', STURM, [0.55, 0.62, 1.96], [0.58, 0.76, -1.98, 0.32, 0.14]),
      car('rxe', 'Kitano Raiden', 'Un seul volume, un bandeau de lumière et des roues pleines : tout électrique.', RAIDEN, [0.6, 0.63, 1.98], [0.73, 0.79, -1.975, 0.1, 0.13, 0, 0, 0.1], { eng: [0, 0.7, 1.3] }),
      car('rxe', 'Morvane Luciole', 'La citadine électrique aux yeux ronds.', LUCIOLE, [0.6, 0.68, 2.07], [0.68, 0.81, -1.955, 0.12, 0.2, 0, 0, 0.13], { eng: [0, 0.7, 1.3] })
    ]
  };
})();

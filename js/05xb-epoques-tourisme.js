'use strict';
/* =====================================================================
   5xb. VOITURES DE TOURISME D'ÉPOQUE (docs/FICHE-VOITURES.md) : mêmes entrées que ERA_BODIES (05xa-epoques-fermees.js), rien d'autre à brancher.
   to70 : de vraies voitures de route, élargies à la main · to95 : berlines basses à petit aileron, jantes énormes pour l'époque.
   ===================================================================== */
ERA_BODIES.tour = (() => {
  const { skin, rect, lens, mouth, splitter, diffuser, seams, vents, rearSkin, pipes, sidePipe, lip, rearDoor, round, bumper, strip, scoop, vint, tour, almond } = Fermees.T;
  const WARM = [1, 0.95, 0.7], AMBER = [1, 0.55, 0.12];
  const old = (o) => vint(Object.assign({ ax: [[1.26, 0.72, 0.3, 0.25], [-1.24, 0.72, 0.3, 0.27]], gap: 0.06, y0: 0.18, up: 0.14, wm: 0.9, fl: [0.07, 0.42], fan: 0, spk: 5, xm: 0.9 }, o));
  const wing = (K, w, c, y, z, col) => { if (K.L < 1) K.box(w, 0.05, c, 0, y, z, col, 1); else CarFinish.wing(K.B, w, c, 0.035, 0, y, z, 0.14, col, 1); };
  /* Rheinau Adler : le coupé au nez de requin, dérives sur les ailes, becquet de toit et grand aileron */
  const ADLER = old({ z: [-2.14, 2.16], top: [[-2.14, 0.86], [-1.3, 0.9], [0.4, 0.86], [1.3, 0.84], [1.8, 0.81], [2.16, 0.74]], wid: [[-2.14, 0.78], [-1.24, 0.85], [0, 0.82], [1.26, 0.85], [2.16, 0.78]], cab: [-1.62, -1.02, -0.1, 0.5], yr: 1.31, yrR: 1.28, xr: 0.58, xrR: 0.54, xb: 0.74, xbR: 0.68, q: [0.34, 0.34], head: [0.31, 1.0, -0.5], bow: [0.04, 0.03], mid: 0.54,
    front(K) {
      const { BLACK, CHROME } = K.C; skin(K, 'nose', rect(-0.74, 0.74, 0.5, 0.69), BLACK, { one: 1 }); for (const x of [0.45, 0.62]) round(K, x, 0.6, 0.066, WARM); mouth(K, [[0.02, 0.47], [0.11, 0.47], [0.11, 0.7], [0.02, 0.7]], 3, { col: CHROME }); if (K.L >= 1) K.bar([-0.72, 0.5, K.z1 + 0.015], [0.72, 0.5, K.z1 + 0.015], 0.014, CHROME);
      K.box(1.62, 0.2, 0.05, 0, 0.3, K.z1 + 0.02, K.body, 2); K.box(1.64, 0.03, 0.2, 0, 0.19, K.z1 + 0.04, K.acc, 2);          // le bouclier d'aluminium
    },
    rear(K) {
      const { BLACK, TAIL, DARK, CHROME } = K.C; rearSkin(K, rect(0.4, 0.72, 0.6, 0.73), CHROME, 0.006); rearSkin(K, rect(0.42, 0.6, 0.615, 0.715), TAIL, 0.014); rearSkin(K, rect(0.61, 0.7, 0.615, 0.715), AMBER, 0.014); bumper(K, 1.58, 0.08, 0.47, -1, CHROME); pipes(K, [[-0.4, 0.3]], 0.045);
      const z = -1.96, y = K.deckY(0.4, z) + 0.27; wing(K, 1.44, 0.28, y, z, K.acc); K.pair(0.022, 0.32, 0.34, 0.72, y - 0.12, z, K.acc, 1); wing(K, 1.0, 0.16, K.YR(K.rb) + 0.05, K.rb + 0.02, K.acc);
    },
    trim(K) {
      const { BLACK, CHROME } = K.C; sidePipe(K, -0.6, 0.2); seams(K, [[0.58, 0.62], [0.56, 1.3], [0.52, 1.98], [0, 2.0]], [[0.5, -1.7], [0.5, -2.06], [0, -2.08]]); strip(K, 0.66, 0.014, CHROME);
      if (K.L >= 1) for (const s of [1, -1]) K.bar([s * 0.68, K.deckY(0.68, 1.0) + 0.045, 1.0], [s * 0.66, K.deckY(0.66, 1.95) + 0.045, 1.95], 0.03, BLACK);          // dérives des ailes
      vents(K, 0.1, 0.36, 1.5, 3, 0.08);
    } });
  /* Valdoro Sprint : la petite italienne. Deux phares ronds, un cœur de chrome au milieu, pare-chocs retirés */
  const SPRINT = old({ z: [-2.06, 2.04], ax: [[1.2, 0.69, 0.29, 0.22], [-1.2, 0.69, 0.29, 0.23]], top: [[-2.06, 0.8], [-1.3, 0.88], [0.4, 0.85], [1.3, 0.83], [1.75, 0.78], [2.04, 0.66]], wid: [[-2.06, 0.72], [-1.2, 0.81], [0, 0.79], [1.2, 0.81], [2.04, 0.7]], cab: [-1.56, -0.92, -0.06, 0.52], yr: 1.3, yrR: 1.26, crown: 0.06, xr: 0.56, xrR: 0.52, xb: 0.71, xbR: 0.65, q: [0.4, 0.4], head: [0.3, 1.0, -0.46], bow: [0.1, 0.06], wm: 0.86, mid: 0.52,
    front(K) {
      const { BLACK, CHROME, DARK } = K.C; round(K, 0.53, 0.6, 0.088, WARM); mouth(K, [[-0.42, 0.53], [0.42, 0.53], [0.42, 0.6], [-0.42, 0.6]], 2, { one: 1, col: CHROME }); skin(K, 'nose', [[-0.03, 0.34], [0.03, 0.34], [0.11, 0.65], [-0.11, 0.65]], CHROME, { one: 1, off: 0.016 }); skin(K, 'nose', [[-0.015, 0.38], [0.015, 0.38], [0.08, 0.63], [-0.08, 0.63]], BLACK, { one: 1, off: 0.024 });
      mouth(K, [[-0.46, 0.26], [0.46, 0.26], [0.42, 0.4], [-0.42, 0.4]], 4, { one: 1 }); K.box(1.3, 0.025, 0.12, 0, 0.18, K.z1 - 0.02, DARK, 2);
    },
    rear(K) {
      const { TAIL, CHROME, DARK } = K.C; for (const s of [1, -1]) { K.cyl(0.07, 0.03, s * 0.53, 0.66, K.z0 - 0.004, CHROME, 'z', K.L >= 3 ? 20 : 8); K.cyl(0.055, 0.03, s * 0.53, 0.66, K.z0 - 0.02, TAIL, 'z', K.L >= 3 ? 20 : 8); } rearSkin(K, rect(-0.24, 0.24, 0.52, 0.62), DARK, 0.008, 1); pipes(K, [[0.3, 0.28]], 0.036); lip(K, 1.16, 0.06);
    },
    trim(K) {
      const { BLACK } = K.C; sidePipe(K, -0.56, 0.2); seams(K, [[0.54, 0.64], [0.52, 1.2], [0.46, 1.84], [0, 1.88]], [[0.46, -1.64], [0.46, -1.96], [0, -1.98]]); skin(K, 'deck', rect(0.0, 0.16, 0.66, 1.9), K.acc, { off: 0.005, n: Math.max(2, [1, 2, 4, 6, 8][K.L]) });
      if (K.L >= 2) for (const s of [1, -1]) { K.cyl(0.02, 0.014, s * 0.42, K.deckY(0.42, 1.76) + 0.006, 1.76, K.C.CHROME, 'y', 10); K.bar([s * 0.5, K.deckY(0.5, 1.3) + 0.01, 1.34], [s * 0.5, K.deckY(0.5, 1.2) + 0.01, 1.16], 0.02, BLACK); }
    } });

  const sup = (o) => tour(Object.assign({ ax: [[1.32, 0.755, 0.315, 0.25], [-1.32, 0.755, 0.315, 0.25]], gap: 0.03, y0: 0.13, wm: 0.9, fl: [0.03, 0.46], spk: 6, xm: 0.9, sill: [0.04, 0.05] }, o));
  /* Kitano Seido : la berline des années 90, basse et lisse, un aileron en T sur la malle */
  const SEIDO = sup({ z: [-2.22, 2.2], top: [[-2.22, 0.9], [-1.6, 0.92], [0.5, 0.86], [1.4, 0.8], [1.9, 0.7], [2.2, 0.58]], wid: [[-2.22, 0.8], [-1.32, 0.85], [0, 0.84], [1.32, 0.85], [2.2, 0.76]], cab: [-1.66, -1.08, 0.0, 0.84], yr: 1.31, yrR: 1.28, xr: 0.58, xrR: 0.55, xb: 0.74, xbR: 0.7, q: [0.26, 0.24], head: [0.32, 1.02, -0.36], bow: [0.1, 0.05],
    front(K) {
      const { BLACK, LITE } = K.C; splitter(K, 1.66, 0.1, 0.08, {}); almond(K, [[0.4, 0.5], [0.7, 0.51], [0.71, 0.61], [0.42, 0.58]], [[0.41, 0.51], [0.55, 0.512], [0.69, 0.52], [0.7, 0.6]], 0.04); mouth(K, [[-0.34, 0.51], [0.34, 0.51], [0.32, 0.57], [-0.32, 0.57]], 2, { one: 1 }); mouth(K, [[-0.5, 0.18], [0.5, 0.18], [0.46, 0.36], [-0.46, 0.36]], 5, { one: 1 }); for (const x of [0.62]) lens(K, x, 0.28, 0.055, LITE, K.face(x, 0.28) + 0.01); if (K.L >= 1) skin(K, 'nose', rect(-0.72, 0.72, 0.425, 0.44), BLACK, { one: 1 });
    },
    rear(K) {
      const { BLACK, TAIL, DARK } = K.C; rearSkin(K, [[-0.76, 0.66], [0.76, 0.66], [0.75, 0.79], [-0.75, 0.79]], BLACK, 0.006, 1); rearSkin(K, rect(0.4, 0.73, 0.68, 0.775), TAIL, 0.014); rearSkin(K, rect(0.3, 0.39, 0.68, 0.775), AMBER, 0.014); diffuser(K, 1.2, 0.34, 4, 0.3); pipes(K, [[0.46, 0.3]], 0.05);
      const z = -2.02, y = K.deckY(0.4, z) + 0.24; wing(K, 1.42, 0.24, y, z, K.acc); K.pair(0.018, 0.14, 0.28, 0.71, y - 0.01, z, K.acc, 1); K.pair(0.035, 0.24, 0.12, 0.46, y - 0.12, z + 0.02, DARK, 1);
    },
    trim(K) { seams(K, [[0.64, 0.94], [0.62, 1.4], [0.54, 1.92], [0, 1.96]], [[0.56, -1.74], [0.56, -2.12], [0, -2.14]]); rearDoor(K); if (K.L >= 1) K.bar([0.3, K.roofY(0.3, K.rb + 0.2), K.rb + 0.2], [0.3, K.roofY(0.3, K.rb + 0.2) + 0.3, K.rb + 0.1], 0.008, K.C.BLACK); } });
  /* Morvane Mistral : la berline anguleuse, calandre fendue, aileron haut sur deux pieds */
  const MISTRAL = sup({ z: [-2.2, 2.2], top: [[-2.2, 0.94], [-1.5, 0.95], [0.5, 0.89], [1.4, 0.85], [1.95, 0.78], [2.2, 0.7]], wid: [[-2.2, 0.81], [-1.32, 0.85], [0, 0.84], [1.32, 0.85], [2.2, 0.79]], cab: [-1.58, -1.2, -0.02, 0.76], yr: 1.35, yrR: 1.33, xr: 0.6, xrR: 0.58, xb: 0.75, xbR: 0.72, q: [0.06, 0.04], head: [0.32, 1.05, -0.38], bow: [0.05, 0.03],
    front(K) {
      const { BLACK, LITE, CHROME } = K.C; splitter(K, 1.68, 0.1, 0.08, {}); skin(K, 'nose', [[0.38, 0.55], [0.74, 0.55], [0.74, 0.66], [0.38, 0.66]], BLACK, { off: 0.008 }); skin(K, 'nose', [[0.4, 0.565], [0.62, 0.565], [0.62, 0.645], [0.4, 0.645]], LITE, { off: 0.016 }); skin(K, 'nose', [[0.64, 0.565], [0.73, 0.565], [0.73, 0.645], [0.64, 0.645]], AMBER, { off: 0.016 });
      mouth(K, [[-0.34, 0.55], [0.34, 0.55], [0.34, 0.66], [-0.34, 0.66]], 4, { one: 1, col: CHROME }); mouth(K, [[-0.6, 0.18], [0.6, 0.18], [0.6, 0.38], [-0.6, 0.38]], 5, { one: 1 });
    },
    rear(K) {
      const { BLACK, TAIL, DARK } = K.C; rearSkin(K, rect(0.5, 0.78, 0.62, 0.84), BLACK, 0.006); rearSkin(K, rect(0.52, 0.76, 0.73, 0.825), TAIL, 0.014); rearSkin(K, rect(0.52, 0.76, 0.64, 0.71), TAIL, 0.014); rearSkin(K, rect(-0.28, 0.28, 0.62, 0.73), DARK, 0.008, 1); diffuser(K, 1.2, 0.34, 4, 0.3); pipes(K, [[-0.46, 0.3]], 0.055);
      const z = -2.02, y = K.deckY(0.4, z) + 0.34; wing(K, 1.46, 0.26, y, z, K.acc); K.pair(0.02, 0.18, 0.3, 0.73, y - 0.02, z, K.acc, 1); K.pair(0.035, 0.36, 0.12, 0.36, y - 0.18, z + 0.02, DARK, 1);
    },
    trim(K) { seams(K, [[0.66, 0.86], [0.64, 1.4], [0.6, 2.0], [0, 2.04]], [[0.58, -1.68], [0.58, -2.12], [0, -2.14]]); rearDoor(K); vents(K, 0.3, 0.5, 1.4, 2, 0.09); scoop(K, 0.24, 0.06, 0.24, K.rf - 0.2); } });

  const nums = (x, y, z, s, ty, tz, ts) => ({ side: { x, y, z, s }, top: { y: ty, z: tz, s: ts, front: 1 } });
  return [
    { id: 'to70', name: 'Rheinau Adler', fort: 'v', faible: 'ls', desc: 'Le grand coupé au nez de requin, un aileron partout où il y avait de la place.', S: ADLER, volant: 'stock', lamp: [0.54, 0.6, 2.16], brake: [0.51, 0.665, -2.155, 0.18, 0.1, 0, 0, 0.07] },
    { id: 'to70', name: 'Valdoro Sprint', fort: 'ls', faible: 'v', desc: 'Petite, légère, toujours sur trois roues dans les virages.', S: SPRINT, volant: 'stock', lamp: [0.53, 0.6, 2.04], brake: [0.53, 0.66, -2.095, 0.1, 0.1, [0.53], 1] },
    { id: 'to95', name: 'Kitano Seido', fort: 'hs', faible: 'tr', desc: 'Basse et lisse, elle garde sa vitesse partout.', S: SEIDO, lamp: [0.57, 0.55, 2.2], brake: [0.565, 0.728, -2.235, 0.32, 0.09] },
    { id: 'to95', name: 'Morvane Mistral', fort: 'tr', faible: 'hs', desc: 'Une berline de famille tout en angles, qui bondit hors des virages.', S: MISTRAL, lamp: [0.51, 0.605, 2.2], brake: [0.64, 0.777, -2.215, 0.24, 0.09] }
  ];
})();
Object.assign(I18N.en, {
  'Le grand coupé au nez de requin, un aileron partout où il y avait de la place.': 'The big shark-nosed coupé, with a wing wherever there was room.', 'Petite, légère, toujours sur trois roues dans les virages.': 'Small, light, always on three wheels in corners.',
  'Basse et lisse, elle garde sa vitesse partout.': 'Low and smooth, it keeps its speed everywhere.', 'Une berline de famille tout en angles, qui bondit hors des virages.': 'A boxy family saloon that leaps out of corners.',
  'Un break : long toit, poupe droite. Cinq cylindres sous le capot.': 'An estate car: long roof, upright tail, five cylinders up front.', 'Un gros coupé au capot long, V8 à l\'avant.': 'A big long-bonnet coupé, V8 up front.',
  'La fourgonnette du boulanger. Le pain tient bon.': 'The baker\'s van. The loaf holds on tight.', 'Un taxi tout rond, damier sur les flancs, lanterne allumée.': 'A round old taxi, chequers on its sides, roof light on.',
  'Le boulanger livre par tous les temps, et jamais une tarte abîmée.': 'The baker delivers in any weather, and never spoils a tart.', 'La nuit, il part du fond de la file et il dépose tout le monde.': 'At night, he starts at the back of the queue and drops everyone off.',
  'Années 70': '1970s', 'Années 90': '1990s', 'Aujourd\'hui': 'Today', 'Ailes élargies': 'Wide arches', 'Super tourisme': 'Super touring', 'Turbo et slicks': 'Turbo and slicks',
  'De vraies voitures de route, allégées et élargies. Elles penchent, elles glissent, elles amusent.': 'Real road cars, lightened and widened. They lean, they slide, they are fun.',
  'Deux litres sans turbo qui hurlent, des berlines au ras du sol : précises et nerveuses.': 'Screaming two-litre engines without a turbo in saloons close to the ground: precise and edgy.',
  'Un moteur turbo, de gros slicks et un grand aileron : les portières se touchent, tout le monde se suit.': 'A turbo engine, big slicks and a large wing: door to door, nose to tail.'
});

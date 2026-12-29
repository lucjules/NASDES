'use strict';
/* =====================================================================
   5u. LES MONOPLACES (docs/VOITURES.md) : Grand Prix (f1), Formule Espoirs (fs), Formule régionale (fr), Monoplaces d'ovale (indy), Formule électrique (fe)
   et Super-modifieds (smod), dessinées comme la stock-car (05t-stockcar.js) : des surfaces, plus des boîtes posées les unes sur les autres.
   Avant : une caisse en savon, des pontons en saucisse, des ailerons en planches, un pilote réduit à une boule.
   - Coque, capot moteur et pontons sont des « nappes » décrites section par section (SPEC) : le cockpit est un vrai trou, avec son
     bourrelet, son baquet, son volant et son pilote ; les pontons ont une entrée d'air creuse ; le capot, une prise d'air creuse.
   - Ailerons profilés qui suivent une courbe (foil), dérives découpées, fond plat et diffuseur, triangles de suspension plats,
     pneus à épaules rondes sur des jantes creuses, disque de frein derrière les rayons.
   - Tout reste dans la seule géométrie de la voiture (GeoBuilder) : aucun appel de dessin en plus ; pièces détachables : 1 aileron
     arrière, 2 aileron avant, 3 et 4 rétroviseurs. Essieux, tailles et place du casque : comme avant (chocs et vue cockpit inchangés).
   Repère : x vers la gauche, y vers le haut, z vers l'avant (m).
   ===================================================================== */
const Monoplace = (() => {
  const DARK = [0.07, 0.08, 0.1], CARB = [0.08, 0.08, 0.09], GLASS = [0.13, 0.19, 0.27], TIRE = [0.05, 0.05, 0.06], FLANK = [0.1, 0.1, 0.12], CHROME = [0.82, 0.84, 0.88], STEEL = [0.72, 0.74, 0.78], GUN = [0.34, 0.34, 0.36], TITAN = [0.12, 0.13, 0.15];
  const BLACK = [0.03, 0.033, 0.04], INNER = [0.16, 0.17, 0.19], SEAT = [0.085, 0.09, 0.105], BELT = [0.72, 0.09, 0.12], SCREEN = [0.1, 0.32, 0.6], RED = [1, 0.15, 0.15], GOLD = [0.86, 0.66, 0.1], ALU = [0.6, 0.62, 0.66], TAN = [0.42, 0.24, 0.12];
  const sp = (a, b, t) => a + (b - a) * t, SG = [1, -1];

  /* ---------- les formes : chaque ligne est une section, de l'avant vers l'arrière ----------
     tub   [z, demi-largeur, bas, haut] : coque et nez ; e : arrondi (2 : ovale, 4 : presque carré) ; hole [milieu, demi-longueur, demi-largeur] : cockpit
     cover [z, demi-largeur, haut, pincement du haut] : capot moteur ; intake [z, y, demi-largeur, demi-hauteur] : prise d'air
     pod   [z, bord extérieur, bas, haut, creux du bas] : ponton ; mouth : épaisseur de la lèvre de l'entrée d'air
     floor [z, demi-largeur, hauteur] : fond plat, puis diffuseur
     rim   'cover' (couronne ajourée), 'aero' (disque plein à ouïes), 'twin' (branches par deux) ; hub, hub2 : couleurs (1 : accent), sauf choix du joueur
     wh    [x, z, rayon, largeur, rayon de jante] : roues avant et arrière */
  const SPEC = {
    f1: {
      e: 2.7, stripe: 0.075, hole: [0.06, 0.54, 0.25],
      tub: [[2.7, 0.075, 0.165, 0.245], [2.5, 0.1, 0.16, 0.3], [2.1, 0.135, 0.165, 0.39], [1.6, 0.18, 0.165, 0.49], [1.1, 0.23, 0.15, 0.555], [0.65, 0.29, 0.13, 0.595], [0.1, 0.355, 0.11, 0.625], [-0.5, 0.36, 0.1, 0.63], [-1.1, 0.27, 0.1, 0.56], [-1.7, 0.15, 0.14, 0.45], [-2.15, 0.09, 0.24, 0.42], [-2.42, 0.07, 0.28, 0.4]],
      mid: [[2.7, 0.2], [1.6, 0.34], [0.65, 0.42], [-2.42, 0.42]],
      cover: [[-0.52, 0.2, 0.995, 0.3], [-0.9, 0.265, 0.985, 0.45], [-1.3, 0.24, 0.86, 0.5], [-1.7, 0.16, 0.7, 0.45], [-2.05, 0.09, 0.56, 0.3], [-2.2, 0.075, 0.52, 0.2]], intake: [-0.42, 0.885, 0.105, 0.095],
      fin: [[-0.95, 0.96], [-1.05, 1.0], [-2.1, 0.93], [-2.16, 0.86], [-2.1, 0.52], [-0.95, 0.9]],
      pod: [[0.46, 0.69, 0.33, 0.565, 0.12], [0.2, 0.745, 0.17, 0.575, 0.28], [-0.35, 0.76, 0.12, 0.55, 0.3], [-0.85, 0.69, 0.11, 0.47, 0.2], [-1.25, 0.52, 0.11, 0.37, 0.12], [-1.65, 0.34, 0.12, 0.28, 0.05], [-1.95, 0.24, 0.13, 0.22, 0]], mouth: 0.032,
      floor: [[0.78, 0.3, 0.075], [0.66, 0.55, 0.075], [0.45, 0.68, 0.07], [0, 0.79, 0.065], [-1.05, 0.8, 0.065], [-1.28, 0.7, 0.065], [-1.38, 0.52, 0.07], [-1.7, 0.52, 0.1], [-2.05, 0.52, 0.2], [-2.3, 0.52, 0.31]], fences: 4,
      wh: [[0.83, 1.85, 0.36, 0.305, 0.235], [0.78, -1.75, 0.36, 0.405, 0.235]], rim: 'cover', hub: [0.3, 0.31, 0.34], hub2: [0.17, 0.175, 0.19], spokes: 10, head: [0, 0.72, -0.18, 0.88], halo: [0, 0],
      fw: { span: 0.95, n: 4, le: 2.74, sweep: 0.2, chord: [0.42, 0.36], y: [0.085, 0.1], ang: [0.04, 0.2, 0.42, 0.62], root: 0.13, plate: [[2.7, 0.045], [2.2, 0.045], [2.2, 0.2], [2.3, 0.29], [2.44, 0.27], [2.66, 0.12]] },
      mirror: [0.5, 0.71, 0.36], cam: [0, 1.02, -0.6]
    },
    fr: {
      e: 2.9, stripe: 0.075, hole: [0.04, 0.52, 0.235],
      tub: [[2.34, 0.08, 0.17, 0.26], [2.1, 0.105, 0.165, 0.32], [1.7, 0.135, 0.16, 0.41], [1.2, 0.18, 0.15, 0.5], [0.65, 0.255, 0.13, 0.575], [0.1, 0.33, 0.11, 0.61], [-0.5, 0.335, 0.1, 0.61], [-0.95, 0.26, 0.1, 0.53], [-1.4, 0.15, 0.13, 0.43], [-1.8, 0.1, 0.2, 0.4], [-2.08, 0.08, 0.26, 0.38]],
      mid: [[2.34, 0.21], [1.2, 0.35], [0.65, 0.41], [-2.08, 0.41]],
      cover: [[-0.52, 0.19, 0.965, 0.35], [-0.85, 0.235, 0.94, 0.5], [-1.2, 0.2, 0.8, 0.5], [-1.55, 0.13, 0.63, 0.4], [-1.85, 0.085, 0.5, 0.2]], intake: [-0.43, 0.87, 0.09, 0.08],
      pod: [[0.32, 0.6, 0.2, 0.52, 0.06], [0.05, 0.655, 0.12, 0.53, 0.14], [-0.45, 0.66, 0.1, 0.49, 0.14], [-0.8, 0.58, 0.1, 0.42, 0.1], [-1.05, 0.44, 0.11, 0.35, 0.05], [-1.4, 0.26, 0.12, 0.26, 0]], mouth: 0.03,
      floor: [[0.7, 0.28, 0.075], [0.45, 0.6, 0.07], [0.1, 0.69, 0.065], [-0.75, 0.7, 0.065], [-0.96, 0.6, 0.065], [-1.04, 0.51, 0.07], [-1.45, 0.5, 0.1], [-1.95, 0.5, 0.24]], fences: 2,
      wh: [[0.79, 1.4, 0.28, 0.24, 0.175], [0.745, -1.35, 0.29, 0.33, 0.175]], hub: [0.9, 0.9, 0.88], spokes: 7, head: [0, 0.72, -0.18, 0.88], halo: [-0.02, 0],
      fw: { span: 0.81, n: 2, le: 2.42, sweep: 0.12, chord: [0.36, 0.32], y: [0.085, 0.09], ang: [0.06, 0.34], root: 0.12, plate: [[2.42, 0.045], [1.96, 0.045], [1.96, 0.22], [2.2, 0.22], [2.42, 0.13]] },
      mirror: [0.46, 0.69, 0.3], cam: [0, 0.985, -0.58]
    },
    fs: {          // Formule Espoirs : plus courte et plus simple que la Grand Prix ; aileron de requin, deux grandes lames derrière, volet mobile
      e: 2.8, stripe: 0.08, hole: [0.05, 0.53, 0.245],
      tub: [[2.52, 0.08, 0.165, 0.25], [2.3, 0.105, 0.16, 0.315], [1.9, 0.14, 0.16, 0.405], [1.4, 0.185, 0.155, 0.505], [0.9, 0.24, 0.14, 0.565], [0.5, 0.29, 0.125, 0.6], [0.1, 0.345, 0.11, 0.62], [-0.5, 0.35, 0.1, 0.622], [-1.05, 0.265, 0.1, 0.55], [-1.55, 0.15, 0.135, 0.44], [-1.95, 0.1, 0.22, 0.41], [-2.22, 0.075, 0.27, 0.39]],
      mid: [[2.52, 0.205], [1.4, 0.345], [0.5, 0.415], [-2.22, 0.415]],
      cover: [[-0.52, 0.2, 0.985, 0.3], [-0.88, 0.25, 0.965, 0.46], [-1.25, 0.22, 0.83, 0.5], [-1.6, 0.15, 0.66, 0.42], [-1.9, 0.09, 0.53, 0.28], [-2.05, 0.075, 0.49, 0.2]], intake: [-0.42, 0.88, 0.1, 0.09],
      fin: [[-0.9, 0.93], [-1.0, 0.975], [-1.78, 0.93], [-1.9, 0.84], [-1.86, 0.5], [-0.9, 0.88]],
      pod: [[0.4, 0.63, 0.27, 0.545, 0.1], [0.14, 0.705, 0.15, 0.555, 0.2], [-0.4, 0.72, 0.11, 0.52, 0.22], [-0.82, 0.635, 0.1, 0.44, 0.15], [-1.12, 0.48, 0.11, 0.36, 0.08], [-1.5, 0.3, 0.12, 0.27, 0.02], [-1.76, 0.21, 0.13, 0.22, 0]], mouth: 0.031,
      floor: [[0.76, 0.29, 0.075], [0.52, 0.62, 0.07], [0.1, 0.75, 0.065], [-0.88, 0.76, 0.065], [-1.06, 0.64, 0.065], [-1.14, 0.51, 0.07], [-1.55, 0.5, 0.1], [-2.12, 0.5, 0.28]], fences: 3,
      wh: [[0.795, 1.6, 0.355, 0.305, 0.232], [0.745, -1.535, 0.355, 0.405, 0.232]], rim: 'twin', hub: [0.2, 0.205, 0.22], spokes: 12, head: [0, 0.72, -0.18, 0.88], halo: [-0.01, 0],
      fw: { span: 0.9, n: 3, le: 2.6, sweep: 0.16, chord: [0.4, 0.35], y: [0.085, 0.095], ang: [0.05, 0.27, 0.48], root: 0.13, plate: [[2.56, 0.045], [2.1, 0.045], [2.08, 0.22], [2.2, 0.28], [2.38, 0.25], [2.54, 0.12]] },
      rw: { els: [[0.48, 0.775, -2.2, 0.31, 0.18, 2, 0.015], [0.48, 0.42, -2.14, 0.17, 0.27, 0]], px: 0.485, plate: [[-2.08, 0.56], [-2.08, 0.9], [-2.15, 0.985], [-2.6, 0.985], [-2.64, 0.92], [-2.62, 0.62], [-2.5, 0.44], [-2.44, 0.29], [-2.2, 0.29], [-2.16, 0.44]], pc: 0, posts: [[[0.05, 0.36, -2.12], [0.05, 0.76, -2.32], 0.03]] },
      flaps: [{ part: 1, y: 0.905, z: -2.35, a: 0.5, c: 0.22, w: 0.94, open: 0.45 }],
      mirror: [0.48, 0.7, 0.33], cam: [0, 1.0, -0.6]
    },
    indy: {
      e: 3, stripe: 0.085, hole: [-0.05, 0.56, 0.255],
      tub: [[2.5, 0.075, 0.17, 0.25], [2.2, 0.115, 0.165, 0.335], [1.75, 0.16, 0.165, 0.45], [1.2, 0.22, 0.15, 0.56], [0.7, 0.29, 0.13, 0.635], [0.1, 0.36, 0.11, 0.66], [-0.55, 0.365, 0.1, 0.66], [-1.0, 0.29, 0.1, 0.6], [-1.5, 0.17, 0.13, 0.48], [-1.95, 0.11, 0.2, 0.42], [-2.3, 0.08, 0.26, 0.39]],
      mid: [[2.5, 0.2], [1.75, 0.31], [0.7, 0.42], [-2.3, 0.42]],
      cover: [[-0.62, 0.25, 1.0, 0.32], [-1.0, 0.27, 0.93, 0.5], [-1.4, 0.23, 0.79, 0.5], [-1.8, 0.14, 0.62, 0.4], [-2.1, 0.09, 0.49, 0.2]], intake: [-0.54, 0.93, 0.12, 0.062],
      pod: [[0.42, 0.72, 0.2, 0.53, 0.05], [0.15, 0.83, 0.12, 0.55, 0.13], [-0.35, 0.86, 0.1, 0.5, 0.16], [-0.75, 0.78, 0.1, 0.42, 0.12], [-1.02, 0.54, 0.1, 0.36, 0.06], [-1.4, 0.32, 0.11, 0.28, 0.02], [-1.75, 0.2, 0.13, 0.22, 0]], mouth: 0.035,
      floor: [[0.8, 0.3, 0.075], [0.5, 0.74, 0.07], [0.1, 0.9, 0.065], [-0.72, 0.92, 0.065], [-0.95, 0.76, 0.065], [-1.05, 0.55, 0.07], [-1.5, 0.55, 0.1], [-2.15, 0.55, 0.28]], fences: 1,
      wh: [[0.815, 1.55, 0.32, 0.29, 0.195], [0.785, -1.45, 0.34, 0.38, 0.2]], spokes: 5, head: [0, 0.79, -0.25, 0.9], screen: 1,
      fw: { span: 0.93, n: 3, le: 2.6, sweep: 0.06, chord: [0.4, 0.38], y: [0.09, 0.1], ang: [0.05, 0.3, 0.52], root: 0.14, plate: [[2.6, 0.045], [2.08, 0.045], [2.08, 0.3], [2.3, 0.31], [2.6, 0.16]] },
      mirror: [0.53, 0.75, 0.32], cam: [0, 1.02, -0.72]
    },
    fe: {
      e: 4.2, stripe: 0.08, hole: [0.06, 0.52, 0.24],
      tub: [[2.56, 0.03, 0.17, 0.2], [2.2, 0.1, 0.155, 0.28], [1.75, 0.15, 0.15, 0.39], [1.2, 0.2, 0.14, 0.5], [0.65, 0.27, 0.13, 0.585], [0.1, 0.33, 0.11, 0.625], [-0.5, 0.34, 0.1, 0.64], [-1.0, 0.27, 0.1, 0.6], [-1.5, 0.16, 0.13, 0.5], [-1.95, 0.09, 0.22, 0.43], [-2.3, 0.05, 0.28, 0.38]],
      mid: [[2.56, 0.185], [1.2, 0.34], [0.65, 0.4], [-2.3, 0.4]],
      cover: [[-0.5, 0.2, 0.93, 0.5], [-0.85, 0.25, 0.9, 0.7], [-1.3, 0.19, 0.78, 0.75], [-1.8, 0.1, 0.62, 0.7], [-2.2, 0.05, 0.48, 0.4]],
      fin: [[-0.8, 0.86], [-1.25, 0.95], [-2.12, 0.93], [-2.2, 0.86], [-2.15, 0.46], [-0.85, 0.82]],
      pod: [[0.5, 0.42, 0.3, 0.42, 0.02], [0.2, 0.61, 0.17, 0.47, 0.12], [-0.3, 0.71, 0.12, 0.47, 0.2], [-0.75, 0.68, 0.11, 0.42, 0.18], [-0.98, 0.5, 0.11, 0.37, 0.1], [-1.35, 0.33, 0.12, 0.31, 0.04], [-1.8, 0.16, 0.18, 0.27, 0]], mouth: 0.022,
      floor: [[1.0, 0.16, 0.08], [0.6, 0.42, 0.075], [0.1, 0.72, 0.065], [-0.7, 0.74, 0.065], [-0.92, 0.62, 0.065], [-1.0, 0.47, 0.07], [-1.45, 0.47, 0.1], [-2.1, 0.47, 0.3]], fences: 1,
      wh: [[0.705, 1.62, 0.33, 0.25, 0.225], [0.69, -1.35, 0.34, 0.29, 0.23]], rim: 'aero', hub: 1, hub2: [0.5, 0.52, 0.56], spokes: 6, head: [0, 0.72, -0.15, 0.88], halo: [0, 0.03],
      fw: { span: 0.8, n: 2, le: 2.6, sweep: 0.42, chord: [0.3, 0.2], y: [0.1, 0.13], ang: [0.04, 0.2], root: 0.06, plate: [[2.2, 0.06], [1.98, 0.06], [1.96, 0.26], [2.08, 0.25]] },
      mirror: [0.44, 0.7, 0.34], cam: [0, 0.95, -0.56]
    }
  };
  /* volet mobile du Grand Prix : lu par drsFlap (05f-gp.js) */
  const FLAP = { part: 1, y: 0.92, z: -2.5, a: 0.5, c: 0.22, w: 0.98, open: 0.45 };

  /* courbe lisse et sans dépassement (pentes limitées) qui passe par des lignes [z, valeurs…] rangées de l'avant vers l'arrière */
  function track(R) {
    const n = R.length, m = R[0].length, D = R.map(() => new Array(m).fill(0));
    for (let k = 1; k < m; k++) for (let i = 1; i < n - 1; i++) {
      const a = (R[i][k] - R[i - 1][k]) / (R[i][0] - R[i - 1][0]), b = (R[i + 1][k] - R[i][k]) / (R[i + 1][0] - R[i][0]); D[i][k] = a * b > 0 ? 2 * a * b / (a + b) : 0;
    }
    for (let k = 1; k < m; k++) { D[0][k] = (R[1][k] - R[0][k]) / (R[1][0] - R[0][0]); D[n - 1][k] = (R[n - 1][k] - R[n - 2][k]) / (R[n - 1][0] - R[n - 2][0]); }
    return (z) => {
      let i = 0; while (i < n - 2 && z < R[i + 1][0]) i++;
      const h = R[i + 1][0] - R[i][0], t = clamp((z - R[i][0]) / h, 0, 1), t2 = t * t, t3 = t2 * t, o = [z];
      for (let k = 1; k < m; k++) o.push((2 * t3 - 3 * t2 + 1) * R[i][k] + (t3 - 2 * t2 + t) * h * D[i][k] + (3 * t2 - 2 * t3) * R[i + 1][k] + (t3 - t2) * h * D[i + 1][k]);
      return o;
    };
  }
  /* sections : toutes celles de SPEC, puis des sections intermédiaires, n en tout au moins */
  const cuts = (z1, z0, n, keep) => { const o = [z1, z0, ...(keep || [])]; for (let i = 1; i < n; i++) o.push(sp(z1, z0, i / n)); const K = new Set([z1, z0, ...(keep || [])]), gap = (z1 - z0) / n * 0.6; o.sort((a, b) => b - a); const q = []; for (const z of o) { const l = q[q.length - 1]; if (l === undefined || l - z > gap || (K.has(z) && K.has(l) && l - z > 0.006)) q.push(z); else if (K.has(z) && !K.has(l)) q[q.length - 1] = z; } return q; };

  /* outils de dessin d'une voiture : formes posées dans son GeoBuilder */
  function kit(bodyHex, accentHex, lv) {
    const L = CarLOD.lv, B = new GeoBuilder(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), body = rgb(bodyHex), acc = rgb(accentHex), pt = bodyColorFn(lv.pat || 'stripe', body, acc, DARK, -9, 0.5);
    const K = { L, B, body, acc, hub: lv.rim === -1 ? acc : lv.rim != null ? rgb(lv.rim) : [0.62, 0.65, 0.7], suit: suitCol(acc), glove: CUR_LV && CUR_LV.glv >= 0 ? rgb(CUR_LV.glv) : BLACK, C: { DARK, CARB, GLASS, CHROME, STEEL, GUN, TITAN, BLACK, INNER, SEAT, RED, GOLD, ALU, TAN }, track, cuts, sp, SG };
    /* peinture : zone 0 bas du flanc, 1 haut du flanc, 2 bande du dessus ; x ramené aux bandes de bodyColorFn, dont les bords tombent sur les lignes de la nappe */
    K.paint = (zone, x, z) => (zone === 2 ? pt(x, 0.9, z, 0, 1, 0) : pt(0.9, zone ? 0.62 : 0.38, z, 1, 0, 0));
    const near = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 < 1e-9;
    const tri = (a, b, c, col, h, mask, part) => { if (near(a, b) || near(b, c) || near(a, c)) return; B.tri(a, b, c, col, h); const n = B.m.length; if (!mask) B.m[n - 1] = B.m[n - 2] = B.m[n - 3] = 0; if (part) B.q[n - 1] = B.q[n - 2] = B.q[n - 3] = part; };
    /* nappe de points P[i][j] ; out(x, y, z, i, j) : direction vers l'extérieur ; colF : couleur, ou fonction (i, j, x, y, z) */
    K.grid = (P, colF, out, mask, part) => {
      for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[i].length; j++) {
        const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1], x = (a[0] + b[0] + c[0] + d[0]) / 4, y = (a[1] + b[1] + c[1] + d[1]) / 4, z = (a[2] + b[2] + c[2] + d[2]) / 4;
        const h = typeof out === 'function' ? out(x, y, z, i, j) : out, col = typeof colF === 'function' ? colF(i, j, x, y, z) : colF; tri(a, b, c, col, h, mask, part); tri(a, c, d, col, h, mask, part);
      }
    };
    K.geo = (g, x, y, z, col, part) => B.addGeo(g, M.makeTranslation(x, y, z), () => col, 0, part || 0);
    K.box = (w, h, l, x, y, z, col, part, rx) => { const g = new THREE.BoxGeometry(w, h, l); if (rx) g.rotateX(rx); K.geo(g, x, y, z, col, part); };
    K.cylX = (r, w, x, y, z, col, n, part) => K.geo(new THREE.CylinderGeometry(r, r, w, n || (L >= 3 ? 20 : 10)).rotateZ(Math.PI / 2), x, y, z, col, part);
    K.tube = (pts, r, col, part, seg) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.3); B.addGeo(new THREE.TubeGeometry(c, seg || (pts.length - 1) * [1, 2, 2, 5, 7][L], r, [3, 4, 5, 8, 10][L], false), I, () => col, 0, part || 0); };
    /* bras de suspension profilé : corde ch dans le sens de la marche, épaisseur th */
    K.arm = (a, b, ch, th, col, part) => {
      if (L < 2) { CarFinish.bar(B, a, b, ch * 0.7, col || DARK, part); return; }
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); if (l < 0.02) return; const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      B.addGeo(new THREE.CylinderGeometry(0.5, 0.5, l, L >= 4 ? 8 : L >= 3 ? 6 : 4, 1, true), new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(th, 1, ch)), () => col || DARK, 0, part || 0);
    };
    /* élément d'aileron : stations [x, y, z du bord d'attaque, corde, angle] ; épaisseur th (part de la corde), ventre bombé vers le bas */
    K.foil = (S, th, col, part) => {
      const n = [1, 1, 2, 4, 8][L], P = S.map(([x, y, z, c, a]) => {
        const o = [], ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => o.push([x, y + c * (u * sa + v * ca), z - c * (u * ca - v * sa)]);
        const t = (u) => th * (1.5 * Math.sqrt(Math.max(0, u)) - 1.0 * u - 0.5 * u * u) + 0.004 / c, cb = (u) => -0.32 * th * Math.sin(Math.PI * u);
        for (let i = 0; i <= n; i++) { const u = (i / n) ** 1.4; at(u, cb(u) + t(u) * 0.35); } for (let i = n; i >= 0; i--) { const u = (i / n) ** 1.4; at(u, cb(u) - t(u) * 0.65); } o.push(o[0]); o.c = [x, y + c * 0.5 * sa, z - c * 0.5 * ca]; return o;
      });
      for (let i = 0; i + 1 < P.length; i++) { const c0 = P[i].c, c1 = P[i + 1].c, cy = (c0[1] + c1[1]) / 2, cz = (c0[2] + c1[2]) / 2, a = (S[i][4] + S[i + 1][4]) / 2; K.grid([P[i], P[i + 1]], col, (x, y, z, k, j) => (j < n ? [0, Math.cos(a), Math.sin(a)] : j === n ? [0, 0, -1] : j <= 2 * n ? [0, -Math.cos(a), -Math.sin(a)] : [0, 0, 1]), 0, part); }
      for (const [e, s] of [[P[0], Math.sign(P[0].c[0] - P[P.length - 1].c[0])], [P[P.length - 1], Math.sign(P[P.length - 1].c[0] - P[0].c[0])]]) for (let i = 0; i < n; i++) { tri(e[i], e[i + 1], e[2 * n - i], col, [s, 0, 0], 0, part); tri(e[i], e[2 * n - i], e[2 * n + 1 - i], col, [s, 0, 0], 0, part); }
    };
    /* plaque verticale découpée (dérive, aileron de requin) : contour [z, y], épaisseur w, centrée en x ; lean : elle penche vers l'extérieur avec la hauteur */
    K.plate = (C, x, w, col, part, lean) => {
      const sh = new THREE.Shape(C.map((p) => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, steps: 1 }), y0 = Math.min(...C.map((p) => p[1]));
      deform(g, (p) => { const X = p.z - w / 2, Z = p.x; p.x = X + (lean || 0) * (p.y - y0); p.z = Z; });
      const ix = g.index; if (ix) for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } else for (const k of ['position', 'normal', 'uv']) { const A = g.attributes[k], s = A.itemSize; for (let i = 0; i < A.count; i += 3) for (let q = 0; q < s; q++) { const t = A.array[i * s + q]; A.array[i * s + q] = A.array[(i + 1) * s + q]; A.array[(i + 1) * s + q] = t; } }
      K.geo(g, x, 0, 0, col, part);
    };
    /* section en ovale carré : [demi-largeur, bas, haut], arrondi e, pincement du haut tp ; renvoie des points du bas (x = 0) vers le haut,
       avec une ligne exacte à la hauteur mid (limite des couleurs) et une autre au bord de la bande du dessus ; arrêtée à x = ow (cockpit) */
    K.ring = (w, yb, yt, e, tp, mid, xs, ow, N) => {
      const yc = sp(yb, yt, 0.45), Q = [], T = 72;
      for (let i = 0; i <= T; i++) { const a = -Math.PI / 2 + Math.PI * i / T, c = Math.abs(Math.cos(a)) ** (2 / e), s = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / e), y = s < 0 ? yc + (yc - yb) * s : yc + (yt - yc) * s; Q.push([w * c * (1 - tp * clamp((y - yc) / (yt - yc), 0, 1) ** 1.3), y]); }
      let end = T; if (ow > 0) { end = Math.ceil(T / 2); while (end < T && Q[end + 1][0] > ow) end++; if (end < T) { const a = Q[end], b = Q[end + 1], t = clamp((a[0] - ow) / Math.max(1e-6, a[0] - b[0]), 0, 1); Q[end + 1] = [sp(a[0], b[0], t), sp(a[1], b[1], t)]; end++; } }
      const len = [0]; for (let i = 1; i <= end; i++) len.push(len[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
      const at = (l) => { let i = 0; while (i < end - 1 && len[i + 1] < l) i++; const t = clamp((l - len[i]) / Math.max(1e-6, len[i + 1] - len[i]), 0, 1); return [sp(Q[i][0], Q[i + 1][0], t), sp(Q[i][1], Q[i + 1][1], t)]; };
      const find = (f, i0) => { for (let i = i0; i < end; i++) { const a = f(Q[i]), b = f(Q[i + 1]); if (a < 0 && b >= 0) return len[i] + (len[i + 1] - len[i]) * a / (a - b); } return -1; };
      const E = len[end]; let l0 = find((p) => p[1] - (yb + 0.12 * (yt - yb)), 0), l1 = find((p) => p[1] - mid, 0), l2 = find((p) => xs - p[0], Math.round(T * 0.55)); if (l0 < 0) l0 = 0; if (l1 < 0) l1 = E * 0.45; l1 = Math.max(l1, l0 + 0.004); if (l2 < 0) l2 = E; l2 = Math.max(l2, l1 + 0.004); l2 = Math.min(l2, E);
      const o = []; for (const [a, b, n] of [[0, l0, N[0]], [l0, l1, N[1]], [l1, l2, N[2]], [l2, E, N[3]]]) for (let i = 0; i < n; i++) o.push(at(sp(a, b, i / n))); o.push(at(E)); return o;
    };
    /* détails posés sur une nappe déjà dessinée : P[i] : ligne de points à la hauteur Zs[i]. at(z, u) : point de la tôle (u : 0 en bas, 1 en haut) et sa normale */
    K.skin = (P, Zs) => {
      const row = (z) => { let i = 0; while (i < Zs.length - 2 && z < Zs[i + 1]) i++; const t = clamp((z - Zs[i]) / (Zs[i + 1] - Zs[i]), 0, 1); return P[i].map((p, j) => [sp(p[0], P[i + 1][j][0], t), sp(p[1], P[i + 1][j][1], t), z]); };
      const nor = (r, j) => { const a = r[Math.max(0, j - 1)], b = r[Math.min(r.length - 1, j + 1)], c = r[r.length >> 1], m = [(r[0][0] + r[r.length - 1][0]) / 2, (r[0][1] + r[r.length - 1][1]) / 2]; let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny) || 1; if (nx * (c[0] - m[0]) + ny * (c[1] - m[1]) < 0 && Math.abs(c[0] - m[0]) > 0.01) { nx = -nx; ny = -ny; } return [nx / l, ny / l, 0]; };
      const at = (z, u) => { const q = row(z), k = u * (q.length - 1), j = Math.min(q.length - 2, Math.floor(k)), t = k - j, n = nor(q, Math.round(k)); return [[sp(q[j][0], q[j + 1][0], t), sp(q[j][1], q[j + 1][1], t), z], n]; };
      return { at,
        seam: (z, u0, u1, w, col) => { const q = row(z), n = q.length - 1, o = [w || 0.006, -(w || 0.006)].map((d) => row(z + d / 2).map((p, j) => { const m = nor(q, j); return [p[0] + m[0] * 0.0028, p[1] + m[1] * 0.0028, p[2]]; }).slice(Math.round((u0 || 0) * n), Math.round((u1 == null ? 1 : u1) * n) + 1)), c = nor(q, n >> 1); K.grid(o, col || BLACK, (x, y) => { let b = 0, e = 1e9; q.forEach((p, j) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < e) { e = d; b = j; } }); return nor(q, b) || c; }, 0); },
        dot: (z, u, r0, col) => { const [a, n] = at(z, u), g = new THREE.CircleGeometry(r0 || 0.008, L > 2 ? 7 : 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n))); K.geo(g, a[0] + n[0] * 0.0045, a[1] + n[1] * 0.0045, a[2], col || STEEL); } };
    };
    K.zone = (N) => (j) => (j < N[0] ? -1 : j < N[0] + N[1] ? 0 : j < N[0] + N[1] + N[2] ? 1 : 2);
    /* roue : pneu lisse aux épaules rondes, jante creuse, disque de frein derrière les rayons, écrou ; x : milieu du pneu */
    K.wheel = (s, x, z, r, w, rr, spokes, T) => {
      const h = w / 2, n = [8, 12, 14, 22, 32][L], X = s * x, xo = s * (x + h), dx = h - Math.min(0.1, w * 0.32); WHEEL_LOG.push({ x: s * (x + h - 0.01), y: r, z, r: rr * 0.8, xi: s * (x - h), gx: s * (x + dx + 0.008), own: 1 });
      const lathe = (P, col) => { const g = new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(p[0], p[1])), n); g.rotateZ(s > 0 ? -Math.PI / 2 : Math.PI / 2); B.addGeo(g, M.makeTranslation(X, r, z), col, 0); };
      const sh = T && T.sh ? T.sh : Math.min(0.05, w * 0.16), tyre = (cx, cy, cz, nx) => (Math.abs(nx) > 0.75 ? FLANK : TIRE), band = () => { if (!T || T.mark) CarFinish.tyreBand(B, xo, r, z, T); };          // T : pneus d'une autre époque (05u-epoques.js), { cut : rainures [nombre, demi-largeur, profondeur], mark : lettres sur le flanc, sh : épaule, ears : écrou papillon }
      if (L < 2) { lathe(L ? [[rr, -h], [r - 0.02, -h], [r, -h + 0.04], [r, h - 0.04], [r - 0.02, h], [rr, h]] : [[rr, -h], [r, -h], [r, h], [rr, h]], tyre); lathe(L ? [[rr, h], [rr * 0.93, h - 0.03], [0, h - 0.05]] : [[rr, h], [0, h - 0.03]], (cx, cy, cz) => (Math.hypot(cy - r, cz - z) > rr * 0.8 || Math.floor((Math.atan2(cy - r, cz - z) + TAU) / TAU * n) & 1 ? K.hub : BLACK)); lathe([[0, -h], [rr, -h]], () => BLACK); band(); return; }
      const cuts3 = !T || !T.cut || L < 3 ? [[r, 0]] : Array.from({ length: T.cut[0] }, (_, i) => { const u = (i + 0.5 - T.cut[0] / 2) / T.cut[0] * 2 * (h - sh * 1.4), [, b, d] = T.cut; return [[r, u - b - 0.002], [r - d, u - b], [r - d, u + b], [r, u + b + 0.002]]; }).flat();          // rainures creusées dans la bande de roulement
      lathe(L > 2 ? [[rr - 0.004, -h + 0.012], [rr + 0.012, -h], [r - sh * 1.1, -h + 0.002], [r - sh * 0.35, -h + sh * 0.35], [r - 0.002, -h + sh * 1.2], ...cuts3, [r - 0.002, h - sh * 1.2], [r - sh * 0.35, h - sh * 0.35], [r - sh * 1.1, h - 0.002], [rr + 0.012, h], [rr - 0.004, h - 0.012]]
        : [[rr - 0.004, -h], [r - sh * 0.9, -h], [r, -h + sh], [r, h - sh], [r - sh * 0.35, h - sh * 0.35], [r - sh * 1.1, h - 0.002], [rr - 0.004, h]], T && T.cut ? (cx, cy, cz, nx) => (Math.hypot(cy - r, cz - z) < r * Math.cos(Math.PI / n) - 0.006 && Math.abs(cx - X) < h - sh * 1.3 ? BLACK : tyre(cx, cy, cz, nx)) : tyre);
      lathe(L > 2 ? [[rr, h - 0.014], [rr + 0.004, h + 0.002], [rr - 0.01, h + 0.002], [rr - 0.022, dx - 0.02]] : [[rr + 0.004, h - 0.002], [rr - 0.012, h + 0.002], [rr - 0.022, dx - 0.02]], () => K.hub);          // rebord et creux de la jante
      lathe([[rr - 0.02, dx - 0.02], [0, dx - 0.021]], () => BLACK); lathe([[0, -h + 0.006], [rr, -h + 0.006]], () => BLACK);
      lathe(L > 3 ? [[rr * 0.8, dx - 0.012], [rr * 0.8, dx], [rr * 0.44, dx], [rr * 0.44, dx - 0.012]] : [[rr * 0.8, dx], [rr * 0.44, dx]], () => GUN);          // disque
      const st = CUR_LV ? CUR_LV.rimSt | 0 : 0;
      if (CUR_LV && st) rimSpokes(B, M, s * (x + h - 0.03), r, z, rr * 0.98, K.hub);          // jantes choisies par le joueur
      else if (K.rimSt === 'cover' || K.rimSt === 'aero') {          // jante carénée : Grand Prix récents (couronne ajourée), Formule électrique (disque plein à grandes ouïes)
        const m = [0, 0, 20, 30, 40][L], ae = K.rimSt === 'aero', g = new THREE.LatheGeometry([[rr - 0.012, h - 0.012], [rr * 0.84, h - 0.006], [rr * (ae ? 0.45 : 0.62), h - 0.006], [rr * 0.24, h - 0.028]].map((q) => new THREE.Vector2(q[0], q[1])), m); g.rotateZ(s > 0 ? -Math.PI / 2 : Math.PI / 2);
        B.addGeo(g, M.makeTranslation(X, r, z), (cx, cy, cz) => { const q = Math.hypot(cy - r, cz - z) / rr, i = Math.floor((Math.atan2(cy - r, cz - z) + TAU) / TAU * m) % m; return q > 0.86 ? K.hub : q > (ae ? 0.47 : 0.65) ? ((ae ? i % (m / 5) < m / 10 : i % (m / 10) < 1) ? BLACK : K.hub2) : ae ? K.hub : K.hub2; }, 0); }
      else { const k = L >= 3 ? spokes : K.rimSt === 'twin' ? Math.min(8, spokes) : Math.min(5, spokes), a = rr * 0.17, l = rr - 0.012 - a, R = new THREE.Matrix4(), ww = Math.max(0.018, 0.9 * rr / k * 0.42);
        for (let i = 0; i < k; i++) { const g = new THREE.BoxGeometry(0.02, l, K.rimSt === 'twin' ? ww * 0.75 : ww, 1, L >= 4 ? 3 : L >= 3 ? 2 : 1, 1); deform(g, (p) => { const u = p.y / l + 0.5; p.z *= 1.25 - 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.1)); p.x += s * (h - 0.012 - 0.03 * Math.max(0, 1 - u) ** 1.5); }); g.translate(0, a + l / 2, 0); R.makeRotationX((K.rimSt === 'twin' ? (i >> 1) * 2 + (i & 1 ? 0.62 : 0) : i) * TAU / k).premultiply(M.makeTranslation(X, r, z)); B.addGeo(g, R, () => K.hub, 0); } }
      K.cylX(rr * 0.24, 0.03, s * (x + h - 0.045), r, z, K.hub, L >= 3 ? 20 : 8); if (T && T.ears) { K.cylX(rr * 0.15, 0.05, s * (x + h - 0.025), r, z, CHROME, 10); if (L >= 3) for (let i = 0; i < 3; i++) { const g = new THREE.BoxGeometry(0.014, rr * 0.3, 0.02).translate(0, rr * 0.24, 0).rotateX(i * TAU / 3 + 0.4); K.geo(g, s * (x + h - 0.006), r, z, CHROME); } } else K.cylX(rr * 0.12, 0.045, s * (x + h - 0.03), r, z, GOLD, 6);
      band();
    };
    /* roue : ce qui la porte (écope de frein, porte-moyeu), hors du cylindre qui tourne */
    K.duct = (s, xi, z, r, rr) => { if (L < 1) { K.box(0.2, 0.06, 0.06, s * (xi - 0.09), r, z, GUN); return; } const x = s * (xi - 0.055); K.cylX(rr * 0.92, 0.05, x, r, z, CARB, [0, 6, 8, 20, 20][L]); K.cylX(0.035, 0.16, s * (xi - 0.03), r, z, GUN, L > 2 ? 8 : 4); if (L >= 2) { K.box(0.07, rr * 0.9, 0.1, s * (xi - 0.075), r + 0.01, z + rr * 0.72, CARB); K.box(0.05, rr * 0.62, 0.012, s * (xi - 0.075), r + 0.01, z + rr * 0.72 + 0.054, BLACK); } };
    return K;
  }

  /* ---------- pilote et habitacle, communs aux cinq monoplaces ---------- */
  function driver(K, H, zw, floorY, round, pil) {          // pil : réglages du vrai corps
    const { L, B } = K, [hx, hy, hz, hs] = H; HEAD_LOG = [hx, hy, hz];
    const yj = Math.max(floorY + 0.1, hy - 0.665), dz = Math.max(0.1, Math.sqrt(Math.max(0, 0.667 ** 2 - (hy - yj) ** 2))), zh = hz + dz, yh = hy - Math.sqrt(0.68 ** 2 - Math.min(0.6, dz) ** 2), al = Math.atan2(dz, hy - yj);          // le bassin et le dossier : le pilote est couché, d'autant plus que la voiture est basse
    if (L >= 2) {          // volant à écran, baquet
      const V = new THREE.Matrix4().makeRotationX(0.42).premultiply(new THREE.Matrix4().makeTranslation(hx, hy - 0.19, zw)), ad = (g, col) => B.addGeo(g, V, () => col, 0);
      if (round) { ad(new THREE.TorusGeometry(0.15, 0.015, 8, L >= 3 ? 26 : 14), SEAT); ad(new THREE.BoxGeometry(0.28, 0.03, 0.01), GUN); ad(new THREE.BoxGeometry(0.03, 0.15, 0.01).translate(0, -0.07, 0), GUN); }          // super-modified : volant rond
      else { ad(new THREE.BoxGeometry(0.2, 0.13, 0.025), CARB); for (const s of SG) ad(new THREE.CapsuleGeometry(0.017, 0.1, L > 2 ? 3 : 1, L > 2 ? 8 : 5).translate(s * 0.125, 0, 0), SEAT); ad(new THREE.BoxGeometry(0.1, 0.055, 0.006).translate(0, 0.02, -0.016), SCREEN); }
      ad(new THREE.CylinderGeometry(0.018, 0.018, round ? 0.13 : 0.14, 8).rotateX(Math.PI / 2).translate(0, 0, round ? 0.065 : 0.07), GUN);
      if (L >= 3 && !round) for (let i = 0; i < 8; i++) ad(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8).rotateX(Math.PI / 2).translate((i % 4 - 1.5) * 0.045, i > 3 ? -0.05 : -0.025, -0.017), [RED, GOLD, CHROME, K.acc][(i * 3) % 4]);
      K.box(0.36, 0.55, 0.05, hx, sp(yj, hy, 0.4) - 0.15 * Math.sin(al), sp(zh, hz, 0.4) - 0.15 * Math.cos(al), SEAT, 0, -al); K.box(0.34, 0.05, 0.4, hx, yj - 0.12, zh - 0.02, SEAT);
    }
    if (CarLOD.park) return;
    if (L >= 3) { B.arms = true; helmet(B, hx, hy, hz, hs, helmCol(K.acc)); }
    else B.addGeo(new THREE.SphereGeometry(0.16, ...helmSeg(L >= 2 ? 12 : 8, L >= 2 ? 8 : 5)), new THREE.Matrix4().makeScale(hs, hs, hs).premultiply(new THREE.Matrix4().makeTranslation(hx, hy, hz)), helmTone(hx, hy, hz, hs, K.acc), 0);          // même dessin de casque que les autres voitures (05d-livery.js)
    if (L < 2) return;     if (Pilotes.prend(L, Object.assign({ hip: [hx, yh, zh], wheel: [hx, hy - 0.19, zw, round ? 0.15 : 0.127, 0.42], feet: [0.075, floorY + 0.1, zh + 0.86], cheville: -0.45, tour: round ? 0.6 : 0.3, gros: 0, epaules: -0.3, coude: [0.1, -1, 0.1], head: [hx, hy, hz], suit: K.suit, trim: K.acc, glove: K.glove, ferme: 1 }, pil))) return;          // le vrai corps (06k-pilotes.js)
    B.addGeo(new THREE.CapsuleGeometry(0.125, 0.16, L >= 3 ? 4 : 2, L >= 3 ? 14 : 8).rotateZ(Math.PI / 2).scale(1, 1.25, 0.85), new THREE.Matrix4().makeTranslation(hx, hy - 0.27, hz + 0.02), () => K.suit, 0);
    for (const s of SG) {
      K.tube([[hx + s * 0.16, hy - 0.22, hz + 0.04], [hx + s * 0.19, hy - 0.3, hz + 0.22], [hx + s * 0.13, hy - 0.2, zw - 0.02]], 0.042, K.suit); K.geo(new THREE.SphereGeometry(0.036, L > 2 ? 9 : 6, L > 2 ? 6 : 4), hx + s * 0.127, hy - 0.19, zw - 0.015, K.glove);
      if (L >= 3) { K.tube([[hx + s * 0.085, hy - 0.125, hz - 0.03], [hx + s * 0.082, hy - 0.125, hz + 0.05], [hx + s * 0.07, hy - 0.19, hz + 0.128], [hx + s * 0.05, hy - 0.32, hz + 0.135], [hx + s * 0.03, hy - 0.41, hz + 0.06]], 0.017, BELT, 0, 6); }
    }
    if (L >= 3) K.geo(new THREE.CylinderGeometry(0.105, 0.125, 0.035, 18), hx, hy - 0.13, hz - 0.01, CARB);          // collier de maintien du casque
  }

  /* ---------- Grand Prix, Formule Espoirs, Formule régionale, Monoplaces d'ovale, Formule électrique ---------- */
  const specOf = (kind, mdl) => (kind === 'f1' && mdl > 0 && EPOQUES_F1[mdl] ? EPOQUES_F1[mdl].spec : SPEC[kind]);          // Grand Prix : une carrosserie par époque (05u-epoques.js), la 0 est ici
  function build(kind, bodyHex, accentHex, lv) {
    lv = lv || {}; if (kind === 'smod') return superMod(bodyHex, accentHex, lv);
    const S = specOf(kind, lv.mdl), K = kit(bodyHex, accentHex, lv), { L, B, body, acc, box, grid, foil, plate, paint } = K, gp = kind === 'f1', fe = kind === 'fe', indy = kind === 'indy';
    const [hz, hl, hw] = S.hole, tub = track(S.tub), mid = track(S.mid), zN = S.tub[0][0], zT = S.tub[S.tub.length - 1][0], ow = (z) => { const u = (z - hz) / hl; return Math.abs(u) < 1 ? Math.max(0.0, hw * Math.pow(1 - Math.abs(u) ** 2.6, 0.5)) : 0; };
    const N = [[1, 1, 2, 1], [1, 1, 3, 1], [1, 2, 3, 1], [2, 3, 5, 2], [3, 5, 8, 3]][L], zoneOf = K.zone(N), NZ = [7, 10, 12, 19, 40][L];
    const shade = (xs) => (i, j, x, y, z) => { const q = zoneOf(j); return q < 0 ? CARB : paint(q, x * 0.3 / xs, z); };
    const XS = (z, w) => Math.min(S.stripe * (0.65 + 1.1 * w), w * 0.72);

    if (S.rim) { K.rimSt = S.rim; K.hub2 = S.hub2 || K.hub; } if (S.hub && lv.rim == null) K.hub = S.hub === 1 ? acc : S.hub;
    /* ---- coque et nez, cockpit ouvert ---- */
    const holeZ = L ? [0, 0.35, 0.65, 0.85, 0.96, 1].slice(0, 6).flatMap((u) => [hz + hl * u, hz - hl * u]) : [hz - hl, hz, hz + hl, hz + hl * 0.8, hz - hl * 0.8], Z = cuts(zN, zT, NZ, S.tub.map((r) => r[0]).filter((z, i) => L || !(i % 2)).concat(holeZ));
    const sec = (z) => { const [, w, yb, yt] = tub(z), o = ow(z); return K.ring(w, yb, yt, S.e, 0, mid(z)[1], XS(z, w), o, N); }, R = Z.map(sec);
    for (const s of SG) {
      const P = R.map((r, i) => r.map((p) => [s * p[0], p[1], Z[i]]));
      grid(P, shade(0.11), (x, y, z) => { const t = tub(z); return [x / t[1] / t[1], (y - (t[2] + t[3]) / 2) / (t[3] - t[2]) ** 2 * 4, z > zN - 0.3 ? 0.6 : 0]; }, 1);
      /* bout du nez arrondi, bout arrière */
      const e = P[0], y0 = (S.tub[0][2] + S.tub[0][3]) / 2, tip = [1, 0.8, 0.45, 0].map((k, i) => e.map((p) => [p[0] * k, y0 + (p[1] - y0) * k, zN + [0, 0.02, 0.036, 0.04][i]])); if (!S.grille) grid(L >= 2 ? tip : [tip[0], tip[3]], acc, (x, y) => [x * 3, (y - y0) * 3, 1], 1);
      else {          // radiateur dans le nez : lèvre, conduit creux, faisceau au fond
        const lp = (k, dz) => e.map((p) => [p[0] * k, y0 + (p[1] - y0) * k, zN + dz]); grid(L >= 2 ? [e, lp(0.96, 0.016), lp(0.86, 0.004)] : [e, lp(0.86, 0.004)], acc, (x, y) => [x, y - y0, 1], 1); grid([lp(0.86, 0.004), lp(0.82, -0.16)], BLACK, (x, y) => [-x, y0 - y, 0], 1); grid([lp(0.82, -0.155), lp(0, -0.155)], GUN, [0, 0, 1], 1);
        if (L >= 3) for (let k = 0; k < 4; k++) { const y = sp(S.tub[0][2], S.tub[0][3], (k + 1) / 5), u = Math.sqrt(1 - ((y - y0) / (S.tub[0][3] - y0)) ** 2) * S.tub[0][1] * 0.8; if (s > 0) box(u * 2, 0.007, 0.01, 0, y, zN - 0.1, ALU); }
      }
      const q = P[P.length - 1], y1 = (S.tub[S.tub.length - 1][2] + S.tub[S.tub.length - 1][3]) / 2; grid([q, q.map(() => [0, y1, zT - 0.012])], S.grille ? ALU : CARB, [0, 0, -1], 1);
      /* intérieur du cockpit : parois et plancher */
      const C = Z.map((z, i) => [z, R[i][R[i].length - 1]]).filter(([z, p]) => ow(z) > 0.001), fy = 0.17, ev = (z, x) => (z > hz - hl * 0.6 ? Math.max(x * 0.98, Math.min(0.3, tub(z)[1] - 0.02)) : x * 0.98);          // ev : sous le rebord, la paroi s'évase, pour les coudes et les jambes
      if (L) grid(C.map(([z, p]) => [[s * p[0], p[1], z], [s * ev(z, p[0]), sp(p[1], fy, 0.3), z], [s * ev(z, p[0]) * 0.92, fy, z], [0, fy, z]]), (i, j) => (j < 2 ? INNER : BLACK), (x, y, z, i, j) => (j < 2 ? [-s, 0.05, (hz - z) * 2] : [0, 1, 0]), 1);
      if (L >= 3) { const [z1, p] = C[0], z2 = z1 + 0.78, t2 = tub(z2), w = ev(z1, p[0]), w2 = Math.max(0.1, t2[1] - 0.04), y1 = Math.max(fy, t2[2] + 0.03), h2 = t2[3] - 0.03, a = [[s * p[0], p[1], z1], [s * w, sp(p[1], fy, 0.3), z1], [s * w * 0.92, fy, z1], [0, fy, z1]], b = [[s * p[0], h2, z2], [s * w2, sp(h2, y1, 0.3), z2], [s * w2 * 0.92, y1, z2], [0, y1, z2]]; grid([b, a], BLACK, (x, y, z, i, j) => (j < 2 ? [-s, 0.05, 0] : [0, 1, 0]), 1); grid([[[0, p[1], z1], a[0]], [[0, h2, z2], b[0]]], BLACK, [0, -1, 0], 1); grid([b, b.map(() => [0, (h2 + y1) / 2, z2])], BLACK, [0, 0, -1], 1); }          // le tunnel des jambes, dans le nez
      else grid(C.map(([z, p]) => [[s * p[0], p[1] - 0.03, z], [0, p[1] - 0.03, z]]), BLACK, [0, 1, 0], 1);
    }
    if (L >= 1) {          // bourrelet autour du cockpit : mince devant, épais derrière et sur les côtés (appuis-tête)
      const rim = (z) => { const r = K.ring(tub(z)[1], tub(z)[2], tub(z)[3], S.e, 0, mid(z)[1], XS(z, tub(z)[1]), ow(z), N); return r[r.length - 1]; }, n = [0, 5, 7, 10, 14][L];
      for (const s of SG) { const pts = []; for (let i = 0; i <= n; i++) { const z = hz + hl * 0.995 * Math.cos(Math.PI * i / n), p = rim(z); pts.push([s * p[0], p[1] + 0.004, z]); } pts.unshift([0, pts[0][1], hz + hl]); pts.push([0, pts[pts.length - 1][1], hz - hl]); K.tube(pts, 0.013, CARB, 0, L >= 4 ? 30 : L >= 3 ? 15 : 10);
        if (L >= 2) K.tube([0.1, -0.15, -0.4, -0.62, -0.82].map((u) => { const z = hz + hl * u, p = rim(z); return [s * (p[0] - 0.02), p[1] + 0.012 + 0.018 * smooth01(-u * 2), z]; }), 0.034, SEAT); }
    }

    /* ---- capot moteur : prise d'air creuse, dos pincé, aileron de requin ---- */
    const CV = S.cover || [[zT, 0.1, tub(zT)[3], 0], [zT - 0.1, 0.1, tub(zT)[3], 0]], cov = track(CV), zc1 = CV[0][0], zc0 = CV[CV.length - 1][0], Zc = cuts(zc1, zc0, [4, 5, 9, 12, 24][L], CV.map((r) => r[0])), yB = 0.4;
    const crow = (z) => { const [, w, yt, tp] = cov(z); return K.ring(w, Math.min(yB, yt - 0.1), yt, fe ? 2.6 : 2.5, tp, 0.2, XS(z, w * (1 - tp)) * 0.8, 0, N); };
    if (S.cover) for (const s of SG) {
      const P = Zc.map((z) => crow(z).map((p) => [s * p[0], p[1], z])); grid(P, (i, j, x, y, z) => paint(zoneOf(j) === 2 ? 2 : 1, x * 0.3 / 0.06, z), (x, y, z) => { const c = cov(z); return [x * 2 / c[1], (y - (yB + c[2]) / 2) / (c[2] - yB) * 2.2, z > zc1 - 0.1 ? 0.2 : -0.1]; }, 1);
      const a = P[0], b = P[P.length - 1], ya = 0.62, yb = (cov(zc0)[2] + yB) / 2; grid([a, a.map((p) => [p[0] * 0.8, sp(ya, p[1], 0.8), zc1 + 0.02]), a.map(() => [0, ya, zc1 + 0.03])], S.intake ? CARB : body, [0, 0, 1], 1); grid([b, b.map(() => [0, yb, zc0 - 0.01])], BLACK, [0, 0, -1], 1);
    }
    if (S.intake) {
      const [iz, iy, iw, ih] = S.intake, n = [6, 8, 10, 18, 26][L], loop = (z, k, dy) => { const o = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), q = Math.sin(a); o.push([iw * k * Math.sign(c) * Math.abs(c) ** 0.8, iy + (dy || 0) + ih * k * Math.sign(q) * Math.abs(q) ** 0.8, z]); } return o; }, ro = (x, y) => [x, y - iy, 0], ri = (x, y) => [-x, iy - y, 0];
      grid([loop(iz, 1), loop(iz - 0.09, 1.1), loop(iz - 0.24, 1.12, -0.02)], body, ro, 1); grid([loop(iz, 1), loop(iz + 0.008, 0.94), loop(iz, 0.88)], CARB, [0, 0, 1], 1); grid([loop(iz, 0.88), loop(iz - 0.16, 0.7)], BLACK, ri, 1); grid([loop(iz - 0.155, 0.72), loop(iz - 0.155, 0)], BLACK, [0, 0, 1], 1);
      if (L >= 2) { box(0.012, ih * 1.8, 0.02, 0, iy, iz - 0.05, CARB); for (const s of SG) K.arm([s * iw * 0.8, iy - ih * 0.8, iz - 0.05], [s * 0.15, tub(iz)[3] - 0.02, iz - 0.04], 0.07, 0.03, CARB); }          // pieds de l'arceau de sécurité
    }
    if (S.fin && L >= 1) plate(S.fin, 0, 0.018, body);
    if (S.cam && L >= 1) { const [, y, z] = S.cam; box(0.03, 0.05, 0.05, 0, y - 0.02, z, CARB); K.geo(new THREE.CapsuleGeometry(0.022, 0.13, L > 2 ? 3 : 1, L > 2 ? 8 : 6).rotateZ(Math.PI / 2).scale(1, 0.8, 1.5), 0, y + 0.015, z, acc); }

    /* ---- pontons : lèvre, entrée d'air creuse, ventre creusé, fuite vers l'arrière ---- */
    const PD = S.pod || [[0.5, 0.3, 0.2, 0.5, 0], [0.4, 0.3, 0.2, 0.5, 0]], pod = track(PD), zp1 = PD[0][0], zp0 = PD[PD.length - 1][0], xi = 0.08, zi = hz - hl - 0.05, Zp = cuts(zp1, zp0, [3, 5, 6, 11, 24][L], PD.map((r) => r[0]).concat([zi, zi - 0.02])), nr = [2, 3, 4, 6, 12][L], ep = S.pe || (fe ? 5 : 3.6), xin = (z) => (z > zi - 0.001 ? Math.min(hw + 0.035, tub(z)[1] - 0.02) : xi);          // le ponton s'arrête dans l'épaisseur de la coque : il ne traverse pas le cockpit
    const prow = (z, ins, dz) => { const [, xo, yb, yt, un] = pod(z), k = ins || 0, a = xo - k - xi, yc = sp(yb, yt, 0.55), lim = xin(z), o = [];
      for (let i = 0; i <= 2 * nr; i++) { const t = Math.PI / 2 * (1 - i / nr), c = Math.abs(Math.cos(t)) ** (2 / ep), q = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** (2 / ep), y = q > 0 ? yc + (yt - k - yc) * q : yc + (yc - yb - k) * q; o.push([Math.max(lim, xi + a * c - un * (q < 0 ? Math.abs(q) ** 1.5 : 0) * c), y, z + (dz || 0)]); } return o; };
    if (S.pod) for (const s of SG) {
      const m = (r) => r.map((p) => [s * p[0], p[1], p[2]]), P = Zp.map((z) => m(prow(z)));
      grid(P, (i, j, x, y, z) => (j >= 2 * nr - 1 ? CARB : j < nr * 0.62 ? paint(1, x, z) : paint(j < nr ? 1 : 0, x, z)), (x, y, z) => { const p = pod(z), yc = (p[2] + p[3]) / 2; return [s * clamp((Math.abs(x) - xi) / (p[1] - xi), 0.05, 1), (y - yc) / (p[3] - p[2]) * 2, 0]; }, 1);
      const t = S.mouth, a = m(prow(zp1)), b = m(prow(zp1, t * 0.45, 0.014)), c = m(prow(zp1, t, 0)), d = m(prow(zp1, t * 1.6, -0.17)), y0 = (S.pod[0][2] + S.pod[0][3]) / 2;
      grid(L >= 2 ? [a, b, c] : [a, c], (i, j) => (j < nr ? body : CARB), (x, y) => [s * 0.2, (y - y0) * 0.5, 1], 1); grid([c, d], BLACK, (x, y) => [-s * (Math.abs(x) - 0.4), y0 - y, 0], 1); grid([d, d.map((p) => [s * xin(zp1), p[1], p[2]])], INNER, [0, 0, 1], 1);
      if (L >= 3) for (let k = 1; k < 4; k++) { const x = sp(tub(zp1)[1], S.pod[0][1], k / 4); box(0.006, S.pod[0][3] - S.pod[0][2] - t * 2.4, 0.03, s * x, y0, zp1 - 0.06, GUN); }          // grille du radiateur
      if (L >= 3 && !fe && S.gill !== 0) for (let k = 0; k < 5; k++) { const z = S.gill ? sp(S.gill[0], S.gill[1], k / 4) : sp(-0.42, -0.86, k / 4) * (gp ? 1 : 0.8), p = pod(z), x = sp(tub(z)[1], p[1], 0.52); box(0.13, 0.008, 0.024, s * x, p[3] + 0.0015, z, BLACK, 0, 0.16); }          // ouïes de sortie d'air
    }

    /* ---- fond plat, bords relevés, diffuseur ---- */
    const FL = S.floor || [[0.1, 0.1, 0.2], [0, 0.1, 0.2]], fl = track(FL), zf1 = FL[0][0], zf0 = FL[FL.length - 1][0], Zf = cuts(zf1, zf0, [4, 7, 8, 14, 26][L], FL.map((r) => r[0])), nx = [1, 1, 1, 3, 6][L], th = 0.022;
    if (S.floor) for (const s of SG) {
      const P = (dy) => Zf.map((z) => { const [, w, y] = fl(z), o = []; for (let i = 0; i <= nx; i++) o.push([s * w * i / nx, y + dy, z]); return o; }), up = P(th / 2), dn = P(-th / 2);
      grid(up, CARB, [0, 1, 0], 1); grid(dn, CARB, [0, -1, 0], 1); grid(up.map((r, i) => [r[nx], dn[i][nx]]), CARB, [s, 0, 0], 1);
      grid([up[0], dn[0]], CARB, [0, 0, 1], 1); grid([up[up.length - 1], dn[dn.length - 1]], CARB, [0, 0, -1], 1);
      if (L >= 2) {
        const [e0, e1] = S.edge || (gp ? [0.15, -1.0] : fe ? [0.0, -0.66] : [0.05, -0.68]); plate([[e0, 0.07], [e1, 0.07], [e1, 0.125], [sp(e0, e1, 0.4), 0.115], [e0 - 0.06, 0.1]], s * (fl((e0 + e1) / 2)[1] - 0.012), 0.012, CARB);
        for (let k = 0; k < S.fences; k++) { const x = sp(0.34, PD[0][1] - 0.02, (k + 0.6) / S.fences), zz = zp1 + 0.26 - k * 0.05; plate([[zz, 0.075], [zz - 0.34, 0.075], [zz - 0.36, 0.2], [zz - 0.1, 0.19]], s * x, 0.01, k === S.fences - 1 && gp && !S.era ? acc : CARB, 0, s * 0.35); }
        const w = fl(zf0)[1], y1 = fl(zf0)[2], zd = zf0 + (S.dif || 0.55); if (S.dif !== 0) for (let k = 0; k < 3; k++) { const x = [0.16, 0.33, w - 0.006][k]; plate([[zd, 0.06], [zf0, 0.1], [zf0, y1], [sp(zf0, zd, 0.5), fl(sp(zf0, zd, 0.5))[2]], [zd, fl(zd)[2]]], s * x, 0.01, CARB); }
      }
    }
    /* structure de choc, feu arrière, échappement */
    if (S.rl !== 0) box(0.075, 0.06, 0.03, 0, tub(zT)[3] - 0.045, zT - 0.02, BLACK); if (L >= 1 && S.rl !== 0) box(0.05, 0.036, 0.012, 0, tub(zT)[3] - 0.045, zT - 0.038, RED);
    if (!fe && L >= 1 && S.exh !== 0) { const y = cov(zc0)[2] - 0.065, n = L >= 3 ? 18 : 8; K.geo(new THREE.CylinderGeometry(0.05, 0.046, 0.16, n, 1, true).rotateX(Math.PI / 2), 0, y, zc0 - 0.03, STEEL); K.geo(new THREE.CylinderGeometry(0.043, 0.043, 0.004, n).rotateX(Math.PI / 2), 0, y, zc0 - 0.085, BLACK); }

    /* ---- aileron avant : éléments étagés qui suivent la flèche, dérives découpées ---- */
    if (S.fw) { const F = S.fw, sag = F.sag != null ? F.sag : gp ? 0.02 : 0, tw = F.tw || (gp ? [1.12, 0.7] : [1, 1]), part = F.part || (F.n === 4 ? [0.34, 0.27, 0.25, 0.22] : F.n === 3 ? [0.44, 0.32, 0.28] : F.n === 1 ? [1] : [0.62, 0.4]), sx = [0, 0.3, 0.6, 1].filter((u, i) => L >= 2 || i === 0 || i === 3).flatMap((u, i, A) => (L >= (gp ? 3 : 4) && i ? [sp(A[i - 1], u, 0.5), u] : [u])), nE = L < 1 ? Math.min(2, F.n) : F.n, tot = F.n;
      for (const s of SG) {
        const el = Array.from({ length: nE }, () => []);
        for (const u of sx) {
          const x0 = u * F.span, C = sp(F.chord[0], F.chord[1], u); let y = sp(F.y[0], F.y[1], u) - sag * Math.sin(Math.PI * u), z = F.le - F.sweep * u ** 1.25;
          for (let k = 0; k < nE; k++) { const x = k ? Math.max(x0, sp(F.root, F.span, u)) : x0, c = C * part[k], a = F.ang[k] * sp(tw[0], tw[1], u); el[k].push([s * x, y, z, c, a]); y += c * Math.sin(a) + 0.014; z -= c * Math.cos(a) - 0.018; }
        }
        el.forEach((E, k) => { if (!k && s < 0) return; foil(k ? E : E.slice(1).map(([x, y, z, c, a]) => [-x, y, z, c, a]).reverse().concat(E), F.th || 0.12, F.col ? [CARB, acc, body][F.col[k]] : k === 0 && tot > 1 ? CARB : k === nE - 1 && tot === 4 ? body : acc, 2); });
        const pl = F.plate; plate(pl, s * F.span, 0.014, fe || F.pc ? acc : CARB, 2, s * (F.lean != null ? F.lean : gp ? 0.12 : 0.04));
        if (L >= 2 && !fe && F.foot !== 0) plate([[pl[0][0] - 0.02, 0.05], [pl[1][0], 0.05], [pl[1][0], 0.062], [pl[0][0] - 0.02, 0.062]], s * (F.span + 0.02), 0.05, CARB, 2);
        if (F.py) { const [za, zb, xp] = F.py; plate([[za, F.y[0] + 0.01], [zb, F.y[0] + 0.02], [zb - 0.06, tub(zb - 0.06)[2] + 0.03], [za - 0.1, tub(za - 0.1)[2] + 0.03]], s * xp, 0.014, body, 2); }          // nez haut : l'aileron pend sous deux mâts
        else if (!fe && !F.stuck) for (const z of [F.le - 0.06]) CarFinish.bar(B, [s * S.tub[0][1] * 0.6, tub(z)[2] + 0.03, z - 0.04], [s * S.tub[0][1] * 0.6, F.y[0], z - 0.05], 0.03, CARB, 2);          // attache du nez
      } }

    /* ---- aileron arrière ---- */
    if (S.rw) {          // époques et Formule Espoirs : éléments [demi-envergure, hauteur, bord d'attaque, corde, angle, couleur (0 carbone, 1 accent, 2 caisse), creux au milieu], joues, mâts, volets mobiles
      const R = S.rw; R.els.forEach(([W, y, z, c, a, k, dip], i) => { if (L >= 1 || i < 2) foil((dip ? [-W, -W * 0.5, 0, W * 0.5, W] : [-W, 0, W]).map((x) => [x, y - (dip || 0) * Math.cos(Math.PI * x / (2 * W)), z, c, a]), 0.13, [CARB, acc, body][k], 1); });
      for (const F of S.flaps || []) if (F.part === 1) { if (L < 1) box(F.w, 0.03, F.c, 0, F.y, F.z, acc, 1); else CarFinish.wing(B, F.w, F.c, 0.028, 0, F.y, F.z, F.a, acc, 1); }
      for (const s of SG) { if (R.plate) plate(R.plate, s * R.px, 0.016, [CARB, acc, body][R.pc == null ? 1 : R.pc], 1); for (const [a, b, t] of R.posts || []) CarFinish.bar(B, [s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], t, CARB, 1); }
      for (const F of S.flaps || []) if (F.part === 2) for (const s of SG) { const x = (F.x0 + F.w / 2) / 2; CarFinish.wing(B, F.w / 2 - F.x0, F.c, 0.024, s * x, F.y, F.z, F.a, acc, 2); }
      if (S.flaps && L >= 3) K.geo(new THREE.CapsuleGeometry(0.02, 0.09, 3, 8).rotateX(Math.PI / 2), 0, S.flaps[0].y - 0.045, S.flaps[0].z + 0.12, CARB, 1);          // vérin du volet
    } else if (gp && !S.era) {
      const W = 0.5; foil([-W, -0.3, 0, 0.3, W].map((x) => [x, 0.785 - 0.02 * Math.cos(Math.PI * x / (2 * W)), -2.36, 0.32, 0.2]), 0.13, CARB, 1);
      if (L < 1) box(FLAP.w, 0.03, FLAP.c, 0, FLAP.y, FLAP.z - 0.12, acc, 1); else CarFinish.wing(B, FLAP.w, FLAP.c, 0.028, 0, FLAP.y, FLAP.z, FLAP.a, acc, 1);
      if (L >= 1) { foil([-0.5, 0, 0.5].map((x) => [x, 0.42, -2.3, 0.17, 0.25]), 0.12, CARB, 1); foil([-0.5, 0, 0.5].map((x) => [x, 0.485, -2.44, 0.13, 0.5]), 0.12, CARB, 1); }
      for (const s of SG) { plate([[-2.3, 0.62], [-2.24, 0.78], [-2.25, 0.9], [-2.31, 0.975], [-2.4, 1.0], [-2.7, 1.0], [-2.78, 0.965], [-2.8, 0.9], [-2.79, 0.76], [-2.7, 0.6], [-2.6, 0.48], [-2.62, 0.3], [-2.36, 0.3], [-2.34, 0.48]], s * 0.5, 0.016, acc, 1); if (L >= 1) CarFinish.bar(B, [s * 0.05, 0.36, -2.28], [s * 0.05, 0.77, -2.5], 0.03, CARB, 1); if (L >= 1) box(0.026, 0.2, 0.012, s * 0.5, 0.85, -2.795, RED, 1); }
      if (L >= 3) K.geo(new THREE.CapsuleGeometry(0.024, 0.1, 3, 8).rotateX(Math.PI / 2), 0, 0.865, -2.36, CARB, 1);          // vérin du volet
    } else if (kind === 'fr') {
      foil([-0.45, 0, 0.45].map((x) => [x, 0.63, -1.96, 0.28, 0.14]), 0.13, acc, 1); foil([-0.45, 0, 0.45].map((x) => [x, 0.705, -2.2, 0.15, 0.5]), 0.13, body, 1); if (L >= 1) foil([-0.45, 0, 0.45].map((x) => [x, 0.42, -2.0, 0.16, 0.3]), 0.12, CARB, 1);
      for (const s of SG) { plate([[-1.9, 0.5], [-1.9, 0.77], [-1.96, 0.81], [-2.36, 0.81], [-2.38, 0.54], [-2.3, 0.34], [-1.98, 0.34]], s * 0.455, 0.016, acc, 1); CarFinish.bar(B, [s * 0.05, 0.34, -1.98], [s * 0.05, 0.62, -2.1], 0.032, CARB, 1); }
    } else if (indy) {
      foil([-0.6, 0, 0.6].map((x) => [x, 0.93, -2.02, 0.3, 0.12]), 0.13, acc, 1); foil([-0.6, 0, 0.6].map((x) => [x, 1.0, -2.29, 0.17, 0.4]), 0.13, body, 1); if (L >= 1) foil([-0.6, 0, 0.6].map((x) => [x, 1.085, -2.42, 0.08, 0.7]), 0.12, CARB, 1);
      for (const s of SG) { plate([[-1.95, 0.8], [-1.95, 0.98], [-2.05, 1.08], [-2.42, 1.15], [-2.5, 1.13], [-2.5, 0.72], [-2.36, 0.64], [-2.06, 0.68]], s * 0.605, 0.018, acc, 1); CarFinish.bar(B, [s * 0.09, 0.32, -2.08], [s * 0.12, 0.92, -2.18], 0.04, CARB, 1); plate([[-1.87, 0.1], [-2.2, 0.1], [-2.26, 0.42], [-2.18, 0.5], [-1.97, 0.52], [-1.87, 0.34]], s * 0.735, 0.33, body); if (L >= 1) { box(0.28, 0.2, 0.012, s * 0.735, 0.24, -2.23, CARB, 0, -0.185); box(0.35, 0.014, 0.36, s * 0.735, 0.095, -2.04, CARB); } if (L >= 2) for (const k of [-1, 0, 1]) box(0.012, 0.19, 0.016, s * 0.735 + k * 0.08, 0.24, -2.2425, GUN, 0, -0.185); if (L >= 2) K.arm([s * 0.09, 0.24, -1.98], [s * 0.6, 0.24, -2.02], 0.09, 0.03, CARB); }          // carénage derrière chaque roue arrière, tenu à la boîte de vitesses
    } else if (fe) {          // Formule électrique : deux empennages inclinés, réunis par une lame fine
      for (const s of SG) {
        const tip = [s * 0.6, 0.86, -2.12], root = [s * 0.09, 0.5, -1.75]; foil([[root[0], root[1], root[2], 0.5, 0.05], [s * 0.34, 0.69, -1.94, 0.42, 0.08], [tip[0], tip[1], tip[2], 0.34, 0.1]].map((q) => q), 0.09, body, 1);
        plate([[-2.02, 0.7], [-2.1, 0.98], [-2.44, 0.98], [-2.5, 0.84], [-2.4, 0.66]], s * 0.6, 0.016, acc, 1); if (L >= 2) box(0.006, 0.16, 0.018, s * 0.612, 0.83, -2.46, RED, 1);
      }
      { const [x, z, r0, w0] = S.wh[1], n = [4, 6, 8, 14, 22][L], a0 = -0.55, a1 = 1.95, xi = x - w0 / 2 - 0.012, xo = Math.min(0.838, x + w0 / 2 + 0.01), arc = (k, x1, i) => { const a = a0 + (a1 - a0) * i / n, q = i / n, g = r0 + k + 0.06 * q; return [x1, r0 + g * Math.cos(a), z - g * Math.sin(a)]; }, I = Array.from({ length: n + 1 }, (_, i) => i);          // roues arrière carénées : une coque peinte au-dessus et derrière le pneu
        for (const s of SG) { const row = (k) => I.map((i) => [arc(k - 0.02, s * xi, i), arc(k + 0.004, s * (xi + 0.05), i), arc(k + 0.004, s * (xo - 0.05), i), arc(k - 0.02, s * xo, i)]), up = row(0.085), lo = row(0.058), o = (d) => (px, py, pz) => [0, (py - r0) * d, (pz - z) * d]; grid(up, (i, j) => (j === 2 ? acc : body), o(1), 1); grid(lo, BLACK, o(-1), 1);
          for (const [j, d] of [[0, -s], [3, s]]) grid([up.map((q) => q[j]), lo.map((q) => q[j])], body, [d, 0, 0], 1); for (const [i, d] of [[0, 1], [n, -1]]) grid([up[i], lo[i]], CARB, [0, -0.3, d], 1);
          K.arm([s * 0.13, 0.4, z - 0.42], [s * (xi + 0.02), r0 + 0.1, z - r0 - 0.075], 0.1, 0.02, CARB); K.arm([s * 0.2, 0.42, z + 0.22], [s * (xi + 0.02), r0 * 2 + 0.03, z + 0.13], 0.08, 0.018, CARB); } }
      foil([-0.6, 0, 0.6].map((x) => [x, 0.9, -2.26, 0.2, 0.22]), 0.12, acc, 1); if (L >= 1) box(0.9, 0.014, 0.012, 0, 0.918, -2.462, RED, 1); if (L >= 1) CarFinish.bar(B, [0, 0.55, -2.14], [0, 0.9, -2.3], 0.026, CARB, 1);
    }

    /* ---- roues, suspensions, freins ---- */
    const [WF, WB] = S.wh;
    for (const s of SG) for (const W of [WF, WB]) {
      const [x, z, r, w, rr] = W, front = W === WF, xw = x - w / 2; K.wheel(s, x, z, r, w, rr, S.spokes, S.tyre); if (S.tyre && S.tyre.ears) { K.cylX(rr * 0.8, 0.03, s * (xw - 0.03), r, z, GUN, [0, 6, 8, 18, 20][L] || 6); K.cylX(0.04, 0.14, s * (xw - 0.02), r, z, STEEL, L > 2 ? 10 : 5); } else K.duct(s, xw, z, r, rr);
      const t = !front && S.rear ? [z, ...S.rear] : tub(z), xa = t[1] * 0.8, yu = Math.min(t[3] - 0.05, r + 0.14), yl = Math.max(t[2] + 0.05, front ? 0.2 : 0.17), xo = xw - 0.02, d = front ? 0.2 : 0.24, in0 = (p) => { if (!S.era || (!front && S.rear)) return p[0]; const u = tub(p[2]), yc = sp(u[2], u[3], 0.45), v = Math.abs(p[1] - yc) / (p[1] > yc ? u[3] - yc : yc - u[2]); return Math.min(p[0], u[1] * Math.max(0, 1 - Math.min(1, v) ** S.e) ** (1 / S.e) * 0.94); },          // le bras part de la coque, même arrondie
        a = (p, q, c, h) => K.arm([s * in0(p), p[1], p[2]], [s * q[0], q[1], q[2]], c, h);
      a([xa, yu, z + d], [xo, r + rr * 0.55, z + 0.01], 0.045, 0.018); a([xa, yu, z - d], [xo, r + rr * 0.55, z - 0.01], 0.045, 0.018);
      if (L >= 1) { a([xa, yl, z + d], [xo, r - rr * 0.6, z + 0.01], 0.05, 0.02); a([xa, yl, z - d], [xo, r - rr * 0.6, z - 0.01], 0.05, 0.02); a([xa, front ? t[3] - 0.03 : t[2] + 0.06, z + (front ? -0.03 : 0.05)], [xo, front ? r - rr * 0.5 : r + rr * 0.45, z], 0.03, 0.024); a([xa, sp(yl, yu, 0.45), z + (front ? 0.13 : -0.13)], [xo, r + 0.01, z + (front ? 0.11 : -0.11)], 0.028, 0.018); }
      if (L >= 1 && !front) K.tube([[s * xa * 0.8, r - 0.02, z], [s * xo, r, z]], 0.022, GUN, 0, 1);          // arbre de roue
    }

    /* ---- cockpit : pare-vent, halo ou écran, rétroviseurs, pilote ---- */
    if (S.halo) { CarFinish.halo(B, S.halo[0], S.halo[1]); }
    if (S.screen && L >= 1) {          // écran de protection : vitre galbée dans un cadre en titane
      const n = [0, 8, 12, 18, 26][L], arc = (rx, rz, zc, y, k) => { const o = []; for (let i = 0; i <= n; i++) { const a = -k + 2 * k * i / n; o.push([rx * Math.sin(a), y + 0.02 * Math.cos(a), zc + rz * Math.cos(a)]); } return o; };
      const lo = arc(0.315, 0.62, 0.14, 0.625, 1.75), hi = arc(0.27, 0.36, 0.06, 1.0, 1.75), md = lo.map((p, i) => { const q = hi[i]; return [sp(p[0], q[0], 0.5) * 1.05, sp(p[1], q[1], 0.52), sp(p[2], q[2], 0.5) + 0.03 * Math.cos(-1.75 + 3.5 * i / n)]; });
      grid([lo, md, hi], GLASS, (x, y, z) => [x * 3, 0.3, z - 0.1], 1); K.tube(hi.filter((p, i) => !(i % 2)), 0.024, TITAN, 0, L >= 3 ? 26 : 12); K.tube(lo.filter((p, i) => !(i % 2)), 0.014, CARB, 0, L >= 3 ? 26 : 12);
      const c = n / 2; K.tube([lo[c], [0, md[c][1], md[c][2] + 0.004], hi[c]], 0.014, TITAN); for (const s of SG) { const e = s > 0 ? n : 0; K.tube([hi[e], [s * 0.285, 0.9, -0.2], [s * 0.29, 0.63, -0.42]], 0.024, TITAN); }
    } else if (S.glass && L >= 1) {          // saute-vent d'époque : une bande de plastique cintrée autour de l'avant du cockpit
      const [h, a1, lean] = S.glass, n = [0, 6, 10, 16, 24][L], lo = [], hi = []; for (let i = 0; i <= n; i++) { const u = -a1 + 2 * a1 * i / n, z = hz + hl * 1.01 * Math.cos(u), x = Math.sin(u) * (hw + 0.035), y = tub(z)[3] - 0.03, k = Math.cos(u / a1 * Math.PI / 2) ** 0.6; lo.push([x, y, z]); hi.push([x * 0.93, y + 0.03 + h * k, z - lean * k]); }
      const m = lo.map((p, i) => [sp(p[0], hi[i][0], 0.4) * 1.02, sp(p[1], hi[i][1], 0.5), sp(p[2], hi[i][2], 0.4)]); grid([lo, m, hi], GLASS, (x, y, z) => [x * 2, 0.4, z - hz], 0); grid([lo, m, hi], GLASS, (x, y, z) => [-x * 2, -0.4, hz - z], 0); K.tube(hi.filter((p, i) => !(i % 2)), 0.006, S.era > 1 ? BLACK : ALU, 0, L >= 3 ? 24 : 10);
    } else if (L >= 2) { const z = hz + hl - 0.02, y = tub(z)[3]; grid([0, 1].map((k) => [-1, -0.5, 0, 0.5, 1].map((u) => [u * 0.15, y + 0.004 + k * 0.05 * (1 - u * u), z + 0.06 * (1 - u * u) - k * 0.03])), CARB, [0, 0.4, 1], 0); grid([0, 1].map((k) => [-1, -0.5, 0, 0.5, 1].map((u) => [u * 0.15, y + 0.004 + k * 0.05 * (1 - u * u), z + 0.06 * (1 - u * u) - k * 0.03])), CARB, [0, -0.4, -1], 0); }
    if (S.mround) { const [mx, my, mz] = S.mirror; for (const s of SG) { const q = s > 0 ? 3 : 4, n = [6, 8, 12, 20, 28][L], x0 = tub(mz)[1] * 0.8; K.geo(new THREE.SphereGeometry(0.058, n, Math.max(4, n >> 1), 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.9), s * mx, my, mz, S.mround > 1 ? body : CHROME, q); K.geo(new THREE.CylinderGeometry(0.056, 0.056, 0.006, n).rotateX(Math.PI / 2), s * mx, my, mz - 0.003, GLASS, q); K.arm([s * x0, tub(mz)[3] - 0.07, mz + 0.03], [s * (mx - 0.02), my - 0.03, mz + 0.02], 0.016, 0.012, S.mround > 1 ? BLACK : CHROME, q); } }          // rétroviseurs ronds
    else { const [mx, my, mz] = S.mirror; for (const s of SG) { const q = s > 0 ? 3 : 4, g = L >= 2 ? CarFinish.rbox(0.176, 0.076, 0.11, 0.016) : new THREE.BoxGeometry(0.18, 0.07, 0.09); deform(g, (p) => { const k = Math.sqrt(1 - 0.75 * clamp((p.z + 0.02) / 0.075, 0, 1) ** 2); p.x *= k; p.y *= k; }); K.geo(g, s * mx, my, mz, body, q); if (L >= 1) { K.box(0.156, 0.056, 0.01, s * mx, my, mz - 0.052, CARB, q); K.box(0.144, 0.046, 0.004, s * mx, my, mz - 0.058, CHROME, q); } const x0 = tub(mz)[1] * 0.86; K.arm([s * x0, tub(mz)[3] - 0.05, mz + 0.03], [s * (mx - 0.03), my - 0.02, mz + 0.018], 0.03, 0.014, CARB, q); } }
    if (L >= 3 && S.cam) { const zF0 = S.wh[0][1] + 0.05; K.geo(new THREE.CylinderGeometry(0.004, 0.006, 0.12, 6), 0, tub(zF0)[3] + 0.055, zF0, CARB); K.geo(new THREE.CylinderGeometry(0.003, 0.004, 0.16, 6), 0.03, cov(-0.95)[2] + 0.06, -0.95, CARB); }
    /* ---- détails : joints de carrosserie, vis, ouïes, sondes, renforts (à partir du niveau 2) ---- */
    if (L >= 2) {
      const zF = S.wh[0][1], zB = S.wh[1][1], nd = (n) => (L > 2 ? n : Math.ceil(n / 2)), old = S.era === 1;
      const zs = [zF + 0.42, zF - 0.34, hz + hl + 0.09].filter((z) => z < zN - 0.12);
      for (const s of SG) {
        const T = K.skin(R.map((r, i) => r.map((p) => [s * p[0], p[1], Z[i]])), Z); for (const z of zs) { T.seam(z, 0.12, 1); for (const u of [0.35, 0.6, 0.84]) if (L > 2 || u > 0.5) T.dot(z - 0.03, u); }          // nez démontable, trappe des combinés avant, tour du cockpit
        for (let k = 0; k < nd(4); k++) T.dot(sp(zs[1] - 0.05, hz + hl + 0.14, k / (nd(4) - 1 || 1)), 0.72, 0.006);
        if (S.cover) {          // capot moteur : joints, vis tout le long, ouïes de refroidissement
          const C = K.skin(Zc.map((z) => crow(z).map((p) => [s * p[0], p[1], z])), Zc), len = zc1 - zc0; for (const u of [0.2, 0.62]) C.seam(zc1 - len * u, 0.25, 1);
          for (let k = 0; k < nd(7); k++) C.dot(zc1 - len * (0.1 + 0.8 * k / (nd(7) - 1)), 0.3, 0.007);
          if (!fe && S.gill !== 0) for (let k = 0; k < nd(5); k++) C.seam(zc1 - len * (0.68 + 0.045 * k * (L > 2 ? 1 : 2)), 0.42, 0.68, 0.014);
        }
        if (S.pod) {          // pontons : deux joints, vis du bord
          const V = K.skin(Zp.map((z) => prow(z).map((p) => [s * p[0], p[1], p[2]])), Zp), lp = zp1 - zp0; for (const u of [0.13, 0.7]) V.seam(zp1 - lp * u, 0, 0.86); for (let k = 0; k < nd(5); k++) V.dot(zp1 - lp * (0.18 + 0.48 * k / (nd(5) - 1)), 0.42, 0.007);
        }
        if (!old) {          // barre de direction, crochet de levage, renforts des ailerons
          if (S.fw && !fe && S.fw.n > 1) for (const u of L > 2 ? [0.42, 0.72] : [0.58]) { const F = S.fw, x = u * F.span, z = F.le - F.sweep * u ** 1.25 - 0.16; K.plate([[z, F.y[0] + 0.03], [z - 0.17, F.y[0] + 0.05], [z - 0.17, F.y[0] + 0.15], [z - 0.12, F.y[0] + 0.14]], s * x, 0.007, STEEL, 2); }
          const R0 = S.rw, W = R0 ? R0.px : gp ? 0.5 : indy ? 0.605 : fe ? 0.6 : 0.455, zW = R0 ? R0.els[0][2] : gp ? -2.36 : indy ? -2.02 : fe ? -2.12 : -1.96, yW = R0 ? R0.els[0][1] : gp ? 0.785 : indy ? 0.93 : fe ? 0.86 : 0.63;
          for (let k = 0; k < nd(4); k++) box(0.004, 0.009, 0.15, s * (W + 0.0105), yW + 0.03 + k * 0.024 * (L > 2 ? 1 : 2), zW - 0.17, BLACK, 1, 0.12);          // fentes en haut des joues
          if (S.floor && S.era !== 2) for (let k = 0; k < nd(6); k++) { const z = sp(0.05, zB + S.wh[1][2] + 0.14, k / (nd(6) - 1)), w = fl(z)[1]; box(0.075, 0.012, 0.012, s * (w - 0.045), fl(z)[2] + 0.016, z, GUN); }          // nervures du bord du fond plat
        }
        if (!old && L > 2) for (const [x, z, r0, w0] of S.wh) { const xi2 = s * (x - w0 / 2 - 0.1); for (let k = 0; k < 3; k++) box(0.075, 0.006, 0.05, xi2, r0 - 0.06 + k * 0.055, z + S.wh[0][4] * 0.72 + 0.062, GUN); }          // lamelles des écopes de frein
      }
      if (!old && L > 2) { K.tube([[0.045, tub(zF - 0.12)[3] + 0.002, zF - 0.12], [0.045, tub(zF - 0.12)[3] + 0.05, zF - 0.1], [0.045, tub(zF - 0.12)[3] + 0.055, zF - 0.02]], 0.0055, STEEL); box(0.1, 0.008, 0.06, 0, tub(hz + hl + 0.17)[3] + 0.003, hz + hl + 0.17, BLACK); }          // sonde de vitesse, prise d'air du pilote
      if (gp || kind === 'fs') { const y = tub(zT)[3] - 0.045; for (const k of [-1, 0, 1]) box(0.012, 0.03, 0.006, k * 0.016, y, zT - 0.046, [1, 0.32, 0.3]); }
    }
    if (S.extra) S.extra(K, { tub, cov, pod, fl, S });          // ce qui n'existe qu'à cette époque
    driver(K, S.head, Math.min(S.head[2] + 0.52, hz + hl * 0.74), 0.17, S.round, S.pil);
    return B.build();
  }

  /* ---------- super-modified : châssis tubulaire bas, moteur à l'air décalé à droite, aileron géant articulé, gros pneu arrière ---------- */
  function superMod(bodyHex, accentHex, lv) {
    const K = kit(bodyHex, accentHex, lv), { L, B, body, acc, box, grid, foil, plate, paint } = K, HD = [0.05, 1.1, -0.55, 1];
    const T = track([[2.02, 0.16, 0.24, 0.4], [1.75, 0.27, 0.2, 0.55], [1.3, 0.36, 0.17, 0.68], [0.6, 0.43, 0.15, 0.76], [-0.1, 0.46, 0.15, 0.82], [-0.8, 0.46, 0.15, 0.88], [-1.3, 0.38, 0.17, 0.86], [-1.72, 0.22, 0.24, 0.74]]), z1 = 2.02, z0 = -1.72;
    const N = [[1, 1, 2, 1], [1, 1, 3, 1], [1, 2, 4, 2], [2, 4, 6, 2], [3, 6, 9, 3]][L], zoneOf = K.zone(N), mid = track([[2.02, 0.31], [1.3, 0.46], [0, 0.54], [-1.72, 0.54]]), hz = -0.42, hl = 0.44, hw = 0.34, ow = (z) => { const u = (z - hz) / hl; return Math.abs(u) < 1 ? hw * Math.sqrt(1 - u ** 4) : 0; };
    const Z = cuts(z1, z0, [6, 9, 14, 22, 38][L], (L ? [0, 0.6, 0.85, 0.97, 1] : [0, 1, 0.9]).flatMap((u) => [hz + u * hl, hz - u * hl])), xs = (w) => Math.min(0.12, w * 0.6), R = Z.map((z) => { const [, w, a, b] = T(z); return K.ring(w, a, b, 4.5, 0, mid(z)[1], xs(w), ow(z), N); });
    const col = (i, j, x, y, z) => { const q = zoneOf(j); return q < 0 ? DARK : paint(q, x * 2.5, z); };
    for (const s of SG) {
      const P = R.map((r, i) => r.map((p) => [s * p[0], p[1], Z[i]])); grid(P, col, (x, y, z) => { const t = T(z); return [x / t[1] / t[1], (y - (t[2] + t[3]) / 2) / (t[3] - t[2]) ** 2 * 4, 0]; }, 1);
      for (const [e, zz, d] of [[P[0], z1, 1], [P[P.length - 1], z0, -1]]) { const yc = 0.32 + (d < 0 ? 0.18 : 0); grid([e, e.map((p) => [p[0] * 0.8, sp(yc, p[1], 0.8), zz + d * 0.03]), e.map(() => [0, yc, zz + d * 0.045])], (i, j, x, y, z) => (d > 0 ? acc : col(i, j, x, y, z)), (x, y) => [x, y - yc, d], 1); }
      const C = Z.map((z, i) => [z, R[i][R[i].length - 1]]).filter(([z]) => ow(z) > 0.001); grid(C.map(([z, p]) => [[s * p[0], p[1], z], [s * p[0], 0.26, z], [0, 0.26, z]]), (i, j) => (j ? BLACK : INNER), (x, y, z, i, j) => (j ? [0, 1, 0] : [-s, 0, (hz - z) * 2]), 1);
      if (L >= 1) { const pts = []; for (let i = 0; i <= 10; i++) { const z = hz + hl * 0.995 * Math.cos(Math.PI * i / 10), k = K.ring(T(z)[1], T(z)[2], T(z)[3], 4.5, 0, mid(z)[1], xs(T(z)[1]), ow(z), N), p = k[k.length - 1]; pts.push([s * p[0], p[1] + 0.004, z]); } K.tube(pts, 0.015, DARK, 0, L >= 3 ? 24 : 10); }
    }
    /* moteur V8 à l'air : bloc, culasses chromées, cornets, filtre, collecteurs */
    const ex = -0.17, ey = 0.72, ez = 0.95;
    box(0.36, 0.2, 0.62, ex, ey, ez, GUN); box(0.2, 0.09, 0.5, ex, ey + 0.13, ez, STEEL);
    for (const s of SG) { const c = new THREE.BoxGeometry(0.13, 0.07, 0.56).rotateZ(-s * 0.6); K.geo(c, ex + s * 0.2, ey + 0.11, ez, CHROME);
      if (L >= 2) for (let k = 0; k < 4; k++) { const z = ez + 0.21 - k * 0.14; K.tube([[ex + s * 0.17, ey + 0.02, z], [ex + s * 0.33, ey - 0.04, z - 0.02], [s * 0.5, 0.5, z - 0.14]], 0.021, STEEL); } 
      if (L >= 1) K.tube([[s * 0.5, 0.52, 1.02], [s * 0.53, 0.42, 0.4], [s * 0.54, 0.36, -0.55]], 0.045, CHROME); if (L >= 1) for (const z of [0.85, -0.4]) CarFinish.bar(B, [s * 0.4, 0.4, z], [s * 0.53, z > 0 ? 0.48 : 0.37, z], 0.03, DARK); }
    if (L >= 2) { for (let k = 0; k < 8; k++) K.geo(new THREE.CylinderGeometry(0.032, 0.02, 0.09, 10), ex + (k & 1 ? 0.05 : -0.05), ey + 0.21, ez + 0.2 - (k >> 1) * 0.13, CHROME); K.cylX(0.07, 0.03, ex, ey, ez + 0.36, GUN); K.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 18).rotateX(Math.PI / 2), ex, ey - 0.02, ez + 0.33, STEEL); } else box(0.16, 0.08, 0.4, ex, ey + 0.2, ez, CHROME);
    if (L >= 2) {          // caches-culbuteurs nervurés et bouchons, fils de bougies, poulies et courroie, rampes d'injection, magnéto
      for (const s of SG) { for (let k = 0; k < 3; k++) K.geo(new THREE.BoxGeometry(0.014, 0.014, 0.54).translate((k - 1) * 0.035, 0.04, 0).rotateZ(-s * 0.6), ex + s * 0.2, ey + 0.11, ez, GUN); K.geo(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 8).translate(0.03, 0.05, 0.2).rotateZ(-s * 0.6), ex + s * 0.2, ey + 0.11, ez, RED);
        if (L >= 3) for (let k = 0; k < 4; k++) { const z = ez + 0.21 - k * 0.14; K.tube([[ex + s * 0.05, ey + 0.2, ez - 0.3], [ex + s * 0.27, ey + 0.13, z - 0.04], [ex + s * 0.21, ey + 0.03, z + 0.04]], 0.007, RED, 0, 5); }
        K.tube([[ex + s * 0.09, ey + 0.2, ez + 0.26], [ex + s * 0.09, ey + 0.2, ez - 0.26]], 0.011, RED, 0, 1); }
      K.geo(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), ex, ey + 0.2, ez - 0.32, BLACK);
      for (const [x, y, q] of [[0, 0.1, 0.05], [0.13, 0.05, 0.035], [-0.13, 0.04, 0.035]]) K.geo(new THREE.CylinderGeometry(q, q, 0.022, L > 2 ? 16 : 9).rotateX(Math.PI / 2), ex + x, ey + y, ez + 0.345, CHROME);
      for (const [a, b] of [[[0.04, 0.14], [0.155, 0.08]], [[-0.04, 0.14], [-0.155, 0.07]], [[0.14, 0.02], [0.04, -0.09]], [[-0.14, 0.01], [-0.04, -0.09]]]) CarFinish.bar(B, [ex + a[0], ey + a[1], ez + 0.35], [ex + b[0], ey + b[1], ez + 0.35], 0.016, BLACK);
      /* coque : joints des panneaux, vis, ouïes, prise d'air du nez, bouchon d'essence, barre de poussée */
      const hoop = (z) => { const [, w, a, b] = T(z), P = K.ring(w + 0.003, a, b + 0.003, 4.5, 0, mid(z)[1], xs(w), 0, N); return P; };
      for (const z of [1.55, 0.28, -1.06]) for (const s of SG) { const P = hoop(z).filter((p) => p[1] > T(z)[2] + 0.1).map((p) => [s * p[0], p[1], z]); for (let i = 0; i + 1 < P.length; i++) CarFinish.bar(B, P[i], P[i + 1], 0.009, BLACK); }
      const flank = (z, y) => { const P = hoop(z); for (let i = 0; i + 1 < P.length; i++) if (P[i][1] <= y && P[i + 1][1] >= y) return sp(P[i][0], P[i + 1][0], (y - P[i][1]) / Math.max(1e-6, P[i + 1][1] - P[i][1])); return T(z)[1]; };
      for (const s of SG) { for (let k = 0; k < 5; k++) { const z = 1.45 - k * 0.055; box(0.014, 0.1, 0.022, s * flank(z, 0.44), 0.44, z, BLACK); } if (L >= 3) for (const z of [0.2, -0.95, -1.15]) for (const y of [0.34, 0.52, 0.66]) K.cylX(0.011, 0.01, s * flank(z, y), y, z, CHROME, 6); }
      box(0.22, 0.09, 0.02, 0, 0.32, 2.055, BLACK); for (let k = 0; k < 3; k++) box(0.21, 0.008, 0.014, 0, 0.3 + k * 0.022, 2.066, STEEL);
      K.geo(new THREE.CylinderGeometry(0.055, 0.06, 0.03, 14), 0.1, T(-1.25)[3] + 0.008, -1.25, CHROME);
      for (const s of SG) K.tube([[s * 0.24, 0.62, -1.72], [s * 0.24, 0.62, -1.86], [s * 0.24, 0.42, -1.86]], 0.018, STEEL); K.tube([[-0.24, 0.62, -1.86], [0.24, 0.62, -1.86]], 0.018, STEEL, 0, 1);
    }
    /* cage de sécurité */
    const rc = 0.024, yh = 1.42; for (const s of SG) { K.tube([[s * 0.4, 0.78, -0.92], [s * 0.38, 1.2, -0.9], [s * 0.29, yh, -0.84], [s * 0.27, yh - 0.02, -0.25], [s * 0.36, 1.1, 0.02], [s * 0.41, 0.74, 0.16]], rc, body); if (L >= 1) { K.tube([[s * 0.36, 1.2, -0.9], [s * 0.3, 0.84, -1.35]], rc * 0.8, body, 0, 1); K.tube([[s * 0.39, 0.98, -0.9], [s * 0.385, 0.99, 0.08]], rc * 0.8, body, 0, 1); } }
    K.tube([[-0.29, yh, -0.84], [0.29, yh, -0.84]], rc, body, 0, 1); K.tube([[-0.27, yh - 0.02, -0.25], [0.27, yh - 0.02, -0.25]], rc, body, 0, 1); if (L >= 2) { K.tube([[-0.37, 1.2, -0.9], [0.4, 0.82, -0.92]], rc * 0.8, body, 0, 1); box(0.3, 0.26, 0.05, HD[0], HD[1] - 0.02, HD[2] - 0.22, SEAT); }
    /* aileron géant : profil à deux éléments, joues pleines à la couleur de la caisse, mâts et vérins */
    const wx = -0.2, W = 0.74; foil([-W, 0, W].map((x) => [wx + x, 1.86, 0.24, 1.34, 0.17]), 0.075, acc, 1); foil([-W, 0, W].map((x) => [wx + x, 2.12, -1.04, 0.36, 0.42]), 0.1, body, 1);
    for (const s of SG) { plate([[0.3, 1.5], [0.3, 1.94], [0.12, 2.02], [-1.4, 2.32], [-1.46, 2.3], [-1.46, 1.68], [-1.2, 1.46], [0.1, 1.4]], wx + s * (W + 0.012), 0.02, s > 0 ? body : acc, 1); if (L >= 2) for (const z of [-0.2, -0.8]) CarFinish.bar(B, [wx + s * (W + 0.026), 1.45, z], [wx + s * (W + 0.026), 2.08, z - 0.05], 0.018, STEEL, 1);
      K.tube([[s * 0.28, yh - 0.02, -0.26], [s * 0.3 + wx * 0.4, 1.87, -0.12]], 0.02, STEEL, 1, 1); K.tube([[s * 0.29, yh, -0.84], [s * 0.3 + wx * 0.4, 2.01, -0.95]], 0.02, STEEL, 1, 1); if (L >= 2) { const lo = [s * 0.3, 0.86, -1.35], hi = [s * 0.3 + wx * 0.4, 1.98, -0.86], m = lo.map((v, k) => sp(v, hi[k], 0.6)); K.tube([lo, m], 0.026, GUN, 1, 1); K.tube([m, hi], 0.014, CHROME, 1, 1); } }
    if (L >= 2) { for (const x of [-0.5, -0.17, 0.17, 0.5]) CarFinish.bar(B, [wx + x, 1.845, 0.1], [wx + x, 2.0, -0.95], 0.018, STEEL, 1); box(W * 2, 0.035, 0.01, wx, 2.285, -1.365, DARK, 1); for (const s of SG) for (const [a, b] of [[[0.29, 1.9], [0.12, 1.98]], [[0.12, 1.98], [-1.4, 2.28]], [[-1.18, 1.48], [0.1, 1.42]]]) CarFinish.bar(B, [wx + s * (W + 0.026), a[1], a[0]], [wx + s * (W + 0.026), b[1], b[0]], 0.016, STEEL, 1); }
    /* aileron avant, réservoir, pare-chocs */
    foil([-0.5, 0, 0.5].map((x) => [x, 0.36, 2.08, 0.3, 0.16]), 0.1, acc, 2); for (const s of SG) plate([[2.1, 0.28], [2.1, 0.42], [1.74, 0.52], [1.74, 0.3]], s * 0.5, 0.014, body, 2);
    box(0.4, 0.3, 0.12, 0, 0.5, -1.76, DARK); K.tube([[-0.3, 0.42, -1.66], [-0.28, 0.42, -1.84], [0.28, 0.42, -1.84], [0.3, 0.42, -1.66]], 0.02, STEEL);
    for (const s of SG) { K.tube([[s * 0.42, 0.34, 0.62], [s * 0.72, 0.34, 0.5], [s * 0.74, 0.34, -0.62], [s * 0.42, 0.34, -0.72]], 0.022, STEEL); }          // barres latérales
    /* roues et trains : essieu avant tubulaire, pont arrière */
    for (const s of SG) for (const [x, z, r, w, rr] of [[0.84, 1.25, 0.36, 0.3, 0.2], [0.76, -1.35, 0.44, 0.5, 0.2]]) {
      const xw = x - w / 2, f = z > 0; K.wheel(s, x, z, r, w, rr, 8); K.duct(s, xw, z, r, rr * 0.7); K.tube([[0, r - 0.03, z], [s * (xw - 0.106), r, z]], f ? 0.034 : 0.05, f ? STEEL : GUN, 0, 1);
      if (L >= 1) for (const [y, dy] of [[0.1, 0.08], [-0.105, -0.06]]) K.tube([[s * 0.36, r + dy + 0.02, z - (f ? 0.5 : -0.5)], [s * (xw - 0.05), r + y, z]], 0.016, STEEL, 0, 1);
      if (L >= 1) { const p = [s * (xw - 0.1), r - 0.04, z - 0.05], q = [s * 0.34, r + 0.33, z - 0.08], at = (t) => [sp(p[0], q[0], t), sp(p[1], q[1], t), sp(p[2], q[2], t)]; if (L < 2) K.tube([p, q], 0.032, GOLD, 0, 1); else { K.tube([p, q], 0.014, CHROME, 0, 1); K.tube([at(0.3), at(0.95)], 0.026, GOLD, 0, 1); for (let k = 0; k < (L > 2 ? 6 : 3); k++) K.tube([at(0.33 + k * (L > 2 ? 0.1 : 0.2)), at(0.33 + k * (L > 2 ? 0.1 : 0.2) + 0.045)], 0.038, RED, 0, 1); K.cylX(0.13, 0.012, s * (xw - 0.12), r, z, STEEL, L > 2 ? 20 : 10); } }          // amortisseur
    }
    driver(K, HD, -0.14, 0.26, 1);
    return B.build();
  }
  /* feu de pluie [hauteur, arrière] : sur la structure de choc, là où build pose le feu */
  const tail = (kind, mdl) => { const S = specOf(kind, mdl), T = S.tub, e = T[T.length - 1]; if (S.rl === 0) return null; return [e[3] - 0.045, e[0] - 0.038]; };
  /* volets mobiles (lus par drsFlap, 05f-gp.js) : Formule Espoirs, ou l'époque du Grand Prix (aucun avant le début des années 2010) */
  const flaps = (kind, mdl) => (kind !== 'f1' ? SPEC[kind].flaps || null : mdl > 0 && EPOQUES_F1[mdl] ? EPOQUES_F1[mdl].spec.flaps || null : [FLAP]);
  return { build, SPEC, FLAP, flaps, tail };
})();

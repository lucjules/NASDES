'use strict';
/* =====================================================================
   6l. LE LOCAL DE TON ÉCURIE, EN CINQ LIEUX (docs/LOCAL.md ; niveaux et travaux : 13s-local.js ; visite : 15zzzq-local.js)
   1 la camionnette et sa tente · 2 le garage loué · 3 l'atelier (bureau, salle de pièces, camion) · 4 l'usine (bureau d'études, soufflerie,
   simulateur, vitrine) · 5 le siège (hall, musée, soufflerie, simulateur, terrasse sur la piste d'essai).
   La voiture reste au milieu, à (0, 0, 0). Les autres pièces s'ouvrent à sa gauche, côte à côte, comme une maison de poupée : leur côté
   caméra (z > 0) n'a pas de mur. Tout est dessiné dans le maillage du garage (BoxDecor.build) ; ce qui éclaire (écrans, rampes, ampoules) dans un
   deuxième, sans ombre (E). Les panneaux avec du texte et les voitures exposées sont posés par Locaux.extras.
   ===================================================================== */
const Locaux = (() => {
  const { RUB, STEEL, CHROME, GUN, BLACK, RED, GRAPH, YEL, ORANGE, WHITE, WOOD } = BoxDecor.C, P = BoxDecor.P;
  const PLY = [0.64, 0.5, 0.33], OAK = [0.56, 0.41, 0.26], CONC = [0.44, 0.45, 0.47], ASPH = [0.13, 0.135, 0.15], GRASS = [0.1, 0.19, 0.08], CARD = [0.6, 0.45, 0.28], TARP = [0.17, 0.36, 0.55], LEAF = [0.13, 0.32, 0.13], GOLD = [0.85, 0.62, 0.2], SILV = [0.72, 0.75, 0.8], BRON = [0.66, 0.4, 0.22];
  const LAMP = [1, 0.97, 0.88], WARM = [1, 0.8, 0.48], COLD = [0.8, 0.9, 1], SCR = [0.09, 0.2, 0.34], PANE = [0.42, 0.55, 0.72];
  const mul = (c, k) => c.map((v) => v * k), Z0 = -7.03;
  let K = null, E = null;
  const at = (x, y, z, r) => { K.at(x, y, z, r); E.at(x, y, z, r); }, zero = () => at(0, 0, 0, 0);

  /* ---------- petits meubles, chacun posé dans son repère ---------- */
  function chaise(x, z, ry, c) {          // chaise pliante de paddock
    at(x, 0, z, ry); for (const s of [-1, 1]) { K.tube([[s * 0.23, 0.02, 0.2], [s * 0.23, 0.44, -0.16], [s * 0.23, 0.86, -0.26]], 0.012, STEEL, 6); K.tube([[s * 0.23, 0.02, -0.22], [s * 0.23, 0.44, 0.18]], 0.012, STEEL, 3); K.box(0.045, 0.02, 0.34, s * 0.25, 0.63, 0, BLACK); K.box(0.02, 0.2, 0.02, s * 0.25, 0.53, 0.12, STEEL); }
    K.rbox(0.44, 0.03, 0.4, 0.01, 0, 0.44, 0.01, c); K.rbox(0.44, 0.3, 0.025, 0.01, 0, 0.7, -0.225, c, -0.24); zero();
  }
  function glaciere(x, z, ry) {
    at(x, 0, z, ry); K.rbox(0.62, 0.3, 0.38, 0.03, 0, 0.17, 0, [0.12, 0.33, 0.62]); K.rbox(0.65, 0.08, 0.41, 0.025, 0, 0.36, 0, WHITE); K.tube([[-0.31, 0.3, 0], [-0.34, 0.46, 0], [0.34, 0.46, 0], [0.31, 0.3, 0]], 0.014, WHITE, 12);
    for (const [a, c] of [[-0.12, [0.1, 0.5, 0.25]], [0.02, ORANGE]]) { K.cyl(0.032, 0.16, a, 0.48, 0.05, c); K.cyl(0.014, 0.05, a, 0.585, 0.05, WHITE); } zero();
  }
  const portable = (x, y, z, ry) => { at(x, y, z, ry); K.rbox(0.36, 0.018, 0.25, 0.006, 0, 0.01, 0, GRAPH); K.box(0.31, 0.004, 0.12, 0, 0.021, -0.03, BLACK); K.rbox(0.36, 0.24, 0.014, 0.006, 0, 0.135, -0.14, GRAPH, -0.22); E.box(0.33, 0.205, 0.004, 0, 0.137, -0.13, SCR, -0.22); for (let i = 0; i < 4; i++) E.box(0.06 + ((i * 7) % 5) * 0.035, 0.012, 0.004, -0.06, 0.2 - i * 0.035, -0.112 - i * 0.008, i ? COLD : YEL, -0.22); zero(); };
  function ecran(x, y, z, ry, w, k) {          // écran sur pied : courbes, barres ou tableau
    at(x, y, z, ry); const h = w * 0.58; K.rbox(w, h, 0.035, 0.01, 0, h / 2 + 0.1, 0, BLACK); K.box(0.05, 0.14, 0.04, 0, 0.07, -0.03, GUN); K.rbox(0.26, 0.015, 0.17, 0.006, 0, 0.008, -0.01, GUN); const Y = h / 2 + 0.1; E.box(w - 0.03, h - 0.03, 0.004, 0, Y, 0.018, SCR);
    if (k === 1) for (let i = 0; i < 6; i++) E.box(w * 0.09, h * (0.2 + ((i * 5) % 7) * 0.08), 0.004, -w * 0.36 + i * w * 0.14, Y - h * 0.4 + h * (0.1 + ((i * 5) % 7) * 0.04), 0.021, i % 2 ? COLD : YEL);
    else for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) E.box(w * 0.07, 0.006, 0.004, -w * 0.4 + i * w * 0.073, Y + h * (0.28 - j * 0.27) + Math.sin(i * (0.7 + j * 0.4) + (k || 0)) * h * 0.08, 0.021, [YEL, [0.3, 0.85, 0.55], [1, 0.4, 0.45]][j], 0, 0, Math.cos(i * (0.7 + j * 0.4) + (k || 0)) * 0.5);
    zero();
  }
  function bureau(x, z, ry, w, n, top) {          // un bureau, n écrans, clavier, siège derrière
    at(x, 0, z, ry); K.rbox(w, 0.045, 0.75, 0.012, 0, 0.74, 0, top || OAK); for (const s of [-1, 1]) { K.box(0.04, 0.72, 0.04, s * (w / 2 - 0.06), 0.36, 0.3, GUN); K.box(0.04, 0.72, 0.04, s * (w / 2 - 0.06), 0.36, -0.3, GUN); K.box(0.03, 0.03, 0.6, s * (w / 2 - 0.06), 0.1, 0, GUN); }
    K.rbox(0.4, 0.5, 0.5, 0.012, w / 2 - 0.32, 0.45, 0, GRAPH); for (let i = 0; i < 3; i++) K.box(0.16, 0.012, 0.012, w / 2 - 0.32, 0.6 - i * 0.16, 0.256, STEEL); K.box(0.42, 0.018, 0.14, 0, 0.775, 0.16, BLACK); K.rbox(0.06, 0.03, 0.1, 0.008, 0.32, 0.78, 0.16, BLACK); K.cyl(0.036, 0.09, -w * 0.4, 0.81, 0.14, RED); K.box(0.22, 0.02, 0.3, -w * 0.3, 0.775, 0.1, WHITE, 0, 0.2); zero();
    const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.66; ecran(x + a * c - 0.16 * s, 0.76, z - a * s - 0.16 * c, ry - (n > 1 ? (i - (n - 1) / 2) * 0.35 : 0), 0.62, i); }
  }
  function siege(x, z, ry, c) { at(x, 0, z, ry); K.rbox(0.46, 0.08, 0.45, 0.025, 0, 0.48, 0, c || GRAPH); K.rbox(0.44, 0.52, 0.06, 0.025, 0, 0.82, -0.22, c || GRAPH, -0.1); K.cyl(0.024, 0.34, 0, 0.27, 0, GUN); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; K.tube([[0, 0.12, 0], [Math.cos(a) * 0.27, 0.06, Math.sin(a) * 0.27]], 0.015, GUN, 2); K.ball(0.028, Math.cos(a) * 0.27, 0.03, Math.sin(a) * 0.27, BLACK); } zero(); }
  function canape(x, z, ry, w, c) { at(x, 0, z, ry); K.rbox(w, 0.24, 0.8, 0.05, 0, 0.26, 0, c); K.rbox(w, 0.42, 0.2, 0.06, 0, 0.58, -0.32, mul(c, 0.92), -0.12); for (const s of [-1, 1]) { K.rbox(0.18, 0.42, 0.8, 0.05, s * (w / 2 - 0.06), 0.36, 0, mul(c, 0.86)); for (const e of [-1, 1]) K.cyl(0.025, 0.14, s * (w / 2 - 0.12), 0.07, e * 0.3, GUN); } const n = Math.round(w / 0.75); for (let i = 0; i < n; i++) K.rbox((w - 0.36) / n - 0.02, 0.12, 0.58, 0.04, -w / 2 + 0.18 + (i + 0.5) * (w - 0.36) / n, 0.43, 0.06, mul(c, 1.08)); zero(); }
  function plante(x, z, h) {
    K.cyl(0.2, 0.36, x, 0.18, z, WHITE, 0, 0, 0.25); K.cyl(0.22, 0.03, x, 0.35, z, [0.16, 0.1, 0.06]); if (K.L < 2) { K.ball(h * 0.28, x, 0.4 + h * 0.4, z, LEAF); return; }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.18 + 0.36 * ((i * 7) % 5) / 4, y = 0.4 + h * (0.2 + 0.75 * i / 26), g = new THREE.SphereGeometry(0.15, 8, 5); g.scale(0.42, 0.06, 1.3); g.translate(0, 0, 0.17); g.rotateX(-0.5 + 0.7 * ((i * 3) % 4) / 3); g.rotateY(a); K.put(g, x + Math.sin(a) * r * 0.35, y, z + Math.cos(a) * r * 0.35, mul(LEAF, 0.8 + 0.4 * ((i * 5) % 3) / 2)); }
    K.tube([[x, 0.35, z], [x + 0.03, 0.4 + h * 0.5, z], [x, 0.4 + h * 0.9, z + 0.02]], 0.02, [0.3, 0.22, 0.12]);
  }
  /* une coupe sur son socle ; s : hauteur */
  function coupe(x, y, z, s, c) { const V = [[0, 0.14], [0.19, 0.14], [0.17, 0.19], [0.05, 0.25], [0.035, 0.4], [0.07, 0.44], [0.035, 0.48], [0.06, 0.54], [0.25, 0.68], [0.32, 0.9], [0.3, 0.9], [0.23, 0.71], [0, 0.6]].map((p) => new THREE.Vector2(p[0] * s, p[1] * s)); K.put(new THREE.LatheGeometry(V, 20), x, y, z, c); K.rbox(0.44 * s, 0.14 * s, 0.44 * s, 0.01, x, y + 0.07 * s, z, [0.1, 0.07, 0.05]); for (const e of [-1, 1]) K.put(new THREE.TorusGeometry(0.1 * s, 0.022 * s, 6, 14), x + e * 0.31 * s, y + 0.76 * s, z, c); }
  function cartons(x, z, n, sd) { let y = 0; for (let i = 0; i < n; i++) { const h = 0.34 + ((i * 7 + sd) % 3) * 0.05, w = 0.5 + ((i * 5 + sd) % 3) * 0.06; at(x, 0, z, ((i * 3 + sd) % 5 - 2) * 0.12); K.box(w, h, 0.44, 0, y + h / 2, 0, mul(CARD, 0.92 + ((i + sd) % 3) * 0.08)); K.box(0.07, 0.004, 0.445, 0, y + h + 0.001, 0, [0.76, 0.62, 0.42]); K.box(0.16, 0.09, 0.004, w * 0.2, y + h * 0.6, 0.222, WHITE); y += h; } zero(); }
  /* un casque posé, visière vers +z */
  function casque(x, y, z, r, c1, c2) { const g = new THREE.SphereGeometry(r, 26, 18); g.scale(0.92, 1.02, 1.12); K.put(g, x, y, z, (a, b, c) => (b > r * 0.42 ? c2 : c1)); const v = new THREE.SphereGeometry(r * 1.015, 20, 8, Math.PI / 2 - 1.05, 2.1, 1.25, 0.52); v.scale(0.92, 1.02, 1.12); K.put(v, x, y, z, BLACK); K.rbox(r * 1.15, r * 0.42, r * 0.42, r * 0.14, x, y - r * 0.62, z + r * 0.86, c1); K.cyl(r * 0.66, r * 0.16, x, y - r * 0.98, z, BLACK); }
  /* les casiers des pilotes : le tien est ouvert, ton casque est posé dessus et ta combinaison pend dedans */
  function casiers(x, z, ry, body, acc, h) {          // h : côté de la charnière (1 ou −1) ; la porte ouverte ne cache pas le dedans
    at(x, 0, z, ry); K.rbox(1.38, 1.86, 0.03, 0.01, 0, 0.98, -0.23, GRAPH); K.box(1.38, 0.05, 0.48, 0, 0.04, 0, GRAPH); K.box(1.38, 0.03, 0.48, 0, 1.92, 0, GRAPH); for (const u of [-0.69, -0.23, 0.23, 0.69]) K.box(0.02, 1.86, 0.48, u, 0.98, 0, GRAPH);
    for (const u of [-0.46, 0.46]) { K.rbox(0.44, 1.8, 0.02, 0.008, u, 0.98, 0.24, body); for (let i = 0; i < 4; i++) K.box(0.24, 0.012, 0.006, u, 1.64 + i * 0.04, 0.253, BLACK); K.box(0.03, 0.12, 0.02, u + 0.16, 1.0, 0.255, STEEL); } h = h || 1; K.at(x + h * Math.cos(ry) * 0.24 + Math.sin(ry) * 0.24, 0, z - h * Math.sin(ry) * 0.24 + Math.cos(ry) * 0.24, ry + h * 1.75); K.rbox(0.44, 1.8, 0.02, 0.008, -h * 0.22, 0.98, 0, body);
    at(x, 0, z, ry); K.rbox(0.32, 0.55, 0.12, 0.04, 0, 1.45, 0, acc); for (const s of [-1, 1]) { K.box(0.09, 0.5, 0.09, s * 0.18, 1.42, 0, acc, 0, 0, s * 0.1); K.box(0.12, 0.62, 0.1, s * 0.08, 0.9, 0, acc); } K.box(0.33, 0.04, 0.125, 0, 1.3, 0, body); K.rbox(0.2, 0.09, 0.3, 0.02, 0, 0.12, 0.02, BLACK); E.box(0.4, 0.012, 0.03, 0, 1.89, 0.2, WARM);
    casque(0, 2.09, 0, 0.15, body, acc); K.box(0.9, 0.05, 0.3, 0, 0.42, 0.75, OAK); for (const s of [-1, 1]) K.box(0.05, 0.4, 0.26, s * 0.36, 0.2, 0.75, GUN); zero();
  }
  const cone = (x, z) => { K.rbox(0.36, 0.03, 0.36, 0.01, x, 0.015, z, ORANGE); K.cyl(0.13, 0.5, x, 0.28, z, ORANGE, 0, 0, 0.03); K.cyl(0.098, 0.1, x, 0.32, z, WHITE, 0, 0, 0.078); };
  const cadre = (x, y, z, w, h, c) => { K.rbox(w, h, 0.03, 0.008, x, y, z, BLACK); K.box(w - 0.08, h - 0.08, 0.008, x, y, z + 0.014, c); K.box(w * 0.5, h * 0.1, 0.004, x - w * 0.12, y + h * 0.22, z + 0.02, WHITE); K.box(w * 0.62, h * 0.18, 0.004, x, y - h * 0.12, z + 0.02, mul(c, 0.55), 0, 0, 0.08); };
  const rampe = (x, y, z, w, d, c) => { K.rbox(w + 0.06, 0.05, d + 0.06, 0.01, x, y + 0.03, z, GRAPH); E.box(w, 0.02, d, x, y, z, c || LAMP); };
  const lustre = (x, y, z, r, c) => { K.cyl(0.006, 1.2, x, y + 0.7, z, BLACK, 0, 0, 0.006, 6); K.cyl(r, 0.2, x, y + 0.1, z, c, 0, 0, r * 0.35); E.cyl(r * 0.8, 0.012, x, y + 0.005, z, WARM); };

  /* une pièce : sol, mur du fond, cloisons ; x1 < x0 (on va vers la gauche). s : { h, mur, bas, sol, cloison : côté gauche fermé } */
  function piece(x0, x1, s) {
    const w = x0 - x1, cx = (x0 + x1) / 2, h = s.h || 3.5; K.box(w, 0.02, 10.4, cx, 0.0, -1.9, s.sol);
    K.box(w, h, 0.1, cx, h / 2, Z0 - 0.02, s.mur); if (s.bas) K.box(w, 1.0, 0.03, cx, 0.5, Z0 + 0.045, s.bas); K.box(w, 0.1, 0.03, cx, 0.05, Z0 + 0.06, BLACK); K.box(w, 0.09, 0.16, cx, h + 0.045, Z0, GRAPH);
    /* cloison de gauche : pleine au fond, vitrée devant, ouverte sur le passage */
    if (s.cloison !== false) { K.box(0.1, h, 2.0, x1, h / 2, Z0 + 1.0, s.mur); K.box(0.14, 0.09, 6.0, x1, h + 0.045, Z0 + 3.0, GRAPH); for (const z of [Z0 + 2.04, Z0 + 4.0]) K.box(0.08, h, 0.08, x1, h / 2, z, GRAPH); K.box(0.07, 0.07, 2.0, x1, 1.0, Z0 + 3.0, GRAPH); K.box(0.06, 0.95, 1.9, x1, 0.5, Z0 + 3.0, s.bas || s.mur); }
  }
  /* le dehors, tout autour d'un bâtiment : asphalte sombre derrière les murs, pelouse au loin */
  /* devant le bâtiment : le parvis, ses places de parking, une haie basse (niveaux 3 à 5) */
  function parvis(x1, x0) {
    const w = x0 - x1, cx = (x0 + x1) / 2; K.box(w + 70, 0.02, 30, cx, -0.012, 18.2, mul(ASPH, 1.25)); K.box(w + 70, 0.02, 40, cx, -0.022, 15, ASPH); K.box(w, 0.07, 0.28, cx, 0.02, 3.45, [0.5, 0.51, 0.53]);
    for (let x = x0 - 3; x > x1 + 2; x -= 2.8) K.box(0.1, 0.005, 4.6, x, 0.002, 7.4, [0.62, 0.64, 0.66]); for (const s of [-1, 1]) K.box(26, 0.02, 40, cx + s * (w / 2 + 13.05), 0.0, 2, mul(ASPH, 1.1));
  }
  function dehors(x1, x0) { K.box(x0 - x1 + 40, 0.02, 9, (x0 + x1) / 2, 0.004, Z0 - 4.65, ASPH); K.box(x0 - x1 + 60, 0.02, 24, (x0 + x1) / 2, 0.002, Z0 - 21, GRASS); }

  /* ---------- la camionnette : 5,2 m, l'avant vers la gauche, son flanc vers la caméra, les portes arrière ouvertes ---------- */
  function fourgon(x, z, ry, body, acc) {
    at(x, 0, z, ry); const W2 = 0.96, dk = [0.05, 0.06, 0.08], low = mul(body, 0.72);
    /* cabine : le profil, découpé dans l'épaisseur */
    { const s = new THREE.Shape(); s.moveTo(-0.72, 0.34); s.lineTo(-2.62, 0.34); s.quadraticCurveTo(-2.76, 0.36, -2.74, 0.62); s.lineTo(-2.68, 0.98); s.quadraticCurveTo(-2.62, 1.14, -2.42, 1.18); s.lineTo(-2.12, 1.26); s.lineTo(-1.52, 2.16); s.quadraticCurveTo(-1.42, 2.33, -1.2, 2.36); s.lineTo(-0.72, 2.38); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1.84, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelOffset: -0.05, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -0.92); K.put(g, 0, 0, 0, body); }
    K.box(1.08, 0.02, 1.62, -1.83, 1.725, 0, dk, 0, 0, 0.984);          // pare-brise
    { const s = new THREE.Shape(); s.moveTo(-2.0, 1.3); s.lineTo(-1.46, 2.1); s.lineTo(-0.88, 2.1); s.lineTo(-0.88, 1.3); s.closePath(); for (const e of [1, -1]) { const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); g.translate(0, 0, e > 0 ? W2 + 0.002 : -W2 - 0.014); K.put(g, 0, 0, 0, dk); } }
    /* la caisse : creuse, on voit dedans par l'arrière */
    for (const e of [-1, 1]) { K.rbox(3.34, 1.82, 0.06, 0.02, 0.92, 1.46, e * 0.93, body); K.box(3.34, 0.26, 0.05, 0.92, 0.46, e * 0.93, low); K.box(3.2, 0.05, 0.02, 0.9, 1.0, e * 0.965, BLACK); }
    K.rbox(3.36, 0.07, 1.9, 0.025, 0.92, 2.37, 0, body); K.box(3.3, 0.06, 1.8, 0.92, 0.52, 0, PLY); K.box(0.04, 1.8, 1.8, -0.7, 1.45, 0, PLY); for (const e of [-1, 1]) K.box(3.2, 1.7, 0.012, 0.92, 1.45, e * 0.893, PLY);
    for (const e of [-1, 1]) K.box(0.05, 1.85, 0.05, 2.56, 1.45, e * 0.92, body); K.box(0.05, 0.05, 1.85, 2.56, 2.34, 0, body); K.rbox(0.14, 0.2, 1.9, 0.03, 2.62, 0.42, 0, BLACK);
    /* dedans : étagères, bacs, une roue, la combinaison et le casque pendus */
    for (const y of [0.98, 1.5]) { K.box(2.6, 0.025, 0.4, 0.75, y, -0.68, PLY); for (let i = 0; i < 6; i++) K.rbox(0.34, 0.2, 0.3, 0.015, -0.3 + i * 0.41, y + 0.115, -0.68, [RED, [0.1, 0.35, 0.75], YEL, GRAPH, [0.1, 0.5, 0.25], ORANGE][(i + (y > 1.2 ? 2 : 0)) % 6]); }
    K.rbox(0.5, 0.62, 0.05, 0.03, 1.7, 1.72, 0.84, acc); for (const e of [-1, 1]) K.box(0.13, 0.5, 0.05, 1.7 + e * 0.3, 1.74, 0.84, acc, 0, 0, e * 0.12); for (const e of [-1, 1]) K.box(0.17, 0.6, 0.05, 1.7 + e * 0.12, 1.15, 0.84, acc); casque(1.0, 0.71, 0.3, 0.15, body, acc); for (const e of [-1, 1]) K.rbox(0.86, 0.24, 0.3, 0.03, 1.72, 0.66, e * 0.75, PLY);
    for (let i = 0; i < 3; i++) P.tyre(K, 0.1 + i * 0.02, 0.62 + i * 0.15, 0.5, 0.15, 0.14, RUB, true); E.box(1.6, 0.02, 0.06, 0.9, 2.31, 0, WARM);
    /* portes arrière ouvertes */
    for (const e of [-1, 1]) { K.box(0.05, 1.82, 0.9, 2.62 + 0.42, 1.44, e * 1.1, body, 0, e * 1.1); K.box(0.012, 0.5, 0.62, 2.62 + 0.42 + (e > 0 ? 0.0 : 0.0), 1.9, e * 1.1, dk, 0, e * 1.1); }
    /* portières, poignées, rétroviseurs, feux, calandre, plaques */
    for (const e of [-1, 1]) { K.box(0.012, 1.75, 0.006, -0.8, 1.25, e * (W2 + 0.004), dk); K.box(0.012, 1.0, 0.006, -2.02, 0.82, e * (W2 + 0.004), dk); K.box(0.15, 0.03, 0.02, -0.98, 1.2, e * (W2 + 0.012), BLACK); K.rbox(0.09, 0.26, 0.18, 0.03, -1.98, 1.42, e * 1.09, BLACK); K.rbox(0.14, 0.2, 0.3, 0.03, -2.66, 0.86, e * 0.72, [0.9, 0.95, 1]); K.box(0.03, 0.42, 0.1, 2.6, 1.0, e * 0.9, [1, 0.15, 0.15]); }
    K.rbox(0.16, 0.26, 1.86, 0.05, -2.76, 0.46, 0, BLACK); K.box(0.02, 0.22, 0.95, -2.725, 0.82, 0, BLACK); for (let i = 0; i < 4; i++) K.box(0.024, 0.016, 0.9, -2.73, 0.75 + i * 0.05, 0, STEEL); K.box(0.02, 0.11, 0.5, -2.85, 0.46, 0, WHITE); K.box(0.02, 0.11, 0.5, 2.7, 0.44, 0, WHITE);
    /* roues */
    for (const wx of [-1.92, 1.72]) for (const e of [-1, 1]) { K.cyl(0.42, 0.03, wx, 0.42, e * 0.95, dk, Math.PI / 2, 0); P.tyre(K, wx, 0.34, e * 0.88, 0.34, 0.22, RUB, false, e < 0 ? Math.PI : 0); }
    /* galerie : échelle, bâche roulée, deux trains de pneus */
    for (const e of [-1, 1]) K.tube([[-0.9, 2.52, e * 0.78], [2.4, 2.52, e * 0.78]], 0.016, STEEL, 2); for (const X of [-0.7, 0.3, 1.3, 2.3]) { K.box(0.035, 0.03, 1.62, X, 2.5, 0, STEEL); for (const e of [-1, 1]) K.box(0.03, 0.1, 0.03, X, 2.45, e * 0.78, STEEL); }
    for (const e of [-1, 1]) K.box(3.1, 0.05, 0.03, 0.75, 2.56, 0.42 + e * 0.17, STEEL); for (let i = 0; i < 9; i++) K.box(0.03, 0.03, 0.34, -0.6 + i * 0.34, 2.56, 0.42, STEEL); K.cyl(0.12, 2.2, 0.6, 2.64, -0.3, TARP, 0, Math.PI / 2); zero();
  }
  /* la tente : quatre pieds, une toile en pointe aux couleurs de l'écurie, un volant tout autour, des ampoules */
  function tente(w, d, body, acc, x0, z0) {
    at(x0, 0, z0, 0); const H = 2.3, a = w / 2, b = d / 2, cone4 = (y, h, c, inv) => { const g = new THREE.ConeGeometry(Math.SQRT1_2, h, 4, 1, true); g.rotateY(Math.PI / 4); g.scale(w + 0.1, 1, d + 0.1); if (inv) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.computeVertexNormals(); } K.put(g, 0, y + h / 2, 0, c); };
    cone4(H + 0.26, 0.95, body); cone4(H + 0.25, 0.94, mul(body, 0.8), true); K.cyl(0.03, 0.14, 0, H + 1.24, 0, STEEL);
    for (const s of [-1, 1]) { K.box(w + 0.1, 0.27, 0.02, 0, H + 0.13, s * (b + 0.04), body); K.box(0.02, 0.27, d + 0.1, s * (a + 0.04), H + 0.13, 0, body); K.box(w + 0.11, 0.05, 0.024, 0, H + 0.02, s * (b + 0.04), acc); K.box(0.024, 0.05, d + 0.11, s * (a + 0.04), H + 0.02, 0, acc);
      for (const e of [-1, 1]) { K.box(0.036, H + 0.25, 0.036, s * a, (H + 0.25) / 2, e * b, [0.66, 0.68, 0.72]); K.box(0.18, 0.012, 0.18, s * a, 0.008, e * b, STEEL); K.rbox(0.34, 0.12, 0.24, 0.04, s * (a + 0.02), 0.08, e * (b + 0.02), GRAPH); }
      for (let i = 0; i < 4; i++) { const u = -a + (i + 0.5) * w / 4, v = -b + (i + 0.5) * d / 4, q = i % 2 ? 1 : -1; K.tube([[u - w / 8, H + 0.08 + q * 0.1, s * b], [u + w / 8, H + 0.08 - q * 0.1, s * b]], 0.01, STEEL, 2); K.tube([[s * a, H + 0.08 + q * 0.1, v - d / 8], [s * a, H + 0.08 - q * 0.1, v + d / 8]], 0.01, STEEL, 2); } }
    /* guirlande sous le volant, et une rampe au-dessus du travail */
    const n = 9; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, dip = 0.1 * Math.sin(u * Math.PI * 3) ** 2; E.ball(0.035, -a + u * w, H - 0.08 - dip, s * (b - 0.03), WARM); E.ball(0.035, s * (a - 0.03), H - 0.08 - dip, -b + u * d, WARM); }
    K.rbox(1.9, 0.05, 0.1, 0.01, 0, H + 0.32, 0, GRAPH); E.box(1.8, 0.014, 0.07, 0, H + 0.29, 0, LAMP); zero();
  }

  /* ---------- les travaux : un échafaudage, des bâches, du matériel, un panneau ; w : largeur du chantier, le long de x ; ry : tourné ---------- */
  function chantier(x, z, ry, w, h) {
    at(x, 0, z, ry); const n = Math.max(2, Math.round(w / 1.5)), st = w / n;
    for (let i = 0; i <= n; i++) for (const d of [0, 0.75]) { K.cyl(0.024, h, -w / 2 + i * st, h / 2, d, STEEL); K.cyl(0.05, 0.015, -w / 2 + i * st, 0.008, d, GUN); } for (const y of [1.75, h - 0.15]) for (const d of [0, 0.75]) K.cyl(0.02, w, 0, y, d, STEEL, 0, Math.PI / 2);
    for (let i = 0; i <= n; i++) K.cyl(0.018, 0.75, -w / 2 + i * st, 1.75, 0.375, STEEL, Math.PI / 2, 0); K.box(w, 0.045, 0.68, 0, 1.79, 0.375, WOOD); for (let i = 0; i < n; i++) K.tube([[-w / 2 + i * st, 0.1, 0.77], [-w / 2 + (i + 1) * st, 1.7, 0.77]], 0.012, STEEL, 2);
    /* les bâches : de vraies toiles à plis, attachées en haut */
    const cloth = (cx, cw, y0, y1, d, c) => { const g = new THREE.PlaneGeometry(cw, y1 - y0, 26, 8), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const u = A.getX(i), v = (A.getY(i) + (y1 - y0) / 2) / (y1 - y0); A.setZ(i, Math.sin(u * 9 + cx * 3) * 0.05 * (1.2 - v) + Math.sin(u * 23 + v * 3) * 0.014); } g.computeVertexNormals(); K.put(g, cx, (y0 + y1) / 2, d, c); };
    for (let i = 0; i < n; i++) cloth(-w / 2 + (i + 0.5) * st, st - 0.05, 0.06 + (i % 2) * 0.12, h - 0.1, -0.06, i % 3 === 1 ? [0.75, 0.77, 0.8] : TARP); for (let i = 0; i <= n * 3; i++) K.ball(0.02, -w / 2 + i * st / 3, h - 0.13, -0.02, STEEL);
    /* bétonnière, sacs, brouette, seaux, planches, ruban */
    K.at(x + Math.cos(ry) * (w / 2 - 0.5) + Math.sin(ry) * 1.7, 0, z - Math.sin(ry) * (w / 2 - 0.5) + Math.cos(ry) * 1.7, ry + 0.4); K.cyl(0.3, 0.5, 0, 0.78, 0, ORANGE, 0.5, 0, 0.18); K.cyl(0.3, 0.22, 0, 0.55, -0.18, ORANGE, 0.5, 0, 0.3); K.cyl(0.17, 0.04, 0, 0.99, 0.115, BLACK, 0.5, 0); for (const s of [-1, 1]) { K.tube([[s * 0.34, 0.7, 0], [s * 0.36, 0.02, 0.3]], 0.02, GRAPH, 2); K.tube([[s * 0.34, 0.7, 0], [s * 0.36, 0.12, -0.35]], 0.02, GRAPH, 2); K.cyl(0.12, 0.05, s * 0.4, 0.12, -0.35, RUB, 0, Math.PI / 2); }
    K.at(x + Math.sin(ry) * 1.55, 0, z + Math.cos(ry) * 1.55, ry); for (let i = 0; i < 5; i++) K.rbox(0.56, 0.13, 0.36, 0.05, -w * 0.18 + (i % 2) * 0.06, 0.07 + Math.floor(i / 2) * 0.13, (i % 2) * 0.4 - 0.2, [0.74, 0.72, 0.66], 0, (i % 3) * 0.1); for (let i = 0; i < 6; i++) K.box(2.0, 0.035, 0.16, w * 0.12, 0.02 + (i % 3) * 0.038, 0.1 + Math.floor(i / 3) * 0.18, mul(WOOD, 0.95 + (i % 2) * 0.15), 0, 0.04 * (i % 3)); K.cyl(0.13, 0.26, -w * 0.4, 0.13, 0.25, WHITE, 0, 0, 0.15); K.cyl(0.13, 0.26, -w * 0.4 + 0.3, 0.13, 0.1, [0.15, 0.4, 0.7], 0, 0, 0.15);
    /* barrière rayée, cônes */
    for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) K.box(w * 0.36 / 7 + 0.002, 0.14, 0.03, s * w * 0.25 + (i - 3) * w * 0.36 / 7, 0.86, 1.0, i % 2 ? WHITE : RED); for (const e of [-1, 1]) { K.box(0.04, 0.95, 0.04, s * w * 0.25 + e * w * 0.16, 0.47, 1.0, GUN); K.box(0.05, 0.04, 0.5, s * w * 0.25 + e * w * 0.16, 0.03, 1.0, GUN); } }
    zero();
  }

  const DZ = 0.95;          // la tente est un peu en arrière : la voiture est à son bord, aucun poteau ne passe devant
  /* où se gare la camionnette, selon la taille de la voiture ; put : pose un objet sur son flanc, dans son repère */
  function van(S) { const td = Math.max(4.6, (S ? S.z : 2) + 1.3), v = { x: -1.9, z: -td / 2 - 1.75 - DZ, ry: -0.06 }; v.put = (m, x, y, z) => { const c = Math.cos(v.ry), s = Math.sin(v.ry); m.position.set(v.x + x * c + z * s, y, v.z - x * s + z * c); m.rotation.y = v.ry; }; return v; }

  /* ---------- niveau 1 : la camionnette et la tente, au paddock, à la tombée du jour ---------- */
  function paddock(ti, o) {
    const body = BoxDecor.arr(ti.body), acc = BoxDecor.arr(ti.acc == null ? 0xffffff : ti.acc), S = o.size || { x: 1.4, z: 2 }, tw = Math.max(5.0, S.x + 3.1), td = Math.max(4.6, S.z + 1.3), V = van(S), zv = V.z, O = BoxDecor.OUT.paddock;
    if (!o.tall) tente(tw + 0.7, td, body, acc, 0.35, -DZ); K.rbox(Math.min(tw, S.x + 2.1), 0.012, S.z + 1.5, 0.004, 0, 0.004, 0, [0.09, 0.095, 0.11]); fourgon(V.x, V.z, V.ry, body, acc);
    /* la caisse à outils de Sam, le compresseur, les pneus */
    P.chest(K, -tw / 2 + 0.55, -td / 2 + 0.85 - DZ, 0.75, RED, 1.05); if (o.cups) o.cups.slice(0, 3).forEach((m, i) => coupe(V.x + 1.98 + i * 0.05, 0.56, zv - 0.35 + i * 0.36, 0.3, [GOLD, GOLD, SILV, BRON][m] || GOLD)); P.compressor(K, O[0], O[2] - 0.265); K.at(0, 0, 0); for (const [x, z, n] of [[3.05, -2.85, 6], [3.42, -2.6, 5], [3.1, -2.45, 4]]) for (let i = 0; i < n; i++) P.tyre(K, x, 0.075 + i * 0.145, z, 0.15, 0.14, RUB, true);
    for (const [x, c] of [[1.55, RED], [1.92, [0.1, 0.35, 0.75]]]) { K.rbox(0.3, 0.4, 0.17, 0.03, x, 0.2, zv + 0.4, c); K.tube([[x - 0.1, 0.4, zv + 0.4], [x, 0.47, zv + 0.4], [x + 0.1, 0.4, zv + 0.4]], 0.013, c); }
    /* le « bureau » : une table pliante, un portable, la caisse */
    at(-tw / 2 - 1.0, 0, 0.55, 1.25); K.rbox(1.5, 0.035, 0.68, 0.01, 0, 0.73, 0, WHITE); for (const s of [-1, 1]) for (const e of [-1, 1]) K.tube([[s * 0.62, 0.72, e * 0.26], [s * 0.62, 0.01, -e * 0.26]], 0.013, STEEL, 2); K.rbox(0.3, 0.12, 0.2, 0.015, 0.5, 0.81, 0.05, [0.16, 0.38, 0.26]); K.box(0.1, 0.02, 0.012, 0.5, 0.88, 0.05, STEEL); K.box(0.22, 0.012, 0.3, -0.5, 0.755, 0.06, WHITE, 0, 0.25); K.box(0.22, 0.012, 0.3, -0.42, 0.765, 0.02, [0.95, 0.9, 0.6], 0, -0.1); K.cyl(0.045, 0.22, -0.66, 0.86, -0.16, GRAPH); K.cyl(0.036, 0.07, 0.28, 0.785, 0.2, RED); zero(); portable(-tw / 2 - 1.0, 0.75, 0.55, 1.25);
    /* le coin des pilotes : la glacière et trois chaises */
    glaciere(-tw / 2 - 0.35, 2.55, 0.5); chaise(-tw / 2 - 1.25, 2.2, 1.1, acc); chaise(-tw / 2 - 1.05, 3.1, 1.9, body); chaise(-tw / 2 - 0.1, 3.4, 2.8, [0.12, 0.33, 0.62]);
    /* le paddock autour : barrières, voisins, mâts d'éclairage, tribune */
    for (let i = 0; i < 22; i++) { const x = -27 + i * 2.4; K.tube([[x - 1.1, 0.05, -12.5], [x - 1.1, 1.05, -12.5], [x + 1.1, 1.05, -12.5], [x + 1.1, 0.05, -12.5]], 0.02, STEEL, 9); if (K.L >= 2) for (let j = 0; j < 9; j++) K.box(0.012, 0.86, 0.012, x - 0.95 + j * 0.24, 0.6, -12.5, STEEL); }
    const N = [[0.16, 0.36, 0.62], [0.72, 0.56, 0.12], [0.14, 0.42, 0.25], [0.6, 0.6, 0.64], [0.5, 0.16, 0.4]];
    for (const [i, x, z] of [[0, -13, -7.6], [1, 9.6, -8.4], [2, -20.5, -5], [3, 16.5, -5.5], [4, 3, -17.5], [1, -9, -18.5]]) { const g = new THREE.ConeGeometry(Math.SQRT1_2, 0.9, 4, 1); g.rotateY(Math.PI / 4); g.scale(4.2, 1, 3.6); K.put(g, x, 2.95, z, N[i]); for (const [w, d, a, b] of [[4.2, 0.03, 0, 1.8], [4.2, 0.03, 0, -1.8], [0.03, 3.6, 2.1, 0], [0.03, 3.6, -2.1, 0]]) K.box(w, 0.26, d, x + a, 2.38, z + b, mul(N[i], 0.85)); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(0.05, 2.4, 0.05, x + a * 2.05, 1.2, z + b * 1.75, STEEL); E.box(1.4, 0.03, 0.08, x, 2.3, z, WARM);
      K.rbox(1.25, 0.28, 0.75, 0.05, x, 0.42, z, N[(i + 2) % 5]); K.rbox(4.6, 1.75, 1.9, 0.16, x + (i % 2 ? 0.8 : -0.8), 1.25, z - 2.9, i % 2 ? WHITE : [0.3, 0.32, 0.36]); for (const a of [-1.4, 1.4]) K.cyl(0.33, 0.25, x + (i % 2 ? 0.8 : -0.8) + a, 0.33, z - 1.95, RUB, Math.PI / 2, 0); }
    for (const x of [-16, 7.5]) { K.cyl(0.11, 11, x, 5.5, -13.4, GRAPH, 0, 0, 0.07); K.box(2.2, 0.8, 0.2, x, 11, -13.3, GRAPH, 0.35); for (let i = 0; i < 4; i++) E.box(0.42, 0.6, 0.05, x - 0.78 + i * 0.52, 10.97, -13.16, LAMP, 0.35); }
    for (let r = 0; r < 6; r++) K.box(24, 0.42, 0.9, -4, 0.6 + r * 0.42, -23 - r * 0.9, r % 2 ? [0.2, 0.22, 0.27] : [0.26, 0.28, 0.33]); K.box(24, 0.12, 6.4, -4, 5.6, -26, GRAPH, 0.08); for (const x of [-15.6, -8, 0, 7.6]) K.box(0.14, 4, 0.14, x, 3.6, -28.2, GRAPH); K.box(90, 0.02, 9, 0, 0.003, -17.2, GRASS);
    if (o.works) { cartons(-5.6, zv + 1.9, 3, 1); cartons(-5.0, zv + 1.6, 2, 4); cartons(-6.2, zv + 1.7, 2, 2); garageLoue(4.9, zv - 1.6); chantier(4.9, zv + 0.35, 0, 4.4, 3.1); }
    return [];
  }
  /* la façade du garage qu'on est en train de préparer, à côté de la tente */
  function garageLoue(x, z) { K.box(5.0, 3.3, 3.4, x, 1.65, z, [0.5, 0.48, 0.45]); K.box(5.3, 0.16, 3.7, x, 3.38, z, GRAPH); }

  /* ---------- niveau 2 : le garage loué, douze mètres sur sept, en parpaings ---------- */
  function loue(ti, o) {
    const body = BoxDecor.arr(ti.body), X = 6.2, H = 4.0, wall = [0.62, 0.6, 0.56], low = [0.3, 0.36, 0.38]; let L = [];
    dehors(-X, X); K.box(14, 0.02, 18, -X - 7.1, 0.003, 1, ASPH); K.box(14, 0.02, 18, X + 7.1, 0.003, 1, ASPH);
    /* murs de parpaings : le bas peint, le haut brut, chaque rang décalé */
    const mur = (w, put) => { if (K.L < 2) { put(0, H / 2, w, H, wall); return; } const bw = 0.62, bh = 0.25, R = Math.round(H / bh); for (let j = 0; j < R; j++) { const off = j % 2 ? bw / 2 : 0; for (let u = -w / 2 - off; u < w / 2 - 0.02; u += bw) { const a = Math.max(u, -w / 2), b = Math.min(u + bw, w / 2); if (b - a < 0.05) continue; const v = 0.95 + 0.09 * (((j * 7 + Math.round(u * 9)) % 5 + 5) % 5) / 4; put((a + b) / 2, (j + 0.5) * bh, b - a - 0.012, bh - 0.012, mul(j < 5 ? low : wall, v)); } } };
    mur(2 * X, (u, y, w, h, c) => K.box(w, h, 0.08, u, y, Z0, c)); mur(9, (u, y, w, h, c) => K.box(0.08, h, w, -X, y, -2.53 + u, c)); mur(5.2, (u, y, w, h, c) => K.box(0.08, h, w, X, y, -4.43 + u, c)); K.box(2 * X + 0.1, H, 0.02, 0, H / 2, Z0 - 0.05, mul(wall, 0.5)); for (const [s, d, z] of [[-1, 9, -2.53], [1, 5.2, -4.43]]) K.box(0.02, H, d, s * (X + 0.05), H / 2, z, mul(wall, 0.5));
    K.box(2 * X + 0.2, 0.16, 0.24, 0, H + 0.06, Z0, GRAPH); K.box(0.24, 0.16, 9, -X, H + 0.06, -2.53, GRAPH); K.box(0.24, 0.16, 5.2, X, H + 0.06, -4.43, GRAPH);
    /* charpente de bois, tubes au plafond, fils, tuyau */
    for (const z of [-5.6, -2.6, 0.4]) { K.box(2 * X, 0.2, 0.1, 0, H + 0.02, z, WOOD); if (K.L >= 2) { for (const s of [-1, 1]) K.box(4.4, 0.12, 0.08, s * 2.9, H + 0.62, z, WOOD, 0, 0, -s * 0.24); K.box(0.12, 1.1, 0.08, 0, H + 0.55, z, WOOD); } }
    K.tube([[-6.1, 3.2, -6.9], [0, 3.25, -6.9], [6.1, 3.2, -6.9]], 0.03, [0.72, 0.42, 0.24]); K.tube([[5.6, 3.2, -6.9], [5.62, 0.1, -6.9]], 0.03, [0.72, 0.42, 0.24], 3); K.rbox(0.34, 0.5, 0.12, 0.015, -5.6, 1.9, -6.94, [0.7, 0.7, 0.66]); K.tube([[-5.6, 2.15, -6.94], [-5.6, 3.9, -6.94]], 0.012, BLACK, 2);
    /* une vieille fenêtre, haute, avec le jour derrière */
    E.box(1.5, 0.8, 0.02, 4.55, 3.12, Z0 + 0.045, PANE); for (const u of [-0.75, -0.25, 0.25, 0.75]) K.box(0.045, 0.86, 0.05, 4.55 + u, 3.12, Z0 + 0.06, WHITE); for (const v of [-0.42, 0, 0.42]) K.box(1.56, 0.045, 0.05, 4.55, 3.12 + v, Z0 + 0.06, WHITE);
    /* l'établi : plateau épais, étau, tiroir, lampe ; le panneau d'outils au-dessus */
    K.rbox(2.6, 0.09, 0.72, 0.015, -3.9, 0.9, -6.55, PLY); for (const x of [-5.05, -2.75]) for (const z of [-6.82, -6.28]) K.box(0.09, 0.86, 0.09, x, 0.43, z, OAK); K.box(2.3, 0.04, 0.6, -3.9, 0.24, -6.55, OAK); K.box(0.7, 0.16, 0.03, -3.3, 0.76, -6.2, OAK); K.box(0.16, 0.02, 0.03, -3.3, 0.76, -6.17, STEEL);
    K.at(-4.9, 0.95, -6.35, 0); K.rbox(0.16, 0.1, 0.14, 0.015, 0, 0.05, 0, [0.12, 0.3, 0.5]); K.rbox(0.2, 0.1, 0.05, 0.01, 0, 0.14, -0.05, [0.12, 0.3, 0.5]); K.rbox(0.2, 0.1, 0.05, 0.01, 0, 0.14, 0.09, [0.12, 0.3, 0.5]); K.cyl(0.012, 0.24, 0, 0.12, 0.2, CHROME, Math.PI / 2, 0); K.cyl(0.008, 0.16, 0, 0.12, 0.3, CHROME, 0, Math.PI / 2); K.at(0, 0, 0);
    P.toolBoard(K, -3.9, 2.05, -6.95, 2.3); for (let i = 0; i < 5; i++) { K.cyl(0.045, 0.1, -3.7 + i * 0.13, 1.0, -6.72, [0.75, 0.8, 0.84]); K.cyl(0.046, 0.02, -3.7 + i * 0.13, 1.06, -6.72, [RED, YEL, STEEL, ORANGE, RED][i]); } K.tube([[-2.8, 0.95, -6.7], [-2.75, 1.4, -6.7], [-2.95, 1.62, -6.5]], 0.014, BLACK, 8); K.cyl(0.11, 0.13, -3.0, 1.56, -6.45, [0.12, 0.42, 0.32], 0.5, 0, 0.05); E.cyl(0.085, 0.012, -3.02, 1.5, -6.42, WARM, 0.5, 0);
    for (let i = 0; i < 3; i++) K.rbox(0.42, 0.26, 0.4, 0.02, -4.6 + i * 0.6, 0.39, -6.55, [RED, GRAPH, [0.1, 0.35, 0.75]][i]);
    P.chest(K, -5.55, -4.6, Math.PI / 2, RED, 1.15); if (o.own) L = P.rack(K, 'own'); else { for (const [x, n] of [[-0.55, 6], [-0.15, 5], [0.25, 6], [0.65, 4]]) for (let i = 0; i < n; i++) P.tyre(K, x, 0.075 + i * 0.145, -6.6, 0.15, 0.14, RUB, true); K.box(1.75, 0.03, 0.4, 0.05, 1.12, -6.72, PLY); for (let i = 0; i < 4; i++) K.rbox(0.3, 0.2, 0.28, 0.015, -0.6 + i * 0.42, 1.24, -6.72, [GRAPH, ORANGE, RED, [0.1, 0.5, 0.25]][i]); }
    P.compressor(K, BoxDecor.OUT.shop[0], BoxDecor.OUT.shop[2] - 0.265);
    /* l'étagère de la première coupe : vide, elle attend */
    K.box(1.3, 0.05, 0.3, 3.5, 1.55, -6.86, OAK); for (const s of [-1, 1]) K.box(0.03, 0.2, 0.22, 3.5 + s * 0.5, 1.43, -6.88, GUN); if (o.cups) for (let i = 0; i < Math.min(3, o.cups.length); i++) coupe(3.5 + [0, -0.42, 0.42][i], 1.575, -6.86, i ? 0.3 : 0.42, [GOLD, GOLD, SILV, BRON][o.cups[i]] || GOLD); cadre(2.62, 2.0, -6.95, 0.42, 0.58, body);
    /* le coin café des pilotes, contre le mur de gauche */
    K.rbox(0.56, 0.86, 0.56, 0.03, -5.75, 0.44, -1.75, WHITE); K.box(0.02, 0.3, 0.03, -5.45, 0.62, -1.55, STEEL); K.cyl(0.09, 0.2, -5.8, 0.97, -1.8, STEEL, 0, 0, 0.06); K.cyl(0.035, 0.08, -5.62, 0.91, -1.6, ORANGE); K.cyl(0.4, 0.03, -5.0, 0.68, -0.35, WHITE); K.cyl(0.03, 0.66, -5.0, 0.34, -0.35, GUN); K.cyl(0.22, 0.02, -5.0, 0.015, -0.35, GUN); K.cyl(0.036, 0.08, -4.9, 0.735, -0.25, RED); K.cyl(0.036, 0.08, -5.15, 0.735, -0.45, [0.1, 0.35, 0.75]); chaise(-5.6, 0.15, 1.7, [0.12, 0.33, 0.62]); chaise(-4.7, 0.65, 2.9, RED);
    /* le bureau du fond : une vieille table contre le mur de droite, des classeurs, un tableau de liège */
    at(5.65, 0, -4.4, -Math.PI / 2); K.rbox(1.5, 0.05, 0.72, 0.012, 0, 0.74, 0, OAK); for (const s of [-1, 1]) K.rbox(0.36, 0.7, 0.66, 0.012, s * 0.54, 0.36, 0, mul(OAK, 0.85)); K.box(1.2, 0.8, 0.03, 0, 1.6, -0.48, [0.66, 0.48, 0.3]); for (const [u, v, c] of [[-0.35, 0.15, WHITE], [0.02, 0.1, [0.95, 0.9, 0.55]], [0.35, 0.18, WHITE], [-0.2, -0.18, [0.7, 0.85, 0.95]], [0.25, -0.16, WHITE]]) K.box(0.24, 0.27, 0.006, u, 1.6 + v, -0.46, c, 0, 0, (u * 7 % 1) * 0.12); for (let i = 0; i < 5; i++) K.box(0.06, 0.28, 0.2, 0.4 + i * 0.068, 0.905, -0.2, [RED, GRAPH, [0.1, 0.35, 0.75], GRAPH, [0.1, 0.5, 0.25]][i]); zero(); portable(5.6, 0.77, -4.3, -Math.PI / 2 - 0.15); siege(4.75, -4.5, Math.PI / 2, [0.42, 0.24, 0.16]);
    casiers(X - 0.33, -2.35, -Math.PI / 2, body, BoxDecor.arr(ti.acc == null ? 0xffffff : ti.acc), -1);
    /* la grande porte, à moitié levée, et une seconde main de peinture au sol */
    P.shutter(K, 0.6, 2.6, 2.6, -X + 0.09); for (const s of [-1, 1]) K.box(0.08, 0.004, 5.6, s * 2.3, 0.013, -0.2, WHITE);
    if (o.works) chantier(-X + 0.35, -3.6, Math.PI / 2, 4.6, 3.4);
    return L;
  }

  /* ---------- les pièces des niveaux 3 à 5 : x0 est leur bord droit, elles s'étendent vers la gauche ---------- */
  function salleBureau(x0, w, ti, big, o) {          // bureau, ou bureau d'études
    const body = BoxDecor.arr(ti.body), x1 = x0 - w, cx = x0 - w / 2; piece(x0, x1, { mur: [0.8, 0.82, 0.84], bas: big ? null : mul(body, 0.75), sol: [0.2, 0.23, 0.29] });
    rampe(cx - w * 0.22, 3.3, -4.6, 1.8, 0.24); rampe(cx + w * 0.22, 3.3, -4.6, 1.8, 0.24);
    if (big) {
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = x0 - 1.7 - i * 2.5, z = -5.9 + j * 2.7; bureau(x, z, 0, 1.9, 2, WHITE); siege(x, z + 0.85, Math.PI + (i ? 0.3 : -0.2), GRAPH); }
      K.rbox(w - 1.2, 1.5, 0.05, 0.015, cx, 2.35, Z0 + 0.09, BLACK); for (let i = 0; i < 3; i++) E.box((w - 1.5) / 3 - 0.06, 1.3, 0.01, cx + (i - 1) * (w - 1.4) / 3, 2.35, Z0 + 0.12, SCR); for (let j = 0; j < 3; j++) for (let i = 0; i < 30; i++) E.box(0.13, 0.014, 0.01, cx - (w - 1.8) / 2 + i * (w - 1.8) / 29, 2.7 - j * 0.35 + Math.sin(i * (0.5 + j * 0.2)) * 0.09, Z0 + 0.128, [YEL, [0.3, 0.85, 0.55], [1, 0.4, 0.45]][j]);
      plante(x1 + 0.55, -6.3, 1.3);
    } else {
      bureau(x0 - 1.7, -5.7, 0.0, 1.9, 2); siege(x0 - 1.7, -4.75, Math.PI - 0.3); K.rbox(0.95, 1.9, 0.42, 0.015, x1 + 0.72, 0.95, -6.72, GRAPH); for (let j = 0; j < 4; j++) { K.box(0.88, 0.4, 0.02, x1 + 0.72, 0.28 + j * 0.45, -6.5, [0.2, 0.23, 0.28]); K.box(0.2, 0.02, 0.02, x1 + 0.72, 0.4 + j * 0.45, -6.48, STEEL); }
      if (o.cups) o.cups.slice(0, 4).forEach((m, i) => coupe(x1 + 0.42 + i * 0.22, 1.9, -6.7 + (i % 2) * 0.1, i ? 0.32 : 0.44, [GOLD, GOLD, SILV, BRON][m] || GOLD));
      /* tableau blanc : le plan de la saison ; table de réunion */
      K.rbox(1.9, 1.05, 0.04, 0.012, cx - 0.35, 2.05, Z0 + 0.09, STEEL); K.box(1.82, 0.97, 0.01, cx - 0.35, 2.05, Z0 + 0.115, WHITE); for (let i = 0; i < 8; i++) K.box(0.17, 0.15, 0.008, cx - 1.05 + (i % 4) * 0.46, 2.25 - Math.floor(i / 4) * 0.36, Z0 + 0.124, [RED, [0.95, 0.85, 0.3], [0.3, 0.6, 0.9], [0.4, 0.75, 0.45]][(i * 3) % 4]);
      K.rbox(2.1, 0.05, 1.05, 0.015, cx - 0.2, 0.73, -2.5, OAK); for (const s of [-1, 1]) K.rbox(0.1, 0.7, 0.7, 0.02, cx - 0.2 + s * 0.75, 0.36, -2.5, GUN); for (const [a, z, r] of [[-0.6, -3.35, 0], [0.6, -3.35, 0.1], [-0.55, -1.6, Math.PI], [0.6, -1.65, Math.PI - 0.2]]) siege(cx - 0.2 + a, z, r, mul(body, 0.8)); K.box(0.6, 0.006, 0.42, cx, 0.76, -2.5, WHITE, 0, 0.1); K.cyl(0.036, 0.09, cx - 0.7, 0.8, -2.35, RED); plante(x0 - 0.38, -6.45, 1.2); lustre(cx - 0.2, 2.3, -2.5, 0.24, body);
    }
  }
  function sallePieces(x0, w, ti) {          // tout ce qu'il faut pour deux voitures, rangé
    const body = BoxDecor.arr(ti.body), x1 = x0 - w; piece(x0, x1, { mur: [0.66, 0.68, 0.7], bas: GRAPH, sol: [0.34, 0.35, 0.37] }); rampe(x0 - w / 2, 3.3, -4.4, 3.0, 0.2);
    for (let i = 0; i < 3; i++) P.shelf(K, x0 - 1.05 - i * 1.65, -6.65, 0, 1.55); P.shelf(K, x1 + 0.45, -4.4, Math.PI / 2, 1.7);
    /* roues au mur, capots suspendus, un moteur prêt, un comptoir */
    for (let i = 0; i < 4; i++) P.tyre(K, x0 - 0.45, 0.35 + (i % 2) * 0.72, -5.4 + Math.floor(i / 2) * 0.8, 0.32, 0.26, RUB, false, Math.PI / 2); K.at(0, 0, 0); P.engine(K, x0 - w / 2 + 0.3, -3.3, 0.5);
    K.rbox(2.4, 0.06, 0.7, 0.015, x0 - w / 2, 1.0, -1.35, OAK); K.rbox(2.3, 0.96, 0.6, 0.02, x0 - w / 2, 0.49, -1.35, mul(body, 0.75)); for (let i = 0; i < 4; i++) K.rbox(0.26, 0.16, 0.2, 0.012, x0 - w / 2 - 0.8 + i * 0.4, 1.11, -1.4, [CARD, RED, CARD, [0.1, 0.35, 0.75]][i]); K.rbox(0.24, 0.3, 0.02, 0.01, x0 - w / 2 + 0.9, 1.18, -1.4, BLACK, -0.3); E.box(0.21, 0.26, 0.004, x0 - w / 2 + 0.9, 1.184, -1.388, SCR, -0.3);
    for (let i = 0; i < 2; i++) { K.rbox(1.3, 0.04, 0.9, 0.02, x1 + 1.5, 2.75 - i * 0.28, -5.5, i ? BoxDecor.arr(ti.acc == null ? 0xffffff : ti.acc) : body, 0.05); for (const s of [-1, 1]) K.cyl(0.008, 1.0, x1 + 1.5 + s * 0.55, 3.2, -5.5, STEEL); } K.box(1.4, 0.05, 0.05, x1 + 1.5, 3.65, -5.5, GUN); casiers(x1 + 0.4, -1.4, Math.PI / 2, body, BoxDecor.arr(ti.acc == null ? 0xffffff : ti.acc));
  }
  /* le camion à tes couleurs, dehors, le flanc vers la caméra, l'avant à gauche */
  function camion(x0, w, ti, o) {
    const body = BoxDecor.arr(ti.body), acc = BoxDecor.arr(ti.acc == null ? 0xffffff : ti.acc), cx = x0 - w / 2, dk = [0.05, 0.06, 0.08]; K.box(w + 14, 0.02, 14, cx - 7, 0.0, -1.0, ASPH); K.box(w + 14, 0.02, 7, cx - 7, 0.001, -11.4, GRASS);
    at(cx - 0.3, 0, -4.3, 0.05); K.rbox(8.4, 2.85, 2.45, 0.05, 1.7, 2.2, 0, body); K.box(8.3, 0.34, 2.47, 1.7, 1.15, 0, acc); K.box(8.3, 0.06, 2.48, 1.7, 1.4, 0, WHITE); K.box(8.2, 0.24, 1.2, 1.5, 0.66, 0, GUN); for (let i = 0; i < 9; i++) K.box(0.014, 2.6, 0.01, -2.1 + i * 0.95, 2.25, 1.232, mul(body, 0.7));
    /* cabine avancée */
    { const s = new THREE.Shape(); s.moveTo(-2.65, 0.55); s.lineTo(-4.55, 0.55); s.quadraticCurveTo(-4.72, 0.56, -4.72, 0.8); s.lineTo(-4.7, 1.75); s.lineTo(-4.42, 3.0); s.quadraticCurveTo(-4.36, 3.2, -4.1, 3.22); s.lineTo(-2.65, 3.3); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 2.3, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelOffset: -0.06, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -1.15); K.put(g, 0, 0, 0, body); }
    K.box(1.12, 0.03, 2.05, -4.575, 2.4, 0, dk, 0, 0, 1.352); { const s = new THREE.Shape(); s.moveTo(-4.45, 1.85); s.lineTo(-4.22, 2.88); s.lineTo(-3.35, 2.88); s.lineTo(-3.35, 1.85); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }); g.translate(0, 0, 1.2); K.put(g, 0, 0, 0, dk); } K.box(0.014, 2.2, 0.01, -3.25, 1.75, 1.208, dk); K.box(0.2, 0.04, 0.03, -3.5, 1.62, 1.215, BLACK); K.rbox(0.12, 0.6, 0.3, 0.04, -4.55, 2.35, 1.42, BLACK); K.rbox(0.2, 0.4, 2.36, 0.05, -4.76, 0.72, 0, BLACK); for (const e of [-1, 1]) K.rbox(0.08, 0.24, 0.42, 0.03, -4.76, 1.05, e * 0.85, [0.9, 0.95, 1]); K.box(0.02, 0.5, 1.2, -4.735, 1.35, 0, BLACK); for (let i = 0; i < 6; i++) K.box(0.03, 0.02, 1.1, -4.745, 1.15 + i * 0.08, 0, STEEL);
    K.rbox(1.0, 0.45, 0.5, 0.06, -1.6, 0.62, 0.9, STEEL); for (const wx of [-3.75, 3.6, 4.75]) for (const e of [-1, 1]) P.tyre(K, wx, 0.5, e * 1.05, 0.5, 0.34, RUB, false, e < 0 ? Math.PI : 0); K.box(0.04, 0.3, 0.16, 5.92, 0.9, 1.05, [1, 0.15, 0.15]);
    /* hayon ouvert : la rampe, la lumière de la caisse */
    K.box(2.4, 0.06, 2.2, 7.0, 0.42, 0, STEEL, 0, 0, -0.33); E.box(0.05, 2.3, 2.1, 5.93, 2.2, 0, [0.62, 0.55, 0.42]); for (let i = 0; i < 3; i++) K.box(0.06, 2.3, 0.06, 5.96, 2.2, -0.7 + i * 0.7, GUN); zero();
    for (const x of [cx + w / 2 - 1.2, cx - 6.2]) { K.cyl(0.07, 5.4, x, 2.7, -7.9, GRAPH, 0, 0, 0.05); K.rbox(0.8, 0.12, 0.3, 0.03, x, 5.4, -7.6, GRAPH); E.box(0.7, 0.02, 0.24, x, 5.33, -7.6, LAMP); } cone(cx + 4.8, -0.9); cone(cx + 6.4, -1.2); if (o.works) return;
  }
  function soufflerie(x0, w, ti) {          // la veine : un cône, une grande hélice, le tapis, la maquette (extras) et ses filets de fumée
    const x1 = x0 - w, cx = x0 - w / 2, z = -4.35, wh = [0.8, 0.83, 0.87]; piece(x0, x1, { mur: [0.24, 0.29, 0.36], sol: [0.3, 0.32, 0.35], h: 4.2 });
    /* le collecteur (à droite), l'hélice (à gauche) */
    const ring = (x, r, t, c) => { const g = new THREE.TorusGeometry(r, t, 12, 40); g.rotateY(Math.PI / 2); K.put(g, x, 1.95, z, c); }, cone1 = (xa, ra, xb, rb, c, inv) => { const g = new THREE.CylinderGeometry(rb, ra, Math.abs(xb - xa), 36, 1, true); g.rotateZ(Math.PI / 2 * (xb < xa ? 1 : -1)); if (inv) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count * 3; i++) N.array[i] *= 1; } K.put(g, (xa + xb) / 2, 1.95, z, c); };
    cone1(x1 + 0.35, 1.85, x1 + 1.7, 1.5, wh); cone1(x1 + 0.35, 1.82, x1 + 1.7, 1.47, mul(wh, 0.6), true); ring(x1 + 1.7, 1.5, 0.07, STEEL); ring(x1 + 0.35, 1.85, 0.09, GRAPH); K.ball(0.3, x1 + 1.0, 1.95, z, GRAPH);
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9, g = new THREE.BoxGeometry(0.05, 1.2, 0.34); g.rotateY(0.6); g.translate(0, 0.82, 0); g.rotateX(a); K.put(g, x1 + 1.0, 1.95, z, [0.16, 0.18, 0.22]); } for (const s of [-1, 1]) for (const X of [x1 + 0.6, x1 + 1.5]) K.box(0.12, 0.6, 0.12, X, 0.3, z + s * 0.9, GRAPH);
    cone1(x0 - 1.6, 1.35, x0 - 0.3, 1.8, wh); cone1(x0 - 1.6, 1.32, x0 - 0.3, 1.77, mul(wh, 0.6), true); ring(x0 - 1.6, 1.35, 0.07, STEEL); if (K.L >= 2) for (let i = -4; i <= 4; i++) { const h = Math.sqrt(1.7 * 1.7 - (i * 0.36) ** 2) * 2; K.box(0.03, h, 0.03, x0 - 0.4, 1.95, z + i * 0.36, STEEL); K.box(0.03, 0.03, h, x0 - 0.4, 1.95 + i * 0.36, z, STEEL); }
    /* le tapis roulant et son bâti */
    K.rbox(w - 3.7, 0.5, 2.3, 0.03, cx, 0.27, z, GRAPH); K.box(w - 3.9, 0.015, 1.7, cx, 0.53, z, BLACK); for (const s of [-1, 1]) { K.cyl(0.06, 1.7, cx + s * (w - 3.9) / 2, 0.47, z, STEEL, Math.PI / 2, 0); K.box(w - 3.7, 0.04, 0.05, cx, 0.54, z + s * 0.95, YEL); }
    /* les filets de fumée, qui passent au-dessus de la maquette */
    for (let j = 0; j < 6; j++) { const zz = z - 0.5 + j * 0.2, k = 1 - Math.abs(j - 2.5) / 5; E.tube([[x0 - 1.9, 1.05, zz], [cx + 1.5, 1.08, zz], [cx + 0.5, 1.2 + 0.32 * k, zz], [cx - 0.5, 1.22 + 0.3 * k, zz], [cx - 1.5, 1.1 + 0.05 * j, zz + 0.05], [x1 + 1.9, 1.35 + 0.06 * j, zz + (j - 2.5) * 0.06]], 0.009, [0.62, 0.74, 0.86], 40); }
    K.at(0, 0, 0); E.at(0, 0, 0); rampe(cx, 3.95, z, w - 3.6, 0.2, COLD); for (const s of [-1, 1]) E.box(w - 3.7, 0.03, 0.03, cx, 0.5, z + s * 1.17, [0.2, 0.6, 1]);
    /* le pupitre, devant */
    bureau(cx + 1.2, -1.3, Math.PI, 2.0, 3, GRAPH); siege(cx + 1.2, -0.45, Math.PI, GRAPH);
  }
  function simulateur(x0, w, ti) {          // l'écran courbe, le châssis sur ses vérins
    const body = BoxDecor.arr(ti.body), x1 = x0 - w, cx = x0 - w / 2; piece(x0, x1, { mur: [0.13, 0.15, 0.2], sol: [0.12, 0.13, 0.16], h: 3.7 });
    { const g = new THREE.CylinderGeometry(2.15, 2.15, 2.2, 28, 1, true, Math.PI - 1.15, 2.3); K.put(g, cx, 1.55, -4.0, BLACK); }          // le dos de l'écran ; l'image est posée par extras
    K.rbox(1.5, 0.12, 2.3, 0.03, cx, 0.62, -3.6, GRAPH); K.rbox(1.9, 0.1, 2.0, 0.03, cx, 0.08, -3.6, GUN); for (const a of [-1, 1]) for (const b of [-1, 1]) { K.tube([[cx + a * 0.8, 0.12, -3.6 + b * 0.8], [cx + a * 0.55, 0.58, -3.6 + b * 0.55]], 0.05, STEEL, 2); K.tube([[cx + a * 0.8, 0.12, -3.6 + b * 0.8], [cx + a * 0.68, 0.35, -3.6 + b * 0.68]], 0.075, YEL, 2); }
    /* baquet, volant, pédalier, arceau */
    K.rbox(0.5, 0.14, 0.62, 0.05, cx, 0.82, -3.25, BLACK); K.rbox(0.52, 0.82, 0.14, 0.05, cx, 1.18, -2.92, BLACK, 0.18); for (const s of [-1, 1]) { K.rbox(0.08, 0.24, 0.55, 0.03, cx + s * 0.27, 0.92, -3.25, body); K.rbox(0.07, 0.4, 0.2, 0.03, cx + s * 0.27, 1.25, -2.95, body); K.tube([[cx + s * 0.6, 0.68, -4.4], [cx + s * 0.55, 1.0, -4.0], [cx + s * 0.42, 1.12, -3.75]], 0.03, body, 8); } { const g = new THREE.TorusGeometry(0.16, 0.02, 10, 26); g.rotateX(-0.35); K.put(g, cx, 1.2, -3.72, BLACK); } K.rbox(0.18, 0.12, 0.05, 0.015, cx, 1.2, -3.74, GRAPH, -0.35); E.box(0.12, 0.06, 0.005, cx, 1.205, -3.71, [0.2, 0.9, 0.6], -0.35); K.cyl(0.04, 0.4, cx, 1.12, -3.95, GUN, 1.2, 0); for (const s of [-0.12, 0, 0.12]) K.rbox(0.07, 0.14, 0.02, 0.008, cx + s, 0.82, -4.35, STEEL, -0.5);
    casiers(x1 + 0.4, -1.9, Math.PI / 2, body, BoxDecor.arr(ti.acc == null ? 0xffffff : ti.acc));
    /* la régie */
    bureau(x0 - 1.0, -0.9, Math.PI + 0.3, 1.5, 2, GRAPH); siege(x0 - 0.85, -0.05, Math.PI + 0.3, body); for (const X of [x1 + 0.25, x0 - 0.25]) E.box(0.04, 2.6, 0.04, X, 1.7, Z0 + 0.12, [0.2, 0.6, 1]); E.box(w - 0.6, 0.04, 0.04, cx, 3.4, Z0 + 0.12, [0.2, 0.6, 1]);
  }
  const socle = (x, z, lx, lz, c) => { K.rbox(lx, 0.16, lz, 0.03, x, 0.09, z, [0.86, 0.87, 0.89]); K.box(lx + 0.02, 0.03, lz + 0.02, x, 0.03, z, c); E.box(lx + 0.06, 0.012, lz + 0.06, x, 0.02, z, [0.5, 0.62, 0.8]); };
  function vitrine(x0, w, ti, o, musee) {          // tes voitures sur leurs socles ; au musée, les coupes au mur
    const body = BoxDecor.arr(ti.body), x1 = x0 - w, cx = x0 - w / 2, n = 3, st = w / n; piece(x0, x1, { mur: musee ? [0.17, 0.19, 0.25] : [0.85, 0.86, 0.88], sol: musee ? [0.24, 0.2, 0.16] : [0.5, 0.52, 0.55], h: 4.2 });
    for (let i = 0; i < n; i++) { const x = x0 - (i + 0.5) * st; socle(x, -3.7, st - 0.7, 5.4, body); rampe(x, 3.95, -3.7, 0.24, 3.4); K.box(0.7, 0.42, 0.03, x + st / 2 - 0.6, 0.95, -0.75, GRAPH, -0.5); K.cyl(0.02, 0.9, x + st / 2 - 0.6, 0.45, -0.8, STEEL); }
    if (musee) for (let i = 0; i < n; i++) { const x = x0 - (i + 0.5) * st; for (const y of [1.95, 2.75]) { K.box(st - 1.1, 0.04, 0.32, x, y, Z0 + 0.2, OAK); E.box(st - 1.2, 0.012, 0.03, x, y - 0.03, Z0 + 0.34, WARM); } }
    if (musee && o.cups) o.cups.slice(0, 24).forEach((m, i) => { const c = Math.floor(i / 8), k = i % 8; coupe(x0 - (c + 0.5) * st + (k % 4 - 1.5) * (st - 1.5) / 3.4, k < 4 ? 1.97 : 2.77, Z0 + 0.2, 0.52 - (k % 3) * 0.06, [GOLD, GOLD, SILV, BRON][m] || GOLD); });
    if (!musee && o.cups) { K.box(4.2, 0.05, 0.34, cx, 1.72, Z0 + 0.22, OAK); E.box(4.0, 0.012, 0.03, cx, 1.68, Z0 + 0.38, WARM); o.cups.slice(0, 9).forEach((m, i) => coupe(cx - 1.8 + i * 0.45, 1.745, Z0 + 0.22, 0.52 - (i % 3) * 0.06, [GOLD, GOLD, SILV, BRON][m] || GOLD)); }
    if (!musee) { for (let i = 0; i < 4; i++) cadre(x0 - 1.1 - i * (w - 2.2) / 3, 3.05, Z0 + 0.07, 1.1, 0.8, i % 2 ? body : GRAPH); K.box(w, 0.1, 0.08, cx, 0.05, 1.1, GRAPH); K.box(w, 0.1, 0.08, cx, 3.2, 1.1, GRAPH); for (const X of [x0, x1]) K.box(0.08, 3.2, 0.08, X, 1.6, 1.1, GRAPH); }
  }
  function hall(x0, w, ti) {          // le comptoir, l'emblème, les visiteurs
    const body = BoxDecor.arr(ti.body), x1 = x0 - w, cx = x0 - w / 2; piece(x0, x1, { mur: [0.88, 0.89, 0.9], sol: [0.62, 0.62, 0.63], h: 4.8, cloison: false }); K.box(0.1, 4.8, 1.6, x1, 2.4, Z0 + 0.8, [0.88, 0.89, 0.9]); K.box(4.2, 2.4, 0.08, cx + 0.8, 2.75, Z0 + 0.1, mul(body, 0.9)); E.box(4.3, 0.04, 0.03, cx + 0.8, 1.52, Z0 + 0.14, LAMP); E.box(4.3, 0.04, 0.03, cx + 0.8, 3.98, Z0 + 0.14, LAMP);
    K.rbox(3.2, 1.05, 0.75, 0.05, cx + 0.8, 0.54, -4.7, WHITE); K.rbox(3.3, 0.06, 0.9, 0.02, cx + 0.8, 1.09, -4.7, OAK); K.box(3.0, 0.3, 0.02, cx + 0.8, 0.62, -4.315, body); E.box(3.0, 0.02, 0.02, cx + 0.8, 0.1, -4.31, WARM); portable(cx + 1.5, 1.12, -4.75, Math.PI); plante(cx - 1.4, -5.9, 1.9); plante(x0 - 0.6, -6.2, 1.6);
    /* le salon des visiteurs, sous une mezzanine vitrée */
    canape(x1 + 1.7, -3.1, 0.6, 2.1, [0.32, 0.34, 0.4]); canape(x1 + 1.5, 0.1, 2.3, 1.7, [0.32, 0.34, 0.4]); K.rbox(1.1, 0.05, 0.65, 0.02, x1 + 2.6, 0.38, -1.4, OAK, 0, 0.5); K.box(0.5, 0.34, 0.3, x1 + 2.6, 0.18, -1.4, GUN, 0, 0.5); K.box(0.26, 0.012, 0.34, x1 + 2.5, 0.41, -1.4, body, 0, 0.8); K.box(0.26, 0.012, 0.34, x1 + 2.8, 0.41, -1.45, WHITE, 0, 0.2); K.put(new THREE.CylinderGeometry(2.0, 2.0, 0.014, 40), x1 + 2.3, 0.016, -1.4, [0.26, 0.28, 0.33]);
    for (const [a, z, y] of [[-1.4, -2.2, 3.0], [-0.7, -1.5, 3.35], [0.1, -2.4, 2.8]]) { K.cyl(0.008, 2.2, cx + a, y + 1.2, z, BLACK, 0, 0, 0.008, 6); E.ball(0.17, cx + a, y, z, WARM); }
    for (const X of [x0 - 1.3, cx - 2.4]) rampe(X, 4.6, -3.4, 0.2, 4.2);
  }
  function terrasse(x0, w, ti) {          // la rambarde, les transats, et la piste d'essai en contrebas
    const body = BoxDecor.arr(ti.body), x1 = x0 - w, cx = x0 - w / 2; K.box(w, 0.06, 8.6, cx, 0.0, -1.2, [0.42, 0.32, 0.22]); if (K.L >= 2) for (let i = 1; i < 30; i++) K.box(w, 0.004, 0.012, cx, 0.032, -5.4 + i * 0.28, [0.2, 0.15, 0.1]);
    K.box(90, 0.02, 40, cx - 24, -0.02, -14, GRASS);
    /* la piste : une ligne droite et un virage, vibreurs, une tour, des mâts */
    K.box(66, 0.02, 7.5, cx - 12, 0.0, -13.5, ASPH); for (const s of [-1, 1]) K.box(66, 0.022, 0.16, cx - 12, 0.002, -13.5 + s * 3.45, WHITE); { const g = new THREE.RingGeometry(9, 16.5, 48, 1, Math.PI * 0.5, Math.PI); g.rotateX(-Math.PI / 2); K.put(g, cx - 45, 0.012, -26.25, ASPH); } K.box(66, 0.02, 7.5, cx - 12, 0.0, -39, ASPH); for (let i = 0; i < 26; i++) K.box(0.9, 0.05, 0.6, cx - 24 + i * 0.95, 0.03, -9.45, i % 2 ? RED : WHITE); for (let i = 0; i < 7; i++) cone(cx - 8 + i * 2.4, -12.6 + (i % 2) * 1.8);
    for (let i = 0; i < 5; i++) { const x = cx - 26 + i * 13; K.cyl(0.12, 9, x, 4.5, -19.5, GRAPH, 0, 0, 0.07); K.box(1.7, 0.6, 0.18, x, 9, -19.4, GRAPH, 0.35); E.box(1.55, 0.5, 0.04, x, 8.98, -19.28, LAMP, 0.35); }
    K.box(2.6, 4.6, 2.6, cx - 7, 2.3, -21.5, [0.75, 0.77, 0.8]); K.box(3.1, 1.3, 3.1, cx - 7, 5.2, -21.5, GRAPH); E.box(2.9, 0.8, 0.05, cx - 7, 5.25, -19.93, PANE); K.box(3.4, 0.14, 3.4, cx - 7, 5.95, -21.5, body);
    /* rambarde de verre, tables hautes, transats, parasol */
    for (let i = 0; i <= 8; i++) K.box(0.05, 1.05, 0.05, x1 + i * w / 8, 0.55, -5.4, STEEL); K.rbox(w, 0.05, 0.09, 0.015, cx, 1.08, -5.4, OAK); K.box(w, 0.03, 0.03, cx, 0.18, -5.4, STEEL); K.box(0.09, 0.05, 8.2, x1, 1.08, -1.3, OAK); for (let i = 0; i < 8; i++) K.box(0.05, 1.05, 0.05, x1, 0.55, -5.2 + i * 1.12, STEEL);
    for (const [x, z] of [[cx + 1.6, -3.7], [cx - 1.8, -3.9]]) { K.cyl(0.36, 0.035, x, 1.08, z, WHITE); K.cyl(0.03, 1.06, x, 0.54, z, STEEL); K.cyl(0.24, 0.02, x, 0.04, z, GUN); K.cyl(0.03, 0.14, x + 0.1, 1.17, z, ORANGE, 0, 0, 0.036); K.cyl(0.03, 0.14, x - 0.12, 1.17, z + 0.1, [0.9, 0.85, 0.5], 0, 0, 0.036); }
    for (const [x, r] of [[cx - 2.2, 0.3], [cx - 0.7, 0.15]]) { at(x, 0, -0.6, Math.PI + r); K.rbox(0.62, 0.05, 1.1, 0.02, 0, 0.34, 0.3, body); K.rbox(0.62, 0.05, 0.8, 0.02, 0, 0.55, -0.55, body, 0.7); for (const s of [-1, 1]) { K.box(0.04, 0.05, 1.9, s * 0.33, 0.3, 0, OAK); for (const e of [-0.6, 0.7]) K.box(0.04, 0.3, 0.04, s * 0.33, 0.15, e, OAK); } zero(); }
    K.cyl(0.03, 2.5, cx + 2.4, 1.25, -1.2, OAK); K.cyl(1.35, 0.42, cx + 2.4, 2.5, -1.2, body, 0, 0, 0.04, 12); K.cyl(0.3, 0.08, cx + 2.4, 0.06, -1.2, GUN); for (let i = 0; i < 12; i++) E.ball(0.035, x1 + 0.3 + i * (w - 0.6) / 11, 2.5 - 0.22 * Math.sin((i / 11) * Math.PI * 3) ** 2, -5.4, WARM); for (const X of [x1 + 0.05, x0 - 0.05, cx]) K.cyl(0.025, 2.6, X, 1.3, -5.42, GUN);
  }
  /* largeurs des pièces, de droite à gauche, à partir du mur de gauche de la grande salle (x = −9,1) */
  const SUITE = { 3: [['bureau', 5.4], ['pieces', 5.4], ['camion', 13]], 4: [['etudes', 6], ['soufflerie', 8.4], ['simulateur', 5.4], ['vitrine', 13.5]], 5: [['hall', 9], ['musee', 13.5], ['etudes', 6], ['soufflerie', 8.4], ['simulateur', 5.4], ['terrasse', 11]] };
  /* bord droit et milieu de chaque pièce d'un niveau : { bureau : { x0, cx, w }, … } */
  function plan(lv) { const o = {}; let x = -9.1; for (const [k, w] of SUITE[lv] || []) { o[k] = { x0: x, w, cx: x - w / 2 }; x -= w; } o.end = x; return o; }
  function suite(lv, ti, o) {
    const Q = plan(lv); dehors(Q.end, 11); parvis(Q.end, 11.1);
    for (const [k, w] of SUITE[lv]) { const x = Q[k].x0; if (k === 'bureau') salleBureau(x, w, ti, false, o); else if (k === 'etudes') salleBureau(x, w, ti, true, o); else if (k === 'pieces') sallePieces(x, w, ti); else if (k === 'camion') camion(x, w, ti, o); else if (k === 'soufflerie') soufflerie(x, w, ti); else if (k === 'simulateur') simulateur(x, w, ti); else if (k === 'vitrine') vitrine(x, w, ti, o); else if (k === 'musee') vitrine(x, w, ti, o, true); else if (k === 'hall') hall(x, w, ti); else if (k === 'terrasse') terrasse(x, w, ti); }
  }
  /* appelé par BoxDecor.build : remplit K (décor) et E (ce qui éclaire) ; rend les places du râtelier. o.works : un chantier est en cours */
  function fill(k, e, ti, o) {
    K = k; E = e; const lv = o.lv; let L = []; if (lv === 1) L = paddock(ti, o); else if (lv === 2) L = loue(ti, o); else { L = BoxDecor.fill(K, lv === 3 ? 'shop' : 'factory', ti, o); suite(lv, ti, o); if (o.works) chantier(-8.55, -2.9, Math.PI / 2, 6.6, 3.6); } zero();
    if (lv <= 2 && o.off) for (const x of [-1, 1]) for (const z of [-0.95, 1.0]) { const S = 0.33; K.box(0.16, S, 0.16, x * 0.5, S / 2, z, RED); }
    K = E = null; return L;
  }
  /* quelques meubles pour un autre décor (06m-paddock.js) */
  const meubles = (k, e) => { K = k; E = e; return { coupe, plante, canape }; };
  return { fill, plan, van, meubles, SUITE, NOMS: { bureau: 'Bureau', etudes: 'Bureau d\'études', pieces: 'Salle de pièces', camion: 'Camion', soufflerie: 'Soufflerie', simulateur: 'Simulateur', vitrine: 'Vitrine', hall: 'Hall', musee: 'Musée', terrasse: 'Terrasse' } };
})();

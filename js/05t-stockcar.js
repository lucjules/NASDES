'use strict';
/* =====================================================================
   5t. LA STOCK-CAR (docs/VOITURES.md) : une vraie carrosserie creuse, commune aux trois modèles de la catégorie
   Avant : un bloc plein, des vitres peintes dessus, des roues posées sur les flancs, qui dépassaient de la caisse de 5 cm.
   - La tôle est une surface dessinée section par section (flanc, épaule, dessus) : passages de roues découpés et garnis à
     l'intérieur, capot, malle, seuil, portières et capot marqués par leurs joints. Les roues tiennent dans la caisse.
   - La cabine est ouverte : montants, pavillon, pare-brise, lunette et custodes ; dès « Très haut » les vitres deviennent
     transparentes (15l-ambiance.js) et l'habitacle se voit : arceau, baquet, harnais, planche de bord, volant, pilote.
     Pas de vitre aux portières, un filet côté pilote, comme sur les vraies.
   - Essuie-glaces, attaches de capot, poignées, phares et feux dans leur logement, lame avant sur ses tirants.
   - Tout reste dans la seule géométrie de la voiture (GeoBuilder) : aucun appel de dessin en plus, dégâts et livrées inchangés.
   CarLOD.park : voiture au garage, sans pilote ; CarLOD.park.off : numéro de la roue démontée (0 : avant gauche, 1 : avant droite…).
   ===================================================================== */
const StockCar = (() => {
  const DARK = [0.07, 0.08, 0.1], GLASS = [0.13, 0.19, 0.27], TIRE = [0.05, 0.05, 0.06], FLANK = [0.1, 0.1, 0.12], CHROME = [0.82, 0.84, 0.88], STEEL = [0.72, 0.74, 0.78], GUN = [0.34, 0.34, 0.36];
  const LITE = [0.9, 0.95, 1], TAIL = [1, 0.15, 0.15];
  const BLACK = [0.03, 0.033, 0.04], INNER = [0.16, 0.17, 0.19], SEAT = [0.085, 0.09, 0.105], CAGE = [0.78, 0.8, 0.82], BELT = [0.72, 0.09, 0.12], SCREEN = [0.1, 0.32, 0.6], YEL = [0.86, 0.66, 0.1], SKIN = [0.8, 0.62, 0.48];
  const ZF = 1.5, ZR = -1.5, WX = 0.79, WR = 0.33, WW = 0.33, RA = 0.405;          // roues (mêmes essieux que les autres modèles), rayon du passage de roue

  /* ---------- les trois modèles : courbes de l'arrière vers l'avant, [z, valeur] ----------
     top, low : dessus et bas de caisse ; wid : demi-largeur ; cab : pied de lunette, haut de lunette, haut et pied de pare-brise ;
     yr : pavillon ; xr, xb : demi-largeur du pavillon et de la ceinture de vitres ; nose, tail : face avant et arrière */
  const SPEC = [
    { z: [-2.42, 2.42], top: [[-2.42, 0.93], [-1.3, 0.95], [0.9, 0.94], [1.8, 0.86], [2.25, 0.77], [2.42, 0.66]], wid: [[-2.42, 0.93], [-1.9, 0.965], [-1.0, 0.975], [1.0, 0.975], [1.8, 0.965], [2.42, 0.86]],
      cab: [-1.42, -0.92, 0.2, 0.86], yr: 1.36, xr: 0.66, xb: 0.83, q: 0.5, lamp: [0.5, 0.58, 0.15, 0.4], grille: [1.02, 0.15, 0.36], mid: 0.6, tail: 'wide' },
    { z: [-2.42, 2.42], top: [[-2.42, 0.89], [-1.3, 0.93], [0.8, 0.9], [1.5, 0.82], [2.1, 0.7], [2.42, 0.54]], wid: [[-2.42, 0.9], [-1.8, 0.965], [-0.8, 0.97], [1.0, 0.97], [1.8, 0.955], [2.42, 0.8]],
      cab: [-1.86, -0.82, 0.12, 0.92], yr: 1.33, xr: 0.64, xb: 0.82, q: 0.8, lamp: [0.49, 0.52, 0.11, 0.38], grille: [0.92, 0.11, 0.31], mid: 0.56, tail: 'line' },
    { z: [-2.42, 2.4], top: [[-2.42, 0.93], [-1.2, 0.94], [1.0, 0.94], [2.2, 0.88], [2.4, 0.83]], wid: [[-2.42, 0.94], [-1.0, 0.975], [1.0, 0.975], [2.0, 0.965], [2.4, 0.92]],
      cab: [-1.5, -1.12, 0.16, 0.78], yr: 1.38, xr: 0.69, xb: 0.84, q: 0.42, lamp: [0.6, 0.64, 0.2, 0.29], grille: [0.86, 0.24, 0.6], mid: 0.6, tail: 'square' }
  ];
  const sp = (a, b, t) => a + (b - a) * t;

  function build(bodyHex, accentHex, lv) {
    lv = lv || {};
    const S = SPEC[clamp(lv.mdl | 0, 0, SPEC.length - 1)], L = CarLOD.lv, B = new GeoBuilder(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), body = rgb(bodyHex), acc = rgb(accentHex);
    const hub = hubCol(lv, acc), paint = bodyColorFn(lv.pat || 'stripe', body, acc, DARK, 0.27, S.mid);
    const top0 = Modeles.curve(S.top), wid = Modeles.curve(S.wid), z0 = S.z[0], z1 = S.z[1], [cb, rb, rf, cf] = S.cab, open = L >= 3;
    /* coins arrondis : rond(z) va de 0 à 1 sur les derniers centimètres du nez et de la poupe */
    const RC = 0.13, rond = (z) => { const t = clamp(Math.max(z - (z1 - RC), z0 + RC - z) / RC, 0, 1); return 1 - Math.sqrt(1 - t * t); }, top = (z) => top0(z) - (z > 0 ? 0.05 : 0.02) * rond(z);
    const box = (w, h, l, x, y, z, col, part, rx, ry) => { const g = new THREE.BoxGeometry(w, h, l); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); B.addGeo(g, M.makeTranslation(x, y, z), () => col, 0, part || 0); };
    const pair = (w, h, l, x, y, z, col, part, rx) => { for (const s of [1, -1]) box(w, h, l, s * x, y, z, col, part, rx); };
    const tube = (pts, r, col, n, seg, mask) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.2); B.addGeo(new THREE.TubeGeometry(c, seg || (pts.length - 1) * (L >= 4 ? 6 : 3), r, n || (L >= 4 ? 8 : 6), false), I, () => col, mask ? 1 : 0); };
    /* nappe de points P[i][j] ; out : direction vers l'extérieur. La couleur se choisit par carreau, pour des bandes aux bords nets */
    const grid = (P, colF, out, mask) => {
      for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[i].length; j++) {
        const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1];
        const cx = (a[0] + b[0] + c[0] + d[0]) / 4, cy = (a[1] + b[1] + c[1] + d[1]) / 4, cz = (a[2] + b[2] + c[2] + d[2]) / 4, h = out(cx, cy, cz, j), col = typeof colF === 'function' ? colF(cx, cy, cz, h) : colF;
        tri(a, b, c, col, h, mask); tri(a, c, d, col, h, mask);
      }
    };
    const tri = (a, b, c, col, h, mask) => { if ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 < 1e-9 || (c[0] - b[0]) ** 2 + (c[1] - b[1]) ** 2 + (c[2] - b[2]) ** 2 < 1e-9 || (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 + (a[2] - c[2]) ** 2 < 1e-9) return; B.tri(a, b, c, col, h); if (!mask) { const n = B.m.length; B.m[n - 1] = B.m[n - 2] = B.m[n - 3] = 0; } };

    /* ---------- la tôle ---------- */
    const base = (z) => 0.2 + 0.1 * smooth01((-2.0 - z) / 0.42) + 0.02 * smooth01((z - 2.2) / 0.2);
    const low = (z) => { let y = base(z); for (const c of [ZF, ZR]) { const d = Math.abs(z - c); if (d < RA) y = Math.max(y, WR + Math.sqrt(RA * RA - d * d)); } return y; };
    /* flanc : à peine galbé, rentré vers le haut et vers le bas ; ailes un peu bombées au-dessus des roues */
    const side = (z, y) => { const t = top(z), k = clamp((y - 0.2) / Math.max(0.1, t - 0.2), 0, 1); let w = wid(z) * (1 - 0.035 * k * k - 0.018 * (1 - k) ** 3); for (const c of [ZF, ZR]) w += 0.016 * Math.exp(-(((z - c) / 0.5) ** 2)) * smooth01(k * 1.6); return Math.min(w, 0.985) - 0.1 * rond(z); };
    const nz = [10, 16, 26, 44, 66][L], na = [6, 7, 9, 14, 20][L], M1 = [2, 2, 3, 6, 9][L], N1 = [1, 1, 2, 3, 5][L], D1 = [1, 2, 3, 5, 7][L], rs = 0.055;
    const zs = [z0, z1, cb, cf, rb]; for (let i = 1; i < nz; i++) { const z = sp(z0, z1, i / nz); if (Math.abs(Math.abs(z) - 1.5) > RA + 0.02) zs.push(z); }
    if (L) for (const f of [0.35, 0.65, 0.88].slice(L > 2 ? 0 : 1)) zs.push(z1 - RC * (1 - f), z0 + RC * (1 - f));
    const cut = Math.sqrt(RA * RA - (WR - 0.2) ** 2); for (const c of [ZF, ZR]) for (let i = 0; i <= na; i++) zs.push(c - cut * Math.cos(Math.PI * i / na));
    zs.sort((a, b) => a - b); const Z = zs.filter((z, i) => !i || z - zs[i - 1] > 0.004);
    /* couleurs du dessus et des flancs calculées sur des carreaux dont les bords suivent les bandes (|x| = 0,33 ; hauteur mid) */
    /* flanc : la limite des deux couleurs plonge avec le nez, sous l'arrondi de l'épaule (avant : elle le coupait en dents de scie) */
    const flankCol = (x, y, z, a, b, c) => paint(x, y + 0.012 + Math.max(0, S.mid - (top(z) - rs - 0.01)), z, a, b, c);
    const flankY = (z) => { const a = low(z), b = top(z) - rs, out = []; const m = clamp(S.mid, a + 0.01, b - 0.01), n = Math.max(1, Math.round(M1 / 2)); for (let i = 0; i < n; i++) out.push(sp(a, m, i / n)); for (let i = 0; i <= M1 - n; i++) out.push(sp(m, b, i / Math.max(1, M1 - n))); return out; };
    const deckY = (x, z) => { const w = side(z, top(z) - rs) - rs, u = clamp(Math.abs(x) / w, 0, 1); return top(z) + 0.02 * (1 - u * u) * smooth01((z1 - z) / 0.5); };
    const ledge = (z) => S.xb;          // bord intérieur du dessus le long des vitres
    for (const s of [1, -1]) {
      const F = Z.map((z) => { const P = flankY(z).map((y) => [s * side(z, y), y, z]), yb = top(z) - rs, w = side(z, yb); for (let i = 1; i <= N1; i++) { const t = i / N1 * Math.PI / 2; P.push([s * (w - rs * (1 - Math.cos(t))), yb + rs * Math.sin(t), z]); } return P; });
      grid(F, (x, y, z, h) => flankCol(x, y, z, h[0], h[1], h[2]), (x, y, z, j) => (j >= F[0].length - 1 - Math.ceil(N1 / 2) ? [s * 0.4, 0.9, 0] : [s, 0.02, 0]), 1);
      /* dessus : capot et malle jusqu'au milieu, simple rebord le long de la cabine */
      const xs = (z, x1) => { const w = side(z, top(z) - rs) - rs, out = []; const m = x1 < 0.33 ? 0.33 : null; if (m == null) { for (let i = 0; i <= 1; i++) out.push(sp(w, x1, i)); return out; } const n = Math.max(1, D1 - Math.floor(D1 / 3)); for (let i = 0; i < n; i++) out.push(sp(w, m, i / n)); const n2 = Math.max(1, D1 - n); for (let i = 0; i <= n2; i++) out.push(sp(m, x1, i / n2)); return out; };
      const deck = (za, zb, x1) => grid(Z.filter((z) => z >= za - 1e-6 && z <= zb + 1e-6).map((z) => xs(z, x1(z)).map((x, i) => [s * x, i ? deckY(x, z) : top(z), z])), (x, y, z) => paint(x, y, z, 0, 1, 0), () => [0, 1, 0], 1);
      deck(z0, cb, () => 0); deck(cf, z1, () => 0); deck(cb, cf, ledge);
      /* passages de roues : garniture noire à l'intérieur, fermée du côté du moteur, et lèvre au bord de l'aile */
      for (const c of [ZF, ZR]) {
        const arc = []; for (let i = 0; i <= na; i++) { const a = Math.PI * i / na; arc.push([c - RA * Math.cos(a), Math.max(0.2, WR + RA * Math.sin(a))]); }
        const xi = 0.52; grid(arc.map(([z, y]) => [[s * (side(z, y) - 0.004), y, z], [s * xi, y, z]]), BLACK, (x, y, z) => [0, WR - y, c - z], 0);
        const wall = []; for (const [z, y] of arc) wall.push([[s * xi, 0.2, z], [s * xi, y, z]]); grid(wall, BLACK, () => [s, 0, 0], 0);
        if (L >= 2) { const lip = []; for (let i = 0; i <= na; i++) { const a = Math.PI * i / na, r2 = RA + 0.018, y = WR + RA * Math.sin(a), y2 = WR + r2 * Math.sin(a), za = c - RA * Math.cos(a), zb = c - r2 * Math.cos(a); lip.push([[s * (side(za, y) + 0.007), y, za], [s * (side(zb, y2) + 0.007), y2, zb]]); } grid(lip, DARK, () => [s, 0, 0], 1); }
      }
      if (open) grid(Z.filter((z) => z >= cb - 1e-6 && z <= cf + 1e-6).map((z) => [[s * (S.xb - 0.012), 0.24, z], [s * S.xb, top(z), z]]), INNER, () => [-s, 0, 0], 1);          // panneau intérieur
    }
    /* faces avant et arrière, plancher */
    for (const [z, d] of [[z1, 1], [z0, -1]]) { const Y = flankY(z).map((y) => [y, side(z, y)]), yb = top(z) - rs, wb = side(z, yb), nx = 4; for (let i = 1; i <= N1; i++) { const t = i / N1 * Math.PI / 2; Y.push([yb + rs * Math.sin(t), wb - rs * (1 - Math.cos(t))]); }          // même arrondi que l'épaule : pas de fente au coin
      const P = Y.map(([y, w], k) => { const o = []; for (let i = 0; i <= nx; i++) { const x = sp(-w, w, i / nx); o.push([x, k === Y.length - 1 ? deckY(x, z) : y, z + d * 0.035 * (1 - (x / w) ** 2) * (k === 0 || k === Y.length - 1 ? 0 : 1)]); } return o; }); grid(P, (x, y) => (y < 0.27 ? DARK : flankCol(0.95, y, z, 1, 0, 0)), () => [0, 0, d], 1); }
    box(1.04, 0.03, z1 - z0 - 0.1, 0, 0.215, 0, DARK); pair(0.42, 0.03, 2 * (ZF - RA) - 0.02, 0.73, 0.215, 0, DARK);
    pair(0.05, 0.1, 2.12, 0.955, 0.2, 0, DARK);          // bas de caisse, entre les roues

    /* ---------- la cabine : montants, pavillon, vitres ---------- */
    const yA = deckY(S.xb, cf), yC = deckY(S.xb, cb), yr = S.yr, xb = S.xb, xr = S.xr, mB = sp(rb, rf, 0.42), mb = sp(mB, cb, 0.18), belt = (z) => top(z) + 0.004;
    const roofY = (x, z) => yr + 0.045 * (1 - (x / xr) ** 2) * (0.5 + 0.5 * Math.sin(Math.PI * clamp((z - rb) / (rf - rb), 0, 1)));
    { const R = [1, 2, 4, 6, 9][L], C = [2, 4, 6, 8, 12][L], P = []; for (let i = 0; i <= R; i++) { const z = sp(rb, rf, i / R), o = []; for (let j = 0; j <= C; j++) { const x = sp(-xr, xr, j / C); o.push([x, roofY(x, z), z]); } P.push(o); } grid(P, (x, y, z) => paint(x, y + 1, z, 0, 1, 0), () => [0, 1, 0], 1);
      if (open) grid(P.map((r) => r.map((p) => [p[0] * 0.97, p[1] - 0.03, p[2]])), INNER, () => [0, -1, 0], 1); }
    const nW = [1, 2, 4, 6, 8][L], glass = (a, b, bow, dir) => { const P = []; for (let i = 0; i <= nW; i++) { const u = i / nW * 2 - 1, k = 1 - u * u; P.push([[a[0] * u, a[1] + 0.012 * k, a[2] + bow * k * 1.6], [b[0] * u, roofY(b[0] * u, b[2]) - 0.004, b[2] + bow * k * 0.4]]); } grid(P, GLASS, () => dir, 1); };
    glass([xb - 0.02, yA, cf], [xr, yr, rf], 0.05, [0, 0.6, 1]); glass([xb - 0.02, yC, cb], [xr, yr, rb], -0.03, [0, 0.6, -1]);
    const post = (a, b, r, col) => { if (L < 1) { CarFinish.bar(B, a, b, r * 1.7, col); return; } tube([a, b], r, col, L >= 3 ? 8 : 5, 1, 1); };
    for (const s of [1, -1]) {
      post([s * xb, yA - 0.02, cf], [s * xr, yr, rf], 0.03, body); post([s * xb, yC - 0.02, cb], [s * xr, yr, rb], 0.036, body);
      if (L >= 1) post([s * xr, yr, rf], [s * xr, yr, rb], 0.03, body); else grid([[[s * xr, yr, rb], [s * xr, yr - 0.04, rb]], [[s * xr, yr, rf], [s * xr, yr - 0.04, rf]]], body, () => [s, 0, 0], 1);
      /* flanc de la cabine : ouverture de portière, montant milieu, custode */
      const qx = (y) => sp(xb, xr, clamp((y - yC) / (yr - yC), 0, 1)), at = (z, y) => [s * qx(y), y, z];
      const door = [at(cf - 0.02, belt(cf)), at(rf, yr), at(mB, yr), at(mb, belt(mb))], quart = [at(mb, belt(mb)), at(mB, yr), at(rb, yr), at(cb, belt(cb))];
      const quad = (q, col) => { tri(q[0], q[1], q[2], col, [s, 0.1, 0], 1); tri(q[0], q[2], q[3], col, [s, 0.1, 0], 1); };
      if (!open) quad(door, GLASS); quad(quart, GLASS);
      post([s * qx(belt(mb)), belt(mb) - 0.02, mb], [s * xr, yr, mB], 0.032, body);
      if (S.q > 0.6 || (lv.mdl | 0) === 0) {          // montant arrière plein, à la couleur de la caisse
        const t = S.q > 0.6 ? 0.42 : 0.4, a = [sp(quart[3][0], quart[0][0], t), belt(sp(cb, mb, t)), sp(cb, mb, t)], b = [quart[2][0], yr, sp(rb, mB, t * 0.7)], o = s * 0.006;
        quad([[a[0] + o, a[1], a[2]], [b[0] + o, b[1], b[2]], [quart[2][0] + o, yr, rb], [quart[3][0] + o, quart[3][1], cb]], body);
      }
    }
    if (L >= 1) {          // filet côté pilote (à gauche), contre l'ouverture de la portière
      const n = L >= 3 ? 7 : 4, P = (z, k) => [sp(xb, xr, k) - 0.02, sp(yA, yr, k), z], w = L >= 3 ? 0.016 : 0.02;
      for (let i = 0; i <= n; i++) { const u = i / n, za = sp(mB + 0.03, 0.1, u); CarFinish.bar(B, P(za - 0.03, 0.08), P(za - 0.03 - 0.02 * u, 0.9), w, DARK); }
      for (const k of L >= 3 ? [0.08, 0.35, 0.62, 0.9] : [0.35, 0.75]) CarFinish.bar(B, P(mB, k), P(0.08, k), w, DARK);
    }

    /* ---------- roues ---------- */
    const wheels = [[1, ZF], [-1, ZF], [1, ZR], [-1, ZR]];
    wheels.forEach(([s, z], k) => {
      WHEEL_LOG.push({ x: s * (WX + WW / 2 - 0.01), y: WR, z, r: 0.17, xi: s * (WX - WW / 2) });
      if (CarLOD.park && CarLOD.park.off === k) { bareHub(s, z); return; }
      wheel(B, s, WX, WR, z, WW, hub, L); CarFinish.tyreBand(B, s * (WX + WW / 2), WR, z);
    });
    /* moyeu nu : disque, étrier, goujons (roue démontée au garage) */
    function bareHub(s, z) {
      const c = (r, h, x, y, dz, col, n) => B.addGeo(new THREE.CylinderGeometry(r, r, h, n || 28).rotateZ(Math.PI / 2), M.makeTranslation(s * x, WR + y, z + dz), () => col, 0);
      c(0.17, 0.028, 0.74, 0, 0, STEEL, 40); c(0.062, 0.16, 0.78, 0, 0, GUN, 24); c(0.1, 0.05, 0.71, 0, 0, GUN, 24);
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c(0.009, 0.06, 0.88, Math.cos(a) * 0.04, Math.sin(a) * 0.04, CHROME, 8); }
      box(0.1, 0.2, 0.09, s * 0.74, WR + 0.05, z - 0.14, YEL); tube([[s * 0.55, WR - 0.1, z], [s * 0.72, WR - 0.09, z]], 0.02, GUN, 8, 1); tube([[s * 0.55, WR + 0.12, z], [s * 0.72, WR + 0.1, z]], 0.02, GUN, 8, 1); tube([[s * 0.56, 0.4, z - 0.02], [s * 0.6, 0.66, z - 0.02]], 0.045, YEL, 10, 1);
    }

    /* ---------- avant : lame, calandre, phares ---------- */
    box(1.74, 0.028, 0.34, 0, 0.13, z1 - 0.06, DARK, 2); box(1.62, 0.1, 0.05, 0, 0.18, z1 - 0.12, DARK, 2);
    if (L >= 2) for (const s of [0.55, -0.55]) CarFinish.bar(B, [s, 0.33, z1 + 0.03], [s, 0.145, z1 + 0.085], 0.014, CHROME, 2);
    const [gw, gh, gy] = S.grille; box(gw, gh, 0.03, 0, gy, z1 + 0.03, BLACK);
    if (L >= 2) { const n = Math.round(gh / 0.036); for (let i = 0; i < n; i++) box(gw - 0.03, 0.007, 0.012, 0, gy - gh / 2 + 0.02 + i * (gh - 0.04) / Math.max(1, n - 1), z1 + 0.05, GUN); }
    const face = (x, y) => { let a = z1 - 0.9, b = z1; if (y <= top(z1) + 0.02) return z1 + 0.028 * (1 - (x / wid(z1)) ** 2) - 0.012; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (deckY(x, m) > y) a = m; else b = m; } return a; };          // z de la tôle à cette hauteur
    for (const s of [1, -1]) {
      const [lx, ly, lh, lw] = S.lamp, zl = face(lx, ly), tl = ly > top(z1) + 0.02 ? -0.62 : -0.08, G = new THREE.Matrix4().makeRotationX(tl).premultiply(M.makeTranslation(s * lx, ly, zl - 0.005)), R = new THREE.Matrix4();
      const put = (g, x, y, z, col) => B.addGeo(g, R.makeTranslation(x, y, z).premultiply(G), () => col, 0);
      put(new THREE.BoxGeometry(lw, lh, 0.06), 0, 0, 0, BLACK);
      if (L < 2) { put(new THREE.BoxGeometry(lw * 0.8, lh * 0.6, 0.02), 0, 0, 0.035, LITE); continue; }
      const r = Math.min(lh * 0.36, lw * 0.2), seg = L >= 3 ? 18 : 10;
      for (const x of [-lw * 0.23, lw * 0.23]) { put(new THREE.CylinderGeometry(r * 1.18, r * 1.18, 0.024, seg).rotateX(Math.PI / 2), x, 0, 0.034, CHROME); put(new THREE.CylinderGeometry(r * 0.72, r * 0.98, 0.014, seg).rotateX(Math.PI / 2), x, 0, 0.046, GUN); put(new THREE.SphereGeometry(r * 0.6, seg, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.45, 1).rotateX(Math.PI / 2), x, 0, 0.05, LITE); }
      put(new THREE.BoxGeometry(lw + 0.016, 0.01, 0.075), 0, lh / 2, 0.002, DARK); put(new THREE.BoxGeometry(lw + 0.016, 0.01, 0.075), 0, -lh / 2, 0.002, DARK);
    }
    /* ---------- arrière : feux, pare-chocs, échappements, becquet ---------- */
    const yt = top(z0) - 0.17;
    if (S.tail === 'line') { box(1.48, 0.12, 0.03, 0, yt, z0 - 0.025, BLACK); pair(0.52, 0.05, 0.02, 0.44, yt, z0 - 0.045, TAIL); }
    else { const w = S.tail === 'wide' ? 0.44 : 0.24, h = S.tail === 'wide' ? 0.12 : 0.2, x = S.tail === 'wide' ? 0.54 : 0.64; pair(w + 0.03, h + 0.03, 0.03, x, yt, z0 - 0.02, BLACK); if (L >= 2) { const n = S.tail === 'wide' ? 3 : 1; for (let i = 0; i < n; i++) pair((w - 0.02 * (n - 1)) / n, h, 0.02, x + (i - (n - 1) / 2) * (w + 0.02) / n, yt, z0 - 0.036, TAIL); } else pair(w, h, 0.02, x, yt, z0 - 0.036, TAIL); box(S.tail === 'wide' ? 0.56 : 0.94, 0.1, 0.02, 0, yt, z0 - 0.035, DARK); }
    box(1.7, 0.02, 0.02, 0, yt - 0.14, z0 - 0.03, DARK); if (L >= 1) for (let k = -2; k <= 2; k++) box(0.016, 0.13, 0.3, k * 0.3, 0.26, z0 + 0.13, DARK);
    for (const s of [1, -1]) B.addGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.16, L >= 3 ? 16 : 7).rotateZ(Math.PI / 2), M.makeTranslation(s * 0.93, 0.235, -0.62), () => STEEL, 0);          // sorties d'échappement dans les bas de caisse
    const wg = lv.wing | 0, yd = top(z0 + 0.06);
    if (wg === 0) { const h = 0.2; B.addGeo(new THREE.BoxGeometry(1.6, h, 0.016, L >= 3 ? 8 : 1, 1, 1).rotateX(-0.34), M.makeTranslation(0, yd + h * 0.42, z0 + 0.02), () => acc, 0, 1); if (L >= 1) for (const x of [-0.62, -0.21, 0.21, 0.62]) CarFinish.bar(B, [x, yd - 0.02, z0 + 0.2], [x, yd + 0.13, z0 + 0.03], 0.016, DARK, 1); pair(0.016, 0.17, 0.2, 0.8, yd + 0.05, z0 + 0.09, acc, 1); }
    else if (wg !== 3) { const wy = wg === 1 ? 1.08 : 1.36; CarFinish.wing(B, 1.72, 0.34, 0.045, 0, wy, z0 + 0.2, 0.12, acc, 1); pair(0.025, 0.2, 0.4, 0.87, wy - 0.02, z0 + 0.2, DARK, 1); pair(0.04, wy - yd + 0.05, 0.12, 0.5, (wy + yd) / 2 - 0.02, z0 + 0.26, DARK, 1); }

    /* ---------- détails de la tôle ---------- */
    for (const s of [1, -1]) {          // rétroviseurs sur leur pied
      const zm = cf - 0.16, ym = belt(zm) + 0.09, g = new THREE.SphereGeometry(0.1, L >= 3 ? 14 : 6, L >= 3 ? 10 : 4).scale(1, 0.66, 0.62);
      B.addGeo(g, M.makeTranslation(s * 0.965, ym, zm), () => body, 0, s > 0 ? 3 : 4); CarFinish.bar(B, [s * 0.84, belt(zm) - 0.02, zm + 0.02], [s * 0.93, ym - 0.03, zm], 0.03, DARK, s > 0 ? 3 : 4); if (L >= 2) box(0.13, 0.085, 0.01, s * 0.965, ym, zm - 0.06, CHROME, s > 0 ? 3 : 4);
    }
    if (L >= 2) {
      const w = L >= 3 ? 0.009 : 0.013, on = (z, y) => side(z, y) + 0.002;
      for (const s of [1, -1]) {
        /* joints de portière et poignée */
        const zA = 0.92, zB = mb - 0.02, seam = (pts) => { for (let i = 0; i + 1 < pts.length; i++) CarFinish.bar(B, [s * on(pts[i][0], pts[i][1]), pts[i][1], pts[i][0]], [s * on(pts[i + 1][0], pts[i + 1][1]), pts[i + 1][1], pts[i + 1][0]], w, BLACK); };
        seam([[zA, top(zA) - 0.03], [zA + 0.03, 0.6], [zA - 0.02, 0.29], [zB + 0.06, 0.29], [zB, 0.6], [zB + 0.01, top(zB) - 0.03]]);
        box(0.016, 0.026, 0.15, s * (on(zB + 0.17, 0.79) + 0.004), 0.79, zB + 0.17, DARK);
        /* joints du capot et de la malle, attaches */
        const run = (za, zb, x, n) => { for (let i = 0; i < n; i++) { const a = sp(za, zb, i / n), b = sp(za, zb, (i + 1) / n), xa = typeof x === 'function' ? x(a) : x, xc = typeof x === 'function' ? x(b) : x; CarFinish.bar(B, [s * xa, deckY(xa, a) + 0.002, a], [s * xc, deckY(xc, b) + 0.002, b], w, BLACK); } };
        run(cf + 0.05, z1 - 0.3, (z) => sp(0.72, 0.6, (z - cf) / (z1 - cf)), 5); run(cb - 0.04, z0 + 0.12, 0.68, 3);
        for (const [x, z] of [[0.45, z1 - 0.34], [0.2, z1 - 0.34], [0.4, z0 + 0.34]]) B.addGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 8), M.makeTranslation(s * x, deckY(x, z) + 0.006, z), () => CHROME, 0);
        /* sorties d'air du capot et volets de toit */
        for (let k = 0; k < 3; k++) { const z = 1.35 + k * 0.09; box(0.3, 0.014, 0.03, s * 0.46, deckY(0.46, z) + 0.005, z, BLACK, 0, 0.12); }
        box(0.36, 0.01, 0.22, s * 0.24, roofY(0.24, rb + 0.24) + 0.004, rb + 0.24, DARK); box(0.014, 0.03, rf - rb - 0.2, s * (xr - 0.09), roofY(xr - 0.09, (rf + rb) / 2) + 0.006, (rf + rb) / 2, DARK);
      }
      CarFinish.bar(B, [-0.6, deckY(0.6, z1 - 0.3) + 0.002, z1 - 0.3], [0.6, deckY(0.6, z1 - 0.3) + 0.002, z1 - 0.3], w, BLACK);
      /* essuie-glaces : un bras et sa raclette couchés au bas du pare-brise */
      const scr = (x, k) => [sp(xb, xr, k) * x, sp(yA, yr, k) + 0.03, sp(cf, rf, k) + sp(0.08, 0.02, k) * (1 - x * x) + 0.018];
      for (const x of [0.42, -0.2]) { const a = scr(x, 0.02), m = scr(x + 0.16, 0.2), e0 = scr(x + 0.02, 0.09), e1 = scr(x + 0.44, 0.24); CarFinish.bar(B, a, m, 0.018, BLACK); CarFinish.bar(B, e0, e1, 0.013, BLACK); B.addGeo(new THREE.CylinderGeometry(0.02, 0.024, 0.03, 8), M.makeTranslation(a[0], a[1], a[2]), () => BLACK, 0); }
      for (const x of [-0.52, 0, 0.52]) CarFinish.bar(B, scr(x, 0.03), scr(x, 0.985), 0.012, DARK);          // renforts du pare-brise
      CarFinish.bar(B, [0.3, yr + 0.03, rb + 0.06], [0.3, yr + 0.3, rb], 0.008, BLACK);          // antenne radio
    }

    /* ---------- habitacle (visible à travers les vitres transparentes) ---------- */
    if (open) {
      const px = 0.34, pz = -0.42;
      box(xb * 2 - 0.02, 0.62, 0.02, 0, 0.52, cf - 0.02, INNER); box(xb * 2 - 0.02, 0.62, 0.02, 0, 0.56, cb + 0.06, INNER); box(0.26, 0.2, cf - cb - 0.2, 0, 0.33, (cf + cb) / 2, INNER);
      /* planche de bord, écran, volant */
      box(xb * 2 - 0.08, 0.12, 0.28, 0, 0.86, cf - 0.2, SEAT); box(0.46, 0.14, 0.1, px, 0.9, cf - 0.33, BLACK); box(0.3, 0.1, 0.01, px, 0.905, cf - 0.385, SCREEN); box(0.24, 0.16, 0.04, -0.08, 0.76, cf - 0.35, BLACK); for (let i = 0; i < 6; i++) box(0.018, 0.018, 0.03, -0.15 + (i % 3) * 0.07, 0.79 - (i > 2 ? 0.06 : 0), cf - 0.38, i & 1 ? TAIL : CHROME);
      { const V = new THREE.Matrix4().makeRotationX(0.32).premultiply(M.makeTranslation(px, 0.86, cf - 0.6)), ad = (g, col) => B.addGeo(g, V, () => col, 0); ad(new THREE.TorusGeometry(0.17, 0.017, 8, 28), SEAT); ad(new THREE.BoxGeometry(0.31, 0.03, 0.012), GUN); ad(new THREE.BoxGeometry(0.03, 0.16, 0.012).translate(0, -0.08, 0), GUN); ad(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12).rotateX(Math.PI / 2), YEL); ad(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8).rotateX(Math.PI / 2).translate(0, 0, 0.13), GUN); }
      /* baquet et harnais */
      box(0.46, 0.09, 0.46, px, 0.36, pz + 0.14, SEAT); box(0.5, 0.68, 0.08, px, 0.68, pz - 0.14, SEAT, 0, -0.2); for (const s of [1, -1]) { box(0.05, 0.2, 0.42, px + s * 0.25, 0.44, pz + 0.12, SEAT); box(0.05, 0.36, 0.2, px + s * 0.25, 0.72, pz - 0.04, SEAT, 0, -0.2); box(0.05, 0.2, 0.2, px + s * 0.17, 1.08, pz - 0.14, SEAT, 0, -0.1); if (CarLOD.park) box(0.05, 0.56, 0.01, px + s * 0.08, 0.68, pz - 0.085, BELT, 0, -0.2); }
      if (CarLOD.park) box(0.4, 0.05, 0.02, px, 0.44, pz + 0.05, BELT); box(0.5, 0.25, 0.09, px, 1.06, pz - 0.23, SEAT);
      /* arceau : deux arceaux, longerons de toit, croix de portière et diagonale */
      const t = 0.02, xi = xb - 0.06, xt = xr - 0.05, yt2 = yr - 0.035;
      for (const s of [1, -1]) {
        tube([[s * xi, 0.24, mB], [s * xi, 0.92, mB], [s * xt, yt2, mB]], t, CAGE); tube([[s * xi, 0.3, cf - 0.06], [s * xi, 0.93, cf - 0.09], [s * xt, yt2, rf - 0.02], [s * xt, yt2, mB]], t, CAGE); tube([[s * xt, yt2, mB], [s * (xi - 0.1), 0.6, cb + 0.1]], t, CAGE, 0, 1);
        for (const y of s > 0 ? [0.42, 0.56, 0.7] : [0.42, 0.66]) tube([[s * xi, y, mB], [s * (xi + 0.02), y, 0.1], [s * xi, y - 0.02, cf - 0.08]], 0.017, CAGE);
      }
      tube([[-xt, yt2, mB], [xt, yt2, mB]], t, CAGE, 0, 1); tube([[-xt, yt2, mB - 0.01], [xi, 0.45, mB - 0.01]], 0.017, CAGE, 0, 1); tube([[-xi, 0.86, mB], [xi, 0.86, mB]], 0.017, CAGE, 0, 1); tube([[-xt, yt2, rf - 0.02], [xt, yt2, rf - 0.02]], t, CAGE, 0, 1);
      tube([[-0.1, 0.4, 0.1], [-0.07, 0.62, 0.06]], 0.013, GUN, 0, 1); B.addGeo(new THREE.SphereGeometry(0.032, 10, 8), M.makeTranslation(-0.07, 0.64, 0.06), () => BLACK, 0);          // levier de vitesses
      B.addGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 14).rotateX(Math.PI / 2), M.makeTranslation(-0.42, 0.33, -0.3), () => BELT, 0);          // extincteur
      /* pilote : combinaison, bras au volant */
      if (!CarLOD.park) {
        const suit = suitCol(acc), glove = CUR_LV && CUR_LV.glv >= 0 ? rgb(CUR_LV.glv) : BLACK; B.arms = true;
        B.addGeo(new THREE.CapsuleGeometry(0.17, 0.26, 4, 10).scale(1.15, 1, 0.75), M.makeTranslation(px, 0.68, pz + 0.02), () => suit, 0);
        for (const s of [1, -1]) { tube([[px + s * 0.2, 0.84, pz + 0.02], [px + s * 0.27, 0.68, pz + 0.22], [px + s * 0.15, 0.86, cf - 0.62]], 0.048, suit, 8); B.addGeo(new THREE.SphereGeometry(0.05, 8, 6), M.makeTranslation(px + s * 0.155, 0.87, cf - 0.61), () => glove, 0); box(0.05, 0.34, 0.01, px + s * 0.08, 0.72, pz + 0.155, BELT); }
      }
    }
    if (CarLOD.park) HEAD_LOG = [0.34, 1.05, -0.35]; else helmet(B, 0.34, 1.05, -0.35, 1, acc);
    return B.build();
  }

  /* roue : pneu aux épaules rondes, jante creuse à dix branches, écrou central (détail Haut et plus) ; cylindres simples en dessous */
  function wheel(B, s, x, y, z, w, hub, L) {
    const M = new THREE.Matrix4(), S = new THREE.Matrix4();
    if (L < 2) {
      S.makeScale(w / 0.34, 1, 1).premultiply(M.makeTranslation(s * x, y, z)); B.addGeo(wheelG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? FLANK : TIRE), 0);
      S.makeScale((w + 0.008) / 0.36, 1, 1).premultiply(M.makeTranslation(s * x, y, z)); B.addGeo(rimG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? hub : DARK), 0); return;
    }
    const n = [0, 0, 16, 26, 40][L], h = w / 2, lathe = (P, col) => { const g = new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(p[0], p[1])), n); if (s > 0) g.rotateZ(-Math.PI / 2); else g.rotateZ(Math.PI / 2); B.addGeo(g, M.makeTranslation(s * x, y, z), col, 0); };
    const at = (r, a) => [r, a];          // rayon, distance vers l'extérieur
    lathe([at(0.215, -h), at(0.29, -h), at(0.326, -h + 0.03), at(0.33, 0), at(0.326, h - 0.03), at(0.3, h - 0.004), at(0.225, h), at(0.212, h - 0.02)], (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? FLANK : TIRE));
    lathe([at(0.214, h - 0.02), at(0.219, h + 0.004), at(0.205, h - 0.005), at(0.193, h - 0.05), at(0.188, -h + 0.03), at(0, -h + 0.03)], (cx) => (Math.abs(cx) > x + h - 0.04 ? hub : BLACK));
    lathe([at(0, -h - 0.001), at(0.215, -h - 0.001)].reverse(), () => BLACK);
    const k = L >= 3 ? 10 : 5, R = new THREE.Matrix4();
    for (let i = 0; i < k; i++) { const g = new THREE.BoxGeometry(0.03, 0.155, L >= 3 ? 0.036 : 0.062); deform(g, (p) => { if (p.y > 0) p.x += s * 0.022; p.z *= 1 - 0.25 * (p.y / 0.155 + 0.5) * -1; }); g.translate(0, 0.118, 0); R.makeRotationX(i * TAU / k).premultiply(M.makeTranslation(s * (x + h - 0.055), y, z)); B.addGeo(g, R, () => hub, 0); }
    const cyl = (r, l, dx, col, m) => B.addGeo(new THREE.CylinderGeometry(r, r, l, m).rotateZ(Math.PI / 2), M.makeTranslation(s * (x + dx), y, z), () => col, 0);
    cyl(0.056, 0.05, h - 0.05, hub, L >= 3 ? 16 : 8); cyl(0.032, 0.03, h - 0.018, YEL, 6);
  }
  const hubCol = (lv, acc) => (lv.rim === -1 ? acc : lv.rim != null ? rgb(lv.rim) : [0.62, 0.65, 0.7]);
  return { build, wheel, SPEC, hub: (lv, accHex) => hubCol(lv, rgb(accHex)) };
})();
/* la voiture de base du jeu (Car, 05-car.js) est la stock-car */
function buildCarGeometry(bodyHex, accentHex, lv) { return StockCar.build(bodyHex, accentHex, lv); }

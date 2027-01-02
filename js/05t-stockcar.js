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
  const AXLES = [[1.5, 0.79, 0.33, 0.33], [-1.5, 0.79, 0.33, 0.33]];          // essieux avant et arrière : place, demi-voie, rayon, largeur de roue

  /* ---------- les trois modèles : courbes de l'arrière vers l'avant, [z, valeur] ----------
     top, low : dessus et bas de caisse ; wid : demi-largeur ; cab : pied de lunette, haut de lunette, haut et pied de pare-brise ;
     yr : pavillon ; xr, xb : demi-largeur du pavillon et de la ceinture de vitres ; nose, tail : face avant et arrière */
  const SPEC = [
    { z: [-2.42, 2.42], top: [[-2.42, 0.93], [-1.3, 0.95], [0.9, 0.94], [1.8, 0.86], [2.25, 0.77], [2.42, 0.66]], wid: [[-2.42, 0.93], [-1.9, 0.965], [-1.0, 0.975], [1.0, 0.975], [1.8, 0.965], [2.42, 0.86]],
      cab: [-1.42, -0.92, 0.2, 0.86], yr: 1.36, xr: 0.71, xb: 0.83, q: [0.4, 0.28], lamp: [0.5, 0.58, 0.15, 0.4], grille: [1.02, 0.15, 0.36], mid: 0.6, tail: 'wide' },
    { z: [-2.42, 2.42], top: [[-2.42, 0.89], [-1.3, 0.93], [0.8, 0.9], [1.5, 0.82], [2.1, 0.7], [2.42, 0.54]], wid: [[-2.42, 0.9], [-1.8, 0.965], [-0.8, 0.97], [1.0, 0.97], [1.8, 0.955], [2.42, 0.8]],
      cab: [-1.86, -0.82, 0.12, 0.92], yr: 1.33, xr: 0.7, xb: 0.82, q: [0.42, 0.294], lamp: [0.49, 0.52, 0.11, 0.38], grille: [0.92, 0.11, 0.31], mid: 0.56, tail: 'line' },
    { z: [-2.42, 2.4], top: [[-2.42, 0.93], [-1.2, 0.94], [1.0, 0.94], [2.2, 0.88], [2.4, 0.83]], wid: [[-2.42, 0.94], [-1.0, 0.975], [1.0, 0.975], [2.0, 0.965], [2.4, 0.92]],
      cab: [-1.5, -1.12, 0.16, 0.78], yr: 1.38, xr: 0.73, xb: 0.84, q: [0, 0], lamp: [0.6, 0.64, 0.2, 0.29], grille: [0.86, 0.24, 0.6], mid: 0.6, tail: 'square' }
  ];
  const sp = (a, b, t) => a + (b - a) * t;

  /* La coque commune des voitures fermées (stock-car ici ; GT, tourisme et camions dans 05u-fermees.js). Réglages d'un modèle, en plus de
     ceux de la stock-car : ax essieux ; y0 bas de caisse ; fl ailes [saillie, demi-longueur, carrées ?] ; wm demi-largeur maximale ;
     cen, hx : hauteur du milieu du capot et de la malle entre les ailes, [début, fondu] ; xbR, xrR, yrR : cabine resserrée ou plus basse
     à l'arrière ; arch : lunette bombée ; bg : part vitrée de la lunette [de, à], du bas (0) au toit (1) ; win : vitres de portières ;
     head : casque ; seat : assise ; bow : nez et poupe arrondis vus du dessus ; front, rear, trim : dessin propre au modèle ;
     spy : barquette, sans toit ; hauteur du saute-vent entre la ceinture (0) et le toit (1) ; xc : places (|x|) des colonnes du capot, pour un creux aux bords nets ;
     deckCol : couleur propre à une partie du dessus ; fan : jantes pleines à ailettes ; bare : ni vitres ni essuie-glaces (derby) ; rolling : false, sans les roues (camion monstre, qui dessine les siennes) ; after : retouche finale, sur toute la voiture */
  function build(bodyHex, accentHex, lv) { const m = lv && lv.mdl; if (Modeles.isEra('stock', m)) return shell(Modeles.get('stock', m).S, bodyHex, accentHex, lv); return shell(SPEC[clamp((lv && lv.mdl) | 0, 0, SPEC.length - 1)], bodyHex, accentHex, lv); }
  function shell(S, bodyHex, accentHex, lv) {
    lv = lv || {};
    const L = CarLOD.lv, B = new GeoBuilder(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), body = rgb(bodyHex), acc = rgb(accentHex);
    const AX = (S.ax || AXLES).map(([z, x, r, w]) => ({ z, x, r, w, ra: r + (S.gap || 0.075) })), [AF, AR] = AX, ZF = AF.z, ZR = AR.z, y0 = S.y0 == null ? 0.2 : S.y0, wm = S.wm || 0.985, fl = S.fl || [0.016, 0.5];
    const hub = hubCol(lv, acc), paint = bodyColorFn(lv.pat || 'stripe', body, acc, DARK, y0 + 0.07, S.mid);
    const top0 = Modeles.curve(S.top), cen = S.cen && Modeles.curve(S.cen), wid = Modeles.curve(S.wid), z0 = S.z[0], z1 = S.z[1], [cb, rb, rf, cf] = S.cab, spy = S.spy || 0, open = L >= 3 || (!!spy && L >= 2);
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
        if (mask && paint.fine && typeof colF === 'function') {          // motif aux bords fins : le carreau à cheval sur un bord est recoupé, les morceaux voisins de même couleur restent ensemble
          const K = 3, at = (u, v) => [0, 1, 2].map((q) => (a[q] * (1 - u) + b[q] * u) * (1 - v) + (d[q] * (1 - u) + c[q] * u) * v), cc = (u, v) => { const p = at(u, v); return colF(p[0], p[1], p[2], h); }, df = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 0.05;
          const C = []; let mixd = false; for (let m = 0; m < K; m++) for (let n = 0; n < K; n++) { const q = cc((n + 0.5) / K, (m + 0.5) / K); C.push(q); if (df(q, C[0])) mixd = true; }
          if (mixd) { for (let m = 0; m < K; m++) for (let n = 0; n < K;) { let e = n + 1; const q = C[m * K + n]; while (e < K && !df(q, C[m * K + e])) e++; const A = at(n / K, m / K), E = at(e / K, m / K), F = at(e / K, (m + 1) / K), H = at(n / K, (m + 1) / K); tri(A, E, F, q, h, mask); tri(A, F, H, q, h, mask); n = e; } continue; }
        }
        tri(a, b, c, col, h, mask); tri(a, c, d, col, h, mask);
      }
    };
    const tri = (a, b, c, col, h, mask) => { if (S.bare && col === GLASS) { if (open) return; col = BLACK; } if ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 < 1e-9 || (c[0] - b[0]) ** 2 + (c[1] - b[1]) ** 2 + (c[2] - b[2]) ** 2 < 1e-9 || (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 + (a[2] - c[2]) ** 2 < 1e-9) return; B.tri(a, b, c, col, h); if (!mask) { const n = B.m.length; B.m[n - 1] = B.m[n - 2] = B.m[n - 3] = 0; } };

    /* ---------- la tôle ---------- */
    const rc = S.rc == null ? 0.1 : S.rc, zu = ZR - AR.ra * 0.8, base = (z) => y0 + ((S.up == null ? 0.2 : S.up) + rc) * smooth01((zu - z) / Math.min(0.2, zu - z0)) + 0.02 * smooth01((z - (z1 - 0.22)) / 0.2);
    const low = (z) => { let y = base(z); for (const a of AX) { const d = Math.abs(z - a.z); if (d < a.ra) y = Math.max(y, a.r + Math.sqrt(a.ra * a.ra - d * d)); } return y; };
    /* flanc : à peine galbé, rentré vers le haut et vers le bas ; ailes un peu bombées au-dessus des roues */
    const flare = (z) => { let m = 0; for (const a of AX) { const d = Math.abs(z - a.z); m += fl[2] ? 1 - smooth01((d - fl[1]) / 0.07) : Math.exp(-((d / fl[1]) ** 2)); } return m; };
    const side = (z, y) => { const t = top(z), k = clamp((y - y0) / Math.max(0.1, t - y0), 0, 1), w = wid(z) * (1 - (S.tum || 0.035) * k * k - 0.018 * (1 - k) ** 3) + fl[0] * flare(z) * (fl[2] ? 1 - 0.8 * smooth01((k - fl[2]) / (1 - fl[2])) : smooth01(k * 1.6)); return Math.min(w, wm) - 0.1 * rond(z); };
    const nz = [10, 16, 26, 44, 66][L], na = [6, 7, 9, 14, 20][L], M1 = [2, 2, 3, 6, 9][L], N1 = [1, 1, 2, 3, 5][L], D1 = (S.cen ? [2, 3, 4, 8, 12] : [1, 2, 3, 5, 7])[L], rs = 0.055;
    const zs = [z0, z1, cb, cf, rb]; for (let i = 1; i < nz; i++) { const z = sp(z0, z1, i / nz); if (AX.every((a) => Math.abs(z - a.z) > a.ra + 0.02)) zs.push(z); }
    if (fl[2]) for (const a of AX) for (const d of [fl[1], fl[1] + 0.07]) zs.push(a.z - d, a.z + d);
    if (L) for (const f of [0.35, 0.65, 0.88].slice(L > 2 ? 0 : 1)) zs.push(z1 - RC * (1 - f), z0 + RC * (1 - f));
    for (const a of AX) { const cut = Math.sqrt(a.ra * a.ra - (a.r - y0) ** 2); for (let i = 0; i <= na; i++) zs.push(a.z - cut * Math.cos(Math.PI * i / na)); }
    zs.sort((a, b) => a - b); const Z = zs.filter((z, i) => z >= z0 && z <= z1 && (!i || z - zs[i - 1] > 0.004));
    /* couleurs du dessus et des flancs calculées sur des carreaux dont les bords suivent les bandes (|x| = 0,33 ; hauteur mid) */
    /* flanc : la limite des deux couleurs plonge avec le nez, sous l'arrondi de l'épaule (avant : elle le coupait en dents de scie) */
    const flankCol = (x, y, z, a, b, c) => paint(x, y + 0.012 + Math.max(0, S.mid - (top(z) - rs - 0.01)), z, a, b, c);
    const flankY = (z) => { const a = low(z), b = top(z) - rs, out = []; const m = clamp(S.mid, a + 0.01, b - 0.01), n = Math.max(1, Math.round(M1 / 2)); for (let i = 0; i < n; i++) out.push(sp(a, m, i / n)); for (let i = 0; i <= M1 - n; i++) out.push(sp(m, b, i / Math.max(1, M1 - n))); return out; };
    const deckY = (x, z) => { const w = side(z, top(z) - rs) - rs, u = clamp(Math.abs(x) / w, 0, 1); const e = cen ? 1 - smooth01((Math.abs(x) - S.hx[0]) / S.hx[1]) : 0; return top(z) * (1 - e) + (e ? (cen(z) - (z > 0 ? 0.05 : 0.02) * rond(z)) * e : 0) + 0.02 * (1 - u * u) * smooth01((z1 - z) / 0.5); };
    const XB = (z) => (S.xbR ? sp(S.xbR, S.xb, smooth01((z - cb) / (0.8 * (cf - cb)))) : S.xb), XR = (z) => (S.xrR ? sp(S.xrR, S.xr, clamp((z - rb) / (rf - rb), 0, 1)) : S.xr), YR = (z) => S.yr - (S.yrR ? (S.yr - S.yrR) * clamp((rf - z) / (rf - rb), 0, 1) ** 2 : 0);
    for (const s of [1, -1]) {
      const F = Z.map((z) => { const P = flankY(z).map((y) => [s * side(z, y), y, z]), yb = top(z) - rs, w = side(z, yb); for (let i = 1; i <= N1; i++) { const t = i / N1 * Math.PI / 2; P.push([s * (w - rs * (1 - Math.cos(t))), yb + rs * Math.sin(t), z]); } return P; });
      grid(F, (x, y, z, h) => flankCol(x, y, z, h[0], h[1], h[2]), (x, y, z, j) => (j >= F[0].length - 1 - Math.ceil(N1 / 2) ? [s * 0.4, 0.9, 0] : [s, 0.02, 0]), 1);
      /* dessus : capot et malle jusqu'au milieu, simple rebord le long de la cabine */
      const xs = (z, x1) => { const w = side(z, top(z) - rs) - rs, out = []; if (S.xc && x1 === 0) return [w, ...S.xc.map((x) => Math.min(x, w - 0.004)), 0]; const m = x1 < 0.33 || S.xbR < 0.33 ? Math.max(0.33, x1) : null; if (m == null) { const n = cen ? Math.ceil(D1 / 3) : 1; for (let i = 0; i <= n; i++) out.push(sp(w, x1, i / n)); return out; } const n = Math.max(1, D1 - Math.floor(D1 / 3)); for (let i = 0; i < n; i++) out.push(sp(w, m, i / n)); const n2 = Math.max(1, D1 - n); for (let i = 0; i <= n2; i++) out.push(sp(m, x1, i / n2)); return out; };
      const deck = (za, zb, x1) => grid(Z.filter((z) => z >= za - 1e-6 && z <= zb + 1e-6).map((z) => xs(z, x1(z)).map((x, i) => [s * x, i ? deckY(x, z) : top(z), z])), (x, y, z) => (S.deckCol && S.deckCol(x, z)) || paint(x, y, z, 0, 1, 0), () => [0, 1, 0], 1);
      deck(z0, cb, () => 0); deck(cf, z1, () => 0); deck(cb, cf, XB);
      /* passages de roues : garniture noire à l'intérieur, fermée du côté du moteur, et lèvre au bord de l'aile */
      for (const { z: c, r: WR, ra: RA } of AX) {
        const a0 = WR < y0 ? Math.asin(Math.min(1, (y0 - WR) / RA)) : 0, ang = (i) => a0 + (Math.PI - 2 * a0) * i / na, arc = []; for (let i = 0; i <= na; i++) { const a = ang(i); arc.push([c - RA * Math.cos(a), Math.max(y0, WR + RA * Math.sin(a))]); }
        const xi = S.xi || 0.52; grid(arc.map(([z, y]) => [[s * (side(z, y) - 0.004), y, z], [s * xi, y, z]]), BLACK, (x, y, z) => [0, WR - y, c - z], 0);
        const wall = []; for (const [z, y] of arc) wall.push([[s * xi, y0, z], [s * xi, y, z]]); grid(wall, BLACK, () => [s, 0, 0], 0);
        if (L >= 2) { const lip = []; for (let i = 0; i <= na; i++) { const a = ang(i), r2 = RA + 0.018, y = WR + RA * Math.sin(a), y2 = WR + r2 * Math.sin(a), za = c - RA * Math.cos(a), zb = c - r2 * Math.cos(a); lip.push([[s * (side(za, y) + 0.007), y, za], [s * (side(zb, y2) + 0.007), y2, zb]]); } grid(lip, DARK, () => [s, 0, 0], 1); }
      }
      if (open) grid(Z.filter((z) => z >= cb - 1e-6 && z <= cf + 1e-6).map((z) => [[s * (XB(z) - 0.012), y0 + 0.04, z], [s * XB(z), cen ? deckY(XB(z), z) : top(z), z]]), INNER, () => [-s, 0, 0], 1);          // panneau intérieur
    }
    /* faces avant et arrière, plancher */
    for (const [z, d] of [[z1, 1], [z0, -1]]) { const Y = flankY(z).map((y) => [y, side(z, y)]), yb = top(z) - rs, wb = side(z, yb), nx = cen || S.bow ? [4, 6, 8, 14, 20][L] : 4; for (let i = 1; i <= N1; i++) { const t = i / N1 * Math.PI / 2; Y.push([yb + rs * Math.sin(t), wb - rs * (1 - Math.cos(t))]); }          // même arrondi que l'épaule : pas de fente au coin
      const cx = S.xc && [...S.xc, 0, ...S.xc.slice().reverse().map((x) => -x)];          // creux du capot : la face s'arrête à son bord
      const P = Y.map(([y, w], k) => { const o = []; for (let i = 0; i <= (cx ? cx.length + 1 : nx); i++) { const x = !cx ? sp(-w, w, i / nx) : i ? i > cx.length ? w : clamp(-cx[i - 1], -w + 0.002, w - 0.002) : -w; o.push([x, k === Y.length - 1 ? deckY(x, z) : cx ? Math.min(y, deckY(x, z)) : y, z + d * 0.035 * (1 - (x / w) ** 2) * (k === 0 || k === Y.length - 1 ? 0 : 1)]); } return o; }); grid(P, (x, y) => (y < y0 + 0.07 ? DARK : flankCol(0.95, y, z, 1, 0, 0)), () => [0, 0, d], 1); }
    /* bas du bouclier : échancré aux deux coins (rc), pour laisser voir les pneus arrière de derrière, comme sur une vraie voiture de course */
    if (rc > 0) { const w = AR.x - AR.w / 2 - 0.03, ya = base(z0) + 0.006, yb = base(z0) - rc, n = [2, 4, 6, 8, 10][L], P = [ya, sp(ya, yb, 0.45), yb].map((y, k) => { const o = []; for (let i = 0; i <= n; i++) { const x = sp(-w, w, i / n) * (1 - 0.06 * k); o.push([x, y, z0 - 0.03 * (1 - (x / w) ** 2) + 0.03 * k * k * 0.25]); } return o; }); grid(P, (x, y) => (y < y0 + 0.07 ? DARK : flankCol(0.95, y, z0, 1, 0, 0)), () => [0, 0, -1], 1);
      for (const s of [1, -1]) grid(P.map((r) => { const p = r[s > 0 ? n : 0]; return [p, [p[0] - s * 0.03, p[1], z0 + 0.3]]; }), DARK, () => [s, 0, 0], 0); }
    const za = ZR + AR.ra, zc = ZF - AF.ra, xi = S.xi || 0.52;
    const zf = Math.min(z0 + 0.5, ZR); box(2 * xi, 0.03, z1 - zf - 0.05, 0, y0 + 0.015, (zf + z1 - 0.05) / 2, DARK); const xf = Math.min(0.94, wid(0) + 0.02); pair(xf - xi, 0.03, zc - za - 0.02, (xf + xi) / 2, y0 + 0.015, (za + zc) / 2, DARK);
    if (!S.sill) pair(0.05, 0.1, zc - za - 0.07, 0.955, y0, (za + zc) / 2, DARK); else pair(...S.sill, zc - za - 0.03, wid(0) + S.sill[0] / 2 - 0.03, y0 - 0.02, (za + zc) / 2, DARK);          // bas de caisse, entre les roues

    /* tronçon profilé, section par section : [z, demi-largeur, bas, haut] (nez détaché, prises d'air, capots) ; e : arrondi de la section, 2 ovale, 6 presque carré */
    const loft = (R, col, e, part) => {
      const n = [8, 12, 16, 24, 32][L], ring = ([z, w, a, b]) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n * TAU, c = Math.cos(t), q = Math.sin(t), f = (v) => Math.sign(v) * Math.abs(v) ** (2 / (e || 3)); o.push([w * f(q), (a + b) / 2 + (b - a) / 2 * f(c), z]); } return o; }, P = R.map(ring);
      for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < n; j++) { const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1], cy = (R[i][2] + R[i][3] + R[i + 1][2] + R[i + 1][3]) / 4, h = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - cy, 0], k = typeof col === 'function' ? col((a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2]) / 2) : col; tri(a, b, c, k, h, 1); tri(a, c, d, k, h, 1); }
      for (const [r, q, d] of [[R[0], P[0], -1], [R[R.length - 1], P[P.length - 1], 1]]) { const m = [0, (r[2] + r[3]) / 2, r[0]]; for (let j = 0; j < n; j++) tri(m, q[j], q[j + 1], typeof col === 'function' ? col(q[j][0], q[j][1], r[0]) : col, [0, 0, d], 1); }
    };

    /* ---------- la cabine : montants, pavillon, vitres ---------- */
    const xb = S.xb, xr = S.xr, xbR = XB(cb), xrR = XR(rb), yr = S.yr, yrR = YR(rb), yA = deckY(xb, cf), yC = deckY(xbR, cb), mB = sp(rb, rf, 0.42), mb = sp(mB, cb, 0.18), belt = (z) => (cen ? deckY(XB(z), z) : top(z)) + 0.004;
    const roofY = (x, z) => YR(z) + (S.crown || 0.045) * (1 - (x / XR(z)) ** 2) * (0.5 + 0.5 * Math.sin(Math.PI * clamp((z - rb) / (rf - rb), 0, 1)));
    if (!spy) { const R = [1, 2, 4, 6, 9][L], C = [2, 4, 6, 8, 12][L], P = []; for (let i = 0; i <= R; i++) { const z = sp(rb, rf, i / R), o = []; for (let j = 0; j <= C; j++) { const x = sp(-XR(z), XR(z), j / C); o.push([x, roofY(x, z), z]); } P.push(o); } grid(P, (x, y, z) => paint(x, y + 1, z, 0, 1, 0), () => [0, 1, 0], 1);
      if (open) grid(P.map((r) => r.map((p) => [p[0] * 0.97, p[1] - 0.03, p[2]])), INNER, () => [0, -1, 0], 1); }
    const nW = [1, 2, 4, 6, 8][L], hood = (x, z, y) => (cen ? deckY(x, z) - 0.006 : y);
    { const P = [], bow = S.wbow || 0.05; for (let i = 0; i <= nW; i++) { const u = i / nW * 2 - 1, k = 1 - u * u, x = (xb - 0.02) * u, z = cf + bow * k * 1.6; const b = [x, hood(x, z, yA + 0.012 * k), z], t = [xr * u, roofY(xr * u, rf) - 0.004, rf + bow * k * 0.4]; P.push([b, spy ? [0, 1, 2].map((i) => sp(b[i], t[i], spy)) : t]); } grid(P, GLASS, () => [0, 0.6, 1], 1);
      if (spy) { if (L) for (let i = 0; i < nW; i++) CarFinish.bar(B, P[i][1], P[i + 1][1], 0.016, DARK); if (open) grid(P, GLASS, () => [0, 0.2, -1], 1); else grid([[[-xb, yA - 0.03, cf], [xb, yA - 0.03, cf]], [[-XB(cb), yC - 0.03, cb], [XB(cb), yC - 0.03, cb]]], BLACK, () => [0, 1, 0], 1); } }          // barquette : saute-vent bordé ; poste de pilotage bouché quand on ne le détaille pas
    /* lunette : droite, ou bombée (arch) ; bg : la partie vitrée, le reste à la couleur de la caisse */
    const arch = S.arch || 0, bg = S.bg || [0, 1], back = (t) => [sp(xbR, xrR, t), sp(yC, yrR, t) + arch * 4 * t * (1 - t), sp(cb, rb, t)];
    const T = [...new Set([0, bg[0], bg[1], 1])], nT = arch ? [2, 3, 6, 9, 14][L] : 1; for (let i = 1; i < nT; i++) { const t = i / nT; if (T.every((q) => Math.abs(q - t) > 0.04)) T.push(t); } T.sort((a, b) => a - b);
    if (!spy) { const P = []; const n1 = Math.max(1, Math.ceil(nW / 3)), n2 = Math.max(1, nW - 2 * n1), solid = T.length > 2 && L > 0, cols = solid ? 2 * n1 + n2 : nW;          // lunette en partie pleine : des colonnes au bord de la bande (|x| = 0,33)
      for (let i = 0; i <= cols; i++) { P.push(T.map((t) => { const [bx, by, bz] = back(t), hx = bx - 0.02 * (1 - t), x = !solid ? hx * (i / cols * 2 - 1) : i <= n1 ? sp(-hx, -0.33, i / n1) : i <= n1 + n2 ? sp(-0.33, 0.33, (i - n1) / n2) : sp(0.33, hx, (i - n1 - n2) / n1), u = x / hx, k = 1 - u * u, ze = bz - 0.03 * k * sp(1.6, 0.4, t); return [x, t === 1 ? roofY(xrR * u, rb) - 0.004 : t === 0 ? hood(x, ze, by + 0.012 * k) : by + 0.03 * k * t, ze]; })); }
      grid(P, (x, y, z) => { const t = (z - cb) / (rb - cb); return t > bg[0] - 0.08 * (T.length < 3 || !bg[0]) && t < bg[1] ? GLASS : paint(x, y + 1, z, 0, 1, 0); }, () => [0, 0.6, -1], 1); }
    const post = (a, b, r, col) => { r *= S.pr || 1; if (L < 1) { CarFinish.bar(B, a, b, r * 1.7, col); return; } tube([a, b], r, col, L >= 3 ? 8 : 5, 1, 1); };
    if (!spy) for (const s of [1, -1]) {
      post([s * xb, yA - 0.02, cf], [s * xr, yr, rf], 0.03, body); if (T.length < 3 || L < 1) for (let i = 0; i + 1 < T.length; i++) { const a = back(T[i]), b = back(T[i + 1]); post([s * a[0], a[1] - (i ? 0 : 0.02), a[2]], [s * b[0], b[1], b[2]], 0.036, body); }
      else tube(T.map((t) => { const a = back(t); return [s * a[0], a[1] - (t ? 0 : 0.02), a[2]]; }), 0.036 * (S.pr || 1), body, L >= 3 ? 8 : 5, T.length - 1, 1);
      if (L >= 1) { if (S.yrR) tube([0, 0.33, 0.67, 1].map((t) => { const z = sp(rf, rb, t); return [s * XR(z), YR(z), z]; }), 0.03 * (S.pr || 1), body, L >= 3 ? 8 : 5, 0, 1); else post([s * xr, yr, rf], [s * xr, yr, rb], 0.03, body); } else grid([[[s * xrR, yrR, rb], [s * xrR, yrR - 0.04, rb]], [[s * xr, yr, rf], [s * xr, yr - 0.04, rf]]], body, () => [s, 0, 0], 1);
      /* flanc de la cabine : ouverture de portière, montant milieu, custode */
      const P = [s * xb, belt(cf), cf - 0.02], Q = [s * xr, yr, rf], top2 = [s * XR(mB), YR(mB), mB], mid = [s * XB(mb), belt(mb), mb];
      if (!open || S.win) { tri(P, Q, top2, GLASS, [s, 0.1, 0], 1); tri(P, top2, mid, GLASS, [s, 0.1, 0], 1); }
      post([mid[0], mid[1] - 0.02, mb], top2, 0.032, body);
      /* la ceinture de vitres ondule avec les ailes : la vitre descend jusqu'à elle */
      const hem = (a, b, col) => { if (!cen || !L) return; const n = [0, 3, 4, 7, 10][L], R = []; for (let i = 0; i <= n; i++) { const t = i / n, z = sp(a[2], b[2], t), y = sp(a[1], b[1], t); R.push([[s * XB(z), Math.min(y, belt(z)) - 0.004, z], [sp(a[0], b[0], t), y, z]]); } grid(R, col, () => [s, 0.1, 0], 1); };
      if (!open || S.win) hem(P, mid, GLASS); hem(mid, [s * xbR, belt(cb), cb], S.q[0] >= 1 ? body : (x, y, z) => ((z - cb) / (mb - cb) < S.q[0] ? body : GLASS));
      /* custode : du montant milieu à la lunette ; sa partie arrière est pleine (q[0] en bas, q[1] en haut) */
      const q = S.q, n = T.length - 1, rows = T.map((t) => { const e = back(t), m = [sp(mid[0], top2[0], t), sp(mid[1], top2[1], t), sp(mb, mB, t)], f = sp(q[0], q[1], t), c = [sp(s * e[0], m[0], f), sp(e[1], m[1], f), sp(e[2], m[2], f)]; return q[0] >= 1 ? [m, [s * e[0], e[1], e[2]]] : q[0] <= 0 ? [m, [s * e[0], e[1], e[2]]] : [m, c, [s * e[0], e[1], e[2]]]; });
      rows[0][rows[0].length - 1][1] = belt(cb); if (n) for (let i = 0; i < n; i++) for (let j = 0; j + 1 < rows[i].length; j++) { const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j + 1], d = rows[i][j + 1], col = q[0] >= 1 || j > 0 ? body : GLASS; tri(a, b, c, col, [s, 0.1, 0], 1); tri(a, c, d, col, [s, 0.1, 0], 1); }
    }
    if (L >= 1 && !S.win) {          // filet côté pilote (à gauche), contre l'ouverture de la portière
      const n = L >= 3 ? 7 : 4, P = (z, k) => [sp(xb, xr, k) - 0.02, sp(yA, yr, k), z], w = L >= 3 ? 0.016 : 0.02;
      for (let i = 0; i <= n; i++) { const u = i / n, za = sp(mB + 0.03, 0.1, u); CarFinish.bar(B, P(za - 0.03, 0.08), P(za - 0.03 - 0.02 * u, 0.9), w, DARK); }
      for (const k of L >= 3 ? [0.08, 0.35, 0.62, 0.9] : [0.35, 0.75]) CarFinish.bar(B, P(mB, k), P(0.08, k), w, DARK);
    }

    /* ---------- roues ---------- */
    if (S.rolling !== false) AX.forEach((a, n) => [1, -1].forEach((s, i) => {
      WHEEL_LOG.push({ x: s * (a.x + a.w / 2 - 0.01), y: a.r, z: a.z, r: a.r * 0.515, xi: s * (a.x - a.w / 2), gx: S.fan ? undefined : s * (a.x + a.w / 2 - 0.082) });          // gx : le disque de frein, derrière les rayons (jante fermée : on ne le voit pas)
      if (CarLOD.park && CarLOD.park.off === n * 2 + i) { bareHub(s, a); return; }
      wheel(B, s, a.x, a.r, a.z, a.w, hub, L, a.r, S.spk, S.fan); CarFinish.tyreBand(B, s * (a.x + a.w / 2), a.r, a.z);
    }));
    /* moyeu nu : disque, étrier, goujons (roue démontée au garage) */
    function bareHub(s, { x: WX, r: WR, z }) {
      const dx = WX - 0.79;
      const c = (r, h, x, y, dz, col, n) => B.addGeo(new THREE.CylinderGeometry(r, r, h, n || 28).rotateZ(Math.PI / 2), M.makeTranslation(s * (x + dx), WR + y, z + dz), () => col, 0);
      c(0.17, 0.028, 0.74, 0, 0, STEEL, 40); c(0.062, 0.16, 0.78, 0, 0, GUN, 24); c(0.1, 0.05, 0.71, 0, 0, GUN, 24);
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c(0.009, 0.06, 0.88, Math.cos(a) * 0.04, Math.sin(a) * 0.04, CHROME, 8); }
      box(0.1, 0.2, 0.09, s * (0.74 + dx), WR + 0.05, z - 0.14, YEL); tube([[s * (0.55 + dx), WR - 0.1, z], [s * (0.72 + dx), WR - 0.09, z]], 0.02, GUN, 8, 1); tube([[s * (0.55 + dx), WR + 0.12, z], [s * (0.72 + dx), WR + 0.1, z]], 0.02, GUN, 8, 1); tube([[s * 0.56, WR + 0.07, z - 0.02], [s * 0.6, WR + 0.33, z - 0.02]], 0.045, YEL, 10, 1);
    }

    /* ---------- avant : lame, calandre, phares ; arrière : feux, pare-chocs, échappements, becquet ---------- */
    const face = (x, y) => { let a = z1 - 1.3, b = z1; if (y <= (cen ? Math.min(deckY(x, z1), top(z1)) : top(z1)) + 0.02) return S.front ? z1 + 0.035 * (1 - Math.min(1, x / side(z1, y)) ** 2) : z1 + 0.028 * (1 - (x / wid(z1)) ** 2) - 0.012; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (deckY(x, m) > y) a = m; else b = m; } return a; };          // z de la tôle à cette hauteur
    const bar = (a, b, t, col, part) => CarFinish.bar(B, a, b, t, col, part), cyl = (r, l, x, y, z, col, axis, seg, r2) => { const g = new THREE.CylinderGeometry(r2 || r, r, l, seg || (L >= 3 ? 16 : 8)); if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2); B.addGeo(g, M.makeTranslation(x, y, z), () => col, 0); };
    const K = { B, L, lv, S, loft, body, acc, paint, box, pair, tube, grid, tri, bar, cyl, sp, side, top, deckY, face, roofY, belt, back, T, XB, XR, YR, wid, z0, z1, y0, cb, rb, rf, cf, mB, mb, yA, yC, AF, AR, C: { DARK, GLASS, BLACK, CHROME, STEEL, GUN, LITE, TAIL, INNER, YEL, SEAT } };
    if (S.front) S.front(K); else {
      box(1.74, 0.028, 0.34, 0, 0.13, z1 - 0.06, DARK, 2); box(1.62, 0.1, 0.05, 0, 0.18, z1 - 0.12, DARK, 2);
      if (L >= 2) for (const s of [0.55, -0.55]) CarFinish.bar(B, [s, 0.33, z1 + 0.03], [s, 0.145, z1 + 0.085], 0.014, CHROME, 2);
      const [gw, gh, gy] = S.grille; box(gw, gh, 0.03, 0, gy, z1 + 0.03, BLACK);
      if (L >= 2) { const n = Math.round(gh / 0.036); for (let i = 0; i < n; i++) box(gw - 0.03, 0.007, 0.012, 0, gy - gh / 2 + 0.02 + i * (gh - 0.04) / Math.max(1, n - 1), z1 + 0.05, GUN); }
      for (const s of [1, -1]) {
        const [lx, ly, lh, lw] = S.lamp, zl = face(lx, ly), tl = ly > top(z1) + 0.02 ? -0.62 : -0.08, G = new THREE.Matrix4().makeRotationX(tl).premultiply(M.makeTranslation(s * lx, ly, zl - 0.005)), R = new THREE.Matrix4();
        const put = (g, x, y, z, col) => B.addGeo(g, R.makeTranslation(x, y, z).premultiply(G), () => col, 0);
        put(new THREE.BoxGeometry(lw, lh, 0.06), 0, 0, 0, BLACK);
        if (L < 2) { put(new THREE.BoxGeometry(lw * 0.8, lh * 0.6, 0.02), 0, 0, 0.035, LITE); continue; }
        const r = Math.min(lh * 0.36, lw * 0.2), seg = L >= 3 ? 18 : 10;
        for (const x of [-lw * 0.23, lw * 0.23]) { put(new THREE.CylinderGeometry(r * 1.18, r * 1.18, 0.024, seg).rotateX(Math.PI / 2), x, 0, 0.034, CHROME); put(new THREE.CylinderGeometry(r * 0.72, r * 0.98, 0.014, seg).rotateX(Math.PI / 2), x, 0, 0.046, GUN); put(new THREE.SphereGeometry(r * 0.6, seg, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.45, 1).rotateX(Math.PI / 2), x, 0, 0.05, LITE); }
        put(new THREE.BoxGeometry(lw + 0.016, 0.01, 0.075), 0, lh / 2, 0.002, DARK); put(new THREE.BoxGeometry(lw + 0.016, 0.01, 0.075), 0, -lh / 2, 0.002, DARK);
      }
    }
    if (S.rear) S.rear(K); else {
      const yt = top(z0) - 0.17;
      if (S.tail === 'line') { box(1.48, 0.12, 0.03, 0, yt, z0 - 0.025, BLACK); pair(0.52, 0.05, 0.02, 0.44, yt, z0 - 0.045, TAIL); }
      else { const w = S.tail === 'wide' ? 0.44 : 0.24, h = S.tail === 'wide' ? 0.12 : 0.2, x = S.tail === 'wide' ? 0.54 : 0.64; pair(w + 0.03, h + 0.03, 0.03, x, yt, z0 - 0.02, BLACK); if (L >= 2) { const n = S.tail === 'wide' ? 3 : 1; for (let i = 0; i < n; i++) pair((w - 0.02 * (n - 1)) / n, h, 0.02, x + (i - (n - 1) / 2) * (w + 0.02) / n, yt, z0 - 0.036, TAIL); } else pair(w, h, 0.02, x, yt, z0 - 0.036, TAIL); box(S.tail === 'wide' ? 0.56 : 0.94, 0.1, 0.02, 0, yt, z0 - 0.035, DARK); }
      box(1.7, 0.02, 0.02, 0, yt - 0.14, z0 - 0.03, DARK); if (L >= 1) for (let k = -2; k <= 2; k++) box(0.016, 0.1, 0.26, k * 0.26, base(z0) - rc - 0.04, z0 + 0.15, DARK);
      for (const s of [1, -1]) B.addGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.16, L >= 3 ? 16 : 7).rotateZ(Math.PI / 2), M.makeTranslation(s * 0.93, 0.235, -0.62), () => STEEL, 0);          // sorties d'échappement dans les bas de caisse
      const wg = lv.wing | 0, yd = top(z0 + 0.06);
      if (wg === 0) { const h = 0.2; B.addGeo(new THREE.BoxGeometry(1.6, h, 0.016, L >= 3 ? 8 : 1, 1, 1).rotateX(-0.34), M.makeTranslation(0, yd + h * 0.42, z0 + 0.02), () => acc, 0, 1); if (L >= 1) for (const x of [-0.62, -0.21, 0.21, 0.62]) CarFinish.bar(B, [x, yd - 0.02, z0 + 0.2], [x, yd + 0.13, z0 + 0.03], 0.016, DARK, 1); pair(0.016, 0.17, 0.2, 0.8, yd + 0.05, z0 + 0.09, acc, 1); }
      else if (wg !== 3) { const wy = wg === 1 ? 1.08 : 1.36; CarFinish.wing(B, 1.72, 0.34, 0.045, 0, wy, z0 + 0.2, 0.12, acc, 1); pair(0.025, 0.2, 0.4, 0.87, wy - 0.02, z0 + 0.2, DARK, 1); pair(0.04, wy - yd + 0.05, 0.12, 0.5, (wy + yd) / 2 - 0.02, z0 + 0.26, DARK, 1); }
    }

    /* ---------- détails de la tôle ---------- */
    if (!S.bare) for (const s of [1, -1]) {          // rétroviseurs sur leur pied
      const zm = cf - (S.zm || 0.16), xm = S.xm || 0.965, ym = belt(zm) + (S.ym || 0.09), g = new THREE.SphereGeometry(0.1, L >= 3 ? 14 : 6, L >= 3 ? 10 : 4).scale(1, 0.66, 0.62), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) if (q.getZ(i) < -0.03) q.setZ(i, -0.03); g.computeVertexNormals();          // coque plate derrière : la glace est posée dessus (avant : une plaque grise dans le vide, 3 cm derrière)
      B.addGeo(g, M.makeTranslation(s * xm, ym, zm), () => body, 0, s > 0 ? 3 : 4); CarFinish.bar(B, [s * (XB(zm) + 0.01), belt(zm) - 0.02, zm + 0.02], [s * (xm - 0.035), ym - 0.03, zm], 0.03, DARK, s > 0 ? 3 : 4); if (L >= 2) box(0.125, 0.078, 0.008, s * xm, ym, zm - 0.031, CHROME, s > 0 ? 3 : 4);
    }
    if (L >= 2) {
      const w = L >= 3 ? 0.009 : 0.013, on = (z, y) => side(z, y) + 0.002;
      for (const s of [1, -1]) {
        /* joints de portière et poignée */
        const zA = S.zd || 0.92, yl = y0 + 0.09, ym = sp(yl, top(0), 0.48), yh = top(0) - 0.155, zB = mb - 0.02, seam = (pts) => { for (let i = 0; i + 1 < pts.length; i++) CarFinish.bar(B, [s * on(pts[i][0], pts[i][1]), pts[i][1], pts[i][0]], [s * on(pts[i + 1][0], pts[i + 1][1]), pts[i + 1][1], pts[i + 1][0]], w, BLACK); };
        seam([[zA, top(zA) - 0.03], [zA + 0.03, ym], [zA - 0.02, yl], [zB + 0.06, yl], [zB, ym], [zB + 0.01, top(zB) - 0.03]]);
        if (!S.hd) box(0.016, 0.026, 0.15, s * (on(zB + 0.17, yh) + 0.004), yh, zB + 0.17, DARK);
        if (S.trim) continue;
        /* joints du capot et de la malle, attaches */
        const run = (za, zb, x, n) => { for (let i = 0; i < n; i++) { const a = sp(za, zb, i / n), b = sp(za, zb, (i + 1) / n), xa = typeof x === 'function' ? x(a) : x, xc = typeof x === 'function' ? x(b) : x; CarFinish.bar(B, [s * xa, deckY(xa, a) + 0.002, a], [s * xc, deckY(xc, b) + 0.002, b], w, BLACK); } };
        run(cf + 0.05, z1 - 0.3, (z) => sp(0.72, 0.6, (z - cf) / (z1 - cf)), 5); run(cb - 0.04, z0 + 0.12, 0.68, 3);
        for (const [x, z] of [[0.45, z1 - 0.34], [0.2, z1 - 0.34], [0.4, z0 + 0.34]]) B.addGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 8), M.makeTranslation(s * x, deckY(x, z) + 0.006, z), () => CHROME, 0);
        /* sorties d'air du capot et volets de toit */
        for (let k = 0; k < 3; k++) { const z = 1.35 + k * 0.09; box(0.3, 0.014, 0.03, s * 0.46, deckY(0.46, z) + 0.005, z, BLACK, 0, 0.12); }
        box(0.36, 0.01, 0.22, s * 0.24, roofY(0.24, rb + 0.24) + 0.004, rb + 0.24, DARK); box(0.014, 0.03, rf - rb - 0.2, s * (xr - 0.09), roofY(xr - 0.09, (rf + rb) / 2) + 0.006, (rf + rb) / 2, DARK);
      }
      /* entourage des vitres : joint noir le long de la ceinture, bandeau pare-soleil en haut du pare-brise, coupe-circuit et crochet au pied du pare-brise */
      if (!S.bare) {
        const nb = cen ? [0, 0, 4, 10, 14][L] : [0, 0, 3, 8, 12][L]; if (!spy) for (const s of [1, -1]) for (let i = 0; i < nb; i++) { const p = (t) => { const z = sp(cf - 0.04, cb + 0.04, t); return [s * (XB(z) + 0.006), belt(z) - 0.002, z]; }; CarFinish.bar(B, p(i / nb), p((i + 1) / nb), 0.022, BLACK); }
        if (!spy) { const P = [], bow = S.wbow || 0.05; for (let i = 0; i <= nW; i++) { const u = i / nW * 2 - 1, k = 1 - u * u, a = [(xb - 0.02) * u, hood((xb - 0.02) * u, cf + bow * k * 1.6, yA + 0.012 * k), cf + bow * k * 1.6], b = [xr * u, roofY(xr * u, rf) - 0.004, rf + bow * k * 0.4]; P.push([0.86, 0.99].map((t) => [sp(a[0], b[0], t), sp(a[1], b[1], t) + 0.006, sp(a[2], b[2], t) + 0.006])); } grid(P, S.shade || BLACK, () => [0, 0.6, 1], 0); }
        if (L >= 3) for (const [x, c] of [[-0.62, BELT], [-0.54, SCREEN]]) { const z = cf + 0.05, y = deckY(-x, z) + 0.006; box(0.055, 0.006, 0.055, x, y, z, c, 0, 0, c === SCREEN ? 0.78 : 0); box(0.012, 0.008, 0.034, x, y + 0.001, z, CHROME); }
        /* joints des boucliers avant et arrière */
        if (!S.bump) for (const s of [1, -1]) for (const [z, d] of [[ZF + AF.ra + 0.07, 0.04], [ZR - AR.ra - 0.07, -0.04]]) { if (z > z1 - 0.1 || z < z0 + 0.1) continue; const Y = [0.12, 0.5, 0.95].map((t) => sp(base(z), top(z) - rs, t)); for (let i = 0; i < 2; i++) CarFinish.bar(B, [s * on(z + d * i, Y[i]), Y[i], z + d * i], [s * on(z + d * (i + 1), Y[i + 1]), Y[i + 1], z + d * (i + 1)], w, BLACK); }
      }
      /* filet clair ou foncé au bord des bandes de la livrée d'origine : le long des flancs, puis sur le capot et la malle */
      if ((lv.pat || 'stripe') === 'stripe' && !S.bare && S.pin !== 0) {
        const lum = (body[0] + body[1] + body[2] + acc[0] + acc[1] + acc[2]) / 6, pc = lum > 0.52 ? [0.06, 0.065, 0.08] : [0.93, 0.93, 0.9], n = L >= 3 ? 30 : 16, ok = (z, y) => AX.every((a) => (z - a.z) ** 2 + (y - a.r) ** 2 > (a.ra + 0.03) ** 2);
        for (const s of [1, -1]) { let P = []; const end = () => { if (P.length > 3) grid(P, pc, () => [s, 0, 0], 0); P = []; }; for (let i = 0; i <= n; i++) { const z = sp(z0 + 0.06, z1 - 0.06, i / n), y = S.mid - 0.012 - Math.max(0, S.mid - (top(z) - rs - 0.01)); if (!ok(z, y)) { end(); continue; } P.push([-0.008, 0.008].map((d) => [s * (side(z, y + d) + 0.0045), y + d, z])); } end();
          for (const [a, b] of [[cf + (S.wbow || 0.05) * 1.6 + 0.03, z1 - 0.02], [z0 + 0.02, cb - 0.05]]) if (b - a > 0.2 && !(S.xc && a > 0)) { const R = []; for (let i = 0; i <= 14; i++) { const z = sp(a, b, i / 14); R.push([-0.008, 0.008].map((d) => [s * (0.33 + d), deckY(0.33 + d, z) + 0.0045, z])); } grid(R, pc, () => [0, 1, 0], 0); } }
      }
      if (S.trim) S.trim(K); else CarFinish.bar(B, [-0.6, deckY(0.6, z1 - 0.3) + 0.002, z1 - 0.3], [0.6, deckY(0.6, z1 - 0.3) + 0.002, z1 - 0.3], w, BLACK);
      /* essuie-glaces : un bras et sa raclette couchés au bas du pare-brise */
      const scr = (x, k) => [sp(xb, xr, k) * x, sp(yA, yr, k) + 0.03, sp(cf, rf, k) + sp(1.6, 0.4, k) * (S.wbow || 0.05) * (1 - x * x) + 0.018];
      if (!S.bare && !spy) for (const x of [0.42, -0.2]) { const a = scr(x, 0.02), m = scr(x + 0.2, 0.075), e0 = scr(x + 0.03, 0.045), e1 = scr(x + 0.46, 0.075); const tg = x > 0 ? 5 : 6; CarFinish.bar(B, a, m, 0.018, BLACK, tg); CarFinish.bar(B, e0, e1, 0.013, BLACK, tg); B.addGeo(new THREE.CylinderGeometry(0.02, 0.024, 0.03, 8), M.makeTranslation(a[0], a[1], a[2]), () => BLACK, 0); (WIPE_LOG = WIPE_LOG || []).push([tg, a, e1, scr(x, 0.5)]); }          // pièces 5 et 6 : elles balaient sous la pluie
      if (!S.win && !S.bare) CarFinish.bar(B, scr(0, 0.03), scr(0, 0.985), 0.012, DARK);          // renfort du pare-brise (un seul : ceux des côtés barraient la vue du pilote)
      if (!S.win) CarFinish.bar(B, [0.3, yr + 0.03, rb + 0.06], [0.3, yr + 0.3, rb], 0.008, BLACK);          // antenne radio
    }

    if (L >= 3) CABIN_LOG = { cf, rf, xb, xr, yA, yr, z1 };
    const hs = S.head || [0.34, 1.05, -0.35]; let vif = false;          // casque du pilote ; vif : le vrai corps est assis
    /* ---------- habitacle (visible à travers les vitres transparentes) ---------- */
    if (open) {
      /* repères : hs, casque ; ys, assise ; Y : hauteurs du siège et du pilote, étirées entre l'assise et le casque ; J : du plancher à la ceinture de vitres */
      const px = hs[0], pz = hs[2] - 0.07, J = (y) => sp(y0 + 0.04, yA, (y - 0.24) / 0.7), low = hs[1] < 0.9, ys = low ? y0 + 0.04 : Math.max(S.seat || J(0.36), hs[1] - 0.82), kY = (hs[1] - ys) / 0.69, Y = (y) => ys + (y - 0.36) * kY, yw = Math.max(Math.min(Y(0.86), yA + 0.02), ys + 0.455), yd = yA - 0.075, xd = 2 * XB(cf - 0.2) - 0.08, hp = yA - y0 - 0.12, yj = ys + 0.155, dz0 = Math.max(0.09, Math.sqrt(Math.max(0, 0.667 ** 2 - (hs[1] - yj) ** 2))), zh0 = hs[2] + dz0, yh0 = hs[1] - Math.sqrt(0.68 ** 2 - Math.min(0.6, dz0) ** 2), al = Math.atan2(dz0, hs[1] - yj), yf = low ? y0 + 0.08 : Math.max(y0 + 0.14, ys - 0.3), zw = low ? Math.min(Math.max(pz + (S.reach || 0.68), zh0 + 0.05), cf - 0.32) : Math.max(pz + (S.reach || 0.68), zh0 + 0.16);          // yj, zh0 : le bassin ; al : plus la voiture est basse, plus le pilote et son dossier sont couchés ; yf, zf : les pieds, sous le capot ; low : prototype, assis sur le plancher ; S.nez : nez séparé et relevé, les pieds y tiennent
      let zf = zh0 + Math.sqrt(Math.max(0.36, 0.79 ** 2 - (yj - yf) ** 2)); while (!S.nez && zf > zh0 + 0.5 && deckY(px + (low ? 0.05 : 0.12), zf + 0.12) < yf + (low ? 0.17 : 0.25)) zf -= 0.03;
      box(xb * 2 - 0.02, hp, 0.02, 0, y0 + 0.04 + hp / 2, cf - 0.02, INNER); box(xbR * 2 - 0.02, hp, 0.02, 0, y0 + 0.08 + hp / 2, Math.max(cb + 0.06, S.wall || -9), INNER); box(0.26, 0.2 * hp / 0.62, cf - cb - 0.2, Math.min(0, px - 0.31), y0 + 0.13, (cf + cb) / 2, INNER);
      grid([[[-xb, y0 + 0.05, cb + 0.05], [xb, y0 + 0.05, cb + 0.05]], [[-xb, y0 + 0.05, cf - 0.02], [xb, y0 + 0.05, cf - 0.02]]], INNER, () => [0, 1, 0], 0);          // le plancher
      { const z0c = Math.max(cb + 0.07, S.wall || -9), z1c = ZR + AR.ra + 0.02, xo = XB(z0c) - 0.02, xn = AR.x - AR.w / 2 - 0.05, h = Math.min(AR.r + AR.ra + 0.02, yC - 0.02) - y0 - 0.05; if (z1c > z0c && xo > xn && AR.r > 0.2) for (const s of [1, -1]) box(xo - xn, h, z1c - z0c, s * (xo + xn) / 2, y0 + 0.05 + h / 2, (z0c + z1c) / 2, INNER); }          // les roues arrière restent hors de l'habitacle
      /* caisson des jambes : deux flancs depuis le siège, un dessus sous la planche de bord, un fond ; sans lui, on les verrait par les passages de roues */
      const caisson = (zd) => { const zp = zf + 0.16, zs = zh0 + 0.12, yb = y0 + 0.05, ya = low ? yj + 0.18 : ys + 0.19, yh = Math.max(yb + 0.1, Math.min(yf + 0.32, zp > cf && !S.nez ? deckY(px + 0.2, zp) - 0.02 : 9)), zm = zf - 0.1, ym = zm > cf && !S.nez ? Math.min(ya, deckY(px + 0.2, zm) - 0.02) : ya, h = (z) => (z < zm ? sp(ya, ym, clamp((z - zs) / (zm - zs), 0, 1)) : sp(ym, yh, (z - zm) / (zp - zm))), w = 0.25;
        for (const s of [1, -1]) grid([zs, zm, zp].map((z) => [[px + s * w, yb, z], [px + s * w, h(z), z]]), INNER, () => [s, 0, 0], 0); { const Z = [zd, zm, zp].filter((z, i) => i ? z > zd : z < zp); if (Z.length > 1) grid(Z.map((z) => [[px - w, h(z), z], [px + w, h(z), z]]), INNER, () => [0, 1, 0], 0); } grid([[[px - w, yb, zp], [px + w, yb, zp]], [[px - w, yh, zp], [px + w, yh, zp]]], INNER, () => [0, 0, 1], 0); };
      if (ys > J(0.36) + 0.1) box(0.44, ys - y0 - 0.06, 0.4, px, (ys + y0) / 2, zh0 - 0.04, INNER);
      /* planche de bord, écran, volant */
      const dl = Math.max(low ? 0.16 : 0.28, cf - 0.06 - (zw + 0.2)); box(xd, 0.12, dl + 0.065, 0, yd, cf + 0.005 - (dl + 0.065) / 2, SEAT); const zd = cf - 0.06 - dl; caisson(zd); box(0.46, 0.14, 0.1, px, yd + 0.04, zd + 0.01, BLACK); box(0.3, 0.1, 0.01, px, yd + 0.045, zd - 0.045, SCREEN); box(0.24, 0.16, 0.04, px - 0.42, yd - 0.1, zd - 0.01, BLACK); for (let i = 0; i < 6; i++) box(0.018, 0.018, 0.03, px - 0.49 + (i % 3) * 0.07, yd - 0.07 - (i > 2 ? 0.06 : 0), zd - 0.04, i & 1 ? TAIL : CHROME);
      { const V = new THREE.Matrix4().makeRotationX(0.32).premultiply(M.makeTranslation(px, yw, zw)), ad = (g, col) => B.addGeo(g, V, () => col, 0); ad(new THREE.TorusGeometry(0.17, 0.017, 8, 28), SEAT); ad(new THREE.BoxGeometry(0.31, 0.03, 0.012), GUN); ad(new THREE.BoxGeometry(0.03, 0.16, 0.012).translate(0, -0.08, 0), GUN); ad(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12).rotateX(Math.PI / 2), YEL); ad(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8).rotateX(Math.PI / 2).translate(0, 0, 0.13), GUN); }
      /* baquet et harnais */
      const bx = 0.285; box(0.46, 0.08, 0.36, px, ys, zh0 - 0.07, SEAT); box(0.5, 0.6, 0.07, px, sp(yj, hs[1], 0.38) - 0.17 * Math.sin(al), sp(zh0, hs[2], 0.38) - 0.17 * Math.cos(al), SEAT, 0, -al); for (const s of [1, -1]) { box(0.05, 0.2 * kY, 0.42, px + s * bx, Y(0.44), zh0 - 0.04, SEAT); box(0.05, 0.22, 0.17, px + s * bx, sp(yj, hs[1], 0.13) - 0.09 * Math.sin(al), sp(zh0, hs[2], 0.13) - 0.09 * Math.cos(al), SEAT, 0, -al); box(0.05, 0.2, 0.2, px + s * 0.17, Y(1.08), pz - 0.14, SEAT, 0, -0.1); if (CarLOD.park) box(0.05, 0.56 * kY, 0.01, px + s * 0.08, Y(0.68), pz - 0.085, BELT, 0, -0.2); }
      if (CarLOD.park) box(0.4, 0.05, 0.02, px, Y(0.44), pz + 0.05, BELT); box(0.5, 0.22, 0.09, px, Y(1.05), pz - 0.23, SEAT);
      /* arceau : deux arceaux, longerons de toit, croix de portière et diagonale */
      const t = 0.02, mc = Math.min(mB, hs[2] - 0.22), xi = XB(mc) - 0.06, xj = xb - 0.06, xt = xr - 0.05, xu = XR(mc) - 0.05, yt2 = yr - 0.035, yu = YR(mc) - 0.035;
      if (spy) {          // barquette : un arceau derrière le casque, ses deux jambes de force, un appui-tête
        const zr = pz - 0.3, yh = hs[1] + 0.2, w = 0.19; tube([[px - w, yC - 0.06, zr], [px - w, yh - 0.1, zr], [px - w + 0.08, yh, zr], [px + w - 0.08, yh, zr], [px + w, yh - 0.1, zr], [px + w, yC - 0.06, zr]], 0.024, CAGE, 8);
        for (const s of [1, -1]) tube([[px + s * (w - 0.03), yh - 0.06, zr], [px + s * w, yC - 0.02, zr - 0.42]], 0.018, CAGE, 0, 1);
      } else { for (const s of [1, -1]) {
        tube([[s * xi, y0 + 0.04, mc], [s * xi, J(0.92), mc], [s * xu, yu, mc]], t, CAGE); tube([[s * xj, J(0.3), cf - 0.06], [s * xj, J(0.93), cf - 0.09], [s * xt, yt2, rf - 0.02], [s * xu, yu, mc]], t, CAGE); tube([[s * xu, yu, mc], [s * (xbR - 0.16), J(0.6), cb + 0.1]], t, CAGE, 0, 1);
        for (const y of s > 0 ? [0.42, 0.56, 0.7] : [0.42, 0.66]) tube([[s * xi, J(y), mc], [s * (xj + 0.02), J(y), sp(mc, cf, 0.42)], [s * xj, J(y - 0.02), cf - 0.08]], 0.017, CAGE);
      }
      tube([[-xu, yu, mc], [xu, yu, mc]], t, CAGE, 0, 1); tube([[-xu, yu, mc - 0.01], [xi, J(0.45), mc - 0.01]], 0.017, CAGE, 0, 1); tube([[-xi, J(0.86), mc], [xi, J(0.86), mc]], 0.017, CAGE, 0, 1); tube([[-xt, yt2, rf - 0.02], [xt, yt2, rf - 0.02]], t, CAGE, 0, 1); }
      tube([[px - 0.44, ys + 0.04, pz + 0.52], [px - 0.41, ys + 0.26, pz + 0.48]], 0.013, GUN, 0, 1); B.addGeo(new THREE.SphereGeometry(0.032, 10, 8), M.makeTranslation(px - 0.41, ys + 0.28, pz + 0.48), () => BLACK, 0);          // levier de vitesses
      B.addGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 14).rotateX(Math.PI / 2), M.makeTranslation(-0.42, J(0.33), pz + 0.12), () => BELT, 0);          // extincteur
      /* pilote : combinaison, bras au volant */
      if (!CarLOD.park) {
        const suit = suitCol(acc), glove = CUR_LV && CUR_LV.glv >= 0 ? rgb(CUR_LV.glv) : BLACK; B.arms = true;
        vif = Pilotes.prend(L, Object.assign({ hip: [px, yh0, zh0], wheel: [px, yw, zw, 0.17, 0.32], feet: [low ? 0.07 : 0.1, yf, zf], coude: low ? [0.15, -0.98, 0.1] : [0.5, -0.86, 0.1], genoux: 0.1, cheville: low ? -0.3 : null, head: hs, suit, trim: acc, glove, ferme: 1 }, S.pil));          // le vrai corps (06k-pilotes.js)
        if (!vif) { B.addGeo(new THREE.CapsuleGeometry(0.17, 0.26 * kY, 4, 10).scale(1.15, 1, 0.75), M.makeTranslation(px, Y(0.68), pz + 0.02), () => suit, 0);
        for (const s of [1, -1]) { tube([[px + s * 0.2, Y(0.84), pz + 0.02], [px + s * 0.27, Y(0.68), pz + 0.22], [px + s * 0.15, yw, zw - 0.02]], 0.048, suit, 8); B.addGeo(new THREE.SphereGeometry(0.05, 8, 6), M.makeTranslation(px + s * 0.155, yw + 0.01, zw - 0.01), () => glove, 0); box(0.05, 0.34 * kY, 0.01, px + s * 0.08, Y(0.72), pz + 0.155, BELT); } }
      }
    }
    if (CarLOD.park) HEAD_LOG = hs.slice(); else helmet(B, hs[0], hs[1], hs[2], vif ? 0.88 : S.hs || 1, acc);
    /* nez et poupe arrondis vus du dessus : tout ce qui dépasse des roues avance au milieu de la voiture (bow : avant, arrière, en m) */
    if (S.bow) { const zf = ZF + AF.ra + 0.02, zr = ZR - AR.ra - 0.02, P = B.p; for (let i = 0; i < P.length; i += 3) { const z = P[i + 2], f = z > zf, t = f ? (z - zf) / (z1 - zf) : (zr - z) / (zr - z0); if (t <= 0) continue; const x = P[i] / 0.95; P[i + 2] += (f ? S.bow[0] : -S.bow[1]) * (1 - x * x) * Math.min(t, 1.1) ** 1.5; } }
    if (S.after) S.after(K);
    return B.build();
  }

  /* roue : pneu aux épaules rondes, jante creuse à dix branches, écrou central (détail Haut et plus) ; cylindres simples en dessous */
  function wheel(B, s, x, y, z, w, hub, L, R0, spk, fan) {
    const f = (R0 || 0.33) / 0.33, M = new THREE.Matrix4(), S = new THREE.Matrix4();
    if (L < 2) {
      S.makeScale(w / 0.34, f, f).premultiply(M.makeTranslation(s * x, y, z)); B.addGeo(wheelG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? FLANK : TIRE), 0);
      S.makeScale((w + 0.008) / 0.36, f, f).premultiply(M.makeTranslation(s * x, y, z)); B.addGeo(rimG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? hub : DARK), 0); return;
    }
    const n = [0, 0, 16, 26, 40][L], h = w / 2, lathe = (P, col) => { const g = new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(p[0] * f, p[1])), n); if (s > 0) g.rotateZ(-Math.PI / 2); else g.rotateZ(Math.PI / 2); B.addGeo(g, M.makeTranslation(s * x, y, z), col, 0); };
    const at = (r, a) => [r, a];          // rayon, distance vers l'extérieur
    lathe([at(0.215, -h), at(0.29, -h), at(0.326, -h + 0.03), at(0.33, 0), at(0.326, h - 0.03), at(0.3, h - 0.004), at(0.225, h), at(0.212, h - 0.02)], (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? FLANK : TIRE));
    lathe([at(0.214, h - 0.02), at(0.219, h + 0.004), at(0.205, h - 0.005), at(0.193, h - 0.05), at(0.188, -h + 0.03), at(0, -h + 0.03)], (cx) => (Math.abs(cx) > x + h - 0.04 ? hub : BLACK));
    lathe([at(0, -h - 0.001), at(0.215, -h - 0.001)].reverse(), () => BLACK);
    const cyl = (r, l, dx, col, m) => B.addGeo(new THREE.CylinderGeometry(r, r, l, m).rotateZ(Math.PI / 2), M.makeTranslation(s * (x + dx), y, z), () => col, 0);
    if (fan === 2) {          // jante en tôle : voile embouti percé de trous, cinq écrous (stock-cars d'avant 2022, voitures de terre)
      const R = new THREE.Matrix4(), m = L >= 3 ? 14 : 8, put = (r, l, d, a, dx, col, q) => { const g = new THREE.CylinderGeometry(r * f, r * f, l, q).rotateZ(Math.PI / 2).translate(0, d * f, 0); R.makeRotationX(a).premultiply(M.makeTranslation(s * (x + dx), y, z)); B.addGeo(g, R, () => col, 0); };
      lathe([at(0.2, h - 0.012), at(0.185, h - 0.045), at(0.14, h - 0.055), at(0.1, h - 0.028), at(0.055, h - 0.026), at(0, h - 0.026)], () => hub);
      for (let i = 0; i < m; i++) put(L >= 3 ? 0.014 : 0.02, 0.012, 0.162, i * TAU / m, h - 0.047, BLACK, L >= 3 ? 8 : 5); for (let i = 0; i < 5; i++) put(0.013, 0.03, 0.075, i * TAU / 5, h - 0.018, i || L < 3 ? CHROME : YEL, 6); cyl(0.036 * f, 0.03, h - 0.018, GUN, L >= 3 ? 14 : 7); return;
    }
    if (fan) {          // flasque de refroidissement : un disque bombé qui cache les rayons, fendu d'ailettes
      const m = L >= 3 ? 18 : 9, R = new THREE.Matrix4(); lathe([at(0.2, h - 0.004), at(0.17, h + 0.012), at(0.07, h + 0.03), at(0, h + 0.03)], () => hub);
      for (let i = 0; i < m; i++) { const g = new THREE.BoxGeometry(0.008, 0.075 * f, L >= 3 ? 0.014 : 0.024).rotateX(0.5).translate(0, 0.14 * f, 0); R.makeRotationX(i * TAU / m).premultiply(M.makeTranslation(s * (x + h + 0.019), y, z)); B.addGeo(g, R, () => BLACK, 0); }
      cyl(0.04, 0.02, h + 0.034, GUN, L >= 3 ? 16 : 8); cyl(0.026, 0.02, h + 0.045, YEL, 6); return;
    }
    if (L >= 3) { cyl(0.158 * f, 0.022, h - 0.1, STEEL, n); cyl(0.09 * f, 0.03, h - 0.085, GUN, 16); }          // disque de frein derrière les rayons
    const k = L < 3 ? 5 : spk || 10, sw = spk && L >= 3 ? 0.36 / spk : L >= 3 ? 0.036 : 0.062, R = new THREE.Matrix4();
    for (let i = 0; i < k; i++) { const g = new THREE.BoxGeometry(0.03, 0.155 * f, sw); deform(g, (p) => { if (p.y > 0) p.x += s * 0.022; p.z *= 1 - 0.25 * (p.y / 0.155 / f + 0.5) * -1; }); g.translate(0, 0.118 * f, 0); R.makeRotationX(i * TAU / k).premultiply(M.makeTranslation(s * (x + h - 0.055), y, z)); B.addGeo(g, R, () => hub, 0); }
    cyl(0.056, 0.05, h - 0.05, hub, L >= 3 ? 16 : 8); cyl(0.032, 0.03, h - 0.018, YEL, 6);
  }
  const hubCol = (lv, acc) => (lv.rim === -1 ? acc : lv.rim != null ? rgb(lv.rim) : [0.62, 0.65, 0.7]);
  return { build, shell, wheel, SPEC, hub: (lv, accHex) => hubCol(lv, rgb(accHex)) };
})();
/* la voiture de base du jeu (Car, 05-car.js) est la stock-car */
function buildCarGeometry(bodyHex, accentHex, lv) { return StockCar.build(bodyHex, accentHex, lv); }

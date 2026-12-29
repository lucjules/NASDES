'use strict';
/* =====================================================================
   5v. LES VOITURES DE TERRE (docs/VOITURES.md) : sprint car, midget, modified et tondeuse, avec la précision de la stock-car (05t-stockcar.js)
   Avant : un pavé arrondi, un second pavé pour le nez, un plateau sur quatre piquets en guise d'arceau, un casque posé sur le capot.
   - Vrai châssis : longerons en tube, arceau, pare-chocs et barres latérales en tube, essieu avant rigide, pont arrière, barres de
     poussée, combinés, direction qui va jusqu'à la roue.
   - Carrosserie en tôle : capot, flancs échancrés, grand réservoir arrière, plancher ; le cockpit est creux et ouvert : baquet,
     harnais, volant, pilote. Moteur visible sous le capot : culasses, trompettes d'admission, collecteurs qui sortent sur les côtés.
   - Roues de terre : pavés, jante creuse à cercle vissé, flasque plein à l'arrière ; à droite, le pneu arrière est plus large.
   - Aileron de toit cambré entre deux grandes joues, porté par l'arceau ; les numéros sont sur les joues et le réservoir.
   - Tout reste dans la seule géométrie de la voiture (GeoBuilder) : aucun appel de dessin en plus. Essieux aux mêmes places qu'avant.
   ===================================================================== */
const Terre = (() => {
  const DARK = [0.07, 0.08, 0.1], TIRE = [0.05, 0.05, 0.06], FLANK = [0.1, 0.1, 0.12], CHROME = [0.82, 0.84, 0.88], STEEL = [0.72, 0.74, 0.78], GUN = [0.34, 0.34, 0.36];
  const BLACK = [0.03, 0.033, 0.04], INNER = [0.16, 0.17, 0.19], SEAT = [0.085, 0.09, 0.105], FRAME = [0.78, 0.8, 0.82], BELT = [0.72, 0.09, 0.12], SCREEN = [0.1, 0.32, 0.6], YEL = [0.86, 0.66, 0.1], LITE = [0.9, 0.95, 1], ALU = [0.62, 0.64, 0.67], BLUE = [0.14, 0.32, 0.72];
  const mix = (a, b, t) => a + (b - a) * t;

  /* ---------- outils de dessin, communs aux trois voitures ---------- */
  function kit(bodyHex, accentHex, lv, B0) {          // B0 : géométrie déjà commencée (camion monstre)
    const L = CarLOD.lv, B = B0 || new GeoBuilder(), I = new THREE.Matrix4(), M = new THREE.Matrix4(), body = rgb(bodyHex), acc = rgb(accentHex), curve = Modeles.curve;
    const hub = lv.rim === -1 ? acc : lv.rim != null ? rgb(lv.rim) : ALU, K = { B, L, body, acc, hub, lv, curve };
    K.box = (w, h, l, x, y, z, col, part, rx, ry) => { const g = new THREE.BoxGeometry(w, h, l); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); B.addGeo(g, M.makeTranslation(x, y, z), () => col, 0, part || 0); };
    K.pair = (w, h, l, x, y, z, col, part, rx) => { for (const s of [1, -1]) K.box(w, h, l, s * x, y, z, col, part, rx); };
    /* tube par des points ; en détail Bas et Moyen, une barre par tronçon */
    K.tube = (pts, r, col, part) => {
      if (L < 1 && r < 0.0145) return;          // Bas : sans les petites barres
      if (L < 2) { for (let i = 0; i + 1 < pts.length; i++) CarFinish.bar(B, pts[i], pts[i + 1], r * 1.9, col, part); return; }
      const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.22);
      B.addGeo(new THREE.TubeGeometry(c, pts.length === 2 ? 1 : (pts.length - 1) * [0, 0, 2, 3, 4][L], r, r < 0.015 ? [0, 0, 3, 3, 4][L] : r < 0.019 ? [0, 0, 4, 4, 5][L] : [0, 0, 5, 6, 7][L], false), I, () => col, 0, part || 0);
    };
    K.sym = (pts, r, col, part) => { for (const s of [1, -1]) K.tube(pts.map((p) => [s * p[0], p[1], p[2]]), r, col, part); };
    /* cylindre le long d'un axe : 'x', 'y' ou 'z' */
    K.cyl = (ax, r, h, x, y, z, col, n, r2) => { const g = new THREE.CylinderGeometry(r2 == null ? r : r2, r, h, n || [6, 8, 10, 16, 22][L]); if (ax === 'x') g.rotateZ(Math.PI / 2); else if (ax === 'z') g.rotateX(Math.PI / 2); B.addGeo(g, M.makeTranslation(x, y, z), () => col, 0); };
    const tri = (a, b, c, col, h, mask, part) => {
      const d = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d(a, b) < 1e-8 || d(b, c) < 1e-8 || d(a, c) < 1e-8) return;
      B.tri(a, b, c, col, h); const n = B.m.length; for (let k = 1; k <= 3; k++) { if (!mask) B.m[n - k] = 0; if (part) B.q[n - k] = part; }
    };
    /* nappe de points P[i][j] ; out : vers l'extérieur ; two : tôle vue des deux côtés (couleur de l'intérieur) */
    K.grid = (P, col, out, mask, part, two) => {
      for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[i].length; j++) {
        const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1], x = (a[0] + b[0] + c[0] + d[0]) / 4, y = (a[1] + b[1] + c[1] + d[1]) / 4, z = (a[2] + b[2] + c[2] + d[2]) / 4;
        const h = typeof out === 'function' ? out(x, y, z) : out, k = typeof col === 'function' ? col(x, y, z, h) : col;
        tri(a, b, c, k, h, mask, part); tri(a, c, d, k, h, mask, part);
        if (two) { const g = [-h[0], -h[1], -h[2]], e = 0.006, q = (p) => [p[0] + g[0] * e, p[1] + g[1] * e, p[2] + g[2] * e]; tri(q(a), q(b), q(c), two, g, mask, part); tri(q(a), q(c), q(d), two, g, mask, part); }
      }
    };
    /* coque fermée : sections superelliptiques le long de z. o : z [arrière, avant], w, top, bot (courbes), e (2 : ovale, 6 : carré), caps [arrière, avant] */
    K.pod = (o) => {
      const w = curve(o.w), t = curve(o.top), b = curve(o.bot), e = o.e || 3, n = o.n || [8, 10, 14, 22, 32][L], m = o.m || [4, 6, 9, 14, 22][L], [z0, z1] = o.z, P = [];
      for (let i = 0; i <= m; i++) {
        const u = i / m, z = mix(z0, z1, o.ease ? (1 - Math.cos(Math.PI * u)) / 2 : u), W = w(z), T0 = t(z), B0 = b(z), R = [];
        for (let j = 0; j <= n; j++) { const a = (j + 0.5) / n * TAU, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e); R.push([W * c * k, (T0 + B0) / 2 + (T0 - B0) / 2 * s * k, z]); }
        P.push(R);
      }
      const mid = (z) => (t(z) + b(z)) / 2;
      const col = o.paint ? (x, y, z, h) => o.paint(0.6 * x / Math.max(0.02, w(z)), (y - b(z)) / Math.max(0.02, t(z) - b(z)), z, h) : o.col;          // le motif suit la forme : bandes nettes, sans marches
      K.grid(P, col, (x, y, z) => { const hx = x / Math.max(0.02, w(z)), hy = (y - mid(z)) / Math.max(0.02, (t(z) - b(z)) / 2), l = Math.hypot(hx ** (e - 1), hy ** (e - 1)) || 1, sg = (v) => Math.sign(v) * Math.abs(v) ** (e - 1) / l; return [sg(hx), sg(hy), 0]; }, 1, o.part);
      [[P[0], z0, -1], [P[m], z1, 1]].forEach(([R, z, d], k) => { const cc = o.caps ? o.caps[k] : null; if (cc === false) return; const C = [0, mid(z), z]; for (let j = 0; j < n; j++) tri(C, R[j], R[j + 1], cc || (typeof col === 'function' ? col(R[j][0], R[j][1], z, [1, 0, 0]) : col), [0, 0, d], 1, o.part); });
      return { top: t, w };
    };
    /* peinture : le motif de la livrée sur une hauteur ramenée de 0 (bas de la tôle) à 1 (haut) ; mid : limite des deux couleurs du flanc */
    K.paint = (mid) => { const f = bodyColorFn(lv.pat || 'stripe', body, acc, DARK, -0.6, mid); return (x, y, z, h) => f(x, y, z, h[0], h[1], h[2]); };

    /* roue de terre. s : côté, x : milieu du pneu, r, w : rayon et largeur, rr : rayon de la jante, plug : flasque plein */
    K.wheel = (s, x, z, r, w, rr, plug, tr) => {          // tr : sculpture du pneu
      tr = tr || { n: 3, k: [15, 20], h: 0.022, a: 0.16 }; const h = w / 2, off = CarLOD.park && CarLOD.park.off === WHEEL_LOG.length; WHEEL_LOG.push({ x: s * (x + h - 0.01), y: r, z, r: r * 0.52, xi: s * (x - h) });
      if (off) { K.cyl('x', 0.06, 0.18, s * (x - h + 0.02), r, z, GUN); K.cyl('x', r * 0.42, 0.024, s * (x - h + 0.02), r, z, STEEL); return; }
      if (L < 2) {
        const S = new THREE.Matrix4().makeScale(w / 0.34, r / 0.33, r / 0.33).premultiply(M.makeTranslation(s * x, r, z)); B.addGeo(wheelG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? FLANK : TIRE), 0);
        S.makeScale((w + 0.01) / 0.36, rr / 0.2, rr / 0.2).premultiply(M.makeTranslation(s * x, r, z)); B.addGeo(rimG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? (cx * s > x && plug) || hub : DARK), 0); CarFinish.tyreBand(B, s * (x + h + 0.004), r, z); return;
      }
      const n = [0, 0, 16, 22, 30][L], T0 = L > 2 ? r - tr.h * 0.64 : r, lathe = (P, col) => { const g = new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(p[0], p[1])), n); g.rotateZ(s > 0 ? -Math.PI / 2 : Math.PI / 2); B.addGeo(g, M.makeTranslation(s * x, r, z), col, 0); };
      lathe([[rr + 0.012, -h], [r * 0.86, -h], [T0 - 0.012, -h + 0.035], [T0, -h + 0.07], [T0, h - 0.07], [T0 - 0.012, h - 0.035], [r * 0.86, h], [rr + 0.02, h], [rr + 0.008, h - 0.02]], (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? FLANK : TIRE));
      if (L > 2) {          // pavés, décalés d'une rangée à l'autre
        const rows = tr.n, k = tr.k[L - 3], R = new THREE.Matrix4(), bw = (w - 0.05) / rows;
        for (let j = 0; j < rows; j++) for (let i = 0; i < k; i++) { const g = new THREE.BoxGeometry(bw * (tr.w || 0.78), tr.h, TAU * r / k * (tr.l || 0.66)); g.rotateY((j & 1 ? 1 : -1) * tr.a).translate(0, r - tr.h * 0.52 - (j === 0 || j === rows - 1 ? 0.004 : 0), 0); R.makeRotationX((i + (j & 1) * 0.5) * TAU / k).premultiply(M.makeTranslation(s * (x - w / 2 + 0.025 + bw * (j + 0.5)), r, z)); B.addGeo(g, R, () => TIRE, 0); }
      }
      /* jante : cercle vissé au bord, creux profond, voile */
      const dp = plug ? 0.045 : Math.min(0.13, w * 0.36);
      lathe([[rr + 0.012, h - 0.015], [rr + 0.016, h + 0.008], [rr - 0.018, h + 0.01], [rr - 0.024, h - 0.012], [rr - 0.03, h - dp], [0, h - dp + (plug ? 0.012 : 0)]], (cx, cy, cz) => (Math.abs(cx) > x + h - 0.006 ? CHROME : plug && Math.hypot(cy - r, cz - z) < rr - 0.026 ? plug : hub));
      lathe([[0, -h + 0.015], [rr + 0.02, -h + 0.015]], () => BLACK);
      const cust = CUR_LV && ((CUR_LV.rimSt | 0) || (CUR_LV.tyre | 0));
      if (cust) rimSpokes(B, M, s * (x + h - dp + 0.03), r, z, rr * 0.86, hub);          // jante choisie au garage
      const bolts = (N, R0, dx, q, col) => { for (let i = 0; i < N; i++) { const a = i * TAU / N; K.cyl('x', q, 0.014, s * (x + h + dx), r + Math.cos(a) * R0, z + Math.sin(a) * R0, col, 4); } };
      if (L > 2) { bolts(L > 3 ? 12 : 8, rr - 0.001, 0.012, 0.0075, GUN); if (plug) bolts(5, rr * 0.72, -dp + 0.016, 0.012, CHROME); else if (!cust) for (let i = 0; i < 8; i++) { const a = i * TAU / 8; K.cyl('x', rr * 0.13, 0.006, s * (x + h - dp + 0.002), r + Math.cos(a) * rr * 0.62, z + Math.sin(a) * rr * 0.62, BLACK, 8); } }
      K.cyl('x', 0.05, 0.06, s * (x + h - dp + 0.02), r, z, GUN, L > 2 ? 14 : 8); K.cyl('x', 0.03, 0.05, s * (x + h - dp + 0.055), r, z, YEL, 6); CarFinish.tyreBand(B, s * (x + h), r, z);
    };
    /* combiné ressort-amortisseur */
    K.shock = (a, b) => { for (const s of [1, -1]) { const p = [s * a[0], a[1], a[2]], q = [s * b[0], b[1], b[2]]; K.tube([p, q], 0.013, CHROME); if (L < 1) continue; const at = (t) => [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)]; K.tube([at(0.3), at(0.92)], 0.028, YEL); if (L > 2) for (let i = 0; i < 5; i++) K.tube([at(0.34 + i * 0.12), at(0.38 + i * 0.12)], 0.036, BLUE); } };
    /* aileron cambré entre deux joues. o : x (joue), y0, y1 (bord avant, bord arrière), z0, z1 (arrière, avant), side : contour de la joue [z, bas, haut] */
    K.wing = (o, part) => {
      const n = [2, 4, 6, 10, 14][L], th = o.th || 0.05, up = [], dn = [], col = o.col || acc;
      for (let i = 0; i <= n; i++) { const u = i / n, z = mix(o.z1, o.z0, u), y = mix(o.y0, o.y1, u ** 1.35), t = th * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.1)) ** 0.8 * (u > 0.98 ? 0.2 : 1); const xs = L > 2 ? [-1, -0.56, -0.5, 0, 0.5, 0.56, 1] : [-1, 1]; up.push(xs.map((x) => [x * o.x, y + t / 2, z])); dn.push(xs.map((x) => [x * o.x, y - t / 2, z])); }
      K.grid(up, (x) => (o.band && Math.abs(Math.abs(x) - 0.53 * o.x) < 0.04 * o.x ? o.band : col), [0, 1, 0.1], 0, part); K.grid(dn, col, [0, -1, 0.1], 0, part);
      for (const e of [0, n]) K.grid([up[e], dn[e]], col, [0, 0, e ? -1 : 1], 0, part);
      if (L > 1) K.box(o.x * 2, 0.03, 0.008, 0, o.y1 + 0.02, o.z0, DARK, part);          // petite lame verticale au bord de fuite
      for (const s of [1, -1]) {
        const lo = curve(o.side.map((q) => [q[0], q[1]])), hi = curve(o.side.map((q) => [q[0], q[2]])), a = o.side[0][0], b = o.side[o.side.length - 1][0], m = [3, 4, 6, 10, 14][L], g = [];
        for (let i = 0; i <= m; i++) { const z = mix(a, b, i / m); g.push([0, 0.5, 1].map((k) => [s * (o.x + 0.012), mix(lo(z), hi(z), k), z])); }
        K.grid(g, (x, y, z) => (o.edge && y < mix(lo(z), hi(z), 0.5) && o.edge) || col, [s, 0, 0], 0, part); K.grid(g.map((r) => r.map((p) => [s * (o.x - 0.004), p[1], p[2]])), col, [-s, 0, 0], 0, part);
        if (L > 1) { const rim = (k) => K.tube(g.map((r) => [s * (o.x + 0.004), r[k][1], r[k][2]]).filter((p, i, A) => L > 2 || i % 2 === 0 || i === A.length - 1), 0.012, DARK, part); rim(0); rim(2); for (const e of [0, m]) K.tube([[s * (o.x + 0.004), g[e][0][1], g[e][0][2]], [s * (o.x + 0.004), g[e][2][1], g[e][2][2]]], 0.012, DARK, part); }
        if (L > 2) for (const k of [0.33, 0.66]) { const z = mix(a, b, k); K.box(0.012, hi(z) - lo(z) - 0.03, 0.025, s * (o.x + 0.02), (hi(z) + lo(z)) / 2, z, DARK, part); }          // raidisseurs
      }
    };
    /* pilote assis, bras au volant ; h : place du casque, wz, wy : volant */
    K.driver = (h, wy, wz, sw, low, pose) => {          // low : siège bas, sans appui-tête (tondeuse) ; pose : réglages du vrai corps (06k-pilotes.js)
      const [hx, hy, hz] = h, w = sw || 1;
      if (L > 1) {          // baquet enveloppant : coque, garnitures, oreilles, passants de harnais
        const pad = (pw, ph, pl, x, y, z, col, rx) => { const g = L > 2 ? CarFinish.rbox(pw, ph, pl, 0.03) : new THREE.BoxGeometry(pw, ph, pl); if (rx) g.rotateX(rx); B.addGeo(g, M.makeTranslation(x, y, z), () => col, 0); }, bh = low ? 0.4 : 0.62, by = hy - (low ? 0.54 : 0.4), bz = hz - (low ? 0.18 : 0.2);
        pad(0.46 * w, bh, 0.07, hx, by, bz, SEAT, -0.14); pad(0.44 * w, 0.1, 0.44, hx, hy - 0.73, hz + 0.05, SEAT); if (!low) pad(0.36, 0.28, 0.07, hx, hy, hz - 0.22, SEAT, -0.1);
        if (L > 2) { for (const s of [1, -1]) K.box(0.012, bh * 0.8, 0.012, hx + s * 0.1 * w, by, bz + 0.043, acc, 0, -0.14); K.box(0.2 * w, 0.012, 0.012, hx, by + bh * 0.4, bz + 0.043 - bh * 0.055, acc, 0, -0.14); }          // passepoil
        for (const s of [1, -1]) { pad(0.06, low ? 0.16 : 0.3, 0.26, hx + s * 0.22 * w, hy - (low ? 0.62 : 0.42), hz - 0.08, SEAT); if (!low) pad(0.055, 0.17, 0.2, hx + s * 0.2, hy + 0.01, hz - 0.1, SEAT); if (CarLOD.park && !low) K.box(0.05, 0.5, 0.01, hx + s * 0.08, hy - 0.4, hz - 0.155, BELT, 0, -0.14); }
        const V = new THREE.Matrix4().makeRotationX(0.42).premultiply(M.makeTranslation(hx, wy, wz)), ad = (g, col) => B.addGeo(g, V, () => col, 0);          // volant et colonne
        ad(new THREE.TorusGeometry(0.155, 0.015, L > 2 ? 7 : 4, L > 2 ? 22 : 10), SEAT); ad(new THREE.BoxGeometry(0.29, 0.028, 0.01), GUN); ad(new THREE.BoxGeometry(0.028, 0.15, 0.01).translate(0, -0.075, 0), GUN); ad(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 10).rotateX(Math.PI / 2), YEL); ad(new THREE.CylinderGeometry(0.016, 0.016, 0.3, 6).rotateX(Math.PI / 2).translate(0, 0, 0.15), GUN);
      }
      HEAD_LOG = [hx, hy, hz]; if (CarLOD.park) return;
      const suit = suitCol(acc), glove = CUR_LV && CUR_LV.glv >= 0 ? rgb(CUR_LV.glv) : BLACK; B.arms = true;
      K.vif = Pilotes.prend(L, Object.assign({ hip: low ? [hx, hy - 0.65, hz + 0.08] : [hx, hy - 0.66, hz + 0.09], wheel: [hx, wy, wz, 0.155, 0.42], feet: low ? [0.35, 0.42, 0.06] : [0.1, hy - 0.78, hz + 0.86], coude: low ? null : [0.68, -0.73, 0.2], head: h, suit, trim: acc, glove }, pose));          // le vrai corps (06k-pilotes.js)
      if (K.vif) { helmet(B, hx, hy, hz, 0.88, helmCol(acc)); K.box(0.18, 0.012, 0.08, hx, hy + 0.066, hz + 0.142, BLACK, 0, 0.12); } else if (L > 1) {          // buste, empiècement d'épaules, bras en deux segments, gants, harnais à boucle, collier
        const hi = L > 2, geo = (g, x, y, z, col) => B.addGeo(g, M.makeTranslation(x, y, z), typeof col === 'function' ? col : () => col, 0), trim = [suit[0] * 0.55, suit[1] * 0.55, suit[2] * 0.55], limb = (a, b, r0, r1, col) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); B.addGeo(new THREE.CylinderGeometry(r1, r0, l, hi ? 9 : 6, 1, true), new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), () => col, 0); }; K.limb = limb; K.trim = trim;
        geo(new THREE.CapsuleGeometry(0.16, 0.24, hi ? 4 : 2, hi ? 14 : 8).scale(1.15, 1, 0.75), hx, hy - 0.37, hz + 0.02, (cx, cy) => (cy > hy - 0.25 ? trim : suit));
        for (const s of [1, -1]) {
          const sh = [hx + s * 0.18, hy - 0.23, hz + 0.02], el = [hx + s * 0.26, hy - 0.42, hz + 0.17], ha = [hx + s * 0.15, wy + 0.01, wz - 0.05], ball = (p, r, col) => geo(new THREE.SphereGeometry(r, hi ? 9 : 6, hi ? 6 : 4), p[0], p[1], p[2], col);
          ball(sh, 0.072, trim); limb(sh, el, 0.06, 0.05, suit); ball(el, 0.051, suit); limb(el, ha, 0.05, 0.038, suit); ball([hx + s * 0.147, wy + 0.018, wz - 0.02], 0.046, glove); if (hi) limb([mix(el[0], ha[0], 0.78), mix(el[1], ha[1], 0.78), mix(el[2], ha[2], 0.78)], ha, 0.046, 0.046, glove);
          K.box(0.045, 0.3, 0.01, hx + s * 0.075, hy - 0.35, hz + 0.147, BELT, 0, 0.03);
        }
        K.box(0.075, 0.06, 0.02, hx, hy - 0.5, hz + 0.15, CHROME); K.cyl('y', 0.07, 0.09, hx, hy - 0.17, hz, SEAT, hi ? 12 : 7); if (hi && !low) geo(new THREE.TorusGeometry(0.115, 0.022, 6, 14, Math.PI * 1.3).rotateX(Math.PI / 2).rotateY(Math.PI * 1.15), hx, hy - 0.17, hz, GUN);
        if (hi) helmet(B, hx, hy, hz, 1, helmCol(acc)); else geo(new THREE.SphereGeometry(0.16, ...helmSeg(12, 9)), hx, hy, hz, helmTone(hx, hy, hz, 1, acc));
        K.box(0.2, 0.012, 0.09, hx, hy + 0.075, hz + 0.16, BLACK, 0, 0.12);          // visière de terre
      } else {
        const hc = helmCol(acc); K.box(0.36, 0.42, 0.24, hx, hy - 0.38, hz, suit); B.addGeo(new THREE.SphereGeometry(0.16, 6, 4), M.makeTranslation(hx, hy, hz), (cx, cy, cz, nx, ny, nz) => (nz > 0.45 && Math.abs(ny) < 0.45 ? DARK : hc), 0);
      }
    };
    /* joint de tôle sur une surface de côté */
    K.seam = (pts, x) => { if (L < 2) return; for (const s of [1, -1]) for (let i = 0; i + 1 < pts.length; i++) CarFinish.bar(B, [s * x(pts[i][0], pts[i][1]), pts[i][1], pts[i][0]], [s * x(pts[i + 1][0], pts[i + 1][1]), pts[i + 1][1], pts[i + 1][0]], 0.009, BLACK); };
    return K;
  }

  /* ---------- trains roulants : essieu avant rigide, barres de poussée, combinés, direction ; pont arrière et son disque ---------- */
  function running(K, o) {
    const { L, box, tube, sym, cyl } = K, [fx, fz, fr, fw] = o.f, [rx, rz, rr, rw] = o.r, [rxr, ry] = o.rail, xi = fx - fw / 2, ri = rx - rw / 2;
    tube([[-xi - 0.03, fr, fz], [xi + 0.03, fr, fz]], 0.026, CHROME); sym([[xi - 0.05, fr - 0.09, fz], [xi - 0.05, fr + 0.11, fz]], 0.022, GUN);
    sym([[xi - 0.09, fr + 0.05, fz], [rxr + 0.02, ry + 0.16, o.zf]], 0.012, FRAME); sym([[xi - 0.09, fr - 0.05, fz], [rxr + 0.02, ry + 0.02, o.zf]], 0.012, FRAME); K.shock([xi - 0.14, fr + 0.02, fz + 0.03], [o.fs[0], o.fs[1], fz + 0.2]);
    tube([o.arm, [xi - 0.03, fr + 0.09, fz - 0.03]], 0.012, CHROME); tube([[-xi + 0.05, fr + 0.02, fz - 0.09], [xi - 0.05, fr + 0.02, fz - 0.09]], 0.01, CHROME); sym([[xi - 0.05, fr + 0.02, fz - 0.09], [xi - 0.05, fr + 0.02, fz]], 0.012, GUN);
    tube([[-ri - 0.04, rr, rz], [ri + 0.04, rr, rz]], 0.036, STEEL); cyl('x', 0.12, 0.22, 0, rr, rz, GUN); box(0.2, 0.2, 0.26, 0, rr, rz + 0.1, GUN);
    sym([[ri - 0.05, rr + 0.1, rz], [o.hx, ry + 0.24, o.zr]], 0.013, FRAME); sym([[ri - 0.05, rr - 0.1, rz], [rxr + 0.02, ry + 0.02, o.zr]], 0.013, FRAME); sym([[ri - 0.05, rr - 0.12, rz], [ri - 0.05, rr + 0.12, rz]], 0.03, ALU); K.shock([ri - 0.07, rr - 0.04, rz - 0.1], o.rs);
    if (L > 1) cyl('x', 0.14, 0.012, ri - 0.12, rr, rz, STEEL, L > 2 ? 22 : 12);          // disque de frein sur l'essieu
  }

  /* ---------- sprint car et midget : la même architecture, deux tailles ----------
     f, r : roues avant et arrière [x, z, rayon, largeur, jante] ; cow : pied du capot ; nose : bout du nez ; ck : arrière du cockpit ; tail : bout du réservoir */
  const SPRINT = {
    f: [0.8, 1.1, 0.36, 0.3, 0.2], r: [0.72, -1.1, 0.47, 0.52, 0.2], head: [0, 1.2, -0.45], wheel: [0.98, 0.0], cow: 0.34, nose: 1.86, ck: -0.84, tail: -2.0, hw: 0.37, rail: [0.34, 0.37], bump: [2.1, -2.15],
    hoodTop: [[0.34, 1.02], [0.9, 0.96], [1.4, 0.84], [1.86, 0.62]], hoodBot: [[0.34, 0.66], [1.2, 0.6], [1.86, 0.42]], hoodW: [[0.34, 0.37], [1.0, 0.33], [1.5, 0.27], [1.86, 0.19]],
    side: [[-0.84, 1.1], [-0.6, 1.06], [-0.25, 0.9], [0.1, 0.94], [0.34, 1.0]], tankTop: [[-2.0, 0.92], [-1.8, 1.02], [-1.3, 1.16], [-0.8, 1.14]], tankBot: [[-2.0, 0.62], [-1.7, 0.56], [-0.8, 0.5]], tankW: [[-2.0, 0.2], [-1.8, 0.29], [-1.4, 0.355], [-0.8, 0.36]],
    cage: { y: 1.56, zr: -0.8, zf: -0.02, x: 0.36, x1: 0.31 }, eng: { n: 4, z: 0.88, dz: 0.15, x: 0.25, y: 0.7, v8: 1 }, nerf: [0.42, -0.36], col: [0.55, 0.45, 0.0], pose: { hip: [0, 0.54, -0.311] }
  };
  const MIDGET = {
    f: [0.64, 0.98, 0.3, 0.26, 0.17], r: [0.62, -0.92, 0.4, 0.42, 0.18], head: [0, 1.05, -0.2], wheel: [0.85, 0.2], cow: 0.46, nose: 1.42, ck: -0.56, tail: -1.4, hw: 0.34, rail: [0.3, 0.31], bump: [1.55, -1.5],
    hoodTop: [[0.46, 0.89], [0.8, 0.85], [1.15, 0.74], [1.42, 0.56]], hoodBot: [[0.46, 0.54], [1.0, 0.48], [1.42, 0.35]], hoodW: [[0.46, 0.34], [0.9, 0.3], [1.2, 0.25], [1.42, 0.18]],
    side: [[-0.56, 0.96], [-0.35, 0.92], [-0.02, 0.78], [0.25, 0.82], [0.46, 0.87]], tankTop: [[-1.4, 0.76], [-1.25, 0.88], [-0.9, 1.0], [-0.52, 1.0]], tankBot: [[-1.4, 0.5], [-1.1, 0.44], [-0.52, 0.42]], tankW: [[-1.4, 0.16], [-1.25, 0.25], [-0.95, 0.31], [-0.52, 0.33]],
    cage: { y: 1.4, zr: -0.54, zf: 0.2, x: 0.33, x1: 0.28 }, eng: { n: 4, z: 0.78, dz: 0.11, x: 0.2, y: 0.6, v8: 0 }, nerf: [0.46, -0.32], col: [0.47, 0.37, 0.08], pose: { hip: [0, 0.408, -0.11], feet: [0.07, 0.345, 0.62], gros: 0, trou: 1 }
  };
  function openCar(K, S, winged) {
    const { L, box, pair, tube, sym, cyl, curve, body, acc } = K, [fx, fz, fr, fw, fj] = S.f, [rx, rz, rr, rw, rj] = S.r, [rxr, ry] = S.rail, H = S.head, y0 = curve(S.hoodTop)(S.cow);
    /* roues : à l'arrière, flasques pleins ; pneu arrière droit plus large (6 cm, vers l'intérieur) */
    for (const s of [1, -1]) K.wheel(s, fx, fz, fr, fw, fj); K.wheel(1, rx + 0.02, rz, rr, rw - 0.04, rj, acc); K.wheel(-1, rx - 0.02, rz, rr, rw + 0.04, rj, acc);

    /* tôle : capot, flancs échancrés, réservoir */
    const pt = K.paint(0.46);
    K.pod({ z: [S.cow, S.nose], w: S.hoodW, top: S.hoodTop, bot: S.hoodBot, e: 4, paint: pt, caps: [BLACK, BLACK] });
    const sd = curve(S.side), m = [3, 5, 8, 14, 20][L], bot = ry + 0.03, xw = (z, y) => S.hw + 0.02 - 0.03 * ((y - 0.7) / 0.4) ** 2;
    for (const s of [1, -1]) {
      const g = []; for (let i = 0; i <= m; i++) { const z = mix(S.ck, S.cow, i / m), t = sd(z); g.push([0, 0.5, 0.78, 1].map((k) => { const y = mix(bot, t, k); return [s * xw(z, y), y, z]; })); }
      K.grid(g, (x, y, z) => pt(s, (y - bot) / (sd(z) - bot), z, [s, 0, 0]), [s, 0, 0], 1, 0, INNER); if (L > 1) tube(g.map((r) => r[3]).filter((p, i) => L > 2 ? i % 2 === 0 || i === m : i % 3 === 0 || i === m), 0.012, DARK);          // bord roulé de l'échancrure
    }
    K.grid([[[-S.hw, bot, S.ck], [S.hw, bot, S.ck]], [[-S.hw, bot, S.cow], [S.hw, bot, S.cow]], [[-0.3, bot, S.nose - 0.3], [0.3, bot, S.nose - 0.3]]], DARK, [0, -1, 0], 1, 0, INNER);          // plancher
    const yc = L > 2 && S.pose.trou ? S.hoodBot[0][1] - 0.02 : bot; K.grid([[[-S.hw, yc, S.cow - 0.01], [S.hw, yc, S.cow - 0.01]], [[-S.hw, y0 - 0.02, S.cow - 0.012], [S.hw, y0 - 0.02, S.cow - 0.012]]], INNER, [0, 0, -1], 1, 0, BLACK);          // cloison ; trou : ouverte en bas, les jambes passent dessous
    K.pod({ z: [S.tail, S.ck + 0.04], w: S.tankW, top: S.tankTop, bot: S.tankBot, e: 3, ease: 1, paint: pt, caps: [null, INNER] });
    if (L > 1) { const zc = mix(S.tail, S.ck, 0.62), t = curve(S.tankTop)(zc); cyl('y', 0.06, 0.03, 0.12, t, zc, CHROME, 14); for (const z of [mix(S.tail, S.ck, 0.35), mix(S.tail, S.ck, 0.75)]) { const W = curve(S.tankW)(z) + 0.006, T0 = curve(S.tankTop)(z) + 0.004, B0 = curve(S.tankBot)(z), P = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12, c = Math.cos(a), q = Math.sin(a), k = (Math.abs(c) ** 3 + q ** 3) ** (-1 / 3); P.push([W * c * k, (T0 + B0) / 2 + (T0 - B0) / 2 * q * k, z]); } tube(P, 0.007, GUN); } }          // bouchon et sangles du réservoir

    /* châssis : longerons bas et hauts, pare-chocs, barres latérales */
    const zR = S.tail + 0.25, [bf, bb] = S.bump, zn = S.nose;
    sym([[0.26, ry + 0.1, zR + 0.12], [rxr, ry, zR + 0.45], [rxr + 0.02, ry, S.ck], [rxr + 0.02, ry, S.cow], [0.2, ry + 0.02, zn - 0.02]], 0.02, FRAME);
    sym([[S.hw - 0.05, S.hoodBot[0][1] - 0.02, S.cow], [0.24, S.hoodBot[1][1] - 0.05, zn - 0.45], [0.2, ry + 0.04, zn - 0.05]], 0.016, FRAME);
    { const x = 0.23, y = ry + 0.05, h = 0.17; for (const k of [0, h]) tube([[-x + 0.04, y + k, zn - 0.12], [-x, y + k, bf - 0.03], [x, y + k, bf - 0.03], [x - 0.04, y + k, zn - 0.12]], 0.017, CHROME); for (const s of [x, 0, -x]) tube([[s, y, bf - 0.03], [s, y + h, bf - 0.03]], 0.014, CHROME); }
    { const x = 0.26, y = ry + 0.1, h = 0.26; for (const k of [0, h]) tube([[-x, y + k, S.tail + 0.42], [-x - 0.02, y + k, bb + 0.03], [x + 0.02, y + k, bb + 0.03], [x, y + k, S.tail + 0.42]], 0.017, CHROME); for (const s of [x, -x]) tube([[s, y, bb + 0.03], [s, y + h, bb + 0.03]], 0.014, CHROME); }
    { const xo = rx - 0.02, [za, zb] = S.nerf; for (const y of [ry + 0.02, ry + 0.2]) sym([[rxr, y, za + 0.1], [xo - 0.03, y, za], [xo, y, mix(za, zb, 0.5)], [xo - 0.03, y, zb], [rxr, y, zb - 0.1]], 0.016, CHROME); for (const z of [za - 0.03, mix(za, zb, 0.5), zb + 0.03]) sym([[xo - 0.01, ry + 0.02, z], [xo - 0.01, ry + 0.2, z]], 0.013, CHROME); }

    /* arceau : deux arceaux, longerons de toit, protège-tête, jambes de force vers le réservoir */
    const C = S.cage, yl = sd(S.ck) - 0.06;
    sym([[C.x, ry, C.zr], [C.x + 0.01, yl, C.zr], [C.x1 + 0.02, C.y - 0.03, C.zr + 0.02], [C.x1 - 0.06, C.y, C.zr + 0.03]], 0.02, FRAME); sym([[C.x, ry, S.cow - 0.04], [C.x + 0.01, y0 - 0.05, S.cow - 0.06], [C.x1 + 0.02, C.y - 0.04, C.zf], [C.x1 - 0.06, C.y, C.zf - 0.03]], 0.02, FRAME);
    tube([[-C.x1 + 0.06, C.y, C.zr + 0.03], [C.x1 - 0.06, C.y, C.zr + 0.03]], 0.02, FRAME); tube([[-C.x1 + 0.06, C.y, C.zf - 0.03], [C.x1 - 0.06, C.y, C.zf - 0.03]], 0.02, FRAME);
    sym([[C.x1, C.y - 0.01, C.zr + 0.02], [C.x1 + 0.01, C.y + 0.01, mix(C.zr, C.zf, 0.5)], [C.x1, C.y - 0.01, C.zf - 0.01]], 0.02, FRAME); tube([[-C.x1, C.y - 0.03, C.zr + 0.02], [C.x, yl - 0.05, C.zr]], 0.016, FRAME);
    sym([[C.x1, C.y - 0.06, C.zr + 0.02], [curve(S.tankW)(C.zr - 0.5) - 0.03, curve(S.tankTop)(C.zr - 0.5) - 0.06, C.zr - 0.5]], 0.018, FRAME); sym([[C.x + 0.02, sd(C.zr + 0.1) + 0.0, C.zr + 0.02], [C.x + 0.05, mix(sd(-0.1), H[1], 0.45), mix(C.zr, C.zf, 0.55)], [C.x + 0.01, y0 + 0.02, S.cow - 0.07]], 0.015, FRAME);          // barre de bras
    if (L > 1) box(C.x1 * 1.7, 0.012, 0.3, 0, C.y + 0.018, C.zr + 0.2, body);          // tôle de toit
    if (L > 2) { const P = (x, k) => [x, mix(y0, C.y - 0.02, k), mix(S.cow - 0.06, C.zf, k)]; for (const x of [-0.17, 0, 0.17]) tube([P(x, 0), P(x, 1)], 0.0045, GUN); for (const k of [0.3, 0.68]) tube([P(-C.x1, k), P(C.x1, k)], 0.0045, GUN); }          // grille contre les pierres

    /* moteur : bloc, culasses, trompettes, collecteurs qui se rejoignent dans une sortie de chaque côté */
    const E = S.eng, ys = E.y - 0.02, ex = S.col;
    box(E.x * 1.5, E.y - ry - 0.02, E.dz * E.n + 0.1, 0, (E.y + ry) / 2, E.z, GUN); for (const s of E.v8 ? [1, -1] : [1]) box(0.12, 0.13, E.dz * E.n + 0.04, s * (E.x - 0.02), E.y - 0.02, E.z, ALU, 0, 0);
    if (!E.v8) box(0.16, 0.1, E.dz * E.n + 0.04, -0.06, E.y + 0.06, E.z, ALU);
    if (L > 0) for (const s of E.v8 ? [1, -1] : [-1]) {
      for (let i = 0; i < E.n; i++) { const z = E.z + (i - (E.n - 1) / 2) * E.dz; tube([[s * (E.x + 0.02), ys, z], [s * (ex[0] - 0.04), ys - 0.02, z - 0.03], [s * ex[0], ex[1] + 0.02 + 0.02 * i, z - 0.16], [s * ex[0], ex[1], ex[2] + 0.18]], 0.021, STEEL); }
      tube([[s * ex[0], ex[1], ex[2] + 0.24], [s * (ex[0] + 0.01), ex[1], ex[2] - 0.12], [s * (ex[0] + 0.03), ex[1], ex[2] - (E.v8 ? 0.42 : 0.4)]], E.v8 ? 0.05 : 0.042, CHROME);
    }
    if (L > 1) { const hz = curve(S.hoodTop); for (let i = 0; i < E.n; i++) for (const s of E.v8 ? [1, -1] : [1]) { const z = E.z + (i - (E.n - 1) / 2) * E.dz * 0.86; cyl('y', 0.026, 0.13, s * 0.075, hz(z) + 0.03, z, ALU, L > 2 ? 12 : 7, 0.038); if (L > 2) cyl('y', 0.031, 0.004, s * 0.075, hz(z) + 0.0945, z, BLACK, 12); } }
    /* calandre du nez */
    { const t = curve(S.hoodTop)(zn), b = curve(S.hoodBot)(zn), w = curve(S.hoodW)(zn); if (L > 1) for (let i = 1; i < 5; i++) box(w * 1.7, 0.008, 0.012, 0, mix(b, t, i / 5), zn + 0.006, GUN); }

    running(K, { f: S.f, r: S.r, rail: S.rail, zf: S.cow + 0.06, zr: S.ck + 0.3, hx: S.hw - 0.02, fs: [0.24, curve(S.hoodTop)(fz + 0.2) - 0.1], rs: [C.x - 0.02, S.ck < -0.7 ? 0.96 : 0.84, C.zr - 0.05], arm: [S.hw + 0.03, y0 - 0.2, S.cow - 0.08] });

    K.driver(H, S.wheel[0], S.wheel[1], 0.92, 0, S.pose); if (L > 2) { const ch = S.hoodBot[0][1] - bot + 0.02, cy = (S.hoodBot[0][1] + bot) / 2; for (const s of [1, -1]) box(0.012, ch, 0.32, s * (rxr - 0.02), cy, S.cow + 0.15, DARK); box(2 * rxr - 0.04, ch, 0.012, 0, cy, S.cow + 0.31, DARK); }          // caisson des pieds, sous le capot
    if (L > 1) { box(0.34, 0.11, 0.04, 0, y0 - 0.1, S.cow - 0.03, BLACK); if (L > 2) { cyl('z', 0.035, 0.012, -0.08, y0 - 0.1, S.cow - 0.054, SCREEN, 14); cyl('z', 0.03, 0.012, 0.03, y0 - 0.1, S.cow - 0.054, CHROME, 12); for (const x of [0.09, 0.12]) box(0.012, 0.02, 0.025, x, y0 - 0.1, S.cow - 0.06, YEL); } }
    /* joints et attaches rapides du capot */
    { const hw = curve(S.hoodW), yb = (z) => mix(curve(S.hoodBot)(z), curve(S.hoodTop)(z), 0.3); K.seam([[S.cow + 0.03, yb(S.cow)], [S.cow + 0.5, yb(S.cow + 0.5)]], (z) => hw(z) + 0.001); if (L > 2) for (const s of [1, -1]) for (const z of [S.cow + 0.08, S.cow + 0.28, S.cow + 0.48]) cyl('x', 0.013, 0.01, s * (hw(z) + 0.003), yb(z) + 0.05, z, CHROME, 8); }

    if (L > 1) {          // caches-culbuteurs et fils de bougies, ouïes du capot, freins avant, reniflard du réservoir, vis de tôle
      const hw = curve(S.hoodW), hb = curve(S.hoodBot), ht = curve(S.hoodTop), ln = E.dz * E.n;
      for (const s of E.v8 ? [1, -1] : [1]) { box(0.05, 0.09, ln, s * (E.x + 0.045), E.y + 0.02, E.z, E.v8 ? acc : CHROME); if (L > 2) for (let i = 0; i < E.n; i++) { const z = E.z + (i - (E.n - 1) / 2) * E.dz; tube([[s * (E.x + 0.07), E.y + 0.03, z + 0.03], [s * (E.x + 0.1), E.y - 0.02, z], [s * (E.x + 0.06), E.y - 0.06, z - 0.02]], 0.006, BELT); } }
      for (const s of [1, -1]) { for (let i = 0; i < 4; i++) { const z = S.nose - 0.16 - i * 0.06, y = mix(hb(z), ht(z), 0.52); box(0.012, 0.075, 0.022, s * (hw(z) + 0.001), y, z, BLACK); } cyl('x', 0.11, 0.012, s * (fx - fw / 2 - 0.035), fr, fz, STEEL, L > 2 ? 20 : 10); box(0.05, 0.07, 0.06, s * (fx - fw / 2 - 0.04), fr + 0.07, fz - 0.07, YEL);
        if (L > 2) for (let i = 1; i < 6; i++) { const z = mix(S.ck, S.cow, i / 6), y = bot + 0.035; cyl('x', 0.01, 0.008, s * (xw(z, y) + 0.002), y, z, CHROME, 6); } }
      { const z = mix(S.tail, S.ck, 0.42), t = curve(S.tankTop)(z); tube([[-0.08, t, z], [-0.08, t + 0.07, z - 0.02], [-0.1, t + 0.05, z - 0.12], [-0.14, t - 0.06, z - 0.2]], 0.009, BLACK); }
      
    }

    if (winged) {
      if (L > 1) for (const x of [-0.54, -0.18, 0.18, 0.54]) CarFinish.bar(K.B, [x, 2.055, 0.26], [x, 2.105, -1.0], 0.018, STEEL, 1);          // nervures sous l'aileron
      if (L > 1) { tube([[0.12, C.y + 0.02, C.zr + 0.1], [0.12, 2.1, C.zr - 0.05]], 0.018, GUN, 1); tube([[0.12, 1.86, C.zr + 0.01], [0.12, 2.1, C.zr - 0.05]], 0.011, CHROME, 1); }          // vérin de réglage
      K.wing({ x: 0.82, y0: 2.08, y1: 2.19, z0: -1.18, z1: 0.36, th: 0.075, band: body, side: [[-1.32, 1.74, 2.27], [-0.9, 1.64, 2.27], [-0.2, 1.64, 2.26], [0.3, 1.68, 2.2], [0.52, 1.78, 2.12]], edge: body }, 1);
      for (const [x, z, y] of [[C.x1, C.zf - 0.02, 2.1], [C.x1, C.zr + 0.02, 2.14]]) sym([[x, C.y - 0.03, z], [x, y, z]], 0.015, CHROME, 1); sym([[C.x1, C.y, C.zr + 0.02], [C.x1, 2.0, C.zf - 0.02]], 0.011, CHROME, 1);
      K.wing({ x: 0.5, y0: 0.97, y1: 1.07, z0: 1.58, z1: 2.06, th: 0.035, side: [[1.52, 0.9, 1.12], [1.8, 0.88, 1.1], [2.12, 0.9, 1.02]] }, 2);
      sym([[0.16, 0.7, 1.68], [0.18, 1.02, 1.72]], 0.013, CHROME, 2); sym([[0.13, 0.56, 1.84], [0.18, 0.97, 1.95]], 0.013, CHROME, 2);
    }
    return K.B.build();
  }

  /* ---------- modified : flancs plats et larges entre les roues, pont arrière étroit, pavillon posé sur l'arceau, panneaux de custode ---------- */
  function modified(K) {
    const { L, box, pair, tube, sym, cyl, curve, body } = K, F = [0.88, 1.35, 0.36, 0.36, 0.2], R = [0.83, -1.35, 0.4, 0.46, 0.2], pt = K.paint(0.46), y1 = 0.25, X = 0.7, Xr = 0.55, zA = 0.82, zB = -0.82, zT = -1.95, ry = 0.3;
    for (const s of [1, -1]) K.wheel(s, F[0], F[1], F[2], F[3], F[4]); K.wheel(1, R[0] + 0.02, R[1], R[2], R[3] - 0.04, R[4], K.acc); K.wheel(-1, R[0] - 0.02, R[1], R[2], R[3] + 0.04, R[4], K.acc);
    const top = curve([[zT, 1.0], [zB, 0.98], [-0.1, 0.9], [zA, 0.82]]), ks = L > 1 ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1], line = (a, b, n) => { const o = []; for (let i = 0; i <= n; i++) o.push(mix(a, b, i / n)); return o; }, N = [1, 2, 4, 7, 11][L];
    const side = (s, x, za, zb, yb, n) => K.grid(line(za, zb, n).map((z) => ks.map((k) => { const y = mix(yb, top(z), k); return [s * (x - 0.03 * k * k), y, z]; })), (px, y, z) => pt(s, (y - yb) / (top(z) - yb), z, [s, 0, 0]), [s, 0.05, 0], 1, 0, INNER);
    const wi = 0.47, deck = pt;
    for (const s of [1, -1]) {
      side(s, X, zB, zA, y1, N * 2); side(s, Xr, zT, zB, 0.42, N);
      K.grid([zB, zA].map((z) => [[s * (Xr - 0.1), y1, z], [s * (Xr - 0.1), top(z), z], [s * (X - 0.03), top(z), z], [s * X, y1, z]]).map((q) => [[q[0], q[3]], [q[1], q[2]]])[0], body, [0, 0, -1], 1, 0, INNER);          // retour devant la roue arrière
      K.grid([[[s * 0.34, y1, zA], [s * X, y1, zA]], [[s * 0.34, top(zA), zA], [s * (X - 0.03), top(zA), zA]]], body, [0, 0, 1], 1, 0, INNER);          // et derrière la roue avant
      K.grid(line(zB, zA, N * 2).map((z) => [[s * wi, top(z), z], [s * (X - 0.03), top(z), z]]), (x, y, z) => deck(x, 1, z, [0, 1, 0]), [0, 1, 0], 1, 0, INNER);          // rebord le long du cockpit
      if (L > 1) tube([[s * wi, top(zB), zB], [s * wi, top(-0.1), -0.1], [s * wi, top(0.45), 0.45]], 0.012, DARK);
    }
    K.grid(line(zT, zB, N).map((z) => [-1, -0.6, 0, 0.6, 1].map((u) => [u * (Xr - 0.03), top(z), z])), (x, y, z) => deck(x, 1, z, [0, 1, 0]), [0, 1, 0], 1, 0, INNER);          // plage arrière
    K.grid([[[-Xr, 0.42, zT], [Xr, 0.42, zT]], [[-Xr + 0.01, 0.7, zT], [Xr - 0.01, 0.7, zT]], [[-Xr + 0.03, top(zT), zT], [Xr - 0.03, top(zT), zT]]], (x, y) => (y < 0.56 ? DARK : body), [0, 0, -1], 1, 0, INNER);
    K.grid([[[-X, y1, zB], [X, y1, zB]], [[-X, y1, zA], [X, y1, zA]]], DARK, [0, -1, 0], 1, 0, INNER); box(0.8, 0.02, 1.0, 0, 0.44, -1.4, DARK); box(0.52, 0.24, 0.5, 0, 0.57, -1.66, BELT);          // plancher, réservoir de sécurité
    K.grid([[[-wi, y1, 0.5], [wi, y1, 0.5]], [[-wi, top(0.5), 0.5], [wi, top(0.5), 0.5]]], INNER, [0, 0, -1], 1); K.grid([[[-wi, y1, zB - 0.02], [wi, y1, zB - 0.02]], [[-wi, top(zB), zB - 0.02], [wi, top(zB), zB - 0.02]]], INNER, [0, 0, 1], 1);          // cloisons

    /* capot à arêtes, filtre à air, collecteurs, calandre */
    const hT = [[0.46, 0.89], [1.2, 0.78], [1.92, 0.56]], hB = [[0.46, 0.3], [1.92, 0.36]], hW = [[0.46, 0.48], [zA, 0.42], [1.3, 0.35], [1.92, 0.27]], ht = curve(hT), hw = curve(hW);
    K.pod({ z: [0.46, 1.92], w: hW, top: hT, bot: hB, e: 7, n: [8, 12, 16, 24, 32][L], paint: pt, caps: [BLACK, BLACK] }); if (L > 1) for (let i = 1; i < 6; i++) box(0.46, 0.008, 0.012, 0, 0.37 + i * 0.03, 1.926, GUN);
    cyl('y', 0.17, 0.11, 0, ht(0.98) + 0.06, 0.98, BELT, [8, 10, 16, 24, 32][L]); for (const y of [0.0, 0.115]) cyl('y', 0.178, 0.014, 0, ht(0.98) + y, 0.98, CHROME, [8, 10, 16, 24, 32][L]); cyl('y', 0.016, 0.03, 0, ht(0.98) + 0.13, 0.98, YEL, 6);
    if (L > 0) for (const s of [1, -1]) { for (let i = 0; i < 4; i++) { const z = 0.94 + i * 0.09; tube([[s * (hw(z) - 0.02), 0.55, z], [s * (hw(z) + 0.07), 0.52, z - 0.02], [s * 0.53, 0.36, zA - 0.01 + i * 0.012]], 0.022, STEEL); } tube([[s * (X - 0.04), 0.21, 0.5], [s * (X - 0.02), 0.2, -0.3], [s * (X + 0.03), 0.2, -0.62]], 0.045, CHROME); }

    /* châssis, pare-chocs, barres de flanc */
    sym([[0.3, 0.5, zT + 0.05], [0.4, ry, zB], [0.4, ry, zA], [0.24, 0.38, 1.88]], 0.024, FRAME);
    for (const y of [0.34, 0.5]) { tube([[-0.22, y, 1.8], [-0.3, y, 2.06], [0.3, y, 2.06], [0.22, y, 1.8]], 0.02, CHROME); tube([[-0.36, y + 0.12, zT + 0.02], [-0.42, y + 0.12, -2.1], [0.42, y + 0.12, -2.1], [0.36, y + 0.12, zT + 0.02]], 0.02, CHROME); } for (const s of [0.27, -0.27]) { tube([[s, 0.34, 2.06], [s, 0.5, 2.06]], 0.016, CHROME); tube([[s * 1.4, 0.46, -2.1], [s * 1.4, 0.62, -2.1]], 0.016, CHROME); }
    sym([[X - 0.02, 0.38, zA - 0.06], [X + 0.035, 0.38, zA - 0.2], [X + 0.035, 0.38, zB + 0.2], [X - 0.02, 0.38, zB + 0.06]], 0.018, CHROME);
    box(0.72, 0.02, 0.2, 0, 0.27, 1.96, DARK, 2, 0.35); for (const s of [0.27, -0.27]) tube([[s, 0.27, 1.96], [s, 0.35, 2.04]], 0.012, CHROME, 2);          // bavette
    running(K, { f: F, r: R, rail: [0.4, ry], zf: 0.86, zr: zB - 0.02, hx: 0.44, fs: [0.32, 0.6], rs: [0.42, 0.9, -1.4], arm: [0.4, 0.62, 0.8] });

    /* arceau, pavillon, panneaux de custode */
    const yr = 1.42, zf = 0.0, zr = -0.98, xr = 0.49;
    sym([[0.44, ry, -0.78], [0.45, 0.98, -0.78], [xr - 0.05, yr - 0.04, -0.76]], 0.022, FRAME); sym([[0.44, ry, 0.44], [0.46, 0.88, 0.42], [xr - 0.05, yr - 0.03, zf - 0.04], [xr - 0.05, yr - 0.03, zr + 0.06]], 0.022, FRAME); tube([[-xr + 0.05, yr - 0.04, -0.76], [xr - 0.05, yr - 0.04, -0.76]], 0.022, FRAME); tube([[-xr + 0.05, yr - 0.03, zf - 0.04], [xr - 0.05, yr - 0.03, zf - 0.04]], 0.022, FRAME);
    tube([[-0.42, yr - 0.08, -0.77], [0.43, 0.9, -0.78]], 0.017, FRAME); sym([[xr - 0.06, yr - 0.08, -0.78], [0.42, 1.0, -1.45]], 0.02, FRAME); for (const y of [0.45, 0.62, 0.79]) sym([[0.45, y, -0.77], [0.5, y, -0.15], [0.45, y, 0.42]], 0.016, FRAME);
    K.grid(line(zr, zf + 0.05, Math.max(1, N)).map((z) => [-1, -0.55, 0, 0.55, 1].map((u) => [u * xr, yr + 0.03 * (1 - u * u), z])), (x, y, z) => pt(x, 1, z, [0, 1, 0]), [0, 1, 0], 1, 0, INNER); if (L > 1) tube([[-xr, yr, zf + 0.05], [0, yr + 0.03, zf + 0.05], [xr, yr, zf + 0.05]], 0.012, DARK);
    for (const s of [1, -1]) K.grid(line(0, 1, Math.max(2, N)).map((u) => [0, 0.5, 1].map((k) => { const z = mix(mix(-1.85, -0.86, u), mix(zr, -0.62, u), k ** 0.9); return [s * mix(Xr - 0.03, xr, k), mix(top(z) - 0.01, yr, k), z]; })), body, [s, 0.1, 0], 1, 0, INNER);
    if (L > 2) { const P = (x, k) => [x, mix(0.9, yr - 0.03, k), mix(0.42, zf - 0.04, k)]; for (const x of [0, 0.16, 0.32, -0.16]) tube([P(x, 0), P(x, 1)], 0.0045, GUN); for (const k of [0.3, 0.7]) tube([P(-0.42, k), P(0.42, k)], 0.0045, GUN); }
    K.driver([0, 1.08, -0.45], 0.88, 0.0, 1, 0, { hip: [0, 0.469, -0.36] }); if (L > 1) { box(0.6, 0.13, 0.05, 0, 0.8, 0.46, BLACK); for (const [x, q] of [[-0.12, 0.045], [0, 0.035], [0.1, 0.035]]) { cyl('z', q, 0.012, x, 0.8, 0.43, CHROME, 14); cyl('z', q * 0.84, 0.014, x, 0.8, 0.429, BLACK, 14); } box(0.12, 0.07, 0.01, 0.23, 0.8, 0.43, SCREEN); }
    /* joints : portière, capot, attaches */
    K.seam([[0.34, 0.8], [0.32, y1 + 0.05]], (z, y) => X + 0.002 - 0.03 * ((y - y1) / (top(z) - y1)) ** 2); K.seam([[-0.5, 0.88], [-0.52, y1 + 0.05]], (z, y) => X + 0.002 - 0.03 * ((y - y1) / (top(z) - y1)) ** 2);
    if (L > 2) for (const s of [1, -1]) { for (const z of [-0.7, -0.35, 0, 0.35, 0.7]) for (const y of [y1 + 0.04, top(z) - 0.03]) cyl('x', 0.011, 0.008, s * (X + 0.002 - 0.03 * ((y - y1) / (top(z) - y1)) ** 2), y, z, CHROME, 6); for (const z of [1.28, 1.7]) cyl('y', 0.014, 0.012, s * (hw(z) - 0.07), ht(z) + 0.002, z, CHROME, 8); }

    if (L > 1) {          // ouïes du capot, becquet de poupe et ses équerres, panneau arrière ajouré, bouchon, filet, freins avant
      for (const s of [1, -1]) { for (let i = 0; i < 5; i++) { const z = 1.62 - i * 0.055; box(0.13, 0.014, 0.024, s * 0.17, ht(z) + 0.006, z, DARK, 0, 0.35); }
        cyl('x', 0.115, 0.012, s * (F[0] - F[3] / 2 - 0.035), F[2], F[1], STEEL, L > 2 ? 20 : 10); box(0.05, 0.07, 0.06, s * (F[0] - F[3] / 2 - 0.04), F[2] + 0.075, F[1] - 0.07, YEL);
        for (let i = 0; i < 3; i++) cyl('z', 0.045, 0.012, s * (0.15 + i * 0.13), 0.84, zT - 0.001, BLACK, L > 2 ? 16 : 8); CarFinish.bar(K.B, [s * 0.3, top(zT), zT + 0.14], [s * 0.3, top(zT) + 0.09, zT + 0.02], 0.014, CHROME); }
      box(1.02, 0.12, 0.014, 0, top(zT) + 0.05, zT + 0.01, K.acc, 0, -0.35); cyl('y', 0.055, 0.03, 0.36, top(-1.5) + 0.016, -1.5, CHROME, 14);
      for (let i = 0; i < 4; i++) { const z = -0.62 + i * 0.13; CarFinish.bar(K.B, [0.5, 0.96, z], [0.46, yr - 0.05, z - 0.02], 0.014, BLACK); } for (const y of [1.04, 1.18, 1.31]) CarFinish.bar(K.B, [0.49, y, -0.64], [0.485, y, -0.2], 0.014, BLACK);          // filet de portière
      if (L > 2) for (const s of [1, -1]) for (const z of [-1.8, -1.55, -1.3, -1.05]) cyl('x', 0.011, 0.008, s * (Xr - 0.025), top(z) - 0.035, z, CHROME, 6);
    }

    K.wing({ x: 0.8, y0: 1.86, y1: 1.97, z0: -1.4, z1: 0.18, th: 0.065, band: body, side: [[-1.5, 1.56, 2.04], [-1.1, 1.5, 2.04], [-0.3, 1.5, 2.02], [0.1, 1.54, 1.97], [0.3, 1.62, 1.9]], edge: body }, 1);
    sym([[xr - 0.07, yr, zf - 0.03], [xr - 0.07, 1.87, zf - 0.03]], 0.016, CHROME, 1); sym([[xr - 0.07, yr, zr + 0.05], [xr - 0.07, 1.92, zr + 0.05]], 0.016, CHROME, 1); sym([[xr - 0.07, yr, zr + 0.05], [xr - 0.07, 1.86, zf - 0.03]], 0.011, CHROME, 1);
    return K.B.build();
  }

  /* ---------- tondeuse de course : capot étroit, plateau de coupe, baquet sur le pont arrière, pilote à califourchon ---------- */
  function mower(K) {
    const { L, B, box, pair, tube, sym, cyl, body, acc } = K, pt = K.paint(0.5), N = [2, 4, 6, 10, 14][L], RX = 0.46, RZ = -0.55, RR = 0.34, FX = 0.38, FZ = 0.75, RF = 0.2;
    sym([[0.17, 0.32, -0.82], [0.17, 0.32, 0.2], [0.16, 0.34, 0.92]], 0.024, FRAME); for (const z of [-0.8, -0.2, 0.25]) tube([[-0.17, 0.32, z], [0.17, 0.32, z]], 0.02, FRAME);          // châssis
    for (const s of [1, -1]) { K.wheel(s, FX, FZ, RF, 0.18, 0.1, null, { n: 2, k: [12, 16], h: 0.012, a: 0.3 }); K.wheel(s, RX, RZ, RR, 0.3, 0.17, acc, { n: 3, k: [14, 18], h: 0.018, a: 0.34 }); }
    tube([[-0.3, RF, FZ], [-0.14, 0.27, FZ], [0.14, 0.27, FZ], [0.3, RF, FZ]], 0.022, GUN); sym([[0.12, 0.27, FZ], [0.13, 0.36, FZ - 0.02]], 0.02, GUN); sym([[0.29, RF + 0.02, FZ - 0.09], [0.04, 0.25, 0.42]], 0.012, CHROME); cyl('x', 0.045, 0.66, 0, RR, RZ, GUN); box(0.2, 0.18, 0.22, 0, RR, RZ, GUN);          // essieu, direction, pont

    /* capot, calandre, phares, ouïes */
    const hT = [[0.16, 0.8], [0.6, 0.77], [1.0, 0.68]], hB = [[0.16, 0.34], [1.0, 0.38]], hW = [[0.16, 0.27], [0.7, 0.26], [1.0, 0.22]], ht = K.curve(hT), hw = K.curve(hW);
    K.pod({ z: [0.16, 1.0], w: hW, top: hT, bot: hB, e: 6, n: [8, 12, 16, 24, 32][L], m: [2, 3, 5, 8, 12][L], paint: pt, caps: [BLACK, body] });
    box(0.34, 0.17, 0.02, 0, 0.5, 1.0, BLACK); if (L > 1) for (let i = 0; i < 5; i++) box(0.33, 0.01, 0.012, 0, 0.44 + i * 0.03, 1.012, GUN);
    for (const s of [1, -1]) { cyl('z', 0.05, 0.03, s * 0.12, 0.625, 1.0, CHROME, L > 2 ? 18 : 8); cyl('z', 0.04, 0.012, s * 0.12, 0.625, 1.018, LITE, L > 2 ? 18 : 8); if (L > 1) for (let i = 0; i < 4; i++) box(0.006, 0.1, 0.02, s * (hw(0.3) + 0.001), 0.6, 0.23 + i * 0.045, BLACK); }
    if (L > 1) { sym([[0.15, 0.796, 0.2], [0.145, 0.761, 0.7], [0.12, 0.688, 0.98]], 0.006, BLACK); for (const s of [1, -1]) box(0.012, 0.05, 0.03, s * (hw(0.86) + 0.004), 0.56, 0.86, CHROME); }          // joint et attaches du capot
    for (const y of [0.3, 0.42]) tube([[-0.16, y + 0.02, 0.92], [-0.24, y, 1.1], [0.24, y, 1.1], [0.16, y + 0.02, 0.92]], 0.017, CHROME); sym([[0.2, 0.3, 1.1], [0.2, 0.42, 1.1]], 0.015, CHROME);          // pare-chocs
    tube([[-0.2, 0.54, 0.9], [-0.28, 0.54, 0.9], [-0.3, 0.64, 0.9], [-0.3, 0.98, 0.88]], 0.022, STEEL); if (L > 1) cyl('y', 0.034, 0.2, -0.3, 0.8, 0.89, CHROME);          // échappement relevé

    /* moteur bicylindre sous le capot : carter, culasses à ailettes, ventilateur, courroies vers le plateau */
    box(0.34, 0.16, 0.42, 0, 0.36, 0.6, GUN); if (L > 1) {
      for (const s of [1, -1]) { box(0.09, 0.11, 0.13, s * 0.27, 0.42, 0.52, ALU); for (let i = 0; i < 4; i++) box(0.11, 0.008, 0.15, s * 0.275, 0.385 + i * 0.025, 0.52, GUN); tube([[s * 0.26, 0.38, 0.59], [s * 0.25, 0.31, 0.68], [s * 0.12, 0.29, 0.78]], 0.02, STEEL); }
      for (const s of [1, -1]) { CarFinish.bar(B, [s * 0.05, 0.34, 0.42], [s * 0.27, 0.32, 0.18], 0.014, BLACK); box(0.012, 0.09, 0.11, s * (hw(0.9) - 0.001), 0.45, 0.9, BLACK); if (L > 2) for (let i = 0; i < 4; i++) box(0.018, 0.008, 0.1, s * (hw(0.9) + 0.001), 0.42 + i * 0.02, 0.9, STEEL); }
      cyl('y', 0.035, 0.03, 0.0, ht(0.34) + 0.01, 0.34, CHROME, 12); box(0.16, 0.045, 0.012, 0, 0.395, 1.115, BLACK); }          // bouchon, plaque avant
    /* plateau de coupe : carter embouti, bord, éjection, galets */
    K.pod({ z: [-0.18, 0.5], w: [[-0.18, 0.4], [0.02, 0.54], [0.3, 0.54], [0.5, 0.4]], top: [[-0.18, 0.27], [0.16, 0.29], [0.5, 0.27]], bot: 0.15, e: 7, n: [8, 10, 14, 22, 28][L], m: [3, 4, 6, 9, 12][L], col: acc, caps: [acc, acc] });
    if (L > 0) { for (const x of [-0.27, 0.27]) { cyl('y', 0.09, 0.04, x, 0.305, 0.16, GUN); cyl('y', 0.022, 0.05, x, 0.33, 0.16, CHROME, 6); } box(0.09, 0.09, 0.3, -0.56, 0.21, 0.16, DARK, 0, 0, 0); for (const s of [1, -1]) cyl('x', 0.05, 0.03, s * 0.36, 0.13, 0.52, BLACK); }
    /* marchepieds striés */
    for (const s of [1, -1]) { box(0.2, 0.018, 0.5, s * 0.36, 0.38, 0.06, DARK); box(0.05, 0.016, 0.12, s * 0.21, 0.35, 0.06, FRAME); if (L > 2) for (let i = 0; i < 6; i++) box(0.17, 0.006, 0.012, s * 0.36, 0.392, -0.14 + i * 0.08, GUN); }

    /* garde-boue arrière et socle du siège : une seule tôle roulée au-dessus des roues */
    const ra = RR + 0.07, arc = (a) => [RR + ra * Math.sin(a), RZ - ra * Math.cos(a)];
    for (const s of [1, -1]) { const P = []; for (let i = 0; i <= N; i++) { const a = mix(0.35, Math.PI - 0.3, i / N), [y, z] = arc(a); P.push([[s * 0.26, y, z], [s * 0.5, y, z], [s * 0.6, y - 0.012, z], [s * 0.625, y - 0.05, z]]); }
      K.grid(P, (x) => (Math.abs(x) > 0.55 ? acc : body), (x, y, z) => [Math.abs(x) > 0.55 ? s * 0.6 : 0, y - RR, z - RZ], 1, 0, INNER); const F = P.map((r) => [[s * 0.26, 0.4, r[0][2]], r[0]]); K.grid(F, body, [-s, 0, 0], 1, 0, INNER); }
    { const rb = (w, h, l, x, y, z, col) => B.addGeo(L > 1 ? CarFinish.rbox(w, h, l, 0.025) : new THREE.BoxGeometry(w, h, l), new THREE.Matrix4().makeTranslation(x, y, z), () => col, 1); rb(0.55, 0.07, 0.72, 0, 0.72, -0.55, body); rb(0.52, 0.36, 0.05, 0, 0.55, -0.23, body); rb(0.52, 0.36, 0.05, 0, 0.55, -0.88, body); }
    if (L > 1) { for (let i = 0; i < 4; i++) box(0.3, 0.012, 0.01, 0, 0.47 - i * 0.03, -0.907, BLACK); sym([[0.3, 0.36, -0.86], [0.42, 0.36, -1.0], [0.3, 0.36, -1.06], [0, 0.36, -1.08]], 0.016, CHROME); for (const s of [1, -1]) { cyl('x', 0.012, 0.02, s * 0.27, 0.69, -0.3, CHROME, 6); cyl('x', 0.012, 0.02, s * 0.27, 0.69, -0.8, CHROME, 6); } } if (L > 1) { pair(0.13, 0.05, 0.02, 0.17, 0.62, -0.91, BELT); box(0.16, 0.1, 0.012, 0, 0.6, -0.91, DARK); }          // capot du siège, catadioptres
    sym([[0.2, 0.74, -0.8], [0.2, 1.06, -0.82], [0.12, 1.14, -0.82], [0, 1.15, -0.82]], 0.018, CHROME); sym([[0.17, 0.32, -0.8], [0.17, 0.24, -1.02]], 0.016, FRAME); if (L > 0) for (const s of [1, -1]) cyl('x', 0.04, 0.03, s * 0.17, 0.23, -1.03, BLACK);          // dosseret, roulettes anti-cabrage

    /* poste : colonne, compteur, levier, pilote et ses jambes de part et d'autre du capot */
    box(0.36, 0.1, 0.07, 0, 0.83, 0.17, DARK); if (L > 1) { cyl('z', 0.04, 0.012, 0.08, 0.84, 0.13, CHROME, 14); cyl('z', 0.034, 0.014, 0.08, 0.84, 0.128, SCREEN, 14); cyl('z', 0.018, 0.02, -0.08, 0.84, 0.13, BELT, 8); tube([[0.29, 0.72, -0.24], [0.31, 0.92, -0.16]], 0.01, CHROME); cyl('y', 0.022, 0.04, 0.312, 0.935, -0.155, BLACK, 8); }
    tube([[0, 0.6, 0.2], [0, 1.0, 0.03]], 0.018, GUN);
    K.driver([0, 1.5, -0.5], 1.03, -0.02, 0.92, 1);
    if (!CarLOD.park && !K.vif) { const suit = suitCol(acc); if (L < 1) pair(0.12, 0.4, 0.3, 0.28, 0.62, -0.05, suit); else if (L < 2) { sym([[0.1, 0.86, -0.42], [0.25, 0.95, -0.14], [0.3, 0.86, 0.0]], 0.066, suit); sym([[0.3, 0.88, -0.01], [0.33, 0.62, 0.06], [0.35, 0.46, 0.04]], 0.052, suit); pair(0.09, 0.08, 0.25, 0.355, 0.43, 0.1, BLACK); }
      else for (const s of [1, -1]) { const hp = [s * 0.1, 0.87, -0.4], kn = [s * 0.31, 0.93, -0.02], an = [s * 0.35, 0.5, 0.03]; K.limb(hp, kn, 0.09, 0.066, suit); B.addGeo(new THREE.SphereGeometry(0.078, L > 2 ? 12 : 8, L > 2 ? 8 : 5), new THREE.Matrix4().makeTranslation(...kn), () => K.trim, 0); K.limb(kn, an, 0.064, 0.05, suit); K.limb([s * 0.346, 0.55, 0.026], [s * 0.355, 0.41, 0.03], 0.057, 0.052, BLACK); B.addGeo(CarFinish.rbox(0.1, 0.075, 0.25, 0.025), new THREE.Matrix4().makeTranslation(s * 0.355, 0.43, 0.1), () => BLACK, 0); } }
    return K.B.build();
  }

  const has = (k) => k === 'sprint' || k === 'midget' || k === 'mod' || k === 'mower';
  function build(kind, bodyHex, accentHex, lv) {
    const K = kit(bodyHex, accentHex, lv || {});
    return kind === 'mower' ? mower(K) : kind === 'mod' ? modified(K) : kind === 'sprint' ? openCar(K, SPRINT, true) : openCar(K, MIDGET, false);
  }
  /* sorties d'échappement [x, y, z] : sur les côtés, devant les roues arrière (flammes, 15zf-extras.js) */
  const EXH = { sprint: [[0.58, 0.45, -0.42], [-0.58, 0.45, -0.42]], midget: [[-0.5, 0.37, -0.32]], mod: [[0.73, 0.2, -0.62], [-0.73, 0.2, -0.62]] };
  return { has, build, kit, EXH };
})();

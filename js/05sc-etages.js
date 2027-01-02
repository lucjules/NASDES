'use strict';
/* =====================================================================
   05sc. KART EN SALLE À DEUX ÉTAGES (docs/SALLES.md) : la dalle, les rampes, les piliers, et les deux salles qui s'en servent
   La hauteur de la piste : d.etages = true et d.niveaux = [[segment, part, hauteur], …] (Track.configure, 03-track.js).
   fiche `salle`, en plus de 05sb-salles.js :
     dalle   { y, x0, x1, z0, z1, ep } : plancher de l'étage du haut (m, comptés depuis le coin x-, z- de la piste ; absent : jusqu'au mur). Il s'ouvre tout seul
             là où une rampe le traverse. Sans dalle, la piste du haut est une passerelle sur poteaux.
     lumBas  [entre deux néons, sous un néon] : lumière sous la dalle · pont, garde, liser : couleurs du dessous des rampes, des garde-corps, du trait lumineux
     tole    les deux gris des plaques de la passerelle (facultatif)
   ===================================================================== */
Object.assign(CFG.career.skies, {
  parking: { bg: 0x14181d, hemi: 0.98, sun: 0.42, sol: 0x8f9aa0, sunCol: 0xe6f2ff, tint: 0x74828c, el: 80, az: 15, nt: 0, cov: 1 },
  parkingN: { bg: 0x06080c, hemi: 0.3, sun: 0.1, sunCol: 0x9fd8ff, sol: 0x35505c, tint: 0x1a222a, el: 80, az: 15, nt: 0, cov: 1 },
  usine: { bg: 0x1d1a17, hemi: 1.0, sun: 0.55, sol: 0xa79a88, sunCol: 0xffe6c2, tint: 0x857a6c, el: 72, az: 35, nt: 0, cov: 1 },
  usineN: { bg: 0x0a0806, hemi: 0.3, sun: 0.12, sunCol: 0xffa060, sol: 0x5a4632, tint: 0x241c14, el: 72, az: 35, nt: 0, cov: 1 }
});
Object.assign(TRACKS, {
  /* sous un immeuble : on part au moins deux, on se faufile sous une dalle basse, une hélice d'un tour et demi monte au moins un, et une longue rampe redescend au départ */
  parking: Object.assign({}, TRACKS.halle, { id: 'parking', name: 'Parking Moins-Deux', width: 7.5, lapEst: 43, speedGoal: 29, field: 9, gripK: 1, asph: [0x575c62, 0x52575d], etages: true,
    niveaux: [[8, 1, 0], [9, 0.5, 2.8], [10, 0.02, 5.2], [18, 0.12, 5.2], [19, 0.97, 0]],
    salle: { record: 'La Taupe', h: 9.4, marge: [9, 8, 8, 14], ciel: 'parking', echo: [0.5, 0.68, 3600], lum: [0.8, 1.16], lumBas: [0.74, 1.3], pas: 13, pend: 0.35, neon: true, lampe: 0xe8f6ff, sol: 0x7a8086, mur: 0x9aa3a8, bande: 0x1fa37a, plafond: 0x596067, blocs: [0x1fa37a, 0xe8eef0], filet: 0x3dffc0,
      dalle: { y: 5.2, x0: 22, x1: 86, z1: 47.5, ep: 0.5 }, pont: 0x8a9096, garde: 0xf2b134, liser: 0x3dffc0 },
    segs: [['S', 70], ['A', 90, 9, 0], ['S', 2], ['A', 90, 9, 0], ['S', 38], ['A', -90, 9, 0], ['S', 2.5], ['A', -90, 9, 0], ['S', 64], ['A', 540, 11, 0], ['S', 66], ['A', 90, 9, 0], ['S', 1.5], ['A', 90, 9, 0], ['S', 30], ['A', -90, 9, 0], ['S', 1], ['A', -90, 9, 0], ['S', 60], ['A', 180, 12, 0]] }),
  /* une usine arrêtée le soir : on roule entre les machines, puis une rampe raide mène à une passerelle qui repasse au-dessus du premier virage */
  usine: Object.assign({}, TRACKS.halle, { id: 'usine', name: 'Usine Haute', width: 8, lapEst: 31, speedGoal: 30, field: 9, gripK: 0.98, asph: [0x6a6560, 0x65605b], etages: true,
    niveaux: [[8, 0, 0], [8, 1, 4.5], [14, 0, 4.5], [16, 0.9, 0]],
    salle: { record: 'Contremaître Kovac', h: 11.5, marge: [9, 9, 9, 14], ciel: 'usine', echo: [0.45, 0.62, 2600], lum: [0.66, 1.14], pas: 16, pend: 0.9, sol: 0x847a6e, mur: 0x9c8a74, bande: 0xd9822b, plafond: 0x6a6258, blocs: [0xf2b134, 0x2a2d32], filet: 0xffa040,
      pont: 0x59606a, garde: 0xf2b134, liser: 0xffa040, tole: [0x8b929b, 0x7d848d] },
    segs: [['S', 84], ['A', 90, 9, 0], ['S', 6], ['A', 90, 9, 0], ['S', 22], ['A', -90, 9, 0], ['S', 4], ['A', -90, 9, 0], ['S', 40], ['A', -90, 9, 0], ['S', 16], ['A', -90, 9, 0], ['S', 60], ['A', -90, 9, 0], ['S', 8], ['A', 90, 9, 0], ['S', 22], ['A', 90, 11, 0], ['S', 18], ['A', 90, 9, 0]] })
});
SALLES.push('parking', 'usine'); TRACK_ORDER.push('parking', 'usine'); addTracks('kart', ['parking', 'usine']);

const Etages = (() => {
  const C = (h) => rgb(h), UP = [0, 1, 0], DOWN = [0, -1, 0], RANG = 6.5;          // RANG : écart entre deux rangées de néons sous la dalle (m)
  /* ---------- la dalle, en cases de 1,5 m environ ; ouverte autour des rampes ---------- */
  function plan(H, q) {
    const x0 = q.x0 == null ? H.x0 : H.tx0 + q.x0, x1 = q.x1 == null ? H.x1 : H.tx0 + q.x1, z0 = q.z0 == null ? H.z0 : H.tz0 + q.z0, z1 = q.z1 == null ? H.z1 : H.tz0 + q.z1, nx = Math.round((x1 - x0) / 1.5), nz = Math.round((z1 - z0) / 1.5), px = (x1 - x0) / nx, pz = (z1 - z0) / nz, trou = new Uint8Array(nx * nz);
    for (const p of H.P) { if (p[2] < 0.35 || p[2] > q.y - 0.01) continue;
      for (let i = Math.max(0, Math.floor((p[0] - 8 - x0) / px)); i < nx && x0 + i * px < p[0] + 8; i++) for (let j = Math.max(0, Math.floor((p[1] - 8 - z0) / pz)); j < nz && z0 + j * pz < p[1] + 8; j++) {
        const dx = x0 + (i + 0.5) * px - p[0], dz = z0 + (j + 0.5) * pz - p[1]; if (Math.abs(dx * p[3] + dz * p[4]) < Track.HW + 1.8 + 0.4 * px && Math.abs(dx * p[4] - dz * p[3]) < 0.6 + px / 2) trou[j * nx + i] = 1; } }
    const la = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && !trou[j * nx + i];
    return { y: q.y, ep: q.ep || 0.4, x0, x1, z0, z1, nx, nz, px, pz, la, a: (x, z) => la(Math.floor((x - x0) / px), Math.floor((z - z0) / pz)) };
  }
  /* lumière peinte sous la dalle : des bandes claires sous les rangées de néons */
  const lum = (H, x, z) => lerp(H.S.lumBas[0], H.S.lumBas[1], 0.5 + 0.5 * Math.cos(TAU * ((z - H.dalle.z0) / RANG - 0.5)));
  /* une piste passe-t-elle à moins de r mètres de (x, z), entre les hauteurs a et b ? */
  const passe = (H, x, z, r, a, b) => { for (const p of H.P) if (p[2] > a && p[2] < b && (p[0] - x) ** 2 + (p[1] - z) ** 2 < r * r) return true; return false; };

  function batir(c) {
    const { H, S, LV } = c, Q = H.dalle; H.poteaux = [];
    if (Q) plancher(c, Q); rampes(c);
  }
  function plancher(c, Q) {
    const { H, S, LV, B, D, LA, put, lit, BOX } = c, F = C(S.sol), F2 = F.map((v) => v * 0.965), S1 = C(S.plafond).map((v) => Math.min(1, v * 1.75)), BO = C(S.pont || 0x8a9096), GA = C(S.garde || 0xf2b134), y = Q.y - 0.03, yb = Q.y - Q.ep, X = (i) => Q.x0 + i * Q.px, Z = (j) => Q.z0 + j * Q.pz;
    const bord = (ax, az, bx, bz, n) => {          // tranche de la dalle, et son garde-corps, sauf là où la piste la franchit
      const mx = (ax + bx) / 2, mz = (az + bz) / 2; D.quad([ax, yb, az], [ax, y, az], [bx, y, bz], [bx, yb, bz], lit(BO, mx, mz, 0.9), n);
      if (LV < 0 || passe(H, mx, mz, Track.HW + 1.2, Q.y - 0.35, Q.y + 0.5)) return; const L = Math.hypot(bx - ax, bz - az), r = Math.atan2(-(bz - az), bx - ax);
      for (const h of LV >= 1 ? [0.55, 1.05] : [1.05]) put(BOX, mx - n[0] * 0.12, y + h, mz - n[2] * 0.12, L + 0.06, 0.06, 0.06, r, GA); put(BOX, ax - n[0] * 0.12, y + 0.52, az - n[2] * 0.12, 0.06, 1.06, 0.06, r, GA); if (LV >= 1) put(BOX, mx - n[0] * 0.12, y + 0.08, mz - n[2] * 0.12, L, 0.16, 0.03, r, GA.map((v) => v * 0.8));
    };
    for (let j = 0; j < Q.nz; j++) for (let i = 0; i < Q.nx; i++) { if (!Q.la(i, j)) continue; const a = X(i), b = X(i + 1), e = Z(j), f = Z(j + 1), mx = (a + b) / 2, mz = (e + f) / 2;
      B.quad([a, y, e], [a, y, f], [b, y, f], [b, y, e], lit(((i >> 1) + (j >> 1)) & 1 ? F : F2, mx, mz), UP); D.quad([a, yb, e], [b, yb, e], [b, yb, f], [a, yb, f], S1.map((v) => v * lerp(0.8, 1.1, 0.5 + 0.5 * Math.cos(TAU * ((mz - Q.z0) / RANG - 0.5)))), DOWN);
      if (!Q.la(i - 1, j) && a > H.x0 + 0.1) bord(a, f, a, e, [-1, 0, 0]); if (!Q.la(i + 1, j) && b < H.x1 - 0.1) bord(b, e, b, f, [1, 0, 0]); if (!Q.la(i, j - 1) && e > H.z0 + 0.1) bord(a, e, b, e, [0, 0, -1]); if (!Q.la(i, j + 1) && f < H.z1 - 0.1) bord(b, f, a, f, [0, 0, 1]); }
    /* poutres sous la dalle, tous les 7,5 m environ, d'un bord à l'autre ou jusqu'à l'ouverture */
    if (LV >= 0) for (let i = 2; i < Q.nx; i += 5) for (let j = 0; j < Q.nz;) { if (!Q.la(i, j) || !Q.la(i - 1, j)) { j++; continue; } let k = j; while (k < Q.nz && Q.la(i, k) && Q.la(i - 1, k)) k++; put(BOX, X(i), yb - 0.2, (Z(j) + Z(k)) / 2, 0.36, 0.42, Z(k) - Z(j), 0, S1.map((v) => v * 0.9)); j = k; }
    /* rangées de néons */
    const LP = C(S.lampe || 0xf4fbff); for (let z = Q.z0 + RANG / 2; z < Q.z1; z += RANG) for (let i = 0; i < Q.nx; i += 5) { const x = X(i) + 3.1 * Q.px; if (!Q.a(x, z) || !Q.a(x + 1, z) || !Q.a(x - 1, z)) continue; put(BOX, x, yb - 0.09, z, 2.6, 0.06, 0.16, 0, LP, LA); if (LV >= 1) put(BOX, x, yb - 0.035, z, 2.7, 0.07, 0.3, 0, C(0xc9d0d6)); }
    /* piliers : là où aucune piste ne passe ; ils traversent la dalle si l'étage du haut est libre aussi */
    for (let i = 2; i < Q.nx; i += 5) for (let z = Q.z0 + 5; z < Q.z1 - 1; z += 7.5) for (const e of [0, 1.6, -1.6, 3]) { const x = X(i), zz = z + e; if (!Q.a(x, zz) || passe(H, x, zz, Track.HW + 2.3, -1, 1.2)) continue;
      const haut = !passe(H, x, zz, Track.HW + 2.3, Q.y - 1.2, Q.y + 1); put(BOX, x, (haut ? H.h : yb) / 2, zz, 0.5, haut ? H.h : yb, 0.5, 0, lit(C(S.mur), x, zz, 0.95, 0)); for (const y0 of haut ? [0, Q.y] : [0]) { put(BOX, x, y0 + 0.62, zz, 0.54, 0.5, 0.54, 0, GA); put(BOX, x, y0 + 0.62, zz, 0.55, 0.16, 0.55, 0, C(0x22262c)); } H.poteaux.push([x, zz, haut]); break; }
  }
  /* rampes et passerelles : le dessous, les flancs (pleins près du sol), un trait lumineux, des poteaux */
  function rampes(c) {
    const { H, S, LV, D, FI, put, lit, CYL, BOX } = c, Q = H.dalle, N = Math.round(Track.total / 1.5), ds = Track.total / N, P0 = C(S.pont || 0x8a9096), LI = C(S.liser || 0x37e0ff), GA = C(S.garde || 0xf2b134), f = {}, X = []; let ld = -99;
    for (let i = 0; i <= N; i++) { const s = i * ds; Track.frame(s, f); X.push([f.x, f.z, f.lx, f.lz, Track.elevAt(s), Barriers.outer(s) - 0.52, Barriers.inner(s) + 0.52]); }
    const pt = (q, l, y) => [q[0] + q[2] * l, y, q[1] + q[3] * l], ep = 0.34;
    for (let i = 0; i < N; i++) {
      const a = X[i], b = X[i + 1], h = (a[4] + b[4]) / 2; if (h < 0.1 || (Q && h > Q.y - 0.05 && Q.a((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))) continue; const plein = h < 1.25, ya = plein ? 0 : a[4] - ep, yb = plein ? 0 : b[4] - ep, m = lit(P0, a[0], a[1], 1, a[4] - 1.5);
      if (!plein) D.quad(pt(a, a[5], ya), pt(b, b[5], yb), pt(b, b[6], yb), pt(a, a[6], ya), m.map((v) => v * 0.72), DOWN);
      for (const [k, sd] of [[5, -1], [6, 1]]) { const n = [a[2] * sd, 0, a[3] * sd]; D.quad(pt(a, a[k], ya), pt(a, a[k], a[4] + 0.02), pt(b, b[k], b[4] + 0.02), pt(b, b[k], yb), m, n);
        if (LV >= 0) FI.quad(pt(a, a[k] + sd * 0.02, a[4] - 0.2), pt(a, a[k] + sd * 0.02, a[4] - 0.11), pt(b, b[k] + sd * 0.02, b[4] - 0.11), pt(b, b[k] + sd * 0.02, b[4] - 0.2), LI, n);
        /* garde-corps ajouré au-dessus des blocs, là où l'on domine la salle */
        if (LV >= 1 && h > 1.6) { const A = pt(a, a[k] - sd * 0.06, a[4]), E = pt(b, b[k] - sd * 0.06, b[4]), L = Math.hypot(E[0] - A[0], E[2] - A[2]), r = Math.atan2(-(E[2] - A[2]), E[0] - A[0]), mx = (A[0] + E[0]) / 2, my = (A[1] + E[1]) / 2, mz = (A[2] + E[2]) / 2; for (const y of [0.85, 1.15]) put(BOX, mx, my + y, mz, L + 0.05, 0.05, 0.05, r, GA); if (!(i & 1)) put(BOX, A[0], A[1] + 0.85, A[2], 0.06, 0.66, 0.06, r, GA); } }
      if (!plein && h > 1.7 && i * ds - ld > 6) { ld = i * ds; for (const [k, sd] of [[5, -1], [6, 1]]) { const p = pt(a, a[k] + sd * 0.3, 0); if (p[0] < H.x0 + 0.4 || p[0] > H.x1 - 0.4 || p[2] < H.z0 + 0.4 || p[2] > H.z1 - 0.4 || passe(H, p[0], p[2], Track.HW + 1.95, -1, h - 0.6)) continue; put(CYL, p[0], (a[4] - ep) / 2, p[2], 0.26, a[4] - ep, 0.26, 0, m); put(CYL, p[0], 0.1, p[2], 0.6, 0.2, 0.6, 0, GA); const w = pt(a, a[k] - sd * 0.5, 0); put(BOX, (p[0] + w[0]) / 2, a[4] - ep - 0.08, (p[2] + w[2]) / 2, 0.9, 0.16, 0.2, Math.atan2(-(w[2] - p[2]), w[0] - p[0]), m); } }
    }
  }
  /* un grand panneau écrit (numéro d'étage) : une image pour tous les exemplaires */
  function panneau(parent, txt, col, L, w, h) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w); const g = cv.getContext('2d'); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 ' + Math.round(cv.height * 0.86) + 'px Arial,sans-serif'; g.fillText(txt, 128, cv.height * 0.54);
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: Miroir.suivi(cv, srgbTex(new THREE.CanvasTexture(cv))), transparent: true, depthWrite: false, fog: false }), L.length), M = new THREE.Matrix4(); L.forEach(([x, y, z, r], i) => m.setMatrixAt(i, M.makeRotationY(r).setPosition(x, y, z))); m.computeBoundingSphere(); m.userData.noLift = m.userData.plain = true; parent.add(m);
  }

  /* voitures garées : une coque arrondie par sorte (berline, citadine, haute), peinte à part du reste (vitres, roues, feux) ; toutes les voitures d'une sorte en deux dessins.
     L : [x, y, z, cap, sorte, peinture, lumière] */
  const SORTES = [          // demi-coque : [z, haut, demi-largeur, bas] de l'arrière à l'avant ; toit : ceinture, hauteur, z des quatre coins [bas arrière, haut arrière, haut avant, bas avant], demi-largeur en bas et en haut ; roues : rayon, z arrière, z avant
    { c: [[-2.2, 0.66, 0.7, 0.42], [-2.1, 0.88, 0.81, 0.3], [-1.45, 0.94, 0.87, 0.24], [-0.3, 0.92, 0.88, 0.22], [0.85, 0.9, 0.88, 0.22], [1.55, 0.8, 0.86, 0.24], [2.05, 0.68, 0.79, 0.3], [2.2, 0.52, 0.68, 0.38]], t: [0.89, 1.4, [-1.75, -0.95, 0.2, 1.05], 0.8, 0.61], r: [0.32, -1.32, 1.36] },
    { c: [[-1.78, 0.66, 0.68, 0.42], [-1.7, 0.94, 0.78, 0.3], [-1.1, 0.97, 0.82, 0.24], [0.1, 0.94, 0.83, 0.22], [0.95, 0.9, 0.82, 0.22], [1.4, 0.8, 0.79, 0.26], [1.72, 0.64, 0.73, 0.32], [1.82, 0.5, 0.64, 0.38]], t: [0.9, 1.47, [-1.66, -1.4, 0.3, 1.12], 0.75, 0.6], r: [0.3, -1.12, 1.18] },
    { c: [[-2.15, 0.76, 0.76, 0.5], [-2.07, 1.04, 0.86, 0.38], [-1.4, 1.08, 0.91, 0.32], [0, 1.06, 0.92, 0.3], [1, 1.03, 0.91, 0.3], [1.6, 0.96, 0.89, 0.32], [2.02, 0.84, 0.83, 0.38], [2.14, 0.62, 0.72, 0.46]], t: [1.01, 1.68, [-2.02, -1.75, 0.3, 1.1], 0.84, 0.68], r: [0.37, -1.3, 1.32] }
  ];
  function sorte(q) {
    const P = [], I = [], n = 11, W1 = [1, 1, 1], VI = C(0x141a21), CA = C(0x15171b), G = new GeoBuilder(), M = new THREE.Matrix4(), quad = (a, b, c, d, col, h) => G.quad(a, b, c, d, col, h);
    for (const [z, h, w, b] of q.c) for (let k = 0; k < n; k++) { const e = k < 5 ? k : 10 - k, sd = k < 5 ? -1 : 1, m = (b + h) / 2; P.push(...(k === 5 ? [0, h + 0.03, z] : [sd * w * [0.86, 0.97, 1, 0.97, 0.86][e], [b, b + 0.09, m, h - 0.08, h][e], z])); }
    const m = q.c.length; for (let j = 0; j < m - 1; j++) for (let k = 0; k < n; k++) { const k2 = (k + 1) % n, a = j * n + k, b = j * n + k2, c = a + n, d = b + n; I.push(a, c, b, b, c, d); } for (let k = 1; k < n - 1; k++) { I.push(0, k, k + 1); const e = (m - 1) * n; I.push(e, e + k + 1, e + k); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g = g.toNonIndexed();
    /* pavillon et montants peints ; vitres sombres un peu en retrait */
    const [y0, y1, [a, b, c, d], w0, w1] = q.t, T = new GeoBuilder(), pt = (sd, u, z0, z1, e) => [sd * (lerp(w0, w1, u) + e), lerp(y0, y1, u), lerp(z0, z1, u)];
    T.quad([-w1, y1, b], [-w1, y1, c], [0, y1 + 0.035, c - 0.03], [0, y1 + 0.035, b + 0.03], W1, UP); T.quad([w1, y1, b], [w1, y1, c], [0, y1 + 0.035, c - 0.03], [0, y1 + 0.035, b + 0.03], W1, UP);
    for (const [z0, z1, s] of [[a, b, -1], [d, c, 1]]) { quad([-w0, y0, z0], [w0, y0, z0], [w1, y1, z1], [-w1, y1, z1], VI, [0, 0.4, s]); }
    for (const sd of [-1, 1]) { const N = [sd, 0.3, 0], Z = [a, b, c, d]; quad(pt(sd, 0, a, b, 0), pt(sd, 1, a, b, 0), pt(sd, 1, d, c, 0), pt(sd, 0, d, c, 0), VI, N);
      const mt = (z0, z1, l) => T.quad(pt(sd, 0, z0 - l / 2, z1 - l / 2, 0.012), pt(sd, 1, z0 - l / 2, z1 - l / 2, 0.012), pt(sd, 1, z0 + l / 2, z1 + l / 2, 0.012), pt(sd, 0, z0 + l / 2, z1 + l / 2, 0.012), W1, N); mt(Z[0] + 0.1, Z[1] + 0.06, 0.24); mt(Z[3] - 0.05, Z[2] - 0.03, 0.09); mt(lerp(a, d, 0.5) - 0.08, lerp(b, c, 0.47), 0.09); for (const [z0, z1, s] of [[a, b, -1], [d, c, 1]]) { const o = s * 0.02; T.quad(pt(sd, 0, z0 + o, z1 + o, -0.07), pt(sd, 1, z0 + o, z1 + o, -0.06), pt(sd, 1, z0 + o, z1 + o, 0.012), pt(sd, 0, z0 + o, z1 + o, 0.012), W1, [0, 0.4, s]); }
      T.quad([sd * w1, y1, b], [sd * w1, y1, c], [sd * (w1 + 0.012), y1 - 0.06, c + 0.02], [sd * (w1 + 0.012), y1 - 0.06, b - 0.02], W1, N); }
    /* passages de roue, roues et jantes ; phares, feux, plaques, bas de caisse */
    const CY = new THREE.CylinderGeometry(1, 1, 1, 14).rotateZ(Math.PI / 2), DQ = new THREE.CircleGeometry(1, 14), lw = Math.max(...q.c.map((v) => v[2])), bx = (x, y, z, sx, sy, sz, col) => G.addGeo(new THREE.BoxGeometry(sx, sy, sz), M.makeTranslation(x, y, z), () => col, 0), r = q.r[0];
    const disque = (sd, x, z, k, col) => { M.makeRotationY(sd * Math.PI / 2).scale(new THREE.Vector3(k, k, 1)).setPosition(sd * x, r, z); G.addGeo(DQ, M, () => col, 0); };
    for (const z of [q.r[1], q.r[2]]) for (const sd of [-1, 1]) { disque(sd, lw + 0.004, z, r + 0.05, C(0x0b0c0e)); G.addGeo(CY, M.makeScale(0.2, r, r).setPosition(sd * (lw - 0.08), r, z), () => C(0x1d1e21), 0); disque(sd, lw + 0.024, z, r * 0.66, C(0x9aa1a8)); disque(sd, lw + 0.028, z, r * 0.24, C(0x3a3f45)); }
    const av = q.c[q.c.length - 2], ar = q.c[1]; for (const sd of [-1, 1]) { bx(sd * av[2] * 0.68, av[1] - 0.13, av[0] + 0.055, 0.32, 0.1, 0.12, C(0xe4ebef)); bx(sd * ar[2] * 0.82, ar[1] - 0.13, ar[0] + 0.03, 0.3, 0.17, 0.2, C(0xa81f26)); bx(sd * (w0 + 0.1), y0 + 0.07, d - 0.24, 0.16, 0.12, 0.09, CA); }
    bx(0, av[3] + 0.1, q.c[q.c.length - 1][0] - 0.05, 1.0, 0.13, 0.16, CA); bx(0, ar[1] - 0.24, q.c[0][0] + 0.03, 0.5, 0.11, 0.08, C(0xe8e6da)); bx(0, 0.24, (q.r[1] + q.r[2]) / 2, lw * 1.7, 0.12, q.r[2] - q.r[1] - 0.7, CA);
    const TG = T.build(); TG.computeVertexNormals(); const H = new THREE.BufferGeometry(); H.setAttribute('position', new THREE.Float32BufferAttribute([...g.attributes.position.array, ...TG.attributes.position.array], 3)); H.setAttribute('normal', new THREE.Float32BufferAttribute([...g.attributes.normal.array, ...TG.attributes.normal.array], 3));
    const R = G.build(); return [H, R];
  }
  function garees(parent, L) {
    const M = new THREE.Matrix4(), K = new THREE.Color();
    SORTES.forEach((q, j) => { const l = L.filter((v) => v[4] === j); if (!l.length) return; const [H, R] = sorte(q);
      for (const [g, mat, col] of [[H, new THREE.MeshPhongMaterial({ shininess: 60, specular: 0x30343a }), 1], [R, new THREE.MeshLambertMaterial({ vertexColors: true }), 0]]) { const m = new THREE.InstancedMesh(g, mat, l.length); l.forEach(([x, y, z, r, , p, lu], i) => { m.setMatrixAt(i, M.makeRotationY(r).setPosition(x, y, z)); if (col) { const v = linArr(p); K.setRGB(v[0] * lu, v[1] * lu, v[2] * lu); } else K.setRGB(lu, lu, lu); m.setColorAt(i, K); }); m.computeBoundingSphere(); m.userData.noLift = m.userData.plain = true; parent.add(m); } });
  }

  Object.assign(Salles.DECOR, {
    parking(c) {
      const { H, S, LV, put, put3, glow, lit, rnd, parent, BOX, CYL } = c, Q = H.dalle, VE = C(S.bande), WH = C(0xe8edf0), PEINT = [0xb9bec4, 0x4a5057, 0xe6e8ea, 0x8d2b32, 0x2d4f86, 0x7b828a, 0x23272c, 0xdfe2e4, 0xb58f3c, 0x5f7466].map(C);
      /* voitures garées, sur les deux niveaux, dans leurs cases peintes */
      const auto = (x, y, z, r, k) => { const l = lit([1, 1, 1], x, z, 1, y)[0]; AU.push([x, y, z, r, rnd(k, 73) < 0.42 ? 0 : rnd(k, 73) < 0.75 ? 1 : 2, PEINT[(rnd(k, 71) * PEINT.length) | 0], l]); }, AU = [];
      const zt = H.tz1 - 9, hx = H.tx1 - 11;
      for (const [y, a, b] of [[0, -1, 1.2], [Q.y, Q.y - 0.6, Q.y + 1]]) for (let x = H.x0 + 3; x < H.x1 - 2; x += 2.75) for (let z = H.z0 + 2.9; z < zt; z += 5.6) {
        if (passe(H, x, z, Track.HW + 4.2, a, b) || (y ? [[-1.3, -2.6], [1.3, -2.6], [-1.3, 2.6], [1.3, 2.6]].some(([u, w]) => !Q.a(x + u, z + w)) : passe(H, x, z, Track.HW + 3.4, 1.2, 2.4) || Math.hypot(x - hx, z - H.tz0 - 11) < 15 || (z > H.tz1 - 22 && x < H.tx0 + 10))) continue;
        const k = Math.round(x * 13 + z * 7 + y * 5); for (const e of [-1.37, 1.37]) put(BOX, x + e, y + 0.005, z, 0.09, 0.02, 4.8, 0, lit(WH, x, z, 0.9, y)); if (H.poteaux.some((p) => Math.abs(p[0] - x) < 1.2 && Math.abs(p[1] - z) < 2.6) || rnd(k, 75) > 0.62) continue; auto(x, y, z, rnd(k, 77) < 0.5 ? 0 : Math.PI, k); } garees(parent, AU);
      /* le noyau de l'hélice : un gros pilier rond, une bande de couleur par mètre et demi, de la lumière qui monte */
      { const xh = H.tx1 - 11 , zh = H.tz0 + 11; const G2 = new THREE.CylinderGeometry(0.5, 0.5, 1, 28); put(G2, xh, H.h / 2, zh, 8.4, H.h, 8.4, 0, lit(C(S.mur), xh, zh, 0.9)); for (let y = 0.9; y < H.h - 0.4; y += 1.5) put(G2, xh, y, zh, 8.5, 0.34, 8.5, 0, VE); if (LV >= 1) for (let k = 0; k < 40; k++) { const a = k / 40 * TAU * 1.5; glow(xh + Math.cos(a) * 4.27, 0.8 + k * 0.19, zh + Math.sin(a) * 4.27, 0.12, 0.12, 0.7, -a, C(S.liser)); } }
      /* numéros d'étage aux murs, sorties de secours, tuyaux et gaines au plafond bas */
      { const z = H.z0 + 0.06, bas = [], haut = []; for (let x = H.x0 + 14; x < H.x1 - 8; x += 26) { bas.push([x, 2.9, z, 0]); haut.push([x, Q.y + 2.2, z, 0]); } bas.push([H.x0 + 0.06, 3, (H.z0 + H.z1) / 2, Math.PI / 2]); haut.push([H.x1 - 0.06, Q.y + 2.2, H.z1 - 14, -Math.PI / 2]); panneau(parent, '−2', '#f4f7f8', bas, 4.2, 2.1); panneau(parent, '−1', '#ffd23f', haut, 4.2, 2.1); }
      const yb = Q.y - Q.ep; if (LV >= 0) for (const [z, r, col] of [[Q.z0 + 9.2, 0.2, 0xb3202c], [Q.z0 + 9.9, 0.13, 0xb3202c], [Q.z0 + 29.6, 0.46, 0xaab2b8]]) for (let i = 0; i < Q.nx; i++) { const x = Q.x0 + (i + 0.5) * Q.px; if (Q.la(i, Math.floor((z - Q.z0) / Q.pz))) put3(CYL, x, yb - 0.5 - r / 2, z, r, Q.px + 0.02, r, 0, 0, Math.PI / 2, C(col)); }
      for (const [x, y, z] of [[H.x0 + 0.2, 3.1, H.z1 - 9], [H.x1 - 0.2, 3.1, H.z1 - 7], [H.x1 - 0.2, Q.y + 2.6, H.z0 + 26]]) glow(x, y, z, 0.12, 0.35, 1.1, 0, C(0x5cff9d));
      /* des curieux au garde-corps de l'étage, au-dessus du départ */
      for (let k = 0; k < [4, 8, 14, 18][clamp(LV, 0, 3)]; k++) { const x = lerp(Q.x0 + 2, Q.x1 - 3, rnd(k, 81)), z = Q.z1 - 0.7 - rnd(k, 83) * 0.6; if (Q.a(x, z) && !passe(H, x, z, Track.HW + 2.2, Q.y - 1, Q.y + 1)) c.personne(x, Q.y - 0.03, z, rnd(k, 85) - 0.5, k + 500); }
    },
    usine(c) {
      const { H, S, LV, put, put3, glow, lit, rnd, BOX, CYL } = c, DK = C(0x24282e), VT = [0x3f6b57, 0x4a6076, 0x7a4b38].map(C), STEEL = C(0x9aa3ad), CU = C(0xb06a3a), JA = C(0xf2b134), CH = C(0xff7a2a), P = [];
      const place = (x, z, r, h) => !P.some((p) => Math.hypot(p[0] - x, p[1] - z) < p[2] + r) && !passe(H, x, z, Track.HW + 2 + r, -1, h + 0.9) && x - r > H.x0 && x + r < H.x1 && z - r > H.z0 && z + r < H.tz1 - 7;
      /* presses, cuves et tours : basses sous la passerelle, hautes ailleurs */
      const presse = (x, z, k) => { const v = lit(VT[k % 3], x, z), h = 2.5 + rnd(k, 91) * 0.5; put(BOX, x, 0.35, z, 3, 0.7, 2.4, 0, DK); for (const e of [-1.15, 1.15]) put(BOX, x + e, h / 2 + 0.3, z, 0.5, h, 1.7, 0, v); put(BOX, x, h + 0.35, z, 3, 0.8, 2, 0, v); put3(CYL, x, h - 0.35, z, 0.7, 1.1, 0.7, 0, 0, 0, STEEL); put(BOX, x, h - 1, z, 1.5, 0.25, 1.4, 0, STEEL); put(BOX, x, 0.8, z, 1.6, 0.2, 1.5, 0, STEEL); if (LV >= 1) { for (let a = 0; a < 5; a++) put(BOX, x - 1.2 + a * 0.6, 0.72, z + 1.22, 0.3, 0.14, 0.03, 0, a & 1 ? DK : JA); put(BOX, x + 1.6, 1.25, z + 0.9, 0.3, 0.55, 0.24, 0, JA); glow(x + 1.6, 1.32, z + 1.03, 0.16, 0.08, 0.02, 0, C(k & 1 ? 0x5cff9d : 0xff5a4a)); } };
      const cuve = (x, z, k) => { const h = 3.4 + rnd(k, 93) * 1.6, v = lit(k & 1 ? CU : STEEL, x, z); for (const e of [-0.8, 0.8]) for (const g of [-0.8, 0.8]) put(BOX, x + e, 0.5, z + g, 0.16, 1, 0.16, 0, DK); put(CYL, x, h / 2 + 0.8, z, 2.6, h - 0.8, 2.6, 0, v); put(CYL, x, h + 0.55, z, 1.9, 0.35, 1.9, 0, v); for (const y of [1.3, h]) put(CYL, x, y, z, 2.68, 0.1, 2.68, 0, DK); if (LV >= 1) { put(CYL, x, (h + H.h) / 2, z, 0.3, H.h - h - 0.6, 0.3, 0, v); put(BOX, x + 1.36, h * 0.6, z, 0.1, h * 0.9, 0.5, 0, JA); } };
      const L = []; for (let x = H.x0 + 3; x < H.x1 - 2; x += 1.3) for (let z = H.z0 + 3; z < H.tz1 - 6; z += 1.3) L.push([x, z, rnd(x * 3.1, z * 1.7)]); L.sort((a, b) => a[2] - b[2]);
      let k = 0; for (const [x, z] of L) { if (k >= (LV >= 1 ? 52 : 18)) break; if (k % 3 !== 2 && place(x, z, 2, 3.4)) { presse(x, z, k++); P.push([x, z, 2.3]); } else if (place(x, z, 1.7, 5.8)) { cuve(x, z, k++); P.push([x, z, 1.9]); } }
      /* caisses de pièces et bidons dans les coins qui restent */
      for (const [x, z, q] of L) { if (P.length > (LV >= 1 ? 130 : 45)) break; if (!place(x, z, 0.8, 1.4)) continue; if (q < 0.5) { put(BOX, x, 0.42, z, 1.2, 0.7, 0.9, 0, lit(C(0x5d6b7a), x, z)); put(BOX, x, 0.72, z, 1.05, 0.16, 0.76, 0, lit(CU, x, z)); } else for (const [u, w] of [[-0.32, -0.3], [0.34, -0.2], [0, 0.36]]) put(CYL, x + u, 0.45, z + w, 0.58, 0.9, 0.58, 0, lit(q < 0.75 ? C(0x2d6fa8) : C(0xa83a2d), x, z)); P.push([x, z, 1]); }
      /* le four, au fond : la seule chose encore allumée */
      { const x = H.x0 + 1.6, z = (H.z0 + H.z1) / 2 - 2; put(BOX, x, 2.4, z, 3, 4.8, 7, 0, lit(C(0x5a4a40), x + 3, z)); for (const e of [-1.9, 0, 1.9]) { glow(x + 1.52, 1.7, z + e, 0.05, 1, 1.2, 0, CH); put(BOX, x + 1.55, 1.7, z + e, 0.08, 0.08, 1.3, 0, DK); } put(CYL, x, 7.6, z, 1.5, 6, 1.5, 0, lit(CU, x + 3, z)); }
      /* pont roulant en haut, crochet au repos ; tuyaux le long des murs ; verrières éteintes */
      { const x = H.tx0 + 58; put(BOX, x, H.h - 1.6, (H.z0 + H.z1) / 2, 0.7, 0.9, H.z1 - H.z0 - 0.6, 0, JA); put(BOX, x, H.h - 2.3, H.z0 + 15, 1.6, 0.8, 1.8, 0, DK); put(CYL, x, H.h - 3.2, H.z0 + 15, 0.05, 1.4, 0.05, 0, STEEL); put(BOX, x, H.h - 4, H.z0 + 15, 0.3, 0.5, 0.2, 0, JA); }
      for (const [y, r, col] of [[H.h - 2.6, 0.5, CU], [H.h - 3.3, 0.3, STEEL], [H.h - 3.8, 0.2, C(0x3f7a5a)]]) put3(CYL, (H.x0 + H.x1) / 2, y, H.z0 + 0.6, r, H.x1 - H.x0 - 0.4, r, 0, 0, Math.PI / 2, lit(col, (H.x0 + H.x1) / 2, H.z0 + 3));
      for (let x = H.x0 + 8; x < H.x1 - 6; x += 12) { put(BOX, x, H.h - 0.6 - 1.8, H.z0 + 0.1, 7, 2.6, 0.1, 0, C(0x2d3a48)); for (let e = -3; e <= 3; e += 1.5) put(BOX, x + e, H.h - 2.4, H.z0 + 0.17, 0.1, 2.6, 0.06, 0, DK); }
      /* rubans jaune et noir au pied de la rampe et sur la passerelle qui croise le premier virage */
      const f = {}; for (const s of [Track.segPos(8, 0.12)]) { Track.frame(s, f); for (const sd of [-1, 1]) { const x = f.x + f.lx * sd * (Track.HW + 2.6), z = f.z + f.lz * sd * (Track.HW + 2.6); if (!H.libre(x, z, -0.2)) continue; put(BOX, x, 1.6, z, 0.2, 3.2, 0.2, 0, JA); for (let y = 0.3; y < 3; y += 0.6) put(BOX, x, y, z, 0.22, 0.26, 0.22, 0, DK); glow(x, 3.3, z, 0.4, 0.4, 0.4, 0, CH); } }
    }
  });
  return { plan, lum, batir, passe };
})();

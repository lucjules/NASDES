'use strict';
/* =====================================================================
   15q1. KITS DE CARROSSERIE ET LOOKS TOUT PRÊTS (fil 1.5 ; docs/FICHE-VOITURES.md)
   - Un kit est mesuré sur la carrosserie (nez, flancs, arches, arrière) : le même code habille toutes les voitures fermées,
     sans une ligne par voiture. Il fait partie de la tôle : il se cabosse, et la lame avant part avec le pare-chocs.
   - Un look règle d'un coup les couleurs, le motif, les jantes, le kit, les néons, la fumée et les autocollants.
   Rien ici ne change la conduite.
   ===================================================================== */
const Kits = (() => {
  const DARK = [0.07, 0.075, 0.085], LAMP = [0.96, 0.9, 0.62];
  /* lip : lame avant ; skirt : bas de caisse ; arch : élargisseurs ; diff : extracteur ; duck : becquet ; can : ailettes ; rally : phares longue portée et bavettes (longueurs en mètres) */
  const K = [null, { lip: 0.07, skirt: 0.045, diff: 1 }, { lip: 0.08, skirt: 0.07, arch: 0.075 }, { lip: 0.12, skirt: 0.07, arch: 0.045, duck: 0.11, diff: 1, col: 1 }, { lip: 0.15, skirt: 0.05, can: 1, diff: 1.3 }, { lip: 0.03, arch: 0.05, rally: 1 }];
  const ok = (kind) => Panneaux.ok({ kind });
  function add(g, kind, id, accHex, wheels) {
    const Q = K[id]; if (!Q || !ok(kind) || CarLOD.lv < 1 || wheels.length < 4) return;
    const P = g.attributes.position.array, mk = g.userData.mask, pt = g.userData.part, n = P.length / 3, acc = rgb(accHex == null ? 0xffffff : accHex), trim = Q.col ? acc : DARK;
    const cast = (ax, ia, ib, a, b, s) => STICKERS.cast(P, mk, pt, ax, ia, ib, a, b, s);
    let zf = -9, zr = 9, r = 0.3, yF = 9, yR = 9, yS = 9; for (const w of wheels) { zf = Math.max(zf, w.z); zr = Math.min(zr, w.z); r = Math.max(r, w.y); }
    for (let i = 0; i < n; i++) { if (mk[i] < 0.5 || (pt && pt[i])) continue; const y = P[i * 3 + 1], z = P[i * 3 + 2], x = Math.abs(P[i * 3]); if (x > 0.9 * r * 3) continue; if (z > zf + r * 1.05) yF = Math.min(yF, y); else if (z < zr - r * 1.05) yR = Math.min(yR, y); else if (z > zr + r * 1.3 && z < zf - r * 1.3) yS = Math.min(yS, y); }
    yF = clamp(yF, 0.08, r * 1.3); yR = clamp(yR, 0.1, r * 1.3); yS = clamp(yS, 0.08, r * 1.3);
    const front = (x) => { let b = null; for (const y of [0.03, 0.12, 0.22, 0.34]) { const z = cast(2, 0, 1, x, yF + y, 1); if (z != null && (b == null || z > b)) b = z; } return b; };
    const back = (x) => { let b = null; for (const y of [0.05, 0.16, 0.3]) { const z = cast(2, 0, 1, x, yR + y, -1); if (z != null && (b == null || z < b)) b = z; } return b; };
    const side = (y, z, s) => cast(0, 2, 1, z, y, s), top = (x, z) => cast(1, 0, 2, x, z, 1);
    const B = new GeoBuilder(), pan = [], M = new THREE.Matrix4(), part = (id2, fn) => { const a = B.p.length / 3; fn(); for (let i = a; i < B.p.length / 3; i++) pan[i] = id2; };
    const box = (w, h, d, x, y, z, c) => B.addGeo(new THREE.BoxGeometry(w, h, d), M.makeTranslation(x, y, z), () => c);
    if (Q.lip) part(PART.bumpF, () => {          // le contour du nez, un peu plus loin
      const E = []; for (let x = 0; x <= 1.3; x += 0.1) { const z = front(x); if (z == null || z < zf + r * 0.7) break; E.push([x, z]); } if (E.length < 3) return;
      for (const s of [-1, 1]) for (let i = 0; i + 1 < E.length; i++) {
        const [x0, z0] = E[i], [x1, z1] = E[i + 1], y0 = yF - 0.012, y1 = yF + 0.018, e = Q.lip, c = i > E.length - 4 && !Q.col ? acc : trim, a = (x, y, z) => [s * x, y, z];
        B.quad(a(x0, y1, z0 - 0.12), a(x1, y1, z1 - 0.12), a(x1, y1, z1 + e), a(x0, y1, z0 + e), c, [0, 1, 0]); B.quad(a(x0, y0, z0 - 0.12), a(x1, y0, z1 - 0.12), a(x1, y0, z1 + e), a(x0, y0, z0 + e), DARK, [0, -1, 0]);
        B.quad(a(x0, y0, z0 + e), a(x1, y0, z1 + e), a(x1, y1, z1 + e), a(x0, y1, z0 + e), c, [0, 0, 1]);
        if (i === E.length - 2) { B.quad(a(x1, y0, z1 - 0.12), a(x1, y0, z1 + e), a(x1, y1, z1 + e), a(x1, y1, z1 - 0.12), c, [s, 0, 0]); if (e > 0.06) B.quad(a(x1, y0, z1 - 0.08), a(x1, y0, z1 + e), a(x1, y1 + 0.1, z1 + e * 0.5), a(x1, y1 + 0.1, z1 - 0.08), c, [s, 0, 0]); }          // dérive au bout
      }
    });
    if (Q.skirt) for (const s of [1, -1]) {
      const a = zr + r * 1.18, b = zf - r * 1.18, N = 8, X = []; if (b - a < 0.5) break;
      for (let i = 0; i <= N; i++) { const z = a + (b - a) * i / N; let x = null; for (const y of [0.05, 0.12, 0.2]) { const v = side(yS + y, z, s); if (v != null && (x == null || v * s > x * s)) x = v; } X.push([x, z]); }
      const e = Q.skirt * s, y0 = yS - 0.02, y1 = yS + 0.09;
      for (let i = 0; i < N; i++) { const [x0, z0] = X[i], [x1, z1] = X[i + 1]; if (x0 == null || x1 == null) continue;
        B.quad([x0 + e, y0, z0], [x1 + e, y0, z1], [x1 + e, y1 - 0.03, z1], [x0 + e, y1 - 0.03, z0], trim, [s, 0, 0]); B.quad([x0 + e, y1 - 0.03, z0], [x1 + e, y1 - 0.03, z1], [x1 - e * 0.3, y1, z1], [x0 - e * 0.3, y1, z0], acc, [0, 1, 0]); B.quad([x0 + e, y0, z0], [x1 + e, y0, z1], [x1 - s * 0.05, y0, z1], [x0 - s * 0.05, y0, z0], DARK, [0, -1, 0]); }
      for (const [x, z, d] of [[X[0][0], a, -1], [X[N][0], b, 1]]) if (x != null) B.quad([x - s * 0.05, y0, z], [x + e, y0, z], [x + e, y1 - 0.03, z], [x - s * 0.05, y1, z], trim, [0, 0, d]);
    }
    if (Q.arch) for (const w of wheels) {
      const s = Math.sign(w.x) || 1, R = w.y, r1 = R * 1.07, r2 = r1 + 0.1, N = CarLOD.lv > 2 ? 16 : 10, X = []; let xm = 0;
      for (let i = 0; i <= N; i++) { const t = -0.12 + (Math.PI + 0.24) * i / N, y = R + Math.sin(t) * (r2 + 0.01), z = w.z + Math.cos(t) * (r2 + 0.01), v = y > yS ? side(y, z, s) : null; X.push([v == null ? null : v * s, t]); if (v != null) xm = Math.max(xm, v * s); }
      if (xm < Math.abs(w.x) - 0.12 || X.filter((q) => q[0] != null).length < N * 0.6) continue;          // roues hors de la caisse (monster truck) : rien à élargir
      const xo = xm + Q.arch; let last = xm; for (const q of X) { if (q[0] == null || q[0] < xm - 0.16) q[0] = last; last = q[0]; }
      part(w.z > 0 ? (s > 0 ? PART.wingL : PART.wingR) : 0, () => { for (let i = 0; i < N; i++) {
        const [xa, ta] = X[i], [xb, tb] = X[i + 1], p = (x, q, t) => [s * x, Math.max(0.1, R + Math.sin(t) * q), w.z + Math.cos(t) * q], h = [s, Math.sin((ta + tb) / 2) * 0.8, Math.cos((ta + tb) / 2) * 0.8];
        B.quad(p(xo, r1, ta), p(xo, r1, tb), p(xo - 0.008, r1 + 0.03, tb), p(xo - 0.008, r1 + 0.03, ta), trim, h); B.quad(p(xo - 0.008, r1 + 0.03, ta), p(xo - 0.008, r1 + 0.03, tb), p(xb - 0.006, r2, tb), p(xa - 0.006, r2, ta), trim, h); B.quad(p(xo, r1, ta), p(xo, r1, tb), p(xm - 0.08, r1, tb), p(xm - 0.08, r1, ta), DARK, [0, -h[1], -h[2]]);
      } });
    }
    if (Q.diff) part(PART.bumpR, () => {
      const z = back(0); if (z == null || z > zr - r * 0.5) return; let w = 0.6; while (w > 0.3 && back(w) == null) w -= 0.05; const k = Q.diff, zi = Math.min(z + 0.42, zr - r * 0.2), zo = z - 0.05 * k, y0 = yR - 0.03, y1 = yR + 0.08 * k;
      B.quad([-w, y0, zi], [w, y0, zi], [w, y1, zo], [-w, y1, zo], DARK, [0, -1, 0]); B.quad([-w, y0 + 0.015, zi], [w, y0 + 0.015, zi], [w, y1 + 0.015, zo], [-w, y1 + 0.015, zo], DARK, [0, 1, 0]); B.quad([-w, y1, zo], [w, y1, zo], [w, y1 + 0.015, zo], [-w, y1 + 0.015, zo], acc, [0, 0, -1]);
      for (let i = -2; i <= 2; i++) { const x = i * w / 2.1; for (const d of [-1, 1]) B.quad([x + d * 0.006, y0, zi], [x + d * 0.006, Math.max(0.07, y0 - 0.01), zo], [x + d * 0.006, y1, zo], [x + d * 0.006, y0 + 0.01, zi], DARK, [d, 0, 0]); B.quad([x - 0.006, Math.max(0.07, y0 - 0.01), zo], [x + 0.006, Math.max(0.07, y0 - 0.01), zo], [x + 0.006, y1, zo], [x - 0.006, y1, zo], acc, [0, 0, -1]); }
    });
    if (Q.duck) part(PART.trunk, () => {
      let z0 = 9; for (let i = 0; i < n; i++) if (mk[i] > 0.5 && !(pt && pt[i]) && P[i * 3 + 2] < z0) z0 = P[i * 3 + 2];
      const X = []; for (let i = 0; i <= 10; i++) { const x = -0.75 + 0.15 * i; X.push([x, top(x, z0 + 0.1)]); } const ym = X[5][1]; if (ym == null || ym > r * 3.6) return;
      for (let i = 0; i < 10; i++) { const [x0, a] = X[i], [x1, b] = X[i + 1]; if (a == null || b == null || Math.abs(a - ym) > 0.2 || Math.abs(b - ym) > 0.2) continue; const e = Q.duck;
        B.quad([x0, a - 0.01, z0 + 0.2], [x1, b - 0.01, z0 + 0.2], [x1, b + e, z0 - 0.02], [x0, a + e, z0 - 0.02], trim, [0, 1, 0.5]); B.quad([x0, a - 0.04, z0 + 0.03], [x1, b - 0.04, z0 + 0.03], [x1, b + e, z0 - 0.02], [x0, a + e, z0 - 0.02], DARK, [0, 0, -1]); }
    });
    if (Q.can) part(PART.bumpF, () => { for (const s of [1, -1]) for (const y of [0.16, 0.3]) { const z = zf + r * 1.25, v = side(yF + y, z, s); if (v == null) continue; const Y = yF + y, a = [v - s * 0.02, Y + 0.05, z - 0.06], b = [v - s * 0.03, Y, z + 0.2], c = [v + s * 0.1, Y + 0.06, z - 0.05]; B.tri(a, b, c, acc, [0, 1, 0]); B.tri([a[0], a[1] - 0.008, a[2]], [b[0], b[1] - 0.008, b[2]], [c[0], c[1] - 0.008, c[2]], DARK, [0, -1, 0]); } });
    if (Q.rally) {
      const z1 = front(0); if (z1 != null) part(PART.hood, () => { for (const x of [-0.42, -0.15, 0.15, 0.42]) { const z = z1 - 0.3, y = top(x, z); if (y == null || y > r * 4) continue; const c = new THREE.CylinderGeometry(0.1, 0.085, 0.09, CarLOD.lv > 2 ? 18 : 10).rotateX(Math.PI / 2); B.addGeo(c, M.makeTranslation(x, y + 0.1, z), (cx, cy, cz, nx, ny, nz) => (nz > 0.8 ? LAMP : DARK)); } });
      for (const w of wheels) { const s = Math.sign(w.x) || 1, z = w.z - w.y * 1.14, v = side(w.y + 0.06, w.z - w.y * 1.25, s); if (v != null && Math.abs(v) > 0.4) box(0.24, w.y * 0.95, 0.018, v - s * 0.12, w.y * 0.72, z, acc); }
    }
    if (!B.p.length) return;
    const h = B.build(), A = h.attributes, kp = (g.userData.kp = new Uint8Array(n + B.p.length / 3)); for (let i = 0; i < pan.length; i++) kp[n + i] = pan[i] || 0;
    Chassis.append(g, { p: A.position.array, c: A.color.array, nrm: A.normal.array, mt: A.aMtl ? A.aMtl.array : null, m: h.userData.mask, q: h.userData.part }); h.dispose();
  }

  /* ---------- looks tout prêts ---------- */
  const st = (s, c, z, u, v, r, a) => ({ s, c, z, u, v, r, a: a || 0 });
  const LOOKS = [
    ['Nuit électrique', { bc: 0x0d1020, ac: 0x22e5ff, pat: 'diago', rim: 1, rimSt: 6, kit: 3, smk: 6, neon: 0, lamp: 2, hc1: 0x0d1020, hc2: 0x22e5ff, hpat: 1, stk: [st(2, 0x22e5ff, 1, 3, 0, 3)] }],
    ['Requin', { bc: 0x6f8596, ac: 0xf2f4f7, pat: 'half', z3: 0xf2f4f7, rim: 1, rimSt: 3, kit: 1, smk: 1, neon: -1, hc1: 0x6f8596, hc2: 0xffffff, hpat: 2, stk: [st(14, 0xffffff, 1, 4, -1, 4)] }],
    ['Jungle', { bc: 0x5d6b2f, ac: 0xb59a5c, z3: 0x2c3018, pat: 'camo', rim: 5, rimSt: 9, kit: 5, smk: 5, neon: -1, lamp: 1, hc1: 0x5d6b2f, hc2: 0xb59a5c, hpat: 0, stk: [st(9, 0xf2f4f7, 0, 0, 0, 3)] }],
    ['Zèbre', { bc: 0xf6f6f2, ac: 0x14151a, pat: 'zebre', rim: 1, rimSt: 1, kit: 1, smk: 10, neon: 7, hc1: 0xf6f6f2, hc2: 0x14151a, hpat: 1, stk: [] }],
    ['Bonbon', { bc: 0xff7ab8, ac: 0x7fe3ff, pat: 'losange', rim: 3, rimSt: 4, kit: 2, smk: 9, neon: 1, hc1: 0xff7ab8, hc2: 0xffffff, hpat: 2, stk: [st(4, 0xffffff, 0, 0, 0, 4)] }],
    ['Peinture fraîche', { bc: 0xf7f7f2, ac: 0xff4fa0, z3: 0x2fb8ff, pat: 'splash', rim: 6, rimSt: 7, kit: 2, smk: 3, neon: 3, hc1: 0xff4fa0, hc2: 0x2fb8ff, hpat: 2, stk: [] }],
    ['Course d\'autrefois', { bc: 0x12472f, ac: 0xf2e6c2, pat: 'nez', rim: 3, rimSt: 5, kit: 0, smk: 0, neon: -1, lamp: 1, tyre: 3, hc1: 0xf2e6c2, hc2: 0x12472f, hpat: 1, stk: [st(1, 0xffffff, 0, 0, 0, 4)] }],
    ['Fantôme', { bc: 0xe8ecf2, ac: 0x8b93a6, pat: 'fadeV', z3: 0x3a3f52, rim: 1, rimSt: 2, kit: 4, smk: 1, neon: 4, lamp: 3, hc1: 0xe8ecf2, hc2: 0x3a3f52, hpat: 3, stk: [st(10, 0xffffff, 0, 0, 0, 4), st(10, 0x3a3f52, 1, 4, 0, 2)] }],
    ['Porte-bonheur', { bc: 0x0f7a3d, ac: 0xffd23f, pat: 'stripe', rim: 2, rimSt: 7, kit: 1, smk: 5, neon: 2, hc1: 0xffd23f, hc2: 0x0f7a3d, hpat: 1, stk: [st(11, 0xffd23f, 1, 4, 0, 3), st(11, 0x0f7a3d, 0, 0, 0, 3)] }],
    ['Pleine lave', { bc: 0x19120f, ac: 0xff5a1a, pat: 'fadeD', z3: 0xffc61a, rim: 5, rimSt: 6, kit: 3, smk: 3, neon: 3, lamp: 4, hc1: 0x19120f, hc2: 0xff5a1a, hpat: 2, stk: [st(3, 0xffc61a, 1, 4, 0, 3)] }]
  ];
  const look = (i) => { const L = LOOKS[i]; if (!L) return null; return Object.assign({ z3: -1, lamp: 0, tyre: 0, hc1: -1, hc2: -1, suit: -1, glv: -1, wing: 0 }, L[1], { pat: LIVERY.PATTERNS.findIndex((p) => p.id === L[1].pat) }); };
  const card = (m) => '<div class="pcard" data-gs="color"><h3>' + T('LOOKS TOUT PRÊTS') + '</h3><div class="chips">' + LOOKS.map((L, i) => '<div class="chip' + (liveryOk(m, 'first_finish') ? '' : ' lock') + '" data-pn="cu.look:' + i + '" role="button"><i class="tsw" style="background:linear-gradient(135deg,' + hex6(L[1].bc) + ' 55%,' + hex6(L[1].ac) + ' 55%)"></i>' + T(L[0]) + '</div>').join('') + '</div><div class="note">' + T('Un look change tout d\'un coup : couleurs, motif, jantes, kit, néons, fumée et autocollants. Tu peux ensuite retoucher chaque détail.') + '</div></div>';
  return { ok, add, K, LOOKS, look, card };
})();
Object.assign(I18N.en, {
  'KIT DE CARROSSERIE': 'BODY KIT', 'FUMÉE DES PNEUS': 'TYRE SMOKE', 'LOOKS TOUT PRÊTS': 'READY-MADE LOOKS',
  'Kit d\'origine': 'Stock body', 'Kit sport': 'Sport kit', 'Kit large': 'Wide kit', 'Kit de rue': 'Street kit', 'Kit d\'endurance': 'Endurance kit', 'Kit de rallye': 'Rally kit',
  'Le kit se pose sur toutes les voitures fermées, dans toutes les catégories. Il ne change rien à la conduite, et il s\'arrache dans les chocs.': 'The kit fits every closed car, in every category. It changes nothing in the handling, and it can be torn off in a crash.',
  'Cette voiture n\'a pas de carrosserie fermée : le kit se verra sur tes autres voitures.': 'This car has no closed bodywork: the kit will show on your other cars.',
  'Fumée normale': 'Normal smoke', 'Fumée blanche épaisse': 'Thick white smoke', 'Rouge': 'Red', 'Orange': 'Orange', 'Jaune': 'Yellow', 'Vert': 'Green', 'Cyan': 'Cyan', 'Bleu': 'Blue', 'Violet': 'Purple', 'Rose': 'Pink', 'Noir': 'Black', 'Arc-en-ciel': 'Rainbow',
  'Elle sort quand les pneus glissent ou se bloquent sur le bitume.': 'It comes out when the tyres slide or lock up on tarmac.',
  'Un look change tout d\'un coup : couleurs, motif, jantes, kit, néons, fumée et autocollants. Tu peux ensuite retoucher chaque détail.': 'A look changes everything at once: colours, pattern, rims, kit, neons, smoke and stickers. You can then adjust every detail.',
  'Termine une première course pour ouvrir les looks.': 'Finish a first race to unlock the looks.', 'Look posé : {n}': 'Look applied: {n}', 'Look posé : {n}. Une partie se gagne encore : {l}': 'Look applied: {n}. Some parts are still to be earned: {l}', 'Kit de carrosserie': 'Body kit', 'Fumée des pneus': 'Tyre smoke',
  'Nuit électrique': 'Electric night', 'Requin': 'Shark', 'Jungle': 'Jungle', 'Zèbre': 'Zebra', 'Bonbon': 'Candy', 'Peinture fraîche': 'Fresh paint', 'Course d\'autrefois': 'Old-time racing', 'Fantôme': 'Ghost', 'Porte-bonheur': 'Lucky charm', 'Pleine lave': 'Full lava',
  'Camouflage': 'Camouflage', 'Zébrures': 'Zebra stripes', 'Grands losanges': 'Large diamonds', 'Rayures de biais': 'Slanted stripes', 'Éclaboussures': 'Splashes', 'Nez peint': 'Painted nose', 'Toile d\'araignée': 'Spider web', 'Coulées de lave': 'Lava flows', 'Écailles': 'Scales',
  'Turbine': 'Turbine', 'Cinq en Y': 'Five Y-spokes', 'Disque ajouré': 'Drilled disc', 'Pétales': 'Petals', 'Crâne': 'Skull', 'Patte': 'Paw', 'Trèfle': 'Clover', 'Grand soleil': 'Big sun', 'Flèche': 'Arrow', 'Dents de requin': 'Shark teeth', 'Cible': 'Target',
  'Kits de carrosserie': 'Body kits', 'Fumées': 'Smokes', 'Jantes {n}': '{n} rims', 'Fumée {n}': '{n} smoke', 'Néon arc-en-ciel': 'Rainbow neon'
});

'use strict';
/* =====================================================================
   5pa. ARBRES EN VOLUME (refonte F1 25, lot 12 · docs/NATURE.md)
   Avant : des images plates tournées vers la caméra (l'arbre pivotait quand on passait) et, au bord de la piste, des boules et des cônes.
   Maintenant, un seul système pour tous les arbres du jeu :
   - de près (R mètres selon le niveau), un vrai arbre : tronc, branches et feuillage en touffes, fixe dans le monde ;
   - plus loin, une image de ce même arbre prise sous 8 angles : on voit le côté qui fait face, et il change quand on tourne autour.
   Les deux listes sont complémentaires : `inNear` (ici) et la même formule dans le shader des images.
   add(x, z, espèce, hauteur, couleur, y) pendant la construction du décor, flush(parent) à la fin, step(caméra) avant chaque rendu.
   ===================================================================== */
const Arbres = (() => {
  /* 0 feuillu, 1 chêne, 2 sapin, 3 peuplier, 4 bouleau, 5 buisson, 6 sapin enneigé, 7 broussaille sèche, 8 pin parasol, 9 palmier,
     10 saule pleureur, 11 fougère, 12 arbre taillé en boule (bacs), 13 cactus, 14 roseaux */
  const NSP = 15, VIEWS = 8, CASE = 1.04;          // CASE : côté de la case de l'image, pour un arbre de hauteur 1
  /* R : rayon des arbres en volume (m) ; R0 : rayon du modèle détaillé ; px : côté d'une case de l'image */
  const LV = [{ R: 0, R0: 0, px: 96 }, { R: 45, R0: 0, px: 128 }, { R: 75, R0: 26, px: 160 }, { R: 120, R0: 48, px: 224 }];
  let list = [], live = null, pris = [];

  /* ---------- feuillage peint (4 × 3 cases de 256) : 0 feuilles larges, 1 rameaux de sapin, 2 rameaux enneigés, 3 écorce, 4 petites feuilles, 5 broussaille, 6 masse sombre, 7 palme, 8 rameaux tombants (saule), 9 fronde (fougère), 10 peau de cactus, 11 roseaux ---------- */
  let rn = 1; const R = () => { rn = (rn + 0x6D2B79F5) | 0; let t = Math.imul(rn ^ (rn >>> 15), 1 | rn); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hsl = (h, s, l) => 'hsl(' + h.toFixed(1) + ',' + s.toFixed(1) + '%,' + l.toFixed(1) + '%)';
  const FOND = [[74, 104, 46], [40, 62, 36], [92, 118, 112], [92, 72, 54], [96, 122, 58], [122, 110, 70], [44, 68, 34], [66, 108, 44], [112, 132, 62], [58, 100, 42], [78, 112, 66], [96, 108, 58]];          // couleur des bords transparents : pas de liseré noir
  function leaf(x, px, py, l, w, a, c) { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.45, -w, l, 0); x.quadraticCurveTo(l * 0.45, w, 0, 0); x.fill(); x.restore(); }
  /* une touffe : des rameaux de feuilles autour de plusieurs centres, bord irrégulier (jamais un rond) */
  function clump(x, n, l0, l1, wk, hue, sat, lo, hi) {
    const S = []; for (let i = 0; i < 11; i++) { const a = i * 2.39996 + R(), d = 20 + (i / 11) * 58; S.push([128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 26 + R() * 22, a]); }
    for (let i = 0; i < n; i++) {
      const k = i / n, q = S[(R() * S.length) | 0], a = R() * 6.283, d = Math.pow(R(), 0.7) * q[2], l = l0 + R() * (l1 - l0), up = clamp((150 - (q[1] + Math.sin(a) * d)) / 170, 0, 1);
      leaf(x, q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d, l, l * wk, q[3] + (R() - 0.5) * 3, hsl(hue + (R() - 0.5) * 22, sat + (R() - 0.5) * 14, lo + (hi - lo) * clamp(k * 0.55 + up * 0.25 + (R() - 0.35) * 0.4, 0, 1)));
    }
  }
  function bough(x, snow) {          // une jupe de rameaux : pleine en haut, dentelée en bas ; chaque rameau est fait de fines aiguilles
    x.lineCap = 'round';
    for (let row = 0; row < 6; row++) for (let i = 0; i < 15; i++) {
      const y0 = -14 + row * 32 + R() * 18, px = (i + R()) * 256 / 15, l = 66 + R() * 40, lean = (R() - 0.5) * 26, hu = 118 + R() * 24, li = 11 + row * 1.6 + R() * 7;
      for (const o of [-256, 0, 256]) for (let q = 0; q < 17; q++) {
        const t = q / 16, bx = px + o + lean * t, by = Math.min(246, y0 + l * t), w = 15 * (1 - t * 0.72);
        if (bx < -24 || bx > 280) continue;
        for (const s of [-1, 1]) { x.strokeStyle = snow && t > 0.12 && t < 0.72 && hash2(i * 7 + q, row) < 0.62 ? hsl(205, 20, 84 + hash2(q, i) * 12) : hsl(hu, 26, li + (1 - t) * 5 + hash2(q + s, i) * 6); x.lineWidth = snow ? 3.6 : 2.7; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + s * w, Math.min(254, by + 9 + t * 5)); x.stroke(); }
      }
    }
  }
  const CELL = [
    (x) => clump(x, 1050, 13, 23, 0.3, 92, 32, 11, 41),
    (x) => bough(x, false),
    (x) => bough(x, true),
    (x) => { x.fillStyle = '#6a5340'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { x.fillStyle = R() < 0.5 ? 'rgba(30,20,12,.35)' : 'rgba(190,165,135,.22)'; x.fillRect(R() * 256, R() * 256, 3 + R() * 7, 20 + R() * 60); } },
    (x) => clump(x, 1200, 9, 16, 0.36, 82, 34, 15, 47),
    (x) => { for (let i = 0; i < 130; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.4, l = 90 + R() * 130; x.strokeStyle = hsl(44 + R() * 22, 26, 26 + R() * 28); x.lineWidth = 2 + R() * 2.5; x.beginPath(); x.moveTo(128 + (R() - 0.5) * 50, 256); x.quadraticCurveTo(128 + Math.cos(a) * l * 0.4, 256 + Math.sin(a) * l * 0.7, 128 + Math.cos(a) * l, 256 + Math.sin(a) * l); x.stroke(); } },
    (x) => { x.fillStyle = 'rgb(38,58,28)'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 420; i++) leaf(x, R() * 256, R() * 256, 22 + R() * 18, 8, R() * 6.283, hsl(96 + R() * 14, 34, 11 + R() * 12)); },
    (x) => { x.strokeStyle = '#7d8a4a'; x.lineWidth = 6; x.beginPath(); x.moveTo(128, 256); x.lineTo(128, 6); x.stroke(); for (let y = 8; y < 246; y += 6) for (const s of [-1, 1]) leaf(x, 128, y + 8, Math.min(118, 40 + (y / 256) * 150 * (y > 170 ? 1.1 - (y - 170) / 110 : 1)), 6, s > 0 ? -0.55 + R() * 0.15 : Math.PI + 0.55 - R() * 0.15, hsl(96 + R() * 12, 40, 22 + R() * 20)); },
    (x) => { for (let i = 0; i < 19; i++) {          // rameaux tombants : de fines tiges et leurs feuilles étroites, pointes à des hauteurs différentes
      const px = 6 + (i + R() * 0.9) * 13, l = 120 + R() * 134, lean = (R() - 0.5) * 16, li = 24 + R() * 18, hu = 70 + R() * 16; x.strokeStyle = hsl(62, 30, 30); x.lineWidth = 1.4; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + lean, l * 0.96); x.stroke();
      for (let y = -6; y < l; y += 5.2) for (const s of [-1, 1]) leaf(x, px + lean * y / l, y, 13 + R() * 7, 2.5, Math.PI / 2 - s * (0.35 + R() * 0.35), hsl(hu + (R() - 0.5) * 10, 38, li + (y / l) * 9 + R() * 7)); } },
    (x) => { x.strokeStyle = '#6d8a3a'; x.lineWidth = 4; x.beginPath(); x.moveTo(128, 256); x.lineTo(128, 4); x.stroke();          // fronde : folioles dentelées, larges au tiers, fines au bout
      for (let y = 4; y < 252; y += 8.5) { const t = 1 - y / 256, l = 116 * Math.min(1, Math.pow(t / 0.14, 0.6)) * Math.pow(1 - t, 0.62) * (0.92 + R() * 0.14), w = Math.max(3, 8 * Math.min(1, l / 60)), li = 20 + R() * 9 + (1 - t) * 5; for (const s of [-1, 1]) { const a = s > 0 ? -0.34 : Math.PI + 0.34; leaf(x, 128, y, l, w, a, hsl(100 + R() * 10, 44, li)); for (let q = 0.15; q < 0.95; q += 7 / Math.max(14, l)) for (const e of [-1, 1]) leaf(x, 128 + Math.cos(a) * l * q, y + Math.sin(a) * l * q, w * 1.25 * (1 - q * 0.6), 2.6, a + e * 0.8, hsl(98 + R() * 14, 42, li + 3 + R() * 10)); } } },
    (x) => { for (let i = 0; i < 256; i++) { const k = Math.abs(((i / 256 * 14) % 1) - 0.5) * 2; x.fillStyle = hsl(112 - k * 14, 27, 40 - k * k * 24); x.fillRect(i, 0, 1, 256); } for (let i = 0; i < 14; i++) for (let y = 4; y < 256; y += 13) { const px = i * 256 / 14, py = y + (i & 1) * 6; x.strokeStyle = 'rgba(238,228,196,.75)'; x.lineWidth = 1.1; for (let a = 0; a < 5; a++) { const an = a * 1.26 + i; for (const o of [0, 256]) { x.beginPath(); x.moveTo(px + o, py); x.lineTo(px + o + Math.cos(an) * 5, py + Math.sin(an) * 5); x.stroke(); } } } },
    (x) => { for (let i = 0; i < 64; i++) { const px = 128 + (R() - 0.5) * 190, l = 110 + R() * 125, b = (R() - 0.5) * 60 + (px - 128) * 0.28; x.strokeStyle = hsl(66 + R() * 28, 34, 20 + R() * 24); x.lineWidth = 2.2 + R() * 2.4; x.beginPath(); x.moveTo(px, 256); x.quadraticCurveTo(px + b * 0.15, 256 - l * 0.6, px + b, 256 - l); x.stroke(); }
      for (let i = 0; i < 9; i++) { const px = 50 + R() * 156, y = 14 + R() * 60; x.strokeStyle = '#7a7a44'; x.lineWidth = 2; x.beginPath(); x.moveTo(px, 256); x.lineTo(px, y); x.stroke(); x.strokeStyle = '#5a3a22'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, y + 8); x.lineTo(px, y + 34); x.stroke(); x.lineCap = 'butt'; } }
  ];
  const ROWS = 3;
  let LEAVES = null;
  function leaves() {
    if (LEAVES) return LEAVES;
    const W = 1024, H = ROWS * 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { willReadFrequently: true });
    for (let k = 0; k < CELL.length; k++) { x.save(); x.translate((k % 4) * 256, (ROWS - 1 - (k >> 2)) * 256); x.beginPath(); x.rect(0, 0, 256, 256); x.clip(); rn = 4177 + k * 7919; CELL[k](x); x.restore(); }
    const s = x.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const a = (y * W + i) * 4, b = ((H - 1 - y) * W + i) * 4, al = s[a + 3], f = FOND[(i >> 8) + (ROWS - 1 - (y >> 8)) * 4], u = al > 40 ? 1 : 0; for (let q = 0; q < 3; q++) out[b + q] = u ? s[a + q] : f[q]; out[b + 3] = al; }
    const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
    return (LEAVES = t);
  }

  /* ---------- modèles : hauteur 1, pied à l'origine ---------- */
  const GEO = new Map();
  function model(sp, fine) {
    const key = sp * 2 + (fine ? 1 : 0); if (GEO.has(key)) return GEO.get(key);
    rn = 1303 + sp * 911;
    const P = [], N = [], U = [], C = [], A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), T = new THREE.Vector3();
    const cell = (k, u, v) => [((k % 4) + 0.012 + u * 0.976) / 4, ((k >> 2) + 0.012 + v * 0.976) / ROWS];
    const quad = (k, a, b, c, d, n, col, uv) => { const Q = uv || [[0, 0], [1, 0], [1, 1], [0, 1]], v = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) { P.push(v[i][0], v[i][1], v[i][2]); const m = Array.isArray(n[0]) ? n[i] : n; N.push(m[0], m[1], m[2]); const w = cell(k, Q[i][0], Q[i][1]); U.push(w[0], w[1]); const e = Array.isArray(col) ? col[i] : col, t = tone; C.push(e * t[0], e * t[1], e * t[2]); } };
    let tone = [1, 1, 1];
    const limb = (a, b, r0, r1, n, col, ec) => {          // tronc ou branche
      A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); B.set(Math.abs(A.y) > 0.9 ? 1 : 0, Math.abs(A.y) > 0.9 ? 0 : 1, 0).cross(A).normalize(); D.crossVectors(A, B);
      const ring = (o, r, i) => { const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t); return [[o[0] + (B.x * c + D.x * s) * r, o[1] + (B.y * c + D.y * s) * r, o[2] + (B.z * c + D.z * s) * r], [B.x * c + D.x * s, 0.25 + B.y * c + D.y * s, B.z * c + D.z * s]]; };
      for (let i = 0; i < n; i++) { const p = ring(a, r0, i), q = ring(a, r0, i + 1), s = ring(b, r1, i + 1), t = ring(b, r1, i); quad(ec || 3, p[0], q[0], s[0], t[0], [p[1], q[1], s[1], t[1]], [col * 0.7, col * 0.7, col, col], [[i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 1], [i / n, 1]]); }
    };
    /* houppier : une masse sombre au centre de chaque lobe, des touffes de feuilles autour, plus claires en haut et dehors */
    const crown = (lobes, n, size, k, cy, ry, lo, hi) => {
      const y0 = cy - ry, H = ry * 2, tot = lobes.reduce((a, l) => a + l[3] * l[3] * l[4], 0), g = new THREE.IcosahedronGeometry(1, 0).attributes.position;
      for (const [lx, ly, lz, r, sy] of lobes) for (let i = 0; i < g.count; i += 3) { const v = [0, 1, 2].map((q) => [lx + g.getX(i + q) * r * 0.66, ly + g.getY(i + q) * r * 0.66 * sy, lz + g.getZ(i + q) * r * 0.66]), nn = [g.getX(i) + g.getX(i + 1) + g.getX(i + 2), g.getY(i) + g.getY(i + 1) + g.getY(i + 2) + 0.6, g.getZ(i) + g.getZ(i + 1) + g.getZ(i + 2)];
        v.forEach((p, q) => { P.push(p[0], p[1], p[2]); N.push(nn[0], nn[1], nn[2]); const w = cell(6, q === 1 ? 1 : 0, q === 2 ? 1 : 0); U.push(w[0], w[1]); const e = lo + (hi - lo) * clamp((p[1] - y0) / H, 0, 1) * 0.7; C.push(e * tone[0], e * tone[1], e * tone[2]); }); }
      for (const [lx, ly, lz, r, sy] of lobes) {
        const m = Math.max(3, Math.round(n * r * r * sy / tot));          // autant de feuilles par surface sur un lobe étiré
        for (let i = 0; i < m; i++) {
          const v = 1 - 2 * (i + 0.5) / m, a = i * 2.39996 + R() * 0.8, h = Math.sqrt(1 - v * v), dx = Math.cos(a) * h, dz = Math.sin(a) * h, k1 = 0.78 + R() * 0.2, p = [lx + dx * r * k1, ly + v * r * k1 * sy, lz + dz * r * k1];
          if (lobes.some((q) => q[0] !== lx && ((p[0] - q[0]) ** 2 + ((p[1] - q[1]) / q[4]) ** 2 + (p[2] - q[2]) ** 2) < (q[3] * 0.55) ** 2)) continue;          // caché dans un autre lobe
          const s = size * (0.8 + R() * 0.45) * (0.7 + r * 1.2);
          A.set(dx + (R() - 0.5) * 1.5, v + (R() - 0.5) * 1.5, dz + (R() - 0.5) * 1.5).normalize(); T.set(R() - 0.5, R() - 0.5, R() - 0.5); B.crossVectors(A, T).normalize().multiplyScalar(s); D.crossVectors(A, B).normalize().multiplyScalar(s);
          const e = (lo + (hi - lo) * clamp((p[1] - y0) / H, 0, 1)) * (0.86 + R() * 0.26), nn = [p[0] * 1.6, (p[1] - cy) * 1.2 + 0.34, p[2] * 1.6];
          quad(k, [p[0] - B.x - D.x, p[1] - B.y - D.y, p[2] - B.z - D.z], [p[0] + B.x - D.x, p[1] + B.y - D.y, p[2] + B.z - D.z], [p[0] + B.x + D.x, p[1] + B.y + D.y, p[2] + B.z + D.z], [p[0] - B.x + D.x, p[1] - B.y + D.y, p[2] - B.z + D.z], nn, e);
        }
      }
    };
    const f = fine ? 1 : 0;
    if (sp === 2 || sp === 6) {          // sapin : jupes de rameaux qui se recouvrent
      limb([0, -0.03, 0], [0, 0.4, 0], 0.024, 0.014, f ? 6 : 4, 0.8);
      const T0 = f ? 14 : 7, S = f ? 9 : 6;
      for (let t = 0; t < T0; t++) {
        const q = t / T0, y1 = 0.1 + q * 0.8, h = f ? 0.17 - q * 0.05 : 0.27 - q * 0.08, r1 = (Math.pow(1 - q, 0.85) * 0.215 + 0.018) * (0.88 + 0.24 * hash2(t, 3)), r0 = r1 * 0.12, ph = t * 1.9, y0 = Math.min(1, y1 + h), dr = (i) => 1 + Math.sin(i * 2.4 + t) * 0.12;
        for (let i = 0; i < S; i++) { const a = ph + i / S * 6.2832, b = ph + (i + 1) / S * 6.2832, ra = r1 * dr(i), rb = r1 * dr((i + 1) % S), n = (x) => [Math.cos(x), 0.75, Math.sin(x)], ya = y1 - 0.02 * Math.sin(i * 1.7), yb = y1 - 0.02 * Math.sin(((i + 1) % S) * 1.7);
          quad(sp === 6 ? 2 : 1, [Math.cos(a) * ra, ya, Math.sin(a) * ra], [Math.cos(b) * rb, yb, Math.sin(b) * rb], [Math.cos(b) * r0, y0, Math.sin(b) * r0], [Math.cos(a) * r0, y0, Math.sin(a) * r0], [n(a), n(b), n(b), n(a)], [1.05 + q * 0.3, 1.05 + q * 0.3, 0.5 + q * 0.5, 0.5 + q * 0.5], [[i / S * 2 % 1, 0], [i / S * 2 % 1 + 2 / S * 0.98 > 1 ? 1 : i / S * 2 % 1 + 2 / S * 0.98, 0], [i / S * 2 % 1 + 2 / S * 0.98 > 1 ? 1 : i / S * 2 % 1 + 2 / S * 0.98, 0.97], [i / S * 2 % 1, 0.97]]); }
      }
    } else if (sp === 9) {          // palmier
      limb([0, -0.03, 0], [0.03, 0.45, 0.01], 0.026, 0.02, f ? 7 : 4, 1); limb([0.03, 0.45, 0.01], [0.05, 0.86, 0.02], 0.02, 0.017, f ? 7 : 4, 1.1);
      const n = f ? 16 : 10; for (let i = 0; i < n; i++) { const a = i * 2.39996, up = 0.13 - (i / n) * 0.16, L = 0.2 + R() * 0.04, c = Math.cos(a), s = Math.sin(a), w = 0.075, o = [0.05, 0.86, 0.02], m = [o[0] + c * L, o[1] + up, o[2] + s * L], e = [o[0] + c * L * 1.75, o[1] + up - 0.12, o[2] + s * L * 1.75], W = (p) => [[p[0] - s * w, p[1], p[2] + c * w], [p[0] + s * w, p[1], p[2] - c * w]], p0 = W(o), p1 = W(m), p2 = W(e), k = 0.85 + R() * 0.35;
        quad(7, p0[0], p0[1], p1[1], p1[0], [c * 0.3, 1, s * 0.3], k * 0.85, [[0, 0], [1, 0], [1, 0.5], [0, 0.5]]); quad(7, p1[0], p1[1], p2[1], p2[0], [c * 0.6, 0.8, s * 0.6], k, [[0, 0.5], [1, 0.5], [1, 1], [0, 1]]); }
    } else if (sp === 7) {          // broussaille
      const n = f ? 7 : 4; for (let i = 0; i < n; i++) { const a = i / n * 3.1416 + R() * 0.3, c = Math.cos(a), s = Math.sin(a), w = 0.55 + R() * 0.2, ox = (R() - 0.5) * 0.25, oz = (R() - 0.5) * 0.25, h = 0.75 + R() * 0.25; quad(5, [ox - c * w, -0.03, oz - s * w], [ox + c * w, -0.03, oz + s * w], [ox + c * w, h, oz + s * w], [ox - c * w, h, oz - s * w], [0, 1, 0], [0.7, 0.7, 1.15, 1.15]); }
    } else if (sp === 10) {          // saule pleureur : tronc court, dôme de feuillage, et des rameaux qui retombent presque jusqu'au sol
      limb([0, -0.03, 0], [0.02, 0.3, 0.01], 0.046, 0.034, f ? 8 : 4, 0.85); for (let i = 0; i < (f ? 6 : 3); i++) { const a = i * 2.4 + 0.3, c = Math.cos(a), s = Math.sin(a), m = [c * 0.13, 0.56, s * 0.13]; limb([0.02, 0.27 + (i % 3) * 0.02, 0.01], m, 0.024, 0.014, 4, 0.8); if (f) limb(m, [c * 0.29, 0.72, s * 0.29], 0.014, 0.006, 3, 0.8); }
      const L = [[0.01, 0.8, 0, 0.17], [0.2, 0.7, 0.07, 0.145], [-0.17, 0.74, 0.13, 0.15], [-0.11, 0.66, -0.2, 0.145], [0.13, 0.76, -0.15, 0.14], [0.04, 0.62, 0.23, 0.135], [-0.26, 0.6, -0.03, 0.12]];
      tone = [1.12, 1.1, 0.78]; crown(L.map((l) => [l[0], l[1], l[2], l[3], 0.8]), f ? 210 : 60, f ? 0.058 : 0.085, 4, 0.72, 0.24, 0.55, 1.2); tone = [1, 1, 1];
      for (const [lx, ly, lz, r] of L) for (let i = 0, n = f ? 11 : 6; i < n; i++) {          // une cascade par masse, plus ou moins longue ; rien vers le tronc
        const a = (i + R() * 0.8) / n * 6.2832, c = Math.cos(a), s = Math.sin(a), o = Math.hypot(lx, lz); if (o > 0.05 && (c * lx + s * lz) / o < -0.45) continue;
        const ww = (f ? 0.05 : 0.085) * (0.75 + R() * 0.5), y0 = ly + r * 0.62, y1 = ly + r * 0.1, y2 = Math.max(0.05, ly - 0.24 - R() * 0.42), r1 = r * (0.98 + R() * 0.2), r2 = r1 + 0.015 + R() * 0.03, k = 0.66 + R() * 0.42, tw = (R() - 0.5) * 1.1, tx = -Math.sin(a + tw) * ww, tz = Math.cos(a + tw) * ww, ym = 0.72;
        const W = (q, y) => { const x = clamp(lx + c * q, -0.48, 0.48), z = clamp(lz + s * q, -0.48, 0.48); return [[x - tx, y, z - tz], [x + tx, y, z + tz]]; }, A0 = W(r * 0.55, y0), A1 = W(r1, y1), A2 = W(r2, y2), nn = [lx + c * 0.3, 0.2, lz + s * 0.3], u = R() * 0.45, v = u + 0.55;
        quad(8, A1[0], A1[1], A0[1], A0[0], nn, [k, k, k * 1.2, k * 1.2], [[u, ym], [v, ym], [v, 1], [u, 1]]); quad(8, A2[0], A2[1], A1[1], A1[0], nn, [k * 0.8, k * 0.8, k, k], [[u, 0], [v, 0], [v, ym], [u, ym]]);
      }
    } else if (sp === 11) {          // fougère : une couronne de frondes arquées qui retombent
      const n = f ? 15 : 9, m = f ? 4 : 2; for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + R() * 0.4, c = Math.cos(a), s = Math.sin(a), t = i / n, L = 0.62 + t * 0.34 + R() * 0.06, top = 0.98 - t * 0.42, w = 0.17 + R() * 0.04, k = 0.82 + R() * 0.34, at = (q) => { const r = 0.03 + L * Math.pow(q, 0.85), y = -0.02 + top * Math.sin(Math.min(1, q * 1.18) * 2.1) * (1 - q * 0.12); return [[c * r + s * w, y - 0.03, s * r - c * w], [c * r - s * w, y - 0.03, s * r + c * w]]; };
        for (let q = 0; q < m; q++) { const u0 = q / m, u1 = (q + 1) / m, P0 = at(u0), P1 = at(u1), n0 = [c * u0 * 0.9, 1, s * u0 * 0.9], n1 = [c * u1 * 0.9, 1, s * u1 * 0.9], e0 = k * (0.45 + u0 * 0.7), e1 = k * (0.45 + u1 * 0.7); quad(9, P0[0], P0[1], P1[1], P1[0], [n0, n0, n1, n1], [e0, e0, e1, e1], [[0, u0], [1, u0], [1, u1], [0, u1]]); }
      }
    } else if (sp === 12) {          // petit arbre de ville taillé : tige droite, tête ronde et serrée
      limb([0, -0.03, 0], [0, 0.56, 0], 0.019, 0.013, f ? 7 : 4, 0.9); crown([[0, 0.73, 0, 0.255, 0.98], [0.05, 0.77, 0.03, 0.2, 1]], f ? 300 : 90, f ? 0.05 : 0.076, 4, 0.73, 0.27, 0.5, 1.2);
    } else if (sp === 14) {          // roseaux : une touffe étroite et dressée
      const n = f ? 6 : 3; for (let i = 0; i < n; i++) { const a = i / n * 3.1416 + R() * 0.3, c = Math.cos(a), s = Math.sin(a), w = 0.3 + R() * 0.12, ox = (R() - 0.5) * 0.3, oz = (R() - 0.5) * 0.3, h = 0.78 + R() * 0.22; quad(11, [ox - c * w, -0.04, oz - s * w], [ox + c * w, -0.04, oz + s * w], [ox + c * w, h, oz + s * w], [ox - c * w, h, oz - s * w], [0, 1, 0], [0.55, 0.55, 1.1, 1.1]); }
    } else if (sp === 13) {          // cactus : colonne côtelée au bout rond, bras coudés
      const col = (o, y1, rr) => { const n = f ? 10 : 6, h = rr * 1.25; let p = o, r0 = rr; const go = (y, r1) => { const q = [o[0], y, o[2]]; limb(p, q, r0, r1, n, 1, 10); p = q; r0 = r1; }; go(y1 - h, rr * 1.04); for (const [r1, t] of (f ? [[0.86, 0.45], [0.56, 0.8], [0.03, 1]] : [[0.62, 0.7], [0.03, 1]])) go(y1 - h + h * t, rr * r1); };
      col([0, -0.03, 0], 1, 0.062); for (const [a, y, l, t] of f ? [[0.5, 0.36, 0.17, 0.78], [3.4, 0.48, 0.15, 0.86], [2.0, 0.3, 0.14, 0.52]] : [[0.5, 0.36, 0.17, 0.78], [3.4, 0.48, 0.15, 0.86]]) { const c = Math.cos(a), s = Math.sin(a), e = [c * (l - 0.03), y + 0.02, s * (l - 0.03)], b = [c * l, y + 0.07, s * l]; limb([0, y - 0.02, 0], e, 0.036, 0.04, f ? 8 : 5, 0.9, 10); limb(e, b, 0.04, 0.041, f ? 8 : 5, 0.95, 10); col(b, t, 0.041); }
    } else if (sp === 5) crown([[0, 0.4, 0, 0.42, 0.95], [0.34, 0.33, 0.12, 0.34, 0.9], [-0.3, 0.34, -0.16, 0.35, 0.9]], f ? 110 : 34, f ? 0.14 : 0.19, 0, 0.42, 0.42, 0.62, 1.25);
    else if (sp === 3) { limb([0, -0.03, 0], [0, 0.4, 0], 0.017, 0.01, f ? 6 : 4, 0.9); crown([[0, 0.26, 0, 0.11, 1.4], [0.012, 0.42, 0.01, 0.135, 1.5], [-0.012, 0.6, 0, 0.125, 1.5], [0.008, 0.76, -0.008, 0.095, 1.6], [0, 0.88, 0, 0.055, 2]], f ? 330 : 120, f ? 0.062 : 0.084, 4, 0.55, 0.44, 0.58, 1.2); }
    else if (sp === 4) {          // bouleau : écorce claire
      tone = [2.5, 2.7, 2.9]; limb([0, -0.03, 0], [0.015, 0.75, 0], 0.014, 0.007, f ? 6 : 4, 1); for (let i = 0; i < (f ? 4 : 0); i++) { const a = i * 2.4; limb([0.01, 0.4 + i * 0.08, 0], [Math.cos(a) * 0.16, 0.56 + i * 0.07, Math.sin(a) * 0.16], 0.006, 0.003, 3, 1); }
      tone = [1, 1, 1]; crown([[0, 0.6, 0, 0.19, 1.15], [0.09, 0.78, 0.04, 0.15, 1.2], [-0.1, 0.72, -0.05, 0.14, 1.1], [0.02, 0.48, -0.1, 0.12, 0.9]], f ? 210 : 70, f ? 0.062 : 0.084, 4, 0.64, 0.34, 0.66, 1.25); }
    else if (sp === 8) {          // pin parasol : tronc nu, couronne plate
      tone = [1.5, 1.1, 0.9]; limb([0, -0.03, 0], [0.02, 0.45, 0], 0.024, 0.017, f ? 7 : 4, 0.95); limb([0.02, 0.45, 0], [0, 0.8, 0.02], 0.017, 0.011, f ? 7 : 4, 1); for (let i = 0; i < (f ? 5 : 3); i++) { const a = i * 1.257 + 0.4; limb([0.01, 0.6, 0.01], [Math.cos(a) * 0.22, 0.8, Math.sin(a) * 0.22], 0.01, 0.005, 3, 1); }
      tone = [0.72, 0.9, 0.86]; crown([[0, 0.89, 0, 0.2, 0.52], [0.2, 0.84, 0.08, 0.17, 0.5], [-0.16, 0.85, 0.15, 0.17, 0.5], [-0.1, 0.84, -0.2, 0.17, 0.5], [0.14, 0.85, -0.15, 0.16, 0.5]], f ? 220 : 70, f ? 0.075 : 0.1, 4, 0.86, 0.13, 0.6, 1.25); }
    else {          // feuillus : tronc, branches maîtresses, houppier en plusieurs masses
      const oak = sp === 1, tw = oak ? 0.036 : 0.028; limb([0, -0.03, 0], [0.01, 0.34, 0], tw, tw * 0.72, f ? 7 : 4, 0.95);
      if (f) for (let i = 0; i < 5; i++) { const a = i * 2.4 + 0.5, r = 0.14 + R() * 0.08; limb([0.01, 0.28 + i * 0.03, 0], [Math.cos(a) * r, 0.52 + R() * 0.1, Math.sin(a) * r], tw * 0.5, tw * 0.22, 4, 0.9); }
      const L = oak ? [[0, 0.62, 0, 0.27, 0.95], [0.23, 0.55, 0.07, 0.2, 0.9], [-0.2, 0.56, 0.13, 0.21, 0.9], [-0.1, 0.55, -0.22, 0.2, 0.9], [0.15, 0.6, -0.18, 0.18, 0.95], [0.04, 0.78, 0.05, 0.2, 0.9]] : [[0, 0.62, 0, 0.23, 1.15], [0.16, 0.55, 0.08, 0.18, 1], [-0.15, 0.57, 0.1, 0.18, 1], [-0.05, 0.53, -0.17, 0.18, 1], [0.1, 0.74, -0.07, 0.17, 1.05], [-0.05, 0.82, 0.03, 0.16, 1]];
      if (oak) tone = [0.86, 0.92, 0.84]; crown(L, f ? 380 : 110, f ? (oak ? 0.078 : 0.071) : oak ? 0.108 : 0.1, 0, 0.6, 0.36, 0.56, 1.28);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.normalizeNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    GEO.set(key, g); return g;
  }
  const K = [1, 1, 1, 1, 1, 0.52, 1, 0.6, 1, 1, 1, 0.5, 1, 1, 1];          // part de la case occupée en hauteur (buisson et broussaille sont plus larges que hauts)

  /* ---------- images des arbres sous 8 angles, dessinées une fois par la carte graphique ---------- */
  let RT = null, RTpx = 0;
  function bake(px) {
    const r = typeof Game !== 'undefined' && Game.renderer; if (!r) return null;
    if (RT && RTpx === px) return RT.texture; if (RT) RT.dispose();
    RTpx = px; RT = new THREE.WebGLRenderTarget(px * VIEWS, px * NSP, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }); RT.texture.colorSpace = THREE.NoColorSpace; RT.texture.anisotropy = 4;
    draw(r); return RT.texture;
  }
  function draw(r) {
    const sc = new THREE.Scene(), m = new THREE.MeshBasicMaterial({ map: leaves(), vertexColors: true, alphaTest: 0.35, side: THREE.DoubleSide, fog: false, toneMapped: false }), mesh = new THREE.Mesh(model(0, true), m), cam = new THREE.OrthographicCamera(-CASE / 2, CASE / 2, CASE, 0, 0.1, 10), o = {}, c0 = new THREE.Color();
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor = vec4( sqrt( clamp( outgoingLight, 0.0, 1.0 ) ), 1.0 );').replace('#include <colorspace_fragment>', ''); };          // racine carrée : assez de nuances dans les sombres
    m.customProgramCacheKey = () => 'arbre-image'; sc.add(mesh);
    o.t = r.getRenderTarget(); r.getClearColor(c0); o.a = r.getClearAlpha(); o.s = r.shadowMap.autoUpdate; o.n = r.shadowMap.needsUpdate; o.ac = r.autoClear; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.autoClear = false;
    const FC = [0, 0, 1, 4, 4, 0, 2, 5, 4, 7, 8, 9, 4, 10, 11];
    for (let sp = 0; sp < NSP; sp++) for (let v = 0; v < VIEWS; v++) {
      mesh.geometry = model(sp, true); mesh.scale.setScalar(K[sp]); const a = v / VIEWS * 6.2832; cam.position.set(Math.sin(a) * 4, 0.02, Math.cos(a) * 4); cam.lookAt(0, 0.02, 0); cam.updateMatrixWorld();
      cam.top = CASE - 0.02; cam.bottom = -0.02; cam.updateProjectionMatrix();
      RT.viewport.set(v * RTpx, sp * RTpx, RTpx, RTpx); RT.scissor.copy(RT.viewport); RT.scissorTest = true; r.setRenderTarget(RT);
      const f = FOND[FC[sp]], q = (x) => Math.pow(x / 255, 1.1); r.setClearColor(new THREE.Color().setRGB(q(f[0]), q(f[1]), q(f[2]), THREE.LinearSRGBColorSpace), 0); r.clear(true, true, false); r.render(sc, cam);
    }
    RT.scissorTest = false; r.setRenderTarget(o.t); r.setClearColor(c0, o.a); r.shadowMap.autoUpdate = o.s; r.shadowMap.needsUpdate = o.n; r.autoClear = o.ac; m.dispose();
  }
  const regen = () => { const r = typeof Game !== 'undefined' && Game.renderer; if (RT && r) draw(r); };          // contexte graphique perdu puis rendu

  /* ---------- matériaux ---------- */
  const UN = { uNear: { value: new THREE.Vector4(0, 0, 0, 0) }, uDir: { value: new THREE.Vector4(0, 1, -1, 0) } }, DOS = 14, COS = 0.34;          // uNear : centre x, z, rayon ; uDir : direction de la caméra
  const inNear = (dx, dz, d, Rn, c, s) => d < Rn && dx * c + dz * s > d * COS - DOS;          // devant la caméra (large), ou tout près
  function farMat(t) {
    const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.4 }); m.userData.grain = true;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uNear = UN.uNear; sh.uniforms.uDir = UN.uDir;
      sh.vertexShader = 'attribute float aSprite;\nuniform vec4 uNear, uDir;\nvarying vec4 vVue;\nvarying float vMix;\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );')
        .replace('#include <project_vertex>', `vec4 mvPosition; {
  vec3 b = ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz; float S = length( instanceMatrix[ 0 ].xyz );
  vec2 c = cameraPosition.xz - b.xz; float l = max( length( c ), 0.01 ); c /= l;
  vec2 e = b.xz - uNear.xy; float d = length( e );
  if ( d < uNear.z && dot( e, uDir.xy ) > d * ${COS.toFixed(3)} - ${DOS.toFixed(1)} ) S = 0.0;
  float sp = floor( aSprite ), a = ( atan( c.x, c.y ) - fract( aSprite ) * 6.28318 ) / 6.28318 * ${VIEWS}.0; a = mod( a + ${VIEWS * 4}.0, ${VIEWS}.0 );
  float f0 = floor( a ), f1 = mod( f0 + 1.0, ${VIEWS}.0 ); vMix = a - f0;
  vec2 q = vec2( position.x + 0.5, position.y ) * 0.985 + 0.0075;
  vVue = vec4( ( f0 + q.x ) / ${VIEWS}.0, ( sp + q.y ) / ${NSP}.0, ( f1 + q.x ) / ${VIEWS}.0, 0.0 );
  mvPosition = viewMatrix * vec4( b + vec3( c.y, 0.0, -c.x ) * position.x * S * ${CASE} + vec3( 0.0, ( position.y * ${CASE} - 0.02 ) * S, 0.0 ), 1.0 );
}
gl_Position = projectionMatrix * mvPosition;`);
      sh.fragmentShader = 'varying vec4 vVue;\nvarying float vMix;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', 'vec4 t0 = texture2D( map, vVue.xy ), t1 = texture2D( map, vVue.zy ); vec4 tm = mix( t0, t1, smoothstep( 0.3, 0.7, vMix ) ); diffuseColor *= vec4( tm.rgb * tm.rgb, tm.a );');
    };
    m.customProgramCacheKey = () => 'arbre-loin'; return m;
  }
  function nearMat() {
    const m = new THREE.MeshLambertMaterial({ map: leaves(), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide }); m.userData.grain = true;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = Decor.U.uTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n{ float ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.17, k = position.y * position.y * 0.007; transformed.x += sin( uTime * 1.3 + ph + position.z * 5.0 ) * k; transformed.z += cos( uTime * 1.1 + ph * 1.3 + position.x * 5.0 ) * k; }\n#endif');
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;');          // une feuille s'éclaire comme le houppier, vue de devant ou de derrière
    };
    m.customProgramCacheKey = () => 'arbre-pres'; return m;
  }

  /* ---------- pose ---------- */
  const TEINTE = [[74, 104, 46], [62, 92, 40], [40, 62, 36], [96, 122, 58], [96, 122, 58], [74, 104, 46], [255, 255, 255], [122, 110, 70], [68, 108, 50], [66, 108, 44], [112, 132, 62], [58, 100, 42], [96, 122, 58], [78, 112, 66], [96, 108, 58]].map((c) => c.map((v) => lin(v / 255)));
  /* couleur voulue (0..1, sRGB) → teinte à multiplier par l'image */
  function tint(sp, col) {
    if (sp === 6) return [1, 1, 1]; const t = TEINTE[sp].map((v, k) => clamp(lin(clamp(col[k], 0, 1)) / v, 0.45, 2)), m = t[0] * 0.25 + t[1] * 0.65 + t[2] * 0.1, k = sp === 2 ? 0.7 : 0.35;          // le vert des feuilles vient de l'image ; la couleur demandée ne fait que la nuancer
    return t.map((v) => lerp(v, m, k) * (sp === 2 ? 0.8 : 0.9));
  }
  /* x, z : pied ; h : hauteur (m) ; t : teinte [r, g, b] ; y : hauteur du sol si elle est déjà connue (sinon, celle du décor, au moment de flush) ;
     dy : pied au-dessus du sol (arbre en bac) */
  let REP = null;          // repère d'un décor monté en miroir (05sb-salles.js) : (x, z) → place dans la scène
  function add(x, z, sp, h, t, y, dy) { if (REP) [x, z] = REP(x, z); if (GeoBuilder.zone && y === undefined && GeoBuilder.zone(x, z)) return; list.push([x, z, sp, h, t, y, dy]); }
  const pending = () => list;
  const reset = () => { list = []; live = null; pris = []; };
  const garde = (x, z, r) => { pris.push([x, z, r]); };          // place gardée par un objet (poste, tour de télévision…) : aucun arbre à moins de r mètres
  function flush(parent, level) {
    const eau = Decors.noye(); if (eau) list = list.filter((a) => a[2] === 14 || !eau(a[0], a[1]));
    const T = pris.length ? list.filter((a) => !pris.some((p) => (a[0] - p[0]) ** 2 + (a[1] - p[1]) ** 2 < (p[2] + (a[2] === 5 || a[2] === 7 || a[2] === 11 || a[2] === 14 ? 0 : a[3] * 0.18)) ** 2)) : list, cfg = LV[clamp(level, 0, 3)]; list = []; live = null; if (level < 0 || !T.length) return;
    const grp = new THREE.Group(); grp.name = 'arbres'; const n = T.length, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), H = new Float32Array(n), YAW = new Float32Array(n), SP = new Uint8Array(n), COL = new Float32Array(n * 3), tiles = new Map(), cells = new Map(), M4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const [x, z, sp, h, t, y, dy] = T[i]; X[i] = x; Z[i] = z; SP[i] = sp; H[i] = h / K[sp]; YAW[i] = Math.floor(hash2(x * 3.1, z * 2.7) * 63) / 64; Y[i] = y === undefined ? decorLift(x, z) + (dy === undefined ? -0.12 : dy) : y; COL.set(t, i * 3);
      const k = Math.floor(x / 500) + ',' + Math.floor(z / 500); let a = tiles.get(k); if (!a) tiles.set(k, a = []); a.push(i);
      const q = Math.floor(x / 40) * 4096 + Math.floor(z / 40); let b = cells.get(q); if (!b) cells.set(q, b = []); b.push(i);
    }
    const t = bake(cfg.px), base = new THREE.PlaneGeometry(1, 1); base.translate(0, 0.5, 0); if (!t) return;
    const fm = farMat(t);
    for (const a of tiles.values()) {
      const g = new THREE.BufferGeometry(), m = new THREE.InstancedMesh(g, fm, a.length), S = new Float32Array(a.length), C = new Float32Array(a.length * 3);
      g.setIndex(base.index); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, base.attributes[k]);
      a.forEach((i, q) => { const s = H[i]; m.setMatrixAt(q, M4.makeScale(s, s, s).setPosition(X[i], Y[i], Z[i])); S[q] = SP[i] + YAW[i]; C.set(COL.subarray(i * 3, i * 3 + 3), q * 3); });
      g.setAttribute('aSprite', new THREE.InstancedBufferAttribute(S, 1)); m.instanceColor = new THREE.InstancedBufferAttribute(C, 3); m.computeBoundingSphere(); if (m.boundingSphere) m.boundingSphere.radius += 12; m.userData.noLift = true; grp.add(m);
    }
    const near = [];
    if (cfg.R) { const nm = nearMat(); for (let sp = 0; sp < NSP; sp++) { if (!SP.includes(sp)) continue; for (let f = 0; f < (cfg.R0 ? 2 : 1); f++) { const cap = 64, m = new THREE.InstancedMesh(model(sp, !!f).clone(), nm, cap); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.count = 0; m.visible = false; m.frustumCulled = false; m.userData.noLift = true; m.userData.k = sp * 2 + f; m.receiveShadow = false; m.castShadow = level >= 3 && !!f; near[sp * 2 + f] = m; grp.add(m); } } }
    parent.add(grp); live = { cfg, grp, near, cells, X, Y, Z, H, YAW, SP, COL, x: 1e9, z: 1e9, c: 0, s: 0, n }; UN.uNear.value.set(0, 0, 0, 0);
  }
  const MM = new THREE.Matrix4(), QQ = new THREE.Quaternion(), VV = new THREE.Vector3(), SS = new THREE.Vector3(), YA = new THREE.Vector3(0, 1, 0), VD = new THREE.Vector3();
  function room(L, k, n) {          // plus de place que prévu : la liste double
    let m = L.near[k]; if (n <= m.instanceMatrix.count) return m;
    const cap = Math.max(n, m.instanceMatrix.count * 2); m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    const g = m.geometry; m.geometry = g.clone(); g.dispose(); return m;
  }
  /* arbres en volume autour de la caméra : refait seulement quand elle a bougé de 5 m ou tourné de 10° */
  function step(cam) {
    const L = live; if (!L || !L.cfg.R || !L.grp.parent) return;
    cam.getWorldDirection(VD); const h = Math.hypot(VD.x, VD.z), c = h > 0.05 ? VD.x / h : L.c, s = h > 0.05 ? VD.z / h : L.s, px = cam.position.x, pz = cam.position.z;
    if ((px - L.x) ** 2 + (pz - L.z) ** 2 < 25 && c * L.c + s * L.s > 0.985) return;
    L.x = px; L.z = pz; L.c = c; L.s = s; const Rn = L.cfg.R, B = [];
    UN.uNear.value.set(px, pz, Rn, 0); UN.uDir.value.set(c, s, 0, 0);
    for (let i = Math.floor((px - Rn) / 40); i <= Math.floor((px + Rn) / 40); i++) for (let j = Math.floor((pz - Rn) / 40); j <= Math.floor((pz + Rn) / 40); j++) {
      const a = L.cells.get(i * 4096 + j); if (!a) continue;
      for (const q of a) { const dx = L.X[q] - px, dz = L.Z[q] - pz, d = Math.hypot(dx, dz); if (!inNear(dx, dz, d, Rn, c, s)) continue; const k = L.SP[q] * 2 + (d < L.cfg.R0 ? 1 : 0); (B[k] || (B[k] = [])).push(q); }
    }
    for (const m0 of L.near) { if (!m0) continue; const k = m0.userData.k, a = B[k], n = a ? a.length : 0, m = room(L, k, n); m.count = n; m.visible = n > 0; if (!n) continue;
      for (let i = 0; i < n; i++) { const q = a[i], S = L.H[q] * K[L.SP[q]]; MM.compose(VV.set(L.X[q], L.Y[q], L.Z[q]), QQ.setFromAxisAngle(YA, L.YAW[q] * 6.2832), SS.set(S, S, S)); MM.toArray(m.instanceMatrix.array, i * 16); m.instanceColor.setXYZ(i, L.COL[q * 3], L.COL[q * 3 + 1], L.COL[q * 3 + 2]); }
      m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
  const info = () => (live ? { n: live.n, near: live.near.reduce((a, m) => a + (m ? m.count : 0), 0), tris: live.near.reduce((a, m) => a + (m && m.count ? m.count * m.geometry.attributes.position.count / 3 : 0), 0) } : null);
  const poses = () => live;          // pour les bancs : positions, espèces et listes d'affichage
  return { add, repere: (f) => { REP = f; }, tint, garde, pending, reset, flush, step, regen, info, model, inNear, poses, image: () => RT };
})();

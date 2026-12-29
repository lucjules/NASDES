'use strict';
/* =====================================================================
   5db. LES LOGOS DES VOITURES (docs/SPONSORS.md)
   Aucune place n'est écrite à la main : la carrosserie finie est regardée de tous les côtés (flancs, dessus, arrière, avant) sur une
   grille de 3,5 cm. Une case est libre si la tôle peinte ou le carbone y est visible, presque de face, sans marche ni bord, hors
   numéros, vitres, pneus et pilote. Les plus grands rectangles libres reçoivent la marque principale, les suivants les partenaires.
   Une nouvelle carrosserie reçoit donc ses logos toute seule. Les places sont gardées par forme : deux voitures du même modèle
   ne les cherchent qu'une fois ; seules les marques changent.
   ===================================================================== */
const LOGOS = (() => {
  const C = 0.035, UP = 0.57, STEP = 0.06, seen = new Map();
  /* vues : axe regardé et son sens ; r et u : droite et haut du logo ; keep : partie de la voiture concernée ; sizes : largeur
     de la marque principale (du plus grand au plus petit), puis nombre et largeur la plus grande des partenaires.
     Le dessus avant se lit de face, comme à la télévision ; le dessus arrière se lit depuis la voiture qui suit */
  const VIEWS = [
    { ax: 0, sg: 1, r: [2, -1], u: [1, 1], big: [1.7, 0.3], n: 4, small: 0.52 }, { ax: 0, sg: -1, r: [2, 1], u: [1, 1], big: [1.7, 0.3], n: 4, small: 0.52 },
    { ax: 1, sg: 1, r: [0, 1], u: [2, -1], big: [1.15, 0.22], n: 2, small: 0.4, z: 1 }, { ax: 1, sg: 1, r: [0, -1], u: [2, 1], big: [1.25, 0.22], n: 2, small: 0.42, z: -1 },
    { ax: 2, sg: -1, r: [0, -1], u: [1, 1], big: [1.1, 0.26], n: 2, small: 0.34 }, { ax: 2, sg: 1, r: [0, 1], u: [1, 1], big: [0.9, 0.2], n: 1, small: 0.3 }
  ];
  /* relief de la voiture vu d'un côté : D la hauteur de la tôle dans chaque case, F : 1 libre, 0 non */
  function relief(V, g, dec, head) {
    const P = g.attributes.position.array, A = g.attributes.aMtl ? g.attributes.aMtl.array : null, mk = g.userData.mask, pt = g.userData.part, ax = V.ax, a = V.r[0], b = V.u[0], n = P.length / 9;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let i = 0; i < P.length; i += 3) { a0 = Math.min(a0, P[i + a]); a1 = Math.max(a1, P[i + a]); b0 = Math.min(b0, P[i + b]); b1 = Math.max(b1, P[i + b]); }
    const nx = Math.ceil((a1 - a0) / C), ny = Math.ceil((b1 - b0) / C), D = new Float32Array(nx * ny).fill(-1e9), F = new Uint8Array(nx * ny), Q = new Uint8Array(nx * ny);
    for (let t = 0; t < n; t++) {
      const o = t * 9, e1a = P[o + 3] - P[o], e1b = P[o + 4] - P[o + 1], e1c = P[o + 5] - P[o + 2], e2a = P[o + 6] - P[o], e2b = P[o + 7] - P[o + 1], e2c = P[o + 8] - P[o + 2];
      const N = [e1b * e2c - e1c * e2b, e1c * e2a - e1a * e2c, e1a * e2b - e1b * e2a], f = N[ax] * V.sg, l = Math.hypot(N[0], N[1], N[2]); if (!(f > 1e-9)) continue;
      const m = A ? A[t * 3] : 0, casque = head && Math.abs(P[o] - head[0]) < 0.17 && Math.abs(P[o + 1] - head[1]) < 0.18 && Math.abs(P[o + 2] - head[2]) < 0.21, good = !casque && f / l > UP && (m < 0.5 || (m > 1.5 && m < 2.5)) && (!(mk && mk[t * 3] < 0.5 && !(pt && pt[t * 3])) || Math.max(Math.abs(P[o]), Math.abs(P[o + 3]), Math.abs(P[o + 6])) < 0.3);          // roues : sans logo ; le pilote, au milieu, en porte sur sa combinaison ; les pièces détachables (aileron, lame) en portent ; le casque, trop rond, non : la plaque dépassait devant lui (vues Embarquées)
      const x1 = P[o + a], y1 = P[o + b], x2 = P[o + 3 + a], y2 = P[o + 3 + b], x3 = P[o + 6 + a], y3 = P[o + 6 + b], d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3); if (Math.abs(d) < 1e-10) continue;
      const i0 = Math.max(0, Math.ceil((Math.min(x1, x2, x3) - a0) / C - 0.5)), i1 = Math.min(nx - 1, Math.floor((Math.max(x1, x2, x3) - a0) / C - 0.5)), j0 = Math.max(0, Math.ceil((Math.min(y1, y2, y3) - b0) / C - 0.5)), j1 = Math.min(ny - 1, Math.floor((Math.max(y1, y2, y3) - b0) / C - 0.5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = a0 + (i + 0.5) * C, y = b0 + (j + 0.5) * C, w1 = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / d, w2 = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / d, w3 = 1 - w1 - w2; if (w1 < -1e-4 || w2 < -1e-4 || w3 < -1e-4) continue;
        const v = V.sg * (w1 * P[o + ax] + w2 * P[o + 3 + ax] + w3 * P[o + 6 + ax]), k = j * nx + i; if (v > D[k]) { D[k] = v; F[k] = good ? 1 : 0; Q[k] = pt ? pt[t * 3] : 0; }
      }
    }
    /* marches et bords : une case dont la voisine est bien plus haute ou plus basse, ou sur une autre pièce détachable */
    const E = F.slice(); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (!E[k]) continue; if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) { F[k] = 0; continue; } for (const q of [k - 1, k + 1, k - nx, k + nx]) if (Math.abs(D[q] - D[k]) > STEP || Q[q] !== Q[k]) { F[k] = 0; break; } }
    if (V.z) for (let j = 0; j < ny; j++) if ((b0 + (j + 0.5) * C) * V.z < 0) F.fill(0, j * nx, (j + 1) * nx);
    /* les numéros gardent leur place, avec une marge */
    if (dec) for (let q = 0; q + 25 <= dec.length / 3; q += 25) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = q; i < q + 25; i++) { const x = dec[i * 3 + a], y = dec[i * 3 + b], v = V.sg * dec[i * 3 + ax]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      if (x1 - x0 < 0.05 || y1 - y0 < 0.05) continue; const mx = (x1 - x0) * 0.02, my = 0.01;
      for (let j = Math.max(0, Math.floor((y0 - my - b0) / C)); j <= Math.min(ny - 1, Math.floor((y1 + my - b0) / C)); j++) for (let i = Math.max(0, Math.floor((x0 - mx - a0) / C)); i <= Math.min(nx - 1, Math.floor((x1 + mx - a0) / C)); i++) { const k = j * nx + i; if (D[k] > v0 - 0.1 && D[k] < v1 + 0.1) F[k] = 0; }
    }
    return { D, F, Q, nx, ny, a0, b0 };
  }
  /* sommes par rectangle : compte des cases prises */
  function sums(R) { const { F, nx, ny } = R, S = new Int32Array((nx + 1) * (ny + 1)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) S[(j + 1) * (nx + 1) + i + 1] = S[j * (nx + 1) + i + 1] + S[(j + 1) * (nx + 1) + i] - S[j * (nx + 1) + i] + (F[j * nx + i] ? 0 : 1); return S; }
  /* meilleure place d'un logo de w cases de large : tout libre (un joint de porte est toléré sur un grand logo), au plus près du milieu */
  function find(R, S, w, V) {
    const h = Math.max(2, Math.round(w / 3)), { nx, ny } = R, W = nx + 1, tol = w * C > 0.6 ? Math.floor(w * h * 0.035) : 0; let best = null, bs = 1e9;
    for (let j = 0; j + h <= ny; j++) for (let i = 0; i + w <= nx; i++) {
      const bad = S[(j + h) * W + i + w] - S[j * W + i + w] - S[(j + h) * W + i] + S[j * W + i]; if (bad > tol) continue;
      const s = Math.abs(i + w / 2 - nx / 2) / nx * (V.ax === 0 ? 0.6 : 2) + Math.abs(j + h / 2 - ny * 0.6) / ny + bad * 0.02; if (s < bs) { bs = s; best = [i, j, w, h]; }
    }
    return best;
  }
  /* un logo épouse la tôle : juste assez de facettes pour ne jamais passer dessous */
  function patch(R, V, q, main, out, lod) {
    const [i0, j0, w, h] = q, { D, F, nx } = R, at = (x, y) => { let i = clamp(Math.round(i0 + x * w - 0.5), i0, i0 + w - 1), j = clamp(Math.round(j0 + y * h - 0.5), j0, j0 + h - 1), v = -1e9; if (F[j * nx + i] || D[j * nx + i] > -1e8) v = D[j * nx + i]; return v; };
    const ref = at(0.5, 0.5); let G = null, pen = 1;
    for (const [m, n] of [[1, 1], [2, 1], [3, 2], [5, 2], [8, 3]]) {
      G = []; for (let b = 0; b <= n; b++) for (let a = 0; a <= m; a++) { const v = at(a / m, b / n); G.push(v > -1e8 ? v : ref); } G.m = m; G.n = n; pen = 0; let gap = 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const v = D[(j0 + j) * nx + i0 + i]; if (!(v > -1e8)) continue; const x = (i + 0.5) / w * m, y = (j + 0.5) / h * n, a = Math.min(m - 1, Math.floor(x)), b = Math.min(n - 1, Math.floor(y)), fx = x - a, fy = y - b, k = b * (m + 1) + a;
        const s = (G[k] * (1 - fx) + G[k + 1] * fx) * (1 - fy) + (G[k + m + 1] * (1 - fx) + G[k + m + 2] * fx) * fy; pen = Math.max(pen, v - s); gap = Math.max(gap, s - v);
      }
      if ((pen < 0.008 && gap < 0.03) || (lod < 2 && m === 5)) break;
    }
    const { m, n } = G, off = Math.min(pen, 0.03) + 0.009, P = [], t = [], ix = [], fr = V.r[1] < 0, fu = V.u[1] < 0;
    for (let b = 0; b <= n; b++) for (let a = 0; a <= m; a++) { const p = [0, 0, 0]; p[V.r[0]] = R.a0 + (i0 + a / m * w) * C; p[V.u[0]] = R.b0 + (j0 + b / n * h) * C; p[V.ax] = V.sg * (G[b * (m + 1) + a] + off); P.push(p); t.push([fr ? 1 - a / m : a / m, fu ? 1 - b / n : b / n]); }
    for (let b = 0; b < n; b++) for (let a = 0; a < m; a++) { const k = b * (m + 1) + a; ix.push(...(fr !== fu ? [k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2] : [k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1])); }
    out.push({ P, t, ix, main, part: R.Q[(j0 + (h >> 1)) * nx + i0 + (w >> 1)] });
  }
  /* toutes les places d'une carrosserie */
  function slots(g, dec, lod, head) {          // lod : détail des voitures ; 0 : la marque principale seule, 1 : deux partenaires par côté au plus
    const P = g.attributes.position.array; let hh = P.length | 0; for (const A of [P, dec || []]) for (let i = 0; i < A.length; i += A === P ? 101 : 7) hh = (hh * 31 + Math.round(A[i] * 500)) | 0;
    const key = hh + ':' + Math.min(lod, 2); if (seen.has(key)) return seen.get(key);
    const out = [];
    for (const V of VIEWS) {
      const R = relief(V, g, dec, head), take = (q) => { for (let j = Math.max(0, q[1] - 1); j < Math.min(R.ny, q[1] + q[3] + 1); j++) for (let i = Math.max(0, q[0] - 1); i < Math.min(R.nx, q[0] + q[2] + 1); i++) R.F[j * R.nx + i] = 0; };
      let S = sums(R), w0 = 0;
      for (let w = Math.round(V.big[0] / C); w >= V.big[1] / C; w -= Math.max(1, Math.round(w * 0.07))) { const q = find(R, S, w, V); if (q) { patch(R, V, q, true, out, lod); take(q); w0 = w; break; } }
      if (!w0 || lod <= 0) continue; const most = lod === 1 ? Math.min(2, V.n) : V.n;
      for (let k = 0, w = Math.min(Math.round(V.small / C), Math.round(w0 * 0.72)); k < most && w >= 0.17 / C;) { S = sums(R); const q = find(R, S, w, V); if (q) { patch(R, V, q, false, out, lod); take(q); k++; } else w -= Math.max(1, Math.round(w * 0.1)); }
    }
    if (seen.size > 80) seen.clear(); seen.set(key, out); return out;
  }
  /* maillage des logos d'une voiture ; B : ses marques, la principale d'abord */
  function geometry(car, B) {
    const dp = car.decals && car.decals.geometry && car.decals.geometry.attributes.position, L = slots(car.geo, dp ? dp.array : null, CarLOD.lv, HEAD_LOG || car.head), pos = [], uv = [], idx = [], part = []; let k = 0;
    if (!L.length) return null;
    for (const s of L) {
      if (s.main) k = 0; const r = Marques.uv(B[s.main ? 0 : 1 + (k++ % Math.max(1, B.length - 1))] != null ? B[s.main ? 0 : 1 + ((k - 1) % Math.max(1, B.length - 1))] : B[0], true), n = pos.length / 3;
      s.P.forEach((p, i) => { pos.push(p[0], p[1], p[2]); uv.push(r[0] + (r[2] - r[0]) * s.t[i][0], r[1] + (r[3] - r[1]) * s.t[i][1]); part.push(s.part); }); for (const i of s.ix) idx.push(n + i);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.userData.part = part; g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
  return { geometry, slots };
})();
/* pose ou refait les logos d'une voiture ; à appeler une fois la carrosserie et les numéros en place */
function setLogos(car) {
  if (car.logoMesh) { car.pivot.remove(car.logoMesh); car.logoMesh.geometry.dispose(); car.logoMesh = null; }
  if (!car.geo) return; const g = LOGOS.geometry(car, car.spo = Marques.car(car)); if (!g) return;
  car.logoMesh = new THREE.Mesh(g, Marques.mat('car')); car.logoMesh.scale.copy(car.bodyMesh.scale); car.pivot.add(car.logoMesh);
}

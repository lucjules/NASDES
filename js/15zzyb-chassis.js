'use strict';
/* =====================================================================
   15zzyb. CHÂSSIS : SUSPENSIONS RELIÉES À LA VOITURE, DÉFORMATION DE TOUTE LA VOITURE
   - Suspensions : sur beaucoup de silhouettes à roues découvertes (Modifieds, Indy, Midgets, Super-modifieds, Formule électrique,
     tondeuses…), les roues flottaient à côté de la caisse sans rien entre les deux (seules quatre silhouettes en avaient, et
     seulement en Hyper Max). Chaque roue que rien ne relie à la caisse reçoit maintenant, dans la carrosserie et à tous les niveaux
     de détail : porte-moyeu, fusée qui entre dans la jante, triangles supérieur et inférieur ancrés sur la caisse (cherchée à la
     hauteur de chaque bras, d'après la forme), biellette. Les silhouettes qui ont déjà leurs bras (Grand Prix…) ou dont la caisse
     touche la roue ne changent pas.
   - Pièces en l'air : tout morceau que rien ne relie à la voiture (rétroviseur sans tige, aileron sans mâts, lame avant, pare-chocs
     de kart, barres latérales, volant…) reçoit une tige, ou deux montants s'il est large, vers le point le plus proche (pas le pilote).
   - Déformation : un seul champ pour toute la voiture (DentField, 05-car.js). Les pièces rigides plient avec le champ lisse ; la tôle
     se froisse, sauf autour des points où une pièce rigide la touche (renforts : elle y plie comme la pièce) ; un point qui touche une
     grande face loin de ses coins suit cette face (épingle) ; chaque roue suit ce qui la porte (fusée, moyeu, sinon le passage de
     roue) et reste ronde (elle tourne et braque autour de son nouveau moyeu, 15zb-vehicules.js ; disques et étriers Hyper Max
     suivent, 15zh-details.js) ; le casque suit le cockpit ; les vitres plient comme la tôle qui les entoure ; rien ne s'affaisse là
     où les roues portent la voiture, ni sous la piste. Avant : ailerons, phares, arceaux, roues restaient en l'air à côté d'une caisse
     enfoncée de 60 cm. Tout revient à neuf avec la tôle (stands, flashback, nouvelle course) : l'état des blocs est rangé au bout de
     car.dentAmt, que chaque remise à neuf remet à zéro. Banc : tools/harness/carrosserie.js.
   ===================================================================== */
const Chassis = (() => {
  const DARK = [0.07, 0.08, 0.1], STEEL = [0.3, 0.31, 0.33];
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), OUT = [0, 0, 0];

  /* ---- triangles de chaque roue (pneu, jante, rayons : pièces rigides dans le cylindre de la roue), comme WheelRig ---- */
  function tagWheels(P, mk, n, ws, id) {
    const L = ws.map(() => []);
    ws.forEach((w, k) => {
      const sx = Math.sign(w.x) || 1, xi = w.xi != null ? w.xi : w.x - sx * 0.45, xo = w.x + sx * 0.08;
      const lo = Math.min(xi, xo) - 0.03, hi = Math.max(xi, xo) + 0.03, cy = w.y, cz = w.z, R2 = ((w.tr || w.y) * 1.05 + 0.02) ** 2;
      for (let t = 0; t + 2 < n; t += 3) {
        if (id[t] >= 0 || (mk && mk[t] > 0.5)) continue;
        let ok = true;
        for (let v = 0; v < 3 && ok; v++) { const o = (t + v) * 3, x = P[o], y = P[o + 1], z = P[o + 2]; if (x < lo || x > hi || (y - cy) * (y - cy) + (z - cz) * (z - cz) > R2) ok = false; }
        if (ok) { id[t] = id[t + 1] = id[t + 2] = k; L[k].push(t, t + 1, t + 2); }
      }
    });
    return L;
  }

  /* ---- suspensions : calculées une fois par forme (toutes les voitures d'une discipline ont la même) ---- */
  const CACHE = new Map();
  function make(P, mk, n, wl, lv) {
    const id = new Int8Array(n).fill(-1); tagWheels(P, mk, n, wl, id);
    const B = new GeoBuilder(); let any = false;
    for (const w of wl) {
      const sx = Math.sign(w.x) || 1, xi = Math.abs(w.xi != null ? w.xi : w.x - sx * 0.45), cy = w.y, cz = w.z, r = w.tr || w.y;
      if (xi < 0.2 || r < 0.08) continue;
      /* points de la voiture de ce côté, dans le plan de la roue, entre l'axe de la voiture et la roue ; edge : bord de la caisse
         (tôle seulement : un tambour ou une écope collés à la roue ne la relient pas à la voiture) */
      const C = []; let edge = 0;
      for (let i = 0; i < n; i++) {
        if (id[i] >= 0) continue;
        const x = P[i * 3] * sx; if (x < 0.03 || x > xi - 0.07) continue;
        const y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(z - cz) > 0.3 || y < cy - r * 0.95 || y > cy + r * 1.25) continue;
        const b = !mk || mk[i] > 0.5; C.push(x, y, b ? 1 : 0); if (b && Math.abs(y - cy) < r * 0.6 && x > edge) edge = x;
      }
      if (!C.length || xi - edge < 0.08) continue;          // la caisse touche la roue
      let bridged = false;          // un bras, un essieu ou une barre va déjà de la caisse jusqu'à la roue
      for (let t = 0; t + 2 < n && !bridged; t += 3) {
        if (id[t] >= 0) continue;
        let lo = 9, hi = -9, yc = 0, zc = 0;
        for (let v = 0; v < 3; v++) { const o = (t + v) * 3, x = P[o] * sx; if (x < lo) lo = x; if (x > hi) hi = x; yc += P[o + 1]; zc += P[o + 2]; }
        bridged = hi >= xi - 0.08 && lo <= edge + 0.04 && Math.abs(zc / 3 - cz) < 0.35 && Math.abs(yc / 3 - cy) < r * 0.75;
      }
      /* passage de roue fermé (coque creuse) : une paroi pleine passe au ras de la roue, à hauteur du moyeu. Pas de bras, ils traverseraient l'aile ;
         une simple fusée si la paroi est à plus de 4 cm. */
      let wall = null;
      for (let t = 0; t + 2 < n && !bridged; t += 3) {
        if (id[t] >= 0) continue;
        let xl = 9, xh = -9, yl = 9, yh = -9, zl = 9, zh = -9;
        for (let v = 0; v < 3; v++) { const o = (t + v) * 3, x = P[o] * sx, y = P[o + 1], z = P[o + 2]; xl = Math.min(xl, x); xh = Math.max(xh, x); yl = Math.min(yl, y); yh = Math.max(yh, y); zl = Math.min(zl, z); zh = Math.max(zh, z); }
        if (xl >= xi - 0.16 && xh <= xi + 0.02 && xh - xl < 0.02 && yl < cy - r * 0.1 && yh > cy + r * 0.3 && zl < cz + 0.1 && zh > cz - 0.1) { bridged = true; wall = xl; }
      }
      if (wall != null && wall < xi - 0.04) {
        const w0 = wall - 0.01, w1 = xi + 0.08; M.makeRotationZ(Math.PI / 2).premultiply(T.makeTranslation(sx * (w0 + w1) / 2, cy, cz)); B.addGeo(new THREE.CylinderGeometry(0.035, 0.035, w1 - w0, 6), M, () => STEEL, 0); any = true;
      }
      if (bridged) continue;
      /* ancrage d'un bras sur la caisse : le point le plus extérieur à cette hauteur (fenêtre élargie si la caisse n'y est pas) */
      const pick = (Y) => {
        for (const body of [1, 0]) for (const win of [0.05, 0.1, 0.2, 0.45]) { let bx = -1, by = 0; for (let j = 0; j < C.length; j += 3) if (C[j + 2] >= body && Math.abs(C[j + 1] - Y) <= win && C[j] > bx) { bx = C[j]; by = C[j + 1]; } if (bx >= 0) return [bx, by]; }
        return [edge, cy];
      };
      const t = Math.min(0.032, Math.max(0.02, r * 0.075)), xo = xi - 0.06, U = [sx * xo, cy + r * 0.36, cz], Lw = [sx * xo, cy - r * 0.38, cz];
      const au = pick(cy + r * 0.3), al = pick(cy - r * 0.25), ix = (a) => sx * Math.max(0.02, a[0] - 0.04);          // 4 cm dans la caisse
      if (lv >= 1) {
        const du = Math.min(0.26, Math.max(0.09, (xo - au[0]) * 0.5)), dl = Math.min(0.28, Math.max(0.1, (xo - al[0]) * 0.55));
        for (const s of [1, -1]) { CarFinish.bar(B, [ix(au), au[1], cz + s * du], U, t, DARK); CarFinish.bar(B, [ix(al), al[1], cz + s * dl], Lw, t * 1.1, DARK); }          // triangles
        CarFinish.bar(B, [sx * (xo - 0.02), cy - r * 0.3, cz - 0.03], [sx * Math.max(0.02, au[0] - 0.02), au[1] + 0.07, cz - 0.07], t * 0.85, DARK);          // biellette
        M.makeRotationZ(Math.PI / 2).premultiply(T.makeTranslation(sx * (xi + 0.015), cy, cz)); B.addGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.15, 8), M, () => STEEL, 0);          // fusée, jusque dans la jante
      } else { CarFinish.bar(B, [ix(au), au[1], cz], U, t, DARK); CarFinish.bar(B, [ix(al), al[1], cz], Lw, t * 1.1, DARK); }          // Ultra bas, Bas : un bras en haut, un en bas
      M.makeTranslation(sx * xo, cy, cz); B.addGeo(new THREE.BoxGeometry(0.045, r * 0.95, 0.08), M, () => STEEL, 0);          // porte-moyeu (hors du cylindre de la roue : il ne tourne pas avec elle)
      any = true;
    }
    if (!any) return null;
    const h = B.build(), A = h.attributes, out = { p: A.position.array, c: A.color.array, nrm: A.normal.array, mt: A.aMtl ? A.aMtl.array : null, m: h.userData.mask, q: h.userData.part };
    h.dispose(); return out;
  }
  /* ---- distance² d'un point à un triangle (t : n° du triangle dans P) ; point le plus proche dans CP ---- */
  const CP = [0, 0, 0];
  function d2tri(px, py, pz, P, t) {
    const o = t * 9, ax = P[o], ay = P[o + 1], az = P[o + 2], bx = P[o + 3], by = P[o + 4], bz = P[o + 5], cx = P[o + 6], cy = P[o + 7], cz = P[o + 8];
    const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let qx, qy, qz;
    if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; }
    else {
      const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
      if (d3 >= 0 && d4 <= d3) { qx = bx; qy = by; qz = bz; }
      else {
        const vc = d1 * d4 - d3 * d2;
        if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = ax + abx * v; qy = ay + aby * v; qz = az + abz * v; }
        else {
          const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
          if (d6 >= 0 && d5 <= d6) { qx = cx; qy = cy; qz = cz; }
          else {
            const vb = d5 * d2 - d1 * d6;
            if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = ax + acx * w; qy = ay + acy * w; qz = az + acz * w; }
            else {
              const va = d3 * d6 - d5 * d4;
              if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); qx = bx + (cx - bx) * w; qy = by + (cy - by) * w; qz = bz + (cz - bz) * w; }
              else { const dn = 1 / (va + vb + vc), v = vb * dn, w = vc * dn; qx = ax + abx * v + acx * w; qy = ay + aby * v + acy * w; qz = az + abz * v + acz * w; }
            }
          }
        }
      }
    }
    CP[0] = qx; CP[1] = qy; CP[2] = qz;
    return (px - qx) * (px - qx) + (py - qy) * (py - qy) + (pz - qz) * (pz - qz);
  }

  /* ---- pièces en l'air : un morceau que rien ne relie à la voiture (à plus de 5 cm de tout le reste : rétroviseur sans tige,
     aileron sans mâts, lame avant, pare-chocs, barres latérales, volant…) reçoit une tige vers le point de la voiture le plus
     proche, ou deux montants s'il est large. Pas le pilote (casque, buste : il est assis dans la voiture), ni les roues (bras plus haut) ---- */
  function braces(P, mk, pt, n, wl, head) {
    const nt = n / 3, skip = new Uint8Array(n), wid = new Int8Array(n).fill(-1); tagWheels(P, mk, n, wl, wid);
    for (let i = 0; i < n; i++) if (wid[i] >= 0) skip[i] = 1;
    /* morceaux : triangles qui partagent un sommet (au millimètre) */
    const up = new Int32Array(n); for (let i = 0; i < n; i++) up[i] = i;
    const f = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }, un = (a, b) => { a = f(a); b = f(b); if (a !== b) up[a] = b; };
    const Q = (v) => Math.round(v * 1000) + 8192, seen = new Map(), rep = [];
    for (let i = 0; i < n; i++) {
      if (skip[i]) continue; if (i % 3) un(i, i - (i % 3));
      const k = (Q(P[i * 3]) * 16384 + Q(P[i * 3 + 1])) * 16384 + Q(P[i * 3 + 2]), j = seen.get(k);
      if (j === undefined) { seen.set(k, i); rep.push(i); } else un(i, j);
    }
    /* morceaux à moins de 5 cm l'un de l'autre (un sommet près d'une face ; pour ce qui reste à part, aussi un point de ses arêtes tous les 3 cm) */
    const GAP = 0.05, C = 0.15, grid = new Map(), key = (a, b, d) => ((a + 512) * 1024 + b + 512) * 1024 + d + 512;
    for (let t = 0; t < nt; t++) {
      if (skip[t * 3]) continue; const o = t * 9;
      const x0 = Math.floor((Math.min(P[o], P[o + 3], P[o + 6]) - GAP) / C), x1 = Math.floor((Math.max(P[o], P[o + 3], P[o + 6]) + GAP) / C);
      const y0 = Math.floor((Math.min(P[o + 1], P[o + 4], P[o + 7]) - GAP) / C), y1 = Math.floor((Math.max(P[o + 1], P[o + 4], P[o + 7]) + GAP) / C);
      const z0 = Math.floor((Math.min(P[o + 2], P[o + 5], P[o + 8]) - GAP) / C), z1 = Math.floor((Math.max(P[o + 2], P[o + 5], P[o + 8]) + GAP) / C);
      for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) for (let d = z0; d <= z1; d++) { const k = key(a, b, d), l = grid.get(k); if (l) l.push(t); else grid.set(k, [t]); }
    }
    const near = (x, y, z, i) => { const l = grid.get(key(Math.floor(x / C), Math.floor(y / C), Math.floor(z / C))); if (!l) return; for (let q = 0; q < l.length; q++) { const t = l[q]; if (f(t * 3) === f(i)) continue; if (d2tri(x, y, z, P, t) < GAP * GAP) un(i, t * 3); } };
    for (let q = 0; q < rep.length; q++) { const i = rep[q]; near(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], i); }
    const mainOf = () => { const sz = new Map(); let m = -1, mx = -1; for (let q = 0; q < rep.length; q++) { const r = f(rep[q]), s = (sz.get(r) || 0) + 1; sz.set(r, s); if (s > mx) { mx = s; m = r; } } return m; };
    let m = mainOf();
    for (let t = 0; t < nt; t++) {
      const i = t * 3; if (skip[i] || f(i) === m) continue;
      for (let e = 0; e < 3; e++) {
        const a = (i + e) * 3, b = (i + ((e + 1) % 3)) * 3, k = Math.ceil(Math.hypot(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]) / 0.03);
        for (let s = 1; s < k; s++) { const u = s / k; near(P[a] + (P[b] - P[a]) * u, P[a + 1] + (P[b + 1] - P[a + 1]) * u, P[a + 2] + (P[b + 2] - P[a + 2]) * u, i); }
      }
    }
    m = mainOf();
    const CL = new Map();
    for (let t = 0; t < nt; t++) { const i = t * 3; if (skip[i]) continue; const r = f(i); if (r === m) continue; const c = CL.get(r); if (c) c.push(t); else CL.set(r, [t]); }
    if (!CL.size) return null;
    const MT = [], MV = []; for (let t = 0; t < nt; t++) if (!skip[t * 3] && f(t * 3) === m) MT.push(t);
    for (let q = 0; q < rep.length; q++) if (f(rep[q]) === m) MV.push(rep[q]);
    /* plus court segment entre des triangles T du morceau et la voiture : sommets du morceau contre les faces de la voiture, et l'inverse */
    const pair = (T) => {
      const lo = [9, 9, 9], hi = [-9, -9, -9], V = [], sv = new Set();
      for (const t of T) for (let v = 0; v < 3; v++) { const i = t * 3 + v, k = (Q(P[i * 3]) * 16384 + Q(P[i * 3 + 1])) * 16384 + Q(P[i * 3 + 2]); for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], P[i * 3 + a]); hi[a] = Math.max(hi[a], P[i * 3 + a]); } if (!sv.has(k)) { sv.add(k); V.push(i); } }
      let best = 0.9;
      for (const j of MV) for (const i of V) { const d = Math.hypot(P[j * 3] - P[i * 3], P[j * 3 + 1] - P[i * 3 + 1], P[j * 3 + 2] - P[i * 3 + 2]); if (d < best) best = d; }          // première estimation, sommet à sommet
      best += 1e-4; let A = null, Bp = null;
      const far = (t) => { const o = t * 9; for (let a = 0; a < 3; a++) { const l = Math.min(P[o + a], P[o + 3 + a], P[o + 6 + a]), h = Math.max(P[o + a], P[o + 3 + a], P[o + 6 + a]); if (l > hi[a] + best || h < lo[a] - best) return true; } return false; };
      for (const t of MT) { if (far(t)) continue; for (const i of V) { const d = d2tri(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], P, t); if (d < best * best) { best = Math.sqrt(d); A = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; Bp = CP.slice(); } } }
      for (const j of MV) {
        if (P[j * 3] < lo[0] - best || P[j * 3] > hi[0] + best || P[j * 3 + 1] < lo[1] - best || P[j * 3 + 1] > hi[1] + best || P[j * 3 + 2] < lo[2] - best || P[j * 3 + 2] > hi[2] + best) continue;
        for (const t of T) { const d = d2tri(P[j * 3], P[j * 3 + 1], P[j * 3 + 2], P, t); if (d < best * best) { best = Math.sqrt(d); A = CP.slice(); Bp = [P[j * 3], P[j * 3 + 1], P[j * 3 + 2]]; } }
      }
      return A && best > 0.005 && best < 0.9 ? [A, Bp, best] : null;
    };
    const B = new GeoBuilder(); let any = false;
    for (const T of CL.values()) {
      const lo = [9, 9, 9], hi = [-9, -9, -9]; let drv = false, pp = -1;
      for (const t of T) for (let v = 0; v < 3; v++) {
        const i = t * 3 + v, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
        if (x < lo[0]) lo[0] = x; if (x > hi[0]) hi[0] = x; if (y < lo[1]) lo[1] = y; if (y > hi[1]) hi[1] = y; if (z < lo[2]) lo[2] = z; if (z > hi[2]) hi[2] = z;
        if (head && (x - head[0]) ** 2 + (y - head[1]) ** 2 + (z - head[2]) ** 2 < 0.1) drv = true;
        const q = pt ? pt[i] : 0; pp = pp < 0 ? q : (pp === q ? pp : 0);
      }
      if (drv) continue;
      const ex = hi[0] - lo[0], ez = hi[2] - lo[2], size = Math.max(ex, hi[1] - lo[1], ez), ax = ex >= ez ? 0 : 2, mid = (lo[ax] + hi[ax]) / 2;
      const ce = (t) => (P[t * 9 + ax] + P[t * 9 + 3 + ax] + P[t * 9 + 6 + ax]) / 3;
      const parts = Math.max(ex, ez) > 0.5 ? [T.filter((t) => ce(t) < mid), T.filter((t) => ce(t) >= mid)] : [T];          // large : un montant de chaque côté
      for (const H of parts) {
        if (!H.length) continue; const r = pair(H); if (!r) continue;
        const [a, b, d] = r, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, uz = (b[2] - a[2]) / d;          // 1,5 cm dans chaque pièce
        CarFinish.bar(B, [a[0] - ux * 0.015, a[1] - uy * 0.015, a[2] - uz * 0.015], [b[0] + ux * 0.015, b[1] + uy * 0.015, b[2] + uz * 0.015], Math.min(0.03, Math.max(0.014, size * 0.05)), DARK, pp > 0 ? pp : 0);
        any = true;
      }
    }
    if (!any) return null;
    const h = B.build(), A = h.attributes, out = { p: A.position.array, c: A.color.array, nrm: A.normal.array, mt: A.aMtl ? A.aMtl.array : null, m: h.userData.mask, q: h.userData.part };
    h.dispose(); return out;
  }
  function append(g, h) {
    const cat = (a, b, C) => { const r = new C(a.length + b.length); r.set(a); r.set(b, a.length); return r; }, A = g.attributes, n = A.position.count;
    g.setAttribute('position', new THREE.BufferAttribute(cat(A.position.array, h.p, Float32Array), 3));
    g.setAttribute('color', new THREE.BufferAttribute(cat(A.color.array, h.c, Float32Array), 3));
    if (A.normal) g.setAttribute('normal', new THREE.BufferAttribute(cat(A.normal.array, h.nrm, Float32Array), 3));
    if (A.aMtl) g.setAttribute('aMtl', new THREE.BufferAttribute(cat(A.aMtl.array, h.mt || new Float32Array(h.p.length / 3), Float32Array), 1));
    g.userData.mask = cat(g.userData.mask || new Float32Array(n).fill(1), h.m, Float32Array);
    g.userData.part = cat(g.userData.part || new Uint8Array(n), h.q, Uint8Array);
    g.computeBoundingSphere(); if (g.boundingBox) g.computeBoundingBox();
  }
  function links(g, wl, head) {
    if (!g || !g.attributes || !g.attributes.position || !wl || !wl.length) return;
    const P = g.attributes.position.array, n = P.length / 3, lv = CarLOD.lv;
    let hs = n; for (let i = 0; i < P.length; i += 61) hs = (hs * 31 + Math.round(P[i] * 1000)) | 0;
    const key = lv + ':' + n + ':' + hs + ':' + (g.attributes.aMtl ? 1 : 0) + ':' + (head ? head.join(',') : '') + ':' + wl.map((w) => [w.x, w.y, w.z, w.xi, w.tr].map((v) => (v == null ? '' : (+v).toFixed(3))).join(',')).join(';');
    let e = CACHE.get(key);
    if (e === undefined) {
      e = { s: make(P, g.userData.mask, n, wl, lv), b: null }; if (e.s) append(g, e.s);
      const Q = g.attributes.position.array; e.b = braces(Q, g.userData.mask, g.userData.part, Q.length / 3, wl, head); if (e.b) append(g, e.b);
      if (CACHE.size > 48) CACHE.clear(); CACHE.set(key, e);
    } else { if (e.s) append(g, e.s); if (e.b) append(g, e.b); }
  }

  /* ---- blocs rigides (roues, casque), renforts de la tôle et épingles ; repérés sur la forme au repos, une fois par forme (toutes
     les voitures d'une discipline la partagent ; au chargement, pas au premier choc) ; l'état des blocs est au bout de car.dentAmt ---- */
  const SCACHE = new Map();
  function scan(car) {
    const g = car.geo, n = g.attributes.position.count, P = car.restPos && car.restPos.length === n * 3 ? car.restPos : g.attributes.position.array, mk = g.userData.mask, pt = g.userData.part;
    const ws = car.wheels || [], H = car.head;
    let hs = n; for (let i = 0; i < P.length; i += 53) hs = (hs * 31 + Math.round(P[i] * 1000)) | 0;
    const ck = n + ':' + hs + ':' + (H ? H.join(',') : '') + ':' + ws.map((w) => [w.x, w.y, w.z, w.xi, w.tr].join(',')).join(';');
    const hit = SCACHE.get(ck); if (hit) return hit;
    const id = new Int8Array(n).fill(-1), L = tagWheels(P, mk, n, ws, id), anc = [], kind = ws.map(() => 0);
    ws.forEach((w) => { const sx = Math.sign(w.x) || 1, xi = w.xi != null ? w.xi : w.x - sx * 0.45; anc.push(xi - sx * 0.06, w.y, w.z); });          // point d'attache : le porte-moyeu
    if (H && ws.length < 100) {          // casque du pilote : il ne se froisse pas, il suit le cockpit
      const l = [], k = ws.length;
      for (let t = 0; t + 2 < n; t += 3) {
        if (id[t] >= 0 || (mk && mk[t] > 0.5)) continue;
        let ok = true; for (let v = 0; v < 3 && ok; v++) { const o = (t + v) * 3; if ((P[o] - H[0]) ** 2 + (P[o + 1] - H[1]) ** 2 + (P[o + 2] - H[2]) ** 2 > 0.0324) ok = false; }
        if (ok) { id[t] = id[t + 1] = id[t + 2] = k; l.push(t, t + 1, t + 2); }
      }
      if (l.length) { L.push(l); anc.push(H[0], H[1], H[2]); kind.push(1); }
    }
    const Q = (i) => ((Math.round(P[i * 3] * 1000) + 8192) * 16384 + Math.round(P[i * 3 + 1] * 1000) + 8192) * 16384 + Math.round(P[i * 3 + 2] * 1000) + 8192;
    /* roue : elle suit ce qui la porte (fusée, porte-moyeu, bout des bras, passage de roue), en moyenne : avant, elle suivait le
       champ à son moyeu et partait parfois à 15 cm de sa fusée (kart) */
    const att = ws.map((w, k) => {
      const sx = Math.sign(w.x) || 1, xi = (w.xi != null ? w.xi : w.x - sx * 0.45) * sx, xo = w.x * sx + 0.08, R2 = ((w.tr || w.y) + 0.1) ** 2, l = [], sn = new Set();
      for (let j = 0; j < n; j++) {
        if (id[j] >= 0 || (pt && pt[j])) continue;
        const x = P[j * 3] * sx; if (x < xi - 0.15 || x > xo + 0.03) continue;
        if ((P[j * 3 + 1] - w.y) ** 2 + (P[j * 3 + 2] - w.z) ** 2 > R2) continue;
        const q = Q(j); if (!sn.has(q)) { sn.add(q); l.push(j); }
      }
      /* d'abord ce qui touche la roue (à moins de 3 cm : fusée, moyeu, porte-moyeu) ; sinon tout ce qui l'entoure (passage de roue) */
      const tw = L[k], touch = [];
      for (const j of l) { const x = P[j * 3], y = P[j * 3 + 1], z = P[j * 3 + 2]; for (let q = 0; q < tw.length; q += 3) if (d2tri(x, y, z, P, tw[q] / 3) < 0.0009) { touch.push(j); break; } }
      return Int32Array.from(touch.length ? touch : l);
    });
    while (att.length < L.length) att.push(null);
    /* points de fixation : là où une pièce rigide (rétroviseur, mât d'aileron, lame, bras, arceau, tige…) touche la tôle (moins de
       5 cm). Les pièces rigides plient avec le champ lisse ; la tôle se froisse partout, sauf autour de ces points (renforts), où elle
       plie comme la pièce : lisse sur le point, froissée normalement à 25 cm. Avant : la tôle froissée (±60 %) et la pièce lisse ne
       bougeaient pas pareil, et un rétroviseur sur sa tige ou une lame tenue par deux mâts se décollaient de la caisse */
    const GAP = 0.05, C = 0.15, gk = (a, b, d) => ((a + 512) * 1024 + b + 512) * 1024 + d + 512, nt = n / 3;
    const rig = (i) => id[i] === -1 && mk && mk[i] < 0.5, isR = (t) => rig(t * 3) && rig(t * 3 + 1) && rig(t * 3 + 2), isB = (t) => !mk || (mk[t * 3] >= 0.5 && mk[t * 3 + 1] >= 0.5 && mk[t * 3 + 2] >= 0.5);
    const GR = new Map(), GB = new Map();
    for (let t = 0; t < nt; t++) {
      const r = isR(t); if (!r && !isB(t)) continue;
      const o = t * 9, M = r ? GR : GB;
      const x0 = Math.floor((Math.min(P[o], P[o + 3], P[o + 6]) - GAP) / C), x1 = Math.floor((Math.max(P[o], P[o + 3], P[o + 6]) + GAP) / C);
      const y0 = Math.floor((Math.min(P[o + 1], P[o + 4], P[o + 7]) - GAP) / C), y1 = Math.floor((Math.max(P[o + 1], P[o + 4], P[o + 7]) + GAP) / C);
      const z0 = Math.floor((Math.min(P[o + 2], P[o + 5], P[o + 8]) - GAP) / C), z1 = Math.floor((Math.max(P[o + 2], P[o + 5], P[o + 8]) + GAP) / C);
      for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) for (let d = z0; d <= z1; d++) { const k = gk(a, b, d), l = M.get(k); if (l) l.push(t); else M.set(k, [t]); }
    }
    const cell = (M, x, y, z) => M.get(gk(Math.floor(x / C), Math.floor(y / C), Math.floor(z / C)));
    const bc = [0, 0, 0], bary = (t, x, y, z) => {
      const o = t * 9, v0x = P[o + 3] - P[o], v0y = P[o + 4] - P[o + 1], v0z = P[o + 5] - P[o + 2], v1x = P[o + 6] - P[o], v1y = P[o + 7] - P[o + 1], v1z = P[o + 8] - P[o + 2];
      const v2x = x - P[o], v2y = y - P[o + 1], v2z = z - P[o + 2], d00 = v0x * v0x + v0y * v0y + v0z * v0z, d01 = v0x * v1x + v0y * v1y + v0z * v1z, d11 = v1x * v1x + v1y * v1y + v1z * v1z;
      const d20 = v2x * v0x + v2y * v0y + v2z * v0z, d21 = v2x * v1x + v2y * v1y + v2z * v1z, den = d00 * d11 - d01 * d01 || 1, v = (d11 * d20 - d01 * d21) / den, w = (d00 * d21 - d01 * d20) / den;
      bc[0] = 1 - v - w; bc[1] = v; bc[2] = w;
    };
    const rho = new Float32Array(n), CC = 0.25, GC = new Map(), seenC = new Set();
    const addC = (x, y, z) => { const k = gk(Math.floor(x / 0.04), Math.floor(y / 0.04), Math.floor(z / 0.04)); if (seenC.has(k)) return; seenC.add(k); const c = gk(Math.floor(x / CC), Math.floor(y / CC), Math.floor(z / CC)), l = GC.get(c); if (l) l.push(x, y, z); else GC.set(c, [x, y, z]); };
    const su = new Set(), sb = new Set();
    for (let i = 0; i < n; i++) {
      if (rig(i)) {          // sommet rigide près d'une face de tôle : point de contact, et la face plie comme la pièce
        const k = Q(i); if (su.has(k)) continue; su.add(k);
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], l = cell(GB, x, y, z); if (!l) continue;
        for (const t of l) if (d2tri(x, y, z, P, t) < GAP * GAP) { addC(CP[0], CP[1], CP[2]); rho[t * 3] = rho[t * 3 + 1] = rho[t * 3 + 2] = 1; }
      } else if (!mk || mk[i] >= 0.5) {          // sommet de tôle près d'une face rigide
        const k = Q(i); if (sb.has(k)) continue; sb.add(k);
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], l = cell(GR, x, y, z); if (!l) continue;
        for (const t of l) if (d2tri(x, y, z, P, t) < GAP * GAP) { addC(x, y, z); break; }
      }
    }
    const rhoAt = (x, y, z) => {
      const cx = Math.floor(x / CC), cy = Math.floor(y / CC), cz = Math.floor(z / CC); let d = 1;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const l = GC.get(gk(cx + a, cy + b, cz + c)); if (l) for (let q = 0; q < l.length; q += 3) { const e = (l[q] - x) ** 2 + (l[q + 1] - y) ** 2 + (l[q + 2] - z) ** 2; if (e < d) d = e; } }
      return Math.max(0, Math.min(1, 1 - (Math.sqrt(d) - 0.03) / 0.22));
    };
    if (GC.size) { const memo = new Map(); for (let i = 0; i < n; i++) { if (mk && mk[i] < 0.5) continue; const k = Q(i); let v = memo.get(k); if (v === undefined) memo.set(k, (v = rhoAt(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]))); if (v > rho[i]) rho[i] = v; } }
    /* épingles : un point qui touche une grande face loin de ses coins (le pied d'un mât au milieu d'une lame, une barre posée en travers
       d'un aileron, la tôle sous le milieu d'un becquet) suit cette face, point pour point. Sans ça, la face, décrite par ses seuls coins,
       ne pliait pas comme ce qui la touchait en son milieu, et ils se séparaient sous un gros choc. Une pièce rigide est en jeu (la tôle
       contre la tôle se froisse librement) */
    const GL = new Map(), big = (t) => { const o = t * 9; return Math.max((P[o] - P[o + 3]) ** 2 + (P[o + 1] - P[o + 4]) ** 2 + (P[o + 2] - P[o + 5]) ** 2, (P[o + 3] - P[o + 6]) ** 2 + (P[o + 4] - P[o + 7]) ** 2 + (P[o + 5] - P[o + 8]) ** 2, (P[o + 6] - P[o]) ** 2 + (P[o + 7] - P[o + 1]) ** 2 + (P[o + 8] - P[o + 2]) ** 2) > 0.04; };
    for (let t = 0; t < nt; t++) {
      if (!(isR(t) || isB(t)) || !big(t)) continue; const o = t * 9;
      const x0 = Math.floor((Math.min(P[o], P[o + 3], P[o + 6]) - GAP) / C), x1 = Math.floor((Math.max(P[o], P[o + 3], P[o + 6]) + GAP) / C);
      const y0 = Math.floor((Math.min(P[o + 1], P[o + 4], P[o + 7]) - GAP) / C), y1 = Math.floor((Math.max(P[o + 1], P[o + 4], P[o + 7]) + GAP) / C);
      const z0 = Math.floor((Math.min(P[o + 2], P[o + 5], P[o + 8]) - GAP) / C), z1 = Math.floor((Math.max(P[o + 2], P[o + 5], P[o + 8]) + GAP) / C);
      for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) for (let d = z0; d <= z1; d++) { const k = gk(a, b, d), l = GL.get(k); if (l) l.push(t); else GL.set(k, [t]); }
    }
    const pk = new Map(), pt3 = [], pb = [], px = [], pv = [];
    for (let i = 0; i < n; i++) {
      if (id[i] !== -1) continue; const ri = mk && mk[i] < 0.5;
      const k = Q(i) * 2 + (ri ? 1 : 0); let p = pk.get(k);
      if (p === undefined) {
        p = -1; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], l = cell(GL, x, y, z);
        if (l) {
          let bt = -1, bd = 0.0025;
          for (const t of l) {
            if (!ri && !isR(t)) continue;          // tôle contre tôle : non
            const o = t * 9; let own = false; for (let c = 0; c < 3 && !own; c++) own = (x - P[o + c * 3]) ** 2 + (y - P[o + c * 3 + 1]) ** 2 + (z - P[o + c * 3 + 2]) ** 2 < 1e-8;
            if (own) continue;
            const d = d2tri(x, y, z, P, t); if (d >= bd) continue;
            let far = true; for (let c = 0; c < 3 && far; c++) if ((CP[0] - P[o + c * 3]) ** 2 + (CP[1] - P[o + c * 3 + 1]) ** 2 + (CP[2] - P[o + c * 3 + 2]) ** 2 < 0.01) far = false;
            if (far) { bd = d; bt = t; }
          }
          if (bt >= 0) { d2tri(x, y, z, P, bt); bary(bt, CP[0], CP[1], CP[2]); p = pt3.length; pt3.push(bt); pb.push(bc[0], bc[1], bc[2]); px.push(x, y, z); pv.push([]); }
        }
        pk.set(k, p);
      }
      if (p >= 0) pv[p].push(i);
    }
    const pvo = new Int32Array(pv.length + 1); for (let p = 0; p < pv.length; p++) pvo[p + 1] = pvo[p] + pv[p].length;
    const pin = { m: pv.length, t: Int32Array.from(pt3), b: Float32Array.from(pb), x: Float32Array.from(px), vo: pvo, vs: Int32Array.from([].concat(...pv)), tmp: new Float32Array(pv.length * 3) };
    const S = { n, id, L: L.map((l) => Int32Array.from(l)), anc: Float32Array.from(anc), kind, att, nb: L.length, base: n, rho, rhoAt: GC.size ? rhoAt : null, pin };
    if (SCACHE.size > 32) SCACHE.clear(); SCACHE.set(ck, S);
    return S;
  }
  const size = (S) => S.n + S.nb * 4 + 1;
  /* avant chaque choc : blocs repérés, place réservée au bout de car.dentAmt, vitres remises à neuf si la tôle l'a été */
  function prep(car) {
    const g = car.geo; let S = g.userData.chs;
    if (!S || S.n !== g.attributes.position.count) S = g.userData.chs = scan(car);
    const need = size(S);
    if (!car.dentAmt || car.dentAmt.length !== need) { const e = new Float32Array(need); if (car.dentAmt) e.set(car.dentAmt.subarray(0, Math.min(S.n, car.dentAmt.length))); car.dentAmt = e; }
    if (!car.dentAmt[need - 1]) glassRest(car);
    return S;
  }
  /* après la tôle : roues (elles suivent ce qui les porte) et casque d'un bloc, puis les vitres ; marque « abîmée depuis la dernière
     remise à neuf » */
  function after(car, S, E, mv) {
    const g = car.geo, dent = car.dentAmt, arr = g.attributes.position.array, R = car.restPos, pt = g.userData.part, lost = car.lost | 0;
    /* épingles (calculées toutes d'abord, puis posées : l'ordre ne compte pas) */
    const N = S.pin, tp = N.tmp;
    for (let p = 0; p < N.m; p++) {
      const t = N.t[p] * 3; let dx = 0, dy = 0, dz = 0;
      for (let c = 0; c < 3; c++) { const r = (t + c) * 3, w = N.b[p * 3 + c]; dx += w * (arr[r] - R[r]); dy += w * (arr[r + 1] - R[r + 1]); dz += w * (arr[r + 2] - R[r + 2]); }
      tp[p * 3] = N.x[p * 3] + dx; tp[p * 3 + 1] = N.x[p * 3 + 1] + dy; tp[p * 3 + 2] = N.x[p * 3 + 2] + dz;
    }
    for (let p = 0; p < N.m; p++) {
      const t = N.t[p] * 3; if (pt && ((pt[t] && (lost >> pt[t]) & 1))) continue;          // face d'une pièce arrachée : plus d'appui
      for (let v = N.vo[p]; v < N.vo[p + 1]; v++) {
        const i = N.vs[v], r = i * 3; if (pt && pt[i] && (lost >> pt[i]) & 1) continue;
        if (arr[r] !== tp[p * 3] || arr[r + 1] !== tp[p * 3 + 1] || arr[r + 2] !== tp[p * 3 + 2]) { arr[r] = tp[p * 3]; arr[r + 1] = tp[p * 3 + 1]; arr[r + 2] = tp[p * 3 + 2]; mv[i] = 1; }
      }
    }
    for (let b = 0; b < S.nb; b++) {
      const o = S.base + b * 4, A = S.att[b]; let ox, oy, oz;
      if (A && A.length) {
        ox = oy = oz = 0; for (let q = 0; q < A.length; q++) { const r = A[q] * 3; ox += arr[r] - R[r]; oy += arr[r + 1] - R[r + 1]; oz += arr[r + 2] - R[r + 2]; }
        ox /= A.length; oy /= A.length; oz /= A.length;
      } else {
        if (!DentField.at(S.anc[b * 3] + dent[o + 1], S.anc[b * 3 + 1] + dent[o + 2], S.anc[b * 3 + 2] + dent[o + 3], dent, o, E, true)) continue;
        ox = dent[o + 1] + E.ox; oy = dent[o + 2] + E.oy; oz = dent[o + 3] + E.oz;
      }
      if (S.kind[b] === 0) oy = Math.max(oy, Math.min(dent[o + 2], -0.04));          // une roue ne s'enfonce pas dans la piste
      if (ox === dent[o + 1] && oy === dent[o + 2] && oz === dent[o + 3]) continue;
      dent[o + 1] = ox; dent[o + 2] = oy; dent[o + 3] = oz;
      const l = S.L[b];
      for (let j = 0; j < l.length; j++) { const i = l[j], r = i * 3; arr[r] = R[r] + ox; arr[r + 1] = R[r + 1] + oy; arr[r + 2] = R[r + 2] + oz; mv[i] = 1; }
    }
    glassDent(car, E, S);
    dent[size(S) - 1] = 1;
  }
  /* déplacement d'une roue (k) depuis l'état neuf ; tableau partagé, à lire tout de suite */
  function off(car, k) {
    const g = car.geo, S = g && g.userData.chs, d = car.dentAmt;
    if (!S || k >= S.nb || !d || d.length !== size(S) || S.n !== g.attributes.position.count) { OUT[0] = OUT[1] = OUT[2] = 0; return OUT; }
    const o = S.base + k * 4; OUT[0] = d[o + 1]; OUT[1] = d[o + 2]; OUT[2] = d[o + 3]; return OUT;
  }
  /* après une remise à neuf (overlayFollow) : vitres aussi */
  function sync(car) {
    const g = car.geo, S = g && g.userData.chs, d = car.dentAmt;
    if (S && d && S.n === g.attributes.position.count && d.length === size(S) && !d[d.length - 1]) glassRest(car);
  }

  /* ---- vitres (Hyper et plus : maillage transparent à part, 15l-ambiance.js) ---- */
  function glassSt(car) {
    const gm = car.glassMesh; if (!gm || !gm.geometry) return null;
    const p = gm.geometry.attributes.position; let G = gm.geometry.userData.chs;
    if (!G || G.n !== p.count) G = gm.geometry.userData.chs = { n: p.count, rest: p.array.slice(), dent: new Float32Array(p.count), dirty: false, rho: null };
    return G;
  }
  function glassUpd(gm) { const g = gm.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); }
  function glassRest(car) { const G = glassSt(car); if (!G || !G.dirty) return; car.glassMesh.geometry.attributes.position.array.set(G.rest); G.dent.fill(0); G.dirty = false; glassUpd(car.glassMesh); }
  function glassDent(car, E, S) {
    const G = glassSt(car); if (!G) return;
    if (!G.rho) { G.rho = new Float32Array(G.n); if (S && S.rhoAt) for (let i = 0; i < G.n; i++) G.rho[i] = S.rhoAt(G.rest[i * 3], G.rest[i * 3 + 1], G.rest[i * 3 + 2]); }          // comme la tôle autour
    const a = car.glassMesh.geometry.attributes.position.array; let moved = false;
    for (let i = 0; i < G.n; i++) { const o = i * 3; if (!DentField.at(a[o], a[o + 1], a[o + 2], G.dent, i, E, G.rho[i])) continue; a[o] += E.ox; a[o + 1] += E.oy; a[o + 2] += E.oz; moved = true; }
    if (moved) { G.dirty = true; glassUpd(car.glassMesh); }
  }

  return { append, links, prep, after, off, sync, scan, size };
})();

{
  /* suspensions et attaches ajoutées à la carrosserie, après toutes les autres étapes de construction (raccourcissement des ovales compris) */
  const bb = buildBody;
  buildBody = function () {
    const n0 = WHEEL_LOG.length; HEAD_LOG = null; const g = bb.apply(this, arguments);
    try { Chassis.links(g, WHEEL_LOG.slice(n0), HEAD_LOG); } catch (e) { console.warn(e); }
    return g;
  };
  /* avant chaque rendu : moyeux des roues tournantes (WheelRig) et disques Hyper Max à la place de la roue, même en pause
     (flashback, remise à neuf) */
  const gr = Game.render;
  Game.render = function () {
    try {
      for (const c of this.cars || []) {
        if (c.wRig) WheelRig.place(c);
        const D = c.det; if (D && D.wh) for (const w of D.wh) { const o = Chassis.off(c, w.k); w.g.position.set(w.bx + o[0], w.by + o[1] + (c.wRig && c.wRig.mesh.visible ? w.src.sy || 0 : 0), w.bz + o[2]); }
      }
      Amb.brakesDraw(this);          // disques rougis (15l-ambiance.js), après les roues
    } catch (e) { if (!Game._chsErr) { Game._chsErr = 1; console.warn(e); } }
    return gr.apply(this, arguments);
  };
  /* feux stop copiés pour une voiture abîmée (overlayFollow) : la copie est rendue avant de reprendre la forme de la discipline */
  const rb = rebuildCar;
  rebuildCar = function (car) {
    const bm = car.brakeMesh; if (bm && bm.geometry && bm.geometry.userData.own) { const old = bm.geometry; bm.geometry = brakeGeo; old.dispose(); }
    const lv0 = CarLOD.lv; let r; CarLOD.lv = CarLOD.of(car); try { r = rb.apply(this, arguments); } finally { CarLOD.lv = lv0; }          // détail propre à cette voiture
    try { if (car.geo && car.restPos) Chassis.prep(car); } catch (e) { console.warn(e); }          // repérage fait au chargement, pas au premier choc (à-coup en course)
    return r;
  };
}

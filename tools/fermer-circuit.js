'use strict';
/* =====================================================================
   Fermer un tracé de circuit (finitions 5 : nouveaux circuits).
   Un tracé est une suite de segments ['S', longueur] et ['A', angle en degrés (+ : à gauche), rayon, relèvement], comme dans TRACKS.
   On le dessine à la main, virage par virage ; l'outil le referme exactement :
   - l'angle d'un virage choisi (fixA) est corrigé pour que la somme fasse +360 (sens inverse des aiguilles) ou -360 (sens des aiguilles) ;
   - deux lignes droites choisies (free), non parallèles, sont allongées ou raccourcies pour revenir au point de départ.
   Il vérifie ensuite que la piste ne se coupe pas : deux portions éloignées le long du tour doivent rester à plus de `gap` mètres.
   Usage : node tools/fermer-circuit.js chemin/des/traces.js [id]   (le fichier exporte { id: { segs, free: [i, j], fixA: k, dir: ±1, width, gap } })
   Sortie : les segments refermés (3 décimales), la longueur, l'encombrement, l'écart minimal entre portions.
   ===================================================================== */
const path = require('path');

function trace(segs, step) {
  const pts = []; let x = 0, z = 0, th = Math.PI / 2, u = 0;
  for (let i = 0; i < segs.length; i++) {
    const q = segs[i];
    if (q[0] === 'S') { const L = q[1]; for (let t = 0; t < L; t += step) pts.push([x + Math.sin(th) * t, z + Math.cos(th) * t, u + t, i]); x += Math.sin(th) * L; z += Math.cos(th) * L; u += L; }
    else {
      const dir = q[1] >= 0 ? 1 : -1, R = q[2], a = Math.abs(q[1]) * Math.PI / 180, len = a * R;
      for (let t = 0; t < len; t += step) { const th1 = th + dir * t / R; pts.push([x - dir * R * (Math.cos(th1) - Math.cos(th)), z + dir * R * (Math.sin(th1) - Math.sin(th)), u + t, i]); }
      const th1 = th + dir * a; x += -dir * R * (Math.cos(th1) - Math.cos(th)); z += dir * R * (Math.sin(th1) - Math.sin(th)); th = th1; u += len;
    }
  }
  return { pts, x, z, th, total: u };
}
/* cap (radians) au début de chaque segment */
function headings(segs) { const H = []; let th = Math.PI / 2; for (const q of segs) { H.push(th); if (q[0] === 'A') th += q[1] * Math.PI / 180; } return H; }

function close(def) {
  const segs = def.segs.map((q) => q.slice()), dir = def.dir || 1;
  const sumA = segs.reduce((a, q) => a + (q[0] === 'A' ? q[1] : 0), 0);
  if (def.fixA != null) segs[def.fixA][1] += dir * 360 - sumA;
  const [i, j] = def.free, H = headings(segs);
  for (let it = 0; it < 3; it++) {
    const T = trace(segs, 50), ex = T.x, ez = T.z;
    const ax = Math.sin(H[i]), az = Math.cos(H[i]), bx = Math.sin(H[j]), bz = Math.cos(H[j]), det = ax * bz - az * bx;
    if (Math.abs(det) < 1e-6) throw new Error(def.id + ' : lignes droites libres parallèles');
    const a = (-ex * bz + ez * bx) / det, b = (-ax * ez + az * ex) / det;          // a * A + b * B = -E
    segs[i][1] += a; segs[j][1] += b;
  }
  const T = trace(segs, 2), err = Math.hypot(T.x, T.z) + Math.abs(((T.th - Math.PI / 2) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) * 100;
  /* la piste ne se coupe pas : écart minimal entre deux points à plus de 160 m l'un de l'autre le long du tour */
  const P = T.pts, n = P.length, total = T.total; let best = 1e9, where = null;
  for (let a = 0; a < n; a += 2) for (let b = a + 2; b < n; b += 2) {
    let du = Math.abs(P[a][2] - P[b][2]); du = Math.min(du, total - du); if (du < 160) continue;
    const d = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]); if (d < best) { best = d; where = [Math.round(P[a][2]), Math.round(P[b][2]), P[a][3], P[b][3]]; }
  }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  const short = segs.map((q, k) => [q, k]).filter(([q]) => q[0] === 'S' && q[1] < 20).map(([q, k]) => k + ':' + q[1].toFixed(1));
  return { segs: segs.map((q) => q.map((v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v))), err, total, size: [x1 - x0, z1 - z0], gap: best, where, short };
}

/* tracé dessiné par points de passage, comme sur un plan : [x, y, rayon] en mètres (y vers le haut du plan, sens trigonométrique = à gauche).
   Le point 0 est le dernier virage avant la ligne des stands ; l'arête 0 → 1 est la ligne des stands (segment 0 du circuit).
   Chaque sommet devient un arc tangent aux deux arêtes (congé), les arêtes deviennent des lignes droites : la boucle est fermée par construction.
   Retourne aussi les rayons trop grands (le congé déborde de l'arête) */
function fromPoints(P) {
  const n = P.length, ang = [], tan = [], bad = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1];
    const phi = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); ang.push(phi); tan.push(b[2] * Math.tan(Math.abs(phi) / 2));
  }
  const segs = [];
  for (let k = 0; k < n; k++) {
    const i = (k + 1) % n, a = P[k], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) - tan[k] - tan[i];
    if (L < -0.01) bad.push(k + '→' + i + ' (' + L.toFixed(1) + ' m)');
    if (L > 0.01 || k === 0) segs.push(['S', k === 0 ? Math.max(L, 1) : L]);
    segs.push(['A', ang[i] * 180 / Math.PI, b[2], 0]);
  }
  return { segs, bad, sum: ang.reduce((x, y) => x + y, 0) * 180 / Math.PI };
}
function check(segs) {
  const T = trace(segs, 2), err = Math.hypot(T.x, T.z) + Math.abs(((T.th - Math.PI / 2) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) * 100;
  const P = T.pts, n = P.length, total = T.total; let best = 1e9, where = null;
  for (let a = 0; a < n; a += 2) for (let b = a + 2; b < n; b += 2) {
    let du = Math.abs(P[a][2] - P[b][2]); du = Math.min(du, total - du); if (du < 160) continue;
    const d = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]); if (d < best) { best = d; where = [Math.round(P[a][2]), Math.round(P[b][2]), P[a][3], P[b][3]]; }
  }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  return { err, total, size: [x1 - x0, z1 - z0], gap: best, where, pts: P };
}

if (require.main === module) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--')), file = args[0], only = args[1];
  if (!file) { console.log('usage : node tools/fermer-circuit.js traces.js [id]'); process.exit(1); }
  const L = require(path.resolve(file)); let bad = 0; const svgArg = process.argv.find((a) => a.startsWith('--svg=')), svgOut = svgArg ? svgArg.slice(6) : null, svgs = [];
  for (const [id, def] of Object.entries(L)) {
    if (only && id !== only) continue;
    let r;
    if (def.pts) { const F = fromPoints(def.pts), C = check(F.segs); r = Object.assign(C, { segs: F.segs.map((q) => q.map((v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v))), short: F.bad }); }
    else r = close(Object.assign({ id }, def));
    const need = def.gap || (def.width || 14) + 24;
    if (svgOut) svgs.push([id, r]);
    const ok = r.err < 0.05 && r.gap >= need && !r.short.length; if (!ok) bad++;
    console.log((ok ? 'OK   ' : 'PB   ') + id + ' · ' + (r.total / 1000).toFixed(3) + ' km · ' + Math.round(r.size[0]) + ' × ' + Math.round(r.size[1]) + ' m · écart min ' + r.gap.toFixed(1) + ' m (s ' + (r.where || []).join(', ') + ')' + (r.short.length ? ' · droites trop courtes ' + r.short.join(' ') : '') + (r.err >= 0.05 ? ' · non fermé ' + r.err.toFixed(3) : ''));
    console.log('     segs: ' + JSON.stringify(r.segs).replace(/"/g, "'").replace(/\],\[/g, '], ['));
  }
  if (svgOut) {          // planche de contrôle : chaque tracé, départ en vert, numéros des segments
    const cells = svgs.map(([id, r]) => { const P = r.pts || check(r.segs).pts; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
      const sc = 380 / Math.max(x1 - x0, z1 - z0, 1), X = (p) => 10 + (p[0] - x0) * sc, Y = (p) => 10 + (p[1] - z0) * sc;
      const d = P.map((p, k) => (k ? 'L' : 'M') + X(p).toFixed(1) + ' ' + Y(p).toFixed(1)).join(' ') + 'Z';
      let lab = '', last = -1; for (const p of P) if (p[3] !== last) { last = p[3]; lab += '<text x="' + (X(p) + 3).toFixed(0) + '" y="' + (Y(p) - 3).toFixed(0) + '" font-size="9" fill="#555">' + p[3] + '</text>'; }
      return '<div style="display:inline-block;margin:4px;border:1px solid #ccc"><div style="font:12px sans-serif">' + id + ' · ' + (r.total / 1000).toFixed(2) + ' km · ' + r.gap.toFixed(0) + ' m</div><svg width="400" height="400"><path d="' + d + '" fill="none" stroke="#222" stroke-width="3"/>' + lab + '<circle cx="' + X(P[0]) + '" cy="' + Y(P[0]) + '" r="5" fill="#0a0"/></svg></div>'; });
    require('fs').writeFileSync(svgOut, '<html><body style="margin:0;background:#fff">' + cells.join('') + '</body></html>');
  }
  process.exit(bad ? 1 : 0);
}
module.exports = { close, trace, fromPoints, check };

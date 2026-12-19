// Forme des virages : node tools/audit/virages.js --disc=gp [--tracks=road,vallon] [--v=1]. « courbure qui saute » : rayon atteint d un coup, sans courbe de raccordement
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const disc = arg('disc', 'gp'), only = arg('tracks', ''), verbose = !!arg('v', '');
function analyse([tid, disc]) {
  const N = window.NASDES, G = N.Game, T = N.Track; G.raceDiscId = disc; G.trackOverride = tid; G.startRace(3);
  const ds = 2, n = Math.floor(T.total / ds), K = new Float64Array(n); for (let i = 0; i < n; i++) K[i] = T.curvAt(i * ds);
  // virages : |k| > 1/600 (rayon < 600 m), regroupés, même sens
  const corners = []; let c = null;
  for (let i = 0; i < n; i++) { const k = K[i], on = Math.abs(k) > 1 / 600; if (on && c && Math.sign(k) === c.sg) { c.e = i; } else { if (c) corners.push(c); c = on ? { b: i, e: i, sg: Math.sign(k) } : null; } }
  if (c) corners.push(c);
  const out = []; let jumps = 0, sudden = 0, maxDk = 0;
  for (const q of corners) {
    const len = (q.e - q.b + 1) * ds; if (len < 12) continue;
    let kmax = 0, imax = q.b; for (let i = q.b; i <= q.e; i++) if (Math.abs(K[i]) > kmax) { kmax = Math.abs(K[i]); imax = i; }
    // entrée « douce » : partie de l'entrée à moins d'un tiers de la courbure maximale, puis montée brusque
    let soft = 0; for (let i = q.b; i < imax; i++) if (Math.abs(K[i]) < kmax / 3) soft += ds;
    let dk = 0; for (let i = Math.max(1, q.b); i <= q.e; i++) dk = Math.max(dk, Math.abs(K[i] - K[i - 1]) / ds);
    // le plus fort resserrement sur 10 m : rayon divisé par combien
    let tight = 1; for (let i = q.b; i + 5 <= q.e; i++) { const a = Math.abs(K[i]), b = Math.abs(K[i + 5]); if (a > 1e-6 && b / a > tight) tight = b / a; }
    maxDk = Math.max(maxDk, dk);
    const bad = soft >= 25 && kmax > 1 / 120 && tight >= 3;
    if (bad) sudden++;
    if (dk > 1 / 120 / 6) jumps++;          // la courbure d'un virage de 120 m de rayon atteinte en moins de 6 m
    let i10 = q.b, i90 = imax; for (let i = q.b; i <= imax; i++) { if (Math.abs(K[i]) < 0.1 * kmax) i10 = i; } for (let i = imax; i >= q.b; i--) if (Math.abs(K[i]) < 0.9 * kmax) { i90 = i; break; }
    let flat = 0; for (let i = q.b; i <= q.e; i++) if (Math.abs(K[i]) > 0.9 * kmax) flat += ds;
    out.push({ s: q.b * ds, len, r: Math.round(1 / kmax), soft, tight: +tight.toFixed(1), dk: +(dk * 1e4).toFixed(1), bad, tr: Math.max(0, (i90 - i10) * ds), flat });
  }
  const angles = corners.map((q) => { let a = 0; for (let i = q.b; i <= q.e; i++) a += Math.abs(K[i]) * ds; return a * 57.3; });
  const trs = out.map((x) => x.tr).sort((a, b) => a - b), fl = out.map((x) => x.flat / x.len).sort((a, b) => a - b), fast = out.filter((x) => x.r >= 150).length;
  return { trMed: trs[Math.floor(trs.length / 2)] || 0, flatMed: +(fl[Math.floor(fl.length / 2)] || 0).toFixed(2), fast, id: tid, name: T.def.name, total: Math.round(T.total), n: out.length, sudden, jumps, list: out.filter((x) => x.bad).slice(0, 4), radii: out.map((x) => x.r).sort((a, b) => a - b), ang: angles.filter((a) => a > 5).map((a) => Math.round(a)) };
}
(async () => {
  const br = await L.browser();
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) }, viewport: { width: 480, height: 270 }, timeout: 90000 });
  const ids = only ? only.split(',') : await page.evaluate((d) => (window.NASDES.DISC[d] || {}).tracks || [], disc);
  for (const id of ids) {
    const r = await page.evaluate(analyse, [id, disc]);
    console.log(id.padEnd(10), String(r.total).padStart(5), 'm ·', r.n, 'virages ·', r.sudden, 'à entrée douce puis resserrement brusque ·', r.jumps, 'à courbure qui saute · entrée (10→90 %) médiane', r.trMed, 'm · part à rayon constant', r.flatMed, '·', r.fast, 'rapides (R ≥ 150 m) · rayons', r.radii.slice(0, 6).join('/') + '…' + r.radii.slice(-2).join('/'), '·', T(r.name));
    if (verbose) for (const x of r.list) console.log('     s=' + x.s + ' m · ' + x.len + ' m · rayon mini ' + x.r + ' m · entrée douce ' + x.soft + ' m · rayon ÷' + x.tight + ' en 10 m');
  }
  function T(s) { return s; }
  console.log(errs.length ? 'ERR ' + errs.slice(0, 3).join(' / ') : 'aucune erreur');
  await ctx.close(); await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

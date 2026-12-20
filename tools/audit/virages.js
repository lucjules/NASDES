// Forme des virages et règles de tracé (audit 8, § 2.6 ; lot C) : node tools/audit/virages.js --disc=gp [--tracks=road,vallon] [--v=1] [--ease=0]
//   par virage : rayon le plus serré, angle, longueur du raccordement d'entrée (courbure de 10 à 90 % de son maximum), saut de courbure
//   (la plus forte variation sur 2 m, rapportée au maximum du virage : 1 = le rayon atteint d'un coup, sans raccordement) ;
//   par circuit : familles de virages et règles du Grand Prix (2-3 épingles, 3-5 moyens, 3-5 rapides, 1-2 courbes à fond, une ligne droite de 700 m).
//   Les circuits de ville (rues, port, vieille ville) et les routes de montagne suivent le tracé des rues ou de la pente : comptés à part,
//   hors règles, comme en vrai.
//   --ease=0 : sans les raccordements du lot C (Track.ease = false), pour comparer (le jeu se voit alors modifié : l’anti-triche coupe
//   l’envoi en ligne et l’écrit dans la console, c’est attendu).
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const disc = arg('disc', 'gp'), only = arg('tracks', ''), verbose = !!arg('v', ''), ease = arg('ease', '1') !== '0';
/* familles (rayon le plus serré, m) et nombre attendu sur un circuit de Grand Prix */
const ROUTE = { city: 'ville', urban: 'ville', port: 'ville', riviera: 'ville', town: 'ville', alpine: 'montagne', mount: 'montagne' };
const FAM = [['épingles', 0, 30, 2, 3], ['lents', 30, 50, 0, 99], ['moyens', 50, 150, 3, 5], ['rapides', 150, 400, 3, 5], ['à fond', 400, 1e9, 1, 2]];
function analyse([tid, disc, ease]) {
  const N = window.NASDES, G = N.Game, T = N.Track; if ('ease' in T) T.ease = ease; G.raceDiscId = disc; G.trackOverride = tid; G.startRace(3);
  const ds = 2, n = Math.floor(T.total / ds), K = new Float64Array(n); for (let i = 0; i < n; i++) K[i] = T.curvAt(i * ds);
  // virages : |k| > 1/600 (rayon < 600 m), regroupés, même sens
  const corners = []; let c = null;
  for (let i = 0; i < n; i++) { const k = K[i], on = Math.abs(k) > 1 / 600; if (on && c && Math.sign(k) === c.sg) { c.e = i; } else { if (c) corners.push(c); c = on ? { b: i, e: i, sg: Math.sign(k) } : null; } }
  if (c) corners.push(c);
  // ligne droite la plus longue : |k| < 1/1500, tour bouclé
  let run = 0, best = 0; for (let i = 0; i < 2 * n; i++) { if (Math.abs(K[i % n]) < 1 / 1500) { run += ds; best = Math.max(best, Math.min(run, T.total)); } else run = 0; }
  const out = [];
  for (const q of corners) {
    const len = (q.e - q.b + 1) * ds; let kmax = 0, imax = q.b, ang = 0;
    for (let i = q.b; i <= q.e; i++) { ang += Math.abs(K[i]) * ds; if (Math.abs(K[i]) > kmax) { kmax = Math.abs(K[i]); imax = i; } }
    ang *= 57.3; if (len < 12 || ang < 6) continue;
    let step = 0; for (let i = q.b; i <= q.e + 1; i++) { const a = Math.abs(K[(i - 1 + n) % n]), b = Math.abs(K[i % n]); step = Math.max(step, Math.abs(b - a) / kmax); }
    let i10 = q.b, i90 = imax; for (let i = q.b; i <= imax; i++) if (Math.abs(K[i]) < 0.1 * kmax) i10 = i; for (let i = imax; i >= q.b; i--) if (Math.abs(K[i]) < 0.9 * kmax) { i90 = i; break; }
    out.push({ s: q.b * ds, len, r: Math.round(1 / kmax), ang: Math.round(ang), tr: Math.max(0, (i90 - i10) * ds), step: +step.toFixed(2) });
  }
  const trs = out.map((x) => x.tr).sort((a, b) => a - b);
  return { id: tid, name: T.def.name, theme: T.def.theme || '', total: Math.round(T.total), straight: Math.round(best), list: out, trMed: trs[Math.floor(trs.length / 2)] || 0, jumps: out.filter((x) => x.step > 0.5).length };
}
(async () => {
  const br = await L.browser();
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) }, viewport: { width: 480, height: 270 }, timeout: 90000 });
  const ids = only ? only.split(',') : await page.evaluate((d) => (window.NASDES.DISC[d] || {}).tracks || [], disc);
  let ok = 0, road = 0;
  for (const id of ids) {
    const r = await page.evaluate(analyse, [id, disc, ease]);
    const fam = FAM.map(([nm, a, b, lo, hi]) => ({ nm, n: r.list.filter((x) => x.r >= a && x.r < b).length, lo, hi }));
    const kind = ROUTE[r.theme], fails = disc === 'gp' && !kind ? fam.filter((f) => f.n < f.lo || f.n > f.hi).map((f) => f.nm).concat(r.straight < 700 ? ['ligne droite'] : []) : [];
    if (kind) road++; else if (!fails.length) ok++;
    console.log((kind ? '--' : fails.length ? '  ' : 'OK') + ' ' + id.padEnd(11) + String(r.total).padStart(5) + ' m · ' + r.list.length + ' virages (' + fam.map((f) => f.n + ' ' + f.nm).join(', ') + ') · plus longue ligne droite ' + r.straight + ' m · raccordement médian ' + r.trMed + ' m · ' + r.jumps + ' à courbure qui saute' + (kind ? ' · ' + (kind === 'ville' ? 'circuit de ville' : 'route de montagne') : fails.length ? ' · hors règle : ' + fails.join(', ') : '') + ' · ' + r.name);
    if (verbose) for (const x of r.list) console.log('     s=' + x.s + ' m · ' + x.ang + '° · rayon ' + x.r + ' m · raccordement ' + x.tr + ' m · saut ' + x.step);
  }
  if (disc === 'gp') console.log(ok + ' circuits permanents sur ' + (ids.length - road) + ' dans les règles du Grand Prix' + (road ? ' (' + road + ' circuits de ville ou de montagne, marqués --, comptés à part)' : ''));
  console.log(errs.length ? 'ERR ' + errs.slice(0, 3).join(' / ') : 'aucune erreur');
  await ctx.close(); await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

// Braquage clavier maintenu (montée 3,2/s jusqu'au plein braquage) à vitesse donnée, piste « infinie » (pas de bas-côté ni de mur)
// node glisse.js --discs=gp:road,indy:inter,gt:road,stock:inter --v=30,55 [--esp=0,1,2]  (aide de stabilité du joueur, lot B ; 0 par défaut : la voiture seule)
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const discs = arg('discs', 'gp:road').split(',').map((x) => x.split(':')), vs = arg('v', '30,55').split(',').map(Number), cap = +arg('cap', 1), esps = arg('esp', '0').split(',').map(Number);
function test([d, t, v0, cap, esp]) {
  const N = window.NASDES, G = N.Game, T = N.Track; G.raceDiscId = d; G.trackOverride = t; G.startRace(4242);
  const R = G.race; R.state = 'green'; R.t = 999; R.greenTime = G.time - 100; R.flag = 'green';
  const sa = T.surfaceAt, cw = window.collideWalls; T.surfaceAt = () => 0; window.collideWalls = () => {};
  const c = G.player; for (const o of G.cars) if (o !== c) o.gone = true;
  const f = T.frame(100, {}); c.place(100, 0); c.th = f.th; c.w = 0; c.vx = Math.sin(f.th) * v0; c.vz = Math.cos(f.th) * v0; c.tire = 0; c.tt = N.COMP[c.comp | 0].topt; c.esp = esp;
  const h = 1 / 120; let kb = 0, maxSlip = 0, t3 = -1, t6 = -1, spin = false, aLatMax = 0, tt = 0, slMax = 0, vEnd = 0;
  for (let i = 0; i < 120 * 3; i++) {
    kb = Math.min(cap, kb + 3.2 * h); c.steer = kb; c.brk = 0;
    const sp = Math.hypot(c.vx, c.vz); c.thr = sp < v0 ? 1 : 0.35;
    N.stepCar(c, h); tt += h;
    const vf = c.vx * Math.sin(c.th) + c.vz * Math.cos(c.th), vl = c.vx * Math.cos(c.th) - c.vz * Math.sin(c.th), slip = Math.abs(Math.atan2(vl, Math.max(0.5, vf))) * 57.3;
    if (slip > maxSlip) maxSlip = slip; if (t3 < 0 && slip > 3) t3 = tt; if (t6 < 0 && slip > 6) t6 = tt; if (slip > 35) spin = true; aLatMax = Math.max(aLatMax, Math.abs(c.aLat || 0)); vEnd = Math.hypot(c.vx, c.vz);
  }
  T.surfaceAt = sa; window.collideWalls = cw;
  const pf = N.carPerf(c);
  return { slip: +maxSlip.toFixed(1), t3: +t3.toFixed(2), t6: +t6.toFixed(2), spin, aLat: +aLatMax.toFixed(1), grip: +pf.grip.toFixed(1), vEnd: Math.round(vEnd * 3.6) };
}
(async () => {
  const br = await L.browser();
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) }, viewport: { width: 640, height: 360 }, timeout: 90000 });
  for (const [d, t] of discs) for (const v of vs) for (const esp of esps) {
    const r = await page.evaluate(test, [d, t, v, cap, esp]);
    console.log((d + ':' + t).padEnd(14), Math.round(v * 3.6) + ' km/h' + (esps.length > 1 || esp ? ' · stabilité ' + ['sans', 'moyenne', 'complète'][esp] : ''), '· dérive max', r.slip + '°', '· >3° à', r.t3 < 0 ? '—' : r.t3 + ' s', '· >6° à', r.t6 < 0 ? '—' : r.t6 + ' s', r.spin ? '· TÊTE-À-QUEUE' : '', '· aLat max', r.aLat, '/ adhérence', r.grip, '· fin', r.vEnd, 'km/h');
  }
  console.log(errs.length ? 'ERR ' + errs.slice(0, 3).join(' / ') : 'aucune erreur');
  await ctx.close(); await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

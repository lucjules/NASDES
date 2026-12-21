// IA : où perd-elle du temps face au profil optimal ? node tools/audit/ia-trace.js --pairs=gp:road,gp:vallon --level=100
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const pairs = arg('pairs', 'gp:road').split(',').map((x) => x.split(':')), level = +arg('level', 100), skill = +arg('skill', 1);
function trace([d, t, sk, skill]) {
  const N = window.NASDES, G = N.Game, AI = N.AI, T = N.Track;
  G.raceDiscId = d; G.trackOverride = t; G.player._autoOn = false; G.startRace(4242);
  const dk = N.diffFromSkill(sk); N.Diff.pace = dk.pace; N.Diff.mist = 0; if ('line' in dk) N.Diff.line = dk.line;
  const c = G.cars[1]; for (const o of G.cars) if (o !== c) { o.gone = true; o.place(o.pj.s, 0); }
  c.gone = false; c.capV = 0; c.resetDamage(); AI.make(c, G.rng, 0, false); c.ai.skill = skill; c.ai.aggr = 0.5; c.ai.react = 0; c.fuel = N.FUEL.tank * 0.5;
  if (typeof Line !== 'undefined') c.ai.lineK = Math.min(1, 0.72 + 0.28 * skill);
  const s0 = T.wrap(-T.total * 0.35), f = T.frame(s0, {}); c.place(s0, 0); c.dist = s0 - T.total; c.prevS = c.pj.s;
  const v0 = c.P.vMax * 0.6; c.vx = Math.sin(f.th) * v0; c.vz = Math.cos(f.th) * v0;
  const R = G.race; R.state = 'green'; R.t = 999; R.greenTime = G.time - 100; R.rsT = 0; R.flag = 'green';
  const h = 1 / 120, n = Math.ceil(T.total / 5), OUT = new Uint8Array(n), V = new Float64Array(n), B = new Float64Array(n), TH = new Float64Array(n), LAT = new Float64Array(n), AL = new Float64Array(n), SL = new Float64Array(n); let tt = 0, t0 = -1, t1 = -1;
  for (let i = 0; i < 120 * 400 && c.dist < 2 * T.total; i++) {
    if (i % 4 === 0) AI.control(c, h * 4, G);
    N.stepCar(c, h); c.dist += T.wrapDelta(c.pj.s, c.prevS); c.prevS = c.pj.s; tt += h;
    if (t0 < 0 && c.dist >= 0) t0 = tt; if (t1 < 0 && c.dist >= T.total) t1 = tt;
    if (c.dist >= T.total && c.dist < 2 * T.total) { const k = Math.min(n - 1, Math.floor(T.wrap(c.pj.s) / 5)); V[k] = Math.hypot(c.vx, c.vz); if (Math.abs(c.pj.lat) > T.HW + 1.1) OUT[k] = 1; else if (Math.abs(c.pj.lat) > T.HW && OUT[k] !== 1) OUT[k] = 2; B[k] = Math.max(B[k], c.brk || 0); TH[k] = Math.max(TH[k], c.thr || 0); LAT[k] = c.pj.lat; AL[k] = Math.max(AL[k], Math.abs(c.aLat || 0)); SL[k] = Math.max(SL[k], Math.abs(Math.atan2(c.vl || 0, Math.max(1, c.vf || 0))) * 57.3); }
  }
  const p = N.carPerf(c), a = c.P.aero || 0, g = AI.gripOf(c) / (a ? N.Game && typeof aeroF !== 'undefined' ? aeroF(a, c.vf) : 1 : 1), o = {};
  const opt = Line.lapTime({ vMax: p.vMax, accel: p.accel, brake: p.brake, grip: g, aero: a }, 'line', 1, o);
  // profil optimal ramené sur une grille de 5 m en s (Line : points ~5 m le long de l'axe)
  const nO = o.V.length, VO = new Float64Array(n); for (let k = 0; k < n; k++) VO[k] = o.V[Math.min(nO - 1, Math.round(k * nO / n))];
  // zones : l'IA freine (B > 0.25) alors que l'optimal accélère ou reste à vitesse (VO[k+1] >= VO[k] - 0.05)
  const zones = []; let z = null;
  for (let k = 0; k < n; k++) {
    const kn = (k + 1) % n, optBrakes = VO[kn] < VO[k] - 0.15, bad = B[k] > 0.25 && !optBrakes;
    if (bad) { if (!z) z = { s: k * 5, e: k * 5, vin: V[k], vmin: V[k], vo: VO[k], r: Line.radiusAt ? Line.radiusAt(k * 5) : 0 }; z.e = k * 5; z.vmin = Math.min(z.vmin, V[k]); z.vo = Math.min(z.vo, VO[k]); }
    else if (z) { zones.push(z); z = null; }
  }
  // temps perdu par tranche de 100 m
  const loss = []; for (let k0 = 0; k0 < n; k0 += 20) { let ta = 0, to = 0; for (let k = k0; k < Math.min(n, k0 + 20); k++) { if (!(V[k] > 0)) continue; /* tranche non relevée (fin du tour) : ignorée */ ta += 5 / Math.max(1, V[k]); to += 5 / Math.max(1, VO[k]); } loss.push({ s: k0 * 5, d: ta - to, va: (5 * 20 / ta), vo: (5 * 20 / to) }); }
  loss.sort((x, y) => y.d - x.d);
  // marge d'adhérence utilisée dans les virages : aLat / adhérence à cette vitesse (rayon < 300 m sur la ligne)
  let su = 0, sn = 0; const ratios = [];
  for (let k = 0; k < n; k++) { const r = Line.radiusAt ? Line.radiusAt(k * 5) : 1e9; if (r < 300 && V[k] > 5) { const gl = g * (a ? aeroF(a, V[k]) : 1); ratios.push(AL[k] / gl); } }
  ratios.sort((x, y) => x - y); const med = ratios.length ? ratios[Math.floor(ratios.length / 2)] : 0, p90 = ratios.length ? ratios[Math.floor(ratios.length * 0.9)] : 0;
  const slips = Array.from(SL).filter((x) => x > 0).sort((x, y) => x - y);
  return { lap: t1 - t0, opt, hors: Array.from(OUT).filter((x) => x === 1).length * 5, bord: Array.from(OUT).filter((x) => x === 2).length * 5, W: Line.W, HW: T.HW, brakeTime: Array.from(B).filter((x) => x > 0.25).length * 5, zones: zones.filter((z) => z.e - z.s >= 10).map((z) => ({ s: z.s, len: z.e - z.s + 5, vin: +(z.vin * 3.6).toFixed(0), vmin: +(z.vmin * 3.6).toFixed(0), vopt: +(z.vo * 3.6).toFixed(0), r: Math.round(z.r) })), top: loss.slice(0, 6).map((l) => ({ s: l.s, perte: +l.d.toFixed(2), kmh: Math.round(l.va * 3.6), opt: Math.round(l.vo * 3.6) })), grip: { med: +med.toFixed(2), p90: +p90.toFixed(2) }, slip: { med: +(slips[Math.floor(slips.length / 2)] || 0).toFixed(1), p95: +(slips[Math.floor(slips.length * 0.95)] || 0).toFixed(1) }, total: Math.round(T.total) };
}
(async () => {
  const br = await L.browser();
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) }, viewport: { width: 640, height: 360 }, timeout: 90000 });
  for (const [d, t] of pairs) {
    const r = await page.evaluate(trace, [d, t, level, skill]);
    console.log('==', d + ':' + t, 'longueur', r.total, 'm · tour IA', r.lap.toFixed(2), '· optimal', r.opt.toFixed(2), '(+' + ((r.lap / r.opt - 1) * 100).toFixed(1) + ' %) · freinage sur', r.brakeTime, 'm · hors limites', r.hors, 'm · sur le vibreur', r.bord, 'm (ligne ±' + r.W.toFixed(1) + ' / piste ±' + r.HW + ')');
    console.log('   adhérence latérale utilisée en virage (aLat / max) : médiane', r.grip.med, '· 90e centile', r.grip.p90, '· angle de dérive médian', r.slip.med + '°', '· 95e', r.slip.p95 + '°');
    console.log('   freinages là où l\'optimal ne freine pas :', r.zones.length ? '' : 'aucun'); for (const z of r.zones) console.log('     s=' + z.s + ' m sur ' + z.len + ' m · ' + z.vin + ' → ' + z.vmin + ' km/h (optimal ' + z.vopt + ') · rayon ligne ' + z.r + ' m');
    console.log('   tranches de 100 m les plus coûteuses :'); for (const l of r.top) console.log('     s=' + l.s + ' : +' + l.perte + ' s · ' + l.kmh + ' km/h de moyenne (optimal ' + l.opt + ')');
  }
  console.log(errs.length ? 'ERR ' + errs.slice(0, 3).join(' / ') : 'aucune erreur');
  await ctx.close(); await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

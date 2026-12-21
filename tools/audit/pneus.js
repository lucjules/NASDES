// Gommes : relais de n tours par gomme, pilote IA seul. node tools/audit/pneus.js --pair=gp:road --laps=10 --phys=0,1
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const [d, t] = arg('pair', 'gp:road').split(':'), laps = +arg('laps', 10), physL = arg('phys', '0,1').split(',').map(Number), wearK = +arg('wear', 1);
function stint([d, t, comp, laps, phys, wearK]) {
  const N = window.NASDES, G = N.Game, AI = N.AI, T = N.Track; N.setPhysMode(phys); G.profile.opt.phys = phys;
  G.raceDiscId = d; G.trackOverride = t; G.player._autoOn = false; G.startRace(4242);
  const dk = N.diffFromSkill(100); N.Diff.pace = dk.pace; N.Diff.mist = 0; N.Diff.line = dk.line; N.RaceK.wear = wearK;
  const c = G.cars[1]; for (const o of G.cars) if (o !== c) { o.gone = true; o.place(o.pj.s, 0); }
  c.gone = false; c.capV = 0; c.resetDamage(); AI.make(c, G.rng, 0, false); c.ai.skill = 1; c.ai.aggr = 0.5; c.ai.react = 0; c.ai.lineK = 1; c.ai.lOff = 0; c.fuel = N.FUEL.tank * 0.3;
  c.comp = comp; c.tire = 0; c.tt = N.COMP[comp].topt;
  const s0 = T.wrap(-T.total * 0.35), f = T.frame(s0, {}); c.place(s0, 0); c.dist = s0 - T.total; c.prevS = c.pj.s;
  const v0 = c.P.vMax * 0.6; c.vx = Math.sin(f.th) * v0; c.vz = Math.cos(f.th) * v0;
  const R = G.race; R.state = 'green'; R.t = 999; R.greenTime = G.time - 100; R.rsT = 0; R.flag = 'green';
  const h = 1 / 120, out = []; let tt = 0, last = -1, idx = -1, tmax = 0;
  for (let i = 0; i < 120 * 60 * 30 && out.length < laps; i++) {
    if (i % 4 === 0) AI.control(c, h * 4, G);
    N.stepCar(c, h); c.dist += T.wrapDelta(c.pj.s, c.prevS); c.prevS = c.pj.s; tt += h; tmax = Math.max(tmax, c.tt || 0);
    const k = Math.floor(c.dist / T.total); if (k > idx) { if (idx >= 0) out.push({ t: +(tt - last).toFixed(2), wear: +(c.tire * 100).toFixed(0), tt: Math.round(c.tt || 0) }); idx = k; last = tt; }
  }
  return out;
}
(async () => {
  const br = await L.browser();
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) }, viewport: { width: 640, height: 360 }, timeout: 90000 });
  for (const phys of physL) {
    console.log('== ' + d + ':' + t + ' · physique ' + ['Arcade', 'Simulation', 'Réaliste'][phys] + ' · usure ×' + wearK);
    const res = {};
    for (const comp of [0, 1, 2]) res[comp] = await page.evaluate(stint, [d, t, comp, laps, phys, wearK]);
    for (const comp of [0, 1, 2]) console.log('  ' + ['tendres', 'moyennes', 'dures '][comp] + ' : ' + res[comp].map((x) => x.t).join(' ') + ' · usure fin ' + res[comp].slice(-1)[0].wear + ' % · temp. ' + res[comp].map((x) => x.tt).join('/'));
    const d01 = res[1][0].t - res[0][0].t, d12 = res[2][0].t - res[1][0].t;
    console.log('  1er tour : tendres − moyennes ' + d01.toFixed(2) + ' s (' + (d01 / res[1][0].t * 100).toFixed(2) + ' %) · moyennes − dures ' + (-d12).toFixed(2) + ' s');
  }
  console.log(errs.length ? 'ERR ' + errs.slice(0, 3).join(' / ') : 'aucune erreur');
  await ctx.close(); await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

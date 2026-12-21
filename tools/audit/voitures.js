// Voiture du joueur face aux IA : node tools/audit/voitures.js --pairs=gp:road,stock:inter
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const pairs = arg('pairs', 'gp:road').split(',').map((x) => x.split(':'));
(async () => {
  const br = await L.browser();
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) }, viewport: { width: 640, height: 360 }, timeout: 90000 });
  for (const [d, t] of pairs) {
    const r = await page.evaluate(([d, t]) => {
      const N = window.NASDES, G = N.Game, AI = N.AI; G.raceDiscId = d; G.trackOverride = t; G.startRace(4242);
      const f = (c) => { const p = Object.assign({}, N.carPerf(c)); const a = c.P.aero || 0; return { vMax: +(p.vMax * 3.6).toFixed(0), accel: +p.accel.toFixed(1), brake: +p.brake.toFixed(1), grip: +p.grip.toFixed(1), gripAI: c.ai ? +AI.gripOf(c).toFixed(1) : null, aero: a, mass: c.mass || c.P.mass, eq: N.AIProg ? N.AIProg.equal : null }; };
      const ai = G.cars.filter((c) => c !== G.player && !c.absent).map(f);
      const avg = (k) => +(ai.reduce((s, x) => s + x[k], 0) / ai.length).toFixed(1), mn = (k) => Math.min(...ai.map((x) => x[k])), mx = (k) => Math.max(...ai.map((x) => x[k]));
      return { me: f(G.player), ai: { vMax: [mn('vMax'), avg('vMax'), mx('vMax')], accel: [mn('accel'), avg('accel'), mx('accel')], brake: [mn('brake'), avg('brake'), mx('brake')], grip: [mn('grip'), avg('grip'), mx('grip')] }, equal: typeof AIProg !== 'undefined' ? AIProg.equal : '?' };
    }, [d, t]);
    console.log(d + ':' + t, 'joueur', JSON.stringify(r.me), '\n   IA [min, moy, max]', JSON.stringify(r.ai), '· AIProg.equal', r.equal);
  }
  console.log(errs.length ? 'ERR ' + errs.slice(0, 3).join(' / ') : 'aucune erreur');
  await ctx.close(); await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

// Pénalités données en course : node tools/audit/penal.js --pairs=gp:road,gt:road,stock:inter --sec=240 --seeds=1,2
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const pairs = arg('pairs', 'gp:road').split(',').map((x) => x.split(':')), sec = +arg('sec', 240), seeds = arg('seeds', '1').split(',').map(Number);
(async () => {
  const br = await L.browser();
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { limits: 1 }, meta: { tuto: 1 } }) }, viewport: { width: 480, height: 270 }, timeout: 90000 });
  const tot = {};
  for (const [d, t] of pairs) for (const seed of seeds) {
    const r = await page.evaluate(([d, t, sec, seed]) => {
      const N = window.NASDES, G = N.Game, AI = N.AI; G.raceDiscId = d; G.trackOverride = t; G.noPen = false; G.startRace(seed);
      AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, dd) => AI.control(c, dd, G);
      const pens = [], warn = []; let toasts = [];
      const tst = G.toast; G.toast = function (m) { toasts.push(String(m)); return tst.apply(this, arguments); };
      const dt = 1 / 60; let laps = 0;
      for (let i = 0; i < Math.round(sec / dt); i++) { G.update(dt); if (G.race.state === 'qualy' && G.qresOpen) Qualy.go(G); if (G.race.state === 'finished') break; }
      G.toast = tst;
      const L2 = (G.penLog || []).map((e) => ({ who: e.id === 0 ? 'JOUEUR' : '#' + (G.cars[e.id] || {}).num, why: e.why, s: e.s || 0 }));
      return { laps: G.player.lapNo, pens: L2, toasts: toasts.filter((m) => /énalit|vertissement|imites/i.test(m)).slice(0, 8), warns: G.cars.filter((c) => c.warn).length, lim: G.cars.reduce((s, c) => s + (c.limitsN || 0), 0) };
    }, [d, t, sec, seed]);
    const byWhy = {}; for (const p of r.pens) { byWhy[p.why] = (byWhy[p.why] || 0) + 1; tot[p.why] = (tot[p.why] || 0) + 1; }
    console.log(d + ':' + t, 'graine', seed, '·', r.laps, 'tours ·', r.pens.length, 'pénalités', JSON.stringify(byWhy), '· voitures averties', r.warns);
    for (const m of r.toasts) console.log('     « ' + m + ' »');
  }
  console.log('total', JSON.stringify(tot)); console.log(errs.length ? 'ERR ' + errs.slice(0, 3).join(' / ') : 'aucune erreur');
  await ctx.close(); await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

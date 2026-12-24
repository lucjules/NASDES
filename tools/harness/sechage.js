#!/usr/bin/env node
'use strict';
/* Banc de la piste qui sèche (docs/PISTE.md). Usage : node tools/harness/sechage.js [--out=dossier]
   Une course « Éclaircie » sur un circuit et une sur un ovale, en pilote automatique :
   - le départ est mouillé, puis l'eau baisse peu à peu, jamais d'un bloc, et la trajectoire sèche avant le reste ;
   - à mi-séchage, un slick accroche mieux sur la trajectoire qu'à côté ; un pneu pluie s'use moins dans l'humide ;
   - les adversaires partis en pneus pluie passent tous aux slicks, et pas tous au même moment ;
   - une nouvelle averse remouille la trajectoire ; une piste sèche ne garde aucune trace d'eau ;
   - aucune erreur de page. Sortie 1 si un contrôle échoue. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', ''), fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };

async function run(br, disc, track) {
  const { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&seed=11', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 3, qv: 3 }, meta: { tuto: 1 } }) }, viewport: { width: 1280, height: 720 } });
  await page.evaluate(([d, t]) => { const G = NASDES.Game; G.setMode('quick'); G.profile.opt.weather = 3; Object.assign(Save.quick.last, { field: 20, weather: 3, laps: 3 }); G.trackOverride = t; G.raceDiscId = d; G.startRace(11); }, [disc, track]);
  const name = disc + ' · ' + track, H = [];
  const etat = () => page.evaluate(() => { const G = NASDES.Game, W = Weather; return { wet: W.wet, line: W.lineWet(), rain: W.rain, etat: G.race.state + (G.paused ? ' en pause' : '') + ' t' + Math.round(G.race.t), pluie: G.cars.filter((c) => c.ai && !c.absent && !c.out && c !== G.player && c.comp === 3).length }; });
  let mi = null;
  for (let t = 0; t < 270; t += 10) {
    const r = await L.sim(page, 10, { drawEvery: 0 }); if (r.err) { ok(false, name + ' : ' + r.err); break; }
    const e = await etat(); H.push(e);
    if (!mi && e.rain === 0 && e.line < 0.6 * e.wet) {
      mi = await page.evaluate(() => {          // la même voiture, posée sur la case la plus sèche puis la plus mouillée de la même rangée
        const p = NASDES.Game.player, k = Object.create(p), s = p.pj.s, L = []; for (let x = -Track.HW + 0.5; x < Track.HW - 0.4; x += 0.5) L.push([TrackState.wetAt(s, x), x]); L.sort((a, b) => a[0] - b[0]);
        const g = (lat, comp) => { k.pj = Object.assign({}, p.pj, { lat }); k.comp = comp; k.tt = COMP[comp].topt; return carPerf(k, {}).grip; }, a = L[0][1], b = L[L.length - 1][1];
        return { sec: L[0][0], eau: L[L.length - 1][0], slick: g(a, 1) / g(b, 1), pluie: g(a, 3) / g(b, 3) };
      });
      if (out) { fs.mkdirSync(out, { recursive: true }); await page.evaluate(() => { TrackState.frame(NASDES.Game, 1); }); await L.shot(page, path.join(out, 'sechage-' + disc + '.png')); }
    }
  }
  console.log('      ' + name + ' : ' + H.filter((e, i) => i % 4 === 3).map((e) => e.etat + ' ' + Math.round(e.wet * 100) + '/' + Math.round(e.line * 100) + ' %').join(' · '));
  const i0 = H.findIndex((e) => e.rain === 0), D = H.slice(i0), sec = (k) => { const i = D.findIndex((e) => e[k] < 0.15); return i < 0 ? 999 : i * 10; };
  ok(H[0].wet > 0.5 && i0 > 0, name + ' : départ mouillé (' + Math.round(H[0].wet * 100) + ' %), puis la pluie cesse');
  ok(D.every((e, i) => !i || (D[i - 1].wet - e.wet < 0.12 && D[i - 1].line - e.line < 0.25)), name + ' : l\'eau baisse peu à peu');
  ok(sec('line') >= 30 && sec('line') <= 150 && sec('wet') >= sec('line') + 40, name + ' : trajectoire sèche en ' + sec('line') + ' s, le reste en ' + (sec('wet') > 900 ? 'plus de ' + D.length * 10 : sec('wet')) + ' s');
  ok(mi && mi.eau - mi.sec > 0.15 && mi.slick > 1.04, name + ' : à mi-séchage, le slick accroche ' + (mi ? Math.round((mi.slick - 1) * 100) : '?') + ' % de plus sur la trajectoire');
  const n0 = H[0].pluie, pas = H.map((e, i) => (i ? H[i - 1].pluie - e.pluie : 0)).filter((x) => x > 0).length;
  ok(n0 >= 5 && H[H.length - 1].pluie <= 1 && pas >= 2, name + ' : ' + n0 + ' adversaires en pneus pluie au départ, ' + H[H.length - 1].pluie + ' à la fin, changements étalés sur ' + pas + ' périodes de 10 s');
  const re = await page.evaluate(() => {          // une nouvelle averse, puis une piste rendue sèche
    const W = Weather, G = NASDES.Game; W.wet = 0.5; W.rain = 0; for (let i = 0; i < 60; i++) TrackState.step(G, 1 / 60); const av = W.dry;
    W.rain = 0.8; for (let i = 0; i < 1500; i++) TrackState.step(G, 1 / 60); const ap = W.dry; W.rain = 0; W.wet = 0; TrackState.step(G, 1 / 60); return { ap, av, fin: W.dry, eau: TrackState.wetAt(G.player.pj.s, 0) };
  });
  ok(re.ap < 0.05, name + ' : une averse remouille la trajectoire'); ok(re.fin === 0 && re.eau === 0, name + ' : piste sèche, plus aucune trace d\'eau');
  ok(!errs.length, name + ' : aucune erreur de page' + (errs[0] ? ' : ' + errs[0] : '')); await ctx.close();
}
(async () => {
  const br = await L.browser();
  for (const [d, t] of [['gt', 'vallon'], ['stock', 'inter']]) await run(br, d, t);          // l'une après l'autre : une page qui perd le focus met la course en pause
  await br.close(); L.close(); console.log(fails.length ? 'ÉCHEC (' + fails.length + ')' : 'TOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

#!/usr/bin/env node
'use strict';
/* Banc « même graine = même course » (plan 2027, lot 2) : chaque course est jouée deux fois avec la même graine,
   en pilote automatique et à pas fixe ; on compare l'ordre d'arrivée, les meilleurs tours et la position de chaque voiture
   toutes les 10 s. Usage : node tools/harness/determinism.js [--jobs=stock:short,gt:col] [--laps=2] [--phys=0] [--seed=7] */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const jobs = arg('jobs', 'stock:short,stock:road,truck:dirt,gt:col,gp:riviera,kart:kart2,proto:sarthe,rx:rx2,derby:derbyarena,indy:super').split(',').map((j) => j.split(':'));
const laps = +arg('laps', 2), phys = +arg('phys', 0), seed = +arg('seed', 7), maxSec = +arg('secmax', 600), fresh = arg('fresh', '') === '1', deadline = +arg('deadline', 420) * 1000;          // borne dure : le banc dit pourquoi il s'arrête au lieu d'être tué par le temps limite de tout.js          // --fresh=1 : chaque course dans une page neuve
(async () => {
  const br = await L.browser();
  const opener = () => L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, phys } }) } });
  let { page, errs } = await opener(); const allErr = errs;
  let same = 0, diff = 0; const t0 = Date.now();
  for (const [disc, tid] of jobs) {
    if (Date.now() - t0 > deadline) { console.log('ÉCHEC  délai du banc dépassé (' + Math.round(deadline / 1000) + ' s) avant ' + disc + ' · ' + tid); diff++; break; }
    const runs = [];
    for (let k = 0; k < 2; k++) {
      if (fresh) { await page.context().close(); ({ page, errs } = await opener()); allErr.push(...errs); }
      runs.push(await page.evaluate(([disc, tid, seed, laps, maxSec, phys]) => {
        const G = NASDES.Game, AI = NASDES.AI; G.profile.opt.phys = phys;
        G.raceDiscId = disc; G.trackOverride = tid; G.startRace(seed); G.race.laps = laps;
        AI.make(G.player, G.rng, 0, false); const auto = (c, d) => { if (!c.ai) AI.make(c, G.rng, 0, false); return AI.control(c, d, G); }; G.player.ctrl = auto; G.playerCtrl = auto;          // sortie des stands : le jeu rend la main au joueur (ai = null), on la reprend
        const dt = 1 / 60, trace = []; let i = 0;
        for (; i < maxSec * 60; i++) {
          G.update(dt);
          if (i % 600 === 0) trace.push(G.cars.filter((c) => !c.absent).map((c) => Math.round(c.dist || 0)).join(','));
          if (G.race.state === 'finished' && G.race.endT > 3) break;
        }
        const act = G.cars.filter((c) => !c.absent);
        return { order: G.order ? G.order.map((c) => c.id).join(',') : '', best: act.map((c) => (c.bestLap || 0).toFixed(3)).join(','), outs: act.filter((c) => c.out).length, trace, t: G.race.t.toFixed(2) };
      }, [disc, tid, seed, laps, maxSec, phys]));
    }
    const [a, b] = runs; let firstDiff = -1;
    for (let i = 0; i < Math.max(a.trace.length, b.trace.length); i++) if (a.trace[i] !== b.trace[i]) { firstDiff = i * 10; break; }
    const ok = a.order === b.order && a.best === b.best && firstDiff < 0;
    if (ok) same++; else diff++;
    console.log(disc + ' · ' + tid + ' : ' + (ok ? 'identiques' : 'DIFFÉRENTES' + (firstDiff >= 0 ? ' (dès ' + firstDiff + ' s)' : '') + (a.order !== b.order ? ' · ordre différent' : '') + (a.best !== b.best ? ' · tours différents' : '')) + ' · durée ' + a.t + ' / ' + b.t + ' s');
  }
  console.log('\n' + same + ' identiques, ' + diff + ' différentes' + (allErr.length ? ' · ERREURS ' + allErr[0] : ''));
  await br.close(); L.close();
  process.exit(allErr.length || diff ? 1 : 0);          // des courses différentes = un échec, pas un simple affichage
})().catch((e) => { console.error(e); process.exit(2); });

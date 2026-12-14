'use strict';
/* Sonde de stratégie (refonte R13) : course longue en pilote automatique (option de distance), puis bilan des arrêts, des undercuts
   tentés et couverts, du lever de pied, des erreurs, des pannes sèches et de l'énergie des Formules électriques.
   Usage : [PHYS=0|1|2] node tools/harness/strategie.js [gt:road,gp:riviera,fe:city] [distance=2] [graine=777]
   Sortie : une ligne JSON par course (champs décrits dans docs/refonte/R13/strategie.txt). */
const L = require('./lib.js');
const pairs = (process.argv[2] || 'gt:road,gp:riviera,fe:city').split(',').map((x) => x.split(':'));
const dist = +(process.argv[3] || 2), seed = +(process.argv[4] || 777);
(async () => {
  const br = await L.browser(); const { page, errs } = await L.open(br, 'menu=0&fixedres=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) } });
  for (const [d, t] of pairs) {
    const r = await page.evaluate(([d, t, dist, seed, PH0]) => {
      const N = window.NASDES, G = N.Game, AI = N.AI; N.setPhysMode(PH0); G.profile.opt.phys = PH0; G.profile.opt.laps = dist;
      G.raceDiscId = d; G.trackOverride = t; G.player._autoOn = false; G.startRace(seed);
      AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, dd) => AI.control(c, dd, G);
      const dt = 1 / 60; let i = 0, err = null; const pitLog = [];
      const strat = {}; for (const c of G.cars) if (c.ai && c !== G.player && !c.absent) strat[c.ai.strat] = (strat[c.ai.strat] || 0) + 1;
      const pitted = new Set();
      try {
        for (; i < 60 * 1500 && !(G.race.state === 'finished' || G.race.state === 'done' || (G.player.finished && G.cars.every((c) => c.absent || c.finished || c.out || c.gone))); i++) {
          G.update(dt); if (G.race.state === 'qualy' && G.qresOpen) Qualy.go(G);
          if (i % 30 === 0) for (const c of G.cars) if (c.pit && !pitted.has(c.id + ':' + c.lapNo)) { pitted.add(c.id + ':' + c.lapNo); pitLog.push([c.id, c.lapNo, c.ai ? c.ai.strat : '', G.race.flag]); }
        }
      } catch (e) { err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
      const fe = G.cars.filter((c) => c.energy != null && !c.absent && c !== G.player).map((c) => Math.round(c.energy));
      const fuelOut = G.cars.filter((c) => !c.absent && Phys.fuel && c.fuel <= 0.01).length;
      return { laps: G.race.laps, t: Math.round(i / 60), state: G.race.state, stints: RaceK.stints, pits: G.stats.pits, mist: G.stats.mistakes, mk: G.stats.mk || {}, ai: G.stats.ai || {}, strat, pitLog: pitLog.length, pitY: pitLog.filter((p) => p[3] === 'yellow').length, fe: fe.length ? [Math.min(...fe), Math.max(...fe)] : null, fuelOut, outs: G.cars.filter((c) => c.out && !c.absent).length, err };
    }, [d, t, dist, seed, +(process.env.PHYS || 0)]);
    console.log(d + ':' + t, JSON.stringify(r));
  }
  console.log('erreurs de page', errs.length, errs.slice(0, 2).join(' / '));
  await br.close(); L.close();
})();

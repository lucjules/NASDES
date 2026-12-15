'use strict';
/* Sonde d'énergie de la Formule électrique (refonte R13) : à mi-course, la batterie de toutes les IA est mise en retard sur son plan
   (retard en points de %) ; on mesure le lever de pied, le temps passé sous le plafond de vitesse, la batterie à l'arrivée et les pannes.
   Usage : node tools/harness/energie-fe.js [distance=1] [graine=777] [retard=6] */
const L = require('./lib.js');
const dist = +(process.argv[2] || 1), seed = +(process.argv[3] || 777), def = +(process.argv[4] || 6);
(async () => {
  const br = await L.browser(); const { page, errs } = await L.open(br, 'menu=0&fixedres=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) } });
  const r = await page.evaluate(([dist, seed, def]) => {
    const N = window.NASDES, G = N.Game, AI = N.AI; N.setPhysMode(0); G.profile.opt.phys = 0; G.profile.opt.laps = dist;
    G.raceDiscId = 'fe'; G.trackOverride = 'city'; G.player._autoOn = false; G.startRace(seed);
    AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, dd) => AI.control(c, dd, G);
    const dt = 1 / 60, R = G.race; let i = 0, hit = false, cap = 0, before = null;
    for (; i < 60 * 1500 && !(R.state === 'finished' || R.state === 'done' || (G.player.finished && G.cars.every((c) => c.absent || c.finished || c.out || c.gone))); i++) {
      G.update(dt); if (R.state === 'qualy' && G.qresOpen) Qualy.go(G);
      const ld = G.cars.filter((c) => !c.absent && c.energy != null).sort((a, b) => b.dist - a.dist)[0];
      if (!hit && R.state === 'green' && ld && ld.lapNo > R.laps / 2) {
        hit = true; before = (G.stats.ai || {}).coast || 0;
        for (const c of G.cars) if (!c.absent && c.energy != null && c !== G.player) { const need = 100 * Math.max(0, 1 - c.dist / (R.laps * Track.total)); c.energy = Math.max(0, need - def); }
      }
      if (hit && i % 6 === 0) for (const c of G.cars) if ((c.eCap > 0 || c.capV > 0) && c !== G.player) cap += 0.1;          // R14 : vitesse visée (eCap) ou bridage
    }
    const ai = G.cars.filter((c) => !c.absent && c.energy != null && c !== G.player);
    return { laps: R.laps, t: Math.round(i / 60), state: R.state, coastBefore: before, coast: +(((G.stats.ai || {}).coast || 0) - before).toFixed(1), capVs: +cap.toFixed(1), eMin: Math.round(Math.min(...ai.map((c) => c.energy))), eMax: Math.round(Math.max(...ai.map((c) => c.energy))), empty: ai.filter((c) => c.energy <= 0.5).length, fin: ai.filter((c) => c.finished).length, n: ai.length };
  }, [dist, seed, def]);
  console.log('fe:city distance', dist, 'graine', seed, 'retard', def + ' %', JSON.stringify(r), 'erreurs de page', errs.length);
  await br.close(); L.close();
})();

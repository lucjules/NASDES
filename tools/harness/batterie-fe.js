#!/usr/bin/env node
'use strict';
/* Banc de la batterie de la Formule électrique (refonte R14) : une course entière, en pilote automatique, sur chaque circuit de la
   série et dans chaque mode physique.
   - course (par défaut) : batterie des IA à l'arrivée (plus basse, médiane, plus haute), voitures tombées en panne (batterie à zéro
     avant la ligne : la voiture se traîne), temps passé à
     lever le pied avant les freinages, temps sous le plafond de vitesse. Réussite : aucune panne.
   - --plein : budget divisé par 20, personne n'économise ; on mesure ce qu'une course À FOND consommerait de la vraie batterie
     (1 = toute la batterie). C'est la mesure qui cale FE_FIT (js/15p-cats2.js) ; la cible est FE_NEED du mode.
   Usage : node tools/harness/batterie-fe.js [--tracks=city,roads,rovalin,corniche] [--modes=0,1,2] [--seed=777] [--plein] */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const tracks = arg('tracks', 'city,roads,rovalin,corniche').split(','), modes = arg('modes', '0,1,2').split(',').map(Number), seed = +arg('seed', 777), plein = process.argv.includes('--plein');
const MODE = ['Arcade', 'Simulation', 'Réaliste'];
(async () => {
  const br = await L.browser(); let bad = 0; const rows = [];
  for (const phys of modes) for (const tid of tracks) {
    const { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) } });
    const r = await page.evaluate(([tid, phys, seed, plein]) => {
      const N = window.NASDES, G = N.Game, AI = N.AI; N.setPhysMode(phys); G.profile.opt.phys = phys; G.profile.opt.laps = 1;
      G.raceDiscId = 'fe'; G.trackOverride = tid; G.player._autoOn = false; G.startRace(seed);
      AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, dd) => AI.control(c, dd, G);
      const SC = plein ? 0.05 : 1; for (const c of G.cars) if (c.eRate > 0) c.eRate *= SC;
      const dt = 1 / 60, R = G.race, dead = new Set(); let i = 0, cap = 0;          // dead : batterie à zéro avant l'arrivée (la voiture se traîne)
      for (; i < 60 * 2400 && !(R.state === 'finished' || R.state === 'done' || (G.player.finished && G.cars.every((c) => c.absent || c.finished || c.out || c.gone))); i++) {
        G.update(dt); if (R.state === 'qualy' && G.qresOpen) Qualy.go(G);
        if (i % 6 === 0) for (const c of G.cars) { if ((c.eCap > 0 || c.capV > 0) && c !== G.player) cap += 0.1; if (c.energy != null && c.energy <= 0 && !c.finished && !c.absent && c !== G.player && R.state === 'green') dead.add(c.idx); }
      }
      const ai = G.cars.filter((c) => !c.absent && c.energy != null && c !== G.player), fin = ai.filter((c) => c.finished && c.dist >= R.laps * Track.total - 5);
      const q = (v) => { const s = v.slice().sort((a, b) => a - b); return s.length ? [s[0], s[s.length >> 1], s[s.length - 1]] : [0, 0, 0]; };
      const e = q(fin.map((c) => plein ? (100 - c.energy) / SC / 100 : c.energy));
      return { laps: R.laps, t: Math.round(i / 60), n: fin.length, of: ai.length, min: +e[0].toFixed(plein ? 3 : 1), med: +e[1].toFixed(plein ? 3 : 1), max: +e[2].toFixed(plein ? 3 : 1),
        empty: dead.size, coast: +((G.stats.ai || {}).coast || 0).toFixed(0), capVs: +cap.toFixed(0), need: typeof FE_NEED !== 'undefined' ? FE_NEED[phys] : null };          // avant R14 : pas de cible
    }, [tid, phys, seed, plein]);
    const ok = plein || (r.empty === 0 && !errs.length);
    if (!ok) bad++;
    rows.push(Object.assign({ tid, phys }, r));
    console.log(`${MODE[phys].padEnd(10)} ${tid.padEnd(9)} ${r.laps} tours, ${r.t} s · ` + (plein
      ? `à fond, la course userait ${r.med.toFixed(2)} batterie (de ${r.min.toFixed(2)} à ${r.max.toFixed(2)}, ${r.n} voitures) · cible ${r.need}`
      : `batterie à l'arrivée ${r.min} / ${r.med} / ${r.max} % (plus basse / médiane / plus haute, ${r.n} IA) · pannes ${r.empty} · lever de pied ${r.coast} s · sous plafond ${r.capVs} s`)
      + (errs.length ? ' · ERREURS ' + errs.slice(0, 2).join(' | ') : '') + (ok ? '' : ' → ÉCHEC'));
    await ctx.close();
  }
  console.log('\n' + (plein ? 'mesure à fond terminée' : bad ? bad + ' course(s) avec des pannes ou des erreurs' : 'AUCUNE PANNE') + ' sur ' + rows.length + ' courses');
  await br.close(); L.close(); process.exit(bad ? 1 : 0);
})();

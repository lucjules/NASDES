#!/usr/bin/env node
'use strict';
/* Banc de mémoire (refonte R15) : une course longue jouée en pilote automatique, sans affichage (une image dessinée toutes les
   2 s de course), à pas fixe. Toutes les `--every` minutes de course : ramasse-miettes forcé (protocole DevTools), puis relevé du
   tas JavaScript, du tampon du replay (octets, minutes gardées), des temps forts, des journaux de la course et des objets WebGL
   (géométries, textures). La mémoire est « bornée » quand le tas ne grandit plus après la première demi-heure : on compare le
   dernier relevé à celui de 30 min (seuil --seuil Mo).
   Usage : node tools/harness/memoire.js [--disc=proto] [--track=sarthe] [--min=60] [--every=10] [--seuil=3] [--level=3] */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const disc = arg('disc', 'proto'), track = arg('track', 'sarthe'), MIN = +arg('min', 60), EVERY = +arg('every', 10), SEUIL = +arg('seuil', 3), LV = +arg('level', 3);
(async () => {
  const br = await L.browser();
  const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: LV, qv: 3, laps: 7 }, meta: { tuto: 1 } }) };
  const { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&seed=5', { storage, viewport: { width: 640, height: 360 } });
  const cdp = await ctx.newCDPSession(page);
  await page.evaluate(([d, t, min]) => {
    const G = window.NASDES.Game; G.raceDiscId = d; G.trackOverride = t; G.startRace(5);
    G.race.laps = Math.max(G.race.laps, Math.ceil(min * 60 / Math.max(20, lapRef(Track.def, G.curDisc) * 0.9)) + 5);          // assez de tours pour durer `min` minutes
  }, [disc, track, MIN]);
  const rows = [];
  const probe = async (m) => {
    await cdp.send('HeapProfiler.collectGarbage');
    const h = await cdp.send('Runtime.getHeapUsage');
    const s = await page.evaluate(() => {
      const G = window.NASDES.Game, R = G.renderer, rp = typeof Replay !== 'undefined' && Replay.mem ? Replay.mem() : null;
      return { t: +(G.race.t / 60).toFixed(1), state: G.race.state, lap: G.player.lapNo, replay: rp, moments: typeof Moments !== 'undefined' ? (typeof Moments.count === 'function' ? Moments.count() : Moments.count) : null,
        pen: (G.penLog || []).length, geo: R.info.memory.geometries, tex: R.info.memory.textures, prog: (R.info.programs || []).length };
    });
    const row = Object.assign({ min: m, heapMo: +(h.usedSize / 1048576).toFixed(1) }, s); rows.push(row);
    console.log(`${String(m).padStart(3)} min · tas ${row.heapMo} Mo · replay ${s.replay ? (s.replay.bytes / 1048576).toFixed(1) + ' Mo, ' + s.replay.minutes.toFixed(1) + ' min gardées' : '—'} · temps forts ${s.moments} · pénalités ${s.pen} · géométries ${s.geo} · textures ${s.tex} · programmes ${s.prog} · course ${s.state}, ${s.t} min, tour ${s.lap}`);
  };
  await L.sim(page, 5, { drawEvery: 30 }); await probe(0);
  for (let m = EVERY; m <= MIN; m += EVERY) {
    for (let k = 0; k < EVERY; k++) { const r = await L.sim(page, 60, { drawEvery: 120 }); if (r.err) { console.log('ERREUR', r.err); break; } }
    await probe(m);
  }
  const ref = rows.find((r) => r.min >= 30) || rows[1], last = rows[rows.length - 1], grow = last.heapMo - ref.heapMo;
  const rp = last.replay, rpOk = !rp || rp.bytes <= rp.cap;
  const ok = grow <= SEUIL && rpOk && !errs.length;
  console.log(`\ncroissance du tas de ${ref.min} à ${last.min} min : ${grow.toFixed(1)} Mo (seuil ${SEUIL} Mo) · replay ${rp ? (rp.bytes / 1048576).toFixed(1) + ' Mo pour un plafond de ' + (rp.cap / 1048576).toFixed(1) + ' Mo' : '—'}${errs.length ? ' · erreurs : ' + errs.slice(0, 2).join(' | ') : ''}`);
  console.log(ok ? 'MÉMOIRE BORNÉE' : 'ÉCHEC');
  await br.close(); L.close(); process.exit(ok ? 0 : 1);
})();

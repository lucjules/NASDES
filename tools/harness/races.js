#!/usr/bin/env node
'use strict';
/* Banc de courses : pour chaque discipline et chacun de ses circuits, une course complète en pilote automatique
   (simulation à pas fixe, sans attendre l'affichage). Compte les erreurs, les arrivées, les abandons et les temps au tour.
   Usage : node tools/harness/races.js [--out=races.json] [--max=40] [--laps=3] [--seeds=1] [--disc=stock,kart] [--tracks=gare,cendre] [--phys=0] [--part=1/4]
   Sert de banc de non-régression (« 201 courses » des audits : --seeds=… pour monter en nombre). */
const L = require('./lib.js'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', ''), max = +arg('max', 40), laps = +arg('laps', 3), seeds = +arg('seeds', 1), only = arg('disc', ''), tracks = arg('tracks', ''), phys = +arg('phys', 0), maxSec = +arg('secmax', 900);
const [PI, PN] = arg('part', '1/1').split('/').map(Number);          // --part=2/4 : le deuxième quart des --max premières courses (plusieurs machines ou plusieurs processus)
(async () => {
  const br = await L.browser(), storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, phys } }) };
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage });
  const jobs = await page.evaluate(([only, tracks]) => { const out = []; for (const d of NASDES.DISCIPLINES) { if (only && !only.split(',').includes(d.id)) continue; for (const t of d.tracks) if (NASDES.TRACKS[t] && (!tracks || tracks.split(',').includes(t))) out.push([d.id, t]); } return out; }, [only, tracks]);
  const ver = arg('ver', ''), une = process.argv.includes('--une'), vus = new Set();          // --ver=inv, mir, court, long_inv… : cette version de chaque circuit (05se-versions.js) ; --une : une seule discipline par circuit
  for (let i = 0; i < jobs.length; i++) { const t = jobs[i][1]; if (une && vus.has(t)) { jobs.splice(i--, 1); continue; } vus.add(t); if (ver) jobs[i][1] = t + '_' + ver; }
  if (ver) { const ok = new Set(await page.evaluate((L) => L.filter((t) => NASDES.TRACKS[t]), jobs.map((q) => q[1]))); for (let i = jobs.length; i--;) if (!ok.has(jobs[i][1])) jobs.splice(i, 1); }          // un tracé que le circuit n'a pas
  const res = []; let n = 0;
  outer: for (let s = 1; s <= seeds; s++) for (const [disc, tid] of jobs) {
    if (n++ >= max) break outer;
    if ((n - 1) % PN !== PI - 1) continue;
    const e0 = errs.length;
    const r = await page.evaluate(([disc, tid, seed, laps, maxSec, phys]) => {
      const G = NASDES.Game, AI = NASDES.AI; let err = null; G.profile.opt.phys = phys;          // course rapide : le mode de conduite est celui de la course rapide
      try {
        G.raceDiscId = disc; G.trackOverride = tid; G.player._autoOn = false; G.startRace(seed); G.race.laps = laps;
        G.player._autoOn = true; AI.make(G.player, G.rng, 0, false); const auto = (c, d) => { if (!c.ai) AI.make(c, G.rng, 0, false); return AI.control(c, d, G); }; G.player.ctrl = auto; G.playerCtrl = auto;          // sortie des stands : le jeu rend la main au joueur (ai = null), on la reprend
        const dt = 1 / 60; let i = 0;
        for (; i < maxSec * 60; i++) { G.update(dt); if (G.player.finished || G.player.out || (G.race.state === 'finished' && G.race.endT > 3)) break; if (i % 600 === 0) G.render(); }
        const p = G.player, act = G.cars.filter((c) => !c.absent), fin = act.filter((c) => c.finished);
        return { disc, tid, seed, phys: NASDES.Phys.mode, t: +G.race.t.toFixed(1), state: G.race.state, finished: !!p.finished, pos: p.finishPos || p.rank, best: +((p.bestLap || 0).toFixed(2)), cars: act.length, fin: fin.length, outs: act.filter((c) => c.out).length, caut: G.stats.cautions, err };
      } catch (e) { return { disc, tid, seed, err: String(e && e.stack || e).split('\n').slice(0, 4).join(' | ') }; }
    }, [disc, tid, s, laps, maxSec, phys]);
    r.pageErrs = errs.slice(e0);
    res.push(r);
    console.log([r.disc, r.tid, 's' + r.seed, r.finished ? 'fini P' + r.pos : 'NON FINI (' + r.state + ')', 'meilleur ' + r.best, 'abandons ' + r.outs, r.err || '', r.pageErrs.length ? 'ERR ' + r.pageErrs[0] : ''].join(' · '));
  }
  const bad = res.filter((r) => r.err || r.pageErrs.length), unfinished = res.filter((r) => !r.finished && !r.err);
  console.log('\n' + res.length + ' courses · erreurs : ' + bad.length + ' · non finies : ' + unfinished.length);
  if (out) fs.writeFileSync(out, JSON.stringify(res, null, 1));
  await br.close(); L.close();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

#!/usr/bin/env node
'use strict';
/* Banc de réalité (plan 2027, lot 2) : pour chaque discipline et chaque mode de conduite, mesure la vraie voiture du joueur
   en course (carPerf du jeu, piste sèche, pneus à température, sans vent ni aspiration) et compare à la fiche REAL (05m-reel.js).
   Mesures : vitesse de pointe, temps de 0 à v, distance d'arrêt depuis v, adhérence latérale (sans dévers), masse, taille.
   Usage : node tools/harness/real-bench.js [--modes=0,1,2] [--disc=stock,kart] [--tol=5] [--out=real.json] [--md=real.md] */
const L = require('./lib.js'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const modes = arg('modes', '0,1,2').split(',').map(Number), only = arg('disc', ''), out = arg('out', ''), md = arg('md', '');
const TOL = +arg('tol', 5);          // refonte R14 : écart toléré 5 % (avant : 10 %) ; seul le mode Réaliste est tenu aux fiches, Arcade et Simulation sont des réglages de jeu
(async () => {
  const br = await L.browser();
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3 } }) } });
  const rows = await page.evaluate(([modes, only]) => {
    const N = window.NASDES, G = N.Game, res = [];
    for (const d of N.DISCIPLINES) {
      if (only && !only.split(',').includes(d.id)) continue;
      const R = REAL[d.id]; if (!R) { res.push({ disc: d.id, missing: true }); continue; }
      const tid = d.tracks.find((t) => TRACKS[t] && (R.surf === 'dirt' ? TRACKS[t].surface === 'dirt' : (TRACKS[t].surface || 'asphalt') === 'asphalt')) || d.tracks[0];
      for (const m of modes) {
        G.profile.opt.phys = m; G.raceDiscId = d.id; G.trackOverride = tid; G.startRace(1);
        const W = N.Weather; W.wet = 0; W.rain = 0; W.windX = W.windZ = W.windSpd = 0;
        const mes = (p) => {
          p.tt = N.COMP[p.comp | 0].topt; p.tire = 0; p.draft = 0; p.boostT = 0; const bank = p.pj.bank; p.pj.bank = 0;
          const pf = (v) => { p.vf = v; return N.carPerf(p, {}); };
          const vMax = pf(0).vMax, v1 = R.acc[0] / 3.6, vb = R.brk[0] / 3.6, vg = Math.min(100, R.brk[0]) / 3.6;
          let v = 0, t = 0; const h = 0.004; while (v < v1 && t < 60) { const q = pf(v); v += q.accel * (1 - Math.pow(Math.min(v / q.vMax, 1.3), CFG.phys.accelExp)) * h; t += h; }
          let x = 0; v = vb; while (v > 0.05) { v -= pf(v).brake * h; x += v * h; }
          const g = pf(vg).grip / 9.81; p.pj.bank = bank; p.vf = 0;
          return { v: vMax * 3.6, acc: t, brk: x, g, m: p.mass, L: p.hl * 2, l: p.hw * 2 };
        };
        const me = mes(G.player), ai = G.cars.find((c) => c !== G.player && !c.absent && c.ai);
        const aiM = ai ? mes(ai) : null;
        res.push({ disc: d.id, name: d.name, track: tid, mode: m, real: !!N.Phys.real, R: { v: R.v, acc: R.acc, brk: R.brk, g: R.g, m: R.m, L: R.L, l: R.l, ref: R.ref }, me, ai: aiM && { v: aiM.v, g: aiM.g, m: aiM.m } });
      }
    }
    return res;
  }, [modes, only]);
  const pct = (a, b) => (b ? (a / b - 1) * 100 : 0), f = (x, n) => (x == null || !isFinite(x) ? '—' : x.toFixed(n));
  const MODE = ['Arcade', 'Simulation', 'Réaliste'];
  let worst = {}, lines = [];
  lines.push('| Discipline | Mode | Pointe (km/h) | 0-v (s) | Arrêt (m) | Latéral (g) | Masse (kg) | Long. × larg. (m) | Pire écart |');
  lines.push('|---|---|---|---|---|---|---|---|---|');
  for (const r of rows) {
    if (r.missing) { lines.push('| ' + r.disc + ' | — | fiche manquante |||||||'); continue; }
    const e = { v: pct(r.me.v, r.R.v), acc: pct(r.me.acc, r.R.acc[1]), brk: pct(r.me.brk, r.R.brk[1]), g: pct(r.me.g, r.R.g), m: pct(r.me.m, r.R.m) };
    const w = Object.entries(e).reduce((a, b) => (Math.abs(b[1]) > Math.abs(a[1]) ? b : a));
    worst[r.mode] = worst[r.mode] || []; worst[r.mode].push({ disc: r.disc, k: w[0], e: w[1], dims: [pct(r.me.L, r.R.L), pct(r.me.l, r.R.l)] });
    const c = (a, b, n, k) => f(a, n) + ' / ' + f(b, n) + ' (' + (e[k] >= 0 ? '+' : '') + e[k].toFixed(0) + ' %)';
    lines.push('| ' + r.disc + ' | ' + MODE[r.mode] + ' | ' + c(r.me.v, r.R.v, 0, 'v') + ' | ' + c(r.me.acc, r.R.acc[1], 1, 'acc') + ' (0-' + r.R.acc[0] + ') | ' + c(r.me.brk, r.R.brk[1], 0, 'brk') + ' (' + r.R.brk[0] + '-0) | ' + c(r.me.g, r.R.g, 2, 'g') + ' | ' + c(r.me.m, r.R.m, 0, 'm') + ' | ' + f(r.me.L, 2) + ' × ' + f(r.me.l, 2) + ' / ' + r.R.L + ' × ' + r.R.l + ' | ' + w[0] + ' ' + w[1].toFixed(0) + ' % |');
  }
  console.log(lines.join('\n'));
  for (const m in worst) { const bad = worst[m].filter((x) => Math.abs(x.e) > TOL); console.log('\n' + MODE[m] + ' : ' + bad.length + ' discipline(s) avec un écart > ' + TOL + ' %' + (bad.length ? ' : ' + bad.map((x) => x.disc + ' (' + x.k + ' ' + x.e.toFixed(0) + ' %)').join(', ') : '')); }
  const dimsBad = (worst[modes[0]] || []).filter((x) => Math.abs(x.dims[0]) > TOL || Math.abs(x.dims[1]) > TOL);
  console.log('Dimensions hors ±' + TOL + ' % : ' + (dimsBad.length ? dimsBad.map((x) => x.disc + ' (L ' + x.dims[0].toFixed(0) + ' %, l ' + x.dims[1].toFixed(0) + ' %)').join(', ') : 'aucune'));
  if (errs.length) console.log('ERREURS', errs);
  if (out) fs.writeFileSync(out, JSON.stringify(rows, null, 1));
  if (md) fs.writeFileSync(md, lines.join('\n') + '\n');
  await br.close(); L.close();
  process.exit(errs.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

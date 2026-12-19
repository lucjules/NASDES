// Audit 8, lot A2 · concepts de voiture par écurie (js/13j-concepts.js), mesurés sur le tour optimal (Line.lapTime) de chaque circuit.
//   node tools/audit/concepts.js                 contrôle : équilibre de chaque concept, écart par circuit, le plus rapide change-t-il ?
//   node tools/audit/concepts.js --calib         réglage : effet d'un cran par axe et par catégorie ; écrit la table CONCEPT_KD à recopier
//   --discs=gp,gt,kart   (toutes les catégories à concept par défaut)
// Critères de réception (contrôle) : moyenne de chaque concept sur les circuits de sa catégorie à ±0,25 % de la voiture standard
// (+0,25 cran sur chaque axe) ;
// sur un circuit, 0,35 % au moins entre le meilleur et le moins bon concept (en médiane) ; au moins 3 concepts différents en tête
// (2 pour une catégorie de moins de 8 circuits, souvent tous du même genre).
const L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const calib = process.argv.includes('--calib'), drive = arg('drive', '');
//   --drive=gp:cypres,gp:dunes   en plus : une IA de niveau 100, seule en piste, fait un tour avec chaque voiture (standard puis les 7 concepts) :
//                                temps et vitesse de pointe, comparés à la prévision du tour optimal (l'IA doit tirer parti de sa voiture) :
//                                ordre réel et prévu corrélés à 0,6 au moins (sur un circuit neutre, tout à ±0,3 %), jamais hors des limites
function solo([d, t, ci]) {
  const N = window.NASDES, G = N.Game, AI = N.AI, T = N.Track; N.Save.quick.last.same = 1;
  G.raceDiscId = d; G.trackOverride = t; G.player._autoOn = false; G.startRace(4242); N.Save.quick.last.same = 0;
  const dk = N.diffFromSkill(100); N.Diff.pace = dk.pace; N.Diff.mist = 0; if ('line' in dk) N.Diff.line = dk.line;
  const c = G.cars[1]; for (const o of G.cars) if (o !== c) { o.gone = true; o.place(o.pj.s, 0); }
  c.gone = false; c.capV = 0; c.resetDamage(); AI.make(c, G.rng, 0, false); c.ai.skill = 1; c.ai.aggr = 0.5; c.ai.react = 0; c.ai.trait = null; c.fuel = N.FUEL.tank * 0.5; c.ai.lineK = 1;
  const P0 = Object.assign({}, c.P); Concept.apply(c, ci, d);
  const p = N.carPerf(c), a = c.P.aero || 0, pred = Line.lapTime({ vMax: p.vMax, accel: p.accel, brake: p.brake, grip: p.grip / (a ? aeroF(a, c.vf) : 1), aero: a }, 'line', 1);
  const s0 = T.wrap(-T.total * 0.35), f = T.frame(s0, {}); c.place(s0, 0); c.dist = s0 - T.total; c.prevS = c.pj.s;
  const v0 = c.P.vMax * 0.6; c.vx = Math.sin(f.th) * v0; c.vz = Math.cos(f.th) * v0;
  const R = G.race; R.state = 'green'; R.t = 999; R.greenTime = G.time - 100; R.rsT = 0; R.flag = 'green';
  const h = 1 / 120; let tt = 0, t0 = -1, t1 = -1, vm = 0, off = 0;
  for (let i = 0; i < 120 * 400 && c.dist < 2 * T.total; i++) {
    if (i % 4 === 0) AI.control(c, h * 4, G);
    N.stepCar(c, h); c.dist += T.wrapDelta(c.pj.s, c.prevS); c.prevS = c.pj.s; tt += h;
    if (t0 < 0 && c.dist >= 0) t0 = tt; if (t1 < 0 && c.dist >= T.total) t1 = tt;
    if (c.dist >= T.total && c.dist < 2 * T.total) { vm = Math.max(vm, Math.hypot(c.vx, c.vz)); if (Math.abs(c.pj.lat) > T.HW + 1.1) off += h; }
  }
  c.P = P0; return { lap: t1 - t0, pred, vmax: vm * 3.6, off };
}
(async () => {
  const br = await L.browser();
  const store = { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) };
  const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: store, viewport: { width: 640, height: 360 }, timeout: 90000 });
  const discs = drive && !arg('discs', '') ? [] : arg('discs', '') ? arg('discs', '').split(',') : await page.evaluate(() => window.NASDES.DISCIPLINES.map((d) => d.id).filter((d) => Concept.on(d)));
  const KD = {}; let bad = 0; const CONCEPT_NAMES = await page.evaluate(() => CONCEPTS.map((c) => c.name));
  const run = (d, calib, kd) => page.evaluate(([d, calib, kd]) => {
      if (kd) CONCEPT_KD[d] = kd;
      const N = window.NASDES, G = N.Game, D = N.DISCIPLINES.find((x) => x.id === d), out = [];
      const save = CONCEPT_KD[d]; if (calib) delete CONCEPT_KD[d];
      N.Save.quick.last.same = 1;          // voitures standard : le concept est posé ici, à la main
      for (const t of D.tracks) {
        G.raceDiscId = d; G.trackOverride = t; G.startRace(4242);
        const c = G.cars.find((x) => x !== G.player && !x.absent); if (!c || !Line.ready) continue;
        const P0 = Object.assign({}, c.P), lt = (fn) => { c.P = Object.assign({}, P0); fn(c.P); const p = N.carPerf(c), a = c.P.aero || 0; const t0 = Line.lapTime({ vMax: p.vMax, accel: p.accel, brake: p.brake, grip: p.grip / (a ? aeroF(a, c.vf) : 1), aero: a }, 'line', 1); c.P = Object.assign({}, P0); return t0; };
        const t0 = lt(() => {}), row = { t, t0 };
        if (calib) for (const k of ['v', 'hs', 'ls', 'tr']) row[k] = (lt((P) => Concept.applySteps(P, { v: 0, hs: 0, ls: 0, tr: 0, [k]: 1 }, d)) - lt((P) => Concept.applySteps(P, { v: 0, hs: 0, ls: 0, tr: 0, [k]: -1 }, d))) / 2 / t0 * 100;          // pente moyenne entre −1 et +1 cran
        else { const ts = lt((P) => Concept.applySteps(P, Concept.stdSteps(d), d)); row.t0 = ts; row.c = CONCEPTS.map((_, ci) => (lt((P) => Concept.applySteps(P, Concept.steps(ci), d)) / ts - 1) * 100); }          // comparé à la voiture standard
        out.push(row);
      }
      if (calib && save) CONCEPT_KD[d] = save;
      N.Save.quick.last.same = 0;
      return out;
    }, [d, calib, kd]);
  const meanOf = (r) => Array.from({ length: r[0].c.length }, (_, ci) => r.reduce((s, x) => s + x.c[ci], 0) / r.length);
  for (const d of discs) {
    const r = await run(d, calib, null);
    if (!r.length) { console.log('==', d, ': aucun circuit'); continue; }
    if (calib) {
      const avg = (k) => r.reduce((s, x) => s + x[k], 0) / r.length;
      const o = {}; for (const k of ['v', 'hs', 'ls', 'tr']) { const e = -avg(k); o[k] = +Math.min(2.5, Math.max(0.4, 0.5 / Math.max(0.01, e))).toFixed(2); }
      /* 2e passe : la voiture standard (+0,25 cran partout) contre la moyenne des concepts ; 4 axes × 0,25 cran × 0,5 % = 0,5 % par
         unité de std : on la ralentit (ou l'accélère) d'autant */
      o.std = 0.25; const r2 = await run(d, false, o), m2 = meanOf(r2), off = m2.reduce((a, b) => a + b, 0) / m2.length;
      o.std = +Math.min(0.45, Math.max(0.05, 0.25 - off / 2)).toFixed(3);
      KD[d] = o;
      console.log('==', d.padEnd(7), r.length, 'circuits · effet d\'un cran (%) : v', avg('v').toFixed(2), '· hs', avg('hs').toFixed(2), '· ls', avg('ls').toFixed(2), '· tr', avg('tr').toFixed(2), '→', JSON.stringify(o));
    } else {
      const mean = meanOf(r);
      const spreads = r.map((x) => Math.max(...x.c) - Math.min(...x.c)).sort((a, b) => a - b), med = spreads[Math.floor(spreads.length / 2)];
      const tops = new Set(r.map((x) => x.c.indexOf(Math.min(...x.c))));
      const worst = Math.max(...mean.map(Math.abs)), ok = worst <= 0.25 && med >= 0.35 && tops.size >= (r.length >= 8 ? 3 : 2);
      if (!ok) bad++;
      console.log('==', d.padEnd(7), r.length, 'circuits · moyenne par concept (%)', mean.map((x) => (x >= 0 ? '+' : '') + x.toFixed(2)).join(' '), '· écart médian par circuit', med.toFixed(2), '% · en tête :', tops.size, 'concepts', ok ? 'OK' : '<- À REVOIR');
      const show = r.slice().sort((a, b) => Math.min(...a.c) - Math.min(...b.c)).filter((_, i, A) => i === 0 || i === A.length - 1);
      for (const x of show) { const b = x.c.indexOf(Math.min(...x.c)), w = x.c.indexOf(Math.max(...x.c)); console.log('     ', x.t.padEnd(12), x.t0.toFixed(2), 's · le plus rapide', b, (x.c[b]).toFixed(2), '% · le plus lent', w, '+' + x.c[w].toFixed(2), '%'); }
    }
  }
  for (const pr of drive ? drive.split(',') : []) {
    const [d, t] = pr.split(':'), rows = [];
    for (const ci of [-2, 0, 1, 2, 3, 4, 5, 6]) rows.push([ci, await page.evaluate(solo, [d, t, ci])]);
    const st = rows[0][1]; console.log('== tour de l\'IA (niveau 100, seule) ·', pr, '· voiture standard', st.lap.toFixed(2), 's,', st.vmax.toFixed(0), 'km/h');
    const real = rows.slice(1).map(([, r]) => r.lap / st.lap - 1), pred = rows.slice(1).map(([, r]) => r.pred / st.pred - 1);
    for (const [ci, r] of rows.slice(1)) console.log('    ', String(ci).padStart(2), (CONCEPT_NAMES[ci] || '').padEnd(15), r.lap.toFixed(2), 's (' + ((r.lap / st.lap - 1) * 100 >= 0 ? '+' : '') + ((r.lap / st.lap - 1) * 100).toFixed(2) + ' %, prévu ' + ((r.pred / st.pred - 1) * 100 >= 0 ? '+' : '') + ((r.pred / st.pred - 1) * 100).toFixed(2) + ' %) · pointe', r.vmax.toFixed(0), 'km/h' + (r.off > 0 ? ' · hors limites ' + r.off.toFixed(1) + ' s' : ''));
    const rk = (x) => x.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), ra = rk(real), rp = rk(pred);
    let dd = 0; for (let i = 0; i < ra.length; i++) dd += (ra.indexOf(i) - rp.indexOf(i)) ** 2;
    const rho = 1 - 6 * dd / (ra.length * (ra.length * ra.length - 1)), spr = (Math.max(...pred) - Math.min(...pred)) * 100;
    /* circuit neutre (moins de 0,5 % d'écart prévu) : l'ordre y est du bruit, on vérifie seulement que tout reste à ±0,3 % */
    const okD = spr >= 0.5 ? rho >= 0.6 : real.every((x) => Math.abs(x) <= 0.003);
    console.log('     écart prévu', spr.toFixed(2), '% · ordre réel / prévu : ρ =', rho.toFixed(2), okD ? 'OK' : '<- À REVOIR');
    if (rows.some(([, r]) => r.off > 0.3) || !okD) bad++;
  }
  if (calib) console.log('\nconst CONCEPT_KD = ' + JSON.stringify(KD).replace(/"([a-z]+)":/g, '$1: ').replace(/,(?=[a-z])/g, ', ').replace(/},/g, '},\n  ') + ';');
  else console.log(bad ? bad + ' catégorie(s) à revoir' : 'concepts : OK');
  console.log(errs.length ? 'ERR ' + errs.slice(0, 3).join(' / ') : 'aucune erreur');
  await ctx.close(); await br.close(); L.close();
  if (errs.length || bad) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });

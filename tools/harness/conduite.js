#!/usr/bin/env node
'use strict';
/* Conduite (grande refonte 1.1, docs/CONDUITE.md), pour les 25 catégories, en Facile et en Réaliste :
   A. chaque catégorie a sa fiche, et deux fiches ne se ressemblent pas ;
   B. au volant, comme au clavier (volant à fond, puis lâché) : avec les aides la voiture glisse un peu mais ne part jamais, et se remet droite ;
      sans les aides, en Réaliste, trop de gaz en sortie de virage lent la met en travers ;
   C. une course entière se finit, sans voiture détruite par la conduite.
   D. anciennes sauvegardes : Simulation et Réaliste donnent Réaliste, les vieux records sont gardés à part.
   Usage : node tools/harness/conduite.js [--only=A,B,C,D] [--disc=gp,gt] [--part=1/4] (C : un quart des catégories) */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const ONLY = arg('only', 'A,B,C,D').split(','), DISC = arg('disc', ''), [PI, PN] = arg('part', '1/1').split('/').map(Number), M = ['Facile', 'Réaliste'];
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'OK     ' : 'ÉCHEC  ') + t); };
/* la voiture du joueur sur un grand terrain plat : seule la conduite est jugée */
const volant = ([d, m, aide]) => {
  const G = NASDES.Game; G.profile.opt.phys = m; G.raceDiscId = d; G.trackOverride = null; G.startRace(3);
  const c = G.player, proj = Track.project, surf = Track.surfaceAt, P0 = Object.assign({}, c.pj), H = 1 / 120; c.ai = null; c.esp = aide; c.absOff = false; c.tcOff = aide ? 0 : 2; c.capFree = true;
  Track.project = (x, z, o) => Object.assign(o, P0, { lat: 0, bank: 0 }); Track.surfaceAt = () => 0;
  const go = (k, sec, cmd) => {
    c.resetDamage(); c.place(20, 0); c.sd = c.sb = c.lt = c.w = c.vl = c.gd = c.sf = c.steer = 0; c.tire = 0; c.comp = 1; c.tt = COMP[1].topt; c.hold = false; c.pit = null; const v = c.P.vMax * k; c.vx = Math.sin(c.th) * v; c.vz = Math.cos(c.th) * v; c.vf = v; const out = [];
    for (let t = 0; t < sec; t += H) { const [s, g, b] = cmd(t); c.steer += clamp(s - c.steer, -H / 0.16, H / 0.16); c.thr = g; c.brk = b; stepCar(c, H); out.push([t, Math.abs(Math.atan2(c.vl, Math.max(0.5, Math.abs(c.vf)))) * 57.3, c.w]); }
    return out;
  };
  const top = (A) => Math.max(...A.map((x) => x[1]));
  try {
    const A = go(0.6, 3.4, (t) => [t < 1.6 ? 1 : 0, 0.6, 0]), B = go(0.6, 4, (t) => [t < 2.4 ? 1 : 0, t < 0.9 ? 0.8 : 0, t > 1.2 && t < 2 ? 0.5 : 0]), C = go(0.25, 3.4, (t) => [t < 2 ? 1 : 0, 1, 0]);
    const w = Math.max(...A.map((x) => x[2])), r = A.filter((x) => x[0] > 1.6 && x[1] > 1.5).pop();
    return { tau: (A.find((x) => x[2] > 0.63 * w) || [9])[0], a: top(A), b: top(B), c: top(C), r: r ? r[0] - 1.6 : 0 };
  } finally { Track.project = proj; Track.surfaceAt = surf; }
};
const course = ([d, m]) => {
  const G = NASDES.Game, AI = NASDES.AI, TL = NASDES.DISC[d].tracks.filter((t) => TRACKS[t]); G.profile.opt.phys = m; G.raceDiscId = d; G.trackOverride = TL[0]; G.player._autoOn = false; G.startRace(3); G.race.laps = Math.min(3, Math.max(2, Math.ceil(100 / lapReal(TL[0], d, m))));
  G.player._autoOn = true; AI.make(G.player, G.rng, 0, false); const au = (c, x) => { if (!c.ai) AI.make(c, G.rng, 0, false); return AI.control(c, x, G); }; G.player.ctrl = au; G.playerCtrl = au;
  let i = 0; for (; i < 60 * 600; i++) { G.update(1 / 60); if (G.player.finished || G.player.out || (G.race.state === 'finished' && G.race.endT > 3)) break; }
  const a = G.cars.filter((c) => !c.absent); return { t: TL[0], s: Math.round(i / 60), fin: !!G.player.finished || G.race.state === 'finished', n: a.length, out: a.filter((c) => c.out).length, dmg: a.reduce((x, c) => x + c.dmg, 0) / a.length, derby: !!G.derby };
};
(async () => {
  const br = await L.browser(), open = (v) => L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { 'ovalia.save.v3': JSON.stringify(v || { v: 3, opt: { quality: 1, qv: 3 }, meta: { tuto: 1 } }) } });
  const { page, errs } = await open(), ids = (await page.evaluate(() => NASDES.DISCIPLINES.map((d) => d.id))).filter((d) => !DISC || DISC.split(',').includes(d));
  if (ONLY.includes('A')) {
    const r = await page.evaluate(() => { const F = NASDES.DISCIPLINES.map((d) => [d.id, Conduite.fiche(d.id), CONDUITE[d.id]]), o = { n: F.length, trou: [], en: [], jumeaux: [] };
      for (const [id, f] of F) { if (!f || f.mots.length !== 3 || f.phrase.length < 30 || Object.values(f.notes).some((x) => !(x >= 1 && x <= 5))) { o.trou.push(id); continue; } for (const t of [...f.mots, f.phrase]) if (!I18N.en[t]) o.en.push(id + ' : ' + t); }
      for (let i = 0; i < F.length; i++) for (let j = 0; j < i; j++) { const a = F[i][2], b = F[j][2], R1 = REAL[F[i][0]], R2 = REAL[F[j][0]]; if (a && b && ['ap', 'tau', 'lt'].every((k) => Math.abs(a[k] / b[k] - 1) < 0.06) && Math.abs(R1.g / R2.g - 1) < 0.06 && Math.abs(R1.v / R2.v - 1) < 0.06) o.jumeaux.push(F[i][0] + '/' + F[j][0]); } return o; });
    ok(r.n === 25 && !r.trou.length, 'A. ' + r.n + ' catégories ont leur fiche ' + r.trou.join(', ')); ok(!r.en.length, 'A. les fiches sont traduites ' + r.en.slice(0, 5).join(' · ')); ok(!r.jumeaux.length, 'A. aucune fiche en double ' + r.jumeaux.join(', '));
  }
  if (ONLY.includes('B')) {
    const tau = []; let spins = 0;
    for (const d of ids) for (const m of [0, 1]) {
      const r = await page.evaluate(volant, [d, m, 1]), x = (v) => v.toFixed(1); if (m) tau.push(r.tau);
      ok(r.a < 16 && r.b < 22 && r.c < 20 && r.a > 2 && r.r < 1.3, 'B. ' + d + ' · ' + M[m] + ' : répond en ' + r.tau.toFixed(2) + ' s, glisse de ' + x(r.a) + '° volant à fond, ' + x(r.b) + '° en freinant, ' + x(r.c) + '° plein gaz, droite ' + r.r.toFixed(2) + ' s après');
      if (m && (await page.evaluate(volant, [d, m, 0])).c > 25) spins++;
    }
    if (!DISC) { ok(Math.max(...tau) > 2 * Math.min(...tau), 'B. de ' + Math.min(...tau).toFixed(2) + ' à ' + Math.max(...tau).toFixed(2) + ' s de réponse selon la catégorie'); ok(spins >= 8, 'B. sans aides, en Réaliste, ' + spins + ' catégories partent en tête-à-queue si on écrase les gaz dans un virage lent'); }
  }
  if (ONLY.includes('C')) for (const [i, d] of ids.entries()) for (const m of [0, 1]) {
    if (i % PN !== PI - 1) continue;
    const r = await page.evaluate(course, [d, m]); ok(r.fin && (r.derby || (r.out <= 1 && r.dmg < 15)), 'C. ' + d + ' · ' + M[m] + ' · ' + r.t + ' : ' + (r.fin ? 'course finie' : 'NON FINIE') + ' en ' + r.s + ' s, ' + r.out + ' abandon(s) sur ' + r.n + ', ' + r.dmg.toFixed(1) + ' % de dégâts en moyenne');
  }
  if (errs.length) ok(false, 'erreurs : ' + errs.slice(0, 3).join(' | '));
  if (ONLY.includes('D')) {
    const res = []; for (const p of [0, 1, 2]) { const o = await open({ v: 3, opt: { quality: 1, qv: 3, phys: p }, meta: { tuto: 1 }, quick: { last: { cat: 'gt', track: 'road', phys: p }, tt: { 'gt:road': { t: 43.2, g: [] } } } });
      res.push(await o.page.evaluate(() => [Save.quick.last.phys, Save.quick.tt['gt:road'] ? 1 : 0, (Save.quick.ttOld['gt:road'] || {}).t])); await o.ctx.close(); }
    ok(JSON.stringify(res) === '[[0,0,43.2],[1,0,43.2],[1,0,43.2]]', 'D. anciennes sauvegardes reprises ' + JSON.stringify(res));
  }
  console.log(bad ? bad + ' échec(s)' : 'Tout est bon'); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

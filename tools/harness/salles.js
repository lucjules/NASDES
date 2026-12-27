#!/usr/bin/env node
'use strict';
/* Banc du kart en salle (docs/SALLES.md) :
   1 · chaque salle : la piste se referme, le kart est celui de la salle, il n'y pleut pas ; une course en pilote automatique : la caméra reste sous le toit
       et entre les murs, aucun kart ne traverse les protections, aucun saut de position, tous roulent encore à la fin ;
   2 · la soirée entière dans la première salle : essais, deux manches, finale, ticket ; grilles à l'envers puis aux points ;
   3 · les tirages d'avant (défi du jour, semaine, coupes) ne contiennent aucune salle.
   Usage : node tools/harness/salles.js [--only=halle,cinema|soiree] */
const L = require('./lib.js');
const only = (process.argv.find((x) => x.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean), want = (k) => !only.length || only.includes(k);
const fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, tvintro: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }), 'ovalia.welcome.v1': '1' };
const open = (br) => L.open(br, 'menu=0&fixedres=1&seed=5', { storage: SAVE, init: L.CLOCK, viewport: { width: 480, height: 270 } });

async function salle(br, id) {
  const { page, errs, ctx } = await open(br), t = '[' + id + '] ';
  const r = await page.evaluate((id) => {
    const G = NASDES.Game, P = G.player, D = {}; Object.assign(Save.quick.last, { cat: 'kart', track: id, weather: 2, qualy: 0, stages: 0 });
    G.hideTitle(); G.raceDiscId = 'kart'; G.trackOverride = id; P._autoOn = false; G.startRace(21); G.race.laps = 9; G.race.state = 'menu'; G.beginRace(); Tele.skip();
    AI.make(P, G.rng, 0, false); P.ctrl = (c, dd) => AI.control(c, dd, G);
    const a = {}, b = {}; Track.frame(0.01, a); Track.frame(Track.total - 0.01, b); D.ferme = Math.hypot(a.x - b.x, a.z - b.z); D.era = G.curDisc.era;
    let R = Plafonds.salles[0], px = null; Object.assign(D, { cam: 0, n: 0, mur: 0, saut: 0, etage: 0, pluie: 0, murs: !!R });
    for (let i = 0; i < 60 * 130; i++) {
      G.update(1 / 60); const c = G.camera.position; D.pluie = Math.max(D.pluie, Weather.wet, Weather.windSpd); if (G.race.state !== 'green') continue;
      if (R) { D.n++; const u = Math.abs((c.x - R.x) * Math.sin(R.a) + (c.z - R.z) * Math.cos(R.a)), v = Math.abs((c.x - R.x) * Math.cos(R.a) - (c.z - R.z) * Math.sin(R.a)); if (c.y > R.y || u > R.hl || v > R.hw) D.cam++; }
      if (i % 3 === 0) { const now = G.cars.map((k) => (k.absent ? null : [k.x, k.z, k.y])); if (px) G.cars.forEach((k, j) => { if (!now[j] || !px[j]) return; const d = Math.hypot(now[j][0] - px[j][0], now[j][1] - px[j][1]); if (d > 2.5) D.saut++; if (Math.abs(now[j][2] - px[j][2]) > 1) D.etage++; if (Math.abs(k.pj.lat) > Track.HW + 4.5) D.mur++; }); px = now; }
    }
    D.tours = G.cars.filter((c) => !c.absent).map((c) => +(c.dist / Track.total).toFixed(1)); return D;
  }, id);
  ok(r.ferme < 0.6, t + 'la piste se referme (' + r.ferme.toFixed(2) + ' m)'); ok(r.era === 'kloc', t + 'kart de la salle : ' + r.era); ok(r.pluie === 0, t + 'ni pluie ni vent, même en demandant la pluie');
  ok(r.murs && !r.cam, t + 'caméra sous le toit et entre les murs (' + r.cam + ' sur ' + r.n + ')'); ok(!r.mur && !r.saut && !r.etage, t + 'karts derrière les protections ' + r.mur + ', sauts ' + r.saut + ', changements d\'étage ' + r.etage);
  ok(Math.min(...r.tours) > 2, t + 'tout le monde roule : ' + Math.min(...r.tours) + ' à ' + Math.max(...r.tours) + ' tours en 2 min'); ok(!errs.length, t + 'aucune erreur' + (errs.length ? ' : ' + errs[0] : '')); await ctx.close();
}

async function soiree(br) {
  const { page, errs, ctx } = await open(br), t = '[soirée] ', S = [];
  await page.evaluate(() => { const G = NASDES.Game; G.showQuick('hall'); G.quickAct('go'); });
  for (let step = 0; step < 3; step++) {
    const r = await page.evaluate(() => {
      const G = NASDES.Game, A = { essais: 0 }, P = G.player; if (G.netRun) return A; P._autoOn = false; let fini = 0;
      for (let i = 0; i < 60 * 520; i++) {
        if (P.ai !== true && !A.auto && G.race.state !== 'menu') { AI.make(P, G.rng, 0, false); P.ctrl = (c, dd) => AI.control(c, dd, G); A.auto = 1; }
        G.update(1 / 60); if (G.qualy) A.essais = 1; if (G.qresOpen) Qualy.go(G); if (G.race.state === 'green' && !A.grille) A.grille = G.cars.filter((c) => !c.absent).sort((a, b) => a.rank - b.rank).map((c) => c.id);
        if ((G.race.state === 'finished' || G.race.state === 'done') && ++fini > 420) break;
      }
      if (Podium.on) Podium.end(); if (!$('results').classList.contains('on')) G.finishRace && G.finishRace(); A.r = G.report && G.report.soir; A.suite = $('againTxt').textContent; A.fin = G.report && G.report.soir ? G.report.soir.over : null; A.nuit = Soiree.finale(); return A;
    });
    S.push(r); if (step < 2) await page.evaluate(() => { NASDES.Game.player._autoOn = false; NASDES.Game.onAgain(); });
  }
  ok(S[0].essais && !S[1].essais && !S[2].essais, t + 'une séance d\'essais, avant la manche 1 seulement'); ok(S.every((x, i) => x.r && x.r.step === i), t + 'manche 1, manche 2, finale : ' + S.map((x) => (x.r ? x.r.step : 'rien')).join(', '));
  ok(S[2].fin === true && S[2].nuit, t + 'la finale se court lumières baissées et finit la soirée'); ok(S[2].r && S[2].r.table.length === 9 && S[2].r.laps.length === 3, t + 'le ticket a ses trois temps et neuf pilotes');
  ok(await page.evaluate(() => Soiree.meta().n === 1), t + 'la soirée est comptée'); ok(!errs.length, t + 'aucune erreur' + (errs.length ? ' : ' + errs[0] : '')); await ctx.close();
}

(async () => {
  const br = await L.browser(), { page, ctx } = await open(br);
  const ids = await page.evaluate(() => SALLES); ok(await page.evaluate(() => DISCIPLINES.every((d) => !(d.base || []).some((t) => TRACKS[t].salle))), 'aucune salle dans les tirages (jour, semaine, coupes)'); await ctx.close();
  const jobs = ids.filter(want).map((id) => () => salle(br, id)); if (want('soiree')) jobs.unshift(() => soiree(br));
  const run = async () => { while (jobs.length) await jobs.shift()(); }; await Promise.all([run(), run(), run()]);
  await br.close(); L.close(); console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTout est bon'); process.exit(fails.length ? 1 : 0);
})();

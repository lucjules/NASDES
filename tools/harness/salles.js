#!/usr/bin/env node
'use strict';
/* Banc du kart en salle (docs/SALLES.md) :
   1 · chaque salle : la piste se referme, le kart est celui de la salle, il n'y pleut pas (salle ouverte : il pleut dehors, jamais sous le toit) ; une course en pilote automatique : la caméra reste sous le toit
       et entre les murs, aucun kart ne traverse les protections, aucun saut de position, tous roulent encore à la fin ;
   2 · la soirée entière dans la première salle : essais, deux manches, finale, ticket ; grilles à l'envers puis aux points ;
   3 · les tirages d'avant (défi du jour, semaine, coupes) ne contiennent aucune salle ;
   3b · deux étages : vingt tours conduits au clavier, volant tout ou rien, dans les murs de temps en temps, au milieu des rivaux ; personne ne change d'étage
       ailleurs que sur une rampe, la caméra reste entre la route et la dalle ;
   4 · en ligne (faux serveur) : deux joueurs et trois rivaux courent dans une salle ; même salle, même kart, même arrivée chez les deux, sans soirée ni
       commissaire (chacun a sa voiture : personne n'est ralenti par l'autre appareil).
   Usage : node tools/harness/salles.js [--only=halle,cinema,serre…|soiree|enligne|etages] */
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
    let R = Plafonds.salles[0], px = null; Object.assign(D, { cam: 0, n: 0, mur: 0, saut: 0, etage: 0, pluie: 0, murs: !!R, ouvert: !!Track.def.salle.ouvert, sec: 0, eau: 0 });
    for (let i = 0; i < 60 * 130; i++) {
      G.update(1 / 60); const c = G.camera.position; D.pluie = Math.max(D.pluie, Weather.wet, D.ouvert ? 0 : Weather.windSpd); if (G.race.state !== 'green') continue; if (D.ouvert) for (const k of G.cars) if (!k.absent) { const m = Salles.prof(k.x); if (m > 12) D.sec = Math.max(D.sec, wetAt(k)); else if (m < 0) D.eau = Math.max(D.eau, wetAt(k)); }
      if (R && !(D.ouvert && Salles.prof(c.x) <= 0)) { D.n++; const u = Math.abs((c.x - R.x) * Math.sin(R.a) + (c.z - R.z) * Math.cos(R.a)), v = Math.abs((c.x - R.x) * Math.cos(R.a) - (c.z - R.z) * Math.sin(R.a)); if (c.y > R.y || u > R.hl || v > R.hw) D.cam++; }
      if (i % 3 === 0) { const now = G.cars.map((k) => (k.absent ? null : [k.x, k.z, k.y])); if (px) G.cars.forEach((k, j) => { if (!now[j] || !px[j]) return; const d = Math.hypot(now[j][0] - px[j][0], now[j][1] - px[j][1]); if (d > 2.5) D.saut++; if (Math.abs(now[j][2] - px[j][2]) > 1) D.etage++; if (Math.abs(k.pj.lat) > Track.HW + 4.5) D.mur++; }); px = now; }
    }
    D.tours = G.cars.filter((c) => !c.absent).map((c) => +(c.dist / Track.total).toFixed(1)); return D;
  }, id);
  ok(r.ferme < 0.6, t + 'la piste se referme (' + r.ferme.toFixed(2) + ' m)'); ok(r.era === 'kloc', t + 'kart de la salle : ' + r.era); if (r.ouvert) ok(r.pluie > 0.3 && r.sec < 0.02 && r.eau > 0.3, t + 'il pleut : piste mouillée dehors (' + r.eau.toFixed(2) + '), sèche sous le toit (' + r.sec.toFixed(2) + ')'); else ok(r.pluie === 0, t + 'ni pluie ni vent, même en demandant la pluie');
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

async function etages(br, id) {
  const { page, errs, ctx } = await open(br), t = '[' + id + ', 20 tours] ';
  const r = await page.evaluate((id) => {
    const G = NASDES.Game, P = G.player, D = { etage: 0, cam: 0, rep: 0, n: 0 }; Object.assign(Save.quick.last, { cat: 'kart', track: id, weather: 0, qualy: 0, stages: 0 });
    G.hideTitle(); G.raceDiscId = 'kart'; G.trackOverride = id; P._autoOn = false; G.startRace(3); G.race.laps = 20; G.race.state = 'menu'; G.beginRace(); Tele.skip();
    /* un joueur au clavier : il vise 5 à 10 m devant, réagit avec 0,18 s de retard, et s'endort 0,8 s de temps en temps ; arrêté, il appuie sur R */
    let q = [], doze = 0, lent = 0, k0 = 0; const F = {}, cs = G.cars.filter((c) => !c.absent); let px = null; P.ai = null;
    P.ctrl = G.playerCtrl = (c, dt) => {
      const v = Math.hypot(c.vx, c.vz); Track.frame(c.pj.s + 4 + v * 0.42, F); const a = normAngle(Math.atan2(F.x - c.x, F.z - c.z) - c.th); let R = Infinity; for (let d = 2; d < 4 + v * v / 11; d += 2) R = Math.min(R, Math.abs(Track.radiusAt(c.pj.s + d)));
      q.push([a > 0.06 ? 1 : a < -0.06 ? -1 : 0, v > Math.sqrt(R * 9) * 1.02]); const [st, br] = q.length > 11 ? q.shift() : [0, false]; if (doze <= 0 && hash2(k0++, 5) < dt / 12) doze = 0.8; doze -= dt;
      lent = v < 1.5 && G.race.state === 'green' ? lent + dt : 0; if (lent > 1.5) { lent = 0; D.rep++; G.replacePlayer(); }
      c.steer += clamp((doze > 0 ? 0 : st) - c.steer, -dt * 5, dt * 5); c.thr = br && doze <= 0 ? 0 : 1; c.brk = br && doze <= 0 ? 1 : 0;
    };
    for (let i = 0; i < 60 * 1500 && !cs.some((c) => c.lapNo > 20); i++) {
      G.update(1 / 60); if (G.race.state !== 'green') { if (D.n) break; continue; } D.n++; const c = G.camera.position; Track.project(c.x, c.z, F, P.pj.s); if (Math.abs(F.lat) < Track.HW) { const h = Track.elevAt(F.s); if (c.y < h + 0.3 || c.y > h + Plafonds.libre(F.s)) D.cam++; }
      if (i & 1) continue; const now = cs.map((k) => [k.x, k.z, Track.elevAt(k.pj.s), k.pj.s]); if (px) cs.forEach((k, j) => { const d = Math.hypot(now[j][0] - px[j][0], now[j][1] - px[j][1]); if (d < 2.5 && (Math.abs(now[j][2] - px[j][2]) > 0.6 || Math.abs(Track.wrapDelta(now[j][3], px[j][3])) > 8)) D.etage++; }); px = now;
    }
    D.tours = Math.max(...cs.map((c) => c.lapNo)) - 1; D.moi = P.lapNo - 1; return D;
  }, id);
  ok(r.tours >= 20 && r.moi >= 5, t + 'le premier a fini ses ' + r.tours + ' tours, le joueur en a fait ' + r.moi + ' (' + r.rep + ' remises en piste)'); ok(!r.etage, t + 'changements d\'étage par erreur : ' + r.etage); ok(!r.cam, t + 'caméra entre la route et la dalle (' + r.cam + ' sur ' + r.n + ')'); ok(!errs.length, t + 'aucune erreur' + (errs.length ? ' : ' + errs[0] : '')); await ctx.close();
}

async function enligne(br) {
  const t = '[en ligne] ', Q = 'online=local&fixedres=1', O = { storage: SAVE, viewport: { width: 640, height: 360 } }, A = await L.open(br, Q, O), B = await L.open(br, Q, O), duo = [A, B];
  const at = (X, fn, a, ms) => X.page.waitForFunction(fn, a, { timeout: ms || 30000 }).then(() => true, () => false);
  for (const [X, n] of [[A, 'Alice'], [B, 'Bob']]) await X.page.evaluate(async (n) => { await Online.register(n); Game.showQuick('online'); Game.playerCtrl = (c, d) => { if (!c.ai) AI.make(c, Game.rng, c.pj.lat, false); return AI.control(c, d, Game); }; }, n);
  await A.page.click('[data-m="go:pubs"]'); await A.page.click('[data-m="pnew"]'); await A.page.waitForSelector('.m2rc b'); await B.page.click('[data-m="mquick"]'); ok(await at(A, () => NetRoom.list.length === 2), t + 'Bob rejoint le salon d\'Alice');
  await A.page.click('[data-m="redit"]'); await A.page.waitForTimeout(200); await A.page.evaluate(() => { for (const [k, v] of [['ecat', 'kart'], ['etrk', 'cinema'], ['eai', '3'], ['eok', '']]) Game.m2Act(k, v); });
  ok(await at(B, () => NetRoom.cfg && NetRoom.cfg.cat === 'kart' && NetRoom.cfg.track === 'cinema'), t + 'la salle choisie par l\'hôte arrive chez l\'invité'); await B.page.click('[data-m="rgo"]'); await at(A, () => NetRoom.list.some((x) => x.n === 'Bob' && x.r)); await A.page.click('[data-m="rgo"]');
  let live = true; for (const X of duo) live = (await at(X, () => NetRace.live, null, 60000)) && live; ok(live, t + 'la course part chez les deux'); for (const X of duo) await X.page.evaluate(() => { Game.race.laps = 2; window.__cam = 0; setInterval(() => { const R = Plafonds.salles[0], c = Game.camera.position; if (R && Game.race.state === 'green' && c.y > R.y) window.__cam++; }, 100); });
  const S = await Promise.all(duo.map((X) => X.page.evaluate(() => [Track.id, Game.curDisc.era, Salles.on(), Weather.wet, !!Soiree.now(), Comptoir.on].join(' ')))); ok(S[0] === 'cinema kloc true 0 false ' && S[0] === S[1], t + 'même salle, même kart, sec : ' + S.join(' / '));
  await at(B, () => Game.race.state === 'green' && Game.player.dist > 60, null, 90000);
  { const [a, b] = await Promise.all([A.page.evaluate(() => [Game.player.dist, Math.hypot(Game.player.vx, Game.player.vz), Game.player.y]), B.page.evaluate(() => { const c = Game.cars[NetRace.loc(0)]; return [c.dist, c.group.position.y]; })]); ok(a[0] > 30 && Math.abs(a[0] - b[0]) < 0.5 * a[1] + 12, t + 'Alice vue chez Bob suit la vraie (écart ' + Math.abs(a[0] - b[0]).toFixed(0) + ' m)'); }
  let fin = true; for (const X of duo) fin = (await at(X, () => NetRace.ended, null, 240000)) && fin; ok(fin, t + 'arrivée chez les deux');
  const F = await Promise.all(duo.map((X) => X.page.evaluate(() => JSON.stringify(Game.cars.filter((c) => !c.absent).map((c) => [NetRace.glob(c.idx), c.finished ? c.finishPos : 0]).sort((a, b) => a[0] - b[0]))))); ok(F[0] === F[1], t + 'même arrivée chez les deux ' + F[0] + (F[0] === F[1] ? '' : ' ≠ ' + F[1]));
  const K = await Promise.all(duo.map((X) => X.page.evaluate(() => window.__cam))); ok(!K[0] && !K[1], t + 'caméra sous le toit chez les deux'); const E = A.errs.concat(B.errs); ok(!E.length, t + 'aucune erreur' + (E.length ? ' : ' + E[0] : '')); if (process.env.IMG) await B.page.screenshot({ path: process.env.IMG }); await A.ctx.close(); await B.ctx.close();
}

(async () => {
  const br = await L.browser(), { page, ctx } = await open(br);
  const ids = await page.evaluate(() => SALLES); ok(await page.evaluate(() => DISCIPLINES.every((d) => !(d.base || []).some((t) => TRACKS[t].salle))), 'aucune salle dans les tirages (jour, semaine, coupes)'); await ctx.close();
  const jobs = ids.filter(want).map((id) => () => salle(br, id)); if (want('soiree')) jobs.unshift(() => soiree(br)); if (want('enligne')) jobs.push(() => enligne(br)); if (want('etages')) for (const id of ['parking', 'usine']) jobs.push(() => etages(br, id));
  const run = async () => { while (jobs.length) await jobs.shift()(); }; await Promise.all([run(), run(), run()]);
  await br.close(); L.close(); console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTout est bon'); process.exit(fails.length ? 1 : 0);
})();

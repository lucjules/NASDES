#!/usr/bin/env node
'use strict';
/* Banc de l'avant-course (docs/AVANT-COURSE.md). Usage : node tools/harness/avant-course.js [--out=dossier]
   La prévision est probabiliste (A34) ; l'écran s'ouvre quand il y a un choix, se pilote au clavier, monte les pneus choisis ; en kart, ces
   pneus restent toute la course ; sur un ovale, l'averse interrompt la course, puis elle repart au sec. Sortie 1 si un contrôle échoue. */
const L = require('./lib.js');
const fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };
const out = (process.argv.find((a) => a.startsWith('--out=')) || '').slice(6);
const SAVE = { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 0, phys: 1, tvintro: 0 }, meta: { tuto: 1 } }) } };
/* prépare une course, avec une averse de a à b (parts de la course), puis ouvre l'écran */
const prep = (page, d, t, laps, a, b) => page.evaluate(([d, t, laps, a, b]) => {
  const G = NASDES.Game; G.setMode('quick'); Object.assign(Save.quick.last, { field: 12, weather: 0, laps: 3, phys: 1 }); G.raceDiscId = d; G.trackOverride = t; G.startRace(7);
  const P = Weather.plan, T0 = lapRace(Track.def, G.curDisc) * laps; G.race.laps = laps; P.rainAt = a == null ? -1 : a * T0; P.rainEnd = a == null ? -1 : b * T0; P.peak = 0.85;
  G.race.state = 'grid'; G.race.t = 0; Avant.want(G); return { open: !!G.avantOpen, n: Avant.plans.length };
}, [d, t, laps, a, b]);

async function kart(br) {
  const { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&avant=1&seed=7', SAVE); const o = await prep(page, 'kart', 'kart1', 8, 0.35, 0.8);
  ok(o.open && o.n === 2, 'kart : l\'écran s\'ouvre avec les deux pneus'); if (out) await page.screenshot({ path: out + '/avant-kart.png' });
  const pr = await page.evaluate(() => {          // la pluie annoncée, contre celle qui tombe vraiment
    const W = Weather, S = Previ.sky(0, 8, 30), k = [W.rain, W.wet, W.dry]; let e = 0; for (let i = 0; i < 8; i++) { let r = 0; for (let u = 0; u < 300; u++) { W.update(0.1, i * 30 + u / 10); r += W.rain / 300; } e = Math.max(e, Math.abs(r - S[i].rain)); } [W.rain, W.wet, W.dry] = k; return e;
  });
  ok(pr < 0.05, 'pluie annoncée = pluie qui tombe (écart ' + pr.toFixed(3) + ')');
  const t0 = await page.evaluate(() => { const t = NASDES.Game.race.t; for (let i = 0; i < 60; i++) NASDES.Game.step(1 / 30); return [t, NASDES.Game.race.t]; });
  ok(t0[1] - t0[0] < 0.1, 'le départ attend le choix');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  const r = await page.evaluate(() => {
    const G = NASDES.Game, p = G.player, o = { ferme: !G.avantOpen, comp: p.comp, choix: Avant.plans.map((x) => x.start), lock: G.tyLock, ligne: MFD.rowsOf(G, 0).some((x) => x.label === T('Gomme')) };
    G.race.state = 'green'; for (const w of [0, 0.9]) { Weather.wet = w; Weather.dry = 0; G.plan.tyres = 4; for (let i = 0; i < 4; i++) Strat.autoComp(G); G.repair(p); (o.apres = o.apres || []).push(p.comp); } o.ia = G.cars.some((c) => c !== p && Tyres.rain(c.comp) && G.aiWantsPit && G.aiComp() !== undefined); return o;
  });
  ok(r.ferme && r.comp === r.choix[1], 'flèche droite puis Entrée : le deuxième pneu est monté (' + r.comp + ')');
  ok(r.lock && !r.ligne && r.apres[0] === r.comp && Number.isInteger(r.apres[1]), 'kart : ces pneus restent après un arrêt, sauf si la météo bascule franchement (A31) ' + r.apres); ok(!errs.length, 'kart : aucune erreur de page ' + (errs[0] || '')); await ctx.close();
}
async function gp(br) {
  const { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&avant=1&seed=7', SAVE); const o = await prep(page, 'gp', 'road', 16, 0.35, 0.8);
  ok(o.open && o.n === 2, 'Grand Prix : deux plans comparés'); if (out) await page.screenshot({ path: out + '/avant-gp.png' });
  await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  const r = await page.evaluate(() => {
    const G = NASDES.Game, A = Avant.plans[0], o = { ferme: !G.avantOpen, comp: G.player.comp === A.start, prevu: G.stratPlan && G.stratPlan.laps.join() === A.laps.join(), pluie: A.comps.some((k) => Tyres.rain(k)), plan: G.plan.comp === A.comps[0], lock: G.tyLock, b: [0.1, 0.3, 0.8].map((w) => Tyres.best(w)) };
    /* chaque pneu est le plus rapide dans sa plage d'humidité */
    Previ.v = 45; const g = (k, w) => Previ.grip(k, w, 0.2, 1); o.inter = g(1, 0.05) > g(4, 0.05) && g(4, 0.3) > g(1, 0.3) && g(4, 0.3) > g(3, 0.3) && g(3, 0.9) > g(4, 0.9); return o;
  });
  ok(r.ferme && r.comp && r.prevu && r.pluie && r.plan && !r.lock, 'Entrée suffit : le conseil de l\'ingénieur est monté, l\'arrêt sous la pluie est préparé'); ok(r.b[0] == null && r.b[1] === 4 && r.b[2] === 3 && r.inter, 'slicks, intermédiaires, pluie : chacun sa plage');
  const s = await prep(page, 'tour', 'vallon', 4, null); ok(!s.open, 'Tourisme, sec et sans arrêt : rien à choisir, pas d\'écran');
  const f = await prep(page, 'fe', 'road', 8, 0.35, 0.8); ok(f.open && f.n === 1 && /Un seul pneu|One tyre/.test(await page.textContent('#avant')), 'Formule électrique : un seul pneu, l\'écran dit de rouler autrement'); await page.keyboard.press('Enter');
  ok(!errs.length, 'Grand Prix : aucune erreur de page ' + (errs[0] || '')); await ctx.close();
}
async function ovale(br) {
  const { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&seed=7', SAVE);
  const r = await page.evaluate(() => {
    const G = NASDES.Game, o = {}; G.setMode('quick'); Object.assign(Save.quick.last, { field: 12, weather: 1, laps: 3, phys: 1 }); G.raceDiscId = 'stock'; G.trackOverride = 'inter'; G.startRace(7); o.proba = RedFlag.averse > 0; const R = G.race; R.laps = 12;
    Avant.close(); Tele.skip(G); G.beginRace(); const run = (f, n) => { for (let i = 0; i < n * 30; i++) { if (f()) return true; G.step(1 / 30); } return false; };
    o.vert = run(() => R.state === 'green' && !R.rolling, 200); RedFlag.at = 8; o.rouge = run(() => R.red, 60); run(() => false, 6.5); o.eau = Weather.rain; o.lent = G.cars.filter((c) => !c.gone && !c.out && Math.hypot(c.vx, c.vz) > 30).length;
    o.repart = run(() => !R.red, 20); o.sec = Weather.wet; o.lw = Weather.lineWet(); o.reprend = run(() => R.state === 'green' && R.flag !== 'yellow' && !R.red, 120); o.pluie = Weather.rain; o.encore = R.redDone; return o;
  });
  ok(r.proba && r.vert && r.rouge && r.eau > 0.3, [r.proba, r.vert, r.rouge] + ' ovale : l\'averse interrompt la course (pluie ' + (+r.eau).toFixed(2) + ')'); ok(r.repart && r.sec > 0 && r.sec < 0.4 && r.lw < 0.25 && r.reprend && r.pluie === 0, 'ovale : la course repart sur une piste qui finit de sécher (humidité ' + (+r.sec).toFixed(2) + ')');          // A41 : séchage progressif, plus instantané
  ok(r.lent === 0, 'ovale : tout le monde ralentit sous le drapeau rouge (' + r.lent + ')');
  ok(!errs.length, 'ovale : aucune erreur de page ' + (errs[0] || '')); await ctx.close();
}
(async () => {
  const br = await L.browser(); await Promise.all([kart(br), gp(br), ovale(br)]);
  await br.close(); L.close(); console.log(fails.length ? 'ÉCHEC (' + fails.length + ')' : 'TOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

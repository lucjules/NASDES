#!/usr/bin/env node
'use strict';
/* Banc de l'attaque des IA : sont-elles rapides en course, et savent-elles doubler ? Niveau Normal (50) par défaut.
   A. duel : deux voitures identiques seules en piste, celle de devant roule un peu moins vite en virage et en pointe (--lent=0.965) ; la
      seconde part 25 m derrière. On relève le temps mis pour passer (et rester devant 3 s), le temps perdu, les chocs.
   C. duel contre toi : la même chose, mais la voiture de devant est celle du joueur, conduite par un pilote qui ne regarde pas ses rétroviseurs et ne
      laisse jamais de place. L'IA doit pouvoir attaquer sans te percuter fort.
   B. course : plateau complet ; rythme moyen (distance parcourue, de 30 s après le départ à la fin) rapporté au tour seul en piste d'un pilote moyen,
      dépassements, chocs entre voitures (dont forts, 10 m/s et plus), murs, hors-piste, abandons.
   Usage : node tools/audit/attaque.js [--pairs=gt:road,…] [--seeds=1,2,3] [--sec=150] [--skip=A,B,C] [--skill=50] [--phys=0] [--root=autre exemplaire du jeu]
   Sortie 1 si : erreur de page ; moins de la moitié des duels gagnés en 120 s (vraie moyenne mesurée sur huit tirages : 45 à 70 % ; à 70 %, le banc tombait au hasard) ; plus de 1 choc fort par course en moyenne ; un choc fort (10 m/s) où l'IA te percute
   par l'arrière dans un duel (si elle est passée et que ce pilote aveugle lui rentre dedans, ce n'est pas sa faute). */
const path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const ROOT = path.resolve(arg('root', path.join(__dirname, '..', '..'))), L = require(path.join(ROOT, 'tools', 'harness', 'lib.js'));
const pairs = arg('pairs', 'gt:road,stock:inter,gp:riviera,kart:kart2').split(',').map((x) => x.split(':')), seeds = arg('seeds', '1,2').split(',').map(Number);
const sec = +arg('sec', 150), SKIP = arg('skip', '').split(','), skill = +arg('skill', 50), phys = +arg('phys', 0), lent = +arg('lent', 0.965);

function setup([d, t, seed, skill, phys]) {
  const N = window.NASDES, G = N.Game, AI = N.AI, q = Save.quick.last; q.rules = 'simple'; G.profile.opt.phys = phys; G.profile.opt.skill = skill;
  G.raceDiscId = d; G.trackOverride = t; G.player._autoOn = false; G.startRace(seed);
  const dk = N.diffFromSkill(skill); N.Diff.pace = dk.pace; N.Diff.line = dk.line; N.Diff.mist = dk.mist;
  AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, dd) => AI.control(c, dd, G);
}
function duel([d, t, seed, skill, phys, lent, blind]) {
  window.__at.setup([d, t, seed, skill, phys]);
  const N = window.NASDES, G = N.Game, R = G.race, T = N.Track; N.Diff.mist = 0;
  const F = G.cars.filter((c) => !c.absent && c !== G.player && c.ai), a = blind ? G.player : F[0], b = F[1];
  if (blind) { const seul = Object.create(G, { cars: { value: [a] } }); G.player.ctrl = (c, dd) => N.AI.control(c, dd, seul); }
  for (const c of G.cars) if (c !== a && c !== b) c.gone = true;
  R.state = 'green'; R.flag = 'green'; R.t = 999; R.goTime = 0; R.greenTime = G.time - 100; R.rsT = 0; R.laps = 99;
  CatchUp.base = null;          // sans l'aide « Rattrapage », qui rendait au joueur la vitesse retirée ci-dessous
  Object.assign(b.P, a.P); a.P.vMax *= 1 - (1 - lent) / 2;
  const s0 = T.wrap(T.total * (0.13 + 0.29 * seed));
  [a, b].forEach((c, i) => { c.ai.skill = 0.6; c.ai.aggr = 0.55; c.ai.trait = null; c.ai.cool = 0; c.ai.react = 0; c.ai.lapK = i ? 1 : lent; const s = T.wrap(s0 + (i ? 0 : 25)), f = T.frame(s, {}); c.place(s, 0); c.prevS = c.pj.s; const v = c.P.vMax * 0.5; c.vx = Math.sin(f.th) * v; c.vz = Math.cos(f.th) * v; });
  let hit = 0, tail = 0, ahead = 0, pass = -1, gap = -25, pa = a.pj.s, pb = b.pj.s; const pi = G.processImpacts;
  G.processImpacts = function (dt) { for (const ev of Impacts) if (ev.b) { hit = Math.max(hit, ev.vn); if (gap < -3) tail = Math.max(tail, ev.vn); } return pi.call(this, dt); };
  for (let i = 0; i < 60 * 120; i++) {
    if (R.state !== 'green') break;
    a.ai.lapK = lent; b.ai.lapK = 1; G.update(1 / 60); gap += T.wrapDelta(b.pj.s, pb) - T.wrapDelta(a.pj.s, pa); pa = a.pj.s; pb = b.pj.s;
    if (gap > 5) { if (++ahead > 180) { pass = i / 60 - 3; break; } } else ahead = 0;
  }
  G.processImpacts = pi; return { pass, hit: +hit.toFixed(1), tail: +tail.toFixed(1), gap: Math.round(gap) };
}
function race([d, t, seed, skill, phys, sec]) {
  window.__at.setup([d, t, seed, skill, phys]);
  const N = window.NASDES, G = N.Game, live = () => G.cars.filter((c) => !c.absent && !c.gone && !c.out && c !== G.player);
  const M = { cc: 0, hard: 0, wall: 0, off: 0, pass: 0 }, pi = G.processImpacts; const run = new Map(); let prev = null, tG = 0, tR = 0, yel = 0, yT = 0;
  G.processImpacts = function (dt) { for (const ev of Impacts) { if (ev.b) { M.cc++; if (ev.vn >= 10) M.hard++; } else M.wall++; } return pi.call(this, dt); };
  for (let i = 0; i < 60 * (sec + 60); i++) {
    G.update(1 / 60); if (G.race.state !== 'green') { if (tG) break; continue; }
    tG += 1 / 60; if (tG > sec) break;
    if (i % 6 === 0) for (const c of live()) if (c.surface >= 2) M.off += 0.1;
    if (G.race.flag === 'yellow') { yel = tG + 20; yT += 1 / 60; }          // neutralisation et 20 s de relance : pas comptées dans le rythme
    const on = tG > 30 && tG > yel; if (on) tR += 1 / 60; for (const c of live()) { const o = run.get(c) || { d: 0, last: c.dist }; if (on) o.d += c.dist - o.last; o.last = c.dist; run.set(c, o); }
    if (i % 60 === 0) { const S = live().filter((c) => !c.pit), o = new Map(S.map((c) => [c, c.dist])); if (prev) for (const x of S) for (const y of S) if (x.id < y.id && prev.has(x) && prev.has(y) && (prev.get(x) - prev.get(y)) * (o.get(x) - o.get(y)) < 0) M.pass++; prev = o; }
  }
  G.processImpacts = pi;
  const v = live().map((c) => run.get(c).d / Math.max(1, tR)).sort((x, y) => y - x), c = live()[0], keep = c.ai.skill; c.ai.skill = 0.6;
  const s1 = Qualy.solo(G, c).t; c.ai.skill = keep;
  return Object.assign(M, { med: 100 * (N.Track.total / v[v.length >> 1] / s1 - 1), first: 100 * (N.Track.total / v[0] / s1 - 1), solo: s1, yT, outs: G.cars.filter((c) => !c.absent && c.out).length });
}
(async () => {
  const br = await L.browser(), { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, phys }, meta: { tuto: 1 } }) } });
  await page.evaluate((s) => { window.__at = { setup: (0, eval)('(' + s + ')') }; }, setup.toString());
  let won = 0, nD = 0, hard = 0, nR = 0, pl = 0;
  const show = (r) => r.map((x) => (x.pass >= 0 ? x.pass.toFixed(0) + ' s' : 'jamais (' + x.gap + ' m)') + (x.hit ? ' choc ' + x.hit : '')).join(' · ');
  for (const [d, t] of pairs) {
    if (!SKIP.includes('A')) { const r = []; for (const s of seeds) r.push(await page.evaluate(duel, [d, t, s, skill, phys, lent])); nD += r.length; won += r.filter((x) => x.pass >= 0).length; console.log('duel   ' + d + ':' + t + ' · ' + show(r)); }
    if (!SKIP.includes('C')) { const r = []; for (const s of seeds) r.push(await page.evaluate(duel, [d, t, s, skill, phys, lent, true])); pl = Math.max(pl, ...r.map((x) => x.tail)); console.log('contre toi ' + d + ':' + t + ' · ' + show(r)); }
    if (!SKIP.includes('B')) {
      const r = []; for (const s of seeds) r.push(await page.evaluate(race, [d, t, s, skill, phys, sec])); const m = (k, n) => (r.reduce((x, y) => x + y[k], 0) / r.length).toFixed(n || 0);
      hard += r.reduce((x, y) => x + y.hard, 0); nR += r.length;
      console.log('course ' + d + ':' + t + ' · seule ' + m('solo', 2) + ' s · en course : 1re +' + m('first', 1) + ' %, médiane +' + m('med', 1) + ' % · neutralisé ' + m('yT') + ' s · dépassements ' + m('pass') + ' · chocs ' + m('cc', 1) + ' (forts ' + m('hard', 1) + ') · murs ' + m('wall', 1) + ' · hors piste ' + m('off', 1) + ' s · abandons ' + m('outs', 1));
    }
  }
  const bad = []; if (errs.length) bad.push('erreurs de page : ' + errs[0]); if (nD && won < 0.5 * nD) bad.push('duels gagnés : ' + won + ' sur ' + nD); if (pl >= 10) bad.push('choc fort par l\'arrière contre le joueur : ' + pl); if (nR && hard > nR) bad.push('chocs forts : ' + hard + ' en ' + nR + ' courses');
  console.log(bad.length ? 'ÉCHEC ' + bad.join(' · ') : 'ok    duels gagnés ' + won + '/' + nD + ' · chocs forts ' + hard + ' en ' + nR + ' courses · plus fort choc par l\'arrière contre toi : ' + pl);
  await br.close(); L.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

#!/usr/bin/env node
'use strict';
/* Banc de l'attaque des IA : sont-elles rapides en course, et savent-elles doubler ? Niveau Normal (50) par défaut.
   A. duel : deux voitures identiques seules en piste, celle de devant roule un peu moins vite en virage et en pointe (--lent=0.965) ; la
      seconde part 25 m derrière. On relève le temps mis pour passer (et rester devant 3 s), le temps perdu, les chocs.
   C. duel contre toi : la même chose, mais la voiture de devant est celle du joueur, conduite par un pilote qui ne regarde pas ses rétroviseurs et ne
      laisse jamais de place. L'IA doit pouvoir attaquer sans te percuter fort.
   B. course : plateau complet ; rythme moyen (distance parcourue, de 30 s après le départ à la fin) rapporté au tour seul en piste d'un pilote moyen,
      dépassements, chocs entre voitures (dont forts, 10 m/s et plus), murs, hors-piste, abandons.
   Usage : node tools/audit/attaque.js [--pairs=gt:road,…] [--seeds=1,2,3] [--duels=1,2,3,4 : graines des duels seuls] [--sec=150] [--skip=A,B,C] [--skill=50] [--phys=0] [--root=autre exemplaire du jeu]
   Sortie 1 si : erreur de page ; moins de 70 % des duels gagnés en 120 s (refonte 2027 : 42 sur 48 mesurés, 15 sur 20 au banc, objectif 80 % ; la marge évite les échecs au hasard) ; plus de 1 choc fort par course en moyenne ; un choc fort (10 m/s) où l'IA te percute
   par l'arrière dans un duel (si elle est passée et que ce pilote aveugle lui rentre dedans, ce n'est pas sa faute). */
const path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const ROOT = path.resolve(arg('root', path.join(__dirname, '..', '..'))), L = require(path.join(ROOT, 'tools', 'harness', 'lib.js'));
const pairs = arg('pairs', 'gt:road,stock:inter,gp:riviera,kart:kart2').split(',').map((x) => x.split(':')), seeds = arg('seeds', '1,2').split(',').map(Number);
const duels = arg('duels', seeds.join(',')).split(',').map(Number), sec = +arg('sec', 150), SKIP = arg('skip', '').split(','), skill = +arg('skill', 50), phys = +arg('phys', 0), lent = +arg('lent', 0.965), TRACE = process.argv.includes('--trace');

function setup([d, t, seed, skill, phys]) {
  const N = window.NASDES, G = N.Game, AI = N.AI, q = Save.quick.last; q.rules = 'simple'; if (window.__field != null) q.field = window.__field; G.profile.opt.phys = phys; G.profile.opt.skill = skill;
  G.raceDiscId = d; G.trackOverride = t; G.player._autoOn = false; G.startRace(seed);
  const dk = N.diffFromSkill(skill); N.Diff.pace = dk.pace; N.Diff.line = dk.line; N.Diff.mist = window.__mist == null ? dk.mist : window.__mist;
  AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, dd) => AI.control(c, dd, G);
}
function duel([d, t, seed, skill, phys, lent, blind, trace]) {
  const TR = []; window.DBG = trace;
  window.__at.setup([d, t, seed, skill, phys]);
  const N = window.NASDES, G = N.Game, R = G.race, T = N.Track; N.Diff.mist = 0;
  const F = G.cars.filter((c) => !c.absent && c !== G.player && c.ai), a = blind ? G.player : F[0], b = F[1];
  if (blind) { const seul = Object.create(G, { cars: { value: [a] } }); G.player.ctrl = (c, dd) => N.AI.control(c, dd, seul); }
  for (const c of G.cars) if (c !== a && c !== b) c.gone = true;
  R.state = 'green'; R.flag = 'green'; R.t = 999; R.goTime = 0; R.greenTime = G.time - 100; R.rsT = 0; R.laps = 99;
  CatchUp.base = null;          // sans l'aide « Rattrapage », qui rendait au joueur la vitesse retirée ci-dessous
  Object.assign(b.P, a.P); a.P.vMax *= 1 - (1 - lent) / 2;
  a.ai.strat = b.ai.strat = null; a.ai.lineK = b.ai.lineK; a.fuel = b.fuel; a.comp = b.comp; a.ai.lOff = b.ai.lOff;          // vraiment identiques : avant, celle de derrière pouvait économiser son essence toute la course
  let s0 = T.wrap(T.total * (0.13 + 0.29 * seed)); for (let n = 0, ok = false; !ok && n < 60; n++) { ok = true; for (let d = 0; d <= 160; d += 10) if (Math.abs(T.curvAt(s0 + d)) > 1 / 400) ok = false; if (!ok && T.R1 < 200 && n < 59) s0 = T.wrap(s0 + 15); }          // posées en ligne droite : lancées à 170 km/h devant une épingle, elles partaient dans le décor
  [a, b].forEach((c, i) => { c.ai.skill = 0.6; c.ai.aggr = 0.55; c.ai.trait = null; c.ai.cool = 0; c.ai.react = 0; c.ai.lapK = i ? 1 : lent; const s = T.wrap(s0 + (i ? 0 : 25)), f = T.frame(s, {}); c.place(s, 0); c.prevS = c.pj.s; const v = c.P.vMax * 0.5; c.vx = Math.sin(f.th) * v; c.vz = Math.cos(f.th) * v; });
  let hit = 0, tail = 0, ahead = 0, pass = -1, gap = -25, pa = a.pj.s, pb = b.pj.s; const pi = G.processImpacts;
  G.processImpacts = function (dt) { for (const ev of Impacts) if (ev.b) { hit = Math.max(hit, ev.vn); if (gap < -3) tail = Math.max(tail, ev.vn); } return pi.call(this, dt); };
  for (let i = 0; i < 60 * 120; i++) {
    if (R.state !== 'green') break;
    a.ai.lapK = lent; b.ai.lapK = 1; G.update(1 / 60); gap += T.wrapDelta(b.pj.s, pb) - T.wrapDelta(a.pj.s, pa); pa = a.pj.s; pb = b.pj.s;
    if (trace && i % 15 === 0) TR.push([(i / 60).toFixed(1), gap.toFixed(1), 's' + Math.round(b.pj.s), 'B ' + b.pj.lat.toFixed(1), b.vf.toFixed(1), b.ai.mode + (b.ai.passSide > 0 ? '+' : '-') + (b.ai.dive ? 'D' : ''), 'lw' + b.ai.lw.toFixed(2), 'd' + b.draft.toFixed(2), 'g' + b.thr.toFixed(1) + '/' + b.brk.toFixed(1), 'A ' + a.pj.lat.toFixed(1), a.vf.toFixed(1), 'lw' + a.ai.lw.toFixed(2), 'g' + a.thr.toFixed(1) + '/' + a.brk.toFixed(1), 'vc' + b.ai.vcD + '@' + Math.round(b.ai.vcL), b.ai.etat || ''].join(' '));
    if (gap > 5) { if (++ahead > 180) { pass = i / 60 - 3; break; } } else ahead = 0;
  }
  G.processImpacts = pi; return { pass, hit: +hit.toFixed(1), tail: +tail.toFixed(1), gap: Math.round(gap), TR };
}
function race([d, t, seed, skill, phys, sec, trace]) {
  const JO = []; window.DBG = trace;
  window.__at.setup([d, t, seed, skill, phys]);
  const N = window.NASDES, G = N.Game, live = () => G.cars.filter((c) => !c.absent && !c.gone && !c.out && c !== G.player);
  const M = { cc: 0, hard: 0, wall: 0, off: 0, pass: 0 }, pi = G.processImpacts; const run = new Map(); let prev = null, tG = 0, tR = 0, yel = 0, yT = 0;
  G.processImpacts = function (dt) { for (const ev of Impacts) { if (trace && tG > 0) JO.push(tG.toFixed(1) + ' vn' + ev.vn.toFixed(1) + (ev.b ? ' d' + N.Track.wrapDelta(ev.b.pj.s, ev.a.pj.s).toFixed(1) : ' MUR') + [ev.a, ev.b].map((c) => c ? ' | ' + c.id + (c === G.player ? '*' : '') + ' s' + Math.round(c.pj.s) + ' lat' + c.pj.lat.toFixed(1) + ' v' + c.vf.toFixed(0) + ' ' + (c.ai ? c.ai.mode + (c.ai.passSide > 0 ? '+' : '-') + (c.ai.passTarget ? c.ai.passTarget.id : '') + (c.ai.closeP ? 'C' : '') + (c.ai.sideP ? 'S' : '') + ' b' + (c.ai.bLo || 0).toFixed(1) + '/' + (c.ai.bHi || 0).toFixed(1) + ' l' + c.ai.lat.toFixed(1) + (c.ai.lockT > 0 ? ' LOCK' : '') + (c.ai.errT > 0 ? ' ERR' : '') + (c.ai.wideT > 0 ? ' WIDE' : '') + (c.ai.inc ? ' INC' : '') + (c.ai.block > 0 ? ' BLK' : '') : '') : '').join('')); if (ev.b) { M.cc++; if (ev.vn >= 10) M.hard++; } else M.wall++; } return pi.call(this, dt); };
  for (let i = 0; i < 60 * (sec + 240); i++) {
    G.update(1 / 60); if (G.race.state !== 'green') { if (tG) break; continue; }
    if (G.race.flag !== 'yellow') tG += 1 / 60; if (tG > sec) break;          // secondes de vraie course : ni départ lancé, ni neutralisation
    if (i % 6 === 0) for (const c of live()) if (c.surface >= 2) M.off += 0.1;
    if (G.race.flag === 'yellow') { yel = tG + 15; yT += 1 / 60; }          // neutralisation et 20 s de relance : pas comptées dans le rythme
    const on = tG > 30 && tG > yel; if (on) tR += 1 / 60; for (const c of live()) { const o = run.get(c) || { d: 0, last: c.dist }; if (on) o.d += c.dist - o.last; o.last = c.dist; run.set(c, o); }
    if (i % 60 === 0) { const S = live().filter((c) => !c.pit), o = new Map(S.map((c) => [c, c.dist])); if (prev) for (const x of S) for (const y of S) if (x.id < y.id && prev.has(x) && prev.has(y) && (prev.get(x) - prev.get(y)) * (o.get(x) - o.get(y)) < 0) M.pass++; prev = o; }
  }
  G.processImpacts = pi;
  const v = live().map((c) => run.get(c).d / Math.max(1, tR)).sort((x, y) => y - x), c = live()[0], keep = c.ai.skill; c.ai.skill = 0.6;
  const s1 = Qualy.solo(G, c).t; c.ai.skill = keep;
  return Object.assign(M, { JO, med: 100 * (N.Track.total / v[v.length >> 1] / s1 - 1), first: 100 * (N.Track.total / v[0] / s1 - 1), solo: s1, yT, outs: G.cars.filter((c) => !c.absent && c.out).length });
}
/* D. toi dans le peloton : un pilote humain moyen au milieu de la course. Il roule 4 % moins vite, voit les voitures devant lui mais pas celles à côté ni derrière, freine souvent trop tôt,
   lève parfois le pied en plein virage, et s'écarte un peu de sa ligne. On compte les chocs où une IA lui rentre dedans par l'arrière ou de côté */
function humain([d, t, seed, skill, phys, sec, trace]) {
  Save.quick.last.start = [4, 8, 12][seed % 3];
  window.__at.setup([d, t, seed, skill, phys]);
  const N = window.NASDES, G = N.Game, p = G.player, T = N.Track, M = { tail: [], side: [], moi: [], perdu: 0 }, JO = [], seul = Object.create(G, { cars: { get: () => G.cars.filter((o) => o === p || T.wrapDelta(o.pj.s, p.pj.s) > 2.5) } }); let tG = 0, bang = -9, VO = [], lift = 0, tot = 0, early = 0, r = seed * 7919 + 13;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  p.ctrl = (c, dd) => { c.ai.lapK = 0.96; c.ai.skill = 0.5; c.ai.mode = 'follow'; c.ai.lOff = 0.8 * Math.sin(G.time * 0.7 + seed); const K = G.cars.length; N.AI.control(c, dd, G.race.flag === 'yellow' || G.race.formation || tG < 4 ? G : seul);
    if (tG < 4) return; if (lift <= 0 && rnd() < dd * 0.12) { lift = 0.4 + 0.7 * rnd(); early = rnd() < 0.5 ? 0.5 + 0.5 * rnd() : 0; } if (lift > 0) { lift -= dd; c.thr = 0; c.brk = Math.max(c.brk, early); } };
  /* choc par l'arrière : une IA plus rapide que toi te percute. Pas si tu viens de te jeter devant son nez, ni dans la seconde où tu viens toi-même d'emboutir celle de devant */
  const pi = G.processImpacts;
  G.processImpacts = function (dt) { if (tG > 4) for (const ev of Impacts) if (ev.b && (ev.a === p || ev.b === p)) { const o = ev.a === p ? ev.b : ev.a, ds = T.wrapDelta(p.pj.s, o.pj.s), LL = p.hl + o.hl, k = ds > 0.75 * LL && VO[o.idx] > VO[p.idx] + 1 && tG - bang > 1 ? 'tail' : ds > 0.75 * LL ? 'side' : ds < -0.75 * LL ? 'moi' : 'side'; if (k === 'moi' && ev.vn > 4) bang = tG; M[k].push(+ev.vn.toFixed(1)); if (trace) JO.push('HUM ' + tG.toFixed(1) + ' ' + k + ' vn' + ev.vn.toFixed(1) + ' ds' + ds.toFixed(1) + ' moi s' + Math.round(p.pj.s) + ' lat' + p.pj.lat.toFixed(1) + ' v' + p.vf.toFixed(0) + ' lui ' + o.id + ' lat' + o.pj.lat.toFixed(1) + ' v' + o.vf.toFixed(0) + ' ' + o.ai.mode + o.ai.passSide + (o.ai.closeP ? 'C' : '') + ' l' + o.ai.lat.toFixed(1) + ' b' + o.ai.bLo + '/' + o.ai.bHi + (o.ai.lockT > 0 ? ' LOCK' : '') + (o.ai.errT > 0 ? ' ERR' : '') + (o.ai.ram ? ' EXPRES' : '')); } return pi.call(this, dt); };
  const r0 = []; for (let i = 0; i < 60 * (sec + 240) && tG < sec; i++) { for (const c of G.cars) VO[c.idx] = c.vf; G.update(1 / 60); if (G.race.state !== 'green') { if (tG) break; continue; } if (G.race.flag !== 'yellow') tG += 1 / 60; if (!r0.length && tG > 4) r0.push(p.rank); if (p.out) break; }
  G.processImpacts = pi; return Object.assign(M, { r0: r0[0], r1: p.rank, JO, t: tG });
}
(async () => {
  const br = await L.browser(), { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, phys }, meta: { tuto: 1 } }) } });
  await page.evaluate(([s, f, m]) => { window.__at = { setup: (0, eval)('(' + s + ')') }; if (f) window.__field = +f; if (m) window.__mist = +m; }, [setup.toString(), arg('field', ''), arg('mist', '')]);          // --field= : nombre de voitures ; --mist=0 : sans erreurs de pilotage
  const tailD = []; let nH = 0, won = 0, nD = 0, hard = 0, nR = 0, pl = 0;
  const show = (r) => r.map((x) => { if (TRACE) console.log(x.TR.join('\n')); return x; }).map((x) => (x.pass >= 0 ? x.pass.toFixed(0) + ' s' : 'jamais (' + x.gap + ' m)') + (x.hit ? ' choc ' + x.hit : '')).join(' · ');
  for (const [d, t] of pairs) {
    if (!SKIP.includes('A')) { const r = []; for (const s of duels) r.push(await page.evaluate(duel, [d, t, s, skill, phys, lent, false, TRACE])); nD += r.length; won += r.filter((x) => x.pass >= 0).length; console.log('duel   ' + d + ':' + t + ' · ' + show(r)); }
    if (!SKIP.includes('C')) { const r = []; for (const s of seeds) r.push(await page.evaluate(duel, [d, t, s, skill, phys, lent, true, TRACE])); pl = Math.max(pl, ...r.map((x) => x.tail)); console.log('contre toi ' + d + ':' + t + ' · ' + show(r)); }
    if (!SKIP.includes('D')) {
      const r = []; for (const s of seeds) r.push(await page.evaluate(humain, [d, t, s, skill, phys, +arg('secD', 60), TRACE])); nH += r.length; const all = (k) => r.reduce((x, y) => x.concat(y[k]), []), f = (k) => { const a = all(k); return a.length + ' (plus fort ' + Math.max(0, ...a) + ')'; };
      tailD.push(...all('tail').filter((x) => x >= 8)); if (TRACE) for (const x of r) console.log(x.JO.join('\n'));
      console.log('toi en course ' + d + ':' + t + ' · par l\'arrière ' + f('tail') + ' · de côté ' + f('side') + ' · toi dans lui ' + f('moi') + ' · places ' + r.map((x) => x.r0 + '→' + x.r1).join(' '));
    }
    if (!SKIP.includes('B')) {
      const r = []; for (const s of seeds) r.push(await page.evaluate(race, [d, t, s, skill, phys, sec, TRACE])); if (TRACE) for (const x of r) console.log(x.JO.join('\n')); const m = (k, n) => (r.reduce((x, y) => x + y[k], 0) / r.length).toFixed(n || 0);
      hard += r.reduce((x, y) => x + y.hard, 0); nR += r.length;
      console.log('course ' + d + ':' + t + ' · seule ' + m('solo', 2) + ' s · en course : 1re +' + m('first', 1) + ' %, médiane +' + m('med', 1) + ' % · neutralisé ' + m('yT') + ' s · dépassements ' + m('pass') + ' · chocs ' + m('cc', 1) + ' (forts ' + m('hard', 1) + ') · murs ' + m('wall', 1) + ' · hors piste ' + m('off', 1) + ' s · abandons ' + m('outs', 1));
    }
  }
  const bad = []; if (tailD.length) bad.push('gros chocs par l\'arrière contre toi : ' + tailD.length + ' en ' + nH + ' courses'); if (errs.length) bad.push('erreurs de page : ' + errs[0]); if (nD && won < 0.7 * nD) bad.push('duels gagnés : ' + won + ' sur ' + nD); if (pl >= 10) bad.push('choc fort par l\'arrière contre le joueur : ' + pl); if (nR && hard > nR) bad.push('chocs forts : ' + hard + ' en ' + nR + ' courses');
  console.log(bad.length ? 'ÉCHEC ' + bad.join(' · ') : 'ok    duels gagnés ' + won + '/' + nD + ' · chocs forts ' + hard + ' en ' + nR + ' courses · plus fort choc par l\'arrière contre toi : ' + pl);
  await br.close(); L.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

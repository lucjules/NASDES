'use strict';
/* Banc de l'IA (lot 7 du plan 2027).
   1. Tour lancé, pilote seul en piste : temps au tour selon le niveau des adversaires (25, 50, 75, 100) et le talent du pilote (0,5 et 1),
      comparé au tour optimal calculé (profil de vitesse sur la ligne de course, Line.lapTime, avec la voiture du pilote).
   2. Course : 20 voitures, pilote automatique pour le joueur ; médiane et meilleur des meilleurs tours, contacts entre voitures (dont ≥ 10 m/s),
      chocs contre un mur, temps hors piste, dépassements (paires de voitures dont l'ordre s'inverse, relevé chaque seconde),
      « trains » (voitures-secondes dans une file d'au moins 4 voitures à moins d'une seconde l'une de l'autre),
      corrélation de rang entre le talent et le classement final, erreurs de pilotage.
   3. Même graine : chaque course jouée deux fois, ordre et distances comparés.
   Mesure aussi une ancienne version (OVALIA_ROOT=dossier) : les colonnes qui demandent la ligne de course y restent vides.
   Usage : node tools/harness/ai-bench.js [--pairs=gt:road,kart:kart2,stock:inter] [--sec=150] [--phys=0] [--levels=25,50,75,100] [--skip=solo,race,det] [--out=fichier] */
const L = require('./lib.js');
const fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const pairs = arg('pairs', 'gt:road,kart:kart2,stock:inter,gp:riviera,stock:roval').split(',').map((x) => x.split(':'));
const P2 = arg('phys2', '');          // --phys2=0 : coupe la physique v2 (pour mesurer sa part)
const seeds = arg('seeds', '777').split(',').map(Number);          // plusieurs graines : moyennes (une seule course varie beaucoup)
const sec = +arg('sec', 150), phys = +arg('phys', 0), levels = arg('levels', '25,50,75,100').split(',').map(Number), skip = arg('skip', '').split(','), outF = arg('out', '');
let OUT = '';
const say = (s) => { console.log(s); OUT += s + '\n'; if (outF) fs.writeFileSync(outF, OUT); };
const STORE = { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) };

/* tour lancé d'un pilote seul : comme Qualy.reference, mais niveau et talent choisis ; les autres voitures sont retirées de la piste */
function solo([d, t, sk, skill, phys]) {
  const N = window.NASDES, G = N.Game, AI = N.AI; N.setPhysMode(phys); G.profile.opt.phys = phys;
  G.raceDiscId = d; G.trackOverride = t; G.player._autoOn = false; G.startRace(4242);
  const dk = N.diffFromSkill(sk); N.Diff.pace = dk.pace; N.Diff.mist = 0; if ('line' in dk) N.Diff.line = dk.line;
  const c = G.cars[1]; for (const o of G.cars) if (o !== c) { o.gone = true; o.place(o.pj.s, 0); }
  c.gone = false; c.capV = 0; c.resetDamage(); AI.make(c, N.Game.rng, 0, false); c.ai.skill = skill; c.ai.aggr = 0.5; c.ai.react = 0; c.fuel = N.FUEL.tank * 0.5;
  if (typeof Line !== 'undefined') c.ai.lineK = Math.min(1, 0.72 + 0.28 * skill);
  const s0 = N.Track.wrap(-N.Track.total * 0.35), f = N.Track.frame(s0, {}); c.place(s0, 0); c.dist = s0 - N.Track.total; c.prevS = c.pj.s;
  const v0 = c.P.vMax * 0.6; c.vx = Math.sin(f.th) * v0; c.vz = Math.cos(f.th) * v0;
  const R = G.race; R.state = 'green'; R.t = 999; R.greenTime = G.time - 100; R.rsT = 0; R.flag = 'green';
  let t0 = -1, t1 = -1, tt = 0, off = 0; const h = 1 / 120;
  for (let i = 0; i < 120 * 400 && c.dist < 2 * N.Track.total; i++) {
    if (i % 4 === 0) AI.control(c, h * 4, G);
    N.stepCar(c, h); c.dist += N.Track.wrapDelta(c.pj.s, c.prevS); c.prevS = c.pj.s; tt += h; if (c.surface >= 2 && c.dist >= 0) off += h;          // hors piste compté sur les 2 tours lancés, pas pendant l'élan
    if (t0 < 0 && c.dist >= 0) t0 = tt; if (t1 < 0 && c.dist >= N.Track.total) t1 = tt;
  }
  const lap = t1 > 0 && t0 >= 0 ? t1 - t0 : NaN;
  let opt = NaN;
  if (typeof Line !== 'undefined') { const p = N.carPerf(c), a = c.P.aero || 0, g = AI.gripOf(c) / (a ? aeroF(a, c.vf) : 1); opt = Line.lapTime({ vMax: p.vMax, accel: p.accel, brake: p.brake, grip: g, aero: a }, 'line', 1); }          // adhérence sans l'appui du moment : lapTime l'applique à chaque vitesse
  return { lap, opt, off: +(off / 2).toFixed(1), aero: c.P.aero || 0 };
}

/* une course : relevés chaque seconde */
function race([d, t, sec, phys, seed, p2]) {
  const N = window.NASDES, G = N.Game, AI = N.AI; N.setPhysMode(phys); G.profile.opt.phys = phys; if (p2 === '0' && typeof Phys2 !== 'undefined') Phys2.K.on = false;
  G.raceDiscId = d; G.trackOverride = t; G.player._autoOn = false; G.startRace(seed);
  AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, dd) => AI.control(c, dd, G);
  const M = { cc: 0, ccHard: 0, wall: 0, off: 0, passes: 0, train: 0, err: null };
  const pi = G.processImpacts; G.processImpacts = function (dt) { for (const ev of Impacts) { if (ev.b) { M.cc++; if (ev.vn >= 10) M.ccHard++; } else M.wall++; } return pi.call(this, dt); };
  const live = () => G.cars.filter((c) => !c.absent && !c.gone && !c.out);
  let prev = null; const dt = 1 / 60;
  try {
    for (let i = 0; i < Math.round(sec / dt); i++) {
      G.update(dt); if (G.race.state === 'qualy' && G.qresOpen) Qualy.go(G);
      const green = G.race.state === 'green';
      if (i % 6 === 0 && green) for (const c of G.cars) if (!c.absent && !c.gone && c.surface >= 2) M.off += 0.1;
      if (i % 60 === 0 && green && G.race.flag !== 'yellow') {
        const L2 = live().filter((c) => !c.pit), ord = new Map(L2.map((c) => [c.id, c.dist]));
        if (prev) for (const a of L2) for (const b of L2) if (a.id < b.id && prev.has(a.id) && prev.has(b.id) && Math.sign(prev.get(a.id) - prev.get(b.id)) * Math.sign(ord.get(a.id) - ord.get(b.id)) < 0) M.passes++;
        prev = ord;
        const S = L2.slice().sort((a, b) => b.dist - a.dist); let run = 1;
        for (let k = 1; k <= S.length; k++) {
          const near = k < S.length && (S[k - 1].dist - S[k].dist) / Math.max(10, Math.hypot(S[k].vx, S[k].vz)) < 1.0;
          if (near) run++; else { if (run >= 4) M.train += run; run = 1; }
        }
      }
    }
  } catch (e) { M.err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
  G.processImpacts = pi;
  const fin = G.cars.filter((c) => !c.absent && c.ai && c !== G.player).sort((a, b) => b.dist - a.dist);
  // corrélation de rang (Spearman) entre le talent et la place
  const n = fin.length, rs = fin.map((c, i) => [c.ai.skill, i]); const bySkill = rs.slice().sort((a, b) => b[0] - a[0]); const rk = new Map(bySkill.map((x, i) => [x, i]));
  let d2 = 0; for (const x of rs) d2 += (x[1] - rk.get(x)) ** 2; const rho = n > 2 ? 1 - 6 * d2 / (n * (n * n - 1)) : NaN;
  const bl = G.cars.filter((c) => !c.absent && isFinite(c.bestLap)).map((c) => c.bestLap).sort((a, b) => a - b);
  return { M, rho: +rho.toFixed(2), med: bl.length ? +bl[bl.length >> 1].toFixed(2) : NaN, best: bl.length ? +bl[0].toFixed(2) : NaN, mist: G.stats.mistakes, mk: G.stats.mk || {}, ais: G.stats.ai || {}, order: fin.map((c) => c.id).join(','), dist: fin.map((c) => Math.round(c.dist)).join(','), laps: G.player.lapNo };
}

(async () => {
  const br = await L.browser(); const t0 = Date.now();
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1', { storage: STORE });
  say('Banc de l\'IA · mode physique ' + phys + ' · ' + (process.env.OVALIA_ROOT || 'copie de travail'));
  if (!skip.includes('solo')) {
    say('1. Tour lancé seul (temps · écart à l\'optimal calculé · secondes hors piste par tour, moyenne des 2 tours après l\'élan)');
    for (const [d, t] of pairs) {
      const row = [];
      for (const sk of levels) for (const skill of [1, 0.5]) {
        const r = await page.evaluate(solo, [d, t, sk, skill, phys]);
        row.push('niv ' + sk + ' talent ' + skill + ' : ' + (isFinite(r.lap) ? r.lap.toFixed(2) : '—') + (isFinite(r.opt) ? ' (' + (100 * (r.lap / r.opt - 1)).toFixed(1) + ' % de ' + r.opt.toFixed(2) + ')' : '') + (r.off ? ' hors ' + r.off : ''));
      }
      say('  ' + d + ':' + t + '\n    ' + row.join('\n    '));
    }
  }
  if (!skip.includes('race')) {
    say('2. Course de ' + sec + ' s (graines ' + seeds.join(', ') + ' : moyennes par course)');
    say('  | course | méd. meilleurs tours | meilleur | contacts (≥10 m/s) | murs | hors piste (s) | dépassements | trains (voit.-s) | talent/place ρ | erreurs | tours |');
    say('  |---|---|---|---|---|---|---|---|---|---|---|');
    const tot = { cc: 0, ccHard: 0, wall: 0, off: 0, passes: 0, train: 0, rho: 0, mist: 0, n: 0 }, BH = [], RH = [];
    for (const [d, t] of pairs) {
      const A = { med: 0, best: 0, cc: 0, ccHard: 0, wall: 0, off: 0, passes: 0, train: 0, rho: 0, mist: 0, laps: 0, err: '' }, B = {}, rhos = []; let n = 0;
      for (const sd of seeds) {
        const r = await page.evaluate(race, [d, t, sec, phys, sd, P2]); n++;
        A.med += r.med; A.best += r.best; A.cc += r.M.cc; A.ccHard += r.M.ccHard; A.wall += r.M.wall; A.off += r.M.off; A.passes += r.M.passes; A.train += r.M.train; A.rho += r.rho; rhos.push(r.rho.toFixed(2)); A.mist += r.mist; A.laps += r.laps; if (r.M.err) A.err = r.M.err;
        for (const [k, v] of Object.entries(Object.assign({}, r.mk, r.ais))) B[k] = (B[k] || 0) + v;
      }
      BH.push([d + ':' + t, B, n]); RH.push(d + ':' + t + ' ' + (A.rho / n).toFixed(3) + ' (' + rhos.join(' ') + ')');
      const f = (x, k) => (x / n).toFixed(k);
      say('  | ' + d + ':' + t + ' | ' + f(A.med, 2) + ' | ' + f(A.best, 2) + ' | ' + f(A.cc, 1) + ' (' + f(A.ccHard, 1) + ') | ' + f(A.wall, 1) + ' | ' + f(A.off, 0) + ' | ' + f(A.passes, 0) + ' | ' + f(A.train, 0) + ' | ' + f(A.rho, 2) + ' | ' + f(A.mist, 1) + ' | ' + f(A.laps, 1) + (A.err ? ' | ERREUR ' + A.err : '') + ' |');
      for (const k of ['cc', 'ccHard', 'wall', 'off', 'passes', 'train', 'rho', 'mist']) tot[k] += A[k] / n; tot.n++;
    }
    say('  | **moyenne** | | | ' + (tot.cc / tot.n).toFixed(1) + ' (' + (tot.ccHard / tot.n).toFixed(1) + ') | ' + (tot.wall / tot.n).toFixed(1) + ' | ' + (tot.off / tot.n).toFixed(0) + ' | ' + (tot.passes / tot.n).toFixed(0) + ' | ' + (tot.train / tot.n).toFixed(0) + ' | ' + (tot.rho / tot.n).toFixed(2) + ' | ' + (tot.mist / tot.n).toFixed(1) + ' | |');
    /* refonte R13 : comportements relevés par l'IA pendant ces courses (moyennes par course) */
    say('  Comportements (moyennes par course) :');
    say('  | course | blocages de roue | freinages trop tardifs | sorties larges | tête-à-queue | plongeons | croisements | défenses (dont intérieur) | lever de pied (s) |');
    say('  |---|---|---|---|---|---|---|---|---|');
    for (const [nm, B, n] of BH) { const g = (k, d) => ((B[k] || 0) / n).toFixed(d || 1); say('  | ' + nm + ' | ' + g('lock') + ' | ' + g('late') + ' | ' + g('wide') + ' | ' + g('spin') + ' | ' + g('dive') + ' | ' + g('xo') + ' | ' + g('block') + ' (' + g('blockIn') + ') | ' + g('coast', 0) + ' |'); }
    say('  ρ talent/place, moyenne exacte (graine par graine) : ' + RH.join(' · '));
  }
  if (!skip.includes('det')) {
    say('3. Même graine, deux fois (60 s)');
    let same = 0, diff = 0;
    for (const [d, t] of pairs) {
      const a = await page.evaluate(race, [d, t, 60, phys, 99]), b = await page.evaluate(race, [d, t, 60, phys, 99]);
      const ok = a.order === b.order && a.dist === b.dist; ok ? same++ : diff++;
      say('  ' + d + ':' + t + ' : ' + (ok ? 'identiques' : 'DIFFÉRENTES'));
    }
    say('  ' + same + ' identiques, ' + diff + ' différentes');
  }
  say('Erreurs de page : ' + errs.length + (errs.length ? ' · ' + errs.slice(0, 3).join(' / ') : '') + ' · ' + Math.round((Date.now() - t0) / 1000) + ' s');
  await br.close(); L.close();
})();

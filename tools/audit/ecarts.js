#!/usr/bin/env node
'use strict';
/* Banc du lot A4 de l'audit 8 : écarts réalistes en qualifications, IA qui roulent pendant la séance.
   Usage : node tools/audit/ecarts.js [--skip=A,B,C,D] [--root=dossier du jeu]
   Vérifie :
   A. tour seul en piste (Qualy.solo) de chaque IA, course rapide et carrière, sur 5 séries : de la pole au dernier, au plus 2,2 % en
      Grand Prix en course rapide (1,5 à 2 % visés), 3 % en carrière (première saison : beaucoup de débutants), 3,5 % partout ;
   B. même voiture pour deux coéquipiers (carrière) : vitesse de pointe et adhérence identiques à talent égal, et le meilleur pilote
      devant dans au moins 3 duels sur 4 ; le talent 1 garde le rythme du tour de référence (± 0,5 %) ;
   C. séance de Grand Prix (Q1 · Q2 · Q3) avec les IA en piste : aucune erreur, aucun choc avec toi, au moins 80 % des sorties faites en
      piste, toutes les voitures classées, de la pole au 18e sur 20 au plus 2,5 % (au dernier 5,5 % : un tour gâché arrive), tours en
      piste à moins de 2 % de leur tour seul (médiane) ;
      après la séance : carburant, pneus et place des IA rendus, et le hasard de la course le même quelle que soit la durée de la séance ;
   D. la voiture qui sert au tour de référence garde son pilote (avant : elle prenait celui du tour de référence, talent 1, pour la
      course) ; séances simulées du week-end (carrière) : temps tirés des tours seuls en piste, pole-dernier au plus 3,5 %.
   Sortie 1 si un contrôle échoue. */
const path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const ROOT = arg('root', path.join(__dirname, '..', '..')), SKIP = arg('skip', '').split(',');
const L = require(path.join(ROOT, 'tools', 'harness', 'lib.js'));
const fails = [], ok = (c, msg) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + msg); if (!c) fails.push(msg); };
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, phys: 0, qualy: 1, qualyFmt: 3 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) };
const PAIRS = [['gp', 'roads'], ['gt', 'road'], ['kart', 'kart2'], ['indy', 'inter'], ['stock', 'inter']];

(async () => {
  const br = await L.browser();
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: SAVE, timeout: 90000 });
  await page.evaluate(() => {
    window.__e = {
      go(disc, tid, mode) {
        const G = NASDES.Game;
        if (mode === 'career') { const c0 = Career.start(1, 2031, { cat: disc, skill: 50, seasonLen: 0, raceLen: 0 }); G.root.career = c0; G.linkCareer(); G.enterHub(); G.raceDiscId = disc; G.startRace(G.raceSeed()); }
        else { G.setMode('quick'); G.raceDiscId = disc; G.trackOverride = tid; G.startRace(7); }
        G.race.state = 'menu'; return G;
      },
      auto() {
        const G = NASDES.Game, p = G.player; if (!this.pc0) this.pc0 = G.playerCtrl; AI.make(p, mulberry32(9), 0, false); p.ai.skill = 1; p.ai.lineK = 1; p.ai.lOff = 0; p.ai.skT = 1; p.ai.react = 0;
        p.ctrl = (c, d) => { const R = G.race, k = [R.state, R.t, R.greenTime]; R.state = 'green'; R.t = 999; R.greenTime = G.time - 100; try { AI.control(c, d, G); } finally { [R.state, R.t, R.greenTime] = k; } };
        G.playerCtrl = p.ctrl;
      }
    };
  });

  /* A. écarts au tour seul en piste */
  if (!SKIP.includes('A')) {
    console.log('A. Tour seul en piste : de la pole au dernier');
    for (const [disc, tid] of PAIRS) for (const mode of ['quick', 'career']) {
      const r = await page.evaluate(([disc, tid, mode]) => {
        const G = window.__e.go(disc, tid, mode), ai = G.cars.filter((c) => !c.absent && c !== G.player);
        const t = ai.map((c) => Qualy.solo(G, c).t).sort((a, b) => a - b);
        return { track: Track.id, n: t.length, best: t[0], last: t[t.length - 1], spread: 100 * (t[t.length - 1] / t[0] - 1) };
      }, [disc, tid, mode]);
      const lim = disc === 'gp' && mode === 'quick' ? 2.2 : mode === 'career' && disc === 'gp' ? 3 : 3.5;
      ok(r.spread <= lim && r.spread > 0.2, disc + ' · ' + r.track + ' · ' + (mode === 'quick' ? 'course rapide' : 'carrière') + ' : ' + r.n + ' IA, ' + r.best.toFixed(2) + ' → ' + r.last.toFixed(2) + ' s, ' + r.spread.toFixed(2) + ' % (au plus ' + lim + ' %)');
    }
  }

  /* B. coéquipiers : même voiture ; le talent 1 au rythme de la référence */
  if (!SKIP.includes('B')) {
    console.log('B. Coéquipiers et talent 1');
    const r = await page.evaluate(() => {
      const G = window.__e.go('gp', 'roads', 'career'), by = new Map();
      for (const c of G.cars) if (!c.absent && c !== G.player && c.tm != null) { if (!by.has(c.tm)) by.set(c.tm, []); by.get(c.tm).push(c); }
      let duels = 0, won = 0, carDiff = 0, teamDiff = 0; const vs = [];
      for (const cs of by.values()) {
        if (cs.length !== 2) continue; const [a, b] = cs; vs.push(a.P.vMax);
        carDiff = Math.max(carDiff, Math.abs(a.P.vMax / b.P.vMax - 1), Math.abs(a.P.grip / b.P.grip - 1));          // seule la petite part du pilote (AI.make : 0,15 × 3 m/s du moins bon au meilleur)
        if (Math.abs(a.ai.skill - b.ai.skill) < 0.15) continue;
        duels++; const fa = Qualy.solo(G, a).t, fb = Qualy.solo(G, b).t; if ((a.ai.skill > b.ai.skill) === (fa < fb)) won++;
      }
      const ref = Qualy.reference(G), c = G.cars.find((x) => !x.absent && x !== G.player), keep = c.ai, P0 = Object.assign({}, c.P), P1 = Object.assign({}, G.cars[1].P);
      Object.assign(c.P, P1); c.ai = Object.assign({}, keep, { skill: 1 }); Qualy.soloMemo = {}; const t1 = Qualy.solo(G, c).t; c.ai = keep; Object.assign(c.P, P0);
      teamDiff = vs.length ? Math.max(...vs) / Math.min(...vs) - 1 : 0;
      return { duels, won, carDiff, teamDiff, ref, t1 };
    });
    ok(r.carDiff < 0.007 && r.teamDiff > 2 * r.carDiff, 'même voiture pour les deux coéquipiers : au plus ' + (100 * r.carDiff).toFixed(2) + ' % d\'écart (la part du pilote), contre ' + (100 * r.teamDiff).toFixed(2) + ' % entre écuries');
    ok(r.duels >= 4 && r.won >= 0.75 * r.duels, 'le meilleur pilote devant son coéquipier : ' + r.won + ' duels sur ' + r.duels);
    ok(Math.abs(r.t1 / r.ref - 1) < 0.005, 'talent 1 dans la voiture de référence : ' + r.t1.toFixed(2) + ' s pour ' + r.ref.toFixed(2) + ' s');
  }

  /* C. séance de Grand Prix avec les IA en piste */
  if (!SKIP.includes('C')) {
    console.log('C. Séance de Grand Prix, IA en piste');
    const r = await page.evaluate(() => {
      const G = NASDES.Game; if (G.qresOpen) Qualy.go(G);
      G.setMode('quick'); G.raceDiscId = 'gp'; G.trackOverride = null; G.profile.opt.qualy = 1; G.startRace(3); if (G.race.state !== 'qualy') G.beginRace();
      if (G.race.state !== 'qualy') return { err: 'pas de qualifications : ' + G.race.state };
      window.__e.auto();
      const keep = G.cars.filter((c) => c !== G.player && c.ai && !c.absent).map((c) => ({ c, fuel: c.fuel, tire: c.tire })), out = { runs: 0, phys: 0, miss: 0, laps: [], errs: [], imp: 0, vis: 0, code: G.qualy.code };
      let seg = -1, last = null;
      const imp = () => { for (const ev of Impacts) if (ev.b && (ev.a === G.player || ev.b === G.player)) out.imp++; };
      for (let i = 0; i < 60 * 900; i++) {
        const Q = G.qualy; if (!Q || Q.phase === 'over' || G.qresOpen) break;
        const fin = () => { for (const [c, o] of last) { out.runs++; if (o.went) out.phys++; if (o.miss) out.miss++; if (o.best && o.n > 0) out.laps.push(o.best.t / Qualy.solo(G, c).t - 1); } last = null; };
        if (last && (!Q.runs || Q.seg !== seg)) fin();          // la partie vient de se fermer
        if (Q.runs) {
          if (!last) { seg = Q.seg; last = new Map(); }
          let v = 0; for (const [c, r] of Q.runs) { if (!c.gone) v++; const o = last.get(c) || { went: false }; o.went = o.went || (r.ph !== 'wait' && !r.miss); o.miss = !!r.miss; o.n = r.n; o.best = Q.best.get(c); last.set(c, o); }
          out.vis = Math.max(out.vis, v);
        }
        try { G.update(1 / 60); imp(); } catch (e) { out.errs.push(String(e.stack).split('\n').slice(0, 3).join(' | ')); break; }
        if (G.qualy && G.qualy.phase === 'break') Qualy.cont(G);
      }
      if (last) { for (const [c, o] of last) { out.runs++; if (o.went) out.phys++; if (o.miss) out.miss++; if (o.best && o.n > 0) out.laps.push(o.best.t / Qualy.solo(G, c).t - 1); } last = null; }
      const rows = G.qualyRes || [], ts = rows.map((x) => x.t).filter((t) => isFinite(t)).sort((a, b) => a - b);
      out.tail = rows.slice(-3).map((x) => { const c = G.cars[x.id]; return '#' + x.num + ' ' + (isFinite(x.t) ? x.t.toFixed(2) : '—') + (c && c !== G.player ? ' (seul ' + Qualy.solo(G, c).t.toFixed(2) + ')' : ''); }).join(', ');
      out.k90 = Math.max(1, Math.round(0.9 * ts.length)); out.p90 = ts.length ? 100 * (ts[out.k90 - 1] / ts[0] - 1) : 99;
      out.n = rows.length; out.nT = ts.length; out.field = G.cars.filter((c) => !c.absent).length; out.spread = ts.length ? 100 * (ts[ts.length - 1] / ts[0] - 1) : 99;
      out.restored = keep.every((k) => k.c.fuel === k.fuel && k.c.tire === k.tire && !k.c.gone && k.c.group.visible && Math.abs(k.c.dist) < 200);
      G.playerCtrl = window.__e.pc0; G.player.ctrl = G.playerCtrl;
      out.laps.sort((a, b) => a - b); out.med = out.laps.length ? out.laps[Math.floor(out.laps.length / 2)] : 1;
      return out;
    });
    if (r.err) ok(false, r.err);
    else {
      ok(!r.errs.length, 'séance ' + r.code + ' sans erreur' + (r.errs.length ? ' : ' + r.errs[0] : ''));
      ok(r.imp === 0, 'aucun choc avec toi (' + r.imp + ')');
      ok(r.runs > 0 && r.phys >= 0.8 * r.runs, 'sorties faites en piste : ' + r.phys + ' sur ' + r.runs + ' (sans place : ' + r.miss + ') · jusqu\'à ' + r.vis + ' IA en piste en même temps');
      ok(r.n === r.field && r.nT === r.field, 'toutes les voitures classées, avec un temps : ' + r.nT + ' sur ' + r.field);
      ok(r.p90 <= 2.5 && r.spread <= 5.5, 'de la pole au ' + r.k90 + 'e : ' + r.p90.toFixed(2) + ' % (au plus 2,5 %) · au dernier : ' + r.spread.toFixed(2) + ' % (au plus 5,5 % : un tour gâché) · les trois derniers : ' + r.tail);
      ok(r.med < 0.02, 'tours en piste : médiane ' + (100 * r.med).toFixed(2) + ' % au-dessus du tour seul (au plus 2 %)');
      ok(r.restored, 'après la séance : carburant, pneus et place des IA rendus');
    }
    /* le hasard de la course ne dépend pas de la séance : pendant la séance, il n'est jamais tiré (la séance a le sien), quelle que
       soit sa durée ; à la fin, la course le retrouve */
    const rngUse = (drive) => page.evaluate((drive) => {
      const G = NASDES.Game; if (G.qresOpen) Qualy.go(G);
      G.setMode('quick'); G.raceDiscId = 'gp'; G.trackOverride = null; G.profile.opt.qualy = 1; G.startRace(5); if (G.race.state !== 'qualy') G.beginRace();
      const Q = G.qualy, r0 = Q.rng0; let n = 0; Q.rng0 = () => { n++; return r0(); };
      window.__e.auto(); for (let i = 0; i < 60 * drive && G.qualy && G.qualy.phase !== 'over'; i++) G.update(1 / 60);
      const during = n;
      for (let k = 0; k < 12 && G.qualy && G.qualy.phase !== 'over'; k++) Qualy.skip(G);          // la suite passée : chaque partie se ferme, la séance aussi
      G.playerCtrl = window.__e.pc0; G.player.ctrl = G.playerCtrl;
      return { during, back: G.rng === Q.rng0, over: !G.qualy || G.qualy.phase === 'over' };
    }, drive);
    for (const d of [60, 130]) { const u = await rngUse(d); ok(u.during === 0 && u.back && u.over, 'hasard de la course : ' + u.during + ' tirage pendant ' + d + ' s de séance, rendu à la fin : ' + (u.back ? 'oui' : 'non')); }
  }

  /* D. voiture du tour de référence ; séances simulées du week-end */
  if (!SKIP.includes('D')) {
    console.log('D. Tour de référence et séances simulées');
    const r = await page.evaluate(() => {
      const G = window.__e.go('gp', 'roads', 'career'), c = G.cars[1], a = c.ai, sk = a.skill;
      Qualy.ref = {}; Qualy.reference(G);
      const same = c.ai === a && c.ai.skill === sk;
      const F = Weekend.fieldOf(G), q = Weekend.simQualy('ko', F, Qualy.reference(G), mulberry32(4)), ts = q.map((o) => o.t).filter((t) => isFinite(t)).sort((x, y) => x - y);
      const solo = F.filter((f) => f.car !== G.player).map((f) => Qualy.solo(G, f.car).t).sort((x, y) => x - y);
      return { same, sk, n: ts.length, field: F.length, spread: 100 * (ts[ts.length - 1] / ts[0] - 1), soloBest: solo[0], best: ts[0] };
    });
    ok(r.same, 'la voiture n°1 garde son pilote après le tour de référence (talent ' + r.sk.toFixed(2) + ')');
    ok(r.n === r.field && r.spread <= 3.5, 'qualifications simulées : ' + r.n + ' temps, de la pole au dernier ' + r.spread.toFixed(2) + ' % (au plus 3,5 %)');
    ok(Math.abs(r.best / r.soloBest - 1) < 0.01, 'pole simulée ' + r.best.toFixed(2) + ' s, meilleur tour seul ' + r.soloBest.toFixed(2) + ' s');
  }

  if (errs.length) ok(false, 'erreurs de page : ' + errs.slice(0, 3).join(' / '));
  console.log(fails.length ? fails.length + ' échec(s)' : 'TOUT PASSE');
  process.exit(fails.length ? 1 : 0);
})();

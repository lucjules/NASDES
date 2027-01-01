'use strict';
/* Banc du week-end (refonte R4) : le format réel de chaque série (js/15zze-weekend.js).
   A. Tableau des formats, sans 3D : pour chacune des 22 disciplines, un week-end simulé (Weekend.simulate, 22 voitures, plusieurs
      graines, manche normale et manche sprint) ; les points de chaque voiture sont recomptés avec les barèmes de RÉFÉRENCE écrits
      ci-dessous (indépendants du jeu) ; seuils de l'élimination Q1/Q2/Q3, deux manches de l'ovale, manches de sprint (une sur quatre,
      jamais la dernière), abandons classés ou non, programme attendu de chaque série.
   B. Week-end joué en pilote automatique, une carrière par catégorie (22) : essais (1 tour), qualifications au format de la série,
      course sprint quand la manche en a une, course (raccourcie) ; aucune erreur ; points du championnat = barème de la série
      (abandons, manches, freestyle) ; la manche n'avance qu'après la course principale. En plus, la Formule régionale en course
      rapide avec le format de qualifications « de la série ».
   C. Week-end simulé depuis le QG (boutons « Simuler ») pour les 22 catégories : chaque séance, puis la course (écran de résultats) ;
      points conformes ; état du week-end gardé après un rechargement de la sauvegarde.
   D. Règles : pénalité de grille (moteur cassé → 5 places à la manche suivante), parc fermé (réglages bloqués après les qualifications).
   Usage : node tools/harness/weekend.js [--skip=A,B,C,D] [--cats=gp,stock] [--out=journal.txt] */
const fs = require('fs');
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const SKIP = arg('skip', '').split(','), ONLY = arg('cats', ''), OUT = arg('out', '');
const SAVE0 = { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) };
let fails = 0; const log = []; const say = (m) => { console.log(m); log.push(m); }; const fail = (m) => { fails++; say('  ÉCHEC : ' + m); };

/* barèmes de référence (règlements réels, 2025) : le banc ne lit pas ceux du jeu */
const seq = (a, n) => { const o = []; for (let i = 0; i < n; i++) o.push(Math.max(1, a - i)); return o; };
const REF = {
  gp: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], sprint8: [8, 7, 6, 5, 4, 3, 2, 1], freg: [10, 8, 6, 5, 4, 3, 2, 1], cup: [40].concat(seq(35, 39)), stage: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
  indy: [50, 40, 35, 32, 30, 28, 26, 24, 22, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5], kart: [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
  dirt: [60, 56, 52, 49, 46, 43, 40, 38, 36, 34, 32, 30, 28, 26, 24, 22, 20, 18, 16, 14, 12, 10], rx: [30, 24, 20, 16, 13, 10, 8, 6, 4, 2],
  drift: [100, 88, 76, 76, 64, 64, 64, 64, 48, 48, 48, 48, 48, 48, 48, 48], derby: [30, 25, 21, 18, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1], monster: [20, 18, 16, 14, 12, 10, 8, 6, 4, 2], heavy: [20, 15, 12, 10, 8, 6, 4, 3, 2, 1]
};
/* série → barème de course, barème du sprint, abandons classés, manches, programme attendu (manche normale) */
const SPEC = {
  gp: ['gp', 'sprint8', 0, 0, 'q:ko race'], freg: ['gp', 'freg', 0, 0, 'q:ko sprint race'], fesp: ['gp', 'freg', 0, 0, 'q:time sprint race'], fe: ['gp', null, 0, 0, 'q:grp race'],          // groupes puis duels (A8)
  gt: ['gp', 'gp', 0, 0, 'q:hp race'],
  proto: ['gp', null, 0, 0, 'q:hp race'], hyper: ['gp', 'gp', 0, 0, 'q:hp race'], indy: ['indy', 'sprint8', 1, 0, 'q:fast race'],
  stock: ['cup', null, 1, 1, 'q:two race'], truck: ['cup', null, 1, 1, 'q:two race'], retro: ['cup', null, 1, 0, 'q:two race'] /* R14 : pas de manches pour les anciennes */, late: ['cup', null, 1, 0, 'q:two heats race'],
  legends: ['cup', null, 1, 0, 'heats race'], kart: ['kart', null, 0, 0, 'q:time heats prefinal race'], mower: ['kart', null, 0, 0, 'heats race'],
  dirt: ['dirt', null, 1, 0, 'q:two heats lcq race'], sprint: ['dirt', null, 1, 0, 'q:two heats lcq race'], midget: ['dirt', null, 1, 0, 'q:two heats lcq race'], smod: ['dirt', null, 1, 0, 'heats lcq race'],
  rx: ['rx', null, 0, 0, 'heats prefinal race'], drift: ['drift', null, 0, 0, 'dq duels'], derby: ['derby', null, 1, 0, 'survival race'], monster: ['monster', null, 0, 0, 'heats race freestyle'],
  tour: ['kart', 'kart', 0, 0, 'q:ko sprint race'], heavy: ['heavy', 'stage', 0, 0, 'q:ko sprint race']
};
const ALWAYS = ['freg', 'fesp', 'tour', 'heavy'];          // deux courses à chaque week-end
const CAT2DISC = { mod: 'dirt', endu: 'proto' };
const refPts = (disc, kind, rank, out) => { const s = SPEC[disc], tab = REF[kind === 'sprint' ? s[1] : s[0]]; if (!rank) return 0; if (out && !s[2]) return 0; return tab[rank - 1] || 0; };

/* ---------- A. tableau des formats ---------- */
async function partA(br) {
  say('A. Tableau des formats (25 disciplines, week-ends simulés)');
  const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
  const r = await page.evaluate(() => {
    const out = {}, discs = Object.keys(Weekend.FORMATS);
    const field = (n, seed) => { const rng = mulberry32(seed); const a = []; for (let i = 0; i < n; i++) a.push({ id: i, sk: 0.35 + 0.6 * rng(), pace: 1, aggr: rng() }); return a; };
    for (const d of discs) {
      const runs = [];
      for (const [seed, round] of [[1, 0], [2, 2], [3, 5], [4, 6], [5, 2]]) {
        const w = Weekend.simulate(d, field(22, seed * 31), { seed, round, nRounds: 12, ref: 60, laps: 20 });
        runs.push({ round, prog: Weekend.program(d, round, 12).map((s) => s.k + (s.f ? ':' + s.f : '')).join(' '), pts: [...w.pts.entries()], stage: [...w.stagePts.entries()],
          race: w.race ? w.race.map((o) => [o.c.id, o.pos, !!o.out]) : [], sprint: w.sprint ? w.sprint.map((o) => [o.c.id, o.pos, !!o.out]) : [],
          free: w.freestyle ? w.freestyle.map((c) => c.id) : [], fl: w.fl == null ? -1 : w.fl, q: (w.sessions.find((s) => s.k === 'q') || {}).order ? w.sessions.find((s) => s.k === 'q').order.length : 0 });
      }
      out[d] = runs;
    }
    out._cut = [16, 20, 22, 24, 26, 30].map((n) => [n, Weekend.cutoffs(n)]);
    out._sprintRounds = ['gp', 'gt', 'hyper', 'indy', 'stock'].map((c) => [c, [...Array(12).keys()].filter((k) => Weekend.isSprint(c, k, 12))]);
    const two = Weekend.simQualy('two', field(22, 9), 60, mulberry32(5)); out._two = two.length;
    return out;
  });
  for (const d of Object.keys(SPEC)) {
    const runs = r[d]; if (!runs) { fail(d + ' : format absent'); continue; }
    let nCheck = 0;
    for (const x of runs) {
      const sprintWk = !!x.sprint.length && x.round % 4 === 2 && !ALWAYS.includes(d);
      if (!sprintWk && x.prog !== SPEC[d][4] && !ALWAYS.includes(d)) fail(d + ' · manche ' + x.round + ' : programme « ' + x.prog + ' » (attendu « ' + SPEC[d][4] + ' »)');
      if (ALWAYS.includes(d) && x.prog !== SPEC[d][4]) fail(d + ' : programme « ' + x.prog + ' »');
      const exp = new Map();
      const add = (id, p) => { if (p) exp.set(id, (exp.get(id) || 0) + p); };
      for (const [id, pos, out] of x.race) add(id, refPts(d, 'race', pos, out));
      for (const [id, pos, out] of x.sprint) add(id, refPts(d, 'sprint', pos, out));
      for (const [id, p] of x.stage) add(id, p);
      x.free.slice(0, 10).forEach((id, i) => add(id, REF.monster[i] / 2));
      if (x.fl >= 0) add(x.fl, 1);          // volet E : point du meilleur tour (monoplaces et endurance, dans les points)
      const got = new Map(x.pts); const ids = new Set([...exp.keys(), ...got.keys()]);
      for (const id of ids) { nCheck++; if ((got.get(id) || 0) !== (exp.get(id) || 0)) { fail(d + ' · manche ' + x.round + ' · voiture ' + id + ' : ' + (got.get(id) || 0) + ' pts (attendu ' + (exp.get(id) || 0) + ')'); break; } }
      if (SPEC[d][3] && x.stage.length && x.stage.reduce((a, b) => a + b[1], 0) !== 110) fail(d + ' : points de manches ' + x.stage.reduce((a, b) => a + b[1], 0) + ' (attendu 2 × 55)');
      if (!SPEC[d][3] && x.stage.length) fail(d + ' : des manches alors que la série n\'en a pas');
      if (!x.race.length) fail(d + ' : pas de course');
      const tot = [...got.values()].reduce((a, b) => a + b, 0);
      if (x === runs[1]) say('  ' + d.padEnd(8) + ' ' + x.prog.padEnd(32) + (x.sprint.length ? ' (+ sprint)' : '').padEnd(11) + ' points distribués : ' + tot + ' · vérifiés : ' + nCheck);
    }
  }
  const cut = r._cut.map(([n, c]) => n + '→' + c.q2 + '/' + c.q3).join(' ');
  say('  élimination Q1/Q2/Q3 (voitures → Q2/Q3) : ' + cut);
  const WANT = { 16: [13, 10], 20: [15, 10], 22: [16, 10], 24: [17, 10], 26: [18, 10], 30: [20, 10] };          // règlement : 10 en Q3, éliminés à parts égales en Q1 et Q2
  for (const [n, c] of r._cut) if (c.q2 !== WANT[n][0] || c.q3 !== WANT[n][1]) fail('seuils de l\'élimination pour ' + n + ' : ' + c.q2 + '/' + c.q3);
  say('  manches sprint (saison de 12) : ' + r._sprintRounds.map(([c, a]) => c + ' ' + (a.length ? a.map((k) => k + 1).join(',') : '—')).join(' · '));
  for (const [c, a] of r._sprintRounds) { const want = c === 'gp' ? [2, 6, 10] : [];          // A12 : plus de sprint inventé en GT, hyper, Indy
    if (a.join() !== want.join()) fail('manches sprint ' + c + ' : ' + a.join()); }
  if (r._two !== 22) fail('deux manches : grille de ' + r._two);
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
}

/* ---------- fonctions de page : carrière, course en pilote automatique, contrôle des points ---------- */
const PAGE_FNS = () => {
  window.__wk = {
    career(cat, seed, round) {
      const G = NASDES.Game, c = Career.start(1, seed, { cat, skill: 50, seasonLen: 0, raceLen: 0 }); c.round = round || 0;
      G.root.career = c; G.linkCareer(); Temps.toRace(c); G.hubTab = 'next'; G.enterHub();          // le jour de la course : les boutons du week-end
      G.playerCtrl = window.__wk.auto; G.player.ctrl = window.__wk.auto;
      return G.career;
    },
    /* pilote automatique du joueur ; en qualifications, l'IA attend à l'arrêt : on lui présente la piste « en course » le temps de la commande
       (comme Qualy.reference, 15c-rules.js) */
    auto(car, d) {
      const G = NASDES.Game, AI = NASDES.AI, R = G.race; if (!car.ai) AI.make(car, G.rng, car.pj.lat, false);
      if (R.state !== 'qualy') return AI.control(car, d, G);
      const k = [R.state, R.t, R.goTime, R.greenTime]; R.state = 'green'; R.t = 999; R.greenTime = G.time - 100;
      try { return AI.control(car, d, G); } finally { [R.state, R.t, R.goTime, R.greenTime] = k; }
    },
    /* simule jusqu'au bout de la séance en cours (qualifications : écran de grille ; course : résultats) */
    run(maxSec, cap) {
      const G = NASDES.Game, R = G.race, dt = 1 / 60; let err = null, n = 0;
      if (cap && R.laps > cap) { R.laps = cap; if (R.stages && R.stages.length) R.stages = R.laps >= 8 ? R.stages : []; }
      for (n = 0; n < maxSec * 60; n++) {
        if (G.avantOpen) Avant.go(G);          // « Sur la grille », avec le conseil de l'ingénieur
        try { G.paused = false; G.update(dt); } catch (e) { err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); break; }
        if (R.state === 'qualy' && G.qresOpen) return { err, phase: 'qres', t: n * dt };
        if (R.state === 'finished' && G.report) break;          // au règlement : ensuite les IA roulent encore et l'ordre change
      }
      return { err, phase: R.state, t: Math.round(n * dt), rep: !!G.report };
    },
    snap(cr) { const o = {}; for (let id = 0; id < CFG.race.cars; id++) o[id] = cr.table[id] ? cr.table[id].p : 0; return o; },
    /* écart de points de chaque voiture par rapport au barème (course jouée ou simulée) */
    check(cr, before, kind) {
      const G = NASDES.Game, core = G.order.filter((c) => cr.table[c.id]), fin = core.filter((c) => !c.out), stage = G.race.stagePts || {}, v = G.venue, mult = kind === 'sprint' ? 1 : (v.pts || 1);
      const bad = []; let freeSum = 0, sum = 0;
      /* drift : le tableau de 16 se joue en plusieurs duels, la place vient du tableau et non de l'arrivée : on recompte les points distribués */
      if (cr.cat === 'drift') {
        const got = []; for (let id = 0; id < CFG.race.cars; id++) { const g = cr.table[id].p - before[id]; if (g) got.push(g); } got.sort((a, b) => b - a);
        const want = []; for (let k = 1; k <= 16; k++) want.push(Math.round(Weekend.points('drift', 'race', k, false) * mult));
        const me = cr.table[0].p - before[0], rk = G.report.career.rank;
        if (got.join() !== want.join()) bad.push('tableau ' + got.join('/') + '≠' + want.join('/')); if (me !== (want[rk - 1] || 0)) bad.push('0:' + me + '≠' + (want[rk - 1] || 0));
        return { bad, freeSum: 0, sum: got.reduce((a, b) => a + b, 0), n: got.length, me: rk, out: 0 };
      }
      const dnqIds = ((cr.wk && cr.wk.dnq) || []), present = core.filter((x) => !x.absent && !dnqIds.includes(x.id)), finP = present.filter((x) => !x.out);
      core.forEach((c, i) => {
        // volet B v6 : finalistes (abandons classés après les arrivants), puis DNQ du repêchage dans leur ordre, puis non-engagés
        const rank = dnqIds.includes(c.id) ? present.length + dnqIds.indexOf(c.id) + 1
          : c.absent ? present.length + dnqIds.length + core.filter((x) => x.absent).indexOf(c) + 1
          : c.out ? finP.length + present.slice(0, present.indexOf(c)).filter((o) => o.out).length + 1 : finP.indexOf(c) + 1;
        const flC = kind === 'race' && Weekend.flPoint(cr.cat) ? finP.filter((x) => isFinite(x.bestLap) && x.bestLap > 0).sort((a, b) => a.bestLap - b.bestLap)[0] : null;
        const want = Math.round(Weekend.points(cr.cat, kind, rank, c.out) * mult) + (kind === 'race' ? stage[c.id] || 0 : 0) + (flC && c === flC && Weekend.points(cr.cat, 'race', rank, false) > 0 ? 1 : 0), got = cr.table[c.id].p - before[c.id];          // +1 : point du meilleur tour
        sum += got; if (got !== want) { if (got - want > 0 && Weekend.fmtOf(cr.cat).ses.some((s) => s.k === 'freestyle')) freeSum += got - want; else bad.push(c.id + ':' + got + '≠' + want); }
      });
      return { bad, freeSum, sum, n: core.length, me: G.report && G.report.career ? G.report.career.rank : -1, out: core.filter((c) => c.out).length };
    }
  };
};

/* ---------- B. week-end joué en pilote automatique ---------- */
async function partB(br, cats) {
  say('B. Week-end joué en pilote automatique (qualifications au format de la série, sprint, course raccourcie)');
  for (const cat of cats) {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    await page.evaluate(PAGE_FNS);
    const sprintCat = ['gp', 'gt', 'hyper', 'indy', 'freg', 'fesp', 'tour', 'heavy'].includes(cat), round = sprintCat ? 2 : 0;
    const r = await page.evaluate(([cat, round]) => {
      const G = NASDES.Game, W = window.__wk, cr = W.career(cat, 500 + cat.length * 7, round), steps = [], P = Weekend.prog(cr);
      const prog = P.map((s) => s.k + (s.f ? ':' + s.f : '')).join(' ');
      // sprint puis course (ou course seule)
      for (let k = 0, main = false; k < 6 && !main; k++) {          // A44/A47 : préfinale jouable avant la finale ; volet B v6 : manches, repêchage, freestyle
        const ses = Weekend.runSes(cr); if (!ses) break; main = Weekend.isMain(cr, ses.i);
        const before = W.snap(cr), round0 = cr.round; G.beginRace();
        let q = null;
        if (G.race.state === 'qualy') { const fmt = Qualy.code(G), x = W.run(1500); q = { fmt, t: Math.round(x.t), ok: x.phase === 'qres', my: G.qualyRes && (G.qualyRes.find((o) => o.id === 0) || {}).pos }; if (x.err) return { err: x.err, steps }; if (G.qresOpen) Qualy.go(G); }
        const kind = ses.k === 'sprint' ? 'sprint' : 'race', laps0 = G.race.laps; let x = W.run(1500, kind === 'sprint' ? 2 : 3);
        for (let d = 0; d < 12 && !x.err && G.report && (G.report.tour || G.report.monsterHold) && !G.report.career; d++) { G.againTour(); if (G.race.state === 'menu') G.beginRace(); x = W.run(1500, 3); }          // drift : runs du duel puis tour suivant ; monster : freestyle après la course
        if (x.err) return { err: x.err, steps };
        if (ses.k === 'heats' || ses.k === 'survival' || ses.k === 'lcq') {          // manches et repêchage conduits : ni points, ni manche avancée
          const rep2 = G.report && (G.report.heat || G.report.lcq);
          if (!rep2) return { err: ses.k + ' sans résultat (' + x.phase + ')', steps };
          const ptsAdv = Object.keys(before).some((id) => cr.table[id] && cr.table[id].p !== before[id]);
          steps.push({ ses: ses.k, laps0, q, t: x.t, rank: G.report.rank, pts: 0, bad: ptsAdv ? [ses.k + ' : points distribués'] : [], free: 0, sum: 0, n: G.cars.filter((c) => !c.absent).length, out: 0, roundAdv: cr.round - round0, sprintFlag: false });
          G.enterHub(); continue;
        }
        if (ses.k === 'prefinal') {          // A44/A47 : ni points, ni manche avancée, grille de la finale posée
          if (!G.report || !G.report.prefinal) return { err: 'préfinale sans résultat (' + x.phase + ')', steps };
          const ptsAdv = Object.keys(before).some((id) => cr.table[id] && cr.table[id].p !== before[id]);
          steps.push({ ses: ses.k, laps0, q, t: x.t, rank: G.report.rank, pts: 0, bad: ptsAdv ? ['préfinale : points distribués'] : [], free: 0, sum: 0, n: G.cars.filter((c) => !c.absent).length, out: 0, roundAdv: cr.round - round0, sprintFlag: false });
          G.enterHub(); continue;
        }
        if (!G.report || !G.report.career) return { err: 'pas de résultat (' + x.phase + ', ' + x.t + ' s)', steps };
        const ck = W.check(cr, before, kind);
        steps.push({ ses: ses.k, laps0, q, t: x.t, rank: G.report.career.rank, pts: G.report.career.pts, bad: ck.bad, free: ck.freeSum, sum: ck.sum, n: ck.n, out: ck.out, roundAdv: cr.round - round0, sprintFlag: !!G.report.career.sprint });
        G.enterHub();
      }
      return { steps, prog, wk: JSON.stringify(Save.sanitize({ career: JSON.parse(JSON.stringify(G.career)) }).career.wk) };
    }, [cat, round]);
    if (r.err) { fail(cat + ' : ' + r.err + ' · ' + JSON.stringify(r.steps)); await ctx.close(); continue; }
    const parts = [];
    for (const s of r.steps) {
      if (typeof s === 'string') { parts.push(s); continue; }
      parts.push(s.ses + (s.q ? ' (qualif. format ' + s.q.fmt + ', P' + s.q.my + ', ' + s.q.t + ' s)' : '') + ' : P' + (s.rank || 'ab.') + ', ' + s.pts + ' pts, ' + s.n + ' voitures, ' + s.out + ' ab.' + (s.free ? ', freestyle ' + s.free : ''));
      if (s.bad.length) fail(cat + ' · ' + s.ses + ' : points hors barème ' + s.bad.slice(0, 4).join(' '));
      if (s.ses === 'sprint' && (s.roundAdv !== 0 || !s.sprintFlag)) fail(cat + ' : le sprint a fait avancer la manche');
      if (s.ses === 'prefinal' && s.roundAdv !== 0) fail(cat + ' : la préfinale a fait avancer la manche');
      if (!['sprint', 'prefinal', 'heats', 'survival', 'lcq'].includes(s.ses) && s.roundAdv !== 1) fail(cat + ' : la course n\'a pas fait avancer la manche (' + s.roundAdv + ')');
      if (s.q && !s.q.ok) fail(cat + ' : qualifications non terminées');
      if (cat === 'monster' && s.ses === 'race') { const want = REF.monster.slice(0, Math.min(10, s.n)).reduce((a, b) => a + b, 0) / 2; if (s.free !== want) fail('monster : freestyle ' + s.free + ' pts distribués (attendu ' + want + ' pour ' + s.n + ' engagés)'); }
    }
    const races = r.steps.filter((s) => typeof s === 'object');
    if (!races.some((s) => s.ses === 'race' || s.ses === 'duels')) fail(cat + ' : pas de course principale');
    if (['gp', 'gt', 'hyper', 'indy'].includes(cat) && !races.some((s) => s.ses === 'sprint')) fail(cat + ' : pas de course sprint à la 3e manche');
    say('  ' + cat.padEnd(8) + ' [' + r.prog + '] ' + parts.join(' · '));
    if (errs.length) fail(cat + ' : erreurs ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
  // Formule régionale : course rapide, qualifications « format de la série » (élimination Q1, Q2, Q3)
  {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    await page.evaluate(PAGE_FNS);
    const r = await page.evaluate(() => {
      const G = NASDES.Game, i = DISCIPLINES.findIndex((d) => d.id === 'freg'); Save.opt.qualyFmt = 3; G.profile.opt.qualy = 1; G.profile.opt.disc = i; G.profile.opt.track = TRACK_ORDER.indexOf(DISCIPLINES[i].tracks[0]);
      G.setMode('quick'); G.startRace(4242); G.race.state = 'grid'; Qualy.start(G); const fmt = Qualy.code(G);
      G.player.ctrl = window.__wk.auto;
      const x = window.__wk.run(1500); if (G.qresOpen) Qualy.go(G); const y = window.__wk.run(900, 2);
      return { fmt, q: x.phase, err: x.err || y.err, rep: !!G.report, disc: G.curDisc.id };
    });
    say('  freg     [course rapide] qualifications format ' + r.fmt + ' (' + r.q + '), course ' + (r.rep ? 'terminée' : 'NON TERMINÉE') + ' · discipline ' + r.disc);
    if (r.err) fail('freg : ' + r.err); if (r.fmt !== 'ko') fail('freg : format de qualifications ' + r.fmt + ' (attendu ko, Q1 Q2 Q3)'); if (!r.rep) fail('freg : course non terminée');
    if (errs.length) fail('freg : erreurs ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
}

/* ---------- C. week-end simulé depuis le QG ---------- */
async function partC(br, cats) {
  say('C. Week-end simulé depuis le QG (boutons « Simuler »), rechargement');
  const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
  await page.evaluate(PAGE_FNS);
  for (const cat of cats) {
    const r = await page.evaluate((cat) => {
      const G = NASDES.Game, W = window.__wk, sp = ['gp', 'gt', 'hyper', 'indy'].includes(cat), cr = W.career(cat, 900 + cat.length, sp ? 2 : 1), P = Weekend.prog(cr), main = Weekend.mainIdx(P), seen = [];
      let sprintPts = null;
      for (const s of P) {
        if (s.i === main) break;          // qualifications notées du drift : tirées à l'ouverture du QG, qui annonce l'adversaire ; rien à simuler
        const btn = [...document.querySelectorAll('#hubBody [data-hx^="wksim:' + s.i + '"]')].length;
        const b0 = W.snap(cr); G.hubAct('wksim:' + s.i);
        if (s.k === 'sprint') sprintPts = Object.values(W.snap(cr)).reduce((a, v) => a + v, 0) - Object.values(b0).reduce((a, v) => a + v, 0);
        seen.push(s.k + (btn || (s.k === 'dq' && cr.wk.res[s.i]) ? '' : '(sans bouton)') + (cr.wk.res[s.i] ? ' P' + cr.wk.res[s.i] : ''));
      }
      const saved = JSON.stringify(Save.sanitize({ career: JSON.parse(JSON.stringify(G.career)) }).career.wk), kept = saved === JSON.stringify(Weekend.san(cr.wk));
      /* grille posée : chaque voiture dans la bonne rangée (deux voitures d'une rangée ont la même distance : leur ordre au classement peut s'inverser) */
      const want = Weekend.gridIds(cr, G.cars.filter((c) => !c.absent).map((c) => c.id)), gridOk = !cr.wk.grid || G.cars.filter((c) => !c.absent).every((c) => Math.floor((c.rank - 1) / 2) === Math.floor(want.indexOf(c.id) / 2) || Starts.mode(G) === 'single' || cat === 'derby');          // derby : arène, pas de rangées
      const before = W.snap(cr), round0 = cr.round, laps = G.race.laps; G.hubAct('wksim:' + main);
      const ck = W.check(cr, before, 'race'); let res = false; for (let i = 0; i < 60 && !res; i++) { G.update(1 / 60); res = document.getElementById('results').classList.contains('on'); }
      return { seen, sprintPts, kept, gridOk, ck, adv: cr.round - round0, res, sim: !!(G.report && G.report.sim), laps };
    }, cat);
    say('  ' + cat.padEnd(8) + ' ' + r.seen.join(' · ') + (r.sprintPts != null ? ' · sprint ' + r.sprintPts + ' pts' : '') + ' → course simulée (' + r.laps + ' tours) : P' + (r.ck.me || 'ab.') + ', ' + r.ck.out + ' ab., ' + r.ck.sum + ' pts distribués' + (r.ck.freeSum ? ' (dont freestyle ' + r.ck.freeSum + ')' : '') + ' · sauvegarde ' + (r.kept ? 'identique' : 'DIFFÉRENTE'));
    if (r.ck.bad.length) fail(cat + ' : points hors barème ' + r.ck.bad.slice(0, 4).join(' '));
    if (r.adv !== 1) fail(cat + ' : manche non avancée'); if (!r.res) fail(cat + ' : pas d\'écran de résultats'); if (!r.sim) fail(cat + ' : rapport sans marque « simulée »');
    if (!r.kept) fail(cat + ' : état du week-end changé par la sauvegarde'); if (!r.gridOk) fail(cat + ' : grille posée différente de celle du week-end');
    if (r.sprintPts != null && r.sprintPts <= 0) fail(cat + ' : sprint sans points');
    if (r.seen.some((x) => x.includes('sans bouton'))) fail(cat + ' : séance sans bouton « Simuler » ou « Passer » au QG');
  }
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
}

/* ---------- D. pénalité de grille, parc fermé ---------- */
async function partD(br) {
  say('D. Pénalité de grille et parc fermé (Grand Prix)');
  const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
  await page.evaluate(PAGE_FNS);
  const r = await page.evaluate(() => {
    const G = NASDES.Game, W = window.__wk, cr = W.career('gp', 31337, 0), o = {};
    // manche 1 : qualifications simulées, puis parc fermé
    G.hubAct('wksim:0'); o.parc = cr.wk.parc; G.hubAct('setup'); o.setupBlocked = !G.setupOpen;
    // course jouée (2 tours) avec casse moteur du joueur
    G.beginRace(); W.run(5); G.player.blown = true; G.retirePlayer(); o.blownOut = G.player.out;
    o.nextPen = cr.wk.nextPen[0] || 0; G.enterHub();
    // manche 2 : la pénalité suit, la grille recule de 5 places
    const w = Weekend.state(cr); o.pen = w.pen[0] || 0; G.hubAct('wksim:0'); const q = cr.wk.res[0], gridPos = G.cars[0].rank; o.q = q; o.grid = gridPos;
    o.n = G.cars.filter((c) => !c.absent).length; o.parc2 = cr.wk.parc; o.saved = Save.sanitize({ career: JSON.parse(JSON.stringify(G.career)) }).career.wk.pen[0] || 0;
    return o;
  });
  say('  parc fermé après les qualifications : ' + (r.parc ? 'oui' : 'NON') + ', réglages ' + (r.setupBlocked ? 'bloqués' : 'OUVERTS') + ' · casse moteur → pénalité ' + r.nextPen + ' places → manche suivante : qualifié P' + r.q + ', parti P' + r.grid + ' (pénalité gardée par la sauvegarde : ' + r.saved + ')');
  if (!r.parc || !r.setupBlocked) fail('parc fermé'); if (r.nextPen !== 5 || r.pen !== 5) fail('pénalité de grille non reportée');
  if (Math.ceil(r.grid / 2) !== Math.ceil(Math.min(r.n, r.q + 5) / 2)) fail('grille : P' + r.grid + ' (qualifié P' + r.q + ', +5 attendu)');
  if (r.saved !== 5) fail('pénalité perdue à la sauvegarde');
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
}

(async () => {
  const br = await L.browser(), t0 = Date.now();
  const all = ['kart', 'freg', 'fesp', 'late', 'stock', 'mod', 'truck', 'retro', 'sprint', 'gt', 'endu', 'indy', 'gp', 'hyper', 'legends', 'midget', 'smod', 'rx', 'drift', 'fe', 'derby', 'mower', 'monster', 'tour', 'heavy'];
  const [PI, PN] = arg('part', '1/1').split('/').map(Number);          // --part=2/4 : le deuxième quart des catégories (plusieurs machines)
  const cats = (ONLY ? ONLY.split(',') : all).filter((c, i) => i % PN === PI - 1);
  try {
    if (!SKIP.includes('A')) await partA(br);
    if (!SKIP.includes('B')) await partB(br, cats);
    if (!SKIP.includes('C')) await partC(br, cats);
    if (!SKIP.includes('D')) await partD(br);
  } catch (e) { fail('banc : ' + (e && e.stack || e)); }
  say((fails ? fails + ' ÉCHEC(S)' : 'TOUT PASSE') + ' · ' + Math.round((Date.now() - t0) / 1000) + ' s');
  if (OUT) fs.writeFileSync(OUT, log.join('\n') + '\n');
  await br.close(); L.close(); process.exit(fails ? 1 : 0);
})();

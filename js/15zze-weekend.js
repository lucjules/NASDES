'use strict';
/* =====================================================================
   Refonte R4 · Week-end au format réel de chaque série
   - FORMATS : tableau de données, une entrée par discipline (22) : séances du week-end, format des qualifications, barème de points,
     manches (stock-cars), week-end sprint, parc fermé, pénalités de grille, phase finale à élimination. Aucun code de jeu dedans.
   - Weekend : le moteur qui lit ce tableau. Chaque séance peut être jouée, raccourcie ou simulée :
       · jouée : qualifications (Qualy, avec le format de la série), course sprint, préfinale, course ;
       · raccourcie : la même séance, plus courte (sprint et préfinale à moitié de distance) ;
       · simulée : résultat tiré du niveau de chaque pilote (même modèle de temps que les qualifications de 15c-rules.js).
     Ta manche qualificative (karting, terre, rallycross, tondeuses, monster) et ta manche de survie (derby) se conduisent à distance
     réduite, comme la préfinale et les demi-finales. Le repêchage (terre) se conduit si tu es dans les 8 derniers des manches :
     4 places en finale, les autres sont non qualifiés (DNQ, classés derrière). Le freestyle monster d'après-course se conduit
     aussi (100 s notées, 15zzzs-fun2.js) : le règlement de la course attend sa fin. Seules les qualifications notées du drift
     restent tirées (elles font le tableau, annoncé au QG).
   - Points : Weekend.points(cat, kind, rang, abandon) ; la carrière (Career.record) et le banc lisent le même barème.
   Noms de séries, de pilotes et de circuits : inventés. On reprend les formats et les barèmes, pas les noms.
   ===================================================================== */
const Weekend = (() => {
  /* ---------- barèmes ---------- */
  const seq = (a, b, n) => { const o = []; for (let i = 0; i < n; i++) o.push(Math.max(b, a - i)); return o; };
  const BAREMES = {
    gp: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],                                  // monoplaces, GT, prototypes, électrique (règlement 2025)
    sprint8: [8, 7, 6, 5, 4, 3, 2, 1],                                         // course sprint du Grand Prix
    freg: [10, 8, 6, 5, 4, 3, 2, 1],                                           // course sprint de la formule régionale et de la Formule Espoirs (grille inversée)
    cup: [40].concat(seq(35, 1, 39)),                                          // stock-cars : 40 au vainqueur, puis 35, 34… 1 ; les abandons sont classés
    stage: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1],                                    // points de manche (10 premiers)
    indy: [50, 40, 35, 32, 30, 28, 26, 24, 22, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5],
    kart: [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
    dirt: [60, 56, 52, 49, 46, 43, 40, 38, 36, 34, 32, 30, 28, 26, 24, 22, 20, 18, 16, 14, 12, 10],
    tour: [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
    heavy: [20, 15, 12, 10, 8, 6, 4, 3, 2, 1],
    rx: [30, 24, 20, 16, 13, 10, 8, 6, 4, 2],
    drift: [100, 88, 76, 76, 64, 64, 64, 64, 48, 48, 48, 48, 48, 48, 48, 48],
    derby: [30, 25, 21, 18, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
    monster: [20, 18, 16, 14, 12, 10, 8, 6, 4, 2]
  };
  /* ---------- séances ---------- */
  const q = (f, o) => Object.assign({ k: 'q', f }, o || {});        // f : format des qualifications (QPLAN plus bas) : ko (Q1 Q2 Q3) · fast (Q1, Fast 12, Fast 6) · hp (Q1 puis hyperpole) · two (deux manches d'un tour) · one (un tour)
  const run = (k, o) => Object.assign({ k }, o || {});              // sprint · prefinal · race · heats · lcq · duels · survival · freestyle : jouables (lcq si tu es dans les 8 derniers)
  const RACE = run('race');
  /* ---------- formats par discipline ---------- */
  const FORMATS = {
    gp: { pts: 'gp', dnf: 0, parc: true, twoComp: true, gridPen: true, ses: [q('ko'), RACE],
      sprint: { every: 4, at: 2, ses: [q('ko', { tag: 'sq' }), run('sprint', { pts: 'sprint8', dist: 0.33 }), q('ko'), RACE] } },
    fesp: { pts: 'gp', dnf: 0, parc: true, twoComp: true, ses: [q('time'), run('sprint', { pts: 'freg', dist: 0.6, rev: 10 }), RACE] },          // sprint avec les dix premiers à l'envers, sans arrêt ; la grande course avec deux gommes
    freg: { pts: 'gp', dnf: 0, parc: true, ses: [q('ko'), run('sprint', { pts: 'freg', dist: 0.6, rev: 10 }), RACE] },
    tour: { pts: 'tour', dnf: 0, parc: true, ses: [q('ko'), run('sprint', { pts: 'tour', dist: 0.7, rev: 10 }), RACE] },          // deux courses, la première avec les dix premiers à l'envers
    heavy: { pts: 'heavy', dnf: 0, parc: true, ses: [q('ko'), run('sprint', { pts: 'stage', dist: 0.7, rev: 8 }), RACE] },          // points du sprint : 10, 9, 8… et huit premiers à l'envers
    fe: { pts: 'gp', dnf: 0, parc: true, ses: [q('grp'), RACE] },          // A8 : groupes puis duels, comme en électrique
    gt: { pts: 'gp', dnf: 0, ses: [q('hp'), RACE] },          // A12 : pas de week-end sprint inventé en GT
    proto: { pts: 'gp', dnf: 0, endu: true, ses: [q('hp'), RACE] },
    hyper: { pts: 'gp', dnf: 0, endu: true, ses: [q('hp', { tag: 'hp' }), RACE] },          // A12 : pas de sprint en endurance
    indy: { pts: 'indy', dnf: 'class', ses: [q('fast'), RACE] },          // A12 : pas de sprint inventé en monoplace ovale
    stock: { pts: 'cup', dnf: 'class', stages: true, playoffs: true, ses: [q('two'), RACE] },
    truck: { pts: 'cup', dnf: 'class', stages: true, playoffs: true, ses: [q('two'), RACE] },
    retro: { pts: 'cup', dnf: 'class', ses: [q('two'), RACE] },          // R14 : pas de manches à points (elles datent de 2017)
    late: { pts: 'cup', dnf: 'class', ses: [q('two'), run('heats', { n: 2, dist: 0.45 }), RACE] },
    legends: { pts: 'cup', dnf: 'class', ses: [run('heats', { n: 2, dist: 0.45 }), RACE] },
    kart: { pts: 'kart', dnf: 0, ses: [q('time'), run('heats', { n: 3, dist: 0.4 }), run('prefinal', { dist: 0.5 }), RACE] },          // A8 : séance unique chronométrée, puis manches et préfinale
    mower: { pts: 'kart', dnf: 0, ses: [run('heats', { n: 2, dist: 0.45 }), RACE] },
    dirt: { pts: 'dirt', dnf: 'class', ses: [q('two'), run('heats', { n: 3, dist: 0.4 }), run('lcq', { keep: 4, dist: 0.35 }), RACE] },
    sprint: { pts: 'dirt', dnf: 'class', ses: [q('two'), run('heats', { n: 3, dist: 0.4 }), run('lcq', { keep: 4, dist: 0.35 }), RACE] },
    midget: { pts: 'dirt', dnf: 'class', ses: [q('two'), run('heats', { n: 3, dist: 0.4 }), run('lcq', { keep: 4, dist: 0.35 }), RACE] },
    smod: { pts: 'dirt', dnf: 'class', ses: [run('heats', { n: 3, dist: 0.4 }), run('lcq', { keep: 4, dist: 0.35 }), RACE] },
    rx: { pts: 'rx', dnf: 0, ses: [run('heats', { n: 4, tag: 'rxq', dist: 0.5 }), run('prefinal', { dist: 0.6, tag: 'semi' }), RACE] },
    drift: { pts: 'drift', dnf: 0, ses: [run('dq'), run('duels')] },
    derby: { pts: 'derby', dnf: 'class', ses: [run('survival', { n: 2 }), RACE] },
    monster: { pts: 'monster', dnf: 0, ses: [run('heats', { n: 2, tag: 'mrace', dist: 0.5 }), RACE, run('freestyle', { dist: 0.5 })] }
  };
  const CAT2DISC = { mod: 'dirt', endu: 'proto' };
  const discOf = (cat) => CAT2DISC[cat] || cat;
  const fmtOf = (disc) => FORMATS[discOf(disc)] || FORMATS.gt;
  /* week-end sprint : une manche sur quatre (la 3e, la 7e…), jamais la dernière */
  /* Grand Prix : le format des qualifications, les week-ends sprint et les points sont ceux de l'époque de la voiture (05y-epoques.js) */
  const eraOf = (cat) => (discOf(cat) === 'gp' ? (Epoques.now('gp') || {}).rules || null : null);
  const eraQ = (cat, f) => { const r = eraOf(cat); return r ? { time: 'time', solo: 'one', ko: 'ko' }[r.qualy] || f : f; };
  const isSprint = (cat, round, nRounds) => { const f = fmtOf(cat), r = eraOf(cat); return !!(f.sprint && (!r || r.sprint) && round % f.sprint.every === f.sprint.at && (nRounds == null || round < nRounds - 1)); };
  function program(cat, round, nRounds) { const f = fmtOf(cat), sp = isSprint(cat, round, nRounds); return (sp ? f.sprint.ses : f.ses).map((s, i) => Object.assign({ i, sprintWk: sp }, s, s.k === 'q' ? { f: eraQ(cat, s.f) } : {})); }
  /* format des qualifications (la séance en direct : js/15zzy-qualifs.js ; simulée : simQualy) : les parties, dans l'ordre ; QLAPS : tours
     chronométrés par partie (0 : autant que le chrono le permet ; ovales et terre : un seul, seul en piste) */
  const QPLAN = { ko: ['Q1', 'Q2', 'Q3'], fast: ['Q1', 'FAST 12', 'FAST 6'], hp: ['Q1', 'HYPERPOLE'], two: ['MANCHE 1', 'MANCHE 2'], one: ['TOUR LANCÉ'], time: ['QUALIFICATIONS'], grp: ['GROUPES', 'DUELS', 'FINALE'], avg2: ['2 TOURS · MOYENNE'] };          // avg2 : Indy sur ovale, deux tours lancés, la moyenne compte          // grp : électrique, groupes puis duels (simplifié : les 8 meilleurs en duels, les 4 meilleurs en finale)
  const QLAPS = { two: 1, one: 1, avg2: 2 };
  const qCode = (f) => (QPLAN[f] ? f : f === 'sess' ? 'ko' : 'one');
  function qualyCode(cat) { const s = fmtOf(cat).ses.find((x) => x.k === 'q'); return s ? eraQ(cat, s.f) : null; }
  /* points d'une place : kind = race · sprint · stage ; les abandons : 0, ou classés après les arrivants selon la série */
  function points(cat, kind, rank, out) {
    const f = fmtOf(cat), sp = kind === 'sprint' ? (f.sprint && f.sprint.ses.find((s) => s.k === 'sprint') || f.ses.find((s) => s.k === 'sprint') || {}).pts : null;
    const era = !sp && kind !== 'stage' && eraOf(cat), tab = (era && era.pts) || BAREMES[kind === 'stage' ? 'stage' : sp || f.pts] || BAREMES.gp;
    if (!rank || rank < 1) return 0;
    if (out && f.dnf === 0) return 0;
    return tab[rank - 1] || 0;
  }
  /* volet E : point du meilleur tour, branché partout où des points existent (avant : annoncé au joueur, jamais ajouté).
     Monoplaces et endurance seulement, course principale, et seulement si l'auteur finit dans les points. */
  const FL_DISC = new Set(['gp', 'freg', 'fesp', 'fe', 'indy', 'gt', 'proto', 'hyper']);
  const flPoint = (cat) => FL_DISC.has(discOf(cat));
  /* seuils de l'élimination en 3 parties (15o-rules2.js lit cette règle) : 10 voitures en Q3, les autres éliminées à parts égales en Q1 et Q2
     (20 → 15/10, 22 → 16/10) ; petit plateau : 27 % éliminés à chaque partie */
  const cutoffs = (n) => { if (n >= 14) { const o = Math.floor((n - 10) / 2); return { q2: n - o, q3: 10 }; } const o1 = Math.max(1, Math.floor(n * 0.27)); return { q2: n - o1, q3: n - 2 * o1 }; };
  /* qualifiés de chaque partie (sauf la dernière) pour un plateau de n voitures : Fast 12 et Fast 6 (IndyCar), 10 en hyperpole et en 2e manche ;
     petit plateau : à peu près la moitié, puis le quart */
  function qKeeps(f, n) {
    const c = qCode(f);
    if (c === 'ko') { const k = cutoffs(n); return [k.q2, k.q3]; }
    if (c === 'fast') return n >= 18 ? [12, 6] : [Math.max(3, Math.round(n * 0.6)), Math.max(2, Math.round(n * 0.3))];
    if (c === 'grp') return [Math.min(8, Math.max(4, Math.round(n / 2))), 4];
    if (c === 'hp' || c === 'two') return [n >= 14 ? 10 : Math.max(2, Math.round(n / 2))];
    return [];
  }

  /* ---------- simulation ---------- *
     field : [{ id, sk (0..1), pace (≈1), aggr (0..1) }] ; ref : temps d'un tour de référence (s) ; rng : tirage déterministe */
  /* audit 8 (lot A4) : le tour d'une IA de la course (c.car) est son tour seul en piste (Qualy.solo : son pilote, sa voiture, ce
     circuit) ; le tien, ta place dans ce plateau d'après ta forme (c.base, posé par fieldOf) ; sans voiture (autres séries simulées),
     le modèle d'avant, resserré comme l'écart des pilotes (2 % du meilleur au moins bon, avant 4,5 %) */
  const baseOf = (c, ref) => c.base || (c.car && Track.total > 0 ? Qualy.solo(Game, c.car).t : ref * (1 + 0.02 * (1 - c.sk)) / (c.pace || 1));
  const lapOf = (c, ref, rng, spread) => baseOf(c, ref) * (1 + (rng() - 0.5) * (spread || 0.006));
  const byT = (a, b) => a.t - b.t;
  function simQualy(f, field, ref, rng) {          // toutes les parties : chacun garde son meilleur tour de la partie ; la grille : la dernière partie, puis les éliminés (les plus tardifs d'abord)
    const c = qCode(f), runs = QLAPS[c] || 2, best = (x) => { if (c === 'avg2') return { c: x, t: (lapOf(x, ref, rng) + lapOf(x, ref, rng)) / 2 }; let t = Infinity; for (let k = 0; k < runs; k++) t = Math.min(t, lapOf(x, ref, rng)); return { c: x, t }; };          // ovale Indy : moyenne des deux tours, pas le meilleur
    let pool = field.map(best).sort(byT); const out = [];
    for (const k of qKeeps(c, field.length)) { if (!(k >= 1 && k < pool.length)) break; out.unshift(pool.slice(k)); pool = pool.slice(0, k).map((o) => best(o.c)).sort(byT); }
    return pool.concat(...out);
  }
  /* une course : temps total = tours × tour + écarts du départ ; abandon possible (taux par discipline) */
  const DNF = { derby: 0.5, monster: 0.12, rx: 0.08, drift: 0, kart: 0.05, mower: 0.05, dirt: 0.08, sprint: 0.1, midget: 0.08, smod: 0.08 };
  function simRace(cat, grid, ref, laps, rng) {
    const d = discOf(cat), pDnf = DNF[d] != null ? DNF[d] : 0.06, n = grid.length;
    return grid.map((c, i) => {
      const lap = lapOf(c, ref, rng, 0.004), out = rng() < pDnf * (0.6 + (c.aggr || 0.5) * 0.8) * Math.min(1, laps / 10 + 0.4);
      return { c, t: lap * laps + i * 0.35 * (1 + rng()), out, fl: lap * (0.995 + rng() * 0.01), lapsDone: out ? Math.floor(rng() * laps) : laps };
    }).sort((a, b) => (a.out - b.out) || (a.out ? b.lapsDone - a.lapsDone : a.t - b.t)).map((o, k) => Object.assign(o, { pos: k + 1, n }));
  }
  /* manches qualificatives : groupes de n, une course courte chacun ; grille de la suite = somme des places pondérée */
  function simHeats(cat, grid, ref, rng, nHeats, laps) {
    const groups = []; for (let h = 0; h < nHeats; h++) groups.push([]);
    grid.forEach((c, i) => groups[i % nHeats].push(c));
    const score = new Map(), heats = groups.map((g) => simRace(cat, g, ref, laps || 4, rng));
    for (const H of heats) for (const o of H) score.set(o.c, (o.out ? H.length + 2 : o.pos) / H.length + o.t * 1e-6);
    return { heats, order: grid.slice().sort((a, b) => score.get(a) - score.get(b)) };
  }
  /* duels de drift : 16 (ou moins) qualifiés au score, tableau à élimination directe */
  function simDuels(grid, rng) {
    const n = Math.min(16, 1 << Math.floor(Math.log2(Math.max(2, grid.length)))), seeds = grid.slice(0, n), lost = [];
    let cur = seeds; const order = [];
    while (cur.length > 1) {
      const next = [], out = [];
      for (let i = 0; i < cur.length / 2; i++) { const a = cur[i], b = cur[cur.length - 1 - i], pa = 0.5 + (a.sk - b.sk) * 1.4 + (rng() - 0.5) * 0.5; (pa >= 0.5 ? next : out).push(a); (pa >= 0.5 ? out : next).push(b); }
      lost.unshift(out.sort((x, y) => seeds.indexOf(x) - seeds.indexOf(y))); cur = next.sort((x, y) => seeds.indexOf(x) - seeds.indexOf(y));
    }
    order.push(cur[0]); for (const L of lost) order.push(...L);
    return order.concat(grid.slice(n));
  }
  /* survie (derby) : la dernière voiture en état de rouler gagne */
  function simSurvival(grid, rng) { return grid.map((c) => ({ c, t: (c.sk * 0.7 + rng() * 0.6) * (0.8 + (c.aggr || 0.5) * 0.4) })).sort((a, b) => b.t - a.t).map((o) => o.c); }
  /* freestyle : deux passages notés sur 10, le meilleur compte */
  function simFreestyle(grid, rng) { return grid.map((c) => ({ c, s: Math.max(4 + c.sk * 4 + (rng() - 0.5) * 3, 4 + c.sk * 4 + (rng() - 0.5) * 3) })).sort((a, b) => b.s - a.s).map((o) => o.c); }

  /* ---------- un week-end complet simulé (banc, carrière « Simuler ») ----------
     opts : { round, nRounds, ref, laps, seed, only : index de la dernière séance à simuler, keep : résultats déjà connus } */
  function simulate(cat, field, opts) {
    opts = opts || {}; const rng = mulberry32(((opts.seed || 1) ^ 0x3c6ef372) >>> 0 || 1), ref = opts.ref || 60, laps = opts.laps || 20, f = fmtOf(cat);
    const ses = program(cat, opts.round || 0, opts.nRounds), out = { cat, sessions: [], pts: new Map(), grid: field.slice(), race: null, sprint: null, stagePts: new Map() };
    const add = (id, p) => { if (p) out.pts.set(id, (out.pts.get(id) || 0) + p); };
    let grid = field.slice(), dnq = [];                     // sans qualifications : ordre reçu (championnat) ; dnq : éliminés du repêchage
    for (const s of ses) {
      const rec = { k: s.k, f: s.f, tag: s.tag || '' };
      if (s.k === 'q') { const r = simQualy(s.f, field, ref, rng); rec.order = r.map((o) => o.c); rec.t = r.map((o) => o.t); grid = rec.order.slice(); }
      else if (s.k === 'heats') { const h = simHeats(cat, grid, ref, rng, s.n || 2, Math.max(3, Math.round(laps * 0.25))); rec.order = h.order; rec.groups = h.heats.map((H) => H.length); grid = h.order.slice(); }
      else if (s.k === 'lcq') {                   // repêchage : les 8 derniers se disputent « keep » places en finale ; les autres sont DNQ
        const n = grid.length, safe = Math.max(1, n - 8), tail = simRace(cat, grid.slice(safe), ref, Math.max(3, Math.round(laps * 0.2)), rng).map((o) => o.c);
        rec.order = tail; rec.keep = s.keep; dnq = tail.slice(s.keep || 4); rec.dnq = dnq.slice(); grid = grid.slice(0, safe).concat(tail.slice(0, s.keep || 4));
      }
      else if (s.k === 'dq') { const r = field.map((c) => ({ c, s: 60 + c.sk * 35 + (rng() - 0.5) * 12 })).sort((a, b) => b.s - a.s); rec.order = r.map((o) => o.c); rec.score = r.map((o) => Math.round(o.s * 10) / 10); grid = rec.order.slice(); }
      else if (s.k === 'duels') { rec.order = simDuels(grid, rng); out.race = rec.order.map((c, i) => ({ c, pos: i + 1, out: false })); out.race.forEach((o) => add(o.c.id, points(cat, 'race', o.pos, false))); }
      else if (s.k === 'survival') { const h = []; const groups = [[], []]; grid.forEach((c, i) => groups[i % (s.n || 2)].push(c)); for (const g of groups) h.push(simSurvival(g, rng)); const keep = Math.ceil(grid.length / 2); grid = h.flatMap((g) => g.slice(0, Math.ceil(keep / h.length))).concat(h.flatMap((g) => g.slice(Math.ceil(keep / h.length)))); rec.order = grid.slice(); }
      else if (s.k === 'freestyle') { rec.order = simFreestyle(field, rng); rec.order.slice(0, 10).forEach((c, i) => add(c.id, BAREMES.monster[i] / 2)); out.freestyle = rec.order.slice(); }
      else if (s.k === 'sprint' || s.k === 'prefinal' || s.k === 'race') {
        let g = grid.slice(); if (s.rev) g = g.slice(0, s.rev).reverse().concat(g.slice(s.rev));
        if (s.k === 'race' && opts.gridPen) g = applyGridPen(g, opts.gridPen);
        const L = Math.max(2, Math.round(laps * (s.dist || 1))), r = cat === 'derby' ? simSurvival(g, rng).map((c, i) => ({ c, pos: i + 1, out: i > 0, lapsDone: L })) : simRace(cat, g, ref, L, rng);
        rec.order = r.map((o) => o.c); rec.grid = g.slice(); rec.res = r;
        if (s.k === 'sprint') { out.sprint = r; r.forEach((o) => add(o.c.id, points(cat, 'sprint', o.pos, o.out))); }
        else if (s.k === 'prefinal') grid = r.map((o) => o.c);
        else {
          if (dnq.length) { const base = r.length; dnq.forEach((c, i) => r.push({ c, pos: base + i + 1, out: false, dnq: true, lapsDone: 0 })); rec.order = r.map((o) => o.c); }
          out.race = r; r.forEach((o) => add(o.c.id, points(cat, 'race', o.pos, o.out)));
          if (flPoint(cat)) { const fl = r.filter((o) => !o.out).sort((a, b) => (a.fl || 1e9) - (b.fl || 1e9))[0]; if (fl && points(cat, 'race', fl.pos, false) > 0) { add(fl.c.id, 1); out.fl = fl.c.id; } }          // point du meilleur tour (simulé : meilleur tour tiré par simRace)
          if (f.stages && L >= 8) for (let st = 0; st < 2; st++) { const so = simRace(cat, g, ref, Math.max(2, Math.round(L * 0.25)), rng).filter((o) => !o.out); so.slice(0, 10).forEach((o, i) => { add(o.c.id, BAREMES.stage[i]); out.stagePts.set(o.c.id, (out.stagePts.get(o.c.id) || 0) + BAREMES.stage[i]); }); }
        }
      }
      out.sessions.push(rec);
    }
    if (!out.race && out.freestyle) out.race = out.freestyle.map((c, i) => ({ c, pos: i + 1, out: false }));
    out.grid = grid; return out;
  }
  /* pénalités de grille : { id: places } ; la voiture recule d'autant (bornée au fond) */
  function applyGridPen(order, pen) {
    const g = order.slice(), moved = Object.keys(pen || {}).map(Number).filter((id) => pen[id] > 0);
    for (const id of moved) { const i = g.findIndex((c) => (c.id != null ? c.id : c) === id); if (i < 0) continue; const [c] = g.splice(i, 1); g.splice(Math.min(g.length, i + pen[id]), 0, c); }
    return g;
  }
  /* noms des séances (affichage) */
  const NAMES = { q: 'Qualifications', sq: 'Qualifications sprint', hp: 'Qualifications et hyperpole', sprint: 'Course sprint', prefinal: 'Préfinale', semi: 'Demi-finales', race: 'Course',
    heats: 'Manches qualificatives', rxq: 'Manches qualificatives (4)', mrace: 'Courses à élimination', lcq: 'Repêchage', dq: 'Qualifications notées', duels: 'Duels', survival: 'Manches de survie', freestyle: 'Freestyle noté' };
  const QNAMES = { one: 'un tour lancé', time: 'une séance, le meilleur tour compte', two: 'deux manches d\'un tour (les 10 meilleurs en 2e manche)', hp: 'Q1 puis hyperpole (les 10 meilleurs, 5 par classe en multi-classes)', avg2: 'deux tours lancés, la moyenne compte (ovale)', fast: 'Q1, Fast 12 puis Fast 6', ko: 'élimination Q1, Q2, Q3', sess: 'élimination Q1, Q2, Q3', grp: 'groupes, puis duels entre les 8 meilleurs' };
  const name = (s) => T(NAMES[s.tag] || NAMES[s.k] || s.k);
  /* jouables au volant : qualifications, course sprint, course (et les duels du drift, joués comme la course) ; le reste est simulé */
  const playable = (s) => s.k === 'q' || !!RUN[s.k];

  /* =====================================================================
     Carrière : le week-end en cours (cr.wk)
     { s, r : saison et manche ; done : séances faites (index du programme) ; res : ta place par séance ;
       grid : ordre de départ fixé par les qualifications ou les manches (identifiants) ; pen : pénalités de grille de cette manche ;
       nextPen : celles de la manche suivante ; parc : parc fermé (réglages bloqués jusqu'à la course) }
     Les carrières de l'Histoire gardent leurs propres soirées (15zq, 15zu, 15zx) : le moteur ne s'y applique pas.
     ===================================================================== */
  const RUN = { sprint: 1, race: 1, duels: 1, prefinal: 1, heats: 1, survival: 1, lcq: 1, freestyle: 1 };          // A44/A47 : préfinale et demi-finales conduites ; volet C : manches qualificatives et de survie conduites ; volet B v6 : repêchage conduit si tu es dans les 8 derniers (sinon simulé pour les autres, tu es déjà en finale), freestyle monster conduit après la course
  const on = (cr) => !!cr && !cr.storyKey;
  const nR = (cr) => Career.races(cr);
  const prog = (cr) => program(cr.cat, cr.round, nR(cr));
  function state(cr) {
    const w = cr.wk;
    if (!w || w.s !== cr.season || w.r !== cr.round) cr.wk = { v: 2, s: cr.season, r: cr.round, done: [], res: {}, grid: null, pen: w && w.s === cr.season && w.r === cr.round - 1 ? w.nextPen || {} : {}, nextPen: {}, parc: 0 };
    else if (w.v !== 2) {          // week-end commencé quand les essais libres ouvraient le programme (sauf en derby) : les séances suivantes ont reculé d'un rang
      w.v = 2;
      if (discOf(cr.cat) !== 'derby') { w.done = w.done.map((i) => i - 1).filter((i) => i >= 0); const res = {}; for (const k in w.res) if (+k > 0) res[k - 1] = w.res[k]; w.res = res; }
    }
    return cr.wk;
  }
  function nextIdx(cr) { const w = state(cr), P = prog(cr); for (const s of P) if (!w.done.includes(s.i)) return s.i; return P.length; }
  /* repêchage : les 8 derniers de la grille des manches ; tu le conduis seulement si tu en es (sinon tu es déjà en finale) */
  const lcqSafe = (grid) => Math.max(1, (grid || []).length - 8);
  const lcqTail = (cr) => { const w = state(cr); return w.grid ? w.grid.slice(lcqSafe(w.grid)) : []; };
  const lcqMine = (cr) => lcqTail(cr).includes(0);
  function runIdx(cr) { const w = state(cr), P = prog(cr); for (const s of P) if (RUN[s.k] && !w.done.includes(s.i) && (s.k !== 'lcq' || lcqMine(cr))) return s.i; return -1; }
  const runSes = (cr) => { if (!on(cr)) return null; const i = runIdx(cr); return i < 0 ? null : prog(cr)[i]; };
  const mainIdx = (P) => { for (let i = P.length - 1; i >= 0; i--) if (P[i].k === 'race' || P[i].k === 'duels') return i; return P.length - 1; };
  const isMain = (cr, i) => i === mainIdx(prog(cr));
  const isLast = (cr) => cr.round >= nR(cr) - 1;
  /* la séance de qualifications à jouer avant la prochaine course (pas encore faite), sinon null */
  function qBefore(cr) { const w = state(cr), P = prog(cr), r = runIdx(cr); for (let i = r - 1; i >= 0 && !RUN[P[i].k]; i--) if (P[i].k === 'q' && !w.done.includes(i)) return P[i]; return null; }
  /* plateau à simuler : le niveau de chaque IA ; pour toi, ta forme des dernières manches.
     Audit 8 (lot A4) : ta forme vient de tes places (ta voiture y compte déjà) : ton tour simulé est celui de ta place dans le plateau,
     entre les tours seuls en piste des IA : forme 1 (tu gagnes) au 5e centile, près du meilleur ; forme 0 au 90e. Sans course jouée, tu
     tends vers le 7e ou 8e temps sur 22. Mené par l'IA dans ta voiture, il ne dépendait presque plus de ta forme (le talent ne fait plus
     que 0,4 à 0,8 % d'écart) : dans une carrière simulée de GT, un pilote en pleine forme finissait dernier, comme un pilote en méforme */
  const myForm = (cr) => { const f = (cr.coach && cr.coach.form) || []; return f.length ? 0.45 + 0.5 * f.reduce((a, b) => a + b, 0) / f.length : 0.7; };
  function fieldOf(G) {
    const cr = G.career, me = myForm(cr);
    const F = G.cars.filter((c) => !c.absent && cr.table[c.id]).map((c) => ({ id: c.id, car: c, sk: c === G.player ? me : c.ai ? c.ai.skill : 0.6, pace: c === G.player || !c.ai ? 1 : c.ai.pace || 1, aggr: c.ai ? c.ai.aggr : 0.5 }));
    const mine = F.find((f) => f.car === G.player), ts = mine && Track.total > 0 ? F.filter((f) => f !== mine && f.car.ai).map((f) => Qualy.solo(G, f.car).t).sort((a, b) => a - b) : [];
    if (ts.length) { const x = clamp(0.05 + 1.7 * (0.95 - me), 0, 1) * (ts.length - 1), i = Math.floor(x), j = Math.min(ts.length - 1, i + 1); mine.base = ts[i] + (ts[j] - ts[i]) * (x - i); }
    return F;
  }
  /* ---------- qui prend le départ quand il n'y a pas de place pour les 22 pilotes du championnat ----------
     Avant : ton écurie et celle de ton rival couraient toujours, les autres à tour de rôle, et les absents ne marquaient rien. En drift, seuls ton
     coéquipier et toi aviez des points de toute la saison ; en rallycross, quatre pilotes couraient tout et les autres une fois sur neuf.
     Maintenant les places se gagnent : qualify donne l'ordre des qualifiés de la manche (talent, voiture de l'écurie, forme du jour), et les non
     qualifiés sont classés derrière, avec les points de leur place (Game.settleRace) */
  const level = (cr, id) => { if (!id) return myForm(cr); const d = cr.drivers[id], t = Meta.teamOf(id, cr); return (d ? d.skill : 0.5) + 0.4 * ((cr.tr && cr.tr[t] != null ? cr.tr[t] : 0.6) - 0.6); };
  const sortBy = (ids, f) => ids.map((id) => [id, f(id)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  function qualify(cr) { const rng = rngOf(cr, 40), L = []; for (let id = 1; id < CFG.race.cars; id++) L.push(id); return sortBy(L, (id) => level(cr, id) + (rng() - 0.5) * 0.45); }
  /* ---------- drift : le tableau de 16, joué duel par duel ----------
     w.duel = { r : tour (0 à 3), b : les pilotes encore en lice (deux voisins se rencontrent), lost : les battus, du dernier tour au premier,
     rest : les non qualifiés, seed : l'ordre des qualifications }. Gagner fait passer au tour suivant ; perdre donne ta place à l'épreuve */
  const SEEDS = [0, 15, 7, 8, 3, 12, 4, 11, 1, 14, 6, 9, 2, 13, 5, 10], ROUNDS = ['Huitième de finale', 'Quart de finale', 'Demi-finale', 'Finale'];
  function duel(cr) {
    const w = state(cr); if (w.duel) return w.duel;
    const rng = rngOf(cr, 41), ids = []; for (let id = 0; id < CFG.race.cars; id++) ids.push(id);
    const s = sortBy(ids, (id) => level(cr, id) + (rng() - 0.5) * 0.45), me = s.indexOf(0), q = prog(cr).findIndex((x) => x.k === 'dq');
    if (me > 15) { s.splice(me, 1); s.splice(15, 0, 0); }          // mal qualifié : la dernière place du tableau
    if (q >= 0 && !w.done.includes(q)) { w.done.push(q); w.res[q] = me + 1; }
    return w.duel = { r: 0, b: SEEDS.map((i) => s[i]), lost: [], rest: s.slice(16), seed: s.slice(0, 16), leg: 0, sc: [0, 0], prox: [0, 0] };
  }
  const foe = (cr) => { const D = duel(cr); return D.b[D.b.indexOf(0) ^ 1]; };
  const beats = (cr, a, z, rng) => rng() < 1 / (1 + Math.exp(5 * (level(cr, z) - level(cr, a))));
  /* fin d'un duel : les autres duels du tour sont regardés en piste (winners : { index de paire : id du vainqueur },
     v7 spectateur réel) ; sans winners (simulation explicite, tours après ton élimination) ils sont simulés.
     null si tu passes au tour suivant, sinon le classement complet de l'épreuve */
  function duelStep(cr, won, winners) {
    const D = duel(cr); let mine = won, first = true;
    do {
      const rng = rngOf(cr, 50 + D.r), up = [], out = [];
      for (let i = 0; i < D.b.length; i += 2) { const a = D.b[i], z = D.b[i + 1], w = first && winners ? winners[i / 2] : null, x = w === a ? true : w === z ? false : beats(cr, a, z, rng), aw = a === 0 ? mine : z === 0 ? !mine : x; up.push(aw ? a : z); out.push(aw ? z : a); }
      first = false;
      D.lost.unshift(out.sort((a, z) => D.seed.indexOf(a) - D.seed.indexOf(z))); D.b = up; D.r++;
      if (up.length > 1 && up.includes(0)) return null;
    } while (D.b.length > 1);
    return D.b.concat(...D.lost, D.rest);
  }
  const stageName = (cr) => T(ROUNDS[clamp(duel(cr).r, 0, 3)]);
  function sanDuel(d) {
    if (!d || typeof d !== 'object' || ![0, 1, 2, 3].includes(d.r) || !Array.isArray(d.b) || d.b.length !== 16 >> d.r || !d.b.includes(0) || !Array.isArray(d.lost) || d.lost.length !== d.r || !d.lost.every(Array.isArray) || !Array.isArray(d.rest) || !Array.isArray(d.seed)) return null;
    const all = d.b.concat(...d.lost, d.rest), n = CFG.race.cars, ok = (L, k) => L.length === k && L.every((x, i) => Number.isInteger(x) && x >= 0 && x < n && L.indexOf(x) === i);
    const pair = (a) => (Array.isArray(a) && a.length === 2 ? a.map((x) => clamp(Math.round(+x || 0), 0, 400)) : [0, 0]);
    if (!(ok(all, n) && ok(d.seed, 16))) return null;
    const out = { r: d.r, b: d.b.slice(), lost: d.lost.map((L) => L.slice()), rest: d.rest.slice(), seed: d.seed.slice(), leg: [0, 1, 2].includes(d.leg) ? d.leg : 0, sc: pair(d.sc), prox: pair(d.prox) };
    /* duel décidé, autres duels du tour à regarder en piste (v7) : file bornée, paires du tableau courant seulement */
    if (d.pend && typeof d.pend === 'object' && Array.isArray(d.specQ)) {
      const q = d.specQ.slice(0, 7).map((e) => Array.isArray(e) && e.length === 8 ? e.map((x, k) => clamp(Math.round(+x || 0), 0, k < 2 ? n - 1 : k === 2 ? 3 : 400)) : null).filter((e) => e && out.b.includes(e[0]) && out.b.includes(e[1]) && e[0] !== e[1] && e[0] !== 0 && e[1] !== 0);
      if (q.length) { out.pend = { won: d.pend.won ? 1 : 0, foe: clamp(Math.round(+d.pend.foe || 0), 0, n - 1), sc: pair(d.pend.sc) }; out.specQ = q; out.specI = clamp(Math.round(+d.specI || 0), 0, q.length); }
    }
    return out;
  }
  /* temps de référence (Qualy.reference) sans changer l'IA de la voiture qui a servi à le mesurer */
  const refOf = (G) => { const c = G.cars[1], a = c && c.ai, r = Qualy.reference(G); if (c) c.ai = a || null; return r; };
  const rngOf = (cr, i) => mulberry32(((cr.seed ^ (cr.season * 7919 + cr.round * 104729 + (i + 1) * 15485863)) >>> 0) || 1);
  /* ordre de départ courant : celui du week-end s'il existe, sinon la grille posée par startRace (championnat) */
  function curGrid(G, F) {
    const w = state(G.career), byId = new Map(F.map((f) => [f.id, f])), out = [];
    if (w.grid) for (const id of w.grid) if (byId.has(id)) { out.push(byId.get(id)); byId.delete(id); }
    return out.concat([...byId.values()].sort((a, b) => a.car.rank - b.car.rank));
  }
  /* une séance simulée (pas la course principale : Game.wkSimRace) ; renvoie la place du joueur */
  function simSession(G, i) {
    const cr = G.career, w = state(cr), s = prog(cr)[i]; if (!s || w.done.includes(i)) return 0;
    if (s.k === 'dq') { duel(cr); return w.res[i]; }
    const rng = rngOf(cr, i), F = fieldOf(G), cur = curGrid(G, F), laps = (G.venue && G.venue.laps) || G.race.laps || 10;
    const ref = refOf(G);
    let order = null;
    if (s.k === 'q') order = simQualy(s.f, F, ref, rng).map((o) => o.c);
    else if (s.k === 'heats') order = simHeats(cr.cat, cur, ref, rng, s.n || 2, Math.max(3, Math.round(laps * 0.25))).order;
    else if (s.k === 'lcq') { const safe = lcqSafe(cur.map((f) => f.id)), tail = simRace(cr.cat, cur.slice(safe), ref, Math.max(3, Math.round(laps * 0.2)), rng).map((o) => o.c);
      w.dnq = tail.slice(s.keep || 4).map((f) => f.id); order = cur.slice(0, safe).concat(tail.slice(0, s.keep || 4)); w.lcqRes = tail.map((f) => f.id); }
    else if (s.k === 'survival') order = simSurvival(cur, rng);
    else if (s.k === 'prefinal') order = simRace(cr.cat, cur, ref, Math.max(2, Math.round(laps * (s.dist || 0.5))), rng).map((o) => o.c);
    else if (s.k === 'sprint') {
      const g = s.rev ? cur.slice(0, s.rev).reverse().concat(cur.slice(s.rev)) : cur, res = simRace(cr.cat, g, ref, Math.max(3, Math.round(laps * (s.dist || 0.35))), rng);
      Career.record(cr, res.map((o) => ({ id: o.c.id, out: o.out })), G.venue || Career.venue(cr), 'sprint'); order = res.map((o) => o.c);
      w.res[i] = order.findIndex((f) => f.id === 0) + 1; w.done.push(i);
      const v = G.venue || Career.venue(cr), won = Argent.pilot(cr) && !res.some((o) => o.c.id === 0 && o.out) ? Argent.round(Argent.prize(cr, w.res[i], v) * clamp(Argent.sprintLaps(v, s) / v.laps, 0.2, 1)) : 0;          // simulée, elle paie comme si tu l'avais courue (avant : rien)
      if (won) { cr.money += won; Inter.book(cr, 'race', won); Career2.mail(cr, 'OVALIA', 'Course sprint simulée', '{r} de la course sprint : prime de {m}.', { r: ord(w.res[i]), m: fmtMoney(won) }, true); }
      return w.res[i];          // l'ordre d'arrivée du sprint ne fait pas la grille de la course
    }
    w.done.push(i);
    if (s.k === 'q' && fmtOf(cr.cat).parc) w.parc = 1;
    if (s.k === 'q') Pilote.afterQualy(cr, order.findIndex((f) => f.id === 0) + 1, order.findIndex((f) => f.id === Pilote.mateOf(cr)) + 1, order.length);
    if (!order) return 0;
    w.grid = order.map((f) => f.id); w.res[i] = s.k === 'lcq' && w.dnq && w.dnq.includes(0) ? w.grid.length + w.dnq.indexOf(0) + 1 : order.findIndex((f) => f.id === 0) + 1; return w.res[i];
  }
  /* jusqu'à la séance i comprise (pas la course principale) */
  function simUpTo(G, i) { const cr = G.career; Temps.toRace(cr); for (let j = nextIdx(cr), k = 0; j <= i && j < prog(cr).length && k < 20; j = nextIdx(cr), k++) { if (isMain(cr, j)) break; simSession(G, j); } }
  /* ids de la grille de la prochaine course : ordre du week-end, grille inversée (sprint), pénalités ; base = ordre du championnat */
  /* grille inversée de la course principale : celle du week-end à part (RDV, 13e-catcareer.js), ou l'option de RÉGLAGES › Course (avant : elle retournait la
     grille affichée au QG, puis le départ remettait l'ordre des qualifications) */
  const invOf = (cr) => Career.venue(cr).inv || (Save.opt.revgrid && cr.cat !== 'drift' ? 8 : 0);
  function gridIds(cr, base) {
    const w = state(cr), s = runSes(cr), f = fmtOf(cr.cat);
    let ids = w.grid ? w.grid.filter((id) => base.includes(id)).concat(base.filter((id) => !w.grid.includes(id))) : base.slice();
    if (s && s.rev) ids = ids.slice(0, s.rev).reverse().concat(ids.slice(s.rev));
    if (s && s.k === 'race') { const n = invOf(cr); if (n) ids = ids.slice(0, n).reverse().concat(ids.slice(n)); }
    if (s && s.k === 'race' && f.gridPen) ids = applyGridPen(ids, w.pen);
    return ids;
  }
  /* la grille du week-end posée sur la piste (après des séances simulées ou les qualifications) */
  function applyGrid(G) {
    const cr = G.career, base = (G.wkBase || []).filter((id) => G.cars[id] && !G.cars[id].absent);          // l'ordre du championnat, avant toute inversion (avant : la grille déjà inversée, donc remise à l'endroit)
    for (const c of G.cars.filter((x) => !x.absent).sort((a, b) => a.rank - b.rank)) if (!base.includes(c.id)) base.push(c.id);
    Rules.regrid(G, gridIds(cr, base).map((id) => G.cars[id]).filter((c) => c && !c.absent));
  }
  /* DÉMARRER au QG : les séances simulées d'avant la course le sont ; true = jouer les qualifications d'abord */
  function go(G) {
    const cr = G.career, w = state(cr), P = prog(cr), r = runIdx(cr); if (r < 0) return false;
    for (let j = nextIdx(cr), k = 0; j < r && k < 20; j = nextIdx(cr), k++) {
      const s = P[j];
      if (s.k === 'q' && G.profile.opt.qualy) { G.wkQ = j; return true; }
      if (s.k === 'q') { w.done.push(j); if (fmtOf(cr.cat).parc) w.parc = 1; continue; }          // sans qualifications (règles) : grille du championnat
      simSession(G, j);
    }
    const s = P[r];
    if (s && s.k === 'race' && w.dnq && w.dnq.includes(0)) { G.toast(T('Non qualifié : la finale se court sans toi, tu seras classé derrière les finalistes'), 4200); G.wkSimRace(); return false; }
    if (s && s.k === 'duels') return false;          // tandem drift : le placement lead/chase de Fun2.start tient lieu de grille (applyGrid remettait le chase devant le lead)
    applyGrid(G); return false;
  }
  /* après les qualifications jouées (Qualy.showResults) : la grille est gardée, les manches suivantes simulées, les pénalités appliquées */
  function afterQualy(G) {
    const cr = G.career, w = state(cr), i = G.wkQ, f = fmtOf(cr.cat); G.wkQ = null; if (i == null || w.done.includes(i)) return;
    w.done.push(i); w.grid = G.qualyRes.map((r) => r.id); w.res[i] = G.qualyRes.findIndex((r) => r.id === 0) + 1;
    const got = Pilote.afterQualy(cr, w.res[i], G.qualyRes.findIndex((r) => r.id === Pilote.mateOf(cr)) + 1, G.qualyRes.length); G.qPieces = Argent.pilot(cr) ? got : 0;          // R5 : duel de qualifications avec le coéquipier, poles ; pièces gagnées, dites sous le classement
    if (fmtOf(cr.cat).parc) w.parc = 1;
    const r = runIdx(cr); for (let j = nextIdx(cr), k = 0; j < r && k < 20; j = nextIdx(cr), k++) simSession(G, j);
    const ids = gridIds(cr, w.grid), s = prog(cr)[r];
    applyGrid(G);
    /* le classement des qualifications reste tel quel (avant : il était remplacé par la grille de la course, inversée pour le sprint de la
       formule régionale, avec les temps des qualifications : le plus rapide paraissait 10e) ; la grille et son explication à part */
    G.qualyGrid = ids;
    G.qualyNote = s && s.rev ? T('{s} : les {n} premiers des qualifications partent dans l\'ordre inverse.', { s: name(s), n: s.rev }) : s && s.k === 'race' && invOf(cr) ? T('Grille inversée : les {n} premiers partent dans l\'ordre inverse.', { n: invOf(cr) }) : s && s.k === 'race' && f.gridPen && Object.keys(w.pen).some((id) => w.pen[id] > 0) ? T('Pénalités de grille (moteurs changés) appliquées.') : '';
    if (w.pen[0] && s && s.k === 'race') G.toast(T('Pénalité : {n} places sur la grille (moteur changé)', { n: w.pen[0] }), 3000);
  }
  /* avant Career.record : moteurs cassés → pénalité de grille à la manche suivante (séries qui en ont) */
  function beforeRecord(G, cr, kind) {
    const w = state(cr); if (kind !== 'race' || !fmtOf(cr.cat).gridPen) return;
    for (const c of G.cars) if (!c.absent && c.blown && cr.table[c.id]) w.nextPen[c.id] = 5;
  }
  /* après Career.record : séance de course marquée faite (sprint) ; freestyle d'après-course : conduit (w.freeRows, noté en piste)
     ou simulé quand la course elle-même a été simulée. Points : moitié du barème monster pour les 10 premiers du freestyle. */
  function afterRecord(G, cr, cs, kind, idx) {
    const w = cr.wk; if (!w) return;
    if (kind === 'sprint') { if (!w.done.includes(idx)) w.done.push(idx); w.res[idx] = cs.rank; return; }
    const P = program(cr.cat, w.r, nR(cr)), m = mainIdx(P);
    for (let j = m + 1; j < P.length; j++) if (P[j].k === 'freestyle' && !w.done.includes(j)) {
      w.done.push(j);
      if (w.freeRows && w.freeRows.length) {          // conduit : le classement vient des juges (score en piste)
        w.freeRows.slice(0, 10).forEach((r, k) => { const p = BAREMES.monster[k] / 2; if (cr.table[r.id]) cr.table[r.id].p += p; if (r.id === 0) { cs.pts += p; cs.freePts = p; } });
        const me = w.freeRows.findIndex((r) => r.id === 0);
        cs.free = me + 1; if (w.freeRows.every((r) => !r.pts)) cs.freeSim = true; cs.freeNote = me >= 0 ? w.freeRows[me].note : 0; cs.freeScore = me >= 0 ? w.freeRows[me].pts : 0; w.res[j] = cs.free;
        if (!cs.freeSim && cs.free === 1) { Career2.addFans(cr, { pct: 0.03, add: 250 }); cs.freePay = Argent.round(400 * ecoOf(cr)); }
        else if (!cs.freeSim && cs.free <= 3) { Career2.addFans(cr, { pct: 0.015, add: 120 }); cs.freePay = Argent.round(200 * ecoOf(cr)); }
      } else {          // course simulée : freestyle simulé, annoncé comme tel à l'écran des résultats
        const F = fieldOf(G), order = simFreestyle(F, mulberry32((cr.seed ^ (w.r * 7 + 0x51f)) >>> 0 || 1));
        order.slice(0, 10).forEach((c, k) => { const p = BAREMES.monster[k] / 2; cr.table[c.id].p += p; if (c.id === 0) cs.pts += p; });
        cs.free = order.findIndex((c) => c.id === 0) + 1; cs.freeSim = true; w.res[j] = cs.free;
      }
    }
  }
  /* texte du bouton DÉMARRER du QG : la prochaine séance au volant */
  function goLabel(cr) { const s = runSes(cr); if (Save.ceff(cr, 'qualy') && qBefore(cr)) return 'QUALIFICATIONS'; if (!s) return 'COURSE';
    if (s.k === 'duels') { const D = duel(cr); if (D.pend) return 'REGARDER LES AUTRES DUELS'; return ROUNDS[D.r].toUpperCase() + (D.leg === 2 ? ' · ONE MORE TIME' : ' · RUN ' + (D.leg + 1)); }
    return s.k === 'sprint' ? 'COURSE SPRINT' : s.k === 'prefinal' ? (s.tag === 'semi' ? 'DEMI-FINALES' : 'PRÉFINALE') : s.k === 'heats' ? 'MANCHE QUALIFICATIVE' : s.k === 'survival' ? 'MANCHE DE SURVIE' : s.k === 'lcq' ? 'REPÊCHAGE · DERNIÈRE CHANCE' : s.k === 'freestyle' ? 'FREESTYLE NOTÉ' : 'COURSE'; }
  /* ce qui fera la grille de la prochaine course : la dernière séance d'avant, et les qualifications seulement si la carrière en a */
  function gridNote(cr) {
    if (cr.cat === 'drift') return T('Départ : côte à côte, un contre un');
    const P = prog(cr), r = runIdx(cr), L = P.slice(0, r < 0 ? P.length : r).filter((s) => ['heats', 'prefinal', 'lcq', 'survival'].includes(s.k) || (s.k === 'q' && Save.ceff(cr, 'qualy'))), s = L[L.length - 1];
    const inv = P[r] && P[r].k === 'race' && invOf(cr) ? ' · ' + T('{n} premiers inversés', { n: invOf(cr) }) : '';
    const w = state(cr);
    if (w.dnq && w.dnq.includes(0)) return T('Non qualifié au repêchage : finale sans toi, classé derrière les finalistes');
    return (s ? T(s.k === 'q' ? 'Départ : résultat des qualifications' : s.k === 'prefinal' ? 'Départ : résultat de la préfinale' : s.k === 'lcq' ? 'Départ : manches et repêchage (4 transférés, les autres non qualifiés)' : 'Départ : résultat des manches qualificatives') : cr.round === 0 ? T('Départ : tirage au sort') : T('Départ : classement du championnat ({n})', { n: ord(Career.rankOf(cr, 0)) })) + inv;
  }
  /* sauvegarde : le week-end en cours, borné */
  function san(w) {
    if (!w || typeof w !== 'object') return null;
    const I = (x, a, b) => (Number.isInteger(x) && x >= a && x <= b ? x : a), ids = (a) => (Array.isArray(a) ? a.filter((x) => Number.isInteger(x) && x >= 0 && x < CFG.race.cars).filter((x, k, A) => A.indexOf(x) === k) : null);
    const pen = (o) => { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o).slice(0, CFG.race.cars)) { const id = +k; if (Number.isInteger(id) && id >= 0 && id < CFG.race.cars) r[id] = I(o[k], 0, 20); } return r; };
    const res = {}; if (w.res && typeof w.res === 'object') for (const k of Object.keys(w.res).slice(0, 12)) res[I(+k, 0, 11)] = I(w.res[k], 0, 99);
    const raceRes = w.raceRes && typeof w.raceRes === 'object' && Array.isArray(w.raceRes.order) ? { order: ids(w.raceRes.order) || [], out: ids(w.raceRes.out) || [], rank: I(w.raceRes.rank, 0, 99), passes: I(w.raceRes.passes, 0, 999), dmg: clamp(+w.raceRes.dmg || 0, 0, 100), spent: clamp(Math.round(+w.raceRes.spent || 0), 0, 1e7) } : null;
    const freeRows = Array.isArray(w.freeRows) ? w.freeRows.slice(0, CFG.race.cars).filter((r) => r && Number.isInteger(r.id) && r.id >= 0 && r.id < CFG.race.cars).map((r) => ({ id: r.id, pts: clamp(Math.round(+r.pts || 0), 0, 100000), note: clamp(+r.note || 0, 0, 10) })) : null;
    return { v: w.v === 2 ? 2 : 1, s: I(w.s, 1, 999), r: I(w.r, 0, 39), done: (ids(w.done) || []).filter((x) => x < 12), res, grid: ids(w.grid), pen: pen(w.pen), nextPen: pen(w.nextPen), parc: w.parc ? 1 : 0, duel: sanDuel(w.duel), dnq: ids(w.dnq), lcqRes: ids(w.lcqRes), raceRes, freeRows };
  }
  return { FORMATS, BAREMES, QPLAN, QLAPS, qCode, qKeeps, discOf, fmtOf, isSprint, program, qualyCode, points, flPoint, cutoffs, simulate, simQualy, simRace, simHeats, simDuels, applyGridPen, name, QNAMES, NAMES, playable,
    on, prog, state, level, qualify, duel, foe, beats, duelStep, stageName, ROUNDS, refOf, rngOf, nextIdx, runIdx, runSes, mainIdx, isMain, isLast, qBefore, fieldOf, simSession, simUpTo, gridIds, applyGrid, go, afterQualy, beforeRecord, afterRecord, goLabel, gridNote, san, lcqTail, lcqMine, lcqSafe, simFreestyle, raceResIds: (cr) => { const w = state(cr); return w.raceRes && w.raceRes.order && w.raceRes.order.length ? w.raceRes.order.slice() : null; } };
})();

/* ---------- carrière : séances simulées depuis le QG, course simulée ---------- */
Object.assign(Game, {
  /* « Simuler » au QG : toutes les séances jusqu'à i ; la course principale passe par wkSimRace (résultats, points, argent comme une course jouée) */
  wkSim(i) {
    const cr = this.career; if (!cr || !Weekend.on(cr)) return;
    if (Temps.left(cr) > 0) { Temps.toRace(cr); this.applyUpgrades(this.player); }          // les jours d'avant la course passent d'abord
    const ses = Weekend.prog(cr)[i], w0 = Weekend.state(cr);
    if (ses && ses.k === 'freestyle' && w0.done.includes(Weekend.mainIdx(Weekend.prog(cr)))) {          // course déjà conduite : seul le freestyle est simulé, le règlement suit
      this.hideHub(); this.startRace(this.raceSeed()); this.race.state = 'menu';
      const F = Weekend.fieldOf(this), order = Weekend.simFreestyle ? Weekend.simFreestyle(F, Weekend.rngOf(cr, i)) : F;
      this._freeRows = order.map((f) => ({ id: f.id, pts: 0, note: 0 }));
      this.freestyleEnd(); if (this.report) this.report.sim = true;
      return;
    }
    if (ses && ses.k === 'freestyle') i = Weekend.mainIdx(Weekend.prog(cr));          // simuler le freestyle : course et freestyle simulés ensemble
    Weekend.simUpTo(this, i);
    this.startRace(this.raceSeed()); this.race.state = 'menu'; cr.inRace = null;          // la grille et la distance de la prochaine course suivent le week-end ; rien ne roule encore
    if (Weekend.isMain(cr, i) && !Weekend.isLast(cr)) { if (Recit.due(cr, 'grid', cr.round + 1).length) { this.hideHub(); this.recitPlayDue('grid', cr.round + 1, () => this.wkSimRace()); } else this.wkSimRace(); return; }          // R6 : les scènes de grille du récit d'abord
    this.persist(); this.renderHub();
  },
  wkSimRace() {
    const cr = this.career, R = this.race, p = this.player; this.hideHub(); this.recitRace();          // R6 : pacte et rival du récit, comme une course jouée
    const dnq = Weekend.state(cr).dnq || [], F = Weekend.fieldOf(this).filter((f) => !dnq.includes(f.id)).sort((a, b) => a.car.rank - b.car.rank), i = this.wkRun ? this.wkRun.i : 0, rng = Weekend.rngOf(cr, i), ref = Weekend.refOf(this);
    if (this.wkRun && this.wkRun.k === 'duels') return this.wkSimDuels();
    const res = Weekend.simRace(cr.cat, F, ref, R.laps, rng), gp = Weekend.fmtOf(cr.cat).gridPen; let fin = 0;
    for (const o of res) {
      const c = o.c.car; c.out = o.out; c.gone = o.out; c.group.visible = !o.out; c.finished = !o.out; c.finishPos = o.out ? 0 : ++fin; c.finishTime = o.out ? NaN : o.t;
      c.dist = (o.out ? o.lapsDone : R.laps) * Track.total - (o.out ? 0 : fin * 10); c.lapNo = o.out ? Math.max(1, o.lapsDone) : R.laps; c.blown = !!(o.out && gp && rng() < 0.35);          // distances décroissantes : à égalité de tours, le classement suit l'ordre d'arrivée simulé, pas l'ordre de grille
    }
    dnq.forEach((id, k) => { const c = this.cars[id]; if (!c) return; c.out = false; c.gone = false; c.finished = true; c.finishPos = res.length + k + 1; c.finishTime = NaN; c.dist = 0; c.lapNo = 1; });          // non qualifiés : classés derrière les finalistes, dans l'ordre du repêchage
    R.state = 'finished'; R.finishCount = fin; R.endT = 3; this.resT = 9; this.passes = 0;          // endT 3 : écran de résultats tout de suite (pas de tour d'honneur à regarder)
    this.updateRanking(); this._wkSim = true; try { this.settle(); } finally { this._wkSim = false; } if (this.report) this.report.sim = true;
    AI.make(p, this.rng, p.pj.lat, false); p.ctrl = (c, dt) => AI.control(c, dt, this);
  },
  /* le reste du tableau de drift, simulé duel par duel (2 runs notés, One More Time si totaux à 2 pts près) */
  wkSimDuels() {
    const cr = this.career, R = this.race, p = this.player; let won, foe, r, order;
    do {
      foe = Weekend.foe(cr); r = Weekend.duel(cr).r; const D = Weekend.duel(cr), rng = Weekend.rngOf(cr, 60 + r);
      D.sc = [0, 0];
      for (let leg = 0; ; leg++) {
        D.sc[0] += clamp(Math.round(52 + Weekend.level(cr, 0) * 38 + (rng() - 0.5) * 22), 0, 100);
        D.sc[1] += clamp(Math.round(52 + Weekend.level(cr, foe) * 38 + (rng() - 0.5) * 22), 0, 100);
        if (leg === 0) continue;
        if (leg === 1 && Math.abs(D.sc[0] - D.sc[1]) <= 2) continue;
        break;
      }
      won = D.sc[0] > D.sc[1] || (D.sc[0] === D.sc[1] && D.seed.indexOf(0) < D.seed.indexOf(foe));
      delete D.pend; delete D.specQ; delete D.specI;          // « Simuler » explicite : les autres duels sont simulés, annoncés comme tels
      order = Weekend.duelStep(cr, won); D.leg = 0; D.sc = [0, 0]; D.prox = [0, 0];
    } while (!order);
    this._tour = { order, r, foe, won };
    for (const c of this.cars) { if (c.absent) continue; const me = c === p; c.out = c.gone = false; c.finished = true; c.finishPos = me === won ? 1 : 2; c.finishTime = c.finishPos; c.dist = R.laps * Track.total; c.lapNo = R.laps; }
    R.state = 'finished'; R.finishCount = 2; R.endT = 3; this.resT = 9; this.passes = 0;
    this.updateRanking(); this._wkSim = true; try { this.settle(); } finally { this._wkSim = false; } if (this.report) this.report.sim = true;
    AI.make(p, this.rng, p.pj.lat, false); p.ctrl = (c, dt) => AI.control(c, dt, this);
  },
  /* fin d'un duel conduit, appelé par Game.settle : vrai quand le tableau continue (ni points ni argent encore) ; sinon le classement de l'épreuve
     est prêt dans _tour et la manche se règle normalement */
  duelEnd() {
    const s = this.wkRun, cr = this.career; if (this.mode !== 'career' || this.special || !s || s.k !== 'duels' || !Weekend.on(cr)) return false;
    if (this.report) return true; if (this._tour) return false;
    this.updateRanking();
    const p = this.player, D = Weekend.duel(cr), foe = Weekend.foe(cr), r = D.r, run = this._driftRun || (typeof Fun2 !== 'undefined' && Fun2.finish ? Fun2.finish(this) : null);
    const me = run ? run.me : 0, fo = run ? run.foe : 0;          // sans notes mesurées : double zéro, le run se refait (avant : 70/40 inventés)
    if (run && run.spec && D.pend && D.specQ) return this.specDuelEnd(D, run);          // v7 : run spectateur d'un autre duel du tableau
    D.sc = D.sc || [0, 0]; D.prox = D.prox || [0, 0];
    const hold = (extra) => {
      cr.inRace = null;
      this.report = { tour: Object.assign({ r, foe: this.cars[foe].name, next: this.cars[foe].name, leg: D.leg, sc: D.sc.slice(), run: [me, fo] }, extra || {}), rank: 1, out: false, retired: false, payPos: 0, passes: 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: this.profile.money };
      this.persist(); return true;
    };
    if (me === 0 && fo === 0 && D.leg < 2) return hold({ rerun: true });          // double zéro : on refait le run, rôles inchangés
    D.sc[0] += me; D.sc[1] += fo; D.prox[0] += run ? run.meProx : 0; D.prox[1] += run ? run.foeProx : 0;
    if (D.leg === 0) { D.leg = 1; return hold({}); }          // run 2 : rôles inversés
    if (D.leg === 1 && Math.abs(D.sc[0] - D.sc[1]) <= 2) { D.leg = 2; return hold({ omt: true }); }          // One More Time
    const won = D.sc[0] > D.sc[1] || (D.sc[0] === D.sc[1] && (D.prox[0] > D.prox[1] || (D.prox[0] === D.prox[1] && D.seed.indexOf(0) < D.seed.indexOf(foe))));
    const sc = D.sc.slice();
    /* v7 : les autres duels du tour se regardent en piste (runs IA réels, notes mesurées), plus de tirage abstrait.
       File : [a, z, leg, scA, scB, proxA, proxB, paire] par duel, sauvegardée bornée (sanDuel). */
    const others = [];
    for (let i2 = 0; i2 < D.b.length; i2 += 2) if (D.b[i2] !== 0 && D.b[i2 + 1] !== 0) others.push([D.b[i2], D.b[i2 + 1], 0, 0, 0, 0, 0, i2 / 2]);
    D.leg = 0; D.sc = [0, 0]; D.prox = [0, 0];
    if (others.length && !this._wkSim) {
      D.pend = { won: won ? 1 : 0, foe, sc }; D.specQ = others; D.specI = 0;
      cr.inRace = null;
      this.report = { tour: { r, foe: this.cars[foe].name, next: this.cars[others[0][0]].name + ' – ' + this.cars[others[0][1]].name, leg: 0, sc, run: [me, fo], duelWon: won, spec: true, specN: others.length }, rank: 1, out: false, retired: false, payPos: 0, passes: 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: this.profile.money };
      this.persist(); return true;
    }
    const order = Weekend.duelStep(cr, won);
    if (order) { this._tour = { order, r, foe, won, sc }; return false; }
    cr.inRace = null;
    this.report = { tour: { r, foe: this.cars[foe].name, next: this.cars[Weekend.foe(cr)].name, leg: 0, sc, run: [me, fo], duelWon: true }, rank: 1, out: false, retired: false, payPos: 0, passes: 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: this.profile.money };
    this.persist(); return true;
  },
  /* v7 : fin d'un run spectateur ; enchaîne les runs/duels, puis résout le tour avec les vainqueurs mesurés en piste */
  specDuelEnd(D, run) {
    const cr = this.career, e = D.specQ[D.specI]; if (!e) { delete D.pend; delete D.specQ; delete D.specI; return true; }
    if (!(run.me === 0 && run.foe === 0 && e[2] < 2)) { e[3] += run.me; e[4] += run.foe; e[5] += run.meProx || 0; e[6] += run.foeProx || 0; e[2]++; }          // double zéro : run refait, rôles inchangés
    if (e[2] === 2 && Math.abs(e[3] - e[4]) <= 2) e[2] = 3;          // One More Time spectateur (leg 2 : a remène, comme toi)
    const r = D.r, pend = D.pend, done = e[2] >= 3 || (e[2] === 2 && Math.abs(e[3] - e[4]) > 2);
    if (!done || D.specI + 1 < D.specQ.length) {
      if (done) D.specI++;
      const nx = D.specQ[D.specI];
      cr.inRace = null;
      this.report = { tour: { r, foe: this.cars[pend.foe].name, next: this.cars[nx[0]].name + ' – ' + this.cars[nx[1]].name, leg: nx[2] === 3 ? 2 : nx[2], sc: pend.sc, run: [run.me, run.foe], duelWon: !!pend.won, spec: true, specN: D.specQ.length - D.specI }, rank: 1, out: false, retired: false, payPos: 0, passes: 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: this.profile.money };
      this.persist(); return true;
    }
    const winners = {};
    for (const q of D.specQ) winners[q[7]] = q[3] > q[4] || (q[3] === q[4] && (q[5] > q[6] || (q[5] === q[6] && D.seed.indexOf(q[0]) < D.seed.indexOf(q[1])))) ? q[0] : q[1];
    const won = !!pend.won, foe = pend.foe, sc = pend.sc;
    delete D.pend; delete D.specQ; delete D.specI;
    const order = Weekend.duelStep(cr, won, winners);
    if (order) { this._tour = { order, r, foe, won, sc }; return false; }
    cr.inRace = null;
    this.report = { tour: { r, foe: this.cars[foe].name, next: this.cars[Weekend.foe(cr)].name, leg: 0, sc, run: [run.me, run.foe], duelWon: true }, rank: 1, out: false, retired: false, payPos: 0, passes: 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: this.profile.money };
    this.persist(); return true;
  },
  /* v7 : lance le prochain run spectateur (faux s'il n'y en a pas) */
  specLaunch() {
    const cr = this.career; if (!cr || !Weekend.on(cr)) return false;
    const D = Weekend.duel(cr); if (!D.pend || !D.specQ || !D.specQ[D.specI]) return false;
    const e = D.specQ[D.specI], sk = (id) => clamp(0.15 + Weekend.level(cr, id) * 0.75, 0.1, 0.95);
    Fun2.spectate({ a: e[0], z: e[1], leg: e[2] === 3 ? 2 : e[2], nameA: this.cars[e[0]].name, nameB: this.cars[e[1]].name, skillA: sk(e[0]), skillB: sk(e[1]) });
    $('results').classList.remove('on'); this.hideHub(); this.startRace(this.raceSeed()); this.race.state = 'menu'; this._specLaunch = true; try { this.beginRace(); } finally { this._specLaunch = false; } return true;
  },
  prefinalEnd() {
    const s = this.wkRun, cr = this.career; if (this.mode !== 'career' || this.special || !s || s.k !== 'prefinal' || !Weekend.on(cr)) return false;
    if (this.report) return true;
    this.updateRanking();
    const w = Weekend.state(cr), order = this.order.filter((c) => !c.absent).map((c) => c.id);
    if (!w.done.includes(s.i)) w.done.push(s.i);
    w.grid = order; w.res[s.i] = order.indexOf(0) + 1; cr.inRace = null;
    this.report = { prefinal: { name: Weekend.name(s) }, rank: w.res[s.i], out: !!this.player.out, retired: !!this.player.out, payPos: 0, passes: this.passes || 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: this.profile.money };
    this.persist(); return true;
  },
  /* volet C : fin de manche qualificative ou de survie conduite. Comme la préfinale : ni points, ni argent, ni manche
     avancée ; le classement devient la grille de la séance suivante (demi-finales, repêchage simulé ou finale). */
  heatEnd() {
    const s = this.wkRun, cr = this.career; if (this.mode !== 'career' || this.special || !s || (s.k !== 'heats' && s.k !== 'survival') || !Weekend.on(cr)) return false;
    if (this.report) return true;
    this.updateRanking();
    const w = Weekend.state(cr), order = this.order.filter((c) => !c.absent).map((c) => c.id);
    if (!w.done.includes(s.i)) w.done.push(s.i);
    w.grid = order; w.res[s.i] = order.indexOf(0) + 1; cr.inRace = null;
    this.report = { heat: { name: Weekend.name(s), survival: s.k === 'survival' }, rank: w.res[s.i], out: !!this.player.out && !this.derby, retired: !!this.player.out && !this.derby, payPos: 0, passes: this.passes || 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: this.profile.money };
    this.persist(); return true;
  },
  /* volet B v6 : fin du repêchage conduit. Les 4 premiers passent en finale (grille derrière les qualifiés directs),
     les autres sont non qualifiés : classés derrière les finalistes, points de leur place. Ni points ni argent ici. */
  lcqEnd() {
    const s = this.wkRun, cr = this.career; if (this.mode !== 'career' || this.special || !s || s.k !== 'lcq' || !Weekend.on(cr)) return false;
    if (this.report) return true;
    this.updateRanking();
    const w = Weekend.state(cr), tail = Weekend.lcqTail(cr), safe = (w.grid || []).slice(0, Weekend.lcqSafe(w.grid));
    const order = this.order.filter((c) => !c.absent && tail.includes(c.id)).map((c) => c.id);
    for (const id of tail) if (!order.includes(id)) order.push(id);
    const keep = s.keep || 4;
    if (!w.done.includes(s.i)) w.done.push(s.i);
    w.lcqRes = order.slice(); w.dnq = order.slice(keep); w.grid = safe.concat(order.slice(0, keep));
    const myLcq = order.indexOf(0) + 1, transferred = myLcq <= keep;
    w.res[s.i] = transferred ? w.grid.indexOf(0) + 1 : w.grid.length + w.dnq.indexOf(0) + 1;
    cr.inRace = null;
    if (transferred) Career2.addFans(cr, { pct: 0.01, add: 80 });
    this.report = { lcq: { rank: myLcq, keep, transferred, gridPos: w.grid.indexOf(0) + 1 }, rank: myLcq, out: !!this.player.out, retired: !!this.player.out, payPos: 0, passes: this.passes || 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: this.profile.money };
    this.persist(); return true;
  },
  /* volet B v6 : course monster terminée, freestyle conduit à suivre : le règlement attend (points, argent, manche).
     Le classement de la course est gardé dans w.raceRes (sauvegardé : un rechargement ne le perd pas). */
  monsterHoldEnd() {
    const s = this.wkRun, cr = this.career; if (this.mode !== 'career' || this.special || !s || s.k !== 'race' || !Weekend.on(cr) || this._wkSim) return false;
    const P = Weekend.prog(cr), free = P.find((x) => x.k === 'freestyle');
    if (!free) return false;
    if (this.report) return true;
    this.updateRanking();
    const w = Weekend.state(cr);
    if (w.done.includes(free.i)) return false;
    if (!w.done.includes(s.i)) w.done.push(s.i);
    const order = this.order.filter((c) => !c.absent);
    w.raceRes = { order: order.map((c) => c.id), out: order.filter((c) => c.out).map((c) => c.id), rank: this.player.out ? 0 : (this.player.finishPos || this.player.rank), passes: this.passes || 0, dmg: this.player.dmg || 0, spent: this.raceSpent || 0 };
    w.res[s.i] = w.raceRes.rank; cr.inRace = null;
    this.report = { monsterHold: { rank: w.raceRes.rank }, rank: w.raceRes.rank, out: !!this.player.out, retired: !!this.player.out, payPos: 0, passes: this.passes || 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: this.profile.money };
    this.persist(); return true;
  },
  /* fin du freestyle conduit : classement des juges gardé, classement de la course restauré, règlement complet */
  freestyleEnd() {
    const s = this.wkRun, cr = this.career; if (this.mode !== 'career' || this.special || !s || s.k !== 'freestyle' || !Weekend.on(cr)) return false;
    if (this.report) return true;
    const w = Weekend.state(cr);
    w.freeRows = this._freeRows && this._freeRows.length ? this._freeRows.slice()
      : this.cars.filter((c) => !c.absent).map((c) => ({ id: c.id, pts: Math.round(c.f2score || 0), note: 0 })).sort((a, b) => b.pts - a.pts);
    const rr = w.raceRes;
    if (rr && rr.order && rr.order.length) {
      rr.order.forEach((id, i) => { const c = this.cars[id]; if (!c) return; const out = rr.out.includes(id); c.out = out; c.gone = false; c.absent = false; c.group.visible = true; c.finished = !out; c.finishPos = out ? 0 : i + 1; c.finishTime = out ? NaN : (i + 1) * 10; c.dist = (out ? 0.5 : 1) * this.race.laps * Track.total - i * 10; c.lapNo = this.race.laps; c.rank = i + 1; });
      this.player.dmg = rr.dmg; this.passes = rr.passes; this.raceSpent = rr.spent;
    }
    this.updateRanking();
    const was = Progres.before(this); this.settleRace(); Progres.settle(this, was);          // points course + freestyle (afterRecord), argent, fans, manche avancée
    return true;
  },
  resTour() {          // appelé par Game.drawResults
    const r = this.report;
    if (r && r.lcq) {
      $('resTitle').textContent = T('REPÊCHAGE');
      $('resSub').textContent = r.lcq.transferred ? T('{r} du repêchage : tu es en finale, départ P{g}', { r: ord(r.lcq.rank), g: r.lcq.gridPos }) : T('{r} du repêchage : non qualifié, la finale se court sans toi', { r: ord(r.lcq.rank) });
      $('againTxt').textContent = T('RETOUR AU QG'); $('btnGarage').textContent = T('RETOUR AU QG');
      const h = '<div class="note">' + T('Les {k} premiers du repêchage passent en finale ; les autres sont classés derrière les finalistes, avec les points de leur place.', { k: r.lcq.keep }) + '</div>', rg = $('resGains');
      if (rg._h !== h) { rg._h = h; rg.innerHTML = h; }
      return;
    }
    if (r && r.monsterHold) {
      $('resTitle').textContent = T('COURSE TERMINÉE');
      $('resSub').textContent = (r.out ? T('Abandon en course') : T('Tu termines {r} de la course', { r: ord(r.rank) })) + ' · ' + T('place au freestyle noté : 100 s, tremplins, backflip, donuts, combos');
      $('againTxt').textContent = T('FREESTYLE NOTÉ'); $('btnGarage').textContent = T('RETOUR AU QG');
      const h = '<div class="note">' + T('Les points et l\'argent du week-end arrivent après le freestyle : moitié du barème pour les 10 premiers des juges.') + '</div>', rg = $('resGains');
      if (rg._h !== h) { rg._h = h; rg.innerHTML = h; }
      return;
    }
    if (r && (r.prefinal || r.heat)) {          // A44/A47 ; volet C : manche qualificative ou de survie
      $('resTitle').textContent = (r.prefinal || r.heat).name.toUpperCase();
      $('resSub').textContent = T(r.out ? 'Abandon : tu partiras du fond de la grille de la finale' : r.heat ? '{r} : ta place de départ pour la suite du week-end' : '{r} : ta place de départ en finale', { r: ord(r.rank) });
      $('againTxt').textContent = T('RETOUR AU QG'); $('btnGarage').textContent = T('RETOUR AU QG');
      const h = '<div class="note">' + T(r.heat ? 'La manche ne rapporte ni points ni argent : elle fait la grille de la suite du week-end.' : 'La préfinale ne rapporte ni points ni argent : elle fait la grille de la finale.') + '</div>', rg = $('resGains');
      if (rg._h !== h) { rg._h = h; rg.innerHTML = h; }
      return;
    }
    if (r && r.career && r.career.freeSim) { const rg = $('resGains'), h = '<div class="note">' + T('Freestyle simulé (course simulée) : tu termines {r} des juges.', { r: ord(r.career.free) }) + '</div>'; if (rg && rg._h !== h) { rg._h = h; rg.innerHTML = h; } return; }
    const x = r && r.tour; if (!x) return; const nm = T(Weekend.ROUNDS[x.r]);
    if (x.next && x.spec) {          // v7 : ton duel est décidé, les autres se regardent en piste
      $('resTitle').textContent = T(x.duelWon ? 'DUEL GAGNÉ' : 'DUEL PERDU');
      $('resSub').textContent = nm + ' · ' + T('total du duel : {a} – {b}', { a: x.sc ? x.sc[0] : 0, b: x.sc ? x.sc[1] : 0 }) + ' · ' + T('les autres duels se courent en piste, notes mesurées');
      $('againTxt').textContent = T('REGARDER LES AUTRES DUELS'); $('btnGarage').textContent = T('RETOUR AU QG');
      const h = '<h3>' + T('LE TABLEAU') + '</h3><div class="g tot"><span>' + T('Prochain duel spectateur') + '</span><em>' + escH(x.next) + '</em></div><div class="note">' + T('Runs IA réels, 1 tour, rôles inversés au run 2 ; touche X pour passer un run. Rien n\'est tiré au hasard.') + '</div>', rg = $('resGains');
      if (rg._h !== h) { rg._h = h; rg.innerHTML = h; }
      return;
    }
    if (x.next) {
      const sameDuel = !x.duelWon;
      $('resTitle').textContent = T(x.omt ? 'ONE MORE TIME !' : x.rerun ? 'DOUBLE ZÉRO : ON REFAIT LE RUN' : sameDuel ? 'RUN 1 TERMINÉ' : 'DUEL GAGNÉ');
      $('resSub').textContent = nm + ' · ' + (x.run ? T('run : {a} – {b} · total : {c} – {d}', { a: x.run[0], b: x.run[1], c: x.sc ? x.sc[0] : x.run[0], d: x.sc ? x.sc[1] : x.run[1] }) : T('{n} est éliminé', { n: x.foe }));
      $('againTxt').textContent = sameDuel ? (x.omt ? T('ONE MORE TIME !') : T('RUN 2 : RÔLES INVERSÉS')) : T(Weekend.ROUNDS[x.r + 1]).toUpperCase(); $('btnGarage').textContent = T('RETOUR AU QG');
      const h = '<h3>' + T('LE TABLEAU') + '</h3><div class="g tot"><span>' + T(sameDuel ? 'Prochain run contre' : Weekend.ROUNDS[x.r + 1]) + '</span><em>' + escH(x.next) + '</em></div><div class="note">' + T(sameDuel ? 'Le duel se joue sur les deux runs (lead puis chase) ; totaux à 2 points près : One More Time.' : 'Les points et l\'argent arrivent à la fin du tableau : plus tu vas loin, plus ils montent.') + '</div>', rg = $('resGains');
      if (rg._h !== h) { rg._h = h; rg.innerHTML = h; }
    } else {
      $('resTitle').textContent = T(x.won ? 'VICTOIRE !' : 'ÉLIMINÉ');
      $('resSub').textContent = nm + ' · ' + T(x.won ? '{n} est battu : l\'épreuve est à toi' : 'battu par {n} · {r} de l\'épreuve sur {k}', { n: x.foe, r: ord(r.rank), k: CFG.race.cars }) + (x.sc ? ' · ' + T('total du duel : {a} – {b}', { a: x.sc[0], b: x.sc[1] }) : '');
    }
  },
  againTour() { const r = this.report; if (!(((r && r.tour && r.tour.next) || (r && r.monsterHold)) && this.mode === 'career')) return false; if (r && r.tour && r.tour.spec) return this.specLaunch(); $('results').classList.remove('on'); this.hideHub(); this.startRace(this.raceSeed()); this.race.state = 'menu'; this.beginRace(); return true; },
  backTour() { const r = this.report; if (!(((r && r.tour && r.tour.next) || (r && r.monsterHold)) && this.mode === 'career')) return false; $('results').classList.remove('on'); this.enterHub(); return true; },
  /* carte du QG : le programme du week-end, séance par séance */
  wkCardHtml() {
    const cr = this.career, w = Weekend.state(cr), P = Weekend.prog(cr), nx = Weekend.nextIdx(cr), f = Weekend.fmtOf(cr.cat), sprintWk = P.length && P[0].sprintWk;
    const chip = (a, t, on) => '<div class="chip' + (on ? ' on' : '') + '" data-hx="' + a + '" role="button">' + t + '</div>';
    let h = '<div class="hcard"><h3>' + T('LE WEEK-END') + (sprintWk ? ' · ' + T('FORMAT SPRINT') : '') + '</h3>';
    for (const s of P) {
      const done = w.done.includes(s.i), cur = s.i === nx, main = Weekend.isMain(cr, s.i);
      let sub = s.k === 'q' ? T(Weekend.QNAMES[s.f]) : s.k === 'sprint' ? T('{n} tours · points pour les {k} premiers', { n: Math.max(3, Math.round(this.venue.laps * (s.dist || 0.35))), k: (Weekend.BAREMES[s.pts] || []).length })
        : s.k === 'prefinal' ? T('{n} tours · son résultat fait la grille de la finale', { n: Math.max(3, Math.round(this.venue.laps * (s.dist || 0.5))) }) : s.k === 'heats' ? T('Ta manche : {n} tours au volant, son résultat fait la grille de la suite', { n: Math.max(3, Math.round(this.venue.laps * (s.dist || 0.45))) }) : s.k === 'survival' ? T('Ta manche de survie au volant : les survivants partent devant en finale') : s.k === 'lcq' ? T('Les 8 derniers des manches se disputent 4 places en finale ; si tu y es, tu conduis ton repêchage, les autres sont non qualifiés') : s.k === 'freestyle' ? T('Après la course, au volant : 100 s notées, tremplins, backflip, donuts, combos ; moitié du barème pour les 10 premiers') : s.k === 'duels' ? Weekend.stageName(cr) + ' · ' + escH(this.cars[Weekend.foe(cr)].name) + ' · ' + T('tandem lead/chase en 2 runs, proximité notée') : main ? CatCareer.dist(this.career, this.venue) + (f.stages ? ' · ' + T('manches : points pour les 10 premiers') : '') : T('Simulée (niveau des pilotes)');
      if (main && f.gridPen && w.pen[0]) sub += ' · ' + T('pénalité : {n} places', { n: w.pen[0] });
      if (s.k === 'q' && f.parc) sub += ' · ' + T('parc fermé ensuite');
      let act = '';
      if (done) act = '<span class="tg">' + (w.res[s.i] ? 'P' + w.res[s.i] : '✓') + '</span>';
      else if (cur || s.i > nx) {
        if (main && Weekend.isLast(cr)) act = '<span class="tg">' + T('à courir') + '</span>';
        else act = chip('wksim:' + s.i, T('Simuler'));
      }
      h += '<div class="wkstep' + (done ? ' done' : '') + (cur ? ' cur' : '') + '"><b>' + (s.i + 1) + '</b><div><span>' + Weekend.name(s) + '</span><small>' + sub + '</small></div><div class="qchips">' + act + '</div></div>';
    }
    if (w.parc) h += '<div class="note">' + T('Parc fermé : les réglages de la voiture sont bloqués jusqu\'à la course.') + '</div>';
    return h + '</div>';
  }
});          // v7 : au QG, un tableau en attente de spectateur repart sur les autres duels, pas sur ton duel déjà décidé
{ const br = Game.beginRace; Game.beginRace = function () { if (!this._specLaunch && this.mode === 'career' && !this.special && this.race.state === 'menu' && Weekend.on(this.career) && Weekend.duel(this.career).pend) return this.specLaunch(); return br.call(this); }; }

Object.assign(I18N.en, {
  'Non qualifié : la finale se court sans toi, tu seras classé derrière les finalistes': 'Not qualified: the final runs without you, you will be classified behind the finalists',
  'REPÊCHAGE': 'LAST CHANCE QUALIFIER',
  '{r} du repêchage : tu es en finale, départ P{g}': '{r} in the LCQ: you are in the final, starting P{g}',
  '{r} du repêchage : non qualifié, la finale se court sans toi': '{r} in the LCQ: not qualified, the final runs without you',
  'Les {k} premiers du repêchage passent en finale ; les autres sont classés derrière les finalistes, avec les points de leur place.': 'The top {k} in the LCQ transfer to the final; the others are classified behind the finalists, with the points of their place.',
  'COURSE TERMINÉE': 'RACE OVER',
  'Abandon en course': 'Retired from the race',
  'Tu termines {r} de la course': 'You finish {r} in the race',
  'place au freestyle noté : 100 s, tremplins, backflip, donuts, combos': 'now the scored freestyle: 100s, ramps, backflip, donuts, combos',
  'Les points et l\'argent du week-end arrivent après le freestyle : moitié du barème pour les 10 premiers des juges.': 'Weekend points and money come after the freestyle: half points for the judges top 10.',
  'ONE MORE TIME !': 'ONE MORE TIME!',
  'DOUBLE ZÉRO : ON REFAIT LE RUN': 'DOUBLE ZERO: RUN IT AGAIN',
  'RUN 1 TERMINÉ': 'RUN 1 DONE',
  'run : {a} – {b} · total : {c} – {d}': 'run: {a} – {b} · total: {c} – {d}',
  'RUN 2 : RÔLES INVERSÉS': 'RUN 2: ROLES SWAPPED',
  'Prochain run contre': 'Next run against',
  'Le duel se joue sur les deux runs (lead puis chase) ; totaux à 2 points près : One More Time.': 'The duel is decided over two runs (lead then chase); totals within 2 points: One More Time.',
  'Les 8 derniers des manches se disputent 4 places en finale ; si tu y es, tu conduis ton repêchage, les autres sont non qualifiés': 'The last 8 from the heats fight for 4 places in the final; if you are one of them, you drive your LCQ, the others do not qualify',
  'Après la course, au volant : 100 s notées, tremplins, backflip, donuts, combos ; moitié du barème pour les 10 premiers': 'After the race, at the wheel: 100 scored seconds, ramps, backflip, donuts, combos; half points for the top 10',
  'tandem lead/chase en 2 runs, proximité notée': 'lead/chase tandem over 2 runs, proximity scored',
  'Non qualifié au repêchage : finale sans toi, classé derrière les finalistes': 'Not qualified in the LCQ: final without you, classified behind the finalists',
  'Départ : manches et repêchage (4 transférés, les autres non qualifiés)': 'Start: heats and LCQ (4 transfer, the others do not qualify)',
  'DUEL PERDU': 'DUEL LOST', 'REGARDER LES AUTRES DUELS': 'WATCH THE OTHER DUELS',
  'les autres duels se courent en piste, notes mesurées': 'the other duels run on track, scores measured',
  'Prochain duel spectateur': 'Next spectated duel',
  'Runs IA réels, 1 tour, rôles inversés au run 2 ; touche X pour passer un run. Rien n\'est tiré au hasard.': 'Real AI runs, 1 lap, roles swapped in run 2; X skips a run. Nothing is drawn at random.'
});
Object.assign(I18N.en, {
  'REPÊCHAGE · DERNIÈRE CHANCE': 'LAST CHANCE QUALIFIER', 'FREESTYLE NOTÉ': 'SCORED FREESTYLE',
  'HUITIÈME DE FINALE · RUN 1': 'ROUND OF 16 · RUN 1', 'HUITIÈME DE FINALE · RUN 2': 'ROUND OF 16 · RUN 2', 'HUITIÈME DE FINALE · ONE MORE TIME': 'ROUND OF 16 · ONE MORE TIME',
  'QUART DE FINALE · RUN 1': 'QUARTER-FINAL · RUN 1', 'QUART DE FINALE · RUN 2': 'QUARTER-FINAL · RUN 2', 'QUART DE FINALE · ONE MORE TIME': 'QUARTER-FINAL · ONE MORE TIME',
  'DEMI-FINALE · RUN 1': 'SEMI-FINAL · RUN 1', 'DEMI-FINALE · RUN 2': 'SEMI-FINAL · RUN 2', 'DEMI-FINALE · ONE MORE TIME': 'SEMI-FINAL · ONE MORE TIME',
  'FINALE · RUN 1': 'FINAL · RUN 1', 'FINALE · RUN 2': 'FINAL · RUN 2', 'FINALE · ONE MORE TIME': 'FINAL · ONE MORE TIME',
  'total du duel : {a} – {b}': 'duel total: {a} – {b}',
  'Freestyle simulé (course simulée) : tu termines {r} des juges.': 'Simulated freestyle (simulated race): you finish {r} with the judges.'
});

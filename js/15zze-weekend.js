'use strict';
/* =====================================================================
   Refonte R4 · Week-end au format réel de chaque série
   - FORMATS : tableau de données, une entrée par discipline (22) : séances du week-end, format des qualifications, barème de points,
     manches (stock-cars), week-end sprint, parc fermé, pénalités de grille, phase finale à élimination. Aucun code de jeu dedans.
   - Weekend : le moteur qui lit ce tableau. Chaque séance peut être jouée, raccourcie ou simulée :
       · jouée : essais (essais libres), qualifications (Qualy, avec le format de la série), course sprint, préfinale, course ;
       · raccourcie : la même séance, plus courte (1 tour d'essais, sprint et préfinale à moitié de distance) ;
       · simulée : résultat tiré du niveau de chaque pilote (même modèle de temps que les qualifications de 15c-rules.js).
     Les manches qualificatives (karting, terre, rallycross, tondeuses), le repêchage, les duels de drift, la survie du derby et le
     freestyle des monster trucks sont simulés : on joue la finale.
   - Points : Weekend.points(cat, kind, rang, abandon) ; la carrière (Career.record) et le banc lisent le même barème.
   Noms de séries, de pilotes et de circuits : inventés. On reprend les formats et les barèmes, pas les noms.
   ===================================================================== */
const Weekend = (() => {
  /* ---------- barèmes ---------- */
  const seq = (a, b, n) => { const o = []; for (let i = 0; i < n; i++) o.push(Math.max(b, a - i)); return o; };
  const BAREMES = {
    gp: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],                                  // monoplaces, GT, prototypes, électrique (règlement 2025)
    sprint8: [8, 7, 6, 5, 4, 3, 2, 1],                                         // course sprint du Grand Prix
    freg: [10, 8, 6, 5, 4, 3, 2, 1],                                           // course sprint de la formule régionale (grille inversée)
    cup: [40].concat(seq(35, 1, 39)),                                          // stock-cars : 40 au vainqueur, puis 35, 34… 1 ; les abandons sont classés
    stage: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1],                                    // points de manche (10 premiers)
    indy: [50, 40, 35, 32, 30, 28, 26, 24, 22, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5],
    kart: [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
    dirt: [60, 56, 52, 49, 46, 43, 40, 38, 36, 34, 32, 30, 28, 26, 24, 22, 20, 18, 16, 14, 12, 10],
    rx: [30, 24, 20, 16, 13, 10, 8, 6, 4, 2],
    drift: [100, 88, 76, 76, 64, 64, 64, 64, 48, 48, 48, 48, 48, 48, 48, 48],
    derby: [30, 25, 21, 18, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
    monster: [20, 18, 16, 14, 12, 10, 8, 6, 4, 2]
  };
  /* ---------- séances ---------- */
  const fp = (n) => ({ k: 'fp', n: n || 1 });
  const q = (f, o) => Object.assign({ k: 'q', f }, o || {});        // f : one (un tour) · two (deux rondes, ovale) · sess (séance) · grp (groupes) · ko (Q1 Q2 Q3)
  const run = (k, o) => Object.assign({ k }, o || {});              // sprint · prefinal · race (jouables) ; heats · lcq · duels · survival · freestyle (simulées)
  const RACE = run('race');
  /* ---------- formats par discipline ---------- */
  const FORMATS = {
    gp: { pts: 'gp', dnf: 0, parc: true, twoComp: true, gridPen: true, ses: [fp(3), q('ko'), RACE],
      sprint: { every: 4, at: 2, ses: [fp(1), q('ko', { tag: 'sq' }), run('sprint', { pts: 'sprint8', dist: 0.33 }), q('ko'), RACE] } },
    freg: { pts: 'gp', dnf: 0, parc: true, ses: [fp(1), q('sess'), run('sprint', { pts: 'freg', dist: 0.6, rev: 10 }), RACE] },
    fe: { pts: 'gp', dnf: 0, parc: true, ses: [fp(2), q('grp'), RACE] },
    gt: { pts: 'gp', dnf: 0, ses: [fp(2), q('sess'), RACE], sprint: { every: 4, at: 2, ses: [fp(1), q('sess'), run('sprint', { pts: 'gp', dist: 0.5 }), RACE] } },
    proto: { pts: 'gp', dnf: 0, endu: true, ses: [fp(2), q('sess'), RACE] },
    hyper: { pts: 'gp', dnf: 0, endu: true, ses: [fp(3), q('sess', { tag: 'hp' }), RACE], sprint: { every: 4, at: 2, ses: [fp(1), q('sess'), run('sprint', { pts: 'gp', dist: 0.5 }), RACE] } },
    indy: { pts: 'indy', dnf: 'class', ses: [fp(2), q('two'), RACE], sprint: { every: 4, at: 2, ses: [fp(1), q('two'), run('sprint', { pts: 'sprint8', dist: 0.35 }), RACE] } },
    stock: { pts: 'cup', dnf: 'class', stages: true, playoffs: true, ses: [fp(1), q('two'), RACE] },
    truck: { pts: 'cup', dnf: 'class', stages: true, playoffs: true, ses: [fp(1), q('two'), RACE] },
    retro: { pts: 'cup', dnf: 'class', ses: [fp(1), q('one'), RACE] },          // R14 : pas de manches à points (elles datent de 2017)
    late: { pts: 'cup', dnf: 'class', ses: [fp(1), q('one'), run('heats', { n: 2 }), RACE] },
    legends: { pts: 'cup', dnf: 'class', ses: [fp(1), run('heats', { n: 2 }), RACE] },
    kart: { pts: 'kart', dnf: 0, ses: [fp(1), q('sess'), run('heats', { n: 3 }), run('prefinal', { dist: 0.5 }), RACE] },
    mower: { pts: 'kart', dnf: 0, ses: [fp(1), run('heats', { n: 2 }), RACE] },
    dirt: { pts: 'dirt', dnf: 'class', ses: [fp(1), q('one'), run('heats', { n: 3 }), run('lcq', { keep: 4 }), RACE] },
    sprint: { pts: 'dirt', dnf: 'class', ses: [fp(1), q('one'), run('heats', { n: 3 }), run('lcq', { keep: 4 }), RACE] },
    midget: { pts: 'dirt', dnf: 'class', ses: [fp(1), q('one'), run('heats', { n: 3 }), run('lcq', { keep: 4 }), RACE] },
    smod: { pts: 'dirt', dnf: 'class', ses: [fp(1), run('heats', { n: 3 }), run('lcq', { keep: 4 }), RACE] },
    rx: { pts: 'rx', dnf: 0, ses: [fp(1), run('heats', { n: 4, tag: 'rxq' }), run('prefinal', { dist: 0.6, tag: 'semi' }), RACE] },
    drift: { pts: 'drift', dnf: 0, ses: [fp(1), run('dq'), run('duels')] },
    derby: { pts: 'derby', dnf: 'class', ses: [run('survival', { n: 2 }), RACE] },
    monster: { pts: 'monster', dnf: 0, ses: [fp(1), run('heats', { n: 2, tag: 'mrace' }), RACE, run('freestyle')] }
  };
  const CAT2DISC = { mod: 'dirt', endu: 'proto' };
  const discOf = (cat) => CAT2DISC[cat] || cat;
  const fmtOf = (disc) => FORMATS[discOf(disc)] || FORMATS.gt;
  /* week-end sprint : une manche sur quatre (la 3e, la 7e…), jamais la dernière */
  const isSprint = (cat, round, nRounds) => { const f = fmtOf(cat); return !!(f.sprint && round % f.sprint.every === f.sprint.at && (nRounds == null || round < nRounds - 1)); };
  function program(cat, round, nRounds) { const f = fmtOf(cat), sp = isSprint(cat, round, nRounds); return (sp ? f.sprint.ses : f.ses).map((s, i) => Object.assign({ i, sprintWk: sp }, s)); }
  /* format des qualifications pour Qualy (15c-rules.js, 15o-rules2.js) : 0 un tour · 1 séance de 3 tours · 2 élimination Q1/Q2/Q3 */
  const QFMT = { one: 0, two: 0, sess: 1, grp: 1, ko: 2 };
  function qualyFmt(cat) { const s = fmtOf(cat).ses.find((x) => x.k === 'q'); return s ? QFMT[s.f] : -1; }
  /* points d'une place : kind = race · sprint · stage ; les abandons : 0, ou classés après les arrivants selon la série */
  function points(cat, kind, rank, out) {
    const f = fmtOf(cat), sp = kind === 'sprint' ? (f.sprint && f.sprint.ses.find((s) => s.k === 'sprint') || f.ses.find((s) => s.k === 'sprint') || {}).pts : null;
    const tab = BAREMES[kind === 'stage' ? 'stage' : sp || f.pts] || BAREMES.gp;
    if (!rank || rank < 1) return 0;
    if (out && f.dnf === 0) return 0;
    return tab[rank - 1] || 0;
  }
  /* seuils de l'élimination en 3 parties (15o-rules2.js lit cette règle) : 10 voitures en Q3, les autres éliminées à parts égales en Q1 et Q2
     (20 → 15/10, 22 → 16/10) ; petit plateau : 27 % éliminés à chaque partie */
  const cutoffs = (n) => { if (n >= 14) { const o = Math.floor((n - 10) / 2); return { q2: n - o, q3: 10 }; } const o1 = Math.max(1, Math.floor(n * 0.27)); return { q2: n - o1, q3: n - 2 * o1 }; };

  /* ---------- simulation ---------- *
     field : [{ id, sk (0..1), pace (≈1), aggr (0..1) }] ; ref : temps d'un tour de référence (s) ; rng : tirage déterministe */
  const lapOf = (c, ref, rng, spread) => ref * (1 + 0.045 * (1 - c.sk)) / (c.pace || 1) * (1 + (rng() - 0.5) * (spread || 0.006));
  const byT = (a, b) => a.t - b.t;
  function simQualy(f, field, ref, rng) {
    const one = (c) => ({ c, t: lapOf(c, ref, rng) });
    if (f === 'one') return field.map(one).sort(byT);
    if (f === 'sess') return field.map((c) => ({ c, t: Math.min(lapOf(c, ref, rng), lapOf(c, ref, rng), lapOf(c, ref, rng)) })).sort(byT);
    if (f === 'two') {          // ovale : tout le monde un tour, les 10 meilleurs repartent pour une 2e ronde qui fixe les 10 premières places
      const r1 = field.map(one).sort(byT), top = r1.slice(0, Math.min(10, r1.length)).map((o) => one(o.c)).sort(byT);
      return top.concat(r1.slice(top.length));
    }
    if (f === 'grp') {          // deux groupes ; les 4 meilleurs de chaque groupe en duels (on garde le meilleur temps du duel)
      const A = [], B = []; field.forEach((c, i) => (i % 2 ? B : A).push(one(c))); A.sort(byT); B.sort(byT);
      const k = Math.min(4, A.length, B.length), duel = A.slice(0, k).concat(B.slice(0, k)).map((o) => ({ c: o.c, t: Math.min(o.t, lapOf(o.c, ref, rng)) })).sort(byT);
      const rest = A.slice(k).concat(B.slice(k)).sort(byT); return duel.concat(rest);
    }
    // ko : Q1 tout le monde, Q2 et Q3 les rescapés ; la grille : Q3, puis les éliminés de Q2, puis ceux de Q1
    const n = field.length, cut = cutoffs(n), s1 = field.map(one).sort(byT), s2 = s1.slice(0, cut.q2).map((o) => one(o.c)).sort(byT), s3 = s2.slice(0, cut.q3).map((o) => one(o.c)).sort(byT);
    return s3.concat(s2.slice(cut.q3), s1.slice(cut.q2));
  }
  /* une course : temps total = tours × tour + écarts du départ ; abandon possible (taux par discipline) */
  const DNF = { derby: 0.5, monster: 0.12, rx: 0.08, drift: 0, kart: 0.05, mower: 0.05, dirt: 0.08, sprint: 0.1, midget: 0.08, smod: 0.08 };
  function simRace(cat, grid, ref, laps, rng) {
    const d = discOf(cat), pDnf = DNF[d] != null ? DNF[d] : 0.06, n = grid.length;
    return grid.map((c, i) => {
      const lap = lapOf(c, ref, rng, 0.004), out = rng() < pDnf * (0.6 + (c.aggr || 0.5) * 0.8) * Math.min(1, laps / 10 + 0.4);
      return { c, t: lap * laps + i * 0.35 * (1 + rng()), out, lapsDone: out ? Math.floor(rng() * laps) : laps };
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
    let grid = field.slice();                     // sans qualifications : ordre reçu (championnat)
    for (const s of ses) {
      const rec = { k: s.k, f: s.f, tag: s.tag || '' };
      if (s.k === 'fp') rec.order = field.map((c) => ({ c, t: Math.min(lapOf(c, ref, rng), lapOf(c, ref, rng)) })).sort(byT).map((o) => o.c);
      else if (s.k === 'q') { const r = simQualy(s.f, field, ref, rng); rec.order = r.map((o) => o.c); rec.t = r.map((o) => o.t); grid = rec.order.slice(); }
      else if (s.k === 'heats') { const h = simHeats(cat, grid, ref, rng, s.n || 2, Math.max(3, Math.round(laps * 0.25))); rec.order = h.order; rec.groups = h.heats.map((H) => H.length); grid = h.order.slice(); }
      else if (s.k === 'lcq') {                   // repêchage : les places du fond se jouent ; les « keep » premiers passent devant les autres éliminés
        const n = grid.length, safe = Math.max(1, n - 8), tail = simRace(cat, grid.slice(safe), ref, Math.max(3, Math.round(laps * 0.2)), rng).map((o) => o.c);
        rec.order = tail; rec.keep = s.keep; grid = grid.slice(0, safe).concat(tail);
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
          out.race = r; r.forEach((o) => add(o.c.id, points(cat, 'race', o.pos, o.out)));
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
  const NAMES = { fp: 'Essais libres', q: 'Qualifications', sq: 'Qualifications sprint', hp: 'Qualifications et hyperpole', sprint: 'Course sprint', prefinal: 'Préfinale', semi: 'Demi-finales', race: 'Course',
    heats: 'Manches qualificatives', rxq: 'Manches qualificatives (4)', mrace: 'Courses à élimination', lcq: 'Repêchage', dq: 'Qualifications notées', duels: 'Duels', survival: 'Manches de survie', freestyle: 'Freestyle noté' };
  const QNAMES = { one: 'un tour lancé', two: 'deux rondes (les 10 meilleurs en 2e ronde)', sess: 'séance, meilleur tour', grp: 'deux groupes puis duels', ko: 'élimination Q1, Q2, Q3' };
  const name = (s) => T(NAMES[s.tag] || NAMES[s.k] || s.k) + (s.k === 'fp' && s.n > 1 ? ' (' + s.n + ')' : '');
  /* jouables au volant : essais, qualifications, course sprint, course (et les duels du drift, joués comme la course) ; le reste est simulé */
  const playable = (s) => s.k === 'fp' || s.k === 'q' || !!RUN[s.k];

  /* =====================================================================
     Carrière : le week-end en cours (cr.wk)
     { s, r : saison et manche ; done : séances faites (index du programme) ; res : ta place par séance ;
       grid : ordre de départ fixé par les qualifications ou les manches (identifiants) ; pen : pénalités de grille de cette manche ;
       nextPen : celles de la manche suivante ; parc : parc fermé (réglages bloqués jusqu'à la course) }
     Les carrières de l'Histoire gardent leurs propres soirées (15zq, 15zu, 15zx) : le moteur ne s'y applique pas.
     ===================================================================== */
  const RUN = { sprint: 1, race: 1, duels: 1 };
  const on = (cr) => !!cr && !cr.storyKey;
  const nR = (cr) => Career.races(cr);
  const prog = (cr) => program(cr.cat, cr.round, nR(cr));
  function state(cr) {
    const w = cr.wk;
    if (!w || w.s !== cr.season || w.r !== cr.round) cr.wk = { s: cr.season, r: cr.round, done: [], res: {}, grid: null, pen: w && w.s === cr.season && w.r === cr.round - 1 ? w.nextPen || {} : {}, nextPen: {}, parc: 0 };
    return cr.wk;
  }
  function nextIdx(cr) { const w = state(cr), P = prog(cr); for (const s of P) if (!w.done.includes(s.i)) return s.i; return P.length; }
  function runIdx(cr) { const w = state(cr), P = prog(cr); for (const s of P) if (RUN[s.k] && !w.done.includes(s.i)) return s.i; return -1; }
  const runSes = (cr) => { if (!on(cr)) return null; const i = runIdx(cr); return i < 0 ? null : prog(cr)[i]; };
  const mainIdx = (P) => { for (let i = P.length - 1; i >= 0; i--) if (P[i].k === 'race' || P[i].k === 'duels') return i; return P.length - 1; };
  const isMain = (cr, i) => i === mainIdx(prog(cr));
  const isLast = (cr) => cr.round >= nR(cr) - 1;
  /* la séance de qualifications à jouer avant la prochaine course (pas encore faite), sinon null */
  function qBefore(cr) { const w = state(cr), P = prog(cr), r = runIdx(cr); for (let i = r - 1; i >= 0 && !RUN[P[i].k]; i--) if (P[i].k === 'q' && !w.done.includes(i)) return P[i]; return null; }
  /* plateau à simuler : le niveau de chaque IA ; pour toi, ta forme des dernières manches */
  function fieldOf(G) {
    const cr = G.career, form = (cr.coach && cr.coach.form) || [], me = form.length ? 0.45 + 0.5 * form.reduce((a, b) => a + b, 0) / form.length : 0.7;
    return G.cars.filter((c) => !c.absent && cr.table[c.id]).map((c) => ({ id: c.id, car: c, sk: c === G.player ? me : c.ai ? c.ai.skill : 0.6, pace: c === G.player || !c.ai ? 1 : c.ai.pace || 1, aggr: c.ai ? c.ai.aggr : 0.5 }));
  }
  /* temps de référence (Qualy.reference) sans changer l'IA de la voiture qui a servi à le mesurer */
  const refOf = (G) => { const c = G.cars[1], a = c && c.ai, r = Qualy.reference(G); if (a) c.ai = a; return r; };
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
    const rng = rngOf(cr, i), F = fieldOf(G), cur = curGrid(G, F), laps = (G.venue && G.venue.laps) || G.race.laps || 10;
    const ref = s.k === 'fp' ? 0 : refOf(G);
    let order = null;
    if (s.k === 'q') order = simQualy(s.f, F, ref, rng).map((o) => o.c);
    else if (s.k === 'heats') order = simHeats(cr.cat, cur, ref, rng, s.n || 2, Math.max(3, Math.round(laps * 0.25))).order;
    else if (s.k === 'lcq') { const safe = Math.max(1, cur.length - 8); order = cur.slice(0, safe).concat(simRace(cr.cat, cur.slice(safe), ref, Math.max(3, Math.round(laps * 0.2)), rng).map((o) => o.c)); }
    else if (s.k === 'dq') order = F.map((c) => ({ c, s: 60 + c.sk * 35 + (rng() - 0.5) * 12 })).sort((a, b) => b.s - a.s).map((o) => o.c);
    else if (s.k === 'survival') order = simSurvival(cur, rng);
    else if (s.k === 'prefinal') order = simRace(cr.cat, cur, ref, Math.max(2, Math.round(laps * (s.dist || 0.5))), rng).map((o) => o.c);
    else if (s.k === 'sprint') {
      const g = s.rev ? cur.slice(0, s.rev).reverse().concat(cur.slice(s.rev)) : cur, res = simRace(cr.cat, g, ref, Math.max(3, Math.round(laps * (s.dist || 0.35))), rng);
      Career.record(cr, res.map((o) => ({ id: o.c.id, out: o.out })), G.venue || Career.venue(cr), 'sprint'); order = res.map((o) => o.c);
      w.res[i] = order.findIndex((f) => f.id === 0) + 1; w.done.push(i); return w.res[i];          // l'ordre d'arrivée du sprint ne fait pas la grille de la course
    }
    w.done.push(i);
    if (s.k === 'q' && fmtOf(cr.cat).parc) w.parc = 1;
    if (s.k === 'fp') { w.res[i] = 0; w.dev = (w.dev || 0) + Pilote.practice(cr, 0, Pilote.progOf(cr), true); }          // R5 : essais passés, peu de points de développement
    if (s.k === 'q') Pilote.afterQualy(cr, order.findIndex((f) => f.id === 0) + 1, order.findIndex((f) => f.id === Pilote.mateOf(cr)) + 1);
    if (!order) return 0;
    w.grid = order.map((f) => f.id); w.res[i] = order.findIndex((f) => f.id === 0) + 1; return w.res[i];
  }
  /* jusqu'à la séance i comprise (pas la course principale) */
  function simUpTo(G, i) { const cr = G.career; for (let j = nextIdx(cr), k = 0; j <= i && j < prog(cr).length && k < 20; j = nextIdx(cr), k++) { if (isMain(cr, j)) break; simSession(G, j); } }
  /* ids de la grille de la prochaine course : ordre du week-end, grille inversée (sprint), pénalités ; base = ordre du championnat */
  function gridIds(cr, base) {
    const w = state(cr), s = runSes(cr), f = fmtOf(cr.cat);
    let ids = w.grid ? w.grid.filter((id) => base.includes(id)).concat(base.filter((id) => !w.grid.includes(id))) : base.slice();
    if (s && s.rev) ids = ids.slice(0, s.rev).reverse().concat(ids.slice(s.rev));
    if (s && s.k === 'race' && f.gridPen) ids = applyGridPen(ids, w.pen);
    return ids;
  }
  /* la grille du week-end posée sur la piste (après des séances simulées ou les qualifications) */
  function applyGrid(G) {
    const cr = G.career, base = G.cars.filter((c) => !c.absent).sort((a, b) => a.rank - b.rank).map((c) => c.id);
    Rules.regrid(G, gridIds(cr, base).map((id) => G.cars[id]).filter((c) => c && !c.absent));
  }
  /* DÉMARRER au QG : les essais non roulés sont passés, les séances simulées le sont ; true = jouer les qualifications d'abord */
  function go(G) {
    const cr = G.career, w = state(cr), P = prog(cr), r = runIdx(cr); if (r < 0) return false;
    for (let j = nextIdx(cr), k = 0; j < r && k < 20; j = nextIdx(cr), k++) {
      const s = P[j];
      if (s.k === 'q' && G.profile.opt.qualy) { G.wkQ = j; return true; }
      if (s.k === 'fp' || s.k === 'q') { w.done.push(j); if (s.k === 'q' && fmtOf(cr.cat).parc) w.parc = 1; continue; }          // sans qualifications (règles) : grille du championnat
      simSession(G, j);
    }
    applyGrid(G); return false;
  }
  /* après les qualifications jouées (Qualy.showResults) : la grille est gardée, les manches suivantes simulées, les pénalités appliquées */
  function afterQualy(G) {
    const cr = G.career, w = state(cr), i = G.wkQ; G.wkQ = null; if (i == null || w.done.includes(i)) return;
    w.done.push(i); w.grid = G.qualyRes.map((r) => r.id); w.res[i] = G.qualyRes.findIndex((r) => r.id === 0) + 1;
    Pilote.afterQualy(cr, w.res[i], G.qualyRes.findIndex((r) => r.id === Pilote.mateOf(cr)) + 1);          // R5 : duel de qualifications avec le coéquipier, poles
    if (fmtOf(cr.cat).parc) w.parc = 1;
    const r = runIdx(cr); for (let j = nextIdx(cr), k = 0; j < r && k < 20; j = nextIdx(cr), k++) simSession(G, j);
    const before = G.qualyRes.slice(), t = new Map(before.map((o) => [o.id, o.t])), ids = gridIds(cr, w.grid);
    applyGrid(G);
    G.qualyRes = ids.map((id, k) => { const c = G.cars[id]; return { id, name: c.name, num: c.num, t: t.has(id) ? t.get(id) : Infinity, pos: k + 1 }; });
    if (w.pen[0] && prog(cr)[r] && prog(cr)[r].k === 'race') G.toast(T('Pénalité : {n} places sur la grille (moteur changé)', { n: w.pen[0] }), 3000);
  }
  /* avant Career.record : moteurs cassés → pénalité de grille à la manche suivante (séries qui en ont) */
  function beforeRecord(G, cr, kind) {
    const w = state(cr); if (kind !== 'race' || !fmtOf(cr.cat).gridPen) return;
    for (const c of G.cars) if (!c.absent && c.blown && cr.table[c.id]) w.nextPen[c.id] = 5;
  }
  /* après Career.record : séance de course marquée faite (sprint), séances d'après la course (freestyle) simulées */
  function afterRecord(G, cr, cs, kind, idx) {
    const w = cr.wk; if (!w) return;
    if (kind === 'sprint') { if (!w.done.includes(idx)) w.done.push(idx); w.res[idx] = cs.rank; return; }
    const P = program(cr.cat, w.r, nR(cr)), m = mainIdx(P);
    for (let j = m + 1; j < P.length; j++) if (P[j].k === 'freestyle') {
      const F = fieldOf(G), order = simFreestyle(F, mulberry32((cr.seed ^ (w.r * 7 + 0x51f)) >>> 0 || 1));
      order.slice(0, 10).forEach((c, k) => { const p = BAREMES.monster[k] / 2; cr.table[c.id].p += p; if (c.id === 0) cs.pts += p; });
      cs.free = order.findIndex((c) => c.id === 0) + 1;
    }
  }
  /* texte du bouton DÉMARRER du QG */
  function goLabel(cr) { const s = runSes(cr); return !s ? 'COURSE' : s.k === 'sprint' ? 'COURSE SPRINT' : s.k === 'duels' ? 'DUELS' : 'COURSE'; }
  /* sauvegarde : le week-end en cours, borné */
  function san(w) {
    if (!w || typeof w !== 'object') return null;
    const I = (x, a, b) => (Number.isInteger(x) && x >= a && x <= b ? x : a), ids = (a) => (Array.isArray(a) ? a.filter((x) => Number.isInteger(x) && x >= 0 && x < CFG.race.cars).filter((x, k, A) => A.indexOf(x) === k) : null);
    const pen = (o) => { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o).slice(0, CFG.race.cars)) { const id = +k; if (Number.isInteger(id) && id >= 0 && id < CFG.race.cars) r[id] = I(o[k], 0, 20); } return r; };
    const res = {}; if (w.res && typeof w.res === 'object') for (const k of Object.keys(w.res).slice(0, 12)) res[I(+k, 0, 11)] = I(w.res[k], 0, 99);
    return { s: I(w.s, 1, 999), r: I(w.r, 0, 39), done: (ids(w.done) || []).filter((x) => x < 12), res, grid: ids(w.grid), pen: pen(w.pen), nextPen: pen(w.nextPen), parc: w.parc ? 1 : 0 };
  }
  return { FORMATS, BAREMES, QFMT, discOf, fmtOf, isSprint, program, qualyFmt, points, cutoffs, simulate, simQualy, simRace, simHeats, simDuels, applyGridPen, name, QNAMES, NAMES, playable,
    on, prog, state, refOf, rngOf, nextIdx, runIdx, runSes, mainIdx, isMain, isLast, qBefore, fieldOf, simSession, simUpTo, gridIds, applyGrid, go, afterQualy, beforeRecord, afterRecord, goLabel, san };
})();

/* ---------- carrière : séances simulées depuis le QG, course simulée ---------- */
Object.assign(Game, {
  /* « Simuler » au QG : toutes les séances jusqu'à i ; la course principale passe par wkSimRace (résultats, points, argent comme une course jouée) */
  wkSim(i) {
    const cr = this.career; if (!cr || !Weekend.on(cr)) return;
    Weekend.simUpTo(this, i);
    this.startRace(this.raceSeed()); this.race.state = 'menu';          // la grille et la distance de la prochaine course suivent le week-end
    if (Weekend.isMain(cr, i) && !Weekend.isLast(cr)) { if (Recit.due(cr, 'grid', cr.round + 1).length) { this.hideHub(); this.recitPlayDue('grid', cr.round + 1, () => this.wkSimRace()); } else this.wkSimRace(); return; }          // R6 : les scènes de grille du récit d'abord
    this.persist(); this.renderHub();
  },
  wkSimRace() {
    const cr = this.career, R = this.race, p = this.player; this.hideHub(); this.recitRace();          // R6 : pacte et rival du récit, comme une course jouée
    const F = Weekend.fieldOf(this).sort((a, b) => a.car.rank - b.car.rank), i = this.wkRun ? this.wkRun.i : 0, rng = Weekend.rngOf(cr, i), ref = Weekend.refOf(this);
    const res = Weekend.simRace(cr.cat, F, ref, R.laps, rng), gp = Weekend.fmtOf(cr.cat).gridPen; let fin = 0;
    for (const o of res) {
      const c = o.c.car; c.out = o.out; c.gone = o.out; c.group.visible = !o.out; c.finished = !o.out; c.finishPos = o.out ? 0 : ++fin; c.finishTime = o.out ? NaN : o.t;
      c.dist = (o.out ? o.lapsDone : R.laps) * Track.total; c.lapNo = o.out ? Math.max(1, o.lapsDone) : R.laps; c.blown = !!(o.out && gp && rng() < 0.35);
    }
    R.state = 'finished'; R.finishCount = fin; R.endT = 3; this.resT = 9; this.passes = 0;          // endT 3 : écran de résultats tout de suite (pas de tour d'honneur à regarder)
    this.updateRanking(); this.settle(); if (this.report) this.report.sim = true;
    AI.make(p, this.rng, p.pj.lat, false); p.ctrl = (c, dt) => AI.control(c, dt, this);
  },
  /* carte du QG : le programme du week-end, séance par séance */
  wkCardHtml() {
    const cr = this.career, w = Weekend.state(cr), P = Weekend.prog(cr), nx = Weekend.nextIdx(cr), f = Weekend.fmtOf(cr.cat), sprintWk = P.length && P[0].sprintWk;
    const chip = (a, t, on) => '<div class="chip' + (on ? ' on' : '') + '" data-hx="' + a + '" role="button">' + t + '</div>';
    let h = '<div class="hcard"><h3>' + T('LE WEEK-END') + (sprintWk ? ' · ' + T('FORMAT SPRINT') : '') + '</h3>';
    for (const s of P) {
      const done = w.done.includes(s.i), cur = s.i === nx, main = Weekend.isMain(cr, s.i);
      let sub = s.k === 'q' ? T(Weekend.QNAMES[s.f]) : s.k === 'fp' ? T('Facultatif : seul en piste pour apprendre le circuit.') : s.k === 'sprint' ? T('{n} tours · points pour les {k} premiers', { n: Math.max(3, Math.round(this.venue.laps * (s.dist || 0.35))), k: (Weekend.BAREMES[s.pts] || []).length })
        : main ? T('{n} tours', { n: this.venue.laps }) + (f.stages ? ' · ' + T('manches : points pour les 10 premiers') : '') : T('Simulée (niveau des pilotes)');
      if (main && f.gridPen && w.pen[0]) sub += ' · ' + T('pénalité : {n} places', { n: w.pen[0] });
      if (s.k === 'q' && f.parc) sub += ' · ' + T('parc fermé ensuite');
      let act = '';
      if (done) act = '<span class="tg">' + (w.res[s.i] ? 'P' + w.res[s.i] : '✓') + '</span>';
      else if (cur || s.i > nx) {
        if (s.k === 'fp' && cur) act = chip('wkfp:' + s.i, T('Rouler ▸'), true) + chip('wksim:' + s.i, T('Passer'));
        else if (main && Weekend.isLast(cr)) act = '<span class="tg">' + T('à courir') + '</span>';
        else act = chip('wksim:' + s.i, T(s.k === 'fp' ? 'Passer' : 'Simuler'));
      }
      h += '<div class="wkstep' + (done ? ' done' : '') + (cur ? ' cur' : '') + '"><b>' + (s.i + 1) + '</b><div><span>' + Weekend.name(s) + '</span><small>' + sub + '</small></div><div class="qchips">' + act + '</div></div>';
    }
    if (w.parc) h += '<div class="note">' + T('Parc fermé : les réglages de la voiture sont bloqués jusqu\'à la course.') + '</div>';
    return h + '</div>';
  }
});

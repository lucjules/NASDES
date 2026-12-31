'use strict';
/* =====================================================================
   Refonte R5 · Carrière pilote (logique pure, sans DOM)
   Tu es pilote, pas patron : une écurie t'engage (durée, salaire, statut de 1er ou 2e pilote, objectifs), tu te mesures à ton
   coéquipier, tes résultats donnent confiance aux écuries (académies), tes séances rapportent des pièces à dépenser
   que l'écurie dépense sur la voiture (13n-argent.js) et dans son arbre technique (13f-career4.js) ; une bonne saison ouvre une offre de la catégorie au-dessus,
   dans la filière choisie (monoplaces, électrique, ovale, endurance, terre).
   Retirés des carrières (hors Histoire) : propriétaire d'écurie, mode manager, achat de voitures, dépenses de course et dette.
   L'argent (salaire, primes, dépenses du pilote) : 13n-argent.js.
   Le bloc de sauvegarde est `dc` (12-save.js, sanDc) ; la migration v5 convertit les anciennes carrières (migrate).
   Noms d'écuries, de séries et de pilotes : inventés.
   ===================================================================== */
const Pilote = (() => {
  const NC = CFG.race.cars, C = CFG.career;
  /* ---------- filières : de la catégorie d'entrée à la catégorie reine ---------- */
  const LADDERS = [
    { id: 'mono', name: 'Monoplaces', cats: ['kart', 'freg', 'fesp', 'gp'], alt: { freg: ['fe'], fesp: ['fe', 'indy'] } },
    { id: 'elec', name: 'Électrique', cats: ['kart', 'freg', 'fe'], alt: { fe: ['fesp', 'indy'] } },          // voie à part : elle quitte les monoplaces après la régionale ; on peut revenir par la Formule Espoirs
    { id: 'ovale', name: 'Ovale', cats: ['late', 'truck', 'stock'], alt: { stock: ['retro'] } },
    { id: 'endu', name: 'Endurance', cats: ['gt', 'endu', 'hyper'], alt: {} },
    { id: 'terre', name: 'Terre', cats: ['midget', 'mod', 'sprint'], alt: { sprint: ['smod'] } },
    { id: 'libre', name: 'Disciplines à part', cats: ['indy', 'retro', 'legends', 'smod', 'rx', 'drift', 'tour', 'heavy', 'derby', 'mower', 'monster'], alt: {}, flat: true, up: { tour: 'gt' } }          // up : le tourisme mène au GT
  ];
  /* carrière électrique commencée quand elle menait au Grand Prix (filière 'mono' dans la sauvegarde, ou aucune) : elle garde cette route */
  const OLD_ELEC = { id: 'mono', name: 'Monoplaces', cats: ['kart', 'freg', 'fe', 'gp'], alt: { fe: ['indy'] } };
  const ladderOf = (cat, c) => (cat === 'fe' && c && c.cat === 'fe' && c.dc && c.dc.ladder !== 'elec' ? OLD_ELEC : LADDERS.find((L) => !L.flat && L.cats.includes(cat)) || LADDERS[LADDERS.length - 1]);          // c : la carrière, quand il y en a une
  const tierOf = (cat, c) => { const L = ladderOf(cat, c); return L.flat ? 0 : L.cats.indexOf(cat); };
  const nextCat = (cat, c) => { const L = ladderOf(cat, c); if (L.flat) return (L.up && L.up[cat]) || null; return L.cats[L.cats.indexOf(cat) + 1] || null; };
  /* point d'entrée selon la difficulté : débutant jusqu'au 2e échelon de la filière, normal jusqu'au 3e, expert partout */
  const maxEntry = (level) => (level | 0) + 1;
  const entryOk = (cat, level) => tierOf(cat) <= maxEntry(level);
  const on = (c) => !!c && !c.storyKey;
  /* ---------- écuries, coéquipier, objectifs ---------- */
  const teamOf = (id, c) => Meta.teamOf(id, c), mateOf = (c) => Meta.mateOf(c);          // audit 8 (lot A3) : deux pilotes par écurie (13b-meta.js)
  const salaryFor = (c, t, status, cat, div) => Argent.salary(c, t, status, cat, div);
  const GOALS = {
    top: { t: 'Finir dans les {n} premiers du championnat' }, beat: { t: 'Finir devant ton coéquipier au championnat' },
    win: { t: 'Gagner au moins {n} course(s)' }, pods: { t: 'Monter {n} fois sur le podium' }
  };
  /* objectif d'écurie : les grosses écuries demandent plus ; un 2e pilote doit surtout battre son coéquipier */
  function goalFor(c, t, status, rng) {
    const tr = c.tr[t], top = Math.max(1, Math.min(18, Math.round(20 - tr * 22)));
    if (status === 2 && rng() < 0.5) return { id: 'beat', n: 1 };
    if (tr > 0.75 && rng() < 0.4) return { id: 'win', n: 1 };
    if (tr > 0.6 && rng() < 0.4) return { id: 'pods', n: Math.max(1, Math.round((tr - 0.5) * 8)) };
    return { id: 'top', n: top };
  }
  const goalText = (g) => (g && GOALS[g.id] ? T(GOALS[g.id].t, { n: g.n }) : '');
  function goalOk(c, g, rank) {
    if (!g) return false; const me = c.table[0], m = c.table[mateOf(c)] || { p: 0 };
    return g.id === 'top' ? rank <= g.n : g.id === 'beat' ? me.p > m.p : g.id === 'win' ? me.w >= g.n : g.id === 'pods' ? me.t >= g.n : false;
  }
  function goalProgress(c) {
    const d = c.dc, g = d && d.goal; if (!g) return ''; const me = c.table[0], m = c.table[mateOf(c)] || { p: 0 }, rank = Career.rankOf(c, 0);
    return g.id === 'top' ? T('{r}e actuellement', { r: rank }) : g.id === 'beat' ? T('{a} pts contre {b}', { a: me.p, b: m.p }) : g.id === 'win' ? me.w + ' / ' + g.n : me.t + ' / ' + g.n;
  }
  /* ---------- bloc dc d'une carrière neuve ---------- */
  function init(c) {
    const rng = mulberry32((c.seed ^ 0x2545f491) >>> 0 || 1), recog = TEAMS.map(() => 10);
    const status = c.level === 2 ? 1 : 2;
    recog[c.team] = 35;
    c.dc = { team: c.team, years: 1 /* premier contrat : une saison, pour faire ses preuves */, salary: salaryFor(c, c.team, status), status, recog, dev: { pts: WINTER /* de quoi lancer deux pièces avant la première course */, spent: 0 }, seasons: [],
      legacy: { owner: null, mgr: false, story: c.storySlot || '', from: Save.SAVE_V }, goal: goalFor(c, c.team, status, rng), h2h: { s: c.season, q: [0, 0], r: [0, 0] }, ladder: ladderOf(c.cat).id };
    c.salary = c.dc.salary; c.contractLeft = c.dc.years;
    return c.dc;
  }
  const dcOf = (c) => c.dc || init(c);
  const h2hOf = (c) => { const d = dcOf(c); if (!d.h2h || d.h2h.s !== c.season) d.h2h = { s: c.season, q: [0, 0], r: [0, 0] }; return d.h2h; };
  /* ---------- après une séance ---------- */
  function afterQualy(c, myPos, matePos, n) {
    if (!on(c) || !myPos) return 0; const d = dcOf(c), h = h2hOf(c);
    if (myPos === 1) d.poles = { s: c.season, n: (d.poles && d.poles.s === c.season ? d.poles.n : 0) + 1 };
    if (matePos) h.q[myPos < matePos ? 0 : 1]++;
    return devGain(c, 'q', myPos, n || NC);
  }
  /* course : duel avec le coéquipier, confiance de ton écurie (et un peu des autres quand tu brilles) */
  function afterRace(c, order, rank, out) {
    if (!on(c)) return null; const d = dcOf(c), h = h2hOf(c), mid = mateOf(c), fin = order.filter((o) => !o.out);
    const mr = fin.findIndex((o) => o.id === mid) + 1, my = out ? 0 : rank;
    if (my || mr) h.r[my && (!mr || my < mr) ? 0 : 1]++;
    const n = Math.max(1, order.length), z = my ? (n + 1 - my) / n : 0;
    d.recog[d.team] = clamp(d.recog[d.team] + Math.round((z - 0.45) * 6), 0, 100);
    if (my && my <= 3) TEAMS.forEach((t, i) => { if (i !== d.team) d.recog[i] = clamp(d.recog[i] + (my === 1 ? 2 : 1), 0, 100); });
    const gr = Argent.grant(c); d.dev.pts += gr;          // finitions, lot 4 : dotation de l'écurie, plus forte pour les moins bien classées
    const got = devGain(c, 'race', my, n); return { mate: mr, beatMate: !!(my && (!mr || my < mr)), dev: got + gr, race: got, grant: gr };
  }
  /* pièces à dépenser gagnées pour ton écurie : à chaque qualification et à chaque course, plus si tu finis devant. Sans
     qualifications dans la série, la course compte pour les deux */
  const WINTER = 30;          // travail de l'hiver à l'usine, à chaque nouvelle saison
  function devGain(c, kind, pos, n) {
    if (!on(c)) return 0; const z = pos > 0 ? (n + 1 - pos) / Math.max(1, n) : 0, q = 6 + Math.round(6 * z), r = 8 + Math.round(10 * z);
    const pts = kind === 'q' ? q : Weekend.qualyCode(c.cat) ? r : q + r;
    dcOf(c).dev.pts += pts; return pts;
  }
  const KEEP = 15, TH = { keep: 15, first: 60, academy: 70, up: 60 };          /* seuils affichés dans l'intersaison (C30) */          // confiance de l'écurie sous laquelle elle ne garde pas son pilote
  /* ---------- fin de saison : bilan, statut, confiance, offres ---------- */
  function endSeason(c, sm) {
    if (!on(c)) return; const d = dcOf(c), rank = sm.rank, h = h2hOf(c), rng = mulberry32(((c.seed ^ (c.season * 104729)) >>> 0) || 1);
    const me = c.table[0];          // appelé par Career.endSeason avant la remise à zéro du classement
    d.seasons.push({ season: sm.season, cat: c.cat, team: d.team, races: Career.races(c), wins: me.w, pods: me.t, poles: d.poles && d.poles.s === c.season ? d.poles.n : 0, rank, pts: sm.pts });
    while (d.seasons.length > 60) d.seasons.shift();
    const gOk = goalOk(c, d.goal, rank);
    const gp = gOk && Argent.pilot(c) ? Argent.goalPay(c) : 0; if (gp) { c.money += gp; Inter.book(c, 'goal', gp); }          // finitions, lot 4 : la prime d'objectif
    sm.goal = d.goal ? { id: d.goal.id, n: d.goal.n, ok: !!gOk, pay: gp } : null;
    d.recog[d.team] = clamp(d.recog[d.team] + (gOk ? 15 : -10), 0, 100);
    const vis = Math.round((NC + 1 - rank) / NC * 12) - 3; TEAMS.forEach((t, i) => { if (i !== d.team) d.recog[i] = clamp(d.recog[i] + vis, 0, 100); });
    const ag = typeof Inter !== 'undefined' && Inter.hasAgent(c);          // audit 8 (lot J) : un agent fait connaître ton nom et négocie
    if (ag) TEAMS.forEach((t, i) => { d.recog[i] = clamp(d.recog[i] + 5, 0, 100); });
    // statut : battre son coéquipier en course (et en qualifications) fait passer 1er pilote ; être dominé fait redescendre
    const wonH2h = h.r[0] + h.q[0] * 0.5 > h.r[1] + h.q[1] * 0.5;
    sm.h2h = { q: h.q.slice(), r: h.r.slice() }; sm.status0 = d.status;
    if (wonH2h && d.status === 2) d.status = 1; else if (!wonH2h && d.status === 1 && h.r[1] >= h.r[0] + 2) d.status = 2;
    sm.status = d.status;
    d.dev.pts += WINTER; d.years = Math.max(0, d.years - 1); c.contractLeft = d.years;
    // filière : une bonne saison ouvre la catégorie au-dessus
    const up = nextCat(c.cat, c), good = rank <= 2 || (c.div === C.divs.length - 1 && rank <= 3) || (gOk && rank <= 6 && d.recog[d.team] >= 60);          // finitions, lot 4 : ou l'objectif tenu dans une écurie qui te reconnaît ; jamais l'argent
    const offers = [];
    const pick = (t, status, cat, kind) => {
      const yrs = 1 + Math.floor(rng() * 3), sal = salaryFor(c, t, status, cat, cat && cat !== c.cat ? 0 : c.div) * (ag ? 1.15 : 1);
      offers.push({ team: t, years: yrs, salary: Argent.round(sal), bonus: 0, renew: t === d.team && !cat, status, goal: goalFor(c, t, status, rng), cat: cat || '', kind: kind || '' });
    };
    if (typeof Patron !== 'undefined' && Patron.on(c)) { c.offers = Patron.endSeason(c, sm, pick).concat(offers).slice(0, 6); sm.offerUp = c.offers.some((o) => o.cat && o.cat === up); return; }          // audit 8 (lot G) : un patron ne signe pas de contrat ; il peut engager son écurie plus haut, ou tout vendre pour un grand volant
    if (up && good && CAT[up]) {
      const byRec = TEAMS.map((t, i) => i).sort((a, b) => d.recog[b] - d.recog[a]);
      pick(byRec[0], 2, up, d.recog[byRec[0]] >= 70 ? 'academy' : 'promo');
    }
    for (const alt of (ladderOf(c.cat, c).alt[c.cat] || [])) if (good && CAT[alt] && rng() < 0.6) pick(Math.floor(rng() * TEAMS.length), 2, alt, 'alt');
    const kept = d.recog[d.team] >= KEEP; if (d.years <= 0 || !kept || rank <= 3) {
      const level = clamp((NC - rank) / (NC - 1) * 0.6 + d.recog.reduce((a, b) => a + b, 0) / TEAMS.length / 100 * 0.4, 0, 1), target = 0.25 + 0.7 * level;
      const cand = TEAMS.map((t, i) => ({ i, k: Math.abs(c.tr[i] - target) - d.recog[i] / 400 })).filter((o) => o.i !== d.team).sort((a, b) => a.k - b.k);
      for (const o of cand.slice(0, 2)) pick(o.i, d.recog[o.i] >= 60 && c.tr[o.i] < 0.6 ? 1 : 2, '', d.recog[o.i] >= 70 ? 'academy' : '');
      if (kept) pick(d.team, rank === 1 ? 1 : d.status, '', 'renew');
    }
    /* audit 8 (lot J) : des offres méritées. Le champion reçoit une offre de 1er pilote de la meilleure écurie (hors la sienne) ; sur le
       podium, une grande écurie qui le connaît bien peut aussi le prendre comme 1er pilote. Avant, les écuries fortes ne proposaient
       que des places de 2e pilote, même au quintuple champion. Avec un agent, une offre de plus. Finitions, lot 4 : plus de volant
       payant, une place se mérite (une ancienne offre reste signable) */
    const free = (i) => i !== d.team && !offers.some((o) => o.team === i && !o.cat), byTr = TEAMS.map((t, i) => i).filter(free).sort((a, b) => c.tr[b] - c.tr[a]);
    if (byTr.length && (rank === 1 || (rank <= 3 && d.recog[byTr[0]] >= 70))) pick(byTr[0], 1, '', rank === 1 ? 'champ' : 'academy');
    if (ag) { const t = byTr.find(free); if (t != null) pick(t, d.recog[t] >= 60 && c.tr[t] < 0.75 ? 1 : 2, '', 'agent'); }
    while (offers.length > 6) { let i = offers.length - 1; while (i > 0 && offers[i].kind) i--; offers.splice(offers[i].kind ? offers.length - 1 : i, 1); }          // six au plus : l'offre du champion et celle de l'agent, payé, restent toujours
    c.offers = offers;
    sm.offerUp = offers.some((o) => o.cat && o.cat === up);
  }
  /* signer une offre : écurie, durée, salaire, statut, objectif ; une offre d'une autre catégorie fait changer de catégorie */
  /* une offre de la catégorie cat (R6 : le gala de l'acte 1 ouvre la vitesse et l'ovale) : l'écurie qui te reconnaît le plus */
  function offerFor(c, cat, kind) {
    const d = dcOf(c), rng = mulberry32(((c.seed ^ (c.season * 7919) ^ cat.length * 131) >>> 0) || 1), t = TEAMS.map((q, i) => i).sort((a, b) => d.recog[b] - d.recog[a])[kind === 'recitO' ? 1 : 0];
    return { team: t, years: 2, salary: salaryFor(c, t, 2, cat, 0), bonus: 0, renew: false, status: 2, goal: goalFor(c, t, 2, rng), cat, kind: kind || 'promo' };
  }
  /* contre-offre, une seule fois par offre : salaire contre durée, durée contre salaire, ou prime de signature (C30) */
  function counter(c, o, mode) {
    if (!o || o.neg || o.kind === 'bossup' || o.kind === 'bosssell' || o.kind === 'seat') return false;
    if (mode === 'sal') { o.salary = Argent.round(o.salary * 1.1); o.years = Math.max(1, o.years - 1); }
    else if (mode === 'long') { if (o.years >= 3) return false; o.years++; o.salary = Argent.round(o.salary * 0.95); }
    else if (mode === 'bonus') { o.bonus = Argent.round(o.salary * 2); o.salary = Argent.round(o.salary * 0.95); }
    else return false;
    o.neg = 1; return true;
  }
  function accept(c, o) {
    if (o.kind === 'seat' && !(c.money >= (o.price | 0))) return false;          // audit 8 (lot J) : volant payant, l'apport d'abord
    if (o.kind === 'bossup') return Patron.on(c) && Patron.enter(c, o);          // audit 8 (lot G) : l'écurie du patron s'engage dans une autre catégorie
    if (o.kind === 'bosssell') { if (!Patron.on(c)) return false; Patron.sell(c, false); }          // ... ou il la vend pour le volant d'une grande écurie
    const d = dcOf(c), was = d.team, change = o.team !== d.team || !!o.cat, car = change && typeof Inter !== 'undefined' && Inter.on(c);
    if (car) Inter.stash(c);          // audit 8 (lot J) : la voiture reste à l'écurie qu'on quitte (garage et R&D)
    if (o.kind === 'seat') { c.money -= o.price | 0; if (typeof Inter !== 'undefined') Inter.book(c, 'seat', o.price | 0); }
    if (typeof Recit !== 'undefined') Recit.onMove(c, o, change);          // R6 : la voie de l'histoire suit la filière
    d.team = c.team = o.team; d.years = c.contractLeft = o.years; d.salary = c.salary = o.salary; d.status = o.status || 2; d.goal = o.goal || null; if (o.bonus) { c.money += o.bonus; if (typeof Inter !== 'undefined') Inter.book(c, 'bonus', o.bonus); }
    if (change) { c.sat = 55; d.recog[o.team] = Math.max(d.recog[o.team], 40); }
    if (o.team !== was && typeof Career2 !== 'undefined' && c.drivers) {          // audit 8 (lot A3) : deux pilotes par écurie ; ton coéquipier, et le pilote dont tu prends le baquet
      const m = c.drivers[mateOf(c)], x = o.team < Meta.LAST ? c.drivers[2 * o.team + 2] : null;
      if (m) Career2.mail(c, TEAMS[o.team].name, 'Ton coéquipier', '{m} sera ton coéquipier chez {t}.' + (x ? ' {x} te cède son baquet et court pour {l}.' : ''), { m: m.name, t: TEAMS[o.team].name, x: x ? x.name : '', l: TEAMS[Meta.LAST].name });
    }
    if (o.cat && o.cat !== c.cat && CAT[o.cat]) moveCat(c, o.cat, o.div);
    if (car) Inter.load(c);          // ... et l'on prend celle de l'écurie rejointe (la sienne si l'on y revient)
    d.h2h = { s: c.season, q: [0, 0], r: [0, 0] };
    c.offers = []; return change;
  }
  /* changement de catégorie (filière) : nouvelle saison au premier niveau, classement vierge, voiture de base */
  function moveCat(c, cat, div) {
    c.cat = cat; c.div = div | 0; c.sid = 1; c.round = 0; c.table = Career.emptyTable(); c.chase = []; c.wk = null;
    if (typeof CatCareer !== 'undefined' && CatCareer.modelOk && typeof CARMODEL !== 'undefined' && CARMODEL[c.car] && !CatCareer.modelOk(c, CARMODEL[c.car])) c.car = 'std';
    dcOf(c).ladder = ladderOf(cat).id;
    c.contract = Career.pickContract(c, mulberry32(((c.seed + c.season * 53) >>> 0) || 1));
  }
  /* ---------- migration v5 : les anciennes carrières deviennent des carrières de pilote ----------
     propriétaire → pilote sous contrat de son ancienne écurie (devenue une écurie IA) ; mode manager → le pilote reprend le volant ;
     argent → réputation (et crédits cosmétiques du garage, comptés par le jeu) ; dette effacée. Renvoie les crédits. */
  function migrate(o) {
    if (!o.started || o.storyKey) return 0;
    const d = o.dc, money = Math.max(0, o.money | 0), eco = Math.max(0.2, CAT[o.cat] ? CAT[o.cat].eco : 1), credits = Math.floor(money / (500 * eco));
    if (o.owner) { d.legacy.owner = d.legacy.owner || { name: o.owner.name, since: o.owner.since, mate: o.owner.mate }; o.owner = null; d.team = o.team; d.status = 1; d.years = Math.max(d.years, 2); }
    if (o.mgr) { d.legacy.mgr = true; o.mgr = null; }
    o.rep = clamp((o.rep || 0) + Math.min(25, money / (4000 * eco)), 0, 100);
    o.money = 0; o.debt = 0; o.salary = d.salary; o.contractLeft = d.years; o.team = d.team;
    if (!d.goal) d.goal = { id: 'top', n: 10 };
    if (!d.ladder) d.ladder = ladderOf(o.cat, o).id;
    if (!d.h2h) d.h2h = { s: o.season || 1, q: [0, 0], r: [0, 0] }; if (!d.poles) d.poles = null;
    d.legacy.from = Math.min(d.legacy.from || 5, 4);
    return credits;
  }
  return { WINTER, KEEP, TH, counter, LADDERS, GOALS, offerFor, ladderOf, tierOf, nextCat, maxEntry, entryOk, on, teamOf, mateOf, salaryFor, goalFor, goalText, goalOk, goalProgress, init, dcOf, h2hOf, afterQualy, afterRace, devGain, endSeason, accept, moveCat, migrate };
})();

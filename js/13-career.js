'use strict';
/* =====================================================================
   9b. CARRIÈRE — logique pure (sans DOM) : calendrier, points, classement, contrat de saison, rival, montée / descente, adaptation du niveau
   ===================================================================== */
const Career = (() => {
  const C = CFG.career, NC = CFG.race.cars;
  const skillOf = (seed, id) => hash2(seed, id * 17 + 3);        // niveau et agressivité des pilotes adverses : fixes pour toute la carrière
  const aggrOf = (seed, id) => hash2(seed + 77, id * 31 + 5);
  const dm = (d) => C.divs[d.div];
  /* championnats du monde : un seul niveau, sans division ni montée ou descente à l'écran. Le rang interne (div) continue de faire
     progresser les adversaires et les primes d'une bonne saison à l'autre */
  const WORLD = { gp: 1, fe: 1, hyper: 1 };
  const divOf = (cat, i) => { const dv = C.divs[i] || C.divs[0]; return WORLD[cat] ? Object.assign({}, dv, { name: 'Championnat du monde', short: 'MONDE', col: C.divs[C.divs.length - 1].col, promote: 0, relegate: 0, flat: true }) : dv; };
  const divName = (cat, i) => { const dv = divOf(cat, i); return dv.flat ? T('Championnat du monde') + ' · ' + T((C.divs[i] || C.divs[0]).name) : T(dv.name); };          // volet C : en GP/FE/Hyper, le niveau interne (qui change primes et adversaires) est affiché, plus caché
  /* une ligne de l'historique : la division de la catégorie courue cette saison-là */
  const histCat = (c, h) => { const s = c.dc && (c.dc.seasons || []).find((x) => x.season === h.season); return s && CAT[s.cat] ? s.cat : c.cat; };
  const histDiv = (c, h) => divOf(histCat(c, h), h.div);
  /* calendrier de la saison : les 5 premiers circuits dans un ordre mélangé (selon la saison et la division), la finale à la fin */
  /* calendrier : propre à la catégorie de la carrière (13e-catcareer.js), finale à la fin ; durée des courses selon le choix fait à la création */
  const races = (d) => CatCareer.races(d);
  const venues = (d) => CatCareer.venues(d);
  const venue = (d) => { const v = venues(d)[Math.min(d.round, races(d) - 1)]; return Object.assign({}, v, { laps: CatCareer.lapsOf(d, v) }); };
  const emptyTable = () => { const t = {}; for (let i = 0; i < NC; i++) t[i] = { p: 0, w: 0, t: 0, d: 0 }; return t; };
  const tie = (id) => (id === 0 ? CFG.race.playerSlot - 0.5 : id);      // à égalité de points, le joueur n'est pas systématiquement premier
  const cmp = (a, b) => b.p - a.p || b.w - a.w || b.t - a.t || a.d - b.d || tie(a.id) - tie(b.id);
  function standings(d) { const a = []; for (let id = 0; id < NC; id++) { const r = d.table[id] || { p: 0, w: 0, t: 0, d: 0 }; a.push({ id, p: r.p, w: r.w, t: r.t, d: r.d }); } return a.sort(cmp); }
  const rankOf = (d, id) => standings(d).findIndex((r) => r.id === id) + 1;
  const PTS = [42, 36, 32, 29, 26, 23, 20, 18, 16, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1];          /* barème lisible, écarts décroissants, abandon 0 (C18) */
  const racePoints = (rank, out, mult) => (out ? C.ptsDnf : Math.round((PTS[rank - 1] || 0) * mult));
  const aiAge = (d) => Math.min(30, dm(d).prog + d.round * 0.5 + (d.sid - 1) * 1.0);   // « âge » des adversaires : leur voiture progresse avec la division, la saison et les manches

  const CONTRACT_TXT = { top: 'Finir dans les {n} premiers du championnat', win: 'Gagner au moins une course', podiums: 'Monter {n} fois sur le podium', clean: 'Aucun abandon de toute la saison', rival: 'Finir devant ton rival au championnat' };
  const contractText = (id, n) => T(CONTRACT_TXT[id] || '', { n });
  /* contrat de saison : le texte est recalculé à l'affichage (langue) à partir de l'identifiant et de la cible */
  function mkContract(o) { Object.defineProperty(o, 'text', { get: () => contractText(o.id, o.target), enumerable: false, configurable: true }); return o; }
  function pickContract(d, rng) {
    const c = C.contracts[Math.floor(rng() * C.contracts.length)], o = c.make(d.div), dv = dm(d);
    return mkContract({ id: c.id, brand: BRANDS[Math.floor(rng() * BRANDS.length)], target: o.target, reward: Argent.round(o.reward * dv.pay * ecoOf(d) * Argent.seasonK(d)) });          // audit 8 (lot J) : la prime suit l'économie de la catégorie (avant : 1 500 à 2 500 € en karting, plus que le championnat)
  }
  function pickRival(d, level) {      // 1re saison : un adversaire plus ou moins fort selon le niveau choisi (Débutant : milieu de peloton ; Expert : un des meilleurs)
    const ids = []; for (let i = 1; i < NC; i++) ids.push(i);
    ids.sort((a, b) => skillOf(d.seed, b) - skillOf(d.seed, a));
    return ids[[8, 4, 1][level] || 4];
  }
  function start(level, seed, o) {          // o : catégorie, niveau des IA, longueurs, règles, mode de conduite (écran Nouvelle carrière)
    const d = Save.careerDefaults();
    if (o) { d.cat = o.cat || 'stock'; d.skill = o.skill != null ? o.skill : 50; d.seasonLen = o.seasonLen != null ? o.seasonLen : 1; d.raceLen = o.raceLen != null ? o.raceLen : 1; if (o.rules) d.rules = Save.sanRules(o.rules); d.phys = o.phys || 0; if (o.era && Epoques.has(d.cat)) d.era = Epoques.clean(d.cat, o.era); level = d.skill < 35 ? 0 : d.skill < 70 ? 1 : 2; }
    d.money = Argent.round(CFG.eco.startMoney * ecoOf(d));          // tout le monde part fauché, à l'échelle de sa catégorie
    d.ez = 1; d.calV = 1; d.calC = 1; d.calS = 1; d.calG = 1; d.started = true; d.level = level; d.seed = seed; d.table = emptyTable(); d.rival = pickRival(d, level);
    d.contract = pickContract(d, mulberry32(seed ^ 0x5bd1e995));
    d.coach = { adj: 0, form: [] };
    Meta.init(d);
    Pilote.init(d);          // R5 : contrat de pilote, reconnaissance des écuries, filière (bloc dc)
    if (o && o.boss) Patron.found(d, o.boss);          // audit 8 (lot G) : pilote-patron : ton écurie dès la première saison
    if (o && o.boss && o.past) Passe.apply(d, o.past);          // refonte F1 25, lot 6 : l'avantage du passé choisi à la création
    if (!(o && o.boss) || o.past) Recit.init(d);          // R6 : le récit de la carrière (scènes de l'histoire, jalons) ; il raconte un pilote sous contrat, ou celui qui crée son écurie en karting
    if (Inter.on(d)) Inter.fin(d);          // le compte de la première saison
    return d;
  }
  /* classement de départ : par points, ou au hasard (joueur au milieu) avant la première manche */
  function grid(d, rng) {
    const ids = []; for (let i = 0; i < NC; i++) ids.push(i);
    if (standings(d).every((r) => r.p === 0)) {
      const ai = ids.filter((i) => i !== 0); for (let i = ai.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = ai[i]; ai[i] = ai[j]; ai[j] = t; }
      ai.splice(Math.min(CFG.race.playerSlot, ai.length), 0, 0); return ai;
    }
    return standings(d).map((r) => r.id);
  }
  /* enregistre le résultat d'une manche : `order` = voitures classées (joueur compris) ; renvoie le résumé pour l'écran de résultats
     R4 : barème de la série (Weekend.points, 15zze-weekend.js) ; kind 'sprint' : barème du sprint, ni victoire ni podium comptés, la manche
     n'avance pas. Abandons : 0 point, ou classés après les arrivants (stock-cars, Indy, terre, derby). Carrières de l'Histoire : ancien barème. */
  function record(d, order, v, kind) {
    const wasZero = standings(d).every((r) => r.p === 0), before0 = rankOf(d, 0), fin = order.filter((c) => !c.out && !c.dnq), rk = {}, all = {};          // dnq : non qualifié, classé après tous les partants (petit plateau)
    fin.forEach((c, i) => { rk[c.id] = i + 1; }); order.forEach((c, i) => { all[c.id] = c.dnq ? i + 1 : c.out ? fin.length + order.slice(0, i).filter((o) => o.out).length + 1 : rk[c.id]; });
    const sprint = kind === 'sprint', wk = typeof Weekend !== 'undefined' && Weekend.on(d), mult = sprint ? 1 : (v && v.pts) || 1;
    const flCar = wk && !sprint && Weekend.flPoint(d.cat) ? fin.filter((c) => isFinite(c.bestLap) && c.bestLap > 0).sort((a, b) => a.bestLap - b.bestLap)[0] : null;
    const flId = flCar && Weekend.points(d.cat, 'race', all[flCar.id], false) > 0 ? flCar.id : -1;          // volet E : +1 point au meilleur tour, s'il finit dans les points
    let mine = 0, rivalPts = 0, rivalRank = 0;
    for (const c of order) {
      const out = !!c.out, r = d.table[c.id], pts = (wk ? Math.round(Weekend.points(d.cat, sprint ? 'sprint' : 'race', all[c.id], out) * mult) : racePoints(rk[c.id], out, sprint ? mult * 0.35 : mult)) + (c.id === flId ? 1 : 0);
      r.p += pts; if (!sprint) { if (!out && rk[c.id] === 1) r.w++; if (!out && rk[c.id] <= 3) r.t++; if (out) r.d++; }
      if (c.id === 0) mine = pts;
      if (c.id === d.rival) { rivalPts = pts; rivalRank = out ? 0 : all[c.id]; }
    }
    const me = order.find((c) => c.id === 0), myRank = me && !me.out ? (all[0] || 0) : 0;          // volet B v6 : non qualifié au repêchage, classé derrière les finalistes (avant : rang 0)
    if (!sprint) { d.rr = (d.rr || []).slice(0, d.round).concat([[myRank, mine]]); d.round = Math.min(races(d), d.round + 1);
      /* volet D : lest de succès tourisme, comme en vrai — le podium de la manche porte +30/+20/+10 kg à la suivante */
      if (typeof CAT !== 'undefined' && CAT[d.cat] && CAT[d.cat].disc === 'tour') { d.ballast = {}; fin.slice(0, 3).forEach((c, i) => { d.ballast[c.id] = [30, 20, 10][i]; }); } }          // R7 : résultat de chaque manche de la saison (calendrier du QG)
    const after = rankOf(d, 0);
    return { rank: myRank, pts: mine, before: wasZero ? after : before0, after, rivalPts, rivalRank, rivalAhead: !!(rivalRank && (!myRank || rivalRank < myRank)), done: !sprint && d.round >= races(d), sprint };
  }
  /* niveau des adversaires (0-100) : celui que tu as choisi, plus celui de la catégorie (facile en karting, dur en Grand Prix) */
  const level = (d) => clamp((d.skill == null ? 50 : d.skill) + (C.catLv[d.cat] || 0), 0, 100);
  /* adaptation automatique : une bonne série durcit légèrement les adversaires, une mauvaise série les assouplit.
     Refonte 2027 (QCM ia-4) : jamais en cours de saison. Chaque course est notée (coach) ; le niveau change à la fin de la saison (coachEnd) */
  function coach(d, rank) {
    const z = rank ? (NC + 1 - rank) / NC : 0, f = d.coach.form; f.push(Math.round(z * 100) / 100); while (f.length > 3) f.shift();
  }
  function coachEnd(d, rank) {
    const z = (NC + 1 - rank) / NC, f = d.coach.form.concat([z, z]);          // le classement final compte autant que les deux dernières courses
    const avg = f.reduce((a, b) => a + b, 0) / f.length, old = d.coach.adj;
    if (avg >= 0.8) d.coach.adj = Math.min(C.coach.cap, old + C.coach.step); else if (avg <= 0.35) d.coach.adj = Math.max(-C.coach.cap, old - C.coach.step);
    d.coach.form = []; return Math.round((d.coach.adj - old) * 1000) / 10;      // en %
  }
  function contractOk(d, rank) {
    const k = d.contract, me = d.table[Patron.leadId(d)]; if (!k) return false;          // une écurie est jugée sur son meilleur pilote
    switch (k.id) {
      case 'top': return rank <= k.target;
      case 'win': return me.w >= k.target;
      case 'podiums': return me.t >= k.target;
      case 'clean': return me.d === 0;
      case 'rival': return me.p > d.table[d.rival].p;
    }
    return false;
  }
  function contractProgress(d) {
    const lid = Patron.leadId(d), k = d.contract, me = d.table[lid]; if (!k) return '';
    switch (k.id) {
      case 'top': return T('Actuellement {r}', { r: ord(rankOf(d, lid)) });
      case 'win': return T('{a}/{b} victoire', { a: me.w, b: k.target });
      case 'podiums': return T('{a}/{b} podiums', { a: me.t, b: k.target });
      case 'clean': return T(me.d > 1 ? '{n} abandons' : '{n} abandon', { n: me.d });
      case 'rival': return T('{a} pts contre {b}', { a: me.p, b: d.table[d.rival].p });
    }
    return '';
  }
  /* prime du classement final, et celle de la division au-dessus */
  const seasonPrize = (d, rank) => Argent.round(C.seasonPay * dm(d).pay * ecoOf(d) * Argent.seasonK(d) * Math.sqrt(Math.max(5, races(d)) / Math.max(5, CatCareer.baseRaces ? CatCareer.baseRaces(d) : races(d))) * Math.pow(0.85, rank - 1));          /* suit la longueur de saison en racine (C4) */
  const divInfo = (d) => { const dv = dm(d), nx = C.divs[d.div + 1], pv = C.divs[d.div - 1]; return { name: divName(d.cat, d.div), pay: dv.pay, promote: dv.promote, relegate: dv.relegate, flat: !!divOf(d.cat, d.div).flat, upK: nx ? nx.pay / dv.pay : 0, downK: pv ? pv.pay / dv.pay : 0 }; };          /* seuils et écart de primes affichables, monde compris (C6, C7) */
  /* fin de saison : prime, contrat, montée / descente ; prépare la saison suivante ; renvoie le résumé affiché */
  function endSeason(d) {
    const other = Patron.lead(d);          // écurie : la saison se juge sur le mieux classé des deux pilotes
    const dv = dm(d), st = standings(d), rank = st.findIndex((r) => r.id === 0) + 1, me = d.table[0], ok = contractOk(d, rank);
    const eco = ecoOf(d) * Argent.seasonK(d), prize = seasonPrize(d, rank);
    let res = 'stay', promo = 0, nd = d.div;
    if (dv.promote > 0 && d.div < C.divs.length - 1 && rank <= dv.promote) { res = 'promo'; nd = d.div + 1; promo = divOf(d.cat, d.div).flat ? 0 /* championnat du monde : pas de division à gagner, donc pas de prime de promotion */ : Argent.round(2000 * C.divs[nd].pay * eco); }
    else if (dv.relegate > 0 && d.div > 0 && rank > NC - dv.relegate) { res = 'releg'; nd = d.div - 1; }
    let broke = false;
    if ((d.debt || 0) > 0) { broke = true; if (res === 'promo') { res = 'stay'; nd = d.div; promo = 0; } else if (res === 'stay' && d.div > 0) { res = 'releg'; nd = d.div - 1; } }        // pas de faillite : des dettes en fin de saison empêchent de monter, ou font redescendre d'une division
    const k = d.contract, reward = ok && k ? k.reward : 0;
    const summary = { season: d.season, div: d.div, rank, pts: me.p, prize, promo, res, cOk: ok, cId: k ? k.id : '', cTarget: k ? k.target : 0, cBrand: k ? k.brand : '', cReward: k ? k.reward : 0, broke, debt: d.debt || 0, mate: Pilote.on(d) && d.drivers[Meta.mateOf(d)] ? d.drivers[Meta.mateOf(d)].name : '', top: st.map((r) => ({ id: r.id, p: r.p, w: r.w, n: r.id && d.drivers[r.id] ? d.drivers[r.id].name : '' /* le nom de la saison finie : ce pilote peut partir à la retraite */ })), teams: d.owner ? [] : Meta.teamStandings(d).map((r) => ({ t: r.t, p: r.p, w: r.w })), mt: d.owner ? -1 : Meta.ptOf(d) };          // audit 8 (lot A3) : classement des constructeurs, et ton écurie
    const ctr = Patron.on(d) ? Patron.ctrPrize(d) : null; if (ctr) { summary.boss = { cr: ctr.rank, cp: ctr.n, name: d.boss.name }; d.money += ctr.n; Inter.book(d, 'ctr', ctr.n); }          // audit 8 (lot G) : la prime des constructeurs va à l'écurie, donc au pilote-patron
    d.money += prize + reward + promo; if (broke) { const paid = Math.min(Math.max(0, d.money), d.debt); d.money -= paid; d.debt = Math.round((d.debt - paid) * 1.1); } d.crisis = Argent.crisisOf(d); summary.crisis = d.crisis;          /* crise à deux niveaux selon la dette restante (C1 v3, voir Argent.crisisOf) */      // volet C : les primes remboursent ce qu'elles peuvent ; le reste est reporté avec 10 % d'intérêts (avant : effacé)
    /* C1/C11 v7 : le compteur des saisons de crise grave et le verdict de faillite (seuils : Argent.bankruptRisk).
       L'exécution attend la fin de l'intersaison logique (après Patron.season/unlead, plus bas) : vendre l'écurie
       avant aurait cassé les offres et le duel déjà calculés. summary garde l'avertissement chiffré ou le bilan. */
    d.crisisYears = d.crisis >= 2 ? ((d.crisisYears | 0) + 1) : 0;
    const risk = Argent.bankruptRisk(d); summary.crisisYears = d.crisisYears; summary.debtAfter = d.debt || 0;
    summary.bankruptWarn = risk.warn ? { debt: risk.debt, unit: risk.unit, ratio: risk.ratio, limit: risk.limit, years: risk.years } : null;
    const bankrupt = risk.bankrupt;
    if (typeof Inter !== 'undefined') { Inter.book(d, 'prize', prize + reward + promo); summary.trBefore = Array.isArray(d.tr) ? d.tr.map((x) => Math.round(x * 1000) / 1000) : null; }          // audit 8 (lot J) : comptes de la saison, hiérarchie d'avant
    if (ctr) Patron.shareOut(d, nd);          // le pilote-patron partage ses bénéfices avec son équipe, toutes primes reçues
    d.hist.push({ season: d.season, div: d.div, rank, pts: me.p, prize: prize + reward + promo, res }); while (d.hist.length > 60) d.hist.shift();
    const newsK = Meta.endSeason(d, st, rank, res === 'promo');
    summary.news = (newsK || []).filter((n) => n.k === 'retire').map((n) => ({ old: n.p.old, nu: n.p.nu, age: n.p.age, titles: n.p.titles }));          // audit 8 (lot J) : retraites et nouveaux pilotes, pour l'intersaison
    if (Pilote.on(d)) Pilote.endSeason(d, summary);          // R5 : statut, objectif d'écurie, reconnaissance, offres (dont la catégorie au-dessus)
    Recit.endSeason(d, summary);          // R6 : bilan de la saison d'histoire, scènes d'après la finale, gala
    const near = st[rank > 1 ? rank - 2 : 1]; if (!((d.heat || 0) >= 2 && d.drivers[d.rival])) d.rival = near && near.id !== 0 ? near.id : (d.rival || 1);          /* rivalité chaude : le rival reste (C32) */   // nouveau rival : celui qui vient de te devancer (ou le dauphin si tu as gagné)
    if (typeof Inter !== 'undefined' && Inter.on(d)) Inter.closeFin(d, summary);          // audit 8 (lot J) : bilan financier de la saison finie
    d.sid = nd === d.div ? d.sid + 1 : 1; d.div = nd; d.season++; if (typeof Inter !== 'undefined' && Inter.on(d)) Inter.fin(d); /* audit 8 (lot G) : le compte de la saison s'ouvre tout de suite ; ouvert au premier mouvement, il partait de la caisse déjà entamée */ d.round = 0; d.table = emptyTable(); d.last = null; d.rr = [];
    if (res !== 'stay') d.coach.adj = Math.round(d.coach.adj * 500) / 1000;
    summary.coach = Save.opt.coach ? coachEnd(d, rank) : 0;
    d.contract = pickContract(d, mulberry32((d.seed + d.season * 31) | 0));
    /* audit 8 (lot J) : nouvelle voiture (une part de l'acquis), génération de voitures, puis le règlement de la fédération (avant : une
       surcouche de 13i-dev.js appelait Dev.season après coup) */
    const gs = typeof Inter !== 'undefined' ? Inter.season(d, summary) : null;
    if (typeof Dev !== 'undefined') try { const reg = Dev.season(d, gs); if (reg) summary.reg = reg.id; } catch (e) { /* le développement ne bloque jamais la fin de saison */ }
    if (Patron.on(d)) Patron.season(d, rank);          // audit 8 (lot G) : contrat du coéquipier, recrues, partenaires de la nouvelle saison
    if (other) Patron.unlead(d, summary);
    if (bankrupt) {          /* C1/C11 v7 : faillite définitive, exécutée une fois la nouvelle saison ouverte (round 0 : la vente est possible) */
      if (Patron.on(d)) summary.bankrupt = Patron.bankruptcy(d);
      if (!summary.bankrupt) {          // sans écurie à vendre : restructuration unique, dette plafonnée à ½ victoire, reste effacé
        const unit = Math.max(1, Argent.crisisUnit(d)), capDebt = Math.round(0.5 * unit), debt0 = d.debt || 0;
        d.debt = Math.min(debt0, capDebt); d.crisis = Argent.crisisOf(d); d.crisisYears = 0; d.bankruptions = ((d.bankruptions | 0) + 1);
        d.rep = Math.max(0, Math.round(((d.rep || 0) - 5) * 10) / 10);
        summary.bankrupt = { team: '', value: 0, sold: 0, debt: debt0, paid: 0, writtenOff: debt0 - d.debt, bonus: 0, cash: Math.round(d.money), salary: d.salary || 0 };
      }
      d.offers = (d.offers || []).filter((o) => o.kind !== 'bossup' && o.kind !== 'bosssell');          // les occasions du patron n'existent plus
      summary.crisis = d.crisis; summary.bankruptWarn = null;
      if (typeof Career2 !== 'undefined' && d.inbox) Career2.mail(d, 'La fédération', summary.bankrupt.team ? 'Faillite de {t}' : 'Dette restructurée',
        summary.bankrupt.team ? '{t} est vendue d\'office pour {m} : les créanciers sont payés, le reste de la dette est effacé. Tu restes premier pilote de l\'équipe pour une saison, avec une prime de signature. Tu pourras racheter une écurie plus tard.' : 'Ta dette est plafonnée à une demi-victoire et le reste est effacé. La promotion reste bloquée tant qu\'elle n\'est pas remboursée.',
        { t: summary.bankrupt.team, m: typeof fmtMoney === 'function' ? fmtMoney(summary.bankrupt.sold) : summary.bankrupt.sold }, true);
    }
    d.summary = summary;
    return summary;
  }
  return { divOf, divName, divInfo, PTS, histDiv, races, mkContract, contractText, skillOf, aggrOf, venues, venue, emptyTable, standings, rankOf, racePoints, aiAge, start, grid, record, coach, coachEnd, level, contractOk, contractProgress, seasonPrize, endSeason, pickContract };
})();


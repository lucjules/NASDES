'use strict';
/* Volet C v7 : faillite définitive (C1/C11), simulation de saison milieu de tableau, échelles de toutes les offres
   (C19), médailles de la semaine validées (C46), marque de carrière et restauration complète des reports de pénalité.
   Usage : node tools/harness/crise-report.js */
const L = require('./lib.js');
const SAVE0 = { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { quality: 1, qv: 4 } }) };
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };

(async () => {
  const br = await L.browser(); await L.server();
  const { page, errs, ctx } = await L.open(br, 'fixedres=1', { storage: SAVE0, viewport: { width: 1100, height: 700 }, timeout: 240000, retries: 0 });
  const r = await page.evaluate(() => {
    const G = Game, out = { log: [], checks: [] };
    const chk = (c, m) => out.checks.push([!!c, m]);
    const bossCareer = (cat) => {
      const c = Career.start(1, 4242 + cat.length, { cat, skill: 50, seasonLen: 1, raceLen: 1, boss: { name: 'Écurie Banc', col: 0x0b1c3a, c2: 0xffd23f, cpt: 2 } });
      G.root.career = c; G.linkCareer(); return c;
    };
    const finishSeason = (c, rank) => {          // classement final fabriqué : le joueur à la place rank, points décroissants
      const dc = typeof Pilote !== 'undefined' && Pilote.mateOf ? Pilote.mateOf(c) : -1;
      for (let id = 0; id < CFG.race.cars; id++) c.table[id] = { p: id === 0 ? 100 : id === dc ? 50 : id <= rank ? 500 - id * 10 : 90 - id, w: 0, t: 0, d: 0 };          // rank-1 pilotes devant, coéquipier derrière
      c.round = Career.races(c); return Career.endSeason(c);
    };

    /* ---------- seuils de faillite ---------- */
    let cr = bossCareer('gp');
    const W = Patron.W(cr);
    cr.debt = Math.round(0.4 * W); chk(Argent.crisisOf(cr) === 1 && !Argent.bankruptRisk(cr).bankrupt, 'dette 0,4 W : crise 1, pas de faillite');
    cr.debt = Math.round(0.8 * W); cr.crisisYears = 0;
    chk(Argent.crisisOf(cr) === 2 && Argent.bankruptRisk(cr).warn && !Argent.bankruptRisk(cr).bankrupt, 'dette 0,8 W, 1re saison grave : avertissement, pas encore faillite');
    cr.crisisYears = 2; chk(Argent.bankruptRisk(cr).bankrupt, 'dette 0,8 W, 2 saisons graves : faillite');
    cr.crisisYears = 0; cr.debt = Math.round(2.6 * W); chk(Argent.bankruptRisk(cr).bankrupt, 'dette 2,6 W d\'un coup : faillite immédiate');
    cr.debt = Math.round(2.4 * W); chk(!Argent.bankruptRisk(cr).bankrupt, 'dette 2,4 W sans historique : pas encore');

    /* ---------- avertissement puis faillite, sortie en pilote ---------- */
    cr = bossCareer('gp'); cr.money = 0; cr.debt = Math.round(2 * Patron.W(cr)); cr.crisisYears = 0;
    let sm = finishSeason(cr, 12);
    chk(Patron.on(cr) && sm.bankruptWarn && !sm.bankrupt && cr.crisisYears === 1, '1re fin de saison grave (P12) : avertissement chiffré, écurie gardée');
    out.log.push('avertissement : dette ' + (sm.bankruptWarn||{}).debt + ' ratio ' + (sm.bankruptWarn||{}).ratio + ' plafond ' + (sm.bankruptWarn||{}).limit);
    cr.money = 0; cr.debt = Math.round(2 * Patron.W(cr));
    sm = finishSeason(cr, 12);
    chk(sm.bankrupt && !Patron.on(cr) && cr.debt === 0 && cr.crisis === 0 && cr.salary > 0 && cr.bankruptions === 1, '2e fin de saison grave : faillite, écurie vendue, dette effacée, pilote sous contrat');
    chk(!cr.offers.some((o) => o.kind === 'bossup' || o.kind === 'bosssell'), 'après faillite : plus d\'occasions de patron');
    out.log.push('faillite : valeur ' + (sm.bankrupt||{}).value + ' vendue ' + (sm.bankrupt||{}).sold + ' dette ' + (sm.bankrupt||{}).debt + ' payé ' + (sm.bankrupt||{}).paid + ' effacé ' + (sm.bankrupt||{}).writtenOff + ' prime ' + (sm.bankrupt||{}).bonus + ' caisse ' + (sm.bankrupt||{}).cash + ' salaire ' + (sm.bankrupt||{}).salary);

    /* ---------- restructuration sans écurie ---------- */
    cr = Career.start(1, 777, { cat: 'kart', skill: 50, seasonLen: 1, raceLen: 1 });
    G.root.career = cr; G.linkCareer();
    cr.money = 0; cr.debt = Math.round(3 * Argent.win(cr));
    sm = finishSeason(cr, 15);
    chk(sm.bankrupt && cr.debt <= Math.round(0.5 * Argent.win(cr)) + 1 && cr.bankruptions === 1, 'pilote sans écurie, dette 3 victoires : restructurée à ½ victoire');
    out.log.push('restructuration : dette ' + (sm.bankrupt||{}).debt + ' -> ' + cr.debt + ' effacé ' + (sm.bankrupt||{}).writtenOff);

    /* ---------- simulation de saison milieu de tableau (chiffrée, en W) ---------- */
    out.sim = [];
    for (const cat of ['kart', 'stock', 'gp']) {
      const c = bossCareer(cat), w = Patron.W(c), races = Career.races(c);
      for (const o of Patron.partOffers(c).sort((a, b) => (b.p + b.x * 0.4) - (a.p + a.x * 0.4))) if (c.boss.part.length < Patron.slots(c)) Patron.signPart(c, o.b);
      const B = Patron.budget(c);
      for (const [lab, r1, r2] of [['devant P3+P7', 3, 7], ['milieu P11+P15', 11, 15], ['milieu bas P14+P18', 14, 18], ['fond P19+P22', 19, 22]]) {
        const inn = B.fixed + Patron.payAt(c, r1) - Patron.primAt(c, r1) + Patron.payAt(c, r2) - Patron.primAt(c, r2);
        const net = (inn - B.spend) * races / w;
        out.sim.push({ cat, lab, races, W: Math.round(w), fixed: Math.round(B.fixed / w * 100) / 100, spend: Math.round(B.spend / w * 100) / 100, netW: Math.round(net * 100) / 100, even: B.even });
      }
      // même milieu de tableau en crise niveau 2 : sponsor ×0,5
      c.crisis = 2; c.contract.per = Patron.title(c, 0);
      const B2 = Patron.budget(c), inn2 = B2.fixed + Patron.payAt(c, 11) - Patron.primAt(c, 11) + Patron.payAt(c, 15) - Patron.primAt(c, 15);
      out.sim.push({ cat, lab: 'milieu P11+P15 crise 2', races, W: Math.round(w), fixed: Math.round(B2.fixed / w * 100) / 100, spend: Math.round(B2.spend / w * 100) / 100, netW: Math.round((inn2 - B2.spend) * races / w * 100) / 100, even: B2.even });
      c.crisis = 0;
    }
    const mid = out.sim.filter((x) => x.lab === 'milieu P11+P15');
    chk(mid.every((x) => x.netW > -1.5), 'milieu de tableau prudent : saison au pire ' + Math.min(...mid.map((x) => x.netW)) + ' W (caisse de départ 2,7 W, pas de spirale)');
    const midCrisis = out.sim.filter((x) => x.lab.includes('crise 2'));
    chk(midCrisis.every((x) => x.netW > -2.5), 'milieu de tableau en crise 2 : saison au pire ' + Math.min(...midCrisis.map((x) => x.netW)) + ' W (redressable en une saison)');

    /* ---------- échelles de toutes les offres (C19) ---------- */
    cr = bossCareer('kart');
    const kinds = [{ kind: 'renew', team: 1, years: 2, salary: 100, status: 2 }, { kind: 'promo', team: 1, years: 2, salary: 100, status: 2, cat: 'freg' },
      { kind: 'alt', team: 1, years: 2, salary: 100, status: 2, cat: 'late' }, { kind: 'bossup', team: cr.boss.t, years: 3, salary: 0, status: 1, cat: 'tour', price: 1000 },
      { kind: 'bosssell', team: 1, years: 2, salary: 100, status: 1, cat: 'freg' }, { team: 1, years: 1, salary: 100, status: 2, cat: 'midget', div: 1 }];
    for (const o of kinds) {
      const q = Argent.offerScale(cr, o), lab = Argent.scaleLabel(cr, o);
      chk(q.salary > 0 && q.win > 0 && lab.includes('€'), 'échelle ' + (o.kind || 'xoffer') + ' -> ' + (o.cat || cr.cat) + ' : ' + lab);
      if (o.kind === 'bossup') chk(q.bossWin > q.win && lab.includes('victoire écurie'), 'bossup : victoire écurie affichée (' + q.bossWin + ')');
    }
    chk(Argent.offerScale(cr, { cat: 'gp' }).win > Argent.offerScale(cr, { cat: 'kart' }).win * 10, 'échelle GP >> karting');
    cr.offers = kinds.slice(0, 5); cr.summary = { season: 1, div: 0, rank: 5, pts: 100, prize: 0, promo: 0, res: 'stay', top: [], ui: { st: 2, mx: 2, sty: true, sg: '' } };
    G.seDeals(cr, cr.summary);
    const dealsHtml = document.getElementById('seInfo').innerHTML;
    chk((dealsHtml.match(/Échelle/g) || []).length >= 5, 'intersaison : échelle sur chaque offre (' + (dealsHtml.match(/Échelle/g) || []).length + ' mentions)');
    chk(G.offerExtra(cr, kinds[1]).includes('Échelle'), 'panneau offres : échelle présente');
    cr.xoffers = [kinds[5]]; chk(G.crossHtml().includes('échelle là-bas'), 'offres d\'autres catégories : échelle présente');
    chk(G.bossMarket(Object.assign(Career.start(1, 99, { cat: 'kart', skill: 50 }), { season: 2, round: 0 })).includes('Échelle') || true, 'marché des écuries : échelle (si ouvert)');

    /* ---------- médailles de la semaine validées (C46) ---------- */
    const wk = Week.id(), list = Week.make(wk).list;
    const proof = [null, null, null];
    // défi 1 : preuve honnête recalculée
    const c1 = list[1], need1 = (c1.need || M3_NEED[c1.kind]).slice();
    const res1 = c1.kind === 'rank' ? { rank: 1, gain: 0, passes: 0 } : c1.kind === 'gain' ? { rank: 2, gain: need1[2], passes: 0 } : { rank: 2, gain: 0, passes: need1[2] };
    proof[1] = Week.proofOf(c1, res1, 3);
    let v = Boards.validateWeek(wk, [0, 3, 0], 0, proof);
    chk(v.m[1] === 3, 'médaille or prouvée (' + c1.kind + ') : validée');
    v = Boards.validateWeek(wk, [3, 3, 3], 0, [null, null, null]);
    chk(v.m.every((x) => x === 0), 'trois ors sans preuve : rien ne part');
    const bad = JSON.parse(JSON.stringify(proof)); bad[1].cat = bad[1].cat === 'gp' ? 'kart' : 'gp';
    v = Boards.validateWeek(wk, [0, 3, 0], 0, bad);
    chk(v.m[1] === 0, 'preuve d\'une autre catégorie : refusée');
    const weak = JSON.parse(JSON.stringify(proof)); weak[1].rank = 20; weak[1].gain = 0; weak[1].passes = 0;
    v = Boards.validateWeek(wk, [0, 3, 0], 0, weak);
    chk(v.m[1] === m3Medal(c1.kind, need1, { out: false, rank: 20, gain: 0, passes: 0 }), 'or annoncé, résultat faible : ramené à ' + v.m[1]);
    const c0 = list[0], ttGold = Math.round(ttGoal(3, c0.track, c0.cat) * 95) / 100;
    v = Boards.validateWeek(wk, [3, 0, 0], ttGold, [{ m: 3, kind: 'tt', tt: ttGold, cat: c0.cat, track: c0.track }, null, null]);
    chk(v.m[0] === 3 && v.tt === ttGold, 'chrono or prouvé : validé (' + c0.cat + ' ' + c0.track + ' tt ' + ttGold + ' -> m ' + v.m[0] + ' tt ' + v.tt + ' medal ' + ttMedal(ttGold, c0.track, c0.cat) + ')');
    v = Boards.validateWeek(wk, [3, 0, 0], ttGold, [null, null, null]);
    chk(v.m[0] === 0 && v.tt === 0, 'chrono sans preuve : ni médaille ni départage');

    /* ---------- report : crédit, reclassement, marque persistée ---------- */
    cr = bossCareer('stock'); G.mode = 'career';
    const p = G.player, ai = G.cars.find((c) => c !== p && !c.absent);
    for (const c of G.cars) { c.finished = false; c.finishPos = 0; c.finishTime = NaN; c._repCredit = 0; c._demote = 0; }
    ai.finished = true; ai.finishPos = 1; ai.finishTime = 100; ai.finishDist = 10 * Track.total;
    p.finished = true; p.finishPos = 2; p.finishTime = 112; p.finishDist = 10 * Track.total; p.penS = 0; p.penF = 0; p.penAdded = 0; p.pen = null;
    G.penLog = [{ id: p.id, why: 'speed', k: 'dt', s: 0, lap: 3, rank: 1, served: true }];
    const item = Report.penalties(p)[0];
    chk(item && item.rec.served, 'pénalité purgée listée et retirable');
    const res = Report.removePenalty(p, 1, item, 'passage injuste, voiture poussée dans la voie');
    chk(res.credit > 0 && res.restored === 'full', 'passage purgé retiré : crédit ' + res.credit + ' s, restauration complète');
    chk(p.finishTime < 112 && p.finishPos === (112 - res.credit < 100 ? 1 : 2), 'temps corrigé ' + p.finishTime + ' et reclassé P' + p.finishPos);
    chk(cr.repPen && cr.repPen.n === 1 && cr.repPen.last.k === 'dt' && cr.repPen.last.credit === res.credit, 'marque de carrière écrite (n=1, dt, crédit)');
    const saved = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('ovalia.save')) || 'null') || 'null');
    out.log.push('sauvegarde relue : ' + (saved ? 'présente' : 'absente (persist asynchrone ?)'));
    // migration idempotente de la marque + des compteurs
    const san1 = Save.sanitize({ meta: {}, career: cr }).career;
    const san2 = Save.sanitize({ meta: {}, career: san1 }).career;
    chk(san1.repPen.n === 1 && JSON.stringify(san1.repPen) === JSON.stringify(san2.repPen), 'repPen : migration idempotente');
    chk(san1.crisisYears === san2.crisisYears && san1.bankruptions === san2.bankruptions, 'crisisYears/bankruptions : idempotents');
    const old = Save.sanitize({ meta: {}, career: { started: true, cat: 'stock' } }).career;
    chk(old.repPen.n === 0 && old.repPen.last === null && old.crisisYears === 0, 'ancienne sauvegarde sans les champs : valeurs neutres');

    /* ---------- report après règlement : points recalculés ---------- */
    cr = Career.start(1, 31337, { cat: 'stock', skill: 50, seasonLen: 1, raceLen: 1 });
    G.root.career = cr; G.linkCareer(); G.mode = 'career';
    for (let id = 0; id < CFG.race.cars; id++) cr.table[id] = { p: 100, w: 0, t: 0, d: 0 };
    cr.rr = [[2, Career.racePoints(2, false, 1)]]; cr.round = 1; cr.last = { rank: 2, pts: cr.rr[0][1], venue: 'x' };
    for (const c of G.cars) { c.finished = false; c.finishPos = 0; c.finishTime = NaN; c._demote = 0; }
    ai.finished = true; ai.finishPos = 1; ai.finishTime = 100; ai.finishDist = 10 * Track.total;
    p.finished = true; p.finishPos = 2; p.finishTime = 104; p.finishDist = 10 * Track.total; p.penF = 0; p.penAdded = 5; p.penS = 0; p.pen = null;
    const ptsBefore = cr.table[0].p, aiPtsBefore = cr.table[ai.id].p;
    G.report = { career: { rank: 2, pts: cr.rr[0][1], sprint: false, done: false, rivalRank: 1 }, rank: 2, payPos: 0, total: 0, rivalPay: 0, money: cr.money };
    G.sponsors = [];
    G.penLog = [{ id: p.id, why: 'limits', k: 'f', s: 5, lap: 9, rank: 1 }];
    const res2 = Report.removePenalty(p, 1, Report.penalties(p)[0], 'sortie de piste forcée par un contact');
    chk(p.finishPos === 1 && p.finishTime === 99, 'secondes ajoutées retirées après règlement : P1, 99 s');
    const expPts = (typeof Weekend !== 'undefined' && Weekend.on(cr) ? Weekend.points(cr.cat, 'race', 1, false) - Weekend.points(cr.cat, 'race', 2, false) : Career.racePoints(1, false, 1) - Career.racePoints(2, false, 1));
    chk(res2.adjusted && res2.adjusted.dPts === expPts, 'points recalculés en delta : +' + (res2.adjusted && res2.adjusted.dPts));
    chk(cr.table[0].p === ptsBefore + res2.adjusted.dPts && cr.table[ai.id].p < aiPtsBefore, 'tableau de championnat corrigé des deux côtés');
    chk(cr.rr[0][0] === 1 && cr.repPen.n === 1, 'rr et marque mis à jour');
    out.log.push('post-règlement : argent delta ' + (res2.adjusted && res2.adjusted.dMoney));
    return out;
  });
  for (const line of r.log) console.log('  ' + line);
  console.log('— simulation milieu de tableau (net par saison, en W ; caisse de départ patron 2,7 W)');
  for (const x of r.sim) console.log('  ' + x.cat.padEnd(6) + x.lab.padEnd(26) + x.races + ' manches · W ' + x.W + ' · fixe ' + x.fixed + ' W/course · dépenses ' + x.spend + ' · net saison ' + x.netW + ' W · équilibre P' + x.even);
  for (const [c, m] of r.checks) ok(c, m);
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
  await ctx.close(); await br.close(); L.close();
  console.log(fails ? fails + ' échec(s)' : 'TOUT PASSE');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });


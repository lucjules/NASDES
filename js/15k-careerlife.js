'use strict';
/* =====================================================================
   9m. VIE DE CARRIÈRE (OVALIA 2 · lot 4) : école de pilotage et licences propres à chaque carrière,
   offres d'écuries d'autres catégories (il faut la licence), épreuves annexes facultatives entre les manches
   (anciens défis et scénarios), coupe d'intersaison, objectifs de carrière, textes adaptés à la catégorie.
   ===================================================================== */
const LIC_NAMES = ['aucune', 'C', 'B', 'A'];
const CAT_LV = { mower: 0, derby: 0, monster: 1, freg: 1, late: 1, mod: 1, truck: 1, retro: 1, stock: 2, sprint: 2, gt: 2, indy: 3, hyper: 3, gp: 3, endu: 3, kart: 0, legends: 1, midget: 1, smod: 2, rx: 2, drift: 2, fe: 3, fesp: 2, tour: 1, heavy: 2 };      // niveau de la catégorie : décide des offres d'autres écuries et des séries parallèles
const SIDE_POOL = ['ta', 'start', 'rev', 'sclap', 'scfue', 'scrai', 'scdef', 'scrst'];
const CAREER_GOALS = [
  { id: 'win1', text: 'Gagner une course', p: (c) => [Math.min(c.totals.wins, 1), 1], fans: 400 },
  { id: 'pod5', text: 'Monter 5 fois sur le podium', p: (c) => [Math.min(c.totals.podiums, 5), 5], fans: 600 },
  { id: 'nat', text: 'Atteindre la division Nationale', p: (c) => [c.div >= 1 || c.hist.some((h) => h.div >= 1) ? 1 : 0, 1], fans: 800 },
  { id: 'elite', text: 'Atteindre la division Élite', p: (c) => [c.div >= 2 || c.hist.some((h) => h.div >= 2) ? 1 : 0, 1], fans: 1500 },
  { id: 'title', text: 'Remporter un titre', p: (c) => [Math.min(c.totals.titles, 1), 1], fans: 2500 },
  { id: 'win10', text: 'Gagner 10 courses', p: (c) => [Math.min(c.totals.wins, 10), 10], fans: 3000 },
  { id: 'xcat', text: 'Courir dans une deuxième catégorie', p: (c) => [Math.max(0, Math.min(1, (c.catsRun || []).length - 1)), 1], fans: 1200 },
  { id: 'owner', text: 'Fonder ton écurie', p: (c) => [c.owner || Patron.on(c) ? 1 : 0, 1], fans: 2000 },
  { id: 'fans50', text: 'Atteindre 50 000 fans', p: (c) => [Math.min(Math.floor(c.fansMax / 1000), 50), 50], fans: 0 }
];

const CareerLife = (() => {
  const defaults = () => ({ xoffers: [], side: null, cupOffer: null, cup: null, goals: {}, catsRun: [] });
  const int = (x, a, b, d) => (typeof x === 'number' && isFinite(x) ? Math.round(clamp(x, a, b)) : d);
  function sanitize(c, o) {
    Object.assign(o, defaults());
    if (Array.isArray(c.xoffers)) o.xoffers = c.xoffers.slice(0, 2).filter((x) => x && CAT[x.cat] && CAT[x.cat].disc).map((x) => ({ cat: x.cat, team: int(x.team, 0, TEAMS.length - 1, 0), div: int(x.div, 0, 2, 0), salary: int(x.salary, 0, 1e7, 0), years: int(x.years, 1, 3, 2) }));
    const s = c.side; if (s && typeof s === 'object' && SIDE_POOL.includes(s.id) && TRACKS[s.track]) o.side = { s: int(s.s, 1, 999, 1), r: int(s.r, 0, 39, 0), id: s.id, track: s.track, done: s.done === true, medal: int(s.medal, 0, 3, 0) };
    const q = c.cupOffer; if (q && typeof q === 'object' && DISC[q.disc]) o.cupOffer = { s: int(q.s, 1, 999, 1), disc: q.disc, on: q.on === true };
    const k = c.cup; if (k && typeof k === 'object' && DISC[k.d] && k.s && typeof k.s === 'object') { const pts = {}; for (const id in k.s.pts) if (/^\d+$/.test(id) && +id < 40) pts[id] = int(k.s.pts[id], 0, 9999, 0); o.cup = { d: k.d, s: { r: int(k.s.r, 0, 5, 0), pts, best: int(k.s.best, 0, 3, 0) } }; }
    if (c.goals && typeof c.goals === 'object') for (const g of CAREER_GOALS) if (c.goals[g.id]) o.goals[g.id] = int(c.goals[g.id], 1, 999, 1);
    o.catsRun = Array.isArray(c.catsRun) ? c.catsRun.filter((k, i, a) => CAT[k] && a.indexOf(k) === i) : [];
    if (!o.catsRun.includes(o.cat)) o.catsRun.push(o.cat);
  }
  /* épreuves annexes qui existent dans ce sport : rien en derby ni en drift (ni chrono, ni place à gagner), pas de pluie dans une série qui ne court
     que sur le sec, pas de prolongation en double file hors des courses américaines, pas de réservoir vide dans une course de quelques minutes */
  function sideList(c) {
    const id = catDisc(c).id, S = Sport.of(id), us = US_SERIES.has(id); if (!S.chrono) return [];
    return SIDE_POOL.filter((k) => (k !== 'scrai' || !us) && (k !== 'scrst' || us) && (k !== 'scfue' || S.stops === 'plan') && (S.quali || k === 'ta' || k === 'rev') && (!(catDisc(c).field < 10) || (k !== 'sclap' && k !== 'scrai' && k !== 'start')));
  }
  /* épreuve annexe : une toutes les 3 manches, facultative, sur un circuit de la catégorie */
  function side(c) {
    if (c.round % 3 !== 1 || c.round >= Career.races(c) - 1) return null;
    if (c.side && c.side.s === c.season && c.side.r === c.round) return c.side;
    const rng = mulberry32((c.seed * 31 + c.season * 977 + c.round * 13) | 0), D = catDisc(c), L = sideList(c); if (!L.length) return null;
    c.side = { s: c.season, r: c.round, id: L[Math.floor(rng() * L.length)], track: (D.base || D.tracks)[Math.floor(rng() * (D.base || D.tracks).length)], done: false, medal: 0 };
    return c.side;
  }
  const sidePrize = (c, medal) => Argent.round([0, 700, 1400, 2400][medal] * ecoOf(c) * (CFG.career.divs[c.div] || CFG.career.divs[0]).pay * 2);
  /* offres d'écuries d'autres catégories : après une bonne saison (podium du championnat ou montée) */
  function crossOffers(c, rank, promoted) {
    c.xoffers = [];
    if (!(rank <= 3 || promoted) || c.owner || Patron.on(c)) return;          // propriétaire de son écurie : pas d'offre
    const rng = mulberry32((c.seed + c.season * 4243) | 0), tier = (CAT_LV[c.cat] || 1) + (c.div >= 2 ? 1 : 0), pool = CATEGORIES.filter((k) => k.id !== c.cat && !k.fun && k.disc && DISC[k.disc] && (CAT_LV[k.id] || 1) <= tier);      // les catégories reines se méritent en Élite
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    for (const k of pool.slice(0, rng() < 0.5 ? 1 : 2)) {
      const team = 1 + Math.floor(rng() * (TEAMS.length - 1)), div = k.eco < CAT[c.cat].eco ? Math.min(2, c.div + 1) : Math.max(0, c.div - 1);
      c.xoffers.push({ cat: k.id, team, div, salary: Argent.salary(c, team, 2, k.id, div), years: 2 });
    }
  }
  /* signer dans une autre catégorie : nouvelle voiture, nouveau championnat, la catégorie s'ouvre pour toutes les carrières */
  function acceptCross(c, i) {
    const o = c.xoffers[i]; if (!o) return false;
    if (!c.catsRun.includes(c.cat)) c.catsRun.push(c.cat);          // la catégorie qu'on quitte compte aussi
    /* pilote sous contrat : le même chemin qu'une offre d'écurie (contrat, objectif, garage de l'écurie). Avant : la fiche affichait encore l'ancienne écurie et l'ancien objectif */
    if (Pilote.on(c)) Pilote.accept(c, { team: o.team, years: o.years, salary: o.salary, status: 2, goal: Pilote.goalFor(c, o.team, 2, mulberry32((c.seed ^ (c.season * 4243)) >>> 0 || 1)), cat: o.cat, div: o.div, kind: 'alt' });
    c.cat = o.cat; c.div = o.div; c.team = o.team; c.salary = o.salary; c.contractLeft = o.years; c.sat = 55; c.offers = []; c.xoffers = []; c.sid = 1;
    c.table = Career.emptyTable(); c.round = 0; c.chase = [];
    if (Pilote.on(c)) { if (c.sponsorOffers.length) Career2.sponsorOffers(c); } else { c.cars = {}; c.owned = ['std']; c.car = 'std'; CatCareer.selectModel(c, 'std'); }
    if (!c.catsRun.includes(o.cat)) c.catsRun.push(o.cat);
    Save.unlockCat(o.cat); return true;
  }
  /* objectifs atteints (renvoie les nouveaux) */
  const goalFans = (c, g) => Math.round(g.fans * Math.max(0.15, Career2.fansCap(c) / 250000) / 10) * 10;          // à l'échelle du public de la catégorie, comme les autres gains de fans
  function goals(c) { const nu = []; for (const g of CAREER_GOALS) { if (c.goals[g.id]) continue; const [a, b] = g.p(c); if (a >= b) { c.goals[g.id] = c.season; c.fans += goalFans(c, g); c.fansMax = Math.max(c.fansMax, c.fans); nu.push(g); } } return nu; }
  return { defaults, sanitize, side, sidePrize, crossOffers, acceptCross, goals, goalFans };
})();

/* les récits citent la catégorie avec la division */
{
  storyView = function (b, c, x) { const p = b.p(c, x || {}); if (p.div && c && CAT[c.cat] && c.cat !== 'stock') p.div += ' (' + T(CAT[c.cat].name) + ')'; return { title: T(b.title), text: T(Meta.ctr(c, b.text), p), params: p }; };
}

Object.assign(Game, {
  careerSide: null,
  /* lance une activité annexe (épreuve, coupe) depuis le QG ; on revient au QG ensuite */
  startSide(kind, id, track, disc) {
    this.persist(); this.hideHub(); this.careerSide = { kind, id, disc: disc || null };
    if (kind === 'cup') { this.loaded(() => { this.cupSwap(true); this.startSpecial('cup', null, disc); this.cupSwap(false); }); return; }
    this.startSpecial(id, track);
  },
  /* la coupe d'intersaison a son propre classement, rangé dans la carrière (pas celui des coupes de l'écran Défis) */
  cupSwap(on) {
    const meta = this.root.meta, cr = this.root.career, d = this.careerSide && this.careerSide.disc; if (!d || !cr) return;
    meta.cups = meta.cups || {};
    if (on) { this._cupBak = meta.cups[d] || null; meta.cups[d] = cr.cup && cr.cup.d === d ? cr.cup.s : { r: 0, pts: {}, best: 0 }; }
    else { cr.cup = { d, s: meta.cups[d] }; if (this._cupBak) meta.cups[d] = this._cupBak; else delete meta.cups[d]; this._cupBak = null; }
  },
  sideBack() {
    const cs = this.careerSide; this.careerSide = null; $('results').classList.remove('on');
    this.endSpecial(); this.setMode('career'); this.linkCareer(); this.gridMode = null; this.enterHub();
    if (cs) { this.hubTab = 'next'; this.renderHub(); }
  },
  /* cartes du QG : épreuve annexe, coupe d'intersaison, offres d'autres catégories, objectifs */
  lifeCards() {
    const cr = this.career, s = CareerLife.side(cr); let h = '';
    if (cr.cupOffer && cr.cupOffer.s === cr.season && cr.round === 0) {
      const st = cr.cup && cr.cup.d === cr.cupOffer.disc && cr.cup.s ? cr.cup.s : { r: 0 };          // l'état de la coupe de cette carrière
      h += '<div class="hcard"><h3>' + T('COUPE D\'INTERSAISON') + '</h3><div class="note">' + T('Sur invitation : {n} courses avant la nouvelle saison. Prix au classement final.', { n: Modes.CUP_N }) + '</div>' +
        '<div class="qchips"><div class="chip on" data-hx="cup" role="button">' + T(st.r > 0 ? 'Continuer · manche {a}/{b}' : 'Participer', { a: st.r + 1, b: Modes.CUP_N }) + '</div><div class="chip" data-hx="cupno" role="button">' + T('Passer mon tour') + '</div></div></div>';
    }
    if (s && !s.done) {
      const m = MODE2[s.id] || SPECIAL.find((x) => x.id === s.id) || { name: s.id };
      h += '<div class="hcard"><h3>' + T('ÉPREUVE ANNEXE (FACULTATIVE)') + '</h3><div><b>' + escH(T(m.name)) + '</b> · ' + escH(T(TRACKS[s.track].name)) + '</div><div class="note">' + escH(T(m.desc || '')) + '</div>' +
        '<div class="note">' + T('Prix : jusqu\'à {m} et des fans selon la médaille.', { m: fmtMoney(CareerLife.sidePrize(cr, 3)) }) + '</div><div class="qchips"><div class="chip on" data-hx="side" role="button">' + T('Participer ▸') + '</div></div></div>';
    } else if (s && s.done) h += '<div class="hcard"><h3>' + T('ÉPREUVE ANNEXE') + '</h3><div class="note">' + T('Déjà courue : {m}.', { m: T(['aucune médaille', 'bronze', 'argent', 'or'][s.medal]) }) + '</div></div>';
    return h;
  },
  goalsHtml() {
    const cr = this.career;
    return '<div class="hcard"><h3>' + T('OBJECTIFS DE CARRIÈRE') + '</h3>' + CAREER_GOALS.filter((g) => cr.goals[g.id] || !(g.id === 'fans50' && Career2.fansCap(cr) < 70000) && !(Career.divOf(cr.cat, cr.div).flat && (g.id === 'nat' || g.id === 'elite'))).map((g) => { const [a, b] = g.p(cr), ok = !!cr.goals[g.id]; return '<div class="wkstep"><b>' + (ok ? '✓' : '') + '</b><div><span>' + T(g.text) + '</span><small>' + (ok ? T('Atteint en saison {s}', { s: cr.goals[g.id] }) : a + ' / ' + b) + (g.fans ? ' · ' + T('+{n} fans', { n: fmtInt(CareerLife.goalFans(cr, g)) }) : '') + '</small></div></div>'; }).join('') + '</div>';
  },
  crossHtml() {
    const cr = this.career; if (!cr.xoffers.length) return '';
    return '<div class="hcard"><h3>' + T('OFFRES D\'AUTRES CATÉGORIES') + '</h3>' + cr.xoffers.map((o, i) => {
      return '<div class="wkstep"><b></b><div><span>' + escH(T(CAT[o.cat].name)) + ' · ' + escH(T(TEAMS[o.team].name)) + '</span><small>' + (Career.divName(o.cat, o.div) ? Career.divName(o.cat, o.div) + ' · ' : '') + T('salaire {m} par course · {y} saisons', { m: fmtMoney(o.salary), y: o.years }) + '</small></div>' +
        '<div class="chip on" data-hx="xaccept:' + i + '" role="button">' + T('Signer') + '</div>' + '</div>';
    }).join('') + '<div class="note">' + T('Signer, c\'est changer de catégorie : nouvelle voiture, nouveau championnat. Ta carrière continue.') + '</div></div>';
  }
});

/* ---------- branchements ---------- */
{
  const G = Game;
  const rh = G.renderHub; G.renderHub = function () {
    rh.call(this);
    if (this.hubTab === 'next') { const col = document.querySelector('#hubBody .hcol'); if (col) col.insertAdjacentHTML('beforeend', this.lifeCards() + (this.career.xoffers.length ? this.crossHtml() : '')); }
  };
  const ha = G.hubAct; G.hubAct = function (a, el) {
    const cr = this.career, [k, v] = a.split(/:(.*)/);
    if (k === 'side') { const s = CareerLife.side(cr); if (s && !s.done) this.startSide('event', s.id, s.track, catDisc(cr).id); return; }
    if (k === 'cup') { cr.cupOffer.on = true; this.startSide('cup', 'cup', null, cr.cupOffer.disc); return; }
    if (k === 'cupno') { cr.cupOffer = null; this.persist(); this.renderHub(); return; }
    if (k === 'xaccept') { const o = cr.xoffers[+v]; if (CareerLife.acceptCross(cr, +v)) { Career2.mail(cr, TEAMS[cr.team].name, 'Nouveau défi', 'Bienvenue en {k}. Nouvelle voiture, nouveau championnat : à toi de jouer.', { k: T(CAT[o.cat].name) }); this.toast(T('Tu passes en {k}', { k: T(CAT[o.cat].name) }), 2600); this.persist(); this.enterHub(); } return; }
    return ha.call(this, a, el);
  };
  /* médaille d'une activité annexe : épreuve (prix), coupe (prix au classement final) */
  const ss = G.settleSpecial; G.settleSpecial = function () {
    const cup = this.careerSide && this.careerSide.kind === 'cup'; if (cup) this.cupSwap(true);
    ss.call(this); if (cup) this.cupSwap(false);
    const cs = this.careerSide, cr = this.root.career; if (!cs || !cr || !cr.started) return;
    const r = this.report && this.report.special, medal = r ? r.medal || 0 : 0;
    if (cs.kind === 'event' && cr.side) { cr.side.done = true; cr.side.medal = medal; const m = CareerLife.sidePrize(cr, medal); cr.money += m; Career2.addFans(cr, { pct: 0.01 * medal, add: 150 * medal }); if (r) r.careerPrize = m; }
    else if (cs.kind === 'cup' && r && r.cup && r.cup.done) { const m = Argent.round([0, 6000, 3500, 2000, 1000][Math.min(4, r.cup.me || 4)] * ecoOf(cr)); cr.money += m; cr.cupOffer = null; cr.cup = null; Career2.mail(cr, 'Coupe d\'intersaison', 'Fin de la coupe', 'Tu termines {r} de la coupe : prime de {m}.', { r: ord(r.cup.me), m: fmtMoney(m) }); if (r) r.careerPrize = m; }
    this.persist();
  };
  G.resSide = function () {          // R9 : appelé par Game.drawResults
    const r = this.report; if (!this.careerSide || !r || !r.special) return;
    $('btnGarage').textContent = T('RETOUR AU QG'); $('againTxt').textContent = this.careerSide.kind !== 'cup' ? T('REJOUER') : r.special.cup && !r.special.cup.done ? T('MANCHE SUIVANTE') : T('RETOUR AU QG');
    const rg = $('resGains'); if (r.special.careerPrize && !rg.querySelector('.cprize')) rg.insertAdjacentHTML('beforeend', '<div class="g tot cprize"><span>' + T('Prix (carrière)') + '</span><em>+' + fmtMoney(r.special.careerPrize) + '</em></div>');
  };
  G.backSide = function () { if (!this.careerSide) return false; this.sideBack(); return true; };          // R9 : appelé par Game.resultsBack
  G.againSide = function () {          // R9 : appelé par Game.onAgain
    const cs = this.careerSide, cr = this.root.career;
    if (cs && cs.kind === 'event') { this.sideBack(); return true; }
    if (cs && cs.kind === 'cup') { if (cr && cr.cupOffer) { $('results').classList.remove('on'); this.endSpecial(); this.startSide('cup', 'cup', null, cs.disc); } else this.sideBack(); return true; }          // manche suivante de la coupe de la carrière
    return false;
  };
  /* fin de saison : offres d'autres catégories, coupe d'intersaison ; après chaque course : objectifs */
  const es = Career.endSeason; Career.endSeason = function (d) {
    const sm = es.call(this, d); CareerLife.crossOffers(d, sm.rank, sm.res === 'promo');
    if (sm.rank <= 8) d.cupOffer = { s: d.season, disc: catDisc(d).id, on: false };
    return sm;
  };
  const bg = G.beginRace; G.beginRace = function () { const cr = this.mode === 'career' && this.career; if (cr && cr.round === 0 && cr.cupOffer) { cr.cupOffer = null; cr.cup = null; } return bg.call(this); };      // la saison commence : la coupe d'intersaison est close
}

'use strict';
/* =====================================================================
   15zx. SAISON DE TERRE (plan 2027, lot 10) : A3, l'été sur la terre battue, sur la voie Ovale entre les Late models
   et les Camions (plan 02-histoire.md §7.1).
   - Six soirées sur les quatre ovales de terre du jeu (Terre battue, Terre longue, Bullring de Terre Rouge, Ovale des
     Moissons), avec une équipe invitée, Fontanel Terre, et une voiture au choix : Sprint cars, Midgets ou Modifieds.
     Les Super-modifieds n'y sont pas : ils courent sur l'asphalte, comme les vrais (ils restent aux ovales courts goudronnés).
   - La soirée de terre (le format réel des pistes de terre) : chaque manche du championnat se court en trois temps.
       1. Manches qualificatives : le plateau est tiré au sort en deux manches (même tirage à chaque essai de la manche).
          Tu cours la tienne ; l'autre est jouée sans 3D (niveau de chaque pilote et un peu de hasard, comme les
          qualifications). Les S.dirt.x premiers de chaque manche vont directement en finale A.
       2. Repêchage : tous les autres ; les S.dirt.l premiers rejoignent la finale A, en fond de grille. Si tu n'y
          arrives pas, l'organisateur accorde une place provisoire à l'équipe invitée : départ en fond de grille.
       3. Finale A : la seule course qui compte au championnat. Les pilotes non qualifiés ne marquent pas de points.
     Entre deux courses, l'écran de résultats montre les deux manches et la suite ; on peut repasser par le QG (garage,
     réglages) : la soirée reprend où elle en était. La piste garde son état d'une course à l'autre (trajectoire tassée,
     terre repoussée à l'extérieur : TrackState, 15zn). Une page rechargée en pleine soirée la fait recommencer.
   Grille de la finale A : premiers des deux manches, puis deuxièmes, etc. (alternés), puis les repêchés, dans leur ordre.
   ===================================================================== */

/* ---------- personnages ---------- */
Object.assign(HIST_WHO, {
  gaby: { n: 'Gaby Fontanel', r: HT('Chef d\'écurie, Fontanel Terre', 'Team boss, Fontanel Terre'), f: { skin: '#c98d68', hair: '#6b4a2e', hs: 'cap', top: '#8a3b12', acc: '' } },
  jade: { n: 'Jade Lasserre', r: HT('Reine de la terre rouge', 'Queen of the red dirt'), f: { skin: '#e9c3a2', hair: '#2b1d14', hs: 'tied', top: '#2f5d3a', acc: '' } }
});
HIST_REL.gaby = [-3, 3]; HIST_REL.jade = [-3, 3];

/* ---------- décor des scènes : une piste de terre le vendredi soir (gradins, pylônes d'éclairage, arroseuse, poussière) ---------- */
Object.assign(HIST_AT, { terre: ['#140d0a', '#7a4a2c'] });
Object.assign(HIST_DECOR2, {
  terre: '<path d="M0 900V690h1600v210z"/><path d="M40 690V600h90v-34h90v-34h90v-34h90v192zM1180 690V560h90v-30h90v-30h90v-30h90v180z"/><path d="M0 680h1600" stroke="rgba(0,0,0,.4)" stroke-width="6"/><path d="M520 690V610M640 690V610M760 690V610M880 690V610M1000 690V610" stroke="rgba(0,0,0,.35)" stroke-width="4"/><path d="M500 612h520" stroke="rgba(0,0,0,.3)" stroke-width="3"/><path d="M300 690V170M1300 690V190" stroke="rgba(0,0,0,.5)" stroke-width="12"/><path d="M240 150h120v40H240zM1240 170h120v40h-120z"/><g fill="rgba(255,214,160,.32)"><circle cx="270" cy="170" r="34"/><circle cx="330" cy="170" r="34"/><circle cx="1270" cy="190" r="34"/><circle cx="1330" cy="190" r="34"/></g><path d="M640 690v-56h150l26-48h70v104z"/><circle cx="676" cy="690" r="30"/><circle cx="846" cy="684" r="40"/><path d="M0 664c300-46 620 12 920-22s480 14 680-12v60H0z" fill="rgba(214,150,96,.2)"/>'
});
Object.assign(HIST_PLACES, { terre: HT('Piste de terre, le vendredi soir', 'Dirt track, Friday night') });

/* ---------- manches : les quatre ovales de terre (03-track.js, 05e-content.js, 05k-circuits5.js) ---------- */
Object.assign(HIST_VEN, {
  d_terre: { track: 'dirt', at: 'terre', name: HT('Terre battue · le vendredi soir', 'Dirt oval · Friday night'), sky: 'night', tone: 'night', weather: { rainP: 0.1, windMax: 3, temp: 24 }, note: HT('Le petit ovale de terre : on y entre de travers, on en sort de travers.', 'The little dirt oval: you go in sideways, you come out sideways.') },
  d_rouge: { track: 'dirt3', at: 'terre', name: HT('Bullring de Terre Rouge', 'Red Dirt Bullring'), sky: 'night', tone: 'night', weather: { rainP: 0.1, windMax: 3, temp: 23 }, note: HT('Un quart de mille d\'argile rouge, très relevé. Le haut de la piste se mérite.', 'A quarter mile of red clay, steeply banked. The top of the track has to be earned.') },
  d_long: { track: 'dirtlong', at: 'terre', name: HT('Terre longue', 'Long dirt'), sky: 'dusk', weather: { rainP: 0.15, windMax: 4, temp: 25 }, note: HT('Le grand ovale de terre : on y lève le pied moins qu\'on ne le croit.', 'The big dirt oval: you lift less than you think.') },
  d_moiss: { track: 'dirt4', at: 'terre', name: HT('Ovale des Moissons', 'Harvest Oval'), sky: 'golden', weather: { rainP: 0.15, windMax: 5, temp: 27 }, wear: 1.1, note: HT('Au milieu des champs, la piste sèche vite : elle accroche en manche, elle glisse en finale.', 'In the middle of the fields the track dries fast: grippy in the heats, slick in the main.') },
  f_terre: { track: 'dirt3', at: 'terre', fin: 1, name: HT('Nuit de Terre Rouge · la finale de l\'été', 'Red Dirt Night · the summer final'), sky: 'night', tone: 'night', weather: { rainP: 0.05, windMax: 3, temp: 22 }, note: HT('La plus vieille course de la région. Les tribunes sont pleines depuis midi.', 'The oldest race in the region. The stands have been full since noon.') }
});

/* ---------- l'équipe invitée (une seule, la voiture au choix) ---------- */
Object.assign(HIST_TEAMS, { fontanel: { n: HT('Fontanel Terre', 'Fontanel Terre'), car: 'std', money: 1, rep: 0 } });
const A3_CATS = [['sprint', 'a3_sprint'], ['midget', 'a3_midget'], ['mod', 'a3_mod']];
const a3Cat = (st) => { for (const [c, f] of A3_CATS) if (st && st.flags[f]) return c; return 'sprint'; };

/* ---------- la saison ---------- */
const HIST_RADIO_A3 = {
  go: [HT('Finale A. La piste a séché : l\'adhérence est en haut, contre la terre repoussée.', 'A-main. The track has dried out: the grip is up top, against the cushion.'), HT('Finale A. Au premier tour, tout le monde se jette en bas. Laisse-les faire, et compte.', 'A-main. On lap one, everyone dives low. Let them, and count.'), HT('Finale A. Garde des pneus : la piste va briller dans dix tours.', 'A-main. Save your tyres: the track will be shining in ten laps.')],
  lastLap: [HT('Dernier tour. Reste en haut : en bas, ils vont tous se gêner.', 'Last lap. Stay high: down low they will all get in each other\'s way.'), HT('Dernier tour. La terre ne pardonne rien. Ramène la voiture.', 'Last lap. Dirt forgives nothing. Bring the car home.')]
};
const DIRT_RADIO = {
  heat: { go: [HT('Manche qualificative. Les {x} premiers vont en finale. Pas besoin de gagner, besoin de finir devant.', 'Heat race. The top {x} go to the main. No need to win, just finish up front.')], lastLap: [HT('Dernier tour de la manche. Compte les voitures devant toi.', 'Last lap of the heat. Count the cars ahead of you.')] },
  lcq: { go: [HT('Repêchage. {l} places pour la finale. Il n\'y aura pas d\'autre chance ce soir.', 'Last-chance race. {l} spots in the main. There is no other chance tonight.')], lastLap: [HT('Dernier tour du repêchage. Tout ou rien.', 'Last lap of the last-chance race. All or nothing.')] }
};
Object.assign(HIST_SEASONS, {
  a3: { path: 'O', t: HT('L\'été sur la terre', 'Summer on the dirt'), age: 17, cat: 'sprint', field: 18, skill: 58, sec: 300, qualy: 0, money: 3500, lv: 1,
    dirt: { x: 5, l: 4 }, radio: HIST_RADIO_A3,
    cal: ['d_terre', 'd_rouge', 'd_long', 'd_moiss', 'd_rouge', 'f_terre'],
    rival: { w: 'jade', rk: 'jade', sk: 0.92, aggr: 0.6, trait: 'agg' }, rels: ['gaby', 'jade', 'team'],
    bonus: [{ f: 'tip_cush', grip: 0.004, tag: HT('le haut de la piste : +0,4 % d\'adhérence', 'the top of the track: +0.4% grip') }],
    spon: [{ f: 'sp_silo', pay: 200, n: HT('Coopérative du Silo', 'Silo Co-op') }],
    goals: [[[['pods', 1]]], [[['wins', 1]]], [[['wins', 1], ['rank', 3]]]], next: 'a4' }
});
HIST_SEASONS.a2.next = 'a3';
HIST_ORDER.splice(HIST_ORDER.indexOf('a4'), 0, 'a3');
HIST_STAGES.a3 = HIST_SEASONS.a3.t;
HIST_OFFERS.a4.renew = 0;          // après l'été, pas de « refaire une saison » de terre : la saison de rebond (objectif manqué) suffit
HIST_OFFERS.a3 = { teams: [], renew: 1 };          // après les Late models : l'invitation de l'été (ci-dessous), ou refaire une saison de Late models
/* la catégorie de la saison suit le choix de l'invitation (le reste de la saison est commun) */
{
  const withCat = (cat, fn) => { const S = HIST_SEASONS.a3, k0 = S.cat; S.cat = cat || k0; try { return fn(); } finally { S.cat = k0; } };
  const mk = Hist.makeCareer;
  Hist.makeCareer = function (st, key) { return key === 'a3' ? withCat(a3Cat(st), () => mk.apply(this, arguments)) : mk.apply(this, arguments); };
  const hv = Hist.venue;
  Hist.venue = function (key) { if (key !== 'a3') return hv.apply(this, arguments); const cr = Game.career; return withCat(cr && cr.storyKey === 'a3' ? cr.cat : '', () => hv.apply(this, arguments)); };
  /* l'invitation de l'été (fin des Late models) : trois voitures au choix ; refaire une saison de Late models reste possible */
  const off = Hist.offers;
  Hist.offers = function (st, e) {
    if (e.next !== 'a3') return off.apply(this, arguments);
    const pick = (f, label, line) => ({ t: T(label), fx: { join: 'fontanel', flag: f }, then: [{ w: 'gaby', t: T(line) }] });
    const asks = [
      pick('a3_sprint', HT('Sprint cars : 650 kg, 900 chevaux, un aileron sur le toit.', 'Sprint cars: 650 kg, 900 horsepower, a wing on the roof.'), HT('Une sprint car. Tu vas apprendre à piloter avec l\'accélérateur. Le volant, c\'est pour la décoration.', 'A sprint car. You will learn to steer with the throttle. The wheel is just for decoration.')),
      pick('a3_midget', HT('Midgets : 545 kg, 350 chevaux, la plus petite des trois.', 'Midgets: 545 kg, 350 horsepower, the smallest of the three.'), HT('Une midget. Petite, légère, nerveuse. Elle te pardonne moins qu\'elle n\'en a l\'air.', 'A midget. Small, light, twitchy. She forgives less than she looks.')),
      pick('a3_mod', HT('Modifieds : 1 130 kg, 800 chevaux, elles glissent longtemps.', 'Modifieds: 1,130 kg, 800 horsepower, they slide for ages.'), HT('Une modified. Plus lourde, plus calme. On la jette dans le virage et on attend qu\'elle revienne.', 'A modified. Heavier, calmer. You throw her into the corner and wait for her to come back.'))
    ];
    if (e.outcome === 'ok' && !st.flags['rn_' + e.key]) asks.push({ t: T(OFF_TXT.renew, { t: T(e.S.t) }), fx: { flag: ['renew', 'rn_' + e.key] }, then: [{ w: 'marcel', t: T(OFF_TXT.okRenew) }] });
    return { id: '', at: 'bureau', cards: [
      { w: 'claire', t: T(HT('Une écurie de terre t\'invite pour l\'été : Fontanel Terre. Six soirées, une voiture au choix. Les camions attendront septembre.', 'A dirt team is inviting you for the summer: Fontanel Terre. Six nights, your choice of car. The trucks can wait until September.')) },
      { w: 'marcel', t: T(HT('Vas-y. Sur la terre, on apprend à faire glisser une voiture sans avoir peur. Ça te servira toute ta vie.', 'Go. On dirt you learn to slide a car without fear. It will serve you all your life.')) },
      { w: 'hero', ask: asks }] };
  };
}

/* ---------- la soirée de terre ---------- */
const DirtNight = (() => {
  const G = Game;
  const season = (Gm) => (Gm.mode === 'career' && !Gm.special && !Gm.practice && Gm.career ? Hist.season(Gm.career) : null);
  const keyOf = (cr) => cr.id + ':' + cr.season + ':' + cr.round;
  const skillOf = (cr, id, k) => (id === 0 ? (k == null ? 0.6 : k) : cr.drivers[id] ? cr.drivers[id].skill : 0.5);
  /* course jouée sans 3D : niveau du pilote et un peu de hasard (comme Qualy.finish et Game.histSimRound) */
  const simOrder = (cr, ids, rng, k) => ids.map((id) => ({ id, v: skillOf(cr, id, k) + (rng() - 0.5) * 0.3 })).sort((a, b) => b.v - a.v).map((o) => o.id);
  /* tirage de la soirée : deux manches (le joueur dans l'une), places qualificatives, nombre de tours */
  function plan(cr, S, ids, mainLaps) {
    const rng = mulberry32((hash2(cr.seed || 1, cr.season * 64 + cr.round + 7) * 2147483000) | 0 || 1), a = ids.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    const H = [[], []]; a.forEach((id, i) => H[i % 2].push(id));
    const x = Math.max(1, Math.min(S.dirt.x, Math.min(H[0].length, H[1].length) - 1));
    return { k: keyOf(cr), ph: 'heat', H, mine: H[0].includes(0) ? 0 : 1, x, l: S.dirt.l, hl: clamp(Math.round(mainLaps * 0.35), 4, 8), res: [null, null], lcq: [], lres: null, main: [], dnq: [], prov: 0, ts: null, seed: (rng() * 2147483000) | 0, done: '' };
  }
  /* après les deux manches : les x premiers de chacune en finale A (alternés), les autres au repêchage */
  function afterHeats(D) {
    const A = [], Lc = [], n = Math.max(D.res[0].length, D.res[1].length);
    for (let i = 0; i < n; i++) for (const r of D.res) if (r[i] != null) (i < D.x ? A : Lc).push(r[i]);
    D.main = A; D.lcq = Lc;
  }
  /* après le repêchage : les l premiers en fond de grille ; le joueur non qualifié prend la place provisoire */
  function afterLcq(D) {
    D.main = D.main.concat(D.lres.slice(0, D.l)); D.dnq = D.lres.slice(D.l);
    if (D.dnq.includes(0)) { D.dnq = D.dnq.filter((id) => id !== 0); D.main.push(0); D.prov = 1; }
  }
  /* une soirée entière sans 3D (pilote simulé du banc) : renvoie la finale A */
  function simNight(cr, S, ids, k, rng) {
    const D = plan(cr, S, ids, 12);
    D.res = D.H.map((h) => simOrder(cr, h, rng, k)); afterHeats(D);
    D.lres = simOrder(cr, D.lcq, rng, k); afterLcq(D);
    return D;
  }
  /* la course en cours de la soirée : plateau, grille, tours, état de la piste, radio */
  function apply(Gm) {
    const D = Gm._dn, R = Gm.race, ids = D.ph === 'heat' ? D.H[D.mine] : D.ph === 'lcq' ? D.lcq : D.main, set = new Set(ids);
    for (const c of Gm.cars) if (!c.absent && !set.has(c.id)) { c.absent = true; c.gone = true; c.out = true; c.group.visible = false; c.pit = null; }
    const grid = ids.map((id) => Gm.cars[id]).filter((c) => c && !c.absent);
    Gm.fieldN = grid.length; Rules.regrid(Gm, grid);
    if (D.ph !== 'main') { R.laps = D.hl; R.stages = []; }
    if (D.ts && D.ph !== 'heat' && typeof TrackState !== 'undefined') TrackState.load(D.ts);
    if (Gm._hr && D.ph !== 'main') Gm._hr.o = { go: DIRT_RADIO[D.ph].go.map((t) => T(t, { x: D.x, l: D.l })), lastLap: DIRT_RADIO[D.ph].lastLap.map((t) => T(t)) };
    Gm.flagBanner = { txt: T(D.ph === 'heat' ? 'MANCHE QUALIFICATIVE' : D.ph === 'lcq' ? 'REPÊCHAGE' : 'FINALE A'), cls: 'fin', until: Gm.time + 2.4 };
  }
  const label = (ph) => T(ph === 'heat' ? 'MANCHE QUALIFICATIVE' : ph === 'lcq' ? 'REPÊCHAGE' : 'FINALE A');

  G.dirtStart = function () {          // refonte R14 : appelé à la fin de Game.startRace (ancienne surcouche)
    const S = season(this);
    if (!S || !S.dirt) { this._dn = null; return; }
    const cr = this.career;
    if (!this._dn || this._dn.k !== keyOf(cr)) this._dn = plan(cr, S, this.cars.filter((c) => !c.absent).map((c) => c.id), this.race.laps);
    apply(this);
  };
  /* fin d'une manche ou du repêchage : pas de points ni d'argent ; la suite de la soirée. Refonte R14 : appelé au début de Game.settle
     (ancienne surcouche) ; renvoie vrai quand la manche est réglée ici, faux pour la course principale */
  G.dirtSettle = function () {
    const D = this._dn;
    if (!D || D.ph === 'main' || this.report || this.mode !== 'career' || this.special || this.practice) return false;
    this.updateRanking();
    const p = this.player, order = this.order.slice().sort((a, b) => (a.out ? 1 : 0) - (b.out ? 1 : 0)).map((c) => c.id), rng = mulberry32((D.seed ^ (D.ph === 'heat' ? 0x51ed : 0x77ab)) >>> 0 || 1);
    const ph = D.ph, cr = this.career;
    if (ph === 'heat') {
      D.res[D.mine] = order; D.res[1 - D.mine] = simOrder(cr, D.H[1 - D.mine], rng); afterHeats(D);
      if (D.main.includes(0)) { D.lres = simOrder(cr, D.lcq, rng); afterLcq(D); D.ph = 'main'; } else D.ph = 'lcq';
    } else { D.lres = order; afterLcq(D); D.ph = 'main'; }
    D.done = ph; if (typeof TrackState !== 'undefined' && TrackState.snap) D.ts = TrackState.snap();
    const pos = order.indexOf(0) + 1;
    this.report = { dirt: { ph, pos, n: order.length, next: D.ph, inA: D.main.includes(0) && !D.prov, prov: D.prov, grid: D.ph === 'main' ? D.main.indexOf(0) + 1 : 0, mainN: D.ph === 'main' ? D.main.length : 0 },
      rank: p.out ? 0 : pos, out: p.out, retired: p.retired, payPos: 0, passes: this.passes, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: this.raceSpent, money: this.profile.money };
    return true;
  };
  G.resDirt = function () {          // R9 : appelé par Game.drawResults
    const r = this.report; if (!r || !r.dirt) return;
    const x = r.dirt, D = this._dn, nm = (id) => (id === 0 ? T('Toi') : this.cars[id] ? this.cars[id].name : '#' + id);
    $('resTitle').textContent = label(x.ph);
    $('resSub').textContent = x.ph === 'heat' ? (x.next === 'main' ? T('{r} de ta manche : place en finale A', { r: ord(x.pos) }) : T('{r} de ta manche : direction le repêchage', { r: ord(x.pos) }))
      : x.prov ? T('{r} du repêchage : hors des places, départ provisoire en fond de grille', { r: ord(x.pos) }) : T('{r} du repêchage : place en finale A', { r: ord(x.pos) });
    $('againTxt').textContent = x.next === 'main' ? T('FINALE A') : T('REPÊCHAGE'); $('btnGarage').textContent = T('RETOUR AU QG');
    let h = '<h3>' + T('SOIRÉE DE TERRE') + '</h3>';
    if (D && D.res[0]) D.res.forEach((rs, i) => { h += '<div class="g"><span>' + (i === D.mine ? T('Ta manche') : T('L\'autre manche')) + '</span><em>' + rs.slice(0, D.x).map((id, j) => (j + 1) + '. ' + escH(nm(id))).join(' · ') + '</em></div>'; });
    if (D && D.lres) h += '<div class="g"><span>' + T('Repêchage') + '</span><em>' + D.lres.slice(0, D.l).map((id, j) => (j + 1) + '. ' + escH(nm(id))).join(' · ') + '</em></div>';
    if (x.next === 'main') h += '<div class="g tot"><span>' + T('Finale A') + '</span><em>' + T('{n} voitures · tu pars {r}', { n: x.mainN, r: ord(x.grid) }) + '</em></div>' + (D && D.dnq.length ? '<div class="note">' + T('Non qualifiés : {n}. Ils ne marquent pas de points ce soir.', { n: D.dnq.length }) + '</div>' : '');
    else h += '<div class="note">' + T('Les {l} premiers du repêchage rejoignent la finale A, en fond de grille.', { l: D ? D.l : 4 }) + '</div>';
    h += '<div class="note">' + T('Ni points ni argent avant la finale A. Tu peux repasser par le QG pour régler la voiture.') + '</div>';
    const rg = $('resGains'); if (rg._h !== h) { rg._h = h; rg.innerHTML = h; }
  };
  /* bouton principal : la course suivante de la soirée ; l'autre : le QG (la soirée reprend au même point) */
  G.dirtGo = function () { $('results').classList.remove('on'); this.hideHub(); this.startRace(this.raceSeed()); this.race.state = 'menu'; this.beginRace(); };
  G.againDirt = function () { const r = this.report; if (!(r && r.dirt && this.mode === 'career')) return false; this.dirtGo(); return true; };          // R9 : appelé par Game.onAgain
  G.backDirt = function () { const r = this.report; if (!(r && r.dirt && this.mode === 'career')) return false; $('results').classList.remove('on'); this.enterHub(); return true; };          // R9 : appelé par Game.resultsBack
  /* QG : la course qui vient dans la soirée */
  const rh = G.renderHub;
  G.renderHub = function () {
    const r = rh.apply(this, arguments), D = this._dn, S = this.mode === 'career' && this.career ? Hist.season(this.career) : null; if (!D || !S || !S.dirt || D.k !== keyOf(this.career)) return r;
    const go = $('hubGo'); if (go && go.firstChild) go.firstChild.textContent = label(D.ph) + ' ';
    const sub = $('hubSub'); if (sub) sub.textContent += ' · ' + T('soirée de terre : {p}, {n} tours', { p: label(D.ph).toLowerCase(), n: D.ph === 'main' ? this.venue.laps : D.hl });
    return r;
  };
  /* pilote simulé (banc) : la soirée jouée sans 3D ; seule la finale A est enregistrée */
  const hsr = G.histSimRound;
  G.histSimRound = function (k, rng) {
    const cr = this.career, S = cr && HIST_SEASONS[cr.storyKey]; if (!S || !S.dirt || cr.summary) return hsr.apply(this, arguments);
    const ids = []; for (let id = 0; id < S.field; id++) ids.push(id);
    const D = simNight(cr, S, ids, k, rng), inA = new Set(D.main), rec = Career.record;
    const st = this._dnSim || (this._dnSim = { n: 0, lcq: 0, prov: 0 }); st.n++; if (D.lcq.includes(0)) st.lcq++; if (D.prov) st.prov++;
    Career.record = function (d, order, v) { return rec.call(this, d, order.filter((c) => inA.has(c.id)), v); };
    try { return hsr.apply(this, arguments); } finally { Career.record = rec; }
  };
  return { plan, simNight, afterHeats, afterLcq, keyOf };
})();

/* ---------- trophée : « De la poussière » (gagner une finale A de terre, plan §10) ---------- */
{
  const ar = Hist.afterRace;
  Hist.afterRace = function (cr, cs) { const x = ar.apply(this, arguments); if (x && cs && cs.rank === 1 && HIST_SEASONS[cr.storyKey] && HIST_SEASONS[cr.storyKey].dirt) Hist.award('h_dust'); return x; };
}

/* ---------- scènes ---------- */
HIST_SCENES.push(
  { id: 'a3_new', k: 'a3', on: 'pre', r: 1, at: 'terre', cards: [
    { t: HT('Juillet. Fontanel Terre : deux remorques, une arroseuse pour mouiller la piste, et des bidons de méthanol alignés comme des quilles.', 'July. Fontanel Terre: two trailers, a water truck to wet the track, and methanol cans lined up like skittles.') },
    { w: 'gaby', t: HT('Gaby Fontanel. Claire m\'a dit que tu voulais apprendre la terre. La terre, ça ne s\'apprend pas : on la subit, puis on la dompte.', 'Gaby Fontanel. Claire told me you want to learn dirt. You don\'t learn dirt: first you put up with it, then you tame it.') },
    { w: 'gaby', t: HT('Ici, une soirée, c\'est trois courses. Deux manches qualificatives d\'abord : les cinq premiers de chaque manche vont en finale A.', 'Here, a night is three races. First, two heats: the top five of each heat go to the A-main.') },
    { w: 'gaby', t: HT('Les autres passent par le repêchage : quatre places. Si tu le rates, on a une place provisoire parce qu\'on est invités. Mais tu pars en dernière ligne, et tout le monde le sait.', 'Everyone else goes to the last-chance race: four spots. Miss it and we get a provisional spot because we\'re invited. But you start last, and everyone knows it.') },
    { w: 'sam', t: HT('Six soirées cet été. L\'objectif : {goals}. En septembre, les camions. D\'ici là, la boue.', 'Six nights this summer. The target: {goals}. In September, the trucks. Until then, mud.') },
    { w: 'gaby', t: HT('Un conseil, et je ne le donne qu\'une fois : quand la piste sèche, l\'adhérence monte en haut, contre la terre repoussée. Tu veux que je te montre ?', 'One piece of advice, and I only give it once: when the track dries, the grip moves up top, against the cushion. Want me to show you?') },
    { w: 'hero', ask: [
      { t: HT('Montre-moi le haut de la piste.', 'Show me the top of the track.'), fx: { flag: 'tip_cush', gaby: 1 }, then: [{ t: HT('Gaby fait trois tours à pied avec toi, la lampe frontale allumée. Le haut de la piste est sombre, meuble, plein de mottes.', 'Gaby walks three laps with you, head torch on. The top of the track is dark, loose, full of clods.') }] },
      { t: HT('Je vais regarder les autres faire.', 'I\'ll watch the others first.'), fx: { flag: 'cush_self' }, then: [{ w: 'gaby', t: HT('Ça marche aussi. Regarde surtout ceux qui gagnent.', 'That works too. Mostly watch the ones who win.') }] }
    ] }
  ] },
  { id: 'a3_jade', k: 'a3', on: 'post', r: 1, at: 'terre', cards: [
    { t: HT('Devant les remorques, une pilote retire ses lunettes pleines de terre. Il ne reste de propre que deux ronds autour des yeux.', 'By the trailers, a driver takes off a pair of mud-caked goggles. All that\'s clean are two circles around the eyes.') },
    { w: 'jade', t: HT('Jade Lasserre. Sur cette piste, j\'ai gagné plus de finales que tu n\'as fait de tours. Bienvenue quand même.', 'Jade Lasserre. On this track I\'ve won more mains than you\'ve done laps. Welcome anyway.') },
    { w: 'hero', ask: [
      { t: HT('Alors apprends-moi.', 'Then teach me.'), fx: { jade: 1 }, then: [{ w: 'jade', t: HT('Leçon un : je ne donne pas de leçons. Leçon deux : regarde mes roues arrière.', 'Lesson one: I don\'t give lessons. Lesson two: watch my rear wheels.') }] },
      { t: HT('Je ne suis pas là pour l\'été. Je suis là pour gagner.', 'I\'m not here for the summer. I\'m here to win.'), fx: { jade: -1, to: 1 }, then: [{ w: 'jade', t: HT('Tout le monde est là pour gagner. Moi, je gagne.', 'Everybody\'s here to win. I just do it.') }] },
      { t: HT('Tu as de la terre sur la joue.', 'You\'ve got dirt on your cheek.'), fx: { jade: 1, flag: 'jade_joke' }, then: [{ w: 'jade', t: HT('J\'en ai partout. C\'est comme ça qu\'on reconnaît ceux qui roulent devant.', 'I\'ve got it everywhere. That\'s how you spot the ones who run up front.') }] }
    ] }
  ] },
  { id: 'a3_moiss', k: 'a3', on: 'pre', r: 4, at: 'terre', cards: [
    { t: HT('L\'Ovale des Moissons est posé au milieu des champs de blé. La poussière de la piste et celle des moissonneuses se mélangent.', 'The Harvest Oval sits in the middle of the wheat fields. The dust from the track mixes with the dust from the combines.') },
    { w: 'gaby', t: HT('Ici, la piste sèche vite. En manche, elle accroche. En finale, elle brille comme une vitre. Garde des pneus pour la fin.', 'Here the track dries fast. In the heats it grips. In the main it shines like glass. Keep some tyre for the end.') }
  ] },
  { id: 'a3_fin', k: 'a3', on: 'pre', r: 6, at: 'terre', cards: [
    { t: HT('Nuit de Terre Rouge. Marcel est venu. Il dit qu\'il passait par là. Il habite à trois cents kilomètres.', 'Red Dirt Night. Marcel has come. He says he was passing by. He lives three hundred kilometres away.') },
    { w: 'marcel', t: HT('La plus vieille finale de la région. Les camions, c\'est dans un mois. Ce soir, fais-moi plaisir : reste en haut.', 'The oldest main in the region. The trucks are a month away. Tonight, do me a favour: stay high.') },
    { if: (st) => st.rel.jade >= 1, w: 'jade', t: HT('Si tu passes en finale, je te laisse une ligne, pas deux. Ne la gaspille pas.', 'If you make the main, I\'ll leave you one line, not two. Don\'t waste it.') },
    { if: (st) => st.rel.jade < 1, w: 'jade', t: HT('Ce soir, la terre rouge est à moi. Comme tous les ans.', 'Tonight the red dirt is mine. Like every year.') }
  ] }
);

/* ---------- bilan de la saison et message ---------- */
Object.assign(HIST_END, {
  a3: {
    ok: [{ w: 'gaby', t: HT('{rank} cet été, et une finale A dans la poche. Reviens quand tu veux : la terre te connaît, maintenant.', '{rank} this summer, and an A-main in the bag. Come back whenever you like: the dirt knows you now.') }],
    title: [{ t: HT('Titre de l\'été sur la terre. Gaby te donne une casquette pleine de boue. Elle ne sera jamais lavée.', 'Summer dirt title. Gaby hands you a mud-covered cap. It will never be washed.') }],
    fail: [{ w: 'gaby', t: HT('Pas de finale A cet été. On recommence l\'an prochain : la terre récompense ceux qui reviennent.', 'No A-main this summer. We go again next year: dirt rewards the ones who come back.') }],
    forced: [{ w: 'claire', t: HT('Pas de finale A, mais les camions t\'attendent. Ce que tu as appris en glissant te servira dans le peloton.', 'No A-main, but the trucks are waiting. What you learned sliding will help you in the pack.') }]
  }
});
Object.assign(HIST_MAIL, {
  a3: ['Gaby Fontanel', HT('L\'été sur la terre', 'Summer on the dirt'), HT('Six soirées : deux manches, un repêchage, la finale A. Les cinq premiers de chaque manche passent. Apporte des lunettes de rechange.', 'Six nights: two heats, a last-chance race, the A-main. The top five of each heat go through. Bring spare goggles.')]
});

/* ---------- trophées de l'embranchement et de la terre (plan §10) ---------- */
const HIST_ACH_L10 = [
  ['h_two', HT('Les deux séances', 'Both sessions'), HT('Faire les deux séances d\'essai avant de choisir sa voie.', 'Do both trial sessions before choosing a path.')],
  ['h_dust', HT('De la poussière', 'Eat my dust'), HT('Gagner une finale A sur la terre dans l\'histoire.', 'Win a dirt A-main in the story.')]
];
for (const [id, name, desc] of HIST_ACH_L10) { ACH.push({ id, name, desc, ok: (m) => !!(m.sflags && m.sflags[id]) }); ACH_META[id] = ['story', 2]; }
HIST_ACH.push(...HIST_ACH_L10);

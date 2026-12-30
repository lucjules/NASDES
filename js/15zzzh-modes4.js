'use strict';
/* =====================================================================
   9zzzh. MODES DE COURSE RAPIDE : Élimination et Duels (docs/MODES.md)
   - Élimination : toutes les 25 secondes (45 s pour la première), la dernière voiture quitte la course ; la dernière en piste gagne.
   - Duels : huit pilotes, un contre un, départ arrêté côte à côte ; quart de finale, demi-finale, finale ; un duel perdu et c'est fini.
     Le tournoi est gardé dans la sauvegarde (meta.duel) : on peut le finir plus tard.
   Les deux courent comme une course rapide (pas un « mode spécial ») : Game.qm = { id: 'elim' | 'duel' | 'fun' | 'inv', … } dit lequel, et
   Save.quick.last est remplacé le temps de la course (comme au championnat, 15w-modes3.js) ; Game.m3Restore remet tout en place.
   Appelé par 15-game.js, 15c-rules.js, 15i-quick.js et 15w-modes3.js, sans surcouche.
   ===================================================================== */
const ELIM = { first: 45, every: 25, cars: [8, 12, 20], leave: 6 };          // leave : temps que met une voiture éliminée à quitter la piste (s)
const DUEL = { n: 8, sec: 100, lvl: [0.3, 0.55, 0.8], rounds: ['Quart de finale', 'Demi-finale', 'Finale'] };          // sec : durée visée d'un duel ; lvl : talent minimum de l'adversaire à chaque tour
const QM_NOT = new Set(['derby', 'drift']);          // ces catégories ont déjà leur propre façon de gagner

const qmName = (id) => (id === 0 ? T('Toi') : LIVERIES[(id - 1) % LIVERIES.length][3]);
const duelState = (meta) => meta.duel || (meta.duel = { titles: 0, run: null });
const duelLaps = (track, cat) => Math.max(1, Math.round((DUEL.sec - 5) / (lapReal(track, cat) * 1.03)));
/* tournoi : w[r] = les pilotes du tour r, deux par deux ; le joueur est le 0 */
const duelFoe = (run) => { const L = run.w[run.r], i = L.indexOf(0); return L[i ^ 1]; };

/* sauvegarde (appelé par 12-save.js) */
function modes4San(m, o) {
  if (m.elim && typeof m.elim === 'object') o.elim = { wins: m3i(m.elim.wins, 0, 99999, 0) };
  const D = m.duel; if (!D || typeof D !== 'object') return;
  const d = o.duel = { titles: m3i(D.titles, 0, 99999, 0), run: null }, R = D.run;
  if (!R || typeof R !== 'object' || !Array.isArray(R.w)) return;
  const r = m3i(R.r, 0, 2, 0), w = [];
  for (let k = 0; k <= r; k++) {          // chaque tour : le bon nombre de pilotes, tous différents, tirés du tour d'avant, et le joueur toujours là
    const L = R.w[k], n = DUEL.n >> k; if (!Array.isArray(L) || L.length !== n || new Set(L).size !== n || !L.includes(0)) return;
    if (!L.every((id, i) => Number.isInteger(id) && id >= 0 && id < 22 && (!k || w[k - 1][2 * i] === id || w[k - 1][2 * i + 1] === id))) return;
    w.push(L.slice());
  }
  d.run = { cfg: Save.sanQCfg(R.cfg), w, r, side: m3i(R.side, 0, 1, 0) };
}

Object.assign(Game, {
  qm: null,
  /* ---------- menu ---------- */
  qmTab() { return this.qTab === 'elim' || this.qTab === 'duel' || this.qTab === 'fun' || this.qTab === 'hall'; },
  qmCat(k) { return catFree(k) && ((this.qTab !== 'fun' && this.qTab !== 'hall') || k.id === 'kart') && !(this.qmTab() && QM_NOT.has(k.disc)) && !(this.qTab === 'tt' && !Sport.of(k.disc).chrono); },
  /* la voiture est au centre de l'écran, sauf quand un tournoi est en cours : son tableau prend la place */
  qStage() { return QUICK_STAGE.includes(this.qTab) && !(this.qTab === 'duel' && duelState(this.root.meta).run); },
  elimCars: (q) => Math.min(q.elN || 12, catMaxField(q.cat)),
  elimSec: (n) => ELIM.first + Math.max(0, n - 2) * ELIM.every,
  qmOptions(q) {
    const row = (lab, body) => '<div class="srow"><div class="sl"><b>' + T(lab) + '</b></div>' + body + '</div>', S = (k) => SETTINGS.find((s) => s.key === k).opts.map((o, i) => [i, T(o)]);
    return this.qSection(T('Niveau des adversaires') + ' <b id="qkSkillV">' + q.skill + ' · ' + skillName(q.skill) + '</b>', '<input type="range" id="qkSkill" class="qrange" min="0" max="100" step="1" value="' + q.skill + '" aria-label="' + T('Niveau des adversaires') + '">') +
      row('Météo', this.qChips('weather', S('weather'), q.weather)) + row('Heure', this.qChips('sky', QUICK_SKIES.map(([v, n]) => [v, T(n)]), q.sky)) +
      row('Dégâts', this.qChips('dmg', S('dmg'), q.dmg)) + row('Mode de conduite', this.qChips('phys', PHYS_MODES.map((m, i) => [i, T(m.name)]), q.phys));
  },
  /* le panneau de droite des deux modes : une phrase de règle, les réglages courants, le départ */
  qmSide(q) {
    const won = (txt, n) => (n ? '<br>' + T(txt, { n }) : ''), lv = this.qSection(T('Adversaires'), this.qChips('skill', QUICK_LEVELS.map(([v, n]) => [v, T(n)]), this.quickLv(q)));
    if (this.qTab === 'fun') return this.funSide(q, lv); if (this.qTab === 'hall') return this.soirSide(q, lv);
    const two = this.qDuels();
    if (this.qTab === 'elim') {
      const mx = catMaxField(q.cat), L = ELIM.cars.filter((n) => n < mx).concat(mx <= 20 ? [mx] : []), n = this.elimCars(q);
      return this.qSide(q, T('{n} voitures · environ {m} min', { n, m: Math.max(1, Math.round(this.elimSec(n) / 60)) }),
        two + '<div class="qnote qmrule">' + T('Toutes les {s} secondes, le dernier est éliminé. Le dernier en piste gagne.', { s: ELIM.every }) + won('Victoires : {n}', (this.root.meta.elim || {}).wins) + '</div>' +
        this.qSection(T('Voitures'), this.qChips('elN', L.map((x) => [x, String(x)]), n)) + lv, T('DÉPART'), T('Plus d\'options'));
    }
    const lp = duelLaps(q.track, q.cat);
    return this.qSide(q, T(lp > 1 ? '8 pilotes · duels de {n} tours' : '8 pilotes · duels d\'un tour', { n: lp }),
      two + '<div class="qnote qmrule">' + T('Un contre un, côte à côte au départ. Gagne trois duels de suite pour remporter le tournoi.') + won('Tournois gagnés : {n}', duelState(this.root.meta).titles) + '</div>' + lv, T('DÉPART'), T('Plus d\'options'));
  },
  /* un seul onglet pour les deux : lequel */
  qDuels() { return this.qChips('tab', [['elim', T('Élimination')], ['duel', T('Duels')]], this.qTab); },
  /* tableau du tournoi : un tour par colonne, les vaincus en gris */
  duelBoard(run, name = qmName) {
    let h = '';
    for (let r = 0; r < 3; r++) {
      const L = run.w[r] || [], nx = run.w[r + 1] || (r === 2 && run.win != null ? [run.win] : null);
      h += '<div class="dcol"><h3>' + T(DUEL.rounds[r]) + '</h3><div class="dls">';
      for (let i = 0; i < DUEL.n >> r; i += 2) h += '<div class="dduel' + (r === run.r && !run.over && (L[i] === 0 || L[i + 1] === 0) ? ' next' : '') + '">' + [L[i], L[i + 1]].map((id) =>
        '<span class="' + (id === 0 ? 'me' : '') + (id != null && nx && !nx.includes(id) ? ' lost' : '') + '">' + (id == null ? '…' : escH(name(id))) + '</span>').join('') + '</div>';
      h += '</div></div>';
    }
    return '<div class="dboard">' + h + '</div>';
  },
  quickDuelRun() {
    const run = duelState(this.root.meta).run, c = run.cfg, foe = duelFoe(run);
    return [this.qDuels() + this.duelBoard(run), '<div class="qprev">' + trackSvg(c.track, 'trk big') + '</div><div class="qpname">' + T(DUEL.rounds[run.r]) + '</div>' +
      '<div class="qpsub">' + escH(T(CAT[c.cat].name) + ' · ' + T(TRACKS[c.track].name)) + '</div><div class="qnote">' + T('Contre {n}', { n: '<b>' + escH(qmName(foe)) + '</b>' }) + '</div>' +
      '<div class="btn qgo" data-q="go" role="button">' + T('DÉPART') + ' <small>(' + T('Entrée') + ')</small></div>' +
      '<div class="chip chquit" data-q="duquit" role="button">' + T(this._chAsk ? 'Confirmer l\'abandon' : 'Abandonner ce tournoi') + '</div>'];
  },
  duelQuit() { if (!this._chAsk) { this._chAsk = 1; this.renderQuick(); return; } this._chAsk = 0; duelState(this.root.meta).run = null; this.persist(); this.renderQuick(); },

  /* ---------- départs ---------- */
  qmRace(qm, cfg) {
    Object.assign(cfg, { rules: 'simple', wear: 2, mstop: 0, cu: 0, stype: 1, tm: 0 });          // règles simples, pas d'arrêt, départ arrêté : la règle du mode suffit
    if (qm.id === 'soir') Object.assign(cfg, Save.RULESETS.simple, { rules: 'custom', qualy: qm.step ? 0 : 1 });          // soirée : seulement les essais, avant la première manche
    if (!this._qBak) this._qBak = Save.quick.last;
    Save.quick.last = cfg; Save.clearOver(); this.hideQuick();
    this.endSpecial(); this.setMode('quick'); this.trackOverride = null; this.raceDiscId = null; this.champRun = false; this.qm = qm;
    this.startRace(); this.race.state = 'menu'; this.beginRace();
  },
  qmCopy() { return Save.sanQCfg(JSON.parse(JSON.stringify(quickCfg()))); },
  elimGo() { const q = this.qmCopy(), n = this.elimCars(q); q.field = n; q.start = Math.ceil(n / 2); this.qmRace({ id: 'elim' }, q); },          // départ au milieu : ni cadeau ni piège
  duelGo() {
    const S = duelState(this.root.meta);
    if (!S.run) {
      const ids = []; while (ids.length < DUEL.n - 1) { const id = 1 + Math.floor(Math.random() * 21); if (!ids.includes(id)) ids.push(id); }
      ids.splice(Math.floor(Math.random() * DUEL.n), 0, 0); S.run = { cfg: this.qmCopy(), w: [ids], r: 0, side: Math.random() < 0.5 ? 0 : 1 };
    }
    this.persist(); const run = S.run, cfg = Save.sanQCfg(JSON.parse(JSON.stringify(run.cfg))); cfg.field = 2; cfg.same = 1; cfg.start = 1 + (run.side + run.r) % 2;          // un duel sur deux de chaque côté de la piste
    this.qmRace({ id: 'duel', r: run.r, foe: duelFoe(run) }, cfg);
  },
  /* nombre de tours (Rules.laps) : en élimination, plus qu'on n'en fera ; c'est le chrono qui décide */
  qmLaps() { if (this.qm && this.qm.id === 'inv') return this.invLaps(); const L = lapReal(Track.def, this.curDisc); return KartFun.active() ? Math.max(2, Math.round(FUN.sec / (lapRef(Track.def, this.curDisc) * FUN.pace))) : this.qm.id === 'soir' ? this.soirLaps() : this.qm.id === 'elim' ? Math.ceil(this.elimSec(Save.quick.last.field) * 1.3 / L) + 3 : duelLaps(Track.def, this.curDisc); },
  /* fin de Game.startRace */
  qmStart() {
    Ambiances.clear(); const Q = this.qm; document.body.classList.toggle('evclimb', !!(Q && Q.top)); document.body.classList.toggle('evold', !!(Q && Q.old)); for (const c of this.cars) { c.elim = 0; c.elimT = 0; }
    this.qmHud(); this.funStart(); if (!Q || Q.id === 'fun') return; if (Q.id === 'inv') { this.invStart(); return; } if (Q.id === 'soir') { this.soirStart(); return; }
    if (Q.id === 'elim') Object.assign(Q, { next: ELIM.first, n: 0, done: false, beep: 0 });
    else { const f = this.cars[Q.foe]; if (f && f.ai) f.ai.skill = Math.max(f.ai.skill, DUEL.lvl[Q.r]); Q.said = false; }          // l'adversaire est plus fort à chaque tour
  },

  /* ---------- pendant la course (Game.tickSystems) ---------- */
  elimLive() { return this.order.filter((c) => !c.elim && !c.gone && !c.out && !c.absent); },
  qmTick(dt) {
    this.funHud(); const Q = this.qm, R = this.race, p = this.player; Soiree.commissaire(this, dt); if (Q && Q.id === 'inv') { this.invTick(dt); return; } if (!Q || Q.id === 'fun' || Q.id === 'inv' || Q.id === 'soir' || R.state === 'menu') return;
    if (Q.id === 'duel') {          // adversaire hors course : ce tour est le dernier
      const f = this.cars[Q.foe]; if (R.state === 'green' && !Q.said && f && (f.out || f.gone)) { Q.said = true; R.laps = Math.min(R.laps, Math.max(1, p.lapNo)); this.toast(T('Adversaire hors course : finis ce tour'), 2600); }
      return;
    }
    for (const c of this.cars) if (c.elim && !c.gone && c !== p && c.elimT > 0) {          // éliminée : elle ralentit sur le bord, puis quitte la piste
      c.elimT -= dt; if (c.elimT <= 0 || Math.abs(Track.wrapDelta(c.pj.s, p.pj.s)) > 160) { if (c.pit) this.leavePit(c, false); c.out = c.gone = true; c.group.visible = false; }
    }
    if (R.state !== 'green' || Q.done) return;
    for (const c of this.cars) if (!c.absent && !c.elim && (c.out || c.gone)) c.elim = ++Q.n;          // voiture détruite : éliminée aussi
    const t = this.time - R.greenTime, live = this.elimLive(), last = live[live.length - 1];
    if (live.length > 1 && t >= Q.next) {
      Q.next += ELIM.every; last.elim = ++Q.n; live.pop();
      if (last !== p) { last.elimT = ELIM.leave; last.capV = 14; last.restartLat = (last.pj.lat < 0 ? -1 : 1) * (Track.HW - 1.4); this.detail(T('{n} éliminé', { n: last.tag }), 1400); }
    } else if (last === p) { const s = Math.ceil(Q.next - t); if (s <= 5 && s !== Q.beep) Sound.beep(s === 1 ? 760 : 520, 0.1, 0.22); Q.beep = s; }          // tu es dernier : un bip par seconde sur les cinq dernières
    if (p.elim || live.length <= 1) this.elimEnd();
  },
  elimEnd() {
    const Q = this.qm, R = this.race, p = this.player; Q.done = true; this.updateRanking(); R.finishCount = 0;
    for (const c of this.order) { c.finishPos = ++R.finishCount; c.finishTime = this.time - R.greenTime; if (!c.out) c.finished = true; }
    if (!p.elim) { const e = this.root.meta.elim || (this.root.meta.elim = { wins: 0 }); e.wins++; }
    this.onPlayerFinish();
  },
  /* voiture du joueur détruite, ou abandon (Game.onPlayerOut) : classée derrière celles qui roulent encore */
  qmOut() { const Q = this.qm, p = this.player; if (Q && Q.id === 'elim' && !Q.done) { Q.done = true; if (!p.elim) p.elim = ++Q.n; this.updateRanking(); } },
  /* « prochaine élimination » en haut de l'écran : le temps qui reste et qui est dernier (en rouge si c'est toi) */
  qmHud() {
    const el = $('elimHud'), Q = this.qm, R = this.race, on = !!(Q && Q.id === 'elim' && R.state === 'green' && !Q.done && !this.player.finished && !this.player.out);
    if (el._on !== on) { el._on = on; el.classList.toggle('on', on); } if (!on) return;
    const s = Math.max(0, Math.ceil(Q.next - (this.time - R.greenTime))), live = this.elimLive(), last = live[live.length - 1], me = last === this.player;
    const k = s + '|' + (last ? last.id : ''); if (el._k === k) return; el._k = k;
    el.className = 'on' + (me ? ' me' : '') + (s <= 5 ? ' hot' : '');
    el.innerHTML = '<small>' + T('PROCHAINE ÉLIMINATION') + '</small><b>' + s + ' s</b><span>' + (me ? T('TU ES DERNIER') : last ? T('Dernier : {n}', { n: escH(last.tag) }) : '') + '</span>';
  },
  qmGap(c) { return c.elim ? T('ÉLIMINÉ') : c.finished ? T(c.finishPos === 1 && this.player === c ? 'VAINQUEUR' : 'EN PISTE') : null; },

  /* ---------- résultats ---------- */
  /* duel réglé (Game.settleQuick) : le vainqueur avance, les autres duels du tour sont tirés au sort selon le talent */
  duelSettle() {
    const S = duelState(this.root.meta), run = S.run, p = this.player, out = p.out, rank = out ? 0 : p.finishPos || p.rank, won = rank === 1, foe = this.qm.foe;
    const rep = { quick: true, rank, out, retired: p.retired, start: this.startRank, passes: this.passes, best: p.bestLap, vmax: p.topSpeed || 0, n: 2, payPos: 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: this.profile.money, rivalPay: 0 };
    const beat = (a, b) => Math.random() < 1 / (1 + Math.exp(4 * (Career.skillOf(1234, b) - Career.skillOf(1234, a))));
    const next = (L) => { const o = []; for (let i = 0; i < L.length; i += 2) { const a = L[i], b = L[i + 1]; o.push(a === 0 || b === 0 ? (won ? 0 : a || b) : beat(a, b) ? a : b); } return o; };
    if (run) {
      const r = run.r, w = run.w.slice(); let L = next(w[r]); const over = !won || r === 2;
      for (let k = r + 1; k < 3; k++) { w[k] = L; if (!over) break; L = next(L); }          // tournoi fini pour toi : les tours suivants se jouent sans toi
      rep.duel = { r, won, foe, over, w, win: over ? L[0] : null };
      if (over) { S.run = null; if (won) S.titles++; } else Object.assign(run, { w, r: r + 1 });
    }
    this.persist(); this.report = rep;
  },
  resQm() {          // appelé par Game.drawResults
    const r = this.report, Q = this.qm; if (r && r.fun && this.netRun) this.funResults(); if (!Q || !r) return; const p = this.player, set = (id, v) => { $(id).textContent = v; };
    if (Q.id === 'fun') { if (r.fun) this.funResults(); return; } if (Q.id === 'inv') { if (r.inv) this.resInv(); return; } if (Q.id === 'soir') { if (r.soir) this.soirResults(); return; }
    if (Q.id === 'elim') { if (p.out) return; set('resTitle', T(p.rank === 1 ? 'VICTOIRE !' : 'ÉLIMINÉ')); set('resSub', T('Tu termines {r} sur {n}', { r: ord(p.rank), n: this.order.length })); return; }
    const d = r.duel; if (!d) return;
    set('resTitle', T(d.won ? (d.over ? 'TOURNOI GAGNÉ !' : 'DUEL GAGNÉ !') : 'DUEL PERDU')); set('againTxt', T(d.over ? 'NOUVEAU TOURNOI' : 'DUEL SUIVANT')); set('btnGarage', T('DUELS'));
    const nx = !d.over && d.w[d.r + 1], foe = nx ? nx[nx.indexOf(0) ^ 1] : 0;
    const h = this.duelBoard({ w: d.w, r: d.r + (d.over ? 0 : 1), over: d.over, win: d.win }) +
      '<div class="note"><b>' + escH(d.over ? (d.won ? T('Tu gagnes le tournoi !') : T('Vainqueur du tournoi : {n}', { n: qmName(d.win) })) : T('{t} contre {n}', { t: T(DUEL.rounds[d.r + 1]), n: qmName(foe) })) + '</b></div>';
    const rg = $('resGains'); if (rg._h !== h) { rg._h = h; rg.innerHTML = h; }
  },
  qmAgain() { if (!this.qm || this.mode !== 'quick') return false; const id = this.qm.id; if (id === 'inv') return this.invAgain(); if (id === 'soir' && this.qm.car && !this.soir) return this.invBack(); this.m3Restore(); if (id === 'fun') this.funGo(); else if (id === 'soir') this.soirGo(true); else if (id === 'elim') this.elimGo(); else this.duelGo(); return true; },
  qmBack() { if (!this.qm || this.mode !== 'quick') return false; if (this.qm.id === 'inv' || (this.qm.id === 'soir' && this.qm.car)) return this.invBack(); $('results').classList.remove('on'); this.showQuick(this.qm.id === 'soir' ? 'hall' : this.qm.id); return true; }
});

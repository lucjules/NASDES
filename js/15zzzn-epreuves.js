'use strict';
/* =====================================================================
   15zzzn. LES ÉPREUVES SUR INVITATION : la lettre, la page « Invitations », la course et le retour en carrière (docs/EPREUVES.md)
   Les données et le calendrier sont dans 13p-epreuves.js. L'épreuve se court comme une course rapide aux réglages imposés
   (Game.qm = { id: 'inv', … }, même mécanisme que l'Élimination, 15zzzh-modes4.js) : rien de la carrière n'est engagé, et Game.m3Restore
   remet les réglages de Course rapide au retour. Appelé par 15-game.js, 15c-rules.js, 15i-quick.js et 15zzzh-modes4.js, sans surcouche.
   ===================================================================== */
const EV_ICO = {          // dessins de 24 × 24, tracés d'un seul trait
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5zM15 5h4M17 3v4', flake: 'M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5',
  flame: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.5-7C10.5 8 12 6 12 2zM12 20a2.5 2.5 0 0 1-2.5-2.5c0-2 2.5-3 2.5-5 0 2 2.5 3 2.5 5A2.5 2.5 0 0 1 12 20z',
  floors: 'M3 20h18M3 12h18M5 20v-8M19 20v-8M8 20c4 0 6-8 10-8M3 4h18M12 12V4',
  helm: 'M3 14a9 9 0 0 1 18 0v4H9l-6-2zM11 12h10M11 12c0 2 1 3 3 3h7',
  ovale: 'M8 6h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 6zM9 10h6a2 2 0 0 1 0 4H9a2 2 0 0 1 0-4zM12 3v3M12 18v3', herbe: 'M3 21h18M5 21c0-5-1-8-3-10M8 21c0-7 1-11 4-15M12 21c0-5 1-8 4-10M16 21c0-4 2-7 5-8M10 21c0-3-1-6-2-8',
  mont: 'M2 20 9 7l4 6 2-3 7 10zM9 7V3l4 1.5L9 6M7 11l2 1.5 2-1.5', as: 'M12 2 5 11a3.6 3.6 0 0 0 6 4l-1.5 6h5L13 15a3.6 3.6 0 0 0 6-4z',
  chrono: 'M12 8a7 7 0 1 0 .01 0M12 8V4M9.5 3h5M12 15l3-3M18 8l1.5-1.5', camion: 'M2 6h11v10H2zM13 9h5l4 4v3h-9zM6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  sapin: 'M12 2 7 9h3l-4 6h4l-5 5h14l-5-5h4l-4-6h3zM12 20v2',
  cup: 'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3c0 4 2 6 4.5 6M17 5h4c0 4-2 6-4.5 6M12 14v4M8 21h8M9 18h6'
};
const invPos = (c) => (c.out && !c.derbyOut ? 200 : 0) + (c.finishPos || 100 + c.rank);          // place à l'arrivée, pénalités comprises
const evIcon = (id) => '<svg class="evico" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (EV_ICO[id] || EV_ICO.cup) + '"/></svg>';

Object.assign(Game, {
  invEntry(id) { const cr = this.career || this.root.career; return cr && Epreuves.list(cr).find((e) => e.id === id && !Epreuves.over(e)); },
  /* ---------- la lettre et le jour de l'épreuve : à gauche de la page « Course » ---------- */
  invCards(cr) {
    if (!Epreuves.can(cr)) return ''; const t = Epreuves.today(cr), a = Epreuves.asked(cr);
    return (t ? this.invDayCard(cr, t) : '') + (a ? this.invLetter(cr, a) : '');
  },
  invLetter(cr, e) {
    const ev = EPREUVE[e.id], D = Epreuves, chip = (k, t, on, c) => '<div class="chip' + (on ? ' on' : '') + (c || '') + '" data-hx="inv:' + e.id + ':' + k + '" role="button">' + t + '</div>', row = (n, h) => '<div class="evrow"><small>' + T(n) + '</small><div class="qchips">' + h + '</div></div>';
    const mini = ev.mini && D.miniOk(cr, e);
    return '<div class="hnew evcard lettre" style="--ev:' + ev.col + '">' + evIcon(ev.ico) + '<small>' + T('Invitation') + ' · ' + escH(Temps.label(D.day(cr, e, 0), true, cr.season)) + '</small><b>' + escH(T(ev.name)) + '</b><span class="evtxt">' + escH(T(ev.txt)) + '</span><span class="evrule">' + escH(T(ev.rule)) + '</span>' +
      (ev.cats.length > 1 ? row('Voiture prêtée', ev.cats.map((x, i) => chip('cat' + i, escH(this.invCatName(x)), i === e.cat)).join('')) : '') +
      (ev.dur === false ? '' : row('Durée', D.DUR.map((m) => chip('min' + m, T('{n} min', { n: m }), m === e.min)).join(''))) +
      '<span class="evwin">' + escH(this.invWin(cr, ev)) + '</span>' +
      '<div class="evans">' + chip('one', T('Juste cette course'), false, ' evgo') + (mini ? chip('mini', escH(T('{n} : 3 manches', { n: T(ev.mini.name) })) + (ev.mini.span === 'days' ? '<small>' + T('le même week-end') + '</small>' : '<small>' + T('trois dimanches libres de suite') + '</small>'), false, ' evgo') : '') + chip('no', T('Non merci')) + '</div></div>';
  },
  invCatName(x) { const c = Epreuves.catId(x), era = Epreuves.eraOf(x), E = era && Epoques.get(c, era); return T(CAT[c].name) + (E ? ' · ' + T(E.name) : ''); },
  invWin(cr, ev) { return T('À gagner : {m}, {c}', { m: fmtMoney(Epreuves.prize(cr, 1)), c: T(ev.cup) }) + (ev.gift && !(this.root.meta.kit || {})[Epreuves.giftId(ev)] ? T(ev.gift.k === 'helm' ? ' et le casque « {g} »' : ' et la livrée « {g} »', { g: T(ev.gift.name) }) : ''); },
  /* où en est l'épreuve : « Soir 2 sur 3 », « Repêchage » */
  invStage(e) { const ev = EPREUVE[e.id], P = Epreuves.part(e), a = []; if (e.mini) a.push(T('Manche {a} sur {b}', { a: e.k + 1, b: 3 })); if (P) a.push(T(P.name)); return a.join(' · ') || T(ev.when); },
  invDayCard(cr, e) {
    const ev = EPREUVE[e.id], act = (k, t) => '<div class="chip" data-hx="inv:' + e.id + ':' + k + '" role="button">' + t + '</div>', tr = TRACKS[Epreuves.track(e)];
    return '<div class="hnew evcard today" style="--ev:' + ev.col + '">' + evIcon(ev.ico) + '<small>' + T('C\'est aujourd\'hui') + ' · ' + escH(this.invStage(e)) + '</small><b>' + escH(T(ev.name)) + '</b><span>' + escH(T(tr.name) + ' · ' + this.invCatName(ev.cats[e.cat])) + '</span><span class="evrule">' + escH(T(ev.rule)) + '</span>' +
      '<span class="evwin">' + T('Ni points de championnat, ni dégâts sur ta voiture de carrière.') + '</span><div class="evans">' + act('try', T(ev.tryTxt || 'S\'essayer : trois tours libres')) + act('drop', T(this._evAsk === e.id ? 'Confirmer : je renonce' : 'Renoncer')) + '</div></div>';
  },
  invHubCard(cr, e) { const ev = EPREUVE[e.id], id = Epreuves.track(e); return trackSvg(id, 'trk') + '<div class="hnx"><b>' + escH(T(ev.name)) + '</b><span>' + escH([T(TRACKS[id].name), this.invCatName(ev.cats[e.cat]), T('course de carrière dans {n} jours', { n: Temps.left(cr) })].join(' · ')) + '</span></div>'; },
  /* ---------- la page « Invitations » (Saison) ---------- */
  invHtml() {
    const cr = this.career, I = Epreuves.get(cr), L = Epreuves.list(cr), ask = Epreuves.asked(cr), chip = (q, t) => '<div class="chip' + (I.q === q ? ' on' : '') + '" data-hx="invq:' + q + '" role="button">' + T(t) + '</div>';
    if (!Epreuves.can(cr)) return '<div class="hcard"><div class="note">' + T('Pas d\'invitation dans cette carrière.') + '</div></div>';
    const run = L.filter((e) => e.st === 'yes' || e.st === 'done'), rows = run.map((e) => {
      const ev = EPREUVE[e.id], d = e.st === 'yes' ? Temps.label(Epreuves.day(cr, e), false, cr.season) : '', r = e.res.map((x) => (x ? ord(x) : '—')).join(' · ');
      return '<div class="evline" style="--ev:' + ev.col + '">' + evIcon(ev.ico) + '<div><b>' + escH(T(ev.name)) + '</b><small>' + escH(e.st === 'yes' ? d + ' · ' + this.invStage(e) : T('Courue cette saison')) + (r ? ' · ' + r : '') + '</small></div></div>' + (e.mini && e.res.length ? this.invTable(cr, e, 5) : '');
    }).join('');
    const h = I.h.map((x) => { const ev = EPREUVE[x.id]; return '<div class="evline' + (x.r === 1 || x.m === 1 ? ' win' : '') + '" style="--ev:' + ev.col + '">' + evIcon(x.r === 1 || x.m === 1 ? 'cup' : ev.ico) + '<div><b>' + escH(T(ev.name)) + '</b><small>' + T('Saison {s}', { s: x.s }) + '</small></div><em>' + (x.m ? escH(T(ev.mini ? ev.mini.name : ev.name)) + ' : ' + ord(x.m) : x.r ? ord(x.r) : T('abandon')) + '</em></div>'; }).join('');
    const ct = Epreuves.contacts(cr);
    return '<div class="hcols"><div class="hcol"><div class="hcard"><h3>' + T('COMBIEN D\'INVITATIONS ?') + '</h3><div class="qchips">' + chip(0, 'Aucune') + chip(2, 'Deux par saison') + chip(4, 'Quatre par saison') + '</div><div class="note">' + T('Les lettres tombent toujours sur un dimanche sans course, jamais juste avant la finale. Tu peux dire non à chaque fois.') + '</div></div>' +
      (ask ? this.invLetter(cr, ask) : '') + (rows ? '<div class="hcard"><h3>' + T('CETTE SAISON') + '</h3>' + rows + '</div>' : ask ? '' : '<div class="hcard"><div class="note">' + T(I.q ? 'Pas de lettre pour l\'instant : avance dans la saison.' : 'Tu ne recevras aucune lettre.') + '</div></div>') + '</div>' +
      '<div class="hcol"><div class="hcard"><h3>' + T('PALMARÈS DES ÉPREUVES') + '</h3>' + (h || '<div class="note">' + T('Ta première épreuve s\'inscrira ici.') + '</div>') + '</div>' +
      (ct.length ? '<div class="hcard"><h3>' + T('CONTACTS') + '</h3><div class="note">' + T('Ils t\'ont vu rouler et te feront une offre en fin de saison : {l}.', { l: ct.map((k) => T(CAT[k].name)).join(', ') }) + '</div></div>' : '') + this.cupCard(cr) + '</div></div>';
  },
  /* classement d'un mini-championnat */
  invTable(cr, e, n) {
    const L = Epreuves.table(e), me = L.findIndex((x) => x.id === 0), S = L.slice(0, n); if (me >= n) S.push(L[me]);
    return '<div class="hubstand">' + S.map((x) => '<div class="st' + (x.id === 0 ? ' me' : '') + '"><b>' + (L.indexOf(x) + 1) + '</b><span>' + escH(x.id === 0 ? Career2.nameOf(cr) : qmName(x.id)) + '</span><em>' + x.p + '</em></div>').join('') + '</div>';
  },
  invAct(v) {
    const cr = this.career, [id, k] = v.split(':'), e = this.invEntry(id); if (!e) return;
    if (/^cat\d+$/.test(k)) e.cat = clamp(+k.slice(3), 0, EPREUVE[id].cats.length - 1); else if (/^min\d+$/.test(k)) e.min = +k.slice(3);          // « mini » (le mini-championnat) commence aussi par « min » : lu comme une durée, il donnait une course sans nombre de tours
    else if (k === 'try') { this.invGo(e, true); return; }
    else if (k === 'drop') { if (this._evAsk !== id) { this._evAsk = id; this.renderHub(); return; } Epreuves.drop(cr, e); this.toast(T('Forfait déclaré : rien ne change dans ta carrière'), 2200); }
    else if (Epreuves.answer(cr, e, k)) { Sound.chime(); this.toast(k === 'no' ? T('Invitation déclinée') : T('Rendez-vous {d}', { d: Temps.label(Epreuves.day(cr, e), true, cr.season) }), 2600); this.dayEv = this.dayEv.filter((x) => x.k !== 'inv'); }
    this._evAsk = ''; this.persist(); this.renderHub();
  },

  /* ---------- la course ---------- */
  invCfg(cr, e, tr) {
    const ev = EPREUVE[e.id], x = ev.cats[e.cat] || ev.cats[0], cat = Epreuves.catId(x), P = Epreuves.part(e), n = tr && ev.kind !== 'climb' ? 1 : Math.min(catMaxField(cat), P ? P.n : ev.field || 22), wet = Epreuves.can(cr) && ev.weather | 0, endu = this.invEndu(e);
    const q = Save.sanQCfg({ cat, track: Epreuves.track(e), laps: 1, skill: cr.skill, phys: cr.phys, dmg: cr.rules.dmg, era: Epreuves.eraOf(x) || undefined, weather: tr || wet === 0 ? 0 : wet === 2 ? 2 : 1, field: n, rules: 'custom', qualy: 0, stages: 0,
      pitmode: Save.ceff(cr, 'pitmode'), pitgame: Save.ceff(cr, 'pitgame'), yellow: Save.ceff(cr, 'yellow'), pen: Save.ceff(cr, 'pen'), fail: Save.ceff(cr, 'fail'), assist: cr.aids.assist, brakeA: cr.aids.brakeA, autogas: cr.aids.autogas, hint: cr.aids.hint, wear: endu && !tr ? 0 : 2, stype: ev.start === 'sport' ? 0 : ev.start === 'roll' && !tr ? 2 : 1, same: ev.same ? 1 : 0 });
    q.sky = Epreuves.sky(e); q.start = tr || ev.kind === 'climb' || ev.kind === 'duels' ? 1 : e.g ? Math.min(e.g, n) : Math.ceil(n * 0.6);          // le ciel de l'épreuve peut être une aube ou une heure dorée, absentes de Course rapide
    if (ev.kind === 'duels') Object.assign(q, { yellow: 0, pen: 0, fail: 0, wear: 0 }); if (ev.kind === 'climb') Object.assign(q, { yellow: 0, fail: 0, wear: 0 });          // seul ou à deux : ni voiture de sécurité, ni panne au hasard
    return q;
  },
  invEndu(e) { const f = EPREUVE[e.id].endu; return f ? f(Epreuves.catId(EPREUVE[e.id].cats[e.cat])) : null; },
  invGo(e, tr) {
    const cr = this.root.career, ev = EPREUVE[e.id], q = this.invCfg(cr, e, tr), P = Epreuves.part(e), ids = [], rng = mulberry32(e.seed);
    for (let i = 1; i < this.cars.length; i++) ids.push(i); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)), t = ids[i]; ids[i] = ids[j]; ids[j] = t; }          // les mêmes adversaires sur tout le mini-championnat
    if (ev.teo) { ids.splice(ids.indexOf(HIST_TEO), 1); ids.unshift(HIST_TEO); }
    if (Epreuves.heats(e) && e.p === 1) ids.push(...ids.splice(0, 5));          // au repêchage, ceux qui sont déjà en finale ne courent pas
    this.persist(); this.daysStop(); this.hideHub(); $('results').classList.remove('on');
    if (!this._qBak) this._qBak = Save.quick.last; Save.quick.last = q; Save.clearOver();
    this.endSpecial(); this.setMode('quick'); this.trackOverride = null; this.raceDiscId = null; this.champRun = false;
    this.qm = { id: 'inv', ev: e.id, trk: Epreuves.track(e), k: e.k, p: e.p, tr: tr ? 1 : 0, min: e.min, rows: ev.rows || 2, old: ev.old || 0, show: ev.show && !tr ? { n: 0, t: 0, on: false } : null, ids, endu: tr ? null : this.invEndu(e), tag: tr ? 'ESSAI' : P ? P.name : ev.name, last: !P || e.p === (ev.kind === 'climb' ? 1 : 2) };
    if (ev.kind === 'climb') this.qm.top = ev.top; if (ev.kind === 'duels' && !tr) { this.qm.duel = Epreuves.foe(e); this.qm.ids = [this.qm.duel]; }
    this.startRace(); this.race.state = 'menu'; this.beginRace();
  },
  /* nombre de tours : trois à l'essai, sinon la durée choisie ; une manche qualificative en prend une part */
  invLaps() { const Q = this.qm, kind = EPREUVE[Q.ev].kind; if (kind === 'climb') return 1; if (kind === 'duels') return EV_DUEL_LAPS; const P = EPREUVE[Q.ev].kind === 'heats' ? EV_HEATS[Q.p] : null; return Q.tr ? 3 : EPREUVE[Q.ev].laps || lapsForMin((Q.min > 0 ? Q.min : 10) * (P ? P.sh : 1), Track.def, this.curDisc); },
  invStart() { const Q = this.qm, ev = EPREUVE[Q.ev]; Ambiances.start(this, ev); if (Q.top) this.invHill(Q, ev); if (Q.duel) this.invFace(Q);
    if (!Q.tr) this.toast(Q.duel ? T('{t} : {n}, {s}', { t: T(Q.tag), n: EV_AS[Q.duel].name, s: T(EV_AS[Q.duel].of) }) : Q.p ? T(Q.tag) : T(ev.rule), 5200);
    const t = ev.teo && this.cars[HIST_TEO]; if (t && !t.absent) { t.name = 'Téo Brandt'; t.tag = 'BRA'; if (t.ai) t.ai.skill = clamp(t.ai.skill + 0.12, 0, 0.96); } },
  /* course de côte : le temps d'un pilote parfait sur cette voiture (simulé une fois), d'où viennent ceux des onze autres ; les voitures suivantes attendent en file derrière toi */
  invHill(Q, ev) {
    const cr = this.root.career, e = cr && Epreuves.list(cr).find((x) => x.id === Q.ev && x.st === 'yes'), O = this.cars.filter((c) => c !== this.player && !c.absent), c = O[0], M = [0.3, 0.6, 0.85].map((k) => Math.round(k * ev.top)), s0 = this.player.dist;
    if (c) { const kAi = c.ai; AI.make(c, mulberry32(0x7e57), 0, false); Object.assign(c.ai, { skill: 1, lineK: 1, lOff: 0, skT: 1, aggr: 0.5, react: 0 }); const r = Qualy.simLap(this, c, this.player.comp, { s0, top: ev.top, marks: M }); if (kAi) c.ai = kAi; Q.T0 = r.t; Q.marks = M.map((s, i) => [s, r.sec[i] / r.t]); }
    O.forEach((o, i) => { o.place(Track.wrap(s0 - 11 - 7.5 * i), -(Track.HW - 1.5)); o.vx = o.vz = 0; syncCar(o, 0, this.blobs); o.absent = o.gone = o.out = true; o.pit = null; o.group.visible = true; });
    this.fieldN = 1; this.gridSlots = this.gridSlots.filter((g) => g.c === this.player); this.updateRanking(); Q.riv = Q.T0 && e ? Epreuves.climb(e, Q.T0, e.p + 1, []) : []; Q.mk = 0; Q.hud = { pos: '–', n: 12, lap: T('SOMMET : {d} m', { d: ev.top }) };
  },
  /* poursuite : l'adversaire part de l'autre côté du stade ; chacun compte ses tours depuis son propre départ (c.dist) */
  invFace(Q) {
    const f = this.cars[Q.duel], a = EV_AS[Q.duel], d = this.player.dist; f.name = a.name; f.tag = a.name.split(' ').pop().slice(0, 3).toUpperCase(); f.place(Track.wrap(d + Track.total / 2), this.player.pj.lat); f.dist = d - 0.02; f.prevS = f.pj.s;
    if (f.ai) { f.ai.skill = clamp(EV_DUELS[Q.p].lvl + (a.k - 0.6) * 0.5, 0.1, 1); AI.tune(f.ai); f.ai.lat = f.ai.baseLat = f.pj.lat; } Q.said = false;
  },
  /* à chaque pas (Game.qmTick) */
  invTick(dt) {
    const Q = this.qm, R = this.race, p = this.player; if (R.state !== 'green' || p.finished) return;
    if (Q.show && !R.rolling) {          // prix du public : un virage passé en fumée (glissade ou gros freinage)
      const S = Q.show, r = Track.cornerRadius(p.pj.s, 0), v = Math.hypot(p.vx, p.vz), in_ = r < 110 || Track.cornerRadius(Track.wrap(p.pj.s + 45), 0) < 110;
      if (in_) { S.on = true; if (v > 9 && !p.out && Math.abs(p.pj.lat) < Track.HW + 2 && (Math.abs(sideSpeed(p)) > 2.6 || p.brk > 0.55 || p.lockT > 0)) S.t += dt; }
      else if (S.on) { S.on = false; if (S.t > 0.7 && S.n < 10) { S.n++; this.toast(T('Le virage se lève ! Prix du public : {n} sur 10', { n: S.n }), 1800); Foule.evt(this, p.pj.s, 1, 4); Sfx.cheer && Sfx.cheer(); } S.t = 0; }
    }
    if (Q.top) {
      const t = this.time - R.greenTime, m = Q.marks && Q.marks[Q.mk], d = Math.max(0, Math.round((Q.top - p.dist) / 10) * 10); Q.hud.lap = T('SOMMET : {d} m', { d });
      if (m && p.dist >= m[0]) {          // temps de passage : ton écart au meilleur, et ta place provisoire
        Q.mk++; if (Q.tr) return; const L = Q.riv.filter((x) => x.id), pos = 1 + L.filter((x) => x.t * m[1] < t).length, g = t - L[0].t * m[1]; Q.hud.pos = pos; Sound.beep(g < 0 ? 880 : 520, 0.12, 0.2);
        this.flagBanner = { txt: (g < 0 ? '−' : '+') + Math.abs(g).toFixed(1).replace('.', I18N.lang === 'en' ? '.' : ',') + ' s', cls: g < 0 ? 'go' : 'yel', until: this.time + 2.2 };
      }
    } else if (Q.duel) {
      const f = this.cars[Q.duel], g = p.dist - f.dist;
      if (!Q.said && (f.out || f.gone || Math.abs(g) > Track.total / 2 - 7)) { Q.said = true; const won = f.out || f.gone || g > 0; if (won) { R.laps = Math.min(R.laps, Math.max(1, p.lapNo)); this.toast(T(f.out || f.gone ? 'Adversaire hors course : finis ce tour' : 'Tu l\'as rattrapé ! Finis ce tour'), 2600); } else { f.finished = true; f.finishPos = ++R.finishCount; f.finishTime = this.time - R.greenTime; this.toast(T('Il t\'a rattrapé : c\'est perdu'), 2600); } }
    }
  },
  /* arrivée (Game.settleQuick) : la place dans ta classe quand il y en a plusieurs */
  invSettle() {
    const Q = this.qm, p = this.player, cr = this.root.career, e = cr && Epreuves.list(cr).find((x) => x.id === Q.ev && x.st === 'yes'), out = p.out && !this.derby, rank = out ? 0 : this.invRank();
    this.report = { quick: true, inv: { tr: Q.tr, ev: Q.ev }, rank, out, retired: p.retired, start: this.startRank, passes: this.passes, best: p.bestLap, vmax: p.topSpeed || 0, n: this.fieldN || this.order.length, payPos: 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: cr ? cr.money : 0, rivalPay: 0 };
    if (Q.ev === 'mini' && !Q.did) { Q.did = true; this.miniSettle(rank); return; }          // la mini-course des débuts (15zzzq-hiver.js)
    if (Q.tr || !e || Q.did) return; Q.did = true;
    const R = this.report.inv, k = Epreuves.kind(e); R.part = e.p; R.e = e; if (k === 'climb' || k === 'duels') { this.invStep(cr, e, k, R, rank, out); return; } delete R.part; this.checkTrophies(null, rank, out, p);
    if (Epreuves.heats(e) && e.p < 2) { R.part = e.p; R.nx = Epreuves.heat(e, rank); if (R.nx) { this.persist(); return; } }
    R.r = Epreuves.score(cr, e, Epreuves.heats(e) && e.p === 1 ? 10 + (rank || 10) : rank, this.invOrder(), Q.show ? Q.show.n : 0); R.e = e;          // repêchage raté : classé derrière les finalistes
    this.invGift(R.r, Q.ev);
    this.persist(); this.c4Trophies();
  },
  /* une montée ou un duel de fait : la suite de l'épreuve, ou son résultat */
  invStep(cr, e, k, R, rank, out) {
    const p = this.player, Q = this.qm, r = e.p; let place, order;
    if (k === 'climb') {
      e.t = (e.t || []).slice(0, r); e.t[r] = out ? 0 : Math.round(p.finishTime * 1000) / 1000; R.tab = Epreuves.climb(e, Q.T0 || Math.max(20, e.t[r]), r + 1, e.t); R.runs = e.t.slice(); const me = R.tab.findIndex((x) => x.id === 0); this.report.rank = R.tab[me].t ? me + 1 : 0;
      if (r === 0) { e.p = 1; R.nx = 'run'; this.persist(); return; } place = this.report.rank; order = place ? R.tab.map((x) => x.id) : [];
    } else {
      const won = !out && rank === 1; R.won = won; R.w = Epreuves.bracket(e, r, won); if (won && r < 2) { e.p = r + 1; R.nx = 'duel'; this.persist(); return; }
      place = won ? 1 : EV_DUELS[r].place; const O = [1, 2, 3, 4, 5, 6, 7].filter((i) => i !== Q.duel); order = won ? [0, Q.duel, ...O] : O.slice(0, place - 1).concat(0, O.slice(place - 1)); this.report.rank = place;
    }
    this.checkTrophies(null, place, !place, p); R.r = Epreuves.score(cr, e, place, order); this.invGift(R.r, Q.ev); this.persist(); this.c4Trophies();
  },
  invGift(r, id) { if (!r.gift) return; const k = Epreuves.giftId(EPREUVE[id]), m = this.root.meta; if ((m.kit = m.kit || {})[k]) r.gift = false; else m.kit[k] = 1; },
  invRank() { const p = this.player, E = Endu.on; if (E && E.cls) { let r = 1; for (const c of this.cars) if (c !== p && !c.absent && (c.cls || 0) === (p.cls || 0) && invPos(c) < invPos(p)) r++; return r; } return p.finishPos || p.rank; },
  invOrder() { const k = this.player.cls || 0; return this.order.filter((c) => !c.absent && (c.cls || 0) === k).sort((a, b) => invPos(a) - invPos(b)).map((c) => c.id); },
  resInv() {          // appelé par Game.resQm
    const r = this.report, R = r.inv, ev = EPREUVE[R.ev], set = (id, v) => { $(id).textContent = v; }, g = (a, b, c) => '<div class="g' + (c ? ' ' + c : '') + '"><span>' + a + '</span><em>' + b + '</em></div>';
    set('btnGarage', T('RETOUR AU QG'));
    if (R.tr) { const top = this.qm && this.qm.top, t = top ? this.player.finishTime : r.best; set('resTitle', T('ESSAI TERMINÉ')); set('resSub', isFinite(t) && !r.out ? T(top ? 'Ton temps' : 'Meilleur tour') + ' : ' + fmtTime(t) : ''); set('againTxt', T('COURIR L\'ÉPREUVE')); return; }
    let h = '<div class="evres" style="--ev:' + ev.col + '">' + evIcon(ev.ico) + '<b>' + escH(T(ev.name)) + '</b></div>', x = R.r;
    if (R.ev === 'mini') { h += g(T('Ta place'), r.out ? T('Abandon') : ord(r.rank)) + (r.out ? '' : '<div class="note">' + T(R.beat ? 'Tu as fini devant Téo. Il cherche encore pourquoi.' : 'Téo a fini devant toi. Il te l\'a fait remarquer.') + '</div>'); set('againTxt', T('RETOUR AU QG')); $('btnGarage').style.display = 'none'; }
    if (R.w) h += this.duelBoard({ w: R.w, r: R.part + (R.won ? 1 : 0), over: !R.nx, win: R.w[3] && R.w[3][0] }, (i) => (i ? EV_AS[i].name : T('Toi')));
    if (R.tab) { const m = R.tab.findIndex((q) => !q.id), t = R.runs[R.part]; set('resSub', t ? T('{r} montée : {t}', { r: T(R.part ? 'Deuxième' : 'Première'), t: fmtTime(t) }) + ' · ' + (R.tab[m].t ? ord(m + 1) : '') : T('Pas de temps pour cette montée')); }
    if (R.nx === 'run') { set('resTitle', T('PREMIÈRE MONTÉE')); h += '<div class="note"><b>' + T('Il te reste une montée. Seul ton meilleur temps compte.') + '</b></div>'; set('againTxt', T('DEUXIÈME MONTÉE')); }
    else if (R.nx === 'duel') { const L = R.w[R.part + 1], f = L[L.indexOf(0) ^ 1]; set('resTitle', T('DUEL GAGNÉ !')); h += '<div class="note"><b>' + escH(T('{t} : {n}, {s}', { t: T(EV_DUELS[R.part + 1].name), n: EV_AS[f].name, s: T(EV_AS[f].of) })) + '</b></div>'; set('againTxt', T('DUEL SUIVANT')); }
    else if (R.nx) { set('resTitle', T(R.nx === 'final' ? 'QUALIFIÉ !' : 'REPÊCHAGE')); h += '<div class="note"><b>' + T(R.nx === 'final' ? 'Tu es en finale. Elle part à minuit.' : 'Il reste une chance : les deux premiers du repêchage vont en finale.') + '</b></div>'; set('againTxt', T(R.nx === 'final' ? 'LA FINALE' : 'LE REPÊCHAGE')); }
    else if (x) {
      if (R.w) set('resTitle', T(R.won ? 'TOURNOI GAGNÉ !' : 'DUEL PERDU')); else if (R.tab) set('resTitle', T(r.rank === 1 ? 'VICTOIRE !' : 'AU SOMMET')); else if (R.part === 1) set('resTitle', T('ÉLIMINÉ'));
      const cl = Endu.on && Endu.on.cls; h += g(cl ? T('Ta place en {c}', { c: T(cl) }) : T('Ta place'), (R.tab ? !r.rank : !R.w && r.out) ? T('Abandon') : !R.tab && !R.w && R.part === 1 ? T('pas de finale') : ord(r.rank), r.out ? 'neg' : '') + (x.show ? g(T('dont le prix du public ({n} virages)', { n: Math.round(this.qm.show ? this.qm.show.n : 0) }), '+' + fmtMoney(x.show)) : '') + (x.money ? g(T('Prix de l\'épreuve'), '+' + fmtMoney(x.money), 'tot') : '') + (x.fatigue ? g(T('Fatigue : ta forme baisse'), '−' + x.fatigue + ' %', 'neg') : '');
      if (R.e.mini) h += '<h3 style="margin-top:12px">' + escH(T(ev.mini.name)) + ' · ' + T(x.done ? 'classement final' : 'après {a} manches sur 3', { a: x.k + 1 }) + '</h3>' + this.invTable(this.root.career, R.e, 6);
      if (x.done) h += '<div class="evgain">' + (x.cup ? '<div>' + evIcon('cup') + '<b>' + escH(T(ev.cup)) + '</b><small>' + T(['', 'La coupe rejoint ta vitrine', 'La coupe d\'argent rejoint ta vitrine', 'La coupe de bronze rejoint ta vitrine'][x.cup]) + '</small></div>' : '') +
        (x.gift ? '<div>' + evIcon(ev.ico) + '<b>' + escH(T(ev.gift.name)) + '</b><small>' + T(ev.gift.k === 'helm' ? 'Nouveau casque, à choisir dans Livrée' : 'Nouvelle livrée, à choisir dans Livrée') + '</small></div>' : '') +
        (x.ct ? '<div>' + evIcon('helm') + '<b>' + escH(T(CAT[x.ct].name)) + '</b><small>' + T('Un patron a pris ton numéro : offre en fin de saison') + '</small></div>' : '') + '</div>';
      const more = R.e.st === 'yes' && !Epreuves.weeks(R.e); set('againTxt', T(more ? 'MANCHE SUIVANTE' : 'RETOUR AU QG')); $('btnGarage').style.display = more ? '' : 'none';
    }
    const rg = $('resGains'); if (rg._h !== h) { rg._h = h; rg.innerHTML = h; }
  },
  /* les temps d'une course de côte, à la place du classement (Game.resTable) */
  invTimes(R) {
    const L = R.tab, b = L[0].t, me = Career2.nameOf(this.root.career), car = (id) => this.cars[id] || this.player, dec = (x) => (I18N.lang === 'en' ? x : x.replace('.', ','));
    const h = '<div class="row rhead"><b>' + T('P') + '</b><s class="mv"></s><i></i><span>' + T('Pilote') + '</span><em>' + T('Écart') + '</em><u class="bl">' + T('Temps') + '</u></div>' + L.map((x, i) => '<div class="row' + (x.id ? '' : ' me') + '"><b>' + (x.t ? i + 1 : '–') + '</b><s class="mv"></s><i style="background:' + hex6(car(x.id).color) + '"></i><span>' + escH(x.id ? qmName(x.id) : me) + '</span><em>' + (!x.t ? '—' : i ? '+' + dec((x.t - b).toFixed(2)) : '') + '</em><u class="bl' + (x.t && !i ? ' fl' : '') + '">' + (x.t ? fmtTime(x.t) : '—') + '</u></div>').join('');
    const l = $('resList'); if (l._h !== h) { l._h = h; l.innerHTML = h; }
  },
  /* bouton principal des résultats : la suite de la soirée, ou le retour en carrière */
  invAgain() {
    const R = this.report && this.report.inv, cr = this.root.career, e = cr && Epreuves.list(cr).find((x) => x.id === this.qm.ev && x.st === 'yes');
    if (e && R && (R.tr || R.nx || (R.r && !Epreuves.weeks(e)))) { this.invGo(e, false); return true; }
    this.invBack(); return true;
  },
  invBack() {
    Ambiances.clear(); document.body.classList.remove('evclimb', 'evold'); $('results').classList.remove('on'); $('btnGarage').style.display = ''; if (this.paused) this.setPause(false);
    this.setMode('career'); this.linkCareer(); this.gridMode = null; this.hubTab = 'home'; this.enterHub(); return true;
  },
  /* la coupe d'intersaison : elle aussi une invitation, avant la première course */
  cupCard(cr) {
    if (!cr.cupOffer || cr.cupOffer.s !== cr.season || cr.round !== 0) return ''; const st = cr.cup && cr.cup.d === cr.cupOffer.disc && cr.cup.s ? cr.cup.s : { r: 0 };
    return '<div class="hnew evcard" style="--ev:#ffd23f">' + evIcon('cup') + '<small>' + T('Invitation') + ' · ' + T('avant la saison') + '</small><b>' + T('La coupe d\'intersaison') + '</b><span>' + T('{n} courses dans ta catégorie avant la nouvelle saison. Prix au classement final.', { n: Modes.CUP_N }) + '</span><div class="evans"><div class="chip evgo" data-hx="cup" role="button">' + T(st.r > 0 ? 'Continuer · manche {a}/{b}' : 'Participer', { a: st.r + 1, b: Modes.CUP_N }) + '</div><div class="chip" data-hx="cupno" role="button">' + T('Non merci') + '</div></div></div>';
  }
});

Object.assign(I18N.en, {
  'Invitations': 'Invitations', 'Invitation': 'Invitation', 'épreuve': 'event', 'Voiture prêtée': 'Car on loan', 'Juste cette course': 'Just this race', '{n} : 3 manches': '{n}: 3 rounds', 'le même week-end': 'same weekend', 'trois dimanches libres de suite': 'three free Sundays in a row', 'Non merci': 'No thanks',
  'À gagner : {m}, {c}': 'To win: {m}, {c}', ' et le casque « {g} »': ' and the "{g}" helmet', ' et la livrée « {g} »': ' and the "{g}" livery', 'C\'est aujourd\'hui': 'It\'s today', 'Ni points de championnat, ni dégâts sur ta voiture de carrière.': 'No championship points, no damage to your career car.',
  'S\'essayer : trois tours libres': 'Try it: three free laps', 'Renoncer': 'Withdraw', 'Confirmer : je renonce': 'Confirm: withdraw', 'Manche {a} sur {b}': 'Round {a} of {b}', 'Pas d\'invitation dans cette carrière.': 'No invitations in this career.', 'Courue cette saison': 'Raced this season',
  'COMBIEN D\'INVITATIONS ?': 'HOW MANY INVITATIONS?', 'Deux par saison': 'Two per season', 'Quatre par saison': 'Four per season', 'Les lettres tombent toujours sur un dimanche sans course, jamais juste avant la finale. Tu peux dire non à chaque fois.': 'Letters are always for a Sunday without a race, never right before the final round. You can say no every time.',
  'CETTE SAISON': 'THIS SEASON', 'Pas de lettre pour l\'instant : avance dans la saison.': 'No letter yet: move on through the season.', 'Tu ne recevras aucune lettre.': 'You will not receive any letters.', 'PALMARÈS DES ÉPREUVES': 'EVENT RECORD', 'Ta première épreuve s\'inscrira ici.': 'Your first event will be listed here.', 'CONTACTS': 'CONTACTS', 'Ils t\'ont vu rouler et te feront une offre en fin de saison : {l}.': 'They saw you race and will make you an offer at the end of the season: {l}.',
  'Forfait déclaré : rien ne change dans ta carrière': 'You withdrew: nothing changes in your career', 'Invitation déclinée': 'Invitation declined', 'Rendez-vous {d}': 'See you on {d}', 'ESSAI': 'PRACTICE', 'ESSAI TERMINÉ': 'PRACTICE OVER', 'COURIR L\'ÉPREUVE': 'RACE THE EVENT',
  'QUALIFIÉ !': 'QUALIFIED!', 'REPÊCHAGE': 'LAST CHANCE', 'Repêchage': 'Last chance', 'Manche': 'Round', 'Tu es en finale. Elle part à minuit.': 'You made the final. It starts at midnight.', 'Il reste une chance : les deux premiers du repêchage vont en finale.': 'One chance left: the top two of the last-chance race go to the final.', 'LA FINALE': 'THE FINAL', 'LE REPÊCHAGE': 'LAST-CHANCE RACE',
  'course de carrière dans {n} jours': 'career race in {n} days', 'Ta place': 'Your position', 'Ta place en {c}': 'Your position in {c}', 'pas de finale': 'no final', 'Prix de l\'épreuve': 'Event prize', 'classement final': 'final standings', 'après {a} manches sur 3': 'after {a} rounds of 3', 'La coupe rejoint ta vitrine': 'The cup joins your cabinet', 'La coupe d\'argent rejoint ta vitrine': 'The silver cup joins your cabinet', 'La coupe de bronze rejoint ta vitrine': 'The bronze cup joins your cabinet',
  'Nouveau casque, à choisir dans Livrée': 'New helmet, pick it in Livery', 'Nouvelle livrée, à choisir dans Livrée': 'New livery, pick it in Livery', 'Un patron a pris ton numéro : offre en fin de saison': 'A team boss took your number: offer at the end of the season', 'avant la saison': 'before the season', 'La coupe d\'intersaison': 'The off-season cup', '{n} courses dans ta catégorie avant la nouvelle saison. Prix au classement final.': '{n} races in your category before the new season. Prize for the final standings.',
  'à gagner dans l\'épreuve « {n} »': 'win it in "{n}"', 'Épreuve sur invitation': 'Invitation event', 'Épreuves sur invitation': 'Invitation events',
  'Les 24 Heures des Peupliers': 'The 24 Hours of Les Peupliers', 'Le jour, la nuit, l\'aube': 'Day, night, dawn', 'Un de nos pilotes s\'est blessé et la course part dimanche. On t\'a vu rouler : le troisième volant est pour toi.': 'One of our drivers is injured and the race starts on Sunday. We have seen you race: the third seat is yours.',
  'Trois pilotes par voiture, trois classes en piste : tu pars à 15 h, tes deux coéquipiers assurent la nuit, tu reprends le volant au matin.': 'Three drivers per car, three classes on track: you start at 3 pm, your two teammates handle the night, you take over again in the morning.', 'La Coupe d\'endurance': 'The Endurance Cup', 'Coupe des 24 Heures': '24 Hours Cup', 'Vingt-quatre heures': 'Twenty-four hours',
  'Le Trophée des Glaces': 'The Ice Trophy', 'Sur un lac gelé, le soir': 'On a frozen lake, at night', 'Le lac tient encore, les projecteurs sont montés et les pneus à clous t\'attendent. Il ne manque que toi sur la liste.': 'The lake is still solid, the floodlights are up and the studded tyres are waiting. Only your name is missing from the list.', 'Sur la glace, freine tôt et laisse glisser : le premier qui braque trop fort part en tête-à-queue.': 'On ice, brake early and let it slide: whoever steers too hard spins first.', 'Les trois lacs': 'The three lakes', 'Trophée des Glaces': 'Ice Trophy', 'Cristal de glace': 'Ice crystal', 'Étang des Sapins': 'Fir Tree Pond',
  'La Nuit de la Terre': 'The Night of Dirt', 'La finale part à minuit': 'The final starts at midnight', 'Vingt voitures, une piste de terre et des gradins pleins jusqu\'au dernier rang. Personne ne dort avant la finale.': 'Twenty cars, a dirt track and stands packed to the last row. Nobody sleeps before the final.', 'Une manche courte : les quatre premiers vont en finale. Raté ? Il reste le repêchage, deux places à prendre.': 'One short heat: the top four go to the final. Missed it? There is a last-chance race with two spots.', 'Les trois soirs': 'The three nights', 'Coupe de Minuit': 'Midnight Cup', 'Braises': 'Embers',
  'Les 500 du Grand Ovale': 'The Grand Oval 500', 'Dix rangs de trois, départ lancé': 'Ten rows of three, rolling start', 'Trente monoplaces, des tribunes pleines depuis l\'aube et une voiture sans pilote : la nôtre. Le volant est à toi, si tu n\'as pas peur des murs.': 'Thirty single-seaters, stands full since dawn and one car without a driver: ours. The seat is yours, if walls do not scare you.',
  'Dix rangs de trois au départ lancé, et presque tout le tour à fond. Seul, tu perds de la vitesse ; dans l\'aspiration, tu passes.': 'Ten rows of three at the rolling start, flat out for almost the whole lap. Alone, you lose speed; in the draft, you get past.', 'Coupe du Grand Ovale': 'Grand Oval Cup', 'Grand Ovale': 'Grand Oval', 'DÉPART LANCÉ : TROIS DE FRONT': 'ROLLING START: THREE WIDE', 'du milieu': 'middle',
  'Les 6 Heures des Tondeuses': 'The 6 Hours of Lawn Mowers', 'De 14 h au coucher du soleil': 'From 2 pm to sunset', 'Il manque un pilote à l\'équipe du village. Le règlement tient sur une nappe : six heures, deux pilotes, une tondeuse. La fanfare joue de toute façon.': 'The village team is one driver short. The rules fit on a tablecloth: six hours, two drivers, one mower. The band plays either way.',
  'Six heures en accéléré, à deux sur la même tondeuse : tu pars, ta coéquipière prend le relais, tu finis au coucher du soleil.': 'Six hours in fast-forward, two drivers on the same mower: you start, your teammate takes over, you finish at sunset.', 'Tondeuse d\'or': 'Golden Mower', 'Gazon': 'Lawn', 'FANFARE DU COMTÉ': 'COUNTY BAND',
  'La Montée du Belvédère': 'The Belvedere Hill Climb', 'Au lever du jour, un par un': 'At sunrise, one by one', 'La route du Belvédère est fermée depuis hier soir. Chacun monte seul, avec la voiture qu\'il veut. En haut : une table, du café et un chronomètre.': 'The Belvedere road has been closed since last night. Everyone climbs alone, in the car they like. At the top: a table, coffee and a stopwatch.',
  'Seul contre la montre, de la barrière au sommet. Deux montées, la meilleure compte.': 'Alone against the clock, from the gate to the summit. Two runs, the best one counts.', 'Reconnaître la route : une montée libre': 'Learn the road: one free run', 'Coupe du Belvédère': 'Belvedere Cup', 'Sommets': 'Summits', 'Première montée': 'First run', 'Deuxième montée': 'Second run', 'SOMMET : {d} m': 'SUMMIT: {d} m', 'SOMMET': 'SUMMIT', 'altitude {n} m': 'altitude {n} m', 'CHRONO': 'TIMING',
  'Ton temps': 'Your time', 'PREMIÈRE MONTÉE': 'FIRST RUN', 'DEUXIÈME MONTÉE': 'SECOND RUN', '{r} montée : {t}': '{r} run: {t}', 'Première': 'First', 'Deuxième': 'Second', 'Pas de temps pour cette montée': 'No time for this run', 'Il te reste une montée. Seul ton meilleur temps compte.': 'You have one run left. Only your best time counts.', 'AU SOMMET': 'AT THE SUMMIT', 'Temps': 'Time',
  'Le Duel des As': 'The Duel of Aces', 'Un soir, dans un stade': 'One night, in a stadium', 'Huit pilotes, un par sport, et huit voitures identiques. Il manquait quelqu\'un pour le tien. Viens prouver que ce n\'était pas la voiture.': 'Eight drivers, one per sport, and eight identical cars. Yours had nobody. Come and prove it was not the car.', 'Une poursuite : vous partez chacun d\'un côté du stade. Le premier qui boucle ses tours passe, l\'autre rentre chez lui.': 'A pursuit: you each start from one side of the stadium. The first to complete their laps goes through, the other goes home.',
  'Coupe des As': 'Aces Cup', 'Quatre as': 'Four aces', '{t} : {n}, {s}': '{t}: {n}, {s}', 'Tu l\'as rattrapé ! Finis ce tour': 'You caught them! Finish this lap', 'Il t\'a rattrapé : c\'est perdu': 'They caught you: it is over',
  'La Ronde des Anciennes': 'The Classic Run', 'Comme en 1970': 'Just like in 1970', 'Un collectionneur ouvre son garage une fois par an. Il cherche des mains sûres pour ses voitures des années 70, et il t\'a noté sur son carnet.': 'A collector opens his garage once a year. He needs safe hands for his cars from the 70s, and your name is in his notebook.',
  'Ni radio, ni classement à l\'écran : ton stand te montre un panneau à chaque passage. Le reste, tu le sens dans le volant.': 'No radio, no standings on screen: your pit shows you a board every lap. The rest, you feel through the wheel.', 'Les trois rondes': 'The three runs', 'Coupe des Anciennes': 'Classic Cup', 'Années 70': 'Seventies',
  'Le Tour des Géants': 'The Giants\' Tour', 'La nuit, entre les fumigènes': 'At night, between the flares', 'Seize camions de cinq tonnes, la nuit, et des milliers de gens dans les virages. Ils ne viennent pas pour les chronos. Ils viennent pour la fumée.': 'Sixteen five-ton trucks, at night, and thousands of people in the corners. They do not come for lap times. They come for the smoke.',
  'Chaque virage passé en fumée lève le public et rapporte une prime. Freine tard, fais glisser, mais reste devant.': 'Every corner taken in smoke gets the crowd on its feet and pays a bonus. Brake late, slide, but stay in front.', 'Les trois circuits': 'The three circuits', 'Coupe des Géants': 'Giants\' Cup', 'Grand routier': 'Long hauler', 'Le virage se lève ! Prix du public : {n} sur 10': 'The corner is on its feet! Crowd prize: {n} out of 10', 'dont le prix du public ({n} virages)': 'including the crowd prize ({n} corners)',
  'Le Derby d\'Hiver': 'The Winter Derby', 'Dans la boue, sous la neige': 'In the mud, under the snow', 'Il a neigé cette nuit, alors la casse a ressorti ses guirlandes. Choisis une épave, accroche-lui un sapin sur le toit, et n\'espère pas la ramener entière.': 'It snowed last night, so the scrapyard got its fairy lights out again. Pick a wreck, put a tree on its roof, and do not hope to bring it back in one piece.',
  'Vingt épaves décorées, une arène de boue, trois minutes. Frappe avec l\'arrière, protège ton capot : le dernier qui roule gagne.': 'Twenty decorated wrecks, a mud arena, three minutes. Hit with the rear, protect your bonnet: the last one moving wins.', 'S\'essayer : seul dans l\'arène': 'Try it: alone in the arena', 'Coupe de la Casse': 'Scrapyard Cup', 'Rafistolée': 'Patchwork', 'NEIGE': 'SNOW'
});

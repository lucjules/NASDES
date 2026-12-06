'use strict';
/* =====================================================================
   9q. RÈGLES ET COURSE (OVALIA 3 · lot 3)
   drapeau rouge · limites de piste · qualifications au choix (un tour, séance de 3 tours, élimination en 3 parties) ·
   week-end sprint (carrière) · lest des vainqueurs et grille inversée (options) · gommes choisies à l'approche des stands ·
   embrayage au départ arrêté (option, boîte manuelle) · ordres d'équipe · IA adaptative · erreurs de l'IA réglables ·
   pneus détaillés en Simulation (3 zones de température, grainage).
   ===================================================================== */
const SPRINT_CATS = ['gp', 'gt', 'indy', 'hyper'];
const isSprintRound = (c) => !!c && SPRINT_CATS.includes(c.cat) && c.round % 4 === 2 && c.round < Career.races(c) - 1;

Object.assign(Game, {
  /* ---------- drapeau rouge : gros accident (4 voitures arrêtées ou plus) ---------- */
  redFlag() {
    const R = this.race; R.red = true; R.redT = 0; R.redDone = true;
    this.flagBanner = { txt: T('DRAPEAU ROUGE'), cls: 'red', until: this.time + 3 };
    this.toast(T('Course interrompue : la piste est nettoyée, réparations autorisées'), 3400); Sound.horn();
  },
  redFlagResume() {
    const R = this.race, run = this.order.filter((c) => !c.gone && !c.out && !c.absent); R.red = false;
    const ld = run[0]; if (!ld) return; const s0 = ld.pj.s;
    run.forEach((c, k) => { const s = s0 - 14 * k, old = c.pj.s; c.pit = null; c.place(s, 0); c.dist += Track.wrapDelta(c.pj.s, old); c.prevS = c.pj.s; c.vx = c.vz = 0; c.stillT = 0; c.resetDamage(); c.capV = 0; });
    FX.clear(); Parts.clear(); PaceCar.spawn(ld); R.cphase = 'pace'; R.clearT = 8; R.flagT = CFG.race.cautionMin - 0.45 * Track.total / CFG.race.paceSpeed;
    this.flagBanner = { txt: T('REPRISE DERRIÈRE LA VOITURE DE SÉCURITÉ'), cls: 'yel', until: this.time + 2.6 }; ChaseCam.snap && ChaseCam.snap();
  },
  /* ---------- limites de piste (circuits routiers) ---------- */
  trackLimits(dt) {          // audit 6 : la même règle pour les adversaires (avant : joueur seulement)
    const R = this.race, o = Save.opt;
    if (!o.limits || this.noPen || R.state !== 'green' || R.flag === 'yellow' || !(Track.def.apronOuter > 0) || Track.dirt) { for (const c of this.cars) c._offT = 0; return; }
    for (const c of this.cars) {
      if (c.gone || c.out || c.absent || c.pit || c.finished) { c._offT = 0; continue; }
      const off = Math.abs(c.pj.lat) > Track.HW + 1.1;
      if (off && (c._offT || 0) === 0 && (Math.hypot(c.vx, c.vz) <= 22 || !isFinite(Track.cornerRadius(c.pj.s, 0)))) continue;
      if (off) c._offT = (c._offT || 0) + dt;
      else if (c._offT > 0.3) {
        c._offT = 0; c.limitsN = (c.limitsN || 0) + 1;
        if (c.limitsN >= 4) { c.limitsN = 0; Rules.penalize(this, c, 'limits'); }
        else if (c === this.player) this.toast(T('Limites de piste : avertissement {n}/3', { n: c.limitsN }), 2000);
      } else c._offT = 0;
    }
  },
  /* ---------- ordres d'équipe (carrière) ---------- */
  teamOrders(dt) {
    const p = this.player, R = this.race, cr = this.mode === 'career' && this.career; this._toT = (this._toT || 0) - dt;
    if (!cr || !Save.opt.teamOrders || cr.owner || R.state !== 'green' || R.flag === 'yellow' || this._toT > 0) return;
    const mates = this.cars.filter((c) => c !== p && !c.absent && !c.out && !c.gone && c.ai && Meta.teamOf(c.id) === cr.team); if (!mates.length) return;
    for (const m of mates) {
      const ds = Track.wrapDelta(m.pj.s, p.pj.s), myRank = Career.rankOf(cr, 0), hisRank = Career.rankOf(cr, m.id);
      if (ds > 4 && ds < 40 && myRank < hisRank && R.laps - p.lapNo > 2) {          // le coéquipier, devant et moins bien classé au championnat, te laisse passer
        m.blueT = 6; m.restartLat = clamp(m.pj.lat + (p.pj.lat >= m.pj.lat ? -3.2 : 3.2), -Track.HW + 1.5, Track.HW - 1.5); this._toT = 25;
        this.toast(T('Ordre d\'équipe : {n} te laisse passer', { n: m.name }), 2600);
        return;
      }
      if (ds < -4 && ds > -40 && myRank > hisRank && R.laps - p.lapNo > 2) {          // il est mieux classé et juste derrière : on te demande de le laisser passer
        this._toT = 30; p._orderFor = m; p._orderT = 12; this.toast(T('Ordre d\'équipe : laisse passer {n}', { n: m.name }), 3000);
        return;
      }
    }
  },
  /* ---------- gommes choisies à l'approche des stands (sans pause) ---------- */
  pitPicker() {
    const p = this.player, R = this.race, el = $('pitPick'); if (!el) return;
    const show = R.state === 'green' && !p.out && (this.pitReq || (p.pit && p.pit.stage === 'in')) && !this.paused && !Replay.on.v;
    if (el._on !== show) { el._on = show; el.hidden = !show; }
    if (!show) return;
    const cur = this.plan.comp, key = cur + '|' + (Weather.wet > 0.3 ? 1 : 0); if (el._k === key) return; el._k = key;
    el.innerHTML = '<b>' + T('Gommes au prochain arrêt') + '</b>' + COMP.map((c, i) => '<button type="button" data-pc="' + i + '" class="' + (i === cur ? 'on' : '') + '"><kbd>' + (i + 1) + '</kbd>' + T(c.name) + '</button>').join('');
  }
});
Rules.WHY.limits = 'limites de piste';

/* ---------- qualifications au choix ---------- */
{
  const N_SESSION = 3;
  const koTimes = (G, stage) => {           // temps des IA pour une partie d'élimination (bruit propre à la partie)
    const Q = G.qualy; Q.ko = Q.ko || {}; if (Q.ko[stage]) return Q.ko[stage];
    const ref = Qualy.reference(G), rng = mulberry32(((G.seed || 1) ^ 0x2f6b) + stage * 7919), m = new Map();
    for (const c of G.cars) { if (c.absent || c === G.player || Q.saved[c.idx]) continue; const sk = c.ai ? c.ai.skill : 0.6, pace = Diff.pace * (c.ai && c.ai.pace ? c.ai.pace : 1); m.set(c, ref * (1 + 0.045 * (1 - sk)) / pace * (1 + (rng() - 0.5) * 0.01) * (1 - 0.002 * stage)); }
    return (Q.ko[stage] = m);
  };
  const cutoffs = (n) => { const out1 = Math.max(1, Math.floor(n * 0.27)), out2 = Math.max(1, Math.floor(n * 0.27)); return { q2: n - out1, q3: n - out1 - out2 }; };
  /* rang du joueur dans la partie : parmi ceux encore en lice */
  function koPlace(G, stage, myT) {
    const Q = G.qualy, all = [...koTimes(G, 1).keys()], n = all.length + 1, cut = cutoffs(n);
    let pool = all;
    for (let s = 1; s < stage; s++) { const tm = koTimes(G, s), keep = s === 1 ? cut.q2 : cut.q3; pool = [...pool, G.player].sort((a, b) => (a === G.player ? Q.stageT[s] : tm.get(a)) - (b === G.player ? Q.stageT[s] : tm.get(b))).slice(0, keep).filter((c) => c !== G.player); }
    const tm = koTimes(G, stage), rank = pool.filter((c) => tm.get(c) < myT).length + 1, size = pool.length + 1;
    const keep = stage === 1 ? cut.q2 : stage === 2 ? cut.q3 : size;
    return { rank, size, through: rank <= keep };
  }
  Qualy.update = function (G, dt) {
    const Q = G.qualy, p = G.player; if (!Q) return; const fmt = Save.opt.qualyFmt || 0;
    Q.t += dt; const d = p.dist, v = Math.max(1, Math.hypot(p.vx, p.vz));
    if (Q.phase === 'out' && d >= 0) { Q.phase = 'lap'; Q.t0 = G.time; Q.n = 0; Q.best = Infinity; Q.stage = 1; Q.stageT = {}; }
    else if (Q.phase === 'lap') {
      Q.time = G.time - Q.t0;
      if (d >= (Q.n + 1) * Track.total) {
        const over = (d - (Q.n + 1) * Track.total) / v, lap = G.time - Q.t0 - over; Q.n++; Q.best = Math.min(Q.best, lap); Q.t0 = G.time - over;
        if (fmt === 0 || (fmt === 1 && Q.n >= N_SESSION)) { Q.phase = 'done'; Q.time = Q.best; this.finish(G, false); return; }
        if (fmt === 1) G.toast(T('Tour {n}/{m} : {t} · meilleur {b}', { n: Q.n, m: N_SESSION, t: fmtTime(lap), b: fmtTime(Q.best) }), 2400);
        if (fmt === 2) {
          Q.stageT[Q.stage] = lap; const k = koPlace(G, Q.stage, lap);
          if (!k.through || Q.stage === 3) { Q.phase = 'done'; Q.time = lap; this.finish(G, false); return; }
          G.flagBanner = { txt: T('Q{s} : P{r}, QUALIFIÉ', { s: Q.stage, r: k.rank }), cls: 'go', until: G.time + 2.2 }; Q.stage++; Q.best = Infinity;
        }
      }
    }
    if (Q.t > (fmt === 0 ? 240 : 600)) this.finish(G, true);
    this.render(G);
  };
  const rd = Qualy.render; Qualy.render = function (G) {
    const Q = G.qualy, fmt = Save.opt.qualyFmt || 0; if (!Q || Q.phase !== 'lap' || !fmt) return rd.call(this, G);
    const el = $('qyTxt'), txt = fmt === 1 ? T('Séance : tour {n}/{m} · {t}', { n: Q.n + 1, m: N_SESSION, t: fmtTime(Q.time) }) + (isFinite(Q.best) ? ' · ' + T('meilleur {b}', { b: fmtTime(Q.best) }) : '') : T('Élimination · Q{s} : {t}', { s: Q.stage, t: fmtTime(Q.time) });
    if (el._t !== txt) { el._t = txt; el.textContent = txt; }
  };
  const fin = Qualy.finish; Qualy.finish = function (G, skipped) {
    const Q = G.qualy, fmt = Save.opt.qualyFmt || 0; if (!Q || Q.phase === 'over' || fmt !== 2 || skipped || !Q.stageT || !Q.stageT[1]) return fin.call(this, G, skipped);
    Q.phase = 'over'; const p = G.player;
    G.cars.forEach((c, i) => { c.gone = Q.saved[i]; c.group.visible = !c.gone; }); Object.assign(p, Q.keep); p.resetDamage();
    const all = [...koTimes(G, 1).keys(), p], n = all.length, cut = cutoffs(n), tOf = (c, s) => (c === p ? (Q.stageT[s] != null ? Q.stageT[s] : Infinity) : koTimes(G, s).get(c));
    const s1 = all.slice().sort((a, b) => tOf(a, 1) - tOf(b, 1)), pool2 = s1.slice(0, cut.q2), out1 = s1.slice(cut.q2);
    const s2 = pool2.slice().sort((a, b) => tOf(a, 2) - tOf(b, 2)), pool3 = s2.slice(0, cut.q3), out2 = s2.slice(cut.q3);
    const s3 = pool3.slice().sort((a, b) => tOf(a, 3) - tOf(b, 3)), rows = [...s3.map((c) => ({ c, t: tOf(c, 3) })), ...out2.map((c) => ({ c, t: tOf(c, 2) })), ...out1.map((c) => ({ c, t: tOf(c, 1) }))];
    G.qualyRes = rows.map((o, i) => ({ id: o.c.id, name: o.c.name, num: o.c.num, t: o.t, pos: i + 1 }));
    Rules.regrid(G, rows.map((o) => o.c)); $('qualy').classList.remove('on'); this.showResults(G, false);
  };
}

/* ---------- branchements ---------- */
{
  const G = Game;
  /* drapeau rouge : après un gros accident, une fois par course */
  const inc = G.incident; G.incident = function () {
    inc.apply(this, arguments); const R = this.race;
    if (!Save.opt.redflag || this.noCautions || R.redDone || R.red || R.flag !== 'yellow' || R.formation) return;
    const stopped = this.cars.filter((c) => !c.absent && !c.gone && !c.pit && (c.out || (c.dmg >= 50 && (c.stillT || 0) > 0.8)) && Math.abs(c.pj.lat) < Track.HW + 3 && (c.lapNo || 1) >= 1).length;          // accidentées, sur la piste (pas les voitures arrêtées à leur stand ni celles qui freinent derrière)
    const ld = this.order.find((c) => !c.gone && !c.out); if (stopped >= 4 && ld && R.laps - ld.lapNo > 2) this.redFlag();
  };
  const up = G.update; G.update = function (dt) {
    const R = this.race, prev = R.state, cr = this.mode === 'career' && this.career;
    up.call(this, dt);
    if (R.red) { R.redT += dt; for (const c of this.cars) if (!c.gone && !c.out) c.capV = 6; if (R.redT > 2.6) this.redFlagResume(); }
    if (R.state === 'green') { this.trackLimits(dt); this.teamOrders(dt); }
    const p = this.player;
    if (p._orderT > 0) { p._orderT -= dt; const m = p._orderFor; if (m && Track.wrapDelta(m.pj.s, p.pj.s) > 3) { p._orderT = 0; p._orderFor = null; this.toast(T('Merci, consigne respectée'), 1600); } else if (p._orderT <= 0 && cr) { cr.sat = Math.max(0, cr.sat - 6); this.toast(T('Consigne ignorée : ton écurie est mécontente'), 2400); p._orderFor = null; } }
    // départ arrêté avec embrayage (boîte manuelle) : trop de gaz = patinage, pas assez = calage
    if (prev === 'countdown' && R.state === 'green' && Starts.arrested(this.startMode) && Save.opt.clutch && this.profile.opt.gearbox === 1) {
      const th = Input.state.throttle || 0;
      if (th < 0.15) { p.hold = true; p._stallT = 1.6; this.toast(T('Calé ! Redémarrage…'), 1600); }
      else if (th > 0.92) { p._spinT = 1.2; this.toast(T('Trop de gaz : les roues patinent'), 1400); }
      else this.toast(T('Bon départ !'), 1000);
    }
    if (p._stallT > 0) { p._stallT -= dt; if (p._stallT <= 0) p.hold = false; }
    if (p._spinT > 0) { p._spinT -= dt; const k = Math.exp(-1.6 * dt); p.vx *= k; p.vz *= k; }
    this.pitPicker();
  };
  /* qualifications au choix : la grille arrive des formats 1 et 2 par la même fonction */
  /* week-end sprint (carrière) : course courte (35 % de la distance), points ×0,35, la manche n'avance pas */
  const lp = Rules.laps; Rules.laps = function (G2, career) { const l = lp.call(this, G2, career); return career && G2.sprintRun ? Math.max(3, Math.round(l * 0.35)) : l; };
  const rec = Career.record; Career.record = function (d, order, v) {
    if (!Game.sprintRun) return rec.call(this, d, order, v);
    const r = rec.call(this, d, order, Object.assign({}, v, { pts: v.pts * 0.35 })); d.round = Math.max(0, d.round - 1); d.sprintDone = { s: d.season, r: d.round }; r.done = false; r.sprint = true; return r;
  };
  const bg = G.beginRace; G.beginRace = function () {
    const cr = this.mode === 'career' && this.career;
    this.sprintRun = !!(cr && isSprintRound(cr) && !(cr.sprintDone && cr.sprintDone.s === cr.season && cr.sprintDone.r === cr.round));
    return bg.call(this);
  };
  const sr = G.startRace; G.startRace = function (seed) {
    const r = sr.call(this, seed), cr = this.mode === 'career' && this.career;
    if (!cr) this.sprintRun = false;
    if (this.sprintRun) this.flagBanner = { txt: T('COURSE SPRINT'), cls: 'fin', until: this.time + 2.4 };
    // lest des vainqueurs : 10 kg par victoire de la saison (50 kg au plus)
    if (cr && Save.opt.ballast) for (const c of this.cars) { if (c.absent) continue; const w = (cr.table[c.id] && cr.table[c.id].w) || 0, kg = Math.min(50, 10 * w); if (kg) { c.mass += kg; c.inertia = carInertia(c); c.P.accel *= 1 - kg / 2400; } }
    // grille inversée partielle : les 8 premiers de la grille dans l'ordre inverse (sans qualifications)
    if (cr && Save.opt.revgrid && !this.special) { const grid = this.cars.filter((c) => !c.absent).sort((a, b) => a.rank - b.rank), head = grid.slice(0, 8).reverse(); Rules.regrid(this, head.concat(grid.slice(8))); this.gridSlots = this.cars.filter((c) => !c.absent).map((c) => ({ c, s: c.dist, lat: c.pj.lat, k: c.rank })); }
    for (const c of this.cars) { c.limitsN = 0; c.grain = 0; }
    this.race.redDone = false; this.race.red = false;
    return r;
  };
  /* IA adaptative : après chaque course, le niveau des adversaires suit tes résultats */
  const st = G.settle; G.settle = function () {
    st.call(this); const p = this.player, R = this.race;
    if (!Save.opt.aiAdapt || this.special || this.practice || !this.report || this.report.practice) return;
    const n = this.fieldN || 22, rank = p.out ? n : (p.finishPos || p.rank), d = rank <= 3 ? 3 : rank > n * 0.66 ? -3 : 0; if (!d) return;
    if (this.mode === 'career' && this.career) this.career.skill = clamp(this.career.skill + d, 0, 100); else if (Save.quick && Save.quick.last) Save.quick.last.skill = clamp(Save.quick.last.skill + d, 0, 100);
    this.toast(T('IA adaptative : niveau des adversaires {d}', { d: (d > 0 ? '+' : '') + d }), 2200); this.persist(); void R;
  };
  /* erreurs de l'IA : calmes, normales ou chaotiques */
  const ao = G.applyOptions; G.applyOptions = function () { ao.call(this); const k = [0.45, 1, 2.2][Save.opt.chaos == null ? 1 : Save.opt.chaos]; if (Diff.mist != null) Diff.mist *= k; };
  /* gommes choisies en roulant : clic ou touches 1 à 4 */
  document.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('[data-pc]'); if (!b) return; e.preventDefault(); Game.plan.comp = +b.dataset.pc; const el = $('pitPick'); if (el) el._k = null; Game.toast(T('Gommes : {c}', { c: T(COMP[+b.dataset.pc].name) }), 1200); });
  document.addEventListener('keydown', (e) => { const el = $('pitPick'); if (!el || el.hidden) return; const m = /^Digit([1-4])$/.exec(e.code); if (!m) return; const i = +m[1] - 1; if (i >= COMP.length) return; Game.plan.comp = i; el._k = null; Game.toast(T('Gommes : {c}', { c: T(COMP[i].name) }), 1200); });
  const pp = document.createElement('div'); pp.id = 'pitPick'; pp.hidden = true; document.body.appendChild(pp);
}

/* ---------- pneus détaillés (Simulation) : intérieur, milieu, extérieur ; grainage quand on glisse sur des pneus froids ---------- */
{
  const ty = HudX.tyres; HudX.tyres = function (p) {
    const rows = ty(p); if (!Phys.mode) return rows; const lat = clamp((p.aLat || 0) / 25, -1, 1), camber = 4;
    return rows.map(([n, w, t], i) => { const left = i % 2 === 0, sgn = left ? 1 : -1, load = lat * sgn * 6; return [n, w, t, [t + camber + load, t + load * 0.3, t - camber + load * 0.6], p.grain || 0]; });
  };
  const cp = carPerf; carPerf = function (car, out) { const o = cp(car, out); if (car.grain > 0) o.grip *= 1 - 0.05 * car.grain; return o; };
  const st = stepCar; stepCar = function (car, h) {
    st(car, h); if (!Phys.mode || car !== (typeof Game !== 'undefined' && Game.player)) return;
    const comp = COMP[car.comp] || COMP[1], cold = (car.tt || 0) < (comp.topt || 90) - 14, slide = Math.abs(car.vl || 0) > 1.6 || Math.abs(car.aLat || 0) > 18;
    car.grain = clamp((car.grain || 0) + (cold && slide ? 0.05 * h : -0.012 * h), 0, 1);           // le grainage disparaît en roulant proprement
  };
}

/* ---------- QG : week-end sprint ---------- */
{
  const lc = Game.lifeCards; Game.lifeCards = function () {
    const cr = this.career, sp = isSprintRound(cr), done = sp && cr.sprintDone && cr.sprintDone.s === cr.season && cr.sprintDone.r === cr.round;
    return (sp ? '<div class="hcard"><h3>' + T('WEEK-END SPRINT') + '</h3><div class="note">' + T(done ? 'Course sprint courue : place à la course principale.' : 'D\'abord une course sprint (35 % de la distance, points ×0,35), puis la course principale.') + '</div></div>' : '') + lc.call(this);
  };
  const rh = Game.renderHub; Game.renderHub = function () {
    rh.call(this); const cr = this.career; if (!cr || !isSprintRound(cr)) return;
    const done = cr.sprintDone && cr.sprintDone.s === cr.season && cr.sprintDone.r === cr.round; $('hubGo').firstChild.textContent = T(done ? 'COURSE PRINCIPALE' : 'COURSE SPRINT') + ' ';
  };
}

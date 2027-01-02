'use strict';
/* =====================================================================
   9q. RÈGLES ET COURSE (OVALIA 3 · lot 3)
   drapeau rouge · limites de piste · (qualifications au choix : js/15zzy-qualifs.js) ·
   week-end sprint (carrière) · lest des vainqueurs et grille inversée (options) · gommes choisies à l'approche des stands ·
   embrayage au départ arrêté (option, boîte manuelle) · ordres d'équipe · IA adaptative · erreurs de l'IA réglables ·
   pneus détaillés en Simulation (3 zones de température, grainage).
   ===================================================================== */

Object.assign(Game, {
  /* ---------- drapeau rouge : gros accident (4 voitures arrêtées ou plus) ---------- */
  redFlag(rain) {          // rain : averse sur un ovale ou sur la terre (RedFlag.pluie)
    const R = this.race; R.red = true; R.redT = 0; R.redRain = !!rain; if (!rain) R.redDone = true;
    this.flagBanner = { txt: T('DRAPEAU ROUGE'), cls: 'red', until: this.time + 3 };
    this.toast(T(!rain ? 'Course interrompue : la piste est nettoyée, réparations autorisées' : Track.dirt ? 'Averse : la course attend, la terre est retassée' : 'Averse : la course attend, la piste est séchée'), 3400); Sound.horn();
  },
  redFlagResume() {
    if (this.race.redRain) RedFlag.sec();
    if (RedFlag.standing(this)) { RedFlag.grid(this); return; }          // nouveau départ sur la grille (15zzzj-direction.js)
    const R = this.race, run = this.order.filter((c) => !c.gone && !c.out && !c.absent); R.red = false;
    const ld = run[0]; if (!ld) return; const s0 = ld.pj.s, d0 = ld.dist, L = Track.total;
    run.forEach((c, k) => { const s = s0 - 14 * k, late = Math.max(0, Math.floor((d0 - c.dist) / L)); if (c.pit) this.leavePit(c, false); c.place(s, 0); c.dist = d0 - 14 * k - late * L; c.prevS = c.pj.s; c.vx = c.vz = 0; c.stillT = 0; c.resetDamage(); c.capV = 0; });
    FX.clear(); Parts.clear(); PaceCar.spawn(ld); R.cphase = 'pace'; R.clearT = 8; R.flagT = CFG.race.cautionMin - 0.45 * Track.total / CFG.race.paceSpeed;
    this.flagBanner = { txt: T('REPRISE DERRIÈRE LA VOITURE DE SÉCURITÉ'), cls: 'yel', until: this.time + 2.6 }; ChaseCam.snap && ChaseCam.snap();
  },
  /* ---------- limites de piste (circuits routiers) ---------- */
  trackLimits(dt) {          // audit 6 : la même règle pour les adversaires (avant : joueur seulement)
    const R = this.race, o = Save.raceOpt(this), E = Rules.era(this);
    if (!o.limits || (E && !E.limits) || this.noPen || R.state !== 'green' || R.flag === 'yellow' || Track.dirt || (Track.def.apron && !(Track.def.apronOuter > 0))) { for (const c of this.cars) c._offT = 0; return; }          // A38 : aussi sans accotement extérieur, hors ovales
    for (const c of this.cars) {
      if (c.gone || c.out || c.absent || c.pit || c.finished) { c._offT = 0; continue; }
      const off = Math.abs(c.pj.lat) > Track.HW + 1.1 && !Vif.chemin(c.pj.s, c.pj.lat);
      if (off && (c._offT || 0) === 0 && (Math.hypot(c.vx, c.vz) <= 22 || !isFinite(Track.cornerRadius(c.pj.s, 0)))) continue;
      if (off) { c._offT = (c._offT || 0) + dt;
        if (c._offT > 0.3 && !c._lapBad) { c._lapBad = true; c.secOk = false; if (c === this.player) this.toast(T('Limites de piste : ce tour ne comptera pas pour le meilleur tour'), 2200); } }          // A38 : annulation du tour en course, comme en qualifications
      else if (c._offT > 0.3) {
        c._offT = 0; c.limitsN = (c.limitsN || 0) + 1; const bk = Math.floor(Track.wrap(c.pj.s) / 250); c.limitsBk = c.limitsBk || {}; c.limitsBk[bk] = (c.limitsBk[bk] || 0) + 1;          // A38 : compteur par virage
        if (c.limitsN >= 4 || c.limitsBk[bk] >= 3) { c.limitsN = 0; c.limitsBk[bk] = 0; Rules.penalize(this, c, 'limits'); }
        else { if (c.limitsN === 3 && E) Rules.rc(this, 'bw', c); if (c === this.player) this.toast(c.limitsN === 3 ? T('Limites de piste : dernier avertissement, la prochaine sera punie') : T('Limites de piste : avertissement {n}/3', { n: c.limitsN }), 2000); }
      } else c._offT = 0;
    }
  },
  /* ---------- ordres d'équipe (carrière) ---------- */
  teamOrders(dt) {
    const p = this.player, R = this.race, cr = this.mode === 'career' && this.career; this._toT = (this._toT || 0) - dt;
    /* le coéquipier qui te laisse passer s'écarte et lève le pied, 15 s au plus, jusqu'à ce que tu sois devant (avant : il s'écartait
       sans ralentir, et gardait sa place) */
    const y = this._toM; if (y) {
      const ds = Track.wrapDelta(y.pj.s, p.pj.s); y._toY -= dt;
      if (y._toY <= 0 || ds < -2 || ds > 70 || R.flag === 'yellow' || R.state !== 'green' || y.pit || p.pit || y.out || y.gone) { if (y.capV === y._toC) y.capV = 0; y._toC = 0; y.blueT = Math.min(y.blueT || 0, 0.5); this._toM = null; if (ds < -2 && y.ai) y.ai.cool = Math.max(y.ai.cool || 0, 25); }          // la place est à toi : il ne la reprend pas aussitôt
      else if (!y.capV || y.capV === y._toC) { y.capV = y._toC = Math.max(12, 0.82 * Rules.vNeed(y)); y.blueT = 1; }
    }
    if (!cr || !Save.opt.teamOrders || cr.owner || R.state !== 'green' || R.flag === 'yellow' || this._toT > 0) return;
    const mates = this.cars.filter((c) => c !== p && !c.absent && !c.out && !c.gone && c.ai && p.tm >= 0 && c.tm === p.tm); if (!mates.length) return;          // audit 8 (lot A3) : ton coéquipier (un seul : deux pilotes par écurie)
    for (const m of mates) {
      const ds = Track.wrapDelta(m.pj.s, p.pj.s), myRank = Career.rankOf(cr, 0), hisRank = Career.rankOf(cr, m.id), st = Patron.on(cr) ? [3, 1, 0][cr.boss.ord | 0] : Pilote.on(cr) ? Pilote.dcOf(cr).status : 0;          // R5 : statut de 1er ou 2e pilote ; audit 8 (lot G) : la consigne du patron (3 : course libre, 1 : priorité à toi, 0 : au mieux classé des deux)
      if (st === 3) continue;
      if (ds > 4 && ds < 40 && (st === 1 || (st !== 2 && myRank < hisRank) || (st === 2 && myRank < hisRank && m.id !== Pilote.mateOf(cr))) && R.laps - p.lapNo > 2) {          // le coéquipier, devant et moins bien classé au championnat, te laisse passer
        this._toM = m; m._toY = 15; m._toC = 0; m.blueT = 6; m.restartLat = clamp(m.pj.lat + (p.pj.lat >= m.pj.lat ? -3.2 : 3.2), -Track.HW + 1.5, Track.HW - 1.5); this._toT = 25;
        this.toast(T('Ordre d\'équipe : {n} te laisse passer', { n: m.name }), 2600);
        return;
      }
      if (ds < -4 && ds > -40 && st !== 1 && (myRank > hisRank || (st === 2 && m.id === Pilote.mateOf(cr))) && R.laps - p.lapNo > 2) {          // il est mieux classé et juste derrière : on te demande de le laisser passer
        this._toT = 30; p._orderFor = m; p._orderT = 20; this.toast(T('Ordre d\'équipe : laisse passer {n}', { n: m.name }), 3000);
        return;
      }
    }
  }
});
Rules.WHY.limits = 'limites de piste';

/* (qualifications au choix, séance de 3 tours et élimination : remplacées par la séance en direct, js/15zzy-qualifs.js) */

/* ---------- branchements ---------- */
{
  const G = Game;
  /* drapeau rouge : après un gros accident, une fois par course */
  const inc = G.incident; G.incident = function () { inc.apply(this, arguments); this.redCheck(); };
  G.redCheck = function () {          // sans voiture de sécurité (vieilles époques), le drapeau rouge tombe directement
    const R = this.race;
    if (!Save.raceOpt(this).redflag || this.noCautions || R.redDone || R.red || R.state !== 'green' || (R.flag !== 'yellow' && !this.noSC) || R.formation || R.rolling || !Sport.of(this).yellow || Incidents.group(this) === 'local') return;
    const stopped = this.cars.filter((c) => !c.absent && !c.gone && !c.pit && (c.out || (c.dmg >= 50 && (c.stillT || 0) > 0.8)) && Math.abs(c.pj.lat) < Track.HW + 3 && (c.lapNo || 1) >= 1).length;          // accidentées, sur la piste (pas les voitures arrêtées à leur stand ni celles qui freinent derrière)
    const ld = this.order.find((c) => !c.gone && !c.out); if (stopped >= 4 && ld && R.laps - ld.lapNo > 2) this.redFlag();
  };
  /* R8 : appelé par Game.step après le pas de simulation (avant : surcouche de update) ; prev : l'état de la course avant le pas */
  G.rulesPost = function (prev, dt) {
    const R = this.race, cr = this.mode === 'career' && this.career;
    if (R.red) { R.redT += dt; for (const c of this.cars) if (!c.gone && !c.out) c.capV = 6; if (R.redT > (R.redRain ? 9 : RedFlag.standing(this) ? 5 : 2.6)) this.redFlagResume(); }
    RedFlag.pluie(this);
    if (R.state === 'green') { this.trackLimits(dt); this.teamOrders(dt); }
    const p = this.player;
    if (p._orderT > 0) { p._orderT -= dt; const m = p._orderFor;
      if (m && (R.flag === 'yellow' || p.pit || m.pit || m.out || m.gone || Track.wrapDelta(m.pj.s, p.pj.s) < -60)) { p._orderT = 0; p._orderFor = null; }          // il s'arrête, abandonne ou décroche : la consigne tombe
      else if (m && Track.wrapDelta(m.pj.s, p.pj.s) > 1) { p._orderT = 0; p._orderFor = null; this.detail(T('Merci, consigne respectée'), 1600); } else if (p._orderT <= 0 && cr) { const t0 = Compteurs.trust(cr); Compteurs.trustAdd(cr, -4); this.orderLoss = (this.orderLoss || 0) + t0 - Compteurs.trust(cr); this.toast(T('Consigne ignorée : l\'écurie te fait moins confiance'), 2400); p._orderFor = null; } }
    // départ arrêté avec embrayage (boîte manuelle) : trop de gaz = patinage, pas assez = calage
    if (prev === 'countdown' && R.state === 'green' && Starts.arrested(this.startMode) && Save.opt.clutch && this.profile.opt.gearbox === 1) {
      const th = Input.state.throttle || 0;
      if (th < 0.15) { p.hold = true; p._stallT = 1.6; this.toast(T('Calé ! Redémarrage…'), 1600); }
      else if (th > 0.92) { p._spinT = 1.2; this.toast(T('Trop de gaz : les roues patinent'), 1400); }
      else this.toast(T('Bon départ !'), 1000);
    }
    if (p._stallT > 0) { p._stallT -= dt; if (p._stallT <= 0) p.hold = false; }
    for (const c of this.cars) if (c !== p && c._stallT > 0) { c._stallT -= dt; if (c._stallT <= 0) c.hold = false; }          // A20 : redémarrage des IA calées
    if (p._spinT > 0) { p._spinT -= dt; const k = Math.exp(-1.6 * dt); p.vx *= k; p.vz *= k; }
  };
  /* week-end sprint : R4, moteur du week-end (15zze-weekend.js) ; les surcouches Rules.laps, Career.record et beginRace sont retirées */
  G.rulesStart = function () {          // R8 : appelé par Game.startRace
    const cr = this.mode === 'career' && this.career;
    /* lest des vainqueurs : 10 kg par victoire de la saison (50 kg au plus), pour une voiture de 1,5 t ; ramené à la taille des autres. Gardé dans car.lest :
       avant, un passage par les réglages ou le garage avant le départ l'enlevait au joueur, et son poids ne jouait que sur l'accélération */
    for (const c of this.cars) c.lest = c._toC = 0; this._toM = null;
    if (cr && Save.opt.ballast) for (const c of this.cars) { if (c.absent) continue; const w = (cr.table[c.id] && cr.table[c.id].w) || 0, kg = Math.min(50, 10 * w); if (kg) { c.lest = kg; c.mass += kg * clamp(c.mass / CFG.car.mass, 0.05, 2); c.inertia = carInertia(c); } }
    /* volet D : lest de succès tourisme (+30/+20/+10 kg pour le podium de la manche précédente), toujours en tourisme —
       carrière ou championnat sur mesure ; il remplace le lest d'option pour ne pas compter double. Physique : carPerf (05-car.js). */
    if (this.curDisc && this.curDisc.id === 'tour' && !this.special) {
      const src = (cr && cr.ballast) || (this.champRun && typeof champState !== 'undefined' && champState(this.root.meta).run && champState(this.root.meta).run.ballast) || null;
      if (src) { const noms = [];
        for (const c of this.cars) { if (c.absent) continue; const kg = Math.min(60, src[c.id] | 0); if (!kg) continue;
          if (c.lest) c.mass -= c.lest * clamp(c.mass / CFG.car.mass, 0.05, 2);
          c.lest = kg; c.mass += kg * clamp(c.mass / CFG.car.mass, 0.05, 2); c.inertia = carInertia(c); noms.push(c.name + ' +' + kg + ' kg'); }
        if (noms.length) this.detail(T('Lest de succès : {n}', { n: noms.join(' · ') }), 3600); }
    }
    for (const c of this.cars) { c.limitsN = 0; c.grain = 0; }
    this.race.redDone = false; this.race.red = false; this.race.redGrid = false; this.race.tOff = 0; this.rcLog = []; RedFlag.reset(); VscDelta.off(this);
  };
  /* IA adaptative : après chaque course, le niveau des adversaires suit tes résultats */
  G.aiAdapt = function () {          // R8 : appelé par Game.settle
    const p = this.player, R = this.race;
    if (!Save.opt.aiAdapt || this.special || this.netRun || !this.report) return;
    const n = this.fieldN || 22, rank = p.out ? n : (p.finishPos || p.rank), d = rank <= 3 ? 3 : rank > n * 0.66 ? -3 : 0; if (!d) return;
    if (this.mode === 'career' && this.career) this.career.skill = clamp(this.career.skill + d, 0, 100); else if (Save.quick && Save.quick.last) Save.quick.last.skill = clamp(Save.quick.last.skill + d, 0, 100);
    this.detail(T('IA adaptative : niveau des adversaires {d}', { d: (d > 0 ? '+' : '') + d }), 2200); this.persist(); void R;
  };
  /* erreurs de l'IA : calmes, normales ou chaotiques */
  const ao = G.applyOptions; G.applyOptions = function () { ao.call(this); const k = [0.45, 1, 2.2][Save.raceOpt(this).chaos]; if (Diff.mist != null) Diff.mist *= k; };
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

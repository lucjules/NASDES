'use strict';
/* =====================================================================
   9zd. AUDIT JOUEUR · Lot 6 : de vrais modes
   - DERBY (avant : une course de 5 tours où personne ne se touchait) : pas de tours, chacun fonce sur les autres ;
     une voiture à 100 % de dégâts, sur le toit ou immobile trop longtemps est éliminée ; le dernier qui roule gagne,
     ou, au bout de 3 minutes, la voiture la moins abîmée. Le classement montre les dégâts, pas des écarts.
   - DRIFT (avant : 22 voitures en course normale, points des adversaires tirés au hasard à la fin) : 2 voitures (tandem),
     les adversaires glissent vraiment (angle de caisse, fumée) et marquent leurs points en direct, comme toi ;
     le classement affiche les points pendant l'épreuve.
   ===================================================================== */
const DERBY_TIME = 180;
if (typeof DISC !== 'undefined' && DISC.drift) DISC.drift.field = 2;          // le drift se juge à deux (en tandem), pas à 22

{
  const G = Game;
  const isDerby = (g) => !!(g.curDisc && g.curDisc.id === 'derby');
  const jeu = (g) => (g.derby.fun === 2 ? Idees : Arene);          // jeu de l'arène fun : les ballons, ou l'idée de la voiture (15zzzi3-idees.js)
  const isDrift = (g) => !!(g.curDisc && g.curDisc.scoring === 'drift');
  const alive = (c) => !c.absent && !c.gone && !c.out && !c.derbyOut;
  /* course en ligne : chacun décide pour sa voiture (dégâts, points), l'hôte décide de la fin et du classement (15zzv-salon.js) */
  const net = (g) => g.netRun && NetRace.live && !NetRace.ended;

  /* ================= DERBY ================= */
  /* conduite des adversaires : viser une voiture (souvent la plus proche, parfois toi), la percuter, reculer si on est coincé */
  function derbyDrive(car, dt, g) {
    const ai = car.ai, D = ai.derby || (ai.derby = { tgt: null, re: 0, rev: 0, stuck: 0, dir: 1 }), v = Math.hypot(car.vx, car.vz);
    D.re -= dt;
    if (D.re <= 0 || !D.tgt || !alive(D.tgt)) {          // nouvelle cible toutes les 1,5 à 3 s
      let best = null, bs = 1e9; const sn = Math.sin(car.th), cs = Math.cos(car.th);
      for (const o of g.cars) {
        if (o === car || !alive(o) || o.flip) continue;
        const dx = o.x - car.x, dz = o.z - car.z, d = Math.hypot(dx, dz), front = (dx * sn + dz * cs) / Math.max(1, d);
        const sc = d + (1 - front) * 14 - o.dmg * 0.12 - (o === g.player ? 7 * (0.4 + (ai.aggr || 0.5)) : 0) - (o === D.tgt ? 8 : 0);
        if (sc < bs) { bs = sc; best = o; }
      }
      D.tgt = best; D.re = 1.5 + g.rand() * 1.5;
    }
    const o = (g.derby.fun && jeu(g).cible(car, D.tgt)) || D.tgt; if (!o) return;
    const dx = o.x - car.x, dz = o.z - car.z, d = Math.hypot(dx, dz), lead = clamp(d / Math.max(v, 8), 0, 1.1);
    let err = normAngle(Math.atan2(o.x + o.vx * lead - car.x, o.z + o.vz * lead - car.z) - car.th);
    // près d'un mur, on revient vers le milieu de la piste
    const pj = car.pj, edge = Math.abs(pj.lat) - (Track.HW - 1.5);
    if (edge > 0) { const f = {}; Track.frame(pj.s + 14 * D.dir, f); const ec = normAngle(Math.atan2(f.x - car.x, f.z - car.z) - car.th); err = err + (ec - err) * clamp(edge / 2.5, 0, 0.7); }
    if (D.rev > 0) {          // marche arrière : le braquage est inversé
      D.rev -= dt; car.thr = 0; car.brk = 1; car.steer = -D.revSide; return;
    }
    if (Math.abs(err) > 2.2 && v < 7 && d > 6) { D.rev = 1.1; D.revSide = Math.sign(err) || 1; return; }          // cible derrière : on recule en tournant, puis on repart
    car.steer = clamp(err * 1.7, -1, 1); car.thr = Math.abs(err) < 1.1 ? 1 : 0.55; car.brk = 0;
    if (car.thr > 0.5 && v < 4.5) { D.stuck += dt; if (D.stuck > Math.max(1.3, 11 / car.P.accel)) { D.stuck = 0; D.rev = 1.2 + g.rand(); D.revSide = g.rand() < 0.5 ? -1 : 1; } } else D.stuck = Math.max(0, D.stuck - dt);          // collé à une autre, ça pousse sans rien abîmer : on recule pour reprendre de l'élan (une berline lourde met 2 s à s'élancer ; seuil 1,2 m/s avant : tout le plateau finissait en tas, à pousser jusqu'à la fin)
    D.dir = Math.cos(normAngle(Math.atan2(Math.sin(car.th), Math.cos(car.th)) - pj.th)) >= 0 ? 1 : -1;
  }
  const ctl = AI.control; AI.control = function (car, dt, g) {
    ctl(car, dt, g);
    if (!g || !g.derby || (g.derby.fun === 2 && !Idees.arene && !g.derby.done)) return;          // idée aux points sur un circuit : les adversaires roulent normalement
    if (car.dmg >= 100 || car.out || car.derbyOut) { car.thr = 0; car.brk = Math.hypot(car.vx, car.vz) > 0.3 ? 1 : 0; car.steer = 0; return; }          // épave : elle reste là
    if (g.derby.done || (g.race.state !== 'green' && !(net(g) && g.race.state === 'finished')) || car.flip || !car.ai || car.finished) return;
    car.capV = g.derby.fun ? null : 20;          // ~72 km/h : des chocs violents, et un derby qui dure
    derbyDrive(car, dt, g);
  };
  /* derby : la tôle encaisse moins à chaque choc (sinon tout le monde est détruit en 30 s) */
  const DERBY_DMG = 0.42, DERBY_WEAR = 1.2;          // la tôle fatigue après une minute : le derby se finit entre survivants (avant : la moitié du plateau roulait encore à la limite de 3 min, « le dernier qui roule gagne » n'arrivait jamais)
  const hu = G.hurt; G.hurt = function (car, amount) {
    if (car && car.fun) return;          // modes fun : les chocs font rire, ils n'abîment rien
    if (this.derby && (this.derby.done || car.derbyOut)) return;          // derby terminé : les épaves ne bougent plus de classement (ni « ABANDON » après coup)
    if (this.derby) { const a = Array.prototype.slice.call(arguments); a[1] = amount * DERBY_DMG * (1 + DERBY_WEAR * clamp((this.time - this.race.greenTime - 60) / 90, 0, 1)); return hu.apply(this, a); }
    return hu.apply(this, arguments);
  };
  /* élimination, fin du derby, classement */
  const order = (g) => g.cars.filter((c) => !c.absent).sort((a, b) => {
    const la = alive(a), lb = alive(b); if (la !== lb) return la ? -1 : 1;
    if (g.derby && g.derby.fun === 2) return Math.round(b.fpt) - Math.round(a.fpt) || a.idx - b.idx;
    if (g.derby && g.derby.fun) return la ? b.fbl - a.fbl || b.fkl - a.fkl || a.idx - b.idx : (b.elim || 0) - (a.elim || 0);          // ballons à crever (15zzzi2-arene-fun.js)
    if (la) return Math.round(a.dmg) - Math.round(b.dmg) || (net(g) ? NetRace.glob(a.idx) - NetRace.glob(b.idx) : a.dmg - b.dmg);          // survivants : le moins abîmé devant (en ligne, à égalité : le même ordre chez tous)
    return (b.elim || 0) - (a.elim || 0);          // éliminés : le dernier éliminé devant
  });
  function eliminate(g, c, why) {
    c.out = true; c.retired = false; c.elim = ++g.derby.elim; c.derbyWhy = why; c.thr = 0; c.capV = null;
    if (c === g.player) { if (why !== 'quit') g.toast(T(why === 'pop' ? 'Plus de ballon : éliminé !' : why === 'idle' ? 'Éliminé : immobile trop longtemps' : why === 'roof' ? 'Éliminé : sur le toit' : 'Ta voiture est détruite'), 2600); }
    else if (g.cars.filter(alive).length <= 6) g.detail(T('{n} éliminé', { n: c.tag }), 1400);
  }
  /* en ligne, ta voiture est éliminée : ta place est faite, le derby continue pour les autres */
  function netOut(g) {
    const p = g.player; if (p.finished) return; if (!p.elim) eliminate(g, p, p.derbyWhy || 'dmg');
    p.finished = true; p.derbyOut = true; p.out = false; p.retired = false; p.finishPos = g.cars.filter(alive).length + 1; p.finishTime = g.time - g.race.greenTime;
    g.onPlayerFinish();
  }
  /* en ligne, fin du derby : seul l'hôte la prononce, et tout le monde reçoit le même classement */
  function netFinish(g) {
    const p = g.player, was = p.finished, rows = order(g); g.derby.done = true; g.race.finishCount = rows.length;
    rows.forEach((c, i) => { c.finishPos = i + 1; if (!(c.finishTime > 0)) c.finishTime = g.time - g.race.greenTime; if (alive(c)) c.finished = true; });
    p.finished = true; for (const c of g.cars) c.capV = null;
    if (!was) g.onPlayerFinish(); NetRace.hostEnd(g);
  }
  function finish(g) {
    if (net(g)) { netOut(g); return; }
    const Dz = g.derby; if (Dz.done) return; Dz.done = true; const R = g.race, p = g.player, rows = order(g);
    R.finishCount = 0;
    rows.forEach((c, i) => { c.finishPos = i + 1; c.finishTime = g.time - R.greenTime; R.finishCount++; if (!c.out) c.finished = true; });
    p.finished = true; p.finishPos = rows.indexOf(p) + 1; p.derbyOut = p.out; p.out = false; p.retired = false;          // éliminé, on garde sa place (ce n'est pas un abandon)
    for (const c of g.cars) c.capV = null;
    const n = Dz.left = g.cars.filter(alive).length;
    if (Dz.fun) { g.toast(n <= 1 && !p.derbyOut ? T('Dernier en jeu : victoire !') : T('Temps écoulé : tu termines {r}', { r: ord(p.finishPos) }), 3200); g.onPlayerFinish(); return; }
    g.toast(p.finishPos === 1 ? T('Dernier survivant : victoire !') : T('Fin du derby : tu termines {r}', { r: ord(p.finishPos) }) + (n > 1 && !p.derbyOut ? ' · ' + T('temps écoulé') : ''), 3200);
    g.onPlayerFinish();
  }
  G.derbyStep = function () {
    const Dz = this.derby, R = this.race; if (!Dz || Dz.done || (R.state !== 'green' && !(net(this) && R.state === 'finished'))) return;
    const N = net(this), t = this.time - R.greenTime;
    for (const c of this.cars) {
      if (c.absent || c.gone || c.derbyOut) continue;
      if (c.out) { if (!c.elim) eliminate(this, c, c.roof ? 'roof' : 'dmg'); continue; }          // 100 % de dégâts ou sur le toit : la voiture s'arrête d'elle-même
      if (c.net) continue;          // sa voiture est conduite ailleurs : c'est là-bas qu'elle est éliminée
      if (Dz.fun === 2) continue;          // personne n'est éliminé
      if (Dz.fun && !c.fbl) { eliminate(this, c, 'pop'); continue; }
      if (c.dmg >= 100) { eliminate(this, c, 'dmg'); continue; }
      const m = c._idle || (c._idle = { x: c.x, z: c.z, t: t });          // immobile 30 s : éliminé
      if (Math.hypot(c.x - m.x, c.z - m.z) > 4) { m.x = c.x; m.z = c.z; m.t = t; } else if (t - m.t > 30) eliminate(this, c, 'idle');
    }
    const n = this.cars.filter(alive).length;
    if (N) {
      if (this.player.out) netOut(this);
      if (NetRoom.host && (n <= 1 || t >= DERBY_TIME || !NetRace.running(this).length)) netFinish(this);
      return;
    }
    if ((this.player.out && !Duo.racing()) || n <= 1 || t >= (Dz.fun ? jeu(this).TIME : DERBY_TIME)) finish(this);          // à plusieurs sur un écran : le derby continue tant qu'un joueur roule
  };
  /* la voiture du joueur hors d'usage (ou abandon au menu) : c'est une élimination, pas une fin de course sans classement */
  const opo = G.onPlayerOut; G.onPlayerOut = function () {
    const Dz = this.derby, p = this.player;
    if (Dz && !Dz.done && this.race.state === 'green') { if (!p.elim) eliminate(this, p, p.retired ? 'quit' : p.roof ? 'roof' : 'dmg'); finish(this); return; }
    return opo.apply(this, arguments);
  };
  /* pas de tours : la distance ne compte pas pour l'arrivée */
  const pg = G.progress; G.progress = function (c, dt) {
    if (this.derby && !this.derby.done) { const cap = (this.race.laps - 0.5) * Track.total; if (c.dist > cap) c.dist = cap; }
    return pg.call(this, c, dt);
  };
  const ur = G.updateRanking; G.updateRanking = function () {
    if (!this.derby) return ur.call(this);
    const o = this.order; o.length = 0; const rows = this.derby.done ? this.cars.filter((c) => !c.absent).sort((a, b) => a.finishPos - b.finishPos) : order(this);
    for (const c of rows) o.push(c); for (let i = 0; i < o.length; i++) o[i].rank = i + 1;
  };
  /* ================= DRIFT ================= */
  /* points des adversaires : même barème que le joueur (driftStep, 15p-cats2.js), sur leur vrai angle de caisse (slideStep, 05-car.js) */
  function driftAI(c, dt) {
    const v = Math.hypot(c.vx, c.vz), S = c.dS || (c.dS = { pts: 0, combo: 1, t: 0, calm: 0 }), deg = v > 3 ? Math.abs(normAngle(Math.atan2(c.vx, c.vz) - c.th)) * 180 / Math.PI : 0;
    if (deg > 14 && deg < 110 && v > 14 && !c.out && Math.abs(c.pj.lat) <= Track.HW + 1) { S.t += dt; S.calm = 0; if (S.t > 1.5) { S.t = 0; S.combo = Math.min(5, S.combo + 1); } S.pts += dt * Math.min(deg, 60) * v * 0.06 * S.combo; }
    else { S.calm += dt; if (S.calm > 0.7) { S.combo = 1; S.t = 0; } }
    c.driftPts = Math.round(S.pts);
  }
  const drPts = (g, c) => (c === g.player ? Math.round(DriftScore.pts) : c.driftPts || 0);
  /* ================= branchements communs ================= */
  /* R7 : appelés par Game.startRace et Game.tickSystems (avant : surcouches) */
  G.modesStart = function () {
    this.derby = isDerby(this) ? { elim: 0, done: false } : Fun.party() && Fun.C.jeu === 1 ? { elim: 0, done: false, fun: 1 } : Idees.points() ? { elim: 0, done: false, fun: 2 } : null;
    for (const c of this.cars) { c.dS = null; c.driftPts = 0; c.elim = 0; c._idle = null; c.derbyOut = false; if (c.ai) c.ai.derby = null; }
    if (this.derby && !this.derby.fun && (this.mode !== 'career' || this.special)) this.raceHint();
  };
  G.driftTick = function (dt) {
    if (isDrift(this) && (this.race.state === 'green' || this.race.state === 'finished')) for (const c of this.cars) if ((c.ai || Duo.has(c)) && !c.absent && !c.gone && !c.net && !c.finished && c !== this.player) driftAI(c, dt);          // (à l'arrivée, le score ne bouge plus)
  };
  const gt = G.gapText; G.gapText = function (c) {
    if (this.derby && this.derby.fun) return jeu(this).gap(c);
    if (this.derby) return c.out || c.derbyOut ? T(c.derbyWhy === 'idle' ? 'IMMOBILE' : c.derbyWhy === 'quit' ? 'ABANDON' : 'DÉTRUITE') : Math.round(c.dmg) + ' %';
    if (isDrift(this)) return fmtInt(drPts(this, c)) + ' ' + T('pts');
    return gt.call(this, c);
  };
  /* drift : classement aux points pendant l'épreuve (et plus à la distance) */
  const ur2 = G.updateRanking; G.updateRanking = function () {
    ur2.call(this); if (!isDrift(this) || (this.race.state === 'finished' && !net(this))) return;
    const o = this.order; o.sort((a, b) => (a.gone !== b.gone ? (a.gone ? 1 : -1) : drPts(this, b) - drPts(this, a))); for (let i = 0; i < o.length; i++) o[i].rank = i + 1;
  };
  /* drift : à ton arrivée, les adversaires gardent les points marqués (ceux qui n'ont pas fini sont comptés au prorata de leur distance) */
  const pf = G.onPlayerFinish; G.onPlayerFinish = function () {
    const D = this.curDisc, R = this.race;
    if (!D || D.scoring !== 'drift' || this._driftDone) return pf.call(this);
    if (net(this)) {          // en ligne : ton score est fait, l'autre finit son passage ; l'hôte classe à la fin
      this._driftDone = this._driftSkip = true; this.player.driftPts = Math.round(DriftScore.pts); this.toast(T('Score de drift : {p} points', { p: fmtInt(this.player.driftPts) }), 3000);
      try { return pf.call(this); } finally { this._driftSkip = false; }
    }
    this._driftDone = true; const full = R.laps * Track.total;
    const rows = this.cars.filter((c) => !c.absent && !c.gone).map((c) => ({ c, pts: c === this.player ? Math.round(DriftScore.pts) : Math.round((c.driftPts || 0) * (c.finished ? 1 : clamp(full / Math.max(Track.total * 0.5, c.dist || 0), 1, 3))) }));
    rows.sort((a, b) => b.pts - a.pts); R.finishCount = 0;
    rows.forEach((o, i) => { o.c.driftPts = o.pts; o.c.finished = true; o.c.finishPos = i + 1; o.c.finishTime = this.time - R.greenTime; R.finishCount++; });
    this.player.driftPts = rows.find((o) => o.c === this.player).pts;
    const me = rows.findIndex((o) => o.c === this.player) + 1; this.toast(T('Score de drift : {p} points, {r}', { p: fmtInt(this.player.driftPts), r: ord(me) }), 3600);
    this._driftSkip = true;          // l'ancien calcul (points tirés au hasard) est sauté ; avant : la table des disciplines était modifiée le temps
    try { return pf.call(this); } finally { this._driftSkip = false; }          // de l'appel, et le gardien anti-triche (envoi du résultat) y voyait une retouche
  };
  /* derby : l'affichage montre les survivants et le temps restant à la place des tours */
  G.scoreHud = function () {          // refonte R14 : appelé à la fin de Game.updateHud (ancienne surcouche)
    const Dz = this.derby, R = this.race, dr = isDrift(this);
    const set = (id, v) => { const el = $(id); if (el && el._v !== v) { el._v = v; el.textContent = v; } };
    if (Dz || dr) {          // pas d'écarts en secondes : en drift, l'écart en points ; en derby, rien (le classement montre les dégâts)
      const re = $('relative'); if (re) re.style.display = 'none';
      const p = this.player, o = this.order, i = o.indexOf(p), on = dr && R.state === 'green' && !p.finished;
      const ah = on && i > 0 ? o[i - 1] : null, be = on && i >= 0 && i < o.length - 1 ? o[i + 1] : null, me = drPts(this, p);
      set('gapA', ah ? '▲ ' + ah.tag + ' +' + fmtInt(Math.max(0, drPts(this, ah) - me)) + ' ' + T('pts') : '');
      set('gapB', be ? '▼ ' + be.tag + ' −' + fmtInt(Math.max(0, me - drPts(this, be))) + ' ' + T('pts') : '');
    }
    if (!Dz) { if (this._derbyHud) { this._derbyHud = false; for (const id of ['lapLast', 'lapBest']) { const el = $(id); if (el && el.parentNode) el.parentNode.style.display = ''; } } if (dr !== !!this._driftHud) { this._driftHud = dr; for (const id of ['lapLast', 'lapBest']) $(id).parentNode.style.display = dr ? 'none' : ''; } return; }          // drift : des points, pas de temps au tour
    this._derbyHud = true;
    const n = this.cars.filter((c) => !c.absent).length, a = this.cars.filter(alive).length;
    set('lapNo', Dz.fun === 2 ? this.player.rank + ' / ' + n + ' · ' + Idees.gap(this.player) : T(Dz.fun ? 'EN JEU {a}/{b}' : 'SURVIVANTS {a}/{b}', { a, b: n }));
    for (const id of ['lapLast', 'lapBest']) { const el = $(id); if (el && el.parentNode) el.parentNode.style.display = 'none'; }          // pas de temps au tour en derby, même à l'arrivée
    if (R.state === 'green' && !Dz.done) { const left = Math.max(0, (Dz.fun ? jeu(this).TIME : DERBY_TIME) - (this.time - R.greenTime)); set('lapCur', Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0')); }
    if (R.state === 'green' && R.flag !== 'yellow') set('mode', Dz.fun === 2 ? T(Idees.I.n).toUpperCase() : T(Dz.fun ? 'BALLONS' : 'DERBY'));
  };
  /* écran d'arrivée : des points (drift) ou des dégâts (derby) pour tout le monde, pas un temps pour le premier */
  G.scoreRace = function () { return !!this.derby || isDrift(this) || !!(this.qm && this.qm.id === 'elim'); };          // R9 : le classement des résultats montre le score (Game.resTable)
  G.resScore = function () {          // R9 : appelé par Game.drawResults
    const dr = isDrift(this), Dz = this.derby; if (!Dz && !dr) return;
    const o = this.order, p = this.player;
    if (this.derby) { const ti = $('resTitle'); if (ti) ti.textContent = T(p.rank === 1 ? 'VICTOIRE !' : Dz.fun ? 'FIN DE LA PARTIE' : 'FIN DU DERBY'); }
    const sub = $('resSub'); if (!sub) return;
    if (Dz && Dz.fun === 2) { sub.textContent = T('Tu termines {r} sur {n}', { r: ord(p.rank), n: o.length }) + ' · ' + Idees.gap(p); return; }
    if (Dz && Dz.fun) { sub.textContent = T('Tu termines {r} sur {n}', { r: ord(p.rank), n: o.length }) + ' · ' + T('{n} ballon(s) gardé(s), {k} crevé(s)', { n: p.fbl, k: p.fkl }); return; }
    sub.textContent = dr ? T('Tu termines {r} sur {n} · {p} points', { r: ord(p.rank), n: o.length, p: fmtInt(drPts(this, p)) })
      : T('Tu termines {r} sur {n}', { r: ord(p.rank), n: o.length }) + ' · ' + T(p.derbyOut ? (p.derbyWhy === 'idle' ? 'éliminé : immobile' : p.derbyWhy === 'quit' ? 'abandon' : 'éliminé : voiture détruite') : 'encore en piste à la fin') + (p.derbyOut && Dz.left > 1 ? ' · ' + T('{n} voitures roulaient encore, classées selon leurs dégâts', { n: Dz.left }) : '');
  };
  /* derby : le commentateur ne parle pas de drapeau jaune à chaque choc */
  if (typeof Chatter !== 'undefined' && Chatter.impact) { const ci = Chatter.impact; Chatter.impact = function (g) { if (g && g.derby) return; return ci.apply(this, arguments); }; }
  /* derby : pas de voiture de sécurité ni de drapeau jaune pour une épave (c'est le but du jeu) */
  const inc = G.incident; G.incident = function () { if (this.derby) return; return inc.apply(this, arguments); };
  if (typeof Caution !== 'undefined' && Caution.trigger) { const ct = Caution.trigger; Caution.trigger = function (g) { if ((g || Game).derby) return; return ct.apply(this, arguments); }; }
}

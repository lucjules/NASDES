'use strict';
/* =====================================================================
   DIRECTION DE COURSE (docs/DIRECTION-DE-COURSE.md)
   - Règles de l'époque (Rules.era) : en Grand Prix et en stock-car, pénalités, limites de piste, radio et voitures de sécurité suivent l'année choisie.
   - Messages (Rules.rc) : incident noté, enquête, décision, drapeau noir et blanc. Affichés par l'habillage télé (15zzh-tele.js), et
     seulement s'ils touchent le joueur, ses voisins ou les six premiers.
   - Voiture de sécurité virtuelle : en Réaliste, le joueur tient lui-même l'allure, avec un écart à garder positif. Ailleurs, ou en
     pilote automatique, la vitesse est limitée toute seule.
   - Drapeau rouge : tout le monde ralentit, puis se range sur la grille dans l'ordre de la course ; réparations et pneus au choix,
     nouveau départ aux feux. Départs lancés et courses en ligne : reprise derrière la voiture de sécurité (15o-rules2.js).
   ===================================================================== */
Object.assign(Rules, {
  /* règles de l'époque, en Grand Prix seulement ; null ailleurs */
  era(G) { const D = G.curDisc; if (!D || (D.id !== 'gp' && D.id !== 'stock')) return null; const e = Epoques.now(D.id); return e ? e.rules : null; },          // volet D : les règles d'époque stock-car sont branchées (radio 1970, pénalités en positions)
  /* un message de la direction de course ; k : noted, inq, post, none, bw */
  rc(G, k, a, b) { (G.rcLog || (G.rcLog = [])).push({ k, a: a.id, b: b ? b.id : -1, t: G.time }); if (G.rcLog.length > 60) G.rcLog.shift(); },
  /* le message intéresse-t-il le joueur ? lui-même, ses voisins au classement, les six premiers */
  rcNear(G, ids) { const p = G.player; return ids.some((i) => { const c = G.cars[i]; return c && (c === p || c.rank <= 6 || Math.abs(c.rank - p.rank) <= 1); }); },
  RC: { noted: ['INCIDENT NOTÉ', ''], inq: ['ENQUÊTE EN COURS', 'inq'], post: ['ENQUÊTE APRÈS L\'ARRIVÉE', 'inq'], none: ['PAS DE SANCTION', 'ok'], bw: ['DRAPEAU NOIR ET BLANC', 'bw'] },
  /* délai avant la décision : en Grand Prix, une vraie enquête de 10 à 18 s ; ailleurs, tout de suite */
  inqDelay(G, q) { const E = this.era(G); return E && E.pen === 'sec' && q.J.sev ? 10 + (Math.floor(q.vn * 10) % 9) : 0; },          // direction US : décision immédiate, pas d'enquête
  /* une époque sans radio : le panneau des stands, montré à chaque passage sur la ligne */
  board(G) {
    const E = this.era(G), p = G.player, R = G.race, old = !!(G.qm && G.qm.old); if ((!old && (!E || E.radio)) || p.finished || R.state !== 'green') return;
    let el = $('pitBoard'); if (!el) { el = document.createElement('div'); el.id = 'pitBoard'; document.body.appendChild(el); }
    const a = G.order[p.rank - 2], b = G.order[p.rank], v = Track.total / (p.bestLap > 0 ? p.bestLap : lapRace(Track.def, G.curDisc)), left = R.laps - p.lapNo + 1;
    const gap = (c, s) => c && !c.gone && !c.out ? '<span>' + s + Math.min(99, Math.abs(c.dist - p.dist) / v).toFixed(1) + ' <small>' + escH(c.tag || c.name) + '</small></span>' : '';
    el.innerHTML = '<b>P' + p.rank + '</b>' + gap(a, '−') + gap(b, '+') + '<em>' + T(left > 1 ? '{n} tours' : 'Dernier tour', { n: left }) + '</em>';
    el.classList.add('on'); clearTimeout(this._bdT); this._bdT = setTimeout(() => el.classList.remove('on'), 5000);
  }
});

/* ---------- voiture de sécurité virtuelle : l'écart du joueur ---------- */
const VscDelta = {
  on: false, d: 0, t: 0, bad: 0, pen: false,
  free(G) { const p = G.player; return Phys.mode === 1 && !G.noPen && !p.ai && !p._autoOn && !p.pit && !p.out && !p.finished; },
  start(G) { this.on = true; this.d = 0; this.t = 0; this.bad = 0; this.pen = false; if (this.free(G)) G.toast(T('Voiture virtuelle : ralentis et garde l\'écart au-dessus de zéro'), 3000); },
  /* d : retard sur l'allure imposée (négatif : trop vite) ; les virages lents en redonnent. Quatre secondes pour ralentir, puis on compte. */
  tick(G, dt, v) {
    const p = G.player, free = this.free(G); p.capFree = free; if (!free) { this.d = 0; return; }
    this.t += dt; if (this.t < 4) return;
    const ds = Math.max(0, p.vx * Math.sin(p.pj.th) + p.vz * Math.cos(p.pj.th)) * dt;
    this.d = Math.min(3, this.d + dt - ds / v);
    this.bad = this.d < -0.3 ? this.bad + dt : 0;
    if (this.bad > 1 && this.bad - dt <= 1) G.toast(T('Trop vite sous voiture virtuelle : ralentis'), 2200);
    if (this.bad > 6 && !this.pen) { this.pen = true; Rules.penalize(G, p, 'vsc'); }
  },
  /* fin : l'écart doit être positif (à un dixième près) */
  end(G) { const p = G.player; if (this.on && p.capFree && !this.pen && this.d < -0.3) Rules.penalize(G, p, 'vsc'); this.off(G); },
  off(G) { this.on = false; if (G.player) G.player.capFree = false; },
  hud(G) {
    let el = $('vscD'); const on = this.on && G.race.state === 'green' && !Replay.on.v;
    if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'vscD'; document.body.appendChild(el); }
    const free = G.player.capFree, tx = !on ? '' : free ? (this.t < 4 ? T('RALENTIS') : (this.d < 0 ? '−' : '+') + Math.abs(this.d).toFixed(2) + ' s') : T('vitesse limitée');
    if (el._t !== tx) { el._t = tx; el.innerHTML = '<b>VSC</b>' + tx; el.className = !on ? '' : 'on' + (free ? (this.d < 0 ? ' ko' : ' ok') : ''); }
  }
};

/* ---------- drapeau rouge : la grille, les pneus, le nouveau départ ---------- */
const RedFlag = {
  WAIT: 14, pick: null, tl: 0, averse: 0, at: null,
  /* averse sur un ovale ou sur la terre : personne n'y court mouillé. La course attend, la piste est séchée (ou la terre retassée), puis on repart.
     averse : probabilité, posée par startRace ; at : instant de l'averse (s de course), null s'il n'y en a pas. Sans tirage du hasard de la course */
  plan(G) {
    const h = mulberry32((G.seed ^ 0x2a1d5eed) >>> 0); this.at = this.averse > 0 && Save.raceOpt(G).redflag && !G.noCautions && G.race.laps >= 5 && h() < this.averse ? (0.2 + 0.55 * h()) * G.race.laps * lapRace(Track.def, G.curDisc) : null;          // A41 : averse à un moment variable
  },
  pluie(G) {
    const R = G.race, W = Weather; if (this.at == null || R.state !== 'green' || R.rolling || R.red || R.redGrid) return;
    const t = G.time - (R.wxT0 != null ? R.wxT0 : R.greenTime), ld = G.order.find((c) => !c.gone && !c.out);
    if (t < this.at) return; this.at = null; if (!ld || R.laps - ld.lapNo < 2) return;          // plus qu'un tour : on finit
    if (R.flag === 'yellow') { R.flag = 'green'; R.flagT = 0; R.cphase = ''; }
    G.redFlag(true); W.plan.rainAt = 0; W.plan.rainEnd = 1e6; W.plan.peak = 0.8; W.rain = 0.35;
  },
  /* l'averse est passée : les souffleuses ont fait le gros, il reste une piste humide qui finit de sécher
     en roulant (A41 : avant, sèche d'un coup à la reprise). La trajectoire sèche d'abord (Weather.dry). */
  sec() { const W = Weather; W.plan.rainAt = W.plan.rainEnd = -1; W.plan.fc = null; W.rain = 0; W.wet = Math.min(Math.max(W.wet, 0.16), 0.34); W.dry = 0.45; },
  /* nouveau départ arrêté : seulement si la série part arrêtée, hors ligne, sans autre humain sur l'écran */
  standing(G) { return Starts.arrested(G.startMode) && G.startMode !== 'flag' && !G.netRun && !(typeof Duo !== 'undefined' && Duo.on) && G.gridSlots.length > 1; },
  grid(G) {
    const R = G.race, L = Track.total, p = G.player, run = G.order.filter((c) => !c.absent && !c.gone && !c.out), ld = run[0]; if (!ld) return;
    R.red = false; R.redGrid = true;
    R.tOff = (R.tOff || 0) + G.time - R.greenTime; R.wxT = G.time - (R.wxT0 != null ? R.wxT0 : R.greenTime);          // le chrono de la course et la météo s'arrêtent
    for (const c of G.cars) if (c.out && !c.gone && !c.absent) { c.gone = true; c.group.visible = false; G.stats.tows++; }
    Incidents.clear(G); VscDelta.off(G); FX.clear(); Parts.clear(); PaceCar.hide(); PitCrew.clear();
    R.flag = 'green'; R.flagT = 0; R.cphase = ''; R.cwhy = ''; Caution.cap = 0; G.pitReq = false;
    const slots = G.gridSlots.slice().sort((a, b) => a.k - b.k), base = Math.round(ld.dist / L), ld0 = ld.dist;
    run.forEach((c, i) => {
      const g = slots[Math.min(i, slots.length - 1)], late = Math.max(0, Math.floor((ld0 - c.dist) / L));          // les tours de retard restent
      if (c.pit) G.leavePit(c, false); Rules.gbEnd(c);
      c.place(g.s, g.lat); c.gpos = i + 1; c.dist = g.s + (base - late) * L; c.prevS = c.pj.s; c.lapIdx = Math.floor(c.dist / L); c.lapNo = Math.max(1, c.lapIdx + 1); c.lapPart = c.lapIdx >= 0;          // le tour interrompu n'est pas chronométré
      c.secIdx = Math.floor(c.dist * 3 / L); c.secOk = false; c.lapStart = G.time;
      c.stillT = 0; c.capV = 0; c.restartLat = null; c.blueT = 0; c._gx = null; c._jump = false; c._offT = 0; c.resetDamage(); c.gd = c.sf = 0;
      if (c !== p) { const wet = Tyres.best(Weather.lineWet()) != null; const deux = !wet && Tyres.two(G) && c.compsUsed && c.compsUsed.size < 2, k0 = c.comp; if (deux || c.tire > 0.2 || (!Tyres.locked(G) && Tyres.rain(c.comp) !== wet)) { if (!Tyres.locked(G)) c.comp = G.aiComp(); if (deux && c.comp === k0) c.comp = k0 === 1 ? 2 : 1; c.tire = 0; } }          // gratuit sous drapeau rouge : ne compte pas pour les deux gommes
      c.tt = COMP[c.comp].topt - 22;
    });
    R.state = 'grid'; R.t = -this.WAIT; R.goTime = Starts.lightsGo(G);
    G.updateRanking(); this.pick = 'keep'; Flashback.reset(true); if (typeof Chatter !== 'undefined' && Chatter.queue) Chatter.queue.length = 0; ChaseCam.snap && ChaseCam.snap();
    if (p.out || p.gone) R.t = 0; else this.draw(G);
  },
  opts(G) { return (Tyres.locked(G) ? [G.player.comp] : Tyres.list()).filter((k) => !G.tyreSets || Trains.of(G, k).some((s) => !s.on)); },
  draw(G) {
    const R = G.race, p = G.player; let el = $('redPanel'); if (!el) { el = document.createElement('div'); el.id = 'redPanel'; document.body.appendChild(el); el.addEventListener('click', (e) => { const b = e.target.closest('[data-rf]'); if (b) this.act(Game, b.dataset.rf); }); }
    const O = this.opts(G), tile = (k, n, name, sub, i) => '<button type="button" class="ts' + (this.pick === k ? ' on' : '') + '" data-rf="' + k + '" style="--c:' + i.col + '"><kbd>' + n + '</kbd><b>' + i.letter + '</b><span>' + escH(name) + '</span><small>' + sub + '</small></button>';
    const cur = Tyres.info(p.comp);
    el.innerHTML = '<h3>' + T('DRAPEAU ROUGE') + '</h3><p>' + T(R.redRain ? 'L\'averse est passée, la piste finit de sécher. Nouveau départ aux feux, prudence sur les plaques humides.' : 'Course interrompue. Voiture réparée, nouveau départ aux feux.') + ' ' + T('Changement de pneus gratuit ici : il ne compte ni pour l\'arrêt obligatoire ni pour les deux gommes.') + '</p>          // N-A11<p class="ps">' + T('Tu repars P{r}', { r: p.rank }) + ' · ' + T('{n} tours restants', { n: R.laps - p.lapIdx - 1 }) + '</p><div class="sets">'
      + tile('keep', 1, T('Garder'), T('usés à {n} %', { n: Math.round((p.tire || 0) * 100) }), cur)
      + O.map((k, i) => { const I = Tyres.info(k); return tile(String(k), i + 2, T(I.name), Trains.state(G, k) || T('neuf'), I); }).join('')
      + '</div><div class="gb"><div class="btn" role="button" data-rf="go">' + T('REPARTIR') + ' <span id="redT"></span></div></div>';
    el.classList.add('on'); this.tl = -1;
  },
  act(G, k) {
    if (!G.race.redGrid || G.race.t >= 0) return;
    if (k === 'go') { G.race.t = 0; this.close(G); return; }
    this.pick = k; this.draw(G);
  },
  /* fin du choix : les pneus sont montés */
  close(G) {
    const el = $('redPanel'); if (el) el.classList.remove('on'); const p = G.player, k = this.pick; this.pick = null;
    if (k == null || k === 'keep') return; const c = +k;
    p.tire = Trains.mount(G, p, c); p.comp = c; p.tt = COMP[c].topt - 22; p.lastTyreLap = p.lapNo; if (G.plan) G.plan.comp = c;          // changement gratuit sous drapeau rouge : il ne satisfait pas la règle des deux gommes
  },
  tick(G) {
    const R = G.race; if (!R.redGrid) return;
    if (R.state === 'grid' && R.t >= 0 && this.pick != null) this.close(G);
    if (R.state === 'green') { R.redGrid = false; R.wxT0 = G.time - (R.wxT || 0); R.rsT = G.time; return; }
    const n = Math.max(0, Math.ceil(-R.t)), e = $('redT'); if (e && n !== this.tl) { this.tl = n; e.textContent = '(' + n + ')'; }
  },
  reset() { this.pick = null; const el = $('redPanel'); if (el) el.classList.remove('on'); }
};
window.addEventListener('keydown', (e) => {
  const G = Game; if (RedFlag.pick == null || !G.race.redGrid || G.paused) return;
  const m = /^Digit([1-5])$/.exec(e.code), go = e.code === 'Enter'; if (!m && !go) return;
  e.preventDefault(); e.stopImmediatePropagation(); const L = ['keep'].concat(RedFlag.opts(G).map(String)); if (go) RedFlag.act(G, 'go'); else if (L[+m[1] - 1] != null) RedFlag.act(G, L[+m[1] - 1]);
}, true);
Rules.WHY.vsc = 'vitesse sous voiture virtuelle'; Rules.PEN.vsc = 5;

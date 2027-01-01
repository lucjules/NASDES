'use strict';
/* =====================================================================
   9r. MÉCANIQUES DES NOUVELLES CATÉGORIES (OVALIA 3 · lot 4)
   rallycross : surface mixte, tour joker obligatoire (couloir intérieur plus lent) · formule électrique : batterie, récupération
   au freinage, mode attaque (2 fois, touche X ou bouton) · drift : points de glisse (angle × vitesse × enchaînement), classement aux points ·
   derby : dégâts ×2,2, voiture détruite à 100 %, le dernier qui roule gagne · plateau réduit selon la catégorie ·
   écran Course rapide : les catégories fun dans un menu coulissant.
   ===================================================================== */
const DriftScore = { combo: 1, t: 0, calm: 0, pts: 0, tip: false };
/* refonte R14 · budget d'énergie de la formule électrique. Comme en vrai, la batterie ne suffit pas à faire toute la course à fond :
   en Simulation et en Réaliste, il manque 5 % (lever de pied avant les freinages, comme les pilotes de la série) ; en Arcade, il en
   reste 3 %. La consommation d'un tour à fond est calculée sur le profil de vitesse de la ligne (Line.lapTime) : plein gaz en
   accélération et en pointe, entretien en virage, récupération au freinage. La récupération suit la décélération (pédale × force
   des freins) et vaut au plus 1,7 fois la consommation à fond (600 kW contre 350 kW pour la 3e génération) ; elle baisse aux
   faibles vitesses. FE_FIT : ce que consomme vraiment, à fond, une course de l'IA rapporté à ce profil idéal, mesuré par circuit
   et par mode (tools/harness/batterie-fe.js --plein, médiane des voitures arrivées) ; ailleurs, la moyenne du mode.
   Avant : consommation calée sur le temps au tour estimé du circuit et récupération selon le temps passé sur la pédale ; à fond, une
   course n'usait que 26 à 69 % de la batterie (Arcade, Simulation), et 5 % en Réaliste, où les freins, moins forts, restent
   appuyés plus longtemps : personne n'avait jamais à économiser. */
const FE_NEED = [0.97, 1.05, 1.05], FE_RES = 3, FE_REGEN = 1.7;          // FE_RES : l'IA vise d'arriver avec 3 % de réserve (10-ai.js)
const FE_FIT = { city: [1.156, 1.143, 1.056], roads: [1.059, 1.066, 1.072], rovalin: [1.187, 1.037, 0.982], corniche: [1.058, 1.027, 0.971] }, FE_FIT0 = [1.115, 1.068, 1.02];          // remesuré le 26 décembre 2026 : la conduite avait changé depuis, une course à fond demandait 1,2 à 1,6 batterie et 6 à 21 adversaires tombaient en panne
const FE_BREF = 29, feRegen = (dec, v, vm) => FE_REGEN * clamp(dec / FE_BREF, 0, 1) * Math.min(1, 2 * v / vm);          // récupération selon la décélération demandée (pédale × force des freins), pleine à 29 m/s² (les freins de la Simulation)
/* batterie du joueur : budget calculé sur SA voiture, puis FE_ME (par mode). Le budget d'avant était mesuré sur des adversaires, qui lèvent le pied tout
   seuls avant les freinages : un joueur à fond, même avec une voiture neuve de début de carrière, tombait à zéro dans le dernier tour et restait bloqué
   à 55 % de sa vitesse, sans un mot du jeu. FE_USE : ce qu'un joueur à fond, sans jamais lever le pied, consomme par rapport à ce budget (mesuré par
   circuit et par mode, tools/harness/tenir.js --mesure ; ailleurs, FE_USE0). FE_GO : part de la batterie que cette course à fond doit user :
   le trafic fait varier la consommation de 15 % d'une course à l'autre, donc en Arcade FE_USE est le pire cas relevé (on finit en général avec 10 à 25 %) ; en Simulation et en Réaliste c'est tout juste, et l'écran dit quand et où lever le pied.
   FE_LOW : vitesse gardée batterie vide. FE_ATK : ce que le mode attaque consomme en plus (avant : rien, alors que le jeu prévenait du contraire) */
const FE_USE = { city: [0.89, 0.93, 0.78], roads: [0.95, 0.87, 0.81], rovalin: [0.93, 0.98, 0.86], corniche: [0.95, 0.95, 0.96] }, FE_USE0 = [0.94, 0.95, 0.87];
const FE_GO = [0.95, 0.97, 0.97], FE_LOW = 0.8, FE_ATK = 1.1;
function feRate(G, laps, c) {
  c = c || G.cars.find((x) => !x.absent && x !== G.player) || G.player; const mode = Phys.mode | 0, need = c === G.player || !c.ai ? FE_GO[mode] / (FE_USE[Track.id] || FE_USE0)[mode] : FE_NEED[mode], p = carPerf(c), a = (c.P && c.P.aero) || 0;
  const P = { vMax: p.vMax, accel: p.accel, brake: p.brake, grip: (AI.gripOf ? AI.gripOf(c) : p.grip) / (a ? aeroF(a, c.vf || 0) : 1), aero: a }, o = {};
  let use = 0, back = 0;
  if (typeof Line !== 'undefined' && (Line.ensure(), Line.ready) && Line.lapTime(P, 'line', 1, o) > 0 && o.V) {
    const V = o.V, n = V.length, ds = o.ds, vm = P.vMax;
    for (let i = 0; i < n; i++) {
      const v0 = Math.max(1, V[i]), v1 = Math.max(1, V[(i + 1) % n]), v = (v0 + v1) / 2, dt = ds / v;
      if (v1 < v0 - 0.01) back += dt * feRegen((v0 * v0 - v1 * v1) / (2 * ds), v, vm);
      else use += dt * (v1 > v0 + 0.01 || v >= 0.985 * vm ? 1 : 0.55) * (0.35 + 0.65 * v / vm);
    }
  }
  const net = (use - back) * (FE_FIT[Track.id] || FE_FIT0)[Phys.mode | 0];
  return net > 1 ? 100 * need / (Math.max(1, laps) * net) : 100 / Math.max(30, laps * (Track.def.lapEst || 40) * 0.72) * 1.05;          // sans ligne de course (cas limite) : l'ancien calcul
}

Object.assign(Game, {
  funOpen: false,
  /* ---------- tour joker (rallycross) ---------- */
  jokerZone() { const J = Track.def.joker; if (!J) return null; return { s0: Track.sOfU(J.u0), s1: Track.sOfU(J.u1) }; },
  inJoker(c, Z) { const s = Track.wrap(c.pj.s); return s >= Z.s0 && s <= Z.s1 && c.pj.lat > Track.HW + 0.8; },
  jokerStep(dt) {
    const D = this.curDisc, Z = D && D.joker && this.jokerZone(), R = this.race; if (!Z || R.state !== 'green' || this.qm) return;          // élimination, duels : pas de tour joker

    for (const c of this.cars) {
      if (c.gone || c.out || c.absent) continue;
      if (this.inJoker(c, Z)) { const win = c.lapNo < R.laps; if (!c.jokerDone && win) { c.jokerDone = true; if (c === this.player) this.toast(T('Tour joker effectué'), 1500); } else if (!c.jokerDone && c === this.player && !c._jokerWinSaid) { c._jokerWinSaid = true; this.toast(T('Tour joker hors fenêtre : pas au dernier tour'), 2800); } if (R.flag !== 'yellow') c.capV = 21; c._inJ = true; }          // A44 : fenêtre réglementaire
      else if (c._inJ) { c._inJ = false; if (R.flag !== 'yellow') c.capV = 0; }
      if (c.ai && !c.jokerDone && c.lapNo >= c.jokerLap) { const ds = Track.wrapDelta(Z.s0, c.pj.s); if (ds > -5 && ds < 120) c.restartLat = Track.HW + 4.2; else if (Track.wrap(c.pj.s) > Z.s1 && c.restartLat === Track.HW + 4.2) c.restartLat = null; }
      if (c.jokerDone && c.restartLat === Track.HW + 4.2) c.restartLat = null;
      if (c === this.player && !c.jokerDone && !c._jokerSaid && c.lapNo >= Math.max(2, R.laps - 2) && c.lapNo <= R.laps) { c._jokerSaid = true; if (Sport.of(this).laps) Chatter.radio('joker', null, 3); this.toast(T('Tour joker à faire avant l\'arrivée : couloir intérieur balisé'), 3000); }          // rappel (avant : dit une seule fois, sur la grille)
      if (!c.jokerDone && !c._jokerPen && c.dist > (R.laps - 1) * Track.total + Z.s1 + 10) {          // le dernier tour compte encore : on juge après la sortie du couloir ;          // audit 8 (lot E) : plus que ce que le tour joker fait perdre, au moins 10 s (avant : un tour entier)
        c._jokerPen = true; const L = Math.max(0, Z.s1 - Z.s0), vR = Track.total / Math.max(20, lapRace(Track.def, D));
        Rules.penalize(this, c, 'joker', { k: Math.max(10, Math.ceil((L / 21 - L / vR + 5) / 5) * 5), fin: true });
      }
    }
  },
  /* ---------- batterie et mode attaque (formule électrique) ---------- */
  /* refonte R2 · hybride (Grand Prix, Hypercars) : récupération au freinage, déploiement selon le mode (05-car.js, PU) ;
     calibré sur des tours mesurés (≈ 240 à 300 de freinage × vitesse par tour, 24 à 38 s de plein gaz) : le mode équilibré tient la batterie
     à peu près stable sur un tour. Les adversaires suivent la même règle : dépassement à moins d'une seconde derrière une voiture, récupération
     quand la batterie est presque vide. */
  ersStep(dt) {
    const R = this.race, yellow = R.flag === 'yellow';
    for (const c of this.cars) {
      if (c.gone || c.out || c.absent || c.ers == null) continue;
      if (c.ai && !yellow) {
        if (c.ers < 12) c.ersMode = 0; else if (c.ersMode === 0 && c.ers > 45) c.ersMode = 1;
        if (c.ersMode !== 0) c.ersMode = !c.pit && ((c.ers > 30 && c._ahead) || (c.ers > 45 && c.ai.press > 0.6 && c.ai.trait !== 'cal')) ? 2 : 1;
        if (c.lapNo >= R.laps && c.ers > 12 && !c.pit) c.ersMode = 2;          // dernier tour : la batterie ne sert plus à rien après l'arrivée
        // _ahead : voiture suivie de près (aspiration, updateDraft) ; refonte R13 : un poursuivant dans la seconde, on déploie pour se défendre (si la batterie le permet)
      }
      if (c._ersBtn && (c.ers < 10 || c.pit || yellow)) { c._ersBtn = false; c.ersMode = 1; if (c === this.player && c.ers < 10) this.toast(T('Batterie vide : elle se recharge au freinage'), 1600); }          // allumé au bouton : s'éteint tout seul
      const m = c.ersMode == null ? 1 : c.ersMode, v = Math.hypot(c.vx, c.vz);
      const q = c.P.ersK ? 1.35 : 1, gain = q * dt * (c.brk || 0) * v * 0.115 * (m === 0 ? 1.3 : 1), use = yellow || c.pit ? 0 : q * dt * (c.thr || 0) * (m === 0 ? 0 : m === 2 ? 2.6 : 0.95);
      c.ers = clamp(c.ers + gain - use, 0, 100);
    }
    const el = $('feHud'), p = this.player;
    if (el && p.ers != null) { const mono = $('spdBox').classList.contains('mono'), e = Math.round(p.ers), m = T(['RÉCUPÉRATION', 'ÉQUILIBRÉ', 'DÉPASSEMENT'][p.ersMode == null ? 1 : p.ersMode]), txt = (mono ? m : T('Hybride {e} % · {m}', { e, m }))          /* cadran : la charge est l'arc intérieur */ + (this._drsOn && this.curDisc.active ? (mono ? '\n' : ' · ') + T(p.drs ? 'LIGNE DROITE' : 'VIRAGE') : ''); if (el._t !== txt) { el._t = txt; el.firstChild.textContent = txt; el.dataset.l = T('HYBRIDE'); } el.classList.toggle('low', p.ers < 10); el.classList.toggle('atk', p.ersMode === 2); }
  },
  energyStep(dt) {
    const D = this.curDisc, R = this.race; if (!D || (R.state !== 'green' && R.state !== 'qualy')) return;
    if (hasErs(D)) this.ersStep(dt);
    if (!D.energy) return;
    for (const c of this.cars) {
      if (c.gone || c.out || c.absent || c.energy == null || c.finished) continue;          // R14 : la batterie s'arrête à l'arrivée (avant : le tour de décélération la vidait, et la voiture rentrait au ralenti au milieu de celles qui finissaient)
      const v = Math.hypot(c.vx, c.vz), vm = Math.max(1, c.P.vMax), yellow = R.flag === 'yellow';
      const e0 = c.energy; c.energy = clamp(c.energy - dt * c.eRate * ((yellow ? 0.25 : (c.thr || 0) * (0.35 + 0.65 * v / vm) * (c.attackT > 0 ? FE_ATK : 1)) - feRegen((c.brk || 0) * (c.P.brake || FE_BREF), v, vm)), 0, 100);          // R14 : récupération proportionnelle à la consommation (avant : dt × freinage × v × 0,012)
      if (c === this.player) this.feWatch(c, e0, v * dt, yellow);
      if (c.attackT > 0) c.attackT -= dt;
      if (c.ai) {          // l'IA lève le pied si elle consomme trop, et déclenche son mode attaque à mi-course
        /* R14 : quand lever le pied avant les freinages ne suffit pas (circuit sans gros freinage, comme le rovalin : rien à y gagner),
           l'IA vise une vitesse de pointe plus basse, 15 % de moins à 4 points de retard, 25 % à 8 points, et dose l'accélérateur pour la tenir
           (10-ai.js, eCap). Avant : un bridage de la vitesse (capV) à 8 points de retard ; l'IA restait pied au plancher contre le
           bridage, consommait presque autant, plus longtemps, et ce calcul effaçait à chaque image les autres bridages (zones jaunes) */
        const d = 100 * clamp(1 - c.dist / Math.max(1, R.laps * Track.total), 0, 1) + FE_RES - c.energy, k = yellow ? 0 : clamp(d / 4, 0, 1); c.eCap = k > 0 ? vm * (1 - 0.15 * k - 0.1 * clamp((d - 4) / 4, 0, 1)) : 0;
        if (R.state === 'green' && !yellow && c.attacks > 0 && (c.lapNo >= c.attackLap || R.laps - c.lapNo <= c.attacks * 2) && !(c.attackT > 0) && this.atkZone(c)) { c.attacks--; c.attackT = c.atkDur || 45; c.attackLap = c.lapNo + 2; }          // les IA utilisent toutes leurs activations avant l'arrivée          // A43 : les IA activent aussi dans la zone
      }
      if (c.ai && c.attacks > 0 && (c.lapNo >= c.attackLap || R.laps - c.lapNo <= c.attacks * 2) && !(c.attackT > 0)) { const s = Track.wrap(c.pj.s); if (s > Track.total * 0.4 && s < Track.total * 0.68) c.restartLat = Track.HW * 0.62; else if (c.restartLat === Track.HW * 0.62) c.restartLat = null; }
      if (c.energy <= 0 && !yellow) { c.capV = vm * FE_LOW; if (!c.eOut && c === this.player) this.toast(T('Batterie vide : elle se recharge au freinage'), 2600); c.eOut = true; } else if (c.eOut && c.energy > 1) { c.eOut = false; if (c.capV === vm * FE_LOW) c.capV = 0; }          // batterie vide : la voiture se traîne (la récupération peut la relancer)
    }
    { const p = this.player; if (R.state === 'green' && p.atkNeed && p.attacks > 0 && !(p.attackT > 0)) {
      if (R.laps - p.lapNo <= 1 && !p._atkSaid) { p._atkSaid = true; this.toast(T('Dernier tour : il te reste {a} mode(s) attaque obligatoire(s), sinon pénalité de temps !', { a: p.attacks }), 4200); }
      else if (p.lapNo > 1 && this.atkZone(p) && (!this._atkZoneT || this.time - this._atkZoneT > 25)) { this._atkZoneT = this.time; this.toast(T('Zone d\'activation : touche le bouton MODE ATTAQUE ({a} restant(s), {s} s)', { a: p.attacks, s: p.atkDur || 45 }), 3200); } } }
    const el = $('feHud'), p = this.player; if (el && p.energy != null) {
      const m = this.feLeft(p), dv = m == null ? null : Math.round(m);          // ce qu'il restera (ou manquera) à l'arrivée à ce rythme
      const txt = ($('spdBox').classList.contains('mono') ? Math.round(p.energy) + ' %' : D.atk === false ? T('Batterie {e} %', { e: Math.round(p.energy) }) : T('Batterie {e} % · attaques {a}', { e: Math.round(p.energy), a: p.attacks })) + (dv != null ? ' · ' + T('à la fin {d} %', { d: (dv < 0 ? '−' : '+') + Math.abs(dv) }) : '') + (p.attackT > 0 ? ' · ' + T('MODE ATTAQUE {s} s', { s: Math.ceil(p.attackT) }) : ''); if (el._t !== txt) { el._t = txt; el.firstChild.textContent = txt; el.dataset.l = T('BATTERIE') + (D.atk === false ? '' : ' · ' + T('ATTAQUES {a}', { a: p.attacks })); } el.classList.toggle('low', p.energy < 15); el.classList.toggle('atk', p.attackT > 0); }
  },
  /* ce que le joueur consomme par mètre, hors mode attaque et hors drapeau jaune ; prévision à l'arrivée ; quand il manquera de la batterie, l'ingénieur prévient et
     l'écran dit où lever le pied (updateHud) jusqu'à ce qu'il y ait de nouveau de la marge */
  feWatch(c, e0, d, yellow) {
    if (!yellow && !(c.attackT > 0) && !c.pit) { c.feU += e0 - c.energy; c.feD += d; }
    const m = this.feLeft(c); if (m == null || c.ai) { c.feLift = false; return; }
    c.feLift = c.feLift ? m < 3 : m < 1;
  },
  feLeft(c) { return c.feD > Track.total ? c.energy - c.feU / c.feD * Math.max(0, this.race.laps * Track.total - c.dist) : null; },
  atkZone(c) { const s = Track.wrap(c.pj.s), L = Track.total; return s > L * 0.52 && s < L * 0.68 && Math.abs(c.pj.lat) > Track.HW * 0.42; },          // A43 : zone d'activation hors trajectoire, à mi-circuit
  attack() {
    const p = this.player, D = this.curDisc; if (!D || !D.energy || this.race.state !== 'green' || !(p.attacks > 0) || p.attackT > 0) return;
    if (!this.atkZone(p)) { this.toast(T('Mode attaque : passe hors trajectoire dans la zone d\'activation, à mi-circuit'), 2800); return; }
    p.attacks--; p.attackT = p.atkDur || 45; this.flagBanner = { txt: T('MODE ATTAQUE'), cls: 'blue', until: this.time + 1.6 }; this.toast(p.attacks > 0 ? T('Mode attaque {s} s · encore {a} activation(s) obligatoire(s)', { s: p.atkDur || 45, a: p.attacks }) : T('Mode attaque {s} s · activations terminées', { s: p.atkDur || 45 }), 3000);
  },
  /* ---------- points de drift ---------- */
  driftStep(dt) {
    const D = this.curDisc, R = this.race, p = this.player; if (!D || D.scoring !== 'drift' || R.state !== 'green' || p.out || p.finished) return;
    const v = Math.hypot(p.vx, p.vz), ang = v > 3 ? Math.abs(normAngle(Math.atan2(p.vx, p.vz) - p.th)) : 0, deg = ang * 180 / Math.PI, S = DriftScore;
    const off = Math.abs(p.pj.lat) > Track.HW + 1 || p.impact > 2;
    if (deg > 14 && deg < 110 && v > 14 && !off) { S.t += dt; S.calm = 0; if (S.t > 1.5) { S.t = 0; S.combo = Math.min(5, S.combo + 1); } S.pts += dt * Math.min(deg, 60) * v * 0.06 * S.combo; }
    else { S.calm += dt; if (S.calm > 0.7 || off) { S.combo = 1; S.t = 0; } }
    if (p.sd) S.tip = true; else if (!S.tip && !p.ai && this.time - R.greenTime > 9) { S.tip = true; this.toast(T('Drift : volant + frein pour partir en travers, puis gaz. Contre-braque pour changer de côté'), 4200); }          // une seule fois, et seulement si le joueur n'a pas encore dérapé
    p.driftPts = Math.round(S.pts);
    const el = $('driftHud'); if (el) { const txt = T('DRIFT {p}', { p: fmtInt(p.driftPts) }) + (S.combo > 1 ? ' ×' + S.combo : ''); if (el._t !== txt) { el._t = txt; el.textContent = txt; } el.classList.toggle('hot', deg > 14 && v > 14 && !off); }
  },
  /* ---------- derby : voitures détruites, le dernier qui roule gagne ---------- */
  derbyStep() {
    const D = this.curDisc, R = this.race; if (!D || D.id !== 'derby' || R.state !== 'green') return;          // (dmgK seul ne suffit pas : les karts ont aussi des dégâts réduits)
    let alive = 0, last = null;
    for (const c of this.cars) { if (c.absent || c.gone) continue; if (!c.out && c.dmg >= 100) { c.out = true; c.retired = true; c.elim = ++this._elim; if (c === this.player) { this.toast(T('Ta voiture est détruite'), 2400); this.retirePlayer(); return; } else this.toast(T('{n} est détruite', { n: c.name }), 1400); } if (!c.out) { alive++; last = c; } }
    if (alive === 1 && last === this.player && !last.finished) { last.finished = true; last.finishPos = ++R.finishCount; last.finishTime = this.time - R.greenTime; this.toast(T('Dernier survivant : victoire !'), 2600); this.onPlayerFinish(); }
  }
});

/* ---------- branchements ---------- */
{
  const G = Game;
  /* limite de plateau de la catégorie (D.field) : appliquée par Rules.fieldSize, que Rules.setupField utilise (audit 8, lot A3 : plus de surcouche ici) */
  G.catsStart = function () {          // refonte R14 : appelé par Game.startRace (ancienne surcouche)
    const D = this.curDisc || DISC.stock, R = this.race; this._elim = 0;
    const eRate = D.energy ? feRate(this, R.laps) : 0;          // R14 : budget d'énergie calculé sur le circuit (voir feRate)
    for (const c of this.cars) {
      c.jokerDone = false; c._jokerPen = false; c._jokerSaid = false; c._inJ = false; c.jokerLap = 2 + Math.floor(this.rand() * Math.max(1, R.laps - 3)); if (R.laps > 3) c.jokerLap = Math.min(c.jokerLap, R.laps - 1);
      c.energy = D.energy ? 100 : null; c.ers = hasErs(D) ? 80 : null; c.ersMode = 1; c.eng = 1; c.mix = 1; c.eRate = D.energy && c === this.player ? feRate(this, R.laps, c) : eRate; c.feU = c.feD = 0; c.feLift = false; c.eCap = 0; c.eOut = false; c.attacks = 0; c.attackT = 0; c.atkDur = 45; c.atkNeed = false; c._atkPen = false; c._atkSaid = false;
      if (D.energy && D.atk !== false) { const plan = [[2, 45], [1, 90], [3, 30], [2, 45]][this.netRun && this._feAtk != null ? this._feAtk : (Save.opt.feAtk | 0)] || [2, 45];
        c.attacks = R.laps >= 4 ? plan[0] : 1; c.atkDur = R.laps >= 4 ? plan[1] : Math.min(plan[1], 30); c.atkNeed = (this.netRun && this._feAtk != null ? this._feAtk : (Save.opt.feAtk | 0)) !== 3; }          // volet E : durée au choix, obligatoire sauf réglage « Libre » ; course très courte : une activation courte
      c.attackLap = Math.max(2, Math.round(R.laps * (0.25 + 0.35 * this.rand())));
      c.driftPts = 0; c.elim = 0; if (D.dmgK && c.P) c.P.armor = (c.P.armor || 1) * D.dmgK;
    }
    Object.assign(DriftScore, { combo: 1, t: 0, calm: 0, pts: 0, tip: false });
    if (D.scoring === 'drift') { let k = 0; for (const c of this.cars) { if (!c.absent || k >= 14) continue; c.gone = true; c.group.visible = true; c.place(-30 - 9 * k, (k % 2 ? 1 : -1) * (Track.HW + 7)); c.vx = c.vz = 0; k++; } }          // drift : le tableau attend en file, on n'est plus seuls au monde
    const fe = $('feHud'), dh = $('driftHud'); if (fe) { fe.hidden = !D.energy && !hasErs(D); fe.classList.toggle('hyb', !D.energy || D.atk === false); fe._t = ''; } if (dh) dh.hidden = D.scoring !== 'drift';
    if (D.joker && (this.mode !== 'career' || this.special)) this.raceHint();          // en carrière, au départ de la course (Game.beginRace) : ici, c'est aussi l'arrivée au QG
  };
  /* la règle à connaître avant de partir, en une phrase */
  G.raceHint = function () {
    if (this.curDisc.joker && this.player) this.toast(T('Rallycross : prends une fois le tour joker (couloir intérieur balisé)'), 3400);
    else if (this.curDisc.id === 'derby') this.toast(T('Derby : percute les autres ! Le dernier qui roule gagne (3 min au plus)'), 3800);
  };
  G.catsStep = function (dt) { this.jokerStep(dt); this.energyStep(dt); this.driftStep(dt); this.derbyStep(); };          // refonte R14 : appelé par Game.step (ancienne surcouche)
  /* mode attaque : un peu plus de puissance pendant 45 s */
  const cp = carPerf; carPerf = function (car, out) { const o = cp(car, out); if (car.attackT > 0) { o.vMax *= 1.06; o.accel *= 1.08; } if (Track.def && Track.def.mixed && car.pj && Track.dirtAt(car.pj.s)) { o.grip *= 0.76 * ((Game.curDisc && Game.curDisc.k.dirt) || 1); o.brake *= 0.85; } return o; };
  /* drift : classement aux points quand tu passes la ligne d'arrivée */
  const pf = G.onPlayerFinish; G.onPlayerFinish = function () {
    const D = this.curDisc, R = this.race;
    if (D && D.scoring === 'drift' && !this._driftSkip) {          // _driftSkip : nouveau calcul fait (15zd-modes.js)
      const rng = mulberry32((this.seed || 1) ^ 0xd21f7), rows = this.cars.filter((c) => !c.absent && !c.gone).map((c) => ({ c, pts: c === this.player ? (c.driftPts || 0) : Math.round(R.laps * Track.total * (0.35 + 0.5 * (c.ai ? c.ai.skill : 0.6)) * (0.75 + 0.5 * rng()) * 0.55) }));
      rows.sort((a, b) => b.pts - a.pts); R.finishCount = 0;
      rows.forEach((o, i) => { o.c.driftPts = o.pts; o.c.finished = true; o.c.finishPos = i + 1; o.c.finishTime = this.time - R.greenTime; R.finishCount++; });
      const me = rows.findIndex((o) => o.c === this.player) + 1; this.toast(T('Score de drift : {p} points, {r}', { p: fmtInt(this.player.driftPts), r: ord(me) }), 3600);
    }
    return pf.call(this);
  };
  /* mode attaque : touche « boost » (X par défaut, réassignable, bouton X de la manette : Game.boost, 15n-race.js ; audit 8, lot D) */
  const fe = document.createElement('div'); fe.id = 'feHud'; fe.hidden = true; fe.innerHTML = '<span></span><button type="button" data-atk="1">' + T('ATTAQUE') + '</button>'; document.body.appendChild(fe);
  fe.querySelector('button').addEventListener('pointerdown', (e) => { e.preventDefault(); Game.attack(); });
  const dh = document.createElement('div'); dh.id = 'driftHud'; dh.hidden = true; document.body.appendChild(dh);
  /* écran Course rapide : catégories fun dans un menu coulissant */
  G.qCats = function (q) {
    const all = this.quickOpen && (this.qmTab() || this.qTab === 'tt') ? CATEGORIES.filter((k) => this.qmCat(k)) : CATEGORIES, fun = all.filter((k) => k.fun);          // élimination, duels : sans derby ni drift
    let h = all.filter((k) => !k.fun).map((k) => {
      const ok = true, play = catFree(k), tip = !play ? T('Arrive avec le nouveau contenu') : T(k.desc);
      return '<div class="qcat' + (q.cat === k.id ? ' on' : '') + (play ? '' : ' off') + '"' + (play ? ' data-q="cat:' + k.id + '" role="button"' : ' aria-disabled="true"') + ' title="' + escH(tip) + '">' + catLogo(k.id, 'sm') + (ok ? '' : ICON.lock) + escH(T(k.name)) + '</div>';
    }).join('');
    const onFun = fun.some((k) => k.id === q.cat);
    h += '<div class="qcat funbtn' + (onFun ? ' on' : '') + '" data-q="funmenu:1" role="button" aria-expanded="' + (this.funOpen ? 'true' : 'false') + '">' + T('Catégories fun') + ' ▸</div>';
    h += '<div class="fundrawer' + (this.funOpen ? ' open' : '') + '" aria-hidden="' + (this.funOpen ? 'false' : 'true') + '"><div class="fdh"><b>' + T('Catégories fun') + '</b><span class="chip" data-q="funmenu:0" role="button">' + T('Fermer') + '</span></div>' +
      fun.map((k) => '<div class="qcat' + (q.cat === k.id ? ' on' : '') + '" data-q="cat:' + k.id + '" role="button"><b>' + catLogo(k.id, 'sm') + escH(T(k.name)) + '</b><small>' + escH(T(k.desc)) + '</small></div>').join('') + '</div>';
    return h;
  };
  const qa = G.quickAct; G.quickAct = function (a, el) {
    if (a === 'funmenu:1' || a === 'funmenu:0') { this.funOpen = a.endsWith('1'); this.renderQuick(); return; }
    if (/^cat:/.test(a) && this.funOpen) this.funOpen = false;
    return qa.call(this, a, el);
  };
}

'use strict';
/* =====================================================================
   9r. MÉCANIQUES DES NOUVELLES CATÉGORIES (OVALIA 3 · lot 4)
   rallycross : surface mixte, tour joker obligatoire (couloir intérieur plus lent) · formule électrique : batterie, récupération
   au freinage, mode attaque (2 fois, touche X ou bouton) · drift : points de glisse (angle × vitesse × enchaînement), classement aux points ·
   derby : dégâts ×2,2, voiture détruite à 100 %, le dernier qui roule gagne · plateau réduit selon la catégorie ·
   écran Course rapide : les catégories fun dans un menu coulissant.
   ===================================================================== */
const DriftScore = { combo: 1, t: 0, calm: 0, pts: 0 };

Object.assign(Game, {
  funOpen: false,
  /* ---------- tour joker (rallycross) ---------- */
  jokerZone() { const J = Track.def.joker; if (!J) return null; return { s0: J.u0 * Track.total, s1: J.u1 * Track.total }; },
  inJoker(c, Z) { const s = Track.wrap(c.pj.s); return s >= Z.s0 && s <= Z.s1 && c.pj.lat > Track.HW + 0.8; },
  jokerStep(dt) {
    const D = this.curDisc, Z = D && D.joker && this.jokerZone(), R = this.race; if (!Z || R.state !== 'green') return;
    for (const c of this.cars) {
      if (c.gone || c.out || c.absent) continue;
      if (this.inJoker(c, Z)) { if (!c.jokerDone) { c.jokerDone = true; if (c === this.player) this.toast(T('Tour joker effectué'), 1500); } if (R.flag !== 'yellow') c.capV = 21; c._inJ = true; }
      else if (c._inJ) { c._inJ = false; if (R.flag !== 'yellow') c.capV = 0; }
      if (c.ai && !c.jokerDone && c.lapNo >= c.jokerLap) { const ds = Track.wrapDelta(Z.s0, c.pj.s); if (ds > -5 && ds < 120) c.restartLat = Track.HW + 4.2; else if (Track.wrap(c.pj.s) > Z.s1 && c.restartLat === Track.HW + 4.2) c.restartLat = null; }
      if (c.jokerDone && c.restartLat === Track.HW + 4.2) c.restartLat = null;
      if (!c.jokerDone && !c._jokerPen && c.lapNo >= R.laps && !this.noPen) { c._jokerPen = true; c.dist -= Track.total; if (c === this.player) { this.flagBanner = { txt: 'PÉNALITÉ', cls: 'red', until: this.time + 2.2 }; this.toast(T('Tour joker oublié : un tour de pénalité'), 3200); } }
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
        if (c.ersMode !== 0) c.ersMode = !c.pit && ((c.ers > 30 && c._ahead) || (c.ers > 45 && c.ai.press > 0.6 && c.ai.trait !== 'cal')) ? 2 : 1;          // _ahead : voiture suivie de près (aspiration, updateDraft) ; refonte R13 : un poursuivant dans la seconde, on déploie pour se défendre (si la batterie le permet)
      }
      const m = c.ersMode == null ? 1 : c.ersMode, v = Math.hypot(c.vx, c.vz);
      const gain = dt * (c.brk || 0) * v * 0.115 * (m === 0 ? 1.3 : 1), use = yellow || c.pit ? 0 : dt * (c.thr || 0) * (m === 0 ? 0 : m === 2 ? 2.6 : 0.95);
      c.ers = clamp(c.ers + gain - use, 0, 100);
    }
    const el = $('feHud'), p = this.player;
    if (el && p.ers != null) { const txt = T('Hybride {e} % · {m}', { e: Math.round(p.ers), m: T(['RÉCUPÉRATION', 'ÉQUILIBRÉ', 'DÉPASSEMENT'][p.ersMode == null ? 1 : p.ersMode]) }); if (el._t !== txt) { el._t = txt; el.firstChild.textContent = txt; } el.classList.toggle('low', p.ers < 10); el.classList.toggle('atk', p.ersMode === 2); }
  },
  energyStep(dt) {
    const D = this.curDisc, R = this.race; if (!D || R.state !== 'green') return;
    if (HYBRID.has(D.id)) this.ersStep(dt);
    if (!D.energy) return;
    for (const c of this.cars) {
      if (c.gone || c.out || c.absent || c.energy == null) continue;
      const v = Math.hypot(c.vx, c.vz), vm = Math.max(1, c.P.vMax), yellow = R.flag === 'yellow';
      c.energy = clamp(c.energy - dt * c.eRate * (yellow ? 0.25 : (c.thr || 0) * (0.35 + 0.65 * v / vm)) + dt * (c.brk || 0) * v * 0.012, 0, 100);
      if (c.attackT > 0) c.attackT -= dt;
      if (c.ai && !yellow) {          // l'IA lève le pied si elle consomme trop, et déclenche son mode attaque à mi-course
        const need = 100 * clamp(1 - c.dist / Math.max(1, R.laps * Track.total), 0, 1); c.capV = c.energy < need - 8 ? vm * 0.93 : 0;          // refonte R13 : d'abord lever le pied avant les freinages (10-ai.js, même plan : la distance parcourue) ; ce plafond ne sert plus qu'en dernier recours, 8 points sous le plan (avant : plan au tour entier, d'où un plafond dès le début de chaque tour)
        if (c.attacks > 0 && c.lapNo >= c.attackLap && !(c.attackT > 0)) { c.attacks--; c.attackT = 45; c.attackLap = c.lapNo + 3; }
      }
      if (c.energy <= 0 && !yellow) c.capV = vm * 0.55;
    }
    const el = $('feHud'), p = this.player; if (el && p.energy != null) { const txt = T('Batterie {e} % · attaques {a}', { e: Math.round(p.energy), a: p.attacks }) + (p.attackT > 0 ? ' · ' + T('MODE ATTAQUE {s} s', { s: Math.ceil(p.attackT) }) : ''); if (el._t !== txt) { el._t = txt; el.firstChild.textContent = txt; } el.classList.toggle('low', p.energy < 15); el.classList.toggle('atk', p.attackT > 0); }
  },
  attack() {
    const p = this.player, D = this.curDisc; if (!D || !D.energy || this.race.state !== 'green' || !(p.attacks > 0) || p.attackT > 0) return;
    p.attacks--; p.attackT = 45; this.flagBanner = { txt: T('MODE ATTAQUE'), cls: 'blue', until: this.time + 1.6 };
  },
  /* ---------- points de drift ---------- */
  driftStep(dt) {
    const D = this.curDisc, R = this.race, p = this.player; if (!D || D.scoring !== 'drift' || R.state !== 'green' || p.out) return;
    const v = Math.hypot(p.vx, p.vz), ang = v > 3 ? Math.abs(normAngle(Math.atan2(p.vx, p.vz) - p.th)) : 0, deg = ang * 180 / Math.PI, S = DriftScore;
    const off = Math.abs(p.pj.lat) > Track.HW + 1 || p.impact > 2;
    if (deg > 14 && deg < 110 && v > 14 && !off) { S.t += dt; S.calm = 0; if (S.t > 1.5) { S.t = 0; S.combo = Math.min(5, S.combo + 1); } S.pts += dt * Math.min(deg, 60) * v * 0.06 * S.combo; }
    else { S.calm += dt; if (S.calm > 0.7 || off) { S.combo = 1; S.t = 0; } }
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
  const sf = Rules.setupField; Rules.setupField = function (G2) {
    sf.call(this, G2); const D = G2.curDisc; if (!D || !D.field || (G2.special && G2.special.id !== 'cup')) return;
    let n = 0; for (const c of G2.cars) { if (c.absent) continue; n++; if (n > D.field && c !== G2.player) { c.absent = true; c.gone = true; c.out = true; c.group.visible = false; c.pit = null; } }
    G2.fieldN = Math.min(G2.fieldN, D.field);
  };
  const sr = G.startRace; G.startRace = function (seed) {
    const r = sr.call(this, seed), D = this.curDisc || DISC.stock, R = this.race; this._elim = 0;
    for (const c of this.cars) {
      c.jokerDone = false; c._jokerPen = false; c._inJ = false; c.jokerLap = 2 + Math.floor(this.rand() * Math.max(1, R.laps - 3));
      c.energy = D.energy ? 100 : null; c.ers = HYBRID.has(D.id) ? 80 : null; c.ersMode = 1; c.eng = 1; c.mix = 1; c.eRate = D.energy ? 100 / Math.max(30, R.laps * (Track.def.lapEst || 40) * 0.72) * 1.05 : 0; c.attacks = D.energy ? 2 : 0; c.attackT = 0; c.attackLap = Math.max(2, Math.round(R.laps * (0.3 + 0.4 * this.rand())));
      c.driftPts = 0; c.elim = 0; if (D.dmgK && c.P) c.P.armor = (c.P.armor || 1) * D.dmgK;
    }
    Object.assign(DriftScore, { combo: 1, t: 0, calm: 0, pts: 0 });
    const fe = $('feHud'), dh = $('driftHud'); if (fe) { fe.hidden = !D.energy && !HYBRID.has(D.id); fe.classList.toggle('hyb', !D.energy); fe._t = ''; } if (dh) dh.hidden = D.scoring !== 'drift';
    if (D.joker && this.player) this.toast(T('Rallycross : prends une fois le tour joker (couloir intérieur balisé)'), 3400);
    return r;
  };
  const up = G.step; G.step = function (dt) { up.call(this, dt); this.jokerStep(dt); this.energyStep(dt); this.driftStep(dt); this.derbyStep(); };
  /* mode attaque : un peu plus de puissance pendant 45 s */
  const cp = carPerf; carPerf = function (car, out) { const o = cp(car, out); if (car.attackT > 0) { o.vMax *= 1.06; o.accel *= 1.08; } if (Track.def && Track.def.mixed && car.pj && Track.dirtAt(car.pj.s)) { o.grip *= 0.76 * ((Game.curDisc && Game.curDisc.k.dirt) || 1); o.brake *= 0.85; } return o; };
  /* drift : classement aux points quand tu passes la ligne d'arrivée */
  const pf = G.onPlayerFinish; G.onPlayerFinish = function () {
    const D = this.curDisc, R = this.race;
    if (D && D.scoring === 'drift') {
      const rng = mulberry32((this.seed || 1) ^ 0xd21f7), rows = this.cars.filter((c) => !c.absent && !c.gone).map((c) => ({ c, pts: c === this.player ? (c.driftPts || 0) : Math.round(R.laps * Track.total * (0.35 + 0.5 * (c.ai ? c.ai.skill : 0.6)) * (0.75 + 0.5 * rng()) * 0.55) }));
      rows.sort((a, b) => b.pts - a.pts); R.finishCount = 0;
      rows.forEach((o, i) => { o.c.driftPts = o.pts; o.c.finished = true; o.c.finishPos = i + 1; o.c.finishTime = this.time - R.greenTime; R.finishCount++; });
      const me = rows.findIndex((o) => o.c === this.player) + 1; this.toast(T('Score de drift : {p} points, {r}', { p: fmtInt(this.player.driftPts), r: ord(me) }), 3600);
    }
    return pf.call(this);
  };
  /* touche X : mode attaque */
  document.addEventListener('keydown', (e) => { if (e.code === 'KeyX' && !e.repeat) Game.attack(); });
  const fe = document.createElement('div'); fe.id = 'feHud'; fe.hidden = true; fe.innerHTML = '<span></span><button type="button" data-atk="1">' + T('ATTAQUE') + '</button>'; document.body.appendChild(fe);
  fe.querySelector('button').addEventListener('pointerdown', (e) => { e.preventDefault(); Game.attack(); });
  const dh = document.createElement('div'); dh.id = 'driftHud'; dh.hidden = true; document.body.appendChild(dh);
  /* écran Course rapide : catégories fun dans un menu coulissant */
  G.qCats = function (q) {
    const fun = CATEGORIES.filter((k) => k.fun);
    let h = CATEGORIES.filter((k) => !k.fun).map((k) => {
      const ok = true, play = catFree(k), tip = !play ? T('Arrive avec le nouveau contenu') : T(k.desc);
      return '<div class="qcat' + (q.cat === k.id ? ' on' : '') + (play ? '' : ' off') + '"' + (play ? ' data-q="cat:' + k.id + '" role="button"' : ' aria-disabled="true"') + ' title="' + escH(tip) + '">' + (ok ? '' : ICON.lock) + escH(T(k.name)) + '</div>';
    }).join('');
    const onFun = fun.some((k) => k.id === q.cat);
    h += '<div class="qcat funbtn' + (onFun ? ' on' : '') + '" data-q="funmenu:1" role="button" aria-expanded="' + (this.funOpen ? 'true' : 'false') + '">' + T('Catégories fun') + ' ▸</div>';
    h += '<div class="fundrawer' + (this.funOpen ? ' open' : '') + '" aria-hidden="' + (this.funOpen ? 'false' : 'true') + '"><div class="fdh"><b>' + T('Catégories fun') + '</b><span class="chip" data-q="funmenu:0" role="button">' + T('Fermer') + '</span></div>' +
      fun.map((k) => '<div class="qcat' + (q.cat === k.id ? ' on' : '') + '" data-q="cat:' + k.id + '" role="button"><b>' + escH(T(k.name)) + '</b><small>' + escH(T(k.desc)) + '</small></div>').join('') + '</div>';
    return h;
  };
  const qa = G.quickAct; G.quickAct = function (a, el) {
    if (a === 'funmenu:1' || a === 'funmenu:0') { this.funOpen = a.endsWith('1'); this.renderQuick(); return; }
    if (/^cat:/.test(a) && this.funOpen) this.funOpen = false;
    return qa.call(this, a, el);
  };
}

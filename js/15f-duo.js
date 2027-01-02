'use strict';
/* =====================================================================
   9h. ÉCRAN PARTAGÉ : 2 joueurs (haut / bas), 3 joueurs (un en haut, deux en bas) ou 4 joueurs (quatre quarts).
   Chaque joueur a SA voiture, SA caméra, SES touches, SA demande de stand et SA gomme du prochain arrêt :
   rien de ce qui arrive à l'un (casse, abandon, panne sèche, arrivée, pénalité, stand) ne doit finir la
   course des autres. La course se termine quand tous les joueurs sont arrivés ou hors course (endCheck),
   ou au temps limite après l'arrivée du vainqueur.
   Joueur 1 : ses touches habituelles ou la 1re manette · joueur 2 : flèches ou 2e manette ·
   joueur 3 : I J K L ou 3e manette · joueur 4 : pavé numérique 8 4 5 6 ou 4e manette.
   Stand (le pilote auto entre, s'arrête et ressort, puis rend le volant ; un 2e appui annule) :
   J1 sa touche stand (E) · J2 Page bas (ou / ou Fin) · J3 U · J4 0 ou Entrée du pavé · manette Y.
   Gomme du prochain arrêt (chaque appui passe à la suivante, puis Auto) :
   J1 T · J2 , (touche à gauche du .) · J3 Y · J4 + du pavé · manette croix ◀ ▶.
   Se replacer : J1 Retour arrière · J2 . ou Suppr · J3 O · J4 . du pavé · manette Select.
   Caméra : J1 C · J2 ; · J3 H · J4 − du pavé (cockpit compris pour chacun). Boost/DRS/attaque : J1 X · J2 Maj droite · J3 B · J4 * du pavé · manette X.
   Boîte manuelle (si le réglage est actif, pour tout le monde, sinon personne) : rapports J1 ses touches · J2 Page haut / Début ·
   J3 ] / [ · J4 9 / 3 du pavé · manette LB / RB. Rétroviseur par joueur (réglage Auto/Oui/Non au départ, puis chacun le sien) :
   J1 sa touche rétro · J2 Inser · J3 N · J4 / du pavé · manette R3 (J1 : Select de sa manette reste « replacer »).
   Tactile : chaque quadrant a ses boutons (direction à gauche, frein/gaz à droite, stand/caméra/pneus/rétro en haut,
   rapports +/− en boîte manuelle) ; plusieurs doigts, plusieurs joueurs, sur le même écran.
   HUD minimal par quadrant : place, tour, vitesse, gomme + usure, et seulement les alertes critiques
   ou le message qui sert maintenant (stand, pneus, contrôles au départ). Pas de télémétrie complète.
   ===================================================================== */
const Duo = (() => {
  const KEYS = [null,
    { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Slash: 'pit', End: 'pit', PageDown: 'pit', Period: 'back', Delete: 'back', Comma: 'tyre', Semicolon: 'cam', ShiftRight: 'boost', PageUp: 'gearUp', Home: 'gearDown', Insert: 'mirror' },
    { KeyI: 'up', KeyK: 'down', KeyJ: 'left', KeyL: 'right', KeyU: 'pit', KeyO: 'back', KeyY: 'tyre', KeyH: 'cam', KeyB: 'boost', BracketRight: 'gearUp', BracketLeft: 'gearDown', KeyN: 'mirror' },
    { Numpad8: 'up', Numpad5: 'down', Numpad4: 'left', Numpad6: 'right', Numpad2: 'down', Numpad0: 'pit', NumpadEnter: 'pit', NumpadDecimal: 'back', NumpadAdd: 'tyre', NumpadSubtract: 'cam', NumpadMultiply: 'boost', Numpad9: 'gearUp', Numpad3: 'gearDown', NumpadDivide: 'mirror' }];
  /* zones de l'écran (gauche, haut, largeur, hauteur en fractions) selon le nombre de joueurs */
  const RECTS = { 2: [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]], 3: [[0, 0, 1, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]], 4: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]] };
  let on = false, n = 2, hudT = 0, waitT = 0, mirTurn = 0, frameNo = 0, counted = false;
  const SCORE_KEY = 'ovalia.duo.v1';
  const score = () => { try { const d = JSON.parse(localStorage.getItem(SCORE_KEY) || 'null'); if (d && Array.isArray(d.w)) return { w: [0,1,2,3].map((i) => Math.max(0, d.w[i] | 0)), r: Math.max(0, d.r | 0) }; } catch (e) {} return { w: [0,0,0,0], r: 0 }; };
  function countScore(G) { if (counted) return; counted = true; const hum = []; for (let i = 0; i < n; i++) { const c = i ? P[i].car : G.player; if (c && c.finished && c.finishPos > 0) hum.push([c.finishPos, i]); } if (!hum.length) return; hum.sort((a,b) => a[0]-b[0]); const d = score(); d.w[hum[0][1]]++; d.r++; try { localStorage.setItem(SCORE_KEY, JSON.stringify(d)); } catch (e) {} }
  const P = [];            // joueurs 1 à 4 : état propre à chacun, jamais partagé
  for (let i = 0; i <= 3; i++) P[i] = { car: null, cam: null, cc: null, ctrl: null, keys: { up: false, down: false, left: false, right: false }, tch: { l: false, r: false, g: false, b: false }, kb: 0, pitReq: false, compNext: null, autoWhy: '', msg: '', msgUntil: 0, padIdx: -1, padPrev: {}, mir: null, viewCar: null };
  const idxOf = (c) => { if (!on || !c) return -1; if (c === Game.player) return 0; for (let i = 1; i < n; i++) if (P[i].car === c) return i; return -1; };
  const has = (c) => idxOf(c) > 0;
  const isHuman = (c) => idxOf(c) >= 0;
  const busy = (c) => !!c && !c.finished && !c.out && !c.gone && !c.absent && !c.derbyOut;
  const racing = () => { if (on) for (let i = 1; i < n; i++) if (busy(P[i].car)) return true; return false; };
  const say = (i, txt, sec) => { const S = P[i]; if (S) { S.msg = txt; S.msgUntil = Game.time + (sec || 3); } };
  /* libellé d'une touche tel qu'imprimé si on le connaît, sinon symbole court */
  const lab = (code) => { const s = Input.label ? Input.label(code) : code; return ({ Slash: '/', Period: '.', Comma: ',', Semicolon: ';', PageDown: T('Page bas'), PageUp: T('Page haut'), Home: T('Début'), Insert: T('Inser'), End: T('Fin'), Delete: T('Suppr'), ShiftRight: T('Maj droite'), NumpadAdd: '+', NumpadSubtract: '−', NumpadMultiply: '*', NumpadDecimal: '.', NumpadDivide: '/', NumpadEnter: T('Entrée pavé'), Numpad0: '0', Numpad3: '3', Numpad9: '9', BracketLeft: '[', BracketRight: ']' })[s] || s; };
  const driveTxt = (i) => i === 0 ? ['gas', 'left', 'brake', 'right'].map((a) => Input.keyLabel(a)).join(' ')
    : i === 1 ? '← ↑ ↓ →' : i === 2 ? ['KeyI', 'KeyJ', 'KeyK', 'KeyL'].map(lab).join(' ') : T('pavé 8 4 5 6');
  const pitTxt = (i) => i === 0 ? Input.keyLabel('pit') : i === 1 ? lab('PageDown') : i === 2 ? lab('KeyU') : '0';
  const tyreTxt = (i) => i === 0 ? lab('KeyT') : i === 1 ? lab('Comma') : i === 2 ? lab('KeyY') : '+';
  const backTxt = (i) => i === 0 ? Input.keyLabel('reset') : i === 1 ? '.' : i === 2 ? lab('KeyO') : T('. du pavé');
  const gearTxt = (i) => i === 0 ? Input.keyLabel('gearUp') + '/' + Input.keyLabel('gearDown') : i === 1 ? lab('PageUp') + '/' + lab('Home') : i === 2 ? ']/[' : '9/3';
  const mirTxt = (i) => i === 0 ? Input.keyLabel('mirror') : i === 1 ? lab('Insert') : i === 2 ? lab('KeyN') : '/';
  const manualOn = () => !!(Game.profile && Game.profile.opt.gearbox === 1);
  /* une ligne de contrôles par joueur, pour l'écran de préparation et le rappel au départ */
  const describe = (i) => T('Joueur {n} : {d} ou manette {p} · stand {pit} (ou Y) · pneus {ty} (ou croix ◀ ▶) · replacer {bk}',
    { n: i + 1, d: driveTxt(i), p: i + 1, pit: pitTxt(i), ty: tyreTxt(i), bk: backTxt(i) })
    + (manualOn() ? ' · ' + T('rapports {g}', { g: gearTxt(i) }) : '') + ' · ' + T('rétro {m}', { m: mirTxt(i) });
  /* gomme que l'équipe monterait sans choix du joueur : celle qu'il faut selon la piste, sinon l'actuelle */
  function autoComp(c) {
    const best = Tyres.best(Weather.lineWet());
    if (best != null) return best;
    if (Tyres.rain(c.comp) && Weather.lineWet() < 0.17) return 1;
    return Tyres.fold(c.comp);
  }
  const nextComp = (c) => { const i = idxOf(c); return i >= 0 ? P[i].compNext : null; };
  const compName = (k) => k == null ? T('Auto') : T(Tyres.info(k).name);
  /* choix de la gomme du prochain arrêt, joueur par joueur : tendres → … → pluie → Auto → tendres… */
  function cycleTyre(i, dir) {
    const S = P[i], c = i === 0 ? Game.player : S.car; if (!c || c.finished || c.out) return;
    if (Tyres.locked(Game)) { say(i, T('Gomme imposée dans cette épreuve')); return; }
    const list = Tyres.list().concat([null]);
    if (list.length <= 2) { say(i, T('Une seule gomme dans cette épreuve')); return; }
    let k = list.indexOf(S.compNext); if (k < 0) k = list.indexOf(autoComp(c));
    S.compNext = list[(k + (dir || 1) + list.length) % list.length];
    if (i === 0 && S.compNext != null) Game.plan.comp = S.compNext;
    say(i, T('Prochain arrêt : {g}', { g: compName(S.compNext) }) + ' · ' + T('stand {k}', { k: pitTxt(i) }));
  }
  /* demande d'arrêt d'un joueur : un 2e appui annule. Possible dès la grille, pour décider avant le départ. */
  function togglePit(i) {
    const S = P[i], c = i === 0 ? Game.player : S.car, G = Game;
    if (!c || c.pit || c.out || c.finished) return;
    if (G.derby || !Rules.pits() || !Sport.of(G).laps) { say(i, T('Pas de stands dans cette épreuve')); return; }
    if (!['grid', 'countdown', 'green'].includes(G.race.state)) return;
    if (i === 0) { G.togglePit(); say(0, G.pitReq ? T('Stand demandé · {k} pour annuler', { k: pitTxt(0) }) : T('Arrêt annulé')); return; }
    S.pitReq = !S.pitReq; S.autoWhy = '';
    say(i, S.pitReq ? T('Stand demandé · {k} pour annuler', { k: pitTxt(i) }) : T('Arrêt annulé'));
  }
  /* remis sur la piste, à l'arrêt (comme Game.replacePlayer pour le joueur 1) */
  function back(i) {
    const S = P[i], c = S.car; if (!c || c.pit || c.out || c.gone || c.finished || c.flip || Game.paused || Game.race.state !== 'green') return;
    c.place(c.pj.s, clamp(c.pj.lat, -6, 6)); c.draft = 0; if (S.cc) S.cc.ready = false; say(i, T('Replacé sur la piste'), 1.5);
  }
  function cycleCam(i) {
    const S = P[i];
    if (i === 0) { Input.camera(); say(0, T('Caméra : {n}', { n: T(ChaseCam.modes[ChaseCam.mode].name) }), 1.5); return; }
    if (!S.cc) return;
    const order = ChaseCam.ORDER, k = order.indexOf(S.cc.mode);          // même ordre que le joueur 1, cockpit (3) compris
    S.cc.mode = order[(k + 1) % order.length]; S.cc.ready = false;
    say(i, T('Caméra : {n}', { n: T(ChaseCam.modes[S.cc.mode].name) }), 1.5);
  }
  const camMode = (i) => i === 0 ? ChaseCam.mode : (P[i].cc ? P[i].cc.mode : 0);
  /* boîte manuelle : même réglage pour tout le monde (attach), chacun passe ses rapports */
  function shift(i, d) {
    const c = i === 0 ? Game.player : P[i].car;
    if (!c || !c.manual || Game.paused || Game.race.state === 'menu' || c.out || c.finished) return;
    if (Gearbox.shift(c, d) && i === 0 && Sound.shift) Sound.shift(d);
  }
  /* rétroviseur de CE joueur : Auto (vues embarquées) -> Oui -> Non, sans toucher au réglage des autres */
  function toggleMirror(i) {
    const S = P[i]; S.mir = S.mir == null ? true : S.mir ? false : null;
    say(i, T('Rétroviseur : {n}', { n: T(S.mir == null ? 'Auto' : S.mir ? 'Oui' : 'Non') }), 1.5);
  }
  const mirWanted = (i) => {
    const c = i === 0 ? Game.player : P[i].car, R = Game.race;
    if (!c || c.gone || c.finished || c.out || Game.paused || (R.state !== 'green' && R.state !== 'grid' && R.state !== 'countdown')) return false;
    return P[i].mir == null ? camMode(i) >= 2 : P[i].mir;
  };
  /* boost / DRS / mode attaque / push-to-pass pour la voiture de CE joueur (mêmes règles que Game.boost) */
  function boost(i) {
    const G = Game, c = i === 0 ? G.player : P[i].car, D = G.curDisc, R = G.race;
    if (!c || R.state !== 'green' || G.paused || c.out || c.finished) return;
    if (i === 0) { G.boost(); return; }
    if (D && D.energy && D.atk !== false) {
      if (!(c.attacks > 0) || c.attackT > 0) { say(i, T('Plus d’activation du mode attaque')); return; }
      if (!G.atkZone(c)) { say(i, T('Mode attaque : passe hors trajectoire dans la zone d’activation, à mi-circuit')); return; }
      c.attacks--; c.attackT = c.atkDur || 45; say(i, T('MODE ATTAQUE {s} s', { s: Math.round(c.attackT) })); return;
    }
    if (G.battKey && G.battKey(c)) {
      if (c.ersMode === 2) { c.ersMode = 1; c._ersBtn = false; return; }
      if (R.flag === 'yellow' || c.pit) { say(i, T('Pas de boost aux stands ni sous drapeau jaune')); return; }
      if (c.ers < 20) { say(i, T('Batterie trop basse : elle se recharge au freinage')); return; }
      c.ersMode = 2; c._ersBtn = true; say(i, 'BOOST'); return;
    }
    if (G._p2p && !(G._drsOn && c.drsOk && c.drsIn && !c.drs && !c.drsArm && (G._drsC || {}).mode === 2)) {
      if (c.p2pT > 0) { c.p2pT = 0; return; }
      if (R.flag === 'yellow' || c.pit || c.lapNo < G.pushFrom()) { say(i, T('Push-to-pass : pas au premier tour ni sous drapeau jaune')); return; }
      if (!(c.p2pLeft > 0)) { say(i, T('Push-to-pass : plus de réserve')); return; }
      c.p2pT = Math.min(15, c.p2pLeft); say(i, 'PUSH-TO-PASS'); return;
    }
    if (!G._drsOn || (D && D.active)) return;
    if (c.drs) { c.drs = false; c.drsOk = false; c.drsArm = false; return; }
    if (c.drsOk) { c.drsArm = true; say(i, T('DRS armé')); return; }
    say(i, T('DRS non autorisé : il faut être à moins d’une seconde de la voiture de devant au point de détection'));
  }
  function onKey(e) {
    if (!on || (typeof Report !== 'undefined' && Report.open)) return;          /* panneau de report ouvert : les touches écrivent la description (15zzzsa-report.js) */
    /* joueur 1 : sa touche pneus (T si elle n'est pas déjà une de ses actions remappées) */
    if (e.code === 'KeyT' && !(Input.actionOf && Input.actionOf('KeyT'))) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.type === 'keydown' && !e.repeat) cycleTyre(0, e.shiftKey ? -1 : 1);
      return;
    }
    for (let i = 1; i < n; i++) {
      let k = KEYS[i][e.code];
      /* AZERTY : le « / » imprimé n'est pas la touche Slash ; on accepte le caractère tapé pour le joueur 2 */
      if (!k && i === 1 && e.key === '/') k = 'pit';
      if (!k) continue; e.preventDefault(); e.stopImmediatePropagation();      // ces touches appartiennent aux autres joueurs
      if (e.type !== 'keydown' || e.repeat) { if (P[i].keys[k] != null) P[i].keys[k] = false; return; }
      if (k === 'pit') togglePit(i);
      else if (k === 'back') back(i);
      else if (k === 'tyre') cycleTyre(i, e.shiftKey ? -1 : 1);
      else if (k === 'cam') cycleCam(i);
      else if (k === 'boost') boost(i);
      else if (k === 'gearUp') shift(i, 1);
      else if (k === 'gearDown') shift(i, -1);
      else if (k === 'mirror') toggleMirror(i);
      else P[i].keys[k] = true;
      return;
    }
  }
  window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
  window.addEventListener('blur', () => { for (let i = 1; i <= 3; i++) for (const k in P[i].keys) P[i].keys[k] = false; });
  /* manette d'un joueur : la i-ème connectée, puis on garde son emplacement (une déconnexion ne réattribue pas les manettes) */
  function pad(i) {
    try {
      const l = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(Boolean);
      const S = P[i];
      if (S.padIdx >= 0) { const g = l.find((x) => x.index === S.padIdx); if (g) return g; }
      const g = l[i] || null; if (g) S.padIdx = g.index; return g;
    } catch (e) { return null; }
  }
  const btnEdge = (S, g, b) => { const v = !!(g.buttons[b] && g.buttons[b].pressed), was = !!S.padPrev[b]; S.padPrev[b] = v; return v && !was; };
  /* boutons ponctuels d'une manette : Y stand · Select replacer · X boost · croix ◀ ▶ gomme · LB/RB rapports · R3 rétro */
  function padButtons(i, g) {
    if (!g || (typeof Report !== 'undefined' && Report.open)) return; const S = P[i];
    if (btnEdge(S, g, 3)) togglePit(i);
    if (btnEdge(S, g, 8)) { if (i === 0) Game.replacePlayer(); else back(i); }
    if (btnEdge(S, g, 2) && i > 0) boost(i);          // joueur 1 : X passe déjà par Input
    if (btnEdge(S, g, 14)) cycleTyre(i, -1);
    if (btnEdge(S, g, 15)) cycleTyre(i, 1);
    if (i > 0) { if (btnEdge(S, g, 5)) shift(i, 1); if (btnEdge(S, g, 4)) shift(i, -1); if (btnEdge(S, g, 11)) toggleMirror(i); }          // joueur 1 : LB/RB passent déjà par Input
  }
  /* commandes d'un joueur 2 à 4 : clavier (rampe comme le joueur 1) ou sa manette */
  function ctrlFor(i) {
    const S = P[i];
    return function (car, dt) {
      const R = Game.race; if (R.state === 'menu' || R.state === 'grid' || R.state === 'countdown') { car.thr = car.brk = car.steer = 0; return; }
      const K = S.keys, T2 = S.tch, tgt = (K.left || T2.l ? 1 : 0) - (K.right || T2.r ? 1 : 0), rate = tgt === 0 ? 6 : 3.2; S.kb += clamp(tgt - S.kb, -rate * dt, rate * dt);
      let st = S.kb, thr = K.up || T2.g ? 1 : 0, brk = K.down || T2.b ? 1 : 0; const g = pad(i);
      if (g) { const ax = g.axes[0] || 0; if (Math.abs(ax) > 0.12) st = -ax; const rt = g.buttons[7] ? g.buttons[7].value : 0, lt = g.buttons[6] ? g.buttons[6].value : 0; thr = Math.max(thr, rt, g.buttons[0] && g.buttons[0].pressed ? 1 : 0); brk = Math.max(brk, lt, g.buttons[1] && g.buttons[1].pressed ? 1 : 0); }
      const v = Math.hypot(car.vx, car.vz), tau = PH.steerTau + PH.steerTauV * clamp(v / 70, 0, 1);
      car.thr = thr; car.brk = brk; car.steer += (st * Miroir.s - car.steer) * (1 - Math.exp(-(dt || 1 / 60) / tau));
    };
  }
  /* appelé par Game.simStep après le passage des lignes : chacun finit sa course, puis l'arrivée est prononcée pour tous.
     Après la première arrivée, les joueurs encore en piste ont un tour et demi (comme hors écran partagé) */
  function endCheck(G, dt) {
    const R = G.race, p = G.player; if (R.state !== 'green') return;
    for (let i = 0; i < n; i++) {          // arrivé : l'IA ramène sa voiture pendant que les autres finissent
      const c = i ? P[i].car : p; if (!c || !c.finished || c.ai) continue;
      G.leavePit(c, false); c._humanCtrl = null; AI.make(c, G.rng, c.pj.lat, false); c.ctrl = (cc, d) => AI.control(cc, d, G);
    }
    for (let i = 1; i < n; i++) { const c = P[i].car; if (busy(c) && !c.pit && c.stillT > 60) { G.tow(c); say(i, T('Dépanneuse : abandon'), 4); } }          // une minute sans bouger : parti, il ne doit pas laisser la course sous drapeau jaune
    if (busy(p) || racing()) {
      if (!(R.finishCount > 0)) return; waitT += dt;
      const w = G.cars.find((c) => c.finishPos === 1), best = w && isFinite(w.bestLap) ? w.bestLap : lapRace(Track.def, G.curDisc); if (waitT > Math.max(45, 1.5 * best + 20)) G.onTimeLimit();
      return;
    }
    countScore(G);
    if (p.finished || Duo.players().some((c) => c.finished)) G.onPlayerFinish();
    else if (p.stillT > 2 || p.outT > 4 || p.gone || p.out) G.onPlayerOut();
  }
  const mirInit = (G) => { const o = G.profile && G.profile.opt.mirror; return o === 1 ? true : o === 2 ? false : null; };
  function attach(G) {
    waitT = 0; mirTurn = 0; counted = false;
    P[0].car = G.player; P[0].compNext = null; P[0].msg = ''; P[0].padPrev = {}; P[0].mir = mirInit(G); P[0].viewCar = G.player;
    for (const k in P[0].tch) P[0].tch[k] = false;
    for (let i = 1; i < n; i++) {
      const S = P[i], car = G.cars[i]; if (!car) continue;
      S.car = car; car.ai = null; S.ctrl = ctrlFor(i); car.ctrl = S.ctrl; car._humanCtrl = null; car.hold = false; car.absent = false;
      S.kb = 0; S.pitReq = false; S.compNext = null; S.autoWhy = ''; S.msg = ''; S.padPrev = {}; S.mir = mirInit(G); S.viewCar = car;
      for (const k in S.keys) S.keys[k] = false; for (const k in S.tch) S.tch[k] = false;
      car.name = T('Joueur {n}', { n: i + 1 }); car.tag = 'J' + (i + 1);
      /* mêmes aides que le joueur 1 : sinon un joueur part avec ABS/antipatinage/stabilité et les autres sans */
      car.esp = G.player.esp; car.absOff = G.player.absOff; car.tcOff = G.player.tcOff; car.manual = !!G.player.manual;          // boîte manuelle : le réglage vaut pour tout le monde, chacun passe ses rapports
      if (!S.cam) { S.cam = new THREE.PerspectiveCamera(70, 1, 0.5, 4500); S.cc = Object.assign(Object.create(ChaseCam), { mode: 0, ready: false, heading: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), shake: 0, fovSm: 70, hs: Object.assign({}, ChaseCam.hs, { car: null }), _f: {} }); }          // chaque joueur a ses propres ressorts de caméra
      S.cc.ready = false; if (car.eRate > 0) car.eRate = feRate(G, G.race.laps, car);          // Formule électrique : batterie d'un joueur, pas d'un adversaire (15p-cats2.js)
    }
    for (let i = n; i <= 3; i++) P[i].car = null;
    buildTouch(); layout(); resize(G);
  }
  /* ai : 0 aucun adversaire · 1 quelques-uns · 2 plateau complet ; pl : nombre de joueurs (2 à 4) */
  function start(G, track, disc, ai, pl) {
    n = clamp(Math.round(pl || 2), 2, 4); ai = ai == null ? 2 : ai;          // sans précision (écran Modes) : plateau complet, comme avant
    G.endSpecial(); G.special = { id: 'duo', track, disc: disc || null, ai, pl: n, n: ai === 0 ? n : ai === 1 ? Math.max(8, n + 4) : 0 };
    G.setMode('quick'); G.trackOverride = track; G.raceDiscId = disc || null; G.hideTitle(); if (G.hideQuick) G.hideQuick(); on = true;
    document.body.classList.add('duo'); document.body.classList.toggle('duo3', n === 3); document.body.classList.toggle('duo4', n === 4);
    G.startRace(); const R = G.race; R.state = 'grid'; R.t = 0;
  }
  function stop(G) {
    if (!on) return; on = false; document.body.classList.remove('duo', 'duo3', 'duo4'); G.resize();
    for (let i = 1; i <= 3; i++) { const c = P[i].car; if (c) { c._humanCtrl = null; c.ctrl = (cc, dt) => AI.control(cc, dt, G); AI.make(c, G.rng, c.pj.lat, false); } P[i].car = null; P[i].pitReq = false; P[i].compNext = null; P[i].msg = ''; for (const k in P[i].tch) P[i].tch[k] = false; }
    P[0].compNext = null; P[0].msg = ''; for (const k in P[0].tch) P[0].tch[k] = false;
    syncZone(); if (touchEl) touchEl.style.display = 'none';
    for (let i = 1; i <= 4; i++) { const m = $('duomir' + i); if (m) m.style.display = 'none'; }
  }
  /* le tactile du joueur 1 passe par les zones libres d'Input (cachées en écran partagé) : même rampe de direction que le clavier */
  function syncZone() {
    const Z = Input.zone, t = P[0].tch;
    Z.on = on; Z.auto = false; Z.steer = null; Z.l = on && t.l; Z.r = on && t.r; Z.g = on && t.g; Z.b = on && t.b;
  }
  /* arrêt voulu pour un joueur 2 à 4 : sa demande, sa pénalité à purger, ou automatique (crevaison, carburant, moteur chaud) */
  function wantsPit(G, c) {
    const i = idxOf(c); if (i <= 0) return false;
    const S = P[i], R = G.race; if (c.pit || c.finished || c.out || c.gone || R.state !== 'green' || G.derby || !Rules.pits()) return false;
    if (S.pitReq) return true;
    if (c.pen && (c.pen.k === 'dt' || c.pen.k === 'sg') && R.flag === 'green') return true;          // pénalité : passage par les stands, comme les IA
    let why = '';
    if (c.flat && c.lapNo <= R.laps) why = T('crevaison');
    else if ((c.heat || 0) > 126 && c.lapNo - (c.lastPitLap || 0) >= 2 && c.lapNo <= R.laps - 1) why = T('moteur chaud');
    else if (Phys.fuel && !RaceK.noRefuel && c.lapNo - (c.lastPitLap || 0) >= 1) { const per = c.fuelPerLap || FUEL.rate * RaceK.fuel * 0.8 * lapRace(Track.def, G.curDisc), need = (Math.max(0, R.laps - (c.dist || 0) / Track.total) + 0.3) * per; if (c.fuel < per * 1.15 && c.fuel < need) why = T('carburant'); }
    if (why && S.autoWhy !== why) { S.autoWhy = why; say(i, T('Arrêt automatique ({w})', { w: why }), 4); }
    return !!why;
  }
  function pitStarted(c) { const i = idxOf(c); if (i > 0) { P[i].pitReq = false; P[i].autoWhy = ''; say(i, T('Stand : le pilote auto prend le volant'), 3); } }
  const pitAsked = (c) => { const i = idxOf(c); return i === 0 ? !!Game.pitReq : i > 0 ? P[i].pitReq : false; };
  const ctrlOf = (c) => { const i = idxOf(c); return i > 0 ? P[i].ctrl : null; };
  /* ---------- tactile multi-joueurs : les boutons de chaque joueur dans SON quadrant ----------
     Direction à gauche, frein/gaz à droite (tenus), stand/caméra/pneus/rétro en haut à droite (un appui),
     rapports +/− au-dessus des pédales en boîte manuelle. Chaque doigt est suivi par son pointerId :
     quatre joueurs peuvent tenir gaz + direction en même temps sur le même écran. */
  let touchEl = null;
  const tchPtr = new Map();          // pointerId -> { i, act, el }
  const TCH_HELD = { l: 'l', r: 'r', g: 'g', b: 'b' };
  function tchOnce(i, act) {
    if (act === 'pit') togglePit(i);
    else if (act === 'cam') cycleCam(i);
    else if (act === 'tyre') cycleTyre(i, 1);
    else if (act === 'mirror') toggleMirror(i);
    else if (act === 'gearUp') shift(i, 1);
    else if (act === 'gearDown') shift(i, -1);
  }
  function buildTouch() {
    if (!touchEl) {
      touchEl = document.createElement('div'); touchEl.id = 'duoTouch'; document.body.appendChild(touchEl);
      const end = (e) => {
        const h = tchPtr.get(e.pointerId); if (!h) return; tchPtr.delete(e.pointerId);
        if (TCH_HELD[h.act] && ![...tchPtr.values()].some((x) => x.i === h.i && x.act === h.act)) P[h.i].tch[h.act] = false;
        h.el.classList.remove('on'); if (h.i === 0) syncZone();
      };
      touchEl.addEventListener('pointerdown', (e) => {
        const el = e.target.closest ? e.target.closest('.dtb') : null; if (!el || !on) return;
        e.preventDefault(); Input.setTouch(true);
        const i = +el.dataset.p, act = el.dataset.a;
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        tchPtr.set(e.pointerId, { i, act, el }); el.classList.add('on');
        if (TCH_HELD[act]) { P[i].tch[act] = true; if (i === 0) syncZone(); } else tchOnce(i, act);
      });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) touchEl.addEventListener(ev, end);
      window.addEventListener('blur', () => { tchPtr.clear(); for (let i = 0; i <= 3; i++) for (const k in P[i].tch) P[i].tch[k] = false; if (touchEl) for (const el of touchEl.querySelectorAll('.dtb.on')) el.classList.remove('on'); syncZone(); });
    }
    const man = manualOn();
    const mk = (cls, parent) => { const d = document.createElement('div'); d.className = cls; parent.appendChild(d); return d; };
    const btn = (parent, i, act, txt, cls) => {
      const d = mk('dtb ' + cls, parent); d.dataset.p = i; d.dataset.a = act; d.setAttribute('role', 'button');
      d.setAttribute('aria-label', T('Joueur {n}', { n: i + 1 }) + ' · ' + txt); d.textContent = txt; return d;
    };
    touchEl.textContent = '';
    for (let i = 0; i < n; i++) {
      const z = mk('dtzone', touchEl); z.dataset.p = i;
      const st = mk('dtsteer', z); btn(st, i, 'l', '◀', 'dtbig'); btn(st, i, 'r', '▶', 'dtbig');
      const pd = mk('dtped', z);
      if (man) { const gr = mk('dtgear', pd); btn(gr, i, 'gearDown', '−', 'dtsm'); btn(gr, i, 'gearUp', '+', 'dtsm'); }
      const row = mk('dtrow', pd); btn(row, i, 'b', T('FREIN'), 'dtbig dtbrk'); btn(row, i, 'g', T('GAZ'), 'dtbig dtgas');
      const top = mk('dttop', z);
      btn(top, i, 'pit', T('STAND'), 'dtsm'); btn(top, i, 'cam', T('CAM'), 'dtsm'); btn(top, i, 'tyre', T('PNEUS'), 'dtsm'); btn(top, i, 'mirror', T('RÉTRO'), 'dtsm');
    }
    touchEl.style.display = '';
    layoutTouch();
  }
  function layoutTouch() {
    if (!touchEl) return;
    const R = RECTS[n];
    for (const z of touchEl.children) {
      const r = R[+z.dataset.p]; if (!r) { z.style.display = 'none'; continue; }
      z.style.display = ''; z.style.left = (r[0] * 100) + '%'; z.style.top = (r[1] * 100) + '%';
      z.style.width = (r[2] * 100) + '%'; z.style.height = (r[3] * 100) + '%';
    }
  }
  /* étiquettes des joueurs dans le coin de leur zone, jamais plus larges que leur quadrant */
  function layout() {
    const R = RECTS[n];
    for (let i = 0; i < 4; i++) {
      const el = $('duo' + (i + 1)); if (!el) continue; const r = R[i];
      el.style.display = r ? '' : 'none'; if (!r) continue;
      el.style.left = 'calc(' + (r[0] * 100) + '% + 8px)'; el.style.top = 'calc(' + (r[1] * 100) + '% + 6px)';
      el.style.maxWidth = 'calc(' + (r[2] * 100) + 'vw - 16px)';
      const m = $('duomir' + (i + 1));
      if (m) { const q = mirRect(i); m.style.left = q.left + 'px'; m.style.top = q.top + 'px'; m.style.width = q.width + 'px'; m.style.height = q.height + 'px'; }
    }
    layoutTouch();
  }
  /* cadre du rétroviseur d'un joueur : en haut au centre de son quadrant (pixels CSS) */
  function mirRect(i) {
    const r = RECTS[n][i], W = window.innerWidth, H = window.innerHeight;
    const qw = W * r[2], w = Math.min(qw * 0.32, 230), h = w * 96 / 320;
    const top = H * r[1] + (document.body.classList.contains('touch') ? 56 : 4);          // tactile : sous le HUD et la rangée stand/caméra/pneus/rétro, sinon ils le masquent
    return { left: Math.round(W * r[0] + (qw - w) / 2), top: Math.round(top), width: Math.round(w), height: Math.round(h) };
  }
  function resize(G) {
    const w = window.innerWidth, h = window.innerHeight, R = RECTS[n];
    const asp = (r) => (w * r[2]) / Math.max(1, h * r[3]);
    G.camera.aspect = asp(R[0]); G.camera.updateProjectionMatrix();
    for (let i = 1; i < n; i++) if (P[i].cam) { P[i].cam.aspect = asp(R[i]); P[i].cam.updateProjectionMatrix(); }
    layout();
  }
  /* message contextuel d'un quadrant : une seule ligne, seulement quand elle sert */
  function hint(G, c, i) {
    const R = G.race, S = P[i];
    if (S.msg && G.time < S.msgUntil) return S.msg;
    if (c.finished) return T('ARRIVÉE') + (busy(G.player) || racing() ? ' · ' + T('les autres continuent') : '');
    if (c.out || c.derbyOut || c.gone) return T('ABANDON') + (busy(G.player) || racing() ? ' · ' + T('les autres continuent') : '');
    if (c.pit) return T('STANDS…');
    if (c.pen && (c.pen.k === 'dt' || c.pen.k === 'sg')) return T('Pénalité : passage par les stands');
    if (pitAsked(c)) return Input.state.touch ? T('Stand demandé · STAND pour annuler') : T('Stand demandé · {k} pour annuler', { k: pitTxt(i) });
    if (R.state === 'grid' || R.state === 'countdown' || (R.state === 'green' && G.time - R.greenTime < 12)) {
      if (Input.state.touch) return '◀ ▶ · ' + T('FREIN') + '/' + T('GAZ') + (c.manual ? ' · +/−' : '');          // court : il tient sous les boutons du haut, sans passer dessous
      return T('{d} · stand {pit} · pneus {ty}', { d: driveTxt(i), pit: pitTxt(i), ty: tyreTxt(i) })
        + (c.manual ? ' · ' + T('rapports {g}', { g: gearTxt(i) }) : '');
    }
    /* contresens : seulement ce joueur, dans son quadrant */
    const al = c.vx * Math.sin(c.pj.th) + c.vz * Math.cos(c.pj.th);
    if (R.state === 'green' && al < -4 && Math.abs(c.pj.lat) < Track.HW + 8) return T('CONTRESENS');
    /* approche des stands : rappeler la touche seulement si un arrêt peut servir */
    if (R.state === 'green' && Rules.pits() && !G.derby) {
      const ss = Track.sSigned(c.pj.s), d = CFG.pit.takeS - ss, ahead = d >= 0 ? d : d + Track.total;
      const utile = (c.tire || 0) > 0.5 || c.flat || (c.dmg || 0) >= 35 || (Phys.fuel && !RaceK.noRefuel && c.fuel < FUEL.tank * 0.18) || (c.energy != null && c.energy < 25);
      if (utile && ahead < 450 && c.lapNo < R.laps) return T('Stands bientôt : {pit} pour rentrer · pneus {ty} ({g})', { pit: pitTxt(i), ty: tyreTxt(i), g: compName(S.compNext) });
    }
    return '';
  }
  function update(G, dt) {
    if (!on) return;
    for (let i = 0; i < n; i++) padButtons(i, pad(i));          // boutons ponctuels de chaque manette, même pendant un arrêt (le pilote auto conduit, le joueur choisit ses pneus)
    const spectate = (self) => { for (let i = 0; i < n; i++) { const c = i ? P[i].car : G.player; if (c && c !== self && busy(c)) return c; } return self; };
    P[0].viewCar = G.player.gone ? spectate(G.player) : G.player;
    if (G.player.gone) ChaseCam.update(P[0].viewCar, dt, G.camera);          // J1 évacué : sa vue suit un joueur encore en course
    for (let i = 1; i < n; i++) if (P[i].car) {
      P[i].viewCar = P[i].car.gone ? spectate(P[i].car) : P[i].car;
      P[i].cc.update(P[i].viewCar, dt, P[i].cam);
      const nr = P[i].cc.mode === 3 ? (P[i].car.kind === 'kart' ? 0.6 : 0.2) : P[i].cc.mode >= 4 ? 0.12 : 0.5;          // cockpit : plan proche comme le joueur 1, sinon le volant est coupé
      if (Math.abs(P[i].cam.near - nr) > 0.001) { P[i].cam.near = nr; P[i].cam.updateProjectionMatrix(); }
    }
    syncZone();
    if ((hudT += dt) < 0.1) return; hudT = 0;
    const N = G.fieldN || G.cars.length;
    const line = (c, i) => T('J{n}', { n: i + 1 }) + ' · P' + c.rank + '/' + N + ' · ' + T('TOUR {a}/{b}', { a: Math.min(c.lapNo, G.race.laps), b: G.race.laps })
      + ' · ' + G.speedOut(Math.hypot(c.vx, c.vz)) + ' ' + (G.profile.opt.units ? 'mph' : 'km/h')
      + (c.manual ? ' · ' + T('rapport {g}', { g: c.gear || 'N' }) : '');          // boîte manuelle : le rapport sur la 1re ligne, HUD toujours 3 lignes au plus
    /* gomme + usure toujours (c'est le choix à faire), le reste seulement quand c'est critique */
    const etat = (c, i) => {
      const a = [compName(c.comp) + ' ' + fmtPct((c.tire || 0) * 100)];
      const nx = P[i].compNext != null ? P[i].compNext : autoComp(c);
      if (nx !== c.comp) a.push('→ ' + compName(nx));
      if (c.flat) a.push(T('CREVAISON'));
      else if ((c.heat || 0) > 108) a.push(T('MOTEUR {n} °C', { n: Math.round(c.heat) }));
      if (c.energy != null) { if (c.energy < 25) a.push(T('Batterie {e} %', { e: Math.round(c.energy) })); }
      else if (Phys.fuel && !RaceK.noRefuel && c.fuel < FUEL.tank * 0.18) a.push(T('Carburant') + ' ' + FUEL.txt(Math.max(0, c.fuel || 0)) + ' L');
      if ((c.dmg || 0) >= 40) a.push(T('Dégâts') + ' ' + fmtPct(c.dmg));
      if (c.penS > 0) a.push('+' + c.penS + ' s');
      if (G.curDisc && G.curDisc.scoring === 'drift' && 1) a.push(fmtInt(Drift.total(c)) + ' ' + T('pts') + ' · ' + T('NOTE {n}/100', { n: Drift.note(c) }));          /* surprise v7-E : chaque joueur voit SA note de drift, pas seulement J1 */
      return a.join(' · ');
    };
    const put = (el, c, i) => { if (!el || !c) return; const h = hint(G, c, i), v = line(c, i) + '\n' + etat(c, i) + (h ? '\n' + h : ''); if (el._v !== v) { el._v = v; el.textContent = v; } const col = '#' + (c.color >>> 0).toString(16).padStart(6, '0'); if (el._c !== col) { el._c = col; el.style.borderLeft = '4px solid ' + col; } };          // liseré aux couleurs de sa voiture : on sait qui est qui
    put($('duo1'), G.player, 0);
    for (let i = 1; i < n; i++) put($('duo' + (i + 1)), P[i].car, i);
    for (let i = 0; i < 4; i++) { const m = $('duomir' + (i + 1)); if (!m) continue; const show = i < n && mirWanted(i); m.style.display = show ? 'block' : 'none';
      if (show) { const q = mirRect(i); m.style.left = q.left + 'px'; m.style.top = q.top + 'px'; m.style.width = q.width + 'px'; m.style.height = q.height + 'px'; } }
  }
  /* rendu : une vue par joueur, avec SON cockpit et SON rétroviseur dans son quadrant.
     Perf : l'habitacle est un seul modèle réutilisé d'un quadrant à l'autre (même famille de voiture),
     et un seul rétroviseur est recalculé par image, à tour de rôle (les autres gardent leur dernière image) :
     le surcoût reste celui d'un rétro solo, quel que soit le nombre de joueurs. */
  function render(G) {
    const r = G.renderer, sz = r.getSize(new THREE.Vector2()), R = RECTS[n];
    const vp = (q) => { const x = Math.round(q[0] * sz.x), w = Math.round((q[0] + q[2]) * sz.x) - x, yTop = Math.round(q[1] * sz.y), h = Math.round((q[1] + q[3]) * sz.y) - yTop; return [Miroir.on ? sz.x - x - w : x, sz.y - yTop - h, w, h]; };
    const v0 = vp(R[0]); if (Math.abs(G.camera.aspect - v0[2] / v0[3]) > 0.01) resize(G);
    const mirs = []; for (let i = 0; i < n; i++) if (mirWanted(i)) mirs.push(i);
    const low = typeof Gfx !== 'undefined' && Gfx.level(G.profile.opt) <= 2;          // niveaux bas : un rétro recalculé une image sur deux
    frameNo++;
    const mirFresh = mirs.length && (!low || frameNo % 2 === 0) ? mirs[mirTurn++ % mirs.length] : -1;
    if (typeof Mirror !== 'undefined') Mirror.set(mirs.length > 0);
    for (let i = 0; i < n; i++) {
      const cam = i === 0 ? G.camera : P[i].cam; if (!cam) continue; const v = vp(R[i]);
      const car = i === 0 ? G.player : P[i].car, view = P[i].viewCar || car;
      r.setScissorTest(true);
      r.setViewport(v[0], v[1], v[2], v[3]); r.setScissor(v[0], v[1], v[2], v[3]); G.sky.position.copy(cam.position); Arbres.step(cam); r.render(G.scene, cam);
      if (typeof Cockpit !== 'undefined' && camMode(i) === 3 && view === car && car && !car.gone) {
        if (i > 0) Cockpit.set(G, car, { cam, reuseKind: true, noMfd: true });
        Cockpit.overlay(G, cam);
      }
      if (mirs.includes(i) && typeof Mirror !== 'undefined') {
        const q = mirRect(i);
        Mirror.render(r, G.scene, car, { left: q.left + 3, top: q.top + 3, width: q.width - 6, height: q.height - 6 }, i, i === mirFresh);
      }
    }
    /* l'habitacle partagé revient à l'état du joueur 1 pour l'image suivante (Game.render le repose) */
    if (typeof Cockpit !== 'undefined' && n > 1) Cockpit.set(G, camMode(0) === 3 && !G.player.gone ? G.player : null, { reuseKind: true });
    r.setScissorTest(false); r.setViewport(0, 0, sz.x, sz.y);
  }
  const players = () => { const a = []; for (let i = 1; i < n; i++) if (P[i].car) a.push(P[i].car); return a; };
  return { has, isHuman, idxOf, racing, endCheck, start, stop, attach, update, render, players, score, wantsPit, pitStarted, pitAsked, ctrlOf, nextComp, autoComp, cycleTyre, togglePit, describe, say, shift, toggleMirror, cycleCam, mirWanted, get on() { return on; }, get n() { return n; }, get p2() { return P[1].car; }, get touchEl() { return touchEl; } };
})();
Object.assign(I18N.en, { 'Score familial ({r} courses) : {s}': 'Family score ({r} races): {s}' });

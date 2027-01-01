'use strict';
/* =====================================================================
   9h. ÉCRAN PARTAGÉ : 2 joueurs (haut / bas), 3 joueurs (un en haut, deux en bas) ou 4 joueurs (quatre quarts).
   Joueur 1 : ses touches habituelles ou la 1re manette · joueur 2 : flèches ou 2e manette ·
   joueur 3 : I J K L ou 3e manette · joueur 4 : pavé numérique 8 4 5 6 ou 4e manette.
   Stands (audit 6 : avant, les joueurs 2 à 4 ne pouvaient pas s'arrêter, panne sèche assurée en course longue) :
   joueur 2 : / ou Fin · joueur 3 : U · joueur 4 : 0 ou Entrée du pavé · manette : bouton Y. Arrêt automatique en cas de crevaison
   ou quand le carburant ne tient plus un tour. Le pilote auto entre, s'arrête et ressort, puis rend le volant.
   Se replacer sur la piste : joueur 2 : . ou Suppr · joueur 3 : O · joueur 4 : . du pavé · manette : bouton Select.
   La course dure jusqu'à ce que tous les joueurs soient arrivés ou hors course (endCheck) : la fin du joueur 1 n'arrête plus les autres.
   ===================================================================== */
const Duo = (() => {
  const KEYS = [null,
    { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Slash: 'pit', End: 'pit', Period: 'back', Delete: 'back' },
    { KeyI: 'up', KeyK: 'down', KeyJ: 'left', KeyL: 'right', KeyU: 'pit', KeyO: 'back' },
    { Numpad8: 'up', Numpad5: 'down', Numpad4: 'left', Numpad6: 'right', Numpad2: 'down', Numpad0: 'pit', NumpadEnter: 'pit', NumpadDecimal: 'back' }];
  /* zones de l'écran (gauche, haut, largeur, hauteur en fractions) selon le nombre de joueurs */
  const RECTS = { 2: [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]], 3: [[0, 0, 1, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]], 4: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]] };
  let on = false, n = 2, hudT = 0, waitT = 0;
  const P = [];            // joueurs 2 à 4 : { car, cam, cc, keys, kb }
  for (let i = 1; i <= 3; i++) P[i] = { car: null, cam: null, cc: null, keys: { up: false, down: false, left: false, right: false }, kb: 0, pitReq: false, padPit: false, padBack: false, autoWhy: '' };
  /* demande d'arrêt d'un joueur (touche ou bouton Y) : un 2e appui annule */
  function togglePit(i) {
    const S = P[i], c = S.car, G = Game; if (!c || c.pit || c.out || c.finished || G.race.state !== 'green') return;
    S.pitReq = !S.pitReq; S.autoWhy = '';
    G.toast(S.pitReq ? T('Joueur {n} : stand demandé, le pilote auto entre au prochain passage', { n: i + 1 }) : T('Joueur {n} : arrêt annulé', { n: i + 1 }), 1800);
  }
  /* joueur 2 à 4 : remis sur la piste, à l'arrêt (comme Game.replacePlayer pour le joueur 1) */
  function back(i) {
    const S = P[i], c = S.car; if (!c || c.pit || c.out || c.gone || c.finished || c.flip || Game.paused || Game.race.state !== 'green') return;
    c.place(c.pj.s, clamp(c.pj.lat, -6, 6)); c.draft = 0; S.cc.ready = false;
  }
  function onKey(e) {
    if (!on) return;
    for (let i = 1; i < n; i++) {
      const k = KEYS[i][e.code]; if (!k) continue; e.preventDefault(); e.stopImmediatePropagation();      // ces touches appartiennent aux autres joueurs
      if (k === 'pit') { if (e.type === 'keydown' && !e.repeat) togglePit(i); return; }
      if (k === 'back') { if (e.type === 'keydown' && !e.repeat) back(i); return; }
      P[i].keys[k] = e.type === 'keydown'; return;
    }
  }
  window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
  function pad(i) { try { const l = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(Boolean); return l[i] || null; } catch (e) { return null; } }
  /* commandes d'un joueur : clavier (rampe comme le joueur 1) ou sa manette */
  function ctrlFor(i) {
    const S = P[i];
    return function (car, dt) {
      const R = Game.race; if (R.state === 'menu' || R.state === 'grid' || R.state === 'countdown') { car.thr = car.brk = car.steer = 0; return; }
      const K = S.keys, tgt = (K.left ? 1 : 0) - (K.right ? 1 : 0), rate = tgt === 0 ? 6 : 3.2; S.kb += clamp(tgt - S.kb, -rate * dt, rate * dt);
      let st = S.kb, thr = K.up ? 1 : 0, brk = K.down ? 1 : 0; const g = pad(i);
      if (g) { const y = !!(g.buttons[3] && g.buttons[3].pressed); if (y && !S.padPit) togglePit(i); S.padPit = y; const b = !!(g.buttons[8] && g.buttons[8].pressed); if (b && !S.padBack) back(i); S.padBack = b; }
      if (g) { const ax = g.axes[0] || 0; if (Math.abs(ax) > 0.12) st = -ax; const rt = g.buttons[7] ? g.buttons[7].value : 0, lt = g.buttons[6] ? g.buttons[6].value : 0; thr = Math.max(thr, rt, g.buttons[0] && g.buttons[0].pressed ? 1 : 0); brk = Math.max(brk, lt, g.buttons[1] && g.buttons[1].pressed ? 1 : 0); }
      const v = Math.hypot(car.vx, car.vz), tau = PH.steerTau + PH.steerTauV * clamp(v / 70, 0, 1);
      car.thr = thr; car.brk = brk; car.steer += (st - car.steer) * (1 - Math.exp(-(dt || 1 / 60) / tau));
    };
  }
  /* joueurs 2 à 4 : une voiture conduite par quelqu'un n'est ni remorquée, ni gérée comme un adversaire */
  const has = (c) => { if (on) for (let i = 1; i < n; i++) if (P[i].car === c) return true; return false; };
  const busy = (c) => !!c && !c.finished && !c.out && !c.gone && !c.absent && !c.derbyOut;
  const racing = () => { if (on) for (let i = 1; i < n; i++) if (busy(P[i].car)) return true; return false; };
  /* appelé par Game.simStep après le passage des lignes : chacun finit sa course, puis l'arrivée est prononcée pour tous.
     Après la première arrivée, les joueurs encore en piste ont un tour et demi (comme hors écran partagé) */
  function endCheck(G, dt) {
    const R = G.race, p = G.player; if (R.state !== 'green') return;
    for (let i = 0; i < n; i++) {          // arrivé : l'IA ramène sa voiture pendant que les autres finissent
      const c = i ? P[i].car : p; if (!c || !c.finished || c.ai) continue;
      G.leavePit(c, false); c._humanCtrl = null; AI.make(c, G.rng, c.pj.lat, false); c.ctrl = (cc, d) => AI.control(cc, d, G);
    }
    for (let i = 1; i < n; i++) { const c = P[i].car; if (busy(c) && !c.pit && c.stillT > 60) G.tow(c); }          // une minute sans bouger : parti, il ne doit pas laisser la course sous drapeau jaune
    if (busy(p) || racing()) {
      if (!(R.finishCount > 0)) return; waitT += dt;
      const w = G.cars.find((c) => c.finishPos === 1), best = w && isFinite(w.bestLap) ? w.bestLap : lapRace(Track.def, G.curDisc); if (waitT > Math.max(45, 1.5 * best + 20)) G.onTimeLimit();
      return;
    }
    if (p.finished) G.onPlayerFinish(); else if (p.stillT > 2 || p.outT > 4 || p.gone) G.onPlayerOut();
  }
  function attach(G) {
    waitT = 0;
    for (let i = 1; i < n; i++) {
      const S = P[i], car = G.cars[i]; if (!car) continue;
      S.car = car; car.ai = null; car.ctrl = ctrlFor(i); car._humanCtrl = null; car.hold = false; car.absent = false; S.kb = 0; S.pitReq = false; S.autoWhy = ''; for (const k in S.keys) S.keys[k] = false;
      car.name = T('Joueur {n}', { n: i + 1 }); car.tag = 'J' + (i + 1);
      if (!S.cam) { S.cam = new THREE.PerspectiveCamera(70, 1, 0.5, 4500); S.cc = Object.assign(Object.create(ChaseCam), { mode: 0, ready: false, heading: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), shake: 0, fovSm: 70, hs: Object.assign({}, ChaseCam.hs, { car: null }), _f: {} }); }          // chaque joueur a ses propres ressorts de caméra
      S.cc.ready = false; if (car.eRate > 0) car.eRate = feRate(G, G.race.laps, car);          // Formule électrique : batterie d'un joueur, pas d'un adversaire (15p-cats2.js)
    }
    for (let i = n; i <= 3; i++) P[i].car = null;
    layout(); resize(G);
  }
  /* ai : 0 aucun adversaire · 1 quelques-uns · 2 plateau complet ; pl : nombre de joueurs (2 à 4) */
  function start(G, track, disc, ai, pl) {
    n = clamp(Math.round(pl || 2), 2, 4); ai = ai == null ? 2 : ai;          // sans précision (écran Modes) : plateau complet, comme avant
    G.endSpecial(); G.special = { id: 'duo', track, disc: disc || null, ai, pl: n, n: ai === 0 ? n : ai === 1 ? Math.max(8, n + 4) : 0 };
    G.setMode('quick'); G.trackOverride = track; G.raceDiscId = disc || null; G.hideTitle(); on = true;
    document.body.classList.add('duo'); document.body.classList.toggle('duo3', n === 3); document.body.classList.toggle('duo4', n === 4);
    G.startRace(); const R = G.race; R.state = 'grid'; R.t = 0;
  }
  function stop(G) {
    if (!on) return; on = false; document.body.classList.remove('duo', 'duo3', 'duo4'); G.resize();
    for (let i = 1; i <= 3; i++) { const c = P[i].car; if (c) { c._humanCtrl = null; c.ctrl = (cc, dt) => AI.control(cc, dt, G); AI.make(c, G.rng, c.pj.lat, false); } P[i].car = null; P[i].pitReq = false; }
  }
  /* arrêt voulu pour un joueur 2 à 4 : sa demande, ou automatique (crevaison, carburant pour moins d'un tour) */
  function wantsPit(G, c) {
    let i = 1; while (i < n && P[i].car !== c) i++; if (i >= n) return false;
    const S = P[i], R = G.race; if (c.pit || c.finished || c.out || c.gone || R.state !== 'green') return false;
    if (S.pitReq) return true;
    let why = '';
    if (c.flat && c.lapNo <= R.laps) why = T('crevaison');
    else if (Phys.fuel && !RaceK.noRefuel && c.lapNo - (c.lastPitLap || 0) >= 1) { const per = c.fuelPerLap || FUEL.rate * RaceK.fuel * 0.8 * lapRace(Track.def, G.curDisc), need = (Math.max(0, R.laps - (c.dist || 0) / Track.total) + 0.3) * per; if (c.fuel < per * 1.15 && c.fuel < need) why = T('carburant'); }
    if (why && S.autoWhy !== why) { S.autoWhy = why; G.toast(T('Joueur {n} : arrêt automatique ({w})', { n: i + 1, w: why }), 2200); }
    return !!why;
  }
  function pitStarted(c) { for (let i = 1; i < n; i++) if (P[i].car === c) { P[i].pitReq = false; P[i].autoWhy = ''; } }
  const pitAsked = (c) => { for (let i = 1; i < n; i++) if (P[i].car === c) return P[i].pitReq; return false; };
  /* étiquettes des joueurs dans le coin de leur zone */
  function layout() {
    const R = RECTS[n];
    for (let i = 0; i < 4; i++) {
      const el = $('duo' + (i + 1)); if (!el) continue; const r = R[i];
      el.style.display = r ? '' : 'none'; if (!r) continue;
      el.style.left = 'calc(' + (r[0] * 100) + '% + 10px)'; el.style.top = 'calc(' + (r[1] * 100) + '% + 8px)';
    }
  }
  function resize(G) {
    const w = window.innerWidth, h = window.innerHeight, R = RECTS[n];
    const asp = (r) => (w * r[2]) / Math.max(1, h * r[3]);
    G.camera.aspect = asp(R[0]); G.camera.updateProjectionMatrix();
    for (let i = 1; i < n; i++) if (P[i].cam) { P[i].cam.aspect = asp(R[i]); P[i].cam.updateProjectionMatrix(); }
  }
  function update(G, dt) {
    if (!on) return;
    for (let i = 1; i < n; i++) if (P[i].car) P[i].cc.update(P[i].car, dt, P[i].cam);
    if ((hudT += dt) < 0.1) return; hudT = 0;
    const N = G.fieldN || G.cars.length, line = (c, k) => T('J{n}', { n: k }) + ' · P' + c.rank + '/' + N + ' · ' + T('TOUR {a}/{b}', { a: Math.min(c.lapNo, G.race.laps), b: G.race.laps }) + ' · ' + G.speedOut(Math.hypot(c.vx, c.vz)) + ' ' + (G.profile.opt.units ? 'mph' : 'km/h') + (c.finished ? ' · ' + T('ARRIVÉE') : c.out || c.derbyOut ? ' · ' + T('ABANDON') : c.pit ? ' · ' + T('STANDS') : k > 1 && pitAsked(c) ? ' · ' + T('Stand demandé') : '');
    /* télémétrie de chaque joueur, dans son quadrant (le HUD du joueur 1 est masqué en écran partagé) :
       gomme en toutes lettres (pas seulement sa couleur : daltonisme, A51), usure, carburant ou batterie/hybride,
       dégâts, écart au leader, alertes en texte (crevaison, moteur chaud). Avant : position, tour et vitesse seulement,
       impossible de décider un arrêt pour les joueurs 2 à 4. textContent uniquement : aucun puits HTML. */
    const tele = (c) => {
      const a = [T(Tyres.info(c.comp).name), T('Pneus') + ' ' + Math.round((c.tire || 0) * 100) + ' %'];
      if (c.energy != null) a.push(T('Batterie {e} %', { e: Math.round(c.energy) }));
      else if (Phys.fuel) a.push(T('Carburant') + ' ' + FUEL.txt(Math.max(0, c.fuel || 0)) + ' L');
      if (c.ers != null) a.push(T('Hybride') + ' ' + Math.round(c.ers) + ' %');
      a.push(T('Dégâts') + ' ' + Math.round(c.dmg || 0) + ' %');
      if (G.race.state === 'green' || G.race.state === 'finished') a.push(T('Écart') + ' ' + G.gapText(c));
      if (c.flat) a.push(T('CREVAISON')); else if ((c.heat || 0) > 108) a.push(T('MOTEUR {n} °C', { n: Math.round(c.heat) }));
      return a.join(' · ');
    };
    const put = (el, c, k) => { if (!el) return; const v = line(c, k) + '\n' + tele(c); if (el._v !== v) { el._v = v; el.textContent = v; } };
    put($('duo1'), G.player, 1);
    for (let i = 1; i < n; i++) if (P[i].car) put($('duo' + (i + 1)), P[i].car, i + 1);
  }
  /* rendu : une vue par joueur */
  function render(G) {
    const r = G.renderer, sz = r.getSize(new THREE.Vector2()), R = RECTS[n];
    const vp = (q) => { const x = Math.round(q[0] * sz.x), w = Math.round((q[0] + q[2]) * sz.x) - x, yTop = Math.round(q[1] * sz.y), h = Math.round((q[1] + q[3]) * sz.y) - yTop; return [x, sz.y - yTop - h, w, h]; };
    const v0 = vp(R[0]); if (Math.abs(G.camera.aspect - v0[2] / v0[3]) > 0.01) resize(G);
    r.setScissorTest(true);
    for (let i = 0; i < n; i++) {
      const cam = i === 0 ? G.camera : P[i].cam; if (!cam) continue; const v = vp(R[i]);
      r.setViewport(v[0], v[1], v[2], v[3]); r.setScissor(v[0], v[1], v[2], v[3]); G.sky.position.copy(cam.position); Arbres.step(cam); r.render(G.scene, cam);
      if (i === 0 && typeof Cockpit !== 'undefined') Cockpit.overlay(G, cam);          // J1 en vue cockpit : son habitacle
    }
    r.setScissorTest(false); r.setViewport(0, 0, sz.x, sz.y);
  }
  const players = () => { const a = []; for (let i = 1; i < n; i++) if (P[i].car) a.push(P[i].car); return a; };
  return { has, racing, endCheck, start, stop, attach, update, render, players, wantsPit, pitStarted, get on() { return on; }, get n() { return n; }, get p2() { return P[1].car; } };
})();

'use strict';
/* =====================================================================
   9h. À DEUX SUR LE MÊME ÉCRAN : écran partagé haut / bas, joueur 2 aux flèches ou à la 2e manette
   ===================================================================== */
const Duo = (() => {
  let on = false, cam2 = null, cc2 = null, p2 = null, kb = 0, hudT = 0;
  const keys = { up: false, down: false, left: false, right: false }, MAPK = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  function onKey(e) {
    if (!on) return; const k = MAPK[e.code]; if (!k) return;
    keys[k] = e.type === 'keydown'; e.preventDefault(); e.stopImmediatePropagation();          // les flèches appartiennent au joueur 2
  }
  window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
  function pad2() { try { const l = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(Boolean); return l[1] || null; } catch (e) { return null; } }
  /* commandes du joueur 2 : clavier (rampe comme le joueur 1) ou 2e manette */
  function ctrl(car, dt) {
    const R = Game.race; if (R.state === 'menu' || R.state === 'grid' || R.state === 'countdown') { car.thr = car.brk = car.steer = 0; return; }
    const tgt = (keys.left ? 1 : 0) - (keys.right ? 1 : 0), rate = tgt === 0 ? 6 : 3.2; kb += clamp(tgt - kb, -rate * dt, rate * dt);
    let st = kb, thr = keys.up ? 1 : 0, brk = keys.down ? 1 : 0; const g = pad2();
    if (g) { const ax = g.axes[0] || 0; if (Math.abs(ax) > 0.12) st = -ax; const rt = g.buttons[7] ? g.buttons[7].value : 0, lt = g.buttons[6] ? g.buttons[6].value : 0; thr = Math.max(thr, rt, g.buttons[0] && g.buttons[0].pressed ? 1 : 0); brk = Math.max(brk, lt, g.buttons[1] && g.buttons[1].pressed ? 1 : 0); }
    const v = Math.hypot(car.vx, car.vz), tau = PH.steerTau + PH.steerTauV * clamp(v / 70, 0, 1);
    car.thr = thr; car.brk = brk; car.steer += (st - car.steer) * (1 - Math.exp(-(dt || 1 / 60) / tau));
  }
  function attach(G) {
    p2 = G.cars[1]; p2.ai = null; p2.ctrl = ctrl; p2.hold = false; p2.absent = false;
    if (!cam2) { cam2 = new THREE.PerspectiveCamera(70, 1, 0.5, 4500); cc2 = Object.assign(Object.create(ChaseCam), { mode: 0, ready: false, heading: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), shake: 0, fovSm: 70 }); }
    cc2.ready = false; kb = 0; resize(G);
  }
  function start(G, track, disc, ai) {          // ai : 0 aucun adversaire · 1 quelques-uns · 2 plateau complet
    G.endSpecial(); G.special = { id: 'duo', track, n: ai === 0 ? 2 : ai === 1 ? 8 : 0 }; G.setMode('quick'); G.trackOverride = track; G.raceDiscId = disc || null; G.hideTitle(); on = true; document.body.classList.add('duo');
    G.startRace(); const R = G.race; R.state = 'grid'; R.t = 0; G.hideGarage();
  }
  function stop(G) { if (!on) return; on = false; document.body.classList.remove('duo'); G.resize(); if (p2) { p2.ctrl = (c, dt) => AI.control(c, dt, G); AI.make(p2, G.rng, p2.pj.lat, false); } }
  function resize(G) { const w = window.innerWidth, h = window.innerHeight; G.camera.aspect = w / (h / 2); G.camera.updateProjectionMatrix(); if (cam2) { cam2.aspect = w / (h / 2); cam2.updateProjectionMatrix(); } }
  function update(G, dt) {
    if (!on || !p2) return;
    cc2.update(p2, dt, cam2);
    if ((hudT += dt) < 0.1) return; hudT = 0;
    const N = G.fieldN || G.cars.length, line = (c, n) => T('J{n}', { n }) + ' · P' + c.rank + '/' + N + ' · ' + T('TOUR {a}/{b}', { a: Math.min(c.lapNo, G.race.laps), b: G.race.laps }) + ' · ' + G.speedOut(Math.hypot(c.vx, c.vz)) + ' ' + (G.profile.opt.units ? 'mph' : 'km/h');
    $('duo1').textContent = line(G.player, 1); $('duo2').textContent = line(p2, 2);
  }
  /* rendu : moitié haute = joueur 1, moitié basse = joueur 2 */
  function render(G) {
    const r = G.renderer, sz = r.getSize(new THREE.Vector2()), h2 = Math.floor(sz.y / 2);
    if (Math.abs(G.camera.aspect - sz.x / h2) > 0.01) resize(G);
    r.setScissorTest(true);
    r.setViewport(0, h2, sz.x, sz.y - h2); r.setScissor(0, h2, sz.x, sz.y - h2); G.sky.position.copy(G.camera.position); r.render(G.scene, G.camera);
    r.setViewport(0, 0, sz.x, h2); r.setScissor(0, 0, sz.x, h2); G.sky.position.copy(cam2.position); r.render(G.scene, cam2);
    r.setScissorTest(false); r.setViewport(0, 0, sz.x, sz.y);
  }
  return { start, stop, attach, update, render, get on() { return on; }, get p2() { return p2; } };
})();

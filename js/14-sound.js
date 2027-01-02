'use strict';
/* =====================================================================
   8b. SON (WebAudio, 100 % procédural : aucun fichier) et MINI-CARTE
   ===================================================================== */
const Sound = (() => {
  let ctx = null, master = null, eng = null, opp = null, road = null, rumble = null, echo = null, engP = null, roadG = null, skid = null, noise = null, ok = true, vol = 0.6, held = false, lastThud = 0, buses = null, mix = { eng: 1, fx: 1, mus: 0.6 };
  const J = { r: 0, thr: 0, gear: 0, popT: 0, cutT: 0, blipT: 0, jerkT: 0, att: 1, drs: false, last: 0, id: null, dead: 0, bangs: 0, blows: 0, flaps: 0 };          // état du moteur du joueur entre deux images
  function ensure() {
    if (ctx || !ok) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { ok = false; return null; }
      ctx = new AC(); master = ctx.createGain(); master.gain.value = vol * 0.5;
      /* limiteur : vingt voitures, un choc et la foule en même temps ne saturent plus les enceintes */
      const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.14; master.connect(lim); lim.connect(ctx.destination);
      buses = { eng: ctx.createGain(), fx: ctx.createGain(), mus: ctx.createGain() }; for (const k in buses) { buses[k].gain.value = mix[k]; buses[k].connect(master); }       // volumes séparés : moteur, effets, musique
      noise = noiseOf(ctx);
      /* audit 8 (lot H) : un vrai moteur par catégorie (14c-moteurs.js), les quatre voitures les plus proches chacune avec le sien (avant : une
         seule), les pneus et la route, et l'écho des murs et des tunnels */
      { const d = ctx.createDelay(0.25), g = ctx.createGain(), fb = ctx.createGain(), f = ctx.createBiquadFilter(); g.gain.value = 0; fb.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 2600; d.connect(f); f.connect(g); f.connect(fb); fb.connect(d); g.connect(buses.eng); echo = { in: d, d, g, fb, f }; }
      const wet = ctx.createGain(); wet.connect(buses.eng); wet.connect(echo.in);
      engP = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); engP.connect(wet); roadG = ctx.createGain(); roadG.connect(buses.fx);
      /* en salle (05sb-salles.js), les pneus résonnent aussi : sans moteur à essence, c'est eux qu'on entend */
      const gom = ctx.createGain(); gom.connect(buses.fx); echo.send = ctx.createGain(); echo.send.gain.value = 0; echo.send.connect(echo.in); gom.connect(echo.send); roadG.connect(echo.send);
      eng = Moteurs.voice(ctx, engP, false); road = Moteurs.route(ctx, roadG); skid = Moteurs.gomme(ctx, gom); opp = [];
      for (let i = 0; i < 4; i++) { const pn = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); pn.connect(wet); opp.push({ v: Moteurs.voice(ctx, pn, true), pn, c: null, gear: 0, cutT: 0 }); }
      const mk = (type, freq, q) => { const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true; const ff = ctx.createBiquadFilter(); ff.type = type; ff.frequency.value = freq; ff.Q.value = q; const gg = ctx.createGain(); gg.gain.value = 0; src.connect(ff); ff.connect(gg); gg.connect(buses.fx); src.start(); return { f: ff, g: gg }; };
      rumble = mk('lowpass', 220, 0.7);                    // grondement du peloton
    } catch (e) { ok = false; ctx = null; eng = road = rumble = opp = skid = null; }
    return ctx;
  }
  const live = () => ctx && ctx.state === 'running' && vol > 0 && !held;
  function gesture() { if (!ok) return; ensure(); if (ctx && ctx.state === 'suspended' && !held) ctx.resume().catch(() => {}); }
  function setVolume(v) { vol = v; if (ctx && master) master.gain.setTargetAtTime(v * 0.5, ctx.currentTime, 0.05); }
  function hold(on) {                 // pause : on coupe tout
    held = on; if (on && typeof Voice !== 'undefined') Voice.cancel();
    if (!ctx) return;
    try { if (on) ctx.suspend(); else if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } catch (e) {}
  }
  /* l'oreille est à la place de la caméra (retransmission, replay) : une voiture qui passe arrive, monte, puis s'éloigne en baissant d'un ton */
  const earS = { x: 0, z: 0, vx: 0, vz: 0, th: 0, rate: 1, rp: false, ok: false };
  function ear(cam, dt, rate, rp) {
    const m = cam.matrixWorld.elements, e = earS, x = cam.position.x, z = cam.position.z; let vx = dt > 1e-4 ? (x - e.x) / dt : 0, vz = dt > 1e-4 ? (z - e.z) / dt : 0;
    if (!e.ok || Math.hypot(vx, vz) > 130) vx = vz = 0;          // changement de plan : pas d'effet Doppler
    const k = e.ok ? 0.25 : 1; e.vx += (vx - e.vx) * k; e.vz += (vz - e.vz) * k; e.x = x; e.z = z; e.th = Math.atan2(-m[8], -m[10]); e.rate = rate || 1; e.rp = !!rp; e.ok = true; return e;
  }
  /* le moteur d'une voiture : celui de son modèle s'il en a un à lui (05s-modeles.js), sinon celui de sa catégorie */
  const engOf = (c) => { const k = Modeles.snd(c.kind, c.mdl); return MOTEURS[k] ? k : c.kind; };
  /* appelé à chaque image. p : la voiture qu'on écoute ; running : elle roule ; idle : moteur en marche sur la grille ; at : l'oreille est à la caméra (voir ear) */
  function update(p, cars, running, idle, at) {
    if (!live() || !eng) return;
    const t = ctx.currentTime, dt = clamp(t - J.last, 0, 0.1), v = Math.hypot(p.vx, p.vz), E = Moteurs.of(engOf(p)), rp = !!(at && at.rp), sp = rp ? clamp(Math.sqrt(at.rate), 0.32, 2) : 1; J.last = t; if (!at) earS.ok = false;          // ralenti : tout descend d'une octave ou deux
    const Lx = at ? at.x : p.x, Lz = at ? at.z : p.z, Lvx = at ? at.vx : p.vx, Lvz = at ? at.vz : p.vz, Lth = at ? at.th : p.th, dopOf = (c, dx, dz, d) => 343 / clamp(343 + ((c.vx - Lvx) * dx + (c.vz - Lvz) * dz) / d, 250, 450), panOf = (dx, dz, d) => Miroir.s * clamp(-(dx * Math.cos(Lth) - dz * Math.sin(Lth)) / Math.max(d, 4), -0.9, 0.9);
    if (J.id !== p) { J.id = p; J.r = 0; J.thr = 0; J.gear = p.gear || 0; J.drs = !!p.drs; J.dead = 0; }
    eng.set(engOf(p));
    for (const c of cars) if (Moteurs.prepare(ctx, engOf(c))) break;          // les moteurs du peloton se calculent d'avance, un morceau par image : pas de saccade quand une autre catégorie approche
    /* ---- régime et charge ---- */
    const dry = !rp && (p.out || p.gone || (Phys.fuel && p.fuel != null && p.fuel <= 0)), cock = at ? 0 : ChaseCam.mode === 3 ? 1 : ChaseCam.mode >= 2 ? 0.5 : 0, inp = idle && p === Game.player && !p.ai ? Input.state.throttle || 0 : 0;
    let r = running ? clamp(((p.rpm == null ? v / 75 : p.rpm) - 0.18) / 0.82, 0, 1.06) : 0, thr = running ? p.thr || 0 : 0;
    if (idle) { r = 0.62 * inp * (inp > 0.7 && (t * 11) % 1 < 0.4 ? 0.9 : 1); thr = inp; }          // sur la grille, le joueur fait monter le régime (limiteur de départ)
    else if (running && p.gear <= 1 && thr > 0.3 && v < 16) r = Math.max(r, 0.5 * thr * (1 - v / 16) + r * v / 16);          // l'embrayage patine : le moteur ne repart pas du ralenti
    if (p.air) r = Math.min(1.02, r + 0.3 * thr);          // roues en l'air : le moteur s'emballe
    const up = r > J.r, tau = idle ? (up ? 0.12 : 0.28) : 0.035; J.r += (r - J.r) * (1 - Math.exp(-dt / tau));
    if (running && p.gear !== J.gear) {          // rapport : coupure en montant, coup de gaz en descendant
      if (J.gear && p.gear) { if (p.gear > J.gear) { J.cutT = t + E.cut; J.jerkT = t + E.cut; if (E.cut) shiftClick(1); if (E.pop >= 0.5 && thr > 0.8 && E.cut < 0.1) bang(0.14 * E.pop, 1500); } else { J.blipT = t + 0.13; if (E.cut) shiftClick(-1); } }
      J.gear = p.gear;
    }
    const pz = !rp && p.pz && p.pz.eng > 25 ? (p.pz.eng - 25) / 75 : 0, miss = (E.miss || 0) + pz * 0.28, lim = running && !rp && thr > 0.5 && ((p.manual && p.rpm >= 0.995) || (p.limiter && v > 6)), ph = (t * (p.limiter ? 13 : 18)) % 1;
    const cut = t < J.cutT || (lim && ph < 0.45) || (miss > 0 && Math.random() < miss), load = t < J.blipT ? Math.max(thr, 0.75) : thr;
    J.dead = clamp(J.dead + (dry ? dt / 0.9 : -dt / 0.4), 0, 1);          // moteur mort : il s'éteint en tombant dans les tours
    const jk = t - J.jerkT, jerk = jk > 0 && jk < 0.5 ? 0.022 * Math.exp(-jk / 0.13) * Math.sin(jk * 62) : 0;          // le rapport s'enclenche : la transmission encaisse et le régime vibre un instant
    const sv = p.sndVar | 0, d0 = at ? Math.max(1, Math.hypot(p.x - Lx, p.z - Lz)) : 0, att = at ? 1 / (1 + Math.pow(d0 / 34, 1.5)) : 1, vm = (running || idle ? (idle ? 0.36 : 0.23) : 0) * (1 - J.dead) * att; J.att = att;          // variante choisie dans la personnalisation : grave ou rageur
    eng.run({ r: J.r * (1 - 0.7 * J.dead) + (t < J.blipT ? 0.1 : 0) + jerk * thr, load, vol: vm, dop: at ? dopOf(p, p.x - Lx, p.z - Lz, d0) : 1, far: at ? clamp(12000 - d0 * 75, 1500, 12000) : 0, tone: (sv === 1 ? 0.84 : sv === 2 ? 1.12 : 1) * sp, bright: sv === 2 ? 1.35 : sv === 1 ? 0.78 : 1, damp: cock, dt, cut, tc: 0.022, tcv: cut || lim ? 0.007 : 0.03 });
    if (engP.pan) engP.pan.setTargetAtTime(at ? panOf(p.x - Lx, p.z - Lz, d0) : 0, t, 0.05); roadG.gain.setTargetAtTime(at ? 1 / (1 + Math.pow(d0 / 16, 1.6)) : 1, t, 0.06);
    /* lever de pied : décharge du turbo, détonations (franches et longues avec l'anti-retard du rallycross) */
    if (running && !dry && J.thr > 0.75 && thr < 0.25 && t - J.popT > 0.4) {
      J.popT = t; if (E.turbo && eng.spool > 0.45) { J.blows++; Moteurs.blow(ctx, engP, t, att * 0.16 * E.turbo[2] * eng.spool, E.flut); }
      if (J.r > 0.5 && Math.random() < 0.35 + E.pop) pops(1 + Math.round(E.pop * 3 + Math.random() * 2));
    } else if (running && !dry && thr < 0.15 && J.r > 0.35 && v > 8 && t - J.popT > 0.09 && Math.random() < dt * (E.pop >= 1 ? 5 : E.four ? 9 : 1.1 * E.pop)) { J.popT = t; bang(E.four ? 0.07 : 0.12 * E.pop, E.four ? 2200 : 900); }
    J.thr = thr;
    /* ---- pneus, route, aileron ---- */
    if (running && !p.gone) {
      const gr = carPerf(p).grip * (p.surface === 1 ? PH.gripApron : 1), beta = v > 2 ? Math.atan2(Math.abs(sideSpeed(p)), Math.abs(p.vf || 0) + 0.5) * 57.3 : 0, acc = thr > 0.6 && p.gear <= 1 && v < 13 && v > 0.4 && p.manual !== 2 ? thr * (1 - v / 13) * clamp((p.P.accel || 8) / 9, 0, 1.2) : 0, own = p.pj;
      const s = own ? own.s : 0, dirt = Track.dirt || (Track.dirtAt && Track.dirtAt(s)), kerb = own && p.surface <= 1 && !dirt ? Track.kerbAt(s, own.lat) : false;
      road.run({ kind: p.kind, v, beta: dirt ? beta : Math.max(0, beta - 0.85 * (p.P.ap || 0)), tx: dirt ? 0 : p.tx || 0, load: Math.abs(p.aLat || 0) / Math.max(4, gr), side: sideSpeed(p), front: Math.abs(p.steer || 0) > 0.7 && (p.tx || 0) < 1.3, brk: v > 5 ? p.brk || 0 : 0, lock: p.lockK || 0, spin: Math.max(acc, p.spinK || 0), surf: p.surface | 0, dirt, wet: dirt || !(Weather.wet > 0) ? 0 : wetAt(p), kerb, flat: !rp && !!p.flat, drs: !rp && !!p.drs, draft: at ? 0 : p.draft || 0, scrape: rp ? 0 : p.scrapeSpd || 0, soft: !!p.scrapeSoft, air: !!p.air, damp: cock });
      if (!rp && !!p.drs !== J.drs) { J.drs = !!p.drs; J.flaps++; Moteurs.flap(ctx, buses.fx, t, J.drs, clamp(v / 45, 0.4, 1)); }
    } else road.quiet();
    /* ---- murs, tunnels et salles : le son revient ---- */
    { let g = 0, d = 0.03, fb = 0, lp = 2600, sd = 0; const R = running && Salles.echo(p); if (R) { g = R.g; d = R.d; fb = R.fb; lp = R.lp; sd = 0.8; } else if (running && p.pj && Track.total) { const s = p.pj.s; if (typeof trackTunnel === 'function' && trackTunnel(s)) { g = 0.5; d = 0.055; fb = 0.55; } else { const w = Math.min(Math.abs(Barriers.outer(s) - p.pj.lat), Math.abs(Barriers.inner(s) - p.pj.lat)); g = 0.3 * clamp(1 - (w - 1) / 9, 0, 1); d = 0.004 + 2 * clamp(w, 0, 20) / 343; } }
      echo.g.gain.setTargetAtTime(g, t, 0.12); echo.fb.gain.setTargetAtTime(fb, t, 0.12); echo.d.delayTime.setTargetAtTime(d, t, 0.15); echo.f.frequency.setTargetAtTime(lp, t, 0.3); echo.send.gain.setTargetAtTime(sd, t, 0.2); }
    /* ---- les autres ---- : grondement du peloton, et les quatre plus proches (90 m) chacun avec son moteur, sa place et son effet Doppler */
    let near = 0; const N = [];
    for (const c of cars) if (c !== p && !c.gone && !c.absent) { const dx = c.x - Lx, dz = c.z - Lz, d2 = dx * dx + dz * dz; if (d2 < 3600) near += 1 - Math.sqrt(d2) / 60; if (running && d2 < 8100 && !(c.out && !rp && Math.hypot(c.vx, c.vz) < 1)) { let i = N.length; while (i && N[i - 1].d2 > d2) i--; N.splice(i, 0, { c, d2, dx, dz }); if (N.length > 4) N.pop(); } }
    rumble.g.gain.setTargetAtTime(running && E.fire ? Math.min(0.09, near * 0.01) * clamp(v / 40, 0, 1) : 0, t, 0.2);
    for (const o of opp) if (o.c && !N.some((n) => n.c === o.c)) o.c = null;
    for (const n of N) if (!opp.some((o) => o.c === n.c)) { const o = opp.find((x) => !x.c); if (o) { o.c = n.c; o.fresh = true; o.gear = n.c.gear; o.cutT = 0; o.v.set(engOf(n.c)); } }
    for (const o of opp) {
      if (!o.c) { o.v.quiet(0.12); continue; }
      if (o.c.gear !== o.gear) { if (o.c.gear > o.gear && o.gear) o.cutT = t + Moteurs.of(engOf(o.c)).cut; o.gear = o.c.gear; }          // eux aussi passent leurs rapports
      const n = N.find((x) => x.c === o.c), c = o.c, d = Math.max(1, Math.sqrt(n.d2)), dop = dopOf(c, n.dx, n.dz, d), th = c.out && !rp ? 0 : c.thr == null ? 0.7 : c.thr;
      const ahead = (n.dx * Math.sin(c.th) + n.dz * Math.cos(c.th)) / d, cr = clamp(((c.rpm == null ? Math.hypot(c.vx, c.vz) / 75 : c.rpm) - 0.18) / 0.82, 0, 1.03);          // devant nous, son échappement nous regarde
      o.v.run({ r: cr, load: th, vol: 0.19 * (1 + 0.25 * ahead) / (1 + Math.pow(d / (at ? 26 : 11), 1.5)) * clamp((90 - d) / 25, 0, 1), dop, tone: sp * (1 + (((c.idx || 0) * 7) % 9 - 4) * 0.004), far: clamp(9000 - d * 85, 1200, 9000) * (1 - 0.5 * cock), damp: 0, cut: t < o.cutT, tc: o.fresh ? 0.002 : 0.035, tcv: t < o.cutT ? 0.01 : 0.05 }); o.fresh = false;
      if (o.pn.pan) o.pn.pan.setTargetAtTime(panOf(n.dx, n.dz, d), t, 0.05);
    }
    /* celui qui dérape ou bloque ses roues tout près : sa gomme crie aussi */
    let hot = 0, hn = null; if (!Track.dirt) for (const n of N) { const c = n.c, v2 = Math.hypot(c.vx, c.vz), C = CRISSE[c.kind] || CRISSE.stock; if (v2 < 5 || c.surface > 1 || c.air) continue; const b = Math.atan2(Math.abs(c.vl || 0), Math.abs(c.vf || 0) + 0.5) * 57.3 - 0.85 * (c.P.ap || 0), k = clamp((b - C[2] - 2) / (C[3] - C[2]), 0, 1) * clamp(v2 / 14, 0, 1) / (1 + Math.pow(Math.sqrt(n.d2) / (at ? 26 : 12), 1.5)); if (k > hot) { hot = k; hn = n; } }
    if (hn) { const C = CRISSE[hn.c.kind] || CRISSE.stock, d = Math.max(1, Math.sqrt(hn.d2)); skid.run(hot, C[0] * (0.84 + 0.2 * hot) * dopOf(hn.c, hn.dx, hn.dz, d) * sp, C[1], C[4] * 0.36, 1 - clamp((Weather.wet > 0 ? wetAt(hn.c) : 0) * 1.25, 0, 1), panOf(hn.dx, hn.dz, d)); } else skid.quiet();
  }
  function thud(vn) {                 // choc : souffle de bruit + coup sourd
    if (!live()) return; const t = ctx.currentTime; if (t - lastThud < 0.06) return; lastThud = t;
    const a = clamp(vn / 22, 0.15, 1);
    const src = ctx.createBufferSource(); src.buffer = noise; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500 + 900 * a;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.5 * a, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    src.connect(f); f.connect(g); g.connect(buses.fx); src.start(t, Math.random() * 0.5, 0.4);
    const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25);
    og.gain.setValueAtTime(0.7 * a, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(og); og.connect(buses.fx); o.start(t); o.stop(t + 0.35);
  }
  function beep(freq, dur, v, type) {
    if (!live()) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(buses ? buses.fx : master); o.start(t); o.stop(t + dur + 0.02);
  }
  /* ratés à l'échappement */
  const bang = (v, f) => { if (live()) { J.bangs++; Moteurs.bang(ctx, engP, ctx.currentTime, v * J.att, f); } };
  function pops(n) { if (!live()) return; for (let i = 0, t = ctx.currentTime; i < n; i++, t += 0.045 + Math.random() * 0.08) { J.bangs++; Moteurs.bang(ctx, engP, t, (0.14 + Math.random() * 0.12) * J.att, 900); } }
  /* garage : écouter le moteur de sa catégorie (montée en régime, lever de pied) avec la variante choisie */
  let revV = null, revN = 0;
  function rev(kind, sv) {
    if (!live()) return; if (!revV) revV = Moteurs.voice(ctx, buses.eng, false); const V = revV, E = Moteurs.of(kind), id = ++revN, t0 = ctx.currentTime; let last = t0, r = 0, blown = false; V.set(kind);
    const tick = () => {
      if (id !== revN) return; if (!live()) { V.quiet(0.05); return; } const u = ctx.currentTime - t0, on = u < 0.35 ? 0 : u < 1.5 ? 1 : u < 1.75 ? 0 : u < 2.35 ? 1 : 0, dt = clamp(ctx.currentTime - last, 0, 0.1); last = ctx.currentTime;
      if (u > 3.3) { V.quiet(0.12); return; } r += ((on ? 1 : 0) - r) * (1 - Math.exp(-dt / (on ? 0.42 : 0.5)));
      if (!on && u > 2.35 && !blown) { blown = true; if (E.turbo) Moteurs.blow(ctx, buses.eng, ctx.currentTime, 0.14 * E.turbo[2], E.flut); if (E.pop) pops(1 + Math.round(E.pop * 3)); }
      V.run({ r, load: on, vol: 0.17 * (u > 3 ? Math.max(0, (3.3 - u) / 0.3) : 1), tone: sv === 1 ? 0.84 : sv === 2 ? 1.12 : 1, bright: sv === 2 ? 1.35 : sv === 1 ? 0.78 : 1, dt }); setTimeout(tick, 25);
    }; tick();
  }
  function shiftClick(d) { if (!live()) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = d > 0 ? 2400 : 1600; f.Q.value = 4; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); s.connect(f); f.connect(g); g.connect(buses.fx); s.start(t, Math.random() * 0.5, 0.06); }
  function setMix(m) { Object.assign(mix, m); if (buses) for (const k in buses) buses[k].gain.setTargetAtTime(mix[k] * (k === 'fx' ? 1 : duckK), ctx.currentTime, duckK < 1 ? 0.08 : 0.25); }
  /* une voix parle : le moteur et la musique baissent un peu, puis remontent (14d-voix.js) */
  let duckK = 1; function duck(k) { if (k !== duckK) { duckK = k; setMix({}); } }
  const horn = () => { beep(440, 0.45, 0.25, 'square'); setTimeout(() => beep(349, 0.45, 0.25, 'square'), 450); };      // drapeau jaune
  const chime = () => { beep(880, 0.12, 0.18); setTimeout(() => beep(1320, 0.2, 0.18), 110); };                          // argent gagné
  return { gesture, setVolume, setMix, duck, hold, update, ear, rev, thud, beep, horn, chime, live, shift: shiftClick, pops, api: () => (ctx ? { ctx, master, noise, eng: buses.eng, fx: buses.fx, mus: buses.mus } : null), get mix() { return mix; }, get state() { return ctx ? ctx.state : (ok ? 'none' : 'unsupported'); }, get volume() { return vol; }, get stat() { return J; } };
})();

/* mini-carte : le tracé, les voitures (le joueur cerclé de blanc), le tracé passe au jaune sous drapeau jaune */
const MiniMap = (() => {
  let cv = null, g = null, pts = null, haut = 0, S = 1, W = 0, H = 0, ox = 0, oz = 0, dpr = 1;
  function init() {
    cv = $('minimap'); if (!cv || !cv.getContext) return;
    g = cv.getContext('2d'); dpr = Math.min(window.devicePixelRatio || 1, 2);
    const big = !document.body.classList.contains('touch'), compact = window.innerHeight <= 460;          // B51 : petit écran en hauteur, mini-carte compacte 84 px au lieu de disparaître (la taille inline écrasait la règle CSS)
    const w = compact ? 84 : big ? 224 : 132, h = compact ? 84 : big ? 156 : 80; cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = w * dpr; cv.height = h * dpr; W = cv.width; H = cv.height;
    const f = {}; pts = []; const n = 180;
    for (let i = 0; i < n; i++) { Track.frame(i * Track.total / n, f); pts.push([f.x, f.z, Track.etages ? Track.elevAt(i * Track.total / n) : 0]); }
    haut = Track.etages ? Math.max(...pts.map((q) => q[2])) / 2 : 0;
    const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[1]), pad = (big ? 20 : 13) * dpr;
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    S = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (z1 - z0)); ox = (W - S * (x1 - x0)) / 2 - S * x0; oz = (H - S * (z1 - z0)) / 2 - S * z0;
  }
  const X = (x) => (Miroir.s > 0 ? ox + S * x : W - ox - S * x), Z = (z) => oz + S * z;
  function draw(G) {
    if (!g || document.body.classList.contains('nomap')) return;
    g.clearRect(0, 0, W, H);
    g.lineJoin = 'round'; if (haut) { etages(G); return; } g.beginPath();
    for (let i = 0; i <= pts.length; i++) { const q = pts[i % pts.length]; if (i) g.lineTo(X(q[0]), Z(q[1])); else g.moveTo(X(q[0]), Z(q[1])); }
    g.lineWidth = 8 * dpr; g.strokeStyle = G.race.flag === 'yellow' && !G.race.rolling ? '#a8872a' : '#4b525e'; g.stroke();
    g.lineWidth = 5 * dpr; g.strokeStyle = G.race.flag === 'yellow' && !G.race.rolling ? '#ffd23f' : '#767e8c'; g.stroke();
    /* zones d'aileron en vert, le long du tracé ; secteurs : un trait et leur numéro, sauf là où l'on n'en chronomètre pas */
    const L = Track.total, D = G.curDisc || {}, f = {};
    if (G._drsOn) { g.lineWidth = 5 * dpr; g.strokeStyle = UIC.good(); for (const z of Drs.zones()) { const u = Track.wrap(z.b - z.a), n = Math.ceil(u / L * pts.length) + 1; g.beginPath(); for (let i = 0; i <= n; i++) { Track.frame(Track.wrap(z.a + u * i / n), f); if (i) g.lineTo(X(f.x), Z(f.z)); else g.moveTo(X(f.x), Z(f.z)); } g.stroke(); } }
    const trait = (s, e, c) => { Track.frame(s, f); const nx = Miroir.s * Math.cos(f.th) * e, nz = -Math.sin(f.th) * e; g.lineWidth = 2 * dpr; g.strokeStyle = c; g.beginPath(); g.moveTo(X(f.x) - nx, Z(f.z) - nz); g.lineTo(X(f.x) + nx, Z(f.z) + nz); g.stroke(); };
    if (!NO_SECTORS.has(D.id) && !Track.dirt) {
      g.font = '800 ' + (H > 100 * dpr ? 10 : 8) * dpr + 'px Barlow,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let k = 0; k < 3; k++) {
        if (k) trait(k * L / 3, 5 * dpr, '#dfe6f2'); Track.frame((k + 0.5) * L / 3, f); const e = (H > 100 * dpr ? 12 : 9) * dpr; let nx = Miroir.s * Math.cos(f.th), nz = -Math.sin(f.th);
        if ((X(f.x) - W / 2) * nx + (Z(f.z) - H / 2) * nz < 0) { nx = -nx; nz = -nz; }          // le numéro à l'extérieur du tracé
        g.fillStyle = 'rgba(233,238,246,.8)'; g.fillText('S' + (k + 1), clamp(X(f.x) + nx * e, 7 * dpr, W - 7 * dpr), clamp(Z(f.z) + nz * e, 6 * dpr, H - 6 * dpr));
      }
    }
    trait(0, 6 * dpr, '#fff');          // ligne d'arrivée
    for (const c of G.cars) {
      if (c.gone || c === G.player) continue;
      g.fillStyle = hex6(c.color); g.beginPath(); g.arc(X(c.x), Z(c.z), 2.4 * dpr, 0, 6.2832); g.fill();
    }
    const p = G.player; g.fillStyle = '#ffc400'; g.strokeStyle = '#fff'; g.lineWidth = 1.6 * dpr; g.beginPath(); g.arc(X(p.x), Z(p.z), 4 * dpr, 0, 6.2832); g.fill(); g.stroke();
  }
  /* deux étages (05sc-etages.js) : l'étage du bas, puis celui du haut par-dessus ; celui où tu roules est clair, l'autre est sombre, et ses karts sont de petits points creux */
  function etages(G) {
    const n = pts.length, la = (p) => (Track.elevAt(p.pj.s) > haut ? 1 : 0), moi = la(G.player), J = G.race.flag === 'yellow' && !G.race.rolling, dot = (c, r, plein) => { g.beginPath(); g.arc(X(c.x), Z(c.z), r * dpr, 0, 6.2832); if (plein) { g.fillStyle = hex6(c.color); g.fill(); } else { g.strokeStyle = hex6(c.color); g.lineWidth = 1.3 * dpr; g.stroke(); } };
    for (const et of [0, 1]) {
      g.beginPath(); let on = false; for (let i = 0; i <= n; i++) { const q = pts[i % n], k = q[2] > haut ? 1 : 0, p = pts[(i + n - 1) % n]; if (k === et || (i && (p[2] > haut ? 1 : 0) === et)) { if (on) g.lineTo(X(q[0]), Z(q[1])); else g.moveTo(X(q[0]), Z(q[1])); on = k === et; } else on = false; }
      const ici = et === moi; g.lineWidth = 8 * dpr; g.strokeStyle = et ? '#12161f' : '#2a303a'; g.stroke(); g.lineWidth = 5 * dpr; g.strokeStyle = ici ? (J ? '#ffd23f' : '#aab4c4') : J ? '#7a6422' : '#4a5260'; g.stroke();
      if (!et) { const f = {}; Track.frame(0, f); g.fillStyle = '#fff'; g.fillRect(X(f.x) - 1 * dpr, Z(f.z) - 5 * dpr, 2 * dpr, 10 * dpr); }
      for (const c of G.cars) if (!c.gone && c !== G.player && la(c) === et) dot(c, 2.4, ici);
    }
    const p = G.player; g.fillStyle = '#ffc400'; g.strokeStyle = '#fff'; g.lineWidth = 1.6 * dpr; g.beginPath(); g.arc(X(p.x), Z(p.z), 4 * dpr, 0, 6.2832); g.fill(); g.stroke();
  }
  return { init, draw };
})();

/* ---------- réglages (menu RÉGLAGES et CALIBRAGE) : chaque option = index dans `opts`, sauvegardé avec la progression ----------
   g : groupe d'affichage · only : visible seulement en course rapide (quick), en carrière (career) ou si l'écran est tactile (touch) */
const SKILL_PRESETS = [[10, 'Débutant'], [30, 'Amateur'], [50, 'Confirmé'], [70, 'Expert'], [90, 'Légende']];      // niveau des adversaires (0-100)
const SETTINGS = [
  { key: 'skill', g: 'race', only: 'quick', type: 'range', label: 'Niveau des adversaires', hint: 'De 0 (débutant) à 100 (légende) : allure, erreurs et gains', opts: SKILL_PRESETS },
  { key: 'phys', g: 'race', only: 'quick', label: 'Mode de conduite', hint: 'Facile : la voiture accroche plus et pardonne, sans essence ni chaleur des pneus à surveiller · Réaliste : les performances de la vraie catégorie, tout compte', opts: ['Facile', 'Réaliste'] },
  { key: 'weather', g: 'race', only: 'quick', label: 'Météo', hint: 'Variable : la pluie peut arriver en cours de course. Éclaircie : départ mouillé, puis la piste sèche', opts: ['Sec', 'Variable', 'Pluie', 'Éclaircie'] },
  { key: 'disc', g: 'race', only: 'quick', label: 'Discipline', hint: 'Chaque discipline a sa voiture et ses circuits (un circuit non autorisé est remplacé)', opts: ['Stock-car', 'Pick-up', 'Modifieds (terre)', 'Anciennes (années 70)', 'Hypercars'] },
  { key: 'track', g: 'race', only: 'quick', label: 'Circuit', hint: 'Forme du circuit de la course rapide (la durée de course reste la même)', opts: ['Short track', 'Ovale moyen', 'Superspeedway', 'Roval', 'Terre battue', 'Tri-ovale', 'Circuit en 8', 'Circuit routier'] },
  { key: 'laps', g: 'race', label: 'Durée de course', hint: 'En minutes, ou en % de la vraie distance (100 % ≈ 1 à 3 h) · course suivante', opts: ['5 min', '7 min', '10 min', '5 %', '10 %', '25 %', '50 %', '100 %'] },
  { key: 'formation', g: 'race', label: 'Tour de formation', hint: 'Monoplaces, GT, tourisme et camions : tour derrière la voiture de sécurité puis retour sur la grille ; endurance et ovale : tour de lancement complet. Courses de 3 tours et plus, pas en ligne ni au drapeau', opts: ['Non', 'Oui'] },
  { key: 'qualyFmt', g: 'race', label: 'Format des qualifications', hint: 'Course rapide. Un tour lancé · deux manches d\'un tour (les 10 meilleurs en 2e manche) · élimination en direct Q1, Q2, Q3 · celui de la série choisie (Q1/Q2/Q3, Fast 12 et Fast 6, hyperpole, manches…). En carrière, toujours celui de la série.', opts: ['Un tour', 'Deux manches', 'Élimination', 'Format de la série'] },
  { key: 'qdur', g: 'race', label: 'Durée des qualifications', hint: 'Compressées : quelques tours de référence par partie. Réelles : les vraies minutes (Q1 18, Q2 15, Q3 12 ; hyperpole 15/10 ; kart 8) — au garage, le temps s\'accélère quand tu attends.', opts: ['Compressées', 'Durées réelles'] },
  { key: 'practice', g: 'race', label: 'Essais libres avant les qualifications', hint: 'Monoplaces et endurance : une séance libre courte pour apprendre le circuit et régler la voiture, avant les qualifications. Bouton Passer si tu es pressé.', opts: ['Non', 'Courts', 'Longs'] },
  { key: 'feAtk', g: 'race', label: 'Mode attaque (Formule électrique)', hint: 'À activer en passant dans la zone d\'activation, hors trajectoire : puissance en plus, mais chaque activation est obligatoire, sinon pénalité de temps à l\'arrivée.', opts: ['2 × 45 s, obligatoires', '1 × 90 s, obligatoire', '3 × 30 s, obligatoires', 'Libre, sans obligation'] },
  { key: 'relay', g: 'race', label: 'Relais de pilotes (endurance)', hint: 'Sur les courses longues de GT, proto et hyper : tu partages la voiture avec un coéquipier, changement de pilote aux stands.', opts: ['Non', 'Oui'] },
  { key: 'redflag', g: 'race', label: 'Drapeau rouge', hint: 'Après un gros accident, la course est interrompue : réparations et pneus au choix, puis nouveau départ', opts: ['Non', 'Oui'] },
  /* audit 8 (lot D) : aileron mobile (15n-race.js, Drs) */
  { key: 'drs', g: 'race', label: 'DRS (aileron mobile)', hint: 'Grand Prix : à la touche, tu l\'ouvres toi-même quand il est autorisé (X, bouton X de la manette, ou le repère DRS au doigt) ; automatique, il s\'ouvre tout seul. Époque 2026 : les ailerons passent seuls en mode ligne droite', opts: ['Désactivé', 'Automatique', 'À la touche'] },
  { key: 'p2p', g: 'race', label: 'Push-to-pass (monoplaces d\'ovale)', hint: 'Un surplus de puissance à la touche du DRS, une réserve de secondes par course (environ 12 % de la durée de course)', opts: ['Non', 'Oui'] },
  { key: 'vif', g: 'race', label: 'Circuit vivant', hint: 'Pendant la course, une barrière se déplace, une moitié de pont se lève ou un raccourci s\'ouvre, et c\'est annoncé. Pas en ligne, ni en contre-la-montre', opts: ['Non', 'Oui'] },
  { key: 'limits', g: 'race', label: 'Limites de piste', hint: 'Circuits routiers : couper un virage = avertissement ; au 4e, pénalité', opts: ['Non', 'Oui'] },
  { key: 'ballast', g: 'race', label: 'Lest des vainqueurs (carrière)', hint: '10 kg par victoire de la saison, 50 kg au plus (moins pour une petite voiture) : la voiture accélère, freine et tourne un peu moins bien', opts: ['Non', 'Oui'] },
  { key: 'revgrid', g: 'race', label: 'Grille inversée (carrière)', hint: 'À la course principale, les 8 premiers des qualifications (ou du championnat, sans qualifications) partent dans l\'ordre inverse', opts: ['Non', 'Oui'] },
  { key: 'teamOrders', g: 'race', label: 'Ordres d\'équipe (carrière)', hint: 'Le 2e pilote laisse passer le 1er quand ils se suivent. Dans ton écurie : ta consigne. Ne pas obéir mécontente l\'écurie', opts: ['Non', 'Oui'] },
  { key: 'aiAdapt', g: 'race', only: 'quick', label: 'IA adaptative', hint: 'Après chaque course : podium, adversaires 3 points plus forts ; dernier tiers, 3 points plus faibles', opts: ['Non', 'Oui'] },
  { key: 'chaos', g: 'race', label: 'Erreurs de l\'IA', hint: 'Sorties de piste et accrochages entre adversaires', opts: ['Rares', 'Normales', 'Fréquentes'] },
  { key: 'clutch', g: 'drive', label: 'Embrayage au départ', hint: 'Boîte manuelle, départ arrêté : dose les gaz aux feux (trop = patinage, pas assez = calage)', opts: ['Non', 'Oui'] },
  { key: 'qualy', g: 'race', label: 'Qualifications', hint: 'Un tour lancé seul en piste décide de la grille', opts: ['Non', 'Oui'] },
  { key: 'stages', g: 'race', label: 'Manches et prolongation (stock-cars)', hint: 'Stock-cars : course en 3 manches (points au top 10), pas d\'arrivée sous drapeau jaune', opts: ['Non', 'Oui'] },
  { key: 'pitmode', g: 'assist', label: 'Arrêts aux stands', hint: 'Pilotés : tu entres dans la voie, limiteur (E, Y à la manette, bouton au doigt), arrêt dans ta boîte · Automatiques : le pilote auto s\'en charge', opts: ['Automatiques', 'Pilotés'] },
  { key: 'pitgame', g: 'assist', label: 'Mini-jeu des mécanos', hint: 'Appuie (E, Y à la manette, bouton au doigt) quand le curseur est dans la zone verte pour gagner du temps', opts: ['Non', 'Oui'] },
  { key: 'dmg', g: 'race', label: 'Dégâts', hint: 'Réalisme des chocs', opts: ['Légers', 'Réalistes', 'Extrêmes'] },
  { key: 'coach', g: 'race', only: 'career', label: 'Adaptation automatique', hint: 'À la fin de chaque saison, ton classement rend les adversaires un peu plus rapides ou plus lents (2 % au plus)', opts: ['Non', 'Oui'] },
  { key: 'assist', g: 'assist', label: 'Aide à la direction', hint: 'Garde ton couloir quand tu lâches la direction ; elle s\'efface dès que tu braques · Réduit aussi tes dégâts juste après le départ', opts: ['Aucune', 'Légère', 'Forte'] },
  { key: 'brakeA', g: 'assist', label: 'Aide au freinage', hint: 'Légère : coupe le gaz quand tu arrives trop vite dans un virage · Forte : freine aussi à ta place', opts: ['Aucune', 'Légère', 'Forte'] },
  { key: 'abs', g: 'assist', label: 'ABS', hint: 'Sans : pédale à fond, les roues se bloquent, la voiture tire tout droit et use ses pneus ; juste avant, elle freine un peu plus fort. Pour une manette ou un pédalier · Sans effet sur terre, en drift et en rallycross', opts: ['Non', 'Oui'] },
  { key: 'tc', g: 'assist', label: 'Antipatinage', hint: 'Sans : trop de gaz au départ ou en sortie de virage lent, les roues patinent et l\'arrière s\'échappe ; bien dosée, la voiture relance un peu mieux. Pour une manette ou un pédalier · Sans effet sur terre, en drift et en rallycross', opts: ['Sans', 'Moyen', 'Complet'] },
  { key: 'rline', g: 'assist', label: 'Trajectoire au sol', hint: 'La meilleure ligne, dessinée sur la piste : vert, accélère · jaune, lève le pied · rouge, freine. Suit ta vitesse, tes pneus et la pluie', opts: ['Non', 'Virages', 'Tout le tour'] },
  { key: 'esp', g: 'assist', label: 'Aide de stabilité', hint: 'Moyenne : la voiture décroche moins tôt et le gaz est réduit en glissade · Complète : le tête-à-queue devient rare · Sans : la voiture glisse quand on lui en demande trop · Sans effet en drift, sur terre et en rallycross', opts: ['Sans', 'Moyenne', 'Complète'] },
  { key: 'hint', g: 'assist', label: 'Conseils de pilotage', hint: 'Affiche LÂCHE / FREINE quand tu abordes un virage trop vite', opts: ['Non', 'Oui'] },
  { key: 'gearbox', g: 'assist', label: 'Boîte de vitesses', hint: 'Manuelle : F / Maj pour monter, V / Ctrl pour descendre (croix haut / bas à la manette, boutons + / − en tactile)', opts: ['Automatique', 'Manuelle'] },
  { key: 'sfx', g: 'view', label: 'Effets de vitesse', hint: 'Traînées et champ de vision élargi à haute vitesse', opts: ['Aucun', 'Légers', 'Forts'] },
  { key: 'autogas', g: 'assist', label: 'Gaz automatique', hint: 'La voiture accélère toute seule ; le frein la ralentit', opts: ['Non', 'Oui'] },
  { key: 'lang', g: 'view', label: 'Langue', hint: 'Auto suit la langue du navigateur', opts: ['Auto', 'Français', 'English'] },
  { key: 'units', g: 'view', label: 'Unités de vitesse', opts: ['km/h', 'mph'] },
  { key: 'hud', g: 'view', label: 'Taille de l\'affichage', opts: ['Petit', 'Normal', 'Grand'] },
  { key: 'quality', g: 'view', label: 'Qualité graphique', hint: 'Auto : le niveau proposé par le test de performance, avec une résolution qui s\'adapte. Hyper et Hyper Max : pour PC puissant ou téléphone récent (il chauffe et la batterie baisse plus vite).', opts: GFX_NAMES, maxFn: () => Gfx.maxLv() },
  { key: 'draw', g: 'view', label: 'Distance d\'affichage', hint: 'Plus courte : moins de décor au loin, plus fluide', opts: ['Courte', 'Moyenne', 'Longue'] },
  { key: 'fpsCap', g: 'view', label: 'Images par seconde', hint: '30 économise la batterie ; Illimité suit l\'écran (30 en Ultra bas)', opts: ['30', '60', 'Illimité'] },
  { key: 'battery', g: 'view', label: 'Économie de batterie', hint: 'Course limitée à 30 images/s, menus à 15 images/s et en résolution réduite', opts: ['Non', 'Oui'] },
  { key: 'showFps', g: 'view', label: 'Compteur d\'images/s', opts: ['Masqué', 'Affiché'] },
  { key: 'fxBlur', g: 'view', only: 'post', dep: (o) => o.sfx > 0 && !o.motion, label: 'Flou de vitesse', opts: ['Non', 'Oui'] },
  { key: 'fxDof', g: 'view', only: 'post', label: 'Profondeur de champ', hint: 'Le lointain est légèrement flou', opts: ['Non', 'Oui'] },
  { key: 'fxVig', g: 'view', only: 'post', label: 'Vignettage', opts: ['Non', 'Oui'] },
  { key: 'fxGrade', g: 'view', only: 'post', label: 'Étalonnage des couleurs', opts: ['Non', 'Oui'] },
  { key: 'fxBloom', g: 'view', only: 'post', label: 'Halo des lumières', hint: 'Un léger halo autour du soleil, des reflets et des phares.', opts: ['Non', 'Oui'] },
  { key: 'vol', g: 'view', type: 'range', unit: ' %', label: 'Volume général', opts: [] },
  { key: 'veng', g: 'view', type: 'range', unit: ' %', label: 'Volume du moteur', opts: [] },
  { key: 'vfx', g: 'view', type: 'range', unit: ' %', label: 'Volume des effets', opts: [] },
  { key: 'vvent', g: 'view', type: 'range', unit: ' %', label: 'Bruit du vent', hint: 'Selon la vue, la voiture et la vitesse', opts: [] },
  { key: 'vmus', g: 'view', type: 'range', unit: ' %', label: 'Volume de la musique', opts: [] },
  { key: 'vvoice', g: 'view', type: 'range', unit: ' %', label: 'Volume des voix', hint: 'Radio et commentateurs', opts: [] },
  { key: 'vrate', g: 'view', label: 'Débit des voix', opts: ['Posé', 'Normal', 'Rapide'] },
  { key: 'racemusic', g: 'view', label: 'Musique pendant la course', opts: ['Non', 'Oui'] },
  { key: 'msgs', g: 'view', label: 'Messages en course', hint: 'Essentiels : ce qui te concerne (pénalités, drapeaux, stands, pannes, dernier tour) · Tous : aussi les autres pilotes, les bagarres, le bavardage de la radio et des commentateurs', opts: ['Essentiels', 'Tous'] },
  { key: 'press', g: 'view', label: 'Interviews et conférences', hint: 'En carrière. Grands moments : quelques-unes par saison, que tu peux passer sans rien perdre', opts: ['Jamais', 'Grands moments', 'Souvent'] },
  { key: 'radio', g: 'view', label: 'Radio d\'équipe', hint: 'Texte seul : messages à l\'écran · Texte + voix : ton ingénieur te parle', opts: ['Coupée', 'Texte', 'Texte + voix'] },
  { key: 'chat', g: 'view', label: 'Bavardage radio', hint: 'Silencieux : seulement les réponses à tes questions (écran multifonction, page Radio) · Essentiel : observateur, drapeaux, stands, alertes · Complet : tout (avec « Messages en course : Tous »)', opts: ['Silencieux', 'Essentiel', 'Complet'] },          // R3
  { key: 'cast', g: 'view', label: 'Commentateurs', hint: 'Texte + voix : deux commentateurs racontent les grands moments · Avec « Messages en course : Tous », ils parlent plus et leurs phrases s\'affichent', opts: ['Coupés', 'Texte', 'Texte + voix'] },
  { key: 'music', g: 'view', label: 'Musique des menus', hint: 'Musique générée dans le jeu, uniquement dans les menus', opts: ['Non', 'Oui'] },
  { key: 'vib', g: 'view', label: 'Vibrations', hint: 'Sur les chocs (si l\'appareil le permet)', opts: ['Non', 'Oui'] },
  { key: 'map', g: 'view', label: 'Mini-carte', opts: ['Non', 'Oui'] },
  { key: 'spot', g: 'view', label: 'Flèches de l\'observateur', hint: 'Indique une voiture à ta hauteur sur les bords de l\'écran', opts: ['Non', 'Oui'] },
  { key: 'delta', g: 'view', label: 'Delta au meilleur tour', hint: 'Avance ou retard en direct sur ton meilleur tour', opts: ['Non', 'Oui'] },
  { key: 'tyres', g: 'view', label: 'État des 4 pneus', hint: 'Usure (et température en simulation) de chaque pneu', opts: ['Non', 'Oui'] },
  { key: 'carmap', g: 'view', label: 'Schéma de la voiture', hint: 'Les pièces abîmées en couleur (vert intact, jaune, orange, rouge), avec l\'usure des pneus', opts: ['Non', 'Après un choc', 'Toujours'] },
  { key: 'ckhud', g: 'view', label: 'Écran en vue Cockpit', hint: 'Presque vide : la voiture a ses propres compteurs, l\'écran garde ta place, le tour et ce qui prévient. Tab montre le classement', opts: ['Presque vide', 'Complet'] },
  { key: 'tower', g: 'view', label: 'Tour de classement', hint: 'Complet : la tête de course et ceux qui t\'entourent, sans jamais couvrir la piste. Compact : le haut du classement et ta place. Tab : tout le monde', opts: ['Complet', 'Compact'] },
  { key: 'twGap', g: 'view', label: 'Colonne du classement', hint: 'Écart au leader, intervalle avec la voiture de devant, dernier tour ou secteurs (touche G, bouton R3 de la manette, clic sur l\'en-tête)', opts: ['Au leader', 'Intervalle', 'Dernier tour', 'Secteurs'] },
  { key: 'chrono', g: 'view', label: 'Meilleurs secteurs', hint: 'Encart en course : meilleur temps de chaque secteur et son auteur, meilleur tour, tour idéal', opts: ['Non', 'Oui'] },
  { key: 'relative', g: 'view', label: 'Classement relatif', hint: 'Les voitures juste devant et derrière toi, avec les écarts', opts: ['Non', 'Oui'] },
  /* R8 : retransmission télé (15zzh-tele.js) */
  { key: 'prep', g: 'hud', label: 'Écran avant la course', hint: 'Le ciel, la pluie tour par tour et le plan de l\'ingénieur, avant chaque course. Non : l\'ingénieur choisit sans montrer', opts: ['Non', 'Oui'] },
  { key: 'tvintro', g: 'hud', label: 'Avant-course télé', hint: 'Météo, grille, moteurs ; Complet (carrière) ajoute le survol du circuit. En course rapide : version courte, une fois par circuit. Un appui la passe', opts: ['Non', 'Court', 'Complet (carrière)'] },
  { key: 'tvgfx', g: 'hud', label: 'Habillage télé', hint: 'Bandeaux en course : arrêts, drapeaux, arrivée ; bagarres, meilleur tour et pénalités avec « Messages en course : Tous »', opts: ['Non', 'Oui'] },
  { key: 'irep', g: 'hud', label: 'Ralenti sous neutralisation', hint: 'Après un accident, la neutralisation propose de le revoir au ralenti (T ou bouton Vue) ; la course attend', opts: ['Non', 'Proposé', 'Automatique'] },
  { key: 'cb', g: 'acc', label: 'Mode daltonien', hint: 'Couleurs des drapeaux, jauges et indicateurs adaptées', opts: ['Non', 'Rouge-vert', 'Bleu-jaune'] },
  { key: 'txt', g: 'acc', label: 'Taille du texte', hint: 'Menus et affichage en course', opts: ['100 %', '115 %', '130 %'] },
  { key: 'motion', g: 'acc', label: 'Réduire les mouvements', hint: 'Pas de tremblements de caméra, de traînées ni de flashs. Par défaut, suit le réglage de ton appareil', opts: ['Non', 'Oui'] },
  { key: 'onehand', g: 'acc', only: 'touch', label: 'Jouer d\'une main', hint: 'Gaz automatique, direction seule ; le frein reste disponible en petit', opts: ['Non', 'Oui'] },
  { key: 'cam', g: 'view', label: 'Caméra', hint: 'Touche C ou bouton de la manette pour en changer en course', opts: ['Poursuite proche', 'Poursuite loin', 'Capot', 'Cockpit', 'Nez', 'Embarquée', 'Embarquée décalée'] },
  { key: 'mirror', g: 'view', label: 'Rétroviseur', hint: 'Auto : visible quand la caméra est sur la voiture · touche M', opts: ['Auto', 'Oui', 'Non'] },
  { key: 'sens', g: 'ctrl', label: 'Sensibilité de la direction', hint: 'Clavier et tactile. Plus haut : la voiture braque plus vite. 100 % ici ≈ 100 % manette ; 85 % ≈ 80 % manette ; 115 % ≈ 125 % manette', opts: ['70 %', '85 %', '100 %', '115 %', '130 %'] },
  { key: 'dead', g: 'ctrl', label: 'Zone morte', hint: 'Ignore les petits mouvements autour du centre (volant tactile, manette, inclinaison ; sans effet au clavier)', opts: ['Aucune', '5 %', '10 %', '15 %'] },
  { key: 'kcurve', g: 'ctrl', label: 'Direction au clavier', hint: 'Progressif : corrections plus fines à haute vitesse', opts: ['Linéaire', 'Progressif', 'Très progressif'] },
  { key: 'ret', g: 'ctrl', label: 'Retour au centre (clavier)', opts: ['Doux', 'Normal', 'Vif'] },
  { key: 'padk', g: 'ctrl', only: 'pad', label: 'Sensibilité de la manette / du volant', hint: '80 % ≈ 85 % au clavier ; 100 % = 100 % ; 125 % ≈ 115 % au clavier', opts: ['80 %', '100 %', '125 %'] },
  { key: 'ffb', g: 'ffb', only: 'ffb', label: 'Force du volant', hint: 'À 60 %, un long relais reste reposant', opts: ['Coupée', '20 %', '40 %', '60 %', '80 %', '100 %'] },          // retour de force (08b-volant.js) : montré seulement avec un volant connecté
  { key: 'ffbv', g: 'ffb', only: 'ffb', dep: (o) => o.ffb > 0, label: 'Secousses du volant', hint: 'Vibreurs, herbe, roues bloquées et chocs', opts: ['Coupées', 'Faibles', 'Normales', 'Fortes'] },
  { key: 'ffbi', g: 'ffb', only: 'ffb', dep: (o) => o.ffb > 0, label: 'Sens de la force', hint: 'À changer si le volant part tout seul vers la butée. « Essayer » le corrige', opts: ['Normal', 'Inversé'] },
  { key: 'scheme', g: 'ctrl', only: 'touch', label: 'Direction tactile', hint: 'Volant : fais tourner ton doigt · Flèches : deux gros boutons', opts: ['Volant', 'Flèches'] },
  { key: 'tiltk', g: 'ctrl', only: 'motion', dep: (o) => o.scheme === 4, label: 'Amplitude de l\'inclinaison', hint: 'Angle pour braquer à fond ; plus il est grand, plus c\'est précis', opts: ['40°', '30°', '20°'] },
  { key: 'tiltinv', g: 'ctrl', only: 'motion', dep: (o) => o.scheme === 4, label: 'Inverser l\'inclinaison', hint: 'Si la voiture tourne du mauvais côté', opts: ['Non', 'Oui'] },
  { key: 'hand', g: 'ctrl', only: 'touch', label: 'Disposition', hint: 'Gaucher : pédales à gauche, direction à droite', opts: ['Droitier', 'Gaucher'] },
  { key: 'tsize', g: 'ctrl', only: 'touch', label: 'Taille des commandes', opts: ['S', 'M', 'L', 'XL'] },
  { key: 'topac', g: 'ctrl', only: 'touch', label: 'Visibilité des commandes', opts: ['Discrète', 'Normale', 'Pleine'] }
];
const PADK = [0.8, 1, 1.25], TILTK = [0.7, 0.52, 0.35];
const SENS = [0.7, 0.85, 1, 1.15, 1.3], DEADZ = [0, 0.05, 0.1, 0.15], RETS = [0.7, 1, 1.4], TSIZES = [0.8, 1, 1.2, 1.4], TOPACS = [0.55, 0.8, 1], HUDS = [0.85, 1, 1.2];
const hudScale = (o) => Math.min(1.35, HUDS[o.hud] * [1, 1.15, 1.3][o.txt | 0]);          // taille de l'affichage × taille du texte (avant : la seconde effaçait la première)
const KCURVES = [[1, 0], [1.3, 0.25], [1.6, 0.4]];     // [courbe, ralentissement de la montée à haute vitesse]
const VOLUMES = [0, 0.3, 0.6, 1];          // ancienne échelle (4 crans), gardée pour les vieilles sauvegardes
const volOf = (v, d) => clamp(v == null ? (d == null ? 100 : d) : v, 0, 100) / 100;          // volumes en pourcentage (curseurs), 0 à 100


Object.assign(I18N.en, { 'Clavier et tactile. Plus haut : la voiture braque plus vite. 100 % ici ≈ 100 % manette ; 85 % ≈ 80 % manette ; 115 % ≈ 125 % manette': 'Keyboard and touch. Higher: the car turns faster. 100% here \u2248 100% pad; 85% \u2248 80% pad; 115% \u2248 125% pad', '80 % ≈ 85 % au clavier ; 100 % = 100 % ; 125 % ≈ 115 % au clavier': '80% \u2248 85% keyboard; 100% = 100%; 125% \u2248 115% keyboard' });

Object.assign(I18N.en, { 'Complet (carrière)': 'Full (career)', 'Météo, grille, moteurs ; Complet (carrière) ajoute le survol du circuit. En course rapide : version courte, une fois par circuit. Un appui la passe': 'Weather, grid, engines; Full (career) adds the track flyover. In quick race: short version, once per track. Tap to skip', 'Le ciel, la pluie tour par tour et le plan de l\'ingénieur, avant chaque course. Non : l\'ingénieur choisit sans montrer': 'Sky, lap-by-lap rain and the engineer\u2019s plan, before every race. No: the engineer chooses without showing' });

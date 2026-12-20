'use strict';
/* =====================================================================
   8b. SON (WebAudio, 100 % procédural : aucun fichier) et MINI-CARTE
   ===================================================================== */
const Sound = (() => {
  let ctx = null, master = null, eng = null, opp = null, skid = null, rumble = null, noise = null, ok = true, vol = 0.6, held = false, lastThud = 0, buses = null, mix = { eng: 1, fx: 1, mus: 0.6 }, prevThr = 0, prevGear = 0, popT = 0;
  /* profils moteur par silhouette : ralenti (Hz), plage, filtre, grain */
  const PROF = { stock: { b: 38, s: 205, f0: 300, fs: 1500, w: 0.5 }, truck: { b: 30, s: 150, f0: 230, fs: 1000, w: 0.7 }, mod: { b: 46, s: 255, f0: 420, fs: 1900, w: 0.6 }, vintage: { b: 32, s: 168, f0: 240, fs: 900, w: 0.8 }, hyper: { b: 62, s: 380, f0: 650, fs: 2700, w: 0.25 },
    late: { b: 44, s: 240, f0: 360, fs: 1700, w: 0.5 }, sprint: { b: 52, s: 300, f0: 480, fs: 2200, w: 0.7 }, indy: { b: 70, s: 420, f0: 700, fs: 2900, w: 0.3 }, gt: { b: 48, s: 300, f0: 500, fs: 2200, w: 0.4 },
    f1: { b: 85, s: 560, f0: 900, fs: 3600, w: 0.2 }, fr: { b: 72, s: 470, f0: 760, fs: 3000, w: 0.3 }, proto: { b: 58, s: 360, f0: 560, fs: 2500, w: 0.35 }, kart: { b: 95, s: 520, f0: 1100, fs: 2400, w: 0.15 }, rx: { b: 50, s: 320, f0: 520, fs: 2300, w: 0.55 },
    fe: { b: 160, s: 900, f0: 1800, fs: 2600, w: 0.02 }, midget: { b: 60, s: 360, f0: 560, fs: 2300, w: 0.6 }, legends: { b: 70, s: 330, f0: 600, fs: 1800, w: 0.4 }, smod: { b: 40, s: 280, f0: 420, fs: 2000, w: 0.75 },
    drift: { b: 46, s: 330, f0: 520, fs: 2400, w: 0.45 }, derby: { b: 30, s: 170, f0: 220, fs: 900, w: 0.85 }, mower: { b: 70, s: 120, f0: 500, fs: 600, w: 0.3 }, monster: { b: 26, s: 150, f0: 200, fs: 900, w: 0.9 } };          // un moteur par catégorie (l'électrique siffle)
  function ensure() {
    if (ctx || !ok) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { ok = false; return null; }
      ctx = new AC(); master = ctx.createGain(); master.gain.value = vol * 0.5; master.connect(ctx.destination);
      buses = { eng: ctx.createGain(), fx: ctx.createGain(), mus: ctx.createGain() }; for (const k in buses) { buses[k].gain.value = mix[k]; buses[k].connect(master); }       // volumes séparés : moteur, effets, musique
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator(), f = ctx.createBiquadFilter(), ws = ctx.createWaveShaper(), g = ctx.createGain();       // moteur : trois oscillateurs, filtre, saturation douce
      o1.type = 'sawtooth'; o2.type = 'square'; o3.type = 'sawtooth'; o3.detune.value = 9; f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 2.2; g.gain.value = 0;
      { const n = 256, cv = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); } ws.curve = cv; }
      const g2 = ctx.createGain(), g3 = ctx.createGain(); g2.gain.value = 0.55; g3.gain.value = 0.35; o1.connect(f); o2.connect(g2); g2.connect(f); o3.connect(g3); g3.connect(f); f.connect(ws); ws.connect(g); g.connect(buses.eng); o1.start(); o2.start(); o3.start(); eng = { o1, o2, o3, f, g, g2 };
      /* audit 6 : moteur de la voiture la plus proche, à part, avec effet Doppler et placement gauche/droite (avant : un seul grondement pour tout le peloton) */
      { const a1 = ctx.createOscillator(), a2 = ctx.createOscillator(), af = ctx.createBiquadFilter(), ag = ctx.createGain(), pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null, h2 = ctx.createGain();
        a1.type = 'sawtooth'; a2.type = 'square'; af.type = 'lowpass'; af.frequency.value = 900; af.Q.value = 1.4; ag.gain.value = 0; h2.gain.value = 0.5;
        a1.connect(af); a2.connect(h2); h2.connect(af); af.connect(ag); if (pn) { ag.connect(pn); pn.connect(buses.eng); } else ag.connect(buses.eng); a1.start(); a2.start(); opp = { a1, a2, af, ag, pn, id: -1 }; }
      const n = ctx.sampleRate, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; noise = b;
      const mk = (type, freq, q) => { const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true; const ff = ctx.createBiquadFilter(); ff.type = type; ff.frequency.value = freq; ff.Q.value = q; const gg = ctx.createGain(); gg.gain.value = 0; src.connect(ff); ff.connect(gg); gg.connect(master); src.start(); return { f: ff, g: gg }; };
      skid = mk('bandpass', 1400, 2); rumble = mk('lowpass', 220, 0.7); skid.g.disconnect(); skid.g.connect(buses.fx); rumble.g.disconnect(); rumble.g.connect(buses.fx);                    // dérapage / frottement, grondement du peloton
    } catch (e) { ok = false; ctx = null; eng = skid = rumble = null; }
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
  /* appelé à chaque image : le moteur suit la vitesse et le gaz, le dérapage suit le glissement, le peloton gronde */
  function update(p, cars, running, idle) {
    if (!live() || !eng) return;
    const t = ctx.currentTime, v = Math.hypot(p.vx, p.vz), thr = running ? p.thr : 0, P = PROF[p.kind] || PROF.stock, rpm = running ? clamp(p.rpm == null ? v / 75 : p.rpm, 0.12, 1.05) : 0.14;
    const sv = p.sndVar | 0, hz = (P.b + P.s * rpm) * (sv === 1 ? 0.8 : sv === 2 ? 1.17 : 1), limiter = running && rpm >= 0.995 && thr > 0.5;          // variante choisie dans la personnalisation : grave ou rageur
    eng.o1.frequency.setTargetAtTime(hz, t, 0.035); eng.o2.frequency.setTargetAtTime(hz * 0.5, t, 0.035); eng.o3.frequency.setTargetAtTime(hz * 2.01, t, 0.035); eng.g2.gain.setTargetAtTime(P.w * (sv === 1 ? 1.6 : sv === 2 ? 0.7 : 1), t, 0.2);
    eng.f.frequency.setTargetAtTime((P.f0 + P.fs * rpm * (0.45 + 0.55 * thr)) * (sv === 2 ? 1.3 : sv === 1 ? 0.85 : 1), t, 0.05);
    let gn = running ? 0.06 + 0.12 * thr + 0.05 * rpm : idle ? 0.045 : 0;
    if (limiter && Math.random() < 0.4) gn *= 0.25;                                     // rupteur : le moteur hache
    if (p.gear !== prevGear) { if (prevGear && running) { gn *= 0.3; shiftClick(p.gear > prevGear ? 1 : -1); } prevGear = p.gear; }        // passage de rapport : coupure brève
    eng.g.gain.setTargetAtTime(gn, t, limiter ? 0.01 : 0.06);
    if (running && prevThr > 0.8 && thr < 0.2 && rpm > 0.62 && t - popT > 0.4) { popT = t; pops(2 + (Math.random() * 3 | 0)); }      // lever de pied : ratés à l'échappement
    prevThr = thr;
    const slip = Math.abs(p.vl) / (Math.max(Math.abs(p.vf), 3) + 3);
    const sk = clamp((slip - 0.12) / 0.4, 0, 1) * clamp(v / 25, 0, 1) + clamp((p.scrapeSpd - 6) / 40, 0, 0.6);
    skid.g.gain.setTargetAtTime(Math.min(sk, 1) * 0.2, t, 0.05); skid.f.frequency.setTargetAtTime(900 + v * 10, t, 0.1);
    let near = 0;
    for (const c of cars) if (c !== p && !c.gone) { const dx = c.x - p.x, dz = c.z - p.z, d2 = dx * dx + dz * dz; if (d2 < 3600) near += 1 - Math.sqrt(d2) / 60; }
    rumble.g.gain.setTargetAtTime(Math.min(0.1, near * 0.012) * clamp(v / 40, 0, 1), t, 0.2);
    if (opp) {          // la voiture la plus proche (80 m) : sa note monte quand elle arrive, baisse quand elle s'éloigne
      let best = null, bd = 6400; for (const c of cars) if (c !== p && !c.gone && !c.absent) { const dx = c.x - p.x, dz = c.z - p.z, d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; best = c; } }
      if (!best || !running) opp.ag.gain.setTargetAtTime(0, t, 0.15);
      else {
        const d = Math.max(1, Math.sqrt(bd)), dx = best.x - p.x, dz = best.z - p.z, vr = ((best.vx - p.vx) * dx + (best.vz - p.vz) * dz) / d, dop = 343 / clamp(343 + vr, 250, 450);
        const Q = PROF[best.kind] || PROF.stock, r2 = clamp(best.rpm == null ? Math.hypot(best.vx, best.vz) / 75 : best.rpm, 0.12, 1.05), hz = (Q.b + Q.s * r2) * dop;
        const tc = best.id !== opp.id ? 0.002 : 0.04; opp.id = best.id;
        opp.a1.frequency.setTargetAtTime(hz, t, tc); opp.a2.frequency.setTargetAtTime(hz * 0.5, t, tc); opp.af.frequency.setTargetAtTime((Q.f0 + Q.fs * r2 * 0.7) * dop, t, 0.05);
        opp.ag.gain.setTargetAtTime(0.07 * Math.pow(1 - d / 80, 2) * (0.4 + 0.6 * (best.thr || 0.7)), t, 0.08);
        if (opp.pn) opp.pn.pan.setTargetAtTime(clamp((dx * Math.cos(p.th) - dz * Math.sin(p.th)) / d, -0.9, 0.9), t, 0.05);
      }
    }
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
  /* ratés à l'échappement : petites détonations sourdes */
  function pops(n) { if (!live()) return; for (let i = 0; i < n; i++) { const t = ctx.currentTime + i * (0.05 + Math.random() * 0.07), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'lowpass'; f.frequency.value = 700 + Math.random() * 500; g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07); s.connect(f); f.connect(g); g.connect(buses.eng); s.start(t, Math.random() * 0.5, 0.09); } }
  function shiftClick(d) { if (!live()) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = d > 0 ? 2400 : 1600; f.Q.value = 4; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); s.connect(f); f.connect(g); g.connect(buses.fx); s.start(t, Math.random() * 0.5, 0.06); }
  function setMix(m) { Object.assign(mix, m); if (buses) for (const k in buses) buses[k].gain.setTargetAtTime(mix[k], ctx.currentTime, 0.05); }
  const horn = () => { beep(440, 0.45, 0.25, 'square'); setTimeout(() => beep(349, 0.45, 0.25, 'square'), 450); };      // drapeau jaune
  const chime = () => { beep(880, 0.12, 0.18); setTimeout(() => beep(1320, 0.2, 0.18), 110); };                          // argent gagné
  return { gesture, setVolume, setMix, hold, update, thud, beep, horn, chime, live, shift: shiftClick, pops, api: () => (ctx ? { ctx, master, noise, eng: buses.eng, fx: buses.fx, mus: buses.mus } : null), get mix() { return mix; }, get state() { return ctx ? ctx.state : (ok ? 'none' : 'unsupported'); }, get volume() { return vol; }, get engine() { return eng; } };
})();

/* mini-carte : le tracé, les voitures (le joueur cerclé de blanc), le tracé passe au jaune sous drapeau jaune */
const MiniMap = (() => {
  let cv = null, g = null, pts = null, S = 1, W = 0, H = 0, ox = 0, oz = 0, dpr = 1;
  function init() {
    cv = $('minimap'); if (!cv || !cv.getContext) return;
    g = cv.getContext('2d'); dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 132, h = 80; cv.width = w * dpr; cv.height = h * dpr; W = cv.width; H = cv.height;
    const f = {}; pts = []; const n = 120;
    for (let i = 0; i < n; i++) { Track.frame(i * Track.total / n, f); pts.push([f.x, f.z]); }
    const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[1]), pad = 10 * dpr;
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    S = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (z1 - z0)); ox = (W - S * (x1 - x0)) / 2 - S * x0; oz = (H - S * (z1 - z0)) / 2 - S * z0;
  }
  const X = (x) => ox + S * x, Z = (z) => oz + S * z;
  function draw(G) {
    if (!g || document.body.classList.contains('nomap')) return;
    g.clearRect(0, 0, W, H);
    g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i <= pts.length; i++) { const q = pts[i % pts.length]; if (i) g.lineTo(X(q[0]), Z(q[1])); else g.moveTo(X(q[0]), Z(q[1])); }
    g.lineWidth = 8 * dpr; g.strokeStyle = G.race.flag === 'yellow' && !G.race.rolling ? '#a8872a' : '#4b525e'; g.stroke();
    g.lineWidth = 5 * dpr; g.strokeStyle = G.race.flag === 'yellow' && !G.race.rolling ? '#ffd23f' : '#767e8c'; g.stroke();
    const f = {}; Track.frame(0, f); g.fillStyle = '#fff'; g.fillRect(X(f.x) - 1 * dpr, Z(f.z) - 5 * dpr, 2 * dpr, 10 * dpr);        // ligne d'arrivée
    for (const c of G.cars) {
      if (c.gone || c === G.player) continue;
      g.fillStyle = hex6(c.color); g.beginPath(); g.arc(X(c.x), Z(c.z), 2.4 * dpr, 0, 6.2832); g.fill();
    }
    const p = G.player; g.fillStyle = '#ffc400'; g.strokeStyle = '#fff'; g.lineWidth = 1.6 * dpr; g.beginPath(); g.arc(X(p.x), Z(p.z), 4 * dpr, 0, 6.2832); g.fill(); g.stroke();
  }
  return { init, draw };
})();

/* ---------- réglages (menu RÉGLAGES et CALIBRAGE) : chaque option = index dans `opts`, sauvegardé avec la progression ----------
   g : groupe d'affichage · only : visible seulement en course rapide (quick), en carrière (career) ou si l'écran est tactile (touch) */
const SKILL_PRESETS = [[10, 'Débutant'], [30, 'Amateur'], [50, 'Pro'], [70, 'Expert'], [90, 'Légende']];      // niveau des adversaires (0-100)
const SETTINGS = [
  { key: 'skill', g: 'race', only: 'quick', type: 'range', label: 'Niveau des adversaires', hint: 'De 0 (débutant) à 100 (légende) : allure, erreurs et gains', opts: SKILL_PRESETS },
  { key: 'phys', g: 'race', only: 'quick', label: 'Mode de conduite', hint: 'Arcade : réglages doux, ni carburant ni température des pneus · Simulation : tout est pris en compte · Réaliste : la simulation avec les performances de la vraie catégorie', opts: ['Arcade', 'Simulation', 'Réaliste'] },
  { key: 'weather', g: 'race', only: 'quick', label: 'Météo', hint: 'Variable : la pluie peut arriver en cours de course', opts: ['Sec', 'Variable', 'Pluie'] },
  { key: 'disc', g: 'race', only: 'quick', label: 'Discipline', hint: 'Chaque discipline a sa voiture et ses circuits (un circuit non autorisé est remplacé)', opts: ['Stock-car', 'Camions', 'Modifieds (terre)', 'Anciennes (années 70)', 'Hypercars'] },
  { key: 'track', g: 'race', only: 'quick', label: 'Circuit', hint: 'Forme du circuit de la course rapide (la durée de course reste la même)', opts: ['Short track', 'Ovale moyen', 'Superspeedway', 'Roval', 'Terre battue', 'Tri-ovale', 'Circuit en 8', 'Circuit routier'] },
  { key: 'laps', g: 'race', label: 'Durée de course', hint: 'En minutes, ou en % de la vraie distance (100 % ≈ 1 à 3 h) · course suivante', opts: ['5 min', '7 min', '10 min', '5 %', '10 %', '25 %', '50 %', '100 %'] },
  { key: 'formation', g: 'race', label: 'Tour de formation', hint: 'Un tour derrière la voiture de sécurité avant le départ, pour chauffer les pneus', opts: ['Non', 'Oui'] },
  { key: 'qualyFmt', g: 'race', label: 'Format des qualifications', hint: 'Course rapide. Un tour lancé · deux manches d\'un tour (les 10 meilleurs en 2e manche) · élimination en direct Q1, Q2, Q3 · celui de la série choisie (Q1/Q2/Q3, Fast 12 et Fast 6, hyperpole, manches…). En carrière, toujours celui de la série.', opts: ['Un tour', 'Deux manches', 'Élimination', 'Format de la série'] },
  { key: 'redflag', g: 'race', label: 'Drapeau rouge', hint: 'Après un gros accident, la course est interrompue puis reprend derrière la voiture de sécurité', opts: ['Non', 'Oui'] },
  /* audit 8 (lot D) : aileron mobile (15n-race.js, Drs) */
  { key: 'drs', g: 'race', label: 'DRS (aileron mobile)', hint: 'À la touche : tu l\'ouvres toi-même quand il est autorisé (X, bouton X de la manette, ou le repère DRS sur écran tactile) ; les adversaires décident seuls. Automatique : il s\'ouvre tout seul', opts: ['Désactivé', 'Automatique', 'À la touche'] },
  { key: 'drsGap', g: 'race', dep: (o) => o.drs > 0, label: 'DRS : écart à la détection', hint: 'Écart maximal avec la voiture de devant au point de détection', opts: ['0,5 s', '0,8 s', '1,0 s', '1,2 s', '1,5 s'] },
  { key: 'drsLap', g: 'race', dep: (o) => o.drs > 0, label: 'DRS : à partir du tour', hint: 'Premier tour où le DRS peut s\'ouvrir', opts: ['1', '2', '3', '4', '5'] },
  { key: 'drsZones', g: 'race', dep: (o) => o.drs > 0, label: 'DRS : nombre de zones', hint: 'Les plus longues lignes droites du circuit en reçoivent une', opts: ['1', '2', '3', '4'] },
  { key: 'drsMin', g: 'race', dep: (o) => o.drs > 0, label: 'DRS : longueur minimale d\'une ligne droite', hint: 'Une ligne droite plus courte n\'a pas de zone', opts: ['150 m', '220 m', '300 m', '400 m'] },
  { key: 'drsK', g: 'race', dep: (o) => o.drs > 0, label: 'DRS : force', hint: 'Gain de vitesse quand l\'aileron est ouvert', opts: ['Faible', 'Normale', 'Forte'] },
  { key: 'drsRain', g: 'race', dep: (o) => o.drs > 0, label: 'DRS sous la pluie', hint: 'Sur piste mouillée, la direction de course le ferme, comme en vrai', opts: ['Fermé', 'Autorisé'] },
  { key: 'drsCat', g: 'race', dep: (o) => o.drs > 0, label: 'DRS : catégories', hint: 'Grand Prix seulement, toutes les monoplaces, ou toutes les catégories ; jamais sur ovale', opts: ['Grand Prix', 'Monoplaces', 'Toutes'] },
  { key: 'p2p', g: 'race', label: 'Push-to-pass (monoplaces d\'ovale)', hint: 'Un surplus de puissance à la touche du DRS, une réserve de secondes par course (environ 12 % de la durée de course)', opts: ['Non', 'Oui'] },
  { key: 'limits', g: 'race', label: 'Limites de piste', hint: 'Circuits routiers : couper un virage = avertissement ; au 4e, pénalité', opts: ['Non', 'Oui'] },
  { key: 'ballast', g: 'race', label: 'Lest des vainqueurs (carrière)', hint: '10 kg par victoire de la saison, 50 kg au plus', opts: ['Non', 'Oui'] },
  { key: 'revgrid', g: 'race', label: 'Grille inversée (carrière)', hint: 'Sans qualifications, les 8 premiers partent dans l\'ordre inverse', opts: ['Non', 'Oui'] },
  { key: 'teamOrders', g: 'race', label: 'Ordres d\'équipe (carrière)', hint: 'Le mieux classé au championnat passe devant son coéquipier', opts: ['Non', 'Oui'] },
  { key: 'aiAdapt', g: 'race', label: 'IA adaptative', hint: 'Après chaque course, le niveau des adversaires suit tes résultats', opts: ['Non', 'Oui'] },
  { key: 'chaos', g: 'race', label: 'Erreurs de l\'IA', hint: 'Sorties de piste et accrochages entre adversaires', opts: ['Rares', 'Normales', 'Fréquentes'] },
  { key: 'clutch', g: 'drive', label: 'Embrayage au départ', hint: 'Boîte manuelle, départ arrêté : dose les gaz aux feux (trop = patinage, pas assez = calage)', opts: ['Non', 'Oui'] },
  { key: 'qualy', g: 'race', label: 'Qualifications', hint: 'Un tour lancé seul en piste décide de la grille', opts: ['Non', 'Oui'] },
  { key: 'stages', g: 'race', label: 'Manches et prolongation (stock-cars)', hint: 'Stock-cars : course en 3 manches (points au top 10), pas d\'arrivée sous drapeau jaune', opts: ['Non', 'Oui'] },
  { key: 'pitmode', g: 'assist', label: 'Arrêts aux stands', hint: 'Pilotés : tu entres dans la voie, limiteur (commande STANDS : E au clavier), arrêt dans ta boîte · Automatiques : le pilote auto s\'en charge', opts: ['Automatiques', 'Pilotés'] },
  { key: 'pitgame', g: 'assist', label: 'Mini-jeu des mécanos', hint: 'Appuie (E / STANDS) quand le curseur est dans la zone verte pour gagner du temps', opts: ['Non', 'Oui'] },
  { key: 'dmg', g: 'race', label: 'Dégâts', hint: 'Réalisme des chocs', opts: ['Arcade', 'Réalistes', 'Extrêmes'] },
  { key: 'coach', g: 'race', only: 'career', label: 'Adaptation automatique', hint: 'Les adversaires se durcissent ou s\'assouplissent un peu selon tes résultats (± 2 % max)', opts: ['Non', 'Oui'] },
  { key: 'assist', g: 'assist', label: 'Aide à la conduite', hint: 'Légère : garde ton couloir quand tu lâches la direction, coupe le gaz avant un mur · Forte : quasi automatique · Les deux réduisent tes dégâts juste après le départ', opts: ['Aucune', 'Légère', 'Forte'] },
  { key: 'esp', g: 'assist', label: 'Aide de stabilité', hint: 'Moyenne : la voiture décroche moins tôt et le gaz est réduit en glissade · Complète : le tête-à-queue devient rare · Sans : la voiture glisse quand on lui en demande trop · Sans effet en drift, sur terre et en rallycross', opts: ['Sans', 'Moyenne', 'Complète'] },
  { key: 'hint', g: 'assist', label: 'Conseils de pilotage', hint: 'Affiche LÂCHE / FREINE quand tu abordes un virage trop vite', opts: ['Non', 'Oui'] },
  { key: 'gearbox', g: 'assist', label: 'Boîte de vitesses', hint: 'Manuelle : F / Maj pour monter, V / Ctrl pour descendre (croix haut / bas à la manette, boutons + / − en tactile)', opts: ['Automatique', 'Manuelle'] },
  { key: 'sfx', g: 'view', label: 'Effets de vitesse', hint: 'Vibrations et traînées à haute vitesse', opts: ['Aucun', 'Légers', 'Forts'] },
  { key: 'autogas', g: 'assist', label: 'Gaz automatique', hint: 'La voiture accélère toute seule ; le frein la ralentit', opts: ['Non', 'Oui'] },
  { key: 'lang', g: 'view', label: 'Langue', hint: 'Auto suit la langue du navigateur', opts: ['Auto', 'Français', 'English'] },
  { key: 'units', g: 'view', label: 'Unités de vitesse', opts: ['km/h', 'mph'] },
  { key: 'hud', g: 'view', label: 'Taille de l\'affichage', opts: ['Petit', 'Normal', 'Grand'] },
  { key: 'quality', g: 'view', label: 'Qualité graphique', hint: 'Auto : le niveau proposé par le test de performance, avec une résolution qui s\'adapte. Hyper et Hyper Max : pour PC puissant ou téléphone récent (il chauffe et la batterie baisse plus vite).', opts: GFX_NAMES, maxFn: () => Gfx.maxLv() },
  { key: 'draw', g: 'view', label: 'Distance d\'affichage', hint: 'Plus courte : moins de décor au loin, plus fluide', opts: ['Courte', 'Moyenne', 'Longue'] },
  { key: 'fpsCap', g: 'view', label: 'Images par seconde', hint: '30 économise la batterie ; Illimité suit l\'écran (30 en Ultra bas)', opts: ['30', '60', 'Illimité'] },
  { key: 'battery', g: 'view', label: 'Économie de batterie', hint: 'Course limitée à 30 images/s, menus à 15 images/s et en résolution réduite', opts: ['Non', 'Oui'] },
  { key: 'showFps', g: 'view', label: 'Compteur d\'images/s', opts: ['Masqué', 'Affiché'] },
  { key: 'fxBlur', g: 'view', only: 'post', label: 'Flou de vitesse', opts: ['Non', 'Oui'] },
  { key: 'fxDof', g: 'view', only: 'post', label: 'Profondeur de champ', hint: 'Le lointain est légèrement flou', opts: ['Non', 'Oui'] },
  { key: 'fxVig', g: 'view', only: 'post', label: 'Vignettage', opts: ['Non', 'Oui'] },
  { key: 'fxGrade', g: 'view', only: 'post', label: 'Étalonnage des couleurs', opts: ['Non', 'Oui'] },
  { key: 'fxBloom', g: 'view', only: 'post', label: 'Halo des lumières', hint: 'Un léger halo autour du soleil, des reflets et des phares.', opts: ['Non', 'Oui'] },
  { key: 'vol', g: 'view', type: 'range', unit: ' %', label: 'Volume général', opts: [] },
  { key: 'veng', g: 'view', type: 'range', unit: ' %', label: 'Volume du moteur', opts: [] },
  { key: 'vfx', g: 'view', type: 'range', unit: ' %', label: 'Volume des effets', opts: [] },
  { key: 'vmus', g: 'view', type: 'range', unit: ' %', label: 'Volume de la musique', opts: [] },
  { key: 'vvoice', g: 'view', type: 'range', unit: ' %', label: 'Volume des voix', hint: 'Radio et commentateurs', opts: [] },
  { key: 'vrate', g: 'view', label: 'Débit des voix', opts: ['Posé', 'Normal', 'Rapide'] },
  { key: 'racemusic', g: 'view', label: 'Musique pendant la course', opts: ['Non', 'Oui'] },
  { key: 'radio', g: 'view', label: 'Radio d\'équipe', hint: 'Texte seul : messages à l\'écran · Texte + voix : lus à voix haute si le navigateur propose une voix', opts: ['Coupée', 'Texte', 'Texte + voix'] },
  { key: 'chat', g: 'view', label: 'Bavardage radio', hint: 'Silencieux : seulement les réponses à tes questions (écran multifonction, page Radio) · Essentiel : observateur, drapeaux, stands, alertes · Complet : tout', opts: ['Silencieux', 'Essentiel', 'Complet'] },          // R3
  { key: 'cast', g: 'view', label: 'Commentateurs', hint: 'Même principe que la radio : commentaires de la course à l\'écran, avec ou sans voix', opts: ['Coupés', 'Texte', 'Texte + voix'] },
  { key: 'music', g: 'view', label: 'Musique des menus', hint: 'Musique générée dans le jeu, uniquement dans les menus', opts: ['Non', 'Oui'] },
  { key: 'vib', g: 'view', label: 'Vibrations', hint: 'Sur les chocs (si l\'appareil le permet)', opts: ['Non', 'Oui'] },
  { key: 'map', g: 'view', label: 'Mini-carte', opts: ['Non', 'Oui'] },
  { key: 'spot', g: 'view', label: 'Flèches de l\'observateur', hint: 'Indique une voiture à ta hauteur sur les bords de l\'écran', opts: ['Non', 'Oui'] },
  { key: 'delta', g: 'view', label: 'Delta au meilleur tour', hint: 'Avance ou retard en direct sur ton meilleur tour', opts: ['Non', 'Oui'] },
  { key: 'tyres', g: 'view', label: 'État des 4 pneus', hint: 'Usure (et température en simulation) de chaque pneu', opts: ['Non', 'Oui'] },
  { key: 'carmap', g: 'view', label: 'Schéma de la voiture', hint: 'Les pièces abîmées en couleur (vert intact, jaune, orange, rouge), avec l\'usure des pneus', opts: ['Non', 'Après un choc', 'Toujours'] },
  { key: 'tower', g: 'view', label: 'Tour de classement', hint: 'Complet : tous les pilotes (resserré autour de toi si la place manque). Compact : le haut du classement et ta place', opts: ['Complet', 'Compact'] },
  { key: 'twGap', g: 'view', label: 'Colonne du classement', hint: 'Écart au leader, intervalle avec la voiture de devant, dernier tour ou secteurs (touche G, bouton R3 de la manette, clic sur l\'en-tête)', opts: ['Au leader', 'Intervalle', 'Dernier tour', 'Secteurs'] },
  { key: 'chrono', g: 'view', label: 'Meilleurs secteurs', hint: 'Encart en course : meilleur temps de chaque secteur et son auteur, meilleur tour, tour idéal', opts: ['Non', 'Oui'] },
  { key: 'relative', g: 'view', label: 'Classement relatif', hint: 'Les voitures juste devant et derrière toi, avec les écarts', opts: ['Non', 'Oui'] },
  /* R8 : retransmission télé (15zzh-tele.js) */
  { key: 'tvintro', g: 'hud', label: 'Avant-course télé', hint: 'Survol du circuit, météo, grille, moteurs : passable d\'un appui', opts: ['Non', 'Court', 'Complet'] },
  { key: 'tvgfx', g: 'hud', label: 'Habillage télé', hint: 'Bandeaux en course : bagarres, meilleur tour, pénalités, arrêts, drapeaux', opts: ['Non', 'Oui'] },
  { key: 'tvcam', g: 'hud', label: 'Caméra télé', hint: 'La caméra de retransmission pendant les neutralisations, ou toute la course', opts: ['Non', 'Neutralisations', 'Toujours'] },
  { key: 'irep', g: 'hud', label: 'Ralenti sous neutralisation', hint: 'Après un accident, la neutralisation propose de le revoir au ralenti (T ou bouton Vue) ; la course attend', opts: ['Non', 'Proposé', 'Automatique'] },
  { key: 'cb', g: 'acc', label: 'Mode daltonien', hint: 'Couleurs des drapeaux, jauges et indicateurs adaptées', opts: ['Non', 'Rouge-vert', 'Bleu-jaune'] },
  { key: 'txt', g: 'acc', label: 'Taille du texte', hint: 'Menus et affichage en course', opts: ['100 %', '115 %', '130 %'] },
  { key: 'motion', g: 'acc', label: 'Réduire les mouvements', hint: 'Pas de tremblements de caméra, de traînées ni de flashs', opts: ['Non', 'Oui'] },
  { key: 'onehand', g: 'acc', only: 'touch', label: 'Jouer d\'une main', hint: 'Gaz automatique, direction seule ; le frein reste disponible en petit', opts: ['Non', 'Oui'] },
  { key: 'cam', g: 'view', label: 'Caméra', hint: 'Touche C ou bouton de la manette pour en changer en course', opts: ['Poursuite', 'Poursuite haute', 'Capot', 'Cockpit', 'TV', 'Hélico'] },
  { key: 'mirror', g: 'view', label: 'Rétroviseur', hint: 'Auto : visible en vue Capot et Cockpit · touche M', opts: ['Auto', 'Oui', 'Non'] },
  { key: 'sens', g: 'ctrl', label: 'Sensibilité de la direction', hint: 'Plus haut = la voiture braque plus vite', opts: ['70 %', '85 %', '100 %', '115 %', '130 %'] },
  { key: 'dead', g: 'ctrl', label: 'Zone morte', hint: 'Ignore les petits mouvements autour du centre', opts: ['Aucune', '5 %', '10 %', '15 %'] },
  { key: 'kcurve', g: 'ctrl', label: 'Direction au clavier', hint: 'Progressif : corrections plus fines à haute vitesse', opts: ['Linéaire', 'Progressif', 'Très progressif'] },
  { key: 'ret', g: 'ctrl', label: 'Retour au centre (clavier)', opts: ['Doux', 'Normal', 'Vif'] },
  { key: 'padk', g: 'ctrl', only: 'pad', label: 'Sensibilité de la manette / du volant', opts: ['80 %', '100 %', '125 %'] },
  { key: 'tilt', g: 'ctrl', only: 'motion', label: 'Inclinaison du téléphone (expérimental)', hint: 'Tourne le téléphone comme un volant ; touche « Recentrer » pour fixer le point zéro', opts: ['Non', 'Oui'] },
  { key: 'tiltk', g: 'ctrl', only: 'motion', label: 'Amplitude de l\'inclinaison', hint: 'Angle pour la pleine direction', opts: ['45°', '35°', '25°'] },
  { key: 'tiltinv', g: 'ctrl', only: 'motion', label: 'Inverser l\'inclinaison', hint: 'Si la voiture tourne du mauvais côté', opts: ['Non', 'Oui'] },
  { key: 'scheme', g: 'ctrl', only: 'touch', label: 'Direction tactile', hint: 'Volant : fais tourner ton doigt · Flèches : deux gros boutons', opts: ['Volant', 'Flèches'] },
  { key: 'hand', g: 'ctrl', only: 'touch', label: 'Disposition', hint: 'Gaucher : pédales à gauche, direction à droite', opts: ['Droitier', 'Gaucher'] },
  { key: 'tsize', g: 'ctrl', only: 'touch', label: 'Taille des commandes', opts: ['S', 'M', 'L', 'XL'] },
  { key: 'topac', g: 'ctrl', only: 'touch', label: 'Visibilité des commandes', opts: ['Discrète', 'Normale', 'Pleine'] }
];
const PADK = [0.8, 1, 1.25], TILTK = [0.8, 0.6, 0.45];
const SENS = [0.7, 0.85, 1, 1.15, 1.3], DEADZ = [0, 0.05, 0.1, 0.15], RETS = [0.7, 1, 1.4], TSIZES = [0.8, 1, 1.2, 1.4], TOPACS = [0.55, 0.8, 1], HUDS = [0.85, 1, 1.2];
const KCURVES = [[1, 0], [1.3, 0.25], [1.6, 0.4]];     // [courbe, ralentissement de la montée à haute vitesse]
const VOLUMES = [0, 0.3, 0.6, 1];          // ancienne échelle (4 crans), gardée pour les vieilles sauvegardes
const volOf = (v, d) => clamp(v == null ? (d == null ? 100 : d) : v, 0, 100) / 100;          // volumes en pourcentage (curseurs), 0 à 100


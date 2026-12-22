'use strict';
/* =====================================================================
   8d. MOTEURS, PNEUS ET AIR (audit 8, lot H)
   Avant : un seul son de synthèse pour les 22 silhouettes (trois oscillateurs), réglé plus ou moins haut. Ici chaque catégorie a son
   vrai moteur : l'ordre d'allumage donne le timbre (un V8 à vilebrequin croisé gargouille, un V8 à plat hurle, un V12 chante…), les
   résonances de l'échappement restent fixes pendant que le régime monte, la charge ouvre le son, le pied levé le referme.
   Toujours 100 % procédural, aucun fichier. Les constructeurs prennent (ctx, dest) : ils marchent aussi sur un OfflineAudioContext
   (banc : tools/audit/son.js). C'est Sound (14-sound.js) qui les pilote à chaque image.
   ===================================================================== */

/* ---------- ordres d'allumage : [angle de vilebrequin, rangée de cylindres] sur un cycle (deux tours en 4 temps, un seul en 2 temps) ---------- */
const FIRE = {
  cross8: [0, 1, 1, 0, 1, 0, 0, 1].map((b, i) => [i * 90, b]),          // V8 américain : jamais une rangée sur deux, d'où le gargouillis
  flat8: [0, 1, 0, 1, 0, 1, 0, 1].map((b, i) => [i * 90, b]),          // V8 à vilebrequin plat : deux quatre-cylindres qui se répondent
  v6: [0, 1, 0, 1, 0, 1].map((b, i) => [i * 120, b]),
  odd6: [[0, 0], [90, 1], [240, 0], [330, 1], [480, 0], [570, 1]],          // V6 à 90° : allumage boiteux (90° puis 150°)
  i6: [0, 1, 2, 3, 4, 5].map((i) => [i * 120, 0]),
  i4: [0, 1, 2, 3].map((i) => [i * 180, 0]),
  v12: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => [i * 60, i & 1]),
  twin: [[0, 0], [270, 1]],          // bicylindre en V : poum-poum… poum-poum
  one: [[0, 0]]                      // un seul cylindre
};
/* ---------- un moteur par silhouette ----------
   fire : allumage · two : 2 temps · lo / hi : ralenti et zone rouge (tr/min) · bank : force de la deuxième rangée (1 = moteur bien équilibré) ·
   rough : écart entre cylindres · rise : front de l'explosion à pleine charge (degrés : plus court = plus claquant) · fall : fin de l'explosion ·
   res : résonances de l'échappement [Hz, dB, Q] · drv : saturation · lp : coupure [pied levé, à fond] Hz · air : souffle [volume, Hz] ·
   turbo : [volume, Hz à pleine pression, souffle de décharge] · wh : sifflements mécaniques [multiple du régime, volume, forme] ·
   pop : détonations au lever de pied (0 à 1) · cut : coupure au passage de rapport (s) · g : volume (accordé au banc : tous à ± 2 dB) */
const MOTEURS = {
  stock: { nom: 'V8', fire: 'cross8', lo: 1100, hi: 8900, bank: 0.58, rough: 0.1, rise: 7, fall: 46, res: [[118, 6, 1.6], [560, 5, 1.4], [2100, 4, 1.2]], drv: 2.4, lp: [1100, 5200], air: [0.16, 900], pop: 0.55, cut: 0.09, g: 0.91 },
  truck: { nom: 'V8', fire: 'cross8', lo: 950, hi: 7600, bank: 0.5, rough: 0.12, rise: 10, fall: 60, res: [[84, 8, 1.8], [330, 6, 1.6], [1350, 3, 1.2]], drv: 2.2, lp: [800, 3600], air: [0.2, 560], pop: 0.4, cut: 0.12, wh: [[17, 0.01, 'triangle']], g: 1.19 },
  late: { nom: 'V8', fire: 'cross8', lo: 1100, hi: 7800, bank: 0.72, rough: 0.1, rise: 6, fall: 38, res: [[150, 5, 1.6], [820, 8, 2], [2900, 3, 1.2]], drv: 2.6, lp: [1200, 5400], air: [0.12, 1400], pop: 0.45, cut: 0.1, g: 0.95 },
  mod: { nom: 'V8', fire: 'cross8', lo: 1000, hi: 7300, bank: 0.42, rough: 0.2, rise: 4, fall: 34, res: [[205, 8, 2], [1180, 7, 1.8], [3300, 6, 1.4]], drv: 3.2, lp: [1500, 7000], air: [0.3, 1900], pop: 0.6, cut: 0.1, g: 1.05 },
  vintage: { nom: 'V8', fire: 'cross8', lo: 750, hi: 6400, bank: 0.34, rough: 0.16, rise: 13, fall: 74, res: [[72, 8, 1.6], [248, 7, 1.8], [900, 4, 1.4]], drv: 1.8, lp: [650, 2900], air: [0.14, 420], pop: 0.5, cut: 0.2, g: 1.62 },
  sprint: { nom: 'V8', fire: 'cross8', lo: 1500, hi: 9000, bank: 0.86, rough: 0.14, rise: 3, fall: 24, res: [[310, 6, 1.6], [1700, 9, 2], [4300, 7, 1.4]], drv: 3.6, lp: [2200, 9000], air: [0.34, 3000], pop: 0.7, cut: 0.05, g: 0.79 },
  smod: { nom: 'V8', fire: 'cross8', lo: 900, hi: 7000, bank: 0.3, rough: 0.12, rise: 5, fall: 58, res: [[98, 9, 1.8], [680, 8, 2.2], [2500, 7, 1.6]], drv: 3.4, lp: [1300, 6000], air: [0.24, 2400], pop: 0.7, cut: 0.08, g: 1.27 },
  derby: { nom: 'V8', fire: 'cross8', lo: 620, hi: 5200, bank: 0.5, rough: 0.45, rise: 9, fall: 66, res: [[100, 6, 2.4], [430, 9, 3], [1500, 7, 3]], drv: 3.4, lp: [1000, 3800], air: [0.5, 760], pop: 0.75, cut: 0.25, miss: 0.05, g: 1.48 },
  monster: { nom: 'V8', fire: 'cross8', lo: 850, hi: 7400, bank: 0.66, rough: 0.14, rise: 5, fall: 64, res: [[64, 9, 1.6], [260, 6, 1.6], [1900, 5, 1.2]], drv: 3, lp: [1000, 5200], air: [0.26, 1100], wh: [[13.4, 0.075, 'sawtooth'], [26.8, 0.03, 'triangle']], pop: 0.6, cut: 0.15, g: 1.07 },          // le compresseur hurle par-dessus
  gt: { nom: 'V8', fire: 'flat8', lo: 1100, hi: 8700, bank: 0.78, rough: 0.06, rise: 5, fall: 34, res: [[240, 5, 1.4], [1050, 7, 1.8], [2700, 5, 1.4]], drv: 2.4, lp: [1300, 6200], air: [0.14, 1700], wh: [[23, 0.014, 'triangle']], pop: 0.8, cut: 0.05, g: 0.92 },
  hyper: { nom: 'V12', fire: 'v12', lo: 1100, hi: 10800, bank: 0.94, rough: 0.035, rise: 5, fall: 26, res: [[380, 4, 1.2], [1500, 7, 1.6], [3600, 6, 1.4]], drv: 1.8, lp: [1600, 8200], air: [0.1, 2600], wh: [[19, 0.008, 'triangle']], pop: 0.5, cut: 0.04, g: 0.76 },
  proto: { nom: 'V6', fire: 'v6', lo: 1200, hi: 8400, bank: 0.7, rough: 0.07, rise: 9, fall: 48, res: [[170, 6, 1.6], [720, 6, 1.6], [1900, 3, 1.2]], drv: 2, lp: [900, 3800], air: [0.16, 1200], turbo: [0.03, 8200, 0.5], wh: [[31, 0.018, 'sine'], [21, 0.012, 'triangle']], pop: 0.35, cut: 0.04, g: 1.22 },
  indy: { nom: 'V6', fire: 'v6', lo: 1800, hi: 12000, bank: 0.5, rough: 0.09, rise: 4, fall: 30, res: [[290, 6, 1.6], [980, 9, 2.4], [2300, 6, 1.6]], drv: 3, lp: [1500, 6400], air: [0.2, 2100], turbo: [0.045, 9800, 0.7], pop: 0.5, cut: 0.04, g: 0.83 },
  f1: { nom: 'V6', fire: 'odd6', lo: 2600, hi: 13200, bank: 0.86, rough: 0.05, rise: 4, fall: 26, res: [[340, 4, 1.2], [1650, 8, 2], [3900, 7, 1.6]], drv: 2.6, lp: [1700, 8600], air: [0.14, 3300], turbo: [0.03, 11500, 0.3], wh: [[14, 0.022, 'sine'], [21, 0.012, 'sine']], pop: 0.6, cut: 0.03, g: 0.88 },          // hybride : la machine électrique siffle
  fr: { nom: '4 cylindres', fire: 'i4', lo: 1500, hi: 7400, bank: 1, rough: 0.08, rise: 6, fall: 40, res: [[190, 5, 1.6], [900, 8, 2.2], [2200, 4, 1.4]], drv: 2.4, lp: [1200, 5000], air: [0.14, 1500], turbo: [0.05, 7600, 0.7], wh: [[24, 0.012, 'triangle']], pop: 0.5, cut: 0.05, g: 1.41 },
  rx: { nom: '4 cylindres', fire: 'i4', lo: 1900, hi: 8200, bank: 1, rough: 0.2, rise: 3, fall: 30, res: [[140, 8, 2], [470, 6, 1.6], [3000, 9, 1.8]], drv: 3.8, lp: [2000, 7600], air: [0.4, 2700], turbo: [0.05, 9000, 1], wh: [[19, 0.03, 'triangle']], pop: 1, cut: 0.05, g: 1.15 },          // anti-retard : ça pétarade au lever de pied
  midget: { nom: '4 cylindres', fire: 'i4', lo: 1600, hi: 9200, bank: 1, rough: 0.12, rise: 4, fall: 28, res: [[230, 4, 1.4], [1350, 11, 2.8], [3700, 5, 1.4]], drv: 2.8, lp: [1700, 7400], air: [0.24, 2300], pop: 0.6, cut: 0.05, g: 1.16 },
  legends: { nom: '4 cylindres', fire: 'i4', lo: 1500, hi: 10600, bank: 1, rough: 0.05, rise: 8, fall: 36, res: [[420, 7, 2], [1900, 5, 1.6], [5200, 3, 1.2]], drv: 1.6, lp: [1300, 5600], air: [0.1, 3400], pop: 0.3, cut: 0.06, g: 1.48 },          // moteur de moto
  drift: { nom: '6 cylindres en ligne', fire: 'i6', lo: 950, hi: 7900, bank: 1, rough: 0.05, rise: 6, fall: 44, res: [[130, 7, 1.8], [620, 7, 2], [1500, 5, 1.6]], drv: 2.2, lp: [1000, 4600], air: [0.12, 1000], turbo: [0.07, 6400, 1.1], pop: 0.7, cut: 0.12, flut: 1, g: 1.11 },          // gros turbo : il « bafouille » au lever de pied
  kart: { nom: '2 temps', fire: 'one', two: 1, lo: 2600, hi: 15000, bank: 1, rough: 0, rise: 7, fall: 60, res: [[610, 9, 2.4], [1500, 9, 2.6], [4100, 6, 1.6]], drv: 2.6, lp: [2100, 8000], air: [0.22, 5200], pop: 0.25, cut: 0.05, four: 1, g: 1.11 },          // au lever de pied, il n'allume plus qu'une fois sur deux
  mower: { nom: '1 cylindre', fire: 'twin', lo: 1100, hi: 3900, bank: 0.55, rough: 0.1, rise: 12, fall: 90, res: [[130, 5, 2], [520, 8, 2.6], [1250, 5, 2]], drv: 2, lp: [900, 2600], air: [0.3, 700], wh: [[8.5, 0.05, 'triangle']], pop: 0.25, cut: 0.1, g: 2.66 },          // la lame tourne
  fe: { nom: 'Électrique', fire: '', lo: 400, hi: 17000, wh: [[4, 0.5, 'sine'], [9.3, 0.24, 'triangle'], [12, 0.13, 'sine']], air: [0, 2000], turbo: null, pop: 0, cut: 0, g: 0.91 }
};
/* ---------- pneus : hauteur du crissement (Hz), part de note tenue (le reste est du bruit), dérive où ça commence et où ça hurle (°), volume ---------- */
const CRISSE = {
  f1: [640, 0.22, 1.2, 9, 0.9], indy: [610, 0.25, 1.2, 9, 0.9], fr: [700, 0.32, 1.4, 10, 0.9], fe: [760, 0.4, 1.4, 10, 0.9], kart: [1180, 0.55, 1.6, 10, 0.75], gt: [740, 0.42, 1.6, 12, 0.95], proto: [690, 0.34, 1.4, 11, 0.95], hyper: [780, 0.5, 1.6, 12, 0.95],
  stock: [560, 0.5, 1.8, 14, 1], truck: [480, 0.52, 1.8, 14, 1.05], late: [590, 0.48, 1.8, 14, 1], legends: [830, 0.55, 1.8, 14, 0.85], vintage: [940, 0.85, 2, 15, 1], smod: [500, 0.3, 1.6, 12, 1], rx: [850, 0.55, 2, 18, 0.9], drift: [900, 0.8, 2.5, 26, 1.1],
  mod: [600, 0.35, 2, 16, 0.9], sprint: [620, 0.35, 2, 16, 0.9], midget: [760, 0.4, 2, 16, 0.85], derby: [980, 0.85, 2, 16, 0.95], mower: [1040, 0.3, 2, 14, 0.5], monster: [260, 0.4, 2, 18, 1.1]
};

const Moteurs = (() => {
  const waves = new WeakMap(), curves = new Map(), jits = new WeakMap(), TAU = Math.PI * 2;
  const of = (k) => MOTEURS[k] || MOTEURS.stock;
  const rnd = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  /* une onde par moteur et par charge (load : 1 à fond, 0 pied levé), calculée une fois : la somme des explosions du cycle, en série de Fourier.
     Chaque explosion monte en `rise` degrés et retombe en `fall` ; niveau efficace ramené à 0,3 pour que tous les moteurs partent du même volume */
  function wave(ctx, kind, load) {
    let W = waves.get(ctx); if (!W) waves.set(ctx, W = new Map()); const key = kind + load; let w = W.get(key); if (w) return w;
    const E = of(kind), F = FIRE[E.fire] || FIRE.i4, four = E.four && !load, cyc = (E.two ? 360 : 720) * (four ? 2 : 1), N = 640, re = new Float32Array(N), im = new Float32Array(N);
    const shots = four ? [[0, 0], [360, 0]] : F, rise = E.rise * (load ? 1 : 3.2), fall = E.fall * (load ? 1 : 1.35), rough = E.rough * (load ? 1 : 2) + (load ? 0 : 0.05), n1 = cyc / (TAU * fall), n2 = cyc / (TAU * rise);
    let e = 0;
    for (let n = 1; n < N; n++) {
      let a = 0, b = 0; shots.forEach(([d, bk], i) => { const g = (four && i ? 0.28 : 1) * (bk ? E.bank : 1) * (1 + rough * (rnd(i, E.lo) * 2 - 1)), ph = -TAU * n * (d + (bk ? 7 : 0)) / cyc; a += g * Math.cos(ph); b += g * Math.sin(ph); });
      /* filtre de l'explosion : deux pôles (fin, front), le grave extrême retiré */
      const x1 = n / n1, x2 = n / n2, dr = 1 - x1 * x2, di = x1 + x2, m = 1 / (dr * dr + di * di), hr = dr * m, hi = -di * m; const r = a * hr - b * hi, q = a * hi + b * hr;
      re[n] = r; im[n] = -q; e += (r * r + q * q) / 2;
    }
    const k = 0.3 / Math.sqrt(Math.max(e, 1e-12)); for (let n = 1; n < N; n++) { re[n] *= k; im[n] *= k; }
    w = ctx.createPeriodicWave(re, im, { disableNormalization: true }); w.four = four; W.set(key, w); return w;
  }
  function tanhCurve(d) { let c = curves.get(d); if (!c) { const n = 1024; c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = Math.tanh(d * (i / (n - 1) * 2 - 1)) / Math.tanh(d); curves.set(d, c); } return c; }
  /* tremblement lent et irrégulier (±1), en boucle de 3 s : aucun moteur ni aucun pneu ne tient une note parfaitement fixe */
  function jitter(ctx) {
    let b = jits.get(ctx); if (b) return b; const sr = ctx.sampleRate, n = sr * 3, d = (b = ctx.createBuffer(1, n, sr)).getChannelData(0), H = 42 * 3, v = []; for (let i = 0; i < H; i++) v.push(Math.random() * 2 - 1);
    for (let i = 0; i < n; i++) { const x = i / n * H, k = Math.floor(x), a = x - k, s = a * a * (3 - 2 * a); d[i] = v[k % H] * (1 - s) + v[(k + 1) % H] * s; } jits.set(ctx, b); return b;
  }
  const loop = (ctx, buf, off) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, off || 0); return s; };
  const gain = (ctx, v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const biq = (ctx, type, f, q, db) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q == null ? 0.7 : q; if (db != null) b.gain.value = db; return b; };

  /* ---------- la voix d'un moteur ---------- lite : adversaires (une onde, une résonance, pas de souffle) */
  function voice(ctx, dest, lite) {
    const mix = gain(ctx, 1), pre = gain(ctx, 1), ws = ctx.createWaveShaper(), lp = biq(ctx, 'lowpass', 1200, 0.5), hp = biq(ctx, 'highpass', 34, 0.6), amp = gain(ctx, 0), res = [];
    const oL = ctx.createOscillator(), gL = gain(ctx, 0, mix), jg = gain(ctx, 7); loop(ctx, jitter(ctx), Math.random() * 2).connect(jg); oL.connect(gL); jg.connect(oL.detune);
    let node = mix; for (let i = 0; i < (lite ? 2 : 3); i++) { const b = biq(ctx, 'peaking', 300, 1.5, 0); node.connect(b); node = b; res.push(b); }
    node.connect(pre); pre.connect(ws); ws.connect(lp); lp.connect(hp); hp.connect(amp); amp.connect(dest); oL.start();
    const V = { amp, lp, kind: null, spool: 0, thr: 0, f: 0 };
    let oC = null, gC = null, nb = null, nd = null, na = null, tO = null, tG = null, wh = [], wG = null;
    if (!lite) {
      oC = ctx.createOscillator(); gC = gain(ctx, 0, mix); oC.connect(gC); jg.connect(oC.detune); oC.start();
      nb = biq(ctx, 'bandpass', 1000, 0.6); nd = gain(ctx, 0); na = gain(ctx, 0.1, lp); loop(ctx, noiseOf(ctx)).connect(nb); nb.connect(nd); nd.connect(na); const dp = gain(ctx, 1.6, nd.gain); mix.connect(dp);          // souffle haché par les explosions
      tO = ctx.createOscillator(); tG = gain(ctx, 0, amp); tO.connect(tG); tO.start();
    }
    if (!lite) wG = gain(ctx, 1, dest);
    function set(kind) {
      if (V.kind === kind) return; const t = ctx.currentTime; V.kind = kind; const E = of(kind), el = !E.fire;
      if (!el) { oL.setPeriodicWave(wave(ctx, kind, 1)); if (oC) oC.setPeriodicWave(wave(ctx, kind, 0)); }
      else if (lite) oL.type = 'triangle';
      res.forEach((b, i) => { const r = el ? null : E.res[i]; b.frequency.setValueAtTime(r ? r[0] : 1000, t); b.gain.setValueAtTime(r ? r[1] : 0, t); b.Q.setValueAtTime(r ? r[2] : 1, t); });
      ws.curve = tanhCurve(el ? 0.6 : E.drv); V.spool = 0;
      if (nb) nb.frequency.setValueAtTime(E.air[1], t);
      if (wG) { for (const w of wh) { w.o.stop(t + 0.05); w.g.gain.setTargetAtTime(0, t, 0.01); } wh = (E.wh || []).map(([k, v, ty]) => { const o = ctx.createOscillator(), g = gain(ctx, 0, wG); o.type = ty; o.connect(g); o.start(); return { o, g, k, v }; }); }
    }
    /* s : { r régime 0..1,05 ; load gaz 0..1 ; vol volume ; dop Doppler ; tone grave/rageur ; damp vue intérieure 0..1 ; dt ; cut coupé ; tc } */
    function run(s) {
      const E = of(V.kind), t = ctx.currentTime, tc = s.tc || 0.03, r = clamp(s.r, 0, 1.06), rpm = Math.max(60, E.lo + (E.hi - E.lo) * r) * (s.tone || 1), hz = rpm / (E.two ? 60 : 120) * (s.dop || 1), L = s.cut ? 0 : s.load, el = !E.fire;
      V.f = hz; const br = s.bright || 1;
      if (!el) {
        const a = Math.pow(L, 0.7); oL.frequency.setTargetAtTime(hz, t, tc); gL.gain.setTargetAtTime(lite ? 0.45 + 0.55 * a : a, t, 0.025);
        if (oC) { oC.frequency.setTargetAtTime(hz * (E.four ? 0.5 : 1), t, tc); gC.gain.setTargetAtTime((1 - a) * 1.05, t, 0.03); }
        pre.gain.setTargetAtTime(0.85 + 0.4 * L * (0.5 + 0.5 * r), t, 0.04);
      } else if (lite) { oL.frequency.setTargetAtTime(rpm / 60 * 4 * (s.dop || 1), t, tc); gL.gain.setTargetAtTime(0.3 * (0.35 + 0.65 * L), t, 0.05); }
      const C = E.lp || [2500, 6000], cut = (C[0] + (C[1] - C[0]) * L * (0.35 + 0.65 * r)) * (0.7 + 0.3 * r) * br * (1 - 0.62 * (s.damp || 0)); lp.frequency.setTargetAtTime(clamp(Math.min(cut, s.far || 2e4), 120, 16000), t, 0.04);
      amp.gain.setTargetAtTime(s.vol * E.g * (el && !lite ? 0 : (0.56 + 0.44 * L) * (0.6 + 0.4 * r)), t, s.tcv || 0.03);
      if (lite) return;
      na.gain.setTargetAtTime(E.air[0] * (0.25 + 0.75 * L) * (0.3 + 0.7 * r), t, 0.05);
      const wv = s.vol * (0.3 + 0.7 * L) * (el ? 0.25 + 0.75 * r : r) * (1 + 0.8 * (s.damp || 0)) * (el ? E.g : 1); for (const w of wh) { w.o.frequency.setTargetAtTime(Math.min(rpm / 60 * w.k, 15000), t, tc); w.g.gain.setTargetAtTime(w.v * wv, t, 0.05); }
      if (E.turbo) {          // le turbo prend ses tours avec retard, puis souffle quand on lève le pied
        const go = L * clamp(r * 1.5, 0, 1); V.spool += (go - V.spool) * (1 - Math.exp(-(s.dt || 1 / 60) / (go > V.spool ? 0.45 : 0.3))); tO.frequency.setTargetAtTime(1400 + (E.turbo[1] - 1400) * V.spool, t, 0.04); tG.gain.setTargetAtTime(E.turbo[0] * V.spool * V.spool, t, 0.05);
      } else tG.gain.setTargetAtTime(0, t, 0.05);
    }
    return Object.assign(V, { set, run, quiet(tc) { amp.gain.setTargetAtTime(0, ctx.currentTime, tc || 0.1); if (wG) for (const w of wh) w.g.gain.setTargetAtTime(0, ctx.currentTime, tc || 0.1); } });
  }
  /* décharge du turbo : souffle qui descend ; flut : le gros turbo du drift qui bafouille (« stututu ») */
  function blow(ctx, dest, t, v, flut) {
    const s = ctx.createBufferSource(), f = biq(ctx, 'bandpass', 3600, 1.1), g = gain(ctx, 0, dest), D = flut ? 0.55 : 0.32; s.buffer = noiseOf(ctx); s.connect(f); f.connect(g);
    f.frequency.setValueAtTime(flut ? 2400 : 4600, t); f.frequency.exponentialRampToValueAtTime(flut ? 900 : 1500, t + D); g.gain.setValueAtTime(0.0001, t);
    if (flut) for (let i = 0; i < 9; i++) { const u = t + i * (0.036 + i * 0.0035); g.gain.setTargetAtTime(v * (1 - i / 10), u, 0.004); g.gain.setTargetAtTime(v * 0.08, u + 0.014, 0.006); }
    else { g.gain.exponentialRampToValueAtTime(v, t + 0.02); } g.gain.setTargetAtTime(0, t + D * 0.75, 0.05);
    s.start(t, Math.random() * 0.4, D + 0.3);
  }
  /* détonation d'échappement : claquement sec + coup sourd */
  function bang(ctx, dest, t, v, f0) {
    const s = ctx.createBufferSource(), f = biq(ctx, 'bandpass', (f0 || 900) * (0.75 + Math.random() * 0.5), 0.8), g = gain(ctx, 0, dest); s.buffer = noiseOf(ctx); s.connect(f); f.connect(g);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.05 + Math.random() * 0.05); s.start(t, Math.random() * 0.5, 0.12);
    const o = ctx.createOscillator(), h = gain(ctx, 0, dest); o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.05); h.gain.setValueAtTime(v * 0.7, t); h.gain.exponentialRampToValueAtTime(0.0008, t + 0.07); o.connect(h); o.start(t); o.stop(t + 0.09);
  }

  /* ---------- pneus, route et air de la voiture du joueur ---------- */
  function route(ctx, dest) {
    const J = jitter(ctx), N = noiseOf(ctx);
    const band = (type, f, q, off) => { const s = loop(ctx, N, off), b = biq(ctx, type, f, q), g = gain(ctx, 0, dest); s.connect(b); b.connect(g); return { f: b, g }; };
    const grain = (n, rate, depth) => { const s = loop(ctx, J, Math.random()), g = gain(ctx, depth); s.playbackRate.value = rate; s.connect(g); g.connect(n.gain); };
    /* crissement : une note qui tremble (la gomme accroche et lâche) + du bruit autour */
    const sq = ctx.createOscillator(), sf = biq(ctx, 'bandpass', 1100, 0.9), sg = gain(ctx, 0, dest), sj = gain(ctx, 70); sq.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(8), new Float32Array([0, 1, 0.55, 0.62, 0.2, 0.24, 0.08, 0.1]))); loop(ctx, J, 1.1).connect(sj); sj.connect(sq.detune); sq.connect(sf); sf.connect(sg); sq.start();
    const sn = band('bandpass', 900, 2.6, 0.2), rl = band('lowpass', 420, 0.5, 0.35), su = band('bandpass', 600, 0.6, 0.5), sa = gain(ctx, 0.55, dest), wt = band('highpass', 3400, 0.5, 0.1), sc = band('bandpass', 2900, 1.6, 0.6), air = band('bandpass', 1400, 0.45, 0.8), bf = band('lowpass', 150, 0.8, 0.15);
    su.g.disconnect(); su.g.connect(sa); grain(sa, 1.7, 0.75);          // grain : l'herbe, la terre et le gravier ne sont jamais réguliers
    const ba = gain(ctx, 0.6, dest); bf.g.disconnect(); bf.g.connect(ba); grain(ba, 0.35, 0.6);
    const pu = ctx.createOscillator(), pf = biq(ctx, 'lowpass', 900, 0.7), pg = gain(ctx, 0, dest), W = 96, co = new Float32Array(W); for (let n = 1; n < W; n++) co[n] = Math.exp(-n / 22); pu.setPeriodicWave(ctx.createPeriodicWave(co, new Float32Array(W))); pu.connect(pf); pf.connect(pg); pu.start();          // vibreur, pneu crevé : des coups réguliers
    let pops = 0;
    /* s : { kind, v, beta (°), load (0..1 de l'adhérence), front, brk, spin, surf 0..3, dirt, wet, kerb, flat, drs, draft, scrape, soft, air, damp } */
    function run(s) {
      const t = ctx.currentTime, C = CRISSE[s.kind] || CRISSE.stock, sp = clamp(s.v / 14, 0, 1), on = s.air ? 0 : 1, tar = s.surf <= 1 && !s.dirt ? on : 0, dry = 1 - clamp(s.wet * 1.25, 0, 1), dm = 1 - 0.35 * s.damp;
      /* pneus : de la limite d'adhérence (la gomme chante) à la glissade (elle hurle), plus le patinage au départ et les freinages à la limite */
      const sl = Math.pow(clamp((s.beta - C[2]) / (C[3] - C[2]), 0, 1), 0.6), sing = Math.pow(clamp((s.load - 0.84) / 0.16, 0, 1), 1.5) * 0.2, lock = clamp((s.brk - 0.86) / 0.14, 0, 1) * clamp(s.v / 30, 0, 1) * 0.16;
      const k = clamp(Math.max(sl, sing, lock, s.spin * 0.8), 0, 1) * sp * tar, note = C[0] * (0.84 + 0.2 * k) * (s.front ? 0.8 : 1) * (1 - 0.12 * clamp(s.v / 80, 0, 1)), q = k * C[4] * dm;
      sq.frequency.setTargetAtTime(note, t, 0.05); sf.frequency.setTargetAtTime(note * 1.7, t, 0.05); sj.gain.setTargetAtTime(45 + 80 * k, t, 0.1); sg.gain.setTargetAtTime(q * C[1] * 0.2 * dry * dry, t, 0.045);
      sn.f.frequency.setTargetAtTime(note * 1.35, t, 0.05); sn.g.gain.setTargetAtTime(q * (1.15 - C[1]) * 0.5 * dry, t, 0.045);
      rl.f.frequency.setTargetAtTime(260 + s.v * 5, t, 0.1); rl.g.gain.setTargetAtTime(on * 0.045 * clamp(s.v / 70, 0, 1) * (s.surf === 1 ? 1.6 : 1) * (1 + 0.5 * s.damp), t, 0.1);
      /* ce qu'il y a sous les roues */
      const g = s.surf === 2 ? [230, 0.5, 0.5] : s.surf === 3 ? [1750, 0.55, 0.62] : s.dirt ? [560 + 500 * sl, 0.5, 0.07 + 0.2 * sl + 0.1 * s.spin] : null, sv = clamp(s.v / 22, 0, 1);
      if (g) { su.f.frequency.setTargetAtTime(g[0], t, 0.05); su.f.Q.setTargetAtTime(g[1], t, 0.05); } su.g.gain.setTargetAtTime(g ? g[2] * sv * on : 0, t, 0.05);
      wt.g.gain.setTargetAtTime(tar * clamp(s.wet, 0, 1) * (0.05 * clamp(s.v / 60, 0, 1) + 0.09 * k), t, 0.1);
      if (s.surf === 3 && s.v > 4 && on && Math.random() < 0.35) { pops++; Synth.burst(ctx, dest, t, 0.025, 'bandpass', 2600 + Math.random() * 3200, 4, 0.12 + 0.2 * Math.random()); }          // cailloux dans les passages de roue
      const pu1 = s.kerb && on ? 1 : 0, pu2 = s.flat && !pu1 ? 1 : 0; if (pu1 || pu2) { pu.frequency.setTargetAtTime(Math.max(2, s.v / (pu1 ? 0.8 : 2.1)), t, 0.03); pf.frequency.setTargetAtTime(pu1 ? 1100 : 420, t, 0.03); } pg.gain.setTargetAtTime((pu1 * 0.3 + pu2 * 0.5) * clamp(s.v / 12, 0, 1), t, 0.025);
      /* frottement contre le mur (tôle) ou les pneus (gomme), air de l'aileron ouvert, turbulences dans l'aspiration */
      sc.f.frequency.setTargetAtTime(s.soft ? 700 : 2300 + s.v * 14, t, 0.05); sc.g.gain.setTargetAtTime(clamp((s.scrape - 3) / 30, 0, 1) * 0.22, t, 0.04);
      air.f.frequency.setTargetAtTime(700 + s.v * 12, t, 0.08); air.g.gain.setTargetAtTime(s.drs ? 0.11 * clamp(s.v / 70, 0, 1.2) : 0, t, 0.07);
      bf.g.gain.setTargetAtTime(0.3 * clamp(s.draft, 0, 1) * clamp((s.v - 25) / 45, 0, 1), t, 0.2);
    }
    return { run, quiet() { const t = ctx.currentTime; for (const g of [sg, sn.g, rl.g, su.g, wt.g, sc.g, air.g, bf.g, pg]) g.gain.setTargetAtTime(0, t, 0.06); }, get pebbles() { return pops; } };
  }
  /* aileron mobile : le vérin (note qui monte ou descend) puis la butée */
  function flap(ctx, dest, t, open, v) {
    const o = ctx.createOscillator(), g = gain(ctx, 0, dest); o.type = 'triangle'; o.frequency.setValueAtTime(open ? 620 : 1500, t); o.frequency.exponentialRampToValueAtTime(open ? 1700 : 520, t + 0.09); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1 * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(g); o.start(t); o.stop(t + 0.14);
    Synth.burst(ctx, dest, t + 0.08, 0.06, 'bandpass', open ? 2700 : 1500, 2.2, 0.42 * v); Synth.burst(ctx, dest, t + 0.08, open ? 0.34 : 0.2, 'bandpass', open ? 1500 : 700, 0.6, (open ? 0.2 : 0.3) * v);
  }
  return { of, wave, voice, route, blow, bang, flap, jitter, gain, biq };
})();

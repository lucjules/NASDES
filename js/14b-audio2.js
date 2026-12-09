'use strict';
/* =====================================================================
   8c. SON, SUITE : effets riches, musique de menus, radio d'équipe et commentateurs
   Tout est procédural (WebAudio) ; la voix utilise SpeechSynthesis quand le navigateur en propose une (sinon : texte seul).
   Les fonctions d'effets/de musique prennent (ctx, dest, …) : elles marchent aussi sur un OfflineAudioContext (tests).
   ===================================================================== */

/* ---------- bruit blanc partagé par contexte ---------- */
const _noiseBuf = new WeakMap();
function noiseOf(ctx) {
  let b = _noiseBuf.get(ctx);
  if (!b) { const n = ctx.sampleRate | 0, d = (b = ctx.createBuffer(1, n, ctx.sampleRate)).getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; _noiseBuf.set(ctx, b); }
  return b;
}
const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

/* ---------- briques de synthèse ---------- */
const Synth = {
  /* note : oscillateur → passe-bas → enveloppe */
  note(ctx, dest, t, freq, dur, type, vol, lp, att) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); att = att || 0.008;
    o.type = type; o.frequency.setValueAtTime(freq, t); f.type = 'lowpass'; f.frequency.value = lp || 2400;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.03);
  },
  burst(ctx, dest, t, dur, type, freq, q, vol, pan) {                   // salve de bruit filtré
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseOf(ctx);
    f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.012, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g);
    if (pan != null && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(dest); } else g.connect(dest);
    s.start(t, Math.random() * 0.5, dur + 0.05); return f;
  },
  kick(ctx, dest, t, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.3); },
  snare(ctx, dest, t, v) { Synth.burst(ctx, dest, t, 0.16, 'bandpass', 1900, 0.9, v); Synth.note(ctx, dest, t, 190, 0.1, 'triangle', v * 0.7, 900); },
  hat(ctx, dest, t, v) { Synth.burst(ctx, dest, t, 0.045, 'highpass', 7000, 0.7, v); },
  pad(ctx, dest, t, freqs, dur, vol) {                                  // nappe douce : deux dents de scie désaccordées par note
    for (const fq of freqs) for (const dt of [-6, 6]) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = fq; o.detune.value = dt; f.type = 'lowpass'; f.frequency.value = 750;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.5); g.gain.setValueAtTime(vol, t + dur - 0.5); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.2);
      o.connect(f); f.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.25);
    }
  }
};

/* ---------- effets sonores ponctuels (utilisables hors ligne) ---------- */
const FxSound = {
  whoosh(ctx, dest, t, power, pan) {                                    // voiture qui double : souffle qui monte puis retombe, placé à gauche / à droite
    const f = Synth.burst(ctx, dest, t, 0.42, 'bandpass', 600, 1.2, 0.55 * power, pan); f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(2300, t + 0.2); f.frequency.exponentialRampToValueAtTime(900, t + 0.42);
  },
  crunch(ctx, dest, t, power) {                                         // tôle froissée : claquement métallique + grondement
    Synth.burst(ctx, dest, t, 0.32, 'bandpass', 2300, 3, 0.7 * power); Synth.burst(ctx, dest, t, 0.5, 'lowpass', 380, 0.8, 0.8 * power);
    Synth.note(ctx, dest, t, 187, 0.16, 'square', 0.16 * power, 1500); Synth.note(ctx, dest, t + 0.03, 263, 0.12, 'square', 0.1 * power, 1500);
  },
  gun(ctx, dest, t) { for (let i = 0; i < 5; i++) Synth.burst(ctx, dest, t + i * 0.1, 0.055, 'bandpass', 3100, 5, 0.6); },       // clé à choc pendant l'arrêt aux stands
  cheer(ctx, dest, t) {                                                 // la foule explose
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseOf(ctx); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.6;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4); s.loop = true; s.connect(f); f.connect(g); g.connect(dest); s.start(t, 0, 2.5);
  },
  radioClick(ctx, dest, t) { Synth.burst(ctx, dest, t, 0.14, 'bandpass', 1800, 1.6, 0.18); Synth.note(ctx, dest, t + 0.02, 1320, 0.07, 'sine', 0.1, 4000); Synth.note(ctx, dest, t + 0.09, 990, 0.06, 'sine', 0.07, 4000); }
};

/* ---------- sons continus : vent, pluie, foule, harmoniques du moteur, doublures ---------- */
const Sfx = (() => {
  let A = null, wind = null, crowd = null, rain = null, harm = null, swell = 0, pitStage = '';
  const side = new Map(); let nWh = 0, whT = 0; const stat = { whoosh: 0, crunch: 0, gun: 0, cheer: 0, click: 0 };
  function init() {
    A = Sound.api(); if (!A) return false;
    const { ctx } = A, master = A.fx;
    const mk = (type, f, q) => { const s = ctx.createBufferSource(); s.buffer = noiseOf(ctx); s.loop = true; const ff = ctx.createBiquadFilter(); ff.type = type; ff.frequency.value = f; ff.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(ff); ff.connect(g); g.connect(master); s.start(); return { f: ff, g }; };
    wind = mk('highpass', 900, 0.5); crowd = mk('bandpass', 520, 0.8); rain = mk('highpass', 3200, 0.6);
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), am = ctx.createGain(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 1000; am.gain.value = 0.5; g.gain.value = 0; lfo.frequency.value = 14; lg.gain.value = 0.5;      // modulation d'amplitude : « gargouillis » de V8
    lfo.connect(lg); lg.connect(am.gain); o.connect(f); f.connect(am); am.connect(g); g.connect(A.eng); o.start(); lfo.start(); harm = { o, g, lfo };
    return true;
  }
  const at = (n, v, tc) => n.setTargetAtTime(v, A.ctx.currentTime, tc);
  function update(G, dt) {
    if (!A && !init()) return;
    if (!Sound.live()) return;
    const p = G.player, R = G.race, run = R.state === 'green' || R.state === 'finished', v = Math.hypot(p.vx, p.vz), cock = ChaseCam.mode === 2 || ChaseCam.mode === 3;
    at(wind.g.gain, run ? Math.pow(clamp(v / 85, 0, 1), 2) * (cock ? 0.12 : 0.07) : 0, 0.2); at(wind.f.frequency, 700 + v * 14, 0.2);
    at(rain.g.gain, Weather.rain * (cock ? 0.09 : 0.055), 0.4);
    swell *= Math.exp(-dt / 2.4);
    at(crowd.g.gain, R.state === 'menu' ? 0 : 0.016 + 0.01 * (p.rank <= 3 ? 1 : 0) + swell * 0.1, 0.5);
    const hz = 45 + v * 1.9 + p.thr * 16, on = run && !p.out && !p.gone;
    at(harm.o.frequency, hz * 2, 0.06); at(harm.lfo.frequency, hz / 3.2, 0.1); at(harm.g.gain, on ? 0.02 + 0.05 * p.thr : 0, 0.1);
    // voitures qui doublent : souffle placé à gauche / à droite quand l'écart longitudinal change de signe tout près
    whT -= dt; if (whT <= 0) { whT = 1; nWh = 0; }
    if (run) {
      const sn = Math.sin(p.th), cs = Math.cos(p.th);
      for (const c of G.cars) {
        if (c === p || c.gone) continue;
        const rx = c.x - p.x, rz = c.z - p.z, fwd = rx * sn + rz * cs, lat = rx * cs - rz * sn;
        if (Math.abs(fwd) > 30 || Math.abs(lat) > 14) { side.delete(c.idx); continue; }
        const sg = fwd > 0 ? 1 : -1, pv = side.get(c.idx); side.set(c.idx, sg);
        if (pv && pv !== sg && nWh < 3) { const rel = Math.abs(Math.hypot(c.vx, c.vz) - v); if (rel > 4) { nWh++; stat.whoosh++; FxSound.whoosh(A.ctx, A.fx, A.ctx.currentTime, clamp(rel / 30, 0.25, 1), -clamp(lat / 8, -1, 1)); } }
      }
    }
    const st = p.pit ? p.pit.stage : '';
    if (st !== pitStage) { if (st === 'service') stat.gun++, FxSound.gun(A.ctx, A.fx, A.ctx.currentTime); pitStage = st; }
  }
  const crunch = (vn) => { if (A && Sound.live()) stat.crunch++, FxSound.crunch(A.ctx, A.fx, A.ctx.currentTime, clamp(vn / 20, 0.2, 1)); };
  const cheer = () => { if (A && Sound.live()) { stat.cheer++; FxSound.cheer(A.ctx, A.fx, A.ctx.currentTime); swell = 1; } };
  const click = () => { if (A && Sound.live()) stat.click++, FxSound.radioClick(A.ctx, A.fx, A.ctx.currentTime); };
  return { update, crunch, cheer, click, stat, reset() { side.clear(); swell = 0; pitStage = ''; } };
})();

/* ---------- radio musicale (OVALIA 3 lot 9) : 6 styles générés dans le jeu, chansons de 24 mesures qui s'enchaînent ----------
   Chaque chanson : progression d'accords du style, tonalité décalée, couches qui s'ajoutent pendant 8 mesures, pause des percussions
   aux mesures 16-17. Les stations : un style chacune, ou « Mélange » qui change de style à chaque chanson. */
const MUSIC_STATIONS = [
  { name: 'Mélange', style: null }, { name: 'Néon FM', style: 'synth', tag: 'Synthwave' }, { name: 'Piston Rock', style: 'rock', tag: 'Rock' },
  { name: 'Club Circuit', style: 'electro', tag: 'Électro' }, { name: 'Funk Garage', style: 'funk', tag: 'Funk' }, { name: 'Lo-fi Paddock', style: 'lofi', tag: 'Lo-fi' },
  { name: 'Speedway Country', style: 'country', tag: 'Country' }
];
const Music = (() => {
  const m3 = (r) => [r, r + 3, r + 7], M3 = (r) => [r, r + 4, r + 7], m7 = (r) => [r, r + 3, r + 7, r + 10], M7 = (r) => [r, r + 4, r + 7, r + 11], d7 = (r) => [r, r + 4, r + 7, r + 10];
  const f = midiHz, SONG = 24, TR = [0, 2, -3, 5, -2, 3];
  const PENTA = [0, 3, 5, 7, 10, 12, 15], MAJP = [0, 2, 4, 7, 9, 12, 14];
  /* saturation partagée par destination (guitare du rock) */
  const distOf = new WeakMap();
  function dist(ctx, dest) {
    const m = distOf.get(dest); if (m && m.ctx === ctx) return m.node;
    const sh = ctx.createWaveShaper(), n = 1024, cv = new Float32Array(n); for (let i = 0; i < n; i++) cv[i] = Math.tanh((i / (n - 1) * 2 - 1) * 5) * 0.8; sh.curve = cv;
    const lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 2900; g.gain.value = 0.55; sh.connect(lp); lp.connect(g); g.connect(dest);
    distOf.set(dest, { ctx, node: sh }); return sh;
  }
  const clap = (ctx, d, t, v) => { for (let j = 0; j < 3; j++) Synth.burst(ctx, d, t + j * 0.011, 0.08 + j * 0.03, 'bandpass', 1500, 1.1, v * (j === 2 ? 1 : 0.6)); };
  const ohat = (ctx, d, t, v) => Synth.burst(ctx, d, t, 0.13, 'highpass', 6500, 0.7, v);
  const crash = (ctx, d, t, v) => Synth.burst(ctx, d, t, 1.3, 'highpass', 5200, 0.5, v);
  /* style : bpm, progressions (accords [basse midi, fonction]), jeu d'une mesure. L = couches (0 … 8), k = mesure dans la chanson, R = hasard de la chanson */
  const STY = {
    synth: { bpm: 100, progs: [[[45, m3], [41, M3], [48, M3], [43, M3]], [[38, m3], [46, M3], [41, M3], [48, M3]], [[40, m3], [48, M3], [43, M3], [38, M3]]],
      play(ctx, d, t, B, L, c) {
        Synth.pad(ctx, d, t, c.p.map(f), 4 * B, 0.05); const root = f(c.r);
        for (let i = 0; i < 8; i++) Synth.note(ctx, d, t + i * B / 2, root * (i % 4 === 3 ? 2 : 1), B * 0.45, 'sawtooth', 0.3, 320);          // basse en croches
        if (L >= 1) for (let i = 0; i < 8; i++) Synth.hat(ctx, d, t + i * B / 2, i % 2 ? 0.14 : 0.06);
        if (L >= 2) { Synth.kick(ctx, d, t, 0.8); Synth.kick(ctx, d, t + 2 * B, 0.7); if (L % 2) Synth.kick(ctx, d, t + 2.5 * B, 0.5); }
        if (L >= 3) { Synth.snare(ctx, d, t + B, 0.22); Synth.snare(ctx, d, t + 3 * B, 0.22); }
        if (L >= 4) { const pat = [[0, 2, 1, 2, 0, 2, 1, 2], [0, 1, 2, 1, 2, 1, 0, 1]][L % 2]; for (let i = 0; i < 8; i++) Synth.note(ctx, d, t + i * B / 2, f(c.p[pat[i]] + 12), B * 0.6, 'triangle', 0.2, 2600); }
      } },
    rock: { bpm: 138, progs: [[[40, M3], [36, M3], [38, M3], [45, M3]], [[45, M3], [43, M3], [41, M3], [43, M3]], [[38, M3], [41, M3], [43, M3], [36, M3]]],
      play(ctx, d, t, B, L, c, k, R) {
        const g = dist(ctx, d), pw = [c.r + 12, c.r + 19, c.r + 24];
        if (k % 2 === 0 && L >= 2) for (const m of pw) Synth.note(ctx, g, t, f(m), 1.9 * B, 'sawtooth', 0.1, 3200, 0.01);          // accord tenu
        else for (let i = 0; i < 8; i++) for (const m of pw.slice(0, 2)) Synth.note(ctx, g, t + i * B / 2, f(m), B * 0.28, 'sawtooth', 0.09, 1500);          // croches étouffées
        for (let i = 0; i < 8; i++) Synth.note(ctx, d, t + i * B / 2, f(c.r), B * 0.4, 'square', 0.16, 420);
        if (L >= 1) for (let i = 0; i < 8; i++) Synth.hat(ctx, d, t + i * B / 2, i % 2 ? 0.07 : 0.12);
        if (L >= 2) { Synth.kick(ctx, d, t, 0.9); Synth.kick(ctx, d, t + 2 * B, 0.8); Synth.kick(ctx, d, t + 2.5 * B, 0.6); }
        if (L >= 3) { Synth.snare(ctx, d, t + B, 0.32); Synth.snare(ctx, d, t + 3 * B, 0.32); }
        if (L >= 4 && k % 4 === 0) crash(ctx, d, t, 0.07);
        if (L >= 6 && k % 4 >= 2) for (let i = 0; i < 8; i++) { if (R(k * 8 + i) < 0.25) continue; Synth.note(ctx, g, t + i * B / 2, f(c.r + 24 + PENTA[(R(k * 8 + i + 99) * 6) | 0]), B * 0.45, 'square', 0.06, 2600); }          // solo pentatonique
      } },
    electro: { bpm: 124, progs: [[[41, m3], [37, M3], [44, M3], [39, M3]], [[45, m3], [41, M3], [36, M3], [43, M3]], [[38, m3], [46, M3], [41, M3], [45, m3]]],
      play(ctx, d, t, B, L, c, k, R) {
        for (let i = 0; i < 4; i++) { Synth.kick(ctx, d, t + i * B, 0.85); Synth.note(ctx, d, t + (i + 0.5) * B, f(c.r + 12), B * 0.42, 'sawtooth', 0.26, 560); }          // 4 temps + basse à contretemps
        if (L >= 1) for (let i = 0; i < 4; i++) ohat(ctx, d, t + (i + 0.5) * B, 0.1);
        if (L >= 2) { clap(ctx, d, t + B, 0.16); clap(ctx, d, t + 3 * B, 0.16); }
        if (L >= 3) for (const q of [0.75, 1.5, 2.75, 3.5]) for (const m of c.p) Synth.note(ctx, d, t + q * B, f(m + 12), 0.15, 'square', 0.04, 2300);          // accords piqués
        if (L >= 4) for (let i = 0; i < 16; i++) Synth.hat(ctx, d, t + i * B / 4, i % 4 === 2 ? 0.06 : 0.025);
        if (L >= 6) { const pat = [0, 1, 2, 1, 0, 2, 1, 2]; for (let i = 0; i < 16; i++) Synth.note(ctx, d, t + i * B / 4, f(c.p[pat[(i + k) % 8]] + 24), 0.12, 'triangle', 0.07, 4200); }
      } },
    funk: { bpm: 108, progs: [[[40, m7], [40, m7], [45, d7], [45, d7]], [[38, m7], [43, d7], [38, m7], [43, d7]], [[45, m7], [38, d7], [45, m7], [38, d7]]],
      play(ctx, d, t, B, L, c, k, R) {
        const BP = [[0, 0], [0.75, 0], [1.5, 12], [2, 10], [2.5, 7], [3.25, 12]];
        for (const [q, n] of BP) Synth.note(ctx, d, t + q * B, f(c.r + n), B * 0.3, 'square', 0.22, 760);          // basse syncopée
        if (L >= 1) { for (let i = 0; i < 16; i++) Synth.hat(ctx, d, t + i * B / 4, i % 4 === 2 ? 0.11 : i % 2 ? 0.035 : 0.07); for (const q of [0, 0.75, 2.5]) Synth.kick(ctx, d, t + q * B, 0.75); }
        if (L >= 2) { Synth.snare(ctx, d, t + B, 0.26); Synth.snare(ctx, d, t + 3 * B, 0.26); Synth.snare(ctx, d, t + 1.75 * B, 0.05); Synth.snare(ctx, d, t + 3.25 * B, 0.05); }
        if (L >= 3) for (const q of [0.5, 1.25, 2.5, 3, 3.75]) for (const m of c.p) Synth.note(ctx, d, t + q * B, f(m + 12), 0.08, 'square', 0.035, 2700);          // clavinet
        if (L >= 5 && k % 2 === 1) for (const m of c.p) Synth.note(ctx, d, t + 3.5 * B, f(m + 12), B * 0.9, 'sawtooth', 0.06, 1900, 0.02);          // cuivres
        if (L >= 7 && k % 4 < 2) for (let i = 0; i < 6; i++) Synth.note(ctx, d, t + (i * 0.5 + 0.25) * B, f(c.r + 24 + PENTA[(R(k * 6 + i) * 6) | 0]), B * 0.35, 'triangle', 0.09, 3200);
      } },
    lofi: { bpm: 78, progs: [[[41, M7], [40, m7], [38, m7], [36, M7]], [[38, m7], [43, d7], [36, M7], [45, m7]], [[39, M7], [38, m7], [36, m7], [46, M3]]],
      play(ctx, d, t, B, L, c, k, R) {
        const sw = B * 0.14;
        Synth.pad(ctx, d, t, c.p.map(f), 4 * B, 0.03);
        for (const q of [0, 1.5, 2.5]) c.p.forEach((m, j) => Synth.note(ctx, d, t + q * B + j * 0.025, f(m), B * 1.3, 'triangle', 0.07, 1700, 0.012));          // piano électrique égrené
        Synth.note(ctx, d, t, f(c.r), B * 1.3, 'triangle', 0.3, 380); Synth.note(ctx, d, t + 2.5 * B, f(c.r + 7), B * 1.2, 'triangle', 0.24, 380);
        if (L >= 1) { Synth.kick(ctx, d, t, 0.55); Synth.kick(ctx, d, t + 2.5 * B + sw, 0.45); for (let i = 0; i < 8; i++) Synth.hat(ctx, d, t + i * B / 2 + (i % 2 ? sw : 0), i % 2 ? 0.03 : 0.05); }
        if (L >= 2) { Synth.snare(ctx, d, t + B, 0.11); Synth.snare(ctx, d, t + 3 * B, 0.11); }
        for (let i = 0; i < 6; i++) Synth.burst(ctx, d, t + R(k * 13 + i) * 4 * B, 0.012, 'highpass', 3200, 0.6, 0.018);          // craquements du vinyle
        if (L >= 5) for (let i = 0; i < 3; i++) { if (R(k * 3 + i + 50) < 0.3) continue; Synth.note(ctx, d, t + (i * 1.25 + 0.5) * B + sw, f(c.r + 24 + MAJP[(R(k * 3 + i) * 6) | 0]), B * 0.9, 'triangle', 0.08, 2500, 0.02); }
      } },
    country: { bpm: 150, progs: [[[43, M3], [36, M3], [43, M3], [38, M3]], [[38, M3], [43, M3], [45, M3], [38, M3]], [[45, M3], [38, M3], [40, M3], [45, M3]]],
      play(ctx, d, t, B, L, c, k, R) {
        Synth.note(ctx, d, t, f(c.r), B * 0.8, 'triangle', 0.34, 700); Synth.note(ctx, d, t + 2 * B, f(c.r - 5), B * 0.8, 'triangle', 0.3, 700);          // basse alternée fondamentale / quinte
        for (const q of [1, 3]) { for (const m of c.p) Synth.note(ctx, d, t + q * B, f(m), 0.09, 'square', 0.035, 2100); Synth.hat(ctx, d, t + q * B, 0.08); }          // le « chick »
        if (L >= 1) { Synth.kick(ctx, d, t, 0.5); Synth.kick(ctx, d, t + 2 * B, 0.45); }
        if (L >= 2) for (let i = 0; i < 8; i++) Synth.burst(ctx, d, t + i * B / 2, 0.05, 'bandpass', 2800, 0.8, i % 2 ? 0.05 : 0.09);          // caisse claire « train »
        if (L >= 3) { const roll = [0, 1, 2, 0, 1, 2, 0, 1]; for (let i = 0; i < 8; i++) Synth.note(ctx, d, t + i * B / 2, f(c.p[roll[i]] + 12), 0.2, 'triangle', 0.1, 5000); }          // banjo
        if (L >= 6 && k % 4 < 2) { Synth.note(ctx, d, t, f(c.p[2] + 12), 2 * B, 'sawtooth', 0.06, 2400, 0.07); Synth.note(ctx, d, t + 2 * B, f(c.p[1] + 12 + (R(k) < 0.5 ? 0 : 2)), 2 * B, 'sawtooth', 0.06, 2400, 0.07); }          // violon
      } }
  };
  const STYLE_IDS = Object.keys(STY);
  const TITLES = {
    synth: ['Néons du paddock', 'Nuit à 300', 'Ligne d\'arrivée', 'Rétroviseur', 'Aspiration', 'Horizon chrome'],
    rock: ['Pied au plancher', 'Rupteur', 'Le mur du 4', 'Gomme brûlée', 'Drapeau noir', 'Tôle froissée'],
    electro: ['Pit-lane 124', 'Télémétrie', 'Chicane', 'Feux rouges', 'Overdrive', 'Quatre roues'],
    funk: ['Garage funky', 'Clé de 12', 'Cric hydraulique', 'Ravitaillement', 'Groove de stand', 'Boîte à gants'],
    lofi: ['Pluie sur la piste', 'Tour de refroidissement', 'Café au paddock', 'Pneus tièdes', 'Après la course', 'Drapeau à damier'],
    country: ['Ovale du dimanche', 'Poussière rouge', 'Camion de nuit', 'Banking du Sud', 'Bottes et pistons', 'Route des 500 tours']
  };
  const hash = (n) => { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
  let station = 0, style = 'synth', song = 0, k = 0, title = TITLES.synth[0], onSong = null, ident = false;
  const rnd = (i) => hash(song * 977 + i * 31 + 7);
  function newSong(keep) {
    song++; k = 0;
    const S = MUSIC_STATIONS[station];
    if (S.style) style = S.style; else if (!keep) style = STYLE_IDS[(STYLE_IDS.indexOf(style) + 1) % STYLE_IDS.length];
    const L = TITLES[style]; title = L[(hash(song * 13 + 5) * L.length) | 0];
    if (onSong) try { onSong(info()); } catch (e) {}
  }
  const info = () => ({ station, name: MUSIC_STATIONS[station].name, style, tag: (MUSIC_STATIONS.find((s) => s.style === style) || {}).tag, title });
  /* programme la mesure suivante à partir de t ; renvoie sa durée */
  function play(ctx, dest, t) {
    if (k >= SONG) newSong(false);
    const S = STY[style], B = 60 / S.bpm, prog = S.progs[song % S.progs.length], cc = prog[(k >> 1) & 3], tr = TR[song % TR.length];
    const c = { r: cc[0] + tr, p: cc[1](cc[0] + 12 + tr) }, L = k === 16 || k === 17 ? 1 : Math.min(k, 8);
    if (ident) { ident = false; identAt(ctx, dest, t); }
    S.play(ctx, dest, t, B, L, c, k, rnd); k++; return 4 * B;
  }
  /* jingle de la station (au changement manuel) : balayage de bruit + trois notes */
  function identAt(ctx, dest, t) { Synth.burst(ctx, dest, t, 0.3, 'bandpass', 1300, 3, 0.05); [76, 79, 84].forEach((m, i) => Synth.note(ctx, dest, t + 0.06 + i * 0.11, f(m), 0.35, 'triangle', 0.12, 4000)); }
  let ctxL = null, bus = null, nextT = 0, last = -1, n = 0;
  function update(want, level) {                                        // appelé à chaque image ; want = faut-il de la musique maintenant
    const a = Sound.api(); if (!a) return;
    if (!bus || ctxL !== a.ctx) { ctxL = a.ctx; bus = ctxL.createGain(); bus.gain.value = 0; bus.connect(a.mus); nextT = 0; last = -1; }
    const target = want && Sound.live() ? level : 0;
    if (target !== last) { bus.gain.setTargetAtTime(target, ctxL.currentTime, target ? 0.8 : 0.35); last = target; }
    if (target <= 0) { if (nextT) nextT = 0; return; }
    const now = ctxL.currentTime; if (!nextT || nextT < now) nextT = now + 0.08;
    while (nextT < now + 1.4) { nextT += play(ctxL, bus, nextT); n++; }
  }
  /* change de station : la nouvelle chanson commence à la mesure suivante, avec le jingle */
  function setStation(i) {
    i = clamp(i | 0, 0, MUSIC_STATIONS.length - 1); if (i === station && k > 0) return info();
    station = i; ident = true; k = SONG; const S = MUSIC_STATIONS[i]; if (S.style) style = S.style;
    newSong(true); k = 0; return info();
  }
  /* rendu hors ligne (tests) : nb mesures d'un style donné (synthwave par défaut) */
  function renderOffline(ctx, nb, sty) {
    const g = ctx.createGain(); g.gain.value = 0.5; g.connect(ctx.destination);
    const keep = [style, song, k]; style = sty || 'synth'; song = 0; k = 0; let t = 0;
    for (let i = 0; i < nb; i++) t += play(ctx, g, t);
    [style, song, k] = keep; return t;
  }
  return { update, renderOffline, setStation, STYLES: STYLE_IDS, get BAR() { return 240 / STY[style].bpm; }, get active() { return last > 0; }, get bars() { return n; }, get now() { return info(); },
    set onSong(fn) { onSong = fn; }, get station() { return station; }, reset() { n = 0; nextT = 0; k = 0; } };
})();

/* ---------- parole : SpeechSynthesis si disponible (repli : texte seul) ---------- */
const Voice = (() => {
  const ok = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  let voices = [];
  const load = () => { try { voices = speechSynthesis.getVoices() || []; } catch (e) { voices = []; } return voices.length; };
  if (ok) { load(); try { speechSynthesis.addEventListener('voiceschanged', load); } catch (e) {} }
  const LANG = { fr: 'fr-FR', en: 'en-US' };
  const score = (v) => (/natural|neural|online|premium|enhanced|wavenet|siri/i.test(v.name) ? 6 : 0) + (/google|microsoft|apple|amélie|thomas|audrey/i.test(v.name) ? 2 : 0) - (/espeak|compact|robot/i.test(v.name) ? 8 : 0) + (v.localService === false ? 1 : 0);
  function pick(lang, who) { const l = voices.filter((v) => v.lang && v.lang.toLowerCase().indexOf(lang.slice(0, 2)) === 0).sort((a, b) => score(b) - score(a)); return l.length ? l[Math.min(who, l.length - 1) % l.length] : null; }
  return {
    get ok() { return ok && (voices.length > 0 || load() > 0); }, reload: load,
    busy() { try { return ok && speechSynthesis.speaking; } catch (e) { return false; } },
    cancel() { if (ok) { try { speechSynthesis.cancel(); } catch (e) {} } },
    say(text, who, pitch, rate, force) {
      if (!ok || (!voices.length && !load()) || Sound.volume <= 0) return false;
      try {
        if (speechSynthesis.speaking) { if (!force) return false; speechSynthesis.cancel(); }
        const lg = LANG[I18N.lang] || 'fr-FR', u = new SpeechSynthesisUtterance(text), v = pick(lg, who);
        const o = Game.profile ? Game.profile.opt : {}, vv = [0, 0.35, 0.7, 1][o.vvoice == null ? 3 : o.vvoice], rk = [0.88, 1, 1.12][o.vrate == null ? 1 : o.vrate];
        if (vv <= 0) return false;
        u.lang = lg; if (v) u.voice = v; u.pitch = pitch || 1; u.rate = (rate || 1) * rk; u.volume = clamp(Sound.volume * 1.1 * vv, 0.05, 1);
        speechSynthesis.speak(u); return true;
      } catch (e) { return false; }
    }
  };
})();

/* ---------- radio d'équipe et commentateurs : messages selon l'état de la course ---------- */
const Chatter = (() => {
  /* un message = un texte français (clé de traduction) ; plusieurs variantes possibles */
  const RADIO = {
    start: ['Feu vert imminent. Reste propre dans le premier virage.'], go: ['C\'est parti ! Garde ton couloir.', 'Go go go ! Reste lucide dans le peloton.'],
    spotL: ['Voiture à gauche !'], spotR: ['Voiture à droite !'], spotB: ['Voitures des deux côtés, reste droit !'],
    spotIn: ['À l\'intérieur !', 'Voiture en bas !'], spotOut: ['À l\'extérieur !', 'Voiture en haut !'], spot3: ['Trois de front, tu es au milieu !'], spotClear: ['Dégagé !', 'C\'est libre.'],          // lot 8 : spotter de l'ovale
    yellow: ['Drapeau jaune. Ralentis et reste en file.'], green: ['Drapeau vert, on repart !'],
    fuelLow: ['Carburant : {n} tours restants. Pense aux stands.'], fuelCrit: ['Réservoir presque vide ! Rentre aux stands maintenant !'],
    tyres: ['Les pneus sont usés ({n} %). Un arrêt serait bien.'], rain: ['La pluie arrive. Prudence dans les virages !'], rainHard: ['Piste très glissante. Reste fluide, pas de geste brusque.'], dry: ['La piste sèche. Tu peux attaquer à nouveau.'],
    lastLap: ['Dernier tour ! Donne tout.'], lead: ['Tu prends la tête ! Garde le rythme.'], gain: ['Joli dépassement, tu es P{n}.', 'P{n} ! Continue comme ça.'],
    dmg1: ['Voiture abîmée ({n} %). Ménage-la.'], dmg2: ['Gros dégâts ! Évite tout contact maintenant.'], crash: ['Ça va ? Réponds si tu m\'entends !'],
    pitIn: ['Entre aux stands, on t\'attend.'], pitOut: ['Bon arrêt. Sors proprement, attention au trafic.'],
    win: ['VICTOIRE ! Magnifique, bravo à toute l\'équipe !'], podium: ['Podium ! Superbe course.'], fin: ['Course terminée, P{n}. On analysera ça.'], out: ['Course terminée pour toi. On fera mieux la prochaine fois.'],
    rival: ['Ton rival {n} est juste {d} toi.'],
    stage: ['Fin de la manche {n} : P{r}, +{p} points.'], penalty: ['Pénalité ! Passe par les stands dans les 3 tours.'], penSec: ['Pénalité de {s} secondes. On la purge au prochain arrêt, sinon elle s\'ajoute à ton temps.', '{s} secondes de pénalité. Garde de la marge sur celui de derrière.'], warn: ['Attention : la direction de course t\'a à l\'œil après ce contact.'],
    flat: ['Crevaison ! Rentre aux stands, doucement.'], heat: ['Le moteur chauffe ({n} °C) : sors de l\'aspiration pour le refroidir.'], engine: ['Le moteur a lâché… c\'est fini pour aujourd\'hui.'], flip: ['Tu as fait un tonneau ! Tu m\'entends ?'], parts: ['Tu as perdu une pièce : la voiture va manquer d\'appui.']
  };
  const CAST = {
    start: ['Les voitures sont sur la grille, le départ est imminent !'], night: ['Course de nuit ce soir : l\'ambiance est incroyable sous les projecteurs.'], go: ['Feu vert ! C\'est parti pour {n} tours !'],
    lead: ['{a} prend la tête de la course !', 'Changement de leader : {a} passe devant.'], crash: ['Gros accrochage pour {a} ! Ça risque de faire un drapeau jaune.'],
    yellow: ['Drapeau jaune, la course est neutralisée.'], green: ['Le drapeau vert est de retour, la course repart.'], rain: ['Les premières gouttes tombent sur le circuit !'], rainHard: ['La pluie s\'intensifie : les pilotes vont souffrir.'], dry: ['La piste sèche peu à peu, les pilotes retrouvent de l\'adhérence.'],
    lastLap: ['C\'est le dernier tour ! {a} mène devant {b}.'], half: ['Mi-course. {a} est toujours devant, mais rien n\'est joué.'],
    stage: ['{a} remporte la manche {n} !'],
    flip: ['{a} part en tonneau ! Quel accident !'], engine: ['Casse moteur pour {a} : abandon.'],
    win: ['{a} remporte la course !'], win2: ['Quelle performance. {b} termine deuxième.']
  };
  const NAMES = ['Marc', 'Julie'];
  let S = null, radioEl = null, castEl = null, tR = 0, tC = 0, lastR = -99, lastC = -99; const LOG = [];       // LOG : derniers messages affichés (utile pour les tests)
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const opt = () => Game.profile.opt;
  function show(el, who, text, ms) { el.querySelector('b').textContent = who; el.querySelector('span').textContent = text; el.classList.add('on'); return ms; }
  /* priorité : 3 coupe tout, 2 passe devant un message récent, 1 attend son tour */
  function radio(key, par, prio) {
    const o = opt().radio; if (!o || !S) return true; prio = prio || 1; const gap = prio >= 3 ? 0 : prio === 2 ? 3 : 12;
    if (S.t - lastR < gap) return false; lastR = S.t;
    const text = T(pick(RADIO[key]), par); if (!radioEl) radioEl = $('radio');
    LOG.push('R:' + text); if (LOG.length > 300) LOG.shift();
    tR = show(radioEl, T('RADIO'), text, 0) + 1 + Math.min(7, 2.6 + text.length * 0.05); Sfx.click();
    if (o === 2) Voice.say(text, 0, 1, 1.02, prio >= 2);
    return true;
  }
  function cast(key, par, who, prio) {
    const o = opt().cast; if (!o || !S) return true; prio = prio || 1; const gap = prio >= 3 ? 0 : 9;
    if (S.t - lastC < gap) return false; lastC = S.t;
    const text = T(pick(CAST[key]), par); if (!castEl) castEl = $('cast'); who = who == null ? S.who++ % 2 : who;
    LOG.push('C:' + text); if (LOG.length > 300) LOG.shift();
    tC = show(castEl, T(NAMES[who]), text, 0) + 1 + Math.min(8, 3 + text.length * 0.05);
    if (o === 2) Voice.say(text, 1 + who, who ? 1.05 : 0.95, 1.0, prio >= 2);
    return true;
  }
  function reset() {
    S = { t: 0, who: 0, startSaid: false, goSaid: false, flag: 'green', rain: false, rainHard: false, dry: false, lastLap: false, half: false, lead: -1, fuelLow: false, fuelCrit: false, tyres: false, dmg1: false, dmg2: false, pitStage: '', passes: 0, passT: -99, spot: { L: -99, R: -99, B: -99 }, spotAcc: 0, spotK: '', rivalT: -99, crashT: -99, done: false };
    lastR = lastC = -99; tR = tC = 0; Voice.cancel(); Sfx.reset();
    if (!radioEl) radioEl = $('radio'); if (!castEl) castEl = $('cast'); if (radioEl) radioEl.classList.remove('on'); if (castEl) castEl.classList.remove('on');
  }
  function leaders(G) { const o = G.cars.filter((c) => !c.gone).sort((a, b) => a.rank - b.rank); return o; }
  function update(G, dt) {
    if (!S) reset();
    S.t += dt; const R = G.race, p = G.player;
    if (tR > 0 && (tR -= dt) <= 0 && radioEl) radioEl.classList.remove('on');
    if (tC > 0 && (tC -= dt) <= 0 && castEl) castEl.classList.remove('on');
    if (R.state === 'menu') return;
    if (R.state === 'grid' && !S.startSaid) { S.startSaid = true; radio('start', null, 2); cast('start', null, 0, 2); if (G.venue && G.venue.sky === 'night') setTimeout(() => cast('night', null, 1), 6000); }
    if (R.state === 'green' && !S.goSaid && !R.rolling) { S.goSaid = true; radio('go', null, 3); cast('go', { n: R.laps }, 1, 3); Sfx.cheer(); }
    if (R.state === 'finished') { if (!S.done) finish(G); return; }
    if (R.state !== 'green') return;
    if (R.rolling) S.flag = 'green';          // tour de lancement : ce n'est pas un drapeau jaune (ni la radio, ni le commentateur)
    else if (R.flag !== S.flag) { if (R.flag === 'yellow') { radio('yellow', null, 3); cast('yellow', null, 0, 3); } else if (S.flag === 'yellow') { radio('green', null, 3); cast('green', null, 1, 3); } S.flag = R.flag; }
    // météo
    if (Weather.rain > 0.12 && !S.rain) { if (radio('rain', null, 2)) { S.rain = true; S.dry = false; cast('rain', null, 0, 2); } }
    if (Weather.wet > 0.65 && !S.rainHard) { if (radio('rainHard', null, 2)) { S.rainHard = true; cast('rainHard', null, 1, 2); } }
    if (S.rain && !S.dry && Weather.rain < 0.03 && Weather.wet < 0.2) { if (radio('dry', null, 2)) { S.dry = true; S.rain = false; S.rainHard = false; cast('dry', null, 0, 2); } }
    // tour par tour, tête de course
    const ld = leaders(G), L = ld[0];
    if (p.lapNo >= R.laps && !S.lastLap && R.t > 15) { S.lastLap = true; radio('lastLap', null, 3); if (L && ld[1]) cast('lastLap', { a: L.name, b: ld[1].name }, 0, 3); }
    else if (!S.half && L && L.lapNo > R.laps / 2 && R.laps >= 6) { S.half = true; cast('half', { a: L.name }, 1, 1); }
    if (L) {          // audit 6 : le nouveau leader doit tenir 3 s avant d'être annoncé (peloton de super-ovale : des échanges à chaque ligne droite)
      if (L.id !== S.leadC) { S.leadC = L.id; S.leadT = S.t; }
      if (S.t - S.leadT >= 3 && L.id !== S.lead) { if (S.lead >= 0 && S.t > 25) { if (L === p) radio('lead', null, 2); else cast('lead', { a: L.name }, null, 2); } S.lead = L.id; }
    }
    if (G.passes > S.passes) { if (S.t - S.passT > 40 && p.rank > 1) radio('gain', { n: p.rank }, 1); S.passT = S.t; S.passes = G.passes; }
    // carburant, pneus, dégâts
    if (Phys.fuel && !p.out && RaceK.fuel > 0) {
      const per = p.fuelPerLap || FUEL.rate * RaceK.fuel * 0.8 * lapRef(Track.def, Game.curDisc), laps = p.fuel / per, remain = R.laps - p.lapNo + 1;
      if (!S.fuelLow && !S.fuelCrit && laps < 2.6 && laps < remain) { if (radio('fuelLow', { n: laps.toFixed(1) }, 2)) S.fuelLow = true; }
      if (!S.fuelCrit && laps < 1.1 && laps < remain) { if (radio('fuelCrit', null, 3)) S.fuelCrit = true; }
      if (S.fuelLow && laps > 4) { S.fuelLow = S.fuelCrit = false; }
    }
    if (p.tire > 0.72 && !S.tyres) { if (radio('tyres', { n: Math.round(p.tire * 100) }, 2)) S.tyres = true; } else if (S.tyres && p.tire < 0.3) S.tyres = false;
    if (p.dmg >= 35 && !S.dmg1) { if (radio('dmg1', { n: Math.round(p.dmg) }, 2)) S.dmg1 = true; }
    if (p.dmg >= 70 && !S.dmg2) { if (radio('dmg2', null, 3)) S.dmg2 = true; }
    if (p.heat > 116 && !S.heat) { if (radio('heat', { n: Math.round(p.heat) }, 2)) S.heat = true; } else if (S.heat && p.heat < 104) S.heat = false;
    if ((p.lost & 6) && !S.parts) { if (radio('parts', null, 1)) S.parts = true; }
    // stands
    const st = p.pit ? p.pit.stage : ''; if (st !== S.pitStage) { if (st === 'in') radio('pitIn', null, 2); else if (!st && S.pitStage) { radio('pitOut', null, 2); S.tyres = false; } S.pitStage = st; }
    // observateur : voitures à portée sur les côtés
    if (!p.out && Math.hypot(p.vx, p.vz) > 20) {
      const sn = Math.sin(p.th), cs = Math.cos(p.th); let l = false, r = false;
      for (const c of G.cars) { if (c === p || c.gone) continue; const rx = c.x - p.x, rz = c.z - p.z, fwd = rx * sn + rz * cs; if (Math.abs(fwd) > 6.5) continue; const lat = rx * cs - rz * sn; if (Math.abs(lat) < 1.2 || Math.abs(lat) > 5) continue; if (lat > 0) l = true; else r = true; }
      const k = l && r ? 'B' : l ? 'L' : r ? 'R' : ''; S.spotAcc = k && k === S.spotK ? S.spotAcc + dt : 0; S.spotK = k;
      const ov = Line.ovalish();          // lot 8 : sur un ovale (virages à gauche), gauche = intérieur ; appels toutes les 4 s au plus, et « dégagé » quand la voiture est passée
      if (k && S.spotAcc > 0.4 && S.t - S.spot[k] > (ov ? 4 : 9)) { if (radio(ov ? (k === 'B' ? 'spot3' : k === 'L' ? 'spotIn' : 'spotOut') : k === 'B' ? 'spotB' : k === 'L' ? 'spotL' : 'spotR', null, 2)) { S.spot[k] = S.t; S.spotCall = ov ? 1 : 0; } }
      if (k) S.spotClr = 0; else if (S.spotCall && (S.spotClr = (S.spotClr || 0) + dt) > 0.6 && radio('spotClear', null, 2)) S.spotCall = 0;
    }
    // carrière : le rival est tout près
    if (G.mode === 'career' && G.career && S.t - S.rivalT > 70) {
      const rv = G.cars[G.career.rival]; if (rv && !rv.gone) { const ds = Track.wrapDelta(rv.pj.s, p.pj.s); if (Math.abs(ds) < 22 && Math.abs(rv.pj.lat - p.pj.lat) < 9) { S.rivalT = S.t; radio('rival', { n: rv.name, d: T(ds > 0 ? 'devant' : 'derrière') }, 1); } }
    }
  }
  function impact(G, ev) {                    // appelé pour chaque choc : accrochage de pilotes IA ou du joueur
    if (!S || G.race.state !== 'green' || ev.vn < 13) return;
    const p = G.player;
    if (ev.a === p || ev.b === p) { if (S.t - S.crashT > 8) { S.crashT = S.t; radio('crash', null, 3); } }
    else if (S.t - S.crashT > 10) { S.crashT = S.t; cast('crash', { a: ev.a.name }, null, 2); }
  }
  function stage(G, k, win, pts) { const r = G.order.filter((c) => !c.out).indexOf(G.player) + 1; radio('stage', { n: k + 1, r, p: pts }, 3); if (win) cast('stage', { a: win === G.player ? T('Toi') : win.name, n: k + 1 }, null, 3); }
  function penalty(G, car, why, sec) { radio(why === 'warn' ? 'warn' : sec ? 'penSec' : 'penalty', sec ? { s: sec } : null, 3); }          // sec (lot 9) : pénalité en secondes
  function mech(G, car, kind) {               // panne ou accident spectaculaire
    if (!S) return; const me = car === G.player;
    if (me) radio(kind === 'flat' ? 'flat' : kind === 'engine' ? 'engine' : 'flip', null, 3);
    else if (kind === 'flip' || kind === 'engine') cast(kind, { a: car.name }, null, 2);
  }
  function finish(G) {
    S.done = true; const p = G.player, R = G.race, win = G.cars.find((c) => c.finishPos === 1), sec = G.cars.find((c) => c.finishPos === 2);
    if (p.out) radio('out', null, 3); else { const pos = p.finishPos || p.rank; radio(pos === 1 ? 'win' : pos <= 3 ? 'podium' : 'fin', { n: pos }, 3); }
    if (win) { cast('win', { a: win.name }, 0, 3); if (sec) setTimeout(() => cast('win2', { b: sec.name }, 1, 3), 4500); }
    Sfx.cheer();
  }
  return { reset, update, impact, finish, mech, stage, penalty, RADIO, CAST, log: LOG, get state() { return S; } };
})();

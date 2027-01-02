'use strict';
/* =====================================================================
   8e. MUSIQUE (refonte, lot 3 ; détail : docs/SON.md)
   Six styles joués par de vrais instruments de synthèse, toujours sans aucun fichier : cordes pincées (basse, guitares, banjo), piano électrique,
   cuivres, violon, nappes, batterie. Chaque instrument est calculé une fois en échantillons (INS), puis rejoué à la bonne hauteur.
   Une chanson dure 40 mesures : intro, couplet, refrain, couplet, pont, refrain, fin. Elle a sa mélodie, reprise à chaque refrain.
   Une même graine (numéro de chanson) donne toujours la même chanson. Les constructeurs marchent aussi sur un OfflineAudioContext.
   ===================================================================== */
const MUSIC_STATIONS = [
  { name: 'Mélange', style: null }, { name: 'Néon FM', style: 'synth', tag: 'Synthwave' }, { name: 'Piston Rock', style: 'rock', tag: 'Rock' },
  { name: 'Club Circuit', style: 'electro', tag: 'Électro' }, { name: 'Funk Garage', style: 'funk', tag: 'Funk' }, { name: 'Lo-fi Paddock', style: 'lofi', tag: 'Lo-fi' },
  { name: 'Speedway Country', style: 'country', tag: 'Country' }
];
const Music = (() => {
  const TAU = Math.PI * 2, SR = 22050, f = midiHz;
  const hash = (n) => { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
  let sd = 1; const rnd = () => hash(sd++), wn = () => rnd() * 2 - 1;

  /* ---------- instruments ---------- (hz, note midi) → échantillon mono ; crête ramenée à 1 */
  const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
  /* corde pincée (Karplus-Strong) : lum éclat 0..1, dur tenue (s), pick endroit où on la pince */
  function corde(d, hz, lum, dur, pick, g) {
    const P = SR / hz - 0.5, n = Math.floor(P), fr = P - n, L = new Float32Array(n + 1), k = Math.pow(0.001, 1 / (hz * dur)); let z = 0; for (let i = 0; i <= n; i++) { z += (wn() - z) * lum; L[i] = z; }
    const q = Math.max(1, Math.round(n * pick)), E = L.slice(); for (let i = 0; i <= n; i++) L[i] = E[i] - E[(i + q) % (n + 1)];
    let p = 0, last = 0; for (let i = 0; i < d.length; i++) { const a = L[p], b = L[(p + 1) % (n + 1)], y = a * fr + b * (1 - fr); d[i] += y * g; L[p] = (y * 0.5 + last * 0.5) * k; last = y; p = (p + 1) % (n + 1); }
  }
  /* passe-bas résonant à coupure mobile */
  function filtre(d, fc, q) { let lo = 0, ba = 0; for (let i = 0; i < d.length; i++) { const w = 2 * Math.sin(Math.PI * Math.min(fc(i / SR), SR / 7) / SR); lo += w * ba; ba += w * (d[i] - lo - q * ba); d[i] = lo; } return d; }
  function scies(d, hz, ecarts, vib) { for (const c of ecarts) { let p = rnd(); const h = hz * Math.pow(2, c / 1200) / SR; for (let i = 0; i < d.length; i++) { p += vib ? h * (1 + vib * Math.min(1, i / SR * 3) * Math.sin(TAU * 5.6 * i / SR)) : h; p -= Math.floor(p); let v = 2 * p - 1; if (p < h) { const x = p / h; v -= x + x - x * x - 1; } else if (p > 1 - h) { const x = (p - 1) / h; v -= x * x + x + x + 1; } d[i] += v; } } return d; }
  const env = (d, at, dec, sus) => { for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] *= Math.min(1, t / at) * (sus + (1 - sus) * Math.exp(-t / dec)); } return d; };
  const sature = (d, k) => { for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k); return d; };
  const crete = (d) => { let m = 1e-9; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); return m; };
  const haut = (d, k) => { let z = 0; for (let i = 0; i < d.length; i++) { z += (d[i] - z) * k; d[i] -= z; } return d; };          // retire le grave
  function disto(notes, hz, dur, mute) {          // guitare saturée : les cordes de l'accord ensemble dans l'ampli, puis le haut-parleur
    const d = buf(dur); for (const n of notes) { corde(d, hz * Math.pow(2, n / 12), 0.7, mute ? 0.45 : 7, 0.17, 1); corde(d, hz * Math.pow(2, (n + 0.06) / 12), 0.6, mute ? 0.4 : 6, 0.23, 0.6); }
    const m = crete(d); for (let i = 0; i < d.length; i++) d[i] /= m; haut(d, 0.02); sature(d, mute ? 7 : 11); filtre(d, () => 2900, 0.9); return haut(d, 0.025);
  }
  const INS = {
    basse(hz) { const d = buf(1.5); corde(d, hz, 0.35, 3.2, 0.12, 1); const m = crete(d); for (let i = 0; i < d.length; i++) d[i] = d[i] / m + 0.55 * Math.sin(TAU * hz * i / SR) * Math.exp(-i / SR / 0.7); return filtre(sature(d, 1.5), (t) => 700 + 1500 * Math.exp(-t / 0.06), 1); },
    slap(hz) { const d = buf(0.9); corde(d, hz, 0.95, 1.5, 0.08, 1); return filtre(sature(d, 1.6), (t) => 900 + 2300 * Math.exp(-t / 0.09), 0.8); },
    synthbas(hz) { const d = scies(buf(0.8), hz, [0, 7]); for (let i = 0; i < d.length; i++) d[i] += 1.1 * Math.sin(TAU * hz * i / SR); return env(filtre(d, (t) => 160 + 1500 * Math.exp(-t / 0.09), 0.45), 0.004, 0.35, 0.35); },
    puissance(hz) { return disto([0, 7, 12], hz, 2.2, false); }, etouffe(hz) { return disto([0, 7], hz, 0.35, true); },
    solo(hz) { const d = disto([0], hz, 1.7, false); return env(d, 0.012, 5, 0.6); },
    claire(hz) { const d = buf(1.1); corde(d, hz, 0.85, 1.6, 0.13, 1); corde(d, hz * 1.002, 0.7, 1.4, 0.2, 0.5); return haut(d, 0.05); },
    acier(hz) { const d = buf(1.8); corde(d, hz, 0.8, 3, 0.21, 1); corde(d, hz * 2.002, 0.8, 2, 0.21, 0.35); return haut(d, 0.03); },
    banjo(hz) { const d = buf(0.7); corde(d, hz, 1, 0.75, 0.06, 1); const e = Float32Array.from(d); filtre(e, () => 900, 0.5); for (let i = 0; i < d.length; i++) d[i] = d[i] * 0.7 + e[i] * 0.7; return haut(d, 0.08); },
    piano(hz) { const d = buf(2.4); for (let i = 0; i < d.length; i++) { const t = i / SR, w = TAU * hz * t; d[i] = Math.exp(-t / 1.1) * (Math.sin(w + 1.5 * Math.exp(-t / 0.35) * Math.sin(w)) + 0.16 * Math.exp(-t / 0.05) * Math.sin(w * 13.9 * (hz < 500 ? 1 : 0.5))) * (1 + 0.12 * Math.sin(TAU * 4.6 * t)); } return env(d, 0.003, 9, 1); },
    nappe(hz) { const d = scies(buf(3.4), hz, [-13, -5, 4, 12]); return env(filtre(d, (t) => 700 + 900 * Math.sin(Math.min(1, t / 3.2) * Math.PI), 0.9), 0.35, 9, 1); },
    super(hz) { const d = scies(buf(1), hz, [-19, -11, -4, 3, 10, 18]); return env(haut(filtre(d, (t) => 1100 + 2100 * Math.exp(-t / 0.16), 0.8), 0.05), 0.004, 0.4, 0.25); },
    lead(hz) { const d = scies(buf(1.5), hz, [-6, 6], 0.006); return env(filtre(d, (t) => 1300 + 1700 * Math.exp(-t / 0.3), 0.6), 0.012, 1.2, 0.5); },
    cloche(hz) { const d = buf(1.2); for (let i = 0; i < d.length; i++) { const t = i / SR, w = TAU * hz * t; d[i] = Math.exp(-t / 0.32) * (Math.sin(w) + 0.4 * Math.sin(2 * w) * Math.exp(-t / 0.1) + 0.2 * Math.sin(3.01 * w) * Math.exp(-t / 0.06)); } return env(d, 0.002, 9, 1); },
    cuivres(hz) { const d = scies(buf(0.9), hz, [-8, 0, 9], 0.004); return env(filtre(d, (t) => 500 + 2300 * Math.min(1, t / 0.06) * Math.exp(-t / 0.5), 0.7), 0.025, 0.6, 0.5); },
    violon(hz) { const d = scies(buf(1.7), hz, [0, 3], 0.009); filtre(d, () => 2600, 0.9); const e = Float32Array.from(d); filtre(e, () => 1000, 0.25); for (let i = 0; i < d.length; i++) d[i] = d[i] * 0.6 + e[i] * 0.4; return env(haut(d, 0.07), 0.07, 9, 1); },
    /* batterie */
    kick() { const d = buf(0.4); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; p += (48 + 110 * Math.exp(-t / 0.022)) / SR; d[i] = Math.sin(TAU * p) * Math.exp(-t / 0.12) + 0.35 * wn() * Math.exp(-t / 0.004); } return filtre(sature(d, 1.8), () => 3000, 1); },
    kick4() { const d = buf(0.45); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; p += (46 + 230 * Math.exp(-t / 0.016)) / SR; d[i] = Math.sin(TAU * p) * Math.min(1, (0.45 - t) / 0.2) * Math.exp(-t / 0.22) + 0.2 * wn() * Math.exp(-t / 0.002); } return sature(d, 2.4); },
    kickd() { const d = buf(0.3); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; p += (52 + 60 * Math.exp(-t / 0.02)) / SR; d[i] = Math.sin(TAU * p) * Math.exp(-t / 0.09); } return filtre(d, () => 900, 1); },
    caisse() { const d = buf(0.35), e = buf(0.35); for (let i = 0; i < d.length; i++) { const t = i / SR; e[i] = wn() * (Math.exp(-t / 0.075) + 0.5 * Math.exp(-t / 0.008)); d[i] = 0.9 * Math.sin(TAU * (182 * t + 1.1 * (1 - Math.exp(-t / 0.02)))) * Math.exp(-t / 0.06) + 0.4 * Math.sin(TAU * 331 * t) * Math.exp(-t / 0.035); } haut(e, 0.25); for (let i = 0; i < d.length; i++) d[i] += e[i] * 0.85; return sature(d, 1.5); },
    caissed() { const d = buf(0.25); for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] = wn() * Math.exp(-t / 0.05) + 0.6 * Math.sin(TAU * 205 * t) * Math.exp(-t / 0.04); } return filtre(haut(d, 0.1), () => 2600, 1); },
    grosse() { const d = buf(0.6); for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] = (t < 0.24 ? wn() * 0.75 : wn() * 0.75 * Math.exp(-(t - 0.24) / 0.02)) + 1.1 * Math.sin(TAU * (170 * t + 0.9 * (1 - Math.exp(-t / 0.03)))) * Math.exp(-t / 0.09) + wn() * Math.exp(-t / 0.01); } return filtre(d, () => 3100, 0.9); },          // caisse claire à grande réverbération coupée net
    clap() { const d = buf(0.3); for (let i = 0; i < d.length; i++) { const t = i / SR; let e = 0.7 * Math.exp(-t / 0.07); for (const u of [0, 0.011, 0.023]) if (t >= u) e = Math.max(e * (t < 0.03 ? 0 : 1), Math.exp(-(t - u) / 0.004)); d[i] = wn() * e; } return haut(filtre(d, () => 2900, 0.6), 0.15); },
    balai() { const d = buf(0.14); for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] = wn() * Math.min(1, t / 0.012) * Math.exp(-t / 0.035); } return haut(filtre(d, () => 3100, 0.8), 0.2); },
    charley() { return metal(0.09, 0.022); }, ouvert() { return metal(0.4, 0.13); }, crash() { return metal(1.6, 0.5); },
    tom(hz) { const d = buf(0.45); for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] = Math.sin(TAU * hz * (t + 0.012 * (1 - Math.exp(-t / 0.03)))) * Math.exp(-t / 0.13) + 0.2 * wn() * Math.exp(-t / 0.01); } return d; },
    vinyle() { const d = buf(3); for (let i = 0; i < d.length; i++) d[i] = wn() * 0.03 + (rnd() < 0.0007 ? wn() : 0); return filtre(d, () => 2900, 1); }
  };
  function metal(dur, dec) { const d = buf(dur), F = [2050, 3050, 3690, 4490, 5410, 6090].map((x) => x / SR); for (let i = 0; i < d.length; i++) { let v = 0; for (const h of F) v += (i * h) % 1 < 0.5 ? 1 : -1; d[i] = (v * 0.12 + wn() * 0.8) * (Math.exp(-i / SR / dec) + 0.4 * Math.exp(-i / SR / 0.006)); } haut(d, 0.6); return haut(d, 0.5); }
  /* échantillons gardés par contexte : un tous les quatre demi-tons, la vitesse de lecture fait le reste */
  const banks = new WeakMap(), GRID = 4, near = (m) => Math.round(m / GRID) * GRID;
  const bank = (ctx) => { let b = banks.get(ctx); if (!b) banks.set(ctx, b = new Map()); return b; };
  function sample(ctx, ins, m) {
    const B = bank(ctx), k = ins + (m || ''); let b = B.get(k); if (b) return b; sd = 1; for (const c of k) sd = Math.imul(sd, 33) + c.charCodeAt(0) >>> 0; sd %= 1e6;
    const d = INS[ins](m ? f(m) : 0), n = d.length, F = Math.min(n >> 2, SR * 0.03 | 0), g = 1 / crete(d); for (let i = 0; i < n; i++) d[i] *= g * (i > n - F ? (n - i) / F : 1);
    b = ctx.createBuffer(1, n, SR); b.getChannelData(0).set(d); B.set(k, b); return b;
  }

  /* ---------- la table de mixage ---------- une tranche par piste : volume, place gauche/droite, envoi vers la salle (réverbération) */
  const desks = new WeakMap();
  function desk(ctx, dest) {
    let D = desks.get(dest); if (D) return D;
    const sum = ctx.createGain(), glue = ctx.createDynamicsCompressor(), room = ctx.createConvolver(), sr = ctx.sampleRate, n = Math.round(sr * 1.3), ir = ctx.createBuffer(2, n, sr), lp = SR / sr; sd = 77;
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let z = 0; for (let i = 0; i < n; i++) { const t = i / sr; z += (wn() - z) * lp * (0.25 + 0.6 * Math.exp(-t / 0.2)); d[i] = t < 0.012 ? 0 : z * Math.exp(-t / 0.27) * (1 - i / n); } }
    room.buffer = ir; glue.threshold.value = -16; glue.knee.value = 10; glue.ratio.value = 3; glue.attack.value = 0.012; glue.release.value = 0.16;
    const eq = (type, hz, db) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = hz; b.gain.value = db; return b; }, lo = eq('lowshelf', 105, -5), hi = eq('highshelf', 3000, 5), out = ctx.createGain();
    room.connect(sum); sum.connect(lo); lo.connect(hi); hi.connect(glue); glue.connect(out); out.connect(dest); D = { room, sum, out: out.gain, tr: new Map() }; desks.set(dest, D); return D;
  }
  function track(ctx, D, name, vol, pan, send) {
    let T = D.tr.get(name); if (T) return T; const g = ctx.createGain(), duck = ctx.createGain(), s = ctx.createGain(); g.gain.value = vol; s.gain.value = send; g.connect(duck);
    let o = duck; if (ctx.createStereoPanner && pan) { o = ctx.createStereoPanner(); o.pan.value = pan; duck.connect(o); } o.connect(D.sum); o.connect(s); s.connect(D.room); T = { in: g, duck: duck.gain }; D.tr.set(name, T); return T;
  }

  /* ---------- les styles ----------
     mode : gamme (demi-tons) · key : tonique (midi, basse) · A / B / P : accords du couplet, du refrain, du pont (degrés de la gamme, un par mesure) ·
     sev : accords de quatre sons · swing : retard des doubles croches paires · tr : pistes [volume, place, réverbération] · use : échantillons
     nécessaires [instrument, note la plus grave, la plus aiguë] · mel : instrument de la mélodie, octave · rhy : rythmes de la mélodie (temps) */
  const MIN = [0, 2, 3, 5, 7, 8, 10], MAJ = [0, 2, 4, 5, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10], MIX = [0, 2, 4, 5, 7, 9, 10];
  const STY = {
    synth: { bpm: 104, mode: MIN, key: 33, A: [[0, 5, 2, 6], [0, 3, 5, 6]], B: [[5, 6, 0, 0], [5, 2, 6, 0]], P: [3, 3, 6, 6], swing: 0, g: 0.700,
      tr: { bat: [0.62, 0, 0.06], cc: [0.56, 0, 0.2], ch: [0.3, 0.2, 0.05], bas: [0.36, 0, 0], napG: [0.24, -0.7, 0.35], napD: [0.24, 0.7, 0.35], arp: [0.25, 0.35, 0.35], mel: [0.3, -0.08, 0.4] },
      use: [['synthbas', 28, 60], ['nappe', 52, 74], ['cloche', 64, 88], ['lead', 52, 86], 'kick4', 'grosse', 'charley', 'ouvert', 'crash', ['tom', 40, 52]], mel: ['lead', 2], rhy: [[0, 1.5, 3], [0, 0.5, 1.5, 2, 3], [0, 2, 3.5], [0.5, 1, 1.5, 3]] },
    rock: { bpm: 142, mode: MIN, key: 28, A: [[0, 0, 5, 6], [0, 2, 6, 3]], B: [[5, 6, 0, 2], [0, 5, 2, 6]], P: [3, 3, 5, 6], swing: 0, g: 0.653,
      tr: { bat: [0.85, 0, 0.08], cc: [0.66, 0, 0.16], ch: [0.24, 0.25, 0.06], bas: [0.38, 0, 0], gtG: [0.27, -0.75, 0.06], gtD: [0.27, 0.75, 0.06], mel: [0.24, 0.1, 0.3] },
      use: [['basse', 28, 48], ['puissance', 36, 56], ['etouffe', 36, 56], ['solo', 60, 84], 'kick', 'caisse', 'charley', 'ouvert', 'crash', ['tom', 40, 52]], mel: ['solo', 3], rhy: [[0, 1, 1.5, 2, 3], [0, 0.5, 1, 2.5], [0, 1.5, 2, 3, 3.5], [0, 2]] },
    electro: { bpm: 126, mode: MIN, key: 33, A: [[0, 0, 5, 6], [0, 5, 3, 6]], B: [[5, 6, 0, 2], [0, 2, 5, 6]], P: [5, 5, 6, 6], swing: 0, g: 0.596,
      tr: { bat: [0.66, 0, 0.02], cc: [0.46, 0, 0.2], ch: [0.36, 0.15, 0.06], bas: [0.34, 0, 0], napG: [0.2, -0.7, 0.4], napD: [0.2, 0.7, 0.4], stG: [0.34, -0.65, 0.25], stD: [0.34, 0.65, 0.25], mel: [0.36, 0, 0.4] },
      use: [['synthbas', 32, 56], ['nappe', 52, 74], ['super', 56, 80], ['cloche', 68, 92], 'kick4', 'clap', 'charley', 'ouvert', 'crash'], mel: ['cloche', 3], rhy: [[0, 0.75, 1.5, 2.5, 3.25], [0, 0.75, 1.5, 2, 3], [0.5, 1.25, 2, 2.75, 3.5], [0, 1.5, 3]] },
    funk: { bpm: 106, mode: DOR, key: 28, A: [[0, 0, 3, 3], [0, 3, 0, 3]], B: [[2, 3, 0, 0], [3, 6, 0, 4]], P: [4, 4, 3, 3], sev: 1, swing: 0.09, g: 0.861,
      tr: { bat: [0.8, 0, 0.04], cc: [0.6, 0, 0.1], ch: [0.24, 0.3, 0.03], bas: [0.5, 0, 0], gtr: [0.2, -0.55, 0.08], pno: [0.17, 0.45, 0.14], cui: [0.2, 0.2, 0.25], mel: [0.24, -0.15, 0.25] },
      use: [['slap', 28, 52], ['claire', 56, 80], ['piano', 52, 76], ['cuivres', 56, 84], 'kick', 'caisse', 'charley', 'ouvert', 'crash', ['tom', 40, 52]], mel: ['cuivres', 3], rhy: [[0, 0.75, 1.5], [0.5, 1, 1.75, 2.5], [0, 0.25, 0.75, 2, 2.75], [1.5, 2, 2.75, 3.5]] },
    lofi: { bpm: 76, mode: MAJ, key: 36, A: [[3, 2, 1, 0], [1, 4, 0, 5]], B: [[3, 4, 2, 5], [1, 4, 2, 5]], P: [3, 3, 1, 4], sev: 1, swing: 0.16, g: 1.059,
      tr: { bat: [0.72, 0, 0.06], cc: [0.36, 0.05, 0.14], ch: [0.12, 0.25, 0.06], bas: [0.38, 0, 0], pno: [0.26, -0.3, 0.32], fd: [0.09, 0, 0], mel: [0.2, 0.22, 0.4] },
      use: [['basse', 32, 52], ['piano', 52, 88], ['claire', 64, 88], 'kickd', 'caissed', 'charley', 'vinyle'], mel: ['claire', 3], rhy: [[0.5, 1, 2.5], [0, 1.5, 2], [1, 1.75, 2.5, 3], [0.5, 3]] },
    country: { bpm: 152, mode: MAJ, key: 31, A: [[0, 3, 0, 4], [0, 0, 3, 4]], B: [[3, 0, 4, 0], [3, 4, 0, 5]], P: [5, 3, 1, 4], swing: 0.04, g: 0.977,
      tr: { bat: [0.45, 0, 0.05], cc: [0.36, 0, 0.08], ch: [0.1, 0.2, 0.04], bas: [0.4, 0, 0], gui: [0.32, -0.55, 0.12], ban: [0.3, 0.55, 0.1], mel: [0.26, 0.05, 0.3] },
      use: [['basse', 28, 48], ['acier', 52, 76], ['banjo', 60, 84], ['violon', 64, 88], 'kick', 'caisse', 'balai', 'charley', 'crash'], mel: ['violon', 3], rhy: [[0, 1, 1.5, 2, 3], [0, 0.5, 1, 1.5, 2, 3], [0, 1.5, 2, 3], [0, 2, 2.5, 3]] }
  };
  /* forme de la chanson : nom de la partie de chaque mesure, énergie 0..3 */
  const FORM = [['intro', 4, 0], ['A', 8, 1], ['B', 8, 3], ['A', 4, 2], ['P', 4, 1], ['B', 8, 3], ['fin', 4, 1]], BARS = []; for (const [p, n, e] of FORM) for (let i = 0; i < n; i++) BARS.push({ p, i, n, e });
  const SONG = BARS.length, STYLE_IDS = Object.keys(STY);
  const deg = (S, d, oct) => S.key + oct * 12 + S.mode[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);          // degré de la gamme → note midi

  /* la mélodie d'une partie, sur huit mesures : un motif de deux mesures, sa reprise, une réponse, puis le motif qui retombe sur la tonique.
     Notes de l'accord sur les temps forts, notes voisines entre les deux */
  function melodie(S, song, part) {
    const R = (i) => hash(song * 613 + i * 17 + (part === 'B' ? 5000 : 0)), ch = S[part][song % S[part].length], out = []; let d = 7 + Math.floor(R(1) * 3) * 2;
    const mot = (k) => [0, 1].map((b) => { const r = S.rhy[Math.floor(R(k * 9 + b + 3) * S.rhy.length)]; return r.map((q, i) => [q, Math.floor(R(k * 40 + b * 10 + i + 20) * 5) - 2]); }), a = mot(1), c = mot(2);
    [a, a, c, a].forEach((m, ph) => m.forEach((bar, b) => { const cd = ch[(ph * 2 + b) % 4], end = ph === 3 && b === 1, N = []; bar.forEach(([q, st], i) => {
      d += st; if (q % 2 === 0 || i === 0) { let best = d, bd = 9; for (const t of [0, 2, 4, 7, 9, 11, 14]) { const e = Math.abs(cd % 7 + t - d); if (e < bd) { bd = e; best = cd % 7 + t; } } d = best; }
      d = clamp(d, 4, 13); if (end && i === bar.length - 1) d = 7; const nx = i + 1 < bar.length ? bar[i + 1][0] : 4; N.push([q, d, Math.min(nx - q, end && i === bar.length - 1 ? 3 : 2)]); }); out.push(N); }));
    return out;
  }
  /* accord serré autour d'une hauteur : les voix bougent le moins possible d'un accord à l'autre */
  const voix = (S, d, mid) => [0, 2, 4].concat(S.sev ? [6] : []).map((k) => { let m = deg(S, d + k, 2); while (m < mid - 6) m += 12; while (m >= mid + 6) m -= 12; return m; }).sort((a, b) => a - b);

  /* ---------- jeu d'une mesure ---------- */
  const PLAY = {
    synth(o) {
      const { S, B, bar, chord, hit, note } = o, e = bar.e, v = voix(S, chord, 62), r = deg(S, chord, 0);
      for (const m of v) { note('napG', 'nappe', 0, m, 4, 0.9); note('napD', 'nappe', 0, m + 0.08, 4, 0.9, 0.012); }
      if (bar.p !== 'P' && !(bar.p === 'intro' && bar.i < 2)) for (let i = 0; i < 16; i++) if (i % 4) note('bas', 'synthbas', i / 4, r + (i % 4 === 2 && e > 2 ? 12 : 0), 0.22, i % 4 === 2 ? 0.95 : 0.72); else if (i === 0) note('bas', 'synthbas', 0, r, 0.22, 0.8);
      if (e >= 1 && bar.p !== 'fin') { for (const q of [0, 1, 2, 3]) if (e > 1 || q % 2 === 0) { hit('bat', 'kick4', q, 0.9); o.pump(q, 0.5); } if (e > 0 && bar.p !== 'P') { hit('cc', 'grosse', 1, 0.8); hit('cc', 'grosse', 3, 0.85); } for (let i = 0; i < 8; i++) hit('ch', i % 2 && e > 2 ? 'ouvert' : 'charley', i / 2, i % 2 ? 0.8 : 0.5); }
      if (e !== 1 || bar.p === 'P' || bar.p === 'fin') { const P = [0, 1, 2, 1, 0, 2, 1, 2]; for (let i = 0; i < 16; i++) note('arp', 'cloche', i / 4, v[P[(i + (i >> 3)) % 8]] + 12 + (i % 8 === 7 ? 12 : 0), 0.4, 0.5 + 0.35 * (i % 4 === 0)); }
      o.mel(0.9);
    },
    rock(o) {
      const { S, B, bar, chord, hit, note } = o, e = bar.e, r = deg(S, chord, 0), g = r + 12;
      const G = (ins, q, d, v) => { note('gtG', ins, q, g, d, v); note('gtD', ins, q, g + 0.05, d, v, 0.014); };
      if (e === 3 || bar.p === 'fin') { G('puissance', 0, 1.45, 1); G('puissance', 1.5, bar.i % 2 ? 1 : 2.4, 0.95); if (bar.i % 2) { G('puissance', 2.5, 0.9, 0.9); G('puissance', 3.5, 0.45, 0.9); } }
      else if (bar.p === 'P') G('puissance', 0, 3.9, 0.8);
      else for (let i = 0; i < 8; i++) { if (i === 3 || i === 6) G('puissance', i / 2, 0.45, 0.85); else G('etouffe', i / 2, 0.4, i % 2 ? 0.75 : 1); }
      if (bar.p !== 'intro' || bar.i > 1) for (let i = 0; i < 8; i++) note('bas', 'basse', i / 2, r + (i === 7 && bar.i % 4 === 3 ? 7 : 0), 0.46, i % 2 ? 0.75 : 0.95);
      if (e === 0 && bar.i < 2) { for (let i = 0; i < 4; i++) hit('ch', 'charley', i, 0.8); return; }
      if (bar.p === 'P') { for (const q of [0, 1.5, 2, 3]) hit('bat', 'tom', q, 0.8, 44); hit('bat', 'kick', 0, 0.9); hit('cc', 'caisse', 3, 0.6); return; }
      for (const q of bar.i % 2 ? [0, 1.5, 2, 2.5] : [0, 2, 2.5]) hit('bat', 'kick', q, 0.95); hit('cc', 'caisse', 1, 0.95); hit('cc', 'caisse', 3, 1); hit('cc', 'caisse', 1.75, 0.14);
      for (let i = 0; i < 8; i++) hit('ch', e === 3 ? 'ouvert' : 'charley', i / 2, i % 2 ? 0.55 : 0.95); o.mel(1);
    },
    electro(o) {
      const { S, B, bar, chord, hit, note } = o, e = bar.e, v = voix(S, chord, 64), r = deg(S, chord, 0);
      for (const m of v) { note('napG', 'nappe', 0, m, 4, 0.9); note('napD', 'nappe', 0, m + 0.08, 4, 0.9, 0.012); }
      if (bar.p === 'P') { const n = [4, 4, 8, 16][bar.i]; for (let i = 0; i < n; i++) hit('cc', 'clap', i * 4 / n, 0.3 + 0.5 * (bar.i * n + i) / (4 * n)); o.mel(0.8, 'B'); return; }          // montée
      for (let q = 0; q < 4; q++) { hit('bat', 'kick4', q, 1); o.pump(q, 0.3); if (e || bar.i > 1) { note('bas', 'synthbas', q + 0.5, r, 0.3, 0.95); note('bas', 'synthbas', q + 0.75, r + (q === 3 ? 12 : 0), 0.2, 0.7); } hit('ch', 'ouvert', q + 0.5, e > 1 ? 0.85 : 0.5); }
      if (e) { hit('cc', 'clap', 1, 0.9); hit('cc', 'clap', 3, 0.9); for (let i = 0; i < 16; i++) if (i % 4 !== 2) hit('ch', 'charley', i / 4, 0.18 + 0.25 * o.R(i)); }
      if (e > 1) for (const q of [0, 0.75, 1.5, 2.5, 3.25]) for (const m of v) { note('stG', 'super', q, m, 0.42, 0.8); note('stD', 'super', q, m + 0.1, 0.42, 0.8, 0.009); }
      o.mel(e > 1 ? 0.9 : 0.65);
    },
    funk(o) {
      const { S, B, bar, chord, hit, note } = o, e = bar.e, v = voix(S, chord, 64), r = deg(S, chord, 0), alt = o.song % 2;
      const L = alt ? [[0, 0, 0.6], [0.75, 0, 0.3], [1, 12, 0.2], [1.75, 10, 0.25], [2.5, 7, 0.4], [3, 10, 0.25], [3.5, 12, 0.2]] : [[0, 0, 0.5], [0.5, 12, 0.18], [1.25, 0, 0.25], [1.75, 10, 0.2], [2, 12, 0.35], [2.75, 7, 0.25], [3.25, 5, 0.25], [3.5, 7, 0.3]];
      if (!(bar.p === 'intro' && bar.i < 1)) for (const [q, n, d] of L) note('bas', 'slap', q, r + n, d, q === 0 ? 1 : 0.8);
      for (const q of [0.5, 0.75, 1.5, 2.25, 2.5, 3.5, 3.75]) if (o.R(q * 4) < 0.85) for (const m of v.slice(-3)) note('gtr', 'claire', q, m + 12 > 79 ? m : m + 12, 0.11, q % 1 === 0.5 ? 0.9 : 0.55);          // guitare rythmique, cordes étouffées
      if (bar.p === 'intro' && bar.i < 2) { for (let i = 0; i < 8; i++) hit('ch', 'charley', i / 2, 0.7); return; }
      for (const q of [0, 0.75, 2.5]) hit('bat', 'kick', q, q ? 0.8 : 1); if (bar.i % 2) hit('bat', 'kick', 2.25, 0.6); hit('cc', 'caisse', 1, 0.9); hit('cc', 'caisse', 3, 0.95); for (const q of [1.75, 2.25, 3.75]) hit('cc', 'caisse', q, 0.13);
      for (let i = 0; i < 16; i++) hit('ch', i === 14 ? 'ouvert' : 'charley', i / 4, i % 4 === 2 ? 0.8 : i % 2 ? 0.25 : 0.5);
      if (e !== 1) for (const m of v) { note('pno', 'piano', 0, m, 1.4, 0.7); note('pno', 'piano', 2.5, m, 1.2, 0.6); }
      if (e === 3 && bar.i % 4 === 3) for (const m of v.slice(-3)) { note('cui', 'cuivres', 2.5, m + 12, 0.22, 0.9); note('cui', 'cuivres', 3, m + 12, 0.22, 0.8); note('cui', 'cuivres', 3.5, m + 12, 0.45, 1); } else o.mel(0.9);
    },
    lofi(o) {
      const { S, B, bar, chord, hit, note } = o, e = bar.e, v = voix(S, chord, 64), r = deg(S, chord, 0);
      if (bar.i % 2 === 0 || bar.p === 'intro') hit('fd', 'vinyle', 0, 1);
      v.forEach((m, j) => { note('pno', 'piano', 0, m, 2.2, 0.75 - j * 0.05, j * 0.022); note('pno', 'piano', 2.5, m, 1.3, 0.5, j * 0.018); }); if (e > 1) note('pno', 'piano', 3.5, v[v.length - 1] + 12, 0.5, 0.4);
      if (bar.p === 'intro' && bar.i < 2) return;
      note('bas', 'basse', 0, r, 1.6, 0.9); note('bas', 'basse', 2.5, r + (bar.i % 2 ? 7 : 0), 0.9, 0.7); note('bas', 'basse', 3.5, deg(S, chord + 4, 0) - 12 < 28 ? r : deg(S, chord + 4, 0) - 12, 0.4, 0.55);
      if (bar.p !== 'P' && bar.p !== 'fin') { hit('bat', 'kickd', 0, 1); hit('bat', 'kickd', 2.5, 0.8); if (bar.i % 2) hit('bat', 'kickd', 1.75, 0.45); hit('cc', 'caissed', 1, 0.9, 0, 0.018); hit('cc', 'caissed', 3, 0.95, 0, 0.018); for (let i = 0; i < 8; i++) hit('ch', 'charley', i / 2, i % 2 ? 0.45 : 0.75); }
      o.mel(0.8);
    },
    country(o) {
      const { S, B, bar, chord, hit, note } = o, e = bar.e, v = voix(S, chord, 62), r = deg(S, chord, 0), q5 = deg(S, chord + 4, 0) - 12 < 28 ? deg(S, chord + 4, 0) : deg(S, chord + 4, 0) - 12;
      note('bas', 'basse', 0, r, 0.9, 1); note('bas', 'basse', 2, q5, 0.8, 0.9); if (bar.i % 4 === 3) note('bas', 'basse', 3, q5 + 2, 0.8, 0.75);
      for (const q of [1, 3]) v.forEach((m, j) => note('gui', 'acier', q, m, 0.55, 0.85, j * 0.007)); if (e > 1) v.forEach((m, j) => note('gui', 'acier', 1.5, m, 0.3, 0.45, (v.length - j) * 0.006));
      if (bar.p !== 'intro' || bar.i > 1) { for (let i = 0; i < 16; i++) hit('cc', 'balai', i / 4, i % 4 === 2 ? 0.95 : i % 2 ? 0.25 : 0.4); hit('bat', 'kick', 0, 0.8); hit('bat', 'kick', 2, 0.75); if (e === 3) { hit('cc', 'caisse', 1, 0.4); hit('cc', 'caisse', 3, 0.45); } }
      if (e !== 1 || bar.p === 'P') { const P = [0, 1, 2, 3, 0, 2, 1, 3], w = v.concat(v[0] + 12); for (let i = 0; i < 8; i++) note('ban', 'banjo', i / 2, w[P[i]] + 12, 0.45, i % 3 === 0 ? 0.95 : 0.65); }          // picking du banjo
      o.mel(0.9);
    }
  };
  /* roulement de fin de partie */
  function relance(o, sty) {
    const { hit } = o; if (sty === 'lofi') { hit('cc', 'caissed', 3.5, 0.5); hit('cc', 'caissed', 3.75, 0.35); return; } if (sty === 'electro') { for (let i = 0; i < 4; i++) hit('cc', 'clap', 3 + i / 4, 0.4 + 0.15 * i); return; }
    if (sty === 'country') { for (let i = 0; i < 6; i++) hit('cc', 'caisse', 2.5 + i / 4, 0.25 + 0.1 * i); return; }
    [[2, 52], [2.25, 52], [2.5, 48], [2.75, 48], [3, 44], [3.25, 44], [3.5, 40], [3.75, 40]].forEach(([q, m], i) => { if (i > 1 || sty === 'rock') hit('bat', 'tom', q, 0.7 + 0.03 * i, m); });
  }
  const TITLES = {
    synth: ['Néons du paddock', 'Nuit à 300', 'Ligne d\'arrivée', 'Rétroviseur', 'Aspiration', 'Horizon chrome'],
    rock: ['Pied au plancher', 'Rupteur', 'Le mur du 4', 'Gomme brûlée', 'Drapeau noir', 'Tôle froissée'],
    electro: ['Pit-lane 124', 'Télémétrie', 'Chicane', 'Feux rouges', 'Overdrive', 'Quatre roues'],
    funk: ['Garage funky', 'Clé de 12', 'Cric hydraulique', 'Ravitaillement', 'Groove de stand', 'Boîte à gants'],
    lofi: ['Pluie sur la piste', 'Tour de refroidissement', 'Café au paddock', 'Pneus tièdes', 'Après la course', 'Drapeau à damier'],
    country: ['Ovale du dimanche', 'Poussière rouge', 'Camion de nuit', 'Banking du Sud', 'Bottes et pistons', 'Route des 500 tours']
  };
  let station = 0, style = 'synth', song = 0, k = 0, title = TITLES.synth[0], onSong = null, ident = false, tunes = null, key = 0;
  const TR = [0, 2, -2, 3, 1, -1];
  function newSong(keep) {
    song++; k = 0; tunes = null; const S = MUSIC_STATIONS[station];
    if (S.style) style = S.style; else if (!keep) style = STYLE_IDS[(STYLE_IDS.indexOf(style) + 1) % STYLE_IDS.length];
    const L = TITLES[style]; title = L[(hash(song * 13 + 5) * L.length) | 0];
    if (onSong) try { onSong(info()); } catch (e) {}
  }
  const info = () => ({ station, name: MUSIC_STATIONS[station].name, style, tag: (MUSIC_STATIONS.find((s) => s.style === style) || {}).tag, title });
  /* calcule un échantillon manquant du style ; renvoie faux quand tout est prêt */
  const need = (sty) => { const l = []; for (const u of STY[sty].use) if (typeof u === 'string') l.push([u, 0]); else for (let m = near(u[1] - 3); m <= near(u[2] + 3); m += GRID) l.push([u[0], m]); return l; }, needs = {};
  function warm(ctx, sty) { const B = bank(ctx), L = needs[sty] || (needs[sty] = need(sty)); for (const [i, m] of L) if (!B.has(i + (m || ''))) { sample(ctx, i, m); return true; } return false; }
  /* oublie les instruments des autres styles : la mémoire reste petite */
  function tidy(ctx, a, b) { const B = bank(ctx), ok = new Set(); for (const s of [a, b]) for (const [i, m] of needs[s] || (needs[s] = need(s))) ok.add(i + (m || '')); for (const q of B.keys()) if (!ok.has(q)) B.delete(q); }

  /* programme la mesure suivante à partir de t ; renvoie sa durée */
  function play(ctx, dest, t) {
    if (k >= SONG) newSong(false);
    const S0 = STY[style]; key = TR[song % TR.length]; const S = Object.assign({}, S0, { key: S0.key + key }), B = 60 / (S.bpm * (ctx === ctxL ? tempo : 1)), bar = BARS[k], D = desk(ctx, dest), part = bar.p === 'B' ? 'B' : bar.p === 'P' ? 'P' : 'A', ch = part === 'P' ? S.P : S[part][song % S[part].length], chord = bar.p === 'fin' && bar.i === 3 ? (style === 'lofi' ? 0 : ch[0] === 0 ? 0 : ch[0]) : ch[bar.i % 4];
    const R = (i) => hash(song * 977 + k * 131 + i * 31 + 7), T = (n) => { const x = S.tr[n]; return track(ctx, D, style + n, x[0], x[1], x[2]); };
    const when = (q) => { const s = Math.round(q * 4); return t + q * B + (s % 2 ? S.swing * B : style === 'lofi' && s % 4 === 2 ? S.swing * B * 0.6 : 0); };
    let c = 0; const hum = () => 1 - 0.14 * R(500 + c++), late = () => (R(900 + c) - 0.35) * 0.007;          // personne ne joue comme une machine
    const fire = (n, b, rate, u, v, len, rel) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.setValueAtTime(v, u); const end = b.duration / rate; if (len < end) { g.gain.setValueAtTime(v, u + len); g.gain.setTargetAtTime(0, u + len, rel); s.start(u); s.stop(Math.min(u + end, u + len + rel * 6)); } else s.start(u); s.connect(g); g.connect(T(n).in); };
    const hit = (n, ins, q, v, m, off) => fire(n, sample(ctx, ins, m ? near(m) : 0), 1 + (R(700 + c) - 0.5) * 0.02, Math.max(t, when(q) + (style === 'electro' || style === 'synth' ? 0 : late()) + (off || 0)), v * v * hum(), 9, 0.05);
    const note = (n, ins, q, m, d, v, off) => { const b = near(m); fire(n, sample(ctx, ins, b), Math.pow(2, (m - b) / 12), Math.max(t, when(q) + (off || 0)), v * hum(), d * B, ins === 'nappe' ? 0.12 : ins === 'piano' ? 0.07 : 0.025); };
    /* la grosse caisse creuse les nappes : ça respire en rythme */
    const pump = (q, lo) => { for (const n of ['napG', 'napD', 'stG', 'stD', 'bas']) if (S.tr[n]) { const g = T(n).duck, u = t + q * B; g.setValueAtTime(n === 'bas' ? 0.6 : lo, u); g.linearRampToValueAtTime(1, u + B * 0.55); } };
    const mel = (v, as) => { const p = as || bar.p; if (p !== 'A' && p !== 'B') return; if (p === 'A' && bar.i % 4 > 1 && bar.e < 2) return; if (!tunes) tunes = { A: melodie(S0, song, 'A'), B: melodie(S0, song, 'B') }; const [ins, oct] = S.mel; for (const [q, d, len] of tunes[p][bar.i % 8]) note('mel', ins, q, deg(S, d - 7, oct) + (style === 'lofi' || style === 'electro' ? 0 : 0), len * 0.94, v * (q % 1 ? 0.85 : 1)); };
    const o = { S, B, bar, chord, hit, note, pump, mel, R, song };
    if (ident) { ident = false; [0, 1, 2].forEach((i) => Synth.note(ctx, D.sum, t + 0.06 + i * 0.11, f(76 + [0, 3, 8][i]), 0.35, 'triangle', 0.12, 4000)); }          // jingle de la station (au changement manuel)
    if (bar.p === 'fin' && bar.i === 3) {          // dernier accord, tenu
      const v = voix(S, chord, 62), r = deg(S, chord, 0), X = { synth: ['napG', 'nappe', 'synthbas'], rock: ['gtG', 'puissance', 'basse'], electro: ['napG', 'nappe', 'synthbas'], funk: ['pno', 'piano', 'slap'], lofi: ['pno', 'piano', 'basse'], country: ['gui', 'acier', 'basse'] }[style];
      if (style === 'rock') { note('gtG', 'puissance', 0, r + 12, 3.8, 1); note('gtD', 'puissance', 0, r + 12.05, 3.8, 1, 0.014); } else v.forEach((m, j) => note(X[0], X[1], 0, m, 3.8, 1, j * 0.02)); note('bas', X[2], 0, r, 3, 1); if (style !== 'lofi') { hit('bat', style === 'electro' || style === 'synth' ? 'kick4' : 'kick', 0, 1); hit('ch', 'crash', 0, 1); }
    } else {
      PLAY[style](o); const last = bar.i === bar.n - 1; if (last && bar.p !== 'fin' && bar.p !== 'P') relance(o, style);
      if (bar.i === 0 && bar.e > 1 && style !== 'lofi') hit('ch', 'crash', 0, 0.95);
    }
    D.out.setTargetAtTime(S.g * [0.76, 0.8, 0.88, 1][bar.e], t, 0.05); k++; return 4 * B;          // le refrain s'ouvre
  }
  let tempo = 1, ctxL = null, bus = null, nextT = 0, last = -1, n = 0, tick = 0, tidied = '';
  const following = () => (MUSIC_STATIONS[station].style || STYLE_IDS[(STYLE_IDS.indexOf(style) + 1) % STYLE_IDS.length]);
  function update(want, level, speed) {                                        // appelé à chaque image ; want = faut-il de la musique maintenant
    const a = Sound.api(); if (!a) return; tempo = speed || 1;          // modes fun : elle accélère au dernier tour
    if (!bus || ctxL !== a.ctx) { ctxL = a.ctx; bus = ctxL.createGain(); bus.gain.value = 0; bus.connect(a.mus); nextT = 0; last = -1; }
    const target = want && Sound.live() ? level : 0;
    if (target !== last) { bus.gain.setTargetAtTime(target, ctxL.currentTime, target ? 0.8 : 0.35); last = target; }
    if (target <= 0) { if (nextT) nextT = 0; return; }
    if (warm(ctxL, style)) { nextT = 0; return; }          // les instruments se calculent un par image avant la première mesure…
    if (++tick % 10 === 0 && k > 4) { const nx = following(); if (tidied !== style + nx) { tidied = style + nx; tidy(ctxL, style, nx); } warm(ctxL, nx); }          // … et ceux de la chanson suivante, tranquillement, pendant celle-ci
    const now = ctxL.currentTime; if (!nextT || nextT < now) nextT = now + 0.08;
    while (nextT < now + 1.4) { if (k >= SONG && warm(ctxL, following())) break; nextT += play(ctxL, bus, nextT); n++; }
  }
  /* change de station : la nouvelle chanson commence à la mesure suivante, avec le jingle */
  function setStation(i) {
    i = clamp(i | 0, 0, MUSIC_STATIONS.length - 1); if (i === station && k > 0) return info();
    station = i; ident = true; newSong(true); return info();
  }
  /* rendu hors ligne (banc tools/audit/musique.js) : joue une chanson entière d'un style, mesure par mesure comme en vrai, dans un OfflineAudioContext */
  function renderOffline(ctx, sty, sg) {
    const g = ctx.createGain(), bar = 240 / STY[sty].bpm; g.gain.value = 0.5; g.connect(ctx.destination);
    const step = (i) => { const keep = [style, song, k, tunes, ident]; style = sty; song = sg; k = i; tunes = null; ident = false; play(ctx, g, i * bar); [style, song, k, tunes, ident] = keep; if (i + 1 < SONG) ctx.suspend((i + 0.7) * bar).then(() => { step(i + 1); ctx.resume(); }); };
    step(0); return SONG * bar;
  }
  return { update, renderOffline, setStation, warm, melodie: (sty, sg, p) => melodie(STY[sty], sg, p), bar: (sty) => 240 / STY[sty].bpm, STYLES: STYLE_IDS, SONG, get BAR() { return 240 / STY[style].bpm; }, get active() { return last > 0; }, get bars() { return n; }, get now() { return info(); },
    set onSong(fn) { onSong = fn; }, get station() { return station; }, reset() { n = 0; nextT = 0; k = 0; } };
})();

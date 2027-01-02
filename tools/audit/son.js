#!/usr/bin/env node
'use strict';
/* Banc du son (audit 8, lot H). Le vrai son du jeu (Sound.update, js/14-sound.js) est calculé hors ligne : le contexte audio de la page est
   remplacé par un OfflineAudioContext, arrêté à chaque image (60 par seconde) pour laisser le jeu régler ses oscillateurs comme en course.
   Le résultat est analysé (spectre, niveau, crête, gauche/droite).
   A. moteurs : chacune des 22 silhouettes, cinq secondes (ralenti, montée en régime à fond, régime stable, lever de pied)
   B. pneus, surfaces, DRS, vibreurs, crevaison : le moteur coupé, un effet à la fois
   C. adversaires : une voiture qui te double, puis quatre voitures autour
   D. tout à la fois : crête et coût
   E. boîte : nombre de rapports de chaque catégorie, régime au passage, temps perdu en manuel
   G. vent : chaque vue, voiture ouverte ou fermée, vitesse, vent de face, aspiration, réglage, qualifications
   F. en vrai (contexte audio du navigateur) : course, caméra de télévision, replay, ralenti, pause, garage
   Usage : node tools/audit/son.js [--parts=A,B,C,D,E,F,G] [--wav=dossier (écoute)] [--root=.] [--v=1]   Code de sortie 1 au premier échec. */
const path = require('path'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const root = path.resolve(arg('root', path.join(__dirname, '../..'))), L = require(path.join(root, 'tools/harness/lib.js'));
const PARTS = arg('parts', 'A,B,C,D,E,F,G').split(','), WAV = arg('wav', ''), V = arg('v', '') === '1';
const KINDS = ['stock', 'truck', 'late', 'mod', 'vintage', 'sprint', 'midget', 'legends', 'smod', 'gt', 'proto', 'hyper', 'indy', 'f1', 'fs', 'fr', 'kart', 'rx', 'fe', 'drift', 'derby', 'mower', 'monster', 'tour', 'heavy', 'tour1', 'tour2', 'gt1', 'gt2', 'gt3', 'hyper1', 'hyper2', 'drift1', 'drift2', 'f11', 'f12', 'f13', 'f14', 'f15', 'f16', 'f17', 'sk70', 'sk87', 'sk03', 'en70', 'en88', 'en14', 'rx86', 'rxe'];
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };
const f1 = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');

/* ---------- dans la page ---------- */
function inPage() {
  const SR = 44100, G = window.NASDES.Game; running = false;          // la boucle du jeu (16-main.js) s'arrête : remplacer G.update ne suffit pas, l'anti-triche le remettait en place et l'ovation du départ tombait au milieu d'une mesure
  G.update = () => {}; G.render = () => {}; G.simStep = () => {};
  const SU = Sound.update, SF = Sfx.update; Sound.update = () => {}; Sfx.update = () => {}; Sound.chime = Sound.horn = () => {}; window.__su = SU; window.__sf = SF;          // la boucle du jeu ne touche plus au son : seul le banc le pilote, et le carillon d'un menu ne tombe plus au milieu d'une mesure
  window.__son = {
    SR,
    /* joue `sec` secondes : step(t, i) à chaque image ; renvoie les deux voies */
    async run(sec, step) {
      const O = new OfflineAudioContext(2, Math.ceil(sec * SR), SR), res = OfflineAudioContext.prototype.resume.bind(O); let nodes = 0;
      Object.defineProperty(O, 'state', { get: () => 'running' }); O.resume = () => Promise.resolve(); O.suspend0 = OfflineAudioContext.prototype.suspend.bind(O); O.suspend = () => Promise.resolve();
      for (const k in AudioContext.prototype.__proto__) if (/^create(Osc|Gain|Biquad|Buffer$|BufferSource|Wave|Stereo|Delay|Dynamics|Constant)/.test(k)) { const f = O[k]; O[k] = function () { nodes++; return f.apply(O, arguments); }; }
      window.AudioContext = function () { return O; }; window.webkitAudioContext = window.AudioContext; Sound.gesture();
      const dt = 1 / 60, q = 128 / SR; let i = 0;
      const frame = (t) => { step(t, i++); const n = Math.ceil((t + dt) / q) * q; if (n < sec - q) O.suspend0(n).then(() => { try { frame(n); } catch (e) { window.__sonErr = String(e && e.stack || e); } res(); }); };
      if (Sound.setVolume) Sound.setVolume(1); frame(0); const t0 = performance.now(), b = await O.startRendering(); return { L: b.getChannelData(0), R: b.getChannelData(1), ms: performance.now() - t0, nodes, err: window.__sonErr || '' };
    },
    /* voiture du joueur, posée à la main */
    car(o) {
      const p = G.player, d = Object.assign({ kind: 'gt', v: 50, rpm: 0.6, thr: 0, brk: 0, beta: 0, surface: 0, gear: 4, steer: 0, drs: false, flat: false, lat: 0 }, o);
      p.kind = d.kind; p.th = 0; const b = d.beta * Math.PI / 180; p.vf = d.v * Math.cos(b); p.vl = d.v * Math.sin(b); p.vz = p.vf; p.vx = p.vl; p.rpm = d.rpm; p.thr = d.thr; p.brk = d.brk; p.surface = d.surface; p.gear = d.gear; p.steer = d.steer; p.drs = d.drs; p.flat = d.flat;
      Conduite.apply(p.P, { id: d.kind === 'f1' ? 'gp' : d.kind }); p.tx = Math.abs(Math.tan(b)) / (p.P.apT || 0.1);          // comme stepCar : part de l'angle normal du pneu (celui de sa fiche de conduite) déjà prise
      p.scrapeSpd = 0; p.x = 0; p.z = 0; p.out = false; p.gone = false; p.manual = false; p.aLat = d.aLat || 0; p.w = p.aLat / Math.max(5, d.v); p.sndVar = 0; p.P.vMax = 82; p.pj.lat = d.lat; p.pit = null; p.air = false; p.draft = 0; return p;
    },
    fft(x, a, n) {          // spectre moyen (puissance) sur n échantillons à partir de a, fenêtres de 8192
      const N = 8192, P = new Float64Array(N / 2); let k = 0;
      for (let s = a; s + N <= a + n; s += N / 2, k++) {
        const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
        for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
        for (let len = 2; len <= N; len <<= 1) { const an = -2 * Math.PI / len, wr = Math.cos(an), wi = Math.sin(an); for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const u = i + j, v = u + len / 2, tr = re[v] * cr - im[v] * ci, ti = re[v] * ci + im[v] * cr; re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
        for (let i = 0; i < N / 2; i++) P[i] += re[i] * re[i] + im[i] * im[i];
      }
      const w = 0.375 * N * N; for (let i = 0; i < N / 2; i++) P[i] /= Math.max(1, k) * w; return P;
    },
    /* bandes de tiers d'octave (50 Hz à 12,5 kHz) en dB, centre de gravité, niveau pondéré A */
    look(x, t0, t1) {
      const a = Math.round(t0 * SR), n = Math.round((t1 - t0) * SR), P = this.fft(x, a, n), hz = SR / 8192, B = [], A = (f) => { const f2 = f * f, r = 12194 * 12194 * f2 * f2 / ((f2 + 424.36) * Math.sqrt((f2 + 11599.29) * (f2 + 544496.41)) * (f2 + 148693636)); return Math.pow(r * 1.2589, 2); };
      for (let b = 0; b < 25; b++) { const f0 = 50 * Math.pow(2, (b - 0.5) / 3), f9 = 50 * Math.pow(2, (b + 0.5) / 3); let e = 0; for (let i = Math.max(1, Math.round(f0 / hz)); i < Math.min(P.length, Math.round(f9 / hz) + (b < 6 ? 1 : 0)); i++) e += P[i]; B.push(10 * Math.log10(e + 1e-12)); }
      let e = 0, ea = 0, c = 0; for (let i = 2; i < P.length; i++) { const f = i * hz; e += P[i]; ea += P[i] * A(f); c += P[i] * A(f) * f; }
      let pk = 0; for (let i = a; i < a + n; i++) { const v = Math.abs(x[i]); if (v > pk) pk = v; }
      return { B, dB: 10 * Math.log10(e + 1e-12), dBA: 10 * Math.log10(ea + 1e-12), cen: c / Math.max(ea, 1e-12), pk };
    },
    pitch(x, t0, t1) {          // hauteur par autocorrélation (40 à 1200 Hz)
      const a = Math.round(t0 * SR), n = Math.round((t1 - t0) * SR), D = 4, m = Math.floor(n / D), y = new Float64Array(m); for (let i = 0; i < m; i++) { let s = 0; for (let j = 0; j < D; j++) s += x[a + i * D + j]; y[i] = s / D; }
      const sr = SR / D, C = []; for (let k = Math.floor(sr / 1200); k <= sr / 40; k++) { let s = 0; for (let i = 0; i + k < m; i++) s += y[i] * y[i + k]; C[k] = s / (m - k); }
      let e = 0; for (let i = 0; i < m; i++) e += y[i] * y[i]; e /= m; let best = 0; for (const k in C) if (C[k] > best) best = C[k]; for (let k = Math.floor(sr / 1200) + 1; k < C.length - 1; k++) if (C[k] > 0.85 * best && C[k] >= C[k - 1] && C[k] >= C[k + 1]) return { f: sr / k, k: C[k] / Math.max(e, 1e-12) };
      return { f: 0, k: 0 };
    }
  };
}
const wavOf = (l, r, sr) => { const n = l.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-1, Math.min(1, l[i])) * 32767 | 0, 44 + i * 4); b.writeInt16LE(Math.max(-1, Math.min(1, r[i])) * 32767 | 0, 46 + i * 4); } return b; };

(async () => {
  const br = await L.browser(), out = {};
  const open = async () => { const o = await L.open(br, 'fixedres=1&menu=0', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { quality: 1, qv: 4 } }) }, timeout: 90000 }); await o.page.evaluate(inPage); return o; };
  const wav = async (page, name) => { if (!WAV) return; const d = await page.evaluate(() => { const r = window.__last, enc = (x) => { const u = new Uint8Array(new Float32Array(x).buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }; return { L: enc(r.L), R: enc(r.R), sr: window.__son.SR }; }); fs.mkdirSync(WAV, { recursive: true }); const f = (b) => { const u = Buffer.from(b, 'base64'); return new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)); }; fs.writeFileSync(path.join(WAV, name + '.wav'), wavOf(f(d.L), f(d.R), d.sr)); };
  const jobs = {
    async A() {
      const { page, ctx } = await open();
      out.A = await page.evaluate(async (KINDS) => {
        const S = window.__son, T = 5, p0 = S.car({}); Sound.setMix({ eng: 1, fx: 0, mus: 0 });
        const r = window.__last = await S.run(KINDS.length * T, (t) => {
          const k = Math.min(KINDS.length - 1, Math.floor(t / T)), u = t - k * T, idle = u < 1, rpm = idle ? 0.14 : u < 3 ? 0.3 + 0.7 * (u - 1) / 2 : u < 4 ? 0.9 : 0.9 - 0.3 * (u - 4), thr = idle ? 0 : u < 4 ? 1 : 0;
          S.car({ kind: KINDS[k], v: idle ? 0 : (rpm - 0.18) / 0.82 * 82 * 1.02, rpm, thr }); __su(p0, [p0], !idle, idle);
        });
        return { err: r.err, nodes: r.nodes, K: KINDS.map((k, i) => { const a = i * T; return { k, idle: S.look(r.L, a + 0.4, a + 0.95), full: S.look(r.L, a + 3.25, a + 3.95), lift: S.look(r.L, a + 4.3, a + 4.9), pit: S.pitch(r.L, a + 3.3, a + 3.7) }; }) };
      }, KINDS); await wav(page, 'moteurs'); await ctx.close();
    },
    async B() {
      const { page, ctx } = await open();
      const SEG = [['droit', { v: 50 }], ['b2', { beta: 2 }], ['b4', { beta: 4 }], ['b7', { beta: 7 }], ['b12', { beta: 12 }], ['b25', { beta: 25, v: 30 }], ['terre', { beta: 12, dirt: 1 }], ['mouillé', { beta: 12, wet: 0.8 }], ['herbe', { surface: 2, v: 30 }], ['gravier', { surface: 3, v: 20 }], ['vibreur', { surface: 1, kerb: 1 }],
        ['drs fermé', { kind: 'f1', v: 70, thr: 1 }], ['drs ouvert', { kind: 'f1', v: 70, thr: 1, drs: true }], ['drs refermé', { kind: 'f1', v: 70, thr: 1 }], ['crevé', { v: 30, flat: true }], ['arrêt', { v: 0 }], ['drift b25', { kind: 'drift', beta: 25, v: 28 }], ['f1 b7', { kind: 'f1', beta: 7 }], ['kart b7', { kind: 'kart', beta: 7, v: 22 }]];
      out.B = await page.evaluate(async (SEG) => {
        const S = window.__son, T = 1.5, p = S.car({}), W = Weather.wet, D = Track.dirt; Sound.setMix({ eng: 0, fx: 1, mus: 0 });
        const r = window.__last = await S.run(SEG.length * T, (t) => { const o = SEG[Math.min(SEG.length - 1, Math.floor(t / T))][1]; S.car(Object.assign({ aLat: o.beta ? 20 : 0, steer: o.beta ? 0.6 : 0 }, o)); Weather.wet = o.wet || 0; Track.dirt = !!o.dirt; if (o.kerb && !Track.kerbW) { Track.kerbW = 1; Track.kerbs = [[0, Track.total, 1]]; } p.pj.lat = o.kerb ? Track.HW + 0.6 : 0; __su(p, [p], true, false); });
        Weather.wet = W; Track.dirt = D; return { err: r.err, S: SEG.map(([n], i) => ({ n, on: S.look(r.L, i * T + 0.0, i * T + 0.45), st: S.look(r.L, i * T + 0.7, i * T + 1.45) })) };
      }, SEG); await wav(page, 'effets'); await ctx.close();
    },
    async G() {
      const { page, ctx } = await open(), T = 3.5;
      const SEG = [['mise en route', { m: 0 }], ['Poursuite proche', { m: 0 }], ['Poursuite loin', { m: 1 }], ['Capot', { m: 2 }], ['Cockpit fermé', { m: 3 }], ['Cockpit ouvert', { m: 3, kind: 'f1' }], ['Nez', { m: 4 }], ['Embarquée', { m: 5 }], ['Embarquée décalée', { m: 6 }],
        ['nez 25 m/s', { m: 4, v: 25 }], ['nez 50 m/s', { m: 4, v: 50 }], ['nez 85 m/s', { m: 4, v: 85 }], ['à l\'arrêt', { m: 4, v: 0 }], ['vent de face', { m: 4, wz: -12 }], ['vent de dos', { m: 4, wz: 12 }], ['vent de côté', { m: 4, v: 40, wx: 15 }], ['aspiration', { m: 4, draft: 1 }], ['réglage à 0', { m: 4, vol: 0 }], ['réglage à 50', { m: 4, vol: 50 }], ['qualifications', { m: 4, st: 'qualy' }], ['moteur seul', { m: 4, eng: 1 }]];
      out.G = await page.evaluate(async ([SEG, T, GR]) => {
        const S = window.__son, G = window.NASDES.Game, p = S.car({}), o = G.profile.opt; G.cars.forEach((c) => { if (c !== p) c.gone = true; }); Sound.setMix({ eng: 1, fx: 1, mus: 0 }); Weather.rain = 0; Track.stands = [];
        let h = GR; Math.random = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };          // les mêmes rafales à chaque passage : on compare des vues, pas des coups de vent
        const r = window.__last = await S.run(SEG.length * T, (t) => { const q = SEG[Math.min(SEG.length - 1, Math.floor(t / T))][1]; S.car({ kind: q.kind || 'gt', v: q.v == null ? 70 : q.v, rpm: 0.9, thr: 1 }); p.draft = q.draft || 0; Weather.windX = q.wx || 0; Weather.windZ = q.wz || 0; ChaseCam.mode = q.m; o.vvent = q.vol == null ? 100 : q.vol; G.race.state = q.st || 'green'; if (q.eng) { o.vvent = 0; __su(p, [p], true, false); } __sf(G, 1 / 60); });
        ChaseCam.mode = 0; o.vvent = 100; Weather.windX = Weather.windZ = 0; return { err: r.err, S: SEG.map(([n], i) => ({ n, l: S.look(r.L, i * T + 1.4, i * T + T - 0.05), r: S.look(r.R, i * T + 1.4, i * T + T - 0.05) })) };
      }, [SEG, T, +arg('rafales', 1)]); await wav(page, 'vent'); await ctx.close();
    },
    async C() {
      const { page, ctx } = await open();
      out.C = await page.evaluate(async () => {
        const S = window.__son, G = window.NASDES.Game, p = S.car({}), Q = G.cars.filter((c) => c !== p).slice(0, 4); Sound.setMix({ eng: 1, fx: 0, mus: 0 });
        const put = (c, dx, dz, v, on) => { c.absent = !on; c.gone = !on; c.out = false; c.dmg = 0; c.kind = 'gt'; c.x = dx; c.z = dz; c.vx = 0; c.vz = v; c.vf = v; c.vl = 0; c.rpm = 0.8; c.thr = 1; c.brk = 0; c.gear = 4; c.th = 0; };
        const r = window.__last = await S.run(12, (t) => {
          S.car({ v: 40, rpm: 0.15, thr: 0 }); p.kind = 'fe';          // le joueur en électrique, au ralenti : on n'entend que les autres
          if (t < 6) { put(Q[0], 4, -60 + 20 * t, 60, true); for (const c of Q.slice(1)) put(c, 0, 0, 0, false); }          // double par la gauche (x > 0 quand on regarde vers +z) à 20 m/s de plus
          else if (t < 9) { put(Q[0], 4, 8, 40, true); for (const c of Q.slice(1)) put(c, 0, 0, 0, false); }
          else { put(Q[0], 4, 8, 40, true); put(Q[1], -4, 10, 40, true); put(Q[2], 3, -9, 40, true); put(Q[3], -4, -14, 40, true); Q.forEach((c, i) => { c.rpm = 0.7 + 0.06 * i; }); }
          __su(p, [p].concat(Q), true, false);
        });
        const lv = (x, a, b) => S.look(x, a, b).dBA;
        return { err: r.err, far: lv(r.L, 0.5, 1), before: S.pitch(r.L, 2.2, 2.6), after: S.pitch(r.L, 3.4, 3.8), L: lv(r.L, 2.8, 3.2), R: lv(r.R, 2.8, 3.2), one: lv(r.L, 7, 8.9), four: 10 * Math.log10((Math.pow(10, lv(r.L, 10, 11.9) / 10) + Math.pow(10, lv(r.R, 10, 11.9) / 10))) - 10 * Math.log10(Math.pow(10, lv(r.L, 7, 8.9) / 10) + Math.pow(10, lv(r.R, 7, 8.9) / 10)) };
      }); await wav(page, 'adversaires'); await ctx.close();
    },
    async E() {
      const { page, ctx } = await L.open(br, 'fixedres=1&menu=0', { timeout: 90000 });
      out.E = await page.evaluate((KINDS) => ({ K: KINDS.map((k) => {
        const h = 1 / 120, mk = (manual) => ({ kind: k, manual, S: null, P: { vMax: 80 }, gear: 1, rpm: 0, shiftT: 0 }), c = mk(false); let v = 0, up = [], g0 = 1, flap = 0, lost = 0;
        for (let i = 0; i < 120 * 60 && v < 79.5; i++) { v += 9 * (1 - Math.pow(v / 80, 2) * 0.98) * h; const r0 = c.rpm; Gearbox.step(c, v, h); if (c.gear !== g0) { if (c.gear < g0) flap++; up.push(r0); g0 = c.gear; } }
        const n = c.gear, m = mk(true); let down = []; for (v = 80; v > 1; v -= 30 * h) { const g = c.gear; Gearbox.step(c, v, h); if (c.gear !== g) down.push(c.rpm); if (c.gear > g) flap++; }
        for (let i = 1; i < n; i++) { Gearbox.shift(m, 1); lost += m.shiftT; }
        return { k, n, up: up.length ? Math.min(...up) : 1, down: down.length ? Math.max(...down) : 0, flap, lost };
      }) }), KINDS); await ctx.close();
    },
    async F() {
      const one = async ([t, d]) => {
        const { page, ctx, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { quality: 1, qv: 4 } }) }, viewport: { width: 640, height: 360 }, timeout: 90000 });
        await page.mouse.click(300, 200).catch(() => {});
        const r = await page.evaluate(async ([t, d]) => {
          const G = window.NASDES.Game, o = {}, wait = (s) => new Promise((r) => setTimeout(r, s)); G.raceDiscId = d; G.trackOverride = t; G.startRace('quick'); Sound.gesture(); await wait(300); o.state = Sound.state; const A = Sound.api(); if (!A) return o;
          const an = A.ctx.createAnalyser(); an.fftSize = 8192; A.master.connect(an); const b = new Float32Array(8192), lv = () => { an.getFloatTimeDomainData(b); let e = 0; for (const x of b) e += x * x; return 10 * Math.log10(e / 8192 + 1e-9); };
          const run = async (sec) => { const t0 = performance.now(), l = []; let q = t0; while (performance.now() - t0 < sec * 1000 || l.length < 5) { G.update(1 / 60); await wait(12); if (performance.now() - q > 90) { q = performance.now(); l.push(lv()); } }          /* une mesure toutes les 90 ms, cinq au moins, quelle que soit la machine */
            l.sort((a, b) => a - b); return l[l.length >> 1]; };
          const p = G.player; /* l'écran de chargement se ferme tout seul après quelques images : sans rendre la main, une machine lente bouclait ici sans fin */
          for (const t0 = performance.now(); G._loadHold && performance.now() - t0 < 60000;) await wait(50);          /* tant qu'il est là, les feux attendent : on compte en vraies secondes, pas en pas de jeu */
          for (let i = 0; G.race.state !== 'green'; i++) { G.update(1 / 30); if (i % 60 === 59) await wait(0); if (i > 60000) return { err: 'pas de feu vert (' + G.race.state + ')' }; } AI.make(p, G.rng, p.pj.lat, false); p.ctrl = (c, dt) => AI.control(c, dt, G); for (let i = 0; i < 900; i++) G.update(1 / 60);
          o.course = await run(1.2); ChaseCam.mode = 4; o.tele = await run(1.2); ChaseCam.mode = 0;
          if (G.openReplay()) { Replay.seek(8, G); o.replay = await run(1.5); Replay.P.cam = 4; await run(0.4); o.vent4 = Sfx.stat.vent; Replay.P.cam = 2; await run(0.4); o.vent2 = Sfx.stat.vent; Replay.P.speed = 0.25; o.ralenti = await run(1); G.replayPlay(); await run(0.6); o.arret = lv(); G.closeReplay(true); }
          Sound.rev('f1', 0); await wait(1000); o.garage = lv(); G.setPause(true); await wait(300); o.pause = Sound.state; return o;
        }, [t, d]).catch((e) => ({ err: String(e) })); await ctx.close(); return Object.assign(r, { n: d + ' à ' + t, errs });
      };
      out.F = { R: await Promise.all([['road', 'gt'], ['short', 'stock'], ['kart1', 'kart'], ['halle', 'kart']].map(one)) }; const e = out.F.R.find((r) => r.err || r.errs.length); out.F.err = e ? e.err || String(e.errs[0]) : '';
    },
    async D() {
      const { page, ctx } = await open();
      out.D = await page.evaluate(async () => {
        const S = window.__son, G = window.NASDES.Game, p = S.car({}), Q = G.cars.filter((c) => c !== p).slice(0, 19); Sound.setMix({ eng: 1, fx: 1, mus: 0 });
        const sil = await (async () => {          // le coût : la même durée, calculée d'une traite
          const r = window.__last = await S.run(8, (t, i) => {
            S.car({ kind: 'stock', v: 60, rpm: 0.97, thr: t < 6 ? 1 : 0, beta: 14, aLat: 24, steer: 1 }); p.scrapeSpd = 30;
            Q.forEach((c, k) => { c.absent = c.gone = false; c.kind = 'stock'; c.x = (k % 3 - 1) * 4; c.z = (k - 9) * 6; c.vx = 0; c.vz = 61; c.vf = 61; c.rpm = 0.8 + 0.01 * k; c.thr = 1; c.gear = 4; });
            G.race.state = 'green'; Weather.rain = 1; __su(p, [p].concat(Q), true, false); __sf(G, 1 / 60); if (i % 40 === 20) { Sound.thud(25); Sfx.crunch(25); } if (i === 100) Sfx.cheer();
          });
          return r;
        })();
        let clip = 0, pk = 0; for (const x of [sil.L, sil.R]) for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > 1) clip++; if (v > pk) pk = v; }
        return { err: sil.err, clip, pk, ms: sil.ms, nodes: sil.nodes, sec: 8, dBA: S.look(sil.L, 3, 5).dBA };
      }); await wav(page, 'tout'); await ctx.close();
    }
  };
  /* le calcul hors ligne en parallèle ; le son en vrai (F) et le coût (D) seuls, pour des mesures propres */
  /* chaque partie dit quand elle finit, et s'arrête d'elle-même après 5 min : un blocage se voit et se situe */
  const part = async (k) => { const t0 = Date.now(); let tm; const late = new Promise((r) => { tm = setTimeout(() => r(1), 300000); });
    if (await Promise.race([jobs[k]().then(() => 0, (e) => { out[k] = { err: String(e && e.message || e) }; return 0; }), late])) out[k] = { err: 'bloquée après 5 min' }; clearTimeout(tm); console.log('  (partie ' + k + ' : ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); };
  await Promise.all(PARTS.filter((k) => k !== 'D' && k !== 'F').map(part)); if (PARTS.includes('F')) await part('F'); if (PARTS.includes('D')) await part('D');
  await br.close(); L.close();

  for (const k of PARTS) if (out[k].err) { ok(false, 'partie ' + k + ' : ' + out[k].err.split('\n')[0]); if (Object.keys(out[k]).length < 2) delete out[k]; }
  if (out.A) {
    const K = out.A.K, dist = (a, b) => { const x = a.B.map((v, i) => [v - a.dB, b.B[i] - b.dB]).filter(([u, v]) => u > -45 || v > -45); return Math.sqrt(x.reduce((s, [u, v]) => s + Math.pow(Math.max(u, -45) - Math.max(v, -45), 2), 0) / x.length); };
    console.log('\nA. moteurs (' + out.A.nodes + ' nœuds audio)');
    for (const m of K) console.log('  ' + m.k.padEnd(8) + ' ralenti ' + f1(m.idle.dBA).padStart(6) + ' dBA · à fond ' + f1(m.full.dBA).padStart(6) + ' dBA, note ' + String(Math.round(m.pit.f)).padStart(4) + ' Hz, brillance ' + String(Math.round(m.full.cen)).padStart(5) + ' Hz · pied levé ' + f1(m.lift.dBA).padStart(6) + ' dBA');
    const P = []; for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) P.push([dist(K[i].full, K[j].full), K[i].k + '/' + K[j].k]); P.sort((a, b) => a[0] - b[0]);
    const near = P.filter((x) => x[0] < 4); if (V) console.log('  paires les plus proches : ' + P.slice(0, 14).map((x) => x[1] + ' ' + f1(x[0])).join(', '));
    ok(!near.length, 'chaque catégorie a son moteur : 4 dB au moins entre deux timbres (le plus proche : ' + P[0][1] + ' ' + f1(P[0][0]) + ' dB' + (near.length ? ', ' + near.length + ' paire(s) trop proche(s)' : '') + ')');
    const lv = K.filter((m) => m.k !== 'fe' && m.k !== 'mower').map((m) => [m.full.dBA, m.k]).sort((a, b) => a[0] - b[0]), sp = lv[lv.length - 1][0] - lv[0][0];
    ok(sp <= 4, 'aucun moteur ne couvre les autres : ' + f1(sp) + ' dB entre le plus discret (' + lv[0][1] + ') et le plus fort (' + lv[lv.length - 1][1] + '), électrique et tondeuse à part');
    const weak = K.filter((m) => m.full.dBA - m.lift.dBA < 2 && m.k !== 'fe'); ok(!weak.length, 'le pied levé s\'entend (2 dB au moins)' + (weak.length ? ' : ' + weak.map((m) => m.k + ' ' + f1(m.full.dBA - m.lift.dBA)).join(', ') : ''));
    ok(K.every((m) => m.full.pk < 1), 'aucune saturation (crête ' + f1(Math.max(...K.map((m) => m.full.pk)) * 100) + ' %)');
  }
  if (out.B) {
    const S = Object.fromEntries(out.B.S.map((s) => [s.n, s])), g = (n) => S[n].st.dBA;
    console.log('\nB. effets (moteur coupé)'); for (const s of out.B.S) console.log('  ' + s.n.padEnd(12) + ' stable ' + f1(s.st.dBA).padStart(6) + ' dBA, brillance ' + String(Math.round(s.st.cen)).padStart(5) + ' Hz · au début ' + f1(s.on.dBA).padStart(6) + ' dBA');
    ok(g('droit') < g('b12') - 15 && g('b2') < g('b12') - 6, 'en ligne droite, les pneus se taisent');
    ok(g('b4') > g('b2') + 1.5 && g('b7') > g('b4') + 1.5 && g('b12') >= g('b7') - 0.5, 'les pneus crissent de plus en plus avec la dérive (' + ['b2', 'b4', 'b7', 'b12'].map((k) => f1(g(k))).join(' · ') + ' dBA à 2, 4, 7 et 12°)');
    const df = (a, b) => { const x = S[a].st, y = S[b].st; return Math.sqrt(x.B.reduce((s, v, i) => s + Math.pow(Math.max(-40, v - x.dB) - Math.max(-40, y.B[i] - y.dB), 2), 0) / 25); };
    ok(df('terre', 'b12') > 6 && df('mouillé', 'b12') > 6, 'la terre et le mouillé ne crissent pas comme le sec (écart de timbre ' + f1(df('terre', 'b12')) + ' et ' + f1(df('mouillé', 'b12')) + ' dB)');
    ok(g('herbe') > g('droit') + 10 && g('gravier') > g('droit') + 10 && df('herbe', 'gravier') > 4, 'l\'herbe et le gravier s\'entendent, et se distinguent (' + f1(df('herbe', 'gravier')) + ' dB)');
    ok(g('vibreur') > g('droit') + 10, 'le vibreur s\'entend');
    ok(S['drs ouvert'].on.dBA > g('drs fermé') + 6 && g('drs ouvert') > g('drs fermé') + 2 && S['drs refermé'].on.dBA > g('drs fermé') + 4, 'le DRS s\'entend : ouverture ' + f1(S['drs ouvert'].on.dBA - g('drs fermé')) + ' dB, ouvert ' + f1(g('drs ouvert') - g('drs fermé')) + ' dB, fermeture ' + f1(S['drs refermé'].on.dBA - g('drs fermé')) + ' dB');
    ok(g('crevé') > g('droit') + 10, 'le pneu crevé s\'entend');
    ok(df('drift b25', 'f1 b7') > 3 && df('kart b7', 'f1 b7') > 3, 'les pneus d\'un drift, d\'un kart et d\'une monoplace n\'ont pas la même voix');
  }
  if (out.G) {
    const S = Object.fromEntries(out.G.S.map((s) => [s.n, s])), g = (n) => S[n].l.dBA, e = g('moteur seul'); console.log('\nG. vent (moteur coupé ; à fond, il fait ' + f1(e) + ' dBA)');
    for (const s of out.G.S) console.log('  ' + s.n.padEnd(18) + f1(s.l.dBA).padStart(7) + ' dBA, brillance ' + String(Math.round(s.l.cen)).padStart(5) + ' Hz, ' + f1(s.l.dBA - e) + ' dB par rapport au moteur');
    ok(g('Nez') > g('Capot') + 1 && g('Embarquée') > g('Poursuite proche') + 4 && g('Capot') > g('Poursuite proche') + 2 && g('Poursuite proche') > g('Poursuite loin') + 1, 'plus fort au nez et sur la voiture que derrière elle');
    ok(g('Cockpit fermé') < g('Cockpit ouvert') - 6 && S['Cockpit fermé'].l.cen < S['Cockpit ouvert'].l.cen * 0.7, 'étouffé dans une voiture fermée (' + f1(g('Cockpit fermé') - g('Cockpit ouvert')) + ' dB, et plus sourd)');
    ok(g('nez 25 m/s') < g('nez 50 m/s') - 5 && g('nez 50 m/s') < g('nez 85 m/s') - 5 && g('à l\'arrêt') < g('nez 25 m/s') - 10, 'il grossit avec la vitesse, et se tait à l\'arrêt'); ok(g('vent de face') > g('Nez') + 1.2 && g('vent de dos') < g('Nez') - 1.2, 'vent de face plus fort, vent de dos plus faible');
    ok(g('aspiration') < g('Nez') - 3, 'plus faible dans l\'aspiration (' + f1(g('aspiration') - g('Nez')) + ' dB)'); ok(g('réglage à 0') < g('à l\'arrêt') + 1 && Math.abs(g('réglage à 50') - g('Nez') + 6) < 1.5, 'le réglage le coupe, ou le baisse de moitié'); ok(Math.abs(g('qualifications') - g('Nez')) < 1.5, 'il s\'entend aussi en qualifications');
    ok(Math.abs(S['vent de côté'].l.dBA - S['vent de côté'].r.dBA) > 1.5 && Math.abs(S.Nez.l.dBA - S.Nez.r.dBA) < 1, 'il arrive un peu du côté d\'où il souffle'); ok(out.G.S.slice(1, 12).every((s) => s.l.dBA < e - 3), 'jamais plus fort que le moteur');
  }
  if (out.C) {
    const c = out.C, st = 12 * Math.log2(c.before.f / c.after.f); console.log('\nC. adversaires');
    ok(Math.abs(c.L - c.R) > 5 && c.L > c.R, 'la voiture qui double par la gauche s\'entend à gauche (' + f1(c.L - c.R) + ' dB)');
    ok(st > 1.2 && st < 3, 'sa note baisse quand elle passe : ' + f1(st) + ' demi-tons (' + Math.round(c.before.f) + ' → ' + Math.round(c.after.f) + ' Hz ; 2,0 attendus à 20 m/s d\'écart)');
    ok(c.L > c.far + 8, 'elle s\'entend approcher (+' + f1(c.L - c.far) + ' dB de 45 m à 0)');
    ok(c.four > 2.5, 'quatre voitures autour s\'entendent toutes (+' + f1(c.four) + ' dB par rapport à une seule)');
  }
  if (out.D) {
    const d = out.D; console.log('\nD. tout à la fois (20 voitures, pluie, dérapage, chocs, foule)');
    ok(!d.clip, 'aucune saturation (' + d.clip + ' échantillon(s) au-delà de la limite, crête ' + f1(d.pk * 100) + ' %)');
    if (L.lente) console.log('NON JUGÉ : coût du son, ' + f1(d.ms / d.sec / 10) + ' % d\'un cœur (machine trop lente ; jugé sous 25 % ici)');
    else ok(d.ms < d.sec * 1000 * 0.25, 'coût : ' + f1(d.ms / d.sec / 10) + ' % d\'un cœur, réglages de chaque image compris (' + d.nodes + ' nœuds audio)');
  }
  if (out.E) {
    const K = out.E.K; console.log('\nE. boîte'); console.log('  ' + K.map((k) => k.k + ' ' + k.n).join(' · '));
    ok(new Set(K.map((k) => k.n)).size > 3 && K.find((k) => k.k === 'f1').n === 8 && K.find((k) => k.k === 'kart').n === 6, 'chaque catégorie a son nombre de rapports (Grand Prix 8, kart à boîte 6)');
    ok(K.every((k) => !k.flap && k.up > 0.94 && k.down < 0.97), 'la boîte automatique monte à plein régime et rétrograde sans surrégime ni hésitation');
    ok(K.every((k) => k.lost < 0.5), 'en manuel, monter tous les rapports coûte moins de 0,5 s de coupure partout (le plus : ' + f1(Math.max(...K.map((k) => k.lost)) * 100) + ' centièmes)');
  }
  if (out.F) {
    console.log('\nF. en vrai'); for (const r of out.F.R) console.log('  ' + r.n.padEnd(16) + ' course ' + f1(r.course) + ' dB · télévision ' + f1(r.tele) + ' · replay ' + f1(r.replay) + ' · ralenti ' + f1(r.ralenti) + ' · replay arrêté ' + f1(r.arret) + ' · garage ' + f1(r.garage) + ' · pause : ' + r.pause);
    ok(out.F.R.every((r) => r.course > -45 && r.tele > -52), 'la course s\'entend, au volant comme à la télévision'); ok(out.F.R.every((r) => r.replay > -52 && r.ralenti > -55 && r.arret < r.replay - 6), 'le replay et le ralenti ont le son, l\'arrêt sur image se tait');
    ok(out.F.R.every((r) => r.vent4 > 3 && r.vent2 === 0), 'replay : le vent s\'entend de la caméra embarquée, pas du bord de la piste (' + out.F.R.map((r) => f1(r.vent4)).join(' · ') + ' m/s)');
    ok(out.F.R.every((r) => r.garage > -45), 'le moteur s\'écoute au garage'); ok(out.F.R.every((r) => r.pause === 'suspended'), 'en pause, plus aucun son');
  }
  console.log('\n' + (fails ? fails + ' échec(s)' : 'TOUT PASSE')); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

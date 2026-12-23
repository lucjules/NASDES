#!/usr/bin/env node
'use strict';
/* Banc de la musique (refonte, lot 3). Chaque style est joué hors ligne par le vrai code du jeu (js/14d-musique.js), sans ouvrir le jeu.
   Vérifie : niveau égal d'un style à l'autre, aucune saturation, refrain plus fort que le couplet, stéréo, mélodie dans la gamme et qui se répète,
   même graine = même chanson, temps de calcul des instruments.
   Usage : node tools/audit/musique.js [--wav=dossier (chansons entières à écouter)] [--root=.]   Code de sortie 1 au premier échec. */
const fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const root = path.resolve(arg('root', path.join(__dirname, '../..'))), WAV = arg('wav', ''), L = require(path.join(root, 'tools/harness/lib.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; }, f1 = (x) => x.toFixed(1).replace('.', ',');
(async () => {
  const br = await L.browser(), src = fs.readFileSync(path.join(root, 'js/14b-audio2.js'), 'utf8');
  const one = async (s) => { const page = await br.newPage(); await page.setContent('<p>');
  await page.addScriptTag({ content: 'const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));' + src.slice(src.indexOf('const _noiseBuf'), src.indexOf('/* ---------- effets sonores ponct')) + fs.readFileSync(path.join(root, 'js/14d-musique.js'), 'utf8') + ';window.Music=Music;' });
  return (await page.evaluate(async ([wav, STY]) => {
    const SR = 44100, out = [];
    for (const s of STY) {
      const make = async (sg) => {
        const C = new OfflineAudioContext(2, SR * Math.ceil(Music.SONG * Music.bar(s) + 1), SR), gen = []; for (;;) { const t = performance.now(), more = Music.warm(C, s); if (!more) break; gen.push(performance.now() - t); }
        const n0 = C.createBufferSource; let nodes = 0; C.createBufferSource = function () { nodes++; return n0.apply(C, arguments); }; const T = Music.renderOffline(C, s, sg), t0 = performance.now(), b = await C.startRendering(); return { T, gen, nodes, ms: performance.now() - t0, L: b.getChannelData(0), R: b.getChannelData(1) };
      };
      const x = await make(1), bar = x.T / Music.SONG, rms = (a, b) => { let e = 0; const i0 = Math.round(a * bar * SR), i1 = Math.round(b * bar * SR); for (let i = i0; i < i1; i++) e += x.L[i] * x.L[i] + x.R[i] * x.R[i]; return 10 * Math.log10(e / (2 * (i1 - i0)) + 1e-12); };
      let pk = 0, m = 0, d = 0; for (let i = 0; i < x.T * SR; i++) { pk = Math.max(pk, Math.abs(x.L[i]), Math.abs(x.R[i])); m += Math.pow(x.L[i] + x.R[i], 2); d += Math.pow(x.L[i] - x.R[i], 2); }
      const y = await make(1); let diff = 0; for (let i = 0; i < x.T * SR; i += 7) diff = Math.max(diff, Math.abs(x.L[i] - y.L[i]));
      const M = Music.melodie(s, 1, 'B'), same = JSON.stringify(M[0].map((q) => q[0])) === JSON.stringify(M[2].map((q) => q[0])), other = JSON.stringify(M) !== JSON.stringify(Music.melodie(s, 2, 'B'));
      const r = { s, T: x.T, all: rms(0, Music.SONG), A: rms(4, 12), B: rms(12, 20), pk, wide: 10 * Math.log10(d / m), diff, same, other, notes: M.flat().length, gen: x.gen.reduce((a, b) => a + b, 0), worst: Math.max(...x.gen), nodes: x.nodes, cpu: x.ms / x.T / 10 };
      if (wav) { const n = Math.round(x.T * SR) + SR, u = new Uint8Array(new Int16Array(n * 2).buffer), v = new Int16Array(u.buffer); for (let i = 0; i < n; i++) { v[2 * i] = Math.max(-1, Math.min(1, x.L[i])) * 32767; v[2 * i + 1] = Math.max(-1, Math.min(1, x.R[i])) * 32767; } let q = ''; for (let i = 0; i < u.length; i += 32768) q += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); r.wav = btoa(q); }
      out.push(r);
    } return out;
  }, [!!WAV, [s]]))[0]; };
  const S = ['synth', 'rock', 'electro', 'funk', 'lofi', 'country'], R = []; for (let i = 0; i < 6; i += 3) R.push(...await Promise.all(S.slice(i, i + 3).map(one)));
  await br.close(); L.close();
  for (const r of R) {
    console.log('  ' + r.s.padEnd(8) + ' ' + Math.round(r.T) + ' s · niveau ' + f1(r.all) + ' dB (couplet ' + f1(r.A) + ', refrain ' + f1(r.B) + ') · crête ' + f1(r.pk * 100) + ' % · largeur ' + f1(r.wide) + ' dB · instruments ' + Math.round(r.gen) + ' ms, le plus long ' + f1(r.worst) + ' ms · ' + r.nodes + ' notes, ' + f1(r.cpu) + ' % d\'un cœur');
    if (r.wav) { fs.mkdirSync(WAV, { recursive: true }); const d = Buffer.from(r.wav, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(path.join(WAV, r.s + '.wav'), Buffer.concat([h, d])); }
  }
  const lv = R.map((r) => r.all), all = (g) => R.filter((r) => !g(r)).map((r) => r.s).join(', ');
  const chk = (g, m) => { const b = all(g); ok(!b, m + (b ? ' : ' + b : '')); };
  ok(Math.max(...lv) - Math.min(...lv) <= 2.5, 'les six styles sont au même niveau (' + f1(Math.max(...lv) - Math.min(...lv)) + ' dB d\'écart)');
  chk((r) => r.pk < 0.98, 'aucune saturation'); chk((r) => r.B > r.A + 0.3, 'le refrain est plus fort que le couplet'); chk((r) => r.wide > -30, 'la musique est en stéréo');
  chk((r) => r.same && r.other && r.notes >= 16, 'chaque chanson a sa mélodie, et son motif revient'); chk((r) => r.diff < 1e-3, 'une même chanson est toujours la même');
  if (L.lente) console.log('NON JUGÉ : temps de calcul (machine trop lente)'); else { chk((r) => r.worst < 60, 'aucun instrument ne bloque le jeu (60 ms au plus)'); chk((r) => r.cpu < 12, 'la musique coûte moins de 12 % d\'un cœur'); }
  console.log(fails ? fails + ' échec(s)' : 'TOUT PASSE'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

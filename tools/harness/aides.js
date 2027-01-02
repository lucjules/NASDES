#!/usr/bin/env node
'use strict';
/* Aides à la conduite (docs/AIDES.md) : chacune agit seule. ABS et antipatinage : distance de freinage, cap, patinage ; aides à la direction et au
   freinage séparées ; trajectoire au sol sur la ligne, avec les bonnes couleurs ; anciennes sauvegardes.   Usage : node tools/harness/aides.js [--shots=dossier] */
const L = require('./lib.js');
const fails = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + m); if (!c) fails.push(m); };
const save = (o) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, qv: 4, qualy: 0, tvintro: 0, lang: 1 }, o), meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) });
(async () => {
  const br = await L.browser(), { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: save({ assist: 2, rline: 0 }), defauts: true, viewport: { width: 640, height: 360 } });
  const r = await page.evaluate(() => {
    const G = NASDES.Game, o = { mig: [G.profile.opt.assist, G.profile.opt.brakeA, G.profile.opt.abs, G.profile.opt.tc, G.profile.opt.rline] }, h = 1 / 120;
    const go = (d) => { G.raceDiscId = d; G.trackOverride = DISC[d].tracks[0]; G.startRace(4); G.race.state = 'green'; Weather.wet = 0; return G.player; };
    const put = (c, v) => { const f = Track.frame(20, {}); c.place(20, 0); c.vx = Math.sin(f.th) * v; c.vz = Math.cos(f.th) * v; c.vf = v; c.vl = 0; c.w = 0; c.aLat = 0; c.spinK = 0; c.hold = false; c.gear = 3; c.draft = 0; c.tire = 0; };
    const stop = (c, v, brk, st) => { put(c, v); c.thr = 0; let d = 0, th = c.th, tmax = 0; for (let i = 0; i < 1500 && c.vf > 1; i++) { c.brk = brk; c.steer = st || 0; d += c.vf * h; stepCar(c, h); if (i === 40) tmax = Math.abs(normAngle(c.th - th)); } return [d, tmax, c.tire]; };
    const launch = (c, thr, dose) => { put(c, 0.5); c.brk = 0; c.steer = 0; let s = 0; for (let i = 0; i < 360; i++) { thr = dose ? clamp(thr + (c.spinK > 0.04 ? -1.5 : 1.2) * h, 0.4, 1) : thr; c.thr = thr; stepCar(c, h); s = Math.max(s, c.spinK || 0); } return [c.vf, s]; };
    o.d = {};
    for (const d of ['gp', 'gt', 'stock', 'kart', 'indy', 'dirt', 'rx']) {
      const c = go(d), v = c.P.vMax * 0.6, q = o.d[d] = {}; c.esp = 0; c.absOff = false; c.tcOff = 0; q.abs = stop(c, v, 1); q.absT = stop(c, v, 1, 0.5); q.tc = launch(c, 1);
      c.absOff = true; q.no = stop(c, v, 1); q.noT = stop(c, v, 1, 0.5); q.fin = stop(c, v, 0.85); c.absOff = false; c.tcOff = 2; q.pat = launch(c, 1); q.dose = launch(c, 0.75, true); c.tcOff = 1; q.moy = launch(c, 1); c.tcOff = 2; q.brake2 = stop(c, v, 1)[0]; c.tcOff = 0;
    }
    /* direction et freinage : l'un sans l'autre */
    const c = go('gp'), out = {}; let s = 20; for (let k = 0; k < Track.total; k += 10) if (Line.radiusAt(k, 0, true) < 90) { s = Math.max(20, k - 40); break; }
    const f = Track.frame(s, {}); c.place(s, 1); c.vf = 85; c.vx = Math.sin(f.th + 0.04) * 85; c.vz = Math.cos(f.th + 0.04) * 85; c.th = f.th + 0.04; c.vl = 0; c.esp = 0; Track.project(c.x, c.z, c.pj, s); c.surface = 0;
    const ask = (a, b) => { Assist.level = a; Assist.brake = b; Assist.reset(); Assist.apply(c, { steer: 0, thr: 1, brk: 0 }, 1 / 60, out); return [Math.abs(out.steer) > 0.02, out.thr < 0.5, out.brk > 0.1]; };
    o.sep = { rien: ask(0, 0), dir: ask(2, 0), frein: ask(0, 2), leger: ask(0, 1) }; G.applyOptions();
    /* trajectoire : posée sur la ligne et sur la piste ; rouge avant un virage lent pris à fond, verte quand on roule doucement */
    const see = (v, m) => { G.profile.opt.rline = m; c.vf = v; LigneSol.update(G); const M = LigneSol.mesh; if (!M || !M.visible) return null; const P = M.geometry.attributes.position.array, C = M.geometry.attributes.aCol.array; let off = 0, red = 0, n = 0; const pj = {}; for (let i = 0; i < P.length / 12; i++) { const x = (P[i * 12] + P[i * 12 + 3]) / 2, z = (P[i * 12 + 2] + P[i * 12 + 5]) / 2; Track.project(x, z, pj, s); off = Math.max(off, Math.abs(pj.lat - Line.latAt(pj.s))); if (C[i * 16 + 3] > 0.1) { n++; if (C[i * 16] > 0.9 && C[i * 16 + 1] < 0.45) red++; } } return { off: +off.toFixed(2), red, n }; };
    c.pj.s = s; o.line = { vite: see(90, 2), lent: see(12, 2), virages: see(90, 1), non: see(90, 0) }; return o;
  });
  ok(r.mig.join() === '2,2,1,2,0', 'ancienne sauvegarde (aide forte) : freinage repris, ABS et antipatinage actifs [' + r.mig + ']');
  for (const d in r.d) {
    const q = r.d[d], x = (a) => a.map((k) => +k.toFixed(2)).join('/');
    if (d === 'dirt' || d === 'rx') { ok(Math.abs(q.no[0] - q.abs[0]) < 0.01 && Math.abs(q.pat[0] - q.tc[0]) < 0.01, d + ' : ABS et antipatinage sans effet ' + x([q.no[0], q.abs[0], q.pat[0], q.tc[0]])); continue; }
    ok(q.no[0] > q.abs[0] * 1.08 && q.noT[1] < q.absT[1] * 0.75 && q.no[2] > q.abs[2] * 1.5 && q.fin[0] < q.abs[0] && q.fin[0] > q.abs[0] * 0.94, d + ' : sans ABS, à fond on freine plus long et on tourne moins, bien dosé un peu plus court · abs ' + x(q.abs) + ' sans ' + x(q.no) + ' dosé ' + x(q.fin) + ' cap ' + x([q.absT[1], q.noT[1]]));
    ok(q.pat[1] > 0.15 && q.pat[0] < q.tc[0] && q.moy[1] < q.pat[1] * 0.5 && q.dose[1] < 0.2 && q.dose[0] > q.pat[0] && q.tc[1] === 0 && Math.abs(q.brake2 - q.abs[0]) < 0.01, d + ' : sans antipatinage, les roues patinent à fond, moins en dosant, et on relance mieux ; le freinage n\'y change rien · ' + x(q.tc) + ' sans ' + x(q.pat) + ' moyen ' + x(q.moy) + ' dosé ' + x(q.dose));
  }
  ok(JSON.stringify(r.sep) === JSON.stringify({ rien: [false, false, false], dir: [true, false, false], frein: [false, true, true], leger: [false, true, false] }), 'direction et freinage se règlent séparément ' + JSON.stringify(r.sep));
  const l = r.line; ok(l.vite && l.vite.off < 0.25 && l.vite.red >= 5 && l.lent.red === 0 && l.virages.n <= l.vite.n && l.non === null, 'trajectoire au sol ' + JSON.stringify(l));
  ok(!errs.length, 'aucune erreur ' + errs.slice(0, 3).join(' | ')); console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT PASSE'); await br.close(); process.exit(fails.length ? 1 : 0);
})();

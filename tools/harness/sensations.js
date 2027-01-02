#!/usr/bin/env node
'use strict';
/* Sensations de conduite (grande refonte 1.1, docs/CONDUITE.md) : flaques, pluie annoncée et qui cache la vue, ressorts de la caisse, vitesse ressentie,
   ordre des vues, flashbacks, boîte manuelle proposée. Usage : node tools/harness/sensations.js */
const L = require('./lib.js'); let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'OK     ' : 'ÉCHEC  ') + t); };
(async () => {
  const br = await L.browser(), { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 4 }, meta: { tuto: 1 } }) } });
  const A = await page.evaluate(() => {
    const G = NASDES.Game, out = [], eau = (w) => { Weather.wet = w; Weather.rain = w; Weather.dry = 0; };
    const go = (d, t) => { G.raceDiscId = d; G.trackOverride = t; G.startRace(3); G.update(1 / 60); };
    for (const [d, t] of [['gt', 'riviera'], ['gp', 'vallong'], ['gt', 'col'], ['stock', 'inter'], ['sprint', 'dirt']]) {
      go(d, t); eau(1); G.trackStateStep(1 / 60); let n = 0, m = 0, sur = 0; for (let s = 0; s < Track.total; s += 2) for (let l = 0.25 - Track.HW; l < Track.HW; l += 0.5) { n++; if (TrackState.flaqueAt(s, l) > 0.3) { m++; if (Math.abs(Line.kapAt(s)) > 1 / 120 && Math.abs(l - Line.latAt(s)) < 1) sur++; } }
      eau(0); out.push({ d, t, part: 100 * m / n, sur: 100 * sur / Math.max(1, m), sec: TrackState.flaqueAt(60, 0) });
    }
    go('gt', 'riviera'); eau(1); G.trackStateStep(1 / 60); const c = G.player; c.ai = null; let b = [0, 0, 0]; for (let s = 0; s < Track.total; s += 2) for (let l = -4; l < 4; l += 0.5) { const q = TrackState.flaqueAt(s, l); if (q > b[0]) b = [q, s, l]; }
    const g = (comp, v, s, l) => { c.comp = comp; c.place(s, l); c.vf = v; return carPerf(c, {}).grip; }, sec = (() => { for (let s = b[1] + 20; ; s += 2) if (!TrackState.flaqueAt(s, b[2]) && !TrackState.flaqueAt(s + 2, b[2])) return s; })();
    const k = (comp, v) => g(comp, v, b[1], b[2]) / g(comp, v, sec, b[2]); const eff = { slick: k(1, 55), pluie: k(3, 55), lent: k(1, 15) }; eau(0); return { out, eff };
  });
  for (const r of A.out) ok(r.d === 'sprint' ? r.part === 0 : r.part > (r.d === 'stock' ? 0 : 1.5) && r.part < 9 && r.sur < 12, 'flaques · ' + r.t + ' : ' + r.part.toFixed(1) + ' % de la piste, ' + r.sur.toFixed(0) + ' % sur la ligne en virage'); ok(A.out.every((r) => !r.sec), 'piste sèche : plus de flaque');
  ok(A.eff.slick < 0.65 && A.eff.pluie > 0.72 && A.eff.pluie < 0.95 && A.eff.lent > 0.9, 'dans une flaque à 200 km/h, il reste ' + Math.round(100 * A.eff.slick) + ' % d\'adhérence en slicks, ' + Math.round(100 * A.eff.pluie) + ' % en pneus pluie ; à 55 km/h, ' + Math.round(100 * A.eff.lent) + ' %');
  const B = await page.evaluate(() => { const rng = mulberry32(5), r = { pluie: 0, tue: 0 }; for (let i = 0; i < 400; i++) { const P = Weather.make({ rainP: 0.5 }, 1, rng, 'day'), f = Weather.fc(); if (P.rainAt >= 0) { r.pluie++; if (!(f.rainAt >= 0)) r.tue++; } } Weather.make(null, 0, rng, 'day'); return r; });
  ok(B.pluie > 100 && !B.tue, 'météo variable : ' + B.pluie + ' averses, toutes annoncées');
  const C = await page.evaluate(() => {
    const G = NASDES.Game, r = { order: ChaseCam.ORDER.slice(0, 5).join(), flash: NASDES.Save ? 0 : 0 }; r.flash = Save.optDefaults ? Save.optDefaults().flash : null;
    const go = (d, t) => { G.raceDiscId = d; G.trackOverride = t; G.startRace(3); G.update(1 / 60); for (const c of G.cars) if (c !== G.player) c.gone = true; G.race.state = 'green'; }, bal = {}, fov = {};
    for (const [d, t] of [['kart', 'kart2'], ['gp', 'riviera'], ['derby', NASDES.DISC.derby.tracks[0]]]) {
      go(d, t); const c = G.player; c.place(40, 0); c.visInit = false; c.aLat = c.aLong = 0; c.impact = 0; syncCar(c, 1 / 60, null); c.aLat = 8; let mx = 0; for (let i = 0; i < 90; i++) { c.pj.s = 40; syncCar(c, 1 / 60, null); mx = Math.max(mx, Math.abs(c.dr)); } bal[d] = [mx, Math.abs(c.dr)];
      const cam = G.camera; ChaseCam.mode = 0; const f = (k) => { const fr = Track.frame(c.pj.s, {}), v = c.P.vMax * k; c.vx = Math.sin(fr.th) * v; c.vz = Math.cos(fr.th) * v; for (let i = 0; i < 90; i++) ChaseCam.update(c, 1 / 30, cam); return cam.fov; }; fov[d] = [f(0), f(1)];
    }
    go('gt', 'riviera'); G.applyScene('day'); const far = (w) => { Weather.rain = Weather.wet = w; G.weatherLook(0.1); return G.scene.fog.far; }; r.sec = far(0); r.pluie = far(1); far(0);
    return Object.assign(r, { bal, fov });
  });
  ok(C.order === '0,1,4,3,5', 'touche Caméra : proche, loin, nez, cockpit, embarquée'); ok(C.flash == null || C.flash === 2, 'nouveau joueur : trois flashbacks');
  for (const d in C.bal) ok(C.bal[d][0] > C.bal[d][1] * 1.01 && C.bal[d][0] < C.bal[d][1] * 1.4, 'caisse · ' + d + ' : penche de ' + (C.bal[d][1] * 57.3).toFixed(1) + '°, dépasse à ' + (C.bal[d][0] * 57.3).toFixed(1) + '° puis revient');
  for (const d in C.fov) ok(C.fov[d][1] - C.fov[d][0] > 6, 'vitesse ressentie · ' + d + ' : champ de vision de ' + C.fov[d][0].toFixed(0) + ' à ' + C.fov[d][1].toFixed(0) + '°');
  ok(C.pluie < 700 && C.sec > 1500, 'forte pluie : on voit à ' + Math.round(C.pluie) + ' m, ' + Math.round(C.sec) + ' m par temps sec');
  ok(!errs.length, 'aucune erreur de page ' + errs.slice(0, 2).join(' | ')); console.log(bad ? bad + ' échec(s)' : 'Tout est bon'); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

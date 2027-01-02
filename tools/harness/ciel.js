#!/usr/bin/env node
'use strict';
/* Banc du ciel (docs/CIEL.md) : la pluie arrive parfois, pendant la course, et toujours annoncée ; l'heure avance dans toutes les longues courses.
   Usage : node tools/harness/ciel.js */
const L = require('./lib.js');
(async () => {
  const br = await L.browser(); let bad = 0; const dit = (ok, s) => { if (!ok) bad++; console.log((ok ? 'OK     ' : 'ÉCHEC  ') + s); };
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1');
  const a = await page.evaluate(() => {
    const o = {}; for (const dur of [150, 300, 1800]) { const c = { mouille: 0, course: 0, oubli: 0, tard: 0 }; for (let i = 0; i < 400; i++) { const P = Weather.make(null, 1, mulberry32(i), 'day', dur); if (P.rainAt === 0) c.mouille++; else if (P.rainAt > 0) { c.course++; if (!(Weather.fc().rainAt > 0)) c.oubli++; if (P.rainAt > dur * 0.65) c.tard++; } } o[dur] = c; }
    const S = ['dawn', 'day', 'hot', 'golden', 'dusk', 'grey', 'night'], n = (d, h) => S.map((s) => (skyPath(s, d, h) || []).length).join('');
    return { o, h: [n(120, 1), n(300, 1), n(700, 1), n(3600, 1), n(3600, 0), n(120, 2)].join(' ') };
  });
  for (const d in a.o) { const c = a.o[d]; dit(c.course > 60 && c.course < 140 && !c.oubli && !c.tard, 'course de ' + d + ' s, météo variable, 400 tirages : pluie en course ' + c.course + ', départ mouillé ' + c.mouille + ', oubliées ' + c.oubli + ', trop tard ' + c.tard); }
  dit(a.h === '0000000 2222222 3333333 3443333 0000000 3333333', 'étapes du ciel (2, 5, 12, 60 min ; jamais ; toujours) : ' + a.h);
  const r = await page.evaluate(() => {
    const G = Game, T0 = G.toast, dits = []; G.toast = function (t, d) { dits.push([G.time - G.race.greenTime, t]); return T0.call(G, t, d); };
    G.raceDiscId = 'gt'; G.trackOverride = 'road'; G.startRace(2); Object.assign(Weather.plan, { rainAt: 70, rainEnd: 110, peak: 0.8 }); AI.make(G.player, G.rng, 0, false);
    const a = (c, d) => { if (!c.ai) AI.make(c, G.rng, 0, false); return AI.control(c, d, G); }; G.player.ctrl = a; G.playerCtrl = a; G.race.laps = 6; let gris = 0, pluie = 0; const el0 = G.look.el;
    for (let i = 0; i < 170 * 60; i++) { G.update(1 / 60); const t = G.time - (G.race.wxT0 || 0); if (G.race.state === 'green' && t < 69) gris = Math.max(gris, Weather.nuage); if (!pluie && Weather.rain > 0.1) pluie = t; }
    G.toast = T0; const d = dits.filter((x) => /pluie arrive/i.test(x[1])); return { n: d.length, txt: d[0] && d[0][1], gris, pluie, el0, el1: G.look.el, p: Amb.progress(G) };
  });
  dit(r.n === 1 && r.gris > 0.3 && r.pluie > 69, 'averse annoncée une fois (« ' + r.txt + ' »), nuages avant les gouttes (' + r.gris.toFixed(2) + '), pluie à ' + r.pluie.toFixed(0) + ' s');
  dit(r.p > 0.3 && Math.abs(r.el1 - r.el0) > 5, 'le soleil se déplace pendant la course : ' + r.el0 + '° puis ' + r.el1.toFixed(0) + '°');
  const s = await page.evaluate(() => { const q = (x) => Save.sanQCfg(Object.assign(Save.QUICK_DEF(), x)); return [q({ heure: 0 }).heure, q({ heure: 2 }).heure, q({ heure: 7 }).heure, q({}).weather, q({ weather: 0 }).weather].map(String).join(' '); });
  dit(s === '0 2 undefined 1 0', 'réglages gardés (' + s + ')');
  dit(!errs.length, 'aucune erreur de page ' + errs.slice(0, 3).join(' | ')); console.log(bad ? bad + ' ÉCHEC(S)' : 'TOUT PASSE'); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

'use strict';
/* Banc « sur la piste » du Grand Prix (docs/EPOQUES.md, partie Pneus et batterie) :
   A. herbe : les pneus se salissent, l'adhérence baisse, puis revient en quelques centaines de mètres ; un arrêt les remet à neuf ;
   B. glissade : la gomme brûle puis refroidit ; rien sur la terre battue ;
   C. touche boost en hybride : allume et éteint la batterie, s'arrête seule quand elle est vide, laisse la place à l'aileron mobile et au bouton de dépassement ;
   D. adversaires : ils s'en servent pour attaquer, pour se défendre et au dernier tour, sans la vider.
   Usage : node tools/harness/piste-gp.js   Code de sortie 1 au premier écart. */
const L = require('./lib.js');
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'OK     ' : 'ÉCHEC  ') + t + (x == null ? '' : ' : ' + JSON.stringify(x))); };
(async () => {
  const br = await L.browser(), { page, errs } = await L.open(br, 'menu=0', { init: L.CLOCK });
  await page.evaluate(() => { window.go = (cat, track, era, laps) => { const G = Game, q = Save.quick.last; delete q.era; Object.assign(q, { cat, track, field: 10, laps: laps || 0, phys: 0, skill: 70, rules: 'simple', weather: 0 }); if (era) q.era = era; G.endSpecial(); G.setMode('quick'); G.trackOverride = null; G.raceDiscId = null; G.startRace(7); };
    window.run = (s, f) => { for (let i = 0; i < s * 60; i++) { Game.update(1 / 60); if (f && f() === false) break; } };
    window.grip = (c) => { const k = [c.gd, c.sf]; const a = carPerf(c).grip; c.gd = c.sf = 0; const b = carPerf(c).grip; [c.gd, c.sf] = k; return a / b; }; });
  const a = await page.evaluate(() => { go('gp', 'vallon', '', 0); const c = Game.cars.find((x) => x.ai && !x.absent), h = 1 / 120; const mk = () => { c.place(100, 0); c.hold = false; c.th = Track.frame(100, {}).th; c.vx = Math.sin(c.th) * 40; c.vz = Math.cos(c.th) * 40; };
    const step = (n, lat) => { for (let i = 0; i < n; i++) { if (lat != null) { const s = c.pj.s, v = 40; c.place(s, lat); c.vx = Math.sin(c.th) * v; c.vz = Math.cos(c.th) * v; } c.thr = 0.5; c.brk = 0; c.steer = 0; stepCar(c, h); } };
    mk(); c.gd = c.sf = 0; let out = 0; for (let x = Track.HW; x < Track.HW + 14; x += 0.5) if (Track.surfaceAt(x) >= 2) { out = x + 1; break; }
    step(120, -out); const g1 = c.gd, k1 = grip(c); mk(); let d = 0; c.gd = g1; while (c.gd > 0 && d < 3000) { step(1, 0); d += 40 * h; }
    c.sf = 0; c.sf = 0.8; c.gd = 0; const k2 = grip(c); let t = 0; while (c.sf > 0.1 && t < 60) { step(1, 0); t += h; } return { g1, k1, d: Math.round(d), k2, t: +t.toFixed(1), out }; });
  ok(a.g1 > 0.5 && a.k1 < 0.96 && a.k1 > 0.85, 'A. une seconde dans l\'herbe salit les pneus', a); ok(a.d > 100 && a.d < 500, 'A. ils se nettoient en roulant (m)', a.d);
  ok(a.k2 < 0.98 && a.t > 3 && a.t < 15, 'B. la gomme brûlée refroidit (s)', a.t);
  const b = await page.evaluate(() => { const r = {}; go('gp', 'vallon', '', 0); const p = Game.player; run(20, () => Game.race.state !== 'green'); p.drsOk = false; p.drs = false; p.ers = 80; const t = document.getElementById('drsTag'); Game.boost(); r.on = p.ersMode; run(0.1); r.tag = t.textContent + '|' + t.className; Game.boost(); r.off = p.ersMode;
    Game.boost(); p.ers = 9; run(0.1); r.empty = p.ersMode; p.ers = 15; Game.boost(); r.low = p.ersMode; p.ers = 80; p.drsOk = true; Game.boost(); r.drs = [p.ersMode, p.drsArm]; r.key = Game.battKey(p);
    go('gp', 'vallon', 'gp26', 0); run(20, () => Game.race.state !== 'green'); Game.boost(); r.b26 = Game.player.ersMode; Game.boost(); Game.player.lapNo = 3; Game.player.p2pLeft = 7; Game.boost(); r.p26 = [Game.player.ersMode, Game.player.p2pT > 0];
    go('gp', 'vallon', 'gp60', 0); run(20, () => Game.race.state !== 'green'); Game.boost(); r.n60 = [Game.player.ers, t.hidden]; return r; });
  ok(b.on === 2 && b.off === 1 && b.empty === 1 && b.low === 1 && /^BOOST\|on/.test(b.tag), 'C. la touche allume et éteint la batterie', b);
  ok(b.drs[0] !== 2 && b.drs[1] && !b.key && b.b26 === 2 && b.p26[0] === 1 && b.p26[1] && b.n60[0] == null, 'C. aileron et dépassement passent d\'abord ; rien dans les années 60');
  const d = await page.evaluate(() => { go('gp', 'vallon', '', 2); const G = Game, R = G.race; R.laps = 3; const n = { att: 0, def: 0, last: 0, tot: 0, mean: 0, gd: 0 }; run(150, () => { if (R.state !== 'green') return; for (const c of G.cars) { if (!c.ai || c.absent || c.gone) continue; n.tot++; n.mean += c.ers; if (c.gd > 0.3) n.gd++; if (c.ersMode === 2) { if (c._ahead) n.att++; else if (c.ai.press > 0.6) n.def++; if (c.lapNo >= R.laps) n.last++; } } });
    return { att: n.att / n.tot, def: n.def / n.tot, last: n.last / n.tot, mean: Math.round(n.mean / n.tot), gd: +(n.gd / n.tot).toFixed(3), fin: G.cars.filter((c) => c.finished).length }; });
  ok(d.att > 0.01 && d.last > 0.01 && d.mean > 20 && d.gd < 0.05, 'D. les adversaires gèrent leur batterie', d);
  const e = await page.evaluate(() => { go('late', CATEGORIES.find((c) => c.id === 'late') ? DISC.late.tracks[0] : 'short', '', 0); const dirt = Track.dirt; go('sprint', DISC.sprint.tracks[0], '', 0); run(25); return { dirt: Track.dirt, max: Math.max(...Game.cars.map((c) => Math.max(c.gd || 0, c.sf || 0))) }; });
  ok(e.dirt && !e.max, 'B. rien sur la terre battue', e);
  ok(!errs.length, 'aucune erreur de page', errs.length ? errs.slice(0, 4) : null);
  await br.close(); L.close(); console.log(bad ? bad + ' écart(s)' : 'Tout est bon'); process.exit(bad ? 1 : 0);
})();

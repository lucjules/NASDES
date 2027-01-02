'use strict';
/* Banc de la direction de course en Grand Prix (js/15zzzj-direction.js).
   A. Drapeau rouge : panneau, ordre gardé, tours gardés, pneus choisis, nouveau départ aux feux, temps de course continu, arrivée.
   B. Voiture virtuelle en Réaliste : écart positif au pas, pénalité si on ne ralentit pas ; en Facile, vitesse limitée.
   C. Enquête : décision retardée, jugée sur la ligne à l'arrivée.
   D. Époques : pénalités, limites, radio et voiture de sécurité de chaque époque.
   Usage : node tools/harness/direction-gp.js [--skip=A,B,C,D] */
const L = require('./lib.js');
const SKIP = ((process.argv.find((x) => x.startsWith('--skip=')) || '').slice(7)).split(',');
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, qualy: 0, msgs: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) };
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails++; };
const start = (p, era, phys) => p.evaluate(([era, phys]) => { const G = NASDES.Game; G.setMode('quick'); Save.quick.last.era = era; G.profile.opt.phys = phys; G.raceDiscId = 'gp'; G.trackOverride = 'vallong'; G.startRace(5); setPhysMode(phys); G.noPen = false; G.noCautions = false; }, [era, phys]);
(async () => {
  const br = await L.browser(), page = async (fn) => { const o = await L.open(br, 'menu=0&fixedres=1&seed=1', { viewport: { width: 960, height: 540 }, storage: SAVE }); try { await fn(o.page); } catch (e) { ok(false, e.message); } ok(!o.errs.length, 'aucune erreur de page ' + o.errs.slice(0, 2).join(' | ')); await o.ctx.close(); };
  const sim = (p, s, auto) => L.sim(p, s, { drawEvery: 0, auto: auto !== false });
  const jobs = [];
  if (!SKIP.includes('A')) jobs.push(page(async (p) => {
    await start(p, 'gp22', 0); await sim(p, 60);
    const a = await p.evaluate(() => { const G = NASDES.Game; G.order[20].out = true; G.redFlag(); return { t: G.time - G.race.greenTime, lap: G.order[0].lapNo }; }); await sim(p, 5.5);
    const b = await p.evaluate(() => { const G = NASDES.Game, R = G.race; window.__o = G.order.map((c) => c.id); return { st: R.state, on: $('redPanel').classList.contains('on'), tOff: R.tOff, still: G.cars.every((c) => c.absent || c.gone || Math.hypot(c.vx, c.vz) < 1), sorted: G.order.every((c, i) => !i || c.gone || G.order[i - 1].dist > c.dist), best: G.player.bestLap, o: G.order.map((c) => [c.id, c.dist | 0, c.gone, +Math.hypot(c.vx, c.vz).toFixed(1)]) }; });
    ok(b.st === 'grid' && b.on, 'A. drapeau rouge : grille reformée, panneau affiché'); ok(b.still && b.sorted, 'A. toutes arrêtées, dans l\'ordre de la course ' + (b.still && b.sorted ? '' : JSON.stringify(b))); ok(b.tOff > a.t, 'A. temps de course gardé (' + b.tOff.toFixed(1) + ' s)');
    await p.keyboard.press('Digit2'); await p.keyboard.press('Enter'); await sim(p, 1);
    const c = await p.evaluate(() => { const p = NASDES.Game.player; return { comp: p.comp, tire: p.tire, on: $('redPanel').classList.contains('on') }; }); ok(c.comp === 0 && c.tire < 0.05 && !c.on, 'A. tendres neuves montées, panneau fermé');
    await sim(p, 14); const d = await p.evaluate(() => { const G = NASDES.Game; return { st: G.race.state, red: G.race.redGrid, lap: G.order[0].lapNo, best: Math.min(...G.cars.map((c) => c.bestLap || 99)) }; }); ok(d.st === 'green' && !d.red && d.lap >= a.lap, 'A. reparti aux feux, tours gardés (tour ' + d.lap + ')');
    for (let k = 0; k < 5; k++) await sim(p, 100); const e = await p.evaluate(() => { const G = NASDES.Game, w = G.cars.find((c) => c.finishPos === 1); return { t: w && w.finishTime, best: Math.min(...G.cars.filter((c) => c.bestLap > 0).map((c) => c.bestLap)) }; });
    ok(e.t > 230 && e.best > 35, 'A. arrivée : ' + (e.t || 0).toFixed(1) + ' s, meilleur tour ' + e.best.toFixed(1) + ' s (pas de faux tour court)');
  }));
  const vsc = (phys, cap, m, test) => page(async (p) => {
    await start(p, 'gp22', phys); await sim(p, 8, false);
    await p.evaluate((cap) => { const G = NASDES.Game, p = G.player; AI.make(p, G.rng, 0, true); const ai = p.ai; p.ai = null; const libre = Object.create(G, { cars: { value: [p] } }); p.ctrl = (c, dt) => { c.ai = ai; AI.control(c, dt, cap || !G.race.vsc ? G : libre); if (G.race.vsc && cap && Math.hypot(c.vx, c.vz) > cap) { c.thr = 0; c.brk = 0.7; } c.ai = null; }; }, cap); await sim(p, 20, false);
    await p.evaluate(() => { const G = NASDES.Game, c = G.order.filter((x) => x !== G.player && !x.gone && !x.absent && !x.out).pop(); c.hold = true; c.out = true; c.ctrl = () => {}; c.place(c.pj.s, (Line.latAt(c.pj.s) > 0 ? -1 : 1) * (Track.HW + 0.3)); G.incident(c, 'out'); });
    let r = { on: false, free: false, v: 0, d: 0 }; for (let i = 0; i < 14; i++) { await sim(p, 1.5, false); const x = await p.evaluate(() => { const G = NASDES.Game; return { on: !!G.race.vsc, free: !!G.player.capFree, v: Math.hypot(G.player.vx, G.player.vz), d: VscDelta.d, t: VscDelta.t, pill: $('vscD') && $('vscD').className }; }); if (x.on) { r = Object.assign(x, { on: true, seen: 1 }); } }
    const pen = await p.evaluate(() => NASDES.Game.penLog.filter((e) => e.why === 'vsc').length); ok(r.on && test(r, pen), m + ' (écart ' + r.d.toFixed(2) + ', pénalités ' + pen + ')');
  });
  if (!SKIP.includes('B')) jobs.push(vsc(1, 46, 'B. Réaliste, allure tenue : écart positif, pas de pénalité', (r, n) => r.free && r.d > -0.3 && !n), vsc(1, 0, 'B. Réaliste, sans ralentir : pénalité', (r, n) => r.free && n === 1), vsc(0, 0, 'B. Arcade : vitesse limitée toute seule', (r, n) => !r.free && r.v < 60 && !n));
  if (!SKIP.includes('C')) jobs.push(page(async (p) => {
    await start(p, 'gp22', 0); await sim(p, 40);
    const put = () => p.evaluate(() => { const G = NASDES.Game, a = G.order[2], b = G.order[1], n = G.penLog.filter((e) => e.why === 'contact').length; (G.race.inq = G.race.inq || []).push({ x: a, y: b, t: G.time, at: 0, vn: 9, off: a, vic: b, why: 'contact', d: '', soft: false, k0: 0, dm0: b.dmg, lap1: false, done: false }); window.__a = a; return n; });
    const has = () => p.evaluate(() => NASDES.Game.penLog.filter((e) => e.id === __a.id && e.why === 'contact').length);
    await put(); await sim(p, 5); const n1 = await has(), log = await p.evaluate(() => NASDES.Game.rcLog.some((e) => e.k === 'inq' && e.a === __a.id)); await sim(p, 16); const n2 = await has();
    ok(n1 === 0 && log && n2 === 1, 'C. enquête annoncée, décision plus tard');
    await put(); await sim(p, 3); const f = await p.evaluate(() => { const G = NASDES.Game; __a.finishTime = 100; Rules.finishPen(G, __a); return { add: __a.penAdded, last: G.penLog[G.penLog.length - 1] }; }); ok(f.add >= 5 && f.last.k === 'f', 'C. jugée sur la ligne : ' + f.add + ' s ajoutées');
  }));
  if (!SKIP.includes('D')) jobs.push(page(async (p) => {
    for (const [era, k, sc] of [['gp60', null, true], ['gp70', null, true], ['gp80', 'dt', true], ['gp00', 'dt', false], ['gp10', 'dt', false], ['gp18', 's', false], ['gp26', 's', false]]) {
      await start(p, era, 0); await sim(p, 9); const r = await p.evaluate(() => { const G = NASDES.Game, E = Rules.era(G), a = Rules.penalize(G, G.order[3], 'contact'); return { k: a ? a.k : null, noSC: !!G.noSC, id: Epoques.now('gp').id, pen: E.pen, jump: !!Rules.penalize(G, G.order[5], 'jump') }; });
      const want = r.pen === '' ? null : r.pen === 'stop' ? 'dt' : 's'; ok(r.id === era && r.k === want && r.jump && r.noSC === sc, 'D. ' + era + ' : contact ' + r.k + ', faux départ puni, voiture de sécurité ' + (r.noSC ? 'non' : 'oui')); void k;
    }
  }));
  await Promise.all(jobs); await br.close(); L.close(); console.log(fails ? fails + ' ÉCHEC(S)' : 'TOUT PASSE'); process.exit(fails ? 1 : 0);
})();

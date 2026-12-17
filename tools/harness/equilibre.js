'use strict';
/* Banc « équilibre » : la voiture du joueur face aux adversaires, en carrière.
   A. Toutes les catégories de carrière, sans rouler : la grille replacée (qualifications, grille du week-end, histoire, en ligne)
      ne change rien aux voitures des adversaires (avant : elles reprenaient la vitesse d'une voiture de série, ×2,2 en kart) ;
      voiture de départ du joueur au niveau des adversaires de sa classe en début de carrière (vitesse de pointe : 0,96 à 1,04 × leur
      moyenne) ;
      voiture améliorée au maximum au-dessus du meilleur d'entre eux ; carrosserie renforcée : au plus +15 % de masse.
   B. Vraies courses (qualifications puis course, pilote automatique) en kart, Grand Prix et stock-car, voiture de départ puis
      améliorée au maximum : les adversaires gardent leur voiture d'avant les qualifications, et la vitesse de pointe relevée sur la
      piste suit (voiture de départ : 0,95 à 1,05 × la moyenne des adversaires ; au maximum : au moins 0,99 × le plus rapide).
   Usage : node tools/harness/equilibre.js [--skip=A,B] [--cats=kart,gp,stock] [--sec=90]   Code de sortie 1 au premier écart. */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const skip = arg('skip', '').split(','), CATS_B = arg('cats', 'kart,gp,stock').split(','), SEC = +arg('sec', 90);
const SAVE = JSON.stringify({ v: 3, opt: { quality: 0, qv: 3 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } });
const OPTS = { storage: { 'ovalia.save.v3': SAVE }, viewport: { width: 480, height: 270 } };
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };
const MAX = '5,5,5,0';

/* ---------- A. toutes les catégories, sans rouler ---------- */
async function partA(br) {
  console.log('— A. toutes les catégories de carrière (grille replacée, voiture de départ, voiture au maximum)');
  const X = await L.open(br, 'fixedres=1&seed=3', OPTS);
  const rows = await X.page.evaluate(() => {
    const G = NASDES.Game, out = [], key = (c) => JSON.stringify([c.P.vMax, c.P.accel, c.P.grip, c.P.brake, c.P.wear, c.P.draftK, c.P.armor, c.mass]);
    for (const cat of Object.keys(CAT_SEASON)) {
      const r = { cat };
      try {
        const run = (up) => {
          const c = Career.start(1, 777, { cat, skill: 50, seasonLen: 0, raceLen: 0 }); G.root.career = c; G.linkCareer(); G.enterHub();
          Object.assign(G.profile.up, up); G.startRace(G.raceSeed()); G.race.state = 'menu';
          const ais = G.cars.filter((x) => !x.absent && x !== G.player), before = ais.map(key), sk = ais.map((x) => x.ai.skill);
          Rules.regrid(G, G.cars.filter((x) => !x.absent).sort((a, b) => b.idx - a.idx));          // grille retournée, comme après des qualifications
          const same = ais.every((x, i) => key(x) === before[i]), skOk = ais.every((x, i) => x.ai.skill === sk[i]);
          const v = ais.filter((x) => !x.cls).map((x) => carPerf(x, {}).vMax), pv = carPerf(G.player, {}).vMax;          // endurance : la classe plus lente (cls 1) court à part
          return { same, skOk, pv, avg: v.reduce((s, x) => s + x, 0) / v.length, max: Math.max(...v), mass: G.player.mass };
        };
        const a = run({ engine: 0, tires: 0, body: 0, crew: 0 }), b = run({ engine: 5, tires: 5, body: 5, crew: 0 });
        Object.assign(r, { same: a.same && b.same, skOk: a.skOk && b.skOk, base: a.pv / a.avg, top: b.pv / b.max, mass: b.mass / a.mass });
      } catch (e) { r.err = String(e && e.stack || e).split('\n').slice(0, 2).join(' | '); }
      out.push(r);
    }
    return out;
  });
  for (const r of rows) {
    if (r.err) { ok(false, r.cat + ' : ' + r.err); continue; }
    ok(r.same && r.skOk && r.base >= 0.96 && r.base <= 1.04 && r.top >= 1 && r.mass <= 1.15,
      r.cat.padEnd(8) + ' grille replacée : voitures ' + (r.same ? 'inchangées' : 'CHANGÉES') + ', pilotes ' + (r.skOk ? 'inchangés' : 'CHANGÉS') +
      ' · départ ' + r.base.toFixed(3) + ' × la moyenne · maximum ' + r.top.toFixed(3) + ' × le meilleur · masse au maximum ×' + r.mass.toFixed(2));
  }
  ok(!X.errs.length, 'aucune erreur de page' + (X.errs.length ? ' : ' + X.errs.slice(0, 2).join(' / ') : ''));
  await X.ctx.close();
}

/* ---------- B. vraies courses ---------- */
async function race(br, cat, up) {
  const X = await L.open(br, 'fixedres=1&seed=3', OPTS);
  const r = await X.page.evaluate(([cat, up, SEC]) => {
    const G = NASDES.Game, c = Career.start(1, 777, { cat, skill: 50, seasonLen: 0, raceLen: 0 }); G.root.career = c; G.linkCareer(); G.enterHub();
    const u = up.split(',').map(Number); Object.assign(G.profile.up, { engine: u[0], tires: u[1], body: u[2], crew: u[3] });
    const auto = (car, d) => { const R = G.race; if (!car.ai) AI.make(car, G.rng, car.pj.lat, false); if (R.state !== 'qualy') return AI.control(car, d, G); const k = [R.state, R.t, R.goTime, R.greenTime]; R.state = 'green'; R.t = 999; R.greenTime = G.time - 100; try { return AI.control(car, d, G); } finally { [R.state, R.t, R.goTime, R.greenTime] = k; } };
    G.startRace(G.raceSeed()); G.race.state = 'menu';
    const ais = G.cars.filter((x) => !x.absent && x !== G.player), v0 = ais.map((x) => x.P.vMax);
    G.beginRace(); if (typeof Tele !== 'undefined') Tele.skip();
    G.playerCtrl = auto; G.player.ctrl = auto;
    const qualy = G.race.state === 'qualy';
    if (qualy) { for (let i = 0; i < 700 * 60 && !G.qresOpen; i++) G.update(1 / 60); if (G.qresOpen) Qualy.go(G); if (typeof Tele !== 'undefined') Tele.skip(); }
    const kept = ais.every((x, i) => x.P.vMax === v0[i]);
    G.race.laps = 99; const top = new Map(), cars = G.cars.filter((x) => !x.absent);
    for (let i = 0; i < SEC * 60; i++) { G.paused = false; G.update(1 / 60); for (const x of cars) { const v = Math.abs(x.vf); if (!(top.get(x) > v)) top.set(x, v); } }
    const t = ais.filter((x) => !x.cls).map((x) => top.get(x) * 3.6);
    return { qualy, kept, p: top.get(G.player) * 3.6, avg: t.reduce((s, x) => s + x, 0) / t.length, max: Math.max(...t), track: Track.id };
  }, [cat, up, SEC]);
  r.errs = X.errs.slice(); await X.ctx.close(); return r;
}
async function partB(br) {
  console.log('— B. vraies courses : qualifications puis course, voiture de départ et voiture au maximum');
  for (const cat of CATS_B) {
    const a = await race(br, cat, '0,0,0,0'), b = await race(br, cat, MAX);
    ok(a.kept && b.kept, cat + ' (' + a.track + ') : les adversaires gardent leur voiture après ' + (a.qualy ? 'les qualifications' : 'la grille'));
    ok(a.p / a.avg >= 0.95 && a.p / a.avg <= 1.05, cat + ' : voiture de départ ' + a.p.toFixed(0) + ' km/h en pointe, adversaires ' + a.avg.toFixed(0) + ' en moyenne (' + (a.p / a.avg).toFixed(2) + ')');
    ok(b.p >= 0.99 * b.max, cat + ' : voiture au maximum ' + b.p.toFixed(0) + ' km/h en pointe, meilleur adversaire ' + b.max.toFixed(0));
    const errs = a.errs.concat(b.errs);
    ok(!errs.length, cat + ' : aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 2).join(' / ') : ''));
  }
}

(async () => {
  const t0 = Date.now(), br = await L.browser();
  try {
    if (!skip.includes('A')) await partA(br);
    if (!skip.includes('B')) await partB(br);
  } catch (e) { console.error(e); fails++; }
  console.log(fails ? fails + ' échec(s)' : 'Tout est bon', '· ' + Math.round((Date.now() - t0) / 1000) + ' s');
  await br.close(); L.close(); process.exit(fails ? 1 : 0);
})();

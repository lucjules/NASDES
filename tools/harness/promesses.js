#!/usr/bin/env node
'use strict';
/* Banc des promesses : ce que le joueur choisit au menu est-il ce qui se passe en course ? (docs/CONCEPTION.md, quatrième recherche)
   A. grille : dans chaque catégorie, parti dernier, 2e ou au milieu, la place affichée avant le feu vert est la place choisie, et c'est elle que
      retient l'écran des résultats. Le défaut d'origine : dernier sur 30, on se voyait 29e.
   B. options : nombre de voitures, nombre de tours, météo, départ, gommes, voitures identiques, règles à la carte.
   C. durée : une course « 5 min » dure de 4 à 6 min dans une catégorie rapide, une moyenne et une lente ; médailles du chrono dans l'ordre.
   D. arrêts : en « 5 min », l'essence affichée couvre la course et rien n'oblige à s'arrêter ; une règle annoncée est punie même en règles « Simples » ;
      au derby, les voitures ne restent pas coincées en tas.
   Usage : node tools/harness/promesses.js [--part=1/2] [--only=A,B,C,D] */
const L = require('./lib.js'), arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const [PI, PN] = arg('part', '1/1').split('/').map(Number), ONLY = arg('only', 'A,B,C,D').split(','), mine = (i) => i % PN === PI - 1;
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, tvintro: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) };
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok    ' : 'ÉCHEC ') + t); };
const HELP = () => {
  const base = { laps: 0, weather: 0, sky: 'day', dmg: 1, phys: 0, wear: 0, start: 0, field: 0, skill: 50, tyre: 0, stype: 0, same: 0, tm: 0, cu: 1, aggr: 0, mstop: 0, rules: 'simple' };
  window.__go = (o) => {          // du menu à la grille, comme le joueur ; sa voiture est tenue par le pilote automatique
    const G = NASDES.Game, q = Save.quick.last; Object.assign(q, base, o); G.quickOpen = false; G.showQuick('race'); G.quickAct('go');
    const ap = (c, d) => { if (!c.ai) AI.make(c, mulberry32(7), c.pj.lat, false); AI.control(c, d, G); }; G.playerCtrl = G.player.ctrl = ap; return G;
  };
  window.__green = (G, see) => { for (let i = 0; i < 60 * 140; i++) { G.update(1 / 60); if (G.qresOpen) Qualy.go(G); if (G.race.state === 'green' && !G.race.rolling) return i / 60; if (see && (G.race.state === 'grid' || G.race.state === 'green')) see(); } return -1; };
};
(async () => {
  const br = await L.browser(), { page: p, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: SAVE }); await p.evaluate(HELP);
  if (ONLY.includes('A')) {
    const cats = (await p.evaluate(() => CATEGORIES.map((k) => k.id))).filter((c, i) => c !== 'derby' && c !== 'drift' && mine(i));          // derby : pas de places au départ ; drift : les rôles du tandem décident qui mène
    for (const cat of cats) {
      const r = await p.evaluate((cat) => [0, 2, 9].map((k) => {
        const mx = catMaxField(cat), pick = k === 9 ? Math.ceil(mx / 2) : k, G = __go({ cat, track: DISC[CAT[cat].disc].tracks[0], field: mx, start: pick }), n = G.cars.filter((c) => !c.absent).length, seen = new Set();
        __green(G, () => seen.add(G.player.rank)); return [pick || n, n, [...seen].join(','), G.startRank];
      }), cat);
      ok(r.every((x) => x[2] === String(x[0]) && x[3] === x[0]), cat + ' : ' + r.map((x) => 'choisi ' + x[0] + '/' + x[1] + ', vu ' + x[2] + ', retenu ' + x[3]).join(' · '));
    }
  }
  if (ONLY.includes('B') && mine(0)) {
    const see = (o, sec) => p.evaluate(([o, sec]) => {
      const G = __go(Object.assign({ cat: 'gt', track: 'road' }, o)), q = Save.quick.last, want = quickLaps(q); let qual = 0; for (let i = 0; i < 60; i++) { if (G.race.state === 'qualy') qual = 1; G.update(1 / 60); }
      if (!qual) { __green(G); for (let i = 0; i < 60 * sec; i++) G.update(1 / 60); }
      const A = G.cars.filter((c) => !c.absent); return { n: A.length, laps: G.race.laps, want, wet: Weather.wet, mode: G.startMode, comp: G.player.comp, vmax: new Set(A.filter((c) => c !== G.player).map((c) => c.P.vMax.toFixed(2))).size, pen: !G.noPen, yel: !G.noCautions, fail: !!Mech.failOn, qual, tire: G.player.tire, fuel: Phys.fuel };
    }, [o, sec || 0]);
    let r; for (const f of [8, 16, 30]) { r = await see({ field: f }); ok(r.n === f, 'nombre de voitures ' + f + ' : ' + r.n); }
    for (const l of [1, 4]) { r = await see({ laps: l }); ok(r.laps === r.want, 'tours annoncés ' + r.want + ' : ' + r.laps); }
    r = await see({ weather: 2 }, 3); ok(r.wet > 0.4, 'pluie : piste mouillée (' + r.wet.toFixed(2) + ')'); r = await see({}, 3); ok(r.wet < 0.01, 'sec : piste sèche');
    r = await see({ stype: 1 }); ok(r.mode === 'standing', 'départ arrêté : ' + r.mode); r = await see({ stype: 2 }); ok(r.mode === 'rolling', 'départ lancé : ' + r.mode);
    r = await see({ same: 1 }); ok(r.vmax === 1, 'voitures identiques'); r = await see({}); ok(r.vmax > 1, 'voitures différentes (' + r.vmax + ' vitesses)');
    r = await see({ cat: 'gp', track: 'mont', tyre: 1 }); ok(r.comp === 0, 'gommes tendres'); r = await see({ cat: 'gp', track: 'mont', tyre: 3 }); ok(r.comp === 2, 'gommes dures');
    r = await see({ rules: 'full' }); ok(r.pen && r.yel && r.fail && r.qual, 'règles complètes : pénalités, drapeaux, pannes, qualifications'); r = await see({}); ok(!r.pen && !r.yel && !r.fail && !r.qual, 'règles simples : rien de tout cela');
    r = await see({ rules: 'custom', qualy: 1, yellow: 0, stages: 0, pitmode: 1, pitgame: 0, pen: 0, fail: 0 }); ok(r.qual && !r.pen && !r.yel && !r.fail, 'à la carte : qualifications seules');
    r = await see({ wear: 2, phys: 1 }, 15); ok(r.tire === 0, 'usure désactivée'); const a = (await see({}, 25)).tire, b = (await see({ wear: 1 }, 25)).tire; ok(b > a * 1.4, 'usure accélérée : ' + (b / a).toFixed(2) + ' fois la normale');
  }
  if (ONLY.includes('C') && mine(1 % PN)) {
    for (const [cat, track] of [['hyper', 'vallon'], ['stock', 'inter'], ['kart', 'kart3']]) {
      const m = await p.evaluate(([cat, track]) => { const G = __go({ cat, track }); __green(G); let y = 0; for (let i = 0; i < 60 * 600; i++) { G.update(1 / 60); if (G.race.flag === 'yellow') y++; if (G.cars.some((c) => c.finishPos === 1)) return (i - y) / 3600; } return 99; }, [cat, track]);
      ok(m > 4 && m < 6, cat + ' : une course « 5 min » dure ' + m.toFixed(1) + ' min (hors neutralisation)');
    }
    ok(await p.evaluate(() => Object.keys(CAT).every((c) => { const t = DISC[CAT[c].disc].tracks[0]; return ttGoal(3, t, c) < ttGoal(2, t, c) && ttGoal(2, t, c) < ttGoal(1, t, c) && ttMedal(lapReal(t, c), t, c) === 3 && ttMedal(lapReal(t, c) * 1.12, t, c) === 0; })), 'médailles du chrono : même exigence dans toutes les catégories');
  }
  if (ONLY.includes('D')) {
    const cats = (await p.evaluate(() => CATEGORIES.map((k) => k.id))).filter((c, i) => c !== 'derby' && mine(i));
    const r = await p.evaluate((cats) => cats.map((cat) => {
      const G = __go({ cat, track: DISC[CAT[cat].disc].tracks[0], phys: 1 }); for (let i = 0; i < 20; i++) G.update(1 / 60);
      return [cat, RaceK.fuel > 0 ? G.player.fuel / Strat.lapFuel(G, G.player) / G.race.laps : 9, Tyres.two(G)];
    }), cats), low = r.filter((x) => x[1] < 1.08), two = r.filter((x) => x[2]);
    ok(!low.length, "l'essence affichée au départ couvre la course" + (low.length ? ' : ' + low.map((x) => x[0] + ' ' + x[1].toFixed(2)).join(', ') : ''));
    ok(!two.length, 'pas de deuxième gomme imposée en 5 min' + (two.length ? ' : ' + two.map((x) => x[0]).join(', ') : ''));
    if (mine(0)) {
      const q = await p.evaluate(() => { const G = __go({ cat: 'gp', track: 'road', laps: 1, phys: 1 }); __green(G); const two = Tyres.two(G); G.player.lapNo = G.race.laps; G.racePost(1 / 60); return [two, G.noPen, G.penLog.some((x) => x.why === 'twoComp' && x.s >= 15)]; });
      ok(q.every(Boolean), 'deux gommes en course plus longue : oubliées, elles sont punies même en règles « Simples »');
    } else {
      const one = () => p.evaluate(() => { const G = __go({ cat: 'derby', track: 'derbyarena', phys: 1 }); __green(G); const n = G.cars.filter((c) => !c.absent).length; let slow = 0, k = 0; G.onPlayerOut = () => {};
        for (let i = 0; i < 60 * 100 && !G.derby.done; i++) { G.player.dmg = Math.min(G.player.dmg, 60); G.update(1 / 60); if (i % 60) continue; const A = G.cars.filter((c) => c !== G.player && !c.absent && !c.out); k++; if (A.reduce((a, c) => a + Math.hypot(c.vx, c.vz), 0) / A.length < 3) slow++; }
        return [slow / k, G.cars.reduce((a, c) => a + c.dmg, 0) / n]; });
      const D = [await one(), await one(), await one()], d = [0, 1].map((i) => D.reduce((a, x) => a + x[i], 0) / 3);          // moyenne de trois : un seul derby va de 1 à 25 % d'arrêt selon les chocs
      ok(d[0] < 0.25 && d[1] > 30, 'derby : le plateau roule et s\'abîme (à l\'arrêt ' + Math.round(d[0] * 100) + ' % du temps, dégâts moyens ' + Math.round(d[1]) + ' %)');
    }
  }
  ok(!errs.length, 'aucune erreur de page' + (errs[0] ? ' : ' + errs[0] : '')); console.log(bad ? bad + ' échec(s)' : 'Tout est bon'); await br.close(); L.close && L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

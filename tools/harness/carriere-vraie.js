#!/usr/bin/env node
'use strict';
/* Banc de la carrière tenue parole : ce qui est annoncé est ce qui arrive (docs/CONCEPTION.md, « Carrière : ce qui est annoncé, ce qui arrive »).
   A. dans chaque catégorie, la prime annoncée pour une victoire, un podium, une 6e place est celle qui est payée ;
   B. petits plateaux (drift, rallycross, camions monstres…) : tout le championnat marque, les absents sont classés derrière ;
   C. drift : le tableau de 16 se joue duel par duel, se sauvegarde, s'arrête à la défaite, et la place finale est celle du tableau ;
   D. course sprint simulée : payée ; écran des gains : les lignes font le total.
   Usage : node tools/harness/carriere-vraie.js [--only=A,B] */
const L = require('./lib.js');
const only = (process.argv.find((x) => x.startsWith('--only=')) || '').split('=')[1];
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 4 }, meta: { tuto: 1 } }) };
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };

async function session(br, fn) {
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=4', { storage: SAVE });
  await page.evaluate(() => {
    const G = NASDES.Game, B0 = CFG.carBase; NASDES.Hist.auto = mulberry32(11);
    Qualy.solo = (g, c) => ({ t: 60 * (1 - 0.5 * (c.P.vMax / B0.vMax - 1) - 0.35 * (c.P.grip / B0.grip - 1) - 0.006 * ((c.ai ? c.ai.skill : 0.5) - 0.5)) });          // tours de qualification estimés : même hiérarchie, bien plus rapide
    window.neuve = (cat, o) => { const c = Career.start(1, 4242, Object.assign({ cat, skill: 50, seasonLen: 0, raceLen: 0 }, o)); G.root.career = c; G.linkCareer(); G.setMode('career'); return G.career; };
    /* fin de course imposée : le joueur à la place demandée, sans la courir */
    window.finir = (place) => { const p = G.player; let k = 0; const L = G.cars.filter((c) => !c.absent && c !== p); L.splice(Math.min(place, L.length + 1) - 1, 0, p); for (const c of L) { c.out = c.gone = false; c.finished = true; c.finishPos = ++k; c.finishTime = 60 + k; c.dist = 1e5 - k; } G.race.state = 'finished'; G.race.finishCount = k; G.race.endT = 3; G.updateRanking(); G.settle(); return G.report; };
  });
  try { await fn(page); } catch (e) { ok(false, 'arrêt : ' + String(e).slice(0, 300)); }
  ok(!errs.length, 'aucune erreur de page' + (errs[0] ? ' : ' + errs[0] : '')); await ctx.close();
}

const PARTS = {
  A: async (page) => {
    const r = await page.evaluate(() => Object.keys(CAT).map((cat) => {
      const bad = []; let n = 0;
      for (const place of [1, 3, 6]) {
        const cr = neuve(cat); const w = Weekend.state(cr); for (const s of Weekend.prog(cr)) if (!Weekend.isMain(cr, s.i)) w.done.push(s.i);
        const v = Career.venue(cr); NASDES.Game.startRace(3);
        if (cat === 'drift') { if (place !== 1) continue; for (let k = 0; k < 3; k++) { finir(1); NASDES.Game.startRace(3); } }
        const want = Argent.next(cr).at(place), rep = finir(place); n++;
        if (rep.payPos !== want || rep.rank !== place) bad.push(place + 'e : annoncé ' + want + ', payé ' + rep.payPos + ' (place ' + rep.rank + ', ' + v.track + ')');
      }
      return { cat, bad, n };
    }));
    const bad = r.filter((x) => x.bad.length); ok(!bad.length, 'A. ' + r.reduce((a, x) => a + x.n, 0) + ' arrivées dans ' + r.length + ' catégories : la prime annoncée est payée' + bad.map((x) => '\n         ' + x.cat + ' ' + x.bad.join(' ; ')).join(''));
  },
  B: async (page) => {
    for (const cat of ['drift', 'rx', 'monster', 'mower', 'midget']) {
      const r = await page.evaluate((cat) => {
        const G = NASDES.Game, cr = neuve(cat), run = {}; let g = 0;
        while (cr.season === 1 && g++ < 40) { cr.coach.form = [0.5, 0.5, 0.5]; Weekend.simUpTo(G, Weekend.mainIdx(Weekend.prog(cr))); G.startRace(G.raceSeed()); for (const c of G.cars) if (!c.absent) run[c.id] = 1; G.race.state = 'menu'; G.wkSimRace(); }
        const T0 = cr.summary.top; return { n: T0.length, pts: T0.filter((x) => x.p > 0).length, max: Math.max(...T0.map((x) => x.p)), races: g };
      }, cat);
      ok(r.n === 22 && r.pts >= 14, 'B. ' + cat + ' : ' + r.pts + ' pilotes sur 22 ont des points après ' + r.races + ' manches');
    }
  },
  C: async (page) => {
    const r = await page.evaluate(() => {
      const G = NASDES.Game, cr = neuve('drift'), foes = [], out = {};
      for (let k = 0; k < 3; k++) { G.startRace(3); const f = G.cars.filter((c) => !c.absent && c.id); foes.push(f.length + ':' + f[0].id); const x = finir(1); if (k < 2) { out['r' + k] = !!x.tour && !!x.tour.next && cr.round === 0 && !x.total; const w = Weekend.san(JSON.parse(JSON.stringify(cr.wk))); out['s' + k] = JSON.stringify(w.duel) === JSON.stringify(cr.wk.duel); } }
      out.bad = [{ r: 1 }, { r: 0, b: [1, 2] }, Object.assign({}, cr.wk.duel, { rest: [1, 1, 1, 1, 1, 1] })].every((d) => Weekend.san(Object.assign({}, cr.wk, { duel: d })).duel === null);
      G.startRace(3); const x = finir(2);
      return Object.assign(out, { foes, rank: x.rank, round: cr.round, pts: x.career.pts, sum: Object.values(cr.table).filter((t) => t.p > 0).length });
    });
    ok(new Set(r.foes).size === 3 && r.foes.every((f) => f.startsWith('1:')), 'C. un adversaire différent à chaque tour (' + r.foes.join(', ') + ')');
    ok(r.r0 && r.r1, 'C. duel gagné : le tableau continue, la manche n\'est pas finie'); ok(r.s0 && r.s1 && r.bad, 'C. tableau gardé dans la sauvegarde, tableau abîmé refusé');
    ok(r.rank === 2 && r.pts === 88 && r.round === 1 && r.sum === 16, 'C. finale perdue : ' + r.rank + 'e, ' + r.pts + ' points, ' + r.sum + ' pilotes marquent');
  },
  D: async (page) => {
    const r = await page.evaluate(() => {
      const G = NASDES.Game, cr = neuve('freg'); cr.coach.form = [1, 1, 1]; const m0 = cr.money; G.startRace(3); Weekend.simUpTo(G, Weekend.mainIdx(Weekend.prog(cr))); const gain = cr.money - m0, place = cr.wk.res[1];
      G.startRace(3); finir(1); G.drawResults(); const box = document.getElementById('resGains'); let sum = 0, tot = null;
      const num = (t) => { const x = /([+−])\s?([\d\s\u00a0\u202f]+)/.exec(t); return x ? (x[1] === '−' ? -1 : 1) * +x[2].replace(/\D/g, '') : 0; };
      for (const e of box.querySelectorAll('.g,.sp')) { const v = num(e.querySelector('em').textContent); if (e.classList.contains('tot')) { tot = v; break; } sum += v; }
      return { gain, place, sum, tot, zero: /−0 €/.test(box.textContent) };
    });
    ok(r.place > 10 || r.gain > 0, 'D. course sprint simulée, ' + r.place + 'e : ' + r.gain + ' €'); ok(r.sum === r.tot && !r.zero, 'D. écran des gains : les lignes font ' + r.sum + ', le total dit ' + r.tot);
  }
};
(async () => {
  const br = await L.browser(), ids = Object.keys(PARTS).filter((k) => !only || only.split(',').includes(k)), q = ids.slice();
  await Promise.all([0, 1].map(async () => { while (q.length) await session(br, PARTS[q.shift()]); }));
  await br.close(); L.close(); console.log(fails ? fails + ' échec(s)' : 'Tout est bon'); process.exit(fails ? 1 : 0);
})();

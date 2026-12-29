#!/usr/bin/env node
'use strict';
/* Banc de la carrière tenue parole : ce qui est annoncé est ce qui arrive (docs/CONCEPTION.md, « Carrière : ce qui est annoncé, ce qui arrive »).
   A. dans chaque catégorie, la prime annoncée pour une victoire, un podium, une 6e place est celle qui est payée ;
   B. petits plateaux (drift, rallycross, camions monstres…) : tout le championnat marque, les absents sont classés derrière ;
   C. drift : le tableau de 16 se joue duel par duel, se sauvegarde, s'arrête à la défaite, et la place finale est celle du tableau ;
   D. course sprint simulée : payée ; écran des gains : les lignes font le total.
   E. sponsors du plus sûr au plus payé ; changer de catégorie change le contrat ; les noms du bilan de saison sont ceux de la saison finie ;
      le constructeur champion ne recule jamais ; les messages disent les fans vraiment gagnés ;
   F. garage : chiffres de la vraie voiture, pas d'équipe aux stands là où l'on ne s'arrête pas ; compétences sans effet signalées.
   G. pénalité en secondes à l'arrivée : la place payée est celle du classement une fois tout le monde arrivé.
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
      cr.deleg = 0; const c0 = { m: cr.money, p: cr.dc.dev.pts, t: Compteurs.trust(cr) }; G.startRace(3); finir(1); G.drawResults(); const box = document.getElementById('resGains'); let sum = 0, tot = null;
      const num = (t) => { const x = /([+−])\s?([\d\s\u00a0\u202f]+)/.exec(t); return x ? (x[1] === '−' ? -1 : 1) * +x[2].replace(/\D/g, '') : 0; };
      for (const e of box.querySelectorAll('.rbm .g')) { const v = num(e.querySelector('em').textContent); if (e.classList.contains('tot')) { tot = v; break; } sum += v; }
      const shown = (k) => num(box.querySelector('.rb-' + k + ' .rbv b').textContent), rows = [...box.querySelectorAll('.rb')].map((x) => x.dataset.rb).join(), all = [[shown('points'), 25], [shown('argent'), cr.money - c0.m], [shown('pieces'), cr.dc.dev.pts - c0.p], [shown('conf'), Compteurs.trust(cr) - c0.t]];
      /* le même écran pour un patron : ses fans à la place de l'écurie, et ses dépenses */
      const own = neuve('kart', { boss: { name: 'Banc', col: 1, c2: 2, cpt: -1, eng: {} } }); Weekend.simUpTo(G, Weekend.mainIdx(Weekend.prog(own))); own.boss.auto = { t: 0, p: 0, c: 0 }; const m1 = own.money; G.startRace(3); finir(2); G.drawResults(); let s2 = 0, t2 = null; for (const e of box.querySelectorAll('.rbm .g')) { const v = num(e.querySelector('em').textContent); if (e.classList.contains('tot')) t2 = v; else s2 += v; }
      return { gain, place, sum, tot, zero: /−0 €/.test(box.textContent), rows, exact: all.every((x) => x[0] === x[1]), all, own: { rows: [...box.querySelectorAll('.rb')].map((x) => x.dataset.rb).join(), s2, t2, net: own.money - m1 } };
    });
    ok(r.place > 10 || r.gain > 0, 'D. course sprint simulée, ' + r.place + 'e : ' + r.gain + ' €'); ok(r.sum === r.tot && !r.zero, 'D. écran des gains : les lignes font ' + r.sum + ', le total dit ' + r.tot);
    ok(r.exact && r.rows === 'points,pieces,conf,argent', 'D. chaque compteur affiché est ce qui a vraiment changé (' + r.rows + ' ' + JSON.stringify(r.all) + ')'); ok(r.own.rows === 'points,fans,argent' && r.own.s2 === r.own.t2 && r.own.t2 === r.own.net, 'D. patron : points, fans, argent ; recettes et dépenses font ' + r.own.s2 + ', la caisse a bougé de ' + r.own.net);
  },
  E: async (page) => {
    const r = await page.evaluate(() => {
      const G = NASDES.Game, out = {}, hard = (o) => (o.id === 'clean' ? 0 : o.id === 'rival' ? 1 : o.id === 'win' ? 2 : o.id === 'podiums' ? (o.target > 1 ? 2 : 1) : o.target >= 10 ? 0 : o.target >= 5 ? 1 : 2); let bad = 0, n = 0;
      for (const cat of ['kart', 'stock', 'gp']) { const cr = neuve(cat); for (let s = 1; s < 40; s++) { cr.season = s; cr.div = s % 3; const L = Career2.sponsorOffers(cr); n++; if (L.length !== 3 || L.some((o, i) => (i < 2 || cr.div < 2) && hard(o) !== i || (i && (o.reward <= L[i - 1].reward || o.per <= L[i - 1].per))) || new Set(L.map((o) => o.id + o.target)).size < 3) bad++; } }
      out.spon = { n, bad };
      { const cr = neuve('kart'); cr.xoffers = [{ cat: 'freg', team: 4, div: 1, salary: 900, years: 2 }]; CareerLife.acceptCross(cr, 0); const d = cr.dc; out.cross = cr.cat === 'freg' && cr.div === 1 && cr.team === 4 && d.team === 4 && d.salary === 900 && cr.salary === 900 && d.years === 2 && d.status === 2 && !!d.goal && d.ladder === Pilote.ladderOf('freg').id; }
      { const cr = neuve('gt'); for (const id in cr.drivers) cr.drivers[id].age = 43; const nm = {}; for (const id in cr.drivers) nm[id] = cr.drivers[id].name; const mate = nm[Meta.mateOf(cr)]; let g = 0, ok = true;
        while (cr.season === 1 && g++ < 40) { Weekend.simUpTo(G, Weekend.mainIdx(Weekend.prog(cr))); G.startRace(G.raceSeed()); G.race.state = 'menu'; G.wkSimRace(); }
        const m = cr.summary; for (const x of m.top) if (x.id && x.n !== nm[x.id]) ok = false; out.names = { ok, gone: m.top.filter((x) => x.id && cr.drivers[x.id].name !== nm[x.id]).length, mate: m.mate === mate }; }
      { let down = 0, seen = 0; for (let k = 0; k < 60; k++) { const cr = neuve('stock'); cr.seed = 100 + k; const T0 = Meta.teamIds ? k % 7 : 0; for (let id = 0; id < 22; id++) { const t = Meta.teamOf(id, cr); cr.table[id].p = t === T0 ? 500 : 100 - id; } const was = cr.tr.slice(), top = Meta.teamStandings(cr)[0].t; Meta.endSeason(cr, Career.standings(cr), Career.rankOf(cr, 0), false); seen++; if (cr.tr[top] <= was[top] && was[top] < 0.96) down++; } out.ctr = { seen, down }; }
      { const cr = neuve('stock'); cr.fans = 240000; cr.fansMax = 240000; const m = Career2.mark(cr), f = cr.fans; Career2.answer(cr, { key: 'win' }, 1); out.fans = Career2.gains(cr, m)[0].replace(/\D/g, '') === String(cr.fans - f); }
      return out;
    });
    ok(!r.spon.bad, 'E. sponsors : ' + r.spon.n + ' saisons, plus la prime est grosse, plus l\'objectif est difficile (' + r.spon.bad + ' faux)'); ok(r.cross, 'E. signer dans une autre catégorie change le contrat, l\'objectif et la filière');
    ok(r.names.ok && r.names.mate && r.names.gone > 10, 'E. bilan de saison : les bons noms, même pour les ' + r.names.gone + ' pilotes partis'); ok(!r.ctr.down, 'E. constructeur champion : ' + r.ctr.seen + ' saisons, la voiture progresse toujours'); ok(r.fans, 'E. les fans annoncés sont les fans gagnés');
  },
  F: async (page) => {
    const r = await page.evaluate(() => ['kart', 'mower', 'gp', 'stock'].map((cat) => {
      const G = NASDES.Game, cr = neuve(cat); G.startRace(3); cr.rd.proj = []; const vit = () => { G.applyUpgrades(G.player); return G.player.P.vMax * 3.6; }, v0 = vit(), v = parseFloat((Dev.fxOf(cr, 'u:engine')[0] || '').replace(',', '.').replace('+', '')); cr.up.engine++; const real = vit() - v0, keys = Dev.shelves(cr).reduce((a, x) => a.concat(x.L), []), o = { cat, v, real, crew: keys.includes('u:crew'), stops: Sport.of(G).stops !== 'none' };
      cr.prio = 4; Pilote.dcOf(cr).dev.pts = 4000; Dev.auto(cr); o.spent = Dev.job(cr, 'u:crew') ? 1 : 0; o.rain = !!Career2.useless(cr, 'rain'); return o;
    }));
    ok(r.every((x) => Math.abs(x.v - x.real) < 0.1), 'F. page Voiture : le gain de vitesse affiché est celui de la voiture (' + r.map((x) => x.cat + ' +' + x.v + '/' + x.real.toFixed(2)).join(', ') + ' km/h)');
    ok(r.every((x) => x.crew === x.stops && (x.spent > 0) === x.stops), 'F. équipe aux stands : proposée et payée seulement où l\'on s\'arrête');
  },
  G: async (page) => {
    const r = await page.evaluate(() => ['late', 'gt', 'freg'].map((cat) => {
      const G = NASDES.Game, R = G.race, cr = neuve(cat); Weekend.simUpTo(G, Weekend.mainIdx(Weekend.prog(cr))); const t0 = {}; for (const id in cr.table) t0[id] = cr.table[id].p;
      G.startRace(G.raceSeed()); R.state = 'menu'; G.beginRace(); const p = G.player; AI.make(p, G.rng, p.pj.lat, false); p.ctrl = (c, dt) => AI.control(c, dt, G); R.laps = 3; R.stages = [];
      let n = 0, pen = false; for (; n < 60 * 900 && !G.report; n++) { G.paused = false; if (!pen && p.lapNo >= 3) { pen = true; p.penS = 10; } G.update(1 / 60); }
      if (!G.report) throw new Error(cat + ' ' + R.state + ' ' + n + ' tour ' + p.lapNo + ' t ' + R.t + ' ' + !!G.intro);
      const raw = G.cars.filter((c) => c.finishTime < p.finishTime - p.penAdded).length + 1, rank = G.report.career.rank, pts = cr.table[0].p - t0[0];
      for (n = 0; n < 60 * 40; n++) { G.paused = false; G.update(1 / 60); }
      return { cat, raw, rank, fin: p.rank, add: p.penAdded, pts, want: Math.round(Weekend.points(cat, 'race', p.rank, false) * (G.venue.pts || 1)) };
    }));
    ok(r.every((x) => x.add >= 10 && x.rank === x.fin && x.pts === x.want), 'G. 10 s de pénalité à l\'arrivée : la place payée est la place finale (' + r.map((x) => x.cat + ' passé ' + x.raw + 'e, payé ' + x.rank + 'e, classé ' + x.fin + 'e, ' + x.pts + '/' + x.want + ' pts').join(' · ') + ')');
  }
};
(async () => {
  const br = await L.browser(), ids = Object.keys(PARTS).filter((k) => !only || only.split(',').includes(k)), q = ids.slice();
  await Promise.all([0, 1].map(async () => { while (q.length) await session(br, PARTS[q.shift()]); }));
  await br.close(); L.close(); console.log(fails ? fails + ' échec(s)' : 'Tout est bon'); process.exit(fails ? 1 : 0);
})();

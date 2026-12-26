#!/usr/bin/env node
'use strict';
/* Un vrai joueur peut-il finir ? (docs/CONCEPTION.md, cinquième recherche)
   La voiture neuve de début de carrière, sans aucune amélioration, conduite comme un joueur et non comme un adversaire : pied au plancher dès qu'il
   ne freine pas, aucune économie, modes attaque utilisés dès que possible. Les autres bancs laissaient conduire l'IA, qui économise toute seule :
   la Formule électrique y finissait toujours, alors que le joueur tombait à zéro dans le dernier tour.
   - « fond » : ne lève jamais le pied ; « averti » : consomme 8 % de plus, mais lève le pied quand l'écran dit LÈVE LE PIED.
   Réussite : course finie, batterie et essence jamais vides, pneus sous la limite (TYRE_CAP).
   Usage : node tools/harness/tenir.js            les 4 circuits de la Formule électrique et trois autres catégories
           node tools/harness/tenir.js --tout     toutes les catégories, et la Formule électrique dans les 3 conduites et les 3 durées
           node tools/harness/tenir.js --mesure   ce qu'un joueur à fond consomme du budget de base : sert à caler FE_USE (js/15p-cats2.js)
           [--cats=kart,gp] [--phys=0,1,2] [--len=0,1,2] [--seed=777] [--fe] (Formule électrique seule) [--part=1/2] */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=')[1].split(',') : d; };
const TOUT = process.argv.includes('--tout'), MESURE = process.argv.includes('--mesure'), FE = process.argv.includes('--fe'), CIRCUITS = ['city', 'roads', 'rovalin', 'corniche'], MODE = ['Arcade', 'Simulation', 'Réaliste'];
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 4 }, meta: { tuto: 1 } }) };

const course = ({ cat, phys, len, tid, style, seed, mesure }) => {
  const G = NASDES.Game, AI = NASDES.AI, R = G.race;
  G.root.career = Career.start(1, 4242, { cat, skill: 50, seasonLen: 1, raceLen: len, phys }); G.linkCareer(); G.setMode('career'); NASDES.setPhysMode(phys); G.profile.opt.pitmode = G.career.rules.pitmode = 0;          // stands automatiques : ce banc ne sait pas entrer dans la voie
  const cr = G.career; Weekend.state(cr); for (const s of Weekend.prog(cr)) if (!Weekend.isMain(cr, s.i) && !cr.wk.done.includes(s.i)) cr.wk.done.push(s.i);          // directement à la course
  if (tid) { const v = Career.venue; Career.venue = (...a) => Object.assign({}, v(...a), { track: tid }); }
  G.player._autoOn = false; G.startRace(seed);
  const p = G.player, use = mesure ? FE_GO[phys] / ((FE_USE[Track.id] || FE_USE0)[phys]) : 1; AI.make(p, G.rng, 0, false); const brain = p.ai; brain.skill = 0.5; brain.aggr = 0.3; p.ai = null;
  if (p.energy != null) p.eRate *= mesure ? 0.05 / use : style === 'averti' ? 1.08 : 1;
  /* l'IA tient le volant, sans voir la batterie ni l'essence ; les pédales sont celles d'un joueur : tout ou rien */
  const ctrl = (c, dt) => {
    const e = c.energy, fs = c.fuelSave, stop = !!c.pit; c.ai = brain; if (!stop) { c.energy = null; c.fuelSave = false; }
    AI.control(c, dt, G); c.energy = e; c.fuelSave = fs; c.ai = null; if (stop) return;
    c.thr = c.thr < 0.25 ? 0 : 1; const w = document.getElementById('warn'); if (style === 'averti' && w._t === T('LÈVE LE PIED') && (c.feLift || c.fuelSave)) c.thr = 0;
  };
  p.ctrl = ctrl; G.playerCtrl = ctrl;
  let vide = 0, sec = 0, pneu = 0, i = 0, dit = false;
  for (; i < 60 * 2400 && !(R.state === 'finished' || R.state === 'done' || p.finished || p.out); i++) {
    G.update(1 / 60); if (R.state === 'qualy' && G.qresOpen) Qualy.go(G); if (R.state !== 'green') continue;
    if (p.energy != null && p.lapNo >= 2 && p.attacks > 0 && !(p.attackT > 0)) G.attack();
    if (p.energy != null && p.energy <= 0) vide += 1 / 60; if (p.energy == null && Phys.fuel && RaceK.fuel > 0 && p.fuel <= 0) sec += 1 / 60;
    pneu = Math.max(pneu, p.tire || 0); if (i % 6 === 0) { G.updateHud(0.1); dit = dit || !!p.feLift; }
    if (i % 30 === 0 && !G.pitReq && !p.pit && Sport.of(G).stops === 'plan' && RaceK.stints > 1 && p.tire > 0.72 && R.laps - p.lapNo >= 1) G.togglePit();          // l'ingénieur prévient avant la falaise d'usure : un joueur s'arrête
  }
  return { tr: Track.id, tours: R.laps, s: Math.round(G.time - R.greenTime), fini: !!p.finished, dist: p.dist / (R.laps * Track.total), rang: p.rank, vide, sec, pneu, choc: p.dmg, cap: TYRE_CAP, reste: p.energy, essence: Phys.fuel && RaceK.fuel > 0 ? p.fuel / FUEL.tank : null, dit, use: p.energy == null ? 0 : (100 - p.energy) / 5 };
};

(async () => {
  const br = await L.browser(), jobs = [], seed = +arg('seed', ['777'])[0], P = arg('phys', null), N = arg('len', null); let bad = 0;
  const add = (cat, phys, len, tid, style) => jobs.push({ cat, phys: +phys, len: +len, tid, style, seed, mesure: MESURE });
  if (MESURE) for (const l of N || [0]) for (const t of CIRCUITS) for (const m of P || [0, 1, 2]) add('fe', m, l, t, 'fond');
  else if (arg('cats', null)) for (const c of arg('cats')) for (const m of P || [1]) for (const l of N || [1]) add(c, m, l, null, 'fond');
  else {
    CIRCUITS.forEach((t, i) => { if (!TOUT) { add('fe', 0, 0, t, 'fond'); add('fe', 1 + i % 2, 0, t, 'averti'); } else for (const m of P || [0, 1, 2]) for (const l of N || [0, 1, 2]) add('fe', m, l, t, +m ? 'averti' : 'fond'); });
    let cats = ['kart', 'gp', 'stock'];
    if (FE) cats = []; else if (TOUT) { const { page, ctx } = await L.open(br, 'menu=0', { storage: SAVE }); cats = await page.evaluate(() => Object.keys(CAT).filter((c) => c !== 'fe' && c !== 'derby')); await ctx.close(); }          // derby : on ne finit pas, on survit
    for (const c of cats) for (const l of TOUT ? [1, 2] : [0]) add(c, 1, l, null, 'fond');
  }
  const [pi, pn] = arg('part', ['1/1'])[0].split('/').map(Number); jobs.splice(0, jobs.length, ...jobs.filter((_, i) => i % pn === pi - 1));
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (jobs.length) {
      const j = jobs.shift(), { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&seed=4', { storage: SAVE });
      try {
        const r = await page.evaluate(course, j), nom = `${j.cat} ${r.tr}, ${MODE[j.phys]}, ${j.style}, ${r.tours} tours`;
        if (MESURE) console.log(`${nom} : ${r.use.toFixed(2)} fois le budget de base`);
        else {
          const pb = [!r.fini && r.choc < 35 && 'pas finie (' + Math.round(r.dist * 100) + ' %)', r.vide > 1 && 'batterie vide ' + r.vide.toFixed(0) + ' s', r.sec > 0 && 'panne sèche', r.pneu > r.cap + 0.04 && 'pneus à ' + Math.round(r.pneu * 100) + ' %', errs[0]].filter(Boolean); if (pb.length) bad++;
          console.log((pb.length ? 'ÉCHEC  ' : 'OK     ') + nom + (r.reste != null ? ` : batterie ${r.reste.toFixed(1)} % à l'arrivée` + (r.dit ? ', prévenu' : '') : '') + (r.essence != null ? ` : essence ${Math.round(r.essence * 100)} %` : '') + `, pneus ${Math.round(r.pneu * 100)} %` + (r.fini ? '' : ', arrêtée à ' + Math.round(r.dist * 100) + ' % (choc : ' + Math.round(r.choc) + ' % de dégâts)') + (pb.length ? ' → ' + pb.join(', ') : ''));
        }
      } catch (e) { bad++; console.log('ÉCHEC  ' + j.cat + ' : ' + String(e).slice(0, 300)); }
      await ctx.close();
    }
  }));
  await br.close(); L.close(); console.log(bad ? bad + ' échec(s)' : 'Tout est bon'); process.exit(bad ? 1 : 0);
})();

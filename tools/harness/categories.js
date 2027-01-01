#!/usr/bin/env node
'use strict';
/* Banc du réalisme par catégorie (docs/CATEGORIES.md) :
   A. règles : gommes proposées par discipline ; aucune pluie prévue sur ovale et sur terre dans les séries américaines ;
   B. calendriers de carrière (5 saisons, 3 divisions par catégorie) : le nom de chaque épreuve convient à la série, et il est traduit ;
   C. en course, une par discipline : gommes montées, messages de radio, chronos par secteur, page Radio de l'écran multifonction ;
   D. un plan d'arrêt resté sur « Tendres » après un Grand Prix ne donne pas de tendres dans une série à gomme unique.
   Usage : node tools/harness/categories.js [--only=kart,gp] [--sec=40] [--shots=dossier]     Code de sortie 1 au premier défaut (tous sont listés). */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const only = arg('only', '').split(',').filter(Boolean), sec = +arg('sec', 40), shots = arg('shots', '');
/* références écrites ici, sans lire celles du jeu */
const CHOICE = ['gp', 'fesp', 'hyper', 'indy'], NONE = ['kart', 'derby', 'mower', 'monster'], ONEWAY = ['sprint', 'midget'], NOSTOP = ['kart', 'rx', 'mower', 'monster', 'drift', 'derby'], US = ['stock', 'truck', 'retro', 'late', 'legends', 'smod', 'dirt', 'sprint', 'midget', 'indy'];
const NOSEC = ['late', 'legends', 'smod', 'dirt', 'sprint', 'midget', 'mower', 'monster', 'derby', 'drift'];
const CONTROL = ['yellow', 'green', 'lastLap', 'wreck', 'blue', 'warn', 'penalty', 'penSG', 'penSec', 'penFin'];
const BAD = { gp: /Endurance|E-Prix|\d{3}$|Kart|Sprint|Classic/, fe: /Grand Prix|Endurance|\d{3}$|Classic/, freg: /Endurance|E-Prix|\d{3}$/, fesp: /Endurance|E-Prix|\d{3}$/, gt: /Grand Prix|Endurance|\d{3}$/, endu: /Grand Prix|\bGP\b|\d{3}$/, hyper: /Grand Prix|\bGP\b|\d{3}$/, drift: /Grand Prix|\bGP\b|Endurance|\d{3}$/, tour: /Grand Prix|\bGP\b|Endurance|E-Prix|\d{3}$/, heavy: /Grand Prix|\bGP\b|Endurance|E-Prix|\d{3}$/, us: /Grand Prix|\bGP\b|Endurance|E-Prix/ };
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'OK     ' : 'ÉCHEC  ') + t); };
(async () => {
  const br = await L.browser(), storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 }, opt: { quality: 1, qv: 3, radio: 1, chat: 2, msgs: 1, chrono: 1 } }) };
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage, timeout: 120000 });
  const A = await page.evaluate(() => ({ tyres: DISCIPLINES.map((D) => [D.id, Tyres.list(D).length]), cal: CATEGORIES.filter((k) => !k.fun).map((k) => {
    const out = []; for (let season = 1; season <= 5; season++) for (let div = 0; div < 3; div++) for (const v of CatCareer.venues({ cat: k.id, season, div, seed: 11 + season, calV: 1, calC: 1, calS: 1 })) out.push([v.name, v.track, v.weather ? v.weather.rainP : 0, !TRACKS[v.track].segs.some((s) => s[0] === 'A' && s[1] < 0) || TRACKS[v.track].surface === 'dirt', v.name in I18N.en]);
    return { id: k.id, disc: k.disc, out };
  }) }));
  /* docs/AVANT-COURSE.md : le Grand Prix a aussi des intermédiaires ; la terre et les sports à pneu unique (tous les temps) n'ont rien à choisir */
  for (const [id, n] of A.tyres) if (n !== (id === 'gp' ? 5 : id === 'hyper' ? 3 : CHOICE.includes(id) ? 4 : ['dirt', 'sprint', 'midget', 'fe', 'drift', 'derby', 'mower', 'monster'].includes(id) ? 1 : 2)) ok(false, 'A. ' + id + ' : ' + n + ' gommes proposées');
  ok(A.tyres.length >= 22, 'A. gommes proposées : ' + A.tyres.length + ' disciplines');
  for (const c of A.cal) {
    const us = US.includes(c.disc), re = BAD[c.id] || (us && c.id !== 'indy' ? BAD.us : null), names = [...new Set(c.out.map((o) => o[0]))];
    const wrong = re ? names.filter((n) => re.test(n)) : [], wet = us ? c.out.filter((o) => o[3] && o[2] > 0).map((o) => o[0]) : [];
    ok(!wrong.length && !wet.length, 'B. ' + c.id + ' : ' + names.length + ' épreuves' + (wrong.length ? ', nom déplacé : ' + wrong.join(', ') : '') + (wet.length ? ', pluie possible : ' + wet.join(', ') : ''));
    const fr = [...new Set(c.out.filter((o) => /^(Grand Prix|E-Prix|Coupe|Trophée|6 Heures|Drift) d/.test(o[0]) && !o[4]).map((o) => o[0]))]; if (fr.length) ok(false, 'B. ' + c.id + ' sans anglais : ' + fr.join(', '));
  }
  for (const [id] of A.tyres) {
    if (only.length && !only.includes(id)) continue;
    const r = await page.evaluate(([id, sec]) => {
      const G = NASDES.Game, AI = NASDES.AI; G.plan.comp = 0; G.profile.setup.comp = 0; G.raceDiscId = id; G.trackOverride = DISC[id].tracks[0]; G.player._autoOn = false; G.startRace(3);
      G.profile.setup.comp = 1; AI.make(G.player, G.rng, 0, false); G.player.ctrl = G.playerCtrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, 0, false); return AI.control(c, d, G); };
      const keys = new Set(), comps = new Set(G.cars.filter((c) => !c.absent).map((c) => c.comp)), plan = G.plan.comp;
      for (let i = 0; i < 60 * 60 && !(G.race.state === 'green' && !G.race.rolling); i++) G.update(1 / 60);
      for (let i = 0; i < 60 * sec; i++) G.update(1 / 60);
      Chatter.radio('fuelLow', { n: 1 }, 3); Chatter.radio('yellow', null, 3); for (let i = 0; i < 30; i++) G.update(1 / 60);          // un message d'ingénieur, puis un de la direction de course
      for (const e of Chatter.journal) if (e.ch === 'R' && e.ev === 'post') keys.add(e.key);
      const vis = (e) => !!e && getComputedStyle(e).display !== 'none', sector = vis(document.getElementById('lapSec')) || vis(document.getElementById('chrono'));
      MFD.toggle(G); const tabs = document.querySelectorAll('#mfd [data-mf^="p:"]').length; for (let i = 0; i < 6; i++) MFD.nav(G, 'next'); MFD.close(G);
      G.render(); return { keys: [...keys], comps: [...comps], plan, sector, tabs, state: G.race.state, tire: document.getElementById('tirePct').textContent };
    }, [id, sec]);
    if (shots) await page.screenshot({ path: path.join(shots, id + '.jpg'), type: 'jpeg', quality: 85 });
    const free = CHOICE.includes(id), radio = NONE.includes(id) ? !r.keys.length : ONEWAY.includes(id) ? r.keys.includes('yellow') && r.keys.every((k) => CONTROL.includes(k)) : r.keys.includes('fuelLow');
    ok(free || (r.comps.every((k) => k === 1) && r.plan === 1), 'C. ' + id + ' : gommes ' + r.comps + ', plan ' + r.plan + ', « ' + r.tire + ' »');
    if (r.state === 'green') { ok(radio, 'C. ' + id + ' : radio ' + (r.keys.join(' ') || 'muette')); ok(r.tabs === (NONE.includes(id) || ONEWAY.includes(id) ? 4 : 5) - (NOSTOP.includes(id) ? 1 : 0) - (id === 'derby' ? 2 : 0), 'C. ' + id + ' : ' + r.tabs + ' pages'); ok(r.sector === !NOSEC.includes(id), 'C. ' + id + ' : secteurs ' + (r.sector ? 'affichés' : 'cachés')); }
    else console.log('       C. ' + id + ' : course déjà finie (' + r.state + ')');
  }
  ok(!errs.length, 'erreurs de page : ' + (errs[0] || 'aucune'));
  await br.close(); L.close(); console.log('\n' + (bad ? bad + ' défaut(s)' : 'Tout passe')); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

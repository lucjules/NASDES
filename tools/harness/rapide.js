#!/usr/bin/env node
'use strict';
/* Le mode rapide des bancs (docs/TESTS-RAPIDES.md) donne-t-il les mêmes courses que le jeu complet ? Chaque discipline court sur son premier
   circuit, avec la même graine, dans deux processus : jeu complet (dessin et décor) et mode rapide (OVALIA_RAPIDE=2, ni dessin ni décor).
   La position et la vitesse de toutes les voitures, relevées deux fois par seconde, doivent être les mêmes au bit près ; le banc vérifie aussi
   que le mode rapide est vraiment actif (décor absent), sinon la comparaison ne prouverait rien.
   Usage : node tools/harness/rapide.js [--sec=20] [--only=gp,kart] [--part=1/2] [--tous (tous les circuits de chaque discipline)]   Code de sortie 1 au premier écart. */
const L = require('./lib.js'), cp = require('child_process'), crypto = require('crypto');
const arg = (k, d) => { const a = process.argv.find((x) => x === '--' + k || x.startsWith('--' + k + '=')); return a ? (a.includes('=') ? a.split('=').slice(1).join('=') : '1') : d; };
const sec = +arg('sec', 20), only = arg('only', '').split(',').filter(Boolean), [PI, PN] = arg('part', '1/1').split('/').map(Number);
async function courses() {
  const br = await L.browser(), storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3 }, meta: { tuto: 1 } }) }, out = {};
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage });
  const list = (await page.evaluate((tous) => DISCIPLINES.flatMap((d) => (tous ? d.tracks : d.tracks.slice(0, 1)).map((t) => [d.id, t])), !!arg('tous', ''))).filter((x) => !only.length || only.includes(x[0])).filter((x, i) => i % PN === PI - 1);
  /* toutes les courses dans un seul appel : sinon la boucle normale du jeu avance entre deux courses, plus ou moins selon la vitesse de la
     machine, et la course suivante garde une trace de la précédente */
  const res = await page.evaluate(([list, sec]) => list.map(([d, t]) => {
    const N = window.NASDES, G = N.Game; G.raceDiscId = d; G.trackOverride = t; G.startRace(3); let s = '', n = 0;
    N.AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, dt) => N.AI.control(c, dt, G);
    for (let i = 0; i < sec * 60; i++) { G.update(1 / 60); if (i % 30 === 0) s += G.cars.filter((c) => !c.absent).map((c) => [c.x, c.z, c.vx, c.vz, c.dmg]).join() + '\n'; }
    G.envGroup.traverse(() => n++); return { s, n, sans: !!window.__sansDecor };
  }), [list, sec]);
  const md5 = (x) => crypto.createHash('md5').update(x).digest('hex');
  res.forEach((r, i) => { out[list[i].join(' · ')] = { h: md5(r.s), n: r.n, sans: r.sans, l: r.s.split('\n').map((x) => md5(x).slice(0, 6)) }; });
  await br.close(); L.close(); return { out, errs };
}
if (process.env.RAPIDE_FILS) courses().then((r) => process.stdout.write(JSON.stringify(r), () => process.exit(0)), (e) => { console.error(e); process.exit(2); });
else (async () => {
  const fils = (mode) => new Promise((ok, ko) => { const p = cp.spawn(process.execPath, process.argv.slice(1), { env: Object.assign({}, process.env, { RAPIDE_FILS: '1', OVALIA_RAPIDE: mode }), stdio: ['ignore', 'pipe', 'inherit'] }); let t = ''; p.stdout.on('data', (d) => { t += d; }); p.on('close', (c) => { try { ok(JSON.parse(t.slice(t.indexOf('{"out"')))); } catch (e) { ko(new Error('mode ' + mode + ' : code ' + c)); } }); });
  const [a, b] = await Promise.all([fils('0'), fils('2')]); let bad = 0;
  for (const k in a.out) {
    const x = a.out[k], y = b.out[k], i = x.l.findIndex((h, j) => h !== y.l[j]), pb = x.h !== y.h ? 'courses différentes dès ' + i / 2 + ' s' : x.sans || !y.sans || y.n > x.n / 3 ? 'mode rapide inactif (' + x.n + ' → ' + y.n + ' objets de décor)' : '';
    if (pb) bad++; console.log((pb ? 'ÉCHEC  ' : 'OK     ') + k + (pb ? ' : ' + pb : ''));
  }
  for (const e of a.errs.concat(b.errs)) { bad++; console.log('ÉCHEC  erreur de page : ' + e); }
  console.log(bad ? bad + ' échec(s)' : 'TOUT PASSE · ' + Object.keys(a.out).length + ' courses identiques au bit près'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

#!/usr/bin/env node
'use strict';
/* Vrais temps au tour (js/05zt-tours.js) : un pilote moyen (niveau 0,6), seul en piste, dans chaque catégorie et sur chaque circuit.
   Ils servent à tout ce que le joueur lit : nombre de tours d'une course « 5 min », minutes affichées, médailles du contre-la-montre.
   Le temps de référence d'avant (lapRef) avait été réglé une fois puis laissé : des voitures plus rapides l'avaient rendu faux de 5 à 35 %.
     node tools/audit/tours-vrais.js                contrôle un circuit sur quatre ; échec au-delà de 6 % d'écart, ou si un circuit manque
     node tools/audit/tours-vrais.js --pas=1        contrôle tout (5 min)
     node tools/audit/tours-vrais.js --ecrire       mesure tout et récrit le fichier (après un changement de conduite ou un nouveau circuit)
     node tools/audit/tours-vrais.js --ecrire --que=kart:halle,cinema   seulement ces circuits-là ; les autres temps ne bougent pas */
const fs = require('fs'), path = require('path'), L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x === '--' + k || x.startsWith('--' + k + '=')); return a ? a.split('=')[1] || '1' : d; };
const WRITE = !!arg('ecrire', ''), STEP = WRITE ? 1 : +arg('pas', 4), FILE = path.join(__dirname, '..', '..', 'js', '05zt-tours.js');
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3 }, meta: { tuto: 1 } }) };
const one = ([d, t, ph]) => {
  const G = NASDES.Game, q = Save.quick.last; q.cat = Object.keys(CAT).find((c) => CAT[c].disc === d); q.track = t; q.rules = 'simple'; delete q.era;
  G.hideTitle(); G.endSpecial(); G.setMode('quick'); G.profile.opt.phys = q.phys = ph; G.trackOverride = t; G.raceDiscId = d; G.startRace(3);
  const a = G.cars.find((x) => x.ai && !x.absent && x !== G.player && (!DISC[d].multi || x.kind === G.player.kind)); a.ai.skill = 0.6; return Qualy.solo(G, a).t;
};
const med = (v) => v.sort((a, b) => a - b)[v.length >> 1];
const QUE = arg('que', '');          // discipline:circuit,circuit
(async () => {
  if (QUE) {
    const [d, l] = QUE.split(':'), br = await L.browser(), { page } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: SAVE }); let src = fs.readFileSync(FILE, 'utf8');
    for (const t of l.split(',')) {
      const got = +(await page.evaluate(one, [d, t, 0])).toFixed(1), re = new RegExp('^(  ' + d + ': \\{.*?\\b' + t + ': )[\\d.]+', 'm'); console.log(d + ':' + t + ' ' + got + ' s');
      if (WRITE) src = re.test(src) ? src.replace(re, '$1' + got) : src.replace(new RegExp('^(  ' + d + ': \\{.*?)( \\},?)$', 'm'), '$1, ' + t + ': ' + got + '$2');
    }
    if (WRITE) fs.writeFileSync(FILE, src); await br.close(); L.close && L.close(); return process.exit(0);
  }
  const br = await L.browser(), { page } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: SAVE });
  const discs = await page.evaluate(() => [...new Set(Object.values(CAT).map((k) => k.disc))].filter((d) => DISC[d]).map((d) => [d, DISC[d].tracks.filter((t) => TRACKS[t] && !TRACKS[t].user)]));
  const out = {}, real = {}; let bad = 0, n = 0, worst = 0;
  for (const [d, T] of discs) for (const [i, t] of T.entries()) {
    const want = await page.evaluate(([d, t]) => (TOURS[d] && TOURS[d][t]) || 0, [d, t]);
    if (!want && !WRITE) { bad++; console.log('ÉCHEC ' + d + ':' + t + ' : pas de temps au tour (lancer --ecrire)'); continue; }
    if ((n++) % STEP) continue;
    const got = await page.evaluate(one, [d, t, 0]); (out[d] = out[d] || {})[t] = +got.toFixed(1);
    if (WRITE) { if (i % Math.max(1, Math.floor(T.length / 3)) === 0) (real[d] = real[d] || []).push(await page.evaluate(one, [d, t, 2]) / got); continue; }
    const e = got / want - 1; worst = Math.max(worst, Math.abs(e)); if (Math.abs(e) > 0.06) { bad++; console.log('ÉCHEC ' + d + ':' + t + ' : ' + got.toFixed(1) + ' s en piste, ' + want + ' s annoncées'); }
  }
  if (WRITE) {
    const src = "'use strict';\n/* Vrais temps au tour, en secondes : un pilote moyen seul en piste, en conduite Arcade, par discipline et par circuit. Fichier écrit par\n   tools/audit/tours-vrais.js --ecrire (ne pas le corriger à la main). TOUR_REAL : ce que la conduite Réaliste ajoute (la Simulation : 1 %) */\nconst TOURS = {\n" +
      Object.entries(out).map(([d, o]) => '  ' + d + ': { ' + Object.entries(o).map(([t, v]) => t + ': ' + v).join(', ') + ' }').join(',\n') + '\n};\nconst TOUR_REAL = { ' + Object.entries(real).map(([d, v]) => d + ': ' + med(v).toFixed(2)).join(', ') + ' };\n';
    fs.writeFileSync(FILE, src); console.log('écrit : ' + Object.keys(out).length + ' disciplines, ' + n + ' temps');
  } else console.log(bad ? bad + ' échec(s)' : 'ok    ' + Math.ceil(n / STEP) + ' temps au tour justes, écart au plus ' + (worst * 100).toFixed(1) + ' %');
  await br.close(); L.close && L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

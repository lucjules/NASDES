#!/usr/bin/env node
'use strict';
/* Temps au tour sur chaque surface (SOL_K, js/05zu-sols.js) : ce qu'il faut ajouter au temps prévu par l'adhérence seule, par catégorie et par circuit.
   La boue ou le sable freinent aussi la voiture, et une voiture lourde, peu puissante ou sur un ovale relevé bien plus qu'une autre : le modèle ne le voit pas.
   Même mesure que tours-vrais.js : un pilote moyen, seul en piste.
     node tools/audit/sols-vrais.js             contrôle un circuit sur vingt ; échec au-delà de 5 % d'écart
     node tools/audit/sols-vrais.js --ecrire --que=gt:cypres,kart:kart1   seulement ces circuits-là
     node tools/audit/sols-vrais.js --ecrire    mesure tout (un quart d'heure) et récrit le fichier, après un changement de conduite ou de surface */
const fs = require('fs'), path = require('path'), L = require('../harness/lib.js');
const WRITE = process.argv.includes('--ecrire'), FILE = path.join(__dirname, '..', '..', 'js', '05zu-sols.js'), PAR = 4;
(async () => {
  const br = await L.browser(), P = []; for (let i = 0; i < PAR; i++) P.push((await L.open(br, 'menu=0&fixedres=1&seed=1')).page);
  const jobs = await P[0].evaluate(() => [...new Set(Object.values(CAT).map((k) => k.disc))].filter((d) => TOURS[d] && !/^(derby|monster|drift)$/.test(d)).flatMap((d) => DISC[d].tracks.filter((x) => TRACKS[x] && TOURS[d][x] && Versions.surfaces(x, d).length > 1).map((t) => [d, t])));
  const QUE = (process.argv.find((x) => x.startsWith('--que=')) || '').slice(6).split(',').filter(Boolean);
  const todo = QUE.length ? jobs.filter((j) => QUE.includes(j.join(':'))) : WRITE ? jobs.slice() : jobs.filter((_, i) => i % 20 === 7), n = todo.length, out = QUE.length ? await P[0].evaluate(() => SOL_K) : {}; let bad = 0, worst = 0;
  await Promise.all(P.map(async (page) => {
    while (todo.length) {
      const [d, t] = todo.shift(), r = await page.evaluate(([d, t]) => {
        const G = NASDES.Game, q = Save.quick.last, tour = (t, sk) => { q.cat = Object.keys(CAT).find((c) => CAT[c].disc === d); q.track = Versions.base(t); q.rules = 'simple'; delete q.era; G.hideTitle(); G.endSpecial(); G.setMode('quick'); G.profile.opt.phys = q.phys = 0; G.profile.opt.vif = 0; G.trackOverride = t; G.raceDiscId = d; G.startRace(3); const a = G.cars.find((x) => x.ai && !x.absent && x !== G.player && (!DISC[d].multi || x.kind === G.player.kind)); a.ai.skill = sk || 0.6; return Qualy.solo(G, a).t; };
        const ref = tour(t); return Object.keys(SOLS).map((k) => { const id = t + '_' + k; if (!TRACKS[id]) return [1, 1]; let v = tour(id); if (!(v / ref / (TRACKS[id].tourK / (TRACKS[t].tourK || 1)) < 1.13)) v = Math.min(v || 1e9, ...[0.5, 0.7, 0.85].map((x) => tour(id, x) || 1e9));          // un tête-à-queue dans le tour mesuré : on recommence
          return [v / ref / (TRACKS[id].tourK / (TRACKS[t].tourK || 1)), typeof SOL_K === 'undefined' ? 1 : solLent(d, t, k)]; });
      }, [d, t]);
      (out[d] = out[d] || {})[t] = r.map((x) => Math.round(Math.min(1.5, x[0] || 1) * 1000) - 1000);
      if (!WRITE) r.forEach((x, i) => { const e = Math.min(1.5, x[0] || 1) / x[1] - 1; worst = Math.max(worst, Math.abs(e)); if (!(Math.abs(e) <= 0.05)) { bad++; console.log('ÉCHEC ' + d + ' · ' + t + ' · surface ' + (i + 1) + ' : ' + x[0].toFixed(3) + ' en piste, ' + x[1].toFixed(3) + ' écrit'); } });
    }
  }));
  if (WRITE) {
    const med = (v) => v.sort((a, b) => a - b)[v.length >> 1], D = [...new Set(jobs.map((j) => j[0]))];
    fs.writeFileSync(FILE, `'use strict';
/* Ce que chaque surface ajoute au temps au tour prévu par l'adhérence seule, en millièmes, par discipline et par circuit, dans l'ordre de SOLS
   (neige, glace, boue, sable, gravier, herbe) ; « _ » : valeur du milieu, pour un circuit sans mesure.
   Fichier écrit par tools/audit/sols-vrais.js --ecrire (ne pas le corriger à la main) ; lu par lapReal (15c-rules.js) */
const SOL_K = {
${D.map((d) => '  ' + d + ': { _: [' + [0, 1, 2, 3, 4, 5].map((i) => med(Object.keys(out[d]).filter((t) => t !== '_').map((t) => out[d][t]).map((v) => v[i]))).join(',') + '], ' + jobs.filter((j) => j[0] === d).map((j) => j[1] + ': [' + out[d][j[1]].join(',') + ']').join(', ') + ' }').join(',\n')}
};
const solLent = (d, lieu, surf) => { const S = SOL_K[d], v = S && (S[lieu] || S._), i = Object.keys(SOLS).indexOf(surf); return v && i >= 0 ? 1 + v[i] / 1000 : 1; };
`); console.log('écrit : ' + n + ' circuits');
  } else console.log(bad ? bad + ' échec(s)' : 'ok    temps justes sur les six surfaces, écart au plus ' + (worst * 100).toFixed(1) + ' %');
  await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

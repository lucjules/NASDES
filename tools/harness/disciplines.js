#!/usr/bin/env node
'use strict';
/* Captures des 22 disciplines (refonte R16, audit final) : pour chacune, une course sur son premier circuit (graine 3), quelques
   secondes en pilote automatique, puis deux images : la vue de course, avec l'affichage, et un gros plan de la voiture du joueur
   en mode photo. Relève les erreurs de la page, l'état de la course, la place et le nombre de voitures.
   Usage : node tools/harness/disciplines.js --out=dossier [--level=4] [--sec=10] [--lang=fr|en] [--only=gp,stock] [--part=1/2] */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const [PI, PN] = arg('part', '1/1').split('/').map(Number);          // --part=2/3 : le deuxième tiers de la liste (plusieurs machines ou plusieurs processus)
const out = arg('out', 'disciplines-out'), lv = +arg('level', 4), sec = +arg('sec', 10), lang = arg('lang', 'fr'), only = arg('only', '').split(',').filter(Boolean);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser(), rows = [];
  const opts = { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: lv, qv: 3 }, meta: { tuto: 1 } }) }, viewport: { width: 1280, height: 720 }, locale: lang === 'en' ? 'en-US' : 'fr-FR', timeout: 120000 };
  /* une seule page pour toute la liste : l'ouvrir (et préparer la carte graphique simulée) prenait plus de temps que la course. En mode rapide, le dessin
     s'arrête pendant les captures : sinon la boucle du jeu redessine la scène sans arrêt derrière elles */
  const o = await L.open(br, 'menu=0&fixedres=1&seed=3', opts), { page, errs } = o;
  const list = await page.evaluate(() => DISCIPLINES.map((d) => ({ id: d.id, name: T(d.name), track: d.tracks[0] })));
  const photo = async (nom, quality) => { await page.evaluate(() => { window.__image = true; const G = NASDES.Game; for (let i = 0; i < 3; i++) G.render(); window.__image = false; }); await page.screenshot({ path: path.join(out, nom + '.jpg'), type: 'jpeg', quality }); };
  for (const D of list.filter((d, i) => i % PN === PI - 1)) {
    if (only.length && !only.includes(D.id)) continue;
    errs.length = 0;
    await page.evaluate(([id, tid]) => { window.__image = true; const G = NASDES.Game; if (Photo.on) G.closePhoto(); G.raceDiscId = id; G.trackOverride = tid; G.startRace(3); }, [D.id, D.track]);
    const r = await L.sim(page, sec, { drawEvery: 0 });
    await photo(D.id + '-course', 85);
    await page.evaluate(() => { const G = NASDES.Game, c = G.player; Photo.begin(c); const ph = document.getElementById('photo'); if (ph) ph.style.visibility = 'hidden'; Photo.yaw = c.th + 0.75; Photo.pitch = 0.16; Photo.dist = c.kind === 'truck' || c.kind === 'monster' ? 8 : c.kind === 'kart' || c.kind === 'mower' ? 4.2 : 6; });
    await photo(D.id + '-gros-plan', 88);
    const row = { id: D.id, name: D.name, track: D.track, state: r.state, t: r.t, rank: r.rank, cars: r.cars, errors: errs.length, err0: errs[0] || r.err || '' };
    rows.push(row);
    console.log(D.id.padEnd(7), D.track.padEnd(11), (r.state + ' t=' + r.t + ' s').padEnd(18), 'P' + r.rank + '/' + r.cars, errs.length || r.err ? 'ERREUR ' + (errs[0] || r.err) : 'ok');
  }
  fs.writeFileSync(path.join(out, 'disciplines.json'), JSON.stringify(rows, null, 1));
  const bad = rows.filter((x) => x.errors || x.err0);
  console.log('\n' + rows.length + ' disciplines · ' + (bad.length ? bad.length + ' en erreur' : 'aucune erreur'));
  await br.close(); L.close();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

#!/usr/bin/env node
'use strict';
/* Banc des niveaux graphiques (finitions, chantier 4) : chaque niveau doit coûter nettement plus que le précédent, par marches régulières.
   Pour chaque niveau (Ultra bas → Hyper Max) et chaque course : l'IA pilote quelques secondes, puis on mesure le temps d'une image
   (mise à jour + dessin, après avoir vidé la file de la carte graphique), médiane sur --frames images.
   L'écran simulé est « haute définition » (--dpr=2, comme un portable ou un téléphone récent) : la résolution de chaque niveau compte.
   Le rendu est logiciel (SwiftShader) : les temps absolus ne veulent rien dire, mais leur RAPPORT au niveau Moyen donne le coût relatif.
   Cibles (Moyen = 1) : Ultra bas 0,15 · Bas 0,4 · Moyen 1 · Haut 1,5 · Très haut 2,2 · Hyper 3,1 · Hyper Max 4,4 (environ ×1,4 à chaque cran au-dessus de Moyen).
   Vérifie : chaque niveau coûte au moins 8 % de plus que le précédent ; Ultra bas coûte au plus 40 % de Moyen.
   Usage : node tools/harness/niveaux.js [--discs=gp:road,stock:short] [--levels=1,2,3,4,5,6,7] [--frames=16] [--sec=4] [--w=640 --h=360 --dpr=2] [--json=fichier]
   Code de sortie 1 si un niveau ne coûte pas plus que le précédent. */
const L = require('./lib.js'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const discs = arg('discs', 'gp:road,stock:short').split(','), levels = arg('levels', '1,2,3,4,5,6,7').split(',').map(Number);
const frames = +arg('frames', 16), sec = +arg('sec', 4), W = +arg('w', 640), H = +arg('h', 360), DPR = +arg('dpr', 2), JSONF = arg('json', '');
const NAMES = ['Auto', 'Ultra bas', 'Bas', 'Moyen', 'Haut', 'Très haut', 'Hyper', 'Hyper Max'], CIBLE = [0, 0.15, 0.4, 1, 1.5, 2.2, 3.1, 4.4];
(async () => {
  const br = await L.browser(), ms = {}, info = {};
  let bad = 0;
  for (const lv of levels) for (const dt of discs) {
    const [disc, tid] = dt.split(':');
    const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: lv, qv: 4, weather: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) };
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage, viewport: { width: W, height: H }, dpr: DPR, timeout: 120000 });
    await page.evaluate(([disc, tid]) => { const G = NASDES.Game; G.raceDiscId = disc; G.trackOverride = tid; G.startRace(3); }, [disc, tid]);
    const r = await L.sim(page, sec, { drawEvery: 0, auto: true });
    const m = await page.evaluate((n) => {
      const G = NASDES.Game, gl = G.renderer.getContext(), px = new Uint8Array(4), t = [];
      const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (let i = 0; i < 6; i++) { G.update(1 / 60); G.render(); sync(); }          // chauffe
      for (let i = 0; i < n; i++) { sync(); const a = performance.now(); G.update(1 / 60); G.render(); sync(); t.push(performance.now() - a); }
      t.sort((x, y) => x - y); const cv = G.renderer.domElement;
      return { ms: t[t.length >> 1], px: cv.width + '×' + cv.height, q: G.profile.opt.quality };
    }, frames);
    if (errs.length || r.err) { bad++; console.log('ERREUR', NAMES[lv], dt, (errs[0] || r.err || '').slice(0, 200)); }
    if (m.q !== lv) { bad++; console.log('ERREUR : niveau demandé ' + lv + ', niveau lu ' + m.q); }
    (ms[lv] = ms[lv] || {})[dt] = m.ms; info[lv] = m.px;
    await ctx.close();
  }
  await br.close(); L.close();
  /* coût relatif : moyenne, sur les courses, du rapport au niveau Moyen (3) de la même course */
  const ref = ms[3], rel = {};
  for (const lv of levels) rel[lv] = ref ? discs.reduce((a, d) => a + ms[lv][d] / ref[d], 0) / discs.length : null;
  console.log('niveau       image        coût (Moyen = 1)   cible   ' + discs.join('  '));
  let prev = null;
  for (const lv of levels) {
    const c = rel[lv], step = prev != null && c != null ? c / prev : null;
    console.log(NAMES[lv].padEnd(12), String(info[lv]).padEnd(12), (c == null ? '?' : c.toFixed(2)).padStart(6) + (step ? '  (×' + step.toFixed(2) + ')' : '         '), String(CIBLE[lv]).padStart(8), '  ' + discs.map((d) => ms[lv][d].toFixed(1) + ' ms').join('  '));
    if (step != null && step < 1.08) { bad++; console.log('  ✗ ' + NAMES[lv] + ' ne coûte pas assez de plus que le niveau d\'avant (×' + step.toFixed(2) + ', il faut au moins ×1,08)'); }
    prev = c;
  }
  if (rel[1] != null && rel[1] > 0.4) { bad++; console.log('  ✗ Ultra bas coûte ' + rel[1].toFixed(2) + ' × Moyen (au plus 0,4)'); }
  if (JSONF) fs.writeFileSync(JSONF, JSON.stringify({ ms, rel, px: info }, null, 1));
  console.log(bad ? 'ÉCHEC (' + bad + ')' : 'TOUT PASSE');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

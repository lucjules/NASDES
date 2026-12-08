#!/usr/bin/env node
'use strict';
/* Banc de captures : une image par (circuit, niveau graphique), après quelques secondes de course en pilote automatique.
   Usage : node tools/harness/shots.js --out=dossier [--tracks=short:stock,kart1:kart] [--levels=2,4,6] [--sec=12] [--w=1280 --h=720] [--sky=day]
           [--opt=r2:0,fxBloom:0] (options ajoutées à la sauvegarde) [--tag=avant] (suffixe des fichiers)
   Écrit aussi stats.json : triangles, appels de dessin, géométries et textures en mémoire (comptes fiables en rendu logiciel). */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', 'shots'), tracks = arg('tracks', 'short:stock,road:stock,kart1:kart,col:gt,glace:stock').split(','), levels = arg('levels', '2,4,6').split(',').map(Number);
const sec = +arg('sec', 12), W = +arg('w', 1280), H = +arg('h', 720), sky = arg('sky', ''), tag = arg('tag', '');
const extra = {}; for (const kv of arg('opt', '').split(',').filter(Boolean)) { const [k, v] = kv.split(':'); extra[k] = +v; }
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser(), stats = [];
  for (const lv of levels) for (const td of tracks) {
    const [tid, disc] = td.split(':');
    const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: lv, qv: 3 }, extra), meta: { tuto: 1 } }) };
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage, viewport: { width: W, height: H } });
    const ok = await page.evaluate(([tid, disc, sky]) => { const G = NASDES.Game; if (!NASDES.TRACKS[tid]) return 'circuit inconnu'; G.raceDiscId = disc || null; G.trackOverride = tid; if (sky) G.raceSky = () => sky; G.startRace(3); return G.race.state; }, [tid, disc, sky]);          // --sky : ambiance imposée (jour, aube, crépuscule, nuit…)
    const r = await L.sim(page, sec, { drawEvery: 0 });
    const f = path.join(out, tid + '-L' + lv + (sky ? '-' + sky : '') + (tag ? '-' + tag : '') + '.png');
    const info = await page.evaluate(() => { const G = NASDES.Game, R = G.renderer.info; R.autoReset = false; R.reset(); G.render(); const o = { tri: R.render.triangles, calls: R.render.calls, geo: R.memory.geometries, tex: R.memory.textures, lvl: G.profile.opt.quality }; R.autoReset = true; return o; });
    await page.screenshot({ path: f });
    stats.push(Object.assign({ track: tid, disc, level: lv, sky, tag, start: ok, errors: errs.length, err0: errs[0] || r.err || '' }, info, { t: r.t }));
    console.log(tid, 'L' + lv, JSON.stringify(info), errs.length ? 'ERREURS ' + errs[0] : '', r.err || '');
    await ctx.close();
  }
  fs.writeFileSync(path.join(out, 'stats' + (sky ? '-' + sky : '') + (tag ? '-' + tag : '') + '.json'), JSON.stringify(stats, null, 1));
  await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

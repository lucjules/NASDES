#!/usr/bin/env node
'use strict';
/* Inventaire du contenu tel que le jeu le voit : circuits (longueur, largeur, décor), disciplines et leurs circuits, catégories et calendriers.
   Usage : node tools/harness/inventory.js [--out=inventaire.json] */
const L = require('./lib.js'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
(async () => {
  const br = await L.browser(); const { page } = await L.open(br, 'menu=0&fixedres=1');
  const inv = await page.evaluate(() => {
    const N = window.NASDES, len = (d) => d.segs.reduce((L, g) => L + (g[0] === 'S' ? g[1] : Math.abs(g[1]) * Math.PI / 180 * g[2]), 0);
    const tracks = Object.values(N.TRACKS).map((d) => ({ id: d.id, name: d.name, len: Math.round(len(d)), width: d.width, bank: d.bankDeg, theme: d.theme || '', surface: d.surface || 'asphalt', relief: !!(d.hills || d.bumps || d.prof), bridge: !!d.bridge, tunnels: !!d.tunnels }));
    const discs = N.DISCIPLINES.map((d) => ({ id: d.id, name: d.name, body: d.body, tracks: d.tracks.slice(), k: d.k }));
    const cats = N.CATEGORIES.map((c) => ({ id: c.id, name: c.name, disc: c.disc, open: !!c.open, eco: c.eco, cond: c.cond || '' }));
    return { tracks, discs, cats };
  });
  const f = arg('out', ''); if (f) fs.writeFileSync(f, JSON.stringify(inv, null, 1));
  console.log(inv.tracks.length + ' circuits · ' + inv.discs.length + ' disciplines · ' + inv.cats.length + ' catégories');
  for (const t of inv.tracks) console.log(' ', t.id.padEnd(12), String(t.len).padStart(5) + ' m', 'l=' + t.width, t.theme, t.surface);
  await br.close(); L.close();
})();

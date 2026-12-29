#!/usr/bin/env node
'use strict';
/* Empreinte de tous les circuits : longueur, forme, hauteurs, dévers, bords, recherche d'une position avec et sans indice.
   À lancer avant et après un changement de js/03-track.js : les circuits qui ne devaient pas bouger doivent donner les mêmes lignes.
   Usage : node tools/audit/empreinte.js > apres.txt            le jeu de ce dossier
           node tools/audit/empreinte.js --avec=/autre/dossier   compare avec une autre copie du jeu (git worktree add /tmp/avant origin/main) ; code 1 si un circuit commun a changé */
const path = require('path'), arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
async function lire(root) {
  const L = require(path.join(root, 'tools/harness/lib.js')), br = await L.browser(), { page } = await L.open(br, 'menu=0&fixedres=1&seed=5', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }), 'ovalia.welcome.v1': '1' }, viewport: { width: 320, height: 180 } });
  const r = await page.evaluate(() => {
    const out = {}, buf = new DataView(new ArrayBuffer(8)), f = {}, p = {};
    for (const id of Object.keys(TRACKS)) {
      if (TRACKS[id].user) continue; let a = 0x811c9dc5, b = 0x1000193, n = 0; const put = (x) => { buf.setFloat64(0, x); for (let k = 0; k < 8; k += 4) { const u = buf.getUint32(k); a = Math.imul(a ^ u, 16777619) >>> 0; b = Math.imul((b + u) >>> 0, 2654435761) >>> 0; } n++; };
      Track.configure(TRACKS[id]); put(Track.total); put(Track.closeErr); let g = 7; const rnd = () => { g = (Math.imul(g, 1103515245) + 12345) >>> 0; return g / 4294967296; };
      for (let s = 0; s < Track.total; s += 3.7) { Track.frame(s, f); for (const k of ['x', 'z', 'th', 'lx', 'lz', 'bank']) put(f[k]); put(Track.elevAt(s)); put(Track.slopeAt(s)); put(Track.radiusAt(s) === Infinity ? -1 : Track.radiusAt(s)); }
      for (let k = 0; k < 3000; k++) { const s = rnd() * Track.total; Track.frame(s, f); const l = (rnd() - 0.5) * 60, x = f.x + f.lx * l, z = f.z + f.lz * l; for (const h of [undefined, s, s + (rnd() - 0.5) * 300]) { Track.project(x, z, p, h); put(p.s); put(p.lat); put(p.th); } }
      out[id] = a.toString(16) + b.toString(16) + ' ' + n;
    }
    return out;
  }); await br.close(); L.close(); return r;
}
(async () => {
  const moi = await lire(path.join(__dirname, '..', '..')), autre = arg('avec', '');
  if (!autre) { for (const k of Object.keys(moi).sort()) console.log(k + ' ' + moi[k]); process.exit(0); }
  const lui = await lire(path.resolve(autre)), c = Object.keys(lui).filter((k) => moi[k]), dif = c.filter((k) => moi[k] !== lui[k]);
  console.log(c.length + ' circuits comparés, ' + dif.length + ' différent(s)' + (dif.length ? ' : ' + dif.join(', ') : '') + ' ; nouveaux ici : ' + (Object.keys(moi).filter((k) => !lui[k]).join(', ') || 'aucun') + ' ; disparus : ' + (Object.keys(lui).filter((k) => !moi[k]).join(', ') || 'aucun')); process.exit(dif.length ? 1 : 0);
})();

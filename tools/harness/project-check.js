#!/usr/bin/env node
'use strict';
/* Banc de la projection (refonte R0) : `Track.project` (version élaguée) doit rendre EXACTEMENT le même résultat que
   `Track.projectRef` (l'ancienne boucle sur tous les segments), au bit près, sur tous les circuits.
   Points tirés au hasard (graine fixe) : sur la piste, dans les bas-côtés, loin dehors, près des jonctions de segments ;
   indice `hint` juste, voisin, faux, absent. Mesure aussi le temps des deux versions.
   Usage : node tools/harness/project-check.js [--n=4000] [--tracks=inter,eight]   Code de sortie 1 s'il y a un écart. */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const n = +arg('n', 4000), only = arg('tracks', '');
(async () => {
  const br = await L.browser();
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1');
  const res = await page.evaluate(([n, only]) => {
    const TR = window.NASDES.TRACKS, out = []; let seed = 12345;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const ids = Object.keys(TR).filter((id) => !only || only.split(',').includes(id));
    const keys = ['s', 'lat', 'th', 'lx', 'lz', 'bank'];
    for (const id of ids) {
      Track.configure(TR[id]);
      const T = Track.total, f = {}, a = {}, b = {}, pts = [];
      for (let k = 0; k < n; k++) {
        const r = rnd(); let s = rnd() * T;
        if (r < 0.15) { const segs = TR[id].segs; let u = 0; const j = Math.floor(rnd() * segs.length); for (let q = 0; q < j; q++) { const sd = segs[q]; u += sd[0] === 'S' ? sd[1] : Math.abs(sd[1]) * Math.PI / 180 * sd[2]; } s = u - Track.halfL + (rnd() - 0.5) * 0.02; }   // jonction
        Track.frame(s, f);
        const lat = r < 0.6 ? (rnd() - 0.5) * 2 * (Track.HW + 4) : r < 0.85 ? (rnd() - 0.5) * 120 : (rnd() - 0.5) * 900;
        const x = f.x + f.lx * lat, z = f.z + f.lz * lat, h = rnd();
        const hint = h < 0.6 ? s : h < 0.8 ? s + (rnd() - 0.5) * 60 : h < 0.9 ? rnd() * T : null;
        pts.push([x, z, hint]);
      }
      let bad = 0, ex = null;
      for (const [x, z, hint] of pts) {
        Track.project(x, z, a, hint); Track.projectRef(x, z, b, hint);
        for (const k of keys) if (!Object.is(a[k], b[k])) { bad++; if (!ex) ex = { x, z, hint, k, new: a[k], old: b[k] }; break; }
      }
      const time = (fn) => { const t = performance.now(); for (let rep = 0; rep < 5; rep++) for (const [x, z, hint] of pts) fn(x, z, a, hint); return (performance.now() - t) / (5 * pts.length) * 1000; };
      time(Track.project); time(Track.projectRef);
      const usNew = time(Track.project), usOld = time(Track.projectRef);
      out.push({ id, segs: TR[id].segs.length, bad, ex, usNew: +usNew.toFixed(3), usOld: +usOld.toFixed(3) });
    }
    return out;
  }, [n, only]);
  let bad = 0, sn = 0, so = 0;
  for (const r of res) { bad += r.bad; sn += r.usNew; so += r.usOld; console.log(r.id.padEnd(14), String(r.segs).padStart(3), 'segments', r.bad ? 'ÉCARTS ' + r.bad + ' ' + JSON.stringify(r.ex) : 'identique', '·', r.usOld, '→', r.usNew, 'µs'); }
  console.log(`\n${res.length} circuits · ${res.length * n} points · écarts : ${bad} · temps moyen ${(so / res.length).toFixed(3)} → ${(sn / res.length).toFixed(3)} µs (× ${(so / sn).toFixed(2)})`);
  if (errs.length) console.log('Erreurs de page :', errs.slice(0, 5));
  await br.close(); process.exit(bad || errs.length ? 1 : 0);
})();

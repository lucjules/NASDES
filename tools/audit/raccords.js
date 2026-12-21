// Raccordements des virages (audit 8, lot C) : node tools/audit/raccords.js
//   Pour chaque circuit, compare la piste sans raccordement (Track.ease = false) et avec : fermeture de la boucle, nombre de segments,
//   longueur du tour, écart maximal entre les deux axes (chaque point de l'ancien projeté sur le nouveau), plus courte ligne droite, et
//   déplacement des repères du tracé (tour joker, zones de terre, collines, tunnels, rambardes : ils doivent rester en place).
//   « à revoir » : fermeture dégradée, axe déplacé de plus de 3 m ou repère de plus de 6 m.
const L = require('../harness/lib.js');
(async () => {
  const br = await L.browser();
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) }, timeout: 90000 });
  const r = await page.evaluate(() => {
    const T = window.NASDES.Track, out = [];
    for (const id of Object.keys(TRACKS)) {
      const d = TRACKS[id];
      try {
        const feat = () => { const P = [], g = {}, at = (s) => { T.frame(s, g); P.push([g.x, g.z]); };
          if (d.joker) { at(T.sOfU(d.joker.u0)); at(T.sOfU(d.joker.u1)); }
          for (const [a, b] of d.mixed || []) { at(T.sOfU(a)); at(T.sOfU(b)); }
          for (const [u] of d.hills || []) at(T.sOfU(u));
          for (const [i, a, b] of d.tunnels || []) { at(segS(d, i, a)); at(segS(d, i, b)); }
          for (const z of (d.rails && d.rails.zones) || []) { at(segS(d, z[0], 0)); at(segS(d, z[1], 1)); }
          return P; };
        T.ease = false; T.configure(d); const L0 = T.total, n0 = d.segs.length, c0 = T.closeErr; const pts = []; const f = {}; const F0 = feat();
        for (let s = 0; s < L0; s += 10) { T.frame(s, f); pts.push([f.x, f.z]); }
        T.ease = true; T.configure(d); const L1 = T.total, c1 = T.closeErr, n1 = T.easeSegs(d).list.length; const F1 = feat();
        let fmax = 0; F0.forEach((p, k) => { fmax = Math.max(fmax, Math.hypot(p[0] - F1[k][0], p[1] - F1[k][1])); });
        // écart maximal entre les deux tracés : projection de chaque ancien point sur le nouveau
        let dmax = 0; const o = {}; for (const [x, z] of pts) { T.project(x, z, o); dmax = Math.max(dmax, Math.abs(o.lat)); }
        const sMin = Math.min(...T.easeSegs(d).list.filter((q) => q[0] === 'S').map((q) => q[1]));
        out.push({ id, n0, n1, L0: Math.round(L0), L1: Math.round(L1), c0: +c0.toFixed(3), c1: +c1.toFixed(3), dmax: +dmax.toFixed(2), sMin: +sMin.toFixed(1), fn: F0.length, fmax: +fmax.toFixed(1), eased: n1 !== n0 });
      } catch (e) { out.push({ id, err: String(e) }); }
    }
    T.ease = true; return out;
  });
  let bad = 0;
  for (const x of r) { const flag = x.err || x.c1 > x.c0 + 0.05 || x.dmax > 3 || x.fmax > 6 ? '!!' : '  '; if (flag === '!!') bad++; console.log(flag, x.id.padEnd(14), x.err || (x.eased ? 'segments ' + x.n0 + ' → ' + x.n1 + ' · tour ' + x.L0 + ' → ' + x.L1 + ' m · fermeture ' + x.c0 + ' → ' + x.c1 + ' · écart max ' + x.dmax + ' m · plus courte droite ' + x.sMin + ' m' + (x.fn ? ' · repères ' + x.fn + ' : ' + x.fmax + ' m' : '') : 'inchangé')); }
  console.log(r.length + ' circuits · ' + r.filter((x) => x.eased).length + ' avec raccordements · ' + bad + ' à revoir' + (errs.length ? ' · ERR ' + errs.slice(0, 2).join(' / ') : ''));
  await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

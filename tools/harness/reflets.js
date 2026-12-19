#!/usr/bin/env node
'use strict';
/* Banc des reflets (finitions 5) : en Hyper Max, les carrosseries reflètent un cube rendu autour du joueur (demi-flottants), puis
   préfiltré (PMREM). Un seul pixel NaN ou infini dans ce cube, et le flou du préfiltrage l'étale sur tout le cube : les voitures
   deviennent des silhouettes noires cernées de blanc, alors que le décor fautif paraît normal dans la vue de course (un pixel noir).
   Cas trouvé : le relief des matières (04d-look.js, RELIEF et MATREL) faisait normalize(0) là où det est nul.
   Pour chaque circuit : une course démarre, puis un cube de 64 pixels par face est rendu à la place du joueur, la scène telle quelle ;
   on compte les pixels non finis. S'il y en a, les objets de premier niveau sont masqués un à un pour nommer le coupable.
   Usage : node tools/harness/reflets.js [--quality=7] [--tracks=vallees,col] (tous les circuits par défaut) */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const QA = +arg('quality', 7), ONLY = arg('tracks', '');

(async () => {
  const br = await L.browser(), storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: QA, qv: 4 }, meta: { tuto: 1 } }) };
  let list = null, fails = 0;
  for (let i = 0; list === null || i < list.length; i++) {
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage, viewport: { width: 480, height: 270 }, timeout: 90000 });
    if (list === null) {
      list = await page.evaluate(() => { const out = []; for (const d of DISCIPLINES) for (const t of d.tracks) if (!out.some((x) => x[1] === t)) out.push([d.id, t]); return out; });
      if (ONLY) list = ONLY.split(',').map((t) => list.find((x) => x[1] === t) || ['gt', t]);
      if (!list.length) break;
    }
    const [disc, tid] = list[i];
    const r = await page.evaluate(async ([disc, tid]) => {
      const G = NASDES.Game; if (!NASDES.TRACKS[tid]) return { err: 'circuit inconnu' };
      G.raceDiscId = disc; G.trackOverride = tid; G.raceSky = () => 'day'; G.startRace(3);
      for (let k = 0; k < 60; k++) G.update(1 / 60);
      const THREE = NASDES.THREE, R = G.renderer, sc = G.scene, p = G.player, S = 64;
      const rt = new THREE.WebGLCubeRenderTarget(S, { type: THREE.HalfFloatType }), cam = new THREE.CubeCamera(1, 1600, rt), buf = new Uint16Array(S * S * 4);
      cam.position.set(p.x, (p.y || 0) + 1.1, p.z); cam.updateMatrixWorld();
      const bad = () => { cam.update(R, sc); let n = 0; for (let f = 0; f < 6; f++) { R.readRenderTargetPixels(rt, 0, 0, S, S, buf, f); for (let k = 0; k < buf.length; k++) if ((buf[k] & 0x7c00) === 0x7c00) n++; } return n; };
      const out = { n: bad(), who: [] };
      const dive = (grp, depth, ref) => { for (const c of grp.children) { if (!c.visible) continue; c.visible = false; const n = bad(); c.visible = true; if (n >= ref) continue;
        const m = c.material, g = c.geometry; out.who.push((c.name || c.type) + (m ? ' ' + m.type : '') + (g && g.attributes.position ? ' ' + g.attributes.position.count + ' sommets' : '') + ' → ' + n);
        if (c.children.length && depth < 2) dive(c, depth + 1, ref); } };
      if (out.n) {          // les reflets coupés d'abord : sinon les voitures, qui reflètent le cube déjà faux, passent pour la source
        sc.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.envMap) { m.envMap = null; m.needsUpdate = true; } });
        if (typeof WET !== 'undefined') WET.uEnv.value = null; const n0 = bad(); if (n0) dive(sc, 0, n0); else out.who.push('seulement par les reflets (aucune source sans eux)');
      }
      rt.dispose(); return out;
    }, [disc, tid]);
    const ok = !r.err && r.n === 0 && !errs.length;
    if (!ok) fails++;
    console.log((ok ? '  OK    ' : '  ÉCHEC ') + tid.padEnd(12) + (r.err ? r.err : r.n + ' pixel(s) non fini(s)') + (errs.length ? ' · ' + errs.slice(0, 2).join(' / ') : ''));
    for (const w of (r.who || []).slice(0, 6)) console.log('        ' + w);
    await ctx.close();
  }
  console.log(fails ? fails + ' ÉCHEC(S)' : 'TOUT PASSE');
  await br.close(); L.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

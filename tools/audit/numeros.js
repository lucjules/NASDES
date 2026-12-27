#!/usr/bin/env node
'use strict';
/* Audit 8 (lot F, § 2.13) · numéros visibles. Pour chaque silhouette (la voiture du joueur de chaque catégorie, en Hyper Max, détails
   compris), la voiture est rendue hors de la piste sous 17 angles (8 directions autour d'elle, à 12° et à 45° au-dessus de l'horizon,
   plus la vue d'hélicoptère ; à 9 m, plus près pour les petits véhicules). Chaque numéro (portières, toit, nez, dérive… : une grille de 5 × 5 sommets dans la géométrie des numéros) est peint dans sa
   propre couleur, deux fois :
   · A : avec toute la voiture, peinte en noir, devant lui (profondeur) ;
   · B : seul.
   Part visible d'un numéro sous un angle = pixels du chiffre en A / pixels en B. On garde, pour chaque numéro, l'angle où il se voit le
   mieux (au moins 60 pixels en B, sur 768 × 768) : un numéro de portière gauche n'a pas à se voir de droite.
   On veut : pour chaque numéro qui se voit sous au moins un angle, au moins 90 % visible sous son meilleur angle ; et au moins deux
   numéros lisibles par voiture (un de chaque côté ou un sur le dessus). Les pièces rapportées (logos, autocollants de la livrée) sont
   comptées comme la carrosserie : un autocollant posé sur le numéro le cache.
   Usage : node tools/audit/numeros.js [--only=gp,stock] [--shots=dossier (images A des angles retenus)] [--root=chemin du jeu] [--part=1/2] */
const path = require('path'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const root = path.resolve(arg('root', path.join(__dirname, '../..'))), L = require(path.join(root, 'tools/harness/lib.js'));
const [PI, PN] = arg('part', '1/1').split('/').map(Number);          // --part=2/3 : le deuxième tiers de la liste (plusieurs machines ou plusieurs processus)
const only = arg('only', '').split(',').filter(Boolean), shots = arg('shots', '');
const W = 768, MINPX = 60, NEED = 0.9;
(async () => {
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const br = await L.browser();
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=3&menu=0', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 7, qv: 4 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, timeout: 120000 });
  const kinds = await page.evaluate(() => DISCIPLINES.flatMap((d) => [[d.id, d.body || 'stock', d.tracks[0], '']].concat((ERA_BODIES[d.body || 'stock'] || []).map((e, i) => [d.id, (d.body || 'stock') + (MODELES[d.body || 'stock'].length + i), d.tracks[0], i]))));          // « stock3 » : une voiture d'époque (05xa)
  const done = new Set(), rows = []; let fails = 0;
  console.log('Part visible de chaque numéro sous son meilleur angle : livrée de série / livrée la plus chargée (seuil ' + NEED * 100 + ' %)');
  for (const [disc, body, track, era] of kinds) {
    if (done.has(body) || (only.length && !only.includes(body) && !only.includes(disc) && !only.includes(body.replace(/\d$/, '')))) continue; done.add(body); if ((done.size - 1) % PN !== PI - 1) continue;
    const r = await page.evaluate(([disc, track, W, MINPX, wantShots, era]) => {
      const G = NASDES.Game, kd = DISC[disc].body || 'stock';
      if (ERA_BODIES[kd]) { const e = era === '' ? null : ERA_BODIES[kd][era]; Epoques.set(kd, e ? e.id : ''); (G.root.meta.mdl = G.root.meta.mdl || {})[kd] = e ? ERA_BODIES[kd].filter((x) => x.id === e.id).indexOf(e) : 0; }
      G.raceDiscId = disc; G.trackOverride = track; G.startRace(3);
      const p = G.player; p.setNumber ? p.setNumber(88) : 0;
      for (let i = 0; i < 6; i++) { G.update(1 / 60); G.render(); }
      const R = G.renderer, piv = p.pivot, par = piv.parent, sc = new THREE.Scene();
      window.__image = true;          // mode rapide : seules les images mesurées sont dessinées (lib.js)
      const measure = (liv) => {
      const dg = p.decals.geometry, nV = dg.attributes.position.count, Q = Math.round(nV / 25);
      /* une couleur par numéro (grille de 25 sommets) */
      const PAL = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 0.5, 0], [0.5, 0, 1]];
      const col = new Float32Array(nV * 3); for (let i = 0; i < nV; i++) { const c = PAL[Math.min(PAL.length - 1, Math.floor(i / 25))]; col.set(c, i * 3); }
      const hadCol = !!dg.attributes.color; dg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const dm = p.decals.material, map = (Array.isArray(dm) ? dm[0] : dm).map;
      const m0 = Array.isArray(dm) ? dm[0] : dm, decM = new THREE.MeshBasicMaterial({ map, vertexColors: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: m0.polygonOffsetFactor, polygonOffsetUnits: m0.polygonOffsetUnits, side: m0.side });          // même face visible et même décalage que la vraie matière
      /* le reste en noir, avec la découpe (autocollants, logos : leur image et leur seuil de transparence) et le décalage de profondeur
         de sa vraie matière ; ce qui n'écrit pas la profondeur (halo des néons, reflets) ne cache rien */
      const mats = [], blackOf = (m) => { m = Array.isArray(m) ? m[0] : m; if (!m || m.depthWrite === false || m.blending === THREE.AdditiveBlending) return null; const b = new THREE.MeshBasicMaterial({ color: 0x000000, map: m.alphaTest > 0 ? m.map : null, alphaTest: m.alphaTest || 0, polygonOffset: !!m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor || 0, polygonOffsetUnits: m.polygonOffsetUnits || 0, side: m.side }); mats.push(b); return b; };
      const saved = [], hide = new Set();
      piv.traverse((o) => { if (o.isMesh) { saved.push([o, o.material, o.visible]); if (o === p.decals) o.material = decM; else { const b = blackOf(o.material); if (b) o.material = b; else hide.add(o); } } });
      /* la voiture dans son repère (avant : +z, gauche : +x) */
      const pos0 = piv.position.clone(), rot0 = piv.rotation.clone(), sc0 = piv.scale.clone();
      sc.add(piv); piv.position.set(0, 0, 0); piv.rotation.set(0, 0, 0); piv.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(p.bodyMesh), ctr = box.getCenter(new THREE.Vector3());          // la caisse seule (pas les fumées, halos et ombres)
      const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 80), rt = new THREE.WebGLRenderTarget(W, W), buf = new Uint8Array(W * W * 4);
      const bg = sc.background; sc.background = new THREE.Color(0x808080);
      const count = () => {          // pixels de chaque couleur (chiffre plein : canal dominant > 0,6, les autres < 0,35)
        const n = new Array(Q).fill(0);
        for (let i = 0; i < buf.length; i += 4) {
          const r = buf[i] / 255, g = buf[i + 1] / 255, b = buf[i + 2] / 255;
          if (Math.max(r, g, b) < 0.6 || (r > 0.45 && g > 0.45 && b > 0.45)) continue;
          let best = -1, bd = 0.3; for (let k = 0; k < Q; k++) { const c = PAL[Math.min(PAL.length - 1, k)], d = Math.abs(c[0] - r) + Math.abs(c[1] - g) + Math.abs(c[2] - b); if (d < bd) { bd = d; best = k; } }
          if (best >= 0) n[best]++;
        }
        return n;
      };
      const views = [], res = Array.from({ length: Q }, () => ({ best: 0, view: '', px: 0 }));
      const ac = R.autoClear, oldRT = R.getRenderTarget();
      const sz = box.getSize(new THREE.Vector3()), D = Math.min(9, Math.max(3, 1.8 * Math.max(sz.x, sz.y, sz.z)));          // petits véhicules (karts, tondeuses) : la caméra se rapproche
      const VIEWS = []; for (const el of [12, 45]) for (let a = 0; a < 360; a += 45) VIEWS.push([el, a]); VIEWS.push([85, 0]);          // + vue d'hélicoptère
      for (const [el, a] of VIEWS) {
        const az = a * Math.PI / 180, e = el * Math.PI / 180;
        cam.position.set(ctr.x + D * Math.cos(e) * Math.sin(az), ctr.y + D * Math.sin(e), ctr.z + D * Math.cos(e) * Math.cos(az)); cam.lookAt(ctr); cam.updateMatrixWorld(true);
        R.setRenderTarget(rt); R.autoClear = true;
        piv.traverse((o) => { if (o.isMesh) o.visible = !hide.has(o); });
        R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, W, W, buf); const A = count();
        let shot = null; if (wantShots) { const c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d'), im = x.createImageData(W, W); for (let y = 0; y < W; y++) im.data.set(buf.subarray((W - 1 - y) * W * 4, (W - y) * W * 4), y * W * 4); x.putImageData(im, 0, 0); shot = c.toDataURL('image/png'); }
        piv.traverse((o) => { if (o.isMesh) o.visible = o === p.decals; });
        R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, W, W, buf); const B = count();
        const name = el > 80 ? 'dessus' : (a === 0 ? 'avant' : a === 180 ? 'arrière' : a < 180 ? 'gauche ' + a + '°' : 'droite ' + (360 - a) + '°') + ' · ' + el + '°';
        views.push({ name, A, B, shot, liv });
        for (let k = 0; k < Q; k++) if (B[k] >= MINPX) { const f = A[k] / B[k]; if (f > res[k].best || !res[k].view) { res[k].best = f; res[k].view = name; res[k].px = B[k]; } }
      }
      R.setRenderTarget(oldRT); R.autoClear = ac; sc.background = bg;
      /* remise en place */
      for (const [o, m, v] of saved) { o.material = m; o.visible = v; }
      if (hadCol) {} else dg.deleteAttribute('color');
      par.add(piv); piv.position.copy(pos0); piv.rotation.copy(rot0); piv.scale.copy(sc0); piv.updateMatrixWorld(true);
      rt.dispose(); decM.dispose(); for (const m of mats) m.dispose();
      /* où est chaque numéro (centre de sa grille, repère de la voiture) */
      const P = dg.attributes.position, where = [];
      for (let k = 0; k < Q; k++) { let x = 0, y = 0, z = 0; for (let i = k * 25; i < k * 25 + 25; i++) { x += P.getX(i); y += P.getY(i); z += P.getZ(i); } where.push([+(x / 25).toFixed(2), +(y / 25).toFixed(2), +(z / 25).toFixed(2)]); }
      return { res, where, Q, views };
      };
      const serie = measure('série'), lv0 = p.livery;
      /* livrée la plus chargée : six autocollants de la plus grande taille, dont deux sur les portières au plus près du numéro, deux sur
         le toit, un sur le capot et un à l'arrière ; numéros à contour épais et ombre */
      const heavy = Object.assign({}, lv0 || {}, { cust: 1, npos: 0, nout: 1, nsh: 1, stk: [{ s: 5, c: 0xffffff, z: 1, u: -4, v: 0, r: 4, a: 0 }, { s: 1, c: 0xffd000, z: 1, u: -2, v: 2, r: 4, a: 1 }, { s: 0, c: 0xffffff, z: 2, u: 0, v: 0, r: 4, a: 0 }, { s: 2, c: 0x22ccff, z: 2, u: -4, v: -2, r: 4, a: 2 }, { s: 3, c: 0xff6600, z: 0, u: 0, v: 0, r: 4, a: 0 }, { s: 6, c: 0xffffff, z: 3, u: 0, v: 0, r: 4, a: 0 }] });
      rebuildCar(p, p.kind, heavy); p.pivot.updateMatrixWorld(true);
      const charge = measure('chargée');
      window.__image = false; rebuildCar(p, p.kind, lv0);
      const res = serie.res.map((q, k) => { const h = charge.res[k] || { best: 0, view: '' }; return Object.assign({}, h.view && h.best < q.best ? Object.assign({}, h, { liv: 'chargée' }) : Object.assign({}, q, { liv: 'série' }), { s: q.view ? q.best : null, c: h.view ? h.best : null }); });
      const where = serie.where, Q = serie.Q, views = serie.views.concat(charge.views);
      const keep = wantShots ? res.map((q) => (views.find((v) => v.name === q.view && v.liv === q.liv) || {}).shot || null) : [];
      return { kind: p.kind, Q, res, where, keep };
    }, [disc, track, W, MINPX, !!shots, era]);
    const seen = r.res.filter((q) => q.view), low = r.res.map((q, k) => [q, k]).filter(([q]) => q.view && q.best < NEED), good = r.res.filter((q) => q.view && q.best >= NEED).length;
    const bad = low.length > 0 || good < 2;
    if (bad) fails++;
    console.log((bad ? 'ÉCHEC ' : 'OK    ') + (disc + ' (' + r.kind + ')').padEnd(18) + ' · ' + r.Q + ' numéros, ' + seen.length + ' visibles, ' + good + ' lisibles · ' + r.res.map((q, k) => '#' + k + ' ' + JSON.stringify(r.where[k]) + ' ' + (q.view ? (q.s == null ? '-' : Math.round(q.s * 100)) + ' / ' + (q.c == null ? '-' : Math.round(q.c * 100)) + ' % (pire : ' + q.liv + ', ' + q.view + ', ' + q.px + ' px)' : 'jamais vu')).join(' · '));
    rows.push({ disc, kind: r.kind, res: r.res, where: r.where });
    if (shots) r.keep.forEach((u, k) => { if (u) fs.writeFileSync(path.join(shots, disc + '-' + r.kind + '-' + k + '.png'), Buffer.from(u.split(',')[1], 'base64')); });
  }
  if (errs.length) { fails++; console.log('erreurs de page : ' + errs.slice(0, 3).join(' | ')); }
  console.log(fails ? fails + ' silhouette(s) à corriger' : 'TOUT PASSE');
  await ctx.close(); await br.close(); process.exit(fails ? 1 : 0);
})();

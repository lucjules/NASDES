#!/usr/bin/env node
'use strict';
/* Audit 8 (lot F, § 2.15) · des catégories qui ne se ressemblent plus. Pour chaque silhouette (la voiture du joueur de chaque
   catégorie, en Hyper Max), la voiture est rendue en noir sur blanc, hors de la piste, en projection orthogonale :
   · de profil, ramenée à la même longueur (320 points pour la longueur hors tout, le sol en bas) ;
   · de face, ramenée à la même largeur (200 points).
   Les vitres comptent (en Hyper Max, elles sont dans une pièce transparente à part, car.glassMesh) ; numéros, logos et autocollants non.
   Les proportions sont gardées : une voiture basse et longue reste basse et longue. Ressemblance de deux silhouettes = part commune
   des deux ombres (intersection / réunion), de profil et de face ; on retient la moyenne des deux. Elle est donnée à titre indicatif
   (« proche » au-delà de --seuil, 0.8 par défaut) : une fois ramenées à la même longueur, deux berlines à trois volumes se ressemblent
   toujours à plus de 0.8, même quand on les reconnaît au premier coup d'œil.
   Ce qui décide, ce sont les traits de chaque catégorie, mesurés en mètres sur la caisse et les vitres (sans aileron, rétroviseurs ni
   roues ; par tranche de 10 cm en longueur : hauteur du dessus et demi-largeur) :
   · stock-car : toit haut (≥ 1,30 m) et large, vitres presque droites (largeur du toit / largeur ≥ 0,7) ;
   · GT : toit bas (≤ 1,25 m, comme les vraies), long capot (du nez au pied du pare-brise ≥ 36 % de la longueur) ;
   · Hypercar : dérive dorsale (entre la bulle et l'aileron, le dessus ne descend pas sous 0,85 m) ;
   · rétro : long capot et malle courte (rapport ≥ 2, au-dessus de la ceinture de caisse), longueur ≥ 5,3 m ;
   · drift : ailes élargies (débord ≥ 10 cm sur la portière), trois volumes (malle ≥ 3 cm plus haute que le capot) ;
   · late model : caisse en coin (poupe ≥ 15 cm plus haute que le nez).
   Sortie 0 si tous les traits passent et que la page n'a pas d'erreur.
   Usage : node tools/audit/silhouettes.js [--only=stock,gt] [--shots=dossier (planche de vues de trois quarts)] [--root=chemin du jeu]
           [--seuil=0.8] [--dump=fichier.json (les ombres, pour les comparer d'une version à l'autre)] */
const path = require('path'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const root = path.resolve(arg('root', path.join(__dirname, '../..'))), L = require(path.join(root, 'tools/harness/lib.js'));
const only = arg('only', '').split(',').filter(Boolean), shots = arg('shots', ''), dump = arg('dump', '');
const SEUIL = +arg('seuil', 0.8);
const GROUP = ['stock', 'gt', 'hyper', 'late', 'vintage', 'drift', 'smod'];          // § 2.15 : « presque la même silhouette »
const REF = ['truck', 'proto', 'legends', 'rx', 'derby', 'mod'];                       // autres voitures fermées, pour comparaison
const SW = 320, SH = 192, FW = 200, FH = 180;
(async () => {
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const br = await L.browser();
  const { page, errs, ctx } = await L.open(br, 'fixedres=1&seed=3&menu=0', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 7, qv: 4 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, timeout: 120000 });
  const kinds = await page.evaluate(() => DISCIPLINES.map((d) => [d.id, d.body || 'stock', d.tracks[0]]));
  const want = new Set(only.length ? only : GROUP.concat(REF)), done = new Set(), res = {};
  for (const [disc, body, track] of kinds) {
    if (done.has(body) || !want.has(body)) continue; done.add(body);
    const r = await page.evaluate(([disc, track, SW, SH, FW, FH, wantShot]) => {
      const G = NASDES.Game; G.raceDiscId = disc; G.trackOverride = track; G.startRace(3);
      for (let i = 0; i < 4; i++) { G.update(1 / 60); G.render(); }
      const p = G.player, R = G.renderer, piv = p.pivot, par = piv.parent, sc = new THREE.Scene();
      const pos0 = piv.position.clone(), rot0 = piv.rotation.clone();
      sc.add(piv); piv.position.set(0, 0, 0); piv.rotation.set(0, 0, 0); piv.updateMatrixWorld(true);
      const out = { kind: p.kind }; window.__image = true;          // mode rapide : seules les images mesurées sont dessinées (lib.js)
      /* planche : vue de trois quarts avant, vraies matières */
      if (wantShot) {
        const sc2 = sc; sc2.add(new THREE.AmbientLight(0xffffff, 1.1)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(4, 6, 3); sc2.add(dl); sc2.background = new THREE.Color(0xd8dee6);
        const bx = new THREE.Box3().setFromObject(p.bodyMesh), c = bx.getCenter(new THREE.Vector3()), s = bx.getSize(new THREE.Vector3()), D = Math.max(s.x, s.y, s.z) * 1.9;
        const cam = new THREE.PerspectiveCamera(30, 1.6, 0.1, 60); cam.position.set(c.x + D * 0.62, c.y + D * 0.26, c.z + D * 0.72); cam.lookAt(c);
        const w = 640, h = 400, rt = new THREE.WebGLRenderTarget(w, h), buf = new Uint8Array(w * h * 4); R.setRenderTarget(rt); R.render(sc2, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); R.setRenderTarget(null); rt.dispose();
        cam.position.set(c.x + D * 0.98, c.y + D * 0.12, c.z - D * 0.05); cam.lookAt(c); const rt2 = new THREE.WebGLRenderTarget(w, h), buf2 = new Uint8Array(w * h * 4); R.setRenderTarget(rt2); R.render(sc2, cam); R.readRenderTargetPixels(rt2, 0, 0, w, h, buf2); R.setRenderTarget(null); rt2.dispose();
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h * 2; const x = cv.getContext('2d'), im = x.createImageData(w, h * 2);
        for (let y = 0; y < h; y++) { im.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); im.data.set(buf2.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), (y + h) * w * 4); }
        x.putImageData(im, 0, 0); x.fillStyle = '#000'; x.font = 'bold 22px sans-serif'; x.fillText(p.kind, 12, 28); out.shot = cv.toDataURL('image/png');
        for (const o of sc2.children.slice()) if (o !== piv) sc2.remove(o); sc2.background = null;
      }
      /* ombres : la caisse et ses détails en noir ; numéros, logos, autocollants, néons, halos et fumées exclus */
      const saved = [], blk = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }), skip = new Set([p.decals, p.logoMesh, p.stkMesh, p.neonMesh].filter(Boolean));
      piv.traverse((o) => { if (!o.isMesh && !o.isPoints && !o.isSprite && !o.isLine) return; saved.push([o, o.material, o.visible]); const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!o.isMesh || skip.has(o) || (o !== p.glassMesh && m && (m.depthWrite === false || m.blending === THREE.AdditiveBlending || m.transparent && m.opacity < 0.9))) o.visible = false; else o.material = blk; });
      sc.background = new THREE.Color(0xffffff);
      const bb = new THREE.Box3().setFromObject(p.bodyMesh), sz = bb.getSize(new THREE.Vector3()), Lm = sz.z, Wm = sz.x;
      const mask = (cam, w, h) => { const rt = new THREE.WebGLRenderTarget(w, h), buf = new Uint8Array(w * h * 4); R.setRenderTarget(rt); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, buf); R.setRenderTarget(null); rt.dispose();
        let s = ''; for (let i = 0; i < w * h; i++) s += buf[i * 4] < 128 ? '1' : '0'; return s; };          // ligne 0 : en bas (le sol)
      /* profil gauche : la caméra sur +x regarde -x, l'avant à gauche de l'image ; 1 point = L / 320 dans les deux sens */
      let cam = new THREE.OrthographicCamera(-Lm / 2, Lm / 2, SH * Lm / SW, 0, 0.1, 40); cam.position.set(15, bb.min.y, (bb.min.z + bb.max.z) / 2); cam.lookAt(0, bb.min.y, (bb.min.z + bb.max.z) / 2); cam.updateProjectionMatrix();
      out.side = mask(cam, SW, SH);
      cam = new THREE.OrthographicCamera(-Wm / 2, Wm / 2, FH * Wm / FW, 0, 0.1, 40); cam.position.set((bb.min.x + bb.max.x) / 2, bb.min.y, 15); cam.lookAt((bb.min.x + bb.max.x) / 2, bb.min.y, 0); cam.updateProjectionMatrix();
      out.front = mask(cam, FW, FH);
      for (const [o, m, v] of saved) { o.material = m; o.visible = v; }
      window.__image = false; sc.background = null; par.add(piv); piv.position.copy(pos0); piv.rotation.copy(rot0); piv.updateMatrixWorld(true);
      out.L = +Lm.toFixed(2); out.W = +Wm.toFixed(2); out.H = +(bb.max.y - bb.min.y).toFixed(2);
      /* traits de chaque catégorie, en mètres, sur les sommets de la caisse et des vitres (sans aileron, rétroviseurs ni roues) :
         par tranche de 10 cm en longueur, hauteur du dessus et demi-largeur (au-dessus de 25 cm du sol) */
      const P = p.geo.attributes.position.array, part = p.geo.userData.part, WL = p.wheels || [], pts = [];
      const inW = (x, y, z) => WL.some((w) => Math.sign(x) === Math.sign(w.x || w.xi || 1) && Math.abs(x) > Math.min(Math.abs(w.xi), Math.abs(w.x)) - 0.04 && (y - w.y) ** 2 + (z - w.z) ** 2 < (w.tr || w.y) ** 2 * 1.05);
      /* sommets, plus des points tous les 5 cm le long des arêtes longues (un grand panneau plat n'a de sommets qu'à ses bouts) */
      const add = (A, i0, i1, i2) => { const v = [i0, i1, i2]; for (const i of v) if (!inW(A[i], A[i + 1], A[i + 2])) pts.push(A[i], A[i + 1], A[i + 2]);
        for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3], d = Math.hypot(A[b] - A[a], A[b + 1] - A[a + 1], A[b + 2] - A[a + 2]), n = Math.floor(d / 0.05);
          for (let t = 1; t < n; t++) { const u = t / n, x = A[a] + (A[b] - A[a]) * u, y = A[a + 1] + (A[b + 1] - A[a + 1]) * u, z = A[a + 2] + (A[b + 2] - A[a + 2]) * u; if (!inW(x, y, z)) pts.push(x, y, z); } } };
      for (let i = 0; i + 8 < P.length; i += 9) { const q = part ? part[i / 3] : 0; if (q === 1 || q === 3 || q === 4) continue; add(P, i, i + 3, i + 6); }
      if (p.glassMesh) { const G2 = p.glassMesh.geometry.attributes.position.array; for (let i = 0; i + 8 < G2.length; i += 9) add(G2, i, i + 3, i + 6); }
      let z0 = 1e9, z1 = -1e9; for (let i = 2; i < pts.length; i += 3) { z0 = Math.min(z0, pts[i]); z1 = Math.max(z1, pts[i]); }
      const nb = Math.ceil((z1 - z0) / 0.1) + 1, top = new Array(nb).fill(0), half = new Array(nb).fill(0); let roofW = 0, H = 0;
      for (let i = 0; i < pts.length; i += 3) { const k = Math.floor((pts[i + 2] - z0) / 0.1); top[k] = Math.max(top[k], pts[i + 1]); if (pts[i + 1] > 0.25) half[k] = Math.max(half[k], Math.abs(pts[i])); if (p.kind !== 'stock' || Math.abs(pts[i]) > 0.35) H = Math.max(H, pts[i + 1]); }          // stock-car : l'antenne radio, un fil à 0,30 m de l'axe, n'est pas le toit
      for (let i = 0; i < pts.length; i += 3) if (pts[i + 1] > H - 0.06) roofW = Math.max(roofW, Math.abs(pts[i]));
      out.geo = { z0: +z0.toFixed(2), z1: +z1.toFixed(2), top: top.map((v) => +v.toFixed(3)), half: half.map((v) => +v.toFixed(3)), H: +H.toFixed(3), roofW: +roofW.toFixed(3), wz: WL.map((w) => w.z) };
      return out;
    }, [disc, track, SW, SH, FW, FH, !!shots]);
    if (r.shot) fs.writeFileSync(path.join(shots, r.kind + '.png'), Buffer.from(r.shot.split(',')[1], 'base64'));
    /* proportions, lues sur l'ombre de profil (colonne 0 : l'avant) */
    const col = (c) => { let top = -1; for (let y = 0; y < SH; y++) if (r.side[y * SW + c] === '1') top = y; return top + 1; };
    let hmax = 0, zc = 0; for (let c = 0; c < SW; c++) { const h = col(c); if (h > hmax) { hmax = h; zc = c; } }
    const avg = (a, b) => { let s = 0; for (let c = a; c <= b; c++) s += col(c); return s / (b - a + 1); };
    r.prop = { HL: hmax / SW, hood: avg(Math.round(0.17 * SW), Math.round(0.23 * SW)) / hmax, tail: avg(Math.round(0.9 * SW), Math.round(0.94 * SW)) / hmax, top: zc / SW };
    res[r.kind] = r;
    console.log(r.kind.padEnd(8), (r.L + ' × ' + r.W + ' × ' + r.H + ' m').padEnd(22), 'H/L ' + r.prop.HL.toFixed(3), ' capot ' + r.prop.hood.toFixed(2), ' poupe ' + r.prop.tail.toFixed(2), ' sommet à ' + r.prop.top.toFixed(2));
  }
  if (dump) fs.writeFileSync(dump, JSON.stringify(Object.fromEntries(Object.entries(res).map(([k, r]) => [k, { side: r.side, front: r.front, L: r.L, W: r.W, H: r.H }]))));
  const iou = (a, b) => { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { const x = a[k] === '1', y = b[k] === '1'; if (x && y) i++; if (x || y) u++; } return u ? i / u : 0; };
  const ks = Object.keys(res), grp = ks.filter((k) => GROUP.includes(k)), sim = {};
  for (const a of ks) for (const b of ks) if (a < b) sim[a + '|' + b] = [iou(res[a].side, res[b].side), iou(res[a].front, res[b].front)];
  const S = (a, b) => { const v = sim[a < b ? a + '|' + b : b + '|' + a]; return v ? (v[0] + v[1]) / 2 : 1; };
  console.log('\nRessemblance (moyenne profil et face ; 1 = même ombre)');
  console.log(''.padEnd(9) + ks.map((k) => k.slice(0, 7).padStart(8)).join(''));
  for (const a of ks) console.log(a.padEnd(9) + ks.map((b) => (a === b ? '·' : S(a, b).toFixed(2)).padStart(8)).join(''));
  let fails = 0;
  console.log('\nPaire la plus proche de chaque voiture du groupe § 2.15 (indicatif ; « proche » au-delà de ' + SEUIL + ')');
  for (const a of grp) {
    let best = null, bv = -1; for (const b of grp) if (b !== a && S(a, b) > bv) { bv = S(a, b); best = b; }
    const v = sim[a < best ? a + '|' + best : best + '|' + a] || [0, 0];
    console.log((bv <= SEUIL ? '      ' : 'proche ') + a.padEnd(8) + ' la plus proche : ' + String(best).padEnd(8) + bv.toFixed(2) + ' (profil ' + v[0].toFixed(2) + ', face ' + v[1].toFixed(2) + ')');
  }
  /* traits demandés par l'audit (§ 2.15), mesurés en mètres : c'est eux qui décident ; les ressemblances ci-dessus décrivent */
  const bin = (g, z) => Math.max(0, Math.min(g.top.length - 1, Math.floor((z - g.z0) / 0.1)));
  const span = (g, a, b, f) => { const v = []; for (let k = bin(g, a); k <= bin(g, b); k++) v.push(g[f][k]); return v; };
  const mh = (g) => Math.max(...g.half), Lg = (g) => g.z1 - g.z0;
  const SIG = {
    stock: (g) => [['toit haut', g.H, 1.3, 1], ['toit large, vitres presque droites (largeur du toit / largeur)', g.roofW / mh(g), 0.7, 1]],
    gt: (g) => { let k = g.top.length - 1; while (k > 0 && g.top[k] < 0.93) k--; return [['toit bas', g.H, 1.25, -1], ['long capot (du nez au pied du pare-brise, part de la longueur)', (g.z1 - (g.z0 + k * 0.1)) / Lg(g), 0.36, 1]]; },
    hyper: (g) => [['dérive dorsale (dessus le plus bas entre la bulle et l\'aileron)', Math.min(...span(g, -2.0, -0.9, 'top')), 0.85, 1]],
    vintage: (g) => { const belt = g.top[bin(g, Math.max(...g.wz))] + 0.15; let kf = g.top.length - 1, kr = 0; while (kf > 0 && g.top[kf] < belt) kf--; while (kr < g.top.length - 1 && g.top[kr] < belt) kr++;
      return [['long capot, malle courte (longueur du capot / de la malle)', (g.z1 - (g.z0 + kf * 0.1)) / (kr * 0.1), 2, 1], ['longue (années 1970)', Lg(g), 5.3, 1]]; },
    drift: (g) => { const wz = g.wz.length ? g.wz : [1.35, -1.35], fl = Math.min(...[...new Set(wz)].map((z) => Math.max(...span(g, z - 0.25, z + 0.25, 'half')))), door = Math.max(...span(g, -0.3, 0.3, 'half'));
      return [['ailes élargies (débord sur la portière)', fl - door, 0.1, 1], ['trois volumes : malle plus haute que le capot', g.top[bin(g, g.z0 + 0.6)] - g.top[bin(g, g.z1 - 0.6)], 0.03, 1]]; },
    late: (g) => [['caisse en coin (poupe plus haute que le nez)', g.top[bin(g, g.z0 + 0.35)] - g.top[bin(g, g.z1 - 0.35)], 0.15, 1]]
  };
  console.log('\nTraits de chaque catégorie (§ 2.15)');
  for (const k of ks) { const f = SIG[k]; if (!f || !res[k].geo) continue;
    for (const [what, v, lim, dir] of f(res[k].geo)) { const ok = dir > 0 ? v >= lim : v <= lim; if (!ok) fails++; console.log((ok ? 'ok    ' : 'ÉCHEC ') + k.padEnd(8) + ' ' + what + ' : ' + v.toFixed(2) + (dir > 0 ? ' (≥ ' : ' (≤ ') + lim + ')'); } }
  if (errs.length) { fails++; console.log('erreurs de page', errs.slice(0, 3)); }
  console.log(fails ? '\n' + fails + ' ÉCHEC(S)' : '\nTOUT PASSE');
  await ctx.close(); await br.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

#!/usr/bin/env node
'use strict';
/* Images du décor d'un circuit, sans courir (docs/DECORS.md) : vue du ciel oblique, plan coté (numéros de segments, quadrillage de 200 m)
   et vues à hauteur de pilote. Usage : node tools/audit/decor.js --out=dossier --tracks=riviere,remparts [--q=5] [--vues=ciel,plan,0.1,0.5]
   « s14_0.3 » = une vue au segment 14, fraction 0.3. Un nombre = une vue de pilote à cette fraction du tour ; « 0.5g » / « 0.5d » : le regard tourné de 40° à gauche ou à droite ; « G » et « D » : de 80° ; « public » : la tribune principale de près, « depart » : la ligne de départ ; « c » : depuis le cockpit (sinon caméra de poursuite).
   --sky=night : de nuit.
   Affiche aussi la lumière moyenne de la route (lum, sur 255), les triangles et appels de dessin de la vue de pilote, et le temps de construction du monde. */
const L = require('../harness/lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const out = arg('out', 'decor'), tracks = arg('tracks', 'riviere').split(','), q = +arg('q', 5), vues = arg('vues', 'ciel,plan,0.1,0.35,0.6,0.85').split(','), sky = arg('sky', '');
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser();
  for (const tid of tracks) {
    const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: q, qv: 4 }, meta: { tuto: 1 } }) };
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage, viewport: { width: 960, height: 540 }, timeout: 180000 });
    const t = await page.evaluate(([tid, sky]) => { const G = NASDES.Game, d = Object.values(NASDES.DISC).find((x) => x.tracks && x.tracks.includes(tid)); G.raceDiscId = d ? d.id : null; G.trackOverride = tid; if (sky) G.raceSky = () => sky;
      const t0 = performance.now(); G.startRace(3); for (let k = 0; k < 20; k++) G.update(1 / 60); G.render(); G.loopOff = true; G.paused = true; return [d && d.id, Math.round(performance.now() - t0), Math.round(Track.total)]; }, [tid, sky]);
    console.log(tid, JSON.stringify(t), errs.slice(0, 2).join(' ; '));
    for (const v of vues) {
      const r = await page.evaluate((v) => {
        const G = NASDES.Game, R = G.renderer, S = G.scene, THREE = NASDES.THREE, W = 960, H = 540, f = {}; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let s = 0; s < Track.total; s += 10) { Track.frame(s, f); x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); z0 = Math.min(z0, f.z); z1 = Math.max(z1, f.z); }
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, D = Math.max(x1 - x0, z1 - z0); let cam; const fog = S.fog;
        if (v === 'ciel') { cam = new THREE.PerspectiveCamera(50, W / H, 5, 9000); Track.frame(0, f); cam.position.set(cx - f.lx * D * 0.8, D * 0.5, cz - f.lz * D * 0.8); cam.lookAt(cx, 0, cz); S.fog = null; }
        else if (v === 'plan') { const h = Math.max(z1 - z0, (x1 - x0) * H / W) / 2 + 250, w = h * W / H; cam = new THREE.OrthographicCamera(-w, w, h, -h, 1, 4000); cam.position.set(cx, 1500, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz); S.fog = null; }
        else if (v === 'public') { const z = (Track.stands || []).find((q) => q[3]) || Track.stands[0], s = (z[0] + z[1]) / 2 + 12; Track.frame(s, f); const g = {}; Track.frame(s + 14, g); cam = new THREE.PerspectiveCamera(50, W / H, 0.3, 4000); const y = Track.elevAt(Track.wrap(s)); cam.position.set(f.x - f.lx * (Track.HW - 1), y + 3.4, f.z - f.lz * (Track.HW - 1)); cam.lookAt(g.x + g.lx * (Track.standLat - 8), y + 5, g.z + g.lz * (Track.standLat - 8)); }
        else if (v === 'depart') { Track.frame(-34, f); const g = {}; Track.frame(0, g); cam = new THREE.PerspectiveCamera(55, W / H, 0.3, 5000); const y = Track.elevAt(0); cam.position.set(f.x, Track.elevAt(Track.wrap(-34)) + 2.6, f.z); cam.lookAt(g.x, y + 6, g.z); }
        else { const s = v[0] === 's' ? segS(Track.def, parseInt(v.slice(1)), parseFloat(v.split('_')[1])) : parseFloat(v) * Track.total, g = {}; Track.frame(s, f); Track.frame(s + 4, g); cam = new THREE.PerspectiveCamera(62, W / H, 0.3, 5000); let y = Track.elevAt(((s % Track.total) + Track.total) % Track.total) + 1.6, dx = g.x - f.x, dz = g.z - f.z, a = v.endsWith('g') ? 0.7 : v.endsWith('d') ? -0.7 : v.endsWith('G') ? 1.4 : v.endsWith('D') ? -1.4 : 0, c = Math.cos(a), q = Math.sin(a);
          if (!v.includes('c')) { y += 1.7; cam.position.set(f.x - dx * 1.7, y, f.z - dz * 1.7); } else cam.position.set(f.x, y, f.z); cam.lookAt(cam.position.x + dx * c + dz * q, y + 0.05, cam.position.z + dz * c - dx * q); }
        cam.updateMatrixWorld(true); S.traverse((o) => { if (o.isSkyDome) o.position.copy(cam.position); });
        R.setRenderTarget(null); R.info.autoReset = false; R.info.reset(); R.render(S, cam); const inf = [R.info.render.triangles, R.info.render.calls]; R.info.autoReset = true; S.fog = fog;
        const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const g = c2.getContext('2d'); g.drawImage(R.domElement, 0, 0, W, H); const px = g.getImageData(W * 0.35, H * 0.55, W * 0.3, H * 0.3).data; let lum = 0; for (let k = 0; k < px.length; k += 4) lum += 0.2126 * px[k] + 0.7152 * px[k + 1] + 0.0722 * px[k + 2]; lum = 'lum ' + (lum / (px.length / 4)).toFixed(0);
        if (v === 'plan') { const P = new THREE.Vector3(), px = (x, z) => { P.set(x, 0, z).project(cam); return [(P.x + 1) * W / 2, (1 - P.y) * H / 2]; };
          g.font = '11px sans-serif'; g.strokeStyle = 'rgba(255,255,255,.35)'; g.fillStyle = '#fff';
          for (let x = -4000; x <= 4000; x += 200) { const a = px(x, 0)[0]; g.beginPath(); g.moveTo(a, 0); g.lineTo(a, H); g.stroke(); g.fillText(x, a + 2, 10); }
          for (let z = -4000; z <= 4000; z += 200) { const a = px(0, z)[1]; g.beginPath(); g.moveTo(0, a); g.lineTo(W, a); g.stroke(); g.fillText(z, 2, a - 2); }
          g.font = 'bold 13px sans-serif'; Track.def.segs.forEach((sg, k) => { if (sg[0] !== 'S') return; Track.frame(segS(Track.def, k, 0.5), f); const a = px(f.x, f.z); g.fillStyle = '#ff0'; g.fillText(k, a[0], a[1]); }); Track.frame(0, f); Track.frame(60, f); const a = px(f.x, f.z); g.fillStyle = '#f0f'; g.fillText('>60', a[0], a[1]); }
        return [c2.toDataURL('image/jpeg', 0.85), inf.concat(lum)];
      }, v);
      fs.writeFileSync(path.join(out, tid + '-' + v + '.jpg'), Buffer.from(r[0].split(',')[1], 'base64')); console.log('  ', v, r[1].join(' '));
    }
    await ctx.close();
  }
  await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

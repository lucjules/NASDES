#!/usr/bin/env node
'use strict';
/* Planche des voitures : chaque modèle, toutes époques comprises, sous plusieurs vues, dans un studio gris, avec les vraies matières du jeu.
   Sert à juger une forme d'un coup d'œil, et à comparer avant / après.
   node tools/audit/planche.js --cars=hyper:3,hyper:4,gt:0 [--views=av,ar,cote,loin] [--lv=3] [--w=560] [--pat=stripe] [--out=/tmp/planche.jpg]
   Une catégorie sans numéro (--cars=hyper) : tous ses modèles, puis ses voitures d'époque. Vues : av, ar, cote, face, dos (la vue du joueur), haut, loin (à 45 m, comme en course), roue et roueav (la roue avant gauche de près, de côté et de face).
   --hm=1 : avec les pièces d'Hyper Max (js/15zh-details.js) ; --nuit=1 : presque sans lumière, pour voir ce qui brille tout seul. */
const fs = require('fs'), L = require('../harness/lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const cars = arg('cars', 'hyper').split(','), views = arg('views', 'av,ar').split(','), lv = +arg('lv', 3), W = +arg('w', 560), out = arg('out', '/tmp/planche.jpg'), hm = arg('hm', ''), nuit = arg('nuit', '');
(async () => {
  const br = await L.browser();
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3&track=kart1', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 5, qv: 4 }, meta: { tuto: 1 } }) }, viewport: { width: 640, height: 400 }, timeout: 120000 });
  const r = await page.evaluate(([cars, views, lv, W, PAT, hm, nuit, EXTRA]) => {
    const G = NASDES.Game; G.paused = true; const R = G.renderer, H = Math.round(W * 0.56), list = [];
    for (const c of cars) { const [k, i] = c.split(':'); if (i != null) list.push([k, +i]); else { const n = Math.max(1, (MODELES[k] || []).length); for (let j = 0; j < n; j++) list.push([k, j]); for (let j = Modeles.base(k); Modeles.isEra(k, j) && Modeles.get(k, j); j++) if (j >= n) list.push([k, j]); } }
    const COL = [[0xd62839, 0xf2f4f7], [0x1d5fd0, 0xf5c518], [0xf2f4f7, 0x12305e], [0xf08a1c, 0x16181d], [0x1f9d55, 0xf2f4f7], [0x6b2fb3, 0xf5c518]];
    const cv = document.createElement('canvas'); cv.width = W * views.length; cv.height = H * list.length; const x = cv.getContext('2d'), info = [];
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0xaeb9c6); sc.environment = Look.envMap(R); sc.add(new THREE.HemisphereLight(0xffffff, 0x667077, 0.9)); const d = new THREE.DirectionalLight(0xfff4e0, 2.2); d.position.set(4, 7, 5); sc.add(d); const d2 = new THREE.DirectionalLight(0xdfe8ff, 0.7); d2.position.set(-5, 4, -6); sc.add(d2);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5c6166, roughness: 0.95 })); sc.add(gr);
    const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }), buf = new Uint8Array(W * H * 4); rt.texture.colorSpace = R.outputColorSpace; if ('encoding' in rt.texture && THREE.sRGBEncoding) rt.texture.encoding = R.outputEncoding;
    CarLOD.lv = lv; if (hm) Object.defineProperty(Look, 'level', { value: 4, configurable: true });
    if (nuit) { sc.environment = null; sc.background.set(0x05070c); sc.children.forEach((o) => { if (o.isLight) o.intensity *= 0.12; }); }
    list.forEach(([kind, i], n) => {
      const [a, b] = COL[n % COL.length], c = new Car({ num: 10 + n * 7, color: a, accent: b }); c.mdl = i; rebuildCar(c, kind, Object.assign({ mdl: i, pat: PAT }, EXTRA)); if (hm) for (let q = 0; q < 2; q++) { CarDetail.frame(0); CarDetail.step(c, { x: c.x, z: c.z }); }
      const piv = c.pivot; sc.add(piv); piv.position.set(0, 0, 0); piv.rotation.set(0, 0, 0); c.geo.computeBoundingBox(); const bx = c.geo.boundingBox, s = bx.getSize(new THREE.Vector3()), m = bx.getCenter(new THREE.Vector3());
      info.push([kind + ':' + i, c.geo.attributes.position.count / 3, s.x.toFixed(2), s.y.toFixed(2), s.z.toFixed(2)].join(' '));
      views.forEach((v, j) => {
        const roue = v.startsWith('roue'), D = s.z * 0.78, cam = new THREE.PerspectiveCamera(v === 'loin' ? 6 : 30, W / H, 0.1, 200), P = { av: [0.95, 0.42, 1.25], ar: [-0.95, 0.5, -1.25], cote: [1.75, 0.16, 0], face: [0, 0.2, 1.7], haut: [0.01, 2, 0], loin: [22, 6, 34], dos: [0, 0.3, -1.55] }[v] || [1, 1, 1], k = v === 'loin' ? 1 : D;
        cam.position.set(m.x + P[0] * k, m.y + P[1] * k, m.z + P[2] * k); cam.lookAt(m.x, m.y - (v === 'dos' ? 0.15 : 0.05), m.z);
        if (roue) { const w = c.wheels.find((q) => q.x > 0 && q.z > 0) || c.wheels[0], r = w.tr || w.y; cam.position.set(w.x + r * (v === 'roue' ? 5.2 : 3), w.y + r * 1.2, w.z + r * (v === 'roue' ? 1.6 : 5)); cam.lookAt(w.x, w.y, w.z); }
        R.setRenderTarget(rt); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf);
        const im = x.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); x.putImageData(im, j * W, n * H);
      });
      const f = Modeles.get(kind, i); x.fillStyle = '#000'; x.font = '15px sans-serif'; x.fillText(kind + ':' + i + ' ' + ((f && f.name) || ''), 8, n * H + 18); sc.remove(piv);
    });
    R.setRenderTarget(null); return { url: cv.toDataURL('image/jpeg', 0.88), info };
  }, [cars, views, lv, W, arg('pat', 'stripe'), hm, nuit, JSON.parse(arg('liv', '{}'))]);
  fs.writeFileSync(out, Buffer.from(r.url.split(',')[1], 'base64')); console.log(r.info.join('\n')); console.log(errs.length ? 'ERR ' + errs.slice(0, 3).join(' / ') : 'aucune erreur', out);
  await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

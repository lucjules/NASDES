#!/usr/bin/env node
'use strict';
/* Planche des personnages, pour les juger de près (docs/PERSONNAGES.md).
   node tools/perso/planche.js sortie.png '<fiches JSON : [{ look, geste, o, t, yaw, prop }]>' [--w=1600 --h=900 --cx=0 --cy=1 --d=5 --fov=30 --pas=0.9 --simple] */
const L = require('../harness/lib.js'), { chromium } = require('playwright');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? +a.split('=')[1] : d; };
(async () => {
  const W = arg('w', 1600), H = arg('h', 900), br = await L.browser(), port = await L.server(), page = await br.newPage({ viewport: { width: W, height: H } }); const errs = [];
  page.on('pageerror', (e) => !/I18N/.test(e.message) && errs.push(e.stack)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.route('**/planche.html', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas id=c></canvas>' + ['vendor/three.min.js', 'js/00-i18n.js', 'js/00a-paquets.js', 'js/02-utils.js', 'js/02c-miroir.js', 'js/04a-marques.js', 'js/06g-perso.js', 'js/06i-tenues.js', 'js/06j-profils.js'].map((s) => '<script src="/' + s + '"></script>').join('') }));
  await page.goto('http://127.0.0.1:' + port + '/planche.html');
  const r = await page.evaluate(async ([list, o]) => {
    const R = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true }); R.setSize(o.W, o.H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x8fa6b8); sc.add(new THREE.HemisphereLight(0xe8f0ff, 0x6a6458, 1.9)); const s = new THREE.DirectionalLight(0xfff4e2, 3); s.position.set(4, 7, 6); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); const k = s.shadow.camera; k.left = k.bottom = -7; k.right = k.top = 7; s.shadow.bias = -0.0005; s.shadow.normalBias = 0.015; sc.add(s);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(30, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x59606a, roughness: 1 })); fl.receiveShadow = true; sc.add(fl);
    if (!(await Perso.load())) return 'corps non chargé'; if (o.simple) Perso.fin(false); const P = [], tm = [];
    list.forEach((q, i) => { if (q.p) { q.look = Profils[q.p](q.cat, q.n || 0, q.o2 || { c1: 0x1d6fd8, logos: [3, 7, 5], num: 12 + i }, q.px); q.geste = q.geste || q.look.geste; } const t0 = performance.now(), p = Perso.make(q.look || {}); tm.push(+(performance.now() - t0).toFixed(1)); p.root.position.set(q.x != null ? q.x : (i - (list.length - 1) / 2) * o.pas, 0, q.z || 0); p.root.rotation.y = q.yaw || 0; p.t = q.t || 1; p.geste(q.geste || 'repos', q.o); p.fade = 1; if (q.visage) { p.visage(q.visage); for (let j = 0; j < 20; j++) p.traits(0.1); p.blinkT = 2; } p.update(q.dt || 0.0001); if (q.lod) p.lod(q.lod); sc.add(p.root); P.push(p); });
    await Perso.images(); const cam = new THREE.PerspectiveCamera(o.fov, o.W / o.H, 0.05, 100); cam.position.set(o.cx + o.dx, o.cy + o.dy, o.d); cam.lookAt(o.cx, o.cy, 0); R.render(sc, cam); return { creation: tm, tri: R.info.render.triangles, dessins: R.info.render.calls };
  }, [eval('(' + process.argv[3] + ')'), { W, H, cx: arg('cx', 0), cy: arg('cy', 0.95), dx: arg('dx', 0), dy: arg('dy', 0.1), d: arg('d', 5), fov: arg('fov', 30), pas: arg('pas', 0.9), simple: process.argv.includes('--simple') }]);
  console.log(JSON.stringify(r), errs.slice(0, 4).join('\n')); await page.screenshot({ path: process.argv[2] }); await br.close(); L.close();
})();

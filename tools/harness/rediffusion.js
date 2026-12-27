#!/usr/bin/env node
'use strict';
/* Caméras de la rediffusion (js/09b-replay.js) : dans chaque discipline, une course de quelques secondes, puis
   A. vue Hélico : la voiture suivie est assez grande à l'image (longueur vue, en part de la hauteur) et rarement cachée par le décor ;
   B. vue embarquée : la caméra n'est pas dans la carrosserie (rien à moins de 25 cm devant elle), la route se voit, l'image ne tremble pas ;
   C. le bouton caméra passe par les cinq vues, « Auto » les montre toutes, une voiture sur le toit passe en poursuite, et le plan proche est remis.
   node tools/harness/rediffusion.js [--disc=gp,stock] [--shots=dossier] [--sec=14] */
const fs = require('fs'), path = require('path'), L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const SHOTS = arg('shots', ''), ONLY = arg('disc', ''), SEC = +arg('sec', 14); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const fails = [], fail = (s) => { fails.push(s); console.log('  ÉCHEC : ' + s); };
const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 2, qv: 4, qualy: 0, tvintro: 0, lang: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) };
(async () => {
  const br = await L.browser(), { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage });
  const discs = (await page.evaluate(() => NASDES.DISCIPLINES.map((d) => [d.id, d.tracks[0]]))).filter((d) => !ONLY || ONLY.split(',').includes(d[0]));
  for (const [disc, tid] of discs) {
    await page.evaluate(([disc, tid]) => { const G = NASDES.Game; if (Replay.on.v) G.closeReplay(true); G.raceDiscId = disc; G.trackOverride = tid; G.player._autoOn = false; G.startRace(3); }, [disc, tid]);
    for (let t = 0; t < 60; t += 2) { const s = await L.sim(page, 2, { drawEvery: 0, auto: true }); if (s.err) { fail(disc + ' : ' + s.err); break; } if (s.state === 'green' && s.t > SEC) break; }
    const r = await page.evaluate(() => {
      const G = NASDES.Game, P = Replay.P, cam = G.camera, out = {}, V = new THREE.Vector3(), rc = new THREE.Raycaster();
      if (!G.openReplay()) return { err: 'rediffusion fermée' };
      P.playing = false; const c = G.player, n = 40, solid = []; G.envGroup.traverseVisible((o) => { const m = o.material; if (o.isMesh && o.geometry && m && !Array.isArray(m) && m.depthWrite !== false && !(m.transparent && m.opacity < 0.6)) solid.push(o); });
      const share = () => {          // plus grande étendue de la voiture à l'écran, en part de la hauteur
        const l = c.hl || 2.4, sn = Math.sin(c.th), cs = Math.cos(c.th), pt = (k) => { V.set(c.x + sn * k * l, c.y + 0.6, c.z + cs * k * l).project(cam); return [V.x * cam.aspect, V.y]; };
        cam.updateMatrixWorld(); const a = pt(1), b = pt(-1); return Math.hypot(a[0] - b[0], a[1] - b[1]) / 2;
      };
      P.cam = 3; let s = 0, hid = 0, mn = 9; const L = Replay.length; let q = performance.now();
      for (let i = 0; i < n; i++) {
        Replay.seek(L * (0.3 + 0.65 * i / n), G); const k = share(); s += k; mn = Math.min(mn, k);
        V.set(c.x, c.y + 1, c.z).sub(cam.position); const d = V.length(); rc.set(cam.position, V.normalize()); rc.near = 1; rc.far = d - 3; if (rc.intersectObjects(solid, false).length) hid++; out.el = Math.max(out.el || 0, +BCam._cl.v.toFixed(2));
      }
      out.ms = +((performance.now() - q) / n).toFixed(1); out.heli = +(s / n).toFixed(3); out.min = +mn.toFixed(3); out.hid = +(hid / n).toFixed(2); out.dist = Math.round(cam.position.distanceTo(c.group.position));
      /* embarquée */
      P.cam = 4; let near = 9, road = 0, jit = 0; let q0 = null, w0 = null;
      for (let i = 0; i < 10; i++) {
        Replay.seek(L * (0.3 + 0.065 * i), G); cam.updateMatrixWorld(); c.group.updateMatrixWorld(true);
        for (const [x, y] of [[0, 0], [0, 0.5], [0, -0.5], [-0.6, 0], [0.6, 0]]) { rc.setFromCamera({ x, y }, cam); rc.near = 0; rc.far = 20; const h = rc.intersectObject(c.bodyMesh, false)[0]; if (h) near = Math.min(near, h.distance); }
        rc.setFromCamera({ x: 0, y: 0 }, cam); rc.far = 300; if (!rc.intersectObject(c.bodyMesh, false).length) road++;
      }
      Replay.seek(L * 0.5, G); const e = new THREE.Vector3(), a0 = [];
      for (let i = 0; i < 120; i++) { P.t += 1 / 60; Replay.scrub(P.t, G); cam.getWorldDirection(e); a0.push([Math.atan2(e.x, e.z), Math.asin(e.y)]); }
      for (let i = 10; i < 119; i++) for (const k of [0, 1]) { const w = normAngle(a0[i + 1][k] - 2 * a0[i][k] + a0[i - 1][k]); jit = Math.max(jit, Math.abs(w)); }
      out.near = +near.toFixed(2); out.road = road / 10; out.jit = +(jit * 180 / Math.PI).toFixed(3); const m = BCam.mount(c); out.at = [m.x, m.y, m.z].map((v) => +v.toFixed(2));
      return out;
    });
    console.log(disc.padEnd(10) + tid.padEnd(12) + JSON.stringify(r));
    if (r.err) { fail(disc + ' : ' + r.err); continue; }
    if (r.heli < 0.12) fail(disc + ' : hélico, voiture trop petite (' + r.heli + ')'); if (r.hid > 0.15) fail(disc + ' : hélico, voiture cachée ' + r.hid * 100 + ' % du temps');
    if (r.near < 0.25) fail(disc + ' : caméra embarquée dans la carrosserie (' + r.near + ' m)'); if (r.road < 1) fail(disc + ' : embarquée, la route est cachée'); if (r.jit > 0.6) fail(disc + ' : embarquée, l\'image tremble (' + r.jit + '°)');
    if (SHOTS) for (const [k, name] of [[3, 'helico'], [4, 'embarquee']]) { await page.evaluate((k) => { const G = NASDES.Game; Replay.P.cam = k; Replay.seek(Replay.length * 0.6, G); G.updateReplayUi(1, true); G.render(); }, k); await page.screenshot({ path: path.join(SHOTS, disc + '-' + name + '.jpg'), type: 'jpeg', quality: 80 }); }
  }
  const C = await page.evaluate(() => {
    const G = NASDES.Game, P = Replay.P, o = { b: [], auto: {} }, c = G.player, B = document.getElementById('rpCam');
    P.cam = 0; for (let i = 0; i < 5; i++) { G.replayCam(); o.b.push(B.textContent); }
    const names = ['tv', 'heli', 'onboard'], keep = {}; for (const k of names) { keep[k] = BCam[k]; BCam[k] = function () { o.auto[k] = 1; return keep[k].apply(this, arguments); }; }
    P.cam = 0; for (let t = 0; t < Math.min(34, Replay.length); t += 2) Replay.seek(t, G); Object.assign(BCam, keep);
    P.cam = 4; Replay.seek(5, G); o.nearOn = G.camera.near; o.chocs = Replay.events.some((e) => e.vn >= 9); const e = BCam.onboard; BCam.onboard = () => false; Replay.seek(5, G); BCam.onboard = e; o.flip = [G.camera.near, Math.round(G.camera.position.distanceTo(c.group.position))];
    Replay.seek(5, G); G.closeReplay(true); G.loadFrame(); ChaseCam.update(c, 0.016, G.camera); o.back = G.camera.near; return o;
  });
  console.log(JSON.stringify(C));
  if (new Set(C.b).size !== 5) fail('bouton caméra : ' + C.b.join(', ')); if (SEC >= 34 && !C.chocs && Object.keys(C.auto).length < 3) fail('Auto ne montre pas toutes les vues'); if (C.flip[0] !== 0.5 || C.back !== 0.5) fail('plan proche pas remis');
  if (errs.length) fail(errs.slice(0, 3).join(' / '));
  console.log(fails.length ? fails.length + ' échec(s)' : 'Tout est bon'); await br.close(); L.close(); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

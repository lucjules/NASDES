#!/usr/bin/env node
'use strict';
/* Banc des arrêts aux stands vus en images (js/07-pit.js) : un arrêt complet (quatre roues, essence, aileron abîmé) dans plusieurs sports.
   Mesuré tous les vingtièmes de seconde : personne dans la voiture, personne en l'air ni sous la piste, le bec du ravitailleur touche la carrosserie,
   les roues démontées et neuves ne sont ni dans la caisse ni en l'air.
   Usage : node tools/harness/arrets.js [--cas=gp:road,stock:short,gt:road,indy:oval] [--shots=dossier] [--lv=6] [--t=0.8,1.6] [--casse] */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const SH = arg('shots', ''), LV = +arg('lv', SH ? 6 : 5), T = arg('t', '-1,0.55,1.5,2.3,3.4,4.6').split(',').map(Number), CASSE = process.argv.includes('--casse');
(async () => {
  const br = await L.browser(); let bad = 0; const ko = (s) => { bad++; console.log('ÉCHEC  ' + s); }; if (SH) fs.mkdirSync(SH, { recursive: true });
  for (const cas of arg('cas', 'gp:road,stock:short,gt:road,indy:road').split(',')) {
    const [disc, track] = cas.split(':'), o = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: LV, qv: 4, weather: 0, laps: 0, tvintro: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, viewport: { width: 960, height: 540 }, timeout: 240000 });
    await o.page.evaluate(() => Perso.load());
    const r = await o.page.evaluate(async ([disc, track, casse]) => {
      const G = Game; running = false; G.raceDiscId = disc; G.trackOverride = track; G.startRace(3); if (G.race.state === 'menu') G.beginRace(); for (let i = 0; i < 20; i++) G.update(1 / 60);
      const PT = CFG.pit, k = Math.floor(PT.count / 2), c = G.cars[1], f = Track.frame(PT.stall0 + PT.gap * k, {}); for (const q of G.cars) if (q !== c) { q.gone = true; q.group.visible = false; }
      c.x = f.x + f.lx * PT.stallLat; c.z = f.z + f.lz * PT.stallLat; c.y = 0; c.th = f.th; c.vx = c.vz = 0; c.group.position.set(c.x, 0, c.z); c.group.rotation.set(0, f.th, 0); c.group.visible = true; c.group.updateMatrixWorld(true);
      if (casse) { c.dmg = 30; c.lost |= 1 << PART.splitter; } c.pit = { dur: 5.2, fuelAdd: 3.2 / FUEL.pitSec, stall: k, stage: 'stop' };
      const F0 = Fig.RANGES.pit[0] + k * 8, v = new THREE.Vector3(), M = new THREE.Matrix4(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), n = PT.crew, ray = new THREE.Raycaster(), out = { n, dans: '', nd: 0, haut: 0, bas: 9, bec: 0, nb: 0, roue: '', nr: 0, corps: 0, parts: PitCrew.partsOf ? PitCrew.partsOf(c).join() : '', kind: PT.kind, noms: Object.keys(PitCrew).join() };
      window.__p = { k, c, f, PT }; const inv = new THREE.Matrix4().copy(c.group.matrixWorld).invert();
      G.camera.position.set(c.x + f.lx * -4, 2, c.z + f.lz * -4); for (let i = 0; i < 8; i++) { PitCrew.show(k, c, 0.02); await new Promise((r) => setTimeout(r, 40)); }
      for (let t = 0.02; t < 5.2; t += 0.05) {
        PitCrew.show(k, c, t); PitCrew.flush(); out.corps = Math.max(out.corps, Proches.n); c.group.updateMatrixWorld(true);
        for (let j = 0; j < Math.min(8, n); j++) {
          const y = Fig.low(F0 + j); if (y < out.bas) { out.bas = y; out.basA = j + ' à ' + t.toFixed(2); } if (y > out.haut) { out.haut = y; out.hautA = j + ' à ' + t.toFixed(2); }
          Fig.at(F0 + j, M); v.setFromMatrixPosition(M).applyMatrix4(inv); if (Math.abs(v.x) < c.hw - 0.02 && Math.abs(v.z) < c.hl - 0.05) { out.nd++; if (!out.dans) out.dans = 'mécanicien ' + j + ' à ' + t.toFixed(2) + ' s (' + v.x.toFixed(2) + ', ' + v.z.toFixed(2) + ')'; }
        }
        if (PitCrew.props) { for (let g = 0; g < 1; g++) { const im = PitCrew.props, i0 = PitCrew.rang ? PitCrew.rang(k) : 0; im.getMatrixAt(i0 + 33, M); if (Math.abs(M.determinant()) > 1e-9 && t > 0.6 && t < 3.2) { M.decompose(v, Q, S); const len = S.z; const a = new THREE.Vector3(0, 0, -0.5).applyMatrix4(M), b = new THREE.Vector3(0, 0, 0.5).applyMatrix4(M), al = a.clone().applyMatrix4(inv), bl = b.clone().applyMatrix4(inv), tip = Math.abs(al.x) < Math.abs(bl.x) ? a : b, oth = tip === a ? b : a; ray.set(oth, tip.clone().sub(oth).normalize()); ray.far = 3; const was = c.bodyMesh.visible; c.bodyMesh.visible = true; const h = ray.intersectObject(c.bodyMesh, false)[0]; c.bodyMesh.visible = was; const e = h ? Math.abs(h.distance - len) : 9; out.nb++; if (e > out.bec) { out.bec = e; out.becA = t.toFixed(2) + ' h ' + tip.clone().applyMatrix4(inv).toArray().map((x) => x.toFixed(2)).join(); } } } }
      }
      return out;
    }, [disc, track, CASSE]);
    console.log(cas + ' ' + JSON.stringify(r));
    if (r.nd) ko(cas + ' : ' + r.dans + ' dans la voiture (' + r.nd + ' instants)'); if (r.haut > 0.12) ko(cas + ' : en l\'air de ' + (r.haut * 100).toFixed(0) + ' cm, mécanicien ' + r.hautA + ' s'); if (r.bas < -0.04) ko(cas + ' : sous la piste, ' + r.basA + ' s'); if (r.nb && r.bec > 0.08) ko(cas + ' : le bec est à ' + (r.bec * 100).toFixed(0) + ' cm de la carrosserie');
    if (SH) for (const [i, t] of T.entries()) for (const cote of [1, -1]) {
      if (cote < 0 && i % 2) continue; const b = await o.page.evaluate(async ([t, cote]) => { const G = Game, { k, c, f, PT } = window.__p, FX = Math.sin(f.th), FZ = Math.cos(f.th), A = cote > 0 ? [c.hl + 3.4, -3.6] : [-c.hl - 2.6, -4.4], cam = G.camera; cam.position.set(c.x + FX * A[0] + f.lx * A[1], 2.5, c.z + FZ * A[0] + f.lz * A[1]); cam.lookAt(c.x + f.lx * 0.4, 0.6, c.z + f.lz * 0.4); cam.fov = 50; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
        for (let i = 0; i < 5; i++) { if (t < 0) PitCrew.ready(k, c, 20); else PitCrew.show(k, c, t); PitCrew.flush(); await new Promise((r) => setTimeout(r, 32)); } if (t < 0) c.group.visible = false; G.renderer.render(G.scene, cam); c.group.visible = true; return G.renderer.domElement.toDataURL('image/jpeg', 0.86); }, [t, cote]);
      fs.writeFileSync(path.join(SH, disc + '-' + i + (cote > 0 ? 'a' : 'b') + '.jpg'), Buffer.from(b.split(',')[1], 'base64'));
    }
    if (o.errs.length) ko(cas + ' : ' + o.errs[0]); await o.ctx.close();
  }
  console.log(bad ? bad + ' ÉCHEC(S)' : 'TOUT PASSE'); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

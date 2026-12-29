'use strict';
/* =====================================================================
   15zzzr. L'AMBIANCE DES ÉPREUVES SUR INVITATION (docs/EPREUVES.md)
   Ce qu'une grande course a de plus qu'une course ordinaire : des ballons, une fanfare, des fumigènes, une foule au complet…
   Chaque épreuve nomme ses morceaux dans EPREUVES (champ deco, 13p-epreuves.js). Un morceau = une fonction de PIECES : elle reçoit le jeu et l'épreuve, pose ses
   objets dans un groupe à part, et rend { tick(dt, G) } si quelque chose bouge. Tout est pour l'œil et l'oreille : aucun obstacle, aucun hasard de la course touché.
   Monté par Game.invStart, avancé par Game.qmTick, retiré au départ de la course suivante (Game.qmStart) et au retour en carrière.
   ===================================================================== */
const Ambiances = (() => {
  let grp = null, L = [], ev = null;
  const f = {}, rnd = (n) => mulberry32(n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), C = new THREE.Color();
  /* point du monde à l'abscisse s, à lat de l'axe (positif : à l'intérieur) ; yaw : tourné vers la piste */
  function at(s, lat, up) { s = Track.wrap(s); Track.frame(s, f); const y = (Track.elevAt ? Track.elevAt(s) : 0) + Track.heightAt(f.bank || 0, lat); return { x: f.x + f.lx * lat, y: y + (up || 0), z: f.z + f.lz * lat, yaw: Math.atan2(-f.lx * Math.sign(lat || 1), -f.lz * Math.sign(lat || 1)), th: f.th }; }
  const own = (m) => { m.userData.amb = 1; return m; };          // matière à nous : effacée avec l'ambiance (celles des personnages sont partagées)
  const mesh = (B, mat) => { const m = new THREE.Mesh(B.build(), mat || own(new THREE.MeshLambertMaterial({ vertexColors: true }))); m.castShadow = false; grp.add(m); return m; };
  const put = (B, g, x, y, z, col, rx, ry, rz) => B.addGeo(g, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(1, 1, 1)), () => col, 0);

  /* ---------- les morceaux ---------- */
  const PIECES = {
    /* toutes les places prises */
    plein() { return { tick() { CROWD_U.uFill.value = 1; } }; },

    /* des centaines de ballons lâchés de l'intérieur de l'ovale pendant le tour de lancement */
    ballons(G) {
      const n = 320, R = rnd(91), p = at(330, Track.HW + 58), g = new THREE.SphereGeometry(0.52, 10, 8); g.scale(1, 1.18, 1);
      const im = new THREE.InstancedMesh(g, own(new THREE.MeshLambertMaterial({ color: 0xffffff })), n), P = [], COL = [0xe8382e, 0xf4f6f8, 0x2f6fd6, 0xffc52e, 0x31b56a]; im.frustumCulled = false;
      for (let i = 0; i < n; i++) { P.push({ x: p.x + (R() - 0.5) * 46, z: p.z + (R() - 0.5) * 46, y: p.y + 0.6 + R() * 1.6, v: 3 + R() * 2.4, t: R() * 5, a: R() * 6.28, r: 0.8 + R() * 0.5 }); im.setColorAt(i, C.setHex(COL[i % COL.length])); im.setMatrixAt(i, ZERO); }
      grp.add(im); let t = -1;
      return { tick(dt, G) {
        const R = G.race; if (R.state === 'green' && t < 0) t = 0; if (t < 0 || t > 70) { if (im.visible && t > 70) im.visible = false; return; }
        t += dt; for (let i = 0; i < n; i++) { const b = P[i], u = Math.max(0, t - b.t), h = b.v * u; V.set(b.x + Weather.windX * u * 0.5 + Math.sin(u * 0.7 + b.a) * 1.6, b.y + h, b.z + Weather.windZ * u * 0.5 + Math.cos(u * 0.6 + b.a) * 1.6); im.setMatrixAt(i, M.compose(V, Q.identity(), S.setScalar(b.r))); }
        S.setScalar(1); im.instanceMatrix.needsUpdate = true;
      } };
    },

    /* la fanfare du village : neuf musiciens au bord de la piste, et leur air, qu'on entend en passant devant */
    fanfare(G) {
      const s0 = -24, lat = -(Track.HW + 10.5), pool = Fig.pool(9, true), gold = [0.93, 0.72, 0.24], red = [0.72, 0.12, 0.14], white = [0.95, 0.94, 0.9], dark = [0.12, 0.13, 0.16];
      { const B = new GeoBuilder(), c = at(s0 + 0.4, lat - 0.9), wood = [0.62, 0.44, 0.27]; put(B, new THREE.BoxGeometry(9.4, 0.12, 5.6), c.x, c.y + 0.5, c.z, wood, 0, c.yaw); put(B, new THREE.BoxGeometry(9.2, 0.46, 5.4), c.x, c.y + 0.23, c.z, white, 0, c.yaw);          // l'estrade et sa jupe à festons
        for (let i = 0; i < 8; i++) { const u = -4.1 + i * 1.17; put(B, new THREE.CircleGeometry(0.5, 12, Math.PI, Math.PI), c.x + Math.cos(c.yaw) * u + Math.sin(c.yaw) * 2.72, c.y + 0.5, c.z - Math.sin(c.yaw) * u + Math.cos(c.yaw) * 2.72, i % 2 ? red : gold, 0, c.yaw); } mesh(B); }
      pool.add(grp); const UP0 = 0.56, T0 = [], who = ['chef', 'trompette', 'trompette', 'trompette', 'tuba', 'trombone', 'caisse', 'tambour', 'cymbales'];
      who.forEach((k, i) => { const q = i ? at(s0 + ((i - 1) % 4) * 1.7 - 2.1 + (i > 4 ? 0.7 : 0), lat - Math.floor((i - 1) / 4) * 1.5, UP0) : at(s0, lat + 1.45, UP0); T0.push(Object.assign(q, { k, yaw: i ? q.yaw : q.yaw + Math.PI })); });
      const inst = T0.map((q) => {          // chaque instrument, dans le repère du musicien (z : devant lui)
        const B = new GeoBuilder(), cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 10), H = Math.PI / 2;
        if (q.k === 'trompette') { put(B, cyl(0.014, 0.014, 0.42), 0, 1.5, 0.36, gold, H); put(B, cyl(0.065, 0.016, 0.14, 12), 0, 1.5, 0.63, gold, H); put(B, new THREE.BoxGeometry(0.03, 0.09, 0.16), 0, 1.46, 0.36, gold); }
        else if (q.k === 'trombone') { put(B, cyl(0.013, 0.013, 0.8), 0.04, 1.48, 0.5, gold, H); put(B, cyl(0.013, 0.013, 0.6), -0.05, 1.42, 0.45, gold, H); put(B, cyl(0.09, 0.016, 0.2, 12), -0.05, 1.5, 0.75, gold, H); }
        else if (q.k === 'tuba') { put(B, cyl(0.24, 0.05, 0.42, 14), 0.2, 1.86, 0.2, gold, 0.25); put(B, new THREE.TorusGeometry(0.2, 0.06, 8, 14), 0.06, 1.24, 0.26, gold); put(B, cyl(0.05, 0.06, 0.5), 0.2, 1.45, 0.2, gold); }
        else if (q.k === 'caisse') { put(B, cyl(0.38, 0.38, 0.34, 18), 0, 1.12, 0.42, white, 0, 0, H); for (const x of [-0.17, 0.17]) put(B, cyl(0.395, 0.395, 0.035, 18), x, 1.12, 0.42, red, 0, 0, H); }
        else if (q.k === 'tambour') { put(B, cyl(0.19, 0.19, 0.17, 16), 0, 1.02, 0.34, white); put(B, cyl(0.2, 0.2, 0.03, 16), 0, 1.11, 0.34, red); put(B, cyl(0.2, 0.2, 0.03, 16), 0, 0.93, 0.34, red); }
        if (!B.p.length) return null; const m = mesh(B); m.position.set(q.x, q.y, q.z); m.rotation.y = q.yaw; return m;
      });
      const cym = [0, 1].map(() => { const B = new GeoBuilder(); put(B, new THREE.CylinderGeometry(0.17, 0.17, 0.012, 16), 0, 0, 0, gold, 0, 0, Math.PI / 2); return mesh(B); });
      { const B = new GeoBuilder(), a = at(s0 - 4.1, lat - 3.4, 0.5), b = at(s0 + 4.9, lat - 3.4, 0.5), len = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z), mid = [(a.x + b.x) / 2, a.y, (a.z + b.z) / 2];          // la banderole derrière eux, entre deux mâts
        for (const q of [a, b]) put(B, new THREE.CylinderGeometry(0.05, 0.05, 3.4, 8), q.x, q.y + 1.7, q.z, white); mesh(B);
        const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#a81f2a'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#f2c230'; g.fillRect(0, 0, 1024, 10); g.fillRect(0, 118, 1024, 10); g.fillStyle = '#fff6df'; g.font = 'bold 76px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T('FANFARE DU COMTÉ'), 512, 67);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(len, len / 8), own(new THREE.MeshLambertMaterial({ map: srgbTex(new THREE.CanvasTexture(c)), side: THREE.DoubleSide }))); m.position.set(mid[0], mid[1] + 2.75, mid[2]); m.rotation.y = T0[1].yaw; grp.add(m); }
      const hl = new THREE.Vector3(), hr = new THREE.Vector3(), o = {}, loc = (q, x, y, z) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); return [q.x + x * c + z * s, q.y + y, q.z - x * s + z * c]; }; let t = 0;
      function pose() {
        const b = t * (112 / 60) * Math.PI * 2;          // un temps de marche
        T0.forEach((q, i) => {
          const sw = Math.sin(b / 2 + i * 0.2) * 0.05, k = q.k, hit = Math.max(0, Math.sin(b)), hit2 = Math.max(0, -Math.sin(b));
          Object.assign(o, { x: q.x, y: q.y + Math.abs(Math.sin(b / 2)) * 0.02, z: q.z, yaw: q.yaw + sw, hip: 0.86, lean: 0, lL: Math.max(0, Math.sin(b / 2)) * -0.3, lR: Math.max(0, -Math.sin(b / 2)) * -0.3, kL: undefined, kR: undefined, aL: 0, aR: 0, eL: undefined, eR: undefined, hL: null, hR: null, out: 0.1, look: 0, turn: 0, suit: 0xa81f2a, acc: 0xf2c230, pants: 0x1b2130, helm: -1, capCol: 0xa81f2a, skin: undefined });
          if (k === 'chef') { o.suit = 0xf4f1e6; o.capCol = 0xf4f1e6; o.hL = loc(q, 0.42, 1.35 + 0.22 * Math.sin(b), 0.4); o.hR = loc(q, -0.42, 1.35 + 0.22 * Math.sin(b + 0.6), 0.4); }
          else if (k === 'trompette') { o.hL = loc(q, 0.03, 1.45, 0.34); o.hR = loc(q, -0.03, 1.45, 0.44); }
          else if (k === 'trombone') { o.hL = loc(q, 0.05, 1.42, 0.3); o.hR = loc(q, -0.02, 1.42, 0.5 + 0.12 * Math.sin(b / 2)); }
          else if (k === 'tuba') { o.hL = loc(q, 0.22, 1.18, 0.34); o.hR = loc(q, -0.1, 1.28, 0.36); }
          else if (k === 'caisse') { o.hL = loc(q, 0.42 - 0.16 * hit, 1.15, 0.42); o.hR = loc(q, -0.42 + 0.16 * hit2, 1.15, 0.42); }
          else if (k === 'tambour') { o.hL = loc(q, 0.12, 1.16 + 0.1 * Math.abs(Math.sin(b * 2)), 0.34); o.hR = loc(q, -0.12, 1.16 + 0.1 * Math.abs(Math.cos(b * 2)), 0.34); }
          else { const d = 0.06 + 0.3 * (1 - hit2); o.hL = loc(q, d, 1.35, 0.42); o.hR = loc(q, -d, 1.35, 0.42); cym[0].position.set(...o.hL); cym[1].position.set(...o.hR); for (const c of cym) c.rotation.y = q.yaw; }
          pool.set(i, o);
        });
        pool.flush();
      }
      pose(); const mus = marche(T0[4]);
      return { tick(dt, G) { t += dt; const c = G.camera.position, d = Math.hypot(c.x - T0[0].x, c.z - T0[0].z); if (d < 160) pose(); mus.tick(G, d); }, stop() { mus.stop(); }, pool, at: T0[0] };
    }
  };

  /* ---------- l'air de la fanfare : une marche à deux temps, écrite pour le jeu ; jouée note à note, un peu fausse, plus fort quand on est près ---------- */
  const AIR = [[67, 1], [72, 1], [76, 1.5], [74, 0.5], [72, 1], [69, 1], [67, 2], [65, 1], [69, 1], [74, 1.5], [72, 0.5], [71, 1], [67, 1], [72, 2],
    [76, 1], [77, 1], [79, 1.5], [77, 0.5], [76, 1], [72, 1], [74, 2], [71, 1], [74, 1], [77, 1.5], [74, 0.5], [71, 0.5], [72, 0.5], [74, 1], [72, 2]], BASSE = [48, 55, 48, 55, 53, 57, 48, 55, 50, 57, 55, 59, 55, 50, 48, 55, 48, 55, 48, 55, 52, 57, 55, 50, 55, 59, 55, 53, 55, 50, 48, 55];
  function marche(src) {
    let g = null, pan = null, next = 0, i = 0, b = 0, X = null; const beat = 60 / 112, R = rnd(5);
    return {
      tick(G, d) {
        const A = Sound.live() && Sound.api(), v = A ? 0.55 * Math.pow(clamp(1 - d / 150, 0, 1), 2) : 0; if (!A || G.paused) return;
        if (X !== A.ctx) { X = A.ctx; g = X.createGain(); g.gain.value = 0; pan = X.createStereoPanner ? X.createStereoPanner() : null; if (pan) { g.connect(pan); pan.connect(A.fx); } else g.connect(A.fx); next = X.currentTime + 0.1; i = b = 0; }
        g.gain.setTargetAtTime(v, X.currentTime, 0.12); if (pan) { const e = G.camera.matrixWorldInverse.elements, x = e[0] * src.x + e[8] * src.z + e[12]; pan.pan.setTargetAtTime(clamp(x / Math.max(6, d), -0.8, 0.8), X.currentTime, 0.1); }
        if (v < 0.004) { next = X.currentTime + 0.1; return; } if (next < X.currentTime) next = X.currentTime + 0.05;
        while (next < X.currentTime + 0.35) {          // un temps à la fois
          const t = next, q = b % 32; Synth.note(X, g, t, midiHz(BASSE[q] - 12) * (1 + (R() - 0.5) * 0.008), beat * 0.8, 'sawtooth', 0.34, 420, 0.03); Synth.kick(X, g, t, 0.35);
          for (const k of [0, 4, 7]) Synth.note(X, g, t + beat / 2, midiHz(60 + k), beat * 0.32, 'sawtooth', 0.07, 1300, 0.015); Synth.snare(X, g, t + beat / 2, 0.16); if (q % 4 === 3) Synth.burst(X, g, t, 0.5, 'highpass', 5200, 0.6, 0.12);
          let at0 = 0; for (let k = 0; k < AIR.length; k++) { const [m, len] = AIR[k]; if (at0 >= q && at0 < q + 1) for (const dt of [0, 1]) Synth.note(X, g, t + (at0 - q) * beat + R() * 0.02, midiHz(m + (dt ? -3 : 0)) * (1 + (R() - 0.5) * 0.012), len * beat * 0.9, dt ? 'square' : 'sawtooth', dt ? 0.07 : 0.17, 2300, 0.03); at0 += len; }
          b++; next += beat;
        }
      },
      stop() { if (g) try { g.gain.setTargetAtTime(0, X.currentTime, 0.05); setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 400); } catch (e) {} g = null; X = null; }
    };
  }

  /* ---------- montage et démontage ---------- */
  function clear() {
    for (const p of L) if (p.stop) p.stop(); L = []; ev = null; if (!grp) return;
    grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m && m.userData && m.userData.amb) { if (m.map) m.map.dispose(); m.dispose(); } }); if (grp.parent) grp.parent.remove(grp); grp = null;
  }
  function start(G, e) {
    clear(); ev = e; if (!e || !e.deco || G.sceneryLevel === undefined) return; grp = new THREE.Group(); grp.name = 'ambiance'; G.scene.add(grp);
    for (const k of e.deco) if (PIECES[k]) { const p = PIECES[k](G, e); if (p) { p.k = k; L.push(p); } }
  }
  const tick = (G, dt) => { for (const p of L) if (p.tick) p.tick(dt, G); };
  return { start, tick, clear, PIECES, at, get list() { return L; }, get group() { return grp; } };
})();

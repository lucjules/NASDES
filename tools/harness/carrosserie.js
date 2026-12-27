#!/usr/bin/env node
'use strict';
/* Pièces dans le vide (15zzyb-chassis.js) : pour chaque silhouette et chaque niveau de détail, la carrosserie est découpée en
   morceaux (triangles qui se touchent), puis les morceaux à moins de 5 cm les uns des autres sont regroupés : tout ce qui n'est pas
   relié au groupe principal (la caisse) flotte — une roue sans bras, un aileron décollé, un rétroviseur en l'air (le pilote,
   assis dans la voiture, n'est pas compté).
   1. Voiture neuve : rien ne doit flotter.
   2. Voiture très abîmée (chocs de 14 % tout autour, jusqu'à 84 % de dégâts) : rien ne doit s'être détaché (avant : ailerons,
      phares, échappements, arceaux restaient sur place à côté d'une caisse enfoncée de 60 cm).
   3. Flashback et remise à neuf : la forme revient exactement à l'état neuf (tôle, roues, vitres).
   Écart toléré : 5 cm neuve, 8 cm abîmée (la tôle froissée bouge de ±60 % autour du champ lisse des pièces rigides).
   Usage : node tools/harness/carrosserie.js [--only=f1,stock] [--lv=0,1,3] [--hits=6] [--gap=0.05] [--gap2=0.08] [--shots=dossier]
   --shots : photo de chaque pièce en défaut, peinte en rose (neuve, puis abîmée). */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const only = arg('only', '').split(',').filter(Boolean), lvs = arg('lv', '0,1,3').split(',').map(Number), hits = +arg('hits', 6), gap = +arg('gap', 0.05), gap2 = +arg('gap2', 0.08), shots = arg('shots', '');
const fs = require('fs'), path = require('path');
(async () => {
  const br = await L.browser();
  const o = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 4, qv: 3 }, meta: { tuto: 1 } }) }, viewport: { width: 880, height: 560 }, timeout: 120000 });
  const { page } = o;
  if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.evaluate(() => NASDES.Game.startRace(3)); await L.sim(page, 2, { drawEvery: 0 }); await page.evaluate(() => { NASDES.Game.paused = true; }); }
  await page.evaluate(([gap0, gap2]) => {
    let gap = gap0;
    /* morceaux : triangles reliés par un sommet commun (au millimètre) */
    function pieces(P, n, skip) {
      const up = new Int32Array(n).map((_, i) => i), f = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }, un = (a, b) => { a = f(a); b = f(b); if (a !== b) up[a] = b; };
      const seen = new Map();
      for (let i = 0; i < n; i++) { if (skip[i]) continue; if (i % 3) un(i, i - (i % 3)); const k = Math.round(P[i * 3] * 1000) + ',' + Math.round(P[i * 3 + 1] * 1000) + ',' + Math.round(P[i * 3 + 2] * 1000); const j = seen.get(k); if (j == null) seen.set(k, i); else un(i, j); }
      const id = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) if (!skip[i]) id[i] = f(i); return id;
    }
    /* distance² d'un point à un triangle (point le plus proche, Ericson) */
    function d2tri(px, py, pz, P, t) {
      const o = t * 9, ax = P[o], ay = P[o + 1], az = P[o + 2], bx = P[o + 3], by = P[o + 4], bz = P[o + 5], cx = P[o + 6], cy = P[o + 7], cz = P[o + 8];
      const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
      const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let qx, qy, qz;
      if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; }
      else {
        const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
        if (d3 >= 0 && d4 <= d3) { qx = bx; qy = by; qz = bz; }
        else {
          const vc = d1 * d4 - d3 * d2;
          if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = ax + abx * v; qy = ay + aby * v; qz = az + abz * v; }
          else {
            const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
            if (d6 >= 0 && d5 <= d6) { qx = cx; qy = cy; qz = cz; }
            else {
              const vb = d5 * d2 - d1 * d6;
              if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = ax + acx * w; qy = ay + acy * w; qz = az + acz * w; }
              else {
                const va = d3 * d6 - d5 * d4;
                if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); qx = bx + (cx - bx) * w; qy = by + (cy - by) * w; qz = bz + (cz - bz) * w; }
                else { const dn = 1 / (va + vb + vc), v = vb * dn, w = vc * dn; qx = ax + abx * v + acx * w; qy = ay + aby * v + acy * w; qz = az + abz * v + acz * w; }
              }
            }
          }
        }
      }
      return (px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2;
    }
    /* groupes : morceaux à moins de `gap` l'un de l'autre (un sommet de l'un près d'une face de l'autre ; pour ce qui reste isolé,
       aussi un point de ses arêtes, tous les 3 cm : une barre qui traverse une plaque y est accrochée) */
    let HEAD = null;
    function groups(P, n, id, skip) {
      const up = new Map(), f = (i) => { let r = i; while (up.get(r) !== r) r = up.get(r); return r; }, un = (a, b) => { a = f(a); b = f(b); if (a !== b) up.set(a, b); };
      for (let i = 0; i < n; i++) if (!skip[i] && !up.has(id[i])) up.set(id[i], id[i]);
      const C = 0.15, grid = new Map(), key = (a, b, d) => (a + 4096) * 67108864 + (b + 4096) * 8192 + (d + 4096), nt = n / 3, g2 = gap * gap;
      for (let t = 0; t < nt; t++) {
        if (skip[t * 3]) continue; const o = t * 9;
        const x0 = Math.floor((Math.min(P[o], P[o + 3], P[o + 6]) - gap) / C), x1 = Math.floor((Math.max(P[o], P[o + 3], P[o + 6]) + gap) / C);
        const y0 = Math.floor((Math.min(P[o + 1], P[o + 4], P[o + 7]) - gap) / C), y1 = Math.floor((Math.max(P[o + 1], P[o + 4], P[o + 7]) + gap) / C);
        const z0 = Math.floor((Math.min(P[o + 2], P[o + 5], P[o + 8]) - gap) / C), z1 = Math.floor((Math.max(P[o + 2], P[o + 5], P[o + 8]) + gap) / C);
        for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) for (let d = z0; d <= z1; d++) { const k = key(a, b, d), l = grid.get(k); if (l) l.push(t); else grid.set(k, [t]); }
      }
      const near = (x, y, z, q) => { const l = grid.get(key(Math.floor(x / C), Math.floor(y / C), Math.floor(z / C))); if (!l) return; for (const t of l) { const r = id[t * 3]; if (r === q || f(r) === f(q)) continue; if (d2tri(x, y, z, P, t) < g2) un(q, r); } };
      for (let i = 0; i < n; i++) if (!skip[i]) near(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], id[i]);
      const main = () => { const sz = new Map(); for (let i = 0; i < n; i++) if (!skip[i]) { const r = f(id[i]); sz.set(r, (sz.get(r) || 0) + 1); } let m = null, mx = -1; for (const [r, s] of sz) if (s > mx) { mx = s; m = r; } return m; };
      let m = main();
      for (let t = 0; t < nt; t++) {
        const i = t * 3; if (skip[i] || f(id[i]) === m) continue;
        for (let e = 0; e < 3; e++) {
          const a = (i + e) * 3, b = (i + (e + 1) % 3) * 3, L2 = Math.hypot(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]), k = Math.ceil(L2 / 0.03);
          for (let s = 1; s < k; s++) { const u = s / k; near(P[a] + (P[b] - P[a]) * u, P[a + 1] + (P[b + 1] - P[a + 1]) * u, P[a + 2] + (P[b + 2] - P[a + 2]) * u, id[i]); }
        }
      }
      m = main();
      const drv = new Set(); if (HEAD) for (let i = 0; i < n; i++) if (!skip[i] && (P[i * 3] - HEAD[0]) ** 2 + (P[i * 3 + 1] - HEAD[1]) ** 2 + (P[i * 3 + 2] - HEAD[2]) ** 2 < 0.1) drv.add(f(id[i]));          // le pilote est assis dans la voiture
      const lone = new Map(); for (let i = 0; i < n; i++) { if (skip[i]) continue; const r = f(id[i]); if (r === m || drv.has(r)) continue; let e = lone.get(r); if (!e) lone.set(r, e = { n: 0, x: 0, y: 0, z: 0, vs: [] }); e.n++; e.vs.push(i); e.x += P[i * 3]; e.y += P[i * 3 + 1]; e.z += P[i * 3 + 2]; }
      /* écart avec la caisse : plus courte distance d'un sommet du morceau à une face du groupe principal (et l'inverse) */
      const mt = []; for (let t = 0; t < nt; t++) if (!skip[t * 3] && f(id[t * 3]) === m) mt.push(t);
      const gapOf = (vs) => {
        let lo = [9, 9, 9], hi = [-9, -9, -9]; for (const i of vs) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], P[i * 3 + a]); hi[a] = Math.max(hi[a], P[i * 3 + a]); }
        let best = 1; const mine = new Set(vs.map((i) => (i / 3) | 0)), near = (t, d) => { const o = t * 9; for (let a = 0; a < 3; a++) { const l = Math.min(P[o + a], P[o + 3 + a], P[o + 6 + a]), h = Math.max(P[o + a], P[o + 3 + a], P[o + 6 + a]); if (l > hi[a] + d || h < lo[a] - d) return false; } return true; };
        for (const t of mt) { if (!near(t, best)) continue; for (const i of vs) { const d = d2tri(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], P, t); if (d < best * best) best = Math.sqrt(d); } }
        for (const t of mine) for (const u of mt) { if (!near(u, best)) continue; for (let v = 0; v < 3; v++) { const j = u * 3 + v; const d = d2tri(P[j * 3], P[j * 3 + 1], P[j * 3 + 2], P, t); if (d < best * best) best = Math.sqrt(d); } }
        return best;
      };
      return [...lone.values()].map((e) => ({ x: e.x / e.n, y: e.y / e.n, z: e.z / e.n, n: e.n, vs: e.vs, gap: gapOf(e.vs) }));
    }
    /* carrosserie + vitres (en Hyper Max elles sont à part) */
    const all = (c, rest) => { const a = rest ? c.restPos : c.geo.attributes.position.array, gm = c.glassMesh; if (!gm) return a; const G = gm.geometry.userData.chs, b = rest && G ? G.rest : gm.geometry.attributes.position.array, r = new Float32Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; };
    const fmt = (l) => l.map((e) => '(' + e.x.toFixed(2) + ' ' + e.y.toFixed(2) + ' ' + e.z.toFixed(2) + ' ×' + e.n + (e.gap < 1 ? ' à ' + Math.round(e.gap * 100) + ' cm' : ' à plus de 1 m') + ')');
    const c = NASDES.Game.player, S = {};
    window.__CR = {
      run(kind, lv, hits) {
        CarLOD.lv = lv; CarLOD.of = () => lv; const era = EPOQUES_F1.findIndex((e) => e.id === kind); const old = /^(stock|hyper|rx|heavy)(\d)$/.exec(kind); rebuildCar(c, era >= 0 ? 'f1' : old ? old[1] : kind, era >= 0 ? { mdl: era } : old ? { mdl: +old[2] } : null);          /* « gp60 » : la monoplace d'une époque ; « stock3 » : une voiture d'époque (05xa) */ c.resetDamage(); HEAD = c.head;
        const nb = c.geo.attributes.position.count, P = all(c, true), n = P.length / 3, pt = c.geo.userData.part;
        const skip = new Uint8Array(n), id = pieces(P, n, skip);
        S.neuf = groups(P, n, id, skip); S.nb = nb;
        /* chocs tout autour, sans laisser la voiture abandonner */
        const H = [[0, 1], [0, -1], [1, 0], [-1, 0], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
        for (let k = 0; k < hits; k++) { const h = H[k % H.length], lx = h[0] * c.hw, lz = h[1] * c.hl, wx = lx * Math.cos(c.th) + lz * Math.sin(c.th), wz = -lx * Math.sin(c.th) + lz * Math.cos(c.th); c.hitCool = 0; hitCar(c, 14, wx, wz, -wx, -wz); c.out = false; flushDents(c, 99); }
        const lost = c.lost | 0; for (let i = 0; i < nb; i++) if (pt && pt[i] && (lost >> pt[i]) & 1) skip[i] = 1;
        const P0 = all(c, false); gap = gap2; S.abime = groups(P0, n, id, skip); gap = gap0;
        let moved = 0; for (let i = 0; i < nb; i++) moved = Math.max(moved, Math.hypot(P0[i * 3] - c.restPos[i * 3], P0[i * 3 + 1] - c.restPos[i * 3 + 1], P0[i * 3 + 2] - c.restPos[i * 3 + 2]));
        const wo = (c.wheels || []).map((w, k) => Math.hypot(...Chassis.off(c, k))).reduce((a, b) => Math.max(a, b), 0);
        return { kind, lv, n: nb, neuf: fmt(S.neuf), abime: fmt(S.abime), moved: +moved.toFixed(2), wheel: +wo.toFixed(2), lost, dmg: Math.round(c.dmg), cn: S.neuf.map((e) => [e.x, e.y, e.z]), ca: S.abime.map((e) => [e.x, e.y, e.z]) };
      },
      /* remise à neuf : tout revient à l'état neuf */
      finish() {
        const P0 = c.geo.attributes.position.array, n = P0.length; c.resetDamage(); let back = 0; for (let i = 0; i < n; i++) back = Math.max(back, Math.abs(P0[i] - c.restPos[i]));
        let gl = 0; if (c.glassMesh) { const G = c.glassMesh.geometry.userData.chs, a = c.glassMesh.geometry.attributes.position.array; if (G) for (let i = 0; i < a.length; i++) gl = Math.max(gl, Math.abs(a[i] - G.rest[i])); }
        return { back: +back.toFixed(4), glass: +gl.toFixed(4) };
      },
      /* peint en rose les morceaux isolés (de la caisse ; les vitres n'ont pas de couleur) ; off : remet les couleurs */
      paint(which, on) {
        const col = c.geo.attributes.color; if (on) { S.col = col.array.slice(); for (const e of S[which]) for (const i of e.vs) if (i < S.nb) col.array.set([1, 0, 1], i * 3); } else if (S.col) col.array.set(S.col);
        col.needsUpdate = true;
      },
      /* vue sur un point de la voiture, de l'extérieur */
      look(p, side) {
        const G = NASDES.Game; if (!Photo.on) Photo.begin(c); const ph = document.getElementById('photo'); if (ph) ph.style.visibility = 'hidden';
        const d = side ? new THREE.Vector3(p[0] < -0.05 ? -1 : 1, 0.12, 0.25) : new THREE.Vector3(p[0], p[1] - 0.4, p[2]); if (d.lengthSq() < 0.04) d.set(0.6, 0.5, 1); d.normalize(); if (!side) { d.y = Math.max(d.y, 0.25); d.normalize(); }
        const s = Math.max(1, c.hl / 2.2); c.pivot.updateMatrixWorld(true);
        const a = c.pivot.localToWorld(new THREE.Vector3(p[0] + d.x * 1.6 * s + 0.4 * s, p[1] + d.y * 1.6 * s + 0.3 * s, p[2] + d.z * 1.6 * s)), b = c.pivot.localToWorld(new THREE.Vector3(...p));
        Photo.apply = function (cam) { cam.position.copy(a); cam.lookAt(b); if (cam.fov !== 50) { cam.fov = 50; cam.updateProjectionMatrix(); } };
        G.render();
      },
    };
  }, [gap, gap2]);
  const rows = [];
  const kinds = ['stock', 'truck', 'tour', 'mod', 'vintage', 'hyper', 'late', 'sprint', 'indy', 'gt', 'f1', 'fs', 'fr', 'proto', 'kart', 'rx', 'fe', 'midget', 'legends', 'smod', 'drift', 'derby', 'mower', 'monster', 'heavy', 'heavy1', 'heavy2', 'gp60', 'gp70', 'gp80', 'gp00', 'gp10', 'gp18', 'gp26', ...[3, 4, 5, 6, 7, 8].flatMap((i) => ['stock' + i, 'hyper' + i]), 'rx3', 'rx4', 'rx5', 'rx6'].filter((k) => !only.length || only.includes(k) || (/\d$/.test(k) && only.includes(k.slice(0, -1))) || (/^gp/.test(k) && only.includes('f1')));
  const shoot = async (r, which, pts) => {
    if (!shots || !pts.length) return;
    await page.evaluate((w) => __CR.paint(w, true), which);
    for (let k = 0; k < Math.min(pts.length, 6); k++) {
      for (const sd of [0, 1]) {
        await page.evaluate(([p, sd]) => __CR.look(p, sd), [pts[k], sd]); await page.waitForTimeout(40); await page.evaluate(() => NASDES.Game.render());
        await page.screenshot({ path: path.join(shots, r.kind + '-' + r.lv + '-' + which + '-' + k + (sd ? 'b' : 'a') + '.jpg'), type: 'jpeg', quality: 80 });
      }
    }
    await page.evaluate((w) => __CR.paint(w, false), which);
  };
  for (const kind of kinds) for (const lv of lvs) {
    const r = await page.evaluate(([k, l, h]) => __CR.run(k, l, h), [kind, lv, hits]);
    await shoot(r, 'abime', r.ca);
    Object.assign(r, await page.evaluate(() => __CR.finish()));
    await shoot(r, 'neuf', r.cn);
    rows.push(r);
  }
  let bad = 0;
  for (const r of rows) {
    const ko = r.neuf.length || r.abime.length || r.back > 1e-4 || r.glass > 1e-4;
    if (ko) bad++;
    console.log((r.kind + '/' + r.lv).padEnd(11), String(r.n).padStart(6), 'sommets', ' choc max', String(r.moved).padStart(4), 'm, roue', String(r.wheel).padStart(4), 'm', r.lost ? ' pièces arrachées ' + r.lost : '',
      r.neuf.length ? '\n   NEUVE, flotte : ' + r.neuf.join(' ') : '', r.abime.length ? '\n   ABÎMÉE, détaché : ' + r.abime.join(' ') : '', r.back > 1e-4 || r.glass > 1e-4 ? '\n   REMISE À NEUF incomplète : ' + r.back + ' / vitres ' + r.glass : '', ko ? '' : '  ok');
  }
  if (o.errs.length) { console.log('erreurs de la page :', o.errs.slice(0, 3)); bad++; }
  console.log('\n' + rows.length + ' formes · ' + (bad ? bad + ' en défaut' : 'tout est relié'));
  await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

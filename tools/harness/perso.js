#!/usr/bin/env node
'use strict';
/* Personnages (js/06g-perso.js, 06h-gestes.js, 06i-tenues.js) : le corps se charge, chaque geste garde les pieds hors du sol et reste possible, chaque tenue et chaque coiffe se pose, rien ne reste en mémoire. Sans le jeu : quelques secondes. */
const L = require('./lib.js'); let bad = 0; const ok = (n, c, d) => { console.log((c ? 'ok   ' : 'RATE ') + n + (d != null ? '  ' + d : '')); if (!c) bad++; };
(async () => {
  const br = await L.browser(), port = await L.server(), page = await br.newPage(), errs = []; page.on('pageerror', (e) => { if (!/I18N/.test(e.message)) errs.push(e.message); });
  await page.route('**/perso-banc.html', (r) => r.fulfill({ contentType: 'text/html', body: ['vendor/three.min.js', 'js/00-i18n.js', 'js/00a-paquets.js', 'js/02-utils.js', 'js/02c-miroir.js', 'js/04a-marques.js', 'js/06g-perso.js', 'js/06i-tenues.js', 'js/06j-profils.js'].map((s) => '<script src="/' + s + '"></script>').join('') }));
  await page.goto('http://127.0.0.1:' + port + '/perso-banc.html');
  const r = await page.evaluate(async () => {
    const o = { ok: await Perso.load(), sol: [], fin: [], tri: [], tenues: [], coiffes: [], tailles: {} }; if (!o.ok) return o; const v = new THREE.Vector3(), p = Perso.make({}); o.tri = p.skin.userData.lods.map((g, l) => [p.skin, p.cloth, p.hair].reduce((a, m) => a + m.userData.lods[l].index.count / 3, 0));
    const low = (q) => { q.root.updateMatrixWorld(true); q.sk.update(); const m = q.cloth, P = m.geometry.attributes.position; let y = 9; for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i); m.applyBoneTransform(i, v); y = Math.min(y, v.y); } return y; };
    for (const g of [].concat(Perso.GESTES.length ? Perso.GESTES : Object.keys(Perso.GESTES))) { p.geste(g); p.fade = 1; let lo = 9, nan = false; for (let i = 0; i < 4; i++) { p.update(0.37); lo = Math.min(lo, low(p)); for (const b of p.sk.bones) if (!isFinite(b.quaternion.x + b.position.y)) nan = true; } if (nan) o.fin.push(g); if (lo < -0.045) o.sol.push(g + ' ' + lo.toFixed(3)); }
    const t0 = performance.now(); for (let i = 0; i < 300; i++) p.update(0.016); o.ms = (performance.now() - t0) / 300;
    for (const t in Tenues.TYPES) for (const m of [0, 1, 2]) { try { p.habille({ type: t, motif: m, logos: [1, 2, 3], num: 7, nom: 'Essai', gants: 0x222222 }); } catch (e) { o.tenues.push(t + ' ' + e.message); } }
    for (const c in Coiffes.KIND) { try { const q = Perso.make({ coiffe: { type: c, logo: 2 } }); if (!q.coiffe || !q.coiffe.children.length) o.coiffes.push(c); if (c === 'integral') q.coiffe.userData.visiere(0.5); q.dispose(); } catch (e) { o.coiffes.push(c + ' ' + e.message); } }
    for (const a of [6, 9, 13, 16, 30, 70]) { const q = Perso.make({ age: a }); o.tailles[a] = +q.H.toFixed(2); q.dispose(); } o.gens = 0; for (const c in Profils.S) for (let n = 0; n < 2; n++) for (const L of [Profils.pilote(c, n), Profils.equipe(c, n), Profils.autour(c, n)]) { if (!Perso.GESTES[L.geste]) { o.fin.push('geste inconnu ' + c + ' ' + L.geste); continue; } const q = Perso.make(L); q.geste(L.geste); q.update(0.1); if (!isFinite(q.H + q.sk.bones[5].quaternion.x)) o.fin.push(c); if (n === 0) o.gens++; q.dispose(); } p.lod(2); p.update(0.1); p.lod(0); p.update(0.1); return o;
  });
  ok('le corps se charge', r.ok); if (r.ok) {
    ok('gestes : pieds jamais sous le sol', !r.sol.length, r.sol.join(', ')); ok('gestes : aucune pose impossible', !r.fin.length, r.fin.join(', ')); ok('tenues peintes', !r.tenues.length, r.tenues.join(', ')); ok('coiffes posées', !r.coiffes.length, r.coiffes.join(', '));
    ok('trois niveaux de détail', r.tri[0] > r.tri[1] * 1.6 && r.tri[1] > r.tri[2] * 1.6 && r.tri[2] < 6000, r.tri.join(' / ') + ' triangles'); ok('une pose coûte peu', r.ms < 1, r.ms.toFixed(3) + ' ms'); ok('chaque sport a ses gens', r.gens === 75, r.gens + ' fiches'); ok('la taille suit l\'âge', r.tailles[6] < 1.25 && r.tailles[13] > 1.4 && r.tailles[13] < 1.7 && r.tailles[30] > 1.7, JSON.stringify(r.tailles));
  }
  ok('aucune erreur', !errs.length, errs.slice(0, 3).join(' | ')); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})();

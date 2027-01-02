#!/usr/bin/env node
'use strict';
/* Banc des circuits du fun (docs/CIRCUITS-FUN.md). Pour chaque circuit :
   1. rangé à part : ni dans les listes des catégories, ni dans le compte des circuits ; la route pliée est continue
   2. rien du décor ne traverse la route (rayons tirés le long de la piste, entrée et sortie des passages comprises)
   3. une course entière, toutes les voitures mélangées : durée, tours, arrivées, chutes, passages pris, voitures coincées
   4. le joueur : passage secret par le bord, chute dans un vide puis retour, saut qui franchit son vide, piège qui touche
   5. même graine, même course ; flashback au milieu d'un pli ou d'un vide
   Usage : node tools/harness/fous.js [--only=chambre,foire] [--fun] (course entière en Kart fun aussi) */
const L = require('./lib.js'), arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k)); return a ? a.split('=')[1] || '1' : d; };
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 4 }, meta: { tuto: 1 } }) };
(async () => {
  const br = await L.browser(); let bad = 0; const dit = (ok, s) => { if (!ok) bad++; console.log((ok ? 'OK     ' : 'ÉCHEC  ') + s); };
  const first = await L.open(br, 'menu=0&fixedres=1&seed=5', { storage: SAVE, init: L.CLOCK }); let ids = await first.page.evaluate(() => { const o = []; for (const id of FOUS) o.push([id, Object.keys(TRACKS).includes(id), Object.values(DISC).some((d) => d.tracks.includes(id))]); return o; }); await first.ctx.close();
  dit(ids.every((x) => !x[1] && !x[2]), ids.length + ' circuits du fun, à part des autres'); ids = ids.map((x) => x[0]); const only = arg('only', ''); if (only) ids = ids.filter((i) => only.split(',').includes(i));
  const essai = async (id) => {
    const { ctx, page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=5', { storage: SAVE, init: L.CLOCK, timeout: 180000 }), t0 = Date.now(), N = (s) => id + ' : ' + s;
    await page.evaluate(() => {
      const G = Game; G.render = () => {}; window.lance = (id, tab, cat) => { const q = Save.quick.last; G.showQuick(tab); q.cat = cat || 'stock'; q.track = id; q.fmix = 1; q.fspd = 1; q.fgrav = 0; q.fjeu = 0; G.qFix(q); G.quickAct('go'); G.startRace(5); G.loopOff = true; return Track.id + ' ' + G.cars.length; };
      window.auto = () => { const p = G.player, a = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; p._autoOn = true; AI.make(p, G.rng, 0, false); p.ctrl = a; G.playerCtrl = a; };
      window.vert = () => { for (let i = 0; i < 2400 && G.race.state !== 'green'; i++) G.update(1 / 60); };
    });
    const pret = () => page.waitForFunction(() => Paquets.pret('fous') && !Paquets.enCours, null, { timeout: 60000 });
    const w = await page.evaluate((id) => lance(id, 'party'), id); await pret(); dit(w.startsWith(id + ' '), N('la course part (' + w + ' voitures)'));
    /* 1. continuité, 2. rien en travers */
    const g = await page.evaluate(() => {
      const o = { saut: 0, bas: 0, mur: {} }, T3 = NASDES.THREE, R = new T3.Raycaster(), W = Track.HW - 0.6, V = (p) => new T3.Vector3(...p), M = []; Game.envGroup.updateMatrixWorld(true); Game.envGroup.traverse((m) => { if (m.isMesh && m.visible && !m.isInstancedMesh && !m.userData.piege) { m.geometry.boundingSphere || m.geometry.computeBoundingSphere(); M.push(m); const k = [].concat(m.material); for (const x of k) x.side = 2; } });
      for (let s = 0; s < Track.total; s += 1) { const a = Fou.at(s, 0, 0), b = Fou.at(s + 1, 0, 0), d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d > o.saut) o.saut = d; o.bas = Math.min(o.bas, a[1]); }
      const tir = (a, b, nom) => { const A = V(a), D = V(b).sub(A), l = D.length(); R.set(A, D.normalize()); R.near = 0; R.far = l; const h = R.intersectObjects(M, false); if (h.length) { const k = nom(); o.mur[k] = (o.mur[k] || 0) + 1; if (!(k in (o.pt = o.pt || {}))) o.pt[k] = (h[0].object.material.type || '') + h[0].object.material.transparent + h[0].point.toArray().map((x) => +x.toFixed(1)).join(' '); if (!o.ex) o.ex = h[0].point.toArray().map((x) => +x.toFixed(1)).join(' '); } };
      for (let s = 0; s < Track.total - 4; s += 4) { if (Fun.layout().ramps.some((q) => { const d = Track.wrapDelta(s, q.s); return d > -6 && d < 12; })) continue; for (const l of [-W, 0, W]) for (const h of [0.7, 2.6]) tir(Fou.at(s, l, h), Fou.at(s + 4, l, h), () => 's' + Math.round(s / 20) * 20); }
      for (const p of Fou.passages) for (let i = 0; i < 40; i++) { const a = p.P[i], b = p.P[i + 1]; tir([a[0], lerp(p.y0, p.y1, i / 40) + 1, a[1]], [b[0], lerp(p.y0, p.y1, (i + 1) / 40) + 1, b[1]], () => 'passage ' + i); }
      o.plis = Fou.plis.length; o.tri = M.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0) | 0; return o;
    });
    dit(g.saut < 2.3, N('route continue (' + g.saut.toFixed(2) + ' m au plus par mètre), ' + g.tri + ' triangles au niveau ' + 'bas')); dit(!Object.keys(g.mur).length, N('rien en travers de la route' + (g.ex ? ' : ' + JSON.stringify(g.mur) + ' · ' + JSON.stringify(g.pt) : '')));
    /* 3. course entière, deux fois la même graine sur le début */
    const s = await page.evaluate(() => [0, 1].map(() => { const G = Game; G.startRace(5); auto(); vert(); for (let i = 0; i < 1500; i++) G.update(1 / 60); return G.cars.filter((c) => !c.absent).map((c) => [c.x, c.z, c.vf, c.fxt, c.fpg].map((v) => (+v || 0).toFixed(4)).join()).join('|'); }));          // d'une traite : aucune image du navigateur entre les deux
    dit(s[0] === s[1], N('même graine, même course'));
    const r = await page.evaluate(() => {
      const G = Game, F = { ch: 0, pa: 0, dur: 0, lents: 0 }, P = G.cars.map(() => [0, 0, 0]), n = G.cars.length; let t = 0, lent = {};
      while (t < 420 && !G.cars.every((c) => c.absent || c.finished || c.gone)) { G.update(1 / 60); t += 1 / 60; G.cars.forEach((c, i) => { const q = P[i]; if (c.fxt > 0 && !q[0]) F.ch++; if (c.fpg && !q[1]) F.pa++; q[0] = c.fxt > 0; q[1] = c.fpg; q[2] = c.vf < 2 && !c.absent && !c.gone && !c.finished && !(c.fsT > 0) && !(c.fxt > 0) ? q[2] + 1 / 60 : 0; if (q[2] > 5) { F.lents++; lent[c.cat || c.kind] = Math.round(c.pj.s); q[2] = -1e9; } }); if (G.race.state === 'finished' && t > 400) break; }
      const C = G.cars.filter((c) => !c.absent), fin = C.filter((c) => c.finished).length; return Object.assign(F, { t: t + 30, laps: G.race.laps, fin, n: C.length, best: Math.min(...C.map((c) => c.bestLap || c.lastLap || 1e9)), lent, total: Track.total });
    });
    dit(r.fin >= r.n * 0.9, N(r.fin + ' voitures à l\'arrivée sur ' + r.n + ', ' + r.laps + ' tours, ' + Math.round(r.t) + ' s, meilleur tour ' + r.best.toFixed(1) + ' s')); dit(r.lents <= 2, N(r.lents + ' voitures coincées ' + JSON.stringify(r.lent))); dit(r.t > 110 && r.t < 300, N('une course d\'environ trois minutes')); dit(r.ch <= r.n * r.laps * 0.5, N(r.ch + ' chutes, ' + r.pa + ' passages pris par les adversaires'));
    /* 4. le joueur */
    await page.evaluate((id) => lance(id, 'party'), id); await pret(); const j = await page.evaluate(() => {
      const G = Game, p = G.player, o = {}; vert(); for (const c of G.cars) if (c !== p) { c.gone = true; c.group.visible = false; } const libre = () => { p.fim = p.fgh = p.fsT = p.fxt = p.fpg = 0; p.fh = p.fhv = p.frp = 0; }, vise = (lat, v) => { p.ctrl = (c) => { c.ai = null; c.thr = c.vf < v ? 1 : 0; c.brk = 0; const e = lat() - c.pj.lat, a = Math.atan2(Math.sin(c.th - Math.atan2(c.pj.tx || Math.sin(Track.frame(c.pj.s, {}).th), c.pj.tz || Math.cos(Track.frame(c.pj.s, {}).th))), Math.cos(c.th - Track.frame(c.pj.s, {}).th)); c.steer = clamp(e * 0.06 - a * 1.5, -1, 1); }; G.playerCtrl = p.ctrl; };
      const pose = (s, lat, v) => { libre(); p.place(Track.wrap(s), lat); p.vx = Math.sin(p.th) * v; p.vz = Math.cos(p.th) * v; p.w = 0; };
      o.pa = Fou.passages.map((q) => { pose(q.sa - 3, q.ca * (Track.HW - 2), 15); p.th += q.ca * 0.45; p.vx = Math.sin(p.th) * 15; p.vz = Math.cos(p.th) * 15; p.ctrl = (c) => { c.ai = null; c.thr = 1; c.steer = 0; c.brk = 0; }; G.playerCtrl = p.ctrl; let i = 0, in_ = 0; for (; i < 900; i++) { G.update(1 / 60); if (p.fpg) in_ = 1; else if (in_) break; } const e = Math.abs(Track.wrapDelta(p.pj.s, q.sb)), gain = Track.wrap(q.sb - q.sa) - q.L; return [in_, e < 6 && Math.abs(p.pj.lat) < Track.HW + 0.5, Math.round(gain)]; });
      o.tr = Fou.trous.map((h) => { const t = h.q.tour; for (const c of G.cars) c.dist = 0; if (t) G.cars[1].gone = false, G.cars[1].absent = false, G.cars[1].dist = Track.total * (t + 0.01); const l = h.lo < -50 ? (h.hi > 50 ? 0 : Math.min(h.hi, Track.HW) / 2 - Track.HW / 2) : (h.lo + Track.HW) / 2; pose(h.s0 - 2, l, 12); let tomb = 0, i = 0; vise(() => l, 12); for (; i < 400; i++) { if (t) G.cars[1].dist = Track.total * (t + 0.01); G.update(1 / 60); if (p.fxt > 0) tomb = 1; else if (tomb) break; } const ok = tomb && !Fou.vide(p.pj.s, p.pj.lat); G.cars[1].gone = true; return ok; });
      o.sa = Fou.sauts.map((q) => { const h = Fou.trous.find((h) => { const d = Track.wrap(h.s0 - q.s); return d < 30; }); pose(q.s - 60, q.lat, 24); let haut = 0, t = 0, loin = 0, s0 = 0; vise(() => q.lat, 40); for (let i = 0; i < 420; i++) { G.update(1 / 60); if (p.fh > haut) haut = p.fh; if (p.fxt > 0) t = 1; if (p.fh > 0.3) loin = Track.wrapDelta(p.pj.s, q.s); if (Track.wrapDelta(p.pj.s, q.s) > q.vol + 30) break; } return [haut.toFixed(1), Math.round(loin), h ? !t : true]; });
      o.pi = [...new Set(Fou.pieges.map((b) => b.q.k))].map((k) => { const b = Fou.pieges.find((x) => x.q.k === k), q = { lat: 0, h: 0, s: 0, on: false }; let n = 0; for (let i = 0; i < 1500 && !n; i++) { b.k.ou(b.q, G.time, q); pose(b.s + q.s, clamp(q.lat, -Track.HW + 1, Track.HW - 1), 0); p.ctrl = (c) => { c.ai = null; c.thr = c.steer = c.brk = 0; }; G.playerCtrl = p.ctrl; G.update(1 / 60); if (p.fsT > 0 || p.fqT > 0 || p.fxt > 0 || p.fbT > 0 || Math.hypot(p.vx, p.vz) > 3) n = 1; } return [k, n]; });
      return o;
    });
    if (j.pa.length) dit(j.pa.every((x) => x[0] && x[1]), N('passages secrets : on entre, on ressort sur la piste (gain ' + j.pa.map((x) => x[2] + ' m').join(', ') + ')' + (j.pa.every((x) => x[0] && x[1]) ? '' : JSON.stringify(j.pa)))); if (j.pa.length) dit(j.pa.every((x) => x[2] > 10), N('chaque passage raccourcit'));
    if (j.tr.length) dit(j.tr.every(Boolean), N(j.tr.length + ' vides : on tombe, on revient plus loin' + (j.tr.every(Boolean) ? '' : JSON.stringify(j.tr)))); if (j.sa.length) dit(j.sa.every((x) => x[2] && x[0] > 1), N('sauts (hauteur, longueur) ' + j.sa.map((x) => x[0] + ' m, ' + x[1] + ' m' + (x[2] ? '' : ' TOMBE')).join(' ; '))); if (j.pi.length) dit(j.pi.every((x) => x[1]), N('pièges qui touchent : ' + j.pi.map((x) => x.join(' ')).join(', ')));
    if (arg('fun', '')) { await page.evaluate((id) => lance(id, 'fun'), id); await pret(); const k = await page.evaluate(() => { auto(); vert(); const G = Game; let t = 0; while (t < 400 && !G.cars.every((c) => c.absent || c.finished || c.gone)) { G.update(1 / 60); t += 1 / 60; } return [G.cars.filter((c) => c.finished).length, G.cars.filter((c) => !c.absent).length, Math.round(t), G.race.laps, Track.id]; }); dit(k[4] === id && k[0] >= k[1] * 0.9 && k[2] > 110 && k[2] < 300, N('Kart fun : ' + k[0] + ' sur ' + k[1] + ', ' + k[3] + ' tours, ' + k[2] + ' s')); }
    dit(!errs.length, N('aucune erreur' + errs.slice(0, 3).map((x) => ' · ' + x).join('') + ' (' + Math.round((Date.now() - t0) / 1000) + ' s)')); await ctx.close();
  };
  for (let i = 0; i < ids.length; i += 3) await Promise.all(ids.slice(i, i + 3).map((id) => essai(id).catch((e) => dit(false, id + ' : ' + e.message.slice(0, 400)))));
  await br.close(); L.close(); process.exit(bad ? 1 : 0);
})();

#!/usr/bin/env node
'use strict';
/* Banc du lien « bats mon temps » (docs/DEFI.md). Usage : node tools/harness/defi.js [--out=dossier]
   A. le lien : court (moins de 1 900 caractères, même sur le plus long circuit), fidèle au tour roulé, et refusé s'il est coupé ou modifié ;
   B. Alice bat un record, envoie son défi depuis les résultats ; Bob, qui n'a jamais lancé le jeu, ouvre le lien et court contre elle ;
      l'écart affiché en course est celui avec Alice, le résultat dit qui gagne, et Bob peut renvoyer le défi ;
   C. cas limites : lien coupé, lien ouvert en pleine course, un ami plus lent choisi dans la liste, téléphone, anglais.
   Sortie 1 si un contrôle échoue. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', ''), fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };
if (out) fs.mkdirSync(out, { recursive: true });
const shot = async (page, n) => { if (!out) return; await page.waitForTimeout(600); await page.screenshot({ path: path.join(out, n + '.png') }); };
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 2, qv: 3 }, meta: { tuto: 1 } }), 'ovalia.welcome.v1': '1' };
const CLIP = () => { window.__clip = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__clip = t; return Promise.resolve(); } } }); };
const hash = (u) => 'fixedres=1&online=local#' + u.split('#')[1];
const txt = (page, s) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, s);
const tt = (page, cat, track) => page.evaluate(([c, t]) => { const G = NASDES.Game, q = Save.quick.last; q.cat = c; q.track = t; G.qTab = 'tt'; G.hideTitle(); G.startTT(t, CAT[c].disc, c + ':' + t); }, [cat, track]);
/* roule jusqu'au record (ou jusqu'à l'arrivée) */
/* le jeu se met tout seul en pause quand la page perd le focus ou l'image 3D (machine de GitHub chargée) ; sim() n'avance alors plus. On reprend, comme le joueur, et on le dit */
async function resume(page) { const why = await page.evaluate(() => { const G = NASDES.Game; if (!G.paused) return ''; const w = !document.hasFocus() ? 'focus perdu' : document.hidden ? 'page cachée' : G.renderer.getContext().isContextLost() ? 'image 3D perdue' : 'image 3D revenue ou autre'; G.setPause(false); return w; }); if (why) console.log('note  course en pause (' + why + ') : reprise'); }
async function roll(page, end, max = 700) { let r; for (let t = 0; t < max; t += 10) { await resume(page); r = await L.sim(page, 10, { drawEvery: 0 }); if (r.err) { ok(false, r.err); return r; } if (end ? r.finished : r.best > 0 && isFinite(r.best)) return r; } ok(false, 'pas de tour en ' + max + ' s ' + JSON.stringify(r)); return r; }

(async () => {
  const br = await L.browser();
  /* A. le lien */
  const a = await L.open(br, 'menu=0&fixedres=1&seed=5', { storage: SAVE, init: L.CLOCK + ';(' + CLIP + ')()' });
  for (const [cat, track] of [['gt', 'ring'], ['stock', 'eight'], ['kart', 'kart2']]) {
    await tt(a.page, cat, track); await roll(a.page, false);
    const m = await a.page.evaluate(([cat, track]) => {
      const r = GhostShare.mine(cat, track); r.name = 'Zoé & <b>Léo</b>'; const u = Defi.link(r), d = Defi.decode(Defi.find('Salut ! ' + u + ' à toi')); if (!d) return null;
      let e = 0, h = 0, hm = 0, y = 0, s = 0; const n = r.g.length / 6;
      for (let i = 0; i < n; i++) { const D = (k) => d.g[i * 6 + k] - r.g[i * 6 + k], p = Math.hypot(D(0), D(2)) / 20; e = Math.max(e, p); s += p; h = Math.max(h, Math.abs(D(1)) / 20); hm += Math.abs(D(1)) / 20 / n; let c = D(4) / 1000; c -= Math.round(c / (2 * Math.PI)) * 2 * Math.PI; y = Math.max(y, Math.abs(c) * 57.3); }
      const c = Defi.encode(r), alt = c.slice(0, 200) + (c[200] === 'A' ? 'B' : 'A') + c.slice(201);
      return { len: u.length, vieux: GhostShare.encode(r).length, t: r.t, dt: d.t, n, same: d.g.length === r.g.length && d.cat === cat && d.track === track, name: d.name, e, s: s / n, h, hm, y, cut: [c.slice(0, -1), c.slice(0, -40), c.slice(0, 30), '', alt, 'A'.repeat(300)].every((x) => Defi.decode(x) === null) };
    }, [cat, track]);
    const nm = cat + ' · ' + track;
    ok(m && m.same && m.t === m.dt, nm + ' : tour relu, même temps' + (m ? ' (' + m.t + ' s, ' + m.n + ' points)' : '')); if (!m) continue;
    ok(m.len < 1900, nm + ' : lien de ' + m.len + ' caractères (ancien code : ' + m.vieux + ')');
    ok(m.e < 0.8 && m.s < 0.15 && m.hm < 0.06 && m.h < 0.6 &&          /* un creux d'un seul point (circuit « ring ») s'arrondit de 30 cm pendant un dixième de seconde */ m.y < 6, nm + ' : fantôme fidèle, écart moyen ' + m.s.toFixed(2) + ' m, au pire ' + m.e.toFixed(2) + ' m, hauteur ' + m.hm.toFixed(2) + ' m (au pire ' + m.h.toFixed(2) + '), cap ' + m.y.toFixed(1) + '°');
    ok(m.cut && !/[<>&]/.test(m.name), nm + ' : lien coupé ou modifié refusé, nom nettoyé (« ' + m.name + ' »)');
  }
  ok(await a.page.evaluate(() => !Defi.can('constructor', 'short') && !Defi.can('stock', 'toString') && !Defi.can('kart', 'inter')), 'catégorie ou circuit inconnus refusés');
  ok(!a.errs.length, 'A : aucune erreur de page' + (a.errs[0] ? ' : ' + a.errs[0] : '')); await a.ctx.close();

  /* B. Alice envoie, Bob relève */
  const al = await L.open(br, 'menu=0&fixedres=1&seed=5', { storage: SAVE, init: L.CLOCK + ';(' + CLIP + ')()' });
  await tt(al.page, 'stock', 'short'); await roll(al.page, true); await al.page.waitForSelector('#results.on .dfr [data-defi]', { timeout: 60000 }).catch(() => {});
  await L.sim(al.page, 8, { drawEvery: 0 });
  await al.page.waitForSelector('#results.on .dfr [data-defi]'); await shot(al.page, 'resultats-alice');
  await al.page.click('#results .dfr [data-defi]'); await al.page.fill('#defiName', 'Alice'); await shot(al.page, 'envoyer');
  await al.page.click('[data-defi=copy]'); const msg = await al.page.evaluate(() => window.__clip), best = await al.page.evaluate(() => Save.quick.tt['stock:short'].t);
  ok(/Bats mon temps sur OVALIA : 0:\d\d\.\d\d/.test(msg) && /#defi=[\w-]+Z$/.test(msg), 'Alice copie : ' + msg.replace(/defi=.*/, 'defi=…'));
  await al.page.click('#m2 .back'); ok(await al.page.evaluate(() => NASDES.Game.quickOpen && NASDES.Game.qTab === 'tt'), 'retour au contre-la-montre');
  ok(await al.page.evaluate(() => !!document.querySelector('#qkBody .qside .dfgo')), 'bouton « Défier un ami » à côté du record'); await shot(al.page, 'contre-la-montre');
  ok(!al.errs.length, 'Alice : aucune erreur de page' + (al.errs[0] ? ' : ' + al.errs[0] : '')); await al.ctx.close();

  const bo = await L.open(br, hash(msg), { init: L.CLOCK + ';(' + CLIP + ')()' }), B = bo.page;
  await B.waitForSelector('#m2.on [data-defi=go]'); const seen = await txt(B, '#m2');
  ok(/Alice te défie/.test(seen) && await B.evaluate(() => !NASDES.Game.storyOpen && !location.hash), 'Bob, première visite : le défi d\'abord, sans bienvenue ni tutoriel'); await shot(B, 'recu');
  await B.keyboard.press('Enter'); await B.waitForFunction(() => NASDES.Game.special && NASDES.Game.special.id === 'ta' && Ghost.rival, null, { timeout: 60000 });
  ok(await B.evaluate(() => NASDES.Game.special.gk === 'stock:short' && Ghost.rival.name === 'Alice'), 'Entrée : départ contre le fantôme d\'Alice');
  await B.waitForFunction(() => !NASDES.Game._loadHold && !document.querySelector('#raceLoad.on'), null, { timeout: 60000 });          // l'écran de chargement retient la course (avant : mauvais nom d'écran ; sur une machine lente, les 700 s passaient avant qu'il s'enlève)
  await B.evaluate(() => { const G = NASDES.Game; window.__T = []; const t0 = G.toast; G.toast = function (m, ms) { window.__T.push(m); return t0.call(this, m, ms); }; });
  await roll(B, false); await L.sim(B, 5, { drawEvery: 30 }); await shot(B, 'course');
  const d = await B.evaluate(() => { const G = NASDES.Game, p = G.player, R = Ghost.ref(G), x = p.dist - p.lapIdx * Track.total, t = G.time - p.lapStart, i = R.findIndex((q) => q[0] > x), a = R[i - 1], b = R[i], w = t - (a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); return { aff: parseFloat(document.getElementById('delta').textContent.replace('−', '-')), w, fin: R[R.length - 1], tot: Track.total }; });
  ok(Math.abs(d.aff - d.w) < 0.12, 'écart affiché en course : ' + d.aff + ' s avec Alice (recalculé ' + d.w.toFixed(2) + ')');
  ok(Math.abs(d.fin[0] - d.tot) < 25, 'le tour d\'Alice couvre toute la piste (' + Math.round(d.fin[0]) + ' / ' + Math.round(d.tot) + ' m)');
  await roll(B, true); await L.sim(B, 8, { drawEvery: 0 }); await B.waitForSelector('#results.on .dfr b');
  const res = await txt(B, '#results .dfr'), T = await B.evaluate(() => window.__T), bb = await B.evaluate(() => NASDES.Game.player.bestLap);
  const won = Math.round(bb * 100) < Math.round(best * 100); await shot(B, 'resultats-bob');
  ok(won ? /Alice battu de/.test(res) : /Il te manque [\d.]+ s pour battre Alice/.test(res), 'résultat : ' + res); ok(T.some((m) => /Alice/.test(m)), 'message au passage de la ligne : ' + T.find((m) => /Alice/.test(m)));
  /* victoire, à coup sûr : le même tour, une demi-seconde devant Alice */
  const v = await B.evaluate(() => { const G = NASDES.Game; G._ghBeat = 0; window.__T = []; G.defiLap(2, Ghost.rival.t - 0.5); G.player.bestLap = Ghost.rival.t - 0.5; document.querySelector('.dfr').remove(); G.resDefi(); return [window.__T, document.querySelector('.dfr').innerText.replace(/\s+/g, ' ')]; });
  ok(v[0].some((m) => /Alice battu de 0\.50 s/.test(m)) && /Renvoyer le défi/.test(v[1]), 'victoire : ' + v[1]);
  await B.click('#results .dfr [data-defi]'); ok(await B.evaluate(() => NASDES.Game.m2Scr === 'defisend'), 'Bob renvoie le défi');
  /* C. un ami plus lent, choisi dans la liste ; lien collé ; lien ouvert en course */
  const c = await B.evaluate(() => { const G = NASDES.Game, r = GhostShare.list()[0]; GhostShare.add({ cat: r.cat, track: r.track, t: r.t + 3, name: 'Lent', g: r.g }); const p1 = GhostShare.pick(r.cat, r.track).name; G.showQuick('tt'); G.quickAct('ghuse:1'); const p2 = GhostShare.pick(r.cat, r.track).name; document.getElementById('ghCode').value = 'Regarde : ' + Defi.link(Object.assign({}, r, { name: 'Colle' })); G.quickAct('ghimp'); return [p1, p2, GhostShare.pick(r.cat, r.track).name]; });
  ok(c.join() === 'Lent,Alice,Colle', 'fantôme choisi, même plus lent, et lien collé : ' + c.join(', '));
  await tt(B, 'stock', 'short'); await L.sim(B, 3, { drawEvery: 0 });
  await B.evaluate((h) => { location.hash = h; }, msg.split('#')[1]); await B.waitForFunction(() => Defi.incoming);
  ok(await B.evaluate(() => !NASDES.Game.m2Open && NASDES.Game.race.state !== 'menu'), 'lien ouvert en course : la course continue');
  await B.evaluate(() => { const G = NASDES.Game; G.endSpecial(); G.race.state = 'menu'; G.showTitle(); }); ok(/Alice te défie/.test(await txt(B, '#m2')), 'le défi attend à l\'accueil');
  await B.click('[data-defi=later]'); ok(await B.evaluate(() => !NASDES.Game.m2Open || NASDES.Game.m2Scr === 'welcome') && await B.evaluate(() => GhostShare.list()[0].name === 'Alice'), 'Plus tard : gardé dans la liste');
  ok(!bo.errs.length, 'Bob : aucune erreur de page' + (bo.errs[0] ? ' : ' + bo.errs[0] : '')); await bo.ctx.close();

  const ph = await L.open(br, hash(msg.slice(0, -60)), { storage: SAVE, viewport: { width: 740, height: 360 }, touch: true, mobile: true });
  await ph.page.waitForSelector('#m2.on .dfc'); ok(/incomplet/.test(await txt(ph.page, '#m2')), 'lien coupé : message clair'); await shot(ph.page, 'coupe-telephone');
  await ph.page.tap('[data-defi=later]'); await ph.page.waitForFunction(() => NASDES.Game.titleOpen); await ph.page.evaluate((h) => { location.hash = h; }, msg.split('#')[1]); await ph.page.waitForSelector('#m2.on [data-defi=go]'); await shot(ph.page, 'recu-telephone');
  const vis = await ph.page.evaluate(() => { const r = document.querySelector('[data-defi=go]').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }); ok(vis, 'téléphone couché : le bouton se voit sans défiler');
  ok(!ph.errs.length, 'téléphone : aucune erreur de page' + (ph.errs[0] ? ' : ' + ph.errs[0] : '')); await ph.ctx.close();
  const en = await L.open(br, hash(msg), { storage: SAVE, locale: 'en-GB', viewport: { width: 390, height: 780 }, touch: true, mobile: true });
  await en.page.waitForSelector('#m2.on [data-defi=go]'); const e = await txt(en.page, '#m2'); ok(/Alice challenges you/.test(e) && !/DÉFI|défie|temps|ami\b/.test(e), 'en anglais : ' + e.slice(0, 160)); await shot(en.page, 'recu-anglais-debout'); await en.ctx.close();
  await br.close(); L.close(); console.log(fails.length ? 'ÉCHEC (' + fails.length + ')' : 'TOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

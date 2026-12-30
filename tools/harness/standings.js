#!/usr/bin/env node
'use strict';
/* Banc du classement (refonte R1) : tour de classement, fenêtre relative, classement plein écran.
   Usage : node tools/harness/standings.js [--out=dossier] [--sec=110]
   Vérifie :
   - 30 voitures en 1920×1080 : toutes affichées, rangées sans chevauchement, cellules sans chevauchement ni texte rogné, tour dans l'écran ;
   - 1280×720 et téléphone : la tour se resserre (podium + toi toujours là), sans sortir de l'écran ;
   - Tab maintenu : classement plein écran, 30 lignes, dans l'écran ; touche G : écart ↔ intervalle ;
   - fenêtre relative : au plus 3 devant / 3 derrière, dans l'ordre de la piste ;
   - coût : Classement.tower et Classement.relative en ms par appel, ramené à l'image (4 appels par seconde à 60 i/s) ;
   - sélection des rangées (pick) : podium et joueur toujours présents, budget tenu, pour n ≤ 30 et toutes les places.
   Écrit une capture par préréglage d'affichage (Classique, Essentiel, Minimal, Télé, Ovale, Complet) et du plein écran. Sortie 1 si un contrôle échoue. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', 'standings-out'), sec = +arg('sec', 150);
const fails = [], ok = (c, msg) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + msg); if (!c) fails.push(msg); };

async function race(br, vp, opts) {
  opts = opts || {};
  const storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, qv: 3 }, opts.opt || {}), meta: { tuto: 1 } }) };
  const o = await L.open(br, 'menu=0&fixedres=1&seed=5', { storage, viewport: vp, touch: opts.touch, mobile: opts.mobile, locale: opts.locale });
  await o.page.evaluate(([n, tr]) => { const G = NASDES.Game; G.setMode('quick'); Save.quick.last.field = n; G.trackOverride = tr; G.raceDiscId = null; G.startRace(); }, [opts.field || 30, opts.track || 'road']);
  const r = await L.sim(o.page, opts.sec || sec, { drawEvery: 0 });
  if (r.err) fails.push('simulation : ' + r.err);
  await o.page.evaluate(() => { const G = NASDES.Game; G.towerT = 9; G.update(1 / 60); G.drawTower(); G.render(); });
  return o;
}
/* géométrie de la tour : rangées, chevauchements, débordements */
const towerGeo = (page) => page.evaluate(() => {
  const el = document.getElementById('tower'), r = el.getBoundingClientRect(), rows = [...el.querySelectorAll('.row')], bad = [];
  let prev = null;
  for (const row of rows) {
    const b = row.getBoundingClientRect();
    if (prev && b.top < prev.bottom - 0.5) bad.push('rangées ' + prev.txt + ' / ' + row.textContent);
    const cells = [...row.children].map((c) => [c, c.getBoundingClientRect()]).filter(([, q]) => q.width > 0).sort((a, b2) => a[1].left - b2[1].left);
    for (let i = 1; i < cells.length; i++) if (cells[i][1].left < cells[i - 1][1].right - 0.5) bad.push('cellules ' + row.textContent);
    for (const [c] of cells) if (c.scrollWidth > c.clientWidth + 1 && c.tagName !== 'I') bad.push('texte rogné « ' + c.textContent + ' »');
    prev = { bottom: b.bottom, txt: row.textContent };
  }
  const G = NASDES.Game, ranks = rows.map((x) => +x.querySelector('b').textContent);
  return { n: G.order.length, rows: rows.length, seps: el.querySelectorAll('.gap').length, top: r.top, bottom: r.bottom, right: r.right, H: innerHeight, W: innerWidth, bad, ranks, me: G.player.rank, head: (el.querySelector('.hd') || {}).textContent || '' };
});

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser();

  /* 1 · 30 voitures en 1080p */
  let { ctx, page, errs } = await race(br, { width: 1920, height: 1080 });
  let g = await towerGeo(page);
  console.log('1080p :', JSON.stringify({ n: g.n, rows: g.rows, top: g.top, bottom: g.bottom, right: Math.round(g.right) }));
  ok(g.n === 30, '30 voitures en course (' + g.n + ')');
  const toi = await page.evaluate(() => document.querySelector('#tower').textContent.includes('TOI'));          // en course sur ordinateur, le classement s'arrête au-dessus de l'horizon : la tête et ceux qui t'entourent ; Tab montre les 30 (plus bas)
  ok(g.rows >= 12 && g.rows <= 30 && toi && g.bottom <= g.H * 0.45, '1080p : au moins douze pilotes, dont toi, sans passer sous l\'horizon (' + g.rows + ' rangées, bas ' + Math.round(g.bottom) + ' / ' + g.H + ')');
  ok(g.bad.length === 0, '1080p : aucun chevauchement ni texte rogné' + (g.bad.length ? ' : ' + g.bad.slice(0, 3).join(' ; ') : ''));
  ok(g.bottom <= g.H && g.top >= 0, '1080p : tour dans l\'écran (bas ' + Math.round(g.bottom) + ' / ' + g.H + ')');
  const st = await page.evaluate(() => { const G = NASDES.Game; return { laps: G.player.lapNo, best: G.order.filter((c) => isFinite(c.bestLap)).length, sec: G.order.filter((c) => c.secLast && isFinite(c.secLast[0])).length, grid: G.order.filter((c) => c.grid > 0).length, moved: G.order.filter((c) => c.grid && c.grid !== c.rank).length }; });
  console.log('état :', JSON.stringify(st));
  ok(st.grid === 30, 'place de départ connue pour les 30 voitures');
  ok(st.best > 0 && st.sec > 0, 'meilleurs tours et secteurs chronométrés (' + st.best + ' / ' + st.sec + ')');
  await page.screenshot({ path: path.join(out, 'tour-1080p.png') });

  /* coût */
  const cost = await page.evaluate(() => {
    const G = NASDES.Game, el = document.getElementById('tower'), re = document.getElementById('relative'), N = 400;
    let t0 = performance.now(); for (let i = 0; i < N; i++) { el._h = ''; Classement.tower(G); } const wr = (performance.now() - t0) / N;
    t0 = performance.now(); for (let i = 0; i < N; i++) Classement.tower(G); const same = (performance.now() - t0) / N;
    t0 = performance.now(); for (let i = 0; i < N; i++) { re._h = ''; Classement.relative(G, re); } const rel = (performance.now() - t0) / N;
    t0 = performance.now(); for (let i = 0; i < N; i++) Classement.tick(G, 0); const tick = (performance.now() - t0) / N;
    return { towerWrite: wr, towerSame: same, relative: rel, tick, perFrame: (wr + rel) * 4 / 60 + tick };
  });
  console.log('coût (ms) :', JSON.stringify(Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, +v.toFixed(4)]))));
  ok(cost.perFrame < 0.2, 'coût ramené à l\'image < 0,2 ms (' + cost.perFrame.toFixed(4) + ' ms)');

  /* écart ↔ intervalle (touche G) */
  const h0 = g.head;
  await page.keyboard.press('KeyG'); await page.evaluate(() => { const G = NASDES.Game; G.drawTower(); });
  const h1 = (await towerGeo(page)).head, iv = await page.evaluate(() => NASDES.Game.profile.opt.twGap);
  ok(iv === 1 && h1 !== h0, 'touche G : intervalle (« ' + h0 + ' » → « ' + h1 + ' »)');
  const ivTxt = await page.evaluate(() => [...document.querySelectorAll('#tower .row em')].slice(0, 6).map((e) => e.textContent));
  console.log('intervalles :', ivTxt.join(' '));
  await page.screenshot({ path: path.join(out, 'tour-intervalle-1080p.png') });
  /* audit 8 (lot D) : la même touche passe au dernier tour, puis aux secteurs, puis revient à l'écart au leader */
  for (const [want, name, sel] of [[2, 'dernier-tour', '#tower .row em'], [3, 'secteurs', '#tower .row em.sc']]) {
    await page.keyboard.press('KeyG'); await page.evaluate(() => { const G = NASDES.Game; G.drawTower(); });
    const g2 = await towerGeo(page), m = await page.evaluate((q) => ({ v: NASDES.Game.profile.opt.twGap, n: document.querySelectorAll(q).length, col: document.querySelectorAll('#tower .row em.ob, #tower .row em.pb, #tower .row s.ob, #tower .row s.pb, #tower .row s.sl').length }), sel);
    ok(m.v === want && m.n >= 12 && m.col > 0 && !g2.bad.length, 'touche G : ' + name + ' (« ' + g2.head + ' », ' + m.n + ' cellules, ' + m.col + ' en couleur' + (g2.bad.length ? ', ' + g2.bad.slice(0, 2).join(' · ') : '') + ')');
    await page.screenshot({ path: path.join(out, 'tour-' + name + '-1080p.png') });
  }
  await page.keyboard.press('KeyG');
  ok(await page.evaluate(() => NASDES.Game.profile.opt.twGap) === 0, 'touche G : retour à l\'écart au leader');

  /* relative */
  const rel = await page.evaluate(() => {
    const G = NASDES.Game, re = document.getElementById('relative'); re._h = ''; Classement.relative(G, re);
    const lines = [...re.querySelectorAll('.rl')], me = lines.findIndex((x) => x.classList.contains('me')), p = G.player;
    const ds = lines.map((x) => { if (x.classList.contains('me')) return 0; const c = G.order[+x.querySelector('b').textContent - 1]; return c ? Track.wrapDelta(c.pj.s, p.pj.s) : NaN; });
    let sorted = true; for (let i = 1; i < ds.length; i++) if (!(ds[i] <= ds[i - 1])) sorted = false;
    return { n: lines.length, ahead: me, behind: lines.length - me - 1, sorted, ds: ds.map((d) => Math.round(d)) };
  });
  console.log('relative :', JSON.stringify(rel));
  ok(rel.ahead <= 3 && rel.behind <= 3 && rel.n === rel.ahead + rel.behind + 1 && rel.sorted, 'relative : ≤ 3 devant, ≤ 3 derrière, dans l\'ordre de la piste');

  /* plein écran (Tab maintenu) */
  await page.keyboard.down('Tab'); await page.evaluate(() => { const G = NASDES.Game; G.update(1 / 60); G.update(0.3); G.render(); });
  const full = await page.evaluate(() => { const el = document.getElementById('standings'), r = el.getBoundingClientRect(); return { on: el.classList.contains('on'), rows: el.querySelectorAll('tbody tr').length, top: r.top, bottom: r.bottom, left: r.left, right: r.right, W: innerWidth, H: innerHeight, sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight }; });
  console.log('plein écran :', JSON.stringify(full));
  const purple = await page.evaluate(() => { const c = document.querySelector('#standings td.ob'); return c ? getComputedStyle(c).color : ''; });
  ok(purple === 'rgb(199, 125, 255)', 'plein écran : meilleur tour / secteur en violet (' + purple + ')');
  ok(full.on && full.rows === 30, 'Tab maintenu : classement plein écran, 30 lignes');
  ok(full.top >= 0 && full.bottom <= full.H && full.left >= 0 && full.right <= full.W && full.sw <= full.cw + 1 && full.sh <= full.ch + 1, 'plein écran : tout tient dans l\'écran sans rognure');
  await page.screenshot({ path: path.join(out, 'plein-ecran-1080p.png') });
  await page.keyboard.up('Tab'); await page.evaluate(() => NASDES.Game.update(1 / 60));
  ok(!(await page.evaluate(() => document.getElementById('standings').classList.contains('on'))), 'Tab relâché : plein écran fermé');

  /* préréglages */
  for (const id of ['std', 'ess', 'min', 'tv', 'oval', 'full']) {
    await page.evaluate((id) => { const G = NASDES.Game; Lay.preset(G, id); G.update(1 / 60); G.towerT = 9; G.update(1 / 60); G.drawTower(); G.render(); }, id);
    const gg = await towerGeo(page);
    if (id !== 'min') ok(gg.bad.length === 0 && gg.bottom <= gg.H, 'préréglage ' + id + ' : ' + gg.rows + ' rangées, sans chevauchement, dans l\'écran');
    await page.screenshot({ path: path.join(out, 'prereglage-' + id + '.png') });
  }
  ok(errs.length === 0, '1080p : aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
  await ctx.close();

  /* 2 · 1280×720 : la tour se resserre */
  ({ ctx, page, errs } = await race(br, { width: 1280, height: 720 }, { sec: 60 }));
  g = await towerGeo(page);
  console.log('720p :', JSON.stringify({ rows: g.rows, seps: g.seps, ranks: g.ranks, me: g.me, bottom: g.bottom }));
  ok(g.rows < 30 && [1, 2, 3, g.me].every((k) => g.ranks.includes(k)), '720p : resserré (' + g.rows + ' rangées), podium et joueur présents');
  ok(g.bad.length === 0 && g.bottom <= g.H, '720p : sans chevauchement, dans l\'écran');
  await page.screenshot({ path: path.join(out, 'tour-720p.png') });
  await page.evaluate(() => { const G = NASDES.Game; G.profile.opt.tower = 1; G.drawTower(); });
  g = await towerGeo(page);
  ok(g.rows <= 8 && [1, 2, 3, g.me].every((k) => g.ranks.includes(k)), 'compact : ' + g.rows + ' rangées, podium et joueur présents');
  ok(errs.length === 0, '720p : aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));
  await ctx.close();

  /* 3 · téléphone (paysage), en anglais */
  ({ ctx, page, errs } = await race(br, { width: 844, height: 390 }, { sec: 40, touch: true, mobile: true, locale: 'en-US', opt: { lang: 2 } }));
  g = await towerGeo(page);
  console.log('téléphone :', JSON.stringify({ rows: g.rows, ranks: g.ranks, me: g.me, bottom: g.bottom, head: g.head }));
  ok(g.rows <= 6 && g.ranks.includes(g.me) && g.bad.length === 0, 'téléphone : ' + g.rows + ' rangées, joueur présent, sans chevauchement');
  await page.screenshot({ path: path.join(out, 'tour-telephone.png') });
  ok(errs.length === 0, 'téléphone : aucune erreur de page' + (errs.length ? ' : ' + errs[0] : ''));

  /* 4 · sélection des rangées, exhaustif */
  const pk = await page.evaluate(() => {
    let bad = 0, cases = 0;
    for (let n = 2; n <= 30; n++) for (let max = 5; max <= 32; max++) for (let pi = 0; pi < n; pi++) for (const ri of [-1, 0, Math.floor(n / 2), n - 1]) {
      cases++; const a = Classement.pick(n, max, pi, ri); let cost = a.length, prev = -1;
      for (const i of a) { if (i > prev + 1) cost += 0.35; prev = i; }
      const need = [pi].concat([0, 1, 2].filter((k) => k < n));
      if (!need.every((k) => a.includes(k)) || (n > max && cost > Math.max(max, 4.71)) || (n <= max && a.length !== n)) bad++;
    }
    return { cases, bad };
  });
  ok(pk.bad === 0, 'sélection des rangées : ' + pk.cases + ' cas, ' + pk.bad + ' en défaut');
  await ctx.close();

  await br.close(); L.close();
  console.log(fails.length ? '\n' + fails.length + ' contrôle(s) en échec' : '\nTous les contrôles passent');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

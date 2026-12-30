#!/usr/bin/env node
'use strict';
/* Le menu de la carrière (js/15j-career3.js, docs/MENUS.md)
   Usage : node tools/harness/menu-carriere.js [--out=dossier]
   Vérifie :
   - « Continuer » ouvre la page « Course », avec la voiture de la carrière dans son garage, la prochaine course et l'étape suivante ;
     le menu général (course rapide, en ligne…) n'y est pas ;
   - les quatre pages s'ouvrent, toutes les sous-pages ont un contenu, le retour ramène à « Course », « Quitter la carrière » à l'accueil ;
   - tous les boutons sont visibles, entiers et sans chevauchement, sur ordinateur comme sur téléphone, à la souris comme au clavier ;
   - les réglages s'ouvrent par-dessus, sans le menu général ; une conférence de presse prévue a son bouton ;
   - pas de « division » dans un championnat du monde ; la photo de la voiture n'est jamais vide, même après un abandon ;
   - une ancienne histoire (devenue carrière de pilote) s'ouvre avec son récit ; anglais sans clé manquante ; aucune erreur de page. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', '/tmp/menu-carriere-out');
const fails = [], ok = (c, msg) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + msg); if (!c) fails.push(msg); };
const FX = path.join(__dirname, 'fixtures');
const base = JSON.parse(fs.readFileSync(path.join(FX, 'saves-v4/carriere.json'), 'utf8'));
/* meta.cmd : le message unique « Nouvelles commandes » (déjà traduit, avec ses touches) est tenu pour vu, il n'a rien à faire dans le contrôle des textes */
const save = (cat, lang) => { const s = JSON.parse(JSON.stringify(base)); s.careers[0].cat = cat; if (lang) s.opt.lang = lang; s.meta.cmd = 2; return JSON.stringify(s); };
const PAGES = ['car', 'season', 'money'];

async function open(br, storage, viewport) {
  const o = await L.open(br, 'fixedres=1&seed=4', { storage: { 'ovalia.save.v3': storage }, viewport: viewport || { width: 1280, height: 720 } });
  await o.page.evaluate(() => NASDES.Game.titleEnter());
  await o.page.waitForFunction(() => { const l = document.getElementById('raceLoad'); return NASDES.Game.hubOpen && (!l || !l.classList.contains('on')); });
  await home(o.page); return o;
}
/* ferme une scène du récit ouverte par-dessus, et revient à l'écran principal */
const home = (page) => page.evaluate(() => { const G = NASDES.Game; if (G.histNow()) G.histStop(); if (G.storyOpen) { G.storyOpen = false; document.getElementById('story').classList.remove('on'); } G.hubGo('home'); G.render(); });
const click = async (page, sel) => { const b = await (await page.$(sel)).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(150); };
/* boutons coupés, recouverts, ou dont le texte dépasse */
const layout = (page) => page.evaluate(() => {
  const bad = [], els = [...document.querySelectorAll('#hub .hinfo,#hub .hpress,#hub .hubfoot .btn,#cbar .mb,#hubMenu')].filter((e) => e.offsetParent);
  for (const e of els) {
    const r = e.getBoundingClientRect(), n = e.id || e.dataset.ht || e.dataset.hx;
    if (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) bad.push(n + ' hors de l\'écran');
    for (const [x, y] of [[r.left + 12, r.top + 6], [r.right - 12, r.bottom - 6]]) { const h = document.elementFromPoint(x, y); if (!h || !e.contains(h)) bad.push(n + ' recouvert ou coupé'); }
    if (e.classList.contains('btn') && e.scrollWidth > e.clientWidth + 1) bad.push(n + ' : texte trop long');
  }
  return { n: els.length, bad: [...new Set(bad)] };
});

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser();
  const jobs = [];
  jobs.push(async () => {
    const { ctx, page, errs } = await open(br, save('stock')), t = '[ordinateur] ';
    const r = await page.evaluate(() => ({ tab: NASDES.Game.hubTab, sig: Showroom.sig || '', bar: document.querySelector('#hubTabs .on').dataset.ht, gen: !!document.querySelector('#hub #mbar'), go: document.getElementById('hubGo').textContent, days: document.querySelectorAll('#hubDays .hday').length, txt: document.getElementById('hubCard').innerText, v: T(Career.venue(NASDES.Game.career).name) }));
    ok(r.tab === 'home' && /^c\|/.test(r.sig) && r.bar === 'home' && !r.gen && /AVANCER/.test(r.go) && r.days > 5 && r.txt.includes(r.v), t + '« Continuer » : page « Course », voiture de la carrière, menu de la carrière seul, prochaine course (' + r.v + '), gros bouton « ' + r.go.trim() + ' »');
    let l = await layout(page); ok(l.n === 10 && !l.bad.length, t + l.n + ' boutons visibles et entiers ' + l.bad.join(', '));
    await page.screenshot({ path: path.join(out, 'ordinateur.png') });
    const got = [];
    for (const id of PAGES) {
      await click(page, '#cbar [data-ht="' + id + '"]');
      const p = await page.evaluate(() => ({ t: NASDES.Game.hubTab, on: document.querySelector('#hubTabs .on').dataset.ht, n: document.getElementById('hubBody').textContent.length }));
      await click(page, '#hubMenu'); const back = await page.evaluate(() => NASDES.Game.hubOpen && NASDES.Game.hubTab === 'home');
      got.push(id + (p.t === id && p.on === id && p.n > 20 && back ? '' : ' (FAUX)'));
    }
    ok(!got.some((g) => /FAUX/.test(g)), t + 'chaque bouton ouvre sa page, le retour ramène à l\'écran principal : ' + got.join(' · '));
    await page.keyboard.press('ArrowDown'); await page.waitForTimeout(200); l = await layout(page); ok(!l.bad.length, t + 'au clavier, avec le rappel des touches : rien n\'est coupé ' + l.bad.join(', '));
    const subs = await page.evaluate(() => { const G = NASDES.Game, bad = []; let n = 0; for (const [t, S] of Object.entries(HUB_SUB)) for (const [u] of S) { G.hubGo(t, u); n++; const p = document.getElementById('hubPanel'); if (!p || p.innerText.trim().length < 20 || document.querySelector('#hubBody .hsubs .on').dataset.hs !== t + ':' + u) bad.push(t + ':' + u); } G.hubGo('home'); return { n, bad }; });
    ok(!subs.bad.length, t + subs.n + ' sous-pages avec un contenu ' + subs.bad.join(', '));
    await click(page, '#hubSet'); const s = await page.evaluate(() => { const G = NASDES.Game, r = G.settingsOpen && !document.querySelector('#settings #mbar'); G.closeSettings(); return r && G.hubOpen; });
    ok(s, t + 'les réglages s\'ouvrent par-dessus la carrière, sans le menu général');
    const th = await page.evaluate(() => { const G = NASDES.Game; G.player.group.visible = false; const old = G.player._paintSig; G.player._paintSig = 'essai'; const u = Thumb.car(G); G.player._paintSig = old; G.player.group.visible = true; return u.length; });
    ok(th > 4000, t + 'photo de la voiture présente même après un abandon (' + th + ')');
    await page.evaluate(() => NASDES.Game.hubGo('season')); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
    ok(await page.evaluate(() => NASDES.Game.hubOpen && NASDES.Game.hubTab !== 'season' || document.querySelector('.navf')), t + 'Entrée sur une page ne lance pas la course');
    await page.evaluate(() => NASDES.Game.hubGo('home'));
    await click(page, '#hubQuit'); ok(await page.evaluate(() => NASDES.Game.titleOpen && !NASDES.Game.hubOpen && !!document.querySelector('#title #mbar')), t + '« Quitter la carrière » : retour à l\'accueil et à son menu');
    ok(!errs.length, t + 'aucune erreur de page ' + errs.slice(0, 2).join(' | ')); await ctx.close();
  });
  jobs.push(async () => {
    const { ctx, page, errs } = await open(br, save('gp', 2)), t = '[anglais] ';
    await page.evaluate(() => { const G = NASDES.Game, c = G.career; Save.opt.press = 2; c.ez = 0; c.round = 0; c.t = null; c.press = { s: c.season, done: [] }; G.renderHub(); });
    const l = await layout(page), r = await page.evaluate(() => ({ p: !!document.querySelector('.hpress'), m: [...I18N.missing], d: document.getElementById('hubSub').textContent }));
    ok(r.p && !l.bad.length && !r.m.length && !/ivision/.test(r.d), t + 'conférence de presse annoncée, rien ne manque ' + l.bad.concat(r.m).slice(0, 8).join(', '));
    await page.screenshot({ path: path.join(out, 'anglais.png') });
    const m = await page.evaluate(() => { const G = NASDES.Game; I18N.missing.clear(); for (const [t, S] of Object.entries(HUB_SUB)) for (const [u] of S) G.hubGo(t, u); G.hubGo('home'); Temps.toRace(G.career); G.hubGo('home'); return [...I18N.missing].filter((k) => !CFG.career.venues.some((x) => x.name === k)); }); ok(!m.length, t + 'toutes les pages traduites ' + m.slice(0, 5).join(' | '));
    if (r.p) { await click(page, '.hpress'); ok(await page.evaluate(() => NASDES.Game.storyOpen), t + 'son bouton l\'ouvre'); }
    ok(!errs.length, t + 'aucune erreur de page ' + errs.slice(0, 2).join(' | ')); await ctx.close();
  });
  for (const [w, h] of [[390, 844], [844, 390], [667, 375], [1024, 768]]) jobs.push(async () => {
    const { ctx, page, errs } = await open(br, save('stock'), { width: w, height: h }), t = '[' + w + ' × ' + h + '] ';
    for (const n of ['course', 'première course']) {
      if (n !== 'course') await page.evaluate(() => { const G = NASDES.Game; Save.opt.press = 2; G.career.round = 0; G.career.t = null; G.career.ez = 0; G.career.press = { s: G.career.season, done: [] }; G.renderHub(); G.render(); });
      const l = await layout(page); ok(l.n >= 8 && !l.bad.length, t + n + ' : ' + l.n + ' boutons visibles et entiers ' + l.bad.join(', '));
      await page.screenshot({ path: path.join(out, w + 'x' + h + (n === 'course' ? '' : '-1') + '.png') });
    }
    ok(!errs.length, t + 'aucune erreur de page ' + errs.slice(0, 2).join(' | ')); await ctx.close();
  });
  jobs.push(async () => {
    const { ctx, page, errs } = await open(br, fs.readFileSync(path.join(FX, 'saves-v5-histoire/club.json'), 'utf8')), t = '[ancienne histoire] ';
    const r = await page.evaluate(() => { const G = NASDES.Game, a = G.hubTab; Temps.toRace(G.career); G.hubGo('home'); return { a, card: !!document.querySelector('#hubBody .hstory') }; });
    ok(/^(home|next)$/.test(r.a) && r.card, t + 'page « Course », son récit le jour de la course');
    ok(!errs.length, t + 'aucune erreur de page ' + errs.slice(0, 2).join(' | ')); await ctx.close();
  });
  const work = async () => { while (jobs.length) await jobs.shift()(); };
  await Promise.all([work(), work()]);
  await br.close(); L.close();
  console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

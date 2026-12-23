#!/usr/bin/env node
'use strict';
/* Banc du bureau de carrière (finitions 7, js/15zzyd-bureau.js).
   Usage : node tools/harness/bureau.js [--out=dossier]
   À partir de la carrière des fixtures (Stock-car, sous contrat chez Volta), changée de catégorie :
   - « Continuer » ouvre le QG sur l'onglet Bureau, la pièce suit la catégorie (chambre en kart, bureau de l'écurie en Stock-car,
     bureau de direction en Grand Prix) ;
   - chaque objet a son étiquette : visible, dans la zone libre (sous les onglets, au-dessus des boutons du bas), sans chevauchement,
     sur grand écran comme sur téléphone ;
   - un clic sur chaque étiquette ouvre la bonne page (onglet et sous-onglet), la porte ouvre le garage ;
   - une conférence de presse prévue : le micro apparaît, son étiquette ouvre la conférence ;
   - une ancienne histoire (devenue carrière de pilote) ouvre le bureau avec la carte de son récit ; anglais sans clé manquante ; aucune erreur de page. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const out = arg('out', '/tmp/bureau-out');
const fails = [], ok = (c, msg) => { console.log((c ? 'ok   ' : 'ÉCHEC') + ' ' + msg); if (!c) fails.push(msg); };
const FX = path.join(__dirname, 'fixtures/saves-v4');
const base = JSON.parse(fs.readFileSync(path.join(FX, 'carriere.json'), 'utf8'));
function save(cat, lang) { const s = JSON.parse(JSON.stringify(base)); s.careers[0].cat = cat; s.opt.press = 2; if (lang) s.opt.lang = lang; return JSON.stringify(s); }
const SPOTS = ['next', 'msgs', 'social', 'cal', 'dev', 'trophies', 'contract', 'press', 'rival', 'garage'];

async function open(br, storage, vp) {
  const o = await L.open(br, 'fixedres=1&seed=4', { storage: { 'ovalia.save.v3': storage }, viewport: vp || { width: 1280, height: 720 } });
  await o.page.evaluate(() => { const m = document.getElementById('m2'); if (m) m.classList.remove('on'); });
  await o.page.waitForTimeout(800);
  await o.page.evaluate(() => NASDES.Game.titleEnter());
  for (let i = 0; i < 40; i++) { if (await o.page.evaluate(() => { const l = document.getElementById('raceLoad'); return NASDES.Game.hubOpen && !NASDES.Game.storyOpen && (!l || !l.classList.contains('on')); })) break; await o.page.waitForTimeout(250); }
  await o.page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity));          // panneau qui glisse à l'ouverture : les étiquettes glissent avec lui
  await o.page.evaluate(() => { const G = NASDES.Game; if (G.storyOpen) { G.storyOpen = false; document.getElementById('story').classList.remove('on'); } for (let i = 0; i < 6; i++) G.render(); });
  return o;
}
/* les étiquettes : rectangles à l'écran, zone libre */
const layout = (page) => page.evaluate(() => {
  const G = NASDES.Game; G.render();
  const tb = document.getElementById('hubTabs').getBoundingClientRect(), ft = document.querySelector('#hub .hubfoot').getBoundingClientRect();
  const sp = [...document.querySelectorAll('#oSpots .ospot')].map((e) => { const r = e.getBoundingClientRect(); return { id: e.dataset.os, x: r.left, y: r.top, w: r.width, h: r.height, vis: getComputedStyle(e).visibility !== 'hidden', hot: e.classList.contains('hot') }; });
  return { tab: G.hubTab, cls: document.getElementById('hub').className, kind: Office.kind, sp, top: tb.bottom, bot: Math.min(ft.top, (() => { const q = document.querySelector('#hub .ofside').getBoundingClientRect(); return q.width > innerWidth * 0.6 ? q.top : 1e9; })()), W: innerWidth, H: innerHeight };
});
/* tout un balancement de la caméra (36 s, l'horloge du jeu avancée à la main) : les étiquettes ne se touchent jamais et ne sautent pas */
const sway = (page) => page.evaluate(() => {
  const G = NASDES.Game, pn = performance.now; let off = 0, lap = {}, jump = 0; const last = {}; performance.now = () => pn.call(performance) + off;
  for (let i = 0; i < 90; i++) {
    off += 400; G.render();
    const S = [...document.querySelectorAll('#oSpots .ospot')].filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => { const r = e.getBoundingClientRect(); return { id: e.dataset.os, x: r.left, y: r.top, w: r.width, h: r.height }; });
    for (const a of S) { const q = last[a.id]; if (q && Math.hypot(q.x - a.x, q.y - a.y) > 14) jump++; last[a.id] = a; for (const b of S) if (a.id < b.id && a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1) lap[a.id + '/' + b.id] = 1; }
  }
  performance.now = pn; return { lap: Object.keys(lap), jump };
});
function checkLayout(t, Lr) {
  const ids = Lr.sp.map((s) => s.id);
  ok(SPOTS.every((id) => ids.includes(id)), t + 'les ' + SPOTS.length + ' objets ont leur étiquette (' + ids.join(', ') + ')');
  const bad = Lr.sp.filter((s) => !s.vis || s.x < 0 || s.x + s.w > Lr.W || s.y < Lr.top - 1 || s.y + s.h > Lr.bot + 1);
  ok(bad.length === 0, t + 'toutes visibles, dans la zone libre' + (bad.length ? ' : ' + bad.map((s) => s.id + '@' + Math.round(s.x) + ',' + Math.round(s.y)).join(' ') + ' (libre de ' + Math.round(Lr.top) + ' à ' + Math.round(Lr.bot) + ')' : ''));
  const ov = [];
  for (let i = 0; i < Lr.sp.length; i++) for (let j = 0; j < i; j++) { const a = Lr.sp[i], b = Lr.sp[j]; if (a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1) ov.push(a.id + '/' + b.id); }
  ok(ov.length === 0, t + 'aucune étiquette sur une autre' + (ov.length ? ' : ' + ov.join(' ') : ''));
}
const GO = { next: ['next'], msgs: ['msgs', 'inbox'], social: ['msgs', 'social'], cal: ['cal'], dev: ['car', 'mgmt'], trophies: ['pilot', 'trophies'], contract: ['team', 'contract'], press: ['msgs', 'journal'], rival: ['stand', 'table'] };

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const br = await L.browser();
  /* 1 · une pièce par famille de catégories, chaque objet ouvre sa page */
  for (const [cat, kind] of [['stock', 'office'], ['kart', 'room'], ['gp', 'hq']]) {
    const { ctx, page, errs } = await open(br, save(cat));
    const t = '[' + cat + '] ', Lr = await layout(page);
    ok(Lr.tab === 'office' && /\boffice\b/.test(Lr.cls), t + '« Continuer » ouvre le QG sur le bureau (' + Lr.tab + ')');
    ok(Lr.kind === kind, t + 'pièce : ' + Lr.kind + ' (attendu ' + kind + ')');
    checkLayout(t, Lr);
    await page.screenshot({ path: path.join(out, 'bureau-' + cat + '.png') });
    if (cat === 'stock') {
      const got = [];
      for (const id of Object.keys(GO)) {
        const s = (await layout(page)).sp.find((q) => q.id === id); if (!s) { got.push(id + ':absent'); continue; }
        await page.mouse.click(s.x + s.w / 2, s.y + s.h / 2); await page.waitForTimeout(120);
        const r = await page.evaluate(() => { const G = NASDES.Game; return { t: G.hubTab, s: G.hubSubTab[G.hubTab] || '', on: document.querySelector('#hubTabs .qtab.on').dataset.ht, body: document.getElementById('hubBody').textContent.length }; });
        const want = GO[id], good = r.t === want[0] && (!want[1] || r.s === want[1]) && r.on === want[0] && r.body > 20;
        got.push(id + '→' + r.t + (r.s ? ':' + r.s : '') + (good ? '' : ' (FAUX)'));
        await page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'office'; G.renderHub(); G.render(); });
      }
      ok(got.every((g) => !/FAUX|absent/.test(g)), t + 'chaque objet ouvre sa page : ' + got.join(' · '));
      /* l'onglet Bureau revient à la pièce ; le bureau n'est dessiné que sur son onglet */
      await page.evaluate(() => { const G = NASDES.Game; G.hubTab = 'cal'; G.renderHub(); });
      const off = await page.evaluate(() => ({ on: Office.on(NASDES.Game), cls: document.getElementById('hub').className, spots: document.querySelectorAll('#oSpots').length }));
      const tab = await page.$('#hubTabs [data-ht="office"]'); const bb = await tab.boundingBox(); await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.waitForTimeout(120);
      const back = await page.evaluate(() => ({ t: NASDES.Game.hubTab, on: Office.on(NASDES.Game) }));
      ok(!off.on && !/\boffice\b/.test(off.cls) && off.spots === 0 && back.t === 'office' && back.on, 'onglet Calendrier : pas de bureau ; onglet Bureau : retour dans la pièce');
      /* conférence de presse prévue : le micro, puis la conférence */
      await page.evaluate(() => { const G = NASDES.Game, c = G.career; c.ez = 0; c.round = 0; c.press = { s: c.season, done: [] }; G.renderHub(); G.render(); });
      const Lp = await layout(page), mic = Lp.sp.find((s) => s.id === 'presser');
      ok(!!mic && mic.hot && mic.vis, 'conférence de presse prévue : le micro et son étiquette');
      if (mic) { await page.mouse.click(mic.x + mic.w / 2, mic.y + mic.h / 2); await page.waitForTimeout(200); }
      ok(await page.evaluate(() => NASDES.Game.storyOpen && document.getElementById('story').classList.contains('on')), 'le micro ouvre la conférence de presse');
      await page.evaluate(() => { const G = NASDES.Game; G.storyOpen = false; document.getElementById('story').classList.remove('on'); G.hubTab = 'office'; G.renderHub(); G.render(); });
      /* la porte : le garage */
      const door = (await layout(page)).sp.find((s) => s.id === 'garage');
      if (door) { await page.mouse.click(door.x + door.w / 2, door.y + door.h / 2); await page.waitForTimeout(200); }
      ok(await page.evaluate(() => NASDES.Game.garageOpen && !NASDES.Game.hubOpen), 'la porte ouvre le garage');
    }
    ok(errs.length === 0, t + 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
    await ctx.close();
  }
  /* 2 · téléphone (en hauteur, en largeur) */
  for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 667, height: 375 }]) {
    const { ctx, page, errs } = await open(br, save('stock'), vp), t = '[téléphone ' + vp.width + '×' + vp.height + '] ';
    checkLayout(t, await layout(page));
    await page.screenshot({ path: path.join(out, 'bureau-tel-' + vp.width + '.png') });
    const sw = await sway(page); ok(!sw.lap.length && !sw.jump, t + 'caméra qui se balance : les étiquettes ne se touchent pas et ne sautent pas' + (sw.lap.length || sw.jump ? ' : ' + sw.lap.join(' ') + ' · ' + sw.jump + ' saut(s)' : ''));
    ok(errs.length === 0, t + 'aucune erreur de page');
    await ctx.close();
  }
  /* 3 · anglais */
  {
    const { ctx, page, errs } = await open(br, save('stock', 2));
    const r = await page.evaluate(() => { const G = NASDES.Game, c = G.career; c.ez = 0; c.round = 0; c.press = { s: c.season, done: [] }; G.renderHub(); for (let i = 0; i < 3; i++) G.render(); return { lang: I18N.lang, tab: document.querySelector('[data-ht="office"]').textContent, missing: [...I18N.missing] }; });
    ok(r.lang === 'en' && r.tab === 'Office' && r.missing.length === 0, 'anglais : onglet « ' + r.tab + ' », aucune clé manquante ' + JSON.stringify(r.missing.slice(0, 12)));
    ok(errs.length === 0, '[anglais] aucune erreur de page');
    await ctx.close();
  }
  /* 4 · une ancienne histoire (fixtures v5, devenue une carrière de pilote avec son récit) : le bureau s'ouvre, la carte du récit y est */
  {
    const { ctx, page, errs } = await open(br, fs.readFileSync(path.join(__dirname, 'fixtures/saves-v5-histoire/club.json'), 'utf8'));
    const r = await page.evaluate(() => { const G = NASDES.Game; return { hub: G.hubOpen, story: !!(G.career && G.career.storyKey), tab: G.hubTab, office: !!document.querySelector('#hubTabs [data-ht="office"]'), recit: !!document.querySelector('#hubBody .ofside .hstory') }; });
    ok(r.hub && !r.story && r.tab === 'office' && r.office && r.recit, 'ancienne histoire : bureau ouvert avec la carte du récit (' + JSON.stringify(r) + ')');
    ok(errs.length === 0, '[histoire] aucune erreur de page');
    await ctx.close();
  }
  await br.close(); L.close();
  console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT PASSE');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

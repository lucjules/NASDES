#!/usr/bin/env node
'use strict';
/* Banc de navigation sans souris (refonte R7) : tout le jeu au clavier seul, puis à la manette simulée.
   A. Clavier : chaque entrée de la barre des menus (flèches + Entrée), retour par Échap ; les 7 pages de réglages ;
      une course rapide lancée, mise en pause, abandonnée, puis retour aux menus ; le QG de carrière et ses 7 onglets (Q / E).
   B. Manette (navigator.getGamepads remplacé) : croix, A, B, LB / RB ; icônes de la manette dans le rappel des commandes.
   C. À égalité : de l'accueil à la voiture qui roule en tournant, avec le clavier seul, la manette seule, puis les doigts sur un téléphone ;
      un seul bouton répété (Entrée, A) doit suffire une fois entré dans « Course ».
   Aucune souris : seuls des appuis de touches (page.keyboard) ou de boutons de manette simulée.
   Usage : node tools/harness/nav.js [--lang=fr|en] [--seul=C] [--out=fichier.txt] */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const LANG = arg('lang', 'fr'), OUT = arg('out', ''), KEY = 'ovalia.save.v3';
const FIX = path.join(__dirname, 'fixtures', 'saves-v4', 'carriere.json');
const lines = [], fails = [];
const SEUL = arg('seul', '');
const say = (s) => { lines.push(s); console.log(s); };
const fail = (s) => { fails.push(s); say('  ÉCHEC : ' + s); };
const base = () => JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, lang: LANG === 'en' ? 2 : 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } });
/* manette simulée : window.__gp.b[i] = appuyé */
const PAD = () => {
  const gp = { b: new Array(17).fill(false), ax: [0, 0, 0, 0] }; window.__gp = gp;
  const mk = () => ({ id: 'manette simulée', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: gp.ax.slice(), buttons: gp.b.map((p) => ({ pressed: p, touched: p, value: p ? 1 : 0 })) });
  Object.defineProperty(navigator, 'getGamepads', { value: () => (gp.on ? [mk(), null, null, null] : [null, null, null, null]), configurable: true });
};

async function st(page) {
  return page.evaluate(() => {
    const on = (i) => { const e = document.getElementById(i); return !!(e && e.classList.contains('on')); };
    const c = Nav.cur;
    return { title: !!Game.titleOpen, careers: on('careers'), quick: on('quick'), hub: !!Game.hubOpen, panel: on('panel'), settings: on('settings'), garage: on('garage'), pause: !!Game.paused, results: on('results'), ced: !!Game.cedOpen,
      state: Game.race.state, menu: Nav.menuOn(), cur: c ? (c.id ? '#' + c.id : (c.dataset.g ? 'g:' + c.dataset.g : c.dataset.ht ? 'ht:' + c.dataset.ht : c.className)) : '', navf: !!document.querySelector('.navf'),
      hints: (document.getElementById('navHints') || {}).innerHTML || '', hon: document.getElementById('navHints').classList.contains('on'), dev: Nav.dev, hubTab: Game.hubTab, setGroup: Game.setGroup };
  });
}
/* amène le focus sur l'élément (sélecteur) en appuyant sur les flèches (ou la croix) dans sa direction */
async function reach(page, sel, press) {
  await page.evaluate(() => { window.__reachSeen = new Map(); });
  for (let i = 0; i < 40; i++) {
    const d = await page.evaluate((sel) => {
      const t = document.querySelector(sel); if (!t) return 'absent';
      const c = Nav.cur; if (c === t) return 'ok';
      if (!c || !c.isConnected) return 'ArrowDown';
      const a = c.getBoundingClientRect(), b = t.getBoundingClientRect();
      const dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
      const n = (window.__reachSeen.get(c) || 0) + 1; window.__reachSeen.set(c, n);
      /* va-et-vient entre deux puces d'une grille (→ remonte d'une rangée, ↓ redescend) : on insiste dans l'axe vertical */
      if (n > 2 && Math.abs(dy) > 8) return dy > 0 ? 'ArrowDown' : 'ArrowUp';
      if (Math.abs(dy) > Math.max(8, Math.min(a.height, b.height) / 2) && (Math.abs(dy) >= Math.abs(dx) * 0.5 || Math.abs(dx) < 8)) return dy > 0 ? 'ArrowDown' : 'ArrowUp';
      return dx > 0 ? 'ArrowRight' : 'ArrowLeft';
    }, sel);
    if (d === 'ok') return true;
    if (d === 'absent') return false;
    await press(d); await page.waitForTimeout(40);
  }
  return false;
}
const until = async (page, f, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(f).catch(() => false)) return true; await page.waitForTimeout(80); } return false; };

async function partA(br) {
  say('A. Clavier seul (' + LANG + ')');
  const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: { [KEY]: base() }, locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
  const key = (k) => page.keyboard.press(k);
  await until(page, () => Game.titleOpen);
  await key('ArrowDown'); await page.waitForTimeout(120);
  let s = await st(page);
  if (s.cur !== '#tCont' || !s.navf) fail('accueil : premier appui → ' + s.cur + (s.navf ? '' : ' (contour absent)'));
  if (!s.hon || !/kbd/.test(s.hints)) fail('accueil : rappel des commandes au clavier absent');
  say('  accueil : focus sur « Continuer », contour visible, rappel « ' + s.hints.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() + ' »');
  /* accueil : les entrées de la barre des menus (Échap ramène à l'accueil) */
  const TILES = [['#tQuick', 'quick'], ['#tMulti', 'm2'], ['#tFun', 'quick'], ['#tGar', 'panel'], ['#tSettings', 'settings']];
  const got = [];
  const tiles = async (list, home, homeName) => {
    for (const [sel, scr] of list) {
      if (!(await reach(page, sel, key))) { fail(sel + ' : jamais atteint aux flèches'); continue; }
      await key('Enter');
      const open = await until(page, new Function('return ' + (scr === 'ced' ? '!!Game.cedOpen' : 'document.getElementById("' + scr + '").classList.contains("on")')));
      if (!open) { fail(sel + ' : Entrée n\'ouvre pas ' + scr); continue; }
      await page.waitForTimeout(250); await key('Escape');
      const back = await until(page, home);
      if (!back) { fail(sel + ' : Échap ne revient pas à ' + homeName); await page.evaluate(() => { Game.cedOpen && Game.closeEditor && Game.closeEditor(); }); }
      got.push(sel.slice(2) + (back ? ' ↩' : ''));
      await page.waitForTimeout(150);
    }
  };
  await tiles(TILES, () => Game.titleOpen && !Game.cedOpen && !Game.quickOpen && !Game.m2Open, 'l\'accueil');
  say('  menus ouverts au clavier puis refermés par Échap : ' + got.join(' · '));
  /* réglages : 7 pages */
  await reach(page, '#tSettings', key); await key('Enter'); await until(page, () => Game.settingsOpen);
  const groups = await page.evaluate(() => [...document.querySelectorAll('#setNav [data-g]')].map((e) => e.dataset.g));
  if (groups.length !== 9) fail('réglages : ' + groups.length + ' groupes (attendu 9)');
  const vis = [];
  for (const g of groups) {
    if (!(await reach(page, '#setNav [data-g="' + g + '"]', key))) { fail('réglages : groupe ' + g + ' jamais atteint'); continue; }
    await key('Enter'); await page.waitForTimeout(120);
    const r = await page.evaluate(() => ({ g: Game.setGroup, n: document.querySelectorAll('#setRows .srow').length, name: document.querySelector('#setNav .sgrp.on b').textContent }));
    if (r.g !== g) fail('réglages : Entrée sur ' + g + ' → ' + r.g); else vis.push(r.name + ' (' + r.n + ')');
  }
  /* un réglage changé au clavier : une puce d'option */
  const chg = await (async () => {
    const sel = '#setRows .chips .chip:not(.on)'; if (!(await page.$(sel))) return '';
    const id = await page.evaluate((sel) => { const e = document.querySelector(sel); e.setAttribute('data-navtest', '1'); return e.textContent; }, sel);
    if (!(await reach(page, '[data-navtest]', key))) return '';
    await key('Enter'); await page.waitForTimeout(150);
    return id;
  })();
  say('  réglages : ' + vis.join(' · ') + (chg ? ' · option « ' + chg + ' » choisie à l\'Entrée' : ''));
  await key('Escape'); if (!(await until(page, () => Game.titleOpen))) fail('réglages : Échap ne revient pas à l\'accueil');
  /* réglages ouverts depuis Course rapide et En ligne : visibles, avec la barre ; la barre ramène à l'écran d'où l'on vient */
  for (const [sel, open] of [['tQuick', 'quickOpen'], ['tMulti', 'm2Open']]) {
    const r = await page.evaluate(async ([sel, open]) => {
      const G = Game, w = () => new Promise((f) => setTimeout(f, 250)), top = () => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!(e && e.closest('#settings')); };
      G.menuGo(sel); await w(); G.menuGo('tSettings'); await w();
      const seen = top(), bar = document.getElementById('mbar').parentElement.id; G.menuGo(sel); await w();
      const back = G[open] && !G.settingsOpen, bar2 = document.getElementById('mbar').parentElement.id; G.menuGo('tHome'); await w();
      return { seen, bar, back, bar2, home: G.titleOpen };
    }, [sel, open]);
    if (!r.seen || r.bar !== 'settings' || !r.back || r.bar2 === 'settings' || !r.home) fail('réglages depuis ' + sel + ' : ' + JSON.stringify(r));
  }
  /* garage : E change d'onglet ; la barre mène à un autre écran et referme le garage */
  await page.evaluate(() => Game.menuGo('tGar')); await page.waitForTimeout(250);
  { const on = () => page.evaluate(() => document.querySelector('#pnTabs .on').dataset.pn), a = await on(); await key('KeyE'); await page.waitForTimeout(200); const b = await on(); if (a === b) fail('garage : E ne change pas d\'onglet');
    const g = await page.evaluate(() => { Game.menuGo('tQuick'); const r = Game.quickOpen && !Game.panelOpen && !document.body.classList.contains('garage3d') && document.getElementById('mbar').parentElement.id === 'quick'; Game.menuGo('tHome'); return r && Game.titleOpen; }); if (!g) fail('garage : la barre ne mène pas à Course rapide'); }
  /* course rapide : lancer, pause, abandon, retour */
  await reach(page, '#tQuick', key); await key('Enter'); await until(page, () => Game.quickOpen);
  /* les quatre écrans : envie → voiture → circuit → options ; Échap revient d'un écran ; Q / E passent de l'un à l'autre ; un second Entrée sur le choix fait avancer */
  if (!(await page.evaluate(() => document.querySelector('#quick #mbar .on').id === 'tQuick' && Game.qView === 'envie'))) fail('course : barre des menus absente, mauvaise entrée allumée ou mauvais premier écran');
  const view = (v) => until(page, new Function('return Game.qView === "' + v + '"'), 3000);
  if (!(await reach(page, '[data-q="mode:race"]', key))) fail('course : « Course » jamais atteint'); await key('Enter'); if (!(await view('cat'))) fail('course : « Course » n\'ouvre pas le choix de la voiture');
  await page.waitForTimeout(120);
  for (const [w, k, q] of [['cat', 'cat', '.qlc:not(.on)'], ['trk', 'track', '.qtrk:not(.on)']]) {
    const a = await page.evaluate((k) => Save.quick.last[k], k), id = await page.evaluate((q) => document.querySelector('#qkBody ' + q).dataset.q, q);
    if (!(await reach(page, '[data-q="' + id + '"]', key))) { fail('course : ' + id + ' jamais atteint'); continue; }
    await key('Enter'); await page.waitForTimeout(150); const b = await page.evaluate((k) => [Save.quick.last[k], Game.qView], k); if (b[0] === a || b[1] !== w) fail('course : Entrée sur ' + id + ' → ' + b); else say('  course : ' + k + ' ' + a + ' → ' + b[0]);
    await key('Enter'); if (!(await view(w === 'cat' ? 'trk' : 'opt'))) fail('course : un second Entrée sur ' + id + ' n\'avance pas'); await page.waitForTimeout(150);
  }
  for (const v of ['trk', 'cat', 'envie']) { await key('Escape'); if (!(await view(v))) fail('course : Échap ne revient pas à ' + v); await page.waitForTimeout(100); }
  await page.evaluate(() => Game.quickAct('mode:race')); await page.waitForTimeout(100); for (const v of ['trk', 'opt']) { await key('KeyE'); if (!(await view(v))) fail('course : E ne passe pas à ' + v); await page.waitForTimeout(150); }
  if (!(await reach(page, '#qkBody .qgo', key))) fail('course rapide : bouton de départ jamais atteint');
  else {
    await key('Enter');
    const go = await until(page, () => !Game.quickOpen && !Game.titleOpen && Game.race.state !== 'menu', 15000);
    if (!go) fail('course rapide : Entrée sur le départ ne lance pas la course');
    else {
      /* R8 : l'avant-course télé se passe d'un appui sur Entrée */
      await page.waitForTimeout(600);
      const tv = await page.evaluate(() => typeof Tele !== 'undefined' && Tele.on);
      if (tv) { await key('Enter'); await page.waitForTimeout(200); if (await page.evaluate(() => Tele.on)) fail('course rapide : Entrée ne passe pas l\'avant-course télé'); }
      await page.waitForTimeout(1500);
      const inRace = await page.evaluate(() => Nav.menuOn());
      if (inRace) fail('course : la navigation des menus reste active en course');
      await key('Escape'); await page.waitForTimeout(250);
      s = await st(page); if (!s.pause) fail('course : Échap ne met pas en pause');
      if (!(await reach(page, '#btnLeave', key))) fail('pause : « Quitter la course » jamais atteint');
      else {
        await key('Enter'); await page.waitForTimeout(200);
        if (!(await reach(page, '#btnQuit', key))) fail('pause : « Abandonner » jamais atteint');
        await key('Enter');
        const res = await until(page, () => document.getElementById('results').classList.contains('on'), 20000);
        if (!res) fail('pause : l\'abandon au clavier n\'amène pas aux résultats');
        await page.waitForTimeout(300); await key('Escape');
        const bk = await until(page, () => Game.titleOpen || Game.quickOpen, 6000);
        s = await st(page);
        if (!bk) fail('résultats : Échap ne revient pas aux menus');
        say('  course rapide : lancée à l\'Entrée' + (tv ? ', avant-course passée à l\'Entrée' : '') + ', pause à Échap, Quitter puis Abandonner, résultats, Échap → ' + (s.quick ? 'course rapide' : s.title ? 'accueil' : '?'));
        if (s.quick) for (let i = 0; i < 6 && !(await page.evaluate(() => Game.titleOpen)); i++) { await key('Escape'); await page.waitForTimeout(150); }
      }
    }
  }
  if (errs.length) fail('erreurs de page : ' + errs.slice(0, 3).join(' ; '));
  await ctx.close();
  /* QG de carrière */
  const raw = fs.readFileSync(FIX, 'utf8');
  const o = await L.open(br, 'fixedres=1&seed=1', { storage: { [KEY]: raw }, locale: LANG === 'en' ? 'en-US' : 'fr-FR' });
  const p2 = o.page, k2 = (k) => p2.keyboard.press(k);
  await until(p2, () => Game.titleOpen);
  await k2('ArrowDown'); await p2.waitForTimeout(100); await k2('Enter');
  let n = 0; while (n++ < 12 && !(await p2.evaluate(() => Game.hubOpen))) { await p2.waitForTimeout(500); await k2('Enter'); }
  if (!(await p2.evaluate(() => Game.hubOpen))) fail('QG : « Continuer » au clavier n\'ouvre pas le QG');
  else {
    await until(p2, () => { const l = document.getElementById('raceLoad'); return !l || !l.classList.contains('on'); });          // attendre la fin de l'écran de chargement : Q / E y sont ignorés (en Ultra bas le QG répond plus tôt)
    const tabs = await p2.evaluate(() => [...document.querySelectorAll('#hubTabs [data-ht]')].map((e) => e.dataset.ht));
    if (tabs.length !== 4) fail('QG : ' + tabs.length + ' pages (attendu 4)');
    /* page « Course » : les trois autres pages et « Préparer » s'atteignent aux flèches ; Échap y revient */
    const home = [];
    for (const id of ['car', 'season', 'money']) {
      if (!(await reach(p2, '#cbar [data-ht="' + id + '"]', k2))) { fail('carrière : bouton ' + id + ' jamais atteint'); continue; }
      await k2('Enter'); const o1 = await until(p2, new Function('return Game.hubTab === "' + id + '"')); await k2('Escape'); const o2 = await until(p2, () => Game.hubOpen && Game.hubTab === 'home');
      if (!o1 || !o2) fail('carrière : ' + id + (o1 ? ' : Échap ne revient pas à l\'écran principal' : ' ne s\'ouvre pas')); else home.push(id);
      await p2.waitForTimeout(120);
    }
    say('  carrière : boutons ouverts puis refermés : ' + home.join(' · '));
    const seen = [];
    for (let i = 0; i < tabs.length; i++) { const r = await p2.evaluate(() => ({ t: Game.hubTab, n: document.querySelector('#hubTabs .on').textContent.trim(), h: document.getElementById('hubBody').textContent.length })); seen.push(r.n + (r.h > 20 ? '' : ' (vide)')); if (r.h <= 20) fail('QG : onglet ' + r.t + ' vide'); await k2('KeyE'); await p2.waitForTimeout(220); }
    const back = await p2.evaluate(() => Game.hubTab);
    if (back !== 'home') fail('QG : E × 4 ne finit pas sur l\'écran principal (' + back + ')');
    await k2('KeyQ'); await p2.waitForTimeout(200);
    if ((await p2.evaluate(() => Game.hubTab)) !== tabs[tabs.length - 1]) fail('QG : Q ne recule pas d\'un onglet');
    /* sous-onglets du Contrat : choisis aux flèches */
    while ((await p2.evaluate(() => Game.hubTab)) !== 'money') { await k2('KeyE'); await Promise.all([p2.waitForTimeout(200), L.frames(p2)]); }
    const subs = await p2.evaluate(() => [...document.querySelectorAll('#hubBody .hsubs [data-hs]')].map((e) => e.dataset.hs));
    let subOk = 0;
    for (const sb of subs) { if (await reach(p2, '[data-hs="' + sb + '"]', k2)) { await k2('Enter'); await p2.waitForTimeout(200); if (await p2.evaluate((sb) => document.querySelector('[data-hs="' + sb + '"]').classList.contains('on'), sb)) subOk++; } }
    if (subOk !== subs.length) fail('QG : sous-onglets du Contrat ' + subOk + ' / ' + subs.length);
    say('  QG : ' + seen.join(' → ') + ' (E), Q recule · Contrat : ' + subOk + ' / ' + subs.length + ' sous-onglets aux flèches');
    await k2('Escape'); await until(p2, () => Game.hubTab === 'home'); await k2('Escape'); const bk = await until(p2, () => Game.titleOpen || Game.careersOpen);
    if (!bk) fail('QG : Échap ne quitte pas le QG');
  }
  if (o.errs.length) fail('erreurs de page (QG) : ' + o.errs.slice(0, 3).join(' ; '));
  await o.ctx.close();
}

async function partB(br) {
  say('B. Manette simulée (' + LANG + ')');
  const raw = fs.readFileSync(FIX, 'utf8');
  const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=1', { storage: { [KEY]: raw }, locale: LANG === 'en' ? 'en-US' : 'fr-FR', init: PAD });
  await until(page, () => Game.titleOpen);
  await page.evaluate(() => { window.__gp.on = true; const e = new Event('gamepadconnected'); e.gamepad = navigator.getGamepads()[0]; window.dispatchEvent(e); });
  const btn = async (i) => { await page.evaluate((i) => { window.__gp.b[i] = true; }, i); await Promise.all([page.waitForTimeout(90), L.frames(page)]); await page.evaluate((i) => { window.__gp.b[i] = false; }, i); await Promise.all([page.waitForTimeout(110), L.frames(page)]); };
  const DIR = { ArrowUp: 12, ArrowDown: 13, ArrowLeft: 14, ArrowRight: 15 };
  const press = (k) => btn(DIR[k]);
  await btn(13);
  let s = await st(page);
  if (s.dev !== 'pad') fail('manette : appareil non détecté (' + s.dev + ')');
  if (!/pb-a/.test(s.hints) || !/pb-b/.test(s.hints)) fail('manette : le rappel n\'affiche pas les boutons A / B');
  say('  rappel : « ' + s.hints.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() + ' » · focus ' + s.cur);
  /* réglages à la croix et A, retour B */
  if (!(await reach(page, '#tSettings', press))) fail('manette : Réglages jamais atteint à la croix');
  await btn(0); if (!(await until(page, () => Game.settingsOpen))) fail('manette : A n\'ouvre pas les réglages');
  await btn(1); if (!(await until(page, () => Game.titleOpen))) fail('manette : B ne revient pas à l\'accueil');
  /* le QG : A sur « Continuer », LB / RB */
  if (!(await reach(page, '#tCont', press))) fail('manette : « Continuer » jamais atteint');
  await btn(0);
  let n = 0; while (n++ < 12 && !(await page.evaluate(() => Game.hubOpen))) { await page.waitForTimeout(500); await btn(0); }
  if (!(await page.evaluate(() => Game.hubOpen))) fail('manette : A sur « Continuer » n\'ouvre pas le QG');
  else {
    await until(page, () => { const l = document.getElementById('raceLoad'); return !l || !l.classList.contains('on'); });          // comme au clavier : LB / RB sont ignorés pendant l'écran de chargement
    await page.waitForTimeout(150);
    const t0 = await page.evaluate(() => Game.hubTab); await btn(5); const t1 = await page.evaluate(() => Game.hubTab); await btn(5); const t2 = await page.evaluate(() => Game.hubTab); await btn(4); const t3 = await page.evaluate(() => Game.hubTab);
    if (t1 === t0 || t2 === t1 || t3 !== t1) fail('manette : RB / LB ' + [t0, t1, t2, t3].join(' → '));
    say('  QG : RB ' + t0 + ' → ' + t1 + ' → ' + t2 + ', LB → ' + t3);
    await btn(1); await until(page, () => Game.hubTab === 'home'); await btn(1); const out = await until(page, () => Game.titleOpen || Game.careersOpen); if (!out) fail('manette : B ne quitte pas le QG');
  }
  if (errs.length) fail('erreurs de page : ' + errs.slice(0, 3).join(' ; '));
  await ctx.close();
}

async function partC(br, dev) {
  say('C. De l\'accueil à la piste : ' + dev);
  const tel = dev === 'doigt';
  const { ctx, page, errs } = await L.open(br, 'fixedres=1&seed=3', Object.assign({ paquets: 0, storage: { [KEY]: base() }, locale: LANG === 'en' ? 'en-US' : 'fr-FR', init: PAD }, tel ? { viewport: { width: 844, height: 390 }, touch: true, mobile: true } : {}));
  await until(page, () => Game.titleOpen);
  const btn = async (i) => { await page.evaluate((i) => { window.__gp.b[i] = true; }, i); await Promise.all([page.waitForTimeout(90), L.frames(page)]); await page.evaluate((i) => { window.__gp.b[i] = false; }, i); await Promise.all([page.waitForTimeout(110), L.frames(page)]); };
  const DIR = { ArrowUp: 12, ArrowDown: 13, ArrowLeft: 14, ArrowRight: 15 }, pad = dev === 'manette';
  const press = (k) => pad ? btn(DIR[k]) : page.keyboard.press(k), ok = () => pad ? btn(0) : page.keyboard.press('Enter');
  const tap = async (q) => { for (const e of await page.$$(q)) if (await e.isVisible()) { await e.tap(); return true; } return false; };
  if (pad) await page.evaluate(() => { window.__gp.on = true; const e = new Event('gamepadconnected'); e.gamepad = navigator.getGamepads()[0]; window.dispatchEvent(e); });
  if (tel) await tap('#tQuick'); else { await press('ArrowDown'); if (!(await reach(page, '#tQuick', press))) fail(dev + ' : « Course » jamais atteint'); await ok(); }
  if (!(await until(page, () => Game.quickOpen))) fail(dev + ' : « Course » ne s\'ouvre pas');
  let n = 0;
  while (n++ < 9 && await page.evaluate(() => Game.quickOpen)) {
    await page.waitForTimeout(350);
    if (tel) await tap('#quick [data-q=next]') || await tap('#quick .qgo') || await tap('#quick [data-q=go]') || await tap('#quick [data-q="mode:race"]'); else await ok();
  }
  const on = await until(page, () => { const l = document.getElementById('raceLoad'); return !Game.quickOpen && !Game.fond && Game.race.state !== 'menu' && !(l && l.classList.contains('on')); }, 20000);
  if (!on) { fail(dev + ' : la course ne part pas (' + JSON.stringify(await st(page)) + ')'); await ctx.close(); return; }
  await page.evaluate(() => { if (Game.race.state === 'qualy' && Game.qualySkip) Game.qualySkip(); Game.race.state = 'green'; Game.race.greenTime = 0; });
  if (pad) await page.evaluate(() => { window.__gp.b[7] = true; window.__gp.ax[0] = -0.6; });
  else if (!tel) { await page.keyboard.down('KeyW'); await page.keyboard.down('KeyA'); }
  else {
    const c = await ctx.newCDPSession(page), P = await page.evaluate(() => ['btnGas', 'wheel'].map((i) => { const q = document.getElementById(i).getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 - (i === 'wheel' ? q.height / 3 : 0), r: q.width / 3 }; }));
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: P[0].x, y: P[0].y, id: 1 }, { x: P[1].x, y: P[1].y, id: 2 }] });
    await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: P[0].x, y: P[0].y, id: 1 }, { x: P[1].x - P[1].r, y: P[1].y + P[1].r, id: 2 }] });
  }
  if (!(await until(page, () => Game.player.vf > 3 && Math.abs(Input.state.steer) > 0.2))) fail(dev + ' : la voiture n\'avance pas ou ne tourne pas');
  say('  ' + n + ' appuis · ' + await page.evaluate(() => 'vitesse ' + Game.player.vf.toFixed(1) + ' m/s, volant ' + Input.state.steer.toFixed(2)));
  if (errs.length) fail('erreurs de page : ' + errs.slice(0, 3).join(' ; '));
  await ctx.close();
}

(async () => {
  const t0 = Date.now(), br = await L.browser();
  try { if (SEUL !== 'C') { await partA(br); await partB(br); } for (const d of ['clavier', 'manette', 'doigt']) await partC(br, d); } catch (e) { fail('exception : ' + (e && e.stack || e)); }
  await br.close();
  say(fails.length ? fails.length + ' ÉCHEC(S) · ' + Math.round((Date.now() - t0) / 1000) + ' s' : 'TOUT PASSE · ' + Math.round((Date.now() - t0) / 1000) + ' s');
  if (OUT) fs.writeFileSync(OUT, lines.join('\n') + '\n');
  if (L.close) L.close();
  process.exit(fails.length ? 1 : 0);
})();

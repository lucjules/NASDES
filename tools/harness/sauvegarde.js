#!/usr/bin/env node
'use strict';
/* Banc de la sauvegarde en ligne fiable (js/15zzwb-sauvegarde.js), contre le faux serveur (rien ne part sur Internet).
   Deux « appareils » (deux navigateurs) sur le même compte :
   1. compte créé sur A : la partie part, le bandeau de l'accueil dit « Sauvegardé… » ;
   2. un changement hors course (une option, un achat de livrée…) part tout seul en quelques secondes, sans course ;
   3. pendant que la voiture roule, rien ne part ; à l'arrivée au menu, si ;
   4. réseau coupé : le bandeau le dit, la partie part au retour du réseau ;
   5. passage en arrière-plan : la partie part tout de suite (sans attendre les quelques secondes de regroupement) ;
   6. B se connecte, reprend la partie, la fait avancer ; A, au retour dans le jeu, voit le choix « Ta partie a avancé ailleurs »
      et la reprend (même partie que B) ;
   7. conflit (A et B ont chacun avancé) : A choisit de garder la sienne, elle remplace celle en ligne ;
   8. formulaires de connexion et de création reconnus (form, autocomplete username / current-password / new-password) ;
   9. aucune erreur de page.
   Usage : node tools/harness/sauvegarde.js   Code de sortie 1 au premier échec. */
const L = require('./lib.js');
const FS = require('./faux-serveur.js');
const SAVE = JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, lang: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } });
const OPTS = { storage: { 'ovalia.save.v3': SAVE }, viewport: { width: 960, height: 540 } };
const Q = 'online=local&fixedres=1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };
const until = async (X, fn, ms, arg) => { const t = Date.now() + (ms || 20000); while (Date.now() < t) { if (await X.page.evaluate(fn, arg)) return true; await sleep(250); } return false; };
const badge = (X) => X.page.evaluate(() => { const e = document.querySelector('#hbMe small'); return e ? e.textContent : ''; });
const srvRev = (name) => { for (const p of FS.db.players.values()) if (p.name === name) { const s = FS.db.saves.get(p.id); return s ? s.rev : 0; } return -1; };

(async () => {
  const br = await L.browser();
  await L.server();
  const NAME = 'Sauve Test';
  /* 1. compte créé sur A */
  const A = await L.open(br, Q, OPTS);
  await A.page.evaluate(() => { Game.showM2('signup'); }); await sleep(200);
  const forms = await A.page.evaluate(() => { const n = document.getElementById('m2Name'), p = document.getElementById('m2Pass'); return { f: !!(n && n.closest('form') && p.closest('form')), an: n && n.autocomplete, ap: p && p.autocomplete }; });
  ok(forms.f && forms.an === 'username' && forms.ap === 'new-password', 'création : vrai formulaire (pseudo « username », mot de passe « new-password »)');
  await A.page.fill('#m2Name', NAME); await A.page.fill('#m2Pass', 'motdepasse'); await A.page.evaluate(() => { document.getElementById('m2Keep').checked = true; }); await A.page.press('#m2Pass', 'Enter');          // envoi automatique : seulement si la case est cochée
  ok(await until(A, () => !!(Online.me && Online.me.acc)), 'compte créé sur A');
  await A.page.evaluate(() => { const b = document.querySelector('[data-m="noted"]'); if (b) Game.m2Act('noted', '', b); Game.hideM2(); Game.showTitle(); });
  ok(await until(A, () => /Sauvegardé/.test((document.querySelector('#hbMe small') || {}).textContent || ''), 8000), 'bandeau de l\'accueil : « ' + await badge(A) + ' »');
  const r0 = srvRev(NAME); ok(r0 >= 1, 'partie en ligne après la création (version ' + r0 + ')');

  /* 2. un changement hors course part tout seul */
  await A.page.evaluate(() => { Game.setOpt('units', Game.profile.opt.units ? 0 : 1); });
  ok(await until(A, () => /dans un instant|Envoi/.test((document.querySelector('#hbMe small') || {}).textContent || ''), 5000), 'changement repéré : « ' + await badge(A) + ' »');
  let t0 = Date.now(); const sent = await (async () => { while (Date.now() - t0 < 25000) { if (srvRev(NAME) > r0) return true; await sleep(300); } return false; })();
  ok(sent, 'changement d\'option envoyé seul, sans course (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  const r1 = srvRev(NAME);

  /* 3. pendant que la voiture roule, rien ne part */
  await A.page.evaluate(() => { const G = Game; G.hideTitle(); G.setMode('quick'); G.startRace(G.raceSeed()); G.race.state = 'menu'; G.beginRace(); if (window.Tele) Tele.skip(); });
  await A.page.evaluate(() => { for (const b of document.querySelectorAll('.btn')) if (/CONTINUER/.test(b.textContent) && b.offsetParent) b.click(); });
  await A.page.evaluate(() => { const G = Game; G.playerCtrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; G.player.ctrl = G.playerCtrl; G.race.state = 'green'; });
  await A.page.evaluate(() => { Game.profile.opt.cam = (Game.profile.opt.cam + 1) % 3; Game.persist(); });
  for (let k = 0; k < 8; k++) { await L.sim(A.page, 1, { drawEvery: 0, auto: false }); await sleep(1000); }
  const st = await A.page.evaluate(() => Game.race.state);
  ok(srvRev(NAME) === r1 || st !== 'green', 'en course : rien ne part (version ' + srvRev(NAME) + ', état ' + st + ')');
  await A.page.evaluate(() => { const G = Game; G.race.state = 'finished'; G.endSpecial && G.endSpecial(); G.showTitle(); });
  t0 = Date.now(); while (Date.now() - t0 < 25000 && srvRev(NAME) === r1) await sleep(300);
  ok(srvRev(NAME) > r1, 'de retour au menu : la partie part (version ' + srvRev(NAME) + ')');

  /* 4. réseau coupé */
  const r2 = srvRev(NAME);
  FS.down = true;
  await A.page.evaluate(() => { Game.setOpt('units', Game.profile.opt.units ? 0 : 1); });
  ok(await until(A, () => /réseau/.test((document.querySelector('#hbMe small') || {}).textContent || ''), 25000), 'réseau coupé : « ' + await badge(A) + ' »');
  FS.down = false;
  await A.page.evaluate(() => { Cloud.S.retryAt = 0; });          // (sinon l'essai suivant attend jusqu'à 20 s)
  t0 = Date.now(); while (Date.now() - t0 < 25000 && srvRev(NAME) === r2) await sleep(300);
  ok(srvRev(NAME) > r2, 'réseau revenu : la partie part (version ' + srvRev(NAME) + ')');
  ok(await until(A, () => /Sauvegardé/.test((document.querySelector('#hbMe small') || {}).textContent || ''), 6000), 'bandeau : « ' + await badge(A) + ' »');

  /* 5. arrière-plan : envoi immédiat */
  const r3 = srvRev(NAME);
  await A.page.evaluate(() => { Game.setOpt('units', Game.profile.opt.units ? 0 : 1); });
  await sleep(300);
  await A.page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  t0 = Date.now(); while (Date.now() - t0 < 2500 && srvRev(NAME) === r3) await sleep(100);
  ok(srvRev(NAME) > r3, 'appli en arrière-plan : envoi tout de suite (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  const kaBody = await A.page.evaluate(async () => (await Online.pack()).length);
  console.log('       (taille de la partie envoyée : ' + Math.round(kaBody / 1024) + ' Ko ; l\'envoi qui survit à la fermeture vaut jusqu\'à 58 Ko)');
  await A.page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); });

  /* 6. B se connecte, reprend la partie, avance ; A la voit au retour */
  const B = await L.open(br, Q, OPTS);
  await B.page.evaluate(() => { Game.showM2('login'); }); await sleep(200);
  const lf = await B.page.evaluate(() => { const n = document.getElementById('m2LName'), p = document.getElementById('m2LPass'); return !!(n && n.closest('form')) && n.autocomplete === 'username' && p.autocomplete === 'current-password'; });
  ok(lf, 'connexion : vrai formulaire (username / current-password)');
  await B.page.fill('#m2LName', NAME); await B.page.fill('#m2LPass', 'motdepasse'); await B.page.press('#m2LPass', 'Enter');
  ok(await until(B, () => !!document.querySelector('[data-m="pull"]')), 'B connecté : choix de la partie proposé');
  await B.page.evaluate(() => { const b = document.querySelector('[data-m="pull"]'); Game.m2Act('pull', '', b); });
  ok(await until(B, () => Online.me && Online.me.rev > 0 && !Cloud.S.dirty), 'B a repris la partie en ligne');
  const unitsA = await A.page.evaluate(() => Game.profile.opt.units), unitsB = await B.page.evaluate(() => Game.profile.opt.units);
  ok(unitsA === unitsB, 'B a les mêmes réglages que A (' + unitsB + ')');
  ok(await B.page.evaluate(() => { const a = Online.me.auto; Game.m2Act('auto', '1', null); return a === 0 && Online.me.auto === 1; }), 'nouvel appareil : envoi automatique coupé, activé dans Mon compte');
  await B.page.evaluate(() => { Game.hideM2(); Game.showTitle(); Game.setOpt('hud', 2); });
  const r4 = srvRev(NAME);
  t0 = Date.now(); while (Date.now() - t0 < 25000 && srvRev(NAME) === r4) await sleep(300);
  ok(srvRev(NAME) > r4, 'B a avancé : sa partie part (version ' + srvRev(NAME) + ')');
  // A revient dans le jeu (plus d'une minute après) : la partie plus récente est repérée
  await A.page.evaluate(() => { Cloud.S.hiddenAt = Date.now() - 120000; document.dispatchEvent(new Event('visibilitychange')); });
  ok(await until(A, () => Game.storyOpen && /avancé ailleurs/.test(document.getElementById('stTitle').textContent), 12000), 'A : « Ta partie a avancé ailleurs », choix proposé');
  ok(/différente/.test(await badge(A)), 'A : bandeau « ' + await badge(A) + ' »');
  await A.page.evaluate(() => { const b = document.querySelector('#stBtns [data-ch="pull"]'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  ok(await until(A, () => Game.profile.opt.hud === 2 && !Cloud.S.conf), 'A a repris la partie de B (même réglage, plus de choix en attente)');
  await sleep(1500);
  const r5 = srvRev(NAME);
  await sleep(6000);
  ok(srvRev(NAME) === r5, 'pas de renvoi inutile après la reprise');

  /* 7. conflit : chacun avance, A garde la sienne */
  await B.page.evaluate(() => { Game.setOpt('hud', 0); });
  t0 = Date.now(); while (Date.now() - t0 < 25000 && srvRev(NAME) === r5) await sleep(300);
  const r6 = srvRev(NAME);
  await A.page.evaluate(() => { Game.setOpt('hud', 1); });
  ok(await until(A, () => !!Cloud.S.conf, 25000), 'A : conflit repéré à l\'envoi (pas d\'arrêt silencieux)');
  ok(await until(A, () => Game.storyOpen, 8000), 'A : le choix est proposé');
  await A.page.evaluate(() => { const b = document.querySelector('#stBtns [data-ch="keep"]'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  t0 = Date.now(); while (Date.now() - t0 < 10000 && srvRev(NAME) === r6) await sleep(200);
  ok(srvRev(NAME) > r6 && await A.page.evaluate(() => !Cloud.S.conf && Online.me.auto === 1), 'A garde la sienne : elle remplace celle en ligne, l\'envoi automatique reste actif');

  /* 9. erreurs (hors la coupure simulée : 503 du faux serveur) */
  for (const X of [A, B]) X.errs = X.errs.filter((e) => !/status of 503/.test(e));
  ok(!A.errs.length && !B.errs.length, 'aucune erreur de page' + (A.errs.length + B.errs.length ? ' : ' + A.errs.concat(B.errs).slice(0, 3).join(' / ') : ''));
  await A.ctx.close(); await B.ctx.close(); await br.close(); L.close();
  console.log(fails ? fails + ' échec(s)' : 'TOUT PASSE');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

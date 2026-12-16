#!/usr/bin/env node
'use strict';
/* Banc du jeu en ligne : tout tourne contre le faux serveur (faux-serveur.js : même base que supabase/ovalia-1-en-ligne.sql,
   en mémoire, et un petit serveur de salons au format Supabase Realtime). Rien ne part sur Internet.
   1. pilote : pseudo refusé puis accepté (touche Entrée), code personnel, envoi de la partie, autre appareil retrouvé par code
      (minuscules, 0 à la place de O), partie récupérée, conflit entre deux appareils puis remplacement forcé.
   2. classements : contre-la-montre en pilote automatique, record envoyé avec son fantôme ; un autre joueur voit le classement
      du monde et télécharge le fantôme ; médailles de la semaine.
   3. course : trois joueurs (trois navigateurs), salon public vu dans la liste, partie rapide, rejoindre depuis la liste,
      réglages de l'hôte reçus, championnat en 3 manches (même arrivée et mêmes points chez tous), pause (la course continue,
      l'IA conduit), un joueur qui part en pleine course (l'IA reprend sa voiture), l'hôte qui disparaît (la course continue
      et se termine chez les autres), retour au salon (la configuration de course rapide est rendue).
   Usage : node tools/harness/en-ligne.js [--skip=pilote,classements,course] [--lang=fr|en]   Code de sortie 1 au premier échec.
   En anglais, liste aussi les textes affichés sans traduction. */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const skip = arg('skip', '').split(','), lang = arg('lang', 'fr');
const SAVE = JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, lang: lang === 'en' ? 2 : 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } });
const OPTS = { storage: { 'ovalia.save.v3': SAVE }, viewport: { width: 640, height: 360 }, locale: lang === 'en' ? 'en-US' : 'fr-FR' };
const Q = 'online=local&fixedres=1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const missing = new Set();
const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };
const body = (X) => X.page.evaluate(() => document.querySelector('#qkBody').innerText.replace(/\s+/g, ' '));
const miss = async (X) => { if (lang !== 'en' || X.dead) return; for (const m of await X.page.evaluate(() => [...I18N.missing])) missing.add(m); };
const autoPilot = (X) => X.page.evaluate(() => { const G = Game; G.playerCtrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; });

async function pilote(br, port) {
  const A = await L.open(br, Q, OPTS);
  await A.page.evaluate(() => Game.showQuick('online')); await sleep(200);
  await A.page.fill('#olName', 'x'); await A.page.click('[data-q="olreg"]'); await sleep(200);
  ok(await A.page.evaluate(() => !Online.me && !!document.querySelector('.olmsg.bad')), 'pseudo trop court refusé');
  await A.page.fill('#olName', 'Ana Pilote'); await A.page.press('#olName', 'Enter'); await sleep(600);
  ok(await A.page.evaluate(() => Online.me && Online.me.name === 'Ana Pilote'), 'pilote créé avec la touche Entrée');
  await A.page.click('[data-q="olshow"]'); await sleep(100);
  const code = await A.page.evaluate(() => document.querySelector('#olCodeV').textContent);
  ok(/^[A-Z2-7]{5}(-[A-Z2-7]{5}){3}-[A-Z2-7]{6}$/.test(code), 'code personnel affiché (' + code.length + ' caractères)');
  await A.page.click('[data-q="olpush"]'); await sleep(800);
  ok(await A.page.evaluate(() => Online.me.rev === 1), 'partie envoyée');
  const B = await L.open(br, Q, OPTS);
  await B.page.evaluate(() => Game.showQuick('online'));
  await B.page.fill('#olCode', code.toLowerCase().replace(/o/g, '0')); await B.page.click('[data-q="olrest"]'); await sleep(900);
  ok(await B.page.evaluate(() => Online.me && Online.me.name === 'Ana Pilote'), 'pilote retrouvé sur un autre appareil (minuscules, 0 pour O)');
  ok(!!(await B.page.$('[data-q="olimp"]')), 'on propose de récupérer la partie');
  await B.page.click('[data-q="olimp"]'); await sleep(400);
  ok(await B.page.evaluate(() => Online.me.rev === 1 && !!document.querySelector('.olmsg:not(.bad)')), 'partie récupérée');
  await B.page.click('[data-q="olpush"]'); await sleep(700);
  await A.page.click('[data-q="olpush"]'); await sleep(700);
  ok(!!(await A.page.$('[data-q="olpushf"]')), 'conflit détecté (la partie a changé ailleurs)');
  await A.page.click('[data-q="olpushf"]'); await sleep(700);
  const db = await (await fetch('http://127.0.0.1:' + port + '/sb/__db')).json();
  ok(db.saves.length === 1 && db.saves[0].rev === 3, 'remplacement forcé (version 3 en ligne)');
  await miss(A); await miss(B);
  ok(!A.errs.length && !B.errs.length, 'aucune erreur de page' + (A.errs.concat(B.errs).length ? ' : ' + A.errs.concat(B.errs).slice(0, 3).join(' / ') : ''));
  await A.ctx.close(); await B.ctx.close();
}

async function classements(br, port) {
  const A = await L.open(br, Q, OPTS);
  await A.page.evaluate(async () => { await Online.register('Alice'); const q = Save.quick.last; q.cat = 'stock'; q.track = 'inter'; Game.startTT('inter', 'stock', 'stock:inter'); });
  const r = await L.sim(A.page, 150, { drawEvery: 0 });
  ok(!r.err && isFinite(r.best), 'contre-la-montre en pilote automatique (meilleur tour ' + (r.best || 0).toFixed(2) + ' s)');
  await sleep(1500);
  const db = await (await fetch('http://127.0.0.1:' + port + '/sb/__db')).json();
  const t = (db.times['tt:stock:inter'] || [])[0];
  ok(t && Math.abs(t.t / 1000 - r.best) < 0.02 && t.g, 'record envoyé avec son fantôme');
  const B = await L.open(br, Q, OPTS);
  await B.page.evaluate(async () => { await Online.register('Bob'); const q = Save.quick.last; q.cat = 'stock'; q.track = 'inter'; Game.showQuick('tt'); });
  await sleep(900);
  const board = await B.page.evaluate(() => { const e = document.querySelector('[data-olb]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
  ok(board.includes('Alice'), 'Bob voit Alice au classement du monde');
  await B.page.click('.olgh'); await sleep(900);
  ok(await B.page.evaluate(() => GhostShare.list().some((g) => g.name === 'Alice') && Save.quick.last.ghost === 2), 'fantôme d\'Alice téléchargé et choisi');
  await A.page.evaluate(() => { const W = Week.state(Game.root.meta); W.m = [2, 0, 1]; W.tt = 0; Game.olWeek(); });
  await sleep(700);
  await B.page.evaluate(() => Game.showQuick('week')); await sleep(900);
  const wk = await B.page.evaluate(() => [...document.querySelectorAll('[data-olb]')].map((e) => e.innerText.replace(/\s+/g, ' ')).join(' | '));
  ok(/Alice/.test(wk), 'médailles de la semaine au classement');
  await miss(A); await miss(B);
  ok(!A.errs.length && !B.errs.length, 'aucune erreur de page' + (A.errs.concat(B.errs).length ? ' : ' + A.errs.concat(B.errs).slice(0, 3).join(' / ') : ''));
  await A.ctx.close(); await B.ctx.close();
}

async function course(br) {
  const A = await L.open(br, Q, OPTS), B = await L.open(br, Q, OPTS), C = await L.open(br, Q, OPTS), all = [A, B, C];
  for (const [X, n] of [[A, 'Alice'], [B, 'Bob'], [C, 'Carl']]) { await X.page.evaluate(async (n) => { await Online.register(n); Game.showQuick('online'); }, n); await autoPilot(X); }
  await A.page.click('[data-q="olnewp"]');
  await A.page.waitForSelector('#olRoomCode', { timeout: 15000 });
  const code = await A.page.textContent('#olRoomCode');
  ok(/^[A-HJ-NP-Z2-9]{6}$/.test(code), 'salon public créé (' + code + ')');
  await C.page.waitForFunction((c) => [...Lobby.list.values()].some((m) => m.c === c), code, { timeout: 15000 }); await sleep(300);
  ok((await C.page.textContent('.olpub')).includes('Alice'), 'le salon apparaît dans la liste des salons publics');
  await B.page.click('[data-q="olquick"]');
  ok(await A.page.waitForFunction(() => NetRoom.list.length === 2, null, { timeout: 30000 }).then(() => true, () => false), 'partie rapide : Bob entre dans le salon public');
  await C.page.click('[data-q^="olpubj:"]');
  ok(await A.page.waitForFunction(() => NetRoom.list.length === 3, null, { timeout: 30000 }).then(() => true, () => false), 'Carl rejoint depuis la liste');
  await B.page.click('.qside [data-q="go"]');
  ok(await A.page.waitForFunction(() => NetRoom.list.some((x) => x.n === 'Bob' && x.r), null, { timeout: 5000 }).then(() => true, () => false), 'Bob est prêt, l\'hôte le voit');
  await A.page.click('[data-q="olrounds:3"]'); await A.page.click('[data-q="olai:3"]');
  ok(await B.page.waitForFunction(() => NetRoom.cfg && NetRoom.cfg.rounds === 3 && NetRoom.cfg.ai === 3, null, { timeout: 5000 }).then(() => true, () => false), 'réglages de l\'hôte reçus par les invités');
  await miss(A); await miss(B); await miss(C);
  const live = async (list) => { for (const X of list) await X.page.waitForFunction(() => NetRace.live, null, { timeout: 15000 }); for (const X of list) await X.page.evaluate(() => { Game.race.laps = 1; }); };          // courses d'un tour pour le banc
  const until = async (list, fn, tick) => { for (let i = 0; i < 240; i++) { await sleep(1000); if (tick) await tick(i); let d = true; for (const X of list) d = d && await X.page.evaluate(fn); if (d) return true; } return false; };
  const fin = (X) => X.page.evaluate(() => JSON.stringify(Game.cars.filter((c) => !c.absent).map((c) => [NetRace.glob(c.idx), c.finished ? c.finishPos : 0]).sort((a, b) => a[0] - b[0])));
  const champ = (X) => X.page.evaluate(() => JSON.stringify(NetRace.champRes && NetRace.champRes.table.map((x) => x.n + ':' + x.p)));
  /* manche 1 : Bob met en pause en pleine course */
  await A.page.click('.qside [data-q="go"]'); await live(all);
  const sync = await A.page.evaluate(() => Game.race.state === 'grid' || Game.race.state === 'countdown');
  ok(sync, 'départ arrêté commun');
  ok(await until(all, () => Game.race.state === 'green'), 'feu vert chez les trois');
  const g0 = await Promise.all(all.map((X) => X.page.evaluate(() => Game.race.greenTime)));
  await sleep(5000);
  {          // marionnettes : la voiture d'Alice vue chez Bob suit la vraie, avec un léger retard (≈ 0,1 s)
    const [a, b] = await Promise.all([A.page.evaluate(() => [Game.player.dist, Math.hypot(Game.player.vx, Game.player.vz)]), B.page.evaluate(() => Game.cars[NetRace.loc(0)].dist)]);
    ok(a[0] > 50 && Math.abs(a[0] - b) < 0.5 * a[1] + 10, 'la voiture d\'Alice chez Bob suit la vraie (écart ' + Math.round(Math.abs(a[0] - b)) + ' m à ' + Math.round(a[1] * 3.6) + ' km/h)');
  }
  const d0 = await B.page.evaluate(() => { Game.setPause(true); return Game.player.dist; });
  await sleep(4000);
  { const r = await B.page.evaluate(() => [Game.runPaused, Game.paused, Game.player.dist]); ok(r[0] && r[1] && r[2] > d0 + 60, 'pause : la course continue, l\'IA conduit (' + Math.round(r[2] - d0) + ' m en 4 s)'); }
  await B.page.evaluate(() => Game.setPause(false));
  ok(g0.every((x) => x > 0), 'départ donné chez tous');
  ok(await until(all, () => NetRace.ended), 'manche 1 terminée chez les trois');
  const f1 = await Promise.all(all.map(fin)), c1 = await Promise.all(all.map(champ));
  ok(f1[0] === f1[1] && f1[1] === f1[2], 'même arrivée chez les trois');
  ok(c1[0] === c1[1] && c1[1] === c1[2] && c1[0] !== 'null', 'mêmes points de championnat chez les trois ' + c1[0]);
  await sleep(600); await miss(A); await miss(B);
  for (const X of all) await X.page.evaluate(() => Game.onAgain());
  await sleep(500);
  ok(await B.page.evaluate(() => !Game.netRun && Save.quick.last.field === 0 && NetRoom.st === 'lobby' && !!document.querySelector('.chtab')), 'retour au salon : classement du championnat, configuration rendue');
  /* manche 2 : Carl s'en va en pleine course */
  await A.page.click('.qside [data-q="go"]'); await live(all);
  ok(await until([A, B], () => NetRace.ended, async (i) => {
    if (i === 8) { await C.page.evaluate(() => Game.showQuick('online')); await sleep(600); ok(await A.page.evaluate(() => { const c = Game.cars[NetRace.loc(2)]; return !c.net && !!c.ctrl; }), 'l\'IA reprend la voiture de Carl'); }
  }), 'manche 2 terminée');
  ok(await C.page.evaluate(() => NetRoom.on && !NetRace.live), 'Carl reste dans le salon');
  for (const X of [A, B]) await X.page.evaluate(() => Game.onAgain());
  await sleep(500);
  ok(await A.page.evaluate(() => NetRoom.champ.r === 2), 'deux manches comptées');
  /* manche 3 : l'hôte disparaît */
  await A.page.click('.qside [data-q="go"]'); await live(all);
  await sleep(8000); await miss(A);
  await A.ctx.close(); A.dead = true;
  ok(await until([B, C], () => Game.race.state === 'finished' && !NetRoom.on), 'sans l\'hôte, la course continue et se termine chez les autres');
  await miss(B); await miss(C);
  await B.page.evaluate(() => Game.onAgain()); await sleep(400);
  ok(await B.page.evaluate(() => !NetRoom.on && !Game.netRun && Save.quick.last.field === 0), 'retour à l\'écran en ligne, configuration rendue');
  const errs = B.errs.concat(C.errs, A.errs);
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  await B.ctx.close(); await C.ctx.close();
}

(async () => {
  const br = await L.browser(), port = await L.server();
  for (const [k, f] of [['pilote', pilote], ['classements', classements], ['course', course]]) {
    if (skip.includes(k)) continue;
    await fetch('http://127.0.0.1:' + port + '/sb/__reset');
    console.log('— ' + k);
    try { await f(br, port); } catch (e) { ok(false, k + ' : ' + (e && e.message ? e.message.split('\n')[0] : e)); }
  }
  if (lang === 'en') {          // les textes déjà anglais repassés par T (messages mis en forme) sont listés mais ne comptent pas ; un texte d'allure française est un échec
    const fr = [...missing].filter((m) => /[éèêàâçùûôîœ]|\b(le|la|les|des|du|une|un|en|et|ton|ta|tes|pas|sur|avec)\b/i.test(m));
    console.log('Textes sans traduction : ' + missing.size + ' (dont ' + fr.length + ' en français)');
    for (const m of missing) console.log((fr.includes(m) ? 'EN FRANÇAIS     ' : 'déjà anglais ?  ') + JSON.stringify(m.slice(0, 120)));
    if (fr.length) fails++;
  }
  console.log(fails ? fails + ' échec(s)' : 'Tout est bon');
  await br.close(); L.close(); process.exit(fails ? 1 : 0);
})();

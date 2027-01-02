#!/usr/bin/env node
'use strict';
/* Banc du jeu en ligne : tout tourne contre le faux serveur (faux-serveur.js : même base que supabase/ovalia-1-en-ligne.sql,
   en mémoire, et un petit serveur de salons au format Supabase Realtime). Rien ne part sur Internet.
   1. comptes : bienvenue au premier lancement (invité), compte créé (code de secours), pseudo pris vu en le tapant, connexion
      sur un autre appareil (mauvais mot de passe refusé, partie récupérée), pseudo changé sur le même compte, conflit entre
      deux appareils, mot de passe changé, déconnexion, code de secours, ancien pilote devenu compte, suppression.
   1b. amis : demande par pseudo, pastille, acceptée, présence, invitation dans un salon, discussion, lien ?room=CODE,
      « X a battu ton temps ».
   2. classements : contre-la-montre en pilote automatique, record envoyé avec son fantôme ; un autre joueur voit le classement
      du monde et télécharge le fantôme ; médailles de la semaine.
   3. course : trois joueurs (trois navigateurs), salon public vu dans la liste, partie rapide, rejoindre depuis la liste,
      réglages de l'hôte reçus, championnat en 3 manches (même arrivée et mêmes points chez tous), pause (la course continue,
      l'IA conduit), un joueur qui part en pleine course (l'IA reprend sa voiture), l'hôte qui disparaît (la course continue
      et se termine chez les autres), retour au salon (la configuration de course rapide est rendue).
   Usage : node tools/harness/en-ligne.js [--skip=comptes,amis,classements,course] [--lang=fr|en]   Code de sortie 1 au premier échec.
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
/* un état attendu : relu jusqu'à ce qu'il soit vrai, 6 s au plus (une attente fixe ne suffit pas sur une machine chargée) */
const soon = async (X, fn) => { const t0 = Date.now(); for (;;) { const v = await X.page.evaluate(fn); if (v || Date.now() - t0 > 30000) return v; await sleep(150); } };
const body = (X) => X.page.evaluate(() => document.querySelector('#qkBody').innerText.replace(/\s+/g, ' '));
const miss = async (X) => { if (lang !== 'en' || X.dead) return; for (const m of await X.page.evaluate(() => [...I18N.missing])) missing.add(m); };
const autoPilot = (X) => X.page.evaluate(() => { const G = Game; G.playerCtrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; });

/* un tour de contre-la-montre envoyé directement, avec un fantôme vraisemblable (un rond de 2,3 km : la base relit les fantômes) */
const sendLap = (X, t) => X.page.evaluate((t) => {
  const n = Math.floor(t / 0.12), R = 2300 / (2 * Math.PI), g = [];
  for (let k = 0; k < n; k++) { const a = 2 * Math.PI * k / n; g.push(Math.round(R * Math.cos(a) * 20), 0, Math.round(R * Math.sin(a) * 20), 0, Math.round(a * 1000), 0); }
  return Online.rpc('ovalia_submit_time', { p_secret: Online.me.s, p_board: 'tt:stock:inter', p_t_ms: Math.round(t * 1000), p_ghost: GhostShare.encode({ cat: 'stock', track: 'inter', t, name: Online.me.name, g }) });
}, t);
const db = async (port) => (await fetch('http://127.0.0.1:' + port + '/sb/__db')).json();
const m2Msg = (X) => X.page.evaluate(() => { const e = document.querySelector('#m2 .olmsg'); return e ? e.textContent : ''; });

async function comptes(br, port) {
  /* premier lancement : bienvenue, puis invité */
  const W = await L.open(br, Q, { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, lang: lang === 'en' ? 2 : 1 } }) }, viewport: OPTS.viewport, locale: OPTS.locale });
  await sleep(600);
  ok(await soon(W, () => Game.m2Open && Game.m2Scr === 'welcome' && !Game.storyOpen), 'premier lancement : écran de bienvenue (le tutoriel attend)');
  await W.page.fill('#m2Guest', 'Invitée Zoé'); await W.page.click('[data-m="guest"]'); await sleep(300);
  ok(await soon(W, () => Online.guest && Online.guest.name === 'Invitée Zoé' && !Online.me && Game.titleOpen && Game.storyOpen), 'jouer en invité : pseudo gardé, accueil, puis le tutoriel proposé');
  ok(await soon(W, () => document.querySelector('#tTop').textContent.includes('Invitée Zoé')), 'le pseudo d\'invité est en haut de l\'accueil');
  await miss(W); ok(!W.errs.length, 'aucune erreur (bienvenue)' + (W.errs.length ? ' : ' + W.errs.slice(0, 2).join(' / ') : '')); await W.ctx.close();
  /* créer un compte */
  const A = await L.open(br, Q, OPTS);
  await A.page.evaluate(() => Game.showM2('signup')); await sleep(150);
  await A.page.fill('#m2Name', 'Ana Pilote'); await A.page.fill('#m2Pass', 'abc'); await A.page.click('[data-m="create"]'); await sleep(200);
  ok(await soon(A, () => !Online.me) && /6/.test(await m2Msg(A)), 'mot de passe trop court refusé');
  await A.page.click('[data-m="eye:m2Pass"]'); ok(await soon(A, () => document.getElementById('m2Pass').type === 'text'), 'œil : le mot de passe se montre (un seul champ, plus de confirmation)'); await A.page.fill('#m2Pass', 'motdepasse'); ok(await A.page.evaluate(() => { const k = document.getElementById('m2Keep'), avant = k.checked; k.checked = true; return !avant; }), 'garder la partie en ligne : jamais coché d\'avance'); await A.page.press('#m2Pass', 'Enter'); await sleep(900);
  const resc = await A.page.evaluate(() => { const e = document.querySelector('#m2Resc'); return e ? e.textContent : ''; });
  ok(/^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$/.test(resc), 'compte créé (touche Entrée), code de secours montré (' + resc.length + ' caractères)');
  ok(await soon(A, () => Online.me && Online.me.acc === 1 && Online.me.rev === 1 && Online.me.auto === 1), 'la partie de l\'appareil est dans le compte, envoi automatique');
  { const pl = (await db(port)).players.find((x) => x.name === 'Ana Pilote'); ok(pl && /^[0-9a-f]{64}$/.test(pl.pass || ''), 'mot de passe gardé en empreinte seulement'); }
  await A.page.click('[data-m="noted"]'); await sleep(300);
  ok(await soon(A, () => Game.m2Scr === 'account' && !!document.querySelector('[data-m="logout"]')), '« C\'est noté » : Mon compte');
  /* autre appareil : pseudo pris, mauvais mot de passe, connexion, partie récupérée */
  const B = await L.open(br, Q, OPTS);
  await B.page.evaluate(() => Game.showM2('signup')); await B.page.fill('#m2Name', 'ana pilote'); await sleep(900);
  ok(await soon(B, () => /pris|taken/.test(document.querySelector('#m2NameH').textContent)), 'pseudo déjà pris, vu en le tapant');
  await B.page.evaluate(() => Game.showM2('login'));
  await B.page.fill('#m2LName', 'ANA PILOTE'); await B.page.fill('#m2LPass', 'mauvais!'); await B.page.click('[data-m="login"]'); await sleep(500);
  ok(await soon(B, () => !Online.me) && (await m2Msg(B)).length > 5, 'mauvais mot de passe refusé');
  await B.page.fill('#m2LPass', 'motdepasse'); await B.page.press('#m2LPass', 'Enter'); await sleep(900);
  ok(await soon(B, () => !!document.querySelector('[data-m="pull"]')), 'connecté (pseudo sans majuscules) : on propose la partie en ligne');
  await B.page.click('[data-m="pull"]'); await sleep(500);
  const ids = await Promise.all([A, B].map((X) => X.page.evaluate(() => [Online.me.id, Online.me.s, Online.me.rev, Game.m2Scr])));
  ok(ids[0][0] === ids[1][0] && ids[0][1] !== ids[1][1] && ids[1][2] === 1 && ids[1][3] === 'account', 'même compte, un jeton par appareil, partie récupérée');
  /* pseudo changé depuis le 2e appareil : le même compte (pas un nouveau pilote) */
  await B.page.click('[data-m="ask:name"]'); await B.page.fill('#m2NName', 'Ana P'); await B.page.press('#m2NName', 'Enter'); await sleep(600);
  { const d = await db(port); ok(d.players.length === 1 && d.players[0].name === 'Ana P', 'pseudo changé depuis l\'autre appareil, sur le même compte'); }
  /* conflit entre les deux appareils */
  await B.page.click('[data-m="sync"]'); await sleep(600);
  await A.page.click('[data-m="sync"]'); await sleep(600);
  ok(await soon(A, () => !!document.querySelector('[data-m="pushf"]')), 'conflit détecté (la partie a changé ailleurs)');
  await A.page.click('[data-m="pushf"]'); await sleep(600);
  ok((await db(port)).saves[0].rev === 3, 'remplacement forcé (version 3 en ligne)');
  /* mot de passe changé, nouveau code de secours */
  await A.page.click('[data-m="ask:pass"]'); await A.page.fill('#m2Old', 'motdepasse'); await A.page.fill('#m2New', 'nouveau123'); await A.page.click('[data-m="pset"]'); await sleep(600);
  ok(!(await A.page.evaluate(() => document.querySelector('#m2 .olmsg.bad'))), 'mot de passe changé');
  /* déconnexion : le pseudo reste comme invité ; les autres appareils ont été déconnectés par le nouveau mot de passe */
  await A.page.click('[data-m="logout"]'); await sleep(600);
  ok(await soon(A, () => !Online.me && Online.guest && Online.guest.name === 'Ana Pilote'), 'déconnecté : le pseudo reste en invité');
  ok(await B.page.evaluate(async () => { try { await Online.rpc('ovalia_me', { p_secret: Online.me.s }); return false; } catch (e) { return true; } }), 'mot de passe changé : les autres appareils sont déconnectés');
  /* mot de passe oublié : le code de secours (minuscules, sans tirets) */
  const C = await L.open(br, Q, OPTS);
  await C.page.evaluate(() => Game.showM2('login')); await C.page.click('[data-m="go:rescue"]'); await sleep(150);
  await C.page.fill('#m2RName', 'Ana P'); await C.page.fill('#m2RCode', resc.toLowerCase().replace(/-/g, '')); await C.page.fill('#m2RPass', 'troisieme3');
  await C.page.click('[data-m="rgo"]'); await soon(C, () => !!document.querySelector('#m2Resc'));
  const resc2 = await C.page.evaluate(() => { const e = document.querySelector('#m2Resc'); return e ? e.textContent : ''; });
  ok(resc2 && resc2 !== resc && await C.page.evaluate(() => Online.me && Online.me.acc === 1), 'compte rendu par le code de secours, nouveau code montré');
  await C.page.click('[data-m="noted"]'); await sleep(800);
  ok(await soon(C, () => !!document.querySelector('[data-m="keep"]')), 'puis la partie en ligne proposée');
  await C.page.click('[data-m="keep"]'); await sleep(700);
  /* l'ancien pilote (code personnel) devient un compte */
  const D = await L.open(br, Q, OPTS);
  const old = await D.page.evaluate(async () => { await Online.register('Vieux Loup'); return Online.fmtCode(Online.me.s); });
  const E = await L.open(br, Q, OPTS);
  await E.page.evaluate(() => Game.showM2('login')); await E.page.fill('#m2Code', old.toLowerCase()); await E.page.click('[data-m="code"]'); await sleep(800);
  ok(await soon(E, () => Online.me && Online.me.name === 'Vieux Loup' && !Online.me.acc && Game.m2Scr === 'account'), 'ancien pilote retrouvé avec son code personnel');
  await E.page.click('[data-m="go:signup"]'); await sleep(150);
  ok(await soon(E, () => document.querySelector('#m2Name').value === 'Vieux Loup'), 'ajouter un mot de passe : pseudo déjà rempli');
  await E.page.fill('#m2Pass', 'loupgarou3'); await E.page.click('[data-m="create"]'); await sleep(800);
  { const d = await db(port); ok(d.players.length === 2 && await E.page.evaluate(() => Online.me.acc === 1), 'l\'ancien pilote est devenu un compte (pas de nouveau pilote)'); }
  /* supprimer le compte : mot de passe demandé */
  await E.page.click('[data-m="noted"]'); await sleep(200);
  await E.page.click('[data-m="ask:del"]'); await E.page.fill('#m2DP', 'pasleBon'); await E.page.click('[data-m="del"]'); await sleep(500);
  ok(await soon(E, () => !!Online.me) && (await m2Msg(E)).length > 3, 'suppression refusée sans le bon mot de passe');
  await E.page.fill('#m2DP', 'loupgarou3'); await E.page.click('[data-m="del"]'); await sleep(600);
  ok(await soon(E, () => !Online.me) && (await db(port)).players.length === 1, 'compte supprimé');
  const all = [A, B, C, D, E];
  for (const X of all) await miss(X);
  const errs = [].concat(...all.map((X) => X.errs)).filter((e) => !/400 \(Bad Request\)/.test(e));          // refus voulu : session fermée par le nouveau mot de passe
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  for (const X of all) await X.ctx.close();
}

async function amis(br, port) {
  const A = await L.open(br, Q, OPTS), B = await L.open(br, Q, OPTS);
  await A.page.evaluate(async () => { await Online.signup('Alice', 'motdepasse'); Game.showTitle(); });
  await B.page.evaluate(async () => { await Online.signup('Bob', 'motdepasse'); Game.showTitle(); });
  /* demande d'ami par pseudo, acceptée */
  await B.page.click('#hbFriends'); await sleep(400);
  await B.page.fill('#m2Add', 'alice'); await B.page.press('#m2Add', 'Enter'); await sleep(600);
  ok(/Alice/.test(await m2Msg(B)), 'demande d\'ami envoyée');
  await A.page.evaluate(() => Social.ping(true)); await sleep(400);
  ok(await soon(A, () => { const b = document.querySelector('#hbMail .hbn'); return b && b.textContent === '1'; }), 'pastille des messages à l\'accueil');
  await A.page.click('#hbMail'); await sleep(600);
  ok(/Bob/.test(await A.page.evaluate(() => document.querySelector('.m2box').innerText)), 'le message de la demande est là');
  await A.page.click('[data-m^="yes:"]'); await sleep(700);
  await B.page.evaluate(() => Social.ping(true)); await sleep(300); await A.page.evaluate(() => Social.ping(true));          // la liste ouverte se relit à chaque nouvelle du serveur
  ok(await soon(A, () => Social.friends.some((f) => f.n === 'Bob' && f.k === 'ok' && f.on)), 'amis : Bob est en ligne chez Alice');
  /* Alice ouvre son salon et invite Bob */
  await A.page.evaluate(() => Game.showTitle()); await A.page.click('#tMulti'); await sleep(300);
  await A.page.click('[data-m="mfriends"]'); await A.page.waitForFunction(() => NetRoom.on && NetRoom.cfg, null, { timeout: 15000 });
  const code = await A.page.evaluate(() => NetRoom.code);
  await A.page.click('[data-m="rinv"]'); await sleep(700);
  await A.page.click('[data-m^="rinvf:"]'); await sleep(600);
  ok(/Invitation|Invite/.test(await m2Msg(A)), 'invitation envoyée depuis le salon');
  await B.page.evaluate(() => { Game.m2Leave(); Social.ping(true); }); await sleep(600);
  ok(await soon(B, () => { const b = document.querySelector('#invBar'); return b && b.classList.contains('on') && /Alice/.test(b.textContent); }), 'Bob voit l\'invitation à l\'écran');
  await B.page.click('#invBar [data-inv="go"]');
  ok(await A.page.waitForFunction(() => NetRoom.list.length === 2, null, { timeout: 20000 }).then(() => true, () => false), 'Bob rejoint le salon depuis l\'invitation');
  /* présence : la liste d'amis montre le salon */
  await A.page.evaluate(() => Social.ping(true)); await sleep(300);
  await B.page.evaluate(() => Social.loadFriends(Game)); await sleep(400);
  ok(await B.page.evaluate((c) => Social.friends.some((f) => f.n === 'Alice' && f.s === 'room' && f.room === c), code), 'présence : Alice est dans son salon');
  /* discussion : messages tout faits, texte libre (salon privé), relayés par l'hôte */
  await B.page.click('[data-m="rq:gg"]'); await sleep(700);
  await B.page.fill('#m2Chat', 'Salut <b>toi</b>'); await B.page.press('#m2Chat', 'Enter'); await sleep(600);
  ok(await soon(A, () => { const t = document.querySelector('.m2cl').innerHTML; return NetRoom.chat.filter((m) => m.n === 'Bob').length === 2 && t.includes('&lt;b&gt;toi'); }), 'discussion reçue par l\'hôte (texte échappé)');
  await A.page.click('[data-m="rpub:1"]'); await sleep(500);
  ok(await soon(B, () => NetRoom.pub && !document.querySelector('#m2Chat')), 'salon public : messages tout faits seulement');
  /* lien ?room=CODE */
  const C = await L.open(br, Q + '&room=' + code, OPTS);
  ok(await A.page.waitForFunction(() => NetRoom.list.length === 3, null, { timeout: 20000 }).then(() => true, () => false), 'un lien ?room=CODE fait entrer dans le salon');
  /* « X a battu ton temps » */
  await sendLap(A, 41); await sendLap(B, 40);
  await A.page.evaluate(() => Game.showM2('friends')); await sleep(700);
  ok(/Bob/.test(await A.page.evaluate(() => [...document.querySelectorAll('.m2msg')].map((e) => e.innerText).join(' | '))) && !!(await A.page.$('[data-m^="ghost:"]')), 'message : Bob a battu ton temps (avec son fantôme)');
  for (const X of [A, B, C]) await miss(X);
  const errs = A.errs.concat(B.errs, C.errs);
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  for (const X of [A, B, C]) await X.ctx.close();
}

async function classements(br, port) {
  const A = await L.open(br, Q, Object.assign({ init: L.CLOCK }, OPTS));
  await A.page.evaluate(async () => { await Online.register('Alice'); const q = Save.quick.last; q.cat = 'stock'; q.track = 'inter'; Game.startTT('inter', 'stock', 'stock:inter'); });
  const r = await L.sim(A.page, 150, { drawEvery: 0 });
  ok(!r.err && isFinite(r.best), 'contre-la-montre en pilote automatique (meilleur tour ' + (r.best || 0).toFixed(2) + ' s)');
  await sleep(1500);
  const db = await (await fetch('http://127.0.0.1:' + port + '/sb/__db')).json();
  const t = (db.times['tt:stock:inter'] || [])[0];
  ok(t && Math.abs(t.t / 1000 - r.best) < 0.02 && t.g, 'record envoyé avec son fantôme');
  const modeKey = Object.keys(db.times).find((k) => /^tt:stock:inter:m[0-2]$/.test(k));
  ok(!!modeKey && (db.times[modeKey] || []).length === 1, 'classement par mode de conduite alimenté aussi (' + (modeKey || 'aucun tableau :m') + ', ovalia-6)');
  const B = await L.open(br, Q, OPTS);
  await B.page.evaluate(async () => { await Online.register('Bob'); const q = Save.quick.last; q.cat = 'stock'; q.track = 'inter'; Game.showQuick('tt'); Game.quickAct('view:opt'); });
  await sleep(900);
  const board = await B.page.evaluate(() => { const e = document.querySelector('[data-olb]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
  ok(board.includes('Alice'), 'Bob voit Alice au classement du monde');
  await B.page.click('.olgh'); await sleep(900);
  ok(await soon(B, () => GhostShare.list().some((g) => g.name === 'Alice') && Save.quick.last.ghost === 2), 'fantôme d\'Alice téléchargé et choisi');
  await A.page.evaluate(() => { const W = Week.state(Game.root.meta); const c = Week.make(W.w).list[0]; let tt = 600; while (tt > 6 && ttMedal(tt, c.track, c.cat) < 2) tt -= 0.5; W.m = [2, 0, 0]; W.tt = tt; W.proof = [{ m: 2, kind: 'tt', tt, cat: c.cat, track: c.track }, null, null]; Game.olWeek(); });          // une médaille part avec sa preuve, sinon elle reste locale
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
  ok(await soon(A, () => Game.m2Open && Game.m2Scr === 'multi'), 'l\'ancien onglet « En ligne » ouvre le menu Multijoueur');
  await A.page.click('[data-m="go:pubs"]'); await sleep(200); await A.page.click('[data-m="pnew"]');
  await A.page.waitForSelector('.m2rc b', { timeout: 15000 });
  const code = await A.page.textContent('.m2rc b');
  ok(/^[A-HJ-NP-Z2-9]{8}$/.test(code), 'salon public créé, code de 8 caractères (' + code + ')');
  await C.page.click('[data-m="go:pubs"]');
  await C.page.waitForFunction((c) => [...Lobby.list.values()].some((m) => m.c === c), code, { timeout: 15000 }); await sleep(300);
  ok((await C.page.textContent('.m2pubs')).includes('Alice'), 'le salon apparaît dans la liste des salons publics');
  await B.page.click('[data-m="mquick"]');
  ok(await A.page.waitForFunction(() => NetRoom.list.length === 2, null, { timeout: 30000 }).then(() => true, () => false), 'partie rapide : Bob entre dans le salon public');
  await C.page.click('[data-m^="pjoin:"]');
  ok(await A.page.waitForFunction(() => NetRoom.list.length === 3, null, { timeout: 30000 }).then(() => true, () => false), 'Carl rejoint depuis la liste');
  await B.page.click('[data-m="rgo"]');
  ok(await A.page.waitForFunction(() => NetRoom.list.some((x) => x.n === 'Bob' && x.r), null, { timeout: 5000 }).then(() => true, () => false), 'Bob est prêt, l\'hôte le voit');
  await A.page.click('[data-m="redit"]'); await sleep(150); await A.page.click('[data-m="erounds:3"]'); await A.page.click('[data-m="eai:3"]');
  ok(await soon(B, () => NetRoom.cfg.rounds === 1), '« Modifier la course » : rien ne change avant de valider');
  await A.page.click('[data-m="eok"]');
  ok(await B.page.waitForFunction(() => NetRoom.cfg && NetRoom.cfg.rounds === 3 && NetRoom.cfg.ai === 3 && !NetRoom.ready, null, { timeout: 5000 }).then(() => true, () => false), 'réglages de l\'hôte reçus par les invités (Bob doit se redire prêt)');
  await B.page.click('[data-m="rgo"]');
  await miss(A); await miss(B); await miss(C);
  const live = async (list) => { for (const X of list) await X.page.waitForFunction(() => NetRace.live, null, { timeout: 15000 }); for (const X of list) await X.page.evaluate(() => { Game.race.laps = 1; }); };          // courses d'un tour pour le banc
  const until = async (list, fn, tick) => { for (let i = 0; i < 240; i++) { await sleep(1000); if (tick) await tick(i); let d = true; for (const X of list) d = d && await X.page.evaluate(fn); if (d) return true; } return false; };
  const fin = (X) => X.page.evaluate(() => JSON.stringify(Game.cars.filter((c) => !c.absent).map((c) => [NetRace.glob(c.idx), c.finished ? c.finishPos : 0]).sort((a, b) => a[0] - b[0])));
  const champ = (X) => X.page.evaluate(() => JSON.stringify(NetRace.champRes && NetRace.champRes.table.map((x) => x.n + ':' + x.p)));
  /* manche 1 : Bob met en pause en pleine course */
  await A.page.click('[data-m="rgo"]'); await live(all);
  const sync = await A.page.evaluate(() => Game.race.state === 'grid' || Game.race.state === 'countdown');
  ok(sync, 'départ arrêté commun');
  ok(await until(all, () => Game.race.state === 'green'), 'feu vert chez les trois');
  const g0 = await Promise.all(all.map((X) => X.page.evaluate(() => Game.race.greenTime)));
  await sleep(5000); await soon(A, () => Game.player.dist > 60);          // machine chargée : 5 s ne suffisent pas toujours à s'élancer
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
  ok(await soon(B, () => document.querySelector('#againTxt').textContent === T('REVANCHE ?')) && await A.page.evaluate(() => document.querySelector('#againTxt').textContent === T('REVANCHE')), 'résultats : REVANCHE pour l\'hôte, REVANCHE ? pour les autres');
  for (const X of [B, C]) await X.page.evaluate(() => Game.onAgain());
  await sleep(500);
  { const v = await B.page.evaluate(() => [!Game.netRun, Save.quick.last.field === 0, NetRoom.st === 'lobby', NetRoom.ready, Game.m2Scr === 'room', !!document.querySelector('.chtab')]);
    ok(v.every(Boolean), 'revanche ? : retour au salon, prêt, classement du championnat, configuration rendue' + (v.every(Boolean) ? '' : ' ' + JSON.stringify(v))); }
  ok(await A.page.waitForFunction(() => NetRoom.chat.some((m) => m.q === 'rem'), null, { timeout: 3000 }).then(() => true, () => false), 'l\'hôte voit « Revanche ? » dans la discussion');
  /* manche 2 : l'hôte relance d'un bouton (revanche) ; Carl s'en va en pleine course */
  await A.page.evaluate(() => Game.onAgain()); await live(all);
  ok(await until([A, B], () => NetRace.ended, async (i) => {
    if (i === 8) { await C.page.evaluate(() => Game.showQuick('online')); await sleep(600); ok(await soon(A, () => { const c = Game.cars[NetRace.loc(2)]; return !c.net && !!c.ctrl; }), 'l\'IA reprend la voiture de Carl'); }
  }), 'manche 2 terminée');
  ok(await soon(C, () => NetRoom.on && !NetRace.live), 'Carl reste dans le salon');
  await B.page.evaluate(() => Game.onAgain()); await sleep(300);
  ok(await soon(A, () => NetRoom.champ.r === 2), 'deux manches comptées');
  /* manche 3 : l'hôte disparaît */
  await A.page.evaluate(() => Game.onAgain()); await live(all);
  await sleep(8000); await miss(A);
  /* réseau coupé 3 s chez Bob : l'IA conduit les voitures muettes (elles restaient figées), puis chacun reprend la sienne */
  await soon(B, () => Game.race.state === 'green');
  await B.page.evaluate(() => { const H = NetRoom.hostPeer._h, f = H.get('state'); window.__coupe = true; H.set('state', [(b) => { if (!window.__coupe) for (const g of f) g(b); }]); });
  const roule = () => { const L = Game.cars.filter((c) => c !== Game.player && !c.absent && !c.gone && !c.out && !c.finished); return L.length > 0 && L.every((c) => !c.net && c.ctrl) && L.every((c) => Math.hypot(c.vx, c.vz) > 3 || c.hold); };
  ok(await soon(B, roule), 'réseau coupé : l\'IA conduit les voitures dont on n\'a plus de nouvelles');
  await B.page.evaluate(() => { window.__coupe = false; });
  ok(await soon(B, () => Game.cars.filter((c) => c !== Game.player && !c.absent && !c.gone).every((c) => c.net === 1 && !c.ctrl)), 'réseau revenu : chaque voiture suit de nouveau son pilote');
  await A.ctx.close(); A.dead = true; const mort = Date.now();
  ok(await soon(B, roule) && await B.page.evaluate(() => NetRoom.on), 'hôte disparu : ses voitures roulent encore, sans attendre que la liaison soit déclarée perdue (' + ((Date.now() - mort) / 1000).toFixed(1) + ' s)');
  ok(await until([B, C], () => Game.race.state === 'finished' && !NetRoom.on), 'sans l\'hôte, la course continue et se termine chez les autres');
  await miss(B); await miss(C);
  await B.page.evaluate(() => Game.onAgain()); await sleep(400);
  ok(await soon(B, () => !NetRoom.on && !Game.netRun && Save.quick.last.field === 0 && Game.m2Scr === 'multi'), 'retour au menu Multijoueur, configuration rendue');
  const errs = B.errs.concat(C.errs, A.errs);
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  await B.ctx.close(); await C.ctx.close();
}

(async () => {
  const br = await L.browser(), port = await L.server();
  for (const [k, f] of [['comptes', comptes], ['amis', amis], ['classements', classements], ['course', course]]) {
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

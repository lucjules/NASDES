'use strict';
/* Banc « synchro » : le multijoueur se tient à jour et part ensemble.
   A. salons publics en direct : la présence du serveur est volontairement en retard pendant toute la partie A (des joueurs ont vu une minute) : les annonces directes doivent suffire ;
      un salon qui s'ouvre, passe en privé, se remplit ou disparaît doit apparaître chez celui qui regarde la liste en 2,5 s,
      sans bouton ; la liste s'éteint 30 s après avoir quitté l'écran.
   B. départ commun : un hôte, un invité normal et un invité lent (processeur bridé ×4, 6 s de chargement en plus, grande fenêtre) ;
      les feux s'éteignent au même instant chez tous (heure du mur), et 15 s plus tard le temps de course de chacun suit toujours
      le temps réel (une machine qui rame ne roule plus au ralenti).
   C. joueurs pas prêts au lancement : l'un sort d'une autre course et a un menu ouvert, l'autre a l'onglet caché ; mêmes feux, même temps
      de course ; pas de « prêt » pendant une course ; un joueur qui n'arrive qu'après le feu vert a le chrono des autres.
   Usage : node tools/harness/synchro.js [--skip=A,B,C]   Code de sortie 1 au premier échec. */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const skip = arg('skip', '').split(',');
const SAVE = JSON.stringify({ v: 3, opt: { quality: 0, qv: 3, lang: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } });
const OPTS = { storage: { 'ovalia.save.v3': SAVE }, viewport: { width: 480, height: 270 } };
const Q = 'online=local&fixedres=1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };
const waitF = (X, fn, a, ms) => X.page.waitForFunction(fn, a, { timeout: ms || 20000, polling: 50 }).then(() => true, () => false);
const autoPilot = (X) => X.page.evaluate(() => { const G = Game; G.playerCtrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; });
const lag = (port, ms) => fetch('http://127.0.0.1:' + port + '/sb/__lag?pres=' + ms);
/* temps écoulé jusqu'à ce que fn soit vraie chez X (s), ou -1 */
const within = async (X, fn, a, ms) => { const t0 = Date.now(); return (await waitF(X, fn, a, ms)) ? (Date.now() - t0) / 1000 : -1; };
const s1 = (t) => t < 0 ? 'jamais' : t.toFixed(1) + ' s';

async function lobby(br, port) {
  console.log('— A. salons publics en direct (présence du serveur en retard)');
  await lag(port, 600000);          /* 60 s avant : sur une machine lente, la présence arrivait avant la fin et gardait le salon d'un hôte disparu */
  const A = await L.open(br, Q, OPTS), B = await L.open(br, Q, OPTS), C = await L.open(br, Q, OPTS);
  for (const [X, n] of [[A, 'Alice'], [B, 'Bob'], [C, 'Carl']]) await X.page.evaluate(async (n) => { await Online.register(n); }, n);
  await A.page.evaluate(() => Game.showM2('pubs'));
  ok(await waitF(A, () => !!Lobby.watch), 'Alice regarde la liste des salons publics');
  await B.page.evaluate(() => NetRoom.create(true));
  await waitF(B, () => NetRoom.on && !!NetRoom.code);
  const code = await B.page.evaluate(() => NetRoom.code);
  let t = await within(A, (c) => Lobby.rooms().some((m) => m.c === c), code, 8000);
  ok(t >= 0 && t < 2.5, 'le salon public de Bob apparaît seul chez Alice : ' + s1(t));
  ok(await waitF(A, () => /Bob/.test((document.querySelector('.m2pubs') || {}).textContent || ''), null, 2000), '… et s\'affiche à l\'écran sans toucher à rien');
  await C.page.evaluate((c) => NetRoom.join(c), code);
  t = await within(A, (c) => Lobby.rooms().some((m) => m.c === c && m.p === 2), code, 8000);
  ok(t >= 0 && t < 2.5, 'Carl entre : « 2/8 » chez Alice en ' + s1(t));
  await B.page.evaluate(() => { NetRoom.pub = false; Lobby.unannounce(); NetRoom.sendRoom(); });
  t = await within(A, (c) => !Lobby.rooms().some((m) => m.c === c), code, 8000);
  ok(t >= 0 && t < 2.5, 'Bob repasse en privé : retiré de la liste en ' + s1(t));
  await B.page.evaluate(() => { NetRoom.pub = true; Lobby.announce(); NetRoom.sendRoom(); });
  t = await within(A, (c) => Lobby.rooms().some((m) => m.c === c), code, 8000);
  ok(t >= 0 && t < 2.5, 'Bob repasse en public : revenu en ' + s1(t));
  const D = await L.open(br, Q, OPTS); await D.page.evaluate(async () => { await Online.register('Dana'); Game.showM2('multi'); });
  t = await within(D, (c) => Lobby.rooms().some((m) => m.c === c), code, 8000);
  ok(t >= 0 && t < 2.5, 'Dana ouvre le menu Multijoueur après coup : le salon est là en ' + s1(t));
  ok(await waitF(D, () => /1 salon ouvert/.test((document.querySelector('#m2Scr') || {}).textContent || ''), null, 2000), '… et le menu affiche « 1 salon ouvert »');
  await B.ctx.close();          // l'hôte disparaît d'un coup (onglet fermé) : plus d'annonce
  t = await within(A, (c) => !Lobby.rooms().some((m) => m.c === c), code, 25000);
  ok(t >= 0 && t < 20, 'hôte disparu sans prévenir : salon retiré en ' + s1(t));
  await A.page.evaluate(() => { Game.hideM2(); Game.showTitle(); });
  t = await within(A, () => !Lobby.watch, null, 40000);
  ok(t >= 25 && t < 36, 'Alice a quitté la liste : elle cesse d\'écouter ' + s1(t) + ' plus tard');
  await lag(port, 0);
  for (const X of [A, C, D]) await X.ctx.close();
}

/* relevé, à chaque image, juste avant le dessin (sans carte graphique, un dessin peut durer plus d'une seconde) : heure du mur au feu vert
   (corrigée du dépassement : le décompte suit l'horloge), puis plus grand écart entre le chrono et cette heure. On regarde sans toucher aux
   fonctions du jeu : en remplacer une serait vu (à raison) comme une triche par le gardien permanent. */
const spy = (X) => X.page.evaluate(() => {
  window._gw = 0; window._gap = 0; window._n = 0; window._long = 0; let last = -1, p0 = 0;
  Game.scene.onBeforeRender = () => {
    const R = Game.race; if (!NetRace.live || R.state !== 'green' || Game.time === last) return; last = Game.time;
    if (!window._gw) { window._gw = Date.now() - Math.max(0, R.t - R.goTime) * 1000; window._gp = performance.now(); return; }
    const p1 = performance.now(); if (p0) window._long = Math.max(window._long, (p1 - p0) / 1000); p0 = p1;          // la plus longue image
    window._n++; window._fps = 1000 * window._n / Math.max(1, performance.now() - window._gp);
    const e = (Game.time - R.greenTime) - (Date.now() - window._gw) / 1000; if (Math.abs(e) > Math.abs(window._gap)) window._gap = e;
  };
});
async function depart(br) {
  console.log('— B. départ commun : un invité lent (processeur ×4, 6 s de chargement en plus)');
  const A = await L.open(br, Q, OPTS), B = await L.open(br, Q, OPTS), C = await L.open(br, Q, Object.assign({}, OPTS, { viewport: { width: 1280, height: 720 } }));
  await A.page.evaluate(async () => { await Online.register('Alice'); Object.assign(Save.quick.last, { cat: 'gt', track: 'road' }); await NetRoom.create(false); });
  await waitF(A, () => NetRoom.on && !!NetRoom.code);
  const code = await A.page.evaluate(() => NetRoom.code);
  for (const [X, n] of [[B, 'Bob'], [C, 'Carl']]) await X.page.evaluate(async ([n, c]) => { await Online.register(n); await NetRoom.join(c); }, [n, code]);
  ok(await waitF(A, () => NetRoom.list.length === 3, null, 30000), 'salon à trois');
  await C.page.evaluate(() => { const b = NetRace.begin; NetRace.begin = function () { const t = performance.now(); while (performance.now() - t < 6000) { /* téléphone lent qui construit la piste */ } return b.apply(this, arguments); }; });
  const cdp = await C.ctx.newCDPSession(C.page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (const X of [A, B, C]) { await autoPilot(X); await spy(X); }
  await sleep(2500);          // le temps de quelques mesures d'horloge
  const off = await C.page.evaluate(() => typeof NetClock === "undefined" ? [0, -1] : [NetClock.n, NetClock.S.length ? Math.min(...NetClock.S.map((x) => x.rtt)) * 1000 : -1]);
  ok(off[0] > 0, 'horloge commune mesurée chez Carl (' + off[0] + ' mesures, meilleur aller-retour ' + Math.round(off[1]) + ' ms)');
  /* qui l'hôte attend, relevé dès le lancement : sur une machine lente, le temps de demander à Carl s'il est prêt, il l'était déjà */
  await A.page.evaluate(() => { window._wait = []; setInterval(() => { if (NetRace.live) for (const n of NetRace.waitingFor()) if (!window._wait.includes(n)) window._wait.push(n); }, 50); });
  await A.page.evaluate(() => NetRace.hostStart(Game));
  for (const X of [A, B, C]) await waitF(X, () => NetRace.live, null, 30000);
  let all = true; for (const X of [A, B, C]) all = (await waitF(X, () => !!window._gw, null, 90000)) && all;
  ok(all, 'feu vert chez les trois');
  const w = await A.page.evaluate(() => window._wait);
  ok(w.includes('Carl'), 'l\'hôte attend Carl qui charge encore (' + w.join(', ') + ')');
  const g = []; for (const X of [A, B, C]) g.push(await X.page.evaluate(() => window._gw));
  const dB = Math.abs(g[1] - g[0]), dC = Math.abs(g[2] - g[0]);
  await sleep(15000);
  const fps = []; for (const X of [A, B, C]) fps.push(await X.page.evaluate(() => window._fps || 0));
  const tol = Math.max(120, 1500 / Math.max(1, Math.min(fps[0], fps[1])));          // une image et demie, si la machine est lente
  ok(dB < tol, 'Bob part en même temps que l\'hôte (écart ' + Math.round(dB) + ' ms)');
  ok(dC < Math.max(250, tol), 'Carl, lent, part en même temps que l\'hôte (écart ' + Math.round(dC) + ' ms)');
  const d = []; for (const X of [A, B, C]) d.push(await X.page.evaluate(() => (window._n > 3 ? [window._gap, window._long] : [99, 0])));
  ok(await A.page.evaluate(() => NetRoom.list.length === 3 && !Game.cars.some((c) => c.dsq)), 'personne n\'est exclu à tort par l\'anti-triche');
  /* 0,5 s que le jeu garde à rattraper, plus la durée d'une image (le chrono n'avance qu'une fois par image) */
  ok(d.every((x) => Math.abs(x[0]) < Math.max(0.8, 0.5 + x[1])), 'pendant 15 s, le chrono suit le temps réel chez tous, même à moins d\'une image par seconde (plus grands écarts ' + d.map((x) => x[0].toFixed(2) + ' s, image la plus longue ' + x[1].toFixed(2) + ' s').join(' ; ') + ')');
  console.log('        (images par seconde : ' + fps.map((x) => x.toFixed(1)).join(', ') + ')');
  const errs = [A, B, C].flatMap((X) => X.errs);
  ok(!errs.length, 'aucune erreur dans les pages' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  for (const X of [A, B, C]) await X.ctx.close();
}

/* onglet caché : un navigateur sans écran ne cache jamais ses pages ; on fait ce que fait un vrai navigateur (plus aucune image, document.hidden) */
const HIDE = `(() => { const raf = window.requestAnimationFrame.bind(window), q = []; let hid = false;
  window.requestAnimationFrame = (f) => (hid ? q.push(f) : raf((t) => (hid ? q.push(f) : f(t))));
  Object.defineProperty(document, 'hidden', { get: () => hid }); Object.defineProperty(document, 'visibilityState', { get: () => (hid ? 'hidden' : 'visible') });
  window.__cache = (h) => { hid = h; document.dispatchEvent(new Event('visibilitychange')); if (!h) for (const f of q.splice(0)) raf(f); }; })();`;
/* le chrono de X arrive-t-il sur le temps écoulé depuis le feu vert de l'hôte (g0, heure du mur) ? Relu jusqu'à 40 s : une seule image peut durer
   plusieurs secondes sans carte graphique, et le chrono n'avance qu'à la suivante. Un chrono parti en retard, lui, ne se recale jamais.
   Tolérance d'une seconde : le jeu garde jusqu'à 0,5 s à rattraper, plus une image. */
const late = (g0) => (Game.time - Game.race.greenTime) - (Date.now() - g0) / 1000;
const onTime = async (X, g0) => { await X.page.evaluate((f) => { window._late = eval(f); }, '(' + late + ')'); const r = await waitF(X, (g) => Math.abs(window._late(g)) < 1, g0, 40000); return [r, await X.page.evaluate((g) => window._late(g), g0)]; };
/* pourquoi un joueur n'est pas où on l'attend : dit seulement en cas d'échec */
const etat = (X) => X.page.evaluate(() => JSON.stringify({ salon: NetRoom.on, st: NetRoom.st, course: NetRace.live, commune: !!NetRace.goAt, feu: Game.race.state, msg: Online.msg && Online.msg.t, arbitre: Arbitre.log.slice(-4), dsq: Game.cars.filter((c) => c.dsq).map((c) => c.dsq) }));
const s2 = (x) => (x[0] ? 'calé' : x[1].toFixed(1) + ' s d\'écart');
async function retards(br) {
  console.log('— C. joueurs pas prêts : onglet caché, menu ouvert, course d\'avant, prêt après le départ, retardataire');
  const O = Object.assign({}, OPTS, { init: HIDE });
  const A = await L.open(br, Q, O), B = await L.open(br, Q, O), C = await L.open(br, Q, O), all = [A, B, C];
  await A.page.evaluate(async () => { await Online.register('Alice'); Object.assign(Save.quick.last, { cat: 'gt', track: 'road' }); await NetRoom.create(false); Game.showM2('room'); });
  await waitF(A, () => NetRoom.on && !!NetRoom.code);
  const code = await A.page.evaluate(() => NetRoom.code);
  for (const [X, n] of [[B, 'Bob'], [C, 'Carl']]) await X.page.evaluate(async ([n, c]) => { await Online.register(n); await NetRoom.join(c); Game.showM2('room'); }, [n, code]);
  ok(await waitF(A, () => NetRoom.list.length === 3, null, 30000), 'salon à trois');
  for (const X of all) await autoPilot(X);
  await sleep(1500);
  /* Bob sort d'une course à départ arrêté et repeint sa voiture ; Carl regarde un autre onglet */
  const gt = await B.page.evaluate(() => { const G = Game; G.raceDiscId = DISCIPLINES.find((d) => d.start === 'standing').id; G.startRace(5); G.race.state = 'menu'; G.raceDiscId = null; G.m2Act('rpaint', ''); return G.race.goTime; });
  await C.page.evaluate(() => window.__cache(true));
  for (const X of all) await spy(X);
  const t0 = Date.now();
  await A.page.evaluate(() => { NetRace.hostStart(Game); Game.race.laps = 1; });
  ok(await waitF(A, () => !!window._gw, null, 90000), 'feu vert chez l\'hôte ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s après le lancement (Bob avait un départ réglé à ' + gt.toFixed(1) + ' s d\'une course d\'avant)');
  /* (pas de durée : une machine très lente met plus de 40 s à charger, onglet caché ou non ; un onglet qui ne charge pas ne le dit jamais) */
  ok(await waitF(A, () => [...NetRoom.peers.values()].some((P) => P.n === 'Carl' && P.loaded), null, 40000), 'l\'onglet caché de Carl charge quand même');
  await waitF(B, () => !!window._gw, null, 15000);
  const g = []; for (const X of [A, B]) g.push(await X.page.evaluate(() => window._gw || 0));
  ok(Math.abs(g[1] - g[0]) < 300, 'Bob part en même temps que l\'hôte (écart ' + Math.round(Math.abs(g[1] - g[0])) + ' ms)');
  ok(await B.page.evaluate(() => !Game.panelOpen && !Game.m2Open), 'son menu s\'est fermé au lancement');
  await sleep(8000); await waitF(C, () => Game.player.dist > 20, null, 20000);          // machine chargée : 8 s ne suffisent pas toujours à s'élancer
  const d = await C.page.evaluate(() => [Game.race.state, Game.player.dist]);
  ok(d[0] === 'green' && d[1] > 20, 'onglet caché : l\'IA conduit la voiture de Carl (' + Math.round(d[1]) + ' m)');
  await B.page.evaluate(() => window.__cache(true));          // Bob ne dessine plus : sans carte graphique, la première image de Carl prend déjà plusieurs secondes
  await C.page.evaluate(() => window.__cache(false));
  let k = await Promise.all(all.map((X) => onTime(X, g[0])));
  ok(k.every((x) => x[0]), 'Carl revient : même temps de course chez les trois (' + k.map(s2).join(', ') + ')');
  /* Carl quitte la course : il ne peut pas se dire prêt tant qu'elle court */
  await C.page.evaluate(() => { Game.setPause(false); Game.resultsBack(); }); await sleep(800);
  await C.page.evaluate(() => Game.m2Act('rgo', ''));
  await C.page.evaluate(() => NetRoom.hostPeer.send({ t: 'rdy', r: 1 })); await sleep(800);
  const r = await C.page.evaluate(() => [NetRoom.st, NetRoom.ready, (document.querySelector('.m2launch') || {}).textContent || '']);
  ok(r[0] === 'race' && !r[1] && /COURSE EN COURS/.test(r[2]), 'course lancée : Carl, de retour au salon, voit « COURSE EN COURS » et ne peut pas se mettre prêt');
  ok(await A.page.evaluate(() => ![...NetRoom.peers.values()].some((P) => P.ready)), '… et l\'hôte refuse un « prêt » arrivé quand même');
  await A.page.evaluate(() => NetRace.hostEnd(Game));
  ok(await waitF(C, () => NetRoom.st === 'lobby', null, 5000), 'course finie : Carl peut de nouveau se mettre prêt');
  await C.page.evaluate(() => Game.m2Act('rgo', ''));
  ok(await waitF(A, () => [...NetRoom.peers.values()].some((P) => P.n === 'Carl' && P.ready), null, 5000), '… et l\'hôte le voit');
  if (!(await A.page.evaluate(() => NetRoom.list.length === 3))) ok(false, 'les trois sont restés dans le salon ' + (await Promise.all(all.map(etat))).join(' '));
  /* retardataire : l'hôte n'attend plus, Carl n'arrive qu'après le feu vert */
  for (const X of [A, B]) await X.page.evaluate(() => Game.resultsBack());
  for (const X of all) await X.page.evaluate(() => { window._gw = 0; });
  await C.page.evaluate(() => { const b = NetRace.begin; NetRace.begin = function () { const t = performance.now(); while (performance.now() - t < 14000) { /* téléphone gelé */ } return b.apply(this, arguments); }; });
  for (const X of all) await spy(X);
  await A.page.evaluate(() => { NetRace.hostStart(Game); NetRace.goT = netNow() + 4; });
  ok(await waitF(A, () => !!window._gw, null, 60000), 'retardataire : l\'hôte part sans l\'attendre plus longtemps');
  ok(await waitF(C, () => NetRace.live && Game.race.state === 'green', null, 60000), 'Carl arrive après le feu vert');
  
  const g2 = await A.page.evaluate(() => window._gw); k = await Promise.all(all.map((X) => onTime(X, g2)));
  const e2 = k.every((x) => x[0]) ? '' : ' ' + (await Promise.all(all.map(etat))).join(' ');
  ok(k.every((x) => x[0]), '… et son chrono est calé sur celui des autres (' + k.map(s2).join(', ') + ')' + e2);
  const errs = all.flatMap((X) => X.errs);
  ok(!errs.length, 'aucune erreur dans les pages' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  for (const X of all) await X.ctx.close();
}

(async () => {
  const t0 = Date.now(), port = await L.server(), br = await L.browser();
  try {
    const reset = () => fetch('http://127.0.0.1:' + port + '/sb/__reset');
    if (!skip.includes('A')) { await reset(); await lobby(br, port); }
    if (!skip.includes('B')) { await reset(); await depart(br); }
    if (!skip.includes('C')) { await reset(); await retards(br); }
  } catch (e) { console.error(e); fails++; }
  console.log(fails ? fails + ' échec(s)' : 'Tout est bon', '· ' + Math.round((Date.now() - t0) / 1000) + ' s');
  await br.close(); L.close(); process.exit(fails ? 1 : 0);
})();

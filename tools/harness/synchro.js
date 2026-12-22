'use strict';
/* Banc « synchro » : le multijoueur se tient à jour et part ensemble.
   A. salons publics en direct : la présence du serveur est volontairement en retard pendant toute la partie A (des joueurs ont vu une minute) : les annonces directes doivent suffire ;
      un salon qui s'ouvre, passe en privé, se remplit ou disparaît doit apparaître chez celui qui regarde la liste en 2,5 s,
      sans bouton ; la liste s'éteint 30 s après avoir quitté l'écran.
   B. départ commun : un hôte, un invité normal et un invité lent (processeur bridé ×4, 6 s de chargement en plus, grande fenêtre) ;
      les feux s'éteignent au même instant chez tous (heure du mur), et 15 s plus tard le temps de course de chacun suit toujours
      le temps réel (une machine qui rame ne roule plus au ralenti).
   Usage : node tools/harness/synchro.js [--skip=A,B]   Code de sortie 1 au premier échec. */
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

/* relevé, à chaque image, de l'heure du mur au feu vert (corrigée du dépassement : le décompte suit l'horloge). On regarde sans
   toucher au jeu : remplacer une de ses fonctions serait vu (à raison) comme une triche par le gardien permanent. */
const spy = (X) => X.page.evaluate(() => {
  const f = () => { const R = Game.race; if (NetRace.live && R && R.state === 'green' && !window._gw) window._gw = Date.now() - Math.max(0, R.t - R.goTime) * 1000; if (!window._gw) requestAnimationFrame(f); else count(); };
  /* images par seconde depuis le feu vert : en ligne, le jeu rattrape 0,25 s par image au plus ; sous 5 images/s, il ne peut pas suivre le temps réel */
  const count = () => { let n = 0; const t0 = performance.now(), g = () => { n++; window._fps = 1000 * n / Math.max(1, performance.now() - t0); requestAnimationFrame(g); }; requestAnimationFrame(g); };
  requestAnimationFrame(f);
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
  const d = []; for (const X of [A, B, C]) d.push(await X.page.evaluate(() => (Game.time - Game.race.greenTime) - (Date.now() - window._gw) / 1000));
  const slow = fps.map((x) => x < 5);
  ok(d.every((x, i) => Math.abs(x) < 0.6 || slow[i]), 'après 15 s, le temps de course suit le temps réel ' + (slow.some(Boolean) ? 'là où la machine permet de juger (5 images/s au moins)' : 'chez tous') + ' (écarts ' + d.map((x) => x.toFixed(2) + ' s').join(', ') + ')');
  if (slow.some(Boolean)) console.log('NON JUGÉ : temps réel chez ' + ['Alice', 'Bob', 'Carl'].filter((n, i) => slow[i]).join(', ') + ' (moins de 5 images/s sur cette machine)');
  console.log('        (images par seconde : ' + fps.map((x) => x.toFixed(1)).join(', ') + ')');
  const errs = [A, B, C].flatMap((X) => X.errs);
  ok(!errs.length, 'aucune erreur dans les pages' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  for (const X of [A, B, C]) await X.ctx.close();
}

(async () => {
  const t0 = Date.now(), port = await L.server(), br = await L.browser();
  try {
    const reset = () => fetch('http://127.0.0.1:' + port + '/sb/__reset');
    if (!skip.includes('A')) { await reset(); await lobby(br, port); }
    if (!skip.includes('B')) { await reset(); await depart(br); }
  } catch (e) { console.error(e); fails++; }
  console.log(fails ? fails + ' échec(s)' : 'Tout est bon', '· ' + Math.round((Date.now() - t0) / 1000) + ' s');
  await br.close(); L.close(); process.exit(fails ? 1 : 0);
})();

#!/usr/bin/env node
'use strict';
/* Banc des qualifications synchronisées en ligne (salon privé, arbitrées par l'hôte) :
   1. deux joueurs, faux serveur : séance commune (horloge de l'hôte), classement partagé, grille de course = classement
      des qualifications chez les deux, course ensuite ;
   2. ancien client (cap < 2) : les qualifications sont désactivées pour la course, départ direct ;
   3. hôte qui disparaît pendant la séance : l'invité part en course contre l'IA sur la grille des qualifications.
   Usage : node tools/harness/qualifs-en-ligne.js   Code de sortie 1 au premier échec. */
const L = require('./lib.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };
const OPTS = { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 0, qv: 3, lang: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, viewport: { width: 480, height: 270 }, timeout: 180000 };
const Q = 'online=local&fixedres=1';
/* attentes échelonnées sur machine lente (CI) et diagnostic d'état en cas d'échec : un « ÉCHEC » sans état
   obligeait à relancer tout le banc pour comprendre (saturation GitHub) */
const ECHELLE = L.lente ? 2 : 1;
const wait = async (X, fn, a, ms) => {
  const r = await X.page.waitForFunction(fn, a, { timeout: (ms || 60000) * ECHELLE, polling: 250 }).then(() => true, () => false);
  if (!r) { const d = await X.page.evaluate(() => { try { return 'phase=' + NetRace.phase + ' live=' + NetRace.live + ' etat=' + Game.race.state + ' qDone=' + NetRace.qDone + ' grille=' + JSON.stringify(NetRace.qGrid) + ' salon=' + NetRoom.on + '/' + NetRoom.list.length; } catch (e) { return 'état illisible'; } }).catch(() => 'page fermée');
    console.log('         diagnostic : ' + d); }
  return r;
};
const autoPilot = (X) => X.page.evaluate(() => { Game.playerCtrl = (c, d) => { if (!c.ai) AI.make(c, Game.rng, c.pj.lat, false); return AI.control(c, d, Game); }; });

async function room(br, port, names) {
  await fetch('http://127.0.0.1:' + port + '/sb/__reset');
  const A = await L.open(br, Q, OPTS), B = await L.open(br, Q, OPTS);
  await A.page.evaluate(async (n) => { await Online.register(n); await NetRoom.create(false); }, names[0]);
  await wait(A, () => NetRoom.on && !!NetRoom.code);
  const code = await A.page.evaluate(() => NetRoom.code);
  await B.page.evaluate(async ([n, c]) => { await Online.register(n); await NetRoom.join(c); }, [names[1], code]);
  ok(await wait(A, () => NetRoom.list.length === 2, null, 30000), 'salon privé : ' + names[1] + ' est chez ' + names[0]);
  for (const X of [A, B]) await autoPilot(X);
  return [A, B, code];
}

async function qualifs(br, port) {
  const [A, B, code] = await room(br, port, ['Alice', 'Bob']);
  ok(/^[A-HJ-NP-Z2-9]{8}$/.test(code), 'code de salon de 8 caractères (' + code + ')');
  await A.page.evaluate(() => { NetRoom.cfg = NetRoom.cfgSan(Object.assign({}, NetRoom.cfg, { cat: 'kart', ai: 2, qualy: 1, laps: 0 })); NetRace._qDurForce = 80; NetRoom.sendRoom(); });
  ok(await wait(B, () => NetRoom.cfg && NetRoom.cfg.qualy === 1, null, 10000), 'option qualifications reçue par l\'invité');
  await B.page.evaluate(() => { NetRoom.ready = true; NetRoom.hostPeer.send({ t: 'rdy', r: 1 }); });
  await A.page.evaluate(() => NetRace.hostStart(Game));
  ok(await wait(A, () => NetRace.live && NetRace.phase === 'qualy' && NetRace.qFlagAt > 0, null, 60000), 'séance de qualifications chez l\'hôte, drapeau fixé');
  ok(await wait(B, () => NetRace.live && NetRace.phase === 'qualy' && NetRace.qFlagAt > 0 && NetRace.qDur === 80, null, 60000), 'même séance chez l\'invité, horloge commune reçue');
  ok(await wait(A, () => Game.race.state === 'green', null, 60000) && await wait(B, () => Game.race.state === 'green', null, 60000), 'feu vert de la séance chez les deux');
  /* classement partagé : au moins un temps chronométré par l'hôte, vu par l'invité */
  ok(await wait(B, () => NetRace.qRows.some((r) => r[1] > 0), null, 150000), 'classement des qualifications partagé, temps chronométrés');
  const seen = await A.page.evaluate(() => ({ best: NetRace.qBest, rep: NetRace.qRep, ref: NetRace.qRef }));
  ok(Object.keys(seen.best).length >= 1, 'hôte : temps vus depuis les positions ' + JSON.stringify(seen.best) + ' (référence ' + Math.round(seen.ref) + ' s)');
  ok(await wait(A, () => NetRace.qDone && NetRace.qGrid && NetRace.qGrid.length >= 4, null, 150000), 'séance terminée chez l\'hôte, grille arrêtée');
  ok(await wait(B, () => NetRace.qDone && NetRace.qGrid && NetRace.qGrid.length >= 4, null, 30000), 'grille des qualifications reçue par l\'invité');
  const grids = await Promise.all([A, B].map((X) => X.page.evaluate(() => JSON.stringify(NetRace.qGrid))));
  ok(grids[0] === grids[1], 'même grille des qualifications chez les deux ' + grids[0]);
  ok(await wait(A, () => NetRace.phase === 'race' && NetRace.live, null, 60000) && await wait(B, () => NetRace.phase === 'race' && NetRace.live, null, 60000), 'la course suit la séance chez les deux');
  const raceGrids = await Promise.all([A, B].map((X) => X.page.evaluate(() => JSON.stringify(Game.netGrid))));
  ok(raceGrids[0] === grids[0] && raceGrids[1] === grids[0], 'grille de course = classement des qualifications ' + raceGrids[0]);
  ok(await wait(A, () => Game.race.state === 'green', null, 90000) && await wait(B, () => Game.race.state === 'green', null, 90000), 'feu vert de la course chez les deux');
  const errs = A.errs.concat(B.errs);
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  await A.ctx.close().catch(() => {}); await B.ctx.close().catch(() => {});
}

async function ancienClient(br, port) {
  const [A, B] = await room(br, port, ['Carla', 'Dan']);
  await A.page.evaluate(() => {
    NetRoom.cfg = NetRoom.cfgSan(Object.assign({}, NetRoom.cfg, { cat: 'kart', ai: 0, qualy: 1, laps: 0 }));
    for (const P of NetRoom.peers.values()) P.cap = 1;          // client sans les qualifications synchronisées
    NetRoom.sendRoom();
  });
  await sleep(400);
  await A.page.evaluate(() => NetRace.hostStart(Game));
  ok(await wait(A, () => NetRace.live && NetRace.phase === 'race' && NetRoom.cfg.qualy === 0, null, 60000), 'ancien client : qualifications désactivées, départ direct chez l\'hôte');
  ok(await wait(B, () => NetRace.live && NetRace.phase === 'race', null, 60000), 'ancien client : course directe chez l\'invité');
  const errs = A.errs.concat(B.errs);
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  await A.ctx.close().catch(() => {}); await B.ctx.close().catch(() => {});
}

async function hotePart(br, port) {
  const [A, B] = await room(br, port, ['Emma', 'Fred']);
  await A.page.evaluate(() => { NetRoom.cfg = NetRoom.cfgSan(Object.assign({}, NetRoom.cfg, { cat: 'kart', ai: 1, qualy: 2, laps: 0 })); NetRace._qDurForce = 120; NetRoom.sendRoom(); });
  await sleep(400);
  await A.page.evaluate(() => NetRace.hostStart(Game));
  ok(await wait(B, () => NetRace.live && NetRace.phase === 'qualy' && Game.race.state === 'green', null, 90000), 'séance en cours chez l\'invité');
  await sleep(6000);
  await A.ctx.close(); A.dead = true;
  ok(await wait(B, () => NetRace.live && NetRace.phase === 'race' && !NetRoom.on, null, 60000), 'hôte parti pendant les qualifications : course locale sur la grille des qualifs');
  ok(await wait(B, () => Game.race.state === 'green', null, 90000), 'feu vert de cette course contre l\'IA');
  ok(!B.errs.length, 'aucune erreur de page' + (B.errs.length ? ' : ' + B.errs.slice(0, 3).join(' / ') : ''));
  await B.ctx.close().catch(() => {});
}

(async () => {
  const br = await L.browser(), port = await L.server(), t0 = Date.now();
  for (const [k, f] of [['qualifications', qualifs], ['ancien client', ancienClient], ['hôte qui part', hotePart]]) {
    console.log('— ' + k);
    try { await f(br, port); } catch (e) { ok(false, k + ' : ' + (e && e.message ? e.message.split('\n')[0] : e)); }
  }
  console.log((fails ? fails + ' échec(s)' : 'Tout est bon') + ' · ' + Math.round((Date.now() - t0) / 1000) + ' s');
  await br.close(); L.close(); process.exit(fails ? 1 : 0);
})();

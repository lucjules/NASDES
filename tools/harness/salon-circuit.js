#!/usr/bin/env node
'use strict';
/* Banc D51 : circuit créé par l'hôte proposé en salon, deux clients (faux serveur).
   L'hôte crée un circuit (modèle karting de l'éditeur), le choisit dans le salon ; l'invité le reçoit
   (code OVT2 dans la configuration), l'inscrit temporairement sous « usrnet », court dessus avec l'hôte,
   puis le retire en quittant le salon — sans jamais le sauvegarder chez lui.
   Usage : node tools/harness/salon-circuit.js   Code de sortie 1 au premier échec. */
const L = require('./lib.js');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };
const OPTS = { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 0, qv: 3, lang: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, viewport: { width: 480, height: 270 }, timeout: 180000 };
const Q = 'online=local&fixedres=1';
const wait = (X, fn, ms) => X.page.waitForFunction(fn, null, { timeout: (ms || 60000) * (L.lente ? 2 : 1), polling: 250 }).then(() => true, () => false);          // machine lente : la jonction WebRTC prend son temps, la configuration ne doit pas partir avant
const autoPilot = (X) => X.page.evaluate(() => { Game.playerCtrl = (c, d) => { if (!c.ai) AI.make(c, Game.rng, c.pj.lat, false); return AI.control(c, d, Game); }; });

(async () => {
  const br = await L.browser(), port = await L.server(), t0 = Date.now();
  let A = null, B = null;
  try {
    await fetch('http://127.0.0.1:' + port + '/sb/__reset');
    A = await L.open(br, Q, OPTS); B = await L.open(br, Q, OPTS);
    /* hôte : un circuit créé, comme dans l'éditeur (modèle + inscription + meta.circ) */
    const circ = await A.page.evaluate(() => {
      const L0 = Game.root.meta.circ || (Game.root.meta.circ = []);
      const c = CE.san(Object.assign({ name: 'Salon Essai', dec: 'camp', surf: 0, rel: 0, sd: 7 }, CE2.tplNodes(3)), CE.newId(L0));
      if (!c || !CE.register(c)) return null;
      L0.push(c); return { id: c.id, code: CircShare.encode(c).length };
    });
    ok(!!circ, 'hôte : circuit créé et inscrit ' + JSON.stringify(circ));
    await A.page.evaluate(async () => { await Online.register('Alice'); await NetRoom.create(false); });
    ok(await wait(A, () => NetRoom.on && !!NetRoom.code, 30000), 'salon créé par l\'hôte');
    const code = await A.page.evaluate(() => NetRoom.code);
    await B.page.evaluate(async (c) => { await Online.register('Bob'); await NetRoom.join(c); }, code);
    ok(await wait(A, () => NetRoom.list.length === 2, 120000), 'invité dans le salon');
    await A.page.evaluate((id) => { NetRoom.cfg = NetRoom.cfgSan(Object.assign({}, NetRoom.cfg, { cat: 'kart', track: id, ai: 0, laps: 0 })); NetRoom.sendRoom(); }, circ.id);
    const hostCfg = await A.page.evaluate(() => ({ track: NetRoom.cfg.track, uc: (NetRoom.cfg.uc || '').length }));
    ok(hostCfg.track === circ.id && hostCfg.uc > 100, 'hôte : circuit créé choisi, définition jointe à la configuration (' + hostCfg.uc + ' caractères)');
    ok(await wait(B, () => NetRoom.cfg && NetRoom.cfg.track === 'usrnet' && !!TRACKS.usrnet, 90000), 'invité : circuit de l\'hôte reçu et inscrit temporairement (usrnet)');
    const guest = await B.page.evaluate(() => ({ name: TRACKS.usrnet && TRACKS.usrnet.name, saved: (Game.root.meta.circ || []).length }));
    ok(guest.saved === 0, 'invité : circuit non sauvegardé chez lui (meta.circ vide), nom reçu « ' + guest.name + ' »');
    for (const X of [A, B]) await autoPilot(X);
    await B.page.evaluate(() => { NetRoom.ready = true; NetRoom.hostPeer.send({ t: 'rdy', r: 1 }); });
    await A.page.evaluate(() => NetRace.hostStart(Game));
    ok(await wait(A, () => NetRace.live && NetRace.phase === 'race', 60000), 'course lancée chez l\'hôte sur son circuit');
    ok(await wait(B, () => NetRace.live && NetRace.phase === 'race', 60000), 'course lancée chez l\'invité sur le circuit reçu');
    const tracks = await Promise.all([A, B].map((X) => X.page.evaluate(() => Game.trackId)));
    ok(tracks[0] === circ.id && tracks[1] === 'usrnet', 'même circuit des deux côtés (' + tracks.join(' / ') + ')');
    ok(await wait(A, () => Game.race.state === 'green', 90000) && await wait(B, () => Game.race.state === 'green', 90000), 'feu vert chez les deux sur le circuit créé');
    await B.page.evaluate(() => NetRoom.leave());
    ok(await wait(B, () => !TRACKS.usrnet && !NetRoom.on, 30000), 'invité parti : circuit temporaire retiré');
    const errs = A.errs.concat(B.errs);
    ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  } catch (e) { ok(false, 'exception : ' + (e && e.message ? e.message.split('\n')[0] : e)); }
  finally { for (const X of [A, B]) if (X) await X.ctx.close().catch(() => {}); }
  console.log((fails ? fails + ' échec(s)' : 'Tout est bon') + ' · ' + Math.round((Date.now() - t0) / 1000) + ' s');
  await br.close(); L.close(); process.exit(fails ? 1 : 0);
})();

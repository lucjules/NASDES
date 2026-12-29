#!/usr/bin/env node
'use strict';
/* Banc « arrivées en ligne » : le salon et la fin de course disent-ils la même chose chez tous les joueurs ? (docs/CONCEPTION.md, salon et classements)
   A. salon : places selon la catégorie (le drift se court à deux), dégâts affichés, annonce publique à la bonne capacité ;
   B. course de kart : grille identique, temps d'arrivée de chacun = celui de sa propre montre, même classement ; l'hôte qui part trop tôt est prévenu ;
   C. drift : mêmes points et même classement chez les deux, le bilan attend le classement officiel ;
   D. derby : une voiture éliminée n'arrête pas les autres, même classement final, éliminé n'est pas « abandon » ;
   E. classements du monde : chaque tableau proposé par le jeu existe dans la base ; un temps refusé faute de tableau est gardé.
   F. l'hôte rentre au menu en pleine course (docs/CONCEPTION.md, « Septième recherche ») : la course s'arrête chez l'invité et ne compte pas,
      ses voitures ne restent pas figées ; pas de rediffusion tant que tout le monde roule ; la pause se ferme à l'arrivée.
   Usage : node tools/harness/arrivees-en-ligne.js [--only=A,B]   Code de sortie 1 au premier échec. */
const L = require('./lib.js');
const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7), want = (k) => !only || only.split(',').includes(k);
const OPTS = { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 0, qv: 3, lang: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, viewport: { width: 640, height: 360 } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };
const until = async (X, fn, ms) => { const t0 = Date.now(); for (;;) { const v = await X.page.evaluate(fn); if (v || Date.now() - t0 > ms) return v; await sleep(250); } };

(async () => {
  const br = await L.browser(), A = await L.open(br, 'online=local&fixedres=1', OPTS), B = await L.open(br, 'online=local&fixedres=1', OPTS), two = [A, B];
  await A.page.evaluate(async () => { await Online.register('Alice'); await NetRoom.create(false); });
  await B.page.evaluate(async (c) => { await Online.register('Bob'); await NetRoom.join(c); }, await A.page.evaluate(() => NetRoom.code));
  await A.page.waitForFunction(() => NetRoom.list.length === 2, null, { timeout: 30000 });
  for (const X of two) await X.page.evaluate(() => { const G = Game; G.playerCtrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; });
  const room = (cfg) => A.page.evaluate((c) => { NetRoom.cfg = NetRoom.cfgSan(Object.assign({ laps: 0, skill: 50, weather: 0, sky: 'day', dmg: 1, phys: 0, rounds: 1 }, c)); NetRoom.sendRoom(); Game.showM2('room'); }, cfg);
  const start = async (cfg) => {
    await room(cfg); await sleep(300); await A.page.evaluate(() => NetRace.hostStart(Game));
    for (const X of two) { await X.page.waitForFunction(() => NetRace.live, null, { timeout: 40000 }); await X.page.evaluate(() => { Game.race.laps = 1; }); }
    const g = await Promise.all(two.map((X) => X.page.evaluate(() => Game.order.map((c) => NetRace.glob(c.idx)).join())));
    ok(g[0] === g[1], 'même grille chez les deux (' + g.join(' / ') + ')');
    for (const X of two) await until(X, () => Game.race.state === 'green', 40000);
  };
  /* le classement tel que chacun le voit : place, points de drift, temps d'arrivée (pilotes) */
  const table = (X) => X.page.evaluate(() => Game.order.map((c) => { const h = NetRace.hum[NetRace.glob(c.idx)]; return (h ? h.n : c.name) + ':' + c.finishPos + (c.driftPts ? ':' + Math.round(c.driftPts) : '') + (h && !Game.derby ? ':' + c.finishTime.toFixed(1) : ''); }).join(' '));
  const same = async (what) => { for (const X of two) await until(X, () => NetRace.ended, 150000); await sleep(400); const t = await Promise.all(two.map(table)); ok(t[0] === t[1], what + ' : même classement chez les deux (' + t[0] + (t[0] === t[1] ? '' : '  ≠  ' + t[1]) + ')'); };
  const report = (X) => X.page.evaluate(() => { const G = Game; G.drawResults(); return { rank: G.report && G.report.rank, out: !!(G.report && G.report.out), pos: G.player.finishPos, title: $('resTitle').textContent, due: NetRace.settleDue }; });
  const checkReports = async (what) => { for (const X of two) { const r = await report(X); ok(!r.due && !r.out && r.rank === r.pos && (r.pos === 1) === /VICTOIRE|VAINQUEUR/.test(r.title) || (/DERBY/.test(r.title) && r.rank === r.pos && !r.out), what + ' : bilan et titre d\'accord avec le classement (' + JSON.stringify(r) + ')'); } };
  const back = async () => { for (const X of [B, A]) await X.page.evaluate(() => Game.resultsBack()); await sleep(500); };
  try {
    if (want('A')) {
      console.log('— A. salon');
      await room({ cat: 'drift', track: 'drift', ai: 0 });
      const r = await A.page.evaluate(() => ({ s: document.querySelectorAll('.m2slot').length, ai: document.querySelector('.m2ai').textContent, kv: document.querySelector('.m2kv').textContent, m: Lobby.meta(), ok: Lobby.ok(Lobby.meta()) }));
      ok(r.s === 2 && /libres : 0/.test(r.ai) && r.m.m === 2 && r.ok, 'drift : deux places, aucune libre, annoncé 2/2');
      ok(/DégâtsRéalistes/.test(r.kv), 'les dégâts choisis sont affichés dans le salon');
      await room({ cat: 'gt', track: 'road', ai: 2 });
      ok(await A.page.evaluate(() => document.querySelectorAll('.m2slot').length === 8 && Lobby.meta().m === 8), 'GT : huit places');
    }
    if (want('B')) {
      console.log('— B. course');
      await start({ cat: 'kart', track: 'kart1', ai: 2 });
      ok(await until(A, () => Game.player.finished, 120000), 'l\'hôte arrive');
      if (await A.page.evaluate(() => { const o = NetRace.running(Game).length > 0; if (o) Game.resultsBack(); return o; })) ok(await A.page.evaluate(() => NetRace.live && !!Game._netAsk), 'l\'hôte qui part avant la fin est prévenu, la course continue');
      await same('course');
      const own = await Promise.all(two.map((X) => X.page.evaluate(() => Game.player.finishTime))), seen = await Promise.all([B, A].map((X) => X.page.evaluate(() => { const g = NetRace.myG ? 0 : 1; return Game.cars[NetRace.loc(g)].finishTime; })));
      ok(own.every((t, i) => Math.abs(t - seen[i]) < 0.02), 'le temps de chacun est celui de sa montre (' + own.map((t, i) => t.toFixed(2) + '/' + seen[i].toFixed(2)).join(' · ') + ')');
      await checkReports('course'); await back();
    }
    if (want('C')) { console.log('— C. drift'); await start({ cat: 'drift', track: 'drift', ai: 0 }); await same('drift'); await checkReports('drift'); await back(); }
    if (want('D')) {
      console.log('— D. derby');
      await start({ cat: 'derby', track: 'derbyarena', ai: 3 }); await sleep(3000);
      await A.page.evaluate(() => { Game.player.dmg = 100; });          // l'hôte est détruit le premier
      ok(await until(A, () => Game.player.derbyOut, 15000) && await A.page.evaluate(() => !NetRace.ended && Game.player.finishPos === 5) && await B.page.evaluate(() => Game.race.state === 'green'), 'l\'hôte éliminé (5e sur 5) : le derby continue pour Bob');
      await until(B, () => Game.cars.some((c) => c.net && c.out), 8000);
      await B.page.evaluate(() => { Game.player.dmg = 100; });
      await same('derby'); await checkReports('derby'); await back();
    }
    if (want('E')) {
      console.log('— E. classements du monde');
      const r = await A.page.evaluate(async () => {
        const all = CATEGORIES.filter((k) => catFree(k)).flatMap((k) => DISC[k.disc].tracks.filter((t) => !TRACKS[t].user && !TRACKS[t].salle).map((t) => k.id + ':' + t)), shut = [];
        for (const b of all) if (!(await Online.rpc('ovalia_board', { p_board: 'tt:' + b, p_limit: 1, p_secret: null })).open) shut.push(b);
        const b0 = 'tt:stock:inconnu'; Boards.queueTime(b0, 50, null); await Boards.flush(Game);
        return { n: all.length, shut, kept: !!Boards.loadQ().k[b0] && !Boards.loadQ().b[b0] };
      });
      ok(!r.shut.length, r.n + ' tableaux proposés, tous ouverts dans la base' + (r.shut.length ? ' ; manquent (node tools/harness/planchers.js) : ' + r.shut.slice(0, 8).join(', ') : ''));
      ok(r.kept, 'temps refusé faute de tableau : gardé sur l\'appareil');
    }
    if (want('F')) {
      console.log('— F. l\'hôte part en pleine course');
      await start({ cat: 'gt', track: 'road', ai: 2 }); for (const X of two) await X.page.evaluate(() => { Game.race.laps = 4; }); await sleep(5000);
      const t0 = await A.page.evaluate(() => { Game.openReplay(); return Game.time; }); await sleep(1500);
      ok(await A.page.evaluate((t) => !Replay.on.v && Game.time > t + 0.5, t0), 'l\'hôte ne peut pas figer la course avec une rediffusion');
      const avant = await B.page.evaluate(() => { const s = Game.profile.stats; Game.setPause(true); return s.races + '/' + s.wins; });
      await A.page.evaluate(() => Game.goHome());
      ok(await until(B, () => NetRace.ended && Game.race.state === 'finished', 8000), 'l\'hôte rentre au menu : la course s\'arrête aussi chez l\'invité');
      ok(await until(B, () => $('results').classList.contains('on') && !Game.paused, 8000), 'résultats affichés, menu pause refermé');
      ok(await B.page.evaluate((v) => { const s = Game.profile.stats; return s.races + '/' + s.wins === v; }, avant), 'arrêtée avant la moitié, elle ne compte pas dans le bilan');
      ok(await until(B, () => !Game.cars.some((c) => c.net && !c.absent), 8000), 'derrière les résultats, aucune voiture figée');
      await B.page.evaluate(() => Game.resultsBack());
    }
  } catch (e) { ok(false, String(e && e.message || e).split('\n')[0]); }
  const errs = A.errs.concat(B.errs).filter((e) => !/400 \(Bad Request\)/.test(e));          // le refus voulu de la partie E
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 3).join(' / ') : ''));
  console.log(fails ? fails + ' échec(s)' : 'Tout est bon');
  await br.close(); L.close(); process.exit(fails ? 1 : 0);
})();

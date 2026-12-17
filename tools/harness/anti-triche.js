#!/usr/bin/env node
'use strict';
/* Banc de l'anti-triche de la course en ligne (js/15zzz-arbitre.js).
   A. honnête : des courses d'IA dans toutes les catégories (Arcade et Réaliste, sec et pluie), jouées à toute vitesse ; chaque
      voiture est jugée par l'arbitre comme si ses positions arrivaient du réseau (retard, à-coups, pertes, gels du receveur).
      Aucune disqualification permise : c'est la garantie qu'un pilote honnête n'est jamais puni.
   B. tricheries simulées sur la voiture en tête (piste libre : la triche sert à plein ; les autres restent honnêtes) :
      pointe +30 %, accélération ×2,5, adhérence ×2, téléportation de 150 m, jeu accéléré ×1,3 (horloge truquée), simulation
      doublée (horloge juste) ; chacune doit être disqualifiée, et elle seule.
   C. en ligne (trois navigateurs, faux serveur) : course honnête sans rien signaler, pause et touche R comprises ; console
      pendant la course (adhérence modifiée : annulé, disqualifié, exclu, retour refusé) ; protection coupée (plus d'empreinte) ;
      jeu modifié avant d'entrer (refusé à l'entrée) ; voiture modifiée au salon avant le départ (empreinte) ; tricheur qui a
      coupé la protection et envoie de fausses empreintes (l'arbitre le voit se téléporter) ; hôte tricheur (vu par l'invitée,
      course non valable chez elle) ; contre-la-montre avec une voiture modifiée (record pas envoyé).
   Usage : node tools/harness/anti-triche.js [--skip=A,B,C] [--sec=90] [--cats=gp:mont,...] [--bcats=gt:road,...] [--ch=vmax,grip,...] [--v=1]
   (--v : ratios relevés pour chaque triche). Code de sortie 1 au premier échec. */
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const skip = arg('skip', '').split(','), secs = +arg('sec', 90);
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK     ' : 'ÉCHEC  ') + m); if (!c) fails++; };
const fx = (m) => (m ? Object.keys(m).map((k) => k + ' ' + (+m[k]).toFixed(2)).join(' · ') : '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SAVE0 = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) };

/* une course rapide comme en ligne (mêmes réglages que NetRace.begin), le joueur en pilote automatique */
function setup([cat, track, phys, wx, seed]) {
  const G = Game;
  const q = Save.sanQCfg(Object.assign(Save.QUICK_DEF(), { cat, track, laps: 4, skill: 100, weather: wx, sky: 'day', dmg: 1, phys, field: 14, rules: 'simple', start: 0, assist: -1, autogas: -1, hint: -1, cu: 0, wear: 0, mstop: 0, tyre: 0, stype: 1, aggr: 0 }));
  Save.quick.last = q; G.hideQuick(); G.setMode('quick'); G.trackOverride = null; G.raceDiscId = null; G.champRun = false;
  G.startRace(seed); G.race.state = 'menu'; G.beginRace();
  G.player.ctrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; G.playerCtrl = G.player.ctrl;
  return Track.id;
}
/* la course, jugée : relevés à 20 Hz ; réseau simulé (retard 40–70 ms, pointes, 5 % de pertes, gel du receveur de 1,5 s toutes les 20 s) ;
   triche : { k, car, at } appliquée à la voiture `car` à `at` s du vert */
function judge([secs, ch, seed]) {
  const G = Game, R = G.race, dt = 1 / 60;
  let rnd = seed >>> 0; const rand = () => ((rnd = (rnd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const cars = G.cars.filter((c) => !c.absent);
  let green = -1, k = 0, armed = false, applied = false; const tf = {};
  for (let i = 0; i < 60 * (secs + 40); i++) {
    if (R.laps < 50) R.laps = 99;
    G.update(dt);
    if (R.state !== 'green') continue;
    if (green < 0) green = G.time;
    const el = G.time - green; if (el > secs) break;
    if (!armed && el > 0.5) { armed = true; Arbitre.benchArm(G, cars.map((c) => c.idx)); }
    if (!armed) continue;
    if (ch && !applied && el >= ch.at) {
      applied = true; if (ch.car < 0) ch.car = (cars.filter((x) => !x.out && !x.gone).sort((a, b) => a.rank - b.rank)[0] || cars[3]).idx;          // en tête : la piste libre devant, la triche sert à plein
      const c = G.cars[ch.car];
      if (ch.k === 'vmax') c.P.vMax *= 1.3;
      else if (ch.k === 'accel') c.P.accel *= 2.5;
      else if (ch.k === 'grip') c.P.grip *= 2;
      else if (ch.k === 'tp') { const s = Track.wrap(c.pj.s + 150), f = Track.frame(s, {}), v = Math.hypot(c.vx, c.vz); c.x = f.x + f.lx * c.pj.lat; c.z = f.z + f.lz * c.pj.lat; c.th = f.th; c.vx = Math.sin(f.th) * v; c.vz = Math.cos(f.th) * v; Track.project(c.x, c.z, c.pj, s); }
    }
    Arbitre.benchStep(G);
    if (++k % 3) continue;
    const t = G.time, frz = (Math.floor(el / 20) !== Math.floor((el - 1.5) / 20)) && el > 2;          // gel du receveur : les relevés arrivent tous à la fin
    for (const c of cars) {
      if (rand() < 0.05) continue;
      let ts = t, rts = t;
      if (ch && applied && c.idx === ch.car && (ch.k === 'clock' || ch.k === 'double')) {
        const T0 = green + ch.at; tf[c.idx] = tf[c.idx] || 0;
        if (ch.k === 'clock') { rts = T0 + (t - T0) / 1.3; }          // son jeu va 1,3 fois plus vite que le temps réel, son horloge aussi
        else { ts = T0 + (t - T0) / 2; rts = ts; }                    // simulation appelée deux fois : horloge juste, voiture deux fois plus loin
      }
      let d = 0.04 + 0.03 * rand(); if (rand() < 0.03) d += 0.25 * rand();
      let rt = rts + d; if (frz) rt = (Math.floor(el / 20) * 20 + green) + 1.5 + d;
      const f = (c.out ? 1 : 0) | (c.gone ? 2 : 0) | (c.finished ? 4 : 0) | (c.pit ? 8 : 0) | (c.hold ? 16 : 0);
      Arbitre.feed(ts, { g: c.idx, x: c.x, z: c.z, th: c.th, vx: c.vx, vz: c.vz, w: c.w, f }, rt);
    }
  }
  const mx = { v: 0, p1: 0, p5: 0, lon: 0, lat: 0, clk: 0, cor: 0, cor3: 0 }, cm = (Arbitre.state(ch ? ch.car : -1) || {}).mx || null;
  for (const c of cars) { if (ch && c.idx === ch.car) continue; const st = Arbitre.state(c.idx); if (st) for (const k in mx) mx[k] = Math.max(mx[k], st.mx[k]); }
  const out = { car: ch ? ch.car : -1, log: Arbitre.log, dsq: cars.map((c) => [c.idx, (Arbitre.state(c.idx) || {}).dsq]).filter((x) => x[1]), mx, cm };
  Arbitre.stop();
  return out;
}

async function bancs(br) {
  const X = await L.open(br, 'fixedres=1', { storage: SAVE0, viewport: { width: 320, height: 180 } });
  if (!skip.includes('A')) {
    console.log('— A. courses honnêtes : personne ne doit être disqualifié');
    const list = arg('cats', 'kart:kart1,kart:kart5,late:short,stock:roval,stock:eight,stock:giant,mod:dirt,truck:tri,retro:super,sprint:dirt3,gt:road,gt:col,endu:sarthe,indy:super,indy:road,gp:mont,gp:roads,hyper:ring,legends:bowl,midget:dirtlong,smod:inter,rx:rx2,drift:glace,fe:urbain,derby:derbyarena,mower:lawn,monster:stadium,freg:pont').split(',');
    let n = 0;
    for (const [i, ct] of list.entries()) {
      for (const [phys, wx] of [[0, 0], [2, i % 3 === 0 ? 2 : 0]]) {
        const [cat, track] = ct.split(':');
        await X.page.evaluate(setup, [cat, track, phys, wx, 900 + i]);
        const r = await X.page.evaluate(judge, [secs, null, 77 + i]);
        n++;
        const st = r.log.filter((x) => !String(x.k).startsWith('dsq'));
        ok(!r.dsq.length, ct + ' · ' + ['Arcade', 'Simulation', 'Réaliste'][phys] + (wx ? ' · pluie' : '') + ' : ' + (r.dsq.length ? 'DISQUALIFIÉ À TORT ' + JSON.stringify(r.dsq) : 'personne') + ' [max ' + fx(r.mx) + ']' + (st.length ? ' (fautes isolées : ' + st.map((x) => x.g + ':' + x.k + '@' + x.t).join(' ') + ')' : ''));
      }
    }
    ok(!X.errs.length, 'aucune erreur de page' + (X.errs.length ? ' : ' + X.errs.slice(0, 2).join(' / ') : ''));
  }
  if (!skip.includes('B')) {
    console.log('— B. tricheries : la voiture qui triche (celle en tête au moment de tricher) est disqualifiée, et elle seule');
    const CH = [['vmax', 'pointe +30 %'], ['accel', 'accélération ×2,5'], ['grip', 'adhérence ×2'], ['tp', 'téléportation de 150 m'], ['clock', 'jeu accéléré ×1,3'], ['double', 'simulation doublée']];
    for (const ct of arg('bcats', 'gp:mont,stock:inter,kart:kart5,gt:road').split(',')) {
      for (const [k, name] of CH.filter((x) => (!arg('ch', '') || arg('ch', '').split(',').includes(x[0])) && !((x[0] === 'grip' || x[0] === 'accel') && /^(stock|kart):/.test(ct)))) {          // ovale à fond, karting toujours près de sa pointe : ces deux-là ne font rien gagner, rien à voir
        const [cat, track] = ct.split(':');
        await X.page.evaluate(setup, [cat, track, 0, 0, 4242]);
        const r = await X.page.evaluate(judge, [70, { k, car: -1, at: 10 }, 99]), cc = r.car;
        const me = r.dsq.find((x) => x[0] === cc), others = r.dsq.filter((x) => x[0] !== cc), when = r.log.find((x) => x.g === cc && String(x.k).startsWith('dsq'));
        ok(!!me && !others.length, ct + ' · ' + name + ' : ' + (me ? 'disqualifié (' + me[1] + ', ' + (when ? Math.max(0, when.t - 9.5).toFixed(0) + ' s après' : '?') + ')' : 'PAS VU') + (others.length ? ' · À TORT : ' + JSON.stringify(others) : '') + (me && !arg('v', '') ? '' : ' ' + fx(r.cm) + ' [honnêtes ' + fx(r.mx) + '] log ' + JSON.stringify(r.log.filter((x) => x.g === cc).slice(0, 6))));
      }
    }
  }
  await X.ctx.close();
}

/* ---------- C. en ligne : de vrais salons (navigateurs reliés en direct, faux serveur), de vraies tricheries à la console ---------- */
const OPTS = { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 0, qv: 3, lang: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) }, viewport: { width: 480, height: 270 } };
const Q = 'online=local&fixedres=1';
const waitF = (X, fn, a, ms) => X.page.waitForFunction(fn, a, { timeout: ms || 20000 }).then(() => true, () => false);
const autoPilot = (X) => X.page.evaluate(() => { const G = Game; G.playerCtrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; });
const look = (X) => X.page.evaluate(() => ({ hits: Arbitre.hits, on: Arbitre.on, w: Arbitre.watched, log: Arbitre.log, hostBad: Arbitre.hostBad, room: NetRoom.on, msg: Online.msg ? Online.msg.t : '',
  dsq: Game.cars.filter((c) => !c.absent && c.dsq).map((c) => NetRace.glob(c.idx) + ':' + c.dsq), chat: (NetRoom.chat || []).filter((m) => m.sys).map((m) => m.sys) }));
async function salon(br, names, cat, track) {
  const H = await L.open(br, Q, OPTS);
  await H.page.evaluate(async ([n, cat, track]) => { await Online.register(n); Object.assign(Save.quick.last, { cat, track }); await NetRoom.create(false); }, [names[0], cat, track]);
  await waitF(H, () => NetRoom.on && !!NetRoom.code);
  const code = await H.page.evaluate(() => NetRoom.code), G = [];
  for (const n of names.slice(1)) { const X = await L.open(br, Q, OPTS); await X.page.evaluate(async ([n, c]) => { await Online.register(n); await NetRoom.join(c); }, [n, code]); G.push(X); }
  await waitF(H, (k) => NetRoom.list.length === k, names.length, 30000);
  return { H, G, code, all: [H].concat(G) };
}
async function depart(S) {
  for (const X of S.G) await X.page.evaluate(() => { NetRoom.ready = true; NetRoom.hostPeer.send({ t: 'rdy', r: 1 }); });
  for (const X of S.all) await autoPilot(X);
  await sleep(400);
  await S.H.page.evaluate(() => NetRace.hostStart(Game));
  for (const X of S.all) await waitF(X, () => NetRace.live, null, 30000);
  for (const X of S.all) await X.page.evaluate(() => { Game.race.laps = 99; });
  let g = true; for (const X of S.all) g = (await waitF(X, () => Game.race.state === 'green' && (Arbitre.on || Arbitre.log.length > 0 || !NetRoom.on), null, 60000)) && g;          // (un tricheur déjà exclu n'est plus armé)
  return g;
}
const dsqOf = (L0, g) => (L0.dsq.find((x) => x.startsWith(g + ':')) || '').split(':')[1] || '';
/* un tricheur qui a coupé la protection : ses empreintes sont réécrites (« rien à signaler ») avant de partir, ou supprimées */
const muzzle = (X, mode) => X.page.evaluate(([mode]) => {
  const fake = { t: 'ac', h: Arbitre.spec, n: 0 };
  const peers = NetRoom.host ? [...NetRoom.peers.values()].map((P) => P.p) : [NetRoom.hostPeer];
  for (const p of peers) {
    const ch = p.ctl, raw = ch.send.bind(ch);
    ch.send = (d) => { if (typeof d === 'string' && d.indexOf('"t":"ac"') >= 0) { if (mode === 'silence') return; d = JSON.stringify(Object.assign({}, fake, { w: JSON.parse(d).w })); } return raw(d); };
  }
}, [mode]);
/* téléportation : 150 m plus loin sur la piste, même vitesse */
const leap = (X) => X.page.evaluate(() => { const c = Game.player, s = Track.wrap(c.pj.s + 150), f = Track.frame(s, {}), v = Math.hypot(c.vx, c.vz); c.x = f.x + f.lx * c.pj.lat; c.z = f.z + f.lz * c.pj.lat; c.th = f.th; c.vx = Math.sin(f.th) * v; c.vz = Math.cos(f.th) * v; Track.project(c.x, c.z, c.pj, s); });

async function enLigne(br) {
  const port = await L.server(); await fetch('http://127.0.0.1:' + port + '/sb/__reset');
  /* 1. Alice (hôte), Bob, Carl */
  const S = await salon(br, ['Alice', 'Bob', 'Carl'], 'gt', 'road'), [A, B, C] = S.all;
  ok(await depart(S), 'course à trois : feu vert, arbitre armé chez tous');
  await sleep(20000);
  let a = await look(A), b = await look(B), c = await look(C);
  ok(JSON.stringify(a.w) === '[1,2]' && JSON.stringify(b.w) === '[0]' && JSON.stringify(c.w) === '[0]', 'l\'hôte surveille ses deux invités, chaque invité surveille l\'hôte');
  ok(!a.hits && !b.hits && !c.hits && !a.log.length && !b.log.length && !c.log.length && !a.dsq.length, 'course honnête : rien de signalé (' + JSON.stringify([a.log, b.log, c.log]).slice(0, 200) + ')');
  /* pause, touche R, réglages rouverts : rien */
  await B.page.evaluate(() => Game.setPause(true)); await C.page.evaluate(() => Game.replacePlayer());
  await sleep(3000); await B.page.evaluate(() => Game.setPause(false)); await sleep(5000);
  a = await look(A); b = await look(B); c = await look(C);
  ok(!a.hits && !b.hits && !c.hits && !a.dsq.length, 'pause et touche R : rien de signalé (' + JSON.stringify([a.log, b.log, c.log]).slice(0, 200) + ')');
  /* Carl triche à la console : adhérence +50 % (la pointe et l'accélération, elles, sont réécrites à chaque image par le jeu) */
  const v0 = await C.page.evaluate(() => { const v = Game.player.P.grip; Game.player.P.grip *= 1.5; return v; });
  await sleep(2500);
  c = await look(C);
  const back = await C.page.evaluate((v) => Math.abs(Game.player.P.grip - v) < 1e-9, v0);
  ok(c.hits > 0 && back, 'console (Carl) : modification vue et annulée chez lui' + (c.hits > 0 && back ? '' : ' ' + JSON.stringify({ hits: c.hits, back, on: c.on, log: c.log.slice(0, 5), room: c.room })));
  ok(await waitF(A, () => { const c = Game.cars[NetRace.loc(2)]; return !!(c && c.dsq); }, null, 8000), 'l\'hôte disqualifie Carl');
  a = await look(A); b = await look(B);
  ok(dsqOf(a, 2) === 'mod' && dsqOf(b, 2) === 'mod', 'Carl est DSQ chez l\'hôte et chez Bob (' + a.dsq + ' / ' + b.dsq + ')');
  ok(await waitF(C, () => !NetRoom.on && /triche|cheat/i.test(Online.msg ? Online.msg.t : ''), null, 8000), 'Carl est exclu du salon : « triche détectée »');
  ok(b.chat.some((t) => /Carl/.test(t) && /disqualifié/.test(t)), 'la discussion du salon l\'annonce à tous');
  await C.page.evaluate((code) => NetRoom.join(code), S.code);
  ok(await waitF(C, () => !NetRoom.on && /exclu/i.test(Online.msg ? Online.msg.t : ''), null, 25000), 'Carl ne peut pas revenir dans le salon');
  /* Bob coupe la protection (plus d'empreinte) : silence */
  await muzzle(B, 'silence');
  ok(await waitF(A, () => { const c = Game.cars[NetRace.loc(1)]; return !!(c && c.dsq); }, null, 25000), 'Bob coupe la protection : disqualifié (' + dsqOf(await look(A), 1) + ')');
  ok(dsqOf(await look(A), 1) === 'hb', 'motif : protection anti-triche coupée');
  for (const X of S.all) await X.ctx.close();

  /* 2. Dana (hôte), Eve, Fred : voiture modifiée avant le départ ; tricheur qui cache tout et se téléporte */
  await fetch('http://127.0.0.1:' + port + '/sb/__reset');
  const S2 = await salon(br, ['Dana', 'Eve', 'Fred'], 'gp', 'roads'), [D, E, F] = S2.all;
  {          // Zoé modifie le jeu avant d'entrer : refusée à l'entrée (« pas la même version »)
    const Z = await L.open(br, Q, OPTS);
    await Z.page.evaluate(async (c) => { await Online.register('Zoe'); CFG.phys.draftV *= 3; await NetRoom.join(c); }, S2.code);
    ok(await waitF(Z, () => !NetRoom.on && /version/.test(Online.msg ? Online.msg.t : ''), null, 25000), 'jeu modifié avant d\'entrer dans le salon : refusé à l\'entrée (version)');
    await Z.ctx.close();
  }
  await E.page.evaluate(() => { for (const c of COMP) c.grip *= 1.25; });          // Eve, au salon, avant le départ
  ok(await depart(S2), 'deuxième course : feu vert');
  ok(await waitF(D, () => { const c = Game.cars[NetRace.loc(1)]; return !!(c && c.dsq); }, null, 15000), 'Eve (gommes modifiées avant le départ) : disqualifiée');
  ok(dsqOf(await look(D), 1) === 'spec', 'motif : voiture modifiée (' + dsqOf(await look(D), 1) + ')');
  await sleep(4000);
  await muzzle(F, 'fake');
  for (let i = 0; i < 3; i++) { await leap(F); await sleep(1500); }
  ok(await waitF(D, () => { const c = Game.cars[NetRace.loc(2)]; return !!(c && c.dsq); }, null, 10000), 'Fred (protection coupée, fausses empreintes) se téléporte : disqualifié par l\'arbitre');
  ok(dsqOf(await look(D), 2) === 'tp', 'motif : téléportation (' + dsqOf(await look(D), 2) + ')');
  ok(!(await look(D)).hits && dsqOf(await look(D), 0) === '', 'l\'hôte honnête n\'est pas touché');
  for (const X of S2.all) await X.ctx.close();

  /* 3. Gus (hôte tricheur), Hana */
  await fetch('http://127.0.0.1:' + port + '/sb/__reset');
  const S3 = await salon(br, ['Gus', 'Hana'], 'gt', 'road'), [Gx, H] = S3.all;
  ok(await depart(S3), 'troisième course : feu vert');
  await sleep(6000);
  await muzzle(Gx, 'fake');
  for (let i = 0; i < 3; i++) { await leap(Gx); await sleep(1500); }
  ok(await waitF(H, () => !!Arbitre.hostBad, null, 10000), 'l\'hôte qui triche (protection coupée) est vu par l\'invitée');
  const h = await look(H);
  ok(dsqOf(h, 0) !== '' && h.chat.some((t) => /Gus/.test(t) && /non valable/.test(t)), 'chez elle, l\'hôte est DSQ et la course est déclarée non valable');
  await H.page.evaluate(() => { Game.race.state = 'finished'; Game.drawResults(); });
  ok(await H.page.evaluate(() => /triché/.test((document.querySelector('#resGains .acx') || {}).textContent || '')), 'l\'écran des résultats le dit');
  const errs = [].concat(...S3.all.map((X) => X.errs));
  ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' : ' + errs.slice(0, 2).join(' / ') : ''));
  for (const X of S3.all) await X.ctx.close();

  /* 4. contre-la-montre : un record fait avec une voiture modifiée en cours de route n'est pas envoyé */
  const T1 = await L.open(br, Q, OPTS);
  const tt = await T1.page.evaluate(async () => {
    await Online.register('Ivo'); const G = Game;
    G.startTT('road', 'gt', 'gt:road'); const honest = Arbitre.soloOk(G);
    G.player.P.grip *= 1.5; const after = Arbitre.soloOk(G);
    Save.quick.tt['gt:road'] = { t: 40, g: new Array(1200).fill(0) }; G.olRecord(40);
    return { honest, after, queued: Object.keys(Boards.loadQ().b).length };
  });
  ok(tt.honest && !tt.after && tt.queued === 0, 'contre-la-montre : voiture modifiée en cours de route, record pas envoyé ' + JSON.stringify(tt));
  await T1.ctx.close();
}

(async () => {
  const br = await L.browser();
  try { if (!(skip.includes('A') && skip.includes('B'))) await bancs(br); } catch (e) { ok(false, 'bancs : ' + (e && e.message ? e.message.split('\n')[0] : e)); }
  if (!skip.includes('C')) { console.log('— C. en ligne : vrais salons, tricheries à la console'); try { await enLigne(br); } catch (e) { ok(false, 'en ligne : ' + (e && e.message ? e.message.split('\n')[0] : e)); } }
  console.log(fails ? fails + ' échec(s)' : 'Tout est bon');
  await br.close(); L.close(); process.exit(fails ? 1 : 0);
})();

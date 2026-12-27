/* Ce qui reste après une action (docs/CONCEPTION.md, « Septième recherche »).
   1 · une voiture cassée APRÈS la ligne garde sa place : joueur vainqueur sur le toit, adversaire arrivé puis évacué ;
   2 · une épave s'arrête, sans repartir en marche arrière ;
   3 · flashback pendant un arrêt au stand puis après un choc : le chrono de l'arrêt n'est jamais négatif, le schéma des dégâts ne
       clignote plus, le message affiché disparaît, la radio peut reparler ;
   4 · suites d'actions (choc, tonneau, replacement, flashback, pause, caméras) : aucune valeur fausse, aucune voiture en l'air.
   Usage : node tools/harness/enchainements.js */
const L = require('./lib.js');
const fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { qualy: 0, tvintro: 0, flash: 5, carmap: 2, radio: 1 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) };
async function race(br, disc, track) {
  const o = await L.open(br, 'fixedres=1&seed=1', { storage: SAVE, init: L.CLOCK }), p = o.page;
  await p.waitForTimeout(600);
  await p.evaluate(([d, t]) => {
    const G = NASDES.Game; G.hideTitle(); G.endSpecial(); G.setMode('quick'); G.trackOverride = t; G.raceDiscId = d; Object.assign(Save.quick.last, { rules: 'custom', pitmode: 0, pitgame: 0, qualy: 0, stages: 0, yellow: 1, pen: 1 });
    G.startRace(21); G.race.laps = 6; G.race.state = 'menu'; G.beginRace(); Tele.skip();
    window.pas = (n, f) => { for (let i = 0; i < n; i++) { if (!G.paused) G.update(1 / 60); if (f && f(i)) return true; } return false; };
  }, [disc, track]);
  for (let i = 0; i < 60; i++) { await L.sim(p, 1, { drawEvery: 0, auto: true }); if (await p.evaluate(() => { const G = NASDES.Game; return G.race.state === 'green' && G.time - G.race.greenTime > 8; })) break; }
  return o;
}
const end = async (o, t) => { ok(!o.errs.length, t + 'aucune erreur de page' + (o.errs.length ? ' : ' + o.errs[0] : '')); await o.ctx.close(); };

async function arrivee(br) {
  const o = await race(br, 'gp', 'riviera'), t = '[arrivée] ';
  const r = await o.page.evaluate(() => {
    const G = NASDES.Game, P = G.player, R = G.race, foe = G.order.find((c) => c !== P), A = {};
    R.laps = 1; const line = (c, back, lat) => { c.place(Track.wrap(-back), lat); c.vx = Math.sin(c.th) * 45; c.vz = Math.cos(c.th) * 45; c.dist = Track.total - back; c.prevS = c.pj.s; c.lapIdx = 0; c.secIdx = 2; };
    line(foe, 60, -3); pas(90, () => foe.finished); A.foe = foe.finishPos;
    foe.dmg = 100; foe.out = true; pas(5); G.tow(foe); line(P, 60, 3); pas(120, () => P.finished); A.me = P.finishPos;
    pas(20); P.flip = { t: 0, dur: 1, roll: Math.PI, lift: 1.5, roof: true }; pas(900);
    A.foeRank = foe.rank; A.gap = G.gapText(foe); A.rank = P.rank; A.roof = !!P.roof; A.title = document.getElementById('resTitle').textContent; A.myGap = G.gapText(P); A.res = document.getElementById('results').classList.contains('on');
    return A;
  });
  ok(r.foe === 1 && r.foeRank === 1, t + 'adversaire arrivé premier puis évacué : toujours P' + r.foeRank);
  ok(r.gap !== 'ABD', t + 'il n\'est pas noté en abandon (' + r.gap + ')');
  ok(r.me === 2 && r.roof && r.rank === 2, t + 'joueur arrivé P' + r.me + ' puis sur le toit : toujours P' + r.rank);
  ok(r.res && !/ABANDON/.test(r.title) && r.myGap !== 'ABD', t + 'résultats : « ' + r.title + ' », ' + r.myGap);
  await end(o, t);
}
async function epave(br) {
  const o = await race(br, 'stock', 'inter'), t = '[épave] ';
  const r = await o.page.evaluate(() => {
    const G = NASDES.Game, c = G.order.find((x) => x !== G.player); c.dmg = 100; c.out = true; let min = 0, stop = 0;
    pas(900, (i) => { min = Math.min(min, c.vf); if (!stop && Math.abs(c.vf) < 0.3) stop = i; return c.gone; }); return { min, stop: stop / 60, vf: c.vf };
  });
  ok(r.stop > 0 && r.min > -0.5, t + 'elle s\'arrête en ' + r.stop.toFixed(1) + ' s, marche arrière au plus ' + (-r.min * 3.6).toFixed(0) + ' km/h');
  await end(o, t);
}
async function flash(br) {
  const o = await race(br, 'gt', 'col'), t = '[flashback] ';
  const r = await o.page.evaluate(() => {
    const G = NASDES.Game, P = G.player, A = {}, pit = document.getElementById('tvPit'), radio = document.getElementById('radio');
    const back = (s) => { Flashback.open(); pas(6); const t0 = Flashback.ring[0].rt, h = document.getElementById('fbSeek'); h.value = 1000 * (Replay.length - s - t0) / (Replay.length - t0); h.dispatchEvent(new Event('input')); h.dispatchEvent(new Event('change')); Flashback.resume(); ia(); };
    const ia = () => { const f = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); }; P.ctrl = f; G.playerCtrl = f; }; ia();
    /* choc, message de l'ingénieur, puis retour avant le choc */
    pas(400); const clean = P.dmg; hitCar(P, 60, 0, 2, 0, -1); pas(20); Chatter.radio('essai', null, 3, { ask: true, text: 'Gros choc devant toi' }); pas(10); A.said = radio.classList.contains('on'); back(3);
    A.dmg = P.dmg - clean; A.radio = radio.classList.contains('on'); A.blink = !CarMap.fbState || Object.values(CarMap.fbState().blink).some((x) => x > G.time); A.last = Chatter.fbState ? Math.max(...Object.values(Chatter.fbState().last)) - Chatter.state.t : 99;
    /* arrêt au stand, puis retour avant l'arrêt */
    { const v = 30; P.place(Track.wrap(CFG.pit.takeS - 40), CFG.pit.lat > 0 ? 2 : -2); P.vx = Math.sin(P.th) * v; P.vz = Math.cos(P.th) * v; P.vf = P.vs = v; P.dist += Track.wrapDelta(P.pj.s, P.prevS); P.prevS = P.pj.s; }
    G.pitReq = true; A.served = pas(9000, () => P.pit && P.pit.stage === 'service'); pas(80); A.t1 = pit.textContent; back(4); A.min = 0;
    A.again = pas(2400, () => { if (pit.classList.contains('on')) { const m = /[−-]?\d+[,.]\d/.exec(pit.textContent); if (m) A.min = Math.min(A.min, parseFloat(m[0].replace('−', '-').replace(',', '.'))); } return !P.pit; }); A.st = P.pit ? P.pit.stage : ''; return A;
  });
  ok(r.said && !r.radio, t + 'le message d\'un choc effacé ne reste pas à l\'écran');
  ok(Math.abs(r.dmg) < 0.01 && !r.blink, t + 'le schéma des dégâts ne clignote plus pour un choc effacé');
  ok(r.last <= 0, t + 'la radio peut reparler tout de suite');
  ok(r.served && r.again && r.min === 0, t + 'arrêt au stand rejoué : chrono jamais négatif (plus petit : ' + r.min + ' s' + (r.served ? '' : ', arrêt pas servi') + (r.again ? '' : ', pas ressorti : ' + r.st) + ')');
  await end(o, t);
}
async function suites(br, disc, track, seed) {
  const o = await race(br, disc, track), t = '[' + disc + ', suites] ';
  const r = await o.page.evaluate((seed) => {
    const G = NASDES.Game, P = G.player, rnd = mulberry32(seed), log = [], bad = {};
    const look = () => { for (const c of G.cars) { if (c.absent || c.gone) continue; if (!isFinite(c.x + c.z + c.vx + c.vz + c.th + c.dist)) bad['valeur fausse'] = log.join(' > ');
      if (!Flashback.on && !c.flip && c.group.position.y - Track.heightAt(c.pj.bank, c.pj.lat) - Track.elevAt(c.pj.s) > 6) bad['voiture en l\'air'] = log.join(' > '); } if (new Set(G.order.map((c) => c.rank)).size !== G.order.length) bad['deux voitures à la même place'] = log.join(' > '); };
    const ACT = { choc: () => hitCar(P, 25, 0, 2, 0, -1), tonneau: () => { P.flip = { t: 0, dur: 1.6, roll: Math.PI * 2, lift: 2, roof: false }; }, replacer: () => G.replacePlayer(), pause: () => { G.setPause(true); G.setPause(false); }, camera: () => { ChaseCam.mode = (ChaseCam.mode + 1) % 4; },
      flashback: () => { if (Flashback.on || Flashback.open()) { pas(6); Flashback.resume(); } } }, K = Object.keys(ACT);
    for (let i = 0; i < 14 && G.race.state === 'green'; i++) { const a = K[Math.floor(rnd() * K.length)]; log.push(a); ACT[a](); pas(30 + Math.floor(rnd() * 120), () => { look(); }); }
    return { n: log.length, bad };
  }, seed);
  ok(r.n > 5 && !Object.keys(r.bad).length, t + r.n + ' actions de suite sans défaut' + (Object.keys(r.bad).length ? ' : ' + JSON.stringify(r.bad) : ''));
  await end(o, t);
}
(async () => {
  const br = await L.browser();
  await Promise.all([arrivee(br), epave(br), flash(br)]);
  await Promise.all([suites(br, 'rx', 'rx2', 3), suites(br, 'gt', 'monts', 5)]);
  await L.close(br);
  console.log(fails.length ? fails.length + ' ÉCHEC(S)' : 'TOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

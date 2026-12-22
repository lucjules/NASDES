/* Flashback proposé quand la voiture du joueur est hors course (15zzl-flashback.js, Game.updateCaution).
   Cas : 1 · abandonner → course terminée, célébration et résultats ; 2 · reprendre → course au vert, voiture remise en état ;
   3 · la course se termine dans le même pas (temps limite ; derby, où la voiture détruite finit la partie) → pas de flashback par-dessus
   l'arrivée : la fin s'enchaîne seule. Avant, l'écran du flashback s'ouvrait au milieu du pas et l'arrivée restait bloquée derrière.
   Usage : node tools/harness/flashback.js */
const L = require('./lib.js');
const fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };
const SAVE = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { qualy: 0, tvintro: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) };
async function one(br, name, disc, track, what) {
  const o = await L.open(br, 'fixedres=1&seed=1', { storage: SAVE }), p = o.page;
  await p.waitForTimeout(600);
  await p.evaluate(([d, t]) => {
    const G = NASDES.Game; G.hideTitle(); G.endSpecial(); G.setMode('quick'); G.trackOverride = t; G.raceDiscId = d;
    G.startRace(21); G.race.laps = 6; G.race.state = 'menu'; G.beginRace(); if (typeof Tele !== 'undefined') Tele.skip();
  }, [disc, track]);
  for (let i = 0; i < 40; i++) { await L.sim(p, 1, { drawEvery: 0, auto: true }); if (await p.evaluate(() => { const G = NASDES.Game; return G.race.state === 'green' && G.time - G.race.greenTime > 8; })) break; }
  const r = await p.evaluate((what) => {
    const G = NASDES.Game, P = G.player, R = G.race, st = () => ({ state: R.state, fb: Flashback.on, rep: Replay.on.v, out: P.out, dmg: Math.round(P.dmg), endT: R.endT, pod: !!Podium.on, res: document.getElementById('results').classList.contains('on') });
    const A = { why: Flashback.why() };
    P.dmg = 100; P.out = true; P.stillT = 2.1; P.vx = P.vz = 0;          // épave à l'arrêt depuis deux secondes : le moment où le flashback est proposé
    if (what === 'limit') { const u = Rules.update; Rules.update = function () { const x = u.apply(this, arguments); Rules.update = u; G.onTimeLimit(); return x; }; }
    for (let k = 0; k < 4; k++) G.update(1 / 60);
    A.open = st(); if (Flashback.on) { if (what === 'resume') Flashback.resume(); else if (what !== 'limit') Flashback.close(true); }          /* temps limite : on laisse l'écran ouvert, comme un joueur qui attend */
    for (let i = 0; i < 300; i++) G.update(1 / 60); A.end = st(); A.pos = P.finishPos; A.der = P.derbyOut; return A;
  }, what);
  const t = '[' + name + '] ', e = r.end;
  ok(r.why === '', t + 'flashback possible à ce moment' + (r.why ? ' : ' + r.why : ''));
  if (what === 'cancel' || what === 'resume') ok(r.open.fb && r.open.state === 'green', t + 'le flashback est proposé avant l\'abandon');
  else ok(!r.open.fb && !r.open.rep && r.open.state === 'finished', t + 'la course est finie : pas de flashback par-dessus');
  if (what === 'resume') ok(e.state === 'green' && !e.fb && !e.rep && !e.out && e.dmg < 100, t + 'reprise : course au vert, voiture en état (' + e.dmg + ' % de dégâts)');
  else ok(e.state === 'finished' && !e.rep && e.endT > 4 && e.pod && e.res, t + 'arrivée, célébration et résultats s\'enchaînent (' + e.endT.toFixed(1) + ' s après l\'arrivée)');
  if (what === 'derby') ok(r.der && r.pos > 1, t + 'la voiture détruite garde sa place d\'éliminée (P' + r.pos + ')');
  ok(!o.errs.length, t + 'aucune erreur de page' + (o.errs.length ? ' : ' + o.errs[0] : ''));
  await o.ctx.close();
}
(async () => {
  const br = await L.browser();
  await Promise.all([one(br, 'stock-car, abandonner', 'stock', 'short', 'cancel'), one(br, 'stock-car, reprendre', 'stock', 'short', 'resume')]);
  await Promise.all([one(br, 'stock-car, temps limite', 'stock', 'short', 'limit'), one(br, 'derby, voiture détruite', 'derby', 'eight', 'derby')]);
  await L.close(br);
  console.log(fails.length ? fails.length + ' ÉCHEC(S)' : 'TOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

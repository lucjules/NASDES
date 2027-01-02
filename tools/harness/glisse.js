#!/usr/bin/env node
'use strict';
/* Problèmes de conception, lot 1 (docs/CONCEPTION.md) : on peut vraiment glisser, et chaque catégorie a son réservoir.
   A. Drift, commandes du joueur (Facile et Réaliste) : volant + frein met la voiture en travers, elle y reste gaz ouverts, un contre-braquage
      la fait passer de l'autre côté, volant droit et gaz coupés la remettent en ligne.
   B. Terre et rallycross : en virage, la caisse prend un angle visible ; en ligne droite, aucun.
   C. Drift en course : l'adversaire marque ses points avec un vrai angle de caisse.
   D. Réservoirs : taille par catégorie, même durée d'un plein ; jauge affichée quand elle sert, jamais en Formule électrique. Kart à boîte.
   Usage : node tools/harness/glisse.js   Code de sortie 1 s'il y a un échec. */
const L = require('./lib.js');
(async () => {
  const br = await L.browser(), storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, phys: 1 }, meta: { tuto: 1 } }) };
  const { page, errs } = await L.open(br, 'menu=0&fixedres=1&seed=3', { storage });
  await page.waitForFunction(() => !Game._loadHold, null, { timeout: 60000 });
  let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'OK     ' : 'ÉCHEC  ') + t); };
  const angles = await page.evaluate(() => {
    const G = Game, DT = 1 / 60, out = [];
    for (const phys of [0, 1]) for (const [id, t] of [['drift', 'drift'], ['sprint', 'dirt'], ['midget', 'dirt'], ['dirt', 'dirt'], ['rx', 'rx1'], ['mower', 'lawn']]) {
      G.profile.opt.phys = phys; G.raceDiscId = id; G.trackOverride = t; G.startRace(3); setPhysMode(phys);
      const p = G.player, walls = collideWalls, surf = Track.surfaceAt, terre = Track.dirtAt; if (id === 'rx') Track.dirtAt = () => true;          // rallycross : la partie en terre du circuit
      collideWalls = () => {}; Track.surfaceAt = () => 0;          // grand terrain plat : seule la conduite est jugée
      const run = (v0, sec, cmd) => {
        p.resetDamage(); p.tire = 0; p.tt = 95; p.place(0, 0); p.pit = null; p.hold = false; p.touchT = 0; p.vx = Math.sin(p.th) * v0; p.vz = Math.cos(p.th) * v0; const a = [];
        for (let i = 0; i < sec * 60; i++) { const [g, b, s] = cmd(i / 60); p.thr = g; p.brk = b; p.steer += (s - p.steer) * (1 - Math.exp(-DT / 0.09)); stepCar(p, DT); a.push(normAngle(p.th - Math.atan2(p.vx, p.vz)) * 57.3); }
        return a;
      };
      const v = DISC[id].k.vMax * CFG.carBase.vMax * (id === 'mower' ? 0.8 : 0.38), at = (a, s) => Math.round(a[Math.round(s * 60) - 1]), o = { id, phys };
      if (id === 'drift') { const a = run(v, 7, (t) => (t < 0.4 ? [0, 1, 1] : t < 3 ? [1, 0, 0.4] : t < 3.6 ? [1, 0, -1] : t < 5 ? [1, 0, -0.5] : [0, 0, 0])); o.tenu = Math.round(Math.min(...a.slice(60, 178))); o.autre = at(a, 5); o.fin = at(a, 7); }
      else { const a = run(v, 3, () => [1, 0, 1]), d = run(v, 2, () => [1, 0, 0]); o.virage = at(a, 1.5); o.droit = at(d, 2); }
      collideWalls = walls; Track.surfaceAt = surf; Track.dirtAt = terre; out.push(o);
    }
    return out;
  });
  for (const o of angles) {
    const m = o.phys ? 'Réaliste' : 'Facile';
    if (o.id === 'drift') ok(o.tenu >= 25 && o.autre <= -25 && Math.abs(o.fin) <= 5, 'A. drift · ' + m + ' : tenu ' + o.tenu + '°, de l\'autre côté ' + o.autre + '°, remis en ligne ' + o.fin + '°');
    else ok(o.virage >= 12 && o.virage <= 45 && Math.abs(o.droit) <= 1, 'B. ' + o.id + ' · ' + m + ' : ' + o.virage + '° en virage, ' + o.droit + '° en ligne droite');
  }
  const race = await page.evaluate(() => {
    const G = Game; Save.quick.last.drf = 1; G.raceDiscId = 'drift'; G.trackOverride = 'roads'; G.startRace(3); AI.make(G.player, G.rng, 0, false); G.player.ctrl = (c, dt) => AI.control(c, dt, G);
    let m = 0; const c = G.cars.find((x) => x !== G.player && !x.absent); for (let i = 0; i < 60 * 60; i++) { G.update(1 / 60); if (Math.hypot(c.vx, c.vz) > 14) m = Math.max(m, Math.abs(normAngle(Math.atan2(c.vx, c.vz) - c.th)) * 57.3); } return { m: Math.round(m), pts: c.driftPts, moi: G.player.driftPts };
  });
  ok(race.m >= 25 && race.pts > 100 && race.moi > 100, 'C. drift en course : adversaire ' + race.m + '° au plus, ' + race.pts + ' points (toi en pilote automatique : ' + race.moi + ')');
  const tanks = await page.evaluate(() => { const G = Game, vu = () => getComputedStyle(document.getElementById('fuel')).display !== 'none', marge = () => { const per = Strat.lapFuel(G, G.player); return per > 0 ? +(G.player.fuel / per - Strat.left(G, G.player)).toFixed(1) : 99; }; return DISCIPLINES.map((d) => { G.raceDiscId = d.id; G.trackOverride = d.tracks[0]; G.startRace(3); G.updateHud(1); return { id: d.id, t: FUEL.tank, own: d.id in FUEL.TANK, s: Math.round(FUEL.tank / FUEL.lps), plein: G.cars.every((c) => c.absent || c.fuel <= FUEL.tank + 1e-6), hud: vu(), el: !!d.energy, r: Gearbox.n(G.player), rf: !RaceK.noRefuel && Sport.of(G).stops === 'plan', marge: marge(), menu: MFD.infoOf(G, 2).includes(T('Marge à l\'arrivée')),
      juste: (() => { const per = Strat.lapFuel(G, G.player); G.player.fuel = Math.min(G.player.fuel, per * (Strat.left(G, G.player) + 0.8)); G.updateHud(1); return vu(); })() }; }); });
  const T = Object.fromEntries(tanks.map((x) => [x.id, x]));
  ok(tanks.every((x) => (x.own || x.el) && x.s === 300 && x.plein), 'D. chaque catégorie a son réservoir, et un plein dure le même temps : ' + tanks.map((x) => x.id + ' ' + x.t).join(', '));
  ok(T.kart.t < 12 && T.mower.t < 8 && T.gp.t > 120, 'D. kart ' + T.kart.t + ' L, tondeuse ' + T.mower.t + ' L, Grand Prix ' + T.gp.t + ' L');
  /* écran de course (docs/ECRAN.md) : une jauge seulement quand elle sert. Ravitaillement permis : toujours ; sinon, quand la marge à l'arrivée devient juste. Le menu rapide (page Moteur) la donne partout.
     Jamais en Formule électrique ni en derby (ni tour ni stand, l'essence ne dit rien) */
  const sans = (x) => x.el || x.id === 'derby', faux = tanks.filter((x) => (sans(x) ? x.hud || x.juste : !x.juste || !x.menu || x.hud !== (x.rf || x.marge < 1.5)));
  ok(!faux.length && tanks.some((x) => x.rf) && tanks.some((x) => !x.rf && !x.hud), 'D. carburant : toujours affiché si l\'on peut ravitailler, sinon dès que la marge est juste ; partout dans le menu rapide ; jamais en Formule électrique ni en derby' + faux.map((x) => ' · ' + x.id + ' ' + JSON.stringify([x.rf, x.marge, x.hud, x.juste, x.menu])).join(''));
  ok(T.kart.r === 6, 'D. kart à boîte : ' + T.kart.r + ' rapports');
  for (const e of errs) { bad++; console.log('ÉCHEC  erreur de page : ' + e); }
  console.log(bad ? bad + ' échec(s)' : 'TOUT PASSE'); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

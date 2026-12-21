#!/usr/bin/env node
'use strict';
/* Audit 8 · reprise de piste prudente (10-ai.js). Scénario, sur les premières lignes droites de chaque circuit : une épave lente
   (gaz limités à 10 %), tournée vers la piste à 40°, soit dans le bac à gravier (« gravier », 3,5 m au-delà du bord), soit sur le bord
   de la piste (« bord », 0,3 m en dedans), et une voiture lancée 120 m derrière. Chaque scénario est rejoué sans épave (même placement,
   épave à l'autre bout du circuit) : c'est la référence de vitesse. On veut :
   · aucun choc ;
   · l'épave ne s'avance pas vers le milieu tant que la voiture lancée n'est pas passée : au plus 1,6 m, ou jusqu'au bord de la piste
     (1 m à l'intérieur de la bordure, où elle reprend de la vitesse), puis revient sur la piste ;
   · la voiture lancée passe dans les 8 s ; épave dans le gravier : elle garde au moins 80 % de sa vitesse mini de référence ;
     épave sur la piste (« bord », ou « mur » quand un mur l'y a renvoyée) : elle peut ralentir, pas s'arrêter (au moins 30 %) ; sous neutralisation (drapeau jaune), la vitesse ne compte pas.
   Usage : node tools/audit/reprise.js [--pairs=hyper:vallon,gp:road,gt:road,stock:inter,kart:kart2] [--n=4] [--root=chemin du jeu]
   (--root : un autre exemplaire du jeu, par exemple une copie de travail de l'ancienne version, pour comparer) */
const path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const root = path.resolve(arg('root', path.join(__dirname, '../..'))), L = require(path.join(root, 'tools/harness/lib.js'));
const pairs = arg('pairs', 'hyper:vallon,gp:road,gt:road,stock:inter,kart:kart2').split(',').map((x) => x.split(':')), N = +arg('n', 4);
(async () => {
  const br = await L.browser(), storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, phys: 0 } }) };
  let bad = 0, tot = 0, hits = 0;
  for (const [disc, tid] of pairs) {
    const { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&seed=1', { storage });
    const r = await page.evaluate(([disc, tid, N]) => {
      const G = NASDES.Game, T = NASDES.Track, AI = NASDES.AI;
      G.raceDiscId = disc; G.trackOverride = tid; G.startRace(1); G.race.laps = 30;
      AI.make(G.player, G.rng, 0, false); const auto = (c, d) => AI.control(c, d, G); G.player.ctrl = auto; G.playerCtrl = auto;
      for (let i = 0; i < 60 * 30; i++) G.update(1 / 60);
      const HW = T.HW, Lt = T.total, dth = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      const straight = []; for (let s = 0; s < Lt; s += 20) { const f0 = T.frame(s, {}); let ok = true; for (let d = 20; d <= 260 && ok; d += 20) ok = dth(T.frame(s + d, {}).th, f0.th) < 0.12; if (ok && !straight.some((x) => Math.abs(T.wrapDelta(x, s)) < 300)) straight.push(s); }
      const K = G.cars[4], F = G.cars[5], rest = G.cars.filter((c) => c !== K && c !== F && !c.absent), gapR = Math.min(25, 0.35 * Lt / rest.length);
      const run = (s0, wreck, lat0) => {
        rest.forEach((c, j) => c.place(s0 - 0.3 * Lt - gapR * j, (j % 2 ? 1 : -1) * 2.5));          // le reste du plateau, groupé derrière
        const sK = wreck ? s0 + 120 : s0 + 0.5 * Lt; K.place(sK, lat0); K.resetDamage(); F.resetDamage(); K.dz.f = 40; K.dz.l = 38; K.dmg = 78;
        const f = T.frame(sK, {}); K.th = f.th + 0.7; K.vx = 4 * Math.sin(K.th); K.vz = 4 * Math.cos(K.th);
        const v0 = Math.min(68, 0.85 * carPerf(F, {}).vMax); F.place(s0, -HW * 0.55); F.vx = v0 * Math.sin(F.th); F.vz = v0 * Math.cos(F.th);
        K.ctrl = (c, dt) => { AI.control(c, dt, G); c.thr = Math.min(c.thr, 0.1); }; K.ai.lat = -HW * 0.4; K.ai.rec = false; F.ai.lat = -HW * 0.55;
        const d0 = K.dmg + F.dmg; let hit = false, minD = 1e9, kIn = -99, kSet = null, passT = null, fMin = 1e9, caut = false;
        for (let i = 0; i < 60 * 8; i++) {
          G.update(1 / 60);
          if (i === 18) kSet = K.pj.lat;          // 0,3 s : l'épave posée (un mur a pu la repousser)
          minD = Math.min(minD, Math.hypot(K.x - F.x, K.z - F.z)); if (K.dmg + F.dmg > d0 + 2) hit = true;
          const past = T.wrapDelta(F.pj.s, wreck ? K.pj.s : s0 + 120) > 0;
          if (passT == null) { if (i >= 18) kIn = Math.max(kIn, K.pj.lat); fMin = Math.min(fMin, Math.hypot(F.vx, F.vz)); if (G.race.flag === 'yellow') caut = true; if (past) passT = i / 60; }
        }
        return { s0, v0: +v0.toFixed(0), hit, minD: +minD.toFixed(1), passT, kSet: +kSet.toFixed(1), kIn: +kIn.toFixed(1), fMin: +fMin.toFixed(1), kEnd: +K.pj.lat.toFixed(1), caut };
      };
      const out = [];
      for (const s0 of straight.slice(0, N)) for (const [pl, lat0] of [['gravier', -(HW + 3.5)], ['bord', -(HW - 0.3)]]) { const ref = run(s0, false, lat0), o = run(s0, true, lat0); o.fRef = ref.fMin; o.pl = pl; out.push(o); }
      return { HW, Lt, out };
    }, [disc, tid, N]);
    for (const o of r.out) {
      if (o.pl === 'gravier' && Math.abs(o.kSet) < r.HW + 0.5) o.pl = 'mur';          // ovale : le mur l'a renvoyée sur la piste
      const why = [], kMin = o.pl === 'gravier' ? 0.8 : 0.3;
      if (o.hit) { why.push('choc'); hits++; }
      if (o.passT == null) why.push('la voiture lancée n\'a pas passé l\'épave');
      else if (o.kIn > Math.max(o.kSet + 1.6, -(r.HW - 1) + 0.3)) why.push('épave avancée vers la piste avant le passage (' + o.kSet + ' → ' + o.kIn + ')');
      if (!o.caut && o.fMin < kMin * o.fRef) why.push('voiture lancée ralentie à ' + o.fMin + ' m/s (' + o.fRef + ' sans épave)');
      if (o.kEnd < -(r.HW + 1)) why.push('épave restée hors de la piste (' + o.kEnd + ')');
      tot++; if (why.length) bad++;
      console.log((why.length ? 'ÉCHEC ' : 'ok    ') + disc + ' · ' + tid + ' · s ' + o.s0 + ' · ' + o.pl.padEnd(7) + ' · lancée ' + o.v0 + ' m/s, mini ' + o.fMin + ' (sans épave ' + o.fRef + ')' + (o.caut ? ' sous neutralisation' : '') + ' · passage ' + (o.passT == null ? '—' : o.passT.toFixed(1) + ' s') + ' · épave ' + o.kSet + ' → ' + o.kIn + ' avant le passage (bord ' + (-r.HW) + '), ' + o.kEnd + ' à la fin · écart mini ' + o.minD + ' m' + (why.length ? ' · ' + why.join(', ') : ''));
    }
    if (errs.length) { bad++; console.log('ÉCHEC ' + disc + ' : erreurs de page ' + errs.slice(0, 2).join(' / ')); }
    await ctx.close();
  }
  console.log('\n' + tot + ' scénarios · ' + hits + ' choc(s) · ' + bad + ' échec(s)');
  process.exit(bad ? 1 : 0);
})();

#!/usr/bin/env node
'use strict';
/* Audit 8 (lot E) · direction faussée après un choc (car.pull, 05-car.js : jusqu'à 22 % du volant, 25 % avec une crevaison).
   Scénario : en course, au drapeau vert, une voiture d'IA sur deux reçoit une direction faussée de ±0,2 (la moitié tire à gauche,
   l'autre à droite) ; les autres restent saines. 150 s de course, puis on compare les deux groupes, voiture par voiture :
   temps hors de la piste (herbe, gravier), sorties, chocs contre un mur, contacts, voitures détruites, distance parcourue.
   Avant la correction (lot E), l'IA ne tenait pas le volant contre la tirée et prévoyait ses virages comme une voiture saine :
   5,6 s hors piste, 2,6 sorties et 3,8 chocs contre un mur par voiture en 150 s (saines : 0,3 s, 0,1 et 0,25), 7 voitures détruites
   sur 116, 14 % de distance en moins. On veut :
   · hors piste : au plus 0,8 s de plus que les voitures saines ; chocs contre un mur : au plus 0,3 de plus ;
   · voitures détruites : au plus 2 de plus que les saines (une course de Grand Prix en détruit une de temps en temps, saine ou non : un tirage sur trois,
     mesuré sur cinq graines ; « aucune » tombait au hasard) ;
   · distance : au moins 94 % de celle des voitures saines (une voiture tordue va un peu moins vite en virage, pas beaucoup).
   Usage : node tools/audit/direction.js [--pairs=gp:road,gt:road,stock:inter,gt:vallon,gp:urbain,hyper:sarthe] [--seeds=1,2]
           [--pull=0.2] [--sec=150] [--root=chemin du jeu] (--root : un autre exemplaire du jeu, pour comparer) */
const path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const root = path.resolve(arg('root', path.join(__dirname, '../..'))), L = require(path.join(root, 'tools/harness/lib.js'));
const pairs = arg('pairs', 'gp:road,gt:road,stock:inter,gt:vallon,gp:urbain,hyper:sarthe').split(',').map((x) => x.split(':'));
const seeds = arg('seeds', '1,2').split(',').map(Number), PULL = +arg('pull', 0.2), SEC = +arg('sec', 150);
(async () => {
  const br = await L.browser(), storage = { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, qv: 3, phys: 0 } }) };
  const all = []; let errN = 0;
  const agg = (a) => { const s = (k) => a.reduce((x, y) => x + y[k], 0) / Math.max(1, a.length); return { n: a.length, off: s('off'), exc: s('exc'), wall: s('wall'), cc: s('cc'), out: a.filter((x) => x.out).length, dist: s('dist') }; };
  const fmt = (g) => g.n + ' voit. · hors piste ' + g.off.toFixed(2) + ' s · sorties ' + g.exc.toFixed(2) + ' · murs ' + g.wall.toFixed(2) + ' · contacts ' + g.cc.toFixed(2) + ' · détruites ' + g.out + ' · distance ' + Math.round(g.dist) + ' m';
  for (const [disc, tid] of pairs) for (const seed of seeds) {
    const { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&seed=' + seed, { storage, timeout: 240000 });
    const r = await page.evaluate(([disc, tid, seed, PULL, SEC]) => {
      const G = NASDES.Game, T = NASDES.Track, AI = NASDES.AI;
      G.raceDiscId = disc; G.trackOverride = tid; G.startRace(seed);
      AI.make(G.player, G.rng, 0, false); const auto = (c, d) => AI.control(c, d, G); G.player.ctrl = auto; G.playerCtrl = auto;
      for (let i = 0; i < 60 * 150 && !(G.race.state === 'green' && !G.race.formation && !G.race.rolling && G.time - (G.race.greenTime || 0) > 20); i++) G.update(1 / 60);
      G.race.laps = Math.max(G.race.laps, 40);          // personne n'arrive pendant la mesure
      const cars = G.cars.filter((c) => c !== G.player && !c.absent && !c.out && !c.gone);
      const M = new Map();
      cars.forEach((c, i) => { const pl = i % 2 ? (i % 4 === 1 ? PULL : -PULL) : 0; c.pull = pl; M.set(c, { pl, off: 0, exc: 0, wall: 0, cc: 0, prevOff: false, dist: 0, prevS: c.pj.s, out: 0 }); });
      /* chocs : lus dans la file des impacts juste avant leur traitement (un banc peut le faire ; le jeu, lui, n'est pas modifié) */
      const pi = G.processImpacts; G.processImpacts = function (dt) { for (const ev of Impacts) { const a = M.get(ev.a), b = ev.b && M.get(ev.b); if (!ev.b) { if (a) a.wall++; } else { if (a) a.cc++; if (b) b.cc++; } } return pi.call(this, dt); };
      for (let i = 0; i < 60 * SEC; i++) {
        G.update(1 / 60);
        for (const [c, m] of M) {
          if (c.out || c.gone) { m.out = 1; continue; }
          const off = c.surface >= 2 && !c.pit; if (off) m.off += 1 / 60; if (off && !m.prevOff) m.exc++; m.prevOff = off;
          const ds = T.wrapDelta(c.pj.s, m.prevS); if (Math.abs(ds) < 50) m.dist += ds; m.prevS = c.pj.s;
        }
      }
      G.processImpacts = pi;
      return [...M.values()].map((m) => ({ pl: m.pl, off: m.off, exc: m.exc, wall: m.wall, cc: m.cc, out: m.out, dist: m.dist }));
    }, [disc, tid, seed, PULL, SEC]);
    if (errs.length) { errN += errs.length; console.log('  erreurs de page : ' + errs.slice(0, 3).join(' | ')); }
    all.push(...r); await ctx.close();
    console.log(disc + ':' + tid + ' graine ' + seed + ' · tirée : ' + fmt(agg(r.filter((x) => x.pl))) + '  |  saines : ' + fmt(agg(r.filter((x) => !x.pl))));
  }
  const P = agg(all.filter((x) => x.pl)), S = agg(all.filter((x) => !x.pl));
  console.log('TOTAL · tirée : ' + fmt(P)); console.log('TOTAL · saines : ' + fmt(S));
  const fails = [], ok = (name, cond, info) => { console.log((cond ? '  OK    ' : '  ÉCHEC ') + name + (info ? ' · ' + info : '')); if (!cond) fails.push(name); };
  ok('hors piste : au plus 0,8 s de plus que les saines', P.off <= S.off + 0.8, P.off.toFixed(2) + ' s contre ' + S.off.toFixed(2) + ' s');
  ok('chocs contre un mur : au plus 0,3 de plus que les saines', P.wall <= S.wall + 0.3, P.wall.toFixed(2) + ' contre ' + S.wall.toFixed(2));
  ok('voitures détruites : au plus 2 de plus que les saines', P.out <= S.out + 2, P.out + ' contre ' + S.out);
  ok('distance : au moins 94 % des saines', P.dist >= 0.94 * S.dist, (100 * P.dist / Math.max(1, S.dist)).toFixed(1) + ' %');
  ok('aucune erreur de page', errN === 0, errN ? errN + ' erreurs' : '');
  console.log(fails.length ? 'ÉCHECS : ' + fails.join(' ; ') : 'TOUT PASSE');
  await br.close(); process.exit(fails.length ? 1 : 0);
})();

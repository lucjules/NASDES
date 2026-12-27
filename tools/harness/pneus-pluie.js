#!/usr/bin/env node
'use strict';
/* Banc des pneus pluie du joueur (docs/ECRAN.md, docs/PISTE.md). Usage : node tools/harness/pneus-pluie.js
   En kart, en Grand Prix, en GT et en stock-car routier : sans choix du joueur, l'arrêt monte la gomme qu'il faut ; le menu rapide la montre ;
   un choix fait à l'avance tient ; un choix devenu mauvais parce que le temps a changé ne tient pas. Sortie 1 si un contrôle échoue. */
const L = require('./lib.js');
const fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); };

async function arret(br, disc, track) {
  const { page, errs, ctx } = await L.open(br, 'menu=0&fixedres=1&seed=7', { storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 1, phys: 1 }, meta: { tuto: 1 } }) } });
  const r = await page.evaluate(([d, t]) => {
    const G = NASDES.Game, W = Weather, p = G.player, o = {};
    G.setMode('quick'); Object.assign(Save.quick.last, { field: 12, weather: 0, laps: 3, phys: 1 }); G.raceDiscId = d; G.trackOverride = t; G.startRace(7);
    const R = G.race; R.state = 'green'; R.greenTime = G.time; R.laps = 12;
    const ciel = (eau) => { W.wet = eau; W.dry = 0; W.rain = eau > 0.3 ? 0.9 : 0; W.plan.rainAt = eau > 0.3 ? 0 : -1; W.plan.rainEnd = eau > 0.3 ? 1e6 : -1; };
    const suit = () => { for (let i = 0; i < 4; i++) Strat.autoComp(G); return G.plan.comp; }, stand = () => { suit(); G.plan.tyres = 4; p.pit = null; G.repair(p); return p.comp; };
    const ligne = () => { const x = MFD.rowsOf(G, 0).find((y) => y.label === T('Gomme')); return x ? x.val.replace(/<[^>]*>/g, '') : ''; };
    ciel(0); o.sec = suit(); ciel(0.9); o.pluie = suit(); o.ligne = ligne(); o.monte = stand();
    ciel(0); o.seche = stand();
    G.planAct('comp:3'); o.avance = suit(); ciel(0.9); o.averse = stand();                       // pluie prévue par le joueur : gardée au sec, montée sous l'averse
    ciel(0); stand(); G.planAct('comp:1'); ciel(0.9); o.oubli = stand();                         // slicks choisis avant l'averse : l'équipe corrige
    ciel(0.9); G.planAct('comp:1'); o.pari = suit();                                             // slicks choisis sous la pluie : c'est son pari
    return o;
  }, [disc, track]);
  const n = disc + ' · ' + track;
  ok(r.sec !== 3 && r.pluie === 3 && r.monte === 3, n + ' : pneus pluie montés sous l\'averse');
  ok(/Pluie/.test(r.ligne), n + ' : le menu dit quels pneus (« ' + r.ligne + ' »)');
  ok(r.seche !== 3, n + ' : slicks quand la piste est sèche');
  ok(r.avance === 3 && r.averse === 3, n + ' : pneus pluie préparés avant l\'averse');
  ok(r.oubli === 3, n + ' : vieux choix de slicks corrigé'); ok(r.pari !== 3, n + ' : slicks choisis sous la pluie gardés');
  ok(!errs.length, n + ' : aucune erreur de page' + (errs[0] ? ' : ' + errs[0] : '')); await ctx.close();
}
(async () => {
  const br = await L.browser();
  for (const [d, t] of [['kart', 'kart7'], ['gp', 'road'], ['gt', 'vallon'], ['stock', 'road']]) await arret(br, d, t);
  await br.close(); L.close(); console.log(fails.length ? 'ÉCHEC (' + fails.length + ')' : 'TOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

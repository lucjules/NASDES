'use strict';
/* =====================================================================
   15zu. FORMATS DE L'OVALE (plan 2027, lot 8)
   - offres d'écuries en fin de saison d'histoire (Hist.offers, Hist.renew : appelés par G.showSeason de 15zq) ;
   - phase finale de l'Élite (saison avec S.po) : après la manche S.po.after, les S.po.n premiers repartent à
     S.po.base points + S.po.win par victoire ; les autres gardent leurs points (moins de 1000) et ne peuvent plus
     être titrés ;
   - voiture repêchée : à chaque relance après un accident, la première voiture à un tour (ou plus) du leader
     récupère un tour, en stock-car, camions, anciennes, late models et Legends.
   Le spotter de l'ovale (intérieur, extérieur, trois de front, dégagé) est dans 14b-audio2.js.
   ===================================================================== */

/* ---------- offres d'écuries ---------- */
const OFF_TXT = {
  intro: HT('Fin de saison. Des écuries ont appelé. Voici ce qu\'elles proposent pour la suite.', 'End of season. Teams have called. Here\'s what they\'re offering for next year.'),
  stay: HT('Rester chez {n}', 'Stay with {n}'),
  team: HT('{n} · {c} · {b}', '{n} · {c} · {b}'),
  base: HT('budget de base', 'base budget'),
  more: HT('budget +{p} %', 'budget +{p}%'),
  renew: HT('Refaire une saison : {t}', 'Run another season: {t}'),
  okStay: HT('On continue ensemble. L\'équipe a envie de poursuivre avec toi.', 'We carry on together. The team wants to keep going with you.'),
  okJoin: HT('Signé. Nouvelle équipe, nouvelle voiture, mêmes ambitions.', 'Signed. New team, new car, same ambitions.'),
  okRenew: HT('Une saison de plus, et la marche suivante sera moins haute. Personne ne te le reprochera.', 'One more season, and the next step will be less steep. Nobody will hold it against you.')
};
Hist.offers = function (st, e) {
  const O = HIST_OFFERS[e.next]; if (!O || !e.S || !e.S.path) return null;
  const asks = [], cur = HIST_TEAMS[st.team];
  const budget = (tm) => { const p = Math.round((tm.money - 1) * 100); return p > 0 ? T(OFF_TXT.more, { p }) : T(OFF_TXT.base); };
  for (const id of O.teams) {
    if (id === '_stay') { if (cur) asks.push({ t: T(OFF_TXT.stay, { n: T(cur.n) }), fx: { join: st.team, team: 1 }, then: [{ w: 'claire', t: T(OFF_TXT.okStay) }] }); continue; }
    const tm = HIST_TEAMS[id]; if (!tm || st.rep < tm.rep || (id === st.team && O.teams.includes('_stay'))) continue;
    asks.push({ t: T(OFF_TXT.team, { n: T(tm.n), c: T(HIST_CARNAME[tm.car] || HIST_CARNAME.std), b: budget(tm) }), fx: { join: id }, then: [{ w: 'claire', t: T(OFF_TXT.okJoin) }] });
  }
  if (O.renew && e.outcome === 'ok' && !st.flags['rn_' + e.key]) asks.push({ t: T(OFF_TXT.renew, { t: T(e.S.t) }), fx: { flag: ['renew', 'rn_' + e.key] }, then: [{ w: 'marcel', t: T(OFF_TXT.okRenew) }] });
  if (asks.length < 2) { if (asks.length === 1 && asks[0].fx) Hist.applyFx(st, asks[0].fx); return null; }          // une seule possibilité : pas de question
  return { id: '', at: 'bureau', cards: [{ w: 'claire', t: T(OFF_TXT.intro) }, { w: 'hero', ask: asks }] };
};
Hist.renew = function (st) { if (!st.flags.renew) return false; delete st.flags.renew; return true; };

/* ---------- phase finale ---------- */
(() => {
  const rec = Career.record;
  Career.record = function (d, order, v) {
    const r = rec.apply(this, arguments), S = Hist.season(d), P = S && S.po;
    if (P && d.round === P.after) {
      const top = Career.standings(d).slice(0, P.n);
      for (const x of top) { const t = d.table[x.id]; t.p = P.base + P.win * t.w; }
      r.po = top.some((x) => x.id === 0) ? 1 : -1; r.after = Career.rankOf(d, 0);
    }
    return r;
  };
})();

/* ---------- voiture repêchée ---------- */
const FREE_PASS = /^(stock|truck|retro|late|legends)$/;
Rules.freePass = function (G) {
  const run = G.order.filter((c) => !c.gone && !c.out && !c.absent && !c.finished), ld = run[0]; if (!ld) return null;
  const c = run.find((x) => ld.dist - x.dist >= Track.total); if (!c) return null;
  c.dist += Track.total; c.lapIdx += 1; c.lapPart = true; c.lapNo = Math.max(1, c.lapIdx + 1);          // un tour rendu : la distance garde son repère sur la ligne, le passage suivant ne compte pas comme un tour chronométré
  G.freePasses = (G.freePasses || 0) + 1;
  if (c === G.player) G.toast(T('Voiture repêchée : tu récupères ton tour'), 2800);
  else G.toast(T('Voiture repêchée : {n} récupère son tour', { n: c.name }), 2200);
  return c;
};
(() => {
  const brs = Rules.beginRestart;
  Rules.beginRestart = function (G) {
    const R = G.race;
    if (R.cphase === 'pace' && R.cwhy !== 'start' && R.cwhy !== 'formation' && G.curDisc && FREE_PASS.test(G.curDisc.id)) Rules.freePass(G);
    return brs.apply(this, arguments);
  };
})();

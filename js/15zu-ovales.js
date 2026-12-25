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
  if (O.renew && e.outcome === 'ok' && !st.flags['rn_' + e.key]) asks.push({ t: T(OFF_TXT.renew, { t: T(e.S.t) }), fx: { flag: ['renew', 'rn_' + e.key] }, then: [{ w: e.S.path === 'V' ? 'ines' : 'marcel', t: T(OFF_TXT.okRenew) }] });          // lot 9 : Inès sur la voie Vitesse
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
  else G.detail(T('Voiture repêchée : {n} récupère son tour', { n: c.name }), 2200);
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

/* ---------- voitures de l'ovale à la taille de leur fiche (05m-reel.js) ----------
   Taille physique (choc, ombre, inertie) : longueur × largeur de la fiche ; la masse minimale ne change pas.
   Modèles : le stock-car (5,25 m) et le camion (5,65 m) étaient trop longs ; la carrosserie est raccourcie le long de
   l'axe, les roues gardent leur forme ronde (elles glissent avec leur moyeu) et l'empattement suit. Les numéros, logos,
   feux stop et phares suivent le même facteur. La Legends est reconstruite à sa largeur (05g-cats2.js). */
Object.assign(VEH_DIM, { stock: [4.93, 1.97, 700], truck: [5.3, 2.03, 700], late: [4.8, 1.9, 700], legends: [3.2, 1.55, 550] });          // R14 : legends 3,20 m (10 pieds 6 pouces ; avant 3,40 m)
const FIT_Z = { stock: 4.93 / 5.25, truck: 5.3 / 5.65 };
for (const k in FIT_Z) if (BRAKE_POS[k]) BRAKE_POS[k][2] *= FIT_Z[k];
(() => {
  /* raccourcit une carrosserie : les triangles d'une roue (dans son cylindre, hors caisse déformable) sont translatés avec le
     moyeu, tous les autres sont mis à l'échelle ; les repères des roues et du casque suivent */
  function fit(g, k, wl) {
    const P = g.attributes.position, mk = g.userData.mask;
    const W = wl.map((w) => { const sx = Math.sign(w.x) || 1, xi = Math.abs(w.xi != null ? w.xi : w.x - sx * 0.45), xo = Math.abs(w.x) + 0.12, R = (w.tr || w.y) * 1.05 + 0.03; return { sx, lo: Math.min(xi, xo) - 0.05, hi: Math.max(xi, xo), cy: w.y, cz: w.z, R2: R * R }; });
    for (let t = 0; t < P.count; t += 3) {
      let wk = null;
      if (!mk || mk[t] < 0.5) for (const q of W) {
        let ok = true;
        for (let v = 0; v < 3 && ok; v++) { const x = P.getX(t + v), y = P.getY(t + v), z = P.getZ(t + v), ax = Math.abs(x); if ((x >= 0 ? 1 : -1) !== q.sx || ax < q.lo || ax > q.hi || (y - q.cy) ** 2 + (z - q.cz) ** 2 > q.R2) ok = false; }
        if (ok) { wk = q; break; }
      }
      for (let v = 0; v < 3; v++) { const z = P.getZ(t + v); P.setZ(t + v, wk ? z + wk.cz * (k - 1) : z * k); }
    }
    P.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    for (const w of wl) w.z *= k;
  }
  const bb = buildBody;
  const fz = (kind, mdl) => (Modeles.isEra(kind, mdl) ? 0 : FIT_Z[kind || 'stock']);          // une voiture d'époque est déjà dessinée à sa taille (05xa-epoques-fermees.js)
  buildBody = function (kind, b, a, lv) {
    const k = fz(kind, lv && lv.mdl), n0 = WHEEL_LOG.length, g = bb.apply(this, arguments);
    if (k && g && g.attributes && g.attributes.position) { fit(g, k, WHEEL_LOG.slice(n0)); if (HEAD_LOG) HEAD_LOG = [HEAD_LOG[0], HEAD_LOG[1], HEAD_LOG[2] * k]; if (WIPE_LOG) WIPE_LOG = WIPE_LOG.map((w) => w.map((p) => (p.length ? [p[0], p[1], p[2] * k] : p))); if (CABIN_LOG) for (const q of ['cf', 'rf', 'z1']) CABIN_LOG[q] *= k; }
    return g;
  };
  const bd = buildBodyDecals;
  buildBodyDecals = function (kind, num, mdl) { const g = bd.apply(this, arguments), k = fz(kind, mdl); if (k && g) g.scale(1, 1, k); return g; };
  const lg = LOGOS.geometry;
  LOGOS.geometry = function (brand, kind) { const g = lg.apply(this, arguments), k = FIT_Z[kind || 'stock']; if (k && g) g.scale(1, 1, k); return g; };
})();

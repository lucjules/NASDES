'use strict';
/* =====================================================================
   9zzzk. SOIRÉE EN SALLE (docs/SALLES.md) : essais, deux manches, une finale, avec un kart tiré au sort à chaque fois
   - Essais de quelques minutes : le meilleur tour donne la grille de la manche 1 (séance de 15zzy-qualifs.js). Manche 2 : grille de la manche 1
     à l'envers. Finale : grille aux points des deux manches, lumières baissées (05sb-salles.js). Qui gagne la finale gagne la soirée.
   - Karts de location : jamais deux pareils. Chacun a une qualité et un défaut, tirés au sort pour toute la grille à chaque manche.
   - Le commissaire : après un choc qui laisse un kart arrêté, il ralentit tous les karts à la fois, le temps de dégager.
   - Record de la salle : un nom et un temps à battre ; battu, ta photo va au mur (meta.soir.rec).
   Court comme Élimination et Duels : Game.qm = { id: 'soir', step, … } (15zzzh-modes4.js).
   ===================================================================== */
const SOIR = { field: 9, essais: 150, sec: [105, 105, 165], steps: ['Manche 1', 'Manche 2', 'Finale'], pts: [20, 17, 15, 13, 11, 10, 9, 8, 7, 6, 5, 4], slow: 8, hold: 5 };          // essais, sec : durées (s) ; slow : allure imposée par le commissaire (m/s), pendant hold secondes
/* karts au hasard : [nom, vitesse, reprise, adhérence, freins] ; aucun n'est meilleur partout */
const SOIR_KARTS = [['Nerveux au démarrage, court en pointe', 0.985, 1.05, 1, 1], ['Rapide au bout de la ligne droite, mou en sortie', 1.02, 0.96, 1, 1], ['Colle à la piste, un peu lent', 0.985, 1, 1.02, 1], ['Glisse de l\'arrière, mais file', 1.02, 1.01, 0.98, 1],
  ['Bons freins, moteur fatigué', 1, 0.96, 1, 1.08], ['Freins usés, moteur en forme', 1.01, 1.03, 1, 0.92], ['Sans histoire', 1, 1, 1, 1]];

const Soiree = (() => {
  const meta = () => Game.root.meta.soir || (Game.root.meta.soir = { n: 0, w: 0, rec: {} });
  const now = () => (Game.qm && Game.qm.id === 'soir' ? Game.qm : null), finale = () => { const Q = now(); return !!Q && Q.step === 2; };
  /* le nom et le temps à battre : 3 % de mieux qu'un pilote moyen */
  const record = (tid) => { const S = TRACKS[tid].salle, mine = meta().rec[tid], t = Math.round(lapReal(tid, 'kart', 0) * 97) / 100; return mine && mine < t ? { me: true, name: T('Toi'), t: mine } : { me: false, name: S.record, t }; };
  const tirage = (Q, id) => SOIR_KARTS[Math.floor(hash2(id + 1, Q.seed + 17 * Q.step) * SOIR_KARTS.length)];
  /* un tour du joueur dans une salle, au kart de location : record battu ? */
  function lap(G, t) {
    if (!Salles.on() || !(t > 5) || !isFinite(t) || !G.curDisc || G.curDisc.era !== 'kloc' || G.netRun) return false;
    const tid = Track.id, r = record(tid); if (t >= r.t - 0.005) return false;
    meta().rec[tid] = Math.round(t * 1000) / 1000; const Q = now(); if (Q) Q.photo = r.me ? Q.photo : 1; if (Q && Q.car && !r.me && G.root.career) { const txt = Hiver.recruteur(G.root.career); setTimeout(() => G.toast(txt, 4200), 3600); } G.persist();
    G.toast(r.me ? T('Record de la salle amélioré : {t}', { t: fmtTime(t) }) : T('Record de la salle ! {n} est battu : {t}', { n: r.name, t: fmtTime(t) }), 3400); return true;
  }
  /* ---------- le commissaire : tous les karts ralentis à la fois ---------- */
  const M = { t: 0, next: 0, n: 0 };
  function commissaire(G, dt) {
    const R = G.race; if (!Salles.on() || G.netRun || R.state !== 'green' || G.soloRun()) { if (M.t > 0) libere(G); return; }
    if (R.t < 1 || G.time - R.greenTime < 0.2) { M.t = 0; M.n = 0; M.next = 0; for (const c of G.cars) c._arr = 0; }
    if (M.t > 0) { M.t -= dt; if (M.t <= 0) { libere(G); G.flagBanner = { txt: T('KARTS LIBÉRÉS'), cls: 'go', until: G.time + 1.4 }; } else for (const c of G.cars) if (!c.absent && !c.capV) c.capV = SOIR.slow; return; }
    const t = G.time - R.greenTime; let k = null;
    for (const c of G.cars) { if (c.absent || c.gone || c.finished) continue; c._arr = Math.hypot(c.vx, c.vz) < 1 && (c === G.player ? c.impact > 0 || c._arr > 0 : true) ? (c._arr || 0) + dt : 0; if (c._arr > 3) k = c; }
    if (!k || t < 20 || t < M.next || M.n >= 2 || G.player.finished) return;
    k._arr = -20; M.t = SOIR.hold; M.n++; M.next = t + 45; G.flagBanner = { txt: T('KARTS RALENTIS'), cls: 'yel', until: G.time + SOIR.hold };
    if (M.n === 1) G.toast(T('Le commissaire ralentit tous les karts, le temps de dégager la piste'), 2600);
  }
  function libere(G) { M.t = 0; for (const c of G.cars) if (c.capV === SOIR.slow) c.capV = 0; }
  const san = (m, o) => { const S = m.soir; if (!S || typeof S !== 'object') return; const r = o.soir = { n: m3i(S.n, 0, 99999, 0), w: m3i(S.w, 0, 99999, 0), rec: {} }; if (S.rec && typeof S.rec === 'object') for (const t in S.rec) if (Object.prototype.hasOwnProperty.call(TRACKS, t) && TRACKS[t].salle && S.rec[t] > 5 && S.rec[t] < 600) r.rec[t] = +S.rec[t]; };
  return { meta, now, finale, record, tirage, lap, commissaire, san };
})();

Object.assign(Game, {
  /* ---------- menu : le même onglet que Kart fun ---------- */
  qFuns() { return this.qChips('tab', [['fun', T('Kart fun')], ['hall', T('Soirée en salle')]], this.qTab); },
  soirSide(q, lv) {
    const m = Soiree.meta(), r = Soiree.record(q.track);
    return this.qSide(q, T('{n} pilotes · environ {m} min', { n: SOIR.field, m: Math.round((SOIR.essais + SOIR.sec[0] + SOIR.sec[1] + SOIR.sec[2]) / 60) + 1 }),
      this.qFuns() + '<div class="qnote qmrule"><span class="qmlong">' + T('Essais, deux manches, puis la finale lumières baissées. Ton kart est tiré au sort à chaque fois.') + (m.w ? '<br>' + T('Soirées gagnées : {n}', { n: m.w }) : '') + '<br></span><b class="funst">' + T('Record de la salle : {t}, {n}', { t: fmtTime(r.t), n: r.name }) + '</b></div>' + lv, T('DÉPART'), T('Plus d\'options'));
  },
  /* ---------- déroulé ---------- */
  /* car : soirée d'hiver d'une carrière, { i, track, skill, cfg } (15zzzq-hiver.js) */
  soirGo(next, car) {
    const cfg = this.qmCopy(); let S = next && this.soir;
    if (!S) S = this.soir = { car: car || null, track: car ? car.track : cfg.track, skill: car ? car.skill : cfg.skill, seed: (Math.random() * 1e6) | 0, step: 0, pts: {}, names: {}, ord: [], laps: [] };
    cfg.cat = 'kart'; delete cfg.era; cfg.track = S.track; cfg.skill = S.skill; if (S.car) Object.assign(cfg, S.car.cfg); cfg.field = SOIR.field; cfg.same = 1; cfg.dmg = 0;
    const g = S.step === 1 ? S.ord.slice().reverse() : S.step === 2 ? Object.keys(S.pts).map(Number).sort((a, b) => S.pts[b] - S.pts[a] || S.ord.indexOf(a) - S.ord.indexOf(b)) : null;
    cfg.start = g ? g.indexOf(0) + 1 : SOIR.field; this.qmRace({ id: 'soir', step: S.step, seed: S.seed, grid: g, car: S.car ? 1 : 0 }, cfg);
  },
  /* fin de Game.startRace : à chacun son kart */
  soirStart() {
    const Q = this.qm; for (const c of this.cars) { if (c.absent) continue; const k = Soiree.tirage(Q, c.id); c.P.vMax *= k[1]; c.P.accel *= k[2]; c.P.grip *= k[3]; c.P.brake *= k[4]; }
    if (Q.step === 0) Comptoir.prevoir(this, 'accueil');
    this.toast(T('Ton kart ce coup-ci : {k}', { k: T(Soiree.tirage(Q, 0)[0]) }), 5200);
  },
  soirLaps() { return Math.max(2, Math.round((SOIR.sec[this.qm.step] - 5) / (lapReal(Track.def, this.curDisc) * 1.03))); },
  /* ---------- résultats ---------- */
  soirSettle() {
    const S = this.soir, Q = this.qm, p = this.player, fin = this.order.filter((c) => !c.absent), m = Soiree.meta(); if (!S || Q.done) return; Q.done = 1;
    S.ord = fin.map((c) => c.id); fin.forEach((c, i) => { S.pts[c.id] = (S.pts[c.id] || 0) + (c.out ? 0 : SOIR.pts[i] || 1); S.names[c.id] = c.tag || c.name; });
    S.laps.push(p.bestLap); const over = S.step === 2, rank = p.out ? 0 : fin.indexOf(p) + 1; if (over) { m.n++; if (rank === 1) m.w++; }
    this.report.soir = { step: S.step, over, rank, laps: S.laps.slice(), track: S.track, photo: Q.photo || S.photo || 0, table: S.ord.slice().sort((a, b) => S.pts[b] - S.pts[a]).map((id) => ({ id, p: S.pts[id], name: id ? S.names[id] : T('Toi') })) };
    if (over && S.car && this.root.career) this.report.soir.car = Hiver.settle(this.root.career, S.car.i, rank);
    S.photo = this.report.soir.photo; if (over) this.soir = null; else S.step++; this.persist();
  },
  soirResults() {
    const r = this.report.soir, rg = $('resGains'), rec = Soiree.record(r.track), tm = (t) => (isFinite(t) && t > 0 ? fmtTime(t) : '–'); let h;
    $('btnGarage').textContent = T('SOIRÉE EN SALLE'); $('againTxt').textContent = r.over ? T(this.qm.car ? 'RETOUR AU QG' : 'NOUVELLE SOIRÉE') : T(r.step ? 'FINALE' : 'MANCHE 2'); if (this.qm.car) { $('btnGarage').textContent = T('RETOUR AU QG'); $('btnGarage').style.display = r.over ? 'none' : ''; } $('resTitle').textContent = r.over ? T(r.rank === 1 ? 'SOIRÉE GAGNÉE !' : 'FIN DE LA SOIRÉE') : T(SOIR.steps[r.step]).toUpperCase();
    if (r.over) h = '<div class="ticket"><h4>' + escH(T(TRACKS[r.track].name)) + '</h4>' + r.laps.map((t, i) => '<div><span>' + T(SOIR.steps[i]) + '</span><b>' + tm(t) + '</b></div>').join('') + '<div class="tot"><span>' + T('Finale') + '</span><b>' + (r.rank ? ord(r.rank) : T('Abandon')) + '</b></div><div><span>' + T('Record de la salle') + '</span><b>' + fmtTime(rec.t) + ' ' + escH(rec.name) + '</b></div>' + (r.car ? '<div class="tot"><span>' + T('Prix de la soirée') + '</span><b>+' + fmtMoney(r.car.m) + '</b></div>' : '') + '<p>' +
      T(r.photo ? 'Ta photo est au mur des records. La limonade est offerte.' : r.rank === 1 ? 'La limonade du vainqueur est offerte.' : 'Merci de ta visite. Un sirop au comptoir ?') + '</p></div>';
    else h = '<h3>' + T('POINTS DE LA SOIRÉE') + '</h3>' + r.table.map((x, i) => '<div class="g' + (x.id === 0 ? ' me' : '') + '"><span>' + (i + 1) + '. ' + escH(x.name) + '</span><em>' + x.p + '</em></div>').join('') + '<div class="note">' + T(r.step ? 'Finale : départ dans l\'ordre des points, lumières baissées, et un nouveau kart.' : 'Manche 2 : l\'arrivée à l\'envers fait la grille, et tu changes de kart.') + '</div>';
    if (rg._h !== h) { rg._h = h; rg.innerHTML = h; }
  }
});

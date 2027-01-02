'use strict';
/* =====================================================================
   9g. MODES DE JEU : scénarios, école de pilotage (licences), défi du jour, coupes de discipline
   Tous passent par le système des « modes spéciaux » (médailles bronze / argent / or, sans argent ni contrats).
   ===================================================================== */
const MODES2 = [
  // --- scénarios
  { id: 'sclap', cat: 'scen', name: 'Dernier tour', desc: 'Un seul tour à faire et tu pars 10e : gagne !', laps: 1, grid: 10, goal: 'Or : victoire · Argent : podium · Bronze : top 6.', medal: (r) => (r.out ? 0 : r.rank === 1 ? 3 : r.rank <= 3 ? 2 : r.rank <= 6 ? 1 : 0) },
  { id: 'scfue', cat: 'scen', name: 'Panne sèche', desc: 'Conduite réaliste, 3 tours, réservoir presque vide : termine sans t\'arrêter.', laps: 3, grid: 6, sim: true, fuelLaps: 2.9, goal: 'Or : top 3 sans panne · Argent : top 8 · Bronze : finir.', medal: (r) => (r.out || r.dry ? 0 : r.rank <= 3 ? 3 : r.rank <= 8 ? 2 : 1) },
  { id: 'scrai', cat: 'scen', name: 'Pluie soudaine', desc: 'Il pleut dès le départ et tu pars 15e : remonte le peloton.', laps: 4, grid: 15, rain: true, goal: 'Or : 8 places gagnées · Argent : 5 · Bronze : 2.', medal: (r) => (r.out ? 0 : r.gain >= 8 ? 3 : r.gain >= 5 ? 2 : r.gain >= 2 ? 1 : 0) },
  { id: 'scdef', cat: 'scen', name: 'Défends la tête', desc: 'Tu mènes avec une voiture abîmée (30 %) : tiens 3 tours.', laps: 3, grid: 1, dmg: 30, goal: 'Or : victoire · Argent : 2e · Bronze : top 4.', medal: (r) => (r.out ? 0 : r.rank === 1 ? 3 : r.rank === 2 ? 2 : r.rank <= 4 ? 1 : 0) },
  { id: 'scrst', cat: 'scen', name: 'Relance finale', desc: 'Prolongation : 2 tours, tu pars 4e en double file.', laps: 2, grid: 4, goal: 'Or : victoire · Argent : podium · Bronze : top 5.', medal: (r) => (r.out ? 0 : r.rank === 1 ? 3 : r.rank <= 3 ? 2 : r.rank <= 5 ? 1 : 0) },
  // --- école de pilotage
  { id: 'lline', cat: 'ecole', name: 'Trajectoire', desc: 'Seul en piste, 3 tours : un tour propre et rapide.', laps: 3, solo: true, goal: 'Or : meilleur tour sous 97 % de la référence · Argent : 100 % · Bronze : 104 %.', medal: (r) => { const L = Track.def.lapEst; return !isFinite(r.best) ? 0 : r.best <= L * 0.97 ? 3 : r.best <= L ? 2 : r.best <= L * 1.04 ? 1 : 0; } },
  { id: 'lbrk', cat: 'ecole', name: 'Freinage', desc: 'Lancé à pleine vitesse : arrête-toi au milieu de la zone jaune.', solo: true, custom: 'brake', goal: 'Or : à moins de 2 m · Argent : 5 m · Bronze : 10 m.', medal: (r) => (r.err == null ? 0 : r.err <= 2 ? 3 : r.err <= 5 ? 2 : r.err <= 10 ? 1 : 0) },
  { id: 'ldraf', cat: 'ecole', name: 'Aspiration', desc: 'Une minute derrière une voiture : reste dans son sillage le plus longtemps possible.', custom: 'draft', goal: 'Or : 25 s dans l\'aspiration · Argent : 15 s · Bronze : 8 s.', medal: (r) => (r.draftT >= 25 ? 3 : r.draftT >= 15 ? 2 : r.draftT >= 8 ? 1 : 0) },
  { id: 'lpit', cat: 'ecole', name: 'Arrêt au stand', desc: 'Entre dans la voie, limiteur (E, Y à la manette, bouton au doigt), arrête-toi dans ta boîte, puis ressors sans pénalité.', custom: 'pit', goal: 'Or : sans pénalité, à moins de 1,5 m de la boîte · Argent : sans pénalité · Bronze : arrêt réussi.', medal: (r) => (!r.served ? 0 : !r.pen && r.stopErr <= 1.5 ? 3 : !r.pen ? 2 : 1) },
  { id: 'lpass', cat: 'ecole', name: 'Dépassements', desc: '3 tours en partant dernier : double un maximum de voitures.', laps: 3, grid: 99, goal: 'Or : 12 dépassements · Argent : 8 · Bronze : 4.', medal: (r) => (r.passes >= 12 ? 3 : r.passes >= 8 ? 2 : r.passes >= 4 ? 1 : 0) }
];
const MODE2 = Object.fromEntries(MODES2.map((m) => [m.id, m]));
const LESSONS = MODES2.filter((m) => m.cat === 'ecole').map((m) => m.id);

const Modes = (() => {
  const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  /* un défi tiré au sort doit pouvoir se gagner, et exister dans ce sport (docs/CONCEPTION.md, lot 4) : avant, « 10 places gagnées » en partant 6e, un
     rallycross à 22 voitures, de la pluie annoncée sur un ovale. L'objectif suit le nombre de voitures, le départ laisse la place de le tenir */
  function fair(d) {
    const n = Math.min(CFG.race.cars, DISC[d.disc].field || CFG.race.cars), k = (n - 1) / (CFG.race.cars - 1);
    if (dryOnly(d.disc, d.track)) d.weather = 0;
    if (n < 10 && d.kind !== 'rank') d.kind = 'rank';          // petite grille (rallycross) : la place seulement
    d.need = d.kind === 'rank' ? [Math.min(d.need && n > 11 ? d.need[0] : 8, Math.floor(n * 0.6)), n < 10 ? 2 : 3, 1] : (d.kind === 'gain' && d.need ? d.need : M3_NEED[d.kind]).map((x) => Math.max(1, Math.round(x * k)));
    d.grid = clamp(d.grid, d.kind === 'gain' ? Math.min(n, d.need[2] + 3) : d.kind === 'passes' ? Math.ceil(n * 0.6) : 2, n);
    return d;
  }
  /* défi du jour : tout est tiré d'une graine = la date */
  function daily(date) {
    const rng = mulberry32((date || today()) * 2654435761 >>> 0), L = DISCIPLINES.filter((d) => Sport.of(d.id).chrono), D = L[Math.floor(rng() * L.length)], track = (D.base || D.tracks)[Math.floor(rng() * (D.base || D.tracks).length)];
    const kinds = ['rank', 'gain', 'passes'], kind = kinds[Math.floor(rng() * kinds.length)], grid = 6 + Math.floor(rng() * 12), weather = rng() < 0.25 ? 2 : rng() < 0.5 ? 1 : 0, laps = 4 + Math.floor(rng() * 4);
    return fair({ date: date || today(), disc: D.id, track, kind, grid, weather, laps, sky: ['day', 'dusk', 'night', 'grey'][Math.floor(rng() * 4)] });
  }
  const dailyGoal = (d) => m3Goal(d.kind, d.need), dailyMedal = (d, r) => m3Medal(d.kind, d.need, r);
  /* coupes : 5 manches sur les circuits de la discipline, points comme en carrière */
  const CUP_N = 5;
  function cupState(meta, disc) { meta.cups = meta.cups || {}; return meta.cups[disc] || (meta.cups[disc] = { r: 0, pts: {}, best: 0 }); }
  const cupTrack = (disc, r) => { const t = DISC[disc].base || DISC[disc].tracks; return t[r % t.length]; };
  /* préparation après la grille (positions, carburant, météo, dégâts) */
  function setup(G, sp) {
    const m = MODE2[sp.id], p = G.player, R = G.race;
    if (sp.id === 'daily') { const d = sp.daily; R.laps = d.laps; Modes.placeAt(G, p, d.grid); return; }
    if (sp.id === 'cup') return;
    if (!m) return;
    if (m.laps) R.laps = m.laps;
    if (m.solo && !m.custom) for (const c of G.cars) if (c !== p) { c.gone = true; c.out = true; c.group.visible = false; }      // seul en piste
    if (m.grid) Modes.placeAt(G, p, Math.min(m.grid, G.order.length));
    if (m.dmg) { p.dz.f = m.dmg * 0.5; p.dz.r = m.dmg * 0.5; p.dmg = m.dmg; Pieces.preset(p, m.dmg); }
    if (m.fuelLaps) { p.fuel = FUEL.rate * 0.8 * lapRef(Track.def, Game.curDisc) * m.fuelLaps; p.fuelAtLap = p.fuel; }
    if (m.custom === 'brake') { for (const c of G.cars) if (c !== p) { c.gone = true; c.group.visible = false; } const s0 = -Track.halfL + 20, f = Track.frame(s0, {}); p.place(s0, 0); const v = p.P.vMax * 0.95; p.vx = Math.sin(f.th) * v; p.vz = Math.cos(f.th) * v; sp.target = s0 + Math.min(Track.halfL * 2 - 40, 30 + v * v / (2 * p.P.brake) + 40); Modes.marker(G, sp.target); R.laps = 99; }
    if (m.custom === 'draft') { const o = G.cars[1]; for (const c of G.cars) if (c !== p && c !== o) { c.gone = true; c.group.visible = false; } o.place(30, 0); p.place(10, 0); o.ai.skill = 0.92; R.laps = 99; sp.draftT = 0; sp.t = 0; }
    if (m.custom === 'pit') { for (const c of G.cars) if (c !== p) { c.gone = true; c.group.visible = false; } const PT = CFG.pit, s0 = PT.entryS - 160, f = Track.frame(s0, {}); p.place(s0, 2); const v = 40; p.vx = Math.sin(f.th) * v; p.vz = Math.cos(f.th) * v; sp.keep = G.profile.opt.pitmode; G.profile.opt.pitmode = 1; R.laps = 99; sp.t = 0; }
  }
  /* le joueur part à la place k (les autres reculent d'une case) */
  function placeAt(G, p, k) {
    G.updateRanking();          // ordre de la grille actuelle (pas celui de la course précédente : après un contre-la-montre, il ne restait que le joueur)
    const order = G.order.filter((c) => !c.absent && c !== p); k = clamp(k, 1, order.length + 1); order.splice(k - 1, 0, p); Rules.regrid(G, order);
  }
  let mk = null;
  function marker(G, s) {
    if (!mk) { mk = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.55, depthWrite: false })); mk.rotation.x = -Math.PI / 2; G.scene.add(mk); }
    const f = Track.frame(s, {}); mk.position.set(f.x, 0.1, f.z); mk.rotation.z = -f.th; mk.scale.set(Track.W, 6, 1); mk.visible = true;
  }
  function hideMarker() { if (mk) mk.visible = false; }
  /* chaque image : épreuves de l'école qui ne se terminent pas à l'arrivée */
  function update(G, dt) {
    const sp = G.special; if (!sp || G.race.state !== 'green') return;
    const m = MODE2[sp.id]; if (!m || !m.custom) return;
    const p = G.player, v = Math.hypot(p.vx, p.vz);
    if (m.custom === 'brake') {
      const d = Track.wrapDelta(p.pj.s, Track.wrap(sp.target));
      if (v < 0.4 && G.time - G.race.greenTime > 1) end(G, { err: Math.abs(d) });
      else if (d > 40) end(G, { err: null });
    } else if (m.custom === 'draft') {
      sp.t += dt; if (p.draft > 0.55) sp.draftT += dt;
      if (sp.t >= 60) end(G, { draftT: sp.draftT });
    } else if (m.custom === 'pit') {
      sp.t += dt; const PT = CFG.pit, ss = Track.sSigned(p.pj.s);
      if (p.pit && p.pit.stage === 'service' && sp.stopErr == null) sp.stopErr = Math.abs(p.pit.sStall - ss);
      if (sp.stopErr != null && !p.pit && ss > PT.laneEnd + 10) end(G, { served: true, pen: !!(p.pen || G.penLog.some((e) => e.id === 0)), stopErr: sp.stopErr });
      if (sp.t > 120) end(G, { served: false });
    }
  }
  function end(G, res) {
    const sp = G.special; sp.res = res; hideMarker(); if (sp.keep != null) { Save.clearOver('pitmode'); sp.keep = null; }          // fin de la leçon des stands : la règle forcée est rendue (avant : recopiée et laissée en place pour les autres modes)
    const R = G.race; R.state = 'finished'; R.endT = 0; G.settle();
  }
  /* médaille d'une épreuve (appelée par settleSpecial) */
  function medal(G, sp, base) {
    const p = G.player, res = Object.assign({ gain: (G.startRank || 0) - (base.rank || 99), passes: G.passes, dry: Phys.fuel && p.fuel <= 0 }, base, sp.res || {});
    if (sp.id === 'daily') return dailyMedal(sp.daily, res);
    if (sp.id === 'cup') return 0;
    const m = MODE2[sp.id]; return m ? m.medal(res) : null;
  }
  /* licences : toutes les leçons en bronze, argent, or */
  function licence(meta) { let lo = 3; for (const id of LESSONS) { let best = 0; for (const k in meta.medals) if (k.indexOf(id + ':') === 0) best = Math.max(best, meta.medals[k]); lo = Math.min(lo, best); } return lo; }
  return { MODES2, daily, dailyGoal, today, setup, placeAt, marker, hideMarker, update, end, medal, licence, cupState, cupTrack, CUP_N, fair };
})();

/* ---------- branchements : démarrage et résultat des épreuves ---------- */
(() => {
  const G = Game;
  const ss = G.startSpecial;
  G.startSpecial = function (mode, trackId, extra) {
    this.cupDisc = null;
    if (mode === 'daily') { const d = Modes.daily(); this.special = { id: 'daily', track: d.track, daily: d }; this.setMode('quick'); this.trackOverride = d.track; this.hideTitle(); this.raceDiscId = d.disc; this.dailyWeather = d.weather; this.startRace(); const R = this.race; R.state = 'grid'; R.t = 0; return; }
    if (mode === 'cup') { const st = Modes.cupState(this.root.meta, extra), tr = Modes.cupTrack(extra, st.r); this.special = { id: 'cup', track: tr, disc: extra, round: st.r }; this.setMode('quick'); this.trackOverride = tr; this.hideTitle(); this.raceDiscId = extra; this.startRace(); const R = this.race; R.state = 'grid'; R.t = 0; return; }
    this.raceDiscId = null; this.dailyWeather = null;
    return ss.call(this, mode, trackId);
  };
  const st = G.settleSpecial;
  G.settleSpecial = function () {
    const sp = this.special, p = this.player, meta = this.root.meta, out = p.out, rank = out ? 0 : (p.finishPos || p.rank);
    if (sp.id === 'cup') {                                                // coupe : points, classement, médaille à la fin
      const S = Modes.cupState(meta, sp.disc), fin = this.order.filter((c) => !c.out && !c.absent);
      this.order.forEach((c) => { if (c.absent) return; const k = fin.indexOf(c) + 1; S.pts[c.id] = (S.pts[c.id] || 0) + Career.racePoints(k, c.out, 1); });
      S.r++; const table = Object.keys(S.pts).map((id) => ({ id: +id, p: S.pts[id] })).sort((a, b) => b.p - a.p), me = table.findIndex((r) => r.id === 0) + 1;
      let medal = 0; const done = S.r >= Modes.CUP_N;
      if (done) { medal = me === 1 ? 3 : me <= 3 ? 2 : me <= 8 ? 1 : 0; S.best = Math.max(S.best || 0, medal); const key = 'cup:' + sp.disc; if (medal >= (meta.medals[key] || 0) && medal > 0) { meta.medals[key] = medal; MedalCfg.note(meta, key, medal); } meta.cups[sp.disc] = { r: 0, pts: {}, best: S.best }; }
      this.persist();
      this.report = { special: { id: 'cup', medal, rank, out, best: p.bestLap, cup: { round: Math.min(S.r, Modes.CUP_N), n: Modes.CUP_N, me, done, table: table.slice(0, 8).map((r) => ({ name: this.cars[r.id].name, p: r.p, me: r.id === 0 })) } }, rank, out, retired: p.retired, payPos: 0, passes: this.passes, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: this.raceSpent, money: this.profile.money };
      return;
    }
    const m = Modes.medal(this, sp, { rank, out, best: p.bestLap });
    if (m == null) return st.call(this);
    let first = false;          // médaille meilleure qu'avant (avant : « nouveau record ! » à chaque essai, même sans médaille)
    if (sp.id === 'daily') { const D = meta.daily && meta.daily.d === sp.daily.date ? meta.daily : { d: sp.daily.date, best: 0, n: 0 }; first = m > D.best; D.best = Math.max(D.best, m); D.n++; meta.daily = D; }
    else { const key = sp.id + ':' + sp.track; first = m > (meta.medals[key] || 0); if (m >= (meta.medals[key] || 0) && m > 0) { meta.medals[key] = m; MedalCfg.note(meta, key, m); } }
    const lic = Modes.licence(meta);
    for (const [lv, id] of [[1, 'lic_c'], [2, 'lic_b'], [3, 'lic_a']]) if (lic >= lv && !meta.ach[id] && ACH.some((a) => a.id === id)) { meta.ach[id] = 1; this.toast(T('Trophée : {n}', { n: T(ACH.find((a) => a.id === id).name) }), 3200); }
    this.persist();
    this.report = { special: { id: sp.id, medal: m, best: p.bestLap, first, rank, out, res: sp.res || null }, rank, out, retired: p.retired, payPos: 0, passes: this.passes, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: this.raceSpent, money: this.profile.money };
  };
})();

/* ---------- écran MODES : onglets ---------- */
const specialName = (id) => { const a = SPECIAL.find((q) => q.id === id) || MODE2[id]; return a ? a.name : id === 'daily' ? 'Défi du jour' : id === 'cup' ? 'Coupe' : id === 'duo' ? 'À deux' : id; };
(() => {
  const G = Game, CATS = [['defi', 'Défis'], ['scen', 'Scénarios'], ['ecole', 'École'], ['jour', 'Défi du jour'], ['coupe', 'Coupes'], ['duo', 'À deux']];
  const medalRow = (n) => [1, 2, 3].map((q) => '<span class="medal' + (n >= q ? ' m' + q : '') + '"></span>').join('');
  const rp = G.renderPanel;
  G.renderPanel = function () {
    if (this.panelKind !== 'special') return rp.call(this);
    const cat = this.spCat || 'defi', tabs = '<div class="chips mtabs">' + CATS.map(([id, n]) => '<div class="chip' + (cat === id ? ' on' : '') + '" data-pn="spcat:' + id + '" role="button">' + T(n) + '</div>').join('') + '</div>';
    if (cat === 'defi') { rp.call(this); $('pnL').insertAdjacentHTML('afterbegin', tabs); return; }
    const m = this.root.meta, L = $('pnL'), R = $('pnR'); $('pnTitle').textContent = T('MODES'); $('pnBack').textContent = T('RETOUR'); R.innerHTML = ''; $('pnSub').textContent = '';
    const trackChips = () => '<h3 class="sech">' + T('CIRCUIT') + '</h3><div class="chips">' + TRACK_ORDER.filter((id) => DISC.stock.tracks.includes(id)).map((id) => '<div class="chip' + (this.spTrack === id ? ' on' : '') + '" data-pn="sptrack:' + id + '" role="button">' + T(TRACKS[id].name) + '</div>').join('') + '</div>';
    if (cat === 'scen' || cat === 'ecole') {
      const list = MODES2.filter((q) => q.cat === cat); if (!list.some((q) => q.id === this.m2)) this.m2 = list[0].id;
      let h = tabs + trackChips() + '<h3 class="sech">' + T(cat === 'scen' ? 'SCÉNARIOS' : 'LEÇONS') + '</h3>';
      for (const q of list) h += '<div class="kcard' + (this.m2 === q.id ? ' on' : '') + '" data-pn="m2:' + q.id + '" role="button"><b>' + T(q.name) + '</b> <span style="float:right">' + medalRow(m.medals[q.id + ':' + this.spTrack] || 0) + '</span><span>' + T(q.desc) + '</span></div>';
      if (cat === 'ecole') { const lic = Modes.licence(m); h += '<div class="pcard"><div class="note">' + T('Licence : {l}', { l: T(['aucune (toutes les leçons en bronze pour la licence C)', 'C (toutes les leçons en argent pour la B)', 'B (toutes les leçons en or pour la A)', 'A : pilote complet !'][lic]) }) + '</div></div>'; }
      L.innerHTML = h; const q = MODE2[this.m2];
      R.innerHTML = '<div class="pcard"><h3>' + T(q.name).toUpperCase() + '</h3><div class="note" style="opacity:.9">' + T(q.goal) + '</div><div class="btn" style="margin-top:10px" data-pn="m2go" role="button">' + T('LANCER LE DÉFI') + '</div></div>';
    } else if (cat === 'jour') {
      const d = Modes.daily(), D = m.daily && m.daily.d === d.date ? m.daily : { best: 0, n: 0 };
      L.innerHTML = tabs + '<div class="pcard"><h3>' + T('DÉFI DU JOUR') + '</h3><div class="big">' + T(TRACKS[d.track].name) + ' · ' + T(DISC[d.disc].name) + '</div><div class="row2"><span>' + T('Départ') + '</span><em>P' + d.grid + '</em></div><div class="row2"><span>' + T('Tours') + '</span><em>' + d.laps + '</em></div><div class="row2"><span>' + T('Météo') + '</span><em>' + T(['Sec', 'Variable', 'Pluie'][d.weather]) + '</em></div><div class="note">' + T('Le même défi pour tout le monde aujourd\'hui ; un nouveau demain.') + '</div></div>';
      R.innerHTML = '<div class="pcard"><h3>' + T('OBJECTIF') + '</h3><div class="note">' + Modes.dailyGoal(d) + '</div><div style="margin:8px 0">' + medalRow(D.best) + '</div><div class="note">' + T('Essais aujourd\'hui : {n}', { n: D.n || 0 }) + '</div><div class="btn" data-pn="daily" role="button">' + T('LANCER LE DÉFI') + '</div></div>';
    } else if (cat === 'coupe') {
      this.cupSel = this.cupSel || 'stock'; const S = Modes.cupState(m, this.cupSel);
      L.innerHTML = tabs + '<h3 class="sech">' + T('DISCIPLINE') + '</h3>' + DISCIPLINES.map((d) => '<div class="kcard' + (this.cupSel === d.id ? ' on' : '') + '" data-pn="cupd:' + d.id + '" role="button"><b>' + T(d.name) + '</b> <span style="float:right">' + medalRow(m.medals['cup:' + d.id] || 0) + '</span><span>' + T(d.desc) + '</span></div>').join('');
      const tab = Object.keys(S.pts).map((id) => ({ id: +id, p: S.pts[id] })).sort((a, b) => b.p - a.p).slice(0, 8);
      R.innerHTML = '<div class="pcard"><h3>' + T('COUPE') + ' · ' + T(DISC[this.cupSel].name).toUpperCase() + '</h3><div class="note">' + T('{n} manches sur : {t}', { n: Modes.CUP_N, t: (DISC[this.cupSel].base || DISC[this.cupSel].tracks).map((t) => T(TRACKS[t].name)).join(', ') }) + '</div>' + (S.r ? '<div class="note">' + T('Manche {a}/{b}', { a: S.r + 1, b: Modes.CUP_N }) + '</div>' + tab.map((r, i) => '<div class="row2"><span>' + (i + 1) + '. ' + (r.id === 0 ? T('Toi') : this.cars[r.id].name) + '</span><em>' + r.p + '</em></div>').join('') : '') + '<div class="note">' + T('Or : vainqueur · Argent : podium · Bronze : top 8.') + '</div><div class="btn" data-pn="cupgo" role="button">' + T(S.r ? 'CONTINUER LA COUPE' : 'COMMENCER LA COUPE') + '</div>' + (S.r ? '<div class="btn small" data-pn="cupreset" role="button">' + T('ABANDONNER LA COUPE') + '</div>' : '') + '</div>';
    } else if (cat === 'duo') {
      L.innerHTML = tabs + '<div class="pcard"><h3>' + T('À DEUX SUR LE MÊME ÉCRAN') + '</h3><div class="note">' + T('Écran partagé en haut et en bas. Joueur 1 : Z Q S D / W A S D (ou manette 1). Joueur 2 : flèches (ou manette 2). Échap : pause.') + '</div>' + trackChips() + '</div>';
      R.innerHTML = '<div class="pcard"><div class="note">' + T('Course rapide à deux, contre l\'IA. Conseillé sur ordinateur ou tablette.') + '</div><div class="btn" data-pn="duogo" role="button">' + T('LANCER') + '</div></div>';
    }
  };
  const pa = G.panelAct;
  G.panelAct = function (a) {
    if (a.startsWith('spcat:')) { this.spCat = a.slice(6); this.renderPanel(); return; }
    if (a.startsWith('m2:')) { this.m2 = a.slice(3); this.renderPanel(); return; }
    if (a === 'm2go') { this.panelThen = null; this.closePanel(); this.startSpecial(this.m2, this.spTrack); return; }
    if (a === 'daily') { this.panelThen = null; this.closePanel(); this.startSpecial('daily'); return; }
    if (a.startsWith('cupd:')) { this.cupSel = a.slice(5); this.renderPanel(); return; }
    if (a === 'cupgo') { this.panelThen = null; this.closePanel(); this.startSpecial('cup', null, this.cupSel); return; }
    if (a === 'cupreset') { this.root.meta.cups[this.cupSel] = { r: 0, pts: {}, best: (this.root.meta.cups[this.cupSel] || {}).best || 0 }; this.persist(); this.renderPanel(); return; }
    if (a === 'duogo') { this.panelThen = null; this.closePanel(); if (typeof Duo !== 'undefined') Duo.start(this, this.spTrack); return; }
    return pa.call(this, a);
  };
  const es = G.endSpecial;
  G.endSpecial = function () { if (this.special && this.special.keep != null) { Save.clearOver('pitmode'); this.special.keep = null; } Modes.hideMarker(); this.raceDiscId = null; this.dailyWeather = null; return es.call(this); };
})();

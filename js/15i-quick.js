'use strict';
/* =====================================================================
   9k. COURSE RAPIDE : la configuration, les actions et les départs. Les écrans (ton envie, la voiture, le circuit, les options, FUN,
   la page de chaque catégorie) sont dans 15i1-parcours.js.
   Tout le monde a la même voiture ; le joueur part dernier (ou à la place choisie) avec un léger rattrapage
   qui disparaît dans le top 5 ; pas d'argent, pas d'améliorations, pas de contrats. La configuration
   (catégorie, circuit, durée, niveau, règles, aides) est mémorisée, avec des favoris.
   ===================================================================== */
const ZERO_UP = { engine: 0, tires: 0, body: 0, crew: 0 };
const SETUP_BASE = setupDefaults();
const QUICK_FIELDS = [0, 8, 12, 16, 22, 27, 30, 36];          // 27 Indy, 36 stock-car
const QUICK_TITLES = { race: 'COURSE', fun: 'KART FUN', party: 'COURSE FUN', hall: 'SOIRÉE EN SALLE', elim: 'ÉLIMINATION', duel: 'DUELS', duo: 'À PLUSIEURS', tt: 'CONTRE-LA-MONTRE', daily: 'DÉFIS', week: 'DÉFIS', champ: 'CHAMPIONNAT', story: 'ANCIENS CHAPITRES', edit: 'ÉDITEUR DE CIRCUITS' };
const QARR = ['<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>'];
const fmtKm = (m) => { const mi = typeof Game !== 'undefined' && Game.profile && Game.profile.opt.units; return (Math.round(m / (mi ? 16.0934 : 10)) / 100).toLocaleString(I18N.lang === 'en' ? 'en-GB' : 'fr-FR') + (mi ? ' mi' : ' km'); };          // B40 : miles si les unités sont en mph
const QUICK_SKIES = [['day', 'Jour'], ['hot', 'Plein soleil'], ['dusk', 'Crépuscule'], ['night', 'Nuit'], ['grey', 'Couvert']];
const QUICK_RULES = [['simple', 'Simple', 'Pas de qualifications, ni drapeau jaune, ni manches ; stands pilotés (arrêt dans la boîte automatique) ; ni pénalités de conduite, ni pannes.'], ['full', 'Complet', 'Qualifications, voiture de sécurité, manches, stands pilotés, pénalités et pannes.'], ['custom', 'Personnalisé', 'Chaque règle à la carte.']];
const QUICK_WEAR = [[0, 'Réalistes', 'Les pneus et le plein durent selon la longueur de la course : 0 arrêt en course courte, 1 à 3 en course longue'], [1, 'Accélérés', 'Pneus et carburant s\'usent vite : beaucoup d\'arrêts, même en course courte'], [2, 'Désactivés', 'Ni usure des pneus ni consommation'], [3, 'Durées réelles', 'Usure et consommation à l\'échelle 1 : une course courte ne demande aucun arrêt, une longue en demande comme en vrai']];          // A25
const QUICK_RULE_ROWS = [['qualy', 'Qualifications'], ['yellow', 'Drapeaux jaunes et voiture de sécurité'], ['stages', 'Manches et prolongation (stock-cars)'], ['pitmode', 'Stands pilotés (limiteur, arrêt dans ta boîte)'], ['pitgame', 'Mini-jeu des mécanos'], ['pen', 'Pénalités'], ['fail', 'Pannes (crevaisons, casse moteur, surchauffe)']];
const DUO_AI = [[0, 'Aucun'], [1, 'Quelques-uns'], [2, 'Plateau complet']];

/* ---------- rattrapage : un léger gain de vitesse quand tu es loin derrière, qui disparaît dans le top 5 ---------- */
const CatchUp = {
  b: 0, peak: 0, base: null, MAX: 0.018,          // volet C : rattrapage réduit (2,5 % → 1,8 %) et son pic est gardé pour les trophées
  reset(G) { this.b = 0; this.peak = 0; this.show(false); const P = G.player && G.player.P; this.base = P ? { vMax: P.vMax, accel: P.accel } : null; },
  show(on) { if (this._on === on) return; this._on = on; const el = document.getElementById('cuOn'); if (el) { el.hidden = !on; el.title = T('Rattrapage actif'); } },      // voyant ⇡ à côté de la place (audit 6 : le rattrapage n'est plus caché)
  update(G, dt) {
    const p = G.player, R = G.race; if (G.mode !== 'quick' || G.special || !this.base || !p.P) return;
    let tgt = 0;
    if (R.state === 'green' && !p.finished && !p.out && Save.quick.last.cu !== 0) { const n = G.fieldN || 22; tgt = this.MAX * clamp((p.rank - 5) / Math.max(1, n - 5), 0, 1); }      // option « Rattrapage » de la course rapide (audit 6)
    this.b += (tgt - this.b) * Math.min(1, dt * 0.4); this.peak = Math.max(this.peak, this.b);
    p.P.vMax = this.base.vMax * (1 + this.b); p.P.accel = this.base.accel * (1 + this.b);
    this.show(this.b > 0.004);
  }
};

/* ---------- contre-la-montre : record par catégorie et circuit, voiture fantôme du meilleur tour ---------- */
const Ghost = (() => {
  const DT = 0.12, mats = new Map(); let rec = [], ghost = null, mesh = null, key = '', best = Infinity, lastIdx = -1, rival = null, ref = null;
  const ghostMat = (m) => { if (!m || m.isGhost) return m; if (mats.has(m)) return mats.get(m); const g = m.clone(); g.transparent = true; g.opacity = 0.3; g.depthWrite = false; g.isGhost = true; mats.set(m, g); return g; };
  function begin(G, k) {
    key = k; const r = Save.quick.tt[k], q = Save.quick.last, ks = k.split(':'); best = r ? r.t : Infinity; rec = []; lastIdx = -1;
    rival = q.ghost === 2 && typeof GhostShare !== 'undefined' ? GhostShare.pick(ks[0], ks[1]) : null;          // fantôme d'un ami (15w-modes3.js, 15zzzg-defi.js)
    ghost = rival ? rival.g : q.ghost && r && r.g && r.g.length >= 12 ? r.g : null;
    ref = rival ? times(rival.g) : null; last = null;
    if (mesh) G.scene.remove(mesh);
    mesh = G.player.group.clone(true); mesh.traverse((o) => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(ghostMat) : ghostMat(o.material); o.castShadow = o.receiveShadow = false; } });
    mesh.visible = false; G.scene.add(mesh);
  }
  /* le tour de l'ami en [distance depuis la ligne, temps] : l'écart affiché en course se compte contre lui (15g-ui.js) */
  function times(g) {
    const o = {}, L = []; let s0 = 0, d = 0;
    for (let i = 0; i < g.length; i += 6) { Track.project(g[i] / 20, g[i + 2] / 20, o, i ? s0 : null, g[i + 1] / 20); d += Track.wrapDelta(o.s, s0); s0 = o.s; if (!L.length || d > L[L.length - 1][0]) L.push([d, i / 6 * DT]); }
    return L.length > 20 ? L : null;
  }
  const on = (G) => G.special && G.special.id === 'ta' && key;
  /* un point toutes les 0,12 s pile, calculé entre deux images (avant : la position de l'image suivante, jusqu'à un mètre plus loin : le fantôme avançait par à-coups) */
  let last = null;
  function sample(G) {
    const p = G.player, g = p.group, now = { t: G.time, v: [g.position.x * 20, g.position.y * 20, g.position.z * 20, g.rotation.x * 1000, g.rotation.y * 1000, g.rotation.z * 1000] }, a = last && last.t < now.t && now.t - last.t < 0.5 ? last : now; last = now;
    for (let t; (t = p.lapStart + rec.length / 6 * DT) <= now.t;) {
      const f = now.t > a.t ? clamp((t - a.t) / (now.t - a.t), 0, 1) : 1;
      for (let k = 0; k < 6; k++) { let d = now.v[k] - a.v[k]; if (k > 2) d -= Math.round(d / 6283.185) * 6283.185; rec.push(Math.round(a.v[k] + d * f)); }
    }
  }
  function update(G, dt) {
    if (!on(G)) { if (mesh) mesh.visible = false; return; }
    const p = G.player, R = G.race;
    if (R.state !== 'green' || p.lapIdx < 0 || p.finished) { mesh.visible = false; return; }
    if (p.lapIdx !== lastIdx) { rec = []; lastIdx = p.lapIdx; }
    if (rec.length < 6000) sample(G);
    if (!ghost) { mesh.visible = false; return; }
    const t = (G.time - p.lapStart) / DT, i = Math.floor(t), n = ghost.length / 6;
    if (i < 0 || i >= n - 1) { mesh.visible = false; return; }
    const f = t - i, a = i * 6, b = a + 6, L = (k) => (ghost[a + k] + (ghost[b + k] - ghost[a + k]) * f);
    let dy = ghost[b + 4] - ghost[a + 4]; if (dy > 3142) dy -= 6283; else if (dy < -3142) dy += 6283;        // cap : le plus court chemin
    mesh.position.set(L(0) / 20, L(1) / 20, L(2) / 20); mesh.rotation.set(L(3) / 1000, (ghost[a + 4] + dy * f) / 1000, L(5) / 1000); mesh.visible = true;
  }
  /* fin d'un tour : nouveau record ? on garde ce tour comme fantôme */
  function lap(G, lapTime) {
    if (!on(G) || !isFinite(lapTime) || rec.length < 60) return false;
    if (lapTime >= best) return false;
    best = lapTime; const own = rec.slice(); if (!rival) ghost = own; const T2 = Save.quick.tt;
    delete T2[key]; T2[key] = { v: 2, t: Math.round(lapTime * 100) / 100, g: own };          // le record garde TON tour (avant : face à un fantôme reçu, c'était le tour de l'autre qui était gardé)
    const ks = Object.keys(T2); for (const k2 of ks.slice(0, -TT_MAX)) delete T2[k2]; for (const k2 of ks.slice(-TT_MAX, -TT_GHOST)) T2[k2].g = [];          // un temps pèse peu, un fantôme beaucoup (quota) : tous les temps restent, avec les 40 derniers fantômes
    G.persist(); return true;
  }
  return { begin, update, lap, get best() { return best; }, get rival() { return rival; }, ref: (G) => (on(G) ? ref : null), hide() { if (mesh) mesh.visible = false; } };
})();

/* ---------- configuration ---------- */
const quickCfg = () => Save.quick.last;
/* nombre maximum de voitures pour une catégorie (rallycross : 6, comme en vrai ; karting : 30…) */
const catMaxField = (cat) => { const k = CAT[cat], D = k && DISC[k.disc]; return Math.min(Game.cars.length || CFG.race.maxCars || 36, (D && D.field) || 36); };
const quickDrift = (q) => DISC[CAT[q.cat].disc].scoring === 'drift' && Game.qTab === 'race';          // drift : c'est le format qui fixe les voitures et la durée
const quickField = (q) => quickDrift(q) ? Drift.FORMATS[q.drf | 0].cars : Math.min(catMaxField(q.cat), q.field || gridAuto(q.cat, Versions.key(q)));          // Auto suit le plateau de la discipline
const quickLaps = (q) => { const D = DIST[q.laps] || DIST[1], t = Versions.key(q), d = TRACKS[t], o = TRACKS[q.track]; if (quickDrift(q)) return clamp(Math.round(80 / lapReal(d, q.cat, q.phys)), 1, 4); return D.pct ? Math.max(3, Math.round((REAL_LAPS[q.track] || 200) * (d.trace && o.len ? o.len / d.len : 1) * D.pct / 100)) : lapsForMin(D.min, d, q.cat, q.phys); };
const quickMinutes = (q) => Math.max(1, Math.round(raceSecs(quickLaps(q), Versions.key(q), q.cat, q.phys) / 60));
const durLabel = (i) => { const L = SETTINGS.find((s) => s.key === 'laps'); return L && L.opts[i] != null ? T(L.opts[i]) : ''; };
const catPlayable = (k) => !!(k && Save.unlocked(k.id) && k.disc && DISC[k.disc]);          // carrière : progression affichée ; hors carrière tout est ouvert, assumé dans l'UI (volet C, choix le moins cassant)
const catFree = (k) => !!(k && k.disc && DISC[k.disc]);          // course rapide, à deux, contre-la-montre, championnat, éditeur : tout est ouvert pour s'amuser
const skillName = (v) => { let best = SKILL_PRESETS[0]; for (const p of SKILL_PRESETS) if (Math.abs(p[0] - v) < Math.abs(best[0] - v)) best = p; return T(best[1]); };

Object.assign(Game, {
  qTab: 'race', qAdv: false, qOpg: 'run', quickOpen: false, qView: 'envie',          // qView : l'écran ouvert (QUICK_VIEWS, 15i1-parcours.js)
  /* sans mode : « ton envie » ; avec un mode : son dernier écran, prêt à partir ; ou l'écran demandé */
  showQuick(tab, view) {
    if (tab === 'edit') { this.showEditor(); return; }
    if (tab === 'online') { this.hub = 'multi'; this.showM2(NetRoom.on ? 'room' : 'multi'); return; }
    if (NetRace.live) NetRace.stop(this);
    this.hideEditor(); this.m3Restore(); this._chAsk = 0; if (tab) this._edBack = false; if (!this.quickOpen) this._qSeen = '';          // écran rouvert : on repart du haut
    this.endSpecial(); this.hideTitle(); this.hideCareers && this.hideCareers(); $('results').classList.remove('on');
    if (this.mode !== 'quick') this.setMode('quick');
    if (this.race.state !== 'menu') this.race.state = 'menu';
    Ghost.hide(); Save.clearOver();
    if (tab) this.qTab = tab; else if (this.qTab === 'fun' || this.qTab === 'hall') this.qTab = 'race';
    this._qDoor = tab ? '' : view || ''; this.qView = view || (tab ? this.qSteps().slice(-1)[0] : 'envie'); this.qFix(quickCfg());
    this.quickOpen = true; this.syncMenu(); this.menuBar('quick', 'tQuick'); this.renderQuick(); $('quick').classList.add('on');
  },
  /* catégorie jouable dans cet onglet, circuit de la catégorie */
  qFix(q) {
    if (this.qTab === 'fun' || this.qTab === 'hall') { if (q.cat !== 'kart') { this._qCat = [q.cat, q.track]; q.cat = 'kart'; } } else if (this._qCat) { if (q.cat === 'kart') [q.cat, q.track] = this._qCat; this._qCat = null; }          // Kart fun ne change pas la catégorie choisie ailleurs
    if (!this.qmCat(CAT[q.cat])) q.cat = 'stock'; this.qTrackFix(q);
  },
  hideQuick() { if (!this.quickOpen) return; this.quickOpen = false; $('quick').classList.remove('on'); this.syncMenu(); },
  /* retour : l'écran d'avant */
  quickBack() {
    const v = this.qView, S = this.qSteps(), i = S.indexOf(v);
    if (v === 'era') { this.qView = 'cat'; this.renderQuick(); return; }
    if (v === 'envie' || v === this._qDoor) { this.hideQuick(); this.showTitle(); return; }
    if (i > 0 && !(i === 1 && this._qFiche)) this.qView = S[i - 1]; else if (i >= 0 && this._qFiche) this.qView = 'fiche'; else if (v === 'fiche') { this._qFiche = false; this.qView = 'cats'; } else this.qView = v === 'fun' || v === 'cats' ? 'envie' : this.qHome();
    this.renderQuick();
  },
  /* suite : l'écran d'après, ou le départ */
  quickNext() { const S = this.qSteps(), i = S.indexOf(this.qView === 'era' ? 'cat' : this.qView); if (i < 0 || i === S.length - 1) { this.quickGo(); return; } this.qView = S[i + 1]; this.renderQuick(); },
  /* Entrée sans bouton choisi : la suite ; sur « ton envie », une course */
  quickEnter() { const v = this.qView; if (v === 'fun') this.quickAct('mode:party'); else if (v === 'envie' || v === 'cats' || v === 'fiche') this.quickAct('mode:race'); else this.quickNext(); },
  qSection: (h, body) => '<div class="qsec"><div class="qh">' + h + '</div>' + body + '</div>',
  qSport(q) { return Sport.of((CAT[q.cat] || {}).disc); },          // fiche de règles du sport choisi (05z-sports.js)
  /* B34/B32 : résumé compact des paramètres effectifs (règles, météo, conduite, usure, gommes, aides) */
  qSummary(q, withQ) {
    /* court : ce qui change vraiment la course ; usure, gommes et rattrapage seulement s'ils ne sont pas ceux d'origine */
    const W = SETTINGS.find((s) => s.key === 'weather');
    return [T({ simple: 'Règles simples', full: 'Règles complètes' }[q.rules] || 'Règles personnalisées'), withQ && T('qualifications'), T(W.opts[q.weather]), T(PHYS_MODES[q.phys].name),
      q.wear && T('usure {u}', { u: T(QUICK_WEAR[q.wear | 0][1]).toLowerCase() }), q.tyre && T('gommes {g}', { g: [T('Auto'), T('Tendres'), T('Moyennes'), T('Dures')][q.tyre | 0].toLowerCase() }), q.cu && T('rattrapage oui')].filter(Boolean).join(' · ');
  },
  /* « Simple » et « Complet » : seulement les règles qui existent dans ce sport */
  qRuleTxt(id, base) {
    const d = id, L = QUICK_RULE_ROWS.filter(([k]) => Sport.rule(d, k)); if (L.length === QUICK_RULE_ROWS.length || base === 'custom') return T(QUICK_RULES.find((r) => r[0] === base)[2]);
    const nm = L.filter(([k]) => k !== 'pitgame').map(([k, n]) => T(k === 'yellow' ? 'Drapeaux jaunes' : n)).join(', ');
    return base === 'full' ? T('Avec : {l}.', { l: nm }) : T('Sans : {l}.', { l: nm });
  },
  qChips(k, list, cur) { return '<div class="qchips">' + list.map(([v, n]) => '<div class="chip' + (v === cur ? ' on' : '') + '" data-q="' + k + ':' + v + '" role="button">' + n + '</div>').join('') + '</div>'; },
  /* la liste courte des catégories (championnat), par famille */
  qCats(q) { return catGroups((k) => this.qmCat(k)).map(([f, L]) => L.map((k) => '<div class="qcat' + (q.cat === k.id ? ' on' : '') + '" style="--fc:' + f[2] + '" data-q="cat:' + k.id + '" role="button" title="' + escH(T(k.desc)) + '">' + catLogo(k.id, 'sm') + escH(T(k.name)) + '</div>').join('')).join(''); },
  /* la grille des circuits : tracé, longueur, et ce que tu y as déjà fait avec cette voiture */
  qTracks(q) {
    const fun = this.qTab === 'fun' && this.qView !== 'fiche';
    return DISC[CAT[q.cat].disc].tracks.filter((id) => this.qTab !== 'hall' || this.qView === 'fiche' || TRACKS[id].salle).map((id) => {
      const c = Object.assign({}, q, { track: id }), b = Save.quick.best[QMem.key(c, fun)], r = Save.quick.tt[this.qKey(c)], t = Math.min((b && b[3]) || Infinity, r ? r.t : Infinity), m = this.root.meta.medals[ttKey(this.qKey(c))] || 0;
      return '<div class="qtrk' + (q.track === id ? ' on' : '') + '" data-q="track:' + id + '" role="button"' + (q.track === id && this.qView === 'trk' ? ' data-nav="first"' : '') + '>' + trackSvg(id) + '<span>' + escH(T(TRACKS[id].name)) + (TRACKS[id].len ? ' <small>' + fmtKm(TRACKS[id].len) + '</small>' : '') + '</span>' + (b || isFinite(t) ? '<em class="qtb">' + (b && b[2] ? '<b>' + ord(b[2]) + '</b>' : '') + (isFinite(t) ? fmtTime(t) : '') + '</em>' : '') + (m ? '<i class="qtm m' + m + '"></i>' : '') + '</div>';
    }).join('');
  },
  /* audit 8 (lot G) : courir pour une écurie, au volant n° 1 ou n° 2 */
  qTeam(q) {
    const dId = (CAT[q.cat] || {}).disc, cpt = !q.same && Concept.on(dId), tm = q.tm > 0 && q.tm <= Meta.NT ? q.tm : 0, t0 = tm ? Meta.team(tm - 1) : null, sw = (t) => '<i class="tsw" style="background:' + hex6(t.body) + ';border-color:' + t.c2 + '"></i>';
    return this.qSection(T('Ton écurie'), this.qChips('tm', [[0, T('Aucune')]].concat(TEAMS.map((t, i) => [i + 1, sw(t) + escH(T(t.name))])), tm) +
      (t0 ? '<div class="qseat">' + this.qChips('seat', [[1, T('Voiture n° 1')], [2, T('Voiture n° 2')]], q.seat === 2 ? 2 : 1) + '</div>' : '') +
      '<div class="qnote">' + (t0 ? T('Tu cours pour {t}, à ses couleurs. Ton coéquipier : {m}.', { t: escH(T(t0.name)), m: escH(this.quickMate(tm - 1, q.seat)) }) + (this.qModel(q) ? ' ' + T('Voiture : {v}.', { v: escH(Modeles.get(DISC[dId].body, this.qModelAt(q)).name) }) : '') + (cpt ? ' ' + Concept.chips(Concept.forTeam(tm - 1, 0), dId) : '') : T('Tu cours pour ton compte, avec ta livrée.')) + '</div>');
  },
  /* les options rangées en pages courtes (avant : une seule liste de vingt lignes, elle-même repliée sous « Options avancées ») */
  qAdvPages(q) {
    const rules = QUICK_RULES.find((r) => r[0] === q.rules) || QUICK_RULES[0], row = (lab, body) => '<div class="srow"><div class="sl"><b>' + lab + '</b></div>' + body + '</div>';
    const dSp = CAT[q.cat].disc, Sp = Sport.of(dSp);
    const wx = this.qSky(q) + this.qDmg(q);
    const car = '<div class="srow"><div class="sl"><b>' + T('Usure et carburant') + '</b><small>' + (Sp.stops === 'plan' || (q.wear | 0) === 2 ? T(QUICK_WEAR[q.wear | 0][2]) : (q.wear | 0) === 1 && Sp.stops === 'repair' ? T(QUICK_WEAR[1][2]) : T('Un train et un plein durent toute la course : pas d\'arrêt prévu dans cette catégorie')) + '</small></div>' + this.qChips('wear', QUICK_WEAR.filter(([v]) => v !== 1 || Sp.stops !== 'none').map(([v, n]) => [v, T(n)]), Sp.stops === 'none' && (q.wear | 0) === 1 ? 0 : q.wear | 0) + '</div>' +
      (Avant.on() || Tyres.n(DISC[CAT[q.cat].disc]) < 2 ? '' : '<div class="srow"><div class="sl"><b>' + T('Gommes au départ') + '</b><small>' + T(q.tyre ? 'Tes pneus pour le premier relais' : 'Auto : les mieux adaptées à la longueur du premier relais') + '</small></div>' + this.qChips('tyre', [[0, T('Auto')], [1, T('Tendres')], [2, T('Moyennes')], [3, T('Dures')]].slice(0, 1 + Tyres.n(DISC[CAT[q.cat].disc])), q.tyre | 0) + '</div>') +
      '<div class="srow"><div class="sl"><b>' + T('Voitures') + '</b><small>' + T(q.same ? 'Toutes identiques : seul le pilotage fait la différence' : 'Chaque écurie a sa voiture, avec deux qualités et un défaut (ligne droite, virages rapides, virages lents, sorties de virage) : l\'ordre change selon le circuit. Sans écurie, la tienne est la voiture standard, qui les vaut en moyenne') + '</small></div>' + this.qChips('same', [[0, T('Différentes')], [1, T('Identiques')]], q.same | 0) + '</div>' +
      (() => {          // audit 8 (lot J) : générations de voitures de la catégorie ; les anciennes restent jouables
          const L = typeof Inter !== 'undefined' ? Inter.gensOf(q.cat) : null; if (!L) return ''; const g = Math.min(q.cgen | 0, L.length - 1);
          return '<div class="srow"><div class="sl"><b>' + T('Génération') + '</b><small>' + escH(T(L[g].desc)) + '</small></div>' + this.qChips('cgen', L.map((x, i) => [i, T(x.name)]), g) + '</div>';
        })();
    const foe = (() => { const mx = catMaxField(q.cat), list = QUICK_FIELDS.filter((v) => v <= mx); if (!list.includes(mx)) list.push(mx);          // seulement les nombres possibles dans cette catégorie
          return '<div class="srow"><div class="sl"><b>' + T('Nombre de voitures') + '</b><small>' + T('Toi compris · {n} au maximum en {k}', { n: mx, k: T(CAT[q.cat].name) }) + '</small></div>' +
            this.qChips('field', list.map((v) => [v, v ? String(v) : T('Auto ({n})', { n: quickField(Object.assign({}, q, { field: 0 })) })]), q.field > mx ? mx : q.field) + '</div>'; })() +
      '<div class="srow"><div class="sl"><b>' + T('Combativité des adversaires') + '</b><small>' + T(['Comme leurs pilotes', 'Ils laissent de la place et prennent moins de risques', 'Ils attaquent, ferment la porte et se touchent plus'][q.aggr | 0]) + '</small></div>' + this.qChips('aggr', [[0, T('Normale')], [1, T('Calme')], [2, T('Agressive')]], q.aggr | 0) + '</div>' +
      (() => {          // audit 8 (lot A3) : les écuries en piste (deux voitures chacune, même livrée), avec leur voiture (lot A2)
          const dId = (CAT[q.cat] || {}).disc, D = DISC[dId] || {}, n = Math.max(2, Math.min(q.field || gridAuto(q.cat, Versions.key(q)), D.field || CFG.race.maxCars, CFG.race.maxCars)), nT = Math.ceil((n - 1) / 2), ids = [];
          for (let i = 0; i < nT; i++) if (Meta.team(i)) ids.push(i);
          const cpt = !q.same && Concept.on(dId);
          if (q.tm > 0 && !ids.includes(q.tm - 1) && Meta.team(q.tm - 1)) { ids.pop(); ids.push(q.tm - 1); }          // lot G : ton écurie est toujours au départ
          return '<div class="srow"><div class="sl" style="width:100%"><b>' + T('Écuries') + '</b><small>' + T('{n} écuries de deux voitures, à la même livrée.', { n: ids.length }) + '</small><div class="chips"><div class="chip" data-bs="teamed" role="button">' + T('Renommer, repeindre ▸') + '</div></div>' +
            ids.map((i) => { const t = Meta.team(i); return '<div class="cptl"><span><i class="tsw" style="background:' + hex6(t.body) + ';border-color:' + t.c2 + '"></i>' + escH(T(t.name)) + '</span>' + (cpt ? Concept.chips(Concept.forTeam(i, 0), dId) : '') + '</div>'; }).join('') + '</div></div>';
        })();
    const rul = (!Sp.laps ? '' : '<div class="srow"><div class="sl"><b>' + T('Départ') + '</b><small>' + T(['Comme dans la vraie catégorie', 'Feux, voitures arrêtées sur la grille', 'Derrière la voiture de sécurité, en roulant'][q.stype | 0]) + '</small></div>' + this.qChips('stype', [[0, T('Selon la catégorie')], [1, T('Arrêté')], [2, T('Lancé')]], q.stype | 0) + '</div>') +
      (Sp.stops === 'none' || Sp.energy || Sp.elec ? '' : '<div class="srow"><div class="sl"><b>' + T('Arrêt obligatoire') + '</b><small>' + T('Dès 10 min de course : au moins un arrêt avec changement de pneus, sinon une pénalité, le temps d\'un arrêt, plus 10 s') + '</small></div>' + this.qChips('mstop', [[0, T('Non')], [1, T('Oui')]], q.mstop | 0) + '</div>') +
      '<div class="srow"><div class="sl"><b>' + T('Règles') + '</b><small>' + this.qRuleTxt(dSp, rules[0]) + '</small></div>' + this.qChips('rules', QUICK_RULES.map(([v, n]) => [v, T(n)]), q.rules) + '</div>' +
      (q.rules === 'custom' ? QUICK_RULE_ROWS.filter(([k]) => Sport.rule(dSp, k)).map(([k, n]) => row(T(n), this.qChips('rule-' + k, [[0, T('Non')], [1, T('Oui')]], q[k]))).join('') : '');
    const aid = ['assist', 'brakeA', 'autogas', 'hint'].map((k) => { const S = SETTINGS.find((s) => s.key === k); return row(T(S.label), this.qChips('aid-' + k, [[-1, T('Comme dans Réglages')]].concat(S.opts.map((o, i) => [i, T(o)])), q[k])); }).join('') +
      '<div class="srow"><div class="sl"><b>' + T('Rattrapage') + '</b><small>' + T('Loin derrière, ta voiture gagne jusqu\'à {n} % de vitesse ; le gain disparaît dans le top 5. Un voyant ⇡ s\'affiche quand il agit.', { n: dec(CatchUp.MAX * 100, 1) }) + '</small></div>' + this.qChips('cu', [[0, T('Non')], [1, T('Oui')]], q.cu === 0 ? 0 : 1) + '</div>';

    return [['wx', 'Heure et dégâts', wx], ['car', 'Voiture', car], ['foe', 'Adversaires', foe], ['rul', 'Règles', rul], ['aid', 'Aides', aid]];
  },
  /* une rangée d'onglets, puis la page choisie ; les autres restent dans la page, cachées */
  qPager(P) {
    const cur = P.some((p) => p[0] === this.qOpg) ? this.qOpg : P[0][0];
    return '<div class="qopt" role="tablist">' + P.map(([id, n]) => '<div class="chip' + (id === cur ? ' on' : '') + '" data-q="opg:' + id + '" role="button">' + T(n) + '</div>').join('') + '</div>' +
      P.map(([id, , h]) => '<div class="qopg"' + (id === cur ? '' : ' hidden') + '>' + h + '</div>').join('');
  },
  /* championnat : les mêmes pages, repliées sous une ligne qui les résume */
  qAdvanced(q) {
    const W = SETTINGS.find((s) => s.key === 'weather'), DM = SETTINGS.find((s) => s.key === 'dmg'), rules = QUICK_RULES.find((r) => r[0] === q.rules) || QUICK_RULES[0], N = quickField(q), sky = QUICK_SKIES.find((s) => s[0] === q.sky) || QUICK_SKIES[0];
    const sum = T('{n} voitures', { n: N }) + ' · ' + T(W.opts[q.weather]) + ', ' + T(sky[1]).toLowerCase() + ' · ' + T('dégâts {d}', { d: T(DM.opts[q.dmg]).toLowerCase() }) + ' · ' + T(PHYS_MODES[q.phys].name) + ' · ' + T('règles : {r}', { r: T(rules[1]).toLowerCase() }) + (q.cu ? ' · ' + T('rattrapage actif') : '');          // plan 2027, lot 2 : le coup de pouce se voit dans le résumé
    return '<div class="qadv' + (this.qAdv ? ' open' : '') + '"><div class="qadvh" data-q="adv" role="button" aria-expanded="' + this.qAdv + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><b>' + T('Avancé') + '</b><span>' + escH(sum) + '</span></div>' + (this.qAdv ? '<div class="qadvb">' + this.qPager(this.qAdvPages(q)) + '</div>' : '') + '</div>';
  },
  /* l'époque de la voiture (05y-epoques.js) : les flèches, ou la vue de choix en grand */
  qEra(q) {
    if (!Epoques.has(q.cat)) return ''; const e = Epoques.now(q.cat), K = Epoques.kinds(q.cat);
    if (K && Epoques.hall(q.track) && !Epoques.list(q.cat).some((x) => x.indoor)) return '<div class="qmdl qmera"><span>' + escH(T(e.name)) + '<small>' + T('Le kart de la salle') + '</small></span></div>';          // en salle, on prend le kart qu'on te donne
    return '<div class="qmdl qmera"><div class="qsb" data-q="eram:-1" role="button" aria-label="' + T(K ? 'Kart précédent' : 'Époque précédente') + '">' + QARR[0] + '</div><span data-q="view:era" role="button">' + escH(T(e.name)) + '<small>' + T(K ? 'Tous les karts' : 'Toutes les époques') + '</small></span><div class="qsb" data-q="eram:1" role="button" aria-label="' + T(K ? 'Kart suivant' : 'Époque suivante') + '">' + QARR[1] + '</div></div>';
  },
  qKey: (q) => QMem.key(q),          // clé du record au contre-la-montre
  /* le modèle de voiture, dans les catégories qui en ont plusieurs (05s-modeles.js) : à choisir, sauf si l'on court pour une écurie */
  qModel(q) {
    const kind = DISC[CAT[q.cat].disc].body || 'stock', i = this.qModelAt(q), disc = CAT[q.cat].disc; if (Modeles.choices(kind) < 2) return '';
    const m = Modeles.get(kind, i), name = '<span title="' + escH(T(m.desc)) + '">' + escH(m.name) + Fiche.chips(m, disc) + '</span>'; if (this.qTeamAt(q) >= 0) return '<div class="qmdl">' + name + '</div>';
    return '<div class="qmdl"><div class="qsb" data-q="mdl:-1" role="button" aria-label="' + T('Voiture précédente') + '">' + QARR[0] + '</div>' + name + '<div class="qsb" data-q="mdl:1" role="button" aria-label="' + T('Voiture suivante') + '">' + QARR[1] + '</div></div>';
  },
  qTeamAt(q) { return this.qTab === 'race' && q.tm > 0 && q.tm <= Meta.NT ? q.tm - 1 : -1; },          // l'écurie choisie, −1 sans écurie (contre-la-montre et à deux : toujours sans)
  qModelAt(q) { const kind = DISC[CAT[q.cat].disc].body || 'stock', t = this.qTeamAt(q); return t >= 0 ? Modeles.ofTeam(kind, t) : Modeles.own(this, kind); },
  /* durées : trois courtes, et celle choisie (la liste entière est dans « Avancé ») */
  qLaps(q) { const o = SETTINGS.find((s) => s.key === 'laps').opts; return this.qChips('laps', o.map((n, i) => [i, T(n)]).filter(([i]) => i < 4 || i === q.laps), q.laps); },
  /* le curseur précis a bougé : les cinq noms suivent, sans redessiner (le curseur garderait mal la main) */
  quickLevel() { const q = quickCfg(), n = skillName(q.skill); for (const e of document.querySelectorAll('#qkBody .qess [data-q^="skill:"]')) e.classList.toggle('on', e.textContent === n); },
  /* Défis : aujourd'hui ou cette semaine */
  qDefis() { return this.qChips('tab', [['daily', T('Aujourd\'hui')], ['week', T('Cette semaine')]], this.qTab); },
  quickDaily() {
    const d = Modes.daily(), D = DISC[d.disc], m = this.root.meta, best = m.daily && m.daily.d === d.date ? m.daily.best : 0, W = SETTINGS.find((s) => s.key === 'weather');
    const sky = QUICK_SKIES.find((s) => s[0] === d.sky) || QUICK_SKIES[0];
    const L = this.qDefis() + '<div class="qdaily"><div class="qh">' + T('Le défi d\'aujourd\'hui') + '</div><p>' + T('Une course imposée, la même pour tout le monde aujourd\'hui. Elle change chaque jour.') + '</p>' +
      '<div class="qtags"><span>' + escH(T(D.name)) + '</span><span>' + escH(T(TRACKS[d.track].name)) + '</span><span>' + T('{n} tours', { n: d.laps }) + '</span><span>' + T(W.opts[d.weather]) + '</span><span>' + T(sky[1]) + '</span><span>' + T('départ {r}', { r: ord(d.grid) }) + '</span></div>' +
      '<div class="qh" style="margin-top:14px">' + T('Objectif') + '</div><p>' + Modes.dailyGoal(d) + '</p>' +
      '<div class="qmedals">' + [1, 2, 3].map((q) => '<span class="qmed' + (best >= q ? ' got m' + q : '') + '"><i></i>' + T(['', 'Bronze', 'Argent', 'Or'][q]) + '</span>').join('') + '</div></div>' +
      '<div class="qold"><div><b>' + T('Défis, scénarios, école et coupes') + '</b><span>' + T('Pour s\'entraîner et gagner des médailles.') + '</span></div><div class="chip" data-q="modes" role="button">' + T('Ouvrir ▸') + '</div></div>';
    const R = '<div class="qprev">' + trackSvg(d.track, 'trk big') + '</div><div class="qpname">' + escH(T(TRACKS[d.track].name)) + '</div><div class="qpsub">' + escH(T(D.name)) + '</div>' +
      '<div class="btn qgo" data-q="go" role="button">' + T('RELEVER LE DÉFI') + '</div>';
    return [L, R];
  },
  /* ---------- actions ---------- */
  revealAdv() {                // options avancées ouvertes : on ne fait défiler que ce qu'il faut pour les voir (l'ancien « scrollIntoView start » envoyait le bloc tout en haut : la page sautait)
    const a2 = document.querySelector('#qkBody .qadv'); if (!a2) return;
    let sc = a2.parentElement; while (sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight + 2)) sc = sc.parentElement;
    if (!sc) return;
    const r = a2.getBoundingClientRect(), v = sc.getBoundingClientRect(), over = r.bottom - v.bottom + 12, room = r.top - v.top - 8;
    if (over > 0 && room > 0) sc.scrollBy({ top: Math.min(over, room, 180), behavior: 'smooth' });      // au plus ~ une rangée d'options : pas de grand saut
  },
  quickAct(a, el) {
    const q = quickCfg(), [k, v] = a.split(/:(.*)/);
    const redraw = () => { this.persist(); this.renderQuick(); };
    if (k === 'tab') { this.qTab = v; this.qFix(q); if (!this.qSteps().includes(this.qView)) this.qView = this.qSteps()[0]; this.renderQuick(); return; }
    if (k === 'mode') { const from = this.qView === 'fiche'; this.qTab = v; this.qFix(q); const S = this.qSteps(); this._qFiche = from; this.qView = from && S[0] === 'cat' && v !== 'fun' ? S[1] : S[0]; this.renderQuick(); return; }          // depuis la page d'une catégorie, la voiture est déjà choisie
    if (k === 'funcat') { this.qTab = 'race'; this.qFix(q); this._qFiche = false; if (q.cat !== v) this.qSetCat(q, v); this.qView = 'cat'; return redraw(); }
    if (k === 'next') { this.quickNext(); return; }
    if (k === 'fiche') { if (this.qTab === 'fun' || this.qTab === 'hall') { this.qTab = 'race'; this.qFix(q); } if (q.cat !== v) this.qSetCat(q, v); this.qView = 'fiche'; return redraw(); }
    if (k === 'again') { const r = Save.quick.rec[+v]; if (!r) return; this.qTab = r.tab; if (r.tab === 'fun' || r.tab === 'hall') { this.qFix(q); q.track = r.cfg.track; } else { delete q.era; Object.assign(q, Save.sanQCfg(r.cfg)); } this.qFix(q); this.quickGo(); return; }
    if (k === 'career') { this.hideQuick(); if (Save.careers().length) this.showCareers(); else this.careerAct('new'); return; }
    if (k === 'editor') { this.hideQuick(); this.showEditor(); return; }
    if (k === 'reset') { const c = q.cat, t = q.track; delete Save.quick.cars[c]; delete q.era; Object.assign(q, QMem.cfg(c, { track: t })); this.toast(T('Réglages d\'origine remis'), 1400); return redraw(); }
    if (k === 'mset') { Modeles.pick(this, DISC[CAT[q.cat].disc].body || 'stock', +v); return redraw(); }
    if (k === 'ver' || k === 'trace' || k === 'surf') { q[k] = v; this.qTrackFix(q); return redraw(); }
    if (k === 'karts' || k === 'suits' || KartFun.PARTS.includes(k)) { this.funPick(k, +v); return redraw(); }
    if (k === 'funbuy') { const [g, i] = v.split('='); this.funBuy(g, +i); return redraw(); }
    if (k === 'duquit') { this.duelQuit(); return; }
    if (k === 'view') { if (v === 'fun' || v === 'envie' || v === 'cats') this._qFiche = false; this.qView = this.qView === v || !v ? (this.qView === 'era' ? 'cat' : this.qView) : v; this.renderQuick(); return; }
    if (k === 'catm') { const L = [].concat(...catGroups((x) => this.qmCat(x)).map((g) => g[1])), i = L.findIndex((x) => x.id === q.cat); return this.quickAct('cat:' + L[(i + (+v) + L.length) % L.length].id, el); }
    if (k === 'trkm') { const L = DISC[CAT[q.cat].disc].tracks.filter((id) => this.qTab !== 'hall' || TRACKS[id].salle), i = L.indexOf(q.track); return this.quickAct('track:' + L[(i + (+v) + L.length) % L.length], el); }
    if (k === 'mdl') { const b = DISC[CAT[q.cat].disc].body || 'stock', v1 = +v; Modeles.step(this, b, v1); return redraw(); }
    if (k === 'go') { this.quickGo(); return; }
    if (k === 'opg') { this.qOpg = v; this.renderQuick(); return; }
    if (k === 'adv') { this.qAdv = !this.qAdv; this.renderQuick(); if (this.qAdv) this.revealAdv(); return; }
    if (k === 'cat') {          // un second appui sur la voiture choisie passe à la suite
      if (!catFree(CAT[v])) return; if (v === q.cat) { if (el && this.qView === 'cat') this.quickNext(); return; }
      if (this.qTab === 'champ') { q.cat = v; delete q.era; this.qTrackFix(q); } else this.qSetCat(q, v); return redraw();
    }
    if (k === 'era') { q.era = Epoques.keep(q.cat, v); if (!q.era) delete q.era; return redraw(); }
    if (k === 'eram') { const L = Epoques.list(q.cat), i = L.findIndex((e) => e.id === Epoques.clean(q.cat, q.era)); return this.quickAct('era:' + L[(i + (+v) + L.length) % L.length].id, el); }
    if (k === 'track') { if (v === q.track && el && el.classList.contains('qtrk') && this.qView === 'trk') { this.quickNext(); return; } q.track = v; this.qTrackFix(q); return redraw(); }
    if (k === 'start') { const N = quickField(q), cur = q.start > 0 ? Math.min(q.start, N) : N, nx = clamp(cur + (+v), 1, N); q.start = nx === N ? 0 : nx; return redraw(); }
    if (k === 'heure') { if (+v === 1) delete q.heure; else q.heure = +v; return redraw(); }
    if (k === 'sky' || k === 'rules') { q[k] = v; return redraw(); }
    if (['laps', 'field', 'weather', 'dmg', 'phys', 'duoAi', 'ghost', 'ttLaps', 'duoN', 'elN', 'wear', 'mstop', 'tyre', 'stype', 'aggr', 'cu', 'same', 'cgen', 'tm', 'seat', 'skill', 'fspd', 'fgrav', 'fmix', 'fjeu', 'drf'].includes(k)) { q[k] = +v; if (!q.drf) delete q.drf; if (k === 'field' && q.start > quickField(q)) q.start = 0; return redraw(); }
    if (k.startsWith('rule-')) { q[k.slice(5)] = +v; return redraw(); }
    if (k.startsWith('aid-')) { q[k.slice(4)] = +v; return redraw(); }
    if (k === 'paint') { const t = this.qTab, w = this.qView; this.hideQuick(); this.openPanel('paint', () => this.showQuick(t, w)); return; }
    if (k === 'modes') { this.hideQuick(); this.openPanel('special', () => this.showQuick()); return; }
    if (k === 'fav') {
      const F = Save.quick.favs, name = T(TRACKS[q.track].name) + ' · ' + T(CAT[q.cat].name) + (Epoques.has(q.cat) && q.era ? ' · ' + T(Epoques.get(q.cat, q.era).tag) : '') + ' · ' + durLabel(q.laps);
      const dropped = F.length >= 8 ? F[F.length - 1].name : '';
      F.unshift({ name, tab: this.qTab, cfg: Save.sanQCfg(JSON.parse(JSON.stringify(q))) }); if (F.length > 8) F.length = 8;
      this.toast(dropped ? T('Favori enregistré. Le plus ancien ({n}) a été retiré : 8 favoris maximum.', { n: dropped }) : T('Favori enregistré'), dropped ? 3600 : 1400); return redraw();
    }
    if (k === 'favload') { const f = Save.quick.favs[+v]; if (!f) return; this.qTab = QUICK_MODES[f.tab] ? f.tab : 'race'; this.qFix(q); delete q.era; Object.assign(q, Save.sanQCfg(f.cfg)); this.qFix(q); this._qFiche = false; this.qView = this.qSteps().slice(-1)[0]; return redraw(); }          // droit au dernier écran, avec ses réglages
    if (k === 'favren') { this._favRename = +v; this.renderQuick(); const inp = document.getElementById('favNameIn'); if (inp) { inp.focus(); inp.select(); } return; }
    if (k === 'favrencancel') { this._favRename = null; this.renderQuick(); return; }
    if (k === 'favrensave') { const f = Save.quick.favs[+v]; if (!f) return;
      const inp = document.getElementById('favNameIn'), name = inp ? inp.value.trim().slice(0, 48) : '';
      if (!name) { this.toast(T('Le nom du favori ne peut pas être vide.'), 2400); return; }
      f.name = name; this._favRename = null; this.toast(T('Favori renommé'), 1400); return redraw(); }
    if (k === 'favdel') {
      const f = Save.quick.favs[+v]; if (!f) return;
      if (this._favAsk !== v || performance.now() - (this._favAskT || 0) > 5000) { this._favAsk = v; this._favAskT = performance.now(); this.toast(T('Retirer le favori « {n} » ? Touche encore × pour confirmer.', { n: f.name }), 3600); return; }
      this._favAsk = null; Save.quick.favs.splice(+v, 1); this.toast(T('Favori retiré'), 1400); return redraw();
    }
  },
  /* DÉPART : course, écran partagé, contre-la-montre ou défi du jour */
  quickGo() {
    const tab = this.qTab; if (tab === 'champ' || tab === 'week' || tab === 'story') { this.m3Go(); return; }
    this.m3Restore(); this._edBack = false; const q = quickCfg();
    if (tab === 'daily') { this.persist(); this.hideQuick(); this.startSpecial('daily'); return; }
    const k = CAT[q.cat]; if (!catFree(k)) { this.toast(T('Catégorie verrouillée'), 1600); return; }
    const D = DISC[k.disc]; this.qTrackFix(q); if (!(tab === 'duel' && duelState(this.root.meta).run)) QMem.note(tab, q); if (D.scoring === 'drift' && tab === 'race') DriftJeu.serie();          // drift : une série de manches neuve (15zzzs-fun2.js)
    this.persist(); this.hideQuick(); Save.clearOver();
    if (tab === 'fun') { this.funGo(); return; }
    if (tab === 'party') { this.partyGo(); return; }
    if (tab === 'hall') { this.soirGo(); return; }
    if (tab === 'elim') { this.elimGo(); return; }
    if (tab === 'duel') { this.duelGo(); return; }
    if (tab === 'duo') { Duo.start(this, QMem.trackKey(q), k.disc, q.duoAi, q.duoN || 2); return; }
    if (tab === 'tt') { this.startTT(QMem.trackKey(q), k.disc, this.qKey(q)); return; }          // départ commun avec le chrono de la semaine (15w-modes3.js)
    this.endSpecial(); this.setMode('quick'); this.trackOverride = null; this.raceDiscId = null;
    this.startRace(); this.race.state = 'menu'; this.beginRace();
  },
  /* contre-la-montre : seul en piste, fantôme et record par catégorie et circuit (gk = « catégorie:circuit ») */
  startTT(track, disc, gk, week) {
    this.endSpecial(); this.special = { id: 'ta', track, disc, gk, week: week == null ? null : week, era: gk.split(':')[0] }; this.setMode('quick'); this.trackOverride = track; this.raceDiscId = disc; this.hideTitle(); this._ghBeat = 0;
    this.startRace(); const R = this.race; R.state = 'grid'; R.t = 0; Ghost.begin(this, gk);
  },
  /* première victoire sur un circuit : son miroir s'ouvre (05se-versions.js) */
  ouvreMiroir() { if (!Versions.victoire(Track.def)) return; this.persist(); const n = T(TRACKS[Track.lieuId].name); setTimeout(() => this.toast(T('Miroir gagné : {t}. Choisis-le dans Course rapide.', { t: n }), 4200), 1500); },
  /* ---------- fin de course ---------- */
  settleQuick() {
    if (this.qm && this.qm.id === 'duel') { this.duelSettle(); return; }          // duels : ni victoires ni podiums comptés pour une course à deux
    if (this.qm && this.qm.id === 'inv') { this.invSettle(); return; }          // épreuve sur invitation : réglée dans la carrière
    const p = this.player, pr = this.profile, out = p.out, seul = Drift.seul(this), rank = out || seul ? 0 : (p.finishPos || p.rank), st = pr.stats;
    if (!this.netRun && !this.race.cut && !seul) { QMem.settle(Save.quick.last, rank, p.bestLap, Fun.party() ? 2 : KartFun.active() ? 1 : 0); const ed = Editions.check(this, Save.quick.last.cat); if (ed) setTimeout(() => this.toast(T('Livrée gagnée : {n}. Elle t\'attend au garage.', { n: Editions.name(ed) }), 4200), 1500); }          // tes places et tes temps, par voiture et par circuit
    const nul = !!this.race.cut;          // en ligne, l'hôte a tout arrêté avant la mi-course : ni victoire, ni trophée, ni étoiles (avant : un départ de l'hôte au premier virage donnait une victoire)
    const o = this.profile.opt, assisted = CatchUp.peak > 0.004 || (this.flashbacks || 0) >= 3 || (o.assist >= 2 && o.brakeA >= 2) || (Save.quick.last && Save.quick.last.skill < 25);          /* C45 : aides fortes ou adversaires très lents hors carrière = résultat assisté */ this._assistedWhy = assisted;          // volet C : une victoire au rattrapage ne compte pas comme victoire aux compteurs/trophées (la course, elle, est bien gagnée à l'écran)
    if (!nul) { st.races++; if (!assisted) st.passes += this.passes; if (out) st.dnf++; else if (!assisted) { if (rank === 1) st.wins++; if (isPod(rank)) st.podiums++; }
    if (isFinite(p.bestLap) && (!st.bestLap || p.bestLap < st.bestLap)) st.bestLap = Math.round(p.bestLap * 100) / 100;
    pr.raceNo++; this.checkTrophies(null, rank, out, p);
    /* la boîte manuelle se propose une fois, quand le joueur tient bien la course : trois podiums sans grosse aide (jamais imposée) */
    if (!assisted && rank <= 3 && o.gearbox === 0 && o.assist < 2 && !o.manHint && Gearbox.n(p) > 1 && st.podiums >= 3) { o.manHint = 1; setTimeout(() => this.toast(T('Tu tiens bien la voiture. Envie d\'essayer la boîte manuelle ? Réglages, Pilotage.'), 5200), 800); }
    if (!assisted && rank === 1 && st.wins >= 3 && (o.assist >= 2 || o.brakeA >= 2 || o.autogas) && !o.aidHint) { o.aidHint = 1; setTimeout(() => this.toast(T('Trois victoires comptées : essaie de baisser une aide dans Réglages, tu es prêt.'), 5200), 800); }          /* C36 : retrait progressif proposé, jamais imposé */          /* drapeau assisté distinct de l'abandon (C38) */ this.persist(); }
    this.report = { quick: true, rank, out, retired: p.retired, start: this.startRank, passes: this.passes, best: p.bestLap, vmax: p.topSpeed || 0, n: this.fieldN || this.order.length,
      payPos: 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: pr.money, rivalPay: 0 };
    if (!nul && rank === 1 && this.fieldN > 1 && !this.netRun) this.ouvreMiroir();
    if (Fun.active() && !nul) this.funSettle(); if (Soiree.now()) this.soirSettle();
  },
  /* bouton « retour » des résultats (R9 : les cas particuliers des modules, autrefois 7 surcouches, dans l'ordre où elles s'appliquaient) */
  resultsBack() {
    if (this.essaiBack() || this.backDirt() || this.backTour() || this.backHist() || this.backEditor() || this.backModes() || this.backSide()) return;
    $('results').classList.remove('on');
    if (this.mode === 'career' && !this.special) { this.careerContinue(true); return; }
    const sp = this.special, tab = !sp ? 'race' : sp.id === 'duo' ? 'duo' : sp.id === 'ta' ? 'tt' : sp.id === 'daily' ? 'daily' : null;
    if (tab) { this.showQuick(tab); return; }
    this.endSpecial(); this.race.state = 'menu'; this.openPanel('special', () => this.showQuick('daily'));      // anciens modes : retour à leur liste
  }
});

/* ---------- branchements ---------- */
{
  const G = Game;
  /* R7 : rattrapage, fantôme et record du tour sont appelés par Game.startRace, Game.tickSystems et Game.onPlayerLap */
  G.resQuick = function () {          // R9 : appelé par Game.drawResults
    const r = this.report; if (!r || this.mode === 'career') return;
    $('btnGarage').textContent = T('COURSE RAPIDE');
    if (!r.quick) return;
    $('againTxt').textContent = T('REJOUER');
    const g = (lab, val, cls) => '<div class="g' + (cls ? ' ' + cls : '') + '"><span>' + lab + '</span><em>' + val + '</em></div>', gain = r.out ? 0 : r.start - r.rank;
    const S = Sport.of(this), top = g(T('Vitesse de pointe'), this.speedOut(r.vmax) + ' ' + (this.profile.opt.units ? 'mph' : 'km/h')), end = g(T('Arrivée'), r.out ? T('Abandon') : ord(r.rank) + ' / ' + r.n, 'tot');
    const h = '<h3>' + T('TA COURSE') + '</h3>' + (Drift.isOn(this) ? top : !S.laps ? end + g(T('Dégâts'), fmtPct(this.player.dmg)) + top          // derby : ni grille, ni dépassement, ni tour
      : g(T('Départ'), ord(r.start)) + end + (r.out ? '' : g(T('Places gagnées'), (gain > 0 ? '+' : '') + gain)) + (S.chrono ? g(T('Dépassements'), r.passes) + g(T('Meilleur tour'), isFinite(r.best) ? fmtTime(r.best) : '—') : '') + top);
    const rg = $('resGains'); if (rg._h !== h) { rg._h = h; rg.innerHTML = h; }
  };
}

Object.assign(I18N.en, {
  'Favori enregistré. Le plus ancien ({n}) a été retiré : 8 favoris maximum.': 'Favourite saved. The oldest one ({n}) was removed: 8 favourites max.',
  'Retirer le favori « {n} » ? Touche encore × pour confirmer.': 'Remove the favourite “{n}”? Tap × again to confirm.',
  'Favori retiré': 'Favourite removed',
  'Renommer ce favori': 'Rename this favourite', 'Valider': 'Confirm', 'Nom du favori': 'Favourite name', 'Favori renommé': 'Favourite renamed',
  'Le nom du favori ne peut pas être vide.': 'The favourite name cannot be empty.'
});          // B19


Object.assign(I18N.en, {
  'Loin derrière, ta voiture gagne jusqu\'à {n} % de vitesse ; le gain disparaît dans le top 5. Un voyant ⇡ s\'affiche quand il agit.': 'Far behind, your car gains up to {n}% speed; the boost fades in the top 5. A ⇡ light shows when it is active.',
  '{n} voitures · ≈ {m} min en tout': '{n} cars · ≈ {m} min in total, qualifying and formation lap included',
  'Règles simples': 'Simple rules', 'Règles complètes': 'Full rules', 'Règles personnalisées': 'Custom rules', 'qualifications': 'qualifying', 'usure {u}': '{u} wear', 'gommes {g}': '{g} tyres',
  'rattrapage oui': 'catch-up on', 'rattrapage non': 'catch-up off',
  'Joueur 1 : {k} (tes touches) ou 1re manette. Joueur 2 : flèches ou 2e manette. Joueur 3 : {j} ou 3e manette.': 'Player 1: {k} (your keys) or pad 1. Player 2: arrows or pad 2. Player 3: {j} or pad 3.',
  'Joueur 1 : {k} (tes touches) ou 1re manette, en haut. Joueur 2 : flèches ou 2e manette, en bas.': 'Player 1: {k} (your keys) or pad 1, top. Player 2: arrows or pad 2, bottom.',
  'À plusieurs sur un écran, les durées sont limitées à 10 % de la vraie course ; les longues durées sont en course rapide solo.': 'On a shared screen, race lengths are capped at 10% of the real race; longer lengths are in solo quick race.',
  'niveau {n}': 'level {n}',
  'Charger « {n} » ? Ta configuration actuelle sera remplacée. Touche encore le favori pour confirmer.': 'Load “{n}”? Your current setup will be replaced. Tap the favourite again to confirm.'
});          // B25/B32/B34/B35/B36/B37/N-B3

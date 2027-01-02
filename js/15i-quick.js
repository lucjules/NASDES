'use strict';
/* =====================================================================
   9k. COURSE RAPIDE : un écran, six onglets (Course, Kart fun, Survie et duels, Contre-la-montre, Championnat, Défis) ; À deux s'ouvre depuis En ligne.
   Course, À deux et Contre-la-montre : la voiture choisie au centre (Showroom), des flèches pour en changer, le circuit et les
   réglages courants à droite. Toutes les catégories, tous les circuits et les autres options s'ouvrent par-dessus (qView).
   Tout le monde a la même voiture ; le joueur part dernier (ou à la place choisie) avec un léger rattrapage
   qui disparaît dans le top 5 ; pas d'argent, pas d'améliorations, pas de contrats. La configuration
   (catégorie, circuit, durée, niveau, règles, aides) est mémorisée, avec des favoris.
   ===================================================================== */
const ZERO_UP = { engine: 0, tires: 0, body: 0, crew: 0 };
const SETUP_BASE = setupDefaults();
const QUICK_TABS = [['race', 'Course'], ['fun', 'Kart fun'], ['hall', 'Kart fun'], ['elim', 'Survie et duels'], ['duel', 'Survie et duels'], ['duo', 'À deux'], ['tt', 'Contre-la-montre'], ['champ', 'Championnat'], ['daily', 'Défis'], ['week', 'Défis']];
const QUICK_FIELDS = [0, 8, 12, 16, 22, 27, 30, 36];          // 27 Indy, 36 stock-car
const QUICK_TITLES = { race: 'COURSE RAPIDE', fun: 'KART FUN', hall: 'SOIRÉE EN SALLE', elim: 'ÉLIMINATION', duel: 'DUELS', duo: 'À DEUX', tt: 'CONTRE-LA-MONTRE', daily: 'DÉFIS', week: 'DÉFIS', champ: 'CHAMPIONNAT', story: 'ANCIENS CHAPITRES', edit: 'ÉDITEUR DE CIRCUITS' };
const QARR = ['<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>'];
const fmtKm = (m) => { const mi = typeof Game !== 'undefined' && Game.profile && Game.profile.opt.units; return (Math.round(m / (mi ? 16.0934 : 10)) / 100).toLocaleString(I18N.lang === 'en' ? 'en-GB' : 'fr-FR') + (mi ? ' mi' : ' km'); };          // B40 : miles si les unités sont en mph
const QUICK_SKIES = [['day', 'Jour'], ['hot', 'Plein soleil'], ['dusk', 'Crépuscule'], ['night', 'Nuit'], ['grey', 'Couvert']];
const QUICK_RULES = [['simple', 'Simple', 'Pas de qualifications, ni drapeau jaune, ni manches ; stands pilotés (arrêt dans la boîte automatique) ; ni pénalités de conduite, ni pannes.'], ['full', 'Complet', 'Qualifications, voiture de sécurité, manches, stands pilotés, pénalités et pannes.'], ['custom', 'Personnalisé', 'Chaque règle à la carte.']];
const QUICK_WEAR = [[0, 'Réalistes', 'Les pneus et le plein durent selon la longueur de la course : 0 arrêt en course courte, 1 à 3 en course longue'], [1, 'Accélérés', 'Pneus et carburant s\'usent vite : beaucoup d\'arrêts, même en course courte'], [2, 'Désactivés', 'Ni usure des pneus ni consommation'], [3, 'Durées réelles', 'Usure et consommation à l\'échelle 1 : une course courte ne demande aucun arrêt, une longue en demande comme en vrai']];          // A25
const QUICK_RULE_ROWS = [['qualy', 'Qualifications'], ['yellow', 'Drapeaux jaunes et voiture de sécurité'], ['stages', 'Manches et prolongation (stock-cars)'], ['pitmode', 'Stands pilotés (limiteur, arrêt dans ta boîte)'], ['pitgame', 'Mini-jeu des mécanos'], ['pen', 'Pénalités'], ['fail', 'Pannes (crevaisons, casse moteur, surchauffe)']];
const QUICK_LEVELS = [[30, 'Amateur'], [50, 'Pro'], [70, 'Expert']];          // B24 : mêmes libellés que le curseur et la carrière          // choix courants ; le curseur de 0 à 100 est dans les options
const QUICK_STAGE = ['race', 'fun', 'hall', 'elim', 'duel', 'tt', 'duo'];          // onglets avec la voiture au centre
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
    T2[key] = { t: Math.round(lapTime * 100) / 100, g: own };          // le record garde TON tour (avant : face à un fantôme reçu, c'était le tour de l'autre qui était gardé)
    const ks = Object.keys(T2); while (ks.length > 40) { const old = ks.find((k2) => k2 !== key); if (!old) break; delete T2[old]; ks.splice(ks.indexOf(old), 1); }          // volet D : 40 records au plus (quota), le plus ancien part
    G.persist(); return true;
  }
  return { begin, update, lap, get best() { return best; }, get rival() { return rival; }, ref: (G) => (on(G) ? ref : null), hide() { if (mesh) mesh.visible = false; } };
})();

/* ---------- configuration ---------- */
const quickCfg = () => Save.quick.last;
/* nombre maximum de voitures pour une catégorie (rallycross : 6, comme en vrai ; karting : 30…) */
const catMaxField = (cat) => { const k = CAT[cat], D = k && DISC[k.disc]; return Math.min(Game.cars.length || CFG.race.maxCars || 36, (D && D.field) || 36); };
const quickField = (q) => Math.min(catMaxField(q.cat), q.field || (DISC[(CAT[q.cat] || {}).disc] || {}).fieldDef || FIELD[q.track] || 22);          // Auto suit le plateau de la discipline
const quickLaps = (q) => { const D = DIST[q.laps] || DIST[1], d = TRACKS[q.track]; return D.pct ? Math.max(3, Math.round((REAL_LAPS[q.track] || 200) * D.pct / 100)) : lapsForMin(D.min, d, q.cat, q.phys); };
const quickMinutes = (q) => Math.max(1, Math.round(raceSecs(quickLaps(q), q.track, q.cat, q.phys) / 60));
const durLabel = (i) => { const L = SETTINGS.find((s) => s.key === 'laps'); return L && L.opts[i] != null ? T(L.opts[i]) : ''; };
const catPlayable = (k) => !!(k && Save.unlocked(k.id) && k.disc && DISC[k.disc]);          // carrière : progression affichée ; hors carrière tout est ouvert, assumé dans l'UI (volet C, choix le moins cassant)
const catFree = (k) => !!(k && k.disc && DISC[k.disc]);          // course rapide, à deux, contre-la-montre, championnat, éditeur : tout est ouvert pour s'amuser
const skillName = (v) => { let best = SKILL_PRESETS[0]; for (const p of SKILL_PRESETS) if (Math.abs(p[0] - v) < Math.abs(best[0] - v)) best = p; return T(best[1]); };

Object.assign(Game, {
  qTab: 'race', qAdv: false, qOpg: 'run', quickOpen: false, qView: '',          // qView : liste ouverte par-dessus la voiture ('cat', 'trk', 'opt')
  showQuick(tab) {
    this.endSpecial(); this.hideTitle(); this.hideCareers && this.hideCareers(); $('results').classList.remove('on');
    if (this.mode !== 'quick') this.setMode('quick');
    if (this.race.state !== 'menu') this.race.state = 'menu';
    Ghost.hide(); Save.clearOver();
    if (tab) this.qTab = tab;
    this.qView = '';
    const q = quickCfg(), k = CAT[q.cat];
    this.qFix(q);
    this.quickOpen = true; this.syncMenu(); this.menuBar('quick', 'tQuick'); this.renderQuick(); $('quick').classList.add('on');
  },
  /* catégorie jouable dans cet onglet, circuit de la catégorie */
  qFix(q) {
    if (this.qTab === 'fun' || this.qTab === 'hall') { if (q.cat !== 'kart') { this._qCat = [q.cat, q.track]; q.cat = 'kart'; } } else if (this._qCat) { if (q.cat === 'kart') [q.cat, q.track] = this._qCat; this._qCat = null; }          // Kart fun ne change pas la catégorie choisie ailleurs
    if (!this.qmCat(CAT[q.cat])) q.cat = 'stock'; const D = DISC[CAT[q.cat].disc]; if (!D.tracks.includes(q.track)) q.track = D.tracks[0]; if (this.qTab === 'hall' && !TRACKS[q.track].salle) q.track = SALLES[0];
  },
  hideQuick() { if (!this.quickOpen) return; this.quickOpen = false; $('quick').classList.remove('on'); this.syncMenu(); },
  /* retour : la liste ouverte se ferme d'abord */
  quickBack() { if (this.qView) { this.quickAct('view:'); return; } this.hideQuick(); this.showTitle(); },
  /* ---------- rendu ---------- */
  renderQuick() {
    Epoques.sync(this);
    const q = quickCfg(), tab = this.qTab;
    { const tt = $('qkTitle'); if (tt) tt.textContent = T(QUICK_TITLES[tab] || 'COURSE RAPIDE'); }          // le titre suit l'onglet (avant : « COURSE RAPIDE » partout)
    $('qkTabs').innerHTML = QUICK_TABS.map(([id, n]) => '<div class="qtab' + (id === tab ? ' on' : '') + '" data-q="tab:' + id + '" role="tab" aria-selected="' + (id === tab) + '">' + T(n) + '</div>').join('');
    let L = '', R = '';
    if (tab === 'daily' || (tab === 'duel' && !this.qStage())) { const x = tab === 'daily' ? this.quickDaily() : this.quickDuelRun(); L = x[0]; R = x[1]; }
    else {
      L = this.qSection(T('Catégorie'), '<div class="qcats">' + this.qCats(q) + '</div>' + (CAT[q.cat] && CATEGORIES.find((k) => k.id === q.cat) ? '<div class="qcdesc">' + escH(T(CATEGORIES.find((k) => k.id === q.cat).desc)) + '</div>' : ''))          // audit 2 : la description de la catégorie choisie est écrite (avant : seulement en info-bulle, invisible au doigt)
         + this.qSection(T('Circuit'), '<div class="qtracks">' + this.qTracks(q) + '</div>');
      if (tab === 'race') {
        const N = quickField(q), st = q.start > 0 ? Math.min(q.start, N) : N;
        const Sp = this.qSport(q), withQ = Sp.quali && (q.rules === 'full' || (q.rules === 'custom' && q.qualy));
        let P1 = '<div class="qrow3">' + (!Sp.laps ? '' : this.qSection(T('Durée'), this.qChips('laps', SETTINGS.find((s) => s.key === 'laps').opts.map((o, i) => [i, T(o)]), q.laps) + '<div class="qnote">' + T('Les % sont une part de la vraie course (100 % ≈ 1 à 3 h).') + '</div>')) +
          this.qSection(T('Niveau des adversaires') + ' <b id="qkSkillV">' + q.skill + ' · ' + skillName(q.skill) + '</b>', '<input type="range" id="qkSkill" class="qrange" min="0" max="100" step="1" value="' + q.skill + '" aria-label="' + T('Niveau des adversaires') + '">') +
          (!Sp.laps || q.cat === 'drift' ? '' : this.qSection(T('Place de départ'), '<div class="qstep"><div class="qsb" data-q="start:-1" role="button" aria-label="' + T('Partir plus loin devant') + '">−</div><b>' + ord(st) + (st === N ? ' · ' + T('dernier') : '') + '</b><div class="qsb" data-q="start:1" role="button" aria-label="' + T('Partir plus loin derrière') + '">+</div></div>' + (withQ ? '<div class="qnote">' + T('Avec les qualifications, ta place dépend de ton tour. Si tu les passes, tu pars à cette place.') + '</div>' : ''))) + '</div>';
        P1 += this.qTeam(q) + this.qFavs();
        L += '<div class="qopts">' + this.qPager([['run', 'Course', P1]].concat(this.qAdvPages(q))) + '</div>';
        const lapS = (TRACKS[q.track] && TRACKS[q.track].lapEst) || 40, totMin = quickMinutes(q) + (withQ ? Math.max(1, Math.round(3 * lapS / 60)) : 0) + (this.profile.opt.formation && Sp.laps ? Math.max(1, Math.round(lapS / 60)) : 0);
        R = this.qSide(q, Sp.laps ? (totMin > quickMinutes(q) ? T('{n} voitures · ≈ {m} min en tout', { n: N, m: totMin }) : T('{n} voitures · environ {m} min', { n: N, m: quickMinutes(q) })) : T('{n} voitures · 3 min au plus', { n: N }),
          (Sp.laps ? this.qSection(T('Durée'), this.qLaps(q)) : this.qSection(T('But'), '<div class="qnote" style="display:block">' + T('Percute les autres : le dernier qui roule gagne.') + '</div>')) + this.qSection(T('Adversaires'), this.qChips('skill', QUICK_LEVELS.map(([v, n]) => [v, T(n)]), this.quickLv(q))) + (Sp.laps ? '<div class="qnote qsum">' + escH(this.qSummary(q, withQ)) + '</div>' : ''), T('DÉPART'), T('Plus d\'options'));          // B34/B35 : ce qui va vraiment se passer, sous DÉPART
      } else if (this.qmTab()) {          // Élimination, Duels (15zzzh-modes4.js)
        L += this.qmOptions(q); R = this.qmSide(q);
      } else if (tab === 'duo') {
        L += '<div class="qrow3">' + this.qSection(T('Joueurs'), this.qChips('duoN', [[2, '2'], [3, '3'], [4, '4']], q.duoN || 2)) + this.qSection(T('Durée'), this.qChips('laps', SETTINGS.find((s) => s.key === 'laps').opts.map((o, i) => [i, T(o)]).slice(0, 5), q.laps)) +
          this.qSection(T('Adversaires'), this.qChips('duoAi', DUO_AI.map(([v, n]) => [v, T(n)]), q.duoAi)) +
          '<div class="qnote">' + T('À plusieurs sur un écran, les durées sont limitées à 10 % de la vraie course ; les longues durées sont en course rapide solo.') + '</div>' +
          (q.duoAi ? this.qSection(T('Niveau des adversaires') + ' <b id="qkSkillV">' + q.skill + ' · ' + skillName(q.skill) + '</b>', '<input type="range" id="qkSkill" class="qrange" min="0" max="100" step="1" value="' + q.skill + '" aria-label="' + T('Niveau des adversaires') + '">') : '') + '</div>';
        const np = q.duoN || 2;
        /* préparation : qui contrôle quoi, comment rentrer au stand et choisir ses pneus, joueur par joueur */
        const lignes = []; for (let i = 0; i < np; i++) lignes.push(escH(Duo.describe(i)));
        const note = lignes.join('<br>') + '<br>' + escH(T('Stand : un appui demande l’arrêt, le pilote auto entre et ressort ; un 2e appui annule. Pneus : chaque appui change la gomme du prochain arrêt (puis Auto).')) +
          '<br>' + escH(T('Si un joueur casse, abandonne ou arrive, les autres continuent leur course.')) +
          (Input.state.touch ? '<br>' + escH(T('Au tactile, chaque joueur a ses boutons dans son quart d’écran : direction à gauche, frein et gaz à droite, stand, caméra, pneus et rétro en haut.')) : '') + (() => { const d = Duo.score ? Duo.score() : null; return d && d.r ? '<br>' + escH(T('Score familial ({r} courses) : {s}', { r: d.r, s: d.w.slice(0, np).map((w, i) => 'J' + (i + 1) + ' ' + w).join(' · ') })) : ''; })();
        R = this.qSide(q, T('écran partagé à {n}', { n: np }),
          this.qSection(T('Joueurs'), this.qChips('duoN', [[2, '2'], [3, '3'], [4, '4']], np)) + this.qSection(T('Durée'), this.qLaps(q)) +
          '<div class="qnote">' + note + '</div>', np === 2 ? T('DÉPART À DEUX') : T('DÉPART À {n}', { n: np }), T('Plus d\'options'));
      } else {
        const key = this.qKey(q), rec = Save.quick.tt[key], md = Math.max(this.root.meta.medals[ttKey(key)] || 0, rec ? ttMedal(rec.t, q.track, q.cat, q.phys) : 0);          // médaille de cette catégorie sur ce circuit (avant : celle du circuit, gagnée avec n'importe quelle voiture)
        L += this.qSection(T('Nombre de tours'), this.qChips('ttLaps', [3, 5, 10, 15, 25].map((n) => [n, n + ' ' + T('tours')]), q.ttLaps || 5)) +
          this.qSection(T('Voiture fantôme'), this.qChips('ghost', [[0, T('Non')], [1, T('Mon record')], [2, T('Celui d\'un ami')]], q.ghost)) +
          '<div class="qnote">' + T('Seul en piste, {n} tours. Ton meilleur tour devient le record de ce circuit dans cette catégorie, et la voiture fantôme le rejoue.', { n: q.ttLaps || 5 }) + '</div>';
        R = this.qSide(q, rec ? T('Record : {t}', { t: fmtTime(rec.t) }) : T('Pas encore de record ici'),
          '<div class="qmedals">' + [[1, 'Bronze'], [2, 'Argent'], [3, 'Or']].map(([m, n]) => '<span class="qmed' + (md >= m ? ' got m' + m : '') + '"><i></i>' + T(n) + ' · ' + fmtTime(ttGoal(m, q.track, q.cat, q.phys)) + '</span>').join('') + '</div>' + this.defiChip(key.split(':')[0], q.track), T('DÉPART'), T('Classement et fantôme'));
      }
    }
    $('qkBody').innerHTML = '<div class="qmain">' + L + '</div>' + (this.qStage() ? this.qPick(q) : '') + '<div class="qside">' + R + '</div>';
  },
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
  qCats(q) {
    return CATEGORIES.map((k) => {
      const ok = true, play = catFree(k), prog = typeof CatCareer !== 'undefined' ? CatCareer.progress(this.root.meta, k.id) : [1, 1], tip = !play ? T('Arrive avec le nouveau contenu') : T(k.desc) + (Save.unlocked(k.id) ? '' : ' · ' + T('Carrière : déblocage {a}/{b} (podium dans la catégorie précédente)', { a: prog[0], b: prog[1] }));
      return '<div class="qcat' + (q.cat === k.id ? ' on' : '') + (play ? '' : ' off') + '"' + (play ? ' data-q="cat:' + k.id + '" role="button"' : ' aria-disabled="true"') + ' title="' + escH(tip) + '">' + catLogo(k.id, 'sm') + (ok ? '' : ICON.lock) + escH(T(k.name)) + (ok && !play ? '<small>' + T('à venir') + '</small>' : '') + '</div>';
    }).join('');
  },
  qTracks(q) { const D = DISC[CAT[q.cat].disc], km = (id) => (TRACKS[id].len ? ' <small>' + fmtKm(TRACKS[id].len) + '</small>' : ''); return D.tracks.filter((id) => this.qTab !== 'hall' || TRACKS[id].salle).map((id) => '<div class="qtrk' + (q.track === id ? ' on' : '') + '" data-q="track:' + id + '" role="button">' + trackSvg(id) + '<span>' + escH(T(TRACKS[id].name)) + km(id) + '</span></div>').join(''); },
  /* audit 8 (lot G) : courir pour une écurie, au volant n° 1 ou n° 2 */
  qTeam(q) {
    const dId = (CAT[q.cat] || {}).disc, cpt = !q.same && Concept.on(dId), tm = q.tm > 0 && q.tm <= Meta.NT ? q.tm : 0, t0 = tm ? Meta.team(tm - 1) : null, sw = (t) => '<i class="tsw" style="background:' + hex6(t.body) + ';border-color:' + t.c2 + '"></i>';
    return this.qSection(T('Ton écurie'), this.qChips('tm', [[0, T('Aucune')]].concat(TEAMS.map((t, i) => [i + 1, sw(t) + escH(T(t.name))])), tm) +
      (t0 ? '<div class="qseat">' + this.qChips('seat', [[1, T('Voiture n° 1')], [2, T('Voiture n° 2')]], q.seat === 2 ? 2 : 1) + '</div>' : '') +
      '<div class="qnote">' + (t0 ? T('Tu cours pour {t}, à ses couleurs. Ton coéquipier : {m}.', { t: escH(T(t0.name)), m: escH(this.quickMate(tm - 1, q.seat)) }) + (this.qModel(q) ? ' ' + T('Voiture : {v}.', { v: escH(Modeles.get(DISC[dId].body, this.qModelAt(q)).name) }) : '') + (cpt ? ' ' + Concept.chips(Concept.forTeam(tm - 1, 0), dId) : '') : T('Tu cours pour ton compte, avec ta livrée.')) + '</div>');
  },
  /* les options rangées en pages courtes (avant : une seule liste de vingt lignes, elle-même repliée sous « Options avancées ») */
  qAdvPages(q) {
    const W = SETTINGS.find((s) => s.key === 'weather'), DM = SETTINGS.find((s) => s.key === 'dmg'), rules = QUICK_RULES.find((r) => r[0] === q.rules) || QUICK_RULES[0], row = (lab, body) => '<div class="srow"><div class="sl"><b>' + lab + '</b></div>' + body + '</div>';
    const dSp = CAT[q.cat].disc, Sp = Sport.of(dSp);
    const wx = (TRACKS[q.track].salle && !TRACKS[q.track].salle.ouvert ? '<div class="srow"><div class="sl"><b>' + T('Météo') + '</b><small>' + T(TRACKS[q.track].salle.verre ? 'En salle : la pluie tape sur le toit, la piste reste sèche' : 'En salle, ni pluie ni vent') + '</small></div>' + (TRACKS[q.track].salle.verre ? this.qChips('weather', W.opts.slice(0, 3).map((o, i) => [i, T(o)]), Math.min(2, q.weather)) : '') + '</div>' : dryOnly(CAT[q.cat].disc, q.track) ? '<div class="srow"><div class="sl"><b>' + T('Météo') + '</b><small>' + T('Cette série ne court pas sous la pluie : avec « Variable », une averse peut interrompre la course') + '</small></div>' + this.qChips('weather', W.opts.map((o, i) => [i, T(o)]), q.weather) + '</div>'
          : row(T('Météo'), this.qChips('weather', W.opts.map((o, i) => [i, T(o)]), q.weather))) +
      row(T('Heure'), this.qChips('sky', QUICK_SKIES.map(([v, n]) => [v, T(n)]), q.sky)) +
      row(T('Dégâts'), this.qChips('dmg', DM.opts.map((o, i) => [i, T(o)]), q.dmg));
    const car = row(T('Mode de conduite'), this.qChips('phys', PHYS_MODES.map((m, i) => [i, T(m.name)]), q.phys)) +
      '<div class="srow"><div class="sl"><b>' + T('Usure et carburant') + '</b><small>' + (Sp.stops === 'plan' || (q.wear | 0) === 2 ? T(QUICK_WEAR[q.wear | 0][2]) : (q.wear | 0) === 1 && Sp.stops === 'repair' ? T(QUICK_WEAR[1][2]) : T('Un train et un plein durent toute la course : pas d\'arrêt prévu dans cette catégorie')) + '</small></div>' + this.qChips('wear', QUICK_WEAR.filter(([v]) => v !== 1 || Sp.stops !== 'none').map(([v, n]) => [v, T(n)]), Sp.stops === 'none' && (q.wear | 0) === 1 ? 0 : q.wear | 0) + '</div>' +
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
          const dId = (CAT[q.cat] || {}).disc, D = DISC[dId] || {}, n = Math.max(2, Math.min(q.field || D.fieldDef || FIELD[q.track] || 22, D.field || CFG.race.maxCars, CFG.race.maxCars)), nT = Math.ceil((n - 1) / 2), ids = [];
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

    return [['wx', 'Météo et dégâts', wx], ['car', 'Voiture', car], ['foe', 'Adversaires', foe], ['rul', 'Règles', rul], ['aid', 'Aides', aid]];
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
    return '<div class="qadv' + (this.qAdv ? ' open' : '') + '"><div class="qadvh" data-q="adv" role="button" aria-expanded="' + this.qAdv + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><b>' + T('Options avancées') + '</b><span>' + escH(sum) + '</span></div>' + (this.qAdv ? '<div class="qadvb">' + this.qPager(this.qAdvPages(q)) + '</div>' : '') + '</div>';
  },
  /* sous la voiture : changer de catégorie avec les flèches, ou ouvrir la liste ; et le bouton qui referme une liste */
  qPick(q) {
    if (this.qTab === 'fun') return this.funPickHtml();
    if (this.qTab === 'hall') return '<div class="qpick"><div class="qpn"><b>' + escH(T(Epoques.now('kart').name)) + '</b><small>' + T('Le kart de la salle') + '</small></div></div><div class="chip on qclose" data-q="view:" role="button">' + T('Fermer') + '</div>';
    if (this.qView === 'era' && Epoques.has(q.cat)) return '<div class="qera">' + '<div class="qeh"><b>' + escH(T(Epoques.now(q.cat).name)) + '</b><div class="chip on" data-q="view:" role="button">' + T('Choisir') + '</div></div>' + Epoques.card(q.cat, q.era) + Epoques.cards(q.cat, q.era, 'era') + '</div>';
    return '<div class="qpick"><div class="qsb" data-q="catm:-1" role="button" aria-label="' + T('Catégorie précédente') + '">' + QARR[0] + '</div>' +
      '<div class="qpn" data-q="view:cat" role="button"><b>' + escH(T(CAT[q.cat].name)) + '</b><small>' + T('Toutes les catégories') + '</small></div>' +
      '<div class="qsb" data-q="catm:1" role="button" aria-label="' + T('Catégorie suivante') + '">' + QARR[1] + '</div>' + this.qEra(q) + this.qModel(q) + '</div>' +
      '<div class="chip on qclose" data-q="view:" role="button">' + T('Fermer') + '</div>';
  },
  /* l'époque de la voiture (05y-epoques.js) : les flèches, ou la vue de choix en grand */
  qEra(q) {
    if (!Epoques.has(q.cat)) return ''; const e = Epoques.now(q.cat), K = Epoques.kinds(q.cat);
    if (K && Epoques.hall(q.track) && !Epoques.list(q.cat).some((x) => x.indoor)) return '<div class="qmdl qmera"><span>' + escH(T(e.name)) + '<small>' + T('Le kart de la salle') + '</small></span></div>';          // en salle, on prend le kart qu'on te donne
    return '<div class="qmdl qmera"><div class="qsb" data-q="eram:-1" role="button" aria-label="' + T(K ? 'Kart précédent' : 'Époque précédente') + '">' + QARR[0] + '</div><span data-q="view:era" role="button">' + escH(T(e.name)) + '<small>' + T(K ? 'Tous les karts' : 'Toutes les époques') + '</small></span><div class="qsb" data-q="eram:1" role="button" aria-label="' + T(K ? 'Kart suivant' : 'Époque suivante') + '">' + QARR[1] + '</div></div>';
  },
  qKey: (q) => (Epoques.has(q.cat) ? Epoques.tkey(q.cat, q.era, q.track) : q.cat) + ':' + Versions.key(q),          // clé du record au contre-la-montre
  /* le modèle de voiture, dans les catégories qui en ont plusieurs (05s-modeles.js) : à choisir, sauf si l'on court pour une écurie */
  qModel(q) {
    const kind = DISC[CAT[q.cat].disc].body || 'stock', i = this.qModelAt(q); if (Modeles.choices(kind) < 2) return '';
    const m = Modeles.get(kind, i), name = '<span title="' + escH(T(m.desc)) + '">' + escH(m.name) + '</span>'; if (this.qTeamAt(q) >= 0) return '<div class="qmdl">' + name + '</div>';
    return '<div class="qmdl"><div class="qsb" data-q="mdl:-1" role="button" aria-label="' + T('Voiture précédente') + '">' + QARR[0] + '</div>' + name + '<div class="qsb" data-q="mdl:1" role="button" aria-label="' + T('Voiture suivante') + '">' + QARR[1] + '</div></div>';
  },
  qTeamAt(q) { return this.qTab === 'race' && q.tm > 0 && q.tm <= Meta.NT ? q.tm - 1 : -1; },          // l'écurie choisie, −1 sans écurie (contre-la-montre et à deux : toujours sans)
  qModelAt(q) { const kind = DISC[CAT[q.cat].disc].body || 'stock', t = this.qTeamAt(q); return t >= 0 ? Modeles.ofTeam(kind, t) : Modeles.own(this, kind); },
  /* le panneau de droite : circuit, réglages courants, autres options, départ */
  qSide(q, sub, extra, goTxt, more) {
    const len = TRACKS[q.track].len, full = this.qView === 'opt' && (this.qTab === 'race' || this.qTab === 'duo'); if (full) extra = '';          // options ouvertes : durée et adversaires y sont déjà
    return '<div class="qtp"><div class="qsb" data-q="trkm:-1" role="button" aria-label="' + T('Circuit précédent') + '">' + QARR[0] + '</div><div class="qprev">' + trackSvg(this.qVerOk() ? Versions.key(q) : q.track, 'trk big') + '</div>' +
      '<div class="qsb" data-q="trkm:1" role="button" aria-label="' + T('Circuit suivant') + '">' + QARR[1] + '</div></div>' +
      '<div class="qtn" data-q="view:trk" role="button"><b class="qpname">' + escH(T(TRACKS[q.track].name)) + '</b><small>' + T('Tous les circuits') + '</small></div>' +
      '<div class="qpsub">' + (len ? fmtKm(len) + ' · ' : '') + escH(sub) + '</div>' + this.qVer(q) + extra +
      '<div class="qmore" data-q="view:opt" role="button">' + (full ? T('Moins d\'options') : more) + '</div>' +
      '<div class="btn qgo" data-q="go" role="button">' + goTxt + ' <small>(' + T('Entrée') + ')</small></div>';
  },
  /* sens du circuit (05se-versions.js) : normal, à l'envers, miroir ; une version fermée dit comment l'ouvrir */
  qVerOk() { return ['race', 'fun', 'elim', 'duo', 'tt'].includes(this.qTab); },
  qVer(q) {
    const L = this.qVerOk() ? Versions.list(q.track) : []; if (L.length < 2) return ''; const cur = (L.find((x) => x.id === q.ver && !x.locked) || L[0]).id;
    return '<div class="qchips qver">' + L.map((x) => '<div class="chip' + (x.id === cur ? ' on' : '') + (x.locked ? ' lock' : '') + '" data-q="ver:' + x.id + '" role="button" aria-label="' + escH(x.name + (x.locked ? '. ' + x.why : '')) + '">' + escH(x.short) + '</div>').join('') + '</div>';
  },
  /* toutes les durées de Réglages > Course, minutes et % (B25) */
  qLaps(q) { const o = SETTINGS.find((s) => s.key === 'laps').opts; return this.qChips('laps', o.map((n, i) => [i, T(n)]).filter(([i]) => i < 3 || i === q.laps), q.laps); },          // panneau de droite : trois durées courtes et celle choisie ; la liste entière sortait de l'écran (elle est dans « Plus d'options »)
  quickLv: (q) => (q.skill < 40 ? 30 : q.skill <= 60 ? 50 : 70),
  /* le curseur de niveau a bougé : le choix à droite suit, sans redessiner (le curseur garderait mal la main) */
  quickLevel() { const v = 'skill:' + this.quickLv(quickCfg()); for (const e of document.querySelectorAll('#qkBody .qside [data-q^="skill:"]')) e.classList.toggle('on', e.dataset.q === v); },
  qFavs() {
    const F = Save.quick.favs;
    const ren = this._favRename;
    return '<div class="qfavs"><div class="chip" data-q="fav" role="button">' + T('Enregistrer en favori') + '</div>' + F.map((f, i) => { const c = f.cfg || {};
      if (ren === i) return '<div class="qfav qfavren"><input id="favNameIn" class="qinput" maxlength="48" value="' + escH(f.name) + '" aria-label="' + T('Nom du favori') + '"><span class="chip" data-q="favrensave:' + i + '" role="button">' + T('Valider') + '</span><span class="chip" data-q="favrencancel" role="button">' + T('Annuler') + '</span></div>';
      return '<div class="qfav"><span data-q="favload:' + i + '" role="button" title="' + escH(T(CAT[c.cat] ? CAT[c.cat].name : '') + ' · ' + T(TRACKS[c.track] ? TRACKS[c.track].name : '') + ' · ' + durLabel(c.laps) + ' · ' + T('niveau {n}', { n: c.skill })) + '">' + escH(f.name) + '</span><i data-q="favren:' + i + '" role="button" aria-label="' + T('Renommer ce favori') + '" title="' + T('Renommer ce favori') + '">✎</i><i data-q="favdel:' + i + '" role="button" aria-label="' + T('Retirer ce favori') + '">×</i></div>'; }).join('') + '</div>';          // B36 : résumé au survol + nom renommable
  },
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
    if (k === 'tab') { this.qTab = v; this.qView = ''; this.qFix(q); this.renderQuick(); return; }
    if (k === 'karts' || k === 'suits') { this.funPick(k, +v); return redraw(); }
    if (k === 'duquit') { this.duelQuit(); return; }
    if (k === 'view') { this.qView = this.qView === v ? '' : v; this._qSeen = ''; this.renderQuick(); return; }
    if (k === 'catm') { const L = CATEGORIES.filter((x) => this.qmCat(x)).sort((x, y) => (x.fun ? 1 : 0) - (y.fun ? 1 : 0)), i = L.findIndex((x) => x.id === q.cat); return this.quickAct('cat:' + L[(i + (+v) + L.length) % L.length].id, el); }
    if (k === 'trkm') { const L = DISC[CAT[q.cat].disc].tracks, i = L.indexOf(q.track); return this.quickAct('track:' + L[(i + (+v) + L.length) % L.length], el); }
    if (k === 'mdl') { const b = DISC[CAT[q.cat].disc].body || 'stock', v1 = +v; Modeles.step(this, b, v1); return redraw(); }
    if (k === 'go') { this.quickGo(); return; }
    if (k === 'opg') { this.qOpg = v; this.renderQuick(); const m = document.querySelector('#qkBody .qmain'); if (m && this.qTab === 'race') m.scrollTop = 0; return; }
    if (k === 'adv') { this.qAdv = !this.qAdv; this.renderQuick(); if (this.qAdv) this.revealAdv(); return; }
    if (k === 'cat') { if (!catFree(CAT[v])) return; q.cat = v; this.qView = this.qView === 'cat' && Epoques.has(v) ? 'era' : ''; const D = DISC[CAT[v].disc];
      if (!D.tracks.includes(q.track)) { const old = T(TRACKS[q.track].name); q.track = D.tracks[0]; this.toast(T('Circuit remplacé : {a} n\'existe pas en {b}, tu partiras sur {c}.', { a: old, b: T(CAT[v].name), c: T(TRACKS[q.track].name) }), 3600); }
      return redraw(); }
    if (k === 'era') { q.era = Epoques.keep(q.cat, v); if (!q.era) delete q.era; return redraw(); }
    if (k === 'eram') { const L = Epoques.list(q.cat), i = L.findIndex((e) => e.id === Epoques.clean(q.cat, q.era)); return this.quickAct('era:' + L[(i + (+v) + L.length) % L.length].id, el); }
    if (k === 'ver') { const x = Versions.list(q.track).find((y) => y.id === v); if (x && x.locked) { this.toast(x.why, 2600); return; } if (v) q.ver = v; else delete q.ver; return redraw(); }
    if (k === 'track') { q.track = v; this.qView = ''; return redraw(); }
    if (k === 'start') { const N = quickField(q), cur = q.start > 0 ? Math.min(q.start, N) : N, nx = clamp(cur + (+v), 1, N); q.start = nx === N ? 0 : nx; return redraw(); }
    if (k === 'sky' || k === 'rules') { q[k] = v; return redraw(); }
    if (['laps', 'field', 'weather', 'dmg', 'phys', 'duoAi', 'ghost', 'ttLaps', 'duoN', 'elN', 'wear', 'mstop', 'tyre', 'stype', 'aggr', 'cu', 'same', 'cgen', 'tm', 'seat', 'skill'].includes(k)) { q[k] = +v; if (k === 'field' && q.start > quickField(q)) q.start = 0; return redraw(); }
    if (k.startsWith('rule-')) { q[k.slice(5)] = +v; return redraw(); }
    if (k.startsWith('aid-')) { q[k.slice(4)] = +v; return redraw(); }
    if (k === 'paint') { this.hideQuick(); this.openPanel('paint', () => this.showQuick()); return; }
    if (k === 'modes') { this.hideQuick(); this.openPanel('special', () => this.showQuick('daily')); return; }
    if (k === 'fav') {
      const F = Save.quick.favs, name = T(TRACKS[q.track].name) + ' · ' + T(CAT[q.cat].name) + (Epoques.has(q.cat) && q.era ? ' · ' + T(Epoques.get(q.cat, q.era).tag) : '') + ' · ' + durLabel(q.laps);
      const dropped = F.length >= 8 ? F[F.length - 1].name : '';
      F.unshift({ name, cfg: Save.sanQCfg(JSON.parse(JSON.stringify(q))) }); if (F.length > 8) F.length = 8;
      this.toast(dropped ? T('Favori enregistré. Le plus ancien ({n}) a été retiré : 8 favoris maximum.', { n: dropped }) : T('Favori enregistré'), dropped ? 3600 : 1400); return redraw();
    }
    if (k === 'favload') { const f = Save.quick.favs[+v]; if (!f) return;
      const same = JSON.stringify(Save.sanQCfg(q)) === JSON.stringify(Save.sanQCfg(f.cfg));
      if (!same && this._favLoadAsk !== v) { this._favLoadAsk = v; this.toast(T('Charger « {n} » ? Ta configuration actuelle sera remplacée. Touche encore le favori pour confirmer.', { n: f.name }), 4200); return; }          // B36 : pas d'écrasement silencieux
      this._favLoadAsk = null; delete q.era; Object.assign(q, Save.sanQCfg(f.cfg)); if (!catFree(CAT[q.cat])) q.cat = 'stock'; this.toast(T('Favori chargé'), 1200); return redraw(); }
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
    const q = quickCfg(), tab = this.qTab;
    if (tab === 'daily') { this.persist(); this.hideQuick(); this.startSpecial('daily'); return; }
    const k = CAT[q.cat]; if (!catFree(k)) { this.toast(T('Catégorie verrouillée'), 1600); return; }
    const D = DISC[k.disc]; if (!D.tracks.includes(q.track)) q.track = D.tracks[0];
    this.persist(); this.hideQuick(); Save.clearOver();
    if (tab === 'fun') { this.funGo(); return; }
    if (tab === 'hall') { this.soirGo(); return; }
    if (tab === 'elim') { this.elimGo(); return; }
    if (tab === 'duel') { this.duelGo(); return; }
    if (tab === 'duo') { Duo.start(this, Versions.key(q), k.disc, q.duoAi, q.duoN || 2); return; }
    if (tab === 'tt') { this.startTT(Versions.key(q), k.disc, this.qKey(q)); return; }          // départ commun avec le chrono de la semaine (15w-modes3.js)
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
    const p = this.player, pr = this.profile, out = p.out, rank = out ? 0 : (p.finishPos || p.rank), st = pr.stats;
    const nul = !!this.race.cut;          // en ligne, l'hôte a tout arrêté avant la mi-course : ni victoire, ni trophée, ni étoiles (avant : un départ de l'hôte au premier virage donnait une victoire)
    const o = this.profile.opt, assisted = CatchUp.peak > 0.004 || (this.flashbacks || 0) >= 3 || (o.assist >= 2 && o.brakeA >= 2) || (Save.quick.last && Save.quick.last.skill < 25);          /* C45 : aides fortes ou adversaires très lents hors carrière = résultat assisté */ this._assistedWhy = assisted;          // volet C : une victoire au rattrapage ne compte pas comme victoire aux compteurs/trophées (la course, elle, est bien gagnée à l'écran)
    if (!nul) { st.races++; if (!assisted) st.passes += this.passes; if (out) st.dnf++; else if (!assisted) { if (rank === 1) st.wins++; if (isPod(rank)) st.podiums++; }
    if (isFinite(p.bestLap) && (!st.bestLap || p.bestLap < st.bestLap)) st.bestLap = Math.round(p.bestLap * 100) / 100;
    pr.raceNo++; this.checkTrophies(null, rank, out, p);
    if (!assisted && rank === 1 && st.wins >= 3 && (o.assist >= 2 || o.brakeA >= 2 || o.autogas) && !o.aidHint) { o.aidHint = 1; setTimeout(() => this.toast(T('Trois victoires comptées : essaie de baisser une aide dans Réglages, tu es prêt.'), 5200), 800); }          /* C36 : retrait progressif proposé, jamais imposé */          /* drapeau assisté distinct de l'abandon (C38) */ this.persist(); }
    this.report = { quick: true, rank, out, retired: p.retired, start: this.startRank, passes: this.passes, best: p.bestLap, vmax: p.topSpeed || 0, n: this.fieldN || this.order.length,
      payPos: 0, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: 0, money: pr.money, rivalPay: 0 };
    if (!nul && rank === 1 && this.fieldN > 1 && !this.netRun) this.ouvreMiroir();
    if (KartFun.active() && !nul) this.funSettle(); if (Soiree.now()) this.soirSettle();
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
    const h = '<h3>' + T('TA COURSE') + '</h3>' + (!S.laps ? end + g(T('Dégâts'), fmtPct(this.player.dmg)) + top          // derby : ni grille, ni dépassement, ni tour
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
  'Circuit remplacé : {a} n\'existe pas en {b}, tu partiras sur {c}.': 'Track changed: {a} does not exist in {b}, you will race at {c}.'
});          // B33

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

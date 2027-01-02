'use strict';
/* =====================================================================
   9k1. COURSE : le parcours en quatre écrans (docs/MENUS.md, « Course en quatre écrans »)
     1. ton envie (Sérieux, Fun, Défi)   2. la voiture   3. le circuit   4. les options, et DÉPART
   plus trois écrans qui y mènent : FUN, toutes les catégories, et la page d'une catégorie.
   Game.qTab dit le mode de jeu (QUICK_MODES), Game.qView l'écran ouvert (QUICK_VIEWS) ; 15i-quick.js garde les actions et les départs.
   Ajouter un mode : une ligne dans QUICK_MODES, et son départ dans Game.quickGo. Ajouter une carte à FUN : une ligne dans FUN_HUB.
   ===================================================================== */
/* familles : id, nom, couleur, phrase, catégories dans l'ordre. Une catégorie oubliée ici se range toute seule (catFam) : aucune ne se perd */
const CAT_FAMS = [
  ['ovale', 'Ovales', '#ffc629', 'Des murs, de l\'aspiration et des paquets', ['stock', 'truck', 'late', 'smod', 'legends', 'retro']],
  ['mono', 'Monoplaces', '#ff4d5e', 'Précises, légères, rapides en virage', ['freg', 'fesp', 'gp', 'indy', 'fe']],
  ['route', 'Tourisme et endurance', '#35c47c', 'Des carrosseries fermées sur de vrais virages', ['tour', 'gt', 'endu', 'hyper', 'heavy']],
  ['terre', 'Terre', '#e0894a', 'Ça glisse, ça saute, ça éclabousse', ['mod', 'sprint', 'midget', 'rx']],
  ['glisse', 'Karting et drift', '#3fb8ff', 'Petits circuits et grandes glissades', ['kart', 'drift']],
  ['fun', 'Fun', '#ff5da8', 'Rien de sérieux, tout est permis', ['monster', 'derby', 'mower']]
];
const catFam = (id) => CAT_FAMS.find((f) => f[4].includes(id)) || CAT_FAMS[CAT[id] && CAT[id].fun ? 5 : 2];
/* toutes les catégories gardées par « ok », rangées par famille : [[famille, [catégories]], …] */
const catGroups = (ok) => CAT_FAMS.map((f) => [f, CATEGORIES.filter((k) => catFam(k.id) === f && (!ok || ok(k))).sort((a, b) => ((f[4].indexOf(a.id) + 99) % 99) - ((f[4].indexOf(b.id) + 99) % 99))]).filter((g) => g[1].length);
/* modes : n nom, d phrase, i icône, e envie, s écrans après l'envie (sans s : un seul écran, « page ») */
const QUICK_MODES = {
  race: { n: 'Course', d: 'Une vraie course, tout de suite', i: 'flag-3', e: 'pro', s: ['cat', 'trk', 'opt'] },
  champ: { n: 'Championnat', d: 'Plusieurs manches, un seul titre', i: 'trophy', e: 'pro' },
  duo: { n: 'À plusieurs', d: 'Deux à quatre sur le même écran', i: 'users-group', e: 'pro', s: ['cat', 'trk', 'opt'] },
  party: { n: 'Course fun', d: 'Toutes les voitures, des objets, des sauts', i: 'flag-3', e: 'fun', s: ['cat', 'trk', 'opt'] },
  fun: { n: 'Kart fun', d: 'Dérapages, turbos, étoiles à gagner', i: 'steering-wheel', e: 'fun', s: ['cat', 'trk', 'opt'] },
  hall: { n: 'Soirée en salle', d: 'Deux manches et une finale, lumières baissées', i: 'door', e: 'fun', s: ['trk', 'opt'] },
  tt: { n: 'Contre-la-montre', d: 'Seul en piste, face à ton fantôme', i: 'stopwatch', e: 'defi', s: ['cat', 'trk', 'opt'] },
  elim: { n: 'Élimination', d: 'Le dernier sort toutes les 25 s', i: 'target-arrow', e: 'defi', s: ['cat', 'trk', 'opt'] },
  duel: { n: 'Duels', d: 'Trois face-à-face pour le tournoi', i: 'helmet', e: 'defi', s: ['cat', 'trk', 'opt'] },
  daily: { n: 'Défi du jour', d: 'Le même pour tous, aujourd\'hui', i: 'calendar', e: 'defi' },
  week: { n: 'Défis de la semaine', d: 'Trois épreuves, trois médailles', i: 'medal', e: 'defi' },
  story: { n: 'Anciens chapitres', d: '', i: 'news', e: 'defi' }
};
/* les trois envies : id, nom, phrase, couleur, boutons [action, nom, phrase, icône] */
const QUICK_MOODS = [
  ['pro', 'Sérieux', 'Une course comme en vrai', '#ffc629', ['race', 'champ', 'duo']],
  ['fun', 'Fun', 'Pour rire, seul ou à plusieurs', '#ff5da8', null],
  ['defi', 'Défi', 'Bats un temps, un rival, ou toi-même', '#3fb8ff', ['tt', 'elim', 'duel', 'daily', 'week', ['modes', 'École et coupes', 'Leçons, scénarios et petites coupes', 'file-certificate']]]
];
/* l'écran FUN : id, nom, phrase, couleur, pictogramme, action ; top : aussi sur l'écran « ton envie » */
const FUN_HUB = [
  { id: 'idees', n: 'Les 25 idées folles', d: 'Chaque voiture a son jeu à elle et son pouvoir : le plafond, le billard, la couronne, la grande tonte…', col: '#7a5cff', g: 'round-star', a: 'view:idees', big: 1, top: 1 },
  { id: 'party', n: 'Course fun', d: 'N\'importe quelle voiture, des objets à lancer, des tremplins, un pouvoir pour chacune.', col: '#ff5da8', g: 'race-car', a: 'mode:party', big: 1, top: 1 },
  { id: 'fun', n: 'Kart fun', d: 'Freine en tournant, relâche : turbo ! Des karts et des tenues à gagner avec tes étoiles.', col: '#ff8a3d', g: 'steering-wheel', a: 'mode:fun', big: 1, top: 1 },
  { id: 'hall', n: 'Soirée en salle', d: 'Essais, deux manches, puis la finale lumières baissées, avec un kart tiré au sort.', col: '#9b6bff', g: 'stopwatch', a: 'mode:hall', big: 1, top: 1 },
  { id: 'monster', n: 'Camions monstres', d: 'Des roues géantes, des sauts et des épaves à écraser.', col: '#ff7a45', g: 'jeep', a: 'funcat:monster', top: 1 },
  { id: 'derby', n: 'Derby de démolition', d: 'Percute les autres : le dernier qui roule gagne.', col: '#f2b13c', g: 'bulldozer', a: 'funcat:derby', top: 1 },
  { id: 'mower', n: 'Tondeuses à gazon', d: 'Oui, des tondeuses. Et ça se bat dur.', col: '#7ccf3a', g: 'farm-tractor', a: 'funcat:mower', top: 1 },
  { id: 'drift', n: 'Drift', d: 'De la fumée, de l\'angle et des points.', col: '#f15bb5', g: 'skid-mark', a: 'funcat:drift' },
  { id: 'elim', n: 'Élimination', d: 'Toutes les 25 secondes, le dernier sort.', col: '#3fb8ff', g: 'tire-tracks', a: 'mode:elim', big: 1 },
  { id: 'duo', n: 'Entre amis', d: 'Deux, trois ou quatre joueurs sur le même écran.', col: '#22c4a6', g: 'round-star', a: 'mode:duo', big: 1 }
];
/* écrans : la fonction qui les dessine, et stage = la voiture en 3D se voit derrière (15zl-accueil.js) */
const QUICK_VIEWS = { envie: ['qkEnvie', 1], fun: ['qkFun', 0], idees: ['qkIdees', 0], cats: ['qkCats', 0], fiche: ['qkFiche', 1], cat: ['qkCar', 1], era: ['qkCar', 1], trk: ['qkTrack', 0], opt: ['qkOptions', 0], page: ['qkPage', 0] };
const QUICK_STEP = { cat: 'Voiture', trk: 'Circuit', opt: 'Options', page: 'Départ' };

/* ---------- ce que le jeu retient (Save.quick : cars, rec, best ; lecture et tri dans 12-save.js) ---------- */
const QMem = {
  /* réglages d'une voiture : seulement ce qui change des réglages d'origine */
  diff(q) { const d = Save.QUICK_DEF(), c = Save.sanQCfg(q), o = {}; for (const k in c) if (k !== 'cat' && c[k] !== d[k]) o[k] = c[k]; return o; },
  cfg(cat, o) { return Save.sanQCfg(Object.assign(Save.QUICK_DEF(), o, { cat })); },
  /* au départ : la course lancée devient « ta dernière course », ses réglages ceux de cette voiture */
  note(tab, q) {
    const Q = Save.quick, r = { tab, cfg: Save.sanQCfg(q) }, k = (x) => x.tab + x.cfg.cat + x.cfg.track; if (tab !== 'hall' && tab !== 'fun' && tab !== 'party') Q.cars[q.cat] = this.diff(q);
    Q.rec = [r].concat(Q.rec.filter((x) => k(x) !== k(r))).slice(0, 3);
  },
  fun: (k) => /^fun\d?$/.test(k) || (k[0] === 'p' && !!CAT[k.slice(1).replace(/\d$/, '')]),          // résultat d'un mode fun (Kart fun, Course fun) : il ne compte pas dans le bilan de la catégorie
  trackKey: (q) => (typeof Versions !== 'undefined' && Versions.key(q)) || q.track,          // le tracé vraiment couru (sens, variante : fil des circuits)
  key(q, fun) { const v = fun === 2 && q.fjeu === 2 ? 3 + (q.fspd == null ? 1 : q.fspd) : fun && q.fspd != null ? q.fspd : ''; return (fun === 2 ? 'p' + q.cat + v : fun ? 'fun' + v : Epoques.has(q.cat) ? Epoques.tkey(q.cat, q.era, q.track) : q.cat) + ':' + this.trackKey(q); },
  of(q, fun) { return Save.quick.best[this.key(q, fun)] || null; },
  /* fin de course : nombre de courses, victoires, meilleure place, meilleur tour */
  settle(q, rank, lap, fun) {
    const B = Save.quick.best, k = this.key(q, fun), b = B[k] || (B[k] = [0, 0, 0, 0]); b[0]++; if (rank === 1) b[1]++; if (rank > 0 && (!b[2] || rank < b[2])) b[2] = rank;
    if (isFinite(lap) && lap > 5 && (!b[3] || lap < b[3])) b[3] = Math.round(lap * 1000) / 1000;
    const L = Object.keys(B); if (L.length > 400) delete B[L.find((x) => x !== k)];
  },
  /* bilan d'une catégorie, toutes époques et tous circuits */
  total(cat) { let n = 0, w = 0, p = 0; const B = Save.quick.best; for (const k in B) { const c = k.split(':')[0]; if (c !== cat && Epoques.catOf(c) !== cat) continue; n += B[k][0]; w += B[k][1]; if (B[k][2] && (!p || B[k][2] < p)) p = B[k][2]; } return { n, w, p }; }
};

Object.assign(Game, {
  /* ---------- où l'on est ---------- */
  qSteps(tab = this.qTab) { const M = QUICK_MODES[tab]; return M && M.s && !(tab === 'duel' && duelState(this.root.meta).run) ? M.s : ['page']; },
  qStage() { return !!(QUICK_VIEWS[this.qView] || [])[1]; },          // la voiture en 3D est visible derrière l'écran
  qHome(tab = this.qTab) { return (QUICK_MODES[tab] || {}).e === 'fun' ? 'fun' : 'envie'; },
  qName(q) { return this.qTab === 'fun' || this.qTab === 'hall' ? T(QUICK_MODES[this.qTab].n) : T(CAT[q.cat].name); },
  qTrackName(q) { const t = TRACKS[QMem.trackKey(q)] || TRACKS[q.track]; return T(t.name); },
  /* ---------- rendu : un écran à la fois ; le défilement et le bouton choisi aux flèches restent en place ---------- */
  renderQuick() {
    Epoques.sync(this); const q = quickCfg(), box = $('quick'), body = $('qkBody'), S = this.qSteps();
    if (!QUICK_VIEWS[this.qView] || (QUICK_STEP[this.qView] && this.qView !== 'era' && !S.includes(this.qView))) this.qView = S[0];
    const v = this.qView, key = this.qTab + '|' + (v === 'era' ? 'cat' : v), same = this._qSeen === key && this.quickOpen, cols = ['.qmain', '.qside', '.qlist'], keep = cols.map((s) => { const e = same && body.querySelector(s); return e ? e.scrollTop : 0; });
    const cur = typeof Nav !== 'undefined' && Nav.cur, f = cur && box.contains(cur) && cur.dataset.q, kb = f && Nav.dev !== 'mouse' && Nav.dev !== 'touch';
    $('qkTitle').textContent = v === 'envie' ? T('COURSE') : v === 'fun' ? T('FUN') : v === 'idees' ? T('LES 25 IDÉES FOLLES') : v === 'cats' ? T('TOUTES LES CATÉGORIES') : v === 'fiche' ? T(CAT[q.cat].name).toUpperCase() : T(QUICK_TITLES[this.qTab] || 'COURSE');
    $('qkTabs').innerHTML = this.qStepper(q, S); body.innerHTML = this[QUICK_VIEWS[v][0]](q);
    box.dataset.view = v; box.classList.toggle('stage', this.qStage()); box.style.setProperty('--fc', v === 'fun' ? '#ff5da8' : catFam(q.cat)[2]);
    cols.forEach((s, i) => { const e = body.querySelector(s); if (e && keep[i]) e.scrollTop = keep[i]; });
    if (!same) { const on = body.querySelector('.qmain .on[data-q],.qlist .on[data-q]'); if (on) { const sc = on.closest('.qmain,.qlist'), a = on.getBoundingClientRect(), b = sc.getBoundingClientRect(); if (a.bottom > b.bottom) sc.scrollTop += a.bottom - b.bottom + 24; } }          // la ligne choisie se voit dès l'ouverture
    this._qSeen = key; this.barOn && this.barOn(v === 'fun' || v === 'idees' || QUICK_MODES[this.qTab].e === 'fun' && QUICK_STEP[v] ? 'tFun' : 'tQuick');
    if (kb && !cur.isConnected) { const see = (s) => [...box.querySelectorAll(s)].find((x) => x.offsetParent), e = (same && see('[data-q="' + CSS.escape(f) + '"]')) || see('[data-nav=first]') || see('#qkBody .on[data-q]') || see('.qgo'); if (e) Nav.focus(e); }
    if (this.qTab === 'tt' || this.qTab === 'week') this.boardPull();          // classement du monde (15zzt-classements.js)
  },
  /* le fil des quatre écrans, en haut : on y voit ses choix, on y revient d'un appui */
  qStepper(q, S) {
    const v = this.qView === 'era' ? 'cat' : this.qView; if (!QUICK_STEP[v]) return '';
    const val = { cat: this.qTab === 'fun' ? T('Kart et tenue') : this.qName(q), trk: this.qTrackName(q), opt: '', page: '' }, L = [[this.qHome(), 'Envie', T(QUICK_MODES[this.qTab].n)]].concat(S.map((s) => [s, QUICK_STEP[s], val[s]]));
    return L.map(([id, n, x], i) => '<div class="qtab qstp' + (id === v ? ' on' : '') + '" data-q="view:' + id + '" role="tab" aria-selected="' + (id === v) + '"><i>' + (i + 1) + '</i><span>' + T(n) + (x ? '<small>' + escH(x) + '</small>' : '') + '</span></div>').join('');
  },
  qBtn: (a, txt, first) => '<div class="btn qgo" data-q="' + a + '" role="button"' + (first ? ' data-nav="first"' : '') + '>' + txt + ' <small>(' + T('Entrée') + ')</small></div>',

  /* ---------- 1. ton envie ---------- */
  qkEnvie() {
    const R = Save.quick.rec, F = Save.quick.favs, run = champState(this.root.meta).run, on = run && run.r < run.tracks.length;
    const chip = (a, x, h) => '<div class="evr" data-q="' + a + '" role="button"><small>' + h + '</small><b>' + escH(x) + '</b></div>', nm = (r) => T(QUICK_MODES[r.tab].n) + ' · ' + (r.tab === 'fun' || r.tab === 'hall' ? '' : T(CAT[r.cfg.cat].name) + ' · ') + T(TRACKS[r.cfg.track].name);
    const top = (R[0] ? '<div class="evr evgo" data-q="again:0" role="button" data-nav="first">' + trackSvg(R[0].cfg.track) + '<span><small>' + T('Reprendre ma dernière course') + '</small><b>' + escH(nm(R[0])) + '</b></span></div>' : '') +
      (on ? chip('mode:champ', T('Manche {a} sur {b} · {k}', { a: run.r + 1, b: run.tracks.length, k: T(CAT[run.cfg.cat].name) }), T('Championnat en cours')) : '') +
      R.slice(1).map((r, i) => chip('again:' + (i + 1), nm(r), T('Course d\'avant'))).join('') + F.map((f, i) => chip('favload:' + i, f.name, '★ ' + T('Favori'))).join('');
    const cols = QUICK_MOODS.map(([id, n, d, col, L]) => {
      const B = (L || []).map((m) => (typeof m === 'string' ? ['mode:' + m, QUICK_MODES[m].n, QUICK_MODES[m].d, tic(QUICK_MODES[m].i)] : [m[0], m[1], m[2], tic(m[3])])).concat(L ? [] : FUN_HUB.filter((x) => x.top).map((x) => [x.a, x.n, '', gic(x.g)]), L ? [] : [['view:fun', 'Tout le fun', '', tic('flag-3')]]);
      return '<section class="evc' + (B.length > 3 ? ' two' : '') + '" style="--ec:' + col + '"><header><h3>' + T(n) + '</h3><p>' + T(d) + '</p></header><div class="evl">' + B.map(([a, x, y, i], j) => '<div class="evb" data-q="' + a + '" role="button"' + (!R[0] && id === 'pro' && !j ? ' data-nav="first"' : '') + '>' + i + '<span><b>' + T(x) + '</b>' + (y ? '<small>' + T(y) + '</small>' : '') + '</span></div>').join('') + '</div></section>';
    }).join('');
    return '<div class="qmain evm">' + (top ? '<div class="evt">' + top + '</div>' : '') + '<div class="evcs">' + cols + '</div><div class="evf"><div class="evr" data-q="view:cats" role="button"><b>' + T('Choisir par voiture') + '</b><small>' + T('Les {n} catégories, chacune avec sa page', { n: CATEGORIES.length }) + '</small></div><div class="evr" data-q="editor" role="button"><b>' + T('Mes circuits') + '</b><small>' + T('Dessiner et essayer le tien') + '</small></div></div></div>';
  },
  /* ---------- FUN : un seul écran, trois portes (menu principal, Course, page d'une voiture) ---------- */
  qkFun() {
    const m = KartFun.meta();
    return '<div class="qmain fnm"><p class="fnp">' + T('Ici, on s\'amuse. Choisis, joue, recommence.') + (m.st ? ' <b class="funst">★ ' + m.st + '</b>' : '') + '</p><div class="fng">' + FUN_HUB.map((x, i) => '<div class="fnc' + (x.big ? ' big' : '') + '" style="--ec:' + x.col + '" data-q="' + x.a + '" role="button"' + (i ? '' : ' data-nav="first"') + '>' + gic(x.g) + '<span><b>' + T(x.n) + '</b><small>' + T(x.d) + '</small></span></div>').join('') + '</div></div>';
  },
  /* ---------- toutes les catégories, par famille ---------- */
  qkCats(q) {
    return '<div class="qmain ctm">' + catGroups().map(([f, L]) => '<section class="ctf" style="--fc:' + f[2] + '"><header><h3>' + T(f[1]) + '</h3><p>' + T(f[3]) + '</p></header><div class="ctg">' + L.map((k) => { const t = QMem.total(k.id); return '<div class="ctc' + (k.id === q.cat ? ' on' : '') + '" data-q="fiche:' + k.id + '" role="button"' + (k.id === q.cat ? ' data-nav="first"' : '') + '>' + catLogo(k.id) + '<span><b>' + escH(T(k.name)) + '</b><small>' + (t.n ? T('{n} course(s) · meilleure place : {p}', { n: t.n, p: t.p ? ord(t.p) : '—' }) : T('{n} circuits', { n: DISC[k.disc].tracks.length })) + '</small></span></div>'; }).join('') + '</div></section>').join('') + '</div>';
  },
  /* ---------- la page d'une catégorie ---------- */
  qkFiche(q) {
    const k = CAT[q.cat], f = catFam(k.id), D = DISC[k.disc], kind = D.body || 'stock', nM = Modeles.choices(kind), t = QMem.total(k.id), own = this.qModelAt(q);
    const B = Object.keys(QUICK_MODES).filter((m) => m !== 'story' && m !== 'daily' && m !== 'week' && this.qmCat(k, m)).map((m) => ['mode:' + m, QUICK_MODES[m].n, QUICK_MODES[m].i, QUICK_MODES[m].e]);
    if (!k.fun) B.push(['career', 'Carrière', 'helmet', 'pro']); B.push(['view:fun', 'Tout le fun', 'flag-3', 'fun']);
    const col = (e) => QUICK_MOODS.find((m) => m[0] === e)[3];
    return '<div class="qstg"></div>' + this.qPick(q, 1) + '<div class="qside fch"><div class="fcf"><i></i>' + T(f[1]) + '</div><p class="fcd">' + escH(T(k.desc)) + '</p>' + this.qFeel(k.disc) +
      '<div class="fcb">' + B.map(([a, n, i, e], j) => '<div class="evb" style="--ec:' + col(e) + '" data-q="' + a + '" role="button"' + (j ? '' : ' data-nav="first"') + '>' + tic(i) + '<span><b>' + T(n) + '</b></span></div>').join('') + '</div>' +
      this.qSection(T('Tes résultats'), t.n ? '<div class="fcr"><div><b>' + t.n + '</b><small>' + T('courses') + '</small></div><div><b>' + t.w + '</b><small>' + T('victoires') + '</small></div><div><b>' + (t.p ? ord(t.p) : '—') + '</b><small>' + T('meilleure place') + '</small></div></div>' : '<div class="qnote">' + T('Pas encore de course avec elle. Tes places et tes temps s\'écriront ici.') + '</div>') +
      (Editions.L[k.id] ? this.qSection(T('À gagner ici'), '<div class="fce"><i style="background:linear-gradient(135deg,' + hex6(Editions.L[k.id][1]) + ' 55%,' + hex6(Editions.L[k.id][2]) + ' 55%)"></i><span><b>' + escH(Editions.name(k.id)) + '</b><small>' + (Editions.has(k.id) ? T('Elle est à toi : tu la portes depuis le garage.') : T('Encore {n} victoire(s) en course rapide : un habillage complet, jamais plus rapide.', { n: Editions.WIN - Editions.wins(k.id) })) + '</small></span></div>') : '') +
      (nM > 1 ? this.qSection(T('Ses voitures'), '<div class="fcv">' + Modeles.options(this, kind).map((o) => o.lock ? '<div class="lock"><b>? ? ?</b><small>' + escH(T('Voiture secrète')) + '</small><small class="fch2">' + escH(T(o.m.secret.hint)) + '</small></div>'
        : '<div class="' + (o.n === own ? 'on' : '') + '" data-q="mset:' + o.i + '" role="button"><b>' + escH(o.m.name) + '</b>' + Fiche.chips(o.m, k.disc) + '<small>' + escH(T(o.m.desc)) + '</small></div>').join('') + '</div>') : '') +
      (Epoques.has(k.id) ? this.qSection(T(Epoques.kinds(k.id) ? 'Ses karts' : 'Ses époques'), Epoques.cards(k.id, q.era, 'era')) : '') +
      this.qSection(T('Ses circuits'), '<div class="qtracks">' + this.qTracks(q) + '</div>') + '</div>';
  },
  /* comment elle se conduit : mots et notes sur 5 (fiche de conduite, fil de la conduite) */
  qFeel(disc) {
    const F = typeof Conduite !== 'undefined' && Conduite.fiche ? Conduite.fiche(disc) : null; if (!F) return ''; const N = F.notes || {};
    return '<div class="fcw">' + (F.mots || []).map((m) => '<span>' + escH(T(m)) + '</span>').join('') + '</div>' + (F.phrase ? '<p class="fcs">' + escH(T(F.phrase)) + '</p>' : '') +
      '<div class="fcn">' + [['vivacite', 'Vivacité'], ['glisse', 'Glisse'], ['poids', 'Poids'], ['freins', 'Freins'], ['aspiration', 'Aspiration']].filter(([k]) => N[k]).map(([k, n]) => '<div><small>' + T(n) + '</small><i style="--n:' + clamp(N[k], 0, 5) + '"></i></div>').join('') + '</div>';
  },

  /* ---------- 2. la voiture ---------- */
  qkCar(q) {
    const fun = this.qTab === 'fun', k = CAT[q.cat], f = catFam(k.id), t = QMem.total(k.id);
    const list = fun ? '' : '<div class="qlist">' + catGroups((x) => this.qmCat(x)).map(([g, L]) => '<div class="qlf" style="--fc:' + g[2] + '"><h4>' + T(g[1]) + '</h4>' + L.map((x) => '<div class="qlc' + (x.id === q.cat ? ' on' : '') + '" data-q="cat:' + x.id + '" role="button"' + (x.id === q.cat ? ' data-nav="first"' : '') + '>' + catLogo(x.id, 'sm') + '<b>' + escH(T(x.name)) + '</b></div>').join('') + '</div>').join('') + '</div>';
    const side = fun ? '<div class="qcn">' + T('Ton kart') + '</div>' + this.funParts() + this.funNote() : '<div class="qcf"><i></i>' + T(f[1]) + '</div><div class="qcn">' + escH(T(k.name)) + '</div><p class="fcd">' + escH(T(k.desc)) + '</p>' + this.qFeel(k.disc) + (t.n ? '<div class="qnote">' + T('{n} course(s) · {w} victoire(s)', { n: t.n, w: t.w }) + '</div>' : '') + '<div class="qmore" data-q="fiche:' + k.id + '" role="button">' + T('Sa page : circuits, époques, records') + ' ▸</div>';
    return list + '<div class="qstg"></div>' + this.qPick(q) + '<div class="qside">' + side + this.qBtn('next', T('CIRCUIT'), fun) + '</div>';
  },
  /* sous la voiture : sur la page d'une catégorie, les flèches passent à la suivante ; dessous, l'époque et le modèle */
  qPick(q, page) {
    if (this.qTab === 'fun' && !page) return this.funPickHtml();
    if (this.qView === 'era' && Epoques.has(q.cat)) return '<div class="qera"><div class="qeh"><b>' + escH(T(Epoques.now(q.cat).name)) + '</b><div class="chip on" data-q="view:cat" role="button">' + T('Choisir') + '</div></div>' + Epoques.card(q.cat, q.era) + Epoques.cards(q.cat, q.era, 'era') + '</div>';
    const h = (page ? '<div class="qsb" data-q="catm:-1" role="button" aria-label="' + T('Catégorie précédente') + '">' + QARR[0] + '</div><div class="qpn" data-q="view:cats" role="button"><b>' + escH(T(CAT[q.cat].name)) + '</b><small>' + T('Toutes les catégories') + '</small></div><div class="qsb" data-q="catm:1" role="button" aria-label="' + T('Catégorie suivante') + '">' + QARR[1] + '</div>' : this.qEra(q)) + this.qModel(q);
    return h ? '<div class="qpick">' + h + '</div>' : '<div class="qpick none"></div>';
  },
  /* ---------- 3. le circuit ---------- */
  qkTrack(q) {
    const id = QMem.trackKey(q), d = TRACKS[id] || TRACKS[q.track], b = QMem.of(q, this.qTab === 'party' ? 2 : this.qTab === 'fun' ? 1 : 0), V = this.qVariants(q);
    return '<div class="qmain"><div class="qtracks">' + this.qTracks(q) + '</div></div><div class="qside">' + '<div class="qprev">' + trackSvg(id, 'trk big') + '</div><div class="qpname">' + escH(T(TRACKS[q.track].name)) + '</div><div class="qpsub">' + (d.len ? fmtKm(d.len) : '') + (d.user ? ' · ' + T('dessiné par toi') : '') + '</div>' + (this.qTab === 'tt' ? this.qMedals(q) : '') + V +
      '<div class="qrecs">' + (b ? '<div><small>' + T('Meilleure place') + '</small><b>' + (b[2] ? ord(b[2]) : '—') + '</b></div><div><small>' + T('Meilleur tour') + '</small><b>' + (b[3] ? fmtTime(b[3]) : '—') + '</b></div>' : '<div class="qnote">' + T('Jamais couru avec cette voiture.') + '</div>') + '</div>' +
      (this.qTab === 'hall' ? '' : '<div class="qmore" data-q="editor" role="button">' + T('Dessiner mon circuit') + ' ▸</div>') + '<div class="qnxt"><div class="btn alt" data-q="go" role="button">' + T('PARTIR TOUT DE SUITE') + '</div>' + this.qBtn('next', T('OPTIONS')) + '</div></div>';
  },
  /* sens, tracé et surface du circuit (fil des circuits) : une rangée par choix réel, rien s'il n'y en a qu'un */
  qVariants(q) {
    if (typeof Versions === 'undefined') return '';
    return [['ver', 'Sens', 'list', [q.track, q.cat, q.trace]], ['trace', 'Tracé', 'traces', [q.track, q.cat]], ['surf', 'Surface', 'surfaces', [q.track, q.cat]]].map(([k, n, fn, a]) => {
      const L = Versions[fn] ? Versions[fn](...a) : []; if (!L || L.length < 2) return ''; const c = L.find((x) => x.id === (q[k] || '')) || L[0];
      const tt = this.qTab === 'tt', md = (x) => (tt && !x.locked ? this.root.meta.medals[ttKey(this.qKey(Object.assign({}, q, { [k]: x.id })))] || 0 : 0);          // contre-la-montre : la médaille de chaque version
      const f = L.find((x) => x.locked);          // une version fermée dit comment l'ouvrir
      return this.qSection(T(n) + (f ? '<small>' + escH(T(f.name) + ' : ' + T(f.why).toLowerCase()) + '</small>' : ''), '<div class="qchips qvar v-' + k + '">' + L.map((x) => '<div class="chip' + (x === c ? ' on' : '') + (x.locked ? ' off' : '') + '" data-q="' + k + ':' + x.id + '" role="button" title="' + escH(x.why ? T(x.why) : T(x.name)) + '">' + (x.locked ? ICON.lock : '') + escH(T(x.short || x.name)) + (md(x) ? '<i class="qvm m' + md(x) + '"></i>' : '') + '</div>').join('') + '</div>');
    }).join('');
  },
  qMedals(q) {
    const id = QMem.trackKey(q), key = this.qKey(q), rec = Save.quick.tt[key], md = Math.max(this.root.meta.medals[ttKey(key)] || 0, rec ? ttMedal(rec.t, id, q.cat, q.phys) : 0);
    return '<div class="qmedals">' + [[1, 'Bronze'], [2, 'Argent'], [3, 'Or'], [4, 'Platine']].map(([m, n]) => '<span class="qmed' + (md >= m ? ' got m' + m : '') + '"><i></i>' + T(n) + ' · ' + fmtTime(ttGoal(m, id, q.cat, q.phys)) + '</span>').join('') + '</div>';
  },
  /* ---------- 4. les options : peu de choix, le reste dans « Avancé », la course résumée à droite ---------- */
  qkOptions(q) {
    const M = this.qMode(q), id = QMem.trackKey(q), e = Epoques.has(q.cat) ? Epoques.now(q.cat) : null, fun = this.qTab === 'fun' || this.qTab === 'hall';
    return '<div class="qmain"><div class="qess">' + M.opts + '</div>' + (M.adv ? '<div class="qadv' + (this.qAdv ? ' open' : '') + '"><div class="qadvh" data-q="adv" role="button" aria-expanded="' + this.qAdv + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><b>' + T('Avancé') + '</b><span>' + escH(M.sum || T('Pour tout régler toi-même')) + '</span></div>' + (this.qAdv ? '<div class="qadvb">' + M.adv + '</div>' : '') + '</div>' : '') + (M.more || '') + '</div>' +
      '<div class="qside"><div class="qrc" data-q="view:' + (this.qTab === 'hall' ? 'trk' : 'cat') + '" role="button">' + (fun ? '<i class="clogo" style="--cc:#ff5da8">' + gic('steering-wheel') + '</i>' : catLogo(q.cat)) + '<span><b>' + escH(this.qName(q)) + '</b><small>' + escH(fun ? T('Karting') : e ? T(e.name) : T(catFam(q.cat)[1])) + '</small></span></div>' +
      '<div class="qrc" data-q="view:trk" role="button">' + trackSvg(id) + '<span><b>' + escH(this.qTrackName(q)) + '</b><small>' + (TRACKS[id].len ? fmtKm(TRACKS[id].len) : '') + '</small></span></div><div class="qpsub">' + escH(M.sub) + '</div>' + (M.note || '') + (Save.quick.cars[q.cat] && !fun ? '<div class="qnote qkept">' + T('Tes réglages de la dernière fois avec cette voiture.') + ' <u data-q="reset" role="button">' + T('Remettre ceux d\'origine') + '</u></div>' : '') +
      '<div class="qmore" data-q="fav" role="button">★ ' + T('Enregistrer en favori') + '</div>' + this.qBtn('go', M.go || T('DÉPART'), 1) + '</div>';
  },
  /* modes d'un seul écran : championnat, défis, tournoi en cours */
  qkPage() {
    const t = this.qTab, x = t === 'champ' ? this.quickChamp() : t === 'week' ? this.quickWeek() : t === 'story' ? this.quickStory() : t === 'duel' ? this.quickDuelRun() : this.quickDaily();
    return '<div class="qmain">' + x[0] + '</div><div class="qside">' + x[1] + '</div>';
  },

  /* ---------- morceaux ---------- */
  qLevels(q) { let b = SKILL_PRESETS[0]; for (const p of SKILL_PRESETS) if (Math.abs(p[0] - q.skill) < Math.abs(b[0] - q.skill)) b = p; return this.qSection(T('Adversaires'), this.qChips('skill', SKILL_PRESETS.map(([v, n]) => [v, T(n)]), b[0])).replace('qsec', 'qsec qwide'); },
  qSlider: (q) => '<div class="srow"><div class="sl"><b>' + T('Niveau exact des adversaires') + '</b><small id="qkSkillV">' + q.skill + ' · ' + skillName(q.skill) + '</small></div><input type="range" id="qkSkill" class="qrange" min="0" max="100" step="1" value="' + q.skill + '" aria-label="' + T('Niveau des adversaires') + '"></div>',
  qPhys(q) { const c = Math.min(q.phys, PHYS_MODES.length - 1); return this.qSection(T('Conduite'), this.qChips('phys', PHYS_MODES.map((m, i) => [i, T(m.name)]), c) + (PHYS_MODES[c].desc ? '<div class="qnote">' + escH(T(PHYS_MODES[c].desc)) + '</div>' : '')); },
  qWeather(q) {
    const W = SETTINGS.find((s) => s.key === 'weather').opts.map((o, i) => [i, T(o)]), K = TRACKS[Versions.key(q)], S = K.salle; if (K.surface === 'ice') return this.qSection(T('Météo'), '<div class="qnote">' + T('Il gèle : pas de pluie') + '</div>');
    const x = S && !S.ouvert ? T(S.verre ? 'En salle : la pluie tape sur le toit, la piste reste sèche' : 'En salle, ni pluie ni vent') : dryOnly(CAT[q.cat].disc, K.id) ? T('Cette série ne court pas sous la pluie : avec « Variable », une averse peut interrompre la course') : '';
    return this.qSection(T('Météo'), (S && !S.ouvert ? (S.verre ? this.qChips('weather', W.slice(0, 3), Math.min(2, q.weather)) : '') : this.qChips('weather', W, q.weather)) + (x ? '<div class="qnote">' + x + '</div>' : ''));
  },
  qRow: (lab, body, small) => '<div class="srow"><div class="sl"><b>' + lab + '</b>' + (small ? '<small>' + small + '</small>' : '') + '</div>' + body + '</div>',
  qSky(q) { const S = TRACKS[q.track].salle; return this.qRow(T('Heure'), this.qChips('sky', QUICK_SKIES.map(([v, n]) => [v, T(n)]), q.sky)) + (S || this.qTab === 'tt' ? '' : this.qRow(T('L\'heure avance'), this.qChips('heure', [[1, T('Longues courses')], [2, T('Toujours')], [0, T('Jamais')]], q.heure == null ? 1 : q.heure), T('Le ciel change pendant la course, à partir de 4 minutes'))); },
  qDmg(q) { return this.qRow(T('Dégâts'), this.qChips('dmg', SETTINGS.find((s) => s.key === 'dmg').opts.map((o, i) => [i, T(o)]), q.dmg)); },
  /* ce que montre le 4e écran selon le mode : sub (une ligne), note, opts (l'essentiel), adv (le reste), more (classements), go (le bouton) */
  qMode(q) {
    const t = this.qTab, lv = this.qLevels(q), base = this.qSlider(q) + this.qSky(q) + this.qDmg(q), won = (txt, n) => (n ? '<br>' + T(txt, { n }) : ''), rule = (x) => '<div class="qnote qmrule">' + x + '</div>';
    const lapO = SETTINGS.find((s) => s.key === 'laps').opts.map((o, i) => [i, T(o)]);
    if (t === 'party') return { sub: T(q.fjeu === 1 || (q.fjeu === 2 && (FUN_IDEES[CAT[q.cat].disc] || {}).pts) ? '{n} voitures · 2 min' : q.fjeu === 2 && CAT[q.cat].disc === 'proto' ? (q.flong ? '{n} voitures · 24 min' : '{n} voitures · 8 min') : '{n} voitures · environ 3 min', { n: this.partyField(q) }), note: this.partyNote(q), opts: this.qFun(q, 1) + lv + this.qWeather(q), adv: this.qSlider(q) + this.qSky(q) };
    if (t === 'fun') return { sub: T('{n} karts · environ 3 min', { n: FUN.field }), note: this.funNote(), opts: this.qFun(q) + lv + this.qWeather(q), adv: this.qSlider(q) + this.qSky(q) };
    if (t === 'hall') return { sub: T('{n} pilotes · environ {m} min', { n: SOIR.field, m: Math.round((SOIR.essais + SOIR.sec[0] + SOIR.sec[1] + SOIR.sec[2]) / 60) + 1 }), note: this.soirNote(q), opts: lv + this.qWeather(q), adv: this.qSlider(q) };
    if (t === 'elim') {
      const mx = catMaxField(q.cat), L = ELIM.cars.filter((n) => n < mx).concat(mx <= 20 ? [mx] : []), n = this.elimCars(q);
      return { sub: T('{n} voitures · environ {m} min', { n, m: Math.max(1, Math.round(this.elimSec(n) / 60)) }), note: rule(T('Toutes les {s} secondes, le dernier est éliminé. Le dernier en piste gagne.', { s: ELIM.every }) + won('Victoires : {n}', (this.root.meta.elim || {}).wins)), opts: lv + this.qSection(T('Voitures'), this.qChips('elN', L.map((x) => [x, String(x)]), n)) + this.qWeather(q) + this.qPhys(q), adv: base };
    }
    if (t === 'duel') { const lp = duelLaps(q.track, q.cat); return { sub: T(lp > 1 ? '8 pilotes · duels de {n} tours' : '8 pilotes · duels d\'un tour', { n: lp }), note: rule(T('Un contre un, côte à côte au départ. Gagne trois duels de suite pour remporter le tournoi.') + won('Tournois gagnés : {n}', duelState(this.root.meta).titles)), opts: lv + this.qWeather(q) + this.qPhys(q), adv: base }; }
    if (t === 'tt') {
      const key = this.qKey(q), rec = Save.quick.tt[key];
      return { sub: rec ? T('Record : {t}', { t: fmtTime(rec.t) }) : T('Pas encore de record ici'), note: this.qMedals(q) + this.defiChip(key.split(':')[0], q.track),
        opts: this.qSection(T('Nombre de tours'), this.qChips('ttLaps', [3, 5, 10, 15, 25].map((n) => [n, String(n)]), q.ttLaps || 5)) + this.qSection(T('Voiture fantôme'), this.qChips('ghost', [[0, T('Non')], [1, T('Mon record')], [2, T('Celui d\'un ami')]], q.ghost)) + this.qPhys(q),
        more: this.boardTT(q) + this.ghostBox(q.cat, q.track) };
    }
    if (t === 'duo') {
      const np = q.duoN || 2, d = Duo.score ? Duo.score() : null, L = Array.from({ length: np }, (_, i) => escH(Duo.describe(i)));
      return { sub: T('écran partagé à {n}', { n: np }), go: np === 2 ? T('DÉPART À DEUX') : T('DÉPART À {n}', { n: np }), sum: T('Dégâts, heure, niveau exact'),
        opts: this.qSection(T('Joueurs'), this.qChips('duoN', [[2, '2'], [3, '3'], [4, '4']], np)) + this.qSection(T('Durée'), this.qChips('laps', lapO.slice(0, 5), q.laps)) + this.qSection(T('Autres voitures'), this.qChips('duoAi', DUO_AI.map(([v, n]) => [v, T(n)]), q.duoAi)) + (q.duoAi ? lv : '') + this.qWeather(q) + this.qPhys(q), adv: base,
        more: this.qSection(T('Qui joue avec quoi'), '<div class="qnote">' + L.join('<br>') + '<br>' + escH(T('Stand : un appui demande l’arrêt, le pilote auto entre et ressort ; un 2e appui annule. Pneus : chaque appui change la gomme du prochain arrêt (puis Auto).')) + '<br>' + escH(T('Si un joueur casse, abandonne ou arrive, les autres continuent leur course.')) +
          (Input.state.touch ? '<br>' + escH(T('Au tactile, chaque joueur a ses boutons dans son quart d’écran : direction à gauche, frein et gaz à droite, stand, caméra, pneus et rétro en haut.')) : '') + (d && d.r ? '<br>' + escH(T('Score familial ({r} courses) : {s}', { r: d.r, s: d.w.slice(0, np).map((w, i) => 'J' + (i + 1) + ' ' + w).join(' · ') })) : '') + '</div>') };
    }
    /* course */
    const N = quickField(q), st = q.start > 0 ? Math.min(q.start, N) : N, Sp = this.qSport(q), withQ = Sp.quali && (q.rules === 'full' || (q.rules === 'custom' && q.qualy)), lapS = (TRACKS[q.track] && TRACKS[q.track].lapEst) || 40;
    const tot = quickMinutes(q) + (withQ ? Math.max(1, Math.round(3 * lapS / 60)) : 0) + (this.profile.opt.formation && Sp.laps ? Math.max(1, Math.round(lapS / 60)) : 0);
    const run = (!Sp.laps ? '' : this.qRow(T('Toutes les durées'), this.qChips('laps', lapO, q.laps), T('Les % sont une part de la vraie course (100 % ≈ 1 à 3 h).'))) + this.qSlider(q) +
      (!Sp.laps || q.cat === 'drift' ? '' : this.qRow(T('Place de départ'), '<div class="qstep"><div class="qsb" data-q="start:-1" role="button" aria-label="' + T('Partir plus loin devant') + '">−</div><b>' + ord(st) + (st === N ? ' · ' + T('dernier') : '') + '</b><div class="qsb" data-q="start:1" role="button" aria-label="' + T('Partir plus loin derrière') + '">+</div></div>', withQ ? T('Avec les qualifications, ta place dépend de ton tour. Si tu les passes, tu pars à cette place.') : '')) + this.qTeam(q);
    return { sub: Sp.laps ? (tot > quickMinutes(q) ? T('{n} voitures · ≈ {m} min en tout', { n: N, m: tot }) : T('{n} voitures · environ {m} min', { n: N, m: quickMinutes(q) })) : T('{n} voitures · 3 min au plus', { n: N }),
      note: Sp.laps ? '<div class="qnote qsum">' + escH(this.qSummary(q, withQ)) + '</div>' : '', sum: T('Règles, départ, écurie, usure, aides…'),
      opts: (Sp.laps ? this.qSection(T('Durée'), this.qLaps(q)) : this.qSection(T('But'), '<div class="qnote">' + T('Percute les autres : le dernier qui roule gagne.') + '</div>')) + lv + this.qWeather(q) + this.qPhys(q),
      adv: this.qPager([['run', 'Course', run]].concat(this.qAdvPages(q))) };
  },
  /* la catégorie change : ses réglages à elle reviennent ; la première fois, ceux d'avant restent, avec un circuit qui existe chez elle */
  qSetCat(q, id) {
    const m = Save.quick.cars[id]; if (m) { delete q.era; Object.assign(q, QMem.cfg(id, m)); } else { q.cat = id; q.tm = 0; q.start = 0; q.field = 0; q.cgen = 0; delete q.era; }
    this.qTrackFix(q);
  },
  /* les circuits proposés : ceux de la catégorie, ou ceux qui vont à l'idée fun choisie */
  qCircuits(q) { const d = CAT[q.cat].disc; return this.qTab === 'party' && q.fjeu === 2 && FUN_IDEES[d] && this.qView !== 'fiche' ? Idees.circuits(d) : DISC[d].tracks; },
  qTrackFix(q) {
    const L = this.qCircuits(q); if (!L.includes(q.track)) q.track = L[0]; if (this.qTab === 'hall' && !TRACKS[q.track].salle) q.track = SALLES[0];
    if (typeof Versions === 'undefined') return;          // un sens, un tracé ou une surface que ce circuit n'a pas : le normal
    for (const [k, L] of [['trace', Versions.traces && Versions.traces(q.track, q.cat)], ['ver', Versions.list && Versions.list(q.track, q.cat, q.trace)], ['surf', Versions.surfaces && Versions.surfaces(q.track, q.cat)]]) if (q[k] && !(L || []).some((x) => x.id === q[k] && !x.locked)) q[k] = '';
  }
});

Object.assign(I18N.en, {
  'COURSE': 'RACE', 'FUN': 'FUN', 'À PLUSIEURS': 'TOGETHER', 'TOUTES LES CATÉGORIES': 'ALL CATEGORIES', 'Course': 'Race', 'Envie': 'Mood', 'Voiture': 'Car', 'Circuit': 'Track', 'Options': 'Options', 'Départ': 'Start', 'CIRCUIT': 'TRACK', 'OPTIONS': 'OPTIONS',
  'Ovales': 'Ovals', 'Tourisme et endurance': 'Touring and endurance', 'Terre': 'Dirt', 'Karting et drift': 'Karting and drift', 'Fun': 'Fun', 'Pick-up': 'Pickup trucks', 'Monoplaces américaines': 'American single-seaters',
  'Des murs, de l\'aspiration et des paquets': 'Walls, drafting and packs', 'Précises, légères, rapides en virage': 'Precise, light, fast in corners', 'Des carrosseries fermées sur de vrais virages': 'Closed bodies on real corners', 'Ça glisse, ça saute, ça éclabousse': 'It slides, it jumps, it splashes', 'Petits circuits et grandes glissades': 'Small tracks and big slides', 'Rien de sérieux, tout est permis': 'Nothing serious, anything goes',
  'Une vraie course, tout de suite': 'A real race, right now', 'Plusieurs manches, un seul titre': 'Several rounds, one title', 'À plusieurs': 'Together', 'Deux à quatre sur le même écran': 'Two to four on the same screen', 'Dérapages, turbos, étoiles à gagner': 'Drifts, boosts, stars to win', 'Deux manches et une finale, lumières baissées': 'Two heats and a final, lights down',
  'Seul en piste, face à ton fantôme': 'Alone on track, against your ghost', 'Le dernier sort toutes les 25 s': 'Last one out every 25 s', 'Trois face-à-face pour le tournoi': 'Three head-to-heads for the tournament', 'Le même pour tous, aujourd\'hui': 'The same for everyone, today', 'Défis de la semaine': 'Weekly challenges', 'Trois épreuves, trois médailles': 'Three events, three medals', 'Anciens chapitres': 'Old chapters', 'Défi du jour': 'Daily challenge',
  'Sérieux': 'Serious', 'Une course comme en vrai': 'A race like the real thing', 'Pour rire, seul ou à plusieurs': 'For laughs, alone or together', 'Défi': 'Challenge', 'Bats un temps, un rival, ou toi-même': 'Beat a time, a rival, or yourself', 'École et coupes': 'School and cups', 'Leçons, scénarios et petites coupes': 'Lessons, scenarios and small cups', 'Tout le fun': 'All the fun',
  'Freine en tournant, relâche : turbo ! Des karts et des tenues à gagner avec tes étoiles.': 'Brake while turning, release: boost! Karts and suits to win with your stars.', 'Essais, deux manches, puis la finale lumières baissées, avec un kart tiré au sort.': 'Practice, two heats, then the final with the lights down, in a randomly drawn kart.', 'Des roues géantes, des sauts et des épaves à écraser.': 'Giant wheels, jumps and wrecks to crush.', 'Oui, des tondeuses. Et ça se bat dur.': 'Yes, lawn mowers. And they fight hard.', 'De la fumée, de l\'angle et des points.': 'Smoke, angle and points.', 'Toutes les 25 secondes, le dernier sort.': 'Every 25 seconds, the last one is out.', 'Entre amis': 'With friends', 'Deux, trois ou quatre joueurs sur le même écran.': 'Two, three or four players on the same screen.',
  'Avancé': 'Advanced', 'Réglages d\'origine remis': 'Default settings restored', 'Kart et tenue': 'Kart and suit', 'Reprendre ma dernière course': 'Repeat my last race', 'Championnat en cours': 'Championship in progress', 'Course d\'avant': 'Earlier race', 'Favori': 'Favourite', 'Choisir par voiture': 'Choose by car', 'Les {n} catégories, chacune avec sa page': 'The {n} categories, each with its own page', 'Mes circuits': 'My tracks', 'Dessiner et essayer le tien': 'Draw and try your own',
  'Ici, on s\'amuse. Choisis, joue, recommence.': 'This is where the fun is. Pick, play, repeat.', '{n} course(s) · meilleure place : {p}': '{n} race(s) · best place: {p}', '{n} circuits': '{n} tracks', 'Tes résultats': 'Your results', 'courses': 'races', 'victoires': 'wins', 'meilleure place': 'best place', 'Pas encore de course avec elle. Tes places et tes temps s\'écriront ici.': 'No race with it yet. Your places and times will be written here.', 'Ses voitures': 'Its cars', 'Ses époques': 'Its eras', 'Ses karts': 'Its karts', 'Ses circuits': 'Its tracks',
  'Vivacité': 'Agility', 'Glisse': 'Slide', 'Poids': 'Weight', 'Freins': 'Brakes', 'Aspiration': 'Draft', 'Ton kart': 'Your kart', '{n} course(s) · {w} victoire(s)': '{n} race(s) · {w} win(s)', 'Sa page : circuits, époques, records': 'Its page: tracks, eras, records', 'dessiné par toi': 'drawn by you', 'Meilleure place': 'Best place', 'Meilleur tour': 'Best lap', 'Jamais couru avec cette voiture.': 'Never raced with this car.', 'Dessiner mon circuit': 'Draw my own track', 'PARTIR TOUT DE SUITE': 'START RIGHT NOW',
  'Sens': 'Direction', 'Tracé': 'Layout', 'Surface': 'Surface', 'Platine': 'Platinum', 'Pour tout régler toi-même': 'To set everything yourself', 'Tes réglages de la dernière fois avec cette voiture.': 'Your settings from last time with this car.', 'Remettre ceux d\'origine': 'Restore the defaults', 'Niveau exact des adversaires': 'Exact opponent level', 'Conduite': 'Driving', 'Dégâts, heure, niveau exact': 'Damage, time of day, exact level', 'Autres voitures': 'Other cars', 'Qui joue avec quoi': 'Who plays with what', 'Toutes les durées': 'All durations', 'Règles, départ, écurie, usure, aides…': 'Rules, start, team, wear, assists…', 'Heure et dégâts': 'Time of day and damage'
});

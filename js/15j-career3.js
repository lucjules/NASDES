'use strict';
/* =====================================================================
   9l. CARRIÈRES PAR CATÉGORIE — interface (OVALIA 2 · lot 3) : écran Nouvelle carrière (catégorie, pilote,
   niveau, longueurs, règles), QG en quatre pages, page Voiture (modèles, améliorations), week-end de course
   (réglages, stratégie, aides pour la course), cadenas qui s'ouvrent.
   ===================================================================== */
/* le menu de la carrière : quatre pages, en bas de l'écran (docs/MENUS.md). LB / RB (Q / E) passent de l'une à l'autre (15zzg-nav.js).
   'home' : ta voiture dans son garage et la prochaine étape ; 'next' : la préparer (page ouverte depuis « Course ») */
const HUB_TABS = [['home', 'Course'], ['car', 'Voiture'], ['season', 'Saison'], ['money', 'Contrat et argent']];
const HUB_SUB = {
  car: [['car', 'Voiture'], ['mgmt', 'Études'], ['tech', 'Technique']],
  season: [['cal', 'Calendrier'], ['table', 'Classement'], ['journal', 'Journal'], ['inbox', 'Messages'], ['legacy', 'Palmarès'], ['trophies', 'Objectifs et trophées']],
  money: [['contract', 'Contrat'], ['purse', 'Mon argent'], ['team', 'Offres et écuries'], ['sponsor', 'Sponsor'], ['par', 'Autres catégories'], ['driver', 'Mon pilote']]
};
const CAREER_RULES = [['full', 'Réalistes', 'Qualifications, voiture de sécurité, manches, stands pilotés, pénalités et pannes.'], ['simple', 'Simplifiées', 'Ni qualifications, ni drapeau jaune, ni manches ; stands pilotés (arrêt dans la boîte automatique) ; ni pénalités de conduite, ni pannes.'], ['custom', 'Sur mesure', 'Chaque règle à la carte.']];

Object.assign(Game, {
  hubTab: 'home', hubSubTab: {}, nc: null,
  /* prix d'une amélioration : à l'échelle de la catégorie en carrière */
  upPrice(cat, lvl) { return Math.round(upgradePrice(cat, lvl) * (this.mode === 'career' && this.career ? ecoOf(this.career) : 1) / 50) * 50; },

  /* ---------- nouvelle carrière ---------- */
  showNewc() {
    if (!this.nc) this.nc = { cat: 'stock', skill: 50, seasonLen: 1, raceLen: 1, rules: Save.sanRules(null), phys: 0 };
    this.newcOpen = true; this.syncMenu(); this.renderNewc(); $('newc').classList.add('on');
  },
  renderNewc() {
    const n = this.nc || (this.nc = { cat: 'stock', skill: 50, seasonLen: 1, raceLen: 1, rules: Save.sanRules(null), phys: 0 }), meta = this.root.meta;
    $('ncCats').innerHTML = CATEGORIES.filter((k) => !k.fun).map((k) => {          // les catégories fun : course rapide seulement
      const ok = Save.unlocked(k.id), play = catPlayable(k), [a, b] = CatCareer.progress(meta, k.id);
      const tail = !ok ? '<span class="ncprog"><i style="width:' + Math.round(100 * a / b) + '%"></i></span><small class="ncp">' + a + ' / ' + b + '</small>' : !play ? '<small class="ncp">' + T('Arrive avec le nouveau contenu') + '</small>' : '<small class="ncp">' + T('{n} manches · {d}', { n: CAT_SEASON[k.id].races, d: T(DISC[k.disc].name) }) + '</small>';
      return '<div class="nccat' + (n.cat === k.id ? ' on' : '') + (play ? '' : ' off') + '" style="--cc:' + k.col + '"' + (play ? ' data-nc="cat:' + k.id + '" role="button"' : ' aria-disabled="true"') + '><b>' + catLogo(k.id) + (ok ? '' : ICON.lock) + escH(T(k.name)) + '</b><span>' + escH(T(ok ? k.desc : k.cond)) + '</span>' + tail + '</div>';
    }).join('');
    if (!this._ncDrawn) { this._ncDrawn = true; this.renderDriverForm(); }
    const seg = (key, list, cur) => '<div class="qchips">' + list.map(([v, t]) => '<div class="chip' + (v === cur ? ' on' : '') + '" data-nc="' + key + ':' + v + '" role="button">' + t + '</div>').join('') + '</div>';
    const rule = CAREER_RULES.find((r) => r[0] === n.rules.rules) || CAREER_RULES[0], DM = SETTINGS.find((s) => s.key === 'dmg');
    /* époque de départ (05y-epoques.js) ; la règle change ensuite au fil des saisons (13k-intersaison.js). Montré seulement quand la carrière sait suivre une époque */
    const era = Inter.eraOf && Epoques.has(n.cat) ? Epoques.get(n.cat, n.era) : null;
    let h = (era ? '<div class="qsec" id="ncEra"><div class="qh">' + T('Époque de départ') + '</div>' + seg('era', Epoques.list(n.cat).map((e) => [e.id, T(e.name)]), era.id) + '<div class="qnote">' + T(era.desc) + ' ' + T('Le règlement change ensuite au fil des saisons.') + '</div></div>' : '') + this.bossForm(n) + '<div class="qsec"><div class="qh">' + T('Niveau des adversaires') + ' <b id="ncSkillV">' + n.skill + ' · ' + skillName(n.skill) + '</b></div><input type="range" id="ncSkill" class="qrange" min="0" max="100" step="1" value="' + n.skill + '" aria-label="' + T('Niveau des adversaires') + '"><div class="qnote">' + T('Modifiable entre deux courses : plus dur, plus de gains.') + '</div></div>' +
      '<div class="qsec"><div class="qh">' + T('Longueur de saison') + '</div>' + seg('season', SEASON_LEN.map((s, i) => [i, T(s.name)]), n.seasonLen) + '</div>' +
      '<div class="qsec"><div class="qh">' + T('Durée des courses') + '</div>' + seg('race', RACE_LEN.map((s, i) => [i, T(s.name)]), n.raceLen) + '</div>' +
      '<div class="qsec"><div class="qh">' + T('Règles') + '</div>' + seg('rules', CAREER_RULES.map(([v, t]) => [v, T(t)]), n.rules.rules) + '<div class="qnote">' + T(rule[2]) + '</div>';
    if (n.rules.rules === 'custom') h += QUICK_RULE_ROWS.map(([k, t]) => '<div class="srow"><div class="sl"><b>' + T(t) + '</b></div>' + seg('rule-' + k, [[0, T('Non')], [1, T('Oui')]], n.rules[k]) + '</div>').join('');
    h += '</div><div class="qsec"><div class="qh">' + T('Dégâts') + '</div>' + seg('dmg', DM.opts.map((o, i) => [i, T(o)]), n.rules.dmg) + '</div>' +
      '<div class="qsec"><div class="qh">' + T('Mode de conduite') + '</div>' + seg('phys', PHYS_MODES.map((m, i) => [i, T(m.name)]), n.phys) + '</div>';
    $('ncOpts').innerHTML = h;
    const k = CAT[n.cat], races = Math.max(5, CAT_SEASON[n.cat].races + SEASON_LEN[n.seasonLen].d);
    $('ncGo').innerHTML = T('COMMENCER EN {k}', { k: T(k.name).toUpperCase() });
    $('ncNote').textContent = n.role === 'boss' ? T('Ton écurie prend la dernière place du plateau : une voiture modeste, deux pilotes · {n} manches', { n: races }) : T('Départ modeste : {m}, voiture fournie par une petite écurie · {n} manches', { m: fmtMoney(Argent.round(CFG.eco.startMoney * Argent.ecoCat(k.id, false))), n: races });
  },
  newcAct(a) {
    const n = this.nc, [k, v] = a.split(/:(.*)/);
    if (k === 'cat') { if (catPlayable(CAT[v])) n.cat = v; }
    else if (k === 'role') n.role = v === 'boss' ? 'boss' : 'drv'; else if (k === 'bcpt') this.bossNc(n).cpt = clamp(+v | 0, 0, CONCEPTS.length - 1);          // audit 8 (lot G)
    else if (k === 'era') n.era = Epoques.clean(n.cat, v);
    else if (k === 'season') n.seasonLen = +v; else if (k === 'race') n.raceLen = +v; else if (k === 'phys') n.phys = +v;
    else if (k === 'rules') n.rules.rules = v; else if (k === 'dmg') n.rules.dmg = +v; else if (k.startsWith('rule-')) n.rules[k.slice(5)] = +v;
    this.readDriverForm(); this.renderNewc();
  },
  startNewCareer() {
    const n = this.nc || { cat: 'stock', skill: 50, seasonLen: 1, raceLen: 1, rules: Save.sanRules(null), phys: this.ncPhys || 0 };
    if (!catPlayable(CAT[n.cat])) { this.toast(T('Catégorie verrouillée'), 1600); return; }
    this.readDriverForm();
    const dn = this.ncDriver && this.ncDriver.name ? this.ncDriver.name : T('Toi'), bs = n.role === 'boss' ? Object.assign({}, this.bossNc(n)) : null; if (bs) bs.name = Ecuries.clean(bs.name, Ecuries.NAME) || Ecuries.clean(T('Écurie {n}', { n: dn }), Ecuries.NAME);          // audit 8 (lot G)
    const c = Career.start(1, (Math.random() * 2147483000 + 1) | 0, { boss: bs, cat: n.cat, era: n.era, skill: n.skill, seasonLen: n.seasonLen, raceLen: n.raceLen, rules: n.rules, phys: n.phys });
    this.root.career = c; this.linkCareer();
    const dd = this.ncDriver || Career2.defaults().driver; this.career.driver = JSON.parse(JSON.stringify(dd)); this.root.meta.paint.num = dd.num; this.applyPaint && this.applyPaint(); this._ncDrawn = false; this.ncDriver = null; this.nc = null;
    Career2.sponsorOffers(this.career); if (bs) Career2.mail(this.career, this.career.boss.name, 'Bienvenue chez toi', 'Ton écurie est née. Dans la page Écurie et argent : recrute ton coéquipier, signe un partenaire et règle le budget avant la première course.'); else Career2.mail(this.career, 'Écurie', 'Bienvenue', 'Bienvenue dans l\'équipe. Choisis ton sponsor de saison dans ÉCURIE, et bonne chance pour ta première course !');
    this.setMode('career'); this.persist(); this.hideNewc(); this.hubTab = 'home'; this.enterHub();
  },

  /* ---------- QG : quatre pages ---------- */
  renderHub() {
    const cr = this.career, C = CFG.career, k = CAT[cr.cat] || CAT.stock, div = Career.divName(cr.cat, cr.div), own = Patron.on(cr);
    $('hubTitle').innerHTML = escH(own ? cr.boss.name : T(TEAMS[Pilote.on(cr) ? Pilote.dcOf(cr).team : cr.team].name)) + ' <span class="hcat">' + catLogo(k.id, 'sm') + escH(T(k.name)) + '</span>';
    $('hubSub').textContent = (div ? div + ' · ' : '') + T('Saison {s} · manche {a} sur {b}', { s: cr.season, a: Math.min(cr.round + 1, Career.races(cr)), b: Career.races(cr) }) + (cr.sid > 1 ? ' · ' + T('{n}e saison ici', { n: cr.sid }) : '');
    $('hubMoney').innerHTML = '<small>' + T('Mon compte') + '</small>' + fmtMoney(cr.money) + (cr.debt ? '<small class="neg">' + T('dette {m}', { m: fmtMoney(cr.debt) }) + '</small>' : '');
    const n = Career2.unread(cr), home = !cr.storyKey && !cr.mgr;
    if (!home && this.hubTab === 'home') this.hubTab = 'next';
    const tab = this.hubTab, race = tab === 'home' || tab === 'next';
    $('hub').classList.toggle('home', tab === 'home'); $('hub').classList.toggle('page', !race);
    $('hubTabs').innerHTML = HUB_TABS.map(([id, t]) => { const on = id === tab || (id === 'home' && race); return '<div class="mb' + (on ? ' on' : '') + '" data-ht="' + id + '" role="tab" aria-selected="' + on + '"><b>' + T(id === 'money' && own ? 'Écurie et argent' : t) + (id === 'season' && n ? ' <i class="nbadge">' + n + '</i>' : '') + '</b></div>'; }).join('');
    if (tab === 'home') $('hubQuit').dataset.nav = 'back'; else delete $('hubQuit').dataset.nav;          // Échap et B : d'une page à « Course », puis à l'accueil
    $('hubGo').firstChild.textContent = T(Weekend.on(cr) ? Weekend.goLabel(cr) : 'COURSE') + ' ';          // la prochaine étape : qualifications, course sprint, course ou duels
    this.panelHome();
    $('hubCard').innerHTML = tab === 'home' ? this.hubCardHtml() : '';
    if (tab === 'home') $('hubBody').innerHTML = this.hubHomeHtml();
    else if (tab === 'next') $('hubBody').innerHTML = this.hubNextHtml();
    else {
      const subs = tab === 'money' && own ? [['contract', 'Ton écurie'], ['svt', 'Technique'], ['svp', 'Pilotes'], ['svc', 'Commercial'], ['purse', 'Comptes'], ['team', 'Les écuries']].concat(this.hubSubTab.money === 'sponsor' ? [['sponsor', 'Sponsor']] : [], [['par', 'Autres catégories'], ['driver', 'Mon pilote']]) : HUB_SUB[tab], cur = subs.some((x) => x[0] === this.hubSubTab[tab]) ? this.hubSubTab[tab] : subs[0][0];
      $('hubBody').innerHTML = '<div class="hsubs">' + subs.map(([id, t]) => '<div class="chip' + (id === cur ? ' on' : '') + '" data-hs="' + tab + ':' + id + '" role="button">' + T(t) + (id === 'inbox' && n ? ' <i class="nbadge">' + n + '</i>' : '') + '</div>').join('') + '</div><div id="hubPanel"></div>';
      const h = this.hubPanelHtml(cur);
      if (h != null) $('hubPanel').innerHTML = h;
      else {
        const box = $('panel').querySelector('.box'); $('hubPanel').appendChild(box); box.classList.add('inline'); this.panelKind = cur; this.renderPanel();
        const more = cur === 'legacy' ? this.hallHtml() : cur === 'inbox' ? this.c4SocialHtml() : cur === 'driver' ? this.c4FormHtml() : ''; if (more) $('hubPanel').insertAdjacentHTML('beforeend', '<div class="hmore">' + more + '</div>');
        if (cur === 'inbox') this.syncInboxBadge();
      }
    }
  },
  /* contenu d'une sous-page ; null : c'est un panneau commun (15b-meta-ui.js, 15d-career-ui.js), affiché dans la page */
  hubPanelHtml(cur) {
    const cr = this.career, cols = (a, b) => '<div class="hcols"><div class="hcol">' + a + '</div><div class="hcol">' + b + '</div></div>';
    if (cur === 'car') return this.hubCarHtml();
    if (cur === 'purse') return this.purseHtml(this.root.meta);
    if (cur === 'tech') return this.c4TechHtml();
    if (cur === 'cal') return this.hubCalHtml();
    if (cur === 'trophies') return cols(this.goalsHtml(), this.vitrineHtml());
    if (Patron.on(cr) && (cur === 'contract' || cur === 'svt' || cur === 'svp' || cur === 'svc')) return this.bossHub(cr, cur);
    if (cur === 'contract') return cols(Pilote.on(cr) ? this.pilotCards() : '', this.bossMarket(cr) + this.hubContractSide());
    if (cur === 'sponsor' && !cr.sponsorOffers.length) return cols(this.hubContractSide(), '<div class="hcard"><h3>' + T('SPONSOR DE SAISON') + '</h3><div class="note">' + T(cr.contract ? 'Contrat signé pour la saison. De nouvelles offres arrivent à l\'intersaison.' : 'Pas d\'offre pour l\'instant : elles arrivent à l\'intersaison.') + '</div></div>');
    if (cur === 'par') return cols(this.crossHtml() || '<div class="hcard"><h3>' + T('OFFRES D\'AUTRES CATÉGORIES') + '</h3><div class="note">' + T('Pas d\'offre d\'une autre catégorie : elles arrivent après une bonne saison (podium du championnat ou montée).') + '</div></div>', this.c4ParHtml());
    if (cur === 'table') {
      const dv = Career.divOf(cr.cat, cr.div);
      return cols('<div class="hcard"><h3>' + T('PILOTES') + '</h3><div class="hubstand">' + this.standRows(Career.standings(cr), cr, dv) + (dv.flat ? '' : '<div class="note">' + T('▲ Montée : {a} · ▼ Descente : {b}', { a: dv.promote ? T('{n} premiers', { n: dv.promote }) : T('aucune (division reine)'), b: dv.relegate ? T('{n} derniers', { n: dv.relegate }) : T('aucune') }) + '</div>') + '</div></div>',
        '<div class="hcard"><h3>' + T(Meta.ctr(cr, 'CONSTRUCTEURS')) + '</h3><div class="hubstand">' + (cr.owner ? '<div class="note">' + T(Meta.ctr(cr, 'Ton écurie privée ne court pas pour le titre des constructeurs.')) + '</div>' : this.teamRows(Meta.teamStandings(cr), Meta.ptOf(cr), 0, cr) + '<div class="note">' + T(Meta.ctr(cr, 'Deux pilotes par écurie : leurs points s\'additionnent. Le titre des constructeurs fait progresser l\'écurie pendant l\'intersaison.')) + '</div>') + '</div></div>');
    }
    return null;
  },
  /* retour : d'une page à « Course », puis à l'accueil */
  hubBack() { const cr = this.career; if (this.hubTab !== 'home' && !cr.storyKey && !cr.mgr) { this.hubGo('home'); return; } this.hubQuit(); },
  hubQuit() { this.hideHub(); this.showTitle(); },
  overHub() { return this.panelOpen || this.storyOpen || this.setupOpen || this.settingsOpen || this.calibOpen; },          // un écran ouvert par-dessus la carrière
  hubGo(tab, sub) { this.hubTab = tab; if (sub) this.hubSubTab[tab] = sub; this.renderHub(); $('hubBody').scrollTop = 0; },
  /* Entrée : l'étape suivante ; depuis une page qui ne montre pas le gros bouton, retour à « Course » d'abord */
  hubEnter() { if (this.hubTab === 'home' || this.hubTab === 'next') this.beginRace(); else this.hubBack(); },
  /* page « Course » : à droite de la voiture, ce que l'écurie attend et ce qu'elle prépare */
  hubHomeHtml() {
    const cr = this.career, own = Patron.on(cr), due = Career4.pressDue(cr), d = Pilote.on(cr) ? Pilote.dcOf(cr) : null;
    const box = (go, t, v) => '<div class="hinfo" data-hx="go:' + go + '" role="button"><span>' + T(t) + '</span><b>' + escH(v) + '</b></div>';
    return (due ? '<div class="hpress" data-hx="press" role="button"><b>' + T('Conférence de presse') + '</b><span>' + T('Les journalistes t\'attendent') + '</span></div>' : '<i></i>') +
      '<div class="hside">' + (own ? this.bossDuo(cr) + box('money:contract', 'Ton écurie', this.bossTodo(cr)[0] || cr.boss.name) : d && d.goal ? box('money:contract', 'Objectif de l\'écurie', Pilote.goalText(d.goal)) : '') +
      box('car:mgmt', 'Études de la voiture', this.hubStudy(cr)) + (cr.round > 0 ? box('season:table', 'Championnat', ord(Career.rankOf(cr, 0)) + ' · ' + cr.table[0].p + ' ' + T('pts')) : '') + '</div>';
  },
  /* où en est la pièce la plus avancée du bureau d'études */
  hubStudy(cr) {
    const L = Dev.on(cr) ? (cr.rd.proj || []) : [], p = L.find((x) => x.ph === 'f') || L[0]; if (!p) return T('Aucune étude en cours');
    const n = T(Dev.partName(cr, p.d, p.cp ? Dev.top(cr, p.d) : Dev.next(cr, p.d)));
    return n + ' · ' + (p.ph !== 'f' ? T('étude à {n} %', { n: Math.min(99, Math.round(100 * p.pts / Math.max(1, p.n))) }) : p.f > 0 ? T(p.f > 1 ? 'prête dans {n} courses' : 'prête dans {n} course', { n: p.f }) : T('montée après la prochaine course'));
  },
  /* week-end à part (RDV, 13e-catcareer.js) : son nom, et ce qu'il change */
  rdvTag(v, note) { const r = v.rdv && RDV[v.rdv]; return r ? '<span class="tg rdv ' + r.cls + '"' + (note ? ' title="' + escH(T(r.note)) + '"' : '') + '>' + escH(T(r.name)) + '</span> ' : ''; },
  /* écran principal : la prochaine course, à côté des boutons du bas */
  hubCardHtml() {
    const cr = this.career, v = this.venue || Career.venue(cr), wk = Weekend.on(cr), w = wk ? Weekend.state(cr) : null, P = wk ? Weekend.prog(cr) : [], nx = wk ? Weekend.nextIdx(cr) : -1;
    const rain = v.weather && v.weather.rainP >= 0.1;
    const line = [CatCareer.dist(cr, v)].concat(rain ? T('pluie possible {n} %', { n: Math.round(v.weather.rainP * 100) }) : []);
    const steps = P.map((s) => '<span class="' + (w.done.includes(s.i) ? 'done' : s.i === nx ? 'cur' : '') + '">' + (w.done.includes(s.i) ? '✓ ' : '') + escH(Weekend.name(s)) + '</span>').join('');
    return trackSvg(v.track, 'trk') + '<div class="hnx"><b>' + escH(T(v.name)) + '</b>' + this.rdvTag(v, true) + '<span>' + escH(line.join(' · ')) + '</span>' + (steps ? '<div class="hsteps">' + steps + '</div>' : '') + '</div>' +
      '<div class="btn alt" data-ht="next" role="button">' + T('Préparer') + '</div>';
  },
  /* le contenu des anciens panneaux peut s'afficher dans un onglet du QG ; on le remet à sa place avant d'ouvrir un vrai panneau */
  panelHome() { const box = document.querySelector('.box.inline'); if (box) { box.classList.remove('inline'); $('panel').appendChild(box); } },
  syncInboxBadge() { if (this.hubOpen && this.career) { const t = document.querySelector('#hubTabs [data-ht="season"] b'), n = Career2.unread(this.career); if (t) { const i = t.querySelector('.nbadge'); if (n && !i) t.insertAdjacentHTML('beforeend', ' <i class="nbadge">' + n + '</i>'); else if (i) { if (n) i.textContent = n; else i.remove(); } } } },
  hubNextHtml() {
    const cr = this.career, v = this.venue || Career.venue(cr), st = Career.standings(cr), rv = this.cars[cr.rival], me = cr.table[0], myRank = Career.rankOf(cr, 0), dv = Career.divOf(cr.cat, cr.div);
    const tg = (t, cls) => '<span class="tg' + (cls ? ' ' + cls : '') + '">' + t + '</span>', pct = (x) => (x >= 1 ? '+' : '−') + Math.round(Math.abs(x - 1) * 100) + ' %';
    let tags = tg(CatCareer.dist(cr, v)) + (cr.cat === 'derby' ? '' : tg('≈ ' + Math.round(raceSecs(v.laps, v.track, cr.cat) / 60) + ' min'));
    tags = this.rdvTag(v) + tags;
    if (v.grip < 1) tags += tg(T('adhérence') + ' ' + pct(v.grip), v.tone || ''); if (v.wear !== 1) tags += tg(T('usure') + ' ' + pct(v.wear), v.tone || '');
    if (v.pts > 1) tags += tg(T('points ×{n}', { n: String(v.pts).replace('.', ',') }), 'hot');
    tags += tg(T(PHYS_MODES[cr.phys].name)) + tg(T('piste {n} °C', { n: Math.round(Weather.tTrack) }) + (Weather.windSpd >= 1 ? ' · ' + T('vent {n} m/s', { n: Math.round(Weather.windSpd) }) : ''));
    if (v.weather && v.weather.rainP >= 0.1) tags += tg(T('pluie possible {n} %', { n: Math.round(v.weather.rainP * 100) }), 'cool');
    const S = this.profile.setup, chip = (key, val, cur, t) => '<div class="chip' + (val === cur ? ' on' : '') + '" data-hx="' + key + ':' + val + '" role="button">' + t + '</div>';
    const qualy = Save.ceff(cr, 'qualy'), aid = (k) => { const SS = SETTINGS.find((s) => s.key === k); return '<div class="srow"><div class="sl"><b>' + T(SS.label) + '</b></div><div class="qchips">' + chip('aid-' + k, -1, cr.aids[k], T('Comme dans Réglages')) + SS.opts.map((o, i) => chip('aid-' + k, i, cr.aids[k], T(o))).join('') + '</div></div>'; };
    let L = '<div class="hcard"><div class="hvenue">' + trackSvg(v.track, 'trk') + '<div><div class="qpname">' + escH(T(v.name)) + '</div><div class="qpsub">' + escH(T(TRACKS[v.track].name) + ' · ' + Math.round(TRACKS[v.track].len / 10) / 100 + ' km') + '</div></div></div><div class="tags">' + tags + '</div>' +
      (v.note ? '<div class="note">' + escH(T(v.note)) + '</div>' : '') + '<div class="note">' + (Weekend.on(cr) && cr.wk && cr.wk.grid && cr.wk.r === cr.round && cr.wk.s === cr.season ? T('Départ : {n} (grille du week-end)', { n: ord(this.player.rank) }) : Weekend.on(cr) ? T(Weekend.prog(cr).some((s) => s.k === 'q') ? 'Départ : résultat des qualifications' : 'Départ : résultat des manches qualificatives') : cr.round === 0 ? T('Départ : tirage au sort') : T('Départ : classement du championnat ({n})', { n: ord(myRank) })) + '</div></div>';
    if (cr.ez && cr.season === 1 && cr.round === 0) L = '<div class="hcard hwelcome"><h3>' + T('TA PREMIÈRE COURSE') + '</h3><div class="note">' + T(Weekend.prog(cr).some((s) => s.k === 'q') ? 'Pour bien commencer : lance les qualifications et découvre le circuit. Les réglages, les gommes et les contrats peuvent attendre.' : 'Pour bien commencer : lance la course et découvre le circuit. Les réglages et les contrats peuvent attendre.') + '</div></div>' + L;
    const fuelRow = (Phys.fuel || cr.phys) && REFUEL_DISC.has(catDisc(cr).id) ? '<div class="wkstep"><b></b><div><span></span><small>' + T('Carburant au départ') + '</small></div><div class="qchips">' + [4, 6, 8, 10].map((f) => chip('fuel', f, S.fuel, f * 10 + ' %')).join('') + '</div></div>' : '';
    const prep = '<div class="wkstep"><b>·</b><div><span>' + T('Réglages de la voiture') + '</span><small>' + T('Aéro, pressions, rapports… pour ce circuit.') + '</small></div><div class="chip" data-hx="setup" role="button">' + T('Ouvrir ▸') + '</div></div>' +
      '<div class="wkstep"><b>·</b><div><span>' + T('Stratégie') + '</span><small>' + T('Gommes au départ') + '</small></div><div class="qchips">' + Tyres.list(catDisc(cr)).map((i) => chip('comp', i, Tyres.fold(S.comp, catDisc(cr)), T(Tyres.info(i, catDisc(cr)).name))).join('') + '</div></div>' + fuelRow;
    if (Weekend.on(cr)) L += this.wkCardHtml().replace(/<\/div>$/, prep + '</div>');          // R4 : programme du week-end au format de la série
    else L += '<div class="hcard"><h3>' + T('LE WEEK-END') + '</h3>' +
      prep +
      '<div class="wkstep"><b>1</b><div><span>' + T('Qualifications') + '</span><small>' + T(qualy ? 'Un tour lancé avant la course : il fixe ta place sur la grille.' : 'Pas de qualifications avec tes règles : grille selon le championnat.') + '</small></div></div>' +
      '<div class="wkstep"><b>2</b><div><span>' + T('Course') + '</span><small>' + CatCareer.dist(cr, v) + '</small></div></div></div>';
    L += '<details class="hcard hfold"' + (this.hubFold ? ' open' : '') + '><summary><h3>' + T('POUR CETTE COURSE') + '</h3><small>' + T('Niveau des adversaires, aides, caméra') + '</small></summary><div class="srow"><div class="sl"><b>' + T('Niveau des adversaires') + ' : <span id="hubSkillV">' + cr.skill + ' · ' + skillName(cr.skill) + '</span></b><small>' + T('Plus dur, plus de gains ; plus facile, moins.') + '</small></div><input type="range" id="hubSkill" class="qrange" min="0" max="100" step="1" value="' + cr.skill + '" aria-label="' + T('Niveau des adversaires') + '"></div>' + aid('assist') + aid('autogas') + aid('hint') + (() => { const SS = SETTINGS.find((s) => s.key === 'cam'); return '<div class="srow"><div class="sl"><b>' + T('Caméra') + '</b><small>' + T('Ton réglage habituel ; C pour en changer en course.') + '</small></div><div class="qchips">' + SS.opts.map((o, i) => chip('cam', i, Save.opt.cam, T(o))).join('') + '</div></div>'; })() + '</details>';          // replié par défaut : le premier écran était trop chargé
    let R = '<div class="hcard"><h3>' + T('CONTRATS DE LA MANCHE') + '</h3>' + this.sponsors.map((o) => '<div class="sp t' + o.tier + '"><div><b>' + o.brand + '</b><span>' + o.text + '</span></div><em>+' + fmtMoney(o.reward) + '</em></div>').join('') + '</div>';
    if (cr.contract) R += '<div class="hcard"><h3>' + T('CONTRAT DE SAISON') + '</h3><div class="sp t2"><div><b>' + T(cr.contract.brand) + '</b><span>' + cr.contract.text + ' · ' + Career.contractProgress(cr) + '</span></div><em>+' + fmtMoney(cr.contract.reward) + '</em></div></div>';
    if (rv) R += '<div class="hcard"><h3>' + T('RIVAL') + '</h3><div><b style="color:#ff8a8a">★ #' + rv.num + ' ' + rv.name + '</b> · ' + T('{p} pts (toi : {m})', { p: cr.table[rv.id].p, m: me.p }) + '</div></div>';
    if (Pilote.on(cr)) R = this.pilotCards() + R;          // R5 : contrat de pilote, coéquipier, filière, développement
    R += '<div class="hcard"><h3>' + T('CHAMPIONNAT') + '</h3><div class="hubstand">' + this.standRows(st, cr, dv, 8) + '</div></div>';
    if (cr.last) R += '<div class="note">' + T('Dernière manche : {r} · +{p} pts ({v})', { r: cr.last.rank ? ord(cr.last.rank) : T('abandon'), p: cr.last.pts, v: T(cr.last.venue) }) + '</div>';
    return '<div class="hcols"><div class="hcol">' + L + '</div><div class="hcol">' + R + '</div></div>';
  },
  /* R7 : calendrier de la saison : manches faites (place, points), la prochaine, les suivantes */
  hubCalHtml() {
    const cr = this.career, V = CatCareer.venues(cr), n = Career.races(cr), rr = cr.rr || [];
    const rows = V.slice(0, n).map((v, i) => {
      const done = i < cr.round, next = i === cr.round && !cr.summary, r = rr[i], T0 = TRACKS[v.track];
      const res = done ? (r ? (r[0] ? ord(r[0]) : T('abandon')) + ' · +' + r[1] + ' ' + T('pts') : '✓') : next ? T('prochaine') : '';
      return '<div class="calrow' + (done ? ' done' : '') + (next ? ' next' : '') + '"><b>' + (i + 1) + '</b>' + trackSvg(v.track, 'trk') + '<div><span>' + escH(T(v.name)) + '</span><small>' + this.rdvTag(v) + escH(T0 ? T(T0.name) : '') + (v.pts > 1 ? ' · ' + T('points ×{n}', { n: String(v.pts).replace('.', ',') }) : '') + (v.sky === 'night' && v.rdv !== 'nuit' ? ' · ' + T('de nuit') : '') + '</small></div><em>' + res + '</em></div>';
    }).join('');
    const me = cr.table[0], rk = cr.round > 0 ? ord(Career.rankOf(cr, 0)) : '—';
    return '<div class="hcols"><div class="hcol"><div class="hcard"><h3>' + T('CALENDRIER · SAISON {s}', { s: cr.season }) + '</h3><div class="callist">' + rows + '</div></div></div><div class="hcol"><div class="hcard"><h3>' + T('LA SAISON') + '</h3>' +
      '<div class="row2"><span>' + T('Manches') + '</span><em>' + Math.min(cr.round, n) + ' / ' + n + '</em></div><div class="row2"><span>' + T('Championnat') + '</span><em>' + rk + ' · ' + me.p + ' ' + T('pts') + '</em></div><div class="row2"><span>' + T('Victoires · podiums') + '</span><em>' + me.w + ' · ' + me.t + '</em></div></div></div></div>';
  },
  /* onglet Contrat : à côté du contrat de pilote, les contrats de sponsors et le rival */
  hubContractSide() {
    const cr = this.career, rv = this.cars[cr.rival], me = cr.table[0];
    let R = '';
    if (cr.contract) R += '<div class="hcard"><h3>' + T('CONTRAT DE SAISON') + '</h3><div class="sp t2"><div><b>' + T(cr.contract.brand) + '</b><span>' + cr.contract.text + ' · ' + Career.contractProgress(cr) + '</span></div><em>+' + fmtMoney(cr.contract.reward) + '</em></div></div>';
    if (rv) R += '<div class="hcard"><h3>' + T('RIVAL') + '</h3><div><b style="color:#ff8a8a">★ #' + rv.num + ' ' + rv.name + '</b> · ' + T('{p} pts (toi : {m})', { p: cr.table[rv.id].p, m: me.p }) + '</div></div>';
    return R;
  },
  hubCarHtml() {
    const cr = this.career, K = CAR_CLASSES, E = CFG.eco;
    let h = '<div class="hcard"><h3>' + T('TES VOITURES') + '</h3><div class="hmodels">' + CAR_MODELS.map((m) => {
      const ok = CatCareer.modelOk(cr, m), own = CatCareer.owns(cr, m.id), cur = cr.car === m.id, [a, b] = CatCareer.modelProg(cr, m), kl = K[m.klass];
      const act = cur ? '<span class="tg">' + T('Au volant') + '</span>' : !ok ? '<span class="ncprog"><i style="width:' + Math.round(100 * a / b) + '%"></i></span><small class="ncp">' + T(m.need.text) + ' · ' + a + ' / ' + b + '</small>'
        : own ? '<div class="chip" data-hx="model:' + m.id + '" role="button">' + T('Prendre cette voiture') + '</div>' : '<div class="chip" data-hx="buy:' + m.id + '" role="button">' + T('Acheter · {m}', { m: fmtMoney(CatCareer.modelPrice(cr, m)) }) + '</div>';
      return '<div class="hmodel' + (cur ? ' on' : '') + (ok ? '' : ' off') + '"><b>' + (ok ? '' : ICON.lock) + T(m.name) + '</b><span>' + T(kl.desc) + '</span>' + act + '</div>';
    }).join('') + '</div><div class="note">' + T(cr.owner || Patron.on(cr) ? 'Propriétaire : tu achètes et entretiens tes voitures.' : 'Sous contrat : ton écurie te fournit les voitures débloquées et paie leurs améliorations.') + '</div></div>';
    if (Career4.canDeleg(cr)) h += '<div class="hcard"><h3>' + T('GESTION') + '</h3><div class="qchips"><div class="chip' + (cr.deleg ? ' on' : '') + '" data-hx="deleg:1" role="button">' + T('L\'écurie s\'en occupe') + '</div><div class="chip' + (cr.deleg ? '' : ' on') + '" data-hx="deleg:0" role="button">' + T('Je décide de tout') + '</div></div><div class="note">' +
      T(cr.deleg ? 'Ton écurie choisit les études, les pièces, les améliorations (selon ta priorité), la préparation physique et le sponsor si tu n\'en as pas signé. Ton argent reste à toi.' : 'Tu lances toi-même les études, les pièces et les améliorations, avec les points de l\'écurie, et tu choisis ton sponsor.') + '</div></div>';
    const lv = ['engine', 'tires', 'body', 'crew'].map((k) => '<div class="row2"><span>' + T({ engine: 'Moteur', tires: 'Pneus et tenue de route', body: 'Carrosserie', crew: 'Équipe aux stands' }[k]) + '</span><em>' + T('niv. {n}/{m}', { n: cr.up[k], m: E.maxLevel }) + '</em></div>').join('');
    const up = Argent.pilot(cr) ? this.prioCard(cr) : '<div class="hcard"><h3>' + T('AMÉLIORATIONS DE CETTE VOITURE') + '</h3>' + lv + '<div class="qchips" style="margin-top:10px"><div class="chip on" data-hx="garage" role="button">' + T('Améliorer ▸') + '</div><div class="chip" data-hx="setup" role="button">' + T('Réglages ▸') + '</div><div class="chip" data-hx="paint" role="button">' + T('Livrée ▸') + '</div></div></div>';
    return '<div class="hcols"><div class="hcol">' + h + '</div><div class="hcol"><div class="hcard hcarart">' + carArt(this) + '</div>' + up + '</div></div>';
  },
  hubAct(a, el) {
    const cr = this.career, [k, v] = a.split(/:(.*)/), S = this.profile.setup;
    if (this.purseAct(k, v)) return;
    if (k === 'wksim') { this.wkSim(+v); return; }
    if (k === 'setup' && Weekend.on(cr) && Weekend.state(cr).parc) { this.toast(T('Parc fermé : réglages bloqués jusqu\'à la course'), 2200); return; }
    if (k === 'setup') { this.showSetup(); return; }
    if (k === 'go') { const [t, u] = v.split(':'); this.hubGo(t, u); return; }
    if (k === 'garage') { this.hideHub(); this.showGarage(); return; }
    if (k === 'paint') { this.openPanel('paint', () => this.renderHub()); return; }
    if (k === 'deleg') { cr.deleg = +v ? 1 : 0; Career4.manage(cr); }
    if (k === 'prio') cr.prio = clamp(+v | 0, 0, Argent.PRIO.length - 1);          // l'écurie la suivra au prochain achat
    else if (k === 'comp') S.comp = +v; else if (k === 'fuel') S.fuel = +v; else if (k === 'cam') { Save.opt.cam = +v; ChaseCam.mode = +v; }
    else if (k.startsWith('aid-')) cr.aids[k.slice(4)] = +v;
    else if (k === 'model') { if (CatCareer.selectModel(cr, v)) { this.applyUpgrades(this.player); this.toast(T('Voiture : {m}', { m: T(CARMODEL[v].name) }), 1600); } }
    else if (k === 'buy') { if (CatCareer.buyModel(cr, v)) { this.applyUpgrades(this.player); this.toast(T('Achat : {m}', { m: T(CARMODEL[v].name) }), 1800); } else this.toast(T('Pas assez d\'argent'), 1600); }
    this.applyOptions(); this.applyUpgrades(this.player); this.persist(); this.renderHub();
  },
});

/* ---------- branchements ---------- */
{
  const G = Game;
  const hh = G.hideHub; G.hideHub = function () { this.panelHome(); return hh.call(this); };
  const op = G.openPanel; G.openPanel = function (kind, then) { this.panelHome(); return op.call(this, kind, then); };
}

/* QG : on garde ouvert ou fermé le bloc « Pour cette course » d'un affichage à l'autre */
document.addEventListener('toggle', (e) => { const d = e.target; if (d && d.classList && d.classList.contains('hfold')) Game.hubFold = d.open; }, true);

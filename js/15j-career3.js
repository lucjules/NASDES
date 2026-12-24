'use strict';
/* =====================================================================
   9l. CARRIÈRES PAR CATÉGORIE — interface (OVALIA 2 · lot 3) : écran Nouvelle carrière (catégorie, pilote,
   niveau, longueurs, règles), QG en six onglets, onglet Voiture (modèles, améliorations), week-end de course
   (essais libres, réglages, stratégie, aides pour la course), cadenas qui s'ouvrent.
   ===================================================================== */
/* R7 : QG façon jeu de course récent : prochain week-end, calendrier, développement, contrat et reconnaissance, messages,
   classements, statistiques ; LB / RB (Q / E) passent d'un onglet à l'autre (15zzg-nav.js) */
/* 'home' : ta voiture dans son garage, un bouton par page, la prochaine course en bas (docs/MENUS.md) */
const HUB_TABS = [['home', 'QG'], ['next', 'Week-end'], ['car', 'Voiture'], ['cal', 'Calendrier'], ['team', 'Contrat'], ['stand', 'Classement'], ['msgs', 'Journal'], ['pilot', 'Pilote']];
const HUB_SUB = {          // R7 : la liste complète ici (avant : remplacée par 15k-careerlife.js puis 15v-career4.js)
  car: [['car', 'Voiture'], ['mgmt', 'Recherche et développement'], ['tech', 'Technique']],
  team: [['contract', 'Contrat et reconnaissance'], ['team', 'Écurie'], ['xcat', 'Autres catégories'], ['par', 'Série parallèle'], ['sponsor', 'Sponsor']],
  pilot: [['driver', 'Pilote'], ['form', 'Forme et relève'], ['goals', 'Objectifs'], ['school', 'École'], ['trophies', 'Vitrine'], ['hall', 'Hall of Fame']],
  msgs: [['journal', 'Journal'], ['inbox', 'Messages'], ['social', 'Réseau']],
  stand: [['table', 'Championnat'], ['teams', 'Constructeurs'], ['drivers', 'Pilotes'], ['mercato', 'Mercato'], ['legacy', 'Palmarès']]
};
const CAREER_RULES = [['full', 'Réalistes', 'Qualifications, voiture de sécurité, manches, stands pilotés, pénalités et pannes.'], ['simple', 'Simplifiées', 'Ni qualifications, ni drapeau jaune, ni manches ; stands pilotés (arrêt dans la boîte automatique) ; ni pénalités, ni pannes.'], ['custom', 'Sur mesure', 'Chaque règle à la carte.']];

Object.assign(Game, {
  hubTab: 'home', hubSubTab: {}, nc: null, practice: false,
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
    let h = this.bossForm(n) + '<div class="qsec"><div class="qh">' + T('Niveau des adversaires') + ' <b id="ncSkillV">' + n.skill + ' · ' + skillName(n.skill) + '</b></div><input type="range" id="ncSkill" class="qrange" min="0" max="100" step="1" value="' + n.skill + '" aria-label="' + T('Niveau des adversaires') + '"><div class="qnote">' + T('Modifiable entre deux courses : plus dur, plus de gains.') + '</div></div>' +
      '<div class="qsec"><div class="qh">' + T('Longueur de saison') + '</div>' + seg('season', SEASON_LEN.map((s, i) => [i, T(s.name)]), n.seasonLen) + '</div>' +
      '<div class="qsec"><div class="qh">' + T('Durée des courses') + '</div>' + seg('race', RACE_LEN.map((s, i) => [i, T(s.name)]), n.raceLen) + '</div>' +
      '<div class="qsec"><div class="qh">' + T('Règles') + '</div>' + seg('rules', CAREER_RULES.map(([v, t]) => [v, T(t)]), n.rules.rules) + '<div class="qnote">' + T(rule[2]) + '</div>';
    if (n.rules.rules === 'custom') h += QUICK_RULE_ROWS.map(([k, t]) => '<div class="srow"><div class="sl"><b>' + T(t) + '</b></div>' + seg('rule-' + k, [[0, T('Non')], [1, T('Oui')]], n.rules[k]) + '</div>').join('');
    h += '</div><div class="qsec"><div class="qh">' + T('Dégâts') + '</div>' + seg('dmg', DM.opts.map((o, i) => [i, T(o)]), n.rules.dmg) + '</div>' +
      '<div class="qsec"><div class="qh">' + T('Mode de conduite') + '</div>' + seg('phys', PHYS_MODES.map((m, i) => [i, T(m.name)]), n.phys) + '</div>';
    $('ncOpts').innerHTML = h;
    const k = CAT[n.cat], races = Math.max(5, CAT_SEASON[n.cat].races + SEASON_LEN[n.seasonLen].d);
    $('ncGo').innerHTML = T('COMMENCER EN {k}', { k: T(k.name).toUpperCase() });
    $('ncNote').textContent = n.role === 'boss' ? T('Ton écurie prend la dernière place du plateau : une voiture modeste, deux pilotes, division Régionale · {n} manches', { n: races }) : T('Départ modeste : {m}, voiture fournie par une petite écurie, division Régionale · {n} manches', { m: fmtMoney(Math.round(CFG.eco.startMoney * k.eco / 50) * 50), n: races });
  },
  newcAct(a) {
    const n = this.nc, [k, v] = a.split(/:(.*)/);
    if (k === 'cat') { if (catPlayable(CAT[v])) n.cat = v; }
    else if (k === 'role') n.role = v === 'boss' ? 'boss' : 'drv'; else if (k === 'bcpt') this.bossNc(n).cpt = clamp(+v | 0, 0, CONCEPTS.length - 1);          // audit 8 (lot G)
    else if (k === 'season') n.seasonLen = +v; else if (k === 'race') n.raceLen = +v; else if (k === 'phys') n.phys = +v;
    else if (k === 'rules') n.rules.rules = v; else if (k === 'dmg') n.rules.dmg = +v; else if (k.startsWith('rule-')) n.rules[k.slice(5)] = +v;
    this.readDriverForm(); this.renderNewc();
  },
  startNewCareer() {
    const n = this.nc || { cat: 'stock', skill: 50, seasonLen: 1, raceLen: 1, rules: Save.sanRules(null), phys: this.ncPhys || 0 };
    if (!catPlayable(CAT[n.cat])) { this.toast(T('Catégorie verrouillée'), 1600); return; }
    this.readDriverForm();
    const dn = this.ncDriver && this.ncDriver.name ? this.ncDriver.name : T('Toi'), bs = n.role === 'boss' ? Object.assign({}, this.bossNc(n)) : null; if (bs) bs.name = Ecuries.clean(bs.name, Ecuries.NAME) || Ecuries.clean(T('Écurie {n}', { n: dn }), Ecuries.NAME);          // audit 8 (lot G)
    const c = Career.start(1, (Math.random() * 2147483000 + 1) | 0, { boss: bs, cat: n.cat, skill: n.skill, seasonLen: n.seasonLen, raceLen: n.raceLen, rules: n.rules, phys: n.phys });
    this.root.career = c; this.linkCareer();
    const dd = this.ncDriver || Career2.defaults().driver; this.career.driver = JSON.parse(JSON.stringify(dd)); this.root.meta.paint.num = dd.num; this.applyPaint && this.applyPaint(); this._ncDrawn = false; this.ncDriver = null; this.nc = null;
    Career2.sponsorOffers(this.career); if (bs) Career2.mail(this.career, this.career.boss.name, 'Bienvenue chez toi', 'Ton écurie est née. Dans l\'onglet Écurie : recrute ton coéquipier, signe un partenaire et règle le budget avant la première course.'); else Career2.mail(this.career, 'Écurie', 'Bienvenue', 'Bienvenue dans l\'équipe. Choisis ton sponsor de saison dans ÉCURIE, et bonne chance pour ta première course !');
    this.setMode('career'); this.persist(); this.hideNewc(); this.hubTab = 'home'; this.enterHub();
  },

  /* ---------- QG en onglets ---------- */
  renderHub() {
    const cr = this.career, C = CFG.career, dv = C.divs[cr.div] || C.divs[0], k = CAT[cr.cat] || CAT.stock;
    $('hubTitle').innerHTML = '<span style="color:' + dv.col + '">' + escH(T(dv.name)) + '</span> <span class="hcat">' + catLogo(k.id, 'sm') + escH(T(k.name)) + '</span>';
    $('hubSub').textContent = T('Saison {s} · manche {a}/{b} · niveau {l}', { s: cr.season, a: Math.min(cr.round + 1, Career.races(cr)), b: Career.races(cr), l: cr.skill }) + (cr.sid > 1 ? ' · ' + T('{n}e saison ici', { n: cr.sid }) : '');
    $('hubMoney').innerHTML = fmtMoney(cr.money) + (cr.debt ? '<small class="neg">' + T('dette {m}', { m: fmtMoney(cr.debt) }) + '</small>' : '');
    const n = Career2.unread(cr), home = !cr.storyKey && !cr.mgr;
    if (!home && this.hubTab === 'home') this.hubTab = 'next';
    $('hub').classList.toggle('home', this.hubTab === 'home');
    $('hubTabs').innerHTML = HUB_TABS.filter(([id]) => home || id !== 'home').map(([id, t]) => '<div class="qtab' + (id === this.hubTab ? ' on' : '') + '" data-ht="' + id + '" role="tab">' + T(id === 'team' && Patron.on(cr) ? 'Écurie' : t) + (id === 'msgs' && n ? ' <i class="nbadge">' + n + '</i>' : '') + '</div>').join('');
    $('hubGo').firstChild.textContent = T(cr.round === 0 && !(cr.wk && cr.wk.done.length) ? 'LANCER LA SAISON' : Weekend.on(cr) ? Weekend.goLabel(cr) : 'COURSE') + ' ';          // R4 : course sprint, course ou duels
    const tab = this.hubTab;
    this.panelHome();
    $('hubCard').innerHTML = tab === 'home' ? this.hubCardHtml() : '';
    if (tab === 'home') $('hubBody').innerHTML = this.hubHomeHtml();
    else if (tab === 'next') $('hubBody').innerHTML = this.hubNextHtml();
    else if (tab === 'cal') $('hubBody').innerHTML = this.hubCalHtml();
    else {
      const subs = tab === 'team' && Patron.on(cr) ? [['contract', 'Ton écurie'], ['team', 'Les écuries'], ['par', 'Série parallèle'], ['sponsor', 'Sponsor']] : HUB_SUB[tab], cur = subs.some((x) => x[0] === this.hubSubTab[tab]) ? this.hubSubTab[tab] : subs[0][0];
      $('hubBody').innerHTML = '<div class="hsubs">' + subs.map(([id, t]) => '<div class="chip' + (id === cur ? ' on' : '') + '" data-hs="' + tab + ':' + id + '" role="button">' + T(t) + (id === 'inbox' && n ? ' <i class="nbadge">' + n + '</i>' : '') + '</div>').join('') + '</div><div id="hubPanel"></div>';
      if (cur === 'car') $('hubPanel').innerHTML = this.hubCarHtml();
      else if (cur === 'contract' && Patron.on(cr)) $('hubPanel').innerHTML = this.bossHub(cr);          // audit 8 (lot G)
      else if (cur === 'contract') $('hubPanel').innerHTML = '<div class="hcols"><div class="hcol">' + (Pilote.on(cr) ? this.pilotCards() : '') + '</div><div class="hcol">' + this.bossMarket(cr) + this.hubContractSide() + '</div></div>';
      else if (cur === 'teams') $('hubPanel').innerHTML = '<div class="hubstand">' + (cr.owner ? '<div class="note">' + T('Ton écurie privée ne court pas pour le titre des constructeurs.') + '</div>' : this.teamRows(Meta.teamStandings(cr), Meta.ptOf(cr), 0, cr) + '<div class="note">' + T('Deux pilotes par écurie : leurs points s\'additionnent. Le titre des constructeurs fait progresser l\'écurie pendant l\'intersaison.') + '</div>') + '</div>';          // audit 8 (lot A3)
      else if (cur === 'table') $('hubPanel').innerHTML = '<div class="hubstand">' + this.standRows(Career.standings(cr), cr, dv) + '<div class="note">' + T('▲ Montée : {a} · ▼ Descente : {b}', { a: dv.promote ? T('{n} premiers', { n: dv.promote }) : T('aucune (division reine)'), b: dv.relegate ? T('{n} derniers', { n: dv.relegate }) : T('aucune') }) + '</div></div>';
      else { const box = $('panel').querySelector('.box'); $('hubPanel').appendChild(box); box.classList.add('inline'); this.panelKind = cur; this.renderPanel(); if (cur === 'inbox') this.syncInboxBadge(); }
    }
  },
  /* retour : d'une page à l'écran principal de la carrière, puis à l'accueil */
  hubBack() { const cr = this.career; if (this.hubTab !== 'home' && !cr.storyKey && !cr.mgr) { this.hubGo('home'); return; } this.hideHub(); this.showTitle(); },
  overHub() { return this.panelOpen || this.storyOpen || this.setupOpen || this.settingsOpen || this.calibOpen; },          // un écran ouvert par-dessus la carrière
  hubGo(tab) { this.hubTab = tab; this.renderHub(); $('hubBody').scrollTop = 0; },
  /* écran principal : un bouton par page, avec ce qu'il y a à y voir */
  hubHomeHtml() {
    const cr = this.career, own = Patron.on(cr), n = Career2.unread(cr), left = cr.contractLeft | 0, due = Career4.pressDue(cr), news = Journal.latest(cr);
    const up = ['engine', 'tires', 'body', 'crew'].filter((k) => cr.up[k] < CFG.eco.maxLevel && this.upPrice(k, cr.up[k]) <= cr.money).length;
    const S = Recit.on(cr) ? HIST_SEASONS[Recit.sync(cr).stage] : null;
    const L = [
      ['car', 'Voiture', up ? T(up > 1 ? '{n} améliorations à ta portée' : '{n} amélioration à ta portée', { n: up }) : T('Réglages et développement')],
      ['cal', 'Calendrier', T('Manche {a}/{b}', { a: Math.min(cr.round + 1, Career.races(cr)), b: Career.races(cr) })],
      ['team', own ? 'Écurie' : 'Contrat', own ? this.bossTodo(cr)[0] || cr.boss.name : left > 0 ? T(left > 1 ? '{n} saisons restantes' : '{n} saison restante', { n: left }) : T('à renouveler en fin de saison')],
      ['stand', 'Classement', cr.round > 0 ? T('{r} au championnat', { r: ord(Career.rankOf(cr, 0)) }) : T('La saison commence')],
      ['msgs', 'Journal', news ? Journal.title(cr, news) : n ? T(n > 1 ? '{n} non lus' : '{n} non lu', { n }) : T('Rien de nouveau')],
      ['pilot', 'Pilote', S ? T(S.t) : T('Forme, objectifs, trophées')]
    ];
    return '<div class="hmenu">' + L.map(([id, t, sub]) => '<div class="hbtn" data-ht="' + id + '" role="button"><b>' + T(t) + (id === 'msgs' && n ? ' <i class="nbadge">' + n + '</i>' : '') + '</b><span>' + escH(sub) + '</span></div>').join('') + '</div>' +
      (due ? '<div class="hpress" data-hx="press" role="button"><b>' + T('Conférence de presse') + '</b><span>' + T('Les journalistes t\'attendent') + '</span></div>' : '');
  },
  /* week-end à part (RDV, 13e-catcareer.js) : son nom, et ce qu'il change */
  rdvTag(v, note) { const r = v.rdv && RDV[v.rdv]; return r ? '<span class="tg rdv ' + r.cls + '"' + (note ? ' title="' + escH(T(r.note)) + '"' : '') + '>' + escH(T(r.name)) + '</span> ' : ''; },
  /* écran principal : la prochaine course, à côté des boutons du bas */
  hubCardHtml() {
    const cr = this.career, v = this.venue || Career.venue(cr), wk = Weekend.on(cr), w = wk ? Weekend.state(cr) : null, P = wk ? Weekend.prog(cr) : [], nx = wk ? Weekend.nextIdx(cr) : -1;
    const fp = P.find((s) => s.i === nx && s.k === 'fp'), rain = v.weather && v.weather.rainP >= 0.1, dc = Pilote.on(cr) && !Patron.on(cr) ? Pilote.dcOf(cr) : null;
    const line = [T('{n} tours', { n: v.laps })].concat(rain ? T('pluie possible {n} %', { n: Math.round(v.weather.rainP * 100) }) : [], dc && dc.goal ? T('Objectif : {g}', { g: Pilote.goalText(dc.goal) }) : []);
    const steps = P.map((s) => '<span class="' + (w.done.includes(s.i) ? 'done' : s.i === nx ? 'cur' : '') + '">' + (w.done.includes(s.i) ? '✓ ' : '') + escH(Weekend.name(s)) + '</span>').join('');
    return trackSvg(v.track, 'trk') + '<div class="hnx"><b>' + escH(T(v.name)) + '</b>' + this.rdvTag(v, true) + '<span>' + escH(line.join(' · ')) + '</span>' + (steps ? '<div class="hsteps">' + steps + '</div>' : '') + '</div>' +
      '<div class="btn alt" data-ht="next" role="button">' + T('Préparer') + '</div>' + (fp || !wk ? '<div class="btn alt" data-hx="' + (fp ? 'wkfp:' + fp.i : 'practice') + '" role="button">' + T('Essais') + '</div>' : '');
  },
  /* le contenu des anciens panneaux peut s'afficher dans un onglet du QG ; on le remet à sa place avant d'ouvrir un vrai panneau */
  panelHome() { const box = document.querySelector('.box.inline'); if (box) { box.classList.remove('inline'); $('panel').appendChild(box); } },
  syncInboxBadge() { if (this.hubOpen && this.career) { const t = document.querySelector('[data-ht="msgs"]'), n = Career2.unread(this.career); if (t) { const i = t.querySelector('.nbadge'); if (n && !i) t.insertAdjacentHTML('beforeend', ' <i class="nbadge">' + n + '</i>'); else if (i) { if (n) i.textContent = n; else i.remove(); } } } },
  hubNextHtml() {
    const cr = this.career, v = this.venue || Career.venue(cr), st = Career.standings(cr), rv = this.cars[cr.rival], me = cr.table[0], myRank = Career.rankOf(cr, 0), dv = CFG.career.divs[cr.div] || CFG.career.divs[0];
    const tg = (t, cls) => '<span class="tg' + (cls ? ' ' + cls : '') + '">' + t + '</span>', pct = (x) => (x >= 1 ? '+' : '−') + Math.round(Math.abs(x - 1) * 100) + ' %';
    let tags = tg(T('{n} tours', { n: v.laps })) + tg('≈ ' + Math.round(v.laps * lapRef(v.track, cr.cat) / 6) / 10 + ' min');
    tags = this.rdvTag(v) + tags;
    if (v.grip < 1) tags += tg(T('adhérence') + ' ' + pct(v.grip), v.tone || ''); if (v.wear !== 1) tags += tg(T('usure') + ' ' + pct(v.wear), v.tone || '');
    if (v.pts > 1) tags += tg(T('points ×{n}', { n: String(v.pts).replace('.', ',') }), 'hot');
    tags += tg(T(PHYS_MODES[cr.phys].name)) + tg(T('piste {n} °C', { n: Math.round(Weather.tTrack) }) + (Weather.windSpd >= 1 ? ' · ' + T('vent {n} m/s', { n: Math.round(Weather.windSpd) }) : ''));
    if (v.weather && v.weather.rainP >= 0.1) tags += tg(T('pluie possible {n} %', { n: Math.round(v.weather.rainP * 100) }), 'cool');
    const S = this.profile.setup, chip = (key, val, cur, t) => '<div class="chip' + (val === cur ? ' on' : '') + '" data-hx="' + key + ':' + val + '" role="button">' + t + '</div>';
    const qualy = Save.ceff(cr, 'qualy'), aid = (k) => { const SS = SETTINGS.find((s) => s.key === k); return '<div class="srow"><div class="sl"><b>' + T(SS.label) + '</b></div><div class="qchips">' + chip('aid-' + k, -1, cr.aids[k], T('Comme dans Réglages')) + SS.opts.map((o, i) => chip('aid-' + k, i, cr.aids[k], T(o))).join('') + '</div></div>'; };
    let L = '<div class="hcard"><div class="hvenue">' + trackSvg(v.track, 'trk') + '<div><div class="qpname">' + escH(T(v.name)) + '</div><div class="qpsub">' + escH(T(TRACKS[v.track].name) + ' · ' + Math.round(TRACKS[v.track].len / 10) / 100 + ' km') + '</div></div></div><div class="tags">' + tags + '</div>' +
      (v.note ? '<div class="note">' + escH(T(v.note)) + '</div>' : '') + '<div class="note">' + (Weekend.on(cr) && cr.wk && cr.wk.grid && cr.wk.r === cr.round && cr.wk.s === cr.season ? T('Départ : {n} (grille du week-end)', { n: ord(this.player.rank) }) : cr.round === 0 ? T('Départ : tirage au sort') : T('Départ : classement du championnat ({n})', { n: ord(myRank) })) + '</div></div>';
    if (cr.ez && cr.season === 1 && cr.round === 0) L = '<div class="hcard hwelcome"><h3>' + T('TA PREMIÈRE COURSE') + '</h3><div class="note">' + T('Pour bien commencer : fais quelques tours en essais libres pour découvrir le circuit, puis lance la course. Les réglages, les gommes et les contrats peuvent attendre.') + '</div></div>' + L;
    const fuelRow = Phys.fuel || cr.phys ? '<div class="wkstep"><b></b><div><span></span><small>' + T('Carburant au départ') + '</small></div><div class="qchips">' + [4, 6, 8, 10].map((f) => chip('fuel', f, S.fuel, f * 10 + ' %')).join('') + '</div></div>' : '';
    const prep = '<div class="wkstep"><b>·</b><div><span>' + T('Réglages de la voiture') + '</span><small>' + T('Aéro, pressions, rapports… pour ce circuit.') + '</small></div><div class="chip" data-hx="setup" role="button">' + T('Ouvrir ▸') + '</div></div>' +
      '<div class="wkstep"><b>·</b><div><span>' + T('Stratégie') + '</span><small>' + T('Gommes au départ') + '</small></div><div class="qchips">' + Tyres.list(catDisc(cr)).map((i) => chip('comp', i, Tyres.fold(S.comp, catDisc(cr)), T(Tyres.info(i, catDisc(cr)).name))).join('') + '</div></div>' + fuelRow;
    if (Weekend.on(cr)) L += this.wkCardHtml().replace(/<\/div>$/, prep + '</div>');          // R4 : programme du week-end au format de la série
    else L += '<div class="hcard"><h3>' + T('LE WEEK-END') + '</h3>' +
      '<div class="wkstep"><b>1</b><div><span>' + T('Essais libres') + '</span><small>' + T('Facultatif : 5 tours seul en piste pour apprendre le circuit.') + '</small></div><div class="chip" data-hx="practice" role="button">' + T('Rouler ▸') + '</div></div>' + prep +
      '<div class="wkstep"><b>2</b><div><span>' + T('Qualifications') + '</span><small>' + T(qualy ? 'Un tour lancé avant la course : il fixe ta place sur la grille.' : 'Pas de qualifications avec tes règles : grille selon le championnat.') + '</small></div></div>' +
      '<div class="wkstep"><b>3</b><div><span>' + T('Course') + '</span><small>' + T('{n} tours', { n: v.laps }) + '</small></div></div></div>';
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
    }).join('') + '</div><div class="note">' + T(cr.owner || Patron.on(cr) ? 'Propriétaire : tu achètes et entretiens tes voitures.' : 'Sous contrat : ton écurie te fournit les voitures débloquées ; les améliorations restent à ta charge.') + '</div></div>';
    if (Career4.canDeleg(cr)) h += '<div class="hcard"><h3>' + T('GESTION') + '</h3><div class="qchips"><div class="chip' + (cr.deleg ? ' on' : '') + '" data-hx="deleg:1" role="button">' + T('L\'écurie s\'en occupe') + '</div><div class="chip' + (cr.deleg ? '' : ' on') + '" data-hx="deleg:0" role="button">' + T('Je décide de tout') + '</div></div><div class="note">' +
      T(cr.deleg ? 'Ton écurie choisit les études, les pièces, la préparation physique et le sponsor si tu n\'en as pas signé. Ton argent reste à toi : les améliorations ci-dessous sont ton choix.' : 'Tu lances toi-même les études et les pièces, et tu choisis ton sponsor.') + '</div></div>';
    const lv = ['engine', 'tires', 'body', 'crew'].map((k) => '<div class="row2"><span>' + T({ engine: 'Moteur', tires: 'Pneus et tenue de route', body: 'Carrosserie', crew: 'Équipe aux stands' }[k]) + '</span><em>' + T('niv. {n}/{m}', { n: cr.up[k], m: E.maxLevel }) + '</em></div>').join('');
    h += '<div class="hcard"><h3>' + T('AMÉLIORATIONS DE CETTE VOITURE') + '</h3>' + lv + '<div class="qchips" style="margin-top:10px"><div class="chip on" data-hx="garage" role="button">' + T('Améliorer ▸') + '</div><div class="chip" data-hx="setup" role="button">' + T('Réglages ▸') + '</div><div class="chip" data-hx="paint" role="button">' + T('Livrée ▸') + '</div></div></div>';
    return '<div class="hcols"><div class="hcol">' + h + '</div><div class="hcol"><div class="hcard hcarart">' + carArt(this) + '</div></div></div>';
  },
  hubAct(a, el) {
    const cr = this.career, [k, v] = a.split(/:(.*)/), S = this.profile.setup;
    if (k === 'practice') { this.startPractice(); return; }
    if (k === 'wkfp') { Weekend.state(cr).done.push(+v); this.persist(); this.startPractice(); return; }          // R4 : essais libres du week-end
    if (k === 'wksim') { this.wkSim(+v); return; }
    if (k === 'setup' && Weekend.on(cr) && Weekend.state(cr).parc) { this.toast(T('Parc fermé : réglages bloqués jusqu\'à la course'), 2200); return; }
    if (k === 'setup') { this.showSetup(); return; }
    if (k === 'garage') { this.hideHub(); this.showGarage(); return; }
    if (k === 'paint') { this.openPanel('paint', () => this.renderHub()); return; }
    if (k === 'deleg') { cr.deleg = +v ? 1 : 0; Career4.manage(cr); }
    else if (k === 'comp') S.comp = +v; else if (k === 'fuel') S.fuel = +v; else if (k === 'cam') { Save.opt.cam = +v; ChaseCam.mode = +v; }
    else if (k.startsWith('aid-')) cr.aids[k.slice(4)] = +v;
    else if (k === 'model') { if (CatCareer.selectModel(cr, v)) { this.applyUpgrades(this.player); this.toast(T('Voiture : {m}', { m: T(CARMODEL[v].name) }), 1600); } }
    else if (k === 'buy') { if (CatCareer.buyModel(cr, v)) { this.applyUpgrades(this.player); this.toast(T('Achat : {m}', { m: T(CARMODEL[v].name) }), 1800); } else this.toast(T('Pas assez d\'argent'), 1600); }
    this.applyOptions(); this.applyUpgrades(this.player); this.persist(); this.renderHub();
  },
  /* ---------- essais libres : 5 tours seul en piste, sans classement ni argent ---------- */
  startPractice() {
    this.hideHub(); this.practice = true; this.startRace(this.raceSeed());
    for (const c of this.cars) if (c !== this.player) { c.gone = true; c.out = true; c.absent = true; c.group.visible = false; }
    this.fieldN = 1; this.updateRanking(); const R = this.race; R.laps = 5; R.stages = []; R.state = 'grid'; R.t = 0;
  },
  endPractice() { this.practice = false; this.setPause(false); $('results').classList.remove('on'); this.enterHub(); }
});

/* ---------- branchements ---------- */
{
  const G = Game;
  G.resPractice = function () {          // R9 : appelé par Game.drawResults
    const r = this.report; if (!r || !r.practice) return;
    $('resTitle').textContent = T('ESSAIS LIBRES'); $('resSub').textContent = isFinite(r.best) ? T('Meilleur tour : {t}', { t: fmtTime(r.best) }) : T('Pas de tour complet');
    $('againTxt').textContent = T('ROULER ENCORE'); $('btnGarage').textContent = T('RETOUR AU QG');
    const rg = $('resGains'), h = '<h3>' + T('ESSAIS LIBRES') + '</h3><div class="note">' + T('Ni points ni argent : seulement des repères pour la course.') + '</div>' + (r.dev ? '<div class="note">' + T('Programme d\'essais : +{n} points de développement pour ton écurie', { n: r.dev }) + '</div>' : ''); if (rg._h !== h) { rg._h = h; rg.innerHTML = h; }
  };
  G.backPractice = function () { if (!this.practice) return false; this.endPractice(); return true; };          // R9 : appelé par Game.resultsBack
  G.againPractice = function () { if (!this.practice) return false; $('results').classList.remove('on'); this.startPractice(); return true; };          // R9 : appelé par Game.onAgain
  const rp = G.retirePlayer; G.retirePlayer = function () { if (this.practice) { this.endPractice(); return; } rp.call(this); };
  const eh = G.enterHub; G.enterHub = function () { this.practice = false; return eh.call(this); };
  const hh = G.hideHub; G.hideHub = function () { this.panelHome(); return hh.call(this); };
  const op = G.openPanel; G.openPanel = function (kind, then) { this.panelHome(); return op.call(this, kind, then); };
}

/* QG : on garde ouvert ou fermé le bloc « Pour cette course » d'un affichage à l'autre */
document.addEventListener('toggle', (e) => { const d = e.target; if (d && d.classList && d.classList.contains('hfold')) Game.hubFold = d.open; }, true);

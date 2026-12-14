'use strict';
/* =====================================================================
   9o. CARRIÈRE, 2e ÉPOQUE (OVALIA 3 · lot 10) — interface et branchements : onglets du QG (Technique,
   Série parallèle, Forme et relève, Réseau, Mercato, Vitrine), conférences de presse, publications,
   rôle Manager (nouvelle carrière ou après la retraite) et course regardée en accéléré ou simulée.
   ===================================================================== */
const SOC_FANS = ['@ovalia_fan', '@drapeau_damier', '@pitlane_lou', '@vroom_mila', '@tribune_nord', '@fan2course'];

Object.assign(Game, {
  mgrSpd: 1,
  mgrDrv() { const c = this.career; return this.mode === 'career' && c && c.started && c.mgr && !this.special ? c.mgr.drv : null; },
  mgrRace() { return !!(this.mgrDrv() && this.race && this.race.state !== 'menu' && !this.practice && !(this._resEl || ($('results') && (this._resEl = $('results')))).classList.contains('on')); },
  c4Trophies() { const meta = this.root.meta; for (const a of Ach.check(meta, {})) { this.toast(T('Trophée : {n}', { n: T(a.name) }), 3600); this.cashPop('🏆 ' + T(a.name)); } },
  c4Params() {
    const cr = this.career, rv = cr.drivers[cr.rival];
    return { k: T((CAT[cr.cat] || CAT.stock).name), team: cr.owner ? cr.owner.name : TEAMS[cr.team].name, rv: rv ? rv.name : T('ton rival'), n: this.mgrDrv() ? this.mgrDrv().name : Career2.nameOf(cr) };
  },

  /* ---------- cartes de l'onglet Prochaine course ---------- */
  c4NextCards() {
    const cr = this.career, chip = (a, t, on) => '<div class="chip' + (on ? ' on' : '') + '" data-hx="' + a + '" role="button">' + t + '</div>'; let h = '';
    if (cr.mgr) {
      const d = cr.mgr.drv;
      h += '<div class="hcard"><h3>' + T('MANAGER · TON PILOTE') + '</h3><div><b>' + escH(d.name) + '</b> · ' + T('{a} ans', { a: d.age }) + ' · ' + T('niveau {n}/100', { n: Math.round(d.skill * 100) }) + ' · ' + T(TRAITS[d.trait].name) + '</div>' +
        '<div class="note">' + T('Salaire : {m} par course. En course, regarde en accéléré ou simule jusqu\'à l\'arrivée.', { m: fmtMoney(Career4.drvWage(cr, d)) }) + '</div>' +
        '<div class="qchips">' + MGR_STRAT.map((s, i) => chip('mstrat:' + i, T(s.name), cr.mgr.strat === i)).join('') + '</div><div class="note">' + T(MGR_STRAT[cr.mgr.strat].hint) + '</div></div>';
    }
    const w = Career4.pressDue(cr);
    if (w) h += '<div class="hcard"><h3>' + T('CONFÉRENCE DE PRESSE') + '</h3><div class="note">' + T({ open: 'Les journalistes t\'attendent pour l\'ouverture de la saison.', mid: 'Mi-saison : les journalistes veulent ton avis.', final: 'Avant la dernière manche, toute la presse est là.' }[w]) + ' ' + T('Sécher la conférence coûte un peu de réputation.') + '</div><div class="qchips">' + chip('press', T('Y aller ▸'), true) + '</div></div>';
    if (Career4.canPost(cr)) h += '<div class="hcard"><h3>' + T('RÉSEAU SOCIAL') + '</h3><div class="note">' + T('Une publication par manche : plus de fans, parfois des effets de bord.') + '</div><div class="qchips">' + POSTS.map((p, i) => chip('post:' + i, T(p.name))).join('') + '</div></div>';
    if (cr.par && cr.par.season === cr.season && !cr.par.done) {
      const k = CAT[cr.par.cat];
      h += '<div class="hcard"><h3>' + T('SÉRIE PARALLÈLE · {k}', { k: T(k.name).toUpperCase() }) + '</h3><div class="note">' + T('Manche {a} sur {b}. Une manche au plus entre deux courses du championnat.', { a: cr.par.s.r + 1, b: Career4.PAR_N }) + '</div>' +
        (Career4.parReady(cr) ? '<div class="qchips">' + chip('par', T('Courir ▸'), true) + '</div>' : '<div class="note">' + T('Prochaine manche après ta course de championnat.') + '</div>') + '</div>';
    }
    if (cr.rumors.length) h += '<div class="hcard"><h3>' + T('RUMEURS DU MERCATO') + '</h3>' + cr.rumors.map((r) => '<div class="note">' + T('{d} courtisé par {t}', { d: escH(r.d), t: escH(TEAMS[r.to].name) }) + '</div>').join('') + '</div>';
    return h;
  },

  /* ---------- sous-onglets ---------- */
  c4TechHtml() {
    const cr = this.career, k = CAT[cr.cat], cap = Career4.techCap(cr), sp = Career4.spent(cr), own = Career4.owned(cr);
    const nodeH = (id) => {
      const n = Career4.node(cr, id), st = Career4.techState(cr, id), cost = Career4.techCost(cr, n);
      const pil = Pilote.on(cr), tail = st === 'own' ? '✓' : st === 'lock' ? ICON.lock : pil ? T('{n} pts', { n: cost }) : fmtMoney(cost);          // R5 : points de développement
      const why = st === 'cap' ? T('plafond de la saison') : st === 'cash' ? T(pil ? 'pas assez de points de développement' : 'pas assez d\'argent') : '';
      return '<div class="tnode ' + st + '"' + (st === 'ok' ? ' data-hx="tech:' + id + '" role="button"' : '') + '><b>' + escH(T(n.name)) + '</b><small>' + escH(T(n.hint)) + (why ? ' · ' + why : '') + '</small><em>' + tail + '</em></div>';
    };
    let h = '<div class="hcard"><h3>' + T('ARBRE TECHNOLOGIQUE · {k}', { k: T(k.name).toUpperCase() }) + '</h3><div class="note">' + (Pilote.on(cr) ? T('Ton écurie développe la voiture avec tes points de développement (essais libres) : {p} disponibles. Plafond de la saison : {a} sur {b}.', { p: Pilote.dcOf(cr).dev.pts, a: sp, b: cap }) : T('Chaque catégorie a son arbre. Budget technique plafonné : {a} sur {b} dépensés cette saison.', { a: fmtMoney(sp), b: fmtMoney(cap) })) + '</div><div class="bar2"><i style="width:' + Math.round(100 * Math.min(1, sp / cap)) + '%"></i></div>' +
      '<div class="note">' + T('{n} pièces sur {m}', { n: own.length, m: TECH.length }) + '</div><div class="techg">';
    for (let b = 0; b < 4; b++) h += '<div class="tcol"><h4>' + T(TECH_BR[b]) + '</h4>' + TECH.filter((n) => n.br === b).map((n) => nodeH(n.id)).join('') + '</div>';
    return h + '</div><h4 class="tsig">' + T(TECH_BR[4]) + '</h4>' + nodeH('sig') + '</div>';
  },
  c4ParHtml() {
    const cr = this.career, p = cr.par, chip = (a, t, on) => '<div class="chip' + (on ? ' on' : '') + '" data-hx="' + a + '" role="button">' + t + '</div>';
    let h = '<div class="hcard"><h3>' + T('SÉRIE PARALLÈLE') + '</h3><div class="note">' + T('Cours aussi dans une 2e catégorie pendant la saison : {n} manches, avec des primes au classement final. Il faut la licence de la catégorie.', { n: Career4.PAR_N }) + '</div>';
    if (p && p.season === cr.season) {
      const k = CAT[p.cat], pts = Object.keys(p.s.pts).map((id) => ({ id: +id, p: p.s.pts[id] })).sort((a, b) => b.p - a.p).slice(0, 8);
      h += '<div><b>' + escH(T(k.name)) + '</b> · ' + (p.done ? T('terminée : {r}', { r: ord(p.res) }) : T('manche {a}/{b}', { a: p.s.r + 1, b: Career4.PAR_N })) + '</div>';
      if (pts.length) h += '<div class="hubstand">' + pts.map((r, i) => '<div class="st' + (r.id === 0 ? ' me' : '') + '"><b>' + (i + 1) + '</b><span>' + escH(r.id === 0 ? Career2.nameOf(cr) : LIVERIES[(r.id - 1) % LIVERIES.length][3]) + '</span><em>' + r.p + '</em></div>').join('') + '</div>';
      if (Career4.parReady(cr)) h += '<div class="qchips">' + chip('par', T('Courir la manche ▸'), true) + '</div>';
    } else if (Career4.parOpen(cr)) {
      const L = Career4.parChoices(cr, this.root.meta);
      h += L.length ? '<div class="qchips">' + L.map((k) => chip('parjoin:' + k.id, T(k.name))).join('') + '</div>' : '<div class="note">' + T('Aucune catégorie accessible : passe des licences à l\'école ou débloque d\'autres catégories.') + '</div>';
    } else h += '<div class="note">' + T('Trop tard pour cette saison : il faut au moins {n} manches restantes.', { n: Career4.PAR_N }) + '</div>';
    if (cr.parHist.length) h += '<h4>' + T('PALMARÈS DES SÉRIES') + '</h4>' + cr.parHist.map((q) => '<div class="note">S' + q.s + ' · ' + escH(T(CAT[q.cat].name)) + ' · ' + (q.rank ? ord(q.rank) : T('abandonnée')) + '</div>').join('');
    return h + '</div>';
  },
  c4FormHtml() {
    const cr = this.career, chip = (a, t, on) => '<div class="chip' + (on ? ' on' : '') + '" data-hx="' + a + '" role="button">' + t + '</div>'; let h = '';
    if (!cr.mgr) {
      const f = Math.round(cr.fit), tc = Career4.trainCost(cr);
      h += '<div class="hcard"><h3>' + T('FORME PHYSIQUE') + '</h3><div>' + T('{a} ans · forme {f} %', { a: cr.age, f }) + '</div><div class="bar2' + (f < 75 ? ' warn' : '') + '"><i style="width:' + f + '%"></i></div>' +
        '<div class="note">' + T('Après 32 ans, la forme baisse chaque saison : accélération et adhérence un peu moins bonnes. La préparation physique en rend une partie.') + '</div>' +
        '<div class="qchips">' + (cr.trained === cr.season ? '<span class="tg">' + T('Préparation faite cette saison') + '</span>' : chip('train', T('Préparation physique · {m}', { m: fmtMoney(tc) }), true)) + '</div></div>';
      if (Career2.canRetire(cr)) {
        const ask = this._c4Ask;
        h += '<div class="hcard"><h3>' + T('LA RELÈVE') + '</h3><div class="note">' + T('Ton pilote entre au Hall of Fame et la carrière continue : même écurie, même argent, mêmes voitures.') + '</div>' +
          '<div class="srow"><div class="sl"><b>' + T('Nom du jeune pilote') + '</b><small>' + T('Laisse vide pour un nom tiré au sort') + '</small></div><input id="c4Name" class="qinput" maxlength="20" autocomplete="off"></div>' +
          '<div class="qchips">' + chip('relay', T(ask === 'relay' ? 'Confirmer : passer le relais' : 'Passer le relais'), ask === 'relay') + (Pilote.on(cr) ? '' : chip('tomgr', T(ask === 'tomgr' ? 'Confirmer : devenir manager' : 'Devenir manager'), ask === 'tomgr')) + '</div>' +
          '<div class="note">' + T('Pour raccrocher pour de bon : onglet Pilote, puis Retraite.') + '</div></div>';
      }
    } else {
      const d = cr.mgr.drv;
      h += '<div class="hcard"><h3>' + T('TON PILOTE') + '</h3><div><b>' + escH(d.name) + '</b> · ' + T('{a} ans', { a: d.age }) + ' · ' + T(TRAITS[d.trait].name) + '</div><div class="bar2"><i style="width:' + Math.round(d.skill * 100) + '%"></i></div>' +
        '<div class="note">' + T('Niveau {n}/100 · potentiel {p}/100 · {w} victoires, {t} titres', { n: Math.round(d.skill * 100), p: Math.round(d.pot * 100), w: d.wins, t: d.titles }) + '</div></div>';
      if (cr.mgr.cand.length) h += '<div class="hcard"><h3>' + T('RECRUTEMENT') + '</h3><div class="note">' + T('Change de pilote avant la première manche de la saison.') + '</div>' + cr.mgr.cand.map((c, i) => '<div class="wkstep"><b>' + Math.round(c.skill * 100) + '</b><div><span>' + escH(c.name) + '</span><small>' + T('{a} ans · potentiel {p}/100 · {t} · salaire {m}', { a: c.age, p: Math.round(c.pot * 100), t: T(TRAITS[c.trait].name), m: fmtMoney(Career4.drvWage(cr, c)) }) + '</small></div>' + (cr.round === 0 ? chip('hire:' + i, T('Engager')) : '') + '</div>').join('') + '</div>';
    }
    if (cr.dyn.length) h += '<div class="hcard"><h3>' + T('DYNASTIE') + '</h3>' + cr.dyn.map((d) => '<div class="wkstep"><b>' + d.gen + '</b><div><span>' + escH(d.name) + '</span><small>' + T('Saisons {a} à {b} · {t} titres · {w} victoires', { a: d.from, b: d.to, t: d.titles, w: d.wins }) + '</small></div></div>').join('') + '</div>';
    return h || '<div class="hcard"><div class="note">' + T('Rien à signaler.') + '</div></div>';
  },
  c4SocialHtml() {
    const cr = this.career, P = this.c4Params(), you = '@' + String(P.n).replace(/\s+/g, '').toLowerCase();
    const who = (f, i) => ({ fan: SOC_FANS[(f.s * 7 + f.r * 3 + i) % SOC_FANS.length], press: '@PaddockInfo', rival: '@' + String(f.p.rv || 'rival').replace(/\s+/g, '').toLowerCase(), team: '@' + String(P.team).replace(/\s+/g, ''), you })[f.w];
    let h = '<div class="hcard"><h3>' + T('RÉSEAU SOCIAL') + '</h3>' + (Career4.canPost(cr) ? '<div class="qchips">' + POSTS.map((p, i) => '<div class="chip" data-hx="post:' + i + '" role="button">' + T(p.name) + '</div>').join('') + '</div>' : '<div class="note">' + T('Prochaine publication après ta prochaine course.') + '</div>') + '</div>';
    h += '<div class="feed">' + (cr.feed.length ? cr.feed.map((f, i) => '<div class="post ' + f.w + '"><div class="ph"><b>' + escH(who(f, i)) + '</b><small>S' + f.s + ' · M' + (f.r + 1) + '</small></div><div class="pt">' + escH(T(f.t, f.p)) + '</div><div class="pl">♥ ' + fmtInt(f.l) + '</div></div>').join('') : '<div class="note">' + T('Le fil se remplit après ta première course.') + '</div>') + '</div>';
    return h;
  },
  c4MercatoHtml() {
    const cr = this.career; let h = '<div class="hcard"><h3>' + T('MERCATO') + '</h3><div class="note">' + T('En fin de saison, les meilleurs pilotes des petites écuries partent vers les grosses. Les rumeurs tombent à mi-saison.') + '</div>';
    if (cr.rumors.length) h += '<h4>' + T('RUMEURS') + '</h4>' + cr.rumors.map((r) => '<div class="note">' + T('{d} courtisé par {t}', { d: escH(r.d), t: escH(TEAMS[r.to].name) }) + '</div>').join('');
    if (!cr.mercato.length) return h + '<div class="note">' + T('Aucun transfert pour l\'instant.') + '</div></div>';
    let s = -1;
    for (const m of cr.mercato) { if (m.s !== s) { s = m.s; h += '<h4>' + T('FIN DE SAISON {s}', { s }) + '</h4>'; } h += '<div class="mrow"><b>' + escH(m.d) + '</b><span style="color:' + TEAMS[m.from].col + '">' + escH(TEAMS[m.from].name) + '</span>→<span style="color:' + TEAMS[m.to].col + '">' + escH(TEAMS[m.to].name) + '</span></div>'; }
    return h + '</div>';
  },
  /* ---------- vitrine des trophées ---------- */
  vitrineHtml() {
    const m = this.root.meta, cr = this.mode === 'career' && this.career && this.career.started ? this.career : null, got = ACH.filter((a) => m.ach[a.id]);
    const pts = got.reduce((s, a) => s + [0, 1, 3, 6, 12][achMeta(a.id)[1]], 0), max = ACH.reduce((s, a) => s + [0, 1, 3, 6, 12][achMeta(a.id)[1]], 0);
    const cup = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.9V18h3v3H8v-3h3v-3.1A5 5 0 0 1 8.3 12H8a4 4 0 0 1-4-4V5h3V3zm0 4H6v1a2 2 0 0 0 1 1.7V7zm10 0v2.7A2 2 0 0 0 18 8V7h-1z"/></svg>';
    let h = '<div class="vit"><div class="vhead"><div><b>' + got.length + '</b> / ' + ACH.length + '<small>' + T('trophées') + '</small></div><div><b>' + pts + '</b> / ' + max + '<small>' + T('points de prestige') + '</small></div></div><div class="bar2"><i style="width:' + Math.round(100 * pts / max) + '%"></i></div>';
    if (cr) {
      const titles = cr.hist.filter((q) => q.rank === 1).map((q) => ({ t: T(CFG.career.divs[q.div].name), s: q.season, k: 3 })).concat(cr.parHist.filter((q) => q.rank === 1).map((q) => ({ t: T('Série {k}', { k: T(CAT[q.cat].name) }), s: q.s, k: 2 })));
      h += '<h3 class="vfam">' + T('TITRES DE CETTE CARRIÈRE') + '</h3><div class="shelf">' + (titles.length ? titles.map((q) => '<div class="tro t' + q.k + '"><i>' + cup + '</i><b>' + escH(q.t) + '</b><small>' + T('Saison {s}', { s: q.s }) + '</small></div>').join('') : '<div class="note">' + T('Ta première coupe t\'attend au bout d\'une saison.') + '</div>') + '</div>';
    }
    for (const [fid, fname] of ACH_FAM) {
      const L = ACH.filter((a) => achMeta(a.id)[0] === fid); if (!L.length) continue;
      h += '<h3 class="vfam">' + T(fname).toUpperCase() + ' <small>' + L.filter((a) => m.ach[a.id]).length + ' / ' + L.length + '</small></h3><div class="shelf">' +
        L.map((a) => { const ok = !!m.ach[a.id], t = achMeta(a.id)[1]; return '<div class="tro t' + t + (ok ? '' : ' lock') + '" title="' + escH(T(a.desc)) + '"><i>' + cup + '</i><b>' + escH(T(a.name)) + '</b><small>' + escH(T(a.desc)) + '</small></div>'; }).join('') + '</div>';
    }
    return h + '</div>';
  },

  /* ---------- conférence de presse (fenêtre du récit) ---------- */
  showPress(w) {
    const cr = this.career, Q = Career4.pressQs(w), P = this.c4Params(); let i = 0; const sum = { rep: 0, sat: 0, fans: 0, heat: 0 };
    const step = () => {
      if (i >= Q.length) {
        Career4.pressDone(cr, w); this.storyOpen = false; $('story').classList.remove('on');
        const parts = []; if (sum.rep) parts.push(T('Réputation {v}', { v: (sum.rep > 0 ? '+' : '') + sum.rep })); if (sum.fans) parts.push(T('Fans +{v} %', { v: Math.round(sum.fans * 100) })); if (sum.sat) parts.push(T('Écurie {v}', { v: (sum.sat > 0 ? '+' : '') + sum.sat }));
        if (parts.length) this.toast(parts.join(' · '), 2600);
        this.persist(); this.c4Trophies(); if (this.hubOpen) this.renderHub(); return;
      }
      const q = Q[i];
      $('stTitle').textContent = T('CONFÉRENCE DE PRESSE') + ' · ' + (i + 1) + '/' + Q.length; $('stText').textContent = T(q.q, P);
      $('stBtns').innerHTML = q.a.map((t, j) => '<div class="btn alt iv" data-ch="' + j + '" role="button"><small>' + T(PRESS_TONE[j]) + '</small>' + escH(T(t, P)) + '</div>').join('');
      $('stBtns').onpointerdown = (e) => {
        const c = e.target.closest ? e.target.closest('[data-ch]') : null; if (!c) return; e.preventDefault();
        const fx = Career4.pressAnswer(cr, q, +c.dataset.ch); for (const k in sum) sum[k] += fx[k] || 0; i++; step();
      };
    };
    this.storyOpen = true; $('story').classList.add('on'); step();
  },
  /* série parallèle : son classement est rangé dans la carrière (comme la coupe d'intersaison) */
  parSwap(on) {
    const meta = this.root.meta, cr = this.root.career, d = this.careerSide && this.careerSide.disc; if (!d || !cr || !cr.par) return;
    meta.cups = meta.cups || {};
    if (on) { this._parBak = meta.cups[d] || null; meta.cups[d] = cr.par.s; }
    else { cr.par.s = meta.cups[d] || { r: 0, pts: {}, best: 0 }; if (this._parBak) meta.cups[d] = this._parBak; else delete meta.cups[d]; this._parBak = null; }
  },
  /* course du manager : arrêt aux stands décidé comme pour les autres pilotes */
  mgrPit() {
    const p = this.player, R = this.race; if (!p.ai || p.pit || R.state !== 'green' || p.out || p.finished) return;
    let w = false; this.player = null; try { w = this.aiWantsPit(p); } catch (e) { w = false; } this.player = p;
    if (!w) return; const PT = CFG.pit, ss = Track.sSigned(p.pj.s);
    if (ss >= PT.takeS && ss < PT.takeS + 70) this.startPit(p, ss);
  },
  mgrTune(car) {          // le pilote engagé et la consigne du manager
    const cr = this.career, d = cr.mgr.drv, s = cr.mgr.strat, ai = car.ai; if (!ai) return;
    ai.skill = clamp(d.skill + [0.04, 0, -0.03][s], 0.05, 1); ai.aggr = clamp(d.aggr + TRAITS[d.trait].aggr + [0.25, 0, -0.2][s], 0.05, 1); ai.trait = d.trait; ai.strat = s === 2 ? 'save' : 'std';
  },
  renderMgrBar() {
    const b = $('mgrBar'); if (!b || !this.career || !this.career.mgr) return;
    const s = this.career.mgr.strat, k = this.mgrSpd, c = (a, t, on) => '<div class="chip' + (on ? ' on' : '') + '" data-mg="' + a + '" role="button">' + t + '</div>';
    b.innerHTML = '<b>' + T('MANAGER') + '</b><span id="mgrInfo"></span><div class="qchips">' + c('spd:1', '×1', k === 1) + c('spd:2', '×2', k === 2) + c('spd:4', '×4', k === 4) + c('spd:99', T('Simuler ⏩'), k === 99) + '</div><div class="qchips">' + MGR_STRAT.map((m, i) => c('st:' + i, T(m.name), s === i)).join('') + '</div>';
  }
});

/* ---------- branchements ---------- */
{
  const G = Game;
  HUB_SUB.team = [['team', 'Écurie'], ['tech', 'Technique'], ['par', 'Série parallèle'], ['xcat', 'Autres catégories'], ['mgmt', 'Développement'], ['sponsor', 'Sponsor']];
  HUB_SUB.pilot = [['driver', 'Pilote'], ['form', 'Forme et relève'], ['school', 'École'], ['goals', 'Objectifs'], ['trophies', 'Vitrine'], ['hall', 'Hall of Fame']];
  HUB_SUB.msgs = [['inbox', 'Messages'], ['social', 'Réseau'], ['journal', 'Journal']];
  HUB_SUB.stand = [['table', 'Championnat'], ['drivers', 'Pilotes'], ['mercato', 'Mercato'], ['legacy', 'Palmarès']];
  const MINE = { team: ['tech', 'par'], pilot: ['form', 'trophies'], msgs: ['social'], stand: ['mercato'] };

  /* le jeu : pilote engagé au volant (mode manager), nom affiché, barre du manager */
  const ini = G.init; G.init = function () {
    const ok = ini.apply(this, arguments); if (!this.player) return ok;
    const pc = this.playerCtrl, self = this;
    this.playerCtrl = (car, dt) => {
      if (!self.mgrDrv()) return pc(car, dt);
      if (!car.ai) { AI.make(car, self.rng, car.pj.lat, false); self.mgrTune(car); }
      return AI.control(car, dt, self);
    };
    this.player.ctrl = this.playerCtrl;
    const dn = Object.getOwnPropertyDescriptor(this.player, 'name'), dt = Object.getOwnPropertyDescriptor(this.player, 'tag');
    if (dn && dn.get) Object.defineProperty(this.player, 'name', { get: () => (self.mgrDrv() ? self.mgrDrv().name : dn.get()), configurable: true });
    if (dt && dt.get) Object.defineProperty(this.player, 'tag', { get: () => (self.mgrDrv() ? self.mgrDrv().name.split(' ').pop().slice(0, 3).toUpperCase() : dt.get()), configurable: true });
    const bar = document.createElement('div'); bar.id = 'mgrBar'; document.body.appendChild(bar);
    bar.addEventListener('pointerdown', (e) => {
      const c = e.target.closest ? e.target.closest('[data-mg]') : null; if (!c || !self.career || !self.career.mgr) return; e.preventDefault();
      const [k, v] = c.dataset.mg.split(':');
      if (k === 'spd') self.mgrSpd = +v; else { self.career.mgr.strat = +v; self.mgrTune(self.player); self.applyUpgrades(self.player); self.persist(); }
      self.renderMgrBar();
    });
    return ok;
  };
  const up = G.update; G.update = function (dt) {
    const mg = this.mgrRace();
    if (mg !== !!this._mgrOn) { this._mgrOn = mg; document.body.classList.toggle('mgrrace', mg); if (mg) this.renderMgrBar(); else this.mgrSpd = 1; }
    if (!mg) return up.call(this, dt);
    const p = this.player; p.manual = false;
    if (p.ai && this.race.state === 'green') this.mgrPit();
    this._mgrT = (this._mgrT || 0) - dt;
    if (this._mgrT <= 0) { this._mgrT = 0.4; const el = $('mgrInfo'), R = this.race; if (el) el.textContent = this.mgrDrv().name + ' · P' + (p.rank || '–') + ' · ' + T('tour {a}/{b}', { a: Math.min(p.lapNo, R.laps), b: R.laps }); }
    if (this.mgrSpd === 99) {                          // simulation : autant de pas que possible pendant ~24 ms, sans affichage intermédiaire
      const t0 = performance.now(); let n = 0;
      do { up.call(this, 0.05); n++; } while (n < 600 && performance.now() - t0 < 24 && this.mgrRace());
      return;
    }
    for (let i = 0; i < this.mgrSpd; i++) up.call(this, dt);
  };
  /* le mini-jeu des mécanos n'a pas de sens quand on ne pilote pas */
  const pgs = PitGame.start; PitGame.start = function (g) { if (g && g.mgrRace && g.mgrRace()) return; return pgs.call(this, g); };

  /* voiture du joueur : arbre technologique, forme physique, consigne du manager */
  const au = G.applyUpgrades; G.applyUpgrades = function (car) {
    au.call(this, car);
    const cr = this.mode === 'career' && !this.special ? this.career : null; if (!cr || !cr.started || car !== this.player || !cr.tech) return;
    const f = Career4.techFx(cr), P = car.P;
    P.vMax *= 1 + f.vMax; P.accel *= 1 + f.accel; P.grip *= 1 + f.grip; P.brake *= 1 + f.brake; P.wear *= 1 + f.wear; P.armor *= 1 + f.armor;
    P.draftK = (P.draftK || 1) * (1 + f.draftK); P.pitK = (P.pitK || 1) * (1 + f.pitK); P.fuelK = (P.fuelK || 1) * (1 + f.fuelK);
    if (!cr.mgr) { const m = Career4.fitMalus(cr); P.accel *= 1 - 0.05 * m; P.grip *= 1 - 0.03 * m; } else P.wear *= [1.12, 1, 0.88][cr.mgr.strat];
  };

  /* trophées : la carrière en cours est passée aux conditions */
  const ac = Ach.check; Ach.check = function (meta, x) { return ac.call(this, meta, Object.assign({}, x, { cr: G.mode === 'career' && G.career && G.career.started ? G.career : null })); };

  /* sponsors de la famille de la catégorie */
  const pk = Career.pickContract; Career.pickContract = function (d, rng) { const k = pk.call(this, d, rng); if (d && d.cat) k.brand = Career4.brandFor(d, rng); return k; };
  /* après chaque course : réseau social, séries, rumeurs de mi-saison */
  const ar = Career2.afterRace; Career2.afterRace = function (c, r) {
    const x = ar.call(this, c, r);
    if (c.feed) {
      Career4.afterRace(c, { rank: r.rank, out: !!r.out, venue: G.venue ? G.venue.name : '', rivalName: r.rivalName, rivalAhead: r.rivalAhead, myName: G.mgrDrv() ? G.mgrDrv().name : Career2.nameOf(c) });
      if (c.round === Math.floor(Career.races(c) / 2) && !c.rumors.length) {
        const rng = mulberry32((c.seed + c.season * 19) | 0);
        for (const m of Career4.rumors(c)) Career4.post(c, 'press', 'RUMEUR : {t} s\'intéresse de près à {d}.', { t: TEAMS[m.to].name, d: m.d }, 0.7, rng);
      }
      if (c.mgr) { const d = c.mgr.drv; d.starts++; if (!r.out && r.rank === 1) d.wins++; }
    }
    return x;
  };
  /* fin de saison : mercato, série parallèle, vieillissement, rival de la catégorie */
  const es = Career.endSeason; Career.endSeason = function (d) {
    const sm = es.call(this, d); if (!d.feed) return sm;
    if (d.contract) d.contract.brand = Career4.brandFor(d, mulberry32((d.seed + d.season * 31 + 7) | 0));          // contrat de la nouvelle saison : une marque de la famille
    const n = Career4.seasonEnd(d, sm), mine = n.moves.filter((m) => m.to === d.team || m.from === d.team);
    if (n.moves.length) Career2.mail(d, 'Paddock Info', 'Mercato', '{n} pilotes changent d\'écurie. Tous les détails dans Classements, onglet Mercato.', { n: n.moves.length });
    for (const m of mine) Career2.mail(d, TEAMS[d.team].name, m.to === d.team ? 'Nouveau coéquipier' : 'Départ d\'un coéquipier', m.to === d.team ? '{d} rejoint l\'écurie la saison prochaine.' : '{d} quitte l\'écurie.', { d: m.d });
    if (!d.mgr && d.age >= 33 && d.fit < 90) Career2.mail(d, 'Préparateur', 'Forme physique', 'Ta forme baisse avec l\'âge ({f} %). Pense à la préparation physique, ou à passer le relais.', { f: Math.round(d.fit) });
    if (d.mgr && d.mgr.cand.length) Career2.mail(d, 'Agent', 'Recrutement', 'Trois pilotes sont libres pour la saison prochaine : onglet Pilote, Forme et relève.');
    return sm;
  };
  /* retraite classique : le bilan ne compte que la génération en cours */
  const rt = Career2.retire; Career2.retire = function (c, meta) {
    if (!c.gen || c.gen < 2) return rt.call(this, c, meta);
    const e = Career4.hallEntry(c); meta.hall = (meta.hall || []).concat([e]).sort((a, b) => b.legacy - a.legacy).slice(0, 12); c.retired = true; c.started = false; return e;
  };
  /* résultat de course en mode manager : salaire du pilote */
  const st = G.settle; G.settle = function () {
    const had = !!this.report; st.call(this);
    if (had || this.mode !== 'career' || this.special || this.practice || !this.career || !this.career.mgr || !this.report) return;
    const cr = this.career, w = Career4.drvWage(cr, cr.mgr.drv); cr.money -= w; this.report.mgrWage = w; this.report.money = cr.money; this.persist();
  };
  const dr = G.drawResults; G.drawResults = function () {
    dr.call(this); const r = this.report; if (!r) return;
    if (r.mgrWage) { const rg = $('resGains'); if (!rg.querySelector('.mwage')) rg.insertAdjacentHTML('beforeend', '<div class="g mwage"><span>' + T('Salaire du pilote') + '</span><em>−' + fmtMoney(r.mgrWage) + '</em></div>'); }
    if (this.careerSide && this.careerSide.kind === 'par') $('againTxt').textContent = T('RETOUR AU QG');
  };
  /* série parallèle : lancement, résultat, retour */
  const ss0 = G.startSide; G.startSide = function (kind, id, track, disc) {
    if (kind !== 'par') return ss0.call(this, kind, id, track, disc);
    this.persist(); this.hideHub(); this.careerSide = { kind: 'par', id: 'cup', disc };
    this.parSwap(true); this.startSpecial('cup', null, disc); this.parSwap(false);
  };
  const ssp = G.settleSpecial; G.settleSpecial = function () {
    const par = this.careerSide && this.careerSide.kind === 'par'; if (par) this.parSwap(true);
    ssp.call(this); if (!par) return;
    this.parSwap(false);
    const cr = this.root.career, r = this.report && this.report.special; if (!cr || !cr.par) return;
    cr.par.last = cr.round;
    if (r && r.cup && r.cup.done) {
      const k = CAT[cr.par.cat], m = Career4.parEnd(cr, r.cup.me); r.careerPrize = m;
      Career2.mail(cr, 'Série parallèle', 'Fin de la série', 'Tu termines {r} de la série {k} : prime de {m}.', { r: ord(r.cup.me), k: T(k.name), m: fmtMoney(m) });
      if (r.cup.me === 1) { Career2.addFans(cr, { pct: 0.05, add: 500 }); Career4.post(cr, 'press', '{n} remporte aussi la série {k} !', { n: Career2.nameOf(cr), k: T(k.name) }, 2); }
    } else if (r && !r.out && r.rank && r.rank <= 3) Career2.addFans(cr, { pct: 0.01 });
    this.persist(); this.c4Trophies();
  };
  const ag = G.onAgain; G.onAgain = function () { if (this.careerSide && this.careerSide.kind === 'par') { this.sideBack(); return; } ag.call(this); };
  /* la course commence sans passer par la conférence : un peu de réputation en moins */
  const bg = G.beginRace; G.beginRace = function () {
    const cr = this.mode === 'career' && !this.special && !this.practice && this.career;
    if (cr && cr.feed) { const w = Career4.pressDue(cr); if (w) { cr.press = cr.press.s === cr.season ? cr.press : { s: cr.season, done: [] }; cr.press.done.push(w); cr.rep = clamp(cr.rep - 1, 0, 100); Career4.post(cr, 'press', '{n} a séché la conférence de presse.', { n: Career2.nameOf(cr) }, 0.5); } }
    return bg.call(this);
  };

  /* nouvelle carrière : rôle Pilote ou Manager ; rival au profil de la catégorie */
  const rn = G.renderNewc; G.renderNewc = function () {
    rn.call(this); const n = this.nc; if (!n) return; const role = n.role || 'drv';
    /* R5 : plus de rôle de manager ; la filière de la catégorie choisie et le point d'entrée que permet la difficulté */
    const L = Pilote.ladderOf(n.cat || 'stock'), tier = Pilote.tierOf(n.cat || 'stock'), lv = (n.skill == null ? 50 : n.skill) < 35 ? 0 : (n.skill == null ? 50 : n.skill) < 70 ? 1 : 2, ok = Pilote.entryOk(n.cat || 'stock', lv);
    $('ncOpts').insertAdjacentHTML('afterbegin', '<div class="qsec"><div class="qh">' + T('Filière') + '</div><div class="note">' + (L.flat ? T('Discipline à part : pas de catégorie au-dessus.') : L.cats.map((k, i) => (i === tier ? '<b>' : '') + escH(T(CAT[k].name)) + (i === tier ? '</b>' : '')).join(' → ')) + (ok ? '' : '<br><span class="neg">' + T('Entrée trop haute pour ce niveau de difficulté : commence plus bas dans la filière, ou monte la difficulté.') + '</span>') + '</div></div>');
  };
  const na = G.newcAct; G.newcAct = function (a) {
    if (a.startsWith('role:')) return;          // R5 : rôle de manager retiré
    return na.call(this, a);
  };
  const sn = G.startNewCareer; G.startNewCareer = function () {
    const role = this.nc && this.nc.role, n = this.nc;
    if (n && n.cat) { const sk = n.skill == null ? 50 : n.skill, lv = sk < 35 ? 0 : sk < 70 ? 1 : 2; if (!Pilote.entryOk(n.cat, lv)) { this.toast(T('Entrée trop haute pour ce niveau de difficulté'), 2400); return; } }          // R5 : point d'entrée dans la filière
    sn.call(this);
    const cr = this.career; if (!cr || !cr.started || !cr.feed) return;
    Career4.startRival(cr); if (cr.contract) cr.contract.brand = Career4.brandFor(cr, mulberry32((cr.seed + 7) | 0));
    if (role === 'mgr' && !Pilote.on(cr)) { Career4.toManager(cr); cr.mgr.cand = Career4.candidates(cr); Career2.mail(cr, 'Agent', 'Ton pilote', '{d} pilotera pour toi. Tu peux changer de pilote avant la première manche : onglet Pilote, Forme et relève.', { d: cr.mgr.drv.name }); }
    this.persist(); if (this.hubOpen) this.renderHub();
  };

  /* QG : sous-onglets du lot 10 et cartes de la prochaine course */
  const rh = G.renderHub; G.renderHub = function () {
    const tab = this.hubTab, sub = this.hubSubTab[tab], cr = this.career;
    const custom = !!(cr && cr.feed && MINE[tab] && MINE[tab].includes(sub));
    if (custom) { this.hubSubTab[tab] = 'table'; rh.call(this); this.hubSubTab[tab] = sub; } else rh.call(this);
    if (!cr || !cr.feed) return;
    if (custom) {
      document.querySelectorAll('#hubBody .hsubs .chip').forEach((c) => c.classList.toggle('on', c.dataset.hs === tab + ':' + sub));
      $('hubPanel').innerHTML = sub === 'tech' ? this.c4TechHtml() : sub === 'par' ? this.c4ParHtml() : sub === 'form' ? this.c4FormHtml() : sub === 'social' ? this.c4SocialHtml() : sub === 'mercato' ? this.c4MercatoHtml() : this.vitrineHtml();
    }
    if (tab === 'next') {
      const col = document.querySelector('#hubBody .hcol'), first = col && col.querySelector('.hcard');
      if (first) first.insertAdjacentHTML('afterend', this.c4NextCards()); else if (col) col.insertAdjacentHTML('afterbegin', this.c4NextCards());
      const F = FAM_RIVAL[Career4.fam(cr)], rvH = [...document.querySelectorAll('#hubBody .hcard h3')].find((e) => e.textContent === T('RIVAL'));        // profil du rival propre à la catégorie
      if (rvH && cr.drivers[cr.rival]) rvH.parentNode.insertAdjacentHTML('beforeend', '<div class="note"><b>' + T(F.name) + '</b> · ' + T(F.desc) + '</div>');
    }
    if (cr.mgr) $('hubSub').textContent += ' · ' + T('manager');
  };
  const ha = G.hubAct; G.hubAct = function (a, el) {
    const cr = this.career, [k, v] = a.split(/:(.*)/);
    const done = (msg) => { if (msg) this.toast(msg, 2200); this.applyUpgrades(this.player); this.persist(); this.c4Trophies(); this.renderHub(); };
    if (k === 'tech') { if (Career4.buyTech(cr, v)) done(T('Pièce développée : {n}', { n: T(Career4.node(cr, v).name) })); else this.toast(T('Impossible pour l\'instant'), 1600); return; }
    if (k === 'post') {
      const fx = Career4.doPost(cr, +v, this.c4Params().rv); if (!fx) return;
      const parts = [T('Fans +{v} %', { v: Math.round(fx.fans * 100) })]; if (fx.cash) parts.push('+' + fmtMoney(fx.cash)); if (fx.heat) parts.push(T('Rivalité +{v}', { v: fx.heat }));
      done((fx.viral ? T('Publication virale !') + ' · ' : '') + parts.join(' · ')); return;
    }
    if (k === 'press') { const w = Career4.pressDue(cr); if (w) this.showPress(w); return; }
    if (k === 'parjoin') { if (Career4.parJoin(cr, v)) { Career2.mail(cr, 'Série parallèle', 'Inscription à la série', 'Te voilà engagé en {k} : {n} manches à courir entre tes courses de championnat.', { k: T(CAT[v].name), n: Career4.PAR_N }); done(T('Inscrit en {k}', { k: T(CAT[v].name) })); } return; }
    if (k === 'par') { if (Career4.parReady(cr)) this.startSide('par', 'cup', null, CAT[cr.par.cat].disc); return; }
    if (k === 'train') { if (Career4.train(cr)) done(T('Forme +8 %')); else this.toast(T('Pas assez d\'argent'), 1600); return; }
    if (k === 'hire') { const c = cr.mgr && cr.mgr.cand[+v]; if (c && cr.round === 0) { const s = cr.mgr.strat; Career4.hire(cr, c); cr.mgr.strat = s; done(T('{d} est ton nouveau pilote', { d: c.name })); } return; }
    if (k === 'mstrat') { if (cr.mgr) { cr.mgr.strat = clamp(+v, 0, 2); done(); } return; }
    if (k === 'tomgr' && Pilote.on(cr)) return;          // R5 : plus de mode manager en carrière de pilote
    if (k === 'relay' || k === 'tomgr') {
      if (this._c4Ask !== k) { this._c4Ask = k; this.renderHub(); clearTimeout(this._c4AskT); this._c4AskT = setTimeout(() => { this._c4Ask = null; }, 4000); return; }
      this._c4Ask = null; const nm = $('c4Name') ? $('c4Name').value : '';
      const e = k === 'relay' ? Career4.relay(cr, nm) : Career4.retireToMgr(cr);
      if (k === 'relay') { this.root.meta.paint.num = cr.driver.num; Career2.mail(cr, TEAMS[cr.team].name, 'La relève', '{n} prend le volant. {o} entre au Hall of Fame avec {p} points.', { n: cr.driver.name, o: e.name, p: e.legacy }); }
      else Career2.mail(cr, TEAMS[cr.team].name, 'Nouveau rôle', '{o} raccroche le casque et dirige désormais l\'écurie. {d} prend le volant.', { o: e.name, d: cr.mgr.drv.name });
      done(T('{n} entre au Hall of Fame ({p} pts)', { n: e.name, p: e.legacy })); return;
    }
    return ha.call(this, a, el);
  };
  /* panneau Trophées (accueil) : la vitrine */
  const rp = G.renderPanel; G.renderPanel = function () {
    rp.call(this); if (this.panelKind !== 'trophies') return;
    $('pnTitle').textContent = T('VITRINE'); $('pnSub').textContent = T('{n} sur {m} débloqués', { n: ACH.filter((a) => this.root.meta.ach[a.id]).length, m: ACH.length });
    $('pnL').innerHTML = this.vitrineHtml(); $('pnR').innerHTML = '';
  };
}

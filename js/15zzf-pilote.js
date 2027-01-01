'use strict';
/* =====================================================================
   Refonte R5 · Carrière pilote : écrans (QG, offres, bilan des saisons)
   La logique est dans 13g-pilote.js (Pilote) ; ici, seulement l'affichage.
   ===================================================================== */
Object.assign(Game, {
  /* QG, prochaine course : contrat, coéquipier, filière, pièces à dépenser, confiance */
  pilotCards() {
    const cr = this.career, d = Pilote.dcOf(cr), t = TEAMS[d.team], mid = Pilote.mateOf(cr), m = this.cars[mid], h = Pilote.h2hOf(cr), L = Pilote.ladderOf(cr.cat, cr), tier = Pilote.tierOf(cr.cat, cr);
    const row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>';
    const own = Patron.on(cr);          // audit 8 (lot G) : le pilote-patron n'a pas de contrat, il a une écurie
    let h1 = this.recitCard() + (own ? this.bossNext(cr) : '<div class="hcard"><h3>' + T('TON CONTRAT') + '</h3><div><b style="color:' + t.col + '">' + escH(T(t.name)) + '</b> · ' + T(d.status === 1 ? '1er pilote' : '2e pilote') + '</div>' +
      row(T('Durée'), d.years > 0 ? T(d.years > 1 ? '{n} saisons restantes' : '{n} saison restante', { n: d.years }) : T('à renouveler en fin de saison')) + row(T('Salaire par course'), fmtMoney(d.salary)) + (d.goal ? row(T('Objectif tenu'), '+' + fmtMoney(Argent.goalPay(cr))) : '') +
      (Modeles.choices(catDisc(cr).body) > 1 ? row(T('Voiture'), escH(Modeles.get(catDisc(cr).body, Modeles.ofTeam(catDisc(cr).body, d.team)).name)) : '') +
      (d.goal ? row(T('Objectif de l\'écurie'), Pilote.goalProgress(cr)) + '<div class="note">' + escH(Pilote.goalText(d.goal)) + '</div>' : '') +
      (() => { const dId = catDisc(cr).id, ci = Concept.forTeam(d.team, cr.seed); return Concept.on(dId) ? '<div class="cptl"><span>' + T('Voiture') + '</span>' + Concept.chips(ci, dId) + '</div><div class="note">' + escH(T('Voiture {c}', { c: Concept.text(ci, dId) })) + '</div>' : ''; })() + '</div>');          // audit 8 (lot A2)
    h1 += '<div class="hcard"><h3>' + T('COÉQUIPIER') + '</h3><div><b>' + escH(m ? '#' + m.num + ' ' + m.name : '—') + '</b></div>' +
      row(T('Qualifications'), h.q[0] + ' – ' + h.q[1]) + row(T('Courses'), h.r[0] + ' – ' + h.r[1]) + row(T('Championnat'), cr.table[0].p + ' – ' + (cr.table[mid] ? cr.table[mid].p : 0) + ' ' + T('pts')) +
      '<div class="note">' + T(own ? 'Vos deux résultats comptent pour les constructeurs et pour tes partenaires.' : d.status === 1 ? 'Premier pilote : l\'écurie te donne la priorité (consignes en ta faveur).' : 'Deuxième pilote : bats ton coéquipier pour devenir premier pilote la saison prochaine.') + '</div></div>';
    const top = TEAMS.map((q, i) => ({ i, r: d.recog[i] })).filter((o) => o.i !== d.team).sort((a, b) => b.r - a.r).slice(0, 3);
    h1 += '<div class="hcard"><h3>' + T('FILIÈRE') + ' · ' + escH(T(L.name).toUpperCase()) + '</h3><div class="note">' + (L.flat ? T('Discipline à part : pas de catégorie au-dessus.') : L.cats.map((k, i) => (i === tier ? '<b>▶ ' : '') + escH(T(CAT[k].name)) + (i === tier ? '</b>' : '')).join(' → ')) + '</div>' +
      (Pilote.nextCat(cr.cat, cr) ? '<div class="note">' + T(own ? 'Une saison au sommet (top 2, ou podium en division Élite) te permet d\'engager ton écurie dans la catégorie au-dessus.' : 'Une saison au sommet (top 2, ou podium en division Élite), ou l\'objectif tenu avec une place dans les six premiers et une confiance de 60, attire la catégorie au-dessus. L\'argent n\'y change rien.') + '</div>' : '') +
      (own ? '' : row(Compteurs.ic('pieces') + T('Pièces à dépenser'), d.dev.pts + ' · ' + T('dépensées : {n}', { n: d.dev.spent })) + this.trustRow(cr)) +
      '<h4>' + T('CONFIANCE DES AUTRES ÉCURIES') + '</h4>' + top.map((o) => row(escH(T(TEAMS[o.i].name)), o.r + ' / 100' + (o.r >= 70 ? ' · ' + T('académie') : ''))).join('') + '</div>';
    return h1;
  },
  /* R6 · récit de carrière : les scènes dues (avant/après une manche, sur la grille), l'une après l'autre */
  recitPlayDue(on, k, done) {
    const cr = this.career, d = Recit.due(cr, on, k)[0];
    if (!d) { if (done) done(); return; }
    this.histPlay(cr.rc, d, () => this.recitPlayDue(on, k, done));
  },
  /* au QG : la file du récit (prologue, jalons, scènes d'après la finale, bilan de la saison d'histoire, glace, gala),
     puis les scènes d'après la dernière manche et d'avant la suivante */
  recitHub() {
    const cr = this.career; if (this.mode !== 'career' || !Recit.on(cr) || !this.hubOpen || cr.summary || this.storyOpen) return;
    const st = cr.rc, end = () => { this.persist(); this.storyChain({}, () => { if (this.hubOpen) this.renderHub(); }); };          // ce qui attendait la fin du récit : le rival se présente après l'arrivée dans ce sport
    st.played = Date.now();
    const step = () => {
      const x = Recit.next(cr);
      if (!x) return this.recitPlayDue('post', cr.round, () => this.recitPlayDue('pre', cr.round + 1, end));
      const s0 = st.stage, sc = x.e ? Object.assign({}, x.s, { cards: [{ bilan: this.histBilan(st, x.e) }].concat(x.s.cards) }) : x.s;
      st.stage = x.stage;
      this.histPlay(st, sc, () => { st.stage = s0; Recit.done(cr, x); this.persist(); step(); });
    };
    step();
  },
  /* la course qui démarre : radio de Sam (saison d'histoire), pacte de la finale du Régional, Téo plus ou moins correct */
  recitRace() {
    const cr = this.career; this._hr = null; this._hPact = null; if (!Recit.on(cr)) return;
    const st = Recit.sync(cr), S = HIST_SEASONS[st.stage]; if (!S) return;
    const teo = this.cars[cr.rival], RV = Hist.rivalOf(S), main = !this.wkRun || this.wkRun.k === 'race';
    if (teo && teo.ai && !teo.absent) teo.ai.aggr = RV.w === 'teo' ? clamp(teo.ai.aggr + 0.04 * st.rel.riv - 0.03 * st.rel.teo, 0.05, 1) : clamp(teo.ai.aggr - 0.06 * (st.rel[RV.rk] || 0), 0.05, 1);          // le rival : plus correct quand vous vous respectez
    this._hr = { n: cr.round + st.att, go: 0, last: 0, o: S.radio || HIST_RADIO_PATH[S.path] || null };
    if (main && Recit.pactRace(cr)) { this._hPact = { behind: false, broke: false, t: 0, id: cr.rival }; if (teo && teo.ai) { teo.ai.aggr = 0.05; teo.ai.revenge = 0; } }
  },
  /* carte du récit au QG : la saison d'histoire en cours, son objectif, les relations, la licence */
  recitCard() {
    const cr = this.career; if (!Recit.on(cr)) return '';
    const st = Recit.sync(cr), S = HIST_SEASONS[st.stage], row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>';
    const keys = (S && S.path ? (S.rels || ['marcel']) : st.flags.d_s3 ? ['odile', 'sam'] : ['teo', 'odile', 'sam']).filter((k) => st.rel[k]);          // une relation à zéro n'apprend rien
    if (!S && !keys.length && !st.lic) return '';          // rien à raconter pour l'instant : pas de carte
    const sg = (k) => (k === 'team' ? T('équipe') : HIST_WHO[k] ? HIST_WHO[k].n.split(' ')[0] : k) + ' ' + (st.rel[k] > 0 ? '+' : '') + (st.rel[k] || 0);
    let h = '<div class="hcard hstory"><h3>' + T('RÉCIT') + (S ? ' · ' + escH(T(S.t).toUpperCase()) + (st.att ? ' · ' + T('REBOND') : '') : '') + '</h3>';
    if (S) {
      const g = Hist.goals(st, st.stage), chk = Hist.check(g, Hist.live(st, cr), S);
      if (g) { h += '<div class="note">' + T('Objectif : {g}.', { g: Hist.goalsText(g, S) }) + '</div>'; chk.alts.forEach((alt, i) => { if (i) h += '<div class="hor">' + T('ou') + '</div>'; for (const x of alt) h += '<div class="wkstep"><b>' + (x.ok ? '✓' : '') + '</b><div><span>' + escH(x.t) + '</span><small>' + x.v + '</small></div></div>'; }); }
      else h += '<div class="note">' + T('Coupe facultative : rien à perdre, tout à apprendre.') + '</div>';
    } else h += '<div class="note">' + T('Ta carrière s\'écrit course après course : première victoire, mauvaise passe, coéquipier, transferts.') + '</div>';
    if (st.lic) h += row(T('Licence'), LIC_NAMES[st.lic]);
    return h + (keys.length ? row(T('Tes relations'), keys.map((k) => escH(sg(k))).join(' · ')) : '') + '</div>';
  },
  /* panneau des offres : statut, objectif, catégorie au-dessus, académie */
  offerExtra(cr, o) {
    const row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>';
    return row(T('Statut'), T(o.status === 1 ? '1er pilote' : '2e pilote')) + row(T(o.cat && o.cat !== cr.cat ? 'Échelle là-bas (salaire / victoire)' : 'Échelle de la catégorie (salaire / victoire)'), Argent.scaleLabel(cr, o)) + (o.goal ? row(T('Objectif'), escH(Pilote.goalText(o.goal))) : '') +
      (o.cat && o.cat !== cr.cat && CAT[o.cat] ? row(T('Catégorie'), '<b>' + escH(T(CAT[o.cat].name)) + '</b> · ' + T(o.kind === 'alt' ? 'autre voie' : 'montée dans la filière')) : '') +
      (o.kind === 'academy' ? '<div class="note">' + T('Offre de l\'académie : l\'écurie te suit depuis longtemps.') + '</div>' : '');
  },
  /* bilan saison par saison et totaux (onglet Pilote) */
  pilotSeasonsHtml() {
    const cr = this.career, d = Pilote.dcOf(cr), t = cr.totals;
    const rows = d.seasons.slice().reverse().map((s) => '<div class="row2"><span>' + T('Saison {s}', { s: s.season }) + ' · ' + escH(T(CAT[s.cat] ? CAT[s.cat].name : s.cat)) + ' · ' + escH(T(TEAMS[s.team] ? TEAMS[s.team].name : '')) + '</span><em>' + ord(s.rank) + ' · ' + s.pts + ' ' + T('pts') + ' · ' + T('{w} V · {p} P', { w: s.wins, p: s.pods }) + '</em></div>').join('');
    return '<div class="pcard"><h3>' + T('CARRIÈRE') + '</h3><div class="row2"><span>' + T('Courses') + '</span><em>' + t.races + '</em></div><div class="row2"><span>' + T('Victoires') + '</span><em>' + t.wins + '</em></div><div class="row2"><span>' + T('Podiums') + '</span><em>' + t.podiums + '</em></div><div class="row2"><span>' + T('Titres') + '</span><em>' + t.titles + '</em></div>' +
      (rows ? '<h3 class="sech">' + T('SAISON PAR SAISON') + '</h3>' + rows : '<div class="note">' + T('Ta première saison s\'écrit maintenant.') + '</div>') + '</div>';
  }
});

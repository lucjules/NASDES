'use strict';
/* =====================================================================
   9d. MÉTA-CARRIÈRE : écrans (récit, écurie, développement, pilotes, palmarès, trophées, journal, personnalisation, modes spéciaux)
   Ajoute des méthodes à Game ; Game.init() appelle bindMeta().
   ===================================================================== */
Object.assign(Game, {
  panelKind: null, panelThen: null, storyThen: null, special: null, spTrack: 'inter', spMode: 'ta',

  bindMeta() {
    const tap = (id, fn) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
    $('panel').addEventListener('pointerdown', (e) => { const c = e.target.closest ? e.target.closest('[data-pn]') : null; if (c) { e.preventDefault(); this.panelAct(c.dataset.pn); } });
    tap('pnBack', () => this.closePanel());
    $('panel').addEventListener('input', (e) => { const t = e.target; if (t && t.dataset && t.dataset.col) { this.root.meta.paint[t.dataset.col] = parseInt(t.value.slice(1), 16); this.applyPaint(); this.persist(); } });
    tap('btnPaint', () => this.openPanel('paint'));
  },

  /* ---------- récit : une séquence à la fois, avec éventuellement un choix ---------- */
  storyChain(x, done, n) {
    n = n || 0; const cr = this.career, b = this.mode === 'career' && cr.started && n < 2 ? nextStory(cr, x) : null;
    if (!b) { done(); return; }
    const v = storyView(b, cr, x); $('stTitle').textContent = v.title; $('stText').textContent = v.text;
    const act = (choice) => {
      markStory(cr, b, v.params);
      if (choice === 'risk') { cr.money += 2500; cr.sat = clamp(cr.sat - 5, 0, 100); this.toast(T('+{m} · l\'écurie attend des résultats', { m: fmtMoney(2500) }), 2400); }
      else if (choice === 'safe') { cr.money += 800; this.toast(T('+{m}', { m: fmtMoney(800) }), 1600); }
      this.persist(); $('story').classList.remove('on'); this.storyOpen = false; this.syncMenu(); this.storyChain(x, done, n + 1);
    };
    $('stBtns').innerHTML = (b.choices ? b.choices.map((c) => '<div class="btn alt" data-ch="' + c.id + '" role="button">' + T(c.label) + '</div>').join('') : '<div class="btn" data-ch="" role="button">' + T('CONTINUER') + '</div>');
    $('stBtns').onpointerdown = (e) => { const c = e.target.closest ? e.target.closest('[data-ch]') : null; if (c) { e.preventDefault(); act(c.dataset.ch); } };
    this.storyOpen = true; $('story').classList.add('on');
  },

  /* ---------- panneaux ---------- */
  openPanel(kind, then) {
    this.panelKind = kind; this.panelThen = then || null; this.panelOpen = true; $('panel').classList.add('on');
    document.body.classList.toggle('garage3d', kind === 'paint'); if (kind === 'paint') { Garage.open(this); this.applyPaint(); }          // R11 : garage 3D, ta propre livrée (pas celle du règlement)
    this.renderPanel();
  },
  closePanel() {
    const g3 = this.panelKind === 'paint';
    this.panelOpen = false; $('panel').classList.remove('on'); document.body.classList.remove('garage3d'); if (g3) { this.applyPaint(); if (this.barBack) { this.menuBar(...this.barBack); this.barBack = null; } } const f = this.panelThen; this.panelThen = null;
    if (this.garageOpen) this.renderGarage(); if (f) f(); else if (this.hubOpen) this.renderHub();
  },
  renderPanel() {
    const k = this.panelKind, cr = this.career, L = $('pnL'), R = $('pnR');
    $('pnSub').textContent = ''; R.innerHTML = ''; $('pnBack').textContent = T(k === 'offers' ? 'PLUS TARD' : 'RETOUR');
    const stars = (v, n) => { const k2 = Math.round(clamp(v, 0, 1) * n); return '<span class="star">' + '★'.repeat(k2) + '<span style="opacity:.25">' + '★'.repeat(n - k2) + '</span></span>'; };
    const bar = (v, cls) => '<div class="bar2 ' + (cls || '') + '"><i style="width:' + Math.round(clamp(v, 0, 1) * 100) + '%"></i></div>';
    const row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>';
    const need = (id) => { const a = ACH.find((q) => q.id === id); return a ? T(a.name) : ''; };
    if (k === 'team' || k === 'offers') {
      $('pnTitle').textContent = T(k === 'offers' ? 'OFFRES D\'ÉCURIES' : 'ÉCURIE');
      const t = TEAMS[cr.team], dId = catDisc(cr).id, cpt = (i) => Concept.forTeam(i, cr.seed);          // audit 8 (lot A2) : concept de la voiture de chaque écurie
      const dn = (id) => (id ? (cr.drivers[id] ? cr.drivers[id].name : '#' + id) : Career2.nameOf(cr)), mate = cr.drivers[Meta.mateOf(cr)];          // audit 8 (lot A3) : deux pilotes par écurie
      const duo = (i) => '<span class="tdv">' + Meta.teamIds(i, cr).map((id) => (id ? '' : '<b>') + escH(dn(id)) + (id ? '' : '</b>')).join(' · ') + '</span>';
      let h = '<div class="pcard"><h3>' + T('TON ÉCURIE') + '</h3><div class="big" style="color:' + t.col + '">' + T(t.name) + '</div>' + row(T('Force de la voiture'), stars(cr.tr[cr.team], 5)) + (mate && !cr.owner ? row(T('Coéquipier'), escH(mate.name)) : '') +
        (Concept.on(dId) ? '<div class="cptl"><span>' + T('Voiture') + '</span>' + Concept.chips(cpt(cr.team), dId) + '</div><div class="note" style="margin:0 0 4px">' + escH(T('Voiture {c}', { c: Concept.text(cpt(cr.team), dId) })) + '</div>' : '') + (Patron.on(cr) ? row(T('Valeur de l\'écurie'), fmtMoney(Patron.value(cr))) /* audit 8 (lot G) : le patron n'a ni salaire ni contrat */ : row(T('Salaire par course'), fmtMoney(cr.salary)) + row(T('Contrat'), cr.contractLeft > 0 ? T(cr.contractLeft > 1 ? '{n} saisons restantes' : '{n} saison restante', { n: cr.contractLeft }) : T('à renouveler')) + row(T('Satisfaction de l\'écurie'), Math.round(cr.sat) + ' %') + bar(cr.sat / 100, cr.sat < 25 ? 'bad' : cr.sat < 45 ? 'warn' : '')) + row(T('Réputation'), Math.round(cr.rep) + ' / 100') + bar(cr.rep / 100) + '</div>';
      h += '<div class="pcard"><h3>' + T('LES ÉCURIES') + '</h3>' + TEAMS.map((q, i) => '<div class="row2"><span style="color:' + q.col + '">' + (i === cr.team ? '▶ ' : '') + T(q.name) + '</span><em>' + stars(cr.tr[i], 5) + '</em></div>' + '<div class="cptl">' + duo(i) + (Concept.on(dId) ? Concept.chips(cpt(i), dId) : '') + '</div>').join('') +
        (Concept.on(dId) ? '<div class="note">' + T('Chaque voiture a deux qualités et un défaut : selon le circuit, l\'ordre change.') + '</div>' : '') + '</div>';
      L.innerHTML = h;
      if (cr.offers.length) {
        $('pnSub').textContent = T('Choisis une offre ou garde ta situation actuelle.');
        R.innerHTML = '<h3 class="sech" style="margin-top:0">' + T('OFFRES') + '</h3>' + cr.offers.map((o, i) => '<div class="pcard"><div class="big" style="color:' + TEAMS[o.team].col + '">' + T(TEAMS[o.team].name) + (o.renew ? ' · ' + T('renouvellement') : '') + '</div>' + row(T('Force de la voiture'), stars(cr.tr[o.team], 5)) + (Concept.on(dId) ? '<div class="cptl"><span>' + T('Voiture') + '</span>' + Concept.chips(cpt(o.team), dId) + '</div>' : '') + row(T('Salaire par course'), fmtMoney(o.salary)) + row(T('Durée'), T(o.years > 1 ? '{n} saisons' : '{n} saison', { n: o.years })) + (o.bonus ? row(T('Prime de signature'), fmtMoney(o.bonus)) : '') + (o.status ? this.offerExtra(cr, o) : '') + '<div class="btn" style="margin-top:6px" data-pn="accept:' + i + '" role="button">' + T(o.renew ? 'RENOUVELER' : 'SIGNER') + '</div></div>').join('');
      } else R.innerHTML = '<div class="pcard"><div class="note">' + T('Pas d\'offre pour le moment : les écuries te contactent en fin de saison, ou quand ton contrat se termine.') + '</div></div>';
    } else if (k === 'teamed') this.teamEdPanel(L, R);          // audit 8 (lot G) : éditeur d'écuries (15zzzd-ecurie.js)
    else if (k === 'mgmt') {
      $('pnTitle').textContent = T('DÉVELOPPEMENT'); $('pnSub').textContent = T('Argent : {m}', { m: fmtMoney(cr.money) }) + ' · ' + T('Points de R&D : {n}', { n: Math.round(cr.rd.pts) });
      const own = Patron.on(cr);          // audit 8 (lot G) : pilote-patron, prix à l'échelle de sa saison
      const PR = { aero: ['Aérodynamique', 'Adhérence et freinage'], engine: ['Moteur', 'Vitesse de pointe et accélération'], chassis: ['Châssis', 'Moins de dégâts et d\'usure'] };
      let h = '<div class="pcard"><h3>' + T('PROGRAMME DE R&D') + '</h3>' + Object.keys(PR).map((p) => { const lv = cr.rd[p], nx = 45 * (lv + 1), foc = cr.rd.focus === p; return '<div style="margin-bottom:6px"><div class="row2"><span><b>' + T(PR[p][0]) + '</b> · ' + T('niveau {n}/{m}', { n: lv, m: RD_MAX }) + '</span><em>' + (foc ? '<span class="chip on" style="padding:3px 8px">' + T('prioritaire') + '</span>' : '<span class="chip" data-pn="focus:' + p + '" role="button" style="padding:3px 8px">' + T('prioriser') + '</span>') + '</em></div><div class="note" style="margin:0">' + T(PR[p][1]) + '</div>' + (lv < RD_MAX ? bar(foc ? cr.rd.pts / nx : 0) : '') + '</div>'; }).join('') + '</div>';
      h += '<div class="pcard"><h3>' + T('BUDGET PAR COURSE') + '</h3><div class="chips">' + RD_BUDGET.map((b, i) => '<div class="chip' + (cr.rd.budget === i ? ' on' : '') + '" data-pn="budget:' + i + '" role="button">' + (b ? fmtMoney(own ? Patron.rdCost(cr, i) : b * CFG.career.divs[cr.div].pay) : T('Aucun')) + '</div>').join('') + '</div><div class="note">' + T('Plus de budget = plus de points de R&D à chaque course. Les améliorations sont permanentes.') + (own ? ' ' + T('C\'est ta caisse qui paie.') : Pilote.on(cr) ? ' ' + T('Sous contrat, ce budget est payé par ton écurie.') : '') + '</div></div>';
      L.innerHTML = h;
      R.innerHTML = '<div class="pcard"><h3>' + T('PERSONNEL') + '</h3>' + ['eng', 'tech'].map((p) => { const lv = cr.staff[p], pr = own ? Patron.staffPrice(cr, p) : STAFF[p].price * (lv + 1); return '<div style="margin-bottom:8px"><div class="row2"><span><b>' + T(STAFF[p].name) + '</b></span><em>' + T('niveau {n}/{m}', { n: lv, m: STAFF.max }) + '</em></div><div class="note" style="margin:0">' + T(STAFF[p].desc) + '</div>' + (lv < STAFF.max ? '<div class="btn' + (cr.money >= pr ? '' : ' alt') + '" style="margin-top:5px;padding:8px" data-pn="hire:' + p + '" role="button">' + T('AMÉLIORER') + ' · ' + fmtMoney(pr) + '</div>' : '<div class="note">' + T('Niveau maximal') + '</div>') + '</div>'; }).join('') + '<div class="note">' + (Pilote.on(cr) && !own ? T('Sous contrat, ton écurie paie le salaire du personnel.') : T('Salaire du personnel : {m} par course.', { m: fmtMoney(own ? Patron.staffCost(cr) : (cr.staff.eng + cr.staff.tech) * 180) })) + '</div></div>' +
        '<div class="pcard"><h3>' + T('BONUS ACTUELS') + '</h3>' + (() => { const d = Meta.devBonus(cr), tb = Meta.teamBonus(cr); const sg = (x, dg, unit) => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(dg).replace('.', ',') + unit; return row(T('Vitesse de pointe'), sg((d.vMax + tb * Meta.TBK.vMax) * 3.6, 1, ' km/h')) + row(T('Adhérence'), sg((d.grip + tb * Meta.TBK.grip) / CFG.carBase.grip * 100, 1, ' %')) + row(T('Usure des pneus'), '−' + Math.round(d.wear * 100) + ' %') + row(T('Dégâts'), '−' + Math.round(d.armor * 100) + ' %'); })() + '</div>';
    } else if (k === 'drivers') {
      $('pnTitle').textContent = T('PILOTES'); $('pnSub').textContent = T('Les pilotes vieillissent, progressent, prennent leur retraite : de jeunes talents arrivent.');
      const ids = Object.keys(cr.drivers).map(Number).sort((a, b) => cr.drivers[b].skill - cr.drivers[a].skill);
      L.innerHTML = '<h3 class="sech" style="margin-top:0">' + T('LA GRILLE') + '</h3>' + ids.slice(0, 11).map((id) => this.driverCard(id)).join('');
      R.innerHTML = '<h3 class="sech" style="margin-top:0">&nbsp;</h3>' + ids.slice(11).map((id) => this.driverCard(id)).join('');
    } else if (k === 'legacy') {
      $('pnTitle').textContent = T('PALMARÈS'); const t = cr.totals;
      let h = '<div class="pcard"><h3>' + T('CARRIÈRE') + '</h3>' + row(T('Courses'), t.races) + row(T('Victoires'), t.wins) + row(T('Podiums'), t.podiums) + row(T('Abandons'), t.dnf) + row(T('Titres'), t.titles) + row(T('Tours courus'), t.laps) + '</div>';
      h += '<div class="pcard"><h3>' + T('SAISONS') + '</h3>' + (cr.hist.length ? '<table class="tbl">' + cr.hist.slice().reverse().map((q) => '<tr><td>S' + q.season + '</td><td>' + T(CFG.career.divs[q.div].name) + '</td><td>' + ord(q.rank) + '</td><td>' + q.pts + ' pts' + (q.res === 'promo' ? ' ▲' : q.res === 'releg' ? ' ▼' : '') + '</td></tr>').join('') + '</table>' : '<div class="note">' + T('Aucune saison terminée.') + '</div>') + '</div>';
      L.innerHTML = h;
      const rec = TRACK_ORDER.map((id) => { const r = cr.records[id]; return '<tr><td>' + T(TRACKS[id].name) + '</td><td>' + (r ? fmtTime(r.t) + '</td><td>' + (r.you ? '<b style="color:#ffd23f">' + T('Toi') + '</b>' : r.who) : '—</td><td>') + '</td></tr>'; }).join('');
      const all = Object.keys(cr.drivers).map((id) => ({ name: cr.drivers[id].name, w: cr.drivers[id].wins, t: cr.drivers[id].titles })).concat(cr.legends.map((q) => ({ name: q.name + ' †', w: q.wins, t: q.titles }))).sort((a, b) => b.t * 10 + b.w - (a.t * 10 + a.w)).slice(0, 6);
      R.innerHTML = '<div class="pcard"><h3>' + T('RECORDS DES CIRCUITS') + '</h3><table class="tbl">' + rec + '</table></div><div class="pcard"><h3>' + T('LÉGENDES DU CHAMPIONNAT') + '</h3><table class="tbl">' + all.map((q) => '<tr><td>' + q.name + '</td><td>' + q.t + ' ' + T('titre(s)') + '</td><td>' + q.w + ' ' + T('victoire(s)') + '</td></tr>').join('') + '</table></div>';
    } else if (k === 'trophies') {
      const m = this.root.meta, n = ACH.filter((a) => m.ach[a.id]).length; $('pnTitle').textContent = T('TROPHÉES'); $('pnSub').textContent = T('{n} sur {m} débloqués', { n, m: ACH.length });
      const card = (a) => '<div class="acard' + (m.ach[a.id] ? '' : ' lock') + '"><div class="ic">' + (m.ach[a.id] ? '✓' : '🔒') + '</div><div><b>' + T(a.name) + '</b>' + T(a.desc) + '</div></div>';
      L.innerHTML = ACH.slice(0, 12).map(card).join(''); R.innerHTML = ACH.slice(12).map(card).join('');
    } else if (k === 'journal') {
      $('pnTitle').textContent = T('JOURNAL'); $('pnSub').textContent = T('L\'histoire de ta carrière, saison après saison.');
      const logs = cr.story.log.slice().reverse().map((e) => { const b = STORY.find((q) => q.id === e.id); return b ? '<div class="pcard"><h3>S' + e.season + ' · ' + T(b.title).toUpperCase() + '</h3><div style="font-size:13px;line-height:1.45">' + T(b.text, e.p) + '</div></div>' : ''; }).join('');
      L.innerHTML = logs || '<div class="pcard"><div class="note">' + T('Ton histoire commence au premier week-end de course.') + '</div></div>';
    } else if (k === 'paint') {
      const m = this.root.meta, K = m.klass; $('pnTitle').textContent = T('GARAGE');
      L.innerHTML = '<div class="pcard" data-gs="color"><h3>' + T('CARROSSERIE') + '</h3><div class="swatches">' + PAINTS.map((p, i) => '<div class="sw' + (m.paint.c === i ? ' on' : '') + (Ach.paintOk(m, i) ? '' : ' lock') + '" style="background:' + hex6(p.c) + '" data-pn="paint:' + i + '" role="button" aria-label="' + T('Couleur {n}', { n: i + 1 }) + '"></div>').join('') + '</div>' + (PAINTS.every((p, i) => Ach.paintOk(m, i)) ? '' : '<div class="note">' + T('À débloquer : {l}', { l: PAINTS.filter((p, i) => !Ach.paintOk(m, i)).map((p) => need(p.need)).filter((v, i, a) => a.indexOf(v) === i).join(' · ') }) + '</div>') + '</div>' +
        '<div class="pcard" data-gs="color"><h3>' + T('ACCENT') + '</h3><div class="swatches">' + ACCENTS.map((c, i) => '<div class="sw' + (m.paint.a === i ? ' on' : '') + '" style="background:' + hex6(c) + '" data-pn="accent:' + i + '" role="button" aria-label="' + T('Couleur {n}', { n: i + 1 }) + '"></div>').join('') + '</div></div>' +
        '<div class="pcard" data-gs="color"><h3>' + T('COULEURS LIBRES') + '</h3>' + (liveryOk(m, 'first_finish') ? '<div class="chips"><label class="colpick">' + T('Carrosserie') + ' <input type="color" data-col="bc" value="' + hex6(m.paint.bc >= 0 ? m.paint.bc : PAINTS[m.paint.c].c) + '"></label><label class="colpick">' + T('Accent') + ' <input type="color" data-col="ac" value="' + hex6(m.paint.ac >= 0 ? m.paint.ac : ACCENTS[m.paint.a]) + '"></label><div class="chip" data-pn="nocol:bc" role="button">' + T('Palette') + '</div></div>' : '<div class="note">' + T('Se débloque après ta première arrivée.') + '</div>') + '</div>' +
        '<div class="pcard" data-gs="color"><h3>' + T('MOTIF') + '</h3><div class="chips">' + LIVERY.PATTERNS.map((q, i) => '<div class="chip' + ((m.paint.pat == null ? 1 : m.paint.pat) === i ? ' on' : '') + (liveryOk(m, q.need) ? '' : ' lock') + '" data-pn="pat:' + i + '" role="button">' + T(q.name) + '</div>').join('') + '</div></div>' +
        '<div class="pcard" data-gs="num"><h3>' + T('NUMÉRO') + '</h3><div class="chips"><div class="chip" data-pn="num:-1" role="button">−</div><div class="chip on">#' + m.paint.num + '</div><div class="chip" data-pn="num:1" role="button">+</div></div><div class="chips">' + LIVERY.FONTS.map((q, i) => '<div class="chip' + ((m.paint.font | 0) === i ? ' on' : '') + (liveryOk(m, q.need) ? '' : ' lock') + '" data-pn="font:' + i + '" role="button">' + T(q.name) + '</div>').join('') + '</div><div class="swatches">' + LIVERY.NUMCOL.map((c, i) => '<div class="sw' + ((m.paint.ncol | 0) === i ? ' on' : '') + '" style="background:' + hex6(c) + '" data-pn="ncol:' + i + '" role="button" aria-label="' + T('Couleur {n}', { n: i + 1 }) + '"></div>').join('') + '</div></div>' +
        '<div class="pcard" data-gs="parts"><h3>' + T('JANTES ET AILERON') + '</h3><div class="swatches">' + LIVERY.RIMS.map((c, i) => '<div class="sw' + ((m.paint.rim | 0) === i ? ' on' : '') + '" style="background:' + (c < 0 ? 'linear-gradient(135deg,' + hex6(ACCENTS[m.paint.a]) + ' 50%,#9ea3ad 50%)' : hex6(c)) + '" data-pn="rim:' + i + '" role="button" aria-label="' + T('Couleur {n}', { n: i + 1 }) + '"></div>').join('') + '</div><div class="chips">' + LIVERY.WINGS.map((q, i) => '<div class="chip' + ((m.paint.wing | 0) === i ? ' on' : '') + (liveryOk(m, q.need) ? '' : ' lock') + '" data-pn="wing:' + i + '" role="button">' + T(q.name) + '</div>').join('') + '</div></div>' +
        '<div class="pcard" data-gs="stick"><h3>' + T('LOGO') + '</h3><div class="chips"><div class="chip' + (m.paint.logo == null || m.paint.logo < 0 ? ' on' : '') + '" data-pn="logo:-1" role="button">' + T('Sponsor de saison') + '</div>' + LIVERY.BRANDS.map((b, i) => '<div class="chip' + (m.paint.logo === i ? ' on' : '') + '" data-pn="logo:' + i + '" role="button" style="color:' + (m.paint.logo === i || Garage.contrast(parseInt(LIVERY.BCOL[i].slice(1), 16), 0x1a2340) >= 2 ? LIVERY.BCOL[i] : '#dfe5f2') + '">' + b + '</div>').join('') + '</div></div>';
      L.innerHTML += '<div class="pcard" data-gs="save"><h3>' + T('LES ÉCURIES') + '</h3><div class="note">' + T('Renomme les écuries et leurs pilotes, repeins leurs voitures. Ces réglages restent sur ton appareil ; un code permet de les partager.') + '</div><div class="chips"><div class="chip" data-bs="teamed" role="button">' + T('Ouvrir l\'éditeur d\'écuries ▸') + '</div></div></div>';          // audit 8 (lot G)
      R.innerHTML = '<div class="note">' + T('Le modèle de voiture se choisit dans chaque carrière (QG, onglet Voiture). En course rapide, tout le monde a la même voiture.') + '</div>';
    } else if (k === 'special') {
      const m = this.root.meta; $('pnTitle').textContent = T('MODES SPÉCIAUX'); $('pnSub').textContent = T('Défis sans argent ni contrats : médailles bronze, argent et or, enregistrées par circuit.');
      L.innerHTML = '<h3 class="sech" style="margin-top:0">' + T('CIRCUIT') + '</h3><div class="chips">' + TRACK_ORDER.map((id) => '<div class="chip' + (this.spTrack === id ? ' on' : '') + '" data-pn="sptrack:' + id + '" role="button">' + T(TRACKS[id].name) + '</div>').join('') + '</div>' +
        SPECIAL.map((s) => { const md = m.medals[s.id + ':' + this.spTrack] || 0; return '<div class="kcard' + (this.spMode === s.id ? ' on' : '') + '" data-pn="spmode:' + s.id + '" role="button"><b>' + T(s.name) + '</b> <span style="float:right">' + [1, 2, 3].map((q) => '<span class="medal' + (md >= q ? ' m' + md : '') + '"></span>').join('') + '</span><br>' + T(s.desc) + '</div>'; }).join('');
      R.innerHTML = '<div class="pcard"><h3>' + T(SPECIAL.find((s) => s.id === this.spMode).name).toUpperCase() + '</h3><div class="note" style="opacity:.9">' + T(this.specialGoal(this.spMode)) + '</div><div class="btn" style="margin-top:10px" data-pn="spgo" role="button">' + T('LANCER LE DÉFI') + '</div></div>';
    }
  },
  specialGoal(id) {
    const L = lapRef(this.spTrack, DISC[this.raceDiscId] ? this.raceDiscId : 'stock');
    return { ta: T('Or : meilleur tour sous {g} s · Argent : sous {s} s · Bronze : sous {b} s.', { g: (L * 0.92).toFixed(1), s: (L * 0.955).toFixed(1), b: L.toFixed(1) }),
      start: T('Or : être dans les 4 premiers à la fin du tour · Argent : 7 premiers · Bronze : 11 premiers.'), endu: T('Or : podium · Argent : top 8 · Bronze : finir la course.'), rev: T('Or : gagner · Argent : top 4 · Bronze : top 9.') }[id];
  },
  driverCard(id) {
    const cr = this.career, d = cr.drivers[id], ti = Meta.teamOf(id, cr), tm = Meta.team(ti) || TEAMS[0], st = Career.rankOf(cr, id), sk = Math.round(d.skill * 5);
    return '<div class="pcard"><div class="row2"><span><b>#' + this.cars[id].num + ' ' + d.name + '</b>' + (id === cr.rival ? ' <span style="color:#ff8a8a">★ ' + T('rival') + '</span>' : '') + (d.rookie ? ' <span style="color:#7dff9d">' + T('jeune talent') + '</span>' : '') + '</span><em>' + T('{n} ans', { n: d.age }) + '</em></div>' +
      '<div class="row2"><span style="color:' + tm.col + '">' + T(tm.name) + (Concept.on(catDisc(cr).id) ? ' ' + Concept.chips(Concept.forTeam(ti, cr.seed), catDisc(cr).id) : '') + '</span><em><span class="star">' + '★'.repeat(sk) + '<span style="opacity:.25">' + '★'.repeat(5 - sk) + '</span></span></em></div>' +
      '<div class="note" style="margin:0">' + T(TRAITS[d.trait].name) + ' · ' + T(TRAITS[d.trait].desc) + ' · ' + T('{w} victoires, {t} titre(s)', { w: d.wins, t: d.titles }) + ' · ' + T('classé {r}', { r: ord(st) }) + (d.grudge >= Humeur.SEUIL ? ' · <span style="color:#ff8a8a">' + T('n\'a pas oublié votre accrochage') + '</span>' : '') + '</div></div>';
  },
  panelAct(a) {
    if (/^g3\./.test(a)) { Garage.act(this, a); return; }          // R11 : commandes du garage 3D
    const cr = this.career, m = this.root.meta, [k, v] = a.split(':');
    if (k === 'accept') { const changed = Meta.acceptOffer(cr, +v); if (changed) { m.ach.team_change = 1; this.toast(T('Contrat signé : {t}', { t: T(TEAMS[cr.team].name) }), 2400); } this.applyUpgrades(this.player); this.persist(); this.closePanel(); return; }
    if (k === 'focus') cr.rd.focus = v;
    else if (k === 'budget') cr.rd.budget = clamp(+v, 0, 3);
    else if (k === 'hire' && Patron.on(cr)) { if (!this.bossStaff(v)) return; }          // audit 8 (lot G)
    else if (k === 'hire') { const lv = cr.staff[v], pr = STAFF[v].price * (lv + 1); if (lv >= STAFF.max) return; if (cr.money < pr) { this.toast(T('Pas assez d\'argent : il manque {m}', { m: fmtMoney(pr - cr.money) }), 1600); return; } cr.money -= pr; cr.staff[v]++; this.applyUpgrades(this.player); }
    else if (k === 'paint') { if (Ach.paintOk(m, +v)) m.paint.c = +v; else { this.toast(T('Peinture verrouillée'), 1200); return; } this.applyPaint(); }
    else if (k === 'accent') { m.paint.a = +v; this.applyPaint(); }
    else if (k === 'num') { m.paint.num = clamp(m.paint.num + +v, 0, 99); this.applyPaint(); }
    else if (k === 'pat' || k === 'font' || k === 'wing') { const L = k === 'pat' ? LIVERY.PATTERNS : k === 'font' ? LIVERY.FONTS : LIVERY.WINGS, it = L[+v]; if (!it || !liveryOk(m, it.need)) { this.toast(T('Verrouillé : {n}', { n: it && it.need ? T(ACH.find((a) => a.id === it.need).name) : '' }), 1600); return; } m.paint[k] = +v; this.applyPaint(); }
    else if (k === 'ncol' || k === 'rim' || k === 'logo') { m.paint[k] = +v; this.applyPaint(); }
    else if (k === 'nocol') { m.paint[v] = -1; this.applyPaint(); }
    else if (k === 'class') { if (Ach.classOk(m, +v)) { m.klass = +v; this.applyUpgrades(this.player); } else { this.toast(T('Classe verrouillée'), 1200); return; } }
    else if (k === 'sptrack') this.spTrack = v;
    else if (k === 'spmode') this.spMode = v;
    else if (k === 'spgo') { this.panelOpen = false; $('panel').classList.remove('on'); this.panelThen = null; this.startSpecial(this.spMode, this.spTrack); return; }
    this.persist(); this.renderPanel();
  },

  /* ---------- peinture de la voiture du joueur ---------- */
  applyPaint() {
    const m = this.root.meta, p = this.player, P = m.paint, lv = this.playerLivery(), Rl = Garage.rules(this, lv, null, null, false), body = Rl.body, acc = Rl.acc, sig = JSON.stringify(lv) + body + ':' + acc + ':' + P.num + ':' + (p.kind || 'stock') + ':' + CarLOD.lv;
    if (p._paintSig === sig) return; p._paintSig = sig;
    p.color = body; p.accent = acc; p.num = P.num; p.fxPal = null;
    rebuildCar(p, p.kind || 'stock', lv); if (Look.level >= 0) Look.reapply(this);
    if (typeof PitPaint !== 'undefined') PitPaint.paint(this);          // la boîte du joueur prend sa nouvelle couleur
  },

  /* ---------- modes spéciaux ---------- */
  startSpecial(mode, trackId) {
    this.special = { id: mode, track: trackId }; this.setMode('quick'); this.trackOverride = trackId; this.hideTitle();
    this.startRace(); const R = this.race; R.state = 'grid'; R.t = 0; this.hideGarage();
  },
  /* livrée du joueur : motif, jantes, aileron, police et couleur du numéro, logo (sponsor de saison en carrière) */
  playerLivery() {
    const P = this.root.meta.paint, cr = this.mode === 'career' && this.career && this.career.started ? this.career : null, brand = cr && cr.contract ? brandIndex(cr.contract.brand) : -1;
    return { pat: (LIVERY.PATTERNS[P.pat] || LIVERY.PATTERNS[1]).id, rim: LIVERY.RIMS[P.rim] != null ? LIVERY.RIMS[P.rim] : null, wing: P.wing | 0, font: P.font | 0, ncol: LIVERY.NUMCOL[P.ncol] != null ? LIVERY.NUMCOL[P.ncol] : 0xffffff, logo: P.logo >= 0 ? P.logo : brand };
  },
  endSpecial() { if (typeof Duo !== 'undefined' && Duo.on) Duo.stop(this); this.special = null; this.trackOverride = null; },
  /* règlement d'un mode spécial : médaille, record ; aucun argent */
  settleSpecial() {
    const p = this.player, sp = this.special, meta = this.root.meta, out = p.out, rank = out ? 0 : (p.finishPos || p.rank);
    const medal = medalFor(sp.id, { best: p.bestLap, rank, out });
    const key = sp.id + ':' + sp.track, old = meta.medals[key] || 0; if (medal > old) meta.medals[key] = medal;
    const first = medal > old; let gold = false;
    Ach.count(meta, { rank, out, passes: this.passes }, p);
    const got = Ach.check(meta, { rep: { rank, out }, dmg: p.dmg, start: 99, wet: 0, sky: 'day', sim: false, promoLevel: 0, champion: false, seasonsDone: 0, teamChange: false, maxed: false, gold: medal === 3 });
    for (const a of got) this.toast(T('Trophée : {n}', { n: T(a.name) }), 3200);
    this.persist();
    this.report = { special: { id: sp.id, medal, best: p.bestLap, first, rank, out }, rank, out, retired: p.retired, payPos: 0, passes: this.passes, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: this.raceSpent, money: this.profile.money };
  }
});

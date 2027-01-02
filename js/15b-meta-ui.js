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
    $('panel').addEventListener('input', (e) => { const t = e.target; if (t && t.dataset && t.dataset.col) { const hex = parseInt(t.value.slice(1), 16); if (!Ach.freeColOk(this.root.meta, hex))          /* carrosserie ET accent (C24/N-C22 v3) */ { this.toast(T('Teinte réservée : peinture à débloquer'), 1400); return; } this.root.meta.paint[t.dataset.col] = hex; this.applyPaint(); this.persist(); } });          // volet C : pas de contournement des peintures verrouillées par la couleur libre
  },

  /* ---------- récit : une séquence à la fois, jouée en 3D (storyScene, 15zqc-recits-familles.js), avec éventuellement un choix ---------- */
  sceneSt() { const cr = this.career; return cr.rc ? Recit.sync(cr) : Object.assign(histDefaults(), { name: (cr.driver && cr.driver.name) || '', own: Patron.on(cr) ? 1 : 0 }); },          // de quoi jouer une scène dans une carrière sans récit
  storyChain(x, done, n) {
    n = n || 0; const cr = this.career, b = this.mode === 'career' && cr.started && n < 2 ? nextStory(cr, x) : null;
    if (!b) { done(); return; }
    const v = storyView(b, cr, x), suite = (k) => { markStory(cr, b, v.params); this.persist(); this.storyChain(x, done, k); };
    if (b.m && Recit.on(cr) && cr.rc.q.includes('m:' + b.m)) { suite(n); return; }          // le récit raconte ce moment juste après, avec ses mots : une seule scène
    let choix = '';
    this.histPlay(this.sceneSt(), storyScene(b, v, cr, x, (id) => { choix = id; }), () => {
      const m = sponsorCash(cr, choix); if (choix === 'risk') { cr.money += m; Compteurs.trustAdd(cr, -4); this.toast(T('+{m} · l\'écurie attend des résultats', { m: fmtMoney(m) }), 2400); }
      else if (choix === 'safe') { cr.money += m; this.toast(T('+{m}', { m: fmtMoney(m) }), 1600); }
      suite(n + 1);
    });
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
    if (f) f(); else if (this.hubOpen) this.renderHub();
  },
  renderPanel() {
    const k = this.panelKind, cr = this.career, L = $('pnL'), R = $('pnR');
    $('pnSub').textContent = ''; R.innerHTML = ''; $('pnBack').textContent = T(k === 'offers' ? 'PLUS TARD' : 'RETOUR');
    const stars = (v, n) => { const k2 = Math.round(clamp(v, 0, 1) * n); return '<span class="star">' + '★'.repeat(k2) + '<span style="opacity:.25">' + '★'.repeat(n - k2) + '</span></span>'; };
    const bar = (v, cls) => '<div class="bar2 ' + (cls || '') + '"><i style="width:' + Math.round(clamp(v, 0, 1) * 100) + '%"></i></div>';
    const row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>';
    const need = needText;
    if (k === 'team' || k === 'offers') {
      $('pnTitle').textContent = T(k === 'offers' ? 'OFFRES D\'ÉCURIES' : 'ÉCURIE');
      const t = TEAMS[cr.team], dId = catDisc(cr).id, cpt = (i) => Concept.forTeam(i, cr.seed);          // audit 8 (lot A2) : concept de la voiture de chaque écurie
      const dn = (id) => (id ? (cr.drivers[id] ? cr.drivers[id].name : '#' + id) : Career2.nameOf(cr)), mate = cr.drivers[Meta.mateOf(cr)];          // audit 8 (lot A3) : deux pilotes par écurie
      const duo = (i) => '<span class="tdv">' + Meta.teamIds(i, cr).map((id) => (id ? '' : '<b>') + escH(dn(id)) + (id ? '' : '</b>')).join(' · ') + '</span>';
      let h = '<div class="pcard"><h3>' + T('TON ÉCURIE') + '</h3><div class="big" style="color:' + t.col + '">' + T(t.name) + '</div>' + row(T('Force de la voiture'), stars(cr.tr[cr.team], 5)) + (mate && !cr.owner ? row(T('Coéquipier'), escH(mate.name)) : '') +
        (Concept.on(dId) ? '<div class="cptl"><span>' + T('Voiture') + '</span>' + Concept.chips(cpt(cr.team), dId) + '</div><div class="note" style="margin:0 0 4px">' + escH(T('Voiture {c}', { c: Concept.text(cpt(cr.team), dId) })) + '</div>' : '') + (Patron.on(cr) ? row(T('Valeur de l\'écurie'), fmtMoney(Patron.value(cr))) /* audit 8 (lot G) : le patron n'a ni salaire ni contrat */ : row(T('Salaire par course'), fmtMoney(cr.salary)) + row(T('Contrat'), cr.contractLeft > 0 ? T(cr.contractLeft > 1 ? '{n} saisons restantes' : '{n} saison restante', { n: cr.contractLeft }) : T('à renouveler')) + '') + this.trustRow(cr) + '</div>';
      h += '<div class="pcard"><h3>' + T('LES ÉCURIES') + '</h3>' + TEAMS.map((q, i) => '<div class="row2"><span style="color:' + q.col + '">' + (i === cr.team ? '▶ ' : '') + T(q.name) + '</span><em>' + stars(cr.tr[i], 5) + '</em></div>' + '<div class="cptl">' + duo(i) + (Concept.on(dId) ? Concept.chips(cpt(i), dId) : '') + '</div>').join('') +
        (Concept.on(dId) ? '<div class="note">' + T('Chaque voiture a deux qualités et un défaut : selon le circuit, l\'ordre change.') + '</div>' : '') + '</div>';
      L.innerHTML = h;
      if (cr.offers.length) {
        $('pnSub').textContent = T('Choisis une offre ou garde ta situation actuelle.');
        R.innerHTML = '<h3 class="sech" style="margin-top:0">' + T('OFFRES') + '</h3>' + cr.offers.map((o, i) => '<div class="pcard"><div class="big" style="color:' + TEAMS[o.team].col + '">' + T(TEAMS[o.team].name) + (o.renew ? ' · ' + T('renouvellement') : '') + '</div>' + row(T('Force de la voiture'), stars(cr.tr[o.team], 5)) + (Concept.on(dId) ? '<div class="cptl"><span>' + T('Voiture') + '</span>' + Concept.chips(cpt(o.team), dId) + '</div>' : '') + row(T('Salaire par course'), fmtMoney(o.salary)) + row(T('Durée'), T(o.years > 1 ? '{n} saisons' : '{n} saison', { n: o.years })) + (o.bonus ? row(T('Prime de signature'), fmtMoney(o.bonus)) : '') + (o.status ? this.offerExtra(cr, o) : '') + '<div class="btn" style="margin-top:6px" data-pn="accept:' + i + '" role="button">' + T(o.renew ? 'RENOUVELER' : 'SIGNER') + '</div></div>').join('');
      } else R.innerHTML = '<div class="pcard"><div class="note">' + T('Pas d\'offre pour le moment : les écuries te contactent en fin de saison, ou quand ton contrat se termine.') + '</div></div>';
    } else if (k === 'replays') Rejeux.panel(L, R);          // js/15zzzo-replays.js
    else if (k === 'teamed') this.teamEdPanel(L, R);          // audit 8 (lot G) : éditeur d'écuries (15zzzd-ecurie.js)
    else if (k === 'legacy') {
      $('pnTitle').textContent = T('PALMARÈS'); const t = cr.totals;
      let h = '<div class="pcard"><h3>' + T('CARRIÈRE') + '</h3>' + row(T('Courses'), t.races) + row(T('Victoires'), t.wins) + row(T('Podiums'), t.podiums) + row(T('Abandons'), t.dnf) + row(T('Titres'), t.titles) + row(T('Tours courus'), t.laps) + '</div>';
      h += '<div class="pcard"><h3>' + T('SAISONS') + '</h3>' + (cr.hist.length ? '<table class="tbl">' + cr.hist.slice().reverse().map((q) => '<tr><td>S' + q.season + '</td><td>' + T(Career.histDiv(cr, q).name) + '</td><td>' + ord(q.rank) + '</td><td>' + q.pts + ' pts' + (Career.histDiv(cr, q).flat ? '' : q.res === 'promo' ? ' ▲' : q.res === 'releg' ? ' ▼' : '') + '</td></tr>').join('') + '</table>' : '<div class="note">' + T('Aucune saison terminée.') + '</div>') + '</div>';
      L.innerHTML = h;
      const rec = TRACK_ORDER.map((id) => { const r = cr.records[id]; return '<tr><td>' + T(TRACKS[id].name) + '</td><td>' + (r ? fmtTime(r.t) + '</td><td>' + (r.you ? '<b style="color:#ffd23f">' + T('Toi') + '</b>' : escH(r.who)) : '—</td><td>') + '</td></tr>'; }).join('');
      const all = Object.keys(cr.drivers).map((id) => ({ name: cr.drivers[id].name, w: cr.drivers[id].wins, t: cr.drivers[id].titles })).concat(cr.legends.map((q) => ({ name: q.name + ' †', w: q.wins, t: q.titles }))).sort((a, b) => b.t * 10 + b.w - (a.t * 10 + a.w)).slice(0, 6);
      R.innerHTML = '<div class="pcard"><h3>' + T('RECORDS DES CIRCUITS') + '</h3><table class="tbl">' + rec + '</table></div><div class="pcard"><h3>' + T('LÉGENDES DU CHAMPIONNAT') + '</h3><table class="tbl">' + all.map((q) => '<tr><td>' + escH(q.name) + '</td><td>' + q.t + ' ' + T('titre(s)') + '</td><td>' + q.w + ' ' + T('victoire(s)') + '</td></tr>').join('') + '</table></div>';
    } else if (k === 'trophies') {
      const m = this.root.meta, n = ACH.filter((a) => m.ach[a.id]).length; $('pnTitle').textContent = T('TROPHÉES'); $('pnSub').textContent = T('{n} sur {m} débloqués', { n, m: ACH.length });
      const card = (a) => '<div class="acard' + (m.ach[a.id] ? '' : ' lock') + '"><div class="ic">' + (m.ach[a.id] ? '✓' : '🔒') + '</div><div><b>' + T(a.name) + '</b>' + T(a.desc) + (Ach.progress(m, a.id) ? '<br><small>' + Ach.progress(m, a.id) + '</small>' : '') + '</div></div>';
      L.innerHTML = ACH.slice(0, 12).map(card).join(''); R.innerHTML = ACH.slice(12).map(card).join('');
    } else if (k === 'journal') this.journalPanel(L, R);          // la Gazette du paddock (15zzzf-journal.js)
    else if (k === 'paint') {
      const m = this.root.meta, K = m.klass; $('pnTitle').textContent = T('GARAGE');
      L.innerHTML = Kits.card(m) + '<div class="pcard" data-gs="color"><h3>' + T('CARROSSERIE') + '</h3><div class="swatches">' + PAINTS.map((p, i) => '<div class="sw' + (m.paint.c === i ? ' on' : '') + (Ach.paintOk(m, i) ? '' : ' lock') + '" style="background:' + hex6(p.c) + '" data-pn="paint:' + i + '" role="button" aria-label="' + T('Couleur {n}', { n: i + 1 }) + '"></div>').join('') + '</div>' + (PAINTS.every((p, i) => Ach.paintOk(m, i)) ? '' : '<div class="note">' + T('À débloquer : {l}', { l: PAINTS.filter((p, i) => !Ach.paintOk(m, i)).map((p) => need(p.need)).filter((v, i, a) => a.indexOf(v) === i).join(' · ') }) + '</div>') + '</div>' +
        '<div class="pcard" data-gs="color"><h3>' + T('ACCENT') + '</h3><div class="swatches">' + ACCENTS.map((c, i) => '<div class="sw' + (m.paint.a === i ? ' on' : '') + '" style="background:' + hex6(c) + '" data-pn="accent:' + i + '" role="button" aria-label="' + T('Couleur {n}', { n: i + 1 }) + '"></div>').join('') + '</div></div>' +
        '<div class="pcard" data-gs="color"><h3>' + T('COULEURS LIBRES') + '</h3>' + (liveryOk(m, 'first_finish') ? '<div class="chips"><label class="colpick">' + T('Carrosserie') + ' <input type="color" data-col="bc" value="' + hex6(m.paint.bc >= 0 ? m.paint.bc : PAINTS[m.paint.c].c) + '"></label><label class="colpick">' + T('Accent') + ' <input type="color" data-col="ac" value="' + hex6(m.paint.ac >= 0 ? m.paint.ac : ACCENTS[m.paint.a]) + '"></label><div class="chip" data-pn="nocol:bc" role="button">' + T('Palette') + '</div></div>' : '<div class="note">' + T('Se débloque après ta première arrivée.') + '</div>') + '</div>' +
        '<div class="pcard" data-gs="color"><h3>' + T('MOTIF') + '</h3><div class="chips">' + LIVERY.PATTERNS.map((q, i) => '<div class="chip' + ((m.paint.pat == null ? 1 : m.paint.pat) === i ? ' on' : '') + (liveryOk(m, q.need) ? '' : ' lock') + '" data-pn="pat:' + i + '" role="button">' + T(q.name) + '</div>').join('') + '</div></div>' +
        '<div class="pcard" data-gs="num"><h3>' + T('NUMÉRO') + '</h3><div class="chips"><div class="chip" data-pn="num:-1" role="button">−</div><div class="chip on">#' + m.paint.num + '</div><div class="chip" data-pn="num:1" role="button">+</div></div><div class="chips">' + LIVERY.FONTS.map((q, i) => '<div class="chip' + ((m.paint.font | 0) === i ? ' on' : '') + (liveryOk(m, q.need) ? '' : ' lock') + '" data-pn="font:' + i + '" role="button">' + T(q.name) + '</div>').join('') + '</div><div class="swatches">' + LIVERY.NUMCOL.map((c, i) => '<div class="sw' + ((m.paint.ncol | 0) === i ? ' on' : '') + '" style="background:' + hex6(c) + '" data-pn="ncol:' + i + '" role="button" aria-label="' + T('Couleur {n}', { n: i + 1 }) + '"></div>').join('') + '</div></div>' +
        '<div class="pcard" data-gs="parts"><h3>' + T('JANTES ET AILERON') + '</h3><div class="swatches">' + LIVERY.RIMS.map((c, i) => '<div class="sw' + ((m.paint.rim | 0) === i ? ' on' : '') + '" style="background:' + (c < 0 ? 'linear-gradient(135deg,' + hex6(ACCENTS[m.paint.a]) + ' 50%,#9ea3ad 50%)' : hex6(c)) + '" data-pn="rim:' + i + '" role="button" aria-label="' + T('Couleur {n}', { n: i + 1 }) + '"></div>').join('') + '</div><div class="chips">' + LIVERY.WINGS.map((q, i) => '<div class="chip' + ((m.paint.wing | 0) === i ? ' on' : '') + (liveryOk(m, q.need) ? '' : ' lock') + '" data-pn="wing:' + i + '" role="button">' + T(q.name) + '</div>').join('') + '</div></div>' +
        '<div class="pcard" data-gs="stick"><h3>' + T('LOGO') + '</h3><div class="chips"><div class="chip' + (m.paint.logo == null || m.paint.logo < 0 ? ' on' : '') + '" data-pn="logo:-1" role="button">' + T('Sponsor de saison') + '</div>' + MARQUES.map((b, i) => '<div class="chip mqc' + (m.paint.logo === i ? ' on' : '') + '" data-pn="logo:' + i + '" role="button" aria-label="' + b.n + '">' + Marques.html(i) + '</div>').join('') + '</div></div>';
      L.innerHTML += '<div class="pcard" data-gs="save"><h3>' + T('LES ÉCURIES') + '</h3><div class="note">' + T('Renomme les écuries et leurs pilotes, repeins leurs voitures. Ces réglages restent sur ton appareil ; un code permet de les partager.') + '</div><div class="chips"><div class="chip" data-bs="teamed" role="button">' + T('Ouvrir l\'éditeur d\'écuries ▸') + '</div></div></div>';          // audit 8 (lot G)
    } else if (k === 'special') {
      const m = this.root.meta; $('pnTitle').textContent = T('MODES SPÉCIAUX'); $('pnSub').textContent = T('Défis sans argent ni contrats : des médailles à gagner sur chaque circuit.');
      L.innerHTML = '<h3 class="sech" style="margin-top:0">' + T('CIRCUIT') + '</h3><div class="chips">' + TRACK_ORDER.map((id) => '<div class="chip' + (this.spTrack === id ? ' on' : '') + '" data-pn="sptrack:' + id + '" role="button">' + T(TRACKS[id].name) + '</div>').join('') + '</div>' +
        SPECIAL.map((s) => { const md = m.medals[s.id + ':' + this.spTrack] || 0; return '<div class="kcard' + (this.spMode === s.id ? ' on' : '') + '" data-pn="spmode:' + s.id + '" role="button"><b>' + T(s.name) + '</b> <span style="float:right">' + (s.id === 'ta' ? [1, 2, 3, 4] : [1, 2, 3]).map((q) => '<span class="medal' + (md >= q ? ' m' + q : '') + '"></span>').join('') + '</span><br>' + T(s.desc) + '</div>'; }).join('');
      R.innerHTML = '<div class="pcard"><h3>' + T(SPECIAL.find((s) => s.id === this.spMode).name).toUpperCase() + '</h3><div class="note" style="opacity:.9">' + T(this.specialGoal(this.spMode)) + '</div>' + (m.medals[this.spMode + ':' + this.spTrack] ? '<div class="note">' + T('Médaille gagnée avec : {c}', { c: MedalCfg.text(m, this.spMode + ':' + this.spTrack) }) + '</div>' : '<div class="note">' + T('Tes aides et flashbacks restent libres ; ils seront affichés à côté de la médaille.') + '</div>') + '<div class="btn" style="margin-top:10px" data-pn="spgo" role="button">' + T('LANCER LE DÉFI') + '</div></div>';
    }
  },
  specialGoal(id) {
    const g = (m) => ttGoal(m, this.spTrack, DISC[this.raceDiscId] ? this.raceDiscId : 'stock').toFixed(1);
    return { ta: T('Platine : meilleur tour sous {p} s · Or : sous {g} s · Argent : sous {s} s · Bronze : sous {b} s.', { p: g(4), g: g(3), s: g(2), b: g(1) }),
      start: T('Or : être dans les 4 premiers à la fin du tour · Argent : 7 premiers · Bronze : 11 premiers.'), endu: T('Or : podium · Argent : top 8 · Bronze : finir la course.'), rev: T('Or : gagner · Argent : top 4 · Bronze : top 9.') }[id];
  },
  panelAct(a) {
    if (/^g3\./.test(a)) { Garage.act(this, a); return; }          // R11 : commandes du garage 3D
    if (/^rj\./.test(a)) { Rejeux.act(a); return; }
    const cr = this.career, m = this.root.meta, [k, v] = a.split(':');
    if (k === 'accept') { const changed = Meta.acceptOffer(cr, +v); if (changed) { m.ach.team_change = 1; this.toast(T('Contrat signé : {t}', { t: T(TEAMS[cr.team].name) }), 2400); } this.applyUpgrades(this.player); this.persist(); this.closePanel(); return; }
    if (k === 'jr') { this.jSel = +v; this.renderPanel(this.panel); return; }          // une ancienne édition du journal
    if (k === 'paint') { if (Ach.paintOk(m, +v)) m.paint.c = +v; else { this.toast(T('Peinture verrouillée'), 1200); return; } this.applyPaint(); }
    else if (k === 'accent') { m.paint.a = +v; this.applyPaint(); }
    else if (k === 'num') { m.paint.num = clamp(m.paint.num + +v, 0, 99); this.applyPaint(); }
    else if (k === 'pat' || k === 'font' || k === 'wing') { const L = k === 'pat' ? LIVERY.PATTERNS : k === 'font' ? LIVERY.FONTS : LIVERY.WINGS, it = L[+v]; if (!it || !liveryOk(m, it.need)) { this.toast(T('Verrouillé : {n}', { n: it && it.need ? needText(it.need) : '' }), 1600); return; } m.paint[k] = +v; this.applyPaint(); }
    else if (k === 'ncol' || k === 'rim' || k === 'logo') { m.paint[k] = +v; this.applyPaint(); }
    else if (k === 'nocol') {          /* C24 v3 : avertissement avant de perdre les couleurs libres (deux appuis) */
      if (m.paint.bc < 0 && m.paint.ac < 0) { this.toast(T('Aucune couleur libre à effacer'), 1400); return; }
      if (!this._nocolAsk || Date.now() - this._nocolAsk > 4000) { this._nocolAsk = Date.now(); this.toast(T('Effacer tes couleurs libres (carrosserie et accent) ? Appuie encore sur Palette pour confirmer.'), 3600); return; }
      this._nocolAsk = 0; m.paint.bc = -1; m.paint.ac = -1; this.applyPaint(); this.toast(T('Couleurs libres effacées : retour à la palette'), 1800);
    }
    else if (k === 'class') { if (Ach.classOk(m, +v)) { m.klass = +v; this.applyUpgrades(this.player); } else { this.toast(T('Classe verrouillée'), 1200); return; } }
    else if (k === 'sptrack') this.spTrack = v;
    else if (k === 'spmode') this.spMode = v;
    else if (k === 'spgo') { this.panelOpen = false; $('panel').classList.remove('on'); this.panelThen = null; this.startSpecial(this.spMode, this.spTrack); return; }
    this.persist(); this.renderPanel();
  },

  /* ---------- peinture de la voiture du joueur ---------- */
  applyPaint() {
    const m = this.root.meta, p = this.player, P = m.paint; if (Garage.on(this) && this.race.state === 'menu') p.kind = Garage.kind(this);          // au garage, la voiture montrée est celle de la catégorie choisie
    const lv = this.playerLivery(p.kind || 'stock'), Rl = Garage.rules(this, lv, null, null, false), body = Rl.body, acc = Rl.acc, sig = JSON.stringify(lv) + body + ':' + acc + ':' + Marques.car(p, lv) + ':' + this.carNum(p) + ':' + (p.kind || 'stock') + ':' + CarLOD.lv + (this.fond ? ':fond' : '');
    if (p._paintSig === sig) return; p._paintSig = sig;
    p.color = body; p.accent = acc; p.num = this.carNum(p); p.fxPal = null;
    if (this.fond) {          // derrière un menu : le garage construit sa propre voiture, d'après ce qui suit ; celle de la course attend le lancement (Game.prepare)
      const k = p.kind || 'stock'; p.vide = true; p.attend = null; p.kind = k; p.mdl = lv && lv.mdl != null ? Modeles.any(k, lv.mdl) : Modeles.forCar(k, p, this); p.livery = lv || null; p.spo = Marques.car(p); setVehDim(p, k); return;
    }
    rebuildCar(p, p.kind || 'stock', lv); if (Look.level >= 0) Look.reapply(this);
    if (typeof PitPaint !== 'undefined') PitPaint.paint(this);          // la boîte du joueur prend sa nouvelle couleur
  },

  /* ---------- modes spéciaux ---------- */
  startSpecial(mode, trackId) {
    this.special = { id: mode, track: trackId }; this.setMode('quick'); this.trackOverride = trackId; this.hideTitle();
    this.startRace(); const R = this.race; R.state = 'grid'; R.t = 0;
  },
  /* livrée du joueur : motif, jantes, aileron, police et couleur du numéro, logo (sponsor de saison en carrière) ; kind : silhouette, pour le modèle de voiture (05s-modeles.js) */
  playerLivery(kind) {
    const P = this.root.meta.paint, cr = this.mode === 'career' && this.career && this.career.started ? this.career : null, brand = cr && cr.contract ? Marques.of(cr.contract.brand) : -1;
    return { pat: (LIVERY.PATTERNS[P.pat] || LIVERY.PATTERNS[1]).id, rim: LIVERY.RIMS[P.rim] != null ? LIVERY.RIMS[P.rim] : null, wing: P.wing | 0, font: P.font | 0, ncol: LIVERY.NUMCOL[P.ncol] != null ? LIVERY.NUMCOL[P.ncol] : 0xffffff, logo: P.logo >= 0 ? P.logo : brand, mdl: Modeles.mine(this, kind) };
  },
  endSpecial() { if (typeof Duo !== 'undefined' && Duo.on) Duo.stop(this); this.special = null; this.trackOverride = null; },
  /* règlement d'un mode spécial : médaille, record ; aucun argent */
  settleSpecial() {
    const p = this.player, sp = this.special, meta = this.root.meta, out = p.out, rank = out ? 0 : (p.finishPos || p.rank);
    const medal = sp.essai ? 0 : medalFor(sp.id, { best: p.bestLap, rank, out });
    const key = sp.gk ? ttKey(sp.gk) : sp.id + ':' + sp.track, old = meta.medals[key] || 0; if (medal > old) meta.medals[key] = medal;
    const first = medal > old; let gold = false;
    Ach.count(meta, { rank, out, passes: this.passes }, p);
    const got = Ach.check(meta, { rep: { rank, out }, dmg: p.dmg, start: 99, wet: 0, sky: 'day', sim: false, promoLevel: 0, champion: false, seasonsDone: 0, teamChange: false, maxed: false, gold: medal >= 3, plat: medal === 4 });
    for (const a of got) this.toast(T('Trophée : {n}', { n: T(a.name) }), 3200);
    this.persist();
    this.report = { special: { id: sp.id, medal, best: p.bestLap, first, rank, out }, rank, out, retired: p.retired, payPos: 0, passes: this.passes, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: this.raceSpent, money: this.profile.money };
  }
});

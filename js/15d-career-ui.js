'use strict';
/* =====================================================================
   9f. CARRIÈRE (suite) — écrans : création du pilote, fiche pilote (compétences, fans, retraite, écurie), messagerie,
   sponsor de saison, interviews, Hall of Fame, garage en arbre
   ===================================================================== */
Object.assign(Game, {
  /* ---------- création du pilote (écran NOUVELLE CARRIÈRE) ---------- */
  ncDriver: null,
  renderDriverForm() {
    const d = this.ncDriver || (this.ncDriver = Career2.defaults().driver), sw = (k, i, cur) => KIT_COLS.map((c) => '<i class="sw' + (c === cur ? ' on' : '') + '" style="background:' + hex6(c) + '" data-kit="' + k + ':' + i + ':' + c + '"></i>').join('');
    let h = '<div class="dform"><label>' + T('Nom du pilote') + '<input id="ncName" maxlength="20" autocomplete="off" value="' + (d.name || '').replace(/"/g, '') + '" placeholder="' + T('Ton nom') + '"></label>';
    h += '<label>' + T('Nationalité') + '<select id="ncNat">' + NATS.map((n) => '<option value="' + n[0] + '"' + (n[0] === d.nat ? ' selected' : '') + '>' + T(n[1]) + '</option>').join('') + '</select></label>';
    h += '<label>' + T('Numéro') + '<input id="ncNum" type="number" min="0" max="99" value="' + d.num + '"></label></div>';
    h += '<div class="kit"><div class="kitprev">' + this.helmetSvg(d.helmet, 54) + '</div><div><div class="kitl">' + T('CASQUE') + '</div><div class="swatches">' + sw('h', 0, d.helmet[0]) + '</div><div class="swatches">' + sw('h', 1, d.helmet[1]) + '</div>';
    h += '<div class="chips">' + HELMET_PAT.map((p, i) => '<div class="chip' + (d.helmet[2] === i ? ' on' : '') + '" data-kit="p:2:' + i + '" role="button">' + T(p) + '</div>').join('') + '</div>';
    h += '<div class="kitl">' + T('COMBINAISON') + '</div><div class="swatches">' + sw('s', 0, d.suit[0]) + '</div><div class="swatches">' + sw('s', 1, d.suit[1]) + '</div></div></div>';
    $('ncDriver').innerHTML = h;
  },
  readDriverForm() {
    const d = this.ncDriver; if (!d) return;
    const n = $('ncName'), nat = $('ncNat'), num = $('ncNum');
    if (n) d.name = n.value.replace(/[<>]/g, '').trim().slice(0, 20); if (nat) d.nat = nat.value; if (num) d.num = clamp(Math.round(+num.value || 0), 0, 99);
  },
  kitAct(v) {
    this.readDriverForm(); const [k, i, c] = v.split(':'), d = this.ncDriver;
    if (k === 'h') d.helmet[+i] = +c; else if (k === 's') d.suit[+i] = +c; else if (k === 'p') d.helmet[2] = +c;
    this.renderDriverForm();
  },
  /* casque dessiné en SVG : deux couleurs + motif */
  helmetSvg(hm, size) {
    const a = hex6(hm[0]), b = hex6(hm[1]), p = hm[2] | 0, s = size || 48;
    const pat = [ '', '<rect x="22" y="2" width="8" height="44" fill="' + b + '"/>', '<path d="M2 18h8v8H2zM18 18h8v8h-8zM34 18h8v8h-8zM10 26h8v8h-8zM26 26h8v8h-8zM42 26h8v8h-8z" fill="' + b + '"/>',
      '<path d="M30 4 18 24h10l-8 20 18-26H28z" fill="' + b + '"/>', '<path d="M14 12l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5zM36 20l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z" fill="' + b + '"/>', '<path d="M4 40c6-10 4-18 12-22-2 8 4 10 6 4 4 8 10 6 10-2 6 6 8 12 6 20z" fill="' + b + '"/>'][p] || '';
    return '<svg viewBox="0 0 52 48" width="' + s + '" height="' + Math.round(s * 0.92) + '" aria-hidden="true"><defs><clipPath id="hc' + p + '"><path d="M4 30C4 14 14 3 28 3s22 10 22 25v12H4z"/></clipPath></defs><path d="M4 30C4 14 14 3 28 3s22 10 22 25v12H4z" fill="' + a + '" stroke="#0b1020" stroke-width="2"/><g clip-path="url(#hc' + p + ')">' + pat + '</g><path d="M26 16h24v12H30c-3 0-4-2-4-4z" fill="#1b2540" stroke="#0b1020" stroke-width="2"/></svg>';
  },
  /* ---------- fiche pilote, messagerie, sponsor, Hall of Fame (panneaux supplémentaires) ---------- */
  renderCareer2Panel(k, L, R) {
    const cr = this.career, row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>', bar = (v) => '<div class="bar2"><i style="width:' + Math.round(clamp(v, 0, 1) * 100) + '%"></i></div>';
    if (k === 'driver') {
      const d = cr.driver, nat = NATS.find((n) => n[0] === d.nat);
      $('pnTitle').textContent = T('PILOTE');
      let h = '<div class="pcard"><div class="kit"><div class="kitprev">' + this.helmetSvg(d.helmet, 64) + '</div><div><div class="big">#' + d.num + ' ' + Career2.nameOf(cr) + '</div><div class="note">' + T(nat ? nat[1] : '') + ' · ' + T('{n} ans', { n: cr.age }) + ' · ' + T('Saison {s}', { s: cr.season }) + '</div></div></div>';
      h += row(T('Fans'), fmtInt(cr.fans)) + row(T('Réputation'), Math.round(cr.rep) + ' / 100') + row(T('Moral de l\'écurie'), Math.round(cr.sat) + ' / 100') + row(T('Revenus des produits dérivés'), fmtMoney(Career2.merch(cr)) + ' ' + T('par course')) + row(T('Interviews données'), cr.interviews) + '</div>';
      if (cr.owner) h += '<div class="pcard"><h3>' + T('TON ÉCURIE') + '</h3><div class="big">' + cr.owner.name + '</div>' + row(T('Depuis la saison'), cr.owner.since) + row(T('Force de la voiture'), Math.round(cr.ownTr * 100) + ' %') + row(T('Coéquipier'), cr.owner.mate && cr.drivers[cr.owner.mate] ? cr.drivers[cr.owner.mate].name + ' (' + fmtMoney(Career2.mateSalary(cr)) + ' / ' + T('course') + ')' : T('aucun')) + '</div>';
      else if (Career2.canFound(cr)) h += '<div class="pcard"><h3>' + T('TA PROPRE ÉCURIE') + '</h3><div class="note">' + T('Champion en division reine : tu peux fonder ton écurie. Plus de salaire, mais tous les gains et les sponsors sont pour toi, et tu choisis ton coéquipier.') + '</div><div class="btn" data-pn="found" role="button">' + T('FONDER MON ÉCURIE') + '</div></div>';
      if (Pilote.on(cr)) h += this.pilotSeasonsHtml();          // R5 : statistiques par saison et totales
      if (Career2.canRetire(cr)) h += '<div class="pcard"><h3>' + T('RETRAITE') + '</h3><div class="note">' + T('Mettre fin à ta carrière : ton bilan entre au Hall of Fame, tes déblocages sont conservés.') + '</div><div class="btn small" data-pn="retire" role="button">' + (this._retireAsk ? T('CONFIRMER LA RETRAITE ?') : T('PRENDRE MA RETRAITE')) + '</div></div>';
      L.innerHTML = h;
      let s = '<h3 class="sech" style="margin-top:0">' + T('COMPÉTENCES') + '</h3>';
      for (const sk of SKILLS) { const xp = cr.xp[sk.id] || 0, lv = Career2.lvl(xp), nx = XP_LV[Math.min(lv + 1, 5)], pv = XP_LV[lv]; s += '<div class="pcard"><div class="row2"><span><b>' + T(sk.name) + '</b></span><em>' + T('Niv. {l}/{m}', { l: lv, m: 5 }) + '</em></div>' + bar(lv >= 5 ? 1 : (xp - pv) / (nx - pv)) + '<div class="note">' + T(sk.hint) + '</div></div>'; }
      R.innerHTML = s;
    } else if (k === 'inbox') {
      $('pnTitle').textContent = T('MESSAGES'); $('pnSub').textContent = T('{n} non lus', { n: Career2.unread(cr) });
      L.innerHTML = cr.inbox.length ? cr.inbox.map((m) => '<div class="pcard mail' + (m.read ? '' : ' new') + '"><div class="row2"><span><b>' + T(m.from, m.p) + '</b></span><em>' + T('S{s} · M{r}', { s: m.s, r: m.r }) + '</em></div><div class="big2">' + T(m.subj, m.p) + '</div><div class="note">' + T(m.body, m.p) + '</div></div>').join('') : '<div class="pcard"><div class="note">' + T('Aucun message pour le moment.') + '</div></div>';
      for (const m of cr.inbox) m.read = true; this.persist(); this.syncInboxBadge();
    } else if (k === 'sponsor') {
      $('pnTitle').textContent = T('SPONSOR DE SAISON'); $('pnSub').textContent = T('Son logo sera sur ta voiture toute la saison.');
      L.innerHTML = cr.sponsorOffers.map((o, i) => '<div class="pcard"><div class="big" style="color:' + Ecuries.uiCol(parseInt(o.col.slice(1), 16) || 0) + '">' + o.brand + '</div>' + row(T('Par course'), fmtMoney(o.per)) + row(T('Objectif de saison'), Career.contractText(o.id, o.target)) + row(T('Prime si réussi'), fmtMoney(o.reward)) + '<div class="note">' + T(['Prudent : objectif facile', 'Équilibré', 'Ambitieux : objectif difficile, gros gains'][o.risk]) + '</div><div class="btn" data-pn="spons:' + i + '" role="button">' + T('SIGNER') + '</div></div>').join('');
    } else if (k === 'hall') {
      $('pnTitle').textContent = T('HALL OF FAME');
      L.innerHTML = this.hallHtml();
    }
  },
  hallHtml() {
    const H = this.career.hall || [], row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>';
    return '<h3 class="sech">' + T('HALL OF FAME') + '</h3>' + (H.length ? H.map((e, i) => '<div class="pcard"><div class="row2"><span><b>' + (i + 1) + '. #' + e.num + ' ' + e.name + '</b></span><em>' + T('{n} pts d\'héritage', { n: e.legacy }) + '</em></div>' + row(T('Titres · victoires · podiums'), e.titles + ' · ' + e.wins + ' · ' + e.podiums) + row(T('Saisons · fans'), e.seasons + ' · ' + fmtInt(e.fans)) + (e.owner ? row(T('Écurie fondée'), e.owner) : '') + '</div>').join('') : '<div class="pcard"><div class="note">' + T('Personne au Hall of Fame : une carrière se termine quand tu prends ta retraite (dès 30 ans ou 12 saisons).') + '</div></div>');
  },
  career2Act(a) {
    const cr = this.career;
    if (a.startsWith('spons:')) { const k = Career2.pickSponsor(cr, +a.slice(6)); if (k) { this.toast(T('Contrat signé : {t}', { t: k.brand }), 2000); this.persist(); this.closePanel(); } return true; }
    if (a === 'found') {
      const pool = Object.keys(cr.drivers).map(Number).sort((x, y) => cr.drivers[y].skill - cr.drivers[x].skill), mate = pool[Math.min(pool.length - 1, 6 + ((cr.seed + cr.season) % 6))];
      Career2.found(cr, '', mate); this.persist(); this.toast(T('Écurie fondée : {n}', { n: cr.owner.name }), 2400); this.renderPanel(); return true;
    }
    if (a === 'retire') {
      if (!this._retireAsk) { this._retireAsk = true; this.renderPanel(); setTimeout(() => { this._retireAsk = false; }, 4000); return true; }
      this._retireAsk = false; const e = Career2.retire(cr, cr); this.persist();
      this.panelThen = null; this.closePanel(); this.hideHub(); this.openPanel('hall', () => this.showTitle()); this.toast(T('{n} entre au Hall of Fame ({p} pts)', { n: e.name, p: e.legacy }), 3200); return true;
    }
    return false;
  },
  syncInboxBadge() { const b = document.querySelector('[data-hub="inbox"]'); if (b && this.career) { const n = Career2.unread(this.career); b.dataset.n = n || ''; b.classList.toggle('badge', n > 0); } },
  /* ---------- interview après la course ---------- */
  showInterview(r, done) {
    const cr = this.career, iv = Career2.interview(cr, r);
    $('stTitle').textContent = T('INTERVIEW'); $('stText').textContent = T(iv.q, iv.p);
    const tones = ['Modeste', 'Provocateur', 'Diplomate'];
    $('stBtns').innerHTML = iv.a.map((t, i) => '<div class="btn alt iv" data-ch="' + i + '" role="button"><small>' + T(tones[i]) + '</small>' + T(t, iv.p) + '</div>').join('') + '<div class="btn alt" data-ch="pass" role="button">' + T('PASSER') + '</div>';
    $('stBtns').onpointerdown = (e) => {
      const c = e.target.closest ? e.target.closest('[data-ch]') : null; if (!c) return; e.preventDefault();
      if (c.dataset.ch === 'pass') { $('story').classList.remove('on'); this.storyOpen = false; done(); return; }
      const fx = Career2.answer(cr, iv, +c.dataset.ch);
      const parts = []; if (fx.rep) parts.push(T('Réputation {v}', { v: (fx.rep > 0 ? '+' : '') + fx.rep })); if (fx.fans) parts.push(T('Fans +{v} %', { v: Math.round(fx.fans * 100) })); if (fx.sat) parts.push(T('Écurie {v}', { v: (fx.sat > 0 ? '+' : '') + fx.sat })); if (fx.heat) parts.push(T('Rivalité +{v}', { v: fx.heat }));
      if (fx.ended) { parts.push(T('Réconciliation avec ton rival')); Career2.mail(cr, cr.drivers[cr.rival] ? cr.drivers[cr.rival].name : 'Rival', 'Paix des braves', 'Merci pour tes mots. On se bat sur la piste, plus ailleurs.'); }
      if (parts.length) this.toast(parts.join(' · '), 2400);
      this.persist(); $('story').classList.remove('on'); this.storyOpen = false; done();
    };
    this.storyOpen = true; $('story').classList.add('on');
  }
});

/* ---------- branchements sur le jeu existant ---------- */
(() => {
  const G = Game;
  /* fiches supplémentaires dans les panneaux */
  const rp = G.renderPanel;
  G.renderPanel = function () { const k = this.panelKind; if (k === 'driver' || k === 'inbox' || k === 'sponsor' || k === 'hall') { $('pnSub').textContent = ''; $('pnR').innerHTML = ''; $('pnBack').textContent = T('RETOUR'); this.renderCareer2Panel(k, $('pnL'), $('pnR')); return; } return rp.call(this); };
  const pa = G.panelAct;
  G.panelAct = function (a) { if (this.career2Act(a)) return; return pa.call(this, a); };
  /* garage en arbre : au niveau 3, on choisit une voie */
  const rg = G.renderGarage;
  G.renderGarage = function () {
    rg.call(this);
    const pr = this.profile, br = pr.br || (pr.br = { engine: 0, tires: 0, body: 0, crew: 0 });
    for (const k of ['engine', 'tires', 'body', 'crew']) {
      const b = $('gUp').querySelector('.buy[data-cat="' + k + '"]'); if (!b) continue; const card = b.closest('.card'), l = pr.up[k], B = BRANCHES[k];
      if (br[k]) { const t = card.querySelector('.ct b'); if (t) t.insertAdjacentHTML('beforeend', ' <span class="brn">· ' + T(B[br[k] - 1].name) + '</span>'); card.insertAdjacentHTML('beforeend', '<div class="cd brx" data-brx="' + k + '" role="button">' + T('Changer de voie (retour au niveau 2)') + '</div>'); }
      else if (l === 2) {
        const tag = this.upTag(k, l), can = tag.can;
        b.outerHTML = B.map((o, i) => '<div class="buy br' + (can ? '' : ' no') + '" data-cat="' + k + '" data-br="' + (i + 1) + '" role="button"><b>' + T(o.name) + '</b> · ' + tag.txt + '<small>' + T(o.hint) + '</small></div>').join('');
      }
    }
  };
  const buy = G.buy;
  G.buy = function (cat, brn) {
    const pr = this.profile, br = pr.br || (pr.br = { engine: 0, tires: 0, body: 0, crew: 0 });
    if (pr.up[cat] === 2 && !br[cat]) { if (!brn) return false; br[cat] = +brn; const ok = buy.call(this, cat); if (!ok) br[cat] = 0; else { br[cat] = +brn; this.applyUpgrades(this.player); this.persist(); this.renderGarage(); } return ok; }
    return buy.call(this, cat);
  };
  G.resetBranch = function (cat) { const pr = this.profile; if (!pr.br || !pr.br[cat]) return; pr.br[cat] = 0; pr.up[cat] = Math.min(pr.up[cat], 2); this.applyUpgrades(this.player); this.persist(); this.renderGarage(); };
})();

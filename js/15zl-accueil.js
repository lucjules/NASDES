'use strict';
/* =====================================================================
   15zl. NAVIGATION 2027 (plan, lot 1) : l'accueil a une porte HISTOIRE ; les carrières déménagent dans le hub Histoire
   sous le nom « Saison personnalisée » (elles ne comptent pas dans l'histoire, mais restent de vraies carrières) ;
   l'ancienne histoire en 8 chapitres (Course rapide › Histoire) devient « Anciens chapitres », dans le hub.
   Rien n'est supprimé : les écrans de carrière et de chapitres sont les mêmes, seule leur porte d'entrée change.
   Le hub reçoit plus tard (lot 6, 15zn-histoire-ecrans.js) les emplacements d'histoire : Game.storyCards() les dessine.
   ===================================================================== */
{ const i = QUICK_TABS.findIndex((t) => t[0] === 'story'); if (i >= 0) QUICK_TABS.splice(i, 1); }          // Course rapide : 7 onglets
QUICK_TITLES.story = 'ANCIENS CHAPITRES';

(() => {
  const G = Game;
  const HELMET = '<svg viewBox="0 0 64 40" aria-hidden="true"><path class="road" d="M2 38C18 30 24 22 30 14S44 4 62 3"/><path class="flag" d="M46 2v14M46 3h10v6H46"/></svg>';
  const chaptersDone = () => { const s = G.root.meta.story; return s ? Math.min(s.u || 0, CHAPTERS.length) : 0; };
  const customList = () => Save.careers().filter((c) => !c.storySlot);          // les carrières-filles de l'histoire (lot 6, champ `storySlot` ; `story` et `hist` sont déjà pris : journal et palmarès d'une carrière) n'apparaissent pas ici

  Object.assign(G, {
    storyHubOpen: false,
    /* ---------- hub Histoire ---------- */
    showStory() {
      this.endSpecial(); this.hideTitle(); this.hideCareers(); this.hideQuick(); if (this.hideNewc) this.hideNewc(); if (this.hideHub) this.hideHub();
      $('results').classList.remove('on'); this.storyHubOpen = true; this.syncMenu(); this.renderStory(); $('storyHub').classList.add('on');
    },
    hideStory() { if (!this.storyHubOpen) return; this.storyHubOpen = false; $('storyHub').classList.remove('on'); this.syncMenu(); },
    /* cartes d'histoire : remplacées au lot 6 par les vrais emplacements */
    storyCards() {
      return '<div class="shcard shmain off" role="note"><div class="shart">' + HELMET + '</div><div class="shtxt"><b>' + T('MON HISTOIRE') + '</b><span>' +
        T('Trois saisons de karting, puis un choix qui décide de ta carrière : l\'ovale ou la vitesse.') + '</span><small>' + T('Arrive bientôt') + '</small></div></div>';
    },
    renderStory() {
      const n = customList().length, done = chaptersDone();
      const custom = '<div class="shcard" data-sh="custom" role="button"><b>' + T('SAISON PERSONNALISÉE') + '</b><span>' + T('Une saison à part, dans la catégorie de ton choix. Elle ne compte pas dans ton histoire.') + '</span><small>' +
        (n ? (n > 1 ? T('{n} saisons en cours', { n }) : T('1 saison en cours')) : T('Aucune saison pour l\'instant')) + '</small></div>';
      const old = '<div class="shcard" data-sh="chapters" role="button"><b>' + T('ANCIENS CHAPITRES') + '</b><span>' + T('Les 8 chapitres d\'origine : du kart de location à la finale, avec Odile et Téo.') + '</span><small>' +
        T('{n} / {t} chapitres débloqués', { n: done, t: CHAPTERS.length }) + '</small></div>';
      $('shBody').innerHTML = '<div class="shgrid"><div class="shstories">' + this.storyCards() + '</div><div class="shside">' + custom + old + '</div></div>';
      $('shSub').textContent = this.storySub ? this.storySub() : '';
    },
    storyAct(k, el) {
      if (k === 'custom') { this.hideStory(); this._fromHub = true; this.showCareers(); return; }
      if (k === 'chapters') { this.hideStory(); this.showQuick('story'); return; }
    },
    /* Entrée sur l'accueil : la dernière partie (lot 6 : l'histoire si c'est elle) */
    lastPlay() { const c = customList()[0]; return c ? { k: 'custom', id: c.id, at: c.played || 0 } : null; }
  });

  /* ---------- accueil ---------- */
  const sti = G.showTitleInfo;
  G.showTitleInfo = function () {
    sti.call(this);
    const art = $('tStoryArt'); if (art && !art.firstElementChild) art.innerHTML = HELMET;
    const L = this.lastPlay();
    $('tStorySub').textContent = this.storyDoorSub ? this.storyDoorSub() : T('Du kart de location au sommet');
    $('tStorySub2').textContent = T('Et tes saisons personnalisées');
    $('tKeys').textContent = L ? T('Entrée : continuer') : T('Entrée : Histoire');
  };
  const te = G.titleEnter;
  G.titleEnter = function () {
    const L = this.lastPlay();
    if (L && L.k === 'custom') { this._fromHub = true; return this.openCareerId(L.id); }
    if (L && L.k === 'story' && this.continueStory) return this.continueStory(L.id);
    return this.showStory();
  };
  /* retour : la liste des saisons personnalisées et les anciens chapitres reviennent au hub, d'où ils viennent */
  const st = G.showTitle;
  G.showTitle = function () {
    if (this._fromHub) { this._fromHub = false; return this.showStory(); }
    return st.call(this);
  };
  const sq = G.showQuick;
  G.showQuick = function (tab) { const r = sq.call(this, tab); $('quick').classList.toggle('chapters', this.qTab === 'story'); if (this.qTab === 'story') $('qkTitle').textContent = T('ANCIENS CHAPITRES'); return r; };
  const rq = G.renderQuick;
  G.renderQuick = function () { const r = rq.apply(this, arguments); $('quick').classList.toggle('chapters', this.qTab === 'story'); if (this.qTab === 'story') $('qkTitle').textContent = T('ANCIENS CHAPITRES'); return r; };
  const ov = G.overlayOpen; G.overlayOpen = function () { return this.storyHubOpen || ov.call(this); };
  const sm = G.syncMenu; G.syncMenu = function () { sm.call(this); if (this.storyHubOpen) document.body.classList.add('inmenu'); };
  const rd = G.render; G.render = function () { if (this.storyHubOpen) return; return rd.call(this); };
  const rl = G.relang; G.relang = function () { rl.call(this); if (this.storyHubOpen) this.renderStory(); };
  const oe = G.onEnter; G.onEnter = function () { if (this.storyHubOpen) return; return oe.call(this); };
  const ss = G.startRace; G.startRace = function (seed) { this.hideStory(); return ss.call(this, seed); };
  const rc = G.renderCareers;
  G.renderCareers = function () {
    rc.call(this);
    for (const el of document.querySelectorAll('#crList .ccard[data-id]')) { const c = Save.careers().find((x) => x.id === el.dataset.id); if (c && c.storySlot) el.remove(); }      // les saisons de l'histoire restent dans l'histoire
    const n = customList().length;
    $('crCount').textContent = n ? (n > 1 ? T('{n} saisons en cours', { n }) : T('1 saison en cours')) : T('Aucune saison pour l\'instant');
  };

  /* Échap / bouton Retour de la manette : un étage de plus dans l'échelle de retour */
  const inOn = Input.on;
  Input.on = function (n, f) {
    if (n === 'pause') { const f0 = f; f = () => { if (G.storyHubOpen && !G.storyOpen) { G.hideStory(); return G.showTitle(); } if (G.quickOpen && G.qTab === 'story') { G.hideQuick(); return G.showStory(); } return f0(); }; }
    return inOn.call(this, n, f);
  };

  const ini = G.init;
  G.init = function () {
    const r = ini.apply(this, arguments);
    const tap = (id, fn) => { const el = $(id); if (el) el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }); };
    /* boutons existants dont le retour change : on remplace leur nœud (cela retire l'ancien écouteur) */
    const rebind = (id, fn) => { const el = $(id); if (!el) return; const n = el.cloneNode(true); el.replaceWith(n); tap(id, fn); };
    tap('tStory', () => this.showStory());
    tap('shBack', () => { this.hideStory(); this.showTitle(); });
    rebind('crBack', () => { this.hideCareers(); this._fromHub = false; this.showStory(); });
    rebind('qkBack', () => { const ch = this.qTab === 'story'; this.hideQuick(); if (ch) { this.qTab = 'race'; this.showStory(); } else this.showTitle(); });
    $('shBody').addEventListener('pointerdown', (e) => { const b = e.target.closest ? e.target.closest('[data-sh]') : null; if (!b || b.classList.contains('off')) return; e.preventDefault(); this.storyAct(b.dataset.sh, b); });
    return r;
  };
})();

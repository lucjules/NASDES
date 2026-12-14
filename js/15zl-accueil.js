'use strict';
/* =====================================================================
   15zl. ACCUEIL : la porte principale.
   R6 : il n'y a plus de mode Histoire à part ni de hub Histoire. L'histoire est fondue dans la carrière de pilote
   (13h-recit.js) : la porte principale s'appelle CARRIÈRE et ouvre la liste des carrières ; Entrée reprend la dernière.
   L'ancienne histoire en 8 chapitres reste dans Course rapide, onglet « Anciens chapitres ».
   ===================================================================== */
QUICK_TITLES.story = 'ANCIENS CHAPITRES';
{ const t = QUICK_TABS.find((x) => x[0] === 'story'); if (t) t[1] = 'Anciens chapitres'; }

(() => {
  const G = Game;
  const HELMET = '<svg viewBox="0 0 64 40" aria-hidden="true"><path class="road" d="M2 38C18 30 24 22 30 14S44 4 62 3"/><path class="flag" d="M46 2v14M46 3h10v6H46"/></svg>';
  /* la carrière jouée en dernier (la liste est déjà rangée de la plus récente à la plus ancienne) */
  G.lastPlay = function () { const c = Save.careers()[0]; return c ? { k: 'career', id: c.id, at: c.played || 0 } : null; };

  const sti = G.showTitleInfo;
  G.showTitleInfo = function () {
    sti.call(this);
    const art = $('tStoryArt'); if (art && !art.firstElementChild) art.innerHTML = HELMET;
    const L = this.lastPlay();
    $('tStorySub').textContent = $('tPlaySub').textContent;          // « Reprendre : #24 Lina · Karting · saison 2 », ou « Nouvelle carrière… »
    $('tStorySub2').textContent = L ? $('tPlaySub2').textContent : T('Du kart au sommet : ton histoire, saison après saison');
    $('tKeys').textContent = L ? T('Entrée : reprendre la carrière') : T('Entrée : nouvelle carrière');
  };
  const sq = G.showQuick;
  G.showQuick = function (tab) { const r = sq.call(this, tab); $('quick').classList.toggle('chapters', this.qTab === 'story'); return r; };
  const rq = G.renderQuick;
  G.renderQuick = function () { const r = rq.apply(this, arguments); $('quick').classList.toggle('chapters', this.qTab === 'story'); return r; };

  const ini = G.init;
  G.init = function () {
    const r = ini.apply(this, arguments);
    const el = $('tStory'); if (el) el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.showCareers(); });
    return r;
  };
})();

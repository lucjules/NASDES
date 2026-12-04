'use strict';
/* =====================================================================
   9za. AUDIT JOUEUR (docs/AUDIT_JOUEUR.md) : corrections de ce que vit le joueur
   Lot 1 · fin de course et pause : bouton MENU à l'arrivée, RECOMMENCER et MENU PRINCIPAL dans la pause
   (avant : à l'arrivée, aucun chemin direct vers l'accueil ; dans la pause, seulement « Abandonner », compté comme abandon).
   ===================================================================== */
{
  const G = Game;
  /* une course « principale » de carrière ne se recommence pas et ne se quitte pas sans abandon (les gains en dépendent) */
  const careerMain = () => G.mode === 'career' && !G.special;

  /* retour à l'accueil, sans compter d'abandon : la course est simplement laissée */
  G.goHome = function () {
    $('results').classList.remove('on'); $('qres').classList.remove('on'); $('qualy').classList.remove('on'); this.qresOpen = false; this.qualy = null;
    if (this.paused) this.setPause(false);
    if (typeof Ghost !== 'undefined') Ghost.hide();
    if (this.hideQuick) this.hideQuick(); if (this.hideHub) this.hideHub(); if (this.hideGarage) this.hideGarage();
    this.endSpecial(); this.champRun = null; this.startRace(); this.race.state = 'menu'; this.showTitle();
  };
  /* recommencer la même course (mêmes réglages) */
  G.restartRace = function () {
    $('results').classList.remove('on'); $('qres').classList.remove('on'); $('qualy').classList.remove('on'); this.qresOpen = false; this.qualy = null;
    if (this.paused) this.setPause(false);
    if (careerMain()) return;
    if (!this.special && this.champRun) { this.startRace(); return; }          // championnat : on rejoue la manche en cours
    this.onAgain();
  };

  /* boutons */
  const mk = (id, txt, cls, fn) => { const b = document.createElement('div'); b.className = 'btn ' + (cls || ''); b.id = id; b.setAttribute('role', 'button'); b.textContent = txt;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }); return b; };
  const row = document.querySelector('#results .btns');
  if (row) row.insertBefore(mk('btnHome', T('MENU'), 'alt', () => G.goHome()), row.firstChild);
  const pb = document.querySelector('#pause .pbtns');
  if (pb) { pb.insertBefore(mk('btnRestart', T('RECOMMENCER'), 'alt', () => G.restartRace()), pb.children[1] || null); pb.appendChild(mk('btnPauseHome', T('MENU PRINCIPAL'), 'alt', () => G.goHome())); }

  /* en carrière (course principale) : ni « Menu » à l'arrivée (il faut passer par le QG pour encaisser), ni « Recommencer » ; « Abandonner » reste */
  const sync = () => {
    const cm = careerMain(), h = $('btnHome'), r = $('btnRestart'), m = $('btnPauseHome'), q = $('btnQuit');
    if (h) h.style.display = cm ? 'none' : ''; if (r) r.style.display = cm ? 'none' : ''; if (m) m.style.display = cm ? 'none' : '';
    if (q) q.style.display = cm || G.race.state === 'grid' || G.race.state === 'green' || G.race.state === 'qualy' ? '' : 'none';
  };
  const sp = G.setPause; G.setPause = function (p) { sp.call(this, p); if (p) sync(); };
  const dr = G.drawResults; G.drawResults = function () { dr.call(this); sync(); };
}

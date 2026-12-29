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
    if (this.essaiBack()) return;          // essai d'un châssis : retour à la création de l'écurie
    Podium.end();          // R9 : la célébration se referme (ancienne surcouche de 15zf-extras.js)
    $('results').classList.remove('on'); $('qres').classList.remove('on'); $('qualy').classList.remove('on'); this.qresOpen = false; this.qualy = null;
    if (this.paused) this.setPause(false);
    if (typeof Ghost !== 'undefined') Ghost.hide();
    if (this.hideQuick) this.hideQuick(); if (this.hideHub) this.hideHub();
    if (NetRace.live) NetRace.stop(this);          // en ligne : l'arrêt part avant de refaire la course (avant : l'hôte qui rentrait au menu n'arrêtait rien, ses invités restaient seuls au milieu de voitures figées)
    this.endSpecial(); this.m3Restore(); this.startRace(); this.race.state = 'menu'; this.showTitle();
  };
  /* recommencer la même course (mêmes réglages) */
  G.restartRace = function () {
    $('results').classList.remove('on'); $('qres').classList.remove('on'); $('qualy').classList.remove('on'); this.qresOpen = false; this.qualy = null;
    if (this.paused) this.setPause(false);
    if (careerMain()) return;
    if (!this.special && (this.champRun || this.qm)) { this.startRace(); return; }          // championnat : on rejoue la manche en cours
    this.onAgain();
  };

  /* boutons */
  const mk = (id, txt, cls, fn) => { const b = document.createElement('div'); b.className = 'btn ' + (cls || ''); b.id = id; b.setAttribute('role', 'button'); b.textContent = txt;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }); return b; };
  const row = document.querySelector('#results .btns');
  if (row) row.insertBefore(mk('btnHome', T('MENU'), 'alt', () => G.goHome()), row.firstChild);
  /* en carrière (course principale) : pas de « Menu » à l'arrivée (il faut passer par le QG pour encaisser). Le menu pause : 15zzzl-pause.js */
  const sync = () => { const h = $('btnHome'); if (h) h.style.display = careerMain() ? 'none' : ''; };
  G.resSync = function () { sync(); };          // R9 : appelé par Game.drawResults
}

/* =====================================================================
   Lot 2 · départs, qualifications, barre d'aide
   - tour de lancement / de formation : bandeau « TOUR DE LANCEMENT », pas de « DRAPEAU JAUNE » ni de cadre jaune
     (avant, le lancement passait par le même système qu'un accident) ;
   - qualifications : « QUALIFICATIONS », tour de lancement puis tour chronométré, ton seul chrono dans le classement
     (avant : « COURSE », « TOUR 1/10 » et tous les autres pilotes marqués « ABD ») ;
   - la barre d'aide du clavier s'efface après 15 s de course ; elle revient en pause, ou avec la touche H.
   ===================================================================== */
{
  const G = Game;
  const setTxt = (id, v) => { const el = $(id); if (el && el._v !== v) { el._v = v; el.textContent = v; } };
  G.formHud = function () {          // R8 : appelé par Game.updateHud
    const R = this.race, Q = this.qualy;
    const md = $('mode'), ff = $('flagFrame');
    if (R.state === 'green' && R.rolling && R.flag === 'yellow') {                       // lancement : ce n'est pas un drapeau jaune
      const single = this.startMode === 'single', ld = single ? this.order.find((c) => !c.gone && !c.out) : null, d = ld ? -Track.sSigned(ld.pj.s) : 0;
      setTxt('mode', single && d > 0 && d < 160 ? T('DÉPART DANS {d} m', { d: Math.max(0, Math.round(d - 60)) }) : T(R.formation || this.startMode === 'rollform' ? 'TOUR DE FORMATION' : 'TOUR DE LANCEMENT'));
      if (md) { md.classList.remove('yel'); md.classList.add('form'); } if (ff) ff.classList.remove('on');
    } else if (md && md.classList.contains('form')) md.classList.remove('form');
    if (R.state === 'qualy' && Q && Q.me) {          // partie (Q1, Q2…), tour de sortie ou chronométré, place provisoire (js/15zzy-qualifs.js)
      const h = Qualy.hud(this);
      setTxt('mode', h.mode); setTxt('lapNo', h.lap); setTxt('lapCur', h.cur); setTxt('posN', h.pos); setTxt('posT', h.of);
      if (md) md.classList.remove('yel'); if (ff) ff.classList.remove('on');
    }
  };
  /* (le classement des qualifications est dessiné par Classement.tower, js/15zzb-classement.js : refonte R1) */
  /* barre d'aide */
  let helpUntil = 0;
  /* les touches réelles, avec le nom qu'elles ont sur ce clavier ; ce que fait le menu rapide dépend du sport */
  const helpText = () => {
    const L = Input.keyLabel, el = $('help'), box = Rules.pits() && Sport.of(G).laps, none = Sport.of(G).stops !== 'plan';
    const t = ['gas', 'left', 'brake', 'right'].map(L).join(' ') + ' ' + T('conduire') + ' · ' + ['mUp', 'mDown', 'mLeft', 'mRight'].map(L).join(' ') + ' ' + T(!box ? 'menu rapide' : none ? 'menu rapide : réparer, météo, voiture' : 'menu rapide : arrêt, météo, moteur') + ' · ' +
      [['cam', 'caméra'], ['mirror', 'rétroviseur'], ['reset', 'replacer'], ['flash', 'flashback'], ['pause', 'pause']].map(([a, n]) => L(a) + ' ' + T(n)).join(' · ') + ' · H ' + T('aide');
    if (el.textContent !== t) el.textContent = t;
  };
  const showHelp = (s) => { helpUntil = performance.now() + s * 1000; document.body.classList.remove('helpoff'); helpText(); };
  /* R7 : appelés par Game.startRace et Game.tickSystems (avant : surcouches) */
  G.showHelp = showHelp;
  /* une fois : la conduite aux flèches était la règle jusqu'ici. Dit sur la grille d'une vraie course : au lancement du jeu, l'accueil le cachait (cmd à 1 : annonce perdue ainsi, à redire) */
  const nouvelles = () => {
    const m = G.root && G.root.meta, L = Input.keyLabel; if (!m || m.cmd === 2 || Duo.on || Input.state.touch || Input.state.pad || G.paused || !['countdown', 'green'].includes(G.race.state) || document.body.classList.contains('inmenu')) return;
    m.cmd = 2; G.persist(); if (L('mUp') === '↑') G.toast('Nouvelles commandes : {k} pour conduire, les flèches pour le menu rapide (à changer dans Réglages)', 6500, { k: ['gas', 'left', 'brake', 'right'].map(L).join(' ') });
  };
  G.helpTick = function () { const off = !this.paused && performance.now() > helpUntil; if (document.body.classList.contains('helpoff') !== off) document.body.classList.toggle('helpoff', off); nouvelles(); };
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyH' && !e.repeat && !(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) showHelp(8); });
}

/* =====================================================================
   Lot 3 · coincé contre une protection : un conseil à l'écran (une fois toutes les 20 s)
   ===================================================================== */
{
  const G = Game; let stuck = 0, lastTip = -99;
  G.stuckTick = function (dt) {          // R7 : appelé par Game.tickSystems
    const p = this.player, R = this.race;
    if (!p || R.state !== 'green' || p.pit || p.out || p.finished || p.ai) { stuck = 0; return; }
    const v = Math.hypot(p.vx, p.vz);
    stuck = (p.touchT > 0 && v < 1 && p.thr > 0.3) ? stuck + dt : Math.max(0, stuck - dt * 2);
    if (stuck > 2.5 && (this.time - lastTip > 20 || this.time < lastTip)) { lastTip = this.time; stuck = 0; this.toast(T(document.body.classList.contains('touch') ? 'Coincé ? Garde le frein pour reculer, puis repars.' : 'Coincé ? Garde le frein pour reculer (ou {k} pour te replacer).', { k: Input.keyLabel('reset') }), 3200); }
  };
}

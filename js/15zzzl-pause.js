'use strict';
/* la vraie lettre de la touche d'une action, telle qu'elle est imprimée sur le clavier du joueur si on la connaît (Input.label) */
const keyTxt = (a) => { let c = ''; try { c = Input.keyName(a, Save.keys); } catch (e) { return ''; }          // action inconnue : rien
  return Input.label ? Input.label(c) : ({ ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: T('Espace'), Escape: T('Échap'), Enter: T('Entrée') }[c] || String(c || '').replace(/^Key|^Digit/, '')); };
/* =====================================================================
   LE MENU PAUSE (docs/MENUS.md)
   Avant : dix boutons ajoutés par cinq fichiers, plus tout le plan du prochain arrêt ; sur téléphone, REPRENDRE sortait de l'écran.
   Maintenant : Reprendre, Recommencer, Réglages, Quitter. Recommencer et Quitter disent ce qui va se passer avant de le faire.
   Le reste a sa place : l'arrêt aux stands dans le menu rapide (15zzc-mfd.js), le flashback sur sa touche ou ⟲, l'aide, la photo et le plein
   écran dans Réglages, et « Replacer la voiture » en course, quand elle est vraiment bloquée (Coince, plus bas).
   ===================================================================== */
const PauseMenu = (() => {
  const G = Game;
  let ask = '';          // '' : le menu ; 'restart' ou 'leave' : la question posée
  /* une course « principale » de carrière ne se recommence pas et ne se quitte pas sans abandon (les gains en dépendent) */
  const careerMain = () => G.mode === 'career' && !G.special;
  const edTest = () => { const sp = G.special; return !!(G._edBack && sp && sp.id === 'ta' && TRACKS[sp.track] && TRACKS[sp.track].user); };          // essai d'un circuit de l'éditeur
  const btn = (id, txt, sub, cls, more) => '<div class="btn pzb ' + (cls || '') + '" id="' + id + '" role="button"' + (more || '') + '><b>' + txt + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>';
  function info() {
    const R = G.race, p = G.player, L = []; if (Track.def && Track.def.name) L.push(escH(T(Track.def.name)));
    if (R.state === 'qualy') L.push(T('Qualifications'));
    else if (R.state === 'green' && p) { if (R.laps && Sport.of(G).laps) L.push(T('Tour {a}/{b}', { a: clamp(p.lapNo, 1, R.laps), b: R.laps })); const rk = G._rkS || p.rank; if (rk && G.order.length > 1) L.push(T('Place : {r}', { r: ord(rk) })); }
    const rk2 = G._rkS || (p && p.rank); if (R.state === 'green' && p && rk2 === 1) L.push(T('Tu mènes la course')); else if (R.state === 'green' && p && rk2 <= 3 && G.order.length > 3) L.push(T('Podium provisoire, tiens bon'));
    if (careerMain()) L.push(T('En carrière, une manche ne se recommence pas'));          // B23 : l'absence de Recommencer s'explique
    return L.join(' · ');
  }
  function render() {
    const box = $('pzMain'); if (!box) return;
    const cm = careerMain(), run = ['grid', 'countdown', 'green', 'qualy'].includes(G.race.state), net = !!G.netRun; let h = '';
    if (ask === 'restart') h = '<p class="pzq">' + T(Duo.on ? 'Recommencer la course depuis le départ, pour tout le monde ?' : 'Recommencer la course depuis le départ ?') + '</p>' + btn('btnStay', T('ANNULER'), '', '', ' data-nav="back"') + btn('btnRestartOk', T('RECOMMENCER'), '', 'alt red');          // B14 : l'option sûre d'abord, comme pour Quitter
    else if (ask === 'leave') h = '<p class="pzq">' + T('Quitter la course ?') + (net && NetRoom.host ? '<small>' + T('Tu es l\'hôte : la course s\'arrête pour tout le monde.') + '</small>' : '') + '</p>' +
      btn('btnStay', T('RESTER EN COURSE'), '', '', ' data-nav="back"') +
      (cm || run ? btn('btnQuit', T('ABANDONNER'), T(cm ? 'Tu es classé parmi les abandons, et la course compte au championnat' : Duo.on ? 'Le joueur 1 abandonne, les autres continuent leur course' : 'La course s\'arrête là et tu vois les résultats'), 'alt red') : '') +
      (cm ? '' : btn('btnPauseHome', T('MENU PRINCIPAL'), T('Sans abandon ni résultat'), 'alt'));
    else h = btn('btnResume', T('REPRENDRE')) + (edTest() ? btn('btnPauseEd', T('RETOUR À L\'ÉDITEUR'), '', 'alt') : '') + (cm || net || (G.qm && G.qm.id === 'inv' && !G.qm.tr) ? '' : btn('btnRestart', T('RECOMMENCER'), '', 'alt')) +
      btn('btnPauseSet', T('RÉGLAGES'), '', 'alt') + btn('btnPauseReport', T('SIGNALER UN BUG'), T('Ou une pénalité injuste · {k}', { k: keyTxt('report') }), 'alt') + btn('btnLeave', T('QUITTER LA COURSE'), '', 'alt');
    box.innerHTML = h; $('pzInfo').innerHTML = info(); $('pzNet').hidden = !net;
    /* contrats de la course (carrière) : à droite, à lire seulement */
    let c = !ask && G.sponsors && G.sponsors.length ? '<h3>' + T('CONTRATS EN COURS') + '</h3>' : '';
    if (c) for (const o of G.sponsors) {
      const pr = o.id === 'pass' ? ' (' + Math.min(o.prog, o.target) + '/' + o.target + ')' : o.id === 'draft' ? ' (' + Math.floor(o.prog) + '/' + o.target + ' s)' : '';
      c += '<div class="sp t' + o.tier + (o.done ? ' ok' : '') + '"><div><b>' + o.brand + '</b><span>' + o.text + pr + '</span></div><em>' + (o.done ? '✓ ' : '') + '+' + fmtMoney(o.reward) + '</em></div>';
    }
    $('pauseObj').innerHTML = c;
  }
  function go(v) { ask = v; render(); if (Nav.dev === 'kb' || Nav.dev === 'pad') { const e = document.getElementById('btnStay') || document.querySelector('#pzMain .btn:not(.alt)'); if (e) Nav.focus(e); } }          // B14 : Entrée par réflexe ne détruit jamais la course
  const ACT = {
    btnResume: () => G.setPause(false), btnPauseSet: () => G.showSettings(), btnPauseReport: () => { if (typeof Report !== 'undefined') Report.openPanel(0); }, btnRestart: () => go('restart'), btnLeave: () => go('leave'), btnStay: () => go(''),
    btnRestartOk: () => G.restartRace(), btnQuit: () => G.retirePlayer(), btnPauseHome: () => G.goHome(),
    btnPauseEd: () => { const id = G.special && G.special.track; G.loaded(() => { G.goHome(); if (id) G.showEditor(id); }); }
  };
  $('pause').addEventListener('pointerdown', (e) => {
    const b = e.target.closest ? e.target.closest('[role=button]') : null; if (!b || !ACT[b.id]) return;
    e.preventDefault(); e.stopPropagation(); ACT[b.id]();
  });
  /* Échap ou P sur une question : retour au menu, pas à la course */
  return { render, open() { ask = ''; render(); }, back() { if (!ask) return false; go(''); return true; }, get ask() { return ask; } };
})();

/* =====================================================================
   VOITURE BLOQUÉE : le bouton « Replacer la voiture » n'apparaît que quand il sert (contre un mur, dans le décor, après un tonneau).
   La touche (Retour arrière) et la ligne du menu rapide (manette) marchent toujours. À la place du bouton du menu pause.
   ===================================================================== */
const Coince = (() => {
  const G = Game, el = document.createElement('div');
  el.id = 'stuck'; el.setAttribute('role', 'button'); document.body.appendChild(el);
  let t = 0, on = false, x0 = 0, z0 = 0;
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!on) return; set(false); t = 0; G.replacePlayer(); });
  function set(v) {
    if (v === on) return; on = v; el.classList.toggle('on', v); if (!v) return;
    el.innerHTML = '<b>' + T('REPLACER LA VOITURE') + '</b>' + (Input.state.pad ? '<kbd>' + T('menu rapide') + '</kbd>' : Input.state.touch ? '' : '<kbd>' + escH(keyTxt('reset')) + '</kbd>');
  }
  /* bloquée : le joueur demande à rouler (gaz ou frein) et la voiture n'a pas bougé de 3 m en 2,5 s */
  function tick(dt) {
    const p = G.player, R = G.race;
    if (!p || R.state !== 'green' || R.rolling || R.formation || R.flag === 'red' || p.pit || p.out || p.finished || p.gone || p.hold || p.ai || Track.inPit(p.pj.s, p.pj.lat)) { t = 0; set(false); return; }
    if (Math.hypot(p.x - x0, p.z - z0) > 3) { x0 = p.x; z0 = p.z; t = 0; set(false); return; }
    const S = Input.state; if (S.throttle > 0.3 || S.brake > 0.3 || p.flip) t += dt;
    if (t > 2.5) set(true);
  }
  return { tick, get on() { return on; } };
})();

Object.assign(I18N.en, {
  'QUITTER LA COURSE': 'LEAVE THE RACE', 'SIGNALER UN BUG': 'REPORT A BUG', 'Ou une pénalité injuste · {k}': 'Or an unfair penalty · {k}', 'Aucun · menu pause': 'None · pause menu', 'Quitter la course ?': 'Leave the race?', 'RESTER EN COURSE': 'STAY IN THE RACE', 'ABANDONNER': 'RETIRE',
  'Tu es classé parmi les abandons, et la course compte au championnat': 'You are listed as retired, and the race counts for the championship',
  'La course s\'arrête là et tu vois les résultats': 'The race ends here and you see the results', 'Sans abandon ni résultat': 'No retirement, no result',
  'Recommencer la course depuis le départ ?': 'Restart the race from the beginning?', 'Tu es l\'hôte : la course s\'arrête pour tout le monde.': 'You are the host: the race stops for everyone.',
  'La course continue : l\'ordinateur conduit pour toi.': 'The race goes on: the computer drives for you.', 'Tour {a}/{b}': 'Lap {a}/{b}', 'Place : {r}': 'Position: {r}', 'menu rapide': 'quick menu',
  /* réglages */
  'Partie': 'Game', 'Langue, aide, sauvegarde': 'Language, help, save', 'Pilotage': 'Driving', 'Aides, boîte, caméra, flashbacks': 'Assists, gearbox, camera, flashbacks', 'Écran de course, texte, couleurs': 'Race display, text, colours',
  'Qualité, fluidité, photo': 'Quality, smoothness, photo', 'Volumes, musique, voix': 'Volumes, music, voices', 'Stands et départ': 'Pits and start', 'Mini-jeu, embrayage, voiture de sécurité': 'Mini-game, clutch, safety car',
  'Vibrations': 'Vibration', 'Chocs, vibreurs, sauts, rapports, alertes': 'Hits, kerbs, jumps, gears, alerts', 'Direction de course': 'Race control', 'Drapeau rouge, limites de piste': 'Red flag, track limits',
  'DRS et puissance': 'DRS and power', 'Ordres d\'équipe, lest, grille inversée, interviews': 'Team orders, ballast, reversed grid, interviews',
  'Classement et écarts': 'Standings and gaps', 'Tour de classement, écarts, secteurs, delta': 'Timing tower, gaps, sectors, delta', 'Ma voiture': 'My car', 'Pneus, schéma des dégâts, observateur': 'Tyres, damage diagram, spotter',
  'Retransmission télé': 'TV broadcast', 'Avant-course, bandeaux, ralentis': 'Pre-race, captions, replays', 'Fluidité et batterie': 'Smoothness and battery', 'Images par seconde, distance, test': 'Frame rate, distance, test',
  'Effets d\'image': 'Image effects', 'Vitesse, flou, halo, couleurs': 'Speed, blur, bloom, colours', 'Radio et commentateurs': 'Radio and commentators', 'Ingénieur, bavardage, voix': 'Engineer, chatter, voices', 'Musique': 'Music', 'Station, course, menus': 'Station, race, menus',
  'Touches et essai en direct': 'Keys and live test', 'Choisis tes touches, règle ta manette, ton volant ou le tactile, et essaie tout de suite': 'Pick your keys, set up your pad, wheel or touch controls, and try them right away',
  'Photo de la course': 'Race photo', 'Tourne autour de la voiture et enregistre l\'image': 'Turn around the car and save the picture',
  /* course rapide */
  'Météo et dégâts': 'Weather and damage', 'Moins d\'options': 'Fewer options',
  /* comment jouer */
  'Accélérer et freiner': 'Accelerate and brake', 'Tourner': 'Steer', 'Menu rapide (arrêt, moteur, pneus)': 'Quick menu (pit stop, engine, tyres)', 'Page arrêt, limiteur': 'Pit stop page, limiter', 'croix': 'D-pad',
  'à gauche : volant, flèches, glissière ou inclinaison, au choix dans Réglages': 'on the left: wheel, arrows, slider or tilt, your choice in Settings', 'les deux pédales à droite': 'the two pedals on the right',
  'Pause, caméra, flashback, menu rapide': 'Pause, camera, flashback, quick menu', 'les boutons ronds en haut': 'the round buttons at the top', 'Tout se change dans Réglages, Commandes.': 'Everything can be changed in Settings, Controls.',
  'Conduire': 'Driving', 'Pneus et stands': 'Tyres and pits', 'Drapeaux': 'Flags',
  '<b>Freine avant le virage</b>, tourne, puis remets les gaz en sortie. « Conseils de pilotage » affiche LÂCHE et FREINE au bon moment.': '<b>Brake before the corner</b>, turn, then get back on the throttle at the exit. “Driving tips” shows LIFT and BRAKE at the right moment.',
  '<b>Sillage</b> : juste derrière une voiture, tu vas plus vite en ligne droite, mais tu perds de l\'appui en virage.': '<b>Slipstream</b>: right behind a car you go faster on the straights, but you lose downforce in corners.',
  '<b>Trop difficile ?</b> Réglages, Pilotage : aides à la direction, au freinage, trajectoire au sol.': '<b>Too hard?</b> Settings, Driving: steering and braking assists, racing line.',
  '<b>Pneus</b> : ils s\'usent surtout en virage et perdent de l\'adhérence.': '<b>Tyres</b>: they wear mostly in corners and lose grip.',
  '<b>Arrêt</b> : pneus neufs et réparations. Il se prépare et se demande en course, dans le menu rapide.': '<b>Pit stop</b>: new tyres and repairs. You prepare and request it during the race, in the quick menu.',
  '<b>Pluie</b> : passe aux pneus pluie quand la piste est mouillée ; sur le sec, ils sont bien moins bons.': '<b>Rain</b>: switch to wet tyres when the track is wet; on a dry track they are much worse.',
  '<b>Dégâts</b> : la voiture va moins vite et tire d\'un côté. À 100 %, elle abandonne.': '<b>Damage</b>: the car is slower and pulls to one side. At 100% it retires.',
  '<b>Jaune</b> : accident devant. Ralentis, interdit de doubler.': '<b>Yellow</b>: crash ahead. Slow down, no overtaking.', '<b>Bleu</b> : une voiture qui te prend un tour arrive. Laisse-la passer.': '<b>Blue</b>: a car lapping you is coming. Let it through.',
  '<b>Rouge</b> : course arrêtée, puis nouveau départ.': '<b>Red</b>: race stopped, then a new start.', '<b>Noir</b> : trop de fautes, disqualifié.': '<b>Black</b>: too many fouls, disqualified.'
});

Object.assign(I18N.en, {
  'En carrière, une manche ne se recommence pas': 'In career mode, a round cannot be restarted',
  'Tu mènes la course': 'You are leading the race', 'Podium provisoire, tiens bon': 'Provisional podium, hang in there'
});          // B23 + surprise pause

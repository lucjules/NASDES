'use strict';
/* =====================================================================
   AVANT LA COURSE : le ciel, la pluie tour par tour, tes pneus, deux plans comparés (docs/AVANT-COURSE.md)
   S'ouvre une fois la grille connue (Game.beginRace, Qualy.go), seulement s'il y a un choix à faire : pluie annoncée, plusieurs gommes ou
   arrêts prévus. Le conseil de l'ingénieur est déjà coché : Entrée suffit. Ensuite vient l'avant-course télé (15zzh-tele.js).
   Kart et rallycross : ces pneus restent toute la course, pour tout le monde (Tyres.locked).
   Réglage « Écran avant la course » (prep) : Non = l'ingénieur choisit.
   ===================================================================== */
const Avant = (() => {
  let el = null, O = null, L = [], pick = 0;          // O : la course calculée (Previ.race) ; L : les plans montrés, conseil de l'ingénieur en premier
  const SKY = { night: 'Nuit', grey: 'Couvert', dusk: 'Crépuscule', dawn: 'Aube', golden: 'Fin d\'après-midi', hot: 'Canicule' };
  const tyre = (k) => { const i = Tyres.info(k); return '<i class="aqt" style="--c:' + i.col + '" title="' + escH(T(i.name)) + '">' + i.letter + '</i>'; };
  const dur = (s) => s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + dec(s % 60, 1).padStart(4, '0') : fmtTime(s);          // B40 : même format que le HUD (dixièmes, virgule en français)
  /* courses où l'on choisit : pas en ligne, ni à plusieurs sur le même écran, ni dans les défis (règles imposées) */
  const inv = (G) => !!G.qm && G.qm.id === 'inv' && !G.qm.tr;          // épreuve sur invitation (13p-epreuves.js) : une vraie course, donc un vrai choix
  const open4 = (G) => !G.special && !G.netRun && (!G.qm || inv(G)) && !(typeof Endu !== 'undefined' && Endu.on) && !(typeof Duo !== 'undefined' && Duo.on) && !(typeof Tuto !== 'undefined' && Tuto.on) && Sport.of(G).laps && !(G.mgrRace && G.mgrRace());
  /* les bancs qui ne regardent pas cet écran le sautent (résolution fixe, comme le test de performance de 16-main.js) ; ?avant=1 le garde */
  const on = () => Save.opt.prep !== 0 && (!/[?&]fixedres=1/.test(location.search) || /[?&]avant=1/.test(location.search));
  /* deux plans : le plus rapide, puis le meilleur des autres (autre départ ou autre nombre d'arrêts) */
  function deux(all) {
    const a = all[0], b = O.lock ? all[1] : all.find((x) => x.n !== a.n && x.t < a.t * 1.02) || all.find((x) => x.start !== a.start || x.n !== a.n);
    return b ? [a, b] : [a];
  }
  function want(G) {
    if (!open4(G)) { if (!G.qm || inv(G)) Tele.want(G); return; }
    G.tyLock = false; O = Previ.race(G); O.all = Previ.solve(O); O.averse = RedFlag.at != null ? Math.min(O.n - 1, Math.floor(RedFlag.at / O.T) + 1) : 0;
    if (!O.all.length) { Tele.want(G); return; }
    if (O.lock) Previ.lockAi(G, O, O.all);
    if (!O.wet && !O.averse && O.max === 0 && !Tyres.free() && !(Weather.plan.forecast > 0.34)) {          // piste sèche, une seule gomme, pas d'arrêt, risque de pluie faible : rien à choisir, pas d'écran
      if (O.lock) mount(G, O.all.find((x) => !Tyres.rain(x.start)) || O.all[0]); Tele.want(G); return; }
    L = deux(O.all); pick = 0;
    if (!on()) { if (O.lock) mount(G, L[0]); Tele.want(G); return; }
    dom(); G.avantOpen = true; document.body.classList.add('avant'); el.classList.add('on'); draw(G); poser(); el.scrollTop = 0;
  }
  function dom() {
    if (el) return; el = document.createElement('div'); el.id = 'avant'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T('Avant la course')); document.body.appendChild(el);
    el.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-av]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const [k, v] = b.dataset.av.split(':'), G = Game;
      if (k === 'go') return go(G); if (k === 'back') { close(); G.goHome(); return; }          /* B38 : retour menu sans abandon (hors course principale de carrière, bouton absent là) */
      if (k === 'p') { pick = +v; if (!e.isTrusted) return go(G); }          // Entrée ou A de la manette : ce plan, et départ, comme l'écrit le bouton. À la souris et au doigt (B15), choisir ne lance pas la course : il faut « Sur la grille »
      if (k === 's') { const x = O.all.find((y) => y.start === +v); const i = L.findIndex((y) => y === x); if (i >= 0) pick = i; else { L[2] = x; pick = 2; } }
      draw(G); poser(b.dataset.av);
    });
    /* flèches ou manette : la carte où l'on arrive est choisie, Entrée ou A part avec elle */
    el.addEventListener('focusin', (e) => {
      const b = e.target.closest('[data-av^="p:"]'), i = b ? +b.dataset.av.slice(2) : pick; if (i === pick) return; pick = i;
      for (const x of el.querySelectorAll('[data-av^="p:"]')) voir(x, +x.dataset.av.slice(2) === i); for (const x of el.querySelectorAll('[data-av^="s:"]')) voir(x, +x.dataset.av.slice(2) === L[i].start);
    });
  }
  const voir = (x, on) => { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); };
  function poser(k) { const b = k && el.querySelector('[data-av="' + k + '"]') || el.querySelector('[data-nav=first]'); if (b) b.focus({ preventScroll: true }); }
  /* la pluie, tour par tour : une colonne par tour (ou par groupe de tours, course longue) */
  function pluie() {
    const n = O.n, g = Math.ceil(n / 24), out = [];
    for (let i = 0; i < n; i += g) { const X = O.sky.slice(i, i + g), r = O.averse > i && O.averse <= i + g ? 0.8 : Math.max(...X.map((x) => x.rain)), w = Math.max(...X.map((x) => x.lw)); out.push('<div class="' + (r > 0.08 ? 'r' : w > 0.17 ? 'h' : '') + '" title="' + escH(T('Tour {n}', { n: i + 1 }) + ' : ' + T(r > 0.08 ? 'pluie' : w > 0.17 ? 'piste humide' : 'sec')) + '"><i style="height:' + Math.round(100 * Math.max(r, w * 0.55)) + '%"></i>' + (n <= 12 || (i / g) % Math.ceil(n / g / 8) === 0 ? '<small>' + (i + 1) + '</small>' : '<small></small>') + '</div>'); }
    return '<div class="aqr">' + out.join('') + '</div>';
  }
  /* la même chose en une phrase */
  function phrase() {
    if (O.averse) return T('Averse possible vers le tour {n} (à quelques tours près). La course attendra.', { n: O.averse }); const R = O.sky.map((x) => x.rain > 0.08), a = R.indexOf(true), b = R.lastIndexOf(true), n = O.n;
    if (a < 0) return O.sky[0].lw > 0.17 ? T('La pluie a cessé. La piste sèche.') : Weather.plan.forecast > 0 && Weather.plan.forecast < 1 ? T('Pas de pluie prévue, mais risque {p} % : surveille le ciel.', { p: Math.round(Weather.plan.forecast * 100) }) : T('Pas de pluie prévue.');          // A34
    const prob = Weather.plan.forecast;
    if (a === 0 && b === n - 1) return T('Il pleut du départ à l\'arrivée.');
    if (a === 0) return T(b ? 'Il pleut au départ, jusqu\'au tour {b} environ. Puis la piste sèche.' : 'Il pleut au départ, puis la piste sèche.', { b: b + 1 });
    const core = b === n - 1 ? T('Au sec au départ. Pluie vers le tour {a}.', { a: a + 1 }) : T('Au sec au départ. Pluie vers le tour {a}, jusqu\'au tour {b} environ.', { a: a + 1, b: b + 1 });
    return prob > 0 && prob < 1 ? T('Risque de pluie {p} %. ', { p: Math.round(prob * 100) }) + core + ' ' + T('(prévision : à quelques tours près)') : core;          // A34
  }
  /* ce que la pluie change dans ce sport */
  function note() {
    const al = Trains.left(Game), lest = Game.player.lest > 0 ? T('Lest de succès : +{n} kg sur ta voiture.', { n: Game.player.lest }) : '';
    const meteo = O.averse ? T(Track.dirt ? 'On ne court pas sur la terre détrempée : elle est retassée, puis on repart.' : 'On ne court pas mouillé sur un ovale : la piste est séchée, puis on repart. Un arrêt juste avant l\'averse serait perdu.')
      : O.lock ? T('Ces pneus restent toute la course, pour tous les pilotes.')
      : O.wet && Tyres.dry() ? T('Un seul pneu pour tous les temps : sur le mouillé, freine plus tôt et accélère en douceur.') : '';          // le conseil d'abord : il disparaissait derrière la ligne du carburant, toujours présente
    const D = Game.curDisc, plein = Math.round(100 * Game.player.fuel / FUEL.tank), elec = !!(D && (D.energy || D.elec));
    return [meteo, al ? T('Allocation : {p} trains prime et {o} train(s) option pour la course (qualifications comprises).', { p: al.primeTot, o: al.optTot }) : '', lest, O.min ? T('Arrêt obligatoire : au moins un arrêt avec changement de pneus.') : '',
      O.two ? T('Deux gommes sèches obligatoires (sauf pneus pluie montés).') : '', Game.parcFerme ? T('Parc fermé : réglages figés.') : '', elec ? '' : T('Carburant au départ : {n} %.', { n: plein })].filter(Boolean).join(' ');          // A23/A35/A46 : règles de ce mode et charge de départ ; électrique : pas de carburant
  }
  /* le plan en une barre : la largeur de chaque relais est sa durée */
  function barre(x) {
    const cuts = [0].concat(x.laps, [O.n]), ks = [x.start].concat(x.comps);
    return '<div class="aqb">' + ks.map((k, i) => { const n = cuts[i + 1] - cuts[i], c = Tyres.info(k); return '<span style="flex:' + n + ';--c:' + c.col + '">' + tyre(k) + '<em>' + (i && n / O.n > 0.2 ? T('tour {n}', { n: cuts[i] }) : '') + '</em></span>'; }).join('') + '</div>';
  }
  function carte(x, i) {
    const best = O.all[0].t, d = x.t - best, C = Tyres.info(x.start), seul = O.lock || (!x.n && O.max === 0), nm = i === 2 ? T('Ton choix') : seul ? '' : T('Plan {p}', { p: 'AB'[i] });
    const seule = L.length < 2, slick = !Tyres.dry() && x.start < 3 && !x.n ? O.sky.filter((q) => q.lw > 0.3).length : 0, sec = Tyres.rain(x.start) && !x.n ? O.sky.filter((q) => q.lw < 0.17).length : 0;
    const bits = [];
    bits.push([T('Gommes'), [x.start].concat(x.comps).map((k) => T(Tyres.info(k).name)).join(' → ')]);          // B41 : noms en toutes lettres, pas seulement la lettre en info-bulle
    if (!seul) bits.push([T('Arrêts'), x.n ? T('tour {l}', { l: x.laps.join(', ') }) : T('aucun')]);
    if (O.wm > 0) bits.push([T('Usure la plus forte'), fmtPct(Math.min(100, x.w * 100))]);
    if (O.refuel) bits.push([T('Essence'), x.n ? T('à chaque arrêt') : T('un plein suffit')]);
    if (slick) bits.push([T('Sur piste mouillée'), T(slick > 1 ? '{n} tours en slicks' : '{n} tour en slicks', { n: slick })]);
    if (sec && O.wet) bits.push([T('Sur piste sèche'), T(x.start === 4 ? (sec > 1 ? '{n} tours en intermédiaires' : '{n} tour en intermédiaires') : sec > 1 ? '{n} tours en pneus pluie' : '{n} tour en pneus pluie', { n: sec })]);
    return '<div class="aqc' + (i === pick ? ' on' : '') + '" data-av="p:' + i + '" role="button"' + (i === pick ? ' data-nav="first"' : '') + ' tabindex="0" aria-pressed="' + (i === pick) + '"><div class="aqh"><b>' + (nm || T(C.name)) + '</b>' + (i === 0 && !seule ? '<u>★ ' + T('Conseil de l\'ingénieur') + '</u>' : '') + '</div>' + barre(x) +          // B39 : un seul plan conseillé, le plus rapide
      '<div class="aqd"><strong>' + dur(x.t) + '</strong><span class="' + (d < 0.5 ? 'ok' : '') + '">' + (seule ? '' : i === 0 ? T('le plus rapide') : d < 0.5 ? T('quasi équivalent ({d})', { d: fmtGap(d) }) : fmtGap(d)) + '</span></div>' +
      bits.map(([a, b]) => '<div class="aql"><span>' + a + '</span><b>' + b + '</b></div>').join('') + '</div>';
  }
  function draw(G) {
    const W = Weather, sky = G.raceSky ? G.raceSky() : 'day', wx = O.sky[0].rain > 0.08 ? 'Pluie' : SKY[sky] || 'Ensoleillé', S = L[pick].start, v = G.mode === 'career' && G.venue ? T(G.venue.name) + ' · ' : '';
    const autres = O.lock || O.comps.length < 2 || (O.comps.length < 3 && O.max === 0) ? '' : '<div class="aqa"><span>' + T('Pneus du départ') + '</span>' + O.comps.map((k) => '<div class="aqk' + (k === S ? ' on' : '') + '" data-av="s:' + k + '" role="button" aria-pressed="' + (k === S) + '">' + tyre(k) + escH(T(Tyres.info(k).name)) + (G.tyreSets ? ' <small>' + Trains.state(G, k) + '</small>' : '') + '</div>').join('') + '</div>';
    el.innerHTML = '<div class="aqx"><header><h2>' + T('Avant la course') + '</h2><p>' + escH(v + T((Track.def || {}).name || '')) + ' · ' + T('{n} tours', { n: O.n }) + ' · ' + T('départ {r}', { r: ord(G.player.rank) }) + '</p></header>' +
      '<section class="aqw"><div class="aqs"><b>' + T(wx) + '</b><span>' + (G.profile.opt.units ? T('Air {a} °F, piste {p} °F', { a: Math.round(W.tAir * 9 / 5 + 32), p: Math.round(W.tTrack * 9 / 5 + 32) }) : T('Air {a} °C, piste {p} °C', { a: Math.round(W.tAir), p: Math.round(W.tTrack) })) + '</span><span>' + (G.profile.opt.units ? T('Vent {v} mph', { v: Math.round(W.windSpd * 2.23694) }) : T('Vent {v} km/h', { v: Math.round(W.windSpd * 3.6) })) + '</span></div><div class="aqp"><b>' + phrase() + '</b>' + pluie() + '</div></section>' +
      (note() ? '<p class="aqn">' + note() + '</p>' : '') + (L.length > 1 && L[1].t - L[0].t < 0.5 ? '<p class="aqn">' + T('Les deux plans se valent à une demi-seconde près : choisis celui qui te plaît, l\'ingénieur ne boudera pas.') + '</p>' : '') +
      '<section class="aqq">' + L.map(carte).join('') + '</section>' + autres +
      '<div class="aqg">' + (G.mode === 'career' && !G.special ? '' : '<div class="btn alt" data-av="back" role="button">' + T('RETOUR AU MENU') + '</div>') + '<div class="btn" data-av="go" role="button">' + T('Sur la grille') + (document.body.classList.contains('touch') ? '' : ' <small>(' + T('Entrée') + ')</small>') + '</div></div></div>';
  }
  /* le plan choisi est monté : pneus du départ, puis ce que fera l'équipe au premier arrêt */
  function mount(G, x) {
    const p = G.player, k = x.start; G.tyLock = O.lock;
    if (G.tyreSets || k !== p.comp) { p.comp = k; p.tire = Trains.mount(G, p, k); p.tt = COMP[k].topt - 22; p.compsUsed = new Set([k]); }
    if (O.lock) { G.plan.comp = k; return; }
    G.stratPlan = x.n ? { i: L.indexOf(x) < 0 ? 0 : L.indexOf(x), n: x.n, laps: x.laps.slice(), comps: x.comps.slice(), litres: litres(G, x), stops: p.pitStops } : null;
    if (x.n) { G.plan.tyres = 4; G.plan.comp = x.comps[0]; G.plan.man = null; if (G.stratPlan.litres.length) { G.plan.fuel = 2; G.plan.litres = clamp(G.stratPlan.litres[0], FUEL.step, FUEL.tank); } }
  }
  function litres(G, x) {
    if (!O.refuel) return []; const cuts = x.laps.concat([O.n]), per = Strat.lapFuel(G, G.player); let f = G.player.fuel - x.laps[0] * per;
    return x.laps.map((l, i) => { const need = i === x.laps.length - 1 ? Strat.fuelNeed(G, G.player, O.n - l) : (cuts[i + 1] - l) * per * 1.06, add = Math.round(clamp(need - Math.max(0, f), 0, FUEL.tank)); f = Math.max(0, f) + add - (cuts[i + 1] - l) * per; return add; });
  }
  function close() { if (el) el.classList.remove('on'); document.body.classList.remove('avant'); Game.avantOpen = false; }
  function go(G) { if (!G.avantOpen) return; mount(G, L[pick]); G.prepDone = true; close(); Tele.want(G); }
  return { on, want, go, close, reset(G) { G.tyLock = false; G.prepDone = false; if (G.avantOpen) close(); }, get plans() { return L; }, get race() { return O; }, choose: (i) => { pick = i; if (Game.avantOpen) draw(Game); } };
})();

Object.assign(I18N.en, {
  'Gommes': 'Tyres', 'quasi équivalent ({d})': 'almost identical ({d})',
  'Air {a} °F, piste {p} °F': 'Air {a} °F, track {p} °F', 'Vent {v} mph': 'Wind {v} mph', 'sec': 'dry'
});          // B39/B40/B41/B62

Object.assign(I18N.en, {
  'Les deux plans se valent à une demi-seconde près : choisis celui qui te plaît, l\'ingénieur ne boudera pas.': 'Both plans are within half a second: pick the one you like, the engineer will not sulk.'
});          // surprise avant-course

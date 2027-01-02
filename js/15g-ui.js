'use strict';
/* =====================================================================
   9i. INTERFACE ET ACCESSIBILITÉ : tutoriel guidé, flèches de l'observateur, delta au meilleur tour, état des 4 pneus,
   classement relatif, modes daltoniens, taille du texte, réduction des mouvements, jeu à une main
   ===================================================================== */
/* couleurs d'état (bon / attention / mauvais) selon le mode daltonien : 0 normal · 1 rouge-vert · 2 bleu-jaune */
const UIC = {
  pal: [['#38e07b', '#ffb020', '#ff4545'], ['#4da3ff', '#ffd23f', '#e07b00'], ['#38e07b', '#ff8fd0', '#ff4545']],
  get m() { return Game.profile ? Game.profile.opt.cb || 0 : 0; },
  good() { return this.pal[this.m][0]; }, warn() { return this.pal[this.m][1]; }, bad() { return this.pal[this.m][2]; },
  lvl(v, a, b) { return v < a ? this.good() : v < b ? this.warn() : this.bad(); }
};

const HudX = (() => {
  let tT = 0, sT = 0, own = null, lapCur = [], lastIdx = -1;
  /* delta : on mémorise la distance → temps du meilleur tour, on compare en direct */
  function trackDelta(G, dt) {
    const p = G.player, R = G.race; if (R.state !== 'green' || R.rolling || R.formation || p.pit) return null;
    const lapD = p.dist - Math.max(0, p.lapIdx) * Track.total, t = G.time - p.lapStart;
    if (p.lapIdx !== lastIdx) { if (lastIdx >= 0 && lapCur.length > 20 && isFinite(p.lastLap) && (!own || p.lastLap <= p.bestLap + 1e-6)) own = lapCur; lapCur = []; lastIdx = p.lapIdx; }
    if (!lapCur.length || lapD - lapCur[lapCur.length - 1][0] > 10) lapCur.push([lapD, t]);
    const lapRef = p.lapIdx >= 1 && Ghost.ref(G) || own;          // face au fantôme d'un ami : l'écart avec son tour
    if (!lapRef || lapD < 5) return null;
    let i = 0; while (i < lapRef.length - 1 && lapRef[i + 1][0] < lapD) i++;
    const a = lapRef[i], b = lapRef[Math.min(i + 1, lapRef.length - 1)], f = b[0] > a[0] ? clamp((lapD - a[0]) / (b[0] - a[0]), 0, 1) : 0;
    return t - (a[1] + (b[1] - a[1]) * f);
  }
  /* pneus : une seule usure par voiture dans la physique ; la répartition suit les charges réelles d'un ovale (avant droit le plus sollicité) */
  const tzCol = (t) => (t < 70 ? '#4da3ff' : t < 85 ? UIC.good() : t < 105 ? '#ffd23f' : UIC.bad());          // froid, bon, chaud, trop chaud
  function tyres(p) {
    const w = p.tire, tt = p.tt || 0, lat = clamp(p.aLat / 25, -1, 1), dir = Track.cornerRadius(p.pj.s, 0) === Infinity ? 0 : 1;
    const wF = p.tireF != null ? p.tireF : w, wR = p.tireR != null ? p.tireR : w, tF = p.ttF != null ? p.ttF : tt, tR = p.ttR != null ? p.ttR : tt;          // A33 : usure et température par essieu, mesurées (gauche/droite : charge du virage)
    return [['AVG', wF * 0.88, tF - 4 + 6 * lat], ['AVD', Math.min(1, wF * 1.16), tF + 6 + 6 * lat * dir], ['ARG', wR * 0.84, tR - 6], ['ARD', Math.min(1, wR * 1.08), tR + 2]];
  }
  function reset() { own = null; lapCur = []; lastIdx = -1; }
  function update(G, dt) {
    const p = G.player, o = G.profile.opt, R = G.race;
    // flèches de l'observateur : une voiture à ta hauteur à gauche / à droite
    let L = 0, Rr = 0;
    if (o.spot !== 0 && (R.state === 'green' || R.state === 'qualy') && !p.out) {
      const sn = Math.sin(p.th), cs = Math.cos(p.th);
      for (const c of G.cars) { if (c === p || c.gone) continue; const rx = c.x - p.x, rz = c.z - p.z, fwd = rx * sn + rz * cs; if (Math.abs(fwd) > 6) continue; const lat = Miroir.s * (rx * cs - rz * sn); if (Math.abs(lat) < 1.1 || Math.abs(lat) > 6) continue; const k = 1 - Math.abs(fwd) / 6; if (lat > 0) L = Math.max(L, k); else Rr = Math.max(Rr, k); }
    }
    const sl = $('spotL'), sr = $('spotR'); sl.style.opacity = L ? (0.35 + 0.65 * L).toFixed(2) : '0'; sr.style.opacity = Rr ? (0.35 + 0.65 * Rr).toFixed(2) : '0';
    if ((tT += dt) < 0.15) return; tT = 0;
    // delta
    const d = o.delta !== 0 && !G.derby ? trackDelta(G, dt) : null, de = $('delta');
    if (d == null) { if (de._t !== '') { de._t = ''; de.textContent = ''; de.style.display = 'none'; } }
    else { const t = (d >= 0 ? '+' : '−') + dec(Math.abs(d), 2); if (de._t !== t) { de._t = t; de.textContent = t; de.style.display = 'block'; de.style.color = d <= 0 ? UIC.good() : UIC.bad(); } }
    // 4 pneus
    const ty = $('tyres');
    if (o.tyres) { ty.style.display = 'grid'; let h = ''; for (const [n, w, temp, zones, grain] of Miroir.gd(HudX.tyres(p))) h += '<div class="ty" style="border-color:' + UIC.lvl(w, 0.45, 0.75) + '"><b>' + T(n) + '</b><span>' + Math.round(w * 100) + '%</span>' + (Phys.temp ? '<em>' + Math.round(temp) + '°</em>' : '') + (zones ? '<i class="tz">' + zones.map((z) => '<u style="background:' + tzCol(z) + '" title="' + Math.round(z) + '° · ' + T(z < 70 ? 'froid' : z < 85 ? 'bon' : z < 105 ? 'chaud' : 'trop chaud') + '"></u>').join('') + '</i>' + (grain > 0.15 ? '<small class="tg">' + T('grainage') + '</small>' : '') : '') + '</div>'; if (ty._h !== h) { ty._h = h; ty.innerHTML = h; } } else ty.style.display = 'none';
    // classement relatif : 3 devant, 3 derrière dans l'ordre de la piste (refonte R1, js/15zzb-classement.js)
    const re = $('relative');
    if (o.relative && R.state !== 'menu') { re.style.display = 'block'; Classement.relative(G, re); }
    else re.style.display = 'none';
  }
  /* flashback (15zzl-flashback.js) : le tour en cours garde les points d'avant l'instant choisi */
  const fbSnap = () => ({ own, lapCur, n: lapCur.length, lastIdx });
  function fbLoad(v) { own = v.own; lapCur = v.lapCur; if (lapCur.length > v.n) lapCur.length = v.n; lastIdx = v.lastIdx; }
  return { update, reset, tyres, fbSnap, fbLoad };
})();

/* commande « stands » selon l'appareil (audit 6 : « limiteur (E) » s'affichait aussi sur téléphone et à la manette) */
function pitKeyTxt() {
  const s = typeof Input !== 'undefined' && Input.state;
  if (s && s.touch) return T('bouton LIMITEUR');
  if (s && s.pad) return T('bouton Y');
  return T('touche {k}', { k: Input.keyLabel('pit') });
}

/* ---------- tutoriel guidé (premier lancement) ---------- */
const Tuto = (() => {
  /* t : clavier (et manette) · tt : écran tactile (audit 6 : le tutoriel parlait de touches sur téléphone) */
  const STEPS = [
    { t: 'Accélère : {gas}, ou la gâchette droite.', tt: 'Accélère : appuie sur la pédale GAZ, en bas à droite.', ok: (G, p) => Math.hypot(p.vx, p.vz) > 30 },
    { t: 'Tourne dans le virage : {left} et {right}, stick ou volant.', tt: 'Tourne dans le virage : fais tourner le volant, en bas à gauche.', ti: 'Tourne dans le virage : incline le téléphone comme un volant.', ok: (G, p, s, dt) => (s.steer = (s.steer || 0) + (Math.abs(p.steer) > 0.25 ? dt : 0)) > 2 },
    { t: 'Freine avant le virage : {brake}, ou la gâchette gauche.', tt: 'Freine avant le virage : appuie sur la pédale FREIN.', ok: (G, p) => p.brk > 0.5 && Math.hypot(p.vx, p.vz) > 25 },
    { t: 'Colle-toi derrière la voiture devant : l\'aspiration te rend plus rapide.', ok: (G, p, s, dt) => (s.d = (s.d || 0) + (p.draft > 0.35 ? dt : 0)) > 2, enter: lead },
    { t: 'Dernière étape : ouvre le menu rapide avec {mDown} (croix à la manette) et choisis « S\'arrêter ce tour ».', tt: 'Dernière étape : touche MENU, puis « S\'arrêter ce tour ».', ok: (G, p) => G.pitReq || !!p.pit }
  ];
  /* premiers tours d'un nouveau joueur, dans son kart, seul en piste : accélérer, tourner, freiner, puis un tour complet */
  const DEBUT = [
    Object.assign({}, STEPS[0], { ok: (G, p) => Math.hypot(p.vx, p.vz) > 14 }), STEPS[1], Object.assign({}, STEPS[2], { ok: (G, p) => p.brk > 0.5 && Math.hypot(p.vx, p.vz) > 9 }),
    { t: 'Maintenant, un tour complet. Freine en ligne droite, tourne, puis accélère à la sortie.', enter: (G, s) => { s.d0 = G.player.dist; }, ok: (G, p, s) => p.dist - s.d0 > Track.total }
  ];
  let L = STEPS, debut = false;
  /* étape aspiration : la voiture d'entraînement réapparaît juste devant, un peu moins vite que toi */
  function lead(G) {
    const p = G.player, o = G.cars[1]; if (!o || o === p) return;
    const v = Math.max(25, Math.hypot(p.vx, p.vz) * 0.9); o.place(p.pj.s + 20, clamp(p.pj.lat, -3, 3));
    o.vx = Math.sin(o.th) * v; o.vz = Math.cos(o.th) * v; o.gone = o.out = false; o.group.visible = true;
    o.dist = p.dist + 20; o.prevS = o.pj.s; o.lapIdx = Math.floor(o.dist / Track.total);
    if (o.ai) { o.ai.baseLat = o.ai.lat = o.pj.lat; o.ai.wob = 0; o.ai.aggr = 0; o.ai.mode = 'follow'; o.ai.noLine = true; o.ai.lw = 0; }      // ligne stable, facile à suivre (sans ligne de course : elle reste dans son couloir)
  }
  let on = false, k = 0, st = {}, wait = 0;
  /* deb : tout nouveau joueur, juste après la création de son écurie ; on finit dans sa carrière et non à l'accueil */
  function start(G, deb) {
    on = true; k = 0; st = {}; wait = 0; debut = !!deb; L = debut ? DEBUT : STEPS;
    if (debut) {
      G.endSpecial(); G.special = { id: 'tuto', track: 'kart2', disc: 'kart', era: 'kart' }; G.setMode('quick'); G.trackOverride = 'kart2'; G.raceDiscId = 'kart'; G.hideTitle(); G.startRace();
      for (const c of G.cars) if (c !== G.player) { c.gone = c.out = c.absent = true; c.group.visible = false; } G.fieldN = 1; G.updateRanking(); G.player.place(10, 0); G.race.laps = 99; G.race.state = 'grid'; G.race.t = 0; $('tuto').classList.add('on'); render(); return;
    }
    G.endSpecial(); G.special = { id: 'tuto', track: 'inter' }; G.setMode('quick'); G.trackOverride = 'inter'; G.hideTitle();
    G.startRace(); for (const c of G.cars) if (c !== G.player && c.idx !== 1) { c.gone = true; c.out = true; c.group.visible = false; }
    const o = G.cars[1]; o.place(40, 0); if (o.ai) o.ai.skill = 0.55; G.player.place(10, 0); G.race.laps = 99; G.race.state = 'grid'; G.race.t = 0;
    $('tuto').classList.add('on'); render();
  }
  function stop(G, done) {
    if (!on) return; on = false; $('tuto').classList.remove('on'); G.root.meta.tuto = 1; G.persist();
    if (done) G.toast('Tutoriel terminé : à toi de jouer !', 2600);
    if (debut) { debut = false; G.endSpecial(); G.raceDiscId = null; G.setMode('career'); G.linkCareer(); G.enterHub(); return; }
    G.endSpecial(); G.startRace(); G.race.state = 'menu'; G.showTitle();
  }
  function render() { $('tuStep').textContent = T('Étape {a}/{b}', { a: Math.min(k + 1, L.length), b: L.length }); const S = L[Math.min(k, L.length - 1)]; $('tuTxt').textContent = T(S.ti && Input.state.tilt === 'ok' ? S.ti : S.tt && Input.state.touch ? S.tt : S.t, Object.fromEntries(['gas', 'brake', 'left', 'right', 'mDown'].map((a) => [a, Input.keyLabel(a)]))); }
  function update(G, dt) {
    if (!on || G.race.state !== 'green') return;
    if (wait > 0) { wait -= dt; if (wait <= 0) { k++; st = {}; if (k >= L.length) { stop(G, true); return; } if (L[k].enter) L[k].enter(G, st); render(); } return; }
    if (L[k].ok(G, G.player, st, dt)) { wait = 1.2; $('tuTxt').textContent = '✓ ' + T('Bien joué !'); Sound.chime && Sound.chime(); }
  }
  return { start, stop, update, get on() { return on; } };
})();

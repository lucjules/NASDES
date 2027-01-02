'use strict';
/* =====================================================================
   LOT 7 · SAM, L'INGÉNIEUR
   - écoute la voiture du joueur pendant la course (jamais en pilote automatique) : temps en sous-virage (volant en butée, la voiture
     ne tourne pas assez), en survirage (l'arrière glisse, on contre-braque), au rupteur en ligne droite, température et usure des pneus ;
   - à l'écran des réglages : ce qu'il a vu et ce qu'il propose, appliqué d'un clic ;
   - réglage simple pour débuter : Stabilité, Vitesse de pointe, Agilité (chaque cran bouge les vrais réglages) ;
   - préréglages Qualif, Course et Départ (en plus des existants) ;
   - carrière : un réglage mémorisé par circuit (profile.setups), repris à chaque visite.
   ===================================================================== */
/* les préréglages ne touchent ni aux gommes ni à l'essence : « Qualif » laissait sinon 30 % d'essence et des tendres pour la course */
SETUP_PRESETS.push(
  { id: 'qualy', name: 'Qualif', v: { df: 1, press: -1, camber: 2, bal: 1, stiff: 1, bias: 0, gear: 0 } },
  { id: 'race', name: 'Course', v: { df: 0, press: 1, camber: -1, bal: -1, stiff: 0, bias: 0, gear: 0 } },
  { id: 'start', name: 'Départ', v: { df: 1, press: 0, camber: 0, bal: -1, stiff: 0, bias: -1, gear: -2 } }
);
const Eng = (() => {
  let tel = null;           // relevés de la dernière course : { track, laps, corner, us, os, lim, straight, tt, ttN, wear0, wear, comp }
  const SIMPLE = [
    { key: 'stab', label: 'Stabilité', hint: 'La voiture pardonne plus : moins vive, plus sûre au freinage', ch: { bal: -1, stiff: -1, bias: -1 } },
    { key: 'top', label: 'Vitesse de pointe', hint: 'Plus vite en ligne droite, moins d\'adhérence en virage', ch: { df: -1, gear: 1 } },
    { key: 'agil', label: 'Agilité', hint: 'La voiture tourne plus volontiers, l\'arrière peut décrocher', ch: { bal: 1, camber: 1 } }
  ];
  /* relevé : appelé à chaque image de course */
  function step(G, dt) {
    const p = G.player, R = G.race;
    if (!p || R.state !== 'green' || p.finished || p.out || p.pit || p._autoOn || G.special || Replay.on.v) return;
    if (!tel || tel.key !== G.raceKey) tel = { key: G.raceKey, track: Track.id, disc: (G.curDisc || {}).id, laps: 0, corner: 0, us: 0, os: 0, lim: 0, straight: 0, tt: 0, ttN: 0, wear0: p.tire || 0, wear: 0, comp: p.comp | 0, lap0: p.lapNo };
    const v = Math.abs(p.vf || 0); if (v < 12) return;
    const pf = carPerf(p, {}), curve = isFinite(Track.cornerRadius(p.pj.s, 0)), slip = Math.abs(p.vl || 0) / (v + 3);
    if (curve) {
      tel.corner += dt;
      if (Math.abs(p.steer) > 0.85 && (p.tx || 0) < 1.3 && Math.abs(p.aLat || 0) > 0.8 * pf.grip) tel.us += dt;          // volant en butée, la voiture glisse de l'avant
      if (slip > Math.max(0.14, 1.5 * (p.P.apT || 0)) && p.steer * (p.w || 0) < 0) tel.os += dt;                                                   // l'arrière glisse et on contre-braque
    } else {
      tel.straight += dt; if (v > 0.975 * pf.vMax) tel.lim += dt;
    }
    if (Phys.temp) { tel.tt += p.tt; tel.ttN++; }
    tel.laps = Math.max(0, p.lapNo - tel.lap0); tel.wear = (p.tire || 0) - tel.wear0; tel.comp = p.comp | 0;
  }
  /* ce que Sam conclut : phrases et changements proposés (bornés à ±5) */
  function advice(S) {
    const out = [];
    if (!tel || tel.corner + tel.straight < 40) return { ready: false, lines: [], ch: {} };
    const ch = {}, add = (k, d) => { ch[k] = (ch[k] || 0) + d; };
    const us = tel.us / Math.max(1, tel.corner), os = tel.os / Math.max(1, tel.corner), lim = tel.lim / Math.max(1, tel.straight);
    if (us > 0.1) { out.push(T('Elle sous-vire : {p} % du temps en virage, le volant en butée.', { p: Math.round(us * 100) })); add('bal', 1); add('camber', 1); }
    if (os > 0.06 && !SLIDE_DEG[tel.disc]) {          // drift, terre, rallycross : l'arrière qui glisse, c'est le but
      out.push(T('L\'arrière décroche : {p} % du temps en virage à contre-braquer.', { p: Math.round(os * 100) })); add('bal', -1); add('stiff', -1); if (os > 0.12) add('bias', -1); }
    if (lim > 0.2) { out.push(T('Tu es au rupteur {p} % du temps en ligne droite : rapports trop courts.', { p: Math.round(lim * 100) })); add('gear', 1); }
    else if (lim < 0.02 && tel.straight > 30 && us < 0.05 && (os < 0.03 || SLIDE_DEG[tel.disc])) { out.push(T('La voiture est saine : on peut gagner en vitesse de pointe.')); add(fields().includes('df') ? 'df' : 'gear', fields().includes('df') ? -1 : 1); }
    if (Phys.temp && tel.ttN > 60) {
      const C = COMP[tel.comp] || COMP[1], dT = tel.tt / tel.ttN - C.topt;
      if (dT < -10) { out.push(T('Pneus trop froids : {d} °C sous leur fenêtre.', { d: Math.round(-dT) })); add('press', -1); add('camber', 1); }
      else if (dT > 12) { out.push(T('Pneus trop chauds : {d} °C au-dessus de leur fenêtre.', { d: Math.round(dT) })); add('press', 1); add('camber', -1); }
    }
    if (tel.laps >= 2 && tel.wear / tel.laps > 0.06) { out.push(T('Ils s\'usent vite : {p} % par tour.', { p: Math.round(100 * tel.wear / tel.laps) })); add('camber', -1); add('press', 1); }
    for (const k in ch) { if (!fields().includes(k)) { delete ch[k]; continue; } ch[k] = clamp(S[k] + ch[k], -5, 5) - S[k]; if (!ch[k]) delete ch[k]; }
    if (!out.length) out.push(T('Rien à redire : la voiture est bien réglée pour ta façon de piloter.'));
    return { ready: true, lines: out, ch };
  }
  /* réglage simple : position (−5..5) déduite des vrais réglages */
  const fields = () => Sport.of(Game.setupDisc()).setup;          // réglages que la voiture possède (05z-sports.js)
  function simpleVal(S, it) { const F = fields(); let a = 0, n = 0; for (const k in it.ch) if (F.includes(k)) { a += S[k] * Math.sign(it.ch[k]); n++; } return clamp(Math.round(a / Math.max(1, n)), -5, 5); }
  function simpleMove(S, key, d) { const it = SIMPLE.find((x) => x.key === key); if (!it) return; const F = fields(); for (const k in it.ch) if (F.includes(k)) S[k] = clamp(S[k] + d * it.ch[k], -5, 5); }
  /* carrière : le circuit de la prochaine manche (celui dont on règle la voiture) */
  function nextTrack(G) { try { return G.mode === 'career' && G.career ? Career.venue(G.career).track : null; } catch (e) { return null; } }
  const dk = (k, d) => T(((setupDef(Tyres.menuDisc()).find((x) => x.key === k) || {}).label) || k) + ' ' + (d > 0 ? '+' : '−') + Math.abs(d);
  /* au départ de chaque course : une clé par course (le relevé repart à zéro) ; en carrière, réglage mémorisé pour ce circuit (sinon le réglage actuel devient le sien) */
  function raceStart(G) {
    if (G.mode === 'career' && G.profile && G.career) {
      const pr = G.profile, tr = nextTrack(G); pr.setups = pr.setups || {};
      if (tr) { if (pr.setups[tr]) Object.assign(pr.setup, pr.setups[tr]); else pr.setups[tr] = Object.assign({}, pr.setup); }
    }
    G.raceKey = (G.raceKey || 0) + 1;
  }
  return { step, raceStart, advice, SIMPLE, simpleVal, simpleMove, nextTrack, dk, get tel() { return tel; } };
})();

/* ---------- branchements ---------- */
{
  const G = Game;
  // R3 : les deux surcouches de ce fichier sont résorbées dans 15-game.js : Eng.step dans Game.update, Eng.raceStart dans Game.startRace
  const rs = G.renderSetup;
  G.renderSetup = function () {
    const r = rs.apply(this, arguments), S = this.profile.setup, tr = Eng.nextTrack(this);
    // réglage simple, en tête
    let h = '<h3 class="sech" style="margin-top:0">' + T('RÉGLAGE SIMPLE') + '</h3>';
    for (const it of Eng.SIMPLE) { if (!Object.keys(it.ch).some((k) => Sport.of(this.setupDisc()).setup.includes(k))) continue; const v = Eng.simpleVal(S, it); h += '<div class="stp"><div class="sl"><b>' + T(it.label) + '</b><small>' + T(it.hint) + '</small></div><div class="pm' + (v <= -5 ? ' no' : '') + '" data-su="simple:' + it.key + ':-1" role="button" aria-label="' + T(it.label) + ' −">−</div><div class="val">' + (v > 0 ? '+' : '') + v + '</div><div class="pm' + (v >= 5 ? ' no' : '') + '" data-su="simple:' + it.key + ':1" role="button" aria-label="' + T(it.label) + ' +">+</div></div>'; }
    h += '<h3 class="sech">' + T('RÉGLAGE DÉTAILLÉ') + '</h3>';
    const rows = $('suRows'); if (rows) rows.insertAdjacentHTML('afterbegin', h);
    // Sam
    const A = Eng.advice(S), side = $('suSide');
    let s = '<h3 class="sech">' + T('SAM, TON INGÉNIEUR') + '</h3>';
    if (tr && TRACKS[tr]) s += '<div class="note" style="margin:0 0 6px">' + T('Réglage mémorisé pour {t}.', { t: T(TRACKS[tr].name) }) + '</div>';
    if (!A.ready) s += '<div class="note">' + T('Fais quelques tours en course : je te dirai ce que je vois.') + '</div>';
    else {
      s += '<div class="note" style="margin:0">' + A.lines.map(escH).join('<br>') + '</div>';
      const ks = Object.keys(A.ch);
      if (ks.length) s += '<div class="note" style="margin:6px 0 0"><b>' + T('Je propose :') + '</b> ' + escH(ks.map((k) => Eng.dk(k, A.ch[k])).join(', ')) + '</div><div class="pre"><div class="comp on" data-su="eng:apply" role="button">' + T('Appliquer ses conseils') + '</div></div>';
    }
    if (side) side.insertAdjacentHTML('beforeend', s);
    return r;
  };
  { const sd = $('suSide'); if (sd) sd.addEventListener('pointerdown', (e) => { const c = e.target.closest ? e.target.closest('[data-su]') : null; if (c) { e.preventDefault(); G.setupAct(c.dataset.su); } }); }
  const sa = G.setupAct;
  G.setupAct = function (a) {
    const S = this.profile.setup, [k, x, y] = a.split(':');
    if (k === 'simple' || k === 'eng') {
      if (k === 'simple') Eng.simpleMove(S, x, +y);
      else { const A = Eng.advice(S); for (const q in A.ch) S[q] = clamp(S[q] + A.ch[q], -5, 5); this.toast(T('Réglages de Sam appliqués'), 1600); }
      this.applyUpgrades(this.player); this.persist();
    } else sa.apply(this, arguments);
    const tr = Eng.nextTrack(this); if (tr) { this.profile.setups = this.profile.setups || {}; this.profile.setups[tr] = Object.assign({}, S); this.persist(); }
    if (k === 'simple' || k === 'eng') this.renderSetup();
  };
}

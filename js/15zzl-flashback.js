'use strict';
/* =====================================================================
   15zzl. FLASHBACK : revenir quelques secondes en arrière pendant la course et repartir de là, comme dans les jeux de F1 récents.
   - Pendant la course, l'état complet est copié 4 fois par seconde (les 15 dernières secondes) : voitures (position, vitesse,
     pneus, carburant, dégâts, mécanique, IA, stands, pénalités), course (temps, tours, classement, drapeaux, voiture de sécurité,
     neutralisation virtuelle), débris et pièces sur la piste, commissaires, cônes, temps forts, télémétrie, traces de pneus.
     La tôle (bosses, rayures, pièces arrachées) est reconstruite à l'identique à partir du journal des chocs.
   - Touche B (remappable) ou bouton ⟲ (tactile) : la course se fige puis se
     rembobine. ← → (croix, LB / RB, stick ; ◀◀ ▶▶ au doigt, ou la barre) pour choisir l'instant ; Entrée (A, REPRENDRE ICI)
     pour repartir de là ; Échap (B, Start, ANNULER) pour revenir au direct sans rien changer (le flashback n'est pas compté).
   - Réglage Aides › Flashbacks : désactivés, 1, 3, 5, 10 ou illimités par course.
   - Pas en contre-la-montre, à plusieurs sur un écran, pendant le tutoriel, en qualifications ni après ta ligne d'arrivée.
   ===================================================================== */

/* ---------- copie d'un état : les objets de données sont copiés champ par champ puis rendus EN PLACE (mêmes objets : les
   références croisées restent justes). Les objets d'affichage (Three.js, DOM, tableaux typés) ne sont jamais touchés ;
   les voitures et le jeu sont gardés comme références (ce sont des racines, copiées à part). ---------- */
const Snap = (() => {
  const OP = Object.prototype, SKIP = { skip: 1 };
  const isData = (v) => { if (Array.isArray(v) || v instanceof Map || v instanceof Set) return true; const p = Object.getPrototypeOf(v); return p === OP || p === null; };
  /* roots : objets à copier ; stop(v) : référence gardée telle quelle ; skipOf(o) : clés à ne pas toucher sur o (ou null) */
  function take(roots, stop, skipOf) {
    const seen = new Map(), todo = [];
    const val = (v) => {
      if (v === null || typeof v !== 'object') return typeof v === 'function' ? SKIP : v;
      if (seen.has(v)) return v;
      if (stop(v)) return v;
      if (!isData(v)) return SKIP;
      seen.set(v, null); todo.push(v); return v;
    };
    for (const r of roots) if (r && typeof r === 'object' && !seen.has(r)) { seen.set(r, null); todo.push(r); }
    while (todo.length) {
      const o = todo.pop(); let c;
      if (Array.isArray(o)) { c = new Array(o.length); for (let i = 0; i < o.length; i++) c[i] = val(o[i]); }
      else if (o instanceof Map) { c = []; for (const [k, v] of o) c.push(val(k), val(v)); }
      else if (o instanceof Set) { c = []; for (const v of o) c.push(val(v)); }
      else { c = {}; const sk = skipOf(o); for (const k of Object.keys(o)) { if (sk && sk[k]) continue; const v = val(o[k]); if (v !== SKIP) c[k] = v; } }
      seen.set(o, c);
    }
    return seen;
  }
  function put(rec, stop, skipOf) {
    const keep = (v) => typeof v === 'function' || (v !== null && typeof v === 'object' && !isData(v) && !stop(v));          // affichage : on n'y touche pas
    for (const [o, c] of rec) {
      if (Array.isArray(o)) { o.length = c.length; for (let i = 0; i < c.length; i++) if (c[i] !== SKIP) o[i] = c[i]; }
      else if (o instanceof Map) { o.clear(); for (let i = 0; i < c.length; i += 2) if (c[i] !== SKIP && c[i + 1] !== SKIP) o.set(c[i], c[i + 1]); }
      else if (o instanceof Set) { o.clear(); for (const v of c) if (v !== SKIP) o.add(v); }
      else {
        const sk = skipOf(o), cls = !isData(o);
        for (const k of Object.keys(o)) {          // champ apparu depuis : retiré (sur une instance de classe : remis à undefined, sans changer sa forme)
          if (k in c || (sk && sk[k])) continue; const v = o[k]; if (v === undefined || keep(v)) continue;
          if (cls) { try { o[k] = undefined; } catch (e) { /* accesseur */ } } else delete o[k];
        }
        for (const k in c) if (o[k] !== c[k]) { try { o[k] = c[k]; } catch (e) { /* accesseur sans mutateur */ } }
      }
    }
  }
  return { take, put, isData };
})();

const Flashback = (() => {
  const G = Game;
  const EVERY = 0.25, KEEP = 15, LIMITS = [0, 1, 3, 5, 10, Infinity];
  const LABELS = ['Désactivés', '1 par course', '3 par course', '5 par course', '10 par course', 'Illimités'];
  let ring = [], acc = 0, used = 0, on = false, F = null, stopSet = new Set(), el = null, btn = null, holdDir = 0, auto = 0, dueOut = false, shown = new Map();          // shown : tôle montrée pendant qu'on choisit l'instant (voiture → état)

  /* ---------- ce qui est copié ---------- */
  const NOKEY = (list) => { const o = Object.create(null); for (const k of list) o[k] = 1; return o; };
  const CAR_SKIP = NOKEY(['group', 'pivot', 'geo', 'restPos', 'baseCol', 'dentAmt', 'bodyMesh', 'decals', 'brakeMesh', 'logoMesh', 'stkMesh', 'wheels', 'head', '_wrGeo', 'wRig', 'livery',
    'fxPal', 'lampCol', '_mv', '_bb', '_bbGeo', '_dlog', '_slog', '_sk', 'ctrl', 'kind', 'lod', '_paintSig', 'sndVar', '_autoOn', '_flap']);
  const GAME_SKIP_BASE = ['paused', 'profile', 'root', 'career', 'perf', 'fps', 'cars', 'player', 'panelKind', 'panelThen', 'storyThen', 'calibBack', 'hubTab', 'hubSubTab', 'setGroup', 'setView',
    'qTab', 'qAdv', 'qOpg', 'qView', '_qFiche', 'setFold', 'nc', 'ced', 'edState', 'stkSel', 'lvCode', 'mgrSpd', 'wkSel', 'stSel', '_seeking', '_irq', '_rpOrder', '_rpT', '_rpEnd', '_phPlay', '_phList', 'curDisc', 'venue',
    'special', 'careerSide', 'wkRun', 'trackOverride', 'raceDiscId', 'spTrack', 'spMode', 'mode', 'champRun', '_qBak', 'gridSlots', 'startMode'];
  let GAME_SKIP = NOKEY(GAME_SKIP_BASE);
  const skipOf = (o) => (o === G ? GAME_SKIP : o instanceof Car ? CAR_SKIP : null);
  const isStop = (v) => v instanceof Car || stopSet.has(v);
  /* modules à fermeture : fbState() donne leurs données (copiées comme le reste), fbSet() reprend les variables simples */
  const MODS = () => [Parts, Incidents, PaceCar, Cones, Moments, Tele, CarMap, Chatter, Radio, Vif, Fun];
  const DATA = () => [Weather, Caution, Rules, Qualy, PitPlay, PitGame, CatchUp, typeof Endu !== 'undefined' ? Endu.on : null, typeof Chatter !== 'undefined' ? Chatter.state : null];

  function buildStops() {
    stopSet = new Set([G, G.profile, G.root, G.career, G.curDisc, G.venue, G.special, G.careerSide, G.wkRun, CFG, Track, Track.def].filter((x) => x && typeof x === 'object'));
    GAME_SKIP = NOKEY(GAME_SKIP_BASE.concat(Object.keys(G).filter((k) => /Open$/.test(k) || /^_fb/.test(k))));
  }
  function take() {
    const wrap = MODS().map((m) => (m && m.fbState ? m.fbState() : null));
    const rec = Snap.take([G, ...G.cars, ...DATA(), ...wrap], isStop, skipOf);
    return {
      t: G.race.t, ra: Math.max(0, Replay.abs - Replay.STEP), rec,          // ra : temps absolu du replay (le tampon oublie sa plus vieille minute dans les longues courses)
      wrap, pd: G.player.dmg || 0,
      fx: FX.fbSnap(), skid: Skid.fbSnap(), rp: Replay.fbSnap(), tel: Telem.fbSnap(), hud: HudX.fbSnap(), heat: Amb.heatSnap(), body: G.cars.map(bodyOf),
      ctl: G.cars.map((c) => [c.ctrl, c._humanCtrl]), pc: G.playerCtrl          // qui conduit : le joueur, ou l'IA des stands / du relais
    };
  }
  /* état de la tôle : chocs, rayures, pièces arrachées, et leurs journaux (une réparation aux stands en ouvre de nouveaux) */
  function bodyOf(c) { const d = c._dlog || (c._dlog = []), s = c._slog || (c._slog = []); return [d.length, s.length, c.lost | 0, d, s]; }
  /* tôle : remise à neuf puis chocs, pièces arrachées et rayures rejoués dans l'ordre, de l'état `at` à l'état b.
     keep : seulement pour montrer l'instant choisi, les journaux restent entiers */
  function body(c, b, at, keep) {
    if (!c.geo || !c.restPos || !b) return;
    const same = b.every((v, i) => v === at[i]), dl = b[3], sl = b[4], d0 = c._dlog, s0 = c._slog;
    if (keep) shown.set(c, b); else { shown.delete(c); dl.length = Math.min(dl.length, b[0]); sl.length = Math.min(sl.length, b[1]); c._dlog = dl; c._slog = sl; }
    if (same) return;
    const g = c.geo, pa = g.attributes.position, ca = g.attributes.color;
    if (!pa || pa.array.length !== c.restPos.length) return;
    pa.array.set(c.restPos); if (ca && c.baseCol && ca.array.length === c.baseCol.length) ca.array.set(c.baseCol); if (c.dentAmt) c.dentAmt.fill(0); Chassis.sync(c);          // sync : vitres remises à neuf aussi, avant de rejouer les chocs
    c.lost = 0; c._dlog = null; try { for (let i = 0; i < b[0] && i < dl.length; i++) if (dl[i].hide) Mech.hidePart(c, dl[i].hide); else dentCar(c, dl[i]); } finally { c._dlog = keep ? d0 : dl; }
    for (let id = 1; id <= 4; id++) if (b[2] & (1 << id)) Mech.hidePart(c, id); c.lost = b[2];
    if (typeof Scratch !== 'undefined') { Scratch.reset(c); c._slog = null; try { for (let i = 0; i < b[1] && i < sl.length; i++) { const s = sl[i]; Scratch.add(c, s[0], s[1], s[2], s[3]); } } finally { c._slog = keep ? s0 : sl; } }
    pa.needsUpdate = true; if (ca) ca.needsUpdate = true; CarFinish.normals(g); g.computeBoundingSphere(); overlayFollow(c);
    c.dirtAp = 0; c._bandComp = -1;          // salissures et bande de gomme refaites aux images suivantes
  }
  function restore(cp) {
    const lapsBefore = new Map(G.cars.map((c) => [c, c.lapIdx])), at = G.cars.map((c) => shown.get(c) || bodyOf(c)), peakBefore = typeof CatchUp !== 'undefined' ? CatchUp.peak : 0;          /* N-C15 : le pic de rattrapage ne redescend jamais */          // at : tôle affichée, lue avant que les pièces perdues soient rendues
    PitCrew.clear();
    Snap.put(cp.rec, isStop, skipOf); if (typeof CatchUp !== 'undefined') CatchUp.peak = Math.max(CatchUp.peak, peakBefore);
    MODS().forEach((m, i) => { if (m && m.fbSet && cp.wrap[i]) m.fbSet(cp.wrap[i]); });
    FX.fbLoad(cp.fx); Skid.fbLoad(cp.skid); Replay.fbLoad(cp.rp); Telem.fbLoad(cp.tel, { lapsBefore }); HudX.fbLoad(cp.hud); Amb.heatLoad(cp.heat);
    G.cars.forEach((c, i) => { const k = cp.ctl[i]; if (k && k[0]) { c.ctrl = k[0]; if (k[1] || c._humanCtrl) c._humanCtrl = k[1]; } });
    if (cp.pc) G.playerCtrl = cp.pc;
    G.cars.forEach((c, i) => { body(c, cp.body[i], at[i]); c.pivot.position.set(0, 0, 0); c.group.visible = !c.gone; c._sk = null; c._bandComp = -1; });
    Voice.cancel(); Assist.reset();
    G.updateRanking(); G.hudT = G.towerT = 9;
  }

  /* ---------- la course telle qu'elle était, pendant qu'on choisit l'instant ----------
     Le replay ne rejoue que la position des voitures. Débris, pièces tombées, cônes, voiture de sécurité, traces de pneus, pneu crevé,
     tôle et chaleur des freins viennent de la copie la plus proche (avant : ils restaient ceux de la fin, on voyait l'épave et ses
     débris rouler avant l'accident). */
  const VIS = ['flat', 'heat', 'comp', 'roof', 'dents', '_whOff', '_bmpOffF', '_bmpOffR'], VMOD = () => [Parts, PaceCar, Cones, Vif, Fun];
  function visSnap() { const w = VMOD().map((m) => m.fbState()); return { w, rec: Snap.take([...w, ...G.cars.map((c) => c.dz)], isStop, skipOf), fx: FX.fbSnap(), heat: Amb.heatSnap(), body: G.cars.map(bodyOf), fw: G.cars.map((c) => c._flatW), pose: G.cars.map((c) => [c.group.position.clone(), c.group.rotation.clone(), c.pivot.position.clone(), c.pivot.rotation.clone()]) }; }
  function visMods(w) { VMOD().forEach((m, i) => { m.fbSet(w[i]); if (m === PaceCar) m.update(0, G); }); }
  function show(k) {
    if (F.shown === k) return; F.shown = k; const cp = F.list[k], all = MODS();
    const part = new Map(); for (const o of F.vis.rec.keys()) { const c = cp.rec.get(o); if (c) part.set(o, c); }
    Snap.put(part, isStop, skipOf); visMods(VMOD().map((m) => cp.wrap[all.indexOf(m)]));
    for (const c of G.cars) { const o = cp.rec.get(c); if (o) for (const f of VIS) c[f] = o[f]; }
    FX.fbLoad(cp.fx); Skid.fbShow(cp.skid);
  }
  /* une voiture par image au plus (chaque choc rejoué prend quelques millièmes de seconde), la tienne d'abord */
  function showBody() {
    const cp = F.list[F.shown];
    for (const c of [G.player, ...G.cars]) { const b = cp.body[c.idx], at = shown.get(c) || F.vis.body[c.idx]; if (b && !b.every((v, i) => v === at[i])) { body(c, b, at, true); return; } }
  }
  function showBack(f) {          // annulation : tout revient comme à l'ouverture
    const V = f.vis; Snap.put(V.rec, isStop, skipOf); visMods(V.w); FX.fbLoad(V.fx); Skid.fbShow(null); Amb.heatLoad(V.heat);
    G.cars.forEach((c, i) => { const at = shown.get(c); c.dents = f.live[i].dents; if (at) body(c, V.body[i], at); c._flatW = V.fw[i]; const p = V.pose[i]; c.group.position.copy(p[0]); c.group.rotation.copy(p[1]); c.pivot.position.copy(p[2]); c.pivot.rotation.copy(p[3]); });
  }

  /* ---------- enregistrement pendant la course ---------- */
  const limit = () => LIMITS[clamp(G.profile && G.profile.opt.flash != null ? G.profile.opt.flash : 5, 0, 5)];
  const left = () => Math.max(0, limit() - used);
  function why() {          // '' : le flashback est possible ; sinon la raison
    const R = G.race, sp = G.special;
    if (!limit()) return 'Flashbacks désactivés (Réglages › Pilotage)';
    if (sp && sp.id === 'ta') return 'Pas de flashback en contre-la-montre';
    if (G.netRun) return 'Pas de flashback en course en ligne';
    if ((typeof Duo !== 'undefined' && Duo.on) || (sp && sp.id === 'duo')) return 'Pas de flashback à plusieurs sur un écran';
    if (typeof Tuto !== 'undefined' && Tuto.on) return 'Pas de flashback pendant le tutoriel';
    if (R.state !== 'green' || G.qualy || G.player.finished || G.player.gone) return 'Flashback possible seulement en course';
    if (!left()) return 'Plus de flashback pour cette course';
    if (!ring.length || R.t - ring[0].t < 0.9 || !Replay.available()) return 'Rien à rembobiner pour l\'instant';
    return '';
  }
  function record(dt) {          // fin de chaque pas de course (Game.simStep), après le replay
    if (on || !limit() || G.race.state !== 'green' || G.player.finished || G.qualy || (typeof Duo !== 'undefined' && Duo.on) || (G.special && G.special.id === 'ta')) { acc = EVERY; return; }
    acc += dt; if (acc < EVERY) return; acc = 0;
    try { ring.push(take()); } catch (e) { if (!G._fbErr) { G._fbErr = 1; console.warn(e); } return; }
    while (ring.length > 2 && ring[ring.length - 1].t - ring[0].t > KEEP) ring.shift();
    sync();
  }
  function reset(keep) { if (on) close(false); dueOut = false; ring = []; acc = EVERY; if (keep !== true) used = 0;          // keep : nouveau départ après un drapeau rouge, le compte continue
    buildStops(); sync(); }

  /* ---------- l'écran du flashback ---------- */
  const fmt = (s) => (s < 0 ? '−' : '') + Math.abs(s).toFixed(1).replace('.', I18N.lang === 'en' ? '.' : ',') + ' s';
  function ui() {
    if (el) return el;
    el = document.createElement('div'); el.id = 'fback'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T('Flashback'));
    el.innerHTML = '<div class="fbFx" aria-hidden="true"></div><div class="fbTop"><span class="fbIc" aria-hidden="true">⟲</span><b>' + T('FLASHBACK') + '</b><span id="fbInfo" aria-live="polite"></span></div><div class="fbOut">' + T('VOITURE HORS COURSE') + '</div>'
      + '<div class="fbPanel"><div class="fbBar"><div class="btn sm alt" id="fbBack" role="button" aria-label="' + T('Reculer') + '">◀◀</div>'
      + '<div class="fbTrack"><input type="range" id="fbSeek" min="0" max="1000" value="1000" aria-label="' + T('Instant de reprise') + '"><div id="fbTicks" aria-hidden="true"></div></div>'
      + '<div class="btn sm alt" id="fbFwd" role="button" aria-label="' + T('Avancer') + '">▶▶</div></div>'
      + '<div class="fbBar"><div class="btn sm" id="fbGo" role="button">' + T('REPRENDRE ICI') + '</div><div class="btn sm alt" id="fbNo" role="button">' + T('ANNULER') + '</div></div>'
      + '<div class="fbHelp" id="fbHelp"></div></div>';
    document.body.appendChild(el);
    const hold = (id, d) => { const b = el.querySelector('#' + id); const up = () => { if (holdDir === d) holdDir = 0; };
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); holdDir = d; auto = 0; try { b.setPointerCapture(e.pointerId); } catch (er) {} });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => b.addEventListener(n, up)); };
    hold('fbBack', -1); hold('fbFwd', 1);
    const tap = (id, fn) => el.querySelector('#' + id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
    tap('fbGo', () => resume()); tap('fbNo', () => close(true));
    const sk = el.querySelector('#fbSeek');
    sk.addEventListener('pointerdown', () => { if (F) { F.drag = true; auto = 0; } });
    sk.addEventListener('input', () => { if (!F) return; auto = 0; F.drag = true; F.t = F.t0 + (F.t1 - F.t0) * sk.value / 1000; F.snap = false; });
    const end = () => { if (F) { F.drag = false; F.idle = 0; } };
    sk.addEventListener('pointerup', end); sk.addEventListener('change', end);
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    return el;
  }
  function help() {
    const s = Input.state, h = $('fbHelp'); if (!h) return;
    if (!F || !F.out) { const b = $('fbNo'); if (b) b.textContent = T('ANNULER'); }
    if (F && F.out) { h.textContent = s.touch ? T('Voiture hors course : choisis un instant et reprends, ou abandonne') : s.pad ? T('Voiture hors course · A : reprendre ici · B : abandonner') : T('Voiture hors course · Entrée : reprendre ici · Échap : abandonner'); return; }
    h.textContent = s.touch ? T('Maintiens ◀◀ ou ▶▶ (ou glisse la barre) pour choisir l\'instant') : s.pad ? T('◀ ▶ ou LB RB : choisir l\'instant · A : reprendre ici · B : annuler') : T('← → : choisir l\'instant · Entrée : reprendre ici · Échap : annuler');
  }
  /* le point de reprise : le dernier instant copié avant la position du curseur */
  function cpAt(t) { let k = 0; for (let i = 0; i < F.list.length; i++) if (F.list[i].rt <= t + 1e-3) k = i; return k; }
  function draw(force) {
    if (!F) return; F.uiT = (F.uiT || 0) + 1; if (!force && F.uiT % 3) return;
    const k = cpAt(F.t), cp = F.list[k], back = cp.t - F.now, n = left() === Infinity ? T('illimités') : String(left());
    const info = fmt(back) + ' · ' + T('Flashbacks restants : {n}', { n });
    const i = $('fbInfo'); if (i._v !== info) { i._v = info; i.textContent = info; }
    const sk = $('fbSeek'); if (!F.drag) { const v = String(Math.round((F.t - F.t0) / Math.max(0.001, F.t1 - F.t0) * 1000)); if (sk.value !== v) sk.value = v; }
  }
  function ticks() {          // un repère par seconde sur la barre
    const tk = $('fbTicks'); if (!tk || !F) return; let h = ''; const span = F.t1 - F.t0;
    for (let s = Math.ceil(F.list[0].t); s <= F.now; s++) { const t = F.list[0].rt + (s - F.list[0].t); h += '<i style="left:' + ((t - F.t0) / Math.max(0.001, span) * 100).toFixed(1) + '%"></i>'; }
    tk.innerHTML = h;
  }
  function whoosh(up) {          // bande magnétique qu'on rembobine
    try {
      const A = Sound.api(); if (!A || !Sound.live()) return; const { ctx, noise, fx } = A, t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(up ? 300 : 2600, t); f.frequency.exponentialRampToValueAtTime(up ? 2600 : 260, t + 0.45);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      s.connect(f); f.connect(g); g.connect(fx); s.start(t); s.stop(t + 0.55);
    } catch (e) { /* son indisponible */ }
  }
  function open() {
    if (on) return true;
    const r = why(); if (r) { G.toast(T(r), 1800); return false; }
    if (Replay.on.v || Photo.on) return false;
    if (G.paused) G.setPause(false);
    const list = ring.filter((x) => x.ra >= Replay.base); if (!list.length) { G.toast(T('Rien à rembobiner pour l\'instant'), 1600); return false; }
    for (const x of list) x.rt = x.ra - Replay.base;
    const vis = visSnap(), now = G.race.t, live = G.carSnap();          // avant Replay.start, qui déplace déjà les voitures
    if (!Replay.start(G, null, true)) { G.toast(T('Rien à rembobiner pour l\'instant'), 1600); return false; }
    on = true; ui(); help();
    const P = Replay.P; P.playing = false; P.cam = 1; P.focus = G.player.idx; P.speed = 1;
    F = { list, now, live, vis, shown: -1, t0: list[0].rt, t1: Replay.length, t: Replay.length, drag: false, idle: 0, snap: false, uiT: 0, last: 0 };
    /* rembobinage automatique : jusqu'à 1,5 s avant le premier choc de l'accident (les 8 dernières secondes), sinon 3 s */
    { let first = -1; const n = list.length; for (let i = n - 1; i > 0 && list[n - 1].t - list[i].t < 8; i--) if (list[i].pd > list[i - 1].pd + 0.5) first = i - 1;
      F.goal = clamp(first >= 0 ? list[first].rt - 1.5 : F.t1 - 3, F.t0, F.t1); F.asp = Math.max(2.2, (F.t1 - F.goal) / 1.3); }
    auto = 1; holdDir = 0;
    document.body.classList.add('replay', 'flashback'); el.classList.add('on'); el.classList.remove('go');
    if (typeof Glow !== 'undefined') Glow.clear(); show(cpAt(F.t)); Replay.scrub(F.t, G); ticks(); draw(true);
    Input.block = action; whoosh(false); setTimeout(() => { if (on) Sound.hold(true); }, 480);
    return true;
  }
  /* fin : reprise (go) ou annulation (retour au direct, rien n'est compté) */
  function close(cancel) {
    if (!on) return; const f = F; on = false; F = null; holdDir = 0; auto = 0; Input.block = null;
    if (f && cancel !== false) showBack(f); Replay.stop(G); if (f && cancel !== false) G.carRestore(f.live);
    document.body.classList.remove('replay', 'flashback'); if (el) el.classList.remove('on', 'out');
    Sound.hold(G.paused); ChaseCam.snap(); ChaseCam.update(G.player, 0.016, G.camera);
    if (G.camera) { G.camera.fov = 70; G.camera.updateProjectionMatrix(); }
    sync();
    if (f && f.out && cancel !== false) G.onPlayerOut();          // voiture hors course, pas de flashback : abandon, comme avant
  }
  /* voiture hors course (Game.updateCaution) : comme dans les jeux de F1, le flashback est proposé avant l'abandon */
  /* demandé pendant le pas de course, ouvert au début du suivant (openDue, Game.update) : ouvert au milieu, la fin du pas (règles, temps limite,
     fin du derby) tournait par-dessus, et la course se terminait derrière l'écran du flashback */
  function offerOut() {
    if (on || why() || G.paused) return false;
    dueOut = true; return true;
  }
  function openDue() {
    if (!dueOut) return; dueOut = false;
    if (G.race.state !== 'green' || !G.player.out) return;          // la course s'est terminée dans ce même pas (derby, temps limite) : rien à proposer
    if (!open()) { G.onPlayerOut(); return; }
    F.out = true; el.classList.add('out'); $('fbNo').textContent = T('ABANDONNER'); help(); draw(true);
  }
  function resume() {
    if (!on || !F) return; const k = cpAt(F.t), cp = F.list[k], back = cp.t - F.now;
    close(false);
    try { restore(cp); } catch (e) { console.error(e); G.toast(T('Flashback impossible'), 1600); return; }
    ring = ring.filter((x) => x.t <= cp.t + 1e-6); acc = 0; used++;
    G.flashbacks = used;
    ChaseCam.snap(); ChaseCam.update(G.player, 0.016, G.camera);
    setTimeout(() => whoosh(true), 60); flash();
    const n = left(); G.toast(n === Infinity ? T('Flashback ! Retour {s} en arrière', { s: fmt(Math.abs(back)) }) : T('Flashback ! {n} restant(s)', { n }), 1700);
    sync();
  }
  function flash() { const d = document.createElement('div'); d.className = 'fbFlash'; document.body.appendChild(d); setTimeout(() => d.remove(), 700); }
  /* actions du jeu pendant le flashback (Input.block) : Entrée reprend, Échap / P / Start / B annulent, le reste est ignoré */
  function action(name) {
    if (!on) return false;
    if (name === 'restart') resume(); else if (name === 'pause' || (name === 'flashback' && !(F && F.out))) close(true);          // hors course : B ne fait pas abandonner par erreur
    return true;
  }
  /* une image pendant le flashback (à la place de Game.update) */
  let padPrev = {}, arrow = 0;          // arrow : flèche tenue
  window.addEventListener('keyup', (e) => { if (/^Arrow(Left|Right)$/.test(e.code)) arrow = 0; }, true);
  window.addEventListener('blur', () => { arrow = 0; });
  function frame(dt) {
    if (!F) return;
    { const now = performance.now(); if (F.last) dt = Math.max(dt, Math.min(0.25, (now - F.last) / 1000)); F.last = now; }          // temps réel : même vitesse de rembobinage quelles que soient les images par seconde
    if (!Replay.on.v) return close(true);          // le replay a été refermé ailleurs : retour au direct
    Input.update(dt);
    const k = Input.keys, g = Input.firstPad(), pr = (i) => !!(g && g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5));
    let dir = holdDir;
    if (arrow) dir = arrow; else if (k.left) dir = -1; else if (k.right) dir = 1;
    if (g) {
      if (pr(14) || pr(4)) dir = -1; else if (pr(15) || pr(5)) dir = 1; else if (g.axes && Math.abs(g.axes[0] || 0) > 0.4) dir = Math.sign(g.axes[0]);
      const a = pr(0), b = pr(1);
      if (a && padPrev.a === false) { padPrev = { a, b }; return resume(); }
      if (b && padPrev.b === false) { padPrev = { a, b }; return close(true); }
      padPrev = { a, b };
    } else padPrev = { a: false, b: false };
    if (dir) { auto = 0; F.snap = false; F.idle = 0; F.held = (F.held || 0) + dt; }
    else F.held = 0;
    const sp = dir ? (F.held > 0.8 ? 2.5 : 1.2) : 0;
    if (auto) {          // à l'ouverture, la course se rembobine seule jusqu'avant l'accident, puis attend
      F.t -= dt * F.asp; auto += dt; if (F.t <= F.goal || auto > 3) { F.t = Math.max(F.goal, F.t); auto = 0; F.snap = false; }
    } else if (dir) F.t += dir * sp * dt;
    else if (!F.drag) {          // curseur lâché : il se pose sur le point de reprise
      const tgt = F.list[cpAt(F.t)].rt; F.t += (tgt - F.t) * Math.min(1, dt * 14); if (Math.abs(tgt - F.t) < 0.004) F.t = tgt;
    }
    F.t = clamp(F.t, F.t0, F.t1);
    const at = cpAt(F.t), a = F.list[at], b = F.list[at + 1]; show(at); Replay.scrub(F.t, G); showBody();
    Amb.heatLoad(a.heat, b && b.heat, b ? clamp((F.t - a.rt) / Math.max(0.01, b.rt - a.rt), 0, 1) : 0); G.followView(dt);
    draw(false);
  }

  /* ---------- bouton ⟲ en course (tactile) ---------- */
  function sync() {
    const r = G.race, show = !!limit() && !G.netRun && r.state === 'green' && !G.qualy && !(G.player && G.player.finished) && !(G.special && (G.special.id === 'ta' || G.special.id === 'duo')) && !(typeof Duo !== 'undefined' && Duo.on);
    const n = left();
    if (btn) { const v = show && n > 0; if (btn._on !== v) { btn._on = v; btn.classList.toggle('on', v); } const c = n === Infinity ? '' : String(n); if (btn._c !== c) { btn._c = c; btn.dataset.n = c; } }
  }
  function mount() {
    const tb = $('tBar');          // barre du haut en course au doigt (pause, caméra, plein écran)
    if (tb && !btn) {
      btn = document.createElement('div'); btn.id = 'btnFlash'; btn.className = 'tbb'; btn.setAttribute('role', 'button'); btn.dataset.lab = 'Flashback'; btn.setAttribute('aria-label', T('Flashback'));          // data-lab : la barre retraduit ses boutons à chaque changement de réglage (15zg-phone.js)
      btn.innerHTML = '<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 13a7.5 7.5 0 1 0 2.2-6.3"/><path d="M4.5 3.5v4.4h4.4"/><path d="M12 8.5v4l2.8 1.8"/></svg>';
      btn.addEventListener('pointerdown', (e) => { if (document.body.classList.contains('layedit')) return; e.preventDefault(); e.stopPropagation(); open(); });
      tb.insertBefore(btn, $('tbCam') ? $('tbCam').nextSibling : null);
    }
    sync();
  }
  /* clavier pendant le flashback : ← → tenus (lus à chaque image), Entrée et Échap ; rien d'autre n'arrive au jeu */
  window.addEventListener('keydown', (e) => {
    if (!on) return;
    const c = e.code;
    if (c === 'Enter' || c === 'NumpadEnter') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) resume(); return; }
    if (c === 'Escape' || c === 'Backspace' || Input.actionOf(c) === 'flash') { e.preventDefault(); e.stopPropagation(); if (!e.repeat && !(Input.actionOf(c) === 'flash' && F && F.out)) close(true); return; }
    const a = Input.actionOf(c); if (/^Arrow(Left|Right)$/.test(c)) { auto = 0; arrow = c === 'ArrowLeft' ? -1 : 1; e.preventDefault(); e.stopPropagation(); return; }
    if (a === 'left' || a === 'right') { auto = 0; return; }
    e.stopPropagation();
  }, true);

  return { record, reset, open, close, resume, frame, sync, mount, why, take, restore, offerOut, openDue, LABELS, LIMITS,
    get on() { return on; }, get used() { return used; }, get left() { return left(); }, get ring() { return ring; }, get F() { return F; } };
})();

/* ---------- branchements ---------- */
{
  const G = Game;
  Input.on('flashback', () => { if (Flashback.on) Flashback.close(true); else if (G.race.state !== 'menu' && !G.overlayOpen()) Flashback.open(); });
  SETTINGS.push({ key: 'flash', g: 'drive', label: 'Flashbacks', hint: 'Revenir quelques secondes en arrière pendant la course et repartir de là (touche B, ⟲ au doigt) : nombre par course', opts: Flashback.LABELS });
  { const sp = G.setPause; G.setPause = function (p) { const r = sp.apply(this, arguments); if (p) Flashback.sync(); return r; }; }
  Flashback.mount();
}

/* ---------- traductions ---------- */
if (typeof I18N !== 'undefined' && I18N.en) Object.assign(I18N.en, {
  'Flashback': 'Flashback',
  'FLASHBACK': 'FLASHBACK',
  'Flashbacks': 'Flashbacks',
  'Désactivés': 'Off',
  '1 par course': '1 per race',
  '3 par course': '3 per race',
  '5 par course': '5 per race',
  '10 par course': '10 per race',
  'Illimités': 'Unlimited',
  'illimités': 'unlimited',
  'Revenir quelques secondes en arrière pendant la course et repartir de là (touche B, ⟲ au doigt) : nombre par course': 'Go back a few seconds during the race and carry on from there (B key, ⟲ on touch screens): how many per race',
  'Reculer': 'Rewind',
  'Avancer': 'Forward',
  'Instant de reprise': 'Restart point',
  'REPRENDRE ICI': 'RESUME HERE',
  'ANNULER': 'CANCEL',
  'Maintiens ◀◀ ou ▶▶ (ou glisse la barre) pour choisir l\'instant': 'Hold ◀◀ or ▶▶ (or drag the bar) to pick the moment',
  '◀ ▶ ou LB RB : choisir l\'instant · A : reprendre ici · B : annuler': '◀ ▶ or LB RB: pick the moment · A: resume here · B: cancel',
  '← → : choisir l\'instant · Entrée : reprendre ici · Échap : annuler': '← →: pick the moment · Enter: resume here · Esc: cancel',
  'Flashbacks restants : {n}': 'Flashbacks left: {n}',
  'Flashbacks désactivés (Réglages › Pilotage)': 'Flashbacks are off (Settings › Driving)',
  'Pas de flashback en contre-la-montre': 'No flashback in time trial',
  'Pas de flashback à plusieurs sur un écran': 'No flashback in split screen',
  'Pas de flashback pendant le tutoriel': 'No flashback during the tutorial',
  'Flashback possible seulement en course': 'Flashback only works during the race',
  'Plus de flashback pour cette course': 'No flashbacks left for this race',
  'Rien à rembobiner pour l\'instant': 'Nothing to rewind yet',
  'Flashback impossible': 'Flashback failed',
  'Flashback ! Retour {s} en arrière': 'Flashback! Back {s}',
  'Flashback ! {n} restant(s)': 'Flashback! {n} left',
  'ABANDONNER': 'RETIRE',
  'VOITURE HORS COURSE': 'CAR OUT OF THE RACE',
  'Voiture hors course : choisis un instant et reprends, ou abandonne': 'Car out of the race: pick a moment and resume, or retire',
  'Voiture hors course · A : reprendre ici · B : abandonner': 'Car out of the race · A: resume here · B: retire',
  'Voiture hors course · Entrée : reprendre ici · Échap : abandonner': 'Car out of the race · Enter: resume here · Esc: retire',
});

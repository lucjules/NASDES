'use strict';
/* =====================================================================
   15zze. REPLAY ET MODE PHOTO (plan 2027 · lot 13 · 07-interface-son-camera.md §3)
   - Vitesses : ×0,1 à ×8 (avant : ×0,25 à ×4). Touches « , » et « . » pour ralentir ou accélérer.
   - Repères : dépassements, contacts, incidents, départ et arrivée, marqués sous la barre de temps.
     Boutons et touches « [ » « ] » pour sauter d'un repère à l'autre ; le repère en cours s'affiche en clair.
   - Meilleurs moments : un montage d'environ 30 s (départ, les plus beaux repères, arrivée), ralenti sur les accidents.
   - Réalisateur automatique : suit le joueur, va chercher les dépassements, contacts et incidents un peu avant qu'ils arrivent,
     montre une bagarre ailleurs quand le joueur est seul ; jamais un plan de moins de 2 s sauf pour un accident.
     Avant (09b-replay.js) : TV, poursuite et hélico tournaient toutes les 8 s, et seuls les gros contacts changeaient la voiture suivie.
   - Photo : chaque capture additionne jusqu'à 16 images décalées d'une fraction de pixel (bords lisses), en 4K
     (3840 pixels sur le grand côté) ; au replay, l'option « filé » étale aussi les images sur 1/30 s : le décor file, la voiture reste nette.
   ===================================================================== */
{
  const G = Game;
  const P = Replay.P;
  const SPEEDS = [0.1, 0.25, 0.5, 1, 2, 4, 8];

  /* ---------- repères ---------- */
  const MK = { list: [], ranks: new Map(), chk: 0, green: false, fin: false, last: new Map() };
  const name = (c) => '#' + c.num + ' ' + c.name;
  const pl = (c) => c === G.player;
  function mark(k, a, b, sub, s) {
    if (Replay.on.v || !a) return null;
    const t = Replay.now(), key = k + (sub || '') + a.idx, prev = MK.last.get(key);
    const gap = k === 'hit' ? 1.5 : k === 'pass' ? 6 : sub === 'stopped' ? 60 : 8;          // une voiture arrêtée est signalée à chaque image
    if (prev && t - prev.t < gap) { if (s > prev.s) prev.s = s; return prev; }          // le même incident, vu plusieurs fois
    const m = { t, k, sub: sub || '', a: a.idx, b: b ? b.idx : -1, s };
    MK.list.push(m); MK.last.set(key, m); if (MK.list.length > 1500) MK.list.shift();
    return m;
  }
  const label = (m) => {
    const a = G.cars[m.a], b = G.cars[m.b]; if (!a) return '';
    if (m.k === 'go') return T('Départ');
    if (m.k === 'fin') return T('Arrivée : {a}', { a: name(a) });
    if (m.k === 'pass') return m.sub === 'lead' ? T('Prise de la tête : {a}', { a: name(a) }) : T('{a} passe {b}', { a: name(a), b: b ? name(b) : '' });
    if (m.k === 'hit') return T('Contact : {a}', { a: name(a) });
    return T({ spin: 'Tête-à-queue : {a}', crash: 'Accident : {a}', out: 'Abandon : {a}', stopped: 'Voiture arrêtée : {a}' }[m.sub] || 'Incident : {a}', { a: name(a) });
  };
  const oReset = Replay.reset;
  Replay.reset = function (cars) { MK.list = []; MK.ranks.clear(); MK.last.clear(); MK.chk = 0; MK.green = false; MK.fin = false; HL.on = false; return oReset.apply(this, arguments); };
  const oEvt = Replay.evt;
  Replay.evt = function (e) {
    const r = oEvt.apply(this, arguments);
    if (e && e.vn >= 7) { const c = G.cars[e.id]; if (c) mark('hit', c, null, '', Math.min(3.5, e.vn / 6) + (pl(c) ? 1.5 : 0)); }
    return r;
  };
  const oInc = G.incident;
  G.incident = function (car, kind) {
    if (car && car.idx != null && this.race && this.race.state === 'green') mark('inc', car, null, kind === 'flip' ? 'crash' : kind || 'crash', ({ crash: 4.5, flip: 4.5, out: 3, stopped: 1.5 }[kind] || 2) + (pl(car) ? 1 : 0));
    return oInc.apply(this, arguments);
  };
  /* dépassements et tête-à-queue : regardés 5 fois par seconde pendant l'enregistrement */
  function watch(cars) {
    const R = G.race; if (!R) return;
    if (!MK.green && R.state === 'green') { MK.green = true; mark('go', G.player, null, '', 6); }
    if (!MK.fin && G.player.finished) { MK.fin = true; mark('fin', G.player, null, '', 6); }
    if (R.state !== 'green' || R.flag === 'yellow') { MK.ranks.clear(); return; }
    const ok = (c) => !c.gone && !c.out && !c.pit && !c.finished, drift = !!(G.curDisc && G.curDisc.scoring === 'drift');          // en drift, la voiture glisse exprès
    for (const a of cars) {
      if (!ok(a)) continue;
      const r0 = MK.ranks.get(a.idx);
      if (r0 && a.rank < r0) {
        let best = null, bd = 25;
        for (const b of cars) { if (b === a || !ok(b)) continue; const rb = MK.ranks.get(b.idx); if (!rb || rb >= r0 || b.rank <= a.rank) continue; const d = Math.abs(b.dist - a.dist); if (d < bd) { bd = d; best = b; } }
        if (best) mark('pass', a, best, a.rank === 1 ? 'lead' : '', 1 + (a.rank <= 3 ? 1 : 0) + (a.rank === 1 ? 2 : 0) + (pl(a) || pl(best) ? 2 : 0));
      }
      const v = Math.hypot(a.vx, a.vz);
      if (v > 10 && !drift) { const h = Math.abs(normAngle(Math.atan2(a.vx, a.vz) - a.th)); if (h > 1.2 && h < Math.PI - 0.3) mark('inc', a, null, 'spin', 2.5 + (pl(a) ? 1 : 0)); }
    }
    MK.ranks.clear(); for (const c of cars) if (ok(c)) MK.ranks.set(c.idx, c.rank);
  }
  const oRec = Replay.record;
  Replay.record = function (dt, cars) {
    const n0 = Replay.n, r = oRec.apply(this, arguments);
    if (Replay.n < n0) { const d = 900 * Replay.STEP; for (const m of MK.list) m.t -= d; MK.list = MK.list.filter((m) => m.t >= 0); }          // la plus vieille minute est partie
    if (!Replay.on.v && cars && cars.length) { MK.chk += dt; if (MK.chk >= 0.2) { MK.chk = 0; watch(cars); } }
    return r;
  };
  const shown = (m) => (m.k !== 'pass' && m.k !== 'hit') || m.s >= 2;          // les dépassements en milieu de peloton et les petits contacts ne sont pas des repères
  const lower = (t) => { let lo = 0, hi = MK.list.length; while (lo < hi) { const m = (lo + hi) >> 1; if (MK.list[m].t < t) lo = m + 1; else hi = m; } return lo; };

  /* ---------- réalisateur automatique ---------- */
  const CYC = [[3, 6], [1, 8], [2, 9]];          // hélico 6 s, poursuite 8 s, TV 9 s
  const D = { car: -1, cam: 3, t0: -99, until: -1, m: null, k: 0, last: -99, why: '', cutT: -99 };          // cutT : dernier changement de poste de la régie télé, à l'intérieur d'un plan TV
  const dset = (car, cam, t, until, m, why) => { D.car = car; D.cam = cam; D.t0 = t; D.until = until; D.m = m; D.why = why; return D; };
  const visible = (c) => c && !c.gone;
  function focusCar(g) {
    if (visible(g.player)) return g.player.idx;
    const o = g._rpOrder || g.cars; for (const c of o) if (visible(c)) return c.idx;
    return g.player.idx;
  }
  /* une bagarre ailleurs : deux voitures à moins de 12 m l'une de l'autre, quand le joueur n'a personne à moins de 50 m */
  function battle(g) {
    const p = g.player; if (!visible(p)) return -1;
    let near = 1e9, best = -1, bd = 12;
    for (const c of g.cars) if (c !== p && visible(c)) near = Math.min(near, Math.hypot(c.x - p.x, c.z - p.z));
    if (near < 50) return -1;
    for (let i = 0; i < g.cars.length; i++) {
      const a = g.cars[i]; if (a === p || !visible(a) || Math.hypot(a.vx, a.vz) < 10) continue;
      for (let j = i + 1; j < g.cars.length; j++) {
        const b = g.cars[j]; if (b === p || !visible(b) || Math.hypot(b.vx, b.vz) < 10) continue;
        const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < bd && d > 2.5) { bd = d; best = Track.wrapDelta(a.pj.s, b.pj.s) < 0 ? a.idx : b.idx; }          // on suit celle de derrière
      }
    }
    return best;
  }
  function pick(g, t) {
    if (t < D.last - 0.3 || t > D.last + 3) { D.car = -1; D.until = -1; D.t0 = t - 10; D.cutT = -99; D.m = null; }          // saut dans le temps
    D.last = t;
    let best = null;
    for (let i = lower(t - 0.8); i < MK.list.length; i++) { const m = MK.list[i]; if (m.t > t + 2.2) break; if (m.k === 'go' || m.k === 'fin' || m.s < 2 || !visible(g.cars[m.a])) continue; if (!best || m.s > best.s) best = m; }
    const age = t - Math.max(D.t0, D.cutT);          // âge de l'image à l'écran, pas seulement du plan
    if (best && best !== D.m) {
      if (best.a === D.car && t < D.until) { D.until = Math.max(D.until, best.t + 2.5); D.m = best; return D; }          // déjà sur la bonne voiture
      if (age >= 2 && !(D.m && D.m.s >= best.s && t < D.until)) return dset(best.a, best.k === 'pass' ? 1 : 2, t, Math.max(best.t + 2.5, t + 3), best, best.k);
    }
    if ((t < D.until || age < 2) && visible(g.cars[D.car])) return D;
    const f = focusCar(g);
    if (D.car !== f || D.m) { D.k = (D.k + 1) % 3; return dset(f, CYC[D.k][0], t, t + CYC[D.k][1], null, 'joueur'); }
    const b = D.why === 'joueur' && age > 12 ? battle(g) : -1;
    if (b >= 0) return dset(b, 1, t, t + 7, null, 'bagarre');
    D.k = (D.k + 1) % 3; return dset(f, CYC[D.k][0], t, t + CYC[D.k][1], null, 'joueur');
  }

  /* ---------- meilleurs moments : environ 30 s ---------- */
  const HL = { on: false, clips: [], i: 0, total: 0 };
  function highlights(g) {
    const L = Replay.length, clips = [], ms = MK.list.filter((m) => m.t <= L);
    const add = (t0, t1, car, cam, sp, m) => { t0 = clamp(t0, 0, L); t1 = clamp(t1, 0, L); if (t1 - t0 > 0.5) clips.push({ t0, t1, car, cam, sp, m }); };
    const go = ms.find((m) => m.k === 'go'), fin = ms.find((m) => m.k === 'fin');
    add(go ? go.t - 1 : 0, (go ? go.t : 0) + 5, g.player.idx, 3, 1, go || null);
    const finClip = fin ? { t0: fin.t - 4, t1: fin.t + 1.5 } : null;
    let budget = 30 - (clips[0] ? clips[0].t1 - clips[0].t0 : 0) - (finClip ? 5.5 : 0);
    const cand = ms.filter((m) => m.k !== 'go' && m.k !== 'fin' && !(m.k === 'inc' && m.sub === 'stopped')), chosen = [], kinds = {};
    for (;;) {          // le meilleur repère restant, un peu moins bien noté si son genre est déjà dans le montage (variété)
      let m = null, ms2 = -1e9;
      for (const x of cand) {
        if (chosen.some((c) => Math.abs(c.m.t - x.t) < 7) || (go && x.t < go.t + 6) || (fin && x.t > fin.t - 6)) continue;
        const v = x.k !== 'pass' ? 6 : 5; if (v > budget + 0.5) continue;
        const sc = x.s - 1.2 * (kinds[x.k] || 0); if (sc > ms2) { ms2 = sc; m = x; }
      }
      if (!m) break;
      const slow = m.k !== 'pass', len = slow ? 3 : 5, t0 = m.t - (slow ? 1.5 : 3);
      chosen.push({ t0, t1: t0 + len, car: m.a, cam: slow ? 2 : 1, sp: slow ? 0.5 : 1, m }); budget -= slow ? len / 0.5 : len; kinds[m.k] = (kinds[m.k] || 0) + 1;
      if (budget < 4) break;
    }
    chosen.sort((a, b) => a.t0 - b.t0); for (const c of chosen) add(c.t0, c.t1, c.car, c.cam, c.sp, c.m);
    if (finClip) add(finClip.t0, finClip.t1, g.player.idx, 2, 1, fin);
    HL.clips = clips; HL.total = clips.reduce((s, c) => s + (c.t1 - c.t0) / c.sp, 0);
    return clips;
  }
  function hlStart(g) {
    if (!Replay.on.v) return;
    if (!highlights(g).length) return;
    HL.on = true; HL.i = 0; P.cam = 0; P.playing = true; P.speed = HL.clips[0].sp; Replay.seek(HL.clips[0].t0, g); g.updateReplayUi(1, true);
  }
  function hlStop(g, keep) { if (!HL.on) return; HL.on = false; if (!keep) P.speed = 1; g.updateReplayUi(1, true); }
  function hlStep(g) {
    const c = HL.clips[HL.i]; if (!c) return hlStop(g);
    if (P.t >= c.t1 - 1e-4) {
      HL.i++; const n = HL.clips[HL.i];
      if (!n) { hlStop(g); P.playing = false; return; }
      P.speed = n.sp; Replay.seek(n.t0, g); P.playing = true;
    } else P.speed = c.sp;
  }

  /* le plan choisi (meilleurs moments ou réalisateur) remplace, le temps d'un appel, la caméra et la voiture demandées */
  function shot(g, fn) {
    let s = null;
    if (HL.on) { const c = HL.clips[HL.i]; if (c) s = { car: c.car, cam: c.cam }; }
    else if (P.cam === 0) s = pick(g, P.t);
    if (!s || !g.cars[s.car]) return fn();
    const f0 = P.focus, c0 = P.cam, k0 = BCam.stats ? BCam.stats.cuts : 0; P.focus = s.car; P.cam = s.cam;
    try { return fn(); } finally { P.focus = f0; P.cam = c0; if (BCam.stats && BCam.stats.cuts !== k0) D.cutT = P.t; }
  }
  const oUpd = Replay.update, oSeek = Replay.seek;
  Replay.update = function (dt, g) { if (HL.on) hlStep(g); return shot(g, () => oUpd.call(Replay, dt, g)); };
  Replay.seek = function (t, g) { return shot(g, () => oSeek.call(Replay, t, g)); };
  Replay.dir = { MK, D, HL, pick, highlights, label, SPEEDS };

  /* ---------- commandes ---------- */
  G.replaySpeed = function (d) {
    hlStop(this, true);
    const i = SPEEDS.indexOf(P.speed), j = i < 0 ? 3 : d === -1 ? Math.max(0, i - 1) : d === 1 ? Math.min(SPEEDS.length - 1, i + 1) : (i + 1) % SPEEDS.length;
    P.speed = SPEEDS[j]; this.updateReplayUi(1, true);
  };
  const oCam = G.replayCam, oFocus = G.replayFocus, oPlay = G.replayPlay, oClose = G.closeReplay;
  G.replayCam = function () { hlStop(this); return oCam.apply(this, arguments); };
  G.replayFocus = function () { hlStop(this); return oFocus.apply(this, arguments); };
  G.replayPlay = function () { if (HL.on && !P.playing && P.t >= Replay.length - 0.01) hlStop(this); return oPlay.apply(this, arguments); };
  G.closeReplay = function () { HL.on = false; return oClose.apply(this, arguments); };
  G.replayMark = function (d) {
    hlStop(this); const L = Replay.length, t = P.t, l = MK.list.filter((m) => m.t <= L && shown(m));
    let m = null;
    if (d > 0) m = l.find((x) => x.t > t + 2.6); else for (let i = l.length - 1; i >= 0; i--) if (l[i].t < t + 2.5 - 1) { m = l[i]; break; }          // le repère arrive 2,5 s après le saut
    if (!m) { this.toast(T(d > 0 ? 'Plus de repère après' : 'Pas de repère avant'), 1100); return; }
    Replay.seek(Math.max(0, m.t - 2.5), this); this.updateReplayUi(1, true);
  };
  G.replayBest = function () { if (HL.on) hlStop(this); else hlStart(this); };

  const fmtX = (v) => { const s = (v < 1 ? String(v) : v.toFixed(0)) + '×'; return I18N.lang === 'fr' ? s.replace('.', ',') : s; };
  const oUi = G.updateReplayUi;
  G.updateReplayUi = function (dt, force) {
    const r = oUi.apply(this, arguments);
    if (!Replay.on.v) return r;
    const sp = $('rpSpeed'), sv = fmtX(P.speed); if (sp && sp.textContent !== sv) sp.textContent = sv;
    if (sp) { const a = T('Vitesse de lecture : {v}', { v: sv }); if (sp.getAttribute('aria-label') !== a) sp.setAttribute('aria-label', a); }
    const bb = $('rpBest'); if (bb) { const v = HL.on ? T('ARRÊTER LE RÉSUMÉ') : T('MEILLEURS MOMENTS'); if (bb.textContent !== v) bb.textContent = v; bb.setAttribute('aria-pressed', HL.on ? 'true' : 'false'); }
    const el = $('rpMark'); if (el) {
      let txt = '';
      if (HL.on) txt = T('Résumé {i}/{n}', { i: HL.i + 1, n: HL.clips.length });
      const t = P.t; let cur = null;
      for (let i = lower(t - 3); i < MK.list.length; i++) { const m = MK.list[i]; if (m.t > t + 0.6) break; if (!shown(m) && !(P.fcar && (m.a === P.fcar.idx || m.b === P.fcar.idx))) continue; cur = m; }          // un petit repère ne s'affiche que s'il touche la voiture suivie
      if (cur) txt += (txt ? ' · ' : '') + label(cur);
      if (el.textContent !== txt) el.textContent = txt;
    }
    drawMarks();
    return r;
  };
  /* repères sous la barre de temps : jaune = dépassement, orange = contact, rouge = incident, blanc = départ et arrivée */
  const COL = { pass: '#ffd23f', hit: '#ff8c1a', inc: '#ff3b3b', go: '#ffffff', fin: '#ffffff' };
  let drawn = '';
  function drawMarks() {
    const box = $('rpMarks'); if (!box) return;
    const L = Replay.length, l = MK.list.filter((m) => m.t <= L && shown(m)), sig = l.length + ':' + L.toFixed(0);
    if (sig === drawn) return; drawn = sig;
    box.textContent = '';
    for (const m of l) { const i = document.createElement('i'); i.style.left = (m.t / Math.max(1, L) * 100).toFixed(2) + '%'; i.style.background = COL[m.k] || '#fff'; box.appendChild(i); }
  }
  {
    const sk = $('rpSeek');
    if (sk && !$('rpMarks')) {
      const w = document.createElement('div'); w.className = 'rpSeekW'; sk.parentNode.insertBefore(w, sk); w.appendChild(sk);
      const mk = document.createElement('div'); mk.id = 'rpMarks'; mk.setAttribute('aria-hidden', 'true'); w.appendChild(mk);
      sk.addEventListener('input', () => hlStop(G));
    }
    const tap = (id, fn) => { const el = $(id); if (el) el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }); };
    tap('rpMkPrev', () => G.replayMark(-1)); tap('rpMkNext', () => G.replayMark(1)); tap('rpBest', () => G.replayBest());
    tap('phRes', () => { CAP.res = CAP.res === '4k' ? 'ecran' : '4k'; capUi(); });
    tap('phBlur', () => { CAP.blur = !CAP.blur; capUi(); });
    const st = document.createElement('style');
    st.textContent = '.rpSeekW{position:relative;flex:1 1 160px;max-width:520px;display:flex;align-items:center}.rpSeekW input[type=range]{flex:1 1 auto;max-width:none;width:100%}' +
      '#rpMarks{position:absolute;left:9px;right:9px;bottom:-3px;height:7px;pointer-events:none}#rpMarks i{position:absolute;top:0;width:3px;height:7px;margin-left:-1px;border-radius:1px;opacity:.9}' +
      '#rpMark{display:block;min-height:1.2em;font-size:13px;color:#ffd23f;font-weight:700;text-shadow:0 1px 2px #000}';
    document.head.appendChild(st);
    window.addEventListener('keydown', (e) => {
      if (!Replay.on.v || Photo.on || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const a = { Comma: () => G.replaySpeed(-1), Period: () => G.replaySpeed(1), BracketLeft: () => G.replayMark(-1), BracketRight: () => G.replayMark(1) }[e.code];
      if (a) { e.preventDefault(); a(); }
    });
  }

  /* ---------- photo : accumulation et 4K ---------- */
  const coarse = (() => { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } })();
  const CAP = { res: coarse ? 'ecran' : '4k', blur: false, busy: false, last: null, max: 16 };          // max : images additionnées au plus (les bancs comparent 1 et 16)
  function capUi() {
    const r = $('phRes'), b = $('phBlur');
    if (r) { const v = CAP.res === '4k' ? T('FORMAT : 4K') : T('FORMAT : ÉCRAN'); if (r.textContent !== v) r.textContent = v; }
    if (b) { const v = CAP.blur ? T('FILÉ : OUI') : T('FILÉ : NON'); if (b.textContent !== v) b.textContent = v; b.style.display = Replay.on.v ? '' : 'none'; b.setAttribute('aria-pressed', CAP.blur ? 'true' : 'false'); }
  }
  /* défaut corrigé : ouvert depuis le replay sur un plan TV, le mode photo gardait le plan proche de la caméra TV (plusieurs mètres) ;
     le sol devant la voiture était coupé et le bas de l'image restait vide */
  const oApply = Photo.apply;
  Photo.apply = function (cam) { const r = oApply.apply(this, arguments); if (cam && Math.abs(cam.near - 0.3) > 0.01) { cam.near = 0.3; cam.updateProjectionMatrix(); cam.userData.tvNear = true; } return r; };
  const oBegin = Photo.begin;
  Photo.begin = function () { const r = oBegin.apply(this, arguments); capUi(); return r; };
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const oSave = Photo.save;
  Photo.save = function (canvas) {
    this.shot = false;
    if (CAP.busy) return;
    CAP.busy = true; G.toast(T('Développement de la photo…'), 1400);
    setTimeout(() => {
      try { capture(); } catch (e) { console.warn(e); try { G.render(); oSave.call(Photo, G.renderer.domElement); } catch (e2) {} }
      CAP.busy = false;
    }, 80);
  };
  /* rend la scène n fois (décalage d'une fraction de pixel à chaque fois), lit chaque image et fait la moyenne */
  function capture() {
    const R = G.renderer, cam = G.camera, gl = R.getContext(), t0 = performance.now();
    const pr0 = R.getPixelRatio(), sz = R.getSize(new THREE.Vector2()), asp = sz.x / Math.max(1, sz.y);
    let W, H;
    if (CAP.res === '4k') { const lim = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), gl.getParameter(gl.MAX_TEXTURE_SIZE), 3840); if (asp >= 1) { W = lim; H = Math.round(lim / asp); } else { H = lim; W = Math.round(lim * asp); } }
    else { W = Math.round(sz.x * pr0); H = Math.round(sz.y * pr0); }
    R.setPixelRatio(1); R.setSize(W, H, false);
    const bw = gl.drawingBufferWidth, bh = gl.drawingBufferHeight, N4 = bw * bh * 4;
    const px = new Uint8Array(N4), acc = new Uint16Array(N4);
    const blur = CAP.blur && Replay.on.v, T0 = P.t, play0 = P.playing, sp0 = P.speed, SH = 1 / 30;
    const MAX = clamp(CAP.max || 16, 1, 16); let n = MAX, k = 0, frame = 0;
    if (blur) { oSeek.call(Replay, Math.max(0, T0 - SH / 2), G); P.playing = true; P.speed = 1; }
    try {
      for (; k < n; k++) {
        if (blur && k > 0) oUpd.call(Replay, SH / n, G);
        cam.setViewOffset(bw, bh, halton(k + 1, 2) - 0.5, halton(k + 1, 3) - 0.5, bw, bh);
        Photo.apply(cam); G.sky.position.copy(cam.position);
        Post.render(G, G.scene, cam);
        gl.readPixels(0, 0, bw, bh, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let i = 0; i < N4; i++) acc[i] += px[i];
        if (k === 0) { frame = performance.now() - t0; n = Math.min(MAX, clamp(Math.floor(6000 / Math.max(1, frame)), 4, 16)); }          // machine lente : moins d'images, jamais moins de 4
      }
    } finally {
      cam.clearViewOffset();
      if (blur) { P.playing = play0; P.speed = sp0; oSeek.call(Replay, T0, G); }
      R.setPixelRatio(pr0); R.setSize(sz.x, sz.y, false); G.render();
    }
    const cv = document.createElement('canvas'); cv.width = bw; cv.height = bh;
    const cx = cv.getContext('2d'), img = cx.createImageData(bw, bh), d = img.data, row = bw * 4, h2 = k >> 1;
    for (let y = 0; y < bh; y++) { const so = (bh - 1 - y) * row, dO = y * row; for (let x = 0; x < row; x += 4) { d[dO + x] = (acc[so + x] + h2) / k; d[dO + x + 1] = (acc[so + x + 1] + h2) / k; d[dO + x + 2] = (acc[so + x + 2] + h2) / k; d[dO + x + 3] = 255; } }
    cx.putImageData(img, 0, 0);
    CAP.last = { w: bw, h: bh, n: k, ms: Math.round(performance.now() - t0), blur };
    cv.toBlob((b) => {
      if (!b) return; CAP.last.bytes = b.size;
      const a = document.createElement('a'), u = URL.createObjectURL(b);
      a.href = u; a.download = (CFG.brand.slug || 'ovalia') + '-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + '-' + bw + 'x' + bh + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
      G.toast(T('Photo enregistrée : {w} × {h}', { w: bw, h: bh }), 1800);
    }, 'image/png');
  }
  Photo.cap = CAP; Photo.capture = capture;
}

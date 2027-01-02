'use strict';
/* =====================================================================
   UNE PLACE POUR CHAQUE CHOSE À L'ÉCRAN (docs/ECRAN.md)
   Avant, chaque message avait sa position fixe, choisie sans savoir ce qui était déjà affiché : la barre des secteurs des
   qualifications se posait sur le rétroviseur, la radio sur le schéma de la voiture, les bandeaux télé sur la radio.
   Ici, les instruments et les commandes ne bougent pas ; le reste passe dans l'ordre d'importance et garde sa place habituelle si
   elle est libre, sinon prend la place libre la plus proche. Rien de libre : l'élément attend, caché, plutôt que d'en couvrir un autre.
   Le calcul ne tourne que si quelque chose apparaît, disparaît ou change de taille, juste avant que l'image s'affiche.
   Nouvel élément affiché en course : l'ajouter à FIXES (il ne bouge pas) ou à ORDRE. Banc : tools/harness/superpositions.js.
   ===================================================================== */
const HudPlace = (() => {
  const FIXES = ['lapBox', 'qualy', 'chrono', 'minimap', 'spdBox', 'drsTag', 'feHud', 'driftHud', 'mfd', 'redPanel', 'mgrBar', 'enduBar', 'tiltBar', 'steerZone', 'btnPit', 'btnGup', 'btnGdn', 'btnBrake', 'btnGas', 'btnAtk', 'fxHud', 'duo1', 'duo2', 'duo3', 'duo4', 'duomir1', 'duomir2', 'duomir3', 'duomir4'];
  /* du plus important au moins important ; d'abord ce qui reste affiché (un message ne le fait jamais bouger), puis les messages */
  const RESTE = ['tBar', 'tower', 'mirror', 'qBreak', 'tuto', 'elimHud', 'ideeHud', 'enduClock', 'vscD', 'wx', 'tyres', 'carMap', 'relative', 'delta'];
  const PASSE = ['wrongWay', 'lights', 'passe', 'pitgame', 'stuck', 'funHud', 'f2Hud', 'banner', 'warn', 'toast', 'pitBoard', 'hlAsk', 'tvFlag', 'radio', 'cast', 'tvPit', 'tvg', 'assistTag', 'cash', 'nowPlay', 'help', 'fps'];
  const ORDRE = RESTE.concat(PASSE), PASSAGER = new Set(PASSE);
  const FONDU = new Set(['toast', 'banner', 'warn', 'cash', 'assistTag', 'carMap']);          // cachés par l'opacité : la classe « on » dit s'ils sont là
  const TEXTE = new Set(['banner']);          // une ligne large comme l'écran : seul le texte compte
  const COLONNE = new Set(['tower', 'wx']);          // rangés dans une colonne à l'échelle : le déplacement se compte dans cette échelle
  /* sur un petit écran, l'essentiel passe avant le confort : ces éléments-là laissent leur place à ceux d'ESSENTIEL, le temps du message */
  const CEDE = new Set(['wx', 'tyres', 'carMap', 'relative', 'delta', 'radio', 'cast', 'tvg', 'tvPit', 'tvFlag', 'hlAsk', 'nowPlay', 'enduClock']);
  const ESSENTIEL = new Set(['tBar', 'mirror', 'qBreak', 'tuto', 'elimHud', 'ideeHud', 'vscD', 'wrongWay', 'lights', 'pitgame', 'stuck', 'banner', 'warn', 'toast', 'pitBoard']);
  const VITAL = new Set(['lights', 'wrongWay', 'pitgame', 'warn']);          // ceux-là font même s'effacer le rétroviseur ou le classement
  const COTES = new Set(['wx', 'tyres', 'carMap', 'relative', 'delta', 'enduClock']);          // du confort qui reste affiché : jamais sur le milieu de la route, plutôt caché
  const LOIN = { tBar: 40, wx: 70, mirror: 170 };          // au-delà de cette distance de sa place, mieux vaut attendre que se promener
  const ECART = 5;
  let probe = null, mo = null, ro = null, t = 0, cor = 0;
  const vus = new WeakSet();
  const el = (id) => document.getElementById(id);
  const actif = () => { const c = document.body.classList; return Game.profile && Game.race && Game.race.state !== 'menu' && !['inmenu', 'layedit', 'replay', 'photo', 'podium'].some((k) => c.contains(k)); };
  function libre(e) { if (e._pc) { e._pc = 0; e.classList.remove('pcache'); } }
  function pose(e, x, y) { const z = (e.currentCSSZoom || 1) * (COLONNE.has(e.id) && e.offsetWidth ? e.getBoundingClientRect().width / e.offsetWidth : 1); if ((e._px || 0) === x && (e._py || 0) === y) return; e._px = x; e._py = y; e.style.translate = x || y ? (x / z).toFixed(1) + 'px ' + (y / z).toFixed(1) + 'px' : ''; }
  function rect(e, id) {
    if (!e || (FONDU.has(id) && !e.classList.contains('on')) || (id === 'help' && document.body.classList.contains('helpoff'))) return null;
    let b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return null;
    const s = getComputedStyle(e); if (s.visibility === 'hidden') return null;
    if (TEXTE.has(id)) { const r = document.createRange(); r.selectNodeContents(e); b = r.getBoundingClientRect(); if (b.width < 2) return null; }
    return { l: b.left, r: b.right, a: b.top, b: b.bottom };
  }
  /* la place libre la plus proche de la place habituelle n ; W, H et marges : l'écran sans l'encoche */
  function cherche(n, P, B, loin) {
    const w = n.r - n.l, h = n.b - n.a, X = [n.l], Y = [n.a], cx = innerWidth / 2;
    const ok = (x, y) => x >= B.l && y >= B.a && x + w <= B.r && y + h <= B.b && !P.some((p) => x < p.r + ECART && x + w > p.l - ECART && y < p.b + ECART && y + h > p.a - ECART);
    if (ok(n.l, n.a)) return [n.l, n.a];
    X.push(Math.max(B.l, Math.min(B.r - w, n.l)), cx - w / 2); Y.push(Math.max(B.a, Math.min(B.b - h, n.a)));
    for (const p of P) { X.push(p.r + ECART + 0.5, p.l - w - ECART - 0.5); Y.push(p.b + ECART + 0.5, p.a - h - ECART - 0.5); }
    /* le milieu de l'écran est la route, et plus bas ta voiture (un grand bandeau « DERNIER TOUR » venait se poser dessus) : on n'y va que s'il n'y a rien ailleurs */
    const route = (x, y) => Math.max(0, Math.min(y + h, innerHeight * 0.92) - Math.max(y, innerHeight * 0.4)) * (x < cx * 1.35 && x + w > cx * 0.65 ? 2.5 : 0);
    const r0 = route(n.l, n.a); let best = null, bc = Infinity;
    for (const y of Y) for (const x of X) { if (loin && Math.abs(y - n.a) + Math.abs(x - n.l) > loin) continue; const c = Math.abs(y - n.a) + 1.6 * Math.abs(x - n.l) + Math.max(0, route(x, y) - r0); if (c < bc && ok(x, y)) { bc = c; best = [x, y]; } }
    return best;
  }
  /* téléphone : les compteurs du haut ne descendent jamais sur les commandes du bas ; si la place manque, l'affichage rapetisse */
  function serre() {
    const st = document.documentElement.style, o = Game.profile.opt, h0 = hudScale(o); let k = 1;
    if (document.body.classList.contains('touch')) for (const id of ['spdBox', 'lapBox']) {
      const e = el(id), r = rect(e, id); if (!r || e.classList.contains('lfree')) continue; const h1 = (r.b - r.a) / (+st.getPropertyValue('--hs') || h0) * h0, w1 = (r.r - r.l) / (+st.getPropertyValue('--hs') || h0) * h0;
      for (const c of ['steerZone', 'btnPit', 'btnGup', 'btnGdn', 'btnBrake', 'btnGas', 'btnAtk']) { const q = rect(el(c), c); if (!q || q.a < r.a + 40) continue; if (id === 'lapBox' ? q.r > r.r - w1 : q.l < r.l + w1) k = Math.min(k, (q.a - ECART - r.a) / h1); }
    }
    const v = String(+(Math.max(Math.min(h0, 0.62), h0 * Math.min(1, k))).toFixed(3)); if (st.getPropertyValue('--hs') !== v) st.setProperty('--hs', v);
  }
  /* téléphone : l'écran multifonction s'arrête au-dessus des commandes qu'il a sous lui (avant : ouvert, il cachait FREIN et GAZ) */
  function basMfd() {
    if (!document.body.classList.contains('touch') || !document.body.classList.contains('mfd')) return; let y = innerHeight - 6;
    for (const c of ['steerZone', 'btnGup', 'btnGdn', 'btnBrake', 'btnGas', 'btnAtk']) { const q = rect(el(c), c); if (q && q.r > innerWidth * 0.55) y = Math.min(y, q.a - ECART); }
    const v = Math.round(y) + 'px'; if (document.body.style.getPropertyValue('--bas') !== v) document.body.style.setProperty('--bas', v);
  }
  /* téléphone, vues dans la voiture : le rétroviseur au milieu en haut, les boutons ronds de chaque côté, s'il y a la largeur (avant : le rétroviseur dessous, sur la route).
     Rend les deux moitiés de la barre, ou null si elle reste d'un bloc */
  function fente(L, R) {
    const tb = el('tBar'), mi = el('mirror'), K = tb ? [...tb.children].filter((k) => k.offsetWidth) : [], m = document.body.classList.contains('touch') && mi && !mi.classList.contains('lfree') && K.length > 1 && rect(mi, 'mirror'), nl = Math.ceil(K.length / 2), nr = K.length - nl, w = m ? m.r - m.l : 0, c = innerWidth / 2, g = tb ? parseFloat(getComputedStyle(tb).columnGap) || 0 : 0, u = K.length ? K[0].getBoundingClientRect().width + g : 0;          // un bouton et son écart : 44 px sur tablette, pas 40
    const ok = !!m && c - w / 2 - 10 - nl * u + g >= L + ECART && c + w / 2 + 10 + nr * u - g <= R - ECART;
    if (tb) { K.forEach((k, i) => { const v = ok && i === nl ? Math.round(w + 12) + 'px' : ''; if (k.style.marginLeft !== v) k.style.marginLeft = v; }); const v = ok && nl !== nr ? 'calc(50% - ' + (nl - nr) * u / 2 + 'px)' : ''; if (tb.style.left !== v) tb.style.left = v; }
    if (!ok) return null; pose(tb, 0, 0); const r = rect(tb, 'tBar'); return r && [{ l: r.l, r: c - w / 2 - 10, a: r.a, b: r.b }, { l: c + w / 2 + 10, r: r.r, a: r.a, b: r.b }];
  }
  function calc() {
    for (const id of FIXES.concat(ORDRE)) suis(id);
    if (!actif()) { for (const id of ORDRE) { const e = el(id); if (e) { libre(e); pose(e, 0, 0); e._la = 0; } } return; }
    if (!probe) { probe = document.createElement('div'); probe.id = 'placeBord'; document.body.appendChild(probe); }
    const s = getComputedStyle(probe), m = (k) => Math.max(4, parseFloat(s['padding' + k]) || 0), W = innerWidth, H = innerHeight, B = { l: m('Left'), a: m('Top'), r: W - m('Right'), b: H - m('Bottom') };
    serre(); basMfd();
    const P = []; let L = B.l, R = B.r; const tw = el('tower'); if (tw && !tw._px && !tw.classList.contains('lfree')) { const r = rect(tw, 'tower'); if (r) L = Math.max(L, r.r); }
    for (const id of FIXES) {
      const e = el(id); let r = rect(e, id); if (!r) continue;
      if (e._px || e._py || e.classList.contains('lfree')) {          // placé librement près d'un bord, puis agrandi (écarts, dégâts) : il reste dans l'écran
        const px = e._px || 0, py = e._py || 0, fr = e.classList.contains('lfree'), x = fr ? Math.max(0, B.l - r.l + px) || Math.min(0, B.r - r.r + px) : 0, y = fr ? Math.max(0, B.a - r.a + py) || Math.min(0, B.b - r.b + py) : 0;
        pose(e, x, y); r = rect(e, id);
      }
      P.push(r); if (id === 'mfd' || r.r - r.l > W * 0.4) continue; if (r.r < W * 0.45) L = Math.max(L, r.r); else if (r.l > W * 0.55 && r.a < H * 0.4) R = Math.min(R, r.l);
    }
    /* largeur libre entre les deux colonnes : les messages passent à la ligne au lieu de déborder dessus */
    const c = Math.max(180, Math.floor(R - L - 4 * ECART)); if (c !== cor) { cor = c; document.body.style.setProperty('--cor', c + 'px'); }
    const deux = fente(L, R), route = { l: W * 0.34, r: W * 0.66, a: H * 0.3, b: H * 0.92 };
    for (const id of ORDRE) {
      const e = el(id); if (!e) continue; libre(e); if (id === 'tBar' && deux) { P.push(...deux); e._la = 1; continue; }
      if (id === 'delta' && !e.classList.contains('lfree')) { pose(e, 0, 0); continue; }          // à sa place dans l'encart des tours
      const q = rect(e, id); if (!q) { e._la = 0; continue; }
      if (e.classList.contains('lfree') && Lay.data(Game).hud.p === 'custom') { pose(e, 0, 0); P.push(Object.assign(rect(e, id), { id })); continue; }          // placé à la main dans l'éditeur : on n'y touche pas
      const px = e._px || 0, py = e._py || 0, n = { l: q.l - px, r: q.r - px, a: q.a - py, b: q.b - py };
      /* un message déjà affiché garde sa place tant qu'elle est libre : il ne saute pas quand un autre disparaît */
      const v = (PASSAGER.has(id) && e._la && cherche(q, P, B)) || null, k = v && v[0] === q.l && v[1] === q.a ? v : cherche(n, COTES.has(id) ? P.concat(route) : P, B, LOIN[id]) || (ESSENTIEL.has(id) && cherche(n, P.filter((p) => !(p.cede && CEDE.has(p.cede.id))), B, LOIN[id])) || (VITAL.has(id) && cherche(n, P.filter((p) => !p.cede), B));
      if (!k) { e._pc = 1; e._la = 0; e.classList.add('pcache'); continue; }
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; if (p.cede && k[0] < p.r + ECART && k[0] + n.r - n.l > p.l - ECART && k[1] < p.b + ECART && k[1] + n.b - n.a > p.a - ECART) { p.cede._pc = 1; p.cede._la = 0; p.cede.classList.add('pcache'); P.splice(i, 1); } }
      const x = Math.round((k[0] - n.l) * 10) / 10, y = Math.round((k[1] - n.a) * 10) / 10; pose(e, x, y); e._la = 1; P.push({ l: n.l + x, r: n.r + x, a: n.a + y, b: n.b + y, cede: CEDE.has(id) || id === 'mirror' || id === 'tower' ? e : null });
    }
  }
  function maj() { t = 0; calc(); if (mo) mo.takeRecords(); }          // nos propres changements ne relancent pas le calcul
  function suis(id) { const e = el(id); if (!e || vus.has(e) || !mo) return; vus.add(e); mo.observe(e, { attributes: true, attributeFilter: ['class', 'hidden'] }); if (TEXTE.has(id)) mo.observe(e, { childList: true, attributes: true, attributeFilter: ['class', 'hidden'] }); ro.observe(e); }
  function init() {
    if (typeof ResizeObserver === 'undefined') return;
    mo = new MutationObserver(maj); ro = new ResizeObserver(maj);
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true }); window.addEventListener('resize', maj); maj();
  }
  /* filet : une fois par seconde, au cas où un élément aurait bougé sans changer de taille */
  function tick(dt) { t += dt; if (t > 1 && mo) maj(); }
  return { init, maj, tick, FIXES, ORDRE };
})();
HudPlace.init();

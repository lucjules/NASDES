'use strict';
/* titre de chanson traduit, avec les guillemets de la langue (audit 6 : titres restés en français en anglais) */
const songQ = (t) => (I18N.lang === 'en' ? '“' + T(t) + '”' : '« ' + T(t) + ' »');
/* =====================================================================
   15u. OVALIA 3 · LOT 9 : INTERFACE ET COMMANDES
   - Vibrations réglables par type (chocs, vibreurs, sauts, rapports, alertes), téléphone et manette
   - HUD : chaque élément se déplace, se masque, change de taille ; préréglages Classique, Essentiel, Minimal, Télé, Complet
   - Commandes tactiles déplaçables et redimensionnables (direction, stands, rapports, frein, gaz)
   - Télémétrie après la course : vitesse, écart cumulé, gaz / frein / rapport, carte des écarts, comparaison de tours
   - Radio musicale : stations à styles (14b-audio2.js), titre affiché en course, touche N pour changer
   ===================================================================== */

/* ---------- vibrations par type ---------- */
const Rumble = (() => {
  const LV = [0, 0.45, 0.75, 1], GAP = { Hit: 90, Kerb: 90, Land: 200, Gear: 70, Alert: 600 };
  const MIX = { Hit: [1, 0.6], Kerb: [0.55, 1], Land: [1, 0.4], Gear: [0.2, 0.7], Alert: [0.5, 0.5] };          // moteur fort / moteur léger de la manette
  const last = {}, stat = {};
  function play(G, type, k, ms) {
    const T = type.charAt(0).toUpperCase() + type.slice(1), o = G.profile.opt; if (!o.vib || !GAP[T]) return 0;
    const lv = LV[o['vib' + T] == null ? 2 : o['vib' + T]]; if (!lv) return 0;
    const now = performance.now(); if (now - (last[T] || -1e9) < GAP[T]) return 0; last[T] = now;
    const a = clamp((k == null ? 1 : k) * lv, 0, 1), d = Math.round(ms || 100); stat[T] = (stat[T] || 0) + 1;
    if (navigator.vibrate && Input.state.touch) { try { navigator.vibrate(Math.max(10, Math.round(d * (0.35 + 0.65 * a)))); } catch (e) {} }          // téléphone : pas d'intensité, on joue sur la durée
    try {
      const P = navigator.getGamepads ? navigator.getGamepads() : [];
      /* joueur 1 : la première manette qui sait vibrer, pas toutes (écran partagé) */
      for (const p of P) {
        const va = p && p.vibrationActuator; if (!va || !va.playEffect) continue;
        const pr = va.playEffect('dual-rumble', { startDelay: 0, duration: d, strongMagnitude: a * MIX[T][0], weakMagnitude: a * MIX[T][1] });
        if (pr && pr.catch) pr.catch(() => {});
        break;
      }
    } catch (e) {}
    return a;
  }
  return { play, stat, reset() { for (const k in last) delete last[k]; } };
})();
Game.rumble = function (type, k, ms) { return Rumble.play(this, type, k, ms); };

/* ---------- disposition du HUD et des commandes tactiles ---------- */
const LAY_SZ = [0.8, 1, 1.25, 1.5], LAY_SZN = ['S', 'M', 'L', 'XL'];
/* box : l'élément vit dans une colonne (#left, #right, #pedalZone) et doit en sortir pour être placé librement ; hs : il suit déjà la taille du HUD */
const HUD_W = [
  { id: 'spdBox', name: 'Vitesse et jauges', box: 1, hs: 1 }, { id: 'tower', name: 'Classement', box: 1, hs: 1 }, { id: 'lapBox', name: 'Tours et chronos', box: 1, hs: 1 },
  { id: 'chrono', name: 'Meilleurs secteurs', box: 1, hs: 1, opt: 'chrono' }, { id: 'wx', name: 'Météo', box: 1, hs: 1 }, { id: 'minimap', name: 'Mini-carte', box: 1, hs: 1, opt: 'map' },
  { id: 'delta', name: 'Delta au meilleur tour', box: 1, hs: 1, opt: 'delta' }, { id: 'tyres', name: 'État des 4 pneus', opt: 'tyres' }, { id: 'carMap', name: 'Schéma de la voiture', opt: 'carmap' }, { id: 'relative', name: 'Classement relatif', opt: 'relative' },
  { id: 'mirror', name: 'Rétroviseur' }, { id: 'radio', name: 'Radio d\'équipe' }, { id: 'cast', name: 'Commentateurs' }, { id: 'nowPlay', name: 'Radio musicale' }
];
const TOUCH_W = [{ id: 'steerZone', name: 'Direction' }, { id: 'btnPit', name: 'Menu rapide', box: 1 }, { id: 'gearBtns', name: 'Rapports + / −', box: 1 }, { id: 'btnBrake', name: 'Frein', box: 1 }, { id: 'btnGas', name: 'Gaz', box: 1 }];
const HUD_PRESETS = [          // refonte R1 : chaque préréglage règle aussi la tour de classement (tower : 0 complète, 1 compacte ; twGap : 0 écart au leader, 1 intervalle)
  { id: 'std', name: 'Classique', hide: [], opt: { map: 1, delta: 1, tyres: 0, relative: 0, tower: 0, twGap: 0, chrono: 0 }, pos: {} },
  { id: 'ess', name: 'Essentiel', hide: ['wx', 'cast'], opt: { map: 1, delta: 1, tyres: 0, relative: 0, tower: 1, twGap: 0, chrono: 0 }, pos: {} },
  { id: 'min', name: 'Minimal', hide: ['tower', 'wx', 'cast'], opt: { map: 0, delta: 0, tyres: 0, relative: 0, tower: 1, twGap: 0, chrono: 0 }, pos: {} },
  { id: 'tv', name: 'Télé', hide: [], opt: { map: 1, delta: 1, tyres: 0, relative: 0, tower: 0, twGap: 1, chrono: 1 }, pos: { tower: [0.008, 0.02], spdBox: [0.5, 0.985], radio: [0.5, 0.02], cast: [0.5, 0.11] } },
  { id: 'oval', name: 'Ovale', hide: ['wx'], opt: { map: 1, delta: 0, tyres: 0, relative: 1, tower: 0, twGap: 0, chrono: 0 }, pos: {} },
  { id: 'full', name: 'Complet', hide: [], opt: { map: 1, delta: 1, tyres: 1, relative: 1, tower: 0, twGap: 0, chrono: 1 }, pos: {} }
];
/* sauvegarde (appelé par 12-save.js) : positions en fractions de l'écran, tailles en indices, éléments masqués */
function laySan(d) {
  const o = { hud: { p: 'std', hide: {}, pos: {}, sz: {} }, touch: { pos: {}, sz: {} } };
  if (!d || typeof d !== 'object') return o;
  const num = (x) => typeof x === 'number' && isFinite(x);
  const part = (src, dst, list, hide) => {
    if (!src || typeof src !== 'object') return;
    for (const w of list) {
      const p = src.pos && src.pos[w.id]; if (Array.isArray(p) && p.length === 2 && num(p[0]) && num(p[1])) dst.pos[w.id] = [clamp(p[0], 0, 1), clamp(p[1], 0, 1)];
      const s = src.sz && src.sz[w.id]; if (num(s) && s !== 1) dst.sz[w.id] = clamp(Math.round(s), 0, LAY_SZ.length - 1);
      if (hide && src.hide && src.hide[w.id]) dst.hide[w.id] = 1;
    }
  };
  part(d.hud, o.hud, HUD_W, true); part(d.touch, o.touch, TOUCH_W, false);
  if (d.hud && (d.hud.p === 'custom' || HUD_PRESETS.some((p) => p.id === d.hud.p))) o.hud.p = d.hud.p;
  return o;
}

const Lay = (() => {
  const home = new Map();
  let hudFree = null, touchFree = null, edit = null, sel = null, drag = null, samples = [], barPos = 0;
  const data = (G) => { const m = G.root.meta; if (!m.lay || !m.lay.hud) m.lay = laySan(m.lay); return m.lay; };
  const listOf = (mode) => (mode === 'touch' ? TOUCH_W : HUD_W);
  function ensureDom() {
    if (hudFree) return;
    hudFree = document.createElement('div'); hudFree.id = 'hudFree'; $('hud').appendChild(hudFree);
    touchFree = document.createElement('div'); touchFree.id = 'touchFree'; $('touch').appendChild(touchFree);
    for (const w of HUD_W.concat(TOUCH_W)) { const el = $(w.id); if (el && w.box && !home.has(el)) home.set(el, { parent: el.parentNode, kids: Array.from(el.parentNode.children) }); }          // place d'origine dans sa colonne
  }
  /* sur ordinateur, les instruments vont en bas à droite et la carte en bas à gauche (façon retransmission) ; au doigt, ces coins sont ceux des pouces :
     ils restent dans les colonnes du haut. La place d'origine suit, pour que l'éditeur de disposition remette l'élément au bon endroit */
  function dock(G) {
    const touch = document.body.classList.contains('touch'), key = touch ? 1 : 2; if (dock.key === key) return; ensureDom(); dock.key = key;
    for (const [id, col, coin] of [['spdBox', 'left', 'hudBR'], ['minimap', 'right', 'hudBL']]) {
      const el = $(id), h = home.get(el), P = $(touch ? col : coin); if (!el || !h) continue;
      if (!h.col) h.col = h.kids; h.parent = P; h.kids = touch ? h.col : [el];
      if (!el.classList.contains('lfree')) { let ref = null; if (touch) for (let j = h.col.indexOf(el) + 1; j < h.col.length; j++) if (h.col[j].parentNode === P) { ref = h.col[j]; break; } P.insertBefore(el, ref); }
    }
    MiniMap.init(); Classement.refit(); if (G.root && G.root.meta) apply(G);
  }
  function free(el, w, dst) { if (w.box && el.parentNode !== dst) dst.appendChild(el); el.classList.add('lfree'); if (w.box) el.style.position = 'absolute'; }
  function unfree(el, w) {
    if (w.box) { const h = home.get(el); if (h && el.parentNode !== h.parent) { const i = h.kids.indexOf(el); let ref = null; for (let j = i + 1; j < h.kids.length; j++) if (h.kids[j].parentNode === h.parent) { ref = h.kids[j]; break; } h.parent.insertBefore(el, ref); } }
    el.classList.remove('lfree'); for (const k of ['left', 'top', 'right', 'bottom', 'transform', 'transformOrigin', 'margin', 'position']) el.style[k] = '';
  }
  const scaleOf = (G, mode, w, s) => { const o = G.profile.opt; return (mode === 'touch' ? TSIZES[o.tsize] : w.hs ? hudScale(o) : 1) * LAY_SZ[s == null ? 1 : s]; };
  function setScale(el, k) { el.style.transformOrigin = '0 0'; el.style.transform = 'scale(' + k.toFixed(3) + ')'; el.style.right = 'auto'; el.style.bottom = 'auto'; el.style.margin = '0'; }
  /* x, y : point d'ancrage en fraction de l'écran ; le côté d'ancrage (bord ou centre) dépend de la zone, pour qu'un élément qui grandit reste collé à son bord */
  function place(el, x, y) {
    const W = innerWidth, H = innerHeight, r = el.getBoundingClientRect(), ax = x < 0.34 ? 0 : x > 0.66 ? 1 : 0.5, ay = y < 0.34 ? 0 : y > 0.66 ? 1 : 0.5;
    el.style.left = clamp(x * W - ax * r.width, 2, Math.max(2, W - r.width - 2)).toFixed(1) + 'px'; el.style.top = clamp(y * H - ay * r.height, 2, Math.max(2, H - r.height - 2)).toFixed(1) + 'px';
  }
  function anchorOf(el) {
    const W = innerWidth, H = innerHeight, r = el.getBoundingClientRect(), cx = (r.left + r.width / 2) / W, cy = (r.top + r.height / 2) / H;
    const ax = cx < 0.34 ? 0 : cx > 0.66 ? 1 : 0.5, ay = cy < 0.34 ? 0 : cy > 0.66 ? 1 : 0.5;
    return [clamp((r.left + ax * r.width) / W, 0, 1), clamp((r.top + ay * r.height) / H, 0, 1)];
  }
  function applyMode(G, mode) {
    const L = data(G)[mode], dst = mode === 'touch' ? touchFree : hudFree;
    for (const w of listOf(mode)) {
      const el = $(w.id); if (!el) continue; const p = L.pos[w.id];
      if (mode === 'hud') el.classList.toggle('lhide', w.opt ? !G.profile.opt[w.opt] : !!L.hide[w.id]);          // en édition, un élément masqué reste visible en transparence
      if (p) { if (drag && drag.el === el) continue; free(el, w, dst); setScale(el, scaleOf(G, mode, w, L.sz[w.id])); place(el, p[0], p[1]); }
      else if (el.classList.contains('lfree')) unfree(el, w);
    }
  }
  function apply(G) { if (!G.root || !G.root.meta) return; ensureDom(); applyMode(G, 'hud'); applyMode(G, 'touch'); tiltPedal(); if (typeof HudPlace !== 'undefined') HudPlace.maj(); }
  /* direction à l'inclinaison : le frein prend la place du volant, un pouce par pédale (sauf s'il a été placé à la main) */
  function tiltPedal() {
    const b = $('btnBrake'); if (b.classList.contains('lfree')) return; const row = $('pedalRow'), to = document.body.classList.contains('tilt') ? $('steerZone') : row;
    if (b.parentNode !== to) to.insertBefore(b, to === row ? row.firstChild : null);
  }
  const anyFree = (G) => { const L = data(G); return Object.keys(L.hud.pos).length + Object.keys(L.touch.pos).length > 0; };
  function preset(G, id) {
    const P = HUD_PRESETS.find((p) => p.id === id); if (!P) return; const L = data(G).hud;
    L.p = id; L.hide = {}; for (const h of P.hide) L.hide[h] = 1; L.pos = JSON.parse(JSON.stringify(P.pos)); L.sz = {};
    Object.assign(G.profile.opt, P.opt); G.applyOptions(); apply(G); Classement.refit(); G.towerT = 9; G.persist();
  }
  /* ----- éditeur ----- */
  function sample(el, html) { if (el && !el.textContent.trim() && el.tagName !== 'CANVAS') { samples.push([el, el.innerHTML]); el.innerHTML = html; } }
  function fillSamples() {
    sample($('tower'), [[1, 'BRV', '#e63946', 'LEADER'], [2, 'LAU', '#2a9d8f', '+0.8'], [3, 'TOI', '#ffc400', '+1.4'], [4, 'MOR', '#457b9d', '+2.9']].map((r) => '<div class="row' + (r[1] === 'TOI' ? ' me' : '') + '"><b>' + r[0] + '</b><i style="background:' + r[2] + '"></i><span>' + T(r[1]) + '</span><em>' + T(r[3]) + '</em></div>').join(''));
    sample($('wx'), T('SEC') + ' · 22 °C');
    sample($('delta'), '−0.42');
    sample($('chrono'), '<div class="ch">' + T('MEILLEURS SECTEURS') + '</div>' + [['S1', '24.812', 'BRV'], ['S2', '31.207', T('TOI')], ['S3', '26.954', 'LAU'], [T('TOUR'), '1:23.104', 'BRV']].map((r) => '<div class="cr' + (r[1].length > 6 ? ' fl' : '') + '"><u>' + r[0] + '</u><em class="ob">' + r[1] + '</em><span>' + r[2] + '</span></div>').join(''));
    sample($('tyres'), ['AVG', 'AVD', 'ARG', 'ARD'].map((k) => '<div class="ty"><b>' + T(k) + '</b>92%<em>88°</em></div>').join(''));
    sample($('relative'), '<div>P2 · +0.8</div><div><b>P3 · ' + T('TOI') + '</b></div><div>P4 · −1.5</div>');
    sample($('radio'), '<b>' + T('RADIO') + '</b><span>' + T('Box ce tour, box !') + '</span>');
    sample($('cast'), '<b>' + T('COMMENTAIRE') + '</b><span>' + T('Quelle bagarre en tête !') + '</span>');
    sample($('nowPlay'), '<i>♫</i><b>Néon FM</b><span>' + songQ('Nuit à 300') + '</span>');
  }
  function open(G, mode) {
    ensureDom(); edit = { G, mode }; sel = null; samples = [];
    document.body.classList.add('layedit', 'lay-' + mode);
    if (mode === 'hud') fillSamples();
    for (const w of listOf(mode)) { const el = $(w.id); if (el) { el.classList.add('layw'); el.dataset.lw = w.id; } }
    let ed = $('layEd'); if (!ed) { ed = document.createElement('div'); ed.id = 'layEd'; document.body.appendChild(ed); ed.addEventListener('pointerdown', (e) => { const c = e.target.closest ? e.target.closest('[data-le]') : null; if (!c) return; e.preventDefault(); e.stopPropagation(); act(c.dataset.le); }); }
    ed.classList.add('on'); apply(G); render();
  }
  function close() {
    if (!edit) return; const G = edit.G, mode = edit.mode;
    for (const [el, html] of samples) el.innerHTML = html; samples = [];
    for (const w of listOf(mode)) { const el = $(w.id); if (el) el.classList.remove('layw', 'lsel'); }
    document.body.classList.remove('layedit', 'lay-hud', 'lay-touch'); $('layEd').classList.remove('on'); edit = null; drag = null;
    G.persist(); apply(G); if (G.settingsOpen) G.renderSettings();
  }
  function render() {
    if (!edit) return; const G = edit.G, mode = edit.mode, L = data(G)[mode], o = G.profile.opt, list = listOf(mode), chip = (a, t, on, cls) => '<div class="chip' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-le="' + a + '" role="button">' + t + '</div>';
    let h = '<div class="leHead"><b>' + T(mode === 'touch' ? 'COMMANDES TACTILES' : 'DISPOSITION DE L\'AFFICHAGE') + '</b><span>' + T('Fais glisser un élément pour le déplacer ; touche-le pour le choisir.') + '</span>' + chip('flip', '⇅', false, 'sm') + '</div>';
    if (mode === 'hud') {
      h += '<div class="leRow"><small>' + T('Préréglage') + '</small><div class="chips">' + HUD_PRESETS.map((p) => chip('p:' + p.id, T(p.name), L.p === p.id)).join('') + (L.p === 'custom' ? chip('p:custom', T('Personnalisé'), true) : '') + '</div></div>';
      h += '<div class="leRow"><small>' + T('Affichés') + '</small><div class="chips">' + list.map((w) => chip('v:' + w.id, T(w.name), w.opt ? !!o[w.opt] : !L.hide[w.id])).join('') + '</div></div>';
    }
    const w = list.find((x) => x.id === sel);
    if (w) h += '<div class="leRow"><small>' + T('Taille : {n}', { n: T(w.name) }) + '</small><div class="chips">' + LAY_SZN.map((n, i) => chip('s:' + i, n, (L.sz[w.id] == null ? 1 : L.sz[w.id]) === i)).join('') + chip('r:' + w.id, T('Remettre à sa place'), false) + '</div></div>';
    else h += '<div class="leRow"><small>' + T('Taille') + '</small><span class="note">' + T('Touche un élément pour changer sa taille.') + '</span></div>';
    h += '<div class="btns">' + '<div class="btn alt" data-le="reset" role="button">' + T('TOUT RÉINITIALISER') + '</div><div class="btn" data-le="done" role="button">' + T('TERMINÉ') + '</div></div>';
    const ed = $('layEd'); ed.innerHTML = '<div class="leBar p' + barPos + '">' + h + '</div>';
    for (const x of list) { const el = $(x.id); if (el) el.classList.toggle('lsel', x.id === sel); }
  }
  function act(a) {
    if (!edit) return; const G = edit.G, mode = edit.mode, L = data(G)[mode], o = G.profile.opt;
    if (a === 'done') return close();
    if (a === 'flip') barPos = (barPos + 1) % 3;
    else if (a === 'reset') { if (mode === 'hud') preset(G, 'std'); else { L.pos = {}; L.sz = {}; } sel = null; }
    else if (a.startsWith('p:')) { if (a !== 'p:custom') preset(G, a.slice(2)); }
    else if (a.startsWith('v:')) {
      const w = HUD_W.find((x) => x.id === a.slice(2)); if (!w) return;
      if (w.opt) o[w.opt] = o[w.opt] ? 0 : 1; else if (L.hide[w.id]) delete L.hide[w.id]; else L.hide[w.id] = 1;
      L.p = 'custom'; G.applyOptions();
    } else if (a.startsWith('s:') && sel) {
      const w = listOf(mode).find((x) => x.id === sel), el = $(sel), i = +a.slice(2);
      if (i === 1) delete L.sz[sel]; else L.sz[sel] = i;
      if (!L.pos[sel] && el) { L.pos[sel] = anchorOf(el); }          // changer la taille libère l'élément à sa place actuelle
      if (mode === 'hud') L.p = 'custom'; void w;
    } else if (a.startsWith('r:')) { delete L.pos[a.slice(2)]; delete L.sz[a.slice(2)]; if (mode === 'hud') L.p = 'custom'; }
    G.persist(); apply(G); render();
  }
  /* glisser-déposer (phase de capture : les commandes tactiles ne reçoivent rien pendant l'édition) */
  document.addEventListener('pointerdown', (e) => {
    if (!edit) return; const el = e.target.closest ? e.target.closest('.layw') : null; if (!el) return;
    e.preventDefault(); e.stopPropagation();
    const r = el.getBoundingClientRect(); drag = { el, id: el.dataset.lw, ox: e.clientX - r.left, oy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, moved: false, pid: e.pointerId };
  }, true);
  document.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pid || !edit) return; e.preventDefault(); e.stopPropagation();
    const el = drag.el;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return; drag.moved = true;
      const w = listOf(edit.mode).find((x) => x.id === drag.id), L = data(edit.G)[edit.mode];
      free(el, w, edit.mode === 'touch' ? touchFree : hudFree); setScale(el, scaleOf(edit.G, edit.mode, w, L.sz[w.id]));
    }
    const r = el.getBoundingClientRect();
    el.style.left = clamp(e.clientX - drag.ox, 0, Math.max(0, innerWidth - r.width)).toFixed(1) + 'px'; el.style.top = clamp(e.clientY - drag.oy, 0, Math.max(0, innerHeight - r.height)).toFixed(1) + 'px';
  }, true);
  const up = (e) => {
    if (!drag || e.pointerId !== drag.pid) return; e.stopPropagation(); const d = drag; drag = null; if (!edit) return;
    const L = data(edit.G)[edit.mode];
    if (d.moved) { L.pos[d.id] = anchorOf(d.el); if (edit.mode === 'hud') L.p = 'custom'; edit.G.persist(); apply(edit.G); }
    sel = d.id; render();
  };
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  window.addEventListener('keydown', (e) => { if (edit && (e.code === 'Escape' || e.code === 'Enter')) { e.preventDefault(); e.stopPropagation(); close(); } }, true);
  window.addEventListener('resize', () => { if (Game.root) apply(Game); });
  return { apply, dock, open, close, preset, data, anyFree, get editing() { return edit ? edit.mode : null; }, select(id) { sel = id; render(); }, act };
})();

/* ---------- télémétrie : trace par tranche de distance (≈ 8 m), pour chaque voiture ; tours complets du joueur gardés ---------- */
const Telem = (() => {
  let N = 0, LEN = 0, cur = new Map(), laps = [], fast = null, riv = null, ok = false, view = null;          // riv : le meilleur tour d'un adversaire de ta classe (référence du coach, 15zzze-coach.js)
  const MAXTR = 80;
  /* flashback (15zzl-flashback.js) ; lapsBefore : tour de chaque voiture avant le retour en arrière */
  const fbSnap = () => ({ n: laps.length, fast, riv });
  function fbLoad(v, ctx) { if (laps.length > v.n) laps.length = v.n; fast = v.fast; riv = v.riv; for (const c of [...cur.keys()]) if (!ctx || ctx.lapsBefore.get(c) !== c.lapIdx) cur.delete(c); }
  function reset(G) { LEN = Track.total || 0; N = LEN ? clamp(Math.round(LEN / 8), 80, 720) : 0; cur = new Map(); laps = []; fast = null; riv = null; ok = N > 0; void G; }
  function mk(me) { const a = () => new Float32Array(N).fill(NaN); return { spd: a(), thr: me ? a() : null, brk: me ? a() : null, gear: me ? new Int8Array(N) : null, off: me ? new Uint8Array(N) : null, yel: false, pit: false, auto: false }; }
  function fill(arr) {          // trous (voiture rapide, image sautée) : interpolation circulaire
    let first = -1; for (let i = 0; i < N; i++) if (arr[i] === arr[i]) { first = i; break; } if (first < 0) return;
    let prev = first;
    for (let s = 1; s <= N; s++) { const i = (first + s) % N; if (arr[i] !== arr[i]) continue; const gap = (i - prev + N) % N; for (let j = 1; j < gap; j++) arr[(prev + j) % N] = arr[prev] + (arr[i] - arr[prev]) * j / gap; prev = i; }
  }
  function close(c, b, n, t, me) {
    if (!(t > 0)) return; let have = 0; for (let i = 0; i < N; i++) if (b.spd[i] === b.spd[i]) have++;
    const full = have >= N * 0.8;
    if (full) { fill(b.spd); if (me) { fill(b.thr); fill(b.brk); let g = 0; for (let i = 0; i < 2 * N; i++) { const k = i % N; if (b.gear[k]) g = b.gear[k]; else if (g) b.gear[k] = g; } } }
    if (me) {
      laps.push({ n, t, yel: b.yel, pit: b.pit, auto: b.auto, gr: tireWearGrip(c.tire), tr: full ? b : null });
      const withTr = laps.filter((l) => l.tr); if (withTr.length > MAXTR) { const best = bestOf(); const old = withTr.find((l) => l !== best); if (old) old.tr = null; }
    }
    if (full && !b.yel && !b.pit && (!fast || t < fast.t)) fast = { n, t, who: c.name, me, tr: b };
    if (full && !me && !b.yel && !b.pit && (!riv || t < riv.t) && (c.cls || 0) === (Game.player.cls || 0)) riv = { n, t, who: c.name, gr: tireWearGrip(c.tire), tr: b };
  }
  function rec(G, c, li) {
    if (!ok) return; const R = G.race; if (R.state !== 'green' && R.state !== 'finished') return;
    const me = c === G.player; let b = cur.get(c);
    if (c.lapIdx !== li) { if (b && li >= 0 && c.lapIdx === li + 1 && c.lapIdx >= 1 && c.lapIdx <= R.laps) close(c, b, c.lapIdx, c.lastLap, me); b = null; }
    if (c.finished && c.lapIdx >= R.laps) return;
    if (!b) { b = mk(me); cur.set(c, b); }
    const u = c.dist - Math.floor(c.dist / LEN) * LEN, i = Math.min(N - 1, (u / LEN * N) | 0);
    b.spd[i] = Math.hypot(c.vx, c.vz); if (me) { b.thr[i] = c.thr; b.brk[i] = c.brk; b.gear[i] = c.gear || 0; if (c.surface >= 2) b.off[i] = 1; if (c._autoOn) b.auto = true; }
    if (R.flag === 'yellow' || R.flag === 'red') b.yel = true; if (c.pit) b.pit = true;
  }
  const bestOf = () => { let b = null; for (const l of laps) if (l.tr && !l.yel && !l.pit && (!b || l.t < b.t)) b = l; if (!b) for (const l of laps) if (l.tr && (!b || l.t < b.t)) b = l; return b; };
  /* temps cumulé le long du tour, recalé sur le vrai temps du tour */
  function cum(tr, t) { const a = new Float32Array(N), ds = LEN / N; let s = 0; for (let i = 0; i < N; i++) { s += ds / Math.max(1, tr.spd[i]); a[i] = s; } const k = t / s; for (let i = 0; i < N; i++) a[i] *= k; return a; }

  /* ----- écran ----- */
  let el = null, mapPts = null;
  function dom() {
    if (el) return el;
    el = document.createElement('div'); el.id = 'telem';
    el.innerHTML = '<div class="box wide"><div class="gh"><h2>' + T('TÉLÉMÉTRIE') + '</h2><div id="tmSub"></div></div>' +
      '<div class="tmGrid"><div id="tmLaps"></div><div class="tmMain"><div id="tmCmp" class="chips"></div><canvas id="tmPlot"></canvas><div id="tmRead"></div></div><div class="tmSide"><canvas id="tmMap"></canvas><div id="tmStats"></div></div></div>' +
      '<div class="btns"><div class="btn" id="tmBack" role="button">' + T('RETOUR') + '</div></div></div>';
    document.body.appendChild(el);
    $('tmBack').addEventListener('pointerdown', (e) => { e.preventDefault(); hide(); });
    $('tmLaps').addEventListener('pointerdown', (e) => { const r = e.target.closest ? e.target.closest('[data-lap]') : null; if (!r || !view) return; e.preventDefault(); const l = laps.find((x) => x.n === +r.dataset.lap); if (l && l.tr) { view.a = l; if (view.cmp === 'prev' || view.cmp === 'best') fixCmp(); draw(); } });
    $('tmCmp').addEventListener('pointerdown', (e) => { const c = e.target.closest ? e.target.closest('[data-cmp]') : null; if (!c || !view) return; e.preventDefault(); view.cmp = c.dataset.cmp; draw(); });
    const pl = $('tmPlot'), mv = (e) => { if (!view) return; const r = pl.getBoundingClientRect(); view.cur = clamp((e.clientX - r.left) / r.width, 0, 0.9999); draw(true); };
    pl.addEventListener('pointermove', mv); pl.addEventListener('pointerdown', mv);
    window.addEventListener('keydown', (e) => { if (view && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Backspace')) { e.preventDefault(); e.stopPropagation(); hide(); } }, true);
    window.addEventListener('resize', () => { if (view) draw(); });
    return el;
  }
  const units = () => (Game.profile.opt.units ? [2.23694, 'mph'] : [3.6, 'km/h']);
  function compareLap() {
    const a = view.a; if (!a) return null;
    if (view.cmp === 'fast') return fast && fast.tr !== a.tr ? { t: fast.t, tr: fast.tr, name: fast.me ? T('Ton meilleur tour') : T('Record de la course · {w}', { w: fast.who }) } : null;
    if (view.cmp === 'best') { const b = bestOf(); return b && b !== a ? { t: b.t, tr: b.tr, name: T('Ton meilleur tour ({n})', { n: b.n }) } : null; }
    if (view.cmp === 'prev') { for (let i = laps.indexOf(a) - 1; i >= 0; i--) if (laps[i].tr) return { t: laps[i].t, tr: laps[i].tr, name: T('Tour {n}', { n: laps[i].n }) }; return null; }
    return null;
  }
  function fixCmp() { if (view.cmp !== 'none' && !compareLap()) view.cmp = ['fast', 'best', 'prev', 'none'].find((k) => { view.cmp = k; return k === 'none' || !!compareLap(); }); }
  function show(G, o) {          // o (coach) : { n : tour à ouvrir, u : endroit du tour (0 à 1) }
    dom(); const b = (o && laps.find((l) => l.n === o.n && l.tr)) || bestOf();
    view = { a: b, cmp: 'fast', cur: o ? o.u : -1 }; if (b) fixCmp();
    mapPts = null; el.classList.add('on'); draw();
  }
  function hide() { if (el) el.classList.remove('on'); view = null; }
  function lapsHtml() {
    if (!laps.length) return '<div class="note">' + T('Aucun tour complet enregistré.') + '</div>';
    const ts = laps.map((l) => l.t), mn = Math.min(...ts), mx = Math.max(...ts), b = bestOf();
    return laps.map((l) => '<div class="tmLap' + (l === view.a ? ' on' : '') + (l.tr ? '' : ' off') + (l === b ? ' best' : '') + '" data-lap="' + l.n + '" role="button"><b>' + T('T{n}', { n: l.n }) + '</b><span>' + fmtTime(l.t) + '</span>' + (l.yel ? '<em class="y">⚑</em>' : '') + (l.pit ? '<em class="p">P</em>' : '') +
      '<i style="width:' + (mx > mn ? 15 + 85 * (1 - (l.t - mn) / (mx - mn)) : 100).toFixed(0) + '%"></i></div>').join('');
  }
  function draw(cursorOnly) {
    if (!view) return; const A = view.a, B = A ? compareLap() : null, [ku, un] = units();
    if (!cursorOnly) {
      $('tmSub').textContent = (Track.def ? T(Track.def.name) : '') + ' · ' + T(laps.length > 1 ? '{n} tours' : '{n} tour', { n: laps.length }) + (fast ? ' · ' + T('record {t} ({w})', { t: fmtTime(fast.t), w: fast.who }) : '');
      $('tmLaps').innerHTML = lapsHtml();
      const opts = [['fast', T('Record de la course')], ['best', T('Mon meilleur tour')], ['prev', T('Tour précédent')], ['none', T('Aucune')]];
      $('tmCmp').innerHTML = '<small>' + T('Comparer avec') + '</small>' + opts.map(([k, t]) => { const keep = view.cmp; view.cmp = k; const okk = k === 'none' || !!(A && compareLap()); view.cmp = keep; return '<div class="chip' + (view.cmp === k ? ' on' : '') + (okk ? '' : ' dis') + '" data-cmp="' + (okk ? k : view.cmp) + '" role="button">' + t + '</div>'; }).join('');
    }
    const cv = $('tmPlot'), dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(200, cv.clientWidth), H = Math.max(160, cv.clientHeight);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    g.font = '700 10px system-ui, sans-serif'; g.textBaseline = 'top';
    if (!A) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText(T('Pas de tour complet à afficher.'), 10, 10); drawMap(null, null); $('tmStats').innerHTML = ''; $('tmRead').textContent = ''; return; }
    const ta = cum(A.tr, A.t), tb = B ? cum(B.tr, B.t) : null, xs = (i) => (i + 0.5) / N * W;
    const h1 = H * 0.52, h2 = H * 0.22, h3 = H - h1 - h2, y2 = h1, y3 = h1 + h2;
    let vmin = 1e9, vmax = 0; for (const tr of [A.tr, B && B.tr]) if (tr) for (let i = 0; i < N; i++) { vmin = Math.min(vmin, tr.spd[i]); vmax = Math.max(vmax, tr.spd[i]); }
    const vlo = Math.max(0, vmin * 0.9), vhi = vmax * 1.04, ys = (v) => 4 + (h1 - 10) * (1 - (v - vlo) / Math.max(1, vhi - vlo));
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1;
    for (let q = 1; q < 4; q++) { g.beginPath(); g.moveTo(q * W / 4, 0); g.lineTo(q * W / 4, H); g.stroke(); }
    const step = (vhi - vlo) * ku > 120 ? 50 : 20; g.fillStyle = 'rgba(255,255,255,.45)';
    for (let v = Math.ceil(vlo * ku / step) * step; v < vhi * ku; v += step) { const y = ys(v / ku); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillText(String(v), 3, y + 1); }
    const line = (tr, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i < N; i++) { const x = xs(i), y = ys(tr.spd[i]); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); };
    if (B) line(B.tr, '#5ec8ff', 1.6); line(A.tr, '#ffd23f', 2);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(T('VITESSE') + ' (' + un + ')', W - 92, 4);
    /* écart cumulé : au-dessus de la ligne = plus lent que la comparaison */
    g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, y2, W, h2);
    if (tb) {
      let dm = 0.1; for (let i = 0; i < N; i++) dm = Math.max(dm, Math.abs(ta[i] - tb[i])); const mid = y2 + h2 / 2, yd = (d) => mid - d / dm * (h2 / 2 - 3);
      for (let i = 0; i < N; i++) { const d = ta[i] - tb[i]; g.fillStyle = d > 0 ? 'rgba(255,90,90,.7)' : 'rgba(56,224,123,.7)'; const y = yd(d); g.fillRect(xs(i) - W / N / 2, Math.min(mid, y), W / N + 0.6, Math.abs(y - mid)); }
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(0, mid); g.lineTo(W, mid); g.stroke();
      const dEnd = A.t - B.t; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText(T('ÉCART') + ' ' + (dEnd > 0 ? '+' : '−') + Math.abs(dEnd).toFixed(2) + ' s', W - 92, y2 + 3);
    } else { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillText(T('ÉCART : choisis un tour à comparer'), 6, y2 + 3); }
    /* gaz (vert, vers le haut), frein (rouge, vers le bas), rapport (ligne blanche) */
    const m3 = y3 + h3 / 2;
    for (let i = 0; i < N; i++) { const x = xs(i) - W / N / 2, th = A.tr.thr[i] || 0, br = A.tr.brk[i] || 0; if (th > 0.02) { g.fillStyle = 'rgba(56,224,123,.75)'; g.fillRect(x, m3 - th * (h3 / 2 - 2), W / N + 0.6, th * (h3 / 2 - 2)); } if (br > 0.02) { g.fillStyle = 'rgba(255,80,80,.8)'; g.fillRect(x, m3, W / N + 0.6, br * (h3 / 2 - 2)); } }
    let gm = 1; for (let i = 0; i < N; i++) gm = Math.max(gm, A.tr.gear[i]);
    if (gm > 1) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < N; i++) { const y = y3 + h3 - 3 - (A.tr.gear[i] - 1) / (gm - 1) * (h3 - 6); if (i) g.lineTo(xs(i), y); else g.moveTo(xs(i), y); } g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillText(T('GAZ · FREIN · RAPPORT'), W - 130, y3 + 2);
    /* curseur */
    let ci = -1;
    if (view.cur >= 0) { ci = Math.min(N - 1, (view.cur * N) | 0); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(xs(ci), 0); g.lineTo(xs(ci), H); g.stroke(); }
    const at = ci >= 0 ? ci : N - 1, v = (tr) => Math.round(tr.spd[at] * ku);
    $('tmRead').innerHTML = ci >= 0 ? '<b>' + Math.round(ci / N * 100) + ' %</b> · <span class="a">' + v(A.tr) + '</span>' + (B ? ' / <span class="b">' + v(B.tr) + '</span>' : '') + ' ' + un + (tb ? ' · ' + T('écart') + ' ' + ((ta[ci] - tb[ci]) > 0 ? '+' : '−') + Math.abs(ta[ci] - tb[ci]).toFixed(2) + ' s' : '') + (A.tr.gear[ci] ? ' · ' + T('rapport {g}', { g: A.tr.gear[ci] }) : '')
      : '<span class="a">■ ' + T('Tour {n}', { n: A.n }) + ' · ' + fmtTime(A.t) + '</span>' + (B ? '  <span class="b">■ ' + escH(B.name) + ' · ' + fmtTime(B.t) + '</span>' : '');
    drawMap(A, B, ci);
    if (!cursorOnly) {
      let vx = 0, vn = 1e9, full = 0, brk = 0; for (let i = 0; i < N; i++) { vx = Math.max(vx, A.tr.spd[i]); vn = Math.min(vn, A.tr.spd[i]); if (A.tr.thr[i] > 0.95) full++; if (A.tr.brk[i] > 0.1) brk++; }
      const sec = tb ? [0, 1, 2].map((s) => { const i1 = Math.round((s + 1) * N / 3) - 1, i0 = Math.round(s * N / 3) - 1; return (ta[i1] - (i0 >= 0 ? ta[i0] : 0)) - (tb[i1] - (i0 >= 0 ? tb[i0] : 0)); }) : null;
      const kv = (k, val, cls) => '<div class="kv"><b>' + T(k) + '</b><span' + (cls ? ' class="' + cls + '"' : '') + '>' + val + '</span></div>';
      $('tmStats').innerHTML = kv('Vitesse maxi', Math.round(vx * ku) + ' ' + un) + kv('Vitesse mini', Math.round(vn * ku) + ' ' + un) + kv('Moyenne', Math.round(LEN / A.t * ku) + ' ' + un) +
        kv('Plein gaz', fmtPct(full / N * 100)) + kv('Au freinage', fmtPct(brk / N * 100)) +
        (sec ? sec.map((d, s) => kv(T('Secteur {n}', { n: s + 1 }), (d > 0 ? '+' : '−') + Math.abs(d).toFixed(2) + ' s', d > 0 ? 'lose' : 'gain')).join('') : '');
    }
  }
  function drawMap(A, B, ci) {
    const cv = $('tmMap'), dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(120, cv.clientWidth), H = Math.max(100, cv.clientHeight);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); if (!N || !LEN) return;
    if (!mapPts || mapPts.length !== N) { mapPts = []; for (let i = 0; i < N; i++) { const f = Track.frame((i + 0.5) / N * LEN, {}); mapPts.push([f.x, f.z]); } }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of mapPts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const k = Math.min((W - 16) / Math.max(1, x1 - x0), (H - 16) / Math.max(1, z1 - z0)), ox = (W - (x1 - x0) * k) / 2, oz = (H - (z1 - z0) * k) / 2, X = (x) => (Miroir.s > 0 ? ox + (x - x0) * k : W - ox - (x - x0) * k), Z = (z) => oz + (z - z0) * k;
    g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); mapPts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.stroke();
    if (A) {
      let vlo = 1e9, vhi = 0; for (let i = 0; i < N; i++) { vlo = Math.min(vlo, A.tr.spd[i]); vhi = Math.max(vhi, A.tr.spd[i]); }
      g.lineWidth = 4;
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N; let col;
        if (B) { const d = (A.tr.spd[i] - B.tr.spd[i]) * 3.6, a = clamp(Math.abs(d) / 12, 0.15, 1); col = d >= 0 ? 'rgba(56,224,123,' + a + ')' : 'rgba(255,90,90,' + a + ')'; }
        else { const u = (A.tr.spd[i] - vlo) / Math.max(1, vhi - vlo); col = 'hsl(' + Math.round(220 - 220 * u) + ',85%,58%)'; }
        g.strokeStyle = col; g.beginPath(); g.moveTo(X(mapPts[i][0]), Z(mapPts[i][1])); g.lineTo(X(mapPts[j][0]), Z(mapPts[j][1])); g.stroke();
      }
    }
    /* numéros des virages, les mêmes que dans les conseils du coach */
    g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 9px system-ui, sans-serif';
    for (const c of Coach.corners()) { const f = Track.frame(c.s, {}), o = -c.d * 11; g.fillText(c.lab, clamp(X(f.x) + Miroir.s * f.lx * o, 6, W - 6), clamp(Z(f.z) + f.lz * o, 6, H - 6)); }
    const s0 = mapPts[0]; g.fillStyle = '#fff'; g.fillRect(X(s0[0]) - 2, Z(s0[1]) - 2, 4, 4);
    if (ci >= 0) { const p = mapPts[ci]; g.fillStyle = '#ffd23f'; g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.arc(X(p[0]), Z(p[1]), 5, 0, 6.2832); g.fill(); g.stroke(); }
  }
  return { reset, rec, show, hide, get open() { return !!view; }, get laps() { return laps; }, get fast() { return fast; }, get rival() { return riv; }, get N() { return N; }, bestOf, cum, fbSnap, fbLoad };
})();

/* ---------- branchements dans le jeu ---------- */
{
  const G = Game;
  /* télémétrie : enregistrement à chaque pas de chaque voiture */
  const pg = G.progress;
  G.progress = function (c, dt) { const li = c.lapIdx; const r = pg.apply(this, arguments); Telem.rec(this, c, li); return r; };
  /* R7 : remise à zéro de la télémétrie et des vibrations dans Game.startRace */
  /* vibrations : vibreurs et bas-côtés, rapports et rupteur, drapeaux ; disposition recalée de temps en temps (les panneaux changent de taille) */
  let lastGear = 0, lastBanner = null, layT = 0;
  G.rumbleTick = function (dt) {          // R7 : appelé par Game.tickSystems (avant : surcouche de update)
    if (Replay.on.v) return;
    const p = this.player, R = this.race;
    if (p && !p.gone && (R.state === 'green' || R.state === 'finished')) {
      const v = Math.hypot(p.vx, p.vz);
      if ((p.surface >= 1 || Track.kerbAt(p.pj.s, p.pj.lat)) && v > 8 && !p.air) this.rumble('kerb', clamp(0.65 + v / 120, 0, 1), 110);          // continu tant que la roue est dessus (avant : 60 ms tous les 150 ms, trop faible pour être senti)
      if (p.lockK > 0.3 || p.spinK > 0.25) this.rumble('kerb', clamp(0.35 + 0.5 * Math.max(p.lockK || 0, p.spinK || 0), 0, 1), 60);          // sans ABS ou sans antipatinage : on sent les roues se bloquer ou patiner
      if (p.fq > 0.3 && v > 15) this.rumble('kerb', 0.5 * p.fq, 70);          // flaque : l'eau tape sous le plancher
      /* manette seulement (un téléphone tremblerait à chaque virage) : les pneus frémissent quand ils arrivent à leur limite, la pédale quand l'ABS travaille */
      if (!Input.state.touch && v > 12 && p.surface < 1 && !Track.dirt) { const q = Math.max(clamp(((p.tx || 0) - 0.8) / 0.8, 0, 1) * 0.45, p.brk > 0.9 && !p.absOff ? 0.16 : 0); if (q > 0.06) this.rumble('kerb', q, 50); }
      if (p.gear && lastGear && p.gear !== lastGear) this.rumble('gear', 0.5, 35);
      else if (p.manual && p.rpm >= 1.02 && p.thr > 0.5) this.rumble('gear', 0.3, 30);
      lastGear = p.gear || 0;
    } else lastGear = 0;
    if (this.flagBanner && this.flagBanner !== lastBanner) { lastBanner = this.flagBanner; if (R.state !== 'menu') this.rumble('alert', 0.8, 220); }
    layT -= dt; if (layT <= 0) { layT = 0.3; if (!Lay.editing && Lay.anyFree(this)) Lay.apply(this); }
  };
  /* options : station de radio et disposition */
  const ao = G.applyOptions;
  G.applyOptions = function () {
    const r = ao.apply(this, arguments), o = this.profile.opt;
    if (typeof Music !== 'undefined' && Music.station !== (o.station | 0)) Music.setStation(o.station | 0);
    if (this.root && this.root.meta) Lay.apply(this);
    return r;
  };
  /* radio musicale : titre en cours, touche N, toucher le cartouche pour changer de station */
  G.showNowPlay = function (inf) {
    const el = $('nowPlay'); if (!el || !inf) return;
    el.innerHTML = '<i>♫</i><b>' + T(inf.name === 'Mélange' ? 'OVALIA FM' : inf.name) + '</b><span>' + songQ(inf.title) + ' · ' + T(inf.tag || '') + '</span>';
    el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 5000);
  };
  G.raceMusic = function () { const o = this.profile.opt; return !!o.racemusic || (!!o.music && Fun.active()); };          // modes fun : la musique fait partie du jeu, sauf si tu l'as coupée partout
  G.musicLive = function () { const R = this.race; return this.raceMusic() && R && R.state !== 'menu' && R.state !== 'finished' && !this.overlayOpen() && !this.paused && !Replay.on.v; };
  G.nextStation = function () {
    const o = this.profile.opt; o.station = ((o.station | 0) + 1) % MUSIC_STATIONS.length; this.persist();
    const inf = Music.setStation(o.station); if (this.musicLive()) this.showNowPlay(inf); else this.toast(T('Radio : {s}', { s: T(MUSIC_STATIONS[o.station].name) }), 1600);
    if (this.settingsOpen) this.renderSettings();
  };
  Music.onSong = (inf) => { if (G.musicLive()) G.showNowPlay(inf); };
  { const np = document.createElement('div'); np.id = 'nowPlay'; np.setAttribute('role', 'button'); document.body.appendChild(np);
    np.addEventListener('pointerdown', (e) => { if (Lay.editing) return; e.preventDefault(); e.stopPropagation(); G.nextStation(); }); }
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyN' || e.repeat || Lay.editing || Input.actionOf(e.code)) return;
    if (G.race && G.race.state !== 'menu' && !G.overlayOpen() && G.raceMusic()) { e.preventDefault(); G.nextStation(); }
  });
  /* télémétrie : bouton sur l'écran d'arrivée */
  { const bt = document.createElement('div'); bt.className = 'btn alt'; bt.id = 'btnTelem'; bt.setAttribute('role', 'button'); bt.textContent = T('TÉLÉMÉTRIE');
    const row = document.querySelector('#results .btns'); if (row) row.insertBefore(bt, $('btnGarage'));
    bt.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Telem.show(G); }); }
  const rl = G.relang; if (rl) G.relang = function () { const r = rl.apply(this, arguments); const b = $('btnTelem'); if (b) b.textContent = T('TÉLÉMÉTRIE'); return r; };

  /* réglages : vibrations par type, station, rotation du volant tactile, glissière ; lignes « Disposition » */
  const at = (key, ...items) => { const i = SETTINGS.findIndex((s) => s.key === key); SETTINGS.splice(i < 0 ? SETTINGS.length : i + 1, 0, ...items); };
  const VL = ['Coupées', 'Faibles', 'Normales', 'Fortes'];
  at('vib', { key: 'vibHit', g: 'ctrl', label: 'Vibrations : chocs', hint: 'Contacts, accidents, murs', opts: VL }, { key: 'vibKerb', g: 'ctrl', label: 'Vibrations : vibreurs et bas-côtés', opts: VL },
    { key: 'vibLand', g: 'ctrl', label: 'Vibrations : sauts', hint: 'Réception après un saut', opts: VL }, { key: 'vibGear', g: 'ctrl', label: 'Vibrations : rapports et rupteur', hint: 'Petit à-coup à chaque rapport ; rupteur en boîte manuelle', opts: VL },
    { key: 'vibAlert', g: 'ctrl', label: 'Vibrations : drapeaux et alertes', opts: VL });
  at('racemusic', { key: 'station', g: 'gfx', label: 'Station de radio', hint: 'Musique générée dans le jeu · Mélange change de style à chaque morceau · touche N (ou toucher le titre) en course', opts: MUSIC_STATIONS.map((s) => s.name) });
  at('scheme', { key: 'wheelang', g: 'ctrl', only: 'touch', dep: (o) => o.scheme === 0 || o.scheme === 2, label: 'Rotation du volant tactile', hint: 'Angle à tourner (ou distance à glisser) pour braquer à fond. 100° ≈ sensibilité clavier 100 % ; 70° plus vif, 150° plus doux', opts: ['70°', '100°', '150°'] });
  { const S = SETTINGS.find((s) => s.key === 'scheme'); S.opts = ['Volant', 'Flèches', 'Glissière']; S.hint = 'Volant : fais tourner ton doigt · Flèches : deux gros boutons · Glissière : fais glisser ton doigt vers la gauche ou la droite'; }
  { const S = SETTINGS.find((s) => s.key === 'vib'); S.hint = 'Interrupteur général (téléphone ou manette, si l\'appareil le permet) ; intensité par type juste en dessous'; }
  { const S = SETTINGS.find((s) => s.key === 'music'); S.hint = 'Musique générée dans le jeu, dans les menus (même station que la radio)'; }
  const row = (t, s, chips) => '<div class="srow"><div class="sl"><b>' + T(t) + '</b><small>' + T(s) + '</small></div><div class="chips">' + chips + '</div></div>';
  const chip = (a, t, on) => '<div class="chip' + (on ? ' on' : '') + '" data-sa="' + a + '" role="button">' + T(t) + '</div>';
  const rs = G.renderSettings;
  G.renderSettings = function () {
    rs.apply(this, arguments);
    const rows = $('setRows'), L = Lay.data(this);
    if (this.setGroup === 'hud') rows.insertAdjacentHTML('afterbegin', row('Disposition de l\'affichage', 'Préréglages, ou déplace, masque et agrandis chaque élément du HUD', HUD_PRESETS.map((p) => chip('hudp:' + p.id, p.name, L.hud.p === p.id)).join('') + (L.hud.p === 'custom' ? chip('hudp:custom', 'Personnalisé', true) : '') + chip('hudedit', 'Modifier ▸', false)));
    if (this.setGroup === 'ctrl' && Input.state.touch) { const n = Object.keys(L.touch.pos).length; rows.firstElementChild.insertAdjacentHTML('afterend', row('Disposition des commandes tactiles', n ? 'Disposition personnalisée' : 'Déplace et agrandis le volant, les pédales et les boutons', chip('touchedit', 'Modifier ▸', false) + (n || Object.keys(L.touch.sz).length ? chip('touchreset', 'Par défaut', false) : ''))); }
  };
  const sa = G.settingsAct;
  G.settingsAct = function (a, el) {
    if (a.startsWith('hudp:')) { if (a !== 'hudp:custom') Lay.preset(this, a.slice(5)); this.renderSettings(); return; }
    if (a === 'hudedit') return Lay.open(this, 'hud');
    if (a === 'touchedit') return Lay.open(this, 'touch');
    if (a === 'touchreset') { const L = Lay.data(this).touch; L.pos = {}; L.sz = {}; this.persist(); Lay.apply(this); this.renderSettings(); return; }
    return sa.apply(this, arguments);
  };
}

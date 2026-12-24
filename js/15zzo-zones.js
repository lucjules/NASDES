/* ===================== zones tactiles libres =====================
   Réglage « Direction tactile : Zones libres ». L'écran est découpé en zones que l'on dessine soi-même : position, taille, et ce que fait
   chaque zone (tourner, accélérer, freiner, les deux à la fois, direction glissée, stands, rapports, caméra, pause, flashback…).
   Exemple : une bande de 2 cm à gauche pour tourner à gauche, une à droite pour tourner à droite, le milieu pour freiner.
   Un doigt qui glisse d'une zone à l'autre change d'action en route. Sans zone d'accélération, la voiture accélère toute seule.
   Les zones sont gardées avec la disposition des commandes (meta.lay.tz), en fractions de l'écran. */
const TZ_ACTIONS = [
  { id: 'left', name: 'Tourner à gauche', sh: '◀' }, { id: 'right', name: 'Tourner à droite', sh: '▶' },
  { id: 'gas', name: 'Accélérer', sh: 'GAZ' }, { id: 'brake', name: 'Freiner', sh: 'FREIN' },
  { id: 'gasL', name: 'Gaz et gauche', sh: 'GAZ ◀' }, { id: 'gasR', name: 'Gaz et droite', sh: 'GAZ ▶' },
  { id: 'brakeL', name: 'Frein et gauche', sh: 'FREIN ◀' }, { id: 'brakeR', name: 'Frein et droite', sh: 'FREIN ▶' },
  { id: 'slide', name: 'Direction glissée', sh: '◀ ▶' },
  { id: 'pit', name: 'Stands', sh: 'STANDS', once: 'pit' }, { id: 'gearUp', name: 'Rapport +', sh: '+', once: 'gearUp' }, { id: 'gearDown', name: 'Rapport −', sh: '−', once: 'gearDown' },
  { id: 'cam', name: 'Caméra', sh: 'CAM', once: 'camera' }, { id: 'pause', name: 'Pause', sh: 'II', once: 'pause' }, { id: 'flash', name: 'Flashback', sh: '⟲', once: 'flashback' },
  { id: 'mirror', name: 'Rétroviseur', sh: 'RÉTRO', once: 'mirror' }, { id: 'reset', name: 'Replacer', sh: 'REPLACER', once: 'reset' }
];
const TZ_PRESETS = [
  { id: 'bands', name: 'Gauche · Frein · Droite', z: [[0, 0.28, 0.24, 0.72, 'left'], [0.24, 0.45, 0.52, 0.55, 'brake'], [0.76, 0.28, 0.24, 0.72, 'right'], [0.42, 0.28, 0.16, 0.15, 'pit']] },
  { id: 'pedals', name: 'Direction à gauche, pédales à droite', z: [[0, 0.4, 0.2, 0.6, 'left'], [0.2, 0.4, 0.2, 0.6, 'right'], [0.6, 0.4, 0.2, 0.6, 'brake'], [0.8, 0.4, 0.2, 0.6, 'gas'], [0.86, 0.24, 0.14, 0.14, 'pit']] },
  { id: 'halves', name: 'Deux moitiés (gaz et direction)', z: [[0, 0.3, 0.5, 0.7, 'gasL'], [0.5, 0.3, 0.5, 0.7, 'gasR'], [0.4, 0.3, 0.2, 0.18, 'brake']] },
  { id: 'slide', name: 'Glissière et pédales', z: [[0, 0.45, 0.55, 0.55, 'slide'], [0.66, 0.45, 0.17, 0.55, 'brake'], [0.83, 0.45, 0.17, 0.55, 'gas'], [0.83, 0.28, 0.17, 0.15, 'pit']] }
];
const PX_CM = 96 / 2.54;          // pixel CSS de référence : 1/96 de pouce (approximatif selon l'écran)
const tzSan = (a) => {
  if (!Array.isArray(a)) return [];
  const n = (v) => typeof v === 'number' && isFinite(v), out = [];
  for (const z of a.slice(0, 16)) {
    if (!z || !n(z.x) || !n(z.y) || !n(z.w) || !n(z.h) || !TZ_ACTIONS.some((k) => k.id === z.a)) continue;
    const w = clamp(z.w, 0.04, 1), h = clamp(z.h, 0.04, 1);
    out.push({ x: clamp(z.x, 0, 1 - w), y: clamp(z.y, 0, 1 - h), w, h, a: z.a });
  }
  return out;
};
{ const ls = laySan; laySan = function (d) { const o = ls(d); if (d && Array.isArray(d.tz)) o.tz = tzSan(d.tz); return o; }; }          // sauvegarde : avec la disposition des commandes (12-save.js) ; rien d'ajouté à celles qui n'ont pas de zones

const TZones = (() => {
  const G = Game, IN = Input, Z = IN.zone, act = (id) => TZ_ACTIONS.find((k) => k.id === id) || TZ_ACTIONS[0];
  let layer = null, ed = null, sel = -1, drag = null, work = null, mini = false;
  const ptr = new Map();          // doigt → zone
  const list = () => { const L = Lay.data(G); return Array.isArray(L.tz) ? L.tz : []; };          // lecture seule : la sauvegarde ne reçoit des zones qu'au premier usage
  const on = () => !!(G.profile && G.profile.opt.scheme === 3);
  /* ---------- en course ---------- */
  function mount() {
    if (layer) return;
    layer = document.createElement('div'); layer.id = 'tzLayer';
    const t = $('touch'); t.insertBefore(layer, t.firstChild);
    layer.addEventListener('pointerdown', (e) => { if (!on()) return; e.preventDefault(); IN.setTouch(true); try { layer.setPointerCapture(e.pointerId); } catch (_) {} move(e, true); });
    layer.addEventListener('pointermove', (e) => { if (ptr.has(e.pointerId)) move(e, false); });
    const end = (e) => { if (ptr.delete(e.pointerId)) sync(); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => layer.addEventListener(n, end));
    window.addEventListener('blur', () => { ptr.clear(); sync(); });
  }
  const zoneAt = (x, y, zs) => { const W = innerWidth, H = innerHeight; for (let i = zs.length - 1; i >= 0; i--) { const z = zs[i]; if (x >= z.x * W && x <= (z.x + z.w) * W && y >= z.y * H && y <= (z.y + z.h) * H) return i; } return -1; };
  function move(e, down) {
    const zs = list(), i = zoneAt(e.clientX, e.clientY, zs), prev = ptr.has(e.pointerId) ? ptr.get(e.pointerId).i : -2;
    ptr.set(e.pointerId, { i, x: e.clientX });
    if (i >= 0 && (down || i !== prev)) { const A = act(zs[i].a); if (A.once) IN.act(A.once); }          // bouton : au moment où le doigt arrive dessus
    sync();
  }
  /* état des actions tenues : la somme de tous les doigts */
  function sync() {
    const zs = list(); Z.l = Z.r = Z.g = Z.b = false; Z.steer = null;
    for (const [, p] of ptr) {
      const z = zs[p.i]; if (!z) continue; const a = z.a;
      if (a === 'left' || a === 'gasL' || a === 'brakeL') Z.l = true;
      if (a === 'right' || a === 'gasR' || a === 'brakeR') Z.r = true;
      if (a === 'gas' || a === 'gasL' || a === 'gasR') Z.g = true;
      if (a === 'brake' || a === 'brakeL' || a === 'brakeR') Z.b = true;
      if (a === 'slide') { const cx = (z.x + z.w / 2) * innerWidth, hw = z.w * innerWidth / 2; Z.steer = clamp((cx - p.x) / (hw * 0.85), -1, 1); }
    }
    if (layer) for (const el of layer.children) el.classList.toggle('on', [...ptr.values()].some((p) => p.i === +el.dataset.i));
  }
  function render() {
    mount();
    const use = on(); Z.on = use; document.body.classList.toggle('tzones', use);
    if (!use) { layer.innerHTML = ''; ptr.clear(); sync(); return; }
    const zs = list(); if (!zs.length) apply('bands', true);
    Z.auto = !list().some((z) => /^gas/.test(z.a));
    const op = [0.05, 0.1, 0.18][G.profile.opt.topac == null ? 1 : G.profile.opt.topac];
    layer.style.setProperty('--tzA', op);
    layer.innerHTML = list().map((z, i) => '<div class="tz tz-' + z.a + '" data-i="' + i + '" style="left:' + (z.x * 100).toFixed(2) + '%;top:' + (z.y * 100).toFixed(2) + '%;width:' + (z.w * 100).toFixed(2) + '%;height:' + (z.h * 100).toFixed(2) + '%"><b>' + T(act(z.a).sh) + '</b></div>').join('');
  }
  function apply(id, quiet) {
    const P = TZ_PRESETS.find((p) => p.id === id); if (!P) return;
    const L = Lay.data(G); L.tz = P.z.map(([x, y, w, h, a]) => ({ x, y, w, h, a }));
    if (!quiet) G.persist();
  }
  /* ---------- éditeur ---------- */
  function open() {
    mount(); if (!list().length) apply('bands', true);
    work = list().map((z) => Object.assign({}, z)); sel = work.length ? 0 : -1;
    if (!ed) {
      ed = document.createElement('div'); ed.id = 'tzEd'; ed.setAttribute('role', 'dialog'); document.body.appendChild(ed);
      ed.addEventListener('pointerdown', down); ed.addEventListener('pointermove', dragMove);
      ['pointerup', 'pointercancel'].forEach((n) => ed.addEventListener(n, () => { if (drag) { drag = null; ed.classList.remove('drag'); draw(); } }));
    }
    ed.classList.add('on'); document.body.classList.add('tzediting'); draw();
  }
  function close(save) {
    if (!ed) return; ed.classList.remove('on'); document.body.classList.remove('tzediting'); drag = null;
    if (save) { Lay.data(G).tz = tzSan(work); if (G.profile.opt.scheme !== 3) G.setOpt('scheme', 3); else G.persist(); }
    render(); if (G.settingsOpen) G.renderSettings();
  }
  const cm = (f, W) => (f * W / PX_CM).toFixed(1).replace('.', I18N.lang === 'en' ? '.' : ',');
  function draw() {
    const W = innerWidth, H = innerHeight, z = work[sel];
    let h = '<div class="tzArea">' + work.map((q, i) => '<div class="tze tz-' + q.a + (i === sel ? ' sel' : '') + '" data-zi="' + i + '" style="left:' + (q.x * 100).toFixed(2) + '%;top:' + (q.y * 100).toFixed(2) + '%;width:' + (q.w * 100).toFixed(2) + '%;height:' + (q.h * 100).toFixed(2) + '%"><b>' + T(act(q.a).name) + '</b><small>' + cm(q.w, W) + ' × ' + cm(q.h, H) + ' cm</small>' + (i === sel ? '<i class="tzh" data-zh="' + i + '"></i>' : '') + '</div>').join('') + '</div>';
    h += '<div class="tzBar"><div class="tzRow"><b>' + T('ZONES TACTILES') + '</b><span class="chip" data-t="add" role="button">' + T('+ Zone') + '</span>' + (z ? '<span class="chip" data-t="del" role="button">' + T('Supprimer') + '</span>' : '') +
      '<span class="chip" data-t="mini" role="button">' + (mini ? '▾' : '▴') + '</span><span class="chip" data-t="cancel" role="button">' + T('Annuler') + '</span><span class="chip on" data-t="ok" role="button">' + T('Terminé') + '</span></div>';
    if (mini) { ed.innerHTML = h + '</div>'; return; }          // barre réduite : la place pour les zones du haut de l'écran
    if (z) {
      h += '<div class="tzRow"><small>' + T('Cette zone') + '</small>' + TZ_ACTIONS.map((A) => '<span class="chip' + (A.id === z.a ? ' on' : '') + '" data-t="a:' + A.id + '" role="button">' + T(A.name) + '</span>').join('') + '</div>';
      h += '<div class="tzRow"><small>' + T('Largeur {w} cm', { w: cm(z.w, W) }) + '</small><span class="chip" data-t="w-" role="button">−</span><span class="chip" data-t="w+" role="button">+</span>' +
        '<small>' + T('Hauteur {h} cm', { h: cm(z.h, H) }) + '</small><span class="chip" data-t="h-" role="button">−</span><span class="chip" data-t="h+" role="button">+</span><span class="chip" data-t="full" role="button">' + T('Toute la hauteur') + '</span></div>';
    } else h += '<div class="tzRow"><small>' + T('Touche une zone pour la régler, fais-la glisser pour la déplacer, tire le coin pour la redimensionner.') + '</small></div>';
    h += '<div class="tzRow"><small>' + T('Modèles') + '</small>' + TZ_PRESETS.map((P) => '<span class="chip" data-t="p:' + P.id + '" role="button">' + T(P.name) + '</span>').join('') + '</div>';
    if (!work.some((q) => /^gas/.test(q.a))) h += '<div class="tzRow tzNote">' + T('Aucune zone pour accélérer : la voiture accélère toute seule (sauf au freinage).') + '</div>';
    ed.innerHTML = h + '</div>';
  }
  const STEP = () => 0.5 * PX_CM;          // pas de 0,5 cm
  function down(e) {
    const t = e.target.closest ? e.target.closest('[data-t],[data-zh],[data-zi]') : null; if (!t) { sel = -1; draw(); return; }
    e.preventDefault(); e.stopPropagation();
    const W = innerWidth, H = innerHeight;
    if (t.dataset.zh != null) { const i = +t.dataset.zh, z = work[i]; drag = { i, rs: true, x0: e.clientX, y0: e.clientY, w0: z.w, h0: z.h }; ed.classList.add('drag'); try { ed.setPointerCapture(e.pointerId); } catch (_) {} return; }
    if (t.dataset.zi != null) { const i = +t.dataset.zi, z = work[i]; if (sel !== i) { sel = i; draw(); } drag = { i, x0: e.clientX, y0: e.clientY, zx: z.x, zy: z.y }; ed.classList.add('drag'); try { ed.setPointerCapture(e.pointerId); } catch (_) {} return; }
    const a = t.dataset.t, z = work[sel];
    if (a === 'ok') return close(true);
    if (a === 'cancel') return close(false);
    if (a === 'mini') mini = !mini;
    else if (a === 'add') { if (work.length < 16) { work.push({ x: 0.38, y: 0.4, w: 0.24, h: 0.3, a: 'brake' }); sel = work.length - 1; } }
    else if (a === 'del' && z) { work.splice(sel, 1); sel = Math.min(sel, work.length - 1); }
    else if (a.startsWith('a:') && z) z.a = a.slice(2);
    else if (a.startsWith('p:')) { const P = TZ_PRESETS.find((p) => p.id === a.slice(2)); if (P) { work = P.z.map(([x, y, w, h, q]) => ({ x, y, w, h, a: q })); sel = 0; } }
    else if (z && (a === 'w-' || a === 'w+')) { z.w = clamp(z.w + (a === 'w+' ? 1 : -1) * STEP() / W, 0.04, 1); z.x = Math.min(z.x, 1 - z.w); }
    else if (z && (a === 'h-' || a === 'h+')) { z.h = clamp(z.h + (a === 'h+' ? 1 : -1) * STEP() / H, 0.04, 1); z.y = Math.min(z.y, 1 - z.h); }
    else if (z && a === 'full') { z.y = 0; z.h = 1; }
    draw();
  }
  function dragMove(e) {
    if (!drag) return; const z = work[drag.i]; if (!z) return; e.preventDefault();
    const W = innerWidth, H = innerHeight, snap = (v) => Math.round(v * 200) / 200, dx = (e.clientX - drag.x0) / W, dy = (e.clientY - drag.y0) / H;
    if (drag.rs) { z.w = clamp(snap(drag.w0 + dx), 0.04, 1 - z.x); z.h = clamp(snap(drag.h0 + dy), 0.04, 1 - z.y); }
    else { z.x = clamp(snap(drag.zx + dx), 0, 1 - z.w); z.y = clamp(snap(drag.zy + dy), 0, 1 - z.h); }
    const el = ed.querySelector('[data-zi="' + drag.i + '"]');
    if (el) { el.style.left = (z.x * 100) + '%'; el.style.top = (z.y * 100) + '%'; el.style.width = (z.w * 100) + '%'; el.style.height = (z.h * 100) + '%'; const s = el.querySelector('small'); if (s) s.textContent = cm(z.w, W) + ' × ' + cm(z.h, H) + ' cm'; }
  }
  return { render, open, close, apply, list, get editing() { return !!(ed && ed.classList.contains('on')); } };
})();

/* ---------- branchements ---------- */
{
  const G = Game;
  { const S = SETTINGS.find((s) => s.key === 'scheme'); S.opts = S.opts.concat(['Zones libres', 'Inclinaison']); S.maxFn = () => (Input.tiltOk() ? 4 : 3); S.hint = 'Volant : fais tourner ton doigt · Flèches : deux gros boutons · Glissière : fais glisser ton doigt · Zones libres : découpe l\'écran comme tu veux · Inclinaison : tourne le téléphone comme un volant'; }
  const ao = G.applyOptions; G.applyOptions = function () { const r = ao.apply(this, arguments); try { TZones.render(); } catch (e) { console.warn(e); } return r; };
  const rs = G.renderSettings; G.renderSettings = function () {
    rs.apply(this, arguments);
    if (this.setGroup !== 'ctrl' || this.setView === 'race' || !Input.state.touch) return;
    const rows = $('setRows'); if (!rows || !rows.firstElementChild) return;
    const n = TZones.list().length, on = this.profile.opt.scheme === 3;
    rows.firstElementChild.insertAdjacentHTML('afterend', '<div class="srow"><div class="sl"><b>' + T('Zones tactiles libres') + '</b><small>' + T(on ? 'Actives : {n} zones' : 'Découpe l\'écran en zones : chacune tourne, accélère, freine, change de rapport…', { n }) + '</small></div><div class="chips"><div class="chip" data-sa="tzedit" role="button">' + T('Modifier ▸') + '</div>' + (on ? '' : '<div class="chip" data-sa="tzuse" role="button">' + T('Utiliser') + '</div>') + '</div></div>');
  };
  const sa = G.settingsAct; G.settingsAct = function (a) {
    if (a === 'tzedit') return TZones.open();
    if (a === 'tzuse') { this.setOpt('scheme', 3); this.renderSettings(); return; }
    return sa.apply(this, arguments);
  };
  addEventListener('resize', () => { if (TZones.editing) TZones.open(); });
}

/* ---------- traductions ---------- */
if (typeof I18N !== 'undefined' && I18N.en) Object.assign(I18N.en, {
  'Tourner à gauche': 'Steer left', 'Tourner à droite': 'Steer right', 'Accélérer': 'Accelerate', 'Freiner': 'Brake', 'Gaz et gauche': 'Throttle + left', 'Gaz et droite': 'Throttle + right',
  'Frein et gauche': 'Brake + left', 'Frein et droite': 'Brake + right', 'Direction glissée': 'Slide steering', 'Rapport +': 'Gear up', 'Rapport −': 'Gear down', 'Rétroviseur': 'Mirror', 'Replacer': 'Reset car',
  'GAZ ◀': 'GAS ◀', 'GAZ ▶': 'GAS ▶', 'FREIN ◀': 'BRAKE ◀', 'FREIN ▶': 'BRAKE ▶', 'RÉTRO': 'MIRROR', 'REPLACER': 'RESET',
  'Gauche · Frein · Droite': 'Left · Brake · Right', 'Direction à gauche, pédales à droite': 'Steering left, pedals right', 'Deux moitiés (gaz et direction)': 'Two halves (throttle and steering)', 'Glissière et pédales': 'Slider and pedals',
  'Zones libres': 'Free zones', 'Stands': 'Pit', 'Caméra': 'Camera', 'Pause': 'Pause', 'CAM': 'CAM',
  'Volant : fais tourner ton doigt · Flèches : deux gros boutons · Glissière : fais glisser ton doigt · Zones libres : découpe l\'écran comme tu veux · Inclinaison : tourne le téléphone comme un volant': 'Wheel: turn your finger · Arrows: two big buttons · Slider: slide your finger · Free zones: split the screen the way you like · Tilt: turn the phone like a steering wheel', 'ZONES TACTILES': 'TOUCH ZONES', '+ Zone': '+ Zone', 'Supprimer': 'Delete', 'Annuler': 'Cancel', 'Terminé': 'Done', 'Cette zone': 'This zone',
  'Largeur {w} cm': 'Width {w} cm', 'Hauteur {h} cm': 'Height {h} cm', 'Toute la hauteur': 'Full height', 'Modèles': 'Templates',
  'Touche une zone pour la régler, fais-la glisser pour la déplacer, tire le coin pour la redimensionner.': 'Tap a zone to set it up, drag it to move it, pull its corner to resize it.',
  'Aucune zone pour accélérer : la voiture accélère toute seule (sauf au freinage).': 'No zone to accelerate: the car accelerates by itself (except when braking).',
  'Zones tactiles libres': 'Free touch zones', 'Actives : {n} zones': 'Active: {n} zones', 'Utiliser': 'Use',
  'Découpe l\'écran en zones : chacune tourne, accélère, freine, change de rapport…': 'Split the screen into zones: each one steers, accelerates, brakes, shifts gear…'
});

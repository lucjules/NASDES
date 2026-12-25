/* ===================== schéma de la voiture (façon F1 25) =====================
   Vue de dessus de la voiture du joueur : chaque pièce prend la couleur de son état (05o-pieces.js), les pneus celle de leur usure.
   Le moteur, la boîte et les radiateurs sont dessinés là où ils sont vraiment sur ce véhicule (avant, arrière, à côté du pilote).
   Réglage « Schéma de la voiture » : Non, Après un choc (quelques secondes après chaque choc, et tant qu'une pièce est très abîmée), Toujours. */
const CarMap = (() => {
  const G = Game, W = 60, H = 120;
  let el = null, svg = null, lab = null, key = '', parts = {}, tyres = [], prev = null, lastHit = -99, tT = 0, blink = {}, said = {};
  const MONO = new Set(['f1', 'fr', 'fs', 'fe', 'indy']), OPEN = new Set(['sprint', 'midget', 'mod', 'kart', 'mower']);
  const r = (x, y, w, h, rx, attr) => '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + (rx || 1.5) + '" ' + (attr || '') + '/>';
  const P = (k, x, y, w, h, rx) => r(x, y, w, h, rx, 'data-p="' + k + '"');
  /* dessin propre à la silhouette : monoplace, roues apparentes (kart, sprint…), voiture fermée */
  function build(car) {
    const L = Pieces.layout(car), hl = car.hl || 2.4, hw = car.hw || 0.98, kd = car.kind || 'stock';
    const X = (x) => clamp(30 - x / hw * 17, 10, 50), Y = (z) => clamp(60 - z / hl * 52, 12, 108);
    const at = (k, w, h) => L[k].map((p) => P(k, X(p[0]) - w / 2, Y(p[1]) - h / 2, w, h, 2)).join('');
    let s = '', ty;
    if (MONO.has(kd)) {
      ty = [[3, 14, 10, 18], [47, 14, 10, 18], [2, 82, 12, 22], [46, 82, 12, 22]];
      s += P('floor', 16, 36, 28, 58, 5) + P('sFL', 13, 21, 15, 3, 1) + P('sFR', 32, 21, 15, 3, 1) + P('sRL', 14, 91, 13, 3, 1) + P('sRR', 33, 91, 13, 3, 1);
      s += P('fw', 5, 3, 50, 6, 2) + P('fw', 27, 8, 6, 22, 3) + P('sideL', 12, 46, 9, 28, 4) + P('sideR', 39, 46, 9, 28, 4);
      s += r(25, 30, 10, 20, 4, 'class="cm-cab"') + at('cool', 4, 12) + at('eng', 12, 16) + at('gbx', 8, 10) + P('rw', 9, 106, 42, 8, 2);
    } else if (OPEN.has(kd)) {
      ty = [[3, 16, 11, 20], [46, 16, 11, 20], [2, 80, 13, 24], [45, 80, 13, 24]];
      s += P('floor', 19, 12, 22, 92, 6) + P('sFL', 14, 24, 8, 3, 1) + P('sFR', 38, 24, 8, 3, 1) + P('sRL', 15, 90, 7, 3, 1) + P('sRR', 38, 90, 7, 3, 1);
      s += P('fw', 17, 3, 26, 8, 3) + P('sideL', 14, 44, 6, 32, 3) + P('sideR', 40, 44, 6, 32, 3);
      s += r(24, 46, 12, 18, 4, 'class="cm-cab"') + at('cool', 5, 8) + at('eng', 11, 13) + at('gbx', 7, 8) + P('rw', 13, 106, 34, 8, 2);
    } else {
      ty = [[3, 17, 9, 20], [48, 17, 9, 20], [3, 82, 9, 20], [48, 82, 9, 20]];
      s += r(9, 6, 42, 108, 11, 'class="cm-shell"') + P('floor', 14, 16, 32, 88, 6) + P('sFL', 11, 25, 7, 3, 1) + P('sFR', 42, 25, 7, 3, 1) + P('sRL', 11, 90, 7, 3, 1) + P('sRR', 42, 90, 7, 3, 1);
      s += P('fw', 10, 3, 40, 9, 5) + P('sideL', 7, 30, 6, 60, 3) + P('sideR', 47, 30, 6, 60, 3);
      s += r(17, 44, 26, 32, 5, 'class="cm-cab"') + at('eng', 16, 14) + at('cool', 22, 3) + at('gbx', 8, 12) + P('rw', 10, 108, 40, 9, 5);
    }
    s += ty.map((t, i) => r(t[0], t[1], t[2], t[3], 3, 'data-t="' + i + '"')).join('');
    return s;
  }
  function mount() {
    if (el) return;
    el = document.createElement('div'); el.id = 'carMap'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '"></svg><span></span>';
    const ref = document.getElementById('tyres'); (ref && ref.parentNode ? ref.parentNode : document.body).insertBefore(el, ref ? ref.nextSibling : null);
    svg = el.firstChild; lab = el.lastChild;
    draw({ kind: 'stock', hl: 2.4, hw: 0.98, wb: 2.7 });          // dessin d'exemple : l'éditeur de disposition le montre avant la première course
  }
  function draw(car) {
    const k = (car.kind || 'stock') + ':' + (car.hl || 0).toFixed(2);
    if (k === key) return; key = k;
    svg.innerHTML = build(car); parts = {}; tyres = [];
    for (const n of svg.querySelectorAll('[data-p]')) (parts[n.dataset.p] = parts[n.dataset.p] || []).push(n);
    for (const n of svg.querySelectorAll('[data-t]')) tyres[+n.dataset.t] = n;
  }
  const ORANGE = ['#ff8a2a', '#f2a03d', '#ff8a2a'];
  function col(v) { const m = UIC.m; return v < 10 ? UIC.good() : v < 40 ? UIC.warn() : v < 70 ? ORANGE[m] : UIC.bad(); }
  /* pièce arrachée : grise, en pointillés */
  const lostOf = (car, k) => (k === 'fw' && (car.lost & 4)) || (k === 'rw' && (car.lost & 2));
  function reset() { prev = null; lastHit = -99; blink = {}; said = {}; }
  function radio(car, k, v) {          // l'ingénieur prévient une fois par pièce, quand elle passe la moitié
    if (said[k] || v < 50 || car.out || typeof Chatter === 'undefined' || !Chatter.radio) return;
    const key = k === 'eng' ? 'pEng' : k === 'cool' ? 'pCool' : k === 'gbx' ? 'pGbx' : k === 'fw' || k === 'rw' ? 'pWing' : /^s[FR][LR]$/.test(k) ? 'pSusp' : null;
    if (!key) { said[k] = 1; return; }
    if (Chatter.radio(key, { p: T(pieceName(car, k)) }, 2, { ttl: 6 })) said[k] = 1;          // refusé (message trop rapproché) : on réessaie au passage suivant
  }
  function update(dt) {
    if (!el) mount();
    const p = G.player, o = G.profile && G.profile.opt, R = G.race;
    const mode = o ? o.carmap | 0 : 0;
    if (!p || !mode || !R || R.state === 'menu' || !p.pz) { el.classList.remove('on'); return; }
    if ((tT += dt) < 0.12) return; tT = 0;
    draw(p);
    const Z = p.pz, now = G.time;
    if (!prev) prev = Object.assign({}, Z);
    let worstK = '', worst = 0;
    for (const k of PIECES) {
      const v = Z[k];
      if (v > prev[k] + 1.5) { lastHit = now; blink[k] = now + 1.2; }
      radio(p, k, v);
      prev[k] = v;
      if (v > worst) { worst = v; worstK = k; }
      const ns = parts[k]; if (!ns) continue;
      const lost = lostOf(p, k), c = lost ? 'rgba(60,66,80,.55)' : col(v), cls = (lost ? 'lost' : '') + (blink[k] > now ? ' hit' : '');
      for (const n of ns) { if (n._c !== c) { n._c = c; n.setAttribute('fill', c); } if (n._k !== cls) { n._k = cls; n.setAttribute('class', cls); } }
    }
    const tw = HudX.tyres(p), fw = p._flatW;
    for (let i = 0; i < 4; i++) {
      const n = tyres[i]; if (!n) continue;
      const flat = p.flat && fw ? (i < 2) === (fw.z > 0) && (i % 2 === 0) === (fw.x > 0) : false;
      const c = flat ? UIC.bad() : UIC.lvl(tw[i] ? tw[i][1] : p.tire, 0.45, 0.75);
      if (n._c !== c) { n._c = c; n.style.stroke = c; }
      const cls = flat ? 'flat' : ''; if (n._k !== cls) { n._k = cls; n.setAttribute('class', cls); }
    }
    const lostAny = (p.lost & 6) !== 0;
    const show = mode === 2 || now - lastHit < 7 || worst >= 60 || lostAny || p.flat;
    el.classList.toggle('on', show);
    el.classList.toggle('withTy', !!o.tyres && !el.classList.contains('lfree'));
    const t = worst >= 25 ? T(pieceName(p, worstK)).toUpperCase() + ' ' + Math.round(worst) + ' %' : '';
    if (lab._t !== t) { lab._t = t; lab.textContent = t; }
  }
  return { mount, update, reset, build, get el() { return el; } };
})();

/* ---------- branchements ---------- */
{
  const hu = HudX.update; HudX.update = function (G, dt) { const r = hu.apply(this, arguments); try { CarMap.update(dt); } catch (e) { if (!CarMap._err) { CarMap._err = 1; console.warn(e); } } return r; };
  const sr = Game.startRace; if (sr) Game.startRace = function () { CarMap.reset(); return sr.apply(this, arguments); };
  if (typeof Chatter !== 'undefined' && Chatter.RADIO) Object.assign(Chatter.RADIO, {
    pEng: ['Le moteur a pris un coup : il perd de la puissance. Ménage-le.'], pCool: ['Radiateur touché : la température va monter, sors de l\'aspiration.'],
    pGbx: ['La boîte de vitesses a souffert : les reprises seront moins bonnes.'], pWing: ['{p} abîmé : on peut le changer au prochain arrêt.'],
    pSusp: ['{p} touchée : la voiture va tirer d\'un côté.']
  });
  CarMap.mount();
}

/* ---------- traductions ---------- */
if (typeof I18N !== 'undefined' && I18N.en) Object.assign(I18N.en, {
  'Schéma de la voiture': 'Car diagram',
  'Les pièces abîmées en couleur (vert intact, jaune, orange, rouge), avec l\'usure des pneus': 'Damaged parts in colour (green intact, yellow, orange, red), with tyre wear',
  'Après un choc': 'After a hit',
  'Toujours': 'Always',
  'Le moteur a pris un coup : il perd de la puissance. Ménage-le.': 'The engine took a hit: it\'s losing power. Look after it.',
  'Radiateur touché : la température va monter, sors de l\'aspiration.': 'Radiator damaged: temperatures will rise, stay out of the slipstream.',
  'La boîte de vitesses a souffert : les reprises seront moins bonnes.': 'The gearbox is damaged: acceleration will suffer.',
  '{p} abîmé : on peut le changer au prochain arrêt.': '{p} damaged: we can change it at the next stop.',
  '{p} touchée : la voiture va tirer d\'un côté.': '{p} damaged: the car will pull to one side.'
});

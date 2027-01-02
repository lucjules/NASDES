/* ===================== schéma de la voiture (façon F1 25) =====================
   Vue de dessus de la voiture du joueur : chaque pièce prend la couleur de son état (05o-pieces.js), les pneus celle de leur usure.
   La silhouette n'est pas dessinée à la main : c'est la vraie voiture 3D, vue de dessus une fois par course. Monoplace, poids lourd, kart, camion
   monstre, chaque modèle et chaque époque ont donc la leur (avant : trois dessins pour vingt-cinq catégories). Les pièces sont découpées dedans, d'après
   les ailerons et les roues de cette voiture ; le moteur, la boîte et les radiateurs sont là où ils sont vraiment.
   Réglage « Schéma de la voiture » : Non, Après un choc (quelques secondes après chaque choc, et tant qu'une pièce est très abîmée), Toujours. */
const CarMap = (() => {
  const G = Game, H = 240;          // hauteur du dessin, en pixels
  let el = null, cv = null, lab = null, prev = null, lastHit = -99, tT = 0, blink = {}, said = {}, scene = null, cam = null;
  const shapes = new WeakMap(), SIDE = ['FL', 'FR', 'RL', 'RR'];
  /* la voiture vue de dessus : couverture et ombres de chaque pixel (avant en haut, gauche à gauche) ; null si la carte graphique ne rend rien */
  function photo(car, M) {
    const R = G.renderer; if (!R || GLGuard.lost || !car.group) return null;
    if (!scene) { scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xffffff, 0x555a66, 1.1 * LUX)); const d = new THREE.DirectionalLight(0xffffff, 0.9 * LUX); d.position.set(3, 9, 4); scene.add(d); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40); }
    const g = Thumb.bare(car), rt = new THREE.WebGLRenderTarget(M.w, H, { colorSpace: THREE.SRGBColorSpace }), buf = new Uint8Array(M.w * H * 4);
    scene.add(g); g.updateMatrixWorld(true);
    cam.left = -M.w / 2 / M.k; cam.right = -cam.left; cam.top = H / 2 / M.k; cam.bottom = -cam.top; cam.position.set(0, 20, M.z0); cam.up.set(0, 0, 1); cam.lookAt(0, 0, M.z0); cam.updateProjectionMatrix();
    const c0 = R.getClearColor(new THREE.Color()), a0 = R.getClearAlpha(), sh = R.shadowMap.enabled;
    try { R.shadowMap.enabled = false; R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, M.w, H, buf); } finally { R.setRenderTarget(null); R.setClearColor(c0, a0); R.shadowMap.enabled = sh; scene.remove(g); rt.dispose(); }
    let n = 0; const A = new Uint8Array(M.w * H), S = new Float32Array(M.w * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < M.w; x++) { const i = ((H - 1 - y) * M.w + x) * 4, o = y * M.w + x; A[o] = buf[i + 3]; if (A[o] > 60) n++; S[o] = 0.62 + 0.5 * (0.3 * buf[i] + 0.6 * buf[i + 1] + 0.1 * buf[i + 2]) / 255; }
    return n > M.w * H * 0.05 ? { A, S } : null;
  }
  /* découpe : à quelle pièce appartient chaque pixel de la silhouette */
  function shape(car) {
    const id = car.geo || car; let F = shapes.get(id); if (F) return F;
    const hl = car.hl || 2.4, hw = car.hw || 0.98, wb = (car.wb || 2.7) / 2, box = (k) => (car.geo ? Pieces.partBox(car, PART[k]) : null), wing = box('wing'), nose = box('splitter');
    const W4 = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => (car.wheels || []).find((w) => Math.sign(w.x) === sx && Math.sign(w.z) === sz) || { x: sx * hw, xi: sx * (hw - 0.3), y: 0.33, z: sz * wb }).map((w) => ({ x: (w.x + w.xi) / 2, y: w.y, z: w.z, r: Math.abs(w.x - w.xi) / 2 }));          // x : flanc extérieur du pneu, xi : flanc intérieur
    const zf = Math.max(hl, nose ? nose.cz + nose.sz / 2 : 0, W4[0].z + W4[0].y), zr = Math.min(-hl, wing ? wing.cz - wing.sz / 2 : 0, W4[2].z - W4[2].y), hx = Math.max(hw, ...W4.map((w) => Math.abs(w.x) + w.r), nose ? nose.sx / 2 : 0, wing ? Math.abs(wing.cx) + wing.sx / 2 : 0);
    const k = Math.min((H - 12) / (zf - zr), 150 / (2 * hx)), M = { k, z0: (zf + zr) / 2, w: Math.ceil(2 * hx * k) + 12 };
    const X = (x) => M.w / 2 - x * k, Y = (z) => H / 2 - (z - M.z0) * k;
    let P = null; try { P = photo(car, M); } catch (e) { console.warn(e); }
    if (!P) { P = { A: new Uint8Array(M.w * H), S: new Float32Array(M.w * H).fill(0.95) }; for (let y = 0; y < H; y++) for (let x = 0; x < M.w; x++) { const z = (H / 2 - y) / k + M.z0, q = Math.abs(M.w / 2 - x) / k; if (q < hw * 0.92 && Math.abs(z) < hl) P.A[y * M.w + x] = 255; } }
    const zw = (b, z) => b && Math.abs(z - b.cz) < b.sz / 2 + 0.03, zone = new Uint8Array(M.w * H), N = (p) => PIECES.indexOf(p) + 1;
    const noseZ = nose ? nose.cz - nose.sz / 2 : hl - 0.16 * hl, tailZ = -hl + 0.14 * hl;
    for (let y = 0; y < H; y++) for (let x = 0; x < M.w; x++) {
      const o = y * M.w + x; if (P.A[o] < 60) continue;
      const cx = (M.w / 2 - x) / k, z = (H / 2 - y) / k + M.z0; let p = 'floor';
      if (zw(wing, z) && Math.abs(cx - wing.cx) < wing.sx / 2 + 0.05) p = 'rw';
      else if (z > noseZ) p = 'fw'; else if (!wing && z < tailZ) p = 'rw';
      else {
        const w = W4.findIndex((q) => Math.sign(q.x) === (cx < 0 ? -1 : 1) && Math.abs(z - q.z) < q.y + 0.06);
        if (w >= 0 && Math.abs(cx) > Math.abs(W4[w].x) - W4[w].r - 0.26 * hw) p = 's' + SIDE[w]; else if (Math.abs(cx) > hw * 0.52) p = cx > 0 ? 'sideL' : 'sideR';
      }
      zone[o] = N(p);
    }
    /* mécanique : posée par-dessus, à sa vraie place */
    const L = Pieces.layout(car), u = Math.min(hl / 2.5, 1.1), ins = [];
    for (const [p, w, h] of [['gbx', 0.34, 0.5], ['cool', L.cool.length > 1 ? 0.2 : 0.95 * Math.min(1, hw), L.cool.length > 1 ? 0.75 : 0.14], ['eng', 0.52, 0.62]]) for (const q of L[p]) ins.push({ p, x: X(q[0]) - w * u * k / 2, y: Y(q[1]) - h * u * k / 2, w: w * u * k, h: h * u * k });
    const ty = W4.map((w) => ({ x: X(w.x) - w.r * k, y: Y(w.z) - w.y * k, w: 2 * w.r * k, h: 2 * w.y * k }));
    F = { M, P, zone, ins, ty, img: null }; if (car.geo) shapes.set(id, F); return F;
  }
  const rgb = (c) => { const m = /^#(..)(..)(..)/.exec(c); return m ? [1, 2, 3].map((i) => parseInt(m[i], 16)) : [120, 130, 150]; };
  /* dessine la voiture dans un canevas, avec l'état de ses pièces et de ses pneus ; ne redessine que si une couleur a changé */
  function paint(c, car, now) {
    if (!c) return; const F = shape(car), M = F.M, Z = car.pz || Pieces.ZERO, tw = car.P && G.player === car ? HudX.tyres(car) : [], fw = car._flatW;
    const cols = PIECES.map((k) => (lostOf(car, k) ? '' : blink[k] > now && Math.floor(now * 7) % 2 ? '#ffffff' : col(Z[k])));
    const tc = F.ty.map((_, i) => (car.flat && fw && (i < 2) === (fw.z > 0) && (i % 2 === 0) === (fw.x > 0) ? UIC.bad() : UIC.lvl(tw[i] ? tw[i][1] : car.tire || 0, 0.45, 0.75)));
    const key = Miroir.s + cols.join() + tc.join(); if (c._f === F && c._k === key) return; c._f = F; c._k = key;
    if (c.width !== M.w || c.height !== H) { c.width = M.w; c.height = H; }
    const g = c.getContext('2d'), I = g.createImageData(M.w, H), C = cols.map((x) => (x ? rgb(x) : null)), z = F.zone;
    for (let o = 0; o < z.length; o++) {
      if (!z[o]) continue; const q = C[z[o] - 1], i = o * 4;
      const edge = !z[o - 1] || !z[o + 1] || !z[o - M.w] || !z[o + M.w], cut = !edge && (z[o] !== z[o + 1] || z[o] !== z[o + M.w]), s = F.P.S[o] * (cut ? 0.35 : z[o] === 6 ? 0.55 : 0.88);          // fond plat : plus sombre, la mécanique se lit dessus
      if (!q) { I.data[i] = I.data[i + 1] = I.data[i + 2] = edge ? 200 : 70; I.data[i + 3] = edge ? 200 : 90; continue; }
      I.data[i] = Math.min(255, q[0] * s); I.data[i + 1] = Math.min(255, q[1] * s); I.data[i + 2] = Math.min(255, q[2] * s); I.data[i + 3] = F.P.A[o];
    }
    g.putImageData(I, 0, 0); g.lineJoin = 'round';
    const rr = (r, e) => { g.beginPath(); if (g.roundRect) g.roundRect(r.x, r.y, r.w, r.h, e); else g.rect(r.x, r.y, r.w, r.h); };
    for (const r of F.ins) { rr(r, 4); g.fillStyle = cols[PIECES.indexOf(r.p)] || '#444'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(5,8,16,.9)'; g.stroke(); }
    F.ty.forEach((r, i) => { rr(r, 5); g.fillStyle = '#10141d'; g.fill(); g.lineWidth = 5; g.strokeStyle = tc[i]; g.stroke(); });
    if (Miroir.s < 0) Miroir.retourne(c);
  }
  function mount() {
    if (el) return;
    el = document.createElement('div'); el.id = 'carMap'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<canvas></canvas><span></span>';
    const ref = document.getElementById('tyres'); (ref && ref.parentNode ? ref.parentNode : document.body).insertBefore(el, ref ? ref.nextSibling : null);
    cv = el.firstChild; lab = el.lastChild;
    paint(cv, { kind: 'stock', hl: 2.4, hw: 0.98, wb: 2.7 }, 0);          // dessin d'exemple : l'éditeur de disposition le montre avant la première course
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
    const Z = p.pz, now = G.time;
    if (!prev) prev = Object.assign({}, Z);
    let worstK = '', worst = 0;
    for (const k of PIECES) {
      const v = Z[k];
      if (v > prev[k] + 3) { lastHit = now; blink[k] = now + 1.2; }
      radio(p, k, v);
      prev[k] = v;
      if (v > worst) { worst = v; worstK = k; }
    }
    const lostAny = (p.lost & 6) !== 0;
    const show = mode === 2 || now - lastHit < 7 || worst >= 60 || lostAny || p.flat;
    if (show) paint(cv, p, now);
    el.classList.toggle('on', show);
    el.classList.toggle('withTy', !!o.tyres && !el.classList.contains('lfree'));
    const t = worst >= 25 ? T(pieceName(p, worstK)).toUpperCase() + ' ' + fmtPct(worst) : '';
    if (lab._t !== t) { lab._t = t; lab.textContent = t; }
  }
  /* flashback (15zzl-flashback.js) : une pièce remise à neuf ne clignote plus, et l'ingénieur pourra prévenir à nouveau */
  const fbState = () => ({ prev, lastHit, blink, said });
  function fbSet(o) { prev = o.prev; lastHit = o.lastHit; blink = o.blink; said = o.said; tT = 1; }
  return { fbState, fbSet, mount, update, reset, shape, paint: (c) => { if (G.player) paint(c, G.player, G.time); }, get el() { return el; } };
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

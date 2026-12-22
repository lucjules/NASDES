'use strict';
/* =====================================================================
   15zzyd. LE BUREAU (finitions 7) : la carrière dans une pièce
   La première page du QG est une pièce en 3D, dessinée derrière l'écran (à la place de la scène de course, comme le garage
   de l'accueil). Chaque objet ouvre sa page : l'écran (prochain week-end), l'ordinateur (messages), le téléphone (réseau),
   le calendrier au mur, la maquette de la voiture (développement), l'étagère des trophées (vitrine), la pochette du contrat,
   le journal (presse), la photo du rival (championnat), la porte du garage ; un micro attend quand une conférence de presse
   est prévue. Les étiquettes des objets sont de vrais boutons (souris, toucher, clavier, manette).
   La pièce grandit avec la catégorie : la chambre du jeune pilote (kart, catégories pour rire), le bureau de l'écurie
   (ovales, terre, rallycross…), le bureau de direction vitré au-dessus de la ville (GT, endurance, monoplaces, Grand Prix).
   Carrières de pilote seulement : le mode Histoire garde son QG.
   ===================================================================== */
const Office = (() => {
  let sc = null, cam = null, grp = null, kind = '', roomSig = '', dataSig = '', model = null, modelSig = '', lamp = null, mic = null, spotsEl = null, last = 0, t = 0;
  const A = {}, C = {}, posC = {};          // ancres des étiquettes (monde), toiles, dernières positions écrites
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  const plane = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  function canvas(id, w, h) { if (!C[id]) { const c = document.createElement('canvas'); c.width = w; c.height = h; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; C[id] = { c, x: c.getContext('2d'), tx, w, h, m: new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }) }; } return C[id]; }
  const hx = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);
  function fit(x, s, w) { s = String(s); while (s.length > 1 && x.measureText(s).width > w) s = s.slice(0, -2) + '…'; return s; }
  /* les trois pièces */
  const ROOMS = {
    room: { W: 5, D: 4.4, H: 2.6, wall: 0x3d4f74, floor: 0x7b5a3d, ceil: 0xd9dde6, desk: 0xc9a77c, deskW: 1.6 },
    office: { W: 7, D: 6, H: 2.9, wall: 0x2b3552, floor: 0x3a3f4b, ceil: 0x9aa3b5, desk: 0x2a2f3a, deskW: 2.1 },
    hq: { W: 9, D: 7.5, H: 3.3, wall: 0xb9c0cc, floor: 0x1b2030, ceil: 0xe6e9ef, desk: 0x14181f, deskW: 2.8 },
  };
  const kindOf = (cr) => { const k = typeof Showroom !== 'undefined' && Showroom.tierOf ? Showroom.tierOf(CAT[cr.cat] || CAT.stock) : 'shop'; return k === 'paddock' ? 'room' : k === 'factory' ? 'hq' : 'office'; };
  const on = (G) => !!(G.hubOpen && G.career && G.hubTab === 'office' && allowed(G.career));
  const allowed = (cr) => !!cr && !cr.storyKey && !cr.mgr && !cr.summary;
  function build() {
    sc = new THREE.Scene(); sc.background = new THREE.Color(0x05070d);
    cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.05, 120);
    sc.add(new THREE.HemisphereLight(0xdfe6f5, 0x2a2420, 0.85 * LUX));
    const key = new THREE.DirectionalLight(0xfff2dc, 0.7 * LUX); key.position.set(2, 5, 4); sc.add(key);
    lamp = new THREE.PointLight(0xffc98a, 1.5 * LUX, 7, 2); sc.add(lamp);
    for (const [id, w, h] of [['tv', 512, 288], ['cal', 512, 320], ['pc', 256, 160], ['news', 256, 192], ['rival', 192, 240], ['view', 1024, 384], ['phone', 64, 112], ['flag', 512, 128]]) canvas(id, w, h);
  }
  /* ---------- la pièce (refaite quand la catégorie change de famille) ---------- */
  function room(k, ti) {
    if (grp) { sc.remove(grp); grp.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); }
    if (model) { model = null; modelSig = ''; }
    grp = new THREE.Group(); sc.add(grp); kind = k;
    const R = ROOMS[k], W = R.W, D = R.D, H = R.H, bz = -D / 2, hq = k === 'hq', small = k === 'room';
    const add = (m, x, y, z, ry) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; grp.add(m); return m; };
    const fl = add(plane(W, D, lam(R.floor)), 0, 0, 0); fl.rotation.x = -Math.PI / 2;
    const ce = add(plane(W, D, lam(R.ceil)), 0, H, 0); ce.rotation.x = Math.PI / 2;
    const wm = lam(R.wall), skirt = lam(0x151922);
    if (!hq) add(plane(W, H, wm), 0, H / 2, bz);
    add(plane(D, H, wm), -W / 2, H / 2, 0, Math.PI / 2); add(plane(D, H, wm), W / 2, H / 2, 0, -Math.PI / 2);
    for (const [w, x, z, ry] of [[W, 0, bz + 0.01, 0], [D, -W / 2 + 0.01, 0, Math.PI / 2], [D, W / 2 - 0.01, 0, -Math.PI / 2]]) add(plane(w, 0.1, skirt), x, 0.05, z, ry);
    /* vue au fond : ciel de nuit (chambre, bureau : une fenêtre ; direction : toute la paroi vitrée sur la ville) */
    drawView(k);
    if (hq) {
      add(plane(W * 3.2, W * 1.2, C.view.m), 0, 1.2, bz - 14);
      const mul = lam(0x2a2f3a); for (let i = 0; i <= 6; i++) add(box(0.06, H, 0.06, mul), -W / 2 + (i * W) / 6, H / 2, bz);
      add(box(W, 0.08, 0.08, mul), 0, 0.04, bz); add(box(W, 0.1, 0.1, mul), 0, H - 0.05, bz); add(box(W, 0.05, 0.05, lam(0x9aa3b5)), 0, 1.0, bz + 0.03);          // montants, rambarde
    } else {
      const wx = small ? 0.15 : 0.5, ww = small ? 1.1 : 1.5;
      add(plane(ww, 0.95, C.view.m), wx, 1.62, bz + 0.012);
      const fr = lam(small ? 0xe8e2d6 : 0x1c2130); add(box(ww + 0.1, 0.06, 0.06, fr), wx, 1.12, bz + 0.03); add(box(ww + 0.1, 0.06, 0.06, fr), wx, 2.12, bz + 0.03);
      for (const s of [-1, 0, 1]) add(box(0.05, 1.0, 0.05, fr), wx + (s * (ww + 0.05)) / 2, 1.62, bz + 0.03);
    }
    /* plafonnier */
    const lm = new THREE.MeshBasicMaterial({ color: 0xf6f1e4 });
    if (small) add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 18), lm), 0, H - 0.04, -0.3);
    else for (const z of hq ? [-2, 0.5] : [-1.2, 0.8]) for (const x of hq ? [-2.5, 0, 2.5] : [-1.3, 1.3]) add(box(hq ? 0.5 : 1.2, 0.03, hq ? 0.5 : 0.25, lm), x, H - 0.02, z);
    /* bureau */
    const dw = R.deskW, dx = small ? -W * 0.12 : -W * 0.06, dz = small ? bz + 0.45 : hq ? bz + 2.4 : bz + 1.35, dm = lam(R.desk);
    add(box(dw, 0.05, small ? 0.7 : 0.85, dm), dx, 0.76, dz);
    for (const s of [-1, 1]) add(box(0.05, 0.74, small ? 0.64 : 0.78, dm), dx + s * (dw / 2 - 0.03), 0.37, dz);
    if (!small) add(box(dw - 0.1, 0.5, 0.03, dm), dx, 0.5, dz - 0.38);          // voile de fond
    lamp.position.set(dx - dw * 0.3, 1.5, dz + 0.4);
    /* fauteuil : derrière le bureau (on y est assis face à la porte) ; un tabouret dans la chambre */
    const chair = lam(0x161a22);
    if (small) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14), chair), dx + 0.2, 0.46, dz + 0.55); add(box(0.05, 0.44, 0.05, chair), dx + 0.2, 0.22, dz + 0.55); }
    else { add(box(0.56, 0.08, 0.52, chair), dx, 0.5, dz - 0.85); add(box(0.56, 0.7, 0.08, chair), dx, 0.92, dz - 1.1); add(box(0.06, 0.46, 0.06, chair), dx, 0.23, dz - 0.85); }
    /* ordinateur (messages), téléphone (réseau), pochette du contrat, journal (presse) */
    const px = dx - dw * 0.27, pz = dz + 0.02;
    add(box(0.38, 0.02, 0.26, lam(0x9aa3b5)), px, 0.795, pz + 0.04);
    const scr = add(plane(0.38, 0.24, C.pc.m), px, 0.93, pz - 0.08); scr.rotation.x = -0.22;
    add(box(0.4, 0.26, 0.012, lam(0x2a2f3a)), px, 0.93, pz - 0.087).rotation.x = -0.22;
    A.msgs = new THREE.Vector3(px, 1.12, pz - 0.05);
    const ph = add(box(0.085, 0.012, 0.165, lam(0x0b0d12)), px + 0.34, 0.79, pz + 0.2); ph.rotation.y = 0.3;
    const phs = add(plane(0.07, 0.14, C.phone.m), px + 0.34, 0.797, pz + 0.2); phs.rotation.set(-Math.PI / 2, 0, 0.3);
    A.social = new THREE.Vector3(px + 0.34, 0.86, pz + 0.22);
    const fo = add(box(0.32, 0.016, 0.24, lam(ti.body)), dx + dw * 0.12, 0.79, dz + 0.12); fo.rotation.y = -0.12;
    add(box(0.3, 0.004, 0.22, lam(0xf2f4f7)), dx + dw * 0.12 + 0.01, 0.8, dz + 0.11).rotation.y = -0.12;
    A.contract = new THREE.Vector3(dx + dw * 0.12, 0.86, dz + 0.12);
    const np = add(plane(0.36, 0.27, C.news.m), dx + dw * 0.36, 0.81, dz + 0.08); np.rotation.set(-1.15, 0, 0.1);
    A.press = new THREE.Vector3(dx + dw * 0.36, 0.92, dz + 0.08);
    /* écran du prochain week-end et calendrier : au mur (chambre, bureau) ; sur un mur d'écrans devant la baie vitrée (direction) */
    const wz = hq ? bz + 0.47 : bz + 0.02;
    if (hq) add(box(3.9, 1.5, 0.06, lam(0x0f1218)), -2.15, 1.65, bz + 0.42);
    const tvW = small ? 0.95 : hq ? 1.8 : 1.35, tvx = small ? W * 0.3 : hq ? -3.05 : W * 0.3, tvy = hq ? 1.65 : 1.68;
    add(box(tvW + 0.08, tvW * 0.5625 + 0.08, 0.05, lam(0x0b0d12)), tvx, tvy, wz + 0.03);
    add(plane(tvW, tvW * 0.5625, C.tv.m), tvx, tvy, wz + 0.06);
    A.next = new THREE.Vector3(tvx, tvy + tvW * 0.28 + 0.1, wz + 0.06);
    const cw = small ? 0.8 : hq ? 1.15 : 1.25, cx = small ? -1.0 : hq ? -0.95 : -1.85;
    add(plane(cw, cw * 0.625, C.cal.m), cx, hq ? 1.65 : 1.62, wz + 0.012 + (hq ? 0.03 : 0));
    A.cal = new THREE.Vector3(cx, (hq ? 1.65 : 1.62) + cw * 0.31 + 0.12, wz + 0.05);
    /* photo du rival : sur un tableau de liège (chambre, bureau), entre les deux écrans (direction) */
    const bx = small ? -1.0 : hq ? -1.84 : -0.55, by = small ? 1.05 : hq ? 1.7 : 1.62;
    if (!hq) add(box(small ? 0.7 : 0.8, small ? 0.42 : 0.56, 0.03, lam(0xb08a5a)), bx, by, wz + 0.015);
    add(plane(0.2, 0.25, C.rival.m), bx + (hq ? 0 : -0.12), by + 0.02, wz + 0.035 + (hq ? 0.03 : 0));
    A.rival = new THREE.Vector3(bx + (hq ? 0 : -0.12), by + 0.2, wz + 0.05);
    /* les trophées : sur la commode (chambre), sur un meuble bas sous la fenêtre (bureau), contre la paroi vitrée (direction) */
    const tx0 = small ? 1.1 : hq ? 0.3 : -0.15, tx1 = small ? 1.45 : hq ? 2.0 : 1.15, tz = small ? bz + 0.35 : bz + 0.3, ty = small ? 0.74 : 0.8;
    if (!small) { add(box(tx1 - tx0 + 0.2, ty, 0.45, lam(hq ? 0x2a2f3a : 0x5b4634)), (tx0 + tx1) / 2, ty / 2, tz); add(box(tx1 - tx0 + 0.22, 0.02, 0.47, lam(hq ? 0x9aa3b5 : 0x3d2f23)), (tx0 + tx1) / 2, ty + 0.01, tz); }
    grp.userData.shelf = { x0: tx0 + 0.28, x1: tx1, z: tz, y: ty + 0.02 };
    /* le casque du pilote, posé au bout du meuble */
    const hm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), lam(ti.body)); hm.scale.set(1, 1.05, 1.15); add(hm, tx0, ty + 0.1, tz); hm.rotation.y = 0.9;
    const vz = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.05, 0.02), lam(0x0b0d12)); add(vz, tx0 + 0.07, ty + 0.16, tz + 0.09); vz.rotation.y = 0.9;
    A.trophies = new THREE.Vector3((tx0 + tx1) / 2, ty + 0.5, tz);
    /* socle de la maquette (développement) */
    const mx = small ? 1.75 : hq ? W * 0.12 : W * 0.24, mz = small ? bz + 0.35 : hq ? bz + 1.6 : bz + 0.75, mh = small ? 0.75 : 0.95;
    if (small) { add(box(1.0, 0.74, 0.45, lam(0xe8e2d6)), 1.5, 0.37, mz); }          // commode
    else { add(box(0.62, mh, 0.62, lam(hq ? 0xf2f4f7 : 0x1c2130)), mx, mh / 2, mz); add(box(0.64, 0.02, 0.64, lam(hq ? 0xc8ced8 : 0x9aa3b5)), mx, mh + 0.01, mz); }
    grp.userData.model = { x: mx, y: small ? 0.74 : mh + 0.02, z: mz, L: small ? 0.42 : 0.58 };
    A.dev = new THREE.Vector3(mx, (small ? 0.74 : mh) + 0.42, mz);
    /* porte du garage : au fond à gauche (chambre, bureau) ; sur le mur de gauche, près de la paroi vitrée (direction) */
    const dm2 = lam(small ? 0xf0ece4 : 0x3a4152), hd = lam(0xc8ced8);
    if (hq) {
      add(box(1.2, 2.3, 0.08, lam(0x2a2f3a)), 3.0, 1.15, bz + 0.05); add(box(1.0, 2.15, 0.04, dm2), 3.0, 1.08, bz + 0.1); add(box(0.04, 2.15, 0.05, lam(0x14181f)), 3.0, 1.08, bz + 0.12);          // ascenseur vers l'usine
      A.garage = new THREE.Vector3(3.0, 2.45, bz + 0.12);
    } else {
      const ddx = small ? -1.95 : -2.95; add(box(0.95, 2.05, 0.05, dm2), ddx, 1.025, bz + 0.03); add(box(0.14, 0.04, 0.06, hd), ddx + 0.33, 1.0, bz + 0.07);
      if (!small) add(plane(0.4, 0.5, C.view.m), ddx, 1.55, bz + 0.06);          // hublot
      A.garage = new THREE.Vector3(ddx, 2.2, bz + 0.06);
    }
    /* décor : lit et posters (chambre) ; armoire, drapeau de l'écurie (bureau) ; plantes et canapé (direction) */
    if (small) {
      add(box(1.0, 0.42, 1.9, lam(0x2c3e6b)), W / 2 - 0.55, 0.21, bz + 2.9); add(box(1.0, 0.1, 0.4, lam(0xf2f4f7)), W / 2 - 0.55, 0.47, bz + 2.15);
      add(plane(0.5, 0.7, lam(ti.body)), -W / 2 + 0.012, 1.6, bz + 1.6, Math.PI / 2);          // poster
    } else if (!hq) {
      add(box(0.5, 1.3, 0.6, lam(0x4a5163)), W / 2 - 0.3, 0.65, bz + 0.45);
      drawFlag(ti); add(plane(1.6, 0.4, C.flag.m), 0.5, 2.45, bz + 0.012);          // fanion de l'écurie au-dessus de la fenêtre
    } else {
      for (const [x, z] of [[W / 2 - 0.5, bz + 1.4], [-W / 2 + 0.5, bz + 1.6]]) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.45, 14), lam(0xf2f4f7)), x, 0.23, z); add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), lam(0x2f6b3a)), x, 0.9, z); }
      add(box(2.0, 0.42, 0.85, lam(0x2a2f3a)), W * 0.24, 0.21, bz + 3.9); add(box(2.0, 0.5, 0.15, lam(0x2a2f3a)), W * 0.24, 0.6, bz + 3.5);
      add(plane(W, 0.08, lam(ti.body)), 0, 0.3, bz - 0.02);
    }
    /* micro de la conférence de presse (affiché quand elle est prévue) */
    mic = new THREE.Group(); mic.position.set(dx + dw / 2 + 0.55, 0, dz + 0.5); grp.add(mic);
    const mm = lam(0x22262f); mic.add(box(0.03, 1.45, 0.03, mm)); mic.children[0].position.y = 0.73;
    const mb = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 14), mm); mb.position.y = 0.015; mic.add(mb);
    const mh2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.14, 10), lam(0x9aa3b5)); mh2.position.y = 1.5; mh2.rotation.x = 0.5; mic.add(mh2);
    A.presser = new THREE.Vector3(mic.position.x, 1.75, mic.position.z);
    grp.userData.trophySig = '';
  }
  /* ---------- toiles ---------- */
  function drawView(k) {
    const { x, w, h, tx } = C.view, g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#060b1c'); g.addColorStop(0.7, '#16244a'); g.addColorStop(1, '#2b3560'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    x.fillStyle = '#ffffff'; for (let i = 0; i < 90; i++) { x.globalAlpha = 0.3 + rnd() * 0.7; x.fillRect(rnd() * w, rnd() * h * 0.55, 2, 2); }
    x.globalAlpha = 1;
    if (k !== 'room') {          // toits, immeubles et leurs fenêtres allumées
      for (let i = 0; i < 46; i++) {
        const bw = 18 + rnd() * 50, bh = h * (0.12 + rnd() * (k === 'hq' ? 0.5 : 0.25)), bx = rnd() * w;
        x.fillStyle = '#0a1020'; x.fillRect(bx, h - bh, bw, bh);
        x.fillStyle = '#ffd98a'; for (let j = 0; j < bh / 9; j++) if (rnd() > 0.55) x.fillRect(bx + 3 + rnd() * (bw - 8), h - bh + 4 + j * 9, 3, 3);
      }
    } else { x.fillStyle = '#0d1424'; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 12; i++) x.lineTo((i / 12) * w, h - 40 - rnd() * 60); x.lineTo(w, h); x.fill(); }
    tx.needsUpdate = true;
  }
  function drawFlag(ti) {
    const { x, w, h, tx } = C.flag, lum = (0.299 * ((ti.body >> 16) & 255) + 0.587 * ((ti.body >> 8) & 255) + 0.114 * (ti.body & 255)) / 255;
    x.fillStyle = hx(ti.body); x.fillRect(0, 0, w, h); x.fillStyle = lum > 0.55 ? '#0b1020' : '#ffffff';
    x.textAlign = 'center'; x.font = 'italic 900 42px sans-serif'; x.fillText(fit(x, ti.name.toUpperCase(), w - 36), w / 2, 80); tx.needsUpdate = true;
  }
  function drawAll(G, cr, ti) {
    const n = Career.races(cr), st = (() => { try { return Career.standings(cr); } catch (e) { return []; } })(), me = st.findIndex((r) => r.id === 0), mine = st[me];
    let v = null; try { v = G.venue || Career.venue(cr); } catch (e) {}
    /* écran : prochain week-end */
    { const { x, w, h, tx } = C.tv, ink = '#ffffff';
      x.fillStyle = '#05070c'; x.fillRect(0, 0, w, h); x.fillStyle = hx(ti.body); x.fillRect(0, 0, w, 34);
      x.fillStyle = (0.299 * ((ti.body >> 16) & 255) + 0.587 * ((ti.body >> 8) & 255) + 0.114 * (ti.body & 255)) / 255 > 0.55 ? '#0b1020' : ink;
      x.textAlign = 'left'; x.font = 'italic 900 18px sans-serif'; x.fillText(fit(x, ti.name.toUpperCase(), 330), 14, 23);
      x.textAlign = 'right'; x.font = 'bold 14px sans-serif'; x.fillText(T('MANCHE {a}/{b}', { a: Math.min(cr.round + 1, n), b: n }), w - 14, 23);
      x.textAlign = 'left'; x.fillStyle = '#8f9bb0'; x.font = 'bold 14px sans-serif'; x.fillText(T('PROCHAINE COURSE'), 14, 66);
      x.fillStyle = ink; x.font = 'bold 30px sans-serif'; x.fillText(fit(x, v ? v.name : '', 480), 14, 102);
      x.fillStyle = '#ffd23f'; x.font = 'bold 17px sans-serif'; x.fillText(fit(x, v && TRACKS[v.track] ? T(TRACKS[v.track].name) : '', 480), 14, 130);
      x.fillStyle = '#8f9bb0'; x.font = 'bold 14px sans-serif'; x.fillText(T('CHAMPIONNAT'), 14, 176);
      x.fillStyle = ink; x.font = 'bold 40px sans-serif'; x.fillText(me >= 0 ? ord(me + 1) : '—', 14, 222);
      x.font = 'bold 18px sans-serif'; x.fillStyle = '#c9d2e3'; x.fillText(mine ? T('{p} pts', { p: mine.p }) : '', 120, 220);
      x.fillStyle = '#8f9bb0'; x.font = '15px sans-serif'; x.fillText(T('Clique sur un objet du bureau'), 14, 268);
      tx.needsUpdate = true; }
    /* calendrier : une case par manche (faite : place ; prochaine : en jaune) */
    { const { x, w, h, tx } = C.cal, hist = (cr.hist || []).filter((e) => e && e.s === cr.season);
      x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8202a'; x.fillRect(0, 0, w, 48);
      x.fillStyle = '#ffffff'; x.font = 'bold 24px sans-serif'; x.textAlign = 'left'; x.fillText(T('SAISON {s}', { s: cr.season }), 16, 33);
      x.textAlign = 'right'; x.font = 'bold 16px sans-serif'; x.fillText(T(CAT[cr.cat] ? CAT[cr.cat].name : '').toUpperCase(), w - 16, 32);
      const cols = n > 12 ? 6 : 4, rows = Math.ceil(n / cols), cw = (w - 24) / cols, ch = (h - 60) / Math.max(rows, 1);
      for (let i = 0; i < n; i++) {
        const cx = 12 + (i % cols) * cw, cy = 54 + Math.floor(i / cols) * ch, done = i < cr.round, cur = i === cr.round;
        x.fillStyle = cur ? '#ffd23f' : done ? '#e2ddd2' : '#ffffff'; x.fillRect(cx + 3, cy + 3, cw - 6, ch - 6);
        x.strokeStyle = '#cfc9bc'; x.lineWidth = 2; x.strokeRect(cx + 3, cy + 3, cw - 6, ch - 6);
        x.fillStyle = '#2a2f3a'; x.textAlign = 'left'; x.font = 'bold ' + Math.round(Math.min(22, ch * 0.32)) + 'px sans-serif'; x.fillText(String(i + 1), cx + 10, cy + 8 + Math.min(22, ch * 0.32));
        const e = hist.find((q) => q.r === i);
        if (done) { x.fillStyle = e && e.rank === 1 ? '#c8202a' : '#4a5163'; x.textAlign = 'right'; x.font = 'bold ' + Math.round(Math.min(20, ch * 0.3)) + 'px sans-serif'; x.fillText(e && e.rank ? 'P' + e.rank : '✓', cx + cw - 10, cy + ch - 12); }
      }
      tx.needsUpdate = true; }
    /* ordinateur : messages non lus */
    { const { x, w, h, tx } = C.pc, u = Career2.unread(cr), m0 = (cr.inbox || []).find((m) => !m.read) || (cr.inbox || [])[0];
      x.fillStyle = '#0d1a33'; x.fillRect(0, 0, w, h); x.fillStyle = '#4da3ff'; x.fillRect(0, 0, w, 22);
      x.fillStyle = '#ffffff'; x.font = 'bold 13px sans-serif'; x.textAlign = 'left'; x.fillText('✉ ' + T('Messages'), 8, 16);
      x.font = 'bold 40px sans-serif'; x.fillStyle = u ? '#ffd23f' : '#8f9bb0'; x.fillText(String(u), 12, 78);
      x.font = '13px sans-serif'; x.fillStyle = '#c9d2e3'; x.fillText(fit(x, u ? T('{n} non lus', { n: u }) : T('rien de nouveau'), 150), 70, 72);
      if (m0) { x.font = 'bold 13px sans-serif'; x.fillStyle = '#ffffff'; x.fillText(fit(x, T(m0.subj || '', m0.p || {}), 236), 10, 112); x.font = '12px sans-serif'; x.fillStyle = '#8f9bb0'; x.fillText(fit(x, T(m0.from || ''), 236), 10, 132); }
      tx.needsUpdate = true; }
    /* téléphone */
    { const { x, w, h, tx } = C.phone; x.fillStyle = '#101826'; x.fillRect(0, 0, w, h); x.fillStyle = '#39d98a'; for (let i = 0; i < 4; i++) x.fillRect(8, 14 + i * 22, w - 16, 12); tx.needsUpdate = true; }
    /* journal : le dernier titre de la presse */
    { const { x, w, h, tx } = C.news, f = (cr.feed || []).find((q) => q.w === 'press'), head = f ? T(f.t, f.p || {}) : T('La saison {s} commence', { s: cr.season });
      x.fillStyle = '#efe9dc'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b1b1b'; x.textAlign = 'center'; x.font = 'bold 26px serif'; x.fillText(T('LE PADDOCK'), w / 2, 30);
      x.fillRect(10, 38, w - 20, 2); x.textAlign = 'left'; x.font = 'bold 17px serif';
      const words = head.split(' '); let line = '', y = 62, k = 0;
      for (const wd of words) { if (x.measureText(line + wd).width > w - 24 && line) { x.fillText(line, 12, y); y += 20; line = ''; if (++k >= 3) break; } line += wd + ' '; }
      if (k < 3) x.fillText(line, 12, y);
      x.fillStyle = '#8c857a'; for (let i = 0; i < 6; i++) { x.fillRect(12, 128 + i * 9, w * 0.42, 4); x.fillRect(w * 0.52, 128 + i * 9, w * 0.42, 4); }
      tx.needsUpdate = true; }
    /* photo du rival */
    { const { x, w, h, tx } = C.rival, rv = cr.drivers && cr.drivers[cr.rival], rt = rv && Meta.team(Meta.teamOf(cr.rival, cr)) ? Meta.team(Meta.teamOf(cr.rival, cr)).col : '#e63946',          /* audit 8 (lot A3) : couleur de son écurie */ row = st.find((r) => r.id === cr.rival);
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#2b3552'; x.fillRect(10, 10, w - 20, 150);
      x.fillStyle = rt; x.beginPath(); x.arc(w / 2, 92, 46, Math.PI, 0); x.lineTo(w / 2 + 46, 120); x.lineTo(w / 2 - 46, 120); x.fill();
      x.fillStyle = '#0b0d12'; x.fillRect(w / 2 - 36, 84, 72, 16);
      x.fillStyle = '#c8202a'; x.font = 'bold 18px sans-serif'; x.textAlign = 'center'; x.fillText(T('RIVAL'), w / 2, 186);
      x.fillStyle = '#1b1b1b'; x.font = 'bold 15px sans-serif'; x.fillText(fit(x, rv ? rv.name : '—', w - 16), w / 2, 208);
      x.font = '13px sans-serif'; x.fillText(row && mine ? T('{p} pts (toi : {m})', { p: row.p, m: mine.p }) : '', w / 2, 228);
      tx.needsUpdate = true; }
  }
  /* ---------- trophées (refaits quand le palmarès change) ---------- */
  let cupGeo = null;
  function trophies(cr) {
    const tt = cr.totals || {}, sig = (tt.titles || 0) + ':' + (tt.wins || 0) + ':' + (tt.podiums || 0);
    if (grp.userData.trophySig === sig) return; grp.userData.trophySig = sig;
    const old = grp.getObjectByName('cups'); if (old) grp.remove(old);
    const g = new THREE.Group(); g.name = 'cups'; grp.add(g);
    if (!cupGeo) cupGeo = new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.02, 0.04], [0.018, 0.1], [0.05, 0.13], [0.085, 0.2], [0.09, 0.28], [0.08, 0.28], [0.06, 0.2], [0, 0.18]].map(([a, b]) => new THREE.Vector2(a, b)), 14);
    const S = grp.userData.shelf, list = [];
    for (let i = 0; i < Math.min(3, tt.titles || 0); i++) list.push([0xf2c037, 1.5]);
    for (let i = 0; i < Math.min(8, tt.wins || 0); i++) list.push([0xf2c037, 1]);
    for (let i = 0; i < Math.min(8, Math.max(0, (tt.podiums || 0) - (tt.wins || 0))); i++) list.push([0xc9ced8, 0.85]);
    const per = Math.max(2, Math.floor((S.x1 - S.x0) / 0.2) + 1);
    list.slice(0, per).forEach(([c, s], i) => {
      const m = new THREE.Mesh(cupGeo, lam(c, { emissive: c, emissiveIntensity: 0.15 })); m.scale.setScalar(s);
      m.position.set(S.x0 + (per > 1 ? (i * (S.x1 - S.x0)) / (per - 1) : 0), S.y, S.z); g.add(m);
    });
  }
  /* ---------- la maquette : la voiture de la carrière, en petit ---------- */
  function syncModel(G, cr, ti) {
    const kd = (DISC[(CAT[cr.cat] || CAT.stock).disc] || DISC.stock).body || 'stock', num = cr.driver && cr.driver.num != null ? cr.driver.num : 24, s = kd + '|' + num + '|' + ti.body + '|' + ti.acc + '|' + kind;
    if (model && s === modelSig) return; modelSig = s;
    if (model) grp.remove(model.group);
    try {
      const car = new Car({ num, color: ti.body, accent: ti.acc }); rebuildCar(car, kd, G.playerLivery ? G.playerLivery() : null); if (car.brakeMesh) car.brakeMesh.visible = false;
      const M = grp.userData.model, b = new THREE.Box3().setFromObject(car.group), sz = b.getSize(new THREE.Vector3()), k = M.L / Math.max(0.1, Math.max(sz.x, sz.z));
      car.group.scale.setScalar(k); car.group.position.set(M.x, M.y - b.min.y * k, M.z); car.group.rotation.y = 0.7; grp.add(car.group); model = car;
    } catch (e) { model = null; }
  }
  /* ---------- étiquettes ---------- */
  const SPOTS = [
    ['next', 'flag-3', 'Prochain week-end'], ['msgs', 'mail', 'Messages'], ['social', 'device-mobile', 'Réseau'], ['cal', 'calendar', 'Calendrier'],
    ['dev', 'flask', 'Développement'], ['trophies', 'trophy', 'Vitrine'], ['contract', 'file-certificate', 'Contrat'], ['press', 'news', 'Presse'],
    ['rival', 'target-arrow', 'Rival'], ['garage', 'door', 'Garage'], ['presser', 'microphone', 'Conférence de presse'],
  ];
  const GO = { next: ['next'], msgs: ['msgs', 'inbox'], social: ['msgs', 'social'], cal: ['cal'], dev: ['car', 'mgmt'], trophies: ['pilot', 'trophies'], contract: ['team', 'contract'], press: ['msgs', 'journal'], rival: ['stand', 'table'] };
  function spotsHtml(G) {
    const cr = G.career, u = Career2.unread(cr), due = typeof Career4 !== 'undefined' && Career4.pressDue ? Career4.pressDue(cr) : null;
    return SPOTS.filter(([id]) => id !== 'presser' || due).map(([id, ic, name]) => {
      const badge = id === 'msgs' && u ? '<i class="nbadge">' + u + '</i>' : '', lab = T(name) + (id === 'msgs' && u ? ' · ' + T('{n} non lus', { n: u }) : '');
      return '<div class="ospot' + (id === 'presser' ? ' hot' : '') + '" data-hx="off:' + id + '" data-os="' + id + '" role="button" aria-label="' + escH(lab) + '">' + tic(ic) + '<b>' + T(name) + '</b>' + badge + '</div>';
    }).join('');
  }
  /* la colonne de gauche : où en est la saison, et les cartes qui attendent une réponse (récit, conférence de presse, première course) */
  function sideHtml(G) {
    const cr = G.career, n = Career.races(cr); let v = null; try { v = G.venue || Career.venue(cr); } catch (e) {}
    const st = (() => { try { return Career.standings(cr); } catch (e) { return []; } })(), me = st.findIndex((r) => r.id === 0);
    let h = '';
    if (Pilote.on(cr) && G.recitCard) h += G.recitCard();
    h += '<div class="hcard ofnext"><h3>' + T('PROCHAINE COURSE') + '</h3><div class="qpname">' + escH(v ? v.name : '') + '</div><div class="note">' + T('Manche {a}/{b}', { a: Math.min(cr.round + 1, n), b: n }) + (me >= 0 ? ' · ' + T('{r} au championnat', { r: ord(me + 1) }) : '') + '</div>' +
      '<div class="qchips"><div class="chip on" data-ht="next" role="button">' + T('Préparer le week-end ▸') + '</div></div></div>';
    const due = typeof Career4 !== 'undefined' && Career4.pressDue ? Career4.pressDue(cr) : null;
    if (due) h += '<div class="hcard"><h3>' + T('CONFÉRENCE DE PRESSE') + '</h3><div class="note">' + T('Les journalistes t\'attendent : le micro est prêt dans ton bureau.') + '</div><div class="qchips"><div class="chip" data-hx="press" role="button">' + T('Y aller ▸') + '</div></div></div>';
    if (cr.ez && cr.season === 1 && cr.round === 0) h += '<div class="hcard"><div class="note">' + T('Ton bureau : chaque objet ouvre une page (messages, calendrier, développement, contrat…). La course se lance avec le bouton en bas.') + '</div></div>';
    return h;
  }
  function html(G) { return '<div class="ofc"><div class="ofside">' + sideHtml(G) + '</div><div class="ospots" id="oSpots">' + spotsHtml(G) + '</div></div>'; }
  /* place les étiquettes sur les objets (après le dessin de la pièce), puis écarte celles qui se chevauchent (la plus haute monte) */
  const _v = new THREE.Vector3();
  let sizeK = '', tight = false, OFF = null;          // tight : les étiquettes ne tiennent pas au-dessus de leurs objets à cette taille d'écran
  /* écran bas (téléphone couché) : de la plus basse à la plus haute, chaque étiquette prend la place libre la plus proche de son objet, puis garde
     l'écart choisi tant qu'il reste libre (sinon elles sautilleraient avec le balancement de la caméra) */
  function pack(L, top, bot) {
    if (!OFF) { OFF = []; for (let x = -200; x <= 200; x += 8) for (let y = -126; y <= 126; y += 6) OFF.push([x, y, Math.abs(x) + 1.3 * Math.abs(y)]); OFF.sort((a, b) => a[2] - b[2]); }
    const P = [];
    for (const o of L) {
      if (!o.vis) continue;
      const w = o.el._w, h = o.el._h, by = clamp(o.ay, top + h, Math.max(top + h, bot));
      const free = (x, y) => x - w / 2 >= 6 && x + w / 2 <= innerWidth - 6 && y - h >= top && y <= bot && !P.some((p) => Math.abs(x - p.x) < (w + p.el._w) / 2 + 4 && y - h < p.y + 3 && p.y - p.el._h < y + 3);
      const k = o.el._o, f = k && free(o.x + k[0], by + k[1]) ? k : OFF.find((d) => free(o.x + d[0], by + d[1])) || [0, 0, 0];
      o.el._o = f; o.x += f[0]; o.y = by + f[1]; o.y0 = !f[0] && !o.edge && o.y <= o.ay ? o.ay : o.y; P.push(o);          // écartée sur le côté : pas de trait
    }
  }
  function placeSpots(G) {
    const box = document.getElementById('oSpots'); if (!box) return; spotsEl = box;
    const r = G.renderer.domElement.getBoundingClientRect(), L = [], sk = innerWidth + 'x' + innerHeight + (document.fonts ? document.fonts.status : '');
    if (sk !== sizeK) { sizeK = sk; tight = false; for (const el of box.children) { el._w = 0; el._o = null; } }          // téléphone tourné, police arrivée : tailles à reprendre
    for (const el of box.children) {
      const id = el.dataset.os, a = A[id]; if (!a) continue;
      _v.copy(a).project(cam);
      if (!el._w) { el._w = el.offsetWidth || 90; el._h = el.offsetHeight || 28; }
      const y0 = r.top + ((1 - _v.y) / 2) * r.height, x0 = r.left + ((_v.x + 1) / 2) * r.width, x = clamp(x0, el._w / 2 + 6, innerWidth - el._w / 2 - 6);
      L.push({ el, id, x, y: y0, y0, ay: y0, edge: Math.abs(x - x0) > 2, vis: _v.z < 1 && Math.abs(_v.x) < 2.5 });          // un objet un peu hors champ (écran étroit) garde son étiquette, ramenée au bord
    }
    L.sort((a, b) => b.y - a.y);
    for (let it = 0; it < 4; it++) for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) {
      const a = L[i], b = L[j], ox = (a.el._w + b.el._w) / 2 + 4 - Math.abs(a.x - b.x), oy = (a.el._h + b.el._h) / 2 + 3 - Math.abs(a.y - b.y);
      if (ox > 0 && oy > 0) a.y = b.y - (a.el._h + b.el._h) / 2 - 3;          // a est plus haute (ou au même niveau) : elle monte au-dessus de b
    }
    /* dans la zone libre : sous les onglets, au-dessus des boutons du bas, dans la largeur de l'écran */
    const tb = document.getElementById('hubTabs'), ft = document.querySelector('#hub .hubfoot'), top = tb ? tb.getBoundingClientRect().bottom + 6 : 0; let bot = ft ? ft.getBoundingClientRect().top - 4 : innerHeight;
    { const sd = document.querySelector('#hub .ofside'), q = sd && sd.getBoundingClientRect(); if (q && q.width > innerWidth * 0.6 && q.top - 4 - top > 74) bot = Math.min(bot, q.top - 4); }          // écran étroit : les cartes de la saison sont en bas, on ne les couvre pas
    for (const o of L) {
      const cy = clamp(o.y, top + o.el._h, Math.max(top + o.el._h, bot)), moved = o.edge || cy > o.y + 2;
      o.y = cy; if (moved) o.y0 = o.y;          // ramenée au bord : pas de trait
    }
    /* des étiquettes coincées contre les onglets se chevauchent encore : placement serré, gardé tant que l'écran ne change pas de taille */
    const lap = (a, b) => a.vis && b.vis && (a.el._w + b.el._w) / 2 + 4 - Math.abs(a.x - b.x) > 0 && a.y - a.el._h < b.y + 3 && b.y - b.el._h < a.y + 3;
    if (tight || L.some((a, i) => L.some((b, j) => j < i && lap(a, b)))) { tight = true; pack(L, top, bot); }
    for (const o of L) {
      const x = Math.round(o.x), y = Math.round(o.y), st = Math.round(8 + o.y0 - o.y), k = x + ',' + y + ',' + st + ',' + o.vis;
      if (posC[o.id] === k && o.el.dataset.k === k) continue; posC[o.id] = k; o.el.dataset.k = k;
      o.el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)'; o.el.style.setProperty('--st', st + 'px'); o.el.style.visibility = o.vis ? '' : 'hidden';          // le trait va de l'étiquette à l'objet
    }
  }
  /* ---------- dessin ---------- */
  function render(G) {
    if (!on(G) || !G.renderer) return false;
    if (!sc) build();
    const cr = G.career, ti = Showroom.teamOf(G, cr);
    const k = kindOf(cr), rs = k + '|' + ti.body; if (rs !== roomSig) { roomSig = rs; room(k, ti); dataSig = ''; }
    const ds = I18N.lang + '|' + cr.season + ':' + cr.round + ':' + Career2.unread(cr) + ':' + (cr.inbox || []).length + ':' + (cr.feed || []).length + ':' + JSON.stringify(cr.table && cr.table[0] || {}) + ':' + ti.name + ':' + cr.rival;
    if (ds !== dataSig) { dataSig = ds; drawAll(G, cr, ti); }
    trophies(cr); syncModel(G, cr, ti);
    const due = typeof Career4 !== 'undefined' && Career4.pressDue ? !!Career4.pressDue(cr) : false; mic.visible = due;
    const now = performance.now(), dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    const reduce = G.profile && G.profile.opt && G.profile.opt.motion; t += reduce ? 0 : dt;
    if (model && !reduce) model.group.rotation.y += dt * 0.35;
    const R = G.renderer, size = R.getSize(new THREE.Vector2()), asp = size.x / Math.max(1, size.y), wide = asp >= 1.2, RM = ROOMS[kind];
    cam.aspect = asp; cam.fov = wide ? 52 : 74;
    const sw = Math.sin(t * 0.18) * 0.12;
    if (wide) { cam.position.set(RM.W * 0.2 + sw, 1.62, RM.D * 0.42); cam.lookAt(-RM.W * 0.04 + sw * 0.5, 1.18, -RM.D * 0.5); }
    else { cam.position.set(RM.W * 0.06 + sw, 1.6, RM.D * 0.47); cam.lookAt(-RM.W * 0.02 + sw * 0.5, 1.2, -RM.D * 0.5); }          // écran en hauteur : la caméra recule et vise le milieu
    if (wide) cam.setViewOffset(size.x, size.y, -size.x * 0.12, -size.y * 0.02, size.x, size.y); else cam.clearViewOffset();          // la pièce à droite de la colonne de cartes
    cam.updateProjectionMatrix();
    const sh = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(null); R.render(sc, cam); R.shadowMap.enabled = sh;
    placeSpots(G);
    return true;
  }
  return { render, html, allowed, on, GO, get kind() { return kind; }, get anchors() { return A; }, get scene() { return sc; } };
})();

/* ---------- branchements : dessin, onglet, actions ---------- */
{
  const G = Game;
  HUB_TABS.unshift(['office', 'Bureau']);
  G.hubTab = 'office';
  /* dessiné à la place de la scène de course, avant le garage de l'accueil */
  const sr = Showroom.render; Showroom.render = function (g) { return Office.render(g) || sr.apply(this, arguments); };
  /* QG : l'onglet Bureau (carrières de pilote) ; ailleurs (Histoire, manager), il n'existe pas */
  const rh = G.renderHub;
  G.renderHub = function () {
    const cr = this.career, ok = Office.allowed(cr);
    if (!ok && this.hubTab === 'office') this.hubTab = 'next';
    const off = ok && this.hubTab === 'office';
    if (off) this.hubTab = 'next';
    const r = rh.apply(this, arguments);
    if (off) { this.hubTab = 'office'; this.panelHome(); $('hubBody').innerHTML = Office.html(this); }
    const tabs = $('hubTabs');
    if (tabs) { const o = tabs.querySelector('[data-ht="office"]'); if (o && !ok) o.remove(); for (const e of tabs.querySelectorAll('[data-ht]')) e.classList.toggle('on', e.dataset.ht === this.hubTab); }
    $('hub').classList.toggle('office', off);
    return r;
  };
  /* ouvrir une carrière (Continuer, liste des carrières) : on entre dans le bureau */
  const oc = G.openCareerId; G.openCareerId = function () { this.hubTab = 'office'; return oc.apply(this, arguments); };
  /* les objets du bureau */
  const ha = G.hubAct;
  G.hubAct = function (x) {
    if (typeof x === 'string' && x.slice(0, 4) === 'off:') {
      const id = x.slice(4), go = Office.GO[id];
      if (id === 'garage') { this.hideHub(); this.showGarage(); return; }
      if (id === 'presser') return ha.call(this, 'press');
      if (go) { this.hubTab = go[0]; if (go[1]) this.hubSubTab[go[0]] = go[1]; this.renderHub(); $('hubBody').scrollTop = 0; }
      return;
    }
    return ha.apply(this, arguments);
  };
}

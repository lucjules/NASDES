'use strict';
/* =====================================================================
   15zl. ACCUEIL · le garage éclairé (refonte R7)
   Derrière les tuiles de l'accueil, ta voiture (celle de la dernière carrière ou de la course rapide, avec sa livrée)
   tourne lentement dans un box de garage : sol clair et brillant, murs sombres, néons au plafond, servantes d'outils,
   pile de pneus, marquage au sol. Petite scène à part, dessinée à la place de la scène de course tant que l'accueil
   est ouvert (Game.render) : l'accueil s'ouvre sans attendre le circuit et coûte moins cher à dessiner.
   R6 : l'ancienne navigation du hub Histoire est retirée ; R7 : plus aucune surcouche dans ce fichier.
   ===================================================================== */
const Showroom = (() => {
  let sc = null, cam = null, car = null, sig = '', spin = 0, last = 0;
  /* finitions 6 : le garage de l'écurie (sa voiture de carrière, ses couleurs, son nom, un écran de chrono, trois mécaniciens) */
  let prev = null, crew = null, bandM = null, signCv = null, signTex = null, tvCv = null, tvTex = null, dressSig = '';
  let deco = null, tier = '', tierSig = '', floorM = null, padM = null, wallM = null, chestM = null, rubM = null, canopyM = null;
  const lam = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0x000000 });
  function build() {
    sc = new THREE.Scene(); sc.background = new THREE.Color(0x0a0e1a); sc.fog = new THREE.Fog(0x0a0e1a, 24, 60);
    cam = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 120);
    sc.add(new THREE.HemisphereLight(0xc8d4f0, 0x1a1d26, 0.55 * LUX));
    const key = new THREE.DirectionalLight(0xfff4e0, 0.9 * LUX); key.position.set(-5, 10, 7); sc.add(key);
    const rim = new THREE.DirectionalLight(0x6fa8ff, 0.45 * LUX); rim.position.set(6, 4, -8); sc.add(rim);
    const warm = new THREE.PointLight(0xffc870, 1.2 * LUX, 14, 2); warm.position.set(0, 4.2, 2.5); sc.add(warm);
    /* sol : béton peint clair, marquage jaune du box */
    floorM = lam(0x3a4152); padM = lam(0x566078); const lineM = lam(0xffc400, 0x3a2c00);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorM); floor.rotation.x = -Math.PI / 2; sc.add(floor);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 11), padM); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.005; sc.add(pad);
    for (const x of [-3.8, 3.8]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 11), lineM); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.01, 0); sc.add(l); }
    /* murs du box : fond et côtés, plinthe sombre */
    const D = deco = { walls: [], rods: [] }, grp = () => { const g = new THREE.Group(); sc.add(g); return g; };
    wallM = lam(0x2b3552);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(22, 9), wallM); back.position.set(0, 4.5, -7); sc.add(back); D.walls.push(back);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), wallM); w.rotation.y = -s * Math.PI / 2; w.position.set(s * 9, 4.5, 0); sc.add(w); D.walls.push(w); }
    bandM = lam(0xffc400, 0x2a2000); const band = D.band = new THREE.Mesh(new THREE.PlaneGeometry(22, 0.3), bandM); band.position.set(0, 1.4, -6.98); sc.add(band);
    /* néons du plafond (deux rangées de plus dans le garage d'usine) */
    const neonM = new THREE.MeshBasicMaterial({ color: 0xf4f7ff }), neonG = new THREE.BoxGeometry(5, 0.08, 0.22);
    D.neons = grp(); for (const z of [-3, 0.5, 4]) { const n = new THREE.Mesh(neonG, neonM); n.position.set(0, 7.2, z); D.neons.add(n); }
    /* servantes d'outils (rouges à l'atelier, graphite à l'usine), piles de pneus (sous couvertures chauffantes à l'usine) */
    chestM = lam(0xb3262c); D.chests = grp();
    for (const x of [-6.6, -4.9]) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.7), chestM); t.position.set(x, 0.55, -6.5); D.chests.add(t); const top = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.06, 0.72), lam(0x9aa3b5)); top.position.set(x, 1.13, -6.5); D.chests.add(top); }
    const tire = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 18); rubM = lam(0x15171c); D.tires = grp();
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(tire, rubM); t.position.set(6.2, 0.15 + i * 0.31, -5.6); D.tires.add(t); }
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(tire, rubM); t.position.set(7.1, 0.15 + i * 0.31, -4.6); D.tires.add(t); }
    D.panels = grp(); for (const x of [-6, -2, 2, 6]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 4.2), new THREE.MeshBasicMaterial({ color: 0xdfe8ff })); p.position.set(x, 4.3, -6.96); D.panels.add(p); }          // panneaux lumineux du fond
    /* enseigne au nom de l'écurie et écran de chrono (dessinés dans des toiles, redessinés quand la carrière ou la langue change) */
    signCv = document.createElement('canvas'); signCv.width = 1024; signCv.height = 160; signTex = new THREE.CanvasTexture(signCv); signTex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.53), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })); sign.position.set(-2.4, 2.05, -6.95); sc.add(sign);          // juste au-dessus de la bande : dans le champ de la caméra (en haut à droite de l'accueil)
    tvCv = document.createElement('canvas'); tvCv.width = 512; tvCv.height = 288; tvTex = new THREE.CanvasTexture(tvCv); tvTex.colorSpace = THREE.SRGBColorSpace;
    /* écran de chrono suspendu au plafond (posé sur un pied au paddock), derrière la voiture, tourné vers la caméra */
    const dark = lam(0x2a2f3a), mon = new THREE.Group(); mon.position.set(-4.1, 2.55, -3.4); mon.rotation.y = 0.6; mon.scale.setScalar(1.3); sc.add(mon); D.mon = mon;
    const bez = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.1, 0.08), lam(0x0b0d12)); mon.add(bez);
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.0125), new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false })); tv.position.z = 0.045; mon.add(tv);
    for (const x of [-0.6, 0.6]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.04, 4.5, 0.04), dark); r.position.set(x, 2.8, -0.02); mon.add(r); D.rods.push(r); }          // tiges jusqu'au plafond
    D.pole = new THREE.Group(); mon.add(D.pole);
    const pl = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.0, 0.07), dark); pl.position.set(0, -1.05, -0.06); D.pole.add(pl);
    const ft = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.7), dark); ft.position.set(0, -1.52, -0.06); D.pole.add(ft);
    buildPaddock(D, grp(), dark); buildFactory(D, grp(), dark, neonG, neonM);
    crew = Fig.pool(4); crew.add(sc);
  }
  /* paddock de kart (et des catégories pour rire) : la nuit, sous la tente de l'écurie, devant son camion, projecteurs au loin */
  function buildPaddock(D, g, dark) {
    D.paddock = g;
    const truck = new THREE.Mesh(new THREE.BoxGeometry(14, 3.4, 2.4), lam(0x161b26)); truck.position.set(0, 1.95, -8.25); g.add(truck);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.26, 2.2), lam(0x0b0d12)); skirt.position.set(0, 0.13, -8.25); g.add(skirt);
    canopyM = new THREE.MeshLambertMaterial({ color: 0xffc400, side: THREE.DoubleSide });
    /* auvent accroché au flanc du camion, deux pieds devant : la voiture dessous, la caméra dehors */
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6, 0.05, 8.4), canopyM); roof.position.set(0, 3.15, -2.8); g.add(roof);
    const fv = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.3), canopyM); fv.position.set(0, 2.98, 1.4); g.add(fv);
    for (const x of [-1, 1]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 0.3), canopyM); v.rotation.y = Math.PI / 2; v.position.set(x * 3, 2.98, -2.8); g.add(v); }
    const alu = lam(0xb9c0cc);
    for (const x of [-2.95, 2.95]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.15, 0.06), alu); l.position.set(x, 1.575, 1.35); g.add(l); }
    /* table pliante, jerrican, pneus de kart empilés */
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 0.8), lam(0xe8ebf0)); top.position.set(-5.6, 0.74, -6.1); g.add(top);
    for (const x of [-6.35, -4.85]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.7), alu); l.position.set(x, 0.36, -6.1); g.add(l); }
    const can = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.18), lam(0xc8202a)); can.position.set(-4.2, 0.22, -6.3); g.add(can);
    const kt = new THREE.CylinderGeometry(0.15, 0.15, 0.13, 14), rub = lam(0x15171c);
    for (const [x, z, n] of [[-3.3, -6.4, 6], [-2.9, -6.0, 4]]) for (let i = 0; i < n; i++) { const t = new THREE.Mesh(kt, rub); t.position.set(x, 0.065 + i * 0.135, z); g.add(t); }
    /* mâts d'éclairage du paddock, au loin */
    const head = new THREE.MeshBasicMaterial({ color: 0xfff1c4 });
    for (const [x, z] of [[-14, -16], [7, -19], [-26, -4]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 9, 0.16), dark); p.position.set(x, 4.5, z); g.add(p);
      const h = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.3), head); h.position.set(x, 9, z + 0.2); g.add(h);
    }
  }
  /* garage d'usine (GT, endurance, monoplaces, Grand Prix, hypercars) : sol clair, bureau des ingénieurs avec ses écrans de télémétrie */
  function buildFactory(D, g, dark, neonG, neonM) {
    D.factory = g;
    for (const x of [-5.5, 5.5]) for (const z of [-3, 0.5, 4]) { const n = new THREE.Mesh(neonG, neonM); n.position.set(x, 7.2, z); g.add(n); }
    const desk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.05, 0.8), lam(0x1c2230)); desk.position.set(-1.4, 0.76, -6.45); g.add(desk);
    for (const x of [-3.0, 0.2]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.74, 0.7), dark); l.position.set(x, 0.37, -6.45); g.add(l); }
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const x = cv.getContext('2d');
    x.fillStyle = '#060a12'; x.fillRect(0, 0, 256, 160); x.strokeStyle = 'rgba(120,140,170,.25)'; x.lineWidth = 1;
    for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(0, i * 40); x.lineTo(256, i * 40); x.stroke(); }
    [['#ffd23f', 0.9, 0], ['#39d98a', 1.7, 1.3], ['#4da3ff', 2.6, 2.1], ['#ff5d73', 0.5, 0.7]].forEach(([c, f, ph], k) => {
      x.strokeStyle = c; x.lineWidth = 2; x.beginPath();
      for (let i = 0; i <= 64; i++) { const u = i / 64, y = 18 + k * 36 + Math.sin(u * 6.28 * f + ph) * 12 + Math.sin(u * 31 + k) * 3; i ? x.lineTo(u * 256, y) : x.moveTo(0, y); }
      x.stroke();
    });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), bz = lam(0x0b0d12);
    for (const [px, ry] of [[-2.45, 0.25], [-1.4, 0], [-0.35, -0.25]]) {
      const m = new THREE.Group(); m.position.set(px, 1.12, -6.6); m.rotation.y = ry; g.add(m);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.6, 0.04), bz); m.add(b);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5625), scr); s.position.z = 0.022; m.add(s);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), dark); st.position.set(0, -0.42, -0.03); m.add(st);
    }
  }
  /* l'ambiance du garage selon la catégorie : paddock (kart, catégories pour rire), atelier (ovales, terre, rallycross), usine (circuits haut de gamme) */
  function tierOf(cat) { return !cat ? 'shop' : cat.fun || cat.id === 'kart' ? 'paddock' : cat.eco >= 1.3 ? 'factory' : 'shop'; }
  function setTier(t, ti) {
    const k = t + '|' + ti.body; if (k === tierSig) return; tierSig = k; tier = t;
    const D = deco, pd = t === 'paddock', fx = t === 'factory';
    for (const w of D.walls) w.visible = !pd;
    D.neons.visible = D.panels.visible = D.chests.visible = D.tires.visible = !pd;
    D.paddock.visible = pd; D.factory.visible = fx; D.pole.visible = pd; D.mon.position.y = pd ? 2.0 : 2.55;          // au paddock, plus bas : sous l'auvent
    for (const r of D.rods) r.visible = !pd;
    D.band.scale.x = pd ? 14 / 22 : 1;
    floorM.color.setHex(pd ? 0x23262d : fx ? 0x7d8494 : 0x3a4152); padM.color.setHex(pd ? 0x343840 : fx ? 0xa6adbb : 0x566078);
    wallM.color.setHex(fx ? 0x8d96a6 : 0x2b3552); chestM.color.setHex(fx ? 0x20262f : 0xb3262c);
    rubM.color.setHex(fx ? ti.body : 0x15171c); canopyM.color.setHex(ti.body);
    sc.background.setHex(pd ? 0x060a14 : 0x0a0e1a); sc.fog.color.copy(sc.background);
  }
  /* ---------- l'écurie ---------- */
  const hx = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);
  const lumN = (n) => (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  function latest() { try { const L = Save.careers(); return L && L[0] && L[0].driver ? L[0] : null; } catch (e) { return null; } }
  function teamInfo(G, c) {
    /* un pilote de carrière court toujours pour une écurie, même en fin de contrat (avant d'en signer un autre) */
    const team = c && typeof TEAMS !== 'undefined' ? Ecuries.of(G.root, c) : null, P = G.root && G.root.meta && G.root.meta.paint;
    let body = P ? (P.bc >= 0 ? P.bc : PAINTS[P.c].c) : 0xffc400, acc = P ? (P.ac >= 0 ? P.ac : ACCENTS[P.a]) : 0x111827;
    if (team) { body = team.body; acc = team.acc; if (Math.abs(lumN(body) - lumN(acc)) < 0.3) acc = lumN(body) > 0.45 ? 0x161b2e : 0xf2f4f7; }
    const who = c && c.driver && c.driver.name ? c.driver.name : T('Toi');
    return { team, body, acc, name: team ? team.name : c ? T('Écurie {n}', { n: who }) : 'OVALIA', cat: c ? CAT[c.cat] || CAT.stock : null };
  }
  function fit(x, s, w) { s = String(s); while (s.length > 1 && x.measureText(s).width > w) s = s.slice(0, -2) + '…'; return s; }
  function drawSign(ti) {
    const x = signCv.getContext('2d'), W = 1024, H = 160, col = hx(ti.body);
    x.fillStyle = '#10141f'; x.fillRect(0, 0, W, H);
    x.fillStyle = col; x.fillRect(0, 0, 26, H); x.fillRect(W - 26, 0, 26, H); x.fillRect(0, H - 10, W, 10);
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = 'italic 900 78px sans-serif'; x.fillText(fit(x, ti.name.toUpperCase(), W - 120), W / 2, 98);
    if (ti.cat) { x.fillStyle = '#aab3c5'; x.font = 'bold 26px sans-serif'; x.fillText(T(ti.cat.name).toUpperCase(), W / 2, 138); }
    signTex.needsUpdate = true;
  }
  function drawTv(G, c, ti) {
    const x = tvCv.getContext('2d'), W = 512, H = 288, ink = lumN(ti.body) > 0.55 ? '#0b1020' : '#ffffff';
    x.fillStyle = '#05070c'; x.fillRect(0, 0, W, H);
    x.fillStyle = hx(ti.body); x.fillRect(0, 0, W, 36);
    x.fillStyle = ink; x.textAlign = 'left'; x.font = 'italic 900 20px sans-serif'; x.fillText(fit(x, ti.name.toUpperCase(), 300), 14, 25);
    x.textAlign = 'right'; x.font = 'bold 15px sans-serif'; x.fillText(c ? T('SAISON {s}', { s: c.season }) : T('COURSE RAPIDE'), W - 14, 24);
    x.textAlign = 'left';
    if (c) {
      const n = Career.races(c);
      x.fillStyle = '#8f9bb0'; x.font = 'bold 13px sans-serif'; x.fillText(c.summary ? T('BILAN DE LA SAISON') : T('PROCHAINE COURSE'), 14, 60);
      let v = ''; try { v = c.summary ? '' : T(Career.venue(c).name); } catch (e) {}
      x.fillStyle = '#ffffff'; x.font = 'bold 26px sans-serif'; x.fillText(fit(x, v || T('Saison {s}', { s: c.season }), 340), 14, 90);
      x.textAlign = 'right'; x.fillStyle = '#ffd23f'; x.font = 'bold 15px sans-serif'; x.fillText(T('MANCHE {a}/{b}', { a: Math.min(c.round + 1, n), b: n }), W - 14, 88);
      /* classement : les cinq premiers, et le joueur s'il est plus loin */
      let st = []; try { st = Career.standings(c); } catch (e) {}
      const me = st.findIndex((r) => r.id === 0), rows = st.slice(0, 5).map((r, i) => [i, r]);
      if (me >= 5) rows.push([me, st[me]]);
      x.textAlign = 'left'; x.fillStyle = '#8f9bb0'; x.font = 'bold 13px sans-serif'; x.fillText(T('CHAMPIONNAT'), 14, 122);
      rows.forEach(([i, r], k) => {
        const y = 146 + k * 23, mine = r.id === 0, name = mine ? (c.driver && c.driver.name) || T('Toi') : c.drivers && c.drivers[r.id] ? c.drivers[r.id].name : '#' + r.id;
        if (mine) { x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(8, y - 17, W - 16, 22); }
        x.fillStyle = mine ? hx(ti.body) : (Meta.team(Meta.teamOf(r.id, c)) || TEAMS[0]).col;          // audit 8 (lot A3) : couleur de l'écurie du pilote x.fillRect(48, y - 14, 5, 16);
        x.fillStyle = '#ffffff'; x.font = 'bold 15px sans-serif'; x.textAlign = 'right'; x.fillText(String(i + 1), 38, y);
        x.textAlign = 'left'; x.font = (mine ? 'bold ' : '') + '15px sans-serif'; x.fillText(fit(x, name, 300), 62, y);
        x.textAlign = 'right'; x.font = 'bold 15px sans-serif'; x.fillText(T('{p} pts', { p: r.p }), W - 16, y);
      });
    } else {
      const q = Save.quick && Save.quick.last; let tn = '', cn = '';
      try { tn = T(TRACKS[q.track].name); cn = T((CAT[q.cat] || CAT.stock).name); } catch (e) {}
      x.fillStyle = '#8f9bb0'; x.font = 'bold 13px sans-serif'; x.fillText(T('DERNIÈRE COURSE RAPIDE'), 14, 64);
      x.fillStyle = '#ffffff'; x.font = 'bold 28px sans-serif'; x.fillText(fit(x, tn, 480), 14, 100); x.fillStyle = '#ffd23f'; x.font = 'bold 18px sans-serif'; x.fillText(cn, 14, 130);
      x.fillStyle = '#8f9bb0'; x.font = '15px sans-serif'; x.fillText(T('Lance une carrière : ton écurie t\'attend ici.'), 14, 250);
    }
    tvTex.needsUpdate = true;
  }
  function dress(G, c, ti) {
    const s = I18N.lang + '|' + ti.name + '|' + ti.body + '|' + (c ? c.id + ':' + c.season + ':' + c.round + ':' + (c.summary ? 1 : 0) + ':' + JSON.stringify(c.table || {}).length : 'q:' + JSON.stringify(Save.quick && Save.quick.last ? [Save.quick.last.track, Save.quick.last.cat] : []));
    if (s === dressSig) return; dressSig = s;
    bandM.color.setHex(ti.body); bandM.emissive.setHex(ti.body).multiplyScalar(0.18);
    drawSign(ti); drawTv(G, c, ti);
  }
  /* course rapide : la catégorie choisie, à tes couleurs, ou à celles de l'écurie pour laquelle tu cours */
  function quickInfo(G) {
    const q = Save.quick.last, i = G.qTab === 'race' ? G.quickTeam() : -1, t = i >= 0 ? Meta.team(i) : null, ti = teamInfo(G, null);
    ti.cat = CAT[q.cat] || CAT.stock;
    if (t) { ti.team = t; ti.ti = i; ti.name = T(t.name); ti.body = t.body; ti.acc = Math.abs(lumN(t.body) - lumN(t.acc)) < 0.3 ? (lumN(t.body) > 0.45 ? 0x161b2e : 0xf2f4f7) : t.acc; }
    return ti;
  }
  function quickCar(G, ti) { build1(G, 'q|', (DISC[ti.cat.disc] || DISC.stock).body || 'stock', G.root.meta.paint.num, ti, ti.team ? ti.ti : -1); }
  /* la voiture de la carrière en cours (sa catégorie, son numéro, les couleurs de l'écurie sous contrat) ; elle remplace la copie de la voiture de course */
  function careerCar(G, c, ti) {
    const kind = (DISC[(CAT[c.cat] || CAT.stock).disc] || DISC.stock).body || 'stock', num = c.driver && c.driver.num != null ? c.driver.num : 24;
    build1(G, 'c|' + c.id, kind, num, ti, Patron.on(c) ? -1 : c.team);
  }
  /* team : l'écurie dont on montre le modèle (05s-modeles.js), −1 : la voiture du joueur */
  function build1(G, tag, kind, num, ti, team) {
    const lv = Object.assign(G.playerLivery(kind), { mdl: team >= 0 ? Modeles.ofTeam(kind, team) : Modeles.own(G, kind) }), s = tag + '|' + kind + '|' + num + '|' + ti.body + '|' + ti.acc + '|' + JSON.stringify(lv);
    if (car && s === sig) return;
    drop(); sig = s;
    prev = new Car({ num, color: ti.body, accent: ti.acc }); rebuildCar(prev, kind, lv); prev.brakeMesh.visible = false;
    car = prev.group; place();
  }
  function drop() {
    if (car) sc.remove(car);
    if (prev) { prev.bodyMesh.geometry.dispose(); prev.decals.geometry.dispose(); prev = null; }
    car = null;
  }
  function place() {
    sc.add(car); car.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(car), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    car.position.set(-c.x, -box.min.y + 0.02, -c.z); car.userData.L = Math.max(2.5, sz.length()); car.userData.size = sz;
  }
  /* trois mécaniciens aux couleurs de l'écurie : un à genoux à la roue avant (du côté opposé à la caméra : il cachait le numéro), un avec sa tablette derrière la voiture, un à la servante */
  function poseCrew(t, ti, reduce) {
    if (!crew) return;
    const S = car && car.userData.size, hw = S ? S.x / 2 : 1, hl = S ? S.z / 2 : 2.3, suit = ti.body, pants = 0x1b2130, cap = ti.acc, m = reduce ? 0 : 1, br = Math.sin(t * 1.3) * 0.02 * m;
    crew.set(0, { x: -hw - 0.55, z: hl * 0.62, yaw: Math.PI / 2, hip: 0.5, lean: 0.3, lL: -1.45, lR: 0.15, kR: 1.55, aL: -1.15 + Math.sin(t * 3.1) * 0.14 * m, aR: -1.0 - Math.sin(t * 3.1 + 1) * 0.14 * m, suit, pants, helm: -1, capCol: cap, skin: 0xc99a74 });
    crew.set(1, { x: -hw - 0.85, z: -hl * 0.3, yaw: Math.PI / 2 + 0.35, lean: 0.06 + br, aL: -0.95, aR: -0.95, eL: 1.35, eR: 1.35, out: 0.12, look: 0.35 + Math.sin(t * 0.4) * 0.1 * m, suit, pants, helm: -1, capCol: cap, skin: 0xe8c4a0 });
    crew.set(2, { x: -5.75, z: -5.7, yaw: Math.PI + 0.2 * Math.sin(t * 0.25) * m, lean: 0.3 + br, aL: -0.75, aR: -0.6, suit, pants, helm: -1, capCol: cap, skin: 0x9b6b48 });
    crew.flush();
  }
  /* la voiture du joueur, copiée (géométrie et livrée partagées) ; recopiée quand la livrée ou le véhicule change */
  function syncCar(G) {
    const p = G.player; if (!p || !p.group) return;
    const s = (p._paintSig || '') + '|' + (p.kind || 'stock') + '|' + p.num;
    if (car && s === sig) return;
    drop();
    sig = s; car = p.group.clone(true); car.position.set(0, 0, 0); car.rotation.set(0, 0, 0);
    car.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } if (o === p.brakeMesh) o.visible = false; });
    /* R11 : une carrosserie à squelette (roues qui braquent, WheelRig) clonée garde les os de la voiture de course et se dessinerait là-bas :
       on remontre la carrosserie simple qu'elle remplace */
    const sk = []; car.traverse((o) => { if (o.isSkinnedMesh) sk.push(o); });
    for (const s of sk) { s.visible = false; const n = s.geometry.attributes.position.count; car.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.visible && o.geometry.attributes.position && o.geometry.attributes.position.count === n) o.visible = true; }); }
    if (car.children[0]) car.children[0].rotation.set(0, 0, 0);
    place();
  }
  const qside = (w) => { const e = document.querySelector('#quick.stage .qside'); return e ? e.offsetWidth / Math.max(1, innerWidth) * w : 0; };
  /* dessine le garage à la place de la scène de course ; vrai si dessiné */
  function render(G) {
    const qk = G.quickOpen && !Garage.on(G), hb = G.hubOpen && G.hubTab === 'home' && !Garage.on(G), ml = G.m2Open && G.m2Scr === 'multi' && !Garage.on(G); if (!(G.titleOpen || qk || hb || ml || Garage.on(G)) || !G.renderer) return false;          // R11 : aussi derrière le garage (panneau Personnaliser) ; derrière la course rapide, l'écran principal de la carrière et le menu En ligne (ta livrée, celle que voient les autres)
    if (!sc) build();
    const R = G.renderer, now = performance.now(), dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    const reduce = G.profile && G.profile.opt && G.profile.opt.motion;
    /* à l'accueil : la voiture de la dernière carrière ; au garage (Personnaliser) : la voiture qu'on modifie */
    const cr = Garage.on(G) || qk || ml ? null : hb ? G.career : latest(), ti = qk ? quickInfo(G) : teamInfo(G, cr);
    if (qk) quickCar(G, ti); else if (cr) careerCar(G, cr, ti); else syncCar(G);
    const q = Save.quick && Save.quick.last;
    setTier(Garage.on(G) ? 'shop' : tierOf(cr ? ti.cat : q && CAT[q.cat]), ti);
    dress(G, cr, ti); poseCrew(now / 1000, ti, reduce);
    spin += dt * (reduce ? 0 : 0.18);
    const L = car ? car.userData.L : 4.5, a = 0.65 + 0.35 * Math.sin(spin), r = L * 1.75 + 3;          // va-et-vient lent, toujours de trois quarts avant
    const size = R.getSize(new THREE.Vector2()), asp = size.x / Math.max(1, size.y), wide = asp >= 1.2;
    if (Garage.on(G)) Garage.camera(cam, L, size, dt, reduce); else {
    cam.aspect = asp; cam.position.set(Math.sin(a) * r, 1.6 + L * 0.2, Math.cos(a) * r);
    cam.lookAt(0, 0.7, 0); cam.fov = wide ? 32 : qk ? 60 : 46;
    const px = !wide ? 0 : qk ? qside(size.x) / 2 : hb ? -size.x * 0.09 : 0;          // course rapide : au milieu de la place laissée par le panneau de droite
    cam.setViewOffset(size.x, size.y, px, size.y * (wide ? (hb ? 0.09 : 0.07) : qk ? (document.querySelector('#quick .qmdl') ? 0.27 : 0.235) : hb ? 0 : 0.04), size.x, size.y);          // un peu au-dessus du milieu : la barre et les boutons sont en bas
    cam.updateProjectionMatrix(); }
    const sh = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(null); R.render(sc, cam); R.shadowMap.enabled = sh;
    return true;
  }
  return { render, get scene() { return sc; }, get car() { return car; }, get crew() { return crew; }, get tier() { return tier; }, get sig() { return sig; }, tierOf, teamOf: teamInfo, info: (G) => teamInfo(G, latest()) };
})();

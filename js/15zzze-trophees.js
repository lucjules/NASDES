'use strict';
/* =====================================================================
   15zzze. SALLE DES TROPHÉES : les coupes, les trophées et les records du joueur, exposés en 3D
   - Tout : le premier écran. Une page simple, à plat : ton niveau, tes étoiles, une carte par catégorie, les trophées du jeu, les carrières arrêtées.
   Une pièce dessinée à la place de la scène de course (comme le bureau et le garage de l'accueil), trois murs :
   - Coupes : une coupe par saison finie sur le podium du championnat, par série parallèle, par coupe de discipline, et une par
     catégorie où tu as gagné des courses ; les titres des carrières effacées restent (compteurs communs, meta.cs) ;
   - Trophées : rangés page par page : ceux du jeu (ACH), puis ceux de chaque catégorie (13t-niveau.js), par famille de voitures ; la forme dit la rareté, ceux qui manquent sont des ombres ;
   - Records : les compteurs du pilote, les records du contre-la-montre, les records de piste battus en carrière.
   Rien n'est enregistré ici : tout est relu dans la sauvegarde à chaque ouverture. La pièce est jetée à la fermeture (mémoire des téléphones).
   Entrées : la pastille en haut de l'accueil, et le bouton de la Vitrine (QG › Statistiques). L'écran d'où l'on vient reste ouvert dessous, caché.
   On parcourt un mur en glissant, on s'approche d'un objet en le touchant ou avec ‹ › (clavier et manette : 15zzg-nav.js).
   ===================================================================== */
const TrophyRoom = (() => {
  const W = 11, D = 10.4, H = 7, PAGE = 24, TABS = [['all', 'Tout'], ['cups', 'Coupes'], ['ach', 'Trophées'], ['rec', 'Records']];
  const METAL = [0, 0xd08a4e, 0xd5dce6, 0xffd45e, 0xa9e4f5], RARE = ['', 'Bronze', 'Argent', 'Or', 'Platine'];
  let open = false, data = null, sc = null, cam = null, st = 'all', page = 0, sel = -1, pan = 0, yaw = 0, last = 0, snap = true, drag = null, area = null, walls = {}, pick = null, back = null;
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4();

  /* ---------- données : tout vient de la sauvegarde ---------- */
  const catName = (id) => T(CAT[id] ? CAT[id].name : ''), divName = (cat, i) => T(Career.divOf(cat, i).name);
  function cups(meta, careers) {
    const L = [], left = {}; let nLeft = 0;
    for (const k in meta.cs) for (let d = 0; d < 3; d++) { const n = meta.cs[k].titles[d] || 0; if (n && CAT[k]) { left[k + ':' + d] = n; nLeft += n; } }
    for (const c of careers) {
      const who = Career2.nameOf(c), S = (c.dc && c.dc.seasons) || [];
      for (const h of c.hist) {
        const s = S.find((x) => x.season === h.season), cat = s && CAT[s.cat] ? s.cat : c.cat, k = cat + ':' + h.div;
        if (h.rank === 1) { nLeft--; if (left[k]) left[k]--; }
        if (h.rank <= 3) L.push({ shape: 3, metal: 4 - h.rank, w: 1000 - h.rank * 300 + h.div * 60, size: 1 + h.div * 0.1, name: h.rank === 1 ? T('Champion · {d}', { d: divName(cat, h.div) }) : T('{r} du championnat · {d}', { r: ord(h.rank), d: divName(cat, h.div) }), sub: catName(cat),
          lines: [T('Saison {s}', { s: h.season }) + ' · ' + who, T('{p} pts', { p: h.pts }) + (s ? ' · ' + T('Victoires') + ' : ' + s.wins : '')], plate: 'S' + h.season });
      }
      for (const x of (c.inv && c.inv.h) || []) {          // épreuves sur invitation (13p-epreuves.js) : une coupe par podium
        const ev = EPREUVE[x.id], r = x.m || x.r; if (r >= 1 && r <= 3) L.push({ shape: 2, metal: 4 - r, w: 640 - r * 100 + (x.m ? 20 : 0), size: 1, name: T(ev.cup), sub: T(ev.name), tag: T('Épreuve sur invitation'), lines: [T('Saison {s}', { s: x.s }) + ' · ' + who, ord(r) + (x.m ? ' · ' + T(ev.mini.name) : '')], plate: 'S' + x.s });
      }
      for (const p of c.parHist || []) if (p.rank >= 1 && p.rank <= 3) L.push({ shape: 2, metal: 4 - p.rank, w: 560 - p.rank * 100, size: 0.95, name: T('Série {k}', { k: catName(p.cat) }), sub: T('Série parallèle'), tag: catName(p.cat), lines: [T('Saison {s}', { s: p.s }) + ' · ' + who, ord(p.rank)], plate: 'S' + p.s });
    }
    /* titres d'une carrière effacée, ou sortis des 60 dernières saisons : le compteur commun les garde */
    for (const k in left) { const n = Math.min(left[k], nLeft); if (n <= 0) continue; nLeft -= n; const [cat, d] = k.split(':'); L.push({ shape: 3, metal: 3, w: 690 + d * 60, size: 1 + d * 0.1, name: T('Champion · {d}', { d: divName(cat, +d) }), sub: catName(cat), lines: [T(n > 1 ? '{n} titres d\'une ancienne carrière' : '{n} titre d\'une ancienne carrière', { n })], plate: '×' + n }); }
    for (const { id } of DISCIPLINES) { const k = 'cup:' + id, m = Math.max(meta.medals[k] || 0, (meta.cups && meta.cups[id] && meta.cups[id].best) || 0); if (m) L.push({ shape: 2, metal: m, w: 300 + m * 20, size: 0.95, name: T('Coupe') + ' · ' + T(DISC[id].name), sub: T('Coupe de discipline'), tag: T(DISC[id].name), lines: [T('Médaille : {m}', { m: T(RARE[m]) })], plate: T(RARE[m]) }); }
    for (const k in meta.cs) { const s = meta.cs[k]; if (s.wins > 0 && CAT[k]) L.push({ shape: 1, metal: 3, w: 100 + Math.min(99, s.wins), size: 0.95, name: T('Victoires en carrière'), sub: catName(k), lines: [T('Victoires') + ' : ' + s.wins + ' · ' + T('Podiums') + ' : ' + s.podiums, T('Courses') + ' : ' + s.races], plate: '×' + s.wins }); }
    return L.sort((a, b) => b.w - a.w);
  }
  function trophies(meta) {
    const L = [];
    for (const [fid, fname] of ACH_FAM) for (const a of ACH) { const [f, r] = achMeta(a.id); if (f !== fid) continue; const ok = !!meta.ach[a.id]; L.push({ id: a.id, fam: fid, fname: T(fname), shape: r, metal: r, ok, name: T(a.name), sub: T(fname) + ' · ' + T(RARE[r]), lines: [T(a.desc), ok ? T('Gagné') : (Ach.progress(meta, a.id) || T('Pas encore gagné'))] }); }
    return L;
  }
  /* les pages du mur des trophées : [nom, couleur, trophées] ; le jeu d'abord, puis une page par famille de voitures */
  const achPages = (meta) => [[T('Général'), '#ffd23f', trophies(meta)]].concat(CAT_FAMS.map((f) => [T(f[1]), f[2], Progres.famKeys(f).flatMap((k) => Progres.rows(meta, k))]));
  function records(G, meta, careers) {
    const c = meta.cnt, u = G.profile.opt.units ? [2.23694, 'mph'] : [3.6, 'km/h'], L = [], nb = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, I18N.lang === 'en' ? ',' : '\u00a0');
    for (const [n, v, tx] of [['Victoires', nb(c.wins), 'Toutes courses confondues'], ['Podiums', nb(c.podiums), 'Toutes courses confondues'], ['Courses', nb(c.races), 'Départs pris'], ['Tours courus', nb(c.laps), 'Toutes courses confondues'], ['Dépassements', nb(c.passes), 'Toutes courses confondues'], ['Vitesse de pointe', c.vmax > 0 ? nb(c.vmax * u[0]) + ' ' + u[1] : '—', 'La plus haute atteinte en course']])
      L.push({ stat: 1, big: v, name: T(n), sub: v, lines: [T(tx)] });
    const laps = [], tt = Save.quick.tt || {};
    for (const k in tt) { const [ck, tr] = k.split(':'), cat = Epoques.catOf(ck), nm = catName(cat) + (ck !== cat ? ' · ' + T(Epoques.get(cat, ck).name) : ''); if (!CAT[cat] || !TRACKS[tr]) continue; const m = meta.medals[ttKey(k)] || (ck === cat ? ttMedal(tt[k].t, tr, cat, 0) : 0); laps.push({ tr, big: fmtTime(tt[k].t), metal: m, name: T(TRACKS[tr].name), sub: fmtTime(tt[k].t) + ' · ' + nm, tag: nm, lines: [T('Contre-la-montre') + (m ? ' · ' + T('Médaille : {m}', { m: T(RARE[m]) }) : '')] }); }
    const old = Save.quick.ttOld || {};          // records d'avant la nouvelle conduite (12-save.js)
    for (const k in old) { const [ck, tr] = k.split(':'), cat = Epoques.catOf(ck), nm = catName(cat); if (CAT[cat] && TRACKS[tr]) laps.push({ tr, big: fmtTime(old[k].t), metal: 0, name: T(TRACKS[tr].name), sub: fmtTime(old[k].t) + ' · ' + nm, tag: nm, lines: [T('Contre-la-montre') + ' · ' + T('avec l\'ancienne conduite')] }); }
    for (const q of careers) for (const tr in q.records) { const r = q.records[tr]; if (r.you && TRACKS[tr]) laps.push({ tr, big: fmtTime(r.t), metal: 0, name: T(TRACKS[tr].name), sub: fmtTime(r.t) + ' · ' + catName(q.cat), tag: catName(q.cat), lines: [T('Record de piste en carrière') + ' · ' + T('Saison {s}', { s: r.season }), Career2.nameOf(q)] }); }
    laps.sort((a, b) => a.name.localeCompare(b.name));
    return { list: L.concat(laps), laps: laps.length };
  }
  function read(G) {
    const meta = G.root.meta, careers = Save.careers().filter((c) => c && c.started).concat(Save.hall), R = records(G, meta, careers), achP = achPages(meta), ach = achP.flatMap((p) => p[2]);          // une carrière arrêtée garde son palmarès (13u-palmares.js)
    return { cups: cups(meta, careers), ach, achP, rec: R.list, laps: R.laps, got: ach.filter((a) => a.ok).length };
  }

  /* ---------- matières et formes ---------- */
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c) => srgbTex(new THREE.CanvasTexture(c));
  /* métal poli sans reflet calculé : une boule éclairée peinte une fois (matcap), teintée par la couleur de chaque objet */
  function metalTex() {
    const c = cv(256, 256), x = c.getContext('2d'); let g = x.createLinearGradient(0, 0, 256, 0);          // bandes verticales : les tubes lumineux d'un studio, étirés le long de la coupe
    for (const [p, v] of [[0, 60], [0.1, 120], [0.2, 250], [0.3, 255], [0.38, 170], [0.52, 128], [0.66, 165], [0.76, 235], [0.82, 150], [0.92, 80], [1, 130]]) g.addColorStop(p, 'rgb(' + v + ',' + v + ',' + v + ')');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    g = x.createLinearGradient(0, 0, 0, 256); for (const [p, a] of [[0, 'rgba(255,255,255,.75)'], [0.3, 'rgba(255,255,255,.15)'], [0.5, 'rgba(0,0,0,0)'], [0.85, 'rgba(0,0,0,.3)'], [1, 'rgba(0,0,0,.5)']]) g.addColorStop(p, a); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    return tex(c);
  }
  /* plusieurs formes en une seule géométrie (un appel de dessin par forme, quel que soit le nombre d'objets) */
  function merge(list) {
    const p = [], n = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); if (g !== g0) g.dispose(); g0.dispose(); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return o;
  }
  /* hauteur 1, posées sur leur socle (0 à 0,14) : 1 vase · 2 coupe · 3 coupe à anses · 4 grande coupe à couvercle et étoile */
  function shape(k) {
    /* profil arrondi entre le pied et le bord (les deux premiers points et les deux derniers restent droits) */
    const lathe = (pts) => { const V = pts.map(([a, b]) => new THREE.Vector2(a, b)), n = V.length; return new THREE.LatheGeometry([V[0]].concat(new THREE.SplineCurve(V.slice(1, n - 2)).getPoints(26), V.slice(n - 2)), 28); }, G = [];
    const ear = (r, y, s) => { for (const e of [-1, 1]) { const h = new THREE.TorusGeometry(s, 0.024, 8, 16, Math.PI * 1.15); h.rotateZ(e > 0 ? -Math.PI * 0.575 : Math.PI * 0.425); h.translate(e * r, y, 0); G.push(h); } };
    if (k === 1) G.push(lathe([[0, 0.14], [0.17, 0.14], [0.16, 0.18], [0.06, 0.24], [0.05, 0.36], [0.12, 0.44], [0.21, 0.62], [0.235, 0.84], [0.215, 0.84], [0.19, 0.64], [0, 0.5]]));
    else if (k === 2) G.push(lathe([[0, 0.14], [0.19, 0.14], [0.17, 0.19], [0.05, 0.25], [0.035, 0.4], [0.07, 0.44], [0.035, 0.48], [0.06, 0.54], [0.25, 0.68], [0.32, 0.9], [0.3, 0.9], [0.23, 0.71], [0, 0.6]]));
    else if (k === 3) { G.push(lathe([[0, 0.14], [0.19, 0.14], [0.18, 0.18], [0.06, 0.24], [0.04, 0.36], [0.085, 0.4], [0.05, 0.44], [0.13, 0.52], [0.24, 0.68], [0.27, 1], [0.25, 1], [0.21, 0.7], [0, 0.56]])); ear(0.25, 0.8, 0.12); }
    else {
      G.push(lathe([[0, 0.14], [0.19, 0.14], [0.18, 0.18], [0.07, 0.23], [0.045, 0.33], [0.09, 0.37], [0.05, 0.41], [0.15, 0.48], [0.24, 0.6], [0.26, 0.78], [0.28, 0.79], [0.26, 0.82], [0.14, 0.9], [0.03, 0.93], [0.02, 0.96], [0, 0.96]])); ear(0.25, 0.66, 0.11);
      const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i & 1 ? 0.045 : 0.105; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      const e = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); e.translate(0, 1.04, -0.015); G.push(e);
    }
    return merge(G);
  }
  function fit(x, s, w) { s = String(s); if (x.measureText(s).width <= w) return s; while (s.length > 1 && x.measureText(s + '…').width > w) s = s.slice(0, -1); return s.trim() + '…'; }

  /* ---------- la pièce : trois murs ; dans le repère d'un mur, x va le long, y monte, z vient vers la pièce ---------- */
  function build() {
    sc = new THREE.Scene(); sc.background = new THREE.Color(0x05070d); cam = new THREE.PerspectiveCamera(48, 16 / 9, 0.05, 60);
    sc.add(new THREE.HemisphereLight(0xdfe6f5, 0x3a3230, 0.6 * LUX)); const key = new THREE.DirectionalLight(0xfff2dc, 0.45 * LUX); key.position.set(1, 5, 3); sc.add(key);
    const glow = (() => { const c = cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(150,180,255,.34)'); g.addColorStop(1, 'rgba(150,180,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); })();
    const plane = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), wallM = lam(0x1d2740), gold = new THREE.MeshBasicMaterial({ color: 0xffd23f });
    const fl = plane(W, D, lam(0x232a3a)); fl.rotation.x = -Math.PI / 2; sc.add(fl); const ce = plane(W, D, lam(0x10141f)); ce.rotation.x = Math.PI / 2; ce.position.y = H; sc.add(ce);
    const front = plane(W, H, wallM); front.position.set(0, H / 2, D / 2); front.rotation.y = Math.PI; sc.add(front);
    walls = {};
    for (const [id, x, z, ry, len, dep] of [['cups', 0, -D / 2, 0, W, D], ['ach', -W / 2, 0, Math.PI / 2, D, W], ['rec', W / 2, 0, -Math.PI / 2, D, W]]) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; sc.add(g); g.updateMatrixWorld(true);
      const w = plane(len, H, wallM); w.position.y = H / 2; g.add(w); const b = plane(len, 0.05, gold); b.position.set(0, 0.14, 0.01); g.add(b);
      for (let i = -1; i <= 1; i++) { const p = plane(4.4, 4.2, glow); p.position.set(i * len * 0.31, 2.3, 0.015); g.add(p); const q = plane(4, 3, glow); q.rotation.x = -Math.PI / 2; q.position.set(i * len * 0.31, 0.012, 1.6); g.add(q); }
      walls[id] = { g, len, dep, items: null, box: null };
    }
    const M = { matcap: metalTex() }; M.metal = new THREE.MeshMatcapMaterial({ matcap: M.matcap }); M.off = lam(0x5a6890); M.base = lam(0x12161f); M.wood = lam(0x2b3450); M.led = new THREE.MeshBasicMaterial({ color: 0xffe2ad });
    sc.userData.M = M; sc.userData.geo = [0, 1, 2, 3, 4].map((k) => (k ? shape(k) : new THREE.CylinderGeometry(0.21, 0.24, 0.14, 24).translate(0, 0.07, 0)));
  }
  /* les objets d'un mur en lots (une forme = un appel de dessin) ; P : { x, y, z, s, shape, metal, ok } */
  function batch(g, P) {
    const M = sc.userData.M, geo = sc.userData.geo, col = new THREE.Color();
    const put = (gm, mat, L, tint) => { if (!L.length) return; const m = new THREE.InstancedMesh(gm, mat, L.length); L.forEach((p, i) => { m.setMatrixAt(i, _m.makeScale(p.s, p.s, p.s).setPosition(p.x, p.y, p.z)); if (tint) m.setColorAt(i, col.setHex(METAL[p.metal])); }); m.frustumCulled = false; g.add(m); };
    put(geo[0], M.base, P, false);
    for (let k = 1; k <= 4; k++) { put(geo[k], M.metal, P.filter((p) => p.shape === k && p.ok !== false), true); put(geo[k], M.off, P.filter((p) => p.shape === k && p.ok === false), false); }
  }
  const clear = (g) => { if (!g) return; g.removeFromParent(); g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.isMesh && !sc.userData.geo.includes(o.geometry)) o.geometry.dispose(); if (o.userData.tex) { o.userData.tex.dispose(); o.material.dispose(); } }); };
  const sign = (g, txt, x, y, z, w, h, o) => { o = o || {}; const px = 128, c = cv(Math.round((w / h) * px), px), q = c.getContext('2d'); if (o.bg) { q.fillStyle = o.bg; q.fillRect(0, 0, c.width, px); } q.fillStyle = o.ink || '#ffffff'; q.textBaseline = 'middle'; q.textAlign = o.left ? 'left' : 'center'; q.font = (o.font || 'italic 900') + ' ' + Math.round(px * (o.k || 0.7)) + 'px "Barlow Condensed",sans-serif'; q.fillText(fit(q, txt, c.width - 16), o.left ? 8 : c.width / 2, px * 0.54); return pic(g, c, x, y, z, w, h); };
  function pic(g, c, x, y, z, w, h) { const t = tex(c); t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.userData.tex = t; m.position.set(x, y, z); g.add(m); return m; }
  const box = (g, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };

  /* mur du fond : trois gradins de huit coupes, une plaque devant chacune */
  function wallCups(g, L) {
    const M = sc.userData.M, P = [], n = L.length, rows = [L.slice(0, 8), L.slice(8, 16), L.slice(16, 24)], c = cv(1024, 6 * 128), q = c.getContext('2d');
    sign(g, T('COUPES'), 0, 3.25, 0.03, 4, 0.5);
    [1.86, 1.12, 0.38].forEach((y, r) => { const z = 0.35 + r * 0.72; box(g, 9.2, y, 0.72, M.wood, 0, y / 2, z); box(g, 9.2, 0.03, 0.02, M.led, 0, y - 0.015, z + 0.37); });
    rows.forEach((R, r) => R.forEach((o, i) => {
      const k = r * 8 + i, x = (i - (R.length - 1) / 2) * 1.02, y = [1.86, 1.12, 0.38][r], z = 0.53 + r * 0.72, s = 0.58 * o.size, cx = (k % 4) * 256, cy = ((k / 4) | 0) * 128;
      P.push({ x, y, z, s, shape: o.shape, metal: o.metal, h: s, o });
      q.fillStyle = '#e8c877'; q.fillRect(cx, cy, 256, 128); q.fillStyle = '#15120a'; q.textAlign = 'center'; q.font = '800 40px "Barlow Condensed",sans-serif'; q.fillText(fit(q, o.tag || o.sub, 240), cx + 128, cy + 52); q.font = '700 36px "Barlow Condensed",sans-serif'; q.fillText(fit(q, o.plate, 240), cx + 128, cy + 100);
    }));
    if (!n) { P.push({ x: 0, y: 1.86, z: 0.38, s: 0.8, shape: 3, metal: 3, ok: false, h: 0.8, o: { name: T('Ta première coupe'), sub: '', lines: [T('Finis une saison sur le podium, ou gagne une course en carrière : ta coupe sera exposée ici.')] } }); }
    else {          // les plaques : un seul maillage, une seule toile
      const t = tex(c), pg = []; t.anisotropy = 4;
      P.forEach((p, k) => { const e = new THREE.PlaneGeometry(0.4, 0.2), uv = e.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, ((k % 4) + uv.getX(i)) / 4, 1 - (((k / 4) | 0) + 1 - uv.getY(i)) / 6); e.translate(p.x, p.y - 0.14, p.z + 0.19); pg.push(e); });
      const o = new THREE.BufferGeometry(), a = [], u = [], ix = []; pg.forEach((e, k) => { a.push(...e.attributes.position.array); u.push(...e.attributes.uv.array); ix.push(...[...e.index.array].map((i) => i + k * 4)); e.dispose(); });
      o.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); o.setIndex(ix); const m = new THREE.Mesh(o, new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.userData.tex = t; g.add(m);
    }
    batch(g, P); return { P, w: n ? Math.max(4, Math.min(8, n) * 1.02 + 0.3) : 4, y0: [1.4, 0.7, 0][Math.max(0, Math.min(3, Math.ceil(n / 8)) - 1)], y1: 3.6 };
  }
  /* mur de gauche : les étagères, famille après famille */
  function wallAch(g, L, title) {
    const M = sc.userData.M, N = L.length > 60 ? 16 : 10, dx = 0.58, P = [], heads = []; let row = 0, col = 0, fam = '';
    for (const o of L) {
      if (o.fam !== fam) { if (col) col++; if (col > N - 4) { col = 0; row++; } fam = o.fam; heads.push({ row, col, o }); }
      if (col >= N) { col = 0; row++; }
      P.push({ row, col: col++, o });
    }
    const n = row + 1, dy = Math.min(0.66, 3.6 / n), y0 = 0.45, s = Math.min(0.42, dy * 0.66), top = y0 + n * dy, X = (c) => (c - (N - 1) / 2) * dx, w = N * dx + 0.2;
    sign(g, title, 0, top + 0.22, 0.03, 3.4, 0.36);
    for (let r = 0; r < n; r++) { const y = y0 + (n - 1 - r) * dy; box(g, w, 0.035, 0.42, M.wood, 0, y - 0.018, 0.22); box(g, w, 0.012, 0.012, M.led, 0, y + dy - 0.05, 0.03); }
    for (const s1 of [-1, 1]) box(g, 0.05, n * dy + 0.1, 0.42, M.wood, s1 * (w / 2 + 0.025), y0 + (n * dy) / 2 - 0.03, 0.22);
    for (const p of P) Object.assign(p, { x: X(p.col), y: y0 + (n - 1 - p.row) * dy, z: 0.22, s, h: s, shape: p.o.shape, metal: p.o.metal, ok: p.o.ok });
    for (const h of heads) { const a = L.filter((o) => o.fam === h.o.fam); sign(g, h.o.fname + '  ' + a.filter((o) => o.ok).length + '/' + a.length, X(h.col) - dx / 2 + 1.02, y0 + (n - 1 - h.row) * dy - 0.06, 0.445, 2, 0.13, { left: 1, k: 0.86, font: '800', ink: '#ffd23f', bg: '#1a2136' }); }
    batch(g, P); return { P, w, y0: 0.2, y1: Math.max(2.5, top + 0.45) };
  }
  /* mur de droite : le tableau des records, une plaque par compteur et par tour ; toutes sur la même toile */
  function wallRec(g, L) {
    const cw = 340, ch = 188, c = cv(cw * 6, ch * 4), x = c.getContext('2d'), P = [], pw = 1.42, ph = pw * ch / cw, F = '"Barlow Condensed",sans-serif';
    const n = Math.max(1, Math.ceil(L.length / 6)), yT = 3.3;
    sign(g, T('RECORDS'), 0, 3.72, 0.03, 4, 0.5);
    L.forEach((o, i) => {
      const cx = (i % 6) * cw, cy = ((i / 6) | 0) * ch;
      x.save(); x.translate(cx, cy); x.beginPath(); x.rect(6, 6, cw - 12, ch - 12); x.fillStyle = o.stat ? '#ffd23f' : '#121a2e'; x.fill(); x.clip(); x.textAlign = 'left';
      if (o.stat) { x.fillStyle = '#15120a'; x.font = '700 34px ' + F; x.fillText(fit(x, o.name, cw - 40), 20, 48); let f = 92; do x.font = 'italic 900 ' + f + 'px ' + F; while (x.measureText(o.big).width > cw - 44 && (f -= 6) > 40); x.fillText(o.big, 20, 144); }
      else {
        x.fillStyle = hex6(METAL[o.metal] || 0x3a4766); x.fillRect(6, 6, 10, ch - 12);
        x.save(); x.translate(cw - 122, 74); x.scale(0.68, 0.68); x.strokeStyle = '#7f8fb5'; x.lineWidth = 7; x.lineJoin = 'round'; try { x.stroke(new Path2D(TRACK_SVG[o.tr] || '')); } catch (e) { /* tracé absent : la plaque reste lisible */ } x.restore();
        x.fillStyle = '#ffffff'; x.font = '700 32px ' + F; x.fillText(fit(x, o.name, cw - 48), 30, 48); x.fillStyle = '#ffd23f'; x.font = 'italic 900 72px ' + F; x.fillText(o.big, 30, 116); x.fillStyle = '#aab3c5'; x.font = '600 28px ' + F; x.fillText(fit(x, o.tag, 180), 30, 158);
      }
      x.restore();
      P.push({ x: ((i % 6) - 2.5) * (pw + 0.06), y: yT - ph / 2 - ((i / 6) | 0) * (ph + 0.04), z: 0.05, h: 0, r: ph, o });
    });
    pic(g, c, 0, yT - (4 * (ph + 0.04)) / 2 + 0.02, 0.05, 6 * (pw + 0.06), 4 * (ph + 0.04));
    if (!data.laps) sign(g, T('Bats un temps en contre-la-montre : il s\'affichera ici.'), 0, yT - ph - 0.5, 0.06, 7, 0.24, { font: '700', ink: '#aab3c5' });
    return { P, w: 6 * (pw + 0.06) + 0.2, y0: yT - Math.max(2, n) * (ph + 0.04) - 0.1, y1: 4 };
  }
  /* les pages d'un mur : ses objets, paquet par paquet */
  const sheets = (id) => { if (id === 'ach') return data.achP.map((p) => p[2]); const L = data[id] || [], o = [L.slice(0, PAGE)]; for (let i = PAGE; i < L.length; i += PAGE) o.push(L.slice(i, i + PAGE)); return o; };
  const pages = (id) => sheets(id).length, wall = () => walls[st] || walls.cups;          // l'écran « Tout » est posé devant le mur des coupes
  const first = () => sheets(st).slice(0, page).reduce((a, p) => a + p.length, 0);          // rang du premier objet de la page
  /* (re)monte un mur ; seul le mur affiché tourne ses pages, les autres restent sur la première */
  function fill(id) {
    const w = walls[id]; clear(w.items); const g = w.items = new THREE.Group(); w.g.add(g);
    const pg = id === st ? page : 0, L = sheets(id)[pg];
    w.box = (id === 'cups' ? wallCups : id === 'ach' ? wallAch : wallRec)(g, L, id === 'ach' ? (pg ? T('TROPHÉES') + ' · ' + data.achP[pg][0] : T('TROPHÉES')).toUpperCase() : ''); g.updateMatrixWorld(true);
  }

  /* ---------- écran ---------- */
  function dom() {
    let e = $('troom'); if (e) return e;
    e = document.createElement('div'); e.id = 'troom'; e.setAttribute('role', 'dialog');
    e.innerHTML = '<div class="scrhead"><div class="back" id="trBack" role="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></div><div class="trh"><h2 id="trTitle"></h2><div class="hsub2" id="trSub"></div></div><div class="qtabs" id="trTabs" role="tablist"></div></div><div class="trall" id="trAll"></div><div class="trfoot" id="trFoot"></div>';
    document.body.appendChild(e);
    e.addEventListener('pointerdown', (ev) => {
      const b = ev.target.closest('[data-tr],#trBack'); ev.stopPropagation();
      if (b) { ev.preventDefault(); if (b.id === 'trBack') close(); else act(b.dataset.tr); return; }
      if (ev.target.closest('.trfoot,.trall') || drag || st === 'all') return;
      drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, pan, yaw, far: false }; try { e.setPointerCapture(ev.pointerId); } catch (x) { /* pointeur déjà parti */ }
    });
    e.addEventListener('click', (ev) => { const b = ev.target.closest('[data-tra]'); if (b) act(b.dataset.tra, b); });          // page « Tout » : elle défile, donc au relâché
    e.addEventListener('pointermove', (ev) => {
      if (!drag || ev.pointerId !== drag.id) return; const dx = ev.clientX - drag.x;
      if (Math.hypot(dx, ev.clientY - drag.y) > 8) drag.far = true; if (!drag.far) return;
      if (sel >= 0 && st !== 'rec') yaw = clamp(drag.yaw - dx * 0.006, -1, 1); else if (sel < 0) pan = drag.pan - dx * drag0();
    });
    const up = (ev) => { if (!drag || ev.pointerId !== drag.id) return; const d = drag; drag = null; if (ev.type === 'pointerup' && !d.far) hit(ev.clientX, ev.clientY); };
    e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
    return e;
  }
  /* l'écran « Tout » : ce que tu as gagné, d'un coup d'œil */
  const bar = (k, c) => '<i class="tabar"' + (c ? ' style="--c:' + c + '"' : '') + '><u style="width:' + Math.round(clamp(k, 0, 1) * 100) + '%"></u></i>';
  function allHtml(G) {
    const m = G.root.meta, a = Progres.at(m.lv | 0), nx = Progres.next(a.n), D = data, L = Save.hall, cup = tic('trophy'), P = D.achP;
    let h = '<div class="tahead"><div class="talv"><small>' + T('NIVEAU DE JOUEUR') + '</small><b>' + a.n + '</b>' + bar(a.need ? a.in / a.need : 1) + '<span>' + (nx ? T('Au niveau {n} : {x}', { n: nx[0], x: escH(Progres.lotName(nx)) }) : T('Niveau maximum : tout est débloqué.')) + '</span></div>' +
      '<div class="tast"><small>' + T('ÉTOILES') + '</small><b>★ ' + Progres.stars(m) + '</b><span>' + T('Gagnées partout, sauf en carrière. Elles achètent des karts, des tenues et des éditions, au garage.') + '</span></div></div>';
    h += '<div class="tagrid">' + [['ach:0', T('Trophées du jeu'), P[0][2].filter((x) => x.ok).length + ' / ' + P[0][2].length, P[0][2].filter((x) => x.ok).length / P[0][2].length], ['tab:cups', T('Coupes'), D.cups.length], ['tab:rec', T('Records'), D.laps], ['', T('Éditions'), Editions.n + ' / ' + Object.keys(Editions.L).length, Editions.n / Object.keys(Editions.L).length]].map((x) => '<div class="tac"' + (x[0] ? ' data-tra="' + x[0] + '" role="button"' : '') + '><b>' + x[1] + '</b><em>' + x[2] + '</em>' + (x[3] == null ? '' : bar(x[3])) + '</div>').join('') + '</div>';
    CAT_FAMS.forEach((f, i) => {
      const K = Progres.famKeys(f), T0 = P[i + 1][2];
      h += '<h3 style="--c:' + f[2] + '">' + escH(T(f[1])) + '<small>' + T0.filter((x) => x.ok).length + ' / ' + T0.length + '</small></h3><div class="tagrid">' + K.map((k) => { const t = Progres.tier(m, k), c = (m.ct && m.ct[k]) || [0, 0]; return '<div class="tac" style="--c:' + f[2] + '" data-tra="ach:' + (i + 1) + ':' + k + '" role="button"><b>' + escH(Progres.keyName(k)) + '</b><span class="tacs" aria-label="' + T('{n} trophées sur {m}', { n: t, m: 4 }) + '">' + [1, 2, 3, 4].map((q) => '<i class="t' + q + (t >= q ? ' on' : '') + '">' + cup + '</i>').join('') + '</span><small>' + (c[0] ? T(c[1] > 1 ? '{w} victoires en {n} courses' : '{w} victoire en {n} courses', { w: c[1], n: c[0] }) : T('Pas encore courue')) + '</small></div>'; }).join('') + '</div>';
    });
    if (L.length) h += '<h3>' + T('Carrières arrêtées') + '<small>' + L.length + '</small></h3><div class="tagrid">' + L.map((c) => '<div class="tac ended"><b>' + escH(c.driver.name) + '</b><small>' + escH(T(CAT[c.cat].name)) + ' · ' + T(c.season > 1 ? '{n} saisons' : '{n} saison', { n: c.season }) + '</small><small>' + T('Victoires') + ' : ' + c.totals.wins + ' · ' + T('Titres') + ' : ' + c.totals.titles + '</small><div class="chip" data-tra="forget:' + c.id + '" role="button">' + T('Retirer') + '</div></div>').join('') + '</div>';
    return h;
  }
  /* mètres de mur par pixel glissé, à la distance de la caméra */
  const drag0 = () => (pick ? (2 * pick.dist * Math.tan((cam.fov * Math.PI) / 360)) / innerHeight : 0.01);
  function head() {
    const A = $('trAll'), all = st === 'all'; A.classList.toggle('on', all); $('trFoot').classList.toggle('off', all); const ah = all ? allHtml(Game) : ''; if (A._h !== ah) { A._h = ah; A.innerHTML = ah; }
    $('trTitle').textContent = T('SALLE DES TROPHÉES'); $('troom').setAttribute('aria-label', T('Salle des trophées')); $('trBack').setAttribute('aria-label', T('Retour'));
    $('trSub').textContent = [T(data.cups.length > 1 ? '{n} coupes' : '{n} coupe', { n: data.cups.length }), T('{n} trophées sur {m}', { n: data.got, m: data.ach.length }), T(data.laps > 1 ? '{n} records' : '{n} record', { n: data.laps })].join(' · ');
    $('trTabs').innerHTML = TABS.map(([id, t]) => '<div class="qtab' + (id === st ? ' on' : '') + '" data-tr="tab:' + id + '" role="tab" aria-selected="' + (id === st) + '">' + T(t) + '</div>').join('');
  }
  const count = () => Math.max(1, data[st].length);          // mur vide : la coupe à gagner reste un objet
  function foot() {
    if (st === 'all') { $('trFoot').innerHTML = ''; area = null; return; }
    const P = walls[st].box.P, o = sel >= 0 && P[sel] ? P[sel].o : null, i = first() + sel, arrow = (d, t) => '<div class="chip trgo" data-tr="step:' + d + '" role="button" aria-label="' + T(t) + '">' + (d < 0 ? '‹' : '›') + '</div>';
    const h = o ? '<b>' + escH(o.name) + '</b>' + (o.sub ? '<em>' + escH(o.sub) + '</em>' : '') + o.lines.map((l) => '<span>' + escH(l) + '</span>').join('') : st === 'ach' ? '<div class="chips trpg">' + data.achP.map((p, j) => '<div class="chip' + (j === page ? ' on' : '') + '" data-tr="ach:' + j + '" role="button">' + escH(p[0]) + ' <small>' + p[2].filter((x) => x.ok).length + '/' + p[2].length + '</small></div>').join('') + '</div>' : '<span>' + T('Touche un objet pour t\'en approcher, glisse pour longer le mur.') + (pages(st) > 1 ? ' ' + T('Page {a} sur {b}', { a: page + 1, b: pages(st) }) : '') + '</span>';
    $('trFoot').innerHTML = arrow(-1, 'Objet précédent') + '<div class="trcard' + (o ? ' on' : '') + (o && o.ok === false ? ' off' : '') + '" aria-live="polite">' + h + (o ? '<small>' + (i + 1) + ' / ' + count() + '</small>' : '') + '</div>' + arrow(1, 'Objet suivant') + (o ? '<div class="chip" data-tr="all" role="button">' + T('Tout le mur') + '</div>' : '');
    area = null;
  }
  function setPage(p) { if (p === page) return; page = p; fill(st); }
  function select(i) { sel = i; yaw = 0; if (i >= 0) pan = walls[st].box.P[i].x; foot(); }
  function act(a, el) {
    const [k, v, v2] = a.split(':');
    if (k === 'tab' && v !== st) { if (page) { page = 0; fill(st); } st = v; pan = -99; sel = -1; head(); foot(); }
    else if (k === 'ach') { if (st !== 'ach') act('tab:ach'); setPage(clamp(+v, 0, data.achP.length - 1)); pan = -99; select(v2 ? data.achP[page][2].findIndex((o) => o.fam === v2) : -1); }
    else if (k === 'forget') {          // deux appuis : on ne retire pas un palmarès par erreur
      if (!el || !(performance.now() - el._t < 5000)) { if (el) { el._t = performance.now(); el.textContent = T('Retirer pour de bon ?'); } return; }
      Save.forgetHall(v); relang(Game); return;
    }
    else if (k === 'all') select(-1);
    else if (k === 'step') { const n = count(), f = first(); let i = sel < 0 ? (+v > 0 ? f : f + walls[st].box.P.length - 1) : (f + sel + +v + n) % n, p = 0; const S = sheets(st); while (p < S.length - 1 && i >= S[p].length) i -= S[p++].length; setPage(p); select(i); }
    else return;
    const t = $('troom').querySelector('[data-tr="' + a + '"]'); if (t && Nav.dev !== 'mouse' && Nav.dev !== 'touch') Nav.focus(t, false);          // clavier, manette : le bouton redessiné reste choisi
  }
  /* l'objet le plus proche du doigt (les petites coupes se touchent mieux ainsi qu'avec un rayon) */
  function hit(x, y) {
    const w = walls[st], r = Game.renderer.domElement.getBoundingClientRect(); let best = -1, bd = Infinity;
    w.box.P.forEach((p, i) => {
      const s = p.h || p.r; _v.set(p.x, p.y + p.h / 2, p.z).applyMatrix4(w.g.matrixWorld); const d3 = _v.distanceTo(cam.position); _v.project(cam); if (_v.z > 1) return;
      const px = (s / 2 / (d3 * Math.tan((cam.fov * Math.PI) / 360))) * (r.height / 2), dx = Math.max(0, Math.abs(r.left + ((_v.x + 1) / 2) * r.width - x) - px * (p.r ? 1.8 : 0.6)), dy = Math.max(0, Math.abs(r.top + ((1 - _v.y) / 2) * r.height - y) - px), d = Math.hypot(dx, dy);
      if (d < bd) { bd = d; best = i; }
    });
    if (best >= 0 && bd < 22) select(best); else if (sel >= 0) select(-1);
  }
  function show(G, tab) {
    if (open || !G.renderer) return; data = read(G); st = TABS.some((t) => t[0] === tab) ? tab : 'all'; page = 0; sel = -1; pan = -99; yaw = 0; snap = true; last = 0; drag = null; pos.set(0, 0, 0);
    open = true; back = document.activeElement; dom().classList.add('on'); document.body.classList.add('troom'); build(); for (const id in walls) fill(id); head(); foot();
    if (document.fonts && document.fonts.load) Promise.all(['italic 900', '800', '700', '600'].map((w) => document.fonts.load(w + ' 40px "Barlow Condensed"'))).then(() => { if (open) { for (const id in walls) fill(id); } }, () => {});          // toiles redessinées avec la police du jeu, si elle arrive après
  }
  function close() {
    if (!open) return; open = false; $('troom').classList.remove('on'); document.body.classList.remove('troom'); drag = null;
    for (const id in walls) clear(walls[id].items);
    sc.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); const u = sc.userData; u.geo.forEach((g) => g.dispose()); u.M.matcap.dispose(); for (const k in u.M) if (u.M[k].isMaterial) u.M[k].dispose();
    sc = null; walls = {}; data = null; pick = null; if (back && back.isConnected && Nav.dev !== 'mouse' && Nav.dev !== 'touch') Nav.focus(back, false); back = null;
  }
  function relang(G) { if (!open) return; data = read(G); for (const id in walls) fill(id); if (!wall().box.P[sel]) sel = -1; head(); foot(); }

  /* ---------- dessin ---------- */
  function render(G) {
    if (!open || !G.renderer) return false;
    const R = G.renderer, size = R.getSize(new THREE.Vector2()), asp = size.x / Math.max(1, size.y), w = wall(), B = w.box, now = performance.now(), dt = last ? Math.min(0.1, (now - last) / 1000) : 0, still = !!(G.profile.opt && G.profile.opt.motion); last = now;
    /* la place libre entre l'en-tête et la carte du bas : l'objet se cadre au milieu, quelle que soit la taille de l'écran */
    const k = innerWidth + 'x' + innerHeight; if (!area || area.k !== k) { const a = $('troom').querySelector('.scrhead').getBoundingClientRect(), b = $('trFoot').getBoundingClientRect(); area = { k, top: a.bottom / innerHeight, bot: st === 'all' ? 1 : b.top / innerHeight }; }
    const free = Math.max(0.3, area.bot - area.top), mid = (area.top + area.bot) / 2;
    cam.fov = asp >= 1.2 ? 48 : 58; cam.aspect = asp; const tan = Math.tan((cam.fov * Math.PI) / 360), max = w.dep - 0.5;
    let x, y, dist, z0;
    if (sel >= 0) { const p = B.P[sel], s = p.h ? p.h * 1.5 : p.r * 1.15; x = p.x; y = p.y + p.h / 2; z0 = p.z; dist = Math.max(s / (2 * tan * free), ((p.h ? p.h * 1.3 : p.r * 2) / (2 * tan * asp))) + (p.h ? 0.15 : 0); }
    else {
      const dh = (B.y1 - B.y0) / (2 * tan * free), dw = B.w / (2 * tan * asp); dist = clamp(dw > max - 0.6 ? dh : Math.max(dh, dw), 2, max - 0.6);          // écran étroit : le mur remplit la hauteur et se parcourt en glissant
      z0 = 0.6; y = (B.y0 + B.y1) / 2;
      const lim = Math.max(0, B.w / 2 - dist * tan * asp); pan = clamp(pan, -lim, lim); x = pan;
    }
    pick = { dist };
    const a = sel >= 0 ? yaw : 0; _v.set(x, y, z0).applyMatrix4(w.g.matrixWorld);
    const e = snap || still ? 1 : 1 - Math.exp(-dt * (drag ? 18 : 6)), tgt = _v.clone(); _v.set(x + Math.sin(a) * dist, y + (sel >= 0 && B.P[sel].h ? dist * 0.12 : 0), z0 + Math.cos(a) * dist).applyMatrix4(w.g.matrixWorld);
    pos.lerp(_v, e); look.lerp(tgt, e); snap = false; for (const id in walls) if (walls[id] === w) walls[id].items.visible = true; else if (pos.distanceTo(_v) < 0.4) walls[id].items.visible = false;          // arrivé devant un mur : les meubles des autres ne mordent pas sur l'image
    cam.position.copy(pos); cam.lookAt(look);
    cam.setViewOffset(size.x, size.y, 0, (0.5 - mid) * size.y, size.x, size.y); cam.updateProjectionMatrix();
    const sh = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(null); R.render(sc, cam); R.shadowMap.enabled = sh;
    return true;
  }
  return { show, close, render, relang, read, act, get open() { return open; }, get data() { return data; }, get state() { return { st, page, sel, pages: data ? pages(st) : 0 }; }, get scene() { return sc; }, get camera() { return cam; }, get walls() { return walls; } };
})();

/* ---------- branchements ---------- */
{
  const G = Game;
  const sr = Showroom.render; Showroom.render = function (g) { return TrophyRoom.render(g) || sr.apply(this, arguments); };
  /* Échap (sans bouton choisi) ferme la salle ; Entrée ne lance pas la carrière cachée dessous */
  const oe = G.onEnter; G.onEnter = function () { if (TrophyRoom.open) return; return oe.apply(this, arguments); };
  const rl = G.relang; G.relang = function () { const r = rl.apply(this, arguments); TrophyRoom.relang(this); return r; };
  /* accueil : la pastille en haut, à côté du compte (visible aussi sur téléphone, où les liens du bas sont masqués) */
  const hb = G.homeBar;
  G.homeBar = function () {
    const r = hb.apply(this, arguments), el = $('tTop'); if (!el || !this.root) return r;
    let b = $('hbTro'); if (!b) { b = document.createElement('div'); b.id = 'hbTro'; b.setAttribute('role', 'button'); }
    const m = this.root.meta, n = ACH.filter((a) => m.ach[a.id]).length + Progres.total(m), all = ACH.length + 4 * Progres.keys().length, st = Progres.stars(m), lab = T('Salle des trophées'), h = tic('trophy') + '<span>' + n + '</span><em>★ ' + st + '</em>';
    b.title = lab; b.setAttribute('aria-label', lab + ', ' + T('{n} trophées sur {m}', { n, m: all }) + ', ' + T('{n} étoiles', { n: st }) + ', ' + T('Niveau {n}', { n: Progres.level(m) })); if (b._h !== h) { b._h = h; b.innerHTML = h; }
    if (el.firstChild !== b) el.insertBefore(b, el.firstChild);
    return r;
  };
  $('tTop').addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('#hbTro')) { e.preventDefault(); TrophyRoom.show(G); } });
  /* vitrine (QG › Statistiques) : la porte de la salle */
  const vh = G.vitrineHtml; G.vitrineHtml = function () { return '<div class="btn trdoor" data-trdoor="1" role="button">' + tic('trophy') + T('ENTRER DANS LA SALLE EN 3D') + '</div>' + vh.apply(this, arguments); };
  document.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('[data-trdoor]')) { e.preventDefault(); e.stopPropagation(); TrophyRoom.show(G); } }, true);
}

Object.assign(I18N.en, {
  'SALLE DES TROPHÉES': 'TROPHY ROOM', 'Salle des trophées': 'Trophy room', 'COUPES': 'CUPS', 'RECORDS': 'RECORDS', 'Records': 'Records', 'ENTRER DANS LA SALLE EN 3D': 'ENTER THE 3D ROOM',
  '{n} coupe': '{n} cup', '{n} coupes': '{n} cups', '{n} trophées sur {m}': '{n} of {m} trophies', '{n} record': '{n} record', '{n} records': '{n} records',
  'Champion · {d}': 'Champion · {d}', '{r} du championnat · {d}': '{r} in the championship · {d}', 'Coupe de discipline': 'Discipline cup', 'Médaille : {m}': 'Medal: {m}', 'Platine': 'Platinum',
  '{n} titre d\'une ancienne carrière': '{n} title from a past career', '{n} titres d\'une ancienne carrière': '{n} titles from a past career', 'Victoires en carrière': 'Career wins',
  'Ta première coupe': 'Your first cup', 'Finis une saison sur le podium, ou gagne une course en carrière : ta coupe sera exposée ici.': 'Finish a season on the podium, or win a career race: your cup will be displayed here.',
  'Gagné': 'Earned', 'Pas encore gagné': 'Not earned yet', 'Toutes courses confondues': 'All races combined', 'Départs pris': 'Race starts', 'La plus haute atteinte en course': 'The highest reached in a race',
  'Record de piste en carrière': 'Career track record', 'Bats un temps en contre-la-montre : il s\'affichera ici.': 'Set a time in time trial: it will appear here.',
  'Touche un objet pour t\'en approcher, glisse pour longer le mur.': 'Tap an item to move closer, drag to move along the wall.', 'Page {a} sur {b}': 'Page {a} of {b}', 'Objet précédent': 'Previous item', 'Objet suivant': 'Next item', 'Tout le mur': 'Whole wall'
});

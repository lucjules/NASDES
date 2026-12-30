'use strict';
/* =====================================================================
   15s. STANDS, DÉGÂTS ET AMBIANCE (OVALIA 3 · lot 7)
   Garages, selon le niveau graphique : rien en Ultra bas · boîtes ouvertes aux couleurs des équipes en Bas · outils, pneus et un mécanicien
   immobile en Moyen · mécaniciens qui travaillent et vivent la course de leur voiture en Haut · plus de monde, écrans et lampes en Hyper · tout s'anime
   en Hyper Max (meuleuse et étincelles, écrans qui clignotent).
   Dégâts visibles (dès Bas) : pare-chocs qui pendent puis tombent, pneu crevé (coin affaissé, lambeaux de gomme, étincelles de jante),
   vapeur quand le moteur surchauffe. Dès Haut : salissures et rayures (frottements contre le mur et les autres voitures).
   Hyper Max : relief des pneus (sculptures) et du métal (peau d'orange, tôle martelée là où elle a souffert), étincelles lumineuses.
   ===================================================================== */

/* ---------- garages et équipes : construits avec le décor (docs/PUBLIC-ET-STANDS.md) ----------
   Du monde dans TOUS les stands (avant : seulement dans les garages des circuits routiers ; muret d'ovale, tentes, karting : déserts) :
   derrière le muret, un mécanicien accoudé, un chef sur le chariot d'ovale, un autre aux pneus ; le long du muret de la piste, des postes
   de chronométrage où les ingénieurs suivent la course. Chaque équipe vit la course de SA voiture (humeur, plus bas) : elle la suit des
   yeux, applaudit une place gagnée, l'appelle quand elle entre aux stands, saute de joie à l'arrivée, se prend la tête si elle abandonne. */
const Garages = (() => {
  let crew = null, people = [], lv = -1, mx = false, base = null, owners = [], moods = [];
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), SC = new THREE.Vector3(), C = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0);
  const TYRE = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 12).rotateZ(Math.PI / 2);          // pneu porté
  const at = (s, lat, y) => V.set(base.x + base.ax * (s - base.s0) + base.lx * lat, y, base.z + base.az * (s - base.s0) + base.lz * lat);
  function build(parent, LV, MAX) {
    for (let i = 0; i < people.length; i++) Fig.off(Fig.RANGES.garage[0] + i);          // garages du circuit précédent
    crew = null; people = []; lv = LV; mx = MAX; owners = []; moods = [];
    base = null;
    const PT = CFG.pit; if (LV < 0 || !PT.K || PT.none) return; const box = PitGarageDepth() > 0;          // OVALIA 4 : garages seulement pour les stands permanents des circuits routiers
    const gap = PT.gap, n = PT.count, L0 = PT.eqIn, L1 = box ? L0 + PitGarageDepth() : PT.eqOut, H = 4.3, f = Track.frame(PT.stall0, {});
    base = { s0: PT.stall0, x: f.x, z: f.z, ax: Math.sin(f.th), az: Math.cos(f.th), lx: f.lx, lz: f.lz, yaw: Math.atan2(f.lx, f.lz), L0, L1 };
    const B = new GeoBuilder(), BL = new GeoBuilder(), BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12), CYLX = new THREE.CylinderGeometry(0.5, 0.5, 1, 14).rotateZ(Math.PI / 2);
    const put = (g, s, lat, y, a, h, d, col, Bx, rot) => { Q.setFromAxisAngle(Y, base.yaw + (rot || 0)); M.compose(at(s, lat, y).clone(), Q, SC.set(a, h, d)); (Bx || B).addGeo(g, M, () => col, 0); };
    const pp = (k, role, s, lat, y, a, h, d) => { Q.setFromAxisAngle(Y, base.yaw); M.compose(at(s, lat, y).clone(), Q, SC.set(a, h, d)); PitPaint.add(k, role, M); };          // aux couleurs de la voiture de la boîte (repeint au départ)
    /* enseignes, écrans, faces de roue (04i-enseignes.js) ; mtx : même repère que put */
    const mtx = (s, lat, y, rot) => { Q.setFromAxisAngle(Y, base.yaw + (rot || 0)); return M.compose(at(s, lat, y).clone(), Q, S1); }, FLAT = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
    const edge = PT.stall0 - gap / 2, mid = PT.stall0 + (n - 1) * gap / 2, WALL = rgb(0xb8bec8), WALL2 = rgb(0x9aa2ae), FLOOR = [rgb(0xc9ccd2), rgb(0xc2c5cb)], ROOF = rgb(0x39404f);
    if (box) {
    put(BOX, mid, (L0 + L1) / 2, H + 0.2, n * gap + 0.6, 0.4, L1 - L0 + 0.6, ROOF);          // toit des boîtes
    for (let k = 0; k <= n; k++) put(BOX, edge + k * gap, (L0 + L1) / 2, H / 2, 0.24, H, L1 - L0, WALL2);          // cloisons
    for (let k = 0; k < n; k++) {
      const sk = PT.stall0 + k * gap;
      put(BOX, sk, (L0 + L1 - 0.2) / 2, 0.06, gap - 0.2, 0.12, L1 - L0 - 0.2, FLOOR[k & 1]);          // sol, jusqu'au mur du fond (avant : il le traversait, deux faces au même endroit derrière les boîtes)
      put(BOX, sk, L1 - 0.1, H / 2, gap - 0.2, H, 0.2, WALL);          // fond
      pp(k, 0, sk, L1 - 0.24, 1.0, gap - 0.3, 0.5, 0.06);          // bandeau aux couleurs de l'équipe
      pp(k, 0, sk, L0 + 0.1, H - 0.4, gap - 0.3, 0.8, 0.2); { const w = Math.min(gap * 0.7, 5); pp(k, 1, sk, L0 - 0.01, H - 0.4, w + 0.1, w / 8 + 0.08, 0.04); Enseignes.name(k, mtx(sk, L0 - 0.042, H - 0.4), w, -1); }          // enseigne au-dessus de l'ouverture
      if (LV >= 1) {          // outils et pneus
        put(BOX, sk - gap * 0.34, L1 - 0.6, 0.55, 1.1, 1.1, 0.55, rgb(0xc0392b)); put(BOX, sk - gap * 0.34, L1 - 0.6, 1.12, 1.12, 0.04, 0.57, rgb(0x2b2f36));
        for (let t = 0; t < 4; t++) put(CYL, sk + gap * 0.36, L1 - 0.7, 0.13 + t * 0.25, 0.66, 0.24, 0.66, rgb(0x1a1b1f));
        for (let t = 0; t < 3; t++) put(CYL, sk + gap * 0.36, L1 - 1.5, 0.13 + t * 0.25, 0.66, 0.24, 0.66, rgb(0x1a1b1f));
      }
      if (LV >= 2) {          // établi, nez de rechange au mur, lampes au plafond
        put(BOX, sk, L1 - 0.55, 0.9, gap * 0.3, 0.08, 0.7, rgb(0x6c7380)); for (const d of [-1, 1]) put(BOX, sk + d * gap * 0.13, L1 - 0.55, 0.45, 0.08, 0.9, 0.6, rgb(0x4a5260));
        pp(k, 1, sk - gap * 0.05, L1 - 0.24, 2.5, 2.5, 0.36, 0.08); Enseignes.name(k, mtx(sk - gap * 0.05, L1 - 0.29, 2.5), 2.4, -1); Enseignes.num(k, mtx(sk - gap * 0.36, L1 - 0.215, 2.5), 0.9, -1);
        put(BOX, sk, (L0 + L1) / 2, H - 0.12, gap * 0.6, 0.08, 0.3, [1, 0.97, 0.88], BL);
      }
      const D = L1 - L0;
      if (LV >= 1) {          // R12 : panneaux d'équipe sur les cloisons, armoires, emplacement de la voiture tracé au sol, bande de gomme sur les piles de pneus
        for (const sd of [-1, 1]) pp(k, 0, sk + sd * (gap / 2 - 0.135), L0 + D * 0.5, 2.75, 0.03, 1.1, D * 0.62);
        for (const sd of [-1, 1]) Enseignes.name(k, mtx(sk + sd * (gap / 2 - 0.16), L0 + D * 0.5, 2.75, Math.PI / 2), Math.min(D * 0.56, 5.6), sd);
        const ca = L0 + D * 0.32, cb = L1 - 0.35;
        if (cb - ca > 1) { const cs = sk - gap / 2 + 0.42; put(BOX, cs, (ca + cb) / 2, 0.5, 0.56, 1.0, cb - ca, rgb(0x2f343d)); put(BOX, cs, (ca + cb) / 2, 1.02, 0.62, 0.04, cb - ca + 0.04, rgb(0x9aa2ae)); pp(k, 1, cs + 0.285, (ca + cb) / 2, 0.86, 0.01, 0.07, cb - ca - 0.1); }
        if (D > 6.2) { const lc = L0 + 3.1, W = rgb(0xf2f4f7); for (const d of [-1, 1]) { put(BOX, sk + d * 1.15, lc, 0.125, 0.07, 0.01, 5.5, W); put(BOX, sk, lc + d * 2.72, 0.125, 2.37, 0.01, 0.07, W); } }
        for (const lt of [L1 - 0.7, L1 - 1.5]) { const y = lt === L1 - 0.7 ? 1.12 : 0.87; Enseignes.wheel((k + (lt === L1 - 0.7 ? 0 : 1)) % 3, mtx(sk + gap * 0.36, lt, y + 0.01).multiply(FLAT), 0.325, 1); }
      }
      if (LV >= 2) {          // R12 : rack de pneus (la face de la roue porte la couleur du mélange), portique à l'entrée avec écran et flexibles
        const ra = L0 + D * 0.36, rb = L1 - 2.3, rs = sk + gap / 2 - 0.5, nt = Math.floor((rb - ra) / 0.72);
        if (nt >= 2) {
          for (const y of [0.06, 0.86]) put(BOX, rs, (ra + rb) / 2, y, 0.62, 0.05, rb - ra, rgb(0x6c7380));
          for (const l of [ra, rb]) put(BOX, rs, l, 0.8, 0.06, 1.6, 0.06, rgb(0x6c7380));
          for (let r = 0; r < 2; r++) for (let i = 0; i < nt; i++) { const l = ra + 0.36 + i * 0.72, y = 0.43 + r * 0.8; put(CYLX, rs, l, y, 0.3, 0.68, 0.68, rgb(0x2b3140)); Enseignes.wheel((r + (k & 1)) % 3, mtx(rs - 0.162, l, y, Math.PI / 2), 0.335, 1); }
        }
        put(BOX, sk, L0 + 0.9, H - 0.7, gap - 0.45, 0.12, 0.3, rgb(0x4a5260));
        put(BOX, sk + gap * 0.2, L0 + 0.9, H - 1.15, 0.08, 0.8, 0.08, rgb(0x2b2f36)); put(BOX, sk + gap * 0.2, L0 + 0.9, H - 1.6, 0.8, 0.5, 0.08, rgb(0x1f2329));
        Enseignes.screen(k & 1, mtx(sk + gap * 0.2, L0 + 0.85, H - 1.6), 0.72, 0.42, -1);
        for (const d of [-0.4, -0.35]) put(BOX, sk + gap * d, L0 + 0.9, H - 1.75, 0.035, 1.9, 0.035, rgb(d < -0.38 ? 0xd62839 : 0x1a1b1f));
      }
      if (LV >= 3 && MAX) {          // moteur sur son chariot (la meuleuse travaille dessus)
        put(BOX, sk + gap * 0.18, L1 - 1.4, 0.45, 0.9, 0.5, 0.7, rgb(0x5d6470)); put(BOX, sk + gap * 0.18, L1 - 1.4, 0.95, 0.7, 0.5, 0.55, rgb(0x8c939e));
      }
    }
    }
    /* postes de chronométrage au muret de la piste (circuits avec un muret de béton) : un pour deux boîtes, auvent aux couleurs de l'équipe,
       pupitre et écrans tournés vers les ingénieurs ; ils tiennent sur 1 m, le long du muret : la voie reste libre */
    const dv = Barriers.dividerSpan && Barriers.dividerSpan(), posts = [];
    if (LV >= 1 && dv && dv.mat === 'wall') for (let k = 0; k < n; k += 2) {
      const sp = PT.stall0 + (k + (k + 1 < n ? 0.5 : 0)) * gap, l = dv.lat + dv.half; if (sp - 1.6 < dv.s0 || sp + 1.6 > dv.s1) continue; posts.push([k, sp, l]);
      put(BOX, sp, l + 0.5, 0.11, 3.0, 0.1, 0.95, rgb(0x5d6470)); put(BOX, sp, l + 0.02, 0.98, 2.9, 0.06, 0.5, rgb(0x2b2f36));
      for (const d of [-0.62, 0.62]) { put(CYL, sp + d, l + 0.6, 0.71, 0.36, 0.07, 0.36, rgb(0x23262d)); put(BOX, sp + d, l + 0.6, 0.42, 0.06, 0.54, 0.06, rgb(0x8d949e)); }          // tabourets
      for (const d of [-1.42, 1.42]) put(BOX, sp + d, l + 0.05, 1.2, 0.07, 2.3, 0.07, rgb(0xc9ced6));
      pp(k, 0, sp, l + 0.42, 2.38, 3.1, 0.08, 1.15); pp(k, 1, sp, l + 1.0, 2.31, 3.1, 0.2, 0.04);
      for (const d of [-0.95, 0, 0.95]) { put(BOX, sp + d, l + 0.02, 1.27, 0.72, 0.46, 0.05, rgb(0x1a1c20)); Enseignes.screen(d < 0 ? 2 + (k / 2 | 0) % 6 : d ? 1 : 0, mtx(sp + d, l + 0.057, 1.27), 0.66, 0.4, 1); }
      Enseignes.name(k, mtx(sp, l + 1.03, 2.31), 1.5, 1);
    }
    if (B.p.length) { const m = new THREE.Mesh(B.build(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = LV >= 2; parent.add(m); }
    if (BL.p.length) { const ml = new THREE.Mesh(BL.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); ml.material.userData.grain = true; parent.add(ml); }
    if (box && LV >= 3) {          // écrans de chronométrage
      for (let k = 0; k < n; k++) for (let i = 0; i < 2; i++) Enseignes.screen(2 + (k + i * 3) % 6, mtx(PT.stall0 + k * gap + gap * (0.24 + i * 0.13), L1 - 0.22, 1.75), 0.95, 0.56, -1);
    }
    const per = LV <= 0 ? 0 : LV === 1 ? 1 : LV === 2 ? 2 : MAX ? 4 : 3;
    if (!per) return;
    /* qui est là : garages, rôles 0 à 3 (établi, va-et-vient, voie, meuleuse) ; ailleurs 4 au muret, 5 assis sur le chariot, 6 aux pneus, 1 va-et-vient ; 7 au poste de chronométrage */
    const kind = PT.kind, deep = L1 - L0, OUT = kind === 'oval' ? [5, 4, 6] : deep >= 3.4 ? [4, 6, 1] : [4, 6], ROLE = box ? [2, 0, 1, 3] : OUT;
    for (let k = 0; k < n; k++) {
      const sk = PT.stall0 + k * gap, who = kind === 'kart' || kind === 'mower' ? Math.min(per, 2) : Math.min(per, ROLE.length);
      for (let r = 0; r < who; r++) people.push({ k, sk, role: ROLE[r], shirt: 0x2a7fd4, ph: hash2(k, r) * 6.28, sp: 0.8 + hash2(r, k) * 0.5, gap });
    }
    for (const [k, sp, l] of posts) for (let r = 0; r < Math.min(per, 2); r++) people.push({ k, sk: sp + (r ? 0.62 : -0.62), role: 7, lat: l + 0.62, shirt: 0x2a7fd4, ph: hash2(k, r + 9) * 6.28, sp: 1, gap });
    if (!people.length) return;
    if (people.length > Fig.RANGES.garage[1]) people.length = Fig.RANGES.garage[1];
    /* les mécaniciens sont des personnages articulés communs (06c-figures.js) ; seul le pneu porté reste ici */
    crew = new THREE.InstancedMesh(TYRE, new THREE.MeshLambertMaterial({ color: 0x16171b }), people.length); crew.frustumCulled = false; parent.add(crew);
    for (let i = 0; i < people.length; i++) crew.setMatrixAt(i, M3.makeScale(0, 0, 0));
    const shirts = (by) => {          // tenues aux couleurs de la voiture de la boîte
      owners = by || []; people.forEach((p) => { const c = by && by[p.k]; p.shirt = c ? c.color : [0x2a7fd4, 0x5d6470][p.k & 1]; p.acc = c ? c.accent : 0x1b2130; p.br = c && c.spo ? c.spo[0] : -1; });
      pose(t, lv < 2);
    };
    shirts(null); PitPaint.hook(shirts);
  }
  /* humeur de chaque équipe, d'après sa voiture : 'triste' (abandon), 'fete' (victoire), 'joie' (podium, place gagnée), 'appel' (elle arrive aux
     stands) ou '' ; look : la voiture passe tout près, on la suit des yeux */
  function humeur(G) {
    const PT = CFG.pit, green = G.race.state === 'green';
    for (let k = 0; k < PT.count; k++) {
      const c = owners[k], m = moods[k] || (moods[k] = { k: '', t: 0, until: 0, rank: 0, fin: false, out: false, look: null }); m.look = null; if (!c) { m.k = ''; continue; }
      if (c.absent) { m.k = ''; continue; }
      if (G.race.state === 'qualy') { m.k = ''; m.out = false; if (!c.gone && Math.abs(Track.wrapDelta(c.pj.s, PT.stall0 + k * PT.gap)) < 60) m.look = c; continue; }          // en qualifications, une voiture absente est au garage, pas abandonnée (avant : toute la voie se prenait la tête)
      if ((c.out || c.gone) && !c.finished) { if (!m.out) { m.out = true; m.t = t; } m.k = 'triste'; continue; } m.out = false;
      const ds = c.pj ? Track.wrapDelta(c.pj.s, PT.stall0 + k * PT.gap) : 1e9, v = Math.hypot(c.vx, c.vz);
      if (c.finished && !m.fin) { m.fin = true; if (c.rank <= 3) { m.k = c.rank === 1 ? 'fete' : 'joie'; m.t = t; m.until = t + (c.rank === 1 ? 20 : 9); } } else if (!c.finished) m.fin = false;
      if (Math.abs(ds) < 60) m.look = c;
      if (m.until > t) continue; m.k = '';
      if (c.pit && c.pit.stage === 'in' && !c.pit.pass && Math.abs(ds) < 220) { m.k = 'appel'; continue; }
      if (green && Math.abs(ds) < 25 && v > 8 && !c.pit) { if (m.rank && c.rank < m.rank) { m.k = 'joie'; m.t = t; m.until = t + 3; } if (c.rank) m.rank = c.rank; }          // au passage devant la boîte : une place gagnée depuis le tour d'avant
    }
  }
  const NONE = { k: '', t: 0, look: null };
  /* pose de chaque mécanicien ; t : temps ; static : Moyen (une seule pose) */
  const LEAN = { oval: 0.72, kart: 0.95, mower: 1.05, derby: 1.1 };          // recul derrière le muret, là où l'on peut s'y accouder
  const FO = {}, GB = Fig.RANGES.garage[0], NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);
  function pose(t, still) {
    if (!crew || !base) return; const L0 = base.L0, L1 = base.L1;
    for (let i = 0; i < people.length; i++) {
      const p = people[i]; if (p.k === cede && (p.role === 1 || p.role === 2)) { if (!p.ote) { p.ote = 1; Fig.off(GB + i); crew.setMatrixAt(i, NOWHERE); } continue; } p.ote = 0;          // ta voiture est dans ton box (15zzyc-box.js) : personne ne la traverse
      const ph = p.ph, a = still ? 0 : t * p.sp + ph;
      let s = p.sk, lat = L0 + 0.7, face = Math.PI, bend = 0, armL = -0.15, armR = -0.15, drop = 0, carry = false, hop = 0, lL = 0, lR = 0, kL, kR, eL, eR, hat = -1, capC = 0x1f2633;          // casquette sombre (celle du chef de boîte aux couleurs de l'équipe)
      const md = still ? NONE : moods[p.k] || NONE; let genou = false, hip = 0, suit = p.shirt, y0 = 0, tilt = 0;
      if (p.role === 0) { s = p.sk - p.gap * 0.05; lat = L1 - 1.25; face = 0; armL = -1.1 + (still ? 0 : Math.sin(a * 5) * 0.25); armR = -1.2 + (still ? 0 : Math.sin(a * 5 + 1.7) * 0.3); bend = 0.25; eL = 0.7; eR = 0.8; lL = -0.05; lR = 0.12; }          // établi
      else if (p.role === 1) {          // va et vient dans la boîte (en Hyper Max, un pneu dans les bras)
        const w = still ? 0 : Math.sin(a * 0.6); s = p.sk + w * p.gap * 0.28; lat = L0 + 1.5; face = Math.cos(a * 0.6) >= 0 ? Math.PI / 2 : -Math.PI / 2;
        const g = Fig.gait(still ? 0 : a * 7, still ? 0 : 0.55); lL = g.lL; lR = g.lR; armL = g.aL; armR = g.aR; hop = g.bob; carry = mx; if (carry) { armL = armR = -0.95; eL = eR = 0.9; }
      }
      else if (p.role === 2) { s = p.sk - p.gap * 0.22; armL = armR = -0.35; eL = eR = 1.5; capC = p.shirt; face = Math.PI + (still ? 0 : Math.sin(a * 0.3) * 0.35); lL = 0.05; lR = -0.05; }          // surveille la voie (bras croisés), applaudit sa voiture
      else if (p.role === 4) { const w = LEAN[CFG.pit.kind]; lat = L0 + (w || 0.75); s = p.sk + p.gap * 0.12; if (w) { bend = 0.32; armL = armR = -1.05; eL = eR = 0.35; lL = 0.12; lR = -0.02; } else { armL = armR = -0.35; eL = eR = 1.5; } face = Math.PI + (still ? 0 : Math.sin(a * 0.35) * 0.3); }          // accoudé au muret (bras croisés derrière un grillage)
      else if (p.role === 5) { const d = Math.min(1.2, L1 - L0 - 0.6); lat = L0 + 0.2 + Math.min(1.1, (L1 - L0 - 0.2) / 2) - d / 2 + 0.24; s = p.sk - p.gap * 0.18 + 0.35; y0 = 1.2; hip = 0.12; lL = lR = -1.45; kL = kR = 1.4; armL = -0.8; armR = -0.95 + (still ? 0 : Math.max(0, Math.sin(a * 0.9)) * 0.25); eL = 1.0; eR = 1.0; bend = 0.12; capC = p.shirt; }          // chef assis sur le chariot d'équipe
      else if (p.role === 6) { const by = CFG.pit.kind; s = p.sk + p.gap * (by === 'oval' ? 0.25 : by === 'kart' ? 0.22 : by === 'mower' ? -0.3 : 0.05); lat = L0 + (by === 'oval' ? 1.75 : 1.5); face = Math.PI; genou = true; bend = 0.4; armL = -1.15 + (still ? 0 : Math.sin(a * 3) * 0.14); armR = -1.1 + (still ? 0 : Math.sin(a * 3 + 2) * 0.14); eL = 0.4; eR = 0.5; }          // accroupi aux pneus, à la caisse à outils
      else if (p.role === 7) { lat = p.lat; y0 = 0.16; hip = 0.72; bend = 0.18; lL = -0.9; lR = -0.75; armL = -0.95; armR = -0.95 + (still ? 0 : Math.max(0, Math.sin(a * 1.3)) * 0.18); eL = eR = 0.6; suit = 0xe8ebef; capC = p.shirt; }          // ingénieur au poste de chronométrage, face à la piste
      else { s = p.sk + p.gap * 0.18; lat = L1 - 2.05; face = 0; genou = true; bend = 0.45; armL = -1.3 + (still ? 0 : Math.sin(a * 11) * 0.12); armR = -1.0; eL = 0.5; eR = 0.6; }          // meuleuse, accroupi
      if (md.k && p.role !== 3) {          // l'équipe réagit (celui de la meuleuse n'a rien vu) ; assis, on ne lève que les bras
        const deb = p.role !== 5 && p.role !== 0, dt = t - md.t;
        if (md.k === 'fete' || md.k === 'joie') {
          armL = -2.75 + Math.sin(t * 9 + ph) * 0.3; armR = -2.75 + Math.sin(t * 9 + ph + 1) * 0.3; eL = eR = 0.15; carry = false; bend = 0;
          if (deb) { face = Math.PI; genou = false; drop = 0; hip = 0; y0 = 0; lL = 0.05; lR = -0.05; hop = Math.abs(Math.sin(t * 7 + ph)) * (md.k === 'fete' ? 0.26 : 0.14); if (p.role === 7) lat += 0.25; }
        } else if (md.k === 'triste') {
          if (dt < 7) { armL = armR = -2.5; eL = eR = 2.1; } else { armL = armR = 0.05; eL = eR = 0.1; } tilt = 0.45; carry = false;          // les mains sur la tête, puis les bras ballants
          if (p.role === 1 || p.role === 6) { s = p.sk + (p.role === 1 ? 0.6 : -0.5); lat = L0 + 1.3; face = Math.PI; genou = false; drop = 0; bend = 0.08; lL = 0.04; lR = -0.04; hop = 0; }
        } else if (md.k === 'appel' && (p.role === 2 || p.role === 4)) { face = Math.PI; bend = 0; armR = -2.5 + Math.sin(t * 8) * 0.45; eR = 0.35; armL = -0.4; eL = 0.3; }          // grand signe du bras : « ici ! »
      }
      const P = at(s, lat, hop + y0);
      if (md.look && md.k !== 'triste' && (p.role === 2 || p.role === 4 || p.role === 5 || p.role === 7)) {          // suit sa voiture des yeux, sans se tordre
        let d = Math.atan2(md.look.x - P.x, md.look.z - P.z) - base.yaw - Math.PI; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; if (Math.abs(d) < 1.9) face = Math.PI + clamp(d, -1, 1) * (p.role === 5 ? 0.5 : 1);
      }
      p.face = p.face == null || still ? face : p.role === 1 ? face : p.face + (face - p.face) * 0.14; const yaw = base.yaw + p.face;
      FO.x = P.x; FO.y = P.y; FO.z = P.z; FO.yaw = yaw; FO.hip = (hip || 0.86) - drop; FO.lean = bend; FO.look = tilt; FO.lL = lL; FO.lR = lR; FO.kL = kL; FO.kR = kR; FO.aL = armL; FO.aR = armR; FO.eL = eL; FO.eR = eR;
      FO.plant = false; if (genou) Fig.kneel(FO, 1); FO.suit = suit; FO.acc = p.role === 7 ? p.shirt : p.acc; FO.br = p.br == null ? -1 : p.br; FO.pants = 0x1f2633; FO.helm = hat; FO.capCol = capC; FO.skin = undefined; Fig.set(GB + i, FO);
      if (carry) { Q.setFromAxisAngle(Y, yaw); M.compose(V.set(P.x + Math.sin(yaw) * 0.4, P.y + 0.86 - drop + 0.42, P.z + Math.cos(yaw) * 0.4), Q, S1); crew.setMatrixAt(i, M); } else crew.setMatrixAt(i, NOWHERE);
    }
    crew.instanceMatrix.needsUpdate = true; Fig.flush();
  }
  let t = 0, sparkA = 0, cede = -1;          // cede : le box prêté à la scène des qualifications
  function update(G, dt) {
    if (lv < 1 || !base) return; t += dt;
    const cam = G.camera, dx = cam.position.x - base.x, dz = cam.position.z - base.z; if (dx * dx + dz * dz > 330 * 330) return;          // loin des stands : rien à animer
    if (lv >= 2) { humeur(G); pose(t, false); }
    Enseignes.update(G, dt, mx);
    if (mx && crew && (sparkA += dt) > 0.09) {          // meuleuse : gerbes d'étincelles (seulement près de la caméra)
      sparkA = 0;
      for (const p of people) { if (p.role !== 3) continue; const q = at(p.sk + p.gap * 0.18, base.L1 - 1.5, 0.9); if ((q.x - cam.position.x) ** 2 + (q.z - cam.position.z) ** 2 > 90 * 90) continue; FX.sparks(q.x, q.y, q.z, base.lx * -3, base.lz * -3, 1); }
    }
  }
  return { build, update, get moods() { return moods; }, get people() { return people.length; }, set cede(k) { cede = k; } };
})();

/* ---------- dégâts visibles : pare-chocs qui pendent, pneu crevé, vapeur ---------- */
const DmgVis = (() => {
  const BUMP = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0), SHRED = new THREE.BoxGeometry(0.06, 0.035, 0.26), shredMat = new THREE.MeshLambertMaterial({ color: 0x15161a });
  const W = new THREE.Vector3(), ZV = new THREE.Vector3();
  /* boîte de la voiture TELLE QU'ELLE EST (avant : calculée une fois, le pare-chocs pendait en l'air devant un avant enfoncé) ;
     sans les pièces arrachées (repliées sous la voiture, elles faisaient descendre le pare-chocs sous la piste) */
  function bounds(car) {
    const key = (car.dentN | 0) + ':' + (car.lost | 0) + ':' + car.dents;
    if (car._bbGeo !== car.geo || car._bbKey !== key) {
      const P = car.geo.attributes.position.array, pt = car.geo.userData.part, lost = car.lost | 0, b = car._bb || (car._bb = new THREE.Box3()); b.makeEmpty();
      for (let i = 0, n = P.length / 3; i < n; i++) { if (pt && pt[i] && (lost >> pt[i]) & 1) continue; W.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); b.expandByPoint(W); }
      if (b.isEmpty()) b.set(ZV.set(-1, 0, -2.4), W.set(1, 1.2, 2.4));
      car._bbGeo = car.geo; car._bbKey = key;
    }
    return car._bb;
  }
  function bumper(car, end) {
    const key = end > 0 ? '_bmpF' : '_bmpR'; let m = car[key];
    if (!m || m.parent !== car.pivot) { m = new THREE.Mesh(BUMP, new THREE.MeshLambertMaterial({ color: car.color })); m.visible = false; m.userData.side = Math.random() < 0.5 ? -1 : 1; car.pivot.add(m); car[key] = m; }
    return m;
  }
  function shreds(car) {
    let g = car._shr; if (g && g.parent === car.pivot) return g;
    g = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(SHRED, shredMat); s.position.set(0, 0, 0); s.userData.a = i * 2.1; g.add(s); } g.visible = false; car.pivot.add(g); car._shr = g; return g;
  }
  function wheelOf(car) {
    const ws = car.wheels && car.wheels.length ? car.wheels : null, sd = car.pull >= 0 ? 1 : -1, fr = Math.random() < 0.5 ? 1 : -1;
    if (!ws) { const b = bounds(car); return { x: sd * (b.max.x - 0.15), y: 0.33, z: fr > 0 ? b.max.z - 0.9 : b.min.z + 0.9 }; }
    let best = ws[0], bs = -1e9, bk = 0; ws.forEach((w, k) => { const sc = Math.sign(w.x) * sd * 2 + Math.sign(w.z) * fr; if (sc > bs) { bs = sc; best = w; bk = k; } });
    const o = typeof Chassis !== 'undefined' ? Chassis.off(car, bk) : [0, 0, 0];          // roue déplacée par un choc (15zzyb-chassis.js)
    return { x: best.x - Math.sign(best.x) * 0.12 + o[0], y: best.y + o[1], z: best.z + o[2] };
  }
  /* appelé après syncCar : la voiture est posée, on ajoute ce qui pend, ce qui traîne et ce qui fume */
  function step(car, dt, LV, LK, cam) {
    if (car.gone || !car.group.visible) return;
    const v = Math.hypot(car.vx, car.vz), still = Flashback.on, near = !still && (cam ? (car.x - cam.x) ** 2 + (car.z - cam.z) ** 2 < 140 * 140 : true);          // still : pendant le flashback, rien ne jaillit (l'image est figée, les étincelles resteraient en l'air)
    for (const end of [1, -1]) {
      const dmg = end > 0 ? car.dz.f : car.dz.r, key = end > 0 ? '_bmpF' : '_bmpR', off = end > 0 ? '_bmpOffF' : '_bmpOffR';
      if (dmg < 28 || car[off]) { if (car[key]) car[key].visible = false; if (dmg < 28) car[off] = false; continue; }
      if (dmg >= 64) {          // le pare-chocs finit par tomber
        car[off] = true; if (car[key]) car[key].visible = false;
        if (still) continue; const sn = Math.sin(car.th), cs = Math.cos(car.th), b = bounds(car), zz = end > 0 ? b.max.z : b.min.z;
        FX.debris(car.x + sn * zz, car.y + 0.2, car.z + cs * zz, car.vx * 0.5, car.vz * 0.5, -sn * end, -cs * end, 3, 2, [rgb(car.color), [0.1, 0.1, 0.12]], false);
        continue;
      }
      const m = bumper(car, end), b = bounds(car), w = (b.max.x - b.min.x) * 0.8, sd = m.userData.side, yh = b.min.y + 0.32, z0 = (end > 0 ? b.max.z - 0.06 : b.min.z + 0.06);
      const sway = Math.sin(performance.now() / 1000 * (5 + v * 0.15) + car.idx) * Math.min(1, v / 25) * 0.07, droop = Math.asin(clamp((yh - 0.05) / w, 0, 1)) + sway;
      m.visible = true; m.position.set(-sd * w / 2, yh, z0); m.rotation.set(0, sd > 0 ? 0 : Math.PI, -droop); m.scale.set(w, 0.2, 0.12);
      if (LK >= 2 && near && v > 12) {          // il frotte le sol : étincelles
        car._bsA = (car._bsA || 0) + dt * v * 0.22;
        if (car._bsA >= 1) { car._bsA = 0; m.updateWorldMatrix(true, false); W.set(1, -0.5, 0).applyMatrix4(m.matrixWorld); FX.sparks(W.x, W.y - 0.2, W.z, car.vx * 0.85, car.vz * 0.85, 1); }
      }
    }
    // pneu crevé : coin affaissé, lambeaux qui battent, étincelles de jante, un peu de fumée
    const g = car._shr;
    if (car.flat) {
      if (!car._flatW) car._flatW = wheelOf(car);
      const fw = car._flatW, sx = Math.sign(fw.x) || 1, sz = Math.sign(fw.z) || 1;
      car.pivot.rotation.z += -sx * 0.045; car.pivot.rotation.x += -sz * 0.03; car.pivot.position.y = -0.05; car._sunk = true;
      if (LV >= 0) { const sg = shreds(car); sg.visible = true; sg.position.set(fw.x + sx * 0.05, fw.y, fw.z); car._shrA = (car._shrA || 0) + dt * v / Math.max(0.25, fw.y); for (const s of sg.children) { const a = car._shrA + s.userData.a; s.position.set(0, Math.cos(a) * fw.y * 0.92, Math.sin(a) * fw.y * 0.92); s.rotation.set(a + Math.sin(a * 3) * 0.6, 0, 0); } }
      if (near && v > 9) {
        car._rsA = (car._rsA || 0) + dt * v * (LK >= 2 ? 0.35 : 0.12);
        while (car._rsA >= 1) { car._rsA -= 1; car.pivot.updateWorldMatrix(true, false); W.set(fw.x, 0.04, fw.z).applyMatrix4(car.pivot.matrixWorld); if (LK >= 2) FX.sparks(W.x, W.y, W.z, car.vx * 0.8, car.vz * 0.8, 1); if (Math.random() < 0.35) FX.smoke(W.x, W.y + 0.2, W.z, car.vx * 0.85, 0.6, car.vz * 0.85, 0.35, 0.9, 0.5, 0.5, 0.52, 0.35); }
      }
    } else {
      if (car._sunk) { car.pivot.position.y = 0; car._sunk = false; }
      if (g) g.visible = false; car._flatW = null;
    }
    // surchauffe : vapeur blanche au-dessus du moteur
    if ((car.heat || 0) > 122 && near && LV >= 1) {
      car._stA = (car._stA || 0) + dt * Math.min(10, (car.heat - 122) * 0.5);
      while (car._stA >= 1) { car._stA -= 1; const sn = Math.sin(car.th), cs = Math.cos(car.th), E = engineAt(car); FX.smoke(car.x + sn * E[2] + cs * E[0], car.y + E[1] - 0.1, car.z + cs * E[2] - sn * E[0], car.vx * 0.9, 1.4, car.vz * 0.9, 0.3, 0.8, 0.92, 0.94, 0.96, 0.32); }
    }
    void ZV;
  }
  function reset(car) { car._bmpOffF = car._bmpOffR = false; if (car._bmpF) car._bmpF.visible = false; if (car._bmpR) car._bmpR.visible = false; if (car._shr) car._shr.visible = false; car._flatW = null; if (car._sunk) { car.pivot.position.y = 0; car._sunk = false; } }
  return { step, reset, bounds };
})();

/* ---------- rayures et relief (shader de la peinture, dès Haut) : attribut aDmg = (rayure, type, centre de roue y, z) ---------- */
const Scratch = (() => {
  const U = { uScrOn: { value: 0 }, uRel: { value: 0 } };
  function ensure(car) {
    const g = car.geo; if (!g || !g.attributes.position) return null;
    let a = g.attributes.aDmg; if (a && a.count === g.attributes.position.count) return a;
    const n = g.attributes.position.count, arr = new Float32Array(n * 4), P = g.attributes.position.array, Cc = g.attributes.color.array, mk = g.userData.mask, ws = car.wheels || [];
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let kind = mk && mk[i] > 0.5 ? 0 : 0.25, cy = 0, cz = 0;
      if (kind > 0 && Cc[i * 3] + Cc[i * 3 + 1] + Cc[i * 3 + 2] < 0.2) for (const w of ws) { const cx = w.x - Math.sign(w.x) * 0.12, d = Math.hypot(y - w.y, z - w.z); if (Math.abs(x - cx) < 0.32 && d < w.y * 1.06 && d > w.y * 0.5) { kind = 1; cy = w.y; cz = w.z; break; } }
      arr[i * 4 + 1] = kind; arr[i * 4 + 2] = cy; arr[i * 4 + 3] = cz;
    }
    a = new THREE.BufferAttribute(arr, 4); g.setAttribute('aDmg', a); return a;
  }
  /* rayures autour d'un point local (lx, lz), allongées dans le sens de la voiture */
  function add(car, lx, lz, amt, len) {
    if (car._slog) car._slog.push([lx, lz, amt, len]);          // flashback (15zzl-flashback.js) : rayures dans l'ordre
    const a = ensure(car); if (!a) return; const P = car.geo.attributes.position.array, mk = car.geo.userData.mask, A = a.array, L = len || Math.min(1.3, 0.5 + amt * 0.03), k = Math.min(0.5, 0.12 + amt * 0.02);
    for (let i = 0, n = a.count; i < n; i++) {
      if (mk && mk[i] < 0.5) continue; const dx = P[i * 3] - lx, dz = P[i * 3 + 2] - lz, y = P[i * 3 + 1];
      const w = Math.exp(-(dx * dx) / 0.07 - (dz * dz) / (L * L)) * (y > 0.12 && y < 1.1 ? 1 : 0.3); if (w < 0.05) continue;
      A[i * 4] = Math.min(1, A[i * 4] + w * k);
    }
    a.needsUpdate = true;
  }
  function reset(car) { const a = car.geo && car.geo.attributes.aDmg; if (!a) return; for (let i = 0; i < a.count; i++) a.array[i * 4] = 0; a.needsUpdate = true; }
  const PARS_V = 'attribute vec4 aDmg; varying vec4 vDmg; varying vec3 vObj;';
  const PARS_F = 'varying vec4 vDmg; varying vec3 vObj; uniform float uScrOn; uniform float uRel;\nfloat sh21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }\nfloat svn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh21(i), sh21(i + vec2(1, 0)), f.x), mix(sh21(i + vec2(0, 1)), sh21(i + vec2(1, 1)), f.x), f.y); }';
  const COLOR = 'if (uScrOn > 0.0 && vDmg.x > 0.02 && vDmg.y < 0.1) { float row = floor(vObj.y * 60.0), seg = floor(vObj.z * 2.6 + sh21(vec2(row, 3.1)) * 9.0); float on = step(1.0 - 0.38 * min(vDmg.x, 1.0), sh21(vec2(row, seg))) * step(fract(vObj.y * 60.0), 0.3);\n'
    + '  float scuff = smoothstep(0.55, 0.9, svn(vObj.zy * vec2(3.0, 9.0))) * 0.35; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.43, 0.45), clamp(on * 0.75 + scuff * vDmg.x, 0.0, 1.0) * min(vDmg.x * 1.4, 1.0)); }';
  const RELIEF = 'if (uRel > 0.0) { float hg = 0.0;\n'
    + '  if (vDmg.y > 0.5) { vec2 rc = vObj.yz - vDmg.zw; float fa = atan(rc.x, rc.y) * 6.3662, fb = vObj.x * 14.0, tr = smoothstep(0.86, 0.95, length(rc) / max(vDmg.z, 0.1));\n'          // sculptures lissées, estompées au loin (pas de scintillement)
    + '    hg = tr * ((0.5 + 0.5 * sin(fa * 6.2832)) * 0.7 * clamp(1.0 - fwidth(fa) * 2.0, 0.0, 1.0) + (0.5 + 0.5 * sin(fb * 6.2832)) * 0.3 * clamp(1.0 - fwidth(fb) * 2.0, 0.0, 1.0)) + (1.0 - tr) * smoothstep(0.03, 0.0, abs(length(rc) / max(vDmg.z, 0.1) - 0.74)) * 0.5; }\n'
    + '  else if (vDmg.y < 0.1) { vec2 q = vec2(vObj.z + 0.6 * vObj.y, vObj.y + 0.8 * vObj.x); hg = svn(q * 38.0) * 0.03 * clamp(1.0 - fwidth(q.x * 38.0), 0.0, 1.0) + vDmg.x * svn(q * vec2(11.0, 13.0)) * 0.4; }\n'          // projection valable sur les flancs, le toit et l'avant
    + '  vec3 sp = -vViewPosition, dpx = dFdx(sp), dpy = dFdy(sp); float dhx = dFdx(hg), dhy = dFdy(hg); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);\n'
    + '  vec3 gr = sign(det) * (dhx * r1 + dhy * r2), nb = abs(det) * normal - uRel * (vDmg.y > 0.5 ? 0.006 : 0.03) * gr; float nd = dot(nb, nb); if (nd > 1e-24) normal = nb * inversesqrt(nd); }';          // finitions 5 : garde contre normalize(0) = NaN (voir 04d-look.js, RELIEF)
  function patch(mat) {
    if (!mat || mat.userData.scrP) return; mat.userData.scrP = true;
    const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
    mat.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      sh.uniforms.uScrOn = U.uScrOn; sh.uniforms.uRel = U.uRel;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + PARS_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvDmg = aDmg; vObj = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS_F).replace('#include <color_fragment>', '#include <color_fragment>\n' + COLOR).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + RELIEF);
    };
    mat.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|scr3'; };
    mat.needsUpdate = true;
  }
  return { U, ensure, add, reset, patch };
})();

/* ---------- étincelles lumineuses (Hyper et Hyper Max) : points additifs qui rebondissent et refroidissent ---------- */
const Glow = (() => {
  const N = 900, pos = new Float32Array(N * 3).fill(-9999), col = new Float32Array(N * 3), P = []; let k = 0, alive = 0;
  for (let i = 0; i < N; i++) P.push({ life: 0, max: 1, vx: 0, vy: 0, vz: 0, gy: 0 });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.13, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  pts.frustumCulled = false; pts.renderOrder = 3;
  const rnd = Math.random;
  function spawn(x, y, z, vx, vz, n) {
    for (let j = 0; j < n; j++) {
      const p = P[k], i = k; k = (k + 1) % N; if (p.life <= 0) alive++;
      p.life = p.max = 0.35 + rnd() * 0.6; p.vx = vx * 0.55 + (rnd() - 0.5) * 12; p.vy = 1.5 + rnd() * 6; p.vz = vz * 0.55 + (rnd() - 0.5) * 12; p.gy = y - 0.35;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    }
  }
  function update(dt) {
    if (!alive) return; alive = 0;
    for (let i = 0; i < N; i++) {
      const p = P[i]; if (p.life <= 0) continue;
      p.life -= dt; if (p.life <= 0) { pos[i * 3 + 1] = -9999; continue; } alive++;
      p.vy -= 16 * dt; pos[i * 3] += p.vx * dt; pos[i * 3 + 1] += p.vy * dt; pos[i * 3 + 2] += p.vz * dt;
      if (pos[i * 3 + 1] < p.gy) { pos[i * 3 + 1] = p.gy; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; }
      const t = p.life / p.max; col[i * 3] = 1.6 * t; col[i * 3 + 1] = 1.1 * t * t; col[i * 3 + 2] = 0.35 * t * t * t;          // blanc-jaune qui vire à l'orange puis s'éteint
    }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  }
  function clear() { for (const p of P) p.life = 0; pos.fill(-9999); alive = 0; g.attributes.position.needsUpdate = true; }
  return { pts, spawn, update, clear };
})();

/* ---------- branchements ---------- */
{
  const bw = buildWorld;
  buildWorld = function (parent) {
    const r = bw.apply(this, arguments);
    try { const G = typeof Game !== 'undefined' ? Game : null; Garages.build(parent, G ? G.sceneryLevel() : 2, G ? G.lookLevel() >= 4 : false); } catch (e) { console.warn(e); }
    try { PitPaint.build(parent); Enseignes.build(parent); PitPaint.hook(Enseignes.paint); PitPaint.paint(typeof Game !== 'undefined' ? Game : null); } catch (e) { console.warn(e); }          // couleurs des équipes (04f-pits.js)
    return r;
  };
  const sc = syncCar;
  syncCar = function (car, dt, blobs) {
    sc.apply(this, arguments);
    try { const G = Game, LV = G.sceneryLevel(), LK = G.lookLevel(); if (LV >= 0 && car.dz) DmgVis.step(car, dt, LV, LK, G.camera ? G.camera.position : null); if (LK >= 2 && car.bodyMesh.material !== carMat) { Scratch.patch(car.bodyMesh.material); Scratch.ensure(car); } } catch (e) { if (!syncCar._err) { syncCar._err = 1; console.warn(e); } }
  };
  const rd = Car.prototype.resetDamage;
  Car.prototype.resetDamage = function () { const r = rd.apply(this, arguments); DmgVis.reset(this); Scratch.reset(this); return r; };
  const G = Game;
  const hu = G.hurt;
  G.hurt = function (car, amount, rx, rz, inx, inz, ev) {
    const r = hu.apply(this, arguments);
    if (!car || car.gone || this.lookLevel() < 2 || !(amount > 0.2)) return r;
    try { Scratch.add(car, toLocalX(car, rx, rz), toLocalZ(car, rx, rz), amount); } catch (e) { /* géométrie en cours de reconstruction */ }
    return r;
  };
  let scrT = 0, added = false;
  G.pitlifeStep = function (dt) {          // refonte R14 : appelé par Game.step (ancienne surcouche)
    try {
      const LK = this.lookLevel(); Scratch.U.uScrOn.value = LK >= 2 ? 1 : 0; Scratch.U.uRel.value = LK >= 4 ? 1 : 0;
      if (!added && this.scene) { this.scene.add(Glow.pts); added = true; }
      Glow.update(dt); Garages.update(this, dt); PitMarker.update(this, dt);
      if (LK >= 2 && (scrT += dt) > 0.25) {          // frottement prolongé contre le mur : le côté qui touche se raye
        scrT = 0; const cp = this.camera.position;
        for (const c of this.cars) { if (c.gone || c.scrapeSpd < 6 || (c.x - cp.x) ** 2 + (c.z - cp.z) ** 2 > 150 * 150) continue; const b = DmgVis.bounds(c), sd = c.pj.lat < 0 ? b.min.x : b.max.x; Scratch.add(c, sd, (Math.random() - 0.5) * 2.4, 6, 1.4); }
      }
    } catch (e) { if (!this._pl7Err) { this._pl7Err = 1; console.warn(e); } }
  };
  G.pitlifeStart = function () { Glow.clear(); for (const c of this.cars || []) { DmgVis.reset(c); Scratch.reset(c); } };          // refonte R14 : appelé par Game.startRace (ancienne surcouche)
  /* Hyper et Hyper Max : chaque gerbe d'étincelles s'accompagne de points lumineux */
  const sp = FX.sparks;
  FX.sparks = function (x, y, z, vx, vz, n) { sp.apply(this, arguments); const L = G.lookLevel ? G.lookLevel() : 0; if (L >= 3) Glow.spawn(x, y, z, vx, vz, Math.round(n * (L >= 4 ? 3 : 1.5))); };
}

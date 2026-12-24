'use strict';
/* =====================================================================
   5s. LES MODÈLES DE VOITURES : plusieurs voitures différentes dans une même catégorie (docs/VOITURES.md)
   Avant, toute la grille d'une catégorie avait la même carrosserie. Dans les séries où plusieurs constructeurs s'affrontent
   en vrai, chaque écurie engage maintenant un modèle ; les séries à voiture unique (Formule régionale, Formule électrique,
   karting…) n'en ont toujours qu'un.
   - Un modèle change la carrosserie, l'emplacement du moteur, les feux et le son. Il ne change ni la vitesse, ni la tenue de route,
     ni la taille pour les chocs : comme avec l'équivalence des performances des vraies séries. Ce sont les écuries (13j-concepts.js)
     qui rendent une voiture meilleure en ligne droite ou en virage.
   - Modèle 0 : la voiture d'origine (05-car.js, 05c, 05e, 05g). Les autres sont dessinés ici, avec les roues à la même place.
   - Constructeurs et modèles inventés, comme les écuries et les circuits.
   ===================================================================== */
const MODELES = {
  gt: [
    { name: 'Morvane Tempête', desc: 'Long capot, moteur V8 à l\'avant.' },
    { name: 'Valdoro Vespro', desc: 'Berlinette basse, moteur V10 au milieu.', eng: [0, 0.9, -1.2], lamp: [0.66, 0.47, 2.1], brake: [0.6, 0.66, -2.325, 0.34, 0.1] },
    { name: 'Rheinau Habicht', desc: 'Toit rond, six cylindres à plat à l\'arrière.', eng: [0, 0.85, -1.8], lamp: [0.68, 0.62, 2.02], brake: [0.45, 0.665, -2.285, 0.86, 0.05] },
    { name: 'Redstone Bison', desc: 'Haute et carrée, gros V8 à l\'avant.', lamp: [0.68, 0.6, 2.36], brake: [0.62, 0.7, -2.355, 0.42, 0.14] }
  ],
  hyper: [
    { name: 'Morvane Zénith', desc: 'Dérive dorsale et grand aileron, moteur V12.' },
    { name: 'Valdoro Ombra', desc: 'Sans aileron : la caisse et le fond plat font l\'appui. V6 turbo.', lamp: [0.8, 0.5, 2.2], brake: [0.72, 0.58, -2.485, 0.36, 0.05] },
    { name: 'Kitano Raijin', desc: 'Ailes carrées, prise d\'air sur le toit, aileron en pont. V8 turbo.', lamp: [0.76, 0.5, 2.3], brake: [0.8, 0.62, -2.485, 0.08, 0.3] }
  ],
  drift: [
    { name: 'Kitano Sora', desc: 'Coupé à malle, six cylindres turbo.' },
    { name: 'Kitano Hachi', desc: 'Petit coupé à hayon et phares escamotables, quatre cylindres.', lamp: [0.55, 0.86, 1.8], brake: [0.56, 0.68, -2.135, 0.44, 0.12] },
    { name: 'Rheinau Kombi', desc: 'Un break de famille avec un V8 sous le capot.', lamp: [0.58, 0.62, 2.22], brake: [0.74, 0.84, -2.225, 0.14, 0.34] }
  ],
  rx: [
    { name: 'Morvane Cigale', desc: 'Compacte haute à grand becquet.' },
    { name: 'Valdoro Puce', desc: 'Toute petite et toute ronde.', lamp: [0.6, 0.78, 1.86], brake: [0.66, 0.84, -1.915, 0.16, 0.24] },
    { name: 'Kitano Yama', desc: 'Berline à malle, prise d\'air sur le capot et aileron haut.', lamp: [0.62, 0.76, 2.06], brake: [0.62, 0.86, -2.085, 0.36, 0.12] }
  ],
  stock: [
    { name: 'Redstone Grizzly', desc: 'Haute et carrée, flancs droits.' },
    { name: 'Halcyon Breaker', desc: 'Nez plongeant et toit qui file jusqu\'à la malle.', lamp: [0.6, 0.52, 2.24], brake: [0.6, 0.66, -2.28, 0.5, 0.08] },
    { name: 'Ironwood Rapid', desc: 'Grande calandre droite, vraie malle.', lamp: [0.68, 0.64, 2.26], brake: [0.68, 0.66, -2.29, 0.24, 0.2] }
  ],
  truck: [
    { name: 'Redstone Hauler', desc: 'Le pick-up de travail, tout en angles.' },
    { name: 'Ironwood Timber', desc: 'Double cabine moderne, large calandre.', lamp: [0.78, 1.02, 2.58], brake: [0.9, 0.95, -2.6, 0.16, 0.4] },
    { name: 'Halcyon Drover', desc: 'Un vieux pick-up tout rond, à ailes séparées.', lamp: [0.74, 0.9, 2.42], brake: [0.86, 0.86, -2.62, 0.12, 0.26] }
  ],
  vintage: [
    { name: 'Redstone Sultan', desc: 'Coupé rond, quatre phares cerclés de chrome.' },
    { name: 'Halcyon Condor', desc: 'Nez en pointe et aileron géant : dessinée pour les grands ovales.', lamp: [0.5, 0.55, 2.3], brake: [0.62, 0.66, -2.585, 0.5, 0.12] },
    { name: 'Ironwood Baron', desc: 'Longue berline carrée, phares l\'un sur l\'autre.', lamp: [0.74, 0.62, 2.55], brake: [0.6, 0.66, -2.605, 0.56, 0.1] }
  ],
  late: [
    { name: 'Redstone Flint', desc: 'Caisse en coin et grand becquet plat.' },
    { name: 'Ironwood Splinter', desc: 'Un vrai coin : nez au sol, poupe très haute.', lamp: [0.6, 0.42, 2.2], brake: [0.62, 0.72, -2.285, 0.36, 0.1] }
  ],
  derby: [
    { name: 'Redstone Grizzly 78', desc: 'Une grosse berline qui a déjà beaucoup servi.' },
    { name: 'Ironwood Familiale', desc: 'Un long break cabossé.' }
  ],
  tour: [
    { name: 'Morvane Bourrasque', desc: 'Berline à malle, ailes carrées et grand aileron.' },
    { name: 'Valdoro Lesto', desc: 'Compacte à hayon, courte et haute.', lamp: [0.68, 0.72, 2.12], brake: [0.72, 0.9, -2.265, 0.26, 0.2] },
    { name: 'Kitano Hayai', desc: 'Nez bas et toit qui file jusqu\'à la malle.', lamp: [0.7, 0.6, 2.2], brake: [0.5, 0.86, -2.325, 0.84, 0.05] }
  ],
  heavy: [
    { name: 'Rheinau Kolossal', desc: 'Cabine avancée, haute et carrée.', hood: [1.95, 2.95] },
    { name: 'Redstone Convoy', desc: 'Le long nez américain, tout en chromes.', eng: [0, 1.4, 1.9], lamp: [1.0, 1.0, 2.62], stack: [1.08, 2.75, -0.42], hood: [2.1, 0.95] },
    { name: 'Morvane Cyclope', desc: 'Cabine ronde et surbaissée, pare-brise géant.', lamp: [0.86, 0.8, 2.76], hood: [1.8, 2.95] }
  ],
  monster: [
    { name: 'Redstone Goliath', desc: 'Un pick-up sur des roues géantes.' },
    { name: 'Ironwood Mammouth', desc: 'Un fourgon sur des roues géantes.' }
  ]
};
const Modeles = (() => {
  const list = (kind) => MODELES[kind || 'stock'] || null, count = (kind) => (list(kind) || [0]).length;
  const get = (kind, i) => (list(kind) || [])[i | 0] || null;
  const fit = (kind, i) => clamp(i | 0, 0, count(kind) - 1);
  /* code d'un modèle pour le son (14c-moteurs.js) : « gt1 » ; la voiture d'origine garde celui de sa catégorie */
  const key = (kind, i) => (i > 0 && get(kind, i) ? (kind || 'stock') + i : kind || 'stock');
  /* le modèle choisi par le joueur au garage ou en course rapide (meta.mdl : une valeur par silhouette) */
  const own = (G, kind) => { const m = G && G.root && G.root.meta && G.root.meta.mdl; return fit(kind, m ? m[kind || 'stock'] : 0); };
  /* le modèle d'une écurie : toujours le même, d'une course et d'une saison à l'autre. L'écurie du pilote-patron roule avec le sien */
  function ofTeam(kind, ti, G) {
    const cr = G && G.mode === 'career' ? G.career : null; if (cr && cr.started && Patron.on(cr) && cr.boss.t === ti) return own(G, kind);
    return ti >= 0 ? ti % count(kind) : 0;
  }
  /* voiture d'une IA : celle de son écurie ; sans écurie (défis), une de chaque à tour de rôle ; « voitures identiques » : la tienne */
  function forCar(kind, c, G) {
    if (count(kind) < 2 || !G) return 0;
    if (G.mode === 'quick' && !G.special && !G.netRun && Save.quick && Save.quick.last.same) return mine(G, kind);
    return c.tm >= 0 ? ofTeam(kind, c.tm, G) : (c.id | 0) % count(kind);
  }
  /* voiture du joueur : celle de l'écurie qui l'emploie, sinon la sienne ; dans le garage, toujours la sienne */
  function mine(G, kind) {
    if (count(kind) < 2 || !G) return 0;
    const t = G.panelOpen && G.panelKind === 'paint' ? -1 : teamOf(G); return t >= 0 ? ofTeam(kind, t, G) : own(G, kind);
  }
  /* l'écurie dont le joueur conduit la voiture, −1 s'il court avec la sienne */
  function teamOf(G) {
    const cr = G.mode === 'career' && G.career && G.career.started ? G.career : null;
    return cr ? (Patron.on(cr) ? -1 : cr.team) : G.quickTeam ? G.quickTeam() : -1;
  }
  /* le joueur choisit sa voiture : on l'entend tout de suite */
  function pick(G, kind, i) { const m = G.root.meta; if (!m.mdl) m.mdl = {}; m.mdl[kind] = fit(kind, i); Sound.rev(key(kind, m.mdl[kind]), m.paint.snd | 0); }
  const san = (m) => { const o = {}; if (m && typeof m === 'object') for (const k in MODELES) { const v = m[k]; if (Number.isInteger(v) && v > 0 && v < MODELES[k].length) o[k] = v; } return o; };

  /* ---------- outils de dessin ---------- */
  /* courbe lisse et sans rebond par des points [z, valeur] rangés de l'arrière vers l'avant (Fritsch-Carlson) */
  function curve(pts) {
    if (typeof pts === 'number') return () => pts;
    const n = pts.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    return (z) => {
      if (z <= pts[0][0]) return pts[0][1]; if (z >= pts[n - 1][0]) return pts[n - 1][1];
      let i = 0; while (z > pts[i + 1][0]) i++;
      const h = pts[i + 1][0] - pts[i][0], t = (z - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return pts[i][1] * (2 * t3 - 3 * t2 + 1) + h * m[i] * (t3 - 2 * t2 + t) + pts[i + 1][1] * (3 * t2 - 2 * t3) + h * m[i + 1] * (t3 - t2);
    };
  }
  const DARK = [0.07, 0.08, 0.1], GLASS = [0.13, 0.19, 0.27], TIRE = [0.05, 0.05, 0.06], FLANK = [0.1, 0.1, 0.12], CHROME = [0.82, 0.84, 0.88], STEEL = [0.72, 0.74, 0.78];
  const LITE = [0.9, 0.95, 1], WARM = [1, 0.95, 0.7], TAIL = [1, 0.15, 0.15];
  function kit(bodyHex, accentHex, lv) {
    const B = new GeoBuilder(), M = new THREE.Matrix4(), S = new THREE.Matrix4(), body = rgb(bodyHex), acc = rgb(accentHex), hub = lv.rim === -1 ? acc : lv.rim != null ? rgb(lv.rim) : [0.62, 0.65, 0.7];
    const pat = lv.pat || 'stripe', L = CarLOD.lv, K = { B, body, acc, L, tops: [] };
    const put = (g, x, y, z, col, mask, part) => B.addGeo(g, M.makeTranslation(x, y, z), typeof col === 'function' ? col : () => col, mask ? 1 : 0, part || 0);
    K.put = put;
    K.box = (w, h, l, x, y, z, col, part) => { if (L < 1 && !part && w * h * l < 0.006 && col === DARK) return; put(new THREE.BoxGeometry(w, h, l), x, y, z, col, 0, part); };          // en détail Bas : sans les petites pièces noires
    K.pair = (w, h, l, x, y, z, col, part) => { for (const sx of [1, -1]) K.box(w, h, l, sx * x, y, z, col, part === 'mir' ? (sx > 0 ? 3 : 4) : part); };
    /* caisse : boîte arrondie dont le dessus, le dessous et la largeur suivent chacun une courbe le long de la voiture.
       top, bot : hauteurs (m) ; wid : demi-largeur ; tum : flancs rentrés vers le haut (part) ; hip : ailes bombées [z, hauteur, demi-longueur] ;
       crown : bombé du capot. Les couleurs se calculent sur la boîte d'origine : le motif de la livrée garde des bords nets */
    K.hull = (o) => {
      const top = curve(o.top), bot = curve(o.bot), wid = curve(o.wid), z0 = o.z[0], z1 = o.z[1], l = z1 - z0, zc = (z0 + z1) / 2; let hi = -9, lo = 9;
      for (let i = 0; i <= 40; i++) { const z = z0 + l * i / 40; hi = Math.max(hi, top(z)); lo = Math.min(lo, bot(z)); }
      const h = hi - lo, yc = (hi + lo) / 2, w = 2 * (o.w || 1), g = lodBox(w, h, l, o.seg || 'body', o.r || 0.14);
      deform(g, (p) => {
        const z = p.z + zc, k = clamp((p.y + h / 2) / h, 0, 1), a0 = p.x / (w / 2), t = top(z), b = bot(z), e = smooth01((Math.abs(a0) - (o.hipIn || 0.5)) / 0.28), up = smooth01((k - 0.35) / 0.5);
        let a = a0, y = b + (t - b) * k + (o.crown || 0) * up * (1 - a * a); for (const q of o.hip || []) y += q[1] * Math.exp(-(((z - q[0]) / q[2]) ** 2)) * e * up;
        if (o.dent) { const n = hash2(Math.round(p.x * 7 + 50), Math.round(z * 5 + p.y * 9 + 50)); y -= n * o.dent * k; a *= 1 - n * o.dent / 2; }          // tôle déjà froissée (derby)
        p.x = a * wid(z) * (1 - (o.tum || 0) * Math.max(0, k - 0.45) ** 2 * 3.3); p.y = y - yc;
      });
      const f = (x, z) => yc + topAt(g, x, z - zc);
      put(g, 0, yc, zc, o.col || bodyColorFn(pat, body, acc, DARK, lo + h * (o.lo || 0.16), lo + h * (o.mid || 0.5)), 1); K.tops.push(f); K.top = f; return f;
    };
    /* habitacle : du bas [arrière, avant, demi-largeur, hauteur] au toit [arrière, avant, demi-largeur, hauteur] ; pil : montants à la couleur
       de la caisse [de, à] (0 = arrière, 1 = avant) ; crown : toit bombé ; back : lunette pleine ; roof : couleur du toit */
    K.cab = (lo, hi, o) => {
      o = o || {}; const h = hi[3] - lo[3], l = lo[1] - lo[0], zc = (lo[0] + lo[1]) / 2, w = 2 * lo[2], g = lodBox(w, h, l, 'cab', o.r || 0.1);
      deform(g, (p) => {
        const k = clamp((p.y + h / 2) / h, 0, 1), u = p.z / l + 0.5, s = Math.pow(k, o.bend || 1), a = p.x / (w / 2);
        p.x = a * (lo[2] + (hi[2] - lo[2]) * k); p.z = lo[0] + l * u + (hi[0] + (hi[1] - hi[0]) * u - lo[0] - l * u) * s - zc; p.y += (o.crown || 0) * k * (1 - (2 * u - 1) ** 2) * (1 - 0.6 * a * a);
      });
      const roof = o.roof || body;
      put(g, 0, (lo[3] + hi[3]) / 2, zc, (cx, cy, cz, nx, ny, nz) => {
        if (ny > 0.6) return roof; if (ny < -0.5) return DARK; const u = (cz - lo[0]) / l;
        if (Math.abs(nx) > 0.5) { for (const q of o.pil || []) if (u > q[0] && u < q[1]) return body; return o.glass || GLASS; }
        return nz < 0 && o.back ? o.back : o.glass || GLASS;
      }, 1);
      K.roof = (x, z) => (lo[3] + hi[3]) / 2 + topAt(g, x, z - zc);
    };
    /* roue ; out : face extérieure du pneu */
    const wheel = (x, z, r, w) => {
      const sx = Math.sign(x), rx = x + sx * (w / 2 - 0.17);
      S.makeScale(w / 0.34, r / 0.33, r / 0.33).premultiply(M.makeTranslation(x, r, z)); B.addGeo(wheelG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 ? FLANK : TIRE), 0);
      S.makeScale(1, r / 0.33, r / 0.33).premultiply(M.makeTranslation(rx, r, z)); B.addGeo(rimG(), S, (cx, cy, cz, nx) => (Math.abs(nx) > 0.8 && L < 3 ? hub : DARK), 0);
      rimSpokes(B, M, rx + sx * 0.185, r, z, r * 0.6, hub); WHEEL_LOG.push({ x: rx + sx * 0.16, y: r, z, r: r * 0.52, xi: x - sx * w / 2 }); CarFinish.tyreBand(B, x + sx * w / 2, r, z);
    };
    /* essieu : deux roues et leurs passages, un arc autour de chaque roue (in, out : bords, m ; th : épaisseur ; col) */
    K.axle = (z, x, r, w, a) => {
      for (const sx of [1, -1]) {
        wheel(sx * x, z, r, w); if (!a) continue;
        const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, L >= 2 ? 12 : L ? 7 : 4), R0 = r + 0.025, sp = a.span || 1.5;
        deform(g, (p) => { const t = p.z * 2 * sp, ro = R0 + (a.th || 0.07) * (p.y + 0.5) * (0.55 + 0.45 * Math.cos(t * 0.95)), u = p.x + 0.5; p.x = sx * (a.in + (a.out - a.in) * (sx > 0 ? u : 1 - u)); p.y = r + ro * Math.cos(t); p.z = z + ro * Math.sin(t); });
        B.addGeo(g, new THREE.Matrix4(), () => a.col || body, 1);
      }
    };
    /* phare ou feu rond, tourné vers l'avant (dir 1) ou l'arrière (-1) ; tilt : couché en arrière */
    K.disc = (x, y, z, r, d, col, dir, tilt, part) => { for (const sx of [1, -1]) { const g = new THREE.CylinderGeometry(r, r, d, L > 2 ? 18 : L ? 12 : 6).rotateX(Math.PI / 2 * (dir || 1) - (tilt || 0)); put(g, sx * x, y, z, col, 0, part); } };
    /* plaque posée dans la pente du capot (ouïes, phares couchés, prises d'air) */
    K.lay = (w, l, x, z, col, h, f) => { if (L < 1 && col === DARK) return; f = f || K.tops[0]; for (const sx of x ? [1, -1] : [1]) { const ya = f(sx * x, z + l / 2), yb = f(sx * x, z - l / 2), g = new THREE.BoxGeometry(w, h || 0.02, Math.hypot(l, ya - yb)).rotateX(Math.atan2(yb - ya, l)); put(g, sx * x, (ya + yb) / 2 + 0.004, z, col, 0); } };
    /* aileron sur mâts : largeur, corde, hauteur, position, écart des mâts, dérives */
    K.wing = (span, chord, y, z, px, o) => {
      o = o || {}; const f = K.tops[o.on || 0];
      if (L < 1) K.box(span, 0.05, chord, 0, y, z, acc, 1); else CarFinish.wing(B, span, chord, 0.05, 0, y, z, o.ang == null ? 0.12 : o.ang, acc, 1);
      K.pair(0.03, o.ep || 0.2, chord + 0.06, span / 2 + 0.01, y - 0.02, z, DARK, 1);
      if (px) for (const sx of [1, -1]) { const zb = z + (o.dz || 0.1), yb = f(sx * px, zb) - 0.03; K.box(0.045, y - yb, 0.12, sx * px, (y + yb) / 2, zb, DARK, 1); }
    };
    /* becquet de stock-car : une lame couchée au bord de la malle, entre deux joues ; les ailerons Bas et Haut du garage sont posés sur mâts */
    K.spoil = (w, y, z) => {
      const wg = lv.wing | 0; if (wg === 3) return;
      if (wg) { const wy = wg === 1 ? 0.95 : 1.32; K.box(w - 0.04, 0.07, 0.42, 0, wy, z + 0.14, acc, 1); K.pair(0.05, wy - y + 0.06, 0.12, 0.55, (wy + y) / 2 - 0.03, z + 0.2, DARK, 1); return; }
      put(new THREE.BoxGeometry(w, 0.24, 0.025).rotateX(-0.42), 0, y + 0.09, z, acc, 0, 1); K.pair(0.025, 0.22, 0.26, w / 2 + 0.01, y + 0.08, z + 0.07, acc, 1);
    };
    /* ce que toutes les stock-cars partagent : lame, jupes, échappements latéraux, filet de fenêtre, volets et rails de toit, rétroviseurs, pilote */
    K.nascar = (hx) => {
      K.box(1.9, 0.05, 0.3, 0, 0.2, 2.42, DARK, 2); K.pair(0.06, 0.1, 2.5, 0.96, 0.2, 0, DARK); K.pair(0.2, 0.12, 0.1, 0.88, 0.98, 0.5, DARK, 'mir'); K.fins(5, 0.32, 0.13, 0.34, 0.25, -2.22); K.head(0.36, 1.02, -0.38, 1);
      if (L >= 1) { for (const sx of [1, -1]) { K.box(0.4, 0.012, 0.24, sx * 0.22, K.roof(sx * 0.22, -0.62) + 0.004, -0.62, DARK); K.box(0.02, 0.035, 0.9, sx * 0.56, K.roof(sx * 0.56, -0.45) + 0.01, -0.45, DARK); }
        for (let k = 0; k < 5; k++) CarFinish.bar(B, [hx + 0.015, 0.93, -0.1 - k * 0.14], [hx - 0.09, 1.24, -0.12 - k * 0.14], 0.012, DARK); }
    };
    /* ce que toutes les voitures de tourisme partagent : ailes carrées rapportées, lame, jupes, diffuseur, sortie d'air de toit, rétroviseurs */
    K.tourer = (zn) => {
      K.axle(1.35, 0.8, 0.33, 0.3, { in: 0.72, out: 0.975, th: 0.1, span: 1.4 }); K.axle(-1.35, 0.8, 0.33, 0.3, { in: 0.72, out: 0.975, th: 0.1, span: 1.4 });
      K.box(1.74, 0.04, 0.3, 0, 0.12, zn - 0.17, DARK, 2); K.box(1.36, 0.16, 0.05, 0, 0.3, zn - 0.03, DARK); K.pair(0.06, 0.12, 1.75, 0.92, 0.2, 0, DARK); K.pair(0.02, 0.2, 0.03, 0.9, 0.42, 0.86, DARK);
      K.box(1.4, 0.12, 0.05, 0, 0.36, 0.06 - zn, DARK); K.fins(6, 0.24, 0.13, 0.32, 0.2, 0.16 - zn); K.pair(0.2, 0.12, 0.12, 0.92, 1.02, 0.52, DARK, 'mir');
      const zr = -0.18; K.box(0.34, 0.06, 0.24, 0, K.roof(0, zr) + 0.02, zr, DARK);
    };
    /* châssis commun des poids lourds : longerons, roues arrière jumelées sous leurs ailes, carénages, réservoir d'eau des freins, sellette, pare-chocs arrière */
    K.rig = () => {
      K.pair(0.16, 0.26, 5.0, 0.42, 0.72, -0.15, DARK); K.box(0.7, 0.2, 0.4, 0, 0.72, -2.4, DARK); K.axle(-1.85, 0.93, 0.5, 0.62, { in: 0.6, out: 1.25, th: 0.09, span: 1.5 });
      K.hull({ seg: 'shell', z: [-1.2, 0.95], r: 0.07, w: 1.2, wid: [[-1.2, 1.16], [0.95, 1.2]], top: 1.02, bot: 0.3, lo: 0.2, mid: 0.6 });          // carénages latéraux
      K.box(1.5, 0.05, 1.5, 0, 0.98, -1.85, DARK); K.put(new THREE.CylinderGeometry(0.46, 0.46, 0.08, K.L >= 2 ? 20 : 10), 0, 1.05, -1.8, STEEL, 0);          // sellette
      K.put(new THREE.CylinderGeometry(0.24, 0.24, 1.5, K.L >= 2 ? 16 : 8).rotateZ(Math.PI / 2), 0, 1.24, -0.78, STEEL, 0);          // réservoir d'eau
      K.box(2.3, 0.26, 0.14, 0, 0.62, -2.76, K.acc, 0); K.box(2.3, 0.16, 0.05, 0, 0.86, -2.8, DARK); K.pair(0.36, 0.13, 0.04, 0.92, 0.86, -2.83, TAIL); K.pair(0.12, 0.5, 0.12, 0.42, 0.78, -2.68, DARK);
    };
    /* cheminées : elles crachent la fumée noire (06-fx.js) ; chr : chromées */
    K.stacks = (x, z, y, chr) => { for (const sx of [1, -1]) { K.put(new THREE.CylinderGeometry(0.07, 0.07, y - 1.0, K.L >= 2 ? 12 : 6), sx * x, (y + 1.0) / 2, z, chr ? CHROME : STEEL, 0); K.put(new THREE.CylinderGeometry(0.11, 0.11, (y - 1) * 0.5, K.L >= 2 ? 12 : 6), sx * x, 1.0 + (y - 1) * 0.4, z, chr ? STEEL : DARK, 0); } };
    /* pilote derrière la vitre (visible de près) */
    K.head = (x, y, z, s) => { HEAD_LOG = [x, y, z]; helmet(B, x, y, z, s, acc); };
    K.fins = (n, step, h, l, y, z) => { if (L >= 1) for (let k = 0; k < n; k++) K.box(0.016, h, l, (k - (n - 1) / 2) * step, y, z, DARK); };
    K.exh = (x, y, z, r) => { if (L >= 1) for (const sx of x ? [1, -1] : [1]) put(new THREE.CylinderGeometry(r, r, 0.14, 10).rotateX(Math.PI / 2), sx * x, y, z, STEEL, 0); };
    return K;
  }

  /* ---------- les carrosseries ---------- */
  const DRAW = {
    /* Valdoro Vespro : moteur au milieu. Nez court et plongeant, cabine avancée, longue plage arrière à lames, prises d'air dans les flancs */
    gt1(K) {
      const f = K.hull({ z: [-2.27, 2.3], r: 0.16, w: 0.98, wid: [[-2.27, 0.9], [-1.4, 0.96], [-0.3, 0.9], [0.5, 0.9], [1.35, 0.95], [2.3, 0.84]], tum: 0.12, hipIn: 0.5,
        top: [[-2.27, 0.78], [-1.7, 0.82], [-0.9, 0.8], [0, 0.72], [0.8, 0.62], [1.5, 0.5], [2.3, 0.33]], bot: [[-2.27, 0.3], [-1.8, 0.15], [1.9, 0.13], [2.3, 0.17]], hip: [[1.3, 0.13, 0.42], [-1.35, 0.07, 0.5]] });
      K.cab([-1.45, 1.12, 0.72, 0.66], [-0.62, 0.02, 0.5, 1.07], { r: 0.14, crown: 0.03, pil: [[0, 0.33]] });
      for (let k = 0; k < 4; k++) K.box(0.86 - k * 0.05, 0.02, 0.09, 0, 0.96 - k * 0.055, -1.02 - k * 0.17, DARK);          // lames au-dessus du moteur
      K.axle(1.35, 0.79, 0.34, 0.36, { in: 0.7, out: 0.985 }); K.axle(-1.35, 0.775, 0.35, 0.4, { in: 0.7, out: 1.0, th: 0.09 });
      K.pair(0.05, 0.24, 0.42, 0.89, 0.56, -0.62, DARK); K.pair(0.03, 0.03, 0.5, 0.915, 0.7, -0.62, K.body);          // prise d'air
      K.pair(0.05, 0.08, 1.7, 0.9, 0.17, 0, DARK);
      K.lay(0.16, 0.46, 0.66, 1.93, LITE, 0.03); K.pair(0.5, 0.12, 0.05, 0.52, 0.26, 2.27, DARK); K.lay(0.5, 0.2, 0, 1.55, DARK);
      K.box(1.5, 0.17, 0.04, 0, 0.62, -2.265, DARK); K.disc(0.5, 0.65, -2.29, 0.07, 0.04, TAIL, -1); K.disc(0.69, 0.65, -2.29, 0.07, 0.04, TAIL, -1); K.exh(0.12, 0.55, -2.3, 0.05);
      K.box(1.92, 0.04, 0.34, 0, 0.12, 2.27, DARK, 2); K.fins(6, 0.26, 0.15, 0.42, 0.2, -2.16); K.pair(0.18, 0.09, 0.12, 0.86, 0.87, 0.62, DARK, 'mir');
      K.wing(1.84, 0.36, 1.15, -2.08, 0.42); K.head(0.28, 0.79, -0.2, 0.9);
    },
    /* Rheinau Habicht : moteur derrière. Phares ronds et droits, capot court qui plonge entre les ailes, toit rond qui file jusqu'à la poupe, hanches larges */
    gt2(K) {
      K.hull({ z: [-2.26, 2.24], r: 0.2, w: 0.98, wid: [[-2.26, 0.86], [-1.35, 0.97], [-0.2, 0.89], [0.6, 0.88], [1.35, 0.92], [2.24, 0.78]], tum: 0.16, hipIn: 0.42,
        top: [[-2.26, 0.7], [-1.8, 0.84], [-1.1, 0.86], [0, 0.8], [0.8, 0.74], [1.5, 0.62], [2.24, 0.4]], bot: [[-2.26, 0.32], [-1.8, 0.16], [1.9, 0.14], [2.24, 0.2]], hip: [[1.5, 0.16, 0.55], [-1.3, 0.09, 0.55]], crown: 0.02 });
      K.cab([-1.95, 0.98, 0.71, 0.76], [-0.72, 0.14, 0.5, 1.17], { r: 0.16, crown: 0.045, bend: 0.8, pil: [[0, 0.3], [0.5, 0.55]] });
      K.axle(1.35, 0.79, 0.34, 0.36, { in: 0.68, out: 0.985, th: 0.06 }); K.axle(-1.35, 0.775, 0.35, 0.4, { in: 0.7, out: 1.01, th: 0.1 });
      K.disc(0.68, 0.605, 1.98, 0.125, 0.1, LITE, 1, 0.55); K.disc(0.68, 0.595, 1.97, 0.145, 0.09, K.body, 1, 0.55);          // phares ronds dans leur cuvelage
      K.box(1.1, 0.12, 0.05, 0, 0.29, 2.21, DARK); K.pair(0.26, 0.12, 0.05, 0.62, 0.32, 2.14, DARK); K.lay(0.62, 0.24, 0, 1.4, DARK);
      for (let k = 0; k < 5; k++) K.lay(0.8, 0.035, 0, -1.92 - k * 0.055, DARK, 0.02);          // grille du moteur
      K.box(1.62, 0.05, 0.04, 0, 0.665, -2.25, TAIL); K.box(1.5, 0.05, 0.22, 0, 0.78, -2.2, K.body, 1);          // bandeau de feux et béquet
      K.exh(0.14, 0.33, -2.27, 0.055); K.fins(6, 0.24, 0.13, 0.36, 0.22, -2.12); K.pair(0.05, 0.08, 1.7, 0.89, 0.17, 0, DARK);
      K.box(1.66, 0.04, 0.3, 0, 0.17, 2.1, DARK, 2); K.pair(0.18, 0.1, 0.11, 0.86, 0.93, 0.5, DARK, 'mir');
      K.wing(1.86, 0.38, 1.3, -2.1, 0.45); K.head(0.28, 0.87, -0.28, 0.9);
    },
    /* Redstone Bison : la grosse américaine. Calandre haute et noire, capot bosselé, épaules carrées, lunette arrière en pente */
    gt3(K) {
      K.hull({ z: [-2.33, 2.36], r: 0.1, w: 0.98, wid: [[-2.33, 0.9], [-1.35, 0.96], [0, 0.91], [1.35, 0.95], [2.36, 0.87]], tum: 0.06, hipIn: 0.6,
        top: [[-2.33, 0.9], [-1.7, 0.93], [-0.5, 0.88], [0.7, 0.86], [1.6, 0.82], [2.36, 0.72]], bot: [[-2.33, 0.32], [-1.9, 0.17], [2, 0.16], [2.36, 0.2]], hip: [[-1.4, 0.05, 0.6], [1.45, 0.04, 0.6]], crown: 0.02 });
      K.cab([-1.72, 0.72, 0.76, 0.84], [-0.75, -0.08, 0.57, 1.27], { r: 0.09, crown: 0.02, pil: [[0, 0.24], [0.48, 0.53]] });
      K.axle(1.35, 0.79, 0.34, 0.36, { in: 0.7, out: 0.99, th: 0.06 }); K.axle(-1.35, 0.775, 0.35, 0.4, { in: 0.7, out: 1.0, th: 0.06 });
      K.box(1.16, 0.22, 0.05, 0, 0.55, 2.345, DARK); K.box(1.5, 0.14, 0.05, 0, 0.31, 2.345, DARK); K.pair(0.3, 0.1, 0.05, 0.7, 0.6, 2.33, LITE);          // grande bouche et phares minces
      const f = K.tops[0], hb = K.L >= 1 ? CarFinish.rbox(0.62, 0.09, 1.2, 0.04) : new THREE.BoxGeometry(0.62, 0.09, 1.2); K.put(hb, 0, f(0, 1.35) + 0.015, 1.35, K.acc, 1);          // bosse du capot
      K.lay(0.2, 0.34, 0.52, 1.4, DARK);
      for (const x of [0.5, 0.62, 0.74]) K.pair(0.075, 0.16, 0.05, x, 0.7, -2.32, TAIL);          // trois barres de chaque côté
      K.box(1.6, 0.18, 0.04, 0, 0.45, -2.31, DARK); K.exh(0.5, 0.3, -2.33, 0.06); K.fins(6, 0.28, 0.14, 0.36, 0.24, -2.18); K.pair(0.06, 0.1, 1.7, 0.93, 0.18, 0, DARK);
      K.box(1.96, 0.04, 0.32, 0, 0.13, 2.34, DARK, 2); K.pair(0.2, 0.12, 0.12, 0.88, 0.99, 0.42, DARK, 'mir');
      K.wing(1.86, 0.4, 1.34, -2.13, 0.55); K.head(0.32, 0.94, -0.42, 0.95);
    },
    /* Valdoro Ombra : pas d'aileron. Deux grandes ailes, une bulle étroite au milieu, une poupe haute et coupée net, deux petites dérives */
    hyper1(K) {
      K.hull({ z: [-2.46, 2.44], r: 0.12, w: 1, wid: [[-2.46, 0.93], [-1.55, 0.92], [0, 0.93], [1.5, 0.91], [2.44, 0.88]], tum: 0.05, hipIn: 0.46,
        top: [[-2.46, 0.62], [-1.9, 0.56], [-1, 0.52], [0, 0.48], [0.9, 0.42], [1.7, 0.33], [2.44, 0.22]], bot: [[-2.46, 0.34], [-1.7, 0.13], [2, 0.1], [2.44, 0.13]], hip: [[1.45, 0.3, 0.62], [-1.45, 0.24, 0.8]], lo: 0.12 });
      K.hull({ seg: 'shell', z: [-2.3, -0.5], r: 0.08, w: 0.4, wid: [[-2.3, 0.16], [-1.2, 0.3], [-0.5, 0.36]], tum: 0.3, top: [[-2.3, 0.72], [-1.4, 0.88], [-0.5, 1.0]], bot: 0.42, col: (cx, cy, cz, nx, ny) => (Math.abs(nx) > 0.5 ? DARK : K.acc) });          // capot moteur
      K.cab([-0.9, 0.98, 0.52, 0.44], [-0.5, 0.16, 0.36, 1.01], { r: 0.14, crown: 0.02, roof: DARK, pil: [[0, 0.2]] });
      K.axle(1.5, 0.77, 0.34, 0.36, { in: 0.6, out: 0.98, th: 0.07 }); K.axle(-1.55, 0.74, 0.35, 0.42, { in: 0.56, out: 0.98, th: 0.08 });
      K.pair(0.035, 0.24, 0.62, 0.93, 0.9, -2.12, K.acc, 1); K.box(1.84, 0.035, 0.24, 0, 0.8, -2.36, DARK, 1);          // dérives et lame de bord de fuite
      for (const y of [0.42, 0.5, 0.58]) K.pair(0.3, 0.035, 0.05, 0.72, y, -2.455, TAIL);          // trois griffes rouges
      for (const [dx, y] of [[0, 0.56], [0.07, 0.49], [0.14, 0.42]]) K.pair(0.2, 0.035, 0.1, 0.72 + dx * 0.6, y, 2.13 + dx, LITE);
      K.pair(0.06, 0.2, 1.3, 0.9, 0.26, 0, DARK); K.fins(8, 0.2, 0.22, 0.6, 0.24, -2.2); K.box(0.9, 0.1, 0.05, 0, 0.2, 2.43, DARK);
      K.box(1.94, 0.04, 0.32, 0, 0.1, 2.36, DARK, 2); K.pair(0.2, 0.07, 0.12, 0.74, 0.86, 0.95, DARK, 'mir'); K.head(0, 0.76, -0.12, 0.85);
    },
    /* Kitano Raijin : tout en angles. Ailes plates comme des ponts, nez détaché, prise d'air sur le toit, aileron en pont porté par ses joues */
    hyper2(K) {
      K.hull({ z: [-2.44, 2.3], r: 0.07, w: 0.62, wid: [[-2.44, 0.6], [0, 0.62], [1.4, 0.44], [2.3, 0.3]], top: [[-2.44, 0.56], [-1.2, 0.56], [0, 0.54], [1.2, 0.48], [2.3, 0.3]], bot: [[-2.44, 0.3], [-1.8, 0.12], [2.3, 0.14]], lo: 0.12 });          // coque centrale
      for (const sx of [1, -1]) for (const [z0, z1, top, bot] of [[0.82, 2.42, [[0.82, 0.62], [1.2, 0.71], [1.8, 0.7], [2.42, 0.5]], [[0.82, 0.42], [2.42, 0.36]]], [-2.46, -0.62].concat([[[-2.46, 0.68], [-1.9, 0.76], [-1.2, 0.75], [-0.62, 0.6]], [[-2.46, 0.36], [-0.62, 0.3]]])]) {
        const g = CarFinish.rbox(0.46, 1, z1 - z0, 0.07), t = curve(top), b = curve(bot), zc = (z0 + z1) / 2; deform(g, (p) => { const z = p.z + zc; p.y = b(z) + (t(z) - b(z)) * (p.y + 0.5) - 0.5; });
        K.put(g, sx * 0.75, 0.5, zc, (cx, cy, cz, nx, ny) => (ny < -0.5 ? DARK : ny > 0.5 ? K.body : cy < 0.42 ? DARK : K.acc), 1);
      }
      K.hull({ seg: 'shell', z: [-1.5, 0.9], r: 0.08, w: 0.95, wid: [[-1.5, 0.94], [0, 0.9], [0.9, 0.9]], top: [[-1.5, 0.52], [-0.5, 0.5], [0.4, 0.38], [0.9, 0.24]], bot: 0.12, col: (cx, cy, cz, nx, ny) => (ny > 0.5 ? K.body : DARK) });          // pontons
      K.cab([-0.95, 0.92, 0.5, 0.5], [-0.48, 0.14, 0.36, 1.0], { r: 0.1, pil: [[0, 0.22]] });
      K.hull({ seg: 'shell', z: [-1.75, -0.3], r: 0.06, w: 0.32, wid: [[-1.75, 0.2], [-0.3, 0.3]], top: [[-1.75, 0.72], [-0.9, 0.95], [-0.3, 0.99]], bot: 0.48, col: K.body });
      K.box(0.34, 0.13, 0.3, 0, 1.045, -0.36, K.body); K.box(0.27, 0.08, 0.02, 0, 1.05, -0.205, DARK);          // prise d'air de toit
      K.axle(1.5, 0.77, 0.34, 0.36, { in: 0.6, out: 0.975, th: 0.045, col: DARK }); K.axle(-1.55, 0.74, 0.35, 0.42, { in: 0.56, out: 0.975, th: 0.045, col: DARK });
      K.pair(0.045, 0.52, 0.62, 0.95, 0.94, -2.16, K.acc, 1); if (K.L < 1) K.box(1.88, 0.05, 0.46, 0, 1.17, -2.18, K.acc, 1); else { CarFinish.wing(K.B, 1.88, 0.44, 0.05, 0, 1.15, -2.14, 0.1, K.acc, 1); CarFinish.wing(K.B, 1.86, 0.14, 0.03, 0, 1.23, -2.4, 0.5, DARK, 1); }
      K.box(1.5, 0.03, 0.04, 0, 0.5, 2.33, LITE); K.pair(0.1, 0.2, 0.05, 0.9, 0.5, 2.38, LITE); K.pair(0.05, 0.3, 0.05, 0.94, 0.55, -2.46, TAIL); K.box(1.0, 0.03, 0.04, 0, 0.5, -2.45, TAIL);
      K.pair(0.03, 0.3, 0.05, 0.36, 0.32, 2.18, DARK); K.fins(6, 0.2, 0.2, 0.56, 0.22, -2.2);
      K.box(1.94, 0.04, 0.42, 0, 0.12, 2.19, DARK, 2); K.pair(0.2, 0.08, 0.12, 0.74, 0.76, 1.0, DARK, 'mir'); K.head(0, 0.76, -0.12, 0.85);
    },
    /* Kitano Hachi : le petit coupé anguleux des années 80, phares escamotables ouverts, hayon, ailes rapportées */
    drift1(K) {
      K.hull({ z: [-2.12, 2.1], r: 0.07, w: 0.86, wid: [[-2.12, 0.8], [-1.35, 0.85], [1.35, 0.85], [2.1, 0.78]], tum: 0.05, top: [[-2.12, 0.8], [-1.6, 0.83], [0.4, 0.78], [1.3, 0.73], [2.1, 0.62]], bot: [[-2.12, 0.3], [-1.8, 0.18], [2.1, 0.2]], lo: 0.2, mid: 0.58 });
      K.cab([-1.82, 0.66, 0.72, 0.78], [-0.92, -0.06, 0.56, 1.2], { r: 0.07, crown: 0.015, pil: [[0, 0.13], [0.42, 0.47]] });
      K.axle(1.35, 0.8, 0.33, 0.36, { in: 0.76, out: 1.0, th: 0.07, col: DARK, span: 1.3 }); K.axle(-1.35, 0.78, 0.33, 0.4, { in: 0.76, out: 1.0, th: 0.07, col: DARK, span: 1.3 });
      const f = K.tops[0]; K.pair(0.36, 0.17, 0.12, 0.54, f(0.54, 1.72) + 0.075, 1.72, K.body); K.pair(0.3, 0.12, 0.02, 0.54, f(0.54, 1.78) + 0.09, 1.79, WARM);          // phares levés
      K.box(1.4, 0.1, 0.05, 0, 0.5, 2.09, DARK); K.box(1.0, 0.13, 0.05, 0, 0.29, 2.09, DARK); K.pair(0.2, 0.08, 0.05, 0.68, 0.5, 2.1, [1, 0.55, 0.12]);
      K.box(1.5, 0.15, 0.04, 0, 0.68, -2.1, DARK); K.pair(0.42, 0.11, 0.04, 0.55, 0.68, -2.115, TAIL); K.box(1.5, 0.1, 0.12, 0, 0.86, -2.08, K.acc, 1);          // becquet de hayon
      K.box(1.72, 0.04, 0.3, 0, 0.18, 2.12, DARK, 2); K.pair(0.05, 0.1, 1.7, 0.85, 0.2, 0, DARK); K.pair(0.18, 0.1, 0.1, 0.84, 0.9, 0.46, DARK, 'mir');
      K.put(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 10).rotateX(Math.PI / 2), -0.5, 0.24, -2.12, STEEL, 0); K.head(0.33, 0.93, -0.42, 0.92);
    },
    /* Rheinau Kombi : le break. Long toit jusqu'au hayon, galerie, calandre à deux naseaux */
    drift2(K) {
      K.hull({ z: [-2.2, 2.2], r: 0.09, w: 0.87, wid: [[-2.2, 0.82], [-1.35, 0.86], [1.35, 0.86], [2.2, 0.8]], tum: 0.05, top: [[-2.2, 0.86], [-1.2, 0.87], [0.5, 0.84], [1.4, 0.8], [2.2, 0.72]], bot: [[-2.2, 0.32], [-1.8, 0.19], [2.2, 0.2]], lo: 0.18, mid: 0.56, crown: 0.015 });
      K.cab([-2.12, 0.62, 0.76, 0.84], [-1.86, -0.1, 0.62, 1.32], { r: 0.08, crown: 0.02, pil: [[0, 0.06], [0.3, 0.34], [0.6, 0.64]] });
      K.axle(1.35, 0.8, 0.33, 0.36, { in: 0.76, out: 1.0, th: 0.06, span: 1.35 }); K.axle(-1.35, 0.78, 0.33, 0.4, { in: 0.76, out: 1.0, th: 0.06, span: 1.35 });
      K.pair(0.035, 0.035, 1.5, 0.52, 1.375, -0.98, STEEL); for (const z of [-1.6, -0.4]) K.pair(0.03, 0.06, 0.05, 0.52, 1.345, z, STEEL);          // barres de toit
      K.box(1.3, 0.05, 0.24, 0, 1.35, -1.98, K.acc, 1);          // becquet au bout du toit
      K.pair(0.15, 0.18, 0.05, 0.1, 0.57, 2.19, CHROME); K.pair(0.11, 0.14, 0.03, 0.1, 0.57, 2.215, DARK); K.pair(0.34, 0.12, 0.05, 0.52, 0.6, 2.18, WARM); K.box(1.2, 0.14, 0.05, 0, 0.31, 2.19, DARK);
      K.pair(0.13, 0.32, 0.05, 0.73, 0.68, -2.19, TAIL); K.box(1.3, 0.12, 0.05, 0, 0.36, -2.19, DARK); K.exh(0.45, 0.25, -2.2, 0.05);
      K.box(1.78, 0.04, 0.3, 0, 0.18, 2.2, DARK, 2); K.pair(0.05, 0.1, 1.7, 0.86, 0.2, 0, DARK); K.pair(0.2, 0.11, 0.1, 0.86, 0.97, 0.4, DARK, 'mir'); K.head(0.35, 0.99, -0.42, 0.95);
    },
    /* Valdoro Puce : la toute petite. Un œuf sur quatre roues écartées, phares ronds, toit bombé */
    rx1(K) {
      K.hull({ z: [-1.88, 1.9], r: 0.26, w: 0.88, wid: [[-1.88, 0.74], [-1.2, 0.86], [0, 0.84], [1.2, 0.86], [1.9, 0.68]], tum: 0.1, top: [[-1.88, 0.94], [-1.2, 1.0], [0, 0.98], [0.8, 0.95], [1.4, 0.86], [1.9, 0.68]], bot: [[-1.88, 0.42], [-1.5, 0.3], [1.5, 0.3], [1.9, 0.38]], crown: 0.05, lo: 0.2, mid: 0.55 });
      K.cab([-1.72, 0.92, 0.74, 0.93], [-1.12, -0.02, 0.56, 1.52], { r: 0.2, crown: 0.06, bend: 0.85, pil: [[0, 0.2], [0.45, 0.52]] });
      K.axle(1.3, 0.8, 0.34, 0.34, { in: 0.74, out: 0.985, th: 0.1 }); K.axle(-1.25, 0.8, 0.34, 0.34, { in: 0.74, out: 0.985, th: 0.1 });
      K.disc(0.56, 0.74, 1.79, 0.14, 0.12, CHROME, 1, 0.25); K.disc(0.56, 0.745, 1.81, 0.115, 0.13, WARM, 1, 0.25); K.box(0.8, 0.12, 0.06, 0, 0.5, 1.86, DARK); K.disc(0.24, 0.62, 1.88, 0.07, 0.06, WARM, 1);
      K.disc(0.62, 0.82, -1.8, 0.09, 0.12, TAIL, -1); K.box(0.7, 0.12, 0.05, 0, 0.5, -1.86, DARK); K.exh(0, 0.38, -1.88, 0.06);
      K.box(1.5, 0.06, 0.4, 0, 1.6, -1.5, K.acc, 1); K.pair(0.04, 0.2, 0.4, 0.75, 1.54, -1.5, K.acc, 1); K.pair(0.05, 0.26, 0.1, 0.4, 1.46, -1.42, DARK, 1);
      const yr = K.roof(0, -0.06); K.box(0.4, 0.08, 0.24, 0, yr + 0.015, -0.06, DARK); K.box(1.7, 0.08, 0.26, 0, 0.28, 1.88, DARK, 2);
      K.pair(0.34, 0.32, 0.03, 0.82, 0.3, -1.7, DARK); K.pair(0.2, 0.12, 0.1, 0.84, 1.06, 0.5, DARK, 'mir'); K.head(0.34, 1.16, -0.4, 1);
    },
    /* Kitano Yama : la berline de rallye. Quatre portes, vraie malle, prise d'air sur le capot, aileron haut sur la malle */
    rx2(K) {
      K.hull({ z: [-2.05, 2.05], r: 0.11, w: 0.88, wid: [[-2.05, 0.82], [-1.2, 0.87], [1.2, 0.87], [2.05, 0.8]], tum: 0.05, top: [[-2.05, 1.0], [-1.4, 1.02], [0.6, 0.98], [1.3, 0.93], [2.05, 0.82]], bot: [[-2.05, 0.42], [-1.6, 0.31], [1.6, 0.3], [2.05, 0.34]], lo: 0.2, mid: 0.54, crown: 0.02 });
      K.cab([-1.38, 0.78, 0.75, 0.97], [-0.9, 0.02, 0.59, 1.47], { r: 0.09, crown: 0.02, pil: [[0, 0.14], [0.46, 0.52]] });
      K.axle(1.3, 0.8, 0.34, 0.34, { in: 0.76, out: 0.985, th: 0.08 }); K.axle(-1.25, 0.8, 0.34, 0.34, { in: 0.76, out: 0.985, th: 0.08 });
      const f = K.tops[0], yh = f(0, 1.2); K.box(0.56, 0.11, 0.42, 0, yh + 0.03, 1.15, K.body); K.box(0.48, 0.07, 0.02, 0, yh + 0.035, 1.365, DARK);          // prise d'air du capot
      K.box(0.8, 0.12, 0.05, 0, 0.72, 2.04, DARK); K.box(1.3, 0.17, 0.05, 0, 0.47, 2.04, DARK); K.pair(0.3, 0.13, 0.05, 0.6, 0.74, 2.03, WARM); K.disc(0.55, 0.48, 2.07, 0.09, 0.05, WARM, 1);
      K.pair(0.34, 0.12, 0.05, 0.62, 0.86, -2.04, TAIL); K.box(1.3, 0.12, 0.05, 0, 0.5, -2.04, DARK); K.exh(0.5, 0.36, -2.06, 0.055);
      K.wing(1.66, 0.36, 1.47, -1.85, 0.55, { ep: 0.24, dz: 0.02 });
      const yr = K.roof(0, -0.03); K.box(0.42, 0.08, 0.22, 0, yr + 0.015, -0.03, DARK); K.box(1.76, 0.08, 0.28, 0, 0.27, 2.06, DARK, 2);
      K.pair(0.34, 0.32, 0.03, 0.82, 0.3, -1.72, DARK); K.pair(0.2, 0.12, 0.1, 0.86, 1.1, 0.55, DARK, 'mir'); K.head(0.35, 1.13, -0.35, 1);
    },
    /* Halcyon Breaker : la stock-car profilée. Nez bas, toit fuyant qui rejoint la malle */
    stock1(K) {
      K.hull({ z: [-2.42, 2.42], r: 0.12, w: 0.98, wid: [[-2.42, 0.92], [-1.4, 0.98], [0, 0.95], [1.5, 0.98], [2.42, 0.86]], tum: 0.05, hipIn: 0.55, top: [[-2.42, 0.88], [-1.2, 0.9], [0.4, 0.86], [1.4, 0.78], [2.42, 0.53]], bot: [[-2.42, 0.26], [-2, 0.19], [2, 0.18], [2.42, 0.2]], hip: [[1.5, 0.06, 0.55], [-1.5, 0.04, 0.55]], lo: 0.18, mid: 0.52 });
      K.cab([-2.02, 0.96, 0.84, 0.85], [-0.95, 0.06, 0.66, 1.33], { r: 0.1, crown: 0.02, pil: [[0, 0.2]] });
      K.axle(1.5, 0.86, 0.33, 0.34); K.axle(-1.5, 0.86, 0.33, 0.34);
      K.box(1.1, 0.13, 0.05, 0, 0.33, 2.4, DARK); K.lay(0.36, 0.2, 0.6, 2.2, WARM, 0.03); K.lay(0.5, 0.5, 0, 1.45, DARK); K.pair(0.5, 0.08, 0.05, 0.62, 0.7, -2.41, TAIL); K.box(1.7, 0.12, 0.04, 0, 0.42, -2.41, DARK); K.exh(0.4, 0.28, -2.43, 0.06);
      K.spoil(1.82, 0.88, -2.36); K.nascar(0.83);
    },
    /* Ironwood Rapid : la stock-car carrée. Calandre verticale, pavillon court, malle bien dessinée */
    stock2(K) {
      K.hull({ z: [-2.42, 2.4], r: 0.07, w: 0.98, wid: [[-2.42, 0.94], [0, 0.97], [2.4, 0.93]], tum: 0.02, top: [[-2.42, 0.87], [-1.2, 0.89], [0.6, 0.89], [2.4, 0.8]], bot: [[-2.42, 0.26], [-2, 0.19], [2, 0.18], [2.4, 0.2]], lo: 0.18, mid: 0.52, crown: 0.02 });
      K.cab([-1.62, 0.82, 0.86, 0.87], [-1.12, 0.12, 0.72, 1.35], { r: 0.06, crown: 0.01, pil: [[0, 0.2], [0.48, 0.52]] });
      K.axle(1.5, 0.86, 0.33, 0.34); K.axle(-1.5, 0.86, 0.33, 0.34);
      K.box(1.0, 0.24, 0.04, 0, 0.6, 2.4, DARK); for (let k = 0; k < 3; k++) K.box(0.96, 0.025, 0.03, 0, 0.53 + k * 0.07, 2.425, CHROME); K.box(1.6, 0.13, 0.04, 0, 0.33, 2.4, DARK); K.pair(0.3, 0.17, 0.05, 0.69, 0.64, 2.4, WARM); K.lay(0.18, 0.5, 0.42, 1.4, DARK);
      K.pair(0.24, 0.2, 0.05, 0.72, 0.66, -2.42, TAIL); K.box(1.1, 0.16, 0.04, 0, 0.64, -2.42, DARK); K.exh(0.4, 0.28, -2.43, 0.06);
      K.spoil(1.84, 0.87, -2.36); K.nascar(0.86);
    },
    /* Ironwood Timber : le pick-up moderne. Capot haut et bombé, double cabine, benne courte et bâchée */
    truck1(K) {
      K.hull({ z: [-2.75, 2.75], r: 0.14, w: 1.02, wid: [[-2.75, 0.98], [0, 1.0], [1.7, 1.02], [2.75, 0.94]], tum: 0.03, hipIn: 0.6, top: [[-2.75, 1.27], [0.6, 1.27], [1.7, 1.25], [2.75, 1.12]], bot: [[-2.75, 0.42], [-2.2, 0.32], [2.2, 0.32], [2.75, 0.36]], hip: [[1.75, 0.04, 0.6]], crown: 0.02, lo: 0.24, mid: 0.56 });
      K.cab([-0.95, 1.75, 0.95, 1.25], [-0.8, 0.72, 0.82, 2.08], { r: 0.12, crown: 0.02, back: K.body, pil: [[0, 0.1], [0.42, 0.48]] });
      K.axle(1.7, 0.84, 0.42, 0.4, { in: 0.8, out: 1.06, th: 0.08, col: DARK, span: 1.35 }); K.axle(-1.75, 0.84, 0.42, 0.4, { in: 0.8, out: 1.06, th: 0.08, col: DARK, span: 1.35 });
      K.box(1.86, 0.03, 1.66, 0, 1.28, -1.82, DARK, 1); K.spoil(1.9, 1.27, -2.66);
      K.box(1.3, 0.42, 0.06, 0, 0.88, 2.73, DARK); K.box(1.3, 0.05, 0.05, 0, 0.88, 2.765, CHROME); K.pair(0.26, 0.34, 0.06, 0.8, 0.92, 2.68, WARM); K.box(1.9, 0.18, 0.16, 0, 0.5, 2.74, DARK, 2);
      K.pair(0.14, 0.42, 0.05, 0.9, 1.0, -2.74, TAIL); K.box(1.9, 0.16, 0.12, 0, 0.5, -2.74, DARK); K.pair(0.08, 0.1, 2.1, 1.0, 0.34, 0, DARK); K.pair(0.24, 0.18, 0.12, 1.06, 1.5, 1.25, DARK, 'mir'); K.head(0.42, 1.62, 0.5, 1);
    },
    /* Halcyon Drover : le vieux pick-up. Capot étroit entre deux ailes rondes, cabine en boule, benne à ailes séparées */
    truck2(K) {
      K.hull({ z: [-0.4, 2.6], r: 0.24, w: 0.8, wid: [[-0.4, 0.96], [0.9, 0.94], [1.7, 0.72], [2.6, 0.5]], top: [[-0.4, 1.26], [0.9, 1.27], [1.8, 1.24], [2.6, 1.05]], bot: 0.36, crown: 0.04, lo: 0.22, mid: 0.55 });
      K.put(new THREE.BoxGeometry(1.6, 0.84, 2.3, 2, 2, 4), 0, 0.82, -1.57, (cx, cy) => (cy > 0.82 ? K.body : DARK), 1);          // benne : une simple caisse
      K.cab([-0.5, 1.36, 0.92, 1.24], [-0.36, 0.72, 0.7, 2.1], { r: 0.24, crown: 0.06, back: K.body, pil: [[0, 0.16]] });
      K.axle(1.7, 0.84, 0.42, 0.4, { in: 0.5, out: 1.06, th: 0.16, span: 1.6 }); K.axle(-1.75, 0.84, 0.42, 0.4, { in: 0.74, out: 1.06, th: 0.14, span: 1.6 });
      K.box(1.5, 0.03, 2.1, 0, 1.25, -1.56, DARK, 1); K.spoil(1.6, 1.24, -2.64); K.pair(0.2, 0.05, 1.9, 0.94, 0.42, 0.05, DARK);
      for (let k = 0; k < 5; k++) K.box(0.7 - k * 0.03, 0.04, 0.05, 0, 0.62 + k * 0.09, 2.6 - k * 0.012, CHROME); K.disc(0.74, 0.92, 2.28, 0.16, 0.2, CHROME, 1); K.disc(0.74, 0.92, 2.3, 0.13, 0.2, WARM, 1);
      K.box(1.8, 0.14, 0.12, 0, 0.46, 2.66, CHROME, 2); K.box(1.7, 0.14, 0.12, 0, 0.46, -2.74, CHROME); K.pair(0.1, 0.2, 0.06, 0.86, 0.86, -2.66, TAIL); K.pair(0.08, 0.05, 0.2, 0.8, 0.86, -2.58, DARK); K.pair(0.22, 0.16, 0.08, 1.02, 1.5, 0.95, CHROME, 'mir'); K.head(0.38, 1.62, 0.45, 1);
    },
    /* Halcyon Condor : l'ancienne des grands ovales. Nez en pointe rapporté, lunette fuyante, aileron plus haut que le toit */
    vintage1(K) {
      K.hull({ z: [-2.6, 2.68], r: 0.18, w: 0.97, wid: [[-2.6, 0.88], [-1.5, 0.96], [1.4, 0.95], [2.0, 0.84], [2.68, 0.5]], tum: 0.06, hipIn: 0.5, top: [[-2.6, 0.82], [-1.4, 0.86], [0.6, 0.84], [1.5, 0.78], [2.1, 0.6], [2.68, 0.36]], bot: [[-2.6, 0.3], [-2.1, 0.22], [2.1, 0.2], [2.68, 0.22]], hip: [[1.5, 0.06, 0.5], [-1.55, 0.05, 0.5]], lo: 0.2, mid: 0.56 });
      K.cab([-1.95, 0.62, 0.79, 0.84], [-1.25, -0.02, 0.62, 1.35], { r: 0.14, crown: 0.02, pil: [[0, 0.24]] });
      K.axle(1.55, 0.88, 0.34, 0.32); K.axle(-1.55, 0.88, 0.34, 0.32);
      K.pair(0.05, 0.94, 0.42, 0.78, 1.25, -2.3, K.acc, 1); K.box(1.66, 0.05, 0.36, 0, 1.72, -2.36, K.acc, 1);          // l'aileron géant
      K.lay(0.3, 0.16, 0.42, 2.18, WARM, 0.03); K.box(0.6, 0.07, 0.05, 0, 0.27, 2.66, DARK); for (const z of [1.5]) K.lay(0.22, 0.26, 0.62, z, DARK, 0.05); K.box(0.5, 0.04, 0.24, 0, 0.17, 2.56, DARK, 2);
      K.box(1.5, 0.16, 0.04, 0, 0.66, -2.59, DARK); K.pair(0.56, 0.1, 0.04, 0.42, 0.66, -2.61, TAIL); K.box(1.84, 0.13, 0.12, 0, 0.42, -2.62, CHROME); K.exh(0.45, 0.26, -2.62, 0.05);
      K.pair(0.2, 0.12, 0.1, 0.86, 0.98, 0.3, CHROME, 'mir'); K.head(0.35, 1.02, -0.6, 1);
    },
    /* Ironwood Baron : la berline officielle des années 70. Arêtes vives, capot interminable, phares superposés, toit en vinyle */
    vintage2(K) {
      K.hull({ z: [-2.58, 2.58], r: 0.06, w: 0.97, wid: [[-2.58, 0.92], [0, 0.96], [2.58, 0.92]], tum: 0.03, top: [[-2.58, 0.82], [-1.4, 0.86], [0.6, 0.85], [2.58, 0.8]], bot: [[-2.58, 0.32], [-2.1, 0.23], [2.1, 0.22], [2.58, 0.28]], lo: 0.2, mid: 0.6, crown: 0.02 });
      K.cab([-1.75, 0.56, 0.84, 0.84], [-1.42, 0.02, 0.7, 1.36], { r: 0.06, crown: 0.01, roof: K.acc, pil: [[0, 0.22], [0.52, 0.56]] });
      K.axle(1.55, 0.88, 0.34, 0.32); K.axle(-1.55, 0.88, 0.34, 0.32);
      K.box(1.0, 0.32, 0.05, 0, 0.6, 2.57, DARK); for (let k = 0; k < 7; k++) K.box(0.02, 0.3, 0.03, (k - 3) * 0.15, 0.6, 2.6, CHROME); K.pair(0.26, 0.4, 0.04, 0.74, 0.6, 2.57, CHROME);
      for (const y of [0.69, 0.5]) K.disc(0.74, y, 2.6, 0.085, 0.05, WARM, 1);
      K.box(1.94, 0.15, 0.16, 0, 0.35, 2.63, CHROME, 2); K.box(1.94, 0.15, 0.16, 0, 0.4, -2.62, CHROME); K.pair(0.62, 0.11, 0.04, 0.56, 0.66, -2.59, TAIL); K.box(0.4, 0.11, 0.04, 0, 0.66, -2.59, CHROME);
      K.pair(0.02, 0.03, 4.4, 0.965, 0.52, 0, CHROME); K.box(1.7, 0.05, 0.18, 0, 0.86, -2.44, K.acc, 1); K.exh(0.45, 0.24, -2.6, 0.045); K.pair(0.2, 0.12, 0.1, 0.9, 0.98, 0.3, CHROME, 'mir'); K.head(0.38, 1.02, -0.55, 1);
    },
    /* Ironwood Splinter : une planche inclinée. Nez au ras du sol, flancs plats, poupe haute, petite cabine avancée et panneaux de custode */
    late1(K) {
      const f = K.hull({ z: [-2.25, 2.28], r: 0.05, w: 0.95, wid: [[-2.25, 0.95], [1.2, 0.95], [2.28, 0.9]], top: [[-2.25, 0.96], [-1, 0.9], [0.6, 0.8], [2.28, 0.32]], bot: [[-2.25, 0.3], [-1.9, 0.18], [2.28, 0.16]], lo: 0.12, mid: 0.36 });
      K.cab([-1.1, 0.78, 0.76, 0.84], [-0.72, 0.06, 0.58, 1.24], { r: 0.07, pil: [[0, 0.16]] });
      K.axle(1.42, 0.84, 0.32, 0.32, { in: 0.8, out: 0.99, th: 0.05, span: 1.3 }); K.axle(-1.42, 0.84, 0.32, 0.34);
      for (const sx of [1, -1]) { const g = new THREE.BoxGeometry(0.03, 0.26, 1.2); deform(g, (p) => { if (p.y > 0) p.y -= 0.24 * (0.5 - p.z / 1.2); }); K.put(g, sx * 0.72, f(0, -1.4) + 0.12, -1.4, K.body, 0, 1); }          // panneaux de custode
      K.box(1.86, 0.3, 0.05, 0, 1.06, -2.24, K.acc, 1); K.pair(0.04, 0.3, 0.34, 0.92, 1.06, -2.1, K.acc, 1);
      K.box(1.84, 0.05, 0.26, 0, 0.17, 2.24, DARK, 2); K.lay(0.26, 0.14, 0.62, 2.0, WARM, 0.025); K.lay(0.5, 0.4, 0, 1.2, DARK); K.pair(0.36, 0.1, 0.05, 0.62, 0.72, -2.26, TAIL); K.box(1.6, 0.14, 0.04, 0, 0.48, -2.26, DARK);
      K.pair(0.2, 0.1, 0.1, 0.84, 0.94, 0.4, DARK, 'mir'); K.head(0.3, 0.98, -0.3, 1);
    },
    /* Ironwood Familiale : un break à bois, sans vitres, déjà plié de partout */
    derby1(K) {
      const wood = [0.42, 0.27, 0.15];
      K.hull({ z: [-2.5, 2.5], r: 0.1, w: 1, wid: [[-2.5, 0.95], [0, 1], [2.5, 0.95]], top: [[-2.5, 0.96], [0.8, 0.98], [2.5, 0.88]], bot: [[-2.5, 0.34], [-2, 0.27], [2, 0.26], [2.5, 0.32]], dent: 0.08, lo: 0.2, mid: 0.6 });
      K.cab([-2.42, 0.86, 0.86, 0.95], [-2.3, 0.28, 0.76, 1.54], { r: 0.08, glass: DARK, pil: [[0.02, 0.07], [0.32, 0.38], [0.62, 0.68]] });
      K.axle(1.6, 0.86, 0.34, 0.32); K.axle(-1.6, 0.86, 0.34, 0.32);
      K.pair(0.03, 0.2, 1.5, 0.995, 0.6, -0.2, wood); K.pair(0.04, 0.04, 1.7, 0.56, 1.59, -1.2, CHROME); K.pair(0.05, 0.08, 0.05, 0.56, 1.55, -0.45, CHROME); K.pair(0.05, 0.08, 0.05, 0.56, 1.55, -1.95, CHROME);
      K.box(2.1, 0.3, 0.3, 0, 0.45, 2.55, CHROME, 2); K.box(2.1, 0.3, 0.3, 0, 0.45, -2.55, CHROME); K.pair(0.2, 0.2, 0.05, 0.72, 0.74, 2.47, WARM); K.box(1.0, 0.18, 0.05, 0, 0.74, 2.47, DARK); K.head(0.42, 1.2, -0.3, 1);
    },
    /* Morvane Bourrasque : la berline de tourisme. Trois volumes, ailes carrées rapportées, lame et grand aileron en col de cygne */
    tour(K) {
      K.hull({ z: [-2.31, 2.3], r: 0.09, w: 0.92, wid: [[-2.31, 0.87], [-1.35, 0.91], [0, 0.9], [1.35, 0.91], [2.3, 0.84]], tum: 0.04, hipIn: 0.55, top: [[-2.31, 0.98], [-1.7, 1.0], [0.6, 0.95], [1.5, 0.89], [2.3, 0.76]], bot: [[-2.31, 0.28], [-1.8, 0.14], [2, 0.13], [2.3, 0.17]], lo: 0.18, mid: 0.52, crown: 0.02 });
      K.cab([-1.72, 0.94, 0.8, 0.95], [-1.16, 0.0, 0.64, 1.42], { r: 0.09, crown: 0.02, pil: [[0, 0.13], [0.41, 0.52]] });
      K.tourer(2.3); K.box(0.84, 0.13, 0.05, 0, 0.63, 2.28, DARK); K.pair(0.32, 0.13, 0.05, 0.59, 0.63, 2.29, LITE); K.pair(0.36, 0.13, 0.05, 0.6, 0.82, -2.29, TAIL); K.box(0.8, 0.04, 0.04, 0, 0.83, -2.3, DARK);
      K.wing(1.72, 0.34, 1.33, -2.1, 0.46, { ep: 0.24, dz: 0.12 }); K.head(0.34, 1.06, -0.36, 0.98);
    },
    /* Valdoro Lesto : la compacte. Hayon presque droit, toit long, aileron posé au bout du toit */
    tour1(K) {
      K.hull({ z: [-2.24, 2.24], r: 0.14, w: 0.92, wid: [[-2.24, 0.84], [-1.35, 0.91], [0, 0.89], [1.35, 0.91], [2.24, 0.78]], tum: 0.06, top: [[-2.24, 1.0], [-1.4, 1.02], [0.6, 0.96], [1.4, 0.9], [2.24, 0.72]], bot: [[-2.24, 0.28], [-1.8, 0.14], [2, 0.13], [2.24, 0.18]], lo: 0.18, mid: 0.5, crown: 0.03 });
      K.cab([-2.02, 0.92, 0.79, 0.96], [-1.5, 0.05, 0.62, 1.47], { r: 0.12, crown: 0.03, pil: [[0, 0.13], [0.36, 0.41]] });
      K.tourer(2.24); K.box(0.5, 0.1, 0.05, 0, 0.66, 2.22, DARK); K.pair(0.28, 0.16, 0.1, 0.52, 0.62, 2.2, LITE); K.pair(0.16, 0.3, 0.06, 0.63, 0.84, -2.21, TAIL);
      K.box(1.5, 0.05, 0.34, 0, 1.52, -1.72, K.acc, 1); K.pair(0.03, 0.2, 0.4, 0.75, 1.47, -1.74, DARK, 1); K.pair(0.05, 0.14, 0.12, 0.4, 1.44, -1.6, DARK, 1); K.head(0.34, 1.1, -0.32, 0.98);
    },
    /* Kitano Hayai : le nez bas, le toit fuyant, un bandeau de feux sur toute la poupe */
    tour2(K) {
      K.hull({ z: [-2.31, 2.31], r: 0.12, w: 0.92, wid: [[-2.31, 0.84], [-1.35, 0.91], [0, 0.88], [1.35, 0.91], [2.31, 0.76]], tum: 0.08, hipIn: 0.5, top: [[-2.31, 1.0], [-1.7, 1.0], [-0.4, 0.93], [0.6, 0.87], [1.4, 0.78], [2.31, 0.56]], bot: [[-2.31, 0.3], [-1.8, 0.14], [2, 0.12], [2.31, 0.16]], hip: [[1.4, 0.05, 0.5]], lo: 0.18, mid: 0.5 });
      K.cab([-2.0, 0.96, 0.77, 0.9], [-0.9, 0.02, 0.58, 1.37], { r: 0.12, crown: 0.03, bend: 0.9, pil: [[0, 0.18], [0.5, 0.55]] });
      K.tourer(2.31); K.lay(0.34, 0.18, 0.5, 2.06, LITE, 0.03); K.box(1.0, 0.12, 0.05, 0, 0.44, 2.3, DARK); K.box(1.6, 0.05, 0.04, 0, 0.86, -2.3, TAIL); K.lay(0.3, 0.3, 0.3, 1.35, DARK);
      K.wing(1.72, 0.32, 1.3, -2.12, 0.42, { ep: 0.28, dz: 0.1 }); K.head(0.33, 1.04, -0.38, 0.97);
    },
    /* Rheinau Kolossal : le tracteur européen. Cabine avancée au-dessus des roues avant, calandre à lames, carénages, sellette nue */
    heavy(K) {
      K.rig(); K.axle(1.75, 1.03, 0.5, 0.36, { in: 0.8, out: 1.24, th: 0.1, col: DARK, span: 1.35 });
      K.hull({ seg: 'body', z: [0.3, 2.78], r: 0.1, w: 1.2, wid: [[0.3, 1.18], [2.2, 1.2], [2.78, 1.14]], top: 1.72, bot: [[0.3, 0.98], [1.2, 0.98], [2.4, 0.62], [2.78, 0.5]], lo: 0.2, mid: 0.55 });
      K.cab([0.32, 2.74, 1.18, 1.7], [0.34, 2.46, 1.06, 2.62], { r: 0.1, crown: 0.03, back: K.body, pil: [[0, 0.36], [0.86, 0.92]] });
      for (let k = 0; k < 4; k++) K.box(1.5 - k * 0.06, 0.09, 0.05, 0, 1.0 + k * 0.16, 2.77, k & 1 ? CHROME : DARK);          // calandre
      K.box(2.36, 0.36, 0.3, 0, 0.44, 2.72, K.acc, 2); K.pair(0.4, 0.17, 0.06, 0.86, 0.84, 2.78, LITE); K.pair(0.2, 0.1, 0.05, 0.6, 0.42, 2.88, WARM);
      K.box(1.9, 0.07, 0.24, 0, 2.55, 2.62, DARK);          // casquette du pare-brise
      K.box(1.9, 0.3, 0.07, 0, 2.78, 0.62, K.acc, 1); K.pair(0.06, 0.34, 0.5, 0.95, 2.74, 0.78, K.acc, 1);          // déflecteur de toit
      K.stacks(1.08, 0.12, 2.75); K.pair(0.2, 0.44, 0.1, 1.24, 2.05, 2.56, DARK, 'mir'); K.head(0.5, 2.1, 1.7, 1.05);
    },
    /* Redstone Convoy : le long nez. Capot droit et calandre chromée devant, ailes rondes, cabine courte, deux grandes cheminées */
    heavy1(K) {
      K.rig(); K.axle(1.75, 1.03, 0.5, 0.36, { in: 0.66, out: 1.24, th: 0.13, span: 1.55 });
      K.hull({ seg: 'cab', z: [0.55, 2.62], r: 0.12, w: 0.72, wid: [[0.55, 0.86], [1.4, 0.76], [2.62, 0.66]], top: [[0.55, 1.78], [1.6, 1.7], [2.62, 1.58]], bot: 0.66, crown: 0.04, lo: 0.2, mid: 0.55 });
      K.hull({ seg: 'shell', z: [-0.55, 1.0], r: 0.08, w: 1.18, wid: 1.17, top: 1.76, bot: 0.62, lo: 0.2, mid: 0.55 });
      K.cab([-0.53, 0.76, 1.15, 1.74], [-0.5, 0.5, 1.04, 2.62], { r: 0.09, crown: 0.03, back: K.body, pil: [[0, 0.22], [0.82, 0.9]] });
      K.box(1.16, 0.9, 0.06, 0, 1.08, 2.62, CHROME); for (let k = 0; k < 7; k++) K.box(0.035, 0.78, 0.03, (k - 3) * 0.15, 1.08, 2.66, DARK);
      K.box(2.36, 0.26, 0.2, 0, 0.46, 2.75, CHROME, 2); K.disc(1.0, 1.0, 2.56, 0.13, 0.2, CHROME, 1); K.disc(1.0, 1.0, 2.59, 0.105, 0.2, WARM, 1);
      K.disc(0.86, 1.42, 1.34, 0.17, 0.6, CHROME, 1);          // filtres à air le long du capot
      for (const x of [0.2, 0.62]) K.pair(0.1, 0.07, 0.1, x, 2.68, 0.3, WARM);          // feux de gabarit
      K.box(1.8, 0.28, 0.07, 0, 2.76, -0.36, K.acc, 1); K.pair(0.06, 0.3, 0.4, 0.9, 2.72, -0.24, K.acc, 1);
      K.stacks(1.08, -0.42, 2.75, 1); K.pair(0.2, 0.4, 0.08, 1.24, 2.05, 0.7, CHROME, 'mir'); K.head(0.5, 2.1, 0.08, 1.05);
    },
    /* Morvane Cyclope : la cabine-bulle. Coins ronds, grand pare-brise d'une pièce, bandeau de feux */
    heavy2(K) {
      K.rig(); K.axle(1.75, 1.03, 0.5, 0.36, { in: 0.8, out: 1.24, th: 0.12, span: 1.45 });
      K.hull({ seg: 'body', z: [0.3, 2.82], r: 0.26, w: 1.2, wid: [[0.3, 1.18], [1.9, 1.19], [2.82, 0.98]], top: 1.5, bot: [[0.3, 0.98], [1.2, 0.98], [2.4, 0.56], [2.82, 0.46]], lo: 0.2, mid: 0.6 });
      K.cab([0.32, 2.76, 1.17, 1.46], [0.36, 2.2, 1.0, 2.5], { r: 0.24, crown: 0.06, bend: 1.15, back: K.body, pil: [[0, 0.4]] });
      K.box(1.5, 0.05, 0.06, 0, 1.36, 2.77, LITE); K.pair(0.34, 0.12, 0.12, 0.84, 0.8, 2.68, LITE); K.box(1.3, 0.24, 0.06, 0, 0.92, 2.79, DARK); K.box(2.16, 0.26, 0.24, 0, 0.42, 2.72, DARK, 2);
      K.hull({ seg: 'shell', z: [0.34, 1.7], r: 0.1, w: 0.95, wid: [[0.34, 0.95], [1.7, 0.7]], top: [[0.34, 2.86], [1.7, 2.5]], bot: 2.4, col: K.acc });          // déflecteur fondu dans le toit
      K.stacks(1.08, 0.12, 2.6); K.pair(0.22, 0.36, 0.1, 1.2, 1.95, 2.3, DARK, 'mir'); K.head(0.5, 1.94, 1.62, 1.05);
    },
    /* Ironwood Mammouth : un fourgon tôlé perché sur les mêmes roues géantes */
    monster1(K) {
      K.axle(1.6, 1.3, 0.95, 0.8); K.axle(-1.6, 1.3, 0.95, 0.8); K.box(1.6, 0.25, 4.2, 0, 1.15, 0, DARK); for (const z of [1.6, -1.6]) K.pair(0.12, 0.9, 0.12, 0.7, 1.55, z, CHROME);
      K.hull({ z: [-2.35, 2.3], r: 0.18, w: 1.14, wid: [[-2.35, 1.1], [1.6, 1.13], [2.3, 1.0]], top: [[-2.35, 2.56], [1.4, 2.56], [2.3, 2.4]], bot: [[-2.35, 1.85], [2.3, 1.8]], lo: 0.2, mid: 0.6 });
      K.cab([-2.28, 1.9, 1.06, 2.5], [-2.18, 1.2, 0.92, 3.27], { r: 0.16, crown: 0.02, back: K.body, pil: [[0, 0.62], [0.8, 0.83]] });
      K.pair(0.025, 0.2, 2.3, 1.09, 2.72, -0.9, K.acc); K.box(1.2, 0.24, 0.05, 0, 2.16, 2.27, DARK); K.pair(0.26, 0.24, 0.06, 0.78, 2.18, 2.22, WARM); K.pair(0.16, 0.4, 0.06, 0.95, 2.25, -2.34, TAIL); K.box(1.9, 0.14, 0.14, 0, 1.88, 2.3, CHROME, 2);
      K.box(1.7, 0.07, 0.4, 0, 3.32, -1.9, K.acc, 1); K.disc(0.62, 3.36, 1.0, 0.1, 0.1, WARM, 1); K.pair(0.2, 0.24, 0.1, 1.16, 2.72, 1.4, DARK, 'mir'); K.head(0.42, 2.86, 0.5, 1);
    }
  };
  /* carrosserie du modèle demandé par la livrée (lv.mdl), ou null : la voiture d'origine de la catégorie */
  function build(kind, bodyHex, accentHex, lv) {
    const d = DRAW[key(kind, lv && lv.mdl)]; if (!d) return null;          // tourisme et poids lourds : leur modèle 0 est dessiné ici aussi
    const K = kit(bodyHex, accentHex, lv); d(K); return K.B.build();
  }
  return { list, count, get, fit, key, own, ofTeam, forCar, mine, teamOf, pick, san, build, curve };
})();

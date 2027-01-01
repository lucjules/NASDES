'use strict';
/* =====================================================================
   15zzzq. SE PROMENER DANS SON LOCAL (refonte F1 25, lot 15 ; docs/LOCAL.md)
   La page « Écurie et argent » d'une carrière n'est plus une pile de textes : c'est le local de l'écurie, en 3D, à son niveau (13s-local.js, 06l-locaux.js).
   Chaque ancienne page est devenue un endroit : on va à l'établi pour la technique, à la glacière ou au simulateur pour les pilotes, au bureau pour les
   comptes. La caméra s'y déplace, et une fiche montre ce qu'on peut y décider. Les numéros des pages (data-hs, G.hubSubTab.money) n'ont pas changé.
   Visite.camera, Visite.gens et Visite.voile sont appelés à chaque image par Showroom.render (15zl-accueil.js).
   ===================================================================== */
const Visite = (() => {
  const on = (G) => !!(G.hubOpen && G.hubTab === 'money' && G.career && !G.seasonOpen);
  const place = (G) => (G._lieu && G._lieu.id) || 'contract';
  /* ---------- les endroits : n, le nom ; c, la caméra ; a, ce qu'elle regarde ; m, où se tient ton pilote [x, z, x regardé, z regardé, geste] ---------- */
  function lieux(lv, S) {
    const P = Locaux.plan(lv), X = (k) => (P[k] ? P[k].cx : 0);
    if (lv === 1) {
      const V = Locaux.van(S), tw = Math.max(5, (S ? S.x : 1.4) + 3.1), td = Math.max(4.6, (S ? S.z : 2) + 1.3), hw = tw / 2, hd = td / 2, bz = -hd + 0.85 - 0.95;          // bz : la caisse à outils
      return { contract: { n: 'Vue d\'ensemble', c: [5.4, 2.9, hd + 7.2], a: [-1.3, 1.05, -1.4], m: [1.55, 1.2, 0, 0, 'hanches'] }, svt: { n: 'Caisse à outils', c: [0.5, 1.7, hd - 0.3], a: [-hw + 0.75, 0.95, bz], m: [-hw + 1.75, bz + 0.05, -hw + 1.2, 6, 'ecoute'] },
        svp: { n: 'Glacière', c: [-hw + 2.6, 1.6, 6.4], a: [-hw - 0.9, 0.75, 2.5], m: [-hw + 0.45, 2.0, -hw - 1.2, 2.6, 'boit'] }, svc: { n: 'Camionnette', c: [1.5, 1.7, V.z + 5.6], a: [-1.1, 1.5, V.z + 0.9], m: [-3.4, V.z + 1.75, -1, V.z + 0.9, 'mains_dos'] },
        purse: { n: 'Table pliante', c: [-hw - 0.1, 1.7, 3.9], a: [-hw - 0.95, 0.85, 0.45], m: [-hw - 0.15, 0.1, -hw - 1.0, 0.5, 'ecoute'] }, team: { n: 'Le paddock', c: [3.6, 2.4, 4.4], a: [10.5, 1.7, -8.6], m: [3.2, 0.6, 9, -7, 'mains_dos'] },
        driver: { n: 'Porte arrière', c: [4.3, 1.75, V.z + 1.5], a: [0.5, 1.35, V.z + 0.1], m: [1.95, V.z + 1.5, 3.4, V.z + 3.2, 'hanches'] }, cup: { n: 'Coffre du fourgon', c: [2.9, 1.5, V.z + 0.75], a: [0.0, 0.85, V.z - 0.05], m: null } };
    }
    if (lv === 2) return { contract: { n: 'Vue d\'ensemble', c: [6.2, 3.4, 10.4], a: [-0.5, 1.1, -2.2], m: [2.0, 1.4, 0, 0, 'hanches'] }, svt: { n: 'Établi', c: [-1.5, 1.95, -2.5], a: [-3.9, 1.3, -6.6], m: [-2.4, -5.75, -4, -6.6, 'ecoute'] }, svp: { n: 'Coin café', c: [-2.0, 1.7, 2.6], a: [-5.3, 0.8, -0.5], m: [-3.9, -1.25, -4.6, 0, 'boit'] },
      svc: { n: 'Mur des partenaires', c: [-0.3, 2.0, -2.4], a: [-1.0, 2.35, -7], m: [0.9, -5.4, -1.4, -7, 'mains_dos'] }, purse: { n: 'Bureau', c: [2.5, 1.85, -2.6], a: [5.9, 1.05, -4.5], m: [4.55, -5.75, 5.2, -4.6, 'bras_croises'] }, cup: { n: 'Étagère', c: [2.4, 1.85, -4.0], a: [3.45, 1.75, -7], m: [4.45, -5.9, 3.5, -6.9, 'hanches'] },
      team: { n: 'Grande porte', c: [-2.6, 1.8, 3.6], a: [-6.3, 1.4, 0.4], m: [-5.1, 1.9, -7, 0.5, 'mains_dos'] }, driver: { n: 'Casiers', c: [3.3, 1.75, -0.6], a: [6.0, 1.3, -2.4], m: [4.6, -2.7, 5.9, -2.3, 'hanches'] } };
    const sim = (k) => ({ n: 'Simulateur', c: [X(k) + 1.7, 2.1, 1.7], a: [X(k) - 0.1, 1.25, -4.2], m: [X(k) + 1.45, -3.1, X(k), -3.9, 'bras_croises'] }), sof = { n: 'Soufflerie', c: [X('soufflerie') + 2.6, 2.5, 2.3], a: [X('soufflerie') - 0.2, 1.35, -4.35], m: [X('soufflerie') - 0.6, -2.0, X('soufflerie'), -4.3, 'bras_croises'] };
    const cas = (x) => ({ n: 'Casiers', c: [x + 3.1, 1.75, 0.9], a: [x + 0.4, 1.3, -1.7], m: [x + 1.75, -2.5, x + 0.4, -1.8, 'hanches'] });
    if (lv === 3) { const b = P.bureau, p = P.pieces, c = P.camion; return { contract: { n: 'Vue d\'ensemble', t: [-1.5, P.end + 7], c: [0, 5.2, 13.5], a: [0, 1.25, -3], m: [2.2, 1.6, 0, 0, 'hanches'] }, svt: { n: 'Salle de pièces', c: [p.cx + 1.5, 2.1, 2.4], a: [p.cx - 0.1, 1.15, -4.6], m: [p.cx + 1.6, -2.6, p.cx, -3.6, 'ecoute'] }, svp: { n: 'Table de réunion', c: [b.cx + 1.6, 2.0, 2.2], a: [b.cx - 0.4, 0.95, -2.8], m: [b.cx + 1.2, -3.15, b.cx - 0.6, -2.0, 'mains_dos'] },
      svc: { n: 'Camion', c: [c.cx + 1.6, 2.3, 6.2], a: [c.cx + 0.9, 1.75, -3.6], m: [c.cx - 0.4, -1.3, c.cx + 1, -3, 'hanches'] }, purse: { n: 'Bureau', c: [b.x0 - 0.7, 1.95, -1.9], a: [b.x0 - 2.0, 1.05, -5.9], m: [b.x0 - 3.65, -5.15, b.x0 - 1.8, -5.6, 'bras_croises'] }, cup: { n: 'Armoire à coupes', c: [b.cx - 0.4, 2.0, -4.1], a: [b.x0 - b.w + 0.8, 1.95, -6.8], m: [b.cx - 0.4, -6.1, b.x0 - b.w + 0.7, -6.7, 'hanches'] },
      team: { n: 'Tableau blanc', c: [b.cx + 0.5, 2.0, -0.6], a: [b.cx - 0.4, 1.7, -7], m: [b.cx + 0.55, -5.2, b.cx - 0.3, -6, 'mains_dos'] }, driver: cas(p.x0 - p.w) }; }
    const e = P.etudes, bur = { n: 'Bureau d\'études', c: [e.cx + 1.2, 2.3, 2.0], a: [e.cx - 0.3, 1.2, -5.0], m: [e.cx, -4.6, e.cx, -6, 'mains_dos'] };
    if (lv === 4) { const v = P.vitrine; return { contract: { n: 'Vue d\'ensemble', t: [-1.5, P.end + 7], c: [0, 5.4, 14.5], a: [0, 1.35, -3], m: [2.2, 1.6, 0, 0, 'hanches'] }, svt: sof, svp: sim('simulateur'), svc: { n: 'Vitrine', c: [v.cx + 5.2, 2.2, 5.4], a: [v.cx + 0.6, 1.0, -3.4], m: [v.cx - 1.7, -0.3, v.cx + 1, -3, 'hanches'] }, purse: bur, cup: { n: 'Coupes', c: [v.cx + 0.7, 2.6, -1.7], a: [v.cx - 0.1, 1.98, -7], m: [v.cx + 1.95, -6.2, v.cx, -7, 'mains_dos'] }, team: { n: 'Mur d\'écrans', c: [e.cx + 0.9, 2.0, 0.6], a: [e.cx - 0.2, 1.85, -7], m: [e.cx, -4.6, e.cx, -7, 'mains_dos'] }, driver: cas(P.simulateur.x0 - P.simulateur.w) }; }
    const h = P.hall, u = P.musee, t = P.terrasse; return { contract: { n: 'Vue d\'ensemble', t: [-1.5, P.end + 7], c: [0, 5.6, 15.5], a: [0, 1.45, -3], m: [2.2, 1.6, 0, 0, 'hanches'] }, svt: sof, svp: sim('simulateur'), svc: { n: 'Hall', c: [h.cx + 2.6, 2.1, 3.6], a: [h.cx - 0.2, 1.5, -4.6], m: [h.cx - 0.6, -2.6, h.cx - 2, -1.6, 'parle'] }, purse: bur, cup: { n: 'Musée', c: [u.cx + 4.4, 2.3, 4.6], a: [u.cx + 0.6, 1.4, -4.6], m: [u.cx - 1.8, -0.5, u.cx + 1, -3.4, 'hanches'] },
      team: { n: 'Terrasse', c: [t.cx + 3.0, 2.2, 3.0], a: [t.cx - 1.4, 1.1, -8.5], m: [t.cx + 0.4, -3.9, t.cx - 2, -9, 'mains_dos'] }, driver: cas(P.simulateur.x0 - P.simulateur.w) };
  }
  const MEME = { par: 'team', sponsor: 'svc' };          // les offres d'autres sports et les sponsors se traitent au même endroit
  const spot = (L, id) => L[id] || L[MEME[id]] || L.contract;

  /* ---------- les gens du local ---------- */
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z), OUV = (n, c1) => ({ sexe: 'h', age: 30 + n * 9, muscle: 0.6, corpulence: n ? 0.5 : 0.1, peau: n ? undefined : 'noir', cheveux: 'ras', chev: 'noir', barbe: n ? 0.7 : 0.2, visage: { carre: 0.3 * n }, tenue: { type: 'salopette', c1: n ? 0x3a4a6a : 0x5a4a34, c2: 0xe8e2d4, sale: 0.5, gants: 0xb98a4a, chaussure: 'godillot' }, coiffe: { type: 'chantier', c1: n ? 0xf2f2f2 : 0xf2c230 }, acc: [{ type: 'gilet', c1: 0xf07818, c2: 0xe8eaee }] });
  /* les ouvriers, là où est le chantier de chaque niveau (06l-locaux.js) */
  function ouvriers(lv, car) {
    const S = car && car.userData.size, V = Locaux.van(S), at = lv === 1 ? [[3.9, V.z + 1.0, 4.9, V.z - 1, 'montre'], [5.9, V.z + 1.1, 5.0, V.z + 0.2, 'leve']] : lv === 2 ? [[-4.7, -3.0, -6.2, -3.3, 'montre'], [-4.6, -5.2, -6, -4.6, 'leve']] : [[-7.1, -4.4, -9, -4.6, 'montre'], [-7.0, -1.9, -9, -2.2, 'leve']];
    return at.map(([x, z, tx, tz, g], i) => ({ id: 'ouv' + i, f: OUV(i), x, z, yaw: face(x, z, tx, tz), g, vis: { effort: 0.2 } }));
  }
  let memo = '', people = [];
  function gens(G, cr, ti, car, lv) {
    const S = car && car.userData.size, id = place(G), wk = Local.works(cr), key = [cr.id, cr.season, cr.cat, lv, ti.body, ti.acc, wk ? 1 : 0, id, S ? S.x.toFixed(1) : '', G.root.meta.paint.suit, cr.contract ? cr.contract.brand : '', JSON.stringify((cr.driver && cr.driver.look) || 0)].join('|'); if (key === memo) return people; memo = key;
    const L = [], P = Locaux.plan(lv), own = Patron.on(cr), put = (id, f, x, z, tx, tz, g, vis, o) => L.push({ id, f, x, z, yaw: face(x, z, tx, tz), g, vis: vis || { sourire: 0.25 }, o }), pal = { c1: ti.body, c2: ti.acc, c3: 0x1b2130 }, k = cr.cat, eq = (n) => Profils.equipe(k, n, pal), polo = (sexe, age, x) => Object.assign({ sexe, age, cheveux: sexe === 'f' ? 'queue' : 'court', tenue: { type: 'polo', c1: ti.body, c2: ti.acc } }, x);
    const q = spot(lieux(lv, S), id), s = q.m; if (s) put('moi', Toi.of(cr, {}), s[0], s[1], s[2] * 0.45 + q.c[0] * 0.55, s[3] * 0.45 + q.c[2] * 0.55, s[4], { sourire: 0.45 });          // de trois quarts : il regarde l'endroit et la caméra
    const hw = S ? S.x / 2 : 0.7, sam = Toi.sam(ti.body, ti.acc), mate = Profils.pilote(k, 3, pal), assis = (id, f, x, z, yaw) => L.push({ id, f, x, z, yaw, g: 'assis', o: { h: 0.46 }, vis: { sourire: 0.5 } }), compta = polo('f', 44, { cheveux: 'chignon', coiffe: { type: 'lunettes', solaires: false }, tenue: { type: 'chemise', motif: 1, c1: 0xe8ecf2, c2: ti.body } });
    if (lv === 1) {
      const tw = Math.max(5, (S ? S.x : 1.4) + 3.1) / 2, td = Math.max(4.6, (S ? S.z : 2) + 1.3) / 2; put('sam', sam, -tw + 0.2, -td + 0.75, -0.4, 0.6, 'mains_dos', { sourire: 0.4 }); if (own) assis('mate', mate, -tw - 1.25, 2.2, 1.1);
    } else if (lv === 2) {
      put('sam', sam, -3.5, -5.6, -1.9, -3.5, 'hanches', { sourire: 0.3 }); put('m1', eq(1), hw + 0.75, -0.6, 0, -0.4, 'essuie'); if (own) assis('mate', mate, -5.6, 0.15, 1.7);
    } else {
      const b = P.bureau || P.etudes; put('sam', sam, -hw - 0.9, 0.4, 0, 0.2, 'hanches'); put('m1', eq(1), hw + 0.8, -0.8, 0, -0.5, 'essuie'); put('cpt', compta, b.x0 - (P.bureau ? 2.95 : 3.3), P.bureau ? -6.15 : -4.0, b.x0 - 1.7, P.bureau ? -3 : -6, 'tablette');
      if (P.bureau && own) put('mate', mate, P.bureau.cx - 1.6, -2.75, P.bureau.cx + 0.6, -1.0, 'bras_croises');
      if (P.pieces) put('mag', polo('h', 52, { corpulence: 0.6, barbe: 0.6, coiffe: { type: 'casquette', c1: ti.body, c2: ti.acc } }), P.pieces.cx - 0.5, -2.05, P.pieces.cx - 0.2, 2, 'accoude');
      if (P.camion) put('rout', Object.assign({}, Profils.GENS.routier[0], { cheveux: 'court', tenue: { type: 'veste', c1: ti.body, c2: ti.acc, motif: 1 }, coiffe: { type: 'casquette', filet: true, c1: ti.body, c2: 0xf0f2f5 } }), P.camion.cx - 3.2, -2.1, P.camion.cx, 3, 'hanches');
      if (P.soufflerie) { put('aero', polo('f', 33, { coiffe: { type: 'lunettes', solaires: false }, tenue: { type: 'veste', c1: 0xf2f4f7, c2: 0xd8dde4 } }), P.soufflerie.cx + 2.3, -2.55, P.soufflerie.cx, -4.4, 'tablette'); put('ing', polo('h', 29, { coiffe: { type: 'audio' } }), P.soufflerie.cx - 2.3, -2.3, P.soufflerie.cx + 0.6, -3.4, 'radio'); }
      if (P.simulateur && own) put('mate', mate, P.simulateur.cx - 1.5, -2.5, P.simulateur.cx, -4, 'casque_bras');
      if (P.vitrine) { put('v1', Profils.autour(k, 1), P.vitrine.cx + 4.9, 0.1, P.vitrine.cx + 4.5, -3, 'filme'); put('v2', Profils.autour(k, 0), P.vitrine.cx + 2.3, 0.1, P.vitrine.cx + 1, -3, 'pointe'); }
      if (P.hall) { const h = P.hall.cx; put('acc', polo('f', 27, { cheveux: 'long', chev: 'chatain', tenue: { type: 'costume', c1: 0x1d2a44, c2: ti.body, cravate: false }, acc: [{ type: 'badge', c1: ti.body }] }), h + 0.5, -5.55, h + 0.5, 2, 'ecoute', { sourire: 0.6 }); put('v1', Profils.autour(k, 1), h - 2.0, -2.0, h - 0.6, -2.6, 'ecoute', { sourire: 0.6 }); put('v2', Profils.autour(k, 2), h + 1.9, -3.4, h + 0.5, -5, 'parle'); }
      if (P.musee) { put('v3', Profils.autour(k, 0), P.musee.cx + 5.6, -0.1, P.musee.cx + 4.6, -3, 'filme'); put('v4', Profils.GENS.petit ? Object.assign({ cheveux: 'court' }, Profils.GENS.petit[0], { tenue: Profils.GENS.petit[1] }) : eq(0), P.musee.cx + 0.4, -0.2, P.musee.cx, -3, 'pointe', { sourire: 0.9, haut: 0.6 }); }
      if (P.terrasse) put('v5', Profils.autour(k, 3), P.terrasse.cx - 1.3, -4.7, P.terrasse.cx - 3, -12, 'accoude');
    }
    if (wk) for (const o of ouvriers(lv, car)) L.push(o); people = L; return L;
  }

  /* ---------- la caméra : elle vole d'un endroit à l'autre ; le doigt ou la souris la fait tourner un peu ---------- */
  let cur = null, lvl = 0, yaw = 0, pit = 0, drag = null, T1 = 0, pan = 0, sens = 1, hold = 0;          // pan : où en est la promenade devant le bâtiment, de 0 (la voiture) à 1 (la dernière pièce)
  function camera(G, cam, size, dt, reduce, lv, car) {
    const W = Math.max(1, innerWidth), H = Math.max(1, innerHeight), wide = W / H >= 1.15, s = spot(lieux(lv, car && car.userData.size), place(G)), far = place(G) === 'contract'; T1 += dt;
    /* un grand local ne tient pas dans une image : la vue d'ensemble longe lentement les pièces ; un doigt la déplace, et elle attend */
    let c = s.c, a = s.a; if (s.t) { hold = Math.max(0, hold - dt); if (!reduce && !drag && !hold) { pan += sens * dt * 1.5 / Math.abs(s.t[1] - s.t[0]); if (pan > 1 || pan < 0) { pan = clamp(pan, 0, 1); sens = -sens; hold = 2.5; } } const x = s.t[0] + (s.t[1] - s.t[0]) * pan; c = [x + 1.2, c[1], c[2]]; a = [x, a[1], a[2]]; }
    const sway = reduce || s.t ? 0 : Math.sin(T1 * 0.35) * (far ? 0.5 : 0.09), dx = c[0] - a[0], dz = c[2] - a[2], r = Math.hypot(dx, dz) * (wide ? 1 : 1.18), an = Math.atan2(dx, dz) + (s.t ? 0 : yaw), w = [a[0] + Math.sin(an) * r + sway, Math.max(0.5, a[1] + (c[1] - a[1]) * (wide ? 1 : 1.1) + pit * r), a[2] + Math.cos(an) * r, a[0], a[1], a[2]];
    if (!cur || lvl !== lv) { cur = w.slice(); lvl = lv; } const k = reduce ? 1 : 1 - Math.exp(-dt * 2.9); for (let i = 0; i < 6; i++) cur[i] += (w[i] - cur[i]) * k;
    /* d'une pièce à l'autre, la caméra recule un peu : elle passe devant les cloisons, jamais au travers */
    const go = Math.min(1, Math.abs(w[0] - cur[0]) / 6), z = cur[2] + go * 2.4; cam.position.set(cur[0], cur[1] + go * 0.7, z); cam.lookAt(cur[3], cur[4], cur[5]); cam.aspect = size.x / Math.max(1, size.y); cam.fov = wide ? 40 : 50;
    /* la fiche prend sa place à droite (ordinateur) ou en bas (téléphone) : le lieu se centre dans ce qui reste */
    const p = document.querySelector('#hubPanel'), b = p && !G._lieuNu && p.getBoundingClientRect(); if (!b || b.width < 20) cam.setViewOffset(size.x, size.y, 0, 0, size.x, size.y); else if (wide) cam.setViewOffset(size.x, size.y, size.x * (W - b.left) / W / 2, 0, size.x, size.y); else cam.setViewOffset(size.x, size.y, 0, size.y * Math.max(0, H - b.top) / H / 2 - size.y * 0.04, size.x, size.y);
    cam.updateProjectionMatrix(); epingles(G, cam, lv, car, W, H); return lv < 3 ? [0, 0, 1.25] : far ? [cur[3], -1.5, 1.9] : [cur[3], -2, 1.5];          // où porter la lumière, et combien le plafond éclaire
  }
  /* ---------- la nouvelle pièce : une toile la cache, elle tombe quand on arrive ---------- */
  let toile = null;
  function voile(sc, dt, reduce, mat) {
    const G = Game, cr = G.career; if (!toile && Local.fresh(cr) && !Local.works(cr)) {
      const lv = Local.lv(cr), P = Locaux.plan(lv), w = lv < 3 ? 13 : Math.min(30, -9.1 - P.end), x = lv < 3 ? 0 : -9.1 - w / 2, h = lv < 3 ? 4.2 : 4.6, g = new THREE.PlaneGeometry(w, h, 60, 14), m = mat(0x3f74a8, 0.85); m.side = THREE.DoubleSide; const o = new THREE.Mesh(g, m); o.position.set(x, 0, lv < 3 ? 3.4 : 1.6); o.frustumCulled = false; sc.add(o); if (lv > 2) { cur = null; pan = lv > 3 ? 0.3 : 0.42; hold = 7; } toile = { o, t: -1.3, h, p0: g.attributes.position.array.slice(), sc };
      Local.seen(cr); G.persist(); G.toast(T('{l} : c\'est à toi !', { l: T(Local.name(lv)) }), 2600); try { Sound.chime(); } catch (e) {}
    }
    if (!toile) return; if (toile.sc !== sc || !on(G)) { oter(); return; } toile.t += reduce ? 9 : dt; const u = clamp(toile.t / 1.5, 0, 1), A = toile.o.geometry.attributes.position, p = toile.p0, drop = u * u;
    for (let i = 0; i < A.count; i++) { const x = p[i * 3], v = p[i * 3 + 1] / toile.h + 0.5, y = v * toile.h, d = Math.max(0.03, y - drop * (toile.h + 0.6) * (0.75 + 0.25 * Math.sin(x * 0.9 + 1) ** 2)); A.setXYZ(i, x, d, Math.sin(x * 4) * 0.12 * (1.1 - v) + Math.sin(x * 11 + v * 4) * 0.04 + (y > 0 && d <= 0.03 ? (v - 0.4) * 1.1 : 0) + u * 0.5 * Math.sin(v * 3)); } A.needsUpdate = true; toile.o.geometry.computeVertexNormals(); if (toile.t > 2.6) oter();
  }
  function oter() { if (!toile) return; toile.o.removeFromParent(); toile.o.geometry.dispose(); toile.o.material.dispose(); toile = null; }

  /* ---------- sur la vue d'ensemble, une étiquette sur chaque endroit : on y va d'un appui ; un message du jeu passe devant elles ---------- */
  const _v = new THREE.Vector3();
  function epingles(G, cam, lv, car, W, H) {
    const box = $('lieuPins'); if (!box) return; const far = place(G) === 'contract' && !drag && !toile; if (box._f !== far) { box._f = far; box.classList.toggle('on', far); } if (!far) return;
    const L = lieux(lv, car && car.userData.size), hd = document.querySelector('#hub .scrhead'), top = hd ? hd.getBoundingClientRect().bottom + 8 : 0, tl = document.querySelector('.lieutop'), tb = tl && tl.getBoundingClientRect(), ts = $('toast'), tr = ts && ts.classList.contains('on') ? ts.getBoundingClientRect() : null, pn = document.querySelector('#hubPanel'), pb = pn && !G._lieuNu ? pn.getBoundingClientRect() : null, used = []; cam.updateMatrixWorld();
    for (const e of box.children) { const s = L[e.dataset.lp]; if (!s) { e.hidden = true; continue; } _v.set(s.a[0], s.a[1] + 0.55, s.a[2]).project(cam); let x = (_v.x + 1) / 2 * W, y = (1 - _v.y) / 2 * H; const hid = _v.z > 1 || x < 40 || x > W - 40 || y < top || y > H - 140 || (pb && x > pb.left - 30 && y > pb.top - 20 && x < pb.right + 30); for (const q of used) if (Math.abs(q[0] - x) < 104 && Math.abs(q[1] - y) < 34) y = q[1] - 36; used.push([x, y]); e.hidden = hid || y < top || !!(tb && x - 60 < tb.right && y - 24 < tb.bottom) || !!(tr && x + 66 > tr.left && x - 66 < tr.right && y + 30 > tr.top && y - 26 < tr.bottom); e.style.transform = 'translate(-50%,-50%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; }
  }
  const nom = (cr, lv, id) => { const s = lieux(lv, null), x = s[id] || s[MEME[id]]; return x ? x.n : ''; };
  return { on, lieux, MEME, place, nom, camera, gens, ouvriers, voile, turn(dx, dy) { if (place(Game) === 'contract' && lvl > 2) { pan = clamp(pan + dx * 14 / Math.max(10, Math.abs(Locaux.plan(lvl).end)), 0, 1); hold = 6; return; } yaw = clamp(yaw + dx, -0.6, 0.6); pit = clamp(pit + dy, -0.12, 0.25); }, recentre() { yaw = pit = 0; }, set drag(v) { drag = v; }, get cam() { return cur; }, saute(p) { cur = null; if (p != null) { pan = p; hold = 9; } }, get toile() { return !!toile; } };
})();

(() => {
  const G = Game, row = (a, b, cls) => '<div class="row2' + (cls ? ' ' + cls : '') + '"><span>' + a + '</span><em>' + b + '</em></div>', note = (t) => '<div class="note">' + t + '</div>';
  Object.assign(G, {
    _lieu: null, _lieuNu: false,
    /* la page Écurie et argent : les endroits du local en bas, l'endroit choisi en fiche à droite, des étiquettes sur la vue d'ensemble */
    lieuHtml(subs, cur, n) {
      const cr = this.career, lv = Local.lv(cr); this._lieu = { id: cur };
      const it = subs.map(([id, t]) => ({ id, t, n: Visite.nom(cr, lv, id) })), lab = (x) => (x.n && !Visite.MEME[x.id] ? x.n : x.t);
      return '<div class="lieutop"><div><b>' + T(Local.name(lv)) + '</b><span>' + (Local.mine(cr) ? T('Ton local · niveau {a} sur {b}', { a: lv, b: Local.top(cr) }) : T('Le local de {t}', { t: escH(T(TEAMS[Pilote.on(cr) ? Pilote.dcOf(cr).team : cr.team].name)) })) + '</span></div><div class="chip" data-lieu="voir" role="button" aria-pressed="' + this._lieuNu + '">' + T(this._lieuNu ? 'Montrer la fiche' : 'Voir le local') + '</div></div>' +
        '<div id="hubPanel"' + (this._lieuNu ? ' hidden' : '') + '></div><div class="hsubs lieus">' + it.map((x) => '<div class="chip' + (x.id === cur ? ' on' : '') + '" data-hs="money:' + x.id + '" role="button"><b>' + T(lab(x)) + '</b><small>' + T(x.id === 'contract' ? (Patron.on(cr) ? 'Ton écurie' : 'Contrat') : lab(x) === x.t ? x.n || x.t : x.t) + '</small></div>').join('') + '</div>' +
        '<div id="lieuPins" aria-hidden="true">' + it.filter((x) => x.id !== 'contract' && x.n && !Visite.MEME[x.id]).map((x) => '<div class="lpin" data-lp="' + x.id + '" data-hs="money:' + x.id + '">' + T(x.n) + '<small>' + T(x.t) + '</small></div>').join('') + '</div>';
    },
    /* la carte du local : où tu en es, ce que donne le suivant, le chantier en cours */
    localCard(cr) {
      const lv = Local.lv(cr), top = Local.top(cr), mine = Local.mine(cr), w = Local.works(cr), nx = Local.next(cr), P = Dev.prof(cr);
      let h = '<div class="hcard bscard lcard"><h3>' + T(mine ? 'TON LOCAL' : 'LE LOCAL DE L\'ÉCURIE') + '</h3><div class="lniv">' + Local.NOM.slice(1).map((n, i) => '<i class="' + (i + 1 < lv ? 'ok' : i + 1 === lv ? 'on' : i + 1 > top && mine ? 'no' : '') + '"><u></u>' + T(n) + '</i>').join('') + '</div>' + note(T(Local.DIT[lv]));
      if (!mine) return h + note(T('C\'est la maison de ton écurie : elle grandit avec sa force. Le jour où tu auras la tienne, tu commenceras par une camionnette.')) + '</div>';
      const eq = (f) => Math.round((1 - 1 / (1 + 0.15 * f)) * 100), f = Dev.facLv(cr), risk = P && P.risk > 0, more = (f, cls) => row(T('Améliorations moins chères'), f ? '−' + eq(f) + ' %' : '0 %', f ? cls : '') + (risk ? row(T('Montages réussis'), (f ? '+' : '') + 4 * f + ' %', f ? cls : '') : '');          // en karting, tout se monte du premier coup
      h += more(f, 'ok');
      if (w) { const l = Local.lvOf(cr, cr.rd.fac | 0); h += '<div class="lwork"><b>' + T(l === lv ? 'Travaux : on agrandit' : 'Travaux : {l}', { l: T(Local.name(l)) }) + '</b><div class="bar2"><i style="width:' + Math.round(100 * (1 - w.l / w.n)) + '%"></i></div>' + note(T(w.l > 1 ? 'Prêt dans {n} jours. Les jours passent avec le bouton Avancer, ou pendant la course.' : 'Prêt demain.', { n: w.l })) + '</div>'; }
      else if (nx) h += '<div class="lnext"><b>' + T(nx.same ? 'Ensuite : on agrandit encore' : 'Ensuite : {l}', { l: T(Local.name(nx.lv)) }) + '</b>' + (nx.same ? '' : note(T(Local.DIT[nx.lv]))) + more(f + 1, '') + row(T('Durée des travaux'), T('{n} jours', { n: nx.days })) + '<div class="chips bsbuy"><div class="chip' + (cr.money >= nx.price ? ' on' : '') + '" data-bs="fac" role="button">' + T(lv === 1 ? 'Louer' : 'Construire') + ' · ' + fmtMoney(nx.price) + '</div></div>' + note(T('C\'est aussi ce qui compte le plus pour la force de l\'écurie.')) + '</div>';
      else h += note(T(lv >= 5 ? 'Tout est construit : il n\'y a pas plus grand.' : 'C\'est le plus grand local de ce sport. Emmène ton écurie dans un sport au-dessus pour voir plus grand.', {}));
      return h + '</div>';
    },
    lieuVoir() { this._lieuNu = !this._lieuNu; const p = $('hubPanel'), b = document.querySelector('[data-lieu="voir"]'); if (p) p.hidden = this._lieuNu; if (b) { b.textContent = T(this._lieuNu ? 'Montrer la fiche' : 'Voir le local'); b.setAttribute('aria-pressed', this._lieuNu); } }
  });
  /* glisser sur le décor : la caméra tourne un peu autour de l'endroit ; un long glissement de côté passe au suivant */
  const hub = $('hub'); let d = null;
  hub.addEventListener('pointerdown', (e) => {
    if (!Visite.on(G)) return; const t = e.target; if (t.closest && t.closest('[data-lieu]')) { e.preventDefault(); G.lieuVoir(); return; }
    if (t.closest && t.closest('#hubPanel,.chip,.lpin,#cbar,.back,[data-hx],[data-pn],[data-hs],input,button')) return; d = { x: e.clientX, y: e.clientY, x0: e.clientX, id: e.pointerId };
  });
  addEventListener('pointermove', (e) => { if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(e.clientX - d.x0) > 6) Visite.drag = true; d.x = e.clientX; d.y = e.clientY; Visite.turn(-dx / innerWidth * 1.6, dy / innerHeight * 0.5); });
  const fin = (e) => { if (d && e.pointerId === d.id) { d = null; Visite.drag = null; } }; addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
})();

Object.assign(I18N.en, {
  'Camionnette': 'Van', 'Garage loué': 'Rented garage', 'Atelier': 'Workshop', 'Usine': 'Factory', 'Siège': 'Headquarters',
  'Une camionnette, une tente et une glacière : tout commence là.': 'A van, a tent and a cool box: this is where it all starts.', 'Quatre murs à toi, un établi et une étagère pour ta première coupe.': 'Four walls of your own, a workbench and a shelf for your first cup.', 'Un bureau, une salle de pièces et un camion à tes couleurs.': 'An office, a parts room and a truck in your colours.', 'Une soufflerie, un simulateur et une vitrine avec tes voitures.': 'A wind tunnel, a simulator and a showroom with your cars.', 'Un hall, un musée, des visiteurs et une terrasse sur la piste d\'essai.': 'A lobby, a museum, visitors and a terrace over the test track.',
  'Vue d\'ensemble': 'Overview', 'Caisse à outils': 'Toolbox', 'Glacière': 'Cool box', 'Table pliante': 'Folding table', 'Le paddock': 'The paddock', 'Porte arrière': 'Back doors', 'Coffre du fourgon': 'Inside the van', 'Établi': 'Workbench', 'Coin café': 'Coffee corner', 'Mur des partenaires': 'Partner wall', 'Bureau': 'Office', 'Étagère': 'Shelf', 'Grande porte': 'Main door', 'Casiers': 'Lockers', 'Simulateur': 'Simulator', 'Soufflerie': 'Wind tunnel', 'Salle de pièces': 'Parts room', 'Table de réunion': 'Meeting table', 'Camion': 'Truck', 'Armoire à coupes': 'Cup cabinet', 'Tableau blanc': 'Whiteboard', 'Bureau d\'études': 'Design office', 'Vitrine': 'Trophy cabinet', 'Mur d\'écrans': 'Screen wall', 'Hall': 'Lobby', 'Musée': 'Museum', 'Terrasse': 'Terrace', 'Coupes': 'Cups',
  'Ton local · niveau {a} sur {b}': 'Your base · level {a} of {b}', 'Le local de {t}': '{t}\'s base', 'Voir le local': 'Look around', 'Montrer la fiche': 'Show the card', 'TON LOCAL': 'YOUR BASE', 'LE LOCAL DE L\'ÉCURIE': 'THE TEAM BASE', 'C\'est la maison de ton écurie : elle grandit avec sa force. Le jour où tu auras la tienne, tu commenceras par une camionnette.': 'This is your team\'s home: it grows with the team\'s strength. The day you own yours, you will start with a van.',
  'Améliorations moins chères': 'Cheaper upgrades', 'Montages réussis': 'Successful fittings', 'Travaux : on agrandit': 'Building work: extending', 'Travaux : {l}': 'Building work: {l}', 'Prêt dans {n} jours. Les jours passent avec le bouton Avancer, ou pendant la course.': 'Ready in {n} days. Days go by with the Advance button, or during the race.', 'Prêt demain.': 'Ready tomorrow.', 'Ensuite : on agrandit encore': 'Next: a further extension', 'Ensuite : {l}': 'Next: {l}', 'Durée des travaux': 'Building time', 'Louer': 'Rent', 'Construire': 'Build',
  'Tout est construit : il n\'y a pas plus grand.': 'Everything is built: there is nothing bigger.', 'C\'est le plus grand local de ce sport. Emmène ton écurie dans un sport au-dessus pour voir plus grand.': 'This is the biggest base in this sport. Take your team to a higher sport to go bigger.', '{l} : c\'est à toi !': '{l}: it is yours!',
  'Les travaux commencent : {n} jours': 'Building work starts: {n} days', 'Travaux lancés : {lab}, dans {n} jours.': 'Building work started: {lab}, in {n} days.', 'Travaux finis : {l}': 'Building work finished: {l}', 'Tout est prêt, il n\'attend que toi.': 'Everything is ready and waiting for you.', 'Visiter ▸': 'Visit ▸', 'Travaux : encore {n} jours': 'Building work: {n} days left', 'Travaux : encore un jour': 'Building work: one day left', 'PERSONNEL': 'STAFF', 'Tes coupes': 'Your cups', 'Un chantier est déjà en cours': 'Building work is already under way'
});

'use strict';
/* =====================================================================
   LES 25 GRILLES : une fiche par sport (docs/GRILLE.md ; jouées par 15zzha-grille.js, matériel : 06m-fete.js)
   Une fiche :
     tenues     ce que portent les silhouettes : { type, coiffe, pant, c1, c2 } (06i-tenues.js) ; sans c1 : la couleur de l'équipe ; public : des gens, couleurs au hasard
     equipe     (c, i, C) → qui entoure la voiture c, partie i-ième, du plus utile au moins utile : [poste, côté (+1 intérieur, −1 extérieur), pose, tenue, réglages]
     mur        vrai : au départ, ils sautent la barrière au lieu de rester au bord (derby)
     couv       (C) → vrai : couvertures chauffantes sur les roues ; objets(C, voitures, pose) : matériel posé ; loin : personnes par voiture loin de toi
     scene      (C) → la coutume, jouée devant une ancre (ta voiture ; sur: 'pole' ou 'large' : devant toute la grille) :
                titre, dit [qui, phrase], autos (voitures vides ou qui bougent), decor(K, C), gens, cams, gene (vrai : l'équipe de ta voiture sort du champ), vie
   Repère d'une scène : a en avant de la voiture, b vers l'intérieur du circuit, h en hauteur (mètres). yaw 0 : tourné vers l'avant, face à la caméra.
   ===================================================================== */
const GRILLES = (() => {
  const PI = Math.PI, H = PI / 2, ss = smooth01, PUB = [0xc8483c, 0x3a6ea5, 0xe8c25a, 0x5a8f5a, 0xf0ede4, 0x7a4a6a, 0x2f3a4a, 0xd98a3a];
  /* ---------- tenues ---------- */
  const JEAN = 0x37475f, NOIR = 0x23262e, meca = { type: 'meca', coiffe: 'casquette' }, polo = { type: 'polo', coiffe: 'casquette', pant: NOIR }, inge = { type: 'polo', coiffe: 'audio', pant: NOIR }, course = { type: 'meca_course', coiffe: 'casquette' }, radio = { type: 'meca_course', coiffe: 'audio' };
  const public1 = { type: 'tshirt', coiffe: '', pant: JEAN, couleurs: PUB, public: 1 }, public2 = { type: 'veste', coiffe: 'casquette', pant: JEAN, couleurs: PUB, public: 1, cap: 0x2a3140 }, invite = { type: 'polo', coiffe: '', pant: 0xcfc6b0, couleurs: [0xf0f2f5, 0x2f5f8a, 0xf0f2f5, 0x7a2030], public: 1 }, presse = { type: 'tshirt', coiffe: 'casquette', pant: NOIR, c1: 0xf07818, c2: 0xe8eaee, sobre: 1, cap: 0x16181d };
  const jeanTee = { type: 'tshirt', coiffe: 'casquette', pant: JEAN, sale: 0.5 }, carreaux = { type: 'chemise', coiffe: 'casquette', pant: JEAN, couleurs: [0x9a3a2a, 0x3a5a7a, 0x4a6a4a, 0x8a6a3a], public: 1, cap: 0x3a3430 }, salop = { type: 'salopette', coiffe: 'casquette', c1: 0x40608a, pant: 0x40608a, cap: 0xd8bd7a, sobre: 1 }, blouse = { type: 'meca', coiffe: '', c1: 0xf0efe8, c2: 0xdcdcd4, pant: 0xe6e6de, sobre: 1 };

  /* ---------- les gens d'une scène ---------- */
  const moi = (C, a, b, yaw, suite, o) => { const L = Podium.fiche(C.G, C.me); if (o && o.casque) L.coiffe = Object.assign({}, L.casque, { leve: 1 }); return Object.assign({ look: L, a, b, yaw, suite, id: 'moi' }, o); };
  const rival = (C, k, a, b, yaw, suite, o) => { const c = C.L.filter((q) => q !== C.me)[k] || C.lead; return Object.assign({ look: Podium.fiche(C.G, c), a, b, yaw, suite, voiture: c }, o); };
  const gens = (nom, n, a, b, yaw, suite, o) => Object.assign(proche(nom, n, 0, 0, yaw, suite, o), { a, b });
  const equipe = (C, n, a, b, yaw, suite, o) => Object.assign(equipier(C, n, 0, 0, yaw, suite, o), { a, b });
  const qui = (look, a, b, yaw, suite, o) => Object.assign({ look, a, b, yaw, suite }, o);
  const ck = (c) => (c.head ? c.head[2] : 0);
  /* penché sur une monoplace, les deux mains sur le bord du cockpit ; il se redresse de temps en temps */
  const penche = (t, p, o) => { const s = Perso.GESTES.accoude(t, p, { y: o.y || 0.66 }), k = 0.5 + 0.5 * Math.sin(t * 0.8 + p.id); s.sp = [0.5 + 0.06 * k, 0, 0]; s.hipR = [0.3, 0, 0]; s.hip = [0, -0.03, -0.16]; s.hd = [-0.1, 0, 0]; for (const [q, w] of [['aL', 0], ['aR', 0.06]]) s[q] = { r: 'r', k: 1, palm: 1, t: [0.2, (o.y || 0.66) + 0.02, 0.44 + w], f: [-0.25, -0.2, 1], n: [0, -1, 0.1], g: 'large', p: [1, 0, -0.4] }; return s; };

  /* ---------- petits objets faits pour une scène : deux mains autour (dy : ce qui descend sous les mains) ---------- */
  const objet = (C, f, dy) => { const K = Fete.kit(C.fin); f(K); K.done(); K.g.userData = { K, dy: dy || 0 }; return K.g; };
  /* les deux trains de pneus du kart : lisses à gauche, rainurés à droite, tenus par une sangle */
  const trains = (C) => objet(C, (K) => { const g = K.mat(0x1b1c20, 0.7), f = K.mat(0x1b1c20, 0.95), j = K.mat(0xc9ced6, 0.3, 0.9), or = K.mat(0xd8a020, 0.35, 0.8); for (const [x, m, pluie] of [[0.17, g, 0], [-0.17, f, 1]]) for (const y of [0, -0.27]) { K.at(x, y, 0.02, 0, () => { K.cyl(0.14, 0.14, 0.15, 0, 0, 0, m, 0, H, 28); K.cyl(0.075, 0.075, 0.156, 0, 0, 0, pluie ? j : or, 0, H, 18); K.cyl(0.03, 0.03, 0.165, 0, 0, 0, 0x101114, 0, H, 12); if (pluie) for (let i = 0; i < 16; i++) { const a = i * TAU / 16; for (const s of [-1, 1]) K.box(0.05, 0.016, 0.03, s * 0.036, Math.cos(a) * 0.141, Math.sin(a) * 0.141, 0x2c2e34, 0, a, 0); } }); } });
  const casqueTenu = (L) => (C) => { const g = Fete.casque(L); g.userData = { K: { dispose() {} }, dy: -0.13 }; return g; };
  const urne = (C) => objet(C, (K) => { K.cyl(0.13, 0.1, 0.2, 0, 0, 0.02, K.mat(C.pal.c1, 0.5)); K.tor(0.13, 0.012, 0, 0.1, 0.02, 0xf0f2f5, H); for (let i = 0; i < 9; i++) K.ball(0.032, Math.cos(i * 2.4) * 0.07, 0.1, 0.02 + Math.sin(i * 2.4) * 0.07, [0xffd23f, 0xe23b3b, 0xf4f4f0, 0x2f7fd0][i % 4]); }, -0.05);
  const cuivre = (C) => objet(C, (K) => { const o = K.mat(0xe2ac34, 0.22, 1); K.cyl(0.012, 0.012, 0.34, 0, 0, 0.1, o, H); K.cyl(0.065, 0.012, 0.13, 0, 0, 0.33, o, H); K.tor(0.045, 0.01, 0, -0.045, 0.08, o, 0, H); for (const z of [0.04, 0.075, 0.11]) K.cyl(0.011, 0.011, 0.09, 0, 0.0, z, K.mat(0xd8dce2, 0.25, 0.9)); K.ball(0.014, 0, 0, -0.07, o); }, 0.02);
  /* carton avec un numéro */
  const carton = (txt, bg, fg) => (C) => objet(C, (K) => { K.box(0.46, 0.34, 0.012, 0, 0.1, 0.02, bg == null ? 0xf4f1e6 : bg); K.sign(0.44, 0.32, 0, 0.1, 0.028, 0, { bg: bg == null ? 0xf4f1e6 : bg, fg: fg == null ? 0x15181f : fg, txt: String(txt), font: '900 ', k: 0.85 }); }, 0);

  /* ---------- décor ---------- */
  /* le grand drapeau tenu haut, à trois bandes aux couleurs du circuit ; il flotte (vie) */
  let toile = null; const TOILE = { w: 4.2, h: 2.5, n: 18 };
  function drapeau(K, C, x, z, haut) {
    const S = trackStyle(), cols = [S.inner[1], 0xf4f1ea, S.inner[2] == null ? 0x1f3a6e : S.inner[2]], t = Fete.canvas(512, 304, (g, w, h) => { cols.forEach((c, i) => { g.fillStyle = hex6(c); g.fillRect(0, i * h / 3, w, h / 3 + 1); }); g.fillStyle = '#ffd23f'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i & 1 ? 22 : 54, a = -H + i * PI / 5; g.lineTo(w * 0.5 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } g.fill(); });
    K.cyl(0.05, 0.07, haut, x, haut / 2, z, K.mat(0xd8dbe0, 0.35, 0.8)); K.ball(0.1, x, haut + 0.06, z, K.mat(0xe9b43a, 0.25, 1)); const g = new THREE.PlaneGeometry(TOILE.w, TOILE.h, TOILE.n, 4).translate(TOILE.w / 2, -TOILE.h / 2, 0), m = new THREE.Mesh(g, K.mat(t, 0.9, 0, { side: THREE.DoubleSide })); m.castShadow = true; m.position.set(x, haut - 0.1, z); m.rotation.y = -H * 0.9; K.g.add(m); toile = { g, R: g.attributes.position.array.slice() };
  }
  function flotte(t) { if (!toile) return; const p = toile.g.attributes.position, R = toile.R; for (let i = 0; i < p.count; i++) { const x = R[i * 3], k = x / TOILE.w; p.setXYZ(i, x * (1 - 0.06 * k), R[i * 3 + 1] - k * k * 0.35 + 0.08 * k * Math.sin(t * 2.6 - x * 1.4), 0.34 * k * Math.sin(t * 3.4 - x * 1.7)); } p.needsUpdate = true; toile.g.computeVertexNormals(); }
  /* patrouille : quatre avions, une seule passe au-dessus de la grille */
  let avions = null;
  function patrouille(K) { avions = K.group(0, 0, 0); const m = K.mat(0xc9d2de, 0.35, 0.6), r = K.mat(0xc8242c, 0.5), f = K.mat(0xf4f4f8, 1, 0, { transparent: true, opacity: 0.5, depthWrite: false }); for (const [x, z] of [[0, 0], [7, -7], [-7, -7], [0, -14]]) { const q = new THREE.Group(); q.position.set(x, 0, z); avions.add(q); K.cyl(0.55, 0.45, 6, 0, 0, 0, m, H, 0, 10, q); K.add(new THREE.ConeGeometry(0.55, 2.4, 10), r, 0, 0, 4.2, 0, H, 0, 1, q); K.box(7.6, 0.14, 1.9, 0, 0, -0.6, m, 0, 0, 0, q); K.box(3, 0.12, 1, 0, 0.1, -2.8, r, 0, 0, 0, q); K.box(0.14, 1.5, 1.2, 0, 0.9, -2.7, r, 0, 0, 0, q); K.cyl(0.9, 0.3, 46, 0, 0, -27, f, H, 0, 8, q).castShadow = false; } }
  const passage = (t, t0) => { if (avions) { const u = t - t0; avions.position.set(0, 34, -150 + u * 95); avions.visible = u > 0 && u < 6; } };
  /* tracteur et son rouleau : il tasse la terre */
  let engin = null;
  function tracteur(K) {
    engin = K.group(0, 0, 0); const G = engin, ro = K.mat(0xb8321f, 0.5, 0.1), n = K.mat(0x17181b, 0.95), j = K.mat(0xe8c03a, 0.5), a = K.mat(0x8c939e, 0.4, 0.7), bx = (w, h, d, x, y, z, m, ry, rx) => K.box(w, h, d, x, y, z, m, ry || 0, rx || 0, 0, G);
    bx(0.72, 0.62, 1.7, 0, 1.12, 0.95, ro); bx(0.62, 0.5, 0.06, 0, 1.1, 1.82, 0x2a2d33); bx(0.9, 0.3, 1.1, 0, 0.95, -0.35, ro); bx(0.55, 0.12, 0.5, 0, 1.28, -0.55, 0x22252b); bx(0.55, 0.5, 0.1, 0, 1.5, -0.82, 0x22252b); K.cyl(0.035, 0.035, 0.7, 0.2, 1.75, 1.25, a, 0, 0, 8, G); K.tor(0.19, 0.02, 0, 1.55, -0.02, 0x15161a, -1.0, 0, TAU, G); K.bar([0, 1.2, 0.25], [0, 1.52, 0], 0.025, 0x15161a, G);
    const R = (x, z, r, w) => { const q = new THREE.Group(); q.position.set(x, r, z); G.add(q); K.cyl(r, r, w, 0, 0, 0, n, 0, H, 22, q); K.cyl(r * 0.52, r * 0.52, w + 0.03, 0, 0, 0, j, 0, H, 16, q); for (let i = 0; i < 16; i++) { const t = i * TAU / 16; K.box(w * 0.94, r * 0.07, r * 0.13, 0, Math.cos(t) * r, Math.sin(t) * r, n, 0, t, 0, q); } q.userData.r = r; return q; }; G.userData.R = [R(0.72, -0.75, 0.78, 0.42), R(-0.72, -0.75, 0.78, 0.42), R(0.58, 1.45, 0.42, 0.24), R(-0.58, 1.45, 0.42, 0.24)]; for (const s of [-1, 1]) bx(0.5, 0.08, 1.3, s * 0.72, 1.62, -0.75, ro);
    const q = new THREE.Group(); q.position.set(0, 0.52, -3.0); G.add(q); K.cyl(0.52, 0.52, 2.3, 0, 0, 0, a, 0, H, 26, q); q.userData.r = 0.52; G.userData.R.push(q); for (const s of [-1, 1]) K.bar([s * 1.2, 0.52, -3.0], [s * 0.25, 0.75, -1.3], 0.05, ro, G); return engin;
  }
  const roule = (a, b, dt, v) => { if (!engin) return; engin.position.set(b, 0, a); for (const q of engin.userData.R) q.rotation.x += v * dt / q.userData.r; };
  /* faisceaux de lumière (cônes translucides) */
  const faisceau = (K, x, z, h, r, col, rz) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 28, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(x, h / 2, z); m.rotation.z = rz || 0; m.renderOrder = 4; K.g.add(m); return m; };

  /* jet de flamme : clair à la base, éteint à la pointe, bosselé */
  const flamme = (r) => { const g = new THREE.CylinderGeometry(0.02, r, 3.2, 12, 9, true), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const u = (p.getY(i) + 1.6) / 3.2, a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.12)) * (1 + 0.3 * Math.sin(a * 3 + u * 9)) * r * (1 - u * 0.75) * 1.5; p.setX(i, Math.cos(a) * k); p.setZ(i, Math.sin(a) * k); const e = (1 - u) ** 1.4; c.set([1.0 * e, 0.5 * e * (1 - u * 0.6), 0.14 * e * (1 - u)], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); };

  /* ---------- familles ---------- */
  /* une équipe ordinaire autour de la voiture ; t : rang des tenues [mécano, chef, autre] */
  const banal = (c, i, C, t) => { const s = i & 1 ? -1 : 1, d = (i * 7 + 3) % 5; return [['cockpit', s, 'penche', t[0]], ['roueAr', -s, 'genou', t[0]], ['large', -s, ['radio', 'croises', 'tablette', 'parle', 'hanches'][d], t[1]], ['nez', s, 'genou', t[0]], ['aile', s, ['essuie', 'debout', 'parle', 'ecoute', 'essuie'][d], t[0]], ['arriere', -s, d & 1 ? 'croises' : 'radio', t[1]]]; };
  /* hymne : l'équipe en rang, main sur le cœur, tournée vers le drapeau */
  const enRang = (c, i, C, t, pose) => { const s = i & 1 ? -1 : 1; return [0, 1, 2, 3, 4].map((k) => ['ligne', s, (k + i) % 4 === 3 ? (pose === 'coeur' ? 'debout' : 'coeur') : pose, t[k % t.length], { k: k * 0.95, yaw: 0 }]); };

  /* scène d'hymne : drapeau, chanteuse, ta famille et ton pilote au garde-à-vous à côté de sa voiture vide */
  function hymne(C, o) {
    const c = C.me, hl = c.hl, hw = c.hw, S = o.serre || 0.72, x = hw + 0.75; return Object.assign({ titre: o.titre || 'HYMNE ET PRIÈRE', gene: 1, dit: o.dit, autos: [{ voiture: c, a: 0, b: 0 }],
      decor(K) { drapeau(K, C, -(hw + 2.1), hl + 0.6, 6.4); if (o.avions) patrouille(K); if (o.decor) o.decor(K, C); },
      gens: [moi(C, 0.9, x, 0, [[0, 'main_coeur', { rire: 0.1 }], [6, 'casque_bras', { rire: 0.4 }]], { vise: [hl + 2, -(hw + 1), 5.4] })].concat(o.gens(C, x, S)),
      vie(t) { flotte(t); if (o.avions) passage(t, 1.6); if (o.vie) o.vie(t, C); },
      cams: o.cams || [{ t: 0, de: [3.6, x + 3.1, 1.45], a: [2.9, x + 2.9, 1.5], vers: [-0.35, x - 0.3, 1.25], fov: 42 }, { t: 2.7, de: [-hl - 3.8, x + 1.4, 1.15], a: [-hl - 3.4, x + 1.1, 1.5], vers: [hl + 3, -1.2, 3.0], vers2: [hl + 3, -1.4, 4.4], fov: 54 }] }, o.plus);
  }

  const G = {
    /* ---------- KART : la prégrille. Tu pousses ton kart, ton mécano tient les deux trains de pneus ---------- */
    kart: {
      tenues: [{ type: 'polo', coiffe: 'casquette', pant: JEAN }, public2, public1], loin: 3,
      equipe: (c, i, C) => { const s = i & 1 ? -1 : 1, d = (i * 5 + 1) % 4; return [['queue', 1, 'pousse', 0], ['cockpit', -s, ['ecoute', 'parle', 'ecoute', 'hanches'][d], 0, { db: -s * 0.2 }], ['devant', s, ['photo', 'applaudit', 'photo', 'salue'][d], 1 + (i & 1), { da: -0.2 }], ['aile', s, ['porte', 'croises', 'parle', 'porte'][d], 0, { obj: d === 0 || d === 3 ? 'porte' : '', hex: 0xf2c230 }]]; },
      scene(C) {
        const c = C.me, hl = c.hl, a0 = -3.4, T0 = 2.9, k = (u) => a0 + -a0 * Math.min(1, u / T0); return {
          titre: 'PRÉGRILLE', gene: 1, dit: [T('Ton mécano'), C.wet ? T('Pneus pluie, et on les garde jusqu\'au bout.') : T('Ciel clair : on part en slicks, pour toute la course.')],
          autos: [{ voiture: c, a: a0, b: 0, bouge: (u) => [k(u), 0, 0] }],
          gens: [
            moi(C, a0 - hl - 0.36, 0, 0, [[0, 'pousse', { a: -hl - 0.36, va: T0, marche: 'pousse', y: 0.4, z: 0.44, fin: 'repos' }], [T0 + 0.4, 'pouce', { rire: 0.8, yaw: 0.35, b: 0.15 }]], { casque: 1 }),
            qui(Toi.sam(c.color, c.accent), 0.5, -1.25, 0.35, [[0, 'tient_devant', { pris: trains, y: -0.34, large: 0.25, rire: 0.4 }], [1.2, 'tient_devant', { y: -0.2, large: 0.25, dit: 1, rire: 0.5, regarde: 0.4 }], [4.6, 'tient_devant', { y: -0.34, large: 0.25, rire: 0.7 }]], { id: 'meca', vise: 'moi' }),
            qui(Toi.pere(C.look), 0.1, 1.55, -0.5, [[0, 'tient_devant', { y: 0.1, large: 0.09, pris: 'tel', rire: 0.8 }]], { id: 'pere', vise: 'moi' }), qui(Toi.mere(C.look), -0.75, 1.75, -0.7, [[0, 'main_coeur', { rire: 0.7, haut: 0.4 }], [3.2, 'applaudit', { rire: 1 }]], { vise: 'moi' }), gens('petite', 1, 0.75, 2.0, -0.9, [[0, 'salue', { rire: 1 }], [3, 'saute', { rire: 1, saut: 0.12 }]], { plus: 1, vise: 'moi' })],
          cams: [{ t: 0, de: [3.7, 1.35, 1.05], a: [3.3, 0.95, 1.15], vers: [-1.5, -0.1, 0.65], vers2: [-0.6, -0.1, 0.75], fov: 42 }, { t: 3.1, de: [3.2, -0.15, 1.42], a: [2.95, -0.25, 1.45], vers: [0.1, -0.75, 1.08], fov: 42 }] };
      }
    },
    /* ---------- FORMULE RÉGIONALE : une jeune ingénieure, un mécano, les parents derrière ---------- */
    freg: {
      tenues: [polo, meca, public2, inge], loin: 2, objets: (C, L, pose) => L.forEach((c, i) => { if (i % 3 === 0) pose('chariot', c, -c.hl - 1.3, i & 1 ? -1.7 : 1.7, 0.4); }),
      equipe: (c, i, C) => { const s = i & 1 ? -1 : 1, me = c === C.me; return [me ? ['cockpit', -1, C.wet || !C.nuit ? 'parasol' : 'penche', 0] : ['cockpit', s, i % 3 ? 'penche' : 'parasol', 0], ['large', -s, i & 1 ? 'tablette' : 'radio', 3], ['roueAr', s, 'genou', 1], ['arriere', s, 'croises', 2], ['nez', -s, 'genou', 1]]; },
      scene(C) { const c = C.me, k = ck(c), x = Grille.flanc(c) + 0.42; return { titre: 'SUR LA GRILLE', dit: [T('Ton ingénieure'), C.wet ? T('Piste mouillée : doux sur le premier freinage.') : T('Chauffe tes pneus, et regarde loin devant.')],
        gens: [equipe(C, 0, k + 0.25, x, -H, [[0, penche, { y: 0.66, dit: 1, rire: 0.3 }], [3.2, 'pouce', { rire: 0.8 }]], { vise: [k, 0, 0.8] }), qui(Toi.pere(C.look), -c.hl - 0.5, c.hw + 1.9, -0.75, [[0, 'tient_devant', { y: 0.1, large: 0.09, pris: 'tel', rire: 0.7 }]], { vise: [k, 0, 0.9] }), qui(Toi.mere(C.look), -c.hl + 0.35, c.hw + 2.2, -0.9, [[0, 'main_coeur', { rire: 0.5, haut: 0.5 }]], { vise: [k, 0, 0.9] }), gens('recruteur', 1, 1.1, -c.hw - 2.0, 0.9, [[0, 'tablette', { rire: 0.1 }]], { plus: 1 })],
        cams: [{ t: 0, de: [c.hl + 2.6, -1.9, 1.15], a: [c.hl + 1.7, -1.5, 1.2], vers: [k, 0.5, 0.95], fov: 40 }, { t: 3.0, de: [c.hl + 2.4, c.hw + 2.2, 1.6], a: [c.hl + 1.9, c.hw + 1.7, 1.65], vers: [-1.2, 0.8, 1.0], fov: 46 }] }; }
    },
    /* ---------- FORMULE ESPOIRS : les recruteurs badgés, un patron de Grand Prix ---------- */
    fesp: {
      tenues: [course, inge, invite, radio], loin: 3, objets: (C, L, pose) => L.forEach((c, i) => { if (i % 2 === 0) pose('chariot', c, -c.hl - 1.3, i & 2 ? -1.7 : 1.7, 0.4); }),
      equipe: (c, i, C) => { const s = i & 1 ? -1 : 1; return [['cockpit', c === C.me ? -1 : s, i % 2 ? 'penche' : 'parasol', 0], ['roueAv', -s, 'genou', 0], ['roueAr', s, 'genou', 0], ['large', -s, i & 1 ? 'tablette' : 'radio', 1], ['arriere', -s, 'croises', 3], ['allee', s, 'debout', 2]]; },
      scene(C) { const c = C.me, k = ck(c), x = Grille.flanc(c) + 0.42; return { titre: 'SOUS LES YEUX DES GRANDS', dit: [T('Un patron de Grand Prix'), T('Celui-là, je veux le voir de près.')],
        gens: [gens('recruteur', 2, c.hl + 0.4, x + 1.0, -2.3, [[0, 'pointe', { rire: 0.2, dit: 1 }], [2.6, 'bras_croises', { rire: 0.4 }]], { vise: [k, 0, 0.8], fiche: { age: 58, chev: 'gris' } }), gens('recruteuse', 3, c.hl + 1.15, x + 0.65, -2.55, [[0, 'ecoute', { rire: 0.3 }], [2.6, 'parle', { dit: 1 }]], { vise: [k, 0, 0.8] }), equipe(C, 0, k + 0.2, x, -H, [[0, penche, { y: 0.66, dit: 1 }]], { vise: [k, 0, 0.8] }), gens('photo', 1, c.hl + 1.7, -1.2, 2.5, [[0, 'genou', {}]], { plus: 1 })],
        cams: [{ t: 0, de: [-c.hl - 1.4, -c.hw - 1.5, 1.45], a: [-c.hl - 0.9, -c.hw - 1.2, 1.5], vers: [c.hl + 0.6, x + 0.7, 1.25], fov: 40 }, { t: 2.8, de: [c.hl + 0.2, -3.1, 1.35], a: [c.hl + 0.5, -2.6, 1.4], vers: [c.hl + 0.5, 1.6, 1.2], fov: 44 }] }; }
    },
    /* ---------- GRAND PRIX : couvertures, une vingtaine de personnes autour, la télé qui passe ---------- */
    gp: {
      tenues: [course, inge, presse, invite, radio], loin: 4, couv: () => { const e = Epoques.now('gp'); return !(e && e.drive && e.drive.flat); },
      objets: (C, L, pose) => L.forEach((c, i) => { pose('chariot', c, -c.hl - 1.4, i & 1 ? -1.6 : 1.6, 0.5); if (i < 4 || c === C.me) for (const s of [1, -1]) pose('souffleur', c, 0.3, s * (c.hw - 0.28), 0, 1, 0.72); }),
      equipe: (c, i, C) => { const s = i & 1 ? -1 : 1, me = c === C.me; return [['roueAv', -s, 'couv', 0], ['roueAr', s, 'couv', 0], me ? ['porte', -1, 'parasol', 0, { da: -0.55, db: -0.1 }] : ['cockpit', s, C.rain || i % 2 ? 'parasol' : 'penche', 0], ['roueAv', s, 'couv', 0], ['roueAr', -s, 'couv', 0], ['large', me ? -1 : s, 'tablette', 1], ['arriere', s, 'radio', 4], ['arriere', -s, 'croises', 1], ['nez', -s, 'genou', 0], ['aile', -s, 'croises', 4], ['allee', s, i & 1 ? 'debout' : 'photo', i & 1 ? 3 : 2]]; },
      scene(C) { const c = C.me, k = ck(c), x = Grille.flanc(c) + 0.42; return { titre: 'LA GRILLE DE DÉPART', dit: [T('Ton ingénieur'), C.wet ? T('Couvertures jusqu\'à la dernière minute. La piste est froide.') : T('Couvertures à cent degrés. On les retire au dernier moment.')],
        gens: [equipe(C, 1, k + 0.2, x, -H, [[0, penche, { y: 0.66, dit: 1, rire: 0.2 }], [4.2, 'pouce', { rire: 0.8 }]], { vise: [k, 0, 0.8] }), gens('presse', 1, c.hl + 2.6, 1.7, 0.35, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.7 }]], { id: 'tv', vise: [c.hl + 5.4, 2.2, 1.6] }), gens('camera', 2, c.hl + 4.7, 2.3, PI + 0.25, [[0, 'filme', {}]], {}), gens('cadre', 3, -c.hl - 0.4, c.hw + 1.6, -0.6, [[0, 'bras_croises', {}]], { plus: 1, vise: [k, 0, 0.8] })],
        cams: [{ t: 0, de: [c.hl + 1.7, c.hw + 1.7, 0.75], a: [c.hl + 0.9, c.hw + 1.9, 1.1], vers: [k + 0.4, 0.5, 0.75], fov: 42 }, { t: 2.9, de: [c.hl + 5.2, -2.4, 1.7], a: [c.hl + 4.4, -2.0, 2.3], vers: [0, 0.6, 0.8], fov: 46 }] }; }
    },
    /* ---------- FORMULE ÉLECTRIQUE : présentation des pilotes à la lumière ---------- */
    fe: {
      tenues: [radio, { type: 'polo', coiffe: 'audio', pant: 0xe6e8ec }, invite], loin: 2,
      equipe: (c, i, C) => { const s = i & 1 ? -1 : 1; return [['large', s, i & 1 ? 'tablette' : 'radio', 1, { db: -s * 0.5 }], ['cockpit', -s, 'penche', 0], ['arriere', s, 'tablette', 0], ['allee', -s, i & 1 ? 'photo' : 'applaudit', 2]]; },
      scene(C) { const c = C.me, hl = c.hl, a = hl + 1.35; let F = []; return { titre: 'PRÉSENTATION DES PILOTES', gene: 1, droit: 1, dit: [T('Le speaker'), T('Et voici, au numéro {n}… {nom} !', { n: c.num, nom: prenomDe(c) || T('notre pilote') })], autos: [{ voiture: c, a: 0, b: 0 }],
        decor(K) { K.cyl(0.95, 1.0, 0.14, 0, 0.07, a, K.mat(0x14161c, 0.35, 0.4), 0, 0, 40); K.tor(0.98, 0.02, 0, 0.135, a, K.mat(c.color, 0.4, 0, { emissive: new THREE.Color(c.color), emissiveIntensity: 1.6 }), H); for (const s of [-1, 1]) { K.sign(1.0, 2.7, s * 2.35, 1.45, -0.6, -s * 0.35, { bg: 0x0c1018, bord: c.color, fg: 0xffffff, txt: ['N°', String(c.num)], font: '900 ', k: 0.9, lum: 1.1 }); K.box(1.1, 2.8, 0.1, s * 2.35, 1.45, -0.66, 0x16181d, -s * 0.35); K.projecteur(s * 3.0, a - 0.7, 2.4, -s * 0.5); } F = [faisceau(K, 0, a, 9, 1.5, 0xbfe4ff), faisceau(K, 2.3, a - 1.6, 9, 0.8, c.color, 0.25), faisceau(K, -2.3, a - 1.6, 9, 0.8, c.accent, -0.25)]; },
        gens: [moi(C, a, 0, 0, [[0, 'salue', { rire: 0.8, h: 0.14 }], [2.4, 'poing', { rire: 1, crie: 0.4 }], [4.4, 'hanches', { rire: 0.8 }]], {}), gens('annonceur', 1, a - 0.35, 1.75, 0.1, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.9 }], [2.4, 'pointe', { rire: 1, yaw: -1.1 }]], { vise: 'moi', fiche: { tenue: { type: 'costume', c1: 0x1a1d26, c2: 0x35c8ff } } }), gens('invitee', 2, a - 0.6, -1.7, 0.7, [[0, 'applaudit', { rire: 0.8 }]], { plus: 1, vise: 'moi' })],
        vie(t) { F.forEach((m, i) => { m.material.opacity = (i ? (C.nuit ? 0.1 : 0.05) : 0.03) + 0.02 * Math.sin(t * 5 + i * 2); if (i) m.rotation.x = 0.16 * Math.sin(t * 1.6 + i * 2); }); },
        cams: [{ t: 0, de: [a + 4.3, 1.2, 0.8], a: [a + 3.5, 0.7, 1.0], vers: [a - 0.6, 0.15, 1.35], fov: 42 }, { t: 2.6, de: [a + 2.3, -0.75, 1.45], a: [a + 2.0, -0.45, 1.5], vers: [a, 0.1, 1.4], fov: 40 }] }; }
    },
    /* ---------- MONOPLACES D'OVALE : hymne, la famille le long du mur, la patrouille passe ---------- */
    indy: {
      tenues: [course, inge, { type: 'polo', coiffe: 'casquette', pant: NOIR }], loin: 5, equipe: (c, i, C) => enRang(c, i, C, [0, 0, 1, 2, 0], 'coeur'),
      scene: (C) => hymne(C, { titre: 'L\'HYMNE ET LA PATROUILLE', avions: 1, dit: [T('Le speaker'), T('Levez les yeux : voici la patrouille !')], gens: (C, x, S) => [equipe(C, 0, 0.9 - S, x + 0.03, 0, [[0, 'main_coeur', {}]], {}), gens('mere', 4, 0.9 - S * 2, x, 0, [[0, 'main_coeur', { rire: 0.2 }]], { fiche: { age: 34 } }), gens('petit', 2, 0.55 - S * 2.6, x + 0.5, 0, [[0, 'mains_dos', {}], [2.7, 'pointe', { y: 0.5, rire: 1 }]], {}), equipe(C, 1, 0.9 - S * 3.1, x, 0, [[0, 'main_coeur', {}]], { plus: 1, fiche: { coiffe: { type: 'casquette', c1: C.pal.c1, c2: 0xf0f2f5 } } })] })
    },
    /* ---------- GT : la grille ouverte au public, les deux pilotes et leur client ---------- */
    gt: {
      tenues: [course, inge, public1, public2, invite, presse], loin: 4,
      equipe: (c, i, C) => { const s = i & 1 ? -1 : 1, d = i % 4; return [['allee', s, ['photo', 'parle', 'debout', 'applaudit'][d], 2 + d], ['large', s, ['parle', 'croises', 'photo', 'debout'][d], [4, 2, 3, 2][d]], ['porte', -s, 'penche', 0], ['devant', -s, d & 1 ? 'photo' : 'pointe', [3, 5, 2, 4][d]], ['aile', s, 'croises', 1], ['arriere', -s, d & 1 ? 'debout' : 'parle', 3], ['large', -s, 'ecoute', 2, { da: 0.9 }], ['roueAr', s, 'genou', 0]]; },
      scene(C) { const c = C.me, hl = c.hl, x = c.hw + 0.65; return { titre: 'GRILLE OUVERTE AU PUBLIC', gene: 1, dit: [T('Ton coéquipier'), T('Fais le début au propre, je finis le travail.')], autos: [{ voiture: c, a: 0, b: 0 }],
        gens: [moi(C, 0.8, x, 0.85, [[0, 'casque_bras', { rire: 0.4 }], [2.8, 'pouce', { rire: 0.9 }]], { vise: 'co' }), rival(C, 3, 0.95, x + 1.0, -1.0, [[0, 'parle', { dit: 1, rire: 0.5 }], [3.2, 'applaudit', { rire: 0.8 }]], { id: 'co', vise: 'moi' }), gens('client', 1, 0.05, x + 1.55, -0.25, [[0, 'bras_croises', { rire: 0.5 }]], { vise: 'moi' }), gens('invitee', 1, -0.15, x + 0.6, 0.15, [[0, 'boit', { rire: 0.5 }]], { vise: 'co' }), gens('petit', 4, hl + 0.7, -0.2, 2.9, [[0, 'pointe', { rire: 1, y: -0.2 }]], { plus: 1, vise: [0, 0, 0.7] }), gens('photo', 2, hl + 2.2, x + 0.6, 3.6, [[0, 'genou', {}]], { plus: 1, vise: 'moi' })],
        cams: [{ t: 0, de: [hl + 2.2, x + 1.2, 1.45], a: [hl + 1.6, x + 1.0, 1.5], vers: [0.4, x + 0.35, 1.2], fov: 44 }, { t: 3.0, de: [hl + 3.6, -2.6, 1.3], a: [hl + 3.0, -1.9, 1.4], vers: [0, 0.6, 0.9], fov: 48 }] }; }
    },
    /* ---------- ENDURANCE : l'équipage se serre avant la nuit ---------- */
    proto: {
      tenues: [course, inge, public1, public2, invite, presse], loin: 4, equipe: (c, i, C) => G.gt.equipe(c, i, C),
      scene(C) { const c = C.me, hl = c.hl, x = c.hw + 0.7; return { titre: 'L\'ÉQUIPAGE AU COMPLET', gene: 1, dit: [T('Ton ingénieure'), T('Pas de héros au premier tour. La course est longue.')], autos: [{ voiture: c, a: 0, b: 0 }],
        gens: [moi(C, 0.75, x, 0.25, [[0, 'embrasse', { rire: 0.6, yaw: 1.2 }], [2.2, 'hanches', { rire: 0.5, yaw: 0.2 }]], { vise: 'co' }), rival(C, 4, 0.95, x + 0.42, -1.75, [[0, 'embrasse', { rire: 0.6 }], [2.2, 'casque_bras', { rire: 0.4, a: 0.7, b: x + 0.95, va: 0.6, yaw: -0.2 }]], { id: 'co', vise: 'moi' }), rival(C, 7, 0.0, x + 0.45, 0.35, [[0, 'boit', { rire: 0.3 }]], {}), equipe(C, 2, 0.5, x + 1.75, -1.0, [[0, 'radio', {}], [1.6, 'parle', { dit: 1 }]], { vise: 'moi' }), gens('invitee', 3, -hl + 0.2, x + 0.7, 0.3, [[0, 'applaudit', { rire: 0.5 }]], { plus: 1 })],
        cams: [{ t: 0, de: [hl + 2.1, x + 2.0, 1.45], a: [hl + 1.7, x + 1.7, 1.5], vers: [0.6, x + 0.2, 1.25], fov: 40 }, { t: 2.9, de: [hl + 3.8, -2.4, 1.0], a: [hl + 3.0, -1.6, 1.3], vers: [0, 0.7, 0.9], fov: 48 }] }; }
    },
    /* ---------- HYPERCARS : les ingénieurs par dizaines ---------- */
    hyper: {
      tenues: [radio, inge, { type: 'polo', coiffe: 'audio', pant: 0xe6e8ec }, public1, presse, invite], loin: 5,
      equipe: (c, i, C) => { const s = i & 1 ? -1 : 1, d = i % 4; return [['large', s, 'tablette', 1], ['porte', -s, 'penche', 0], ['aile', s, 'radio', 2], ['allee', s, ['photo', 'debout', 'photo', 'parle'][d], [4, 5, 3, 3][d]], ['arriere', -s, 'tablette', 1], ['roueAv', s, 'genou', 0], ['large', -s, 'croises', 2, { da: -0.8 }], ['devant', -s, 'filme', 4]]; },
      scene(C) { const c = C.me, hl = c.hl, x = c.hw + 0.7; return { titre: 'LE BRIEFING D\'USINE', gene: 1, dit: [T('Ton ingénieur'), T('Trente capteurs au vert. À toi de jouer.')], autos: [{ voiture: c, a: 0, b: 0 }],
        gens: [moi(C, 0.9, x, 0.5, [[0, 'casque_bras', { rire: 0.2 }], [3, 'pouce', { rire: 0.7 }]], { vise: 'ing' }), equipe(C, 0, 1.5, x + 0.85, -1.7, [[0, 'tablette', { dit: 1 }]], { id: 'ing', vise: 'moi' }), equipe(C, 1, 0.75, x + 1.15, -0.9, [[0, 'radio', {}]], { vise: 'moi' }), equipe(C, 3, 0.0, x + 0.75, 0.2, [[0, 'tablette', {}]], {}), gens('camera', 1, hl + 1.9, x + 1.5, 3.7, [[0, 'filme', {}]], { plus: 1, vise: 'moi' })],
        cams: [{ t: 0, de: [hl + 1.6, x - 0.75, 1.3], a: [hl + 1.3, x - 0.4, 1.4], vers: [0.6, x + 0.5, 1.3], fov: 44 }, { t: 3.0, de: [hl + 3.8, -2.6, 0.9], a: [hl + 3.2, -1.9, 1.1], vers: [0, 0.6, 0.85], fov: 48 }] }; }
    },
    /* ---------- VOITURES DE TOURISME : on se chambre entre rivaux ---------- */
    tour: {
      tenues: [{ type: 'meca', coiffe: 'casquette', manches: 'courtes' }, { type: 'polo', coiffe: 'audio', pant: JEAN }, public1, public2], loin: 3,
      equipe: (c, i, C) => { const s = i & 1 ? -1 : 1, d = i % 3; return [['porte', s, 'penche', 0], ['large', -s, ['parle', 'croises', 'hanches'][d], 1], ['allee', -s, ['parle', 'photo', 'pointe'][d], 2 + (i & 1)], ['roueAv', -s, 'genou', 0], ['arriere', s, ['debout', 'parle', 'croises'][d], 1], ['devant', s, 'applaudit', 3]]; },
      scene(C) { const c = C.me, hl = c.hl; return { titre: 'ON SE CHAMBRE', gene: 1, dit: [T('Ton rival'), T('Je te garde une place… juste derrière moi.')], autos: [{ voiture: c, a: 0, b: 0 }],
        gens: [moi(C, hl + 0.55, 0.65, 0.75, [[0, 'bras_croises', { rire: 0.5 }], [2.7, 'pointe', { rire: 1, yaw: 1.2, dit: 1 }]], { vise: 'riv' }), rival(C, 1, hl + 0.8, 1.75, -1.15, [[0, 'parle', { dit: 1, rire: 0.8 }], [2.7, 'hausse', { rire: 1 }]], { id: 'riv', vise: 'moi' }), equipe(C, 0, hl + 0.35, -0.65, 0.7, [[0, 'pouce', { rire: 0.9 }]], { vise: 'riv' }), gens('fan', 2, hl + 0.1, -1.9, 0.9, [[0, 'applaudit', { rire: 0.8 }]], { plus: 1, vise: 'moi' })],
        cams: [{ t: 0, de: [hl + 4.0, 0.4, 1.45], a: [hl + 3.4, 0.7, 1.5], vers: [hl - 0.2, 0.85, 1.25], fov: 40 }, { t: 2.8, de: [hl + 2.9, 2.6, 1.55], a: [hl + 2.7, 2.3, 1.55], vers: [hl + 0.4, 0.6, 1.35], fov: 40 }] }; }
    },
    /* ---------- POIDS LOURDS : routiers, familles, klaxons ---------- */
    heavy: {
      tenues: [{ type: 'meca', coiffe: 'casquette' }, carreaux, { type: 'veste', coiffe: 'casquette', pant: JEAN }, public1], loin: 3,
      equipe: (c, i, C) => { const s = i & 1 ? -1 : 1, d = i % 3; return [['large', s, ['hanches', 'croises', 'parle'][d], 1], ['roueAv', -s, 'genou', 0], ['devant', s, ['salue', 'photo', 'acclame'][d], [3, 1, 3][d], { da: 0.4 }], ['large', -s, ['parle', 'hanches', 'debout'][d], 2, { da: -0.5 }], ['arriere', s, 'croises', 0]]; },
      scene(C) { const c = C.me, hl = c.hl; return { titre: 'LE COIN DES ROUTIERS', gene: 1, dit: [T('Un routier'), T('Fais trembler les vitres, champion !')], autos: [{ voiture: c, a: 0, b: 0 }],
        gens: [moi(C, hl + 0.9, 0.25, 0.15, [[0, 'bras_croises', { rire: 0.5 }], [2.8, 'poing', { rire: 1 }]], { vise: 'rou' }), gens('routier', 1, hl + 0.95, 1.15, -0.95, [[0, 'parle', { dit: 1, rire: 0.8 }], [2.8, 'poing', { rire: 1, yaw: -0.2 }]], { id: 'rou', vise: 'moi' }), gens('routiere', 2, hl + 0.35, 1.9, -0.2, [[0, 'pouce', { rire: 0.8 }]], { vise: 'moi' }), gens('petit', 3, hl + 1.35, -0.5, 0.65, [[0, 'saute', { rire: 1, saut: 0.12 }]], { vise: 'moi' }), gens('petite', 5, hl + 0.95, -1.2, 0.75, [[0, 'applaudit', { rire: 1 }]], { plus: 1, vise: 'moi' })],
        cams: [{ t: 0, de: [hl + 3.6, 3.4, 1.3], a: [hl + 3.3, 3.0, 1.4], vers: [hl + 0.6, 0.5, 1.45], fov: 50 }, { t: 2.8, de: [hl + 2.9, 4.6, 1.0], a: [hl + 3.2, 4.2, 1.3], vers: [hl - 0.4, 0.3, 1.7], fov: 56 }], vie(t, dt) { if (t - dt < 2.9 && t >= 2.9 && Sound.horn) Sound.horn(); } }; }
    },
    /* ---------- RALLYCROSS : tirage au sort de la ligne ---------- */
    rx: {
      tenues: [{ type: 'meca', coiffe: 'casquette', sale: 0.5 }, { type: 'veste', coiffe: 'audio', pant: NOIR }, public2, presse], loin: 6,
      equipe: (c, i, C) => banal(c, i, C, [0, 1, 0]).concat([['devant', i & 1 ? -1 : 1, i & 1 ? 'photo' : 'applaudit', 2 + (i & 1)], ['large', i & 1 ? 1 : -1, 'croises', 2, { da: -1 }]]),
      scene(C) { const n = C.me.rank, A = C.lead.hl + 3.4; return tirage(C, A, { titre: 'TIRAGE AU SORT', qui: T('Le commissaire'), phrase: T('Numéro {n} ! Six cents mètres à fond.', { n }), n }); }
    },
    /* ---------- DRIFT : devant les juges ---------- */
    drift: {
      tenues: [{ type: 'tshirt', coiffe: 'casquette', pant: NOIR, sale: 0.3 }, public1, public2, { type: 'polo', coiffe: '', c1: 0x16181d, c2: 0xf15bb5, pant: NOIR, sobre: 1 }], loin: 8,
      equipe: (c, i, C) => { const s = i & 1 ? -1 : 1; return [['porte', s, 'penche', 0], ['devant', -s, 'photo', 1], ['large', s, 'applaudit', 2], ['roueAr', -s, 'genou', 0], ['large', -s, 'acclame', 1], ['arriere', s, 'photo', 2], ['aile', s, 'croises', 0], ['allee', -s, 'debout', 1]]; },
      scene(C) { const c = C.me, a = c.hl + 2.6; return { titre: 'DEVANT LES JUGES', droit: 1, dit: [T('Une juge'), T('L\'angle, la vitesse, la fumée. On regarde tout.')],
        decor(K) { K.table(3.0, a, -H, 2.6, 0x16181d); K.sign(2.4, 0.3, 2.58, 0.58, a, -H, { bg: 0xf15bb5, fg: 0xffffff, txt: T('JUGES'), k: 0.85 }); for (let i = 0; i < 3; i++) K.cyl(0.035, 0.03, 0.1, 2.85, 0.82, a - 0.8 + i * 0.8, 0xf2f2ee); K.sono(-4.2, a - 1.2, H, 3); for (let i = 0; i < 3; i++) K.box(0.42, 0.04, 0.42, 3.75, 0.45, a - 0.85 + i * 0.85, 0x2a2d34); },
        gens: [0, 1, 2].map((i) => gens('juge', i + 1, a - 0.85 + i * 0.85, 3.62, -H, [[0, 'bras_croises', {}], [1.6 + i * 0.35, 'tient_devant', { pris: carton([9, 8, 9][i], 0x1d2028, 0xffd23f), y: 0.02, large: 0.24, rire: 0.5, dit: i === 1 ? 1 : 0 }]], { vise: [0, 0, 1], fiche: { sexe: i === 1 ? 'f' : 'h', cheveux: i === 1 ? 'long' : 'court', age: 34 + i * 6 } })).concat([gens('danseuse', 1, a - 1.6, -2.9, 0.7, [[0, 'danse', { rire: 0.9 }]], {})]),
        cams: [{ t: 0, de: [a + 0.4, -0.6, 1.35], a: [a + 0.2, 0.1, 1.4], vers: [a, 3.5, 1.15], fov: 44 }, { t: 3.0, de: [a + 4.6, 1.4, 0.8], a: [a + 3.8, 1.0, 1.0], vers: [0, -0.6, 0.9], fov: 48 }] }; }
    }
  };
  /* tirage au sort : une table, l'urne, ton pilote tire le numéro de sa place */
  function tirage(C, A, o) {
    return Object.assign({ titre: o.titre, sur: 'large', dit: [o.qui, o.phrase], decor(K) { K.table(0, A, 0, 1.7); K.sign(1.5, 0.28, 0, 0.6, A + 0.39, 0, { bg: 0xf4f1ea, fg: 0xb01c24, txt: T('TIRAGE AU SORT'), k: 0.8 }); if (o.decor) o.decor(K); },
      gens: [gens('cadre', o.g || 1, A - 0.62, 0.5, 0, [[0, 'tient_devant', { pris: urne, y: -0.32, large: 0.16, rire: 0.4 }], [2.4, 'pointe', { pris: null, dit: 1, rire: 0.6, yaw: 0.2 }]], Object.assign({ vise: 'moi' }, o.chef)), moi(C, A + 0.55, -0.75, 2.0, [[0, 'ramasse', { k: 0.12, y: 0.95, z: 0.5, rire: 0.3 }], [1.9, 'tient_devant', { pris: carton(o.n), y: -0.42, large: 0.24, rire: 0.8, yaw: 0.25 }]], {}), rival(C, 0, A + 0.1, -1.75, 0.95, [[0, 'bras_croises', { rire: 0.2 }], [2.6, 'applaudit', { rire: 0.5 }]], { vise: 'moi' }), rival(C, 1, A + 0.35, 1.7, -0.9, [[0, 'ecoute', {}], [2.6, 'hausse', { rire: 0.3 }]], { vise: 'moi', plus: 1 })].concat(o.gens || []),
      cams: [{ t: 0, de: [A + 3.7, 1.2, 1.35], a: [A + 3.2, 0.8, 1.45], vers: [A, -0.3, 1.1], fov: 42 }, { t: 2.6, de: [A + 2.9, -0.4, 1.4], a: [A + 2.6, -0.5, 1.45], vers: [A + 0.3, -0.55, 1.25], fov: 40 }] }, o.plus);
  }

  /* ---------- STOCK-CAR ET VOISINS : prière, hymne, moteurs lancés ensemble ---------- */
  G.stock = {
    tenues: [{ type: 'pilote', coiffe: 'casquette' }, { type: 'meca', coiffe: 'audio' }, public1], loin: 5, equipe: (c, i, C) => enRang(c, i, C, [0, 1, 0, 0, 1], 'coeur'),
    scene: (C) => hymne(C, { dit: [T('Le speaker'), T('Mesdames et messieurs, veuillez vous lever pour l\'hymne.')], avions: C.nuit ? 0 : 1, gens: (C, x, S) => [equipe(C, 0, 0.9 - S, x + 0.03, 0, [[0, 'main_coeur', {}]], {}), equipe(C, 1, 0.9 - S * 2, x, 0, [[0, 'main_coeur', {}]], { fiche: { coiffe: { type: 'casquette', c1: C.pal.c1, c2: 0xf0f2f5 } } }), gens('mere', 6, 0.9 - S * 3, x, 0, [[0, 'main_coeur', { rire: 0.2 }]], { fiche: { age: 33, chev: 'blond' } }), gens('petit', 5, 0.75 - S * 3.4, x + 0.5, 0, [[0, 'main_coeur', { rire: 0.4 }], [2.7, 'pointe', { y: 0.5, rire: 1 }]], { plus: 1 })] })
  };
  G.truck = {
    tenues: [{ type: 'chemisette', coiffe: 'casquette', pant: JEAN, motif: 1 }, { type: 'chemisette', coiffe: 'casquette', pant: JEAN, motif: 1 }, public2], loin: 4, equipe: (c, i, C) => enRang(c, i, C, [0, 1, 0, 1], 'prie'),
    scene: (C) => hymne(C, { titre: 'LA PRIÈRE', dit: [T('Le pasteur'), T('Que chacun rentre entier à la maison ce soir.')], gens: (C, x, S) => [gens('ancien', 3, 2.15, x + 0.55, PI - 0.35, [[0, 'priere', { dit: 1 }]], { fiche: { age: 63, coiffe: '', tenue: { type: 'costume', c1: 0x22252e, c2: 0x7a1f2b } } }), equipe(C, 0, 0.9 - S, x + 0.05, 0, [[0, 'priere', {}]], {}), equipe(C, 1, 0.9 - S * 2, x, 0, [[0, 'priere', {}]], {}), gens('petite', 6, 0.7, x + 0.65, 0.1, [[0, 'priere', {}]], { plus: 1 })],
      cams: [{ t: 0, de: [4.3, x5(C) + 1.4, 1.45], a: [3.7, x5(C) + 1.2, 1.5], vers: [0.5, C.me.hw + 0.8, 1.25], fov: 42 }, { t: 2.8, de: [-C.me.hl - 3.6, C.me.hw + 2.4, 1.2], a: [-C.me.hl - 3.2, C.me.hw + 2.1, 1.6], vers: [C.me.hl + 3, -1.2, 2.6], vers2: [C.me.hl + 3, -1.4, 3.8], fov: 54 }] })
  };
  function x5(C) { return C.me.hw + 2.6; }
  G.late = {
    tenues: [jeanTee, carreaux, public1], loin: 3, equipe: (c, i, C) => enRang(c, i, C, [0, 1, 0], 'prie'),
    scene: (C) => hymne(C, { titre: 'EN FAMILLE', dit: [T('Ton frère'), T('Toute la rue est venue te voir ce soir.')], gens: (C, x, S) => [equipe(C, 0, 0.9 - S, x + 0.03, 0, [[0, 'main_coeur', { dit: 0 }], [2.9, 'embrasse', { yaw: 0.9, rire: 0.9 }]], {}), gens('voisin', 1, 0.9 - S * 2, x, 0, [[0, 'main_coeur', {}]], {}), gens('mamie', 1, 0.9 - S * 3, x, 0, [[0, 'main_coeur', { rire: 0.4 }]], {}), gens('petit', 7, 1.0, x + 0.55, 0, [[0, 'main_coeur', { rire: 0.6 }]], {})] })
  };
  G.retro = {
    tenues: [blouse, blouse, { type: 'costume', coiffe: '', couleurs: [0x7a6a52, 0x4a4a52, 0x6a5a48], pant: 0x5a5046, public: 1 }], loin: 4, equipe: (c, i, C) => enRang(c, i, C, [0, 0, 2, 0], 'coeur'),
    scene: (C) => hymne(C, { titre: 'COMME EN 1970', plus: { vieux: 1 }, dit: [T('Le vieux mécano'), T('Trois tours de manivelle et une prière : elle part toujours.')], gens: (C, x, S) => [equipe(C, 0, 0.9 - S, x + 0.03, 0, [[0, 'main_coeur', {}], [3, 'essuie', {}]], {}), gens('ancien', 1, 0.9 - S * 2, x, 0, [[0, 'main_coeur', {}]], {}), equipe(C, 2, 0.9 - S * 3, x, 0, [[0, 'main_coeur', {}]], {}), gens('invitee', 6, -1.9, x + 0.5, 0.1, [[0, 'applaudit', { rire: 0.5 }]], { plus: 1, fiche: { chev: 'brun' } })] })
  };

  /* ---------- TERRE ET PETITS OVALES : tirage au sort, tracteur, poussette ---------- */
  G.dirt = {
    tenues: [{ type: 'meca', coiffe: 'casquette', sale: 0.7 }, carreaux, public1], loin: 3, equipe: (c, i, C) => banal(c, i, C, [0, 1, 0]),
    scene(C) { const c = C.me, hl = c.hl, V0 = 1.7; return { titre: 'ON TASSE LA TERRE', gene: 1, dit: [T('L\'homme au tracteur'), T('Elle est encore grasse en bas. Roule en haut.')], autos: [{ voiture: c, a: 0, b: 0 }],
      decor(K) { tracteur(K); },
      gens: [moi(C, hl + 0.7, 0.55, 0.35, [[0, 'essuie', { rire: 0.2 }], [2.2, 'hanches', { rire: 0.4, yaw: 0.9 }]], { vise: [hl + 3, 3.4, 1.6] }), gens('fermier', 1, -4.6, 3.3, 0, [[0, 'assis', { h: 0.5 }]], { id: 'fer', h: 0.86, bouge: 1 }), equipe(C, 0, hl + 0.35, -0.75, 0.3, [[0, 'essuie', {}]], {}), gens('voisin', 2, hl + 1.0, -1.7, 0.7, [[0, 'boit', { rire: 0.5 }]], { plus: 1 })],
      vie(t, dt, C) { const a = -4 + V0 * t; roule(a, 3.3, dt, V0); const f = Grille.acteurs.find((q) => q.id === 'fer'); if (f) { f.a = a - 0.62; f.b = 3.3; f.h = 0.88; } },
      cams: [{ t: 0, de: [hl + 4.6, -0.5, 1.25], a: [hl + 4.2, -0.3, 1.35], vers: [0.6, 1.4, 1.1], fov: 46 }, { t: 3.0, de: [hl + 4.0, -1.0, 1.5], a: [hl + 4.0, -1.3, 1.55], vers: [hl - 1.2, 1.9, 1.15], vers2: [hl + 0.4, 2.0, 1.15], fov: 52 }] }; }
  };
  G.sprint = {
    tenues: [{ type: 'meca', coiffe: 'casquette', sale: 0.5 }, inge, jeanTee], loin: 3, equipe: (c, i, C) => banal(c, i, C, [0, 1, 2]),
    scene(C) { const c = C.me, hl = c.hl, PK = { id: 90, num: c.num, color: 0xf0f2f5, accent: c.color, tm: c.tm, idx: c.idx, comp: 1, spo: c.spo, kind: 'truck', livery: { pat: 'solid' }, bodyMesh: c.bodyMesh }, k = (u) => 1.9 * ss(clamp((u - 2.9) / 2.6, 0, 1)); return { titre: 'POUSSÉE PAR LE PICK-UP', gene: 1, dit: [T('Ton chef'), T('Pas de démarreur : le pick-up te pousse, tu embrayes.')],
      autos: [{ voiture: c, vif: 1, a: 0, b: 0, bouge: (u) => [k(u), 0, 0] }, { voiture: PK, cache: false, a: -hl - 2.95, b: 0, bouge: (u) => [k(u) - hl - 2.95 + (u < 2.9 ? -0.5 + 0.5 * ss(u / 2.6) : 0), 0, 0] }],
      gens: [equipe(C, 2, hl + 0.8, 1.6, 2.4, [[0, 'radio', { dit: 1 }], [2.6, 'pointe', { dit: 1, yaw: 0.2 }]], { vise: [0, 0, 1.1] }), equipe(C, 0, 0.35, c.hw + 0.7, -H, [[0, 'accoude', { y: 0.95 }], [2.4, 'pouce', { rire: 0.8, b: c.hw + 1.6, va: 0.5, yaw: -H }]], { vise: [ck(c), 0, 1.2] }), equipe(C, 1, -hl - 0.4, -c.hw - 0.8, 0.9, [[0, 'pointe', {}], [2.8, 'applaudit', { rire: 0.6 }]], {}), gens('fermier', 3, hl + 1.3, -c.hw - 1.2, 0.5, [[0, 'pouce', { rire: 0.7 }]], { plus: 1 })],
      cams: [{ t: 0, de: [hl + 3.8, -2.6, 1.3], a: [hl + 3.4, -2.2, 1.4], vers: [-1.4, 0, 1.0], fov: 46 }, { t: 2.8, de: [-0.6, -5.2, 0.9], a: [0.4, -5.0, 1.0], vers: [-1.6, 0, 1.0], vers2: [-0.2, 0, 1.0], fov: 50 }] }; }
  };
  G.midget = {
    tenues: [{ type: 'meca', coiffe: 'casquette', sale: 0.4 }, { type: 'chemisette', coiffe: 'casquette', pant: 0x6a6456, couleurs: [0xc9b78a, 0x7a9a8a, 0xa06a4a], public: 1, cap: 0x5a4a3a }, public1], loin: 3, equipe: (c, i, C) => banal(c, i, C, [0, 1, 0]),
    scene(C) { const c = C.me, hl = c.hl, x = c.hw + 0.5; return { titre: 'LES ENFANTS TOUCHENT LA VOITURE', gene: 1, dit: [T('Un petit garçon'), T('C\'est vrai que tu roules de travers ?')], autos: [{ voiture: c, a: 0, b: 0 }],
      gens: [moi(C, hl + 0.35, x, 0.9, [[0, 'accroupi', { rire: 0.8 }], [3.2, 'pouce', { rire: 1, yaw: 0.8 }]], { vise: 'gam' }), gens('petit', 1, hl + 0.85, x + 0.75, -1.9, [[0, 'pointe', { rire: 0.8, dit: 1, y: -0.1 }], [3.2, 'saute', { rire: 1, saut: 0.1 }]], { id: 'gam', vise: 'moi' }), gens('petite', 2, 0.35, x + 0.05, -H, [[0, 'tient_devant', { y: -0.1, large: 0.2, rire: 0.9 }]], { vise: [0, 0, 0.8] }), gens('collec', 1, -0.5, x + 0.45, -0.9, [[0, 'mains_dos', { rire: 0.4 }]], { vise: [0, 0, 0.8] }), equipe(C, 1, hl + 0.35, -0.7, 0.4, [[0, 'hanches', { rire: 0.5 }]], { plus: 1, vise: 'gam' })],
      cams: [{ t: 0, de: [hl + 2.9, x + 1.0, 1.0], a: [hl + 2.5, x + 0.8, 1.05], vers: [hl - 0.2, x - 0.1, 0.85], fov: 42 }, { t: 3.0, de: [hl + 3.3, -1.7, 1.2], a: [hl + 2.9, -1.3, 1.25], vers: [0, 0.6, 0.85], fov: 46 }] }; }
  };
  G.legends = {
    tenues: [{ type: 'polo', coiffe: 'casquette', pant: JEAN }, jeanTee, public2], loin: 3, equipe: (c, i, C) => banal(c, i, C, [1, 0, 1]),
    scene: (C) => tirage(C, C.lead.hl + 3.2, { titre: 'TIRAGE AU SORT ENTRE COPAINS', qui: T('Le président du club'), phrase: T('Numéro {n} ! Et le perdant paie sa tournée.', { n: C.me.rank }), n: C.me.rank, chef: { fiche: { age: 62, tenue: { type: 'polo', c1: 0x2f6a4a, pant: JEAN }, coiffe: { type: 'casquette', c1: 0x2f6a4a } } }, gens: [gens('papi', 2, C.lead.hl + 3.0, 2.5, -0.8, [[0, 'applaudit', { rire: 0.7 }]], { plus: 1 })] })
  };
  G.smod = {
    tenues: [{ type: 'tshirt', coiffe: '', pant: JEAN, sale: 0.8 }, salop, jeanTee], loin: 3, equipe: (c, i, C) => banal(c, i, C, [0, 1, 2]),
    scene(C) { const c = C.me, hl = c.hl, x = c.hw + 0.55; return { titre: 'DERNIER COUP DE CLÉ', gene: 1, dit: [T('Ton mécano'), T('Je l\'ai dessinée dans mon garage. Elle va voler.')], autos: [{ voiture: c, a: 0, b: 0 }],
      decor(K) { K.outils(x + 1.3, 0.4, -0.7); },
      gens: [moi(C, hl + 0.6, -0.35, 0.2, [[0, 'bras_croises', { rire: 0.3 }], [3, 'poing', { rire: 0.9 }]], { vise: 'bri' }), equipe(C, 0, hl * 0.55, x, -H, [[0, 'accoude', { y: 0.86, dit: 1, rire: 0.5 }], [3, 'essuie', { rire: 0.6, yaw: -0.8 }]], { id: 'bri', vise: 'moi' }), equipe(C, 1, 0.1, -x - 0.1, H, [[0, 'accoude', { y: 0.86 }]], {}), gens('voisin', 4, hl + 0.4, x + 1.2, -0.7, [[0, 'boit', { rire: 0.6 }]], { plus: 1, vise: 'moi' })],
      cams: [{ t: 0, de: [hl + 3.4, 2.1, 1.4], a: [hl + 2.9, 1.7, 1.45], vers: [0.6, 0.3, 1.05], fov: 42 }, { t: 3.0, de: [hl + 3.8, -2.3, 0.9], a: [hl + 3.3, -1.8, 1.1], vers: [0, 0.2, 1.05], fov: 46 }] }; }
  };

  /* ---------- SPECTACLE : le public compte à rebours ---------- */
  G.derby = {
    mur: 1, tenues: [{ type: 'salopette', coiffe: '', c1: 0x8a8272, pant: 0x8a8272, sale: 1, sobre: 1 }, { type: 'tshirt', coiffe: 'casquette', pant: JEAN, couleurs: PUB, public: 1, sale: 0.8 }], loin: 2, equipe: (c, i, C) => { const s = i & 1 ? -1 : 1; return [['porte', s, i % 3 ? 'penche' : 'acclame', i & 1], ['roueAv', -s, 'genou', 0], ['devant', s, ['acclame', 'applaudit', 'salue'][i % 3], 1], ['large', -s, 'acclame', 1]]; },
    scene(C) { const c = C.me, hl = c.hl; return { titre: 'LE PUBLIC COMPTE', gene: 1, compte: 2.6, dit: [T('Le speaker'), T('Une seule règle : être le dernier qui roule !')], autos: [{ voiture: c, a: 0, b: 0 }],
      gens: [moi(C, 0.15, 0, 0, [[0, 'cornes', { rire: 1, h: 1.42 }], [2.6, 'poing', { rire: 1, crie: 0.7 }]], { h: 1.42 }), gens('annonceur', 2, hl + 1.0, 1.35, 0.1, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.9 }], [2.6, 'poing', { rire: 1, crie: 0.7 }]], {}), equipe(C, 0, hl + 0.55, -1.2, 0.35, [[0, 'cornes', { rire: 0.8 }], [2.6, 'poing', { crie: 0.6 }]], {}), gens('deguise', 1, hl + 0.9, 2.5, -0.35, [[0, 'danse', { rire: 0.9 }], [2.6, 'saute', { rire: 1, saut: 0.15 }]], {}), gens('voisin', 5, hl + 0.7, -2.2, 0.5, [[0, 'boit', { rire: 0.6 }], [2.6, 'acclame', { rire: 1, saut: 0.06 }]], { plus: 1 })],
      cams: [{ t: 0, de: [hl + 3.6, 1.4, 1.1], a: [hl + 3.4, 0.9, 1.3], vers: [0.4, 0.1, 1.75], fov: 56 }, { t: 2.6, de: [hl + 3.4, 3.2, 0.9], a: [hl + 3.3, 2.6, 1.0], vers: [0, 0.2, 1.85], fov: 56 }] }; }
  };
  G.mower = {
    tenues: [carreaux, { type: 'salopette', coiffe: 'casquette', c1: 0x55a630, pant: 0x55a630, sobre: 1, cap: 0xd8bd7a }, public1], loin: 2, equipe: (c, i, C) => { const s = i & 1 ? -1 : 1; return [['cockpit', s, ['applaudit', 'ecoute', 'parle'][i % 3], i & 1, { db: s * 0.25 }], ['devant', -s, ['photo', 'salue', 'applaudit'][i % 3], 2], ['large', -s, 'hanches', 0, { db: s * 0.5 }]]; },
    scene(C) { const c = C.me, hl = c.hl; return { titre: 'LE MAIRE DONNE LE DÉPART', gene: 1, compte: 2.6, dit: [T('Monsieur le maire'), T('Je déclare ouvertes les hostilités… les festivités !')], autos: [{ voiture: c, vif: 1, a: 0, b: 0 }],
      decor(K) { for (const [x, z, r] of [[2.6, hl - 0.6, 0.2], [-2.7, hl - 0.3, -0.3]]) { K.box(1.0, 0.45, 0.5, x, 0.225, z, K.mat(0xd9b65a, 0.95), r); K.box(0.9, 0.42, 0.48, x, 0.66, z, K.mat(0xcfa94c, 0.95), r + 0.15); } K.fanions([-3.2, 2.9, hl - 0.8], [3.2, 2.9, hl - 0.8], 20, 0.35, [0xe23b3b, 0xffd23f, 0x2f7fd0, 0xffffff, 0x38a85a], 0.22); for (const s of [-1, 1]) K.bar([s * 3.2, 0, hl - 0.8], [s * 3.2, 3.0, hl - 0.8], 0.035, 0x9a6a3a); },
      gens: [gens('maire', 1, hl + 1.0, 0.95, -0.05, [[0, 'parle', { pris: 'micro', dit: 1, rire: 0.7 }], [2.6, 'leve', { rire: 1, crie: 0.5 }]], {}), gens('fanfare', 1, hl + 0.3, 1.95, -0.15, [[0, 'tient_devant', { pris: cuivre, y: 0.3, large: 0.03 }]], {}), gens('fanfare', 2, hl + 0.25, 2.65, -0.25, [[0, 'tient_devant', { pris: cuivre, y: 0.3, large: 0.03 }]], { plus: 1 }), equipe(C, 0, hl + 0.55, -0.95, 0.3, [[0, 'applaudit', { rire: 0.9 }], [2.6, 'saute', { rire: 1, saut: 0.1 }]], {}), gens('mamie', 3, hl + 0.2, -1.75, 0.5, [[0, 'applaudit', { rire: 0.8 }]], {}), gens('fermier', 2, hl - 0.2, -2.35, 0.6, [[0, 'pouce', { rire: 0.6 }]], { plus: 1 })],
      cams: [{ t: 0, de: [hl + 5.0, 0.6, 1.35], a: [hl + 4.3, 0.4, 1.4], vers: [hl - 0.5, 0.15, 1.15], fov: 44 }, { t: 2.6, de: [hl + 4.0, -1.5, 0.8], a: [hl + 3.4, -1.1, 0.9], vers: [0, 0.1, 1.05], fov: 48 }] }; }
  };
  G.monster = {
    tenues: [{ type: 'meca', coiffe: 'casquette' }, { type: 'tshirt', coiffe: 'casquette', pant: NOIR }], loin: 3, equipe: (c, i, C) => { const s = i & 1 ? -1 : 1; return [['devant', s, 'acclame', 0], ['large', -s, i & 1 ? 'croises' : 'acclame', 1], ['roueAv', s, 'hanches', 0, { db: s * 0.7 }]]; },
    scene(C) { const c = C.me, hl = c.hl, a = hl + 1.5; let F = []; return { titre: 'LE STADE COMPTE AVEC TOI', gene: 1, compte: 2.6, dit: [T('L\'animateur'), T('Plus fort ! Je ne vous entends pas !')], autos: [{ voiture: c, a: 0, b: 0 }],
      decor(K) { for (const s of [-1, 1]) { K.box(0.5, 0.35, 0.5, s * 3.4, 0.175, a - 0.4, 0x22252b); K.cyl(0.14, 0.18, 0.2, s * 3.4, 0.45, a - 0.4, K.mat(0x8c939e, 0.4, 0.7)); for (const r of [0.46, 0.24]) { const m = flamme(r); m.position.set(s * 3.4, 2.1, a - 0.4); K.g.add(m); F.push(m); } } },
      gens: [moi(C, a, 0, 0, [[0, 'acclame', { rire: 1, saut: 0.05 }], [2.6, 'poing', { rire: 1, crie: 0.7 }]], {}), gens('annonceur', 3, a + 0.2, 1.75, -0.15, [[0, 'parle', { pris: 'micro', dit: 1, rire: 1 }], [2.6, 'poing', { rire: 1, crie: 0.6 }]], {}), gens('petite', 4, a + 0.3, -1.35, 0.35, [[0, 'saute', { rire: 1, saut: 0.14 }]], {}), gens('petit', 6, a + 0.1, -2.05, 0.5, [[0, 'acclame', { rire: 1, saut: 0.08 }]], {}), gens('deguise', 2, a - 0.1, 2.75, -0.35, [[0, 'cornes', { rire: 0.8 }]], { plus: 1 })],
      vie(t) { F.forEach((m, i) => { const k = Math.max(0, Math.sin(t * 2.3 + (i >> 1) * 0.4)) ** 2; m.rotation.y = t * 9 + i; m.scale.set(0.8 + 0.2 * Math.sin(t * 31 + i), 0.12 + 1.0 * k + 0.07 * Math.sin(t * 47 + i), 0.8 + 0.2 * Math.cos(t * 37)); m.position.y = 0.55 + 1.6 * m.scale.y; }); },
      cams: [{ t: 0, de: [a + 5.2, 1.0, 0.9], a: [a + 4.4, 0.7, 1.05], vers: [0.6, 0.1, 1.75], fov: 48 }, { t: 2.6, de: [a + 4.4, -1.9, 0.7], a: [a + 3.8, -1.5, 0.8], vers: [0.2, 0.2, 1.9], fov: 52 }] }; }
  };
  return G;
})();
Object.assign(I18N.en, {
  'Passer, au départ !': 'Skip to the start!', 'Passer le tour de lancement': 'Skip the pace lap', 'Passer le tour de formation': 'Skip the formation lap',
  'PRÉGRILLE': 'PRE-GRID', 'Pneus pluie, et on les garde jusqu\'au bout.': 'Rain tyres, and we keep them to the end.', 'Ciel clair : on part en slicks, pour toute la course.': 'Clear sky: we start on slicks, for the whole race.',
  'SUR LA GRILLE': 'ON THE GRID', 'Ton ingénieure': 'Your engineer', 'Ton ingénieur': 'Your engineer', 'Piste mouillée : doux sur le premier freinage.': 'Wet track: easy on the first braking.', 'Chauffe tes pneus, et regarde loin devant.': 'Warm your tyres, and look far ahead.',
  'SOUS LES YEUX DES GRANDS': 'THE BIG TEAMS ARE WATCHING', 'Un patron de Grand Prix': 'A Grand Prix team boss', 'Celui-là, je veux le voir de près.': 'I want a closer look at that one.',
  'LA GRILLE DE DÉPART': 'THE STARTING GRID', 'Couvertures jusqu\'à la dernière minute. La piste est froide.': 'Blankets on until the last minute. The track is cold.', 'Couvertures à cent degrés. On les retire au dernier moment.': 'Blankets at a hundred degrees. They come off at the last moment.',
  'PRÉSENTATION DES PILOTES': 'DRIVER INTRODUCTIONS', 'Le speaker': 'The announcer', 'Et voici, au numéro {n}… {nom} !': 'And here is, number {n}… {nom}!', 'notre pilote': 'our driver',
  'L\'HYMNE ET LA PATROUILLE': 'ANTHEM AND FLYOVER', 'Levez les yeux : voici la patrouille !': 'Look up: here comes the flyover!', 'HYMNE ET PRIÈRE': 'ANTHEM AND PRAYER', 'Mesdames et messieurs, veuillez vous lever pour l\'hymne.': 'Ladies and gentlemen, please rise for the anthem.',
  'GRILLE OUVERTE AU PUBLIC': 'OPEN GRID WALK', 'Ton coéquipier': 'Your teammate', 'Fais le début au propre, je finis le travail.': 'Keep the start clean, I\'ll finish the job.',
  'L\'ÉQUIPAGE AU COMPLET': 'THE FULL CREW', 'Pas de héros au premier tour. La course est longue.': 'No heroes on lap one. It\'s a long race.', 'LE BRIEFING D\'USINE': 'THE FACTORY BRIEFING', 'Trente capteurs au vert. À toi de jouer.': 'Thirty sensors, all green. Over to you.',
  'ON SE CHAMBRE': 'FRIENDLY RIVALS', 'Ton rival': 'Your rival', 'Je te garde une place… juste derrière moi.': 'I\'ll save you a spot… right behind me.', 'LE COIN DES ROUTIERS': 'TRUCKERS\' CORNER', 'Un routier': 'A trucker', 'Fais trembler les vitres, champion !': 'Rattle those windows, champ!',
  'TIRAGE AU SORT': 'THE DRAW', 'Le commissaire': 'The steward', 'Numéro {n} ! Six cents mètres à fond.': 'Number {n}! Six hundred metres flat out.', 'TIRAGE AU SORT ENTRE COPAINS': 'A DRAW AMONG FRIENDS', 'Numéro {n} ! Et le perdant paie sa tournée.': 'Number {n}! And the loser buys a round.',
  'DEVANT LES JUGES': 'IN FRONT OF THE JUDGES', 'Une juge': 'A judge', 'L\'angle, la vitesse, la fumée. On regarde tout.': 'Angle, speed, smoke. We watch it all.', 'JUGES': 'JUDGES',
  'LA PRIÈRE': 'THE PRAYER', 'Le pasteur': 'The chaplain', 'Que chacun rentre entier à la maison ce soir.': 'May everyone get home in one piece tonight.', 'EN FAMILLE': 'FAMILY NIGHT', 'Ton frère': 'Your brother', 'Toute la rue est venue te voir ce soir.': 'The whole street came to see you tonight.',
  'COMME EN 1970': 'LIKE IN 1970', 'Le vieux mécano': 'The old mechanic', 'Trois tours de manivelle et une prière : elle part toujours.': 'Three turns of the crank and a prayer: she always starts.',
  'ON TASSE LA TERRE': 'PACKING THE DIRT', 'L\'homme au tracteur': 'The tractor driver', 'Elle est encore grasse en bas. Roule en haut.': 'It\'s still greasy down low. Run the high line.', 'POUSSÉE PAR LE PICK-UP': 'PUSH START', 'Ton chef': 'Your crew chief', 'Pas de démarreur : le pick-up te pousse, tu embrayes.': 'No starter: the pickup pushes, you drop it in gear.',
  'LES ENFANTS TOUCHENT LA VOITURE': 'KIDS CAN TOUCH THE CAR', 'Un petit garçon': 'A little boy', 'C\'est vrai que tu roules de travers ?': 'Is it true you drive sideways?', 'DERNIER COUP DE CLÉ': 'ONE LAST WRENCH', 'Je l\'ai dessinée dans mon garage. Elle va voler.': 'I designed her in my garage. She\'s going to fly.',
  'LE PUBLIC COMPTE': 'THE CROWD COUNTS DOWN', 'Une seule règle : être le dernier qui roule !': 'Only one rule: be the last one running!', 'LE MAIRE DONNE LE DÉPART': 'THE MAYOR STARTS THE RACE', 'Monsieur le maire': 'The mayor', 'Je déclare ouvertes les hostilités… les festivités !': 'I declare the hostilities… the festivities open!', 'LE STADE COMPTE AVEC TOI': 'THE STADIUM COUNTS WITH YOU', 'L\'animateur': 'The host', 'Plus fort ! Je ne vous entends pas !': 'Louder! I can\'t hear you!'
});

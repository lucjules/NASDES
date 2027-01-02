'use strict';
/* =====================================================================
   15zqa. DISCUSSIONS EN 3D (docs/SCENES.md) : les personnages, la mise en scène, la caméra et le son d'une discussion.
   Le lecteur (15zq-histoire.js) donne une carte à la fois : Scene3D.carte(st, scène, carte, suite). Ici on bâtit le lieu
   (06m-plateau.js, 06n-lieux-kart.js), on place les gens, ils parlent, écoutent, se regardent ; la caméra change de plan à chaque carte.
   Mise en scène d'une carte (facultative) : d = { cam, g, o, v, qui, ev, obj }
     cam : 'large', 'deux', 'epaule' (par-dessus l'épaule), 'gros', 'pilote' (son visage), 'reac:clé', ou un plan du lieu (cams)
     g, o, v, obj : geste, ses réglages, visage et objet tenu de celui qui parle
     qui : { clé: { g, o, v, obj, p: [x, z, orientation], vers: clé ou [x, y, z], cache } } : les autres (h : le pilote)
     ev : ce qui se passe dans le lieu (grille, portes…)
   Sans d, tout est choisi seul. Sans le corps (Perso.load faux), le lecteur garde ses portraits dessinés.
   ===================================================================== */
/* le visage de chacun : la même personne partout ; la tenue suit le lieu (froid, soirée, maison). Le pilote, sa mère, son père et Sam viennent de la carrière (Profils, Toi) */
const HIST_LOOK = {
  odile: { sexe: 'f', age: 61, taille: 1.63, corpulence: 0.12, cheveux: 'chignon', chev: 'gris', visage: { fin: 0.3, pommettes: 0.4, nezLong: 0.2 }, tenue: { type: 'meca', c1: 0x2f5d9b, c2: 0x162c50, c3: 0x24477c, pant: 0x2a5490, sale: 0.35 }, coiffe: [{ type: 'lunettes', solaires: false, c1: 0x2a2a2a }] },
  teo: { sexe: 'h', age: 13, cheveux: 'epais', chev: 'blond', oeil: 1, visage: { fin: 0.3, menton: 0.2, nezPointe: 0.3 }, tenue: { type: 'pilote', c1: 0xc99a12, c2: 0x15171c, c3: 0xf0f2f5, motif: 2, num: 77 }, casque: { type: 'integral', c1: 0xe0ac1c, c2: 0x15171c, c3: 0xf0f2f5, motif: 5 }, ville: { type: 'polo', c1: 0xf0f0ec, pant: 0x24324a } },
  soeur: { sexe: 'f', age: 7, cheveux: 'queue', chev: 'brun', tenue: { type: 'tshirt', c1: 0xe8b03a, motif: 1, pant: 0x4a6a9a } },
  brandt: { sexe: 'h', age: 50, taille: 1.84, corpulence: 0.45, cheveux: 'peigne', chev: 'blond', visage: { carre: 0.4, machoire: 0.4 }, tenue: { type: 'polo', c1: 0x15171c, pant: 0xc8bfa8 } },
  lou: { sexe: 'f', age: 34, taille: 1.68, cheveux: 'long', chev: 'roux', oeil: 2, visage: { fin: 0.2 }, tenue: { type: 'veste', c1: 0x2b6b55, c2: 0xe8e4d8, motif: 1, pant: 0x2a3040 }, coiffe: [{ type: 'lunettes', solaires: false, c1: 0x6a2a1a }] },
  marcel: { sexe: 'h', age: 66, taille: 1.76, corpulence: 0.5, cheveux: 'court', chev: 'blanc', barbe: 0.9, visage: { nezLarge: 0.4, joues: 0.4 }, tenue: { type: 'chemise', c1: 0x8a2b1f, pant: 0x33507a }, coiffe: [{ type: 'casquette', c1: 0x7a1d14, c2: 0x5c140e }] },
  ines: { sexe: 'f', age: 37, taille: 1.72, peau: 'noire', teint: 0xffe8d8, cheveux: 'queue', chev: 'noir', visage: { fin: 0.4, pommettes: 0.3 }, tenue: { type: 'polo', c1: 0x555b66, pant: 0x1c2028 } },
  claire: { sexe: 'f', age: 39, taille: 1.7, cheveux: 'long', chev: 'chatain', oeil: 1, visage: { fin: 0.3, pommettes: 0.2 }, tenue: { type: 'costume', c1: 0x1f2f4f, c2: 0xf0ece4, cravate: false } },
  vic: { sexe: 'h', age: 52, taille: 1.78, corpulence: 0.35, muscle: 0.4, cheveux: 'court', chev: 'chatain', barbe: 0.45, visage: { nezBosse: 0.5, carre: 0.4, oreilles: 0.3 }, tenue: { type: 'pilote', c1: 0x2c6e49, c2: 0xe8e2cc, motif: 5, sale: 0.45, num: 14 } },
  nils: { sexe: 'h', age: 24, taille: 1.85, cheveux: 'peigne', chev: 'blond', oeil: 1, visage: { fin: 0.4, machoire: 0.3, pommettes: 0.3 }, tenue: { type: 'pilote', c1: 0x1b1b1f, c2: 0xd8b45a, c3: 0xf0f2f5, motif: 4, num: 3 } },
  helene: { sexe: 'f', age: 63, taille: 1.72, peau: 'agee', teint: 0xe8c4a4, cheveux: 'chignon', chev: 'blanc', visage: { fin: 0.3, nezLong: 0.3 }, tenue: { type: 'costume', c1: 0x5b1f2a, c2: 0xf0ece4, cravate: false }, coiffe: [{ type: 'lunettes', solaires: false, c1: 0x2a1a1a }] },
  yanis: { sexe: 'h', age: 25, taille: 1.76, peau: 'noir', cheveux: 'afro', chev: 'noir', visage: { fin: 0.3, levres: 0.2 }, tenue: { type: 'pilote', c1: 0x0b6e8a, c2: 0xe9ebee, c3: 0x15171c, motif: 2, num: 21 } },
  solene: { sexe: 'f', age: 57, taille: 1.75, cheveux: 'queue', chev: 'roux', oeil: 2, visage: { fin: 0.4, menton: 0.3, nezPointe: 0.2 }, tenue: { type: 'veste', c1: 0x14213d, c2: 0xe9ebee, motif: 1, pant: 0x1b2130 }, coiffe: [{ type: 'audio' }] },
  gaby: { sexe: 'f', age: 48, taille: 1.66, corpulence: 0.35, cheveux: 'queue', chev: 'chatain', visage: { rond: 0.3, joues: 0.3 }, tenue: { type: 'chemise', c1: 0x8a3b12, pant: 0x3a4458, sale: 0.4 }, coiffe: [{ type: 'casquette', c1: 0x5a2a14, c2: 0xe8dcc0, filet: true }] },
  jade: { sexe: 'f', age: 27, taille: 1.7, muscle: 0.3, cheveux: 'queue', chev: 'noir', visage: { carre: 0.2, pommettes: 0.4 }, tenue: { type: 'pilote', c1: 0x2f5d3a, c2: 0xe8c04a, c3: 0xf0f2f5, motif: 2, sale: 0.5, num: 9 } },
  berenice: { sexe: 'f', age: 58, taille: 1.71, cheveux: 'long', chev: 'gris', visage: { fin: 0.35, pommettes: 0.3 }, tenue: { type: 'veste', c1: 0x1f4d3a, c2: 0xe8e4d8, motif: 1, pant: 0x20262c }, coiffe: [{ type: 'lunettes', solaires: false, c1: 0x20262c }] },
  noa: { sexe: 'h', age: 26, taille: 1.79, cheveux: 'epais', chev: 'brun', visage: { rond: 0.2, bouche: 0.2 }, barbe: 0.25, tenue: { type: 'pilote_ouverte', c1: 0x1f4d3a, c2: 0xe8e4d8, motif: 4 } },
  halden: { sexe: 'h', age: 34, taille: 1.87, muscle: 0.3, cheveux: 'court', chev: 'blond', oeil: 1, visage: { carre: 0.4, machoire: 0.5, nezLong: 0.3 }, tenue: { type: 'pilote', c1: 0x5a1f2b, c2: 0xd8dce2, c3: 0x15171c, motif: 4, num: 1 } },
};
const Scene3D = (() => {
  const V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), { LIEUX } = Plateau, tmp = V(), tm2 = V();
  let S = null, at = '', q = -1, P = {}, X = [], cam = null, plan = null, last = 0, on = false, tour = 0, seq = 0, horloge = null, sonN = null, sonK = '', buee = [], vieux = '';
  const G = () => Game, lieu = (k) => LIEUX[k] || null, reduit = () => !!(G().root && G().root.opt && G().root.opt.motion);
  const niveau = () => { const l = G().lookLevel ? G().lookLevel() : 2; return l >= 2 ? 2 : l >= 1 ? 1 : 0; };
  /* le pilote : celui que le joueur a créé, à l'âge de la carrière, dans la tenue du sport (Profils.joueur) ; en ville : un haut à ses couleurs */
  const sport = (st) => { const c = G().career; return (c && c.cat) || (st && HIST_SEASONS[st.stage] && HIST_SEASONS[st.stage].cat) || 'kart'; };
  function heros(st) { const c = G().career, k = sport(st), f = Profils.joueur(c, k, { casque: false }); f.coiffe = ''; f.acc = (f.acc || []).filter((a) => a !== 'cotes'); return Object.assign(f, { ville: { type: 'tshirt', c1: f.tenue.c1, c2: 0xf0f2f5, pant: 0x33466a } }); }
  /* la mère et le père ressemblent au pilote ; Sam porte les couleurs de l'écurie quand elle est à toi */
  function proche(k, st) { const c = G().career, l = Toi.look(c || {}), h = Profils.joueur(c, sport(st)).tenue; return k === 'fam' ? Toi.mere(l) : k === 'pere' ? Toi.pere(l) : k === 'sam' ? Toi.sam(st && st.own ? h.c1 : 0x3d4048, st && st.own ? h.c2 == null ? 0x20242c : h.c2 : 0xc8443a) : null; }
  /* 'd12' : le pilote n° 12 du plateau, le même visage que sur le podium, dans les couleurs de son écurie */
  function plateau(k, st) { const m = /^d(\d+)$/.exec(k), c = G().career, d = m && c && c.drivers && c.drivers[m[1]]; if (!d) return null; const id = +m[1], p = Meta.livery(Meta.teamOf(id, c)) || []; return Profils.pilote(sport(st), id + 1, { nom: d.name, c1: p[0], c2: p[1], num: d.num }); }
  function fiche(k, st, L, seg) {
    const f = Object.assign({}, k === 'hero' ? heros(st) : proche(k, st) || plateau(k, st) || HIST_LOOK[k] || HIST_LOOK.lou); if (k === 'teo') { const c = G().career; f.age = sport(st) === 'kart' ? clamp((c && c.age) || 13, 12, 15) : Math.max(17, (c && c.age) || 19); } const c1 = f.tenue && f.tenue.c1;
    const net = [].concat(f.coiffe || []).filter((c) => c.type === 'lunettes');
    if (L.soiree) { f.tenue = { type: 'costume', c1: k === 'hero' ? 0x1b2436 : k === 'teo' ? 0x2a2a30 : [0x2a3a4a, 0x4a2438, 0x24302a, 0x1a2030][(c1 || 0) % 4] }; f.coiffe = net; }
    else if (L.froid) { f.tenue = { type: 'veste', c1: c1 || 0x3a5a7a, c2: 0x20242c, motif: 2, gants: 0x22262e, pant: 0x2a303c }; f.coiffe = [{ type: 'bonnet', c1: c1 || 0x8a2a2a, c2: 0xf0f2f5 }].concat(net); }
    else if ((L.assis || L.ville) && f.ville) { f.tenue = f.ville; f.coiffe = net; }
    if (f.sexe === 'f' && k !== 'hero') f.visage = Object.assign({ levres: 0.35, yeux: 0.3, sourcils: -0.4, machoire: -0.45, menton: -0.25 }, f.visage);          // les traits de base sont durs vus de près
    if (L.soiree || L.froid || L.assis || L.ville) f.acc = [];          // la minerve et le protège-côtes restent au circuit
    if (L.assis && k !== 'hero' && k !== 'odile') f.coiffe = net;          // pas de casquette à table
    delete f.ville; return f;
  }

  /* ---------- objets tenus ---------- */
  const OBJ = {
    chrono(K) { K.cyl(0.032, 0.014, 0, 0, 0, [0.8, 0.82, 0.85], Math.PI / 2, 0); K.cyl(0.027, 0.016, 0, 0, 0.001, [0.96, 0.96, 0.93], Math.PI / 2, 0); K.cyl(0.006, 0.014, 0, 0.038, 0, [0.8, 0.82, 0.85]); K.box(0.002, 0.02, 0.002, 0, 0.01, 0.0105, [0.8, 0.1, 0.1]); },
    papier(K) { K.box(0.15, 0.21, 0.002, 0, 0.05, 0, [0.95, 0.94, 0.9]); for (let i = 0; i < 9; i++) K.box(0.11 - (i % 3) * 0.02, 0.004, 0.003, -0.008, 0.12 - i * 0.016, 0, [0.35, 0.36, 0.4]); K.box(0.05, 0.02, 0.003, -0.04, 0.14, 0, [0.16, 0.3, 0.55]); },
    licence(K) { K.rbox(0.1, 0.066, 0.002, 0.004, 0, 0.03, 0, [0.95, 0.95, 0.97]); K.box(0.1, 0.014, 0.004, 0, 0.056, 0, [0.14, 0.3, 0.6]); K.box(0.024, 0.03, 0.004, -0.032, 0.026, 0, [0.6, 0.45, 0.36]); for (let i = 0; i < 3; i++) K.box(0.045, 0.004, 0.004, 0.012, 0.036 - i * 0.01, 0, [0.4, 0.4, 0.45]); },
    tel(K) { K.rbox(0.07, 0.145, 0.008, 0.008, 0, 0.03, 0, [0.06, 0.06, 0.08]); K.box(0.062, 0.13, 0.002, 0, 0.03, 0.0095, [0.35, 0.55, 0.8]); },
    mug(K) { K.cyl(0.04, 0.09, 0, 0.0, 0, [0.85, 0.84, 0.8]); K.cyl(0.035, 0.004, 0, 0.044, 0, [0.25, 0.14, 0.08]); },
    eau(K) { K.cyl(0.032, 0.17, 0, 0.02, 0, [0.62, 0.8, 0.9]); K.cyl(0.012, 0.03, 0, 0.12, 0, [0.2, 0.4, 0.8]); K.cyl(0.0325, 0.05, 0, 0.03, 0, [0.95, 0.95, 0.97]); },
    cle(K) { K.box(0.022, 0.24, 0.008, 0, 0.05, 0, [0.75, 0.77, 0.8]); K.cyl(0.024, 0.01, 0, 0.18, 0, [0.75, 0.77, 0.8], Math.PI / 2, 0); K.cyl(0.022, 0.01, 0, -0.08, 0, [0.75, 0.77, 0.8], Math.PI / 2, 0); },
    micro(K) { K.cyl(0.014, 0.16, 0, 0.0, 0, [0.08, 0.08, 0.09]); K.ball(0.026, 0, 0.1, 0, [0.2, 0.2, 0.22]); },
    carnet(K) { K.rbox(0.11, 0.16, 0.012, 0.003, 0, 0.04, 0, [0.12, 0.2, 0.17]); K.box(0.1, 0.15, 0.004, 0, 0.04, 0.012, [0.94, 0.92, 0.86]); },
    bouchon(K) { K.cyl(0.03, 0.022, 0, 0.02, 0, [0.75, 0.12, 0.1]); K.cyl(0.032, 0.006, 0, 0.012, 0, [0.12, 0.12, 0.14]); },
    coupe(K) { K.cyl(0.05, 0.04, 0, -0.1, 0, [0.2, 0.12, 0.07]); K.cyl(0.012, 0.09, 0, -0.04, 0, [0.86, 0.68, 0.32]); K.cyl(0.035, 0.13, 0, 0.07, 0, [0.86, 0.68, 0.32], 0, 0, 0.07); for (const s of [-1, 1]) K.tube([[s * 0.06, 0.12, 0], [s * 0.11, 0.09, 0], [s * 0.045, 0.03, 0]], 0.006, [0.86, 0.68, 0.32]); },
    tablette(K) { K.rbox(0.25, 0.18, 0.01, 0.01, 0, 0.03, 0, [0.07, 0.07, 0.09]); K.box(0.23, 0.16, 0.002, 0, 0.03, 0.0115, [0.2, 0.42, 0.6]); },
  };
  function objet(k, p) {
    const g = new THREE.Group(); if (k === 'vieux') { const h = Coiffes.casque({ x: 0.078, z: 0.098, cz: 0, y: 0, top: 0.115 }, 1, { type: 'integral', c1: 0xe6d9ba, c2: 0x9a2f22, c3: 0x3a4a3a, motif: 3, leve: 0.2 }); h.rotation.set(-0.3, 0.2, 0); g.add(h); return g; }          // le vieux casque d'Odile
    if (k === 'casque') {          // le casque sous le bras : aux couleurs de celui qui le tient, un peu trop grand pour un enfant
      const c = p.look.tenue || {}, h = Coiffes.casque({ x: 0.078, z: 0.098, cz: 0, y: 0, top: 0.115 }, 1, Object.assign({ type: 'integral', c1: c.c1, c2: c.c2, c3: c.c3, motif: 1, leve: 0.3 }, p.look.casque)); h.rotation.set(-0.3, p === P.hero ? 0.4 : -0.2, 0); g.add(h); return g; }
    if (!OBJ[k]) return null; const T = new Plateau.Tas(); OBJ[k](BoxDecor.kit(T)); const m = T.mesh(S.lac); m.castShadow = true; g.add(m); return g;
  }
  const PRISE = { vieux: ['L', [0.02, 0.11, 0.1], [0, 0, 0]], casque: ['L', [0.02, 0.11, 0.1], [0, 0, 0]], papier: ['R', [0, 0.04, 0.02], [-0.5, 0, 0]], licence: ['R', [0, 0.05, 0.015], [-0.4, 0, 0]], tel: ['R', [0, 0.0, 0.03], [0, Math.PI, 0]], carnet: ['L', [0, 0.03, 0.03], [-0.6, Math.PI, 0]], tablette: ['L', [0, 0.05, 0.02], [-0.6, Math.PI, 0]] };
  function donne(p, k) { if (p.objK === (k || '')) return; if (p.objS) { const h = p.held[p.objS]; p.tient(null, p.objS); if (h) h.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); } p.objK = k || ''; p.objS = ''; if (!k) return; const o = objet(k, p); if (!o) return; const r = PRISE[k] || ['R', [0, 0, 0.0], [0, 0, 0]]; p.objS = r[0]; p.tient(o, r[0], r[1], PRISE[k] ? r[2] : null); }

  /* ---------- les gens ---------- */
  const tete = (p, out) => p.bones.head.getWorldPosition(out || V()).add(tm2.set(0, 0.075 * p.s, 0));
  function pose1(p, k) { const L = lieu(at), m = L[k], z = L.assis && k !== 'c'; p.mk = k; p.root.position.set(m[0], 0, m[1]); p.assis = z; p.siege = k === 'b' ? 0 : 0; tourne(p, [0, L.assis ? -0.1 : 0]); }
  function tourne(p, c) { p.root.rotation.y = Math.atan2(c[0] - p.root.position.x, c[1] - p.root.position.z); p.ry = p.root.rotation.y; }
  function place(st, seg) {
    const L = lieu(at), order = ['a', 'b', 'c'], want = ['hero'].concat(seg.filter((k) => k !== 'hero')); let i = 0;
    for (const k in P) if (!want.includes(k)) { P[k].dispose(); delete P[k]; }
    for (const k of want) { let p = P[k]; const m = k === 'hero' ? 'h' : order[Math.min(2, i++)]; if (!p) { p = P[k] = Perso.make(fiche(k, st, L)); p.key = k; p.lod(q === 2 ? 0 : 1); if (q < 2) p.ombre(false); S.sc.add(p.root); p.g0 = 0; } pose1(p, m); }
    /* debout face à face : chacun regarde celui d'en face, les autres le milieu */
    if (P.hero) { const a = want.map((k) => P[k]).find((p) => p.mk === 'a'); if (a && !L.assis) { tourne(P.hero, [a.root.position.x, a.root.position.z + 0.25]); tourne(a, [P.hero.root.position.x, P.hero.root.position.z + 0.25]); } }
  }
  function figurants() { const n = q === 2 ? 99 : q === 1 ? 2 : 0; for (const f of (S.figurants || []).slice(0, n)) { const p = Perso.make(f[3]); p.lod(2); p.root.position.set(f[0], 0, f[1]); p.root.rotation.y = f[2]; p.geste(f[4] || 'repos', f[5]); p.fade = 1; S.sc.add(p.root); X.push(p); } }

  /* ---------- lieu ---------- */
  function bati(k, st, seg) {
    vide(); at = k; q = niveau(); Perso.fin(q > 0); S = new Plateau.Scene(k, q, G()); lieu(k).build(S); S.finir(); figurants(); place(st, seg); cam = cam || new THREE.PerspectiveCamera(36, 16 / 9, 0.08, 900); S.avance(0.01); ambiance(S.son);
    if (lieu(k).froid && q) for (let i = 0; i < 6; i++) { const h = Plateau.O.halo(S, 0, -9, 0, 0.1, 0xe8eef4, 0); h.material.blending = THREE.NormalBlending; buee.push(h); }
  }
  function vide() { for (const k in P) P[k].dispose(); P = {}; for (const p of X) p.dispose(); X = []; buee = []; if (S) { S.libere(); S = null; } at = ''; plan = null; }

  /* ---------- la caméra : elle reste du même côté (z > 0), pour que gauche et droite ne s'échangent jamais ---------- */
  function cadre(n, sp) {
    const L = lieu(at), h = P.hero, a = tete(sp || h), o = sp === h || !sp ? P[S.face] || P[Object.keys(P).find((k) => k !== 'hero')] : h, b = o && !o.cache ? tete(o) : a.clone().add(V(sp === h ? 1.2 : -1.2, 0, 0)), d = b.clone().sub(a).setY(0); const ec = d.length(); d.normalize(); const sd = V(0, 0, 1), c = S.cams[n];
    if (c) return { p: V(...c.p), l: V(...c.l), f: c.f, k: 0.035 };
    if (n === 'large' || !/^(deux|epaule|gros|moyen)$/.test(n)) {          /* un plan que ce lieu n'a pas : le plan large */ const m = V((L.h[0] + L.a[0]) / 2, 0, (L.h[1] + L.a[1]) / 2); return { p: V(m.x + 0.9, 1.62, m.z + 4.5), l: V(m.x - 0.1, 1.12, m.z - 1.2), f: 40, k: 0.05 }; }
    if (n === 'deux') { const m = a.clone().add(b).multiplyScalar(0.5), t = Math.max(0.9, ec); return { p: V(m.x + 0.35, m.y + 0.05, Math.max(a.z, b.z) + 1.35 + t * 0.72), l: V(m.x, m.y - 0.13, m.z), f: 36, k: 0.04 }; }
    if (n === 'epaule' && o && !o.cache && ec < 2.6) { const p = b.clone().addScaledVector(d, 0.66).addScaledVector(sd, 0.4); p.y = b.y + 0.1 + clamp(a.y - b.y, -0.2, 0.4) * 0.35; return { p, l: a.clone().add(V(0, -0.07 - clamp(a.y - b.y, 0, 0.4) * 0.12, 0)), f: 34, k: 0.03 }; }
    /* gros plan : trois quarts face, jamais dans l'axe du regard */
    const p = a.clone().addScaledVector(d, n === 'gros' ? 0.84 : 1.05).addScaledVector(sd, n === 'gros' ? 0.5 : 0.7); p.y = a.y + 0.02; return { p, l: a.clone().add(V(0, -0.045, 0)), f: n === 'gros' ? 30 : 34, k: 0.045 };
  }
  function filme(n, sp) { plan = cadre(n, sp); plan.t = 0; plan.n = n; }

  /* ---------- une carte ---------- */
  const TALK = ['parle', 'parle', 'hanches', 'parle', 'bras_croises', 'parle'], humeur = (t) => (/!/.test(t) ? { sourire: 0.45, haut: 0.35 } : /\?/.test(t) ? { haut: 0.5, sourire: 0.15 } : /^…|\.\.\.|…$/.test(t) ? { triste: 0.25 } : { sourire: 0.3, haut: 0.18 });
  function bouge(p, g, o) { if (p.assis) { if (/^(marche|assis|bras_croises|hanches|poches|mains_dos|repos|ecoute|parle)$/.test(g)) { p.geste('assis', { d: g === 'parle' ? 0.12 : 0.02, h: 0.46, pieds: 0.3, plus: (s, me) => mainsTable(s, me, g === 'parle' ? 1 : 0) }); return; } const f = Perso.GESTES[g]; p.geste((t, me, x) => { const s = f(t, me, x), a = Perso.GESTES.assis(t, me, { h: 0.46, pieds: 0.3 }); return Object.assign({}, s, { hip: a.hip, hipR: a.hipR, lL: a.lL, lR: a.lR }); }, o || {}); return; } p.geste(g, o); }
  /* assis à table : les avant-bras posés, les mains qui accompagnent la phrase */
  function mainsTable(s, p, k) { const t = p.t, b = k * Math.max(0, Math.sin(t * 2.3)) * 0.12, y = 0.765, z = 0.44; for (const [a, sg] of [['aL', 0], ['aR', 1]]) s[a] = { r: 'r', k: 1, t: [0.13 + sg * 0.02, y + (sg ? b : b * 0.4), z + (sg ? 0.03 : 0)], f: [-0.45, 0.02 + b * 2, 0.9], n: [0, -1, 0], g: k ? 'large' : 'repos', p: [0.9, -0.5, -0.2] }; }
  function joue(st, s, c) {
    const tel = auTel(s, c), d = tel ? Object.assign({ cam: 'pilote' }, c.d, { qui: Object.assign({ h: { g: 'telephone', v: humeur(c.t || '') } }, c.d && c.d.qui) }) : c.d || {}, sp = c.w && !tel ? P[c.w] : null, h = P.hero, t = c.t || ''; tour++; S.face = c.w && c.w !== 'hero' ? c.w : (c.avant && c.avant.w) || S.face;          // l'interlocuteur : la caméra filme ton visage tourné vers lui (avant : vers le premier personnage du lieu, d'où ta nuque en gros plan)
    if (d.ev) for (const e of [].concat(d.ev)) S.joue(e);
    for (const k in P) { const p = P[k], w = (d.qui || {})[k === 'hero' ? 'h' : k] || {}; if (w.p) { p.root.position.set(w.p[0], 0, w.p[1]); if (w.p[2] != null) p.root.rotation.y = w.p[2]; p.assis = false; } if (w.cache != null) { p.cache = !!w.cache; p.root.visible = !p.cache; } p.parle(0);
      if (p === sp && !c.ask) { bouge(p, d.g || (lieu(at).assis ? 'parle' : TALK[(tour + p.id) % TALK.length]), d.o); p.visage(d.v || humeur(t)); donne(p, d.obj != null ? d.obj : w.obj != null ? w.obj : p.objK); p.dit = 1; }
      else { bouge(p, w.g || (p === h && c.ask ? 'ecoute' : p.objK === 'casque' ? 'casque_bras' : ['ecoute', 'repos', 'bras_croises', 'poches'][(p.id + (tour >> 2)) % 4]), w.o); p.visage(w.v || (p === h && c.ask ? { haut: 0.2, sourire: 0.15 } : { sourire: 0.16, haut: 0.1 })); if (w.obj != null) donne(p, w.obj); p.dit = 0; }
      p.but = w.vers || (p === h && c.ask && P[S.face] ? S.face : p === sp ? (d.vers || 'h') : sp ? c.w : p === h ? '' : 'h'); }
    const n = d.cam || (c.bilan ? 'large' : c.ask ? 'pilote' : !sp ? (S.vu ? 'deux' : 'large') : S.dernier === c.w ? 'gros' : S.vu && tour % 3 === 0 ? 'deux' : tour % 2 ? 'epaule' : 'moyen'); S.vu = 1; S.dernier = c.w || '';
    const m = /^reac:(.+)$/.exec(n); filme(m ? 'gros' : n === 'pilote' ? 'moyen' : n, m ? P[m[1] === 'h' ? 'hero' : m[1]] : n === 'pilote' ? h : sp || h); if (!tel && !d.qui && h.auTel) bouge(h, 'repos'); h.auTel = tel; regards(); for (const k in P) if (!P[k].vuU) { P[k].vuU = 1; P[k].fade = 1; P[k].update(0.02); }
    if (!d.cam || /^(epaule|gros|moyen|pilote|deux|reac)/.test(n)) { h.root.updateMatrixWorld(true); filme(plan.n, m ? P[m[1] === 'h' ? 'hero' : m[1]] : n === 'pilote' ? h : sp || h); }
  }
  function regards() { for (const k in P) { const p = P[k], b = p.but; if (Array.isArray(b)) p.regarde(V(...b)); else { const o = b && P[b === 'h' ? 'hero' : b]; p.regarde(o && o !== p && !o.cache ? tete(o, p.oeilV || (p.oeilV = V())) : null); } } }
  /* le texte s'écrit : la bouche bouge ; il est complet : elle s'arrête */
  function parle(v) { for (const k in P) if (P[k].dit) P[k].parle(v ? 1 : 0); }

  /* qui est là : tous ceux qui parlent tant que le lieu ne change pas */
  function troupe(cards, i, k0, s) { const L = [], see = (c) => { if (c.w && c.w !== 'hero' && !L.includes(c.w) && !auTel(s, c)) L.push(c.w); for (const w of (c.d && c.d.avec) || []) if (!L.includes(w)) L.push(w); for (const a of c.ask || []) for (const t of a.then || []) if (!t.at || t.at === k0) see(t); }; for (let j = i; j < cards.length; j++) { const c = cards[j]; if (j > i && ((c.at || cards.at0) !== k0)) break; see(c); } return L.slice(0, 3); }
  /* tel : celui qui parle est au bout du fil ; on voit le pilote, le téléphone à l'oreille */
  const auTel = (s, c) => !!c.w && c.w !== 'hero' && !!((c.d && c.d.tel) || (s && s.tel));
  const lieuDe = (s, c) => Hist.lieu((c.d && c.d.lieu) || c.at || s.at || 'tilleuls');
  /* montre une carte ; pret() : le lieu est là, le texte peut s'écrire. Renvoie faux si la 3D est impossible */
  const FICHIERS = ['lieux', 'gestes'].concat(Paquets.voitures());          // les lieux montrent des voitures de toutes sortes
  function carte(SC, c, pret) {
    if (!Paquets.pret(...FICHIERS)) {          // première discussion : ses fichiers arrivent derrière le fondu (00a-paquets.js) ; sans réseau, les portraits dessinés
      if (SC.sans3d) return false; const n = ++seq, non = () => { SC.sans3d = true; noir(false); pret(false); }; noir(true);
      Promise.race([Paquets.charge(...FICHIERS).then(() => true), new Promise((r) => setTimeout(() => r(false), 12000))]).then((ok) => { if (n === seq && (!ok || !carte(SC, c, pret))) non(); }); return true;
    }
    if (Perso.ok === false && SC.sans3d) return false; const n = ++seq, k = lieuDe(SC.s, c), cards = SC.cards.map((x) => (x === c ? c : x)); if (!lieu(k)) { ferme(); return false; }
    const L = SC.cards.slice(SC.i), seg = []; for (const x of L) { if (lieuDe(SC.s, x) !== k) break; for (const w of troupe([x], 0, k, SC.s)) if (!seg.includes(w)) seg.push(w); } if (!seg.length && SC.s.avec) seg.push(...SC.s.avec); for (const w in P) if (at === k && w !== 'hero' && !seg.includes(w) && seg.length < 3) seg.push(w); seg.length = Math.min(seg.length, 3);
    const go = () => { if (n !== seq) return; try { if (at !== k || !S || q !== niveau()) bati(k, SC.st, seg); else if (seg.some((w) => !P[w])) place(SC.st, seg); joue(SC.st, SC.s, c); } catch (e) { console.warn('discussion 3D', e); SC.sans3d = true; ferme(); pret(false); return; } Perso.images().then(() => { if (n !== seq) return; on = true; document.body.classList.add('sc3'); last = 0; image(); requestAnimationFrame(() => noir(false)); pret(true); }); };
    if (at === k && S && on && q === niveau()) { if (seg.some((w) => !P[w]) || (c.d && c.d.qui && Object.values(c.d.qui).some((w) => w.p))) { noir(true); setTimeout(go, 230); } else go(); return true; }          // quelqu'un arrive ou change de place : un fondu, personne n'apparaît d'un coup
    noir(true); Perso.load().then((ok) => { if (n !== seq) return; if (!ok) { SC.sans3d = true; ferme(); noir(false); pret(false); return; } setTimeout(go, on ? 260 : 30); }); return true;
  }
  function noir(v) { const e = $('hsnoir'); if (e) e.classList.toggle('on', !!v); }
  function ferme() { seq++; on = false; vide(); ambiance(''); document.body.classList.remove('sc3'); noir(false); }

  /* ---------- à chaque image (frame, 16-main.js) : elle passe avant Game.render, que plusieurs menus coupent ---------- */
  function image() {
    if (!on || !S || !G().renderer) return false; const R = G().renderer, now = horloge == null ? performance.now() / 1000 : horloge, dt = last ? clamp(now - last, 0, 0.1) : 0.016; last = now; const calme = reduit();
    S.avance(dt); regards(); for (const k in P) if (!P[k].cache) P[k].update(dt); for (const p of X) p.update(dt);
    if (buee.length) { const L = Object.values(P).filter((p) => !p.cache); buee.forEach((h, i) => { const p = L[i % L.length], u = (S.t * 0.42 + i / buee.length) % 1; tete(p, tmp); tm2.set(Math.sin(p.root.rotation.y), 0, Math.cos(p.root.rotation.y)); h.position.copy(tmp).addScaledVector(tm2, 0.13 + u * 0.3); h.position.y += -0.06 + u * 0.12; h.scale.setScalar(0.06 + u * 0.3); h.material.opacity = 0.3 * Math.sin(Math.PI * u); }); }
    const sz = R.getSize(new THREE.Vector2()), asp = sz.x / Math.max(1, sz.y); if (plan) { plan.t += dt; const u = calme ? 0 : 1 - Math.exp(-plan.t * 0.22), tr = S.t; cam.position.copy(plan.p).lerp(plan.l, plan.k * u); if (!calme) { cam.position.x += Math.sin(tr * 0.61) * 0.006 + Math.sin(tr * 1.7) * 0.0018; cam.position.y += Math.sin(tr * 0.83 + 1) * 0.005 + Math.sin(tr * 2.1) * 0.0014; } cam.lookAt(plan.l); cam.aspect = asp;
      const f = Math.tan(plan.f * Math.PI / 360) * (asp < 1.35 ? Math.min(plan.n === 'deux' ? 2.9 : 2.1, 1.35 / asp) : 1); cam.fov = Math.atan(f) * 360 / Math.PI; const b = document.querySelector('#hscene .hsmain'), hb = b && !b.closest('.bilan') ? Math.min(0.5, b.getBoundingClientRect().height / Math.max(1, innerHeight)) : 0; cam.setViewOffset(sz.x, sz.y, 0, sz.y * hb * 0.42, sz.x, sz.y); cam.updateProjectionMatrix(); }
    const sh = R.shadowMap.enabled, tm = R.toneMapping, ex = R.toneMappingExposure; R.shadowMap.enabled = q === 2; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = S.o.expo || 0.92; R.setRenderTarget(null); R.render(S.sc, cam); R.shadowMap.enabled = sh; R.toneMapping = tm; R.toneMappingExposure = ex; Loader.frame(G()); Music.update(!!G().root.opt.music, 0.22); return true;
  }

  /* ---------- le son du lieu, fabriqué : vent, vagues, voix au loin, moteurs qui passent, horloge ---------- */
  function ambiance(k) {
    if (k === sonK) return; sonK = k; if (sonN) { const n = sonN; sonN = null; n.stop(); } const A = k && Sound.api && Sound.api(); if (!A || !A.ctx || Hist.auto) return; const { ctx } = A, out = ctx.createGain(), t0 = ctx.currentTime, L = []; out.gain.value = 0; out.gain.setTargetAtTime(0.5, t0, 0.6); out.connect(A.fx || A.master);
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < len; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.1; d[i] = b; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[len - 4000 + i] * (1 - i / 4000);
    const bruit = (type, f, Q, g, lfo, am) => { const s = ctx.createBufferSource(), fi = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = buf; s.loop = true; s.loopEnd = 3 - 4000 / ctx.sampleRate; fi.type = type; fi.frequency.value = f; fi.Q.value = Q; v.gain.value = g; s.connect(fi).connect(v).connect(out); s.start(t0, Math.random() * 2); L.push(s); if (lfo) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = lfo; a.gain.value = g * am; o.connect(a).connect(v.gain); o.start(); L.push(o); } };
    const foule = (g) => { for (const [f, l] of [[420, 0.7], [760, 1.1], [1250, 0.53]]) bruit('bandpass', f, 2.4, g, l, 0.55); }, vent = (g) => { bruit('lowpass', 320, 0.7, g, 0.11, 0.6); bruit('bandpass', 720, 1.2, g * 0.35, 0.17, 0.8); };
    const E = { kart: () => { vent(0.12); foule(0.1); }, aube: () => vent(0.12), jardin: () => { vent(0.1); foule(0.12); }, mer: () => { bruit('lowpass', 620, 0.6, 0.42, 0.13, 0.75); bruit('highpass', 1800, 0.5, 0.05, 0.13, 0.9); }, port: () => { vent(0.12); bruit('lowpass', 130, 1, 0.3, 0.07, 0.3); }, foule: () => { foule(0.24); vent(0.06); }, vent: () => vent(0.42), salle: () => foule(0.3), cuisine: () => bruit('lowpass', 150, 1, 0.12, 0.2, 0.2), atelier: () => { bruit('lowpass', 220, 1, 0.22, 0.13, 0.3); foule(0.04); }, ville: () => { bruit('lowpass', 240, 0.8, 0.3, 0.09, 0.5); foule(0.12); } }; (E[k] || E.kart)();
    /* sons courts, au hasard : oiseaux, mouettes, aiguille de l'horloge, un moteur qui passe */
    const note = (f0, f1, du, g, type, quand) => { const o = ctx.createOscillator(), v = ctx.createGain(), t = ctx.currentTime + (quand || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + du); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + Math.min(0.03, du / 3)); v.gain.exponentialRampToValueAtTime(0.0001, t + du); o.connect(v).connect(out); o.start(t); o.stop(t + du + 0.02); };
    const moteur = () => { const o = ctx.createOscillator(), fi = ctx.createBiquadFilter(), v = ctx.createGain(), t = ctx.currentTime, D = 3.4; o.type = 'sawtooth'; o.frequency.setValueAtTime(205, t); o.frequency.linearRampToValueAtTime(228, t + D * 0.46); o.frequency.exponentialRampToValueAtTime(158, t + D * 0.6); o.frequency.linearRampToValueAtTime(150, t + D); fi.type = 'bandpass'; fi.frequency.value = 900; fi.Q.value = 0.8; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.07, t + D * 0.5); v.gain.exponentialRampToValueAtTime(0.0001, t + D); o.connect(fi).connect(v).connect(out); o.start(); o.stop(t + D); };
    let tk = 0; const id = setInterval(() => { tk++; if (!on || document.hidden) return; if (k === 'cuisine') note(1900, 1500, 0.02, 0.05, 'square'); if (/^(kart|aube|jardin)$/.test(k) && Math.random() < 0.22) for (let i = 0; i < 3; i++) note(2600 + Math.random() * 900, 3300 + Math.random() * 700, 0.09, 0.02, 'sine', i * 0.14); if (k === 'mer' && Math.random() < 0.12) for (let i = 0; i < 3; i++) note(1250, 820, 0.26, 0.025, 'triangle', i * 0.32); if (S && S.pass) { const u = (S.t + S.pass.dec + 1.7) % S.pass.T; if (u < 1 && u >= 0 && Math.abs(u - S.pass.d) < 9) { if (!S.pass.o || S.t - S.pass.o > S.pass.T * 0.6) { S.pass.o = S.t; moteur(); } } } }, 1000);
    sonN = { stop() { clearInterval(id); out.gain.setTargetAtTime(0, ctx.currentTime, 0.25); setTimeout(() => { for (const s of L) try { s.stop(); } catch (e) {} out.disconnect(); }, 1400); } };
  }

  /* ---------- petit portrait (radio en course) : le vrai visage, photographié une fois ---------- */
  const PH = {}; function portrait(k, st) {
    const L = {}, f = fiche(k, st, L), id = k + JSON.stringify([f.age, f.tenue && f.tenue.c1]); if (PH[id]) return Promise.resolve(PH[id]);
    return Perso.load().then(async (ok) => { if (!ok || !G().renderer) return ''; const p = Perso.make(k === 'hero' ? Object.assign(f, { coiffe: { type: 'integral', c1: f.tenue.c1, c2: f.tenue.c2, leve: 0.7 } }) : f); p.lod(1); p.pose(Perso.GESTES.repos(1, p, {})); await Perso.images(); const sc = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1, 0.05, 20), l = new THREE.DirectionalLight(0xfff2e0, LUX * 0.9), y = p.G.eye.y, R = G().renderer, N = 192, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), tm = R.toneMapping, ol = R.getRenderTarget(), px = new Uint8Array(N * N * 4), cc = new THREE.Color(), ca = R.getClearAlpha(); R.getClearColor(cc);
      l.position.set(1.5, y + 1.2, 2.5); sc.add(l, new THREE.HemisphereLight(0xdfe8ff, 0x6a6058, LUX * 0.55), p.root); sc.background = new THREE.Color(0x2a3444); c.position.set(0.22, y + 0.02, 1.0); c.lookAt(0, y - 0.05, 0); R.toneMapping = THREE.NoToneMapping; rt.texture.colorSpace = THREE.SRGBColorSpace; R.setRenderTarget(rt); R.render(sc, c); R.readRenderTargetPixels(rt, 0, 0, N, N, px); R.setRenderTarget(ol); R.toneMapping = tm; R.setClearColor(cc, ca); rt.dispose(); p.dispose();
      const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N), g = (v) => { v /= 255; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); }; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = (j * N + i) * 4, b = ((N - 1 - j) * N + i) * 4; for (let n = 0; n < 3; n++) im.data[a + n] = g(px[b + n]); im.data[a + 3] = 255; } x.putImageData(im, 0, 0); return (PH[id] = cv.toDataURL('image/jpeg', 0.85)); });
  }
  return { carte, lieuDe, auTel, objets: ['casque', 'vieux'].concat(Object.keys(OBJ)), parle, ferme, image, filme, portrait, vide, get on() { return on; }, get gens() { return P; }, get scene() { return S; }, get lieu() { return at; }, get cam() { return cam; }, set horloge(v) { horloge = v; }, get plan() { return plan; } };
})();

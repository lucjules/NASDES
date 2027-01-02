'use strict';
/* =====================================================================
   LA GRILLE HABITÉE (docs/GRILLE.md) : lot 11 de la refonte
   Avant : trente voitures seules sur la piste, sans personne, et la même présentation pour les 25 sports. Maintenant :
   - autour de chaque voiture, son équipe : des silhouettes articulées (Fig, 06c-figures.js), à la suite des gens des garages. Près de la caméra, elles prennent le vrai corps et la tenue de leur sport (06l-proches.js). Couvertures, ombrelles, pneus, caméras : un
     dessin par sorte d'objet ;
   - une scène par sport (« cout », la coutume), jouée par quelques vrais personnages : prégrille du kart, hymne, tirage au sort, juges, maire…
     Les fiches sont dans 15zzhb-grilles.js ;
   - au moment de partir, tout le monde court au bord de la piste avec son matériel ; la piste est libre avant les feux ;
   - un bouton « Passer » (Entrée, A) passe la présentation, puis le tour de lancement ou de formation.
   Rien ici ne touche à la simulation ni à ses tirages au sort. En ligne : les mêmes gens, sans rien retarder.
   ===================================================================== */
const Grille = (() => {
  const CAP = 150, NK = 30, ss = smooth01; let B0 = Fig.RANGES.garage[0];          // B0 : première place prise dans la réserve des silhouettes ; juste après les gens des garages, car on dessine toutes les places jusqu'à la dernière
 
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P0 = new THREE.Vector3(), S0 = new THREE.Vector3(), col = new THREE.Color(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let G0 = null, F = null, C = null, P = [], couv = [], mode = '', tp = 0, fait = false, tq = 0, vus = 0;
  const h01 = (a, b) => hash2(a * 7 + 3, b * 13 + 1);

  /* ---------- la piste : un point donné par (s : le long, lat : en travers, + vers l'intérieur) ---------- */
  const fr = {};
  function pt(s, lat, o) { Track.frame(s, fr); o.x = fr.x + fr.lx * lat; o.z = fr.z + fr.lz * lat; o.y = Track.elevAt(s) + Track.heightAt(fr.bank || 0, lat); o.th = fr.th; return o; }
  /* bord où l'on se range : derrière la ligne blanche, devant la protection */
  function bord(s, sg) { const HW = Track.HW, dv = sg > 0 && Barriers.divider ? Barriers.divider(s) : NaN; return sg > 0 ? Math.max(HW + 0.45, Math.min(HW + 2.6, Barriers.inner(s) - 0.6, isFinite(dv) ? dv - 0.75 : 1e9)) : -Math.max(HW + 0.45, Math.min(HW + 2.6, -Barriers.outer(s) - 0.6)); }

  /* ---------- les objets : un dessin par sorte, une couleur par équipe ---------- */
  const { paint, merge, tube, box } = Fig.forme, ALU = [0.62, 0.65, 0.7], NOIR = 0.035;
  const cyl = (r, r2, h, n, x, y, z, k, m, rx, rz) => paint(new THREE.CylinderGeometry(r, r2, h, n).rotateX(rx || 0).rotateZ(rz || 0).translate(x, y, z), typeof k === 'function' ? k : () => [k, m == null ? 2 : m]);
  const GEO = {
    /* couverture chauffante : manchon matelassé, sangle et prise ; axe x, rayon 1, largeur 1 */
    couv: () => { const g = merge([tube([[0.5, 0.55], [0.52, 0.9], [0.47, 1.03], [0.3, 1.075], [0.1, 1.05], [-0.1, 1.05], [-0.3, 1.075], [-0.47, 1.03], [-0.52, 0.9], [-0.5, 0.55]], 22, (x, y, z) => (Math.abs(y) > 0.46 ? [NOIR, 2] : Math.abs(y) < 0.11 ? [0.9, 0] : [0.055, 2])), box(0.2, 0.16, 0.12, 0, 0, 1.08, 0.16)]); return g.rotateZ(Math.PI / 2); },
    /* couverture roulée, portée dans les bras */
    rouleau: () => merge([cyl(0.15, 0.15, 0.52, 12, 0, 0, 0, (x) => (Math.abs(x) < 0.06 ? [0.9, 0] : [0.055, 2]), 0, 0, Math.PI / 2)]),
    parasol: () => { const g = [cyl(0.016, 0.016, 1.5, 6, 0, 0.55, 0, 0.8, 2)], n = 8; for (let i = 0; i < n; i++) { const a = i * TAU / n, b = (i + 1) * TAU / n, R = 1.02, c = new THREE.BufferGeometry(), y = [1.36, 1.27, 1.06], r = [0, 0.55, 1], p = []; for (let j = 0; j < 2; j++) { const A = (k, t) => [Math.sin(t) * R * r[k], y[k], Math.cos(t) * R * r[k]]; p.push(...A(j, a), ...A(j + 1, a), ...A(j + 1, b)); if (j) p.push(...A(j, a), ...A(j + 1, b), ...A(j, b)); } c.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); c.computeVertexNormals(); const k = i & 1 ? [0.92, 2] : [1, 0]; g.push(paint(c, () => k)); const d = c.clone(), q = d.attributes.position.array; for (let t = 0; t < q.length; t += 9) for (let e = 0; e < 3; e++) { const w = q[t + 3 + e]; q[t + 3 + e] = q[t + 6 + e]; q[t + 6 + e] = w; } d.computeVertexNormals(); g.push(paint(d, () => [i & 1 ? 0.55 : 0.6, k[1]])); } return merge(g); },
    pneu: () => Fig.wheelGeo(),
    tablette: () => merge([box(0.2, 0.27, 0.012, 0, 0, 0, 0.05), box(0.176, 0.24, 0.003, 0, 0, 0.0075, [0.55, 0.75, 0.9])]),
    photo: () => merge([box(0.14, 0.1, 0.06, 0, 0, 0, NOIR), cyl(0.034, 0.042, 0.13, 10, 0, 0, 0.09, 0.06, 2, Math.PI / 2), box(0.05, 0.035, 0.04, 0, 0.065, 0, 0.05)]),
    camera: () => merge([box(0.12, 0.17, 0.42, 0, 0, 0, 0.05), cyl(0.05, 0.06, 0.2, 12, 0, 0.01, 0.3, 0.035, 2, Math.PI / 2), box(0.05, 0.05, 0.22, 0, 0.12, 0.02, 0.09), box(0.02, 0.02, 0.01, 0.03, 0.07, 0.212, [0.85, 0.06, 0.06])]),
    micro: () => merge([cyl(0.016, 0.012, 0.17, 7, 0, 0, 0, NOIR), paint(new THREE.SphereGeometry(0.03, 8, 6).translate(0, 0.1, 0), () => [0.12, 2]), box(0.05, 0.05, 0.05, 0, 0.055, 0, 1, 0)]),
    /* chariot : groupe électrogène ou caisse à outils, poignée et quatre roues */
    chariot: () => { const g = [box(0.5, 0.42, 0.74, 0, 0.42, 0, 1, 0), box(0.52, 0.05, 0.76, 0, 0.65, 0, 0.12), box(0.44, 0.012, 0.01, 0, 0.5, 0.375, 0.3), box(0.44, 0.012, 0.01, 0, 0.36, 0.375, 0.3), cyl(0.016, 0.016, 0.62, 6, 0.2, 0.84, -0.42, ALU, 2, -0.35), cyl(0.016, 0.016, 0.62, 6, -0.2, 0.84, -0.42, ALU, 2, -0.35), cyl(0.018, 0.018, 0.44, 6, 0, 1.13, -0.53, NOIR, 2, 0, Math.PI / 2)]; for (const x of [-0.24, 0.24]) for (const z of [-0.26, 0.26]) g.push(cyl(0.1, 0.1, 0.06, 10, x, 0.1, z, 0.03, 2, 0, Math.PI / 2)); return merge(g); },
    /* souffleurs posés sur les pontons d'une monoplace */
    souffleur: () => merge([box(0.3, 0.3, 0.34, 0, 0, 0, 0.09), cyl(0.12, 0.12, 0.03, 14, 0.155, 0, 0, 0.3, 2, 0, Math.PI / 2), box(0.31, 0.06, 0.35, 0, 0.1, 0, 1, 0)]),
    pancarte: () => merge([cyl(0.014, 0.014, 1.1, 6, 0, 0.2, 0, 0.75), box(0.5, 0.36, 0.02, 0, 0.86, 0, 1, 0), box(0.4, 0.05, 0.024, 0, 0.93, 0, 0.95), box(0.3, 0.05, 0.024, 0, 0.82, 0, 0.95)])
  };
  const NB = { couv: NK * 4, rouleau: 16, parasol: NK, pneu: 16, tablette: 24, photo: 10, camera: 6, micro: 4, chariot: NK, souffleur: 8, pancarte: 12 }, K = {};
  function lot(k) {          // le maillage d'une sorte d'objet, fait au premier besoin
    if (K[k]) return K[k]; const im = new THREE.InstancedMesh(GEO[k](), Fig.mat, NB[k]); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.count = 0; for (let i = 0; i < NB[k]; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, col.setRGB(1, 1, 1)); } im.nb = 0; im.name = 'grille ' + k; K[k] = im; G0.scene.add(im); return im;
  }
  const prend = (k) => { const im = lot(k); return im.nb < NB[k] ? im.nb++ : -1; };
  function met(k, i, x, y, z, ry, rx, rz, sx, sy, sz, hex) { if (i < 0) return; const im = K[k]; Q.setFromEuler(E.set(rx || 0, ry || 0, rz || 0)); M.compose(P0.set(x, y, z), Q, S0.set(sx, sy == null ? sx : sy, sz == null ? sx : sz)); im.setMatrixAt(i, M); if (hex != null) im.setColorAt(i, col.setHex(hex)); im.sale = 1; }
  const ote = (k, i) => { if (i >= 0 && K[k]) { K[k].setMatrixAt(i, ZERO); K[k].sale = 1; } };
  function envoie() { for (const k in K) { const im = K[k]; if (im.count !== im.nb) im.count = im.nb; im.visible = im.nb > 0; if (im.sale) { im.sale = 0; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; } } }

  /* ---------- les places autour d'une voiture : a devant (+) ou derrière (−), b vers l'intérieur (+) ou l'extérieur (−) ; va, vb : ce qu'on regarde ---------- */
  const tete = (c) => (c.head ? c.head[2] : 0), roue = (c, av) => { let b = null; for (const w of c.wheels || []) if (w.z * av > 0 && (!b || Math.abs(w.z) > Math.abs(b.z))) b = w; return b ? { a: b.z, l: Math.abs(b.x), r: b.y } : { a: av * c.hl * 0.6, l: c.hw, r: 0.33 }; };
  /* demi-largeur de la carrosserie à hauteur du pilote : on se penche contre la coque d'une monoplace, contre la portière d'une berline */
  const FL = new Map(); function flanc(c) { const k = (c.kind || '') + '|' + (c.mdl || 0), d = FL.get(k); if (d) return d; let x = 0; const a = c.geo && c.geo.attributes.position, z0 = tete(c); if (a) for (let i = 0; i < a.count; i++) { const y = a.getY(i), z = a.getZ(i); if (y > 0.4 && y < 0.75 && Math.abs(z - z0) < 0.3) x = Math.max(x, Math.abs(a.getX(i))); } x = clamp(x || c.hw, 0.35, c.hw); FL.set(k, x); return x; }
  const POSTE = {
    cockpit: (c, sd) => ({ a: tete(c) + 0.12, b: sd * (flanc(c) + 0.4), va: tete(c), vb: 0 }),          // penché sur le pilote
    porte: (c, sd) => ({ a: tete(c) + 0.55, b: sd * (c.hw + 0.62), va: tete(c), vb: 0 }),
    roueAv: (c, sd) => { const w = roue(c, 1); return { a: w.a, b: sd * (w.l + 0.5), va: w.a, vb: 0, w: [w.a, sd * w.l, w.r] }; },
    roueAr: (c, sd) => { const w = roue(c, -1); return { a: w.a, b: sd * (w.l + 0.5), va: w.a, vb: 0, w: [w.a, sd * w.l, w.r] }; },
    nez: (c, sd) => ({ a: c.hl + 0.62, b: sd * 0.45, va: c.hl - 0.3, vb: 0 }),
    devant: (c, sd) => ({ a: c.hl + 1.5, b: sd * 0.9, va: 0, vb: 0 }),
    queue: (c, sd) => ({ a: -c.hl - 0.45, b: sd * 0.12, va: 0, vb: 0 }),
    arriere: (c, sd) => ({ a: -c.hl - 0.85, b: sd * 0.7, va: 0, vb: 0 }),
    large: (c, sd) => ({ a: 0.4, b: sd * (c.hw + 1.45), va: 0, vb: 0 }),
    aile: (c, sd) => ({ a: -c.hl * 0.55, b: sd * (c.hw + 1.1), va: -c.hl * 0.3, vb: 0 }),
    allee: (c, sd) => ({ a: c.hl + 1.6, b: sd * (c.hw + 0.5), va: c.hl + 1.6, vb: sd * 9 }),          // promeneur entre deux voitures
    ligne: (c, sd, k) => ({ a: 1.5 - k * 0.75, b: sd * (c.hw + 0.75), va: 60, vb: sd * (c.hw + 0.75) })          // l'équipe en rang, tournée vers le drapeau
  };

  /* ---------- les poses : o, la figure (06c-figures.js) ; p, la personne ; t, l'heure ---------- */
  const loc = (p, x, y, z) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + c * x + s * z, p.y + y, p.z - s * x + c * z]; };          // x : sa gauche
  const sin = Math.sin, abs = Math.abs;
  const POSE = {
    debout(o, p, t) { o.aL = -0.12; o.aR = -0.06; o.turn = sin(t * 0.4 + p.ph) * 0.5; },
    croises(o, p, t) { o.aL = o.aR = -0.35; o.eL = o.eR = 1.5; o.turn = sin(t * 0.3 + p.ph) * 0.4; },
    hanches(o, p, t) { o.hL = loc(p, 0.21, 1.0, 0.04); o.hR = loc(p, -0.21, 1.0, 0.04); o.turn = sin(t * 0.35 + p.ph) * 0.4; },
    penche(o, p, t) { o.lean = 0.42 + 0.04 * sin(t * 0.8 + p.ph); o.hL = loc(p, 0.16, 0.86, 0.5); o.hR = loc(p, -0.2, 0.86, 0.5); o.look = 0.25; o.lL = 0.12; o.lR = -0.1; },
    genou(o, p, t) { Fig.kneel(o, 1); o.lean = 0.35; const w = sin(t * 3 + p.ph) * 0.04; o.hL = loc(p, 0.18, 0.55 + w, 0.5); o.hR = loc(p, -0.18, 0.5 - w, 0.5); },
    couv(o, p, t) { Fig.kneel(o, 1); o.lean = 0.3; const w = sin(t * 1.1 + p.ph) > 0.6 ? 0.05 * sin(t * 9) : 0, y = p.w ? p.w[2] * 1.75 : 0.6; o.hL = loc(p, 0.16, y + w, 0.36); o.hR = loc(p, -0.16, y - 0.12 - w, 0.33); },
    radio(o, p, t) { o.hL = loc(p, 0.13, 1.63, 0.03); o.aR = -0.1; o.turn = sin(t * 0.5 + p.ph) * 0.3; },
    tablette(o, p, t) { o.hL = loc(p, 0.11, 1.12, 0.34); o.hR = loc(p, -0.06, 1.17 + 0.02 * Math.max(0, sin(t * 5 + p.ph)), 0.32); o.look = 0.42; },
    parle(o, p, t) { const k = 0.5 + 0.5 * sin(t * 1.3 + p.ph), b = sin(t * 4.2 + p.ph) * 0.05; o.hR = loc(p, -0.24, 1.05 + 0.12 * k + b, 0.3 + 0.12 * k); if (sin(t * 0.7 + p.ph) > 0) o.hL = loc(p, 0.24, 1.08 + b, 0.32); else o.aL = -0.1; o.turn = sin(t * 0.9 + p.ph) * 0.15; },
    ecoute(o, p, t) { o.aL = -0.08; o.aR = -0.08; o.look = 0.06 + 0.07 * Math.max(0, sin(t * 0.9 + p.ph)) ** 6 * sin(t * 9); },
    coeur(o, p) { o.hR = loc(p, 0.05, 1.3, 0.19); o.aL = 0; o.look = -0.05; },
    prie(o, p) { o.hL = loc(p, 0.035, 0.98, 0.27); o.hR = loc(p, -0.035, 0.98, 0.27); o.look = 0.5; },
    applaudit(o, p, t) { const k = 0.15 * abs(sin(t * 8.5 + p.ph)); o.hL = loc(p, 0.04 + k, 1.24, 0.38); o.hR = loc(p, -0.04 - k, 1.24, 0.38); },
    acclame(o, p, t) { o.aL = -2.7 + sin(t * 8 + p.ph) * 0.25; o.aR = -2.7 + sin(t * 8 + p.ph + 1) * 0.25; o.eL = o.eR = 0.18; o.y += abs(sin(t * 6 + p.ph)) * 0.1; },
    salue(o, p, t) { o.aR = -2.6 + sin(t * 7 + p.ph) * 0.3; o.eR = 0.3; o.aL = -0.1; },
    pointe(o, p, t) { o.hR = loc(p, -0.14, 1.36 + 0.02 * sin(t * 3), 0.7); o.aL = -0.1; },
    photo(o, p) { o.hL = loc(p, 0.07, 1.57, 0.22); o.hR = loc(p, -0.07, 1.57, 0.22); if (p.ph > 3) { Fig.kneel(o, 1); o.hL[1] -= 0.44; o.hR[1] -= 0.44; } },
    filme(o, p) { o.hR = loc(p, -0.2, 1.55, 0.32); o.hL = loc(p, -0.06, 1.52, 0.4); o.lL = 0.1; o.lR = -0.1; },
    micro(o, p, t) { o.hR = loc(p, -0.03, 1.46, 0.23); o.hL = loc(p, 0.25, 1.1 + 0.05 * sin(t * 3), 0.36); },
    parasol(o, p) { o.hR = loc(p, -0.05, 1.3, 0.3); o.hL = loc(p, 0.03, 1.06, 0.3); },
    porte(o, p) { const w = p.rp < 0.6 ? 0.15 : 0.29, z = p.rp < 0.6 ? 0.3 : 0.36; o.hL = loc(p, w, 1.02, z); o.hR = loc(p, -w, 1.02, z); },
    pancarte(o, p) { o.hR = loc(p, -0.05, 1.12, 0.3); o.hL = loc(p, 0.03, 0.95, 0.3); },
    pousse(o, p, t) { o.lean = 0.55; const w = sin(t * 2.4 + p.ph); o.lL = 0.3 + w * 0.08; o.lR = -0.25 - w * 0.08; const y = p.c ? Math.min(0.95, p.c.kind === 'kart' ? 0.42 : 0.8) : 0.8; o.hL = loc(p, 0.24, y, 0.48); o.hR = loc(p, -0.24, y, 0.48); o.look = -0.3; },
    essuie(o, p, t) { o.lean = 0.3; const w = sin(t * 5 + p.ph) * 0.14; o.hR = loc(p, -0.12 + w, 0.95, 0.56); o.hL = loc(p, 0.18, 0.88, 0.48); }
  };
  /* l'objet d'une personne : [sorte, x à gauche, hauteur, devant, angles, échelle] */
  const TENU = { parasol: ['parasol', -0.03, 1.22, 0.32, 0.16, 0], tablette: ['tablette', 0.03, 1.2, 0.36, -0.75, 0], photo: ['photo', 0, 1.6, 0.27, 0, 0], filme: ['camera', -0.18, 1.66, 0.16, 0, 0], micro: ['micro', -0.03, 1.5, 0.24, -0.35, 0], porte: ['pneu', 0, 1.02, 0.42, 0, 0], pancarte: ['pancarte', -0.02, 1.0, 0.33, 0, 0] };

  /* ---------- qui est là ----------
     une fiche (15zzhb-grilles.js) rend, pour chaque voiture : [poste, côté, pose, tenue (rang dans F.tenues), réglages] */
  const casquette = (h) => (h === 'casquette' || h === 'audio' ? -1 : -2);
  function ajoute(c, i, e) {
    const [poste, sd, pose, tn, o] = e, q = POSTE[poste](c, sd || 1, (o && o.k) || 0); if (P.length >= CAP) return false;
    const s = c.pj.s + q.a + ((o && o.da) || 0), lat = c.pj.lat + q.b + ((o && o.db) || 0), T = F.tenues[(tn || 0) % F.tenues.length], n = P.length;
    if (abs(lat) > Track.HW + 2.2 || !libre(s, lat, c)) return false;
    const p = { n, c, i, s, lat, pose, w: q.w, ph: h01(n, i) * 6.28, x: 0, y: 0, z: 0, yaw: 0, k: 0, obj: null, id: -1, m: T.public ? -1 : 0 };
    pt(s, lat, p); const u = pt(c.pj.s + q.va, c.pj.lat + q.vb, {}); p.yaw = o && o.yaw != null ? p.th + o.yaw : Math.atan2(u.x - p.x, u.z - p.z);
    const R = T.couleurs, b = (c.spo || [-1])[0]; p.suit = R ? R[n % R.length] : T.c1 != null ? T.c1 : c.color; p.acc = T.c2 != null ? T.c2 : c.accent == null ? 0x1b2130 : c.accent; p.pants = T.pant != null ? T.pant : p.suit; p.br = R || T.sobre ? -1 : b; p.helm = casquette(T.coiffe); p.cap = T.cap != null ? T.cap : c.color; p.hab = [Object.assign({ type: T.type }, T.pant != null ? { pant: T.pant } : {}, T.sale ? { sale: T.sale } : {}, T.motif != null ? { motif: T.motif } : {}), T.coiffe || ''];
    const g = o && o.obj ? o.obj : TENU[pose] ? pose : ''; if (g) { p.obj = TENU[g]; p.id = prend(p.obj[0]); if (p.id < 0) p.obj = null; p.rp = Math.max(0.4, roue(c, -1).r / 0.36) * 0.92; if (p.obj === TENU.porte && p.rp < 0.6) p.obj = ['pneu', 0, 1.0, 0.3, 0, 0]; p.hex = o && o.hex != null ? o.hex : R ? R[(n * 3 + 1) % R.length] : c.color; }
    P.push(p); return true;
  }
  /* place libre : ni dans une voiture, ni sur quelqu'un */
  function libre(s, lat, own) {
    for (const c of G0.cars) { if (c.absent || c.gone) continue; const a = Track.wrapDelta(s, c.pj.s), b = lat - c.pj.lat, m = c === own ? 0.12 : 0.3; if (abs(a) < c.hl + m && abs(b) < c.hw + m && !(c === own && abs(b) > Math.min(c.hw - 0.05, flanc(c) + 0.3))) return false; }
    for (const p of P) if (abs(Track.wrapDelta(s, p.s)) < 0.5 && Math.hypot(Track.wrapDelta(s, p.s), lat - p.lat) < 0.5) return false; return true;
  }
  const ranges = (G) => G.cars.filter((c) => !c.absent && !c.gone).sort((a, b) => a.rank - b.rank);
  /* tout le monde en place. Près de toi et en tête, l'équipe complète ; ailleurs, moins de monde ; niveaux légers : une ou deux personnes par voiture */
  function peuple(G) {
    vide(); G0 = G; B0 = G.sceneryLevel() < 1 ? 0 : Fig.RANGES.garage[0] + Garages.people; F = GRILLES[(G.curDisc && G.curDisc.id) || 'stock'] || GRILLES.stock; if (!F) return; C = ctx(G); const L = ranges(G), lv = G.sceneryLevel(), me = G.player, pr = (c) => abs(Track.wrapDelta(c.pj.s, me.pj.s)) + (c === me ? -5 : 0), O = L.slice().sort((a, b) => pr(a) - pr(b));
    const max = lv < 0 ? 1 : lv < 1 ? 1 : lv < 2 ? 2 : lv < 3 ? 3 : 9, cars = lv < 0 ? 10 : lv < 1 ? 16 : 40;
    const V = O.slice(0, cars); V.forEach((c, v) => { const i = L.indexOf(c), plein = c === me || pr(c) < 26 || i < 4, E = F.equipe(c, i, C) || []; let n = 0; const lim = Math.min(max, plein ? 9 : lv < 3 ? 2 : F.loin || 3); for (const e of E) { if (n >= lim || (n && P.length >= CAP - (V.length - v - 1))) break; if (ajoute(c, i, e)) n++; } });          // une place gardée pour chaque voiture suivante : à 36 voitures, les dernières n'avaient personne
    if (F.couv && F.couv(C) && lv >= 1) for (const c of L) for (const av of [1, -1]) for (const sd of [1, -1]) { const w = roue(c, av), id = prend('couv'); if (id < 0) continue; const o = pt(c.pj.s + w.a, c.pj.lat + sd * (w.l - 0.16), {}), q = { id, c, x: o.x, y: o.y + w.r, z: o.z, th: o.th, r: w.r, k: 1, w, sd, av }; couv.push(q); met('couv', id, q.x, q.y, q.z, q.th, 0, 0, 0.44, q.r, q.r, c.color); }
    if (F.objets && lv >= 2) F.objets(C, L, (k, c, a, b, ry, sc, y, hex) => { const id = prend(k); if (id < 0) return; const o = pt(c.pj.s + a, c.pj.lat + b, {}); couv.push({ obj: k, id, c }); met(k, id, o.x, o.y + (y || 0), o.z, o.th + (ry || 0), 0, 0, sc || 1, null, null, hex == null ? c.color : hex); });
    mode = 'plein'; tp = tq = 0; vus = 0; for (const p of P) joue(p, 0, true); Fig.flush(); envoie();
  }
  const FO = {}, GAIT = {};
  function joue(p, dt, tout) {
    const cam = G0.camera.position, d2 = (cam.x - p.x) ** 2 + (cam.z - p.z) ** 2; p.k += dt; if (!tout && !p.va && d2 > 1300 && (vus + p.n) % 6) return;          // loin de la caméra : une image sur six
    const o = FO, t = tq; o.x = p.x; o.y = p.y; o.z = p.z; o.yaw = p.yaw; o.hip = 0.86; o.lean = 0; o.look = 0; o.turn = 0; o.lL = 0.03; o.lR = -0.03; o.kL = o.kR = undefined; o.aL = o.aR = -0.1; o.eL = o.eR = undefined; o.out = 0.1; o.hL = o.hR = null; o.plant = false; o.suit = p.suit; o.acc = p.acc; o.pants = p.pants; o.br = p.br; o.helm = p.helm; o.capCol = p.cap; o.skin = undefined; o.hab = p.hab; o.loin = p.loin; o.fin = p.fin; o.simple = p.simple;
    if (p.va) { const g = Fig.gait(p.va.ph, p.va.v > 2.5 ? 0.8 : 0.5); o.lL = g.lL; o.lR = g.lR; o.aL = g.aL; o.aR = g.aR; o.y += g.bob; o.lean = p.va.v > 2.5 ? 0.16 : 0.04; if (p.va.v > 2.5) o.eL = o.eR = 1.2; if (p.obj || p.rl >= 0) { o.hL = loc(p, 0.2, 1.05, 0.3); o.hR = loc(p, -0.2, 1.05, 0.3); } } else (POSE[p.pose] || POSE.debout)(o, p, t);
    Fig.set(B0 + p.n, o);
    if (p.obj) { const [k, x, y, z, rx] = p.obj, q = loc(p, x, y + (p.pose === 'photo' && p.ph > 3 && !p.va ? -0.44 : 0) + (p.va ? -0.12 : 0), z), pn = k === 'pneu', f = p.va && k === 'parasol' ? 0.16 : 1, e = pn ? p.rp : f; met(k, p.id, q[0], q[1], q[2], p.yaw + (pn ? Math.PI / 2 : 0), p.va && k === 'parasol' ? 1.1 : rx, 0, pn && p.rp < 0.6 ? 0.62 : e, pn ? e : 1, e, pn ? 0xf2c230 : p.hex); }
    if (p.rl >= 0) { const q = loc(p, 0, 1.08, 0.3); met('rouleau', p.rl, q[0], q[1], q[2], p.yaw, 0, 0, 1, null, null, p.c.color); }
  }

  /* ---------- « Grille évacuée ! » : chacun court au bord le plus proche, sans traverser les voitures ---------- */
  function evacue() {
    if (mode !== 'plein') return; mode = 'part'; tp = 0;
    for (const p of P) {
      const c = p.c, sg = p.lat >= c.pj.lat === p.lat >= 0 || abs(p.lat) > Track.HW - 1 ? Math.sign(p.lat) || 1 : Math.sign(c.pj.lat) || 1, a = Track.wrapDelta(p.s, c.pj.s), E = (F.mur ? (sg > 0 ? Barriers.inner(p.s) - 0.7 : Barriers.outer(p.s) + 0.5) : bord(p.s, sg)) - sg * 0.35 * h01(p.n, 5), W = [[p.s, p.lat]];
      if ((c.pj.lat - p.lat) * sg > 0 && abs(a) < c.hl + 0.6) W.push([c.pj.s + (a >= 0 ? 1 : -1) * (c.hl + 0.75), p.lat]);          // il contourne sa voiture par le bout le plus proche
      const l = W[W.length - 1]; W.push([l[0] + (h01(p.n, 9) - 0.5) * 2.4, E]); let d = 0; p.T = W.map(([s, lat], i) => { const o = pt(s, lat, {}); if (i) d += Math.hypot(o.x - p.L.x, o.z - p.L.z); p.L = o; o.d = d; return o; }); p.D = d; p.t0 = p.pose === 'couv' ? 0.4 + 0.25 * h01(p.n, 2) : h01(p.n, 3) * 0.45; p.v = 4.7 + 1.2 * h01(p.n, 4) + Math.max(0, d - 10) * 0.18; p.va = null; p.fini = false;
    }
  }
  function fuite(dt) {
    tp += dt; let reste = false;
    for (const q of couv) if (!q.obj && q.k > 0) { q.k = 1 - ss((tp - 0.05) / 0.4); const u = 1 - q.k, r = q.r * (1 + 0.12 * Math.sin(u * 3.1)); if (q.k <= 0.02) { ote('couv', q.id); q.k = 0; const p = P.find((z) => z.c === q.c && z.pose === 'couv' && z.rl == null); if (p) p.rl = prend('rouleau'); } else { const o = pt(q.c.pj.s + q.w.a, q.c.pj.lat + q.sd * (q.w.l - 0.16 + 0.55 * u), P0); met('couv', q.id, P0.x, P0.y + q.r + 0.16 * u, P0.z, o.th, 0, 0, 0.44 * q.k + 0.1, r * (1 - 0.35 * u), r * (1 - 0.35 * u)); } }
      else if (q.obj && !q.ot && tp > 0.7) { q.ot = 1; ote(q.obj, q.id); }
    for (const p of P) {
      if (p.fini) continue; const u = tp - p.t0; if (u < 0) { reste = true; continue; } const d = Math.min(p.D, u * p.v); let i = 1; while (i < p.T.length - 1 && p.T[i].d < d) i++; const A = p.T[i - 1], B = p.T[i], k = B.d > A.d ? clamp((d - A.d) / (B.d - A.d), 0, 1) : 1;
      p.x = lerp(A.x, B.x, k); p.y = lerp(A.y, B.y, k); p.z = lerp(A.z, B.z, k); if (d < p.D) { reste = true; p.va = p.va || { ph: p.ph, v: p.v }; p.va.ph += dt * p.v * 2.5; const w = Math.atan2(B.x - A.x, B.z - A.z); p.yaw += Math.atan2(sin(w - p.yaw), Math.cos(w - p.yaw)) * Math.min(1, dt * 12); }
      else { p.fini = true; p.va = null; if (F.mur) { p.off = true; Fig.off(B0 + p.n); if (p.obj) ote(p.obj[0], p.id); continue; }          // derby : personne ne reste dans l'arène
         const o = pt(p.c.pj.s, 0, P0); p.yaw = Math.atan2(o.x - p.x, o.z - p.z); p.pose = ['applaudit', 'croises', 'debout', 'hanches'][p.n & 3]; if (p.obj && p.obj[0] === 'parasol') { ote('parasol', p.id); p.obj = null; } if (p.obj && !['photo', 'camera', 'tablette'].includes(p.obj[0])) p.pose = 'porte'; if (p.rl >= 0) p.pose = 'porte'; p.w = null; }
    }
    return reste;
  }
  function vide() { for (const p of P) Fig.off(B0 + p.n); P = []; couv = []; for (const k in K) { const im = K[k]; for (let i = 0; i < im.nb; i++) im.setMatrixAt(i, ZERO); im.nb = 0; im.sale = 1; } if (G0) { Fig.flush(); envoie(); } mode = ''; scene(null); }

  /* ---------- la scène du sport : quelques vrais personnages, un peu de décor, deux ou trois plans ---------- */
  let Z = null, A = [], KIT = null, ts = 0, prets = 0, stage = null, autos = [], shown = false, dernier = 0;
  function ctx(G) { const p = G.player, L = ranges(G); return { G, me: p, lead: L[0] || p, n: L.length, L, sport: (G.curDisc && G.curDisc.id) || 'stock', fin: G.lookLevel() >= 2, riche: G.sceneryLevel() >= 2, wet: (Weather.wet || 0) > 0.25 || (Weather.rain || 0) > 0.05, rain: (Weather.rain || 0) > 0.05, nuit: !!Night.on, pal: { c1: p.color, c2: p.accent, logos: (p.spo || []).filter((k) => k >= 0) }, look: Toi.look(G.career || {}), HW: Track.HW }; }
  /* repère d'une scène : a le long, b en travers (+ : intérieur), autour de l'ancre (ta voiture, ou la pole) */
  const lieu = (a, b, h, o) => { const q = Z.ancre; pt(q.s + a, q.lat + b * q.m, o); o.y += h || 0; return o; };
  function pose3(m, a, b, ry, h) { lieu(a, b, h, v1); m.position.set(v1.x, v1.y, v1.z); m.rotation.set(0, v1.th + (ry || 0) * Z.ancre.m, 0); }
  /* ses fichiers sont chargés (00a-paquets.js ; demandés au départ : finStart, 15zk-finitions.js) */
  const la = (G) => Paquets.pret('grilles', Paquets.arrivee((G.curDisc && G.curDisc.id) || 'stock'));
  /* la fiche de la scène, sans rien créer */
  function veut(G) { if (!la(G)) return false; const f = GRILLES[(G.curDisc && G.curDisc.id) || 'stock']; return !!(f && f.scene && Perso.ok && G.sceneryLevel() >= 0 && ranges(G).length > 1); }
  /* une étape : une voiture vide, le décor ou une personne (30 à 80 ms) ; faux quand tout est prêt */
  function etape(G) {
    if (!Z) {
      if (!stage) { stage = new THREE.Group(); stage.name = 'grille'; G.scene.add(stage); } if (!C || C.G !== G) C = ctx(G); F = GRILLES[C.sport] || GRILLES.stock; Z = F.scene(C); const c = Z.sur === 'pole' ? C.lead : C.me; Z.ancre = Z.sur === 'large' ? { s: C.lead.pj.s, lat: 0, c: C.lead, m: 1 } : { s: c.pj.s, lat: c.pj.lat, c, m: !Z.droit && c.pj.lat > 1 ? -1 : 1 };          // m : la scène se joue du côté de l'allée, jamais contre le mur
      C.anc = Z.ancre; stage.visible = false; Perso.fin(C.fin); A = []; prets = 0; autos = []; return true;
    }
    const L = Z.autos || [], D = Z.decor ? 1 : 0, N = Z.gens.length; let i = prets++; if (i === 0) for (const p of P) if (p.i < 4 || p.c === C.me) Proches.prepare(B0 + p.n, p);          // les tenues des premières lignes, peintes d'avance
    if (i < L.length) { const a = L[i], m = Podium.construit(a.voiture, !!a.vif); if (m) { stage.add(m.group); m.group.rotation.order = 'YXZ'; autos.push(Object.assign({ k: m, a0: a.a, b0: a.b, ry0: a.ry || 0 }, a)); m.group.visible = false; } return true; } i -= L.length;
    if (i < D) { KIT = Fete.kit(C.fin); Z.decor(KIT, C); KIT.done(); stage.add(KIT.g); return true; } i -= D;
    if (i < N) { const q = Z.gens[i]; if (q && (C.riche || !q.plus)) { const p = Perso.make(q.look); p.lod(C.fin && !q.loin ? 1 : 2); p.root.visible = false; stage.add(p.root); A.push(Object.assign({ p, a: 0, b: 0, yaw: 0, i: -1, suite: [[0, 'repos']] }, q)); } return true; }
    return false;
  }
  const pret = () => !!Z && prets >= (Z.autos || []).length + (Z.decor ? 1 : 0) + Z.gens.length;
  function scene(G) { if (G) return; if (shown) montre(false); for (const a of A) { if (a.thing) a.p.tient(null, 'R'); if (a.objK) a.objK.dispose(); a.p.dispose(); } A = []; if (KIT) KIT.dispose(); KIT = null; for (const q of autos) { stage.remove(q.k.group); if (q.k.pil) Pilotes.drop(q.k); if (q.k.wRig) q.k.wRig.mesh.skeleton.dispose(); q.k.group.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); } autos = []; Z = null; C = null; prets = 0; }
  let caches = [];
  function montre(v) {
    shown = v; if (stage) stage.visible = v; { const e = document.getElementById('tvIntro'); if (e) e.classList.toggle('vieux', v && !!Z.vieux && C.fin); } if (v) { ts = 0; for (const a of A) { a.p.root.visible = !(a.des > 0); a.i = -1; } if (KIT) { pose3(KIT.g, 0, 0, 0); KIT.g.scale.x = Z.ancre.m; KIT.g.visible = true; } for (const q of autos) { q.k.group.visible = true; pose3(q.k.group, q.a0, q.b0, q.ry0); if (q.cache !== false) { caches.push(q.voiture); q.voiture.group.visible = false; } } for (const c of (Z.cache || [])) { caches.push(c); c.group.visible = false; } for (const p of P) if (Z.gene && p.c === Z.ancre.c && Z.gene !== 'garde') { p.cache = true; Fig.off(B0 + p.n); if (p.obj) ote(p.obj[0], p.id); } }
    else { for (const c of caches) if (!c.gone && !c.absent) c.group.visible = true; caches = []; for (const p of P) p.cache = false; }
  }
  const KP = { micro: (o) => Fete.thing('micro', C.fin, o), tel: (o) => Fete.thing('tel', C.fin, o), drapeau: (o) => Fete.thing('drapeau', C.fin, o), note: (o) => Fete.thing('note', C.fin, o), fleurs: (o) => Fete.thing('fleurs', C.fin, o) };
  function tiens(a, k, o) { if (a.thing) { a.p.tient(null, 'R'); if (a.thing.parent) a.thing.parent.remove(a.thing); a.thing.userData.K.dispose(); a.thing = null; } a.deux = false; if (!k) return; const g = a.thing = typeof k === 'function' ? k(C) : KP[k](o || {}); if (k === 'tel') a.p.tient(g, 'R', [0, 0.02, 0.01], [0.2, Math.PI, 0]); else if (typeof k === 'function' && !g.userData.main) { a.deux = true; stage.add(g); } else a.p.tient(g, 'R'); }
  function acteur(a, dt) {
    const p = a.p, S = a.suite; if (a.des) p.root.visible = ts >= a.des; while (a.i + 1 < S.length && S[a.i + 1][0] <= ts) {
      const [, g, o0] = S[++a.i], o = Object.assign({ fondu: 0.4 }, o0); if (o.va) { a.w = { t0: ts, d: o.va, a0: a.a, b0: a.b, a1: o.a == null ? a.a : o.a, b1: o.b == null ? a.b : o.b, yaw: o.yaw, g, o }; const L = Math.hypot(a.w.a1 - a.a, a.w.b1 - a.b); a.yaw = o.marche ? a.yaw : Math.atan2(a.w.b1 - a.b, a.w.a1 - a.a); p.geste(o.marche || (L / o.va > 2.4 ? 'court' : 'marche'), { v: L / o.va, fondu: 0.25, y: o.y, z: o.z }); } else { if (o.a != null) a.a = o.a; if (o.b != null) a.b = o.b; if (o.yaw != null) a.yaw = o.yaw; p.geste(g, o); } if (o.h != null) a.h = o.h;
      if ('pris' in o) tiens(a, o.pris, o.objet2); p.visage({ sourire: o.rire == null ? 0.35 : o.rire, triste: o.triste || 0, ouvre: o.crie || 0, haut: o.haut || 0, fronce: o.fronce || 0 }); p.parle(o.dit || 0); if ('vise' in o) a.vise = o.vise;
    }
    if (a.w) { const w = a.w, k = Math.min(1, (ts - w.t0) / w.d); a.a = lerp(w.a0, w.a1, k); a.b = lerp(w.b0, w.b1, k); if (k >= 1) { a.w = null; if (w.yaw != null) a.yaw = w.yaw; if (!w.o.marche || w.o.fin) p.geste(w.o.fin || w.g, w.o); else p.geste('repos'); } }
    lieu(a.a, a.b, a.h || 0, v1); p.root.position.set(v1.x, v1.y, v1.z); const y = v1.th + a.yaw * Z.ancre.m, r = p.root.rotation.y, d = Math.atan2(sin(y - r), Math.cos(y - r)); p.root.rotation.y = a.ne ? r + d * Math.min(1, dt * 7) : y; a.ne = 1;
    if (a.vise) { const q = typeof a.vise === 'string' ? A.find((z) => z.id === a.vise) : null; if (q) { q.p.root.getWorldPosition(v2); v2.y += q.p.H * 0.9; } else if (Array.isArray(a.vise)) { lieu(a.vise[0], a.vise[1], a.vise[2], v2); } p.regarde(q || Array.isArray(a.vise) ? (a.eye || (a.eye = new THREE.Vector3())).copy(v2) : null); } else p.regarde(null);
    p.update(dt); if (a.deux && a.thing) { p.entre(v2); a.thing.position.copy(v2); a.thing.position.y += a.thing.userData.dy || 0; a.thing.rotation.y = p.root.rotation.y; }
  }
  /* appelée par la présentation (15zzh-tele.js) à chaque image du plan « cout » */
  function tourne(G, u, d, cam, fov) {
    let n = 0; while (!pret() && n++ < 40) etape(G); if (!shown) montre(true); const dt = clamp(u - ts, 0, 0.1); ts = u;
    for (const q of autos) if (q.bouge) { const [a, b, ry] = q.bouge(u, q); pose3(q.k.group, a, b, ry); const R = q.k.wRig; if (R) { const x = a - (q.pa == null ? a : q.pa); R.W.forEach((w, i) => { const bo = R.bones[i + 1]; bo.rotation.x = (bo.rotation.x + x / Math.max(0.12, w.w.tr || w.w.y)) % TAU; }); } q.pa = a; }
    if (Z.compte) { const e = document.getElementById('tvCompte'), q = Math.floor((u - Z.compte) / 0.8), x = q >= 0 && q < 3 ? String(3 - q) : ''; if (e && e._t !== x) { e._t = x; e.textContent = x; e.classList.remove('on'); void e.offsetWidth; e.classList.toggle('on', !!x); if (x) { Sound.beep(520, 0.1, 0.12); if (Sfx.cheer) Sfx.cheer(); } } }          // le public compte à rebours
    for (const a of A) acteur(a, dt); if (Z.vie) Z.vie(u, dt, C, KIT);
    const L = Z.cams, k = L.findIndex((q, i) => i === L.length - 1 || u < L[i + 1].t), q = L[Math.max(0, k)], T1 = k + 1 < L.length ? L[k + 1].t : d, w = clamp((u - q.t) / Math.max(0.1, T1 - q.t), 0, 1), D = q.de, E1 = q.a || D, W = q.vers, W1 = q.vers2 || W;
    let oa = 0, ob = 0; if (q.suit) { const s = A.find((z) => z.id === q.suit); if (s) { oa = s.a; ob = s.b; } }
    let ca = oa + lerp(D[0], E1[0], w), cb = ob + lerp(D[1], E1[1], w); const q0 = Z.ancre; for (const c of G.cars) { if (c.absent || c.gone || c === q0.c) continue; const x = Track.wrapDelta(c.pj.s, q0.s), y = (c.pj.lat - q0.lat) * q0.m; if (abs(cb - y) < c.hw + 0.4 && abs(ca - x) < c.hl + 0.45) ca = x > 0 ? x - c.hl - 0.45 : x + c.hl + 0.45; }          // jamais dans la voiture de devant
    lieu(ca, cb, 0, v1); const y0 = v1.y; ecarte(ca, cb, oa + lerp(W[0], W1[0], w), ob + lerp(W[1], W1[1], w)); cam.position.set(v1.x, y0 + lerp(D[2], E1[2], w), v1.z); lieu(oa + lerp(W[0], W1[0], w), ob + lerp(W[1], W1[1], w), 0, v2); cam.up.set(0, 1, 0); cam.lookAt(v2.x, v2.y + lerp(W[2], W1[2], w), v2.z);
    const as = cam.aspect || 1.78, f = q.fov || 42; fov(as < 1.5 ? Math.min(74, Math.atan(Math.tan(f * Math.PI / 360) * 1.6 / as) * 360 / Math.PI) : f);
  }
  /* pendant la scène, une silhouette d'une autre voiture ne passe pas entre la caméra et ceux qu'on filme */
  function ecarte(a, b, va, vb) {
    const q = Z.ancre, L = Math.hypot(va - a, vb - b) || 1, ux = (va - a) / L, uy = (vb - b) / L; for (const p of P) { if (p.c === q.c && Z.gene) continue; const x = Track.wrapDelta(p.s, q.s) - a, y = (p.lat - q.lat) * q.m - b, k = x * ux + y * uy, e = abs(x * uy - y * ux), dans = Math.hypot(x, y) < 1.7 || (Z.gene && k > 0 && k < L * 0.92 && e < 0.45 + k * 0.32); if (dans && !p.cache) { p.cache = 2; Fig.off(B0 + p.n); if (p.obj) ote(p.obj[0], p.id); } else if (!dans && p.cache === 2) p.cache = false; }
  }
  /* la nuit, pendant la présentation : les projecteurs des phares se placent derrière et au-dessus de la caméra, comme une équipe de télé. Leur nombre ne change pas (rien n'est recompilé) */
  function eclaire(spot, pool) {
    const G = Game, I = G.intro, on = BoxQ.on || !!I && I.k !== 'fly' && I.k !== 'wx' && I.k !== 'strat'; if (!on) { if (spot && spot._i0 != null) { spot.intensity = spot._i0; spot._i0 = null; } return; }
    const L = (spot && spot.visible ? [spot] : []).concat(pool), n = Math.min(3, L.length), cam = G.camera; if (!n) return; cam.getWorldDirection(v1); v1.y = 0; v1.normalize(); v2.set(-v1.z, 0, v1.x); if (spot && spot._i0 == null) spot._i0 = spot.intensity;
    L.forEach((s, i) => { const dos = i >= 3, x = [-3.6, 4.2, 0.5, -5, 5, 0][i % 6], a = dos ? 13 : -5; s.intensity = LUX * (dos ? 0.3 : 0.75 / n); s.position.copy(cam.position).addScaledVector(v1, a).addScaledVector(v2, x); s.position.y = cam.position.y + (dos ? 5 : 3.6); s.target.position.copy(cam.position).addScaledVector(v1, 5); s.target.position.y = cam.position.y - 0.5; s.target.updateMatrixWorld(); s.updateMatrixWorld(); });
  }
  /* la carte du plan : le titre de la coutume et une phrase de quelqu'un */
  function carte(G) { if (!Z) etape(G); const q = Z.dit || []; return '<i class="tvwx">' + escH(T(Z.titre)) + '</i>' + (q[1] ? '<span class="tvdit"><em>' + escH(q[0]) + '</em>«\u00a0' + escH(q[1]) + '\u00a0»</span>' : ''); }

  /* ---------- à chaque image (Game.tickSystems, après la caméra) ---------- */
  function tick(G, dt) {
    const R = G.race; bouton(G); if (mode === '' && fait && !(R.redGrid && R.state === 'grid' && R.t < -3)) return;
    if (Replay.on.v || (typeof Flashback !== 'undefined' && Flashback.on)) { if (mode) vide(); return; }
    if (R.state === 'grid' && mode === '' && !G.qualy && la(G) && ranges(G).length > 1 && !(G.special && G.special.id === 'ta')) { fait = true; peuple(G); }
    if (!mode) return; if (R.state === 'menu' || R.state === 'qualy' || R.state === 'finished') { vide(); return; }
    if (!G.paused) { tq += dt; vus++; } const I = G.intro, attend = I || G.avantOpen;
    if (attend && mode === 'plein' && veut(G) && !pret() && I && I.S.some((x) => x[2] === 'cout' && I.t < x[1]) && performance.now() - dernier > 90) { etape(G); dernier = performance.now(); }          // les personnages de la scène, un à la fois, pendant la météo ou le survol
    if (shown && !(I && I.k === 'cout')) { scene(null); C = ctx(G); }
    if (mode === 'plein' && (R.t < 0 ? R.t > -2.6 : !attend || (I && (I.k === 'me' || I.k === 'eng')))) evacue();
    if (G.paused && !I) return; if (mode === 'part' && !fuite(dt)) { mode = 'bord'; tp = 0; }
    if (mode === 'bord') { tp += dt; if (R.state === 'green') { const cam = G.camera.position; let n = 0; for (const p of P) { if (p.off) continue; if (tp > 40 || G.time - R.greenTime > (B0 ? 25 : 4) || G.time - R.greenTime > 5 && (cam.x - p.x) ** 2 + (cam.z - p.z) ** 2 > 2200) { p.off = true; Fig.off(B0 + p.n); if (p.obj) ote(p.obj[0], p.id); if (p.rl >= 0) ote('rouleau', p.rl); } else n++; } if (!n) { vide(); return; } } }
    pres(G); for (const p of P) if (!p.off && !p.cache) joue(p, dt); Fig.flush(); envoie();
  }
  /* les vrais corps, puis les silhouettes détaillées, vont aux plus proches de la caméra, pas aux premiers venus ; les autres restent simples */
  const NV = 11, TRI = []; function pres(G) { const c = G.camera.position; TRI.length = 0; for (const p of P) { if (p.off || p.cache) continue; p.d2 = (c.x - p.x) ** 2 + (c.z - p.z) ** 2; p.loin = p.simple = true; if (p.d2 < 380) TRI.push(p); } TRI.sort((a, b) => a.d2 - b.d2); for (let i = 0; i < TRI.length && i < NV; i++) { TRI[i].loin = false; TRI[i].fin = i < 4; } for (let i = 0, n = G.sceneryLevel() < 3 ? 9 : NV + 5; i < TRI.length && i < n; i++) TRI[i].simple = false; }
  /* nouvelle course (Game.startRace) */
  function arme() { vide(); fait = false; }

  /* ---------- passer le tour de lancement ou de formation ----------
     Le plateau est posé, déjà lancé, juste avant la ligne : drapeau vert deux secondes plus tard. Tour de formation : tout le monde reprend sa place sur la grille */
  const peut = (G) => { const R = G.race; return !!R && R.state === 'green' && (R.rolling || R.formation) && R.flag === 'yellow' && !G.netRun && !G.paused && !G.avantOpen && !G.intro && !(G.overlayOpen && G.overlayOpen()) && !Replay.on.v && !(typeof Duo !== 'undefined' && Duo.on) && !(typeof Flashback !== 'undefined' && Flashback.on); };
  function passe(G) {
    if (!peut(G)) return false; const R = G.race; if (R.formation) { R.cphase = ''; G.endFormation(); ChaseCam.snap(); return true; }
    const L = ranges(G).filter((c) => !c.out), wide = Starts.wide(G), kart = R.single, col = wide ? 3 : 2, gap = kart ? 6 : CFG.race.gridGap, len = Math.ceil(L.length / col) * gap; let v = kart ? Starts.SINGLE_V : CFG.race.paceSpeed;
    for (let s = -60; s > -330 - len; s -= 6) v = Math.min(v, Math.max(13, Math.sqrt(8.5 * Track.cornerRadius(Track.wrap(s), 0)))); const s0 = -(200 + v * 2.1);
    PaceCar.hide(); L.forEach((c, k) => { const row = Math.floor(k / col), s = s0 - row * gap, lat = wide ? (1 - k % 3) * Starts.WIDE_LAT : kart ? (k % 2 ? -1 : 1) * Starts.PAIR_LAT : k % 2 ? -3.4 : 3.2; c.place(s, clamp(lat, -Track.HW + 1.2, Track.HW - 1.2)); c.dist = s; c.prevS = c.pj.s; c.lapIdx = -1; c.vx = Math.sin(c.th) * v; c.vz = Math.cos(c.th) * v; c.stillT = 0; if (c.tt != null && COMP[c.comp]) c.tt = Math.max(c.tt, COMP[c.comp].topt - 14); });
    R.cphase = 'restart'; R.restartT = 0; R.flagT = Math.max(R.flagT, CFG.race.cautionMin); vide(); ChaseCam.snap(); if (typeof Flashback !== 'undefined') Flashback.reset(true); G.updateRanking(); return true;
  }
  let bt = null, btk = '';
  function bouton(G) {
    const on = peut(G) && G.time - G.race.greenTime > 0.4, k = on ? (G.race.formation ? 'f' : 'l') + (document.body.classList.contains('dev-pad') ? 'p' : '') + I18N.lang : ''; if (k === btk) return; btk = k;
    if (!bt) { bt = document.createElement('button'); bt.type = 'button'; bt.id = 'passe'; document.body.appendChild(bt); bt.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); passe(Game); }); }
    bt.classList.toggle('on', on); if (on) bt.innerHTML = (k.includes('p') ? '<i class="pb pb-x">X</i>' : '<kbd>' + T('Entrée') + '</kbd>') + ' ' + T(G.race.formation ? 'Passer le tour de formation' : 'Passer le tour de lancement');
  }
  return { flanc, eclaire, arme, tick, veut, etape, pret, tourne, carte, vide, evacue, passe, peut, peuple, pt, get mode() { return mode; }, get gens() { return P; }, get couv() { return couv; }, get Z() { return Z; }, get acteurs() { return A; }, get stage() { return stage; } };
})();

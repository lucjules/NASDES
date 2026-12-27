'use strict';
/* =====================================================================
   L'ARRIVÉE : la scène jouée après la course (docs/ARRIVEES.md)
   Avant : douze sports partageaient le même podium de Grand Prix, dans une pièce vide, champagne compris, même pour des enfants, et tu
   regardais la fête des autres quand tu finissais 20e. Maintenant :
   - la scène se joue sur le vrai circuit, à la même heure et sous le même ciel : le décor se pose sur la ligne droite de départ ;
   - chaque sport a sa fiche (15zfb-arrivees.js) : lieu, gens, gestes, récompense, caméras ;
   - hors des trois premiers, c'est ta fin de course à toi : ta voiture rentre, ton équipe t'attend, une phrase sur ta course.
   Toujours passable (Entrée, Échap, Espace, bouton A, « Résultats ▸ »).
   Le décor et les gens se préparent par petites étapes : derrière l'écran de chargement, sur la grille, puis juste après l'arrivée.
   ===================================================================== */

/* qui est qui : la fiche d'un pilote de la course, ou d'un proche */
const Gens = (() => {
  const F = new Set('Maya Inès Zoé Lena Aiko Sara Nora Yuna Alba Lou Ida Mila Léa Emma Clara Rosa Odile Anna Julia Eva'.split(' ')), OR = { Aiko: 'asi', Yuna: 'asi', Kenji: 'asi', Ravi: 'mat', Omar: 'noi', Inès: 'mat', Maya: 'noi', Noah: 'noi' };
  const pick = (R, a) => a[(R() * a.length) | 0], VIS = ['rond', 'carre', 'fin', 'joues', 'nezLarge', 'nezLong', 'menton', 'machoire', 'bouche', 'levres', 'yeux', 'sourcils', 'pommettes'];
  function visage(R) { const v = {}; for (const k of VIS) if (R() < 0.5) v[k] = +((R() - 0.5) * 1.1).toFixed(2); return v; }
  /* quelqu'un : graine, puis ce qu'on impose (sexe, age, tenue, coiffe…) */
  function autre(seed, o) {
    const R = mulberry32(seed * 7919 + 13), f = o && o.sexe ? o.sexe === 'f' : R() < 0.45, a = (o && o.age) || 25 + ((R() * 30) | 0), org = (o && o.org) || pick(R, ['', '', '', '', 'mat', 'noi', 'asi']);
    const L = { sexe: f ? 'f' : 'h', age: a, visage: visage(R), corpulence: +((R() - 0.4) * 0.7).toFixed(2), muscle: +(R() * 0.5).toFixed(2), oeil: org ? 0 : (R() * 4) | 0, peau: org === 'noi' ? (f ? 'noire' : 'noir') : org === 'asi' ? (f ? 'asief' : 'asie') : f ? 'claire' : 'clair' };
    if (org === 'mat') L.teint = 0xd9b08c; L.cheveux = org === 'noi' && R() < 0.6 ? 'afro' : f ? pick(R, ['queue', 'chignon', 'long', 'queue']) : pick(R, ['court', 'epais', 'ras', 'peigne', 'court']); L.chev = org ? 'noir' : a > 60 ? 'gris' : pick(R, ['brun', 'chatain', 'blond', 'brun', 'roux', 'chatain']); if (!f && a > 22 && R() < 0.4) L.barbe = +(0.3 + R() * 0.6).toFixed(2);
    const q = Object.assign(L, o); delete q.org; return q;
  }
  const prenom = (c) => String(c.name || '').split(/[ .]/)[0];
  /* le pilote d'une voiture : l'âge et la tenue viennent du sport, les couleurs de sa voiture */
  function pilote(c, st) {
    const L = c.livery || {}, me = c === Game.player, n = prenom(c), seed = me ? 424 : (c.id || 0) * 31 + (c.num || 0) + n.length * 7, R = mulberry32(seed), suit = L.suit >= 0 ? L.suit : c.color, a = st.age || [22, 38], ex = me && Game.career && Game.career.driver && Game.career.driver.look;
    const o = { age: Math.round(a[0] + R() * (a[1] - a[0])), org: OR[n] || '', sexe: F.has(n) ? 'f' : 'h' }; if (me) o.age = a[0]; if (st.vieux && R() < 0.4) o.age = 58 + ((R() * 12) | 0);
    const T = Object.assign({ type: 'pilote', c1: suit, c2: c.accent, c3: 0xf0f2f5, motif: (seed * 3) % 6, logos: (c.spo || []).filter((k) => k >= 0), num: c.num }, typeof st.tenue === 'function' ? st.tenue(c, R) : st.tenue); if (!T.logos.length) T.logos = null; if (T.gants === 'oui') T.gants = L.glv >= 0 ? L.glv : c.accent;
    o.tenue = T; if (st.coiffe) { const k = typeof st.coiffe === 'function' ? st.coiffe(c, R) : st.coiffe; if (k) o.coiffe = Object.assign({ c1: L.hc1 >= 0 ? L.hc1 : c.accent, c2: L.hc2 >= 0 ? L.hc2 : c.color, logo: (c.spo || [0])[0] }, k); } if (st.fiche) Object.assign(o, st.fiche(c, R)); return Object.assign(autre(seed, o), ex || {});
  }
  return { autre, pilote, prenom, femme: (n) => F.has(n) };
})();

const Podium = (() => {
  const R = Math.random, ease = (k) => k * k * (3 - 2 * k), V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), v1 = V(), v2 = V(), v3 = V();
  let on = false, t = 0, G0 = null, D = null, C = null, key = '', K = null, KR = null, step = 0, spec = null, style = '', cam0 = null, sh0 = null, shot = -1, hid = [];
  const stage = new THREE.Group(), prepMs = []; stage.name = 'arrivee'; stage.matrixAutoUpdate = true;
  let gens = [], drv = [], A = [], props = [], cars = [], says = [], sayI = -1; const parked = new Map();

  /* ---------- particules : confettis et gouttes (éclairés), étincelles et feux (lumineux), fumée ---------- */
  const N1 = 700, N2 = 420, N3 = 110, CCOL = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V(), _s = V(1, 1, 1);
  const pool = (n) => ({ n, i: 0, L: Array.from({ length: n }, () => ({ life: 0 })), m: null }), POOL = { sol: pool(N1), feu: pool(N2), fum: pool(N3) };
  function softTex() { return Fete.canvas(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.5, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }); }
  function particles() {
    if (POOL.sol.m) return; const g = () => new THREE.PlaneGeometry(1, 1), mk = (P, m) => { const k = P.m = new THREE.InstancedMesh(g(), m, P.n); k.frustumCulled = false; k.count = 0; for (let i = 0; i < P.n; i++) k.setColorAt(i, CCOL.setHex(0xffffff)); stage.add(k); return k; };
    mk(POOL.sol, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })); mk(POOL.feu, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false })); mk(POOL.fum, new THREE.MeshLambertMaterial({ map: softTex(), transparent: true, depthWrite: false, opacity: 0.5 })).renderOrder = 3;
  }
  function spawn(P, o) { const q = P.L[P.i]; P.i = (P.i + 1) % P.n; q.t = 0; Object.assign(q, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 9, w: 0.06, h: 0.6, life: 1, r: R() * 6, rw: 2 + R() * 5, ph: R() * 6, flot: 0, gr: 0, c: 0xffffff }, o); q.max = q.life; }
  const FXK = {
    confettis(n, cols, o) { o = o || {}; for (let i = 0; i < n; i++) spawn(POOL.sol, { x: (o.x || 0) + (R() - 0.5) * (o.l || 9), y: (o.y || 5) + R() * (o.h || 4), z: (o.z || 0) + (R() - 0.5) * (o.p || 6), vy: -(1 + R() * 0.9), g: 0, flot: 1, life: 8, w: o.w || 0.055, c: cols[(R() * cols.length) | 0] }); },
    /* canon à confettis : du sol vers le haut, puis ils retombent */
    canon(x, z, n, cols, dir) { for (let i = 0; i < n; i++) spawn(POOL.sol, { x, y: 0.9, z, vx: (dir || 0) * (1.5 + R() * 2.4) + (R() - 0.5) * 2, vy: 6 + R() * 4.5, vz: (R() - 0.5) * 2.4, g: 9, flot: 2, life: 7, w: 0.055, c: cols[(R() * cols.length) | 0] }); },
    jet(p, d, n, col) { for (let i = 0; i < n; i++) { const v = 2.6 + R() * 2.6; spawn(POOL.sol, { x: p.x, y: p.y, z: p.z, vx: d.x * v + (R() - 0.5) * 0.7, vy: d.y * v + (R() - 0.5) * 0.7, vz: d.z * v + (R() - 0.5) * 0.7, g: 8, life: 0.9, w: 0.016 + R() * 0.022, h: 1.2, c: col[(R() * col.length) | 0], gr: -0.6 }); } },
    etincelles(x, y, z, n) { for (let i = 0; i < n; i++) spawn(POOL.feu, { x, y, z, vx: (R() - 0.5) * 5, vy: 2 + R() * 5, vz: (R() - 0.5) * 5, g: 11, life: 0.5 + R() * 0.5, w: 0.028, h: 1, c: [0xffb020, 0xffe066, 0xff7a1a][(R() * 3) | 0], gr: -0.9 }); },
    /* fontaine de feu froid, au bord d'une scène */
    gerbe(x, z, n, col) { for (let i = 0; i < n; i++) spawn(POOL.feu, { x, y: 0.15, z, vx: (R() - 0.5) * 0.9, vy: 5 + R() * 2.5, vz: (R() - 0.5) * 0.9, g: 9, life: 0.6 + R() * 0.4, w: 0.03, h: 2, c: col || (R() < 0.5 ? 0xfff2c0 : 0xffc040), gr: -0.7 }); },
    bouquet(x, y, z, col, r) { const n = 60; for (let i = 0; i < n; i++) { const a = R() * TAU, b = Math.acos(2 * R() - 1), v = (r || 9) * (0.85 + R() * 0.25); spawn(POOL.feu, { x, y, z, vx: Math.sin(b) * Math.cos(a) * v, vy: Math.cos(b) * v, vz: Math.sin(b) * Math.sin(a) * v, g: 3, life: 1.4 + R() * 0.6, w: 0.26, h: 1, c: R() < 0.2 ? 0xffffff : col, gr: -0.7, frein: 1.1 }); } if (Sound.live && Sound.live()) Sound.thud(3); },
    fumee(x, y, z, o) { o = o || {}; spawn(POOL.fum, { x: x + (R() - 0.5) * 0.3, y, z: z + (R() - 0.5) * 0.3, vx: (o.vx || 0) + (R() - 0.5) * 0.7, vy: o.vy == null ? 0.7 + R() * 0.5 : o.vy, vz: (o.vz || 0) + (R() - 0.5) * 0.7, g: 0, life: o.life || 1.8, w: o.w || 0.6, h: 1, gr: o.gr == null ? 1.6 : o.gr, c: o.c == null ? 0xd2d2d2 : o.c }); }
  };
  function partsStep(dt) {
    const qc = _q.clone().copy(stage.quaternion).invert().multiply(G0.camera.quaternion);
    for (const k in POOL) {
      const P = POOL[k]; if (!P.m) continue; let n = 0; for (const p of P.L) {
        if (p.life <= 0) continue; p.life -= dt; p.t += dt; if (p.life <= 0) continue;
        if (p.flot === 2 && p.vy < 0) { p.flot = 1; p.g = 0; p.vy = -(1 + R() * 0.8); p.vx *= 0.4; p.vz *= 0.4; } p.vy -= p.g * dt; if (p.frein) { const f = Math.exp(-dt * p.frein); p.vx *= f; p.vy *= f; p.vz *= f; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.rw * dt; if (p.y < 0.02 && k !== 'fum') { if (p.flot) { p.y = 0.02; p.vx = p.vz = p.vy = 0; p.g = 0; p.rw = 0; } else { p.life = 0; continue; } }
        const u = 1 - p.life / p.max, w = Math.max(0.05, 1 + p.gr * u) * p.w; if (k === 'fum') { _p.set(p.x, p.y, p.z); const f = Math.min(1, p.life / p.max * 2.5) * Math.min(1, u * 8 + 0.2); _s.set(w * f, w * f, 1); _m.compose(_p, qc, _s); } else { _p.set(p.x + (p.flot === 1 && p.vy ? Math.sin(p.t * 2.2 + p.ph) * 0.18 : 0), p.y, p.z); if (p.flot && !p.vy) _e.set(-Math.PI / 2, 0, p.r); else _e.set(p.r, p.r * 0.7, p.r * 0.3); _q.setFromEuler(_e); _s.set(w, w * p.h, 1); _m.compose(_p, _q, _s); }
        P.m.setMatrixAt(n, _m); P.m.setColorAt(n, CCOL.setHex(p.c)); n++;
      } P.m.count = n; P.m.visible = n > 0; P.m.instanceMatrix.needsUpdate = true; if (P.m.instanceColor) P.m.instanceColor.needsUpdate = true;
    }
  }

  /* ---------- vieux navigateur : le vrai corps n'a pas pu se charger, les anciennes figures jouent les mêmes gestes, en plus simple ---------- */
  let figs = null; const FO = {};
  function pantin(L) {
    if (!figs) { figs = Fig.pool(20, true, true); figs.add(stage); figs.used = 0; } if (figs.used >= 20) return null; const i = figs.used++, root = new THREE.Group(), hA = V(), hB = V(), T = L.tenue || {}; let g = 'repos', tt = i * 1.7, held = null;
    const s = Math.min(1, Perso.tailleOf(L.age || 28, L.sexe === 'f' ? 1 : 0) / 1.76);
    return { root, H: 1.76 * s, simple: true, geste(n, o) { g = typeof n === 'function' ? 'leve' : n; void o; return this; }, visage() { return this; }, regarde() { return this; }, parle() { return this; }, lod() {}, tient(o) { if (held) root.remove(held); held = o; if (o) root.add(o); return this; }, entre(v) { return v.copy(hA).add(hB).multiplyScalar(0.5); },
      update(dt) { tt += dt; const w = Math.sin(tt * 7), up = /leve|acclame|saute|poing|salue|victoire/.test(g), cl = /applaudit|embrasse|tient|secoue|arrose|parle|telephone|boit|montre/.test(g), sit = /assis/.test(g); const a = up ? -2.7 : cl ? -1.15 : -0.12; Object.assign(FO, { x: root.position.x, y: root.position.y + (/saute|acclame/.test(g) ? Math.max(0, w) * 0.1 : 0) - (1 - s) * 0.2, z: root.position.z, yaw: root.rotation.y, hip: 0.86 * s, lean: 0, look: 0, lL: sit ? -1.4 : 0.03, lR: sit ? -1.4 : -0.03, kL: undefined, kR: undefined, aL: g === 'salue' ? -0.12 : a + (up ? w * 0.08 : 0), aR: a, eL: cl ? 1 : 0.2, eR: cl ? 1 : 0.2, out: g === 'applaudit' ? 0.16 + 0.3 * Math.abs(w) : 0.1, turn: 0, suit: T.c1 == null ? 0x44506a : T.c1, pants: T.pant == null ? T.c1 == null ? 0x2a3040 : T.c1 : T.pant, acc: T.c2 == null ? 0xf0f2f5 : T.c2, br: -1, helm: -1, capCol: (L.coiffe && L.coiffe.c1) || 0x2a3040, skin: Fig.SKIN[i % Fig.SKIN.length] });
        figs.set(i, FO); figs.hand(i, 0, hA); figs.hand(i, 1, hB); if (held) held.position.copy(root.worldToLocal(stage.localToWorld(v3.copy(hB)))); stage.localToWorld(hA); stage.localToWorld(hB); return this; }, dispose() { figs.off(i); } };
  }
  const person = (L) => { const p = Perso.ok ? Perso.make(L) : pantin(L); if (p) p.root.visible = false; return p; };

  /* ---------- la place sur la piste ---------- */
  const fr = {};
  function site(G) {
    const s = D.s == null ? 17 : D.s, sg = D.dos ? -1 : 1; Track.frame(s, fr); const y = (Track.elevAt ? Track.elevAt(s) : 0) + Track.heightAt(fr.bank || 0, D.lat || 0), sx = Math.sign(Math.cos(fr.th) * fr.lx - Math.sin(fr.th) * fr.lz) || 1;          // x local → vers l'intérieur (lat > 0) ou non
    stage.position.set(fr.x + fr.lx * (D.lat || 0), y, fr.z + fr.lz * (D.lat || 0)); stage.rotation.set(0, fr.th + (sg < 0 ? Math.PI : 0), 0); stage.updateMatrixWorld(true);
    const inn = Barriers.inner ? Barriers.inner(s) : Track.HW + 3, out = Barriers.outer ? Barriers.outer(s) : -Track.HW - 3; C.demi = Math.max(3.4, Math.min(Math.abs(inn), Math.abs(out)) - 0.6); C.cote = sx * sg; C.nuit = !!Night.on; C.pluie = (Weather.rain || 0) > 0.05; C.mouille = (Weather.wet || 0) > 0.25; C.HW = Track.HW; C.lieu = T((Track.def && Track.def.name) || '');
  }
  const gy = {};
  /* hauteur du sol sous un point de la scène (la piste peut monter un peu) */
  function sol(x, z) { v3.set(x, 0, z); stage.localToWorld(v3); Track.project(v3.x, v3.z, gy, D.s == null ? 17 : D.s); return (Track.elevAt ? Track.elevAt(gy.s) : 0) + Track.heightAt(gy.bank || 0, gy.lat) - stage.position.y; }

  /* ---------- les rôles : chacun suit sa suite de gestes [quand, geste, réglages] ----------
     réglages : tout ce qu'accepte le geste, et : pris (objet tenu : 'prix', 'bout', ou une chose de Fete.thing), rire (0 à 1), triste, dit (il parle),
     x, y, z, yaw (place), va (il y marche, en tant de secondes), sur (assis sur les épaules de quelqu'un), vise ('moi', [x, y, z] ou null) */
  const SUR = (t, p, o) => { const s = Perso.GESTES.assis(t, p, { h: 0.46, pieds: 0.2 }), l = Perso.GESTES[o.bras || 'leve'](t, p, o); s.aL = l.aL; s.aR = l.aR; s.hd = l.hd || s.hd; s.sp = [-0.05, 0, Math.sin(t * 3) * 0.05]; s.lL = { t: [0.1, 0.02, 0.22], yaw: 0, kx: 0.2 }; s.lR = { t: [0.1, 0.02, 0.22], yaw: 0, kx: 0.2 }; return s; };
  function actor(p, o) { const a = Object.assign({ p, x: 0, y: null, z: 0, yaw: 0, i: 0, suite: [[0, 'repos']], prix: null, bout: null, hold: '' }, o); a.k = -1; p.root.visible = true; a.w = null; p.t = R() * 20; put(a); return a; }
  const put = (a) => { a.p.root.position.set(a.x, a.y == null ? sol(a.x, a.z) : a.y, a.z); a.p.root.rotation.y = a.yaw; };
  function hold(a, w, side) {          // change ce que tient la main
    if (a.thing) { a.p.tient(null, a.side); a.thing = null; } if (a.prix) a.prix.visible = !!a.prixAu; a.hold = w || ''; if (!w) return;
    if (w === 'prix') { if (a.prix) a.prix.visible = true; return; } let o = null; if (w === 'bout') { if (!a.bout) { a.bout = Fete.bottle(D.bout || 'champ', C.fin); props.push(a.bout); } o = a.bout; } else { const id = 'o_' + w; if (!a[id]) { a[id] = Fete.thing(w, C.fin, { col: a.col, txt: a.note }); props.push(a[id]); } o = a[id]; }
    a.side = side || 'R'; a.thing = o; if (w === 'tel') a.p.tient(o, a.side, [0, 0.02, 0.01], [0.2, Math.PI, 0]); else a.p.tient(o, a.side);
  }
  function play(a, dt) {
    const S = a.suite, p = a.p; while (a.k + 1 < S.length && S[a.k + 1][0] <= t) {
      const [, g, o0] = S[++a.k], o = Object.assign({ fondu: 0.4 }, o0); if (o.x != null || o.z != null) { if (o.va) { a.w = { t0: t, d: o.va, x0: a.x, z0: a.z, y0: a.y, x1: o.x == null ? a.x : o.x, z1: o.z == null ? a.z : o.z, y1: o.y, yaw: o.yaw, g, o }; const L = Math.hypot(a.w.x1 - a.x, a.w.z1 - a.z); a.yaw = Math.atan2(a.w.x1 - a.x, a.w.z1 - a.z); p.geste(L / o.va > 2.4 ? 'court' : 'marche', { v: L / o.va, fondu: 0.25 }); } else { if (o.x != null) a.x = o.x; if (o.z != null) a.z = o.z; a.y = o.y == null ? null : o.y; } } else if (o.y !== undefined && o.va == null && 'y' in o && g !== 'ramasse' && !o.garde) { /* y : réglage du geste */ }
      if (o.yaw != null && !o.va) a.yaw = o.yaw; a.sur = o.sur || null; if (!o.va) p.geste(a.sur ? SUR : g, o); if ('pris' in o) hold(a, o.pris, o.main); p.visage({ sourire: o.rire == null ? 0.45 : o.rire, triste: o.triste || 0, ouvre: o.crie || 0, haut: o.haut || 0, fronce: o.fronce || 0 }); p.parle(o.dit || 0); if ('vise' in o) a.vise = o.vise; if (o.jet != null) a.jet = o.jet; else a.jet = 0; if (o.fait) o.fait(a);
    }
    if (a.w) { const w = a.w, k = Math.min(1, (t - w.t0) / w.d); a.x = w.x0 + (w.x1 - w.x0) * k; a.z = w.z0 + (w.z1 - w.z0) * k; if (w.y1 != null) a.y = (w.y0 == null ? 0 : w.y0) + (w.y1 - (w.y0 == null ? 0 : w.y0)) * ease(k); else if (w.y0 != null) a.y = null; if (k >= 1) { a.w = null; if (w.yaw != null) a.yaw = w.yaw; p.geste(w.g, w.o); } }
    if (a.sur) { const b = A.find((q) => q.id === a.sur); if (b) { b.p.root.updateMatrixWorld(true); a.x = b.x; a.z = b.z; a.yaw = b.yaw; a.y = (b.y == null ? sol(b.x, b.z) : b.y) + (b.p.simple ? 1.4 : b.p.J.armL.y + 0.05) - 0.44; const q = Math.sin(a.yaw), c = Math.cos(a.yaw); a.x -= q * 0.06; a.z -= c * 0.06; } }
    /* le regard : vers ton pilote, ou un point */
    if (a.vise === 'moi' && C.moi && C.moi !== a) { C.moi.p.root.getWorldPosition(v1); v1.y += C.moi.p.H * 0.9; p.regarde(a.eye ? a.eye.copy(v1) : (a.eye = v1.clone())); } else if (Array.isArray(a.vise)) p.regarde(stage.localToWorld(a.eye || (a.eye = V())).copy(stage.localToWorld(v1.set(...a.vise)))); else p.regarde(null);
    const r = p.root.rotation.y, dy = Math.atan2(Math.sin(a.yaw - r), Math.cos(a.yaw - r)); put(a); p.root.rotation.y = r + dy * Math.min(1, dt * 7); p.update(dt);
    if (a.prix) {          // la récompense : dans les mains, ou à ses pieds
      const u = a.prix.userData; if (a.hold === 'prix') { p.entre(v1); stage.worldToLocal(v1); a.prix.position.copy(v1); a.prix.position.y -= u.h; a.prix.rotation.y = p.root.rotation.y; a.prix.visible = true; } else if (a.prixAu) { a.prix.position.set(...a.prixAu); a.prix.visible = true; } else a.prix.visible = false;
    }
    if (a.jet && a.thing && R() < dt * 60) { a.thing.updateWorldMatrix(true, false); v1.set(0, a.thing.userData.top || 0.1, 0).applyMatrix4(a.thing.matrixWorld); v2.set(0, (a.thing.userData.top || 0.1) + 1, 0).applyMatrix4(a.thing.matrixWorld).sub(v1).normalize(); stage.worldToLocal(v1); v2.applyQuaternion(_q.copy(stage.quaternion).invert()); v2.y = Math.max(v2.y, 0.35); FXK.jet(v1, v2.normalize(), 5, D.gouttes || [0xfff6d5, 0xffe9a8, 0xffffff]); }
  }

  /* ---------- les voitures garées, sans pilote (une par étape : 20 à 60 ms), ou une copie de la voiture de course, pilote au volant ---------- */
  function carCopy(c) { const m = c.group.clone(true); m.visible = true; m.traverse((o) => { if (o.isLight) o.visible = false; else if (o.isSkinnedMesh) o.visible = false; else if (o.isMesh && o.geometry === c.geo) o.visible = true; }); return m; }          // une copie à squelette resterait sur la piste : on remet la carrosserie simple
  function park(c) {
    if (parked.has(c)) return; let g = null; const lv = CarLOD.lv, lg = HEAD_LOG;
    try { CarLOD.park = { off: -1 }; const k = new Car({ num: c.num, color: c.color, accent: c.accent }); k.idx = c.idx; k.tm = c.tm; k.comp = c.comp; k.spoFix = c.spo; rebuildCar(k, c.kind, Object.assign({}, c.livery, { mdl: c.mdl })); if (k.brakeMesh) k.brakeMesh.visible = false; k.bodyMesh.material = c.bodyMesh.material; g = k.group; g.traverse((o) => { if (o.isLight) o.visible = false; if (o.isMesh) o.castShadow = o === k.bodyMesh; }); k.bodyMesh.receiveShadow = true; g.userData.neuf = true; } catch (e) { console.warn(e); } finally { CarLOD.park = null; CarLOD.lv = lv; HEAD_LOG = lg; }
    parked.set(c, g);
  }
  const boxOf = (c) => { const g = c.bodyMesh.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox; };
  function addCar(o) {
    const c = o.car; if (!c || !c.group) return null; const m = !o.pilote && parked.get(c) || carCopy(c), b = boxOf(c); m.visible = true; m.rotation.order = 'YXZ'; stage.add(m); const k = Object.assign({ m, y: null, rx: 0, rz: 0, yaw: 0, L: (b.max.z - b.min.z) / 2, W: (b.max.x - b.min.x) / 2, H: b.max.y }, o); cars.push(k); putCar(k); return k;
  }
  const putCar = (k) => { k.m.position.set(k.x, (k.y == null ? sol(k.x, k.z) : k.y), k.z); k.m.rotation.set(k.rx, k.yaw, k.rz); };

  /* ---------- préparation ---------- */
  const discOf = (G) => (G.curDisc && G.curDisc.id) || 'stock';
  const ficheOf = (G) => ARRIVEES[discOf(G)] || ARRIVEES.defaut;
  const keyOf = (G) => { const p = G.player, L = p.livery || {}; return [discOf(G), G.trackId, Look.level, Night.on, p.color, p.accent, L.suit, L.hc1, p.name, (p.spo || []).join(), G.career ? 1 : 0, Perso.ok, I18N.lang].join('|'); };
  function clear() { if (on) end(); for (const g of gens.concat(drv)) if (g && g.p) g.p.dispose(); gens = []; drv = []; if (K) K.dispose(); K = null; if (figs) { for (let i = 0; i < 20; i++) figs.off(i); figs.used = 0; } step = 0; spec = null; }
  function ctx(G) { C = Object.assign(C || {}, { G, me: G.player, fin: Look.level >= 2, riche: G.sceneryLevel() >= 1, fx: FXK, stage, sol, n: 0, mi: 0, top: [], moi: null, t0: 0 }); return C; }
  const doneBase = () => K && spec && step > spec.length;
  /* calme : la piste n'est pas en jeu (grille, chargement, course finie) : on peut prendre 30 à 80 ms pour créer quelqu'un */
  function prepStep(G, calme) {
    const t0 = performance.now(); if (!on) { const k = keyOf(G); if (k !== key) { clear(); key = k; D = ficheOf(G); ctx(G); } } if (!K) { D = ficheOf(G); ctx(G); if (!stage.parent) G.scene.add(stage); stage.visible = false; particles(); site(G); K = Fete.kit(C.fin); C.K = K; D.decor(K, C); K.done(); stage.add(K.g); K.g.visible = false; spec = D.gens(C); if (!C.riche) spec = spec.filter((q) => !q.plus); step = 0; if (Perso.ok) Perso.fin(C.fin); } else if (calme !== false) {
      if (step < spec.length) { const q = spec[step], p = person(q.look); if (p) { p.lod(C.fin ? (q.loin ? 2 : 1) : 2); stage.add(p.root); gens.push({ p, id: q.id, role: q.role }); } step++; } else if (step === spec.length) { drv.push({ c: G.player, p: person(Gens.pilote(G.player, D.pilote || {})) }); if (drv[0].p) stage.add(drv[0].p.root); warm(G); step++; }
    } prepMs.push(Math.round(performance.now() - t0));
  }
  /* les programmes graphiques, compilés avec les lumières de la vraie scène */
  function warm(G) { try { stage.visible = K.g.visible = true; const L = gens.concat(drv).filter((g) => g.p); for (const g of L) g.p.root.visible = true; G.renderer.compile(stage, G.camera, G.scene); for (const g of L) g.p.root.visible = false; } catch (e) { console.warn(e); } K.g.visible = stage.visible = false; }
  function pending(G) { return on ? false : key !== keyOf(G) || !doneBase(); }
  /* ce qui dépend du classement : les autres pilotes du podium et les voitures ; rend vrai quand tout est prêt */
  function finishStep(G, list, mi) {
    if (pending(G)) { prepStep(G, true); return false; } const need = mi >= 0 ? list : []; const cs = mi >= 0 ? (D.voitures ? D.voitures(Object.assign(C, { top: list, mi, n: list.length })).map((v) => v.pilote ? null : list[v.i]).filter(Boolean) : []) : [G.player];
    for (const c of need) if (c !== G.player && !drv.some((d) => d.c === c)) { const p = person(Gens.pilote(c, D.pilote || {})); if (p) { p.lod(C.fin ? 1 : 2); stage.add(p.root); } drv.push({ c, p }); return false; } for (const c of cs) if (!parked.has(c)) { park(c); return false; } return true;
  }

  /* ---------- début et fin ---------- */
  function start(G, list, me) {
    let mi = list.indexOf(G.player); if (!me) mi = -1; for (let i = 0; i < 60 && !finishStep(G, list, mi); i++) { /* pas prêt (course très courte, banc) : tout de suite */ }
    Perso.images(); G0 = G; t = 0; on = true; ctx(G); C.top = list; C.mi = Math.max(0, mi); C.n = list.length; C.podium = mi >= 0; site(G); stage.visible = true; A = []; props = []; cars = []; says = []; sayI = -1; shot = -1; for (const k in POOL) { for (const p of POOL[k].L) p.life = 0; if (POOL[k].m) POOL[k].m.count = 0; }
    if (typeof Cockpit !== 'undefined') Cockpit.set(G, null); K.g.visible = C.podium; for (const g of gens.concat(drv)) if (g.p) g.p.root.visible = false;
    C.act = (id) => A.find((a) => a.id === id); C.car = (i) => cars.find((c) => c.i === i); C.addCar = addCar; C.putCar = putCar; C.dit = (at, qui, txt) => says.push([at, qui, txt]); C.prix = (rank, o) => { const q = Fete.prize(D.prix || 'coupe', rank, C.fin, Object.assign({ seed: [...String(G.trackId)].reduce((a, c) => a + c.charCodeAt(0), 0), col: list[rank] ? list[rank].color : null }, D.prixO, o)); stage.add(q); props.push(q); return q; };
    const Z = C.podium ? D : Object.assign({}, RETOUR, D.retour); C.Z = Z; style = C.podium ? Z.style || D.id || discOf(G) : 'retour';
    if (C.podium) {
      (D.voitures ? D.voitures(C) : []).forEach((v) => addCar(Object.assign({ car: list[v.i] }, v)));
      const P = D.pilotes(C); list.forEach((c, i) => { const d = drv.find((q) => q.c === c); if (!d || !d.p || !P[i]) return; const a = actor(d.p, Object.assign({ id: 'p' + i, i, rang: i }, P[i])); if (P[i].prix !== false) { a.prix = C.prix(i); if (!a.prixAu && P[i].auPied !== false) { const f = P[i].auPied || 0.34; a.prixAu = [a.x + Math.sin(a.yaw) * f + Math.cos(a.yaw) * 0.18, a.y == null ? sol(a.x, a.z) : a.y, a.z + Math.cos(a.yaw) * f - Math.sin(a.yaw) * 0.18]; } if (a.prixAu === 'non') a.prixAu = null; } A.push(a); if (c === G.player) C.moi = a; });
      D.gens(C).filter((q) => C.riche || !q.plus).forEach((q, i) => { if (gens[i] && gens[i].p && q.suite !== null) A.push(actor(gens[i].p, Object.assign({ vise: 'moi' }, q))); });
    } else { const k = addCar(Object.assign({ car: G.player, i: 0, x: 0, z: 0 }, Z.voiture(C))); C.auto = k; Z.jeu(C, gens, (g, o) => { if (g && g.p) { const a = actor(g.p, Object.assign({ vise: 'moi', role: g.role }, o)); A.push(a); return a; } return null; }, drv[0]); C.moi = A.find((a) => a.id === 'p0'); }
    C.cams = (C.podium ? D.cams : Z.cams)(C); C.T = (C.podium ? D.T : Z.T) || 15; if (Z.debut) Z.debut(C); if (C.podium && D.dit) D.dit(C);
    hid = []; for (const c of G.cars.concat(PaceCar.car ? [PaceCar.car] : [])) if (c.group && c.group.visible) hid.push(c); FX.show(false); cam0 = [G.camera.fov, G.camera.near]; shadows(G, true); bar(G, list); document.body.classList.add('podium'); $('podGo').textContent = T('RÉSULTATS ▸'); $('podBar').classList.add('on'); fade(1); if (C.podium) { Sound.chime(); if (Sfx.cheer) Sfx.cheer(); }
  }
  /* ombres : la carte se resserre sur la scène (24 m au lieu de 230), les visages et les coupes ont des ombres nettes */
  function shadows(G, v) { const s = G.sun && G.sun.shadow, c = s && s.camera; if (!c) return; if (v) { sh0 = { l: c.right, n: c.near, f: c.far, b: s.bias, nb: s.normalBias }; c.left = c.bottom = -17; c.right = c.top = 17; c.near = 440; c.far = 570; s.bias = -0.0004; s.normalBias = 0.025; } else if (sh0) { c.left = c.bottom = -sh0.l; c.right = c.top = sh0.l; c.near = sh0.n; c.far = sh0.f; s.bias = sh0.b; s.normalBias = sh0.nb; sh0 = null; } c.updateProjectionMatrix(); }
  function fade(v) { const f = $('podFade'); f.style.transition = 'none'; f.style.opacity = v; f.style.display = 'block'; void f.offsetWidth; f.style.transition = 'opacity .55s ease'; f.style.opacity = 0; }
  function bar(G, list) {
    $('podTitle').textContent = T(C.podium ? D.titre : C.Z.titre(C)); const name = (c) => '#' + c.num + ' ' + escH(c.name), one = (c, r) => '<div class="pd p' + r + (c === G.player ? ' me' : '') + '"><b>' + r + '</b><i style="background:' + hex6(c.color) + '"></i><span>' + name(c) + '</span></div>';
    $('podList').innerHTML = C.podium ? list.map((c, i) => one(c, i + 1)).join('') : G.player.out ? '' : one(G.player, C.rang || G.player.rank); $('podSay').innerHTML = ''; $('podSay').classList.remove('on');
  }
  function end() {
    if (!on) return; on = false; document.body.classList.remove('podium'); $('podBar').classList.remove('on'); $('podSay').classList.remove('on'); stage.visible = false; for (const a of A) { if (a.thing) a.p.tient(null, a.side); a.p.root.visible = false; a.p.parle(0); a.p.regarde(null); }
    for (const p of props) { if (p.parent) p.parent.remove(p); if (p.userData.K) p.userData.K.dispose(); } for (const k of cars) stage.remove(k.m); for (const g of parked.values()) if (g) g.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); parked.clear(); if (KR) { KR.dispose(); KR = null; }
    drv = drv.filter((d) => { if (d.c === G0.player) return true; if (d.p) d.p.dispose(); return false; }); A = []; cars = []; props = []; for (const c of hid) if (!c.gone) c.group.visible = true; hid = []; FX.show(true); shadows(G0, false); const cm = G0.camera; cm.fov = cam0[0]; cm.near = cam0[1]; cm.updateProjectionMatrix(); fade(0.6);
  }

  function update(dt) {
    if (!on) return; const p0 = t; t += dt; if (t > C.T) { end(); return; } C.t = t; C.dt = dt; C.at = (x) => p0 < x && t >= x;
    if (C.podium ? D.vie : C.Z.vie) (C.podium ? D.vie : C.Z.vie)(t, dt, C); for (const a of A) play(a, dt); if (figs) figs.flush();
    let i = says.length - 1; while (i >= 0 && says[i][0] > t) i--; if (i !== sayI) { sayI = i; const e = $('podSay'), s = says[i]; e.classList.toggle('on', !!(s && s[2])); if (s && s[2]) e.innerHTML = (s[1] ? '<b>' + escH(s[1]) + '</b>' : '') + '<span>' + escH(s[2]) + '</span>'; }
    partsStep(dt);
  }
  /* la caméra de la scène, posée juste avant le dessin de l'image (Game.render) : plusieurs plans, comme à la télé */
  function frame(cam) {
    for (const c of hid) c.group.visible = false; let L = C.cams, i = 0; while (i + 1 < L.length && L[i + 1].t <= t) i++; const q = L[i], T1 = i + 1 < L.length ? L[i + 1].t : C.T, k = clamp((t - q.t) / Math.max(0.1, T1 - q.t), 0, 1), u = q.dur ? ease(Math.min(1, (t - q.t) / q.dur)) : k, a = q.a || q.de, b = q.vers2 || q.vers, o = v3.set(0, 0, 0);
    if (q.sujet) { const s = q.sujet === 'moi' ? C.moi : C.act(q.sujet); if (s) { if (shot !== i) { q.o = [s.x, s.p.root.position.y + (q.pieds ? 0 : s.p.H - 1.6), s.z]; } if (q.suit) { q.o[0] += (s.x - q.o[0]) * 0.1; q.o[1] += (s.p.root.position.y + (q.pieds ? 0 : s.p.H - 1.6) - q.o[1]) * 0.1; q.o[2] += (s.z - q.o[2]) * 0.1; } o.set(...(q.o || [0, 0, 0])); } } shot = i;
    const h = q.fixe ? 0 : 0.012, wx = Math.sin(t * 1.1) * h + Math.sin(t * 2.3) * h * 0.4, wy = Math.sin(t * 1.7 + 1) * h * 0.7; v1.set(a[0] * u + q.de[0] * (1 - u), a[1] * u + q.de[1] * (1 - u), a[2] * u + q.de[2] * (1 - u)).add(o); v2.set(b[0] * u + q.vers[0] * (1 - u) + wx, b[1] * u + q.vers[1] * (1 - u) + wy, b[2] * u + q.vers[2] * (1 - u)).add(o); v1.y = Math.max(v1.y, sol(v1.x, v1.z) + 0.12); stage.localToWorld(v1); stage.localToWorld(v2);
    /* écran étroit (téléphone debout) : le champ s'élargit pour garder les trois marches */
    const as = cam.aspect || 16 / 9, f = q.fov || 40, hf = Math.tan(f * Math.PI / 360) * 1.6, fv = as < 1.6 ? Math.min(78, Math.atan(hf / as) * 360 / Math.PI) : f; cam.position.copy(v1); cam.up.set(0, 1, 0); cam.lookAt(v2); if (Math.abs(cam.fov - fv) > 0.01) { cam.fov = fv; } cam.near = 0.1; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  /* la nuit : les phares de la course éclairent la scène (le nombre de lumières ne change pas, rien n'est recompilé) */
  const LP = [[-6, 5.5, 8, 0, 1, -1], [6.5, 6, 7, 0, 1, -1], [0, 7, 10, 0, 1.2, -1.5], [-7, 5, -3, 0, 1.4, 0], [7, 5, -4, 0, 1.4, 0], [0, 5, 6, 0, 1, 0]];
  function lamps(L) { L.forEach((s, i) => { const q = LP[i % LP.length]; s.color.setHex(i > 2 && i < 5 ? 0xbfd4ff : 0xffeacb); s.intensity = (i < 3 ? 2.1 : 1.3) * LUX * 0.55; s.position.copy(stage.localToWorld(v1.set(q[0], q[1], q[2]))); s.target.position.copy(stage.localToWorld(v1.set(q[3], q[4], q[5]))); s.target.updateMatrixWorld(); }); }
  return { start, end, update, frame, prepStep, finishStep, pending, lamps, clear, park, ficheOf, Fx: FXK, stage, get on() { return on; }, get style() { return style; }, get t() { return t; }, get T() { return C ? C.T : 0; }, get C() { return C; }, get prepMs() { return prepMs.slice(); }, get focus() { return stage.position; }, kitRetour(f) { KR = Fete.kit(C.fin); f(KR); KR.done(); stage.add(KR.g); return KR; } };
})();

{
  const G = Game;
  /* nouvelle course (Game.startRace) : traces effacées, scène refermée ; le corps des personnages se charge en fond */
  G.extrasStart = function () { Podium.end(); Perso.load(); this._podDone = false; this._podPrepT = 0; Skid.clear(); };
  const podOk = (g) => { const sp = g.special; return !Duo.on && !(g.career && g.career.mgr && g.mode === 'career') && (!sp || sp.id === 'endu' || sp.id === 'derby') && (g.fieldN || g.cars.length) >= 3; };
  G.podiumPrepAll = function () { let n = 0; while (podOk(this) && Podium.pending(this) && n++ < 40) Podium.prepStep(this, true); };          // tout d'un coup, caché par l'écran de chargement (15zk-finitions.js)
  /* endurance à plusieurs classes : le podium de ta classe */
  const topOf = (g) => { let L = g.order.filter((c) => !c.absent && (!c.gone || c.finished || g.qm)); if (typeof Endu !== 'undefined' && Endu.on && Endu.on.cls) { const k = g.player.cls || 0; L = L.filter((c) => (c.cls || 0) === k); } return L.slice(0, 3); };
  G.podiumTick = function (dt) {
    const R = this.race;
    { const ro = $('results').classList.contains('on'); if (ro !== this._resOn) { this._resOn = ro; document.body.classList.toggle('resopen', ro); } }          // l'écran de résultats passe devant l'habillage (une classe : un sélecteur :has recalculait le style de toute la page à chaque image)
    const pre = R.state === 'grid' || R.state === 'countdown' || (R.state === 'green' && (R.rolling || R.formation)), late = this.time - (this._podPrepT || 0);
    if (pre && !Replay.on.v && late > 0.25) { this._podPrepT = this.time; if (podOk(this) && Podium.pending(this)) Podium.prepStep(this, true); }
    if (R.state === 'finished' && !this._podDone && !Replay.on.v && !podOk(this)) this._podDone = true;
    if (R.state === 'finished' && !this._podDone && !Replay.on.v) {
      const top = topOf(this), p = this.player, me = top.includes(p) && !(p.out && !p.finished), mi = me ? top.indexOf(p) : -1, skip = top.length < 3 || (this.qm && !me); let ready = true;
      if (!skip && R.endT > 0.6 && late > 0.12) { this._podPrepT = this.time; ready = Podium.finishStep(this, top, mi); }
      if (R.endT > (ready ? 2.6 : 4.5)) { this._podDone = true; if (!skip && !(this.qm && p.rank > 1)) Podium.start(this, top, me); }          // élimination, duels : la fête si tu gagnes
    }
    Podium.update(dt);
  };
  window.addEventListener('keydown', (e) => { if (Podium.on && (e.code === 'Escape' || e.code === 'Space')) { e.preventDefault(); e.stopPropagation(); Podium.end(); } }, true);
  const go = $('podGo'); if (go) go.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Podium.end(); });
}

'use strict';
/* =====================================================================
   6k. LE PILOTE DANS SA VOITURE OUVERTE (kart, tondeuse, sprint, midget, modifieds, poids lourds ; docs/PERSONNAGES.md)
   Le corps de Perso remplace les tubes dessinés par la carrosserie. Celle-ci garde le casque et dit où sont le siège, le volant et les pédales
   (Pilotes.prend, appelé par 05t-kart.js et 05v-terre.js) ; le corps s'assied, sa tête tombe dans le casque, ses mains sur la jante.
   - Le joueur : un corps vivant. Les mains suivent le volant, le buste se penche avec les forces.
   - Les rivaux : la même pose, figée une fois par sport et partagée ; un dessin par voiture.
   Seulement quand la carrosserie est au détail Très haut (CarLOD.of) ; au loin, FarBody garde sa forme simple. Sans Perso, rien ne change.
   ===================================================================== */
const Pilotes = (() => {
  let place = null, mine = false; const BAKE = new Map(), v = new THREE.Vector3(), w = new THREE.Vector3();
  /* pose : { hip, wheel [x, y, z, rayon, inclinaison], feet [écart, hauteur, devant], head, coude, genoux, cheville } dans le repère de la voiture → vrai si la carrosserie doit laisser la place.
     Une pose se règle avec tools/perso/studio.js, qui mesure ce qui traverse la tôle */
  function prend(L, pose) { if (!mine || L < 3 || !Perso.ok || CarLOD.park) return false; place = pose; return true; }
  const options = (P, q) => ({ siege: q.siege, dos: q.dos, volant: [P.wheel[0] - P.hip[0], P.wheel[1], P.wheel[2] - P.hip[2], P.wheel[3], P.wheel[4]], pieds: [P.feet[0], P.feet[1], P.feet[2] - P.hip[2]], braque: 0, objet: false, coude: P.coude, genoux: P.genoux, cheville: P.cheville, prise: P.prise, tour: P.tour, tete: P.tete });
  /* assied le corps : sa taille, puis le dos, puis le siège, jusqu'à ce que sa tête soit dans le casque */
  function assied(look, P) {
    const dy = P.head[1] - P.hip[1], dz = P.head[2] - P.hip[2], D = Math.hypot(dy, dz); let p = null, k = look.taille || Perso.tailleOf(look.age || 28, look.sexe === 'f' ? 1 : 0);
    const T = (q) => { const a = Perso.make(Object.assign({}, look, { taille: q, coiffe: '', cheveux: '' })); return a; };
    p = T(k); { const s = p.G.skull, d = Math.hypot(s.y - p.J.hips.y, s.cz - p.J.hips.z), t = clamp(k * D / d, 1.32, 2.02); if (Math.abs(t - k) > 0.01) { p.dispose(); p = T(t); } }
    const q = { siege: [P.hip[1], 0], dos: Math.atan2(dz, dy) }, o = options(P, q);
    for (let i = 0; i < 7; i++) {
      o.siege = q.siege; o.dos = q.dos; p.pose(Perso.GESTES.volant(0, p, o)); p.root.updateMatrixWorld(true); const s = p.G.skull; v.set(0, s.y, s.cz).applyMatrix4(p.head.matrixWorld); const ez = dz - v.z, ey = P.head[1] - v.y;
      if (i < 5) q.dos = clamp(q.dos + ez / D * 0.9, -1.35, 0.7); else { q.siege[0] += clamp(ey, -0.09, 0.09); q.siege[1] += clamp(ez, -0.09, 0.09); }
    }
    o.siege = q.siege; o.dos = q.dos; p.base = { siege: q.siege.slice(), dos: q.dos }; p.o = o; p.pose(Perso.GESTES.volant(0, p, o)); p.root.position.set(P.hip[0], 0, P.hip[2]); return p;
  }
  /* le sport d'une carrosserie : DISCIPLINES (body → id) ; Profils connaît les deux noms */
  const sport = (kind) => { const D = DISCIPLINES.find((d) => (d.body || 'stock') === kind); return D ? D.id : kind || 'stock'; };
  /* la fiche de celui qui conduit : le joueur est celui qu'il a créé (Profils.joueur), au volant comme dans la voiture montrée au garage ; les autres sont tirés de leur numéro. Toujours manches longues et gants */
  const moi = (car) => !car.id;          // le joueur, et la voiture montrée au garage (Showroom)
  function fiche(car, c1, c2) {
    const cat = sport(car.kind), me = moi(car), logos = cat === 'late' || cat === 'retro' ? [] : (car.spo || []).filter((k) => k >= 0).slice(0, 3), L = me ? Profils.joueur(Game.career, cat, { casque: true }) : Profils.pilote(cat, (car.id | 0) + 1, { c1, c2, c3: 0xf0f2f5, logos });
    const T = L.tenue = Object.assign({}, L.tenue, { manches: 'longues', gants: L.tenue.gants == null ? 0x1b1d22 : L.tenue.gants, num: null, logos }); if (T.type === 'pilote_ouverte' || T.type === 'tshirt') T.type = 'pilote'; if (me) { T.c1 = c1; T.c2 = c2; } return L;
  }
  /* sous la planche de bord ou dans le nez, les tibias et les pieds d'un adversaire ne se voient jamais : leurs triangles sont retirés */
  function hautSeul(m, ix) {
    const S = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight, B = m.skeleton.bones.map((b) => /^(shin|foot|toe)/.test(b.name)), bas = (i) => { let k = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, k)) k = j; return B[S.getComponent(i, k)]; }, O = [];
    for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2); if (!(bas(a) && bas(b) && bas(c))) O.push(a, b, c); } return O;
  }
  /* la pose figée d'un sport : [détail 1, détail 2] */
  function fige(kind, P, L) {
    const key = kind + '|' + [P.hip, P.wheel, P.feet, P.head].join(';') + '|' + L.sexe; let B = BAKE.get(key); if (B) { BAKE.delete(key); BAKE.set(key, B); return B; }
    const p = assied(Object.assign({}, L, { acc: [], age: L.age }), P); p.root.position.set(0, 0, 0); p.root.updateMatrixWorld(true); p.sk.update(); const g0 = p.cloth.geometry, n = g0.attributes.position.count, A = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(g0.attributes.position, i); p.cloth.applyBoneTransform(i, v); A[i * 3] = v.x + P.hip[0]; A[i * 3 + 1] = v.y; A[i * 3 + 2] = v.z + P.hip[2]; }
    const N = new THREE.BufferGeometry(); N.setAttribute('position', new THREE.BufferAttribute(A, 3)); N.setIndex(p.cloth.userData.lods[0].index); Perso.lisse(N, A); const U = g0.attributes.uv.clone();
    B = [1, 2].map((l) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', N.attributes.position); g.setAttribute('normal', N.attributes.normal); g.setAttribute('uv', U); g.setIndex(P.ferme ? hautSeul(p.cloth, p.cloth.userData.lods[l].index) : p.cloth.userData.lods[l].index.clone()); return g; }); p.dispose(); BAKE.set(key, B); if (BAKE.size > 24) { const [k, o] = BAKE.entries().next().value; BAKE.delete(k); for (const g of o) g.dispose(); } return B;          // 24 poses au plus (0,35 Mo chacune) : la plus ancienne est rendue
  }
  const LIBRE = ['kart', 'mower'];          // ni harnais ni tôle autour des jambes
  function drop(car) { const q = car.pil; if (!q) return; car.pil = null; if (q.p) q.p.dispose(); q.h.clear(); if (q.h.parent) q.h.parent.remove(q.h); }
  /* Un choc déplace la tôle, le siège et le casque (dentCar) : le corps les suit d'un bloc, sinon il restait debout à côté de son casque.
     On lit les sommets de la carrosserie autour du siège et du casque, au repos et maintenant : vrai aussi après une réparation ou un retour en arrière */
  function repere(car, P) {
    const R = car.restPos, part = car.geo && car.geo.userData.part, A = [P.hip[0], P.hip[1] + 0.05, P.hip[2]], B = P.head, pres = (c, r) => { const o = []; if (R) for (let i = 0, n = R.length / 3; i < n; i++) if (!(part && part[i]) && (R[i * 3] - c[0]) ** 2 + (R[i * 3 + 1] - c[1]) ** 2 + (R[i * 3 + 2] - c[2]) ** 2 < r * r) o.push(i); const k = Math.max(1, Math.ceil(o.length / 40)); return o.filter((_, i) => i % k === 0); };
    return { A, B, a: pres(A, 0.26), b: pres(B, 0.17), v: -1 };
  }
  const U0 = new THREE.Vector3(), U1 = new THREE.Vector3();
  function suivre(car, q) {
    const F = q.F, a = car.geo && car.geo.attributes.position, R = car.restPos; if (!a || !R || a.count * 3 !== R.length || F.v === a.version) return; F.v = a.version; const h = q.h; if (!F.b.length) return;
    const moy = (L, o) => { o.set(0, 0, 0); for (const i of L) { o.x += a.array[i * 3] - R[i * 3]; o.y += a.array[i * 3 + 1] - R[i * 3 + 1]; o.z += a.array[i * 3 + 2] - R[i * 3 + 2]; } return L.length ? o.divideScalar(L.length) : o; };
    moy(F.b, w); if (F.a.length) moy(F.a, v); else v.copy(w); if (w.lengthSq() + v.lengthSq() < 1e-6) { h.position.set(0, 0, 0); h.quaternion.identity(); return; }
    U0.set(F.B[0] - F.A[0], F.B[1] - F.A[1], F.B[2] - F.A[2]); U1.copy(U0).add(w).sub(v); h.quaternion.setFromUnitVectors(U0.normalize(), U1.normalize()); U0.set(F.B[0], F.B[1], F.B[2]); h.position.copy(U0).add(w).sub(U1.copy(U0).applyQuaternion(h.quaternion));          // calé sur le casque
  }
  /* look : une autre fiche que celle du conducteur (bancs) */
  function attach(car, P, look) {
    drop(car); if (!P || !car.pivot) return; const vif = moi(car), c = new THREE.Color(), hx = (k) => c.setRGB(k[0], k[1], k[2]).getHex(THREE.LinearSRGBColorSpace);
    Perso.fin(Game.lookLevel() >= 2); const L = Object.assign(fiche(car, hx(P.suit), hx(P.trim)), look || {}); L.corpulence = clamp(L.corpulence || 0, -1, P.gros == null ? 0.4 : P.gros); L.ample = Math.min(L.ample == null ? 0.35 : L.ample, 0.35); L.muscle = Math.min(L.muscle || 0, 0.5); L.epaules = Math.min(L.epaules || 0, P.epaules == null ? 0.2 : P.epaules); /* la carrure qui tient entre les tôles */ if (P.glove) L.tenue.gants = hx(P.glove); if (P.motif != null) L.tenue.motif = P.motif; if (!LIBRE.includes(car.kind)) L.tenue.harnais = 0xc41a22;
    L.acc = L.acc.filter((k) => k === 'minerve'); if (vif) { const p = assied(L, P); p.skin.visible = false; if (p.hair) p.hair.visible = false; p.lod(CarLOD.lv >= 4 ? 0 : 1); const h = new THREE.Group(); h.add(p.root); car.pivot.add(h); car.pil = { p, P, h, F: repere(car, P), m: p.root, st: 0, lz: 0, lx: 0 }; return; }
    const G = fige(car.kind || 'stock', P, L), m = new THREE.Mesh(G[1], Tenues.material(Tenues.of(L.tenue), Perso.finOn(), 512)); m.receiveShadow = true; const h = new THREE.Group(); h.add(m); car.pivot.add(h); car.pil = { m, G, h, F: repere(car, P), l: 1 };
  }
  /* avant chaque rendu : visible avec la carrosserie fine ; le joueur vit */
  let last = 0, asked = false;
  function step(G) {
    const now = performance.now(), dt = clamp((now - last) / 1000, 0, 0.05), cam = G.camera; last = now; if (!asked && G.lookLevel() >= 2) { asked = true; Perso.load().then((ok) => { if (ok) pret(G); else setTimeout(() => { asked = false; }, 30000); }); } const pl = G.player;
    for (const c of G.cars) {
      const q = c.pil; if (!q) continue; const on = (c.bodyMesh.visible || !!(c.wRig && c.wRig.mesh.visible)) && !(G._hid && c === pl) && !c.gone; q.m.visible = on; if (!on) continue; suivre(c, q); const d2 = (c.x - cam.position.x) ** 2 + (c.z - cam.position.z) ** 2; if (!q.p && c.glassMesh && d2 > 2500) { q.m.visible = false; continue; }          // derrière une vitre, à 50 m, on ne le voit plus
      if (!q.p) { const l = d2 < 144 ? 0 : 1; if (l !== q.l) { q.l = l; q.m.geometry = q.G[l]; } q.m.castShadow = c.bodyMesh.castShadow && d2 < 400; continue; }
      const p = q.p, k = 1 - Math.exp(-dt * 9), b = p.base, sf = Math.max(0.2, 1 - Math.hypot(c.vx || 0, c.vz || 0) / 60); q.st += ((c.steer || 0) * (0.35 + 0.95 * sf) - q.st) * k; q.lx += (clamp((c.aLat || 0) / 22, -1, 1) - q.lx) * (1 - Math.exp(-dt * 4)); q.lz += (clamp((c.aLong || 0) / 26, -1, 1) - q.lz) * (1 - Math.exp(-dt * 4));
      const o = p.o; o.braque = clamp(q.st, -0.8, 0.8); const s = Perso.GESTES.volant(p.t, p, o); s.sp = [(s.sp && s.sp[0]) || 0, (s.sp && s.sp[1]) || 0, ((s.sp && s.sp[2]) || 0)]; q.mn = (q.mn || 0) + dt; p.pose(s); p.t += dt;
    }
  }
  /* le corps est arrivé après la construction des voitures (premier lancement) : elles sont refaites, sauf en pleine course */
  function pret(G) { if (!Perso.ok || !G.cars) return; for (const c of G.cars) if (!c.pil) c.lod = -1; const p = G.player; if (p && !p.pil) { p._paintSig = null; if (!G.race || G.race.state === 'menu') G.applyPaint(); } }
  const SPORTS = () => DISCIPLINES.map((d) => d.id);
  /* la carrosserie finie a pu être montée (camion monstre) ou étirée en longueur : le siège, le volant et les pieds suivent son casque */
  function suit(P, h) { if (!P || !h) return P; const y = h[1] - P.head[1], k = Math.abs(P.head[2]) > 0.05 ? h[2] / P.head[2] : 1; if (Math.abs(y) < 1e-3 && Math.abs(k - 1) < 1e-3) return P; const m = (q) => q.map((v, i) => (i === 1 ? v + y : i === 2 ? v * k : v)); return Object.assign({}, P, { hip: m(P.hip), wheel: m(P.wheel), feet: m(P.feet), head: h.slice() }); }
  function build(fn, self, args) { const car = args[0], a = mine, b = place; mine = true; place = null; let r; try { r = fn.apply(self, args); } finally { const P = suit(place, car.head); mine = a; place = b; try { attach(car, P); } catch (e) { console.warn(e); drop(car); } } return r; }
  return { prend, build, step, drop, pret, assied, attach, fiche, suivre, BAKE, SPORTS };
})();
{
  const rb = rebuildCar; rebuildCar = function () { return Pilotes.build(rb, this, arguments); };
  const gr = Game.render; Game.render = function () { if (this.cars) try { Pilotes.step(this); } catch (e) { if (!Pilotes._e) { Pilotes._e = 1; console.warn(e); } } return gr.apply(this, arguments); };
}

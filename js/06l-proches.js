'use strict';
/* =====================================================================
   6l. LES GENS DE LA PISTE, DE TOUT PRÈS (docs/PERSONNAGES.md, « Aux stands et au bord de la piste »)
   Mécaniciens de l'arrêt (07-pit.js), gens des garages (15s-pitlife.js) et commissaires (15z-incidents.js) sont des Fig (06c-figures.js) : une même
   liste d'angles et de points tenus. Près de la caméra (niveau Très haut et plus), Fig.set donne la main ici : la même pose est jouée par le vrai
   corps (06g-perso.js), dans la tenue que son sport lui donne (Profils.E). Loin, ou sans Perso, rien ne change.
   Une petite réserve de corps, faite une fois pendant un chargement, sert à tous : on ne crée personne en pleine course.
   ===================================================================== */
const Proches = (() => {
  const N = 12, GENS = 6, IN = 16, OUT = 19.5, S = [], AT = new Map(), DRESS = new Map(), v = new THREE.Vector3(), w = new THREE.Vector3(), d1 = new THREE.Vector3();
  let scene = null, asked = 0, paintT = 0, prep = false, roles = null, stand = null;
  const on = (G) => G.sceneryLevel() >= 3 && !!scene;
  /* six personnes, toujours les mêmes ; cheveux courts ou attachés : ils tiennent sous une casquette */
  const LOOK = [{ sexe: 'h', age: 34, muscle: 0.4, barbe: 0.5, cheveux: 'court', chev: 'brun', visage: { carre: 0.3 } }, { sexe: 'f', age: 28, muscle: 0.2, cheveux: 'queue', chev: 'chatain' }, { sexe: 'h', age: 42, corpulence: 0.35, peau: 'noir', oeil: 3, cheveux: 'ras', chev: 'noir', barbe: 0.3 }, { sexe: 'h', age: 25, corpulence: -0.2, cheveux: 'court', chev: 'blond', oeil: 1, visage: { fin: 0.4 } }, { sexe: 'h', age: 51, corpulence: 0.5, cheveux: 'ras', chev: 'gris', barbe: 0.8 }, { sexe: 'f', age: 36, peau: 'asief', oeil: 3, cheveux: 'chignon', chev: 'noir' }];
  function un() {          // un corps de plus dans la réserve
    const g = S.length % GENS, p = Perso.make(Object.assign({}, LOOK[g], { tenue: { type: 'meca', gants: 0x1b1d22 }, coiffe: { type: 'casquette' } }));
    p.head.clear(); p.coiffe = null; p.lod(2); p.root.visible = false; for (const m of [p.skin, p.cloth, p.hair]) if (m) { m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.5); m.frustumCulled = true; }
    scene.add(p.root); S.push({ p, g, i: -1, hats: new Map(), hat: null, dk: '', yaw: 0, y: 0, hip: 0.86, tenu: 0, neuf: 1, t: 0 });
  }
  /* au départ d'une course, sous l'écran de chargement : la réserve, puis la tenue de l'équipe du joueur */
  function arme(G) {
    for (const i of [...AT.keys()]) off(i); roles = Profils.E[G.qm && G.qm.old ? 'retro' : Profils.cle(G.curDisc ? G.curDisc.id : 'stock')]; const cq = roles.filter((r) => r[3] === 'integral'), tr = roles.filter((r) => !/radio|tablette|montre/.test(r[2])); stand = cq.length ? cq : tr.length ? tr : roles; DRESS.clear(); if (!on(G)) return;
    if (!Perso.ok) { if (!asked) { asked = 1; Perso.load().then((ok) => { if (!ok) asked = 0; }); } prep = true; return; }
    Perso.fin(G.lookLevel() >= 2); while (S.length < N) un(); prep = false; const c = G.player; if (c && c.color != null) for (let j = 0; j < 8; j++) habit(Fig.RANGES.pit[0] + j, c.color, c.accent, (c.spo || [-1])[0], null, true);
  }
  /* la tenue et la coiffe d'une personne : commissaire en orange ; aux stands, l'équipe de son sport (combinaison et casque, polo, salopette…) */
  function qui(i, o) { if (o && o.hab) return o.hab; /* sur la grille, la fiche du sport habille chacun (15zzhb-grilles.js) */ const R = Fig.RANGES; if (i < R.garage[0]) return [{ type: 'meca', gants: 0x1b1d22 }, 'casquette']; const L = i < R.pit[0] ? roles : stand, r = L[(i - (i < R.pit[0] ? R.garage[0] : R.pit[0])) % L.length]; return [r[1], (i < R.pit[0] && r[3] === 'integral') || !r[3] ? 'casquette' : typeof r[3] === 'string' ? r[3] : r[3].type]; }
  function habit(i, c1, c2, br, pant, tout, o) {
    const q = Object.assign({ c1, c2, c3: 0xf0f2f5, logos: br >= 0 ? [br] : [] }, qui(i, o)[0]); if (pant != null && q.type === 'meca' && q.pant == null) q.pant = pant; if (q.gants == null) q.gants = 0x1b1d22; q.manches = 'longues';
    const k = JSON.stringify(q); let m = DRESS.get(k); if (m) return m; const now = performance.now(); if (!tout && now - paintT < 30) return null; paintT = now;          // une toile toutes les deux images au plus : peindre prend 1,5 ms
    m = Tenues.material(Tenues.of(q), Perso.finOn(), 512); DRESS.set(k, m); if (DRESS.size > 40) DRESS.delete(DRESS.keys().next().value); return m;
  }
  function chapeau(s, o, genre) {          // casque de la couleur donnée, casquette ou rien ; chaque corps garde les siens
    const casq = o.helm == null ? 0xf2f4f7 : o.helm, c1 = casq >= 0 ? casq : o.capCol != null ? o.capCol : o.suit, k = casq === -2 ? '' : (casq >= 0 ? 'integral' : genre) + '|' + c1 + '|' + o.acc; if (s.dk === k) return; s.dk = k; if (s.hat) s.hat.visible = false; s.hat = null; const ferme = casq >= 0; s.p.skin.visible = !ferme; if (s.p.hair) s.p.hair.visible = !ferme;
    if (!k) return; let h = s.hats.get(k); if (!h) { h = Coiffes.put(s.p, Object.assign({ c1, c2: o.acc == null ? 0x1b2130 : o.acc, c3: 0x1b2130, motif: 5, aileron: false, simple: true }, ferme ? { type: 'integral' } : { type: genre }, genre === 'audio' && !ferme ? { c1: undefined } : {})); s.hats.set(k, h); h.traverse((m) => { if (m.isMesh) m.castShadow = true; }); if (s.hats.size > 5) { const [o0, h0] = s.hats.entries().next().value; s.hats.delete(o0); s.p.head.remove(h0); h0.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); } }
    h.visible = true; s.hat = h;
  }
  /* ---------- la pose d'un Fig (angles, mains tenues) → celle du corps ---------- */
  let croises = null;
  function bras(o, sg, H, a, e) {
    if (H) {          // la main va sur l'objet
      const dx = H[0] - o.x, dy = H[1] - (o.y || 0), dz = H[2] - o.z, c = Math.cos(o.yaw || 0), s = Math.sin(o.yaw || 0), x = dx * c - dz * s, z = dx * s + dz * c, ln = o.lean || 0, sy = (o.hip == null ? 0.86 : o.hip) + 0.6 * Math.cos(ln), sz = 0.6 * Math.sin(ln); d1.set(x - sg * 0.2, dy - sy, z - sz).normalize(); const f = [d1.x * sg, d1.y + 0.25, d1.z + 0.15];
      return { r: 'r', k: 1, palm: 1, t: [x * sg, dy, z], f, n: [-0.8, -0.5, 0.1], g: 'tient', p: [0.6, -0.75, -0.5], but: [x, dy, z] };
    }
    if (a === -0.35 && e === 1.5) return (croises = croises || Perso.GESTES.bras_croises(0, { id: 0, look: {} }, {}))[sg > 0 ? 'aL' : 'aR'];          // ce que Fig dessine pour « bras croisés »
    const el = e != null ? e : 0.22 + Math.max(0, -a - 0.4) * 0.35 + Math.max(0, a) * 0.25, ou = o.out || 0.08, y = -0.3 * Math.cos(a) - 0.27 * Math.cos(a - el), z = -0.3 * Math.sin(a) - 0.27 * Math.sin(a - el), k = 0.57;
    return { t: [(-y * Math.sin(ou) + 0.02) / k, y * Math.cos(ou) / k, z / k + 0.03], g: el > 0.8 || Math.abs(a) > 0.9 ? 'large' : 'repos', p: [0.5, -0.45, -0.8] };
  }
  function jambe(o, l, kn, hip, p) {
    l = l || 0; kn = kn != null ? kn : l < 0 ? -l : 0.08 + l * 0.9; const s = p.s, f = l + kn, y = hip - 0.42 * Math.cos(l) - 0.44 * Math.cos(f), z = -0.42 * Math.sin(l) - 0.44 * Math.sin(f), pt = clamp(f, -0.3, 1.15), up = pt > 0 ? Math.sin(pt) * p.leg.L.toe.z * 0.95 : 0, sol = f > 1.2 && hip - 0.42 * Math.cos(l) < 0.2;          // sol : c'est le genou posé par terre
    return { t: [0.105, Math.max(0, y - up) / s, z / s], pitch: Math.abs(pt) < 0.12 ? 0 : pt, kx: 0.12, ky: sol ? -0.6 : 0, yaw: 0.12, sol };
  }
  function joue(s, o, dt) {
    const p = s.p, hip = o.hip == null ? 0.86 : o.hip, ln0 = o.lean || 0; let ln = ln0, hz = 0; const aL = bras(o, 1, o.hL, o.aL || 0, o.eL), aR = bras(o, -1, o.hR, o.aR || 0, o.eR), lL = jambe(o, o.lL, o.kL, hip, p), lR = jambe(o, o.lR, o.kR, hip, p);
    const tenu = (o.hL ? 1 : 0) + (o.hR ? 2 : 0) + (lL.sol || lR.sol ? 4 : 0); if (tenu !== s.tenu) { s.tenu = tenu; s.t = 0; } s.t += dt; const k = s.neuf || !dt ? 1 : s.t < 0.16 ? 1 - Math.exp(-dt * 22) : 1; s.neuf = 0;          // il passe d'une prise à l'autre au lieu d'y sauter
    const gen = lL.sol ? 'shinL' : lR.sol ? 'shinR' : ''; let hy = (hip - 0.86) * 1.1;
    for (let n = 0; n < 5; n++) {
      p.pose({ hip: [0, hy, hz / p.s], hipR: [ln * 0.35, 0, 0], sp: [ln * 0.78, 0, 0], hd: [clamp((o.look || 0) - ln * 0.48, -0.75, 0.75), o.turn || 0, 0], ey: [0, 0], aL, aR, lL, lR }, k); if (k < 1 || (!aL.but && !aR.but && !gen)) break;
      let bas = 0; if (gen) { p.bones[gen].getWorldPosition(v); bas = v.y - (o.y || 0) - 0.064 * p.s; hy -= bas / p.s; }          // le genou d'appui se pose au sol, ni au-dessus ni dessous
      let e = 0, g = 0; for (const [A, q] of [[aL, 'L'], [aR, 'R']]) if (A.but) { p.paume(q, v); w.set(v.x - o.x, v.y - (o.y || 0), v.z - o.z); const c = Math.cos(o.yaw || 0), sn = Math.sin(o.yaw || 0), x = w.x * c - w.z * sn, z = w.x * sn + w.z * c, dx = A.but[0] - x, dy = A.but[1] - w.y, dz = A.but[2] - z, l = Math.hypot(dx, dy, dz); if (l > g) { g = l; e = dz < -0.02 && l < 0.2 ? -l : l; } }
      if (g < 0.02 && Math.abs(bas) < 0.008) break; if (g >= 0.02) { ln = clamp(ln + e * (e < 0 ? 0.7 : 1.2), -0.2, 1.3); hz = clamp(hz + e * 0.5, -0.14, 0.14); }
    }
    p.t += dt; if (p.skin.visible && p.lodN < 2) p.traits(dt);
  }
  /* Fig.set appelle ici ; d2 : distance à la caméra, au carré. Vrai : le corps joue ce personnage, Fig ne le dessine pas */
  function prend(i, o, d2) {
    const k = AT.get(i), G = Game; if (d2 > (k != null ? OUT * OUT : IN * IN) || o.loin || !on(G)) { if (k != null) off(i); return false; }
    if (prep && Perso.ok && G.race && G.race.state !== 'green' && performance.now() - paintT > 150) { paintT = performance.now(); Perso.fin(G.lookLevel() >= 2); un(); prep = S.length < N; }          // corps arrivé après le chargement : la réserve se remplit sur la grille
    if (!S.length) return false;
    let s = k != null ? S[k] : null, j = k; const br = o.br == null ? -1 : o.br, tk = o.suit + '|' + o.acc + '|' + br + (o.hab ? '|' + o.hab[0].type + o.hab[0].pant : '');
    if (!s || s.tk !== tk) { const m = habit(i, o.suit == null ? 0x3b6fd8 : o.suit, o.acc == null ? 0x1b2130 : o.acc, br, i < Fig.RANGES.garage[0] ? o.pants : null, false, o); if (!m) { if (s) off(i); return false; } if (!s) { j = S.findIndex((q) => q.i < 0 && q.g === i % GENS); if (j < 0) j = S.findIndex((q) => q.i < 0); if (j < 0 && i >= Fig.RANGES.pit[0]) { j = S.findIndex((q) => q.i < Fig.RANGES.pit[0]); if (j >= 0) off(S[j].i); } if (j < 0) return false;          // réserve pleine : l'arrêt passe avant les gens des garages
      s = S[j]; s.i = i; s.neuf = 1; s.u = null; AT.set(i, j); } s.tk = tk; s.p.cloth.material = m; }
    chapeau(s, o, qui(i, o)[1]); const p = s.p, now = G.time || 0, dt = s.u == null ? 0 : clamp(now - s.u, 0, 0.1); s.u = now;          // l'heure de la course : en pause ou au retour en arrière, il est posé d'un coup
    p.lod(d2 < 30 && o.fin !== false ? 1 : 2); p.root.visible = true; p.root.position.set(o.x, o.y || 0, o.z); p.root.rotation.y = s.yaw = o.yaw || 0; s.hip = o.hip == null ? 0.86 : o.hip; const sh = d2 < 200; if (s.sh !== sh) { s.sh = sh; p.ombre(sh); }
    joue(s, o, dt); return true;
  }
  function off(i) { const k = AT.get(i); if (k == null) return; AT.delete(i); S[k].i = -1; S[k].p.root.visible = false; }
  const de = (i) => { const k = AT.get(i); return k == null ? null : S[k]; };
  /* mêmes mesures que Fig : centre d'une main (0 gauche, 1 droite), bassin, point le plus bas */
  const hand = (i, s, out) => de(i).p.paume(s ? 'R' : 'L', out), at = (i, out) => { const s = de(i), P = s.p.root.position; return out.makeRotationY(s.yaw).setPosition(P.x, P.y + s.hip, P.z); };
  function low(i) { const p = de(i).p, s = p.s; p.root.updateMatrixWorld(true); let y = 9; for (const [b, r] of [['shinL', 0.062], ['shinR', 0.062], ['toeL', 0.022], ['toeR', 0.022]]) y = Math.min(y, v.setFromMatrixPosition(p.bones[b].matrixWorld).y - r * s); return y; }
  /* ce que porte l'équipe aux stands dans ce sport, de près comme de loin : casque intégral, ou casquette (−1) */
  const helm = () => (stand && stand[0][3] !== 'integral' ? -1 : 0xf2f4f7);
  /* peint d'avance la tenue d'une personne qu'on va filmer (grille) */
  const prepare = (i, p) => { if (S.length) habit(i, p.suit, p.acc, p.br, null, true, p); };
  return { arme, helm, prepare, prend, off, hand, at, low, has: (i) => AT.has(i), add(sc) { scene = sc; for (const s of S) sc.add(s.p.root); }, get n() { return AT.size; }, reserve: S };
})();

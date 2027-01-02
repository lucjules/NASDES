'use strict';
/* =====================================================================
   9zzzl. AU COMPTOIR DE LA SALLE (docs/SALLES.md) : l'arrivée et la fin d'une soirée en salle (15zzzk-soiree.js), dans la vraie salle
   - accueil : on te prête un casque et une combinaison de la salle, et ton kart est tiré au sort. La séance d'essais attend.
   - ticket  : après la finale, les lumières se rallument ; la caisse imprime tes temps, les trois premiers trinquent (sans alcool), et une photo est
     prise si le record de la salle est tombé. À la place du podium de plein air.
   Décor : le salon vitré de 05sb-salles.js (Salles.guichet). Gens : Perso et Profils (docs/PERSONNAGES.md). Sans eux (réseau coupé au premier
   lancement), pas de scène : la soirée continue comme avant. Passe d'un appui : Entrée, Échap, Espace, bouton A, ou le bouton à l'écran.
   ===================================================================== */
const Comptoir = (() => {
  const DUREE = { accueil: 8, ticket: 11 }, V = () => new THREE.Vector3(), v = V(), oeil = V(), vise = V(), a = V(), b = V();
  let on = '', veut = '', t = 0, tv = 0, file = [], P = {}, grp = null, casque = null, papier = null, eclair = 0, vu = false, tenue = null;
  /* ---------- les gens ---------- */
  const couleurs = () => { const S = Track.def.salle; return { c1: S.blocs[1] === 0xf0dcae ? S.blocs[0] : S.blocs[1], c2: 0x1b2130, c3: S.blocs[0] === 0xb3202c ? 0xf0dcae : S.blocs[0] }; };
  const caissier = () => { const f = Track.lieuId.length % 2 === 0; return { sexe: f ? 'f' : 'h', age: f ? 34 : 27, cheveux: f ? 'queue' : 'court', chev: f ? 'roux' : 'brun', barbe: f ? 0 : 0.5, tenue: { type: 'polo', c1: 0x23272f, c2: tenue.c1, pant: 0x2a2f3a }, acc: [{ type: 'badge' }] }; };
  /* tenue prêtée : la même pour tous, aux couleurs de la salle ; dans une salle, on vient à tout âge */
  function client(G, c, i) {
    const moi = c === G.player, L = moi ? Profils.joueur(G.career, 'kart', { casque: false }) : Profils.pilote('kart', c.id, { nom: c.name, age: 17 + ((c.id * 13 + 5) % 34), c1: c.color });
    L.age = Math.max(16, L.age || 19); if (!moi) delete L.taille; L.coiffe = ''; L.acc = []; L.tenue = { type: i % 2 && !moi ? 'pilote_ouverte' : 'pilote', motif: 0, c1: tenue.c1, c2: tenue.c2, c3: tenue.c3, sous: 0x2a2f3a, num: moi ? null : c.num }; return L;
  }
  const lePremier = (G) => G.order.filter((c) => !c.absent && (!c.gone || c.finished)).slice(0, 3);
  function distribution(G) {
    tenue = couleurs(); const L = [['caisse', caissier()]];
    if (veut === 'accueil') { L.push(['moi', client(G, G.player, 0)]); const r = G.cars.filter((c) => !c.absent && c !== G.player); L.push(['r1', client(G, r[1] || r[0], 1)], ['r2', client(G, r[3] || r[0], 2)]); }
    else { const top = lePremier(G); top.forEach((c, i) => L.push([c === G.player ? 'moi' : 'p' + (i + 1), client(G, c, i)])); if (!top.includes(G.player)) L.push(['moi', client(G, G.player, 0)]); P.rangs = top.map((c, i) => (c === G.player ? 'moi' : 'p' + (i + 1))); }
    return L;
  }
  /* on se prépare : le corps se charge, puis une personne à la fois (30 à 80 ms chacune), derrière l'écran de chargement ou après l'arrivée */
  function prevoir(G, quoi) { vide(); if (!Salles.on() || !Salles.guichet || G.netRun || Duo.on) return; veut = quoi; vu = false; tv = 0; const moi = veut; Perso.load().then((ok) => { if (veut === moi && ok) { Perso.fin(G.sceneryLevel() >= 1); file = distribution(G); grp = new THREE.Group(); G.scene.add(grp); } else if (!ok) veut = ''; }).catch(() => { veut = ''; }); }
  function batir(G) {
    if (!veut || !grp || !file.length) return; const [k, L] = file.shift(), p = P[k] = Perso.make(L); p.lod(G.sceneryLevel() >= 3 ? 0 : G.sceneryLevel() >= 1 ? 1 : 2); if (G.sceneryLevel() < 2) p.ombre(false); p.root.visible = false; grp.add(p.root);
    if (!file.length) { if (veut === 'accueil') casque = unCasque(); else papier = ticket(G); vu = true; }
  }
  /* l'écran de chargement reste tant que l'accueil n'est pas prêt. Trois secondes au plus pour que les corps arrivent (au-delà, on part sans lui),
     comptées depuis la première image dessinée : la construction de la salle ne compte pas */
  function attend(G) { if (veut !== 'accueil' || vu || on) return false; if (!tv) tv = performance.now(); if (!file.length && performance.now() - tv > 3000) { vide(); return false; } batir(G); return !vu; }
  const unCasque = () => { const h = new THREE.Group(); h.add(Coiffes.casque({ x: 0.078, z: 0.098, cz: 0, y: 0, top: 0.115 }, 1.06, { type: 'integral', c1: tenue.c1, c2: tenue.c3, c3: tenue.c2, motif: 1, leve: 0.3 })); grp.add(h); h.visible = false; return h; };
  function ticket(G) {
    const S = G.soir, c = document.createElement('canvas'), W = c.width = 300, H = c.height = 430, g = c.getContext('2d'), R = G.report && G.report.soir, laps = R ? R.laps : (S ? S.laps : []).concat(G.player.bestLap), rec = Soiree.record(Track.lieuId), tm = (x) => (isFinite(x) && x > 0 ? fmtTime(x) : '–'), rk = G.player.out ? 0 : G.order.filter((x) => !x.absent).indexOf(G.player) + 1;
    g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, W, H); g.fillStyle = '#16181d'; g.textAlign = 'center'; g.font = 'bold 25px "Courier New",monospace'; g.fillText(T(Track.def.name).toUpperCase().slice(0, 19), W / 2, 44); g.font = '17px "Courier New",monospace'; g.fillText('- - - - - - - - - - - - -', W / 2, 70);
    laps.slice(0, 3).forEach((x, i) => { g.textAlign = 'left'; g.font = '20px "Courier New",monospace'; g.fillText(T(SOIR.steps[i]), 22, 112 + i * 40); g.textAlign = 'right'; g.font = 'bold 22px "Courier New",monospace'; g.fillText(tm(x), W - 22, 112 + i * 40); });
    g.fillRect(22, 222, W - 44, 2); g.textAlign = 'left'; g.font = 'bold 26px "Courier New",monospace'; g.fillText(T('Finale'), 22, 262); g.textAlign = 'right'; g.fillText(rk ? ord(rk) : T('Abandon'), W - 22, 262); g.textAlign = 'center'; g.font = '17px "Courier New",monospace'; g.fillText(T('Record de la salle'), W / 2, 312); g.fillText(tm(rec.t) + '  ' + String(rec.name).slice(0, 18), W / 2, 338);
    for (let x = 40, k = 0; x < W - 44; k++) { const w = 1 + ((k * 7 + 3) % 4); if (k % 2 === 0) g.fillRect(x, 362, w, 42); x += w + 1; }
    const tx = Miroir.suivi(c, srgbTex(new THREE.CanvasTexture(c))); tx.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.3), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide, fog: false })), q = new THREE.Group(), bo = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.26), new THREE.MeshLambertMaterial({ color: 0x22262e }));
    bo.position.y = 0.08; q.add(bo, m); q.userData.papier = m; m.userData.plain = true; q.visible = false; grp.add(q); return q;
  }
  function vide() { if (grp) { for (const k in P) if (P[k] && P[k].dispose) P[k].dispose(); if (grp.parent) grp.parent.remove(grp); grp.traverse((o) => { if (o.isMesh && o.geometry && !o.isSkinnedMesh) o.geometry.dispose(); }); } grp = casque = papier = null; P = {}; file = []; veut = ''; }
  /* ---------- la scène ---------- */
  /* place quelqu'un devant ou derrière le comptoir ; x vers la droite de la salle, z vers le caissier ; vers : le point regardé */
  function pose(k, x, z, cap, g, o) { const p = P[k], C = Salles.guichet; if (!p) return null; p.root.visible = true; p.root.position.set(C.x + x, C.y, C.z + z); p.root.rotation.y = cap; p.geste(g, o); p.fade = 1; p.update(0.01); return p; }
  const tourne = (p, cap, dt) => { if (p) p.root.rotation.y += normAngle(cap - p.root.rotation.y) * (1 - Math.exp(-dt * 5)); };
  const yeux = (p, q) => { if (p && q) { q.B = q.B || V(); q.root.updateMatrixWorld(true); q.bones.head.getWorldPosition(q.B); q.B.y += 0.08; p.regarde(q.B); } };
  function start(G) {
    if (!vu || !veut || !Salles.guichet) return false; on = veut; t = 0; eclair = 0; const C = Salles.guichet; if (C.gens) C.gens.visible = false;
    if (on === 'accueil') {
      pose('caisse', 0.1, 0.78, Math.PI, 'parle').visage({ sourire: 0.5 }).parle(1); pose('moi', -0.42, -0.85, 0.3, 'ecoute').visage({ sourire: 0.3 }); pose('r1', -2.1, -0.75, 1.1, 'bras_croises'); pose('r2', -3.3, -1.05, 0.9, 'ecoute');
      casque.visible = true; casque.position.set(C.x - 0.15, C.y + 1.29, C.z - 0.1); casque.rotation.set(0, Math.PI + 0.5, 0); yeux(P.moi, P.caisse); yeux(P.caisse, P.moi);
      titre(T(HT('ACCUEIL', 'FRONT DESK')), T(HT('Casque et combinaison prêtés. Ton kart : {k}', 'Helmet and suit on loan. Your kart: {k}'), { k: T(Soiree.tirage(G.qm, 0)[0]) }), T(HT('EN PISTE ▸', 'TO THE TRACK ▸')));
    } else {
      G.applyScene(Salles.sky(G.raceSky(), true)); pose('caisse', 0.9, 0.78, Math.PI, 'pouce').visage({ sourire: 0.8 });
      const R = P.rangs, X = [0, -0.85, 0.85]; R.forEach((k, i) => pose(k, X[i], -1.0 - (i ? 0.12 : 0), Math.PI + X[i] * 0.25, i ? 'boit' : 'acclame', { saut: 0.03 }).visage({ sourire: 0.9 })); if (!R.includes('moi')) pose('moi', 1.75, -0.95, Math.PI - 0.5, 'boit').visage({ sourire: 0.4 });
      papier.visible = true; papier.position.set(C.x + 1.55, C.y + 1.16, C.z - 0.05); papier.rotation.y = Math.PI;
      const top = lePremier(G), me = top.includes(G.player); titre(top[0] === G.player ? T(HT('SOIRÉE GAGNÉE !', 'YOU WON THE NIGHT!')) : T(HT('AU COMPTOIR', 'AT THE COUNTER')), top.map((c, i) => (i + 1) + '. ' + (c === G.player ? T('Toi') : c.tag || c.name)).join('  ·  ') + (me ? '' : '  ·  ' + T('Toi') + ' : ' + (G.player.out ? T('Abandon') : ord(G.order.filter((c) => !c.absent).indexOf(G.player) + 1))), T('RÉSULTATS ▸'));
    }
    document.body.classList.add('podium', 'comptoir'); $('podBar').classList.add('on'); if (Cockpit.set) Cockpit.set(G, null); if (on === 'ticket' && P.rangs[0] === 'moi') Sound.chime(); return true;
  }
  function titre(h, s, go) { $('podTitle').textContent = h; $('podList').innerHTML = '<div class="pd pc">' + escH(s) + '</div>'; $('podGo').textContent = go; }
  function end() {
    if (!on) return; const C = Salles.guichet; on = ''; document.body.classList.remove('podium', 'comptoir'); $('podBar').classList.remove('on'); if (C && C.gens) C.gens.visible = true; vide(); ChaseCam.snap(); if (Game.camera) { Game.camera.fov = 58; Game.camera.updateProjectionMatrix(); }
  }
  /* une image ; vrai tant que la course doit attendre (l'accueil) */
  function frame(G, dt) {
    if (!on) return false; const t0 = t, C = Salles.guichet, at = (x) => t0 < x && t >= x; t += dt; if (t > DUREE[on] || !C) { end(); return false; }
    const f = (x, y, z, o) => o.set(C.x + x, C.y + y, C.z + z), k = (t1, t2) => smooth01((t - t1) / (t2 - t1));
    if (on === 'accueil') {
      if (at(1.7)) { P.caisse.parle(0); P.caisse.geste('tient_devant', { objet: false, large: 0.13, y: -0.3 }); }
      if (at(3)) { grp.remove(casque); P.moi.tient(casque, 'L', [0.02, 0.11, 0.1], [0, 0, 0]); casque.rotation.set(-0.3, 0.4, 0); P.moi.geste('casque_bras'); P.caisse.geste('pointe'); P.moi.regarde(null); }
      if (at(4.4)) { P.moi.visage({ sourire: 0.8 }); P.caisse.geste('salue'); P.caisse.visage({ sourire: 0.8 }); }
      if (t > 1.7 && t < 3) { P.caisse.entre(v); casque.position.lerp(v, 1 - Math.exp(-dt * 6)); }
      if (t > 3.2) tourne(P.moi, Math.PI * 0.8, dt);
      f(lerp(2.5, 1.5, k(0, 3.4)), 1.62, lerp(-1.75, -2.35, k(0, 3.4)), a); f(lerp(1.5, 0.35, k(3.3, 6)), 1.56, -2.6, b); oeil.lerpVectors(a, b, k(3.3, 6)); f(-0.25, 1.32, lerp(0, -0.7, k(3.2, 5.5)), vise);
    } else {
      const p = papier.userData.papier, s = smooth01((t - 0.3) / 1.5); p.position.set(0, 0.16 + 0.15 * s, 0); p.scale.y = Math.max(0.02, s); p.position.y = 0.16 + 0.15 * s; p.rotation.x = -0.12;
      if (t < 2.7) { f(1.55 - 0.16 * k(0, 2.7), 1.62, -0.78, oeil); f(1.55, 1.44, -0.05, vise); }
      else { const seul = P.rangs.includes('moi') ? 0 : 1; f(lerp(-0.7, 0.35 + 0.25 * seul, k(2.7, 10)), 1.6, -3.05 - 0.45 * seul + 0.25 * k(2.7, 7), oeil); f(0.05 + 0.45 * seul, 1.28, -0.7, vise); }          // hors des trois premiers, tu es à leur droite : la vue recule pour te garder
      if (at(5.4)) { P[P.rangs[0]].geste('boit'); for (const q of P.rangs.slice(1)) P[q].geste('leve', { objet: false }); }
      if (at(7.4)) for (const q of P.rangs) P[q].geste(q === P.rangs[0] ? 'poing' : 'applaudit');
      if ((G.qm && G.qm.photo || (G.report && G.report.soir && G.report.soir.photo)) && at(6.6)) { eclair = 1; if (Sound.beep) Sound.beep(1900, 0.05, 0.1); }
    }
    for (const q in P) if (P[q] && P[q].update) P[q].update(dt);
    const cam = G.camera, mur = Math.max(1, 1.25 / Math.max(0.5, cam.aspect || 1.7)); cam.position.copy(oeil); cam.lookAt(vise); const fv = Math.min(78, 44 * mur); if (Math.abs(cam.fov - fv) > 0.1) { cam.fov = fv; cam.updateProjectionMatrix(); } if (cam.near > 0.2) { cam.near = 0.2; cam.updateProjectionMatrix(); cam.userData.tvNear = true; }
    if (eclair > 0) eclair = Math.max(0, eclair - dt * 2.5); voile();
    return on === 'accueil';
  }
  function voile() { let F = $('cptFlash'); if (!F) { if (!eclair) return; F = document.createElement('div'); F.id = 'cptFlash'; document.body.appendChild(F); } F.style.opacity = eclair; }
  /* la vue, les ombres et le son suivent la scène */
  function suit(G) { G.sky.position.copy(G.camera.position); G.followView(0); }
  /* avant le pas de course : pendant l'accueil, les essais attendent */
  function tient(G, dt) {
    if (!on && veut === 'accueil') { if (vu) start(G); else vide(); }
    if (on !== 'accueil') return false; Input.update(dt); frame(G, dt); suit(G); Sound.update(G.player, G.cars, false, false, null); return true;
  }
  function apres(G, dt) { if (on === 'ticket') { frame(G, dt); if (on) suit(G); } }
  /* après l'arrivée de la finale : les gens se préparent, un toutes les demi-secondes, puis la scène s'ouvre */
  function arrivee(G) {
    const R = G.race, Q = G.qm; if (R.state !== 'finished' || G._podDone || Replay.on.v) return;
    if (Q.step !== 2) { if (R.endT > 2.6) G._podDone = true; return; }          // manches 1 et 2 : pas de scène, les résultats s'ouvrent (avant : rien ne s'ouvrait, la soirée restait bloquée à la première arrivée)
    if (R.endT > 0.5 && !Q.cpt) { Q.cpt = 1; prevoir(G, 'ticket'); } if (G.time - (Q.cptT || 0) > 0.35) { Q.cptT = G.time; batir(G); }
    if (R.endT > 2.8 && vu) { G._podDone = true; start(G); } else if (R.endT > 6) { G._podDone = true; vide(); }
  }
  return { prevoir, tient, apres, arrivee, batir, attend, start, frame, end, get on() { return on; }, get pret() { return vu; }, get t() { return t; } };
})();
{ const go = $('podGo'); if (go) go.addEventListener('pointerdown', () => Comptoir.end());
  window.addEventListener('keydown', (e) => { if (Comptoir.on && (e.code === 'Escape' || e.code === 'Space')) { e.preventDefault(); e.stopPropagation(); Comptoir.end(); } }, true); }

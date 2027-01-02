'use strict';
/* =====================================================================
   15zk. AUDIT 7 : FINITIONS
   - écran de chargement : en Hyper Max, construire la course et préparer les effets prend 2 à 3 s ; l'écran restait figé sur le menu.
     Un écran « Chargement » s'affiche dès l'appui (avant le gros calcul), les effets sont préparés derrière lui, et le compte à rebours
     des feux ne démarre qu'une fois la course affichée ;
   - départ arrêté à feux libres (option) : la voiture n'est plus bloquée par le feu rouge ; partir avant l'extinction = faux départ,
     puni d'un passage par les stands (comme en vrai) ;
   - sous voiture de sécurité, personne ne double : les IA gardent leurs distances avec la voiture de devant, et le joueur aussi
     avec l'aide « Pas de dépassement sous voiture de sécurité » (sinon il doit rendre la place, ou c'est la pénalité) ;
   - caméra TV et replay : un poteau ou un pilier juste devant l'objectif cachait la moitié de l'image ; ce qui est à moins de
     quelques mètres de l'objectif n'est plus dessiné (les voitures filmées sont toujours bien plus loin).
   ===================================================================== */
const Loader = (() => {
  let el = null, busy = false, input = false, test = false, hold = 0, safety = 0, armed = false;
  const mark = () => { input = true; setTimeout(() => { input = false; }, 0); };          // vrai pendant le traitement d'un appui (souris, doigt, clavier)
  window.addEventListener('pointerdown', mark, true); window.addEventListener('keydown', mark, true);
  const TIPS = [
    'Échap ou P : pause et plan du prochain arrêt (pneus, carburant au litre, appui, pression).',
    'Le menu rapide (flèches, croix ou bouton MENU) demande l\'arrêt et règle ce que fera l\'équipe ; dans la voie, E met le limiteur.',
    'C : changer de caméra (poursuite, capot, cockpit, TV, hélicoptère).',
    'Jaune local : ralentis et ne double pas dans le secteur ; les commissaires travaillent.',
    'Sous voiture de sécurité, on garde sa place : dépasser coûte une pénalité.',
    'En simulation, l\'essence pèse : un plein complet te rend plus lent dans les virages.',
    'Feux libres (Réglages, Course) : un départ anticipé se paie d\'un passage par les stands.',
    'Pneus froids après un arrêt : un tour pour les mettre en température.',
    'L\'aspiration : colle-toi derrière une voiture en ligne droite pour gagner de la vitesse.',
    'Entrée deux fois : recommencer la course en cours.'
  ];
  function dom() {
    if (el) return el;
    el = document.createElement('div'); el.id = 'raceLoad'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<div class="rlBox"><div class="rlLogo">OVALIA</div><div class="rlSpin" aria-hidden="true"></div><h2 id="rlTitle"></h2><div class="rlSub" id="rlSub"></div><div class="rlBar" aria-hidden="true"><i></i></div><div class="rlTip" id="rlTip"></div></div>';
    document.body.appendChild(el); return el;
  }
  function fill(G, pre) {
    const q = Save.quick && Save.quick.last, tr = pre && q && TRACKS[q.track] ? TRACKS[q.track] : Track.def, k = pre && q && CAT[q.cat] ? CAT[q.cat] : null;
    $('rlTitle').textContent = tr && tr.name ? T(tr.name) : T('Chargement de la course…');
    $('rlSub').textContent = T('Chargement de la course…') + (k ? ' · ' + T(k.name) : '');
  }
  function show(G, pre) {
    dom(); fill(G, pre); $('rlTip').textContent = T('Astuce') + ' · ' + T(TIPS[(Math.random() * TIPS.length) | 0]);
    el.classList.add('on'); busy = true; clearTimeout(safety); safety = setTimeout(() => hide(G), 6000);
  }
  function hide(G) { if (el) el.classList.remove('on'); busy = false; armed = false; test = false; hold = 0; if (G) G._loadHold = false; clearTimeout(safety); }
  /* programmes et textures de toute la scène, même de ce qui est encore caché (mécaniciens, pluie, effets). En Hyper et dans le
     rétroviseur, la scène est dessinée dans une image de travail : la carte graphique y a besoin d'autres programmes que pour l'écran
     (avant : préparés seulement pour l'écran, donc refaits en pleine course) */
  let tgt = null;
  function prepare(G) {
    const R = G.renderer, post = Post.wanted(G), was = R.getRenderTarget();
    if (!post) R.compile(G.scene, G.camera);
    if (post || G.profile.opt.mirror !== 2) { tgt = tgt || new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); R.setRenderTarget(tgt); try { R.compile(G.scene, G.camera); } finally { R.setRenderTarget(was); } }
    const seen = new Set();
    G.scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'alphaMap', 'emissiveMap', 'normalMap']) { const t = m[k]; if (t && t.isTexture && t.image && !t.isRenderTargetTexture && !seen.has(t)) { seen.add(t); R.initTexture(t); } } });
  }
  /* après la construction : on prépare les effets (compilation) derrière l'écran, puis 3 images dessinées avant de le retirer */
  function after(G) {
    if (armed) return; armed = true; G._loadHold = true; hold = 3; if (el) fill(G, false);
    if (Paquets.enCours) {          // les fichiers de cette course arrivent (00a-paquets.js) : l'écran reste, puis les voitures sont construites
      test = true; clearTimeout(safety); safety = setTimeout(() => { hide(G); G.toast(T('Connexion lente : la fin du chargement se fait pendant la course.'), 4000); }, 20000);
      Paquets.calme().then(() => { if (armed) { test = false; clearTimeout(safety); safety = setTimeout(() => hide(G), 6000); suite(G); } }); return;
    }
    suite(G);
  }
  function suite(G) {
    requestAnimationFrame(() => { try { if (G.renderer && G.scene && G.camera) prepare(G); if (G.podiumPrepAll) G.podiumPrepAll(); } catch (e) {} try { FarBody.warm(G); } catch (e) { console.warn('voitures lointaines', e); } try { warmDents(G.cars); } catch (e) { console.warn('bosses', e); } });
    if (G.benchDue()) {          // une seule fois : l'écran reste le temps du test, puis les effets du niveau retenu sont préparés
      test = true; clearTimeout(safety); safety = setTimeout(() => hide(G), 15000); if (el) $('rlSub').textContent = T('Réglage de l\'image pour ton appareil (une seule fois)…');
      requestAnimationFrame(() => G.benchFirst().then(() => { if (armed) prepare(G); }).catch((e) => OVALIA_JOURNAL.add('banc graphique : ' + e.message, '15zk-finitions.js')).finally(() => { test = false; hold = Math.max(hold, 3); }));
    }          // R9 : la célébration d'arrivée aussi
  }
  /* exécute fn après avoir affiché l'écran (deux images : il est vraiment peint avant le gros calcul) */
  function run(G, fn) {
    show(G, true);
    requestAnimationFrame(() => requestAnimationFrame(() => { try { fn(); } catch (e) { hide(G); throw e; } after(G); }));
  }
  function frame(G) { if (armed && !test && hold > 0 && !(hold === 1 && Comptoir.attend(G)) && --hold === 0) hide(G); }          // soirée en salle : les gens de l'accueil d'abord
  return { run, show, after, hide, frame, get input() { return input; }, get busy() { return busy; } };
})();

{
  const G = Game;
  /* ---------- écran de chargement : les boutons qui lancent une course ---------- */
  for (const name of ['quickGo', 'onAgain', 'onStart', 'restartRace', 'goHome', 'careerContinue', 'afterSeason', 'startSpecial']) {
    const f = G[name]; if (typeof f !== 'function') continue;
    G[name] = function () { const a = arguments; if (Loader.input && !Loader.busy) { Loader.run(this, () => f.apply(this, a)); return; } return f.apply(this, a); };
  }
  /* un lancement avec quelque chose à faire juste avant ou juste après : le tout derrière l'écran de chargement. Les boutons ci-dessus
     attendent que l'écran soit peint : ce qui suivait leur appel passait donc avant eux (« Retour à l'éditeur » finissait à l'accueil ;
     les coupes de la carrière prenaient la manche et le classement des coupes de l'écran Défis) */
  G.loaded = function (fn) { if (Loader.input && !Loader.busy) Loader.run(this, fn); else fn(); };
  /* R8 : appelés au début et à la fin de Game.startRace (avant : surcouche) */
  G.loaderStart = function () { if (Loader.input && !Loader.busy) Loader.show(this, false); };          // autre chemin (Entrée ×2…) : l'écran couvre au moins la préparation des effets
  G.finStart = function () {
    const p = this.player; if (p) { p._jump = false; p._gx = null; p._jumpT = null; }
    for (const c of this.cars) if (c.ghostT) { c.ghostT = 0; if (!c.gone) c.group.visible = true; }
    if (!this.fond) { Paquets.charge(...Paquets.course(Podium.discOf(this))); if (!Loader.busy && Paquets.enCours) Loader.show(this, false); }
    if (Loader.busy) Loader.after(this);
  };
  const rd = G.render; G.render = function () { const r = rd.apply(this, arguments); Loader.frame(this); return r; };

  /* ---------- caméra TV : une régie qui voit vraiment la voiture ----------
     Avant : un poste tous les 300 m, 9 m derrière le mur et à 9 m de haut, c'est-à-dire DANS les tribunes (et derrière les immeubles en
     ville) ; mesuré par lancer de rayon caméra → voiture, la voiture filmée était cachée 28 % du temps sur l'ovale, 47 % en ville
     (tribunes, mâts d'éclairage de 18 m pile dans l'axe, immeubles à l'intérieur des virages).
     Maintenant chaque poste a trois positions (nacelle haute au-dessus des tribunes et des mâts, bas au bord de la piste, intérieur
     du circuit) ; la ligne de vue est vérifiée par tranche de 30 m de piste (résultat gardé ; une mesure par image, trois quand il faut changer de poste) et la régie
     coupe vers un poste qui voit la voiture, ou vers l'hélicoptère si aucun ne la voit. */
  const RC = new THREE.Raycaster(), VA = new THREE.Vector3(), VB = new THREE.Vector3(), PJ = { s: 0, lat: 0 }, BK = 30;
  let statics = null, staticsOf = null; const seen = new Map();
  const staticList = () => {
    const env = G.envGroup; if (statics && staticsOf === env) return statics;
    statics = []; staticsOf = env; seen.clear();
    if (env) env.traverseVisible((o) => { if (!o.isMesh || !o.geometry) return; const m = o.material; if (m && !Array.isArray(m) && (m.depthWrite === false || (m.transparent && m.opacity < 0.6))) return; statics.push(o); });
    return statics;
  };
  BCam.build = function () {
    const n = Math.max(6, Math.round(Track.total / 300)) * 3, f = {}, gnd = typeof groundAt === 'function' ? groundAt : null; this.nodes = [];          // un poste tous les ~100 m : un sur trois est un poste principal, les autres servent quand il ne voit rien
    const onRoad = (x, z, el) => { Track.project(x, z, PJ, null, el); return Math.abs(PJ.lat) < Track.HW + 3; };          // jamais une caméra posée sur une autre partie du circuit
    for (let i = 0; i < n; i++) {
      const s = i * Track.total / n - Track.halfL; Track.frame(s, f); const el = Track.elevAt(s), alt = [];
      const put = (lat, h) => { const x = f.x + f.lx * lat, z = f.z + f.lz * lat; if (onRoad(x, z, el)) return; let y = Track.etages ? el + Math.min(h, Plafonds.libre(s) - 0.7) : h + el; if (gnd && !Track.etages) { const g = gnd(x, z);          // deux étages : sous la dalle ou au-dessus, jamais au toit du bâtiment
        if (isFinite(g)) y = Math.max(y, g + h * 0.7); } const p = { x, z, y }; Plafonds.dedans(p, 1); alt.push(p); };          // salle : la caméra est accrochée au mur, sous le toit
      const e = typeof Tribunes !== 'undefined' ? Tribunes.edge(s) : null, bas = Math.min(9, Track.standGap - 1.5);          // devant les tribunes, le poste bas tient entre le mur et le premier rang ; le haut passe au-dessus de leur toit
      put(Track.wallLat - 13, e ? Math.max(25, e.y + 6) : 25); put(Track.wallLat - (e ? bas : 9), 9);          // d'abord la nacelle haute (vue dégagée au-dessus des tribunes, des stands et des mâts), puis le poste bas
      if (Track.innerAt) put(Track.innerAt(s) + 7, 12);
      if (Track.etages) { put(Track.wallLat - 0.5, 2.8); put(Track.HW + 5.5, 2.8); }          // sous une dalle basse, voitures garées et piliers cachent vite : un poste tout au bord de la piste, à hauteur d'homme
      if (!alt.length) alt.push({ x: f.x + f.lx * (Track.wallLat - 9), z: f.z + f.lz * (Track.wallLat - 9), y: el + (Track.etages ? Math.min(9, Plafonds.libre(s) - 0.7) : 9) });
      this.nodes.push({ s, x: alt[0].x, z: alt[0].z, y: alt[0].y, alt, tier: i % 3 ? 1 : 0 });
    }
    this.tvNode = 0; this.trackId = Track.id; this.pick = null; seen.clear();
  };
  let budget = 0;
  /* la position ai du poste ni voit-elle la voiture (tranche de 30 m) ? null = pas encore mesuré.
     Trois rayons : le centre, puis 1 m de chaque côté si le centre est coupé ; un fil ou un poteau fin au loin ne coupe qu'un rayon
     (il reste à l'image comme dans une vraie retransmission) ; on change de poste seulement si l'obstacle cache vraiment la voiture */
  const sees = (ni, ai, car) => {
    const T = Track.total, b = Math.floor((((car.pj.s % T) + T) % T) / (Track.etages ? 8 : BK)), k = (ni * 5 + ai) * 4096 + b;          // sous une dalle, la vue change tous les 8 m
   
    if (seen.has(k)) return seen.get(k);
    if (budget <= 0) return null; budget--;
    const A = BCam.nodes[ni].alt[ai], list = staticList(), dx = car.x - A.x, dz = car.z - A.z, l = Math.hypot(dx, dz) || 1, px = -dz / l, pz = dx / l;
    VA.set(A.x, A.y, A.z);
    const hit = (o) => { VB.set(car.x + px * o, car.y + 1, car.z + pz * o).sub(VA); const L = VB.length(); if (L < 4) return false; RC.set(VA, VB.divideScalar(L)); RC.near = 1.5; RC.far = L - 3; return RC.intersectObjects(list, false).length > 0; };
    const ok = !hit(0) || (!hit(1) && !hit(-1)); seen.set(k, ok); return ok;
  };
  /* angle d'où l'hélicoptère voit la piste, par tranche de 30 m : 38°, sinon 57°, sinon 75° (presque au-dessus) ; la voiture et les 60 m devant elle */
  const elSeen = new Map(), EL = [0.671, 1, 1.3], EF = {}; let elOf = null;
  BCam.heliEl = function (car, d) {
    const list = staticList(); if (elOf !== statics) { elOf = statics; elSeen.clear(); }
    const T = Track.total, nb = Math.ceil(T / BK), b0 = Math.floor((((car.pj.s % T) + T) % T) / BK); let el = 0;
    for (let i = 0; i < 3; i++) {
      const b = (b0 + i) % nb, s = (b + 0.5) * BK, k = b * 1000 + Math.round(d); let v = elSeen.get(k);
      if (v == null) {
        const a = BCam.side({ pj: { s } }); Track.frame(s, EF); const y = Track.elevAt(s) + 1;
        const free = (e, o) => { VA.set(EF.x, y, EF.z); VB.set(Math.cos(a + o) * Math.cos(e), Math.sin(e), Math.sin(a + o) * Math.cos(e)); VA.addScaledVector(VB, d); RC.set(VA, VB.negate()); RC.near = 1; RC.far = d - 3; return !RC.intersectObjects(list, false).length; };
        v = EL.find((e) => free(e, 0) && free(e, 0.5) && free(e, -0.5)) || EL[2]; elSeen.set(k, v);
      }
      el = Math.max(el, v);
    }
    return el;
  };
  BCam.tv = function (car, cam) {
    if (!this.nodes || this.trackId !== Track.id || !this.nodes[0].alt) this.build();
    staticList(); budget = 1;          // au plus une nouvelle mesure par image (un rayon le plus souvent)
    const now = Replay.on.v ? Replay.P.t : G.time, cur = this.pick, NS = this.nodes, ds = (ni) => Track.wrapDelta(NS[ni].s, car.pj.s);
    const order = []; for (let i = 0; i < NS.length; i++) { const d = ds(i); if (d > -40 && d < 420) order.push(i); }
    order.sort((a, b) => NS[a].tier - NS[b].tier || ds(a) - ds(b));          // postes principaux d'abord (le plus proche devant), puis les postes de secours
    const valid = (pk) => !!pk && pk.car === car && (pk.heli || (ds(pk.n) > -40 && ds(pk.n) < 420));
    const find = (stop) => {          // premier poste (dans l'ordre de préférence) qui voit la voiture ; s'arrête au poste actuel si demandé
      let unknown = false; budget += 2;          // il faut changer de plan : deux mesures de plus pour trouver vite
      for (const i of order) { if (stop != null && i === stop) break; for (let a = 0; a < NS[i].alt.length; a++) { const v = sees(i, a, car); if (v === true) return { pk: { n: i, a, car, t0: now }, unknown }; if (v === null) unknown = true; } }
      return { pk: null, unknown };
    };
    const ok = valid(cur), age = ok ? now - cur.t0 : 1e9;
    let pick = ok ? cur : null;
    if (!ok || (cur.heli && age > 2.5)) {          // plan fini (voiture passée devant le poste) ou hélicoptère depuis 2,5 s : on cherche un poste
      const r = find(null);
      if (r.pk) pick = r.pk;
      else if (!ok && r.unknown && cur && cur.car === car && !cur.heli && ds(cur.n) > -150) pick = cur;          // mesures en cours : on garde un instant l'ancien plan (la voiture s'en éloigne)
      else if (!r.unknown || !ok) pick = ok && cur.heli ? cur : (r.unknown && order.length ? { n: order[0], a: 0, car, t0: now } : { heli: true, car, t0: now });
    } else if (!cur.heli) {
      const v = sees(cur.n, cur.a, car);
      if (v === false && age > 0.6) { const r = find(null); pick = r.pk || (r.unknown ? cur : { heli: true, car, t0: now }); }          // la voiture passe derrière un obstacle : on coupe (pas dans la première demi-seconde d'un plan)
      else if (age > 6) { const r = find(cur.n); if (r.pk) pick = r.pk; }          // un poste préféré la voit de nouveau (après 6 s de plan)
    }
    if (pick.heli) { this.pick = pick; cam.userData.tvNear = false; if (cam.near !== 0.5) { cam.near = 0.5; cam.updateProjectionMatrix(); } this.heli(car, cam, Replay.on.v ? Replay.P.t : performance.now() / 1000); return; }          // aucun poste ne la voit : plan d'hélicoptère
    this.pick = pick; this.tvNode = pick.n;
    const A = this.nodes[pick.n].alt[pick.a];
    cam.position.set(A.x, A.y, A.z); cam.lookAt(car.x, car.y + 1, car.z);
    const d = Math.hypot(car.x - A.x, car.z - A.z, (car.y - A.y) * 0.5), fov = clamp(2 * Math.atan(10 / Math.max(d, 25)) * 180 / Math.PI, 12, 60);      // zoom : la voiture garde une taille à peu près constante
    const nn = clamp(d * 0.3, 0.5, 12);          // ce qui frôle l'objectif (poteau, grillage) n'est pas dessiné
    if (Math.abs(cam.fov - fov) > 0.15 || Math.abs(cam.near - nn) > 0.25) { cam.fov = fov; cam.near = nn; cam.updateProjectionMatrix(); }
    cam.userData.tvNear = true;
  };

  /* ---------- départ libre : faux départ ---------- */
  const freeStart = (G2) => !!(G2.profile && G2.profile.opt.startLock === 1 && Starts.arrested(G2.startMode) && !G2.special && Sport.of(G2).chrono && !(typeof Tuto !== 'undefined' && Tuto.on) && !G2.avantOpen && !G2.intro && !G2.paused && !(G2.race && G2.race.redGrid));          // avant-course, présentation télé, choix du drapeau rouge : voiture verrouillée sur sa place
  Rules.WHY.jump = 'faux départ';
  const gi = G.init; G.init = function () {
    const r = gi.apply(this, arguments); if (!r && r !== undefined) return r;
    const pc = this.playerCtrl, self = this;
    this.playerCtrl = function (car, dt) {
      const R = self.race;
      if ((R.state === 'grid' || R.state === 'countdown') && car === self.player && (self.avantOpen || self.intro || R.redGrid)) {          // écran d'avant-course ou présentation : on ne roule pas derrière
        car.thr = 0; car.brk = 0; car.hold = true; car._bh = true; car._gx = null; car._jump = false; car._jumpD = 0; return;
      }
      if ((R.state === 'grid' || R.state === 'countdown') && freeStart(self) && car === self.player) {
        if (car._gx == null) { car._gx = car.x; car._gz = car.z; car._gs = car.pj.s; car._glat = car.pj.lat; car._gd = car.dist; car._jumpD = 0; }
        const st = R.state; R.state = 'green'; try { pc(car, dt); } finally { R.state = st; }          // les commandes passent : rien ne retient la voiture au feu rouge
        // audit 8 : frein + gaz = la voiture reste sur place et garde ses tours ; on lâche le frein à l'extinction (frein de parking : à
        // l'arrêt, le frein seul passerait la marche arrière)
        const bh = (Input.state.brake || 0) > 0.5; if (bh) { car.thr = 0; car.brk = 0; car.hold = true; car._bh = true; } else if (car._bh) { car.hold = false; car._bh = false; }
        car._jumpD = Math.max(car._jumpD || 0, Track.wrapDelta(car.pj.s, car._gs));          // N-A6 : avance longitudinale signée, pas le déplacement euclidien
        if (!car._jump && car._jumpD > 0.25) {          // audit 8 : 0,25 m, comme un capteur de grille (avant 0,9 m : 0,3 s d'avance passaient inaperçues)
          car._jump = true; car._jumpT = self.time; self.flagBanner = { txt: T('FAUX DÉPART'), cls: 'red', until: self.time + 2.4 }; { const E = Rules.era(self); self.toast(E && E.pen !== 'sec' ? T('Faux départ ! Tu seras puni') : T('Faux départ ! {s} s de pénalité (plus si tu avances encore)', { s: Rules.PEN.jump }), 3000); }          // A19 : le message annonce le barème, pas un forfait
        }
        return;
      }
      return pc(car, dt);
    };
    if (this.player && this.player.ctrl === pc) this.player.ctrl = this.playerCtrl;
    return r;
  };
  /* le bandeau des feux passait devant celui du faux départ : on le montre 1,6 s, puis les feux reviennent */
  G.jumpHud = function () {          // R8 : appelé par Game.updateHud
    const p = this.player, R = this.race;
    if (p && p._jumpT != null && this.time - p._jumpT < 1.6 && (R.state === 'grid' || R.state === 'countdown')) this.setBanner(T('FAUX DÉPART'), 'red');
  };
  const ef = G.endFormation; if (ef) G.endFormation = function () { const r = ef.apply(this, arguments); const p = this.player; if (p) { p._gx = null; p._jump = false; } return r; };

  /* ---------- sous voiture de sécurité : on garde sa place ---------- */
  const passable = (c) => c.gone || c.out || c.pit || c.absent || c.finished || Math.hypot(c.vx, c.vz) < 9 || (c.stillT || 0) > 0.3 || c.dmg >= 70;          // accidentée, arrêtée, au ralenti : on peut la passer
  const ru = Rules.update; Rules.update = function (G2, dt) {
    ru.call(this, G2, dt);
    const R = G2.race; if (R.flag !== 'yellow' || !R.cphase || R.red || R.rolling) return;          // départ lancé : 15n-race.js tient déjà chaque voiture dans sa file (double file) ; imposer ici la file indienne étirait la grille, puis accordéon et chocs au départ (mesuré : gros chocs au 1er tour en Indy 0 → 4, super-modifiés 0 → 6)
    const run = G2.order.filter((c) => !c.gone && !c.out && !c.pit && !c.absent), one = R.cphase !== 'restart' || this.singleFile(G2);
    const helper = G2.profile && G2.profile.opt.scHold !== 0;
    for (let i = 1; i < run.length; i++) {
      const c = run[i]; if (!c.ai && !helper) continue;          // le joueur (et les joueurs 2 à 4) : avec l'aide seulement
      let k = i - (one ? 1 : 2); while (k >= 0 && passable(run[k])) k--;
      if (k < 0) continue;
      const f = run[k], gap = f.dist - c.dist; if (gap > 70 || gap < -3) continue;
      const cap = Math.max(5, Math.hypot(f.vx, f.vz) + (gap - 11) * 0.55);          // ~11 m derrière, à la vitesse de celle de devant
      if (!c.capV || cap < c.capV) c.capV = cap;
    }
  };

  /* ---------- jaune local : les IA ne se doublent plus dans le secteur ----------
     Avant : dans le secteur, chaque IA était seulement bridée à 72 % de sa vitesse de pointe ; une IA plus rapide dépassait quand même
     celle de devant (seul le joueur était puni) : mesuré, les dépassements se faisaient à l'entrée du secteur, sur des voitures déjà
     ralenties. Maintenant, dès 100 m avant le secteur et jusqu'à sa sortie, une IA reste derrière la voiture qui la précède sur la piste
     (retardataire comprise), sauf si celle-ci est accidentée, arrêtée, au ralenti ou impliquée dans l'incident. Appelé après
     Incidents.update, qui remet chaque image la limite du secteur ; avant le secteur, la limite posée ici est rendue à l'image suivante.
     L'IA (10-ai.js) lit _yh et _zcap : elle freine vraiment jusqu'à la vitesse imposée et ne tente plus de dépassement. */
  function yellowHold(G2) {
    for (const c of G2.cars) if (c._yh) { if (c.capV === c._yh) c.capV = c._yhPrev; c._yh = 0; }
    const R = G2.race, D = G2.curDisc, Z = Incidents.zones.filter((z) => !z.end && z.flag !== 'none' && z.flag !== 'sc');
    if (!Z.length || R.state !== 'green' || R.flag === 'yellow' || R.red || R.single || Incidents.vsc || (D && D.id === 'derby')) { for (const c of G2.cars) c._yhF = null; return; }
    const free = (c) => passable(c) || Math.abs(c.pj.lat) > Track.apronLat + 0.5 || Track.inPit(c.pj.s, c.pj.lat) || Z.some((z) => z.cars.includes(c));
    for (const c of G2.cars) {
      if (!c.ai || free(c) || !(Incidents.zoneAt(c.pj.s) || Incidents.zoneAt(c.pj.s + 100))) { c._yhF = null; continue; }
      let f = null, best = 40;
      const pf = c._yhF;          // la voiture suivie jusqu'ici : si on est arrivé à sa hauteur (entrés côte à côte), on lui rend la place au lieu de finir de la doubler
      if (pf && !free(pf) && pf._yhF !== c) { const ds = Track.wrapDelta(pf.pj.s, c.pj.s); if (ds > -6 && ds <= 0) { f = pf; best = ds; } }
      if (!f) for (const o of G2.cars) { if (o === c || free(o) || o._yhF === c) continue; const ds = Track.wrapDelta(o.pj.s, c.pj.s); if (ds > 0 && ds < best) { best = ds; f = o; } }
      c._yhF = f;
      if (!f) continue;
      const cap = Math.max(6, Math.hypot(f.vx, f.vz) + (best - 9) * 0.6);          // ~9 m derrière, à la vitesse de celle de devant
      if (!c.capV || cap < c.capV) { c._yhPrev = c.capV; c.capV = cap; c._yh = cap; }
    }
  }

  /* ---------- touche R (replacer la voiture) ----------
     Avant : la voiture était posée arrêtée au milieu de la piste (écart ±6 m), à tout moment : mesuré, sur l'ovale et le petit ovale
     elle se faisait percuter par le peloton (jusqu'à 100 % de dégâts) ; pendant un arrêt aux stands, R la sortait de la voie en
     plein service ; rien n'empêchait d'appuyer en boucle.
     Maintenant : pas dans la voie des stands ni pendant un arrêt, une fois toutes les 3 s, posée au bord de la piste du côté où
     elle est sortie, et « fantôme » 3 s (elle clignote, les autres la traversent) le temps de repartir. */
  const rp = G.replacePlayer; G.replacePlayer = function () {
    const c = this.player, R = this.race; if (!c || c.gone || c.out || Replay.on.v) return;
    if (!(R.state === 'green' || R.state === 'qualy' || R.state === 'finished')) return;          // sur la grille : rien à replacer
    if (c.pit || Track.inPit(c.pj.s, c.pj.lat)) { this.toast(T('Impossible dans la voie des stands'), 1400); return; }
    if (c._rT != null && c._rT > this.time) c._rT = null;          // l'horloge repart de 0 à chaque course
    if (this.time - (c._rT == null ? -9 : c._rT) < 3) return;
    c._rT = this.time;
    const e = Math.max(1.5, Track.HW - 1.8), side = c.pj.lat >= 0 ? 1 : -1, lat = Math.abs(c.pj.lat) > e - 2 ? side * e : c.pj.lat;
    c.pj.lat = lat; rp.call(this); c.place(c.pj.s, lat); ChaseCam.snap();          // (l'écart ±6 m d'origine débordait de la piste étroite et tombait sur la trajectoire)
    c.ghostT = 3; c._blink = 0;
  };
  const ghostTick = (self, dt) => {
    for (const c of self.cars) {
      if (!(c.ghostT > 0)) continue;
      c.ghostT -= dt; c._blink = (c._blink || 0) + dt;
      if (c.ghostT <= 0 || c.gone) { c.ghostT = 0; if (!c.gone) c.group.visible = true; } else c.group.visible = (c._blink % 0.3) < 0.2;
    }
  };

  /* ---------- chaque image ---------- */
  /* R8 : appelés par Game.frameStep avant et après chaque pas (avant : surcouche de update) */
  G.loadFrame = function () {
    if (this._loadHold) return true;          // chargement : le décompte des feux attend que la course soit affichée
    const cam = this.camera; if (cam && cam.userData.tvNear) { cam.near = 0.5; cam.updateProjectionMatrix(); cam.userData.tvNear = false; }          // autre caméra : on remet le plan proche (la caméra TV le règle à nouveau si besoin)
    return false;
  };
  G.finAfter = function (prev, dt) {
    const R = this.race;
    if (!Replay.on.v && !this.paused) yellowHold(this);
    if (!Replay.on.v) ghostTick(this, dt); else for (const c of this.cars) if (c.ghostT) { c.ghostT = 0; if (!c.gone) c.group.visible = true; }          // replay : jamais une voiture restée cachée par le clignotement
    const p = this.player;
    if (prev === 'grid' && R.state === 'grid' && R.t < 0.1 && freeStart(this) && this.startMode === 'flag' && !this._fsSaid) { this._fsSaid = true; this[(this.root.meta.cnt.races || 0) < 3 ? 'toast' : 'detail'](T('Départ au drapeau : attends qu\'il s\'abaisse, un faux départ est pénalisé'), 2600); }
    if (R.state !== 'grid') this._fsSaid = false;
    if (prev !== 'green' && R.state === 'green' && !R.formation && !this.derby && Starts.arrested(this.startMode) && !this._aiStartDone) { this._aiStartDone = true; const dit = this._depDit = []; for (const c of this.cars) { if (c === p || c.absent || c.gone || c.out) continue; const r = this.rand(); if (r < 0.012) { Rules.penalize(this, c, 'jump', { k: Rules.PEN.jump }); dit.push(T('Faux départ de {n} : pénalité', { n: c.name })); } else if (r < 0.03) { c.hold = true; c._stallT = 1.4 + this.rand(); dit.push(T('{n} a calé au départ !', { n: c.name })); } } }          // A19/A20 : les IA aussi peuvent rater leur départ (rare, graine de la course)
    if (R.state === 'grid') { this._aiStartDone = false; this._depDit = null; this._depT = 0; }
    /* ces nouvelles attendent 3 s : au départ, les feux sont encore affichés et on regarde la route, pas un message (en 640 × 360, il n'avait même pas de place) */
    if (this._depDit && this._depDit.length && R.state === 'green' && (this._depT = (this._depT || 0) + dt) > 3) { this._depT = 0.2; this.detail(this._depDit.shift(), 2600); }
    if (prev !== 'green' && R.state === 'green' && p && p._jump) {
      const d = p._jumpD || 0; p._jump = false;
      if (d > 6 && p._gs != null) { p.place(p._gs, p._glat); p.dist = p._gd; p.prevS = p.pj.s; p.vx = p.vz = 0; }          // A19 : au-delà de 6 m, remis sur sa place, l'avance ne se garde pas
      Rules.penalize(this, p, 'jump', { k: d > 4 ? 10 : Rules.PEN.jump });          // proportionné à l'avance prise
      this.flagBanner = { txt: T('FAUX DÉPART : PÉNALITÉ'), cls: 'red', until: this.time + 4 };          // visible juste après « GO ! » ; puni même en règles simplifiées (Rules.penalize), c'est le principe de l'option
    }
  };

  /* ---------- réglages : nouvelles options ---------- */
  const at = (key, ...items) => { const i = SETTINGS.findIndex((s) => s.key === key); SETTINGS.splice(i < 0 ? SETTINGS.length : i + 1, 0, ...items); };
  at('formation', { key: 'startLock', g: 'race', label: 'Feux au départ arrêté', hint: 'Réalistes : attends toi-même l\'extinction des feux (frein + gaz pour garder les tours, lâche le frein au départ) ; un faux départ est pénalisé · Assistés : la voiture attend l\'extinction ; garder l\'accélérateur enfoncé pendant les feux fait partir avec 0,3 s de retard', opts: ['Assistés', 'Réalistes (faux départ pénalisé)'] });
  at('assist', { key: 'scHold', g: 'drive', label: 'Pas de dépassement sous voiture de sécurité', hint: 'Sous neutralisation, ta voiture garde d\'elle-même ses distances avec celle de devant (les adversaires le font toujours)', opts: ['Non', 'Oui'] });

  /* ---------- réglages de la voiture : boutons en butée grisés (carburant compris) ---------- */
  const rs = G.renderSetup; if (rs) G.renderSetup = function () {
    const r = rs.apply(this, arguments), S = this.profile.setup;
    for (const b of document.querySelectorAll('#suRows [data-su^="fuel:"]')) { const v = +b.dataset.su.split(':')[1]; b.classList.toggle('no', v < 0 ? S.fuel <= 1 : S.fuel >= 10); }
    return r;
  };
}

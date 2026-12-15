'use strict';
/* =====================================================================
   RÈGLES DE COURSE : plateau selon le circuit, distance en % de la vraie course, voiture de sécurité et relance en double file,
   manches à points, prolongation vert-blanc-damier, direction de course (pénalités, avertissements), qualifications,
   arrêts aux stands pilotés (limiteur, boîte, mini-jeu des mécanos), difficulté fine (0-100)
   ===================================================================== */
const FIELD = { short: 16, inter: 22, super: 30, roval: 22, dirt: 16, tri: 26, eight: 18, road: 20 };            // nombre de voitures selon le circuit
for (const id in TRACKS) if (TRACKS[id].field && FIELD[id] == null) FIELD[id] = TRACKS[id].field;          // plateau donné par le circuit lui-même (kartodromes, 05j-karts.js)
/* allure de chaque discipline face au temps de référence d'un circuit (lapEst, réglé en stock-car ; ou pour la discipline lapCat, ≈ tour médian / 0,94) :
   médiane de 194 courses simulées.
   Avant, durées de course, minutes affichées et médailles du chrono prenaient le temps du stock-car pour toutes les catégories :
   une course « 5 min » durait 4 min en Formule GP, l'or était donné en monoplace et inaccessible en tondeuse */
const LAP_K = { stock: 1, gt: 0.96, gp: 0.85, hyper: 0.86, proto: 0.94, fe: 0.91, indy: 0.89, truck: 1.08, retro: 1.14, late: 1.04, legends: 1.2, smod: 0.99, dirt: 0.98,
  midget: 1.04, sprint: 0.95, rx: 1.02, drift: 1.1, monster: 1.27, kart: 1.34, mower: 1.78, derby: 1.5 };
/* audit 6 : camion, rétro, Legends et monster recalés après leur rééquilibrage (camion +3 %, rétro +4 %, Legends +7 %, monster +22 % :
   médiane des tours en course sur leurs circuits, 18 courses). Derby : pas recalé, la course s'arrête au temps */
/* temps au tour de référence du circuit t (id ou définition) pour la discipline ou la catégorie k (id, ou objet DISC) */
function lapRef(t, k) {
  const d = typeof t === 'string' ? TRACKS[t] : t; if (!d) return 40;
  const id = k && typeof k === 'object' ? k.id : k, di = id && typeof CAT !== 'undefined' && CAT[id] ? CAT[id].disc : id;
  if (d.user && d.segs && di && di !== 'stock') { const v = userLap(d, di); if (v) return v; }
  return (d.lapEst || 40) * (LAP_K[di] || 1) / (LAP_K[d.lapCat] || 1);
}
/* circuit de l'éditeur : le modèle de tour est refait avec la pointe, l'accélération, l'adhérence et le freinage de la catégorie
   (audit 6 : avec un simple coefficient, l'estimation était fausse de 20 % en GT et de 85 % en karting sur un grand circuit, où la pointe compte plus) */
function userLap(d, di) {
  const D = typeof DISC !== 'undefined' && DISC[di]; if (!D || !D.k || typeof CE === 'undefined' || !CE.lapModel) return 0;
  const c = d._lapD || (d._lapD = {}); if (c[di]) return c[di];
  const k = D.k, M = CE.MODEL, dirt = d.surface === 'dirt' && k.dirt ? k.dirt : 1, a = typeof AERO_OF !== 'undefined' ? AERO_OF[di] || 0 : 0;
  const m = { aLat: M.aLat * k.grip * dirt * (1 + 0.5 * a), acc: M.acc * k.accel, brk: M.brk * k.brake * (1 + 0.3 * a), vTop: M.vTop * k.vMax, k: M.k };          // appui : un peu plus de grip et de freinage en moyenne
  return (c[di] = CE.lapModel(d.segs, d.gripK || 1, m).lap * (LAP_FIX[di] || 1));
}
const LAP_FIX = { kart: 0.84 };          // correction par catégorie après mesure (karting : tours réels 16 % plus courts que le modèle, médiane de 9 circuits dessinés)
/* vitesse de pointe atteignable face à la vitesse-objectif d'un circuit (speedGoal, réglée en stock-car) : même simulation */
const SPD_K = { stock: 1, gt: 1.13, gp: 1.32, hyper: 1.24, proto: 1.16, fe: 1.22, indy: 1.14, truck: 0.95, retro: 0.86, late: 0.95, legends: 0.7, smod: 1, dirt: 1.11,
  midget: 1.1, sprint: 1.22, rx: 1.17, drift: 1.07, monster: 0.75, kart: 0.56, mower: 0.37, derby: 0.8 };          // tondeuse : 2/3 de la pointe d'un kart (mesuré sur le même kartodrome) ; monster et Legends : pointe abaissée (audit 6)
function speedRef(t, k) {
  const d = typeof t === 'string' ? TRACKS[t] : t; if (!d) return 60;
  const id = k && typeof k === 'object' ? k.id : k, di = id && typeof CAT !== 'undefined' && CAT[id] ? CAT[id].disc : id;
  return (d.speedGoal || 60) * (SPD_K[di] || 1) / (SPD_K[d.lapCat] || 1);
}
const REAL_LAPS = { short: 400, inter: 267, super: 188, roval: 109 };   // tours d'une vraie course sur ce tracé (100 %)
const DIST = [{ min: 5 }, { min: 7 }, { min: 10 }, { pct: 5 }, { pct: 10 }, { pct: 25 }, { pct: 50 }, { pct: 100 }];
const CORE = 22;                                                       // titulaires (ids 0-21) ; les invités (22+) ne marquent pas de points au championnat
const STAGE_PTS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

/* difficulté 0-100 -> allure, erreurs, progression et gains (interpolation entre Facile 25, Normal 50, Difficile 75, prolongée aux extrémités) */
function diffFromSkill(sk) {
  const D = CFG.diff, k = clamp(sk, 0, 100) / 25 - 1, i = clamp(Math.floor(k), 0, 1), f = k - i;      // k : -1..3
  const a = D[i], b = D[i + 1], L = (x, y) => x + (y - x) * f;
  return { pace: clamp(L(a.pace, b.pace), 0.93, 1.05), mist: clamp(L(a.mist, b.mist), 0.2, 2.6), prog: clamp(L(a.prog, b.prog), 0, 2), pay: clamp(L(a.pay, b.pay), 0.6, 1.6), line: clamp(L(a.line, b.line), 0.2, 1) };
}

/* ---------- voiture de sécurité ---------- */
const PaceCar = (() => {
  let car = null, lights = null, state = 'off', s = 0, lat = -1, t = 0;
  const f = {};
  function init(scene) {
    car = new Car({ id: 99, num: 0, name: 'Pace car', color: 0xf4f4f4, accent: 0x1d4ed8 });
    const mA = new THREE.MeshBasicMaterial({ color: 0xffb020 }), mB = new THREE.MeshBasicMaterial({ color: 0x2a7bff });
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.26), mA), b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.26), mB);
    a.position.set(0.32, 1.4, -0.4); b.position.set(-0.32, 1.4, -0.4); car.pivot.add(a, b); lights = { a, b, mA, mB };
    car.decals.visible = false; car.group.visible = false; car.idx = -1; scene.add(car.group);
  }
  function spawn(leader) { if (!car) return; s = leader.pj.s + 90; lat = -1; state = 'lead'; t = 0; car.group.visible = true; car.visInit = false; }
  function leave() { if (state === 'lead') state = 'exit'; }
  function hide() { state = 'off'; if (car) car.group.visible = false; }
  function update(dt, G) {
    if (!car || state === 'off') return;
    t += dt; const PT = CFG.pit, pace = CFG.race.paceSpeed, ld = G.order.find((c) => !c.gone && !c.out && !c.pit);
    let v = pace;
    if (ld) { const gap = Track.wrapDelta(s, ld.pj.s); if (gap < 40) v = pace + (40 - gap) * 0.6; if (gap < 10) s = ld.pj.s + 10; }   // le leader ne la double jamais
    s += v * dt;
    if (state === 'exit') {                                                    // elle rentre par la voie des stands puis disparaît
      const ss = Track.sSigned(Track.wrap(s));
      if (ss > PT.entryS - 120 && ss < PT.entryS) lat = lerp(-1, Track.apronLat - 1.5, smooth01((ss - (PT.entryS - 120)) / 120));
      else if (ss >= PT.entryS && ss < PT.laneStart) lat = lerp(Track.apronLat - 1.5, PT.lat, smooth01((ss - PT.entryS) / (PT.laneStart - PT.entryS)));
      else if (ss >= PT.laneStart && ss < PT.laneStart + 200) { hide(); return; }
    }
    Track.frame(Track.wrap(s), f); car.x = f.x + f.lx * lat; car.z = f.z + f.lz * lat; car.th = f.th; car.vx = Math.sin(f.th) * v; car.vz = Math.cos(f.th) * v; car.vf = v;
    Track.project(car.x, car.z, car.pj, Track.wrap(s)); syncCar(car, dt, null);
    const on = Math.floor(t * 4) % 2 === 0; lights.mA.color.setHex(on ? 0xffb020 : 0x553300); lights.mB.color.setHex(on ? 0x112244 : 0x2a7bff);
  }
  return { init, spawn, leave, hide, update, get state() { return state; }, get s() { return s; }, get car() { return car; },
    fbState: () => ({ state, s, lat, t }), fbSet(o) { state = o.state; s = o.s; lat = o.lat; t = o.t; if (car) { car.group.visible = state !== 'off'; car.visInit = false; } } };          // flashback (15zzl-flashback.js)
})();

/* ---------- règles : extension de Game ---------- */
const Rules = {
  /* nombre de voitures et distance (appelé par startRace avant la grille) */
  setupField(G) {
    const n = G.special && G.special.id === 'duo' && G.special.n ? Math.min(G.special.n, G.cars.length) : G.special && G.special.id !== 'endu' ? Math.min(22, G.cars.length) : Math.min(G.cars.length, (G.mode === 'quick' && !G.special && Save.quick.last.field) || FIELD[Track.id] || 22);      // course rapide : nombre d'adversaires choisi
    for (const c of G.cars) {
      c.absent = c.idx >= n;                                             // le joueur (idx 0) est toujours là
      if (c.absent) { c.gone = true; c.out = true; c.group.visible = false; c.pit = null; }
    }
    G.fieldN = n;
  },
  /* même calcul que setupField (et la limite de la catégorie, 15p), mais avant de charger le circuit : sert à dessiner le bon nombre de boîtes */
  fieldSize(G, tid) {
    const sp = G.special, len = G.cars.length;
    let n = sp && sp.id === 'duo' && sp.n ? Math.min(sp.n, len) : sp && sp.id !== 'endu' ? Math.min(22, len) : Math.min(len, (G.mode === 'quick' && !sp && Save.quick.last.field) || FIELD[tid] || 22);
    const D = G.curDisc; if (D && D.field && (!sp || sp.id === 'cup')) n = Math.min(n, D.field);
    if (sp && sp.id === 'ta') n = 1;
    return Math.max(1, n);
  },
  laps(G, career) {
    const o = G.profile.opt, D = DIST[o.laps] || DIST[1], tdef = Track.def;
    if (career) { const w = G.wkRun; return w && w.dist ? Math.max(3, Math.round(G.venue.laps * w.dist)) : G.venue.laps; }          // carrière : tours de la manche ; R4 : course sprint plus courte (distance du format de la série)
    if (D.pct) return Math.max(3, Math.round((REAL_LAPS[Track.id] || 200) * D.pct / 100));
    return Math.max(3, Math.round(D.min * 60 / 42 * TRACKS.inter.lapEst / lapRef(tdef, G.curDisc)));        // ~42 s par tour sur l'ovale moyen (tours de chauffe et neutralisations compris)
  },
  /* manches et prolongation : règles des séries de stock-cars (NASCAR) seulement ; ni en karting, ni en monoplace, ni en endurance */
  stageSeries: (G) => !!Weekend.fmtOf((G.curDisc || DISC.stock).id).stages,          // R4 : lu dans le tableau des formats (15zze-weekend.js)
  /* manches : fin des manches 1 et 2 à ~25 % et ~50 % de la distance */
  setupStages(G) {
    const R = G.race; R.stages = []; R.stageNo = 0; R.stagePts = {}; R.gwc = 0; R.cphase = ''; R.restartT = 0; R.rsT = 0;
    if (G.profile.opt.stages && !G.special && R.laps >= 8 && this.stageSeries(G)) R.stages = [Math.max(2, Math.round(R.laps * 0.25)), Math.max(4, Math.round(R.laps * 0.5))];
    for (const c of G.cars) { c.pen = null; c.warn = 0; c.capV = 0; c.restartLat = null; c.limiter = false; if (c.ai) c.ai.revenge = 0; }
    PaceCar.hide(); G.penLog = []; G._duel = false; R.restarts = 0;
  },
  /* fin d'une manche (le leader vient de boucler le tour) */
  stageEnd(G, k) {
    const R = G.race, run = G.order.filter((c) => !c.absent && !c.out), p = G.player;
    run.slice(0, 10).forEach((c, i) => { R.stagePts[c.id] = (R.stagePts[c.id] || 0) + STAGE_PTS[i]; });
    const mine = run.indexOf(p), pts = mine >= 0 && mine < 10 ? STAGE_PTS[mine] : 0;
    G.flagBanner = { txt: T('FIN DE LA MANCHE {n}', { n: k + 1 }), cls: 'fin', until: G.time + 2.6 };
    G.toast(T('Manche {n} : {w} gagne · toi P{r} (+{p} pts)', { n: k + 1, w: run[0] ? run[0].name : '—', r: mine + 1, p: pts }), 3200);
    if (typeof Chatter !== 'undefined' && Chatter.stage) Chatter.stage(G, k, run[0], pts);
    if (R.laps >= 20) this.caution(G, 'stage');          // course courte : les points de manche sont donnés sans neutraliser (sinon 2 neutralisations de plus dans une course de 8 tours)
  },
  /* neutralisation : drapeau jaune + voiture de sécurité */
  caution(G, why) {
    const R = G.race;
    if (R.flag === 'yellow') { R.clearT = 0; return; }
    R.flag = 'yellow'; R.flagT = 0; R.clearT = 0; R.cphase = 'pace'; R.cwhy = why; Caution.cap = 0; G.stats.cautions++;
    const ld = G.order.find((c) => !c.gone && !c.out); if (ld) PaceCar.spawn(ld);
    if (why !== 'stage') { G.flagBanner = { txt: 'DRAPEAU JAUNE', cls: 'yel', until: G.time + 2.4 }; G.toast('Accident ! Voiture de sécurité, dépassements interdits', 2800); }
    Sound.horn();
  },
  /* la piste est dégagée : la voiture de sécurité rentre, le peloton se range en double file */
  beginRestart(G) {
    const R = G.race; if (R.cphase !== 'pace') return; R.restarts = (R.restarts || 0) + 1;
    R.cphase = 'restart'; R.restartT = 0; PaceCar.leave();
    const one = this.singleFile(G);
    G.flagBanner = { txt: one ? 'RELANCE EN FILE INDIENNE' : 'RELANCE EN DOUBLE FILE', cls: 'yel', until: G.time + 2.4 };
    const run = G.order.filter((c) => !c.gone && !c.out && !c.pit), k = run.indexOf(G.player);
    if (k >= 0 && one) G.toast(T('Relance en file indienne : P{r}', { r: k + 1 }), 2600);
    else if (k >= 0) G.toast(T(R.cwhy === 'start' || R.cwhy === 'formation' ? 'Départ lancé : file {f}, P{r}' : 'Relance : file {f}, P{r}', { f: T((G.player.startLane && R.rolling ? G.player.startLane > 0 : k % 2 === 0) ? 'intérieure' : 'extérieure'), r: k + 1 }), 2600);
  },
  /* audit 6 : Grand Prix, formule électrique, endurance et GT relancent en file indienne derrière la voiture de sécurité (le départ lancé reste en double file) */
  singleFile(G) { const R = G.race, D = G.curDisc; return !!D && /^(gp|freg|fe|proto|hyper|gt)$/.test(D.id) && R.cwhy !== 'start' && R.cwhy !== 'formation'; },
  greenFlag(G) {
    const R = G.race, ld = G.order.find((c) => !c.gone && !c.out);
    R.cphase = ''; PaceCar.hide(); R.rsT = G.time;          // heure de la relance : l'IA reste prudente quelques secondes (10-ai.js)
    for (const c of G.cars) { c.capV = 0; c.restartLat = null; }
    if (R.gwc && ld && R.laps - ld.lapIdx < 2) R.laps = ld.lapIdx + 2;           // prolongation : il faut 2 tours en vert
    G.clearYellow(); G.player.boostT = 15;
  },
  /* chaque image : vitesse imposée sous neutralisation, file de relance, voiture de sécurité, direction de course */
  update(G, dt) {
    const R = G.race, pace = CFG.race.paceSpeed;
    PaceCar.update(dt, G);
    if (R.flag === 'yellow' && R.cphase) {
      const run = G.order.filter((c) => !c.gone && !c.out && !c.pit), one = R.cphase === 'restart' && this.singleFile(G);
      for (const c of G.cars) { c.capV = 0; c.restartLat = null; }
      run.forEach((c, i) => {
        if (i === 0) {
          if (PaceCar.state !== 'off') { const gap = Track.wrapDelta(PaceCar.s, c.pj.s); c.capV = clamp(pace + (gap - 30) * 0.25, pace * 0.6, pace * 1.4); }
          else c.capV = pace;
        } else c.capV = R.cphase === 'restart' ? pace * 1.15 : pace * 1.35;
        c.restartLat = R.cphase === 'restart' ? (one ? 0 : i % 2 === 0 ? 3.2 : -3.4) : null;
      });
      if (R.cphase === 'restart') {
        R.restartT += dt; const ld = run[0];
        const ss = ld ? Track.sSigned(ld.pj.s) : 0;
        const late = R.cwhy === 'start' || R.cwhy === 'formation' ? 28 : 70;          // départ : vert au plus tard 28 s après le départ de la voiture de sécurité, même loin de la ligne (le bout de tour ne compte pas)
        if ((PaceCar.state === 'off' && ld && ss > -200 && ss < -20) || R.restartT > late) this.greenFlag(G);
      }
    }
    if (R.state !== 'green') return;
    // direction de course
    const PT = CFG.pit, p = G.player;
    for (const c of G.cars) {
      if (c.gone || c.out) continue;
      const ss = Track.sSigned(c.pj.s), inLane = Track.inPit(c.pj.s, c.pj.lat) && ss > PT.laneStart && ss < PT.laneEnd && c.pj.lat > Track.apronLat + 2;
      if (inLane && Math.hypot(c.vx, c.vz) > PT.limit + 1.5 && !c.speedPen) { c.speedPen = true; this.penalize(G, c, 'speed'); }
      if (!inLane && ss > PT.laneEnd + 20) c.speedPen = false;
      if (c.pen) {
        if (c.pen.serving && ss > PT.laneEnd && !inLane) { this.served(G, c); continue; }
        if (inLane) c.pen.serving = true;
        if (c.lapNo > c.pen.by) { c.dist -= Track.total; G.penLog.push({ id: c.id, why: 'lap' }); if (c === p) G.toast('Pénalité non effectuée : un tour de pénalité', 3000); c.pen = null; }
      }
    }
    // passage sous la ligne jaune (joueur) : gagner une place en roulant sur l'accotement intérieur
    for (const c of G.cars) {          // la même règle pour tout le monde (audit 6 : avant, seul le joueur était surveillé)
      if (c.gone || c.out || c.absent) continue;
      const pss = Track.sSigned(c.pj.s), nearPits = pss > PT.entryS - 60 && pss < PT.exitS + 40;          // en entrant ou en sortant des stands, on roule sous la ligne : pas de pénalité
      if (Track.def.apron && !c.pit && !nearPits && c.pj.lat > Track.HW + 0.6 && Math.abs(c.vf) > 30) {
        if (c._apronRank == null) c._apronRank = c.rank;
        else if (c.rank < c._apronRank && !c.pen) { this.penalize(G, c, 'apron'); c._apronRank = c.rank; }
      } else c._apronRank = null;
    }
    if (p.capV && R.flag !== 'yellow') p.capV = 0;
    if (p.boostT > 0) p.boostT -= dt;
    if (G.mode === 'career' && G.career && !G._duel) { const rv = G.cars[G.career.rival]; if (rv && !rv.gone && !rv.out && Math.abs(Track.wrapDelta(rv.pj.s, p.pj.s)) < 20 && R.t > 20) { G._duel = true; G.flagBanner = { txt: T('DUEL : {n}', { n: rv.name }), cls: 'red', until: G.time + 2 }; } }
  },
  /* dépassement sous neutralisation (joueur) : il faut rendre la place en 6 s, sinon pénalité */
  yellowPass(G, dt) {
    const R = G.race, p = G.player;
    if (R.flag !== 'yellow' || !R.cphase || p.pit || p.out) { p._yp = null; p._yRank = null; return; }
    const ahead = G.order.slice(0, Math.max(0, p.rank - 1)).filter((c) => !c.gone && !c.out && !c.pit).length;
    if (!p._yp && p._yRank != null && ahead < p._yAhead) { p._yp = { t: 0, ahead: p._yAhead }; G.toast('Dépassement sous drapeau jaune : rends la place !', 2400); }
    if (p._yp) { p._yp.t += dt; if (ahead >= p._yp.ahead) p._yp = null; else if (p._yp.t > 6) { p._yp = null; this.penalize(G, p, 'yellow'); } }
    p._yRank = p.rank; p._yAhead = ahead;
  },
  penalize(G, car, why) {
    if (G.noPen || G.derby) return;                                       // course rapide sans pénalités ; derby : pas de tours, pas de stands, donc pas de pénalité (audit 6)
    if (car.pen || G.race.state !== 'green') return;
    car.pen = { why, by: car.lapNo + 3, serving: false };
    G.penLog.push({ id: car.id, why });
    if (car === G.player) {
      G.flagBanner = { txt: 'PÉNALITÉ', cls: 'red', until: G.time + 2.2 };
      G.toast(T('Pénalité ({w}) : passage par les stands dans les 3 tours', { w: T(Rules.WHY[why]) }), 3400);
      if (typeof Chatter !== 'undefined' && Chatter.penalty) Chatter.penalty(G, car, why);
    }
  },
  served(G, car) { car.pen = null; if (car === G.player) G.toast('Pénalité effectuée', 1800); },
  WHY: { speed: 'vitesse dans les stands', apron: 'dépassement sous la ligne jaune', yellow: 'dépassement sous drapeau jaune', contact: 'contact dangereux' },
  /* contact : la voiture de derrière percute fort celle de devant => avertissement, puis pénalité ; rancune de l'adversaire si c'est le joueur qui pousse.
     Audit 6 : la règle vaut pour tout le monde (avant : joueur seulement), et un choc ne compte qu'une fois (il était traité pour chacune des deux voitures,
     si bien que le 1er gros choc donnait l'avertissement ET la pénalité). */
  contact(G, ev) {
    if (!ev.b || ev._ruled || ev.vn < 8 || G.race.state !== 'green') return; ev._ruled = true;
    const p = G.player, d = Track.wrapDelta(ev.b.pj.s, ev.a.pj.s);
    const rear = d > 2.5 ? ev.a : d < -2.5 ? ev.b : null; if (!rear) return;                       // côte à côte : personne n'est fautif
    const front = rear === ev.a ? ev.b : ev.a; if (rear.pit || front.pit || rear.gone) return;
    if (rear === p && front.ai) front.ai.revenge = Math.max(front.ai.revenge || 0, 40 + ev.vn * 2);
    if (ev.vn < 11 && !front.out) return;
    rear.warn = (rear.warn || 0) + 1;
    if (rear.warn === 1) {
      if (rear === p) { G.toast('Avertissement de la direction de course : contact dangereux', 2600); if (typeof Chatter !== 'undefined' && Chatter.penalty) Chatter.penalty(G, p, 'warn'); }
      else if (front === p) G.toast(T('#{n} {name} : avertissement pour le contact', { n: rear.num, name: rear.name }), 2200);
    } else {
      this.penalize(G, rear, 'contact');
      if (front === p && rear !== p && rear.pen && rear.pen.why === 'contact') G.toast(T('#{n} {name} : pénalité pour le contact', { n: rear.num, name: rear.name }), 2400);
    }
  }
};

/* ---------- qualifications : un tour lancé, seul en piste ---------- */
const Qualy = {
  ref: {},                       // temps de référence par circuit (meilleure IA seule), mesuré une fois
  /* R4 · format : 0 un tour · 1 séance de 3 tours · 2 élimination Q1/Q2/Q3. Carrière : celui de la séance du week-end (format de la série) ;
     course rapide : le réglage, dont 3 = « format de la série » */
  fmt(G) {
    const cr = G.mode === 'career' && !G.special ? G.career : null;
    if (cr && Weekend.on(cr)) { const s = G.wkQ != null ? Weekend.prog(cr)[G.wkQ] : null; return Math.max(0, s ? Weekend.QFMT[s.f] : Weekend.qualyFmt(cr.cat)); }
    const o = Save.opt.qualyFmt || 0; return o === 3 ? Math.max(0, Weekend.qualyFmt(G.curDisc ? G.curDisc.id : 'stock')) : o;
  },
  start(G) {
    const R = G.race, p = G.player; R.state = 'qualy'; R.t = 0;
    G.qualy = { phase: 'out', t: 0, time: 0, saved: G.cars.map((c) => c.gone), keep: { fuel: p.fuel, tire: p.tire, tt: p.tt } };
    for (const c of G.cars) if (c !== p) { c.gone = true; c.group.visible = false; }
    const s0 = Track.wrap(-Track.total * 0.35), f = Track.frame(s0, {});
    p.place(s0, 2); p.dist = s0 - Track.total; p.prevS = p.pj.s; p.lapIdx = -1;
    const v0 = p.P.vMax * 0.6; p.vx = Math.sin(f.th) * v0; p.vz = Math.cos(f.th) * v0;
    $('qualy').classList.add('on'); this.render(G);
    G.flagBanner = { txt: 'QUALIFICATIONS', cls: 'fin', until: G.time + 2 };
    ChaseCam.snap();
  },
  update(G, dt) {
    const Q = G.qualy, p = G.player; if (!Q) return;
    Q.t += dt;
    const d = p.dist;
    if (Q.phase === 'out' && d >= 0) { Q.phase = 'lap'; Q.t0 = G.time; }
    else if (Q.phase === 'lap') { Q.time = G.time - Q.t0; if (d >= Track.total) { Q.phase = 'done'; Q.time = G.time - Q.t0 - (d - Track.total) / Math.max(1, Math.hypot(p.vx, p.vz)); this.finish(G, false); return; } }
    if (Q.t > 240) this.finish(G, true);
    this.render(G);
  },
  render(G) {
    const Q = G.qualy; if (!Q) return; const el = $('qyTxt');
    const txt = Q.phase === 'out' ? T('Tour de lancement : prends de l\'élan !') : Q.phase === 'lap' ? T('Tour chronométré : {t}', { t: fmtTime(Q.time) }) : '';
    if (el._t !== txt) { el._t = txt; el.textContent = txt; }
  },
  /* temps de référence : une IA à 100 % seule sur la piste, simulée une fois (≈ 50 ms) */
  reference(G) {
    const key = Track.id + ':' + Phys.mode + ':' + (G.curDisc ? G.curDisc.id : '') + ':' + Diff.line.toFixed(2); if (this.ref[key]) return this.ref[key];          // lot 7 : la catégorie et le niveau comptent (avant : un stock-car servait de référence au Grand Prix sur le même circuit)
    const c = G.cars[1], keep = { gone: c.gone, visible: c.group.visible };
    c.gone = false; c.capV = 0; c.resetDamage(); AI.make(c, mulberry32(0x7e57), 0, false); c.ai.skill = 1; c.ai.lineK = 1; c.ai.lOff = 0; c.ai.aggr = 0.5; c.ai.react = 0; c.fuel = FUEL.tank * 0.5; c.tire = 0; c.comp = 1; c.tt = COMP[1].topt;          // sa propre graine : ce calcul (fait une fois par circuit) ne doit pas décaler le hasard de la course (plan 2027, lot 2) ; lot 7 : ces réglages étaient tombés dans ce commentaire depuis le lot 2
    const s0 = Track.wrap(-Track.total * 0.35), f = Track.frame(s0, {}); c.place(s0, 0); c.dist = s0 - Track.total; c.prevS = c.pj.s;
    const v0 = c.P.vMax * 0.6; c.vx = Math.sin(f.th) * v0; c.vz = Math.cos(f.th) * v0;
    const R = G.race, st = R.state, rt = R.t, gt = R.goTime, gT = R.greenTime, rs = R.rsT; R.state = 'green'; R.t = 999; R.greenTime = G.time - 100; R.rsT = 0; let t0 = -1, t = 0, h = 1 / 120;          // lot 7 : pas de « prudence du départ » pour ce tour lancé (sinon la ligne de course est ignorée)
    const others = G.cars.filter((o) => o !== c && !o.gone); for (const o of others) o.gone = true; const mist0 = Diff.mist; Diff.mist = 0;          // lot 7 : seule en piste (avant, les voitures de la grille lui barraient la route : en karting, 98 s pour un tour de 42 s)
    for (let i = 0; i < 120 * 200 && c.dist < Track.total; i++) {
      if (i % 4 === 0) AI.control(c, h * 4, G);
      stepCar(c, h); c.dist += Track.wrapDelta(c.pj.s, c.prevS); c.prevS = c.pj.s; t += h;
      if (t0 < 0 && c.dist >= 0) t0 = t;
    }
    for (const o of others) o.gone = false; Diff.mist = mist0;          // pas d'erreur de pilotage dans un tour de référence (ni de tirage au sort : le hasard de la course reste intact)
    R.state = st; R.t = rt; R.goTime = gt; R.greenTime = gT; R.rsT = rs;
    const ref = t0 >= 0 ? t - t0 : Track.def.lapEst; c.gone = keep.gone; c.group.visible = keep.visible; c.resetDamage();
    this.ref[key] = ref; return ref;
  },
  finish(G, skipped) {
    const Q = G.qualy; if (!Q || Q.phase === 'over') return; Q.phase = 'over';
    const p = G.player, rows = [], ref = this.reference(G), rng = mulberry32((G.seed || 1) ^ 0x2f6b);
    G.cars.forEach((c, i) => { c.gone = Q.saved[i]; c.group.visible = !c.gone; }); Object.assign(p, Q.keep); p.resetDamage();
    for (const c of G.cars) {
      if (c.absent || c.gone) continue;
      if (c === p) { rows.push({ c, t: skipped ? Infinity : Q.time }); continue; }
      const sk = c.ai ? c.ai.skill : 0.6, pace = Diff.pace * (c.ai && c.ai.pace ? c.ai.pace : 1);
      rows.push({ c, t: ref * (1 + 0.045 * (1 - sk)) / pace * (1 + (rng() - 0.5) * 0.006) });
    }
    rows.sort((a, b) => a.t - b.t);
    if (skipped) {          // pas de chrono : en course rapide, la place choisie dans le menu ; sinon une place au milieu de la grille
      const r = rows.findIndex((o) => o.c === p); const me = rows.splice(r, 1)[0], qs = G.mode === 'quick' && !G.special && Save.quick && Save.quick.last ? Save.quick.last.start | 0 : -1;
      const slot = qs > 0 ? qs - 1 : qs === 0 ? rows.length : Math.round(CFG.race.playerSlot * (rows.length + 1) / 22);
      rows.splice(Math.min(rows.length, Math.max(0, slot)), 0, me);
    }
    G.qualyRes = rows.map((o, i) => ({ id: o.c.id, name: o.c.name, num: o.c.num, t: o.t, pos: i + 1 }));
    Rules.regrid(G, rows.map((o) => o.c));
    $('qualy').classList.remove('on'); this.showResults(G, skipped);
  },
  showResults(G, skipped) {
    if (G.wkQ != null && G.mode === 'career') Weekend.afterQualy(G);          // R4 : grille du week-end (manches simulées ensuite, pénalités)
    const p = G.player, rows = G.qualyRes, me = rows.find((r) => r.id === 0);
    let h = '<div class="qrow head"><b>' + T('GRILLE DE DÉPART') + '</b><span>' + (skipped ? T('qualifications passées') : T('ton temps : {t}', { t: fmtTime(me.t) })) + '</span></div>';
    rows.forEach((r) => { h += '<div class="qrow' + (r.id === 0 ? ' me' : '') + '"><b>' + r.pos + '</b><span>#' + r.num + ' ' + (r.id === 0 ? T('Toi') : r.name) + '</span><em>' + (isFinite(r.t) ? fmtTime(r.t) : '—') + '</em></div>'; });          // toute la grille (la liste défile)
    $('qrList').innerHTML = h; $('qres').classList.add('on'); G.qresOpen = true;
  },
  go(G) {
    $('qres').classList.remove('on'); G.qresOpen = false; G.qualy = null; const R = G.race; R.state = 'grid'; R.t = 0;
    // tout le monde à l'arrêt sur sa case (avant : les IA pouvaient partir pendant l'écran de la grille et arrivaient lancées aux feux)
    for (const g of G.gridSlots || []) { const c = g.c; if (c.absent || c.gone) continue; c.place(g.s, g.lat); c.dist = g.s; c.prevS = c.pj.s; c.lapIdx = -1; c.lapStart = 0; c.lapNo = 1; }
    G.updateRanking(); ChaseCam.snap();
    if (typeof Tele !== 'undefined') Tele.want(G);          // R8 : avant-course télé, la grille des qualifications
  }
};

/* replace la grille dans l'ordre donné (après les qualifications) */
Rules.regrid = function (G, order) {
  order.forEach((car, k) => {
    const s = -(8 + CFG.race.gridGap * Math.floor(k / 2)), lat = k % 2 === 0 ? 4 : -4;
    car.place(s, lat); car.dist = s; car.prevS = car.pj.s; car.lapIdx = -1; car.lapStart = 0; car.lapNo = 1; car.rank = k + 1; car.draft = 0;
    if (car !== G.player) { const keep = car.ai; AI.make(car, G.rng, lat, true); if (keep) { car.ai.strat = keep.strat; } }
  });
  if (Starts.mode(G) === 'single') Starts.kartGrid(G);            // karting : en file indienne (ancienne surcouche de 15n-race.js)
  G.gridSlots = G.cars.filter((c) => !c.absent).map((c) => ({ c, s: c.dist, lat: c.pj.lat, k: c.rank }));          // le tour de formation ramène chacun à sa place de qualification
  G.updateRanking(); G.startRank = G.player.rank;
};

/* ---------- arrêts pilotés par le joueur : limiteur, arrêt dans sa boîte, mini-jeu des mécaniciens ---------- */
const PitPlay = {
  update(G, dt) {
    const p = G.player, PT = CFG.pit, R = G.race;
    if (G.profile.opt.pitmode !== 1 || p.out || p.gone || R.state !== 'green') { p.limiter = false; return; }
    const ss = Track.sSigned(p.pj.s), inArea = Track.inPit(p.pj.s, p.pj.lat), lane = inArea && ss > PT.laneStart - 30 && ss < PT.laneEnd + 10;
    if (lane && !p._inLane && G.profile.opt.assist >= 1) p.limiter = true;                 // aide : limiteur automatique en entrant dans la voie
    if (!inArea) p.limiter = false;
    p._inLane = lane;
    // arrêt dans la boîte (zone commune : la place se réserve en entrant dans la voie, et se rend si on ressort sans s'arrêter)
    if (PT.none) { G.boxDist = null; G.pitWait = false; return; }
    let k = Pit.stallOf(p);
    if (PT.pool && !p.pit) { if (lane) k = PitLayout.take(G, p); else if (!inArea && p.pitSpot != null) PitLayout.free(G, p); }
    G.pitWait = k < 0;                                                                     // tout est pris : on attend dans la voie
    const sStall = k < 0 ? G.pitHoldS(p) : Pit.stallS(k), d = sStall - ss;
    G.boxDist = inArea && !p.pit ? d : null;
    if (k >= 0 && lane && !p.pit && !p.pen && d < 22 && d > -1.5 && Math.hypot(p.vx, p.vz) < PT.limit + 5) {      // tu as conduit jusqu'à ta boîte : l'arrêt pile dedans est fait pour toi
      p.pit = { stage: 'in', manual: true, assist: true, stall: k, sStall, t: 0, dur: 0, age: 0, lat0: p.pj.lat, takeS: ss, pass: false };
      AI.make(p, G.rng, p.pj.lat, false); p.ai.skill = 0.9; p.ai.aggr = 0.3; p.ctrl = (cc, dt2) => AI.control(cc, dt2, G); G.pitReq = false; p.limiter = false;
      return;
    }
    if (k >= 0 && inArea && !p.pit && Math.abs(d) < 3.2 && Math.abs(p.pj.lat - PT.stallLat) < 2.8 && Math.hypot(p.vx, p.vz) < 0.9) {
      p.pit = { stage: 'service', manual: true, stall: k, sStall, t: 0, dur: 0, age: 0, lat0: p.pj.lat, takeS: ss };
      p.pit.fuelAdd = G.fuelAdd(p); p.pit.dur = G.serviceTime(p); p.hold = true; G.pitReq = false;
      if (p.pen) p.pen.serving = true;
      PitGame.start(G);
    }
    if (p.pit && p.pit.manual) { p.hold = p.pit.stage === 'service'; if (p.pit.stage === 'out') PitGame.stop(); }
  },
  /* limiteur : on coupe le gaz et on freine légèrement au-dessus de la limite */
  limit(p, out) {
    if (!p.limiter) return;
    const v = Math.hypot(p.vx, p.vz), lim = CFG.pit.limit - 0.6;
    if (v > lim) { out.thr = 0; out.brk = Math.max(out.brk, clamp((v - lim) / 6, 0, 0.6)); } else out.thr = Math.min(out.thr, clamp((lim - v) / 3, 0, 1));
  }
};

/* mini-jeu : 4 étapes (cric, roues, carburant, départ) ; appuyer quand le curseur est dans la zone verte fait gagner du temps */
const PitGame = {
  on: false, step: 0, x: 0, dir: 1, res: [],
  STEPS: ['Cric', 'Roues', 'Carburant', 'Départ'],
  start(G) {
    if (!G.profile.opt.pitgame) return;
    this.on = true; this.step = 0; this.x = 0; this.dir = 1; this.res = []; this.zone = 0.38 + Game.srand() * 0.24; this.w = G.player.P.pitZone || 1;
    $('pitgame').classList.add('on'); this.render();
  },
  stop() { if (!this.on) return; this.on = false; $('pitgame').classList.remove('on'); },
  update(G, dt) {
    if (!this.on) return; const p = G.player;
    if (!p.pit || p.pit.stage !== 'service') { this.stop(); return; }
    this.x += this.dir * dt * (1.1 + 0.25 * this.step); if (this.x > 1) { this.x = 1; this.dir = -1; } else if (this.x < 0) { this.x = 0; this.dir = 1; }
    this.render();
  },
  press(G) {
    if (!this.on) return false; const p = G.player; if (!p.pit) return false;
    const d = Math.abs(this.x - this.zone) / (this.w || 1), r = d < 0.06 ? 2 : d < 0.15 ? 1 : 0, dt = r === 2 ? -0.6 : r === 1 ? -0.2 : 0.5;
    p.pit.dur = Math.max(1.2, p.pit.dur + dt); this.res.push(r); this.step++;
    G.toast(r === 2 ? 'Parfait ! −0,6 s' : r === 1 ? 'Bien −0,2 s' : 'Raté +0,5 s', 800);
    if (this.step >= this.STEPS.length) { this.stop(); return true; }
    this.zone = 0.3 + Game.srand() * 0.4; this.render(); return true;
  },
  render() {
    const b = $('pgCursor'), z = $('pgZone'), s = $('pgStep');
    b.style.left = (this.x * 100).toFixed(1) + '%'; z.style.left = ((this.zone - 0.15) * 100).toFixed(1) + '%';
    const t = T(this.STEPS[Math.min(this.step, 3)]) + ' · ' + (this.step + 1) + '/4'; if (s._t !== t) { s._t = t; s.textContent = t; }
  }
};

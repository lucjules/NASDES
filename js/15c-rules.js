'use strict';
/* =====================================================================
   RÈGLES DE COURSE : plateau selon le circuit, distance en % de la vraie course, voiture de sécurité et relance en double file,
   manches à points, prolongation vert-blanc-damier, direction de course (pénalités, avertissements), qualifications,
   arrêts aux stands pilotés (limiteur, boîte, mini-jeu des mécanos), difficulté fine (0-100)
   ===================================================================== */
const FIELD = { short: 20, inter: 30, super: 36, roval: 26, dirt: 16, tri: 34, eight: 18, road: 24, giant: 36, brique: 34, interc: 30, fnight: 20, oldcon: 24, paper: 20, bowl: 18 };            // nombre de voitures selon le circuit (volet D : vers 36 là où la piste le permet, comme en vrai ; petits ovales et terre restent serrés, perf gardée)
for (const id in TRACKS) if (TRACKS[id].field && FIELD[id] == null) FIELD[id] = TRACKS[id].field;          // plateau donné par le circuit lui-même (kartodromes, 05j-karts.js)
/* allure de chaque discipline face au temps de référence d'un circuit (lapEst, réglé en stock-car ; ou pour la discipline lapCat, ≈ tour médian / 0,94) :
   médiane de 194 courses simulées.
   Avant, durées de course, minutes affichées et médailles du chrono prenaient le temps du stock-car pour toutes les catégories :
   une course « 5 min » durait 4 min en Formule GP, l'or était donné en monoplace et inaccessible en tondeuse */
/* refonte 2027 (fil 1.2) : plateau « Auto » de la course rapide : le vrai nombre de voitures de chaque sport sur ordinateur, six sur dix sur téléphone ou tablette
   (jamais moins de dix, sauf si le sport en a moins). Un ovale, une piste de terre ou de karting garde sa limite (FIELD). k : catégorie, ou objet DISC */
const GRID_REAL = { stock: 36, truck: 36, retro: 36, late: 26, legends: 24, smod: 24, indy: 27, gt: 30, hyper: 30, proto: 30, gp: 22, fesp: 22, fe: 22, freg: 30, tour: 26, heavy: 16, kart: 24, midget: 24, sprint: 24, dirt: 24, rx: 6 };
function gridAuto(k, tid) {
  const len = (TRACKS[tid] || {}).len; tid = Versions.base(tid) || tid;          // variante de circuit : sa longueur à elle, le reste vient du circuit d'origine
  const D = k && typeof k === 'object' ? k : DISC[(CAT[k] || {}).disc] || DISC[k] || {}, t = TRACKS[tid] || {}, lim = FIELD[tid] || 22,
    route = !t.dirt && tid !== 'eight' && D.id !== 'kart' && D.id !== 'rx' && (t.segs || []).some((q) => q[0] !== 'S' && q[1] < 0);          // circuit routier : 60 m par voiture ; ovale, terre, karting : la limite du circuit
  let n = Math.min(GRID_REAL[D.id] || D.fieldDef || lim, D.field || 36, route ? Math.max(8, Math.floor((len || t.len || 1300) / 60)) : lim, CFG.race.maxCars || 36);
  if (window.matchMedia && matchMedia('(pointer: coarse)').matches) n = Math.min(n, Math.max(10, Math.round(n * 0.6)));
  return n;
}
const LAP_K = { stock: 1, gt: 0.96, gp: 0.85, fesp: 0.88, hyper: 0.86, proto: 0.94, fe: 0.91, indy: 0.89, truck: 1.08, retro: 1.14, late: 1.04, legends: 1.2, smod: 0.99, dirt: 0.98,
  midget: 1.04, sprint: 0.95, rx: 1.02, drift: 1.1, monster: 1.27, kart: 1.34, mower: 1.78, derby: 1.5, tour: 1.05, heavy: 1.38 };
/* audit 6 : camion, rétro, Legends et monster recalés après leur rééquilibrage (camion +3 %, rétro +4 %, Legends +7 %, monster +22 % :
   médiane des tours en course sur leurs circuits, 18 courses). Derby : pas recalé, la course s'arrête au temps */
/* temps au tour de référence du circuit t (id ou définition) pour la discipline ou la catégorie k (id, ou objet DISC) */
function lapRef(t, k) {
  const d = typeof t === 'string' ? TRACKS[t] : t; if (!d) return 40;
  const id = k && typeof k === 'object' ? k.id : k, di = id && typeof CAT !== 'undefined' && CAT[id] ? CAT[id].disc : id;
  if (d.user && d.segs && di && di !== 'stock') { const v = userLap(d, di); if (v) return v; }
  return (d.lapEst || 40) * (LAP_K[di] || 1) * Epoques.lapK(di, d) / (LAP_K[d.lapCat] || 1);
}
/* vrai temps au tour d'un pilote moyen (05zt-tours.js), pour tout ce que le joueur lit : nombre de tours d'une course « 5 min », minutes affichées,
   médailles du chrono. lapRef, plus lent de 5 à 35 % selon la catégorie, reste l'échelle interne (usure, sponsors). ph : mode de conduite.
   Circuit de l'éditeur : l'écart habituel de la catégorie avec lapRef */
const _tourK = {};
function lapReal(t, k, ph = Phys.mode | 0) {
  const id = k && typeof k === 'object' ? k.id : k, di = id && CAT[id] ? CAT[id].disc : id || 'stock', T0 = TOURS[di] || TOURS.stock || {}, tid = Versions.base(t), vd = typeof t === 'string' ? TRACKS[t] : t;
  let v = tid && T0[tid] ? T0[tid] * Epoques.lapK(di, tid) * ((vd && vd.tourK) || 1) : 0;          // tourK : tracé plus court ou plus long que l'original (05se-versions.js)
  if (!v) {
    if (!_tourK[di]) { const L = Object.keys(T0).filter((x) => TRACKS[x]).map((x) => T0[x] * Epoques.lapK(di, x) / lapRef(x, di)).sort((a, b) => a - b); _tourK[di] = L[L.length >> 1] || 0.8; }
    v = lapRef(t, k) * _tourK[di];
  }
  if (vd && vd.surf) v *= solLent(di, tid, vd.surf);          // la boue et le sable freinent aussi (05zu-sols.js)
  return v * (ph > 0 ? TOUR_REAL[di] || 1.1 : 1);
}
const lapRace = (t, k) => lapReal(t, k) * 1.04;          // au milieu du peloton : l'allure qui sert aux écarts, à l'essence et aux arrêts tant qu'aucun tour n'est mesuré
/* un podium : dans les trois premiers, s'il y a plus de trois partants (en drift et en duel, perdre donnait « Podium ! » et comptait comme un podium) */
const isPod = (r) => r === 1 || (r > 1 && r <= 3 && ((Game.mode === 'career' && Game.career ? (catDisc(Game.career) || {}).field : Game.fieldN) || 22) > 3);
/* durée d'une course (s) : le vainqueur tourne 3 % moins vite que seul en piste, et perd 5 s au départ */
const raceSecs = (n, t, k, ph) => 5 + n * lapReal(t, k, ph) * 1.03;
const lapsForMin = (min, t, k, ph) => Math.max(3, Math.round((min * 60 - 5) / (lapReal(t, k, ph) * 1.03)));
/* contre-la-montre : l'or se gagne au rythme d'un bon pilote dans toutes les catégories (avant : donné en endurance, dur en kart) */
const TT_K = [0, 1.09, 1.04, 1.01, 0.98], MEDAILLES = ['Aucune médaille', 'Bronze', 'Argent', 'Or', 'Platine'];          // platine : mieux que le bon pilote, un tour sans faute
const ttGoal = (m, t, k) => lapReal(t, k, 0) * TT_K[m];          // le chrono se court toujours en conduite Facile, la même pour tous (15-game.js)
const ttMedal = (sec, t, k) => (sec > 0 && isFinite(sec) ? [4, 3, 2, 1].find((m) => sec <= ttGoal(m, t, k)) || 0 : 0);
/* au passage de la ligne : la médaille de ce tour, et ce qui manque pour la suivante */
const ttSay = (sec, t, k) => { const m = ttMedal(sec, t, k), n = m < 4 ? sec - ttGoal(m + 1, t, k) : 0; return (m ? ' · ' + T(MEDAILLES[m]) : '') + (n > 0 ? ' · ' + T('{m} à {s} s', { m: T(MEDAILLES[m + 1]), s: dec(n, 2) }) : ''); };
const ttKey = (gk) => 'ta:' + gk.replace(':', '_');          // médaille du chrono : par catégorie et par circuit (gk = « catégorie:circuit »)
/* circuit de l'éditeur : le modèle de tour est refait avec la pointe, l'accélération, l'adhérence et le freinage de la catégorie
   (audit 6 : avec un simple coefficient, l'estimation était fausse de 20 % en GT et de 85 % en karting sur un grand circuit, où la pointe compte plus) */
function userLap(d, di) {
  const D = typeof DISC !== 'undefined' && Epoques.disc(DISC[di]); if (!D || !D.k || typeof CE === 'undefined' || !CE.lapModel) return 0;
  const c = d._lapD || (d._lapD = {}), key = D.era || di; if (c[key]) return c[key];
  const k = D.k, M = CE.MODEL, dirt = d.surface === 'dirt' && k.dirt ? k.dirt : 1, a = typeof AERO_OF !== 'undefined' ? Epoques.aero(di) : 0;
  const m = { aLat: M.aLat * k.grip * dirt * (1 + 0.5 * a), acc: M.acc * k.accel, brk: M.brk * k.brake * (1 + 0.3 * a), vTop: M.vTop * k.vMax, k: M.k };          // appui : un peu plus de grip et de freinage en moyenne
  return (c[key] = CE.lapModel(d.segs, d.gripK || 1, m).lap * (LAP_FIX[di] || 1));
}
const LAP_FIX = { kart: 0.84 };          // correction par catégorie après mesure (karting : tours réels 16 % plus courts que le modèle, médiane de 9 circuits dessinés)
/* vitesse de pointe atteignable face à la vitesse-objectif d'un circuit (speedGoal, réglée en stock-car) : même simulation */
const SPD_K = { stock: 1, gt: 1.13, gp: 1.32, fesp: 1.27, hyper: 1.24, proto: 1.16, fe: 1.22, indy: 1.14, truck: 0.95, retro: 0.86, late: 0.95, legends: 0.7, smod: 1, dirt: 1.11,
  midget: 1.1, sprint: 1.22, rx: 1.17, drift: 1.07, monster: 0.75, kart: 0.56, mower: 0.37, derby: 0.8, tour: 0.99, heavy: 0.7 };          // tondeuse : 2/3 de la pointe d'un kart (mesuré sur le même kartodrome) ; monster et Legends : pointe abaissée (audit 6)
function speedRef(t, k) {
  const d = typeof t === 'string' ? TRACKS[t] : t; if (!d) return 60;
  const id = k && typeof k === 'object' ? k.id : k, di = id && typeof CAT !== 'undefined' && CAT[id] ? CAT[id].disc : id;
  return (d.speedGoal || 60) * (SPD_K[di] || 1) * Epoques.spdK(di) / (SPD_K[d.lapCat] || 1);
}
const REAL_LAPS = { short: 400, inter: 267, super: 188, roval: 109 };   // tours d'une vraie course sur ce tracé (100 %)
const DIST = [{ min: 5 }, { min: 7 }, { min: 10 }, { pct: 5 }, { pct: 10 }, { pct: 25 }, { pct: 50 }, { pct: 100 }];
const CORE = 22;                                                       // titulaires (ids 0-21) ; les invités (22+) ne marquent pas de points au championnat
const STAGE_PTS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

/* difficulté 0-100 -> allure, erreurs, progression et gains (interpolation entre Facile 25, Normal 50, Difficile 75, prolongée aux extrémités) */
function diffFromSkill(sk) {
  const D = CFG.diff, k = clamp(sk, 0, 100) / 25 - 1, i = clamp(Math.floor(k), 0, 1), f = k - i;      // k : -1..3
  const a = D[i], b = D[i + 1], L = (x, y) => x + (y - x) * f;
  return { pace: clamp(L(a.pace, b.pace), 0.93, 1.05), mist: clamp(L(a.mist, b.mist), 0.2, 2.6), prog: clamp(L(a.prog, b.prog), 0, 2), pay: 1 + (clamp(L(a.pay, b.pay), 0.6, 1.6) - 1) * 0.4, line: clamp(L(a.line, b.line), 0.2, 1) };          // volet C : la difficulté ne module plus les primes qu'à 40 % (avant : double peine / double récompense pleine)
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
    const n = Rules.fieldSize(G, Track.id), keep = Rules.entries(G, n);          // taille du plateau : circuit, choix de la course rapide, limite de la catégorie et de la saison de l'histoire (avant : surcouches de 15p et 15zq)
    for (const c of G.cars) {
      c.absent = !keep.has(c);                                             // le joueur est toujours là
      if (c.absent) { c.gone = true; c.out = true; c.group.visible = false; c.pit = null; }
    }
    G.fieldN = Math.min(n, keep.size);
  },
  /* audit 8 (lot A3) : les engagés, écurie par écurie (deux pilotes chacune). Hors carrière, les baquets vont dans l'ordre (ids 1-2 = écurie 0…),
     ce qui garde des écuries entières. En carrière, quand le plateau est réduit (petits ovales, catégories à 16 ou 18 voitures,
     finale de rallycross à 6), les places se gagnent en qualifications (Weekend.qualify) ; au-delà de 22 voitures, des invités */
  entries(G, n) {
    if (G.qm && G.qm.id === 'duel') return new Set([G.player, G.cars[G.qm.foe]]);          // duel : toi et ton adversaire
    if (G.qm && G.qm.id === 'inv') { const k = new Set([G.player]); for (const i of G.qm.ids) if (k.size < n && G.cars[i]) k.add(G.cars[i]); return k; }          // épreuve sur invitation : ses engagés
    const keep = new Set([G.player]), cr = G.mode === 'career' && !G.special && G.career && G.career.started ? G.career : null;
    if (!cr || (typeof Hist !== 'undefined' && Hist.season(cr))) { const qt = !cr && G.quickTeam ? G.quickTeam() : -1; if (qt >= 0) { const m = G.cars.find((c) => c.id === 2 * qt + 1); if (m && n > 1) keep.add(m); } /* lot G : l'écurie choisie en course rapide : ton coéquipier est toujours au départ */ for (const c of G.cars) if (keep.size < n && c.idx > 0) keep.add(c); return keep; }          // histoire : ses saisons comptent les pilotes dans l'ordre
    const NC = CFG.race.cars, run = Weekend.runSes(cr), car = (id) => { const c = G.cars.find((x) => x.id === id); if (c && keep.size < n) keep.add(c); };
    if (run && run.k === 'duels') { car(Weekend.foe(cr)); return keep; }          // drift : ton adversaire du tableau
    if (run && run.k === 'lcq') { for (const id of Weekend.lcqTail(cr)) car(id); return keep; }          // volet B v6 : repêchage, seuls les 8 derniers sont en piste
    if (run && run.k === 'freestyle' && Weekend.raceResIds(cr)) { for (const id of Weekend.raceResIds(cr)) car(id); return keep; }          // freestyle : les mêmes engagés que la course
    const dnq = (Weekend.state(cr).dnq || []);
    if (dnq.length) { for (const id of (Weekend.state(cr).grid || [])) if (!dnq.includes(id)) car(id); return keep; }          // finale de repêchage : les qualifiés directs et les transférés, personne d'autre (les places des DNQ restent vides)
    if (n >= 12) { car(Meta.mateOf(cr)); if (cr.rival > 0) car(cr.rival); }          // il y a de la place : ton coéquipier et ton rival sont toujours là
    for (const id of Weekend.qualify(cr)) car(id);          // les autres places se gagnent en qualifications
    for (const c of G.cars) if (c.id >= NC && keep.size < n) keep.add(c);          // au-delà de 22 : les invités
    return keep;
  },
  /* même calcul que setupField (et la limite de la catégorie, 15p), mais avant de charger le circuit : sert à dessiner le bon nombre de boîtes */
  fieldSize(G, tid) {
    const sp = G.special, len = G.cars.length; if (sp && sp.id === 'rejeu') return clamp(sp.n | 0, 1, len);          // replay gardé : les stands de la course filmée
    let n = sp && sp.id === 'duo' && sp.n ? Math.min(sp.n, len) : sp && sp.id !== 'endu' ? Math.min(22, len) : Math.min(len, (G.mode === 'quick' && !sp && (Save.quick.last.field || gridAuto(G.curDisc || DISC.stock, tid))) || (G.curDisc && G.curDisc.fieldDef) || FIELD[Versions.base(tid)] || 22)          // volet E : plateau de la discipline (Indy 27, régionale et endurance 30);
    const D = G.curDisc; if (D && D.field && (!sp || sp.id !== 'duo')) n = Math.min(n, D.field);
    if (sp && sp.id === 'ta') n = 1; if (!sp && D && D.scoring === 'drift' && G.mode === 'quick' && !G.qm && !G.netRun) n = Drift.fiche(G).cars;          // drift : le format choisi
    return Math.max(1, n);
  },
  laps(G, career) {
    if (G.qm || Fun.active()) return G.qmLaps();
    const o = G.profile.opt, D = DIST[o.laps] || DIST[1], tdef = Track.def;
    if (!career && Drift.isOn(G) && !G.netRun && !G.special) return Drift.laps(G, tdef);          // drift : un passage d'une bonne minute
    if (career) { const w = G.wkRun; return w && w.dist ? Math.max(3, Math.round(G.venue.laps * w.dist)) : G.venue.laps; }          // carrière : tours de la manche ; R4 : course sprint plus courte (distance du format de la série)
    if (D.pct) return Math.max(3, Math.round((REAL_LAPS[Track.lieuId] || 200) * (Track.def.trace ? (TRACKS[Track.lieuId].len || Track.total) / Track.total : 1) * D.pct / 100));
    return lapsForMin(D.min, tdef, G.curDisc);
  },
  /* manches et prolongation : règles des séries de stock-cars (NASCAR) seulement ; ni en karting, ni en monoplace, ni en endurance */
  stageSeries: (G) => !!Weekend.fmtOf((G.curDisc || DISC.stock).id).stages,          // R4 : lu dans le tableau des formats (15zze-weekend.js)
  /* manches : fin des manches 1 et 2 à ~25 % et ~50 % de la distance */
  setupStages(G) {
    const R = G.race; R.stages = []; R.stageNo = 0; R.stagePts = {}; R.gwc = 0; R.cphase = ''; R.restartT = 0; R.rsT = 0; R._frozen = null; R._pitPhase = ''; R._controlled = false;
    if (G.profile.opt.stages && !G.special && R.laps >= 8 && this.stageSeries(G)) R.stages = [Math.max(2, Math.round(R.laps * 0.25)), Math.max(4, Math.round(R.laps * 0.5))];
    for (const c of G.cars) { c.pen = null; c.warn = 0; c.capV = 0; c.restartLat = null; c.limiter = false; c._tailEnd = false; c._demote = 0; }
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
  /* séries à procédure de neutralisation complète (gel d'ordre, stands par phases, relance ordonnée) */
  usCaution: (G) => !!(G.curDisc && /^(stock|truck)$/.test(G.curDisc.id)),
  /* neutralisation : drapeau jaune + voiture de sécurité.
     Stock-car et camions (procédure NASCAR, A36/A45) : l'ordre est GELÉ au déclenchement (photo des positions),
     tout le monde se range en file derrière la voiture de sécurité, les stands sont d'abord fermés, puis ouverts
     aux voitures dans le tour du leader, puis à toutes ; dépasser sous neutralisation = rendre la place sous 6 s
     sinon queue de file. Fin de manche = neutralisation CONTRÔLÉE : ni lucky dog ni vague de retardataires,
     relance dans l'ordre gelé (ceux qui se sont arrêtés repartent derrière ceux qui sont restés en piste,
     dans leur ordre gelé). Accident : lucky dog et vague restent, comme en vrai. */
  caution(G, why) {
    const R = G.race;
    if (R.flag === 'yellow') { R.clearT = 0; return; }
    R.flag = 'yellow'; R.flagT = 0; R.clearT = 0; R.cphase = 'pace'; R.cwhy = why; Caution.cap = 0; G.stats.cautions++;
    const start = why === 'start' || why === 'formation', us = this.usCaution(G) && !start;          // départ lancé, tour de formation : on suit la voiture de sécurité, ni ordre gelé, ni stands ouverts, ni faux « accident »
    R._controlled = why === 'stage' && us;
    const ld = G.order.find((c) => !c.gone && !c.out); if (ld) PaceCar.spawn(ld);
    R._frozen = null; R._pitPhase = ''; R._pitCaution = null;
    if (us) {
      const run = G.order.filter((c) => !c.gone && !c.out && !c.absent).sort((a, b) => b.dist - a.dist);
      R._frozen = run.map((c) => c.id); R._frozenPos = {}; R._frozen.forEach((id, i) => { R._frozenPos[id] = i; });
      R._pitCaution = new Set(); for (const c of G.cars) { c._ypT = 0; c._ypDone = false; }
      R._pitPhase = 'closed';
      R._pitLeadAt = G.time + (R._controlled ? 5 : 9); R._pitAllAt = G.time + (R._controlled ? 11 : 17);
      G.pitsClosedUntil = R._pitLeadAt;
      const mine = R._frozenPos[G.player.id];
      if (R._controlled) { G.flagBanner = { txt: T('NEUTRALISATION CONTRÔLÉE'), cls: 'yel', until: G.time + 2.6 }; G.detail(T('Fin de manche : ordre gelé (tu es P{r}), stands fermés puis ouverts, relance dans cet ordre', { r: mine + 1 }), 3800); }
      else { G.flagBanner = { txt: 'DRAPEAU JAUNE', cls: 'yel', until: G.time + 2.4 }; G.detail(T('Ordre gelé (tu es P{r}) : file derrière la voiture de sécurité, stands fermés, pas de dépassement', { r: mine + 1 }), 3800); }
      if (!R._controlled) { const dog = run.find((c) => c !== ld && ld && c.dist < ld.dist - Track.total * 0.9); R._dog = dog ? dog.id : -1; if (dog) { dog.dist += Track.total; dog.lapNo = Math.min(R.laps, (dog.lapNo || 1) + 1); G.detail(T('Lucky dog : {n} récupère un tour', { n: dog.name }), 2800); } }
    } else if (G.curDisc && G.curDisc.id === 'indy' && !start) {
      G.pitsClosedUntil = G.time + 18; const dog = G.order.find((c) => c !== ld && !c.gone && !c.out && !c.absent && ld && c.dist < ld.dist - Track.total * 0.9); R._dog = dog ? dog.id : -1; if (dog) { dog.dist += Track.total; dog.lapNo = Math.min(R.laps, (dog.lapNo || 1) + 1); G.detail(T('Lucky dog : {n} récupère un tour', { n: dog.name }), 2800); }
      G.flagBanner = { txt: 'DRAPEAU JAUNE', cls: 'yel', until: G.time + 2.4 }; G.detail('Accident ! Voiture de sécurité, dépassements interdits', 2800);
    } else if (why !== 'stage' && !start) { G.flagBanner = { txt: 'DRAPEAU JAUNE', cls: 'yel', until: G.time + 2.4 }; G.detail('Accident ! Voiture de sécurité, dépassements interdits', 2800); }
    Sound.horn();
  },
  /* les stands sont-ils ouverts pour cette voiture ? (phases de la neutralisation US ; urgence toujours admise) */
  pitOpenFor(G, c) {
    const R = G.race;
    if (R.flag !== 'yellow' || !R._pitPhase) return !(G.pitsClosedUntil && G.time < G.pitsClosedUntil && R.flag === 'yellow');
    if (c.flat || c.dmg >= 60 || (Phys.fuel && c.fuel <= 0)) return true;          // urgence : crevaison, gros dégâts, panne sèche
    if (R._pitPhase === 'all') return true;
    if (R._pitPhase === 'closed') return false;
    const ld = G.order.find((x) => !x.gone && !x.out && !x.absent);          // phase « leader » : voitures dans le tour du leader
    return !ld || c.dist > ld.dist - Track.total * 0.9;
  },
  /* phases des stands + dépassements IA sous neutralisation (le joueur est jugé par Incidents.passCheck). Refonte 2027 : une voiture passée par les stands
     ou déjà renvoyée en queue ne compte plus ; avant, toutes celles de derrière étaient « passées devant elle » et punies l'une après l'autre */
  cautionStep(G, dt) {
    const R = G.race; if (R.flag !== 'yellow' || !R._frozen) return;
    if (R._pitPhase === 'closed' && G.time >= R._pitLeadAt) { R._pitPhase = 'lead'; G.detail(T('Stands ouverts pour les voitures dans le tour du leader'), 3000); }
    if (R._pitPhase === 'lead' && G.time >= R._pitAllAt) { R._pitPhase = 'all'; G.detail(T('Stands ouverts pour tout le monde'), 3000); }
    for (const c of G.cars) if (c.pit && R._pitCaution) R._pitCaution.add(c.id);
    if (R.cphase !== 'pace' && R.cphase !== 'restart') return;
    const byId = {}; for (const c of G.cars) byId[c.id] = c;
    for (let i = 1; i < R._frozen.length; i++) {
      const c = byId[R._frozen[i]]; if (!c || c === G.player || c.gone || c.out || c.pit || c._ypDone) continue;
      let f = null; for (let k = i - 1; k >= 0; k--) { const o = byId[R._frozen[k]]; if (o && !o.gone && !o.out && !o.pit && !o._ypDone && !(R._pitCaution && R._pitCaution.has(o.id)) && Math.hypot(o.vx, o.vz) > 9 && o.dmg < 70) { f = o; break; } }
      if (f && c.dist > f.dist + 7) {
        c._ypT = (c._ypT || 0) + dt;
        const cap = CFG.race.paceSpeed * 0.6; if (!c.capV || cap < c.capV) c.capV = cap;          // elle lève le pied pour rendre la place (à 0,78, elle roulait comme la file et ne la rendait jamais)
        if (c._ypT > 6) { c._ypDone = true; c._ypT = 0; this.penalize(G, c, 'yellow'); G.detail(T('Dépassement sous neutralisation : {n} relancera en queue de file', { n: c.name }), 3000); }
      } else c._ypT = Math.max(0, (c._ypT || 0) - dt);
    }
  },
  /* ordre de relance : ordre gelé, ceux qui se sont arrêtés derrière ceux restés en piste, pénalisés en queue */
  restartOrder(G) {
    const R = G.race, run = G.order.filter((c) => !c.gone && !c.out && !c.pit && !c.absent);
    if (!R._frozen) return run.sort((a, b) => b.dist - a.dist);
    const pos = (c) => R._frozenPos[c.id] == null ? 999 : R._frozenPos[c.id];
    return run.sort((a, b) => ((a._tailEnd ? 2 : R._pitCaution && R._pitCaution.has(a.id) ? 1 : 0) - (b._tailEnd ? 2 : R._pitCaution && R._pitCaution.has(b.id) ? 1 : 0)) || pos(a) - pos(b));
  },
  /* la piste est dégagée : la voiture de sécurité rentre, le peloton se range en double file */
  beginRestart(G) {
    const R = G.race; if (R.cphase !== 'pace') return; R.restarts = (R.restarts || 0) + 1;
    R.cphase = 'restart'; R.restartT = 0; PaceCar.leave();
    const one = this.singleFile(G), us = G.curDisc && /^(stock|truck|indy)$/.test(G.curDisc.id) && R.cwhy !== 'start' && R.cwhy !== 'formation';
    /* A36/A45 : vague de retardataires (« wave-around ») avant la relance US : ceux qui sont à un tour
       récupèrent leur tour (le lucky dog, déjà servi, n'en prend pas un deuxième). */
    if (us && !R._controlled) {
      const run0 = G.order.filter((c) => !c.gone && !c.out && !c.absent), ld = run0[0], waved = [];
      if (ld) for (const c of run0) if (c !== ld && c.id !== R._dog && !c.pit && c.dist < ld.dist - Track.total * 0.9) { c.dist += Track.total; c.lapNo = Math.min(R.laps, (c.lapNo || 1) + 1); waved.push(c); }
      if (waved.length) G.detail(T('Vague de retardataires : {n} récupère(nt) un tour', { n: waved.map((c) => c.name).join(', ') }), 3200);
      G.updateRanking();
    }
    /* relance ordonnée (stock-car/camions) : l'ordre gelé fait foi. On ne touche aux distances que le minimum
       pour que le classement de relance soit cet ordre (un dépassement sous jaune ou un arrêt ne paie pas),
       sans repasser sous le début du tour en cours. */
    let ordered = null;
    if (us && R._frozen) {
      ordered = this.restartOrder(G);
      for (let i = 1; i < ordered.length; i++) {
        const c = ordered[i], maxD = ordered[i - 1].dist - 8, floorD = (c.lapIdx || 0) * Track.total + 2;
        if (c.dist > maxD) c.dist = Math.max(floorD, maxD);
      }
      G.updateRanking();
    }
    /* A36/A45 : choix de file à la relance (double file US) : chacun choisit intérieur ou extérieur et se
       range derrière le dernier de sa file ; toi, ta file est celle où tu te places pendant la relance.
       Neutralisation contrôlée : pas de choix, les files suivent l'ordre gelé (intérieur, extérieur, …). */
    for (const c of G.cars) c._rLane = null;
    if (us && !one) {
      const run1 = (ordered || G.order.filter((c) => !c.gone && !c.out && !c.pit).sort((a, b) => (a._tailEnd ? 1 : 0) - (b._tailEnd ? 1 : 0) || b.dist - a.dist)).concat(ordered ? G.cars.filter((c) => c.pit && !c.gone && !c.out && !c.absent) : []), cnt = { in: 0, out: 0 };          // volet D : pénalisés en dernier ; encore aux stands = queue de file à la sortie
      run1.forEach((c, i) => {
        let inside;
        if (R._controlled) inside = i % 2 === 0;
        else if (c._tailEnd) inside = cnt.in >= cnt.out;          // au bout de la file la plus longue (« tail end of the longest line »)
        else if (c === G.player) inside = c.pj.lat >= 0;
        else if (cnt.in > cnt.out + 1) inside = false;
        else if (cnt.out > cnt.in + 1) inside = true;
        else inside = G.rng() < (c.ai && c.ai.aggr > 0.65 ? 0.45 : 0.68);          // l'intérieur d'abord, les agressifs tentent l'extérieur
        c._rLane = inside ? 3.2 : -3.4; cnt[inside ? 'in' : 'out']++;
      });
    }
    G.flagBanner = { txt: one ? 'RELANCE EN FILE INDIENNE' : 'RELANCE EN DOUBLE FILE', cls: 'yel', until: G.time + 2.4 };
    const run = ordered || G.order.filter((c) => !c.gone && !c.out && !c.pit), k = run.indexOf(G.player);
    if (k >= 0 && one) G.toast(T('Relance en file indienne : P{r}', { r: k + 1 }), 2600);
    else if (k >= 0 && R._controlled) G.toast(T('Relance dans l\'ordre gelé : P{r}, file {f}', { r: k + 1, f: T(k % 2 === 0 ? 'intérieure' : 'extérieure') }), 3200);
    else if (k >= 0 && us) G.toast(T('Relance : choisis ta file, intérieur ou extérieur (P{r})', { r: k + 1 }), 3200);          // A36/A45
    else if (k >= 0 && !R.formation) G.toast(T(R.cwhy === 'start' || R.cwhy === 'formation' ? 'Départ lancé : file {f}, P{r}' : 'Relance : file {f}, P{r}', { f: T(R.rolling && G.player.startLane === 2 ? 'du milieu' : (G.player.startLane && R.rolling ? G.player.startLane > 0 : k % 2 === 0) ? 'intérieure' : 'extérieure'), r: k + 1 }), 2600);
  },
  /* audit 6 : Grand Prix, formule électrique, endurance et GT relancent en file indienne derrière la voiture de sécurité (le départ lancé reste en double file) */
  singleFile(G) { const R = G.race, D = G.curDisc; return !!D && /^(gp|fesp|freg|fe|proto|hyper|gt|tour|heavy)$/.test(D.id) && R.cwhy !== 'start' && R.cwhy !== 'formation'; },
  greenFlag(G) {
    const R = G.race, ld = G.order.find((c) => !c.gone && !c.out);
    R.cphase = ''; PaceCar.hide(); R.rsT = G.time; R._frozen = null; R._pitPhase = ''; R._controlled = false; G.pitsClosedUntil = 0;          // heure de la relance : l'IA reste prudente quelques secondes (10-ai.js)
    for (const c of G.cars) { c.capV = 0; c.restartLat = null; c._rLane = null; c._tailEnd = false; }
    if (R.gwc && ld && R.laps - ld.lapIdx < 2) R.laps = ld.lapIdx + 2;           // prolongation : il faut 2 tours en vert
    G.clearYellow(); G.player.boostT = 15;
  },
  /* chaque image : vitesse imposée sous neutralisation, file de relance, voiture de sécurité, direction de course */
  update(G, dt) {
    const R = G.race, pace = CFG.race.paceSpeed;
    PaceCar.update(dt, G); this.wrongWay(G, dt);          // cautionStep après l'attribution des capV ci-dessous, sinon le « lève le pied » des dépassements IA est écrasé
    if (R.flag === 'yellow' && R.cphase) {
      const run = G.order.filter((c) => !c.gone && !c.out && !c.pit).sort((a, b) => b.dist - a.dist), one = R.cphase === 'restart' && this.singleFile(G);
      for (const c of G.cars) { c.capV = 0; c.restartLat = null; }
      run.forEach((c, i) => {
        if (i === 0) {
          if (PaceCar.state !== 'off') { const gap = Track.wrapDelta(PaceCar.s, c.pj.s); c.capV = clamp(pace + (gap - 30) * 0.25, pace * 0.6, pace * 1.4); }
          else c.capV = pace;
        } else c.capV = R.cphase === 'restart' ? (c._tailEnd ? pace * 0.72 : pace * 1.15) : pace * 1.35;          // volet D : le pénalisé recule en queue de peloton pendant la relance
        c.restartLat = R.cphase === 'restart' ? (one ? 0 : c._rLane != null ? c._rLane : i % 2 === 0 ? 3.2 : -3.4) : null;          // A36/A45 : file choisie
      });
      this.cautionStep(G, dt);
      if (R.cphase === 'restart') {
        if (!R._controlled && G.player._rLane != null && Math.abs(G.player.pj.lat) > 1.2) G.player._rLane = G.player.pj.lat > 0 ? 3.2 : -3.4;          // A36/A45 : tu choisis en te plaçant
        R.restartT += dt; const ld = run[0];
        const ss = ld ? Track.sSigned(ld.pj.s) : 0;
        const late = R.cwhy === 'start' ? ((R.laps || 0) >= 5 ? 60 : 18) : R.cwhy === 'formation' ? ((R.laps || 0) >= 5 ? 120 : 45) : 70;          // A16 : plafond relevé quand le tour complet est demandé
        /* A15 : retour de formation conduit — les feux ne partent que quand chacun est (presque) sur sa case ;
           le plafond de temps reste le repli pour un retardataire ou un joueur qui s'arrête. */
        /* départ lancé (indy) : la file ne s'arrête sur aucune case, le vert tombe à l'approche de la ligne comme toute relance (avant : 40 s à 2 min de jaune) */
        const inPlace = R.cwhy !== 'formation' || (ld && ld.dist > Track.total * 0.5 && (G.gridSlots || []).every((g) => g.c.gone || g.c.out || g.c.absent || (g.s + Track.total - g.c.dist) < 9));
        if ((PaceCar.state === 'off' && ld && (R.cwhy === 'formation' && !R.rolling ? inPlace : ss > -200 && ss < -20)) || R.restartT > late) this.greenFlag(G);
      }
    }
    if (R.state !== 'green') return;
    // direction de course
    const PT = CFG.pit, p = G.player, now = G.time, HW = Track.HW, oval = !!Track.def.apron && !(Track.def.apronOuter > 0);          // ovale : accotement intérieur sous la ligne jaune ; routier (accotements des deux côtés) : tout ce qui dépasse la piste
    for (const c of G.cars) {
      if (c.gone || c.out) continue;
      const ss = Track.sSigned(c.pj.s), inLane = Track.inPit(c.pj.s, c.pj.lat) && ss > PT.laneStart && ss < PT.laneEnd && c.pj.lat > Track.apronLat + 2;
      /* audit 8 (lot E) : ce que les commissaires regardent après un choc (2 s d'historique) : sortie de piste, coup de frein, vitesse */
      const h = c._stw || (c._stw = { off: -99, bk: -99, hitT: -99, hitBy: -1, vT: 0, k: 0, v: [0, 0, 0, 0, 0, 0, 0, 0] });
      if (!c.pit && Math.abs(c.pj.lat) > HW + 1 && !(oval && c.pj.lat > 0) && !inLane) h.off = now;          // dans l'herbe, le bac ou le dégagement (pas l'accotement intérieur d'un ovale)
      if ((c.brk || 0) > 0.3) h.bk = now;
      h.vT += dt; if (h.vT >= 0.25) { h.vT = 0; h.v[h.k] = c.vf || 0; h.k = (h.k + 1) % 8; }
      /* vitesse dans la voie : au-delà de la limite pendant plus d'une demi-seconde (le temps de freiner pour qui y entre par erreur), et pas
         juste après un choc (poussée par celle de derrière : banc penal.js, gp:urbain, une voiture à 16 m/s envoyée à 31 m/s) */
      if (inLane && Math.hypot(c.vx, c.vz) > PT.limit + 1.5 && !c.speedPen) { c._spT = (c._spT || 0) + dt; if (c._spT > 0.5 && now - (h.hitT == null ? -99 : h.hitT) > 1.5) { c.speedPen = true; const ex = (Math.hypot(c.vx, c.vz) - PT.limit) * 3.6; this.penalize(G, c, 'speed', { k: ex > 25 ? 'dt' : 5 + Math.floor(ex / 10) * 5 }); } } else c._spT = 0;          // A29 : limite selon les stands du circuit, barème proportionnel à l'excès
      if (!inLane && ss > PT.laneEnd + 20) c.speedPen = false;
      if (c.pen) {
        if (c.pen.serving && ss > PT.laneEnd && !inLane) { if (c.pen.k !== 'sg' || c.pen.stopped) { this.served(G, c); continue; } c.pen.serving = false; }          // stop-and-go : il faut s'être arrêté à sa boîte
        if (inLane) c.pen.serving = true;
        if (c.lapNo > c.pen.by) {          // audit 8 (lot E) : non faite dans les 3 tours, 30 s (40 s pour un stop-and-go) ajoutées au temps ; avant, un tour entier
          const of = c.pen.why, k0 = c.pen.k; c.pen = null;
          if (this.usPos(G)) { c._demote = (c._demote || 0) + 1; G.penLog.push({ id: c.id, why: 'late', k: 'demote', s: 0, of, lap: c.lapNo });          // volet D : aux États-Unis, pas de secondes — classé en queue de son tour
            if (c === p) { G.flagBanner = { txt: T('QUEUE DE TOUR'), cls: 'red', until: G.time + 2.2 }; G.toast(T('Passage non effectué : tu seras classé en queue de ton tour'), 3200); } }
          else { const s = this.LATE[k0] || 30; c.penF = (c.penF || 0) + s; c.penTot = (c.penTot || 0) + s;
            G.penLog.push({ id: c.id, why: 'late', k: 'f', s, of, lap: c.lapNo });
            if (c === p) { G.flagBanner = { txt: T('+{s} S', { s }), cls: 'red', until: G.time + 2.2 }; G.toast(T('Pénalité non effectuée : {s} s ajoutées à ton temps', { s }), 3000); } }
        }
      }
    }
    this.judge(G);
    /* dépassement sous la ligne jaune (ovale) ou hors de la piste (routier) : la place se rend dans les 6 s, sinon 5 s. Audit 8 (lot E) :
       avant, la règle de la ligne jaune valait sur tous les circuits à accotement, routiers compris (d'un seul côté de la piste), et punissait
       sur-le-champ, sans laisser rendre la place (Vallon : trois fois 5 s pour la même IA en 6 tours). L'IA rend la place en levant le pied. */
    for (const c of G.cars) {
      if (c.gone || c.out || c.absent || c.finished) { if (c._gb) this.gbEnd(c); continue; }
      const pss = Track.sSigned(c.pj.s), nearPits = pss > PT.entryS - 60 && pss < PT.exitS + 40;          // en entrant ou en sortant des stands, on roule sous la ligne : pas de pénalité
      const v = Math.abs(c.vf || 0), h = c._stw || {};
      const below = !c.pit && !nearPits && !(this.era(G) && !this.era(G).limits) && (oval ? Track.def.apron && c.pj.lat > HW + 0.6 && v > 30 : now - (h.off == null ? -99 : h.off) < 1 && v > 22);
      if (c._gb) {
        const o = c._gb.o;
        if (o.gone || o.out || o.pit || o.absent || c.rank > o.rank || R.flag === 'yellow') this.gbEnd(c);          // place rendue (ou l'autre n'est plus là)
        else if (now - c._gb.t > 6) { const why = c._gb.why; this.gbEnd(c); this.penalize(G, c, why); }
        else if (c.ai && c !== p) {          // l'IA lève le pied (30 % sous ce que la piste permet ici ; à 15 %, elle ne rendait souvent la place qu'après les 6 s) pour laisser repasser ; se caler sur la vitesse de l'autre ne marchait pas : il la suivait, et les deux ralentissaient ensemble
          const cap = Math.max(12, 0.7 * this.vNeed(c)); if (!c.capV || c.capV === c._gb.cap || cap < c.capV) { c.capV = cap; c._gb.cap = cap; }
          if (o.ai && o.ai.cool > 0) o.ai.cool = 0;          // et celle de derrière tente sa chance tout de suite
        }
      } else if (below && !c.pen && !R.formation && R.flag !== 'yellow' && c._rk != null && c.rank < c._rk) {
        const o = G.order[c.rank];          // la voiture juste derrière, si elle était devant
        if (o && o._rk != null && o._rk < c._rk && !o.pit && !o.gone) {
          c._gb = { o, t: now, why: oval ? 'apron' : 'gain', cap: 0 };
          if (c === p) G.toast(T(oval ? 'Sous la ligne jaune : rends la place à #{n}' : 'Dépassement hors de la piste : rends la place à #{n}', { n: o.num }), 3000);
        }
      }
    }
    for (const c of G.cars) c._rk = c.rank;          // places d'avant ce pas : qui a doublé qui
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
  /* ---------- pénalités (audit 8, lot E) ----------
     Un barème pour toutes les catégories : 5 s, 10 s, passage par les stands ('dt'), stop-and-go de 10 s ('sg'). Les secondes se purgent
     au prochain arrêt (la voiture attend avant le travail des mécaniciens), sinon elles s'ajoutent au temps à l'arrivée. Passage et
     stop-and-go se font dans les 3 tours ; donnés trop tard (moins de 3 tours à courir), sans voie des stands ou en plus d'un autre, ils
     deviennent 20 s et 30 s ajoutées au temps ; non faits à temps, 30 s et 40 s. Une règle sautée (arrêt obligatoire, deux gommes,
     relais) coûte ce que coûte un arrêt, plus 10 s.
     Avant : hors monoplaces, kart et rallycross, TOUTE faute valait un passage par les stands (même quatre sorties de piste) ; un passage
     non fait, une règle sautée ou un tour joker oublié coûtaient un tour entier. */
  usPos: (G) => !!(G.curDisc && /^(stock|truck|retro)$/.test(G.curDisc.id)),          // volet D : séries US, pénalités en positions
  POS_WHY: new Set(['speed', 'pitline', 'yellow', 'start', 'apron', 'jump', 'limits']),
  PEN: { speed: 5, pitline: 5, limits: 5, apron: 5, blue: 5, jump: 5, start: 10, yellow: 10, contact: 5, line: 5, squeeze: 5, brake: 5, rejoin: 5, loss: 5, gain: 5, wrong: 10, relay: 'dt', twoComp: 'skip', mstop: 'skip', relayMiss: 'skip', joker: 10 },
  CONV: { dt: 20, sg: 30 }, LATE: { dt: 30, sg: 40 }, SG_STOP: 10,
  pits() { return !(CFG.pit.none || !CFG.pit.K); },
  /* temps perdu par un passage dans la voie des stands : la voie au limiteur et ses bretelles, contre la vitesse moyenne de course */
  laneLoss(G) {
    const PT = CFG.pit; if (!this.pits()) return 0;
    /* la voie longe la ligne droite des stands : on y roulerait bien plus vite que la moyenne du tour (gt:road : 10 s perdues en vrai pour un
       passage, 7 s estimées avec la seule moyenne) ; 85 % de la vitesse de pointe, au moins la moyenne */
    const vAvg = Track.total / Math.max(20, lapRace(Track.def, G.curDisc)), vR = Math.max(vAvg, G.player && G.player.P ? 0.85 * carPerf(G.player, this._pp).vMax : 0), lane = PT.laneEnd - PT.laneStart, ramp = (PT.laneStart - PT.entryS) + (PT.exitS - PT.laneEnd);
    return clamp(lane / PT.limit - lane / vR + ramp * (2 / (vR + PT.limit) - 1 / vR), 6, 40);
  },
  skipS(G) { return Math.max(15, Math.ceil((this.laneLoss(G) + Math.max(CFG.pit.base, pitMinOf(G.curDisc && G.curDisc.id)) + (G.curDisc && G.curDisc.relay ? 6 : 0) + 10) / 5) * 5); },          // avec la durée minimale d'un arrêt et le changement de pilote : sinon, en GT, sauter l'arrêt rapportait 7 s (une règle sautée ne fait jamais gagner de temps)
  /* why : motif (Rules.WHY) ; o (facultatif) : { k: sanction imposée (secondes, 'dt', 'sg', 'skip'), fin: secondes ajoutées au temps
     seulement (règle vérifiée au dernier tour), vid : la victime, d : le détail, at : l'instant du replay } ; rend la décision ou null */
  /* le format de la course, puni même en règles « Simples » : les adversaires s'y plient tous. Avant, en Grand Prix, ils s'arrêtaient pour leur deuxième
     gomme, le joueur non, et il gagnait en partant dernier */
  FORMAT: new Set(['jump', 'twoComp', 'mstop', 'joker', 'relay', 'relayMiss', 'feAtk']),          // feAtk : mode attaque non utilisé (Formule électrique)
  penalize(G, car, why, o) {
    const R = G.race; o = o || {};
    if (!car || car.absent || R.formation) return null;                   // tour de formation : on se remet en place (avant : surcouche de 15n-race.js)
    if (why === 'yellow' && R.rolling) why = 'start';                     // départ lancé : doubler avant la ligne
    if ((G.noPen && why !== 'jump' && (G.netRun || !this.FORMAT.has(why))) || G.derby || (R.state !== 'green' && !o.post)) return null;          // course rapide sans pénalités (le faux départ reste puni, 15zk) ; derby : ni tours ni stands
    if (!Sport.of(G).contact && ((why !== 'jump' && why !== 'wrong') || G.scoreRace())) return null;          // sports sans commissaires (camions monstres, drift) : seuls le faux départ et le contresens y sont punis
    const E = this.era(G);
    if (E && ((!E.pen && why !== 'jump' && why !== 'wrong') || (why === 'speed' && E.pen === 'sec' && !E.limiter))) return null;          // époque sans commissaires, ou Grand Prix sans limite de vitesse aux stands (en stock-car, la limite existe même sans limiteur embarqué)
    let k = o.k != null ? o.k : this.PEN[why] != null ? this.PEN[why] : 5, conv = '';
    /* volet D : fautes de stands et de vitesse aux États-Unis (stock-car, camions, anciennes) — des positions, pas des secondes :
       sous vert, passage par les stands (« pass-through ») ; sous neutralisation, queue de la file la plus longue à la relance
       (« tail end of the longest line ») ; trop tard pour passer, classé en queue de son tour. Les contacts gardent le barème commun. */
    if (this.usPos(G) && this.POS_WHY.has(why)) {
      if (R.flag === 'yellow' && R.cphase) k = 'tail';
      else if (this.pits() && !car.pen && R.laps - car.lapNo >= 3) k = 'dt';
      else k = 'demote';
    }
    if (o.k == null && typeof k === 'number' && G.curDisc) { const sc = { kart: 0.5, rx: 0.5, mower: 0.5, monster: 0.5, drift: 0.5, stock: 1.5, truck: 1.5, indy: 1.5 }[G.curDisc.id]; if (sc) k = Math.max(3, Math.round(k * sc)); }          // A37 : barèmes selon la discipline (courses courtes allégées, ovales US alourdis)
    if (k === 'skip') k = this.skipS(G);
    else if (E && E.pen === 'stop' && typeof k === 'number' && !o.fin && this.pits() && !car.pen && R.laps - car.lapNo >= 3) k = k >= 10 ? 'sg' : 'dt';          // avant les secondes : passage par les stands ou stop-and-go
    if (k === 'dt' || k === 'sg') { if (!this.pits() || car.pen || R.laps - car.lapNo < 3) { conv = k; k = this.CONV[k]; } }
    const fin = typeof k === 'number' && (!!conv || !!o.fin || !this.pits());
    const rec = { id: car.id, why, k: typeof k === 'number' ? (fin ? 'f' : 's') : k, s: typeof k === 'number' ? k : 0, conv, lap: car.lapNo, vid: o.vid, d: o.d || '', at: o.at, rank: car.rank || 0 };          /* v7 : place à l'émission, pour chiffrer le crédit si un report retire la pénalité après coup */
    if (typeof k === 'number') { if (fin) car.penF = (car.penF || 0) + k; else car.penS = (car.penS || 0) + k; car.penTot = (car.penTot || 0) + k; }
    else if (k === 'tail') car._tailEnd = true;
    else if (k === 'demote') car._demote = (car._demote || 0) + 1;
    else car.pen = { why, k, by: car.lapNo + 3, serving: false, stopped: false };
    G.penLog.push(rec);
    if (car === G.player) {
      const w = T(this.WHY[why] || why);
      G.flagBanner = { txt: rec.k === 'dt' ? T('PASSAGE PAR LES STANDS') : rec.k === 'sg' ? T('STOP-AND-GO') : rec.k === 'tail' ? T('QUEUE DE FILE') : rec.k === 'demote' ? T('QUEUE DE TOUR') : T('+{s} S', { s: rec.s }), cls: 'red', until: G.time + 2.4 };
      G.toast(rec.k === 'tail' ? T('Pénalité ({w}) : tu relanceras en queue de la file la plus longue', { w }) : rec.k === 'demote' ? T('Pénalité ({w}) : tu seras classé en queue de ton tour', { w })
        : rec.k === 'dt' ? T('Pénalité ({w}) : passage par les stands dans les 3 tours', { w }) : rec.k === 'sg' ? T('Pénalité ({w}) : stop-and-go de {s} s dans les 3 tours', { w, s: this.SG_STOP })
        : rec.k === 'f' ? T('Pénalité de {s} s ({w}) : ajoutée à ton temps', { s: rec.s, w }) : T('Pénalité de {s} s ({w}) : purgée au prochain arrêt, sinon ajoutée à ton temps', { s: rec.s, w }), 3600);
      if (typeof Chatter !== 'undefined' && Chatter.penalty) Chatter.penalty(G, car, why, rec.s, rec.k);
    } else if (Duo.has(car)) {
      Duo.say(Duo.idxOf(car), rec.k === 'dt' ? T('Pénalité : passage par les stands dans les 3 tours') : rec.k === 'sg' ? T('Pénalité : stop-and-go de {s} s dans les 3 tours', { s: this.SG_STOP }) : rec.k === 'f' ? T('Pénalité de {s} s ajoutée à ton temps', { s: rec.s }) : T('Pénalité de {s} s au prochain arrêt', { s: rec.s }), 5);
    }
    return rec;
  },
  served(G, car) { const k = car.pen && car.pen.k; car.pen = null; if (car === G.player) G.toast(T(k === 'sg' ? 'Stop-and-go effectué' : 'Pénalité effectuée'), 1800); else if (Duo.has(car)) Duo.say(Duo.idxOf(car), T(k === 'sg' ? 'Stop-and-go effectué' : 'Pénalité effectuée'), 3); },
  /* arrivée : les secondes restantes s'ajoutent au temps, et les voitures arrivées sont reclassées (au même nombre de tours) */
  finishPen(G, c) {
    if (c.atkNeed && c.attacks > 0 && !c._atkPen) { c._atkPen = true; this.penalize(G, c, 'feAtk', { k: 10 * c.attacks, fin: true, post: true }); }          // volet E : chaque activation obligatoire non utilisée = 10 s
    for (const q of G.race.inq || []) if (q.off === c && !q.done) { if (!q.J) this.weigh(G, q); this.rule(G, q, true); }          // enquête en cours à l'arrivée : jugée sur la ligne
    const s = (c.penS || 0) + (c.penF || 0);
    if (s > 0) { c.finishTime += s; c.penAdded = s; c.penS = 0; c.penF = 0; if (c === G.player) G.toast(T('{s} s de pénalité ajoutées à ton temps', { s }), 3000); }
    if (c.penMin && c.finishTime <= c.penMin) c.finishTime = c.penMin + 0.001 * c.finishPos;
    if (c === G.player && !G.netRun) this.penPast(G);
    const fin = G.cars.filter((x) => x.finished && !x.absent); if (!fin.some((x) => x.penAdded || x._demote)) return;
    const laps = (x) => Math.round((x.finishDist || 0) / Track.total);
    fin.sort((a, b) => laps(b) - laps(a) || (a._demote ? 1 : 0) - (b._demote ? 1 : 0) || a.finishTime - b.finishTime).forEach((x, i) => { x.finishPos = i + 1; });          // volet D : queue de son tour, derrière tous ceux du même tour
  },
  /* la course se règle quand tu passes la ligne : une voiture encore en piste qui finira avant ton temps pénalisé (ou celui d'un adversaire) est classée
     tout de suite, au temps qu'il lui reste à cette allure. Avant : points et prime de la 16e place, puis 18e au classement affiché */
  penPast(G) {
    const R = G.race, lim = Math.max(...G.cars.map((x) => (x.finished && !x.absent && x.penAdded ? x.finishTime : 0))), now = G.time - R.greenTime + (R.tOff || 0), ok = (t) => isFinite(t) && t > 0;
    for (const x of G.cars) {
      if (x.finished || x.out || x.gone || x.absent) continue;
      const pen = (x.penS || 0) + (x.penF || 0), lap = ok(x.lastLap) ? x.lastLap : ok(x.bestLap) ? x.bestLap : lapRace(Track.def, G.curDisc), t = now + Math.max(0, R.laps - x.dist / Track.total) * lap + pen;
      if (t >= lim) { x.penMin = G.player.finishTime; continue; }          // classée derrière toi au règlement : elle y reste, même si elle accélère dans son dernier tour
      x.finished = true; x.finishPos = ++R.finishCount; x.finishTime = t; x.finishDist = R.laps * Track.total; x.penAdded = pen; x.penS = 0; x.penF = 0;
    }
  },
  /* au départ de chaque course (Game.startRace) ; avant : Game.penReset de 15zw-monoplaces.js */
  penReset(G) { for (const c of G.cars) { c.penS = 0; c.penF = 0; c.penTot = 0; c.penAdded = 0; c.penMin = 0; c.cpen = 0; c._stw = null; c.dsq = ''; c._tailEnd = false; c._demote = 0; } this.ww = null; this.wwSign(false); G.stewards = []; G.race.inq = []; G.qualyRes = null; },
  WHY: { speed: 'vitesse dans les stands', pitline: 'ligne de sortie des stands franchie trop tôt', apron: 'dépassement sous la ligne jaune', yellow: 'dépassement sous drapeau jaune', contact: 'collision provoquée', expres: 'contact volontaire',
    line: 'changement de ligne', squeeze: 'adversaire tassé', brake: 'freinage anormal', rejoin: 'retour en piste dangereux', loss: 'perte de contrôle', gain: 'dépassement hors de la piste', wrong: 'contresens', late: 'pénalité non effectuée',
    twoComp: 'règle des deux gommes', mstop: 'arrêt obligatoire non effectué', joker: 'tour joker oublié', relayMiss: 'relais non fait', feAtk: 'mode attaque non utilisé' },

  /* ---------- commissaires : les contacts entre voitures (audit 8, lot E) ----------
     Avant : la voiture de derrière était TOUJOURS fautive dès 2,5 m de retard, sans regarder le coup de frein de celle de devant ni
     l'effet domino ; deux chocs à 40 km/h, même contre deux voitures différentes, valaient une pénalité ; l'IA n'en recevait jamais
     (penal.js : 0 pénalité en 10 courses). Maintenant chaque choc d'au moins 4 m/s est classé sur le moment (qui était devant, qui est
     venu sur l'autre, qui revenait sur la piste, qui a freiné sans raison), puis jugé 2,5 s plus tard selon ce qu'il a coûté à la
     victime. Pas de sanction pour un choc subi, ni pour un accident de course. Les mêmes règles pour tout le monde. */
  _pp: {},
  contact(G, ev) {
    const R = G.race;
    if (!ev.b || ev._ruled || R.state !== 'green' || R.formation || R.rolling || G.derby) return; ev._ruled = true;
    const K = Sport.of(G).contact; if (!K) return;          // sport sans commissaires
    const a = ev.a, b = ev.b, ex = [[a, b], [b, a]].find(([x, y]) => y === G.player && x.ai && x.ai.ramT > G.time);
    if (ex) { ex[0].ai.ram = ex[0].ai.ramT = 0; Humeur.even(G, ex[0], true); this.mark(G, a, b); (R.inq || (R.inq = [])).push({ x: a, y: b, t: G.time, at: typeof Replay !== 'undefined' ? Replay.abs : 0, vn: ev.vn, off: ex[0], vic: ex[1], why: 'expres', d: 'coup volontaire sur {v}', soft: false, k0: ex[1].rank, dm0: ex[1].dmg, lap1: false, done: false }); return; }          // coup exprès (Humeur.expres) : toujours puni
    if (ev.vn < 4 * K || a.pit || b.pit || a.gone || b.gone || a.absent || b.absent || a.finished || b.finished) { this.mark(G, a, b); return; }
    const L = R.inq || (R.inq = []), p = G.player;
    const same = L.find((q) => !q.done && ((q.x === a && q.y === b) || (q.x === b && q.y === a)) && G.time - q.t < 3);          // le même accrochage : jugé une fois, sur le choc le plus fort
    if (same) { if (ev.vn > same.vn) same.vn = ev.vn; this.mark(G, a, b); return; }
    const f = this.fault(G, a, b, ev), off = f.off, vic = f.vic; this.mark(G, a, b);
    const q = { x: a, y: b, t: G.time, at: typeof Replay !== 'undefined' ? Replay.abs : 0, vn: ev.vn, off, vic, why: f.why, d: f.d || '', g: f.g, soft: !!f.soft, k0: vic ? vic.rank : 0, dm0: vic ? vic.dmg : 0,
      lap1: Math.min(a.lapNo || 1, b.lapNo || 1) <= 1, done: false };          // premier tour : peloton serré, on est indulgent (seuls les chocs graves sont punis), comme en vrai
    Humeur.hit(G, off, vic, a, b, ev.vn);          // rancune de la victime (10-ai.js)
    L.push(q);
    if ((a === p || b === p) && off && ev.vn >= 6 * K && !G.noPen) G.detail(T('Incident noté avec #{n} : les commissaires regardent', { n: (a === p ? b : a).num }), 1800);
  },
  /* qui est fautif, sur le moment */
  fault(G, a, b, ev) {
    const th = a.pj.th, tx = Math.sin(th), tz = Math.cos(th), now = G.time, H = (c) => c._stw || {};
    /* vitesses d'avant le choc (05-car.js, resolveCars) : celles d'après sont déjà écartées par la physique */
    const pre = ev.avx != null, VX = (c) => (pre ? (c === a ? ev.avx : ev.bvx) : c.vx), VZ = (c) => (pre ? (c === a ? ev.avz : ev.bvz) : c.vz);
    const lv = (c) => VX(c) * Math.cos(c.pj.th) - VZ(c) * Math.sin(c.pj.th);          // vitesse en travers de la piste, dans le repère de la piste là où est CETTE voiture (+ : vers les lat croissantes) ; dans un virage, le repère de l'autre voiture compterait une part de sa vitesse d'avancement
    const toward = (c, o) => lv(c) * Math.sign(o.pj.lat - c.pj.lat || 1);
    const d = Track.wrapDelta(b.pj.s, a.pj.s), ahead = d >= 0 ? b : a, back = ahead === a ? b : a;
    const ovl = clamp((ahead.hl + back.hl - Math.abs(d)) / (2 * ahead.hl), 0, 1);          // part de la voiture de devant couverte par celle de derrière (0 : pare-chocs contre pare-chocs ; 1 : à sa hauteur)
    const nl = Math.abs(ev.nx * tx + ev.nz * tz);          // choc dans l'axe de la piste (par l'arrière) ou de côté
    const W = (c) => (pre ? (c === a ? ev.aw : ev.bw) : c.w) || 0, slip = (c) => (Math.hypot(VX(c), VZ(c)) > 8 ? Math.abs(normAngle(Math.atan2(VX(c), VZ(c)) - c.th)) : 0);          // dérive (cap contre trajectoire) et lacet d'avant le choc
    const r2 = (x) => Math.round(x * 100) / 100, out = (o) => { o.g = { nl: r2(nl), ovl: r2(ovl), ta: r2(toward(a, b)), tb: r2(toward(b, a)), sa: Math.round(slip(a) * 57.3), sb: Math.round(slip(b) * 57.3), wa: r2(W(a)), wb: r2(W(b)) }; return o; };          // ce que le commissaire a vu (banc penal.js)
    const spun = (c) => c.out || (c.stillT || 0) > 0.3 || Math.abs(normAngle(c.th - c.pj.th)) > 0.6;
    /* 0. à contresens : toujours fautif (une voiture qui part en tête-à-queue garde sa vitesse dans le bon sens : elle n'est pas concernée) */
    const back0 = (c) => VX(c) * tx + VZ(c) * tz < -3 && Math.cos(c.th - c.pj.th) < 0;
    if (Sport.of(G).wrong && back0(a) !== back0(b)) { const o = back0(a) ? a : b; return out({ off: o, vic: o === a ? b : a, why: 'wrong', d: 'à contresens face à {v}' }); }
    /* 1. retour en piste : celle qui revient du dégagement est fautive, si l'autre roulait sur la piste */
    const oa = now - (H(a).off == null ? -99 : H(a).off) < 1.2, ob = now - (H(b).off == null ? -99 : H(b).off) < 1.2;
    if (oa !== ob) { const r = oa ? a : b, o = oa ? b : a; if (Math.sign(r.pj.lat) * lv(r) < -0.5) return out({ off: r, vic: o, why: 'rejoin', d: 'retour en piste devant {v}' }); }
    /* 2. effet domino : la voiture de derrière venait d'être poussée par une troisième */
    { const h = H(back); if (now - (h.hitT == null ? -99 : h.hitT) < 0.8 && h.hitBy !== a.id && h.hitBy !== b.id) { this.hitFrom(G, ahead, back); return out({ off: null, vic: null, why: 'domino' }); } }
    /* 3. par l'arrière : choc dans l'axe, ou nez contre arrière sans chevauchement (pas un accrochage coin contre coin, de côté) */
    if (nl > 0.7 || (ovl < 0.15 && nl > 0.4)) {
      this.hitFrom(G, ahead, back);
      if (spun(ahead)) return out({ off: null, vic: null, why: 'race', d: 'voiture en perdition devant' });          // tête-à-queue, voiture arrêtée : accident de course
      if (this.brakeTest(G, ahead, back, VX(ahead) * Math.sin(ahead.th) + VZ(ahead) * Math.cos(ahead.th))) return out({ off: ahead, vic: back, why: 'brake', d: 'coup de frein sans raison devant {v}' });
      return out({ off: back, vic: ahead, why: 'contact', d: 'choc à l\'arrière de {v}' });
    }
    /* 4. de côté : celle qui est venue sur l'autre (au moins 70 % du rapprochement) ; si c'est celle de devant, seulement quand
       l'autre était vraiment à sa hauteur (un tiers de voiture au moins) : sinon, la trajectoire lui appartient */
    const ta = toward(a, b), tb = toward(b, a), cl = ta + tb;
    const mover = cl > 0.5 && ta >= 1 && ta >= 0.7 * cl ? a : cl > 0.5 && tb >= 1 && tb >= 0.7 * cl ? b : null;
    if (!mover) return out({ off: null, vic: null, why: 'race', d: 'côte à côte' });
    const other = mover === a ? b : a;
    { const h = H(mover); if (now - (h.hitT == null ? -99 : h.hitT) < 0.8 && h.hitBy !== a.id && h.hitBy !== b.id) return out({ off: null, vic: null, why: 'domino' }); }          // elle venait d'être poussée par une troisième
    /* celle qui vient sur l'autre glisse (dérive de plus de 17° entre son cap et sa trajectoire) ou tourne sur elle-même : perte de
       contrôle, pas un changement de ligne ; punie seulement si l'autre est hors d'usage (Rules.judge) */
    if (slip(mover) > 0.3 || Math.abs(W(mover)) > 1.2) return out({ off: mover, vic: other, why: 'loss', d: 'perte de contrôle sur {v}', soft: true });
    if (mover === ahead) return out(ovl >= 0.35 ? { off: mover, vic: other, why: 'squeeze', d: 'porte refermée sur {v}' } : { off: null, vic: null, why: 'race', d: 'pas à sa hauteur' });
    return out({ off: mover, vic: other, why: 'line', d: 'changement de ligne sur {v}' });
  },
  mark(G, a, b) { const ha = a._stw, hb = b._stw; if (ha) { ha.hitT = G.time; ha.hitBy = b.id; } if (hb) { hb.hitT = G.time; hb.hitBy = a.id; } },          // tout choc, même léger : l'effet domino d'après
  gbEnd(c) { if (c._gb && c._gb.cap && c.capV === c._gb.cap) c.capV = 0; c._gb = null; },
  hitFrom(G, front, rear) { const h = front._stw; if (h) { h.hitT = G.time; h.hitBy = rear.id; } },
  /* coup de frein anormal : la voiture de devant a vraiment freiné dans les 2 s, rien ne l'imposait (ralenti, drapeau, limiteur, voiture
     abîmée, trafic devant elle) et elle roulait à moins de 72 % de ce que permet le prochain virage (90 % de son adhérence, freinage compris) */
  brakeTest(G, fr, rr, vPre) {
    const h = fr._stw; if (!h || G.time - h.bk > 1) return false;
    const v0 = Math.max(...h.v), v = vPre != null ? vPre : fr.vf || 0; if (!(v0 - v > Math.max(6, 0.18 * v0))) return false;
    if (fr.capV > 0 || fr.limiter || fr.blueT > 0 || fr.dmg >= 50 || fr.flat || (Phys.fuel && fr.fuel != null && fr.fuel <= 0) || G.race.flag === 'yellow' || G.race.red) return false;
    for (const o of G.cars) { if (o === fr || o === rr || o.gone || o.absent) continue; const ds = Track.wrapDelta(o.pj.s, fr.pj.s); if (ds > 0 && ds < 35 && Math.abs(o.pj.lat - fr.pj.lat) < 4 && (o.vf || 0) < v + 4) return false; }
    return v < 0.72 * this.vNeed(fr);
  },
  /* vitesse que la piste permet d'ici 200 m : virages (rayon réel) et freinage pour les atteindre */
  vNeed(c) {
    const P = carPerf(c, this._pp), a = c.P.aero || 0, g0 = P.grip / (a ? aeroF(a, c.vf || 0) : 1), B = Math.max(4, P.brake * 0.8);
    let best = 1e9;
    for (let d = 0; d <= 200; d += 10) { const r = Track.cornerRadius(c.pj.s + d, c.pj.lat); if (!isFinite(r)) continue; const vc = cornerSpeed(0.9, g0, a, Math.max(15, r)); best = Math.min(best, Math.sqrt(vc * vc + 2 * B * d)); }
    return Math.min(best, P.vMax);
  },
  /* jugement, 2,5 s après le choc : ce que la victime a perdu décide de la sanction.
     10 s : voiture hors d'usage, choc d'au moins 14 m/s, ou tête-à-queue à 10 m/s ; 5 s : tête-à-queue, place perdue, poussée hors de la
     piste ou 8 % de dégâts ; sinon un avertissement (choc d'au moins 6 m/s), et le deuxième avertissement vaut 5 s. Au premier tour,
     les accrochages sans gravité ne sont pas punis. Récidive : la 3e pénalité de contact est un passage par les stands,
     la 4e un stop-and-go. */
  judge(G) {
    const R = G.race, L = R.inq; if (!L || !L.length) return;
    for (const q of L) {
      if (q.done || G.time - q.t < 2.5) continue;
      if (!q.J) {
        this.weigh(G, q); q.due = G.time + this.inqDelay(G, q);
        if (q.due > G.time) this.rc(G, R.laps - q.off.lapNo < 1 ? 'post' : 'inq', q.off, q.vic);
      }
      if (G.time >= q.due) this.rule(G, q, false);
    }
    R.inq = L.filter((q) => !q.done);
  },
  /* ce que le choc a coûté à la victime, et la sanction qui va avec (avant la récidive) */
  weigh(G, q) {
    const o = q.off, v = q.vic, K = Sport.of(G).contact || 1, J = q.J = { sev: 0, cons: '' };          // K : seuils du sport (05z-sports.js) : un kart lancé à 60 km/h ne tape jamais aussi fort qu'une monoplace
    if (!o || !v || o.gone || o.absent) return;
    const spun = v.out || (v.stillT || 0) > 0.5 || Math.abs(normAngle(v.th - v.pj.th)) > 1.0, lost = v.rank > q.k0, pushed = !!(v._stw && v._stw.off >= q.t), dmg = v.dmg - q.dm0;
    const heavy = v.out || v.gone || q.vn >= 14 * K || (spun && q.vn >= 10 * K) || q.why === 'wrong', cons = heavy || spun || lost || pushed || dmg >= 8;
    let sev = heavy ? 10 : cons ? 5 : 0;
    if (cons && !G.noPen) Humeur.cost(G, o, v, heavy || spun);
    if (q.lap1 && !heavy) sev = 0;
    if (q.soft) sev = heavy ? 5 : 0;          // perte de contrôle : seulement si la victime est hors d'usage ou le choc très fort, et jamais d'avertissement
    if (q.why === 'expres') sev = 10;
    J.sev = sev; J.cons = heavy ? 'heavy' : spun ? 'spun' : lost ? 'lost' : pushed ? 'off' : dmg >= 8 ? 'dmg' : '';
  },
  /* la décision ; post : prise sur la ligne d'arrivée, en secondes ajoutées au temps */
  rule(G, q, post) {
    q.done = true;
    const R = G.race, p = G.player, nm = (c) => '#' + c.num + ' ' + c.name, K = Sport.of(G).contact || 1;
    if (G.noPen) { if (q.off && q.vic && (q.vic.out || q.vn >= 14 * K)) Humeur.cost(G, q.off, q.vic, true); return; }          // sans pénalités, les commissaires se taisent, mais les pilotes n'oublient pas
    const o = q.off, v = q.vic, rec = { t: q.at, a: o ? o.id : q.x.id, b: v ? v.id : q.y.id, why: q.why, d: q.d, vn: Math.round(q.vn * 10) / 10, res: 'race', s: 0, k: '', lap: q.x.lapNo, me: q.x === p || q.y === p, g: q.g };
    if (o && v && !o.gone && !o.absent && (R.state === 'green' || post)) {
      let sev = q.J.sev;
      if (!sev && q.vn >= 6 * K && !q.soft) { o.warn = (o.warn || 0) + 1; if (o.warn >= 2 && !q.lap1) { o.warn = 0; sev = 5; } else rec.res = 'warn'; }
      else if (!sev) rec.res = 'noted';
      if (sev) {
        o.cpen = (o.cpen || 0) + 1;
        const r = this.penalize(G, o, q.why, { k: post ? sev : o.cpen >= 4 ? 'sg' : o.cpen >= 3 ? 'dt' : sev, vid: v.id, d: q.d, at: q.at, fin: post, post });
        if (o === p && o.cpen >= 6 && r && !post) { rec.res = 'pen'; rec.k = 'sg'; this.blackFlag(G, 'conduite dangereuse'); }          // sixième accrochage provoqué : drapeau noir
        else if (r) { rec.res = 'pen'; if (o === p && o.cpen === 5) G.toast(T('Dernier avertissement : encore un accrochage et c\'est le drapeau noir'), 3400); rec.s = r.s; rec.k = r.k; } else rec.res = 'noted';
      }
      rec.cons = q.J.cons;
    } else rec.res = q.why === 'domino' ? 'domino' : 'race';
    (G.stewards || (G.stewards = [])).push(rec);
    if (rec.res === 'pen' || rec.res === 'warn') { if (typeof Moments !== 'undefined' && Moments.steward) Moments.steward(G, rec); }
    /* ce que le joueur en apprend */
    const det = q.d && v ? T(q.d, { v: nm(v) }) : '';
    if (o === p && rec.res === 'warn') { G.toast(T('Avertissement des commissaires : {d}', { d: det }), 2800); if (typeof Chatter !== 'undefined' && Chatter.penalty) Chatter.penalty(G, p, 'warn'); }
    else if (o === p && rec.res === 'pen') G.toast(T('Commissaires : {d}', { d: det }), 2600);
    else if (v === p && o && rec.res === 'pen') G.toast(T('{n} : {p} ({w})', { n: nm(o), p: rec.k === 'dt' ? T('passage par les stands') : rec.k === 'sg' ? T('stop-and-go') : T('{s} s de pénalité', { s: rec.s }), w: T(this.WHY[q.why] || q.why) }), 2800);
    else if (v === p && o && rec.res === 'warn') G.detail(T('{n} : avertissement des commissaires', { n: nm(o) }), 2200);
    else if (rec.me && q.vn >= 6 * K && (rec.res === 'race' || rec.res === 'noted' || rec.res === 'domino')) G.detail(T(rec.res === 'domino' ? 'Commissaires : effet domino, pas de sanction' : 'Commissaires : accident de course, pas de sanction'), 2200);
  },
  /* ---------- contresens (joueur) ----------
     Avant : on pouvait faire toute la course à l'envers, face au peloton, sans un mot. Maintenant : un panneau au bout d'une seconde (3 s en
     marche arrière : on a le droit de reculer pour se dégager), 10 s de pénalité au bout de 6 s ou 60 m, et au bout de 10 s la voiture est
     remise dans le bon sens. À la troisième fois, drapeau noir. En ligne : ni replacement ni drapeau noir (la touche R replace). En qualifications : ni
     pénalité (le tour est déjà perdu). Un tête-à-queue ne
     déclenche rien : la voiture glisse encore dans le bon sens, puis elle s'arrête. */
  ww: null,
  wrongWay(G, dt) {
    const R = G.race, p = G.player, W = this.ww || (this.ww = { t: 0, d: 0, ok: 0, n: 0, pen: false, on: false });
    const live = Sport.of(G).wrong && (R.state === 'green' || R.state === 'qualy') && !p.pit && !p.out && !p.gone && !p.finished && !p.ai && !p.flip && Math.abs(p.pj.lat) < Track.HW + 8;          // plus loin : dans un dégagement ou un raccourci, le sens de la piste ne veut plus rien dire
    const al = live ? p.vx * Math.sin(p.pj.th) + p.vz * Math.cos(p.pj.th) : 0, nose = live && Math.cos(p.th - p.pj.th) < -0.3;
    if (live && al < -2.5) { W.t += dt * (nose ? 1 : 0.33); W.d -= al * dt; W.ok = 0; }
    else if (!live || al > 2.5) { W.ok += dt; if (!live || W.ok > 0.6) { W.t = 0; W.d = 0; W.pen = false; } }          // reparti dans le bon sens
    const on = W.t > 1; if (on !== W.on) { W.on = on; this.wwSign(on); if (on) Sound.beep(330, 0.35, 0.2); }
    if (!on || W.t < 2) return;
    if (!W.pen && R.state === 'green' && (W.t > 6 || W.d > 60)) { W.pen = true; W.n++; if (W.n >= 3 && this.blackFlag(G, 'contresens')) return; this.penalize(G, p, 'wrong'); }
    if ((W.t > 10 || (W.pen && W.n >= 2)) && !G.netRun) {          // dès la 2e fois, tout de suite (en s'arrêtant un instant toutes les 9 s, on n'était jamais replacé)
      W.t = 0; W.d = 0; W.pen = false; G.replacePlayer(); G.toast(T('Les commissaires t\'ont remis dans le bon sens'), 2600); }
  },
  wwSign(on) {
    let el = $('wrongWay'); if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'wrongWay'; el.setAttribute('role', 'alert'); document.body.appendChild(el); }
    if (on) el.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><path d="M11 24h26"/></svg><div><b>' + T('CONTRESENS') + '</b><span>' + T(Input.state.touch ? 'Fais demi-tour' : 'Fais demi-tour, ou R pour te replacer') + '</span></div>';
    el.classList.toggle('on', on);
  },
  /* drapeau noir (joueur, avec les pénalités seulement, jamais en ligne) : disqualifié, la course s'arrête là */
  blackFlag(G, why) {
    const p = G.player; if (G.noPen || G.netRun || p.out || p.finished || !Sport.of(G).contact || G.special) return false;
    G.flagBanner = { txt: T('DRAPEAU NOIR'), cls: 'red', until: G.time + 4 }; G.toast(T('Disqualifié : {w}', { w: T(why) }), 4000);
    this.wwSign(false); p.dsq = 'flag'; p.out = true; G.stats.outs++; G.onPlayerOut(); return true;
  }
};

/* ---------- qualifications : temps de référence et mise en grille ----------
   La séance elle-même (Q1, Q2, Q3… au format de chaque série, chrono, secteurs, écran des résultats) : js/15zzy-qualifs.js */
const Qualy = {
  ref: {},                       // temps de référence par circuit (meilleure IA seule), mesuré une fois
  sec: {},                       // et la part de chaque secteur dans ce tour (3 tiers de la distance)
  key: '',
  /* temps de référence : une IA à 100 % seule sur la piste, simulée une fois (≈ 50 ms) */
  reference(G) {
    const key = Track.id + ':' + Phys.mode + ':' + (G.curDisc ? G.curDisc.id : '') + ':' + Diff.line.toFixed(2) + ':' + Diff.pace.toFixed(3); this.key = key; if (this.ref[key]) return this.ref[key];          // lot 7 : la catégorie et le niveau comptent (avant : un stock-car servait de référence au Grand Prix sur le même circuit) ; audit 8 (lot A4) : le rythme du niveau aussi (il était compté deux fois dans les temps des IA, divisés ensuite par Diff.pace)
    const c = G.cars[1], kAi = c.ai;
    AI.make(c, mulberry32(0x7e57), 0, false); c.ai.skill = 1; c.ai.lineK = 1; c.ai.lOff = 0; c.ai.skT = 1; c.ai.aggr = 0.5; c.ai.react = 0;          // sa propre graine : ce calcul (fait une fois par circuit) ne doit pas décaler le hasard de la course (plan 2027, lot 2) ; lot 7 : ces réglages étaient tombés dans ce commentaire depuis le lot 2
    const r = this.simLap(G, c); c.ai = kAi || null;          // écran partagé : cars[1] est le joueur 2, il ne doit pas garder une IA fantôme
    this.sec[key] = r.sec; this.ref[key] = r.t; return r.t;
  },
  /* audit 8 (lot A4) : tour lancé d'une voiture seule sur la piste, avec son pilote (c.ai déjà posé), simulé (≈ 50 ms) : { t, sec }.
     Pneus neufs à leur température, charge de qualifications (A9), sans erreur de pilotage ni tirage au sort (le hasard de la course reste intact).
     La voiture retrouve ensuite sa place, sa vitesse, son carburant et ses pneus */
  simLap(G, c, comp = 1, hill) {          // hill : une montée chronométrée (départ arrêté à s0, arrivée à top, temps de passage à marks), épreuve sur invitation
    const pj0 = Object.assign({}, c.pj), keep = { gone: c.gone, visible: c.group.visible, fuel: c.fuel, tire: c.tire, comp: c.comp, tt: c.tt, tireF: c.tireF, tireR: c.tireR, ttF: c.ttF, ttR: c.ttR, capV: c.capV, x: c.x, z: c.z, th: c.th, vx: c.vx, vz: c.vz, w: c.w, dist: c.dist, prevS: c.prevS, lapIdx: c.lapIdx, surface: c.surface };
    c.gone = false; c.capV = 0; c.resetDamage(); c.fuel = FUEL.tank * 0.18; c.tire = 0; c.comp = comp; c.tt = COMP[comp].topt; c.tireF = c.tireR = c.ttF = c.ttR = null;          // par essieu aussi, rendus ensuite : sinon l'usure de la course faussait le tour simulé, et l'inverse
    const s0 = hill ? Track.wrap(hill.s0) : Track.wrap(-Track.total * 0.35), f = Track.frame(s0, {}), end = hill ? hill.top : Track.total; c.place(s0, 0); c.dist = hill ? hill.s0 : s0 - Track.total; c.prevS = c.pj.s;
    const v0 = hill ? 0 : c.P.vMax * 0.6; c.vx = Math.sin(f.th) * v0; c.vz = Math.cos(f.th) * v0;
    const R = G.race, st = R.state, rt = R.t, gt = R.goTime, gT = R.greenTime, rs = R.rsT, fl = R.flag; R.state = 'green'; R.t = 999; R.greenTime = G.time - 100; R.rsT = 0; if (fl === 'yellow') R.flag = 'green'; let t0 = -1, t = 0, h = 1 / 120; const sx = [];          // lot 7 : pas de « prudence du départ » pour ce tour lancé (sinon la ligne de course est ignorée)
    const others = G.cars.filter((o) => o !== c && !o.gone); for (const o of others) o.gone = true; const mist0 = Diff.mist; Diff.mist = 0;          // lot 7 : seule en piste (avant, les voitures de la grille lui barraient la route : en karting, 98 s pour un tour de 42 s)
    for (let i = 0; i < 120 * 200 && c.dist < end; i++) {
      if (i % 4 === 0) AI.control(c, h * 4, G);
      stepCar(c, h); c.dist += Track.wrapDelta(c.pj.s, c.prevS); c.prevS = c.pj.s; t += h;
      if (hill) { t0 = 0; if (sx.length < hill.marks.length && c.dist >= hill.marks[sx.length]) sx.push(t); continue; }
      if (t0 < 0 && c.dist >= 0) t0 = t;
      if (t0 >= 0 && sx.length < 2 && c.dist >= (sx.length + 1) * Track.total / 3) sx.push(t - t0);          // passages aux secteurs 2 et 3
    }
    for (const o of others) o.gone = false; Diff.mist = mist0;          // pas d'erreur de pilotage dans un tour simulé (ni de tirage au sort : le hasard de la course reste intact)
    R.state = st; R.t = rt; R.goTime = gt; R.greenTime = gT; R.rsT = rs; R.flag = fl;
    const ref = t0 >= 0 ? t - t0 : Track.def.lapEst; c.resetDamage();
    Object.assign(c, keep); c.group.visible = keep.visible; Object.assign(c.pj, pj0); c.vf = c.vl = c.vs = 0; c.thr = c.brk = c.steer = 0;
    if (hill) return { t: ref, sec: sx };
    const fr = ref > 0 && sx.length === 2 ? [sx[0] / ref, (sx[1] - sx[0]) / ref, (ref - sx[1]) / ref] : null;
    return { t: ref, sec: fr && fr.every((x) => x > 0.12 && x < 0.6) ? fr : [1 / 3, 1 / 3, 1 / 3] };
  },
  /* audit 8 (lot A4) : tour seul en piste d'une IA de la grille, avec son pilote et sa voiture, mémorisé (circuit, catégorie, niveau,
     voiture, pilote) : le temps de repli des qualifications quand une IA n'a pas pu faire son tour en piste (séance passée, simulée,
     tour inachevé au drapeau, ovale et terre où chacun passe seul) */
  soloMemo: {}, soloN: 0,
  solo(G, c) {
    this.reference(G); const a = c.ai || {}, P = c.P || {};
    const key = this.key + ':' + Object.keys(P).sort().map((k) => (typeof P[k] === 'number' ? +P[k].toFixed(4) : '')).join(',') + ':' + [a.skill, a.ph, a.aggr, a.trait, Meta.paceMul(a, G), c.kind].join(',');
    const m = this.soloMemo[key]; if (m) return m;
    if (++this.soloN > 3000) { this.soloMemo = {}; this.soloN = 1; }          // une longue carrière : la mémoire repart de zéro de temps en temps
    const kAi = c.ai; AI.make(c, mulberry32(0x50105 + c.id), 0, false);
    if (kAi) for (const k of ['skill', 'trait', 'aggr', 'wob', 'ph', 'strat']) if (kAi[k] !== undefined) c.ai[k] = kAi[k];
    AI.tune(c.ai); c.ai.react = 0; const r = this.simLap(G, c); c.ai = kAi;
    return (this.soloMemo[key] = r);
  },
  /* part de chaque secteur dans un tour de référence (somme 1) */
  split(G) { this.reference(G); return this.sec[this.key] || [1 / 3, 1 / 3, 1 / 3]; },
  go(G) {
    $('qres').classList.remove('on'); G.qresOpen = false; G.qualy = null; const R = G.race; R.state = 'grid'; R.t = 0;
    // tout le monde à l'arrêt sur sa case (avant : les IA pouvaient partir pendant l'écran de la grille et arrivaient lancées aux feux)
    for (const g of G.gridSlots || []) { const c = g.c; if (c.absent || c.gone) continue; c.place(g.s, g.lat); c.dist = g.s; c.prevS = c.pj.s; c.lapIdx = -1; c.lapStart = 0; c.lapNo = 1; }
    G.updateRanking(); ChaseCam.snap();
    Avant.want(G);          // pneus et stratégie (15zzzn-avant.js), puis l'avant-course télé, la grille des qualifications
  }
};

/* replace la grille dans l'ordre donné (après les qualifications) */
Rules.regrid = function (G, order) {
  order.forEach((car, k) => {
    const q = Starts.put(G, car, k), lat = q.lat; car.lapIdx = -1; car.lapStart = 0; car.lapNo = 1; car.draft = 0;
    /* nouvelle place, mêmes tirages ; la voiture garde ses caractéristiques de la course (avant : AI.make(…, true) remettait celles
       d'une voiture de série, sans la catégorie ni la fiche réelle : après les qualifications ou la grille du week-end, les karts
       adverses avaient 2,2 fois la vitesse de pointe d'un kart, et les monoplaces ou les GT celle d'une voiture de série) ; le pilote
       garde son talent, son caractère, sa stratégie et sa rancune (un nouveau tirage les changeait hors carrière) */
    if (car !== G.player) {
      const keep = car.ai, P0 = Object.assign({}, car.P);
      AI.make(car, G.rng, lat, false); Object.assign(car.P, P0);
      Starts.settle(car, q);
      if (keep) for (const k of ['skill', 'trait', 'aggr', 'react', 'wob', 'ph', 'lineK', 'lOff', 'strat', 'revenge', 'foe', 'mem', 'memOn', 'hotRv']) if (keep[k] !== undefined) car.ai[k] = keep[k];
    }
  });
  G.gridSlots = G.cars.filter((c) => !c.absent).map((c) => ({ c, s: c.dist, lat: c.pj.lat, k: c.rank }));          // le tour de formation ramène chacun à sa place de qualification
  G.updateRanking(); G.startRank = G.player.rank;
};

/* ---------- arrêts pilotés par le joueur : limiteur, arrêt dans sa boîte, mini-jeu des mécaniciens ---------- */
const PitPlay = {
  update(G, dt) {
    const p = G.player, PT = CFG.pit, R = G.race;
    if (R.state === 'qualy') {          // A5 : limiteur dans la voie en qualifications, pas de service ; emplacement affiché et vitesse sanctionnée même sans aide
      const inArea = Track.inPit(p.pj.s, p.pj.lat), ss = Track.sSigned(p.pj.s), v = Math.hypot(p.vx, p.vz);
      if (inArea && Math.max(G.profile.opt.assist, G.profile.opt.brakeA) >= 1) p.limiter = true;
      if (!inArea) { p.limiter = false; G.boxDist = null; p._qPitFast = 0; return; }
      const k = Pit.stallOf(p); G.boxDist = k >= 0 ? Pit.stallS(k) - ss : null;
      if (!p._qPitSaid) { p._qPitSaid = true; G.toast(T('Voie des stands : limiteur {n} km/h, ton emplacement est indiqué', { n: Math.round(PT.limit * 3.6) }), 2600); }
      if (ss > PT.laneStart && ss < PT.laneEnd && v > PT.limit + 2) { p._qPitFast = (p._qPitFast || 0) + dt; if (p._qPitFast > 0.5 && G.time - (p._qPitWarn || -9) > 6) { p._qPitWarn = G.time; p._qPitFast = 0; const Q = G.qualy; if (Q && Q.me && Q.phase === 'lap') Q.me.bad = true; G.toast(T('Vitesse dans la voie : avertissement de la direction, tour annulé'), 3000); } }
      else p._qPitFast = 0;
      return;
    }
    if (G.profile.opt.pitmode !== 1 || p.out || p.gone || G.derby || R.state !== 'green') { p.limiter = false; return; }          // derby : l'arène n'a pas de stands (passer devant leur place prenait le volant au joueur)
    const ss = Track.sSigned(p.pj.s), inArea = Track.inPit(p.pj.s, p.pj.lat), lane = inArea && ss > PT.laneStart - 30 && ss < PT.laneEnd + 10;
    if (lane && !p._inLane && Math.max(G.profile.opt.assist, G.profile.opt.brakeA) >= 1) p.limiter = true;                 // aide : limiteur automatique en entrant dans la voie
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
    /* arrêté pile dans sa boîte. Audit 8 (lot E) : pendant un passage par les stands, on ne s'arrête pas (avant, l'arrêt réparait la voiture
       et changeait les pneus : le passage devenait un arrêt gratuit) ; un stop-and-go, c'est 10 s sans intervention, pas un arrêt normal */
    const dtP = !!(p.pen && p.pen.k === 'dt'), sgP = !!(p.pen && p.pen.k === 'sg');
    if (dtP && k >= 0 && inArea && !p.pit && Math.abs(d) < 3.2 && Math.hypot(p.vx, p.vz) < 0.9 && !(p._dtMsgT > G.time)) { p._dtMsgT = G.time + 4; G.toast(T('Passage par les stands : pas d\'arrêt, traverse la voie au limiteur'), 2600); }
    if (!dtP && k >= 0 && inArea && !p.pit && Math.abs(d) < 3.2 && Math.abs(p.pj.lat - PT.stallLat) < 2.8 && Math.hypot(p.vx, p.vz) < 0.9) {
      p.pit = { stage: 'service', manual: true, stall: k, sStall, t: 0, dur: 0, age: 0, lat0: p.pj.lat, takeS: ss, sg: sgP };
      p.pit.fuelAdd = sgP ? 0 : G.fuelAdd(p); p.pit.dur = sgP ? Rules.SG_STOP : G.serviceTime(p); p.hold = true; G.pitReq = false;
      if (p.pen) p.pen.serving = true;
      if (sgP) G.toast(T('Stop-and-go : {s} s sans intervention', { s: Rules.SG_STOP }), 1800); else PitGame.start(G);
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
    const p = G.player, fuel = p.pit && p.pit.fuelAdd > 0.01, dmg = p.dmg > 3;
    this.steps = ['Cric', 'Roues'].concat(fuel ? ['Carburant'] : [], dmg ? ['Réparation'] : [], ['Départ']);          // A30 : les étapes du service réel, pas de carburant fantôme
    this.on = true; this.step = 0; this.x = 0; this.dir = 1; this.res = []; this.zone = 0.38 + Game.srand() * 0.24; this.w = G.player.P.pitZone || 1;
    $('pitgame').classList.add('on'); $('pgKey').textContent = T(Input.state.touch ? 'Touche APPUIE dans la zone verte' : 'Appuie dans la zone verte : {k}', { k: pitKeyTxt() }); this.render();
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
    p.pit.dur = Math.max(pitMinOf(G.curDisc && G.curDisc.id) + (p.pit.penS || 0), p.pit.dur + dt); this.res.push(r); this.step++;          // A30/N-A4 : le mini-jeu ne passe jamais sous le minimum d'arrêt ni sous la pénalité
    G.toast(r === 2 ? 'Parfait ! −0,6 s' : r === 1 ? 'Bien −0,2 s' : 'Raté +0,5 s', 800);
    if (this.step >= (this.steps || this.STEPS).length) { this.stop(); return true; }
    this.zone = 0.3 + Game.srand() * 0.4; this.render(); return true;
  },
  render() {
    const b = $('pgCursor'), z = $('pgZone'), s = $('pgStep');
    b.style.left = (this.x * 100).toFixed(1) + '%'; z.style.left = ((this.zone - 0.15) * 100).toFixed(1) + '%';
    const L = this.steps || this.STEPS, t = T(L[Math.min(this.step, L.length - 1)]) + ' · ' + (this.step + 1) + '/' + L.length; if (s._t !== t) { s._t = t; s.textContent = t; }
  }
};

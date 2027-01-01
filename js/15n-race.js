'use strict';
/* =====================================================================
   9p. DÉPARTS ET RÈGLES PAR DISCIPLINE (OVALIA 3 · lot 2)
   - départ lancé (ovales…) : un tour derrière la voiture de sécurité, drapeau vert sur la ligne ;
   - départ arrêté (Grand Prix, GT, Hypercars) : 5 feux rouges qui s'allument, extinction après un délai aléatoire ;
   - tour de formation en option (départ arrêté) : un tour derrière la voiture de sécurité, puis retour sur la grille ;
   - karting = départ lancé deux par deux, sans voiture de sécurité : les karts partent d'une pré-grille avant la ligne
     (≈ 20 s de lancement au lieu d'un tour entier en file indienne) et le feu passe au vert juste avant la ligne ;
   - audit joueur : pendant le lancement ce n'est pas un drapeau jaune (pas de bandeau, de cadre ni de radio d'accident),
     et le chrono, le compte des tours et le temps de course partent au feu vert (le tour de lancement ne compte plus) ;
     tondeuses, derby, camions monstres = départ arrêté au drapeau (le starter lève le drapeau, l'abaisse après un délai aléatoire) ;
   - Grand Prix : aileron mobile (moins d'une seconde derrière, en ligne droite, à partir du 3e tour), deux gommes obligatoires sur le sec ;
     audit 8 (lot D) : DRS désactivé, automatique ou à la touche,
     trois états affichés (disponible, autorisé, ouvert), volet de l'aileron qui s'ouvre (05f-gp.js), push-to-pass des monoplaces d'ovale ;
   - endurance : plateau multi-classes (prototypes et GT), relais (changement de pilote aux arrêts), drapeaux bleus.
   ===================================================================== */
/* zones d'aileron mobile (refonte R2) : les plus longues lignes droites du circuit (au plus 3, au moins 220 m), ouverture 30 m après
   la sortie du virage, fermeture 70 m avant le freinage suivant, point de détection 150 m avant l'ouverture. Calculées une fois par circuit.
   Jamais sur un ovale (relevé, sans virage à droite) */
const MONO = new Set(['f1', 'fr', 'fs', 'indy', 'fe']);          // carrosseries de monoplaces : cadran rond à l'écran (15-game.js)
const PUSH_MODES = new Set(['ta', 'duo']);          // modes spéciaux où les commandes de l'époque marchent aussi
const Drs = {
  key: '', list: [],
  /* un seul réglage pour le joueur (Désactivé, Automatique, À la touche) ; le reste est la règle de la série : à moins d'une seconde à la détection,
     dès le 3e tour, sur les trois plus longues lignes droites, jamais sur piste mouillée. acc, cap : poussée (m/s²) et plafond (× vitesse de pointe) */
  /* A49 : les zones sont des données du circuit, comme en vrai (2 zones en ville, 4 sur le grand tracé,
     détection plus ou moins loin avant l'ouverture). Hors table : selon la longueur et le thème. */
  CIRCUITS: {
    city: { zones: 2, min: 150, det: 70 }, urban: { zones: 2, min: 150, det: 70 }, port: { zones: 2, min: 160, det: 80 },
    corniche: { zones: 2, min: 190, det: 100 }, riviera: { zones: 2, min: 180, det: 90 },
    road: { zones: 3, min: 220, det: 120 }, roads: { zones: 2, min: 200, det: 100 }, roadl: { zones: 4, min: 240, det: 150 },
    vallon: { zones: 3, min: 200, det: 110 }, rovalin: { zones: 3, min: 260, det: 140 }, roval: { zones: 3, min: 260, det: 140 }
  },
  circuit() {
    const d = Track.def || {}, c = Drs.CIRCUITS[d.id]; if (c) return c;
    const street = /^(city|urban|port|riviera)$/.test(d.theme || ''), L = Track.total || 3000;
    return street ? { zones: 2, min: 160, det: 80 } : L > 5500 ? { zones: 4, min: 240, det: 150 } : L > 3800 ? { zones: 3, min: 210, det: 120 } : { zones: 2, min: 190, det: 100 };
  },
  cfg(G) {
    const m = Save.raceOpt(G).drs, mode = m == null ? 2 : m, c = Drs.circuit();
    if (G && G.curDisc && G.curDisc.active) return { mode: mode && 1, gap: Infinity, lap: 1, zones: 6, min: 200, det: 120, acc: 1.5, cap: 1.06 };          // ailerons actifs (époque 2026) : tout le monde, à chaque ligne droite, sans rien toucher
    return { mode, gap: 1, lap: 2, zones: c.zones, min: c.min, det: c.det, acc: 1.5, cap: 1.06 };          // A49 : zones du circuit, dès le 2e tour, choisies avant un freinage
  },
  oval() { const d = Track.def; return !!d && d.bankDeg > 0 && !(d.segs || []).some((q) => q[0] === 'A' && q[1] < 0); },
  /* la course a-t-elle un aileron mobile ? Grand Prix (DISC.drs) ou ailerons actifs (DISC.active) ; jamais sur ovale, sur terre, en derby ou en drift */
  on(G) {
    const D = (G && G.curDisc) || DISC.stock, C = Drs.cfg(G); if (!C.mode || (G.special && !(D.active && PUSH_MODES.has(G.special.id))) || Drs.oval() || Track.dirt || D.scoring === 'drift' || D.id === 'derby' || D.energy) return false;
    return !!D.drs || !!D.active;          // l'époque décide : pas d'aileron mobile avant qu'il existe
  },
  zones() {
    const G = typeof Game !== 'undefined' ? Game : null, C = (G && G._drsC) || Drs.cfg(G), k = Track.def.id + ':' + Math.round(Track.total) + ':' + C.zones + ':' + C.min + ':' + (C.det || 120); if (k === Drs.key) return Drs.list;
    const L = Track.total, ds = 10, n = Math.floor(L / ds), st = [];
    for (let i = 0; i < n; i++) st.push(Track.cornerRadius(i * ds, 0) > 450);
    const runs = []; let i0 = st.indexOf(false); if (i0 < 0) i0 = 0;
    for (let k2 = 1, a = -1; k2 <= n; k2++) {
      const i = (i0 + k2) % n;
      if (st[i] && a < 0) a = k2; else if (!st[i] && a >= 0) { runs.push([(i0 + a) * ds % L, (k2 - a) * ds]); a = -1; }
    }
    Drs.list = runs.filter((r) => r[1] >= C.min).map((r) => { const after = Math.abs(Track.curvAt ? Track.curvAt(r[0] + r[1] + 60) : 0); return [r[0], r[1], r[1] * (after > 0.004 ? 1.25 : 0.8)]; }).sort((x, y) => y[2] - x[2]).slice(0, C.zones).map(([s0, len]) => ({ a: Track.wrap(s0 + 30), b: Track.wrap(s0 + len - 70), d: Track.wrap(s0 - (C.det || 120)), len: len - 100 }));          // A49 : une ligne droite qui finit sur un freinage vaut mieux qu'une ligne droite sans dépassement au bout
    Drs.key = k; return Drs.list;
  },
  inside(s, a, b) { const Lz = Track.wrap(b - a); return Track.wrap(s - a) <= Lz; },
  crossed(ps, s, x) { const step = Track.wrapDelta(s, ps); return step > 0 && step < 200 && Track.wrapDelta(x, ps) > 0 && Track.wrapDelta(s, x) >= 0; }
};
const Starts = {
  mode(G) {
    const D = G.curDisc || DISC.stock, sp = G.special, normal = !sp && !(typeof Tuto !== 'undefined' && Tuto.on);
    if (!normal) return 'grid';
    const st = G.qm && G.qm.old ? 'flag' : D.start || 'rolling';          // Ronde des Anciennes : le starter et son drapeau
    if (st === 'single') return 'single';
    if (st === 'flag') return 'flag';
    const form = Save.opt.formation && (G.race.laps || 0) >= 3;          // pas de tour de formation sur une course éclair
    if (D.id === 'gt' && (G.race.laps || 0) >= 8) return form ? 'rollform' : 'rolling';          // A18 : GT longue = départ lancé, GT sprint = arrêté
    if (st === 'standing') return form && /^(gp|fesp|freg|fe|gt|tour|heavy)$/.test(D.id) ? 'formation' : 'standing';          // monoplaces, GT, tourisme, camions : la vraie procédure ; rallycross et drift partent aux feux
    return form && /^(proto|hyper|indy|gt)$/.test(D.id) ? 'rollform' : 'rolling';          // endurance et monoplaces ovales : un vrai tour de lancement ; les ovales courts gardent le leur
  },
  arrested: (m) => m === 'standing' || m === 'formation' || m === 'flag',          // départ arrêté (feux ou drapeau)
  /* une seule règle pour toutes les grilles (départ, après les qualifications, défis). Départ arrêté : en quinconce, chaque place un peu derrière la
     précédente, comme en vrai ; avant, les deux voitures d'une rangée étaient exactement à la même hauteur, et le joueur parti dernier sur 30
     était compté 29e. Départ lancé : deux de front, c'est la vraie formation, et l'ordre de la grille tient jusqu'au feu vert (Game.updateRanking).
     Karting : plus serré (un kart fait 1,8 m) ; en file (single) : sur une pré-grille avant la ligne */
  PAIR_LAT: 1.6,
  /* rangs de trois (épreuve sur invitation « Les 500 du Grand Ovale ») : trois files, 1 à l'intérieur, 2 au milieu, -1 à l'extérieur, du premier mètre au drapeau vert */
  WIDE_LAT: 4.6,
  wide: (G) => !!(G.qm && G.qm.rows === 3 && !G.qm.tr) && Track.HW >= 11,
  laneOf: (G, lat) => (Starts.wide(G) && Math.abs(lat) < Starts.WIDE_LAT / 2 ? 2 : lat >= 0 ? 1 : -1),
  preDist: () => clamp(Track.total * 0.32, 160, 320),          // pré-grille kart : assez loin pour se ranger deux par deux, pas un tour entier
  poleSide(G) { let cv = 0; for (let s = 60; s < Math.min(700, Track.total * 0.4); s += 40) { const c = Track.curvAt ? Track.curvAt(s) : 0; if (Math.abs(c) > 0.002) { cv = c; break; } } return cv > 0 ? 1 : -1; },          // A21 : la pole du côté intérieur du premier virage (courbure > 0 = à gauche, lat positif = à gauche)
  slot(G, k) {
    const m = Starts.mode(G), kart = !!G.curDisc && G.curDisc.id === 'kart', row = Math.floor(k / 2), odd = k % 2, side = (odd ? -1 : 1) * Starts.poleSide(G);
    if (m === 'single') return { s: -(Starts.preDist() + 6 * row), lat: side * Starts.PAIR_LAT, lane: side, base: side * Starts.PAIR_LAT };
    if (kart) return { s: -(4 + 5 * row + odd * 2.5), lat: side * Math.min(2.4, Track.HW - 1.4), lane: side, base: side * Starts.PAIR_LAT };
    const roll = m === 'rolling' || m === 'rollform';
    if (roll && Starts.wide(G)) { const q = k % 3, ln = [1, 2, -1][q]; return { s: -(8 + CFG.race.gridGap * Math.floor(k / 3)), lat: (1 - q) * Starts.WIDE_LAT, lane: ln }; }
    return { s: -(8 + (roll ? CFG.race.gridGap : Starts.gap(G)) * (row + (roll ? 0 : odd * 0.5))), lat: side * Math.min(4, Track.HW - 1.6), lane: side };
  },
  /* départ arrêté : 16 m entre deux voitures d'une même file (8 m entre deux places, comme en Grand Prix), moins si la grille débordait dans le dernier
     virage ; à 9 m, les voitures se gênaient au premier virage des circuits en ville */
  gap(G) {
    const n = Math.ceil(G.cars.filter((c) => !c.absent).length / 2); let L = 8; while (L < 8 + 16 * n && Track.cornerRadius(Track.wrap(-L), 0) > 120) L += 8;
    return clamp((L - 8) / Math.max(1, n), CFG.race.gridGap, 16);
  },
  /* pose une voiture à la place k (0 : pole) */
  put(G, c, k) {
    const q = Starts.slot(G, k); c.place(q.s, q.lat); c.dist = q.s; c.prevS = c.pj.s; c.rank = c.gpos = k + 1; c.startLane = q.lane; return q;
  },
  settle(c, q) { if (c.ai && q.base != null) { c.ai.lat = q.lat; c.ai.baseLat = q.base; } },          // kart : l'adversaire garde la file de sa grille
  SINGLE_V: 15,                                                                    // karting : allure du lancement (54 km/h)
  /* audit 8 : comme en Grand Prix, un feu par seconde, puis extinction entre 0,2 et 2,8 s après le 5e (avant : 0,8 s d'intervalle et une
     extinction 1,1 à 2,9 s après) ; le joueur ne peut pas deviner l'instant, il doit réagir */
  LIGHT0: 2.5, LIGHT_GAP: 1,
  lightsGo: (G) => Starts.LIGHT0 + 4 * Starts.LIGHT_GAP + 0.2 + G.rand() * 2.6,
  litN: (R) => clamp(Math.floor((R.t - Starts.LIGHT0) / Starts.LIGHT_GAP) + 1, 0, 5)
};
/* audit 8 : portique des feux de départ, à l'écran (#lights) et au-dessus de la ligne (lampes posées par buildWorld sous le portique).
   set(n, mode) : mode 'red' (n feux rouges allumés), 'green' (tout vert : départ lancé), '' (éteint) ; hide : retire l'encart */
const StartLights = {
  lamps: [], _k: '',
  OFF: 0x2a0d0d, RED: 0xff2a1f, GREEN: 0x31e36b,
  set(n, mode, hide) {
    const k = n + mode + (hide ? 'h' : ''); if (k === StartLights._k) return; StartLights._k = k;
    const el = typeof document !== 'undefined' && document.getElementById('lights');
    if (el) {
      el.classList.toggle('on', !hide); el.classList.toggle('go', mode === 'green'); el.classList.toggle('out', mode === '');
      el.querySelectorAll('i').forEach((q, i) => q.classList.toggle('lit', mode === 'red' && i < n));
    }
    StartLights.lamps.forEach((L) => L.material.color.setHex(mode === 'green' ? StartLights.GREEN : mode === 'red' && L.userData.k < n ? StartLights.RED : StartLights.OFF));
  },
  reset() { StartLights._k = ''; StartLights.set(0, '', true); }
};
/* reclasse une voiture dans une autre discipline (plateau multi-classes) */
function reDiscipline(c, from, to) {
  const a = from.k, b = to.k, P = c.P, dirt = Track.def && Track.def.surface === 'dirt', r = (x, y) => (x ? y / x : 1), real = !!c.realOf;
  if (real) Real.apply(c, from, -1);          // mode Réaliste (plan 2027, lot 2) : on retire la fiche de la classe d'origine…
  P.vMax *= r(a.vMax, b.vMax); P.accel *= r(a.accel, b.accel); P.grip *= r(a.grip * (dirt && a.dirt ? a.dirt : 1), b.grip * (dirt && b.dirt ? b.dirt : 1)); P.brake *= r(a.brake, b.brake); P.wear *= r(a.wear, b.wear); P.draftK = (P.draftK || 1) * r(a.draft, b.draft);
  setVehDim(c, to.body); c.mass = Math.max(c.minMass, c.mass + b.mass - a.mass); c.inertia = carInertia(c); P.aero = AERO_OF[to.id] != null ? Epoques.aero(to.id) : P.aero;
  if (real) Real.apply(c, to);          // … et on pose celle de la nouvelle
}

Object.assign(Game, {
  startMode: 'grid', gridSlots: [],
  /* fin du tour de formation : tout le monde reprend sa place sur la grille, puis les feux */
  endFormation() {
    const R = this.race;
    for (const g of this.gridSlots) {
      const c = g.c; if (c.gone || c.out) continue;
      c.place(g.s, g.lat); c.dist = g.s; c.prevS = c.pj.s; c.lapIdx = -1; c.lapStart = 0; c.lastLap = c.bestLap = NaN; c.lapNo = 1; c.rank = g.k;
      c.capV = 0; c.restartLat = null; c.finished = false; c.finishPos = 0; c.pit = null; c.compsUsed = new Set([c.comp]); if (c.tt != null && COMP[c.comp]) c.tt = Math.max(c.tt, COMP[c.comp].topt - 14);          // pneus chauffés pendant la formation
      const sn = R._formSnap && R._formSnap.get(c); if (sn) { c.fuel = sn.fuel; c.tire = sn.tire; if (sn.energy != null) c.energy = sn.energy; if (sn.ers != null) c.ers = sn.ers; c.dz = Object.assign({}, sn.dz); c.dmg = sn.dmg; c.pull = sn.pull; c.out = false; }          // snapshot de formation restauré
    }
    R.flag = 'green'; R.cphase = ''; R.formation = false; R.rolling = false; PaceCar.hide(); Caution.cap = 0; this.passes = 0; this.passCool = {};
    R.state = 'grid'; R.t = 1.2; R.goTime = Starts.lightsGo(this); R.finishCount = 0;
    this.flagBanner = { txt: T('EN PLACE SUR LA GRILLE'), cls: 'yel', until: this.time + 1.6 };
  },
  /* aileron mobile (Grand Prix) et drapeaux bleus, quatre fois par seconde */
  raceAids(dt) {
    const R = this.race, qualy = R.state === 'qualy', green = (R.state === 'green' && R.flag !== 'yellow' && !R.formation) || qualy, DC = this._drsC || Drs.cfg(this);
    if (this._drsOn) {          // à chaque image : l'aileron se referme pile à la fin de la zone ou au premier freinage
      const en = green && Weather.lineWet() < 0.3;          // sur piste mouillée, la direction de course ferme l'aileron mobile
      let live0 = null;
      for (const c of this.cars) {
        if (c.gone || c.out || c.absent) { c.drs = false; c.drsIn = false; continue; }
        // aileron mobile (refonte R2) : par zones ; l'écart est mesuré au point de détection (moins d'une seconde avec la voiture de devant),
        // l'aileron s'ouvre ensuite dans la zone et se referme au premier freinage ou à la fin de la zone
        const s = Track.wrap(c.pj.s), ps = c._drsS; c._drsS = s;
        if (ps != null && !c.pit) for (const z of Drs.zones()) if (Drs.crossed(ps, s, z.d)) {
          let best = 1e9; const v = Math.max(20, Math.hypot(c.vx, c.vz)); if (!live0) live0 = this.cars.filter((o) => !o.gone && !o.out && !o.absent);
          for (const o of live0) { if (o === c || o.pit) continue; const d = o.dist - c.dist; if (d > 0 && d < best) best = d; }
          c.drsGap = best / v; c.drsZ = z; c.drsOk = en && (qualy || (c.lapNo >= DC.lap && c.drsGap < DC.gap)); c.drsArm = false;
          if (en && c.push2 && c.push2.gap) { c.p2pLeft = c.drsGap < 1 && c.lapNo >= 2 ? c.push2.gap : 0; if (c === this.player && c.p2pLeft) this.toast(T('Dépassement disponible : {n} s de puissance', { n: c.p2pLeft }), 1500); }          // 2026 : à moins d'une seconde, quelques secondes de batterie en plus
        }
        const z = c.drsZ, inZ = !!z && Drs.inside(s, z.a, z.b);
        if (z && !inZ && Drs.inside(s, z.b, z.b + 200)) { c.drsZ = null; c.drsOk = false; c.drsArm = false; }              // zone finie
        if (inZ && c.drs && (c.brk || 0) > 0.3) c.drsOk = false;              // freinage : l'aileron se referme jusqu'à la prochaine détection
        c.drsIn = inZ;
        /* à la touche (lot D) : le joueur l'ouvre lui-même (Game.boost) ; les adversaires, et toi en pilote automatique, l'ouvrent dès que c'est permis */
        const want = DC.mode !== 2 || c !== this.player || !!c.ai || !!c.drsArm;
        c.drs = en && !c.pit && c.drsOk && inZ && want;
      }
    }
    if (this._p2p) this.p2pStep(dt, green);
    this.drsTagSync(green, DC);
    this._aidT = (this._aidT || 0) + dt; if (this._aidT < 0.25) return; const step = this._aidT; this._aidT = 0;
    const live = this.cars.filter((c) => !c.gone && !c.out && !c.absent);
    for (const c of live) {
      if (this._p2p) this.p2pAi(c, green);
      // drapeaux bleus : une voiture plus rapide (autre classe, ou qui prend un tour) arrive juste derrière
      let blue = null;
      if (green && !c.pit && Sport.of(this).blue) for (const b of live) { if (b === c || b.pit) continue; const gap = Track.wrapDelta(c.pj.s, b.pj.s); if (gap > 1 && gap < 32 && ((b.cls || 0) < (c.cls || 0) || b.dist > c.dist + Track.total * 0.5)) { blue = b; break; } }
      c.blueBy = blue;          // R3 : l'observateur annonce le drapeau bleu au joueur (15zzd-radio.js), même en pilote automatique
      if (c.ai) {
        if (blue) { c.blueT = 1.6; c.restartLat = clamp(c.pj.lat + (blue.pj.lat >= c.pj.lat ? -3.2 : 3.2), -Track.HW + 1.5, Track.HW - 1.5); }
        else if (c.blueT > 0) { c.blueT -= step; if (c.blueT <= 0 && R.flag !== 'yellow') c.restartLat = null; }
      } else if (c === this.player) {
        if (blue) {
          if (!this._blueShown || this.time - this._blueShown > 6) { this._blueShown = this.time; this.flagBanner = { txt: T('DRAPEAU BLEU'), cls: 'blue', until: this.time + 2 }; this.detail(T('Drapeau bleu : laisse passer {n}', { n: blue.name }), 2200); }
          if (Math.hypot(c.vx, c.vz) > 6) c.blueHold = (c.blueHold || 0) + step;          // arrêté ou coincé : il ne gêne pas exprès, le compteur attend
          if (c.blueHold > 3 && !c.pen && !this.noPen && Sport.of(this).blue === 'pen') { c.blueHold = 0; Rules.penalize(this, c, 'blue'); }          // A39 : 3 s pour laisser passer
        } else c.blueHold = Math.max(0, (c.blueHold || 0) - step * 0.5);
      }
    }
  },
  /* repère à l'écran (audit 8, lot D) : grisé = DRS fermé pour l'instant (avant le tour d'ouverture, drapeau jaune, pluie), gris = disponible
     mais pas autorisé, contour vert = autorisé (à la touche, il clignote : appuie), vert plein = ouvert. Push-to-pass : secondes qui restent */
  drsTagSync(green, DC) {
    const tag = $('drsTag'); if (!tag) return;
    const R = this.race, p = this.player, show = (this._drsOn || this._p2p || (!!p && p.ers != null)) && !!p && R.state !== 'menu' && R.state !== 'finished';
    if (tag.hidden === show) tag.hidden = !show; if (!show) return;
    let txt = this.curDisc && this.curDisc.active ? T(p.drs ? 'LIGNE DROITE' : 'VIRAGE') : 'DRS', cls = '';          // époque 2026 : plus de DRS, les ailerons ont deux modes
    if (this.battKey(p)) { txt = 'BOOST'; cls = p.ersMode === 2 ? 'on' : green && p.ers > 20 && !p.pit ? 'ok' : 'off'; }
    else if (this._p2p && !(this._drsOn && DC.mode === 2 && (p.drs || (p.drsOk && p.drsIn)))) { txt = (this._push ? T(this._push.lab) : 'P2P') + ' ' + Math.ceil(p.p2pLeft || 0); cls = p.p2pT > 0 ? 'on' : green && p.lapNo >= this.pushFrom() && p.p2pLeft > 0 && !p.pit ? 'ok' : 'off'; }
    else {
      const en = green && Weather.lineWet() < 0.3 && (R.state === 'qualy' || p.lapNo >= DC.lap);
      cls = p.drs ? 'on' : !en ? 'off' : p.drsOk ? (DC.mode === 2 && !p.ai ? (p.drsArm ? 'ok' : p.drsIn ? 'ok go' : 'ok') : 'ok') : '';
    }
    if (tag._t !== txt) { tag._t = txt; tag.textContent = txt; }
    if (tag._c !== cls) { tag._c = cls; tag.className = cls; }
    if (cls === 'ok go' && !this._drsHint) {          // à la touche : la première fois de la course, on dit quoi faire
      this._drsHint = 1; const k = Input.state.touch ? T('touche le repère DRS') : Input.state.pad ? T('bouton X') : String(Input.keyName('boost', Save.keys)).replace(/^Key|^Digit/, '');
      this.toast(T('DRS autorisé : appuie sur {k} pour l\'ouvrir', { k }), 2600);
    }
  },
  /* touche « boost » (X, bouton X de la manette, repère DRS touché) : mode attaque (Formule électrique), push-to-pass (monoplaces d'ovale) ou DRS */
  boost() {
    const D = this.curDisc, R = this.race, p = this.player; if (!p || (R.state !== 'green' && R.state !== 'qualy') || this.paused) return;
    if (Input.state.pad && Grille.passe(this)) return;          // X à la manette pendant le tour de lancement
    if (D && D.energy && D.atk !== false) { this.attack(); return; }
    if (this.battKey(p)) {
      if (p.ersMode === 2) { p.ersMode = 1; p._ersBtn = false; return; }
      if (R.flag === 'yellow' || p.pit) { this.toast(T('Pas de boost aux stands ni sous drapeau jaune'), 1400); return; }
      if (p.ers < 20) { this.toast(T('Batterie trop basse : elle se recharge au freinage'), 1600); return; }
      p.ersMode = 2; p._ersBtn = true; return;
    }
    if (this._p2p && !(this._drsOn && p.drsOk && p.drsIn && !p.drs && !p.drsArm && (this._drsC || {}).mode === 2)) {          // aileron et KERS sur la même touche : l'aileron d'abord, dès qu'il est permis
      if (p.p2pT > 0) { p.p2pT = 0; return; }
      if (this._push && this._push.gap && !(p.p2pLeft > 0)) { this.toast(T('Dépassement : il faut être à moins d\'une seconde à la détection'), 1600); return; }
      if (R.flag === 'yellow' || p.pit || p.lapNo < this.pushFrom()) { this.toast(T(this._push ? 'Pas au premier tour ni sous drapeau jaune' : 'Push-to-pass : pas au premier tour ni sous drapeau jaune'), 1400); return; }
      if (!(p.p2pLeft > 0)) { this.toast(T(!this._push ? 'Push-to-pass : plus de réserve' : this._push.lap ? 'Réserve vide jusqu\'au prochain tour' : 'Plus de réserve'), 1400); return; }
      p.p2pT = Math.min(P2P_MAX, p.p2pLeft); return;
    }
    if (!this._drsOn || this.curDisc.active) return;          // ailerons actifs : rien à ouvrir soi-même (avant : « il faut être à moins de Infinity s »)
    const DC = this._drsC || Drs.cfg(this);
    if (p.drs) { p.drs = false; p.drsOk = false; p.drsArm = false; return; }          // refermé à la main : jusqu'à la prochaine détection
    if (p.drsOk) { p.drsArm = true; return; }
    if (DC.mode !== 2) return;
    this.toast(R.flag === 'yellow' ? T('DRS fermé : drapeau jaune') : Weather.lineWet() >= 0.3 ? T('DRS fermé : piste mouillée') : p.lapNo < DC.lap ? T('DRS fermé jusqu\'au tour {n}', { n: DC.lap })
      : T('DRS non autorisé : il faut être à moins de {g} s de la voiture de devant au point de détection', { g: String(DC.gap).replace('.', I18N.lang === 'en' ? '.' : ',') }), 1800);
  },
  /* push-to-pass (audit 8, lot D) : quelques secondes de puissance en plus par course, pour les monoplaces d'ovale ; les adversaires s'en servent
     pour attaquer ou se défendre en ligne droite, en gardant de la réserve pour la fin */
  /* la touche sert-elle à la batterie en ce moment ? Oui en hybride, quand ni l'aileron mobile ni le bouton de dépassement ne sont disponibles : une seule touche pour tout */
  battKey(p) { return p.ers != null && !(this._p2p && (p.p2pT > 0 || p.p2pLeft > 0)) && (this._p2p || !(this._drsOn && (p.drs || p.drsOk))); },
  pushFrom() { return this._push && this._push.from || 2; },
  p2pStep(dt, green) {
    const lap = this._push && this._push.lap;
    for (const c of this.cars) {
      if (lap && c.p2pLap !== c.lapNo) { c.p2pLap = c.lapNo; c.p2pLeft = lap; }          // KERS : la réserve revient à chaque tour
      if (!(c.p2pT > 0)) continue;
      const u = Math.min(dt, c.p2pT); c.p2pT -= dt; c.p2pLeft = Math.max(0, (c.p2pLeft || 0) - u);
      if (!green || c.pit || c.p2pLeft <= 0 || c.gone || c.out) c.p2pT = 0;
    }
  },
  p2pAi(c, green) {
    if (!c.ai || !green || c.pit || c.p2pT > 0 || !(c.p2pLeft > 0) || c.lapNo < this.pushFrom() || c.finished) return;
    const R = this.race, o = this.order, i = c.rank - 1, v = Math.hypot(c.vx, c.vz), vr = Math.max(30, v);
    if (v < c.P.vMax * 0.6 || Track.cornerRadius(Track.wrap(c.pj.s + 80), 0) < 450) return;          // seulement lancé, en ligne droite
    const left = Math.max(1, R.laps - c.lapNo + 1), a = i > 0 ? o[i - 1] : null, b = i < o.length - 1 ? o[i + 1] : null;
    const ga = a && !a.gone && !a.out ? (a.dist - c.dist) / vr : 99, gb = b && !b.gone && !b.out ? (c.dist - b.dist) / vr : 99;
    if (this._push && (this._push.lap || this._push.gap)) { c.p2pT = Math.min(3.5, c.p2pLeft); return; }          // rendu à chaque tour, ou gagné à la détection : rien à garder
    const share = c.p2pLeft / left;
    if ((ga < 0.9 && share > 3) || (gb < 0.45 && b.p2pT > 0 && share > 3) || left <= 1) c.p2pT = Math.min(8, c.p2pLeft);
  }
});
const P2P_MAX = 15;          // secondes au plus par appui
Rules.WHY.blue = 'drapeau bleu ignoré'; Rules.WHY.twoComp = 'règle des deux gommes';

/* ---------- branchements ---------- */
{
  const G = Game;
  /* R8 : les anciennes surcouches de startRace, update, updateHud et onPlayerLap sont des méthodes appelées par le cœur (15-game.js) */
  G.raceStartSetup = function () {
    const R = this.race, D = this.curDisc || DISC.stock;
    this.startMode = Starts.mode(this); R.startDone = false; R.formation = false; R.rolling = false;
    { const pl = this.player; pl._lD = 0; pl._rxOn = false; pl._rx = null; if (pl._bh) { pl.hold = false; pl._bh = false; } StartLights.reset(); }          // audit 8 : départ (réaction, embrayage assisté, feux)
    // plateau multi-classes : l'arrière de la grille court dans la classe plus lente
    for (const c of this.cars) c.cls = 0;
    if (D.multi && this.startMode !== 'grid' && !this.qm) {          // élimination et duels : tous dans la même classe

      const D2 = DISC[D.multi.disc], grid = this.cars.filter((c) => !c.absent).sort((a, b) => a.rank - b.rank), n = Math.round(grid.length * D.multi.share);
      grid.slice(grid.length - n).forEach((c) => { if (c === this.player) return; c.cls = 1; if ((c.kind || 'stock') !== D2.body || c.mdl !== Modeles.forCar(D2.body, c, this) || c.lod !== CarLOD.of(c)) rebuildCar(c, D2.body); reDiscipline(c, D, D2); });
    }
    /* audit 8 (lot D) : DRS selon les réglages (catégories, force), push-to-pass des monoplaces d'ovale (réserve ≈ 12 % de la durée de course, 20 à 200 s) */
    const DC = this._drsC = Drs.cfg(this); this._drsOn = Drs.on(this);
    const pu = this._push = D.push && (!this.special || PUSH_MODES.has(this.special.id)) ? D.push : null;          // bouton de puissance de l'époque : turbo, KERS, dépassement (05y-epoques.js)
    this._p2p = !!pu || !!(Save.raceOpt(this).p2p !== 0 && D.body === 'indy' && !this.special && !D.energy && !this._drsOn);
    const p2p = pu && !pu.race ? pu.lap || 0 : this._p2p ? clamp(Math.round((pu ? pu.race : 0.12) * R.laps * lapRace(Track.def, D) / 5) * 5, 20, 200) : 0;
    for (const c of this.cars) { c.compsUsed = new Set([c.comp]); c.drs = false; c.drsOk = false; c.drsZ = null; c._drsS = null; c.drsGap = NaN; c.drsArm = false; c.drsIn = false; c.drsA = DC.acc; c.drsCap = DC.cap; c.p2pT = 0; c.p2pLeft = p2p; c.p2pLap = 0; c.push2 = pu; c.blueT = 0; c.blueHold = 0; c._twoChecked = false; }
    this.gridSlots = this.cars.filter((c) => !c.absent).map((c) => ({ c, s: c.dist, lat: c.pj.lat, k: c.rank }));
    if (Starts.arrested(this.startMode)) R.goTime = Starts.lightsGo(this);
    const tag = $('drsTag'); if (tag) { tag.hidden = !(this._drsOn || this._p2p || hasErs(D)); tag._t = tag._c = null; } this._drsHint = 0;
  };
  /* départ lancé : la grille part derrière la voiture de sécurité (ou deux par deux en karting), avant que la grille ne passe au décompte */
  G.racePre = function (dt) {
    const R = this.race;
    if (R.state === 'grid' && !this.avantOpen && !this.intro && R.t + dt >= 2 && !R.startDone && this.startMode !== 'grid' && this.startMode !== 'standing' && this.startMode !== 'flag') {          // avant que la grille ne passe au décompte
      R.startDone = true; R.state = 'green'; R.greenTime = this.time; R.wxT0 = this.time; R.rolling = true; R.goTime = Math.min(R.goTime, R.t);          // greenTime est remis au feu vert (Rules.greenFlag) ; les IA suivent tout de suite (avant : 3 à 6 s sur place pendant que le joueur roulait déjà)
      for (const c of this.cars) if (!c.absent) c.startLane = Starts.laneOf(this, c.pj.lat);          // chacun garde la file de sa place de grille
      const form = this.startMode === 'formation' || this.startMode === 'rollform'; R.formation = this.startMode === 'formation';
      /* honnêteté : le tour de lancement/formation ne consomme rien pour la course — snapshot restauré au vert
         (carburant, usure, dégâts, batterie, ERS) ; seule la température des pneus chauffés est gardée */
      R._formSnap = new Map(this.cars.filter((c) => !c.absent).map((c) => [c, { fuel: c.fuel, tire: c.tire, energy: c.energy, ers: c.ers, dz: Object.assign({}, c.dz), dmg: c.dmg, pull: c.pull }]));
      Rules.caution(this, form ? 'formation' : 'start'); this.stats.cautions = Math.max(0, this.stats.cautions - 1);
      const longRace = (R.laps || 0) >= 5;
      /* A15 : en formation, la voiture de sécurité s'écarte ~450 m avant la grille : le retour à la case se conduit (phase restart) */
      const paceT = this.startMode === 'formation' && longRace ? clamp((Track.total - 450) / CFG.race.paceSpeed, 20, 90)
        : Math.min(this.startMode === 'rollform' || this.startMode === 'formation' ? (longRace ? 90 : 25) : (longRace ? 45 : 10), (this.startMode === 'rollform' || this.startMode === 'formation' || longRace ? 1.0 : 0.65) * Track.total / CFG.race.paceSpeed);          // A16 : tour de lancement/formation complet sur les courses de 5 tours et plus
      R.flagT = CFG.race.cautionMin - paceT; R.clearT = 8;          // (cette ligne était restée dans le commentaire : le lancement durait 35 s de plus)
      this.flagBanner = { txt: T(form ? 'TOUR DE FORMATION' : 'TOUR DE LANCEMENT'), cls: 'yel', until: this.time + 3 };
      if (this.startMode === 'single') { PaceCar.hide(); R.cphase = 'restart'; R.restartT = 0; R.single = true; this.flagBanner = { txt: T('LANCEMENT : DEUX PAR DEUX'), cls: 'yel', until: this.time + 3 }; }          // karting : pas de voiture de sécurité
    }
  };
  /* aides de course (DRS, drapeaux bleus) et règle des deux gommes */
  G.racePost = function (dt) {
    const R = this.race;
    if (R.state === 'green' || R.state === 'finished' || R.state === 'qualy') this.raceAids(dt);
    // Grand Prix, Formule Espoirs : règle des deux gommes (sur le sec), vérifiée en entrant dans le dernier tour
    if (Tyres.two(this) && R.state === 'green' && R.laps >= 5 && !R.formation) for (const c of this.cars) {          // N-A5 : la pluie du dernier tour ne dispense plus, seuls des pneus pluie montés dispensent
      if (c.gone || c.out || c._twoChecked || c.lapNo < R.laps) continue; c._twoChecked = true;
      const used = c.compsUsed ? [...c.compsUsed] : [];          // une averse brève ne dispense pas : seuls des pneus pluie vraiment montés dispensent
      if (used.filter((k) => k < 3).length < 2 && !used.some((k) => k >= 3)) Rules.penalize(this, c, 'twoComp', { fin: true });
    }
  };
  /* départ arrêté : 5 feux rouges, sur le portique et dans l'encart des feux (audit 8 : avant, une ligne de ●○ dans le bandeau) */
  G.lightsHud = function () {
    const R = this.race, standing = this.startMode === 'standing' || this.startMode === 'formation';
    if (R.redGrid && R.state === 'grid' && R.t < 0) StartLights.set(0, '', true);          // drapeau rouge : le choix des pneus d'abord
    else if ((R.state === 'grid' || R.state === 'countdown') && standing && !R.formation) {
      const n = R.state === 'countdown' ? Starts.litN(R) : 0, real = this.profile.opt.startLock === 1 && !this.special;
      StartLights.set(n, 'red'); this.setBanner('', '');
      const cap = $('lightsCap'), tx = T(real ? 'Attends l\'extinction des feux · frein + gaz : tu gardes les tours, lâche le frein au départ' : 'Accélère à l\'extinction des feux');
      if (cap && cap._t !== tx) { cap._t = tx; cap.textContent = tx; }
      if (this._lightN !== n) { this._lightN = n; if (n > 0) Sound.beep(440, 0.12, 0.22); }
    } else if (R.state === 'green' && standing && this.time - R.greenTime < 0.7) { StartLights.set(0, ''); this.setBanner('', ''); }          // feux éteints : c'est parti
    else if (R.state === 'green' && !standing && this.startMode !== 'grid' && this.startMode !== 'flag' && !R.rolling && this.time - R.greenTime < 3) { StartLights.set(5, 'green'); this.setBanner('', ''); }          // départ lancé : feux verts au drapeau vert
    else StartLights.set(0, '', true);
    if (R.state === 'countdown' && this.startMode === 'flag') {          // le starter lève le drapeau… et l'abaisse quand il veut
      this.setBanner(T('DRAPEAU LEVÉ…'), 'yel'); if (this._lightN !== 9) { this._lightN = 9; Sound.beep(440, 0.12, 0.22); }
    } else if (!(standing && (R.state === 'grid' || R.state === 'countdown'))) this._lightN = -1;
    if (R.rolling && R.flag === 'yellow' && R.cphase && this.time - R.greenTime < 1.3) this.setBanner(T(R.formation || this.startMode === 'rollform' ? 'TOUR DE FORMATION' : 'TOUR DE LANCEMENT'), 'yel');
  };
  /* fin de la neutralisation de départ : drapeau vert (départ lancé) ou retour sur la grille (tour de formation) */
  const gf = Rules.greenFlag; Rules.greenFlag = function (G2) {
    const R = G2.race;
    if (R.formation) { R.cphase = ''; G2.endFormation(); return; }
    const start = R.cwhy === 'start' || R.cwhy === 'formation'; gf.call(this, G2);
    if (start) {
      if (R._formSnap) { for (const [c, sn] of R._formSnap) { if (c.absent) continue; c.fuel = sn.fuel; c.tire = sn.tire; if (sn.energy != null) c.energy = sn.energy; if (sn.ers != null) c.ers = sn.ers; c.dz = Object.assign({}, sn.dz); c.dmg = sn.dmg; c.pull = sn.pull; if (!c.finished) c.out = false; } R._formSnap = null; }          // lancement rendu : rien n'a été consommé avant le vert
      // le chrono, les tours et le temps de course partent maintenant : on retire le (ou les) tour(s) de lancement déjà bouclés
      const L = Track.total, ld = G2.order.find((c) => !c.gone && !c.out && !c.absent), k = ld ? Math.floor((ld.dist + 250) / L) : 0;
      for (const c of G2.cars) { if (c.absent) continue; if (k > 0) c.dist -= k * L; c.lapIdx = Math.floor(c.dist / L); c.lapStart = G2.time; c.lastLap = c.bestLap = NaN; c.lapNo = Math.max(1, c.lapIdx + 1); c.fuelAtLap = c.fuel;
        c.lapPart = c.lapIdx >= 0; }          // vert donné après la ligne : le premier passage clôt un bout de tour, pas un tour (avant : « meilleur tour » de 7 s sur les 6 km des Peupliers)
      R.greenTime = G2.time; R.rolling = false; G2.player.boostT = 15;
      G2.flagBanner = { txt: T('DRAPEAU VERT !'), cls: 'go', until: G2.time + 2 }; Sound.beep(920, 0.5, 0.3);
    }
  };
  /* le drapeau vert ne tombe qu'après un vrai tour de lancement (le premier a presque bouclé le tour) */
  const gfs = Rules.greenFlag; Rules.greenFlag = function (G2) {
    const R = G2.race;
    if (R.single && R.restartT <= 70) {          // karting : le feu passe au vert quand les premiers arrivent à 60 m de la ligne
      const ld = G2.order.find((c) => !c.gone && !c.out);
      if (ld && Track.sSigned(ld.pj.s) < -60) return;
    }
    return gfs.call(this, G2);
  };
  /* lancement (karting, voiture de sécurité ou tour de formation) : deux par deux du début à la fin, chacun garde sa file de grille ;
     karting : le premier mène au pas (pas de voiture de sécurité) ; sinon il suit la voiture de sécurité (règle de base) */
  const ru = Rules.update; Rules.update = function (G2, dt) {
    ru.call(this, G2, dt); const R = G2.race;
    if (R.single && (R.flag !== 'yellow' || !R.cphase)) R.single = false;
    if (!(R.rolling && R.flag === 'yellow' && R.cphase)) return;
    const kart = R.single, V = kart ? Starts.SINGLE_V : CFG.race.paceSpeed, wide = Starts.wide(G2), LAT = kart ? Starts.PAIR_LAT : wide ? Starts.WIDE_LAT : 3.3, GAP = kart ? 6 : 10;
    const run = G2.order.filter((c) => !c.gone && !c.out && !c.pit).sort((a, b) => b.dist - a.dist), last = {};          // par position réelle : le classement affiché, lui, reste celui de la grille
    if (R.formation && R.cphase === 'restart') {          // A15 : chacun vise sa case et s'y arrête en douceur
      for (const g of G2.gridSlots || []) { const c = g.c; if (c.gone || c.out || c.absent) continue;
        const rem = g.s + Track.total - c.dist;
        c.restartLat = g.lat;
        if (rem < 140) c.capV = clamp(rem * 0.32, rem < 3 ? 0 : 1.6, V * 1.15);
      }
      return;
    }
    run.forEach((c, i) => {          // chacun règle son allure sur la voiture de devant dans sa file : on ne double pas pendant le lancement
      const lane = c.startLane || (i % 2 === 0 ? 1 : -1), a = last[lane]; last[lane] = c; c.restartLat = lane === 2 ? 0 : lane * LAT;
      if (i === 0) { if (kart) c.capV = V; return; }
      if (!a) { const l = run[0], d = l.dist - c.dist; c.capV = clamp(Math.hypot(l.vx, l.vz) + d * 0.6, 3, V * 1.35); return; }          // l'autre voiture du premier rang : à côté du premier
      const gap = a.dist - c.dist, va = Math.hypot(a.vx, a.vz);
      c.capV = gap < GAP - 2 ? Math.max(1, va - 3) : clamp(va + (gap - GAP) * 0.5, 3, V * 1.35);
    });
  };
  const br = Rules.beginRestart; Rules.beginRestart = function (G2) { br.call(this, G2); const R = G2.race; if (R.cwhy === 'start' || R.cwhy === 'formation') { G2.flagBanner = { txt: T(R.formation ? 'RETOUR SUR LA GRILLE' : Starts.wide(G2) ? 'DÉPART LANCÉ : TROIS DE FRONT' : 'DÉPART LANCÉ : EN DOUBLE FILE'), cls: 'yel', until: G2.time + 2.4 }; if (R.formation) G2.toast(T('Reprends ta place sur la grille et arrête-toi dans ta case'), 3400); } };          // A15
  const ca = Rules.caution; Rules.caution = function (G2, why) {
    if (why === 'start' || why === 'formation') { const t = G2.toast; G2.toast = () => {}; try { return ca.call(this, G2, 'stage'); } finally { G2.toast = t; G2.race.cwhy = why; } }
    return ca.call(this, G2, why);
  };
  /* (tour de formation sans pénalité, dépassement avant la ligne au départ lancé : dans Rules.penalize, audit 8 lot E ; la surcouche est retirée) */
  Rules.WHY.start = 'dépassement avant le départ';
  /* pas de « tour » pendant le lancement : au début de Game.onPlayerLap (R8) */
  /* gommes utilisées (deux gommes), arrêts : l'IA de Grand Prix change de gomme, relais en endurance */
  const rp = G.repair; G.repair = function (c) {
    rp.call(this, c);
    if (Tyres.two(this) && c.ai && c.compsUsed && c.compsUsed.size === 1 && c.compsUsed.has(c.comp) && !Tyres.rain(c.comp)) c.comp = c.comp === 1 ? (this.rand() < 0.5 ? 0 : 2) : 1;
    if (c.compsUsed) c.compsUsed.add(c.comp);
  };
  const ap = G.aiWantsPit; G.aiWantsPit = function (c) {
    const want = ap.call(this, c); if (want) return true; const R = this.race;
    if (!Tyres.two(this) || !c.ai || c.pit || c.out || c.gone || c.finished || Weather.wet > 0.3 || R.laps < 5) return false;
    return c.compsUsed && c.compsUsed.size < 2 && c.lapNo > R.laps * (0.4 + 0.25 * ((c.idx * 37) % 10) / 10) && c.lapNo < R.laps - 1 && c.lapNo - c.lastPitLap >= 2;
  };
  const sv = G.serviceTime; G.serviceTime = function (c) {
    let t = sv.call(this, c); const D = this.curDisc;
    if (D && D.relay && c.lapNo - c.lastPitLap >= 4) { t += 6; if (c === this.player) this.toast(T('Relais : changement de pilote (+6 s)'), 2200); }
    return t;
  };
}

/* repère DRS à l'écran (la poussée de l'aileron ouvert est dans stepCar, js/05-car.js : audit 8, lot D, plus de surcouche) ;
   sur écran tactile, le toucher ouvre le DRS (ou lance le push-to-pass) */
{
  const el = document.createElement('div'); el.id = 'drsTag'; el.textContent = 'DRS'; el.hidden = true; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el);
  el.addEventListener('pointerdown', (e) => { if (!document.body.classList.contains('touch')) return; e.preventDefault(); e.stopPropagation(); Game.boost(); });
}

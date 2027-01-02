'use strict';
/* =====================================================================
   9zzzi1. LE MOTEUR DU FUN : une seule base pour toutes les voitures et tous les modes fun (docs/MOTEUR-FUN.md)
   - Qui s'en sert : le Kart fun (15zzzi-kartfun.js), la Course fun avec n'importe quelle voiture, les arènes (15zzzi2-arene-fun.js), le salon en ligne.
   - Ce qu'il donne : trois vitesses, turbos de dérapage, tapis, boîtes et objets, pouvoirs, sauts et figures, tailles (géant, minuscule), gravité réduite.
   - Aucune ligne ne regarde le nom d'un véhicule : en Course fun, toutes les voitures reçoivent la même conduite (fit), à peine nuancée par
     leur poids. Un kart et un camion courent donc ensemble.
   - Ajouter un objet : une ligne dans FUN_ITEMS (les sept premiers ici, les autres et les choses posées sur la piste : 15zzzi3-objets-fun.js). Un pouvoir : une ligne dans FUN_POWERS. Rien d'autre à toucher.
   - Tout dépend de l'état de la course (jamais de Math.random dans la conduite) : même graine, même course, flashback compris.
   - En ligne, chacun décide pour ses voitures : celui qui reçoit l'objet dit s'il est touché ; les autres rejouent les mêmes événements.
   Champs posés sur chaque voiture (tous des nombres, copiés par le flashback) :
     fun 1 dans le mode · fdir fch fvs fyw dérapage · fbT turbo (s) · fit fitT objet et attente de l'adversaire · fpw fpT pouvoir (0 à 1) ·
     fsh bouclier (s) · fgT géant (s) · fmT minuscule (s) · fgh fantôme (s) · fsT fsD toupie (s) · fqT aplati (s) · fim intouchable (s) ·
     fh fhv hauteur et vitesse du saut · fic coups restants de l'objet · ftg cible · fpc dérapages parfaits de suite · fol huile · fmz aimanté · fmg aimant · frk fusée ·
     fnk encre · fbz arrêté net · fsl ralenti · fsw échange en cours (s) · fkv fka fkg fkc pièces du kart (vitesse, reprise, tenue, dérapage) · frp sur un tremplin · ftk ftu ftn figure en cours, avancement, figures réussies · fsz taille montrée
   ===================================================================== */
const FUN_SPEEDS = [{ n: 'Tranquille', k: 0.8, spin: 0.75 }, { n: 'Rapide', k: 1, spin: 1 }, { n: 'Folle', k: 1.3, spin: 1.2 }];          // k : vitesse du jeu ; spin : durée des toupies
/* w : chances d'être tiré en tête, au milieu, au fond du peloton · def : gardé en réserve, il arrête un objet qui te vise · use(F, c, id) : effet ·
   ai(F, c) : l'adversaire l'utilise-t-il maintenant ? */
const FUN_ITEMS = {
  boost: { n: 'Turbo', d: 'Un bon coup d\'accélérateur', w: [0.5, 3, 3], col: '#ffb040', use: (F, c) => F.boost(c, 1.3), ai: (F, c) => Math.abs(Track.curvAt(c.pj.s)) < 1 / 90 },
  shield: { n: 'Bouclier', d: 'Il arrête le prochain objet qui te vise', w: [4, 1.5, 0.5], col: '#38d6ff', def: 1, use: (F, c) => { c.fsh = 9; }, ai: (F, c) => F.aimed(c) || c.fitT < -12 },
  banana: { n: 'Banane', d: 'Pose-la derrière toi, ou garde-la pour te protéger', w: [4, 2, 0.3], col: '#ffe135', def: 1, use: (F, c, id) => F.drop(c, id), ai: (F, c) => F.near(c, -26, -2) || c.fitT < -9 },
  proj: { n: 'Missile', d: 'Il suit la voiture devant toi', w: [0.4, 3, 3], col: '#ff5040', aim: (F, c) => F.target(c, 95), use: (F, c, id) => F.shoot(c, id), ai: (F, c) => F.near(c, 4, 70) },
  spring: { n: 'Ressort', d: 'Un saut par-dessus tout', w: [1.2, 1.5, 1.5], col: '#7cfc6a', use: (F, c) => F.hop(c, 6), ai: (F, c) => F.aimed(c) || F.near(c, 2, 9) || c.fitT < -8 },
  bolt: { n: 'Éclair', d: 'Tous ceux devant toi rapetissent', w: [0, 0.15, 1], col: '#c9a2ff', use: (F, c) => F.all(c, (o) => F.ahead(o, c), 'bolt'), ai: (F, c) => c.fitT < -1 },
  giant: { n: 'Potion géante', d: 'Tu grandis et tu écrases les autres', w: [0, 0.7, 2], col: '#ff7ad1', use: (F, c) => { c.fgT = 7; c.fmT = 0; }, ai: () => true }
};
/* un pouvoir par voiture ; la jauge se remplit en dérapant, sur les tapis, avec les boîtes et les figures */
const FUN_POWERS = {
  elan: { n: 'Élan', d: 'Un turbo de trois secondes', col: '#ffb040', use: (F, c) => F.boost(c, 3), ai: (F, c) => Math.abs(Track.curvAt(c.pj.s)) < 1 / 120 },
  onde: { n: 'Onde de choc', d: 'Tout le monde autour de toi part en toupie', col: '#38d6ff', use: (F, c) => F.all(c, (o) => Math.hypot(o.x - c.x, o.z - c.z) < 15, 'wave'), ai: (F, c) => F.near(c, -11, 11) },
  geant: { n: 'Géant', d: 'Tu doubles de taille et tu écrases les autres', col: '#ff7ad1', use: (F, c) => { c.fgT = 6; c.fmT = 0; }, ai: (F, c) => F.near(c, -12, 30) },
  bond: { n: 'Grand bond', d: 'Un saut immense, et le temps de faire des figures', col: '#7cfc6a', use: (F, c) => F.hop(c, 9), ai: (F, c) => Math.abs(Track.curvAt(c.pj.s)) < 1 / 200 },
  blindage: { n: 'Blindage', d: 'Dix secondes sans rien craindre', col: '#8fb7ff', use: (F, c) => { c.fsh = 10; c.fim = 4; }, ai: (F, c) => F.aimed(c) || c.fpT < -10 },
  fantome: { n: 'Fantôme', d: 'Tu passes à travers tout pendant six secondes', col: '#e6ecff', use: (F, c) => { c.fgh = 6; }, ai: (F, c) => F.near(c, 1, 25) }
};
const FUN_POWER_OF = { kart: 'bond', late: 'elan', stock: 'onde', dirt: 'bond', truck: 'blindage', retro: 'onde', sprint: 'elan', gt: 'elan', proto: 'fantome', indy: 'elan', gp: 'elan', hyper: 'fantome', legends: 'bond', midget: 'bond', smod: 'elan', rx: 'bond',
  drift: 'onde', fe: 'fantome', derby: 'blindage', mower: 'bond', monster: 'geant', tour: 'onde', heavy: 'geant', freg: 'elan', fesp: 'fantome' };          // catégorie → pouvoir ; le fil 2.1 donnera le sien à chaque voiture

const Fun = (() => {
  const netCfg = () => (typeof NetRace !== 'undefined' && NetRace.cfg) || {};
  const rejeu = () => Game.special && Game.special.id === 'rejeu';
  /* Course fun, avec toutes les voitures (le Kart fun, lui, est KartFun.active) */
  const party = () => (rejeu() ? Game.special.fun === 2 : Game.qm ? Game.qm.id === 'party' : !!Game.netRun && Game.netFun === 2);
  const active = () => KartFun.active() || party();
  const num = (v, n, d) => (Number.isInteger(v) && v >= 0 && v < n ? v : d);
  const san = (o) => ({ spd: num(o.spd, 3, 1), grav: num(o.grav, 2, 0), mix: num(o.mix, 2, 1), jeu: num(o.jeu, 2, 0) });
  /* choix de la course : vitesse, gravité (1 : réduite), plateau mélangé, jeu (1 : ballons à crever) */
  const conf = (q) => { const o = q || Save.quick.last; return san({ spd: o.fspd, grav: o.fgrav, mix: o.fmix, jeu: o.fjeu }); };
  let C = san({});
  /* début de Game.startRace : les choix de cette course, et des voitures qui ne gardent rien de la précédente */
  const arm = (G) => { for (const c of G.cars) clear(c); wipe(G); C = !active() ? san({}) : rejeu() ? san(Game.special.fcfg || {}) : Game.netRun ? conf(netCfg()) : conf(); if (!party()) C.mix = C.jeu = 0; return C; };

  /* la course garde le circuit et la carrosserie choisis, mais les règles communes d'une course de tourisme : ni batterie, ni aileron mobile, ni notes de drift */
  const disc = (D) => (party() ? Object.assign({}, DISC.tour, { body: D.body, name: D.name, k: D.k, tracks: C.jeu ? Arene.LIEUX : D.tracks, real: D.id, field: 0 }) : D);

  /* ---------- une seule conduite pour toutes les voitures ---------- */
  const ENV = { accel: 12.5, grip: 21, brake: 23, wb: 2.2, L: 1.9, W: 0.85 };
  const vTop = () => clamp(40 + 0.008 * (Track.total - 800), 38, 72);          // petit circuit : on ne vole pas dans les murs ; grand circuit : on ne s'ennuie pas
  function fit(car, d) {
    const P = car.P, B = CFG.carBase, m = Math.max(car.minMass, CFG.car.mass + ((d.k && d.k.mass) || 0)), lx = clamp(Math.log(m / 1000), -2, 1.8);
    P.vMax = P.vMax / B.vMax * vTop() * (1 + 0.015 * lx); P.accel = P.accel / B.accel * ENV.accel * (1 - 0.045 * lx); P.grip = P.grip / B.grip * ENV.grip * (1 - 0.012 * lx); P.brake = P.brake / B.brake * ENV.brake;
    P.aero = 0; P.stab = null; P.slide = false; P.slDeg = 0; P.drift = false; P.wetK = 0.5; P.draftK = 1; P.dirty = 0;
    for (const x of ['pwr', 'lag', 'loose', 'flat', 'ersK', 'pushV', 'pushA']) delete P[x];
    car.mass = 1000 * Math.pow(m / 1000, 0.35); car.wb = ENV.wb; car.inertia = car.mass * (ENV.L * ENV.L + ENV.W * ENV.W) / 3;          // un camion bouscule un kart sans l'effacer de la piste
    Conduite.apply(P, d);
  }
  /* catégorie d'un adversaire : plateau mélangé, chacun vient avec la sienne (toujours la même pour une graine) */
  /* la pioche : les catégories mélangées par la graine de la course, sans doublon tant qu'il en reste ; toujours au moins un tout petit et un très gros au départ */
  const PETITS = ['kart', 'mower', 'midget'], GROS = ['heavy', 'monster', 'truck'];
  let dk = '', deck = [];
  function pioche(sd) {
    if (dk === 'd' + sd) return deck; dk = 'd' + sd; const h = (i) => hash2(i + 1, sd + 17), a = DISCIPLINES.map((d, i) => [h(i), d]).sort((x, y) => x[0] - y[0]).map((x) => x[1]), un = (L, k) => { const id = L[Math.floor(h(k) * L.length)], i = a.findIndex((d) => d.id === id); return i < 0 ? [] : a.splice(i, 1); };
    const p = un(PETITS, 91), g = un(GROS, 92); return deck = [...p, ...g, ...a];
  }
  const mixDisc = (G, c, D) => {
    if (!party() || !C.mix) return D; const g = Game.netRun ? NetRace.glob(c.idx) : c.idx; if (Game.netRun && NetRace.hum[g]) return D;
    const P = pioche(rejeu() && Game.special.fcfg ? Game.special.fcfg.sd : G.seed % 9973), n = G.cars.reduce((s, x) => s + (x.absent ? 0 : 1), 0); return P[(((n - 1 - g) % P.length) + P.length) % P.length] || D;
  };
  const baseSize = (car) => (party() ? Math.pow(3.6 / (2 * car.hl), 0.35) * clamp(Track.HW / 6, 0.72, 1) : 1);          // on rapproche les tailles : un semblant de jouet, et la place de passer
  const GIANT = 1.6, MINI = 0.55;
  const ease = (t, d) => smooth01(Math.min(1, t * 3)) * (d ? smooth01(Math.min(1, (d - t) * 3)) : 1);
  const sizeOf = (c) => (c.fgT > 0 ? 1 + (GIANT - 1) * ease(c.fgT) : c.fmT > 0 ? 1 - (1 - MINI) * ease(c.fmT) : 1);
  /* dimensions et masse du moment, depuis celles du départ (fB) */
  function size(c) {
    const B = c.fB; if (!B) return; const k = c.fsz || 1; c.hl = B[0] * k; c.hw = B[1] * k; const m = k > 1 ? 1 + (k - 1) * 5 : Math.max(0.3, 1 - (1 - k) * 1.5); c.mass = B[2] * m; c.inertia = B[3] * m * (k > 1 ? 1 : k);
  }
  const TEMPS = ['fol', 'fmz', 'fmg', 'frk', 'fnk', 'fbz', 'fsl', 'fsw'];          // durées (s) posées par les objets de 15zzzi3
  function clear(c) {
    c.fun = 0; c.fdir = c.fch = c.fbT = c.fyw = c.fvs = 0; c.fit = ''; c.fitT = 0; c.fpw = c.fpT = 0; c.fsh = c.fgT = c.fmT = c.fgh = c.fsT = c.fqT = c.fim = 0; c.fsD = 1;
    c.fpg = c.fpu = c.fxt = c.fxs = 0; c.fh = c.fhv = c.frp = c.ftk = c.ftu = c.ftn = c.ftb = 0; c.fsz = 1; for (const k of TEMPS) c[k] = 0; c.fic = c.fpc = 0; c.ftg = -1; c.fkv = c.fka = c.fkg = c.fkc = 1; c.fpk = 0; c.fvh = 0; c.fkind = ''; c.fB = null;
    if (c.group && c.fsc && c.fsc !== 1) c.group.scale.setScalar(1); c.fsc = 1;
  }
  /* départ (Game.qmStart, Game.startRace en ligne) */
  const run = { drifts: 0, pads: 0, items: 0, hits: 0, hurt: 0, tricks: 0, powers: 0, perfect: 0, chain: 0 };
  function start(G) {
    for (const k in run) run[k] = 0; if (!active()) return; wipe(G);
    for (const c of G.cars) {
      if (c.absent) continue; c.fun = 1; c.fkind = (DISCIPLINES.find((d) => d.body === c.kind) || G.curDisc || DISCIPLINES[0]).id;
      if (party()) c.wb = ENV.wb;
      const k = baseSize(c); const km = party() ? 1 : KartFun.build(c); c.fB = [c.hl * k, c.hw * k, c.mass * km, c.inertia * km, c.wb]; c.fbs = k; size(c);
    }
    build(G);
  }

  /* ---------- effets sur la conduite (carPerf) ---------- */
  function perf(c, o) {
    const V = FUN_SPEEDS[C.spd].k; c.kBal = 0; c.kScrub = 0.8; o.grip *= (c.fdir ? 1.38 : 1.06) * V * V * c.fkg; o.vMax *= V * c.fkv; o.accel *= V * c.fka; o.brake *= V;          // en dérapage, la voiture tourne plus court
    if (c.fbT > 0) { o.vMax *= 1.24; o.accel *= 1.9; }
    if (c.fgT > 0) { o.vMax *= 1.06; o.accel *= 1.1; } else if (c.fmT > 0) { o.vMax *= 0.82; o.accel *= 0.9; }
    if (c.fsT > 0) { o.accel *= 0.12; o.vMax *= 0.6; } else if (c.fqT > 0) o.vMax *= 0.75;
    if (c.frk > 0) { o.vMax *= 1.18; o.accel *= 1.5; o.grip *= 2.2; }
    if (c.fmz > 0) o.vMax *= 0.8; if (c.fsl > 0) { o.vMax *= 0.62; o.accel *= 0.7; } if (c.fol > 0) { o.grip *= 0.42; o.accel *= 0.5; } if (c.fnk > 0 && c.ai) o.vMax *= 0.93; if (c.fbz > 0) { o.vMax *= 0.3; o.accel *= 0.1; }
    if (c.fh > 0.35 && !(c.frk > 0)) { o.accel *= 0.35; o.brake *= 0.35; o.grip *= 0.75; }          // en l'air, on dirige encore un peu
  }

  /* ---------- le tracé : boîtes, tremplins (les tapis et les raccourcis : KartFun.layout) ---------- */
  let key = '', L = { boxes: [], ramps: [] };
  const RL = 6, RH = 1.05;          // longueur et hauteur d'un tremplin
  function layout() {
    const d = Track.def, k = d.id + '|' + Track.total; if (k === key) return L; key = k; L = { boxes: [], ramps: [] };
    const HW = Track.HW, pads = KartFun.layout().pads; let sg = 1;
    if (!d.jumps && !d.fou) {          // un circuit qui a déjà ses bosses garde les siennes ; en salle, des sauts courts
      const st = []; d.segs.forEach((g, i) => { if (g[0] === 'S' && g[1] >= (d.salle ? 30 : 70) && i) st.push([i, g[1]]); });
      st.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      for (const [i, len] of st.slice(0, d.salle ? 2 : clamp(Math.round(Track.total / 700), 1, 4))) {
        const s = Track.wrap(segS(d, i, 0) + len * 0.22), w = Math.max(3, HW * 0.75), pad = pads.find((p) => Math.abs(Track.wrapDelta(p.s, s)) < 14), side = pad ? -Math.sign(pad.lat) : sg; sg = -sg;
        if (Math.abs(Track.sSigned(s)) < (d.salle ? 25 : 60)) continue; L.ramps.push({ s, lat: side * (HW - w / 2 - 0.4), w, run: len * 0.78 - 12 });
      }
    }
    if (d.fou) for (const q of Fou.sauts) L.ramps.push(q);
    const n = d.id && Track.total < 1400 ? 4 : clamp(Math.round(Track.total / 380), 4, 12), us = n === 4 ? [0.16, 0.42, 0.68, 0.9] : Array.from({ length: n }, (_, i) => (i + 0.6) / n), m = HW < 5 ? 3 : HW < 8 ? 4 : 5;
    us.forEach((u, r) => {
      let s = Track.total * u; for (const p of L.ramps) { const e = Track.wrapDelta(s, p.s); if (e > -12 && e < 34 + (p.vol || 0)) s = Track.wrap(p.s - 18); }          // jamais juste après un tremplin : on volerait au-dessus
      if (d.fou) for (let k = 0; k < 40 && !Fou.libre(s, 5); k++) s = Track.wrap(s + 8);
      for (let j = 0; j < m; j++) L.boxes.push({ s, lat: (m === 3 ? [-0.52, 0, 0.52][j] : -0.64 + 1.28 * j / (m - 1)) * HW, c: (r + j) % 4 });
    });
    return L;
  }
  /* rampes dans le décor (Game.setTrack) */
  function decor(parent) {
    if (!active()) return; if (!Track.def.fou) fete(parent); if (!layout().ramps.length) return; const K = FunSol(), g = K.geo(), YEL = K.C(0xffd23f), DK = K.C(0x14181f), SIDE = K.C(0xc8452c);
    for (const r of L.ramps) {
      const a = r.lat - r.w / 2, b = r.lat + r.w / 2, N = 6, y = (u) => RH * Math.pow(u, 1.35) + 0.03;
      for (let i = 0; i < N; i++) { const u = i / N, v = (i + 1) / N, s0 = r.s + RL * u, s1 = r.s + RL * v; K.quad(g, K.pt(s0, a, y(u)), K.pt(s0, b, y(u)), K.pt(s1, b, y(v)), K.pt(s1, a, y(v)), i % 2 ? YEL : DK);
        for (const e of [a, b]) K.quad(g, K.pt(s0, e, 0), K.pt(s0, e, y(u)), K.pt(s1, e, y(v)), K.pt(s1, e, 0), SIDE); }
      K.quad(g, K.pt(r.s + RL, a, 0), K.pt(r.s + RL, b, 0), K.pt(r.s + RL, b, y(1)), K.pt(r.s + RL, a, y(1)), SIDE);
    }
    K.mesh(parent, g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  }

  /* un circuit normal se déguise : bords de toutes les couleurs, guirlandes de fanions et ballons au-dessus de la piste, pois au sol avant les boîtes */
  function fete(parent) {
    const K = FunSol(), T = Track.total, HW = Track.HW, g = K.geo(), h = K.geo(), COL = [0xff4d6d, 0xffd23f, 0x38d6ff, 0x7cfc6a, 0xff8c2e, 0xb06bff].map(K.C), DK = K.C(0x3a3f48), f = {}, o = {}, n = Math.round(T / 5), w = Math.min(0.55, HW * 0.1);
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const a = T * i / n, b = T * (i + 0.94) / n, Q = [K.pt(a, e * (HW - w), 0.03), K.pt(a, e * HW, 0.03), K.pt(b, e * HW, 0.03), K.pt(b, e * (HW - w), 0.03)]; if (e > 0) Q.reverse(); K.quad(g, ...Q, COL[(i + (e > 0 ? 3 : 0)) % 6]); }
    for (const b of L.boxes) for (let j = 1; j < 4; j++) { const s = b.s - 1.5 - j * 1.6, r = 0.42 - j * 0.07; K.quad(g, K.pt(s - r, b.lat, 0.035), K.pt(s, b.lat - r, 0.035), K.pt(s + r, b.lat, 0.035), K.pt(s, b.lat + r, 0.035), COL[(b.c + j) % 6]); }
    /* une guirlande seulement là où rien d'autre ne passe : autre morceau de piste, pont, stands, plafond bas */
    const S0 = Track.def.salle, top = S0 ? Math.min(6, (S0.h || 9) - 2.6) : 8.5, pas = S0 ? 45 : clamp(T / 14, 90, 260), m = Math.floor(T / pas), E = HW + (S0 ? 1.2 : 2.6);
    const seul = (s) => { Track.frame(s, f); for (const l of [-E - 1, E + 1]) { Track.project(f.x + f.lx * l, f.z + f.lz * l, o); if (Math.abs(Track.wrapDelta(o.s, s)) > 25) return false; } return !(Track.bridge && top > 4 && Math.abs(Track.elevAt(s)) > 1); };
    for (let k = 0; k < m; k++) {
      const s = Track.wrap(T * (k + 0.5) / m); if (Math.abs(Track.sSigned(s)) < 30 || !seul(s)) continue; const y = (u) => top - 1.5 * (1 - (2 * u - 1) ** 2), P = (u, d, q) => K.pt(s + (q || 0), -E + 2 * E * u, y(u) + d), N = Math.max(8, Math.round(E * 1.1));
      for (const e of [-E, E]) for (const [a, b] of [[-0.09, 0.09]]) { K.quad(h, K.pt(s, e + a, 0), K.pt(s, e + b, 0), K.pt(s, e + b, top + 0.2), K.pt(s, e + a, top + 0.2), DK); K.quad(h, K.pt(s + a, e, 0), K.pt(s + b, e, 0), K.pt(s + b, e, top + 0.2), K.pt(s + a, e, top + 0.2), DK); }
      for (let i = 0; i < N; i++) { const a = (i + 0.08) / N, b = (i + 0.92) / N, c = (a + b) / 2, q = COL[(i + k) % 6]; K.quad(h, P(i / N, 0.04), P((i + 1) / N, 0.04), P((i + 1) / N, -0.04), P(i / N, -0.04), DK); K.quad(h, P(a, 0), P(b, 0), P(c, -0.95), P(c, -0.95), q); }
      for (const e of [0, 1]) for (let j = 0; j < 3; j++) { const q = COL[(k + j * 2 + e) % 6], l = (e ? E : -E) + (j - 1) * 0.55, v = top + 0.9 + (j === 1 ? 0.6 : 0), r = 0.45, A = [K.pt(s, l - r, v), K.pt(s + r, l, v), K.pt(s, l + r, v), K.pt(s - r, l, v)], U = K.pt(s, l, v + r * 1.15), B = K.pt(s, l, v - r * 1.3); for (let i = 0; i < 4; i++) { K.quad(h, A[i], A[(i + 1) % 4], U, U, i & 1 ? q : q.map((x) => x * 0.8)); K.quad(h, A[i], A[(i + 1) % 4], B, B, q.map((x) => x * (i & 1 ? 0.65 : 0.5))); } }
    }
    K.mesh(parent, g, new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); K.mesh(parent, h, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  }

  /* ---------- objets posés sur la piste : des données (S), et des dessins qui les suivent ---------- */
  const S = { W: [], cd: [], seq: 0 };          // W : { k, id, s, lat, v, o (propriétaire), g (cible), t, gr } ; cd : attente de chaque boîte
  let grp = null, boxM = [], mesh = new Map(), halo = new Map();
  const alive = (c) => !c.absent && !c.gone && !c.out && !c.derbyOut && c.fun;
  const mine = (c) => !c.net;          // celles dont cet appareil décide
  function wipe(G) { api.swaps.length = 0; S.W.length = 0; S.cd.length = 0; S.seq = 0; if (grp) { G.scene.remove(grp); grp.traverse((o) => { if (o.material && o.userData.own) o.material.dispose(); }); } grp = null; boxM = []; mesh.clear(); halo.clear(); }
  let GEO = null;
  function geos() {
    if (GEO) return GEO; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(20,24,31,.9)'; x.font = '800 50px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 32, 36); x.lineWidth = 6; x.strokeStyle = 'rgba(20,24,31,.55)'; x.strokeRect(3, 3, 58, 58);
    const q = new THREE.CanvasTexture(cv), B = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o));
    return GEO = { q, box: new THREE.BoxGeometry(1, 1, 1), boxM: [0xffd23f, 0x38d6ff, 0xff5c8a, 0x7cfc00].map((c) => B(c, { map: q, transparent: true, opacity: 0.92 })),
      banana: new THREE.TorusGeometry(0.42, 0.15, 6, 12, Math.PI * 1.15), bananaM: new THREE.MeshLambertMaterial({ color: 0xffe135, emissive: 0x6a5a08 }), proj: new THREE.ConeGeometry(0.34, 1.15, 10).rotateX(Math.PI / 2), projM: new THREE.MeshLambertMaterial({ color: 0xff4040, emissive: 0x7a1010 }), ball: new THREE.SphereGeometry(1, 16, 12) };
  }
  const objets = () => (grp ? grp.children : []);
  const up = (s, lat, f) => { Track.frame(Track.wrap(s), f); return Track.heightAt(f.bank, lat) + (Track.hasRelief || Track.bridge ? Track.elevAt(Track.wrap(s)) : 0); };
  const _f = {};
  function build(G) {
    const E = geos(); grp = new THREE.Group(); G.scene.add(grp);
    for (const b of layout().boxes) { const m = new THREE.Mesh(E.box, E.boxM[b.c]), y = up(b.s, b.lat, _f); m.position.set(_f.x + _f.lx * b.lat, y + 1.05, _f.z + _f.lz * b.lat); m.rotation.y = _f.th; m.userData.y = y + 1.05; grp.add(m); boxM.push(m); S.cd.push(0); }
  }
  function draw(G, dt) {
    if (!grp) return; const E = geos(), bs = layout().boxes;
    for (let i = 0; i < boxM.length; i++) { const m = boxM[i]; m.visible = !(S.cd[i] > 0); if (m.visible) { m.rotation.y += dt * 2.4; m.position.y = m.userData.y + Math.sin(G.time * 3 + bs[i].s) * 0.16; } }
    const seen = new Set();
    for (const w of S.W) {
      const H = FUN_THINGS[w.k]; let m = mesh.get(w.id); if (!m) { m = H.make ? H.make(api, w, E) : new THREE.Mesh(E[w.k], E[w.k + 'M']); mesh.set(w.id, m); grp.add(m); } seen.add(w.id);
      const y = up(w.s, w.lat, _f); m.position.set(_f.x + _f.lx * w.lat, y + H.y, _f.z + _f.lz * w.lat); H.pose(m, w, _f, dt, y);
    }
    for (const c of G.cars) {          // objet tenu derrière soi : on voit qui est protégé
      const I = !c.gone && c.fun && c.fsz < 1.4 && FUN_ITEMS[c.fit], k = I && I.def && FUN_THINGS[I.held || c.fit] ? I.held || c.fit : '', id = 'h' + c.idx; let m = mesh.get(id); if (m && m.userData.k !== k) { grp.remove(m); mesh.delete(id); m = null; } if (!k) continue;
      if (!m) { const H = FUN_THINGS[k]; m = H.make ? H.make(api, { k, o: c.idx }, E) : new THREE.Mesh(E[k], E[k + 'M']); m.userData.k = k; m.scale.multiplyScalar(k === 'wall' ? 0.3 : 0.5); mesh.set(id, m); grp.add(m); }
      const d = c.hl + 0.75; seen.add(id); m.position.set(c.x - Math.sin(c.th) * d, c.y + 0.45, c.z - Math.cos(c.th) * d); m.rotation.y = c.th;
    }
    for (const [id, m] of mesh) if (!seen.has(id)) { grp.remove(m); mesh.delete(id); }
    for (const c of G.cars) {          // bulle : bouclier bleu, fantôme blanc, intouchable après un choc
      const on = !c.gone && c.fun && (c.fsh > 0 || c.fgh > 0), q = halo.get(c.idx); if (!on) { if (q) q.visible = false; continue; }
      let m = q; if (!m) { m = new THREE.Mesh(E.ball, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.26, depthWrite: false })); m.userData.own = 1; halo.set(c.idx, m); grp.add(m); }
      const left = c.fsh > 0 ? c.fsh : c.fgh, r = Math.max(c.hl, c.hw) * 1.25; m.visible = left > 1.5 || Math.floor(left * 8) % 2 === 0; m.material.color.setHex(c.fsh > 0 ? 0x38d6ff : 0xffffff); m.position.set(c.x, c.y + r * 0.45, c.z); m.scale.set(r, r * 0.9, r);
    }
  }

  /* ---------- outils des objets et des pouvoirs ---------- */
  const gap = (a, b) => Track.wrapDelta(a.pj.s, b.pj.s);          // a devant b : positif
  const near = (c, lo, hi) => Game.cars.some((o) => { if (o === c || !alive(o) || o.finished) return false; const d = gap(o, c) * dirOf(c); return d > lo && d < hi && Math.abs(o.pj.lat - c.pj.lat) < 9; });
  const ahead = (o, c) => (o.rank || 99) < (c.rank || 99);
  const aimed = (c) => S.W.some((w) => w.k === 'proj' && w.g === c.idx && Math.abs(Track.wrapDelta(c.pj.s, w.s)) < 45);          // une fusée arrive sur lui
  const dirOf = (c) => (Math.cos(c.th - Track.frame(c.pj.s, _f).th) >= 0 ? 1 : -1);          // dans une arène, on roule dans les deux sens
  const boost = (c, t) => { if (t > c.fbT) c.fbT = t; };
  const hop = (c, v) => { if (c.fh <= 0) { c.fh = 0.01; c.fhv = v * (C.grav ? 0.8 : 1); c.ftk = c.ftu = c.ftn = 0; c.ftb = 1; } };
  const fill = (c, x) => { c.fpw = Math.min(1, c.fpw + x * ((c.rank || 1) > 4 ? 1.35 : 1)); };
  /* pose une chose sur la piste, à ds mètres devant (ou derrière) la voiture */
  function put(c, k, id, ds, o) { const d = dirOf(c), w = Object.assign({ k, id, s: Track.wrap(c.pj.s + d * ds), lat: c.pj.lat, v: 0, o: c.idx, g: -1, t: 40, gr: 1.5 }, o); S.W.push(w); return w; }
  const drop = (c, id, k, t) => put(c, k || 'banana', id, -(c.hl + 1.6), { t: t || 40 });
  /* la voiture la plus proche devant, à moins de max mètres (rang dans Game.cars, ou -1) */
  function target(c, max, ok) { const d = dirOf(c); let g = -1, bd = max; for (const o of Game.cars) { if (o === c || !alive(o) || o.finished || o.fgh > 0 || (ok && !ok(o))) continue; const x = gap(o, c) * d; if (x > 2 && x < bd) { bd = x; g = o.idx; } } return g; }
  function shoot(c, id, tout) {          // tout : un tir droit devant, sans cible
    const d = dirOf(c), g = tout ? -1 : c.ftg; put(c, 'proj', id, c.hl + 0.8, { v: d * clamp(Math.abs(c.vf) + 16, 34, 92), g, t: tout ? 3 : 6, gr: 0.4 });
    if (g === Game.player.idx && c !== Game.player) Game.toast(T('Un missile arrive derrière toi !'), 1500);
  }
  /* un effet sur toutes les voitures qui remplissent la condition ; chacun ne touche que les siennes */
  function all(c, test, how) { for (const o of Game.cars) if (o !== c && mine(o) && alive(o) && !o.finished && test(o)) hurt(o, how, c); }
  /* une voiture est touchée : ce qui la protège, puis l'effet. Rend vrai si l'objet a fait son travail */
  function hurt(c, how, by) {
    const p = c === Game.player, H = FUN_HURT[how]; if (!alive(c) || c.fim > 0 && !H.soft || c.fgh > 0 || c.frk > 0 || (c.fh > 1.3 && !H.soft)) return false;
    const block = (txt) => { c.fim = Math.max(c.fim, 0.8); if (p) { Game.toast(T(txt), 1600); Sound.beep(700, 0.12, 0.2); } tell({ k: 'h', c, how: 'block' }); return false; };
    if (c.fgT > 0 && !H.big) { if (p) Game.toast(T('Géant : même pas mal !'), 1200); return false; }
    if (c.fsh > 0) { c.fsh = 0; return block('Bouclier : objet bloqué !'); }
    const k = H.soft ? -1 : S.W.findIndex((w) => w.k === 'clone' && w.o === c.idx); if (k >= 0) { tell({ k: 'x', c, id: S.W[k].id }); S.W.splice(k, 1); return block('Ton clone a pris le coup !'); }
    if (c.fit && FUN_ITEMS[c.fit].def && H.def) { c.fic--; if (!(c.fic > 0)) c.fit = ''; return block('Ton objet t\'a protégé !'); }
    wound(c, how); if (p) { run.hurt++; Game.toast(T(H.why), 1600); if (Game.rumble) Game.rumble('hit', H.soft ? 0.3 : 0.7, 220); } else if (by === Game.player && p !== by) { run.hits++; if (Game.detail) Game.detail(T('Touché : {n} !', { n: c.tag || c.name }), 1400); }
    tell({ k: 'h', c, how }); if (api.onHurt && !H.soft) api.onHurt(c, how, by); return true;
  }
  function wound(c, how) {
    const V = FUN_SPEEDS[C.spd].spin, H = FUN_HURT[how]; if (!H.soft) { c.fdir = c.fvs = c.fch = 0; c.fbT = 0; c.fpc = 0; } H.wound(c, V, api);
  }
  /* contact entre deux voitures (collideCars) : le géant écrase, et tout le monde écrase un minuscule */
  function touch(a, b) {
    for (const [x, y] of [[a, b], [b, a]]) if (x.frk > 0 && mine(y)) hurt(y, 'wave', x);
    const k = (x, y) => { if (mine(y) && !(y.fgT > 0) && ((x.fgT > 0 && x.fsz > 1.3) || (y.fmT > 0 && !(x.fmT > 0) && y.fsz < 0.75)) && Math.abs(x.vf) > 5) hurt(y, 'squash', x); }; k(a, b); k(b, a);
    if (api.onTouch) api.onTouch(a, b);
  }
  /* elles ne se touchent pas : l'une est en l'air, ou l'une est fantôme */
  const apart = (a, b) => a.fgh > 0 || b.fgh > 0 || Math.abs((a.fh || 0) - (b.fh || 0)) > 1.1;

  /* ---------- événements : ici, et chez les autres joueurs ---------- */
  const tell = (e) => { if (Game.netRun && typeof NetRace !== 'undefined' && NetRace.fx) NetRace.fx(e); };
  const newId = (c) => (Game.netRun && NetRace.glob ? NetRace.glob(c.idx) : c.idx) * 4096 + (S.seq = (S.seq + 1) % 4096);
  function useItem(c) {
    const it = c.fit; if (!it || !alive(c) || c.finished || c.fsT > 0 || c.fqT > 0 || c.frk > 0) return false; const I = FUN_ITEMS[it], id = newId(c); if (--c.fic > 0) c.fitT = 0.5; else c.fit = ''; c.ftg = I.aim ? I.aim(api, c) : -1;
    tell({ k: 'u', c, it, id, to: c.ftg < 0 ? -1 : Game.netRun && NetRace.glob ? NetRace.glob(c.ftg) : c.ftg }); I.use(api, c, id); if (c === Game.player) { run.items++; Sound.beep(880, 0.1, 0.18); } return true;
  }
  const powerOf = (c) => FUN_POWER_OF[c.fkind] || 'elan';
  function usePower(c) {
    if (c.fpw < 1 || !alive(c) || c.finished || c.fsT > 0) return false; c.fpw = 0; c.fpT = 0; const k = powerOf(c); FUN_POWERS[k].use(api, c, 0); burst(c, FUN_POWERS[k].col); tell({ k: 'p', c, it: k });
    if (c === Game.player) { run.powers++; Game.toast(T(FUN_POWERS[k].n) + ' !', 1400); Sound.beep(440, 0.1, 0.2); Sound.beep(880, 0.25, 0.2); } return true;
  }
  /* reçu d'un autre joueur (déjà vérifié par NetRace) : on rejoue la même chose sur sa voiture */
  function hear(e) {
    const c = e.c; if (!c || !active()) return;
    if (e.k === 'u' && FUN_ITEMS[e.it]) { const t = e.to >= 0 ? NetRace.loc(e.to) : -1; c.ftg = Number.isInteger(t) && Game.cars[t] ? t : -1; FUN_ITEMS[e.it].use(api, c, e.id); } else if (e.k === 'p' && FUN_POWERS[e.it]) { FUN_POWERS[e.it].use(api, c, 0); burst(c, FUN_POWERS[e.it].col); }
    else if (e.k === 'b') { if (S.cd[e.i] != null) S.cd[e.i] = 7; fill(c, 0.08); } else if (e.k === 'x') { const i = S.W.findIndex((w) => w.id === e.id); if (i >= 0) S.W.splice(i, 1); }
    else if (e.k === 'h') { if (e.how !== 'block') { wound(c, e.how); if (api.onHurt && !FUN_HURT[e.how].soft) api.onHurt(c, e.how, null); } }
  }
  /* rayon de l'aimant (image seulement) */
  function beam(a, b) { for (let i = 0; i < 2; i++) { const u = ((Game.time * 3 + i * 0.5) % 1); FX.smoke(b.x + (a.x - b.x) * u, b.y + 0.6, b.z + (a.z - b.z) * u, a.vx, 0, a.vz, 0.16, 0.25, i ? 1 : 0.3, 0.3, i ? 0.4 : 1, 0.9, 0); } }
  function burst(c, hex) { const q = rgb(parseInt(hex.slice(1), 16)); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * Math.PI; FX.smoke(c.x, c.y + 0.5, c.z, c.vx * 0.5 + Math.cos(a) * 9, 1, c.vz * 0.5 + Math.sin(a) * 9, 0.4, 0.45, q[0], q[1], q[2], 0.8, 1.5); } }

  function roll(c) {
    const n = Math.max(1, Game.fieldN || Game.cars.length), q = clamp(((c.rank || 1) - 1) / Math.max(1, n - 1), 0, 1), r = hash2(c.idx * 13 + c.fpk * 7, (c.lapNo || 1) * 31 + (Game.seed % 97)), ks = Object.keys(FUN_ITEMS).filter((k) => !(C.jeu && FUN_ITEMS[k].road));
    const w = ks.map((k) => { const x = FUN_ITEMS[k].w; return q < 0.5 ? x[0] + (x[1] - x[0]) * q * 2 : x[1] + (x[2] - x[1]) * (q - 0.5) * 2; }); let t = r * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ks.length; i++) { t -= w[i]; if (t < 0) return ks[i]; } return 'boost';
  }

  /* ---------- un pas, juste après les commandes (Game.simStep) ---------- */
  const down = (c, k, dt) => { if (c[k] > 0) c[k] = Math.max(0, c[k] - dt); };
  function step(G, dt) {
    const R = G.race, p = G.player, go = R.state === 'green', F = KartFun.layout(), B = layout();
    KartFun.pulse(G.time); for (let i = 0; i < S.cd.length; i++) if (S.cd[i] > 0) S.cd[i] -= dt;
    for (const c of G.cars) {
      if (c.gone || c.absent || !c.fun) continue;
      for (const k of ['fbT', 'fsh', 'fgT', 'fmT', 'fgh', 'fsT', 'fqT', 'fim', ...TEMPS]) down(c, k, dt);
      const free = go && !c.out && !c.finished;
      if (c.net) far(c, dt); else if (!free) { c.fdir = c.fvs = 0; c.fch = 0; } else {
        for (const q of F.pads) if (c.fbT < 0.4 && c.fh < 0.5 && Math.abs(c.pj.lat - q.lat) < 1.5 && Math.abs(Track.wrapDelta(c.pj.s, q.s)) < 2.2 && c.vf > 3) { boost(c, FUN.pad * (q.cut ? 1.4 : 1)); fill(c, 0.07); if (c === p) { run.pads++; Sound.beep(520, 0.08, 0.2); Sound.beep(780, 0.16, 0.16); } }
        if (!c.fit && !(c.fh > 1.6)) for (let i = 0; i < B.boxes.length; i++) { const b = B.boxes[i]; if (S.cd[i] > 0 || Math.abs(Track.wrapDelta(c.pj.s, b.s)) > 2.3 || Math.abs(c.pj.lat - b.lat) > 1.2 + c.hw) continue; take(G, c, i); break; }
        fill(c, dt / 75); const human = c === p && !c.ai; if (human) player(G, c, dt); else rival(c, dt);
        if (!human) brain(c, dt); if (c.fsT > 0) { c.thr = 0; c.steer *= 0.25; c.fdir = c.fvs = 0; const k = Math.exp(-1.5 * dt); c.vx *= k; c.vz *= k; c.w *= k; }
        effects(c, dt); if (c.fmg > 0 && Game.cars[c.ftg]) beam(c, Game.cars[c.ftg]);
        ramps(c, B); tricks(c, dt, human); Fou.voiture(G, c, dt);
      }
      air(c, dt); { const k = sizeOf(c); if (k !== c.fsz) { c.fsz = k; size(c); } }
      const yw = c.fvs * 0.42; c.fyw += (yw - c.fyw) * (1 - Math.exp(-dt * (yw ? 9 : 7)));
      if (c.fbT > 0 || (c.fvs && KartFun.level(c.fch))) sparks(c, dt);
    }
    if (api.swaps.length) api.swapStep(); world(G, dt); draw(G, dt); if (api.onStep) api.onStep(G, dt);
  }
  /* ce que les objets font à la conduite, pas à pas */
  function effects(c, dt) {
    if (c.frk > 0) {          // fusée : elle se conduit toute seule, un mètre au-dessus de la route
      const v = Math.max(8, c.vf), d = dirOf(c), f = Track.frame(Track.wrap(c.pj.s + d * (5 + 0.42 * v)), _f); let e = Math.atan2(f.x - c.x, f.z - c.z) - c.th; while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI;
      c.steer = clamp(e * 2.6, -1, 1); c.thr = 1; c.brk = 0; c.fdir = c.fvs = c.fch = 0; if (c.frk < 0.1) c.fim = Math.max(c.fim, 1);
    }
    if (c.fbz > 0) { const k = Math.exp(-3.2 * dt); c.vx *= k; c.vz *= k; c.thr = 0; c.fdir = c.fvs = 0; }
    if (c.ai && S.W.length && c.fh <= 0) {          // un adversaire évite ce qui traîne devant lui, d'autant mieux qu'il est fort
      const d = dirOf(c); for (const w of S.W) { if (w.v || w.o === c.idx || !FUN_THINGS[w.k].how) continue; const e = Track.wrapDelta(w.s, c.pj.s) * d, l = w.lat - c.pj.lat; if (e < 3 || e > 20 || Math.abs(l) > 2 || hash2(c.idx * 7 + Math.round(w.id), 5) > 0.25 + 0.6 * c.ai.skill) continue; c.steer = clamp(c.steer + (l > 0 || (l === 0 && c.pj.lat > 0) ? -0.3 : 0.3) * d, -1, 1); break; }
    }
    if (c.fnk > 0 && c.ai) c.steer = clamp(c.steer + 0.1 * Math.sin(Game.time * 3.1 + c.idx), -1, 1);
  }
  function take(G, c, i) {
    S.cd[i] = 7; c.fpk++; c.fit = roll(c); c.fic = FUN_ITEMS[c.fit].count || 1; c.fitT = 0.8 + hash2(c.idx, c.fpk * 17) * 2.4; fill(c, 0.08); tell({ k: 'b', c, i });
    if (c === G.player) { Sound.beep(990, 0.1, 0.18); const I = FUN_ITEMS[c.fit], M = KartFun.meta(), b = 1 << Object.keys(FUN_ITEMS).indexOf(c.fit); if (!(M.vu & b)) { M.vu |= b; G.toast(T(I.n) + ' : ' + T(I.d) + (M.n < 3 && c.fpk < 3 ? ' (' + T('touche {k}', { k: keyOf('boost') }) + ')' : ''), 3000); } }          // un objet jamais vu s'explique une fois
  }
  const keyOf = (a) => (Input.state.touch ? T('le bouton rond') : Input.state.pad ? (a === 'boost' ? 'X' : T('le stick gauche')) : Input.keyLabel(a));
  function brain(c, dt) {          // un adversaire : quand utiliser son objet et son pouvoir
    if (c.fit) { c.fitT -= dt; if (c.fitT <= 0 && FUN_ITEMS[c.fit].ai(api, c)) useItem(c); }
    if (c.fpw >= 1) { if (!c.fpT) c.fpT = 1 + 5 * hash2(c.idx + 3, c.lapNo * 7 + c.fpk); c.fpT -= dt; if (c.fpT <= 0 && FUN_POWERS[powerOf(c)].ai(api, c)) usePower(c); }
  }
  /* fusées et bananes : en mètres de piste, elles suivent la route toutes seules */
  function world(G, dt) {
    for (const w of S.W.slice().reverse()) {          // une copie : un effet peut en retirer d'autres
      const H = FUN_THINGS[w.k]; if (!H || !S.W.includes(w)) continue; w.t -= dt; w.gr -= dt; let dead = w.t <= 0; if (!dead && H.step && H.step(api, w, G, dt)) dead = true;
      if (!dead && H.how && (!H.hot || H.hot(w))) for (const o of G.cars) {
        if (!alive(o) || o.finished || !mine(o) || (o.idx === w.o && (H.safe || w.gr > 0)) || o.fgh > 0) continue;
        if (Math.abs(Track.wrapDelta(o.pj.s, w.s)) > o.hl + H.rs || Math.abs(o.pj.lat - w.lat) > o.hw + H.rl || o.fh > (H.high || 0.9)) continue;
        hurt(o, H.how, G.cars[w.o]); if (H.keep) continue; dead = true; tell({ k: 'x', c: o, id: w.id }); break;
      }
      if (dead) { const j = S.W.indexOf(w); if (j >= 0) S.W.splice(j, 1); }
    }
  }

  /* ---------- dérapage ---------- */
  function player(G, c, dt) {
    const b = Input.state.brake > 0.35, st = c.steer, hit = c.touchT > 0.3 && c.impact > 5;
    if (!c.fdir) { if (b && c.fh < 0.35 && !(c.fsT > 0) && Math.abs(st) > 0.22 && c.vf > 8 && c.surface < 2) { c.fdir = Math.sign(st); c.fch = 0; if (c.fh <= 0) { c.fh = 0.01; c.fhv = 2.2; } } }          // le frein seul freine ; avec le volant, un petit saut et il fait déraper
    if (!c.fdir) { c.fvs = 0; return; }
    if (hit || c.vf < 6 || c.surface >= 2) { c.fdir = c.fvs = 0; c.fch = 0; c.fpc = 0; return; }
    if (!b) {          // relâché : le turbo du palier atteint ; juste après un palier (zone dorée), il est parfait et la série monte
      const l = KartFun.level(c.fch), pf = KartFun.perfect(c.fch); if (l) {
        c.fpc = pf ? Math.min(3, c.fpc + 1) : 0; boost(c, FUN.turbo[l - 1] * (pf ? 1.35 + 0.15 * c.fpc : 1)); fill(c, 0.09 * l + (pf ? 0.05 : 0)); run.drifts++; Sound.beep(440 + 160 * l, 0.1, 0.22); Sound.beep(660 + 240 * l, 0.2, 0.18);
        if (pf) { run.perfect++; run.chain = Math.max(run.chain, c.fpc); Sound.beep(1320 + 120 * c.fpc, 0.25, 0.2); }
      } else c.fpc = 0;
      c.fdir = c.fvs = 0; c.fch = 0; return;
    }
    const was = KartFun.level(c.fch), k = st * c.fdir; c.fch = Math.min(FUN.max, c.fch + dt * c.fkc * clamp(0.7 + 0.5 * k, 0.45, 1.2)); const l = KartFun.level(c.fch);
    if (l > was) Sound.beep(380 + 170 * l, 0.07, 0.14);
    c.fvs = c.fdir; c.brk = 0; c.steer = c.fdir * clamp(0.55 + 0.55 * k, 0.12, 1);          // volant avec le dérapage : plus serré ; contre : plus large
  }
  /* adversaires : ils dérapent dans les vrais virages, et les meilleurs ont plus souvent le turbo à la sortie */
  function rival(c, dt) {
    const turn = Math.abs(c.w * c.vf) > 13 && c.vf > 8 ? Math.sign(c.w) : 0;
    if (turn && (!c.fvs || c.fvs === turn) && !(c.frk > 0)) { c.fvs = turn; c.fch = Math.min(1.7, c.fch + dt * c.fkc); return; }
    if (c.fvs) { const l = KartFun.level(c.fch), sk = c.ai ? c.ai.skill : 0.5; if (l && hash2(c.idx + 1, Math.floor(c.pj.s / 7) + 31 * c.lapNo) < 0.25 + 0.6 * sk) { boost(c, FUN.turbo[l - 1] * 0.75); fill(c, 0.06 * l); } }
    c.fvs = 0; c.fch = 0;
  }
  /* voiture d'un autre joueur, en ligne : tout arrive avec sa position (NetCodec) */
  function far(c, dt) {
    const n = c._nsOk && c._ns ? c._ns : null, f = n ? n.f | 0 : 0, e = n ? n.fx | 0 : 0; c.fvs = f & NetCodec.F_LEFT ? 1 : f & NetCodec.F_RIGHT ? -1 : 0; if (f & NetCodec.F_TURBO) c.fbT = Math.max(c.fbT, 0.2);
    c.fch = c.fvs ? Math.min(FUN.max, c.fch + dt) : 0; c.fit = n && n.it ? Object.keys(FUN_ITEMS)[n.it - 1] || '' : '';
    c.fsh = e & 1 ? Math.max(c.fsh, 0.3) : 0; c.fgT = e & 2 ? Math.max(c.fgT, 0.5) : 0; c.fmT = e & 4 ? Math.max(c.fmT, 0.5) : 0; c.fgh = e & 16 ? Math.max(c.fgh, 0.3) : 0; if (e & 32) c.fqT = Math.max(c.fqT, 0.2);
    const h = n ? n.fh || 0 : 0; c.fh += (h - c.fh) * (1 - Math.exp(-dt * 18)); if (c.fh < 0.02) c.fh = 0; c.fhv = 0;
    if (e & 64) { c.ftk = 1; c.ftu = Math.min(1, c.ftu + dt / 0.62); } else c.ftk = c.ftu = 0;
  }
  /* ce que les autres doivent voir de ma voiture (NetCodec) */
  const bits = (c) => (c.fsh > 0 ? 1 : 0) | (c.fgT > 0 ? 2 : 0) | (c.fmT > 0 ? 4 : 0) | (c.fsT > 0 ? 8 : 0) | (c.fgh > 0 ? 16 : 0) | (c.fqT > 0 ? 32 : 0) | (c.ftk ? 64 : 0);

  /* ---------- sauts et figures ---------- */
  const grav = () => (C.grav || Fou.lune() ? 4 : 10.5);
  function ramps(c, B) {
    for (const r of B.ramps) {
      const u = Track.wrapDelta(c.pj.s, r.s) / RL; if (u < -0.5 || u > 4 || c.vf < 6) continue;
      if (u >= 0 && u <= 1 && Math.abs(c.pj.lat - r.lat) < r.w / 2 + 0.3 && c.fhv <= 0 && c.fh <= RH * Math.pow(u, 1.35) + 0.3) { c.frp = 1; c.fh = Math.max(c.fh, RH * Math.pow(u, 1.35)); c.fhv = 0; return; }
      if (c.frp && u > 1) { c.frp = 0; const g = grav(), v = clamp(2 + 0.13 * c.vf, 3.2, 7) * (C.grav ? 0.85 : 1); c.fh = Math.max(c.fh, RH * 0.9); c.fhv = r.vol ? clamp(g * (r.vol + 9) / Math.max(8, c.vf) / 2, 3, g > 6 ? 9.5 : 6.5) : Math.max(2.4, Math.min(v, g * Math.max(12, r.run) / Math.max(8, c.vf) / 2));          // vol : un grand saut porte juste assez loin
        c.ftk = c.ftu = c.ftn = 0; c.ftb = 1; if (c === Game.player) Sound.beep(330, 0.12, 0.16); return; }
    }
    if (c.frp) c.frp = 0;          // sorti par le côté
  }
  function air(c, dt) {
    if (!c.net && c.frk > 0) { c.fh += (0.95 - c.fh) * (1 - Math.exp(-dt * 6)); c.fhv = 0; return; }
    if (c.net || c.frp || (c.fh <= 0 && c.fhv <= 0)) return;
    c.fhv -= grav() * dt; c.fh += c.fhv * dt; if (c.fh > 0) return;
    c.fh = 0; c.fhv = 0; const bad = c.ftk && c.ftu < 0.86, n = c.ftn + (c.ftk && !bad ? 1 : 0), p = c === Game.player; c.ftk = c.ftu = c.ftn = 0;
    if (bad) { c.vx *= 0.78; c.vz *= 0.78; if (p) { Game.toast(T('Réception ratée !'), 1300); if (Game.rumble) Game.rumble('hit', 0.5, 160); } }
    else if (n) { boost(c, [0.7, 1.15, 1.7][Math.min(3, n) - 1]); fill(c, 0.13 * n); if (p) { run.tricks += n; Game.toast(n > 1 ? T('{n} figures : gros turbo !', { n }) : T('Figure réussie : turbo !'), 1300); Sound.beep(660, 0.1, 0.2); Sound.beep(990, 0.18, 0.18); } }
  }
  const TRICK = 0.58;          // secondes pour un tour
  function tricks(c, dt, human) {
    if (c.ftk) { c.ftu += dt / TRICK; if (c.ftu >= 1) { c.ftn++; c.ftk = c.ftu = 0; } }
    if (c.fh < 0.5 || c.frp || c.frk > 0) { if (human && !(Input.state.brake > 0.35)) c.ftb = 0; return; }
    if (human) { const b = Input.state.brake > 0.35; if (b && !c.ftb && !c.ftk) { c.ftk = Math.abs(c.steer) > 0.3 ? 2 * Math.sign(c.steer) : 1; c.ftu = 0; if (c.ftn < 9) Sound.beep(520 + 90 * c.ftn, 0.07, 0.14); } c.ftb = b ? 1 : 0; c.brk = 0; return; }
    if (!c.ftk) { const left = (c.fhv + Math.sqrt(Math.max(0, c.fhv * c.fhv + 2 * grav() * c.fh))) / grav(), sk = c.ai ? c.ai.skill : 0.5, r = hash2(c.idx + 5, Math.floor(c.pj.s / 9) + 17 * c.lapNo); if (left > TRICK * (r < 0.12 * (1 - sk) ? 0.6 : 1.08) && r < 0.35 + 0.6 * sk) { c.ftk = r < 0.3 ? 1 : r < 0.6 ? 2 : -2; c.ftu = 0; } }
  }

  /* ---------- l'image d'une voiture : hauteur, figure, toupie, taille (syncCar) ---------- */
  function pose(c) {
    if (c.fxt > 0) { const d = Fou.chute(c); c.y -= d; c.group.position.y -= d; c.group.rotation.x += d * 0.04; }          // tombée dans le vide
    const g = c.group, rp = c.ovRoll != null, k = (c.fbs || 1) * (c.fsz || 1);
    c.pivot.rotation.y = rp ? 0 : c.fyw;
    const sq = rp || !(c.fqT > 0) ? 1 : 1 - 0.68 * Math.min(1, c.fqT * 4); if (c.fsc !== k * (1 + sq)) { g.scale.set(k * (sq < 1 ? 1.12 : 1), k * sq, k * (sq < 1 ? 1.12 : 1)); c.fsc = k * (1 + sq); }
    if (rp) return;
    const a = flipOf(c), h = c.fvh = c.fh + (a ? 0.75 * k * (1 - Math.cos(a)) : 0); if (h > 0) { c.y += h; g.position.y += h; }          // l'ombre, elle, reste au sol
    if (a) g.rotation.x -= a; const y = (c.fsT > 0 ? 2 * Math.PI * Math.ceil(c.fsD * 1.6) * smooth01(1 - c.fsT / c.fsD) : 0) + (Math.abs(c.ftk) === 2 ? Math.sign(c.ftk) * 2 * Math.PI * smooth01(c.ftu) : 0); if (y) g.rotation.y += y;
    if (c.fhv && c.fh > 0.3 && !a) g.rotation.x -= clamp(c.fhv * 0.03, -0.16, 0.16);
  }
  const flipOf = (c) => (c.ftk === 1 ? 2 * Math.PI * smooth01(c.ftu) : 0);
  /* étincelles du palier aux roues arrière, flammes du turbo derrière la voiture (pour l'image seulement) */
  function sparks(c, dt) {
    const sn = Math.sin(c.th + c.fyw), cs = Math.cos(c.th + c.fyw), n = c === Game.player ? 2 : 1, L0 = c.hl, W0 = c.hw; if (Math.random() > dt * 60) return;
    const col = rgb(c.fbT > 0 ? 0xffb040 : FUN.col[KartFun.level(c.fch) - 1]), q = 0.75 + 0.25 * L0;
    for (let i = 0; i < n; i++) {
      const x = c.fbT > 0 ? 0.5 * W0 * (Math.random() - 0.5) : (Math.random() < 0.5 ? W0 : -W0) * 0.9, z = c.fbT > 0 ? -L0 - 0.1 : -0.66 * L0, a = c.x + x * cs + z * sn, b = c.z - x * sn + z * cs;
      if (c.fbT > 0) FX.smoke(a, c.y + 0.28 * q, b, c.vx * 0.72, 0.4, c.vz * 0.72, 0.22 * q, 0.22, col[0], col[1] * (0.6 + 0.5 * Math.random()), col[2], 0.85, 1);
      else FX.smoke(a, c.y + 0.1, b, c.vx * 0.55 + (Math.random() - 0.5) * 3, 1.6 + Math.random() * 2, c.vz * 0.55 + (Math.random() - 0.5) * 3, (0.07 + 0.05 * Math.random()) * q, 0.4, col[0], col[1], col[2], 1, 5);
    }
  }

  /* ---------- durée : combien de tours pour trois minutes ---------- */
  function lapTime(spd) {          // temps d'un tour estimé depuis le tracé et la conduite commune
    const V = FUN_SPEEDS[spd].k, N = Math.max(40, Math.round(Track.total / 12)), ds = Track.total / N, top = vTop() * V, g = ENV.grip * V * V, v = [];
    for (let i = 0; i < N; i++) { const k = Math.abs(Track.curvAt(i * ds)); v.push(Math.min(top, k > 1e-4 ? Math.sqrt(g / k) : top)); }
    for (let t = 0; t < 2; t++) { for (let i = 0; i < N; i++) { const a = v[(i + N - 1) % N]; v[i] = Math.min(v[i], Math.sqrt(a * a + 2 * 7 * V * ds)); } for (let i = N - 1; i >= 0; i--) { const a = v[(i + 1) % N]; v[i] = Math.min(v[i], Math.sqrt(a * a + 2 * 15 * V * ds)); } }
    return v.reduce((a, x) => a + ds / x, 0) * 1.06;
  }
  const laps = (q) => clamp(Math.round(FUN.sec / lapTime(conf(q).spd)), 1, 20);

  const tempo = (G) => [0.94, 1, 1.08][C.spd] * (G.race.state === 'green' && G.player.lapNo >= G.race.laps ? 1.12 : 1);          // musique : selon la vitesse choisie, et dernier tour

  const api = { party, active, disc, tempo, conf, san, arm, get C() { return C; }, fit, mixDisc, size, clear, start, run, perf, layout, decor, S, objets, step, pose, boost, hop, fill, drop, put, target, shoot, gap, dirOf, up, tell, all, mine, hurt, touch, apart, near, aimed, ahead, useItem, usePower, powerOf, hear, bits, laps, lapTime, alive, keyOf, flipOf, fbState: () => ({ S, sw: api.swaps }), fbSet() { draw(Game, 0); },          // flashback : les objets posés sont des données, rendues telles quelles
   
    swaps: [], onHurt: null, onTouch: null, onStep: null };          // crochets des jeux d'arène
  return api;
})();

Object.assign(Game, {
  /* ---------- menu et départ de la Course fun ---------- */
  partyField: (q) => (TRACKS[q.track].len && TRACKS[q.track].len < 420 ? 8 : 12),
  partyGo() {
    const q = this.qmCopy(); q.field = this.partyField(q); q.start = Math.ceil(q.field * 0.66); q.same = 1; q.dmg = 0; q.phys = 0; q.tm = 0;
    if (Fun.conf(q).jeu) { q.track = Arene.lieu(); delete q.ver; delete q.trace; delete q.surf; } this.qmRace({ id: 'party' }, q);
  },
  qFun(q, party) {
    const C = Fun.conf(q); let h = this.qSection(T('Vitesse'), this.qChips('fspd', FUN_SPEEDS.map((s, i) => [i, T(s.n)]), C.spd)); if (!party) return h;
    if (this.qTab === 'party') h = this.qSection(T('Jeu'), this.qChips('fjeu', [[0, T('Course')], [1, T('Ballons à crever')]], C.jeu) + (C.jeu ? '<div class="qnote">' + T('Arène : trois ballons chacun, deux minutes. L\'arène change à chaque partie.') + '</div>' : '')) + h;
    return h + this.qSection(T('Adversaires au volant de'), this.qChips('fmix', [[1, T('Toutes les voitures')], [0, T('La même que moi')]], C.mix)) + this.qSection(T('Gravité'), this.qChips('fgrav', [[0, T('Normale')], [1, T('Réduite : comme sur la Lune')]], C.grav));
  },
  partyNote(q) { const P = FUN_POWERS[FUN_POWER_OF[CAT[q.cat].disc] || 'elan']; return '<div class="qnote qmrule">' + T('Prends les boîtes, dérape, saute, et joue ton pouvoir quand il est prêt.') + '<br><b style="color:' + P.col + '">' + T('Son pouvoir : {n}', { n: T(P.n) }) + '</b><br>' + T(P.d) + '</div>'; },

  /* traits de vitesse au bord de l'écran : turbo, ou pleine vitesse (jamais avec les effets réduits) */
  fxLines() {
    const p = this.player, v = Fun.active() && p.fun && !this.profile.opt.motion && this.race.state === 'green' && !p.out ? (p.fbT > 0 ? 0.55 : 0.3 * clamp((p.vf / (Math.max(30, p.P.vMax) * FUN_SPEEDS[Fun.C.spd].k) - 0.8) * 5, 0, 1)) : 0, k = Math.round(v * 20);
    let el = $('fxSpd'); if (!el) { if (!k) return; el = document.createElement('div'); el.id = 'fxSpd'; document.body.appendChild(el); } if (el._k !== k) { el._k = k; el.style.opacity = k / 20; }
  },

  /* taches d'encre sur l'écran : elles coulent et s'effacent ; la route reste lisible au milieu */
  fxInk() {
    const p = this.player, v = Fun.active() && p.fun && !p.out && !p.finished ? Math.min(1, p.fnk / 2) : 0, k = Math.round(v * 20); let el = $('fxInk');
    if (!el) { if (!k) return; el = document.createElement('div'); el.id = 'fxInk'; el.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i>'; document.body.appendChild(el); } if (el._k !== k) { el._k = k; el.style.opacity = k / 20 * (this.profile.opt.motion ? 0.55 : 0.92); el.className = k ? 'on' : ''; }
  },

  /* ---------- à l'écran : l'objet et le pouvoir, deux boutons ronds ---------- */
  fxHud() {
    this.fxLines(); this.fxInk(); let el = $('fxHud'); const p = this.player, on = Fun.active() && p.fun && (this.race.state === 'green' || this.race.state === 'countdown') && !p.finished && !p.out;
    if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'fxHud'; el.innerHTML = '<div class="fxb" data-fx="it"><i></i><small></small></div><div class="fxb" data-fx="pw"><i></i><small></small></div>'; el.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('[data-fx]'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (b.dataset.fx === 'it') this.boost(); else Fun.usePower(this.player); }); document.body.appendChild(el); }
    const pw = Fun.powerOf(p), g = Math.round(p.fpw * 24), k = on ? p.fit + (p.fic > 1 ? '×' + p.fic : '') + '|' + g + '|' + pw + '|' + (p.fsh > 0 ? 1 : 0) : ''; if (el._k === k) return; const was = el._k; el._k = k; el.className = on ? 'on' : ''; if (!on) return;
    const [a, b] = el.children, I = FUN_ITEMS[p.fit], P = FUN_POWERS[pw], W = (was || '').split('|'), key = (x) => (Input.state.touch ? '' : Input.state.pad ? (x === 'boost' ? 'X' : 'L3') : Input.keyLabel(x));
    if (!was || W[0] !== k.split('|')[0]) { a.className = 'fxb' + (I ? ' full' : ''); a.style.setProperty('--fc', I ? I.col : '#8b94a3'); a.firstChild.innerHTML = I ? FUN_ART[p.fit] : FUN_ART.none; a.dataset.n = I ? T(I.n) + (p.fic > 1 ? ' ×' + p.fic : '') : ''; a.lastChild.textContent = I ? key('boost') : ''; }
    if (!was || W[2] !== pw) { b.style.setProperty('--fc', P.col); b.firstChild.innerHTML = FUN_ART[pw]; }
    b.style.setProperty('--g', g / 24 * 100 + '%'); b.className = 'fxb pw' + (p.fpw >= 1 ? ' full' : ''); b.lastChild.textContent = p.fpw >= 1 ? key('horn') : '';
  }
});
/* dessins des objets et des pouvoirs (faits pour le jeu, 24 × 24) */
const FUN_ART = (() => {
  const S = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">' + d + '</svg>';
  const star = '<path d="M12 2l2.6 6.2 6.7.5-5.1 4.4 1.6 6.5L12 16.1l-5.8 3.5 1.6-6.5L2.7 8.7l6.7-.5z"/>';
  return {
    none: S('<path d="M12 4a5 5 0 0 0-5 5h3a2 2 0 1 1 2.9 1.8c-1.5.8-2.4 1.8-2.4 3.7h3c0-.9.4-1.2 1.3-1.7A5 5 0 0 0 12 4zM10.4 16.5h3.2v3.2h-3.2z" opacity=".45"/>'),
    boost: S('<path d="M3 5l7 7-7 7h4l7-7-7-7zM11 5l7 7-7 7h4l7-7-7-7z"/>'), elan: S('<path d="M3 5l7 7-7 7h4l7-7-7-7zM11 5l7 7-7 7h4l7-7-7-7z"/>'),
    shield: S('<path d="M12 2l8 3v6c0 5.2-3.3 9-8 11-4.7-2-8-5.800-8-11V5z"/>'), blindage: S('<path d="M12 2l8 3v6c0 5.200-3.300 9-8 11-4.700-2-8-5.800-8-11V5z"/><path d="M12 6v12" stroke="#10141b" stroke-width="2"/>'),
    banana: S('<path d="M17.500 2.500l2 1-.4 2.400c1.700 6.500-2.300 13.600-9.600 14.800-2.600.4-4.800-.1-6.300-1.300l.5-1.600c6.800.1 11.300-4 12.500-11.700z"/>'),
    proj: S('<path d="M21 3c-5.500 0-9.700 2-12.500 6L4.500 9.500 2.500 13l4 .6 3.900 3.900.6 4 3.500-2 .5-4C19 12.700 21 8.500 21 3zM15 11a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM5 16l-2.500 5.500L8 19z"/>'),
    spring: S('<path d="M5 3h14v2.400H5zM5 18.600h14V21H5z"/><path d="M7 6.500l10 2.600-10 2.800 10 2.800-10 2.800" fill="none" stroke="currentColor" stroke-width="2"/>'), bond: S('<path d="M12 2l7 8h-4v5H9v-5H5zM5 18h14v3H5z"/>'),
    bolt: S('<path d="M14 2L4.500 13.500H11L9 22l10.500-12.500H13z"/>'),
    giant: S('<path d="M9 2h6v2l-1 .5V9c3.600 1 6 3.600 6 7a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6c0-3.400 2.400-6 6-7V4.500L9 4z"/><path d="M12 11.500l3.200 3.600h-2v3.400h-2.400v-3.400h-2z" fill="#10141b"/>'),
    geant: S('<path d="M12 2l5 5.500h-3V11h-4V7.500H7zM3 13h18v5h-2a2.500 2.500 0 0 1-5 0h-4a2.500 2.500 0 0 1-5 0H3z"/>'),
    onde: S('<circle cx="12" cy="12" r="3"/><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="6.300"/><circle cx="12" cy="12" r="10"/></g>'),
    fantome: S('<path d="M12 2.500a7 7 0 0 0-7 7V21l2.300-1.800L9.600 21l2.400-1.800 2.400 1.800 2.300-1.800L19 21V9.500a7 7 0 0 0-7-7zM9.300 8.500a1.500 1.700 0 1 1 0 3.400 1.500 1.700 0 0 1 0-3.400zm5.400 0a1.500 1.700 0 1 1 0 3.400 1.500 1.700 0 0 1 0-3.400z"/>'), star: S(star)
  };
})();

Object.assign(I18N.en, {
  'Tranquille': 'Relaxed', 'Rapide': 'Fast', 'Folle': 'Crazy', 'Vitesse': 'Speed', 'Gravité': 'Gravity', 'Normale': 'Normal', 'Réduite : comme sur la Lune': 'Low: like on the Moon',
  'Adversaires au volant de': 'Opponents drive', 'Toutes les voitures': 'Every kind of car', 'La même que moi': 'The same as me',
  'Modes fun': 'Fun modes', 'Course fun': 'Fun race', 'COURSE FUN': 'FUN RACE', 'Toutes les voitures, des objets, des sauts': 'Every car, items and jumps',
  'N\'importe quelle voiture, des objets à lancer, des tremplins, un pouvoir pour chacune.': 'Any car, items to throw, ramps, and a power for each one.',
  '{n} voitures · environ 3 min': '{n} cars · about 3 min', 'Prends les boîtes, dérape, saute, et joue ton pouvoir quand il est prêt.': 'Grab the boxes, drift, jump, and use your power when it is ready.', 'Son pouvoir : {n}': 'Its power: {n}',
  'Turbo': 'Turbo', 'Bouclier': 'Shield', 'Banane': 'Banana', 'Missile': 'Missile', 'Ressort': 'Spring', 'Éclair': 'Lightning', 'Potion géante': 'Giant potion',
  'Élan': 'Surge', 'Onde de choc': 'Shockwave', 'Géant': 'Giant', 'Grand bond': 'Big leap', 'Blindage': 'Armour', 'Fantôme': 'Ghost',
  'Un turbo de trois secondes': 'A three-second turbo', 'Tout le monde autour de toi part en toupie': 'Everyone around you spins out', 'Tu doubles de taille et tu écrases les autres': 'You grow huge and squash the others',
  'Un saut immense, et le temps de faire des figures': 'A huge jump, with time for tricks', 'Dix secondes sans rien craindre': 'Ten seconds without fear', 'Tu passes à travers tout pendant six secondes': 'You pass through everything for six seconds',
  'Un missile arrive derrière toi !': 'A missile is coming from behind!', 'Banane ! Tu pars en toupie': 'Banana! You spin out', 'Touché par un missile !': 'Hit by a missile!', 'Onde de choc !': 'Shockwave!', 'Écrasé !': 'Squashed!', 'Éclair : te voilà minuscule !': 'Lightning: you are tiny now!',
  'Géant : même pas mal !': 'Giant: that did not hurt!', 'Bouclier : objet bloqué !': 'Shield: item blocked!', 'Ton objet t\'a protégé !': 'Your item protected you!', 'Touché : {n} !': 'Hit: {n}!',
  'touche {k}': 'press {k}', 'le bouton rond': 'the round button', 'le stick gauche': 'the left stick',
  'Réception ratée !': 'Bad landing!', '{n} figures : gros turbo !': '{n} tricks: big turbo!', 'Figure réussie : turbo !': 'Trick landed: turbo!'
});

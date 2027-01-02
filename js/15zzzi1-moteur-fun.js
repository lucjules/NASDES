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
const FUN_DROIT = (c, r) => Math.abs(Track.curvAt(c.pj.s)) < 1 / r;          // la route est assez droite pour s'en servir
const FUN_POWERS = {
  propre: { n: 'Turbo propre', d: 'Un turbo de six secondes, tant que tu ne touches rien ni personne', col: '#5c9dff', use: (F, c) => { c.fpr = 6; F.boost(c, 0.6); }, ai: (F, c) => FUN_DROIT(c, 120) },
  double: { n: 'Double saut', d: 'Un saut, puis un deuxième en l\'air quand tu rappuies', col: '#2f9bff', use: (F, c) => { F.hop(c, 6.5); c.fdj = 1; }, ai: (F, c) => FUN_DROIT(c, 200) },
  ailes: { n: 'Ailes dépliées', d: 'Tu planes trois secondes au-dessus de tout le monde', col: '#ff4d5e', use: (F, c) => { F.hop(c, 5); c.fpl = 3; }, ai: (F, c) => FUN_DROIT(c, 90) || F.near(c, 2, 25) },
  eclair: { n: 'Coupe-moteur', d: 'Un éclair coupe le moteur de tes voisins', col: '#4df0ff', use: (F, c) => F.all(c, (o) => Math.hypot(o.x - c.x, o.z - c.z) < 30, 'coupe'), ai: (F, c) => F.near(c, -12, 28) },
  aspire: { n: 'Aspiration géante', d: 'Ceux de devant te tirent vers eux pendant six secondes', col: '#7ad7ff', use: (F, c) => { c.fas = 6; }, ai: (F, c) => F.near(c, 15, 110) },
  epaule: { n: 'Coup d\'épaule', d: 'Tu envoies valser ceux qui roulent à côté de toi', col: '#35c47c', use: (F, c) => F.autour(c, 7.5, (o, dx, dz, d) => { const k = (dx * Math.cos(c.th) - dz * Math.sin(c.th)) >= 0 ? 1 : -1; F.pousse(o, Math.cos(c.th) * k, -Math.sin(c.th) * k, 13, c); }), ai: (F, c) => F.near(c, -5, 5) },
  glisse: { n: 'Glisse parfaite', d: 'Six secondes où chaque glissade donne tout de suite le plus gros turbo', col: '#ffc629', use: (F, c) => { c.fgp = 6; }, ai: (F, c) => Math.abs(Track.curvAt(c.pj.s + 30)) > 1 / 140 },
  repare: { n: 'Réparation éclair', d: 'Tout est réparé, et rien ne te touche pendant quatre secondes', col: '#7cfc6a', use: (F, c) => { F.soigne(c); c.fim = 4; F.boost(c, 1); }, ai: (F, c) => c.frl > 0 || c.fmT > 0 || c.fcu > 0 || (c.feu > 0 && c.feu < 0.45) || c.fpT < -12 },
  lumiere: { n: 'Vitesse lumière', d: 'La route défile toute seule, deux secondes et demie à une vitesse absurde', col: '#c9a2ff', use: (F, c) => { c.flu = 2.5; F.boost(c, 2.5); }, ai: () => true },
  chaine: { n: 'Poussée en chaîne', d: 'Un turbo pour toi et pour toute la file qui te colle', col: '#ffb040', use: (F, c) => { F.boost(c, 2.4); for (const o of F.file(c)) F.boost(o, 1.5); }, ai: (F, c) => FUN_DROIT(c, 150) },
  deballe: { n: 'Grand déballage', d: 'Sept caisses tombent de la benne d\'un coup', col: '#e0894a', use: (F, c, id) => { for (let i = 0; i < 7; i++) F.poser(c, 'caisse', id + i, -c.hl - 2 - 1.7 * (i % 3), (i - 3) * 1.45, 14); }, ai: (F, c) => F.near(c, -28, -3) },
  toupie: { n: 'Toupie', d: 'Tu tournes sur toi-même et tu repousses tout le monde', col: '#ffe135', use: (F, c) => { c.fst = 4; }, ai: (F, c) => F.near(c, -8, 10) },
  fumee: { n: 'Fumée noire', d: 'Un nuage noir bouche la vue de ceux qui te suivent', col: '#8b94a3', use: (F, c) => { c.fum = 4; }, ai: (F, c) => F.near(c, -40, -3) },
  rebond: { n: 'Méga rebond', d: 'Quatre rebonds, et chacun fait trembler le sol autour de toi', col: '#7cfc6a', use: (F, c) => { c.fmb = 3; F.hop(c, 7); }, ai: (F, c) => F.near(c, -9, 14) || c.fpT < -8 },
  souffle: { n: 'Souffle arrière', d: 'Ton souffle repousse ceux de derrière et te lance en avant', col: '#9be7ff', use: (F, c) => { F.boost(c, 1.6); F.autour(c, 34, (o, dx, dz, d) => { const f = (dx * Math.sin(c.th) + dz * Math.cos(c.th)) / d; if (f < -0.6) F.pousse(o, -Math.sin(c.th), -Math.cos(c.th), 15, c); }); }, ai: (F, c) => F.near(c, -30, -2) },
  geyser: { n: 'Geyser de boue', d: 'Un geyser envoie en l\'air ceux qui te précèdent', col: '#b8793f', use: (F, c, id) => F.geyser(c, id), ai: (F, c) => F.near(c, 4, 45) },
  planeur: { n: 'Aileron planeur', d: 'Un bond, puis une longue descente en planant, le temps de faire des figures', col: '#ff8a3d', use: (F, c) => { F.hop(c, 7); c.fpn = 4; }, ai: (F, c) => FUN_DROIT(c, 160) },
  petit: { n: 'Passe-dessous', d: 'Minuscule mais rapide : tu passes sous les autres', col: '#ff7ad1', use: (F, c) => { c.fpp = 6; }, ai: (F, c) => F.near(c, 1, 22) },
  passage: { n: 'Passage caché', d: 'Tu plonges sous la route et tu ressors plus loin', col: '#e0b04a', use: (F, c) => { c.frt = 2; F.boost(c, 2); }, ai: (F, c) => F.near(c, 2, 40) || c.fpT < -7 },
  tornade: { n: 'Tornade', d: 'Elle part devant toi et soulève tout ce qu\'elle touche', col: '#f15bb5', use: (F, c, id) => F.poser(c, 'tornade', id, c.hl + 3, 0, 5), ai: (F, c) => F.near(c, 5, 80) },
  klaxon: { n: 'Klaxon géant', d: 'Tout le monde s\'écarte devant toi', col: '#ffd23f', use: (F, c) => F.klaxon(c), ai: (F, c) => F.near(c, 3, 42) },
  blindage: { n: 'Blindage', d: 'Dix secondes sans rien craindre, et qui te touche part en toupie', col: '#8fb7ff', use: (F, c) => { c.fbd = 10; c.fim = 10; }, ai: (F, c) => F.aimed(c) || F.near(c, -8, 12) || c.fpT < -10 },
  herbe: { n: 'Jet d\'herbe', d: 'De l\'herbe plein l\'écran de ceux qui te suivent', col: '#7ccf3a', use: (F, c) => { c.fjh = 2; }, ai: (F, c) => F.near(c, -24, -2) },
  geant: { n: 'Géant', d: 'Tu doubles de taille et tu écrases les autres', col: '#ff7a45', use: (F, c) => { c.fgT = 6; c.fmT = 0; }, ai: (F, c) => F.near(c, -12, 30) },
  bond: { n: 'Grand bond', d: 'Un saut immense, et le temps de faire des figures', col: '#3fb8ff', use: (F, c) => F.hop(c, 9), ai: (F, c) => FUN_DROIT(c, 200) },
  /* trois pouvoirs de plus pour les tenues du Kart fun */
  elan: { n: 'Élan', d: 'Un turbo de trois secondes', col: '#ffb040', use: (F, c) => F.boost(c, 3), ai: (F, c) => FUN_DROIT(c, 120) },
  onde: { n: 'Onde de choc', d: 'Tout le monde autour de toi part en toupie', col: '#38d6ff', use: (F, c) => F.all(c, (o) => Math.hypot(o.x - c.x, o.z - c.z) < 15, 'wave'), ai: (F, c) => F.near(c, -11, 11) },
  fantome: { n: 'Fantôme', d: 'Tu passes à travers tout pendant six secondes', col: '#e6ecff', use: (F, c) => { c.fgh = 6; }, ai: (F, c) => F.near(c, 1, 25) }
};
/* catégorie → pouvoir : chaque voiture a le sien, jamais deux fois le même (fil 2.1) */
const FUN_POWER_OF = { kart: 'bond', freg: 'propre', fesp: 'double', gp: 'ailes', fe: 'eclair', indy: 'aspire', tour: 'epaule', gt: 'glisse', proto: 'repare', hyper: 'lumiere', stock: 'chaine', truck: 'deballe', late: 'toupie', retro: 'fumee',
  legends: 'rebond', smod: 'souffle', dirt: 'geyser', sprint: 'planeur', midget: 'petit', rx: 'passage', drift: 'tornade', heavy: 'klaxon', derby: 'blindage', mower: 'herbe', monster: 'geant' };
/* en Kart fun, c'est la tenue qui donne le pouvoir (même ordre que FUN.suits) */
const FUN_SUIT_POWER = ['bond', 'elan', 'fantome', 'onde', 'geant', 'planeur'];

const Fun = (() => {
  const netCfg = () => (typeof NetRace !== 'undefined' && NetRace.cfg) || {};
  const rejeu = () => Game.special && Game.special.id === 'rejeu';
  /* Course fun, avec toutes les voitures (le Kart fun, lui, est KartFun.active) */
  const party = () => (rejeu() ? Game.special.fun === 2 : Game.qm ? Game.qm.id === 'party' : !!Game.netRun && Game.netFun === 2);
  const active = () => KartFun.active() || party();
  const num = (v, n, d) => (Number.isInteger(v) && v >= 0 && v < n ? v : d);
  const san = (o) => ({ spd: num(o.spd, 3, 1), grav: num(o.grav, 2, 0), mix: num(o.mix, 2, 1), jeu: num(o.jeu, 3, 0) });
  /* choix de la course : vitesse, gravité (1 : réduite), plateau mélangé, jeu (1 : ballons à crever) */
  const conf = (q) => { const o = q || Save.quick.last; return san({ spd: o.fspd, grav: o.fgrav, mix: o.fmix, jeu: o.fjeu }); };
  let C = san({});
  /* début de Game.startRace : les choix de cette course, et des voitures qui ne gardent rien de la précédente */
  const arm = (G) => { for (const c of G.cars) clear(c); wipe(G); C = !active() ? san({}) : rejeu() ? san(Game.special.fcfg || {}) : Game.netRun ? conf(netCfg()) : conf(); if (!party()) C.mix = C.jeu = 0; if (C.jeu === 2) { if (Game.netRun || !Idees.pret()) C.jeu = 0; else C.mix = 0; } Idees.arm(G); return C; };          // une idée : tout le monde dans la même voiture, et jamais en ligne

  /* la course garde le circuit et la carrosserie choisis, mais les règles communes d'une course de tourisme : ni batterie, ni aileron mobile, ni notes de drift */
  const disc = (D) => (party() ? Object.assign({}, DISC.tour, { body: D.body, name: D.name, k: D.k, tracks: C.jeu === 2 ? Idees.circuits(D.id) : C.jeu ? Arene.LIEUX : D.tracks, real: D.id, field: 0 }) : D);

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
  const sizeOf = (c) => (c.fpp > 0 ? 1 - (1 - MINI) * ease(c.fpp, 6) : c.fgT > 0 ? 1 + (GIANT - 1) * ease(c.fgT) : c.fmT > 0 ? 1 - (1 - MINI) * ease(c.fmT) : 1);
  /* dimensions et masse du moment, depuis celles du départ (fB) */
  function size(c) {
    const B = c.fB; if (!B) return; const k = c.fsz || 1; c.hl = B[0] * k; c.hw = B[1] * k; const m = k > 1 ? 1 + (k - 1) * 5 : Math.max(0.3, 1 - (1 - k) * 1.5); c.mass = B[2] * m; c.inertia = B[3] * m * (k > 1 ? 1 : k);
  }
  /* effets en secondes des pouvoirs : fpr turbo propre · fpl ailes · fpn planeur · fcu moteur coupé · fas aspiration · fgp glisse parfaite · flu vitesse lumière · fst toupie ·
     fum fumée · fpp petit · frt sous la route · fbd blindage · fjh jet d'herbe · frl ralenti · fec écran sali (fek : 1 fumée, 2 herbe, 3 boue) · fsv poussé à l'instant.
     fdj saut en réserve · fmb rebonds restants · ffl hauteur du sol sous elle (étage, bosse) · fox foy foz fro où l'image la montre (tube, bol : 15zzzi4-idees-jeux.js) · feu état (1 : neuve) */
  /* et ceux des objets (15zzzi3-objets-fun.js) : fol huile · fmz aimanté · fmg aimant · frk fusée · fnk encre · fbz arrêté · fsl temps ralenti · fsw échange */
  const TEMPS = ['fol', 'fmz', 'fmg', 'frk', 'fnk', 'fbz', 'fsl', 'fsw', 'fpr', 'fpl', 'fpn', 'fcu', 'fas', 'fgp', 'flu', 'fst', 'fum', 'fpp', 'frt', 'fbd', 'fjh', 'frl', 'fec', 'fsv'];
  const alt = (c) => c.fh - (c.ffl || 0);          // hauteur au-dessus de ce qui la porte
  function clear(c) {
    c.fun = 0; c.fdir = c.fch = c.fbT = c.fyw = c.fvs = 0; c.fit = ''; c.fitT = 0; c.fpw = c.fpT = 0; c.fsh = c.fgT = c.fmT = c.fgh = c.fsT = c.fqT = c.fim = 0; c.fsD = 1;
    c.fh = c.fhv = c.frp = c.ftk = c.ftu = c.ftn = c.ftb = 0; c.fsz = 1; c.fpk = 0; c.fvh = 0; c.fkind = ''; c.fB = null;
    for (const k of TEMPS) c[k] = 0; c.fdj = c.fmb = c.fek = c.ffl = c.fzv = c.fox = c.foy = c.foz = c.fro = 0; c.feu = 1; c.fic = c.fpc = 0; c.ftg = -1; c.fkv = c.fka = c.fkg = c.fkc = 1;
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
    Idees.start(G); build(G);
  }

  /* ---------- effets sur la conduite (carPerf) ---------- */
  function perf(c, o) {
    const V = FUN_SPEEDS[C.spd].k; c.kBal = 0; c.kScrub = 0.8; o.grip *= (c.fdir ? 1.38 : 1.06) * V * V * c.fkg; o.vMax *= V * c.fkv; o.accel *= V * c.fka; o.brake *= V;          // en dérapage, la voiture tourne plus court
    if (c.fbT > 0) { o.vMax *= 1.24; o.accel *= 1.9; }
    if (c.fgT > 0) { o.vMax *= 1.06; o.accel *= 1.1; } else if (c.fmT > 0) { o.vMax *= 0.82; o.accel *= 0.9; }
    if (c.fsT > 0) { o.accel *= 0.12; o.vMax *= 0.6; } else if (c.fqT > 0) o.vMax *= 0.75;
    if (c.frk > 0) { o.vMax *= 1.18; o.accel *= 1.5; o.grip *= 2.2; }
    if (c.fmz > 0) o.vMax *= 0.8; if (c.fsl > 0) { o.vMax *= 0.62; o.accel *= 0.7; } if (c.fol > 0) { o.grip *= 0.42; o.accel *= 0.5; } if (c.fnk > 0 && c.ai) o.vMax *= 0.93; if (c.fbz > 0) { o.vMax *= 0.3; o.accel *= 0.1; }
    if (c.fpr > 0) { o.vMax *= 1.2; o.accel *= 1.7; }
    if (c.fas > 0) { o.vMax *= c.fas2 ? 1.28 : 1.1; o.accel *= c.fas2 ? 2 : 1.2; }
    if (c.flu > 0) { o.vMax *= Game.netRun ? 1 : 1.45; o.accel *= 3.5; } else if (c.frt > 0) { o.vMax *= Game.netRun ? 1 : 1.2; o.accel *= 2.5; }
    if (c.fpp > 0) { o.vMax *= 1.08; o.accel *= 1.2; }
    if (c.fcu > 0) { o.vMax *= 0.55; o.accel *= 0.1; }
    if (c.frl > 0) { o.vMax *= 0.72; o.grip *= 0.9; }
    Idees.perf(c, o);
    if (alt(c) > 0.35 && !(c.fpl > 0) && !(c.frk > 0)) { o.accel *= 0.35; o.brake *= 0.35; o.grip *= 0.75; }          // en l'air, on dirige encore un peu
  }

  /* ---------- le tracé : boîtes, tremplins (les tapis et les raccourcis : KartFun.layout) ---------- */
  let key = '', L = { boxes: [], ramps: [] };
  const RL = 6, RH = 1.05;          // longueur et hauteur d'un tremplin
  function layout() {
    const d = Track.def, k = d.id + '|' + Track.total + Idees.cle(); if (k === key) return L; key = k; L = { boxes: [], ramps: [] };
    const HW = Track.HW, pads = KartFun.layout().pads; let sg = 1;
    if (!d.jumps && !d.salle && Idees.garde('ramps')) {          // un circuit qui a déjà ses bosses, ou un plafond, garde les siennes
      const st = []; d.segs.forEach((g, i) => { if (g[0] === 'S' && g[1] >= 70 && i) st.push([i, g[1]]); });
      st.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      for (const [i, len] of st.slice(0, clamp(Math.round(Track.total / 700), 1, 4))) {
        const s = Track.wrap(segS(d, i, 0) + len * 0.22), w = Math.max(3, HW * 0.75), pad = pads.find((p) => Math.abs(Track.wrapDelta(p.s, s)) < 14), side = pad ? -Math.sign(pad.lat) : sg; sg = -sg;
        if (Math.abs(Track.sSigned(s)) < 60) continue; L.ramps.push({ s, lat: side * (HW - w / 2 - 0.4), w, run: len * 0.78 - 12 });
      }
    }
    const n = d.id && Track.total < 1400 ? 4 : clamp(Math.round(Track.total / 380), 4, 12), us = n === 4 ? [0.16, 0.42, 0.68, 0.9] : Array.from({ length: n }, (_, i) => (i + 0.6) / n), m = HW < 5 ? 3 : HW < 8 ? 4 : 5;
    us.forEach((u, r) => {
      let s = Track.total * u; for (const p of L.ramps) { const e = Track.wrapDelta(s, p.s); if (e > -12 && e < 34) s = Track.wrap(p.s - 18); }          // jamais juste après un tremplin : on volerait au-dessus
      for (let j = 0; j < m; j++) L.boxes.push({ s, lat: (m === 3 ? [-0.52, 0, 0.52][j] : -0.64 + 1.28 * j / (m - 1)) * HW, c: (r + j) % 4 });
    });
    return Idees.plan(L);
  }
  /* rampes dans le décor (Game.setTrack) */
  function decor(parent) {
    if (!active()) return; layout(); Idees.decor(parent); if (!L.ramps.length) return; const K = FunSol(), g = K.geo(), YEL = K.C(0xffd23f), DK = K.C(0x14181f), SIDE = K.C(0xc8452c);
    for (const r of L.ramps) {
      const a = r.lat - r.w / 2, b = r.lat + r.w / 2, N = 6, y = (u) => RH * Math.pow(u, 1.35) + 0.03;
      for (let i = 0; i < N; i++) { const u = i / N, v = (i + 1) / N, s0 = r.s + RL * u, s1 = r.s + RL * v; K.quad(g, K.pt(s0, a, y(u)), K.pt(s0, b, y(u)), K.pt(s1, b, y(v)), K.pt(s1, a, y(v)), i % 2 ? YEL : DK);
        for (const e of [a, b]) K.quad(g, K.pt(s0, e, 0), K.pt(s0, e, y(u)), K.pt(s1, e, y(v)), K.pt(s1, e, 0), SIDE); }
      K.quad(g, K.pt(r.s + RL, a, 0), K.pt(r.s + RL, b, 0), K.pt(r.s + RL, b, y(1)), K.pt(r.s + RL, a, y(1)), SIDE);
    }
    K.mesh(parent, g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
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
  const up = (s, lat, f) => { Track.frame(Track.wrap(s), f); return Track.heightAt(f.bank, lat) + (Track.hasRelief || Track.bridge ? Track.elevAt(Track.wrap(s)) : 0); };
  const _f = {}, _q = {};
  /* pose un objet au mètre s, à lat du milieu, h au-dessus du sol : il suit la route, même dans un tube ou un bol */
  function at(s, lat, h, m) {
    const y = up(s, lat, _f); m.rotation.y = _f.th; if (!Idees.pli(s, lat, _q)) { m.position.set(_f.x + _f.lx * lat, y + h, _f.z + _f.lz * lat); m.rotation.z = 0; return; }
    const l = _q.x - Math.sin(_q.r) * h; m.position.set(_f.x + _f.lx * l, y + _q.y + Math.cos(_q.r) * h, _f.z + _f.lz * l); m.rotation.z = _q.r;
  }
  function build(G) {
    const E = geos(); grp = new THREE.Group(); G.scene.add(grp);
    for (const b of layout().boxes) { const m = new THREE.Mesh(E.box, E.boxM[b.c]); at(b.s, b.lat, 1.05 + (b.h || 0), m); m.userData.y = m.position.y; grp.add(m); boxM.push(m); S.cd.push(0); }
  }
  function draw(G, dt) {
    if (!grp) return; const E = geos(), bs = layout().boxes;
    for (let i = 0; i < boxM.length; i++) { const m = boxM[i]; m.visible = !(S.cd[i] > 0); if (m.visible) { m.rotation.y += dt * 2.4; m.position.y = m.userData.y + Math.sin(G.time * 3 + bs[i].s) * 0.16; } }
    const seen = new Set();
    for (const w of S.W) {
      const H = FUN_THINGS[w.k]; let m = mesh.get(w.id); if (!m) { m = H.make ? H.make(api, w, E) : new THREE.Mesh(E[w.k], E[w.k + 'M']); mesh.set(w.id, m); grp.add(m); } seen.add(w.id);
      const ry = m.rotation.y; at(w.s, w.lat, H.y, m); if (H.pose === FUN_THINGS.banana.pose) m.rotation.y = ry; H.pose(m, w, _f, dt, m.position.y - H.y);
    }
    for (const c of G.cars) {          // objet tenu derrière soi : on voit qui est protégé
      const I = !c.gone && c.fun && c.fsz < 1.4 && FUN_ITEMS[c.fit], k = I && I.def && FUN_THINGS[I.held || c.fit] ? I.held || c.fit : '', id = 'h' + c.idx; let m = mesh.get(id); if (m && m.userData.k !== k) { grp.remove(m); mesh.delete(id); m = null; } if (!k) continue;
      if (!m) { const H = FUN_THINGS[k]; m = H.make ? H.make(api, { k, o: c.idx }, E) : new THREE.Mesh(E[k], E[k + 'M']); m.userData.k = k; m.scale.multiplyScalar(k === 'wall' ? 0.3 : 0.5); mesh.set(id, m); grp.add(m); }
      const d = c.hl + 0.75; seen.add(id); m.position.set(c.x + c.fox - Math.sin(c.th) * d, c.y + c.foy + 0.45, c.z + c.foz - Math.cos(c.th) * d); m.rotation.y = c.th;
    }
    for (const [id, m] of mesh) if (!seen.has(id)) { grp.remove(m); mesh.delete(id); }
    for (const c of G.cars) {          // bulle : bouclier bleu, fantôme blanc, intouchable après un choc
      const on = !c.gone && c.fun && (c.fsh > 0 || c.fgh > 0 || c.fbd > 0), q = halo.get(c.idx); if (!on) { if (q) q.visible = false; continue; }
      let m = q; if (!m) { m = new THREE.Mesh(E.ball, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.26, depthWrite: false })); m.userData.own = 1; halo.set(c.idx, m); grp.add(m); }
      const left = Math.max(c.fsh, c.fgh, c.fbd), r = Math.max(c.hl, c.hw) * 1.25; m.visible = left > 1.5 || Math.floor(left * 8) % 2 === 0; m.material.color.setHex(c.fbd > 0 ? 0xffb040 : c.fsh > 0 ? 0x38d6ff : 0xffffff); m.position.set(c.x + c.fox, c.y + r * 0.45 + c.foy, c.z + c.foz); m.scale.set(r, r * 0.9, r);
    }
  }

  /* ---------- outils des objets et des pouvoirs ---------- */
  const gap = (a, b) => Track.wrapDelta(a.pj.s, b.pj.s);          // a devant b : positif
  const near = (c, lo, hi) => Game.cars.some((o) => { if (o === c || !alive(o) || o.finished) return false; const d = gap(o, c) * dirOf(c); return d > lo && d < hi && Math.abs(o.pj.lat - c.pj.lat) < 9; });
  const ahead = (o, c) => (o.rank || 99) < (c.rank || 99);
  const aimed = (c) => S.W.some((w) => w.k === 'proj' && w.g === c.idx && Math.abs(Track.wrapDelta(c.pj.s, w.s)) < 45);          // un missile arrive sur lui
  const dirOf = (c) => (Math.cos(c.th - Track.frame(c.pj.s, _f).th) >= 0 ? 1 : -1);          // dans une arène, on roule dans les deux sens
  const boost = (c, t) => { if (t > c.fbT) c.fbT = t; };
  const hop = (c, v) => { if (alt(c) <= 0) { c.fh += 0.01; c.fhv = v * (C.grav ? 0.8 : 1); c.ftk = c.ftu = c.ftn = 0; c.ftb = 1; } };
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
  /* ---------- outils des pouvoirs ---------- */
  function poser(c, k, id, ds, dl, t) { const d = dirOf(c), s = Track.wrap(c.pj.s + d * ds), h = Track.HW - 0.7; S.W.push({ k, id, s, lat: clamp(c.pj.lat + dl, -h, h), v: k === 'tornade' ? d * Math.max(30, Math.abs(c.vf) + 12) : 0, o: c.idx, g: -1, t, gr: k === 'tornade' ? 9 : 1.2 }); }
  function autour(c, r, f) { for (const o of Game.cars) { if (o === c || !mine(o) || !alive(o) || o.finished || o.fgh > 0 || o.frt > 0) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d < r && d > 0.01 && Math.abs(o.fh - c.fh) < 2.5) f(o, dx, dz, d); } }
  /* pousse une voiture dans une direction (m/s), une fois par seconde au plus ; le bouclier et la taille géante encaissent */
  function pousse(o, x, z, v, by) {
    if (o.fsv > 0 || o.fim > 0 || o.fgT > 0) return; if (o.fsh > 0) { o.fsh = 0; o.fsv = 1; return; } o.fsv = 1; o.vx += x * v; o.vz += z * v; if (alt(o) <= 0) { o.fh += 0.01; o.fhv = 2.4; } o.fdir = o.fvs = 0; o.fch = 0;
    if (o === Game.player) { run.hurt++; Game.toast(T('Poussé !'), 1100); if (Game.rumble) Game.rumble('hit', 0.6, 180); } else if (by === Game.player) run.hits++; Idees.blesse(o, 'pousse', by);
  }
  /* la file : ceux qui se suivent de près, devant et derrière */
  function file(c) {
    const out = [], L = Game.cars.filter((o) => alive(o) && !o.finished), lien = (a, b) => { const d = Math.abs(gap(a, b)) - a.hl - b.hl; return d < 7 && Math.abs(a.pj.lat - b.pj.lat) < 2.2; }; const vus = new Set([c]), todo = [c];
    while (todo.length) { const a = todo.pop(); for (const o of L) if (!vus.has(o) && lien(a, o)) { vus.add(o); todo.push(o); out.push(o); } } return out;
  }
  function soigne(c) { for (const k of ['fcu', 'frl', 'fec', 'fsT', 'fqT', 'fmT']) c[k] = 0; c.feu = 1; }
  function geyser(c, id) {
    const d = dirOf(c); let g = null, bd = 48; for (const o of Game.cars) { if (o === c || !alive(o) || o.finished) continue; const x = gap(o, c) * d; if (x > 3 && x < bd) { bd = x; g = o; } }
    const s = Track.wrap(g ? g.pj.s + d * 2 : c.pj.s + d * 22), lat = g ? g.pj.lat : c.pj.lat, y = up(s, lat, _f), x = _f.x + _f.lx * lat, z = _f.z + _f.lz * lat;
    for (let i = 0; i < 26; i++) FX.smoke(x + (Math.random() - 0.5) * 3, y + 0.3, z + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 6, 7 + Math.random() * 9, (Math.random() - 0.5) * 6, 0.9, 1.1, 0.36, 0.23, 0.12, 0.95, 9);
    if (c === Game.player) Sound.beep(150, 0.25, 0.25); all(c, (o) => Math.hypot(o.x - x, o.z - z) < 9, 'geyser'); if (Idees.geyser) Idees.geyser(c, s, lat);
  }
  function klaxon(c) {
    if (Math.hypot(c.x - Game.player.x, c.z - Game.player.z) < 90) { Sound.beep(185, 0.7, 0.3); Sound.beep(233, 0.7, 0.3); } const sn = Math.sin(c.th), cs = Math.cos(c.th);
    autour(c, 45, (o, dx, dz, d) => { if ((dx * sn + dz * cs) / d < 0.55) return; const k = dx * cs - dz * sn >= 0 ? 1 : -1; pousse(o, cs * k, -sn * k, 11, c); if (!(o.fim > 0)) o.frl = Math.max(o.frl, 1.2); });
  }
  /* la route conduit : la voiture suit le tracé, à la vitesse que permet le virage (vitesse lumière, passage sous la route) */
  function rail(c, dt) {
    const v0 = Math.hypot(c.vx, c.vz), F = Track.frame(c.pj.s + v0 * 0.06, _f), d = dirOf(c), k = Math.abs(Track.curvAt(c.pj.s + d * 12)), v = Math.min(v0, Game.netRun ? Math.sqrt(26 / Math.max(0.002, k)) : Math.max(24, 5.5 / Math.max(0.01, k)));
    const lt = clamp(c.pj.lat, -Track.HW * 0.55, Track.HW * 0.55), e = clamp((lt - c.pj.lat) * 0.06, -0.3, 0.3), a = (F || _f).th + (d < 0 ? Math.PI : 0) + d * e; c.th += normAngle(a - c.th) * (1 - Math.exp(-dt * 16)); c.vx = Math.sin(c.th) * v; c.vz = Math.cos(c.th) * v; c.w = 0; c.steer = 0; c.brk = 0; c.thr = 1; c.fdir = c.fvs = 0;
  }
  /* ce que font les pouvoirs en cours, pour toutes les voitures (celles des autres joueurs aussi : chacun n'agit que sur les siennes) */
  function auras(c, dt) {
    if (c.fst > 0) autour(c, 4.2 + c.hl, (o, dx, dz, d) => pousse(o, dx / d, dz / d, 12, c));
    if (c.fum > 0 && Math.floor(c.fum * 3) !== Math.floor((c.fum + dt) * 3)) S.W.push({ k: 'nuage', id: -1 - (S.seq = (S.seq + 1) % 4096), s: Track.wrap(c.pj.s - dirOf(c) * (c.hl + 2)), lat: c.pj.lat, v: 0, o: c.idx, g: -1, t: 6, gr: 9 });
    if (c.fjh > 0) {
      const sn = Math.sin(c.th), cs = Math.cos(c.th); for (let i = 0; i < 2; i++) FX.smoke(c.x - sn * c.hl, c.y + 0.6, c.z - cs * c.hl, c.vx * 0.3 - sn * 14 + (Math.random() - 0.5) * 8, 2 + Math.random() * 3, c.vz * 0.3 - cs * 14 + (Math.random() - 0.5) * 8, 0.35, 0.9, 0.3, 0.62, 0.14, 0.95, 6);
      autour(c, 26, (o, dx, dz, d) => { if ((dx * sn + dz * cs) / d < -0.75 && !(o.fec > 0)) hurt(o, 'herbe', c); });
    }
    if (c.fas > 0) { let b = 120; for (const o of Game.cars) if (o !== c && alive(o)) { const g = gap(o, c) * dirOf(c); if (g > 0 && g < b) b = g; } c.fas2 = b < 120 ? 1 : 0; }
    if (c.fpr > 0 && !c.net && ((c.touchT > 0.3 && c.impact > 3) || c.surface >= 2)) { c.fpr = 0; if (c === Game.player) Game.detail(T('Turbo propre perdu'), 1200); }
    if (c.frt > 0 && Math.random() < dt * 40) FX.smoke(c.x, c.y - c.fh + 0.2, c.z, (Math.random() - 0.5) * 5, 2 + Math.random() * 3, (Math.random() - 0.5) * 5, 0.5, 0.7, 0.45, 0.32, 0.18, 0.95, 7);
  }
  /* un effet sur toutes les voitures qui remplissent la condition ; chacun ne touche que les siennes */
  function all(c, test, how) { for (const o of Game.cars) if (o !== c && mine(o) && alive(o) && !o.finished && test(o)) hurt(o, how, c); }
  /* une voiture est touchée : ce qui la protège, puis l'effet. Rend vrai si l'objet a fait son travail */
  function hurt(c, how, by) {
    const p = c === Game.player, H = FUN_HURT[how]; if (!alive(c) || c.fim > 0 && (!H.soft || H.une) || c.fgh > 0 || c.frt > 0 || c.frk > 0 || (alt(c) > 1.3 && !H.soft && !H.haut)) return false;
    const block = (txt) => { c.fim = Math.max(c.fim, 0.8); if (p) { Game.toast(T(txt), 1600); Sound.beep(700, 0.12, 0.2); } tell({ k: 'h', c, how: 'block' }); return false; };
    if (c.fgT > 0 && !H.big) { if (p) Game.toast(T('Géant : même pas mal !'), 1200); return false; }
    if (c.fsh > 0) { c.fsh = 0; return block('Bouclier : objet bloqué !'); }
    const k = H.soft ? -1 : S.W.findIndex((w) => w.k === 'clone' && w.o === c.idx); if (k >= 0) { tell({ k: 'x', c, id: S.W[k].id }); S.W.splice(k, 1); return block('Ton clone a pris le coup !'); }
    if (c.fit && FUN_ITEMS[c.fit].def && H.def) { c.fic--; if (!(c.fic > 0)) c.fit = ''; return block('Ton objet t\'a protégé !'); }
    wound(c, how); if (p) { run.hurt++; Game.toast(T(H.why), 1600); if (Game.rumble) Game.rumble('hit', H.soft ? 0.3 : 0.7, 220); } else if (by === Game.player && p !== by) { run.hits++; if (Game.detail) Game.detail(T('Touché : {n} !', { n: c.tag || c.name }), 1400); }
    tell({ k: 'h', c, how }); if (!H.soft) Idees.blesse(c, how, by); if (api.onHurt && !H.soft) api.onHurt(c, how, by); return true;
  }
  function wound(c, how) {
    const V = FUN_SPEEDS[C.spd].spin, H = FUN_HURT[how]; if (!H.soft) { c.fdir = c.fvs = c.fch = 0; c.fbT = 0; c.fpc = 0; } H.wound(c, V, api);
  }
  /* contact entre deux voitures (collideCars) : le géant écrase, et tout le monde écrase un minuscule */
  function touch(a, b) {
    for (const [x, y] of [[a, b], [b, a]]) if (x.frk > 0 && mine(y)) hurt(y, 'wave', x);
    for (const [x, y] of [[a, b], [b, a]]) if (x.fbd > 0 && !(y.fbd > 0) && mine(y)) hurt(y, 'blinde', x);
    const k = (x, y) => { if (mine(y) && !(y.fgT > 0) && ((x.fgT > 0 && x.fsz > 1.3) || (y.fmT > 0 && !(x.fmT > 0) && y.fsz < 0.75)) && Math.abs(x.vf) > 5) hurt(y, 'squash', x); }; k(a, b); k(b, a);
    Idees.touch(a, b); if (api.onTouch) api.onTouch(a, b);
  }
  /* elles ne se touchent pas : l'une est en l'air, ou l'une est fantôme */
  const apart = (a, b) => a.fgh > 0 || b.fgh > 0 || a.frt > 0 || b.frt > 0 || (a.fpp > 0) !== (b.fpp > 0) || Idees.loin(a, b) || Math.abs((a.fh || 0) - (b.fh || 0)) > 1.1;

  /* ---------- événements : ici, et chez les autres joueurs ---------- */
  const tell = (e) => { if (Game.netRun && typeof NetRace !== 'undefined' && NetRace.fx) NetRace.fx(e); };
  const newId = (c) => (Game.netRun && NetRace.glob ? NetRace.glob(c.idx) : c.idx) * 4096 + (S.seq = (S.seq + 1) % 4096);
  function useItem(c) {
    if (Idees.bouton(c)) return true;
    const it = c.fit; if (!it || !alive(c) || c.finished || c.fsT > 0 || c.fqT > 0 || c.frk > 0) return false; const I = FUN_ITEMS[it], id = newId(c); if (--c.fic > 0) c.fitT = 0.5; else c.fit = ''; c.ftg = I.aim ? I.aim(api, c) : -1;
    tell({ k: 'u', c, it, id, to: c.ftg < 0 ? -1 : Game.netRun && NetRace.glob ? NetRace.glob(c.ftg) : c.ftg }); I.use(api, c, id); if (c === Game.player) { run.items++; Sound.beep(880, 0.1, 0.18); } return true;
  }
  const powerOf = (c) => (c.fkind === 'kart' && KartFun.active() ? FUN_SUIT_POWER[+String(c === Game.player ? KartFun.own() : c.fk || '').split(',')[1] || 0] || 'bond' : FUN_POWER_OF[c.fkind] || 'elan');          // Kart fun : le pouvoir vient de la tenue
  function usePower(c) {
    if (c.fdj && alt(c) > 0.2 && alive(c)) { c.fdj = 0; c.fhv = 6.5 * (C.grav ? 0.8 : 1); burst(c, FUN_POWERS.double.col); if (c === Game.player) Sound.beep(760, 0.14, 0.2); return true; }          // double saut : le deuxième
    if (c.fpw < 1 || !alive(c) || c.finished || c.fsT > 0) return false; c.fpw = 0; c.fpT = 0; const k = powerOf(c), id = newId(c); S.seq = (S.seq + 7) % 4096; FUN_POWERS[k].use(api, c, id); Idees.pouvoir(c, k); burst(c, FUN_POWERS[k].col); tell({ k: 'p', c, it: k, id });
    if (c === Game.player) { run.powers++; Game.toast(T(FUN_POWERS[k].n) + ' !', 1400); Sound.beep(440, 0.1, 0.2); Sound.beep(880, 0.25, 0.2); } return true;
  }
  /* reçu d'un autre joueur (déjà vérifié par NetRace) : on rejoue la même chose sur sa voiture */
  function hear(e) {
    const c = e.c; if (!c || !active()) return;
    if (e.k === 'u' && FUN_ITEMS[e.it]) { const t = e.to >= 0 ? NetRace.loc(e.to) : -1; c.ftg = Number.isInteger(t) && Game.cars[t] ? t : -1; FUN_ITEMS[e.it].use(api, c, e.id); } else if (e.k === 'p' && FUN_POWERS[e.it]) { FUN_POWERS[e.it].use(api, c, e.id); burst(c, FUN_POWERS[e.it].col); }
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
        if (Idees.garde('pads')) for (const q of F.pads) if (c.fbT < 0.4 && Math.abs(c.fh - (q.h || 0)) < 0.5 && Math.abs(c.pj.lat - q.lat) < 1.5 && Math.abs(Track.wrapDelta(c.pj.s, q.s)) < 2.2 && c.vf > 3) { boost(c, FUN.pad * (q.cut ? 1.4 : 1)); fill(c, 0.07); if (c === p) { run.pads++; Sound.beep(520, 0.08, 0.2); Sound.beep(780, 0.16, 0.16); } }
        if (!c.fit || Idees.plein(c)) for (let i = 0; i < B.boxes.length; i++) { const b = B.boxes[i]; if (S.cd[i] > 0 || Math.abs(Track.wrapDelta(c.pj.s, b.s)) > 2.3 || Math.abs(c.pj.lat - b.lat) > 1.2 + c.hw || Math.abs(c.fh - (b.h || 0)) > 1.6) continue; take(G, c, i); break; }
        fill(c, dt / 45); const human = c === p && !c.ai; if (human) player(G, c, dt); else rival(c, dt);
        if (!human) brain(c, dt); if (c.fsT > 0) { c.thr = 0; c.steer *= 0.25; c.fdir = c.fvs = 0; const k = Math.exp(-1.5 * dt); c.vx *= k; c.vz *= k; c.w *= k; }
        if (c.flu > 0 || c.frt > 0) rail(c, dt);
        effects(c, dt); if (c.fmg > 0 && Game.cars[c.ftg]) beam(c, Game.cars[c.ftg]);
        ramps(c, B); tricks(c, dt, human); Idees.car(c, dt, human);
      }
      if (go) auras(c, dt);
      air(c, dt); { const k = sizeOf(c); if (k !== c.fsz) { c.fsz = k; size(c); } }
      const yw = c.fvs * 0.42; c.fyw += (yw - c.fyw) * (1 - Math.exp(-dt * (yw ? 9 : 7)));
      if (c.fbT > 0 || (c.fvs && KartFun.level(c.fch))) sparks(c, dt);
    }
    if (api.swaps.length) api.swapStep(); world(G, dt); Idees.step(G, dt); draw(G, dt); if (api.onStep) api.onStep(G, dt);
  }
  /* ce que les objets font à la conduite, pas à pas */
  function effects(c, dt) {
    if (c.frk > 0) {          // fusée : elle se conduit toute seule, un mètre au-dessus de la route
      const v = Math.max(8, c.vf), d = dirOf(c), f = Track.frame(Track.wrap(c.pj.s + d * (5 + 0.42 * v)), _f); let e = Math.atan2(f.x - c.x, f.z - c.z) - c.th; while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI;
      c.steer = clamp(e * 2.6, -1, 1); c.thr = 1; c.brk = 0; c.fdir = c.fvs = c.fch = 0; if (c.frk < 0.1) c.fim = Math.max(c.fim, 1);
    }
    if (c.fbz > 0) { const k = Math.exp(-3.2 * dt); c.vx *= k; c.vz *= k; c.thr = 0; c.fdir = c.fvs = 0; }
    if (c.ai && S.W.length && alt(c) <= 0) {          // un adversaire évite ce qui traîne devant lui, d'autant mieux qu'il est fort
      const d = dirOf(c); for (const w of S.W) { if (w.v || w.o === c.idx || !FUN_THINGS[w.k].how) continue; const e = Track.wrapDelta(w.s, c.pj.s) * d, l = w.lat - c.pj.lat; if (e < 3 || e > 20 || Math.abs(l) > 2 || hash2(c.idx * 7 + Math.round(w.id), 5) > 0.25 + 0.6 * c.ai.skill) continue; c.steer = clamp(c.steer + (l > 0 || (l === 0 && c.pj.lat > 0) ? -0.3 : 0.3) * d, -1, 1); break; }
    }
    if (c.fnk > 0 && c.ai) c.steer = clamp(c.steer + 0.1 * Math.sin(Game.time * 3.1 + c.idx), -1, 1);
  }
  function take(G, c, i) {
    S.cd[i] = 7; c.fpk++; if (Idees.prend(c, i)) { fill(c, 0.08); return; } c.fit = roll(c); c.fic = FUN_ITEMS[c.fit].count || 1; c.fitT = 0.8 + hash2(c.idx, c.fpk * 17) * 2.4; fill(c, 0.08); tell({ k: 'b', c, i });
    if (c === G.player) { Sound.beep(990, 0.1, 0.18); const I = FUN_ITEMS[c.fit], M = KartFun.meta(), b = 1 << Object.keys(FUN_ITEMS).indexOf(c.fit); if (!(M.vu & b)) { M.vu |= b; G.toast(T(I.n) + ' : ' + T(I.d) + (M.n < 3 && c.fpk < 3 ? ' (' + T('touche {k}', { k: keyOf('boost') }) + ')' : ''), 3000); } }          // un objet jamais vu s'explique une fois
  }
  const keyOf = (a) => (Input.state.touch ? T('le bouton rond') : Input.state.pad ? (a === 'boost' ? 'X' : T('le stick gauche')) : Input.keyLabel(a));
  function brain(c, dt) {          // un adversaire : quand utiliser son objet et son pouvoir
    if (c.fit) { c.fitT -= dt; if (c.fitT <= 0 && FUN_ITEMS[c.fit].ai(api, c)) useItem(c); }
    if (c.fdj && c.fhv < 0 && alt(c) > 0.8) usePower(c);
    if (c.fpw >= 1) { if (!c.fpT) c.fpT = 1 + 5 * hash2(c.idx + 3, c.lapNo * 7 + c.fpk); c.fpT -= dt; if (c.fpT <= 0 && FUN_POWERS[powerOf(c)].ai(api, c)) usePower(c); }
  }
  /* missiles et bananes : en mètres de piste, elles suivent la route toutes seules */
  function world(G, dt) {
    for (const w of S.W.slice().reverse()) {          // une copie : un effet peut en retirer d'autres
      const H = FUN_THINGS[w.k]; if (!H || !S.W.includes(w)) continue; w.t -= dt; w.gr -= dt; let dead = w.t <= 0; if (!dead && H.step && H.step(api, w, G, dt)) dead = true;
      if (!dead && H.how && (!H.hot || H.hot(w))) for (const o of G.cars) {
        if (!alive(o) || o.finished || !mine(o) || (o.idx === w.o && (H.safe || w.gr > 0)) || o.fgh > 0 || o.frt > 0) continue;
        if (Math.abs(Track.wrapDelta(o.pj.s, w.s)) > o.hl + H.rs || Math.abs(o.pj.lat - w.lat) > o.hw + H.rl || alt(o) > (H.high || 0.9)) continue;
        hurt(o, H.how, G.cars[w.o]); if (H.keep) continue; dead = true; tell({ k: 'x', c: o, id: w.id }); break;
      }
      if (dead) { const j = S.W.indexOf(w); if (j >= 0) S.W.splice(j, 1); }
    }
  }

  /* ---------- dérapage ---------- */
  function player(G, c, dt) {
    if (!Idees.garde('drift')) { c.fdir = c.fvs = 0; return; } const b = Input.state.brake > 0.35, st = c.steer, hit = c.touchT > 0.3 && c.impact > 5;
    if (!c.fdir) { if (b && alt(c) < 0.35 && !(c.fsT > 0) && Math.abs(st) > 0.22 && c.vf > 8 && c.surface < 2) { c.fdir = Math.sign(st); c.fch = 0; if (alt(c) <= 0) { c.fh += 0.01; c.fhv = 2.2; } } }          // le frein seul freine ; avec le volant, un petit saut et il fait déraper
    if (!c.fdir) { c.fvs = 0; return; }
    if (hit || c.vf < 6 || c.surface >= 2) { c.fdir = c.fvs = 0; c.fch = 0; c.fpc = 0; return; }
    if (!b) {          // relâché : le turbo du palier atteint ; juste après un palier (zone dorée), il est parfait et la série monte
      const l = KartFun.level(c.fch), pf = KartFun.perfect(c.fch); if (l) {
        c.fpc = pf ? Math.min(3, c.fpc + 1) : 0; boost(c, FUN.turbo[l - 1] * (pf ? 1.35 + 0.15 * c.fpc : 1)); fill(c, 0.09 * l + (pf ? 0.05 : 0)); run.drifts++; Sound.beep(440 + 160 * l, 0.1, 0.22); Sound.beep(660 + 240 * l, 0.2, 0.18);
        if (pf) { run.perfect++; run.chain = Math.max(run.chain, c.fpc); Sound.beep(1320 + 120 * c.fpc, 0.25, 0.2); }
      } else c.fpc = 0;
      c.fdir = c.fvs = 0; c.fch = 0; return;
    }
    const was = KartFun.level(c.fch), k = st * c.fdir; c.fch = Math.min(c.fgp > 0 ? FUN.chg[2] + 0.1 : FUN.max, c.fch + dt * (c.fgp > 0 ? 9 : c.fkc) * clamp(0.7 + 0.5 * k, 0.45, 1.2)); const l = KartFun.level(c.fch);
    if (l > was) Sound.beep(380 + 170 * l, 0.07, 0.14);
    c.fvs = c.fdir; c.brk = 0; c.steer = c.fdir * clamp(0.55 + 0.55 * k, 0.12, 1);          // volant avec le dérapage : plus serré ; contre : plus large
  }
  /* adversaires : ils dérapent dans les vrais virages, et les meilleurs ont plus souvent le turbo à la sortie */
  function rival(c, dt) {
    if (!Idees.garde('drift')) { c.fvs = 0; return; } const turn = Math.abs(c.w * c.vf) > 13 && c.vf > 8 ? Math.sign(c.w) : 0;
    if (turn && (!c.fvs || c.fvs === turn) && !(c.frk > 0)) { c.fvs = turn; c.fch = Math.min(1.7, c.fch + dt * (c.fgp > 0 ? 9 : c.fkc)); return; }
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
  const grav = () => (C.grav || Idees.lune() ? 4 : 10.5);
  function ramps(c, B) {
    for (const r of B.ramps) {
      const u = Track.wrapDelta(c.pj.s, r.s) / RL; if (u < -0.5 || u > 4 || c.vf < 6) continue;
      if (u >= 0 && u <= 1 && Math.abs(c.pj.lat - r.lat) < r.w / 2 + 0.3 && c.fhv <= 0 && c.fh <= RH * Math.pow(u, 1.35) + 0.3) { c.frp = 1; c.fh = Math.max(c.fh, RH * Math.pow(u, 1.35)); c.fhv = 0; return; }
      if (c.frp && u > 1) { c.frp = 0; const g = grav(), v = clamp(2 + 0.13 * c.vf, 3.2, 7) * (C.grav ? 0.85 : 1); c.fh = Math.max(c.fh, RH * 0.9); c.fhv = Math.max(2.4, Math.min(v, g * Math.max(12, r.run) / Math.max(8, c.vf) / 2)); c.ftk = c.ftu = c.ftn = 0; c.ftb = 1; if (c === Game.player) Sound.beep(330, 0.12, 0.16); return; }
    }
    if (c.frp) c.frp = 0;          // sorti par le côté
  }
  /* en l'air et retour au sol. Le sol n'est pas toujours la route : étage, bosse (Idees.sol donne le plus haut sol atteignable d'ici) */
  function air(c, dt) {
    if (c.net || c.frp) return; const f0 = c.ffl || 0, f = Idees.sol(c);
    if (c.frk > 0) { c.ffl = f; c.fh += (f + 0.95 - c.fh) * (1 - Math.exp(-dt * 6)); c.fhv = c.fzv = 0; return; }          // fusée : un mètre au-dessus du sol
    if (c.fhv === 0 && c.fh <= f0 + 1e-6) {          // posée : elle suit le sol, et s'envole s'il se dérobe plus vite qu'elle ne tombe
      const dz = f - f0, v = dz / Math.max(dt, 1e-3); c.ffl = f; if (!f && !f0) { c.fh = 0; c.fzv = 0; return; }
      const up0 = c.fzv; c.fzv = v; if ((up0 > 1 && v < up0 - 3 * grav() * dt) || f < f0 - 0.25) { c.fh = f0; c.fhv = clamp(up0, 0.01, 8); c.fzv = 0; c.ftk = c.ftu = c.ftn = 0; c.ftb = 1; c.fta = 0; } else { c.fh = f; return; }
    }
    c.ffl = f; c.fta = (c.fta || 0) + dt;
    if (c.fpl > 0) { c.fhv = 0.001; c.fh += (f + 3.6 - c.fh) * (1 - Math.exp(-dt * 4)); return; }          // ailes dépliées : elle tient en l'air
    c.fhv -= grav() * (c.fpn > 0 && c.fhv < 0 ? 0.18 : 1) * dt; c.fh += c.fhv * dt; if (c.fh > f) return;
    c.fh = f; c.fhv = 0; c.fzv = 0; c.fdj = 0; c.fpn = 0; const bad = c.ftk && c.ftu < 0.86, n = c.ftn + (c.ftk && !bad ? 1 : 0), p = c === Game.player, ta = c.fta; c.fta = 0; c.ftk = c.ftu = c.ftn = 0; Idees.pose(c, ta);
    if (c.fmb > 0) { c.fmb--; burst(c, FUN_POWERS.rebond.col); all(c, (o) => Math.hypot(o.x - c.x, o.z - c.z) < 11, 'rebond'); c.fh += 0.01; c.fhv = 6 * (C.grav ? 0.8 : 1); c.ftb = 1; }
    if (bad) { c.vx *= 0.78; c.vz *= 0.78; if (p) { Game.toast(T('Réception ratée !'), 1300); if (Game.rumble) Game.rumble('hit', 0.5, 160); } }
    else if (n) { boost(c, [0.7, 1.15, 1.7][Math.min(3, n) - 1]); fill(c, 0.13 * n); if (p) { run.tricks += n; Game.toast(n > 1 ? T('{n} figures : gros turbo !', { n }) : T('Figure réussie : turbo !'), 1300); Sound.beep(660, 0.1, 0.2); Sound.beep(990, 0.18, 0.18); } }
  }
  const TRICK = 0.58;          // secondes pour un tour
  function tricks(c, dt, human) {
    if (c.ftk) { c.ftu += dt / TRICK; if (c.ftu >= 1) { c.ftn++; c.ftk = c.ftu = 0; } }
    if (alt(c) < 0.5 || c.frp || c.frk > 0) { if (human && !(Input.state.brake > 0.35)) c.ftb = 0; return; }
    if (human) { const b = Input.state.brake > 0.35; if (b && !c.ftb && !c.ftk) { c.ftk = Math.abs(c.steer) > 0.3 ? 2 * Math.sign(c.steer) : 1; c.ftu = 0; if (c.ftn < 9) Sound.beep(520 + 90 * c.ftn, 0.07, 0.14); } c.ftb = b ? 1 : 0; c.brk = 0; return; }
    if (!c.ftk) { const left = (c.fhv + Math.sqrt(Math.max(0, c.fhv * c.fhv + 2 * grav() * alt(c)))) / grav(), sk = c.ai ? c.ai.skill : 0.5, r = hash2(c.idx + 5, Math.floor(c.pj.s / 9) + 17 * c.lapNo); if (left > TRICK * (r < 0.12 * (1 - sk) ? 0.6 : 1.08) && r < 0.35 + 0.6 * sk) { c.ftk = r < 0.3 ? 1 : r < 0.6 ? 2 : -2; c.ftu = 0; } }
  }

  /* ---------- l'image d'une voiture : hauteur, figure, toupie, taille (syncCar) ---------- */
  function pose(c) {
    const g = c.group, rp = c.ovRoll != null, k = (c.fbs || 1) * (c.fsz || 1);
    c.pivot.rotation.y = rp ? 0 : c.fyw;
    const sq = rp || !(c.fqT > 0) ? 1 : 1 - 0.68 * Math.min(1, c.fqT * 4); if (c.fsc !== k * (1 + sq)) { g.scale.set(k * (sq < 1 ? 1.12 : 1), k * sq, k * (sq < 1 ? 1.12 : 1)); c.fsc = k * (1 + sq); }
    Idees.image(c, rp); if (rp) return; if (c.frt > 0) { const k2 = smooth01(Math.min(1, c.frt * 4)) * smooth01(Math.min(1, (2.2 - c.frt) * 5)); g.position.y -= 2.6 * k2; }
    const a = flipOf(c), h = c.fvh = c.fh + (a ? 0.75 * k * (1 - Math.cos(a)) : 0); if (h > 0) { c.y += h; g.position.y += h; }          // l'ombre, elle, reste au sol
    if (a) g.rotation.x -= a; const y = (c.fsT > 0 ? 2 * Math.PI * Math.ceil(c.fsD * 1.6) * smooth01(1 - c.fsT / c.fsD) : 0) + (Math.abs(c.ftk) === 2 ? Math.sign(c.ftk) * 2 * Math.PI * smooth01(c.ftu) : 0) + (c.fst > 0 ? c.fst * 14 : 0); if (y) g.rotation.y += y;
    if (c.fzv && !a && c.vf > 4) g.rotation.x -= clamp(Math.atan(c.fzv / c.vf), -0.35, 0.35); if (c.fhv && alt(c) > 0.3 && !a) g.rotation.x -= clamp(c.fhv * 0.03, -0.16, 0.16);
  }
  const flipOf = (c) => (c.ftk === 1 ? 2 * Math.PI * smooth01(c.ftu) : 0);
  /* étincelles du palier aux roues arrière, flammes du turbo derrière la voiture (pour l'image seulement) */
  function sparks(c, dt) {
    const sn = Math.sin(c.th + c.fyw), cs = Math.cos(c.th + c.fyw), n = c === Game.player ? 2 : 1, L0 = c.hl, W0 = c.hw; if (Math.random() > dt * 60) return;
    const col = rgb(c.fbT > 0 ? 0xffb040 : FUN.col[KartFun.level(c.fch) - 1]), q = 0.75 + 0.25 * L0;
    for (let i = 0; i < n; i++) {
      const x = c.fbT > 0 ? 0.5 * W0 * (Math.random() - 0.5) : (Math.random() < 0.5 ? W0 : -W0) * 0.9, z = c.fbT > 0 ? -L0 - 0.1 : -0.66 * L0, a = c.x + c.fox + x * cs + z * sn, b = c.z + c.foz - x * sn + z * cs, y0 = c.y + c.foy;
      if (c.fbT > 0) FX.smoke(a, y0 + 0.28 * q, b, c.vx * 0.72, 0.4, c.vz * 0.72, 0.22 * q, 0.22, col[0], col[1] * (0.6 + 0.5 * Math.random()), col[2], 0.85, 1);
      else FX.smoke(a, y0 + 0.1, b, c.vx * 0.55 + (Math.random() - 0.5) * 3, 1.6 + Math.random() * 2, c.vz * 0.55 + (Math.random() - 0.5) * 3, (0.07 + 0.05 * Math.random()) * q, 0.4, col[0], col[1], col[2], 1, 5);
    }
  }

  /* ---------- durée : combien de tours pour trois minutes ---------- */
  function lapTime(spd) {          // temps d'un tour estimé depuis le tracé et la conduite commune
    const V = FUN_SPEEDS[spd].k, N = Math.max(40, Math.round(Track.total / 12)), ds = Track.total / N, top = vTop() * V, g = ENV.grip * V * V, v = [];
    for (let i = 0; i < N; i++) { const k = Math.abs(Track.curvAt(i * ds)); v.push(Math.min(top, k > 1e-4 ? Math.sqrt(g / k) : top)); }
    for (let t = 0; t < 2; t++) { for (let i = 0; i < N; i++) { const a = v[(i + N - 1) % N]; v[i] = Math.min(v[i], Math.sqrt(a * a + 2 * 7 * V * ds)); } for (let i = N - 1; i >= 0; i--) { const a = v[(i + 1) % N]; v[i] = Math.min(v[i], Math.sqrt(a * a + 2 * 15 * V * ds)); } }
    return v.reduce((a, x) => a + ds / x, 0) * 1.06;
  }
  const laps = (q) => clamp(Math.round(Idees.duree(q) / lapTime(conf(q).spd)), 1, 99);

  const tempo = (G) => [0.94, 1, 1.08][C.spd] * (G.race.state === 'green' && G.player.lapNo >= G.race.laps ? 1.12 : 1);          // musique : selon la vitesse choisie, et dernier tour

  const api = { alt, at, poser, autour, pousse, file, soigne, geyser, klaxon, burst, grav, party, active, disc, tempo, conf, san, arm, get C() { return C; }, fit, mixDisc, size, clear, start, run, perf, layout, decor, S, step, pose, boost, hop, fill, drop, put, target, shoot, gap, dirOf, up, tell, all, mine, hurt, touch, apart, near, aimed, ahead, useItem, usePower, powerOf, hear, bits, laps, lapTime, alive, keyOf, flipOf, fbState: () => ({ S, sw: api.swaps, I: Idees.E }), fbSet() { Idees.refait(); draw(Game, 0); },          // flashback : les objets posés sont des données, rendues telles quelles
    swaps: [], onHurt: null, onTouch: null, onStep: null };          // crochets des jeux d'arène
  return api;
})();

Object.assign(Game, {
  /* ---------- menu et départ de la Course fun ---------- */
  partyField: (q) => (TRACKS[q.track].len && TRACKS[q.track].len < 420 ? 8 : 12),
  partyGo() {
    const q = this.qmCopy(); q.field = this.partyField(q); q.start = Math.ceil(q.field * 0.66); q.same = 1; q.dmg = 0; q.phys = 0; q.tm = 0;
    if (Fun.conf(q).jeu === 2) { if (!Idees.pret()) { Idees.charge().then(() => this.partyGo()); return; } Idees.regle(q); } else if (Fun.conf(q).jeu) { q.track = Arene.lieu(); delete q.ver; delete q.trace; delete q.surf; } this.qmRace({ id: 'party' }, q);
  },
  qFun(q, party) {
    const C = Fun.conf(q); let h = this.qSection(T('Vitesse'), this.qChips('fspd', FUN_SPEEDS.map((s, i) => [i, T(s.n)]), C.spd)); if (!party) return h;
    if (this.qTab === 'party') h = this.qSection(T('Jeu'), this.qChips('fjeu', [[2, T(FUN_IDEES[CAT[q.cat].disc] ? FUN_IDEES[CAT[q.cat].disc].n : 'Son idée')], [0, T('Course')], [1, T('Ballons à crever')]].slice(FUN_IDEES[CAT[q.cat].disc] ? 0 : 1), C.jeu) + (C.jeu === 2 ? Idees.options(this, q) : '') + (C.jeu === 1 ? '<div class="qnote">' + T('Arène : trois ballons chacun, deux minutes. L\'arène change à chaque partie.') + '</div>' : '')) + h;
    return h + (C.jeu === 2 ? '' : this.qSection(T('Adversaires au volant de'), this.qChips('fmix', [[1, T('Toutes les voitures')], [0, T('La même que moi')]], C.mix))) + this.qSection(T('Pesanteur'), this.qChips('fgrav', [[0, T('Normale')], [1, T('Réduite : comme sur la Lune')]], C.grav));
  },
  partyNote(q) { const P = FUN_POWERS[FUN_POWER_OF[CAT[q.cat].disc] || 'elan']; const I = Fun.conf(q).jeu === 2 && FUN_IDEES[CAT[q.cat].disc]; return '<div class="qnote qmrule">' + (I ? '<b>' + T(I.n) + '</b><br>' + T(I.d) + '<br>' : T('Prends les boîtes, dérape, saute, et joue ton pouvoir quand il est prêt.')) + '<br><b style="color:' + P.col + '">' + T('Son pouvoir : {n}', { n: T(P.n) }) + '</b><br>' + T(P.d) + '</div>'; },

  /* traits de vitesse au bord de l'écran : turbo, ou pleine vitesse (jamais avec les effets réduits) */
  fxLines() {
    const p = this.player, v = Fun.active() && p.fun && !this.profile.opt.motion && this.race.state === 'green' && !p.out ? (p.fbT > 0 ? 0.55 : 0.3 * clamp((p.vf / (Math.max(30, p.P.vMax) * FUN_SPEEDS[Fun.C.spd].k) - 0.8) * 5, 0, 1)) : 0, k = Math.round(v * 20);
    let el = $('fxSpd'); if (!el) { if (!k) return; el = document.createElement('div'); el.id = 'fxSpd'; document.body.appendChild(el); } if (el._k !== k) { el._k = k; el.style.opacity = k / 20; }
  },

  /* fumée, herbe ou boue sur l'écran du joueur : les bords et des taches, jamais tout le milieu de la route */
  fxEcran() {
    const p = this.player, v = Fun.active() && p.fun && p.fec > 0 && !p.out ? Math.min(1, p.fec) : 0, k = v ? p.fek + '|' + Math.round(v * 10) : ''; let el = $('fxEcran'); if (!el) { if (!k) return; el = document.createElement('div'); el.id = 'fxEcran'; $('stage').after(el); }
    if (el._k === k) return; el._k = k; el.className = v ? 'e' + p.fek : ''; el.style.opacity = v;
  },
  /* taches d'encre sur l'écran : elles coulent et s'effacent ; la route reste lisible au milieu */
  fxInk() {
    const p = this.player, v = Fun.active() && p.fun && !p.out && !p.finished ? Math.min(1, p.fnk / 2) : 0, k = Math.round(v * 20); let el = $('fxInk');
    if (!el) { if (!k) return; el = document.createElement('div'); el.id = 'fxInk'; el.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i>'; document.body.appendChild(el); } if (el._k !== k) { el._k = k; el.style.opacity = k / 20 * (this.profile.opt.motion ? 0.55 : 0.92); el.className = k ? 'on' : ''; }
  },

  /* ---------- à l'écran : l'objet et le pouvoir, deux boutons ronds ---------- */
  fxHud() {
    this.fxLines(); this.fxInk(); this.fxEcran(); Idees.hud(this); let el = $('fxHud'); const p = this.player, on = Fun.active() && p.fun && (this.race.state === 'green' || this.race.state === 'countdown') && !p.finished && !p.out;
    if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'fxHud'; el.innerHTML = '<div class="fxb" data-fx="it"><i></i><small></small></div><div class="fxb" data-fx="pw"><i></i><small></small></div>'; el.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('[data-fx]'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (b.dataset.fx === 'it') this.boost(); else Fun.usePower(this.player); }); document.body.appendChild(el); }
    const pw = Fun.powerOf(p), B = on ? Idees.touche(p) : null, g = Math.round(p.fpw * 24), it = B ? '#' + B.k : p.fit + (p.fic > 1 ? '×' + p.fic : ''), k = on ? it + '|' + g + '|' + pw + '|' + (p.fsh > 0 ? 1 : 0) : ''; if (el._k === k) return; const was = el._k; el._k = k; el.className = on ? 'on' : ''; if (!on) return;
    const [a, b] = el.children, I = B || FUN_ITEMS[p.fit], P = FUN_POWERS[pw], W = (was || '').split('|'), key = (x) => (Input.state.touch ? '' : Input.state.pad ? (x === 'boost' ? 'X' : 'L3') : Input.keyLabel(x));
    if (!was || W[0] !== it) { a.className = 'fxb' + (I ? ' full' : ''); a.style.setProperty('--fc', I ? I.col : '#8b94a3'); a.firstChild.innerHTML = B ? B.art : I ? FUN_ART[p.fit] : FUN_ART.none; a.dataset.n = !B && I ? T(I.n) + (p.fic > 1 ? ' ×' + p.fic : '') : ''; a.lastChild.textContent = I ? key('boost') : ''; }
    if (!was || W[2] !== pw) { b.style.setProperty('--fc', P.col); b.firstChild.innerHTML = FUN_ART[pw]; }
    b.style.setProperty('--g', g / 24 * 100 + '%'); b.className = 'fxb pw' + (p.fpw >= 1 ? ' full' : ''); b.lastChild.textContent = p.fpw >= 1 ? key('horn') : '';
  }
});
/* dessins des objets et des pouvoirs (faits pour le jeu, 24 × 24) */
const FUN_ART = (() => {
  const S = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">' + d + '</svg>';
  const star = '<path d="M12 2l2.6 6.2 6.7.5-5.1 4.4 1.6 6.5L12 16.1l-5.8 3.5 1.6-6.5L2.7 8.7l6.7-.5z"/>';
  return {
    propre: S('<path d="M12 3a9 9 0 0 0-7.800 13.500l2.600-1.500A6 6 0 1 1 18 12h-3l4.500 5L24 12h-3a9 9 0 0 0-9-9z"/><path d="M8 13l3 3 5-6-1.800-1.500L11 12.600 9.500 11z"/>'),
    double: S('<path d="M12 2l6 6h-3.500v3h-5V8H6zM12 11.500l6 6h-3.500V21h-5v-3.500H6z"/>'),
    ailes: S('<path d="M12 4l2 6 9-3-2 5-7 2-1 6h-2l-1-6-7-2-2-5 9 3z"/>'),
    eclair: S('<path d="M13 2L5 13h5l-1 9 9-12h-5z"/><path d="M3 4l17.500 17.500" stroke="#10141b" stroke-width="2.500"/>'),
    aspire: S('<path d="M2 5c9-2 14 1 14 4s-5 3-6 1M2 12h17M2 19c9 2 14-1 14-4s-5-3-6-1" fill="none" stroke="currentColor" stroke-width="2.400"/><path d="M18 8l5 4-5 4z"/>'),
    epaule: S('<path d="M8 5h8v14H8zM6 9L1 12l5 3zM18 9l5 3-5 3z"/>'),
    glisse: S('<path d="M4 21C4 12 8 7 16 7V3l6 6-6 6v-4c-5 0-8 3-8 10z"/>'),
    repare: S('<path d="M21 6.500l-3.500 3.500-3.500-3.500L17.500 3A6 6 0 0 0 10 10.500L2.500 18 6 21.500l7.500-7.500A6 6 0 0 0 21 6.500z"/>'),
    lumiere: S('<path d="M12 12L2 10.500 12 12 2 13.500zM12 12L5 3l7 9-7 9zM12 12l10-1.500v3zM12 12l7-9-3 9 3 9z"/><circle cx="12" cy="12" r="3"/>'),
    chaine: S('<path d="M1 9h5v6H1zM8 9h5v6H8z"/><path d="M14 6l9 6-9 6z"/>'),
    deballe: S('<path d="M2 3h9v4H2zM13 9h8v4h-8zM4 9h7v7H4zM13 15h8v6h-8zM2 18h9v3H2z"/>'),
    toupie: S('<path d="M12 2v3M4 8h16l-7 13h-2zM5 5.500h14V7H5z" stroke="currentColor" stroke-width="1.500"/>'),
    fumee: S('<circle cx="8" cy="15" r="5"/><circle cx="15" cy="14" r="6"/><circle cx="11" cy="8" r="5"/>'),
    rebond: S('<path d="M2 20c1-9 5-9 6 0 1-12 6-12 7 0 1-16 6-16 7-16" fill="none" stroke="currentColor" stroke-width="2.600"/>'),
    souffle: S('<path d="M22 12l-8-7v4H9v6h5v4zM7 7H1v2h6zM6 11H2v2h4zM7 15H1v2h6z"/>'),
    geyser: S('<path d="M10 21V10C10 5 4 5 4 10H2C2 2 10 2 12 6c2-4 10-4 10 4h-2c0-5-6-5-6 0v11zM4 19h16v3H4z"/>'),
    planeur: S('<path d="M1 9c7-5 15-5 22 0l-2 2c-6-3-12-3-18 0zM11 10h2v8h-2zM8 18h8v3H8z"/>'),
    petit: S('<path d="M2 4h20v6H2zM9 16h6v4H9z"/><path d="M1 18h6M17 18h6" stroke="currentColor" stroke-width="2"/>'),
    passage: S('<path d="M2 20V12a10 10 0 0 1 20 0v8h-5v-8a5 5 0 0 0-10 0v8z"/>'),
    tornade: S('<path d="M2 3h20v3H2zM5 8h15v3H5zM8 13h9v3H8zM11 18h4v3h-4z"/>'),
    klaxon: S('<path d="M2 9h5l8-6v18l-8-6H2z"/><path d="M18 8c2 2 2 6 0 8M20.500 5c3.500 4 3.500 10 0 14" fill="none" stroke="currentColor" stroke-width="2"/>'),
    herbe: S('<path d="M3 21C3 13 5 8 2 4c6 3 6 9 6 12 0-6 2-11 6-14-3 5-2 9-2 13 1-4 4-8 9-9-4 4-5 9-5 15z"/>'),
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
  'Tranquille': 'Relaxed', 'Rapide': 'Fast', 'Folle': 'Crazy', 'Vitesse': 'Speed', 'Pesanteur': 'Gravity', 'Normale': 'Normal', 'Réduite : comme sur la Lune': 'Low: like on the Moon',
  'Adversaires au volant de': 'Opponents drive', 'Toutes les voitures': 'Every kind of car', 'La même que moi': 'The same as me',
  'Modes fun': 'Fun modes', 'Course fun': 'Fun race', 'COURSE FUN': 'FUN RACE', 'Toutes les voitures, des objets, des sauts': 'Every car, items and jumps',
  'N\'importe quelle voiture, des objets à lancer, des tremplins, un pouvoir pour chacune.': 'Any car, items to throw, ramps, and a power for each one.',
  '{n} voitures · environ 3 min': '{n} cars · about 3 min', 'Prends les boîtes, dérape, saute, et joue ton pouvoir quand il est prêt.': 'Grab the boxes, drift, jump, and use your power when it is ready.', 'Son pouvoir : {n}': 'Its power: {n}',
  'Turbo': 'Turbo', 'Bouclier': 'Shield', 'Banane': 'Banana', 'Missile': 'Missile', 'Ressort': 'Spring', 'Éclair': 'Lightning', 'Potion géante': 'Giant potion',
  'Turbo propre': 'Clean turbo', 'Un turbo de six secondes, tant que tu ne touches rien ni personne': 'A six-second turbo, as long as you touch nothing and nobody', 'Turbo propre perdu': 'Clean turbo lost',
  'Double saut': 'Double jump', 'Un saut, puis un deuxième en l\'air quand tu rappuies': 'One jump, then a second one in mid-air when you press again',
  'Ailes dépliées': 'Open wings', 'Tu planes trois secondes au-dessus de tout le monde': 'You glide over everyone for three seconds',
  'Coupe-moteur': 'Engine cut', 'Un éclair coupe le moteur de tes voisins': 'A bolt cuts your neighbours\' engines', 'Moteur coupé !': 'Engine cut!',
  'Aspiration géante': 'Giant slipstream', 'Ceux de devant te tirent vers eux pendant six secondes': 'The cars ahead pull you along for six seconds',
  'Coup d\'épaule': 'Shoulder barge', 'Tu envoies valser ceux qui roulent à côté de toi': 'You send the cars beside you flying', 'Poussé !': 'Pushed!',
  'Glisse parfaite': 'Perfect slide', 'Six secondes où chaque glissade donne tout de suite le plus gros turbo': 'For six seconds every slide gives the biggest turbo at once',
  'Réparation éclair': 'Flash repair', 'Tout est réparé, et rien ne te touche pendant quatre secondes': 'Everything is fixed, and nothing can hurt you for four seconds',
  'Vitesse lumière': 'Light speed', 'La route défile toute seule, deux secondes et demie à une vitesse absurde': 'The road drives itself, two and a half seconds at an absurd speed',
  'Poussée en chaîne': 'Chain push', 'Un turbo pour toi et pour toute la file qui te colle': 'A turbo for you and the whole line stuck to you',
  'Grand déballage': 'Big unloading', 'Sept caisses tombent de la benne d\'un coup': 'Seven crates fall off the back at once', 'Une caisse ! Tu pars en toupie': 'A crate! You spin out',
  'Toupie': 'Spinning top', 'Tu tournes sur toi-même et tu repousses tout le monde': 'You spin on the spot and push everyone away',
  'Fumée noire': 'Black smoke', 'Un nuage noir bouche la vue de ceux qui te suivent': 'A black cloud blinds the cars behind you', 'De la fumée plein les yeux !': 'Smoke in your eyes!',
  'Méga rebond': 'Mega bounce', 'Quatre rebonds, et chacun fait trembler le sol autour de toi': 'Four bounces, and each one shakes the ground around you', 'Le sol a tremblé !': 'The ground shook!',
  'Souffle arrière': 'Back blast', 'Ton souffle repousse ceux de derrière et te lance en avant': 'Your blast pushes back those behind and launches you forward',
  'Geyser de boue': 'Mud geyser', 'Un geyser envoie en l\'air ceux qui te précèdent': 'A geyser throws the cars ahead into the air', 'Un geyser de boue !': 'A mud geyser!',
  'Aileron planeur': 'Glider wing', 'Un bond, puis une longue descente en planant, le temps de faire des figures': 'A leap, then a long glide down, with time for tricks',
  'Passe-dessous': 'Underpass', 'Minuscule mais rapide : tu passes sous les autres': 'Tiny but quick: you drive under the others',
  'Passage caché': 'Hidden passage', 'Tu plonges sous la route et tu ressors plus loin': 'You dive under the road and come out further on',
  'Tornade': 'Tornado', 'Elle part devant toi et soulève tout ce qu\'elle touche': 'It runs ahead of you and lifts whatever it touches', 'Emporté par la tornade !': 'Swept up by the tornado!',
  'Klaxon géant': 'Giant horn', 'Tout le monde s\'écarte devant toi': 'Everyone moves out of your way', 'Blindé ! Tu rebondis dessus': 'Armoured! You bounce off', 'Dix secondes sans rien craindre, et qui te touche part en toupie': 'Ten seconds without fear, and whoever touches you spins out',
  'Jet d\'herbe': 'Grass jet', 'De l\'herbe plein l\'écran de ceux qui te suivent': 'Grass all over the screens of those behind', 'De l\'herbe plein l\'écran !': 'Grass all over your screen!', 'Aïe !': 'Ouch!',
  'Élan': 'Surge', 'Onde de choc': 'Shockwave', 'Géant': 'Giant', 'Grand bond': 'Big leap', 'Blindage': 'Armour', 'Fantôme': 'Ghost',
  'Un turbo de trois secondes': 'A three-second turbo', 'Tout le monde autour de toi part en toupie': 'Everyone around you spins out', 'Tu doubles de taille et tu écrases les autres': 'You grow huge and squash the others',
  'Un saut immense, et le temps de faire des figures': 'A huge jump, with time for tricks', 'Tu passes à travers tout pendant six secondes': 'You pass through everything for six seconds',
  'Un missile arrive derrière toi !': 'A missile is coming from behind!', 'Banane ! Tu pars en toupie': 'Banana! You spin out', 'Touché par un missile !': 'Hit by a missile!', 'Onde de choc !': 'Shockwave!', 'Écrasé !': 'Squashed!', 'Éclair : te voilà minuscule !': 'Lightning: you are tiny now!',
  'Géant : même pas mal !': 'Giant: that did not hurt!', 'Bouclier : objet bloqué !': 'Shield: item blocked!', 'Ton objet t\'a protégé !': 'Your item protected you!', 'Touché : {n} !': 'Hit: {n}!',
  'touche {k}': 'press {k}', 'le bouton rond': 'the round button', 'le stick gauche': 'the left stick',
  'Réception ratée !': 'Bad landing!', '{n} figures : gros turbo !': '{n} tricks: big turbo!', 'Figure réussie : turbo !': 'Trick landed: turbo!'
});

'use strict';
/* =====================================================================
   8. IA DES ADVERSAIRES
   Chaque pilote : une ligne (écart latéral visé) suivie en « pure pursuit », une vitesse cible calculée
   d'après la courbure à venir et l'adhérence de SA voiture, un contrôle de distance derrière la voiture
   qui précède, et des décisions de dépassement / blocage. Aucune triche : mêmes commandes que le joueur.
   ===================================================================== */
const LIVERIES = [   // [carrosserie, accent, numéro, nom] — pilotes fictifs
  [0xd62828, 0xffffff, 3, 'Dalton'], [0x1d4ed8, 0xffd23f, 5, 'Reyes'], [0x0f9d58, 0xffffff, 7, 'Voss'], [0xf97316, 0x111827, 8, 'Keller'],
  [0x7c3aed, 0xfde047, 9, 'Moreau'], [0xe11d48, 0x111827, 11, 'Tanaka'], [0xffffff, 0xd62828, 12, 'Brunel'], [0x111827, 0xf97316, 14, 'Okafor'],
  [0x06b6d4, 0xffffff, 17, 'Lindqvist'], [0x84cc16, 0x111827, 18, 'Rossi'], [0xec4899, 0xffffff, 19, 'Navarro'], [0x2563eb, 0xffffff, 20, 'Kowalski'],
  // lot 10 (plan 2027) : le n° 12 s'appelait Brandt, comme Téo Brandt, le rival de l'histoire ; il devient Brunel
  [0x16a34a, 0xfde047, 21, 'Sutter'], [0xdc2626, 0xfde047, 22, 'Marchetti'], [0x9333ea, 0xffffff, 23, 'Hollis'], [0xf59e0b, 0x1e293b, 38, 'Durand'],
  [0x0ea5e9, 0xf97316, 42, 'Petrov'], [0xb91c1c, 0xffffff, 43, 'Quinn'], [0x14b8a6, 0x111827, 48, 'Ibarra'], [0x64748b, 0xfde047, 77, 'Fontaine'],
  [0x1e3a8a, 0xef4444, 88, 'Whitaker'],
  [0xa16207, 0xffffff, 1, 'Lambert'], [0x0d9488, 0xfde047, 2, 'Sato'], [0x9333ea, 0xffffff, 4, 'Novak'], [0xdc2626, 0x0f172a, 6, 'Ferreira'],
  [0x16a34a, 0xffffff, 10, 'Holm'], [0xf59e0b, 0x1e293b, 13, 'Duarte'], [0x3b82f6, 0xf8fafc, 15, 'Kaur'], [0x475569, 0xfacc15, 16, 'Becker'],
  /* invités des grands plateaux (jusqu'à 36 voitures, volet D) : numéros et noms à eux, hors championnat */
  [0x0ea5e9, 0xffffff, 31, 'Vidal'], [0xdc2626, 0x111827, 25, 'Kane'], [0x65a30d, 0xffffff, 26, 'Roux'], [0x7c2d12, 0xfde68a, 27, 'Baker'],
  [0x155e75, 0xa5f3fc, 28, 'Lind'], [0x9d174d, 0xffffff, 29, 'Sora'], [0x365314, 0xd9f99d, 30, 'Fenn']
];
function mulberry32(a) {
  return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hex6 = (n) => '#' + n.toString(16).padStart(6, '0');

/* audit 8 : temps de réaction au départ, comme un pilote : 0,16 à 0,38 s, et 6 % de départs ratés (0,7 à 0,9 s) ; un seul tirage, pour
   ne pas décaler les autres tirages de AI.make (avant : 0,1 à 0,5 s, 0,1 s étant plus rapide qu'un humain) */
const reactOf = (r) => 0.16 + 0.22 * r + (r > 0.94 ? 0.3 + (r - 0.94) * 4 : 0);
const AIProg = { v: 0, g: 0, a: 0, b: 0, seed: 0, drivers: null, tr: null };   // seed ≠ 0 (carrière) : chaque pilote adverse garde le même niveau et la même agressivité toute la carrière   // les adversaires progressent d'une course à l'autre (fixé par Game.startRace)
const AI = (() => {
  const T = Track, tmp = {};
  const LANE_W = 3.2;
  const latV = (o) => o.vx * Math.cos(o.pj.th) - o.vz * Math.sin(o.pj.th);          // vitesse en travers de la piste (+ : vers les lat croissantes)
  const ONE_MOVE = new Set(['gp', 'fesp', 'fe']);          // refonte R13 : en Grand Prix, en Formule Espoirs et en Formule électrique, un seul changement de direction pour défendre
  let LANE_MIN = -T.HW + 2.6, LANE_MAX = T.HW - 2.6;
  const NEARK = 0.3;
  let LINE_TW = 1;                                                            // poids de la ligne de course sur ce circuit (lot 7) : 1 en circuit, moins sur ovale (les couloirs restent)
  const smart = () => LINE_TW > 0.5;                                          // attaque « au bon moment » (voir control) partout, sauf sur les superspeedways, où tout le peloton roule à fond dans l'aspiration
  const sync = () => { LANE_MIN = -T.HW + 2.6; LANE_MAX = T.HW - 2.6; Line.ensure(); LINE_TW = !Line.ovalish() ? 1 : T.lieuId === 'super' || T.R1 >= 300 ? 0.15 : 0.75; };          // ovale : on court en couloirs, la ligne ne fait que tirer un peu vers le bas du virage      // à rappeler quand la largeur de piste change (Game.setTrack)
  const _aiPerf = { vMax: 0, accel: 0, grip: 0, brake: 0 };
  /* R13 : relevé des comportements de la course (banc ai-bench.js) : plongeons, croisements, défenses, lever de pied (s), arrêts qui tentent l'undercut et arrêts pour le couvrir */
  const aiSt = (G) => G.stats.ai || (G.stats.ai = { dive: 0, xo: 0, block: 0, blockIn: 0, coast: 0, uc: 0, cover: 0, feint: 0 });
  const gripOf = (car) => carPerf(car, _aiPerf).grip * (car.sol ? car.sol.grip : car.surface === 0 ? 1 : car.surface === 1 ? PH.gripApron : PH.gripGrass);

  /* personnalité + (optionnel) caractéristiques mécaniques ; le joueur en pilotage auto garde sa voiture */
  function make(car, rng, gridLat, perf) {
    sync();                                                                   // circuit changé sans passer par Game.setTrack : couloirs et ligne à jour (rien n'est recalculé sinon)
    let skill = rng(); const ar = rng();     // l'ordre des tirages reste inchangé : mêmes courses pour la même graine
    const DRV = AIProg.drivers && AIProg.drivers[car.id];
    if (DRV) skill = DRV.skill; else if (AIProg.seed) skill = Career.skillOf(AIProg.seed, car.id);
    const tb = DRV && AIProg.tr && AIProg.tr[car.tm] != null ? AIProg.tr[car.tm] - 0.6 : 0;      // force de l'écurie du pilote (car.tm : son écurie, posée par Game.startRace)
    if (perf && AIProg.equal) { const B = CFG.carBase; car.P.vMax = B.vMax; car.P.grip = B.grip; car.P.accel = B.accel; car.P.brake = B.brake; }      // hors carrière : même voiture pour tous, seul le pilotage diffère
    /* audit 8 (lot A4) : en carrière, la voiture d'une IA tient surtout de son écurie, un peu de son pilote. Avant, le talent changeait
       aussi la voiture (vitesse de pointe +3 m/s, adhérence +1,2, accélération +1, freins +3 du plus faible au meilleur), et la force de
       l'écurie presque pas : de la plus rapide à la plus lente, 6 à 11 % d'écart au tour seul en piste (Grand Prix : 10,6 %), contre
       1,5 à 2 % en F1. Le talent compte maintenant pour 15 % de l'ancien effet ; l'écurie compte autant que pour le joueur (Meta.TBK).
       La voiture d'un pilote moyen part de ta voiture de base (CFG.carBase, avant tes améliorations) : en début de carrière, AIProg retire
       1 m/s de pointe et 0,2 d'accélération, puis les adversaires progressent de course en course. Avant, elle avait déjà 0,4 d'adhérence
       et 1 de freinage de plus que la tienne (les moins bons pilotes avaient moins, la voiture suivait le talent) : en début de carrière,
       toutes les IA avaient une meilleure voiture que toi. Deux coéquipiers ont donc la même voiture, toi compris tant que tu n'as rien
       acheté au garage */
    else if (perf) { const u = 0.15 * (skill - 0.5), B = CFG.carBase; car.P.vMax = B.vMax + 1 + 3 * u + AIProg.v + tb * Meta.TBK.vMax; car.P.grip = B.grip + 1.2 * u + AIProg.g + tb * Meta.TBK.grip; car.P.accel = B.accel + 0.2 + u + AIProg.a; car.P.brake = B.brake + 3 * u + AIProg.b; }
    if (perf) { car.P.wear = CFG.carBase.wear; car.P.draftK = 1; car.P.armor = CFG.carBase.armor; }          // plan 2027, lot 2 : remis à la base à chaque course (avant, ils se multipliaient d'une course à l'autre : en GT usure ×1,05 et aspiration ×0,7, en karting dégâts ×0,5 à chaque nouvelle course)
    car.ai = {
      skill, trait: DRV ? DRV.trait : null, car, aggr: clamp((DRV ? DRV.aggr : 0.2 + 0.75 * (AIProg.seed ? Career.aggrOf(AIProg.seed, car.id) : ar)) + (DRV ? TRAITS[DRV.trait].aggr : 0), 0.05, 1), baseLat: clamp(gridLat + (rng() - 0.5) * 2, LANE_MIN, LANE_MAX), lat: car.pj.lat,
      wob: 0.5 + rng() * 0.8, ph: rng() * 6.283, mode: 'follow', cool: 7, block: 0, blockCool: 8 + rng() * 4,
      passTarget: null, passSide: 1, passT: 0, react: reactOf(rng()), rec: false, recT: 0, recDir: 1, stuckT: 0, backT: 0
    };
    // lot 7 : ligne de course. Plus le pilote est bon, plus il la suit fidèlement ; un petit écart personnel (sans nouveau tirage : mêmes courses pour la même graine)
    const A = car.ai;
    /* refonte R13 : chaque pilote a un style, même hors carrière (agressif, prudent, régulier, irrégulier, défenseur, roi de la pluie…),
       sans tirage de plus. Seulement les voitures de la grille (perf) : pas le joueur en pilotage auto, ni le tour de référence (15c-rules.js).
       Lot 4 de la refonte : style et agressivité tiennent au pilote (son numéro d'ordre), les mêmes à chaque course. Avant, ils étaient
       retirés au sort à chaque départ : le même nom était prudent un jour et agressif le lendemain. Le nombre d'or répartit l'agressivité
       également, quel que soit le plateau (tirée par hash2, la moyenne montait de 0,1) */
    if (!A.trait && perf && car !== Game.player) { A.trait = TRAIT_IDS[(car.id * 7 + 3) % TRAIT_IDS.length]; A.aggr = clamp((AIProg.seed ? A.aggr : 0.2 + 0.75 * ((car.id * 0.618034) % 1)) + TRAITS[A.trait].aggr, 0.05, 1); }
    A.foe = -1; A.revenge = 0; A.mem = 0; A.memOn = false; A.hitT = -99; A.ram = A.ramT = 0;          // rancune (Humeur, en bas de ce fichier)
    A.lapK = 1; A.lapSeen = null; A.press = 0; A.dive = false; A.xoT = 0; A.xoBy = null; A.mvFol = null; A.mvT = -99; A.blockD = 0; A.lockT = 0; A.nbD = null;
    if (A.trait === 'start') A.react = Math.max(0.13, A.react * 0.75);          // « Bon départ » : réagit vite aux feux (audit 8 : 0,13 s au mieux, un très bon réflexe humain ; avant ×0,4, jusqu'à 0,06 s)
    tune(A); A.lw = 0; A.lsS = null; A.lsL = 0;
  }
  /* audit 8 (lot A4) : fidélité à la ligne et écart personnel, déduits du talent. AI.control les recalcule dès que le talent change après
     la création de l'IA (grille de la course rapide triée par talent, pilotes des modes histoire, consignes de course, pilotage auto…).
     Avant, la voiture gardait la trajectoire de son talent de départ : en course rapide, le talent affiché ne disait presque plus rien
     de son rythme (corrélation entre le talent et le tour seul en piste : 0,23) */
  /* refonte 2027 (QCM ia-9 : « qu'on ne les distance pas hyper facilement même avec une meilleure voiture ») : dans chaque grille, un pilote sur cinq (trois au
     moins) est vraiment rapide, au lieu d'un ou deux au hasard. Les meilleurs le restent, seul leur écart se resserre ; les autres ne changent pas */
  function front(cars) {
    const L = cars.filter((c) => c.ai && c !== Game.player).sort((a, b) => b.ai.skill - a.ai.skill), n = Math.min(L.length, Math.max(3, Math.round(L.length / 5)));
    for (let i = 0; i < n; i++) { const A = L[i].ai, s = 0.98 - 0.07 * i / Math.max(1, n - 1); if (A.skill < s) { A.skill = s; tune(A); } }
  }
  function tune(A) { const skE = paceSk(A); A.lineK = clamp(0.72 + 0.28 * skE, 0, 1); A.lOff = (((A.ph * 7.31) % 1) - 0.5) * 1.4 * (1 - skE); A.skT = A.skill; }

  /* lot 7 : fidélité à la ligne = talent du pilote × niveau des adversaires (Diff.line) ; le mode Réaliste ajoute un cran */
  const lineOf = (ai) => clamp(ai.lineK * (Diff.line + (Phys.real ? 0.12 : 0)), 0, 1);
  /* audit 8 (lot A4) : le talent qui fait le rythme (marge de virage, fidélité à la ligne et freinage qui en dépend, écart de ligne),
     resserré vers le haut. Mesuré au tour seul en piste, même voiture, talent 0,05 contre 0,9 : 5,4 % d'écart en Grand Prix (Routes),
     2,9 % en kart, 4,2 % en stock-car, alors qu'une grille de F1 tient en 1,5 à 2 %, surtout par les voitures. À 15 % de l'effet :
     0,8 % en Grand Prix, 0,4 % en kart, 0,6 % en stock-car ; l'écurie fait le reste. Le talent 1 garde son rythme (celui que le lot A1
     a calé à moins de 1,5 % du tour optimal, et celui du tour de référence des qualifications) : ce sont les pilotes moyens et les
     débutants qui se rapprochent. L'ordre des talents reste le même, et les erreurs, l'agressivité, les dépassements et la régularité
     suivent toujours le talent entier */
  const paceSk = (ai) => 1 - 0.22 * (1 - (ai.skill == null ? 0.5 : ai.skill));          // volet C : talent un peu moins compressé (0,15 → 0,22)
  /* audit 8 (lot A) : vitesse d'où l'on peut freiner jusqu'à lim sur d mètres, au freinage ab (celui de la vitesse actuelle v0). Avec l'appui,
     le freinage faiblit en ralentissant (il suit aeroF, linéaire en v²) : solution exacte de dv²/ds = −2·B0·(c + a·v²/4900).
     Avant : freinage constant, juste à basse vitesse, trop optimiste en fin de freinage pour une voiture à ailerons */
  function brakeFrom(lim, ab, a, v0, d) {
    if (!a || d <= 0) return Math.sqrt(lim * lim + 2 * ab * d);
    const B0 = ab / aeroF(a, v0), c = 1 - AERO_REF * a, q = a / 4900;
    return Math.sqrt(Math.max(lim * lim, ((c + q * lim * lim) * Math.exp(2 * B0 * q * d) - c) / q));
  }
  /* part du freinage encore possible quand le virage prend la part u de l'adhérence latérale (ellipse de 05-car.js) */
  const ellipseK = (v, qg, a) => { if (!(qg > 0)) return 1; const u = v * v * qg / (a ? aeroF(a, v) : 1); return u >= 0.99 ? 0.15 : Math.max(0.15, Math.min(1, Math.sqrt((1 - u * u) / 0.45))); };
  const _slL = new Float64Array(32), _slQ = new Float64Array(32);
  /* vitesse max tenable d'ici ~260 m : limite d'adhérence dans chaque virage à venir, avec anticipation du freinage */
  function speedLimit(car, latT) {
    const ai = car.ai, g = gripOf(car), s = car.pj.s, lo = lineOf(ai), ab = Math.max(4, Math.min(0.95, (0.64 + 0.29 * lo) * (ai.dive ? 1.02 + 0.05 * ai.aggr : 1)) * _aiPerf.brake) * (T.dirt ? 0.88 : 1) * (ai.trait === 'agg' ? 1.03 : ai.trait === 'cal' ? 0.97 : 1);
    /* audit 8 (lot A) : freinage prévu de 73 % (débutant, niveau facile) à 93 % (meilleur pilote, niveau 100) du freinage de la voiture.
       Avant : 53 à 83 %, et un plafond en lo² qui le ramenait à 61 % au niveau Normal (l'IA commençait à freiner 20 à 30 m trop tôt) */
    /* freinage anticipé selon SA voiture et la piste (avant : 12 m/s² pour toutes) ; lot 7 : un bon pilote, à haut niveau, freine plus fort et plus tard ;
       R13 : plafond de 19 m/s² levé avec l'engagement (une Grand Prix freine à 50 m/s² : l'IA freinait 2,5 fois trop tôt), plongeon au freinage
       pour dépasser, l'agressif freine plus tard et le prudent plus tôt */
    /* audit 8 (lot A4) : k, sur la ligne, suit le talent resserré (paceSk) ; kOff, hors de la ligne (couloir, dépassement, trafic), le talent
       entier : se battre roue contre roue, c'est là que les pilotes se distinguent. Avec le talent resserré partout, tout le milieu du
       plateau roulait hors ligne avec la marge des meilleurs : banc des courses, 6,1 contacts et 10,6 chocs contre le mur par course au
       lieu de 4,2 et 4,0 (sur ovale, des dépassements par l'extérieur finissaient dans le mur) */
    const kB = CFG.ai.pace * Diff.pace * Meta.paceMul(ai, Game) * (T.dirt ? 0.93 : 1) * (ai.lapK || 1), k = (0.932 + 0.068 * paceSk(ai) + 0.01 * ai.aggr) * kB, kOff = (0.932 + 0.068 * (ai.skill == null ? 0.5 : ai.skill) + 0.01 * ai.aggr) * kB;          // terre battue : marge, la voiture glisse ; écart de rythme selon le talent élargi (audit 6 : 5 % -> 6,8 %) ; R13 : lapK, rythme du tour
    let best = 1e9; const rMin = (T.def && T.def.aiR) || 40;          // épingles et angles de rue (circuits OVALIA 3) : le vrai rayon compte
    const a = car.P.aero || 0, gf = g / (_aiPerf.bankK || 1), g0 = a ? gf / aeroF(a, car.vf) : gf, rb = Phys.bank && !car.fun;          // appui : l'adhérence du virage dépend de la vitesse à laquelle on le prendra ; dévers (Réaliste) : celui du virage visé, pas celui d'ici
    /* lot 7 : le chemin suivi mélange la ligne de course (poids lw, avec mon petit écart personnel) et mon couloir ;
       sa courbure est le même mélange. Puis mon écart actuel à ce chemin (trafic) décale le tout, comme un couloir */
    /* lot 7 : sur la ligne, la voiture frôle le bord : la marge de virage ne dépasse jamais ce que les pneus donnent (au niveau 100, k valait 1,055,
       soit 11 % d'accélération latérale de plus que possible ; en couloir, l'ancien réglage reste) */
    /* audit 8 (lot A) : sur la ligne, la marge suit le niveau et le talent : 1,03 pour le meilleur pilote au niveau 100 (la voiture s'arrondit un
       peu, la largeur de la piste le permet : tour optimal à 0,1-1 % près, sans sortir des limites), 1,005 au niveau Normal, 0,96 pour un
       débutant au niveau Facile. Avant : 0,94 pour tous dès le niveau Facile (k plafonné), si bien que la difficulté ne changeait rien en
       virage ; avec l'appui, cette marge coûtait 9 % de vitesse au sommet des virages rapides */
    const kLine = lerp(kOff, Math.min(1.05, 1.03 - (1.055 - k) * 0.45), ai.lw || 0);
    const abL = ai.leadAB && ai.leadAB < ab ? ai.leadAB : ab; ai.abUsed = abL;          // collé derrière une voiture sur la même trajectoire : on ne freine pas plus tard qu'elle
    ai.abK = abL / Math.max(1, _aiPerf.brake);          // part du freinage prévue (lot 7 : le régulateur freine d'emblée à ce niveau)
    /* écart mesuré depuis la position RÉELLE de la voiture : élargie en sortie, elle doit lever le pied, pas accélérer ; un chemin qui sortirait
       de la piste est ramené au bord, dont le rayon (couloir) est plus serré que celui de la ligne */
    const lw = Line.ready ? ai.lw : 0, lane = ai.lane != null ? ai.lane : latT, off = ai.lOff || 0, WL = Math.max(Line.W, LANE_MAX), WE = Math.max(WL, T.HW - 0.9);
    const tgt0 = lane + lw * (Line.latAt(s) + off - lane), bLo = ai.bLo == null ? -99 : ai.bLo, bHi = ai.bHi == null ? 99 : ai.bHi, bD = ai.bD || 0, dX = lw > 0.02 ? car.pj.lat - clamp(tgt0, bLo, Math.max(bLo, bHi)) : 0, DS = lw > 0.02 ? 10 : 20;          // R13 : pas de 10 m sur la ligne (avec 20 m, la consigne tombait par marches au freinage fort, l'IA freinait en braquant)
    const NS = Math.floor(260 / DS) + 1, LM = _slL, QG = _slQ, pl = car.pull || 0;
    for (let i = 0; i < NS; i++) {
      const d = i * DS; let r, qN = 0, latE = latT; LM[i] = 1e9; QG[i] = 0;
      if (lw > 0.02) {
        const kl = Line.kapAt(s + d, true), kc = T.curvAt(s + d), raw = lane + lw * (Line.latAt(s + d) + off - lane), held = d <= bD && (raw < bLo || raw > bHi), latF = (held ? clamp(raw, bLo, Math.max(bLo, bHi)) : raw) + (Math.abs(dX) > 1.5 ? dX * Math.max(0, 1 - d / (1.5 * car.vf + 10)) : dX); latE = latF;          /* held : la voisine me tient hors de la ligne, je roule à côté d'elle, en couloir */
        let q;
        if (held) q = kc / Math.max(0.2, 1 - kc * clamp(latF, -WE, WE));
        else if (Math.abs(latF) > WE && latF * kc < 0) q = kc / Math.max(0.2, 1 - kc * clamp(latF, -WE, WE));          // R13 : seulement au bord extérieur de la piste (le chemin en sortirait) ; avant : dès la largeur de la ligne et des deux côtés, d'où des chutes de 6 m/s de la consigne en 5 m à l'entrée des épingles
        else { const kL = kl / Math.max(0.2, 1 - kl * off), kC = kc / Math.max(0.2, 1 - kc * lane); q = lw * kL + (1 - lw) * kC; q = q / Math.max(0.2, 1 - q * clamp(dX, -1.5, 1.5)); const kn = Line.kapAt(s + d); qN = lw * kn / Math.max(0.2, 1 - kn * off) + (1 - lw) * kC; }          // avant : à 1,4 m à l'intérieur de la ligne, l'IA comptait sur le rayon du bord intérieur (25 m au lieu de 43 m à Riviera) et freinait de 40 à 26 m/s
        if (Math.abs(q) < 1 / 3000) continue; r = 1 / Math.abs(q);
        if (!qN) qN = q;
      } else { r = T.cornerRadius(s + d, latT); if (r === Infinity) continue; qN = 1 / r; }       // rayon réel du couloir : virage à gauche ou à droite
      /* audit 8 (lot A4) : à moins de 3 m du bord extérieur d'un virage, jusqu'à 3 % de vitesse de virage en moins : plus de place pour
         s'arrondir (en dépassement par l'extérieur d'un ovale, braquage à fond contre le mur à 60 m/s) */
      /* roue contre roue (closeP) : 2,5 % de marge, pour garder son couloir au lieu de glisser dans celui de la voisine ; 5 % à l'intérieur avec une voisine à l'extérieur (outP), c'est elle qui paierait */
      const gb = rb ? g0 * Real.bankAt(g0, s + d) : g0, rr = Math.max(rMin, r), eO = latE * T.curvAt(s + d) < 0 ? clamp((Math.abs(latE) - (T.HW - 3)) / 2.5, 0, 1) : 0;
      /* audit 8 (lot E) : direction faussée par un choc (car.pull, 05-car.js : jusqu'à 22 % du volant) : dans les virages pris contre
         elle, même volant compensé (plus bas), la voiture ne tourne qu'à (1 − |pull|)^1,25 de sa rotation maximale ; on y prévoit moins
         d'adhérence (5 % de marge sur ce que les pneus laissent). Avant : prévue comme une voiture saine, elle partait large */
      const pK = pl && T.curvAt(s + d) * pl < 0 ? Math.min(1, 1.05 * Math.pow(1 - Math.min(0.5, Math.abs(pl)), 1.25)) : 1;
      LM[i] = cornerSpeed(Math.min(kLine, bD > 0 && d <= bD ? 0.99 : 9) * (ai.outP && !finesse(car) ? 0.965 : ai.closeP ? 0.975 : 1) * (LINE_TW < 1 ? 0.975 : 1) * (1 - 0.03 * eO), gb * pK, a, rr); QG[i] = Math.abs(qN) / (gb * pK);          // QG · v² / aeroF : part de l'adhérence latérale prise par le virage à cette vitesse (courbure à ce point, sans la fenêtre de 20 m de la vitesse limite); LINE_TW < 1 : 2,5 % de marge en ovale, le mur est au bord (stock-cars de 1970 : 38 touchettes en huit courses, 11 avec)
    }
    /* audit 8 (lot A) : passe arrière, du plus loin au plus près. Freiner en tournant prend de l'adhérence latérale (ellipse, 05-car.js :
       sqrt(1 − 0,45·frein²)) : là où le virage a déjà commencé, le freinage possible baisse. Avant : freinage plein jusqu'au sommet, prévu
       comme en ligne droite ; l'IA freinait à fond en braquant, élargissait, puis levait le pied en sortie (GT · Collines : 176 km/h au lieu de 206) */
    const VP = ai.vp || (ai.vp = new Float32Array(32)); ai.vpD = DS; ai.vpN = NS; VP[NS - 1] = LM[NS - 1];          // vitesse prévue tous les DS mètres : sert à reconnaître une voiture qui freine normalement (voir danger, dans control)
    let vn = LM[NS - 1], bi = vn < 1e8 ? NS - 1 : -1;
    for (let i = NS - 2; i >= 0; i--) {
      let vb = 1e9;
      if (vn < 1e8) {
        const qg = Math.max(QG[i], QG[i + 1]);          // le tronçon prend la courbure la plus forte de ses deux bouts
        vb = brakeFrom(vn, abL * ellipseK(vn, qg, a), a, car.vf, DS);
        if (qg > 0) vb = brakeFrom(vn, abL * ellipseK(0.5 * (vn + vb), qg, a), a, car.vf, DS);          // charge latérale à la vitesse moyenne du tronçon
      }
      for (const q of T.sauts) { const e = T.wrapDelta(s + i * DS, q); if (e > -DS && e < 1.15 * vn) vb = vn; }          // envol : pas de freinage entre le décollage et la réception (rallycross des Sables à l'envers : un virage serré 30 m après la bosse, tout le plateau dans le mur)
      if (LM[i] <= vb) { vn = LM[i]; bi = i; } else vn = vb;
      VP[i] = vn;
    }
    ai.u0 = Math.abs(car.w * car.vf) / Math.max(1, g);          // part de l'adhérence latérale prise en ce moment (rotation réelle × vitesse ; avant le correctif, la courbure la plus forte des 20 m à venir : l'IA se croyait à la limite et ne freinait plus qu'à 30 %)
    if (bi < 0) { ai.vcD = 0; ai.vcL = 0; return 1e9; }          // rien à freiner d'ici 260 m (avant : vcD et vcL gardaient la valeur d'un ancien virage)
    ai.vcD = bi * DS; ai.vcL = LM[bi];
    return Math.min(best, vn);
  }

  /* refonte 2027 (fil 1.2) : ce que coûte, en mètres, de quitter la ligne pour rouler entre lo et hi jusqu'au bout du prochain virage. Une attaque lancée
     avant un enchaînement rapide, du mauvais côté, coûtait 30 m à elle seule */
  const _keep = { vp: new Float32Array(32) };
  function pathLoss(car, lo, hi, D) {
    const ai = car.ai; if (!ai.vp || !Line.ready) return 0;
    const N = ai.vpN, DS = ai.vpD, k = _keep, v = Math.max(8, car.vf); k.vp.set(ai.vp); k.vcD = ai.vcD; k.vcL = ai.vcL; k.ab = ai.abUsed; k.abK = ai.abK; k.lo = ai.bLo; k.hi = ai.bHi; k.bD = ai.bD; k.u0 = ai.u0;
    ai.bLo = lo; ai.bHi = hi; ai.bD = D; speedLimit(car, ai.lat);
    let t = 0; if (ai.vpD === DS) for (let i = 0; i < N && i * DS <= D; i++) t += DS / Math.min(1.1 * v, Math.max(5, ai.vp[i])) - DS / Math.min(1.1 * v, Math.max(5, k.vp[i]));
    ai.vp.set(k.vp); ai.vpN = N; ai.vpD = DS; ai.vcD = k.vcD; ai.vcL = k.vcL; ai.abUsed = k.ab; ai.abK = k.abK; ai.bLo = k.lo; ai.bHi = k.hi; ai.bD = k.bD; ai.u0 = k.u0;
    return t * v;
  }

  /* la voiture o, à ds mètres devant, roule-t-elle à une allure normale pour cet endroit ? (au moins 70 % de celle que je prévois d'y avoir) */
  const normalPace = (ai, ds, vs) => { if (!ai.vp || vs < 12) return false; const i = Math.round(ds / ai.vpD); return i < ai.vpN && vs > 0.7 * ai.vp[i]; };

  /* marges qui se resserrent quand on roule au pas (sinon un peloton à l'arrêt ne pourrait jamais contourner un obstacle) */
  const finesse = (car) => Math.max(0, 1.9 - 2 * car.hw);          // voiture étroite (kart : 0,5 m de moins qu'une berline) : couloirs et écarts plus serrés ; avec ceux d'une berline, deux karts ne tenaient pas de front et personne ne doublait
  const laneWidth = (v) => clamp(2.5 + (v - 10) * 0.04, 2.5, LANE_W);
  function sideFree(G, car, lat, v, path) {
    const lw = laneWidth(v) + 0.3 - finesse(car), ahead = 12 + 0.4 * v, behind = 8 + 0.12 * v;
    for (const o of G.cars) {
      if (o === car || o.gone) continue;
      const ds = T.wrapDelta(o.pj.s, car.pj.s);
      if (ds > -behind && ds < ahead && Math.abs(o.pj.lat - lat) < lw) return false;
      if (path && ds > -behind && ds < 2) { const a = (o.pj.lat - car.pj.lat) * Math.sign(lat - car.pj.lat); if (a > 0.8 && a < Math.abs(lat - car.pj.lat) + lw) return false; }          // une voiture juste derrière, entre moi et le couloir visé : je lui couperais la route (elle touchait mon aile arrière, et les deux partaient dans le mur)
    }
    return true;
  }

  /* lot 7 : reste-t-il de la place à côté de tg, du côté sd, sur les 60 m à venir ? (une voiture qui suit sa ligne repart vers l'extérieur en sortie de virage) */
  function roomBy(tg, sd, poff, v) {
    const lw = tg.ai ? tg.ai.lw || 0 : 0.8; if (!Line.ready || lw < 0.3) return true;
    if (v != null && Math.abs(tg.vf || 0) < Math.min(12, 0.4 * v)) return true;          // audit 8 (lot E) : une voiture au ralenti ou arrêtée (moins de 40 % de ma vitesse) ne rejoindra pas sa ligne d'ici 60 m (avant : une épave au bord, « qui allait repartir vers l'intérieur », interdisait de l'éviter par là)
    for (let d = 20; d <= 60; d += 20) { const fut = tg.pj.lat + lw * (Line.latAt(tg.pj.s + d) - Line.latAt(tg.pj.s)); if (sd * (fut + sd * poff) > LANE_MAX + 0.6 + finesse(tg)) return false; }
    return true;
  }
  /* un freinage arrive : c'est là qu'une porte se ferme (un pilote fâché attend ce moment ; avant, il se décalait trop tôt en ligne droite, pour rien,
     perdait sa ligne et se faisait passer plus vite qu'un pilote calme) */
  const doorNear = (s, v) => Line.ready && Math.abs(Line.kapAt(s + clamp(1.2 * v, 30, 120), true)) > 1 / 150;
  const human = (G, o) => o === G.player || !o.ai;          // toi, l'ami en écran partagé ou un joueur en ligne
  const VB = { lo: 0, hi: 0 };          // place laissée par une barrière du circuit vivant
  function control(car, dt, G) {
    const ai = car.ai, pj = car.pj, R = G.race;
    if (ai && ai.skT !== ai.skill) tune(ai);          // audit 8 (lot A4) : talent changé depuis la création (voir tune)
    if (car.out || car.hs || car.gone) { car.thr = 0; car.brk = 0; car.steer = 0; return; }
    if (car.flip) { car.thr = 0; car.brk = 0; car.steer = 0; return; }
    const yellow = R.flag === 'yellow' || !!R.red;          // drapeau rouge : même consigne (avant : gaz ouverts et dépassements, seul le plafond de vitesse les retenait)
    const zy = !yellow && !!(car._yh || car._zcap);          // audit 7 : jaune local (dans le secteur, ou en file à son approche) : vitesse imposée, pas de dépassement
    const pf = carPerf(car, _aiPerf);
    if (!car.finished && (R.state === 'qualy' ? !ai.qRun : R.state === 'menu' || R.state === 'grid' || R.state === 'countdown' || R.t < R.goTime + ai.react)) { car.thr = 0; car.brk = 0; car.steer = 0; return; }          // audit 8 (lot A4) : en qualifications, l'IA roule pendant sa sortie (ai.qRun, js/15zzy-qualifs.js)
    const vf = car.vf, v = Math.hypot(car.vx, car.vz), vsOwn = car.vs;   // vs : vitesse le long de la piste (une épave qui glisse de travers avance encore !)
    const pit = car.pit, ss = T.sSigned(pj.s);
    car.hold = false;
    if (pit && pit.stage === 'service') { car.thr = 0; car.brk = 0; car.steer = 0; car.hold = true; return; }   // arrêt aux stands : l'équipe travaille

    // ---- 1. qui est autour de moi ? (toutes les voitures de mon couloir comptent, pas seulement la plus proche)
    let lead = null, leadDs = 1e9, threat = null, threatTtc = 1e9, fol = null, folDs = 1e9, push = 0, near = 0, prC = false, passedBy = null;
    const nbD = ai.nbD && ai.nbD.length >= G.cars.length ? ai.nbD : (ai.nbD = new Float32Array(G.cars.length + 8).fill(NaN));          // R13 : de quel côté de moi est chaque voisine (qui vient de me passer ?)
    let vLim = 1e9, emergency = false;
    const packK = v > 50 && !yellow ? (T.lieuId === 'super' ? 1 : 0.5) : 0;            // à haute vitesse on colle au pare-chocs pour profiter de l'aspiration (peloton en superspeedway)
    /* lot 4 de la refonte : rancune envers la voiture foe (Humeur). Un pilote sanguin ou normal (hot) la colle, l'attaque et lui ferme la
       porte ; un prudent ou un fragile (calm) lui laisse de la place. Le temps ne s'écoule vraiment que près d'elle */
    const foeC = ai.revenge > 0 ? Humeur.car(G, ai.foe) : null, foeD = foeC && !foeC.gone && !foeC.out ? Math.abs(T.wrapDelta(foeC.pj.s, pj.s)) : 1e9, foe = foeD < 1e9 ? foeC : null;
    const mood = foe ? Humeur.mood(ai) : 0, hot = foe && mood >= 0 ? foe : null, calm = foe && mood < 0 ? foe : null;
    if (ai.revenge > 0) { ai.revenge = Math.max(0, ai.revenge - dt * (foeD < 60 ? 1 : 0.15)); if (hot === G.player && foeD < 40 && v > 15) Humeur.warn(G, car); }
    const aF = yellow ? 7 : clamp(0.3 * pf.brake, 7, 12);          // freinage prévu derrière une voiture : 30 % de ce que la mienne sait faire (avant : 7 m/s² pour toutes ; une Grand Prix, qui freine à 40, perdait 15 m à chaque virage)
    let gapDes = Math.max(lerp((Phys.real ? 3.5 + 7 * (1 - ai.aggr) + 0.05 * v : ai.vcD > 0 && ai.vcL < 0.95 * v ? 2 + 4 * (1 - ai.aggr) + (LINE_TW < 1 ? 0.03 : 0.045) * v : 1.5 + 3 * (1 - ai.aggr) + 0.015 * v), 1.5 + 3 * (1 - ai.aggr) + 0.02 * v, packK), yellow ? 11 : 0);   // sous drapeau jaune : on se tient à distance ; en ligne droite, on colle plus que devant un freinage ; mode Réaliste : distances d'avant (freinage plus long, sinon des touchettes à chaque virage lent)
    const st0 = (ai.trait === 'start' ? 0.5 : 1) * (R.state === 'green' && !R.formation && !yellow && !car.finished ? Math.max(clamp(1 - (G.time - (R.greenTime || 0)) / 18, 0, 1), R.rsT ? 0.7 * clamp(1 - (G.time - R.rsT) / 20, 0, 1) : 0) : 0);   // « Bon départ » (lot 7) : moitié moins de retenue ; départ : 18 s de prudence, le peloton s'étire avant de se battre (audit 6 : carnage au 1er tour) ; relance : 20 s, un peu moins (en super-ovale, la moitié des gros accidents suivaient une relance)
    const pitIn = pit && pit.stage === 'in' && ss < pit.sStall - 30; if (pitIn) gapDes = Math.max(gapDes, 2 + 0.25 * v);          // vers les stands, en file : l'écart fond avec la vitesse, on en garde assez (deux voitures qui entraient ensemble se touchaient et restaient coincées 12 s à l'entrée de la voie)
    if (st0) gapDes += st0 * (2 + 3 * (1 - ai.aggr));
    const fin = finesse(car), LW = laneWidth(v) - fin, POFF = clamp(3.4 + (v - 10) * 0.05, 3.4, 4.4) - 1.5 * fin;      // largeur de couloir et décalage de dépassement
    for (let i = 0; i < G.cars.length; i++) {
      const o = G.cars[i]; if (o === car || o.gone) continue;
      const ds = T.wrapDelta(o.pj.s, pj.s), dl = o.pj.lat - pj.lat, adl = Math.abs(dl);
      /* audit 8 : une voiture bien plus lente qui traverse (plus de 1 m/s en travers : épave qui revient, tête-à-queue) compte dès maintenant :
         sa place en travers quand je l'atteindrai (au plus 1,2 s : au-delà, une épave qui attend au bord faisait freiner pour rien), ou si elle
         coupe mon couloir d'ici là. Avant : vue seulement une fois dedans */
      let inL = adl < (ai.mode === 'pass' && o === ai.passTarget ? car.hw + o.hw + 0.35 : LW);          // celle que je double : je ne freine pour elle que si nos flancs se recouvrent
      if (!inL && ds > 0 && ds < 200 && !o.pit && Math.abs(latV(o)) > 1) { const clo = vsOwn - o.vs; if (clo > 8) { const tta = Math.min(1.2, Math.max(0, ds - car.hl - o.hl) / clo), dlP = dl + latV(o) * tta; inL = Math.abs(dlP) < LW || dlP * dl < 0; } }          // son mouvement à elle seulement : le mien suit ma cible, bornée plus bas
      if (inL && Math.abs(o.pj.lat) > T.HW + 0.3 && latV(o) * Math.sign(o.pj.lat) > -1) inL = false;          // hors de la piste et pas en train d'y revenir : évitée par les bornes en travers (plus bas), pas de freinage
      if (ds > -10 && ds < (LINE_TW < 0.5 ? 22 : LINE_TW < 1 ? 6 : 14) && adl < 5.5 && !o.pit && (LINE_TW < 1 || ds > -7)) near += LINE_TW < 1 || Phys.real || ds < 7 ? 1 : 0.5;          // lot 7 : trafic tout proche ; en circuit, une voiture à moins de 7 m, ou deux à moins de 14 m devant (avant : une seule à 22 m ; seul derrière une voiture, on garde la ligne et on prépare l'attaque ; en groupe, on garde son couloir)
      if (ds < 0 && ds > -Math.max(10, v) && !o.pit && !o.finished) prC = true;          // R13 : une voiture dans la seconde derrière moi
      { const p = nbD[i], sg = ds < -1 ? -1 : ds > 1 ? 1 : p; if (p === -1 && sg === 1 && ds < 15 && !o.pit) passedBy = o; if (o === foe && p === 1 && sg === -1 && !o.pit && !yellow) Humeur.even(G, car); nbD[i] = Math.abs(ds) < 25 ? sg : NaN; }          // derrière (−1) puis devant (+1), avec 2 m d'hystérésis
      if (ds > 0 && ds < 320 && inL) {
        const gap = ds - car.hl - o.hl, clo = vsOwn - o.vs;
        /* audit 8 (lot E) : une voiture bien plus lente qui ne traverse pas et laisse au moins 0,6 m entre les flancs : je m'en écarte (danger),
           sans freiner pour elle. Avant : dans mon couloir (3,2 m) sans être sur ma trajectoire, une épave posée au bord faisait freiner à fond ;
           en freinant à fond, la voiture ne tournait plus, glissait vers l'épave et passait de 245 à 100 km/h (reprise.js, cas « bord ») */
        const clear = clo > 8 && Math.abs(latV(o)) < 1 && adl > car.hw + o.hw + 0.6;
        if (ds < leadDs && !clear) { leadDs = ds; lead = o; }
        if (!clear) vLim = Math.min(vLim, o.vs + Math.sqrt(2 * aF * Math.max(0, gap - (o === calm ? 1.5 * gapDes + 2 : gapDes))) - (pitIn ? 0.3 * Math.max(0, gapDes - gap) : 0));        // je dois pouvoir m'arrêter derrière elle
        /* refonte 2027 (fil 1.2) : derrière un humain, la vitesse qui laisse s'arrêter même s'il freine à fond tout de suite. Un pilote de l'ordinateur freine
           au même endroit que moi ; toi, tu peux freiner trop tôt, lever le pied ou te rater, et je te rentrais dedans */
        if (!clear && (human(G, o) || o.brk > 0.25 || (ai.vcD > 0 && ai.vcL < 0.92 * v)) && !pit && !yellow && adl < car.hw + o.hw + 0.6 && !(ai.mode === 'pass' && o === ai.passTarget && Math.abs(ai.lat - o.pj.lat) > car.hw + o.hw + 0.5 && (ai.lat - o.pj.lat) * (pj.lat - o.pj.lat) > -0.3 && (car.hw + o.hw + 0.6 - adl) / 3.5 + (clo > 6 ? 0.4 : 0.1) < gap / Math.max(0.5, clo))) {          // je le double et je serai à côté avant de le toucher : je ne freine pas
          const hu = human(G, o), aB = car.P.aero || 0, b = 0.95 * pf.brake * (aB ? 0.5 * (1 + aeroF(aB, o.vf) / aeroF(aB, v)) : 1), bt = b * 0.05; vLim = Math.min(vLim, Math.max(Math.min(o.vs, 6), -bt + Math.sqrt(bt * bt + 2 * b * Math.max(0, gap - (hu ? 1.2 : 0.7)) + o.vs * o.vs))); }          // et derrière n'importe qui, dès que ça freine : avec les freinages longs de la nouvelle conduite, chaque virage lent faisait un accordéon
        if (!clear && clo > (packK ? 0.8 : 0) && gap < clo * clo / (2 * (Phys.real ? 6 : 9)) + (packK ? 1.4 : 2.5) + 2 * st0) emergency = true;    // la distance de freinage fort dépasse l'écart
        if (clo > 8 && !normalPace(ai, ds, o.vs)) {          // avant : toute voiture qui freinait pour un virage 50 m devant passait pour un danger ; on quittait la ligne pour « l'éviter », et on ratait le virage
          const ttc = gap / clo; if (ttc < threatTtc) { threatTtc = ttc; threat = o; } }
      } else if (ds <= 0 && ds > -18 && adl < LW) { if (-ds < folDs) { folDs = -ds; fol = o; } }
      if (Math.abs(ds) < 7.5 && adl < 4.4) push -= (dl !== 0 ? Math.sign(dl) : (car.id & 1 ? 1 : -1)) * (4.4 - adl) * (o === calm ? 0.8 : 0.55);   // laisser de la place côte à côte
    }
    if (lead && !yellow && (car.tm >= 0 && lead.tm === car.tm && lead !== G.player || (lead === hot && lead === G.player))) {     // coéquipier devant : on colle pour l'aspiration ; rancune : on lui colle au pare-chocs
      const g2 = gapDes * (lead !== hot ? 0.6 : ai.vcD > 0 && ai.vcL < 0.95 * v ? 0.8 : mood > 0 ? 0.35 : 0.6);          // fâché : collé en ligne droite, mais pas à l'approche d'un freinage (il te poussait dans le virage)
      if (g2 < gapDes) { vLim = Math.max(vLim, lead.vs + Math.sqrt(2 * aF * Math.max(0, leadDs - car.hl - lead.hl - g2))); gapDes = g2; }
    }
    if (T.cross && !yellow && v > 8) for (const c of T.cross) {                    // circuit en 8 : celui qui arrive le premier au croisement passe
      for (const [mine, other] of [[c.sA, c.sB], [c.sB, c.sA]]) {
        const d1 = T.wrapDelta(mine, pj.s); if (d1 < 0 || d1 > 90) continue; const t1 = d1 / v;
        for (const o of G.cars) { if (o === car || o.gone) continue; const d2 = T.wrapDelta(other, o.pj.s), v2 = Math.max(5, Math.hypot(o.vx, o.vz)); if (d2 < -4 || d2 > 90) continue; const t2 = d2 / v2; if (Math.abs(t1 - t2) < 0.9 && (t2 < t1 || (t2 === t1 && o.id < car.id))) vLim = Math.min(vLim, v * 0.7); }
      }
    }
    const hazard = threat !== null && threatTtc < 4.5;       // on fonce sur une voiture bien plus lente (arrêtée, accidentée...)
    /* audit 8 (lot E) : danger « épave » : la voiture visée roule à moins de 40 % de ma vitesse (arrêtée, accidentée, au ralenti). Elle
       seule fait quitter la ligne tout de suite et garde l'évitement au-delà de 50 m. Une voiture en tour lent se double comme avant :
       avec tout danger (8 m/s de rapprochement), ou avec celles qui se déplacent en travers (une voiture en tour de sortie se range
       pour laisser passer, à 1-3 m/s en travers), les tours lancés des qualifications perdaient 2 à 2,9 % dans le trafic (ecarts.js) */
    const wreck = hazard && threat.vs < 0.4 * vsOwn;
    /* refonte R13 : pression (depuis combien de temps un poursuivant est dans ma seconde) ; on vient de me passer : je tente le croisement
       en sortie ; à chaque tour, un rythme un peu différent (l'irrégulier beaucoup, le régulier presque pas) */
    ai.press = prC && !yellow ? Math.min(30, ai.press + dt) : Math.max(0, ai.press - 2 * dt);
    if (passedBy && !yellow && !st0 && R.state === 'green' && car !== G.player) { ai.xoT = 2.5; ai.xoBy = passedBy; ai.cool = 0; }
    ai.xoT = Math.max(0, ai.xoT - dt);
    if (car.lapNo !== ai.lapSeen) {
      ai.lapSeen = car.lapNo;
      /* pas de tirage quand les erreurs sont coupées (Diff.mist = 0) : tour de référence des qualifications (15c-rules.js), qui ne doit pas
         toucher au hasard de la course, et tour lancé du banc de l'IA */
      if (car !== G.player && R.state === 'green' && CFG.ai.mistakes * Diff.mist > 0) { const amp = (0.006 + 0.012 * (1 - ai.skill)) * (ai.trait === 'irr' ? 2.5 : ai.trait === 'reg' ? 0.4 : 1); ai.lapK = 1 + (2 * G.rand() - 1) * amp; }
    }
    ai.leadAB = lead && leadDs < 30 && Math.abs(lead.pj.lat - pj.lat) < 2 && ai.mode !== 'pass' ? (lead.ai && lead.ai.abUsed ? lead.ai.abUsed : 0.6 * pf.brake) : 0;

    // ---- 2. quelle ligne ?
    ai.cool = Math.max(0, ai.cool - dt); ai.blockCool = Math.max(0, ai.blockCool - (fol && fol === hot ? 2 : 1) * dt);
    let latT = ai.baseLat + ai.wob * Math.sin((G.time - (G.time0 || 0)) * 0.35 + ai.ph);
    // lot 7 : ligne de course. Poids qui monte et descend en douceur : nul aux stands, en dépassement, en défense, à la relance, au départ (le peloton s'étire en couloirs)
    if (Line.ready) {
      let wWant = !pit && car.restartLat == null && (ai.mode === 'follow' || smart()) && (ai.block <= 0 || ai.blockLat == null) && !ai.noLine ? lineOf(ai) * LINE_TW * (1 - st0) : 0;
      if (near >= 1) wWant *= LINE_TW < 1 ? 0.15 : NEARK;          // R13 : en ovale, presque rien dans le peloton (la ligne balaie 10 m de largeur : elle serrait les voisines contre le mur)                                                                  // lot 7 : la ligne idéale en air libre ; dans le trafic, on garde plutôt son couloir (moins de voitures qui convergent au même point)
      if (ai.closeP && wWant > ai.lw) wWant = ai.lw;                                          // une voiture à côté : on garde son couloir, on ne rejoint pas la ligne à travers elle
      const Ls = Line.latAt(pj.s), gap0 = Math.abs(Ls + (ai.lOff || 0) - latT);
      if (wreck || ai.viv) wWant = 0;          // audit 8 (lot E) : une épave devant : on quitte la ligne tout de suite (0,15 s) ; avant, en 0,7 s, la ligne qui longeait le bord avant le virage suivant tirait vers l'épave
      let dw = (wWant - ai.lw) * (1 - Math.exp(-dt / (wreck ? 0.15 : 0.7)));
      if (dw > 0) dw = Math.min(dw, (LINE_TW < 1 ? 1.6 : 2.4) * dt / Math.max(0.5, gap0));                           // on rejoint la ligne à moins de 1,6 m/s en travers (avant : jusqu'à 4 m/s, en plein virage, vers la voisine)
      ai.lw = clamp(ai.lw + dw, 0, 1);
      if (ai.lsS != null && Math.abs(T.wrapDelta(pj.s, ai.lsS)) < 30) ai.lat += ai.lw * (ai.closeP ? 0.3 : 1) * (Ls - ai.lsL);        // la cible glisse avec la ligne (sinon la limite de 3,2 m/s en travers la ferait décrocher dans les virages)
      ai.lsS = pj.s; ai.lsL = Ls;
      ai.lane = latT; latT += ai.lw * (Ls + ai.lOff - latT);
    }
    /* sous drapeau jaune, une voiture arrêtée en pleine piste se contourne (avant : tout le peloton s'arrêtait derrière elle et y restait, le départ lancé
       compris quand le joueur ne partait pas). Pas au retour sur la grille : là, chacun s'arrête sur sa case */
    const plante = !!lead && (yellow || zy) && !pit && !lead.pit && R.state === 'green' && !R.formation && R.cwhy !== 'formation' && Math.abs(lead.vs) < 3 && leadDs < 45;
    const vTop = yellow ? Math.min(pf.vMax + 2, car.capV || CFG.race.paceSpeed) : (zy || car._gb) && car.capV ? Math.min(pf.vMax + 2, car.capV) : pf.vMax + 2;      // une voiture abîmée ne peut plus aller aussi vite ; sous neutralisation, vitesse imposée ; place à rendre (Rules, audit 8 lot E) : on lève le pied
    let bLo = -99, bHi = 99, bD = 0;          // places prises à côté de moi : le chemin prévu (speedLimit) et la cible en travers y restent
    if (pit) latT = Pit.targetLat(pit, ss);                                   // aux stands : on suit la trajectoire de la voie
    else if (car.restartLat != null && !plante && !(ai.mode === 'pass' && ai.passTarget && Math.abs(ai.passTarget.vs) < 3)) latT = car.restartLat;                    // relance : file intérieure ou extérieure
    else if (ai.mode === 'pass') {
      ai.passT += dt;
      const tg = ai.passTarget, dsT = tg ? T.wrapDelta(tg.pj.s, pj.s) : -99, LL = tg ? car.hl + tg.hl : 5, road = smart() && !hazard;
      let stop = !tg || tg.gone || dsT < -(road ? LL + 2 : 10) || (dsT > 50 && !(wreck && tg === threat)) || ai.passT > 12 || ((zy || yellow) && !hazard && !plante);          // doublée, échappée, trop long ; audit 8 (lot E) : sauf pour éviter un danger (épave vue à 110 m) ; refonte 2027 : neutralisation : une attaque lancée s'arrête là
      if (!stop && road) {
        /* refonte 2027 (fil 1.2) : renoncer tôt et à peu de frais. Au point de braquage, il faut être assez à sa hauteur (la moitié de la voiture,
           les deux tiers contre le joueur) ; sinon la corde est à elle et je me range derrière. En ligne droite, je renonce si je ne gagne plus rien */
        { const kN = ai.vcD > 0 && ai.vcL < 0.9 * v && Line.ready ? Line.kapAt(pj.s + ai.vcD, true) : 0; if (Math.abs(kN) > 1 / 400) ai.passIn = ai.passSide * kN > 0; }          // de quel côté est le virage qui arrive (sorti de l'aspiration en ligne droite, il n'était pas encore connu)
        const turnIn = ai.vcD > 0 && ai.vcL < 0.9 * v && ai.vcD < 0.35 * v, need = (tg === G.player ? 0.45 : 0.6) * LL;
        stop = (turnIn && dsT > (ai.passIn ? need : 0.1 * LL)) || (ai.passT > 1.5 && dsT > LL + 1 && vsOwn < tg.vs - 0.5) || (!ai.passIn && dsT > -0.5 * LL && !roomBy(tg, ai.passSide, POFF, v));
      } else if (!stop && !hazard) stop = dsT > -4 && !roomBy(tg, ai.passSide, POFF, v);          // sa ligne va me fermer la route de ce côté
      if (stop) { ai.mode = 'follow'; ai.passTarget = null; ai.feint = 0; ai.cool = smart() ? (dsT < 0 ? 0.3 : 0.5 + 0.9 * (1.1 - ai.aggr) * G.rand()) : 1.5 + 2 * G.rand(); }
      else if (ai.feint > 0) { ai.feint -= dt; latT = clamp(pj.lat - ai.passSide * 2.2, LANE_MIN, LANE_MAX); }          // feinte : un écart du mauvais côté, puis je plonge de l'autre
      else {
        const edge = clamp(tg.pj.lat + clamp(latV(tg) * 0.3, -1, 1) + ai.passSide * (POFF + (human(G, tg) ? 0.4 : 0)), LANE_MIN - 0.8 - fin, LANE_MAX + 0.8 + fin);
        if (road) { if (ai.passSide > 0) { bLo = edge; latT = Math.max(latT, edge); } else { bHi = edge; latT = Math.min(latT, edge); } bD = v * clamp((dsT + LL) / Math.max(1, vsOwn - tg.vs), 0.5, 1.8); }          // je garde la ligne de course, mais à côté d'elle : je retrouve toute la largeur dès que je suis passé
        else latT = clamp(edge, LANE_MIN, LANE_MAX);
      }
    } else if ((lead && ai.cool <= 0 && ((!yellow && !zy) || plante)) || hazard) {                 // pas de dépassement sous drapeau jaune (sauf pour éviter un danger)
      const tg = hazard ? threat : lead, tgDs = hazard ? 1e9 : leadDs;
      const xo = ai.xoT > 0 && tg === ai.xoBy, kIn = xo && Line.ready ? Line.kapAt(pj.s, true) : 0;          // R13 : il vient de me passer : je repars à l'attaque, par l'intérieur de la sortie
      const aT = clamp(ai.aggr + (tg === hot ? 0.25 : tg === calm ? -0.4 : 0), 0, 1), road = smart(), gapT = leadDs - car.hl - tg.hl, cloT = vsOwn - tg.vs, LL = car.hl + tg.hl;
      /* refonte 2027 (fil 1.2) : avant de sortir de l'aspiration, l'IA calcule où elle en sera au prochain freinage.
         dZ : mètres avant ce freinage ; gZ : écart (pare-chocs à pare-chocs) à ce moment-là, au rythme où je me rapproche ; late : ce qu'un freinage
         plus tardif, à l'intérieur, peut reprendre. Trois attaques : doubler avant le virage, arriver à sa hauteur à l'intérieur, plonger au freinage.
         Sinon elle reste dans l'aspiration et prépare la suivante. Avant : elle déboîtait au jugé et perdait 30 m à chaque tentative ratée */
      const zone = ai.vcD > 0 && ai.vcL < 0.88 * v, dBr = zone ? (v * v - ai.vcL * ai.vcL) / (2 * Math.max(4, ai.abUsed || 8)) : 0, dZ = zone ? Math.max(0, ai.vcD - dBr) : 1e9, tZ = dZ / Math.max(5, v);
      const kZ = zone && Line.ready ? Line.kapAt(pj.s + ai.vcD, true) : 0, late = zone ? (0.04 + 0.09 * aT) * dBr : 0, gain = Math.max(0, cloT) * 4 * (1 - Math.exp(-Math.min(tZ, 30) / 4)), gZ = gapT - gain, inS = !hazard && !st0 && Math.abs(kZ) > 1 / 400 ? Math.sign(kZ) : 0;
      const oval = LINE_TW < 1, bend = !oval && Math.abs(T.curvAt(pj.s)) > 1 / 400 && v * v * Math.abs(T.curvAt(pj.s)) > 0.5 * pf.grip, near2 = gapT < 1.5 + 1.1 * Math.max(0, cloT) + 1.5 * aT;
      /* il freine plus tôt que moi : tant que nous freinons tous les deux, l'écart de vitesse reste, et je me rapproche encore */
      const gB = zone && tZ < 0.9 ? gZ - 0.7 * Math.max(0, cloT) * (v - ai.vcL) / Math.max(4, ai.abUsed || 8) : gZ;
      const clean = cloT > 0.6 + 2.5 * st0 && near2 && !bend && ((gapT + 2 * LL + 1) < gain || (oval && !(tZ < 3))), dive = inS && aT > 0.12 && tZ < 1.6 && gapT < 4 + 9 * aT && gB < late - 0.45 * LL, beside = inS && near2 && cloT > 0.6 && !bend && gZ < 0.3 * late - 0.8;
      /* en ligne droite, plus rapide qu'elle et assez près pour devoir lever le pied : je sors de l'aspiration avec mon élan au lieu de le perdre. Au pire, je me range derrière au freinage */
      const elan = road && !hazard && !bend && !st0 && cloT * Math.min(tZ, 7) > gapT - 0.6 * LL && tZ > 1.2 && aT > 0.15 && vLim < v + 0.7;
      const want = hazard || plante || (xo && tgDs < 30 && (!road || (cloT > -1 && !bend))) || (road ? clean || dive || beside || elan : tgDs < 28 + 16 * aT && (vTop > tg.vs + 0.7 + 2.5 * st0 || (car.draft > 0.25 && ai.aggr + ai.skill > 0.95 && !st0)));
      if (want) {
        let bestSide = 0, bestScore = -1;
        for (const sd of [1, -1]) {                                                // gauche ou droite
          const c = clamp(tg.pj.lat + sd * POFF, LANE_MIN - (road ? 0.8 + fin : 0), LANE_MAX + (road ? 0.8 + fin : 0)), out = inS && sd !== inS;
          if (road && !hazard && !xo && !plante && out && !clean && !(gZ < -1.2 * LL)) continue;          // par l'extérieur : seulement si je serai presque devant au freinage
          if (Math.abs(c - tg.pj.lat) < POFF - 0.9 || !sideFree(G, car, c, v, !hazard) || (sd !== inS && !roomBy(tg, sd, POFF, v))) continue;
          const lossM = road && !hazard ? pathLoss(car, sd > 0 ? c : -99, sd > 0 ? 99 : c, Math.min(250, (zone ? ai.vcD : 0) + 2 * v)) : 0;
          if (lossM > 5 + 5 * aT) continue;          // de ce côté, je perdrais plus que je ne gagne
          const sc = 1 - Math.abs(c - (road ? pj.lat : ai.baseLat)) / 24 + (sd === inS ? 0.8 : 0) + (sd > 0 ? 0.05 * ai.aggr : 0) + (Math.abs(kIn) > 1 / 200 && sd * kIn > 0 ? 0.6 : 0);
          if (sc > bestScore) { bestScore = sc; bestSide = sd; }
        }
        if (bestSide) { ai.mode = 'pass'; ai.passTarget = tg; ai.passSide = bestSide; ai.passT = 0; ai.dived = false; ai.passIn = bestSide === inS; if (xo) aiSt(G).xo++;
          /* feinte, de temps en temps : loin du freinage, un petit écart de l'autre côté avant de partir pour de bon */
          if (elan && tZ > 2.5 && gapT > 4 && G.rand() < 0.5 * aT && sideFree(G, car, clamp(pj.lat - bestSide * 2.2, LANE_MIN, LANE_MAX), v, true)) { ai.feint = 0.35; aiSt(G).feint++; } }
        else if (!hazard) ai.cool = road ? 0.15 : 0.4;                                           // coincé : on réessaiera
      }
    }
    const defT = ai.trait === 'def', oneMove = !!G.curDisc && ONE_MOVE.has(G.curDisc.id), blkK = defT ? 2.5 : ai.trait === 'agg' ? 1.5 : ai.trait === 'cal' ? 0.4 : 1;
    if (!pit && !st0 && ai.mode === 'follow' && fol && fol !== calm && (ai.aggr > (defT ? 0.2 : 0.35) || fol === hot) && ai.block <= 0 && ai.blockCool <= 0 && !yellow && folDs < (fol === hot || defT ? 18 : 12) && folDs > Math.max(5, (fol === hot && LINE_TW === 1 ? 0.08 : 0.15) * v) && fol.vs > vsOwn - 1.5 && !(fol.ai && fol.ai.mode === 'pass') && !(oneMove && ai.mvFol === fol && G.time - ai.mvT < 15) && (fol !== hot || LINE_TW < 1 || doorNear(pj.s, v)) && G.rand() < (fol === hot ? 3 : 1) * blkK * dt) {
      ai.block = defT ? 2 : 1.4; ai.blockCool = 5 + 3 * G.rand();                             // on ferme la porte à celui qui nous colle
      /* lot 7 : UN seul changement de trajectoire, choisi maintenant (avant : on suivait chaque mouvement de l'attaquant).
         R13 : un virage arrive : on couvre l'intérieur (la porte du plongeon) ; en ligne droite, on se place dans l'axe de l'attaquant.
         Grand Prix et Formule électrique : contre le même attaquant, pas de second changement de direction. Jamais devant un attaquant
         déjà engagé (il a déboîté) ni à moins de 0,15 s : en ovale, ce rabattement tardif déclenchait des carambolages de 8 voitures */
      const kA = Line.ready ? Line.kapAt(pj.s + clamp(1.2 * v, 30, 120), true) : 0;
      /* fâché : il couvre l'intérieur sans quitter sa ligne (blockD : décalage qui s'y ajoute). En la quittant, il sortait large et se faisait passer */
      if (fol === hot && LINE_TW === 1) { const off = fol.pj.lat - pj.lat; ai.blockLat = null; ai.blockD = Math.abs(off) > 1 ? clamp(off, -2.5, 2.5) : Math.sign(kA) * 1.5; }
      else ai.blockLat = clamp(Math.abs(kA) > 1 / 150 ? pj.lat + Math.sign(kA) * 3 : pj.lat + clamp(fol.pj.lat - pj.lat, -3, 3), LANE_MIN, LANE_MAX);
      ai.mvFol = fol; ai.mvT = G.time; const st = aiSt(G); st.block++; if (Math.abs(kA) > 1 / 150) st.blockIn++;
    }
    if (!pit && ai.block > 0) { ai.block -= dt; latT = ai.blockLat != null ? ai.blockLat : clamp(latT + ai.blockD, LANE_MIN, LANE_MAX); }          // l'attaquant déjà à côté (moins de 5 m) : pas de défense, les règles d'espace s'appliquent
    if (!pit && ai.wideT > 0) { ai.wideT -= dt; latT += ai.wideD * 2.6; }          // erreur : trajectoire élargie
    /* cushion de terre (15zn-matieres.js) : une partie du plateau va chercher l'adhérence en haut du virage,
       surtout les agressifs et quand le bas est bouché ; les autres restent en bas. Pas sous neutralisation. */
    if (T.dirt && !pit && !yellow && ai.mode === 'follow' && car.restartLat == null && typeof TrackState !== 'undefined') {
      const hsh = ((car.idx * 37 + 11) % 10) / 10, fan = hsh < 0.3 + 0.35 * ai.aggr, stuck = lead && leadDs < 26;
      if ((fan || stuck) && (car.lapNo + car.idx) % 3 !== 0) {
        const kA = T.curvAt(pj.s + clamp(0.7 * v, 18, 55));
        if (Math.abs(kA) > 1 / 220) {
          const top = -Math.sign(kA) * (T.HW - 2.1), cu = TrackState.cushionAt(pj.s + clamp(0.7 * v, 18, 55), top);
          if (cu > 0.25) latT = lerp(latT, top, clamp(0.35 + 0.55 * cu, 0, 0.85));
        }
      }
    }
    const lx = ai.lw > 0 ? ai.lw * Math.max(0, Line.W - LANE_MAX) : 0;          // sur la ligne, on va chercher la corde et l'extérieur plus près du bord que les couloirs
    const inLaneQ = !pit && car.restartLat != null && car.restartLat > LANE_MAX && !CFG.pit.none && ss > CFG.pit.entryS - 320 && ss < CFG.pit.exitS + 40;          // A5 : cible dans la voie des stands (qualifications)
    const lmin = pit ? -99 : LANE_MIN - lx, lmax = pit || inLaneQ ? 99 : LANE_MAX + lx;           // la voie des stands est hors de la piste
    latT = clamp(latT + (pit ? 0 : push), lmin, lmax);
    // interdit de croiser une voiture : à côté (< 5,5 m) ou devant nous SI on la rattrape (portée = 5,5 m + 1,6 s de vitesse de rapprochement)
    // (une voiture qui suit à vitesse égale n'est pas retenue : elle doit pouvoir changer de côté pour dépasser)
    /* circuit vivant : une barrière avance sur la route ; on se range d'avance du côté libre */
    VB.lo = lmin; VB.hi = lmax; const viv = !pit && (Fou.on() ? Fou.bornes(pj.s, v, VB) : Vif.bornes(pj.s, v, VB));
    const kOut = T.curvAt(pj.s + 0.5 * v); let lo = lmin, hi = lmax, close = false, side = false, outP = false, aheadV = 1e9;          // aheadV : vitesse de la plus lente des voisines un peu devant moi
    for (let i = 0; i < G.cars.length; i++) {
      const o = G.cars[i]; if (o === car || o.gone) continue;
      const ds = T.wrapDelta(o.pj.s, pj.s);
      /* audit 8 : une voiture bien plus lente (épave, arrêtée au bord) se voit de plus loin (2,5 s) et on lui laisse plus de place
         (0,5 m de plus que le couloir) ; avant, la marge en travers (couloir − 0,2 m) laissait l'IA dans le couloir de l'épave, qui freinait pour elle */
      const slowO = vsOwn > 10 && o.vs < 0.4 * vsOwn;
      if (ds < -5.5 || ds > 5.5 + (slowO ? 2.5 : 1.6) * Math.max(0, vsOwn - o.vs - 1)) continue;
      const hu = human(G, o), dl = o.pj.lat - pj.lat + (hu ? clamp(latV(o) * 0.25, -0.8, 0.8) : 0); let mg = LW - 0.2 + (hu ? Math.min(0.5, T.HW * 0.06) : 0);          // un humain : un peu plus de place, et là où il va plutôt que là où il est
      if (slowO) { const want = LW + 0.5, room = dl >= 0 ? o.pj.lat - want - lmin : lmax - o.pj.lat - want; mg = room >= 0 ? want : Math.max(LW - 0.2, want + room); }          // piste étroite (karting) : la marge de plus seulement si elle laisse un passage
      if (Math.abs(ds) > Math.min(5.5, car.hl + o.hl) && Math.abs(dl) < 1.2) continue;                                // pile dans l'axe : c'est au dépassement de choisir un côté
      if (dl >= 0) hi = Math.min(hi, o.pj.lat - mg); else lo = Math.max(lo, o.pj.lat + mg);
      if (Math.abs(ds) < 5.5 && Math.abs(dl) < LW + 0.3) { close = true; if (ds > 0.5) aheadV = Math.min(aheadV, o.vs); }
      if (Math.abs(ds) < 5.5 && Math.abs(dl) < LW + 2.5) { side = true; if (dl * kOut < -1 / 400) outP = true; }          // à sa hauteur, à moins d'un couloir et demi
    }
    if (ai.ram > 0) { ai.ram -= dt; const p = G.player, d = T.wrapDelta(p.pj.s, pj.s); if (Math.abs(d) > 4 || p.pit || yellow) ai.ram = ai.ramT = 0; else { lo = lmin; hi = lmax; latT = p.pj.lat; close = side = false; bLo = -99; bHi = 99; } }          // voir Humeur.expres
    ai.closeP = close; ai.sideP = side; ai.outP = outP;
    /* plus assez de place pour deux largeurs (trois de front, ou serré contre le bord) : je tiens ma place, sans sortir de la piste, et la moins avancée lève le
       pied pour se ranger. Avant : chacune tenait tout droit, et la moins bien placée finissait dans le mur */
    if (lo > hi && !pit) { lo = hi = clamp(clamp(pj.lat, hi, lo), LANE_MIN - 0.8, LANE_MAX + 0.8); if (close && aheadV < 1e9 && v > 8) vLim = Math.min(vLim, aheadV - 1.5); }
    latT = lo > hi ? pj.lat : clamp(latT, lo, hi); if (viv) latT = clamp(latT, VB.lo, VB.hi);
    if (close || side) { bLo = Math.max(bLo, lo); bHi = Math.min(bHi, hi); bD = Math.max(bD, v * 1.2); }
    if (pit || bLo > bHi) { bLo = -99; bHi = 99; bD = 0; } ai.bLo = bLo; ai.bHi = bHi; ai.bD = bD;
    if (!ai.ram && close && foe === G.player && hot && !pit && !st0) Humeur.expres(G, car);
    let lr = (pit ? 7 : ai.ram > 0 ? 5 : (hazard ? 2.2 : close ? 2 : ai.mode === 'pass' ? 1.5 : 1) * CFG.ai.laneRate) * dt;
    if (ai.mode === 'pass' && ai.passTarget) { const o = ai.passTarget; lr += Math.abs(o.vx * Math.cos(o.pj.th) - o.vz * Math.sin(o.pj.th)) * dt; }          // lot 7 : celle qu'on double suit sa ligne et se déplace en travers ; on la suit à côté
    ai.lat += clamp(latT - ai.lat, -lr, lr);
    if (lo <= hi) ai.lat = clamp(ai.lat, lo, hi);
    if (!pit && !inLaneQ) ai.lat = clamp(ai.lat, lmin, lmax);
    ai.viv = viv;
    /* audit 8 : reprise de piste prudente. Après un incident (sortie dans l'herbe ou le gravier, remise en piste, voiture presque arrêtée
       hors de sa trajectoire), tant qu'elle roule sous la moitié de sa vitesse maximale (ai.inc), l'IA longe le bord de la piste
       (rjL : 1 m à l'intérieur de la bordure, du côté où elle est) et y reprend de la vitesse ; elle ne rejoint sa trajectoire qu'une
       fois relancée, au rythme habituel. Quand une voiture lancée arrive derrière (moins de 2,5 s, rj), elle ne bouge plus en travers
       (elle reste dans l'herbe si celle qui arrive passe le long du bord) et, plus bas, freine si elle roule encore vers le milieu.
       Avant, une épave repartait droit vers sa trajectoire sous le nez d'une voiture à 220 km/h (banc des courses, Hypercars à Vallon :
       deux voitures détruites ; banc tools/audit/reprise.js).
       Deux premières versions, écartées : attendre sur place, hors de la piste, tant qu'une voiture arrivait dans les 5 s (avec le
       peloton qui passe toutes les 2 s, une voiture restait dans l'herbe jusqu'à la fin : une course jamais finie au banc des courses),
       et se déclencher pour toute voiture lente au bord de la piste (dans une épingle, une voiture qui passait normalement freinait).
       Par sécurité, l'attente d'affilée est bornée à 10 s (rjW, remis à zéro après 3 s sans attendre, rjN) */
    ai.rj = false;
    if (!pit && !inLaneQ && (R.state === 'green' || R.state === 'qualy') && v < 0.5 * pf.vMax) {          // A5 : dans la voie, pas une sortie de piste
      const alat = Math.abs(pj.lat), sg = Math.sign(pj.lat) || 1, inw = -latV(car) * sg / Math.max(v, 1), eL = T.HW - 1;          // inw : part de la vitesse qui va vers le milieu de la piste
      if (car.surface >= 2 || alat > T.HW + 1.5 || ai.rec || (alat > LANE_MAX && ((v < 4 && !(R.state === 'green' && G.time - (R.greenTime || 0) < 15)) || (inw > 0.5 && v < 0.25 * pf.vMax)))) ai.inc = true;          // pas une roue sur le vibreur : l'herbe, le gravier, nettement dehors, ou en remise en piste ; pas une case de grille près du bord (refonte 2027 : au départ arrêté d'un Grand Prix, la moitié du plateau se croyait accidentée et pilait au premier virage)
      if (ai.inc) {
        let edgeBusy = false;
        if ((ai.rjW || 0) < 10) for (const o of G.cars) {
          if (o === car || o.gone || o.out || o.pit || o.finished) continue;
          const ds = T.wrapDelta(pj.s, o.pj.s), clo = o.vs - vsOwn;
          if (ds > 0 && ds < 200 && clo > 6 && ds < 2.5 * clo) {
            ai.rj = true;
            /* audit 8 (lot E) : le bord est pris si celle qui arrive y est, s'y rend (sa cible en travers) ou y sera à ma hauteur (sa vitesse en travers).
               Avant : sa place du moment seulement ; une voiture lancée qui revenait vers sa trajectoire, au bord, à 3 m/s en travers,
               voyait l'épave rentrer devant elle (banc des pénalités, cas C4 : voiture détruite à 205 km/h) */
            const eD = sg * eL, oA = o.ai && !o.ai.inc ? o.ai.lat : o.pj.lat, oP = o.pj.lat + clamp(latV(o), -4, 4) * Math.min(1.5, ds / clo);
            if (Math.min(Math.abs(o.pj.lat - eD), Math.abs(oA - eD), Math.abs(oP - eD)) < LW + 0.5) edgeBusy = true;
          }
        }
        ai.rjL = (alat > eL ? edgeBusy : ai.rj) ? pj.lat : sg * eL;
        ai.lat = ai.rj && alat > eL ? pj.lat + clamp(ai.rjL - pj.lat, -1.5, 1.5) : ai.rjL;          // audit 8 (lot E) : une voiture arrive : on rentre en biais (cible à 1,5 m en travers au plus, 2 à 3 m/s), pas d'un coup (avant : 11 m/s en travers, sous son nez)
        if (ai.rj) { ai.rjW = (ai.rjW || 0) + dt; ai.rjN = 0; }
      }
    } else ai.inc = false;
    if (!ai.rj && (ai.rjN = (ai.rjN || 0) + dt) > 3) ai.rjW = 0;

    // ---- 3. quelle vitesse ?
    // R13 : plongeon au freinage : en dépassement par l'intérieur du virage qui arrive, on freine plus tard (pas un pilote prudent)
    { const tg = ai.mode === 'pass' ? ai.passTarget : null, kA = tg && Line.ready ? Line.kapAt(pj.s + clamp(v, 30, 110), true) : 0; ai.dive = !!tg && ai.aggr > 0.3 && ai.trait !== 'cal' && Math.abs(kA) > 1 / 180 && ai.passSide * kA > 0 && T.wrapDelta(tg.pj.s, pj.s) > -6; if (ai.dive && !ai.dived) { ai.dived = true; aiSt(G).dive++; } }
    let vC = Math.min(vTop, speedLimit(car, ai.lat));          // vitesse de virage (lot 7 : freinage franc pour la tenir)
    if (ai.errT > 0) { ai.errT -= dt; vC *= ai.errK; }          // erreur : freinage trop tardif
    let vT = Math.min(vC, vLim);
    if (car.surface >= 2) vT = Math.min(vT, car.surface === 3 ? 26 : 38);
    if (pit && pit.stage === 'out' && ss < pit.sStall + 25 && Math.abs(pj.lat - CFG.pit.lat) > 1.5 && G.cars.some((o) => { if (o === car || o.gone || o.vs > 3) return false; const d = T.wrapDelta(o.pj.s, pj.s); return d > 3 && d < 30 && Math.abs(o.pj.lat - pj.lat) < 3.5; })) vT = Math.min(vT, 7);          // une voiture arrêtée à la boîte suivante : au pas, le temps de se décaler (lancée, elle l'accrochait et restait bloquée derrière)
    if (pit) vT = Math.min(vT, Pit.speedCap(pit, ss));                         // limiteur, arrêt dans la boîte
    else if (!CFG.pit.none && ss > CFG.pit.laneStart - 5 && ss < CFG.pit.laneEnd && pj.lat > T.apronLat + 1.5 && T.inPit(pj.s, pj.lat)) vT = Math.min(vT, CFG.pit.limit - 0.5);          // audit 8 (lot E) : entrée dans la voie sans s'arrêter (dépassement par l'intérieur, reprise de piste) : on la traverse au limiteur
    if (car.finished) vT = Math.min(vT, 42);                                       // tour d'honneur
    if (emergency) { car.thr = 0; car.brk = 1; }
    else if (pit) {                                                            // aux stands : régulation fine (limiteur, arrêt pile dans la boîte)
      car.thr = clamp((vT - v) * 0.8, 0, 1); car.brk = clamp((v - vT) * 0.6, 0, 1);
      if (pit.stage === 'in' && !pit.pass && pit.sStall - ss < 0.4) { car.thr = 0; car.brk = v > 0.3 ? 1 : 0; }   // jamais de frein à l'arrêt : ce serait la marche arrière (lot 11 : pas pour un passage de pénalité, qui s'arrêtait 8 m après sa boîte et attendait 12 s le garde-fou)
    }
    else {
      car.thr = clamp(1 + (vT - v) * 0.6, 0, 1); car.brk = v > vT + 2 ? clamp((v - vT - 2) / 5, 0, 1) : 0;
      // lot 7 : avant un virage, freinage franc dès qu'on dépasse la courbe prévue (avant : à moitié, la voiture arrivait 4 à 5 m/s trop vite et sortait large) ;
      // derrière une voiture, le réglage doux d'avant reste (un freinage sec à chaque écart ferait des accordéons dans le peloton)
      if (v > vC + 0.2 && !car.finished) {
        const uM = ai.u0 + 0.06, bE = uM > 0.74 ? Math.sqrt(Math.max(0, 1 - uM * uM) / 0.45) : 1;          // part du freinage que l'ellipse laisse ici
        car.thr = 0; car.brk = Math.max(car.brk, ai.vcD > 0 || v > vC + 3 ? clamp(Math.min((ai.abK || 0.5) * Math.min(1, bE) + (v - vC) * 0.35, Math.max(0.3, bE)), 0, 1) : clamp((v - vC - 0.2) * 0.25, 0, Math.max(0.2, Math.min(0.5, bE))));
      }
      /* audit 8 (lot A) : le régulateur applique d'emblée le freinage prévu (celui du plan, ellipse comprise), plus une correction ; avant, il
         freinait à 90 % du plan à partir de 0,5 m/s de retard sur la courbe et arrivait au sommet 1 à 1,5 m/s trop vite (2 à 3 %) : sans marge
         d'adhérence pour corriger, la voiture élargissait toute la sortie. En plein virage, on ne freine pas au-delà de ce que l'ellipse laisse */
      // R13 : en plein virage (la limite est ici, pas devant), un léger excès se corrige en levant le pied et en effleurant le frein ; avant, un freinage franc au milieu
      // du virage mangeait l'adhérence latérale (ellipse) et la voiture partait en glissade (Riviera : de 50 à 37 m/s dans la grande courbe)
    }
    if (ai.lockT > 0) { ai.lockT -= dt; car.thr = 0; car.brk = 1; }          // R13 : erreur, roues bloquées au freinage (fumée : 15-game.js)
    car.lockT = ai.lockT > 0 && v > 8 ? ai.lockT : 0;
    /* R13 : gestion de l'énergie. Carburant (stratégie « économie ») ou batterie (Formule électrique) en retard sur le plan : on lève le pied
       AVANT le freinage et on laisse rouler (lift and coast), comme un vrai pilote ; avant : gaz plafonnés à 95 % partout */
    if (!yellow && !pit && !car.finished && !emergency && R.state !== 'qualy') {          // lot A4 : en qualifications, ni économie ni batterie à gérer
      let sv = ai.strat === 'save' && Phys.fuel ? 0.45 : 0;
      if (car.energy != null && R.laps > 0) { const need = 100 * clamp(1 - car.dist / (R.laps * T.total), 0, 1) + FE_RES; sv = Math.max(sv, clamp((need - car.energy) * 0.3, 0, 1)); }          // batterie (R14) : le plan garde FE_RES % de réserve pour l'arrivée ; à fond dès 3,3 % de retard (avant : rien sous 1 % de retard, à fond à 7,7 % ; le retard qui restait à l'arrivée vidait la batterie dans le dernier tour)
      if (sv > 0 && ai.vcD > 0 && ai.vcL > 0) { const aC = (ai.abUsed || 8) * (1 - 0.75 * sv); if (v > Math.sqrt(ai.vcL * ai.vcL + 2 * aC * ai.vcD)) { car.thr = 0; aiSt(G).coast += dt; } }
      if (car.eCap > 0 && v > car.eCap - 3) car.thr = Math.min(car.thr, clamp((car.eCap - v) / 3, 0, 1));          // R14 : vitesse de pointe visée pour tenir la batterie (15p-cats2.js) : on dose l'accélérateur
    }
    { const slip = Math.abs(car.vl || 0) / (v + 3), s0 = Math.max(0.05, (car.P.apT || 0) * 1.15); if (slip > s0 && v > 12 && !pit) car.thr = Math.min(car.thr, clamp(1 - (slip - s0) * 14, 0, 1)); }          // lot 7 : la voiture glisse, on lève le pied (rattraper la glissade plutôt que l'aggraver)

    // ---- 4. direction : poursuite d'un point de la ligne, ~0,5 s devant
    const Ld = ai.inc ? Math.max(7, 0.55 * v + 4) : Math.max(16, 0.55 * v + 6);          // audit 8 : après un incident, lente, on vise plus près (à 15 km/h, un point à 16 m faisait tourner trop large pour longer le bord)
    T.frame(pj.s + Ld, tmp);
    let aimLat = pit ? ai.lat + (Pit.targetLat(pit, ss + Ld) - Pit.targetLat(pit, ss)) : ai.lat + (ai.lw > 0 ? ai.lw * (Line.latAt(pj.s + Ld) - ai.lsL) : 0);   // aux stands on vise l'écart latéral À VENIR de la trajectoire ; sur la ligne aussi
    if (!pit && (close || side) && lo <= hi) aimLat = clamp(aimLat, lo, hi);
    if (!pit && ai.mode === 'pass' && bD > 0) { const a2 = clamp(aimLat, bLo, bHi); aimLat = ai.lat + clamp(a2 - ai.lat, -3, 3); } if (viv) aimLat = clamp(aimLat, VB.lo, VB.hi);          // lot 7 : une voiture à côté, on ne plonge pas vers la corde (ou l'extérieur) à travers elle
    const ax = tmp.x + tmp.lx * aimLat - car.x, az = tmp.z + tmp.lz * aimLat - car.z;
    /* cap suivi : la caisse a toujours un petit angle en virage (05-car.js), et la trajectoire suit sa rotation avec un temps de retard. On vise donc avec
       le cap de la caisse moins l'angle qu'elle doit avoir dans ce virage-là (drf) : la direction n'attend pas que le pneu ait pris son angle, et ne laisse
       pas la voiture rentrer dans l'intérieur en sortie. Partie en glissade, c'est la direction suivie qui compte */
    const gT = gripOf(car), angK = (k) => { const u = Math.min(0.94, Math.abs(k) * v * v / gT); return Math.sign(k) * car.P.ap / 57.3 * (1 - Math.cbrt(1 - u)); };
    const kPath = !pit && ai.lw > 0.02 && Line.ready ? (x) => ai.lw * Line.kapAt(x) + (1 - ai.lw) * T.curvAt(x) : (x) => T.curvAt(x);
    const cap = pit || v < 12 || car.fun || Math.abs(car.tx || 0) > 1.4 ? capRoute(car) : car.th - (car.sb || 0) - angK(kPath(pj.s)), dAng = pit || v < 12 || car.fun ? 0 : (angK(kPath(pj.s + 0.16 * v)) - angK(kPath(pj.s))) / 0.16;          // dAng : rotation de plus, le temps que l'angle change
    const err = normAngle(Math.atan2(ax, az) - cap);
    let wDes = v * 2 * Math.sin(err) / Math.max(4, Math.hypot(ax, az));          // R13 : courbure de poursuite sur la vraie distance au point visé (avant : la distance le long de l'axe, plus longue en virage)
    /* audit 8 (lot A) : sur la ligne, en air libre, direction par la courbure de la ligne (anticipée de 0,15 s, le temps que la voiture pivote)
       corrigée par l'écart de cap et l'écart latéral (pulsation 2 rad/s, amortissement 0,75). La poursuite d'un point à 30-50 m tournait
       trop tôt à l'entrée (corde coupée d'un mètre), prenait toute l'adhérence avant le freinage, et l'IA arrivait trop vite au sommet.
       Pas en kart : sur ses circuits serrés, avec l'essieu rigide, la poursuite reste plus rapide (kart2 : 38,2 s contre 38,9 s) */
    /* audit 8 (lot E) : pas quand une voiture roule à sa hauteur, même à un couloir et demi : la ligne d'une chicane ou d'une entrée de
       virage traverse la piste jusqu'à 10 m/s, et la direction par la courbure ne corrige l'écart latéral que faiblement ; l'IA coupait à
       travers sa voisine (penal.js : « changement de ligne » à 9-12 m/s en travers, voiture sans dérive ni lacet). La poursuite, elle,
       respecte la place laissée à la voisine (aimLat borné) */
    if (!pit && car.kind !== 'kart' && Line.ready && ai.lw > 0.6 && !close && !side && ai.mode === 'follow' && !ai.rec && v > 15) {
      const lwq = ai.lw, sl = lwq * (Line.latAt(pj.s + 3) - Line.latAt(pj.s - 3)) / 6, ka = T.curvAt(pj.s), thP = pj.th + Math.atan(sl / Math.max(0.3, 1 - ka * pj.lat));
      const eP = normAngle(cap - thP), eY = pj.lat - ai.lat, kff = lwq * Line.kapAt(pj.s + v * (0.03 + car.P.tau)) + (1 - lwq) * ka;
      const wn = 2, wFB = v * kff + dAng - 2 * 0.75 * wn * eP - clamp(wn * wn / v * eY, -0.25, 0.25);
      const bl = clamp((ai.lw - 0.6) / 0.3, 0, 1); wDes = lerp(wDes, wFB, bl);
    }
    /* une voiture à côté : on tient son couloir au plus près (courbure du couloir, cap et écart en travers, rotation déjà lancée comprise). La poursuite d'un
       point à 30 m coupait le virage et revenait trop tard */
    else if (!pit && (close || side) && !car.fun && !ai.rec && v > 15) {
      const kl = T.curvAt(pj.s + v * (0.03 + car.P.tau)), kL = kl / Math.max(0.3, 1 - kl * pj.lat), eP = normAngle(cap - pj.th), eY = pj.lat - ai.lat, wn = 2.2;
      wDes = v * kL + dAng - 2 * wn * eP - clamp(wn * wn / v * eY, -0.3, 0.3);
    }
    const wCap = 1.1 * gripOf(car) * (1 - (car.P.lt || 0) * (car.lt || 0)) / Math.max(v, 4);          // comme dans stepCar : le poids qui bascule ouvre ou ferme le virage
    const wSus = pit || car.fun ? wCap : gripOf(car) * lerp(1.1, 0.97, smooth01(((car.tx || 0) - 0.45) / 0.5)) / Math.max(v, 4);          // pneu encore peu chargé : on peut pivoter plus vite, le temps qu'il prenne son angle          // R13 : rotation que les pneus TIENNENT (la physique en permet 10 % de plus, le temps de pivoter, mais l'excès devient une glissade)
    let wD = wDes; if (Math.abs(wD) > wSus) { wD = Math.sign(wD) * wSus; if (!pit) {          // trop vite pour la courbe : on lève le pied (resserrer) au lieu de braquer jusqu'à la glissade
        const latP = pj.lat + 0.8 * (car.vx * pj.lx + car.vz * pj.lz), room = wDes > 0 ? latP - Math.max(1 - T.HW, bLo) : Math.min(T.HW - 1, bHi) - latP,          // refonte 2027 : la place s'arrête à la voisine, pas seulement au bord (en sortie d'épingle à deux de front, celle de l'intérieur poussait l'autre dans le mur)
           ex = vC > v + 1.5, gain = ex && room > 1.5 ? clamp((3.5 - room) * 2, 0, 4) : 4, thr0 = car.thr;
        car.thr = Math.min(car.thr, clamp(1 - (Math.abs(wDes) / wSus - 1) * gain, 0, 1));
        { const s0 = outP ? 1.03 : 1.12; if ((side || close) && Math.abs(wDes) > s0 * wSus && (car.tx || 0) > 0.45 && v > 12) car.brk = Math.max(car.brk, clamp((Math.abs(wDes) / wSus - s0) * (outP ? 3 : 2), 0, 0.5)); }          // une voiture à côté et le virage trop serré pour la vitesse : on freine un peu au lieu d'élargir sur elle
        if (ex && room > 0.5) {          // audit 8 (lot A) : plutôt que la roue libre, juste assez de gaz pour garder la vitesse (traînée et frottement du virage compensés)
          const A = pf.accel * Math.max(0.05, 1 - Math.pow(clamp(v / pf.vMax, 0, 1.3), PH.accelExp)), C = PH.coastA + PH.coastB * v * v, S = PH.scrub * gripOf(car); car.thr = Math.max(car.thr, Math.min(thr0, clamp((C + S) / (A + C), 0, 1))); }
      } }
    /* audit 8 (lot A) : en sortie de virage (la limite devant est plus haute que ma vitesse), on garde les gaz tant qu'il reste de la largeur
       à l'extérieur : la voiture élargit un peu, comme un pilote. Avant : un mètre de trop et les gaz étaient coupés (GT · Collines : 50 m
       en roue libre à chaque sortie, 176 km/h au lieu de 206). w > 0 tourne vers les lat > 0 : le bord extérieur est du côté opposé ;
       la place se compte là où la voiture sera dans 0,8 s (sa dérive en travers comprise), sinon elle file hors de la piste */
    /* audit 8 : à basse vitesse, c'est l'angle de braquage qui limite la rotation (wGeo, comme dans stepCar), pas l'adhérence : au-dessous
       de 30 à 40 km/h, l'IA ne braquait qu'une fraction de ce qu'il fallait (épave à 15 km/h, cap à 40° vers la piste : 7 % de braquage,
       elle traversait toute la piste au lieu de longer le bord ; remises en piste et manœuvres lentes en général) */
    const wGeo = Math.max(0.3, v) * Math.tan(PH.maxSteer) / (car.wb || CFG.car.wheelbase);
    const x = clamp(wD / Math.min(wCap, wGeo), -1, 1);
    car.steer = clamp(Math.sign(x) * Math.pow(Math.abs(x), 1 / 1.25) * (ai.lockT > 0 ? 0.35 : 1) - (car.pull || 0), -1, 1);          // R13 : roues bloquées, la voiture tire tout droit ; audit 8 (lot E) : direction faussée par un choc, on tient le volant contre (avant : la voiture tournait à 65-75 % de ce que l'IA croyait, d'un côté)
    if (ai.rj && v < 10 && latV(car) * Math.sign(pj.lat) < -0.15 && Math.abs(pj.lat) < Math.abs(ai.rjL) + 0.4) { car.thr = 0; car.brk = 1; }          // audit 8 : reprise prudente, arrivée au bord et encore tournée vers le milieu : elle s'arrête le temps qu'on passe (au pas seulement : lancée, elle longe le bord sans piler ; refonte 2027, tout un peloton s'arrêtait derrière elle)

    // ---- 5. remise en piste (voiture en travers / à l'envers) : demi-tour en trois temps, marche arrière puis avant,
    //         avec un sens de rotation choisi UNE fois à l'entrée (face à la mauvaise direction, le signe de l'erreur oscille autour de ±π)
    if (Math.abs(err) > 1.35 && v < 14) {
      if (!ai.rec) { ai.rec = true; ai.recT = 0; ai.recDir = Math.abs(err) > 2.7 ? (pj.lat < 0 ? -1 : 1) : (Math.sign(err) || 1); }
    } else if (Math.abs(err) < 0.6) ai.rec = false;
    if (ai.rec) {
      ai.recT += dt;
      if (Math.floor(ai.recT / 1.6) % 2 === 0) { car.thr = 0; car.brk = 1; car.steer = -ai.recDir; }   // en arrière, le braquage est inversé
      else { car.thr = 1; car.brk = 0; car.steer = ai.recDir; }
    }

    // ---- 6. collé derrière une voiture à l'arrêt, dans son axe : à l'arrêt on ne peut pas braquer => on recule un peu, nez vers le côté dégagé
    if (ai.backT > 0) {
      ai.backT -= dt; car.thr = 0; car.brk = 1;
      car.steer = ai.mode === 'pass' ? -ai.passSide : 0;       // en marche arrière le braquage est inversé
    } else if (v < 1.5 && lead && leadDs - car.hl - lead.hl < 3 && !ai.rec) {
      ai.stuckT += dt;
      if (ai.stuckT > 2.5) { ai.backT = 1.2 + 1.2 * G.rand(); ai.stuckT = 0; ai.cool = 0; }
    } else ai.stuckT = Math.max(0, ai.stuckT - dt);

    // ---- 7. erreurs de pilotage : plus fréquentes dans un peloton serré et sous la pluie. Refonte 2027 (QCM : « souvent, ça fait vivre la course ») : trois fois
    //      plus qu'avant, surtout des blocages de roues et des sorties larges, mais jamais quand ça t'enverrait la voiture dedans.
    //      Refonte R13 : à l'approche d'un virage, blocage de roue (fumée, la voiture tire tout droit), freinage trop tardif ou sortie large ;
    //      tête-à-queue plus rare. Plus fréquentes sous la pression d'un poursuivant (« Fragile » encore plus, et la sortie large domine),
    //      en fin de relais sur des pneus usés, chez les moins doués. Seuil de vitesse relatif à la voiture (un kart se trompe aussi)
    if (R.flag === 'green' && !pit && !car.finished && !ai.rec && car !== G.player && v > 0.45 * pf.vMax && (R.state === 'qualy' ? ai.qRun === 'lap' : G.time - R.greenTime > 10) && CFG.ai.mistakes * Diff.mist > 0) {          // lot A4 : en qualifications, des fautes dans les tours lancés
      const kc = Line.ready ? Line.kapAt(pj.s + clamp(v, 25, 90), true) : 0, kc2 = T.curvAt(pj.s + clamp(v, 25, 90)), corner = Math.abs(kc) > 1 / 260 || Math.abs(kc2) > 1 / 200;
      if (corner) {
        const traffic = close || car.draft > 0.35 || leadDs < 14, pr = ai.press > 0.6 ? (ai.trait === 'fra' ? 2.6 : 1.7) : 1, worn = 1 + 2.5 * smooth01(((car.tire || 0) - 0.45) / 0.4);
        const tm = (foeD < 25 ? (mood > 0 ? 1.3 : ai.trait === 'fra' ? 1.6 : 1) : 1) * (TRAITS[ai.trait] ? TRAITS[ai.trait].mist * (ai.trait === 'rain' && Weather.wet > 0.2 ? 0.6 : 1) : 1);
        const sage = close && side && Math.abs(T.wrapDelta(G.player.pj.s, pj.s)) < 9 || (lead && leadDs < 16 && human(G, lead));
        if (G.rand() < 0.0034 * (1 + 1.3 * clamp(Weather.wet || 0, 0, 1)) * (0.5 + ai.aggr) * (1.3 - 0.6 * ai.skill) * (traffic ? 2.5 : 1) * pr * worn * CFG.ai.mistakes * Diff.mist * tm * dt) {
          const u = G.rand(), K = G.stats.mk || (G.stats.mk = { lock: 0, late: 0, wide: 0, spin: 0 }), sd = -Math.sign(kc || kc2) || 1;
          /* ovale, dans le peloton : pas de tête-à-queue spontané (à 70 m/s, il fauchait la moitié du peloton : 8 voitures sur 20 dans une course de 150 s),
             et la voiture qui élargit ne monte que d'une demi-voie (elle « décroche ») */
          const ovP = traffic && LINE_TW < 1, pSpin = ovP || sage ? 0 : (0.05 + 0.06 * clamp(Weather.wet || 0, 0, 1)) * (ai.trait === 'reg' ? 0.5 : 1) * (worn > 1.5 ? 2 : 1), pWide = pr > 1 ? 0.45 : 0.3;
          if (sage) { ai.wideT = 1; ai.wideD = sd * 0.4; K.wide++; }          // un humain tout près : il s'élargit à peine
          else if (u < pSpin) { car.w += (G.rand() < 0.5 ? -1 : 1) * (1.8 + 1.2 * G.rand()) * (ai.trait === 'reg' ? 0.75 : 1); K.spin++; }          // l'arrière décroche
          else if (u < pSpin + pWide) { ai.wideT = 1.3; ai.wideD = sd * (ovP ? 0.5 : 1); K.wide++; }          // trajectoire élargie (sous pression surtout)
          else if (u < pSpin + pWide + 0.3) { ai.errT = 1.6; ai.errK = 1.07; K.late++; }          // freinage trop tardif : on arrive 7 % trop vite
          else { ai.lockT = 0.45 + 0.3 * G.rand(); ai.errT = 1.2; ai.errK = 1.03; K.lock++; }          // blocage de roue
          G.stats.mistakes++;
        }
      }
    }
  }
  return { make, front, tune, control, gripOf, speedLimit, sync, aiSt };
})();

/* ---------- lot 4 de la refonte : l'humeur des pilotes ----------
   Une voiture percutée en veut à la fautive (celle que désignent les commissaires, Rules.fault) : ai.foe (son id) et ai.revenge (secondes
   de rancune, qui s'écoulent quand les deux voitures sont proches). La réaction suit le caractère : voir AI.control. Elle s'éteint quand
   le pilote repasse devant : il a eu sa revanche. Personne ne percute exprès.
   ai.mem (0 à 10) : ce qu'il te reproche, à toi seulement, d'une course à l'autre ; gardé dans la carrière (drivers[id].grudge) ou dans la
   sauvegarde de course rapide (mem), et seulement à la fin d'une course : une course abandonnée ne compte pas. Ni en ligne ni dans les défis,
   où tout le monde doit avoir les mêmes adversaires. */
const Humeur = (() => {
  const SEUIL = 1.5;          // à partir de là, il s'en souvient au départ suivant
  const HOT = { agg: 1, irr: 1, def: 1, cal: -1, fra: -1 };
  /* 1 sanguin, 0 normal, -1 prudent ; une rivalité déjà chaude en carrière (hotRv) l'emporte sur le caractère */
  const mood = (ai) => (ai.hotRv ? 1 : HOT[ai.trait] || (ai.aggr > 0.7 ? 1 : ai.aggr < 0.25 ? -1 : 0));
  const car = (G, id) => { const c = G.cars[id]; if (c && c.id === id) return c; return G.cars.find((x) => x.id === id) || null; };
  const store = (G) => (G.special || G.netRun ? null : G.mode === 'career' ? G.career && G.career.drivers : G.mode === 'quick' ? G.profile.mem || {} : null);
  const memOf = (G, S, id) => (G.mode === 'career' ? (S[id] ? S[id].grudge : 0) : S[id]) || 0;
  function start(G) {
    G._humSaid = false; G._ramT = 0; G._ramN = 0; const S = store(G); if (!S) return;
    for (const c of G.cars) if (c.ai && !c.absent && c !== G.player) { const a = c.ai; a.memOn = true; a.mem = memOf(G, S, c.id); if (a.mem >= SEUIL) { a.foe = G.player.id; a.revenge = 40 + 10 * a.mem; } }
  }
  function blame(G, c, by, vn, k) {
    const a = c.ai; if (!a || c === G.player) return;
    if (by === G.player) a.mem = Math.min(10, a.mem + k * (vn >= 14 ? 1.6 : vn >= 8 ? 1 : 0.5) * (1 + 0.3 * mood(a)));
    if (k < 1) return;
    const s = 30 + 2 * vn; a.hitT = G.time; if (a.foe === by.id) a.revenge = Math.max(a.revenge, s); else if (s > a.revenge) { a.foe = by.id; a.revenge = s; }
  }
  /* un choc : off, la fautive (null : accident de course, un petit reproche seulement) */
  function hit(G, off, vic, a, b, vn) { if (off && vic) blame(G, vic, off, vn, 1); else if (vn >= 6) { blame(G, a, b, vn, 0.3); blame(G, b, a, vn, 0.3); } }
  /* ce que le choc lui a coûté, jugé 2,5 s plus tard (Rules.judge) */
  function cost(G, off, vic, big) { if (off === G.player && vic.ai) vic.ai.mem = Math.min(10, vic.ai.mem + (big ? 1.2 : 0.4)); }
  /* il est repassé devant : quitte (sauf juste après le choc, ou rivalité de carrière) */
  function even(G, c, now) {
    const a = c.ai; if (!now && (a.hotRv || G.time - a.hitT < 4)) return; const me = a.foe === G.player.id, was = mood(a) >= 0;
    a.revenge = 0; a.foe = -1; if (me) { a.mem *= 0.4; if (was) G.detail(T('{n} a pris sa revanche : c\'est oublié', { n: c.name }), 2200); }
  }
  /* refonte 2027 (QCM : « rare, et puni ») : le coup exprès. Un pilote sanguin à qui tu as fait au moins deux mauvais coups te serre quand vous êtes côte à
     côte, hors virage. Une fois par course au plus, une fois sur trois, jamais en ligne, ni dans un défi, ni quand il n'y a pas de commissaires pour
     le punir : 10 secondes, toujours (Rules.contact). Ensuite vous êtes quittes */
  function expres(G, c) {
    const a = c.ai, p = G.player, R = G.race; if (G._ramT > G.time || G._ramN || a.mem < 4 || mood(a) < 1 || !store(G) || G.noPen || !Sport.of(G).contact || R.state !== 'green' || G.time - (R.greenTime || 0) < 30) return;
    if (Math.abs(Track.wrapDelta(p.pj.s, c.pj.s)) > 2.5 || Math.abs(Track.curvAt(c.pj.s)) > 1 / 500 || c.vf < 12) return;
    G._ramT = G.time + 25; if (G.rand() < 0.34) { a.ram = 1.4; a.ramT = G.time + 3; G._ramN = 1; }
  }
  /* un seul message par course, quand le premier fâché est tout près */
  function warn(G, c) {
    if (G._humSaid || G.race.state !== 'green' || G.time - (G.race.greenTime || 0) < 12 || G.time - c.ai.hitT < 3 || c.ai.hotRv) return; G._humSaid = true;
    G.toast(T(c.ai.hitT > 0 ? '{n} t\'en veut pour ce contact. Méfie-toi.' : '{n} n\'a pas oublié votre accrochage. Méfie-toi.', { n: c.name }), 2800);
  }
  /* fin de course : la mémoire est gardée. Course rapide : un cinquième s'efface ; en carrière, Meta.recordRace s'en charge */
  function save(G) {
    const S = store(G); if (!S) return; const quick = G.mode === 'quick'; if (quick) G.profile.mem = S;
    for (const c of G.cars) { const a = c.ai; if (!a || !a.memOn) continue; a.memOn = false; if (!quick) { if (S[c.id]) S[c.id].grudge = a.mem; } else if (a.mem * 0.8 >= 0.3) S[c.id] = Math.round(a.mem * 80) / 100; else delete S[c.id]; }
  }
  /* pour l'écran : 1 il t'en veut, -1 il se méfie de toi, 0 rien */
  const toYou = (G, c) => (c.ai && c.ai.revenge > 0 && c.ai.foe === G.player.id && c !== G.player ? (mood(c.ai) < 0 ? -1 : 1) : 0);
  return { expres, SEUIL, mood, car, start, hit, cost, even, warn, save, toYou };
})();

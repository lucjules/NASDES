'use strict';
/* =====================================================================
   Finitions, lot 4 · L'ARGENT DE LA CARRIÈRE — logique pure, sans DOM (détail : docs/ARGENT.md).
   Le modèle est celui d'une carrière de pilote de monoplace moderne :
   - le PILOTE sous contrat gagne surtout son salaire ; s'y ajoutent des primes de résultat (les dix premiers), l'objectif de l'écurie
     et son sponsor. Il ne paie jamais la voiture : il dépense pour lui (agent, préparation, casque), et met de côté pour racheter une écurie ;
   - l'ÉCURIE paie la voiture avec des points de développement, gagnés à chaque manche. Les moins bien classées en reçoivent davantage.
     Le pilote choisit les pièces, ou seulement la priorité (c.prio) s'il laisse faire l'écurie. Son argent à lui aide aussi : accélérer
     ou réparer une pièce, essais privés, mécanicien, installations (PERSO) ;
   - le PATRON a la vraie caisse d'une écurie (BOSS fois l'échelle d'un pilote) et un plafond de dépenses par saison (13m-patron.js).
   L'échelle : pour chaque catégorie, le salaire de départ et la prime d'une victoire, en euros par course (SCALE). Tout le reste en
   découle par ecoOf (13e-catcareer.js). Rien ne dépend plus de la durée des courses. Le mode histoire garde ses propres montants.
   ===================================================================== */
const Argent = (() => {
  const C = CFG.career, V = 4;          // volet C 2e passe : migration douce depuis V3 (voir migrate)          // V : version de l'échelle, écrite dans la sauvegarde (c.ecoV)
  /* [salaire par course, prime d'une victoire] au premier niveau, dans une petite écurie. À régler ici */
  const SCALE = {
    kart: [200, 500], legends: [500, 900], midget: [800, 1300], freg: [900, 1500], late: [1500, 2500], mod: [1500, 2500], drift: [3000, 5000], sprint: [3500, 5000],
    rx: [4000, 6000], retro: [4000, 6000], smod: [4000, 6000], heavy: [4000, 6000], tour: [5000, 7000], truck: [5000, 7000], fesp: [8000, 12000], gt: [8000, 10000], endu: [15000, 18000],
    stock: [15000, 20000], fe: [20000, 20000], indy: [30000, 30000], hyper: [35000, 35000], gp: [60000, 50000], derby: [500, 1000], mower: [500, 1000], monster: [5000, 8000]
  };
  const of = (cat) => SCALE[cat] || [2000, 3000];
  const BOSS = 8;          // une écurie brasse huit fois les primes de son pilote
  const SEASON = 3;          // pilote sous contrat : poids du sponsor, du championnat et de la montée, qui ne tombent qu'une fois par saison
  const BONUS = [1, 0.7, 0.5, 0.35, 0.28, 0.22, 0.16, 0.12, 0.08, 0.05, 0.03, 0.02, 0.01, 0.008, 0.006, 0.005, 0.004, 0.003, 0.0025, 0.002, 0.0015, 0.001];          // volet C : plus de falaise après la 13e place, la prime descend jusqu'au bout du plateau          // prime de résultat, en part d'une victoire : jusqu'au 13e, sans falaise après le 10e (volet C)
  const pilot = (c) => Pilote.on(c) && !Patron.on(c) && !c.owner;          // sous contrat : l'écurie paie la voiture
  /* échelle de la catégorie pour tous les gains de CFG (payTop…) ; l'ancienne « eco » de la catégorie ne sert plus qu'au mode histoire */
  const ecoCat = (cat, boss) => of(cat)[1] * 2 / CFG.eco.payTop * (boss ? BOSS : 1);
  const eco = (c) => (!c || !CAT[c.cat] ? 1 : c.storyKey ? CAT[c.cat].eco : ecoCat(c.cat, Patron.on(c)));
  const seasonK = (c) => (pilot(c) ? SEASON : 1);
  /* arrondi lisible : 10 € en karting, 1 000 € en Grand Prix */
  const round = (n) => { const a = Math.abs(n), s = a < 200 ? 1 : a < 1000 ? 10 : a < 10000 ? 50 : a < 100000 ? 500 : 1000; return Math.round(n / s) * s; };          // volet C : au centime près sous 200 € (les petites primes de karting ne sautent plus de 17 %)
  const divK = (div) => (C.divs[div] || C.divs[0]).pay / C.divs[0].pay;
  /* volet C : la durée des courses choisie à la création module les gains (exposant 0,75 : presque proportionnel au temps réel,
     sans rendre les courses courtes invivables). Courtes ×0,77 · Moyennes ×1 · Longues ×1,32. Les prix (ref) ne suivent pas :
     courir plus longtemps rapporte vraiment davantage, au lieu d'être un piège à temps réel. */
  const durK = (c) => { const L = typeof RACE_LEN !== 'undefined' ? RACE_LEN[c && c.raceLen != null ? c.raceLen : 1] : null; return L ? Math.pow(L.k, 0.75) : 1; };

  /* ---------- ce que gagne un pilote ---------- */
  /* salaire d'une course : la catégorie, le niveau, la force de l'écurie (× 0,65 à × 2,3), et 30 % de plus pour un premier pilote */
  function salary(c, t, status, cat, div) {
    const tr = c.tr && c.tr[t] != null ? c.tr[t] : 0.42;
    return round(of(cat || c.cat)[0] * divK(div == null ? c.div : div) * clamp(1 + (tr - 0.42) * 2.4, 0.6, 2.4) * (status === 1 ? 1.3 : 1) * durK(c));
  }
  const win = (c) => of(c.cat)[1] * divK(c.div) * durK(c);
  const bonusK = (rank) => { if (!(rank >= 1)) return 0; const i = Math.min(rank - 1, BONUS.length), a = Math.floor(i), x = BONUS[a] || 0, y = BONUS[a + 1] || 0; return x + (y - x) * (i - a); };
  /* prime d'une place, sous contrat, au niveau de difficulté de la carrière. v : la manche (Career.venue), dont les primes comptent :
     c'est exactement ce que paie Game.settle */
  const fieldOf = (c, v) => (c.cat === 'drift' ? CFG.race.cars : Math.min(CFG.race.cars, catDisc(c).field || 99, v && FIELD[v.track] || 99));          // drift : la place est celle du tableau complet
  const prize = (c, r, v) => round(CFG.eco.payTop * (CFG.career.divs[c.div] || CFG.career.divs[0]).pay * diffFromSkill(c.skill).pay * ecoOf(c) * (v ? v.pay : 1) * durK(c) * bonusK(r));
  /* la prochaine course, ligne par ligne, pour « Mon argent » : places payées, rival, part de la course sprint */
  function next(c) {
    const v = Career.venue(c), n = fieldOf(c, v); let last = 0; for (let r = 1; r <= n && prize(c, r, v) > 0; r++) last = r;
    const s = Weekend.on(c) && Weekend.prog(c).find((x) => x.k === 'sprint');
    return { v, n, last, at: (r) => prize(c, r, v), rival: rivalPay(c, v), sprint: s ? clamp(sprintLaps(v, s) / Math.max(1, v.laps), 0.2, 1) : 0 };
  }
  const rivalPay = (c, v) => Math.round(CFG.career.rivalPay * (CFG.career.divs[c.div] || CFG.career.divs[0]).pay * diffFromSkill(c.skill).pay * (v ? v.pay : 1) * ecoOf(c) * durK(c) / 10) * 10;          // une seule source : hub, règlement, « Mon argent » (N-C1)
  const canSpend = (c) => !((c && c.debt) > 0);          // dette en cours : pas de dépense discrétionnaire (N-C21)
  /* C1/C11 (v3) : crise financière à deux niveaux, chiffrée. Niveau 1 : dette > 0 en fin de saison.
     Niveau 2 : dette > la moitié d'une victoire (patron : 0,5·W ; pilote : 0,5·prime de victoire).
     Effets : sponsor principal ×0,7 / ×0,5, plafond de dépenses patron −15 % / −30 %, un partenaire
     de moins au niveau 2, pas d'entrée dans une catégorie au-dessus au niveau 2. Sortie : dette à zéro
     (remboursement volontaire ci-dessous, ou primes de fin de saison) ; intérêts de report 10 %. */
  const crisisUnit = (c) => (Patron.on(c) ? Patron.W(c) : win(c));          /* l'unité de dette : une victoire de l'écurie (patron) ou du pilote */
  const crisisOf = (c) => { if (!c || !(c.debt > 0)) return 0; const unit = crisisUnit(c); return c.debt > unit ? 3 : c.debt > 0.5 * unit ? 2 : 1; };          /* C1 v6 : niveau 3, dette > une victoire entière */
  const crisisK = (c) => [1, 0.7, 0.5, 0.3][clamp(c && c.crisis | 0, 0, 3)];
  /* C1/C11 v7 · faillite définitive, juste et avec sortie : elle ne tombe jamais sans avertissement chiffré, sauf dette
     manifestement irrécupérable. Deux fins de saison de suite en crise grave (niveau ≥ 2, dette > ½ victoire) après les
     primes, ou une dette > 2,5 victoires d'un coup : l'écurie du patron est vendue d'office (Patron.bankruptcy, il reste
     pilote sous contrat) ; sans écurie, la dette est restructurée une fois (plafond ½ victoire, le reste effacé).
     Sorties avant l'échéance : rembourser (ci-dessous), vendre l'écurie soi-même au prix plein (Patron.sell, intersaison),
     ou finir une saison sous le niveau 2 (le compteur crisisYears repart de zéro). */
  const BANKRUPT_RATIO = 2.5, BANKRUPT_YEARS = 2;
  function bankruptRisk(c) {
    const unit = Math.max(1, crisisUnit(c)), debt = Math.max(0, (c && c.debt) || 0), ratio = debt / unit, years = clamp((c && c.crisisYears) | 0, 0, 9), level = crisisOf(c);
    return { unit: Math.round(unit), debt, ratio: Math.round(ratio * 100) / 100, years, level, warn: level >= 2 && years < BANKRUPT_YEARS && ratio <= BANKRUPT_RATIO,
      bankrupt: debt > 0 && (ratio > BANKRUPT_RATIO || (level >= 2 && years >= BANKRUPT_YEARS)), limit: Math.round(BANKRUPT_RATIO * unit) };
  }
  function repayDebt(c) { if (!c || !(c.debt > 0) || !(c.money > 0)) return 0; const paid = Math.min(c.money, c.debt); c.money -= paid; c.debt -= paid; if (typeof Inter !== 'undefined') Inter.book(c, 'costs', paid); if (!c.debt) { c.crisis = 0; c.crisisYears = 0; } return paid; }
  /* C19 v7 · l'échelle d'une offre, quelle qu'elle soit (renouvellement, montée, autre discipline, engager son écurie,
     vendre et signer, offre d'autres catégories) : salaire de base et prime de victoire LÀ-BAS, division et durée des
     courses comprises ; bossWin : la prime de victoire de l'écurie si on y engage son équipe (Patron.winPay). */
  function offerScale(c, o) {
    o = o || {}; const cat = CAT[o.cat] ? o.cat : c.cat, div = clamp(o.cat && o.cat !== c.cat ? (o.div | 0) : (o.div != null && o.cat ? o.div | 0 : c.div | 0), 0, C.divs.length - 1), k = divK(div) * durK(c);
    return { cat, div, salary: round(of(cat)[0] * k), win: round(of(cat)[1] * k), bossWin: typeof Patron !== 'undefined' && Patron.winPay ? Math.round(Patron.winPay(c, cat, div)) : 0 };
  }
  /* la même échelle en texte, pour toutes les cartes d'offre (fmtMoney/T sont définis plus tard, lus à l'appel) */
  function scaleLabel(c, o) {
    const q = offerScale(c, o), m = (n) => (typeof fmtMoney === 'function' ? fmtMoney(n) : n + ' €');
    const base = m(q.salary) + ' / ' + m(q.win);
    return o && o.kind === 'bossup' && q.bossWin ? base + ' · ' + T('victoire écurie {m}', { m: m(q.bossWin) }) : base;
  }
  const sprintLaps = (v, s) => Math.max(3, Math.round(v.laps * (s.dist || 0.35)));
  const goalPay = (c) => round(3 * (c.dc ? c.dc.salary : c.salary));          // objectif de l'écurie tenu : trois salaires, en fin de saison
  /* une saison ordinaire dans la catégorie : les prix de ce que le pilote s'offre en suivent l'échelle */
  /* volet C : ref ne suit la longueur de saison qu'à moitié (racine carrée autour du calendrier normal de la catégorie) :
     une saison longue gagne plus de manches sans que chaque prix annuel double, une saison courte n'est pas étranglée.
     Ni la durée des courses (durK) ni ce facteur ne gonflent les prix : ce sont les gains qui bougent. */
  const ref = (c) => { const base = typeof CatCareer !== 'undefined' && CatCareer.baseRaces ? CatCareer.baseRaces(c) : Math.max(6, Career.races(c)); return (of(c.cat)[0] * divK(c.div) + 0.4 * of(c.cat)[1] * divK(c.div)) * base * Math.sqrt(Math.max(5, Career.races(c)) / base); };
  /* volet C : ce qui se garde toute la carrière (installations, casques de créateur) a un prix plancher, à l'échelle d'une
     catégorie moyenne : l'acheter en karting ne le rend plus presque gratuit pour le Grand Prix. */
  const REF_FLOOR = 25000, REF_CEIL = 60000, refFloor = (c) => { const r = ref(c); return r >= REF_FLOOR ? Math.min(r, REF_CEIL) : Math.round(Math.sqrt(r * REF_FLOOR)); };          /* N-C12 v6 : sous le plancher, prix progressif en racine (plus de falaise, arbitrage borné) */          // borné des deux côtés : ni arbitrage karting, ni prix absurdes en GP (volet C)

  /* ---------- la voiture : l'écurie paie en points de développement ---------- */
  const staffCost = (lvl) => 40 * ((lvl | 0) + 1);          // un ingénieur ou un technicien de plus à l'écurie (page Voiture)
  const UPS = ['engine', 'tires', 'body', 'crew'], COST = [15, 25, 40, 55, 75], upsOf = (c) => (c && !c.storyKey && Sport.of(catDisc(c).id).stops === 'none' ? UPS.filter((k) => k !== 'crew') : UPS) /* sans arrêt en course, l'équipe aux stands ne sert à rien */;          // points, du niveau 1 au niveau 5
  const PRIO = [
    { k: '', d: '', name: 'Équilibré', hint: 'La partie la plus en retard passe d\'abord.' }, { k: 'engine', d: 'engine', name: 'Moteur', hint: 'Vitesse de pointe et accélération.' },
    { k: 'tires', d: 'aero', name: 'Pneus et tenue de route', hint: 'Adhérence, freinage et usure des pneus.' }, { k: 'body', d: 'chassis', name: 'Carrosserie', hint: 'Moins de dégâts dans les contacts.' },
    { k: 'crew', d: 'rel', name: 'Équipe aux stands', hint: 'Des arrêts plus courts.' }
  ];
  const upName = (k) => T(PRIO.find((x) => x.k === k).name);
  const upCost = (lvl) => COST[clamp(lvl | 0, 0, COST.length - 1)];
  /* ---------- ce que l'argent du pilote fait avancer, dès la première saison (prix en part d'une saison ordinaire) ----------
     installations personnelles : gardées toute la carrière, d'écurie en écurie */
  const PERSO = [
    { id: 'simu', name: 'Simulateur à la maison', fx: '+2 pièces à dépenser par course à chaque niveau' },
    { id: 'atel', name: 'Atelier personnel', fx: 'Améliorations prêtes 5 % plus vite à chaque niveau' },
    { id: 'gym', name: 'Salle de sport', fx: 'Compétences du pilote : 20 % d\'expérience en plus à chaque niveau' }
  ];
  const PERSO_K = [0.09, 0.18, 0.32], MECH_K = 0.12, TEST_K = 0.06, TEST_PTS = 8;
  const persoLv = (c, id) => (c.perso && pilot(c) ? c.perso[id] | 0 : 0), persoOf = (c) => c.perso || (c.perso = { simu: 0, atel: 0, gym: 0, mech: 0, test: 0 });
  const persoPrice = (c, id) => round(PERSO_K[Math.min(PERSO_K.length - 1, persoLv(c, id))] * refFloor(c));
  const pay1 = (c, n) => { if (!pilot(c) || !canSpend(c) || c.money < n) return false; c.money -= n; Inter.book(c, 'perso', n); return true; };
  function buyPerso(c, id) { if (!PERSO.some((x) => x.id === id) || persoLv(c, id) >= PERSO_K.length || !pay1(c, persoPrice(c, id))) return false; persoOf(c)[id]++; return true; }
  /* mécanicien personnel, pour la saison : pièces plus vite prêtes et montages plus sûrs */
  const hasMech = (c) => !!(c.perso && pilot(c) && c.perso.mech === c.season), mechPrice = (c) => round(MECH_K * ref(c));
  function buyMech(c) { if (hasMech(c) || !pay1(c, mechPrice(c))) return false; persoOf(c).mech = c.season; return true; }
  /* essais privés : une journée de piste entre deux courses, des points de développement tout de suite */
  const testId = (c) => c.season * 100 + c.round, testOk = (c) => pilot(c) && Temps.left(c) > 1 && !(c.perso && c.perso.test === testId(c)), testPrice = (c) => round(TEST_K * ref(c));
  function buyTest(c) { if (!testOk(c) || !pay1(c, testPrice(c))) return false; persoOf(c).test = testId(c); Pilote.dcOf(c).dev.pts += TEST_PTS; return true; }
  const speed = (c) => (1 - 0.05 * persoLv(c, 'atel')) * (hasMech(c) ? 0.85 : 1);          // durée des pièces
  const sanPerso = (x) => { if (!x || typeof x !== 'object') return null; const I = (v, b) => (typeof v === 'number' && isFinite(v) ? Math.round(clamp(v, 0, b)) : 0); return { simu: I(x.simu, PERSO_K.length), atel: I(x.atel, PERSO_K.length), gym: I(x.gym, PERSO_K.length), mech: I(x.mech, 999), test: I(x.test, 99999) }; };
  /* dotation de la fédération après chaque course : la dernière écurie du classement reçoit deux fois et demie plus que la première */
  function grant(c) {
    if (!pilot(c)) return 0; const n = TEAMS.length, i = Meta.teamStandings(c).findIndex((r) => r.t === Meta.ptOf(c));
    return Math.round((8 + 12 * (i < 0 ? 0.5 : i / Math.max(1, n - 1))) * clamp(10 / Career.races(c), 0.6, 1.6) * (1 + 0.25 * c.div)) + 2 * persoLv(c, 'simu');          // et davantage dans les divisions hautes, où les rivaux développent plus ; le simulateur du pilote aide aussi
  }
  /* la voiture qu'on trouve en arrivant dans une écurie où l'on n'a jamais couru : déjà développée si l'écurie est forte */
  const startUp = (c, t) => clamp(Math.round(((c.tr && c.tr[t] != null ? c.tr[t] : 0.4) - 0.35) * 5), 0, 3);

  /* ---------- ce que le pilote s'offre : un casque de créateur, gardé pour toutes ses carrières (meta.kit) ---------- */
  const KIT = [
    { id: 'flam', hpat: 7, name: 'Flammes', k: 0.05 }, { id: 'eclair', hpat: 8, name: 'Éclair', k: 0.09 },
    { id: 'etoile', hpat: 9, name: 'Étoiles', k: 0.15 }, { id: 'chrome', hpat: 10, name: 'Chrome', k: 0.28 }
  ];
  const kitPrice = (c, q) => round(refFloor(c) * q.k), hasKit = (meta, id) => !!(meta.kit && meta.kit[id]);
  function buyKit(c, meta, id) {
    const q = KIT.find((x) => x.id === id); if (!q || !pilot(c) || hasKit(meta, id)) return null; const p = kitPrice(c, q); if (!canSpend(c) || c.money < p) return null;          // casque personnel : pilote sous contrat, jamais la caisse de l'écurie (N-C9)
    c.money -= p; Inter.book(c, 'kit', p); (meta.kit = meta.kit || {})[id] = 1; return q;
  }
  const sanKit = (k) => { const o = {}; if (k && typeof k === 'object') { for (const q of KIT) if (k[q.id]) o[q.id] = 1; for (const ev of EPREUVES) if (k[Epreuves.giftId(ev)]) o[Epreuves.giftId(ev)] = 1; for (const c in CAT) if (k['ed_' + c]) o['ed_' + c] = 1; } return o; };          // ed_… : éditions gagnées en course rapide (15zzj1-mesvoitures.js)
  /* le grand but : la moins chère des écuries. Le marché ouvre à l'intersaison, dès la deuxième saison */
  function dream(c) {
    if (!pilot(c)) return null; let t = 0; for (let i = 1; i < TEAMS.length; i++) if (Patron.priceOf(c, i) < Patron.priceOf(c, t)) t = i;
    const price = Patron.priceOf(c, t); return { t, price, k: clamp(c.money / Math.max(1, price), 0, 1), open: Patron.market(c).length > 0 };
  }

  /* ---------- passer d'une échelle à l'autre ---------- */
  /* le sponsor de saison suit : racheter une écurie, la vendre */
  function rescale(c, f) {
    const g = (o) => { if (o) { o.reward = round((o.reward || 0) * f); if (o.per) o.per = round(o.per * f); } };
    g(c.contract); (c.sponsorOffers || []).forEach(g);
  }
  /* carrières d'avant cette échelle : contrat, offres et sponsor recalculés. L'argent d'un pilote ne bouge pas ; la caisse d'un patron
     suit ses nouvelles recettes. Appelé une seule fois, à la lecture (12-save.js) */
  const MONSTER = 8;          // V3 : un camion monstre coûtait le prix d'une tondeuse ; son argent est multiplié par huit, celui des autres ne change pas
  function migrate(o, from) {
    if (from === 3) {          // V4 (volet C) : échelles inchangées, on recale salaires et sponsor sur la durée des courses, et on le dit une fois (N-C14)
      if (!o.started || o.storyKey || !CAT[o.cat]) return;
      const d = o.dc;
      if (!Patron.on(o) && d && !o.owner) d.salary = o.salary = salary(o, d.team, d.status);
      for (const q of o.offers || []) if (q.kind !== 'seat') q.salary = salary(o, q.team, q.status || 2, q.cat, q.cat ? 0 : o.div);
      if (!Patron.on(o) && o.contract && o.contract.per) o.contract.per = round(o.contract.per * durK(o));
      if (typeof Career2 !== 'undefined' && o.inbox) Career2.mail(o, 'La fédération', 'Les primes suivent maintenant la durée des courses et la longueur de saison. Ton contrat a été recalé, ton argent ne change pas.', {}, true);
      return;
    }
    const v2 = from === 2; if (!o.started || o.storyKey || !CAT[o.cat] || (v2 && o.cat !== 'monster')) return;
    const boss = Patron.on(o), f = v2 ? MONSTER : eco(o) / CAT[o.cat].eco, d = o.dc; if (v2 && !boss) o.money = Math.round(o.money * MONSTER);
    rescale(o, f * seasonK(o));
    if (boss) {
      const g = Math.max(1, f); o.money = Math.round(o.money * g); if (o.fin) for (const k in o.fin) if (k !== 's') o.fin[k] = Math.round(o.fin[k] * g);
      if (o.contract) o.contract.per = Patron.title(o, 0); return;
    }
    if (d && !o.owner) d.salary = o.salary = salary(o, d.team, d.status);
    for (const q of o.offers || []) if (q.kind !== 'seat') q.salary = salary(o, q.team, q.status || 2, q.cat, q.cat ? 0 : o.div);
    for (const q of o.xoffers || []) q.salary = salary(o, q.team, 2, q.cat, q.div);
  }
  /* carrières d'avant la monnaie unique : les points de R&D deviennent des points de développement (trois pour un) ; ceux d'un patron, des
     euros, comme le reste de son écurie. rd : l'ancien bloc c.rd */
  function onePurse(o, rd) {
    const n = rd && typeof rd.pts === 'number' && isFinite(rd.pts) ? clamp(rd.pts, 0, 1e5) : 0, d = o.dc; if (!o.started || !d) return;
    if (pilot(o)) d.dev.pts += Math.round(n / 3);
    else if (Patron.on(o)) { o.money += round(Patron.W(o) * (n * 0.0075 + Math.min(400, d.dev.pts) * 0.008)); d.dev.pts = 0; }
  }
  return { V, rivalPay, canSpend, crisisOf, crisisK, crisisUnit, bankruptRisk, BANKRUPT_RATIO, BANKRUPT_YEARS, offerScale, scaleLabel, repayDebt, REF_FLOOR, REF_CEIL, onePurse, SCALE, BOSS, BONUS, durK, refFloor, PRIO, KIT, UPS, upsOf, SEASON, upName, pilot, eco, ecoCat, seasonK, round, salary, win, bonusK, prize, next, sprintLaps, goalPay, ref, upCost, staffCost, grant, PERSO, PERSO_MAX: PERSO_K.length, persoLv, persoPrice, buyPerso, hasMech, mechPrice, buyMech, testOk, testPrice, buyTest, TEST_PTS, speed, sanPerso, startUp, kitPrice, hasKit, buyKit, sanKit, dream, rescale, migrate };
})();

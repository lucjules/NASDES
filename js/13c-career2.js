'use strict';
/* =====================================================================
   9e. CARRIÈRE (suite) : ton pilote (identité, casque, combinaison), compétences à faire progresser, fans, interviews,
   messagerie, sponsor de saison, phase finale (playoffs), garage en arbre, ta propre écurie, retraite et Hall of Fame
   Logique pure : pas de DOM ici (l'interface est dans 15d-career-ui.js)
   ===================================================================== */
const NATS = [['FR', 'France'], ['BE', 'Belgique'], ['CH', 'Suisse'], ['CA', 'Canada'], ['US', 'États-Unis'], ['GB', 'Royaume-Uni'], ['DE', 'Allemagne'], ['IT', 'Italie'], ['ES', 'Espagne'], ['PT', 'Portugal'],
  ['BR', 'Brésil'], ['MX', 'Mexique'], ['AR', 'Argentine'], ['JP', 'Japon'], ['AU', 'Australie'], ['MA', 'Maroc'], ['DZ', 'Algérie'], ['TN', 'Tunisie'], ['SN', 'Sénégal'], ['CI', 'Côte d\'Ivoire']];
const fmtInt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const KIT_COLS = [0xffc400, 0xd62828, 0x1d4ed8, 0x0f9d58, 0xf97316, 0x7c3aed, 0xffffff, 0x111827, 0x06b6d4, 0xec4899, 0x84cc16, 0x9ca3af];
const HELMET_PAT = ['Uni', 'Bande', 'Damier', 'Éclair', 'Étoiles', 'Flammes'];
/* compétences : 6 axes, 5 niveaux ; l'expérience vient de ce que tu fais en course */
const SKILLS = [
  { id: 'pass', name: 'Dépassement', hint: 'Dans l\'aspiration : +0,4 % de vitesse de pointe et +6 % d\'efficacité du sillage par niveau (plafond +30 %)' },
  { id: 'tyre', name: 'Gestion des pneus', hint: '−4 % d\'usure des pneus par niveau' },
  { id: 'restart', name: 'Relances', hint: '+3 % d\'accélération par niveau pendant 15 s après chaque drapeau vert' },
  { id: 'rain', name: 'Pluie', hint: '+1,5 % d\'adhérence par niveau sur piste mouillée' },
  { id: 'tough', name: 'Robustesse', hint: '−5 % de dégâts par niveau' },
  { id: 'fuel', name: 'Économie', hint: '−3 % de consommation de carburant par niveau' }
];
const XP_LV = [0, 100, 250, 500, 900, 1400];
/* garage en arbre : niveaux 1-2 communs, puis une voie au choix (A ou B) pour les niveaux 3 à 5 */
const BRANCHES = {
  engine: [{ name: 'Puissance', hint: 'Plus de vitesse et d\'accélération, moteur plus fragile et plus chaud' }, { name: 'Fiabilité', hint: 'Gain de puissance réduit, casse et surchauffe beaucoup plus rares' }],
  tires: [{ name: 'Adhérence', hint: 'Plus d\'adhérence en virage, mais les pneus s\'usent plus vite' }, { name: 'Longévité', hint: 'Usure très réduite, un peu moins d\'adhérence' }],
  body: [{ name: 'Aéro', hint: 'Aspiration plus efficace, carrosserie un peu plus fragile' }, { name: 'Blindage', hint: 'Beaucoup moins de dégâts, voiture plus lourde' }],
  crew: [{ name: 'Vitesse', hint: 'Arrêts encore plus courts' }, { name: 'Précision', hint: 'Mini-jeu des mécanos plus facile, réparations plus rapides' }]
};

const Career2 = (() => {
  const C = CFG.career;
  const defaults = () => ({
    driver: { name: '', nat: 'FR', num: 24, helmet: [0xffc400, 0x111827, 1], suit: [0x111827, 0xffc400] },
    xp: { pass: 0, tyre: 0, restart: 0, rain: 0, tough: 0, fuel: 0 }, fans: 500, fansMax: 500, fansV: 2, fanTier: 0, heat: 0, reconcile: 0,
    inbox: [], interviews: 0, chase: [], sponsorOffers: [], age: 19, owner: null, ownTr: 0.55, retired: false
  });
  const lvl = (xp) => { let l = 0; for (let i = 1; i < XP_LV.length; i++) if (xp >= XP_LV[i]) l = i; return l; };
  const skillLv = (c, id) => (c && c.xp ? lvl(c.xp[id] || 0) : 0);
  const ownName = (c) => (c && c.driver && c.driver.name ? c.driver.name : T('Toi')), nameOf = (c) => (typeof Patron !== 'undefined' && Patron.ace(c)) || ownName(c);          // nameOf : le pilote au volant (un pilote engagé, chez un patron d'écurie) ; ownName : toi
  /* ---------- effets des compétences sur la voiture du joueur ---------- */
  function applySkills(c, P) {
    if (!c || !c.xp) return;
    P.draftK = (P.draftK || 1) * (1 + 0.06 * skillLv(c, 'pass'));
    P.wear *= 1 - 0.04 * skillLv(c, 'tyre');
    P.armor *= 1 - 0.05 * skillLv(c, 'tough');
    P.fuelK = 1 - 0.03 * skillLv(c, 'fuel');
    P.rainK = 0.015 * skillLv(c, 'rain');
    P.restartK = 0.03 * skillLv(c, 'restart');
  }
  /* ---------- garage en arbre ---------- */
  function applyBranches(up, br, P, mass) {
    const n = (k) => Math.max(0, (up[k] || 0) - 2), b = br || {};
    let m = 0;
    if (b.engine === 1) { P.vMax += 0.5 * n('engine'); P.accel += 0.35 * n('engine'); P.fragile = 1 + 0.6 * n('engine'); P.heatAdd = 3 * n('engine'); }
    else if (b.engine === 2) { P.vMax -= 0.35 * n('engine'); P.fragile = Math.max(0.25, 1 - 0.25 * n('engine')); P.heatAdd = -2 * n('engine'); }
    if (b.tires === 1) { P.grip += 0.12 * n('tires'); P.wear *= 1 + 0.06 * n('tires'); }
    else if (b.tires === 2) { P.grip -= 0.05 * n('tires'); P.wear *= 1 - 0.07 * n('tires'); }
    if (b.body === 1) { P.draftK = (P.draftK || 1) * (1 + 0.06 * n('body')); P.armor *= 1 + 0.04 * n('body'); }
    else if (b.body === 2) { P.armor *= 1 - 0.06 * n('body'); m += 30 * n('body'); }
    if (b.crew === 1) P.pitK = 1 - 0.08 * n('crew'); else if (b.crew === 2) { P.pitZone = 1 + 0.25 * n('crew'); P.repairK = 1 - 0.1 * n('crew'); }
    return mass + m;
  }
  /* ---------- fans : grandissent avec les résultats, rapportent un peu d'argent à chaque course ---------- */
  /* audit 4 : la hausse était un pourcentage sans limite (+6 % par podium, +12 % par victoire) : un bon pilote multipliait ses fans par 2,5 chaque saison
     (90 millions après 10 saisons) et les produits dérivés (2 % des fans par course) rapportaient des millions. Plafond doux : la hausse ralentit en approchant de FANS_CAP. */
  /* chaque sport a son public (docs/CONCEPTION.md, lot 4) : le meilleur pilote de tondeuse du monde n'a pas 130 000 fans. La vente de produits dérivés suit la
     part du plafond : l'argent gagné reste celui de la catégorie. Celui qui dépasse déjà le plafond garde ses fans */
  const FANS_CAP = 250000, FANS_OF = { mower: 12000, kart: 20000, derby: 25000, legends: 25000, midget: 40000, mod: 40000, smod: 40000, freg: 40000, late: 50000, tour: 60000, sprint: 80000, heavy: 80000, rx: 80000,
    truck: 100000, stock: 180000, gp: 250000, fesp: 100000, monster: 120000, drift: 120000, retro: 120000, fe: 120000, gt: 120000, endu: 150000, indy: 180000, hyper: 200000 };
  const fansCap = (c) => (c.storyKey ? FANS_CAP : FANS_OF[c.cat] || FANS_CAP);
  /* C9/C10 (v3) : UN seul compteur de fans. c.fans est la source ; la « cote » 0–100 du patron en est dérivée :
     cote = 100·√(fans/plafond de la catégorie). La racine garde les paliers historiques atteignables
     (cote 10 = 1 % du plafond, 40 = 16 %, 80 = 64 %) et le merch suit la même part du plafond.
     boss.fan ne subsiste que comme cache synchronisé pour les écrans/moteurs qui le lisent. */
  const fanRating = (c) => Math.round(clamp(100 * Math.sqrt(Math.min(1, Math.max(0, c.fans || 0) / fansCap(c))), 0, 100) * 10) / 10;
  function syncFans(c) { const r = c ? fanRating(c) : 0; if (c && c.boss) { c.boss.fan = r;
      /* surprise v3 : un mot du paddock quand la cote franchit un palier, une seule fois par palier */
      const tier = [80, 60, 40, 25].find((n) => r >= n) || 0;
      if (tier > (c.fanTier | 0) && c.inbox && c.started) { c.fanTier = tier; mail(c, 'Paddock', 'Cote auprès des fans : {n}/100', 'Ton public grandit : de nouveaux sponsors et partenaires regardent ton écurie.', { n: tier }, true); }
      else if (tier > (c.fanTier | 0)) c.fanTier = tier;
    } return r; }
  function setFanRating(c, r) { const cap = fansCap(c), q = clamp(r, 0, 100) / 100; c.fans = Math.max(100, Math.round(cap * q * q)); c.fansMax = Math.max(c.fansMax || 0, c.fans); return syncFans(c); }
  /* migration des anciennes sauvegardes (deux compteurs) : on garde le meilleur des deux, sans perte.
     L'ancienne cote boss.fan est convertie en fans (plafond·(cote/100)²) et comparée aux fans personnels. */
  function migrateFans(c, oldFan) {
    if (!c || c.fansV === 2) { if (c) syncFans(c); return false; }
    const fromRating = Math.round(fansCap(c) * Math.pow(clamp(+oldFan || 0, 0, 100) / 100, 2));
    if (fromRating > c.fans) c.fans = fromRating;
    c.fansMax = Math.max(c.fansMax || 0, c.fans); c.fansV = 2; syncFans(c); return true;
  }
  function addFans(c, k) {
    const cap = fansCap(c), room = Math.max(0, 1 - c.fans / cap), pct = k.pct || 0, add = (k.add || 0) * Math.max(0.15, cap / FANS_CAP);
    c.fans = Math.max(100, Math.round(c.fans * (1 + (pct > 0 ? pct * room : pct)) + (add > 0 ? add * room : add))); c.fansMax = Math.max(c.fansMax, c.fans); syncFans(c);
  }
  const merch = (c) => Argent.round(Math.min(1, c.fans / fansCap(c)) * 0.35 * CFG.eco.payTop * (C.divs[c.div] || C.divs[0]).pay * ecoOf(c) * Argent.durK(c));          /* même formule en histoire, suit la durée des courses (N-C20, C8) */          // volet C : plafond à 35 % d'une victoire (avant 50 %, plus qu'un salaire en karting)
  /* ---------- expérience gagnée à chaque course ---------- */
  function gainXp(c, r) {
    const x = c.xp, add = { pass: r.passes * 6, tyre: r.finished ? r.laps * 2 : r.laps, restart: r.restarts * 14, rain: r.wet > 0.3 ? 60 : r.wet > 0.1 ? 20 : 0, tough: (r.out ? 0 : 30) + (r.dmg < 20 ? 30 : 0), fuel: r.sim ? r.laps * 2 : 0 };
    const ups = [], gym = 1 + 0.2 * Argent.persoLv(c, 'gym');          // la salle de sport du pilote (13n-argent.js)
    for (const s of SKILLS) { const before = lvl(x[s.id]); x[s.id] = Math.min(9999, (x[s.id] || 0) + Math.round((add[s.id] || 0) * gym)); const after = lvl(x[s.id]); if (after > before) ups.push({ id: s.id, lv: after }); }
    return { add, ups };
  }
  /* ---------- messagerie ---------- */
  /* info : simple nouvelle, déjà marquée lue (pas de pastille « non lu » pour ce qui ne demande rien) */
  function mail(c, from, subj, body, p, info) { c.inbox.unshift({ s: c.season, r: c.round, from, subj, body, p: p || {}, read: !!info }); if (c.inbox.length > 40) c.inbox.length = 40; }
  const unread = (c) => (c && c.inbox ? c.inbox.filter((m) => !m.read).length : 0);
  /* après une course : fans, expérience, messages (écurie, sponsor, rival, presse) */
  function afterRace(c, r) {
    const dvK = [1, 1.6, 2.6, 4][c.div] || 1, rank = r.rank;
    const k = r.out ? { pct: -0.01, add: 20 } : rank === 1 ? { pct: 0.12, add: 900 * dvK } : isPod(rank) ? { pct: 0.06, add: 400 * dvK } : rank <= 10 ? { pct: 0.02, add: 120 * dvK } : { pct: 0.003, add: 30 * dvK };
    k.add += r.passes * 6 + (r.flip ? 300 : 0);
    const f0 = c.fansMax; addFans(c, k);
    const xp = gainXp(c, r);
    /* pas de message pour ce que l'écran d'arrivée montre déjà (victoire, abandon, résultat décevant, compétence) : trop de messages à lire */
    if (c.heat >= 3 && r.rivalAhead === false && rank) mail(c, '{rv}', 'Tu ne perds rien pour attendre', 'Profite de ta place. À la prochaine, je ne te laisserai pas un centimètre.', { rv: r.rivalName });
    if (f0 < 10000 && c.fansMax >= 10000) mail(c, 'Presse', '10 000 fans !', 'Ton nom circule dans les tribunes. Les sponsors regardent.');
    return { xp, merch: merch(c) };
  }
  /* ---------- interviews : une question selon la course, trois tons de réponse ---------- */
  const IV = {
    win: { q: 'Une victoire magnifique ! Qu\'est-ce qui a fait la différence ?', a: ['L\'équipe a fait un travail parfait, la victoire est à eux.', 'J\'étais simplement le plus rapide, et de loin.', 'Une belle bagarre propre avec tout le monde, bravo à eux.'] },
    podium: { q: 'Un podium aujourd\'hui. Satisfait ?', a: ['C\'est une base, on continue à travailler.', 'Je voulais gagner. Le podium, ce n\'est pas assez.', 'Content pour l\'équipe et pour les fans.'] },
    mid: { q: 'Une course solide dans le peloton. Ton analyse ?', a: ['On a marqué des points, c\'est l\'essentiel.', 'Sans le trafic, j\'étais devant tout le monde.', 'Il y a des choses à améliorer, on va y travailler.'] },
    bad: { q: 'Une course difficile. Que s\'est-il passé ?', a: ['Je prends mes responsabilités, j\'ai fait des erreurs.', 'La voiture n\'était pas à la hauteur aujourd\'hui.', 'On reviendra plus forts, c\'est une longue saison.'] },
    out: { q: 'Abandon aujourd\'hui. Comment tu le vis ?', a: ['Ça fait partie de la course. On repart.', 'Certains pilotes ne savent pas conduire proprement.', 'Merci aux commissaires et à l\'équipe, on rebondira.'] },
    rival: { q: '{rv} dit que tu pilotes trop dur. Ta réponse ?', a: ['Je respecte {rv}, on se battra sur la piste.', '{rv} devrait regarder sa conduite, pas la mienne.', 'On en a parlé, il n\'y a pas de problème entre nous.'] }
  };
  /* tons : 0 = modeste, 1 = provocateur, 2 = diplomate */
  function interview(c, r) {
    const rv = r.rivalName || 'ton rival', key = r.rivalClose ? 'rival' : r.out ? 'out' : r.rank === 1 ? 'win' : isPod(r.rank) ? 'podium' : r.rank <= 12 ? 'mid' : 'bad';
    return { key, q: IV[key].q, a: IV[key].a, p: { rv } };
  }
  /* une interview après cette course ? (réglage « Interviews et conférences ») Grands moments : ta première victoire de la saison ou un duel chaud
     avec ton rival, et jamais deux fois en quatre manches. Avant : après plus d'une course sur deux, sans pouvoir la passer */
  function wantsInterview(c, r) {
    const o = Save.opt.press; if (!o) return false;
    if (o === 2) return r.rank === 1 || r.out || r.rivalClose || Math.random() < 0.55;
    const at = c.season * 100 + c.round, last = c.ivAt || 0, big = r.rank === 1 ? c.ivWin !== c.season : r.rivalClose;
    if (!big || (Math.floor(last / 100) === c.season && at - last < 4)) return false;
    c.ivAt = at; if (r.rank === 1) c.ivWin = c.season; return true;
  }
  /* ce qui a vraiment changé, une fois les plafonds et les arrondis passés : c'est ce que les messages affichent (docs/CONCEPTION.md) */
  const mark = (c) => ({ fans: c.fans, trust: Compteurs.trust(c), heat: c.heat });
  function gains(c, m) {
    const s = (v) => (v > 0 ? '+' : '−') + fmtInt(Math.abs(v)), out = [], d = (k) => Math.round(c[k]) - Math.round(m[k]), t = Math.round(Compteurs.trust(c)) - Math.round(m.trust);
    if (d('fans')) out.push(T('{v} fans', { v: s(d('fans')) })); if (t) out.push(T(Compteurs.N[Compteurs.trustKey(c) || 'conf']) + ' ' + s(t)); if (d('heat')) out.push(T('Rivalité {v}', { v: s(d('heat')) }));
    return out;
  }
  /* compétence qui ne peut pas servir dans la catégorie courue : la raison, sinon '' */
  function useless(c, id) {
    const D = catDisc(c), t = D.base || D.tracks || [];
    if (id === 'rain' && t.length && t.every((k) => dryOnly(D.id, k))) return 'Sans effet ici : cette série ne court pas sous la pluie.';
    if (id === 'fuel' && !(PHYS_MODES[c.phys | 0] || PHYS_MODES[0]).fuel) return 'Sans effet ici : l\'essence ne compte pas dans ce mode de conduite.';
    if (id === 'fuel' && Sport.of(D.id).stops === 'none') return 'Sans effet ici : le plein suffit toujours pour finir la course.';
    if (id === 'pass' && ['mower', 'derby', 'monster', 'drift'].includes(D.id)) return 'Sans effet ici : on n\'y roule pas dans l\'aspiration.';
    return '';
  }
  const ivFx = (key, tone) => { const fx = { conf: 0, fans: 0, heat: 0, rec: 0 };
    if (tone === 0) { fx.conf = 2; fx.fans = 0.01; }
    else if (tone === 1) { fx.fans = 0.04; fx.conf = key === 'bad' ? -6 : -3; if (key === 'rival' || key === 'out' || key === 'win') fx.heat = 2; }
    else { fx.conf = 3; if (key === 'rival') fx.rec = 1; }
    return fx; };          /* effets affichés avant le choix, même source que l'application (C16) */
  function answer(c, iv, tone) {
    const fx = ivFx(iv.key, tone);
    Compteurs.trustAdd(c, fx.conf); c.heat = clamp(c.heat + fx.heat, 0, 10); c.reconcile += fx.rec; c.interviews++;
    if (fx.fans) addFans(c, { pct: fx.fans, add: 0 });
    let ended = false;
    if (c.reconcile >= 2 && iv.key === 'rival') { c.reconcile = 0; c.heat = 0; ended = true; }       // réconciliation : la rivalité s'éteint (un nouveau rival viendra)
    return Object.assign(fx, { ended });
  }
  /* ---------- sponsor de saison : 3 offres, logo sur la voiture, paiement par course + prime d'objectif ---------- */
  const SP_COL = ['#e63946', '#1d6fd8', '#2a9d5c', '#f4b400', '#ff7a1a', '#7b4dd6', '#0ea5e9', '#111827'];
  /* objectifs proposés, par difficulté : [objectif, cible (une par division), prime de base]. Avant : tirés au hasard, le plus payé pouvait être le plus facile */
  const GOALS_BY = [
    [['top', [14, 12, 10], 3000], ['clean', 0, 3000]],
    [['top', [8, 6, 5], 4500], ['rival', 1, 4500], ['podiums', 1, 4500]],
    [['top', [3, 3, 2], 6500], ['podiums', 3, 6500], ['win', [2, 2, 1], 6500]]
  ];
  /* all : création de l'écurie, les trois offres sont là ; la prudente paie plus à chaque course, l'ambitieuse à la fin */
  function sponsorOffers(c, all) {
    const rng = mulberry32((c.seed + c.season * 977) | 0), dv = C.divs[c.div], fansK = 1 + Math.min(1.5, c.fans / (fansCap(c) * 0.16));
    const out = [], seen = new Set();
    for (let i = 0; i < 3 && !(!all && Patron.on(c) && i && !Patron.fanAt(c, i === 1 ? 10 : 40)); i++) {          // écurie : la cote auprès des fans ouvre les gros sponsors
      const g = GOALS_BY[i].filter((x) => !seen.has(x[0])), [id, n, base] = g[(rng() * g.length) | 0], target = Array.isArray(n) ? n[Math.min(c.div, 2)] : n; seen.add(id);          // du plus sûr au plus dur : la prime monte avec l'objectif
      const k = Career.pickContract(c, rng), per = all ? Argent.round(Patron.title(c, 0) * [1.08, 1, 0.9][i]) : Patron.on(c) ? Patron.title(c, i) : Argent.round((300 + 250 * i) * dv.pay * fansK * ecoOf(c) * Argent.seasonK(c) * Argent.durK(c) * Argent.crisisK(c))          /* crise : le sponsor du pilote paie aussi moins (C1 v3) */;          // audit 8 (lot J) : à l'échelle de la catégorie ; lot G : le sponsor principal d'une écurie paie plus que celui d'un pilote
      if (out.some((o) => o.brand === k.brand)) { const L = Marques.pool(c.cat).map((m) => MARQUES[m].n).filter((n) => !out.some((o) => o.brand === n)); k.brand = L[(c.season * 3 + i) % L.length]; }          // trois marques différentes
      out.push({ id, brand: k.brand, target, reward: Argent.round(base * dv.pay * ecoOf(c) * Argent.seasonK(c) * fansK * Math.sqrt(Math.max(5, Career.races(c)) / Math.max(5, typeof CatCareer !== 'undefined' && CatCareer.baseRaces ? CatCareer.baseRaces(c) : Career.races(c)))), per, col: SP_COL[(rng() * SP_COL.length) | 0], risk: i });
    }
    c.sponsorOffers = out; return out;
  }
  function pickSponsor(c, i) {
    const o = c.sponsorOffers[i]; if (!o) return null;
    c.contract = Career.mkContract({ id: o.id, brand: o.brand, target: o.target, reward: o.reward }); c.contract.per = o.per; c.contract.col = o.col;
    c.sponsorOffers = []; return c.contract;
  }
  /* ---------- phase finale (division reine) : après la 7e manche, les 8 premiers repartent à 1000 pts + 10 par victoire ---------- */
  const CHASE_AFTER = (c) => Career.races(c) - 3, CHASE_N = 8;
  function maybeChase(c) {
    if (c.div !== C.divs.length - 1 || c.round !== CHASE_AFTER(c) || c.chase.length) return null;
    if (typeof Weekend !== 'undefined' && !Weekend.fmtOf(c.cat).playoffs) return null;          // R4 : seulement les séries qui en ont une (stock-cars, camions)
    const st = Career.standings(c).filter((r) => r.p > 0).slice(0, CHASE_N); c.chase = st.map((r) => r.id);          // audit 6 : seulement des pilotes qui ont marqué (avant : en drift, des IA qui n'avaient jamais couru repartaient à 1000 pts)
    for (const r of st) c.table[r.id].p = 1000 + 10 * c.table[r.id].w;
    const inIt = c.chase.includes(0);
    mail(c, 'Direction de course', 'Phase finale', inIt ? 'Tu es qualifié pour la phase finale : les points repartent presque de zéro, tout se joue sur 3 manches.' : 'Tu n\'es pas qualifié pour la phase finale. Joue les trouble-fête !');
    return { inIt };
  }
  /* ---------- ta propre écurie (après un titre en division reine) ---------- */
  function canFound(c) { return c.age >= 18 && !Pilote.on(c) && !c.owner &&          /* C28 : pas de patron mineur */          /* R5 : plus d'écurie à soi en carrière de pilote */ c.totals.titles >= 1 && c.div === C.divs.length - 1; }
  function found(c, name, mateId) {
    c.owner = { name: String(name || (ownName(c) + ' Racing')).replace(/[<>"`]/g, '').slice(0, 28), since: c.season, mate: mateId || 0, pts: 0 };
    c.ownTr = clamp(c.tr[c.team] - 0.05, 0.3, 0.95); c.contractLeft = 0; c.salary = 0; c.offers = [];
    mail(c, 'Ton écurie', 'Bienvenue, patron', 'Ton écurie {n} est née. Tu paies le personnel et ton coéquipier, mais les gains et les sponsors sont pour toi.', { n: c.owner.name });
  }
  const mateSalary = (c) => (c.owner && c.owner.mate ? Math.round(400 * (1 + 2 * (c.drivers[c.owner.mate] ? c.drivers[c.owner.mate].skill : 0.5)) / 10) * 10 : 0);
  /* ---------- retraite : bilan et Hall of Fame ---------- */
  const canRetire = (c) => c.started && !c.retired && c.age >= 30;          /* l'âge seul décide (C27) */          // volet C : plus de « retraite » à 22 ans après 12 saisons
  const legacy = (c) => { const t = c.totals; return t.titles * 100 + t.wins * 10 + t.podiums * 3 + c.season + Math.round(50 * Math.min(1, c.fansMax / fansCap(c))); };          /* une seule formule, fans normalisés par le plafond de la catégorie (C29) */
  function retire(c, meta) {
    const t = c.totals, leg = legacy(c);          // volet C : les fans valent au plus un demi-titre (avant : 125 pts en GP, plus qu'un titre)
    const e = { name: ownName(c), nat: c.driver.nat, num: c.driver.num, seasons: c.season, titles: t.titles, wins: t.wins, podiums: t.podiums, races: t.races, fans: c.fansMax, legacy: leg, owner: c.owner ? c.owner.name : '' };
    meta.hall = (meta.hall || []).concat([e]).sort((a, b) => b.legacy - a.legacy).slice(0, 12);
    c.retired = true; c.started = false;
    return e;
  }
  /* ---------- sauvegarde : tout est borné ---------- */
  function sanitize(c, o) {
    Object.assign(o, defaults());
    if (!c || typeof c !== 'object') return;
    const num = (x, a, b, d) => (typeof x === 'number' && isFinite(x) ? clamp(x, a, b) : d), int = (x, a, b, d) => Math.round(num(x, a, b, d)), str = (x, n, d) => (typeof x === 'string' ? x.replace(/[<>]/g, '').slice(0, n) : d);
    const d = c.driver; if (d && typeof d === 'object') {
      o.driver.name = str(d.name, 20, ''); o.driver.nat = NATS.some((n) => n[0] === d.nat) ? d.nat : 'FR'; o.driver.num = int(d.num, 0, 99, 24);
      if (Array.isArray(d.helmet)) o.driver.helmet = [int(d.helmet[0], 0, 0xffffff, 0xffc400), int(d.helmet[1], 0, 0xffffff, 0x111827), int(d.helmet[2], 0, HELMET_PAT.length - 1, 1)];
      if (Array.isArray(d.suit)) o.driver.suit = [int(d.suit[0], 0, 0xffffff, 0x111827), int(d.suit[1], 0, 0xffffff, 0xffc400)];
      const lk = Toi.san(d.look); if (lk) o.driver.look = lk;          // visage et corps choisis à la création (13q-toi.js)
    }
    if (c.xp && typeof c.xp === 'object') for (const s of SKILLS) o.xp[s.id] = int(c.xp[s.id], 0, 9999, 0);
    o.fans = int(c.fans, 100, 1e8, 500); o.fansMax = int(c.fansMax, o.fans, 1e8, o.fans); o.fansV = c.fansV === 2 ? 2 : 1; o.fanTier = int(c.fanTier, 0, 100, 0); o.heat = num(c.heat, 0, 10, 0); o.reconcile = int(c.reconcile, 0, 9, 0);          /* fansV 1 = ancienne sauvegarde à deux compteurs : fusionnée dans sanCareer, une fois le boss lu */
    o.interviews = int(c.interviews, 0, 1e5, 0); if (c.ivAt) o.ivAt = int(c.ivAt, 0, 1e6, 0); if (c.ivWin) o.ivWin = int(c.ivWin, 0, 1e4, 0); o.age = int(c.age, 10, 70, 19); o.retired = c.retired === true; o.ownTr = num(c.ownTr, 0.3, 0.97, 0.55);
    if (Array.isArray(c.inbox)) o.inbox = c.inbox.slice(0, 40).filter((m) => m && typeof m === 'object').map((m) => { const p = {}; if (m.p && typeof m.p === 'object') for (const k of Object.keys(m.p).slice(0, 6)) { const v = m.p[k]; p[k.slice(0, 10)] = typeof v === 'number' ? num(v, -1e9, 1e9, 0) : str(v, 40, ''); } return { s: int(m.s, 1, 999, 1), r: int(m.r, 0, 20, 0), from: str(m.from, 30, ''), subj: str(m.subj, 60, ''), body: str(m.body, 200, ''), p, read: m.read === true }; });
    if (Array.isArray(c.chase)) o.chase = c.chase.slice(0, 8).map((x) => int(x, 0, CFG.race.cars - 1, 0));
    if (Array.isArray(c.sponsorOffers)) o.sponsorOffers = c.sponsorOffers.slice(0, 3).filter((x) => x && CFG.career.contracts.some((k) => k.id === x.id)).map((x) => ({ id: x.id, brand: Marques.clean(str(x.brand, 30, 'Sponsor')), target: int(x.target, 0, 999, 1), reward: int(x.reward, 0, 1e7, 0), per: int(x.per, 0, 1e6, 0), col: str(x.col, 9, '#e63946'), risk: int(x.risk, 0, 2, 0) }));
    if (c.owner && typeof c.owner === 'object') o.owner = { name: str(c.owner.name, 28, 'Racing'), since: int(c.owner.since, 1, 999, 1), mate: int(c.owner.mate, 0, CFG.race.cars - 1, 0), pts: int(c.owner.pts, 0, 1e6, 0) };
    if (c.contract && o.contract) { o.contract.per = int(c.contract.per, 0, 1e6, 0); o.contract.col = str(c.contract.col, 9, ''); }
  }
  function sanHall(h) { return Array.isArray(h) ? h.slice(0, 12).filter((e) => e && typeof e === 'object').map((e) => ({ name: String(e.name || '').replace(/[<>]/g, '').slice(0, 20), nat: NATS.some((n) => n[0] === e.nat) ? e.nat : 'FR', num: Math.round(clamp(+e.num || 0, 0, 99)), seasons: Math.round(clamp(+e.seasons || 0, 0, 999)), titles: Math.round(clamp(+e.titles || 0, 0, 999)), wins: Math.round(clamp(+e.wins || 0, 0, 1e5)), podiums: Math.round(clamp(+e.podiums || 0, 0, 1e5)), races: Math.round(clamp(+e.races || 0, 0, 1e6)), fans: Math.round(clamp(+e.fans || 0, 0, 1e9)), legacy: Math.round(clamp(+e.legacy || 0, 0, 1e7)), owner: String(e.owner || '').replace(/[<>]/g, '').slice(0, 28) })) : []; }
  return { defaults, mark, gains, useless, lvl, skillLv, nameOf, ownName, applySkills, applyBranches, addFans, fansCap, fanRating, setFanRating, syncFans, migrateFans, merch, gainXp, mail, unread, afterRace, interview, wantsInterview, answer, IV, sponsorOffers, pickSponsor, maybeChase, CHASE_N, canFound, found, mateSalary, canRetire, retire, legacy, ivFx, sanitize, sanHall };
})();

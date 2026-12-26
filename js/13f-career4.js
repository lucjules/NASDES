'use strict';
/* =====================================================================
   9n. CARRIÈRE, 2e ÉPOQUE (OVALIA 3 · lot 10) — logique pure, sans DOM :
   marché des transferts vivant (rumeurs puis transferts entre écuries), arbre technologique par catégorie
   avec budget plafonné par saison, réseau social fictif et conférences de presse, vieillissement du pilote,
   relève (un jeune reprend le volant) et dynastie, mode manager (un pilote engagé conduit ta voiture),
   série parallèle dans une 2e catégorie, rival et sponsors propres à la famille de la catégorie, trophées en plus.
   ===================================================================== */
const CAT_FAM = { stock: 'oval', late: 'oval', truck: 'oval', legends: 'oval', smod: 'oval', retro: 'oval', derby: 'oval', mod: 'dirt', sprint: 'dirt', midget: 'dirt', rx: 'dirt', monster: 'dirt', gt: 'road', endu: 'road', gp: 'road', hyper: 'road', indy: 'road', fe: 'road', fesp: 'road', tour: 'road', heavy: 'road', kart: 'kart', mower: 'kart', drift: 'drift' };
const famOf = (cat) => CAT_FAM[cat] || 'oval';
/* sponsors : chaque famille de catégories a ses marques */
const FAM_BRANDS = {
  oval: ['Big Lap Cola', 'Ironwood Outils', 'Route 66 Diner', 'Thunder Batteries', 'Eagle Assurances', 'Banque du Comté'],
  dirt: ['Mud Monster', 'Graviers Leduc', 'Ranch Énergie', 'Dusty Boots', 'Tracteurs Morvan', 'Off-Road Radio'],
  road: ['Lumen Horlogerie', 'Aerys Technologies', 'Carbone & Fils', 'Riviera Lunettes', 'Helix Cloud', 'Maison Aubert'],
  kart: ['Kart\'Up', 'Mini Bolide', 'Gaufres Zoom', 'Casques Pixel', 'Vélocité Jouets', 'Club Junior'],
  drift: ['Smoke Garage', 'Néon Tokyo', 'Pneus Sideways', 'Kaze Audio', 'Burnout Energy', 'Street Angle']
};
/* rival : un profil et des piques propres à la famille ; le trait préféré oriente le choix du rival */
const FAM_RIVAL = {
  oval: { name: 'Roi du mur', desc: 'Vétéran des ovales : il frotte, il pousse et ne lâche rien dans le dernier tour.', trait: 'oval', taunt: 'Au prochain ovale, je te colle au mur. Promis.' },
  dirt: { name: 'Casse-cou de la terre', desc: 'Toujours en glisse, toujours à la limite : il préfère sortir que freiner.', trait: 'agg', taunt: 'J\'espère que tu aimes manger de la terre.' },
  road: { name: 'Pilote d\'usine', desc: 'Méthodique, redoutable sous la pluie : chaque erreur de ta part, il la voit.', trait: 'rain', taunt: 'Les chiffres ne mentent pas : je suis plus rapide que toi dans le deuxième secteur.' },
  kart: { name: 'Jeune prodige', desc: 'Le plus jeune du plateau, et déjà les trajectoires d\'un champion.', trait: 'fin', taunt: 'Même mon petit frère freine plus tard que toi.' },
  drift: { name: 'Showman', desc: 'Le public l\'adore : chaque virage est un spectacle, chaque duel un défi.', trait: 'agg', taunt: 'Ton angle ? Timide. Le mien ? Légendaire.' }
};
/* arbre technologique : 4 branches de 3 niveaux, puis une pièce signature propre à la famille de la catégorie */
const TECH_BR = ['Moteur', 'Aérodynamique', 'Châssis', 'Stands', 'Signature'];
const TECH = [
  { id: 'en1', br: 0, t: 1, name: 'Cartographie moteur', hint: '+0,4 % de vitesse de pointe', fx: { vMax: 0.004 } },
  { id: 'en2', br: 0, t: 2, req: 'en1', name: 'Admission optimisée', hint: '+1,5 % d\'accélération', fx: { accel: 0.015 } },
  { id: 'en3', br: 0, t: 3, req: 'en2', name: 'Bloc allégé', hint: '+0,4 % de vitesse de pointe, +1 % d\'accélération', fx: { vMax: 0.004, accel: 0.01 } },
  { id: 'ae1', br: 1, t: 1, name: 'Déflecteurs', hint: '+0,8 % d\'adhérence', fx: { grip: 0.008 } },
  { id: 'ae2', br: 1, t: 2, req: 'ae1', name: 'Fond plat', hint: '+0,8 % d\'adhérence, +1 % de freinage', fx: { grip: 0.008, brake: 0.01 } },
  { id: 'ae3', br: 1, t: 3, req: 'ae2', name: 'Aspiration travaillée', hint: '+5 % d\'effet d\'aspiration', fx: { draftK: 0.05 } },
  { id: 'ch1', br: 2, t: 1, name: 'Suspensions revues', hint: '−4 % d\'usure des pneus', fx: { wear: -0.04 } },
  { id: 'ch2', br: 2, t: 2, req: 'ch1', name: 'Freins carbone', hint: '+2 % de freinage', fx: { brake: 0.02 } },
  { id: 'ch3', br: 2, t: 3, req: 'ch2', name: 'Renforts de coque', hint: '−8 % de dégâts', fx: { armor: -0.08 } },
  { id: 'pt1', br: 3, t: 1, name: 'Pistolets pneumatiques', hint: 'Arrêts 5 % plus courts', fx: { pitK: -0.05 } },
  { id: 'pt2', br: 3, t: 2, req: 'pt1', name: 'Logiciel de stratégie', hint: '−4 % de consommation', fx: { fuelK: -0.04 } },
  { id: 'pt3', br: 3, t: 3, req: 'pt2', name: 'Équipe d\'élite', hint: 'Arrêts encore 5 % plus courts', fx: { pitK: -0.05 } },
  { id: 'sig', br: 4, t: 4, req: ['en3', 'ae3', 'ch3'], name: '', hint: '', fx: {} }
];
const TECH_SIG = {
  oval: { name: 'Carrosserie asymétrique', hint: '+1 % d\'adhérence, +0,3 % de vitesse de pointe', fx: { grip: 0.01, vMax: 0.003 } },
  dirt: { name: 'Suspension longue course', hint: '+1,5 % d\'adhérence en glisse', fx: { grip: 0.015 } },
  road: { name: 'Aéro active', hint: '+0,6 % de vitesse de pointe, +0,8 % d\'adhérence', fx: { vMax: 0.006, grip: 0.008 } },
  kart: { name: 'Châssis flex', hint: '+2 % d\'accélération, +0,6 % d\'adhérence', fx: { accel: 0.02, grip: 0.006 } },
  drift: { name: 'Angle extrême', hint: '+1,2 % d\'adhérence, −3 % d\'usure des pneus', fx: { grip: 0.012, wear: -0.03 } }
};
/* les pièces de chaque sport (docs/CONCEPTION.md, lot 2). Avant : les treize mêmes pièces de voiture de Grand Prix partout, jusqu'aux freins en
   carbone et aux pistolets pneumatiques d'une tondeuse. Mêmes places dans l'arbre et mêmes effets (équilibre et sauvegardes inchangés) ; seuls
   changent les noms et, là où la série ne s'arrête pas aux stands, la quatrième branche, qui devient la préparation de l'atelier.
   Chaque liste : trois pièces du moteur, trois de la 2e branche, trois du châssis, trois de la 4e ; [français, anglais] */
const TECH_KIT = (() => {
  const PREP = ['Préparation', 'Preparation'], AERO = ['Aérodynamique', 'Aerodynamics'], CAIS = ['Carrosserie', 'Bodywork'];
  const ATEL = [['Pressions suivies', 'Tyre pressure log'], ['Moteur au banc', 'Dyno session'], ['Pièces de rechange', 'Spare parts']];
  const K = {
    kart: { b1: CAIS, b3: PREP, n: [['Carburateur réglé', 'Tuned carburettor'], ['Pot accordé', 'Tuned exhaust'], ['Clapets légers', 'Light reeds'], ['Siège mieux placé', 'Better seat position'], ['Lest bien réparti', 'Well-placed ballast'], ['Carénage affiné', 'Slim fairings'],
      ['Arbre arrière adapté', 'Matched rear axle'], ['Disques ventilés', 'Vented discs'], ['Pare-chocs renforcés', 'Stronger bumpers']].concat(ATEL) },
    mower: { b1: CAIS, b3: PREP, n: [['Régulateur retiré', 'Governor removed'], ['Poulies plus longues', 'Taller pulleys'], ['Volant moteur allégé', 'Light flywheel'], ['Siège abaissé', 'Lower seat'], ['Lames et carter déposés', 'Blades and deck removed'], ['Capot profilé', 'Sleek bonnet'],
      ['Jantes élargies', 'Wider rims'], ['Frein à disque', 'Disc brake'], ['Arceau et cadre soudés', 'Welded frame']].concat(ATEL) },
    derby: { b1: CAIS, b3: PREP, n: [['Carburateur surélevé', 'Raised carburettor'], ['Échappement vertical', 'Upright exhaust'], ['Boîte renforcée', 'Stronger gearbox'], ['Intérieur vidé', 'Gutted interior'], ['Batterie et réservoir déplacés', 'Battery and tank moved'], ['Capot boulonné', 'Bolted bonnet'],
      ['Pneus increvables', 'Puncture-proof tyres'], ['Freins de camionnette', 'Van brakes'], ['Châssis soudé', 'Welded frame']].concat([['Radiateur protégé', 'Protected radiator'], ['Moteur au banc', 'Dyno session'], ['Portes sanglées', 'Strapped doors']]) },
    monster: { b1: CAIS, b3: PREP, n: [['Compresseur plus gros', 'Bigger blower'], ['Injection au méthanol', 'Methanol injection'], ['Bloc aluminium', 'Aluminium block'], ['Coque en fibre', 'Fibreglass shell'], ['Quatre roues directrices', 'Four-wheel steering'], ['Carrosserie allégée', 'Lighter body'],
      ['Amortisseurs à l\'azote', 'Nitrogen shocks'], ['Freins de pont', 'Pinion brakes'], ['Châssis tubulaire', 'Tube chassis']].concat(ATEL) },
    terre: { b1: CAIS, b3: PREP, n: [['Injection réglée', 'Tuned injection'], ['Collecteurs d\'échappement', 'Exhaust headers'], ['Bloc aluminium', 'Aluminium block'], ['Panneaux redressés', 'Straight panels'], ['Lest reculé', 'Rearward ballast'], ['Nez abaissé', 'Lower nose'],
      ['Barres de torsion', 'Torsion bars'], ['Frein arrière central', 'Inboard rear brake'], ['Arceau renforcé', 'Stronger roll cage']].concat(ATEL) },
    rx: { b1: AERO, b3: PREP, n: [['Cartographie du turbo', 'Turbo mapping'], ['Admission optimisée', 'Optimised intake'], ['Échappement en titane', 'Titanium exhaust'], ['Aileron de toit', 'Roof wing'], ['Lame avant', 'Front splitter'], ['Bas de caisse', 'Side skirts'],
      ['Amortisseurs de saut', 'Jump dampers'], ['Freins à quatre pistons', 'Four-piston brakes'], ['Protection sous caisse', 'Underbody guard']].concat(ATEL) },
    drift: { b1: CAIS, b3: PREP, n: [['Cartographie du turbo', 'Turbo mapping'], ['Échangeur plus gros', 'Bigger intercooler'], ['Turbo sans temps mort', 'Anti-lag turbo'], ['Kit large', 'Wide-body kit'], ['Poids mieux réparti', 'Better weight balance'], ['Aileron réglable', 'Adjustable wing'],
      ['Combinés filetés', 'Coilovers'], ['Frein à main hydraulique', 'Hydraulic handbrake'], ['Arceau soudé', 'Welded roll cage']].concat(ATEL) },
    court: { b1: CAIS, b3: PREP, n: [['Carburateur réglé', 'Tuned carburettor'], ['Collecteurs d\'échappement', 'Exhaust headers'], ['Vilebrequin allégé', 'Light crankshaft'], ['Lest à gauche', 'Left-side weight'], ['Lame avant', 'Front splitter'], ['Capot abaissé', 'Lower bonnet'],
      ['Ressorts par roue', 'Spring per wheel'], ['Freins ventilés', 'Vented brakes'], ['Châssis renforcé', 'Stronger chassis']].concat(ATEL) },
    stock: { b1: AERO, n: [['Carburation réglée', 'Fuel tuning'], ['Collecteurs d\'échappement', 'Exhaust headers'], ['Vilebrequin allégé', 'Light crankshaft'], ['Lame avant', 'Front splitter'], ['Jupes latérales', 'Side skirts'], ['Ailes profilées', 'Shaped fenders'],
      ['Ressorts par roue', 'Spring per wheel'], ['Freins ventilés', 'Vented brakes'], ['Cage renforcée', 'Stronger cage'], ['Pistolets à écrous', 'Wheel guns'], ['Plan de carburant', 'Fuel plan'], ['Équipe entraînée', 'Drilled crew']] },
    retro: { b1: CAIS, n: [['Carburateur quatre corps', 'Four-barrel carburettor'], ['Collecteurs d\'échappement', 'Exhaust headers'], ['Culasses rodées', 'Lapped cylinder heads'], ['Becquet avant', 'Front air dam'], ['Lest abaissé', 'Lower ballast'], ['Calandre fermée', 'Closed grille'],
      ['Amortisseurs doublés', 'Twin shocks'], ['Garnitures de course', 'Racing linings'], ['Arceau renforcé', 'Stronger roll cage'], ['Cric léger', 'Light jack'], ['Bidon à grand débit', 'Quick-fill can'], ['Équipe entraînée', 'Drilled crew']] },
    fe: { b1: AERO, b3: PREP, n: [['Gestion de l\'onduleur', 'Inverter software'], ['Freinage récupératif', 'Regenerative braking'], ['Moteur allégé', 'Lighter motor'], ['Déflecteurs', 'Deflectors'], ['Fond plat', 'Flat floor'], ['Carénage des roues', 'Wheel fairings'],
      ['Suspensions revues', 'Revised suspension'], ['Freins carbone', 'Carbon brakes'], ['Renforts de coque', 'Shell reinforcement'], ['Batterie mieux refroidie', 'Better battery cooling'], ['Logiciel d\'énergie', 'Energy software'], ['Pièces de rechange', 'Spare parts']] },
    heavy: { b1: CAIS, b3: PREP, n: [['Cartographie du diesel', 'Diesel mapping'], ['Turbo double étage', 'Two-stage turbo'], ['Volant moteur allégé', 'Light flywheel'], ['Cabine abaissée', 'Lower cab'], ['Lest réglementaire centré', 'Centred ballast'], ['Déflecteur de cabine', 'Cab deflector'],
      ['Barres antiroulis', 'Anti-roll bars'], ['Freins refroidis à l\'eau', 'Water-cooled brakes'], ['Longerons renforcés', 'Stronger frame rails']].concat(ATEL) },
    tour: { b1: AERO, b3: PREP, n: [['Cartographie du turbo', 'Turbo mapping'], ['Admission optimisée', 'Optimised intake'], ['Bloc allégé', 'Lightened block'], ['Lame avant', 'Front splitter'], ['Aileron arrière', 'Rear wing'], ['Bas de caisse', 'Side skirts'],
      ['Triangles réglables', 'Adjustable arms'], ['Freins à six pistons', 'Six-piston brakes'], ['Coque renforcée', 'Stronger shell']].concat(ATEL) },
    fesp: { n: [['Cartographie moteur', 'Engine mapping'], ['Turbo mieux refroidi', 'Better turbo cooling'], ['Boîte affinée', 'Refined gearbox'], ['Volets d\'aileron avant', 'Front wing flaps'], ['Fond plat', 'Flat floor'], ['Volet mobile plus rapide', 'Quicker movable flap'],
      ['Suspensions revues', 'Revised suspension'], ['Freins carbone', 'Carbon brakes'], ['Renforts de coque', 'Shell reinforcement'], ['Pistolets à écrous', 'Wheel guns'], ['Plan de pneus', 'Tyre plan'], ['Équipe entraînée', 'Drilled crew']] },
    freg: { b3: PREP, n: [['Cartographie moteur', 'Engine mapping'], ['Admission optimisée', 'Optimised intake'], ['Boîte affinée', 'Refined gearbox'], ['Déflecteurs', 'Deflectors'], ['Fond plat', 'Flat floor'], ['Aspiration travaillée', 'Improved slipstream'],
      ['Suspensions revues', 'Revised suspension'], ['Plaquettes de course', 'Racing pads'], ['Renforts de coque', 'Shell reinforcement']].concat(ATEL) }
  };
  const OF = { kart: 'kart', mower: 'mower', derby: 'derby', monster: 'monster', mod: 'terre', sprint: 'terre', midget: 'terre', rx: 'rx', drift: 'drift', late: 'court', legends: 'court', smod: 'court', stock: 'stock', truck: 'stock', retro: 'retro', fe: 'fe', heavy: 'heavy', tour: 'tour', freg: 'freg', fesp: 'fesp' };
  const FX = [{ hint: '−2 % d\'usure des pneus', fx: { wear: -0.02 } }, { hint: '+0,5 % d\'accélération', fx: { accel: 0.005 } }, { hint: '−4 % de dégâts', fx: { armor: -0.04 } }];          // préparation : à la place d'arrêts plus courts, sans objet dans une série qui ne s'arrête pas
  const DRAFT = { hint: '+0,2 % de vitesse de pointe', fx: { vMax: 0.002 } };          // tondeuse, derby, monstres, drift : personne ne roule dans l'aspiration
  const OWN = { derby: { 5: FX[2], 9: FX[2], sig: { name: 'Cage intégrale', hint: '−6 % de dégâts', fx: { armor: -0.06 } } }, mower: { 5: DRAFT }, monster: { 5: DRAFT }, drift: { 5: DRAFT } };
  Object.assign(I18N.en, { 'Cage intégrale': 'Full roll cage', '−6 % de dégâts': '−6% damage', '+0,2 % de vitesse de pointe': '+0.2% top speed' });
  for (const k in K) for (const p of K[k].n.concat([K[k].b1, K[k].b3].filter(Boolean))) if (!I18N.en[p[0]]) I18N.en[p[0]] = p[1];
  for (const [a, b] of [['−2 % d\'usure des pneus', '−2% tyre wear'], ['+0,5 % d\'accélération', '+0.5% acceleration'], ['−4 % de dégâts', '−4% damage']]) if (!I18N.en[a]) I18N.en[a] = b;
  return {
    branch(cat, b) { const q = K[OF[cat]]; return q && b === 1 && q.b1 ? q.b1[0] : q && b === 3 && q.b3 ? q.b3[0] : TECH_BR[b]; },
    node(cat, n) { const q = K[OF[cat]], i = TECH.indexOf(n); if (!q || i < 0 || i > 11) return n; return Object.assign({}, n, { name: q.n[i][0] }, (OWN[cat] && OWN[cat][i]) || (i > 8 && q.b3 ? FX[i - 9] : null)); },
    sig: (cat) => OWN[cat] && OWN[cat].sig
  };
})();
/* conférences de presse : 3 moments de la saison, 2 questions chacune ; réponses Modeste / Ambitieux / Esquive */
const PRESS_Q = [
  { id: 'goal', when: 'open', q: 'Quel est ton objectif cette saison en {k} ?', a: ['Apprendre et progresser, course après course.', 'Le titre. Rien d\'autre.', 'On verra bien, la saison est longue.'] },
  { id: 'team', when: 'open', q: '{team} te donne-t-elle les moyens de gagner ?', a: ['L\'équipe fait un travail énorme, je leur dois tout.', 'Il nous manque encore de la vitesse : il faut investir.', 'Je ne parle pas de ça en public.'], fx: [{ sat: 4 }, { sat: -5, rd: 30 }, {}] },
  { id: 'rival', when: 'mid', q: '{rv} dit que tu n\'es pas au niveau. Ta réponse ?', a: ['Chacun son avis. Je réponds sur la piste.', 'Il me voit surtout de dos : il doit me connaître.', 'Je ne l\'ai pas entendu, désolé.'], fx: [{}, { heat: 2, fans: 0.03 }, {}] },
  { id: 'mercato', when: 'mid', q: 'Les rumeurs du mercato t\'envoient ailleurs. Vrai ?', a: ['Je suis bien ici et je me concentre sur la course.', 'Si une grande écurie appelle, j\'écouterai.', 'Pas de commentaire.'], fx: [{ sat: 5 }, { sat: -8, rep: 2 }, {}] },
  { id: 'final', when: 'final', q: 'Comment abordes-tu la dernière manche ?', a: ['Comme une course normale, sans pression.', 'Je vais tout donner, quitte à tout perdre.', 'Je préfère ne pas y penser.'] },
  { id: 'level', when: 'final', q: 'Que penses-tu du niveau du plateau en {k} ?', a: ['Très relevé : c\'est une chance de courir ici.', 'Ils sont bons, mais je suis meilleur.', 'Question suivante ?'] }
];
const PRESS_TONE = ['Modeste', 'Ambitieux', 'Esquive'];
/* publications du joueur : une par manche */
const POSTS = [
  { id: 'thanks', name: 'Remercier les fans', text: 'Merci à tous pour le soutien, on continue !', fx: { fans: 0.02, rep: 0.5 } },
  { id: 'tease', name: 'Chambrer le rival', text: '{rv}, je t\'attends à la prochaine.', fx: { fans: 0.04, heat: 1, sat: -2 } },
  { id: 'spon', name: 'Mettre le sponsor en avant', text: 'Grosse semaine avec {b} : rendez-vous à la prochaine course 👀', fx: { fans: 0.015, cash: 0.6 } }
];
const MGR_STRAT = [{ name: 'Attaque', hint: 'Plus agressif, pneus plus sollicités' }, { name: 'Normal', hint: 'Course équilibrée' }, { name: 'Préservation', hint: 'Économise pneus et carburant, moins de risques' }];
const PAR_PRIZE = [0, 8000, 5000, 3000, 1500];

const Career4 = (() => {
  const C = CFG.career, NC = CFG.race.cars;
  const num = (x, a, b, d) => (typeof x === 'number' && isFinite(x) ? clamp(x, a, b) : d), int = (x, a, b, d) => Math.round(num(x, a, b, d)), str = (x, n, d) => (typeof x === 'string' ? x.replace(/[<>]/g, '').slice(0, n) : d);
  const defaults = () => ({ deleg: 1, tech: {}, techSp: { s: 1, m: {} }, feed: [], posted: -1, press: { s: 0, done: [] }, pressN: 0, viral: false, mercato: [], rumors: [], fit: 100, trained: 0, gen: 1, genStart: 1, genBase: null, dyn: [], mgr: null, par: null, parTitles: 0, parHist: [], teamsRun: [], winCats: [], streak: 0, bestStreak: 0, dominant: false, techCapHit: false });
  const pay = (c) => (C.divs[c.div] || C.divs[0]).pay;
  const round50 = (x) => Math.round(x / 50) * 50;
  const fam = (c) => famOf(c && c.cat);

  /* ---------- sponsors et rival propres à la catégorie ---------- */
  const brandFor = (c, rng) => { const L = FAM_BRANDS[fam(c)]; return L[Math.floor(rng() * L.length)]; };
  function rivalFor(c, order, at) {       // order : pilotes du plus fort au plus faible ; at : position visée ; préfère le trait qui colle à la famille
    const want = FAM_RIVAL[fam(c)].trait; let best = 0, bs = -1e9;
    order.forEach((id, i) => { const d = c.drivers[id]; if (!id || !d) return; const s = -Math.abs(i - at) * 1.2 + (d.trait === want ? 3 : 0) + (fam(c) === 'kart' && d.age <= 22 ? 2 : 0); if (s > bs) { bs = s; best = id; } });
    return best || c.rival || 1;
  }
  function startRival(c) {               // nouvelle carrière : même niveau que le rival tiré au sort, mais au profil de la catégorie
    const order = Object.keys(c.drivers).map(Number).sort((a, b) => c.drivers[b].skill - c.drivers[a].skill);
    c.rival = rivalFor(c, order, Math.max(0, order.indexOf(c.rival))); return c.rival;
  }

  /* ---------- marché des transferts : les meilleurs pilotes des petites écuries partent vers les grosses ---------- */
  function plan(c, salt) {
    const rng = mulberry32((c.seed ^ (c.season * 4241 + salt)) | 0), tOf = (id) => Meta.teamOf(id, c), used = new Set(), moves = [];
    const lock = new Set(); if (c.owner && c.owner.mate) lock.add(c.owner.mate); if (Patron.on(c)) lock.add(Meta.mateOf(c));          // audit 8 (lot G) : le coéquipier du patron a un contrat avec lui
    const val = (id) => { const d = c.drivers[id]; return d.skill * 0.8 + Math.min(0.2, d.wins * 0.01 + d.titles * 0.04) - Math.max(0, d.age - 34) * 0.012 + (rng() - 0.5) * 0.04; };
    const ids = []; for (let id = 1; id < NC; id++) if (c.drivers[id] && !lock.has(id)) ids.push(id);
    const v = {}; for (const id of ids) v[id] = val(id);
    const n = 2 + Math.floor(rng() * 4);
    while (moves.length < n) {
      let best = null;
      for (const a of ids) { if (used.has(a)) continue; for (const b of ids) { if (used.has(b) || tOf(a) === tOf(b)) continue; const up = c.tr[tOf(b)] - c.tr[tOf(a)], g = v[a] - v[b]; if (up > 0.04 && g > 0.05 && (!best || g * up > best.k)) best = { a, b, k: g * up }; } }
      if (!best) break;
      used.add(best.a); used.add(best.b); moves.push({ a: best.a, b: best.b });
    }
    if (rng() < 0.5) {                     // un transfert surprise entre écuries moyennes
      const free = ids.filter((id) => !used.has(id)), a = free[Math.floor(rng() * free.length)], fb = free.filter((x) => tOf(x) !== tOf(a)), b = fb[Math.floor(rng() * fb.length)];
      if (a && b) moves.push({ a, b });
    }
    return moves;
  }
  function rumors(c) {                     // mi-saison : ce qui se murmure (pas toujours juste)
    const m = plan(c, 7); c.rumors = m.slice(0, 3).map((x) => ({ d: c.drivers[x.a].name, to: Meta.teamOf(x.b, c) }));
    return c.rumors;
  }
  function mercato(c) {                    // fin de saison : transferts effectifs (le pilote change de baquet, donc d'écurie et de voiture)
    const moves = plan(c, 0), out = [], tOf = (id) => Meta.teamOf(id, c);
    for (const m of moves) {
      const A = c.drivers[m.a], B = c.drivers[m.b];
      out.push({ s: c.season, d: A.name, from: tOf(m.a), to: tOf(m.b) }, { s: c.season, d: B.name, from: tOf(m.b), to: tOf(m.a) });
      c.drivers[m.a] = B; c.drivers[m.b] = A;
      if (c.rival === m.a) c.rival = m.b; else if (c.rival === m.b) c.rival = m.a;      // le rival reste le même pilote
    }
    c.mercato = out.concat(c.mercato).slice(0, 40); c.rumors = [];
    return out;
  }

  /* ---------- arbre technologique (par catégorie) et budget plafonné (par catégorie et par saison) ---------- */
  const node = (c, id) => { const n = TECH.find((t) => t.id === id); if (!n) return n; if (id !== 'sig') return TECH_KIT.node(c.cat, n); const s = TECH_KIT.sig(c.cat) || TECH_SIG[fam(c)]; return Object.assign({}, n, { name: s.name, hint: s.hint, fx: s.fx }); };
  const owned = (c, cat) => (c.tech[cat || c.cat] || []);
  /* R5 : en carrière de pilote, l'écurie développe avec les points de développement gagnés aux essais (le pilote ne paie plus) */
  const techCost = (c, n) => (Pilote.on(c) ? 12 * n.t : round50(2000 * n.t * pay(c) * ecoOf(c)));
  const techCap = (c) => (Pilote.on(c) ? 60 + 20 * c.div : round50(8000 * pay(c) * ecoOf(c) * (1 + 0.15 * c.div)));
  const spent = (c) => (c.techSp.s === c.season ? c.techSp.m[c.cat] || 0 : 0);
  function techState(c, id) {          // 'own' · 'ok' (achetable) · 'lock' (pré-requis) · 'cap' (budget de la saison atteint) · 'cash'
    const n = node(c, id), have = owned(c);
    if (have.includes(id)) return 'own';
    const req = n.req ? [].concat(n.req) : [];
    if (!req.every((r) => have.includes(r))) return 'lock';
    const k = techCost(c, n);
    if (spent(c) + k > techCap(c)) return 'cap';
    if ((Pilote.on(c) ? Pilote.dcOf(c).dev.pts : c.money) < k) return 'cash';
    return 'ok';
  }
  function buyTech(c, id) {
    if (techState(c, id) !== 'ok') return false;
    const k = techCost(c, node(c, id));
    if (c.techSp.s !== c.season) c.techSp = { s: c.season, m: {} };
    if (Pilote.on(c)) { const dv = Pilote.dcOf(c).dev; dv.pts -= k; dv.spent += k; } else c.money -= k; c.techSp.m[c.cat] = (c.techSp.m[c.cat] || 0) + k;
    (c.tech[c.cat] = c.tech[c.cat] || []).push(id);
    if (c.techSp.m[c.cat] >= techCap(c) * 0.9) c.techCapHit = true;
    return true;
  }
  function techFx(c) {
    const f = { vMax: 0, accel: 0, grip: 0, brake: 0, wear: 0, armor: 0, draftK: 0, pitK: 0, fuelK: 0 };
    for (const id of owned(c)) { const n = node(c, id); if (n) for (const k in n.fx) f[k] += n.fx[k]; }
    return f;
  }
  const techFull = (c) => TECH.every((n) => owned(c).includes(n.id));

  /* ---------- forme physique : baisse avec l'âge, entretenue par la préparation ---------- */
  const fitMalus = (c) => (100 - (c.fit == null ? 100 : c.fit)) / 100;
  const trainCost = (c) => round50(1500 * pay(c) * ecoOf(c));
  function train(c) { if (c.trained === c.season || (!Pilote.on(c) && c.money < trainCost(c))) return false; if (!Pilote.on(c)) c.money -= trainCost(c);          /* R5 : préparation physique payée par l'écurie */ c.trained = c.season; c.fit = Math.min(100, c.fit + 8); return true; }
  function age(c, rng) {               // appelé en fin de saison (l'âge est déjà augmenté)
    if (c.age > 32) c.fit = clamp(c.fit - (c.age - 32) * 1.5 - 2 - rng() * 2, 20, 100);
    else c.fit = Math.min(100, c.fit + 10);
    if (c.mgr) {                       // le pilote engagé vieillit et progresse comme les autres
      const d = c.mgr.drv; d.age++;
      if (d.age < 27) d.skill = clamp(d.skill + (d.pot - d.skill) * 0.35 + 0.01, 0, 1); else if (d.age > 33) d.skill = clamp(d.skill - 0.015 - (d.age - 34) * 0.004, 0, 1);
    }
  }

  /* ---------- gestion confiée à l'écurie (réglage de la page Voiture) : le pilote pilote ----------
     Études lancées, pièces de l'arbre technique, améliorations de la voiture (selon la priorité du pilote), préparation physique, sponsor de
     saison non choisi. Rien n'est pris sur l'argent du joueur.
     Un pilote-patron choisit service par service (Patron.manage). */
  const canDeleg = (c) => Pilote.on(c) && !Patron.on(c) && !c.owner;
  function manage(c, start) {
    if (Patron.on(c)) { Patron.manage(c, start); return; }          // patron : service par service
    if (!canDeleg(c) || !c.deleg) return;
    const pd = (Argent.PRIO[c.prio | 0] || Argent.PRIO[0]).d, lag = (d) => (c.rd[d] | 0) - (d === pd ? 1.5 : 0);
    if (Dev.on(c)) for (let n = 0; n < 4; n++) {          // le département le plus en retard d'abord
      const L = Dev.prof(c).depts.filter((d) => Dev.deptState(c, d) === 'ok').sort((a, b) => lag(a) - lag(b)); if (!L.length || !Dev.start(c, L[0])) break;
    }
    for (let n = 0; n < TECH.length; n++) { const t = TECH.filter((x) => techState(c, x.id) === 'ok').sort((a, b) => a.t - b.t)[0]; if (!t || !buyTech(c, t.id)) break; }
    for (const u of Argent.auto(c)) if (c.inbox) Career2.mail(c, TEAMS[c.team].name, 'Nouvelle amélioration', '{p} : niveau {n}. L\'écurie l\'a payée avec ses points de développement.', { p: Argent.upName(u.k), n: u.lv }, true);
    if (c.fit < 95) train(c);
    if (start && c.round === 0 && c.sponsorOffers.length) Career2.pickSponsor(c, Math.min(1, c.sponsorOffers.length - 1));
  }

  /* ---------- relève et dynastie ---------- */
  function genStats(c) {
    const t = c.totals, b = c.genBase || { races: 0, wins: 0, podiums: 0, titles: 0 };
    return { races: t.races - b.races, wins: t.wins - b.wins, podiums: t.podiums - b.podiums, titles: t.titles - b.titles };
  }
  function hallEntry(c) {
    const g = genStats(c), seasons = Math.max(1, c.season - c.genStart + 1);
    return { name: Career2.ownName(c), nat: c.driver.nat, num: c.driver.num, seasons, titles: g.titles, wins: g.wins, podiums: g.podiums, races: g.races, fans: c.fansMax, legacy: g.titles * 100 + g.wins * 10 + g.podiums * 3 + seasons + Math.round(c.fansMax / 2000), owner: c.owner ? c.owner.name : '' };
  }
  function enterHall(c) {             // le pilote actuel entre au Hall of Fame de la carrière et dans la dynastie
    const e = hallEntry(c);
    c.hall = (c.hall || []).concat([e]).sort((a, b) => b.legacy - a.legacy).slice(0, 12);
    c.dyn.push({ name: e.name, gen: c.gen, from: c.genStart, to: c.season, titles: e.titles, wins: e.wins, age: c.age }); while (c.dyn.length > 8) c.dyn.shift();
    return e;
  }
  function relay(c, name) {            // un jeune reprend le volant : même écurie, même argent, même voiture
    const old = c.driver.name || '', e = enterHall(c);
    const rng = mulberry32((c.seed + c.season * 313 + c.gen) | 0), last = old.split(' ').slice(1).join(' ');
    c.driver.name = str(name, 20, '') || (FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)] + (last ? ' ' + last : ''));
    c.gen++; c.genStart = c.season; c.genBase = { races: c.totals.races, wins: c.totals.wins, podiums: c.totals.podiums, titles: c.totals.titles };
    c.age = 18; c.fit = 100; c.trained = 0; c.heat = 0; c.reconcile = 0; c.streak = 0;
    for (const k in c.xp) c.xp[k] = Math.round(c.xp[k] * 0.3);
    c.fans = Math.max(500, Math.round(c.fans * 0.5)); c.mgr = null;
    return e;
  }
  /* ---------- mode manager : un pilote engagé conduit ta voiture ---------- */
  const drvWage = (c, d) => Math.round((250 + 1400 * d.skill) * pay(c) * ecoOf(c) / 10) * 10;
  function candidates(c) {
    const rng = mulberry32((c.seed ^ (c.season * 911 + 5)) | 0), out = [];
    for (let i = 0; i < 3; i++) { const d = Meta.rookie(rng); if (i === 1) { d.age = 24 + Math.floor(rng() * 5); d.skill = clamp(0.4 + 0.25 * rng(), 0, 1); d.pot = Math.max(d.pot, d.skill + 0.05); } if (i === 2) { d.age = 31 + Math.floor(rng() * 5); d.skill = clamp(0.55 + 0.25 * rng(), 0, 1); d.pot = d.skill; } d.rookie = false; out.push(d); }
    return out;
  }
  function hire(c, d) { c.mgr = { drv: { name: d.name, age: d.age, skill: d.skill, pot: d.pot, trait: d.trait, aggr: d.aggr, wins: 0, titles: 0, starts: 0 }, strat: 1, cand: [], s: c.season }; return c.mgr; }
  function toManager(c) { if (!c.mgr) hire(c, candidates(c)[1]); c.mgr.cand = []; return c.mgr; }
  function retireToMgr(c) { const e = enterHall(c); toManager(c); c.mgr.cand = candidates(c); c.genStart = c.season; c.genBase = { races: c.totals.races, wins: c.totals.wins, podiums: c.totals.podiums, titles: c.totals.titles }; return e; }

  /* ---------- série parallèle (2e catégorie) ---------- */
  const PAR_N = 5;
  function parChoices(c, meta) {
    const lv = (CAT_LV[c.cat] || 1) + (c.div >= 2 ? 1 : 0);
    return CATEGORIES.filter((k) => !k.fun && k.id !== c.cat && catPlayable(k) && (CAT_LV[k.id] || 0) <= lv);
  }
  const parOpen = (c) => !c.par && Career.races(c) - c.round >= PAR_N;
  function parJoin(c, cat) { if (!parOpen(c) || !CAT[cat]) return false; c.par = { cat, s: { r: 0, pts: {}, best: 0 }, season: c.season, last: -1, done: false, res: 0 }; return true; }
  const parReady = (c) => !!(c.par && !c.par.done && c.par.season === c.season && c.par.last !== c.round);
  const parPrize = (c, rank) => Argent.round((PAR_PRIZE[rank] || 0) * (c.storyKey ? ecoOf({ cat: c.par.cat, storyKey: 1 }) : Argent.ecoCat(c.par.cat, false)) * pay(c));
  function parEnd(c, rank) {           // dernière manche de la série courue
    const p = c.par; p.done = true; p.res = rank; const m = parPrize(c, rank); c.money += m;
    c.parHist.unshift({ s: c.season, cat: p.cat, rank }); c.parHist = c.parHist.slice(0, 20);
    if (rank === 1) c.parTitles++;
    return m;
  }
  function parSeasonEnd(c) {           // fin de la saison principale : une série inachevée est perdue
    const p = c.par; if (!p) return null;
    const res = p.done ? p : null; if (!p.done) { c.parHist.unshift({ s: p.season, cat: p.cat, rank: 0 }); c.parHist = c.parHist.slice(0, 20); }
    c.par = null; return res;
  }

  /* ---------- réseau social ---------- */
  const likes = (c, k, rng) => Math.max(3, Math.round(c.fans * (0.01 + 0.04 * rng()) * k));
  function post(c, who, text, p, k, rng) {
    c.feed.unshift({ w: who, t: text, p: p || {}, l: likes(c, k || 1, rng || Math.random), s: c.season, r: c.round }); if (c.feed.length > 40) c.feed.length = 40;
  }
  function afterRace(c, x) {           // x : { rank, out, venue, rivalName, rivalAhead, myName }
    const rng = mulberry32((c.seed + c.season * 101 + c.round * 7) | 0), me = x.myName, v = x.venue;
    if (x.out) { post(c, 'press', 'Abandon de {n} à {v}.', { n: me, v }, 0.4, rng); post(c, 'fan', 'Pas de chance aujourd\'hui. Reviens plus fort !', {}, 0.5, rng); }
    else if (x.rank === 1) { post(c, 'press', '{n} s\'impose à {v} ! Quelle course.', { n: me, v }, 2, rng); post(c, 'fan', 'INCROYABLE {n} !!! 🏆', { n: me }, 1.5, rng); }
    else if (isPod(x.rank)) { post(c, 'press', 'Podium pour {n} à {v}.', { n: me, v }, 1, rng); post(c, 'fan', 'Encore le podium ! On y croit pour le titre.', {}, 0.8, rng); }
    else if (x.rank <= 10) post(c, 'fan', 'Course correcte de {n}, mais on attend mieux.', { n: me }, 0.4, rng);
    else post(c, 'fan', 'Week-end à oublier pour {n}…', { n: me }, 0.3, rng);
    if (x.rivalAhead && x.rivalName) post(c, 'rival', FAM_RIVAL[fam(c)].taunt, { rv: x.rivalName }, 0.8, rng);
    // séries de victoires, victoires par catégorie
    if (!x.out && x.rank === 1) { c.streak++; c.bestStreak = Math.max(c.bestStreak, c.streak); if (!c.winCats.includes(c.cat)) c.winCats.push(c.cat); } else c.streak = 0;
    if (!c.teamsRun.includes(c.owner ? -1 : c.team)) c.teamsRun.push(c.owner ? -1 : c.team);
  }
  function canPost(c) { return c.started && c.posted !== c.season * 100 + c.round && c.totals.races > 0; }
  function doPost(c, i, rv) {          // renvoie les effets ; une publication peut devenir virale
    const P = POSTS[i]; if (!P || !canPost(c)) return null;
    const rng = mulberry32((c.seed + c.season * 53 + c.round * 3 + i) | 0), viral = rng() < 0.1, fx = { fans: P.fx.fans * (viral ? 3 : 1), rep: P.fx.rep || 0, heat: P.fx.heat || 0, sat: P.fx.sat || 0, cash: 0, viral };
    if (P.fx.cash && c.contract) fx.cash = Math.round((c.contract.per || 400) * P.fx.cash / 10) * 10;
    Career2.addFans(c, { pct: fx.fans }); c.rep = clamp(c.rep + fx.rep, 0, 100); c.heat = clamp(c.heat + fx.heat, 0, 10); c.sat = clamp(c.sat + fx.sat, 0, 100); c.money += fx.cash;
    c.posted = c.season * 100 + c.round;
    post(c, 'you', P.text, { rv: rv || '', b: c.contract ? c.contract.brand : 'OVALIA' }, viral ? 25 : 1, rng);
    if (viral) c.viral = true;
    return fx;
  }

  /* ---------- conférences de presse ---------- */
  function pressDue(c) {
    if (!c.started) return null; const n = Career.races(c);
    const w = c.round === 0 ? 'open' : c.round === Math.floor(n / 2) ? 'mid' : c.round === n - 1 && n > 2 ? 'final' : null;
    if (w === 'open' && c.ez && c.season === 1) return null;          // un débutant : pas de conférence avant sa toute première course (le premier écran était trop chargé)
    if (!w || !Save.opt.press || (Save.opt.press === 1 && w !== 'final')) return null;          // réglage « Interviews et conférences » : jamais, avant la dernière manche seulement, ou trois par saison
    if ((c.press.s === c.season && c.press.done.includes(w))) return null;
    return w;
  }
  const pressQs = (w) => PRESS_Q.filter((q) => q.when === w);
  function pressAnswer(c, q, tone) {
    const base = [{ rep: 1, sat: 2, fans: 0.01 }, { rep: 0, sat: -1, fans: 0.03, heat: 1 }, { rep: -1, sat: 0, fans: 0 }][tone], ex = q.fx && q.fx[tone] || {}, fx = {};
    for (const k of ['rep', 'sat', 'fans', 'heat', 'rd']) fx[k] = (base[k] || 0) + (ex[k] || 0);
    c.rep = clamp(c.rep + fx.rep, 0, 100); c.sat = clamp(c.sat + fx.sat, 0, 100); c.heat = clamp(c.heat + fx.heat, 0, 10); if (fx.fans) Career2.addFans(c, { pct: fx.fans }); if (fx.rd && c.rd) c.rd.pts += fx.rd;
    return fx;
  }
  function pressDone(c, w, rng) {
    if (c.press.s !== c.season) c.press = { s: c.season, done: [] };
    if (!c.press.done.includes(w)) c.press.done.push(w); c.pressN++;
    post(c, 'press', 'Conférence de presse : {n} s\'est exprimé avant la course.', { n: Career2.nameOf(c) }, 0.6, rng || Math.random);
  }

  /* ---------- fin de saison (après Career.endSeason) ---------- */
  function seasonEnd(c, sm) {
    const rng = mulberry32((c.seed + c.season * 61) | 0), order = sm.top.map((r) => r.id).filter((id) => id);
    c.rival = rivalFor(c, order, Math.max(0, sm.rank - 2));                // un rival au profil de la catégorie : celui qui t'a devancé, de préférence
    const news = { moves: mercato(c), par: parSeasonEnd(c) };               // le mercato garde le même rival (il le suit dans sa nouvelle écurie)
    age(c, rng);
    const me = sm.top.find((r) => r.id === 0), races = Career.races(c);
    if (me && races && me.w * 2 >= races) c.dominant = true;
    if (sm.rank === 1 && news.par && news.par.res === 1) c._double = true;
    if (sm.rank === 1 && c.mgr) c.mgr.drv.titles++;
    for (const m of news.moves.filter((x, i) => i % 2 === 0)) post(c, 'press', 'OFFICIEL : {d} quitte {a} pour {b}.', { d: m.d, a: TEAMS[m.from].name, b: TEAMS[m.to].name }, 0.5, rng);
    if (sm.rank === 1) post(c, 'press', '{n} champion ! Une saison de patron.', { n: c.mgr ? c.mgr.drv.name : Career2.nameOf(c) }, 3, rng);
    if (c.mgr) c.mgr.cand = candidates(c);
    return news;
  }

  /* ---------- sauvegarde : tout est borné ---------- */
  function sanDrv(d) { return { name: str(d.name, 24, 'Pilote'), age: int(d.age, 16, 60, 22), skill: num(d.skill, 0, 1, 0.5), pot: num(d.pot, 0, 1, 0.6), trait: TRAIT_IDS.includes(d.trait) ? d.trait : 'reg', aggr: num(d.aggr, 0, 1, 0.5), wins: int(d.wins, 0, 9999, 0), titles: int(d.titles, 0, 99, 0), starts: int(d.starts, 0, 99999, 0) }; }
  function sanitize(c, o) {
    Object.assign(o, defaults());
    if (!c || typeof c !== 'object') return;
    const CATS = Object.keys(CAT), TIDS = TECH.map((t) => t.id), list = (a, n, f) => (Array.isArray(a) ? a.slice(0, n).filter((x) => x && typeof x === 'object').map(f) : []);
    if (c.tech && typeof c.tech === 'object') for (const k of CATS) if (Array.isArray(c.tech[k])) o.tech[k] = c.tech[k].filter((id, i, a) => TIDS.includes(id) && a.indexOf(id) === i);
    if (c.techSp && typeof c.techSp === 'object') { o.techSp.s = int(c.techSp.s, 1, 999, 1); if (c.techSp.m && typeof c.techSp.m === 'object') for (const k of CATS) if (c.techSp.m[k] != null) o.techSp.m[k] = int(c.techSp.m[k], 0, 1e8, 0); }
    o.feed = list(c.feed, 40, (f) => ({ w: ['fan', 'press', 'rival', 'team', 'you'].includes(f.w) ? f.w : 'fan', t: str(f.t, 160, ''), p: f.p && typeof f.p === 'object' ? Object.fromEntries(Object.keys(f.p).slice(0, 6).map((k) => [str(k, 8, 'x'), str(String(f.p[k]), 40, '')])) : {}, l: int(f.l, 0, 1e9, 0), s: int(f.s, 1, 999, 1), r: int(f.r, 0, 99, 0) }));
    o.posted = int(c.posted, -1, 1e6, -1); o.pressN = int(c.pressN, 0, 1e5, 0); o.viral = c.viral === true;
    if (c.press && typeof c.press === 'object') o.press = { s: int(c.press.s, 0, 999, 0), done: Array.isArray(c.press.done) ? c.press.done.filter((w) => ['open', 'mid', 'final'].includes(w)).slice(0, 3) : [] };
    o.mercato = list(c.mercato, 40, (m) => ({ s: int(m.s, 1, 999, 1), d: str(m.d, 24, ''), from: int(m.from, 0, TEAMS.length - 1, 0), to: int(m.to, 0, TEAMS.length - 1, 0) }));
    o.rumors = list(c.rumors, 3, (m) => ({ d: str(m.d, 24, ''), to: int(m.to, 0, TEAMS.length - 1, 0) }));
    o.deleg = int(c.deleg, 0, 1, 1); o.fit = num(c.fit, 20, 100, 100); o.trained = int(c.trained, 0, 999, 0); o.gen = int(c.gen, 1, 99, 1); o.genStart = int(c.genStart, 1, 999, 1);
    if (c.genBase && typeof c.genBase === 'object') o.genBase = { races: int(c.genBase.races, 0, 1e6, 0), wins: int(c.genBase.wins, 0, 1e6, 0), podiums: int(c.genBase.podiums, 0, 1e6, 0), titles: int(c.genBase.titles, 0, 1e4, 0) };
    o.dyn = list(c.dyn, 8, (d) => ({ name: str(d.name, 24, ''), gen: int(d.gen, 1, 99, 1), from: int(d.from, 1, 999, 1), to: int(d.to, 1, 999, 1), titles: int(d.titles, 0, 999, 0), wins: int(d.wins, 0, 1e5, 0), age: int(d.age, 16, 70, 30) }));
    if (c.mgr && typeof c.mgr === 'object' && c.mgr.drv && typeof c.mgr.drv === 'object') o.mgr = { drv: sanDrv(c.mgr.drv), strat: int(c.mgr.strat, 0, 2, 1), cand: list(c.mgr.cand, 3, sanDrv), s: int(c.mgr.s, 1, 999, 1) };
    const p = c.par; if (p && typeof p === 'object' && CAT[p.cat]) {
      const s = p.s && typeof p.s === 'object' ? p.s : {}, pts = {};
      if (s.pts && typeof s.pts === 'object') for (let id = 0; id < NC; id++) if (s.pts[id] != null) pts[id] = int(s.pts[id], 0, 99999, 0);
      o.par = { cat: p.cat, s: { r: int(s.r, 0, PAR_N, 0), pts, best: int(s.best, 0, 3, 0) }, season: int(p.season, 1, 999, 1), last: int(p.last, -1, 99, -1), done: p.done === true, res: int(p.res, 0, 99, 0) };
    }
    o.parTitles = int(c.parTitles, 0, 999, 0); o.parHist = list(c.parHist, 20, (h) => ({ s: int(h.s, 1, 999, 1), cat: CAT[h.cat] ? h.cat : 'stock', rank: int(h.rank, 0, 99, 0) }));
    o.teamsRun = Array.isArray(c.teamsRun) ? c.teamsRun.filter((t, i, a) => Number.isInteger(t) && t >= -1 && t < TEAMS.length && a.indexOf(t) === i) : [];
    o.winCats = Array.isArray(c.winCats) ? c.winCats.filter((k, i, a) => CAT[k] && a.indexOf(k) === i) : [];
    o.streak = int(c.streak, 0, 999, 0); o.bestStreak = int(c.bestStreak, 0, 999, 0); o.dominant = c.dominant === true; o.techCapHit = c.techCapHit === true;
  }
  return { defaults, sanitize, canDeleg, manage, fam, brandFor, rivalFor, startRival, plan, rumors, mercato, node, owned, techCost, techCap, spent, techState, buyTech, techFx, techFull, fitMalus, trainCost, train, age, genStats, hallEntry, enterHall, relay, drvWage, candidates, hire, toManager, retireToMgr, PAR_N, parChoices, parOpen, parJoin, parReady, parPrize, parEnd, parSeasonEnd, post, afterRace, canPost, doPost, pressDue, pressQs, pressAnswer, pressDone, seasonEnd };
})();

/* ---------- trophées en plus : courses, carrière, gestion, médias ---------- */
ACH.push(
  { id: 'wins50', name: 'Cinquante victoires', desc: 'Gagner 50 courses au total.', ok: (m) => m.cnt.wins >= 50 },
  { id: 'wins100', name: 'Centurion', desc: 'Gagner 100 courses au total.', ok: (m) => m.cnt.wins >= 100 },
  { id: 'podium50', name: 'Abonné au podium', desc: 'Monter 50 fois sur le podium.', ok: (m) => m.cnt.podiums >= 50 },
  { id: 'races100', name: 'Cent départs', desc: 'Prendre 100 départs.', ok: (m) => m.cnt.races >= 100 },
  { id: 'races250', name: 'Marathonien', desc: 'Prendre 250 départs.', ok: (m) => m.cnt.races >= 250 },
  { id: 'laps1000', name: 'Mille tours', desc: 'Rouler 1 000 tours au total.', ok: (m) => m.cnt.laps >= 1000 },
  { id: 'passes1000', name: 'Mille dépassements', desc: 'Doubler 1 000 voitures au total.', ok: (m) => m.cnt.passes >= 1000 },
  { id: 'streak3', name: 'Série de trois', desc: 'Gagner 3 courses de carrière d\'affilée.', ok: (m, x) => !!x.cr && x.cr.bestStreak >= 3 },
  { id: 'dominant', name: 'Domination', desc: 'Gagner au moins la moitié des manches d\'une saison.', ok: (m, x) => !!x.cr && x.cr.dominant },
  { id: 'seasons10', name: 'Pilier du paddock', desc: 'Terminer 10 saisons dans une carrière.', ok: (m, x) => x.seasonsDone >= 10 },
  { id: 'seasons20', name: 'Une vie de course', desc: 'Terminer 20 saisons dans une carrière.', ok: (m, x) => x.seasonsDone >= 20 },
  { id: 'titles3', name: 'Triple couronne', desc: 'Remporter 3 titres dans une carrière.', ok: (m, x) => !!x.cr && x.cr.totals.titles >= 3 },
  { id: 'titles5', name: 'Règne', desc: 'Remporter 5 titres dans une carrière.', ok: (m, x) => !!x.cr && x.cr.totals.titles >= 5 },
  { id: 'young_champ', name: 'Jeune prodige', desc: 'Être champion à 23 ans ou moins.', ok: (m, x) => !!x.cr && !!x.champion && !x.cr.mgr && x.cr.age <= 24 },
  { id: 'old40', name: 'Toujours là', desc: 'Prendre un départ à 40 ans ou plus.', ok: (m, x) => !!x.cr && !!x.rep && !x.cr.mgr && x.cr.age >= 40 },
  { id: 'relay', name: 'Passage de témoin', desc: 'Confier le volant à la relève.', ok: (m, x) => !!x.cr && x.cr.gen >= 2 },
  { id: 'dynasty3', name: 'Dynastie', desc: 'Atteindre la 3e génération de pilotes dans une carrière.', ok: (m, x) => !!x.cr && x.cr.gen >= 3 },
  { id: 'teams3', name: 'Globe-trotter', desc: 'Courir pour 3 écuries différentes.', ok: (m, x) => !!x.cr && x.cr.teamsRun.length >= 3 },
  { id: 'cats3', name: 'Touche-à-tout', desc: 'Courir dans 3 catégories dans une carrière.', ok: (m, x) => !!x.cr && x.cr.catsRun && x.cr.catsRun.length >= 3 },
  { id: 'wincats3', name: 'Sans frontières', desc: 'Gagner dans 3 catégories différentes.', ok: (m, x) => !!x.cr && x.cr.winCats.length >= 3 },
  { id: 'par_title', name: 'Double casquette', desc: 'Remporter une série parallèle.', ok: (m, x) => !!x.cr && x.cr.parTitles >= 1 },
  { id: 'par_double', name: 'Doublé', desc: 'Être champion de ta catégorie et de la série parallèle la même saison.', ok: (m, x) => !!x.cr && !!x.cr._double },
  { id: 'owner', name: 'Patron', desc: 'Avoir ta propre écurie.', ok: (m, x) => !!x.cr && (!!x.cr.owner || Patron.on(x.cr)) },
  { id: 'rich', name: 'Millionnaire', desc: 'Avoir 1 000 000 en caisse.', ok: (m, x) => !!x.cr && x.cr.money >= 1e6 },
  { id: 'tech_full', name: 'Laboratoire', desc: 'Terminer l\'arbre technologique d\'une catégorie.', ok: (m, x) => !!x.cr && Career4.techFull(x.cr) },
  { id: 'tech_cap', name: 'Gestion au cordeau', desc: 'Utiliser au moins 90 % du budget technique plafonné d\'une saison.', ok: (m, x) => !!x.cr && x.cr.techCapHit },
  { id: 'mgr_win', name: 'Patron gagnant', desc: 'Gagner une course avec ta propre écurie.', ok: (m, x) => !!x.cr && Patron.on(x.cr) && !!x.rep && x.rep.rank === 1 && !x.rep.out },
  { id: 'mgr_title', name: 'Patron champion', desc: 'Remporter un titre avec ta propre écurie.', ok: (m, x) => !!x.cr && Patron.on(x.cr) && !!x.champion },
  { id: 'fans10k', name: 'Star montante', desc: 'Atteindre 10 000 fans.', ok: (m, x) => !!x.cr && x.cr.fansMax >= 1e4 },
  { id: 'fans100k', name: 'Idole', desc: 'Atteindre 100 000 fans.', ok: (m, x) => !!x.cr && x.cr.fansMax >= 1e5 },
  { id: 'fans1m', name: 'Phénomène', desc: 'Atteindre 150 000 fans.', ok: (m, x) => !!x.cr && x.cr.fansMax >= 1.5e5 },
  { id: 'press10', name: 'Bon client', desc: 'Répondre à 10 conférences de presse.', ok: (m, x) => !!x.cr && x.cr.pressN >= 10 },
  { id: 'viral', name: 'Viral', desc: 'Publier un message qui fait le tour du web.', ok: (m, x) => !!x.cr && x.cr.viral }
);
/* vitrine : famille et rareté de chaque trophée (1 bronze · 2 argent · 3 or · 4 platine) */
const ACH_FAM = [['race', 'Sur la piste'], ['career', 'Carrière'], ['boss', 'Gestion'], ['media', 'Médias et fans'], ['coll', 'Collection']];
const ACH_META = {
  first_finish: ['race', 1], first_win: ['race', 1], wins5: ['race', 2], wins20: ['race', 3], wins50: ['race', 3], wins100: ['race', 4], podium10: ['race', 1], podium50: ['race', 3], clean_race: ['race', 1], comeback: ['race', 3], rain_win: ['race', 2], night_win: ['race', 2],
  laps100: ['race', 1], laps1000: ['race', 3], passes100: ['race', 1], passes1000: ['race', 3], speed300: ['race', 2], sim_win: ['race', 2], streak3: ['race', 3], races100: ['race', 2], races250: ['race', 3],
  rival5: ['career', 2], promo1: ['career', 1], div2: ['career', 2], div3: ['career', 4], champion: ['career', 3], seasons5: ['career', 2], seasons10: ['career', 3], seasons20: ['career', 4], titles3: ['career', 3], titles5: ['career', 4], dominant: ['career', 4], young_champ: ['career', 3], old40: ['career', 2], relay: ['career', 2], dynasty3: ['career', 4], cats3: ['career', 2], wincats3: ['career', 3], par_title: ['career', 3], par_double: ['career', 4], teams3: ['career', 2],
  team_change: ['boss', 1], garage_full: ['boss', 3], owner: ['boss', 2], rich: ['boss', 3], tech_full: ['boss', 3], tech_cap: ['boss', 2], mgr_win: ['boss', 2], mgr_title: ['boss', 4],
  fans10k: ['media', 1], fans100k: ['media', 2], fans1m: ['media', 4], press10: ['media', 2], viral: ['media', 2],
  medal_gold: ['coll', 1], medals6: ['coll', 2], lic_c: ['coll', 1], lic_b: ['coll', 2], lic_a: ['coll', 3]
};
const achMeta = (id) => ACH_META[id] || ['coll', 1];

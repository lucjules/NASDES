'use strict';
/* =====================================================================
   9c. MÉTA-CARRIÈRE (logique pure, sans DOM) : pilotes (âge, traits, rivalités, retraites, jeunes talents), écuries et contrats,
   développement de la voiture (personnel + R&D), histoire, palmarès, trophées, personnalisation, classes de voitures
   ===================================================================== */
const TRAITS = {
  agg: { name: 'Agressif', desc: 'Attaque et ferme la porte, mais fait plus d\'erreurs', aggr: 0.25, mist: 1.2 },
  cal: { name: 'Prudent', desc: 'Évite les accrochages', aggr: -0.2, mist: 0.7 },
  reg: { name: 'Régulier', desc: 'Presque jamais d\'erreur', aggr: 0, mist: 0.5 },
  rain: { name: 'Roi de la pluie', desc: 'Plus rapide sous la pluie', aggr: 0, mist: 1 },
  oval: { name: 'Spécialiste des ovales', desc: 'Excellent sur short track et superspeedway', aggr: 0, mist: 1 },
  fin: { name: 'Finisseur', desc: 'Accélère en fin de course', aggr: 0.05, mist: 1 },
  fra: { name: 'Fragile', desc: 'Plus d\'erreurs sous pression', aggr: 0, mist: 1.4 },
  /* lot 7 */
  def: { name: 'Défenseur', desc: 'Ferme la porte d\'un seul geste, dur à passer', aggr: 0.05, mist: 0.9 },
  start: { name: 'Part vite', desc: 'Réagit vite aux feux et gagne des places au premier tour', aggr: 0.05, mist: 1 },
  /* refonte R13 : le rythme varie nettement d'un tour à l'autre (10-ai.js, lapK) */
  irr: { name: 'Irrégulier', desc: 'Un tour éclair, le suivant moins : rythme en dents de scie', aggr: 0.05, mist: 1.3 }
};
const TRAIT_IDS = Object.keys(TRAITS);
const FIRST_NAMES = ['Léo', 'Maya', 'Noah', 'Inès', 'Liam', 'Zoé', 'Hugo', 'Lena', 'Ravi', 'Aiko', 'Tom', 'Sara', 'Elias', 'Nora', 'Mateo', 'Yuna', 'Jonas', 'Alba', 'Kenji', 'Lou', 'Omar', 'Ida', 'Théo', 'Mila'];
const LAST_NAMES = ['Fabre', 'Costa', 'Meyer', 'Novak', 'Silva', 'Haddad', 'Larsen', 'Okoye', 'Bianchi', 'Kruger', 'Moreau', 'Dubois', 'Ferrer', 'Ito', 'Lund', 'Perrin', 'Vasquez', 'Ahmadi', 'Rossi', 'Berg', 'Navarro', 'Delmas', 'Sato', 'Weber'];
/* écuries : force de base (0..1), couleur (col : carrosserie et interface) et accent (c2) de la livrée commune aux deux voitures.
   Audit 8 (lot A3) : deux pilotes par écurie. Les baquets d'IA vont deux par deux : ids 1-2 → écurie 0, 3-4 → écurie 1… (Meta.teamOf).
   En carrière (22 voitures : toi + 21 IA), 11 écuries ; tu prends le 2e baquet de ton écurie, dont le titulaire court pour la
   dernière écurie (la seule à n'avoir qu'un pilote sans toi). Les 7 premières gardent leur place : les sauvegardes s'y réfèrent par numéro */
const TEAMS = [
  { name: 'Apex Racing', col: '#7a8699', c2: '#1b2233', base: 0.28 }, { name: 'Volta Motorsport', col: '#4db5ff', c2: '#0b1f3a', base: 0.42 }, { name: 'Kestrel Performance', col: '#ffd23f', c2: '#1a1a1a', base: 0.52 },
  { name: 'Orbit Racing', col: '#c084fc', c2: '#f4f0ff', base: 0.6 }, { name: 'Nordik Team', col: '#38e07b', c2: '#0f2e1d', base: 0.7 }, { name: 'Zénith Works', col: '#ff8a4d', c2: '#1d2a44', base: 0.82 }, { name: 'Delta Elite', col: '#ff5a5a', c2: '#f5f6f8', base: 0.92 },
  { name: 'Lynx Motorsport', col: '#2dd4bf', c2: '#13202b', base: 0.35 }, { name: 'Aurore Racing', col: '#f472b6', c2: '#2b1030', base: 0.47 }, { name: 'Cobalt Works', col: '#2f4fd8', c2: '#ffd23f', base: 0.65 },
  { name: 'Atlas Racing', col: '#e8ecf2', c2: '#d62828', base: 0.76 }
];
/* écuries invitées : seulement au-delà de 22 voitures (course rapide, super-ovale), hors championnat */
const TEAMS_GUEST = [
  { name: 'Corvid Racing', col: '#3a404d', c2: '#ffcc00', base: 0.5 }, { name: 'Ibis Motorsport', col: '#a3e635', c2: '#1a1a1a', base: 0.5 },
  { name: 'Fonderie Racing', col: '#c2763a', c2: '#f2e9dc', base: 0.5 }, { name: 'Grenat Racing', col: '#8b1e3f', c2: '#f5c542', base: 0.5 },
  { name: 'Sable Racing', col: '#d6c48a', c2: '#3f3005', base: 0.5 }, { name: 'Varech Motorsport', col: '#14532d', c2: '#bbf7d0', base: 0.5 },
  { name: 'Ardoise Racing', col: '#475569', c2: '#e2e8f0', base: 0.5 }
];
/* classes de voitures (multiplicateurs sur la voiture de base) et déblocage */
const CAR_CLASSES = [
  { id: 'std', name: 'Standard', desc: 'Polyvalente, sans défaut ni point fort.', vMax: 1, accel: 1, grip: 1, brake: 1, wear: 1, mass: 0, need: null },
  { id: 'sprint', name: 'Sprint', desc: 'Légère et agile : plus d\'adhérence et de freinage, vitesse de pointe réduite, pneus plus fragiles.', vMax: 0.985, accel: 1.03, grip: 1.03, brake: 1.04, wear: 1.1, mass: -150, need: 'promo1' },
  { id: 'muscle', name: 'Muscle', desc: 'Lourde et puissante : accélération et vitesse de pointe, mais moins d\'adhérence ; pousse très bien.', vMax: 1.02, accel: 1.06, grip: 0.97, brake: 0.98, wear: 1, mass: 250, need: 'div2' }
];
/* peintures : couleurs de carrosserie et d'accent ; les premières sont libres, les autres se débloquent avec un trophée */
const PAINTS = [
  { c: 0xffc400, need: null }, { c: 0xd62828, need: null }, { c: 0x1d4ed8, need: null }, { c: 0x16a34a, need: null }, { c: 0xf97316, need: null }, { c: 0xe5e7eb, need: null },
  { c: 0x7c3aed, need: 'wins5' }, { c: 0x06b6d4, need: 'first_win' }, { c: 0xec4899, need: 'podium10' }, { c: 0x111827, need: 'clean_race' }, { c: 0x84cc16, need: 'rain_win' }, { c: 0xb45309, need: 'champion' }
];
const ACCENTS = [0x161b2e, 0xffffff, 0xffd23f, 0xd62828, 0x1d4ed8, 0x16a34a, 0xf97316, 0x111827];
const STAFF = { eng: { name: 'Ingénieur de course', desc: 'Pneus plus durables (−3 % d\'usure par niveau)', price: 4000 }, tech: { name: 'Directeur technique', desc: 'Améliorations des départements moins chères (25 % de travail en plus par niveau) et toutes prêtes 6 % plus vite', price: 6000 }, max: 4 };
const RD_BUDGET = [0, 1200, 3000, 6500], RD_MAX = 8;          // travail d'étude d'une course (échelle des prix de l'histoire) ; niveau le plus haut d'un département

const Meta = (() => {
  const C = CFG.career, NC = CFG.race.cars, rh = (seed, a, b) => hash2((seed | 0) + a * 31, b * 17 + 5);
  /* audit 8 (lot A3) : écurie d'un baquet. c : la carrière (ou directement l'écurie du joueur, −1 sans écurie). id 0 = le joueur.
     Sans écurie du joueur (course rapide) : (id − 1) / 2, jusqu'à 15 écuries pour 30 voitures. En carrière : le 2e baquet de ton
     écurie (id 2T + 2) court pour la dernière écurie (LAST), qui n'a sinon qu'un pilote ; au-delà de 22 voitures, écuries invitées */
  const NT = TEAMS.length, LAST = Math.min(NT - 1, (NC - 2) >> 1);
  const ptOf = (c) => (c == null ? -1 : typeof c === 'number' ? c : c.owner ? -1 : clamp((c.dc ? c.dc.team : c.team) | 0, 0, NT - 1));
  const teamOf = (id, c) => {
    const pt = ptOf(c); if (id <= 0) return pt;
    if (pt < 0) return (id - 1) >> 1;
    if (id >= NC) return NT + ((id - NC) >> 1);
    return pt < LAST && id === 2 * pt + 2 ? LAST : (id - 1) >> 1;
  };
  const mateOf = (c) => { const pt = ptOf(c); return pt >= 0 ? 2 * pt + 1 : 0; };          // ton coéquipier : le 1er baquet de ton écurie
  const team = (ti) => (ti >= 0 ? TEAMS[ti] || TEAMS_GUEST[ti - NT] || null : null);
  const hexN = (s) => parseInt(String(s).slice(1), 16) || 0, livery = (ti) => { const t = team(ti); return t ? Ecuries.pair(t) : null; };          // [carrosserie, accent] de la livrée commune
  const teamIds = (ti, c) => { const a = []; for (let id = 0; id < NC; id++) if (teamOf(id, c) === ti && (id || ptOf(c) >= 0)) a.push(id); return a; };          // les pilotes d'une écurie (toi compris)
  /* les constructeurs, c'est le mot du Grand Prix : partout ailleurs on classe des écuries. Pas d'usine non plus derrière un kart ou une tondeuse (docs/CONCEPTION.md, lot 4) */
  const CTR = {
    'Constructeurs': 'Écuries',
    'CONSTRUCTEURS': 'ÉCURIES',
    'Titre des constructeurs': 'Titre des écuries',
    'Ton écurie chez les constructeurs': 'Ton écurie au classement des écuries',
    '{r} chez les constructeurs': '{r} au classement des écuries',
    'Le coéquipier : ses primes de course et ses points chez les constructeurs.': 'Le coéquipier : ses primes de course et ses points pour l\'écurie.',
    'Les écuries qui finissent mieux classées chez les constructeurs que leur voiture ne le laissait prévoir progressent.': 'Les écuries qui finissent mieux classées que leur voiture ne le laissait prévoir progressent.',
    'Tes deux pilotes restent si tu ne choisis personne. Un meilleur pilote rapporte des primes de course et des points chez les constructeurs.': 'Tes deux pilotes restent si tu ne choisis personne. Un meilleur pilote rapporte des primes de course et des points à l\'écurie.',
    'Ton écurie privée ne court pas pour le titre des constructeurs.': 'Ton écurie privée ne court pas pour le titre des écuries.',
    'Deux pilotes par écurie : leurs points s\'additionnent. Le titre des constructeurs fait progresser l\'écurie pendant l\'intersaison.': 'Deux pilotes par écurie : leurs points s\'additionnent. Le titre des écuries la fait progresser pendant l\'intersaison.',
    'Ton écurie, {t}, est championne des constructeurs avec {p} points. L\'usine en profite : la voiture progresse pendant l\'intersaison.': 'Ton écurie, {t}, remporte le titre des écuries avec {p} points. L\'atelier va travailler avec plus de moyens pendant l\'intersaison.',
    '{t} est championne des constructeurs avec {p} points. Sa voiture progresse pendant l\'intersaison.': '{t} remporte le titre des écuries avec {p} points et va progresser pendant l\'intersaison.',
    '{team} est championne des constructeurs. Les deux voitures ont compté, et tout l\'atelier a sa photo avec la coupe.': '{team} remporte le titre des écuries. Tes deux pilotes ont compté, et tout l\'atelier a sa photo avec la coupe.'
  };
  const ctr = (c, s) => (c && c.cat === 'gp' ? s : CTR[s] || s);          // c : la carrière
  /* classement des constructeurs : points des deux pilotes de chaque écurie (toi compris) */
  function teamStandings(c) {
    const a = TEAMS.map((t, i) => ({ t: i, p: 0, w: 0, pod: 0, ids: [] }));
    for (let id = 0; id < NC; id++) { const ti = teamOf(id, c), r = c.table && c.table[id]; if (!a[ti] || (!id && ptOf(c) < 0)) continue; a[ti].ids.push(id); if (r) { a[ti].p += r.p; a[ti].w += r.w; a[ti].pod += r.t; } }
    return a.sort((x, y) => y.p - x.p || y.w - x.w || y.pod - x.pod || x.t - y.t);
  }
  const gen = (rng) => FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)] + ' ' + LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
  function rookie(rng, keepName) {
    const pot = 0.45 + 0.5 * rng() * rng() + 0.1 * rng();
    return { name: keepName || gen(rng), age: 18 + Math.floor(rng() * 4), skill: 0.15 + 0.3 * rng(), pot: clamp(pot, 0.4, 1), trait: TRAIT_IDS[Math.floor(rng() * TRAIT_IDS.length)], aggr: 0.2 + 0.75 * rng(), wins: 0, titles: 0, starts: 0, grudge: 0, rookie: true };
  }
  const salaryFor = (c, t) => (c.storyKey || c.owner ? Math.round((350 + 2000 * c.tr[t]) * C.divs[c.div].pay * ecoOf(c) / 10) * 10 : Argent.salary(c, t, 2));

  /* nouvelle carrière : pilotes (âge, niveau, trait), écurie de départ, développement, histoire */
  function init(c) {
    c.drivers = {}; c.tr = TEAMS.map((t) => t.base);
    for (let id = 1; id < NC; id++) {
      const L = LIVERIES[(id - 1) % LIVERIES.length], skill = Career.skillOf(c.seed, id), age = 20 + Math.floor(rh(c.seed, id, 1) * 20);
      c.drivers[id] = { name: L[3], age, skill, pot: clamp(skill + (age < 27 ? (27 - age) * 0.012 : 0.02), 0, 1), trait: TRAIT_IDS[Math.floor(rh(c.seed, id, 2) * TRAIT_IDS.length)], aggr: 0.2 + 0.75 * Career.aggrOf(c.seed, id), wins: 0, titles: 0, starts: 0, grudge: 0, rookie: false };
    }
    c.team = 1; c.contractLeft = 2; c.salary = salaryFor(c, 1); c.sat = 60; c.rep = 10; c.offers = []; c.news = []; c.legends = [];
    /* audit 8 (lot A3) : ton premier coéquipier est un pilote confirmé, un peu au-dessus du milieu du plateau (8e sur 20, rival à part) :
       une référence crédible pour le duel de la saison, face à un débutant. Tiré au hasard, il pouvait être le plus lent du plateau
       (ou le plus rapide). Si le rival est ton coéquipier, il le reste */
    const m = mateOf(c);
    if (m > 0 && c.drivers[m] && c.rival !== m) {
      const ids = Object.keys(c.drivers).map(Number).filter((i) => i !== c.rival).sort((a, b) => c.drivers[b].skill - c.drivers[a].skill || a - b), x = ids[Math.floor(ids.length * 0.35)];
      if (x !== m) { const t = c.drivers[m]; c.drivers[m] = c.drivers[x]; c.drivers[x] = t; }
    }
    c.story = { seen: {}, log: [], pending: [] }; c.records = {}; c.totals = { races: 0, wins: 0, podiums: 0, dnf: 0, titles: 0, laps: 0 };
    c.rd = { aero: 0, engine: 0, chassis: 0, rel: 0, focus: 'engine', proj: [], fac: 0, reg: null }; c.staff = { eng: 0, tech: 0 };          // rel, proj, fac, reg : développement par catégorie (13i-dev.js)
    return c;
  }

  /* bonus de développement (R&D + personnel) appliqués à la voiture du joueur */
  function devBonus(c) {
    if (!c || !c.rd) return { vMax: 0, accel: 0, grip: 0, brake: 0, armor: 0, wear: 0, fragile: 1 };
    if (typeof Dev !== 'undefined' && Dev.on(c)) return Dev.bonus(c);          // finitions : poids des départements selon la catégorie (13i-dev.js)
    const r = c.rd, s = c.staff;
    return { vMax: 0.25 * r.engine, accel: 0.12 * r.engine, grip: 0.12 * r.aero, brake: 0.1 * r.aero, armor: 0.015 * r.chassis, wear: 0.015 * r.chassis + 0.03 * s.eng, fragile: Math.max(0.55, 1 - 0.06 * (r.rel | 0)) };
  }
  /* audit 8 (lot A4) : ce que vaut la force de l'écurie (±0,32 autour de 0,6) en vitesse de pointe et en adhérence, la même pour le joueur
     et pour les IA : deux coéquipiers ont la même voiture (avant : 1,6 et 0,5 pour le joueur, 1,6 et 0,5 plus 0,8 à 0,9 de vitesse selon
     le talent pour les IA, donc les bons pilotes avaient aussi la meilleure voiture) */
  const TBK = { vMax: 1.3, grip: 0.4 };
  const teamBonus = (c) => (c && c.started && c.owner ? (c.ownTr || 0.55) - 0.6 : c && c.started && c.tr && c.tr.length > c.team ? c.tr[c.team] - 0.6 : 0);          // ±0,3 : la force de l'écurie du joueur (vitesse et adhérence de base)

  /* modificateurs d'IA d'un pilote selon son trait et les conditions de course */
  function paceMul(ai, G) {
    if (!ai || !ai.trait) return 1;
    let m = 1;
    if (G && G.mode === 'career' && ai.car && Patron.on(G.career) && ai.car.id === mateOf(G.career)) m *= Patron.paceK(G.career);          // audit 8 (lot G) : moral de ton coéquipier (±1 %)
    if (ai.trait === 'rain' && Weather.wet > 0.2) m += 0.03;
    else if (ai.trait === 'oval' && (Track.lieuId === 'short' || Track.lieuId === 'super')) m += 0.015;
    else if (ai.trait === 'fin' && G && G.race.laps > 2) { const car = ai.car; if (car && car.lapNo > G.race.laps * 0.8) m += 0.015; }
    return m;
  }

  /* une année de plus : le niveau d'un pilote monte, tient ou baisse ; vrai s'il arrête */
  function ageing(d, rng) {
    d.age++;
    if (d.age < 27) d.skill = clamp(d.skill + (d.pot - d.skill) * 0.35 + 0.01, 0, 1);
    else if (d.age > 33) d.skill = clamp(d.skill - 0.015 - (d.age - 34) * 0.004, 0, 1);
    else d.skill = clamp(d.skill + (rng() - 0.5) * 0.03, 0, 1);
    return d.age >= 42 || (d.age >= 36 && rng() < (d.age - 35) * 0.12) || d.skill < 0.1;
  }

  /* fin de saison : vieillissement, retraites, jeunes talents, forme des écuries, satisfaction, offres. st = classement final, rank = place du joueur */
  function endSeason(c, st, rank, promoted) {
    const rng = mulberry32((c.seed ^ (c.season * 7919)) | 0), news = [], champ = st[0].id, cs = c.owner ? null : teamStandings(c), cc = cs && cs[0].p > 0 ? cs[0].t : -1;
    if (cc >= 0 && typeof Career2 !== 'undefined' && c.inbox) Career2.mail(c, 'Paddock', ctr(c, 'Titre des constructeurs'), ctr(c, cc === ptOf(c) ? 'Ton écurie, {t}, est championne des constructeurs avec {p} points. L\'usine en profite : la voiture progresse pendant l\'intersaison.' : '{t} est championne des constructeurs avec {p} points. Sa voiture progresse pendant l\'intersaison.'), { t: TEAMS[cc].name, p: cs[0].p });          // audit 8 (lot A3)
    if (Patron.ace(c)) { const d = c.boss.d0, r = c.table[0]; d.wins += r.w; d.starts += Career.races(c); d.rookie = false; if (champ === 0) d.titles++; }          // le pilote engagé que tu conduis (son âge : Patron.season)
    for (let id = 1; id < NC; id++) {
      if (Patron.isYou(c, id)) continue;          // ton propre pilote, dans l'autre voiture
      const d = c.drivers[id], r = c.table[id]; d.wins += r.w; d.starts += Career.races(c); d.rookie = false; d.grudge *= 0.5;
      if (id === champ) d.titles++;
      if (ageing(d, rng)) {          // retraite : un jeune talent prend le volant (même numéro)
        const nd = rookie(rng); c.legends.push({ name: d.name, titles: d.titles, wins: d.wins, age: d.age, season: c.season }); while (c.legends.length > 14) c.legends.shift();
        news.push({ k: 'retire', p: { old: d.name, nu: nd.name, titles: d.titles, wins: d.wins, age: d.age } }); c.drivers[id] = nd;
      }
    }
    /* audit 8 (lot J) : la hiérarchie suit les résultats. Une écurie qui finit mieux classée chez les constructeurs que sa voiture ne le
       laissait prévoir progresse (jusqu'à +0,05), une écurie qui déçoit recule ; le retour vers la force de départ passe de 20 % à 8 %.
       Avant, l'écurie du joueur restait 6e sur 7 pendant cinq saisons, même avec cinq titres de suite */
    const byTr = TEAMS.map((t, i) => i).sort((a, b) => c.tr[b] - c.tr[a]), byCs = cs && cs[0].p > 0 ? cs.map((r) => r.t) : null, nT = Math.max(1, TEAMS.length - 1);
    const own = Patron.on(c) ? c.boss.t : -1;          // audit 8 (lot G) : l'écurie du pilote-patron tend vers ce que valent son usine, son personnel et ses pièces
    TEAMS.forEach((t, i) => { const was = c.tr[i], k = byCs ? byCs.indexOf(i) : -1, mo = k >= 0 ? 0.05 * (byTr.indexOf(i) - k) / nT : 0;
      c.tr[i] = clamp(c.tr[i] + (i === own ? (Patron.base(c) - c.tr[i]) * 0.65 : (t.base - c.tr[i]) * 0.08) + mo + (rng() - 0.5) * 0.06 + (teamOf(champ, c) === i && champ ? 0.015 : 0) + (i === cc ? 0.02 : 0), 0.15, 0.97); if (i === cc) c.tr[i] = Math.max(c.tr[i], Math.min(0.97, was + 0.01)); /* « la voiture progresse » : jamais un recul tiré au sort */ });          // audit 8 (lot A3) : le titre des constructeurs compte plus que celui du pilote
    // satisfaction de l'écurie, réputation, contrat
    c.sat = clamp(c.sat + (rank <= 3 ? 20 : rank <= 8 ? 8 : rank <= 14 ? -5 : -15) - 3 * c.table[0].d, 0, 100);
    c.rep = clamp(c.rep + (23 - rank) * 0.8 + (promoted ? 8 : 0) + (rank === 1 ? 10 : 0), 0, 100); c.contractLeft = Math.max(0, c.contractLeft - 1);
    c.totals.titles += rank === 1 ? 1 : 0;
    // offres : fin de contrat, mécontentement ou résultats brillants
    c.offers = [];
    if (c.contractLeft <= 0 || c.sat < 25 || rank <= 3) {
      const level = clamp((NC - rank) / (NC - 1) * 0.7 + c.rep / 100 * 0.3, 0, 1), target = 0.28 + 0.66 * level, picks = [];
      const cand = TEAMS.map((t, i) => ({ i, d: Math.abs(c.tr[i] - target) })).filter((o) => o.i !== c.team || c.sat >= 25).sort((a, b) => a.d - b.d);
      for (const o of cand) { if (picks.length >= 3) break; if (o.i === c.team && c.sat < 25) continue; picks.push(o.i); }
      if (c.sat >= 25 && !picks.includes(c.team)) picks[picks.length - 1] = c.team;
      c.offers = picks.map((i) => { const y = 1 + Math.floor(rng() * 3), s = salaryFor(c, i); return { team: i, years: y, salary: s, bonus: i === c.team ? 0 : s * 3, renew: i === c.team }; });
    }
    c.news = news;
    return news;
  }
  function acceptOffer(c, idx) {
    const o = c.offers[idx]; if (!o) return false;
    if (Pilote.on(c)) return Pilote.accept(c, o);          // R5 : statut, objectif, changement de catégorie
    const change = o.team !== c.team; c.team = o.team; c.contractLeft = o.years; c.salary = o.salary; c.money += o.bonus; if (change) c.sat = 55;
    c.offers = []; return change;
  }

  /* après chaque manche : stats, records, grudge, salaire. order = voitures classées ; me = voiture du joueur ; venue = circuit ; renvoie un résumé pour l'écran de résultats */
  function recordRace(c, order, venue, rank, out, beatRival, sprint) {
    const R = { salary: 0, wages: 0, record: false, fast: null };
    const tot = c.totals; tot.races++; tot.laps += Game.race.laps; if (out) tot.dnf++; else { if (rank === 1) tot.wins++; if (isPod(rank)) tot.podiums++; }
    for (const id in c.drivers) c.drivers[id].grudge *= 0.85;
    // meilleur tour de la course : record du circuit
    let best = null; for (const x of order) if (isFinite(x.bestLap) && (!best || x.bestLap < best.bestLap)) best = x;
    if (best) { const rec = c.records[Track.id]; R.fast = { t: best.bestLap, who: best.id === 0 ? 0 : best.id }; if (!rec || best.bestLap < rec.t) { c.records[Track.id] = { t: Math.round(best.bestLap * 100) / 100, who: best.id === 0 ? '' : c.drivers[best.id].name, you: best.id === 0, season: c.season }; R.record = best.id === 0; } }
    // salaire de l'écurie, personnel
    const boss = Patron.on(c), bu = boss ? Patron.share(Game) : 1;          // audit 8 (lot G) : le pilote-patron paie son personnel et sa R&D
    R.salary = Math.round((sprint && Argent.pilot(c) ? c.salary * 0.25 : c.salary) * (out && Game.player && Game.race.laps && Game.player.lapNo / Game.race.laps < 0.25 ? 0.5 : 1));          /* sprint : quart de salaire ; abandon très tôt : moitié (C18) */ R.wages = boss ? Math.round(Patron.staffCost(c) * bu) : Pilote.on(c) ? 0 : (c.staff.eng + c.staff.tech) * 180;          /* R5 : l'écurie paie son personnel */
    if (boss) { R.wages = Math.min(R.wages, Math.max(0, c.money)); Inter.book(c, 'staff', R.wages); } else if (typeof Inter !== 'undefined') Inter.book(c, 'sal', R.salary - R.wages);          // audit 8 (lot J) : comptes de la saison
    c.money += R.salary - R.wages;
    Dev.race(c);          // les écuries rivales développent (13i-dev.js) ; tes pièces, elles, avancent jour après jour (13o-temps.js)
    c.sat = clamp(c.sat + (out ? -3 : isPod(rank) ? 3 : rank <= 8 ? 1 : -1), 0, 100);
    c.rep = clamp(c.rep + (out ? -0.4 : (12 - rank) * 0.1) + (beatRival ? 0.5 : 0), 0, 100);
    return R;
  }
  function grudgeRival(c) {                      // un pilote que tu as beaucoup percuté devient ton rival (rancune : Humeur, 10-ai.js)
    let best = 0, bid = 0; for (const id in c.drivers) if (c.drivers[id].grudge > best) { best = c.drivers[id].grudge; bid = +id; }
    return best >= 4 && bid && bid !== c.rival ? bid : 0;
  }
  const upgradesMaxed = (up, c) => Argent.upsOf(c).every((k) => up[k] >= CFG.eco.maxLevel);
  return { ctr, TBK, NT, LAST, ptOf, teamOf, mateOf, team, livery, teamIds, teamStandings, init, ageing, devBonus, teamBonus, paceMul, endSeason, acceptOffer, recordRace, grudgeRival, salaryFor, rookie, gen, upgradesMaxed };
})();

/* ---------- histoire : séquences racontées au QG ; chaque séquence a une condition, un titre, un texte (avec paramètres) et parfois un choix.
   m : le moment du récit (13h-recit.js) qui raconte déjà la même chose. La mise en scène en 3D est dans STORY_JEU (15zqc-recits-familles.js) ---------- */
const STORY = [
  { id: 'prologue', when: (c, x) => c.totals.races === 0 && c.round === 0 && c.season === 1 && !(c.rc && c.cat === 'kart') && !Patron.on(c),          /* R6 : en karting, le prologue du récit (aux Tilleuls) le remplace */
    title: 'Prologue', text: 'Tu arrives en {div} avec une voiture d\'occasion, le soutien de {team} et un rêve : gagner. Les autres pilotes ne te feront aucun cadeau.', p: (c) => ({ div: T(Career.divOf(c.cat, c.div).name), team: T(TEAMS[c.team].name) }) },
  { id: 'boss_start', when: (c, x) => Patron.on(c) && c.boss.how !== 'buy' && c.totals.races === 0 && c.round === 0 && c.season === 1,          /* audit 8 (lot G) : le pilote-patron a son histoire */
    title: 'Prologue', text: 'Un atelier loué, deux voitures d\'occasion et ton nom sur la porte : {team} s\'engage en {div}. Ici, tu conduis et tu décides. Commence par la page Écurie et argent.', alt: [(c) => c.cat === 'kart' || Local.lv(c) === 1, 'Une camionnette, une tente et ton nom sur la porte : {team} s\'engage en {div}. Ici, tu conduis et tu décides. Commence par la page Écurie et argent.'], p: (c) => ({ div: T(Career.divOf(c.cat, c.div).name), team: c.boss.name }) },
  { id: 'boss_buy', when: (c, x) => Patron.on(c) && c.boss.how === 'buy' && c.round === 0 && !x.summary, title: 'Les clés de l\'atelier', text: 'Les mécanos t\'attendaient devant la porte. {team} est à toi : à toi de choisir qui conduit la deuxième voiture, et où va l\'argent.', p: (c) => ({ team: c.boss.name }) },
  { id: 'boss_podium', when: (c, x) => Patron.on(c) && x.summary && c.boss.hist.length && c.boss.hist[c.boss.hist.length - 1].r === 1, title: 'La meilleure écurie du plateau', text: '{team} est championne des constructeurs. Les deux voitures ont compté, et tout l\'atelier a sa photo avec la coupe.', p: (c) => ({ team: c.boss.name }) },
  { id: 'rival_intro', when: (c, x) => c.season === 1 && c.round === 0 && (c.story.seen.prologue || c.story.seen.boss_start) && !Recit.attend(c),          /* après la scène d'arrivée dans ce sport : le chef se présente d'abord */
    title: 'Un visage familier', text: '{rival} a déjà couru ici. Les mécanos disent que c\'est le nom à battre cette saison. Finis devant, et les sponsors te remarqueront.', p: (c) => ({ rival: c.drivers[c.rival].name }) },
  { id: 'first_race', when: (c, x) => x.last && c.totals.races === 1, title: 'Premier week-end', text: 'Ton premier week-end de course est terminé : {r}. Les ingénieurs ont déjà de quoi travailler. Le plus dur, c\'est la régularité.', p: (c, x) => ({ r: x.last.out ? T('un abandon') : ord(x.last.rank) }) },
  { id: 'first_podium', m: 'm_pod1', when: (c, x) => x.last && !x.last.out && isPod(x.last.rank) && c.totals.podiums === 1, title: 'Sur le podium', text: 'Premier podium ! La foule te réclame au micro. {rival} t\'a regardé monter sur le podium sans un mot.', p: (c) => ({ rival: c.drivers[c.rival].name }) },
  { id: 'first_win', m: 'm_win1', when: (c, x) => x.last && !x.last.out && x.last.rank === 1 && c.totals.wins === 1, title: 'La première victoire', text: 'Le drapeau à damier est pour toi. Ta première victoire en carrière sur {venue}. Les sponsors appellent déjà.', p: (c, x) => ({ venue: x.last.venue }) },
  { id: 'first_dnf', when: (c, x) => x.last && x.last.out && c.totals.dnf === 1, title: 'Un mur, une leçon', text: 'Un abandon, ça arrive à tous. Les pilotes expérimentés disent qu\'on apprend plus d\'un mur que d\'un podium. Le plus important, c\'est la course d\'après.', p: () => ({}) },
  { id: 'rain_podium', when: (c, x) => x.last && !x.last.out && isPod(x.last.rank) && x.last.wet > 0.4, title: 'Maître de la pluie', text: 'Sur piste détrempée, tu as gardé la tête froide. Les commentateurs parlent déjà de ton « toucher de pluie ».', p: () => ({}) },
  { id: 'night_race', when: (c, x) => x.last && x.last.sky === 'night', title: 'Sous les projecteurs', text: 'Course de nuit : les phares percent l\'obscurité, les tribunes brillent. Une atmosphère que peu de pilotes oublient.', p: () => ({}) },
  { id: 'grudge', when: (c, x) => x.grudge > 0, title: 'Rancune', text: '{who} ne t\'a pas pardonné ce contact, et va maintenant te chercher sur la piste : une nouvelle rivalité commence.', p: (c, x) => ({ who: c.drivers[x.grudge].name }) },
  { id: 'sponsor_choice', when: (c, x) => c.season >= 2 && c.round === 3 && !x.summary && !Patron.on(c), title: 'Un sponsor insistant', text: 'Un sponsor te propose un contrat risqué : {a} tout de suite, mais ton écurie attend des résultats. Ou un accord prudent à {b} sans pression.', p: (c) => ({ a: fmtMoney(sponsorCash(c, 'risk')), b: fmtMoney(sponsorCash(c, 'safe')) }), choices: [{ id: 'risk', label: 'Contrat risqué (+{a}, pression de l\'écurie)' }, { id: 'safe', label: 'Accord prudent (+{b})' }] },
  { id: 'promotion', when: (c, x) => x.summary && x.summary.res === 'promo' && !Career.divOf(c.cat, c.div).flat, title: 'Promotion !', text: 'Tu montes en {div}. Voitures plus rapides, adversaires plus coriaces, primes plus grosses. Le vrai niveau commence ici.', p: (c) => ({ div: T(Career.divOf(c.cat, c.div).name) }) },
  { id: 'relegation', when: (c, x) => x.summary && x.summary.res === 'releg' && !Career.divOf(c.cat, c.div).flat, title: 'Un pas en arrière', text: 'Tu redescends en {div}. Rien n\'est perdu : les meilleurs reviennent toujours plus forts.', p: (c) => ({ div: T(Career.divOf(c.cat, c.div).name) }) },
  { id: 'title', m: 'm_title', when: (c, x) => x.summary && x.summary.rank === 1 && !Patron.on(c), title: 'Champion !', text: 'Le titre est à toi. {name} fait la une des journaux pendant des jours. Les écuries se bousculent à ta porte.', p: (c) => ({ name: (c.driver && c.driver.name) || T('Toi') }) },
  { id: 'title_boss', when: (c, x) => x.summary && x.summary.rank === 1 && Patron.on(c), title: 'Champion !', text: 'Champion, au volant de ta propre voiture. {name} fait la une des journaux pendant des jours, et {team} reçoit des candidatures de mécanos de tout le pays.', p: (c) => ({ name: (c.driver && c.driver.name) || T('Toi'), team: c.boss.name }) },
  { id: 'offers', when: (c, x) => x.summary && c.offers.length > 0 && !Patron.on(c), title: 'Les écuries s\'intéressent à toi', text: 'Après cette saison, {n} écuries te proposent un contrat. Prends le temps de choisir : le salaire compte, mais la voiture aussi.', p: (c) => ({ n: c.offers.length }) },
  { id: 'rookie', when: (c, x) => x.summary && c.news.some((n) => n.k === 'retire'), title: 'Passage de témoin', text: '{old} (titre{s} : {titles}) range son casque à {age} ans. {nu}, un jeune talent, prend sa place sur la grille. Tout reste à prouver.', p: (c) => { const n = c.news.find((q) => q.k === 'retire').p; return { old: n.old, titles: n.titles, age: n.age, nu: n.nu, s: n.titles > 1 ? 's' : '' }; } },
  { id: 'five_seasons', when: (c, x) => x.summary && c.season >= 6, title: 'Cinq saisons', text: 'Cinq saisons de course. Te voilà une figure du paddock : les jeunes viennent te demander des conseils.', p: () => ({}) }
];
const C_ = CFG.career;     // alias court utilisé par les textes ci-dessus
/* choisit la prochaine séquence à raconter (ou null) : une seule par visite ; x = { last, summary, grudge } */
function nextStory(c, x) {
  for (const b of STORY) {
    if (c.story.seen[b.id]) continue;
    let ok = false; try { ok = !!b.when(c, x || {}); } catch (e) { ok = false; }
    if (ok) return b;
  }
  return null;
}
function storyView(b, c, x) { const p = b.p(c, x || {}); return { title: T(b.title), text: T(b.alt && b.alt[0](c) ? b.alt[1] : b.text, p), params: p }; }
const sponsorCash = (c, k) => Argent.round((k === 'risk' ? 2500 : 800) * ecoOf(c));          // « Un sponsor insistant » : la même somme dans le texte et dans la caisse
const markStory = (c, b, p) => { c.story.seen[b.id] = c.season; c.story.log.push({ id: b.id, season: c.season, round: c.round, p: p || {} }); while (c.story.log.length > 14) c.story.log.shift(); };

/* ---------- trophées : conditions évaluées après chaque course et en fin de saison ; rewards : débloquent des peintures, des classes, de l'argent ---------- */
const ACH = [
  { id: 'first_finish', name: 'Premier drapeau à damier', desc: 'Terminer une course.', ok: (m, x) => x.rep && !x.rep.out && !Game.player.derbyOut },
  { id: 'first_win', name: 'Vainqueur', desc: 'Gagner une course.', ok: (m, x) => x.rep && x.rep.rank === 1 },
  { id: 'wins5', name: 'Cinq victoires', desc: 'Gagner 5 courses au total.', ok: (m) => m.cnt.wins >= 5 },
  { id: 'wins20', name: 'Vingt victoires', desc: 'Gagner 20 courses au total.', ok: (m) => m.cnt.wins >= 20 },
  { id: 'podium10', name: 'Habitué du podium', desc: 'Monter 10 fois sur le podium.', ok: (m) => m.cnt.podiums >= 10 },
  { id: 'clean_race', name: 'Course propre', desc: 'Terminer une course avec moins de 0,5 % de dégâts.', ok: (m, x) => x.rep && !x.rep.out && x.dmg < 0.5 },
  { id: 'comeback', name: 'Remontada', desc: 'Gagner après un départ en 15e position ou plus loin.', ok: (m, x) => x.rep && x.rep.rank === 1 && x.start >= 15 },
  { id: 'rain_win', name: 'Roi de la pluie', desc: 'Gagner sous la pluie.', ok: (m, x) => x.rep && x.rep.rank === 1 && x.wet > 0.4 },
  { id: 'night_win', name: 'Chouette de nuit', desc: 'Gagner une course de nuit.', ok: (m, x) => x.rep && x.rep.rank === 1 && x.sky === 'night' },
  { id: 'laps100', name: 'Cent tours', desc: 'Rouler 100 tours au total.', ok: (m) => m.cnt.laps >= 100 },
  { id: 'passes100', name: 'Dépasseur', desc: 'Doubler 100 voitures au total.', ok: (m) => m.cnt.passes >= 100 },
  { id: 'speed300', name: 'Mur du son (presque)', desc: 'Atteindre 300 km/h.', ok: (m) => m.cnt.vmax >= 83.3 },
  { id: 'rival5', name: 'Rivalité gagnée', desc: 'Finir 5 fois devant ton rival.', ok: (m) => m.cnt.rival >= 5 },
  { id: 'promo1', name: 'Montée en puissance', desc: 'Être promu en carrière.', ok: (m, x) => x.promoLevel >= 1 },
  { id: 'div2', name: 'Élite', desc: 'Atteindre la division Élite.', ok: (m, x) => x.promoLevel >= 2 },
  { id: 'div3', name: 'Légende', desc: 'Remporter le titre en division Élite.', ok: (m, x) => !!x.champion && x.promoLevel >= 2 },
  { id: 'champion', name: 'Champion', desc: 'Remporter un championnat.', ok: (m, x) => x.champion },
  { id: 'seasons5', name: 'Vétéran', desc: 'Terminer 5 saisons de carrière.', ok: (m, x) => x.seasonsDone >= 5 },
  { id: 'team_change', name: 'Mercato', desc: 'Changer d\'écurie.', ok: (m, x) => x.teamChange },
  { id: 'garage_full', name: 'Voiture parfaite', desc: 'Améliorer au maximum moteur, pneus, carrosserie et équipe.', ok: (m, x) => x.maxed },
  { id: 'sim_win', name: 'Pilote complet', desc: 'Gagner en mode Simulation ou Réaliste.', ok: (m, x) => x.rep && x.rep.rank === 1 && x.sim },
  { id: 'medal_gold', name: 'Médaille d\'or', desc: 'Décrocher une médaille d\'or dans un mode spécial.', ok: (m, x) => x.gold },
  { id: 'medal_plat', name: 'Médaille de platine', desc: 'Décrocher le platine en contre-la-montre.', ok: (m, x) => x.plat },
  { id: 'medals6', name: 'Collectionneur', desc: 'Gagner 6 médailles en modes spéciaux.', ok: (m) => Object.keys(m.medals).length >= 6 },
  { id: 'lic_c', name: 'Licence C', desc: 'Toutes les leçons de l\'école en bronze.', ok: () => false },
  { id: 'lic_b', name: 'Licence B', desc: 'Toutes les leçons de l\'école en argent.', ok: () => false },
  { id: 'lic_a', name: 'Licence A', desc: 'Toutes les leçons de l\'école en or.', ok: () => false }
];
const Ach = {
  /* B57 : progression chiffrée des trophées à compteur, affichée avant de les gagner */
  progress(meta, id) { const c = meta.cnt || {}, P = { wins5: [c.wins, 5], wins20: [c.wins, 20], podium10: [c.podiums, 10], laps100: [c.laps, 100], passes100: [c.passes, 100], rival5: [c.rival, 5], medals6: [Object.keys(meta.medals || {}).length, 6] }[id];
    return P ? T('Progression : {a} / {b}', { a: Math.min(P[0] || 0, P[1]), b: P[1] }) : ''; },
  /* évalue tous les trophées ; renvoie la liste des trophées nouvellement obtenus */
  check(meta, x) {
    const out = [];
    for (const a of ACH) if (!meta.ach[a.id] && !(x.rep && x.rep.assisted && ['first_win', 'comeback', 'rain_win', 'night_win', 'sim_win'].includes(a.id))) { let ok = false; try { ok = !!a.ok(meta, x); } catch (e) { if (window.OVALIA_JOURNAL) OVALIA_JOURNAL.add('trophée ' + a.id + ' : ' + e.message, '13b-meta.js'); }          /* D20 : plus de catch vide sur un chemin critique */ if (ok) { meta.ach[a.id] = 1; out.push(a); } }
    return out;
  },
  /* met à jour les compteurs avec le rapport de course */
  count(meta, rep, p) {
    const c = meta.cnt; c.races++; if (rep && !rep.assisted) { if (!rep.out) { if (rep.rank === 1) c.wins++; if (isPod(rep.rank)) c.podiums++; } c.passes += rep.passes || 0; if (rep.career && rep.career.beat) c.rival++; }          /* résultat assisté (rattrapage/flashbacks) : départ compté, pas la victoire ni les dépassements (C38) */
    if (p) { c.laps += Math.max(0, Math.min(p.lapNo, Game.race.laps) - 1) + (p.finished ? 1 : 0); c.vmax = Math.max(c.vmax, p.topSpeed || 0); }
  },
  paintOk: (meta, i) => !PAINTS[i].need || !!meta.ach[PAINTS[i].need],
  /* volet C : une couleur libre trop proche d'une peinture verrouillée est refusée (distance RGB < 48) */
  freeColOk: (meta, hex) => !PAINTS.some((p, i) => !Ach.paintOk(meta, i) && Math.hypot(((hex >> 16) & 255) - ((p.c >> 16) & 255), ((hex >> 8) & 255) - ((p.c >> 8) & 255), (hex & 255) - (p.c & 255)) < 48),
  classOk: (meta, i) => { const k = CAR_CLASSES[i]; if (!k.need || meta.ach[k.need]) return true;
    if (k.id === 'sprint') return Object.values(meta.cs || {}).some((s) => s && (s.natWins > 0 || (s.titles && (s.titles[1] || s.titles[2]))));          /* même condition qu'en carrière : division Nationale atteinte (N-C17) */
    if (k.id === 'muscle') return (meta.cnt && meta.cnt.wins >= 3) || false;          /* ou 3 victoires, comme le modèle Puissante */
    return false; }
};

/* ---------- modes spéciaux : objectifs et médailles ---------- */
const SPECIAL = [
  { id: 'ta', name: 'Contre-la-montre', desc: 'Seul sur la piste, 5 tours : fais le meilleur tour possible.', laps: 5, solo: true },
  { id: 'start', name: 'Épreuve de départ', desc: 'Grille compacte, un seul tour : gagne un maximum de places dès le départ.', laps: 1, solo: false },
  { id: 'endu', name: 'Endurance', desc: 'Course 3 fois plus longue, carburant et usure des pneus en simulation, météo variable.', laps: 0, solo: false },
  { id: 'rev', name: 'Grille inversée', desc: 'Les plus rapides partent derrière : remonte tout le peloton.', laps: 0, solo: false }
];
/* médaille 0 aucune · 1 bronze · 2 argent · 3 or, d'après le résultat ; res : { best, rank, start } */
function medalFor(mode, res) {
  switch (mode) {
    case 'ta': return ttMedal(res.best, Track.def, Game.curDisc);          // selon la catégorie et la conduite (15c-rules.js)
    case 'start': return res.out ? 0 : res.rank <= 4 ? 3 : res.rank <= 7 ? 2 : res.rank <= 11 ? 1 : 0;
    case 'endu': return res.out ? 0 : res.rank <= 3 ? 3 : res.rank <= 8 ? 2 : 1;
    case 'rev': return res.out ? 0 : res.rank === 1 ? 3 : res.rank <= 4 ? 2 : res.rank <= 9 ? 1 : 0;
  }
  return 0;
}

Object.assign(I18N.en, { 'Terminer une course avec moins de 0,5 % de dégâts.': 'Finish a race with under 0.5% damage.', 'Gagner en mode Simulation ou Réaliste.': 'Win in Simulation or Realistic mode.' });

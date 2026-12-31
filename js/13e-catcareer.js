'use strict';
/* =====================================================================
   7f. CARRIÈRES PAR CATÉGORIE (OVALIA 2 · lot 3) : calendrier et longueur de saison propres à chaque catégorie,
   modèles de voitures (dont certains à débloquer), économie à l'échelle de la catégorie, dépenses de course,
   conditions des cadenas suivies sur toutes les carrières.
   ===================================================================== */
/* manches propres à certaines catégories (terre battue, circuit en 8, routiers) et finales de chaque catégorie */
CFG.career.venues.push(
  { id: 'clay', name: 'Red Clay 100', track: 'dirt', laps: 14, sky: 'night', weather: { rainP: 0.15, windMax: 3, temp: 24 }, grip: 1, wear: 1.1, mist: 1.1, pay: 1, pts: 1, note: 'Terre battue de nuit · glisses et poussière', tone: 'night' },
  { id: 'county', name: 'County Fair Dirt', track: 'dirt', laps: 12, sky: 'hot', weather: { rainP: 0.05, windMax: 4, temp: 31 }, grip: 0.97, wear: 1.2, mist: 1.1, pay: 1, pts: 1, note: 'Foire du comté · terre sèche et glissante' },
  { id: 'eightn', name: 'Figure Eight Frenzy', track: 'eight', laps: 8, sky: 'dusk', weather: { rainP: 0.2, windMax: 3, temp: 23 }, grip: 1, wear: 1, mist: 1.2, pay: 1.05, pts: 1, note: 'Circuit en 8 · le croisement, les contacts' },
  { id: 'glen', name: 'Glen Valley GP', track: 'road', laps: 6, sky: 'day', weather: { rainP: 0.3, windMax: 4, temp: 21 }, grip: 1, wear: 1, mist: 1, pay: 1.05, pts: 1, note: 'Circuit routier en vallée · freinages et relances' },
  { id: 'harbor', name: 'Stormwind Roval', track: 'roval', laps: 9, sky: 'dusk', weather: { rainP: 0.25, windMax: 7, temp: 22 }, grip: 1, wear: 1, mist: 1.05, pay: 1.05, pts: 1, note: 'Roval · vent de travers, chicanes' },
  { id: 'ftruck', name: 'Truck Finale 300', track: 'tri', laps: 7, sky: 'dusk', weather: { rainP: 0.25, windMax: 6, temp: 25 }, grip: 1, wear: 1.1, mist: 1.1, pay: 1.4, pts: 1.5, note: 'Finale · points ×1,5' },
  { id: 'fmod', name: 'Dirt Championship', track: 'dirt', laps: 16, sky: 'night', weather: { rainP: 0.2, windMax: 3, temp: 22 }, grip: 1, wear: 1.15, mist: 1.15, pay: 1.4, pts: 1.5, note: 'Finale sur terre · points ×1,5', tone: 'night' },
  { id: 'fretro', name: 'Heritage 400', track: 'super', laps: 8, sky: 'day', weather: { rainP: 0.2, windMax: 5, temp: 27 }, grip: 1, wear: 1.1, mist: 1.1, pay: 1.4, pts: 1.5, note: 'Finale des anciennes · points ×1,5' },
  { id: 'fhyper', name: 'Hypercar Grand Final', track: 'road', laps: 8, sky: 'dusk', weather: { rainP: 0.3, windMax: 5, temp: 23 }, grip: 1, wear: 1.1, mist: 1.1, pay: 1.4, pts: 1.5, note: 'Finale · points ×1,5 · course longue' }
);
/* calendriers propres à chaque sport (docs/CONCEPTION.md, lot 2) : avant, les tondeuses ne couraient que sur des kartings, les camions monstres sur
   des pistes de rallycross, les sprint cars sur l'asphalte, et ces catégories de fête finissaient par « Championship Final 400 ».
   out : circuits que la course rapide propose mais que ce championnat n'emploie pas ; only : manche réservée à ces catégories */
CFG.career.venues.push(
  { id: 'pelouse', only: ['mower'], name: 'Coupe de la Pelouse', track: 'lawn', laps: 14, sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 20 }, grip: 1, wear: 1, mist: 1, pay: 0.9, pts: 1, note: 'Ovale d\'herbe du comté · court, bosselé, tout le monde au coude à coude' },
  { id: 'fauche', only: ['mower'], name: 'Fête de la Fauche', track: 'lawn', laps: 18, sky: 'golden', weather: { rainP: 0.1, windMax: 3, temp: 25 }, grip: 0.97, wear: 1, mist: 1, pay: 1, pts: 1, note: 'Herbe sèche de fin d\'été · ça glisse un peu plus' },
  { id: 'rosee', only: ['mower'], name: 'Grand Prix de la Rosée', track: 'lawn', laps: 12, sky: 'dawn', weather: { rainP: 0.3, windMax: 2, temp: 11 }, grip: 0.94, wear: 1, mist: 1.05, pay: 1, pts: 1, note: 'Herbe humide au petit matin · freine plus tôt' },
  { id: 'fmower', only: ['mower'], name: 'Grande Finale du Comté', track: 'lawn', laps: 22, sky: 'dusk', weather: { rainP: 0.1, windMax: 3, temp: 19 }, grip: 1, wear: 1, mist: 1, pay: 1.4, pts: 1.5, note: 'Finale des tondeuses · points ×1,5' },
  { id: 'epaves', only: ['derby'], name: 'Foire aux Épaves', track: 'derbyarena', laps: 20, sky: 'day', weather: { rainP: 0.2, windMax: 3, temp: 22 }, grip: 1, wear: 1, mist: 1, pay: 1, pts: 1, note: 'Arène en terre · le dernier qui roule gagne' },
  { id: 'stadederby', only: ['derby'], name: 'Carambolage du Stade', track: 'stadium', laps: 20, sky: 'night', weather: { rainP: 0, windMax: 2, temp: 20 }, grip: 1, wear: 1, mist: 1, pay: 1.1, pts: 1, note: 'Stade couvert · beaucoup de place pour prendre de l\'élan' },
  { id: 'fderby', only: ['derby'], name: 'Finale de la Ferraille', track: 'derbyarena', laps: 20, sky: 'night', weather: { rainP: 0, windMax: 3, temp: 18 }, grip: 1, wear: 1, mist: 1, pay: 1.4, pts: 1.5, note: 'Finale de derby · points ×1,5' },
  { id: 'colosses', only: ['monster'], name: 'Choc des Colosses', track: 'stadium', laps: 10, sky: 'night', weather: { rainP: 0, windMax: 2, temp: 19 }, grip: 1, wear: 1, mist: 1, pay: 1, pts: 1, note: 'Stade couvert de terre · deux sauts par tour' },
  { id: 'fmonster', only: ['monster'], name: 'Finale des Titans', track: 'stadium', laps: 14, sky: 'night', weather: { rainP: 0, windMax: 2, temp: 20 }, grip: 1, wear: 1, mist: 1, pay: 1.4, pts: 1.5, note: 'Finale des camions monstres · points ×1,5' }
);
const SPORT_OUT = { sprint: ['short', 'fnight'], midget: ['short', 'fnight', 'gare'], derby: ['dirt', 'dirt3', 'lawn'], monster: ['rx1', 'rx2', 'rx3', 'rx4', 'rx5'], drift: ['mont', 'glace'] };          // circuit, ou manche
SPORT_OUT.derby.push('titans');          // les deux sauts du stade, c'est pour les camions monstres
const SPORT_HOME = { mower: 'lawn' };          // une manche sur deux au moins sur le terrain du sport
const FINALS = ['final', 'ftruck', 'fmod', 'fretro', 'fhyper', 'fgp', 'fendu', 'fkart', 'frx', 'ffe', 'fdrift', 'fshort', 'fgt', 'fmower', 'fderby', 'fmonster'];
/* calendrier de chaque catégorie : nombre de manches (saison normale) et finale */
const CAT_SEASON = { stock: { races: 12, final: 'final' }, truck: { races: 10, final: 'ftruck' }, mod: { races: 10, final: 'fmod' }, retro: { races: 8, final: 'fretro' }, hyper: { races: 8, final: 'fhyper' },
  late: { races: 10, final: 'fshort' }, sprint: { races: 10, final: 'fmod' }, gt: { races: 10, final: 'fgt' }, indy: { races: 10, final: 'final' }, gp: { races: 12, final: 'fgp' }, endu: { races: 6, final: 'fendu' },
  kart: { races: 8, final: 'fkart' }, rx: { races: 8, final: 'frx' }, fe: { races: 10, final: 'ffe' }, midget: { races: 10, final: 'fmod' }, legends: { races: 10, final: 'fshort' }, smod: { races: 10, final: 'fshort' }, drift: { races: 8, final: 'fdrift' },
  mower: { races: 8, final: 'fmower' }, derby: { races: 6, final: 'fderby' }, monster: { races: 6, final: 'fmonster' } };
const CAT_SEASON_OLD = CAT_SEASON.stock;          // tondeuses, derby et monstres suivaient le calendrier des stock-cars : une saison déjà commencée le garde (champ calS)
const SEASON_LEN = [{ name: 'Courte', d: -4 }, { name: 'Normale', d: 0 }, { name: 'Longue', d: 4 }];
const RACE_LEN = [{ name: 'Courtes', k: 0.7 }, { name: 'Moyennes', k: 1 }, { name: 'Longues', k: 1.45 }];
/* modèles de voitures (dans chaque catégorie) : ils reprennent les caractéristiques des classes Standard / Sprint / Muscle */
const CAR_MODELS = [
  { id: 'std', klass: 0, name: 'Standard', price: 0, need: null },
  { id: 'sprint', klass: 1, name: 'Agile', price: 0, need: { k: 'div', n: 1, text: 'Atteindre la division Nationale' } },
  { id: 'muscle', klass: 2, name: 'Puissante', price: 0, need: { k: 'wins', n: 3, text: 'Gagner 3 courses' } }
];
const CARMODEL = Object.fromEntries(CAR_MODELS.map((m) => [m.id, m]));
const ecoOf = (c) => Argent.eco(c);          // échelle de l'argent : catégorie, pilote sous contrat ou patron (13n-argent.js)
const catDisc = (c) => DISC[(CAT[c && c.cat] || CAT.stock).disc] || DISC.stock;

/* nom de l'épreuve selon la catégorie : une même piste reçoit un Grand Prix, un E-Prix, les 6 Heures ou un 250. Avant, le nom était le même pour
   toutes (« Grand Circuit Endurance » en Grand Prix, « Grand Prix du Saut-de-Mouton » en stock-car, « Short Course Sprint » en drift).
   EVENT_PLACE : manche → [lieu avec son article, lieu en anglais] ; EVENT_FORM : catégorie → [français, anglais], {d} lieu avec article, {p} lieu en anglais. */
const EVENT_PLACE = {
  roadc: ['des Collines', 'Hills'], glen: ['de la Vallée', 'Valley'], shortgp: ['du Petit Circuit', 'Short Circuit'], longgp: ['du Grand Circuit', 'Grand Circuit'], vallonv: ['du Vallon', 'Vallon'],
  citynight: ['des Grands Boulevards', 'Boulevards'], cornichev: ['de la Corniche', 'Corniche'], dawnroval: ['de l\'Aube', 'Dawn'], lake: ['du Lac', 'Lakeside'], city: ['de Minuit', 'Midnight'], harbor: ['du Grand Vent', 'Stormwind'],
  colgp: ['du Col des Aiguilles', 'Needles Pass'], halles: ['des Halles', 'Market Quarter'], icelake: ['du Lac Gelé', 'Frozen Lake'], gorges: ['des Gorges', 'Gorges'], mirage: ['du Mirage', 'Mirage'], brumes: ['des Brumes', 'Misty Forest'],
  docks: ['des Docks', 'Docks'], azur: ['de Port-Azur', 'Port-Azur'], sauvage: ['de la Boucle Sauvage', 'Wild Loop'], peupliers: ['des Peupliers', 'Poplars'], belvedere: ['du Mont-Belvédère', 'Mount Belvedere'], mole: ['du Môle', 'Pier'],
  mouton: ['du Saut-de-Mouton', 'Sheep\'s Leap'], troisvallees: ['des Trois Vallées', 'Three Valleys'], lacets: ['des Lacets', 'Switchbacks'], tirebouchon: ['du Tire-Bouchon', 'Corkscrew'], corbeau: ['du Mont-Corbeau', 'Mount Raven'],
  parcroyal: ['du Parc Royal', 'Royal Park'], combe: ['de la Combe', 'Combe'], plateau: ['du Plateau', 'Plateau'], dunes: ['des Dunes', 'Dunes'], cypres: ['des Cyprès', 'Cypress'], riviere: ['de la Rivière', 'River'],
  boisjoli: ['du Bois-Joli', 'Bois-Joli'], remparts: ['des Remparts', 'Ramparts'], grandspres: ['des Grands Prés', 'Great Meadows'], hautescretes: ['des Hautes-Crêtes', 'High Ridges'],
  clairvent: ['de Clairvent', 'Clairvent'], montcendre: ['du Mont-Cendre', 'Mount Ash'],
  kartcup: ['du Kartodrome', 'Kart Arena'], tilleuls: ['des Tilleuls', 'Lime Trees'], vignes: ['des Vignes', 'Vineyard']
};
for (const v of ['vallonv', 'citynight', 'halles', 'docks', 'azur', 'mirage', 'gorges', 'colgp']) EVENT_PLACE[v + 'g'] = EVENT_PLACE[v];          // grands tracés du Grand Prix
const EVENT_FORM = { gp: ['Grand Prix {d}', '{p} Grand Prix'], fe: ['E-Prix {d}', '{p} E-Prix'], freg: ['Coupe {d}', '{p} Cup'], fesp: ['Trophée Espoirs {d}', '{p} Prospects Trophy'], gt: ['Trophée GT {d}', '{p} GT Trophy'], endu: ['6 Heures {d}', '6 Hours of {p}'],
  hyper: ['6 Heures {d}', '6 Hours of {p}'], drift: ['Drift {d}', '{p} Drift'], tour: ['Coupe Tourisme {d}', '{p} Touring Cup'], heavy: ['Poids lourds {d}', '{p} Big Rig Cup'], mower: ['Tondeuses {d}', '{p} Mower Race'] };
/* la manche telle que la court cette catégorie : son nom, et jamais de pluie là où la série ne court pas mouillé (dryOnly, 05c-bodies.js) */
function eventVenue(v, cat, discId) {
  const P = EVENT_PLACE[v.id]; let name = v.name, F = EVENT_FORM[cat];
  if (P && !F && US_SERIES.has(discId) && /Grand Prix|GP|Endurance|Trophée|Coupe/.test(name)) F = ['{b} 250', '{p} 250'];          // séries américaines : le lieu et la distance
  if (P && F) {
    const b = P[0].replace(/^(du |des |de la |de l'|de )/, ''); name = F[0].replace('{d}', P[0]).replace('{b}', b);
    if (!I18N.en[name]) I18N.en[name] = F[1].replace('{p}', P[1]);
  }
  const dry = dryOnly(discId, v.track) && v.weather && v.weather.rainP > 0;
  return name === v.name && !dry ? v : Object.assign({}, v, { name }, dry ? { weather: Object.assign({}, v.weather, { rainP: 0, holdP: v.weather.rainP }) } : null);
}

/* week-ends à part (docs/CARRIERE.md) : à peu près une manche sur deux ne se court pas comme les autres, pour que deux passages sur le même
   circuit ne se ressemblent pas. Chaque série n'a que ce qu'elle court vraiment (cats, not) ; k : ce qui change dans la manche.
   laps : distance ; pay : primes (elles suivent déjà la distance) ; inv : tant de premiers partent dans l'ordre inverse (15zze-weekend.js) */
const RDV = {
  nuit: { name: 'Nocturne', note: 'Course sous les projecteurs : la piste est froide, les pneus chauffent moins vite.', cls: 'night', not: ['freg', 'retro'], sky: 'night' },
  classique: { name: 'Grande classique', note: 'Course bien plus longue que d\'habitude : ménage tes pneus, les primes sont plus grosses.', cls: 'hot', not: ['rx', 'drift', 'derby', 'monster', 'mower'], laps: 1.6, pay: 1.42 }          /* primes en distance^0,75, comme durK (C3) */,
  court: { name: 'Course éclair', note: 'Distance réduite : tout se joue dès le départ, primes réduites en proportion.', cls: 'hot', cats: ['kart', 'legends', 'smod', 'midget', 'sprint', 'mod', 'freg', 'fesp', 'tour', 'heavy'], laps: 0.6, pay: 0.68 },
  inverse: { name: 'Grille inversée', note: 'Les 8 premiers des séances partent dans l\'ordre inverse : il faudra doubler.', cls: 'cool', cats: ['late', 'legends', 'smod', 'mod', 'sprint', 'midget'], inv: 8 },
  pluie: { name: 'Pluie annoncée', note: 'L\'averse est presque sûre : garde de la marge et surveille le ciel.', cls: 'cool', not: ['drift'], sky: 'grey', weather: { rainP: 0.9 } },
  chaud: { name: 'Canicule', note: 'Piste brûlante : les pneus s\'usent plus vite, évite de glisser.', cls: 'hot', not: [], sky: 'hot', weather: { rainP: 0, temp: 34 }, wear: 1.25 },
  aube: { name: 'Départ à l\'aube', note: 'Air frais et piste froide : les premiers tours demandent de la douceur.', cls: 'cool', cats: ['gt', 'endu', 'hyper', 'kart'], sky: 'dawn', weather: { temp: 9 } }
};
const RDV_LONG = { endu: 1.5, hyper: 1.5 };          // endurance : la longue épreuve rapporte plus de points, comme en vrai

const CatCareer = (() => {
  /* ---------- saison ---------- */
  const sportCal = (c) => !c || (c.calS > 0 && c.season >= c.calS);          // calendrier propre au sport : pas dans une saison déjà commencée
  const seasonOf = (c) => { const k = c && c.cat; return !sportCal(c) && (k === 'mower' || k === 'derby' || k === 'monster') ? CAT_SEASON_OLD : CAT_SEASON[k] || CAT_SEASON.stock; };
  const baseRaces = (c) => seasonOf(c).races;
  const races = (c) => { const base = seasonOf(c).races, L = SEASON_LEN[c && c.seasonLen != null ? c.seasonLen : 1] || SEASON_LEN[1]; return Math.max(5, base + L.d); };
  const trackLen = (id) => { const d = TRACKS[id]; return d && d.segs ? d.segs.reduce((L, g) => L + (g[0] === 'S' ? g[1] : Math.abs(g[1]) * Math.PI / 180 * g[2]), 0) : 1e9; };          // longueur d'un tour (m)
  function venues(c) {
    const D = catDisc(c), N = races(c), own = sportCal(c), out0 = own && SPORT_OUT[c.cat] || [], fin0 = CFG.career.venues.find((v) => v.id === seasonOf(c).final) || CFG.career.venues.find((v) => v.id === 'final');
    const frais = c.calC > 0 && c.season >= c.calC;          // circuits ajoutés (05s-circuits8.js) : pas dans une saison déjà commencée
    const grand = D.id !== 'gp' || (c.calG > 0 && c.season >= c.calG);          // Grand Prix : circuits à leur vraie longueur (05sa-grands-traces.js) ; une saison déjà commencée garde les anciens
    const fin = grand || fin0.track !== 'cityg' ? fin0 : Object.assign({}, fin0, { track: 'city', laps: 11 }), has = (t) => (D.tracks.includes(t) || !grand && GP_COURTS.includes(t)) && (!NEW_ROUNDS.has(D.id + ':' + t) || frais && (grand || !GRANDS[t]));
    const rng = mulberry32((c.seed + c.season * 7919 + c.div * 104729) | 0), pool = CFG.career.venues.filter((v) => !FINALS.includes(v.id) && has(v.track) && (!v.only || (own && v.only.includes(c.cat))) && !out0.includes(v.track) && !out0.includes(v.id));
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    if (c.ez && c.season === 1 && pool.length > 1) {          // première saison : la manche 1 se court sur le circuit le plus court, pour apprendre (avant : parfois le Super-ovale géant de 4,6 km)
      const ease = (v) => { const d = TRACKS[v.track] || {}; return Math.max(900, trackLen(v.track)) + ((d.bankDeg || 0) >= 20 ? 4000 : 0) + (v.pts > 1 ? 4000 : 0) + (v.sky === 'night' ? 300 : 0) + (v.grip < 1 ? 300 : 0); };          // court, mais ni cuvette très relevée ni manche spéciale
      const k = pool.reduce((m, v, i) => (ease(v) < ease(pool[m]) ? i : m), 0), t = pool[0]; pool[0] = pool[k]; pool[k] = t;
    }
    const neuf = c.calV > 0 && c.season >= c.calV;          // calendrier d'avant pour une saison déjà commencée : ses manches ne changent pas en route
    const out = neuf ? spread(pool, N - 1, has(fin.track) ? fin.track : D.tracks[0]) : []; if (!neuf) for (let i = 0; i < N - 1; i++) out.push(pool[i % pool.length]);      // une saison longue repasse sur certains circuits
    const home = own && SPORT_HOME[c.cat];
    if (home && neuf) { const A = pool.filter((v) => v.track === home), B = spread(pool.filter((v) => v.track !== home), N, ''); if (A.length && B.length) for (let i = 0; i < out.length; i++) out[i] = i % 2 ? B[i >> 1] : A[(i >> 1) % A.length]; }
    // finale sur un circuit de la discipline ; si elle doit changer de circuit, la même durée (avant : mêmes tours, 3 min sur un petit ovale)
    out.push(has(fin.track) ? fin : Object.assign({}, fin, { track: D.tracks[0], laps: Math.max(3, Math.round(fin.laps * lapRef(fin.track, c.cat) / lapRef(D.tracks[0], c.cat))) }));
    return (neuf ? special(c, out, D.id) : out).map((v) => eventVenue(v, c.cat, D.id));
  }
  /* n manches, chaque épreuve une fois avant de revenir, et le circuit vu il y a le plus longtemps d'abord (avant : jusqu'à trois fois de suite
     le même circuit sur terre) ; last : circuit de la finale, évité à l'avant-dernière manche */
  function spread(pool, n, last) {
    const out = [], seen = {}; let bag = pool.slice();
    for (let i = 0; i < n; i++) {
      if (!bag.some((v) => !(i && v.track === out[i - 1].track) && !(i === n - 1 && v.track === last))) bag = bag.concat(pool.filter((v) => !bag.includes(v)));          // plus rien d'assez différent : toutes les épreuves reviennent
      const age = (v) => (seen[v.track] == null ? 1e3 : i - seen[v.track]) - (i === n - 1 && v.track === last ? 1e4 : 0);
      let k = 0; if (i) for (let j = 1; j < bag.length; j++) if (age(bag[j]) > age(bag[k])) k = j;
      const v = bag.splice(k, 1)[0]; out.push(v); seen[v.track] = i;
    }
    return out;
  }
  /* les week-ends à part de la saison : jamais la finale ni la toute première course ; toujours un quand on revient sur un circuit déjà vu */
  function special(c, L, disc) {
    const rng = mulberry32((c.seed ^ (c.season * 6007 + c.div * 389 + 11)) | 0), ids = Object.keys(RDV), used = {}, seen = {}; let prev = '';
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
    const fits = (id, v) => { const r = RDV[id];
      if ((r.cats && !r.cats.includes(c.cat)) || (r.not && r.not.includes(c.cat)) || id === prev) return false;
      if (id === 'classique') return !used.classique && !(v.pts > 1);
      if (id === 'pluie') return !dryOnly(disc, v.track);
      if (id === 'chaud' && v.weather && v.weather.temp < 12) return false;          // pas de canicule sur la glace
      return !(r.sky && v.sky === 'night'); };          // une manche de nuit le reste
    return L.map((v, i) => {
      const again = seen[v.track]; seen[v.track] = 1; const x = rng();
      if (i === L.length - 1 || (i === 0 && c.ez && c.season === 1) || Weekend.isSprint(c.cat, i, L.length) || (!again && x > 0.45)) { prev = ''; return v; }
      let id = ''; for (const k of ids) if (fits(k, v) && (!id || (used[k] || 0) < (used[id] || 0))) id = k;
      if (!id) { prev = ''; return v; }
      used[id] = (used[id] || 0) + 1; prev = id; const r = RDV[id], o = Object.assign({}, v, { rdv: id, note: r.note });
      if (r.sky) { o.sky = r.sky; if (r.sky !== 'night') delete o.tone; }
      if (r.weather) o.weather = Object.assign({}, v.weather, r.weather);
      if (r.laps) o.laps = v.laps * r.laps; if (r.pay) o.pay = v.pay * r.pay; if (r.wear) o.wear = v.wear * r.wear; if (r.inv) o.inv = r.inv;          // tours arrondis dans lapsOf
      if (id === 'classique' && RDV_LONG[c.cat]) o.pts = RDV_LONG[c.cat];
      return o;
    });
  }
  const dist = (c, v) => (c.cat === 'derby' ? T('3 min au plus') : T(c.cat === 'drift' ? '{n} tours par duel' : '{n} tours', { n: v.laps }));          // le derby se finit au dernier qui roule, pas à un nombre de tours
  const lapsOf = (c, v) => Math.max(c.cat === 'drift' ? 2 : 3, Math.round(v.laps * (RACE_LEN[c.raceLen != null ? c.raceLen : 1] || RACE_LEN[1]).k * (c.cat === 'drift' ? 0.4 : 1)));          // drift : jusqu'à quatre duels dans la même épreuve
  /* ---------- voitures ---------- */
  const modelOk = (c, m) => { if (!m.need) return true; if (m.need.k === 'div') return c.div >= m.need.n || c.hist.some((h) => h.div >= m.need.n); if (m.need.k === 'wins') return c.totals.wins >= m.need.n; return false; };
  const modelProg = (c, m) => { if (!m.need) return [1, 1]; if (m.need.k === 'div') return [modelOk(c, m) ? 1 : 0, 1]; return [Math.min(c.totals.wins, m.need.n), m.need.n]; };
  const modelPrice = (c, m) => Math.round(m.price * ecoOf(c) / 50) * 50;
  const owns = (c, id) => !c.owner ? true : (c.owned || []).includes(id);           // sous contrat, l'écurie fournit la voiture ; propriétaire, il faut l'acheter
  function selectModel(c, id) { const m = CARMODEL[id]; if (!m || !modelOk(c, m) || !owns(c, id)) return false; c.car = id; if (!c.cars[id]) c.cars[id] = { up: { engine: 0, tires: 0, body: 0, crew: 0 }, br: { engine: 0, tires: 0, body: 0, crew: 0 } }; c.up = c.cars[id].up; c.br = c.cars[id].br; return true; }
  function buyModel(c, id) { const m = CARMODEL[id], p = modelPrice(c, m); if (Pilote.on(c) || !m || !modelOk(c, m) || owns(c, id) || !Argent.canSpend(c) || c.money < p) return false; c.money -= p; c.owned = (c.owned || ['std']).concat([id]); return selectModel(c, id); }
  /* ---------- dépenses d'une course (en carrière) ---------- */
  function costs(c, x) {
    if (Patron.on(c)) return Patron.costs(c, x);          // audit 8 (lot G) : le pilote-patron paie les frais de ses deux voitures
    if (Pilote.on(c)) return { entry: 0, tyres: 0, parts: 0, repair: 0 };          // R5 : pilote sous contrat, l'écurie paie (plus de dette)
    const k = ecoOf(c) * (CFG.career.divs[c.div] || CFG.career.divs[0]).pay;
    const r = (n) => Math.round(n * k / 10) * 10;
    return { entry: r(300), tyres: r(14 * x.laps), parts: r(120 + (x.sim ? 60 : 0)), repair: r(22 * Math.min(100, x.dmg || 0)) };
  }
  /* il manque de l'argent : on revend des pièces (moitié du prix), sinon la dette attend la fin de saison */
  function cover(c) {
    const sold = [];
    while (c.money < 0) {
      const k = ['crew', 'body', 'tires', 'engine'].find((q) => c.up[q] > 0); if (!k) break;
      const lv = --c.up[k]; if (lv < 3) c.br[k] = lv === 2 ? c.br[k] : 0; const back = Math.round(upgradePrice(k, lv) * ecoOf(c) * 0.5); c.money += back; sold.push({ k, back });
    }
    if (c.money < 0) { c.debt = (c.debt || 0) - c.money; c.money = 0; }
    return sold;
  }
  /* ---------- cadenas : statistiques par catégorie, communes à toutes les carrières ---------- */
  const csOf = (meta, cat) => (meta.cs[cat] || (meta.cs[cat] = { races: 0, wins: 0, podiums: 0, natWins: 0, roadWins: 0, best: 99, titles: [0, 0, 0] }));
  function afterRace(meta, c, rank, out, track) {
    const s = csOf(meta, c.cat); s.races++;
    if (!out && rank === 1) { s.wins++; if (c.div >= 1) s.natWins++; if (track === 'road' || track === 'roval') s.roadWins++; }
    if (!out && rank && isPod(rank)) s.podiums++;
  }
  function afterSeason(meta, c, sm) { const s = csOf(meta, c.cat); s.best = Math.min(s.best, sm.rank); if (sm.rank === 1) s.titles[sm.div] = (s.titles[sm.div] || 0) + 1; }
  const sum = (meta, f) => Object.keys(meta.cs).reduce((a, k) => a + f(meta.cs[k], k), 0);
  const COND = {          /* alignées sur les filières pilote (13g) : podium dans la catégorie précédente ; les déblocages acquis restent acquis (C22) */
    freg: (m) => [Math.min(1, csOf(m, 'kart').podiums), 1],
    fesp: (m) => [Math.min(1, csOf(m, 'freg').podiums + (Save.unlocked('gp') ? 1 : 0)), 1],
    gp: (m) => [Math.min(1, csOf(m, 'fesp').podiums + csOf(m, 'indy').podiums), 1],
    fe: (m) => [Math.min(1, csOf(m, 'freg').podiums + csOf(m, 'indy').podiums), 1],
    truck: (m) => [Math.min(1, csOf(m, 'late').podiums), 1],
    stock: (m) => [Math.min(1, csOf(m, 'truck').podiums), 1],
    retro: (m) => [Math.min(1, csOf(m, 'stock').podiums + sum(m, (s) => s.natWins)), 1],
    gt: (m) => [Math.min(1, csOf(m, 'tour').podiums + sum(m, (s) => s.roadWins)), 1],
    endu: (m) => [Math.min(1, csOf(m, 'gt').podiums), 1],
    hyper: (m) => [Math.min(1, csOf(m, 'endu').podiums + csOf(m, 'gt').titles[2] + csOf(m, 'indy').titles[2]), 1],
    mod: (m) => [csOf(m, 'midget').best <= 10 || csOf(m, 'late').best <= 10 ? 1 : 0, 1],
    sprint: (m) => [Math.min(1, csOf(m, 'mod').podiums + csOf(m, 'mod').titles[0]), 1],
    smod: (m) => [Math.min(1, csOf(m, 'sprint').podiums), 1],
    legends: (m) => [Math.min(1, csOf(m, 'late').races), 1], midget: (m) => [Math.min(1, csOf(m, 'late').podiums), 1],
    rx: (m) => [csOf(m, 'mod').best <= 5 ? 1 : 0, 1], drift: (m) => [Math.min(1, csOf(m, 'gt').podiums), 1]
  };
  const progress = (meta, id) => (COND[id] ? COND[id](meta) : [1, 1]);
  /* débloque ce qui doit l'être ; renvoie les catégories nouvellement ouvertes */
  function checkUnlocks(meta) { const nu = []; for (const k of CATEGORIES) { if (Save.unlocked(k.id) || !COND[k.id]) continue; const [a, b] = progress(meta, k.id); if (a >= b && Save.unlockCat(k.id)) nu.push(k.id); } return nu; }
  return { races, baseRaces, dist, venues, lapsOf, modelOk, modelProg, modelPrice, owns, selectModel, buyModel, costs, cover, afterRace, afterSeason, progress, checkUnlocks, csOf };
})();

Object.assign(I18N.en, {
  'Nocturne': 'Night race', 'Course sous les projecteurs : la piste est froide, les pneus chauffent moins vite.': 'Racing under the lights: the track is cold and tyres warm up more slowly.',
  'Grande classique': 'Classic', 'Course bien plus longue que d\'habitude : ménage tes pneus, les primes sont plus grosses.': 'A much longer race than usual: look after your tyres, the prize money is bigger.',
  'Course éclair': 'Short race', 'Distance réduite : tout se joue dès le départ, pour les mêmes primes.': 'Reduced distance: everything is decided from the start, for the same prize money.',
  'Grille inversée': 'Inverted grid', 'Les 8 premiers des séances partent dans l\'ordre inverse : il faudra doubler.': 'The top 8 from the sessions start in reverse order: you will have to overtake.',
  'Grille inversée : les {n} premiers partent dans l\'ordre inverse.': 'Inverted grid: the top {n} start in reverse order.',
  'Pluie annoncée': 'Rain forecast', 'L\'averse est presque sûre : garde de la marge et surveille le ciel.': 'A shower is almost certain: keep some margin and watch the sky.',
  'Canicule': 'Heatwave', 'Piste brûlante : les pneus s\'usent plus vite, évite de glisser.': 'Scorching track: tyres wear faster, avoid sliding.',
  'Départ à l\'aube': 'Dawn start', 'Air frais et piste froide : les premiers tours demandent de la douceur.': 'Cool air and a cold track: the first laps need a gentle touch.',
  'GESTION': 'MANAGEMENT', 'L\'écurie s\'en occupe': 'The team handles it', 'Je décide de tout': 'I decide everything'
});

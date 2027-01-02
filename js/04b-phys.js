'use strict';
/* =====================================================================
   PHYSIQUE : les deux conduites (Facile, Réaliste), gommes, réglages de la voiture, carburant, météo (pluie, vent, température de piste)
   ===================================================================== */
/* Deux conduites (grande refonte 1.1, docs/CONDUITE.md). Avant : Arcade, Simulation, Réaliste. L'Arcade tenait 2,4 g en stock-car comme en derby
   et s'arrêtait deux fois trop court : toutes les catégories se ressemblaient. Les deux conduites partent maintenant de la fiche de la vraie catégorie.
   fiche : part de la fiche de réalité appliquée à l'adhérence, au freinage et aux reprises (05m-reel.js ; la pointe et le poids sont toujours vrais)
   marge : angle que le pneu accepte avant de lâcher (× celui de la catégorie) · casse : ce qu'il perd une fois lâché · sale : effet de l'herbe sur les pneus
   setupK : poids des réglages de la voiture · temp : température des pneus · fuel : consommation de carburant (et masse)
   wetK : effet de la piste mouillée · aqua : aquaplaning · windK : effet du vent · bank : le dévers porte la voiture */
const PHYS_MODES = [
  { name: 'Facile', desc: 'De vraies voitures, mais qui pardonnent : elles accrochent plus et préviennent longtemps avant de glisser.',
    setupK: 0.5, temp: false, fuel: false, wetK: 0.8, aqua: 0.7, windK: 0.5, wearK: 1, sim: false, real: false, bank: true, fiche: 0.65, marge: 1.2, casse: 0.5, sale: 0.45 },
  { name: 'Réaliste', desc: 'Les performances de la vraie catégorie, avec la chaleur des pneus et le poids de l\'essence. Une erreur se paie.',
    setupK: 1, temp: true, fuel: true, wetK: 1, aqua: 1, windK: 1, wearK: 1.12, sim: true, real: true, bank: true, fiche: 1, marge: 1, casse: 1, sale: 1 }
];
const Phys = Object.assign({ mode: 0 }, PHYS_MODES[0]);           // paramètres actifs (fixés par Game.applyOptions)
/* numéro d'une conduite enregistrée : 0 Facile, 1 Réaliste. Les anciens 1 (Simulation) et 2 (Réaliste) donnent Réaliste */
const physNo = (m) => (m > 0 ? 1 : 0);
function setPhysMode(m) { m = physNo(m); Object.assign(Phys, PHYS_MODES[m], { mode: m }); }

/* gommes : adhérence, usure, perte d'adhérence sur piste mouillée (wet), facteur sur piste sèche (dry), température optimale (°C), prix du train
   audit 8 (lot B) : écart d'adhérence plus net (tendres +6 %, dures −4 % ; avant +4 % et −3 %), durées de vie 1 : 1,6 : 2,3 (avant 1 : 1,4 : 1,9) ;
   chauffe propre à la gomme : tm, masse thermique (les tendres sont chaudes en un tour, les dures en deux ou trois) ; hk, chaleur produite ;
   cw / hw, largeur de la fenêtre (°C) côté froid / côté chaud : les tendres en sortent vite quand on les fait glisser. Température idéale
   (topt) : là où la gomme se tient en roulant proprement (avant : 88 / 95 / 102 °C, quand toutes montaient à 106-115 °C en Simulation) */
const COMP = [
  { id: 'soft', name: 'Tendres', letter: 'S', grip: 1.06, wear: 1.6, wet: 0.36, dry: 1, topt: 101, tm: 0.7, hk: 1.03, cw: 24, hw: 18, price: 180, col: '#ff5a5a' },
  { id: 'med', name: 'Moyennes', letter: 'M', grip: 1, wear: 1, wet: 0.36, dry: 1, topt: 101, tm: 1, hk: 1, cw: 28, hw: 24, price: 80, col: '#ffd23f' },
  { id: 'hard', name: 'Dures', letter: 'H', grip: 0.96, wear: 0.7, wet: 0.36, dry: 1, topt: 101, tm: 1.4, hk: 0.96, cw: 32, hw: 32, price: 0, col: '#f2f4f7' },
  { id: 'rain', name: 'Pluie', letter: 'W', grip: 0.95, wear: 1.2, wet: 0.03, dry: 0.86, topt: 78, tm: 0.8, hk: 1, cw: 30, hw: 24, price: 140, col: '#4db5ff', sat: 0.55, aqua: 0, seche: 0.24 },
  /* entre les slicks et la pluie : les plus rapides de 17 à 45 % d'humidité environ (Tyres.best) */
  { id: 'inter', name: 'Intermédiaires', letter: 'I', grip: 0.985, wear: 1.1, wet: 0.12, dry: 0.93, topt: 88, tm: 0.8, hk: 1, cw: 30, hw: 24, price: 140, col: '#43c96a', sat: 0.3, aqua: 0.12, seche: 0.05 }
];
/* usure d'une gomme rainurée : elle fond quand la piste est trop sèche pour elle (1 : usure normale) */
const fond = (C, wet) => (C.sat ? 1 + 1.2 * clamp((C.seche + 0.12 - wet) / 0.12, 0, 1) : 1);
/* adhérence d'une gomme seule sur une piste humide (wet), à la vitesse v ; wetK, aqua : réglages du mode de conduite ; one : gomme unique tout temps.
   sat : humidité où une gomme rainurée travaille vraiment ; seche : humidité sous laquelle elle fond (stepCar) */
function compWet(C, wet, v, wetK, aqua, one) {
  const fast = clamp((v - 50) / 25, 0, 1);
  if (C.sat) return lerp(C.dry, (1 - C.wet * wet * wetK) * (1 - C.aqua * aqua * wet * fast), smooth01(wet / C.sat));          // peu d'adhérence sur le sec, bonnes sur le mouillé
  if (wet <= 0.015) return 1;
  const w = wet * wetK * one; return (1 - C.wet * w) * (1 - aqua * 0.22 * w * fast);          // slicks sous la pluie + aquaplaning à haute vitesse
}
/* gommes selon la série : seules le Grand Prix, la Formule Espoirs, les Hypercars et les Monoplaces à l'américaine choisissent entre tendres, moyennes et dures.
   Les autres ont une gomme sèche unique (celle de référence, COMP[1]) et les pneus pluie. Avant : trois gommes partout, jusqu'aux tondeuses.
   D : la discipline (par défaut, celle de la course en cours). */
const TYRE_CHOICE = new Set(['gp', 'indy', 'fesp']);          // volet E : GT et proto n'ont plus qu'une gomme sèche (la pluie reste), l'hyper en a deux
const Tyres = {
  SLICK: Object.assign({}, COMP[1], { name: 'Slicks', letter: 'S', col: '#dfe4ea', single: true }), TAILLE: Object.assign({}, COMP[3], { name: 'Pneus taillés' }), _one: {},
  /* gomme unique : son nom suit le sport et le sol (05z-sports.js) ; « Slicks » s'affichait jusque sur les tondeuses et la terre battue */
  one(D) {
    D = D || Game.curDisc; if (!D || !D.tracks) return Tyres.SLICK;
    const def = D === Game.curDisc && Track.def ? Track.def : TRACKS[D.tracks[0]], n = def && def.surface === 'ice' ? 'Pneus cloutés' : def && def.surf ? 'Pneus terre' : Sport.of(D.id).tyre || (def && def.surface === 'dirt' ? 'Pneus terre' : '');
    return n ? Tyres._one[n] || (Tyres._one[n] = Object.assign({}, Tyres.SLICK, { name: n })) : Tyres.SLICK;
  },
  free(D) { return Tyres.n(D) > 1; },
  /* règle des deux gommes dans la course en cours : toujours en carrière ; ailleurs, à partir de 6 minutes (à 5 minutes, un arrêt coûterait toute la course) ; jamais pendant un sprint, ni en ligne (les gommes des autres joueurs ne sont pas connues) */
  two(G) { const D = G.curDisc; return !!(D && (D.twoComp || ((D.id === 'hyper' || D.id === 'indy') && RaceK.raceSec >= 1200))) && !G.netRun && (G.mode === 'career' || RaceK.raceSec >= 360) && !(G.wkRun && G.wkRun.k === 'sprint'); },          // A23 : hypercars et monoplaces ovales aussi, en course longue (20 min et plus)
  /* A23/N-A5 : une seule définition de l'obligation, lue par la règle (15n), le MFD et les prévisions : dès 5 tours, et seuls des pneus
     pluie vraiment montés dispensent (une averse brève, ou la pluie du dernier tour, ne dispense pas) */
  twoDue(G, c) { if (!Tyres.two(G) || (G.race && G.race.laps < 5)) return false; const u = c && c.compsUsed ? [...c.compsUsed] : []; return !u.some((k) => k >= 3); },
  n(D) { D = D || Game.curDisc; return D ? Epoques.comps(D.id) || (D.id === 'hyper' ? 2 : TYRE_CHOICE.has(D.id) ? 3 : 1) : 1; },          // nombre de gommes sèches (époques : 05y-epoques.js)
  DRY: new Set(['dirt', 'sprint', 'midget']), dry(D) { D = D || Game.curDisc; return !!D && (Tyres.DRY.has(D.id) || Sport.of(D.id).tyres === 'one'); },          // jamais de course sous la pluie, ou un seul pneu pour tous les temps : pas de pneus pluie à proposer
  rain: (k) => k >= 3,          // pluie ou intermédiaires
  /* intermédiaires : Grand Prix, depuis les années 2000 */
  inter(D) { D = D || Game.curDisc; if (!D || D.id !== 'gp') return false; const e = Epoques.now('gp'); return !e || e.rules.shift !== 'h'; },
  /* la gomme rainurée qu'il faut à cette humidité de la trajectoire ; null : slicks */
  best(lw, D) { return Tyres.dry(D) ? null : Tyres.inter(D) ? (lw > 0.45 ? 3 : lw > 0.17 ? 4 : null) : lw > 0.3 ? 3 : null; },
  /* choix fait sur la grille et gardé toute la course (kart, rallycross) : posé par l'écran d'avant-course (15zzzn-avant.js) */
  locked(G) { if (G.tyLock && G.curDisc && /^(kart|rx)$/.test(G.curDisc.id) && (Weather.lineWet() > 0.3 || Weather.rain > 0.2)) return false; return !!G.tyLock; },          // A31 : kart et rallycross déverrouillés si la météo bascule franchement
  fold(k, D) { if (k < 3 && D && D.id === 'hyper') return k <= 1 ? 1 : 2; return k >= 3 ? (Tyres.dry(D) ? 1 : k === 4 && !Tyres.inter(D) ? 3 : k) : k == null || Tyres.n(D) > (k | 0) && Tyres.n(D) > 1 ? k : 1; },          // la gomme permise la plus proche
  list(D) { const n = Tyres.n(D), L = n > 2 ? [0, 1, 2] : n > 1 ? (D && D.id === 'hyper' ? [1, 2] : [0, 1]) : [1];          // hyper : moyennes et dures, pas de tendres
    if (Tyres.inter(D)) L.push(4); if (!Tyres.dry(D)) L.push(3); return L; },                     // choix proposés dans les menus (index COMP)
  info(k, D) { D = D || Game.curDisc; return k === 3 && D && D.id === 'rx' ? Tyres.TAILLE : k >= 3 || Tyres.free(D) ? COMP[k] || COMP[1] : Tyres.one(D); },          // nom, lettre et couleur à afficher
  menuDisc() { return Game.mode === 'career' && Game.career ? catDisc(Game.career) : DISC[(CAT[quickCfg().cat] || CAT.stock).disc]; },          // discipline préparée dans les menus (avant le départ)
  step(k, d, D) { const L = Tyres.list(D); return L[clamp(L.indexOf(Tyres.fold(k, D)) + d, 0, L.length - 1)]; }
};
/* carburant : réservoir (L), consommation à plein gaz et pleine vitesse (L/s), masse du litre (kg), durée de remplissage (s/L), prix du litre */
const FUEL = {
  /* réservoir de chaque catégorie (litres, ordres de grandeur réels ; détail : docs/CONCEPTION.md). La Formule électrique n'en a pas :
     la valeur sert seulement au calcul du poids */
  TANK: { kart: 9, mower: 5, legends: 21, derby: 20, rx: 25, drift: 40, freg: 45, midget: 60, stock: 68, truck: 68, indy: 70, proto: 75, monster: 75, retro: 83, late: 83,
    hyper: 90, smod: 90, sprint: 95, dirt: 100, tour: 100, gt: 120, fesp: 125, gp: 145, heavy: 200 },
  price: 3
};
/* valeurs de la catégorie en cours : non énumérables, car le gardien anti-triche (15zzz-arbitre.js) relève les valeurs fixes de FUEL */
Object.defineProperties(FUEL, {
  tank: { get() { const D = typeof Game === 'undefined' ? null : Game.curDisc; return (D && this.TANK[D.id]) || 90; } },
  k: { get() { return this.tank / 90; } },          // consommation, seuils et boutons suivent la taille du réservoir : un plein dure le même temps partout
  rate: { get() { return 0.42 * this.k; } },          // L/s plein gaz à pleine vitesse
  lps: { get() { return 0.3 * this.k; } },          // consommation moyenne en course à RaceK.fuel = 1 (L/s, mesurée en simulation)
  kg: { get() { return 0.74 / this.k; } },          // poids ressenti par litre : 9 L sur un kart pèsent autant, en proportion, que 90 L sur une grande voiture
  pitSec: { get() { return 0.12 / this.k; } },          // s par litre au ravitaillement
  step: { get() { return this.tank < 30 ? 1 : 5; } },          // boutons + et − du plan d'arrêt
  txt: { value: (l) => { return l < 20 && FUEL.tank < 30 ? l.toFixed(1).replace('.', I18N.lang === 'en' ? '.' : ',') : String(Math.round(l)); } },          // « 8,4 » sur un kart, « 62 » sur une grande voiture
});
/* échelle de la course (OVALIA 5, 15zj-strategie.js) : usure des pneus et consommation suivent la durée de la course ;
   noRefuel : pas de ravitaillement (Grand Prix, formules, ovales courts…) ; mstop : un arrêt obligatoire */
const RaceK = { wear: 1, fuel: 1, stints: 1, raceSec: 0, mode: 0, noRefuel: false, mstop: false };
/* A27/N-A4 : durée minimale d'un arrêt par discipline, partagée par le service réel, le plan, le mini-jeu et les estimations :
   endurance 9 s, GT 7 s, stock-car, camions, tourisme, formule régionale et anciennes 5,5 s (avant : contournable en 2 ou 0 pneus) */
const PIT_MIN = { proto: 9, hyper: 9, gt: 7, stock: 5.5, truck: 5.5, indy: 5.5, tour: 5.5, heavy: 5.5, freg: 5.5, retro: 5.5 };
const pitMinOf = (id) => PIT_MIN[id] || 0;

/* réglages de la voiture : de −5 à +5, 0 = neutre (appui : 0 = neutre aussi). Sauvegardés par profil (course rapide / carrière). */
const SETUP_DEF = [
  { key: 'df', label: 'Appui aérodynamique', hint: 'Plus d\'appui : adhérence en virage, mais moins de vitesse de pointe' },
  { key: 'press', label: 'Pression des pneus', hint: 'Basse (−) : plus d\'adhérence, mais les pneus chauffent, s\'usent et freinent la voiture ; haute (+) : l\'inverse' },
  { key: 'camber', label: 'Carrossage', hint: 'Plus de carrossage : adhérence en virage, mais usure et chauffe en plus' },
  { key: 'bal', label: 'Équilibre', hint: 'Sous-vireur (−) : stable ; survireur (+) : vif mais la voiture décroche plus tôt' },
  { key: 'stiff', label: 'Raideur de suspension', hint: 'Raide (+) : la voiture répond plus vite au volant, mais use plus ses pneus ; souple (−) : l\'inverse' },
  { key: 'bias', label: 'Répartition des freins', hint: 'Vers l\'arrière (+) : freine plus fort, mais l\'arrière décroche au freinage ; vers l\'avant (−) : stable, mais freine moins et tourne moins' },
  { key: 'gear', label: 'Rapports de boîte', hint: 'Longs (+) : vitesse de pointe ; courts (−) : accélération' }
];
/* les mêmes réglages, avec les mots de chaque sport (docs/CONCEPTION.md, lot 2). Avant : « Raideur de suspension » sur un kart,
   « Rapports de boîte » sur une tondeuse à courroie. Les réglages qui n'existent pas sont retirés par Sport (05z-sports.js). Leur poids vient aussi de cette fiche : [français, aide, anglais, aide en anglais] */
const SETUP_SPORT = {
  kart: { stiff: ['Raideur de l\'arbre arrière', 'Raide (+) : le kart répond plus vite au volant, mais use plus ses pneus ; souple (−) : l\'inverse', 'Rear axle stiffness', 'Stiff (+): the kart responds faster to the wheel, but wears its tyres more; soft (−): the opposite'],
    gear: ['Couronne', 'Petite (+) : vitesse de pointe ; grande (−) : accélération', 'Rear sprocket', 'Small (+): top speed; large (−): acceleration'] },
  mower: { gear: ['Poulies', 'Longues (+) : vitesse de pointe ; courtes (−) : accélération', 'Pulleys', 'Tall (+): top speed; short (−): acceleration'] },
  dirt: { df: ['Écart entre roues gauches et droites', 'Plus d\'écart : la voiture tourne mieux, mais elle traîne en ligne droite', 'Tyre stagger', 'More stagger: the car turns better, but drags on the straights'] }
};
for (const k in SETUP_SPORT) for (const q in SETUP_SPORT[k]) { const x = SETUP_SPORT[k][q]; for (const i of [0, 1]) if (!I18N.en[x[i]]) I18N.en[x[i]] = x[i + 2]; }
const setupDef = (D) => { const X = SETUP_SPORT[(D && D.id) || D]; return X ? SETUP_DEF.map((d) => (X[d.key] ? Object.assign({}, d, { label: X[d.key][0], hint: X[d.key][1] }) : d)) : SETUP_DEF; };
const SETUP_FX = { df: 1, press: 1, camber: 1, bal: 1, stiff: 1, bias: 1, gear: 1 };          // poids de chaque réglage : la référence (Grand Prix) ; ceux des autres sports : 05z-sports.js
const SETUP_PRESETS = [
  { id: 'balanced', name: 'Équilibré', v: { df: 0, press: 0, camber: 0, bal: 0, stiff: 0, bias: 0, gear: 0 } },
  { id: 'speed', name: 'Vitesse de pointe', v: { df: -3, press: 1, camber: -1, bal: 0, stiff: 0, bias: 0, gear: 3 } },
  { id: 'grip', name: 'Adhérence', v: { df: 3, press: -1, camber: 2, bal: -1, stiff: 1, bias: 0, gear: -2 } },
  { id: 'wet', name: 'Pluie', v: { df: 3, press: -1, camber: 0, bal: -2, stiff: -2, bias: -1, gear: -1 } }
];
const setupDefaults = () => ({ df: 0, press: 0, camber: 0, bal: 0, stiff: 0, bias: 0, gear: 0, comp: 1, fuel: 10 });     // comp : gommes de départ · fuel : carburant au départ en dixièmes de réservoir

/* température des pneus (simulation) : le grip est maximal dans la fenêtre optimale de la gomme (lot B : fenêtre propre à la gomme ; avant 28 °C des deux côtés pour toutes) */
function tireTempGrip(car) {
  const C = COMP[car.comp | 0] || COMP[1], one = (t) => { const d = t - C.topt, x = d / (d < 0 ? C.cw : C.hw); return 1 - 0.075 * Math.min(x * x, 2.2); };
  if (car.ttF == null || car.ttR == null) return one(car.tt);
  /* A33 : température par essieu. L'avant porte la direction et le freinage, l'arrière la motricité :
     un essieu froid ou brûlant déséquilibre la voiture au lieu d'être moyenné en silence. */
  return (0.55 * one(car.ttF) + 0.45 * one(car.ttR)) * (1 - 0.0012 * Math.min(25, Math.abs(car.ttF - car.ttR)));
}
/* usure → adhérence (audit 8, lot B) : la gomme reste bonne longtemps (−4 % à 70 % d'usure), puis chute d'un coup, la falaise (−16 % de plus
   entre 70 et 100 % : à 100 %, la même adhérence qu'avant). Avant : 1 − 0,22 × usure^1,2, une pente régulière sans falaise (seul le mode Réaliste en ajoutait une, 15zr-physique2.js) */
function tireWearGrip(w) { const K = CFG.tire; return 1 - K.gripLoss * w - K.cliffLoss * smooth01((w - K.cliff) / (1 - K.cliff)); }

/* météo de la course en cours : pluie (intensité, humidité de la piste), vent, températures */
const Weather = {
  rain: 0, wet: 0, dry: 0, nuage: 0, dit: false, vu: false, verre: 0, windX: 0, windZ: 0, windSpd: 0, tAir: 26, tTrack: 34, sun: 8,
  plan: { rainAt: -1, rainEnd: -1, peak: 0, forecast: 0, windMax: 3, tBase: 28 },
  head(car) { return -(this.windX * Math.sin(car.th) + this.windZ * Math.cos(car.th)); },        // composante de vent de face (m/s) : > 0 = vent de face
  /* piste qui sèche : wet, l'eau hors trajectoire (elle s'évapore lentement) ; dry, la part déjà séchée du meilleur passage, là où roulent les
     voitures (carte tenue par TrackState, 15zn-matieres.js). lineWet : humidité de ce passage, celle qui décide des gommes et du DRS.
     verre : pluie qui tape sur le toit de la Grande Serre, sans jamais mouiller la piste (05sd-serre-hangar.js) */
  lineWet() { return this.wet * (1 - this.dry); },
  /* vitesse d'évaporation (part par seconde) : environ 3 min au soleil avec du vent, près de 6 min la nuit au frais */
  dryRate() { return clamp(0.75 + 0.03 * this.sun + 0.04 * this.windSpd + 0.015 * (this.tAir - 18), 0.55, 1.7) / 260; },
  /* tire la météo d'une course : profile = { rainP, windMax, temp } ; opt = 0 sec · 1 variable · 2 pluie · 3 éclaircie (départ mouillé, la pluie cesse) ; sky : 'night' refroidit, 'hot' chauffe */
  make(profile, opt, rng, sky, dur) {          // dur : durée prévue de la course (s), pour qu'une averse « variable » tombe vraiment pendant la course
    const pr = Object.assign({ rainP: 0.3, windMax: 5, temp: Track.def && Track.def.temp != null ? Track.def.temp : Track.def && Track.def.surface === 'ice' ? -5 : 27 }, profile || {}), P = this.plan;
    P.windMax = pr.windMax; P.tBase = pr.temp + (sky === 'night' ? -9 : sky === 'hot' ? 5 : sky === 'grey' ? -3 : sky === 'dusk' ? -3 : 0) + (opt >= 2 ? -4 : 0) + Math.round((rng() - 0.5) * 4);
    this.sun = sky === 'night' ? -1 : sky === 'hot' ? 12 : sky === 'grey' ? 2 : sky === 'dusk' ? 3 : opt >= 2 ? 1 : 8;          // le soleil chauffe la piste : pas la nuit, peu sous les nuages ou la pluie
    const ang = rng() * TAU, spd = rng() * pr.windMax;
    this.windSpd = spd; this.windX = Math.cos(ang) * spd; this.windZ = Math.sin(ang) * spd;
    const wantRain = opt >= 2 || (opt === 1 && rng() < pr.rainP);
    P.peak = 0.55 + 0.45 * rng(); P.rainAt = -1; P.rainEnd = -1;
    if (wantRain) {
      if (opt === 2) { P.rainAt = 0; P.rainEnd = 1e6; }
      else if (opt === 3) { P.rainAt = 0; P.rainEnd = 5 + 25 * rng(); }
      else { const a = rng(), b = rng(); const d = dur > 0 ? dur : 300, u = (a - 0.25) / 0.75; P.rainAt = a < 0.25 ? 0 : Math.max(25, d * (0.2 + 0.4 * u)); P.rainEnd = P.rainAt + (a < 0.25 ? 20 + 60 * b : clamp(d * (0.2 + 0.3 * b), 60, 900)); }          // variable : une fois sur quatre, l'averse finit au départ et la piste sèche pendant la course
    }          // « Pluie » : il pleut dès le départ (avant : 4 à 29 s de sec)
    P.forecast = opt === 0 ? 0 : opt >= 2 ? 1 : pr.rainP;           // probabilité annoncée
    /* A34 : la prévision n'est plus le plan exact. Elle est tirée à côté : averse décalée, plus ou moins forte,
       parfois annoncée à tort (météo variable), mais jamais oubliée : une averse est toujours annoncée (refonte 1.3).
       L'avant-course et la radio lisent P.fc, la piste reçoit P. base : si un banc ou un mode réécrit le plan, la prévision redevient le plan. */
    { const sh = () => (rng() + rng() - 1) * (dur > 0 ? Math.min(75, dur * 0.12) : 75), pk = clamp(P.peak + (rng() - 0.5) * 0.3, 0.35, 1);
      let fc = { rainAt: P.rainAt, rainEnd: P.rainEnd, peak: P.peak };
      if (opt === 1) {
        if (P.rainAt < 0 && rng() < 0.15) { const d = dur > 0 ? dur : 300, a = d * (0.2 + 0.4 * rng()); fc = { rainAt: a, rainEnd: a + d * (0.2 + 0.3 * rng()), peak: pk }; }          // fausse alerte
        else if (P.rainAt >= 0) { const a = Math.max(0, P.rainAt + sh()); fc = { rainAt: a, rainEnd: Math.max(a + 30, P.rainEnd + sh()), peak: pk }; }
      } else if (opt === 3) fc.rainEnd = Math.max(5, P.rainEnd * (0.6 + 0.9 * rng()));          // éclaircie : l'heure de fin est incertaine
      P.fc = Object.assign(fc, { prob: P.forecast, base: [P.rainAt, P.rainEnd, P.peak] });
    }
    this.reset(); return P;
  },
  /* le plan annoncé (avant-course, radio, ingénieur) ; le plan réel si la prévision ne correspond plus, ou dès que l'averse est annoncée ou tombée : on la voit */
  fc() { const P = this.plan, f = P.fc; return !this.vu && f && f.base && f.base[0] === P.rainAt && f.base[1] === P.rainEnd && f.base[2] === P.peak ? f : P; },
  reset() { this.dit = this.vu = false; this.nuage = 0; this.rain = 0; this.wet = 0; this.dry = Salles.part(); this.tAir = this.plan.tBase; if (this.plan.rainAt === 0) { this.rain = this.plan.peak; this.wet = Math.min(1, this.plan.peak * 1.15); } else if (this.plan.rainAt >= 0 && this.plan.rainAt < 8) { this.rain = 0.2; this.wet = 0.25; } this.tTrack = this.trackT(this.plan.tBase); },          // piste déjà mouillée sous la pluie
  update(dt, t) {                                                   // t : temps de course écoulé (s)
    const P = this.plan;
    const target = P.rainAt >= 0 && t >= P.rainAt && t < P.rainEnd ? P.peak : 0;
    if (target) this.vu = true;
    this.rain += clamp(target - this.rain, -dt / 25, dt / 18);       // la pluie monte en ~18 s et retombe en ~25 s
    /* les nuages arrivent une minute avant les gouttes : le ciel se couvre, on voit venir la pluie */
    const nu = P.rainAt > t && P.rainAt - t < 60 ? 0.45 * (1 - (P.rainAt - t) / 60) : 0; this.nuage += clamp(nu - this.nuage, -dt / 30, dt / 20);
    /* l'eau monte vite sous l'averse et s'évapore lentement ensuite (avant : toute la piste séchait d'un bloc en 2 min, et perdait déjà la
       moitié de son eau pendant que la pluie faiblissait) */
    const full = this.rain > 0.08 ? Math.min(1, this.rain * 1.15) : 0;
    this.wet += full > this.wet ? (full - this.wet) * Math.min(1, dt / 16) : -dt * this.dryRate() * (1 - Math.min(1, this.rain * 3));
    this.wet = clamp(this.wet, 0, 1);
    const tt = this.trackT(this.tAir); this.tTrack += (tt - this.tTrack) * Math.min(1, dt / 70);
  },
  gris() { return Math.max(this.rain, this.nuage); },          // ce que le ciel montre : la pluie, ou les nuages qui l'annoncent
  /* annonce d'une averse en course, un peu plus d'un tour avant les premières gouttes, pour avoir le temps de choisir ses pneus. Rend 0, ou le nombre de tours (1 : moins de deux) */
  annonce(t, lap) {
    const P = this.plan, d = P.rainAt - t; if (this.dit || !(P.rainAt > 0) || P.rainEnd <= P.rainAt || d <= 0 || d > clamp(1.5 * lap, 30, 110)) return 0;
    this.dit = this.vu = true; return Math.max(1, Math.round(d / lap));
  },
  /* piste : l'air + la chaleur du soleil ; mouillée, elle perd la chaleur du soleil et reste un peu sous l'air (avant : jusqu'à 16 °C sous l'air, -3 °C sous la pluie) */
  trackT(air) { return air + this.sun * (1 - 0.8 * this.wet) - 3 * this.wet; },
  describe() {                                                      // résumé de la météo actuelle
    return { rain: this.rain, wet: this.wet, wind: this.windSpd, tTrack: Math.round(this.tTrack), tAir: Math.round(this.tAir) };
  }
};

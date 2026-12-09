'use strict';
/* =====================================================================
   15zza. HISTOIRE · LA VOIE ENDURANCE (plan 2027, lot 11 ; plan 02-histoire.md §7.3) : DONNÉES, lues par le moteur
   15zq-histoire.js. Elle part de la voie Vitesse : à la fin de la Formule régionale (B1), Claire apporte une offre à part,
   Arbelot Endurance, en GT. La prendre ouvre la voie (st.path = 'E') ; sinon la voie Vitesse continue (B2a).
   Chapitres C1 (GT, deux saisons : C1 et C1b), C2 (Prototypes, avec des GT sur la piste et la première course de nuit),
   C3 (Hypercars, trois classes), puis la course finale : les 24 Heures des Peupliers, 30 minutes de course au plus,
   cycle jour-nuit accéléré (24 heures représentées), deux relais.
   Le format (relais avec un coéquipier conduit par l'IA, temps de conduite, classes, horloge) est dans 15zz-endurance.js :
   chaque manche de la voie a un réglage `endu` (relais, heure de départ, heures représentées, classes).
   Mêmes règles d'écriture que les autres voies : HT('français', 'english'), tutoiement, phrases courtes, aucun accord de
   genre pour le pilote, aucune marque, série, circuit ou pilote réels (contrôle : tools/harness/story.js).
   ===================================================================== */

/* ---------- personnages de la voie ---------- */
Object.assign(HIST_WHO, {
  berenice: { n: 'Bérénice Arbelot', r: HT('Directrice d\'Arbelot Endurance', 'Team principal, Arbelot Endurance'), f: { skin: '#e9c7a8', hair: '#cfcfcf', hs: 'bob', top: '#1f4d3a', acc: 'glasses', age: 1 } },
  noa: { n: 'Noa Lemaire', r: HT('Coéquipier d\'endurance', 'Endurance co-driver'), f: { skin: '#c48a64', hair: '#2b1a10', hs: 'swept', top: '#1f4d3a', acc: '' } },
  halden: { n: 'Viktor Halden', r: HT('Pilote de Stellaire Racing', 'Stellaire Racing driver'), f: { skin: '#f2d6c0', hair: '#d6b25a', hs: 'short', top: '#5a1f2b', acc: '' } }
});
Object.assign(HIST_REL, { berenice: [-3, 3], noa: [-3, 3], halden: [-3, 3] });

/* ---------- décor : les stands d'endurance, de nuit (silhouettes, comme 15zt et 15zv) ---------- */
Object.assign(HIST_AT, { stands: ['#050914', '#3a3352'] });
Object.assign(HIST_DECOR2, {
  stands: '<path d="M0 640V380h1600v260z"/><path d="M60 640V470h200v170zM300 640V470h200v170zM540 640V470h200v170zM860 640V470h200v170zM1100 640V470h200v170zM1340 640V470h200v170z" opacity=".55"/><path d="M0 380h1600v-26H0z"/><path d="M780 354V140h40v214z"/><circle cx="800" cy="120" r="46"/><path d="M800 120V92M800 120h20" stroke="rgba(255,255,255,.55)" stroke-width="5"/><path d="M160 354V90h12v264zM1428 354V90h12v264z"/><path d="M120 90h92v26h-92zM1388 90h92v26h-92z"/><path d="M0 900V700h1600v200z"/><path d="M0 672h1600v18H0z"/>'
});
Object.assign(HIST_PLACES, { stands: HT('Les stands, de nuit', 'The pits, at night') });

/* ---------- manches : réglage d'endurance de chaque lieu (15zz : st, start, hours, classes, mk) ---------- */
const ENDU_ME = ['me', 'mate', 'me'];
const E3 = [{ disc: 'proto', share: 0.3 }, { disc: 'gt', share: 0.35 }];          // hypercars : prototypes et GT derrière
Object.assign(HIST_VEN, {
  /* GT */
  n_vallon: { track: 'vallon', at: 'paddock', name: HT('Vallon', 'Vallon'), sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 20 }, endu: { st: ENDU_ME, mk: 0.84 }, note: HT('Trois relais · Noa prend le volant au milieu', 'Three stints · Noa drives the middle one') },
  n_ring: { track: 'ring', at: 'paddock', name: HT('Boucle Sauvage', 'Boucle Sauvage'), sky: 'day', weather: { rainP: 0.25, windMax: 5, temp: 18 }, endu: { st: ENDU_ME, mk: 0.84 }, note: HT('Bosses et sauts · la voiture doit durer trois relais', 'Bumps and jumps · the car has to last three stints') },
  n_corniche: { track: 'corniche', at: 'port', name: HT('Corniche', 'Corniche'), sky: 'day', weather: { rainP: 0.1, windMax: 6, temp: 24 }, endu: { st: ENDU_ME, mk: 0.85 }, note: HT('Au bord de la mer · le vent change entre deux relais', 'By the sea · the wind shifts between stints') },
  n_mont: { track: 'mont', at: 'paddock', name: HT('Mont-Belvédère', 'Mont-Belvédère'), sky: 'day', weather: { rainP: 0.35, windMax: 6, temp: 15 }, endu: { st: ENDU_ME, mk: 0.85 }, note: HT('Le plus long tour · la pluie peut tomber pendant un relais', 'The longest lap · rain can fall during a stint') },
  n_desert: { track: 'desert', at: 'paddock', name: HT('Mirage', 'Mirage'), sky: 'golden', weather: { rainP: 0.02, windMax: 6, temp: 33 }, endu: { st: ENDU_ME, start: 17, hours: 3, mk: 0.85 }, note: HT('Départ à 17 h, arrivée au crépuscule · trois heures en accéléré', 'Start at 5 pm, finish at dusk · three hours, sped up') },
  f_gt1: { track: 'ring', at: 'stands', fin: 1, name: HT('Finale GT · Boucle Sauvage', 'GT final · Boucle Sauvage'), sky: 'golden', weather: { rainP: 0.15, windMax: 5, temp: 19 }, endu: { st: ENDU_ME, start: 17, hours: 4, mk: 0.86 }, note: HT('Finale de 17 h à 21 h · la nuit tombe au dernier relais · points ×1,5', 'Final from 5 pm to 9 pm · night falls in the last stint · points ×1.5') },
  n_corniche2: { track: 'corniche', at: 'port', name: HT('Corniche', 'Corniche'), sky: 'golden', weather: { rainP: 0.1, windMax: 6, temp: 23 }, endu: { st: ENDU_ME, start: 18, hours: 3, mk: 0.86 }, note: HT('Le soleil se couche sur la mer pendant ton dernier relais', 'The sun sets over the sea during your last stint') },
  n_vallonw: { track: 'vallon', at: 'paddock', name: HT('Vallon sous la pluie', 'Vallon in the rain'), sky: 'day', weather: { rainP: 0.85, windMax: 5, temp: 13 }, endu: { st: ENDU_ME, mk: 0.86 }, note: HT('Pluie annoncée · un relais peut se jouer aux pneus', 'Rain forecast · a stint can come down to tyres') },
  f_gt2: { track: 'mont', at: 'stands', fin: 1, name: HT('Finale GT · Mont-Belvédère', 'GT final · Mont-Belvédère'), sky: 'day', weather: { rainP: 0.3, windMax: 6, temp: 14 }, endu: { st: ENDU_ME, start: 15, hours: 6, mk: 0.87 }, note: HT('Six heures en accéléré, de 15 h à 21 h · points ×1,5', 'Six hours sped up, 3 pm to 9 pm · points ×1.5') },
  /* Prototypes (avec des GT sur la piste : plateau à deux classes, 15n) */
  p_ring: { track: 'ring', at: 'paddock', name: HT('Boucle Sauvage', 'Boucle Sauvage'), sky: 'day', weather: { rainP: 0.25, windMax: 5, temp: 18 }, endu: { st: ENDU_ME, mk: 0.87 }, note: HT('Deux classes · les GT sont plus lentes, double-les proprement', 'Two classes · the GTs are slower, lap them cleanly') },
  p_sarthe: { track: 'sarthe', at: 'stands', name: HT('Circuit des Peupliers', 'Circuit des Peupliers'), sky: 'day', weather: { rainP: 0.2, windMax: 5, temp: 21 }, endu: { st: ENDU_ME, start: 12, hours: 4, mk: 0.87 }, note: HT('La grande ligne droite · quatre heures en accéléré', 'The long straight · four hours, sped up') },
  p_desert: { track: 'desert', at: 'paddock', name: HT('Mirage', 'Mirage'), sky: 'day', weather: { rainP: 0.02, windMax: 6, temp: 35 }, endu: { st: ENDU_ME, start: 13, hours: 4, mk: 0.87 }, note: HT('La chaleur de l\'après-midi · les pneus souffrent au deuxième relais', 'Afternoon heat · the tyres suffer in the second stint') },
  p_night: { track: 'ring', at: 'stands', name: HT('Boucle Sauvage · de nuit', 'Boucle Sauvage · at night'), sky: 'dusk', weather: { rainP: 0.15, windMax: 4, temp: 14 }, endu: { st: ENDU_ME, start: 20, hours: 4, mk: 0.88 }, note: HT('Départ à 20 h, quatre heures en accéléré · la nuit entière sous les projecteurs', 'Start at 8 pm, four hours sped up · the whole night under the floodlights') },
  p_foret: { track: 'foret', at: 'paddock', name: HT('Forêt des Brumes', 'Forêt des Brumes'), sky: 'dawn', weather: { rainP: 0.3, windMax: 3, temp: 11 }, endu: { st: ENDU_ME, start: 5, hours: 4, mk: 0.88 }, note: HT('Départ avant l\'aube, dans la brume · le jour se lève pendant la course', 'Start before dawn, in the mist · day breaks during the race') },
  f_proto: { track: 'sarthe', at: 'stands', fin: 1, name: HT('Finale Prototypes · les 6 Heures des Peupliers', 'Prototype final · the Peupliers 6 Hours'), sky: 'day', weather: { rainP: 0.2, windMax: 5, temp: 20 }, endu: { st: ENDU_ME, start: 16, hours: 6, mk: 0.88 }, note: HT('De 16 h à 22 h · finale de nuit · points ×1,5', 'From 4 pm to 10 pm · a night finish · points ×1.5') },
  /* Hypercars (trois classes) */
  h_ring: { track: 'ring', at: 'paddock', name: HT('Boucle Sauvage', 'Boucle Sauvage'), sky: 'day', weather: { rainP: 0.25, windMax: 5, temp: 18 }, endu: { st: ENDU_ME, classes: E3, mk: 0.89 }, note: HT('Trois classes sur la piste · le trafic ne s\'arrête jamais', 'Three classes on track · the traffic never stops') },
  h_desert: { track: 'desert', at: 'paddock', name: HT('Mirage', 'Mirage'), sky: 'golden', weather: { rainP: 0.02, windMax: 6, temp: 32 }, endu: { st: ENDU_ME, start: 17, hours: 4, classes: E3, mk: 0.89 }, note: HT('De 17 h à 21 h · le soleil dans les yeux, puis la nuit', 'From 5 pm to 9 pm · sun in your eyes, then night') },
  h_foret: { track: 'foret', at: 'paddock', name: HT('Forêt des Brumes', 'Forêt des Brumes'), sky: 'day', weather: { rainP: 0.35, windMax: 3, temp: 12 }, endu: { st: ENDU_ME, classes: E3, mk: 0.89 }, note: HT('Étroite et humide · doubler une GT ici demande du temps', 'Narrow and damp · passing a GT here takes time') },
  h_mont: { track: 'mont', at: 'paddock', name: HT('Mont-Belvédère', 'Mont-Belvédère'), sky: 'day', weather: { rainP: 0.3, windMax: 6, temp: 15 }, endu: { st: ENDU_ME, start: 14, hours: 4, classes: E3, mk: 0.9 }, note: HT('Le plus long tour · la météo change en route', 'The longest lap · the weather changes on the way') },
  f_hyper: { track: 'sarthe', at: 'stands', fin: 1, name: HT('Finale Hypercars · Circuit des Peupliers', 'Hypercar final · Circuit des Peupliers'), sky: 'day', weather: { rainP: 0.2, windMax: 5, temp: 20 }, endu: { st: ENDU_ME, start: 14, hours: 8, classes: E3, mk: 0.9 }, note: HT('Huit heures en accéléré · points ×1,5 · la répétition des 24 Heures', 'Eight hours sped up · points ×1.5 · the dress rehearsal for the 24 Hours') }
});

/* ---------- écuries de la voie ---------- */
Object.assign(HIST_TEAMS, {
  arbelot: { n: HT('Arbelot Endurance', 'Arbelot Endurance'), car: 'std', money: 1.05, rep: 0 },
  stellaire: { n: HT('Stellaire Racing', 'Stellaire Racing'), car: 'sprint', money: 1.2, rep: 35 },
  boreal: { n: HT('Boréal Hypersport', 'Boréal Hypersport'), car: 'muscle', money: 1.4, rep: 60 }
});
Object.assign(HIST_OFFERS, { c1b: { teams: ['_stay', 'stellaire'], renew: 0 }, c2: { teams: ['_stay', 'stellaire', 'boreal'], renew: 0 }, c3: { teams: ['_stay', 'boreal'], renew: 0 } });

/* ---------- radio de la voie (Sam, venu avec toi chez Arbelot) ---------- */
HIST_RADIO_PATH.E = {
  go: [HT('Ton relais d\'abord. Je t\'appelle au stand quand c\'est l\'heure. Deux tours de retard, et c\'est une pénalité.', 'Your stint first. I\'ll call you in when it\'s time. Two laps late, and it\'s a penalty.'), HT('Pense à Noa : rends-lui une voiture entière. Les vibreurs, avec modération.', 'Think of Noa: hand over a whole car. Kerbs, in moderation.'), HT('Les plus lents ont leur ligne. Tu les doubles où ils te laissent la place, pas ailleurs.', 'The slower cars have their line. Pass them where they leave room, nowhere else.')],
  lastLap: [HT('Dernier tour. Ramène la voiture. Noa et l\'équipe t\'attendent sur le muret.', 'Last lap. Bring the car home. Noa and the team are waiting on the pit wall.'), HT('Dernier tour. Pas d\'héroïsme : une course d\'endurance se finit d\'abord.', 'Last lap. No heroics: an endurance race gets finished first.')]
};

/* ---------- saisons de la voie (path 'E') ---------- */
Object.assign(HIST_SEASONS, {
  c1: { path: 'E', t: HT('GT · première saison', 'GT · first season'), age: 17, cat: 'gt', field: 18, skill: 55, sec: 600, qualy: 1, money: 4500, lv: 1,
    cal: ['n_vallon', 'n_ring', 'n_corniche', 'n_mont', 'n_desert', 'f_gt1'],
    rival: { w: 'halden', rk: 'halden', sk: 0.88, aggr: 0.55, trait: 'agg' }, rels: ['berenice', 'noa', 'team'], ach: 'h_gtt',
    bonus: [{ f: 'tip_hand', grip: 0.005, tag: HT('passage de relais propre : +0,5 % d\'adhérence', 'clean handovers: +0.5% grip') }],
    goals: [[[['rank', 6]]], [[['rank', 4]]], [[['rank', 3], ['pods', 2]]]], next: 'c1b' },
  c1b: { path: 'E', t: HT('GT · deuxième saison', 'GT · second season'), age: 18, cat: 'gt', field: 20, skill: 59, sec: 630, qualy: 1, money: 5500, lv: 2,
    cal: ['n_ring', 'n_corniche2', 'n_vallonw', 'n_desert', 'n_mont', 'n_vallon', 'f_gt2'],
    rival: { w: 'halden', rk: 'halden', sk: 0.9, aggr: 0.55, trait: 'agg' }, rels: ['berenice', 'noa', 'team'], ach: 'h_gtt',
    bonus: [{ f: 'form_c1b', accel: 0.005, tag: HT('nuits au simulateur : +0,5 % d\'accélération', 'nights on the simulator: +0.5% acceleration') }],
    spon: [{ f: 'sp_horloge', pay: 300, n: HT('Horlogerie Pelletier', 'Pelletier Watchmakers') }],
    goals: [[[['rank', 5]]], [[['rank', 3]]], [[['rank', 2], ['wins', 1]]]], next: 'c2' },
  c2: { path: 'E', t: HT('Prototypes', 'Prototypes'), age: 19, cat: 'endu', field: 22, skill: 64, sec: 690, qualy: 1, money: 8000, lv: 2, ach: 'h_proto',
    cal: ['p_ring', 'p_sarthe', 'p_desert', 'p_night', 'p_foret', 'f_proto'],
    rival: { w: 'halden', rk: 'halden', sk: 0.92, aggr: 0.5, trait: 'agg' }, rels: ['berenice', 'noa', 'team'],
    goals: [[[['rank', 6]]], [[['rank', 4]]], [[['rank', 2], ['wins', 1]]]], next: 'c3' },
  c3: { path: 'E', t: HT('Hypercars', 'Hypercars'), age: 21, cat: 'hyper', field: 22, skill: 70, sec: 750, qualy: 1, money: 12000, lv: 3, ach: 'h_hyper',
    cal: ['h_ring', 'h_desert', 'h_foret', 'h_mont', 'f_hyper'],
    rival: { w: 'halden', rk: 'halden', sk: 0.94, aggr: 0.5, trait: 'agg' }, rels: ['berenice', 'noa', 'team'],
    goals: [[[['rank', 6]]], [[['rank', 4]]], [[['rank', 2], ['wins', 1]]]], next: 'efin' }
});
HIST_ORDER.push('c1', 'c1b', 'c2', 'c3', 'efin', 'ewait');
HIST_PATH_ACH.E = 'h_endu';
Object.assign(HIST_STAGES, {
  c1: HIST_SEASONS.c1.t, c1b: HIST_SEASONS.c1b.t, c2: HIST_SEASONS.c2.t, c3: HIST_SEASONS.c3.t,
  efin: HT('Les 24 Heures des Peupliers', 'The Peupliers 24 Hours'), ewait: HT('Voie Endurance terminée', 'Endurance path complete')
});

/* ---------- la course finale de la voie : les 24 Heures des Peupliers, en accéléré (30 minutes de course au plus) ----------
   22 voitures en trois classes ; tu pars en hypercar avec Noa (deux relais : toi, Noa, toi). Viktor Halden et Téo,
   invité par une autre écurie, sont dans ta classe. Le ciel suit l'heure de la course, de 15 h au lendemain 15 h. */
HIST_FINAL.E = { k: 6, pre: 'efin_a', post: 'efin_b', fin: 'efin', end: 'ewait', title: HT('TON HISTOIRE · LA VOIE ENDURANCE', 'YOUR STORY · THE ENDURANCE PATH'), rels: ['berenice', 'noa'] };
HIST_PRO[6] = {
  kind: 'final', t: HT('Les 24 Heures des Peupliers · en accéléré', 'The Peupliers 24 Hours · sped up'), track: 'sarthe', sec: 1700, field: 22, sky: 'day', skill: 80, disc: 'hyper',
  endu: { st: ['me', 'mate', 'me'], start: 15, hours: 24, classes: E3, mate: 'Noa Lemaire', mk: 0.91 },
  radio: [
    { lap: 1, w: 'sam', t: HT('Quinze heures. Vingt-quatre heures devant nous, en accéléré. Le premier relais est à toi.', 'Three pm. Twenty-four hours ahead of us, sped up. The first stint is yours.') },
    { lap: 3, w: 'berenice', t: HT('Les GT sont lentes dans les virages rapides. Attends la ligne droite pour les doubler.', 'The GTs are slow in the fast corners. Wait for the straight to pass them.') },
    { lap: 9, w: 'sam', t: HT('Noa roule bien. La nuit est là. Garde tes yeux au repos pour ton relais.', 'Noa is driving well. Night is here. Rest your eyes for your stint.') },
    { last: 1, w: 'berenice', t: HT('Dernier tour. Le soleil s\'est couché, puis levé, pendant ta course. Ramène-la.', 'Last lap. The sun has set and risen during your race. Bring her home.') }
  ],
  setup(Gm, st, p) {
    const teo = Gm.cars[HIST_TEO], hal = Gm.cars[2], rest = Gm.cars.filter((c) => c !== p && c !== teo && c !== hal && !c.absent);
    for (const c of rest) if (c.ai) c.ai.skill = 0.72 + 0.22 * Career.skillOf(13, c.id);
    if (hal && hal.ai) { hal.name = 'Viktor Halden'; hal.tag = 'HAL'; hal.ai.skill = 0.95; hal.ai.aggr = clamp(0.5 - 0.05 * (st.rel.halden || 0), 0.1, 0.85); }
    if (teo && teo.ai) { teo.name = 'Téo Brandt'; teo.tag = 'BRA'; teo.ai.skill = 0.95; teo.ai.aggr = clamp(0.4 + 0.04 * st.rel.riv - 0.04 * st.rel.teo, 0.1, 0.8); }
    const first = st.flags.t_c3 ? [p, hal, teo] : [hal, p, teo];          // le titre Hypercars donne la pole
    Rules.regrid(Gm, first.concat(rest).filter(Boolean)); Gm.updateRanking();
  },
  result(st, r) {
    st.flags.f_done = 1;
    if (!r.out) Hist.award('h_clock');
    if (!r.out && r.rank === 1) { st.flags.f_win = 1; st.wins++; st.rep = clamp(st.rep + 5, 0, 100); Hist.award('h_24'); }
    if (r.teo) { st.flags.f_teo = 1; st.rel.teo = clamp(st.rel.teo + 1, -3, 3); }
  }
};

/* ---------- l'offre de la fin de B1 : Arbelot Endurance (Claire), qui ouvre la voie ---------- */
const EOFF = {
  intro: HT('Et une offre qui ne ressemble pas aux autres. Arbelot Endurance, en GT. Deux pilotes par voiture, des courses qui durent jusqu\'à la nuit. Ce n\'est pas la route du Grand Prix. C\'est une autre route.', 'And one offer that doesn\'t look like the others. Arbelot Endurance, in GT. Two drivers per car, races that run into the night. It\'s not the road to Grand Prix. It\'s a different road.'),
  ask: HT('Arbelot Endurance · GT, deux pilotes par voiture', 'Arbelot Endurance · GT, two drivers per car'),
  ok: HT('Bérénice Arbelot t\'attend lundi. Elle a dit : « À l\'heure, ou pas du tout. » Je crois que c\'est sa façon de dire bienvenue.', 'Bérénice Arbelot expects you on Monday. She said: "On time, or not at all." I think that\'s her way of saying welcome.'),
  keep: HT('Je garde la monoplace.', 'I\'ll stay in single-seaters.'),
  keepOk: HT('C\'est noté. La monoplace, donc. On continue.', 'Noted. Single-seaters, then. We carry on.')
};
{
  const off = Hist.offers;
  Hist.offers = function (st, e) {
    const o = off.apply(this, arguments);
    if (!e || e.key !== 'b1' || e.outcome === 'fail' || st.path !== 'V') return o;
    const ask = { t: T(EOFF.ask), fx: { join: 'arbelot', path: 'E' }, then: [{ w: 'claire', t: T(EOFF.ok) }] };
    if (o) {          // les offres de Formule électrique, puis celle d'Arbelot
      const h = o.cards.find((c) => c.ask); if (!h) return o;
      o.cards.splice(o.cards.indexOf(h), 0, { w: 'claire', t: T(EOFF.intro) }); h.ask.push(ask); o.eoff = 1; return o;
    }
    const keep = { t: T(EOFF.keep), then: [{ w: 'claire', t: T(EOFF.keepOk) }] };          // une seule offre de monoplace (déjà signée par 15zu) : on la garde, ou on part en endurance
    return { id: '', at: 'bureau', eoff: 1, cards: [{ w: 'claire', t: T(EOFF.intro) }, { w: 'hero', ask: [keep, ask] }] };
  };
  const rn = Hist.renew;
  Hist.renew = function (st, e) {
    if (e && e.key === 'b1' && st.path === 'E' && HIST_SEASONS[e.next] && HIST_SEASONS[e.next].path === 'V') { e.next = 'c1'; return false; }          // Arbelot : la suite est en GT
    return rn.apply(this, arguments);
  };
}

/* ---------- scènes ---------- */
HIST_SCENES.push(
  /* ===== C1 · GT, première saison ===== */
  { id: 'c1_new', k: 'c1', on: 'pre', r: 1, at: 'stands', cards: [
    { t: HT('Arbelot Endurance. Un atelier au bout d\'une zone artisanale, deux GT vertes, et une horloge murale qui avance de cinq minutes.', 'Arbelot Endurance. A workshop at the end of an industrial estate, two green GTs, and a wall clock that runs five minutes fast.') },
    { w: 'berenice', t: HT('Bérénice Arbelot. L\'horloge avance exprès. Ici, on est en avance ou on n\'est pas là.', 'Bérénice Arbelot. The clock is fast on purpose. Here, you\'re early or you\'re not here.') },
    { w: 'berenice', t: HT('Ta voiture : une GT de 1 350 kilos, un V8 à l\'avant, un toit. Ici, personne ne court sans coéquipier : vous êtes deux.', 'Your car: a 1,350-kilo GT, a front V8, a roof. Here, nobody races without a co-driver: there are two of you.') },
    { w: 'noa', t: HT('Noa Lemaire. Ton coéquipier. J\'ai fait huit saisons d\'endurance. Je suis lent le samedi et rapide la nuit.', 'Noa Lemaire. Your co-driver. Eight seasons of endurance. Slow on Saturdays, fast at night.') },
    { w: 'sam', t: HT('Et moi. Inès m\'a laissé partir. Elle a dit que tu aurais besoin de quelqu\'un qui connaît ta façon de casser les freins.', 'And me. Inès let me go. She said you\'d need someone who knows how you wreck brakes.') },
    { w: 'berenice', t: HT('La règle : tu pars, Noa prend le milieu, tu finis. À la fin de ton relais, tu rentres au stand. Deux tours de retard, et c\'est une pénalité. L\'objectif : {goals}.', 'The rule: you start, Noa takes the middle, you finish. At the end of your stint, you pit. Two laps late, and it\'s a penalty. The target: {goals}.') },
    { w: 'hero', ask: [
      { t: HT('Partager la voiture, ça me va.', 'Sharing the car suits me.'), fx: { noa: 1 }, then: [{ w: 'noa', t: HT('Alors on va bien s\'entendre. Règle la position du siège pour nous deux.', 'Then we\'ll get along. Set the seat for both of us.') }] },
      { t: HT('Je préférerais faire toute la course.', 'I\'d rather drive the whole race.'), fx: { berenice: -1 }, then: [{ w: 'berenice', t: HT('Personne ne fait toute la course ici. Même pas moi, et je ne conduis pas.', 'Nobody drives the whole race here. Not even me, and I don\'t drive.') }] }
    ] }
  ] },
  { id: 'c1_relay', k: 'c1', on: 'post', r: 1, at: 'stands', cards: [
    { t: HT('Premier passage de relais. Dans le stand, Noa t\'attendait déjà, casque fermé, la main sur la portière.', 'First handover. In the pit box, Noa was already waiting, helmet on, hand on the door.') },
    { w: 'noa', t: HT('Tu m\'as rendu une voiture propre. C\'est rare, la première fois. Les pneus étaient chauds, les freins aussi.', 'You handed me a clean car. That\'s rare, the first time. Warm tyres, warm brakes too.') },
    { w: 'hero', ask: [
      { t: HT('Dis-moi comment tu veux la retrouver.', 'Tell me how you want to get her back.'), fx: { noa: 1, tip: 'hand' }, then: [{ w: 'noa', t: HT('Pas de vibreur au dernier tour. Et la ceinture déjà défaite dans la voie des stands.', 'No kerbs on the last lap. And your belts already undone in the pit lane.') }] },
      { t: HT('J\'ai juste conduit comme d\'habitude.', 'I just drove as usual.'), then: [{ w: 'noa', t: HT('Alors continue comme d\'habitude. Ça me va très bien.', 'Then keep doing it as usual. Works for me.') }] }
    ] }
  ] },
  { id: 'c1_teo', k: 'c1', on: 'post', r: 2, at: 'maison', cards: [
    { t: HT('Un message de Téo, un soir de semaine.', 'A message from Téo, one weeknight.') },
    { w: 'teo', t: HT('J\'ai vu ta course. Tu partages ta voiture avec quelqu\'un ? Toi qui ne prêtais jamais ton kart ?', 'I saw your race. You share your car with someone? You, who never lent your kart?') },
    { w: 'hero', ask: [
      { t: HT('Et j\'aime ça. Viens voir une course la nuit.', 'And I like it. Come and watch a night race.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('Peut-être. Si tu me fais entrer dans le stand.', 'Maybe. If you get me into the pit box.') }] },
      { t: HT('Toi, tu tournes en rond derrière une voiture de sécurité.', 'You go round in circles behind a safety car.'), fx: { riv: 1 }, then: [{ w: 'teo', t: HT('En rond, mais devant. On en reparle.', 'In circles, but in front. We\'ll talk again.') }] }
    ] }
  ] },
  { id: 'c1_halden', k: 'c1', on: 'pre', r: 3, at: 'paddock', cards: [
    { t: HT('Un pilote en combinaison bordeaux s\'appuie sur ta voiture comme si c\'était un comptoir.', 'A driver in a burgundy suit leans on your car as if it were a counter.') },
    { w: 'halden', t: HT('Viktor Halden, Stellaire Racing. On m\'a dit qu\'Arbelot avait recruté en monoplace. Ici, il faut savoir attendre.', 'Viktor Halden, Stellaire Racing. I heard Arbelot hired from single-seaters. Here, you need to know how to wait.') },
    { w: 'hero', ask: [
      { t: HT('Attendre quoi ? La fin de ton relais ?', 'Wait for what? The end of your stint?'), fx: { halden: -1, riv: 1 }, then: [{ w: 'halden', t: HT('Celui-là, je le noterai.', 'I\'ll remember that one.') }] },
      { t: HT('Montre-moi, alors. Je regarderai tes trajectoires.', 'Show me, then. I\'ll watch your lines.'), fx: { halden: 1 }, then: [{ w: 'halden', t: HT('Regarde bien. Je ne les montre qu\'une fois par saison.', 'Watch closely. I only show them once a season.') }] }
    ] }
  ] },
  { id: 'c1_dusk', k: 'c1', on: 'grid', r: 5, at: 'paddock', cards: [
    { t: HT('Mirage, dix-sept heures. Une horloge s\'affiche en haut de l\'écran : la course représente trois heures, en accéléré. Quand elle finira, il fera presque nuit.', 'Mirage, five pm. A clock appears at the top of the screen: the race stands for three hours, sped up. When it ends, it will be almost dark.') },
    { w: 'noa', t: HT('Pendant mon relais, tu peux regarder, ou passer à la suite. Moi, je regarde toujours. On apprend beaucoup.', 'During my stint, you can watch, or skip ahead. I always watch. You learn a lot.') }
  ] },

  /* ===== C1b · GT, deuxième saison ===== */
  { id: 'c1b_new', k: 'c1b', on: 'pre', r: 1, at: 'stands', cards: [
    { t: HT('Deuxième saison en GT. L\'horloge de l\'atelier avance maintenant de six minutes.', 'Second season in GT. The workshop clock is now six minutes fast.') },
    { if: (st) => st.team === 'stellaire' && !st.flags.met_ste, w: 'halden', fx: { flag: 'met_ste' }, t: HT('Stellaire Racing, donc. On portera le même logo, pas la même voiture. Ne te fais pas d\'idées.', 'Stellaire Racing, then. We\'ll wear the same logo, not drive the same car. Don\'t get ideas.') },
    { w: 'berenice', t: HT('Sept manches, finale au Mont-Belvédère : six heures en accéléré, de quinze heures à la nuit. L\'objectif : {goals}.', 'Seven rounds, final at Mont-Belvédère: six hours sped up, from three pm into the night. The target: {goals}.') },
    { w: 'noa', t: HT('Le simulateur est libre la nuit. Les vraies courses se gagnent la nuit, alors les entraînements aussi.', 'The simulator is free at night. Real races are won at night, so training is too.') },
    { w: 'hero', ask: [
      { t: HT('Je prends les nuits au simulateur.', 'I\'ll take the simulator nights.'), fx: { form: 1, noa: 1 }, then: [{ w: 'noa', t: HT('Je laisse le café en marche.', 'I\'ll leave the coffee on.') }] },
      { t: HT('Je dors. Une course de nuit se prépare au lit.', 'I sleep. A night race is prepared in bed.'), fx: { berenice: 1 }, then: [{ w: 'berenice', t: HT('Enfin quelqu\'un de raisonnable.', 'Finally, someone sensible.') }] }
    ] }
  ] },
  { id: 'c1b_spon', k: 'c1b', on: 'post', r: 2, at: 'bureau', cards: [
    { w: 'claire', t: HT('Un horloger de ta région veut son nom sur la portière. Trois cents euros par course. Ils trouvent que l\'endurance, c\'est leur métier : faire durer.', 'A watchmaker from your area wants its name on the door. Three hundred euros a race. They say endurance is their trade: making things last.') },
    { w: 'hero', ask: [
      { t: HT('J\'accepte. On parlera d\'heures ensemble.', 'I accept. We\'ll talk about hours together.'), fx: { spon: 'horloge', rep: 1 }, then: [{ w: 'claire', t: HT('Ils offrent une montre à toute l\'équipe. Bérénice va la régler en avance.', 'They\'re giving the whole team a watch. Bérénice will set it fast.') }] },
      { t: HT('Pas maintenant. Des résultats d\'abord.', 'Not now. Results first.'), then: [{ w: 'claire', t: HT('Ils sont patients. C\'est le principe des horlogers.', 'They\'re patient. That\'s the whole point of watchmakers.') }] }
    ] }
  ] },
  { id: 'c1b_last', k: 'c1b', on: 'grid', r: 7, at: 'stands', cards: [
    { t: HT('Finale au Mont-Belvédère. Six heures en accéléré. Le soleil se couchera pendant le relais de Noa.', 'Final at Mont-Belvédère. Six hours sped up. The sun will set during Noa\'s stint.') },
    { w: 'noa', t: HT('Je te rends la voiture à la nuit tombée. Les phares seront allumés. Ne regarde pas les lumières des stands.', 'I\'ll hand the car back at nightfall. The headlights will be on. Don\'t look at the pit lights.') }
  ] },

  /* ===== C2 · Prototypes ===== */
  { id: 'c2_new', k: 'c2', on: 'pre', r: 1, at: 'stands', cards: [
    { t: HT('Un prototype. Mille kilos, un cockpit fermé, de l\'appui partout. À côté, ta GT de l\'an dernier a l\'air d\'une voiture de location.', 'A prototype. A thousand kilos, a closed cockpit, downforce everywhere. Next to it, last year\'s GT looks like a rental car.') },
    { if: (st) => st.team === 'boreal' && !st.flags.met_bor, w: 'claire', fx: { flag: 'met_bor' }, t: HT('Boréal Hypersport. Le plus gros budget du plateau. Ils ont une cuisine dans le camion et un physiothérapeute.', 'Boréal Hypersport. The biggest budget in the field. They have a kitchen in the truck and a physio.') },
    { w: 'berenice', t: HT('Il y aura des GT sur la piste en même temps que vous. Plus lentes. Tu les doubles, elles te laissent passer. Proprement. L\'objectif : {goals}.', 'There\'ll be GTs on track at the same time. Slower ones. You pass them, they let you through. Cleanly. The target: {goals}.') },
    { w: 'noa', t: HT('Le drapeau bleu, c\'est pour elles. Pas pour toi. Toi, tu choisis où tu passes.', 'The blue flag is for them. Not for you. You choose where you pass.') }
  ] },
  { id: 'c2_night', k: 'c2', on: 'grid', r: 4, at: 'stands', cards: [
    { t: HT('Boucle Sauvage, vingt heures. Ta première course de nuit de plus d\'une heure : quatre heures, en accéléré. Les projecteurs s\'allumeront pendant ton premier relais.', 'Boucle Sauvage, eight pm. Your first night race over an hour long: four hours, sped up. The floodlights will come on during your first stint.') },
    { w: 'sam', t: HT('J\'ai réglé les phares un cran plus bas pour les bosses. Si tu vois les étoiles, c\'est que tu as sauté.', 'I set the headlights a notch lower for the bumps. If you see stars, you\'ve jumped.') },
    { w: 'hero', ask: [
      { t: HT('Je prends le relais de minuit, si Noa veut.', 'I\'ll take the midnight stint, if Noa wants.'), fx: { noa: 1 }, then: [{ w: 'noa', t: HT('Garde ta place. Minuit, c\'est mon heure.', 'Keep your slot. Midnight is my hour.') }] },
      { t: HT('Je n\'ai jamais conduit de nuit aussi longtemps.', 'I\'ve never driven at night this long.'), fx: { berenice: 1 }, then: [{ w: 'berenice', t: HT('Personne, avant sa première fois. Regarde loin. Le reste suit.', 'Nobody has, before their first time. Look far ahead. The rest follows.') }] }
    ] }
  ] },
  { id: 'c2_dawn', k: 'c2', on: 'post', r: 4, at: 'stands', cards: [
    { t: HT('Le lendemain matin, dans l\'atelier, les mécaniciens dorment sur des pneus.', 'The next morning, in the workshop, the mechanics are asleep on tyres.') },
    { w: 'berenice', t: HT('Tu as conduit de nuit sans toucher un mur. Je l\'écris au tableau. Ça arrive rarement.', 'You drove at night without touching a wall. I\'m writing it on the board. It doesn\'t happen often.') }
  ] },
  { id: 'c2_halden', k: 'c2', on: 'pre', r: 5, at: 'paddock', cards: [
    { t: HT('Forêt des Brumes, avant l\'aube. Viktor Halden boit un café appuyé contre un arbre.', 'Forêt des Brumes, before dawn. Viktor Halden drinks a coffee leaning against a tree.') },
    { w: 'halden', t: HT('On part dans la brume et on finit au soleil. La première fois, j\'ai crié dans mon casque quand le jour s\'est levé.', 'We start in the mist and finish in the sun. The first time, I shouted in my helmet when the day broke.') },
    { w: 'hero', ask: [
      { t: HT('Je te dirai si je crie aussi.', 'I\'ll tell you if I shout too.'), fx: { halden: 1 }, then: [{ w: 'halden', t: HT('Tout le monde crie. Ceux qui disent non mentent.', 'Everyone shouts. Those who say no are lying.') }] },
      { t: HT('Je crierai en te doublant.', 'I\'ll shout while passing you.'), fx: { riv: 1 }, then: [{ w: 'halden', t: HT('Il faudra me trouver, dans la brume.', 'You\'ll have to find me, in the mist.') }] }
    ] }
  ] },

  /* ===== C3 · Hypercars ===== */
  { id: 'c3_new', k: 'c3', on: 'pre', r: 1, at: 'stands', cards: [
    { t: HT('Une hypercar. Hybride, plus de six cents chevaux, cinq mètres de long. La catégorie reine de l\'endurance.', 'A hypercar. Hybrid, over six hundred horsepower, five metres long. The top class of endurance.') },
    { w: 'berenice', t: HT('Trois classes sur la piste : nous, les prototypes, les GT. Tu vas doubler toute la course. L\'objectif : {goals}. Ensuite, les 24 Heures des Peupliers.', 'Three classes on track: us, the prototypes, the GTs. You\'ll be passing all race long. The target: {goals}. Then, the Peupliers 24 Hours.') },
    { w: 'noa', t: HT('Les 24 Heures. Huit fois que je la cours. Jamais gagnée. Je dis ça pour rien.', 'The 24 Hours. Eight times I\'ve raced it. Never won. Just saying.') },
    { w: 'hero', ask: [
      { t: HT('Cette année, on la gagne ensemble.', 'This year, we win it together.'), fx: { noa: 1 }, then: [{ w: 'noa', t: HT('Ne dis pas ça trop fort. L\'horloge entend tout.', 'Don\'t say that too loud. The clock hears everything.') }] },
      { t: HT('D\'abord le championnat. Les 24 Heures après.', 'The championship first. The 24 Hours after.'), fx: { berenice: 1 }, then: [{ w: 'berenice', t: HT('Voilà. Une course après l\'autre. Même quand une course dure une journée.', 'That\'s it. One race at a time. Even when a race lasts a day.') }] }
    ] }
  ] },
  { id: 'c3_teo', k: 'c3', on: 'post', r: 3, at: 'maison', cards: [
    { t: HT('Téo appelle. Pas un message : un appel. Ça n\'arrive jamais.', 'Téo calls. Not a message: a call. That never happens.') },
    { w: 'teo', t: HT('Une écurie d\'hypercars m\'invite aux 24 Heures des Peupliers. Juste une course. Je ne sais pas conduire avec un toit.', 'A hypercar team has invited me to the Peupliers 24 Hours. One race. I don\'t know how to drive with a roof.') },
    { w: 'hero', ask: [
      { t: HT('Je te montre les stands. Et où dormir.', 'I\'ll show you the pits. And where to sleep.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('Merci. Ne le dis pas à mon père.', 'Thanks. Don\'t tell my dad.') }] },
      { t: HT('Tu vas apprendre à partager. Enfin.', 'You\'ll learn to share. Finally.'), fx: { riv: 1 }, then: [{ w: 'teo', t: HT('Partager la voiture, oui. La victoire, non.', 'Share the car, yes. The win, no.') }] }
    ] }
  ] },
  { id: 'c3_last', k: 'c3', on: 'grid', r: 5, at: 'stands', cards: [
    { t: HT('Finale au Circuit des Peupliers : huit heures en accéléré. La même piste que les 24 Heures. Les mécaniciens la surnomment la répétition générale.', 'Final at Circuit des Peupliers: eight hours sped up. The same track as the 24 Hours. The mechanics call it the dress rehearsal.') }
  ] },

  /* ===== rebond sur la voie ===== */
  { id: 'reb_e', k: '*e', on: 'pre', r: 1, again: 1, at: 'stands', if: (st) => st.att > 0, cards: [
    { w: 'berenice', t: HT('Une saison de plus dans la même catégorie. L\'objectif est plus doux : {goals}. En endurance, on ne perd pas de temps. On en gagne pour plus tard.', 'One more season in the same class. The target is gentler: {goals}. In endurance, you don\'t lose time. You bank it for later.') },
    { w: 'noa', t: HT('Même voiture, même coéquipier. C\'est déjà ça de moins à apprendre.', 'Same car, same co-driver. That\'s already less to learn.') }
  ] },

  /* ===== les 24 Heures des Peupliers et la fin de la voie ===== */
  { id: 'efin_a', k: 'efin', on: 'go', at: 'stands', cards: [
    { t: HT('Les 24 Heures des Peupliers. Vingt-deux voitures, trois classes, un jour et une nuit. En accéléré : trente minutes de course, deux relais.', 'The Peupliers 24 Hours. Twenty-two cars, three classes, a day and a night. Sped up: thirty minutes of racing, two driver changes.') },
    { w: 'berenice', t: HT('Tu pars, Noa fait la nuit, tu finis au soleil. Ne gagne pas la course au premier tour. Perds-la encore moins.', 'You start, Noa does the night, you finish in the sun. Don\'t win the race on lap one. Lose it even less.') },
    { w: 'teo', t: HT('Je suis deux places derrière toi sur la grille. Avec un toit. J\'ai déjà mal au cou.', 'I\'m two places behind you on the grid. With a roof. My neck already hurts.') },
    { w: 'halden', t: HT('Bienvenue aux 24 Heures. La première fois, on croit que c\'est long. Après, on trouve que c\'est court.', 'Welcome to the 24 Hours. The first time, you think it\'s long. Afterwards, you think it\'s short.') },
    { w: 'hero', ask: [
      { t: HT('Noa, la nuit est à toi. Le matin est à moi.', 'Noa, the night is yours. The morning is mine.'), fx: { noa: 1 }, then: [{ w: 'noa', t: HT('Marché conclu. Je te rends la voiture avant le café.', 'Deal. You\'ll have the car back before coffee.') }] },
      { t: HT('Téo, le premier qui touche un mur paie le dîner.', 'Téo, first one to touch a wall pays for dinner.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('Il y a des murs ici ? Je croyais que c\'était une forêt.', 'There are walls here? I thought it was a forest.') }] }
    ] }
  ] },
  { id: 'efin_b', k: 'efin', on: 'go', at: 'gala', cards: [
    { if: (st) => !!st.flags.f_win, t: HT('Vous gagnez les 24 Heures des Peupliers. Noa ne dit rien. Noa pleure sur le capot, et personne ne fait de blague.', 'You win the Peupliers 24 Hours. Noa says nothing. Noa cries on the bonnet, and nobody makes a joke.') },
    { if: (st) => !st.flags.f_win, t: HT('Le drapeau à damier tombe à quinze heures, le lendemain. La voiture est entière, l\'équipe aussi. Sur le muret, tout le monde applaudit.', 'The chequered flag falls at three pm, the next day. The car is in one piece, the team too. On the pit wall, everyone applauds.') },
    { if: (st) => !!st.flags.f_teo, w: 'teo', t: HT('Devant moi, avec un toit. Je retourne en monoplace. Là-bas, au moins, je vois mes roues.', 'Ahead of me, with a roof. I\'m going back to single-seaters. At least there I can see my wheels.') },
    { if: (st) => !st.flags.f_teo, w: 'teo', t: HT('J\'ai fini devant toi. Une fois. Je ne reviendrai jamais, comme ça je reste invaincu.', 'I finished ahead of you. Once. I\'ll never come back, so I stay unbeaten.') },
    { w: 'berenice', t: HT('L\'horloge de l\'atelier avance de six minutes. Je crois que je vais la laisser comme ça. Elle porte chance.', 'The workshop clock is six minutes fast. I think I\'ll leave it that way. It\'s lucky.') },
    { w: 'odile', t: HT('Tu as choisi la route la plus longue. Tu l\'as faite en entier. Ça, personne ne pourra te l\'enlever.', 'You chose the longest road. You drove all of it. Nobody can take that away from you.') },
    { t: HT('Fin de la voie Endurance.', 'End of the Endurance path.') }
  ] }
);

/* ---------- bilans de fin de saison ---------- */
Object.assign(HIST_END, {
  c1: {
    ok: [{ w: 'berenice', t: HT('{rank} au championnat GT. Objectif rempli. Noa dit que tu rends la voiture comme on rend un livre : sans corner les pages.', '{rank} in the GT championship. Target met. Noa says you hand back the car like a book: no dog-eared pages.') }],
    title: [{ t: HT('Titre GT dès la première saison. Bérénice règle l\'horloge de l\'atelier une minute de plus en avance, pour fêter ça.', 'GT title in the first season. Bérénice sets the workshop clock one more minute fast, to celebrate.') }],
    fail: [{ w: 'berenice', t: HT('Pas cette fois. Une saison de plus en GT. L\'endurance, c\'est d\'abord la patience.', 'Not this time. One more season in GT. Endurance is patience first.') }],
    forced: [{ w: 'claire', t: HT('L\'objectif n\'y est pas, mais Arbelot te garde. Bérénice dit que tu as fini toutes les courses, et que c\'est la moitié du métier.', 'The target wasn\'t met, but Arbelot keeps you. Bérénice says you finished every race, and that\'s half the job.') }]
  },
  c1b: {
    ok: [{ w: 'claire', t: HT('{rank} en GT. Une écurie de prototypes appelle. Bérénice dit qu\'elle en a un qui dort sous une bâche.', '{rank} in GT. A prototype team is calling. Bérénice says she has one sleeping under a cover.') }],
    title: [{ t: HT('Titre GT. Viktor Halden vient te serrer la main. Il dit que tu as appris à attendre. Un peu.', 'GT title. Viktor Halden comes to shake your hand. He says you\'ve learned to wait. A little.') }],
    fail: [{ w: 'noa', t: HT('On refait une saison en GT. Rien ne presse. La voiture et moi, on t\'attend.', 'We run another GT season. No rush. The car and I will wait for you.') }],
    forced: [{ w: 'claire', t: HT('Pas d\'objectif rempli, mais Arbelot sort son prototype de sous la bâche. Pour toi.', 'No target met, but Arbelot pulls the prototype out from under its cover. For you.') }]
  },
  c2: {
    ok: [{ w: 'berenice', t: HT('{rank} en Prototypes. Les hypercars, la saison prochaine. Et les 24 Heures au bout.', '{rank} in Prototypes. Hypercars next season. And the 24 Hours at the end.') }],
    title: [{ t: HT('Titre Prototypes. Sam a accroché ton gant de la course de nuit au-dessus de l\'établi.', 'Prototype title. Sam has hung your glove from the night race above the workbench.') }],
    fail: [{ w: 'berenice', t: HT('On recommence en prototype. Tu connais la nuit, maintenant. C\'est un avantage.', 'We start again in prototypes. You know the night now. That\'s an advantage.') }],
    forced: [{ w: 'claire', t: HT('L\'objectif n\'y est pas, mais une place en hypercar se libère. On ne la laisse pas passer.', 'The target wasn\'t met, but a hypercar seat is opening up. We don\'t let it go.') }]
  },
  c3: {
    ok: [{ w: 'berenice', t: HT('{rank} en Hypercars. Parmi les meilleurs de l\'endurance. Il reste une course. Elle dure une journée.', '{rank} in Hypercars. Among the best in endurance. One race left. It lasts a day.') }],
    title: [{ t: HT('Titre Hypercars. Le plus haut titre de l\'endurance. Noa et toi soulevez le trophée à deux mains, chacun d\'un côté.', 'Hypercar title. The highest title in endurance. Noa and you lift the trophy together, one on each side.') }],
    fail: [{ w: 'berenice', t: HT('Encore une saison en hypercar. Les 24 Heures attendront. Elles ont l\'habitude.', 'Another season in hypercars. The 24 Hours will wait. They\'re used to it.') }],
    forced: [{ w: 'claire', t: HT('Pas d\'objectif rempli, mais l\'invitation est arrivée : les 24 Heures des Peupliers. Ton nom est sur la liste.', 'No target met, but the invitation has arrived: the Peupliers 24 Hours. Your name is on the list.') }]
  }
});

/* ---------- messages (boîte du QG) ---------- */
Object.assign(HIST_MAIL, {
  c1: ['Bérénice Arbelot', HT('GT · première saison', 'GT · first season'), HT('Six manches, finale à la Boucle Sauvage, de 17 h à la nuit. Essais du siège lundi à 7 h 55. Pas 8 h.', 'Six rounds, final at Boucle Sauvage, from 5 pm into the night. Seat fitting Monday at 7:55. Not 8:00.')],
  c1b: ['Claire Dumas', HT('GT · deuxième saison', 'GT · second season'), HT('Sept manches, finale au Mont-Belvédère. Six heures en accéléré. Les sponsors aiment les courses qui finissent de nuit.', 'Seven rounds, final at Mont-Belvédère. Six hours sped up. Sponsors love races that end at night.')],
  c2: ['Bérénice Arbelot', HT('Prototypes', 'Prototypes'), HT('Six manches avec des GT sur la piste. Une course de nuit à la Boucle Sauvage. Dors avant.', 'Six rounds with GTs on track. A night race at Boucle Sauvage. Sleep beforehand.')],
  c3: ['Claire Dumas', HT('Hypercars', 'Hypercars'), HT('Cinq manches, trois classes, puis les 24 Heures des Peupliers. Achète une deuxième brosse à dents.', 'Five rounds, three classes, then the Peupliers 24 Hours. Buy a second toothbrush.')]
});

/* ---------- trophées de la voie (plan §10) ---------- */
const HIST_ACH_E = [
  ['h_endu', HT('Longue distance', 'Long distance'), HT('Choisir la voie Endurance dans l\'histoire.', 'Choose the Endurance path in the story.')],
  ['h_gtt', HT('Deux pilotes, un volant', 'Two drivers, one wheel'), HT('Gagner un championnat GT dans l\'histoire.', 'Win a GT championship in the story.')],
  ['h_proto', HT('Sous les projecteurs', 'Under the floodlights'), HT('Gagner le championnat Prototypes dans l\'histoire.', 'Win the Prototype championship in the story.')],
  ['h_hyper', HT('Catégorie reine', 'Top class'), HT('Gagner le championnat Hypercars dans l\'histoire.', 'Win the Hypercar championship in the story.')],
  ['h_clock', HT('Le tour du cadran', 'Round the clock'), HT('Finir les 24 Heures des Peupliers.', 'Finish the Peupliers 24 Hours.')],
  ['h_24', HT('Vingt-quatre heures', 'Twenty-four hours'), HT('Gagner les 24 Heures des Peupliers.', 'Win the Peupliers 24 Hours.')]
];
for (const [id, name, desc] of HIST_ACH_E) { ACH.push({ id, name, desc, ok: (m) => !!(m.sflags && m.sflags[id]) }); ACH_META[id] = ['story', id === 'h_hyper' || id === 'h_24' ? 3 : 2]; }
HIST_ACH.push(...HIST_ACH_E);

'use strict';
/* =====================================================================
   15zt. HISTOIRE · LA VOIE OVALE (plan 2027, lot 8) : DONNÉES (et leurs petites fonctions de règles), lues par le
   moteur 15zq-histoire.js. Chapitres A1 (Legends), A2 (Late models), A4 (Camions), A5 (Stock-car : Régionale, Nationale,
   Élite avec phase finale), puis la course finale (Coupe des Champions au Super-ovale géant, de nuit) ; A3 (la saison de
   terre) est au lot 10, entre A2 et A4. L'embranchement est ici dans sa version courte (la question d'Odile : ovale
   avec Marcel, ou vitesse avec Inès, la voie Vitesse étant dans 15zv) ; les deux séances, la tendance et le réveil de
   Téo sont au lot 10.
   Mêmes règles d'écriture que l'acte 1 (15zp) : HT('français', 'english'), tutoiement, phrases courtes, aucun accord
   de genre pour le pilote, aucune marque, série, circuit ou pilote réels (contrôle : tools/harness/story.js).
   ===================================================================== */

/* ---------- personnages de la voie ---------- */
Object.assign(HIST_WHO, {
  claire: { n: 'Claire Dumas', r: HT('Agent', 'Agent'), f: { skin: '#e8bf9a', hair: '#3b2a20', hs: 'bob', top: '#1f2f4f', acc: '' } },
  vic: { n: 'Vic Lacombe', r: HT('Le roi de Vieux béton', 'The king of Old Concrete'), f: { skin: '#d29a74', hair: '#4a3426', hs: 'short', top: '#2c6e49', acc: '', age: 1 } },
  nils: { n: 'Nils Ferrand', r: HT('Pilote de la famille Ferrand', 'Driver from the Ferrand family'), f: { skin: '#f2d0b5', hair: '#d9d6c8', hs: 'swept', top: '#1b1b1b', acc: '' } },
  helene: { n: 'Hélène Varenne', r: HT('Patronne de Varenne Sport', 'Owner of Varenne Sport'), f: { skin: '#b47b57', hair: '#e0e0e0', hs: 'bun', top: '#5b1f2a', acc: 'glasses', age: 1 } }
});
HIST_WHO.marcel.r = HT('Garage Aubry, ancien champion d\'ovale', 'Garage Aubry, former oval champion');
HIST_WHO.sam.r = HT('Ton mécanicien, puis ton ingénieur', 'Your mechanic, then your race engineer');

/* ---------- décors des scènes de la voie (silhouettes, comme 15zq) ---------- */
Object.assign(HIST_AT, { garage: ['#3a2a1e', '#8a6a48'], ovale: ['#0b1020', '#3a4a6a'], speedway: ['#4a3a2a', '#e0b070'], bureau: ['#2a3440', '#9aa8b8'] });
const HIST_DECOR2 = {
  garage: '<path d="M200 900V250h1200v650h-60V320H260v580z"/><path d="M300 700h420v24H300zM320 724h20v176h-20zM680 724h20v176h-20z"/><circle cx="1420" cy="845" r="55"/><circle cx="1420" cy="740" r="55"/><circle cx="1290" cy="845" r="55"/><path d="M800 0v160" stroke="rgba(0,0,0,.45)" stroke-width="6"/><path d="M740 160h120l-30 40h-60z"/><circle cx="800" cy="215" r="26" fill="rgba(255,236,170,.3)"/>',
  ovale: '<path d="M0 900V700h1600v200z"/><path d="M0 700l1600-40v40H0z" opacity=".6"/><path d="M80 700V600l500-60v160zM1000 690V560l520 40v90z"/><path d="M200 700V220M700 690V200M1200 680V210" stroke="rgba(0,0,0,.5)" stroke-width="12"/><path d="M150 200h100v34H150zM650 180h100v34H650zM1150 190h100v34h-100z"/><g fill="rgba(255,240,200,.3)"><circle cx="200" cy="250" r="40"/><circle cx="700" cy="230" r="40"/><circle cx="1200" cy="240" r="40"/></g>',
  speedway: '<path d="M0 900V420l800-120 800 120v480z"/><path d="M0 520l800-120 800 120M0 620l800-110 800 110" stroke="rgba(255,255,255,.08)" stroke-width="10" fill="none"/><path d="M780 300V120" stroke="rgba(0,0,0,.5)" stroke-width="8"/><path d="M780 120h120v70H780z"/><path d="M300 380V200M1300 380V200" stroke="rgba(0,0,0,.45)" stroke-width="6"/><path d="M300 200h80v44h-80zM1300 200h80v44h-80z" opacity=".7"/>',
  bureau: '<path d="M300 140h1000v420H300z" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="20"/><path d="M633 140v420M966 140v420" stroke="rgba(0,0,0,.3)" stroke-width="10"/><path d="M0 900V700h1600v200z"/><path d="M400 700h800v30H400z"/><path d="M1350 700v-90c0-40 70-40 70 0v90z"/>'
};
Object.assign(HIST_PLACES, { garage: HT('Le garage', 'The garage'), ovale: HT('Ovale court, de nuit', 'Short oval, at night'), speedway: HT('Le grand ovale', 'The big oval'), bureau: HT('Le bureau de Claire', 'Claire\'s office') });

/* ---------- manches : les ovales du jeu (05e-content.js, 05h, 05i) ---------- */
Object.assign(HIST_VEN, {
  o_short: { track: 'short', at: 'ovale', name: HT('Short track du Pré-Fleuri', 'Pré-Fleuri Short Track'), sky: 'dusk', weather: { rainP: 0.15, windMax: 3, temp: 22 }, note: HT('Petit ovale, tribunes basses · on se touche', 'Small oval, low stands · there will be contact') },
  o_night: { track: 'fnight', at: 'ovale', name: HT('Ovale sous projecteurs', 'Oval under the lights'), sky: 'night', tone: 'night', weather: { rainP: 0.1, windMax: 2, temp: 19 }, note: HT('De nuit · flaques de lumière sur la piste', 'At night · pools of light on the track') },
  o_old: { track: 'oldcon', at: 'ovale', name: HT('Vieux béton', 'Old Concrete'), sky: 'night', tone: 'night', weather: { rainP: 0.15, windMax: 3, temp: 18 }, note: HT('Béton bosselé · les voitures sautent', 'Bumpy concrete · the cars jump') },
  o_bowl: { track: 'bowl', at: 'ovale', name: HT('Cuvette de Granit', 'Granite Bowl'), sky: 'day', weather: { rainP: 0.1, windMax: 4, temp: 21 }, note: HT('Incliné à 30° · ça tient, puis ça lâche', 'Banked at 30° · it holds, then it lets go') },
  o_paper: { track: 'paper', at: 'ovale', name: HT('Trombone', 'Paperclip'), sky: 'dusk', weather: { rainP: 0.15, windMax: 3, temp: 22 }, note: HT('Deux épingles, deux lignes droites · freinages', 'Two hairpins, two straights · heavy braking') },
  o_inter: { track: 'inter', at: 'speedway', name: HT('Ovale des Grands-Champs', 'Grands-Champs Oval'), sky: 'day', weather: { rainP: 0.15, windMax: 4, temp: 24 }, note: HT('Le classique · aspiration et relances', 'The classic · drafting and restarts') },
  o_interc: { track: 'interc', at: 'speedway', name: HT('Ovale des Grands-Champs (chicane)', 'Grands-Champs Oval (chicane)'), sky: 'day', weather: { rainP: 0.15, windMax: 4, temp: 24 }, note: HT('Une chicane de béton dans la ligne droite', 'A concrete chicane on the straight') },
  o_brique: { track: 'brique', at: 'speedway', name: HT('Quadrilatère', 'Quadrangle'), sky: 'day', weather: { rainP: 0.15, windMax: 4, temp: 25 }, note: HT('Virages carrés · bande de briques sur la ligne', 'Square corners · brick strip on the line') },
  o_tri: { track: 'tri', at: 'speedway', name: HT('Tri-ovale des Trois-Croix', 'Trois-Croix Tri-Oval'), sky: 'day', weather: { rainP: 0.15, windMax: 5, temp: 26 }, note: HT('Trois virages, trois inclinaisons', 'Three corners, three bankings') },
  o_roval: { track: 'roval', at: 'speedway', name: HT('Roval de Bel-Air', 'Bel-Air Roval'), sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 23 }, note: HT('L\'ovale et le circuit intérieur · on tourne aussi à droite', 'Oval plus infield · right turns too') },
  o_super: { track: 'super', at: 'speedway', name: HT('Speedway des Hautes-Terres', 'Hautes-Terres Speedway'), sky: 'golden', weather: { rainP: 0.1, windMax: 5, temp: 27 }, note: HT('Très vite · tout se joue dans l\'aspiration', 'Very fast · it\'s all about the draft') },
  f_osc: { track: 'oldcon', at: 'ovale', fin: 1, laps: 14, name: HT('Championnat des Ovales Courts · finale', 'Short Oval Championship · final'), sky: 'night', tone: 'night', weather: { rainP: 0.1, windMax: 3, temp: 17 }, note: HT('Finale de nuit · 14 tours · points ×1,5', 'Night final · 14 laps · points ×1.5') },
  f_late: { track: 'tri', at: 'speedway', fin: 1, name: HT('Finale des Late models', 'Late Model Final'), sky: 'dusk', weather: { rainP: 0.1, windMax: 4, temp: 23 }, note: HT('Finale · points ×1,5', 'Final · points ×1.5') },
  f_truck: { track: 'super', at: 'speedway', fin: 1, name: HT('Finale des Camions', 'Truck Final'), sky: 'golden', weather: { rainP: 0.1, windMax: 5, temp: 26 }, note: HT('Finale · points ×1,5', 'Final · points ×1.5') },
  f_sreg: { track: 'inter', at: 'speedway', fin: 1, name: HT('Finale de la Régionale', 'Regional Division Final'), sky: 'night', tone: 'night', weather: { rainP: 0.1, windMax: 3, temp: 20 }, note: HT('Finale de nuit · points ×1,5', 'Night final · points ×1.5') },
  f_snat: { track: 'tri', at: 'speedway', fin: 1, name: HT('Finale de la Nationale', 'National Division Final'), sky: 'dusk', weather: { rainP: 0.1, windMax: 4, temp: 22 }, note: HT('Finale · points ×1,5', 'Final · points ×1.5') },
  f_elite: { track: 'super', at: 'speedway', fin: 1, name: HT('Finale de l\'Élite', 'Elite Final'), sky: 'golden', weather: { rainP: 0.05, windMax: 5, temp: 25 }, note: HT('Dernière manche de la phase finale · points ×1,5', 'Last round of the playoffs · points ×1.5') }
});

/* ---------- écuries (offres de fin de saison, plan §8.3) : nom, voiture (modèle de 13e-catcareer), budget, réputation
   minimale pour appeler ---------- */
const HIST_TEAMS = {
  aubry: { n: HT('Garage Aubry', 'Garage Aubry'), car: 'std', money: 1, rep: 0 },
  perrin: { n: HT('Perrin Compétition', 'Perrin Compétition'), car: 'sprint', money: 1.15, rep: 25 },
  merel: { n: HT('Transports Mérel', 'Mérel Transport'), car: 'std', money: 1.1, rep: 0 },
  rochefer: { n: HT('Écurie Rochefer', 'Rochefer Racing'), car: 'muscle', money: 1.2, rep: 45 },
  varenne: { n: HT('Varenne Sport', 'Varenne Sport'), car: 'sprint', money: 1.25, rep: 50 },
  gauthier: { n: HT('Frères Gauthier', 'Gauthier Brothers'), car: 'muscle', money: 1.4, rep: 65 }
};
const HIST_CARNAME = { std: HT('voiture Standard', 'Standard car'), sprint: HT('voiture Agile', 'Agile car'), muscle: HT('voiture Puissante', 'Powerful car') };
/* offres pour chaque étape : '_stay' = rester dans l'écurie actuelle ; renew : on peut refaire une saison dans la même catégorie (une fois) */
const HIST_OFFERS = { a2: { teams: ['aubry', 'perrin'], renew: 0 }, a4: { teams: ['merel', 'rochefer'], renew: 1 }, a5r: { teams: ['aubry', 'varenne'], renew: 1 }, a5n: { teams: ['_stay', 'varenne', 'gauthier'], renew: 0 }, a5e: { teams: ['_stay', 'varenne', 'gauthier'], renew: 0 } };

/* ---------- saisons de la voie (path 'O') : comme 15zp, plus cat (catégorie de carrière), div (division), rival, lv
   (barème de réputation), rels (relations montrées au QG), bonus et spon (choix de la saison), po (phase finale),
   ach (trophée du titre), achIn (trophée à l'entrée) ---------- */
Object.assign(HIST_SEASONS, {
  a1: { path: 'O', t: HT('Championnat des Ovales Courts', 'Short Oval Championship'), age: 15, cat: 'legends', field: 16, skill: 50, sec: 300, qualy: 1, money: 2500, lv: 1,
    cal: ['o_short', 'o_night', 'o_paper', 'o_old', 'o_bowl', 'o_short', 'o_paper', 'o_night', 'o_bowl', 'f_osc'],
    rival: { w: 'vic', rk: 'vic', sk: 0.9, aggr: 0.62, trait: 'agg' }, rels: ['marcel', 'vic', 'sam'], ach: 'h_osc',
    bonus: [{ f: 'tip_dust', grip: 0.005, tag: HT('lire la poussière : +0,5 % d\'adhérence', 'reading the dust: +0.5% grip') }, { f: 'form_a1', accel: 0.005, tag: HT('samedis au garage : +0,5 % d\'accélération', 'Saturdays at the garage: +0.5% acceleration') }],
    spon: [{ f: 'sp_nino', pay: 150, n: HT('Pizzeria Chez Nino', 'Chez Nino Pizzeria') }],
    goals: [[[['rank', 5]]], [[['rank', 3]]], [[['rank', 2], ['wins', 1]]]], next: 'a2' },
  a2: { path: 'O', t: HT('Coupe des Late models', 'Late Model Cup'), age: 16, cat: 'late', field: 18, skill: 56, sec: 330, qualy: 1, money: 4000, lv: 1,
    cal: ['o_inter', 'o_brique', 'o_old', 'o_tri', 'o_bowl', 'o_night', 'o_inter', 'o_brique', 'o_paper', 'f_late'],
    rival: { w: 'vic', rk: 'vic', sk: 0.92, aggr: 0.6, trait: 'agg' }, rels: ['marcel', 'vic', 'team'],
    bonus: [{ f: 'tip_bump', accel: 0.005, tag: HT('relances de Marcel : +0,5 % d\'accélération', 'Marcel\'s restarts: +0.5% acceleration') }],
    spon: [{ f: 'sp_cidre', pay: 300, n: HT('Cidrerie des Trois Pommes', 'Three Apples Cider') }],
    goals: [[[['pods', 1], ['rank', 5]]], [[['wins', 1], ['rank', 3]]], [[['wins', 2], ['rank', 2]]]], next: 'a4' },
  a4: { path: 'O', t: HT('Championnat des Camions', 'Truck Championship'), age: 18, cat: 'truck', field: 20, skill: 62, sec: 360, qualy: 1, money: 7000, lv: 2, stages: 1,
    cal: ['o_inter', 'o_tri', 'o_roval', 'o_brique', 'o_super', 'o_interc', 'o_tri', 'o_inter', 'o_super', 'o_roval', 'o_brique', 'f_truck'],
    rival: { w: 'nils', rk: 'nils', sk: 0.93, aggr: 0.55, trait: 'cal' }, rels: ['sam', 'nils', 'team'],
    bonus: [{ f: 'tip_pack', grip: 0.004, tag: HT('dans le peloton : +0,4 % d\'adhérence', 'in the pack: +0.4% grip') }],
    spon: [{ f: 'sp_merel', pay: 250, n: HT('Transports Mérel', 'Mérel Transport') }],
    goals: [[[['pods', 1], ['rank', 8]]], [[['wins', 2], ['rank', 5]]], [[['wins', 3], ['rank', 3]]]], next: 'a5r' },
  a5r: { path: 'O', t: HT('Stock-car · Régionale', 'Stock car · Regional'), age: 20, cat: 'stock', div: 0, field: 22, skill: 66, sec: 390, qualy: 1, money: 9000, lv: 2, stages: 1, achIn: 'h_steps',
    cal: ['o_inter', 'o_tri', 'o_roval', 'o_brique', 'o_night', 'o_super', 'o_interc', 'o_old', 'o_tri', 'o_inter', 'o_bowl', 'f_sreg'],
    rival: { w: 'nils', rk: 'nils', sk: 0.92, aggr: 0.55, trait: 'cal' }, rels: ['marcel', 'nils', 'team'],
    goals: [[[['rank', 5]]], [[['rank', 3]]], [[['rank', 2], ['wins', 1]]]], next: 'a5n' },
  a5n: { path: 'O', t: HT('Stock-car · Nationale', 'Stock car · National'), age: 21, cat: 'stock', div: 1, field: 22, skill: 72, sec: 420, qualy: 1, money: 12000, lv: 3, stages: 1,
    cal: ['o_tri', 'o_inter', 'o_super', 'o_roval', 'o_brique', 'o_interc', 'o_old', 'o_tri', 'o_super', 'o_inter', 'o_roval', 'o_bowl', 'o_brique', 'f_snat'],
    rival: { w: 'nils', rk: 'nils', sk: 0.94, aggr: 0.55, trait: 'cal' }, rels: ['marcel', 'nils', 'team'],
    goals: [[[['rank', 6]]], [[['rank', 4]]], [[['rank', 3], ['wins', 2]]]], next: 'a5e' },
  a5e: { path: 'O', t: HT('Stock-car · Élite', 'Stock car · Elite'), age: 23, cat: 'stock', div: 2, field: 22, skill: 78, sec: 480, qualy: 1, money: 16000, lv: 4, stages: 1, ach: 'h_po',
    cal: ['o_super', 'o_inter', 'o_tri', 'o_roval', 'o_brique', 'o_interc', 'o_old', 'o_super', 'o_tri', 'o_inter', 'o_bowl', 'o_roval', 'o_tri', 'o_brique', 'o_inter', 'f_elite'],
    po: { after: 12, n: 8, base: 1000, win: 10 },
    rival: { w: 'nils', rk: 'nils', sk: 0.96, aggr: 0.6, trait: 'cal' }, rels: ['marcel', 'nils', 'team'],
    goals: [[[['rank', 8]]], [[['rank', 5]]], [[['rank', 1]]]], next: 'ofin' }
});
HIST_ORDER.push('a1', 'a2', 'a4', 'a5r', 'a5n', 'a5e', 'ofin', 'owait');
const HIST_PATHS = { O: 'a1' };          // première étape de chaque voie (la voie Vitesse : 15zv)
/* fin de chaque voie : course finale (HIST_PRO[k]), scènes avant et après, étapes de la course (fin) et de l'attente de
   l'épilogue (end), titre et relations du récapitulatif */
const HIST_FINAL = { O: { k: 2, pre: 'ofin_a', post: 'ofin_b', fin: 'ofin', end: 'owait', title: HT('TON HISTOIRE · LA VOIE OVALE', 'YOUR STORY · THE OVAL PATH'), rels: ['marcel', 'vic', 'nils'] } };
HIST_PATH_ACH = { O: 'h_oval' };
Object.assign(HIST_STAGES, {
  fork: HT('L\'embranchement', 'The crossroads'), a1: HIST_SEASONS.a1.t, a2: HIST_SEASONS.a2.t, a4: HIST_SEASONS.a4.t, a5r: HIST_SEASONS.a5r.t, a5n: HIST_SEASONS.a5n.t, a5e: HIST_SEASONS.a5e.t,
  ofin: HT('La Coupe des Champions', 'The Champions\' Cup'), owait: HT('Voie Ovale terminée', 'Oval path complete')
});
HIST_GOALTXT.riv = [HT('battre {r} {x}', 'beat {r} {x}')];

/* ---------- la course finale de la voie : Coupe des Champions, sur invitation, au Super-ovale géant de nuit (22 voitures, le plafond du circuit) ---------- */
HIST_PRO[2] = {
  kind: 'final', t: HT('Coupe des Champions · Super-ovale géant', 'Champions\' Cup · Giant super-oval'), track: 'giant', sec: 600, field: 22, sky: 'night', skill: 80, disc: 'stock',
  setup(Gm, st, p) {
    const teo = Gm.cars[HIST_TEO], nils = Gm.cars[2], rest = Gm.cars.filter((c) => c !== p && c !== teo && c !== nils && !c.absent);
    for (const c of rest) if (c.ai) c.ai.skill = 0.72 + 0.22 * Career.skillOf(11, c.id);
    if (teo && teo.ai) { teo.name = 'Téo Brandt'; teo.tag = 'BRA'; teo.ai.skill = 0.97; teo.ai.aggr = clamp(0.45 + 0.05 * st.rel.riv - 0.04 * st.rel.teo, 0.1, 0.85); }
    if (nils && nils.ai) { nils.name = 'Nils Ferrand'; nils.tag = 'FER'; nils.ai.skill = 0.96; nils.ai.aggr = clamp(0.55 - 0.06 * st.rel.nils, 0.1, 0.9); }
    Rules.regrid(Gm, [nils, teo, rest[0], rest[1], p].concat(rest.slice(2)).filter(Boolean)); Gm.updateRanking();
  },
  result(st, r) {
    st.flags.f_done = 1;
    if (!r.out && r.rank === 1) { st.flags.f_win = 1; st.wins++; st.rep = clamp(st.rep + 5, 0, 100); }
    if (r.teo) { st.flags.f_teo = 1; Hist.award('h_retro'); st.rel.teo = clamp(st.rel.teo + 1, -3, 3); }
  }
};

/* ---------- radio de Marcel et de Sam pendant les manches de la voie ---------- */
const HIST_RADIO_O = HIST_RADIO_PATH.O = {
  go: [HT('Garde ta ligne au premier virage. Les pressés finissent dans le mur.', 'Hold your line into turn one. The impatient ones end up in the wall.'), HT('Le haut de la piste va se salir. Reste en bas tant que tu peux.', 'The top of the track will get dirty. Stay low as long as you can.'), HT('Pense aux pneus. Le dernier quart de la course se gagne avec eux.', 'Think about the tyres. The last quarter of the race is won with them.')],
  lastLap: [HT('Dernier tour. Pare-chocs, oui. Bêtise, non.', 'Last lap. Bumpers, yes. Stupidity, no.'), HT('Dernier tour. Regarde devant, jamais derrière.', 'Last lap. Look ahead, never behind.')]
};

/* ---------- scènes ---------- */
HIST_SCENES.push(
  /* ===== l'embranchement (version courte ; lot 10 : les deux séances, la tendance, le gala) ===== */
  { id: 'fork', k: 'fork', on: 'go', at: 'tilleuls', again: 1, cards: [
    { if: (st) => !st.flags.fork_in, fx: { flag: 'fork_in' }, t: HT('Une semaine après le gala. L\'atelier des Tilleuls sent l\'huile froide. Odile a posé les deux lettres sur l\'établi, côte à côte.', 'A week after the gala. The Les Tilleuls workshop smells of cold oil. Odile has laid the two letters on the workbench, side by side.') },
    { if: (st) => !st.flags.fork_in, w: 'odile', t: HT('Marcel Aubry, c\'est l\'ovale. Des voitures qui se touchent, des tribunes qui crient, et toujours à gauche.', 'Marcel Aubry means ovals. Cars that rub, stands that roar, and always turning left.') },
    { if: (st) => !st.flags.fork_in, w: 'odile', t: HT('Inès Rocher, c\'est la vitesse. Des monoplaces, des freinages au millimètre, des ingénieurs qui parlent en dixièmes.', 'Inès Rocher means speed. Single-seaters, braking to the millimetre, engineers who talk in tenths.') },
    { if: (st) => !st.flags.fork_in, w: 'teo', t: HT('Moi, mon père a déjà choisi : les monoplaces. Enfin, je crois que c\'est moi qui ai choisi.', 'My dad has already chosen for me: single-seaters. Well, I think I chose.') },
    { w: 'odile', t: HT('Personne ne choisit à ta place. Pas même moi. Alors ?', 'Nobody chooses for you. Not even me. So?') },
    { w: 'hero', ask: [
      { t: HT('L\'ovale, avec Marcel.', 'Ovals, with Marcel.'), fx: { path: 'O', marcel: 1, join: 'aubry' }, then: [
        { w: 'odile', t: HT('Bien. Marcel est un vieux grincheux. Tu vas l\'adorer.', 'Good. Marcel is an old grump. You\'ll love him.') },
        { w: 'marcel', at: 'garage', t: HT('Le garage ouvre à sept heures. Le café est mauvais, mais il est chaud.', 'The garage opens at seven. The coffee is bad, but it\'s hot.') }] },
      { t: HT('La vitesse, avec Inès.', 'Speed, with Inès.'), fx: { path: 'V', ines: 1, join: 'rocher' }, then: [
        { w: 'odile', t: HT('Bien. Inès parle peu. Écoute-la quand même : chez elle, chaque mot sert.', 'Good. Inès doesn\'t say much. Listen anyway: with her, every word counts.') },
        { w: 'ines', at: 'paddock', t: HT('Lundi, à l\'atelier. On commence par le siège : il sera moulé sur toi. Le reste, on le règle au dixième.', 'Monday, at the workshop. We start with the seat: it gets moulded to you. The rest we tune to the tenth.') }] },
      { t: HT('Pas encore. Je réfléchis.', 'Not yet. I\'m thinking.'), then: [{ w: 'odile', t: HT('Prends ton temps. Les lettres ne vont pas s\'envoler.', 'Take your time. The letters won\'t fly away.') }] }
    ] }
  ] },

  /* ===== A1 · Legends, Championnat des Ovales Courts ===== */
  { id: 'a1_new', k: 'a1', on: 'pre', r: 1, at: 'garage', cards: [
    { t: HT('Garage Aubry. Un hangar en tôle au bord d\'une départementale, trois voitures sous des bâches, une radio qui grésille.', 'Garage Aubry. A tin shed by a country road, three cars under covers, a crackling radio.') },
    { w: 'marcel', t: HT('Voilà ta voiture. Une Legends : un coupé des années trente à l\'échelle cinq huitièmes, avec un moteur de moto. Elle danse.', 'Here\'s your car. A Legends: a 1930s coupé at five-eighths scale, with a motorbike engine. She dances.') },
    { w: 'sam', t: HT('Surprise. Odile a demandé à Marcel de me prendre aussi. Je crois qu\'elle voulait garder un œil sur toi.', 'Surprise. Odile asked Marcel to take me on too. I think she wanted to keep an eye on you.') },
    { w: 'claire', at: 'bureau', t: HT('Claire Dumas, agent. Je m\'occupe des contrats et des sponsors. Toi, tu t\'occupes de tourner à gauche.', 'Claire Dumas, agent. I handle contracts and sponsors. You handle turning left.') },
    { w: 'marcel', t: HT('Dix manches sur les ovales courts. L\'objectif : {goals}. La finale se court à Vieux béton, de nuit. Quatorze tours.', 'Ten rounds on short ovals. The target: {goals}. The final is at Old Concrete, at night. Fourteen laps.') },
    { w: 'marcel', t: HT('Ici, on se touche. Le pare-chocs sert à pousser, pas à démolir. Celui qui démolit, on ne l\'invite plus.', 'Here, we rub. The bumper is for nudging, not wrecking. Wreck people and you stop getting invited.') }
  ] },
  { id: 'a1_vic', k: 'a1', on: 'post', r: 1, at: 'ovale', cards: [
    { t: HT('Dans le paddock, un pilote en combinaison verte délavée s\'appuie sur ta voiture comme si elle était à lui.', 'In the paddock, a driver in a faded green suit leans on your car as if it were his.') },
    { w: 'vic', t: HT('Vic Lacombe. Vingt ans que je cours ici. Les gamins du karting, j\'en vois un par an. Ils restent rarement.', 'Vic Lacombe. Twenty years racing here. Karting kids, I see one a year. They rarely stay.') },
    { w: 'hero', ask: [
      { t: HT('Alors j\'ai vingt ans pour apprendre.', 'Then I have twenty years to learn.'), fx: { vic: 1 }, then: [{ w: 'vic', t: HT('Ha. Toi, je te garde.', 'Ha. I\'m keeping you.') }] },
      { t: HT('Moi, je reste.', 'I\'m staying.'), fx: { vic: 0, rep: 1 }, then: [{ w: 'vic', t: HT('On dit tous ça. On verra à la finale.', 'Everyone says that. We\'ll see at the final.') }] },
      { t: HT('Et tes voitures, elles restent devant ?', 'And do your cars stay in front?'), fx: { vic: -1, flag: 'vic_cheek' }, then: [{ w: 'vic', t: HT('Petite langue, gros pare-chocs. Je note.', 'Sharp tongue, big bumper. Noted.') }] }
    ] },
    { w: 'marcel', t: HT('Vic est un bon pilote et une mauvaise langue. Les deux te serviront.', 'Vic is a good driver and a bad mouth. Both will be useful to you.') }
  ] },
  { id: 'a1_dust', k: 'a1', on: 'pre', r: 3, at: 'ovale', cards: [
    { w: 'marcel', t: HT('Viens. Regarde la piste, pas les voitures.', 'Come here. Look at the track, not the cars.') },
    { w: 'marcel', t: HT('Là où elle est noire, la gomme accroche. Là où elle est grise, c\'est de la poussière : ça glisse. Et plus la course avance, plus le haut se salit.', 'Where it\'s black, the rubber grips. Where it\'s grey, that\'s dust: it slides. And as the race goes on, the high line gets dirtier.') },
    { w: 'marcel', t: HT('On appelle ça lire la poussière. Ça ne s\'apprend pas dans les livres. Tu veux que je te montre, un tour à côté de toi ?', 'We call it reading the dust. You don\'t learn it from books. Want me to show you, one lap beside you?') },
    { w: 'hero', ask: [
      { t: HT('Oui, montre-moi.', 'Yes, show me.'), fx: { flag: 'tip_dust', marcel: 1 }, then: [{ t: HT('Marcel s\'assoit dans le baquet du passager, les mains sur les genoux. Il ne dit rien pendant un tour entier. Au deuxième, il montre trois taches grises du doigt. Tu ne les oublieras plus.', 'Marcel sits in the passenger seat, hands on his knees. He says nothing for a whole lap. On the second, he points at three grey patches. You will never forget them.') }] },
      { t: HT('Je préfère découvrir par moi-même.', 'I\'d rather find out for myself.'), fx: { marcel: -1, flag: 'dust_self' }, then: [{ w: 'marcel', t: HT('Comme tu veux. La poussière t\'expliquera. Elle est moins patiente que moi.', 'As you like. The dust will explain it to you. It\'s less patient than I am.') }] }
    ] }
  ] },
  { id: 'a1_money', k: 'a1', on: 'post', r: 5, at: 'maison', cards: [
    { w: 'fam', t: HT('Les Legends, ça coûte. Les pneus, l\'essence, la carrosserie que tu rapportes en morceaux. On ne pourra pas tout payer.', 'Legends cost money. Tyres, fuel, the bodywork you bring back in pieces. We can\'t pay for everything.') },
    { w: 'claire', at: 'bureau', t: HT('J\'ai une pizzeria qui veut son nom sur ton capot : cent cinquante euros par course finie. Ou Marcel te fait un prix si tu l\'aides au garage le samedi.', 'I\'ve got a pizzeria that wants its name on your bonnet: a hundred and fifty euros per race finished. Or Marcel gives you a discount if you help at the garage on Saturdays.') },
    { w: 'hero', ask: [
      { t: HT('La pizzeria.', 'The pizzeria.'), fx: { flag: 'sp_nino' }, then: [{ w: 'claire', t: HT('Chez Nino, en lettres rouges sur le capot. Nino veut une photo pour sa vitrine.', 'Chez Nino, in red letters on the bonnet. Nino wants a photo for his window.') }] },
      { t: HT('Les samedis au garage.', 'Saturdays at the garage.'), fx: { flag: 'form_a1', marcel: 1, sam: 1 }, then: [{ t: HT('Tu apprends à changer un moyeu, à régler un carburateur, à reconnaître une vis qui va lâcher. Ta voiture va un peu plus vite. Toi aussi.', 'You learn to change a hub, tune a carburettor, spot a bolt that\'s about to go. Your car gets a little faster. So do you.') }] }
    ] }
  ] },
  { id: 'a1_vic2', k: 'a1', on: 'pre', r: 10, at: 'ovale', cards: [
    { t: HT('Finale du Championnat des Ovales Courts. Vieux béton, de nuit, quatorze tours. Les tribunes sont pleines, les projecteurs bourdonnent.', 'Short Oval Championship final. Old Concrete, at night, fourteen laps. The stands are full, the floodlights hum.') },
    { if: (st) => st.rel.vic >= 1, w: 'vic', t: HT('Au départ, je te laisse le bas de la piste. Après, chacun pour soi. C\'est comme ça qu\'on fait, ici.', 'At the start, I\'ll leave you the low line. After that, every driver for themselves. That\'s how it\'s done here.') },
    { if: (st) => st.rel.vic < 1, w: 'vic', t: HT('Ce soir, la poussière est à moi. Ne le prends pas mal.', 'Tonight the dust is mine. Don\'t take it personally.') },
    { w: 'marcel', t: HT('Le béton bosse à l\'entrée des virages. Garde un peu de marge, et laisse les autres sauter.', 'The concrete is bumpy into the corners. Keep some margin, and let the others jump.') }
  ] },

  /* ===== A2 · Late models ===== */
  { id: 'a2_new', k: 'a2', on: 'pre', r: 1, at: 'garage', cards: [
    { t: HT('Seize ans. La late model est plus lourde, plus large, plus bruyante. Le V8 fait trembler les vitres du garage.', 'Sixteen. The late model is heavier, wider, louder. The V8 rattles the garage windows.') },
    { if: (st) => st.team === 'perrin', w: 'claire', t: HT('Perrin Compétition te fournit la voiture. Marcel reste ton conseiller : il l\'a exigé. Personne n\'a osé dire non.', 'Perrin Compétition supplies the car. Marcel stays your adviser: he insisted. Nobody dared say no.') },
    { w: 'marcel', t: HT('Avec une late model, on pousse aux relances. Pare-chocs contre pare-chocs, tu poses ton nez et tu pousses celui de devant vers la sortie. Doucement.', 'With a late model, you push on restarts. Bumper to bumper, you put your nose on the car ahead and push it out of the corner. Gently.') },
    { w: 'marcel', t: HT('Objectif : {goals}. Vic monte aussi en late models. Évidemment.', 'Target: {goals}. Vic is moving up to late models too. Of course.') },
    { w: 'hero', ask: [
      { t: HT('Montre-moi les relances.', 'Show me the restarts.'), fx: { flag: 'tip_bump', marcel: 1 }, then: [{ w: 'marcel', t: HT('Au drapeau vert, ne regarde pas le leader. Regarde son pare-chocs arrière. Quand il bouge, tu bouges.', 'At the green flag, don\'t watch the leader. Watch his rear bumper. When it moves, you move.') }] },
      { t: HT('Je préfère des réglages.', 'I\'d rather work on setup.'), fx: { sam: 1, flag: 'setup_a2' }, then: [{ w: 'sam', t: HT('Onglet Voiture. Commence par la pression des pneus, et parle-moi avant de tout casser.', 'Car tab. Start with tyre pressures, and talk to me before you break everything.') }] }
    ] }
  ] },
  { id: 'a2_spon', k: 'a2', on: 'post', r: 3, at: 'bureau', cards: [
    { w: 'claire', t: HT('Ton premier sponsor national. Deux offres sur mon bureau.', 'Your first national sponsor. Two offers on my desk.') },
    { w: 'claire', t: HT('Une cidrerie qui paie bien : trois cents euros par course finie. Ou un transporteur qui paie moins, mais qui a aussi une équipe de camions. Il aime suivre ses pilotes.', 'A cider maker that pays well: three hundred euros per race finished. Or a haulage firm that pays less, but also runs a truck team. They like to follow their drivers.') },
    { w: 'hero', ask: [
      { t: HT('La cidrerie.', 'The cider maker.'), fx: { flag: 'sp_cidre', rep: 1 }, then: [{ w: 'claire', t: HT('Trois Pommes sur les portières. Ils t\'enverront une caisse à chaque victoire. Elle sera pour Marcel.', 'Three Apples on the doors. They\'ll send a crate for every win. It\'ll go to Marcel.') }] },
      { t: HT('Le transporteur.', 'The haulage firm.'), fx: { flag: 'sp_merel2' }, then: [{ w: 'claire', t: HT('Mérel. Moins d\'argent, mais monsieur Mérel est venu voir ta course lui-même. Ça compte.', 'Mérel. Less money, but Mr Mérel came to watch your race himself. That counts.') }] }
    ] }
  ] },
  { id: 'a2_bump', k: 'a2', on: 'post', r: 5, at: 'ovale', cards: [
    { t: HT('Dernier tour, dernier virage. Ton pare-chocs touche celui de Vic. Il part en glissade, tu passes. Les tribunes sifflent et applaudissent en même temps.', 'Last lap, last corner. Your bumper touches Vic\'s. He slides, you get through. The stands boo and cheer at the same time.') },
    { w: 'vic', t: HT('Tu appelles ça pousser ? Moi, j\'appelle ça démolir.', 'You call that a nudge? I call it wrecking.') },
    { w: 'hero', ask: [
      { t: HT('Tu as raison, c\'était trop. Pardon.', 'You\'re right, that was too much. Sorry.'), fx: { vic: 1, rep: -1, flag: 'bump_sorry' }, then: [{ w: 'vic', t: HT('… Bon. Je t\'aurais fait la même chose. Mais moins bien.', '…Fine. I\'d have done the same to you. Just not as well.') }] },
      { t: HT('C\'est la course. Tu l\'as dit toi-même.', 'That\'s racing. You said so yourself.'), fx: { vic: -1, rep: 1, flag: 'bump_hard' }, then: [{ w: 'vic', t: HT('D\'accord. Alors on court comme ça, maintenant.', 'Right. Then that\'s how we race from now on.') }] }
    ] },
    { w: 'marcel', t: HT('Il te le rendra. Il rend toujours. La question, c\'est quand.', 'He\'ll pay you back. He always does. The question is when.') }
  ] },
  { id: 'a2_teo', k: 'a2', on: 'post', r: 7, at: 'maison', cards: [
    { t: HT('Un message de Téo, avec une photo : un casque doré posé sur une monoplace bleue.', 'A message from Téo, with a photo: a gold helmet resting on a blue single-seater.') },
    { w: 'teo', t: HT('Première victoire en Formule régionale. Ici, quand on freine, on freine pour de vrai. Et toi, tu tournes toujours à gauche ?', 'First win in regional formula. Here, when we brake, we really brake. And you, still turning left?') },
    { w: 'hero', ask: [
      { t: HT('Bravo. Sincèrement.', 'Well done. Honestly.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('… Merci. Toi aussi, bravo. J\'ai vu tes résultats. Je regarde, parfois.', '…Thanks. Well done to you too. I\'ve seen your results. I look, sometimes.') }] },
      { t: HT('Toujours à gauche. Et toujours devant.', 'Still left. And still in front.'), fx: { riv: 1 }, then: [{ w: 'teo', t: HT('On verra le jour où on courra ensemble.', 'We\'ll see the day we race together.') }] }
    ] }
  ] },

  /* ===== A4 · Camions ===== */
  { id: 'a4_new', k: 'a4', on: 'pre', r: 1, at: 'garage', cards: [
    { t: HT('Dix-huit ans. Le camion pèse une tonne et demie, il a une benne couverte et un aileron en lame. De l\'intérieur, on dirait un salon qui fait trois cents chevaux de trop.', 'Eighteen. The truck weighs a tonne and a half, with a covered bed and a blade spoiler. From inside, it feels like a living room with three hundred horsepower too many.') },
    { w: 'sam', t: HT('Je suis ton ingénieur, maintenant. Officiellement. J\'ai même un casque radio neuf. Une tonne et demie : freine plus tôt que tu ne crois, et laisse-le rouler.', 'I\'m your race engineer now. Officially. I even have a new headset. A tonne and a half: brake earlier than you think, and let it roll.') },
    { w: 'nils', t: HT('Nils Ferrand. Mon grand-père a gagné ici, mon père aussi. Toi, tu viens du kart, c\'est ça ? C\'est mignon.', 'Nils Ferrand. My grandfather won here, my father too. You came from karting, right? That\'s cute.') },
    { w: 'hero', ask: [
      { t: HT('Et toi, tu viens de ta famille.', 'And you came from your family.'), fx: { nils: -1, riv: 0, flag: 'nils_cheek' }, then: [{ w: 'nils', t: HT('Exact. Et ma famille gagne.', 'Exactly. And my family wins.') }] },
      { t: HT('On se verra sur la piste.', 'See you on track.'), fx: { nils: 1 }, then: [{ w: 'nils', t: HT('Sur la piste, je ne vois que mes rétroviseurs. Mais d\'accord.', 'On track, I only see my mirrors. But fine.') }] }
    ] },
    { w: 'claire', at: 'bureau', t: HT('Douze manches, des grands ovales, un roval et deux passages au Superspeedway. Objectif : {goals}.', 'Twelve rounds, big ovals, a roval and two trips to the Superspeedway. Target: {goals}.') }
  ] },
  { id: 'a4_speed', k: 'a4', on: 'pre', r: 5, at: 'speedway', cards: [
    { t: HT('Superspeedway. Des lignes droites interminables, des virages relevés à douze degrés, et le compteur qui ne s\'arrête plus de monter.', 'Superspeedway. Endless straights, corners banked at twelve degrees, and a speedometer that never stops climbing.') },
    { w: 'sam', t: HT('Ici, sans personne devant toi, la voiture se traîne. Dans le peloton, pare-chocs contre pare-chocs, elle vole. L\'aspiration, c\'est la course.', 'Here, with nobody ahead of you, the truck crawls. In the pack, bumper to bumper, it flies. The draft is the race.') },
    { w: 'sam', t: HT('Le plus dur, c\'est de rester dans la file. Tu vas avoir envie de sortir. Attends.', 'The hardest part is staying in line. You\'ll want to pull out. Wait.') },
    { w: 'hero', ask: [
      { t: HT('Je reste dans le peloton jusqu\'à la fin.', 'I stay in the pack until the end.'), fx: { flag: 'tip_pack', sam: 1 }, then: [{ w: 'sam', t: HT('Parfait. Je te dirai quand sortir.', 'Perfect. I\'ll tell you when to pull out.') }] },
      { t: HT('Je vais chercher la tête tout de suite.', 'I\'m going for the lead straight away.'), fx: { rep: 1, flag: 'pack_attack' }, then: [{ w: 'sam', t: HT('Alors emmène quelqu\'un avec toi. Sans aide, tu vas reculer.', 'Then take someone with you. Without help, you\'ll go backwards.') }] }
    ] }
  ] },
  { id: 'a4_speed2', k: 'a4', on: 'post', r: 5, at: 'speedway', cards: [
    { t: HT('Dans la ligne droite opposée, le compteur affiche un chiffre que tu n\'avais jamais vu. Tes mains l\'ont senti avant tes yeux.', 'On the back straight, the dash shows a number you\'d never seen. Your hands felt it before your eyes did.') },
    { w: 'sam', t: HT('Bienvenue dans le monde des grands ovales. Ça ne s\'oublie pas.', 'Welcome to the world of big ovals. You don\'t forget it.') }
  ] },
  { id: 'a4_lou', k: 'a4', on: 'post', r: 8, at: 'bureau', cards: [
    { w: 'lou', t: HT('Lou Mercier. Je couvre les ovales, maintenant : j\'ai eu une promotion. Une question : Nils Ferrand dit que tu as eu de la chance cette saison.', 'Lou Mercier. I cover ovals now: I got promoted. One question: Nils Ferrand says you\'ve been lucky this season.') },
    { w: 'hero', ask: [
      { t: HT('Il a peut-être raison. Je travaille pour qu\'il ait tort.', 'Maybe he\'s right. I\'m working to make him wrong.'), fx: { rep: 1, nils: 1 }, then: [{ w: 'lou', t: HT('Je la mets en titre, celle-là.', 'That one\'s my headline.') }] },
      { t: HT('Sa chance dort dans son garage. Elle s\'appelle papa.', 'His luck sleeps in his garage. It\'s called Dad.'), fx: { rep: 2, nils: -1, riv: 0 }, then: [{ w: 'lou', t: HT('Je la mets en titre aussi. Il ne va pas aimer.', 'That one\'s a headline too. He won\'t like it.') }] }
    ] }
  ] },

  /* ===== A5 · Stock-car ===== */
  { id: 'a5r_new', k: 'a5r', on: 'pre', r: 1, at: 'garage', cards: [
    { t: HT('Vingt ans. La stock-car : presque cinq mètres, un V8 qui vibre jusque dans les dents, des sponsors partout et un numéro sur le toit.', 'Twenty. The stock car: almost five metres, a V8 that vibrates into your teeth, sponsors everywhere and a number on the roof.') },
    { if: (st) => st.team === 'aubry', w: 'marcel', t: HT('Je n\'avais plus construit de stock-car depuis trente ans. Elle est un peu vieille école. Moi aussi.', 'I hadn\'t built a stock car in thirty years. She\'s a bit old school. So am I.') },
    { if: (st) => st.team === 'varenne', w: 'helene', t: HT('Hélène Varenne. Ici, on gagne proprement ou on ne gagne pas. La voiture est en ordre, l\'équipe aussi. Et toi ?', 'Hélène Varenne. Here, we win clean or we don\'t win. The car is ready, the team too. Are you?') },
    { w: 'sam', t: HT('Les courses sont coupées en manches : des points aux dix premiers à chaque fin de manche. Même une mauvaise course peut rapporter.', 'Races are split into stages: points for the top ten at the end of each stage. Even a bad race can pay.') },
    { w: 'claire', t: HT('Division Régionale. Objectif : {goals}. Les premiers montent en Nationale.', 'Regional division. Target: {goals}. The top finishers move up to National.') }
  ] },
  { id: 'a5r_odile', k: 'a5r', on: 'post', r: 6, at: 'ovale', cards: [
    { t: HT('Dans les stands, une silhouette en bleu de travail regarde ta voiture de près, très près, comme on regarde un kart.', 'In the pits, a figure in blue overalls looks at your car closely, very closely, the way you look at a kart.') },
    { w: 'odile', t: HT('C\'est gros. C\'est lourd. C\'est bruyant. Ça me plaît.', 'It\'s big. It\'s heavy. It\'s loud. I like it.') },
    { w: 'odile', t: HT('Tu freines toujours tard. Marcel a raison : ici, ça s\'appelle du courage. Ne le perds pas.', 'You still brake late. Marcel is right: here, that\'s called courage. Don\'t lose it.'), fx: { odile: 1 } }
  ] },
  { id: 'a5n_new', k: 'a5n', on: 'pre', r: 1, at: 'speedway', cards: [
    { t: HT('Division Nationale. Vingt-deux voitures, quatorze manches, et des tribunes qui ne sont plus jamais vides.', 'National division. Twenty-two cars, fourteen rounds, and stands that are never empty anymore.') },
    { w: 'nils', t: HT('Toi encore. Tu sais que dans ma famille, on ne perd pas deux saisons de suite contre la même personne ?', 'You again. You know that in my family we don\'t lose two seasons in a row to the same person?') },
    { w: 'claire', t: HT('Objectif : {goals}. Les premiers montent en Élite. Je n\'ai pas besoin de te dire ce que ça veut dire.', 'Target: {goals}. The top finishers go to the Elite. I don\'t need to tell you what that means.') }
  ] },
  { id: 'a5n_teo', k: 'a5n', on: 'post', r: 4, at: 'maison', cards: [
    { w: 'teo', t: HT('J\'ai regardé ta course. Vingt-deux voitures à trente centimètres les unes des autres. C\'est de la folie.', 'I watched your race. Twenty-two cars thirty centimetres apart. That\'s madness.') },
    { w: 'teo', t: HT('Moi, je teste en Grand Prix la semaine prochaine. Si je suis pris, on ne se verra plus que de loin.', 'I\'m testing in Grand Prix next week. If they take me, we\'ll only see each other from a distance.') },
    { w: 'hero', ask: [
      { t: HT('Tu seras pris. Je le sais.', 'They\'ll take you. I know it.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('… Tu dis ça pour être gentil.', '…You\'re saying that to be nice.') }, { w: 'hero', t: HT('Non. Je le dis parce que tu freines bien.', 'No. I\'m saying it because you brake well.') }] },
      { t: HT('De loin, je te verrai quand même derrière.', 'From a distance, I\'ll still see you behind me.'), fx: { riv: 1 }, then: [{ w: 'teo', t: HT('Il faudrait une course pour ça. Rien qu\'une.', 'That would take a race. Just one.') }] }
    ] }
  ] },
  { id: 'a5n_crash', k: 'a5n', on: 'post', r: 9, at: 'garage', cards: [
    { t: HT('Un accrochage à pleine vitesse dans le troisième virage. Ta voiture revient sur le plateau, en accordéon. Tu en sors sur tes deux jambes.', 'A full-speed tangle in turn three. Your car comes back on the trailer, folded like an accordion. You walk away on your own two feet.') },
    { w: 'marcel', t: HT('La voiture, on la refait. Toi, on ne peut pas. Tu dors ce soir, on s\'occupe du reste.', 'The car, we rebuild. You, we can\'t. You sleep tonight, we handle the rest.') },
    { w: 'hero', ask: [
      { t: HT('Je reste avec vous au garage.', 'I\'m staying with you at the garage.'), fx: { marcel: 1, team: 1 }, then: [{ t: HT('Trois heures du matin. Marcel soude, Sam aligne, tu tiens la lampe. Personne ne parle. La voiture repart à l\'aube.', 'Three in the morning. Marcel welds, Sam aligns, you hold the lamp. Nobody talks. The car is back together at dawn.') }] },
      { t: HT('D\'accord. Je dors.', 'Okay. I\'ll sleep.'), fx: { sam: 1 }, then: [{ w: 'sam', t: HT('Sage décision. On te réveillera avec du café. Le mauvais.', 'Wise move. We\'ll wake you with coffee. The bad kind.') }] }
    ] }
  ] },
  { id: 'a5e_new', k: 'a5e', on: 'pre', r: 1, at: 'speedway', cards: [
    { t: HT('L\'Élite. Les meilleures voitures, les meilleurs pilotes, des caméras partout. Ton portrait est sur l\'affiche, en petit, dans un coin.', 'The Elite. The best cars, the best drivers, cameras everywhere. Your face is on the poster, small, in a corner.') },
    { w: 'claire', t: HT('Seize manches. Après la douzième, les huit premiers entrent en phase finale : tout le monde repart à mille points, plus dix par victoire. Quatre manches pour le titre.', 'Sixteen rounds. After the twelfth, the top eight enter the playoffs: everyone resets to a thousand points, plus ten per win. Four rounds for the title.') },
    { w: 'marcel', t: HT('Objectif : {goals}. Moi, je veux juste te voir dans les huit. Le reste, c\'est du bonus.', 'Target: {goals}. Me, I just want to see you in the eight. The rest is a bonus.') },
    { w: 'nils', t: HT('L\'Élite, c\'est chez moi. Bienvenue. Ne touche à rien.', 'The Elite is my home. Welcome. Don\'t touch anything.') }
  ] },
  { id: 'a5e_po', k: 'a5e', on: 'post', r: 12, at: 'speedway', cards: [
    { if: (st) => { const c = Hist.careerOf(st); return !!c && Career.rankOf(c, 0) <= 8; }, w: 'claire', t: HT('Tu es dans les huit. La phase finale commence. Tout le monde repart à égalité, ou presque : tes victoires valent dix points d\'avance chacune.', 'You\'re in the eight. The playoffs begin. Everyone restarts level, or nearly: each of your wins is worth a ten-point head start.') },
    { if: (st) => { const c = Hist.careerOf(st); return !c || Career.rankOf(c, 0) > 8; }, w: 'claire', t: HT('Pas dans les huit. La phase finale se jouera sans toi. Il reste quatre manches pour gagner des courses, et pour leur gâcher la fête.', 'Not in the eight. The playoffs will go on without you. Four rounds left to win races, and to spoil their party.') },
    { w: 'sam', t: HT('Quatre manches. On ne change rien à la voiture. On change juste d\'humeur.', 'Four rounds. We don\'t change the car. We just change the mood.') }
  ] },
  { id: 'a5e_last', k: 'a5e', on: 'grid', r: 16, at: 'speedway', cards: [
    { t: HT('Dernière manche de l\'Élite. Le soleil descend sur le Superspeedway. Quarante mille personnes, et la même question dans toutes les têtes.', 'Last round of the Elite. The sun is setting over the Superspeedway. Forty thousand people, and the same question on every mind.') },
    { w: 'marcel', t: HT('Fais la course que tu sais faire. Le titre, il viendra ou il ne viendra pas. La course, elle, est à toi.', 'Run the race you know how to run. The title will come or it won\'t. The race is yours.') }
  ] },

  /* ===== rebond sur la voie ===== */
  { id: 'reb_o', k: '*o', on: 'pre', r: 1, again: 1, at: 'garage', if: (st) => st.att > 0, cards: [
    { w: 'marcel', t: HT('Une saison de plus dans la même catégorie. L\'objectif est plus doux : {goals}. Ce n\'est pas un retour en arrière, c\'est un élan.', 'One more season in the same category. The target is gentler: {goals}. It\'s not a step back, it\'s a run-up.') },
    { w: 'sam', t: HT('Même voiture. J\'ai refait tout ce qui grinçait. Sauf Marcel.', 'Same car. I fixed everything that creaked. Except Marcel.') }
  ] },

  /* ===== la Coupe des Champions et la fin de la voie ===== */
  { id: 'ofin_a', k: 'ofin', on: 'go', at: 'speedway', cards: [
    { t: HT('Fin de saison. La Coupe des Champions, sur invitation, au Super-ovale géant. De nuit. Vingt-deux voitures, les meilleurs pilotes de toutes les catégories.', 'End of season. The Champions\' Cup, by invitation only, at the Giant Super-Oval. At night. Twenty-two cars, the best drivers from every category.') },
    { w: 'teo', t: HT('Surprise. Ils invitent aussi un pilote de monoplace. Rien qu\'un. Devine qui.', 'Surprise. They invite one single-seater driver too. Just one. Guess who.') },
    { if: (st) => st.rel.teo >= 2, w: 'teo', t: HT('Je suis venu pour toi, en vrai. Mais ne le dis pas aux journalistes.', 'I came for you, really. But don\'t tell the journalists.') },
    { w: 'hero', ask: [
      { t: HT('Bienvenue chez moi.', 'Welcome to my place.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('C\'est grand, chez toi. Et ça tourne toujours du même côté.', 'Your place is big. And it always turns the same way.') }] },
      { t: HT('Tu vas apprendre à tourner à gauche.', 'You\'re about to learn how to turn left.'), fx: { riv: 1 }, then: [{ w: 'teo', t: HT('J\'ai appris à freiner. Tourner, c\'est plus facile.', 'I learned to brake. Turning is easier.') }] }
    ] },
    { w: 'marcel', t: HT('Plus d\'une minute par tour, vingt-deux voitures. Reste dans le peloton jusqu\'aux cinq derniers tours. Après, fais ce que tu veux.', 'Over a minute a lap, twenty-two cars. Stay in the pack until the last five laps. After that, do what you like.') }
  ] },
  { id: 'ofin_b', k: 'ofin', on: 'go', at: 'gala', cards: [
    { if: (st) => !!st.flags.f_win, t: HT('Tu gagnes la Coupe des Champions. Le feu d\'artifice part au moment où tu passes le damier, comme si quelqu\'un l\'avait su avant toi.', 'You win the Champions\' Cup. The fireworks go off as you cross the line, as if someone knew before you did.') },
    { if: (st) => !st.flags.f_win, t: HT('Le damier tombe. Les feux d\'artifice partent pour un autre. Dans les stands, ton équipe applaudit quand même. Fort.', 'The chequered flag falls. The fireworks go off for someone else. In the pits, your team cheers anyway. Loudly.') },
    { if: (st) => !!st.flags.f_teo, w: 'teo', t: HT('Bon. Tu tournes à gauche mieux que moi. Pour l\'instant. Un jour, viens sur un circuit avec des virages à droite.', 'Fine. You turn left better than I do. For now. Some day, come to a track with right-hand corners.') },
    { if: (st) => !st.flags.f_teo, w: 'teo', t: HT('Devant toi, chez toi. Je ne m\'en lasserai pas. Mais tu m\'as fait transpirer.', 'Ahead of you, at your place. I\'ll never get tired of it. But you made me sweat.') },
    { w: 'marcel', t: HT('Il y a dix ans, tu avais un casque trop grand. Maintenant, il te va. C\'est tout ce que je voulais voir.', 'Ten years ago your helmet was too big. Now it fits. That\'s all I wanted to see.') },
    { w: 'odile', t: HT('Tu as choisi l\'ovale. C\'était la bonne route. Et le bon casque.', 'You chose ovals. It was the right road. And the right helmet.') },
    { t: HT('Fin de la voie Ovale.', 'End of the Oval path.') }
  ] }
);
/* la radio de la voie remplace celle du karting (moteur : HIST_RADIO.go et lastLap) dans les manches d'une voie */

/* ---------- bilans de fin de saison ---------- */
Object.assign(HIST_END, {
  a1: {
    ok: [{ w: 'marcel', t: HT('{rank} au championnat. Objectif rempli. Tu as appris à lire la poussière. L\'an prochain, on passe aux choses lourdes.', '{rank} in the championship. Target met. You\'ve learned to read the dust. Next year, we move to the heavy stuff.') }],
    title: [{ t: HT('Titre des Ovales Courts. Le trophée est une roue de Legends peinte en or. Marcel la visse au mur du garage.', 'Short Oval Champion. The trophy is a Legends wheel painted gold. Marcel screws it to the garage wall.') }, { w: 'vic', t: HT('Vingt ans que je cours ici. De tous les gamins du karting, tu es la première personne qui reste. Bravo.', 'Twenty years racing here. You\'re the first karting kid who stayed. Well done.') }],
    fail: [{ w: 'marcel', t: HT('Pas cette fois. On refait une saison en Legends. Les ovales courts, ça s\'apprend en tournant.', 'Not this time. Another season in Legends. Short ovals are learned by lapping them.') }],
    forced: [{ w: 'marcel', t: HT('Tu n\'as pas rempli l\'objectif, mais tu as progressé. Les late models te prendront quand même.', 'You didn\'t meet the target, but you got better. Late models will take you anyway.') }]
  },
  a2: {
    ok: [{ w: 'marcel', t: HT('{rank} en late models, et une victoire. Les grandes équipes commencent à appeler Claire.', '{rank} in late models, with a win. The big teams are starting to call Claire.') }],
    title: [{ t: HT('Titre des Late models. Vic Lacombe vient serrer la main de Marcel. Ils ne s\'étaient pas parlé depuis douze ans.', 'Late Model Champion. Vic Lacombe comes to shake Marcel\'s hand. They hadn\'t spoken in twelve years.') }],
    fail: [{ w: 'marcel', t: HT('Encore une saison en late models. Cette fois, c\'est toi qui pousses aux relances.', 'Another season in late models. This time, you do the pushing on restarts.') }],
    forced: [{ w: 'claire', t: HT('Pas d\'objectif rempli, mais une équipe de camions veut quand même te voir. Ils aiment ton courage.', 'No target met, but a truck team still wants to see you. They like your nerve.') }]
  },
  a4: {
    ok: [{ w: 'sam', t: HT('{rank} chez les camions. Une tonne et demie, et tu les as fait danser. La stock-car t\'attend.', '{rank} in trucks. A tonne and a half, and you made them dance. The stock car is waiting.') }],
    title: [{ t: HT('Titre des Camions. On te remet un trophée en forme de calandre. Il est plus lourd que toi.', 'Truck Champion. They hand you a trophy shaped like a grille. It\'s heavier than you are.') }],
    fail: [{ w: 'sam', t: HT('Une saison de plus en camion. On a compris la voiture. Maintenant, on va la faire gagner.', 'One more season in trucks. We understand the vehicle now. Now we make it win.') }],
    forced: [{ w: 'claire', t: HT('L\'objectif n\'y est pas, mais une écurie de stock-car prend le pari. Ne la fais pas regretter.', 'The target wasn\'t met, but a stock car team is taking the bet. Don\'t make them regret it.') }]
  },
  a5r: {
    ok: [{ w: 'claire', t: HT('{rank} en Régionale. Montée en Nationale. Les contrats ont un zéro de plus.', '{rank} in the Regional. Promoted to National. The contracts have an extra zero.') }],
    title: [{ t: HT('Titre de la Régionale. Ton numéro est peint sur le mur du garage, sous la roue dorée.', 'Regional Champion. Your number is painted on the garage wall, under the golden wheel.') }],
    fail: [{ w: 'marcel', t: HT('La Régionale encore une fois. Ce n\'est pas grave : les meilleurs y passent deux ans.', 'The Regional once more. It\'s fine: the best spend two years there.') }],
    forced: [{ w: 'claire', t: HT('Pas dans les premiers, mais la Nationale a une place libre. Je l\'ai prise pour toi.', 'Not in the top, but the National has a spare seat. I took it for you.') }]
  },
  a5n: {
    ok: [{ w: 'claire', t: HT('{rank} en Nationale. L\'Élite, c\'est la saison prochaine. Achète un costume pour les photos.', '{rank} in the National. The Elite is next season. Buy a suit for the photos.') }],
    title: [{ t: HT('Titre de la Nationale. Nils Ferrand te serre la main sans un mot. Pour lui, c\'est un discours.', 'National Champion. Nils Ferrand shakes your hand without a word. For him, that\'s a speech.') }],
    fail: [{ w: 'marcel', t: HT('On refait la Nationale. L\'Élite ne s\'envolera pas.', 'We run the National again. The Elite isn\'t going anywhere.') }],
    forced: [{ w: 'claire', t: HT('L\'Élite te fait une place. Pas parce que tu as gagné, parce que les gens viennent te voir.', 'The Elite is making room for you. Not because you won, because people come to watch you.') }]
  },
  a5e: {
    ok: [{ w: 'marcel', t: HT('{rank} en Élite. Dans les meilleurs, dans la catégorie reine. Je n\'ai rien d\'autre à t\'apprendre. Enfin, presque.', '{rank} in the Elite. Among the best, in the top category. I have nothing left to teach you. Well, almost.') }],
    title: [{ t: HT('Titre de l\'Élite, celui de la phase finale. Marcel pleure, et dit que c\'est la fumée des pneus.', 'Elite Champion. The playoff title. Marcel cries, and says it\'s the tyre smoke.') }],
    fail: [{ w: 'marcel', t: HT('L\'Élite, c\'est dur. On recommence la saison. Cette fois, tu sais où sont les murs.', 'The Elite is hard. We run the season again. This time you know where the walls are.') }],
    forced: [{ w: 'claire', t: HT('Pas d\'objectif, mais une invitation : la Coupe des Champions. Les organisateurs te veulent sur la grille.', 'No target met, but an invitation: the Champions\' Cup. The organisers want you on the grid.') }]
  }
});

/* ---------- messages (boîte du QG) ---------- */
Object.assign(HIST_MAIL, {
  a1: ['Marcel Aubry', HT('Ovales courts', 'Short ovals'), HT('Dix manches en Legends, finale de nuit à Vieux béton. Rendez-vous au garage à sept heures. Apporte des gants.', 'Ten rounds in Legends, night final at Old Concrete. Garage at seven. Bring gloves.')],
  a2: ['Claire Dumas', HT('Late models', 'Late models'), HT('Dix manches, des ovales plus grands, des voitures plus lourdes. Les relances se gagnent au pare-chocs.', 'Ten rounds, bigger ovals, heavier cars. Restarts are won with the bumper.')],
  a4: ['Sam', HT('Camions', 'Trucks'), HT('Douze manches, deux au Superspeedway. Une tonne et demie : freine tôt, sors fort, et reste dans l\'aspiration.', 'Twelve rounds, two at the Superspeedway. A tonne and a half: brake early, exit hard, stay in the draft.')],
  a5r: ['Claire Dumas', HT('Stock-car · Régionale', 'Stock car · Regional'), HT('Douze manches, courses en manches avec points. Les premiers montent en Nationale.', 'Twelve rounds, stage racing with points. The top finishers move up to National.')],
  a5n: ['Claire Dumas', HT('Stock-car · Nationale', 'Stock car · National'), HT('Quatorze manches. Les premiers montent en Élite. Les sponsors regardent.', 'Fourteen rounds. The top finishers move up to the Elite. Sponsors are watching.')],
  a5e: ['Claire Dumas', HT('Stock-car · Élite', 'Stock car · Elite'), HT('Seize manches, phase finale après la douzième : huit pilotes, mille points chacun, dix de plus par victoire.', 'Sixteen rounds, playoffs after the twelfth: eight drivers, a thousand points each, ten more per win.')]
});

/* ---------- trophées de la voie (plan §10) ---------- */
const HIST_ACH_O = [
  ['h_oval', HT('Cœur d\'ovale', 'Oval heart'), HT('Choisir la voie Ovale dans l\'histoire.', 'Choose the Oval path in the story.')],
  ['h_osc', HT('Sous les projecteurs', 'Under the lights'), HT('Gagner le Championnat des Ovales Courts.', 'Win the Short Oval Championship.')],
  ['h_steps', HT('Marche franchie', 'Step by step'), HT('Courir dans 5 catégories dans l\'histoire.', 'Race in 5 categories in the story.')],
  ['h_rebond', HT('Rebond', 'Bounce back'), HT('Remplir un objectif après une saison de rebond.', 'Meet a target after a comeback season.')],
  ['h_retro', HT('Retrouvailles', 'Reunion'), HT('Battre Téo dans la course de retrouvailles.', 'Beat Téo in the reunion race.')],
  ['h_po', HT('Phase finale', 'Playoffs'), HT('Gagner la phase finale de l\'Élite en stock-car.', 'Win the Elite stock car playoffs.')]
];
for (const [id, name, desc] of HIST_ACH_O) { ACH.push({ id, name, desc, ok: (m) => !!(m.sflags && m.sflags[id]) }); ACH_META[id] = ['story', id === 'h_po' || id === 'h_osc' ? 3 : 2]; }
HIST_ACH.push(...HIST_ACH_O);

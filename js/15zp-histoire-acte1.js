'use strict';
/* =====================================================================
   15zp. HISTOIRE · ACTE 1, LE KARTING (plan 2027, lot 6) : DONNÉES SEULEMENT, aucun code de jeu.
   Personnages et portraits, lieux, manches, les trois saisons de karting et la coupe sur glace, objectifs,
   scènes (cartes, choix, effets), messages et trophées. Le moteur qui les lit est 15zq-histoire.js.
   Les deux langues sont écrites ensemble : HT('français', 'english') renvoie le français (la clé de T(), comme partout
   dans le jeu) et range l'anglais dans le dictionnaire. Charte : tutoiement, phrases courtes, aucun accord de genre
   pour le pilote, aucune marque réelle (le contrôle automatique est dans tools/harness/story.js).
   ===================================================================== */
const HT = (fr, en) => { if (en) I18N.en[fr] = en; return fr; };

/* ---------- personnages : nom, rôle, visage (le portrait est dessiné par le moteur) ---------- */
const HIST_WHO = {
  odile: { n: 'Odile Marchal', r: HT('Préparatrice, ton premier mentor', 'Race mechanic, your first mentor'), f: { skin: '#c99a7a', hair: '#a7a39c', hs: 'bun', top: '#2f5d9b', acc: 'glasses', age: 1 } },
  teo: { n: 'Téo Brandt', r: HT('Fils du concessionnaire', 'The car dealer\'s son'), f: { skin: '#f0c9a8', hair: '#e2b13c', hs: 'swept', top: '#c99a12', acc: '' } },
  sam: { n: 'Sam', r: HT('Mécanicien du club', 'Club mechanic'), f: { skin: '#8d5a3b', hair: '#1d1d1d', hs: 'short', top: '#3d4048', acc: 'headset' } },
  fam: { n: HT('À la maison', 'At home'), r: '', f: { skin: '#e2b08c', hair: '#5a3a22', hs: 'long', top: '#7a4a6a', acc: '' } },
  brandt: { n: HT('Monsieur Brandt', 'Mr Brandt'), r: HT('Concessionnaire, le père de Téo', 'Car dealer, Téo\'s father'), f: { skin: '#e8bd98', hair: '#d8b060', hs: 'swept', top: '#15171c', acc: '' } },
  pere: { n: HT('Papa', 'Dad'), r: '', f: { skin: '#e2b08c', hair: '#5a3a22', hs: 'short', top: '#3d5a80', acc: '' } },
  lou: { n: 'Lou Mercier', r: HT('Journaliste', 'Journalist'), f: { skin: '#d8a982', hair: '#b4462a', hs: 'bob', top: '#2b6b55', acc: 'glasses' } },
  marcel: { n: 'Marcel Aubry', r: HT('Garage d\'ovale', 'Oval racing garage'), f: { skin: '#c48a64', hair: '#e8e8e8', hs: 'cap', top: '#8a2b1f', acc: 'mous', age: 1 } },
  ines: { n: 'Inès Rocher', r: HT('Ingénieure de monoplaces', 'Single-seater engineer'), f: { skin: '#a8714f', hair: '#2a1a12', hs: 'tied', top: '#555b66', acc: '' } }
};
/* ---------- lieux des scènes : deux teintes de fond (haut, bas) ---------- */
const HIST_AT = {
  tilleuls: ['#2f4a3c', '#9fb7a2'], arena: ['#2b3346', '#8e9ab3'], vignes: ['#5b3d24', '#d9b779'], plage: ['#1f5470', '#e9d7a8'],
  docks: ['#070b16', '#25344f'], valmont: ['#28405e', '#a9bdd2'], lac: ['#7f93a6', '#eef3f7'], maison: ['#4a2f24', '#c98f5f'], gala: ['#2a1730', '#c79a3c'], aube: ['#32456e', '#e0a07a'], chezteo: ['#4f86c4', '#f2dcb8']
};
/* noms affichés des lieux qui ne sont pas une manche ; les voies y ajoutent les leurs */
const HIST_PLACES = { aube: HT('Les Tilleuls, six heures du matin', 'Les Tilleuls, six in the morning'), chezteo: HT('Chez Téo', 'At Téo\'s') };
/* ---------- manches : circuits de karting déjà dans le jeu (05j-karts.js) ---------- */
const HIST_VEN = {
  tilleuls: { track: 'kart2', at: 'tilleuls', name: HT('Les Tilleuls', 'Les Tilleuls'), sky: 'day', weather: { rainP: 0.2, windMax: 3, temp: 17 }, note: HT('Le karting du club · virages serrés sous les arbres', 'The club circuit · tight corners under the trees') },
  arena: { track: 'kart1', at: 'arena', name: 'Kart Arena', sky: 'day', weather: { rainP: 0.15, windMax: 3, temp: 19 }, note: HT('Le kartodrome de la ville · enchaînements serrés', 'The town kart track · tight sequences') },
  vignes: { track: 'kart3', at: 'vignes', name: HT('Les Vignes', 'Les Vignes'), sky: 'golden', weather: { rainP: 0.15, windMax: 3, temp: 23 }, note: HT('Entre les rangs de vigne · bosses et épingles', 'Between the vine rows · bumps and hairpins') },
  plage: { track: 'kart4', at: 'plage', name: HT('Plage des Mouettes', 'Plage des Mouettes'), sky: 'day', weather: { rainP: 0.1, windMax: 6, temp: 26 }, note: HT('Au bord de la mer · sable et vent de travers', 'By the sea · sand and crosswind') },
  docks: { track: 'kart5', at: 'docks', name: HT('Les Docks, de nuit', 'The Docks, at night'), sky: 'night', tone: 'night', weather: { rainP: 0.25, windMax: 4, temp: 16 }, note: HT('De nuit, entre les conteneurs · angles droits', 'At night, between the containers · right angles') },
  valmont: { track: 'kart6', at: 'valmont', name: 'Valmont', sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 21 }, note: HT('Le grand tracé international', 'The big international layout') },
  lac: { track: 'kart7', at: 'lac', name: HT('Lac Blanc', 'Lac Blanc'), sky: 'grey', weather: { rainP: 0, windMax: 3, temp: -6 }, grip: 1, wear: 0.9, note: HT('Sur la glace · pneus à clous, tout en glisse', 'On ice · studded tyres, all sliding') },
  f_club: { track: 'kart4', at: 'plage', fin: 1, name: HT('Grand Prix du Club', 'Club Grand Prix'), sky: 'golden', weather: { rainP: 0.1, windMax: 6, temp: 24 }, note: HT('Finale · points ×1,5', 'Final · points ×1.5') },
  f_reg: { track: 'kart6', at: 'valmont', fin: 1, name: HT('Finale régionale de Valmont', 'Valmont Regional Final'), sky: 'golden', weather: { rainP: 0.15, windMax: 4, temp: 22 }, note: HT('Finale · points ×1,5', 'Final · points ×1.5') },
  f_nat: { track: 'kart6', at: 'valmont', fin: 1, name: HT('Finale nationale de Valmont', 'Valmont National Final'), sky: 'dusk', weather: { rainP: 0.15, windMax: 4, temp: 20 }, note: HT('Finale · points ×1,5', 'Final · points ×1.5') }
};
/* ---------- saisons : plateau, niveau de base des adversaires (0-100, plan §8.5), durée d'une course (s), calendrier,
   licence obtenue après la manche `lic[0]`, objectifs selon la difficulté (0 Découverte, 1 Normal, 2 Exigeant) :
   une liste d'alternatives, chacune une liste de conditions toutes requises (rank : place finale au plus ; teo : manches
   finies devant Téo ; wins : victoires ; pods : podiums) ---------- */
const HIST_SEASONS = {
  s1: { t: HT('Coupe du club', 'Club Cup'), age: 12, field: 12, skill: 30, sec: 180, qualy: 0, cal: ['tilleuls', 'arena', 'tilleuls', 'vignes', 'arena', 'f_club'], lic: [1, 1], money: 1200,
    goals: [[[['rank', 8], ['teo', 1]]], [[['rank', 5], ['teo', 2]]], [[['rank', 3], ['teo', 3]]]], next: 's2' },
  s2: { t: HT('Championnat régional', 'Regional Championship'), age: 13, field: 16, skill: 40, sec: 270, qualy: 1, cal: ['vignes', 'plage', 'arena', 'docks', 'tilleuls', 'vignes', 'docks', 'f_reg'], lic: [3, 2], money: 1800,
    goals: [[[['pods', 1], ['rank', 5]]], [[['wins', 1], ['rank', 3]]], [[['wins', 2], ['rank', 2]]]], next: 'ice' },
  ice: { t: HT('Coupe du Lac Blanc', 'Lac Blanc Cup'), age: 13, field: 8, skill: 45, sec: 240, qualy: 0, cal: ['lac', 'lac', 'lac'], lic: null, money: 600, goals: null, next: 's3', side: 1 },
  s3: { t: HT('Championnat national', 'National Championship'), age: 14, field: 20, skill: 55, sec: 390, qualy: 1, cal: ['valmont', 'valmont', 'docks', 'plage', 'vignes', 'valmont', 'docks', 'plage', 'arena', 'f_nat'], lic: [3, 3], money: 2600,
    goals: [[[['rank', 3]], [['wins', 1], ['rank', 5]]], [[['rank', 1]], [['wins', 2], ['rank', 3]]], [[['rank', 1]], [['wins', 3], ['rank', 2]]]], next: 'gala' }
};
const HIST_DIFF = [
  { n: HT('Découverte', 'Discovery'), d: HT('Adversaires plus lents, objectifs assouplis, gains +20 %.', 'Slower rivals, gentler targets, +20% earnings.'), skill: -15, pay: 1.2, phys: 0 },
  { n: HT('Normal', 'Normal'), d: HT('L\'histoire comme elle est écrite. Conduite simulation.', 'The story as written. Simulation driving.'), skill: 0, pay: 1, phys: 1 },
  { n: HT('Exigeant', 'Demanding'), d: HT('Adversaires plus forts, objectifs stricts, gains −10 %. Conduite réaliste.', 'Stronger rivals, strict targets, −10% earnings. Realistic driving.'), skill: 10, pay: 0.9, phys: 2 }
];
const HIST_STAGES = { pro: HT('Prologue', 'Prologue'), s1: HIST_SEASONS.s1.t, s2: HIST_SEASONS.s2.t, ice: HIST_SEASONS.ice.t, s3: HIST_SEASONS.s3.t, gala: HT('Le gala', 'The gala'), wait: HT('Acte 1 terminé', 'Act 1 complete') };
/* phrases des objectifs (le moteur les assemble) */
const HIST_GOALTXT = {
  rank: [HT('finir dans les {n} premiers au championnat', 'finish in the top {n} of the championship'), HT('gagner le championnat', 'win the championship')],
  teo: [HT('battre Téo {x}', 'beat Téo {x}')], wins: [HT('gagner {x}', 'win {x}')], pods: [HT('monter {x} sur le podium', 'finish on the podium {x}')],
  and: HT(' et ', ' and '), or: HT(' ; ou ', '; or ')
};
const HIST_TIMES = [HT('zéro fois', 'zero times'), HT('une fois', 'once'), HT('deux fois', 'twice'), HT('trois fois', 'three times'), HT('quatre fois', 'four times'), HT('cinq fois', 'five times')];
const HIST_RACES = [HT('aucune manche', 'no round'), HT('une manche', 'one round'), HT('deux manches', 'two rounds'), HT('trois manches', 'three rounds'), HT('quatre manches', 'four rounds')];

/* ---------- radio (pendant les courses) ---------- */
const HIST_RADIO = {
  gas: HT('Gaz. Franchement. Il ne va pas s\'envoler.', 'Throttle. Properly. It won\'t take off.'),
  brake: HT('Freine avant le virage, pas dedans. Tout droit, puis tu tournes.', 'Brake before the corner, not in it. Straight first, then turn.'),
  steer: HT('Les mains calmes. Tu tournes doucement, le kart suit.', 'Calm hands. Turn gently, the kart follows.'),
  line: HT('Deuxième tour. Prends toute la largeur : dehors, la corde, dehors.', 'Second lap. Use the whole width: outside, apex, outside.'),
  last: HT('Dernier tour. Propre. Personne ne te chronomètre. Sauf moi.', 'Last lap. Clean. Nobody\'s timing you. Except me.'),
  grass: HT('L\'herbe, c\'est pour les vaches. Reviens sur le goudron.', 'Grass is for cows. Back on the tarmac.'),
  go: [HT('Respire. Regarde le feu, pas les autres.', 'Breathe. Watch the lights, not the others.'), HT('Pneus froids au premier tour. Doucement dans le premier virage.', 'Cold tyres on lap one. Easy into the first corner.'), HT('Le départ, c\'est un tiers de la course. Les deux autres tiers aussi.', 'The start is a third of the race. So are the other two thirds.')],
  lastLap: [HT('Dernier tour.', 'Last lap.'), HT('Dernier tour. Pas de bêtise.', 'Last lap. Nothing silly.')],
  teoAhead: HT('Téo est juste devant. Attends ta chance.', 'Téo is just ahead. Wait for your chance.'),
  teoPassed: HT('Téo derrière toi. Ne te retourne pas.', 'Téo behind you. Don\'t look back.'),
  win: HT('Victoire ! Tu peux crier dans ton casque.', 'Win! You can scream into your helmet.'),
  pact: HT('Le pacte : pas d\'attaque sur Téo avant le dernier tour.', 'The deal: no attacking Téo before the last lap.')
};

/* ---------- scènes ----------
   id ; k : étape (pro, s1, s2, ice, s3, gala, * = toutes) ; on : pre (avant la manche r, au QG), post (après la manche r),
   grid (au moment de lancer la manche r), end (bilan de saison), go (scène appelée par le moteur) ;
   if(st) : condition ; again : rejouée à chaque tentative (saison de rebond) ; at : décor.
   Carte : t (texte) avec w (qui parle ; sans w : narration) ; if(st) ; fx (effets) ; ask : choix [{ t, fx, then:[cartes] }],
   timer (s) et def (choix par défaut à la fin du décompte). Paramètres du texte : {name}, {goals}, {rank}, {wins}, {tw}, {age}, {nr} (nombre de manches).
   Autres paramètres : {nk} (nombre de karts), {next} (piste de la manche qui vient), {fin} (piste de la finale). at : un lieu, ou '@next', '@ici', '@fin' (celui de la vraie manche) ;
   tr, nuit : la scène attend cette piste, la nuit. d : la mise en scène (voir 15zqa-scenes3d.js).
   st.own (posé par Recit.sync) : le joueur court dans sa propre écurie ; certaines cartes ont alors un autre texte. */
const HIST_SCENES = [
  /* ===== prologue ===== */
  { id: 'pro_a', k: 'pro', on: 'go', at: 'tilleuls', cards: [
    { if: (st) => !!st.own, d: { cam: 'arrivee', ev: 'grille', avec: ['odile'] }, t: HT('Samedi, neuf heures quarante. Ta camionnette passe les grilles des Tilleuls. Tu as {age} ans, une écurie à ton nom et l\'impression que tout le monde te regarde.', 'Saturday, nine forty. Your van rolls through the gates of Les Tilleuls. You\'re {age}, you have a team of your own, and you feel like everyone is watching.') },
    { if: (st) => !!st.own, d: { cam: 'large', avec: ['odile'], qui: { odile: { g: 'montre', obj: 'chrono', vers: [1.5, 1, -12] }, h: { g: 'casque_bras', obj: 'casque', vers: 'odile' } } }, t: HT('Une femme en bleu de travail chronomètre les karts du club. Elle regarde ton blason, puis toi. Elle ne sourit pas.', 'A woman in blue overalls is timing the club karts. She looks at your crest, then at you. She doesn\'t smile.') },
    { if: (st) => !!st.own, w: 'odile', d: { cam: 'epaule', g: 'hanches', v: { fronce: 0.25, haut: 0.1 } }, t: HT('Toi, l\'écurie toute neuve. Mentonnière serrée.', 'You. The brand new team. Strap tight.') },
    { if: (st) => !st.own, d: { cam: 'arrivee', ev: 'grille', avec: ['odile'] }, t: HT('Samedi, neuf heures quarante. Les grilles des Tilleuls s\'ouvrent. Tu as {age} ans, un casque trop grand et l\'impression que tout le monde te regarde.', 'Saturday, nine forty. The gates of Les Tilleuls swing open. You\'re {age}, your helmet is too big, and you feel like everyone is watching.') },
    { if: (st) => !st.own, d: { cam: 'large', avec: ['odile'], qui: { odile: { g: 'montre', obj: 'chrono', vers: [1.5, 1, -12] }, h: { g: 'casque_bras', obj: 'casque', vers: 'odile' } } }, t: HT('Une femme en bleu de travail chronomètre les karts de location. Elle lève à peine les yeux.', 'A woman in blue overalls is timing the rental karts. She barely looks up.') },
    { if: (st) => !st.own, w: 'odile', d: { cam: 'epaule', g: 'hanches', v: { fronce: 0.25, haut: 0.1 } }, t: HT('Toi, le nouveau casque. Mentonnière serrée.', 'You. The new helmet. Strap tight.') },
    { w: 'odile', d: { cam: 'gros', g: 'parle', v: { sourire: 0.1, haut: 0.15 } }, t: HT('Le kart ne fait pas de miracles : il fait ce que tu lui demandes. Tu me fais trois tours, sans te presser.', 'The kart doesn\'t do miracles. It does what you ask it to. Give me three laps. No rush.') },
    { d: { cam: 'piste', ev: 'passage', avec: ['odile'] }, t: HT('Trois tours. Le volant tremble, la piste monte dans les bras. Tu oublies que quelqu\'un regarde.', 'Three laps. The wheel shakes, the track climbs into your arms. You forget anyone is watching.') }
  ] },
  { id: 'pro_b', k: 'pro', on: 'go', at: 'tilleuls', cards: [
    { w: 'odile', d: { cam: 'deux', g: 'montre', obj: 'chrono', v: { sourire: 0.25, haut: 0.2 }, qui: { h: { g: 'casque_bras', obj: 'casque' } } }, t: HT('Pas mal. Tu as freiné trop tôt partout, mais tu as freiné. C\'est déjà plus que certains.', 'Not bad. You braked too early everywhere, but you braked. That\'s more than some.') },
    { d: { cam: 'reac:teo', avec: ['odile', 'teo'], qui: { teo: { g: 'casque_bras', obj: 'casque', vers: 'h', v: { sourire: 0.55, haut: 0.2 } }, h: { vers: 'teo' }, odile: { obj: '' } } }, t: HT('Un garçon au casque doré s\'arrête à côté de toi. Sa combinaison a encore les plis du magasin.', 'A boy with a gold helmet pulls up next to you. His race suit still has the shop creases.') },
    { w: 'teo', d: { cam: 'deux', g: 'casque_bras', v: { sourire: 0.6, haut: 0.3 }, qui: { h: { vers: 'teo' } } }, t: HT('T\'inquiète, on tourne tous en rond au début. Moi, j\'ai commencé à six ans.', 'Don\'t worry, everyone goes round in circles at first. I started at six.') },
    { w: 'hero', ask: [
      { t: HT('Moi, j\'ai l\'intention de gagner.', 'I\'m planning to win.'), fx: { riv: 1, flag: 'p_win' }, then: [{ w: 'teo', d: { g: 'casque_bras', v: { fronce: 0.4, sourire: 0.15 } }, t: HT('On en reparle dans cinq tours.', 'Let\'s talk again in five laps.') }] },
      { t: HT('On verra ça sur la piste.', 'We\'ll see on track.'), fx: { teo: 1, flag: 'p_calm' }, then: [{ w: 'teo', d: { g: 'pouce', obj: '', v: { sourire: 0.6 } }, t: HT('Ça me va.', 'Fine by me.') }] },
      { t: HT('Six ans ? Tu ne devais pas toucher les pédales.', 'Six? You couldn\'t even reach the pedals.'), fx: { riv: 1, odile: 1, flag: 'p_joke' }, then: [{ w: 'odile', d: { cam: 'gros', g: 'pointe', o: { cote: 'R' }, v: { sourire: 0.8, haut: 0.3 } }, t: HT('Elle est bonne. Allez, en grille, les comiques.', 'Good one. Right, to the grid, comedians.') }] }
    ] },
    { w: 'odile', d: { cam: 'epaule', g: 'parle', v: { fronce: 0.2 } }, t: HT('Mini-course. Cinq tours, sept karts. Ne regarde pas Téo. Regarde la piste.', 'Mini race. Five laps, seven karts. Don\'t watch Téo. Watch the track.') },
    { d: { cam: 'piste', ev: 'passage', avec: ['odile', 'teo'] }, t: HT('Cinq tours. Un pare-chocs doré devant toi, et la poussière qu\'il laisse.', 'Five laps. A gold bumper ahead of you, and the dust it leaves behind.') }
  ] },
  { id: 'pro_c', k: 'pro', on: 'go', at: 'tilleuls', cards: [
    { if: (st) => !!st.flags.p_beat, w: 'teo', d: { cam: 'deux', g: 'hausse', v: { fronce: 0.4, triste: 0.2 } }, t: HT('… Coup de chance. Au dernier tour, j\'avais un pneu froid.', '…Lucky. My tyre was cold on the last lap.') },
    { if: (st) => !!st.flags.p_beat, w: 'odile', d: { cam: 'gros', g: 'bras_croises', v: { sourire: 0.7 } }, t: HT('Il a toujours un pneu froid quand il perd.', 'His tyre is always cold when he loses.') },
    { if: (st) => !st.flags.p_beat, d: { cam: 'reac:teo', avec: ['teo', 'odile'], qui: { teo: { g: 'victoire', v: { sourire: 0.9, haut: 0.3 } }, h: { g: 'mains_tete', v: { triste: 0.4 }, vers: 'teo' } } }, t: HT('Téo gagne. Dans le dernier tour, il te reprend une seconde entière. Il le sait, et il le montre.', 'Téo wins. On the last lap he takes a whole second off you. He knows it, and he shows it.') },
    { if: (st) => !st.flags.p_beat, w: 'teo', d: { cam: 'epaule', g: 'pouce', v: { sourire: 0.6 } }, t: HT('Pas mal, pour un premier jour. Reviens quand tu veux.', 'Not bad for a first day. Come back any time.') },
    { if: (st) => !!st.own, w: 'odile', d: { cam: 'gros', g: 'hanches', v: { sourire: 0.25, haut: 0.2 } }, t: HT('Il y a une coupe de club. Ton écurie y a sa place. Viens avec un kart propre et un mécano réveillé.', 'There\'s a club cup. Your team has a place in it. Bring a clean kart and a mechanic who\'s awake.') },
    { if: (st) => !!st.own, w: 'sam', d: { cam: 'deux', g: 'essuie', v: { sourire: 0.5 } }, t: HT('Le kart est propre. Pour le mécano, on verra.', 'The kart is clean. As for the mechanic, we\'ll see.') },
    { if: (st) => !!st.own, w: 'fam', at: 'maison', d: { cam: 'large', avec: ['fam', 'pere'], v: { haut: 0.5, sourire: 0.1 } }, t: HT('L\'essence, les pneus, les engagements… Et c\'est toi qui tiens la caisse, maintenant ?', 'Fuel, tyres, entry fees… And you\'re the one holding the money now?') },
    { if: (st) => !!st.own, at: 'maison', d: { cam: 'deux', avec: ['fam', 'pere'], qui: { fam: { v: { sourire: 0.5 }, vers: 'h' }, h: { v: { sourire: 0.7, haut: 0.4 }, vers: 'fam' }, pere: { v: { sourire: 0.4 }, vers: 'h' } } }, t: HT('Au dîner, on refait les comptes au dos d\'une enveloppe. Ça passe. Tu ne finis pas ton assiette.', 'At dinner, you go over the numbers on the back of an envelope. It works out. You don\'t finish your plate.') },
    { if: (st) => !st.own, w: 'odile', d: { cam: 'gros', g: 'mains_dos', v: { sourire: 0.25, haut: 0.2 } }, t: HT('Il y a une coupe de club cet hiver. Vingt euros la manche. Demande à tes parents.', 'There\'s a club cup this winter. Twenty euros a round. Ask your parents.') },
    { if: (st) => !st.own, w: 'fam', at: 'maison', d: { cam: 'large', avec: ['fam', 'pere'], v: { haut: 0.4, fronce: 0.15 } }, t: HT('Vingt euros la manche. {nr} manches. Plus le casque, qui est trop grand.', 'Twenty euros a round. {nr} rounds. Plus the helmet, which is too big.') },
    { if: (st) => !st.own, w: 'fam', at: 'maison', d: { cam: 'pilote', avec: ['fam', 'pere'], v: { haut: 0.2 }, qui: { h: { v: { haut: 0.7, o: 0.1 }, vers: 'fam' } } }, t: HT('… On en reparle au dîner.', '…We\'ll talk about it over dinner.') },
    { if: (st) => !st.own, at: 'maison', d: { cam: 'deux', avec: ['fam', 'pere'], qui: { fam: { v: { sourire: 0.7 }, vers: 'h' }, h: { v: { sourire: 0.95, haut: 0.5 }, vers: 'fam' }, pere: { v: { sourire: 0.5 }, vers: 'h' } } }, t: HT('Au dîner, on en reparle. C\'est oui. Tu ne finis pas ton assiette.', 'At dinner, you talk about it. It\'s a yes. You don\'t finish your plate.') }
  ] },

  /* ===== S1 · coupe du club ===== */
  { id: 's1_new', k: 's1', on: 'pre', r: 1, at: 'tilleuls', cards: [
    { at: 'aube', d: { cam: 'fourgon', ev: 'portes', avec: ['sam'], qui: { sam: { g: 'poches', p: [0.75, -0.5], vers: [3, 1.4, -2] }, h: { p: [-0.35, -0.35], g: 'boit', vers: [3, 1.4, -2] } } }, t: HT('Dimanche, six heures du matin. Il fait froid. Sam ouvre les portes de la camionnette : des pneus, trois caisses, un thermos.', 'Sunday, six in the morning. It\'s cold. Sam opens the van doors: tyres, three crates, a flask.') },
    { if: (st) => !!st.own, w: 'sam', at: 'aube', d: { cam: 'deux', g: 'boit', v: { sourire: 0.45 } }, t: HT('J\'ai monté ton moteur hier soir. Il tourne rond. Moi, un peu moins.', 'I fitted your engine last night. It runs smoothly. Me, a bit less so.') },
    { if: (st) => !st.own, w: 'sam', at: 'aube', d: { cam: 'deux', g: 'salue', v: { sourire: 0.6, haut: 0.2 } }, t: HT('Salut. Moi, c\'est Sam. Je m\'occupe des karts du club. Donc du tien.', 'Hi. I\'m Sam. I look after the club karts. So, yours.') },
    { if: (st) => !!st.own, d: { cam: 'large', avec: ['sam', 'odile'] }, t: HT('Coupe du club des Tilleuls. {nr} manches. Ta camionnette se gare entre deux camions qui valent dix fois son prix.', 'Les Tilleuls Club Cup. {nr} rounds. Your van parks between two trucks worth ten times as much.') },
    { if: (st) => !st.own, d: { cam: 'atelier', avec: ['sam', 'odile'] }, t: HT('Coupe du club des Tilleuls. {nr} manches, {nk} karts. Ils sentent l\'essence et le vieux caoutchouc.', 'Les Tilleuls Club Cup. {nr} rounds, {nk} karts. They smell of fuel and old rubber.') },
    { w: 'sam', d: { cam: 'epaule', g: 'pointe', o: { cote: 'R' }, v: { sourire: 0.2, haut: 0.2 } }, t: HT('Le chrono, en haut : ton tour en cours. Juste dessous, l\'écart avec ton meilleur tour. Rouge, tu perds du temps. Vert, tu en gagnes.', 'The timer up top: your current lap. Just below, the gap to your best lap. Red, you\'re losing time. Green, you\'re gaining.') },
    { w: 'odile', d: { cam: 'gros', g: 'bras_croises', v: { fronce: 0.2, sourire: 0.15 } }, t: HT('L\'objectif : {goals}. Téo s\'en souviendra.', 'The target: {goals}. Téo will remember.') },
    { w: 'odile', d: { cam: 'deux', g: 'parle', v: { haut: 0.4, sourire: 0.3 } }, t: HT('Un dernier conseil avant ta première manche ? Demande. C\'est gratuit.', 'One last tip before your first round? Ask. It\'s free.') },
    { w: 'hero', ask: [
      { t: HT('Demander à Odile', 'Ask Odile'), fx: { tip: 'odile', odile: 1 }, then: [{ w: 'odile', d: { cam: 'gros', g: 'parle', v: { sourire: 0.3 } }, t: HT('Gonfle tes pneus un poil moins que les autres. Ils chauffent plus vite, tu gagnes de l\'adhérence.', 'Run your tyres a touch softer than the others. They warm up faster: more grip.') }] },
      { t: HT('Demander à Sam', 'Ask Sam'), fx: { tip: 'sam', sam: 1 }, then: [{ w: 'sam', d: { cam: 'gros', g: 'pouce', v: { sourire: 0.4 } }, t: HT('Au départ, regarde le feu, pas les autres. Et sors des virages pleins gaz : ça vaut une demi-seconde.', 'At the start, watch the lights, not the others. And leave every corner flat out: it\'s worth half a second.') }] }
    ] }
  ] },
  { id: 's1_lic', k: 's1', on: 'post', r: 1, at: 'maison', cards: [
    { d: { cam: 'large', avec: ['fam', 'pere'], qui: { h: { g: 'tient_devant', obj: 'licence', v: { sourire: 0.9, haut: 0.4 }, vers: [-0.5, 0.95, 0.1] }, fam: { v: { sourire: 0.8 }, vers: 'h' }, pere: { v: { sourire: 0.6 }, vers: 'h' } } }, t: HT('Ta première manche officielle est dans les livres. Une semaine plus tard, la licence C arrive par la poste. Plastifiée.', 'Your first official round is in the books. A week later, your C licence arrives in the post. Laminated.'), fx: { lic: 1 } },
    { w: 'sam', at: 'tilleuls', d: { cam: 'deux', g: 'telephone', v: { sourire: 0.6 }, qui: { h: { obj: 'licence', g: 'montre' } } }, t: HT('Prends-la en photo. Tout le monde le fait. Moi aussi, à l\'époque.', 'Take a photo of it. Everyone does. I did too, back then.') }
  ] },
  { id: 's1_dinner', k: 's1', on: 'post', r: 3, at: '@ici', cards: [
    { w: 'teo', d: { cam: 'deux', g: 'poches', v: { sourire: 0.45, haut: 0.3 } }, t: HT('Mon père fait un barbecue samedi. Tu viens ? Il y aura des frites. Et mon nouveau kart, dans le garage.', 'My dad\'s doing a barbecue on Saturday. Want to come? There\'ll be chips. And my new kart, in the garage.') },
    { w: 'hero', ask: [
      { t: HT('J\'arrive.', 'I\'m in.'), fx: { teo: 1, flag: 'dinner' }, then: [
        { at: 'chezteo', d: { cam: 'kart', avec: ['teo', 'brandt'] }, t: HT('Le kart de Téo a des jantes dorées. Le garage est plus propre que ta cuisine.', 'Téo\'s kart has gold rims. The garage is cleaner than your kitchen.') },
        { w: 'brandt', at: 'chezteo', d: { cam: 'epaule', avec: ['teo'], g: 'pouce', v: { sourire: 0.7 } }, t: HT('Alors c\'est toi. Mon fils parle beaucoup de toi. Surtout quand il perd.', 'So it\'s you. My son talks about you a lot. Mostly when he loses.') },
        { at: 'chezteo', d: { cam: 'barbecue', avec: ['teo', 'brandt'] }, t: HT('Son père te serre la main comme à un client. Les frites sont bonnes.', 'His dad shakes your hand like you\'re a customer. The chips are good.') }] },
      { t: HT('Samedi, je m\'entraîne.', 'Saturday, I\'m training.'), fx: { form: 1, flag: 'train' }, then: [{ w: 'teo', d: { cam: 'gros', g: 'hausse', v: { haut: 0.6 } }, t: HT('Sérieux ? … Bon. Plus de frites pour moi.', 'Seriously? …Fine. More chips for me.') }, { at: 'tilleuls', d: { cam: 'piste', ev: 'passage', avec: ['odile'], qui: { odile: { g: 'montre', obj: 'chrono' } } }, t: HT('Trente tours aux Tilleuls, un mercredi, sans personne. Tu relances un peu plus tôt à chaque sortie de virage.', 'Thirty laps at Les Tilleuls, on a Wednesday, nobody around. You get on the throttle a little earlier out of every corner.') }] }
    ] }
  ] },
  { id: 's1_fam', k: 's1', on: 'pre', r: 6, at: 'maison', if: (st) => !st.own, cards: [
    { d: { cam: 'frigo', avec: ['fam', 'pere'] }, t: HT('Sur le frigo, une date entourée en rouge. La finale du club : {fin}. Les points y comptent une fois et demie. Inscription : quarante euros, avec les pneus neufs.', 'On the fridge, a date circled in red. The club final: {fin}. Points count one and a half times. Entry: forty euros, new tyres included.') },
    { w: 'fam', d: { cam: 'large', avec: ['pere'], v: { triste: 0.35, haut: 0.3 } }, t: HT('Quarante euros… Ce mois-ci, c\'est juste. On pourrait peut-être sauter celle-là ?', 'Forty euros… This month is tight. Maybe we skip this one?') },
    { w: 'hero', ask: [
      { t: HT('Je lave les karts du club pour payer.', 'I\'ll wash the club karts to pay.'), fx: { flag: 'wash' }, then: [{ w: 'sam', at: 'tilleuls', d: { cam: 'deux', g: 'essuie', v: { sourire: 0.6 } }, t: HT('Quarante euros, ça fait vingt karts. Jantes comprises.', 'Forty euros is twenty karts. Rims included.') }] },
      { t: HT('Je demande à Odile.', 'I\'ll ask Odile.'), fx: { odile: 1, flag: 'loan' }, then: [{ w: 'odile', at: 'tilleuls', d: { cam: 'epaule', g: 'parle', obj: 'carnet', v: { sourire: 0.45 } }, t: HT('Je te les avance. Tu me rembourseras en victoires. Ou en euros. Plutôt en euros.', 'I\'ll lend it to you. Pay me back in wins. Or in euros. Euros, preferably.') }] }
    ] }
  ] },

  /* ===== S2 · régional ===== */
  { id: 's2_new', k: 's2', on: 'pre', r: 1, at: '@next', cards: [
    { d: { cam: 'large', avec: ['sam', 'odile'] }, t: HT('{age} ans. Championnat régional : {nk} karts, des camions-ateliers, et des parents qui crient plus fort que les moteurs.', '{age} years old. Regional championship: {nk} karts, workshop trucks, and parents louder than the engines.') },
    { w: 'sam', d: { cam: 'deux', g: 'parle', obj: 'cle', v: { sourire: 0.2 } }, t: HT('Nouveau cette année : les réglages. Pression, hauteur, pignon. Et les pneus s\'usent pour de vrai. Ménage-les en fin de course.', 'New this year: setup. Pressure, ride height, sprocket. And the tyres really wear now. Look after them late in the race.') },
    { if: (st) => !!st.flags.wash, w: 'sam', d: { cam: 'gros', g: 'pouce', obj: '', v: { sourire: 0.7 } }, t: HT('Au fait : les karts du club n\'ont jamais été aussi propres. Merci.', 'By the way: the club karts have never been this clean. Thanks.'), fx: { sam: 1 } },
    { if: (st) => !!st.flags.loan, w: 'odile', d: { cam: 'gros', g: 'parle', obj: 'carnet', v: { sourire: 0.5, haut: 0.3 } }, t: HT('Et tu me dois toujours quarante euros. Je note tout.', 'And you still owe me forty euros. I write everything down.') },
    { w: 'odile', d: { cam: 'epaule', g: 'bras_croises', v: { fronce: 0.15, sourire: 0.15 } }, t: HT('Cette année, l\'objectif : {goals}.', 'This year\'s target: {goals}.') },
    { if: (st) => !!st.own, w: 'fam', at: 'maison', d: { cam: 'large', avec: ['pere'], v: { sourire: 0.8, haut: 0.3 } }, t: HT('Trois clients de la boulangerie ont vu ta camionnette passer. Ils ont demandé si c\'était une vraie écurie. J\'ai dit oui.', 'Three customers at the bakery saw your van go by. They asked if it was a real racing team. I said yes.') },
    { if: (st) => !st.own, w: 'fam', at: 'maison', d: { cam: 'large', avec: ['pere'], v: { sourire: 0.7, haut: 0.4 } }, t: HT('Deux commerçants veulent mettre leur nom sur ton kart. Ton premier sponsor. Choisis.', 'Two local shops want their name on your kart. Your first sponsor. Pick one.') },
    { if: (st) => !st.own, w: 'hero', at: 'maison', ask: [
      { t: HT('Boulangerie Fournier : deux cents euros par course finie.', 'Fournier Bakery: two hundred euros per finished race.'), fx: { spon: 'pain', flag: 'sp_pain' }, then: [{ at: 'maison', d: { cam: 'pilote', avec: ['fam', 'pere'], qui: { h: { v: { sourire: 0.5, haut: 0.7 } }, fam: { v: { sourire: 0.8 } } } }, t: HT('Le logo est une baguette qui sourit. Tu fais comme si c\'était normal.', 'The logo is a smiling baguette. You act like that\'s normal.') }] },
      { t: HT('Garage du Pont : les pneus offerts toute la saison.', 'Garage du Pont: free tyres all season.'), fx: { spon: 'garage', flag: 'sp_garage' }, then: [{ w: 'sam', at: 'tilleuls', d: { cam: 'gros', g: 'main_coeur', v: { sourire: 0.8 } }, t: HT('Des pneus gratuits. Je l\'aime déjà, ce garage.', 'Free tyres. I already love this garage.') }] }
    ] }
  ] },
  { id: 's2_lic', k: 's2', on: 'post', r: 3, at: 'maison', cards: [
    { d: { cam: 'large', avec: ['fam', 'pere'], qui: { h: { g: 'tient_devant', obj: 'licence', v: { sourire: 0.6, haut: 0.5 }, vers: [-0.5, 0.95, 0.1] }, fam: { v: { sourire: 0.8 }, vers: 'h' }, pere: { v: { sourire: 0.6 }, vers: 'h' } } }, t: HT('Trois manches régionales. La fédération t\'accorde la licence B. Ta photo est floue, mais c\'est bien toi.', 'Three regional rounds. The federation grants your B licence. The photo is blurry, but it\'s definitely you.'), fx: { lic: 2 } }
  ] },
  { id: 's2_night', k: 's2', on: 'pre', tr: 'kart5', nuit: 1, at: 'docks', cards: [
    { d: { cam: 'quai', avec: ['sam'] }, t: HT('Les Docks, de nuit. Des conteneurs empilés, des projecteurs, et la mer qu\'on entend sans la voir.', 'The Docks at night. Stacked containers, floodlights, and a sea you can hear but not see.') },
    { w: 'sam', d: { cam: 'epaule', g: 'pointe', v: { fronce: 0.15, haut: 0.1 } }, t: HT('La nuit, tu ne vois pas les points de freinage. Prends des repères : un lampadaire, un conteneur rouge. Et ne freine jamais sur un reflet.', 'At night you can\'t see the braking points. Pick markers: a lamppost, a red container. And never brake on a reflection.') }
  ] },
  { id: 's2_pact', k: 's2', on: 'pre', r: 8, at: '@next', cards: [
    { d: { cam: 'tribunes', avec: ['teo'] }, t: HT('Finale régionale. {next}. Les tribunes sont presque pleines.', 'Regional final. {next}. The stands are nearly full.') },
    { w: 'teo', d: { cam: 'deux', g: 'parle', v: { haut: 0.3, sourire: 0.2 } }, t: HT('Écoute. Si on se relaie en tête, personne ne nous reprend. On ne s\'attaque pas avant le dernier tour. Et on partage le gain.', 'Listen. If we take turns at the front, nobody catches us. No attacking each other before the last lap. And we split the prize.') },
    { w: 'hero', ask: [
      { t: HT('Marché conclu.', 'Deal.'), fx: { pact: 1 }, then: [{ w: 'teo', d: { cam: 'gros', g: 'poing', v: { sourire: 0.8 } }, t: HT('Parfait. Je savais qu\'on pouvait s\'entendre.', 'Perfect. Knew we could get along.') }] },
      { t: HT('Chacun sa course.', 'Every driver for themselves.'), fx: { pact: 0, teo: 1, riv: 1, flag: 'pact_no' }, then: [{ w: 'teo', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.25, haut: 0.4 } }, t: HT('Respect. Mais ne viens pas pleurer après.', 'Respect. But no crying afterwards.') }] },
      { t: HT('Je réfléchis.', 'I\'ll think about it.'), fx: { pact: 2 }, then: [{ w: 'teo', d: { cam: 'gros', g: 'bras_croises', v: { fronce: 0.4 } }, t: HT('Réponds-moi avant le feu vert. Pas après.', 'Answer before the green light. Not after.') }] }
    ] }
  ] },
  { id: 's2_grid', k: 's2', on: 'grid', r: 8, at: '@next', if: (st) => st.pact === 2, cards: [
    { w: 'teo', d: { cam: 'gros', g: 'casque_bras', obj: 'casque', v: { haut: 0.5, fronce: 0.2 } }, t: HT('Alors, ce pacte ? Tu as cinq secondes.', 'So, this deal? You\'ve got five seconds.') },
    { w: 'hero', timer: 5, def: 1, ask: [
      { t: HT('D\'accord.', 'Okay.'), fx: { pact: 1 } },
      { t: HT('Non.', 'No.'), fx: { pact: 0, riv: 1, flag: 'pact_no' } }
    ] }
  ] },
  { id: 's2_pact_ok', k: 's2', on: 'post', r: 8, at: '@fin', if: (st) => !!st.flags.pact_ok, cards: [
    { w: 'teo', d: { cam: 'deux', avec: ['odile'], g: 'main_coeur', v: { sourire: 0.7 } }, t: HT('Tu as tenu parole. Je te dois une aspiration.', 'You kept your word. I owe you a tow.'), fx: { teo: 1 } },
    { w: 'odile', d: { cam: 'epaule', g: 'mains_dos', v: { sourire: 0.4 } }, t: HT('Un pacte tenu, c\'est rare dans un paddock. Garde ça pour toi : ça vaut plus qu\'un trophée.', 'A deal kept is rare in a paddock. Keep it quiet: it\'s worth more than a trophy.') }
  ] },
  { id: 's2_pact_ko', k: 's2', on: 'post', r: 8, at: '@fin', if: (st) => !!st.flags.pact_ko, cards: [
    { w: 'teo', d: { cam: 'gros', avec: ['odile'], g: 'hanches', v: { fronce: 0.8, triste: 0.3 } }, t: HT('Avant le dernier tour. Vraiment ?', 'Before the last lap. Really?'), fx: { teo: -2, riv: 2 } },
    { w: 'odile', d: { cam: 'deux', g: 'bras_croises', v: { fronce: 0.4 }, qui: { teo: { g: 'bras_croises', v: { fronce: 0.6 } } } }, t: HT('Un coup de poignard en plein virage. Joli geste. Ne recommence pas.', 'A stab in the back, mid-corner. Neat move. Don\'t do it again.') }
  ] },

  /* ===== intersaison · coupe sur glace (facultative) : elle se raconte, elle ne se court pas ===== */
  { id: 'ice_offer', k: 'ice', on: 'go', at: 'tilleuls', cards: [
    { w: 'odile', d: { cam: 'deux', g: 'parle', obj: 'mug', v: { sourire: 0.3, haut: 0.2 } }, t: HT('Cet hiver, il y a la Coupe du Lac Blanc. Trois manches sur la glace, huit karts, pneus à clous. Ça ne compte pour rien. Sauf pour apprendre à glisser.', 'This winter there\'s the Lac Blanc Cup. Three rounds on ice, eight karts, studded tyres. It counts for nothing. Except learning to slide.') },
    { w: 'hero', ask: [
      { t: HT('J\'y vais.', 'I\'m going.'), fx: { ice: 1 }, then: [{ w: 'odile', d: { cam: 'gros', g: 'pouce', obj: '', v: { sourire: 0.6 } }, t: HT('Prends des gants épais. Et des chaussettes. Deux paires.', 'Bring thick gloves. And socks. Two pairs.') }] },
      { t: HT('Je passe mon tour.', 'I\'ll skip it.'), fx: { ice: 0 }, then: [{ w: 'odile', d: { cam: 'gros', g: 'hausse', obj: '', v: { sourire: 0.2 } }, t: HT('Comme tu veux. Le lac ne bouge pas.', 'Your call. The lake isn\'t going anywhere.') }] }
    ] }
  ] },
  { id: 'ice_new', k: 'ice', on: 'go', at: 'lac', cards: [
    { d: { cam: 'lac', avec: ['odile', 'sam'] }, t: HT('Lac Blanc. Les moteurs fument dans le froid. Les spectateurs tapent des pieds pour se réchauffer.', 'Lac Blanc. The engines steam in the cold. The crowd stamps their feet to keep warm.') },
    { w: 'odile', d: { cam: 'deux', g: 'casque_bras', obj: 'vieux', v: { sourire: 0.5 } }, t: HT('Tiens. Mon vieux casque. Il a connu quatre champions et deux murs.', 'Here. My old helmet. It\'s seen four champions and two walls.'), fx: { flag: 'helmet', odile: 1 } },
    { d: { cam: 'pilote', avec: ['odile', 'sam'], qui: { odile: { obj: '' }, h: { g: 'casque_bras', obj: 'vieux', v: { sourire: 0.7, haut: 0.4 } } } }, t: HT('Il sent la naphtaline. Il te va mieux que le tien.', 'It smells of mothballs. It fits better than yours.') },
    { w: 'sam', d: { cam: 'epaule', g: 'parle', v: { fronce: 0.1, sourire: 0.2 } }, t: HT('Sur la glace, tout se passe avant le virage. Si tu tournes dedans, c\'est déjà trop tard.', 'On ice, everything happens before the corner. If you\'re turning in it, it\'s already too late.') },
    { d: { cam: 'lac', avec: ['odile', 'sam'] }, t: HT('Trois dimanches de travers. Tu ne gagnes rien, tu ne casses rien. En mars, la glace fond, et tes mains savent quelque chose de plus.', 'Three Sundays sideways. You win nothing, you break nothing. In March the ice melts, and your hands know something new.') }
  ] },

  /* ===== S3 · national ===== */
  { id: 's3_new', k: 's3', on: 'pre', r: 1, at: '@next', cards: [
    { d: { cam: 'tribunes', avec: ['sam', 'odile', 'teo'] }, t: HT('{age} ans. Championnat national. {nk} karts, des pilotes venus de tout le pays, et des tribunes.', '{age} years old. National championship. {nk} karts, drivers from all over the country, and grandstands.') },
    { if: (st) => !!st.own, w: 'sam', d: { cam: 'deux', g: 'essuie', v: { sourire: 0.4, haut: 0.3 } }, t: HT('Le national, c\'est un autre monde. J\'ai révisé ton moteur deux fois. La deuxième, c\'était pour me rassurer.', 'Nationals are another world. I rebuilt your engine twice. The second time was to calm my nerves.') },
    { if: (st) => !st.own, w: 'sam', d: { cam: 'deux', g: 'parle', obj: 'cle', v: { haut: 0.2 } }, t: HT('Ton kart est plus rapide, et plus nerveux. Il faut choisir un moteur. Deux préparateurs, deux caractères.', 'Your kart is faster, and twitchier. Time to pick an engine. Two tuners, two personalities.') },
    { if: (st) => !st.own, w: 'hero', ask: [
      { t: HT('Le moteur agile : il sort fort des virages.', 'The nimble engine: punchy out of corners.'), fx: { car: 'sprint' }, then: [{ w: 'sam', d: { cam: 'gros', g: 'pouce', obj: '', v: { sourire: 0.5 } }, t: HT('Bon choix pour les petites pistes. Dans les longues lignes droites, il va te falloir du courage.', 'Good choice for the tight tracks. Down the long straights, you\'ll need courage.') }] },
      { t: HT('Le moteur puissant : il pousse dans les lignes droites.', 'The powerful engine: strong down the straights.'), fx: { car: 'muscle' }, then: [{ w: 'sam', d: { cam: 'gros', g: 'pouce', obj: '', v: { sourire: 0.5 } }, t: HT('Les grandes pistes vont adorer. Les petites, un peu moins.', 'The big tracks will love it. The small ones, less so.') }] }
    ] },
    { w: 'odile', d: { cam: 'epaule', g: 'hanches', v: { fronce: 0.2 } }, t: HT('Objectif : {goals}. Et ne regarde pas les tribunes.', 'Target: {goals}. And don\'t look at the stands.') },
    { if: (st) => st.rel.riv >= 2 && st.rel.teo < 2, w: 'teo', d: { cam: 'gros', g: 'bras_croises', v: { sourire: 0.3, fronce: 0.25 } }, t: HT('Le national. Enfin de vrais adversaires. Y compris toi, peut-être.', 'Nationals. Real opponents at last. You included, maybe.') },
    { if: (st) => st.rel.teo >= 2, w: 'teo', d: { cam: 'gros', g: 'poing', v: { sourire: 0.7 } }, t: HT('Bonne chance. Sincèrement. Mais pas trop.', 'Good luck. Honestly. But not too much.') }
  ] },
  { id: 's3_night', k: 's3', on: 'pre', tr: 'kart5', nuit: 1, at: 'docks', cards: [
    { w: 'sam', d: { cam: 'deux', g: 'pointe', v: { fronce: 0.15 } }, t: HT('Sous les projecteurs, la piste change de couleur. Là où elle brille, elle glisse. Freine sur tes repères, pas sur la lumière.', 'Under floodlights the track changes colour. Where it shines, it\'s slippery. Brake on your markers, not on the light.') }
  ] },
  { id: 's3_lic', k: 's3', on: 'post', r: 3, at: 'tilleuls', cards: [
    { d: { cam: 'deux', avec: ['odile'], qui: { odile: { g: 'tient_devant', obj: 'licence', v: { sourire: 0.4, haut: 0.2 }, vers: [0.35, 1.1, 0.2] }, h: { g: 'mains_dos', v: { sourire: 0.6, haut: 0.4 } } } }, t: HT('Licence A. La plus haute du karting. Odile la regarde longtemps, puis dit : « Bon. »', 'A licence. The highest in karting. Odile looks at it for a long time, then says: "Right."'), fx: { lic: 3 } }
  ] },
  { id: 's3_help', k: 's3', on: 'post', r: 5, at: '@ici', if: (st) => !!st.flags.pact_ok, cards: [
    { w: 'teo', d: { cam: 'deux', g: 'poches', v: { haut: 0.3, sourire: 0.25 } }, t: HT('Tu me dois bien une aspiration. À la prochaine manche, si je suis derrière toi, laisse-moi passer.', 'You owe me a tow. Next round, if I\'m behind you, let me by.') },
    { w: 'hero', ask: [
      { t: HT('D\'accord. Une fois.', 'Okay. Once.'), fx: { teo: 1, flag: 'help' }, then: [{ w: 'teo', d: { cam: 'gros', g: 'pouce', v: { sourire: 0.6 } }, t: HT('Une fois, c\'est tout ce que je demande.', 'Once is all I ask.') }] },
      { t: HT('J\'ai une course à gagner.', 'I\'ve got a race to win.'), fx: { teo: -1, riv: 1 }, then: [{ w: 'teo', d: { cam: 'gros', g: 'hausse', v: { fronce: 0.35 } }, t: HT('Bien sûr. Moi aussi.', 'Sure. So do I.') }] }
    ] }
  ] },
  { id: 's3_letters', k: 's3', on: 'post', r: 7, at: 'maison', cards: [
    { d: { cam: 'large', avec: ['fam', 'pere'], qui: { h: { g: 'tient_devant', obj: 'papier', v: { haut: 0.6 }, vers: [-0.5, 0.95, 0.1] }, fam: { v: { haut: 0.5, sourire: 0.3 }, vers: 'h' }, pere: { vers: 'h' } } }, t: HT('Deux lettres dans la boîte. La première sent l\'huile de moteur. La seconde est imprimée sur du papier épais.', 'Two letters in the mailbox. The first smells of engine oil. The second is printed on heavy paper.'), fx: { mail: 'letters' } },
    { d: { cam: 'pilote', avec: ['fam', 'pere'], qui: { h: { g: 'tient_devant', v: { haut: 0.4, sourire: 0.4 }, vers: [-0.5, 0.95, 0.1] } } }, t: HT('Marcel Aubry, d\'un garage d\'ovale, t\'invite à une soirée à Vieux béton. Inès Rocher, d\'une équipe de monoplaces, t\'invite à une séance d\'essais à Vallon.', 'Marcel Aubry, from an oval racing garage, invites you to a night at Old Concrete. Inès Rocher, from a single-seater team, invites you to a test day at Vallon.') },
    { w: 'odile', at: 'tilleuls', d: { cam: 'epaule', g: 'parle', v: { sourire: 0.25, fronce: 0.1 } }, t: HT('Après la finale. D\'abord la finale.', 'After the final. Final first.') }
  ] },
  { id: 's3_stands', k: 's3', on: 'pre', r: 10, at: '@next', cards: [
    { d: { cam: 'tribunes', avec: ['sam'] }, t: HT('Finale nationale. {next}. Dans les tribunes, un vieil homme en casquette prend des notes. Trois rangs plus haut, une femme en veste grise chronomètre ton tour.', 'National final. {next}. In the stands, an old man in a cap takes notes. Three rows up, a woman in a grey jacket times your lap.') },
    { w: 'sam', d: { cam: 'epaule', g: 'parle', v: { fronce: 0.15, sourire: 0.2 } }, t: HT('Ne cherche pas qui c\'est. Cherche la corde.', 'Don\'t look for who they are. Look for the apex.') }
  ] },

  /* ===== rebond (D5 : un objectif raté change la route, il ne l'arrête pas) ===== */
  { id: 'reb', k: '*', on: 'pre', r: 1, again: 1, at: 'tilleuls', if: (st) => st.att > 0, cards: [
    { w: 'odile', d: { cam: 'deux', g: 'parle', v: { sourire: 0.25 } }, t: HT('Nouvelle saison, même catégorie. L\'objectif est plus doux : {goals}.', 'New season, same category. The target is gentler: {goals}.') },
    { w: 'sam', d: { cam: 'epaule', g: 'essuie', v: { sourire: 0.4 } }, t: HT('Même kart. J\'ai changé ce qui toussait.', 'Same kart. I fixed what was coughing.') }
  ] },

  /* ===== le gala ===== */
  { id: 'gala', k: 'gala', on: 'go', at: 'gala', cards: [
    { d: { cam: 'estrade', avec: ['lou', 'teo'] }, t: HT('Gala de fin de saison, à la salle des fêtes de Valmont. Nappes blanches, petits fours, un micro qui siffle.', 'End-of-season gala at the Valmont village hall. White tablecloths, canapés, a squealing microphone.') },
    { if: (st) => !!st.flags.t_s3, d: { cam: 'pilote', avec: ['lou', 'teo'], qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95, haut: 0.4 }, vers: 'lou' }, lou: { g: 'applaudit' }, teo: { g: 'applaudit' } } }, t: HT('On t\'appelle sur scène. Le trophée national est lourd. Il est en vrai métal.', 'They call you up on stage. The national trophy is heavy. Real metal.') },
    { w: 'lou', d: { cam: 'deux', g: 'parle', obj: 'micro', v: { sourire: 0.6, haut: 0.4 }, qui: { h: { g: 'repos', obj: '' } } }, t: HT('Lou Mercier, du journal régional. Trois saisons, {tw}. Et maintenant ? L\'ovale ou la vitesse ?', 'Lou Mercier, regional paper. Three seasons, {tw}. So, what next? Ovals or speed?') },
    { if: (st) => st.rel.teo < 2, w: 'teo', d: { cam: 'gros', g: 'poches', v: { sourire: 0.4, haut: 0.2 } }, t: HT('Où que tu ailles, j\'irai ailleurs. Comme ça, je serai premier quelque part.', 'Wherever you go, I\'ll go somewhere else. That way I\'ll win something.') },
    { if: (st) => st.rel.teo >= 2, w: 'teo', d: { cam: 'gros', g: 'poing', v: { sourire: 0.7 } }, t: HT('Trois saisons ensemble. C\'était bien. Ne le répète à personne.', 'Three seasons together. It was good. Don\'t tell anyone.') },
    { w: 'marcel', d: { cam: 'epaule', g: 'pointe', v: { sourire: 0.5 } }, t: HT('Marcel Aubry. J\'ai vu ta finale. Tu freines tard. Sur un ovale, ça s\'appelle du courage.', 'Marcel Aubry. I saw your final. You brake late. On an oval, that\'s called courage.') },
    { w: 'ines', d: { cam: 'gros', g: 'bras_croises', v: { sourire: 0.2, haut: 0.3 } }, t: HT('Inès Rocher. Ton deuxième secteur était le plus rapide de la journée. Ça m\'intéresse.', 'Inès Rocher. Your second sector was the fastest of the day. That interests me.') },
    { w: 'odile', d: { cam: 'epaule', g: 'mains_dos', v: { sourire: 0.4 } }, t: HT('Il va falloir choisir. Pas ce soir. Mais bientôt.', 'You\'ll have to choose. Not tonight. But soon.') },
    { d: { cam: 'estrade' }, t: HT('À suivre.', 'To be continued.') }
  ] }
];

/* ---------- bilans de fin de saison : ok (objectif rempli), title (titre en plus), fail (saison de rebond), forced (on avance quand même) ---------- */
const HIST_END = {
  s1: {
    ok: [{ w: 'odile', d: { cam: 'epaule', g: 'mains_dos', v: { sourire: 0.6 } }, t: HT('{rank} au championnat. Objectif rempli. Le régional, c\'est l\'an prochain, et c\'est pour toi.', '{rank} in the championship. Target met. The regionals are next year, and they\'re yours.') }],
    title: [{ at: 'maison', d: { cam: 'deux', avec: ['fam', 'pere'], qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95, haut: 0.4 }, vers: [-0.4, 1.0, 0.2] }, fam: { v: { sourire: 0.9 }, vers: 'h' }, pere: { v: { sourire: 0.8 }, vers: 'h' } } }, t: HT('Le trophée de la Coupe du club est en plastique doré. Tu dors avec.', 'The Club Cup trophy is gold-painted plastic. You sleep with it.') }],
    fail: [{ w: 'odile', d: { cam: 'epaule', g: 'parle', v: { triste: 0.15, sourire: 0.15 } }, t: HT('Pas cette fois. On refait une saison au club. Moins de pression, plus de tours.', 'Not this time. Another season at the club. Less pressure, more laps.') }],
    forced: [{ w: 'odile', d: { cam: 'epaule', g: 'hanches', v: { sourire: 0.35 } }, t: HT('Tu as plus appris en ratant que les autres en gagnant. Le régional te prend quand même. On y va.', 'You learned more by missing than they did by winning. The regionals will take you anyway. Let\'s go.') }]
  },
  s2: {
    ok: [{ w: 'odile', d: { cam: 'epaule', g: 'mains_dos', v: { sourire: 0.6 } }, t: HT('{rank} au régional. Objectif rempli. Le national t\'attend.', '{rank} at the regionals. Target met. The nationals are waiting.') }],
    title: [{ w: 'sam', d: { cam: 'deux', g: 'acclame', v: { sourire: 0.95, haut: 0.4 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.9 } } } }, t: HT('Le titre régional. Je vais devoir repeindre ton numéro. En doré, j\'imagine.', 'The regional title. I\'ll have to repaint your number. In gold, I suppose.') }],
    fail: [{ w: 'odile', d: { cam: 'epaule', g: 'poing', v: { fronce: 0.2, sourire: 0.2 } }, t: HT('Le régional t\'a mordu. On le refait. Cette fois, c\'est toi qui mords.', 'The regionals bit you. We go again. This time, you do the biting.') }],
    forced: [{ w: 'odile', d: { cam: 'epaule', g: 'parle', v: { sourire: 0.3 } }, t: HT('Une saison de rebond au régional, c\'est assez. Le national te prendra comme tu es.', 'One comeback season at the regionals is enough. The nationals will take you as you are.') }]
  },
  ice: {
    ok: [{ w: 'odile', t: HT('Sur la glace, on apprend à rattraper. Sur le goudron, ça te servira tous les dimanches.', 'On ice, you learn to catch a slide. On tarmac, that\'ll help you every Sunday.') }]
  },
  s3: {
    ok: [{ w: 'odile', d: { cam: 'epaule', g: 'main_coeur', v: { sourire: 0.6 } }, t: HT('{rank} au national. Tu as fait ce qu\'il fallait. Les gens commencent à parler de toi.', '{rank} at the nationals. You did what was needed. People are starting to talk about you.') }],
    title: [{ at: 'maison', d: { cam: 'large', avec: ['fam', 'pere'], qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 }, vers: [-0.4, 1.0, 0.2] }, fam: { g: 'telephone', v: { sourire: 0.9 } }, pere: { v: { sourire: 0.8 }, vers: 'h' } } }, t: HT('Titre national de karting. Le téléphone de la maison sonne toute la soirée.', 'National karting title. The phone at home rings all evening.') }],
    fail: [{ w: 'odile', d: { cam: 'epaule', g: 'parle', v: { triste: 0.1, sourire: 0.2 } }, t: HT('Le national est dur. On recommence la saison. Tu connais les pistes, maintenant.', 'The nationals are tough. We run the season again. You know the tracks now.') }],
    forced: [{ w: 'odile', d: { cam: 'epaule', g: 'mains_dos', v: { sourire: 0.4 } }, t: HT('Pas de titre. Mais deux personnes dans les tribunes ont noté ton nom. C\'est ça qui compte.', 'No title. But two people in the stands wrote your name down. That\'s what counts.') }]
  }
};

/* ---------- messages (boîte de réception du QG ; corps ≤ 200 caractères) ---------- */
const HIST_MAIL = {
  s1: ['Odile Marchal', HT('Coupe du club', 'Club Cup'), HT('Inscription et pneus : c\'est la famille qui paie. Toi, tu pilotes.', 'Entry and tyres: the family pays. You drive.')],
  s2: ['Sam', HT('Régional', 'Regionals'), HT('Nouveau : les réglages (page Voiture) et l\'usure des pneus. Pose-moi des questions avant de tout casser.', 'New: setup (Car page) and tyre wear. Ask me before you break everything.')],
  ice: ['Odile Marchal', HT('Lac Blanc', 'Lac Blanc'), HT('Trois manches sur la glace. Freine tôt, tourne tôt, accélère tôt. En fait, fais tout tôt.', 'Three rounds on ice. Brake early, turn early, throttle early. Basically, do everything early.')],
  s3: ['Sam', HT('National', 'Nationals'), HT('Des pilotes de tout le pays. Licence A après trois manches.', 'Drivers from all over the country. A licence after three rounds.')],
  marcel: ['Marcel Aubry', HT('Une soirée à Vieux béton', 'A night at Old Concrete'), HT('Petit ovale, gros cœur. Viens voir une course de nuit à Vieux béton après ton championnat. Marcel.', 'Small oval, big heart. Come and watch a night race at Old Concrete after your championship. Marcel.')],
  ines: ['Inès Rocher', HT('Séance d\'essais à Vallon', 'Test day at Vallon'), HT('Votre deuxième secteur m\'intéresse. Séance d\'essais en monoplace à Vallon, après votre saison. Inès Rocher.', 'Your second sector interests me. Single-seater test at Vallon, after your season. Inès Rocher.')]
};

/* ---------- trophées de l'acte 1 (plan §10 ; posés par le moteur dans meta.sflags) ---------- */
const HIST_ACH = [
  ['h_first', HT('Premier tour', 'First lap'), HT('Finir le prologue de l\'histoire.', 'Finish the story prologue.')],
  ['h_licC', HT('Licence C', 'C licence'), HT('Obtenir la licence C dans l\'histoire.', 'Earn the C licence in the story.')],
  ['h_licB', HT('Licence B', 'B licence'), HT('Obtenir la licence B dans l\'histoire.', 'Earn the B licence in the story.')],
  ['h_licA', HT('Licence A', 'A licence'), HT('Obtenir la licence A dans l\'histoire.', 'Earn the A licence in the story.')],
  ['h_club', HT('Petit prince des Tilleuls', 'Little prince of Les Tilleuls'), HT('Gagner la Coupe du club.', 'Win the Club Cup.')],
  ['h_reg', HT('Régional', 'Regional'), HT('Gagner le championnat régional de karting.', 'Win the regional karting championship.')],
  ['h_nat', HT('National', 'National'), HT('Gagner le championnat national de karting.', 'Win the national karting championship.')],
  ['h_night', HT('Nuit blanche', 'Sleepless night'), HT('Gagner une manche de nuit dans l\'histoire.', 'Win a night round in the story.')],
  ['h_ice', HT('Glace', 'Ice'), HT('Gagner une manche sur glace dans l\'histoire.', 'Win a round on ice in the story.')],
  ['h_pact', HT('Pacte', 'Deal'), HT('Honorer un pacte avec Téo.', 'Honour a deal with Téo.')],
  ['h_stab', HT('Coup de poignard', 'Stab in the back'), HT('Trahir un pacte (avec humour).', 'Break a deal (with style).')]
];

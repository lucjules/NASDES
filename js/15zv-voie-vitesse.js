'use strict';
/* =====================================================================
   15zv. HISTOIRE · LA VOIE VITESSE (plan 2027, lot 9) : DONNÉES, lues par le moteur 15zq-histoire.js.
   Chapitres B1 (Formule régionale, avec Rocher Racing et Inès), B2s (Formule Espoirs, la dernière marche), B3 (Grand Prix :
   Régionale, Nationale, Élite), puis la course finale (Grand Prix de Port-Azur, de nuit, sur invitation, hors
   championnat). B2b (les GT d'endurance, l'autre offre de la fin de B1) est au lot 11.
   B2a (Formule électrique, en ville) se joue pour qui choisit la voie électrique, et pour les récits qui y étaient déjà :
   le récit prend la saison de la catégorie courue (Recit.stageOf). Ne pas retirer ses clés : elles sont dans les sauvegardes.
   Mêmes règles d'écriture que l'acte 1 et la voie Ovale : HT('français', 'english'), tutoiement, phrases courtes, aucun
   accord de genre pour le pilote, aucune marque, série, circuit ou pilote réels (contrôle : tools/harness/story.js).
   Les règles citées dans les scènes sont celles du jeu : aileron mobile à moins d'une seconde dès le 3e tour (15n),
   deux gommes en Grand Prix (15n), mode attaque deux fois 45 s et récupération au freinage (15p), parc fermé et
   pénalités de 5 ou 10 s (15zw).
   ===================================================================== */

/* ---------- personnages de la voie ---------- */
Object.assign(HIST_WHO, {
  yanis: { n: 'Yanis Delorme', r: HT('Pilote de monoplaces, à l\'aise en électrique', 'Single-seater driver, at home in electric cars'), f: { skin: '#7a4a30', hair: '#141414', hs: 'short', top: '#0b6e8a', acc: '' } },
  solene: { n: 'Solène Kervran', r: HT('Directrice de Kervran Grand Prix', 'Team principal, Kervran Grand Prix'), f: { skin: '#f0d2bc', hair: '#9a5a2a', hs: 'tied', top: '#14213d', acc: 'headset', age: 1 } }
});
HIST_WHO.ines.r = HT('Rocher Racing, ingénieure de monoplaces', 'Rocher Racing, single-seater engineer');

/* ---------- décors des scènes de la voie (silhouettes, comme 15zq et 15zt) ---------- */
Object.assign(HIST_AT, { paddock: ['#1d2733', '#9aa9ba'], ville: ['#06081a', '#2e3570'], port: ['#081026', '#56383a'] });
Object.assign(HIST_DECOR2, {
  paddock: '<path d="M0 640V300h1600v340z"/><path d="M80 640V420h260v220zM420 640V420h260v220zM760 640V420h260v220zM1100 640V420h260v220z"/><path d="M0 900V820h1600v80z"/><path d="M0 760h1600v40H0z"/><path d="M1450 300V110h16v190z"/><path d="M1370 110h180v44h-180z"/><circle cx="1400" cy="132" r="11"/><circle cx="1440" cy="132" r="11"/><circle cx="1480" cy="132" r="11"/><circle cx="1520" cy="132" r="11"/>',
  ville: '<path d="M0 620V380H120V300H210V420H320V260H460V460H550V340H670V280H770V460H900V300H1010V460H1130V220H1260V460H1380V360H1480V300H1600V620z"/><path d="M0 900V790h1600v110z"/><path d="M0 760h1600v30H0zM0 700h1600v14H0z"/><path d="M100 700V600M300 700V600M500 700V600M700 700V600M900 700V600M1100 700V600M1300 700V600M1500 700V600" stroke="rgba(0,0,0,.4)" stroke-width="6"/><path d="M260 700V470h10v230zM900 700V470h10v230zM270 470h60v10h-60zM910 470h60v10h-60z"/>',
  port: '<path d="M0 520Q300 360 600 470T1200 420T1600 470V640H0z"/><path d="M180 560V500h60v60zM260 560V480h50v80zM900 540V470h70v70zM990 540V490h50v50z"/><path d="M1380 640V380l20-20 20 20v260zM1370 380h60v-14h-60z"/><path d="M0 900V660h1600v240z"/><path d="M0 640h1600v20H0z"/><path d="M400 700V520M700 690V500M1100 700V530" stroke="rgba(0,0,0,.4)" stroke-width="6" fill="none"/><path d="M330 700h160l-25 28H355zM630 690h150l-25 26H655zM1030 700h150l-25 28h-100z"/>'
});
Object.assign(HIST_PLACES, { paddock: HT('Le paddock', 'The paddock'), ville: HT('Circuit en ville, de nuit', 'Street circuit, at night'), port: HT('Port-Azur', 'Port-Azur') });

/* ---------- manches : les circuits routiers et urbains du jeu (05e, 05h, 05i, 05l) ---------- */
Object.assign(HIST_VEN, {
  /* Formule régionale */
  v_vallon: { track: 'vallon', at: 'paddock', name: HT('Vallon', 'Vallon'), sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 20 }, note: HT('Collines et courbes rapides · la voiture apprend à respirer', 'Hills and fast bends · the car learns to breathe') },
  v_vallonw: { track: 'vallon', at: 'paddock', name: HT('Vallon sous la pluie', 'Vallon in the rain'), sky: 'day', weather: { rainP: 0.85, windMax: 5, temp: 14 }, note: HT('Pluie annoncée · les pneus refroidissent vite', 'Rain forecast · the tyres cool down fast') },
  v_roads: { track: 'roads', at: 'paddock', name: HT('Circuit des Collines (court)', 'Hills Circuit (short)'), sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 22 }, note: HT('Court et serré · tout se joue aux freinages', 'Short and tight · it all comes down to braking') },
  v_pont: { track: 'pont', at: 'paddock', name: HT('Saut-de-Mouton', 'Saut-de-Mouton'), sky: 'day', weather: { rainP: 0.25, windMax: 5, temp: 19 }, note: HT('Le circuit passe sur lui-même · le pont, puis la descente', 'The track crosses over itself · the bridge, then the drop') },
  v_urbain: { track: 'urbain', at: 'ville', name: HT('Quartier des Halles', 'Market Quarter'), sky: 'dusk', weather: { rainP: 0.15, windMax: 3, temp: 21 }, note: HT('En ville · les murs ne pardonnent rien', 'In town · the walls forgive nothing') },
  v_corniche: { track: 'corniche', at: 'port', name: HT('Corniche', 'Corniche'), sky: 'day', weather: { rainP: 0.1, windMax: 6, temp: 24 }, note: HT('Au bord de la mer · le vent pousse dans la ligne droite', 'By the sea · the wind pushes on the straight') },
  f_freg: { track: 'corniche', at: 'port', fin: 1, name: HT('Finale de la Formule régionale', 'Regional formula final'), sky: 'golden', weather: { rainP: 0.1, windMax: 5, temp: 23 }, note: HT('Finale au coucher du soleil · points ×1,5', 'Final at sunset · points ×1.5') },
  /* Formule Espoirs */
  s_corniche: { track: 'corniche', at: 'port', name: HT('Corniche', 'Corniche'), sky: 'day', weather: { rainP: 0.1, windMax: 6, temp: 24 }, note: HT('Les mêmes virages qu\'en régionale · deux fois plus de chevaux', 'The same corners as in regional formula · twice the horsepower') },
  s_cypres: { track: 'cypres', at: 'paddock', name: HT('Circuit des Cyprès', 'Cypress Circuit'), sky: 'golden', weather: { rainP: 0.1, windMax: 4, temp: 28 }, note: HT('Chaud et rapide · la gomme tendre ne vit pas longtemps', 'Hot and fast · the soft tyre doesn\'t live long') },
  s_combe: { track: 'combe', at: 'paddock', name: HT('Circuit de la Combe', 'Combe Circuit'), sky: 'day', weather: { rainP: 0.3, windMax: 5, temp: 16 }, note: HT('Au fond de la vallée · la pluie arrive sans prévenir', 'Down in the valley · the rain gives no warning') },
  s_mont: { track: 'mont', at: 'paddock', name: HT('Mont-Belvédère', 'Mont-Belvédère'), sky: 'day', weather: { rainP: 0.3, windMax: 6, temp: 16 }, note: HT('Un tour très long · une erreur se paie pendant une minute', 'A very long lap · one mistake costs you for a minute') },
  s_pont: { track: 'pont', at: 'paddock', name: HT('Saut-de-Mouton', 'Saut-de-Mouton'), sky: 'day', weather: { rainP: 0.25, windMax: 5, temp: 19 }, note: HT('Le pont, puis la descente · la voiture est lourde à arrêter', 'The bridge, then the drop · the car is heavy to stop') },
  s_urbain: { track: 'urbain', at: 'ville', name: HT('Quartier des Halles', 'Market Quarter'), sky: 'dusk', weather: { rainP: 0.15, windMax: 3, temp: 21 }, note: HT('En ville · grille inversée entre deux murs', 'In town · a reversed grid between two walls') },
  s_riviera: { track: 'riviera', at: 'port', name: HT('Port-Azur', 'Port-Azur'), sky: 'day', weather: { rainP: 0.1, windMax: 4, temp: 25 }, note: HT('Le long du port · les patrons regardent depuis les terrasses', 'Along the harbour · the team bosses watch from the terraces') },
  s_roads: { track: 'roads', at: 'paddock', name: HT('Circuit des Collines (court)', 'Hills Circuit (short)'), sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 22 }, note: HT('Court et serré · l\'arrêt au stand se joue à la seconde', 'Short and tight · the pit stop is decided by a second') },
  f_fesp: { track: 'parc', at: 'paddock', fin: 1, name: HT('Finale des Espoirs', 'Espoirs final'), sky: 'golden', weather: { rainP: 0.2, windMax: 5, temp: 24 }, note: HT('Tous les patrons de Grand Prix sont là · points ×1,5', 'Every Grand Prix boss is here · points ×1.5') },
  /* Formule électrique */
  e_city: { track: 'city', at: 'ville', name: HT('Ville de nuit', 'City at night'), sky: 'night', tone: 'night', weather: { rainP: 0.15, windMax: 3, temp: 18 }, note: HT('Rues éclairées · la batterie compte plus que le courage', 'Lit streets · the battery matters more than nerve') },
  e_urbain: { track: 'urbain', at: 'ville', name: HT('Quartier des Halles', 'Market Quarter'), sky: 'dusk', weather: { rainP: 0.15, windMax: 3, temp: 21 }, note: HT('Virages à angle droit · on récupère de l\'énergie à chaque freinage', 'Right-angle corners · energy back at every braking zone') },
  e_port: { track: 'port', at: 'port', name: HT('Docks du Levant', 'Levant Docks'), sky: 'night', tone: 'night', weather: { rainP: 0.2, windMax: 4, temp: 17 }, note: HT('Entre les conteneurs · des lignes droites longues et gourmandes', 'Between the containers · long, hungry straights') },
  e_riviera: { track: 'riviera', at: 'port', name: HT('Port-Azur', 'Port-Azur'), sky: 'day', weather: { rainP: 0.1, windMax: 4, temp: 25 }, note: HT('Le long du port · le tunnel, puis la lumière', 'Along the harbour · the tunnel, then the light') },
  e_rovalin: { track: 'rovalin', at: 'paddock', name: HT('Roval de Bel-Air (intérieur)', 'Bel-Air Roval (infield)'), sky: 'day', weather: { rainP: 0.15, windMax: 4, temp: 22 }, note: HT('Un morceau d\'ovale · la batterie se vide vite', 'A slice of oval · the battery drains fast') },
  e_corniche: { track: 'corniche', at: 'port', name: HT('Corniche', 'Corniche'), sky: 'golden', weather: { rainP: 0.1, windMax: 6, temp: 23 }, note: HT('Au bord de la mer · le vent de face coûte de l\'énergie', 'By the sea · the headwind costs energy') },
  e_roads: { track: 'roads', at: 'paddock', name: HT('Circuit des Collines (court)', 'Hills Circuit (short)'), sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 21 }, note: HT('Court et serré · le mode attaque se joue au millimètre', 'Short and tight · attack mode is a matter of millimetres') },
  f_fe: { track: 'city', at: 'ville', fin: 1, name: HT('Finale de la Formule électrique', 'Electric formula final'), sky: 'night', tone: 'night', weather: { rainP: 0.1, windMax: 3, temp: 17 }, note: HT('Finale de nuit en ville · points ×1,5', 'Night final in town · points ×1.5') },
  /* Grand Prix */
  g_vallon: { track: 'vallon', at: 'paddock', name: HT('Vallon', 'Vallon'), sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 21 }, note: HT('Courbes rapides · l\'appui se sent dans le cou', 'Fast bends · you feel the downforce in your neck') },
  g_road: { track: 'road', at: 'paddock', name: HT('Circuit des Collines', 'Hills Circuit'), sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 23 }, note: HT('Le classique · aileron mobile dans la grande ligne droite', 'The classic · moving wing on the long straight') },
  g_roadl: { track: 'roadl', at: 'paddock', name: HT('Circuit des Collines (long)', 'Hills Circuit (long)'), sky: 'day', weather: { rainP: 0.25, windMax: 5, temp: 20 }, note: HT('Long tour · les pneus s\'usent, la stratégie compte', 'Long lap · the tyres wear, strategy counts') },
  g_col: { track: 'col', at: 'paddock', name: HT('Col des Aiguilles', 'Aiguilles Pass'), sky: 'day', weather: { rainP: 0.3, windMax: 6, temp: 15 }, note: HT('En montagne · ça monte, ça tourne, ça redescend', 'In the mountains · up, around and back down') },
  g_desert: { track: 'desert', at: 'paddock', name: HT('Mirage', 'Mirage'), sky: 'golden', weather: { rainP: 0.02, windMax: 6, temp: 34 }, note: HT('Chaleur · les pneus sortent vite de leur fenêtre', 'Heat · the tyres leave their window quickly') },
  g_corniche: { track: 'corniche', at: 'port', name: HT('Corniche', 'Corniche'), sky: 'day', weather: { rainP: 0.1, windMax: 6, temp: 24 }, note: HT('Au bord de la mer · le vent change tout', 'By the sea · the wind changes everything') },
  g_viaduc: { track: 'viaduc', at: 'paddock', name: HT('Viaduc des Gorges', 'Gorge Viaduct'), sky: 'day', weather: { rainP: 0.25, windMax: 7, temp: 18 }, note: HT('Au-dessus du vide · le vent latéral sur le viaduc', 'Above the drop · crosswind on the viaduct') },
  g_pont: { track: 'pont', at: 'paddock', name: HT('Saut-de-Mouton', 'Saut-de-Mouton'), sky: 'day', weather: { rainP: 0.25, windMax: 5, temp: 19 }, note: HT('Le pont, puis la descente · freine droit', 'The bridge, then the drop · brake in a straight line') },
  g_port: { track: 'port', at: 'port', name: HT('Docks du Levant', 'Levant Docks'), sky: 'night', tone: 'night', weather: { rainP: 0.2, windMax: 4, temp: 18 }, note: HT('De nuit entre les conteneurs', 'At night between the containers') },
  g_city: { track: 'city', at: 'ville', name: HT('Ville de nuit', 'City at night'), sky: 'night', tone: 'night', weather: { rainP: 0.15, windMax: 3, temp: 18 }, note: HT('Rues éclairées · on dépasse peu, on qualifie bien', 'Lit streets · few overtakes, qualifying matters') },
  g_urbain: { track: 'urbain', at: 'ville', name: HT('Quartier des Halles', 'Market Quarter'), sky: 'dusk', weather: { rainP: 0.15, windMax: 3, temp: 21 }, note: HT('Les murs à un mètre · patience', 'Walls a metre away · patience') },
  g_mont: { track: 'mont', at: 'paddock', name: HT('Mont-Belvédère', 'Mont-Belvédère'), sky: 'day', weather: { rainP: 0.3, windMax: 6, temp: 16 }, note: HT('Le plus long tour de la saison · la météo change en route', 'The longest lap of the season · the weather changes on the way') },
  f_gpr: { track: 'road', at: 'paddock', fin: 1, name: HT('Finale du Grand Prix · Régionale', 'Grand Prix Regional final'), sky: 'golden', weather: { rainP: 0.1, windMax: 4, temp: 22 }, note: HT('Finale · points ×1,5', 'Final · points ×1.5') },
  f_gpn: { track: 'col', at: 'paddock', fin: 1, name: HT('Finale du Grand Prix · Nationale', 'Grand Prix National final'), sky: 'dusk', weather: { rainP: 0.2, windMax: 5, temp: 14 }, note: HT('Finale en montagne · points ×1,5', 'Final in the mountains · points ×1.5') },
  f_gpe: { track: 'mont', at: 'paddock', fin: 1, name: HT('Finale de l\'Élite du Grand Prix', 'Grand Prix Elite final'), sky: 'golden', weather: { rainP: 0.15, windMax: 5, temp: 17 }, note: HT('Dernière manche · le titre se joue ici · points ×1,5', 'Last round · the title is decided here · points ×1.5') }
});

/* ---------- écuries de la voie (offres de fin de saison, 15zu) ---------- */
Object.assign(HIST_TEAMS, {
  rocher: { n: HT('Rocher Racing', 'Rocher Racing'), car: 'std', money: 1, rep: 0 },
  morvane: { n: HT('Écurie Morvane', 'Morvane Racing'), car: 'std', money: 1.05, rep: 0 },
  sillage: { n: HT('Sillage Compétition', 'Sillage Competition'), car: 'sprint', money: 1.2, rep: 30 },
  joule: { n: HT('Écurie Joule', 'Joule Racing'), car: 'std', money: 1.1, rep: 0 },
  lucioles: { n: HT('Lucioles Électriques', 'Lucioles Electric'), car: 'sprint', money: 1.2, rep: 30 },
  kervran: { n: HT('Kervran Grand Prix', 'Kervran Grand Prix'), car: 'sprint', money: 1.25, rep: 45 },
  vauclair: { n: HT('Vauclair Course', 'Vauclair Racing'), car: 'muscle', money: 1.4, rep: 65 }
});
Object.assign(HIST_OFFERS, { b2s: { teams: ['morvane', 'sillage'], renew: 1 }, b2a: { teams: ['joule', 'lucioles'], renew: 0 }, b3r: { teams: ['rocher', 'kervran'], renew: 1 }, b3n: { teams: ['_stay', 'kervran', 'vauclair'], renew: 0 }, b3e: { teams: ['_stay', 'kervran', 'vauclair'], renew: 0 } });

/* ---------- radio de la voie (Sam, devenu ingénieur de piste) : la Formule électrique a la sienne (S.radio) ---------- */
HIST_RADIO_PATH.V = {
  go: [HT('Pneus froids au départ. Deux virages pour les mettre dans la fenêtre, pas un de plus.', 'Cold tyres at the start. Two corners to get them in the window, no more.'), HT('Les limites de la piste sont surveillées. Cinq secondes, ça coûte trois places.', 'Track limits are being watched. Five seconds costs three places.'), HT('Reste à moins d\'une seconde de celui de devant : dans la ligne droite, l\'aileron s\'ouvre.', 'Stay within a second of the car ahead: on the straight, the wing opens.')],
  lastLap: [HT('Dernier tour. Freine droit, sors propre, et ne regarde pas les rétros.', 'Last lap. Brake straight, exit clean, and don\'t look at the mirrors.'), HT('Dernier tour. Rien de nouveau. Fais exactement ce que tu as fait au tour d\'avant.', 'Last lap. Nothing new. Do exactly what you did on the lap before.')]
};
const HIST_RADIO_FE = {
  go: [HT('Batterie pleine. Elle doit durer jusqu\'au drapeau. Lève le pied avant les freinages, ça la recharge.', 'Full battery. It has to last to the flag. Lift before braking, it recharges.'), HT('Deux modes attaque, quarante-cinq secondes chacun. Touche X. Choisis le moment.', 'Two attack modes, forty-five seconds each. X key. Pick your moment.'), HT('Les murs sont à un mètre. Le premier tour, on le finit, on ne le gagne pas.', 'The walls are a metre away. The first lap, you finish it, you don\'t win it.')],
  lastLap: [HT('Dernier tour. S\'il reste de l\'énergie, c\'est le moment de la dépenser.', 'Last lap. If there\'s energy left, now\'s the time to spend it.'), HT('Dernier tour. Batterie juste. Pas de folie au dernier freinage.', 'Last lap. Battery\'s tight. No heroics at the last braking zone.')]
};

/* ---------- saisons de la voie (path 'V') : mêmes champs que la voie Ovale (15zt) ---------- */
Object.assign(HIST_SEASONS, {
  b1: { path: 'V', t: HT('Formule régionale', 'Regional formula'), age: 15, cat: 'freg', field: 18, skill: 50, sec: 360, qualy: 1, money: 3000, lv: 1,
    cal: ['v_vallon', 'v_roads', 'v_pont', 'v_urbain', 'v_corniche', 'v_vallonw', 'v_roads', 'v_pont', 'v_urbain', 'f_freg'],
    rival: { w: 'teo', rk: 'teo', sk: 0.9, aggr: 0.5, trait: 'fra' }, rels: ['ines', 'teo', 'sam'], ach: 'h_window',
    bonus: [{ f: 'tip_window', grip: 0.005, tag: HT('fenêtre des pneus : +0,5 % d\'adhérence', 'tyre window: +0.5% grip') }, { f: 'form_b1', accel: 0.005, tag: HT('soirées au simulateur : +0,5 % d\'accélération', 'simulator evenings: +0.5% acceleration') }],
    spon: [{ f: 'sp_velo', pay: 150, n: HT('Cycles Garnier', 'Garnier Cycles') }],
    goals: [[[['rank', 5]]], [[['rank', 3], ['wins', 1]]], [[['rank', 2], ['wins', 2]]]], next: 'b2s' },
  b2s: { path: 'V', t: HT('Formule Espoirs', 'Formula Espoirs'), age: 17, cat: 'fesp', field: 20, skill: 56, sec: 420, qualy: 1, money: 5000, lv: 2,
    cal: ['s_corniche', 's_cypres', 's_combe', 's_roads', 's_mont', 's_urbain', 's_pont', 's_riviera', 's_cypres', 'f_fesp'],
    rival: { w: 'yanis', rk: 'yanis', sk: 0.92, aggr: 0.45, trait: 'cal' }, rels: ['ines', 'sam', 'team'], ach: 'h_espoirs',
    bonus: [{ f: 'tip_soft', grip: 0.005, tag: HT('gomme tendre ménagée : +0,5 % d\'adhérence', 'soft tyre kept alive: +0.5% grip') }],
    spon: [{ f: 'sp_lune', pay: 250, n: HT('Lunettes Belœil', 'Belœil Eyewear') }],
    goals: [[[['pods', 1], ['rank', 6]]], [[['pods', 2], ['rank', 3]]], [[['wins', 2], ['rank', 2]]]], next: 'b3r' },
  b2a: { path: 'V', t: HT('Formule électrique', 'Electric formula'), age: 17, cat: 'fe', field: 20, skill: 56, sec: 420, qualy: 1, money: 5000, lv: 2, radio: HIST_RADIO_FE,
    cal: ['e_city', 'e_urbain', 'e_port', 'e_riviera', 'e_rovalin', 'e_corniche', 'e_roads', 'e_port', 'e_urbain', 'f_fe'],
    rival: { w: 'yanis', rk: 'yanis', sk: 0.92, aggr: 0.45, trait: 'cal' }, rels: ['ines', 'sam', 'team'], ach: 'h_attack',
    bonus: [{ f: 'tip_regen', accel: 0.005, tag: HT('récupération au freinage : +0,5 % d\'accélération', 'regen braking: +0.5% acceleration') }],
    spon: [{ f: 'sp_volt', pay: 250, n: HT('Bornes Éclair', 'Éclair Chargers') }],
    goals: [[[['pods', 1], ['rank', 6]]], [[['pods', 2], ['rank', 3]]], [[['wins', 2], ['rank', 2]]]], next: 'b3r' },
  b3r: { path: 'V', t: HT('Grand Prix · Régionale', 'Grand Prix · Regional'), age: 19, cat: 'gp', div: 0, field: 20, skill: 62, sec: 450, qualy: 1, money: 8000, lv: 2,
    cal: ['g_vallon', 'g_road', 'g_col', 'g_desert', 'g_corniche', 'g_viaduc', 'g_pont', 'g_roadl', 'g_port', 'g_city', 'g_vallon', 'f_gpr'],
    rival: { w: 'teo', rk: 'teo', sk: 0.92, aggr: 0.5, trait: 'fra' }, rels: ['ines', 'teo', 'team'],
    goals: [[[['rank', 6]]], [[['rank', 4]]], [[['rank', 2], ['wins', 1]]]], next: 'b3n' },
  b3n: { path: 'V', t: HT('Grand Prix · Nationale', 'Grand Prix · National'), age: 20, cat: 'gp', div: 1, field: 20, skill: 68, sec: 480, qualy: 1, money: 11000, lv: 3,
    cal: ['g_road', 'g_col', 'g_corniche', 'g_desert', 'g_viaduc', 'g_mont', 'g_port', 'g_pont', 'g_city', 'g_roadl', 'g_urbain', 'g_vallon', 'g_corniche', 'f_gpn'],
    rival: { w: 'teo', rk: 'teo', sk: 0.94, aggr: 0.5, trait: 'fra' }, rels: ['ines', 'teo', 'team'],
    goals: [[[['rank', 6]]], [[['rank', 4]]], [[['rank', 3], ['wins', 2]]]], next: 'b3e' },
  b3e: { path: 'V', t: HT('Grand Prix · Élite', 'Grand Prix · Elite'), age: 22, cat: 'gp', div: 2, field: 20, skill: 74, sec: 540, qualy: 1, money: 15000, lv: 4, ach: 'h_gp',
    cal: ['g_vallon', 'g_desert', 'g_col', 'g_corniche', 'g_viaduc', 'g_road', 'g_mont', 'g_port', 'g_pont', 'g_city', 'g_roadl', 'g_urbain', 'g_col', 'g_corniche', 'g_vallon', 'f_gpe'],
    rival: { w: 'teo', rk: 'teo', sk: 0.96, aggr: 0.52, trait: 'fra' }, rels: ['ines', 'teo', 'team'],
    goals: [[[['rank', 8]]], [[['rank', 5]]], [[['rank', 1]]]], next: 'vfin' }
});
HIST_ORDER.push('b1', 'b2a', 'b2s', 'b3r', 'b3n', 'b3e', 'vfin', 'vwait');
HIST_PATHS.V = 'b1';
HIST_FINAL.V = { k: 3, pre: 'vfin_a', post: 'vfin_b', fin: 'vfin', end: 'vwait', title: HT('TON HISTOIRE · LA VOIE VITESSE', 'YOUR STORY · THE SPEED PATH'), rels: ['ines'] };
HIST_PATH_ACH.V = 'h_speed';
Object.assign(HIST_STAGES, {
  b1: HIST_SEASONS.b1.t, b2s: HIST_SEASONS.b2s.t, b2a: HIST_SEASONS.b2a.t, b3r: HIST_SEASONS.b3r.t, b3n: HIST_SEASONS.b3n.t, b3e: HIST_SEASONS.b3e.t,
  vfin: HT('Le Grand Prix de Port-Azur', 'The Port-Azur Grand Prix'), vwait: HT('Voie Vitesse terminée', 'Speed path complete')
});

/* ---------- la course finale de la voie : Grand Prix de Port-Azur, de nuit, sur invitation, hors championnat
   (20 voitures ; Téo et Yanis invités ; Inès à la radio) ---------- */
HIST_PRO[3] = {
  kind: 'final', t: HT('Grand Prix de Port-Azur · de nuit', 'Port-Azur Grand Prix · at night'), track: 'riviera', laps: 10, sec: 600, field: 20, sky: 'night', skill: 80, disc: 'gp',
  radio: [
    { lap: 1, w: 'ines', t: HT('Pneus froids, murs proches. Le premier tour, on le finit.', 'Cold tyres, close walls. The first lap, you just finish it.') },
    { lap: 3, w: 'ines', t: HT('Aileron mobile ouvert à partir de maintenant. Téo freine tard partout. À la sortie des virages lents, il patine. Sois là.', 'Moving wing open from now on. Téo brakes late everywhere. Out of the slow corners, he spins his wheels. Be there.') },
    { lap: 6, w: 'sam', t: HT('Les pneus tiennent. Tu as de la marge, ou presque.', 'The tyres are holding. You have some margin, more or less.') },
    { last: 1, w: 'ines', t: HT('Dernier tour. Pas de mur, pas de regret. Va.', 'Last lap. No wall, no regrets. Go.') }
  ],
  setup(Gm, st, p) {
    const teo = Gm.cars[HIST_TEO], yan = Gm.cars[2], rest = Gm.cars.filter((c) => c !== p && c !== teo && c !== yan && !c.absent);
    for (const c of rest) if (c.ai) c.ai.skill = 0.72 + 0.22 * Career.skillOf(11, c.id);
    if (teo && teo.ai) { teo.name = 'Téo Brandt'; teo.tag = 'BRA'; teo.ai.skill = 0.97; teo.ai.aggr = clamp(0.45 + 0.05 * st.rel.riv - 0.04 * st.rel.teo, 0.1, 0.85); }
    if (yan && yan.ai) { yan.name = 'Yanis Delorme'; yan.tag = 'DEL'; yan.ai.skill = 0.95; yan.ai.aggr = 0.4; }
    const first = st.flags.t_b3e ? [p, teo, yan] : [teo, p, yan];          // le titre de l'Élite donne la pole
    Rules.regrid(Gm, first.concat(rest).filter(Boolean)); Gm.updateRanking();
  },
  result(st, r) {
    st.flags.f_done = 1;
    if (!r.out && r.rank === 1) { st.flags.f_win = 1; st.wins++; st.rep = clamp(st.rep + 5, 0, 100); }
    if (r.teo) { st.flags.f_teo = 1; Hist.award('h_duel'); st.rel.teo = clamp(st.rel.teo + 1, -3, 3); }
  }
};

/* ---------- scènes ---------- */
HIST_SCENES.push(
  /* ===== B1 · Formule régionale ===== */
  { id: 'b1_new', k: 'b1', on: 'pre', r: 1, at: 'paddock', cards: [
    { t: HT('Rocher Racing. Un atelier blanc, trois monoplaces sur des chandelles, et un silence de bibliothèque.', 'Rocher Racing. A white workshop, three single-seaters on stands, and the silence of a library.') },
    { w: 'ines', t: HT('Ta voiture. Une monoplace de formule régionale : un moteur turbo de 270 chevaux, 690 kilos avec toi dedans. Pas d\'aileron mobile, et une gomme unique.', 'Your car. A regional formula single-seater: a 270-horsepower turbo engine, 690 kilos with you in it. No moving wing, one tyre compound.') },
    { w: 'sam', t: HT('Surprise. Inès cherchait un mécanicien stagiaire, et Odile m\'a recommandé. Je crois qu\'elle voulait garder un œil sur toi.', 'Surprise. Inès was looking for a trainee mechanic, and Odile recommended me. I think she wanted to keep an eye on you.') },
    { w: 'claire', at: 'bureau', t: HT('Claire Dumas, agent. Je m\'occupe des contrats et des sponsors. Toi, tu t\'occupes des dixièmes.', 'Claire Dumas, agent. I handle contracts and sponsors. You handle the tenths.') },
    { w: 'ines', t: HT('Dix manches. L\'objectif : {goals}. La finale se court sur la Corniche, au coucher du soleil.', 'Ten rounds. The target: {goals}. The final is on the Corniche, at sunset.') },
    { w: 'teo', t: HT('Salut. Oui, je suis là aussi. Brandt Automobiles sur les pontons : mon père a payé la peinture.', 'Hi. Yes, I\'m here too. Brandt Automobiles on the sidepods: my dad paid for the paint.') },
    { w: 'hero', ask: [
      { t: HT('Ça me fait plaisir de te voir.', 'It\'s good to see you.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('Moi aussi. Mais sur la piste, je ne te connais pas.', 'Same. But on track, I don\'t know you.') }] },
      { t: HT('La peinture, ça ne va pas plus vite.', 'Paint doesn\'t make you faster.'), fx: { riv: 1 }, then: [{ w: 'teo', t: HT('On verra au premier freinage.', 'We\'ll see at the first braking zone.') }] }
    ] }
  ] },
  { id: 'b1_spon', k: 'b1', on: 'post', r: 2, at: 'bureau', cards: [
    { w: 'claire', t: HT('Un magasin de vélos de ta ville veut son nom sur ton casque. Cent cinquante euros par course. Ce n\'est pas la fortune, mais c\'est un début.', 'A bike shop in your town wants its name on your helmet. A hundred and fifty euros a race. Not a fortune, but it\'s a start.') },
    { w: 'hero', ask: [
      { t: HT('J\'accepte. C\'est à vélo que j\'ai appris les trajectoires.', 'I accept. A bike is where I learned racing lines.'), fx: { spon: 'velo', rep: 1 }, then: [{ w: 'claire', t: HT('Je signe pour toi. Souris sur la photo.', 'I\'ll sign for you. Smile for the photo.') }] },
      { t: HT('Pas encore. D\'abord des résultats.', 'Not yet. Results first.'), then: [{ w: 'claire', t: HT('Comme tu veux. Ils rappelleront. Ou pas.', 'As you like. They\'ll call back. Or not.') }] }
    ] }
  ] },
  { id: 'b1_window', k: 'b1', on: 'pre', r: 3, at: 'paddock', cards: [
    { t: HT('Avant les essais, Inès t\'installe devant un écran couvert de courbes. Quatre chiffres clignotent en haut à droite.', 'Before practice, Inès sits you in front of a screen covered in curves. Four numbers blink in the top right corner.') },
    { w: 'ines', t: HT('Ces quatre chiffres, ce sont tes pneus. Trop froids, ils glissent. Trop chauds, ils fondent. Entre les deux, il y a une fenêtre.', 'Those four numbers are your tyres. Too cold, they slide. Too hot, they melt. In between, there\'s a window.') },
    { w: 'ines', t: HT('Ta course entière se joue dans cette fenêtre. Comment tu les y mets, au départ ?', 'Your whole race is played inside that window. How do you get them there at the start?') },
    { w: 'hero', ask: [
      { t: HT('Freinages appuyés et accélérations franches dès le premier tour.', 'Hard braking and firm throttle from the first lap.'), fx: { tip: 'window', ines: 1 }, then: [{ w: 'ines', t: HT('Bien. Et pas de zigzag inutile : ça use plus que ça chauffe.', 'Good. And no pointless weaving: it wears them more than it warms them.') }] },
      { t: HT('Doucement. Ils viendront tout seuls.', 'Gently. They\'ll come up on their own.'), then: [{ w: 'ines', t: HT('Doucement, tu perds trois places au premier tour. Regarde les chiffres à la prochaine course, et on en reparle.', 'Gently, you lose three places on lap one. Watch the numbers next race, and we\'ll talk again.') }] }
    ] },
    { w: 'sam', t: HT('J\'ai mis les températures en gros sur le volant. Comme ça, pas d\'excuse.', 'I put the temperatures in big digits on the wheel. No excuses.') }
  ] },
  { id: 'b1_pen', k: 'b1', on: 'post', r: 4, at: 'paddock', cards: [
    { t: HT('Le directeur de course a affiché la liste : quatre pilotes pénalisés pour avoir dépassé les limites de la piste. Cinq secondes chacun.', 'The race director has posted the list: four drivers penalised for exceeding track limits. Five seconds each.') },
    { w: 'ines', t: HT('Cinq secondes, c\'est trois places ici. Les lignes blanches font partie de la piste. Ce qu\'il y a derrière, non.', 'Five seconds is three places here. The white lines are part of the track. What\'s beyond them isn\'t.') },
    { w: 'hero', ask: [
      { t: HT('Deux roues dans les lignes. Toujours.', 'Two wheels inside the lines. Always.'), fx: { ines: 1, flag: 'limits' }, then: [{ w: 'ines', t: HT('C\'est tout ce que je demande.', 'That\'s all I ask.') }] },
      { t: HT('Si tout le monde le fait, je le fais aussi.', 'If everyone does it, so will I.'), fx: { ines: -1 }, then: [{ w: 'ines', t: HT('Alors tout le monde sera pénalisé. Sauf ceux qui m\'écoutent.', 'Then everyone gets penalised. Except the ones who listen to me.') }] }
    ] }
  ] },
  { id: 'b1_sim', k: 'b1', on: 'pre', r: 6, at: 'paddock', cards: [
    { w: 'ines', t: HT('Pluie annoncée au Vallon. L\'équipe a un simulateur au sous-sol. Les soirées sont à toi, si tu les veux.', 'Rain forecast at Vallon. The team has a simulator in the basement. The evenings are yours, if you want them.') },
    { w: 'hero', ask: [
      { t: HT('Je prends toutes les soirées.', 'I\'ll take every evening.'), fx: { form: 1, ines: 1 }, then: [{ w: 'ines', t: HT('Je laisse la clé à Sam. Éteins en partant.', 'I\'ll leave the key with Sam. Turn it off when you leave.') }] },
      { t: HT('Deux soirées. Le reste, c\'est pour les amis.', 'Two evenings. The rest is for friends.'), fx: { sam: 1 }, then: [{ w: 'sam', t: HT('Bonne idée. Moi aussi, j\'ai des amis. Enfin, toi.', 'Good idea. I have friends too. Well, you.') }] }
    ] }
  ] },
  { id: 'b1_teo', k: 'b1', on: 'post', r: 7, at: 'maison', cards: [
    { t: HT('Un message de Téo, tard le soir.', 'A message from Téo, late at night.') },
    { w: 'teo', t: HT('Mon père a regardé la course à la télé. Il m\'a demandé pourquoi c\'est toi qui avais pris la pole. Je n\'avais pas de réponse.', 'My dad watched the race on TV. He asked me why you got pole. I didn\'t have an answer.') },
    { w: 'hero', ask: [
      { t: HT('Viens rouler au simulateur avec moi demain.', 'Come and drive the simulator with me tomorrow.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('D\'accord. Mais tu ne le dis à personne.', 'Fine. But you don\'t tell anyone.') }] },
      { t: HT('Dis-lui que je recommencerai.', 'Tell him I\'ll do it again.'), fx: { riv: 1 }, then: [{ w: 'teo', t: HT('Il va adorer. Moi aussi, en fait.', 'He\'ll love that. So will I, actually.') }] }
    ] }
  ] },
  { id: 'b1_last', k: 'b1', on: 'grid', r: 10, at: 'port', cards: [
    { t: HT('Finale sur la Corniche. Le soleil descend sur la mer. Dix-huit monoplaces, et un classement qui se resserre.', 'Final on the Corniche. The sun is setting over the sea. Eighteen single-seaters, and a tightening table.') },
    { w: 'ines', t: HT('Pneus dans la fenêtre au deuxième virage. Ensuite, c\'est à toi.', 'Tyres in the window by turn two. After that, it\'s yours.') }
  ] },

  /* ===== B2s · Formule Espoirs ===== */
  { id: 'b2s_new', k: 'b2s', on: 'pre', r: 1, at: 'paddock', cards: [
    { t: HT('Vingt voitures identiques, alignées comme des crayons. De l\'autre côté du grillage, les camions du Grand Prix. On entend leurs moteurs.', 'Twenty identical cars, lined up like pencils. On the other side of the fence, the Grand Prix trucks. You can hear their engines.') },
    { w: 'claire', t: HT('Formule Espoirs. La dernière marche. Dix manches, la même voiture pour tout le monde, et des patrons d\'écurie qui prennent des notes. L\'objectif : {goals}.', 'Formula Espoirs. The last step. Ten rounds, the same car for everyone, and team bosses taking notes. The target: {goals}.') },
    { w: 'sam', t: HT('Six cent vingt chevaux. Le double de l\'an dernier. Inès m\'envoie avec toi. Elle dit que c\'est pour ma formation.', 'Six hundred and twenty horsepower. Double last year\'s. Inès is sending me with you. She says it\'s for my training.') },
    { if: (st) => !st.seen.b2a_new, w: 'yanis', t: HT('Yanis Delorme. Avant, je roulais en électrique. Là-bas, on apprend à ne rien gaspiller. Tu verras, ça sert aussi avec des pneus.', 'Yanis Delorme. I used to race electric cars. Over there, you learn to waste nothing. You\'ll see, it works with tyres too.') },
    { if: (st) => !!st.seen.b2a_new, w: 'yanis', t: HT('Encore toi. Plus de batterie, plus d\'excuse. Ici, ce qu\'on gaspille, ce sont les pneus.', 'You again. No more battery, no more excuses. Here, what you waste is tyres.') },
    { w: 'hero', ask: [
      { t: HT('Merci du conseil.', 'Thanks for the tip.'), fx: { rep: 1 }, then: [{ w: 'yanis', t: HT('Ce n\'était pas un conseil. C\'était un avertissement.', 'It wasn\'t a tip. It was a warning.') }] },
      { t: HT('On verra qui gaspille le premier.', 'We\'ll see who wastes them first.'), fx: { flag: 'yan_cheek' }, then: [{ w: 'yanis', t: HT('Voilà une question intéressante.', 'Now that\'s an interesting question.') }] }
    ] }
  ] },
  { id: 'b2s_grid', k: 'b2s', on: 'pre', r: 2, at: 'paddock', cards: [
    { w: 'sam', t: HT('Deux courses par week-end. D\'abord le sprint, sans arrêt : les dix premiers des qualifications partent à l\'envers. Ensuite la grande course, dans le bon ordre.', 'Two races a weekend. First the sprint, no stops: the top ten from qualifying start in reverse. Then the main race, in the right order.') },
    { w: 'sam', t: HT('Donc, si tu fais la pole, tu pars dixième au sprint. Ça te va ?', 'So if you take pole, you start the sprint tenth. All right with you?') },
    { w: 'hero', ask: [
      { t: HT('Très bien. Neuf voitures à doubler devant les patrons.', 'Fine. Nine cars to pass in front of the bosses.'), fx: { flag: 'spr_att', rep: 1 }, then: [{ w: 'sam', t: HT('J\'aime ta façon de compter. Ramène l\'aileron entier.', 'I like the way you count. Bring the wing back in one piece.') }] },
      { t: HT('Je prends les points, et je garde la voiture pour la suite.', 'I take the points and save the car for later.'), fx: { flag: 'spr_wait', sam: 1 }, then: [{ w: 'sam', t: HT('Merci. Je répare déjà assez de choses comme ça.', 'Thanks. I fix enough things as it is.') }] }
    ] }
  ] },
  { id: 'b2s_spon', k: 'b2s', on: 'post', r: 2, at: 'bureau', cards: [
    { w: 'claire', t: HT('Un lunetier veut son nom sur ta visière. Deux cent cinquante euros par course. Ils trouvent que tu regardes loin.', 'An eyewear maker wants its name on your visor. Two hundred and fifty euros a race. They say you look far ahead.') },
    { w: 'hero', ask: [
      { t: HT('Oui. Tant que je vois encore la piste.', 'Yes. As long as I can still see the track.'), fx: { spon: 'lune' }, then: [{ w: 'claire', t: HT('Un centimètre de haut, pas plus. J\'ai mesuré.', 'One centimetre high, no more. I measured it.') }] },
      { t: HT('Non. La visière reste vide.', 'No. The visor stays empty.'), then: [{ w: 'claire', t: HT('Vide comme ton compte. Comme tu veux.', 'Empty like your bank account. Up to you.') }] }
    ] }
  ] },
  { id: 'b2s_tyres', k: 'b2s', on: 'post', r: 3, at: 'paddock', cards: [
    { w: 'sam', t: HT('Regarde tes pneus tendres. Trois tours superbes, puis plus rien. Ceux de Yanis sont encore bons au huitième.', 'Look at your soft tyres. Three superb laps, then nothing. Yanis\'s are still good on lap eight.') },
    { w: 'hero', ask: [
      { t: HT('Je les chauffe doucement au départ.', 'I\'ll bring them in gently at the start.'), fx: { tip: 'soft', sam: 1 }, then: [{ w: 'sam', t: HT('Voilà. Deux tours sages, et ils te le rendent à la fin.', 'There you go. Two quiet laps, and they pay you back at the end.') }] },
      { t: HT('Trois tours superbes, ça fait trois dépassements.', 'Three superb laps makes three overtakes.'), then: [{ w: 'sam', t: HT('Et ensuite cinq tours pour les rendre. Je compte, moi aussi.', 'And then five laps to give them back. I can count too.') }] }
    ] }
  ] },
  { id: 'b2s_teo', k: 'b2s', on: 'post', r: 5, at: 'maison', cards: [
    { w: 'teo', t: HT('Je ne cours pas cette année. Mon père m\'a acheté des essais en Grand Prix. Une piste vide, et moi dessus.', 'I\'m not racing this year. My dad bought me Grand Prix testing. An empty track, and me on it.') },
    { w: 'hero', ask: [
      { t: HT('Ça doit être long, sans personne à doubler.', 'Must feel long, with nobody to pass.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('Très. Garde-moi une place à côté de toi sur la grille.', 'Very. Keep me a spot next to you on the grid.') }] },
      { t: HT('Moi, je préfère gagner ma place.', 'I\'d rather earn my seat.'), fx: { riv: 1, teo: -1 }, then: [{ w: 'teo', t: HT('Alors gagne-la vite. J\'y serai avant toi.', 'Then earn it fast. I\'ll be there before you.') }] }
    ] }
  ] },
  { id: 'b2s_ines', k: 'b2s', on: 'post', r: 8, at: 'paddock', cards: [
    { w: 'ines', t: HT('J\'ai vu toute la course depuis le muret d\'en face. Rocher Racing entre en Grand Prix l\'an prochain, en Régionale. Il me manque un pilote.', 'I watched the whole race from the wall across the way. Rocher Racing enters Grand Prix next year, in the Regional. I\'m one driver short.') },
    { w: 'hero', ask: [
      { t: HT('Garde la place pour moi.', 'Keep the seat for me.'), fx: { ines: 1, flag: 'ines_gp' }, then: [{ w: 'ines', t: HT('Je la garde. Finis ta saison comme il faut.', 'I\'ll keep it. Finish your season properly.') }] },
      { t: HT('Je regarderai toutes les offres.', 'I\'ll look at every offer.'), fx: { rep: 1 }, then: [{ w: 'ines', t: HT('C\'est normal. C\'est ce que je t\'aurais conseillé.', 'That\'s fair. It\'s what I would have told you to do.') }] }
    ] }
  ] },
  { id: 'b2s_last', k: 'b2s', on: 'grid', r: 10, at: 'paddock', cards: [
    { t: HT('Finale au Parc Royal, dans la lumière du soir. Au bord de la piste, une rangée de vestes sombres : les patrons du Grand Prix. Aucun ne sourit.', 'Final at Parc Royal, in the evening light. Along the track, a row of dark jackets: the Grand Prix bosses. None of them is smiling.') },
    { w: 'sam', t: HT('Ne les regarde pas. Regarde le feu. Eux, ils te regarderont après.', 'Don\'t look at them. Look at the lights. They\'ll look at you afterwards.') }
  ] },

  /* ===== B2a · Formule électrique : la voie électrique, et les récits commencés avant la Formule Espoirs ===== */
  { id: 'b2a_new', k: 'b2a', on: 'pre', r: 1, at: 'ville', cards: [
    { t: HT('Une ville, la nuit. Des murs de béton, des grillages, et des voitures qui passent sans un bruit de moteur, juste un sifflement.', 'A city at night. Concrete walls, fences, and cars that pass without an engine note, just a whistle.') },
    { w: 'claire', t: HT('Formule électrique. {team} te prend pour une saison. Dix manches, presque toutes en ville. L\'objectif : {goals}.', 'Electric formula. {team} is taking you for a season. Ten rounds, nearly all in town. The target: {goals}.') },
    { w: 'sam', t: HT('Inès m\'envoie avec toi. Elle dit que c\'est bon pour ma formation. Moi, je crois qu\'elle te surveille.', 'Inès is sending me with you. She says it\'s good for my training. I think she\'s keeping an eye on you.') },
    { w: 'yanis', t: HT('Yanis Delorme. Trois saisons ici. Conseil gratuit : l\'énergie, c\'est comme l\'argent. Qui la dépense au début la regrette à la fin.', 'Yanis Delorme. Three seasons here. Free advice: energy is like money. Spend it early and you regret it at the end.') },
    { w: 'hero', ask: [
      { t: HT('Merci. Je note.', 'Thanks. Noted.'), fx: { rep: 1 }, then: [{ w: 'yanis', t: HT('Note bien. Je ne le répéterai pas en course.', 'Note it well. I won\'t repeat it during the race.') }] },
      { t: HT('Et des conseils gratuits, il t\'en reste combien ?', 'And how many free tips do you have left?'), fx: { flag: 'yan_cheek' }, then: [{ w: 'yanis', t: HT('Plus aucun pour toi.', 'None for you.') }] }
    ] }
  ] },
  { id: 'b2a_attack', k: 'b2a', on: 'pre', r: 2, at: 'ville', cards: [
    { w: 'sam', t: HT('Le mode attaque. Deux fois par course, touche X ou le bouton : quarante-cinq secondes avec plus de puissance. Mais la batterie, elle, ne revient pas.', 'Attack mode. Twice a race, X key or the button: forty-five seconds with more power. But the battery doesn\'t come back.') },
    { w: 'sam', t: HT('Tu le prends quand ?', 'When do you use it?') },
    { w: 'hero', ask: [
      { t: HT('Tôt. Je pars devant et je gère.', 'Early. I get ahead and manage it.'), fx: { flag: 'att_early' }, then: [{ w: 'sam', t: HT('Alors garde de la batterie pour la fin. Yanis attend toujours ce moment-là.', 'Then save battery for the end. Yanis always waits for that moment.') }] },
      { t: HT('Tard. Quand les autres n\'en ont plus.', 'Late. When the others have none left.'), fx: { flag: 'att_late', sam: 1 }, then: [{ w: 'sam', t: HT('Patient. J\'aime bien. Yanis aussi aime bien, c\'est ça le problème.', 'Patient. I like it. Yanis likes it too, that\'s the problem.') }] }
    ] }
  ] },
  { id: 'b2a_spon', k: 'b2a', on: 'post', r: 2, at: 'bureau', cards: [
    { w: 'claire', t: HT('Un fabricant de bornes de recharge veut une petite place sur l\'aileron. Deux cent cinquante euros par course.', 'A charging-station maker wants a small spot on the wing. Two hundred and fifty euros a race.') },
    { w: 'hero', ask: [
      { t: HT('Oui. C\'est le bon sponsor pour cette voiture.', 'Yes. It\'s the right sponsor for this car.'), fx: { spon: 'volt' }, then: [{ w: 'claire', t: HT('C\'est signé. Ils veulent une photo à côté d\'une borne. Évidemment.', 'Signed. They want a photo next to a charger. Obviously.') }] },
      { t: HT('Non. L\'aileron reste propre.', 'No. The wing stays clean.'), then: [{ w: 'claire', t: HT('Propre et vide. Comme tu veux.', 'Clean and empty. Up to you.') }] }
    ] }
  ] },
  { id: 'b2a_regen', k: 'b2a', on: 'post', r: 3, at: 'ville', cards: [
    { w: 'sam', t: HT('Regarde la courbe de batterie. Tu freines tard, tu freines fort : tu récupères peu. Lève le pied un peu avant, et la batterie remonte.', 'Look at the battery curve. You brake late, you brake hard: you recover little. Lift a little earlier, and the battery climbs back.') },
    { w: 'hero', ask: [
      { t: HT('D\'accord. Je lève avant chaque gros freinage.', 'All right. I\'ll lift before every big braking zone.'), fx: { tip: 'regen', sam: 1 }, then: [{ w: 'sam', t: HT('Tu vas gagner deux tours de batterie. Ce n\'est pas rien.', 'You\'ll gain two laps of battery. That\'s not nothing.') }] },
      { t: HT('Je freine tard. C\'est comme ça que je dépasse.', 'I brake late. That\'s how I overtake.'), then: [{ w: 'sam', t: HT('Alors on finira à sec. Je te préviens, c\'est tout.', 'Then we\'ll run dry. I\'m warning you, that\'s all.') }] }
    ] }
  ] },
  { id: 'b2a_teo', k: 'b2a', on: 'post', r: 5, at: 'maison', cards: [
    { w: 'teo', t: HT('Je fais des essais en Grand Prix la semaine prochaine. Deux jours. Mon père a acheté les deux jours.', 'I\'m testing in Grand Prix next week. Two days. My dad bought both days.') },
    { w: 'hero', ask: [
      { t: HT('Bravo. Raconte-moi tout après.', 'Well done. Tell me everything afterwards.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('Promis. Je te dirai où sont les murs.', 'Promise. I\'ll tell you where the walls are.') }] },
      { t: HT('Acheter des jours d\'essais, ça s\'appelle comment, déjà ?', 'Buying test days, what\'s that called again?'), fx: { riv: 1, teo: -1 }, then: [{ w: 'teo', t: HT('Ça s\'appelle avoir de la chance. Tu en auras peut-être un jour.', 'It\'s called being lucky. Maybe you\'ll get some one day.') }] }
    ] }
  ] },
  { id: 'b2a_ines', k: 'b2a', on: 'post', r: 8, at: 'paddock', cards: [
    { w: 'ines', t: HT('Rocher Racing prépare son entrée en Grand Prix. Si un jour tu veux y venir, dis-le-moi. Si tu restes en électrique, je viendrai te voir courir quand même.', 'Rocher Racing is preparing to enter Grand Prix. If you ever want to come, tell me. If you stay in electric racing, I\'ll come and watch you anyway.') },
    { w: 'hero', ask: [
      { t: HT('Garde-moi une place.', 'Keep me a seat.'), fx: { ines: 1, flag: 'ines_gp' }, then: [{ w: 'ines', t: HT('C\'est noté. Finis d\'abord ta saison comme il faut.', 'Noted. First, finish your season properly.') }] },
      { t: HT('Je me sens bien ici. On verra.', 'I feel good here. We\'ll see.'), fx: { rep: 1 }, then: [{ w: 'ines', t: HT('C\'est normal. C\'est ce que je t\'aurais conseillé.', 'That\'s fair. It\'s what I would have told you to do.') }] }
    ] }
  ] },
  { id: 'b2a_last', k: 'b2a', on: 'grid', r: 10, at: 'ville', cards: [
    { t: HT('Finale en ville, de nuit. Les murs brillent sous les projecteurs. Vingt voitures, et pas un bruit de moteur.', 'Final in town, at night. The walls gleam under the floodlights. Twenty cars, and not one engine note.') },
    { w: 'sam', t: HT('Garde cinq pour cent de batterie pour le dernier tour. Pas quatre. Cinq.', 'Keep five percent battery for the last lap. Not four. Five.') }
  ] },

  /* ===== B3 · Grand Prix ===== */
  { id: 'b3r_new', k: 'b3r', on: 'pre', r: 1, at: 'paddock', cards: [
    { t: HT('Grand Prix. Des camions-ateliers grands comme des maisons, des écrans partout, et des gens qui parlent en millièmes.', 'Grand Prix. Team trucks the size of houses, screens everywhere, and people talking in thousandths.') },
    { if: (st) => st.team === 'rocher', w: 'ines', t: HT('On y est. Même atelier blanc, plus grand. Et toujours le même silence.', 'Here we are. Same white workshop, bigger. And still the same silence.') },
    { if: (st) => st.team === 'kervran', w: 'solene', fx: { flag: 'met_sol' }, t: HT('Solène Kervran. Je dirige cette écurie depuis vingt ans. Je ne promets rien. Je mesure tout.', 'Solène Kervran. I\'ve run this team for twenty years. I promise nothing. I measure everything.') },
    { w: 'claire', t: HT('Douze manches en Régionale. L\'objectif : {goals}. Départ arrêté, aileron mobile, deux gommes à utiliser dans chaque course.', 'Twelve rounds in the Regional. The target: {goals}. Standing starts, moving wing, two compounds to use in every race.') },
    { w: 'claire', t: HT('Et le parc fermé : après les qualifications, plus personne ne touche aux réglages. Choisis-les avant.', 'And parc fermé: after qualifying, nobody touches the setup. Choose it beforehand.') },
    { w: 'teo', t: HT('Même catégorie, même division. Comme aux Tilleuls, en plus cher.', 'Same category, same division. Like Les Tilleuls, only more expensive.') },
    { w: 'hero', ask: [
      { t: HT('Comme aux Tilleuls : je finis devant.', 'Like Les Tilleuls: I finish ahead.'), fx: { riv: 1 }, then: [{ w: 'teo', t: HT('Aux Tilleuls, j\'avais douze ans. J\'ai grandi.', 'At Les Tilleuls I was twelve. I\'ve grown up.') }] },
      { t: HT('Comme aux Tilleuls : on se serre la main après.', 'Like Les Tilleuls: we shake hands afterwards.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('Après. Pas pendant.', 'Afterwards. Not during.') }] }
    ] }
  ] },
  { id: 'b3r_drs', k: 'b3r', on: 'post', r: 2, at: 'paddock', cards: [
    { if: (st) => st.hist.some((h) => h.k === 'b2s'), w: 'ines', t: HT('L\'aileron mobile, tu le connais depuis les Espoirs. Même règle : dès le troisième tour, à moins d\'une seconde de la voiture de devant. Mais ici, tout arrive plus vite.', 'You know the moving wing from Espoirs. Same rule: from the third lap, within a second of the car ahead. But here, everything comes at you faster.') },
    { if: (st) => !st.hist.some((h) => h.k === 'b2s'), w: 'ines', t: HT('L\'aileron mobile. À partir du troisième tour, si tu es à moins d\'une seconde de la voiture de devant, il s\'ouvre dans les lignes droites. Moins de traînée, plus de vitesse.', 'The moving wing. From the third lap, if you\'re within a second of the car ahead, it opens on the straights. Less drag, more speed.') },
    { w: 'ines', t: HT('Le dépassement se prépare un virage avant. Sors bien du virage lent, colle-toi, et la ligne droite fait le reste.', 'The pass is prepared one corner earlier. Exit the slow corner well, stay close, and the straight does the rest.') }
  ] },
  { id: 'b3r_tyres', k: 'b3r', on: 'pre', r: 4, at: 'paddock', cards: [
    { w: 'ines', t: HT('Deux gommes obligatoires. La tendre va vite et meurt jeune. La dure dure. Tu pars avec laquelle ?', 'Two compounds, both mandatory. The soft is fast and dies young. The hard lasts. Which one do you start on?') },
    { w: 'hero', ask: [
      { t: HT('Tendre au départ, pour gagner des places.', 'Soft at the start, to gain places.'), fx: { flag: 'tyre_soft' }, then: [{ w: 'ines', t: HT('D\'accord. Alors l\'arrêt au stand se fera tôt. Sam, prépare les dures.', 'Fine. Then the pit stop comes early. Sam, get the hards ready.') }] },
      { t: HT('Dure au départ, tendre pour attaquer à la fin.', 'Hard at the start, soft to attack at the end.'), fx: { flag: 'tyre_hard', ines: 1 }, then: [{ w: 'ines', t: HT('Patient. Les dix derniers tours seront à toi.', 'Patient. The last ten laps will be yours.') }] }
    ] }
  ] },
  { id: 'b3r_lou', k: 'b3r', on: 'post', r: 6, at: 'bureau', cards: [
    { w: 'lou', t: HT('Lou Mercier, tu te souviens ? Je couvre le Grand Prix maintenant. Une question : Téo ou toi, qui ira le plus loin ?', 'Lou Mercier, remember? I cover Grand Prix now. One question: Téo or you, who goes further?') },
    { w: 'hero', ask: [
      { t: HT('Nous deux.', 'Both of us.'), fx: { teo: 1, rep: 1 }, then: [{ w: 'lou', t: HT('Réponse prudente. Je l\'écris quand même.', 'A careful answer. I\'ll print it anyway.') }] },
      { t: HT('Moi.', 'Me.'), fx: { riv: 1, rep: 2 }, then: [{ w: 'lou', t: HT('Ça, c\'est un titre.', 'Now that\'s a headline.') }] },
      { t: HT('Repose-moi la question dans trois ans.', 'Ask me again in three years.'), fx: { rep: 1 }, then: [{ w: 'lou', t: HT('Je note la date.', 'I\'ll note the date.') }] }
    ] }
  ] },
  { id: 'b3n_new', k: 'b3n', on: 'pre', r: 1, at: 'paddock', cards: [
    { t: HT('La Nationale. Les tribunes sont plus pleines, les camions plus grands, et les erreurs coûtent plus cher.', 'The National. Fuller stands, bigger trucks, and mistakes cost more.') },
    { if: (st) => st.team === 'kervran' && !st.flags.met_sol, w: 'solene', fx: { flag: 'met_sol' }, t: HT('Solène Kervran. Je dirige cette écurie depuis vingt ans. Je ne promets rien. Je mesure tout.', 'Solène Kervran. I\'ve run this team for twenty years. I promise nothing. I measure everything.') },
    { if: (st) => st.team === 'vauclair' && !st.flags.met_vau, w: 'claire', fx: { flag: 'met_vau' }, t: HT('Vauclair Course. L\'écurie la plus riche du plateau. Ils ont trois ingénieurs par voiture et un cuisinier.', 'Vauclair Racing. The richest team in the field. Three engineers per car, and a chef.') },
    { w: 'claire', t: HT('Quatorze manches. L\'objectif : {goals}. Les premiers montent en Élite.', 'Fourteen rounds. The target: {goals}. The top finishers move up to the Elite.') },
    { w: 'ines', t: HT('Je reste ton ingénieure, quelle que soit la couleur de la voiture. C\'est écrit dans ton contrat. J\'ai demandé à Claire.', 'I stay your engineer, whatever colour the car is. It\'s in your contract. I asked Claire.') }
  ] },
  { id: 'b3n_teo', k: 'b3n', on: 'post', r: 5, at: 'maison', cards: [
    { w: 'teo', t: HT('Mon père veut m\'acheter une place en Élite. Je lui ai dit non. Je veux la gagner. Comme toi.', 'My dad wants to buy me a seat in the Elite. I said no. I want to earn it. Like you.') },
    { w: 'hero', ask: [
      { t: HT('Alors gagne-la. Je t\'attends là-haut.', 'Then earn it. I\'ll wait for you up there.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('Ne m\'attends pas trop. Je pourrais arriver avant toi.', 'Don\'t wait too long. I might get there first.') }] },
      { t: HT('Il faudra d\'abord passer devant moi.', 'You\'ll have to get past me first.'), fx: { riv: 1 }, then: [{ w: 'teo', t: HT('C\'est prévu. Dimanche.', 'That\'s the plan. Sunday.') }] }
    ] }
  ] },
  { id: 'b3n_rain', k: 'b3n', on: 'pre', r: 9, at: 'ville', cards: [
    { w: 'ines', t: HT('Ville de nuit. La pluie peut tomber pendant la course. Si elle tombe, on rentre au stand au premier tour où tu sens la voiture flotter. Pas au deuxième.', 'City at night. Rain may fall during the race. If it does, you pit on the first lap the car feels like it\'s floating. Not the second.') },
    { w: 'sam', t: HT('Et si elle ne tombe pas, on ne parle plus jamais de cette conversation.', 'And if it doesn\'t, we never mention this conversation again.') }
  ] },
  { id: 'b3n_crash', k: 'b3n', on: 'post', r: 10, at: 'paddock', cards: [
    { t: HT('Au stand, l\'équipe regarde un aileron avant en morceaux. Personne ne dit rien. Puis Inès pose sa tasse.', 'In the garage, the team stares at a front wing in pieces. Nobody speaks. Then Inès puts down her cup.') },
    { w: 'ines', t: HT('Un aileron, ça se remplace. Ce que je veux savoir, c\'est ce que tu as appris.', 'A wing can be replaced. What I want to know is what you learned.') },
    { w: 'hero', ask: [
      { t: HT('Que je dois laisser de la place à la corde.', 'That I have to leave room at the apex.'), fx: { ines: 1 }, then: [{ w: 'ines', t: HT('Bien. Ça coûte moins cher qu\'un aileron.', 'Good. That costs less than a wing.') }] },
      { t: HT('Que l\'autre aurait dû freiner.', 'That the other driver should have braked.'), fx: { ines: -1, riv: 1 }, then: [{ w: 'ines', t: HT('Peut-être. Mais c\'est notre aileron qui est en morceaux.', 'Maybe. But it\'s our wing in pieces.') }] }
    ] }
  ] },
  { id: 'b3e_new', k: 'b3e', on: 'pre', r: 1, at: 'paddock', cards: [
    { t: HT('L\'Élite. Seize manches, le titre de la vitesse. Ton portrait est sur l\'affiche, en petit, dans un coin. Celui de Téo est juste à côté.', 'The Elite. Sixteen rounds, the speed title. Your face is on the poster, small, in a corner. Téo\'s is right next to it.') },
    { if: (st) => st.team === 'kervran' && !st.flags.met_sol, w: 'solene', fx: { flag: 'met_sol' }, t: HT('Solène Kervran. Je dirige cette écurie depuis vingt ans. Je ne promets rien. Je mesure tout.', 'Solène Kervran. I\'ve run this team for twenty years. I promise nothing. I measure everything.') },
    { if: (st) => st.team === 'vauclair' && !st.flags.met_vau, w: 'claire', fx: { flag: 'met_vau' }, t: HT('Vauclair Course. L\'écurie la plus riche du plateau. Ils ont trois ingénieurs par voiture et un cuisinier.', 'Vauclair Racing. The richest team in the field. Three engineers per car, and a chef.') },
    { w: 'claire', t: HT('L\'objectif : {goals}. Les journalistes ne parlent que d\'une chose : Téo et toi.', 'The target: {goals}. The journalists talk about only one thing: Téo and you.') },
    { w: 'teo', t: HT('On y est. Tous les deux. Mon père a pleuré. Il dit que c\'est le pollen.', 'Here we are. Both of us. My dad cried. He says it\'s the pollen.') },
    { w: 'ines', t: HT('Pas de calcul cette saison. Une course après l\'autre. Je te parle à la radio seulement si c\'est important.', 'No maths this season. One race at a time. I\'ll only talk on the radio if it matters.') }
  ] },
  { id: 'b3e_odile', k: 'b3e', on: 'post', r: 8, at: 'tilleuls', cards: [
    { t: HT('Un dimanche sans course. Tu passes aux Tilleuls. Odile répare un kart de location, comme il y a dix ans.', 'A Sunday with no race. You drop by Les Tilleuls. Odile is fixing a rental kart, like ten years ago.') },
    { w: 'odile', t: HT('Je regarde toutes tes courses. À la télé, ça a l\'air facile. Je sais que ça ne l\'est pas.', 'I watch all your races. On TV it looks easy. I know it isn\'t.') },
    { w: 'hero', ask: [
      { t: HT('Tu me prêtes un kart ? Trois tours, pour le plaisir.', 'Lend me a kart? Three laps, just for fun.'), fx: { odile: 1 }, then: [{ w: 'odile', t: HT('Le numéro 7. Il tire à droite. Tu sauras faire.', 'Number 7. It pulls right. You\'ll manage.') }] },
      { t: HT('C\'est toi qui m\'as appris à freiner.', 'You taught me to brake.'), fx: { odile: 1 }, then: [{ w: 'odile', t: HT('Je t\'ai appris à freiner. Le reste, tu l\'as trouvé.', 'I taught you to brake. You found the rest.') }] }
    ] }
  ] },
  { id: 'b3e_last', k: 'b3e', on: 'grid', r: 16, at: 'paddock', cards: [
    { t: HT('Dernière manche de l\'Élite. Mont-Belvédère, en fin de journée. Le plus long tour de la saison, et le titre au bout.', 'Last round of the Elite. Mont-Belvédère, late in the day. The longest lap of the season, and the title at the end of it.') },
    { if: (st) => { const c = Hist.careerOf(st); return !!c && Career.rankOf(c, 0) <= 2; }, w: 'ines', t: HT('Le titre peut être pour toi aujourd\'hui. Pour Téo aussi. Pas de calcul : on fait la course.', 'The title can be yours today. Téo\'s too. No maths: we race.') },
    { if: (st) => { const c = Hist.careerOf(st); return !c || Career.rankOf(c, 0) > 2; }, w: 'ines', t: HT('Le titre se joue devant nous. Nous, on joue la meilleure course de la saison. C\'est déjà beaucoup.', 'The title is being fought ahead of us. We\'re racing for the best result of the season. That\'s already a lot.') }
  ] },

  /* ===== rebond sur la voie ===== */
  { id: 'reb_v', k: '*v', on: 'pre', r: 1, again: 1, at: 'paddock', if: (st) => st.att > 0, cards: [
    { w: 'ines', t: HT('Une saison de plus dans la même catégorie. L\'objectif est plus doux : {goals}. On ne recule pas : on prend de l\'élan.', 'One more season in the same category. The target is gentler: {goals}. We\'re not going backwards: we\'re taking a run-up.') },
    { w: 'sam', t: HT('Même voiture. J\'ai refait tout ce qui vibrait. Sauf le volant : il vibre parce que tu le serres trop.', 'Same car. I fixed everything that vibrated. Except the wheel: it vibrates because you grip it too hard.') }
  ] },

  /* ===== le Grand Prix de Port-Azur et la fin de la voie ===== */
  { id: 'vfin_a', k: 'vfin', on: 'go', at: 'port', cards: [
    { t: HT('Fin de saison. Le Grand Prix de Port-Azur, de nuit, sur invitation. Une course hors championnat dans les rues du port. Vingt voitures, les meilleurs de l\'année.', 'End of season. The Port-Azur Grand Prix, at night, by invitation only. A non-championship race through the harbour streets. Twenty cars, the best of the year.') },
    { w: 'teo', t: HT('Rien à gagner, à part le droit de dire qu\'on a gagné ici. Donc tout.', 'Nothing to win, except the right to say you won here. So everything.') },
    { if: (st) => st.rel.teo >= 2, w: 'teo', t: HT('Le premier qui touche un mur paie le dîner.', 'First one to touch a wall pays for dinner.') },
    { w: 'hero', ask: [
      { t: HT('Marché conclu.', 'Deal.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('Je choisis le restaurant le plus cher du port.', 'I\'m picking the most expensive restaurant in the harbour.') }] },
      { t: HT('Je ne touche jamais les murs.', 'I never touch the walls.'), fx: { riv: 1 }, then: [{ w: 'teo', t: HT('Ici, tout le monde touche les murs. Tout le monde.', 'Here, everyone touches the walls. Everyone.') }] }
    ] },
    { w: 'ines', t: HT('Dix tours. Les murs pardonnent moins que les gens. Garde un centimètre de marge, pas deux. Je serai à la radio.', 'Ten laps. The walls forgive less than people do. Keep a centimetre of margin, not two. I\'ll be on the radio.') }
  ] },
  { id: 'vfin_b', k: 'vfin', on: 'go', at: 'gala', cards: [
    { if: (st) => !!st.flags.f_win, t: HT('Tu gagnes le Grand Prix de Port-Azur. Tous les bateaux du port font sonner leur corne en même temps.', 'You win the Port-Azur Grand Prix. Every boat in the harbour sounds its horn at once.') },
    { if: (st) => !st.flags.f_win, t: HT('Le drapeau à damier tombe. Les cornes des bateaux sonnent pour quelqu\'un d\'autre. Dans les stands, ton équipe applaudit quand même. Fort.', 'The chequered flag falls. The boat horns sound for someone else. In the pits, your team cheers anyway. Loudly.') },
    { if: (st) => !!st.flags.f_teo, w: 'teo', t: HT('Bon. Tu freines plus tard que moi. Pour l\'instant. Rendez-vous l\'an prochain, même endroit.', 'Fine. You brake later than I do. For now. See you next year, same place.') },
    { if: (st) => !st.flags.f_teo, w: 'teo', t: HT('Devant toi, dans les rues. Je vais le raconter longtemps. Mais tu m\'as fait transpirer.', 'Ahead of you, in the streets. I\'ll be telling that one for years. But you made me sweat.') },
    { w: 'ines', t: HT('Il y a huit ans, j\'ai envoyé une lettre à un karting de quartier. Je ne regrette pas le timbre.', 'Eight years ago I sent a letter to a little karting club. I don\'t regret the stamp.') },
    { w: 'odile', t: HT('Tu as choisi la vitesse. C\'était la bonne route. Et le bon casque.', 'You chose speed. It was the right road. And the right helmet.') },
    { t: HT('Fin de la voie Vitesse.', 'End of the Speed path.') }
  ] }
);

/* ---------- bilans de fin de saison ---------- */
Object.assign(HIST_END, {
  b1: {
    ok: [{ w: 'ines', t: HT('{rank} au championnat. Objectif rempli. Tu sais maintenant lire quatre chiffres en roulant à deux cents à l\'heure.', '{rank} in the championship. Target met. You can now read four numbers while doing two hundred an hour.') }],
    title: [{ t: HT('Titre de la Formule régionale. Inès n\'applaudit pas. Elle hoche la tête, une fois. Sam dit que chez elle, c\'est une ovation.', 'Regional formula title. Inès doesn\'t clap. She nods, once. Sam says that, for her, it\'s a standing ovation.') }],
    fail: [{ w: 'ines', t: HT('Pas cette fois. Une saison de plus en formule régionale. La voiture n\'a pas fini de t\'apprendre des choses.', 'Not this time. One more season in regional formula. The car hasn\'t finished teaching you.') }],
    forced: [{ w: 'claire', t: HT('L\'objectif n\'y est pas, mais deux écuries de la catégorie au-dessus veulent te voir. Ta régularité leur plaît.', 'The target wasn\'t met, but two teams from the category above want to see you. They like your consistency.') }]
  },
  b2s: {
    ok: [{ w: 'claire', t: HT('{rank} en Formule Espoirs. Trois patrons de Grand Prix m\'ont demandé ton numéro. J\'ai fait semblant de le chercher.', '{rank} in Formula Espoirs. Three Grand Prix bosses asked me for your number. I pretended to look for it.') }],
    title: [{ t: HT('Titre de la Formule Espoirs. Yanis Delorme te tend la main et te montre ses pneus. « Il m\'en restait. Pas assez. »', 'Formula Espoirs title. Yanis Delorme holds out a hand and shows you his tyres. "I had some left. Not enough."') }],
    fail: [{ w: 'sam', t: HT('On refait une saison en Espoirs. La porte du Grand Prix est toujours là. Elle est juste un peu lourde.', 'One more season in Espoirs. The Grand Prix door is still there. It\'s just a bit heavy.') }],
    forced: [{ w: 'claire', t: HT('L\'objectif n\'y est pas, mais le Grand Prix te fait une place en Régionale. On ne refuse pas cette porte.', 'The target wasn\'t met, but Grand Prix has a seat for you in the Regional. You don\'t turn that door down.') }]
  },
  b2a: {
    ok: [{ w: 'claire', t: HT('{rank} en Formule électrique. Le Grand Prix commence à prononcer ton nom. Mal, mais il le prononce.', '{rank} in electric formula. Grand Prix is starting to say your name. Badly, but it\'s saying it.') }],
    title: [{ t: HT('Titre de la Formule électrique. Yanis Delorme vient te serrer la main. Il dit que tu as dépensé ton énergie au bon moment, pour une fois.', 'Electric formula title. Yanis Delorme comes to shake your hand. He says you spent your energy at the right moment, for once.') }],
    fail: [{ w: 'sam', t: HT('Encore une saison en ville. On a compris la batterie. Maintenant, on va la faire gagner.', 'Another season in town. We understand the battery now. Now we make it win.') }],
    forced: [{ w: 'claire', t: HT('Pas d\'objectif rempli, mais mon téléphone sonne encore pour toi. On avance.', 'No target met, but my phone still rings for you. We move on.') }]
  },
  b3r: {
    ok: [{ w: 'claire', t: HT('{rank} en Régionale. Montée en Nationale. Les contrats ont un zéro de plus.', '{rank} in the Regional. Promoted to the National. The contracts have an extra zero.') }],
    title: [{ t: HT('Titre de la Régionale du Grand Prix. Ton numéro est peint sur la porte de l\'atelier blanc. Inès dit que ça abîme la peinture. Elle le laisse.', 'Grand Prix Regional title. Your number is painted on the door of the white workshop. Inès says it ruins the paint. She leaves it.') }],
    fail: [{ w: 'ines', t: HT('La Régionale, encore une fois. Les meilleurs y passent souvent deux ans. Ce n\'est pas une excuse, c\'est une statistique.', 'The Regional, once more. The best often spend two years there. It\'s not an excuse, it\'s a statistic.') }],
    forced: [{ w: 'claire', t: HT('Pas dans les premiers, mais la Nationale a une place libre. Je l\'ai prise pour toi.', 'Not in the top, but the National has a free seat. I took it for you.') }]
  },
  b3n: {
    ok: [{ w: 'claire', t: HT('{rank} en Nationale. L\'Élite, c\'est la saison prochaine. Achète une chemise pour les photos.', '{rank} in the National. The Elite is next season. Buy a shirt for the photos.') }],
    title: [{ t: HT('Titre de la Nationale. Téo vient te féliciter le premier. Il dit que c\'est pour l\'entraînement : l\'an prochain, ce sera ton tour.', 'National title. Téo is the first to congratulate you. He says it\'s practice: next year it\'ll be your turn.') }],
    fail: [{ w: 'ines', t: HT('On refait la Nationale. L\'Élite ne s\'envolera pas.', 'We run the National again. The Elite isn\'t going anywhere.') }],
    forced: [{ w: 'claire', t: HT('L\'Élite te fait une place. Pas parce que tu as gagné, parce que les gens regardent tes courses.', 'The Elite is making room for you. Not because you won, because people watch your races.') }]
  },
  b3e: {
    ok: [{ w: 'ines', t: HT('{rank} en Élite. Parmi les meilleurs, dans la catégorie reine. Je n\'ai plus grand-chose à t\'apprendre. Presque rien.', '{rank} in the Elite. Among the best, in the top category. I have little left to teach you. Almost nothing.') }],
    title: [{ t: HT('Titre de l\'Élite du Grand Prix. Le plus haut titre de la vitesse. Inès pleure, et dit que c\'est la poussière des freins.', 'Grand Prix Elite title. The highest title in speed. Inès cries, and says it\'s brake dust.') }],
    fail: [{ w: 'ines', t: HT('L\'Élite, c\'est dur. On recommence la saison. Cette fois, tu sais où sont les murs.', 'The Elite is hard. We run the season again. This time, you know where the walls are.') }],
    forced: [{ w: 'claire', t: HT('Pas d\'objectif rempli, mais une invitation : le Grand Prix de Port-Azur, de nuit. Les organisateurs te veulent sur la grille.', 'No target met, but an invitation: the Port-Azur Grand Prix, at night. The organisers want you on the grid.') }]
  }
});

/* ---------- messages (boîte du QG) ---------- */
Object.assign(HIST_MAIL, {
  b1: ['Inès Rocher', HT('Formule régionale', 'Regional formula'), HT('Dix manches, finale sur la Corniche. Siège moulé lundi, essais mardi. Apporte tes chaussures de course.', 'Ten rounds, final on the Corniche. Seat fitting Monday, testing Tuesday. Bring your racing boots.')],
  b2s: ['Claire Dumas', HT('Formule Espoirs', 'Formula Espoirs'), HT('Dix manches. La même voiture pour tous, un sprint à grille inversée, puis la grande course avec un arrêt. Les patrons du Grand Prix regardent.', 'Ten rounds. The same car for all, a reversed-grid sprint, then the main race with one stop. The Grand Prix bosses are watching.')],
  b2a: ['Claire Dumas', HT('Formule électrique', 'Electric formula'), HT('Dix manches en ville. Batterie, récupération au freinage, deux modes attaque par course. Les murs sont près.', 'Ten rounds in town. Battery, regen braking, two attack modes a race. The walls are close.')],
  b3r: ['Claire Dumas', HT('Grand Prix · Régionale', 'Grand Prix · Regional'), HT('Douze manches. Départ arrêté, aileron mobile, deux gommes, parc fermé. Les premiers montent en Nationale.', 'Twelve rounds. Standing starts, moving wing, two compounds, parc fermé. The top finishers move up to the National.')],
  b3n: ['Claire Dumas', HT('Grand Prix · Nationale', 'Grand Prix · National'), HT('Quatorze manches. Les premiers montent en Élite. Les sponsors regardent.', 'Fourteen rounds. The top finishers move up to the Elite. Sponsors are watching.')],
  b3e: ['Claire Dumas', HT('Grand Prix · Élite', 'Grand Prix · Elite'), HT('Seize manches, finale au Mont-Belvédère. Puis, sur invitation, le Grand Prix de Port-Azur, de nuit.', 'Sixteen rounds, final at Mont-Belvédère. Then, by invitation, the Port-Azur Grand Prix, at night.')]
});

/* ---------- trophées de la voie (plan §10) ---------- */
const HIST_ACH_V = [
  ['h_speed', HT('Goût de la vitesse', 'A taste for speed'), HT('Choisir la voie Vitesse dans l\'histoire.', 'Choose the Speed path in the story.')],
  ['h_window', HT('Dans la fenêtre', 'In the window'), HT('Gagner le championnat de Formule régionale dans l\'histoire.', 'Win the regional formula championship in the story.')],
  ['h_espoirs', HT('Dernière marche', 'The last step'), HT('Gagner le championnat de Formule Espoirs dans l\'histoire.', 'Win the Formula Espoirs championship in the story.')],
  ['h_attack', HT('Mode attaque', 'Attack mode'), HT('Gagner le championnat de Formule électrique dans l\'histoire.', 'Win the electric formula championship in the story.')],
  ['h_gp', HT('Au sommet', 'At the top'), HT('Gagner l\'Élite du Grand Prix dans l\'histoire.', 'Win the Grand Prix Elite in the story.')],
  ['h_duel', HT('Duel au port', 'Harbour duel'), HT('Battre Téo au Grand Prix de Port-Azur.', 'Beat Téo at the Port-Azur Grand Prix.')]
];
for (const [id, name, desc] of HIST_ACH_V) { ACH.push({ id, name, desc, ok: (m) => !!(m.sflags && m.sflags[id]) }); ACH_META[id] = ['story', id === 'h_gp' || id === 'h_window' ? 3 : 2]; }
HIST_ACH.push(...HIST_ACH_V);

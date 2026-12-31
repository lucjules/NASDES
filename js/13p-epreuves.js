'use strict';
/* =====================================================================
   13p. LES ÉPREUVES SUR INVITATION : données et calendrier, sans DOM (détail et mode d'emploi : docs/EPREUVES.md)
   Une lettre arrive : une grande course a lieu un dimanche sans course de carrière. Le joueur dit non, dit oui, ou prend le
   mini-championnat de trois manches. Rien de tout cela ne touche au championnat ni à la voiture de la carrière.
   Un seul système : il remplace les épreuves annexes et l'inscription à une série parallèle.
   Ajouter une épreuve : une ligne dans EPREUVES (les champs sont décrits juste en dessous), rien d'autre à brancher.
   L'écran et la course : js/15zzzn-epreuves.js.
   ===================================================================== */
/* id      lettres minuscules, jamais changé ensuite (sauvegarde)
   name    nom affiché ; when : le moment, en deux ou trois mots ; txt : la lettre ; rule : la règle, en une phrase ; col : couleur ; ico : dessin (EV_ICO)
   cats    catégories prêtées, au choix du joueur s'il y en a plusieurs : 'kart', ou ['gp', 'gp70'] avec une époque
   tracks  circuit de l'épreuve, puis ceux du mini-championnat (trois en tout) ; skies : le ciel de chacun
   mini    { name, span } : 'days' trois manches le même week-end ; 'weeks' trois dimanches libres de suite. Absent : pas de mini-championnat
   lv      niveau de carrière demandé (CAT_LV, 15k) ; conf : ou cette confiance de l'écurie (cote des fans pour un patron, docs/POINTS.md) ; mo : mois possibles (0 janvier ; une saison va de mars, 2, à octobre, 9) ; kart : invitation envoyée d'abord aux karts
   kind    'race' (défaut), 'heats' (manche, repêchage, finale), 'climb' (seul contre la montre, deux montées ; top : l'arrivée, en mètres depuis la ligne), 'duels' (poursuite, trois duels de suite)
   field   nombre de voitures ; start : 'roll' (lancé), 'grid' (arrêté, aux feux) ou 'sport' (comme la catégorie : drapeau du starter pour les tondeuses) ; weather : 0 sec, 1 variable, 2 pluie ; dur : false si la durée ne se choisit pas
   rows    3 : grille et tour de lancement par rangs de trois (Starts.wide, 15n-race.js) ; deco : ce qu'on voit et entend en plus autour de la piste (js/15zzzr-ambiances.js)
   laps    nombre de tours imposé ; teo : Téo est sur la grille
   endu    relais, classes et heures (15zz-endurance.js), selon la catégorie ; ct : catégorie dont les patrons te remarquent
   old     1 : image, sons et gens d'époque ; ni radio ni place à l'écran, le panneau des stands seulement. show : prix du public, pour chaque virage passé en fumée
   cup     nom de la coupe ; gift : ce que donne la victoire, { k: 'helm' | 'liv', name } (dessins : 05d-livery.js) */
const EPREUVES = [
  { id: 'peupliers', name: 'Les 24 Heures des Peupliers', when: 'Le jour, la nuit, l\'aube', col: '#ffb020', ico: 'moon', cats: ['hyper', 'gt'], tracks: ['sarthe', 'ring', 'foret'], skies: ['day', 'day', 'day'],
    txt: 'Un de nos pilotes s\'est blessé et la course part dimanche. On t\'a vu rouler : le troisième volant est pour toi.', rule: 'Trois pilotes par voiture, trois classes en piste : tu pars à 15 h, tes deux coéquipiers assurent la nuit, tu reprends le volant au matin.',
    mini: { name: 'La Coupe d\'endurance', span: 'weeks' }, lv: 3, conf: 60, mo: [4, 5, 6, 7], start: 'roll', weather: 1, ct: 'endu', cup: 'Coupe des 24 Heures', gift: { k: 'liv', name: 'Vingt-quatre heures' },
    endu: (cat) => ({ st: ['me', 'mate', 'mate', 'me'], who: [null, 'Noa Lemaire', 'Ivo Brandt', null], start: 15, hours: 24, mk: 0.9, classes: cat === 'gt' ? [{ disc: 'hyper', share: 0.3, front: 1 }, { disc: 'proto', share: 0.3, front: 1 }] : [{ disc: 'proto', share: 0.3 }, { disc: 'gt', share: 0.35 }] }) },
  { id: 'glaces', name: 'Le Trophée des Glaces', when: 'Sur un lac gelé, le soir', col: '#7fd6ff', ico: 'flake', cats: ['kart', 'rx'], tracks: ['kart7', 'sapins', 'glace'], skies: ['night', 'dusk', 'night'],
    txt: 'Le lac tient encore, les projecteurs sont montés et les pneus à clous t\'attendent. Il ne manque que toi sur la liste.', rule: 'Sur la glace, freine tôt et laisse glisser : le premier qui braque trop fort part en tête-à-queue.',
    mini: { name: 'Les trois lacs', span: 'days' }, lv: 0, mo: [2, 3, 8, 9, 10], kart: 1, start: 'grid', field: 12, weather: 0, ct: 'rx', cup: 'Trophée des Glaces', gift: { k: 'helm', name: 'Cristal de glace' } },
  { id: 'terre', name: 'La Nuit de la Terre', when: 'La finale part à minuit', col: '#ff7a3c', ico: 'flame', cats: ['sprint'], tracks: ['dirt', 'dirt4', 'vieuxchene'], skies: ['night', 'night', 'night'], kind: 'heats',
    txt: 'Vingt voitures, une piste de terre et des gradins pleins jusqu\'au dernier rang. Personne ne dort avant la finale.', rule: 'Une manche courte : les quatre premiers vont en finale. Raté ? Il reste le repêchage, deux places à prendre.',
    mini: { name: 'Les trois soirs', span: 'days' }, lv: 1, mo: [4, 5, 6, 7, 8], start: 'roll', field: 10, weather: 0, ct: 'sprint', cup: 'Coupe de Minuit', gift: { k: 'helm', name: 'Braises' } },
  { id: 'ovale', name: 'Les 500 du Grand Ovale', when: 'Dix rangs de trois, départ lancé', col: '#ff5a4a', ico: 'ovale', cats: ['indy'], tracks: ['giant'], skies: ['golden'], rows: 3, deco: ['ballons', 'plein'],
    txt: 'Trente monoplaces, des tribunes pleines depuis l\'aube et une voiture sans pilote : la nôtre. Le volant est à toi, si tu n\'as pas peur des murs.', rule: 'Dix rangs de trois au départ lancé, et presque tout le tour à fond. Seul, tu perds de la vitesse ; dans l\'aspiration, tu passes.',
    lv: 2, conf: 65, mo: [4, 5, 6], start: 'roll', field: 30, weather: 0, ct: 'indy', cup: 'Coupe du Grand Ovale', gift: { k: 'liv', name: 'Grand Ovale' } },
  { id: 'tondeuses', name: 'Les 6 Heures des Tondeuses', when: 'De 14 h au coucher du soleil', col: '#8bd450', ico: 'herbe', cats: ['mower'], tracks: ['lawn'], skies: ['day'], deco: ['fanfare', 'plein'],
    txt: 'Il manque un pilote à l\'équipe du village. Le règlement tient sur une nappe : six heures, deux pilotes, une tondeuse. La fanfare joue de toute façon.', rule: 'Six heures en accéléré, à deux sur la même tondeuse : tu pars, ta coéquipière prend le relais, tu finis au coucher du soleil.',
    lv: 0, mo: [5, 6, 7, 8], kart: 1, start: 'sport', weather: 0, cup: 'Tondeuse d\'or', gift: { k: 'helm', name: 'Gazon' },
    endu: () => ({ st: ['me', 'mate', 'me'], who: [null, 'Odette Gazon', null], start: 14, hours: 6, mk: 0.86 }) },
  { id: 'belvedere', name: 'La Montée du Belvédère', when: 'Au lever du jour, un par un', col: '#9fd0ff', ico: 'mont', cats: ['gt', 'tour', 'rx', 'kart', 'stock', 'endu', 'gp'], tracks: ['mont'], skies: ['dawn'], kind: 'climb', top: 1790, dur: false, deco: ['sommet', 'talus'],
    txt: 'La route du Belvédère est fermée depuis hier soir. Chacun monte seul, avec la voiture qu\'il veut. En haut : une table, du café et un chronomètre.', rule: 'Seul contre la montre, de la barrière au sommet. Deux montées, la meilleure compte.',
    tryTxt: 'Reconnaître la route : une montée libre', lv: 0, mo: [4, 5, 6, 7, 8], start: 'grid', field: 6, weather: 0, ct: 'cat', cup: 'Coupe du Belvédère', gift: { k: 'helm', name: 'Sommets' } },
  { id: 'as', name: 'Le Duel des As', when: 'Un soir, dans un stade', col: '#ffd23f', ico: 'as', cats: ['legends'], tracks: ['stadium'], skies: ['night'], kind: 'duels', dur: false, same: 1, deco: ['flammes', 'plein'],
    txt: 'Huit pilotes, un par sport, et huit voitures identiques. Il manquait quelqu\'un pour le tien. Viens prouver que ce n\'était pas la voiture.', rule: 'Une poursuite : vous partez chacun d\'un côté du stade. Le premier qui boucle ses tours passe, l\'autre rentre chez lui.',
    lv: 1, conf: 60, mo: [3, 6, 7, 8, 9], start: 'grid', field: 2, weather: 0, cup: 'Coupe des As', gift: { k: 'helm', name: 'Quatre as' } },
  { id: 'anciennes', name: 'La Ronde des Anciennes', when: 'Comme en 1970', col: '#d9a066', ico: 'chrono', cats: [['gp', 'gp70'], ['stock', 'sk70'], ['hyper', 'en70']], tracks: ['cypres', 'parc', 'ring'], skies: ['golden', 'day', 'dusk'], old: 1, deco: ['pellicule', 'paille', 'banderole'],
    txt: 'Un collectionneur ouvre son garage une fois par an. Il cherche des mains sûres pour ses voitures des années 70, et il t\'a noté sur son carnet.', rule: 'Ni radio, ni classement à l\'écran : ton stand te montre un panneau à chaque passage. Le reste, tu le sens dans le volant.',
    mini: { name: 'Les trois rondes', span: 'weeks' }, lv: 1, conf: 55, mo: [2, 3, 4, 8, 9], start: 'sport', field: 18, weather: 0, ct: 'retro', cup: 'Coupe des Anciennes', gift: { k: 'liv', name: 'Années 70' } },
  { id: 'geants', name: 'Le Tour des Géants', when: 'La nuit, entre les fumigènes', col: '#c08bff', ico: 'camion', cats: ['heavy'], tracks: ['port', 'city', 'urbain'], skies: ['night', 'night', 'night'], show: 1, deco: ['talus', 'fumigenes', 'plein'],
    txt: 'Seize camions de cinq tonnes, la nuit, et des milliers de gens dans les virages. Ils ne viennent pas pour les chronos. Ils viennent pour la fumée.', rule: 'Chaque virage passé en fumée lève le public et rapporte une prime. Freine tard, fais glisser, mais reste devant.',
    mini: { name: 'Les trois circuits', span: 'weeks' }, lv: 1, mo: [5, 6, 7, 8, 9], start: 'roll', field: 16, weather: 0, ct: 'heavy', cup: 'Coupe des Géants', gift: { k: 'liv', name: 'Grand routier' } },
  { id: 'derby', name: 'Le Derby d\'Hiver', when: 'Dans la boue, sous la neige', col: '#ff8fb0', ico: 'sapin', cats: ['derby'], tracks: ['derbyneige'], skies: ['dusk'], dur: false, deco: ['neige', 'epaves', 'grandsapin', 'plein'],
    txt: 'Il a neigé cette nuit, alors la casse a ressorti ses guirlandes. Choisis une épave, accroche-lui un sapin sur le toit, et n\'espère pas la ramener entière.', rule: 'Vingt épaves décorées, une arène de boue, trois minutes. Frappe avec l\'arrière, protège ton capot : le dernier qui roule gagne.',
    tryTxt: 'S\'essayer : seul dans l\'arène', lv: 0, mo: [2, 3, 9], start: 'sport', field: 20, weather: 2, cup: 'Coupe de la Casse', gift: { k: 'liv', name: 'Rafistolée' } },
  { id: 'etages', name: 'La Nuit des Deux Étages', when: 'Deux heures, en équipe de trois', col: '#3dffc0', ico: 'floors', cats: [['kart', 'kendu']], tracks: ['parking', 'usine', 'hangar'], skies: ['night', 'night', 'night'],
    txt: 'Le parking ferme à neuf heures. À neuf heures cinq, on débâche les karts. Il nous manque un troisième pilote, et tu sais tourner à plat comme en pente.', rule: 'Deux heures en accéléré, quatre relais lancés : tu pars, tes deux coéquipiers tiennent le milieu, tu finis. Regarde au-dessus de toi : c\'est peut-être le premier.',
    mini: { name: 'Les trois salles de nuit', span: 'days' }, lv: 0, mo: [2, 3, 9, 10], kart: 1, start: 'grid', field: 9, weather: 0, ct: 'endu', cup: 'Coupe des Deux Étages', gift: { k: 'helm', name: 'Deux étages' },
    endu: () => ({ st: ['me', 'mate', 'mate', 'me'], who: [null, 'Lina Farkas', 'Malo Quint', null], start: 21, hours: 2, mk: 0.9 }) }
];
const EPREUVE = {}; for (const e of EPREUVES) EPREUVE[e.id] = e;
/* ce que le gagnant porte : casques (numéro du décor, CUSTOM.HPAT) et livrées (LIVERY.PATTERNS), ouverts par meta.kit['ep_' + id] */
const EV_HEATS = [{ k: 'heat', name: 'Manche', sh: 0.22, n: 10, out: 4 }, { k: 'rep', name: 'Repêchage', sh: 0.18, n: 10, out: 2 }, { k: 'final', name: 'Finale', sh: 0.6, n: 14 }];          // sh : part de la durée ; out : places pour la finale

/* la Montée du Belvédère : deux essais. Le Duel des As : lvl, le talent de l'adversaire à chaque tour ; place, celle du vaincu */
const EV_RUNS = [{ k: 'run', name: 'Première montée', n: 6 }, { k: 'run', name: 'Deuxième montée', n: 6 }];
const EV_DUELS = [{ k: 'duel', name: 'Quart de finale', n: 2, lvl: 0.4, place: 5 }, { k: 'duel', name: 'Demi-finale', n: 2, lvl: 0.62, place: 3 }, { k: 'duel', name: 'Finale', n: 2, lvl: 0.85, place: 2 }], EV_DUEL_LAPS = 3;
/* les sept autres as (numéro = place dans la liste) : inventés, un par sport */
const EV_AS = [null, { name: 'Inès Arrieta', of: 'Grand Prix', k: 0.8 }, { name: 'Marek Dolan', of: 'Stock-car', k: 0.72 }, { name: 'Kai Lindholm', of: 'Rallycross', k: 0.75 }, { name: 'Bruna Salto', of: 'Sprint cars', k: 0.68 }, { name: 'Oskar Welt', of: 'Endurance', k: 0.6 }, { name: 'Yumi Tadano', of: 'Drift', k: 0.55 }, { name: 'Gus Ferrel', of: 'Poids lourds', k: 0.45 }];

const Epreuves = (() => {
  const DUR = [10, 20, 30], QN = [0, 2, 4], PTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], DAYS = 7;          // DAYS : l'épreuve a lieu le dimanche d'avant la course suivante
  const catId = (x) => (Array.isArray(x) ? x[0] : x), eraOf = (x) => (Array.isArray(x) ? x[1] : null);
  const can = (c) => !!(c && c.started && !c.storyKey && !c.mgr);
  const get = (c) => c.inv || (c.inv = { q: 2, s: 0, L: [], h: [], ct: {}, seen: {} });
  const day = (c, e, k) => Temps.raceDay(c, e.rs[Math.min(k == null ? e.k : k, e.rs.length - 1)]) - DAYS, letter = (c, e) => Temps.raceDay(c, e.rs[0] - 1) + 2;
  const weeks = (e) => e.mini && EPREUVE[e.id].mini && EPREUVE[e.id].mini.span === 'weeks', rounds = (e) => (e.mini ? 3 : 1);
  const over = (e) => e.st === 'done' || e.st === 'no';
  /* dimanches libres où une épreuve peut se glisser : jamais avant la première course, jamais juste avant la finale, jamais dans un intervalle d'une semaine */
  function slots(c) { const o = [], n = Career.races(c); if (Temps.gap(c) < 14) return o; for (let r = 1; r <= n - 2; r++) o.push(r); return o; }
  const month = (c, r) => new Date(Temps.dateOf(Temps.raceDay(c, r) - DAYS, c.season)).getUTCMonth();          /* année de la saison (N-C5) */
  const level = (c) => (CAT_LV[c.cat] || 0) + (c.div >= 1 ? 1 : 0) + (c.season >= 4 ? 1 : 0);
  const open = (c, ev) => (ev.lv || 0) <= level(c) || (!!ev.conf && !!Compteurs.trustKey(c) && Compteurs.trust(c) >= ev.conf);
  /* les invitations de la saison : les mêmes si on recharge (graine de la carrière). D'abord les épreuves jamais vues, à la bonne époque de l'année */
  function list(c) {
    const I = get(c); if (!can(c)) return []; if (I.s === c.season) return I.L;
    I.s = c.season; I.L = []; fill(c); return I.L;
  }
  function fill(c) {
    const I = get(c), now = Temps.get(c).d, busy = new Set(); for (const e of I.L) if (e.st !== 'no') for (const r of e.rs) busy.add(r);
    const S = slots(c).filter((r) => r >= c.round && !busy.has(r) && Temps.raceDay(c, r) - DAYS > now), left = I.q - I.L.length; if (left <= 0 || !S.length) return;
    const rng = mulberry32((c.seed * 17 + c.season * 7919 + I.L.length) >>> 0 || 1), used = new Set(I.L.map((e) => e.id));
    for (let i = 0; i < Math.min(left, S.length); i++) {
      const r = S[Math.min(S.length - 1, Math.floor((i + 0.2 + 0.6 * rng()) * S.length / Math.min(left, S.length)))]; if (busy.has(r)) continue;
      const m = month(c, r), P = EPREUVES.filter((ev) => !used.has(ev.id) && open(c, ev)).map((ev) => ({ ev, w: (ev.kart && CAT[c.cat].disc === 'kart' && !I.seen[ev.id] ? 200 : 0) + (ev.mo.includes(m) ? 100 : 0) + Math.min(9, I.seen[ev.id] ? c.season - I.seen[ev.id] : 9) * 5 + rng() * 12 })).sort((a, b) => b.w - a.w);
      if (!P.length || P[0].w < 100) continue;          // rien de saison ce mois-là : pas de lettre
      const ev = P[0].ev; used.add(ev.id); busy.add(r); I.L.push(make(c, ev, r));
    }
    I.L.sort((a, b) => a.rs[0] - b.rs[0]);
  }
  const make = (c, ev, r) => ({ id: ev.id, rs: [r], st: 'plan', cat: Math.max(0, ev.cats.findIndex((x) => catId(x) === c.cat)), min: 10, mini: 0, k: 0, p: 0, g: 0, pts: {}, res: [], seed: 1 + ((c.seed ^ (c.season * 131 + r * 17)) >>> 1) % 1e6 });
  /* le mini-championnat demande trois dimanches libres de suite (span 'weeks') */
  function miniOk(c, e) { const m = EPREUVE[e.id].mini; if (!m) return false; if (m.span === 'days') return true; const S = slots(c); return [1, 2].every((i) => S.includes(e.rs[0] + i) && !list(c).some((x) => x !== e && x.st === 'yes' && x.rs.includes(e.rs[0] + i))); }
  function answer(c, e, how) {          // 'no', 'one' (juste cette course), 'mini'
    if (e.st !== 'ask') return false; get(c).seen[e.id] = c.season;
    if (how === 'no') { e.st = 'no'; return true; }
    e.st = 'yes'; e.mini = how === 'mini' && miniOk(c, e) ? 1 : 0; e.k = e.p = e.g = 0; delete e.t; e.pts = {}; e.res = [];
    if (weeks(e)) { e.rs = [0, 1, 2].map((i) => e.rs[0] + i); for (const x of get(c).L) if (x !== e && (x.st === 'plan' || x.st === 'ask') && x.rs.some((r) => e.rs.includes(r))) x.st = 'no'; }          // une autre invitation tombait un de ces dimanches : elle n'est pas envoyée
    return true;
  }
  const asked = (c) => (can(c) ? list(c).find((e) => e.st === 'ask') : null), next = (c) => (can(c) ? list(c).find((e) => e.st === 'yes') : null);
  /* l'épreuve d'aujourd'hui, si le joueur a dit oui */
  const today = (c) => (can(c) && Temps.left(c) > 0 ? list(c).find((e) => e.st === 'yes' && day(c, e) === Temps.get(c).d) || null : null);
  /* un jour passe (Temps.step) : une lettre arrive, une épreuve a lieu ; une lettre sans réponse ou une épreuve non courue est perdue, sans conséquence */
  function step(c) {
    if (!can(c)) return []; const d = Temps.get(c).d, out = [];
    for (const e of list(c)) {
      if (e.st === 'plan' && d >= letter(c, e)) { if (d < day(c, e)) { e.st = 'ask'; out.push({ k: 'inv', id: e.id }); } else e.st = 'no'; }
      else if (e.st === 'ask' && d >= day(c, e)) e.st = 'no';
      else if (e.st === 'yes' && d > day(c, e)) skip(c, e);
      if (e.st === 'yes' && d === day(c, e)) out.push({ k: 'evt', id: e.id });
    }
    return out;
  }
  function skip(c, e) { if (!e.res.length && !e.mini) { e.st = 'no'; return; } while (e.st === 'yes' && day(c, e) < Temps.get(c).d) score(c, e, 0, []); }
  /* forfait : ce qui reste à courir est perdu, le classement du mini-championnat garde les points déjà marqués */
  function drop(c, e) { if (!e.res.length) { e.st = 'no'; return; } while (e.st === 'yes') score(c, e, 0, []); }
  /* nouveau réglage : les lettres pas encore envoyées sont refaites, ce qui est accepté ou couru reste */
  function setQ(c, q) { const I = get(c); list(c); I.q = QN.includes(q) ? q : 2; I.L = I.L.filter((e) => e.st !== 'plan' && !(e.st === 'ask' && !I.q)); fill(c); }

  /* ---------- la course à courir ---------- */
  const track = (e) => { const ev = EPREUVE[e.id]; return ev.tracks[e.mini ? e.k % ev.tracks.length : 0]; }, sky = (e) => { const ev = EPREUVE[e.id]; return (ev.skies || [])[e.mini ? e.k % ev.tracks.length : 0] || 'day'; };
  const kind = (e) => EPREUVE[e.id].kind || 'race', heats = (e) => kind(e) === 'heats', PARTS = { heats: EV_HEATS, climb: EV_RUNS, duels: EV_DUELS }, part = (e) => (PARTS[kind(e)] || [])[e.p] || null;          // la partie en cours : manche, montée ou duel
  /* ce que rapporte une place, en argent : une victoire vaut un sixième d'une saison ordinaire ; le mini-championnat ajoute une prime au classement final */
  const base = (c) => (Patron.on(c) ? Patron.W(c) * 0.34 : Argent.ref(c) * 0.12), PAY = [0, 1, 0.65, 0.45, 0.3, 0.25, 0.2, 0.18, 0.16, 0.14, 0.12];          // volet C : l'annexe ne rapporte plus plus que le championnat
  const prize = (c, r, mini, min) => Argent.round(base(c) * (r > 0 ? PAY[r] || 0.1 : 0.02) * (mini === 2 ? 0.45 : mini ? 0.8 : 1) * Math.sqrt((min || 20) / 20));          /* mini : manche à 45 %, prime de classement 80 % — total parfait 2,15× la base au lieu de 3,8× (C14) */          // abandon presque non payé, prime de mini-championnat réduite, durée choisie comptée (10 min ×0,71 · 30 min ×1,22)
  /* résultat d'une manche ; order : les numéros des voitures dans l'ordre d'arrivée (0 : le joueur). Rend ce qui a été gagné */
  function score(c, e, rank, order, show) {          // show : virages applaudis (prix du public : 4 % d'une victoire chacun, dix au plus)
    const ev = EPREUVE[e.id], I = get(c), r = { id: e.id, rank, k: e.k, n: rounds(e), money: 0, done: false, champ: 0, cup: 0, gift: false, ct: '' };
    e.res.push(rank); e.p = 0; e.g = 0; delete e.t;
    if (order.length) { r.money += prize(c, rank, e.mini ? 2 : 0, e.min); if (show > 0) { r.show = Argent.round(prize(c, 1, 0, e.min) * 0.04 * Math.min(10, show)); r.money += r.show; } }
    if (e.mini) order.forEach((id, i) => { if (PTS[i]) e.pts[id] = (e.pts[id] || 0) + PTS[i]; });
    const pay = () => { Inter.book(c, 'inv', r.money); c.money += r.money; return r; };          // sa ligne dans « Mon compte » et dans le bilan de la saison
    if (e.mini && e.k < 2) { e.k++; return pay(); }
    r.done = true; e.st = 'done'; if (typeof c.fit === 'number') { c.fit = clamp(c.fit - 3, 20, 100); r.fatigue = 3; }          /* coût d'opportunité : un peu de forme en moins (C14) */
    if (e.mini) { r.champ = table(e).findIndex((x) => x.id === 0) + 1; if (e.res.some((x) => x > 0)) r.money += prize(c, r.champ, 1, e.min); }
    const best = Math.min(...e.res.filter((x) => x > 0), 99), R = e.mini ? r.champ : rank, ran = e.res.some((x) => x > 0) || order.length > 0;
    if (ran) {
      I.h.unshift({ s: c.season, id: e.id, r: best > 98 ? 0 : best, m: r.champ }); I.h = I.h.slice(0, 40);
      if (R >= 1 && R <= 3) r.cup = R; r.gift = best === 1 && !!ev.gift;
      const ct = ev.ct === 'cat' ? catId(ev.cats[e.cat]) : ev.ct; if (best <= 5 && ct && ct !== c.cat) { I.ct[ct] = c.season; r.ct = ct; }          // 'cat' : la catégorie choisie
      if (r.champ === 1) c.parTitles++;
      Career2.addFans(c, { pct: R === 1 ? 0.04 : R <= 3 ? 0.02 : 0.01, add: R === 1 ? 400 : 120 });
    }
    return pay();
  }
  const table = (e) => { const T0 = Object.keys(e.pts).map((id) => ({ id: +id, p: e.pts[id] })); if (!T0.some((x) => x.id === 0)) T0.push({ id: 0, p: 0 }); return T0.sort((a, b) => b.p - a.p || a.id - b.id); };
  /* une manche qualificative : renvoie la suite, 'final', 'rep', ou '' si c'est fini pour ce soir */
  function heat(e, rank) { const H = part(e); if (rank > 0 && rank <= H.out) { e.g = e.p === 0 ? rank * 2 - 1 : 8 + rank * 2; e.p = 2; return 'final'; } if (e.p === 0) { e.p = 1; return 'rep'; } return ''; }

  /* la montée : temps des onze autres, tirés du temps d'un pilote parfait (T0) ; les mêmes si on recharge. runs : 1 ou 2 essais comptés. mine : tes temps (0 : pas d'arrivée) */
  function climb(e, T0, runs, mine) {
    const L = []; for (let id = 1; id <= 11; id++) { const r = mulberry32(e.seed * 13 + id * 101), k = 1.012 + 0.07 * Math.pow(r(), 1.3), t = [k + 0.012 * r(), k + 0.012 * r() - 0.004]; L.push({ id, t: T0 * Math.min(...t.slice(0, runs)) }); }
    const m = (mine || []).slice(0, runs).filter((t) => t > 0); L.push({ id: 0, t: m.length ? Math.min(...m) : 0 }); return L.sort((a, b) => (a.t || 1e9) - (b.t || 1e9));
  }
  /* le tableau des as : w[tour] = les pilotes encore là, deux par deux (0 : toi). Tu as gagné tous les tours avant r ; won : et celui-là aussi (indéfini : pas encore couru) */
  function bracket(e, r, won) {
    const R = mulberry32(e.seed * 7 + 3), L = [0, 1, 2, 3, 4, 5, 6, 7]; for (let i = 7; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; }
    const w = [L]; for (let k = 0; k < 3; k++) { if (k >= r && won === undefined) break; const o = [], q = mulberry32(e.seed * 31 + k * 977); for (let i = 0; i < w[k].length; i += 2) { const [a, b] = w[k].slice(i, i + 2), u = q(); o.push(a && b ? (u < 1 / (1 + Math.exp(5 * (EV_AS[b].k - EV_AS[a].k))) ? a : b) : k < r || (k === r && won) ? 0 : a || b); } w.push(o); if (k === r && won && r < 2) break; }
    return w;
  }
  const foe = (e) => { const L = bracket(e, e.p)[e.p], i = L.indexOf(0); return L[i ^ 1]; };

  /* ---------- sauvegarde ---------- */
  function san(x, o) {
    if (!x || typeof x !== 'object') return null; const N = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.round(clamp(v, a, b)) : d), I = { q: QN.includes(x.q) ? x.q : 2, s: N(x.s, 0, 999, 0), L: [], h: [], ct: {}, seen: {} };
    if (Array.isArray(x.L)) for (const e of x.L.slice(0, 6)) {
      const ev = e && EPREUVE[e.id]; if (!ev || !Array.isArray(e.rs) || !e.rs.length) continue;
      const mini = e.mini && ev.mini ? 1 : 0, q = { id: e.id, rs: e.rs.slice(0, mini && ev.mini.span === 'weeks' ? 3 : 1).map((r) => N(r, 1, 39, 1)), st: ['plan', 'ask', 'yes', 'done', 'no'].includes(e.st) ? e.st : 'no', cat: N(e.cat, 0, ev.cats.length - 1, 0), min: DUR.includes(e.min) ? e.min : 10, mini, k: N(e.k, 0, 2, 0), p: N(e.p, 0, ev.kind === 'climb' ? 1 : PARTS[ev.kind] ? 2 : 0, 0), g: N(e.g, 0, 40, 0), pts: {}, res: Array.isArray(e.res) ? e.res.slice(0, 3).map((r) => N(r, 0, 99, 0)) : [], seed: N(e.seed, 1, 1e6, 1) };
      if (!mini) q.k = 0; else if (ev.mini.span === 'weeks' && q.rs.length < 3) continue;
      if (e.pts && typeof e.pts === 'object') for (const id in e.pts) if (/^\d{1,2}$/.test(id) && +id < 40) q.pts[id] = N(e.pts[id], 0, 999, 0);
      if (ev.kind === 'climb' && Array.isArray(e.t)) q.t = e.t.slice(0, 2).map((t) => (typeof t === 'number' && t > 0 && t < 999 ? Math.round(t * 1000) / 1000 : 0));          // les temps des montées déjà faites
      I.L.push(q);
    }
    if (Array.isArray(x.h)) I.h = x.h.slice(0, 40).filter((h) => h && EPREUVE[h.id]).map((h) => ({ s: N(h.s, 1, 999, 1), id: h.id, r: N(h.r, 0, 99, 0), m: N(h.m, 0, 99, 0) }));
    for (const k in x.ct || {}) if (CAT[k]) I.ct[k] = N(x.ct[k], 0, 999, 0);
    if (x.mini) I.mini = N(x.mini, 0, 99, 0); if (x.hv && typeof x.hv === 'object' && Array.isArray(x.hv.r)) I.hv = { s: N(x.hv.s, 0, 999, 0), r: [0, 1, 2].map((i) => (x.hv.r[i] > 0 ? N(x.hv.r[i], 1, 99, 99) : null)) };
    for (const k in x.seen || {}) if (EPREUVE[k]) I.seen[k] = N(x.seen[k], 0, 999, 0);
    return I;
  }
  /* catégories dont un patron t'a remarqué cette saison (offres de fin de saison : CareerLife.crossOffers) */
  const contacts = (c, s) => (c.inv ? Object.keys(c.inv.ct).filter((k) => c.inv.ct[k] === (s || c.season) && CAT[k] && !CAT[k].fun && k !== c.cat) : []);
  const giftId = (ev) => 'ep_' + ev.id;
  return { DUR, QN, PTS, catId, eraOf, can, get, list, day, letter, slots, rounds, weeks, over, miniOk, answer, asked, next, today, step, drop, setQ, track, sky, kind, heats, part, climb, bracket, foe, prize, score, table, heat, san, contacts, giftId };
})();

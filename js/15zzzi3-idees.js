'use strict';
/* =====================================================================
   9zzzi3. UNE IDÉE FUN PAR VOITURE (docs/IDEES-FUN.md, fil 2.1 de la grande refonte)
   En Course fun, le jeu « son idée » (Fun.C.jeu = 2) donne à chaque catégorie une règle à elle : rouler au plafond, peindre la piste, garder la couronne…
   Ici : la table que lisent les menus, et les points d'entrée appelés par le moteur du fun (15zzzi1). Les règles et leurs dessins sont dans
   15zzzi4-idees-jeux.js, chargé à la demande (paquet « idees ») : Idees.J[catégorie] = { plan, decor, start, step, car, perf, touch… }, tout est facultatif.
   Une idée se gagne à l'arrivée, ou aux points (pts : 1) au bout de `sec` secondes ; arene : dans une arène, les adversaires y chassent une cible.
   Tout se calcule depuis l'état de la course (E et les champs des voitures : des nombres, copiés par le flashback), jamais avec Math.random.
   Champs par voiture : fpt points · fi1 à fi5 ce que l'idée en fait · fox foy foz fro décalage de l'image (tube, bol).
   ===================================================================== */
/* n nom · d règle en une phrase · t circuits (le premier est proposé) · pts, sec, arene : voir plus haut · sans : ce que l'idée retire au moteur (boxes, pads, ramps, drift) */
const FUN_IDEES = {
  kart: { n: 'Kart fun', d: 'Des objets et des dérapages. Ta tenue choisit ton pouvoir.' },
  freg: { n: 'Virages propres', d: 'Chaque virage pris sans sortir ni toucher personne donne un turbo, plus long à chaque fois. Une faute, et la série repart de zéro.', t: ['roads', 'vallon', 'tirebouchon', 'lacets', 'combe', 'plateau', 'cretes', 'pres'], sans: 'boxes ramps drift' },
  fesp: { n: 'La piste à étages', d: 'Des rampes montent sur des ponts suspendus : là-haut, des turbos et des boîtes, et un grand saut au bout.', t: ['roads', 'corniche', 'parc', 'riviere', 'plateau', 'pres', 'cendre', 'cretes'], sans: 'ramps' },
  gp: { n: 'Au plafond', d: 'La route s\'enroule en tube. Ton appui te colle au mur et au plafond, et c\'est là-haut que sont les turbos.', t: ['roadl', 'vallees', 'corniche', 'parc', 'riviere', 'pres', 'cendre', 'bois'], sans: 'ramps' },
  fe: { n: 'Les arcs électriques', d: 'Ta batterie fond. Passe sous les arcs bleus pour la recharger : pleine, tu fonces ; vide, tu te traînes.', t: ['clairvent', 'plateau', 'city', 'port', 'roads', 'urbain'], sans: 'boxes ramps' },
  indy: { n: 'Le grand bol', d: 'La piste est un bol presque vertical. Monte prendre de la hauteur, puis plonge : la descente se change en vitesse.', t: ['inter', 'super', 'tri', 'giant', 'bowl', 'brique'], sans: 'ramps drift' },
  tour: { n: 'Auto-tamponneuses', d: 'Dix points chacun. Fonce dans les autres : le plus rapide vole des points à celui qu\'il pousse.', pts: 1, sec: 120, arene: 1, t: ['dirt3', 'derbyarena', 'lawn', 'derbyneige'], sans: 'pads ramps' },
  gt: { n: 'Longues glissades', d: 'Plus ta glissade est longue, plus le turbo l\'est aussi. Enchaîne à gauche puis à droite sans la casser.', t: ['roads', 'foret', 'col', 'vallon', 'corniche', 'road', 'viaduc'], sans: 'boxes ramps' },
  proto: { n: '24 heures en accéléré', d: 'Un tour d\'horloge, de 15 h à 15 h. La piste change toutes les trois heures, et ta voiture s\'use : passe sur la bande verte pour la réparer.', t: ['road', 'roadl', 'sarthe', 'vallon', 'corniche', 'roads'], sans: 'ramps' },
  hyper: { n: 'La piste aimantée', d: 'Des rails rouges et bleus. Change de pôle avec ton objet : sur un rail de la couleur opposée à la tienne, tu es aspiré à une vitesse absurde.', t: ['roadl', 'desert', 'roval', 'road', 'corniche', 'port'], sans: 'boxes ramps' },
  stock: { n: 'Le train', d: 'Collés les uns aux autres, vous allez tous plus vite. Le plus long train gagne, mais un seul passera la ligne en premier.', t: ['super', 'giant', 'tri', 'inter', 'oldcon', 'short'], sans: 'boxes ramps drift pads' },
  truck: { n: 'La benne pleine', d: 'Ramasse des caisses : elles s\'empilent dans ta benne. Largue-les une à une devant ceux qui te suivent.', t: ['short', 'inter', 'dirt', 'eight', 'paper', 'gare', 'moulins'], sans: 'ramps' },
  late: { n: 'La couronne', d: 'Une seule couronne. Touche celui qui la porte pour la lui prendre, et garde-la le plus longtemps possible.', pts: 1, sec: 120, arene: 1, t: ['dirt3', 'derbyarena', 'stadium'], sans: 'ramps' },
  retro: { n: 'Le film burlesque', d: 'Chaque choc t\'arrache une pièce, et chaque pièce perdue te ralentit. Ramasse toutes celles qui traînent, même celles des autres.', t: ['short', 'eight', 'oldcon', 'paper', 'inter', 'moulins'], sans: 'ramps drift' },
  legends: { n: 'Bosses et rebonds', d: 'La piste n\'est que bosses. Plus tu restes en l\'air, plus le turbo est long quand tu retombes.', t: ['short', 'gare', 'fnight', 'paper', 'oldcon'], sans: '' },
  smod: { n: 'À la voile', d: 'Ton aileron est une voile. Vent dans le dos, tu voles ; vent de face, tu traînes. Attrape les rafales qui traversent la piste.', t: ['inter', 'short', 'oldcon', 'gare', 'fnight'], sans: 'boxes ramps drift' },
  dirt: { n: 'Peindre en boue', d: 'Roule pour couvrir la piste de ta boue. Le réservoir se vide : les flaques le remplissent. La plus grande surface gagne.', pts: 1, sec: 120, t: ['dirt3', 'dirt', 'vieuxchene', 'dirt4'], sans: 'ramps drift' },
  sprint: { n: 'Roues levées', d: 'En ligne droite, tiens le frein : le nez se lève. Plus il est haut et plus ça dure, plus tu marques. Trop haut, tu te retournes.', pts: 1, sec: 120, t: ['dirt', 'dirtlong', 'dirt4', 'vieuxchene', 'short'], sans: 'boxes ramps drift' },
  midget: { n: 'Le billard', d: 'Tout le monde rebondit. Pousse les autres dans les trous pour marquer trois points, et n\'y tombe pas.', pts: 1, sec: 120, arene: 1, t: ['dirt3', 'derbyarena', 'derbyneige'], sans: 'ramps pads' },
  rx: { n: 'Passages secrets', d: 'À chaque tour, trois nouvelles trappes s\'ouvrent au bord de la piste. Plonge dedans : tu passes sous la route et tu ressors plus loin.', t: ['rx1', 'rx3', 'rx4', 'rx2', 'rx5'], sans: '' },
  drift: { n: 'La fumée qui peint', d: 'Tes glissades peignent le sol à ta couleur. Sur ta couleur tu accélères, sur celle des autres tu colles. La plus grande surface gagne.', pts: 1, sec: 150, t: ['drift', 'lacets', 'corbeau', 'roads', 'remparts'], sans: 'ramps pads boxes' },
  heavy: { n: 'Le grand ménage', d: 'La route est pleine d\'objets. Envoie tout promener : plus c\'est gros, plus ça rapporte. Les autres camions comptent aussi.', pts: 1, sec: 120, t: ['plateau', 'clairvent', 'pres', 'roads', 'rovalin'], sans: 'ramps drift' },
  derby: { n: 'Le roi de l\'arène', d: 'Le plus près du centre du cercle marque, et trois fois plus vite s\'il y est seul. Le cercle change de place toutes les vingt secondes.', pts: 1, sec: 120, arene: 1, t: ['derbyarena', 'dirt3', 'derbyneige'], sans: 'ramps pads' },
  mower: { n: 'La grande tonte', d: 'Tonds le plus d\'herbe possible avant la fin. Elle repousse. Évite les nains de jardin.', pts: 1, sec: 120, arene: 1, t: ['lawn'], sans: 'ramps pads drift' },
  monster: { n: 'Tout écraser', d: 'Des voitures, des caravanes, des cabines : roule dessus. En retombant d\'un saut, ça compte double.', pts: 1, sec: 120, arene: 1, t: ['stadium', 'dirt3'], sans: 'drift' }
};

const Idees = (() => {
  const J = {}, VIDE = {};          // les règles, remplies par 15zzzi4-idees-jeux.js
  let id = '', R = VIDE, I = VIDE, sans = '';
  const E = { t: 0, P: [], G: [], k: -1, n: 0, a: 0, b: 0, r: 0 };          // l'idée en cours : P objets posés, G cases peintes (rang de la voiture + 1), k n a b : ce que l'idée en fait
  const on = () => !!id;
  const pret = () => Paquets.pret('idees'), charge = () => Paquets.charge('idees');
  /* début de Game.startRace (Fun.arm) : quelle idée, avant de construire le circuit */
  function arm(G) {
    const d = Fun.party() && Fun.C.jeu === 2 ? (G.special && G.special.id === 'rejeu' ? G.raceDiscId : (CAT[Save.quick.last.cat] || VIDE).disc) : ''; id = d && J[d] ? d : ''; R = id ? J[id] : VIDE; I = id ? FUN_IDEES[id] : VIDE; sans = ' ' + (I.sans || '') + ' ';
    if (Idees.efface) Idees.efface(); E.t = 0; E.P = []; E.G = []; E.k = -1; E.n = E.a = E.b = E.r = 0; for (const c of G.cars) { c.fpt = 0; for (const k of ['fi1', 'fi2', 'fi3', 'fi4', 'fi5']) c[k] = 0; } document.body.classList.toggle('burlesque', id === 'retro');
  }
  const garde = (x) => !id || !sans.includes(' ' + x + ' ');
  const circuits = (d) => ((FUN_IDEES[d] || VIDE).t || (DISC[d] || VIDE).tracks || []).filter((t) => TRACKS[t]);
  const duree = (q) => { const d = q || Save.quick.last; return Fun.C.jeu === 2 && id === 'proto' ? (d.flong ? 1440 : 480) : FUN.sec; };
  /* réglages du départ : un circuit qui convient à l'idée */
  function regle(q) { const L = circuits(CAT[q.cat].disc); if (!L.includes(q.track)) q.track = L[0]; delete q.ver; delete q.trace; delete q.surf; if (CAT[q.cat].disc === 'proto') q.sky = 'day'; if (CAT[q.cat].disc === 'fe' && q.sky === 'day') q.sky = 'dusk'; }
  const api = {
    J, E, on, pret, charge, arm, garde, circuits, duree, regle, get id() { return id; }, get I() { return I; },
    cle: () => (id ? '|' + id : ''),
    plan(L) { if (!garde('boxes')) L.boxes = []; if (R.plan) R.plan(L); return L; },
    decor(p) { if (id && Idees.scene) Idees.scene(p, R); },
    start(G) { if (!id) return; if (R.start) R.start(E, G); Idees.pose3d(G); G.toast(T(I.n) + '. ' + T(I.d), 7000); },
    step(G, dt) { if (!id) return; if (G.race.state === 'green') { E.t += dt; if (R.step) R.step(E, G, dt); } Idees.montre(G, dt); },
    car(c, dt, human) { if (R.car) R.car(c, dt, human, E); },
    perf(c, o) { if (R.perf) R.perf(c, o, E); },
    blesse(c, how, by) { if (R.blesse && Game.race.state === 'green') R.blesse(c, how, by, E); },
    touch(a, b) { if (R.touch && Game.race.state === 'green') R.touch(a, b, E); },
    prend: (c, i) => !!(R.prend && R.prend(c, i, E)),
    plein: (c) => !!R.prend,          // l'idée range elle-même ce qu'on ramasse : on ramasse toujours
    bouton: (c) => !!(R.bouton && (R.bouton(c, E), true)),
    touche: (p) => (R.touche ? R.touche(p, E) : null),
    pouvoir(c, k) { if (R.pouvoir) R.pouvoir(c, k, E); },
    geyser(c, s, lat) { if (R.geyser) R.geyser(c, s, lat, E); },
    pose(c, ta) { if (R.pose && ta > 0.15) R.pose(c, ta, E); },
    sol: (c) => (R.sol ? R.sol(c.pj.s, c.pj.lat, c.fh) : 0),
    toit: (c) => (R.toit ? R.toit(c) : 99),
    /* le pli de la route au point (s, lat) : o.x écart à l'axe, o.y hauteur, o.r inclinaison ; faux : la route est normale ici */
    pli: (s, lat, o) => !!(R.pli && R.pli(s, lat, o)),
    lune: () => !!(R.lune && R.lune(E)),
    image(c, rp) { if (id) Idees.dessine(c, rp, R); },
    camera(c, cam) { if (R.pli && c.fro !== 0 && Idees.penche) Idees.penche(c, cam); },
    loin: (a, b) => !!(R.loin && R.loin(a, b)),
    refait() { if (id && Idees.repeint) Idees.repeint(); },
    hud(G) { if (Idees.ecran) Idees.ecran(G, id, R, I, E); },
    options: (G, q) => (CAT[q.cat].disc === 'proto' ? G.qChips('flong', [[0, T('8 minutes')], [1, T('24 minutes, une par heure')]], q.flong ? 1 : 0) : ''),
    /* ---------- jeux aux points : lus par 15zd-modes.js ---------- */
    points: () => !!I.pts, get arene() { return !!I.arene; }, get TIME() { return I.sec || 120; },
    cible: (c, prey) => (R.cible ? R.cible(c, prey, E) : null),
    gap: (c) => fmtInt(Math.round(c.fpt)) + ' ' + T(R.unite || 'pts'), unite: () => R.unite || 'pts'
  };
  return api;
})();

Object.assign(Game, {
  /* l'écran des 25 idées : une carte par voiture, rangées par famille */
  qkIdees(q) {
    const cur = this.qTab === 'party' && q.fjeu === 2 ? q.cat : ''; let n = 0;
    return '<div class="qmain ctm idm"><p class="fnp">' + T('Chaque voiture a son jeu à elle, et un pouvoir que les autres n\'ont pas.') + '</p>' + catGroups().map(([f, L]) => '<section class="ctf" style="--fc:' + f[2] + '"><header><h3>' + T(f[1]) + '</h3></header><div class="idg">' + L.map((k) => {
      const I = FUN_IDEES[k.disc], P = FUN_POWERS[FUN_POWER_OF[k.disc]]; if (!I) return '';
      return '<div class="idc' + (k.id === cur ? ' on' : '') + '" data-q="idee:' + k.id + '" role="button"' + ((cur ? k.id === cur : !n++) ? ' data-nav="first"' : '') + '>' + catLogo(k.id) + '<span><small>' + escH(T(k.name)) + '</small><b>' + escH(T(I.n)) + '</b><em style="--pc:' + P.col + '"><i>' + FUN_ART[FUN_POWER_OF[k.disc]] + '</i>' + escH(k.disc === 'kart' ? T('Six pouvoirs, un par tenue') : T(P.n)) + '</em></span></div>';
    }).join('') + '</div></section>').join('') + '</div>';
  },
  /* une carte choisie : la voiture, son idée, et l'écran de départ */
  ideeGo(q, id) {
    if (!CAT[id]) return; if (id === 'kart') { this.quickAct('mode:fun'); return; }
    this.qTab = 'party'; this.qFix(q); if (q.cat !== id) this.qSetCat(q, id); q.fjeu = 2; Idees.regle(q); Idees.charge(); this._qFiche = false; this.qView = 'opt'; this.persist(); this.renderQuick();
  }
});

Object.assign(I18N.en, {
  'Les 25 idées folles': '25 crazy ideas', 'Chaque voiture a son jeu à elle et son pouvoir : le plafond, le billard, la couronne, la grande tonte…': 'Every car has its own game and power: the ceiling, billiards, the crown, the big mow…',
  'LES 25 IDÉES FOLLES': '25 CRAZY IDEAS', 'Chaque voiture a son jeu à elle, et un pouvoir que les autres n\'ont pas.': 'Every car has its own game, and a power no other car has.', 'Six pouvoirs, un par tenue': 'Six powers, one per outfit', 'Son idée': 'Its idea',
  'Des objets et des dérapages. Ta tenue choisit ton pouvoir.': 'Items and drifts. Your outfit decides your power.',
  'Virages propres': 'Clean corners', 'Chaque virage pris sans sortir ni toucher personne donne un turbo, plus long à chaque fois. Une faute, et la série repart de zéro.': 'Every corner taken without running wide or touching anyone gives a turbo, longer each time. One mistake and the streak restarts.',
  'La piste à étages': 'The multi-storey track', 'Des rampes montent sur des ponts suspendus : là-haut, des turbos et des boîtes, et un grand saut au bout.': 'Ramps climb onto raised decks: turbos and boxes up there, and a big jump at the end.',
  'Au plafond': 'On the ceiling', 'La route s\'enroule en tube. Ton appui te colle au mur et au plafond, et c\'est là-haut que sont les turbos.': 'The road curls into a tube. Downforce glues you to the wall and ceiling, and that is where the turbos are.',
  'Les arcs électriques': 'Electric arches', 'Ta batterie fond. Passe sous les arcs bleus pour la recharger : pleine, tu fonces ; vide, tu te traînes.': 'Your battery melts away. Drive under the blue arches to recharge: full, you fly; empty, you crawl.',
  'Le grand bol': 'The big bowl', 'La piste est un bol presque vertical. Monte prendre de la hauteur, puis plonge : la descente se change en vitesse.': 'The track is an almost vertical bowl. Climb up high, then dive: the drop turns into speed.',
  'Auto-tamponneuses': 'Bumper cars', 'Dix points chacun. Fonce dans les autres : le plus rapide vole des points à celui qu\'il pousse.': 'Ten points each. Ram the others: the faster car steals points from the one it hits.',
  'Longues glissades': 'Long slides', 'Plus ta glissade est longue, plus le turbo l\'est aussi. Enchaîne à gauche puis à droite sans la casser.': 'The longer the slide, the longer the turbo. Link left and right without breaking it.',
  '24 heures en accéléré': '24 hours, sped up', 'Un tour d\'horloge, de 15 h à 15 h. La piste change toutes les trois heures, et ta voiture s\'use : passe sur la bande verte pour la réparer.': 'Right round the clock, from 3 pm to 3 pm. The track changes every three hours and your car wears out: drive on the green strip to fix it.',
  'La piste aimantée': 'The magnetic track', 'Des rails rouges et bleus. Change de pôle avec ton objet : sur un rail de la couleur opposée à la tienne, tu es aspiré à une vitesse absurde.': 'Red and blue rails. Flip your pole with the item button: on a rail of the opposite colour you get pulled along at an absurd speed.',
  'Le train': 'The train', 'Collés les uns aux autres, vous allez tous plus vite. Le plus long train gagne, mais un seul passera la ligne en premier.': 'Nose to tail, you all go faster. The longest train wins, but only one of you crosses the line first.',
  'La benne pleine': 'The full truck bed', 'Ramasse des caisses : elles s\'empilent dans ta benne. Largue-les une à une devant ceux qui te suivent.': 'Pick up crates: they stack up in the back. Drop them one by one in front of those behind.',
  'La couronne': 'The crown', 'Une seule couronne. Touche celui qui la porte pour la lui prendre, et garde-la le plus longtemps possible.': 'Just one crown. Touch whoever wears it to take it, and keep it as long as you can.',
  'Le film burlesque': 'The slapstick film', 'Chaque choc t\'arrache une pièce, et chaque pièce perdue te ralentit. Ramasse toutes celles qui traînent, même celles des autres.': 'Every knock tears off a part, and every lost part slows you down. Pick up any you find, even other people\'s.',
  'Bosses et rebonds': 'Bumps and bounces', 'La piste n\'est que bosses. Plus tu restes en l\'air, plus le turbo est long quand tu retombes.': 'The track is nothing but bumps. The longer you stay in the air, the longer the turbo when you land.',
  'À la voile': 'Under sail', 'Ton aileron est une voile. Vent dans le dos, tu voles ; vent de face, tu traînes. Attrape les rafales qui traversent la piste.': 'Your wing is a sail. Tailwind, you fly; headwind, you crawl. Catch the gusts crossing the track.',
  'Peindre en boue': 'Paint it with mud', 'Roule pour couvrir la piste de ta boue. Le réservoir se vide : les flaques le remplissent. La plus grande surface gagne.': 'Drive to cover the track with your mud. The tank runs out: puddles refill it. The biggest area wins.',
  'Roues levées': 'Wheels up', 'En ligne droite, tiens le frein : le nez se lève. Plus il est haut et plus ça dure, plus tu marques. Trop haut, tu te retournes.': 'On a straight, hold the brake: the nose lifts. The higher and longer, the more you score. Too high and you flip.',
  'Le billard': 'Billiards', 'Tout le monde rebondit. Pousse les autres dans les trous pour marquer trois points, et n\'y tombe pas.': 'Everyone bounces. Knock the others into the holes for three points, and do not fall in.',
  'Passages secrets': 'Secret passages', 'À chaque tour, trois nouvelles trappes s\'ouvrent au bord de la piste. Plonge dedans : tu passes sous la route et tu ressors plus loin.': 'Every lap, three new hatches open beside the track. Dive in: you go under the road and come out further on.',
  'La fumée qui peint': 'Painting with smoke', 'Tes glissades peignent le sol à ta couleur. Sur ta couleur tu accélères, sur celle des autres tu colles. La plus grande surface gagne.': 'Your slides paint the ground your colour. On your colour you speed up, on others\' you stick. The biggest area wins.',
  'Le grand ménage': 'The big clear-out', 'La route est pleine d\'objets. Envoie tout promener : plus c\'est gros, plus ça rapporte. Les autres camions comptent aussi.': 'The road is full of stuff. Send it all flying: the bigger, the better. Other trucks count too.',
  'Le roi de l\'arène': 'King of the arena', 'Le plus près du centre du cercle marque, et trois fois plus vite s\'il y est seul. Le cercle change de place toutes les vingt secondes.': 'Whoever is closest to the centre of the circle scores, three times faster when alone. The circle moves every twenty seconds.',
  'La grande tonte': 'The big mow', 'Tonds le plus d\'herbe possible avant la fin. Elle repousse. Évite les nains de jardin.': 'Mow as much grass as you can before time runs out. It grows back. Avoid the garden gnomes.',
  'Tout écraser': 'Crush everything', 'Des voitures, des caravanes, des cabines : roule dessus. En retombant d\'un saut, ça compte double.': 'Cars, caravans, cabins: drive over them. Landing on one from a jump counts double.',
  '{n} voitures · 24 min': '{n} cars · 24 min', '{n} voitures · 8 min': '{n} cars · 8 min', '8 minutes': '8 minutes', '24 minutes, une par heure': '24 minutes, one per hour'
});

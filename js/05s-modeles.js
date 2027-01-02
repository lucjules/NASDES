'use strict';
/* =====================================================================
   5s. LES MODÈLES DE VOITURES : plusieurs voitures différentes dans une même catégorie (docs/VOITURES.md)
   Avant, toute la grille d'une catégorie avait la même carrosserie. Dans les séries où plusieurs constructeurs s'affrontent
   en vrai, chaque écurie engage maintenant un modèle ; les séries à voiture unique (Formule régionale, Formule électrique,
   karting…) n'en ont toujours qu'un.
   - Un modèle change la carrosserie, l'emplacement du moteur, les feux, le son et le caractère : un point fort et un point faible, qui se
     compensent sur un tour (05sx-fiche.js). Jamais la taille pour les chocs. Les écuries (13j-concepts.js) ajoutent leurs propres réglages.
   - fort, faible : v ligne droite, hs virages rapides (ou freinage, sans appui), ls virages lents, tr sorties de virage, pneu, sol (solidité).
   - secret : { id, hint, test } : voiture cachée, toujours à la FIN de la liste. Aucune écurie ne l'a ; elle se gagne par un défi caché.
   - engin : modèle de cette voiture dans une autre catégorie, pour le son (facultatif).
   - Modèle 0 : la voiture d'origine. Voitures à carrosserie creuse à part : stock-cars (05t), GT, tourisme, camions (05u), hypercars, prototype, anciennes, drift (05w). Poids lourds : 05va-lourds.js. Roues à la même place d'un modèle à l'autre.
   ===================================================================== */
const MODELES = {
  gt: [
    { name: 'Morvane Tempête', fort: 'v', faible: 'ls', desc: 'Long capot, moteur V8 à l\'avant.' },
    { name: 'Valdoro Vespro', fort: 'hs', faible: 'tr', desc: 'Berlinette basse, moteur V10 au milieu.', eng: [0, 0.9, -1.2], lamp: [0.68, 0.57, 2.02], brake: [0.57, 0.62, -2.29, 0.12, 0.12, [0.47, 0.67], 1] },
    { name: 'Rheinau Habicht', fort: 'tr', faible: 'hs', desc: 'Toit rond, six cylindres à plat à l\'arrière.', eng: [0, 0.85, -1.8], lamp: [0.66, 0.68, 1.95], brake: [0.4, 0.648, -2.31, 0.76, 0.04] },
    { name: 'Redstone Bison', fort: 'sol', faible: 'pneu', desc: 'Haute et carrée, gros V8 à l\'avant.', lamp: [0.72, 0.62, 2.27], brake: [0.6, 0.715, -2.254, 0.085, 0.16, [0.465, 0.605, 0.745]] }
  ],
  hyper: [
    { name: 'Morvane Zénith', fort: 'hs', faible: 'v', desc: 'Dérive dorsale et grand aileron, moteur V12.' },
    { name: 'Valdoro Ombra', fort: 'v', faible: 'ls', desc: 'Sans aileron : la caisse et le fond plat font l\'appui. V6 turbo.', lamp: [0.7, 0.5, 2.1], brake: [0.67, 0.58, -2.383, 0.34, 0.03, 0, 0, 0.115] },
    { name: 'Kitano Raijin', fort: 'tr', faible: 'hs', desc: 'Ailes carrées, prise d\'air sur le toit, aileron en pont. V8 turbo.', lamp: [0.7, 0.55, 2.2], brake: [0.858, 0.57, -2.362, 0.05, 0.2] }
  ],
  drift: [
    { name: 'Kitano Sora', fort: 'pneu', faible: 'tr', desc: 'Coupé à malle, six cylindres turbo.' },
    { name: 'Kitano Hachi', fort: 'ls', faible: 'pneu', desc: 'Petit coupé à hayon et phares escamotables, quatre cylindres.', lamp: [0.53, 0.775, 1.82], brake: [0.46, 0.695, -2.118, 0.28, 0.11, 0, 0, 0.107] },
    { name: 'Rheinau Kombi', fort: 'tr', faible: 'ls', desc: 'Un break de famille avec un V8 sous le capot.', lamp: [0.5, 0.58, 2.28], brake: [0.67, 0.66, -2.17, 0.17, 0.08, 0, 0, 0.12] }
  ],
  rx: [
    { name: 'Morvane Cigale', fort: 'tr', faible: 'hs', desc: 'Compacte haute à grand becquet.' },
    { name: 'Valdoro Puce', fort: 'ls', faible: 'v', desc: 'Toute petite et toute ronde.', lamp: [0.6, 0.8, 1.84], brake: [0.62, 0.88, -2.02, 0.1, 0.1, [0.62], 1] },
    { name: 'Kitano Yama', fort: 'v', faible: 'ls', desc: 'Berline à malle, prise d\'air sur le capot et aileron haut.', lamp: [0.6, 0.71, 2.12], brake: [0.64, 0.86, -2.1, 0.28, 0.09] }
  ],
  stock: [
    { name: 'Redstone Grizzly', fort: 'tr', faible: 'v', desc: 'Haute et carrée, flancs droits.', lamp: [0.5, 0.58, 2.31], brake: [0.54, 0.74, -2.32, 0.44, 0.12] },
    { name: 'Halcyon Breaker', fort: 'v', faible: 'ls', desc: 'Nez plongeant et toit qui file jusqu\'à la malle.', lamp: [0.49, 0.52, 2.22], brake: [0.44, 0.7, -2.33, 0.52, 0.05] },
    { name: 'Ironwood Rapid', fort: 'ls', faible: 'tr', desc: 'Grande calandre droite, vraie malle.', lamp: [0.6, 0.64, 2.3], brake: [0.64, 0.74, -2.32, 0.24, 0.2] }
  ],
  truck: [
    { name: 'Redstone Hauler', fort: 'tr', faible: 'ls', desc: 'Le pick-up de travail, tout en angles.' },
    { name: 'Ironwood Timber', fort: 'v', faible: 'tr', desc: 'Double cabine moderne, large calandre.', lamp: [0.76, 0.92, 2.6], brake: [0.88, 0.985, -2.543, 0.065, 0.38] },
    { name: 'Halcyon Drover', fort: 'pneu', faible: 'sol', desc: 'Un vieux pick-up tout rond, à ailes séparées.', lamp: [0.7, 0.94, 2.2], brake: [0.72, 0.9, -2.558, 0.13, 0.13, [0.72], 1] }
  ],
  vintage: [
    { name: 'Redstone Sultan', fort: 'tr', faible: 'hs', desc: 'Coupé rond, quatre phares cerclés de chrome.' },
    { name: 'Halcyon Condor', fort: 'v', faible: 'ls', desc: 'Nez en pointe et aileron géant : dessinée pour les grands ovales.', lamp: [0.46, 0.67, 2.25], brake: [0.46, 0.655, -2.612, 0.64, 0.1, 0, 0, 0.11] },
    { name: 'Ironwood Baron', fort: 'sol', faible: 'pneu', desc: 'Longue berline carrée, phares l\'un sur l\'autre.', lamp: [0.74, 0.64, 2.65], brake: [0.58, 0.655, -2.568, 0.54, 0.13, 0, 0, 0.08] }
  ],
  late: [
    { name: 'Redstone Flint', fort: 'ls', faible: 'v', desc: 'Caisse en coin et grand becquet plat.' },
    { name: 'Ironwood Splinter', fort: 'v', faible: 'ls', desc: 'Un vrai coin : nez au sol, poupe très haute.', lamp: [0.67, 0.46, 2.1], brake: [0.61, 0.8, -2.272, 0.4, 0.07] }
  ],
  derby: [
    { name: 'Redstone Grizzly 78', fort: 'sol', faible: 'tr', desc: 'Une grosse berline qui a déjà beaucoup servi.' },
    { name: 'Ironwood Familiale', fort: 'tr', faible: 'sol', desc: 'Un long break cabossé.', lamp: [0.755, 0.67, 2.48] }
  ],
  tour: [
    { name: 'Morvane Bourrasque', fort: 'hs', faible: 'v', desc: 'Berline à malle, ailes carrées et grand aileron.' },
    { name: 'Valdoro Lesto', fort: 'ls', faible: 'tr', desc: 'Compacte à hayon, courte et haute.', lamp: [0.58, 0.64, 2.24], brake: [0.735, 0.8, -2.205, 0.1, 0.22] },
    { name: 'Kitano Hayai', fort: 'v', faible: 'ls', desc: 'Nez bas et toit qui file jusqu\'à la malle.', lamp: [0.6, 0.57, 2.19], brake: [0.4, 0.858, -2.325, 0.76, 0.04] },
    { name: 'Rheinau Kantor', fort: 'tr', faible: 'hs', desc: 'Un break : long toit, poupe droite. Cinq cylindres sous le capot.', lamp: [0.585, 0.61, 2.24], brake: [0.77, 0.815, -2.275, 0.08, 0.27] },
    { name: 'Redstone Colt', fort: 'sol', faible: 'pneu', desc: 'Un gros coupé au capot long, V8 à l\'avant.', lamp: [0.565, 0.625, 2.27], brake: [0.59, 0.78, -2.275, 0.35, 0.16] },
    { name: 'Valdoro Fournil', fort: 'ls', faible: 'v', desc: 'La fourgonnette du boulanger. Le pain tient bon.', lamp: [0.6, 0.68, 2.18], brake: [0.77, 0.76, -2.235, 0.1, 0.16],
      secret: { id: 'fournil', hint: 'Le boulanger livre par tous les temps, et jamais une tarte abîmée.', test: (r) => r.wet && r.rank === 1 && r.n >= 8 && r.dmg < 1 } },
    { name: 'Ironwood Maraude', fort: 'tr', faible: 'v', desc: 'Un taxi tout rond, damier sur les flancs, lanterne allumée.', lamp: [0.62, 0.7, 2.24], brake: [0.64, 0.74, -2.285, 0.13, 0.13, [0.64], 1],
      secret: { id: 'maraude', hint: 'La nuit, il part du fond de la file et il dépose tout le monde.', test: (r) => r.night && r.start >= 10 && r.rank > 0 && r.start - r.rank >= 8 } }
  ],
  heavy: [
    { name: 'Rheinau Kolossal', fort: 'hs', faible: 'v', desc: 'Cabine avancée, haute et carrée.', hood: [1.95, 2.95] },
    { name: 'Redstone Convoy', fort: 'v', faible: 'ls', desc: 'Le long nez américain, tout en chromes.', eng: [0, 1.4, 1.9], lamp: [1.0, 1.0, 2.62], stack: [1.08, 2.75, -0.62], decal: { side: { x: 1.1, y: 1.38, z: 0.13, s: 0.56 }, top: { y: 2.62, z: -0.02, s: 0.5, front: 1 } }, hood: [2.1, 0.95] },
    { name: 'Morvane Cyclope', fort: 'ls', faible: 'tr', desc: 'Cabine ronde et surbaissée, pare-brise géant.', lamp: [0.86, 0.8, 2.76], hood: [1.8, 2.95], decal: { side: { x: 1.2, y: 1.38, z: 0.72, s: 0.56 }, top: { y: 2.83, z: 0.66, s: 0.36, front: 1 } } }
  ],
  monster: [
    { name: 'Redstone Goliath', fort: 'tr', faible: 'sol', desc: 'Un pick-up sur des roues géantes.' },
    { name: 'Ironwood Mammouth', fort: 'sol', faible: 'tr', desc: 'Un fourgon sur des roues géantes.', lamp: [0.76, 2.18, 2.34], brake: [0.93, 2.3, -2.355, 0.1, 0.32] }
  ]
};
/* Voitures des époques (05y-epoques.js) : leur liste et leurs noms, connus dès le menu. Leurs formes, phares et numéros s'ajoutent à ces mêmes
   lignes quand leur fichier est chargé (05u-epoques.js, 05t-kart.js, 05xa-epoques-fermees.js ; Paquets, 00a-paquets.js). Noms inventés.
   Plusieurs lignes par époque : une écurie garde toujours la même (Modeles.ofTeam) */
const EPOQUES_F1 = ['gp22', 'gp60', 'gp70', 'gp80', 'gp00', 'gp10', 'gp18', 'gp26'].map((id) => ({ id }));
/* les karts qui n'ont pas la mécanique du 125 : leur rang ici, plus un, est le numéro de modèle de la voiture */
const KARTS = [{ id: 'kloc', name: 'Location électrique', desc: 'Batteries dans les pontons, pare-chocs tout autour.', el: 1 },
  { id: 'kmini', name: 'Mini-kart', desc: 'Petit châssis, moteur de tondeuse à lanceur, fanion au bout d\'une tige.', mini: 1, k: 0.84 },          // k : taille du kart entier (car.pivot, 05c-bodies.js)
  { id: 'kendu', name: 'Kart d\'endurance', desc: 'Deux moteurs quatre temps, carénage tout autour, phares pour la nuit.', endu: 1 }];
const ERA_BODIES = {
  stock: [
    { id: 'sk70', name: 'Halcyon Faucon', fort: 'v', faible: 'ls', desc: 'Nez en pointe et aileron géant : dessinée pour l\'aspiration.' },
    { id: 'sk70', name: 'Redstone Sultan 500', fort: 'ls', faible: 'v', desc: 'Le grand coupé fuyant, une prise d\'air sur le capot.' },
    { id: 'sk87', name: 'Ironwood Regent', fort: 'tr', faible: 'v', desc: 'Une vraie brique : trois volumes, lunette droite, jantes en tôle.' },
    { id: 'sk87', name: 'Halcyon Zéphyr', fort: 'v', faible: 'tr', desc: 'La première dessinée en soufflerie : tout est arrondi.' },
    { id: 'sk03', name: 'Redstone Comète', fort: 'v', faible: 'ls', desc: 'Lisse comme un galet, le toit file jusqu\'à l\'aileron. Phares en autocollants.' },
    { id: 'sk03', name: 'Ironwood Vaillant', fort: 'ls', faible: 'v', desc: 'Nez haut et poupe carrée.' }
  ],
  hyper: [
    { id: 'en70', name: 'Rheinau Zwölf', fort: 'v', faible: 'ls', desc: 'Toute ronde, la poupe relevée entre deux dérives, une turbine sur le moteur.' },
    { id: 'en70', name: 'Valdoro Dodici', fort: 'ls', faible: 'v', desc: 'Pas de toit : le pilote et les douze trompettes du moteur à l\'air libre.' },
    { id: 'en88', name: 'Rheinau Komet', fort: 'v', faible: 'ls', desc: 'Longue et lisse, roues arrière cachées, une queue interminable.' },
    { id: 'en88', name: 'Kitano Shinden', fort: 'hs', faible: 'v', desc: 'Un coin tout en angles et un aileron à trois étages.' },
    { id: 'en14', name: 'Morvane Éclair', fort: 'tr', faible: 'hs', desc: 'Le nez suspendu entre deux ailes séparées, une dérive jusqu\'à l\'aileron.' },
    { id: 'en14', name: 'Rheinau Volta', fort: 'hs', faible: 'tr', desc: 'Nez large détaché des ailes, quatre phares carrés, prise d\'air sur le toit.' }
  ],
  tour: [
    { id: 'to70', name: 'Rheinau Adler', fort: 'v', faible: 'ls', desc: 'Le grand coupé au nez de requin, un aileron partout où il y avait de la place.' },
    { id: 'to70', name: 'Valdoro Sprint', fort: 'ls', faible: 'v', desc: 'Petite, légère, toujours sur trois roues dans les virages.' },
    { id: 'to95', name: 'Kitano Seido', fort: 'hs', faible: 'tr', desc: 'Basse et lisse, elle garde sa vitesse partout.' },
    { id: 'to95', name: 'Morvane Mistral', fort: 'tr', faible: 'hs', desc: 'Une berline de famille tout en angles, qui bondit hors des virages.' }
  ],
  rx: [
    { id: 'rx86', name: 'Morvane Fureur', fort: 'tr', faible: 'ls', desc: 'Un moteur central dans une citadine, des ailerons devant et derrière.' },
    { id: 'rx86', name: 'Rheinau Sturm', fort: 'ls', faible: 'tr', desc: 'Le coupé carré à la pelle géante.' },
    { id: 'rxe', name: 'Kitano Raiden', fort: 'tr', faible: 'ls', desc: 'Un seul volume, un bandeau de lumière et des roues pleines : tout électrique.' },
    { id: 'rxe', name: 'Morvane Luciole', fort: 'ls', faible: 'tr', desc: 'La citadine électrique aux yeux ronds.' }
  ]
};
const Modeles = (() => {
  /* Époques (05y-epoques.js) : toute la grille roule avec des voitures de la même génération. Le numéro de modèle désigne aussi la carrosserie
     d'époque : au Grand Prix, c'est le rang dans EPOQUES_F1 (05u-epoques.js) ; ailleurs, les carrosseries d'époque suivent les modèles
     d'aujourd'hui (ERA_BODIES, 05xa-epoques-fermees.js), avec un ou plusieurs modèles par époque. Ce numéro n'est jamais enregistré. */
  const list = (kind) => MODELES[kind || 'stock'] || null, count = (kind) => (list(kind) || [0]).length;
  const open = (kind) => { const L = list(kind); return L ? L.filter((m) => !m.secret).length : 1; };          // sans les voitures secrètes : ce que les écuries et les adversaires se partagent
  /* une voiture secrète est-elle gagnée ? (meta.sec) */
  const free = (kind, i, G) => { const m = (list(kind) || [])[i], g = G || Game; return !m || !m.secret || !!(g.root && g.root.meta && g.root.meta.sec && g.root.meta.sec[m.secret.id]); };
  const avail = (G, kind) => Array.from({ length: count(kind) }, (_, i) => i).filter((i) => free(kind, i, G));
  const bodies = (kind) => (kind === 'f1' ? EPOQUES_F1 : kind === 'kart' ? KARTS : ERA_BODIES[kind || 'stock']) || [], base = (kind) => (kind === 'f1' ? 0 : count(kind));
  const isEra = (kind, i) => i >= base(kind) && bodies(kind).length > 0 && (kind !== 'f1' || i > 0);
  /* numéros des modèles de l'époque en cours, ou null : la voiture d'aujourd'hui */
  const eras = (kind) => { const k = kind || 'stock', c = Epoques.catOfKind(k), e = c && Epoques.now(c), o = []; if (e) bodies(k).forEach((x, i) => { if (x.id === e.id) o.push(base(k) + i); }); return o.length ? o : k === 'f1' ? [0] : null; };
  const inEra = (kind, n) => { const E = eras(kind); return E ? E[(n | 0) % E.length] : -1; };
  const get = (kind, i) => { i |= 0; const b = base(kind); return (i >= b ? bodies(kind)[i - b] : (list(kind) || [])[i]) || null; };
  const fit = (kind, i) => clamp(i | 0, 0, count(kind) - 1), any = (kind, i) => clamp(i | 0, 0, base(kind) + bodies(kind).length - 1);          // any : époques comprises
  /* code d'un modèle : « gt1 » ; la voiture d'origine garde celui de sa catégorie. snd : son moteur (14c-moteurs.js), un par époque */
  const key = (kind, i) => (i > 0 && get(kind, i) ? (kind || 'stock') + i : kind || 'stock');
  const snd = (kind, i) => (kind !== 'f1' && isEra(kind, i) && get(kind, i) ? get(kind, i).id : key(kind, i));
  /* le modèle choisi par le joueur au garage ou en course rapide (meta.mdl : une valeur par silhouette) */
  const saved = (G, kind) => { const m = G && G.root && G.root.meta && G.root.meta.mdl, i = fit(kind, m ? m[kind || 'stock'] : 0); return free(kind, i, G) ? i : 0; };
  const own = (G, kind) => { const i = saved(G, kind), e = inEra(kind, i); return e >= 0 ? e : i; };
  /* combien de voitures au choix à l'époque en cours, et la suivante ou la précédente */
  const choices = (kind) => { const E = eras(kind); return E ? E.length : avail(Game, kind).length; };
  const step = (G, kind, v) => { const E = eras(kind), A = E ? E.map((_, i) => i) : avail(G, kind), n = A.length, at = E ? saved(G, kind) % n : Math.max(0, A.indexOf(saved(G, kind))); pick(G, kind, A[((at + v) % n + n) % n]); };
  /* toutes les voitures à montrer, à l'époque en cours : i, ce qu'on choisit (pick) ; n, le numéro de carrosserie ; lock, secrète et pas encore trouvée */
  const options = (G, kind) => { const E = eras(kind), at = saved(G, kind); return E ? E.map((n, i) => ({ i, n, m: get(kind, n), on: i === at % E.length, lock: false })) : (list(kind) || []).map((m, i) => ({ i, n: i, m, on: i === at, lock: !free(kind, i, G) })); };
  /* le modèle d'une écurie : toujours le même, d'une course et d'une saison à l'autre. L'écurie du pilote-patron roule avec le sien */
  function ofTeam(kind, ti, G) {
    const cr = G && G.mode === 'career' ? G.career : null; if (cr && cr.started && Patron.on(cr) && cr.boss.t === ti) return own(G, kind);
    const n = Math.max(0, ti), e = inEra(kind, n); return e >= 0 ? e : n % open(kind);
  }
  /* voiture d'une IA : celle de son écurie ; sans écurie (défis), une de chaque à tour de rôle ; « voitures identiques » : la tienne */
  function forCar(kind, c, G) {
    if (c.rjMdl != null) return c.rjMdl;          // replay gardé : le modèle de la course filmée (js/15zzzo-replays.js)
    const E = eras(kind); if (!G || (E ? E.length : open(kind)) < 2) return E ? E[0] : 0;
    if (G.mode === 'quick' && !G.special && !G.netRun && Save.quick && Save.quick.last.same) return mine(G, kind);
    return c.tm >= 0 ? ofTeam(kind, c.tm, G) : E ? inEra(kind, c.id) : (c.id | 0) % open(kind);
  }
  /* voiture du joueur : celle de l'écurie qui l'emploie, sinon la sienne ; dans le garage, toujours la sienne */
  function mine(G, kind) {
    const E = eras(kind); if (!G || (E ? E.length : count(kind)) < 2) return E ? E[0] : 0;
    const t = G.panelOpen && G.panelKind === 'paint' ? -1 : teamOf(G); return t >= 0 ? ofTeam(kind, t, G) : own(G, kind);
  }
  /* l'écurie dont le joueur conduit la voiture, −1 s'il court avec la sienne */
  function teamOf(G) {
    const cr = G.mode === 'career' && G.career && G.career.started ? G.career : null;
    return cr ? (Patron.on(cr) ? -1 : cr.team) : G.quickTeam ? G.quickTeam() : -1;
  }
  /* le joueur choisit sa voiture : on l'entend tout de suite */
  function pick(G, kind, i) { const m = G.root.meta; if (!m.mdl) m.mdl = {}; m.mdl[kind] = fit(kind, i); Sound.rev(snd(kind, own(G, kind)), m.paint.snd | 0); }
  const san = (m) => { const o = {}; if (m && typeof m === 'object') for (const k in MODELES) { const v = m[k]; if (Number.isInteger(v) && v > 0 && v < MODELES[k].length) o[k] = v; } return o; };

  /* ---------- outils de dessin ---------- */
  /* courbe lisse et sans rebond par des points [z, valeur] rangés de l'arrière vers l'avant (Fritsch-Carlson) */
  function curve(pts) {
    if (typeof pts === 'number') return () => pts;
    const n = pts.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    return (z) => {
      if (z <= pts[0][0]) return pts[0][1]; if (z >= pts[n - 1][0]) return pts[n - 1][1];
      let i = 0; while (z > pts[i + 1][0]) i++;
      const h = pts[i + 1][0] - pts[i][0], t = (z - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return pts[i][1] * (2 * t3 - 3 * t2 + 1) + h * m[i] * (t3 - 2 * t2 + t) + pts[i + 1][1] * (3 * t2 - 2 * t3) + h * m[i + 1] * (t3 - t2);
    };
  }

  const FERMEES = new Set(['fermees', 'endurance', 'rallycross']);
  /* carrosserie du modèle demandé par la livrée (lv.mdl), ou null : la voiture d'origine de la catégorie */
  function build(kind, bodyHex, accentHex, lv) {
    if (kind !== 'f1' && isEra(kind, lv && lv.mdl)) return StockCar.shell(get(kind, lv.mdl).S, bodyHex, accentHex, lv);          // voiture d'époque : 05xa-epoques-fermees.js
    if (FERMEES.has(Paquets.forme(kind))) return Fermees.build(kind, bodyHex, accentHex, lv);          // voitures à carrosserie creuse : 05u-fermees.js, 05w-endurance.js, 05x-terre-fermees.js
    return kind === 'heavy' ? Lourds.build(bodyHex, accentHex, lv) : null;          // poids lourds : 05va-lourds.js
  }
  return { list, count, open, free, options, choices, step, saved, base, bodies, isEra, eras, get, fit, any, key, snd, own, ofTeam, forCar, mine, teamOf, pick, san, build, curve };
})();

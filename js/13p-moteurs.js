'use strict';
/* =====================================================================
   Refonte F1 25, lot 6 · LE MOTEUR ET LE CHÂSSIS DE TON ÉCURIE — logique pure, sans DOM.
   Chaque sport a ses deux choix à lui, comme dans la vraie vie : un motoriste et un châssis en karting, un préparateur et un ingénieur
   quand toutes les voitures sont identiques, une marque et son soutien d'usine en GT, un bloc et un préparateur sur la terre…
   - a : le moteur (ou ce qui en tient lieu). Il se signe pour une ou deux saisons. b : le deuxième choix, refait chaque hiver si tu veux.
   - s : crans sur les quatre axes de 13j-concepts.js (v ligne droite, hs virages rapides ou freinage, ls virages lents, tr sorties de
     virage ; un cran vaut environ 0,5 % du tour), ajoutés à la voiture standard. Ces choix remplacent le concept de voiture.
   - k : casse (1 : moteur ordinaire) ; p : prix (1 : prix ordinaire) ; r : courses entre deux révisions ; w : usure des pneus ;
     g : progrès par saison de fidélité ; fan : cote auprès des fans demandée.
   - Un moteur qui a dépassé sa révision perd de la puissance et casse de plus en plus (over).
   - Fidélité : ton motoriste te connaît mieux chaque saison (LOYAL par saison, trois au plus). Après deux saisons ensemble et un championnat
     fini dans les trois premiers, il te confie son moteur d'usine.
   c.boss.eng = { id moteur, ch deuxième choix, y saisons restantes, s saison de la signature, two contrat de deux saisons, fid saisons
     passées ensemble, u courses depuis la révision, wk moteur d'usine } ; null : écurie d'avant, elle garde son concept.
   ===================================================================== */
const MOTEUR_K = {
  part: 0.65,          // part du poste « pièces » qui va au moteur loué, le reste est payé à la révision
  rev: 0.1,          // révision des deux moteurs, en victoires (W), pour un moteur au prix ordinaire
  two: 0.88,          // contrat de deux saisons : prix réduit
  loyal: 0.04, loyalMax: 3,          // volet C : moitié moins (le choix du motoriste compte de nouveau)          // progrès par saison de fidélité, sur les quatre axes
  works: 0.2, worksP: 0.8,          // moteur d'usine : crans en plus, prix
  frag: 2.5,          // casse d'un moteur ordinaire de client, face à celui d'une voiture du plateau
  over: 5, loss: 0.5          // révision dépassée : casse multipliée, crans de puissance perdus (pour un intervalle entier de retard)
};
const MOTEUR_SETS = (() => {
  const S = (v, hs, ls, tr) => ({ v, hs, ls, tr }), o = (id, n, d, s, k, p, r, x) => Object.assign({ id, n, d, s, k, p, r }, x || {});
  const kart = {
    a: { t: 'Ton moteur', l: 'Motoriste', L: [
      o('brasero', 'Brasero', 'Le plus rapide en ligne droite. Il casse plus souvent et se révise toutes les trois courses.', S(1, 0, 0, 0.2), 2.4, 1.35, 3),
      o('granite', 'Granite', 'Presque incassable. Un peu moins de reprise en sortie d\'épingle.', S(0.2, 0, 0.1, -0.5), 0.3, 0.95, 8),
      o('alizor', 'Alizor', 'Très fort en sortie de virage. Vitesse de pointe moyenne.', S(-0.4, 0, 0.2, 1), 1, 1.15, 5),
      o('petitlouis', 'Petit-Louis', 'Un artisan du village, moitié prix. En retard aujourd\'hui, il progresse à chaque saison que vous passez ensemble.', S(-0.5, 0, 0, -0.5), 1.1, 0.5, 5, { g: 0.11, gx: 4 })
    ] },
    b: { t: 'Ton châssis', l: 'Châssis', L: [
      o('souple', 'Souple', 'Il s\'accroche dans les virages lents et sous la pluie. Plus mou au freinage.', S(0, -0.6, 0.7, 0), 1, 1, 0),
      o('equilibre', 'Équilibré', 'Ni point fort ni point faible : le plus facile à comprendre.', S(0, 0.1, 0.1, 0), 1, 1, 0),
      o('raide', 'Raide', 'Précis au freinage et en entrée de virage. Il use davantage ses pneus.', S(0.1, 0.8, -0.5, 0), 1, 1, 0, { w: 1.1 })
    ] }
  };
  const ingenieur = { t: 'Ton ingénieur', l: 'Ingénieur', L: [
    o('patient', 'L\'ingénieur patient', 'Il soigne les virages lents et ménage les pneus.', S(-0.4, 0, 0.7, 0), 1, 1, 0, { w: 0.94 }),
    o('methode', 'L\'ingénieur méthodique', 'Une voiture saine partout, sans surprise.', S(0.1, 0.1, 0.1, 0), 1, 1, 0),
    o('audace', 'L\'ingénieur audacieux', 'Peu d\'aileron, beaucoup de vitesse. Les virages lents demandent du doigté.', S(0.8, 0, -0.6, 0), 1, 1, 0)
  ] };
  const monotype = {
    a: { t: 'Ton préparateur', l: 'Préparateur', L: [
      o('rochefer', 'Atelier Rochefer', 'Toutes les voitures sont identiques : il gagne tout sur la vitesse de pointe. Moteur à revoir souvent.', S(0.8, 0, 0, 0.1), 1.8, 1.3, 3),
      o('perrinot', 'Garage Perrinot', 'Des moteurs montés lentement, qui finissent toujours la course.', S(0.1, 0, 0.1, -0.3), 0.3, 1, 7),
      o('vivace', 'Maison Vivace', 'Un réglage nerveux, imbattable en sortie de virage.', S(-0.4, 0, 0, 0.9), 1, 1.15, 5),
      o('cordelier', 'Les sœurs Cordelier', 'Elles débutent, comme toi : moitié prix, et des progrès chaque hiver.', S(-0.4, 0, 0, -0.4), 1.1, 0.5, 5, { g: 0.11, gx: 4 })
    ] }, b: ingenieur
  };
  const hybride = {
    a: { t: 'Ton moteur hybride', l: 'Motoriste', L: [
      o('volcane', 'Volcane', 'Le plus puissant du plateau. Gourmand, chaud, et fragile quand on tire dessus.', S(1, 0, 0, 0.2), 2.2, 1.35, 3),
      o('nordalis', 'Nordalis', 'Le moteur des longues distances : on l\'oublie, et c\'est un compliment.', S(0.1, 0.1, 0, -0.3), 0.3, 1, 7),
      o('helianthe', 'Hélianthe', 'La meilleure récupération d\'énergie : la batterie pousse fort en sortie de virage.', S(-0.4, 0, 0.1, 1), 1, 1.2, 5),
      o('arsenal', 'Petit Arsenal', 'Un nouveau venu qui cherche une première écurie. Bon marché, en retard, et pressé d\'apprendre avec toi.', S(-0.6, 0, 0, -0.4), 1.4, 0.55, 5, { g: 0.11, gx: 4 })
    ] },
    b: { t: 'Ta philosophie de voiture', l: 'Philosophie', L: [
      o('fine', 'Fine', 'Peu de traînée : redoutable en ligne droite, plus légère dans les virages lents.', S(0.7, 0.1, -0.6, 0), 1, 1, 0),
      o('saine', 'Équilibrée', 'Elle va bien partout et ménage ses pneus.', S(0.1, 0.1, 0.1, 0), 1, 1, 0, { w: 0.97 }),
      o('collee', 'Collée au sol', 'Beaucoup d\'appui pour les virages rapides, moins de vitesse de pointe.', S(-0.6, 0.9, 0.1, 0), 1, 1, 0)
    ] }
  };
  const electrique = {
    a: { t: 'Ton moteur électrique', l: 'Motoriste', L: [
      o('galvane', 'Galvane', 'Un moteur qui aime tourner vite : la meilleure pointe, mais il chauffe.', S(0.9, 0, 0, 0), 1.9, 1.3, 3),
      o('silence', 'Silence', 'Refroidi largement, il ne tombe jamais en panne.', S(0.1, 0, 0.1, -0.3), 0.3, 1, 7),
      o('eclairis', 'Éclairis', 'Toute la force tout de suite : la meilleure relance entre les murs.', S(-0.4, 0, 0, 1), 1, 1.15, 5),
      o('dynamo', 'Dynamo Club', 'Une école d\'ingénieurs : moitié prix, et des progrès chaque année.', S(-0.4, 0, 0, -0.4), 1.2, 0.5, 5, { g: 0.11, gx: 4 })
    ] },
    b: { t: 'Ta gestion de batterie', l: 'Gestion de batterie', L: [
      o('econome', 'Économe', 'Elle récupère beaucoup au freinage : la batterie tient mieux, l\'attaque est plus douce.', S(-0.3, 0, 0.4, 0), 1, 1, 0, { fu: 0.94 }),
      o('stable', 'Équilibrée', 'Un bon compromis entre l\'attaque et l\'économie.', S(0.1, 0, 0.1, 0.1), 1, 1, 0),
      o('attaque', 'D\'attaque', 'Elle lâche tout en sortie de virage. À toi de lever le pied pour finir.', S(0.2, 0, 0, 0.7), 1, 1, 0, { fu: 1.06 })
    ] }
  };
  const indy = {
    a: { t: 'Ton moteur', l: 'Motoriste', L: [
      o('tramontane', 'Tramontane', 'L\'un des deux moteurs du championnat : plus de vitesse, plus de révisions.', S(0.7, 0, 0, 0), 1.6, 1.2, 3),
      o('sequoia', 'Séquoia', 'L\'autre moteur du championnat : souple, solide, meilleur en sortie de virage.', S(-0.1, 0, 0, 0.5), 0.5, 1, 6)
    ] },
    b: { t: 'Le réglage du moteur', l: 'Réglage', L: [
      o('ovale', 'Pour les ovales', 'Tout en haut du compte-tours : la vitesse avant tout.', S(0.7, 0.1, -0.4, -0.2), 1, 1, 0),
      o('mixte', 'Pour tout le calendrier', 'Un compromis entre ovales, villes et circuits routiers.', S(0.1, 0.1, 0.1, 0.1), 1, 1, 0),
      o('routier', 'Pour les circuits routiers', 'De la force à bas régime, pour les villes et les épingles.', S(-0.5, 0, 0.4, 0.6), 1, 1, 0)
    ] }
  };
  const ovale = {
    a: { t: 'Ton moteur', l: 'Préparateur', L: [
      o('kessling', 'Moteurs Kessling', 'Le plus de chevaux du paddock. Il se démonte toutes les trois courses.', S(0.9, 0, 0, 0.1), 2.2, 1.35, 3),
      o('oldwill', 'Atelier du Vieux Will', 'Quarante ans de métier : il finit les courses que les autres abandonnent.', S(0.1, 0, 0, -0.2), 0.3, 1, 8),
      o('dorsay', 'Dorsay et Filles', 'Du couple dès la corde : tu ressors du virage devant.', S(-0.3, 0, 0.1, 0.9), 1, 1.15, 5),
      o('grange', 'La Grange', 'Un moteur monté dans une grange, moitié prix. Il est meilleur chaque hiver.', S(-0.4, 0, 0, -0.4), 1.2, 0.5, 5, { g: 0.11, gx: 4 })
    ] },
    b: { t: 'Ton alliance technique', l: 'Alliance', L: [
      o('seul', 'Indépendant', 'Tu fais tout toi-même : moins cher, et personne ne te dit quoi faire.', S(0, 0, 0, 0), 1, 0.8, 0),
      o('voisin', 'Entente avec un voisin', 'Vous partagez vos réglages de virage le lundi matin.', S(0, 0.3, 0.3, 0), 1, 1.1, 0),
      o('grande', 'Alliance avec une grande écurie', 'Ses châssis et ses essais en soufflerie, contre un gros chèque. Il faut un nom connu des fans.', S(0.4, 0.4, 0.2, 0), 1, 1.5, 0, { fan: 25 })
    ] }
  };
  const terre = {
    a: { t: 'Ton bloc moteur', l: 'Bloc', L: [
      o('gros', 'Gros bloc', 'Énormément de puissance. Il se refait toutes les deux soirées.', S(0.8, 0, -0.2, 0.4), 2.4, 1.4, 2),
      o('acier', 'Bloc en acier', 'Lourd et increvable : tu cours toute la saison sans l\'ouvrir.', S(0.2, 0, 0, -0.3), 0.3, 0.95, 6),
      o('alu', 'Bloc en aluminium', 'Léger : la voiture pivote et repart plus vite.', S(-0.3, 0, 0.5, 0.6), 1.3, 1.2, 3),
      o('casseauto', 'Bloc de récupération', 'Sorti d\'une casse, moitié prix. Ton mécano le comprend un peu mieux chaque saison.', S(-0.4, 0, 0, -0.4), 1.5, 0.45, 3, { g: 0.11, gx: 4 })
    ] },
    b: { t: 'Ton préparateur', l: 'Préparateur', L: [
      o('gras', 'Pour la terre grasse', 'Beaucoup de motricité quand la piste colle, en début de soirée.', S(-0.2, 0, 0, 0.7), 1, 1, 0),
      o('tout', 'Pour toute la soirée', 'Un réglage qui suit la piste du premier au dernier départ.', S(0.1, 0.1, 0.1, 0.1), 1, 1, 0),
      o('sec', 'Pour la terre sèche', 'Doux et accroché quand la piste devient lisse.', S(0, 0.2, 0.7, -0.4), 1, 1, 0, { w: 0.95 })
    ] }
  };
  const marque = {
    a: { t: 'Ta voiture', l: 'Voiture', L: [
      o('avant', 'Coupé Bélisaire', 'Gros moteur à l\'avant : la plus rapide en ligne droite, moins vive dans les épingles.', S(1, 0, -0.5, 0.1), 1.3, 1.2, 4),
      o('central', 'Berlinette Sirocca', 'Moteur au centre : la reine des virages, moins de vitesse de pointe.', S(-0.6, 0.6, 0.5, 0), 1.2, 1.25, 4),
      o('arriere', 'Coupé Arzel', 'Moteur à l\'arrière : elle bondit en sortie de virage et ne casse presque jamais.', S(-0.2, -0.4, 0, 1), 0.4, 1.1, 7),
      o('serie', 'Berline Tilbury', 'Une voiture de tous les jours, préparée pour la course. Pas chère, et meilleure chaque hiver.', S(-0.4, 0, 0, -0.4), 0.9, 0.55, 6, { g: 0.11, gx: 4 })
    ] },
    b: { t: 'Le soutien de l\'usine', l: 'Soutien', L: [
      o('client', 'Voiture client', 'Tu achètes la voiture et tu te débrouilles.', S(0, 0, 0, 0), 1, 0.8, 0),
      o('technique', 'Aide technique', 'Un ingénieur de la marque vient à chaque course.', S(0.1, 0.2, 0.2, 0.1), 1, 1.15, 0),
      o('usine', 'Soutien officiel', 'Le matériel de l\'équipe d\'usine. La marque ne le donne qu\'aux écuries connues des fans.', S(0.3, 0.3, 0.3, 0.2), 0.8, 1.5, 0, { fan: 40 })
    ] }
  };
  const turbo = {
    a: { t: 'Ton moteur', l: 'Moteur', L: [
      o('furie', 'Furie', 'Un moteur qui hurle : la meilleure pointe, une révision toutes les trois courses.', S(0.9, 0, 0, 0.2), 2.2, 1.35, 3),
      o('enclume', 'Enclume', 'Lourd et solide. Il encaisse les chocs et la chaleur.', S(0.1, 0, 0, -0.3), 0.3, 1, 8),
      o('detente', 'Détente', 'Il répond dès qu\'on touche l\'accélérateur.', S(-0.4, 0, 0, 1), 1, 1.15, 5),
      o('rustine', 'Rustine', 'Un moteur d\'occasion, moitié prix, que l\'atelier améliore chaque hiver.', S(-0.4, 0, 0, -0.4), 1.4, 0.5, 4, { g: 0.11, gx: 4 })
    ] },
    b: { t: 'La pression du turbo', l: 'Turbo', L: [
      o('basse', 'Pression basse', 'Moins de force, mais le moteur vit deux fois plus longtemps.', S(-0.4, 0.1, 0.1, -0.2), 0.5, 0.85, 0),
      o('normale', 'Pression normale', 'Le réglage du constructeur.', S(0.1, 0, 0, 0.1), 1, 1, 0),
      o('haute', 'Pression haute', 'Beaucoup plus de force. Le moteur casse deux fois plus.', S(0.5, 0, 0, 0.7), 2, 1.15, 0)
    ] }
  };
  const brico = {
    a: { t: 'Ta trouvaille', l: 'Moteur', L: [
      o('camionnette', 'Moteur de camionnette', 'Trouvé à la casse. Lent, mais on peut taper dessus.', S(-0.4, 0, 0, 0.2), 0.4, 0.8, 8),
      o('motoculteur', 'Moteur du voisin', 'Il était dans son jardin. Il tourne très vite, tant qu\'il tourne.', S(0.9, 0, 0, 0), 2.4, 1, 2),
      o('atelier', 'Bricolage de l\'atelier', 'Trois moteurs en un. Personne ne sait pourquoi il marche.', S(0, 0, 0, 0.8), 1.4, 1, 4)
    ] },
    b: { t: 'Le reste de la machine', l: 'Machine', L: [
      o('legere', 'Allégée', 'Tout ce qui ne sert pas a été dévissé.', S(0.3, 0, 0.4, 0), 1.2, 1, 0),
      o('origine', 'D\'origine', 'Comme sortie du garage.', S(0, 0.1, 0.1, 0), 1, 0.9, 0),
      o('renforcee', 'Renforcée', 'Des soudures partout : lourde et solide.', S(-0.3, 0.2, 0, 0), 0.5, 1.1, 0)
    ] }
  };
  return {
    kart, freg: monotype, fesp: monotype, legends: monotype, gp: hybride, hyper: hybride, endu: hybride, fe: electrique, indy,
    stock: ovale, truck: ovale, late: ovale, retro: ovale, mod: terre, sprint: terre, midget: terre, smod: terre,
    gt: marque, tour: marque, heavy: turbo, rx: turbo, drift: turbo, derby: brico, mower: brico, monster: brico
  };
})();

const Motoriste = (() => {
  const K = MOTEUR_K, AX = ['v', 'hs', 'ls', 'tr'];
  const setOf = (cat) => MOTEUR_SETS[cat] || MOTEUR_SETS.stock;
  const find = (cat, slot, id) => setOf(cat)[slot].L.find((x) => x.id === id) || null;
  const DEF = (cat) => ({ id: setOf(cat).a.L[1].id, ch: setOf(cat).b.L[1].id });          // sans choix : le plus sûr des deux listes
  const on = (c) => !!(c && c.boss && c.boss.eng);
  const eng = (c) => find(c.cat, 'a', c.boss.eng.id) || setOf(c.cat).a.L[1], cha = (c) => find(c.cat, 'b', c.boss.eng.ch) || setOf(c.cat).b.L[1];
  const make = (cat, o) => { const d = DEF(cat), q = o || {}, a = find(cat, 'a', q.id) ? q.id : d.id, b = find(cat, 'b', q.ch) && !find(cat, 'b', q.ch).fan ? q.ch : d.ch; return { id: a, ch: b, y: q.two ? 2 : 1, s: 0, two: !!q.two, fid: 0, u: 0, wk: false }; };
  /* une écurie neuve, ou engagée dans une autre catégorie : le contrat commence cette saison ; il se change jusqu'à la première séance */
  function start(c, o) { c.boss.eng = make(c.cat, o); c.boss.eng.s = c.season; return c.boss.eng; }
  /* crans gagnés avec le temps, ou perdus par un moteur en retard de révision */
  const loyal = (c) => { const e = c.boss.eng, x = eng(c); return (x.g || K.loyal) * Math.min(x.gx || K.loyalMax, e.fid) + (e.wk ? K.works : 0); };
  const late = (c) => { const e = c.boss.eng, r = eng(c).r; return clamp((e.u - r) / r, 0, 1.5); };
  function stepsOf(cat, id, ch, more, lost) {
    const a = find(cat, 'a', id) || setOf(cat).a.L[1], b = find(cat, 'b', ch) || setOf(cat).b.L[1], o = {};
    for (const k of AX) o[k] = a.s[k] + b.s[k] + (more || 0) - (k === 'v' || k === 'tr' ? lost || 0 : 0); return o;
  }
  const steps = (c) => stepsOf(c.cat, c.boss.eng.id, c.boss.eng.ch, loyal(c), K.loss * late(c));
  const fragile = (c) => K.frag * eng(c).k * cha(c).k * (c.boss.eng.wk ? 0.8 : 1) * (1 + K.over * late(c));
  /* sur la voiture, après la discipline (Concept.apply) : les deux voitures de l'écurie ont le même moteur */
  function apply(car, c, disc) { mount(car, disc, steps(c), cha(c), fragile(c)); }
  function mount(car, disc, s, b, frag) {
    const P = car.P, z = Concept.on(disc) ? Concept.stdSteps(disc) : { v: 0, hs: 0, ls: 0, tr: 0 }, t = {}; for (const k of AX) t[k] = z[k] + s[k];
    Concept.applySteps(P, t, disc); P.fragile = (P.fragile || 1) * frag; if (b.w) P.wear *= b.w; if (b.fu) P.fuelK = (P.fuelK || 1) * b.fu;
  }
  /* essai avant de signer (création de l'écurie) : la voiture telle qu'elle sera */
  function tryOn(car, cat, id, ch, disc) { mount(car, disc, stepsOf(cat, id, ch), find(cat, 'b', ch) || setOf(cat).b.L[1], 1); }

  /* ---------- argent ---------- */
  const priceK = (c) => eng(c).p * (c.boss.eng.two ? K.two : 1) * (c.boss.eng.wk ? K.worksP : 1);
  const partsK = (c) => (on(c) ? K.part * priceK(c) + 0.35 * (cha(c).p - 1) : 1);          // poste « pièces » d'une course (Patron.costs)
  const revPrice = (c) => Math.round(Patron.W(c) * K.rev * priceK(c) / 10) * 10;
  const revAvg = (c) => (on(c) ? Math.round(revPrice(c) / eng(c).r / 10) * 10 : 0);          // révision, ramenée à une course (budget)
  const due = (c) => on(c) && c.boss.eng.u >= eng(c).r;
  function service(c) {
    if (!on(c) || c.boss.eng.u <= 0) return false; const p = revPrice(c); if (c.money < p) return false;
    c.money -= p; Inter.book(c, 'costs', p); c.boss.eng.u = 0; return true;
  }
  const afterRace = (c, u) => { if (on(c)) c.boss.eng.u = Math.round((c.boss.eng.u + u) * 100) / 100; };

  /* ---------- choisir : avant la première séance de la saison ; le motoriste seulement quand son contrat est fini ---------- */
  const canB = (c) => Patron.canHire(c), canA = (c) => canB(c) && (!on(c) || c.boss.eng.s === c.season || c.boss.eng.y <= 0);
  const okFan = (c, x) => !x.fan || Career2.fanRating(c) >= x.fan;
  function pick(c, slot, id) {
    const x = find(c.cat, slot, id); if (!x || !(slot === 'a' ? canA(c) : canB(c)) || !okFan(c, x)) return false;
    if (!on(c)) start(c, slot === 'a' ? { id } : { ch: id });
    const e = c.boss.eng; if (slot === 'b') { e.ch = id; return true; }
    if (e.id !== id) { e.was = e.was || { id: e.id, fid: e.fid, wk: e.wk }; const back = e.was.id === id; e.id = id; e.fid = back ? e.was.fid : 0; e.wk = back && e.was.wk; e.u = 0; }          // changer d'avis avant la première course ne coûte pas la fidélité
    e.s = c.season; e.y = e.two ? 2 : 1; return true;
  }
  function setTwo(c, v) { if (!on(c) || !canA(c)) return false; const e = c.boss.eng; e.two = !!v; e.y = v ? 2 : 1; e.s = c.season; return true; }
  /* nouvelle saison : moteurs neufs, contrat reconduit s'il est fini (il reste modifiable avant la première séance), moteur d'usine mérité */
  function season(c, rank) {
    if (!on(c)) return null; const e = c.boss.eng; delete e.was; e.u = 0; e.fid = Math.min(20, e.fid + 1); e.y = Math.max(0, e.y - 1);
    if (e.y <= 0) { e.two = false; e.y = 1; e.s = c.season; }
    if (!e.wk && e.fid >= 2 && rank >= 1 && rank <= 3) { e.wk = true; return 'works'; }
    if (e.wk && rank > 8) { e.wk = false; return 'lost'; }
    return null;
  }

  /* ---------- textes ---------- */
  const name = (c) => (on(c) ? T(eng(c).n) : '');
  /* points forts et faibles d'un jeu de crans : [axe, +1 | -1] */
  const marks = (s) => AX.filter((k) => s[k] >= 0.4 || s[k] <= -0.4).map((k) => [k, s[k] > 0 ? 1 : -1]).sort((a, b) => b[1] - a[1]);
  const chipsOf = (s, disc) => { const M = marks(s); return '<span class="cpt">' + (M.length ? M.map(([k, g]) => '<b class="' + (g > 0 ? 'cptp">+ ' : 'cptm">− ') + escH(Concept.axName(k, disc)) + '</b>').join(' ') : '<b>' + escH(T('Équilibrée')) + '</b>') + '</span>'; };
  const chips = (c, disc) => chipsOf(steps(c), disc);
  function text(c) { return T('moteur {a}, {l} : {b}', { a: T(eng(c).n), l: T(setOf(c.cat).b.l).toLowerCase(), b: T(cha(c).n) }); }
  /* les quatre jauges d'un choix de moteur, de 0 à 1 */
  const gauges = (x) => ({ v: clamp(0.5 + x.s.v * 0.42, 0.08, 1), tr: clamp(0.5 + x.s.tr * 0.42, 0.08, 1), sol: clamp(0.95 - x.k * 0.32, 0.1, 1), prix: clamp((x.p - 0.3) / 1.1, 0.1, 1) });

  /* ---------- sauvegarde ---------- */
  const I = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.round(clamp(v, a, b)) : d);
  /* cat inconnue ici : les identifiants sont vérifiés dans toutes les listes, puis relus avec la catégorie (eng, cha) */
  function san(x) {
    if (!x || typeof x !== 'object') return null; const id = (s) => (typeof s === 'string' && /^[a-z]{2,14}$/.test(s) ? s : ''); if (!id(x.id)) return null;
    return { id: id(x.id), ch: id(x.ch), y: I(x.y, 0, 2, 1), s: I(x.s, 0, 999, 0), two: x.two === true, fid: I(x.fid, 0, 20, 0), u: typeof x.u === 'number' && isFinite(x.u) ? clamp(x.u, 0, 99) : 0, wk: x.wk === true };
  }
  return { setOf, find, DEF, on, eng, cha, start, steps, stepsOf, loyal, late, fragile, apply, tryOn, priceK, partsK, revPrice, revAvg, due, service, afterRace, canA, canB, okFan, pick, setTwo, season, name, text, chips, chipsOf, marks, gauges, san };
})();

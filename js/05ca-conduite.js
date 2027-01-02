'use strict';
/* =====================================================================
   05ca. FICHE DE CONDUITE DE CHAQUE CATÉGORIE (grande refonte 1.1, docs/CONDUITE.md)
   Avant, les 25 catégories partageaient les mêmes pneus, le même temps de réponse et le même poids au volant : seuls les chiffres de
   vitesse changeaient. Ici, ce qui fait reconnaître une voiture les yeux fermés :
     ap     angle (degrés) où le pneu donne tout : petit = précis et sec, grand = elle glisse longtemps avant de lâcher
     drop   part d'adhérence perdue une fois le pneu lâché (× Phys.casse)
     tau    temps de réponse au volant (s)
     lt     poids qui bascule : ce que freiner ajoute et que l'accélération retire à la rotation ; ltT : le temps qu'il met (s)
     kerb   adhérence perdue sur un vibreur (suspension dure = la roue saute)
     pwr    part de l'adhérence arrière que la puissance mange en sortie de virage lent (conduite Réaliste ; l'antipatinage en retire plus de la moitié)
     mots, phrase, notes : ce que le joueur lit (page de chaque catégorie)
   La vitesse, les freins et l'adhérence sont dans REAL (05m-reel.js), l'aspiration dans DISCIPLINES (k.draft), l'usure dans k.wear.
   Lu par stepCar (05-car.js), donc par le joueur et par tous les adversaires.
   ===================================================================== */
const CONDUITE = {
  kart: { ap: 4.5, drop: 0.13, tau: 0.05, lt: 0.05, ltT: 0.06, kerb: 0.07, mots: ['très vif', 'direct', 'sans suspension'], phrase: 'Il répond au quart de seconde et sent chaque bosse. Garde de la vitesse, il repart doucement.' },
  freg: { ap: 4.2, drop: 0.13, pwr: 0.03, tau: 0.08, lt: 0.06, ltT: 0.09, kerb: 0.05, mots: ['légère', 'précise', 'peu de puissance'], phrase: 'Une petite monoplace d\'école : elle se place au centimètre, et chaque freinage raté se voit.' },
  fesp: { ap: 3.7, drop: 0.15, pwr: 0.1, tau: 0.075, lt: 0.05, ltT: 0.08, kerb: 0.05, mots: ['rapide', 'collée en courbe', 'nerveuse en sortie'], phrase: 'Presque une Grand Prix : beaucoup d\'appui dans les grandes courbes, peu de marge dans les épingles.' },
  gp: { ap: 3.3, drop: 0.17, pwr: 0.14, tau: 0.065, lt: 0.05, ltT: 0.07, kerb: 0.05, mots: ['collée à haute vitesse', 'glissante à basse vitesse', 'freins énormes'], phrase: 'Plus tu vas vite, plus elle colle. Dans les virages lents, l\'appui s\'en va : doucement sur les gaz.' },
  indy: { ap: 3.4, drop: 0.16, pwr: 0.11, tau: 0.08, lt: 0.05, ltT: 0.08, kerb: 0.05, mots: ['la plus rapide', 'forte aspiration', 'peu de marge'], phrase: 'Plus de 360 km/h en peloton. Elle se conduit du bout des doigts.' },
  fe: { ap: 4.6, drop: 0.12, pwr: 0.14, tau: 0.09, lt: 0.06, ltT: 0.09, kerb: 0.05, mots: ['départs canon', 'peu d\'appui', 'pneus durs'], phrase: 'Toute la force arrive d\'un coup, sur des pneus qui glissent un peu. Il faut doser.' },
  hyper: { ap: 3.6, drop: 0.15, pwr: 0.07, tau: 0.095, lt: 0.06, ltT: 0.1, kerb: 0.05, mots: ['très rapide', 'collée en courbe', 'grands freinages'], phrase: 'Une monoplace habillée : stable et rapide en courbe, plus lourde à faire tourner au pas.' },
  proto: { ap: 3.7, drop: 0.15, pwr: 0.09, tau: 0.085, lt: 0.06, ltT: 0.09, kerb: 0.05, mots: ['agile', 'collée en courbe', 'légère'], phrase: 'Plus vive que l\'hypercar, un peu moins rapide en ligne droite.' },
  gt: { ap: 5, drop: 0.12, pwr: 0.07, tau: 0.115, lt: 0.08, ltT: 0.13, kerb: 0.04, mots: ['équilibrée', 'freine tard', 'pardonne'], phrase: 'La plus facile à comprendre : elle prévient, elle glisse un peu, elle se rattrape.' },
  tour: { ap: 5.6, drop: 0.1, tau: 0.115, lt: 0.15, ltT: 0.14, kerb: 0.03, mots: ['tirée par l\'avant', 'tourne au lever de pied', 'monte aux vibreurs'], phrase: 'Plein gaz, elle élargit. Lève le pied et elle plonge à la corde. Elle avale les vibreurs.' },
  stock: { ap: 6, drop: 0.11, pwr: 0.14, tau: 0.15, lt: 0.12, ltT: 0.18, kerb: 0.04, mots: ['lourde', 'puissante', 'forte aspiration'], phrase: 'Une tonne et demie et 670 chevaux. Freine tôt, laisse-la s\'asseoir, puis relance.' },
  truck: { ap: 6.5, drop: 0.1, pwr: 0.12, tau: 0.17, lt: 0.14, ltT: 0.22, kerb: 0.04, mots: ['haut perché', 'aspiration énorme', 'lent à tourner'], phrase: 'Un pick-up de course : il penche, il prend son temps, et il se colle dans le sillage des autres.' },
  retro: { ap: 8.2, drop: 0.07, tau: 0.2, lt: 0.17, ltT: 0.27, kerb: 0.03, mots: ['glisse', 'freins faibles', 'bascule beaucoup'], phrase: 'Elle flotte, elle glisse, elle freine mal. On la conduit avec de l\'avance.' },
  late: { ap: 5.8, drop: 0.1, pwr: 0.11, tau: 0.125, lt: 0.1, ltT: 0.14, kerb: 0.04, mots: ['vive', 'faite pour tourner', 'bonne relance'], phrase: 'Plus légère que la stock-car, elle tourne fort sur les petits ovales.' },
  legends: { ap: 7.6, drop: 0.08, pwr: 0.05, tau: 0.1, lt: 0.14, ltT: 0.13, kerb: 0.05, mots: ['courte', 'glissante', 'très joueuse'], phrase: 'Petite, courte et haute : elle bouge tout le temps, et c\'est ça qui est drôle.' },
  smod: { ap: 4.6, drop: 0.14, pwr: 0.16, tau: 0.1, lt: 0.07, ltT: 0.1, kerb: 0.05, mots: ['brutale', 'grand aileron', 'plus vive à gauche'], phrase: 'Un moteur énorme sur un côté et un aileron géant : elle arrache tout sur un petit ovale.' },
  dirt: { ap: 9.5, drop: 0.05, tau: 0.135, lt: 0.13, ltT: 0.16, kerb: 0.02, mots: ['en travers', 'puissante', 'large'], phrase: 'On tourne à droite pour aller à gauche. Les gaz règlent l\'angle.' },
  sprint: { ap: 9, drop: 0.06, tau: 0.1, lt: 0.12, ltT: 0.11, kerb: 0.02, mots: ['folle', 'en travers', 'trop de puissance'], phrase: 'Neuf cents chevaux pour 650 kilos, de travers du départ à l\'arrivée.' },
  midget: { ap: 9, drop: 0.06, tau: 0.08, lt: 0.12, ltT: 0.1, kerb: 0.02, mots: ['minuscule', 'en travers', 'saute partout'], phrase: 'Courte et légère : elle change d\'angle en un clin d\'œil.' },
  rx: { ap: 7.5, drop: 0.07, tau: 0.1, lt: 0.14, ltT: 0.15, kerb: 0.02, mots: ['départ canon', 'quatre roues motrices', 'deux sols'], phrase: 'Elle accroche sur le goudron, elle glisse sur la terre, et elle repart toujours très fort.' },
  drift: { ap: 9, drop: 0.05, tau: 0.1, lt: 0.14, ltT: 0.13, kerb: 0.03, mots: ['faite pour glisser', 'braque énormément', 'puissante'], phrase: 'On la lance, on tient l\'angle aux gaz, et on la remet droite en relâchant le volant.' },
  derby: { ap: 9, drop: 0.06, tau: 0.21, lt: 0.2, ltT: 0.3, kerb: 0.02, mots: ['molle', 'lourde', 'increvable'], phrase: 'Une vieille berline molle comme un bateau. Sers-toi de l\'arrière pour taper.' },
  mower: { ap: 8.5, drop: 0.05, tau: 0.11, lt: 0.05, ltT: 0.12, kerb: 0.03, mots: ['lente', 'bondissante', 'rigolote'], phrase: 'Quatre-vingts à l\'heure sur une tondeuse, c\'est très rapide. Penche-toi.' },
  monster: { ap: 9.5, drop: 0.05, tau: 0.25, lt: 0.22, ltT: 0.35, kerb: 0, mots: ['géant', 'très haut', 'rebondit'], phrase: 'Cinq tonnes sur des roues de 1,70 m. Il roule sur tout, mais il tourne quand il veut.' },
  heavy: { ap: 6.8, drop: 0.09, pwr: 0.06, tau: 0.23, lt: 0.17, ltT: 0.3, kerb: 0.02, mots: ['cinq tonnes', 'très lent à tourner', 'couple énorme'], phrase: 'Il faut tout prévoir : le freinage, le braquage, la relance. Une fois lancé, rien ne l\'arrête.' }
};
const Conduite = (() => {
  const R = Math.PI / 180, FUN = { ap: 2.6, drop: 0, tau: 0.11, lt: 0, ltT: 0.1, kerb: 0 };          // Kart fun : sa conduite à lui, inchangée
  /* pose la fiche sur les caractéristiques de la voiture (à la fin d'applyDiscipline). Voiture d'époque : plus elle glissait (loose), plus l'angle est grand */
  function apply(P, d) {
    const c = Real.on() ? CONDUITE[d.id] || CONDUITE.stock : FUN, L = P.loose ? 1 + 0.25 * (P.loose - 0.6) : 1, free = c !== FUN;
    P.ap = c.ap * L * (free ? Phys.marge : 1); P.apT = Math.tan(P.ap * R); P.drop = c.drop * (free ? Phys.casse : 1) / L; P.tau = c.tau * (P.loose ? 1 + 0.1 * P.loose : 1);
    if (Phys.real && !P.loose && free) P.pwr = c.pwr || 0;
    P.lt = c.lt; P.ltT = c.ltT; P.kerb = c.kerb; P.yaw = clamp(Math.sqrt(CFG.phys.yawTau / P.tau), 0.65, 1.3);          // yaw : vitesse à laquelle les pneus changent la rotation
  }
  /* notes de 1 à 5 pour les pages de catégorie */
  const note = (x, a, b) => clamp(Math.round(1 + 4 * (x - a) / (b - a)), 1, 5);
  function fiche(id) {
    const c = CONDUITE[id], r = REAL[id], d = DISC[id]; if (!c || !r || !d) return null;
    return { mots: c.mots, phrase: c.phrase, notes: { vivacite: note(c.tau, 0.22, 0.06), glisse: note(c.ap, 3.3, 9), poids: note(Math.log(r.m), Math.log(180), Math.log(5000)), freins: note(r.brk[0] * r.brk[0] / r.brk[1], 180, 480), aspiration: note(d.k.draft, 0.2, 1.2) } };
  }
  return { apply, fiche };
})();
Object.assign(I18N.en, {
  'Tu tiens bien la voiture. Envie d\'essayer la boîte manuelle ? Réglages, Pilotage.': 'You handle the car well. Want to try the manual gearbox? Settings, Driving.',
  'très vif': 'very lively', 'direct': 'direct', 'sans suspension': 'no suspension', 'Il répond au quart de seconde et sent chaque bosse. Garde de la vitesse, il repart doucement.': 'It answers in a split second and feels every bump. Keep your speed up: it picks up slowly.',
  'légère': 'light', 'précise': 'precise', 'peu de puissance': 'low power', 'Une petite monoplace d\'école : elle se place au centimètre, et chaque freinage raté se voit.': 'A small school single-seater: you place it to the inch, and every missed braking point shows.',
  'rapide': 'fast', 'collée en courbe': 'glued in fast corners', 'nerveuse en sortie': 'twitchy on exit', 'Presque une Grand Prix : beaucoup d\'appui dans les grandes courbes, peu de marge dans les épingles.': 'Almost a Grand Prix car: lots of downforce in fast corners, little margin in hairpins.',
  'collée à haute vitesse': 'glued at high speed', 'glissante à basse vitesse': 'slippery at low speed', 'freins énormes': 'huge brakes', 'Plus tu vas vite, plus elle colle. Dans les virages lents, l\'appui s\'en va : doucement sur les gaz.': 'The faster you go, the more it sticks. In slow corners the downforce is gone: easy on the throttle.',
  'la plus rapide': 'the fastest', 'forte aspiration': 'strong slipstream', 'peu de marge': 'little margin', 'Plus de 360 km/h en peloton. Elle se conduit du bout des doigts.': 'Over 360 km/h in a pack. Drive it with your fingertips.',
  'départs canon': 'rocket starts', 'peu d\'appui': 'little downforce', 'pneus durs': 'hard tyres', 'Toute la force arrive d\'un coup, sur des pneus qui glissent un peu. Il faut doser.': 'All the force comes at once, on tyres that slide a little. Be gentle.',
  'très rapide': 'very fast', 'grands freinages': 'big braking zones', 'Une monoplace habillée : stable et rapide en courbe, plus lourde à faire tourner au pas.': 'A single-seater with bodywork: stable and fast in corners, heavier to turn at low speed.',
  'agile': 'agile', 'Plus vive que l\'hypercar, un peu moins rapide en ligne droite.': 'Livelier than the hypercar, a little slower in a straight line.',
  'équilibrée': 'balanced', 'freine tard': 'brakes late', 'pardonne': 'forgiving', 'La plus facile à comprendre : elle prévient, elle glisse un peu, elle se rattrape.': 'The easiest to understand: it warns you, slides a little, and can be caught.',
  'tirée par l\'avant': 'front-wheel drive', 'tourne au lever de pied': 'turns when you lift', 'monte aux vibreurs': 'loves kerbs', 'Plein gaz, elle élargit. Lève le pied et elle plonge à la corde. Elle avale les vibreurs.': 'Flat out it runs wide. Lift and it dives to the apex. It eats kerbs.',
  'lourde': 'heavy', 'puissante': 'powerful', 'Une tonne et demie et 670 chevaux. Freine tôt, laisse-la s\'asseoir, puis relance.': 'One and a half tonnes and 670 horsepower. Brake early, let it settle, then go.',
  'haut perché': 'sits high', 'aspiration énorme': 'huge slipstream', 'lent à tourner': 'slow to turn', 'Un pick-up de course : il penche, il prend son temps, et il se colle dans le sillage des autres.': 'A racing pickup: it leans, takes its time, and sticks in the wake of others.',
  'glisse': 'slides', 'freins faibles': 'weak brakes', 'bascule beaucoup': 'rolls a lot', 'Elle flotte, elle glisse, elle freine mal. On la conduit avec de l\'avance.': 'It floats, slides and brakes badly. Drive it well ahead of time.',
  'vive': 'lively', 'faite pour tourner': 'made to turn', 'bonne relance': 'good drive off corners', 'Plus légère que la stock-car, elle tourne fort sur les petits ovales.': 'Lighter than the stock car, it corners hard on short ovals.',
  'courte': 'short', 'glissante': 'slippery', 'très joueuse': 'very playful', 'Petite, courte et haute : elle bouge tout le temps, et c\'est ça qui est drôle.': 'Small, short and tall: it never stops moving, and that is the fun of it.',
  'brutale': 'brutal', 'grand aileron': 'big wing', 'plus vive à gauche': 'quicker to the left', 'Un moteur énorme sur un côté et un aileron géant : elle arrache tout sur un petit ovale.': 'A huge engine on one side and a giant wing: it rips up short ovals.',
  'en travers': 'sideways', 'large': 'wide', 'On tourne à droite pour aller à gauche. Les gaz règlent l\'angle.': 'Turn right to go left. The throttle sets the angle.',
  'folle': 'crazy', 'trop de puissance': 'too much power', 'Neuf cents chevaux pour 650 kilos, de travers du départ à l\'arrivée.': 'Nine hundred horsepower for 650 kilos, sideways from start to finish.',
  'minuscule': 'tiny', 'saute partout': 'bounces everywhere', 'Courte et légère : elle change d\'angle en un clin d\'œil.': 'Short and light: it changes angle in the blink of an eye.',
  'départ canon': 'rocket start', 'quatre roues motrices': 'four-wheel drive', 'deux sols': 'two surfaces', 'Elle accroche sur le goudron, elle glisse sur la terre, et elle repart toujours très fort.': 'It grips on tarmac, slides on dirt, and always launches hard.',
  'faite pour glisser': 'made to slide', 'braque énormément': 'huge steering lock', 'On la lance, on tient l\'angle aux gaz, et on la remet droite en relâchant le volant.': 'Throw it in, hold the angle with the throttle, and let go of the wheel to straighten it.',
  'molle': 'soft', 'increvable': 'indestructible', 'Une vieille berline molle comme un bateau. Sers-toi de l\'arrière pour taper.': 'An old saloon, soft as a boat. Hit with the rear end.',
  'lente': 'slow', 'bondissante': 'bouncy', 'rigolote': 'silly fun', 'Quatre-vingts à l\'heure sur une tondeuse, c\'est très rapide. Penche-toi.': 'Eighty km/h on a lawnmower is very fast. Lean in.',
  'géant': 'giant', 'très haut': 'very tall', 'rebondit': 'bounces', 'Cinq tonnes sur des roues de 1,70 m. Il roule sur tout, mais il tourne quand il veut.': 'Five tonnes on 1.70 m wheels. It drives over anything, but turns when it feels like it.',
  'cinq tonnes': 'five tonnes', 'très lent à tourner': 'very slow to turn', 'couple énorme': 'huge torque', 'Il faut tout prévoir : le freinage, le braquage, la relance. Une fois lancé, rien ne l\'arrête.': 'Plan everything ahead: braking, steering, acceleration. Once it is rolling, nothing stops it.'
});

'use strict';
/* =====================================================================
   15zzc. PASSERELLES DE L'HISTOIRE (plan 2027, lot 12 ; 02-histoire §7.1 et §8.3)
   - Passerelle de la monoplace d'ovale : à la fin des Late models (A2), sur la voie Ovale, si la tendance de
     l'embranchement penche vers la vitesse (Hist.tend : v > o), Rocher Racing propose une saison de monoplace
     d'ovale (étape 'bi', catégorie indy : ovales et routiers). L'accepter fait passer sur la voie Vitesse sans
     repartir de zéro (réputation, licence et relations gardées) : après 'bi', la Formule électrique (B2a).
   - Coupes d'intersaison des Anciennes : Armand Delcourt, collectionneur, invite à une course unique en Rétro
     entre deux saisons (deux éditions par voie, chacune proposée une fois). Facultatives : les refuser ne change
     rien ; les courir rapporte un peu de réputation. La saison suivante reprend ensuite normalement.
   Les offres passent par Hist.offers et Hist.renew (appelés par G.showSeason de 15zq), comme Arbelot (15zza).
   ===================================================================== */

/* ---------- personnages ---------- */
Object.assign(HIST_WHO, {
  hugo: { n: 'Hugo Valette', r: HT('Pilote de monoplace d\'ovale', 'Oval single-seater driver'), f: { skin: '#d9a77f', hair: '#3a2416', hs: 'short', top: '#9a1f2b', acc: '' } },
  armand: { n: 'Armand Delcourt', r: HT('Collectionneur de voitures anciennes', 'Vintage car collector'), f: { skin: '#e8c2a0', hair: '#efefef', hs: 'swept', top: '#6b3a1f', acc: 'mous', age: 1 } }
});
Object.assign(HIST_REL, { hugo: [-3, 3], armand: [-3, 3] });

/* ---------- le hangar d'Armand (décor des scènes des coupes) ---------- */
Object.assign(HIST_AT, { hangar: ['#2a2118', '#b58a52'] });
Object.assign(HIST_DECOR2, {
  hangar: '<path d="M100 900V420Q800 40 1500 420V900z"/><path d="M200 900V470Q800 150 1400 470" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="14"/><path d="M300 760q40-70 140-70h260q60 0 110 50h90q50 0 60 40v40H300z"/><circle cx="420" cy="805" r="42"/><circle cx="790" cy="805" r="42"/><path d="M1000 780q30-60 120-60h200q50 0 90 40h60q40 0 46 30v30h-516z" opacity=".8"/><circle cx="1100" cy="815" r="34" opacity=".8"/><circle cx="1400" cy="815" r="34" opacity=".8"/><path d="M800 140v120" stroke="rgba(0,0,0,.45)" stroke-width="6"/><circle cx="800" cy="285" r="30" fill="rgba(255,226,160,.35)"/>'
});
Object.assign(HIST_PLACES, { hangar: HT('Le hangar d\'Armand', 'Armand\'s hangar') });

/* ---------- manches ---------- */
Object.assign(HIST_VEN, {
  i_road: { track: 'road', at: 'paddock', name: HT('Circuit des Collines', 'Hills Circuit'), sky: 'day', weather: { rainP: 0.2, windMax: 4, temp: 22 }, note: HT('Premier routier · à gauche, à droite, et de vrais freinages', 'First road course · left, right, and real braking') },
  i_giant: { track: 'giant', at: 'speedway', name: HT('Super-ovale géant', 'Giant superspeedway'), sky: 'day', weather: { rainP: 0.1, windMax: 6, temp: 27 }, note: HT('À fond tout le tour · la vitesse se garde, elle ne se gagne pas', 'Flat out all the way round · speed is kept, not gained') },
  f_indy: { track: 'giant', at: 'speedway', fin: 1, name: HT('Finale des Monoplaces d\'ovale', 'Oval single-seater final'), sky: 'golden', weather: { rainP: 0.05, windMax: 5, temp: 25 }, note: HT('Finale · départ lancé · points ×1,5', 'Final · rolling start · points ×1.5') },
  r_short: { track: 'short', at: 'hangar', name: HT('Pré-Fleuri, en hiver', 'Pré-Fleuri, in winter'), sky: 'grey', weather: { rainP: 0.1, windMax: 3, temp: 6 }, note: HT('Course unique · pneus étroits, freins qui chauffent', 'One race only · narrow tyres, brakes that fade') },
  r_eight: { track: 'eight', at: 'hangar', name: HT('Le Huit, de nuit', 'The Figure Eight, at night'), sky: 'night', tone: 'night', weather: { rainP: 0.1, windMax: 2, temp: 9 }, note: HT('Course unique · le croisement, à chaque tour', 'One race only · the crossing, every lap') }
});

/* ---------- radio de la monoplace d'ovale (Sam) ---------- */
const HIST_RADIO_IN = {
  go: [HT('Départ lancé. Reste dans la roue de celui de devant jusqu\'au drapeau vert.', 'Rolling start. Stay on the gearbox of the car ahead until the green flag.'), HT('Pas d\'aileron mobile ici. L\'aspiration, c\'est tout ce que tu as.', 'No moving wing here. The draft is all you\'ve got.'), HT('Pneus froids au premier tour. Ne monte pas vers le mur avant qu\'ils chauffent.', 'Cold tyres on lap one. Don\'t drift up to the wall until they\'re warm.')],
  lastLap: [HT('Dernier tour. Reste derrière jusqu\'à la dernière ligne droite, puis sors.', 'Last lap. Stay behind until the final straight, then pull out.'), HT('Dernier tour. Personne derrière toi ne lèvera le pied. Toi non plus.', 'Last lap. Nobody behind you will lift. Neither will you.')]
};

/* ---------- saisons : la monoplace d'ovale (voie Vitesse) et les deux coupes des Anciennes (hors voie) ---------- */
Object.assign(HIST_SEASONS, {
  bi: { path: 'V', t: HT('Monoplaces d\'ovale', 'Oval single-seaters'), age: 17, cat: 'indy', field: 18, skill: 57, sec: 360, qualy: 1, money: 4500, lv: 2, radio: HIST_RADIO_IN, achIn: 'h_bridge',
    cal: ['o_inter', 'o_tri', 'i_road', 'o_interc', 'i_giant', 'v_roads', 'o_super', 'v_corniche', 'o_tri', 'f_indy'],
    rival: { w: 'hugo', rk: 'hugo', sk: 0.92, aggr: 0.55, trait: 'cal' }, rels: ['ines', 'hugo', 'team'],
    bonus: [{ f: 'tip_tow', accel: 0.005, tag: HT('aspiration jusqu\'au freinage : +0,5 % d\'accélération', 'drafting to the braking point: +0.5% acceleration') }],
    spon: [{ f: 'sp_glace', pay: 200, n: HT('Glacier du Port', 'Harbour Ice Cream') }],
    goals: [[[['rank', 6]]], [[['pods', 1], ['rank', 4]]], [[['wins', 1], ['rank', 3]]]], next: 'b2a' },
  rt1: { t: HT('Coupe d\'hiver des Anciennes', 'Vintage Winter Cup'), cat: 'retro', field: 14, skill: 60, sec: 330, qualy: 0, money: 600, lv: 1, cup: 1, ach: 'h_chrome',
    cal: ['r_short'], rival: { w: 'armand', rk: 'armand', sk: 0.86, aggr: 0.4, trait: 'cal' }, rels: ['armand', 'teo', 'sam'], goals: null, next: '' },
  rt2: { t: HT('Grande Coupe des Anciennes', 'Grand Vintage Cup'), cat: 'retro', field: 14, skill: 68, sec: 360, qualy: 0, money: 800, lv: 2, cup: 1, ach: 'h_chrome',
    cal: ['r_eight'], rival: { w: 'armand', rk: 'armand', sk: 0.9, aggr: 0.45, trait: 'cal' }, rels: ['armand', 'teo', 'sam'], goals: null, next: '' }
});
/* l'âge d'une coupe : celui de la saison qui la précède */
for (const k of ['rt1', 'rt2']) Object.defineProperty(HIST_SEASONS[k], 'age', { enumerable: true, get() {
  const st = typeof Game !== 'undefined' && Game.career ? Hist.ofCareer(Game.career) : null, h = st && st.hist.length ? st.hist[st.hist.length - 1] : null, S = h && HIST_SEASONS[h.k];
  return S && S.age && !S.cup ? S.age : 18;
} });
HIST_ORDER.push('bi', 'rt1', 'rt2');
Object.assign(HIST_STAGES, { bi: HIST_SEASONS.bi.t, rt1: HIST_SEASONS.rt1.t, rt2: HIST_SEASONS.rt2.t });

/* ---------- trophées ---------- */
const HIST_ACH_P = [
  ['h_bridge', HT('Passerelle', 'Crossover'), HT('Passer de l\'ovale à la monoplace dans l\'histoire.', 'Move from ovals to single-seaters in the story.')],
  ['h_chrome', HT('Chrome', 'Chrome'), HT('Gagner une Coupe des Anciennes dans l\'histoire.', 'Win a Vintage Cup in the story.')]
];
for (const [id, name, desc] of HIST_ACH_P) { ACH.push({ id, name, desc, ok: (m) => !!(m.sflags && m.sflags[id]) }); ACH_META[id] = ['story', 2]; }
HIST_ACH.push(...HIST_ACH_P);

/* ---------- l'offre de la passerelle : à la fin des Late models, avec l'invitation de l'été (15zx) ---------- */
const POFF = {
  claire: HT('Et un autre appel, que je n\'attendais pas. Rocher Racing. Une monoplace d\'ovale, pour toute la saison. Ce n\'est plus la même route.', 'And another call I wasn\'t expecting. Rocher Racing. An oval single-seater, for the whole season. It\'s not the same road any more.'),
  ines: HT('Inès Rocher. J\'ai regardé tes relances en Late models : tu lis l\'aspiration mieux que les autres. En monoplace, c\'est tout ce qui compte. Ta réputation te suit : on ne repart pas de zéro.', 'Inès Rocher. I watched your restarts in late models: you read the draft better than the others. In a single-seater, that\'s all that matters. Your reputation comes with you: we don\'t start from scratch.'),
  marcel: HT('Je ne vais pas te mentir : j\'aimerais te garder. Mais si ton cœur penche vers la vitesse, va voir. Le garage restera ouvert.', 'I won\'t lie to you: I\'d like to keep you. But if your heart leans towards speed, go and see. The garage will stay open.'),
  ask: HT('Monoplace d\'ovale chez Rocher Racing', 'Oval single-seater with Rocher Racing'),
  ok: HT('Lundi, sept heures, au paddock. Apporte ton casque. Le reste, on s\'en occupe.', 'Monday, seven o\'clock, at the paddock. Bring your helmet. We\'ll take care of the rest.')
};
/* l'invitation aux coupes des Anciennes : la saison qui la déclenche (sa fin), et l'édition */
const RT_AT = { a4: 'rt1', a5n: 'rt2', b2a: 'rt1', b3n: 'rt2', c1: 'rt1', c2: 'rt2' };
const ROFF = {
  claire: HT('Dernière chose : une lettre, écrite à la main. Avec un timbre. Ça ne m\'était pas arrivé depuis des années.', 'One last thing: a letter, handwritten. With a stamp. That hasn\'t happened to me in years.'),
  rt1: HT('Armand Delcourt. Je collectionne les voitures des années soixante-dix, et une fois par hiver, je les fais courir. Il me reste une place. Une course, rien qu\'une, pour le plaisir.', 'Armand Delcourt. I collect cars from the seventies, and once every winter, I race them. I have one seat left. A single race, just for fun.'),
  rt2: HT('Armand Delcourt, encore. Cette année, ma coupe se court sur le Huit, de nuit. Une course, des croisements, et du chrome. Il me reste une voiture. Elle est pour toi.', 'Armand Delcourt, again. This year my cup runs on the Figure Eight, at night. One race, crossings, and chrome. I have one car left. It\'s yours.'),
  go: HT('J\'y vais : une course en Rétro.', 'I\'m in: one race in a vintage car.'),
  goOk: HT('Parfait. Pas de télémétrie, pas d\'ingénieur. Un volant fin et des freins qui chauffent.', 'Perfect. No telemetry, no engineer. A thin wheel and brakes that fade.'),
  no: HT('Pas cette fois.', 'Not this time.'),
  noOk: HT('Dommage. Les anciennes, elles, ont tout leur temps.', 'Shame. The old cars have all the time in the world.')
};
{
  const off = Hist.offers;
  Hist.offers = function (st, e) {
    if (e && HIST_SEASONS[e.key] && HIST_SEASONS[e.key].cup) return null;          // fin d'une coupe : les offres de la saison suivante sont déjà faites
    let o = off.apply(this, arguments);
    /* la passerelle (une seule fois) */
    if (e && e.key === 'a2' && st.path === 'O' && e.outcome !== 'fail' && !st.flags.pi_seen) {
      const t = Hist.tend(st);
      if (t.v > t.o) {
        st.flags.pi_seen = 1;
        const ask = { t: T(POFF.ask), fx: { join: 'rocher', path: 'V', flag: 'pi_go' }, then: [{ w: 'ines', t: T(POFF.ok) }] }, add = [{ w: 'claire', t: T(POFF.claire) }, { w: 'ines', t: T(POFF.ines) }, { w: 'marcel', t: T(POFF.marcel) }];
        const h = o && o.cards.find((c) => c.ask);
        if (h) { o.cards.splice(o.cards.indexOf(h), 0, ...add); h.ask.push(ask); }
        else o = { id: '', at: 'bureau', cards: add.concat({ w: 'hero', ask: [{ t: T(HT('Je reste sur l\'ovale.', 'I\'m staying on ovals.')), then: [{ w: 'marcel', t: T(HT('Alors au travail.', 'Then back to work.')) }] }, ask] }) };
        o.poff = 1;
      }
    }
    /* l'invitation d'Armand (chaque édition une fois) */
    const ed = e && RT_AT[e.key];
    if (ed && e.outcome !== 'fail' && !st.flags[ed + '_off']) {
      st.flags[ed + '_off'] = 1;
      const cards = [{ w: 'armand', t: T(ROFF[ed]) }, { w: 'hero', ask: [{ t: T(ROFF.go), fx: { flag: 'rt_go', armand: 1 }, then: [{ w: 'armand', t: T(ROFF.goOk) }] }, { t: T(ROFF.no), then: [{ w: 'armand', t: T(ROFF.noOk) }] }] }];
      if (o) o.cards.push({ w: 'claire', t: T(ROFF.claire) }, ...cards);
      else o = { id: '', at: 'hangar', cards };
      o.roff = ed;
    }
    return o;
  };
  const rn = Hist.renew;
  Hist.renew = function (st, e) {
    let r = rn.apply(this, arguments);
    if (e && e.key === 'a2' && st.path === 'V' && st.flags.pi_go) { e.next = 'bi'; r = false; }          // la passerelle : la suite est en monoplace d'ovale
    if (st.flags.rt_go && e && RT_AT[e.key]) {          // la coupe d'abord, puis la saison prévue (ou la même, refaite)
      delete st.flags.rt_go;
      const nx = r ? e.key : e.next; st.flags['rx_' + nx] = 1; e.next = RT_AT[e.key]; r = false;
    }
    return r;
  };
  /* fin d'une coupe : retour à la saison prévue (drapeau rx_<étape>) */
  const back = (st) => {
    for (const f in st.flags) if (f.startsWith('rx_') && HIST_SEASONS[f.slice(3)]) return f.slice(3);
    for (let i = st.hist.length - 1; i >= 0; i--) { const S = HIST_SEASONS[st.hist[i].k]; if (S && !S.cup && S.next) return S.next; }          // sauvegarde abîmée : la saison qui suit la dernière jouée
    return st.path ? HIST_PATHS[st.path] : 'fork';
  };
  const eo = Hist.endOf;
  Hist.endOf = function (st, cr) {
    const e = eo.apply(this, arguments);
    if (e && e.S && e.S.cup) e.next = back(st);
    return e;
  };
  const ce = Hist.commitEnd;
  Hist.commitEnd = function (st, cr, e) {
    const cup = e && e.S && e.S.cup, nx = ce.apply(this, arguments);
    if (cup) for (const f of Object.keys(st.flags)) if (f.startsWith('rx_')) delete st.flags[f];
    return nx;
  };
}

/* ---------- scènes ---------- */
HIST_SCENES.push(
  /* ===== la monoplace d'ovale ===== */
  { id: 'bi_new', k: 'bi', on: 'pre', r: 1, at: 'speedway', cards: [
    { t: HT('Un grand ovale, un matin. Des monoplaces alignées devant les stands, roues découvertes, si basses qu\'elles semblent toucher le béton.', 'A big oval, one morning. Single-seaters lined up in front of the pits, open wheels, so low they seem to touch the concrete.') },
    { w: 'ines', t: HT('Ta voiture : 700 kilos, roues à l\'air, des ailerons qui la collent au sol à trois cents à l\'heure. Départ lancé derrière la voiture de sécurité. L\'objectif : {goals}.', 'Your car: 700 kilos, open wheels, wings that pin it to the ground at three hundred an hour. Rolling start behind the safety car. The target: {goals}.') },
    { w: 'hugo', t: HT('Hugo Valette. Cinq saisons ici. Ceux qui arrivent du stock-car, je les reconnais : ils cherchent le pare-chocs. Ici, il n\'y en a pas.', 'Hugo Valette. Five seasons here. People coming from stock cars, I can spot them: they look for the bumper. There isn\'t one here.') },
    { w: 'hero', ask: [
      { t: HT('Je ne cherche rien. Je viens apprendre.', 'I\'m not looking for anything. I\'m here to learn.'), fx: { hugo: 1 }, then: [{ w: 'hugo', t: HT('Alors apprends vite. Ici, deux roues qui se touchent, ça décolle.', 'Then learn fast. Here, two wheels touching means take-off.') }] },
      { t: HT('Pas de pare-chocs ? Je pousserai avec l\'aileron.', 'No bumper? I\'ll push with the wing.'), fx: { hugo: -1, flag: 'hugo_cheek' }, then: [{ w: 'hugo', t: HT('Drôle. On en reparlera dans la ligne droite.', 'Funny. We\'ll talk about it again on the straight.') }] }
    ] }
  ] },
  { id: 'bi_tow', k: 'bi', on: 'pre', r: 2, at: 'speedway', cards: [
    { w: 'ines', t: HT('En monoplace, l\'aspiration est violente. Derrière une voiture, tu gagnes vingt kilomètres à l\'heure. Mais l\'avant perd de l\'appui : dans le virage, il pousse tout droit.', 'In a single-seater, the draft is brutal. Behind another car, you gain twenty kilometres an hour. But the front loses downforce: in the corner, it pushes straight on.') },
    { w: 'ines', t: HT('Alors, dans la ligne droite : tu restes derrière, ou tu sors tôt ?', 'So, on the straight: do you stay behind, or pull out early?') },
    { w: 'hero', ask: [
      { t: HT('Je reste dans l\'aspiration jusqu\'au freinage.', 'I stay in the draft until the braking point.'), fx: { tip: 'tow', ines: 1 }, then: [{ w: 'ines', t: HT('Bien. Sors au dernier moment, et jamais dans le virage.', 'Good. Pull out at the last moment, and never in the corner.') }] },
      { t: HT('Je sors tôt : l\'avant a besoin d\'air.', 'I pull out early: the front needs air.'), fx: { flag: 'tow_early' }, then: [{ w: 'ines', t: HT('C\'est prudent. Tu perdras un peu de vitesse, mais tu garderas ton aileron avant.', 'That\'s careful. You\'ll lose a bit of speed, but you\'ll keep your front wing.') }] }
    ] }
  ] },
  { id: 'bi_road', k: 'bi', on: 'pre', r: 3, at: 'paddock', cards: [
    { w: 'ines', t: HT('Premier circuit routier. Des virages à gauche et à droite, des freinages de cent mètres. Sur l\'ovale, tu tenais le volant. Ici, il faut le tourner.', 'First road course. Left and right corners, hundred-metre braking zones. On the oval, you held the wheel. Here, you have to turn it.') },
    { w: 'sam', t: HT('J\'ai mis plus d\'appui à l\'arrière. Elle sera moins rapide en ligne droite, mais elle tiendra dans les virages lents.', 'I\'ve added rear downforce. She\'ll be slower on the straight, but she\'ll hold in the slow corners.') }
  ] },
  { id: 'bi_marcel', k: 'bi', on: 'post', r: 3, at: 'garage', cards: [
    { w: 'marcel', t: HT('J\'ai regardé la course à la télé. Sans capot autour, ton casque se voit mieux. Les Legends prennent la poussière, ici.', 'I watched the race on TV. With no bonnet around it, your helmet is easier to spot. The Legends are gathering dust here.') },
    { w: 'hero', ask: [
      { t: HT('Le garage me manque.', 'I miss the garage.'), fx: { marcel: 1 }, then: [{ w: 'marcel', t: HT('Le garage aussi. Passe nous voir entre deux courses. Le café est toujours aussi mauvais.', 'The garage misses you too. Drop by between races. The coffee is as bad as ever.') }] },
      { t: HT('Je ne regrette rien.', 'I don\'t regret anything.'), fx: { rep: 1 }, then: [{ w: 'marcel', t: HT('Tant mieux. Un pilote qui regrette, c\'est un pilote lent.', 'Good. A driver with regrets is a slow driver.') }] }
    ] }
  ] },
  { id: 'bi_giant', k: 'bi', on: 'pre', r: 5, at: 'speedway', cards: [
    { t: HT('Le super-ovale géant. Quatre kilomètres de béton incliné, et nulle part où lever le pied.', 'The giant superspeedway. Four kilometres of banked concrete, and not one place to lift.') },
    { w: 'ines', t: HT('Ici, la vitesse ne se gagne pas : elle se garde. Chaque coup de volant inutile te coûte un kilomètre à l\'heure.', 'Here, speed isn\'t gained: it\'s kept. Every needless steering input costs you a kilometre an hour.') }
  ] },
  { id: 'bi_teo', k: 'bi', on: 'post', r: 6, at: 'maison', cards: [
    { w: 'teo', t: HT('Toi, en monoplace ? Mon père a failli tomber de sa chaise. Moi, je trouve ça logique. Tu as toujours eu le pied lourd.', 'You, in a single-seater? My dad nearly fell off his chair. I think it makes sense. You\'ve always had a heavy right foot.') },
    { w: 'hero', ask: [
      { t: HT('On se retrouvera sur un routier.', 'We\'ll meet again on a road course.'), fx: { teo: 1 }, then: [{ w: 'teo', t: HT('J\'espère. J\'apporterai une carte, au cas où tu te perdrais.', 'I hope so. I\'ll bring a map, in case you get lost.') }] },
      { t: HT('Logique, ou inquiétant pour toi ?', 'Makes sense, or worrying for you?'), fx: { riv: 1 }, then: [{ w: 'teo', t: HT('Les deux. Surtout inquiétant.', 'Both. Mostly worrying.') }] }
    ] }
  ] },
  { id: 'bi_ines', k: 'bi', on: 'post', r: 8, at: 'paddock', cards: [
    { w: 'ines', t: HT('L\'an prochain, la Formule électrique. Des écuries vont t\'appeler : je leur ai parlé de toi. Rocher Racing prépare le Grand Prix. On se retrouvera là-haut.', 'Next year, electric formula. Teams are going to call you: I\'ve told them about you. Rocher Racing is preparing for Grand Prix. We\'ll meet again up there.') },
    { w: 'hero', ask: [
      { t: HT('Merci, Inès.', 'Thank you, Inès.'), fx: { ines: 1 }, then: [{ w: 'ines', t: HT('Ne me remercie pas. Gagne.', 'Don\'t thank me. Win.') }] },
      { t: HT('Garde-moi une place pour le Grand Prix.', 'Keep me a seat for Grand Prix.'), fx: { ines: 1, flag: 'ines_gp' }, then: [{ w: 'ines', t: HT('Je la garde. Finis ta saison comme il faut.', 'I\'ll keep it. Finish your season properly.') }] }
    ] }
  ] },
  { id: 'bi_last', k: 'bi', on: 'grid', r: 10, at: 'speedway', cards: [
    { t: HT('Finale sur le super-ovale géant, au coucher du soleil. Dix-huit monoplaces en file derrière la voiture de sécurité.', 'Final on the giant superspeedway, at sunset. Eighteen single-seaters in line behind the safety car.') },
    { w: 'sam', t: HT('Au drapeau vert, reste dans l\'aspiration. Le titre se joue dans la dernière ligne droite, pas avant.', 'At the green flag, stay in the draft. The title is decided on the last straight, not before.') }
  ] },

  /* ===== les coupes des Anciennes ===== */
  { id: 'rt1_new', k: 'rt1', on: 'pre', r: 1, at: 'hangar', cards: [
    { t: HT('Un hangar plein de chrome. Quatorze voitures des années soixante-dix, cirées comme pour un mariage. Ça sent l\'huile chaude et le café.', 'A hangar full of chrome. Fourteen cars from the seventies, polished as if for a wedding. It smells of hot oil and coffee.') },
    { w: 'armand', t: HT('Voilà la tienne. Pas de direction assistée, des pneus étroits, des freins qui chauffent au troisième tour. Freine tôt, et en ligne droite.', 'Here\'s yours. No power steering, narrow tyres, brakes that fade by lap three. Brake early, and in a straight line.') },
    { w: 'armand', t: HT('Et ne me ménage pas parce que j\'ai soixante-dix ans. Moi, je ne te ménagerai pas.', 'And don\'t go easy on me because I\'m seventy. I won\'t go easy on you.') },
    { w: 'hero', ask: [
      { t: HT('Promis : aucun cadeau.', 'Promise: no gifts.'), fx: { armand: 1 }, then: [{ w: 'armand', t: HT('Voilà qui me plaît.', 'That\'s what I like to hear.') }] },
      { t: HT('Je vous laisse partir devant ?', 'Shall I let you go first?'), fx: { armand: -1 }, then: [{ w: 'armand', t: HT('Essaie, pour voir. Tu le regretteras au premier virage.', 'Try it and see. You\'ll regret it at the first corner.') }] }
    ] }
  ] },
  { id: 'rt2_new', k: 'rt2', on: 'pre', r: 1, at: 'hangar', cards: [
    { t: HT('Le Huit, de nuit. Deux boucles qui se croisent au milieu. À chaque tour, on passe devant ceux qui arrivent de l\'autre côté.', 'The Figure Eight, at night. Two loops that cross in the middle. Every lap, you pass in front of the cars coming the other way.') },
    { w: 'armand', t: HT('Au croisement, on ne freine pas : on regarde. Et on fait confiance aux autres. C\'est pour ça que je n\'invite que des gens que j\'aime bien.', 'At the crossing, you don\'t brake: you look. And you trust the others. That\'s why I only invite people I like.') },
    { w: 'hero', ask: [
      { t: HT('Merci de l\'invitation.', 'Thank you for the invitation.'), fx: { armand: 1 }, then: [{ w: 'armand', t: HT('Remercie-moi après la course. Si ta voiture arrive entière.', 'Thank me after the race. If your car gets there in one piece.') }] },
      { t: HT('Et si quelqu\'un ne regarde pas ?', 'And if someone doesn\'t look?'), then: [{ w: 'armand', t: HT('Alors on aura une histoire à raconter. Le chrome, ça se redresse.', 'Then we\'ll have a story to tell. Chrome can be straightened.') }] }
    ] }
  ] }
);

/* ---------- bilans ---------- */
Object.assign(HIST_END, {
  bi: {
    ok: [{ w: 'ines', t: HT('{rank} en monoplace d\'ovale. Tu as appris à tourner à droite, et vite. La Formule électrique t\'attend.', '{rank} in oval single-seaters. You learned to turn right, and fast. Electric formula is waiting.') }],
    title: [{ t: HT('Titre des Monoplaces d\'ovale. Hugo Valette passe dans ton stand. Il dit que tu n\'as jamais cherché le pare-chocs. Venant de lui, c\'est un compliment.', 'Oval single-seater title. Hugo Valette drops by your pit. He says you never once looked for the bumper. Coming from him, that\'s a compliment.') }],
    fail: [{ w: 'ines', t: HT('Pas cette fois. Une saison de plus en monoplace d\'ovale. L\'aspiration n\'a pas fini de t\'apprendre des choses.', 'Not this time. One more season in oval single-seaters. The draft hasn\'t finished teaching you.') }],
    forced: [{ w: 'claire', t: HT('L\'objectif n\'y est pas, mais deux écuries de Formule électrique veulent te voir. Ta vitesse de pointe leur a plu.', 'The target wasn\'t met, but two electric formula teams want to see you. They liked your top speed.') }]
  },
  rt1: {
    ok: [{ w: 'armand', t: HT('{rank} dans ma coupe. Les anciennes t\'ont appris quelque chose : freiner avant de penser. Reviens quand tu veux.', '{rank} in my cup. The old cars taught you something: brake before you think. Come back any time.') }],
    title: [{ t: HT('Victoire dans la Coupe d\'hiver des Anciennes. Armand Delcourt te remet une coupe en argent cabossée. Il dit qu\'elle a déjà vu pire.', 'Victory in the Vintage Winter Cup. Armand Delcourt hands you a dented silver cup. He says it has seen worse.') }]
  },
  rt2: {
    ok: [{ w: 'armand', t: HT('{rank} sur le Huit. Personne n\'a touché personne au croisement. Je savais que j\'avais bien choisi mes invités.', '{rank} on the Figure Eight. Nobody touched anybody at the crossing. I knew I had chosen my guests well.') }],
    title: [{ t: HT('Victoire dans la Grande Coupe des Anciennes. Armand fait graver ton nom sur le capot de sa voiture préférée, à côté du sien.', 'Victory in the Grand Vintage Cup. Armand has your name engraved on the bonnet of his favourite car, next to his own.') }]
  }
});
Object.assign(HIST_MAIL, {
  bi: ['Inès Rocher', HT('Monoplaces d\'ovale', 'Oval single-seaters'), HT('Dix manches, ovales et routiers. Départ lancé derrière la voiture de sécurité, pas d\'aileron mobile. Garde l\'aspiration, et garde ton aileron.', 'Ten rounds, ovals and road courses. Rolling start behind the safety car, no moving wing. Keep the draft, and keep your wing.')],
  rt1: ['Armand Delcourt', HT('Coupe d\'hiver', 'Winter Cup'), HT('Une course, quatorze anciennes. Rendez-vous au hangar à huit heures. Le café est offert, les pièces de rechange aussi.', 'One race, fourteen vintage cars. Meet at the hangar at eight. Coffee is on me, spare parts too.')],
  rt2: ['Armand Delcourt', HT('Le Huit', 'The Figure Eight'), HT('Une course de nuit sur le Huit. Regarde à gauche, regarde à droite, puis accélère.', 'One night race on the Figure Eight. Look left, look right, then floor it.')]
});

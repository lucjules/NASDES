'use strict';
/* =====================================================================
   FICHE DE RÈGLES DE CHAQUE SPORT (docs/REGLES-PAR-SPORT.md)
   Avant, les règles de course avaient été écrites pour le stock-car puis pour le Grand Prix, et servaient partout : pénalités de contact
   en camion monstre, « pas de dépassement » en derby, plans à deux arrêts en karting, réglage d'aileron sur une tondeuse, tour chronométré
   avant un derby. Ici, une ligne par discipline ; le reste du jeu lit cette table, sans nom de discipline dans le code.
   Une valeur absente vient de SPORT_BASE (circuit routier moderne). Le Grand Prix garde la base.
     contact  seuils de choc des commissaires, multipliés (1 : ceux du Grand Prix). Petit : véhicules lents, où un choc à 10 km/h suffit à
              sortir quelqu'un. Grand : séries où l'on se frotte. 0 : pas de commissaires (le contact fait partie du jeu, ou rien à juger)
     yellow   drapeaux jaunes et dépassement interdit
     blue     drapeau bleu : 'pen' puni si on l'ignore · 'show' montré seulement (séries américaines : politesse, pas une faute) · '' aucun
     wrong    contresens signalé, puni, et voiture remise dans le bon sens
     stops    'plan' stratégie d'arrêts · 'repair' stands seulement pour réparer ou changer de pneus sous la pluie, course d'un seul relais ·
              'none' pareil, et ni gommes, ni carburant, ni arrêt obligatoire à choisir
     quali    qualifications au chrono possibles (sinon la grille vient des manches, du tirage au sort ou de la place choisie)
     laps     course comptée en tours (derby : au temps, le dernier qui roule)
     chrono   temps au tour utiles (derby et drift : on compte les dégâts ou les points, pas les secondes)
     tyres    'free' slicks ou pluie, à changer au stand · 'grid' choisis sur la grille pour toute la course · 'one' un seul pneu, par tous les temps
     tyre     nom de la gomme unique, quand ce ne sont ni des slicks ni des pneus terre (Tyres.info, 04b-phys.js)
     maps     cartographies moteur et mélange réglables au volant
     bias     répartition de freinage réglable au volant
     setup    réglages d'atelier qui existent sur cette voiture (SETUP_DEF, 04b-phys.js)
     fx       poids de chaque réglage (1 : comme en Grand Prix) ; un aileron de tourisme ne vaut pas celui d'une monoplace, le châssis d'un
              kart est sa seule suspension. L'équilibre et la raideur peuvent dépasser 1 ; les autres jamais (l'anti-triche compte sur ce plafond)
     abri     où attend la voiture en qualifications quand le circuit n'a pas de garages : 'tente' · 'remorque' · 'camionnette' (15zzyc-box.js)
     obj      contrats de sponsors impossibles ou gratuits dans ce sport (OBJ, 12-save.js)
   ===================================================================== */
const SPORT_ALL = ['df', 'press', 'camber', 'bal', 'stiff', 'bias', 'gear'], SPORT_NOWING = SPORT_ALL.filter((k) => k !== 'df');
const SPORT_BASE = { contact: 1, yellow: true, blue: 'pen', wrong: true, stops: 'plan', quali: true, laps: true, chrono: true, tyres: 'free', tyre: '', maps: true, bias: true, setup: SPORT_ALL, fx: SETUP_FX, obj: [], abri: 'tente' };
const SPORTS = (() => {
  const us = { contact: 1.4, blue: 'show', abri: 'remorque' }, small = Object.assign({ stops: 'repair', maps: false, obj: ['nostop'] }, us);          // séries américaines ; petits ovales et terre
  const spec = { stops: 'repair', maps: false, obj: ['nostop'] };          // courses d'un seul relais, voiture sans cartographies
  return {
    gp: {}, fesp: { maps: false }, hyper: {}, proto: {}, gt: {}, indy: {},
    freg: spec, tour: Object.assign({ contact: 1.2 }, spec), heavy: Object.assign({}, spec, { abri: 'camionnette', tyre: 'Pneus de camion', contact: 1.2, setup: SPORT_NOWING }), fe: Object.assign({}, spec, { tyres: 'one', tyre: 'Pneus toutes saisons' }),
    stock: us, truck: us, retro: Object.assign({}, us, { tyre: 'Pneus d\'époque', maps: false, bias: false, setup: ['press', 'camber', 'bal', 'stiff', 'gear'] }),
    late: small, smod: small, dirt: small, sprint: small,
    legends: Object.assign({}, small, { bias: false, setup: ['press', 'camber', 'bal', 'stiff', 'gear'] }), midget: Object.assign({}, small, { setup: SPORT_NOWING }),
    rx: { tyres: 'grid', contact: 1.5, tyre: 'Pneus mixtes', blue: 'show', stops: 'none', maps: false, setup: SPORT_NOWING, obj: ['nostop', 'draft'] },
    kart: { tyres: 'grid', contact: 0.45, stops: 'none', maps: false, setup: ['press', 'camber', 'bal', 'stiff', 'gear'], obj: ['nostop'] },
    mower: { abri: 'camionnette', tyres: 'one', contact: 0.5, tyre: 'Pneus gazon', blue: 'show', stops: 'none', maps: false, bias: false, setup: ['press', 'gear'], obj: ['nostop', 'draft'] },
    monster: { tyres: 'one', contact: 0, tyre: 'Pneus géants', yellow: false, blue: '', stops: 'none', quali: false, maps: false, bias: false, setup: ['press', 'stiff', 'gear'], obj: ['nostop', 'draft'] },
    drift: { tyres: 'one', contact: 0, chrono: false, tyre: 'Semi-slicks', yellow: false, blue: '', stops: 'none', quali: false, maps: false, setup: SPORT_NOWING, obj: ['nostop', 'draft', 'pass', 'lap', 'led', 'top', 'podium'] },
    derby: { tyres: 'one', contact: 0, chrono: false, tyre: 'Pneus de route', yellow: false, blue: '', wrong: false, stops: 'none', quali: false, laps: false, maps: false, bias: false, setup: ['press', 'gear'], obj: ['nostop', 'draft', 'pass', 'lap', 'led', 'finish', 'clean'] }
  };
})();
const SPORT_FX = {
  hyper: { df: 0.9 }, proto: { df: 0.95 }, gt: { df: 0.75, stiff: 0.9 }, freg: { df: 0.8 }, fesp: { df: 0.9 }, fe: { df: 0.5, gear: 0.6 }, tour: { df: 0.45, bal: 1.2 },
  heavy: { camber: 0.5, press: 0.7, stiff: 0.7, bias: 0.8 }, stock: { df: 0.6 }, truck: { df: 0.45 }, retro: { camber: 0.7, bal: 1.3 },
  late: { df: 0.5, bal: 1.2 }, dirt: { df: 0.5, camber: 0.5, stiff: 1.3 }, sprint: { camber: 0.5, stiff: 1.4, bal: 1.2 },
  legends: { camber: 0.7, bal: 1.3 }, midget: { camber: 0.5, stiff: 1.4, bal: 1.2 }, rx: { camber: 0.6, stiff: 1.3, bal: 1.3, bias: 0.8 },
  kart: { camber: 0.5, stiff: 1.6, bal: 1.4 }, mower: { press: 0.6 }, monster: { press: 0.5, stiff: 0.6, gear: 0.8 }, drift: { camber: 0.8, bal: 1.6 }, derby: { press: 0.5, gear: 0.8 }
};
for (const k in SPORTS) SPORTS[k] = Object.assign({}, SPORT_BASE, SPORTS[k], { fx: Object.assign({}, SETUP_FX, SPORT_FX[k]) });
const Sport = {
  /* fiche d'une discipline (id), ou de la course en cours (Game) */
  of(x) { const id = typeof x === 'string' ? x : x && x.curDisc ? x.curDisc.id : 'stock'; const S = SPORTS[id] || SPORT_BASE, e = Epoques.has(id) && Epoques.now(id); return e && e.drive ? Sport.era(S, e) : S; },
  /* à une autre époque (05y-epoques.js) : pas d'aileron à régler s'il n'y en a pas, pas d'arrêt prévu, pas de cartographies avec une boîte à levier */
  _era: {},
  era(S, e) { return Sport._era[e.id] || (Sport._era[e.id] = Object.assign({}, S, { tyre: e.drive.flat ? 'Pneus d\'époque' : S.tyre, stops: e.nostop ? 'repair' : S.stops, maps: S.maps && e.rules.shift !== 'h', bias: S.bias && !e.drive.flat, setup: e.drive.flat ? S.setup.filter((k) => k !== 'df' && k !== 'bias') : S.setup, obj: e.nostop ? S.obj.concat('nostop') : S.obj })); },
  /* les réglages que cette voiture n'a pas reviennent à zéro (une ancienne sauvegarde pouvait en contenir) : copie, la sauvegarde ne change pas */
  setup(S, id) { const o = Object.assign({}, S), L = Sport.of(id).setup; for (const k of SPORT_ALL) if (!L.includes(k)) o[k] = 0; return o; },
  /* pages de l'écran multifonction sans objet dans ce sport */
  noPage(G, key) { const s = Sport.of(G); return key === 'strat' ? !s.laps || !Rules.pits() : key === 'engine' ? s.stops === 'none' : key === 'meteo' && !s.laps; },
  /* règles de la course rapide qui n'existent pas dans ce sport : on ne les propose pas */
  rule(id, k) {
    const s = Sport.of(id);
    if (k === 'qualy') return s.quali; if (k === 'yellow') return s.yellow; if (k === 'pen') return s.contact > 0;
    if (k === 'stages') return !!Weekend.fmtOf(id).stages; if (k === 'pitmode' || k === 'pitgame') return s.stops !== 'none';
    return true;
  }
};

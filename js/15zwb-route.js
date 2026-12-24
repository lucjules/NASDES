'use strict';
/* =====================================================================
   15zwb. DEUX CATÉGORIES DE CIRCUIT ROUTIER (lot 5 de la refonte, docs/CATEGORIES.md)
   - Voitures de tourisme : berlines et compactes à moteur 2 litres turbo ; trois constructeurs, deux courses par week-end (la première avec les
     dix premiers à l'envers), départ arrêté, beaucoup de contact. La marche d'entrée vers le GT.
   - Poids lourds : tracteurs de 5,3 tonnes et 1 200 ch, bridés à 160 km/h ; départ lancé, freins refroidis à l'eau, fumée noire.
   Ajoutées après les autres : le réglage « Discipline » est sauvegardé par numéro. Le reste est dans les tables de chaque système :
   carrosseries et modèles 05s-modeles.js, fiches 05m-reel.js, sons 14c-moteurs.js, week-ends 15zze-weekend.js, fumées 06-fx.js.
   ===================================================================== */
DISCIPLINES.push(
  { id: 'tour', name: 'Voitures de tourisme', desc: 'Des berlines de tous les jours devenues voitures de course : pelotons serrés, portière contre portière.',
    tracks: ['combe', 'vallon', 'roads', 'remparts', 'corniche', 'urbain', 'lacets', 'tirebouchon', 'plateau', 'dunes', 'cypres', 'riviere', 'pont', 'clairvent', 'port', 'road'], body: 'tour', start: 'standing', field: 24, dmgK: 0.8,
    k: { vMax: 0.95, accel: 0.92, grip: 1.06, brake: 1.08, mass: -300, draft: 0.95, wear: 0.95 } },
  { id: 'heavy', name: 'Poids lourds', desc: 'Des tracteurs de cinq tonnes et de 1 200 chevaux, bridés à 160 km/h : tout se joue au freinage.',
    tracks: ['clairvent', 'roads', 'vallon', 'road', 'rovalin', 'pont', 'plateau', 'bois', 'parc', 'pres'], body: 'heavy', start: 'rolling', field: 16, dmgK: 0.7,
    k: { vMax: 0.62, accel: 0.8, grip: 0.8, brake: 0.82, mass: 3700, draft: 0.8, wear: 1.05 } }
);
for (const D of DISCIPLINES.slice(-2)) DISC[D.id] = D;

CATEGORIES.push(
  { id: 'tour', name: 'Voitures de tourisme', disc: 'tour', open: true, eco: 0.6, col: '#14b8c4', desc: 'Berlines et compactes sur circuit routier : deux courses par week-end, une grille inversée, du contact.' },
  { id: 'heavy', name: 'Poids lourds', disc: 'heavy', open: true, eco: 0.8, col: '#e07a1f', desc: 'Cinq tonnes, 1 200 chevaux, 160 km/h au plus : des freins qui fument et des camions côte à côte.' }
);
for (const k of CATEGORIES.slice(-2)) CAT[k.id] = k;

CFG.career.venues.push(
  { id: 'ftour', name: 'Finale du tourisme', track: 'remparts', laps: 6, sky: 'golden', weather: { rainP: 0.25, windMax: 4, temp: 21 }, grip: 1, wear: 1, mist: 1.05, pay: 1.3, pts: 1.5, note: 'Finale entre les remparts · points ×1,5' },
  { id: 'fheavy', name: 'Finale des poids lourds', track: 'clairvent', laps: 5, sky: 'dusk', weather: { rainP: 0.2, windMax: 8, temp: 18 }, grip: 1, wear: 1.05, mist: 1.05, pay: 1.3, pts: 1.5, note: 'Finale sur l\'aérodrome, au soleil couchant · points ×1,5' }
);
FINALS.push('ftour', 'fheavy');
Object.assign(CAT_SEASON, { tour: { races: 10, final: 'ftour' }, heavy: { races: 8, final: 'fheavy' } });

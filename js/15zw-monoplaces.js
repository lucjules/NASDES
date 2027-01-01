'use strict';
/* =====================================================================
   15zw. MONOPLACES DE LA VOIE VITESSE (plan 2027 · lot 9)
   - Formule régionale : nouvelle catégorie, la petite sœur du Grand Prix (moins de puissance et d'appui, pas d'aileron
     mobile, une seule gomme) ; silhouette 'fr' dans 05f-gp.js ; fiche de réalité ci-dessous.
   - Taille des monoplaces : Grand Prix, Formule électrique et Formule régionale à la taille de leur fiche (VEH_DIM)
     et à leur empattement réel (VEH_WB : il règle le rayon de braquage à basse vitesse).
   ===================================================================== */

/* fiche : monoplace de formule régionale à moteur turbo de 1,8 L (châssis de 2018, 4,86 × 1,85 m, 270 ch, environ
   690 kg avec pilote, 260 km/h en pointe : relevés publiés des écuries et du constructeur du châssis) ; accélération,
   freinage et adhérence à 100 km/h sont des ordres de grandeur, entre le kart à boîte et la monoplace de Grand Prix */
REAL.freg = { v: 255, acc: [100, 3.6], brk: [100, 30], g: 1.6, m: 690, ch: 270, L: 4.86, l: 1.85, surf: 'asphalt', ref: 'monoplace de formule régionale (moteur turbo de 1,8 L, châssis de 2018)' };

DISCIPLINES.push({ id: 'freg', field: 30, fieldDef: 30, name: 'Formule régionale', desc: 'La petite sœur du Grand Prix : moins de puissance et d\'appui, pas d\'aileron mobile, une seule gomme.',
  tracks: ['vallon', 'roads', 'corniche', 'pont', 'urbain'], body: 'fr', start: 'standing',
  k: { vMax: 1.03, accel: 1.2, grip: 1.35, brake: 1.4, mass: -800, draft: 0.65, wear: 1 } });
DISC.freg = DISCIPLINES[DISCIPLINES.length - 1];
addTracks('freg', ['lacets', 'tirebouchon', 'combe', 'plateau', 'dunes', 'remparts', 'pres', 'cretes', 'clairvent', 'cendre']);          // avant : ces ajouts étaient faits par 05q et 05r, chargés avant la création de la catégorie, donc perdus (5 circuits au lieu de 13)

CATEGORIES.push({ id: 'freg', name: 'Formule régionale', disc: 'freg', open: true, eco: 0.6, col: '#5c7cfa', desc: 'La première marche des monoplaces : circuits routiers et rues, départ arrêté aux feux.' });
CAT.freg = CATEGORIES[CATEGORIES.length - 1];
Object.assign(AERO_OF, { freg: 0.3 });
Object.assign(LAP_K, { freg: 0.96 });          // tour seul en Arcade : 0,87 × le stock-car (Grand Prix 0,77), mesuré au Vallon et au routier court
Object.assign(SPD_K, { freg: 1.17 });
Object.assign(CAT_FAM, { freg: 'road' });
Object.assign(CAT_LV, { freg: 1 });
CFG.career.venues.push({ id: 'ffreg', name: 'Finale régionale des monoplaces', track: 'corniche', laps: 8, sky: 'golden', weather: { rainP: 0.2, windMax: 6, temp: 24 }, grip: 1, wear: 1, mist: 1, pay: 1.3, pts: 1.5, note: 'Finale au bord de la mer · points ×1,5' });
FINALS.push('ffreg');
CAT_SEASON.freg = { races: 10, final: 'ffreg' };

/* taille (longueur, largeur, masse plancher) et empattement des monoplaces, d'après les fiches */
Object.assign(VEH_DIM, { f1: [5.6, 2.0, 700], fe: [5.0, 1.7, 700], fr: [4.86, 1.85, 600], fs: [5.28, 1.9, 700] });
Object.assign(VEH_WB, { f1: 3.6, fe: 2.97, fr: 2.75, fs: 3.135 });

/* (pénalités en secondes : depuis l'audit 8, lot E, le même barème pour toutes les catégories, dans Rules.penalize de 15c-rules.js ;
   les surcouches de Rules.penalize, Game.serviceTime et Game.progress qui étaient ici sont retirées) */
/* monoplaces, kart, rallycross, tondeuses et camions monstres : parc fermé entre les qualifications et la course */
const PARC_FERME = new Set(['gp', 'fesp', 'freg', 'fe', 'kart', 'rx', 'mower', 'monster', 'tour', 'heavy']);
{
  /* parc fermé : les qualifications et la course se suivent sans passage au garage ; on le dit, et seul l'appui se
     règle encore aux arrêts (comme l'aileron avant) */
  Qualy.parcFerme = function (G) {          // appelé à la fin de la séance (js/15zzy-qualifs.js)
    if (G.curDisc && PARC_FERME.has(G.curDisc.id)) { G.parcFerme = true; G.detail(T('Parc fermé : réglages figés jusqu\'à l\'arrivée (appui et pression changent aux arrêts)'), 3400); }          // A13 : verrou réel, pas seulement en carrière
  };
}

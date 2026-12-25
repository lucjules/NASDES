'use strict';
/* =====================================================================
   15zwc. FORMULE ESPOIRS (docs/CATEGORIES.md) : la dernière marche avant le Grand Prix
   Avant : dans la filière des monoplaces, la voiture électrique menait au Grand Prix. L'électrique est maintenant une voie à part
   (LADDERS, 13g-pilote.js) ; une carrière électrique déjà commencée garde sa route vers le Grand Prix.
   - Une seule voiture pour tous : V6 turbo de 620 ch, aileron mobile, pas de batterie. Plus lourde à arrêter et moins collée au sol que
     la Grand Prix, bien plus rapide que la régionale.
   - Deux courses par week-end : un sprint avec les dix premiers à l'envers, sans arrêt, puis la grande course avec deux gommes
     obligatoires, donc un arrêt. Une seule séance de qualifications.
   Ajoutée après les autres : le réglage « Discipline » est sauvegardé par numéro. Le reste est dans les tables de chaque système :
   carrosserie 05u-monoplaces.js (fs), son 14c-moteurs.js, fiche de sport 05z-sports.js, week-end 15zze-weekend.js.
   ===================================================================== */

/* fiche : monoplace de promotion à châssis unique (règlement de 2024, 5,28 × 1,90 m, empattement 3,135 m, V6 turbo de 3,4 L et 620 ch, 795 kg avec
   pilote, 335 km/h en pointe, 0 à 100 en 2,9 s : chiffres publiés de la série) ; freinage et adhérence à 100 km/h : ordres de grandeur */
REAL.fesp = { v: 335, acc: [100, 2.9], brk: [100, 24], g: 1.9, m: 795, ch: 620, L: 5.28, l: 1.9, surf: 'asphalt', ref: 'monoplace de promotion à châssis unique (V6 turbo, règlement de 2024)' };

DISCIPLINES.push({ id: 'fesp', name: 'Formule Espoirs', desc: 'La dernière marche avant le Grand Prix : la même voiture pour tous, 620 chevaux, un aileron mobile et deux gommes à gérer.',
  tracks: ['corniche', 'roads', 'mont', 'pont', 'parc', 'combe', 'cypres', 'riviere', 'pres', 'cretes', 'cendre', 'dunes', 'plateau', 'remparts', 'urbain', 'riviera'], body: 'fs', start: 'standing', drs: true, twoComp: true,
  k: { vMax: 1.26, accel: 1.35, grip: 1.48, brake: 1.55, mass: -690, draft: 0.6, wear: 1.1 } });
DISC.fesp = DISCIPLINES[DISCIPLINES.length - 1];

CATEGORIES.push({ id: 'fesp', name: 'Formule Espoirs', disc: 'fesp', open: false, eco: 1.2, col: '#2f6bff', desc: 'L\'antichambre du Grand Prix : voitures identiques, un sprint à grille inversée puis une grande course avec arrêt obligatoire.',
  cond: 'Monter sur un podium en Formule régionale' });
CAT.fesp = CATEGORIES[CATEGORIES.length - 1];

CFG.career.venues.push({ id: 'ffesp', name: 'Finale des Espoirs', track: 'parc', laps: 7, sky: 'golden', weather: { rainP: 0.2, windMax: 5, temp: 24 }, grip: 1, wear: 1, mist: 1, pay: 1.3, pts: 1.5, note: 'Les patrons des écuries de Grand Prix sont au bord de la piste · points ×1,5' });
FINALS.push('ffesp');
CAT_SEASON.fesp = { races: 10, final: 'ffesp' };

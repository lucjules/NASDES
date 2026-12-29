'use strict';
/* Vrais temps au tour, en secondes : un pilote moyen seul en piste, en conduite Arcade, par discipline et par circuit. Fichier écrit par
   tools/audit/tours-vrais.js --ecrire (ne pas le corriger à la main). TOUR_REAL : ce que la conduite Réaliste ajoute (la Simulation : 1 %) */
const TOURS = {
  kart: { kart1: 26.8, kart2: 40.5, kart3: 33.9, kart4: 32.6, kart5: 42.2, kart6: 39.2, kart7: 38.6, halle: 30.1, cinema: 29, parking: 40.6, usine: 27.1, serre: 22.6, hangar: 26.4 },
  late: { short: 20.9, fnight: 19.1, paper: 22.9, oldcon: 27.4, inter: 35.3, bowl: 16.1, gare: 18.1 },
  stock: { short: 20.5, inter: 31.6, super: 51.7, tri: 46.1, roval: 31.7, road: 47.6, eight: 43.3, fnight: 18.8, paper: 22.5, oldcon: 26.4, giant: 62.1, interc: 32.2, rovalin: 42.2, roads: 34, roadl: 58.6, vallon: 44.7, bowl: 16.1, desert: 50.7, brique: 53.7, mont: 79.6, pont: 62.8, parc: 67.9, plateau: 52.5, moulins: 52.1 },
  dirt: { dirt: 21.5, dirtlong: 24.5, dirt3: 15.8, dirt4: 27.9, vieuxchene: 23 },
  truck: { short: 22.6, inter: 35.1, tri: 51.2, dirt: 26.5, eight: 48.1, fnight: 20.7, paper: 24.8, interc: 35.7, dirtlong: 29.7, bowl: 17.6, brique: 59.6, dirt4: 33.2, moulins: 57.8, gare: 19.7, vieuxchene: 28.1 },
  retro: { short: 23.7, inter: 36.9, super: 58.7, tri: 52.9, eight: 49.5, oldcon: 30.8, paper: 25.9, giant: 70.5, bowl: 18.7, brique: 60.9, moulins: 60 },
  sprint: { dirt: 20.2, dirtlong: 22.7, short: 19.1, fnight: 17.5, dirt3: 15.1, dirt4: 25.7, vieuxchene: 21.7 },
  gt: { road: 43.6, roads: 31.1, roadl: 53.7, roval: 28.8, rovalin: 38.3, vallon: 40.9, city: 34.8, corniche: 49.3, col: 50.9, urbain: 46.4, viaduc: 46.9, desert: 46.5, foret: 33.6, port: 43.2, ring: 94.7, sarthe: 91.3, mont: 72.9, riviera: 49.9, pont: 57.6, vallees: 98.8, lacets: 55.4, tirebouchon: 41, corbeau: 73, parc: 62.2, combe: 57.7, plateau: 48, dunes: 51.8, cypres: 56.3, riviere: 55.3, bois: 62, remparts: 57, pres: 76.6, cretes: 74.2, clairvent: 63.9, cendre: 67.5 },
  proto: { road: 39.3, roadl: 48.4, vallon: 36.7, corniche: 44.3, roval: 24.8, rovalin: 34.1, roads: 28, desert: 41.7, viaduc: 42.5, col: 46.3, sarthe: 82.3, ring: 85.5, mont: 66.1, pont: 51.7, vallees: 88.8, corbeau: 66, parc: 55.5, cypres: 49.7, riviere: 49.5, bois: 55.6, pres: 69.4, cretes: 67.4, clairvent: 58, cendre: 61.2 },
  indy: { inter: 25.6, super: 42, tri: 37.3, giant: 50.4, interc: 26, road: 39.5, roads: 28.3, corniche: 44.3, desert: 41.9, urbain: 42.9, port: 39.8, bowl: 13.2, brique: 43.6, riviera: 46.2, parc: 55.7, dunes: 47.1, pres: 69.2, moulins: 42 },
  gp: { roadl: 44.8, corniche: 41.1, ring: 79.7, mont: 61.5, pont: 47.6, vallees: 82.2, parc: 51, combe: 46.4, cypres: 45.2, riviere: 45.9, bois: 51.3, pres: 64.4, cretes: 62.9, cendre: 56.8, vallong: 45.4, cityg: 51.5, urbaing: 53.6, portg: 52.7, rivierag: 54.5, desertg: 52.5, viaducg: 50.6, colg: 53.3 },
  hyper: { road: 38.4, roval: 24.1, roads: 27.3, roadl: 47.3, rovalin: 33.4, vallon: 35.9, city: 30.9, corniche: 43.3, col: 45.3, viaduc: 41.5, desert: 40.7, foret: 29.8, port: 38.5, urbain: 41.4, sarthe: 80.3, ring: 83.9, mont: 64.5, pont: 50.5, vallees: 86.8, corbeau: 64.7, parc: 54.1, cypres: 48.3, riviere: 48.4, bois: 54.3, tirebouchon: 36.1, pres: 67.7, cretes: 65.9, clairvent: 56.8, cendre: 59.7 },
  legends: { short: 24.8, fnight: 21.7, paper: 26.4, oldcon: 37.1, bowl: 19.1, gare: 20.4 },
  midget: { dirt: 21.6, dirtlong: 24.7, short: 20.5, fnight: 18.6, dirt3: 15.9, dirt4: 28.3, gare: 17.6, vieuxchene: 23.1 },
  smod: { short: 18.5, inter: 29.5, oldcon: 23.9, fnight: 16.9, gare: 16.2 },
  rx: { rx1: 24.2, rx2: 30.7, rx3: 28, rx4: 24.1, rx5: 25.8 },
  drift: { drift: 35.5, roads: 36.2, vallon: 47.4, road: 50.5, city: 40.1, corniche: 56.9, port: 49.3, glace: 34.2, urbain: 53, mont: 83.6, lacets: 64.5, corbeau: 84.3, remparts: 65.9, clairvent: 73.2 },
  fe: { urbain: 43.3, city: 32.3, port: 40.3, corniche: 46.4, roads: 29.1, rovalin: 35.6, riviera: 46.3, remparts: 53.2, plateau: 44.8, clairvent: 59.7 },
  derby: { derbyarena: 19.1, eight: 115.2, lawn: 16.4, dirt: 49.9, stadium: 26.9, dirt3: 29.6 },
  mower: { lawn: 16.1, kart1: 36.9, kart2: 52.6, kart3: 43.8 },
  monster: { stadium: 18.2, dirtlong: 36.3, dirt: 28.9, rx1: 32.2, rx2: 39.5, rx3: 34.5, rx4: 29.9, dirt4: 43.6, rx5: 30.9, vieuxchene: 29.8 },
  freg: { vallon: 39.8, roads: 30.6, corniche: 49.3, pont: 56.9, urbain: 45.2, lacets: 53.6, tirebouchon: 40.4, combe: 55.6, plateau: 46.7, dunes: 50.9, remparts: 55.7, pres: 76.6, cretes: 74.7, clairvent: 62.7, cendre: 67.2 },
  tour: { combe: 63.5, vallon: 45, roads: 34.5, remparts: 62.8, corniche: 54.9, urbain: 51.1, lacets: 60.8, tirebouchon: 45.4, plateau: 52.7, dunes: 57.3, cypres: 62.1, riviere: 61.1, pont: 63.9, clairvent: 70.7, port: 47.6, road: 48.5 },
  heavy: { clairvent: 90.7, roads: 45.5, vallon: 58.2, road: 64.9, rovalin: 56.5, pont: 86.2, plateau: 66.8, bois: 89, parc: 97.4, pres: 116.5 },
  fesp: { corniche: 42.9, roads: 27.2, mont: 64.2, pont: 50.1, parc: 53.5, combe: 49.3, cypres: 47.9, riviere: 48, pres: 67.2, cretes: 65.4, cendre: 59.4, dunes: 45.5, plateau: 42.5, remparts: 50.6, urbain: 41.4, riviera: 44.6 }
};
const TOUR_REAL = { kart: 0.95, late: 1.17, stock: 1.13, dirt: 1.28, truck: 1.04, retro: 1.18, sprint: 1.21, gt: 1.24, proto: 1.21, indy: 1.02, gp: 1.20, hyper: 1.23, legends: 1.12, midget: 1.22, smod: 1.15, rx: 1.25, drift: 1.22, fe: 1.26, derby: 1.30, mower: 1.32, monster: 1.46, freg: 1.31, tour: 1.31, heavy: 1.24, fesp: 1.24 };

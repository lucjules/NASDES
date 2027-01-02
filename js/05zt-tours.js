'use strict';
/* Vrais temps au tour, en secondes : un pilote moyen seul en piste, en conduite Facile, par discipline et par circuit. Fichier écrit par
   tools/audit/tours-vrais.js --ecrire (ne pas le corriger à la main). TOUR_REAL : ce que la conduite Réaliste ajoute */
const TOURS = {
  kart: { kart1: 25.9, kart2: 39.5, kart3: 33, kart4: 31.8, kart5: 41.4, kart6: 37.7, kart7: 38, halle: 29.5, cinema: 28.9, parking: 39.8, usine: 26.6, serre: 22.3, hangar: 26.1 },
  late: { short: 22.7, fnight: 20.3, paper: 25.8, oldcon: 29, inter: 36.8, bowl: 17.3, gare: 19.4 },
  stock: { short: 21.7, inter: 31.5, super: 48.1, tri: 46.2, roval: 35.7, road: 51.7, eight: 47.8, fnight: 19.4, paper: 24.8, oldcon: 26.4, giant: 55.7, interc: 32.3, rovalin: 47.1, roads: 36.9, roadl: 64.1, vallon: 50, bowl: 16.3, desert: 53.9, brique: 49.6, mont: 84.6, pont: 66.9, parc: 72.1, plateau: 58.7, moulins: 50.6 },
  dirt: { dirt: 24.8, dirtlong: 28.1, dirt3: 17.7, dirt4: 31.1, vieuxchene: 27.4 },
  truck: { short: 23.1, inter: 33.7, tri: 49.2, dirt: 27.2, eight: 50.9, fnight: 20.6, paper: 26.3, interc: 34.5, dirtlong: 30.6, bowl: 17.4, brique: 52.8, dirt4: 33.1, moulins: 53.9, gare: 19.8, vieuxchene: 29.6 },
  retro: { short: 26, inter: 38.1, super: 54.8, tri: 52.7, eight: 55, oldcon: 31.8, paper: 28.9, giant: 62, bowl: 19, brique: 57, moulins: 58.2 },
  sprint: { dirt: 22.3, dirtlong: 25, short: 21.1, fnight: 18.8, dirt3: 16, dirt4: 27.1, vieuxchene: 24.8 },
  gt: { road: 49.3, roads: 35.2, roadl: 60.8, roval: 33.5, rovalin: 44.5, vallon: 47.3, city: 40.2, corniche: 54.5, col: 58.3, urbain: 53, viaduc: 52.7, desert: 52, foret: 39.2, port: 49.2, ring: 109.2, sarthe: 101, mont: 81.3, riviera: 57.6, pont: 64.7, vallees: 109.2, lacets: 64, tirebouchon: 46.4, corbeau: 83.4, parc: 69.1, combe: 66.8, plateau: 55.6, dunes: 58.5, cypres: 64.1, riviere: 62.8, bois: 70.8, remparts: 65.4, pres: 84.3, cretes: 81.7, clairvent: 72.2, cendre: 74.6 },
  proto: { road: 44.1, roadl: 54.2, vallon: 42.3, corniche: 48.7, roval: 29, rovalin: 39.5, roads: 31.7, desert: 46.6, viaduc: 47.7, col: 53, sarthe: 91.1, ring: 98.8, mont: 73.8, pont: 57.9, vallees: 98.3, corbeau: 75.2, parc: 61.2, cypres: 56.8, riviere: 56, bois: 63.6, pres: 76.1, cretes: 73.5, clairvent: 65.7, cendre: 67.5 },
  indy: { inter: 24.1, super: 38.2, tri: 36.5, giant: 45.5, interc: 25.5, road: 43, roads: 30.9, corniche: 47, desert: 45.1, urbain: 47.6, port: 44.1, bowl: 13.4, brique: 39.6, riviera: 52, parc: 59.2, dunes: 51.5, pres: 73.3, moulins: 39.4 },
  gp: { roadl: 49.8, corniche: 45.2, ring: 91.3, mont: 68.5, pont: 53.5, vallees: 91, parc: 56.1, combe: 53.6, cypres: 51.6, riviere: 51.2, bois: 58.3, pres: 70.8, cretes: 68.3, cendre: 62.8, vallong: 51.1, cityg: 57.7, urbaing: 59.7, portg: 58.8, rivierag: 62.3, desertg: 57.5, viaducg: 56.1, colg: 60 },
  hyper: { road: 43, roval: 28.1, roads: 30.9, roadl: 52.8, rovalin: 38.7, vallon: 41.3, city: 36, corniche: 47.5, col: 52, viaduc: 46.7, desert: 45.5, foret: 34.8, port: 44.3, urbain: 47.7, sarthe: 89.1, ring: 97.2, mont: 72.3, pont: 56.4, vallees: 96.1, corbeau: 73.9, parc: 59.5, cypres: 55.4, riviere: 54.6, bois: 62.3, tirebouchon: 40.8, pres: 74.3, cretes: 71.7, clairvent: 64.5, cendre: 66 },
  legends: { short: 25.2, fnight: 22.5, paper: 28.5, oldcon: 33, bowl: 19.3, gare: 21.5 },
  midget: { dirt: 24.4, dirtlong: 28, short: 23.3, fnight: 20.8, dirt3: 17.2, dirt4: 31.9, gare: 19.6, vieuxchene: 27 },
  smod: { short: 20, inter: 31.1, oldcon: 25.1, fnight: 17.7, gare: 17 },
  rx: { rx1: 28.1, rx2: 35.7, rx3: 33.5, rx4: 28.5, rx5: 30.8 },
  drift: { drift: 41.6, roads: 40.8, vallon: 54.6, road: 56.7, city: 45.9, corniche: 63.2, port: 55.6, glace: 39.4, urbain: 59.7, mont: 92.5, lacets: 74.6, corbeau: 95.8, remparts: 74.7, clairvent: 82 },
  fe: { urbain: 49.9, city: 37.8, port: 46.2, corniche: 50.5, roads: 33, rovalin: 41.7, riviera: 54.2, remparts: 61.1, plateau: 52.1, clairvent: 67.5 },
  derby: { derbyarena: 21.7, eight: 115.2, lawn: 19.7, dirt: 49.9, stadium: 29, dirt3: 29.6 },
  mower: { lawn: 20.1, kart1: 40.7, kart2: 60.8, kart3: 50.3 },
  monster: { stadium: 23.6, dirtlong: 44.3, dirt: 35.7, rx1: 41.1, rx2: 51.1, rx3: 45.4, rx4: 39.2, dirt4: 53.1, rx5: 41.5, vieuxchene: 37.9 },
  freg: { vallon: 47.6, roads: 36, corniche: 56.8, pont: 66.8, urbain: 53.7, lacets: 64.1, tirebouchon: 47.4, combe: 66.7, plateau: 55.8, dunes: 59.7, remparts: 66.2, pres: 88.1, cretes: 85.1, clairvent: 73.9, cendre: 77.6 },
  tour: { combe: 74.6, vallon: 53.1, roads: 39.8, remparts: 73.3, corniche: 61.9, urbain: 59.6, lacets: 71.4, tirebouchon: 52.1, plateau: 62.1, dunes: 66.1, cypres: 72, riviere: 70.4, pont: 73.4, clairvent: 81.6, port: 55.5, road: 55.7 },
  heavy: { clairvent: 101.9, roads: 50.8, vallon: 66.6, road: 71.9, rovalin: 62.5, pont: 95.4, plateau: 76.7, bois: 100.2, parc: 104.7, pres: 126.6 },
  fesp: { corniche: 48.1, roads: 31.2, mont: 72.8, pont: 57.1, parc: 60.2, combe: 58.2, cypres: 55.8, riviere: 55, pres: 75, cretes: 72.4, cendre: 66.6, dunes: 52, plateau: 49.5, remparts: 58.6, urbain: 47.9, riviera: 52.2 }
};
const TOUR_REAL = { kart: 0.98, late: 1.08, stock: 1.07, dirt: 1.11, truck: 1.05, retro: 1.08, sprint: 1.10, gt: 1.05, proto: 1.06, indy: 1.05, gp: 1.06, hyper: 1.06, legends: 1.09, midget: 1.09, smod: 1.09, rx: 1.07, drift: 1.06, fe: 1.07, derby: 1.14, mower: 1.15, monster: 1.10, freg: 1.07, tour: 1.07, heavy: 1.07, fesp: 1.05 };

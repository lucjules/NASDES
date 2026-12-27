'use strict';
/* =====================================================================
   KARTODROMES : cinq vrais circuits de karting (étroits, virages serrés de 9 à 14 m, pneus en bordure).
   Avant, le championnat de karting envoyait les karts sur un ovale de 1,1 km, un ovale de nuit et un circuit routier de 2 km :
   des lignes droites interminables et aucun virage de kart. Il ne garde plus que des kartodromes (Kart Arena, Tilleuls et ceux-ci).
   Tracés dessinés comme dans l'éditeur 2D (boucle de points, virages tangents), lieux inventés.
   ===================================================================== */
Object.assign(TRACKS, {
  kart3: { id: 'kart3', aiR: 10, name: 'Kartodrome des Vignes', width: 9, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 3, infield: 10, lapEst: 36.5, lapCat: 'kart', speedGoal: 27, noLake: true, theme: 'kartpark', kart: true,
    hl: [[4, 0.5, 3.5, 90], [10, 0.4, 5, 120], [14, 0.5, 3, 70]],
    segs: [['S', 213.298], ['A', 63.435, 12, 0], ['S', 46.585], ['A', 66.371, 20, 0], ['S', 60.452], ['A', 36.158, 14, 0], ['S', 65.426], ['A', -102.529, 10, 0], ['S', 40.051], ['A', 111.801, 25, 0], ['S', 77.866], ['A', 54.162, 11, 0], ['S', 73.443], ['A', 72.209, 18, 0], ['S', 48.387], ['A', -101.954, 12, 0], ['S', 47.587], ['A', 100.091, 10, 0], ['S', 59.401], ['A', 60.255, 16, 0]] },
  kart4: { id: 'kart4', aiR: 10, name: 'Kart-Plage des Mouettes', width: 9, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 3, infield: 10, lapEst: 35.5, lapCat: 'kart', speedGoal: 28, noLake: true, theme: 'sea', kart: true,
    segs: [['S', 287.52], ['A', 51.633, 10, 0], ['S', 35.322], ['A', 112.775, 14, 0], ['S', 58.495], ['A', -94.463, 9, 0], ['S', 39.869], ['A', 115.601, 11, 0], ['S', 79.714], ['A', 34.98, 20, 0], ['S', 66.73], ['A', -70.836, 12, 0], ['S', 62.179], ['A', 53.941, 9, 0], ['S', 64.3], ['A', 91.388, 18, 0], ['S', 56.681], ['A', 64.983, 12, 0]] },
  kart5: { id: 'kart5', aiR: 10, name: 'Karting des Docks', width: 9, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 3, infield: 10, lapEst: 44.5, lapCat: 'kart', speedGoal: 26, noLake: true, theme: 'port', kart: true, asph: [0x5c5e62, 0x595b5f], pal: { grass: [0x7f858c, 0x7a8087], ground: 0x7d838a, trees: 'none' },
    segs: [['S', 177], ['A', 36.87, 9, 0], ['S', 41], ['A', 53.13, 12, 0], ['S', 74], ['A', 90, 10, 0], ['S', 61], ['A', -90, 9, 0], ['S', 51], ['A', 90, 10, 0], ['S', 91], ['A', -90, 9, 0], ['S', 22], ['A', 90, 9, 0], ['S', 70], ['A', 90, 11, 0], ['S', 67], ['A', 90, 12, 0], ['S', 88], ['A', -90, 10, 0], ['S', 51], ['A', -90, 9, 0], ['S', 42], ['A', 90, 9, 0], ['S', 51], ['A', 90, 10, 0]] },
  kart6: { id: 'kart6', aiR: 12, name: 'Circuit International de Valmont', width: 10, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 3, infield: 12, lapEst: 43, lapCat: 'kart', speedGoal: 30, noLake: true, theme: 'kart', kart: true,
    segs: [['S', 316.503], ['A', 26.565, 18, 0], ['S', 25.462], ['A', 123.69, 20, 0], ['S', 27.541], ['A', -105.255, 12, 0], ['S', 41.99], ['A', 81.87, 15, 0], ['S', 81.817], ['A', 23.385, 25, 0], ['S', 69.753], ['A', 50.782, 12, 0], ['S', 127.37], ['A', 20.148, 35, 0], ['S', 88.127], ['A', -61.742, 20, 0], ['S', 59.673], ['A', 98.027, 12, 0], ['S', 60.384], ['A', 61.928, 30, 0], ['S', 64.947], ['A', 40.601, 25, 0]] },
  kart7: { id: 'kart7', aiR: 12, name: 'Kart sur glace du Lac Blanc', width: 11, bankDeg: 0, bankRamp: 1, apron: 2, apronOuter: 2, wallGap: 3, infield: 12, lapEst: 42, lapCat: 'kart', speedGoal: 24, noLake: true, theme: 'ice', kart: true,
    surface: 'ice', gripK: 0.66, asph: [0xd5e2ee, 0xcbd9e6],          // pneus cloutés : un peu plus d'adhérence que le Lac Gelé des voitures (0,56)
    pal: { grass: [0xeef3f8, 0xe5ecf3], apron: 0xb8c4d0, talus: 0xdfe8f0, ground: 0xe6edf4, hills: [0xdfe7ef, 0xcfd9e3, 0xe8eef4, 0xc5d0dc], peaks: 1.7, snow: true, trees: 'snow' },
    segs: [['S', 181.721], ['A', 53.973, 18, 0], ['S', 115.641], ['A', 50.064, 24, 0], ['S', 90.046], ['A', 102.529, 18, 0], ['S', 59.318], ['A', -57.529, 14, 0], ['S', 96.056], ['A', 49.399, 28, 0], ['S', 88.211], ['A', 103.57, 20, 0], ['S', 55.175], ['A', -81.404, 16, 0], ['S', 63.314], ['A', 94.399, 14, 0], ['S', 74.764], ['A', 45, 22, 0]] }
});
const KART_TRACKS = ['kart3', 'kart4', 'kart5', 'kart6', 'kart7'];
for (const id of KART_TRACKS) {          // collines : positions données en segments, converties en fractions du tour (comme 05i-tracks4.js)
  const d = TRACKS[id], T = d.segs.reduce((a, q) => a + segLen(q), 0), u = (i, f) => ((segS(d, i, f) % T) + T) % T / T;
  if (d.hl) d.hills = d.hl.map(([i, f, h, w]) => [u(i, f), h, w / T]);
}
TRACK_ORDER.push(...KART_TRACKS);
for (const [id, n] of [['kart3', 20], ['kart4', 20], ['kart5', 18], ['kart6', 22], ['kart7', 16]]) TRACKS[id].field = n;          // plateau par défaut (lu par FIELD, 15c-rules.js) : pistes de 9 à 11 m
/* karting : uniquement des kartodromes (avant : + Trombone, ovale de nuit et circuit routier) ; tondeuses : plus d'ovale goudronné de 1,1 km */
if (DISC.kart) DISC.kart.tracks = ['kart1', 'kart2', ...KART_TRACKS];
if (DISC.mower) DISC.mower.tracks = DISC.mower.tracks.filter((t) => t !== 'short').concat(['kart3']);
CFG.career.venues.push(
  { id: 'vignes', name: 'Trophée des Vignes', track: 'kart3', laps: 9, sky: 'golden', weather: { rainP: 0.2, windMax: 3, temp: 23 }, grip: 1, wear: 1, mist: 1, pay: 0.9, pts: 1, note: 'Karting · bosses et virages en épingle entre les rangs de vigne' },
  { id: 'mouettes', name: 'Kart-Plage des Mouettes', track: 'kart4', laps: 10, sky: 'day', weather: { rainP: 0.1, windMax: 6, temp: 27 }, grip: 0.99, wear: 1, mist: 1, pay: 0.9, pts: 1, note: 'Karting au bord de la mer · longue ligne droite, palmiers' },
  { id: 'docksk', name: 'Nocturne des Docks', track: 'kart5', laps: 8, sky: 'night', weather: { rainP: 0.3, windMax: 4, temp: 17 }, grip: 1, wear: 1, mist: 1.05, pay: 0.95, pts: 1, note: 'Karting de nuit · angles droits entre les conteneurs', tone: 'night' },
  { id: 'valmont', name: 'Open International de Valmont', track: 'kart6', laps: 8, sky: 'day', weather: { rainP: 0.25, windMax: 4, temp: 21 }, grip: 1, wear: 1, mist: 1, pay: 1, pts: 1, note: 'Karting · le grand tracé international, courbes rapides' },
  { id: 'lacblanc', name: 'Glace du Lac Blanc', track: 'kart7', laps: 8, sky: 'grey', weather: { rainP: 0, windMax: 3, temp: -6 }, grip: 1, wear: 0.9, mist: 1.1, pay: 1, pts: 1, note: 'Karting sur glace · pneus cloutés, tout en glisse' }
);

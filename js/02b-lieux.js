'use strict';
/* =====================================================================
   2b. LIEUX : à chaque genre de lieu ses distances et ses équipements (docs/LIEUX.md)
   Avant : le premier rang du public était à 30 m derrière le mur sur les 71 circuits, au kartodrome comme au grand circuit ; le même
   portique à cinq feux, le même mur de béton à grillage et la même ligne jaune partout, même chez les tondeuses.
   Pour chaque genre :
     recul      distance entre le mur et le premier rang (m)
     rangs      [tribune principale, autres tribunes]
     demi       demi-longueur de la tribune principale (m), quand elle est seule sur sa ligne droite
     depart     ce qui marque la ligne : 'grand' (portique en dur) · 'treillis' (portique démontable) · 'leger' (petite arche de kartodrome)
                · 'gonflable' · 'banderole' (deux poteaux, une toile) · 'nacelle' (le poste du starter, sur le mur : ovales) · 'panneau' (le nom seul)
     mur        'beton' (panneaux) · 'bas' (muret de kartodrome) · 'bois' (clôture) · 'neige' (congère)
     grillage   'partout' · 'public' (devant les tribunes seulement) · 'non'
     jaune      ligne jaune au bord du bas-côté : les ovales en ont une, pas les autres
     mats       projecteurs toujours debout : 'stade' (pylônes) · 'rue' (lampadaires) ; sinon, des tours mobiles amenées pour une course de nuit (06b-night.js)
   ===================================================================== */
const Lieux = (() => {
  const G = {
    routier:   { recul: 12, rangs: [9, 5], demi: 240, depart: 'grand', mur: 'beton', grillage: 'partout' },
    campagne:  { recul: 13, rangs: [8, 5], demi: 130, depart: 'grand', mur: 'beton', grillage: 'public' },
    speedway:  { recul: 8, rangs: [9, 5], demi: 240, depart: 'nacelle', mur: 'beton', grillage: 'partout', jaune: true, mats: 'stade' },
    ovale:     { recul: 4.5, rangs: [9, 5], demi: 240, depart: 'nacelle', mur: 'beton', grillage: 'partout', jaune: true, mats: 'stade' },
    terre:     { recul: 5.5, rangs: [8, 5], demi: 240, depart: 'nacelle', mur: 'beton', grillage: 'partout', mats: 'stade' },
    foire:     { recul: 5.5, rangs: [7, 4], demi: 110, depart: 'nacelle', mur: 'beton', grillage: 'partout', mats: 'stade' },
    rue:       { recul: 4.5, rangs: [7, 5], demi: 110, depart: 'treillis', mur: 'beton', grillage: 'partout', mats: 'rue' },
    kart:      { recul: 5, rangs: [4, 3], demi: 60, depart: 'leger', mur: 'bas', grillage: 'non' },
    rx:        { recul: 9, rangs: [5, 4], demi: 45, depart: 'treillis', mur: 'beton', grillage: 'public' },
    glace:     { recul: 7, rangs: [4, 3], demi: 45, depart: 'gonflable', mur: 'neige', grillage: 'non' },
    event:     { recul: 9.5, rangs: [6, 4], demi: 50, depart: 'treillis', mur: 'beton', grillage: 'public', mats: 'stade' },
    salle:     { recul: 0, rangs: [0, 0], demi: 0, depart: 'leger', mur: 'bas', grillage: 'non' },
    arene:     { recul: 3.5, rangs: [9, 5], demi: 240, depart: 'panneau', mur: 'beton', grillage: 'partout', mats: 'stade' }
  };
  /* cas particuliers. zones : tribunes placées à la main, [début, fin, rangs, principale] ; aux kartodromes, elles tiennent entre le tableau
     des temps, la tente de départ et le club-house (15zo-karting.js, 05i-tracks4.js) */
  const KP = [[31, 75, 4, 1]], KA = [[-11, 12.5, 4, 1]];
  const ID = {
    lawn: { recul: 3.5, rangs: [3, 2], depart: 'banderole', mur: 'bois', grillage: 'non', mats: false },
    kart1: { zones: [[-11, 12.5, 4, 1], [34, 74, 4, 0]] }, kart2: { zones: KP }, kart3: { zones: KP }, kart4: { zones: KA }, kart5: { zones: KA }, kart6: { zones: [[-11, 12.5, 5, 1], [38, 98, 6, 0]] },
    kart7: { zones: KA, depart: 'gonflable', mur: 'neige' }, eight: { jaune: true }
  };
  const KART = new Set(['kart', 'kartpark']), RX = new Set(['rx', 'quarry', 'pins', 'ombre', 'sables']), RUE = new Set(['city', 'urban', 'port', 'riviera']), CAMP = new Set(['country', 'forest', 'alpine', 'ring', 'mount', 'gorge']);
  const hashId = (id) => { let h = 0; for (let k = 0; k < id.length; k++) h = (h * 31 + id.charCodeAt(k)) >>> 0; return h; };
  /* genre du lieu (§ 2.12 : « selon le genre du lieu ») */
  function genre(d, total) {
    const th = d.theme || '', id = d.lieuId || d.id || '', segs = d.segs || [], dirt = d.surface === 'dirt';
    if (d.salle) return 'salle';
    if (th === 'scrap' || th === 'stadium') return 'arene';
    if (th === 'foire' || th === 'fair') return 'foire';
    if (KART.has(th) || /^kart/.test(id)) return 'kart';
    if (RX.has(th) || /^rx/.test(id)) return 'rx';
    if (th === 'driftzone') return 'event';
    if (d.surface === 'ice') return 'glace';
    if (RUE.has(th) || id === 'remparts') return 'rue';
    const oval = !d.cross && !d.bridge && segs.length > 0 && segs.every((g) => g[0] !== 'A' || g[1] > 0);          // que des virages à gauche
    if (oval) return dirt ? (total < 1200 ? 'ovale' : 'terre') : total < 1300 ? 'ovale' : 'speedway';
    if (CAMP.has(th) || (th === 'hills' && d.terrain && hashId(id) & 1)) return 'campagne';
    return 'routier';
  }
  let last = null, key = '';
  /* fiche du lieu ; total : longueur du circuit */
  function fiche(d, total) {
    const k = d.id + '|' + d.theme + '|' + d.surface + '|' + Math.round(total); if (last && key === k && last.def === d) return last;
    const g = genre(d, total), F = Object.assign({ grillage: 'partout', jaune: false, mats: false }, G[g], ID[d.lieuId || d.id], { genre: g, def: d });
    if (d.surface === 'dirt') F.jaune = false;          // pas de peinture sur la terre
    key = k; return (last = F);
  }
  /* tribunes du circuit : [début, fin, rangs, principale]. L : celles que la piste propose (03-track.js) */
  function tribunes(F, L, halfL) {
    if (F.zones) return F.zones.map(([a, b, t, m]) => [Math.max(a, -halfL + 4), Math.min(b, halfL - 4), t, m]).filter((z) => z[1] - z[0] >= 12).concat(L.filter((z) => z[2] < 9).map(([a, b]) => [a, b, F.rangs[1], 0]));
    const seule = L.filter((z) => z[2] >= 9).length === 1;
    return L.map(([a, b, t]) => (t >= 9 ? [seule ? Math.max(a, -F.demi) : a, seule ? Math.min(b, F.demi) : b, F.rangs[0], 1] : [a, b, F.rangs[1], 0]));
  }
  return { genre, fiche, tribunes, GENRES: G };
})();

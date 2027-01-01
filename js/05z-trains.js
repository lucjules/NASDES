'use strict';
/* =====================================================================
   05z. TRAINS DE PNEUS : le stock limité du week-end de Grand Prix (docs/QUALIFICATIONS.md)
   - Ouvert au début des qualifications avec garage (15zzy-qualifs.js) : tant de trains par gomme, neufs. Chaque tour les use, et la
     course continue avec le même stock : un train de tendres économisé en Q2 sera neuf au départ.
   - Stock-car et camions (volet D, comme en vrai) : une allocation par course, ouverte au départ (Trains.openUS) même sans
     qualifications — des trains « prime » (la gomme de la série) et 1 ou 2 trains « option », plus tendres : plus d'adhérence,
     usure plus rapide (car._optTire, lu par carPerf et l'usure de 05-car.js). Quand l'allocation est épuisée, on remonte le
     train le moins usé du stock : gérer ses trains fait partie de la course.
   - Sans qualifications (ou dans les autres séries) il n'y a pas de stock : chaque train monté est neuf, comme avant.
   - G.tyreSets : [{ k : gomme (index COMP), w : usure 0..1, on : monté, opt : train option }] ; il ne concerne que le joueur.
   ===================================================================== */
const Trains = {
  reset(G) { G.tyreSets = null; G.tyreAlloc = null; },
  /* gommes sèches qui existent à cette époque, de la plus tendre à la plus dure */
  dry() { return Tyres.list().filter((k) => !Tyres.rain(k)); },          // gommes sèches de la discipline en cours (époques comprises, via Tyres.n)
  /* sprint : les qualifications sprint ont leur propre petit stock ; celui de la course est ouvert ensuite */
  open(G, sprint) {
    const L = this.dry(), n = L.length === 1 ? [3] : L.length === 2 ? [5, 3] : sprint ? [3, 3, 1] : [5, 2, 2];          // N-A7 : gomme unique = 3 trains, pas 6 tuiles identiques
    G.tyreSets = []; L.forEach((k, i) => { for (let j = 0; j < n[i]; j++) G.tyreSets.push({ k, w: 0, on: false }); });
    if (!Tyres.dry()) for (let j = 0; j < (L.length === 1 ? 2 : 3); j++) { G.tyreSets.push({ k: 3, w: 0, on: false }); if (Tyres.inter()) G.tyreSets.push({ k: 4, w: 0, on: false }); }          // pas de pneus pluie là où il n'y en a pas (électrique, terre)
  },
  of(G, k) { return (G.tyreSets || []).filter((s) => s.k === k && !s.opt).sort((a, b) => a.w - b.w); },
  /* allocation stock-car / camions : relais prévus + 1 train de réserve en prime, 1 train option (2 en course longue) ;
     les qualifications piochent dans la même allocation (15zzy-qualifs.js ne la rouvre pas) */
  us(G) { const D = G.curDisc; return !!(D && (D.id === 'stock' || D.id === 'truck') && !G.special && !G.netRun && !(typeof Duo !== 'undefined' && Duo.on) && RaceK.wear > 0); },
  openUS(G) {
    if (!this.us(G) || G.tyreSets) return false;
    const prime = Math.max(2, Math.min(9, (RaceK.stints | 0) + 1)), opt = RaceK.stints >= 3 ? 2 : 1;
    G.tyreSets = [];
    for (let j = 0; j < prime; j++) G.tyreSets.push({ k: 1, w: 0, on: false });
    for (let j = 0; j < opt; j++) G.tyreSets.push({ k: 1, w: 0, on: false, opt: true });
    if (!Tyres.dry()) for (let j = 0; j < 2; j++) G.tyreSets.push({ k: 3, w: 0, on: false });          // pluie : hors allocation, comme en vrai
    G.tyreAlloc = { prime, opt };
    return true;
  },
  /* trains encore neufs (compteur affiché au MFD et avant la course) : { prime, opt } ou null sans allocation */
  left(G) {
    if (!G.tyreAlloc || !G.tyreSets) return null;
    const neuf = (opt) => G.tyreSets.filter((s) => !s.on && !!s.opt === opt && s.k === 1 && s.w < 0.005).length;
    return { prime: neuf(false), opt: neuf(true), primeTot: G.tyreAlloc.prime, optTot: G.tyreAlloc.opt };
  },
  /* le train démonté garde l'usure de la voiture */
  stow(G) { const s = (G.tyreSets || []).find((x) => x.on), p = G.player; if (s) { s.w = Math.max(s.w, Math.min(1, p.tire || 0)); s.on = false; } },
  /* monter un train : le moins usé de la gomme k, ou le train donné ; rend l'usure de départ (0 : neuf) */
  mount(G, c, k, set) {
    if (c !== G.player || !G.tyreSets) return 0;
    this.stow(G); const s = set || this.of(G, k)[0]; if (!s) return 0;
    s.on = true; c._optTire = !!s.opt; return s.w;
  },
  /* monter un train option (le moins usé) ; rend son usure, ou null s'il n'en reste pas de montable */
  mountOpt(G, c) {
    if (c !== G.player || !G.tyreSets) return null;
    const s = G.tyreSets.filter((x) => x.opt && !x.on).sort((a, b) => a.w - b.w)[0]; if (!s) return null;
    this.stow(G); s.on = true; c._optTire = true; return s.w;
  },
  /* « neuf » ou l'usure du meilleur train de cette gomme ; '' sans stock */
  state(G, k) { const s = this.of(G, k).filter((x) => !x.on)[0]; return s ? (s.w < 0.005 ? T('neuf') : Math.max(1, Math.round(s.w * 100)) + ' %') : ''; }
};

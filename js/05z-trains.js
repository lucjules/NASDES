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
  state(G, k) { const s = this.of(G, k).filter((x) => !x.on)[0]; return s ? (s.w < 0.005 ? T('neuf') : fmtPct(Math.max(1, s.w * 100))) : ''; },
  /* ---------- allocation des adversaires (stock-car/camions) : même allocation que le joueur ----------
     Avant : train prime neuf illimité à chaque arrêt, et la moitié du plateau montait un train option gratuit
     dans le dernier tiers. Maintenant chaque IA a ses trains (c._sets, usure gardée quand on démonte), un plan
     d'utilisation de l'option selon sa stratégie, et remonte le train le moins usé quand l'allocation est épuisée. */
  aiOpen(G, c) {
    c._sets = null; c._optPlan = null; c._optUsed = false;
    if (!this.us(G) || c === G.player || !c.ai) return false;
    const prime = Math.max(2, Math.min(9, (RaceK.stints | 0) + 1)), opt = RaceK.stints >= 3 ? 2 : 1;
    c._sets = [];
    for (let j = 0; j < prime; j++) c._sets.push({ w: 0, on: j === 0, opt: false });          // le train de départ compte dans l'allocation
    for (let j = 0; j < opt; j++) c._sets.push({ w: 0, on: false, opt: true });
    /* plan option : tôt (undercut, agressifs), au milieu (profiter d'une neutralisation), tard (fin de course),
       ou gardé jusqu'au bout (économes : il peut rester inutilisé, c'est le risque du plan) */
    const h = ((c.idx * 53 + 7) % 10) / 10, st = c.ai.strat;
    c._optPlan = st === 'early' || (c.ai.aggr > 0.72 && h < 0.6) ? 'early'
      : st === 'save' ? (h < 0.5 ? 'keep' : 'late')
      : st === 'late' ? 'late'
      : h < 0.3 ? 'mid' : h < 0.75 ? 'late' : 'early';
    return true;
  },
  aiLeft(c) {
    if (!c._sets) return null;
    const neuf = (opt) => c._sets.filter((s) => !s.on && !!s.opt === opt && s.w < 0.005).length;
    return { prime: neuf(false), opt: neuf(true), plan: c._optPlan };
  },
  /* l'IA veut-elle son train option à cet arrêt ? left : tours restants, yellow : sous neutralisation */
  aiWantOpt(G, c, left, yellow) {
    if (!c._sets || c._optUsed && !c._sets.some((s) => s.opt && !s.on && s.w < 0.005)) return false;
    if (!c._sets.some((s) => s.opt && !s.on)) return false;
    const frac = left / Math.max(1, G.race.laps);
    switch (c._optPlan) {
      case 'early': return true;                                            // premier arrêt : on attaque tout de suite
      case 'mid': return yellow || frac < 0.55;                             // neutralisation ou mi-course passée
      case 'keep': return frac < 0.16 || (yellow && frac < 0.3);            // gardé pour le sprint final
      default: return frac < 0.35;                                          // 'late' : dernier tiers
    }
  },
  /* monter un train chez une IA : option si le plan le dit, sinon prime le moins usé (neuf d'abord, puis
     « scrubbed ») ; rend l'usure de départ du train monté. two : arrêt 2 pneus, on garde le train. */
  aiMount(G, c, left, yellow, two, wearBefore) {
    if (!c._sets) return null;
    if (two) { const on = c._sets.find((s) => s.on); if (on) on.w = Math.max(on.w, Math.min(1, (wearBefore != null ? wearBefore : c.tire) || 0)); return null; }
    const cur = c._sets.find((s) => s.on); if (cur) { cur.w = Math.max(cur.w, Math.min(1, (wearBefore != null ? wearBefore : c.tire) || 0)); cur.on = false; }
    const wantOpt = this.aiWantOpt(G, c, left, yellow);
    let pool = c._sets.filter((s) => !s.on && !!s.opt === wantOpt).sort((a, b) => a.w - b.w);
    if (!pool.length) pool = c._sets.filter((s) => !s.on).sort((a, b) => a.w - b.w);
    const s = pool[0]; if (!s) return null;
    s.on = true; c._optTire = !!s.opt; if (s.opt) c._optUsed = true;
    return s.w;
  }
};

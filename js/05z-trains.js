'use strict';
/* =====================================================================
   05z. TRAINS DE PNEUS : le stock limité du week-end de Grand Prix (docs/QUALIFICATIONS.md)
   - Ouvert au début des qualifications avec garage (15zzy-qualifs.js) : tant de trains par gomme, neufs. Chaque tour les use, et la
     course continue avec le même stock : un train de tendres économisé en Q2 sera neuf au départ.
   - Sans qualifications (ou dans les autres séries) il n'y a pas de stock : chaque train monté est neuf, comme avant.
   - G.tyreSets : [{ k : gomme (index COMP), w : usure 0..1, on : monté }] ; il ne concerne que le joueur.
   ===================================================================== */
const Trains = {
  reset(G) { G.tyreSets = null; },
  /* gommes sèches qui existent à cette époque, de la plus tendre à la plus dure */
  dry() { return Tyres.list().filter((k) => !Tyres.rain(k)); },          // gommes sèches de la discipline en cours (époques comprises, via Tyres.n)
  /* sprint : les qualifications sprint ont leur propre petit stock ; celui de la course est ouvert ensuite */
  open(G, sprint) {
    const L = this.dry(), n = L.length === 1 ? [3] : L.length === 2 ? [5, 3] : sprint ? [3, 3, 1] : [5, 2, 2];          // N-A7 : gomme unique = 3 trains, pas 6 tuiles identiques
    G.tyreSets = []; L.forEach((k, i) => { for (let j = 0; j < n[i]; j++) G.tyreSets.push({ k, w: 0, on: false }); });
    if (!Tyres.dry()) for (let j = 0; j < (L.length === 1 ? 2 : 3); j++) { G.tyreSets.push({ k: 3, w: 0, on: false }); if (Tyres.inter()) G.tyreSets.push({ k: 4, w: 0, on: false }); }          // pas de pneus pluie là où il n'y en a pas (électrique, terre)
  },
  of(G, k) { return (G.tyreSets || []).filter((s) => s.k === k).sort((a, b) => a.w - b.w); },
  /* le train démonté garde l'usure de la voiture */
  stow(G) { const s = (G.tyreSets || []).find((x) => x.on), p = G.player; if (s) { s.w = Math.max(s.w, Math.min(1, p.tire || 0)); s.on = false; } },
  /* monter un train : le moins usé de la gomme k, ou le train donné ; rend l'usure de départ (0 : neuf) */
  mount(G, c, k, set) {
    if (c !== G.player || !G.tyreSets) return 0;
    this.stow(G); const s = set || this.of(G, k)[0]; if (!s) return 0;
    s.on = true; return s.w;
  },
  /* « neuf » ou l'usure du meilleur train de cette gomme ; '' sans stock */
  state(G, k) { const s = this.of(G, k).filter((x) => !x.on)[0]; return s ? (s.w < 0.005 ? T('neuf') : Math.max(1, Math.round(s.w * 100)) + ' %') : ''; }
};

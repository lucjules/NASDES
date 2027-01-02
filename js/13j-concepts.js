'use strict';
/* =====================================================================
   Audit 8, lot A2 · Concept de voiture par écurie
   Avant, en course rapide, les 20 voitures étaient identiques ; en carrière, une note par écurie faisait varier les quatre valeurs
   ensemble : la voiture la plus rapide l'était partout. Maintenant, chaque écurie a sa voiture, avec deux qualités et un défaut
   choisis parmi quatre axes :
   - v  : ligne droite (vitesse de pointe) ;
   - hs : virages rapides (appui aérodynamique, qui ne compte qu'à haute vitesse) ; dans les catégories qui n'ont presque pas
          d'appui (karting, stock-cars, camions, terre…), freinage et entrée de virage ;
   - ls : virages lents (adhérence mécanique), avec un peu de freinage ;
   - tr : sorties de virage (accélération).
   Une qualité vaut +1 cran, le défaut −1 cran. La voiture standard (celle du joueur en course rapide) a +0,25 cran partout : sur
   un circuit moyen de la catégorie, toutes se valent ; selon le circuit, l'ordre change. Un cran vaut à peu près 0,5 % du tour
   optimal, quel que soit l'axe : les valeurs de CONCEPT_KD sont mesurées par tools/audit/concepts.js (--calib).
   (Essayé : +0,7 et −1,4 pour que la voiture standard soit la voiture de base ; un défaut aussi fort coûtait plus que deux
   qualités ne rapportaient sur les ovales, où un axe compte presque seul.)
   ===================================================================== */
const CONCEPT_AX = {
  v: { n: 'Ligne droite', t: 'en ligne droite' },
  hs: { n: 'Virages rapides', t: 'dans les virages rapides', n0: 'Freinage', t0: 'au freinage' },
  ls: { n: 'Virages lents', t: 'dans les virages lents' },
  tr: { n: 'Sorties de virage', t: 'en sortie de virage' }
};
/* sept concepts pour sept écuries : chaque axe est une qualité 3 ou 4 fois, un défaut 1 ou 2 fois */
const CONCEPTS = [
  { id: 'moteur', name: 'Moteur', p: ['v', 'tr'], m: 'hs' },
  { id: 'trainee', name: 'Faible traînée', p: ['v', 'hs'], m: 'ls' },
  { id: 'appui', name: 'Gros appui', p: ['hs', 'ls'], m: 'v' },
  { id: 'agile', name: 'Agile', p: ['ls', 'tr'], m: 'v' },
  { id: 'meca', name: 'Mécanique', p: ['v', 'ls'], m: 'hs' },
  { id: 'motri', name: 'Motricité', p: ['hs', 'tr'], m: 'ls' },
  { id: 'chassis', name: 'Châssis', p: ['hs', 'ls'], m: 'tr' }
];
/* écart d'un cran plein, avant le réglage par catégorie : vitesse de pointe, appui (part de l'appui de la catégorie, au moins
   CONCEPT_K.hsMin), adhérence mécanique, accélération ; sans appui, l'axe hs joue sur le freinage et un peu d'adhérence */
const CONCEPT_K = { v: 0.017, hs: 0.19, hsMin: 0.055, ls: 0.035, tr: 0.058, br0: 0.06, g0: 0.02 };
/* réglage par catégorie (tools/audit/concepts.js --calib) : même effet moyen sur le tour pour chaque axe, 0,5 % par cran ;
   std : crans de la voiture standard, pour qu'elle vaille la moyenne des concepts (un défaut coûte un peu plus qu'une qualité ne rapporte) */
const CONCEPT_KD = {          // remesuré le 2 janvier 2027, après la nouvelle conduite (docs/CONDUITE.md)
  stock: { v: 1.1, hs: 0.76, ls: 0.5, tr: 1.07, std: 0.222 }, truck: { v: 1.81, hs: 0.66, ls: 0.41, tr: 1.23, std: 0.225 }, dirt: { v: 1.36, hs: 0.7, ls: 0.42, tr: 1.48, std: 0.224 },
  retro: { v: 1.55, hs: 0.67, ls: 0.43, tr: 1.31, std: 0.226 }, hyper: { v: 1.03, hs: 1.13, ls: 0.61, tr: 0.76, std: 0.234 }, late: { v: 1.08, hs: 0.81, ls: 0.48, tr: 1.26, std: 0.231 },
  sprint: { v: 1.99, hs: 1.17, ls: 0.4, tr: 1.47, std: 0.218 }, indy: { v: 0.98, hs: 0.52, ls: 1.35, tr: 0.89, std: 0.207 }, gt: { v: 1.29, hs: 1.54, ls: 0.52, tr: 0.71, std: 0.233 },
  gp: { v: 0.94, hs: 0.64, ls: 0.77, tr: 0.67, std: 0.227 }, proto: { v: 1.03, hs: 1.22, ls: 0.65, tr: 0.75, std: 0.234 }, kart: { v: 0.92, hs: 0.88, ls: 0.55, tr: 1.12, std: 0.231 },
  rx: { v: 2.26, hs: 0.55, ls: 0.43, tr: 1.04, std: 0.221 }, fe: { v: 1.56, hs: 1.72, ls: 0.49, tr: 0.69, std: 0.227 }, midget: { v: 0.95, hs: 0.81, ls: 0.48, tr: 1.76, std: 0.225 },
  legends: { v: 1.27, hs: 0.79, ls: 0.47, tr: 1.11, std: 0.23 }, smod: { v: 1.27, hs: 0.72, ls: 0.54, tr: 1.44, std: 0.228 }, freg: { v: 0.81, hs: 1.98, ls: 0.62, tr: 0.81, std: 0.233 },
  fesp: { v: 1.1, hs: 0.85, ls: 0.64, tr: 0.68, std: 0.23 }, tour: { v: 0.99, hs: 0.9, ls: 0.59, tr: 0.79, std: 0.232 }, heavy: { v: 0.46, hs: 1.76, ls: 1.1, tr: 1.7, std: 0.225 }
};
/* catégories sans concept : leur intérêt est ailleurs (démolition, glisse, engins de foire) */
const CONCEPT_OFF = new Set(['derby', 'drift', 'mower', 'monster']);
const Concept = (() => {
  const UP = 1, DOWN = -1, STD = 0.25, OWN = -3;          // OWN : la voiture de ton écurie, faite du moteur et du châssis choisis (13p-moteurs.js)
  const boss = () => { const c = Game.root && Game.root.career; return Motoriste.on(c) ? c : null; };
  const cache = new Map();
  /* écurie → concept : dans l'ordre en course rapide (seed 0), mélangé par la graine de la carrière (chaque carrière a ses voitures).
     Lot A3 : 11 écuries (15 en course rapide) pour 7 concepts ; les écuries vont par blocs de 7 (b), chacun avec tous les concepts,
     donc deux écuries partagent parfois la même idée (comme une écurie cliente) */
  function perm(seed, b) {
    seed = seed | 0; b = b | 0; const key = seed * 8 + b; if (cache.has(key)) return cache.get(key);
    const n = CONCEPTS.length, p = CONCEPTS.map((_, i) => (i + 3 * b) % n);
    if (seed) { const r = mulberry32(((seed ^ 0x5a17c0de) + b * 0x9e3779b9) >>> 0 || 1); for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; } }
    cache.set(key, p); return p;
  }
  const forTeam = (ti, seed) => (ti >= 0 && Meta.team(ti) ? Meta.team(ti).cpt >= 0 || Meta.team(ti).cpt === OWN ? Meta.team(ti).cpt /* audit 8 (lot G) : la voiture que le patron a choisie */ : perm(seed, Math.floor(ti / CONCEPTS.length))[ti % CONCEPTS.length] : -1);
  function steps(ci) {
    const s = { v: 0, hs: 0, ls: 0, tr: 0 }, C = CONCEPTS[ci]; if (!C) return s;
    for (const k of C.p) s[k] += UP; s[C.m] += DOWN; return s;
  }
  const on = (disc) => !CONCEPT_OFF.has(disc);
  const noAero = (disc) => !(typeof AERO_OF !== 'undefined' && Epoques.aero(disc) >= 0.1);          // moins de 0,1 : l'appui ne se sent pas (et un défaut le ramènerait à zéro)
  /* applique le concept ci aux caractéristiques de la voiture, APRÈS la discipline (applyDiscipline) : car.P.aero y est posé */
  function apply(car, ci, disc) {
    car.cpt = -1; if (!car.P) return;
    if (ci === OWN) { const c = boss(); if (c) { car.cpt = OWN; Motoriste.apply(car, c, disc); return; } ci = -2; }
    if (!on(disc)) return;
    if (ci === -2) { car.cpt = -2; applySteps(car.P, stdSteps(disc), disc); return; }          // voiture standard : équilibrée
    if (!CONCEPTS[ci]) return;
    car.cpt = ci; applySteps(car.P, steps(ci), disc);
  }
  /* voiture standard : +0,25 cran partout, ajusté par catégorie (std, mesuré par le banc) pour valoir la moyenne des concepts */
  const stdSteps = (disc) => { const x = CONCEPT_KD[disc] && CONCEPT_KD[disc].std != null ? CONCEPT_KD[disc].std : STD; return { v: x, hs: x, ls: x, tr: x }; };
  /* s : crans par axe (le banc s'en sert pour mesurer un axe seul) */
  function applySteps(P, s, disc) {
    const K = CONCEPT_K, D = CONCEPT_KD[disc] || {}, f = (k) => s[k] * (D[k] || 1);
    if (s.v) P.vMax *= 1 + K.v * f('v');
    if (s.tr) P.accel *= 1 + K.tr * f('tr');
    if (s.ls) {          // adhérence mécanique : tout le virage, et moins d'appui pour que les virages rapides n'en profitent pas (aeroF à 252 km/h)
      const e = K.ls * f('ls'), a = P.aero || 0;
      P.grip *= 1 + e; P.brake *= 1 + 0.5 * e;
      if (!noAero(disc)) P.aero = Math.max(0, ((1 + 0.67 * a) / (1 + e) - 1) / 0.67);
    }
    if (s.hs) {
      if (noAero(disc)) { P.brake *= 1 + K.br0 * f('hs'); P.grip *= 1 + K.g0 * f('hs'); }
      else {          // appui : les virages rapides ; l'adhérence de base compense la perte des virages lents (aeroF vers 80 km/h : x² − 0,33 ≈ −0,23)
        const a = P.aero || 0, a2 = Math.max(0, a + f('hs') * Math.max(K.hsMin, K.hs * Epoques.aero(disc)));
        P.grip *= 1 + 0.23 * (a2 - a); P.aero = a2;
      }
    }
  }
  const axName = (k, disc) => T(noAero(disc) && CONCEPT_AX[k].n0 ? CONCEPT_AX[k].n0 : CONCEPT_AX[k].n);
  const axText = (k, disc) => T(noAero(disc) && CONCEPT_AX[k].t0 ? CONCEPT_AX[k].t0 : CONCEPT_AX[k].t);
  /* « forte en ligne droite et en sortie de virage, faible dans les virages rapides » */
  function text(ci, disc) {
    if (ci === OWN) return boss() ? Motoriste.text(boss()) : '';
    if (ci === -2 && on(disc)) return T('équilibrée, sans point fort ni point faible');
    const C = CONCEPTS[ci]; if (!C || !on(disc)) return '';
    return T('forte {a} et {b}, faible {c}', { a: axText(C.p[0], disc), b: axText(C.p[1], disc), c: axText(C.m, disc) });
  }
  /* petite fiche : qualités en vert, défaut en rouge */
  function chips(ci, disc) {
    if (ci === OWN) return boss() ? Motoriste.chips(boss(), disc) : '';
    if (ci === -2 && on(disc)) return '<span class="cpt"><b>' + escH(T('Équilibrée')) + '</b></span>';
    const C = CONCEPTS[ci]; if (!C || !on(disc)) return '';
    return '<span class="cpt">' + C.p.map((k) => '<b class="cptp">+ ' + escH(axName(k, disc)) + '</b>').join(' ') + ' <b class="cptm">− ' + escH(axName(C.m, disc)) + '</b></span>';
  }
  const name = (ci) => (ci === OWN && boss() ? Motoriste.name(boss()) : CONCEPTS[ci] ? T(CONCEPTS[ci].name) : T('Standard'));
  return { UP, DOWN, STD, OWN, perm, forTeam, steps, stdSteps, apply, applySteps, text, chips, name, axName, axText, on, noAero };
})();

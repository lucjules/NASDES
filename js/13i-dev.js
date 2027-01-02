'use strict';
/* =====================================================================
   9p. DÉVELOPPEMENT DE LA VOITURE, ADAPTÉ À CHAQUE CATÉGORIE (finitions, chantier 8) — logique pure, sans DOM.
   UNE SEULE LISTE DE PIÈCES (docs/CARRIERE.md, « La voiture ») : départements (clé : 'aero', 'engine'…), améliorations de base ('u:tires'…)
   et innovations ('t:en1'…). Chaque pièce se paie une fois, à la commande (points de développement pour un pilote sous contrat, euros
   pour un patron ou une histoire), puis avance jour après jour (13o-temps.js) jusqu'à sa date de fin. Une pièce de département peut
   décevoir au montage : elle repart alors pour quelques jours. Les niveaux restent rangés dans c.rd, c.up et c.tech.
   Les départements et leur poids dépendent de la catégorie :
   - karting : un atelier, moteur et châssis, deux pièces à la fois, montage sûr ;
   - terre, drift : atelier simple (moteur, châssis, parfois fiabilité), deux pièces à la fois ;
   - ovales (stock-car, late models, camions… façon NASCAR) : châssis d'abord (le moteur compte, l'aéro moins), trois pièces,
     « packages » imposés par la fédération chaque saison ;
   - monoplaces (formule régionale, électrique, Indy) : bureau d'études à trois départements, trois pièces ;
   - Grand Prix : usine complète à quatre départements (aéro, châssis, moteur, fiabilité), quatre pièces, fabrication plus longue,
     montage plus risqué, nouveau règlement chaque saison ;
   - GT, endurance, hypercars : quatre départements, balance de performance.
   Niveau de l'usine : plus de points et des montages plus sûrs. Les écuries rivales développent aussi (leur force monte pendant la
   saison, et la rumeur arrive dans tes messages). Les niveaux des départements restent dans c.rd (aero, engine, chassis, rel) :
   les carrières d'avant gardent leurs gains.
   ===================================================================== */
const DEV_DEPTS = {
  aero: { name: 'Aérodynamique', fx: 'Adhérence en virage et freinage' },
  chassis: { name: 'Châssis', fx: 'Tenue de route, usure des pneus et solidité' },
  engine: { name: 'Moteur', fx: 'Vitesse de pointe et accélération' },
  rel: { name: 'Fiabilité', fx: 'Solidité, usure et montages plus sûrs' }
};
/* profils : départements, pièces en parallèle (une de plus que slots), manches de fabrication, risque au montage, niveau d'usine maximal, règlements,
   poids de chaque département (k), adhérence apportée par le châssis, rythme de développement des rivaux (rv) */
const DEV_PROF = {
  kart: { lab: 'Atelier', depts: ['engine', 'chassis'], slots: 1, fab: 0, risk: 0, fac: 2, regs: null, k: { chassis: 1.1 }, chGrip: 0.05, rv: 0.5, desc: 'Un petit atelier : deux améliorations à la fois, vite prêtes.' },
  dirt: { lab: 'Atelier', depts: ['engine', 'chassis', 'rel'], slots: 1, fab: 1, risk: 0.08, fac: 3, regs: null, k: { chassis: 1.1 }, chGrip: 0.05, rv: 0.6, desc: 'Moteur et châssis d\'abord : sur la terre, la voiture doit glisser sans casser.' },
  drift: { lab: 'Atelier', depts: ['engine', 'chassis'], slots: 1, fab: 0, risk: 0.05, fac: 2, regs: null, k: {}, chGrip: 0.06, rv: 0.5, desc: 'Puissance et angle : deux améliorations à la fois.' },
  heavy: { lab: 'Atelier', depts: ['engine', 'chassis', 'rel'], slots: 1, fab: 1, risk: 0.1, fac: 3, regs: null, k: { engine: 1.1 }, chGrip: 0.05, rv: 0.7, desc: 'Cinq tonnes à relancer et à arrêter : du couple, des freins bien refroidis, et un moteur qui tient.' },
  oval: { lab: 'Atelier course', depts: ['chassis', 'engine', 'aero', 'rel'], slots: 2, fab: 1, risk: 0.12, fac: 4, regs: 'oval', k: { chassis: 1.25, aero: 0.8 }, chGrip: 0.05, rv: 0.8, desc: 'Sur les ovales : le châssis fait la différence, le moteur suit, l\'aéro est encadrée par les « packages » de la fédération.' },
  formula: { lab: 'Bureau d\'études', depts: ['aero', 'engine', 'chassis'], slots: 2, fab: 1, risk: 0.16, fac: 4, regs: 'formula', k: { aero: 1.1 }, chGrip: 0.02, rv: 1, desc: 'Trois améliorations à la fois : l\'aéro compte beaucoup.' },
  f1: { lab: 'Usine', depts: ['aero', 'chassis', 'engine', 'rel'], slots: 3, fab: 1, risk: 0.2, fac: 5, regs: 'f1', k: { aero: 1.25 }, chGrip: 0.02, rv: 1.3, desc: 'L\'usine complète : quatre améliorations à la fois, plus longues à fabriquer et parfois décevantes en piste. Un nouveau règlement chaque saison.' },
  road: { lab: 'Bureau d\'études', depts: ['aero', 'chassis', 'engine', 'rel'], slots: 2, fab: 1, risk: 0.15, fac: 4, regs: 'road', k: {}, chGrip: 0.03, rv: 1, desc: 'Trois améliorations à la fois ; la balance de performance rattrape les voitures trop en avance.' }
};
/* pièces : un nom par niveau (1 à 8) et par département, selon la famille */
const DEV_PARTS = {
  kart: { engine: ['Carburateur', 'Échappement', 'Allumage', 'Rapport de chaîne', 'Admission', 'Embrayage', 'Préparation moteur', 'Moteur préparé'],
    chassis: ['Pneus plus tendres', 'Réglage de voie', 'Châssis plus souple', 'Moyeux', 'Siège ajusté', 'Barre de torsion', 'Pare-chocs', 'Châssis neuf'] },
  dirt: { engine: ['Carburateur', 'Échappement', 'Arbre à cames', 'Admission', 'Allumage', 'Refroidissement', 'Culasse', 'Moteur de course'],
    chassis: ['Ressorts', 'Amortisseurs', 'Décalage des roues', 'Barre de torsion', 'Allègement', 'Arceau', 'Pneus terre', 'Châssis neuf'],
    rel: ['Filtre à air', 'Radiateur', 'Transmission', 'Roulements', 'Durites', 'Câblage', 'Pompe à huile', 'Moteur endurance'] },
  drift: { engine: ['Turbo', 'Échappement', 'Cartographie', 'Embrayage', 'Admission', 'Refroidissement', 'Différentiel', 'Moteur gonflé'],
    chassis: ['Angle de braquage', 'Amortisseurs', 'Frein à main', 'Carrossage', 'Barre antiroulis', 'Allègement', 'Pneus arrière', 'Châssis neuf'] },
  heavy: { engine: ['Injection', 'Turbo', 'Cartographie', 'Échangeur d\'air', 'Échappement', 'Admission', 'Culasse', 'Moteur gonflé'],
    chassis: ['Freins refroidis à l\'eau', 'Amortisseurs', 'Barre antiroulis', 'Répartition des masses', 'Pont bloqué', 'Direction', 'Allègement', 'Châssis neuf'],
    rel: ['Radiateur', 'Pompe à eau', 'Embrayage renforcé', 'Transmission', 'Durites', 'Pompe à huile', 'Roulements', 'Moteur endurance'] },
  oval: { chassis: ['Châssis de short track', 'Amortisseurs', 'Barre antiroulis', 'Ressorts de piste', 'Géométrie asymétrique', 'Freins de short track', 'Allègement', 'Châssis de superspeedway'],
    engine: ['Culasse', 'Arbre à cames', 'Admission', 'Échappement', 'Allumage', 'Refroidissement', 'Lubrification', 'Moteur de qualification'],
    aero: ['Becquet', 'Carrosserie lissée', 'Bas de caisse', 'Nez profilé', 'Rétroviseurs profilés', 'Lunette arrière', 'Jupes', 'Package de superspeedway'],
    rel: ['Radiateur', 'Pompe à huile', 'Transmission', 'Roulements', 'Freins renforcés', 'Durites', 'Câblage', 'Moteur endurance'] },
  formula: { aero: ['Aileron avant', 'Aileron arrière', 'Fond plat', 'Diffuseur', 'Dérives', 'Pontons', 'Écopes', 'Paquet aéro'],
    engine: ['Cartographie', 'Admission', 'Échappement', 'Refroidissement', 'Électronique', 'Allumage', 'Boîte de vitesses', 'Moteur révisé'],
    chassis: ['Suspension', 'Amortisseurs', 'Freins', 'Direction', 'Rigidité', 'Allègement', 'Géométrie', 'Châssis évolution'] },
  f1: { aero: ['Aileron avant', 'Fond plat', 'Diffuseur', 'Pontons', 'Aileron arrière basse traînée', 'Bords du fond', 'Écopes de freins', 'Paquet aéro complet'],
    chassis: ['Suspension avant', 'Rigidité de la coque', 'Allègement', 'Suspension arrière', 'Freins', 'Répartition des masses', 'Direction', 'Châssis évolution B'],
    engine: ['Cartographie', 'Récupération d\'énergie', 'Turbo', 'Injection', 'Batterie plus légère', 'Combustion', 'Refroidissement', 'Moteur spécification 2'],
    rel: ['Boîte de vitesses renforcée', 'Refroidissement des freins', 'Câblage', 'Hydraulique', 'Capteurs', 'Pompe à carburant', 'Joints', 'Banc d\'endurance'] },
  road: { aero: ['Lame avant', 'Aileron arrière', 'Diffuseur', 'Fond plat', 'Ouïes', 'Canards', 'Rétroviseurs', 'Kit aéro'],
    chassis: ['Amortisseurs', 'Freins', 'Barre antiroulis', 'Suspension', 'Allègement', 'Rigidité', 'Direction', 'Châssis évolution'],
    engine: ['Cartographie', 'Admission', 'Échappement', 'Refroidissement', 'Hybride', 'Boîte de vitesses', 'Injection', 'Moteur évolution'],
    rel: ['Freins endurance', 'Radiateurs', 'Boîte de vitesses', 'Phares de nuit', 'Transmission', 'Câblage', 'Hydraulique', 'Spécification 24 heures'] }
};
/* règlements de début de saison (une famille par profil) ; fx : part des niveaux perdue ; block : département sans pièce cette saison ;
   pts : diviseur du prix des pièces de la saison ; tr : les écarts entre écuries se resserrent ; bop : le département le plus avancé perd un niveau */
const DEV_REGS = {
  f1: [
    { id: 'aero', name: 'Nouveau règlement aérodynamique', desc: 'Les évolutions aéro de l\'an dernier ne servent plus qu\'à moitié : tout le plateau repart presque de zéro en aéro.', fx: { aero: 0.5 }, tr: 0.5 },
    { id: 'freeze', name: 'Moteurs gelés', desc: 'Aucune amélioration du moteur cette saison : il faut trouver du temps ailleurs.', block: 'engine' },
    { id: 'cap', name: 'Plafond budgétaire abaissé', desc: 'Les améliorations coûtent 25 % de plus cette saison, pour tout le monde.', pts: 0.8 },
    { id: 'stable', name: 'Règlement stable', desc: 'Rien ne change : les écuries les mieux organisées prennent le large.' }
  ],
  oval: [
    { id: 'package', name: 'Nouveau package aéro', desc: 'Moins d\'appui pour tout le monde : les évolutions aéro perdent la moitié de leur effet.', fx: { aero: 0.5 }, tr: 0.6 },
    { id: 'nextgen', name: 'Voiture nouvelle génération', desc: 'Un châssis commun à tout le plateau : la moitié des évolutions châssis est perdue et les écarts se resserrent.', fx: { chassis: 0.5 }, tr: 0.4 },
    { id: 'spacer', name: 'Moteurs bridés', desc: 'Une bride d\'admission pour tous : pas d\'amélioration du moteur cette saison.', block: 'engine' },
    { id: 'stable', name: 'Règlement stable', desc: 'Même voiture que l\'an dernier : le travail de l\'atelier paie.' }
  ],
  formula: [
    { id: 'car', name: 'Nouvelle monoplace', desc: 'Le châssis change : la moitié des évolutions châssis est perdue.', fx: { chassis: 0.5 }, tr: 0.5 },
    { id: 'aero', name: 'Aéro simplifiée', desc: 'Moins d\'appui pour suivre de près : un quart des évolutions aéro est perdu.', fx: { aero: 0.25 }, tr: 0.7 },
    { id: 'stable', name: 'Règlement stable', desc: 'Rien ne change cette saison.' }
  ],
  road: [
    { id: 'bop', name: 'Balance de performance', desc: 'Les commissaires équilibrent les voitures : ton département le plus avancé perd un niveau.', bop: true, tr: 0.5 },
    { id: 'aero', name: 'Aéro limitée', desc: 'Un quart des évolutions aéro est perdu pour tout le monde.', fx: { aero: 0.25 }, tr: 0.7 },
    { id: 'stable', name: 'Règlement stable', desc: 'Rien ne change cette saison.' }
  ]
};
const DEV_FAC_PRICE = 3000;          // prix d'un niveau d'usine (× niveau visé × paie de la division × économie de la catégorie)

/* une pièce pour une seule voiture (pilote-patron) : étude plus courte, fabrication plus rapide, mais deux pièces séparées coûtent plus cher
   qu'une série de deux ; mood : ce qu'en pensent le pilote servi et l'autre */
const DEV_ONE = { pts: 0.6, fab: 1, cost: 0.65, mood: [4, -7] };

/* pièces hors départements : leur nom, et le rayon de la page Voiture où elles se rangent */
const DEV_UP = { engine: 'Moteur plus puissant', tires: 'Pneus et suspensions', body: 'Carrosserie renforcée', crew: 'Équipe aux stands' };
const DEV_GROUPS = [
  { id: 'engine', name: 'Moteur', d: 'engine', u: 'engine', b: 0 }, { id: 'grip', name: 'Tenue de route', d: 'aero', u: 'tires', b: 1 },
  { id: 'body', name: 'Châssis et carrosserie', d: 'chassis', u: 'body', b: 2 }, { id: 'rel', name: 'Fiabilité et stands', d: 'rel', u: 'crew', b: 3 }
];

const Dev = (() => {
  const C = CFG.career;
  const profId = (cat) => {
    if (!cat) return null; if (cat === 'derby' || cat === 'mower' || cat === 'monster') return 'dirt';
    if (cat === 'kart') return 'kart'; if (cat === 'gp') return 'f1'; if (cat === 'drift' || cat === 'heavy') return cat;
    if (cat === 'indy' || cat === 'fe' || cat === 'freg' || cat === 'fesp') return 'formula';
    const f = typeof famOf === 'function' ? famOf(cat) : 'oval';
    return f === 'dirt' ? 'dirt' : f === 'road' ? 'road' : 'oval';
  };
  const prof = (c) => { const id = c ? profId(c.cat) : null; return id ? Object.assign({ id }, DEV_PROF[id]) : null; };
  const on = (c) => !!(c && c.rd && prof(c));
  const pay = (c) => (C.divs[c.div] || C.divs[0]).pay;
  const kOf = (P, d) => (P && P.k && P.k[d] != null ? P.k[d] : 1);
  const partName = (c, d, lv) => { const P = prof(c), L = (DEV_PARTS[P ? P.id : 'oval'] || DEV_PARTS.oval)[d] || DEV_PARTS.f1[d] || []; return L[clamp(lv - 1, 0, L.length - 1)] || DEV_DEPTS[d].name; };
  /* l'usine : achetée par le joueur s'il est propriétaire de son écurie (ou dans l'histoire), sinon celle de son écurie (selon sa force) */
  const ownFac = (c) => !Pilote.on(c) || !!c.owner || Patron.on(c);          // audit 8 (lot G) : le pilote-patron a son usine
  const facLv = (c) => { const P = prof(c); if (!P) return 0; if (ownFac(c)) return clamp((c.rd.fac | 0) - (c.rd.fw ? 1 : 0), 0, P.fac); const tr = c.tr && c.tr[c.team] != null ? c.tr[c.team] : 0.5; return clamp(Math.round(tr * P.fac), 0, P.fac); };
  const facPrice = (c) => Patron.on(c) ? Patron.facPrice(c) : Math.round(DEV_FAC_PRICE * ((c.rd.fac | 0) + 1) * pay(c) * ecoOf(c) / 50) * 50;
  /* ce que l'usine, le directeur technique et le règlement font gagner sur le prix des pièces de département */
  const ptsMul = (c) => (1 + 0.15 * facLv(c)) * (1 + 0.25 * (c.staff ? c.staff.tech | 0 : 0)) * (1 - (typeof Inter !== 'undefined' ? Inter.prep(c) : 0)) * (c.rd.reg && c.rd.reg.s === c.season && regOf(c) && regOf(c).pts ? regOf(c).pts : 1);
  const regOf = (c) => { const P = prof(c); if (!P || !P.regs || !c.rd.reg) return null; return DEV_REGS[P.regs].find((r) => r.id === c.rd.reg.id) || null; };
  const blocked = (c, d) => { const r = regOf(c); return !!(r && c.rd.reg.s === c.season && r.block === d); };
  /* niveau de la prochaine pièce : au-dessus de la mieux équipée des deux voitures */
  const top = (c, d) => Math.max(c.rd[d] | 0, Patron.on(c) ? c.boss.rd2[d] | 0 : 0), next = (c, d) => top(c, d) + 1;
  const gap = (c, d) => (Patron.on(c) ? (c.rd[d] | 0) - (c.boss.rd2[d] | 0) : 0);          // > 0 : ta voiture est en avance ; < 0 : l'autre
  const canOne = (c) => { const P = prof(c); return !!P && P.slots > 1 && Patron.on(c); };          // un petit atelier fait la même pièce pour les deux
  const R50 = (x) => Math.max(50, Math.round(x / 50) * 50);
  const pts = (c) => Argent.pilot(c);          // sous contrat : l'écurie paie en points de développement ; sinon, en euros
  const jobs = (c) => (c.rd.proj = c.rd.proj || []), job = (c, key) => jobs(c).find((p) => p.d === key) || null;
  const slots = (c) => { const P = prof(c); return P ? P.slots + 1 : 2; };          // pièces en préparation en même temps
  const upOf = (key) => (key[1] === ':' && key[0] === 'u' ? key.slice(2) : ''), techOf = (key) => (key[1] === ':' && key[0] === 't' ? key.slice(2) : '');
  const chance = (c) => { const P = prof(c); if (!P) return 1; return clamp(1 - P.risk + 0.04 * facLv(c) + 0.03 * (c.rd.rel | 0) + (Argent.hasMech(c) ? 0.06 : 0), 0.5, P.risk > 0 ? 0.97 : 1); };
  const fabOf = (c, d) => { const P = prof(c); return P ? P.fab + (P.id === 'f1' && d === 'aero' ? 1 : 0) : 0; };          // Grand Prix : les pièces aéro passent aussi par la soufflerie
  /* prix d'une pièce : en points (pilote sous contrat) ou en euros. w : pour une seule voiture (patron) */
  function price(c, key, w) { const p = price0(c, key, w), k = pts(c) ? 1 : Passe.partK(c); return k === 1 ? p : R50(p * k); }          // enfant de mécano : pièces moins chères
  function price0(c, key, w) {
    const u = upOf(key), t = techOf(key);
    if (u) return pts(c) ? Argent.upCost(c.up[u]) : R50(upgradePrice(u, Math.min(c.up[u] | 0, CFG.eco.maxLevel - 1)) * ecoOf(c));
    if (t) { const n = Career4.node(c, t).t; return pts(c) ? 12 * n : Patron.on(c) ? R50(Patron.W(c) * PATRON_K.tech * n) : R50(2000 * n * pay(c) * ecoOf(c)); }
    const n = next(c, key), k = (w ? DEV_ONE.pts : 1) / ptsMul(c);
    if (pts(c)) return Math.max(5, Math.round(15 * n * k));
    if (Patron.on(c)) return R50(Patron.W(c) * PATRON_K.part * n * k) + Patron.fabPrice(c, key, w);
    return R50((2.2 * RD_BUDGET[2] * k + 250) * n * pay(c) * ecoOf(c));
  }
  /* durée en jours : à peu près une à deux courses, selon la pièce et le calendrier de la catégorie */
  function days(c, key, w) {
    const u = upOf(key), t = techOf(key), g = Temps.gap(c);
    const x = u ? (c.up[u] ? 0.35 + 0.1 * c.up[u] : 8 / g) /* la première est montée avant la première course */ : t ? 0.5 + 0.15 * Career4.node(c, t).t : (0.5 + 0.1 * next(c, key) + 0.3 * fabOf(c, key)) * (w ? 0.75 : 1);
    return Math.max(3, Math.round(g * x * (1 - 0.06 * (c.staff ? c.staff.tech | 0 : 0)) * Argent.speed(c)));
  }
  /* état d'un département : 'max' · 'run' (en préparation) · 'block' (règlement) · 'full' (plus de place) · 'gap' (une voiture en avance :
     l'autre doit d'abord recevoir la pièce) · 'ok' */
  function deptState(c, d) {
    const P = prof(c); if (!P || !P.depts.includes(d)) return 'off';
    if (job(c, d)) return 'run'; const full = jobs(c).length >= slots(c);
    if (gap(c, d)) return full ? 'full' : 'gap';
    if ((c.rd[d] | 0) >= RD_MAX) return 'max';
    if (blocked(c, d)) return 'block';
    return full ? 'full' : 'ok';
  }
  const cash = (c, n) => (pts(c) ? Pilote.dcOf(c).dev.pts >= n : c.money >= n);
  /* état d'une pièce quelconque : ceux d'un département, plus 'lock' (il faut d'abord une autre pièce), 'cash' (pas de quoi payer) et 'cap'
     (plafond de dépenses du patron) */
  function state(c, key, w) {
    const u = upOf(key), t = techOf(key); let st;
    if (job(c, key)) return 'run';
    if (u) st = !Argent.upsOf(c).includes(u) ? 'off' : (c.up[u] | 0) >= CFG.eco.maxLevel ? 'max' : 'ok';
    else if (t) st = Career4.owned(c).includes(t) ? 'max' : Career4.techOpen(c, t) ? 'ok' : 'lock';
    else st = deptState(c, key);
    if (st !== 'ok' && st !== 'gap') return st;
    if (jobs(c).length >= slots(c)) return 'full';
    const n = st === 'gap' ? Patron.fabPrice(c, key, 1) : price(c, key, w);
    return !cash(c, n) ? 'cash' : !Patron.fits(c, n) ? 'cap' : st;
  }
  function charge(c, key, n) {
    if (pts(c)) { const v = Pilote.dcOf(c).dev; v.pts -= n; v.spent += n; } else { c.money -= n; Inter.book(c, upOf(key) ? 'garage' : 'rd', n); }
  }
  /* commande d'une pièce, payée tout de suite. o.w : 0, la pièce des deux voitures ; 1, celle que tu conduis ; 2, l'autre. o.br : la voie choisie au niveau 3 */
  function start(c, key, o) {
    const w = o && canOne(c) && DEV_DEPTS[key] ? o.w | 0 : 0; if (state(c, key, w) !== 'ok') return false;
    const n = price(c, key, w), l = days(c, key, w), p = { d: key, l, n: l, k: n, tries: 0 };
    if (w) { p.w = w; Patron.mood(c, DEV_ONE.mood[0], w - 1); Patron.mood(c, DEV_ONE.mood[1], 2 - w); }
    if (upOf(key) && (c.up[upOf(key)] | 0) === 2) p.br = o && o.br === 2 ? 2 : 1;
    charge(c, key, n); if (DEV_DEPTS[key]) c.rd.focus = key; jobs(c).push(p); return true;
  }
  /* la même pièce pour l'autre voiture : rien à étudier, montage sûr */
  function copy(c, d) {
    if (state(c, d) !== 'gap') return false; const k = Patron.fabPrice(c, d, 1), l = Math.max(3, Math.round(Temps.gap(c) * 0.6));
    charge(c, d, k); const w = gap(c, d) > 0 ? 2 : 1; jobs(c).push({ d, l, n: l, k, tries: 0, w, cp: 1 }); Patron.mood(c, 3, w - 1); return true;
  }
  /* abandon : la part du travail qui reste à faire est rendue */
  const back = (p) => Math.round((p.k || 0) * clamp(p.l / Math.max(1, p.n), 0, 1));
  function stop(c, key) { const i = jobs(c).findIndex((p) => p.d === key); if (i < 0) return false; charge(c, key, -back(c.rd.proj[i])); c.rd.proj.splice(i, 1); return true; }
  /* payer des heures supplémentaires : la moitié des jours qui restent ; une pièce décevante est réparée en deux jours. Une fois par pièce */
  const rushPrice = (c, p) => Argent.round((Patron.on(c) ? Patron.W(c) * 0.12 : 0.05 * Argent.ref(c)) * (p.tries ? 0.8 : 1));
  const canRush = (c, p) => !!p && !p.r && p.l > 2;
  function rush(c, key) {
    const p = job(c, key); if (!canRush(c, p)) return false; const n = rushPrice(c, p); if (c.money < n || !Patron.fits(c, n)) return false;
    c.money -= n; Inter.book(c, Patron.on(c) ? 'rd' : 'perso', n); p.l = p.tries ? 2 : Math.ceil(p.l / 2); p.r = 1; return true;
  }
  /* nom d'une pièce : la prochaine de sa ligne, ou celle qui se prépare */
  function rawName(c, key) {
    const u = upOf(key), t = techOf(key), p = job(c, key); return u ? DEV_UP[u] : t ? Career4.node(c, t).name : partName(c, key, p && p.cp ? top(c, key) : next(c, key));
  }
  const nameOf = (c, key) => T(rawName(c, key)) + (upOf(key) ? ' ' + Math.min(CFG.eco.maxLevel, (c.up[upOf(key)] | 0) + 1) : '');
  /* ce que la pièce change sur la piste, en mots de tous les jours */
  /* ce que la voiture de l'écurie fait d'un km/h gagné : sa qualité, son défaut, et la fiche du modèle (05sx-fiche.js) multiplient la vitesse de pointe */
  function carV(c, D) {
    const P = { vMax: 1, accel: 1, grip: 1, brake: 1, aero: 0, pwr: 0, tau: 1, yaw: 1, drop: 1, wear: 1, armor: 1, kerb: 1 }, q = { P, kind: D.body || 'stock' };
    if (c.team != null) Concept.apply(q, Concept.forTeam(c.dc ? c.dc.team : c.team, c.seed), D.id);
    q.mdl = Modeles.mine(Game, q.kind); Fiche.apply(q, Game, D.id); return P.vMax;
  }
  function fxOf(c, key) {
    const u = upOf(key), t = techOf(key), B = CFG.carBase, D = catDisc(c), kv = D && D.k ? D.k.vMax * ((Real.factors(D.id) || { v: 1 }).v) * carV(c, D) : 1, out = []; let v = 0, a = 0, g = 0, b = 0, w = 0, d = 0, s = 0, f = 0, x = 0;
    if (u) { const E = CFG.eco.up[u]; v = (E.vMax || 0) * kv; a = (E.accel || 0) / B.accel; g = (E.grip || 0) / B.grip; b = (E.brake || 0) / B.brake; w = E.wear || 0; d = E.armor || 0; s = E.stop || 0; }
    else if (t) { const q = Career4.node(c, t).fx; v = (q.vMax || 0) * B.vMax * kv; a = q.accel || 0; g = q.grip || 0; b = q.brake || 0; w = -(q.wear || 0); d = -(q.armor || 0); f = -(q.fuelK || 0); x = q.draftK || 0; if (q.pitK) s = -q.pitK * CFG.pit.base; }
    else { const o = {}; o[key] = 1; const q = bonusOf(c, o, { eng: 0 }); v = q.vMax * kv; a = q.accel / B.accel; g = q.grip / B.grip; b = q.brake / B.brake; w = q.wear; d = q.armor; }
    const n1 = (y) => { const z = Math.abs(y) < 0.95 ? Math.max(0.1, Math.round(y * 10) / 10) : Math.round(y * 10) / 10; return I18N.lang === 'en' ? String(z) : String(z).replace('.', ','); };
    if (v > 0) { const mph = typeof Game !== 'undefined' && Game.profile && Game.profile.opt.units; out.push(mph ? T('+{n} mph en pointe', { n: n1(v * 2.23694) }) : T('+{n} km/h en pointe', { n: n1(v * 3.6) })); } if (a > 0) out.push(T('+{n} % d\'accélération', { n: n1(a * 100) })); if (g > 0) out.push(T('+{n} % d\'adhérence', { n: n1(g * 100) }));
    if (b > 0) out.push(T('+{n} % de freinage', { n: n1(b * 100) })); if (w > 0) out.push(T('−{n} % d\'usure des pneus', { n: n1(w * 100) })); if (d > 0) out.push(T('−{n} % de dégâts', { n: n1(d * 100) }));
    if (f > 0) out.push(T('−{n} % de carburant', { n: n1(f * 100) })); if (x > 0) out.push(T('+{n} % d\'aspiration', { n: n1(x * 100) })); if (s > 0) out.push(T('arrêts au stand {n} s plus courts', { n: n1(s) }));
    return out;
  }
  /* les rayons de la page Voiture : dans chacun, la pièce suivante de chaque ligne */
  function shelves(c) {
    const P = prof(c); if (!P) return [];
    return DEV_GROUPS.map((q) => {
      const L = []; if (P.depts.includes(q.d)) L.push(q.d); if (Argent.upsOf(c).includes(q.u)) L.push('u:' + q.u);
      const run = jobs(c).map((p) => techOf(p.d)).filter((id) => id && (TECH.find((n) => n.id === id) || {}).br === q.b)[0], n = run || (TECH.find((x) => x.br === q.b && !Career4.owned(c).includes(x.id)) || {}).id;
      if (n) L.push('t:' + n); if (q.b === 2 && !Career4.owned(c).includes('sig') && Career4.techOpen(c, 'sig')) L.push('t:sig');
      return { q, L };
    }).filter((x) => x.L.length);
  }
  const lvOf = (c, key) => { const u = upOf(key), t = techOf(key); return u ? (c.up[u] | 0) / CFG.eco.maxLevel : t ? Career4.node(c, t).t / 5 : (c.rd[key] | 0) / RD_MAX; };
  /* l'écurie choisit seule : la ligne la plus en retard, la priorité du pilote d'abord. Si les points manquent pour elle, on attend */
  function auto(c) {
    const rank = (k) => lvOf(c, k) * (upOf(k) ? 0.5 : 1);          // une amélioration de base se sent deux fois plus en piste : elle passe avant
    const pr = Argent.PRIO[c.prio | 0] || Argent.PRIO[0], out = [];
    for (let i = 0; i < 6 && jobs(c).length < slots(c); i++) {
      const L = shelves(c).reduce((a, x) => a.concat(x.L), []).filter((k) => ['ok', 'cash', 'gap'].includes(state(c, k))).sort((a, b) => rank(a) - rank(b) - (pr.k ? (a === pr.d || a === 'u:' + pr.k ? 0.25 : 0) - (b === pr.d || b === 'u:' + pr.k ? 0.25 : 0) : 0));
      if (!L.length || !(start(c, L[0], { br: L[0] === 'u:body' && Career2.useless(c, 'pass') ? 2 : 1 }) || copy(c, L[0]))) break; out.push(L[0]);          // la voie « Aéro » ne sert qu'à l'aspiration : ailleurs, le blindage
    }
    return out;
  }
  /* bonus de la voiture : niveaux des départements × poids de la catégorie (k = 1 : exactement la R&D d'avant) */
  function bonus(c) {
    if (Patron.on(c)) { const o = Object.assign({}, c.rd); for (const d in DEV_DEPTS) o[d] = Math.min(c.rd[d] | 0, c.boss.rd2[d] | 0); return bonusOf(c, o, c.staff); }          // ce que les deux voitures ont en commun ; le reste : extra
    return bonusOf(c, c.rd, c.staff || { eng: 0 });
  }
  /* pilote-patron : ce qu'une seule voiture a en plus (s : 0, la tienne ; 1, l'autre) */
  const extra = (c, s) => { const o = {}; for (const d in DEV_DEPTS) o[d] = Math.max(0, gap(c, d) * (s ? -1 : 1)); return bonusOf(c, o, { eng: 0 }); };
  function bonusOf(c, r, s) {
    const P = prof(c), k = (d) => kOf(P, d);
    const ae = (r.aero | 0) * k('aero'), en = (r.engine | 0) * k('engine'), ch = (r.chassis | 0) * k('chassis'), re = (r.rel | 0) * k('rel'), cg = P ? P.chGrip : 0;
    return { vMax: 0.25 * en, accel: 0.12 * en, grip: 0.12 * ae + cg * ch, brake: 0.1 * ae, armor: 0.015 * ch + 0.012 * re, wear: 0.015 * ch + 0.012 * re + 0.03 * (s.eng | 0), fragile: Math.max(0.55, 1 - 0.06 * re) };          // volet C : le département Fiabilité réduit enfin la casse moteur
  }
  const mail = (c, subj, body, p, info) => { if (typeof Career2 !== 'undefined' && c.inbox) Career2.mail(c, '{lab}', subj, body, Object.assign({ lab: prof(c).lab }, p || {}), info); };
  /* un jour passe (13o-temps.js) : chaque pièce avance ; renvoie celles qui arrivent : { k: 'ok' | 'fail', d, name, fx } */
  function day(c) {
    const out = []; if (!on(c)) return out; const rng = mulberry32(((c.seed ^ (c.season * 7919 + c.round * 131 + c.t.d * 2399 + 17)) >>> 0) || 1);
    for (const p of jobs(c).slice()) {
      if (--p.l > 0) continue; const u = upOf(p.d), t = techOf(p.d), name = nameOf(c, p.d), part = rawName(c, p.d), fx = fxOf(c, p.d), two = Patron.on(c), x = rng();
      if (DEV_DEPTS[p.d] && !p.cp && x >= chance(c) + 0.15 * p.tries) {          // décevante : on garde l'essentiel du travail
        p.tries++; p.l = Math.max(2, Math.ceil(p.n * 0.35)); delete p.r; out.push({ k: 'fail', d: p.d, name });
        mail(c, 'Amélioration décevante : {part}', 'En piste, elle ne donne pas ce que prévoyaient les calculs : elle repart à l\'atelier pour {n} jours. Tu peux payer une réparation express.', { part, n: p.l }, true); continue;
      }
      if (u) { c.up[u] = Math.min(CFG.eco.maxLevel, (c.up[u] | 0) + 1); if (c.up[u] >= 3 && !c.br[u]) c.br[u] = p.br || 1; }
      else if (t) { const L = c.tech[c.cat] = c.tech[c.cat] || []; if (!L.includes(t)) L.push(t); }
      else { const lv = Math.min(RD_MAX, p.cp ? top(c, p.d) : next(c, p.d)); if (p.w !== 2) c.rd[p.d] = lv; if (two && p.w !== 1) c.boss.rd2[p.d] = lv; if (two && !p.cp) Patron.dis(c, 'part'); }
      c.rd.proj = jobs(c).filter((q) => q !== p); if (!c.rd.made || c.rd.made.s !== c.season) c.rd.made = { s: c.season, n: 0 }; if (++c.rd.made.n >= 8) c.techCapHit = true;
      out.push({ k: 'ok', d: p.d, name, fx });
      if (p.w) mail(c, 'Nouvelle amélioration : {part}', 'Montée sur la voiture de {m} : {fx}.', { part, m: Patron.drv(c, p.w - 1).name, fx: p.d }, true);
      else mail(c, 'Nouvelle amélioration : {part}', 'Montée sur la voiture : {fx}.', { part, fx: p.d }, true);
    }
    return out;
  }
  const made = (c) => (c.rd.made && c.rd.made.s === c.season ? c.rd.made.n : 0);
  /* après une course : les écuries rivales développent aussi */
  function race(c) { const P = prof(c); if (P) rivals(c, P, mulberry32(((c.seed ^ (c.season * 7919 + c.round * 131 + 17)) >>> 0) || 1)); }
  /* les rivaux développent aussi : leur force monte un peu à chaque manche (ton écurie, c'est toi qui la fais progresser) */
  function rivals(c, P, rng) {
    if (!Array.isArray(c.tr)) return; let best = -1, bi = -1;
    for (let i = 0; i < c.tr.length; i++) {
      if (i === c.team || !TEAMS[i]) continue;
      const stack = ['engine', 'tires', 'body', 'crew'].reduce((a, k) => a + ((c.up && c.up[k]) | 0), 0) + ['aero', 'engine', 'chassis', 'rel'].reduce((a, k) => a + (c.rd[k] | 0), 0), g = P.rv * 0.0025 * (0.5 + TEAMS[i].base) * rng() * (1 + 0.25 * Math.min(1, made(c) / 8) + 0.45 * Math.min(1, stack / 24))          /* développement rival symétrique à l'empilement total du joueur (C39 v3) : +45 % de croissance à 24 niveaux cumulés */ * (typeof Inter !== 'undefined' && Inter.on(c) && Inter.left(c) === 1 ? 1 - Inter.aiPrep(c, i) : 1); c.tr[i] = Math.min(0.97, c.tr[i] + g);          // audit 8 (lot J) : en saison d'annonce, chaque écurie prépare aussi la suivante
      if (g > best) { best = g; bi = i; }
    }
    if (bi >= 0 && c.round % 3 === 1 && P.depts.length > 1) {
      const d = P.depts[Math.floor(rng() * P.depts.length)], lv = 1 + Math.floor(rng() * 6);
      mail(c, 'Rumeur du paddock', '{team} a apporté une évolution ({part}). Leur voiture semble plus rapide.', { team: TEAMS[bi].name, part: partName(c, d, lv) }, true);
    }
  }
  /* nouvelle saison : règlement de la fédération (selon la catégorie). gs : la saison vue par l'intersaison (13k-intersaison.js) ; en
     carrière de pilote, les grands changements (pertes d'acquis, écarts resserrés) n'arrivent plus qu'avec une nouvelle génération,
     annoncée une saison à l'avance (avant : tirés au sort chaque année, « aéro limitée » quatre fois en cinq saisons) ; les autres
     années, seulement de petites règles (gel, plafond, balance) */
  function season(c, gs) {
    const P = prof(c); Local.season(c); if (!P) return null;          // l'hiver suffit à finir un chantier
    if (!P.regs || (gs && gs.kind === 'gen')) { c.rd.reg = null; if (gs && gs.kind === 'gen') for (const p of jobs(c).slice()) if (DEV_DEPTS[p.d]) stop(c, p.d); return null; }
    const rng = mulberry32(((c.seed ^ (c.season * 104729 + 3)) >>> 0) || 1), L0 = DEV_REGS[P.regs], L = gs ? L0.filter((x) => !x.fx) : L0, r = L[Math.floor(rng() * L.length)];
    c.rd.reg = { s: c.season, id: r.id };
    for (const q of Patron.on(c) ? [c.rd, c.boss.rd2] : [c.rd]) {          // les deux voitures d'un pilote-patron
      if (r.fx) for (const d in r.fx) q[d] = Math.max(0, (q[d] | 0) - Math.floor((q[d] | 0) * r.fx[d] + 0.5));
      if (r.bop) { let bd = null; for (const d of P.depts) if (!bd || (q[d] | 0) > (q[bd] | 0)) bd = d; if (bd && q[bd] > 0) q[bd]--; }
    }
    if (r.block) stop(c, r.block);
    if (r.tr && Array.isArray(c.tr) && !gs) c.tr = c.tr.map((x) => clamp(0.6 + (x - 0.6) * r.tr, 0.15, 0.97));
    mail(c, 'Règlement {s} : {name}', r.desc, { s: c.season, name: r.name });
    return r;
  }
  function buyFac(c) {
    const P = prof(c); if (!P || !ownFac(c) || c.rd.fw || (c.rd.fac | 0) >= P.fac) return false;          // un chantier à la fois
    const k = facPrice(c); if (c.money < k) return false;
    if (!Patron.fits(c, k)) return false;          // plafond de dépenses de la saison
    c.money -= k; if (Patron.on(c)) Inter.book(c, 'fac', k); c.rd.fac = (c.rd.fac | 0) + 1; if (Patron.on(c)) Local.start(c); return true;          // la place sert quand les travaux sont finis (13s-local.js)
  }
  /* sauvegarde : pièces en cours (au plus 5), usine, règlement */
  function san(r, o) {
    o.rel = Math.round(clamp(typeof r.rel === 'number' && isFinite(r.rel) ? r.rel : 0, 0, RD_MAX));
    o.fac = Math.round(clamp(typeof r.fac === 'number' && isFinite(r.fac) ? r.fac : 0, 0, 5)); Local.san(r, o);
    /* pièces en cours ; celles d'avant les dates (étude en %, fabrication en manches) reçoivent les jours qui leur restaient */
    const I = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.round(clamp(v, a, b)) : d), OK = (d) => typeof d === 'string' && (!!DEV_DEPTS[d] || (d.slice(0, 2) === 'u:' && !!DEV_UP[d.slice(2)]) || (d.slice(0, 2) === 't:' && TECH.some((n) => n.id === d.slice(2)))), seen = {};
    o.proj = Array.isArray(r.proj) ? r.proj.filter((p) => p && typeof p === 'object' && OK(p.d) && !seen[p.d] && (seen[p.d] = 1)).slice(0, 5).map((p) => {
      const old = p.l == null, n = old ? 20 : I(p.n, 1, 400, 20), l = old ? (p.ph === 'f' ? 5 : Math.max(3, Math.round(20 * (1 - clamp((+p.pts || 0) / Math.max(1, +p.n || 45), 0, 1))))) : I(p.l, 1, 400, n), w = p.w === 1 || p.w === 2 ? p.w : 0;
      return Object.assign({ d: p.d, l: Math.min(l, n), n, k: old ? 0 : I(p.k, 0, 1e9, 0), tries: I(p.tries, 0, 99, 0) }, w ? { w } : null, w && p.cp === 1 ? { cp: 1 } : null, p.br === 1 || p.br === 2 ? { br: p.br } : null, p.r === 1 ? { r: 1 } : null);
    }) : [];
    if (r.made && typeof r.made === 'object') o.made = { s: I(r.made.s, 1, 999, 1), n: I(r.made.n, 0, 999, 0) };
    o.reg = r.reg && typeof r.reg === 'object' && typeof r.reg.id === 'string' ? { s: Math.round(clamp(+r.reg.s || 1, 1, 999)), id: r.reg.id.slice(0, 12) } : null;
    return o;
  }
  return { prof, profId, on, partName, nameOf, fxOf, facLv, facPrice, ownFac, chance, price, days, pts, jobs, job, slots, state, shelves, lvOf, auto, back, rushPrice, canRush, rush, day, made, next, top, gap, canOne, start, copy, stop, bonus, extra, race, season, buyFac, regOf, blocked, ptsMul, san };
})();

/* nouvelle saison : le règlement tombe juste après le passage à la saison suivante ; Career.endSeason appelle Dev.season (audit 8,
   lot J : l'ancienne surcouche de Career.endSeason est retirée) */

Object.assign(I18N.en, { '+{n} mph en pointe': '+{n} mph top speed' });          // B40

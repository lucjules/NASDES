'use strict';
/* =====================================================================
   9p. DÉVELOPPEMENT DE LA VOITURE, ADAPTÉ À CHAQUE CATÉGORIE (finitions, chantier 8) — logique pure, sans DOM.
   Remplace la R&D d'avant (un programme « prioritaire » qui montait tout seul) par des PROJETS :
   recherche (points de R&D) → fabrication (une ou deux manches, payée par l'écurie) → montage (une chance de réussite).
   Les départements et leur poids dépendent de la catégorie :
   - karting : un atelier, moteur et châssis, un projet à la fois, montage immédiat et sûr ;
   - terre, drift : atelier simple (moteur, châssis, parfois fiabilité), un projet à la fois ;
   - ovales (stock-car, late models, camions… façon NASCAR) : châssis d'abord (le moteur compte, l'aéro moins), deux projets,
     « packages » imposés par la fédération chaque saison ;
   - monoplaces (formule régionale, électrique, Indy) : bureau d'études à trois départements, deux projets ;
   - Grand Prix : usine complète à quatre départements (aéro, châssis, moteur, fiabilité), trois projets, fabrication plus longue,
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
/* profils : départements, projets en parallèle, manches de fabrication, risque au montage, niveau d'usine maximal, règlements,
   poids de chaque département (k), adhérence apportée par le châssis, rythme de développement des rivaux (rv) */
const DEV_PROF = {
  kart: { lab: 'Atelier', depts: ['engine', 'chassis'], slots: 1, fab: 0, risk: 0, fac: 2, regs: null, k: { chassis: 1.1 }, chGrip: 0.05, rv: 0.5, desc: 'Un atelier tout simple : une pièce à la fois, montée tout de suite.' },
  dirt: { lab: 'Atelier', depts: ['engine', 'chassis', 'rel'], slots: 1, fab: 1, risk: 0.08, fac: 3, regs: null, k: { chassis: 1.1 }, chGrip: 0.05, rv: 0.6, desc: 'Moteur et châssis d\'abord : sur la terre, la voiture doit glisser sans casser.' },
  drift: { lab: 'Atelier', depts: ['engine', 'chassis'], slots: 1, fab: 0, risk: 0.05, fac: 2, regs: null, k: {}, chGrip: 0.06, rv: 0.5, desc: 'Puissance et angle : un projet à la fois.' },
  heavy: { lab: 'Atelier', depts: ['engine', 'chassis', 'rel'], slots: 1, fab: 1, risk: 0.1, fac: 3, regs: null, k: { engine: 1.1 }, chGrip: 0.05, rv: 0.7, desc: 'Cinq tonnes à relancer et à arrêter : du couple, des freins bien refroidis, et un moteur qui tient.' },
  oval: { lab: 'Atelier course', depts: ['chassis', 'engine', 'aero', 'rel'], slots: 2, fab: 1, risk: 0.12, fac: 4, regs: 'oval', k: { chassis: 1.25, aero: 0.8 }, chGrip: 0.05, rv: 0.8, desc: 'Sur les ovales : le châssis fait la différence, le moteur suit, l\'aéro est encadrée par les « packages » de la fédération.' },
  formula: { lab: 'Bureau d\'études', depts: ['aero', 'engine', 'chassis'], slots: 2, fab: 1, risk: 0.16, fac: 4, regs: 'formula', k: { aero: 1.1 }, chGrip: 0.02, rv: 1, desc: 'Trois départements, deux projets en même temps : l\'aéro compte beaucoup.' },
  f1: { lab: 'Usine', depts: ['aero', 'chassis', 'engine', 'rel'], slots: 3, fab: 1, risk: 0.2, fac: 5, regs: 'f1', k: { aero: 1.25 }, chGrip: 0.02, rv: 1.3, desc: 'L\'usine complète : quatre départements, trois projets, des pièces longues à fabriquer et parfois décevantes en piste. Un nouveau règlement chaque saison.' },
  road: { lab: 'Bureau d\'études', depts: ['aero', 'chassis', 'engine', 'rel'], slots: 2, fab: 1, risk: 0.15, fac: 4, regs: 'road', k: {}, chGrip: 0.03, rv: 1, desc: 'Quatre départements, deux projets ; la balance de performance rattrape les voitures trop en avance.' }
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
/* règlements de début de saison (une famille par profil) ; fx : part des niveaux perdue ; block : département sans projet cette saison ;
   pts : points de R&D de la saison ; tr : les écarts entre écuries se resserrent ; bop : le département le plus avancé perd un niveau */
const DEV_REGS = {
  f1: [
    { id: 'aero', name: 'Nouveau règlement aérodynamique', desc: 'Les évolutions aéro de l\'an dernier ne servent plus qu\'à moitié : tout le plateau repart presque de zéro en aéro.', fx: { aero: 0.5 }, tr: 0.5 },
    { id: 'freeze', name: 'Moteurs gelés', desc: 'Aucun projet moteur cette saison : il faut trouver du temps ailleurs.', block: 'engine' },
    { id: 'cap', name: 'Plafond budgétaire abaissé', desc: '20 % de points de R&D en moins cette saison, pour tout le monde.', pts: 0.8 },
    { id: 'stable', name: 'Règlement stable', desc: 'Rien ne change : les écuries les mieux organisées prennent le large.' }
  ],
  oval: [
    { id: 'package', name: 'Nouveau package aéro', desc: 'Moins d\'appui pour tout le monde : les évolutions aéro perdent la moitié de leur effet.', fx: { aero: 0.5 }, tr: 0.6 },
    { id: 'nextgen', name: 'Voiture nouvelle génération', desc: 'Un châssis commun à tout le plateau : la moitié des évolutions châssis est perdue et les écarts se resserrent.', fx: { chassis: 0.5 }, tr: 0.4 },
    { id: 'spacer', name: 'Moteurs bridés', desc: 'Une bride d\'admission pour tous : pas de projet moteur cette saison.', block: 'engine' },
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

const Dev = (() => {
  const C = CFG.career;
  const profId = (cat) => {
    if (!cat || cat === 'derby' || cat === 'mower' || cat === 'monster') return null;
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
  const facLv = (c) => { const P = prof(c); if (!P) return 0; if (ownFac(c)) return clamp(c.rd.fac | 0, 0, P.fac); const tr = c.tr && c.tr[c.team] != null ? c.tr[c.team] : 0.5; return clamp(Math.round(tr * P.fac), 0, P.fac); };
  const facPrice = (c) => Patron.on(c) ? Patron.facPrice(c) : Math.round(DEV_FAC_PRICE * ((c.rd.fac | 0) + 1) * pay(c) * ecoOf(c) / 50) * 50;
  const ptsMul = (c) => (1 + 0.15 * facLv(c)) * (c.rd.reg && c.rd.reg.s === c.season && regOf(c) && regOf(c).pts ? regOf(c).pts : 1);
  const regOf = (c) => { const P = prof(c); if (!P || !P.regs || !c.rd.reg) return null; return DEV_REGS[P.regs].find((r) => r.id === c.rd.reg.id) || null; };
  const blocked = (c, d) => { const r = regOf(c); return !!(r && c.rd.reg.s === c.season && r.block === d); };
  /* niveau de la prochaine pièce : au-dessus de la mieux équipée des deux voitures */
  const top = (c, d) => Math.max(c.rd[d] | 0, Patron.on(c) ? c.boss.rd2[d] | 0 : 0), next = (c, d) => top(c, d) + 1;
  const gap = (c, d) => (Patron.on(c) ? (c.rd[d] | 0) - (c.boss.rd2[d] | 0) : 0);          // > 0 : ta voiture est en avance ; < 0 : l'autre
  const canOne = (c) => { const P = prof(c); return !!P && P.slots > 1 && Patron.on(c); };          // un petit atelier fait la même pièce pour les deux
  const need = (c, d, one) => Math.round(45 * next(c, d) * (one ? DEV_ONE.pts : 1));          // même rythme que la R&D d'avant
  const chance = (c) => { const P = prof(c); if (!P) return 1; return clamp(1 - P.risk + 0.04 * facLv(c) + 0.03 * (c.rd.rel | 0), 0.5, P.risk > 0 ? 0.97 : 1); };
  const fabOf = (c, d) => { const P = prof(c); return P ? P.fab + (P.id === 'f1' && d === 'aero' ? 1 : 0) : 0; };          // Grand Prix : les pièces aéro passent aussi par la soufflerie
  const fabPrice = (c, d, one) => Patron.on(c) ? Patron.fabPrice(c, d, one) : Math.round(250 * ((c.rd[d] | 0) + 1) * pay(c) * ecoOf(c) / 10) * 10;
  /* état d'un département pour l'interface : 'max' · 'run' (projet en cours) · 'block' (règlement) · 'full' (plus de place) · 'gap' (une voiture en
     avance : l'autre doit d'abord recevoir la pièce) · 'ok' */
  function deptState(c, d) {
    const P = prof(c); if (!P || !P.depts.includes(d)) return 'off';
    if ((c.rd.proj || []).some((p) => p.d === d)) return 'run';
    if (gap(c, d)) return (c.rd.proj || []).length >= P.slots ? 'full' : 'gap';
    if ((c.rd[d] | 0) >= RD_MAX) return 'max';
    if (blocked(c, d)) return 'block';
    if ((c.rd.proj || []).length >= P.slots) return 'full';
    return 'ok';
  }
  /* w : 0, la pièce des deux voitures ; 1, celle que tu conduis ; 2, l'autre */
  function start(c, d, w) {
    if (deptState(c, d) !== 'ok') return false; w = canOne(c) ? w | 0 : 0;
    const p = { d, ph: 'r', pts: 0, n: need(c, d, w), f: 0, tries: 0 }; if (w) { p.w = w; Patron.mood(c, DEV_ONE.mood[0], w - 1); Patron.mood(c, DEV_ONE.mood[1], 2 - w); }
    c.rd.proj = c.rd.proj || []; c.rd.focus = d; c.rd.proj.push(p);
    return true;
  }
  /* la même pièce pour l'autre voiture : rien à étudier, une manche de fabrication, montage sûr */
  function copy(c, d) {
    if (deptState(c, d) !== 'gap') return false; const k = Patron.fabPrice(c, d, 1); if (c.money < k || !Patron.fits(c, k)) return false;
    c.money -= k; Inter.book(c, 'rd', k); const w = gap(c, d) > 0 ? 2 : 1; c.rd.proj = c.rd.proj || []; c.rd.proj.push({ d, ph: 'f', pts: 1, n: 1, f: 1, tries: 0, w, cp: 1 }); Patron.mood(c, 3, w - 1);
    return true;
  }
  function stop(c, d) { const i = (c.rd.proj || []).findIndex((p) => p.d === d); if (i < 0) return false; c.rd.proj.splice(i, 1); return true; }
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
    return { vMax: 0.25 * en, accel: 0.12 * en, grip: 0.12 * ae + cg * ch, brake: 0.1 * ae, armor: 0.015 * ch + 0.012 * re, wear: 0.015 * ch + 0.012 * re + 0.03 * (s.eng | 0) };
  }
  const mail = (c, subj, body, p, info) => { if (typeof Career2 !== 'undefined' && c.inbox) Career2.mail(c, '{lab}', subj, body, Object.assign({ lab: prof(c).lab }, p || {}), info); };
  /* après une course : points de R&D (déjà calculés dans R.rdGain), avancement des projets, montage, rivaux. R : résultat de Meta.recordRace */
  function race(c, R) {
    const P = prof(c); if (!P) return;
    let pr = c.rd.proj = (c.rd.proj || []).filter((p) => p && DEV_DEPTS[p.d]);
    /* usine à l'arrêt : l'écurie lance un projet dans le département prioritaire (comme la R&D d'avant), sinon dans le premier libre */
    if (!pr.length) { for (const d of [c.rd.focus].concat(P.depts)) if (start(c, d) || copy(c, d)) break; pr = c.rd.proj; }
    const gain = Math.round(R.rdGain * ptsMul(c) * (1 - (typeof Inter !== 'undefined' ? Inter.prep(c) : 0))); R.rdGain = gain; R.dev = [];          // audit 8 (lot J) : la part consacrée à la génération suivante
    const rs = pr.filter((p) => p.ph === 'r');
    if (!rs.length) c.rd.pts = Math.min(1e5, c.rd.pts + gain);          // aucun projet en recherche : les points attendent
    else { let pool = gain + c.rd.pts; c.rd.pts = 0; const share = pool / rs.length; for (const p of rs) p.pts += share; }
    const rng = mulberry32(((c.seed ^ (c.season * 7919 + c.round * 131 + 17)) >>> 0) || 1);
    for (const p of pr.slice()) {
      if (p.ph === 'r' && p.pts >= p.n) {
        const extra = p.pts - p.n, cost = ownFac(c) ? fabPrice(c, p.d, p.w) : 0;
        if (cost > c.money) { p.pts = p.n; continue; }          // pas assez d'argent pour fabriquer : on attend
        c.money -= cost; if (Patron.on(c)) Inter.book(c, 'rd', cost); c.rd.pts += extra; p.ph = 'f'; p.f = Math.max(0, fabOf(c, p.d) - (p.w ? DEV_ONE.fab : 0)); p.pts = p.n;
        R.dev.push({ k: 'fab', d: p.d, lv: next(c, p.d), cost });
        if (p.f > 0) continue;          // fabrication : une ou deux manches ; sans fabrication (karting), la pièce est montée tout de suite
      }
      if (p.ph === 'f') {
        if (p.f > 0) { p.f--; if (p.f > 0) continue; }
        /* montage : réussite, demi-réussite (on retravaille la pièce) ou échec (retour à l'étude) */
        const lv = p.cp ? top(c, p.d) : next(c, p.d), name = partName(c, p.d, lv), x = rng(), ok = p.cp ? 2 : chance(c), two = Patron.on(c);
        if (x < ok) { if (p.w !== 2) c.rd[p.d] = Math.min(RD_MAX, lv); if (two && p.w !== 1) c.boss.rd2[p.d] = Math.min(RD_MAX, lv); stop(c, p.d); R.levelUps.push({ prog: p.d, lvl: Math.min(RD_MAX, lv) }); R.dev.push({ k: 'ok', d: p.d, lv, name }); if (two && !p.cp) Patron.dis(c, 'part'); if (p.w) mail(c, 'Nouvelle pièce : {part}', 'Montée sur la voiture de {m} et validée en piste : {dept} niveau {n}.', { part: name, dept: DEV_DEPTS[p.d].name, n: lv, m: Patron.drv(c, p.w - 1).name }, true); else mail(c, 'Nouvelle pièce : {part}', 'Montée sur la voiture et validée en piste : {dept} niveau {n}.', { part: name, dept: DEV_DEPTS[p.d].name, n: lv }, !!c.deleg); }
        else { p.ph = 'r'; p.pts = Math.round(p.n * 0.7); p.tries++; R.dev.push({ k: 'fail', d: p.d, lv, name }); mail(c, 'Pièce décevante : {part}', 'En piste, elle ne donne pas ce que prévoyait la soufflerie : retour à l\'étude, une partie du travail est gardée.', { part: name }, !!c.deleg); }
      }
    }
    rivals(c, P, rng);
  }
  /* les rivaux développent aussi : leur force monte un peu à chaque manche (ton écurie, c'est toi qui la fais progresser) */
  function rivals(c, P, rng) {
    if (!Array.isArray(c.tr)) return; let best = -1, bi = -1;
    for (let i = 0; i < c.tr.length; i++) {
      if (i === c.team || !TEAMS[i]) continue;
      const g = P.rv * 0.0025 * (0.5 + TEAMS[i].base) * rng() * (typeof Inter !== 'undefined' && Inter.on(c) && Inter.left(c) === 1 ? 1 - Inter.aiPrep(c, i) : 1); c.tr[i] = Math.min(0.97, c.tr[i] + g);          // audit 8 (lot J) : en saison d'annonce, chaque écurie prépare aussi la suivante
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
    const P = prof(c); if (!P) return null;
    for (const p of c.rd.proj || []) if (p.ph === 'f') p.f = Math.max(0, p.f);
    if (!P.regs || (gs && gs.kind === 'gen')) { c.rd.reg = null; if (gs && gs.kind === 'gen') c.rd.proj = []; return null; }
    const rng = mulberry32(((c.seed ^ (c.season * 104729 + 3)) >>> 0) || 1), L0 = DEV_REGS[P.regs], L = gs ? L0.filter((x) => !x.fx) : L0, r = L[Math.floor(rng() * L.length)];
    c.rd.reg = { s: c.season, id: r.id };
    for (const q of Patron.on(c) ? [c.rd, c.boss.rd2] : [c.rd]) {          // les deux voitures d'un pilote-patron
      if (r.fx) for (const d in r.fx) q[d] = Math.max(0, (q[d] | 0) - Math.floor((q[d] | 0) * r.fx[d] + 0.5));
      if (r.bop) { let bd = null; for (const d of P.depts) if (!bd || (q[d] | 0) > (q[bd] | 0)) bd = d; if (bd && q[bd] > 0) q[bd]--; }
    }
    if (r.block) c.rd.proj = (c.rd.proj || []).filter((p) => p.d !== r.block);
    if (r.tr && Array.isArray(c.tr) && !gs) c.tr = c.tr.map((x) => clamp(0.6 + (x - 0.6) * r.tr, 0.15, 0.97));
    mail(c, 'Règlement {s} : {name}', r.desc, { s: c.season, name: r.name });
    return r;
  }
  function buyFac(c) {
    const P = prof(c); if (!P || !ownFac(c) || (c.rd.fac | 0) >= P.fac) return false;
    const k = facPrice(c); if (c.money < k) return false;
    if (!Patron.fits(c, k)) return false;          // plafond de dépenses de la saison
    c.money -= k; if (Patron.on(c)) Inter.book(c, 'fac', k); c.rd.fac = (c.rd.fac | 0) + 1; return true;
  }
  /* sauvegarde : projets bornés (au plus 3), usine, règlement */
  function san(r, o) {
    o.rel = Math.round(clamp(typeof r.rel === 'number' && isFinite(r.rel) ? r.rel : 0, 0, RD_MAX));
    o.fac = Math.round(clamp(typeof r.fac === 'number' && isFinite(r.fac) ? r.fac : 0, 0, 5));
    o.proj = Array.isArray(r.proj) ? r.proj.slice(0, 3).filter((p) => p && typeof p === 'object' && DEV_DEPTS[p.d]).map((p) => Object.assign({ d: p.d, ph: p.ph === 'f' ? 'f' : 'r', pts: clamp(+p.pts || 0, 0, 1e5), n: clamp(+p.n || 45, 1, 1e5), f: clamp(p.f | 0, 0, 3), tries: clamp(p.tries | 0, 0, 99) }, p.w === 1 || p.w === 2 ? { w: p.w } : null, p.cp === 1 && (p.w === 1 || p.w === 2) && p.ph === 'f' ? { cp: 1 } : null)) : [];
    { const seen = {}; o.proj = o.proj.filter((p) => !seen[p.d] && (seen[p.d] = 1)); }
    o.reg = r.reg && typeof r.reg === 'object' && typeof r.reg.id === 'string' ? { s: Math.round(clamp(+r.reg.s || 1, 1, 999)), id: r.reg.id.slice(0, 12) } : null;
    return o;
  }
  return { prof, profId, on, partName, facLv, facPrice, ownFac, chance, need, fabOf, fabPrice, next, top, gap, canOne, deptState, start, copy, stop, bonus, extra, race, season, buyFac, regOf, blocked, ptsMul, san };
})();

/* nouvelle saison : le règlement tombe juste après le passage à la saison suivante ; Career.endSeason appelle Dev.season (audit 8,
   lot J : l'ancienne surcouche de Career.endSeason est retirée) */

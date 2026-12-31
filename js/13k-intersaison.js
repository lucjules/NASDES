'use strict';
/* =====================================================================
   Audit 8 (lot J) · INTERSAISON ET GÉNÉRATIONS DE VOITURES — logique pure, sans DOM.
   - La voiture appartient à l'écurie : le garage (améliorations de chaque modèle) et les départements de R&D sont rangés par
     catégorie et par écurie (c.garages). Changer d'écurie ou de catégorie, c'est prendre la voiture de la nouvelle écurie ; revenir,
     c'est retrouver la sienne. Avant, tout suivait le pilote : un garage rempli en karting arrivait intact en Grand Prix.
   - Chaque saison, une nouvelle voiture : elle garde 60 % de l'acquis en règlement stable, beaucoup moins lors d'une nouvelle
     génération (20 %, plus ce que l'écurie a préparé pendant la saison d'annonce).
   - Générations de voitures : chaque catégorie suit un cycle de 3 à 5 saisons ; la suivante est annoncée une saison à l'avance.
     Une génération change la voiture de tout le plateau (vitesse de pointe, accélération, adhérence, freinage, usure, masse,
     aspiration) et sa silhouette (largeur, hauteur, longueur), et rebat la hiérarchie des écuries.
   - Les comptes de la saison (c.fin) : recettes et dépenses, pour le bilan financier de l'intersaison.
   - L'argent du pilote sert au pilote : simulateur et préparateur (expérience dans une compétence), agent, volant payant.
   Carrières de pilote seulement (Pilote.on) : le mode histoire garde ses propres règles.
   ===================================================================== */
const GEN_KEYS = ['v', 'a', 'g', 'b', 'wear', 'mass', 'draft'];
/* générations par famille : la première est la voiture d'origine ; ensuite, les suivantes alternent. Chiffres inventés, à régler. */
/* Grand Prix : de vraies époques, dans 05y-epoques.js ; après la dernière, le règlement est retouché de temps en temps */
const ERA_REV = [{ v: 1.01, g: 0.985 }, { g: 1.015, v: 0.99, wear: 1.04 }];
const GENS = {
  fe: [
    { name: 'Première électrique', desc: 'La voiture d\'origine de la catégorie.' },
    { name: 'Batterie de puissance', desc: 'Plus de puissance, moins de poids : la voiture accélère beaucoup plus fort.', k: { a: 1.06, v: 1.03, mass: 0.96 }, s: [1, 0.98, 1.02] },
    { name: 'Nez effilé', desc: 'Encore plus légère, avec un nez long et fin qui donne un peu plus d\'appui.', k: { a: 1.04, v: 1.02, g: 1.02, mass: 0.97 }, s: [0.98, 0.97, 1.05] }
  ],
  formula: [
    { name: 'Monoplace d\'origine', desc: 'La voiture d\'origine de la catégorie.' },
    { name: 'Châssis carbone', desc: 'Plus légère et plus rigide : plus d\'adhérence, des freinages plus courts.', k: { g: 1.03, b: 1.03, mass: 0.97 }, s: [1.02, 0.97, 1.02] },
    { name: 'Aéro simplifiée', desc: 'Moins d\'appui pour suivre de près : l\'aspiration compte davantage, un peu moins d\'adhérence.', k: { g: 0.98, draft: 1.15, v: 1.01 }, s: [1, 1, 1.03] }
  ],
  oval: [
    { name: 'Voiture d\'origine', desc: 'La voiture d\'origine de la catégorie.' },
    { name: 'Châssis commun', desc: 'Plus carrée et plus stable : un châssis commun à tout le plateau, des pneus qui durent plus longtemps.', k: { g: 1.03, wear: 0.93, mass: 1.02, v: 0.99 }, s: [1.03, 0.97, 1] },
    { name: 'Moteur bridé', desc: 'Moins de puissance et plus d\'aspiration : des pelotons encore plus serrés.', k: { v: 0.98, a: 0.97, draft: 1.15 }, s: [1, 1.02, 1.02] }
  ],
  road: [
    { name: 'Balance d\'origine', desc: 'La voiture d\'origine de la catégorie.' },
    { name: 'Nouvelle balance de performance', desc: 'Les voitures sont rééquilibrées : plus d\'appui et une silhouette plus basse.', k: { g: 1.03, v: 0.995 }, s: [1.02, 0.96, 1.02] },
    { name: 'Silhouette longue', desc: 'Plus longue et plus fine : plus rapide en ligne droite, plus douce avec les pneus.', k: { v: 1.02, g: 0.99, wear: 0.95 }, s: [0.99, 0.98, 1.05] }
  ],
  dirt: [
    { name: 'Voiture d\'origine', desc: 'La voiture d\'origine de la catégorie.' },
    { name: 'Carrosserie haute', desc: 'Des panneaux latéraux plus hauts : plus d\'appui sur la terre, un peu moins de vitesse.', k: { g: 1.03, v: 0.99 }, s: [1.02, 1.05, 1] },
    { name: 'Moteur scellé', desc: 'Un moteur scellé, le même pour tous : moins de puissance, des écarts plus faibles, des pneus qui durent.', k: { v: 0.98, a: 0.97, wear: 0.94 }, s: [1, 1, 1.02] }
  ],
  heavy: [
    { name: 'Camion d\'origine', desc: 'Le camion d\'origine de la catégorie.' },
    { name: 'Cabine abaissée', desc: 'Une cabine plus basse et un moteur reculé : le camion penche moins et accroche mieux.', k: { g: 1.03, b: 1.02 }, s: [1.01, 0.96, 1] },
    { name: 'Diesel propre', desc: 'Des moteurs sans fumée noire, un peu moins puissants, et des pneus qui durent plus longtemps.', k: { a: 0.97, wear: 0.93 }, s: [1, 1, 1.02] }
  ],
  drift: [
    { name: 'Voiture d\'origine', desc: 'La voiture d\'origine de la catégorie.' },
    { name: 'Grand angle', desc: 'Une direction à grand angle et un turbo plus gros : la voiture accélère plus fort et use davantage ses pneus.', k: { a: 1.05, wear: 1.06 }, s: [1.04, 0.98, 1] },
    { name: 'Châssis allégé', desc: 'Plus légère et plus courte : plus vive, un peu moins rapide en bout de ligne droite.', k: { mass: 0.95, v: 0.99, a: 1.02 }, s: [1, 0.98, 0.97] }
  ],
  kart: [
    { name: 'Kart d\'origine', desc: 'Le kart d\'origine de la catégorie.' },
    { name: 'Châssis rigide', desc: 'Un châssis plus rigide : plus d\'adhérence, mais les pneus s\'usent plus vite.', k: { g: 1.03, wear: 1.06 }, s: [1.03, 1, 1] },
    { name: 'Moteur à boîte', desc: 'Plus de puissance et une boîte de vitesses : plus rapide, un peu plus lourd.', k: { v: 1.03, a: 1.04, mass: 1.04 }, s: [1, 1.02, 1.02] }
  ]
};
const INTER_KEEP = 0.6, INTER_KEEP_GEN = 0.2;          // part de l'acquis gardée par la nouvelle voiture : règlement stable, nouvelle génération

const Inter = (() => {
  const on = (c) => !!c && typeof Pilote !== 'undefined' && Pilote.on(c);
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rngOf = (c, salt) => mulberry32(((c.seed ^ hash(salt)) >>> 0) || 1);
  /* ---------- générations ---------- */
  const famOf = (cat) => { if (Epoques.ages(cat)) return cat; if (cat === 'fe') return 'fe'; const p = typeof Dev !== 'undefined' ? Dev.profId(cat) : null; return p && GENS[p] ? p : null; };
  function genOf(c, cat) {
    cat = cat || c.cat; if (!famOf(cat)) return null;
    const g = c.cgen || (c.cgen = {});
    if (!g[cat]) { const r = rngOf(c, 'gen:' + cat); g[cat] = { n: 0, from: c.season || 1, len: 3 + Math.floor(r() * 3), prep: 0 }; }
    return g[cat];
  }
  function specAt(cat, n, c) {
    if (Epoques.ages(cat)) {          // c.era : l'époque choisie au début de la carrière
      const E = Epoques.list(cat), j = E.findIndex((e) => e.id === Epoques.clean(cat, c && c.era)) + n, x = E[Math.min(j, E.length - 1)], r = j - E.length;
      return r < 0 ? { n, i: j, era: x.id, name: x.name, desc: x.desc, k: {}, s: [1, 1, 1] }
        : { n, i: E.length - 1, era: x.id, name: x.name + ', règlement retouché', desc: r % 2 ? 'Un peu plus d\'appui et des pneus plus sollicités : les écarts entre écuries sont rebattus.' : 'Un peu moins d\'appui, un peu plus de vitesse : les écarts entre écuries sont rebattus.', k: ERA_REV[r % 2], s: [1, 1, 1] };
    }
    const L = GENS[famOf(cat)]; if (!L) return null;
    const i = n <= 0 ? 0 : 1 + (n - 1) % (L.length - 1), x = L[i];
    return { n, i, name: x.name, desc: x.desc, k: x.k || {}, s: x.s || [1, 1, 1] };
  }
  const spec = (c, cat) => { const g = genOf(c, cat); return g ? specAt(cat || c.cat, g.n, c) : null; };
  const next = (c, cat) => { const g = genOf(c, cat); return g ? specAt(cat || c.cat, g.n + 1, c) : null; };
  const eraOf = (c) => { const s = c && on(c) && Epoques.ages(c.cat) ? spec(c) : null; return s ? s.era : ''; };          // époque en cours d'une carrière
  const left = (c) => { const g = genOf(c); return g ? g.from + g.len - c.season : 99; };          // saisons restantes de la génération (1 : la dernière)
  const label = (sp) => (sp && sp.era ? T(sp.name) : sp ? T('Génération {n} · {g}', { n: sp.n + 1, g: T(sp.name) }) : '');
  /* la génération de la course en cours : celle de la carrière, ou celle choisie en course rapide (les anciennes restent jouables) */
  const gensOf = (cat) => GENS[famOf(cat)] || null;
  function raceSpec(G) {
    if (!G || G.special || G.netRun) return null;          // en ligne : la voiture d'origine pour tous
    if (G.mode === 'career') return on(G.career) ? spec(G.career) : null;
    const q = G.mode === 'quick' && typeof Save !== 'undefined' && Save.quick ? Save.quick.last : null;
    return q && q.cgen > 0 && gensOf(q.cat) ? specAt(q.cat, Math.min(q.cgen | 0, gensOf(q.cat).length - 1)) : null;
  }
  /* préparation de l'écurie pendant la saison d'annonce (0 à 0,5) : une part du travail va à la voiture suivante : les pièces de celle-ci coûtent plus cher */
  const prep = (c) => { const g = genOf(c); return g && left(c) === 1 ? clamp(+g.prep || 0, 0, 0.5) : 0; };
  function setPrep(c, x) { const g = genOf(c); if (!g || left(c) !== 1) return false; g.prep = clamp(Math.round(x * 4) / 4, 0, 0.5); return true; }
  /* préparation de chaque écurie adverse (tirée une fois par génération) */
  const aiPrep = (c, i) => { const g = genOf(c); return g ? rngOf(c, 'prep:' + c.cat + ':' + g.n + ':' + i)() * 0.5 : 0; };
  /* effet sur une voiture (toutes, joueur compris) : caractéristiques et silhouette */
  function apply(car, sp) {
    if (!car) return; const k = sp && sp.k, s = sp && sp.n > 0 ? sp.s : null;
    if (k && sp.n > 0 && car.P) {
      const P = car.P;
      if (k.v) P.vMax *= k.v; if (k.a) P.accel *= k.a; if (k.g) P.grip *= k.g; if (k.b) P.brake *= k.b;
      if (k.wear) P.wear *= k.wear; if (k.draft) P.draftK = (P.draftK || 1) * k.draft;
      if (k.mass) { car.mass *= k.mass; if (typeof carInertia === 'function') car.inertia = carInertia(car); }
    }
    const m = car.bodyMesh; if (m && m.scale) { const x = s ? s[0] : 1, y = s ? s[1] : 1, z = s ? s[2] : 1; m.scale.set(x, y, z); for (const q of [car.decals, car.logoMesh]) if (q) q.scale.set(x, y, z); }
  }
  /* ---------- la voiture de l'écurie ---------- */
  const DEPTS = ['aero', 'chassis', 'engine', 'rel'];
  const keyOf = (c) => c.cat + ':' + (c.dc ? c.dc.team : c.team);
  const emptyUp = () => ({ engine: 0, tires: 0, body: 0, crew: 0 });
  function stash(c) {
    if (!on(c)) return; const G = c.garages || (c.garages = {}), cars = {};
    for (const id in c.cars) cars[id] = { up: Object.assign({}, c.cars[id].up), br: Object.assign({}, c.cars[id].br) };
    const rd = {}; for (const d of DEPTS) rd[d] = c.rd[d] | 0;
    G[keyOf(c)] = { cars, rd };
    const ks = Object.keys(G); while (ks.length > 16) delete G[ks.shift()];          // les 16 dernières voitures
  }
  function load(c) {
    if (!on(c)) return; const x = (c.garages || {})[keyOf(c)];
    const lv = x || Patron.on(c) ? 0 : Argent.startUp(c, c.dc.team);          // finitions, lot 4 : une grande écurie a déjà une bonne voiture
    for (const id in c.cars) {
      const s = x && x.cars && x.cars[id], car = c.cars[id];
      Object.assign(car.up, emptyUp(), s ? s.up : lv ? { engine: lv, tires: lv, body: lv, crew: lv } : {}); Object.assign(car.br, emptyUp(), s ? s.br : lv >= 3 ? { engine: 1, tires: 1, body: 1, crew: 1 } : {});
    }
    for (const d of DEPTS) c.rd[d] = x && x.rd ? x.rd[d] | 0 : 0;
    c.rd.proj = []; Patron.evenUp(c);
    if (c.cars[c.car]) { c.up = c.cars[c.car].up; c.br = c.cars[c.car].br; }
  }
  /* changement d'écurie ou de catégorie : on range la voiture quittée, on prend celle de l'écurie rejointe (appelé par Pilote.accept) */
  function move(c, fn) { stash(c); fn(); load(c); }
  /* nouvelle voiture de la saison : chaque niveau garde la part keep (arrondie au plus proche) ; une voie de garage sous le niveau 3 tombe */
  function newCar(c, keep) {
    const kk = (lv) => Math.max(0, Math.round((lv | 0) * keep - 0.01));
    const lost = { up: 0, rd: 0 };
    for (const id in c.cars) {
      const u = c.cars[id].up, b = c.cars[id].br;
      for (const k of ['engine', 'tires', 'body', 'crew']) { const n = kk(u[k]); if (id === c.car && Argent.upsOf(c).includes(k)) lost.up += (u[k] | 0) - n; u[k] = n; if (n < 3) b[k] = n === 2 ? b[k] : 0; }
    }
    for (const d of DEPTS) { const n = kk(Math.max(c.rd[d] | 0, Patron.on(c) ? c.boss.rd2[d] | 0 : 0)); lost.rd += (c.rd[d] | 0) - n; c.rd[d] = n; }          // écurie : la nouvelle voiture reprend le meilleur des deux
    Patron.evenUp(c); if (Patron.on(c)) c.rd.proj = (c.rd.proj || []).filter((p) => !p.cp);
    return lost;
  }
  /* ---------- nouvelle saison (appelé par Career.endSeason, après le passage à la saison suivante) ---------- */
  function season(c, sm) {
    if (!on(c)) return null;
    const g = genOf(c), out = { kind: 'stable', keep: INTER_KEEP };
    if (g && c.season >= g.from + g.len) {          // nouvelle génération
      const was = specAt(c.cat, g.n, c), pr = clamp(+g.prep || 0, 0, 0.5);
      g.n++; g.from = c.season; g.len = 3 + Math.floor(rngOf(c, 'len:' + c.cat + ':' + g.n)() * 3); g.prep = 0;
      out.kind = 'gen'; out.keep = INTER_KEEP_GEN + 0.8 * pr; out.prev = was; out.prep = pr;
      if (Array.isArray(c.tr)) {          // hiérarchie rebattue : les écarts fondent de moitié, la préparation et le hasard décident du reste
        const r = rngOf(c, 'tr:' + c.cat + ':' + g.n), me = c.dc ? c.dc.team : c.team;
        c.tr = c.tr.map((x, i) => clamp(0.6 + (x - 0.6) * 0.5 + ((i === me ? pr : aiPrep(c, i)) - 0.25) * 0.2 + (r() - 0.5) * 0.12, 0.15, 0.97));
      }
    } else if (g && c.season === g.from + g.len - 1) out.kind = 'ann';          // dernière saison de la génération : la suivante est annoncée
    out.lost = newCar(c, out.keep);
    out.gen = spec(c); out.next = g ? next(c) : null; out.left = g ? left(c) : 0;
    if (sm) sm.inter = { kind: out.kind, keep: out.keep, gen: out.gen ? out.gen.n : -1, lost: out.lost };
    if (typeof Career2 !== 'undefined' && c.inbox) {
      if (out.kind === 'gen') Career2.mail(c, 'Fédération', 'Nouvelle génération : {g}', '{d} Toutes les écuries repartent d\'une feuille presque blanche : ta voiture garde {k} % de son développement.', { g: T(out.gen.name), d: T(out.gen.desc), k: Math.round(out.keep * 100) });
      else if (out.kind === 'ann' && out.next) Career2.mail(c, 'Fédération', 'Nouvelle génération annoncée : {g}', 'Elle arrive la saison prochaine. {d} Ton écurie peut consacrer une part de son travail à la préparer (développement).', { g: T(out.next.name), d: T(out.next.desc) });
    }
    return out;
  }
  /* ---------- comptes de la saison ---------- */
  const FIN_IN = ['sal', 'race', 'spon', 'merch', 'goal', 'prize', 'car2', 'part', 'ctr', 'sale', 'inv', 'bonus'], FIN_OUT = ['garage', 'prep', 'agent', 'kit', 'seat', 'costs', 'wage', 'prim', 'share', 'staff', 'rd', 'fac', 'team', 'perso'];          // audit 8 (lot G) : la caisse du pilote-patron (2e voiture, partenaires, prime des constructeurs, vente ; coéquipier, personnel, R&D, usine, achat ou engagement)
  function fin(c) {
    if (!c.fin || c.fin.s !== c.season) { const f = { s: c.season, m0: Math.round(c.money || 0) }; for (const k of FIN_IN.concat(FIN_OUT)) f[k] = 0; c.fin = f; }
    return c.fin;
  }
  const book = (c, k, n) => { if (!c || !n || !isFinite(n)) return; const f = fin(c); if (k in f) f[k] += Math.round(n); };
  const tot = (f, L) => (f ? L.reduce((a, k) => a + (f[k] | 0), 0) : 0);
  /* fin de saison : le bilan financier part dans le résumé ; la saison suivante ouvre un nouveau compte */
  function closeFin(c, sm) {
    const f = fin(c), x = Object.assign({}, f); x.m1 = Math.round(c.money || 0); x.inT = tot(f, FIN_IN); x.outT = tot(f, FIN_OUT);
    x.oth = x.m1 - (x.m0 + x.inT - x.outT); if (x.oth > 0) x.inT += x.oth; else x.outT -= x.oth;          // audit 8 (lot G) : le reste (séries parallèles, presse, choix du récit, pièces revendues, dette épongée) a sa ligne : le bilan tombe toujours juste
    if (sm) { sm.fin = x; sm.finPrev = c.finPrev ? Object.assign({}, c.finPrev) : null; }
    c.finPrev = { s: x.s, inT: x.inT, outT: x.outT, m1: x.m1 };
  }
  /* ---------- l'argent du pilote ----------
     Les prix suivent une saison ordinaire du pilote dans sa catégorie (Argent.ref) ; ceux d'un patron, la caisse de son écurie */
  const R50 = (x) => Argent.round(x);
  const purse = (c) => (Patron.on(c) ? Patron.W(c) * Math.max(6, Career.races(c)) * 0.3 : Argent.ref(c));
  const PREP_XP = 120;
  /* volet C : un stage par compétence et par saison, et chaque stage de la saison coûte plus cher que le précédent
     (×1, ×1,5, ×2…) : l'XP ne s'achète plus en boucle le même jour. c.prepN = { s saison, ids compétences déjà travaillées } */
  const prepN = (c) => (c.prepN && c.prepN.s === c.season ? c.prepN : { s: c.season, ids: [] });
  const PREP_MAX = 3;          /* trois stages par saison au plus (C12) */
  const prepWhy = (c, id) => !on(c) || !SKILLS.some((s) => s.id === id) ? 'off' : Career2.skillLv(c, id) >= XP_LV.length - 1 ? 'max' : prepN(c).ids.includes(id) ? 'done' : prepN(c).ids.length >= PREP_MAX ? 'cap' : !Argent.canSpend(c) ? 'debt' : '';
  const prepOk = (c, id) => !prepWhy(c, id);
  const prepPrice = (c, id) => R50(0.06 * purse(c) * (1 + 0.5 * Career2.skillLv(c, id)) * (1 + 0.5 * prepN(c).ids.length));
  function buyPrep(c, id) {
    if (!prepOk(c, id)) return null;
    const p = prepPrice(c, id); if (!Argent.canSpend(c) || c.money < p) return null;
    c.money -= p; book(c, 'prep', p); c.prepN = prepN(c); c.prepN.ids.push(id); const before = Career2.skillLv(c, id); c.xp[id] = Math.min(9999, (c.xp[id] || 0) + PREP_XP);
    return { price: p, lv: Career2.skillLv(c, id), up: Career2.skillLv(c, id) > before };
  }
  const agentPrice = (c) => R50(0.12 * purse(c));
  const hasAgent = (c) => !!c.agent && c.agent === c.season;
  function buyAgent(c) {
    if (!Argent.pilot(c) || hasAgent(c)) return false; const p = agentPrice(c); if (!Argent.canSpend(c) || c.money < p) return false;          /* agent personnel : pilote sous contrat (N-C9) */
    c.money -= p; book(c, 'agent', p); c.agent = c.season; return true;
  }
  /* volant payant : une écurie plus forte que la tienne te prend comme 2e pilote, sans salaire, contre un apport (d'autant plus gros
     que la voiture est meilleure que la tienne) */
  const seatPrice = (c, t) => { const tr = Array.isArray(c.tr) ? c.tr : [], me = c.dc ? c.dc.team : c.team; return R50(purse(c) * (0.3 + Math.max(0, (tr[t] || 0) - (tr[me] || 0)))); };
  /* ---------- sauvegarde : tout est borné (12-save.js) ---------- */
  const I = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.round(clamp(v, a, b)) : d);
  const UPK = ['engine', 'tires', 'body', 'crew'];
  function sanUp(x, max) { const o = emptyUp(); if (x && typeof x === 'object') for (const k of UPK) o[k] = I(x[k], 0, max, 0); return o; }
  function san(c, o) {
    const MX = CFG.eco.maxLevel, models = typeof CAR_MODELS !== 'undefined' ? CAR_MODELS.map((m) => m.id) : ['std'];
    o.garages = {};
    if (c.garages && typeof c.garages === 'object') for (const key of Object.keys(c.garages).slice(-16)) {
      const x = c.garages[key]; if (!/^[a-z]{2,8}:\d{1,2}$/.test(key) || !x || typeof x !== 'object') continue;
      const cars = {}; if (x.cars && typeof x.cars === 'object') for (const id of models) if (x.cars[id]) { const up = sanUp(x.cars[id].up, MX), br = sanUp(x.cars[id].br, 2); for (const k of UPK) if (up[k] < 3) br[k] = up[k] === 2 ? br[k] : 0; cars[id] = { up, br }; }
      const rd = {}; for (const d of DEPTS) rd[d] = I(x.rd && x.rd[d], 0, RD_MAX, 0);
      o.garages[key] = { cars, rd };
    }
    const sf = (f) => { if (!f || typeof f !== 'object') return null; const r = { s: I(f.s, 1, 999, 1), m0: I(f.m0, 0, 1e9, 0) }; for (const k of FIN_IN.concat(FIN_OUT)) r[k] = I(f[k], -1e9, 1e9, 0); return r; };
    o.fin = sf(c.fin);
    o.finPrev = c.finPrev && typeof c.finPrev === 'object' ? { s: I(c.finPrev.s, 1, 999, 1), inT: I(c.finPrev.inT, -1e9, 1e9, 0), outT: I(c.finPrev.outT, -1e9, 1e9, 0), m1: I(c.finPrev.m1, 0, 1e9, 0) } : null;
    o.cgen = {};
    if (c.cgen && typeof c.cgen === 'object') for (const k of Object.keys(c.cgen).slice(0, 24)) { const g = c.cgen[k]; if (typeof CAT !== 'undefined' && CAT[k] && g && typeof g === 'object') o.cgen[k] = { n: I(g.n, 0, 99, 0), from: I(g.from, 1, 999, 1), len: I(g.len, 3, 5, 4), prep: clamp(typeof g.prep === 'number' && isFinite(g.prep) ? g.prep : 0, 0, 0.5) }; }
    o.agent = I(c.agent, 0, 999, 0);
    o.prepN = c.prepN && typeof c.prepN === 'object' ? { s: I(c.prepN.s, 0, 999, 0), ids: Array.isArray(c.prepN.ids) ? c.prepN.ids.filter((id) => SKILLS.some((s) => s.id === id)).slice(0, SKILLS.length) : [] } : null;
    { const e = Epoques.keep(Epoques.catOf(c.era), c.era); if (e) o.era = e; }
  }
  /* le résumé de fin de saison : ce que l'intersaison affiche (statut, duel, objectif, comptes, voiture, hiérarchie) */
  function sanSm(m, o) {
    if (!m || typeof m !== 'object' || !o) return;
    const NT = TEAMS.length;
    if (m.h2h && typeof m.h2h === 'object') o.h2h = { q: [I(m.h2h.q && m.h2h.q[0], 0, 99, 0), I(m.h2h.q && m.h2h.q[1], 0, 99, 0)], r: [I(m.h2h.r && m.h2h.r[0], 0, 99, 0), I(m.h2h.r && m.h2h.r[1], 0, 99, 0)] };
    if (m.status0 != null) o.status0 = I(m.status0, 1, 2, 2); if (m.status != null) o.status = I(m.status, 1, 2, 2);
    if (m.goal && typeof m.goal === 'object' && typeof Pilote !== 'undefined' && Pilote.GOALS[m.goal.id]) o.goal = { id: m.goal.id, n: I(m.goal.n, 0, 99, 1), ok: m.goal.ok === true, pay: I(m.goal.pay, 0, 1e8, 0) };
    o.offerUp = m.offerUp === true;
    const sf = (f) => { if (!f || typeof f !== 'object') return null; const r = { s: I(f.s, 1, 999, 1), m0: I(f.m0, 0, 1e9, 0), m1: I(f.m1, 0, 1e9, 0), inT: I(f.inT, -1e9, 1e9, 0), outT: I(f.outT, -1e9, 1e9, 0), oth: I(f.oth, -1e9, 1e9, 0) }; for (const k of FIN_IN.concat(FIN_OUT)) r[k] = I(f[k], -1e9, 1e9, 0); return r; };
    o.fin = sf(m.fin); o.finPrev = m.finPrev && typeof m.finPrev === 'object' ? { s: I(m.finPrev.s, 1, 999, 1), inT: I(m.finPrev.inT, -1e9, 1e9, 0), outT: I(m.finPrev.outT, -1e9, 1e9, 0), m1: I(m.finPrev.m1, 0, 1e9, 0) } : null;
    if (m.inter && typeof m.inter === 'object') o.inter = { kind: ['stable', 'ann', 'gen'].includes(m.inter.kind) ? m.inter.kind : 'stable', keep: clamp(+m.inter.keep || 0, 0, 1), gen: I(m.inter.gen, -1, 99, -1), lost: { up: I(m.inter.lost && m.inter.lost.up, 0, 99, 0), rd: I(m.inter.lost && m.inter.lost.rd, 0, 99, 0) } };
    if (Array.isArray(m.trBefore)) o.trBefore = TEAMS.map((t, i) => clamp(typeof m.trBefore[i] === 'number' && isFinite(m.trBefore[i]) ? m.trBefore[i] : t.base, 0.1, 1));
    if (typeof m.reg === 'string' && /^[a-z]{2,12}$/.test(m.reg)) o.reg = m.reg;
    if (m.ui && typeof m.ui === 'object') o.ui = { st: I(m.ui.st, 0, 4, 0), mx: I(m.ui.mx, 0, 4, 0), sty: m.ui.sty === true, sg: String(m.ui.sg || '').slice(0, 80) };          // l'écran d'intersaison où l'on en était
    if (m.boss && typeof m.boss === 'object') o.boss = { cr: I(m.boss.cr, 0, 99, 0), cp: I(m.boss.cp, 0, 1e9, 0), name: Ecuries.clean(m.boss.name, Ecuries.NAME) };          // audit 8 (lot G) : la prime des constructeurs du patron
    o.news = Array.isArray(m.news) ? m.news.slice(0, NT).filter((n) => n && typeof n === 'object').map((n) => ({ old: String(n.old || '').slice(0, 24), nu: String(n.nu || '').slice(0, 24), age: I(n.age, 16, 70, 36), titles: I(n.titles, 0, 99, 0) })) : [];
  }
  return { GENS, eraOf, on, famOf, gensOf, raceSpec, genOf, spec, specAt, next, left, label, prep, setPrep, aiPrep, apply, keyOf, stash, load, move, newCar, season,
    fin, book, closeFin, FIN_IN, FIN_OUT, tot, purse, prepPrice, prepOk, prepWhy, PREP_MAX, buyPrep, PREP_XP, agentPrice, hasAgent, buyAgent, seatPrice, san, sanSm };
})();

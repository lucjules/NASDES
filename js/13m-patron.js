'use strict';
/* =====================================================================
   Audit 8 (lot G, § 2.10, formule B) · PILOTE-PATRON : ton écurie à toi — logique pure, sans DOM.
   Tu diriges une écurie de deux pilotes et tu choisis, avant chaque week-end, lequel tu conduis : pilotes, budget, partenaires, usine, concept de la
   voiture, consignes d'équipe. L'écurie prend une vraie place du plateau (c.boss.t, un numéro de TEAMS) : elle marque des points chez
   les constructeurs, son coéquipier court dans la même voiture, elle progresse et recule comme les autres.
   - Fonder : à la création d'une carrière (la place de la plus petite écurie). Racheter : à l'intersaison, une des plus petites
     écuries, avec l'argent gagné comme pilote. Vendre : à l'intersaison ; tu y restes comme pilote sous contrat.
   - Tout se compte en « victoires » : W(c) est la prime d'une victoire de la saison en cours (longueur des courses, division, niveau,
     économie de la catégorie comprises). Les salaires, l'usine et les partenaires en sont des fractions : le budget garde le même
     équilibre en karting qu'en Grand Prix, en courses courtes comme en longues.
   - Deux pilotes, deux voitures (n° 1 et n° 2). Le jeu met toujours le joueur au numéro 0 du plateau et son coéquipier au numéro mid : changer
     de voiture (swap) échange donc TOUT ce qui appartient aux deux pilotes : points, contrat, moral, pièces, pénalités de grille. Qualifications,
     course, classements et consignes n'ont pas à le savoir. Au départ, l'un des deux est ton propre pilote (av) : il ne coûte rien, vieillit
     avec toi et ne part jamais ; tu peux le remplacer par un pilote engagé, puis le faire revenir.
   - Pièces (13i-dev.js) : c.rd porte les niveaux de la voiture que tu conduis, c.boss.rd2 ceux de l'autre.
   - Sous contrat (13g-pilote.js), rien ne change : l'écurie paie, le pilote touche un salaire.
   c.boss = { t place, name, col, c2 couleurs, cpt concept, since saison, how 'new' | 'buy', ord consigne, mate { n nom, k salaire (part de W), y années, mo moral }, m0 le même contrat pour le pilote que tu conduis,
     car voiture conduite (0 : n° 1, 1 : n° 2), av place de ton propre pilote (0 : tu le conduis, 1 : l'autre voiture, −1 : il ne court pas), d0 pilote engagé que tu conduis (null : le tien), rd2 pièces de l'autre voiture,
     eng moteur et châssis (13p-moteurs.js ; null : écurie d'avant, elle garde son concept),
     fan cote auprès des fans (0 à 100), com niveau du responsable commercial, auto { t, p, c } services confiés à l'équipe (1), dis { s saison, n compteurs, got } distinctions de la saison,
     part [ partenaires signés ], cand [ pilotes à recruter ], hist [ bilans ], cs saison du concept choisi }
   ===================================================================== */
const PATRON_K = {
  start: 2.7,                      // caisse de départ (en W) — volet C : 3,5 rendait la ruine quasi impossible
  entry: 0.035, tyres: 0.05, parts: 0.035,          // frais d'une course, pour une voiture
  rep: 0.3, mateRep: 0.06, mateOut: 0.12,          // réparations : voiture détruite ; usure normale et abandon de la 2e voiture
  staff: 0.02, eng: 0.7, tech: 1, com: 0.6,          // personnel : paie par niveau et par course ; prix d'embauche (× niveau visé)
  part: 0.34, tech: 0.1,          // pièces de la voiture : étude d'une pièce de département (× niveau visé), innovation (× rang)
  fac: 1.1, fab: 0.05,          // usine : prix d'un niveau (× niveau visé) ; pièce : prix (× niveau visé)
  entryMax: 0.75, entryCash: 1.9,          // volet C : droit d'entrée plus réel, avance du sponsor réduite (aide, pas garantie)          // engager l'écurie dans un autre sport : part de la caisse prise au plus ; caisse garantie pour commencer (en W du nouveau sport)
  cash: 1.5,                      // rachat : fonds de roulement laissé dans la caisse de l'écurie, compris dans le prix (en W)
  cap: 1.05,                      // plafond de dépenses de la saison (garage, R&D, usine, personnel) : part de W × nombre de courses
  title: [0.12, 0.2],          // sponsor principal : part fixe réduite, part selon l'image de l'écurie (volet C : l'aide se mérite)
  prim: [0.4, 0.3, 0.25, 0.12],          // primes reversées à l'équipe (mécaniciens et pilote) : victoire, 2e, 3e, 4e à 10e ; part de la prime de la voiture
  keep: 6, share: 0.6,          // fin de saison : réserve que l'écurie garde (en W), et part du reste partagée entre l'équipe
  ctr: 0.22                      // prime des constructeurs : part de W × nombre de courses, pour la 1re place (−15 % par place)
};
const PATRON_ORD = [
  { id: 'libre', name: 'Course libre', desc: 'Vous courez l\'un contre l\'autre. Le coéquipier l\'apprécie.' },
  { id: 'moi', name: 'Priorité à toi', desc: 'S\'il est devant toi, il te laisse passer. Son moral baisse.' },
  { id: 'mieux', name: 'Au mieux classé', desc: 'Le mieux classé des deux au championnat passe devant, toi compris.' }
];
/* partenaires : p part fixe par course (en W), b prime par course si la condition est tenue */
const PATRON_PART = {
  fix: { p: 0.1, b: 0, t: 'Un montant fixe à chaque course' },
  both: { p: 0.04, b: 0.1, t: 'Prime si les deux voitures finissent la course' },
  top5: { p: 0.03, b: 0.16, t: 'Prime si une de tes voitures finit dans les 5 premiers' },
  mate: { p: 0.04, b: 0.12, t: 'Prime si ton coéquipier finit dans les 10 premiers' },
  duo: { p: 0.03, b: 0.2, t: 'Prime si tes deux voitures finissent dans les 10 premiers' }
};
/* cote auprès des fans : ce que chaque palier ouvre */
const PATRON_FAN = [
  { n: 10, t: 'Un sponsor principal plus ambitieux' }, { n: 25, t: 'Un deuxième partenaire' }, { n: 40, t: 'Un sponsor principal prestigieux' },
  { n: 60, t: 'Un troisième partenaire' }, { n: 80, t: 'Les meilleurs pilotes acceptent plus facilement' }
];
/* distinctions de la saison : elles tombent toutes seules, avec les résultats des deux voitures, et font monter la cote */
const PATRON_DIS = [
  { id: 'win', n: 1, t: 'Gagner une course' }, { id: 'pod', n: 3, t: 'Trois podiums' }, { id: 'duo', n: 3, t: 'Trois fois deux voitures dans les dix premiers' },
  { id: 'fin', n: 5, t: 'Cinq courses finies avec les deux voitures' }, { id: 'part', n: 2, t: 'Deux nouvelles améliorations' }
];
const PATRON_BRANDS = MARQUES.map((m) => m.n);

const Patron = (() => {
  const C = CFG.career, NC = CFG.race.cars, K = PATRON_K;
  const on = (c) => !!(c && c.boss && !c.owner && Pilote.on(c));
  const R10 = (x) => Math.round(x / 10) * 10, R50 = (x) => Math.round(x / 50) * 50;
  const rngOf = (c, salt) => mulberry32(((c.seed ^ Math.imul(c.season + 11, 7349) ^ Math.imul(salt + 3, 0x9e3779b1)) >>> 0) || 1);
  const resync = () => { if (typeof Game !== 'undefined' && Game.root && Game.root.career) Ecuries.sync(Game.root); };
  const mail = (c, subj, body, p, info) => { if (typeof Career2 !== 'undefined' && c.inbox) Career2.mail(c, c.boss ? c.boss.name : 'Paddock', subj, body, p || {}, info); };

  /* ---------- l'échelle de l'argent : la prime moyenne d'une victoire, sur la saison (même formule que Game.settle ; elle ne dépend plus de la durée des courses) ---------- */
  function winPay(c, cat, div) {
    cat = cat || c.cat; div = div == null ? c.div : div;
    const key = [cat, div, c.season, c.skill, c.raceLen, c.seasonLen].join(':'); if (c._w && c._w.key === key) return c._w.v;
    const d = cat === c.cat && div === c.div ? c : Object.assign({}, c, { cat, div }), dv = C.divs[div] || C.divs[0], dk = diffFromSkill(c.skill);
    let L = []; try { L = Career.venues(d); } catch (e) { /* circuit retiré : valeur moyenne */ }
    const m = L.length ? L.reduce((a, v) => a + (v.pay || 1), 0) / L.length : 1;
    const w = CFG.eco.payTop * m * dv.pay * dk.pay * Argent.ecoCat(cat, true) * Argent.durK(c);          // volet C : les courses longues paient plus (et coûtent plus, tout est en W)
    if (d === c) Object.defineProperty(c, '_w', { value: { key, v: w }, enumerable: false, configurable: true, writable: true });          // jamais sauvegardé
    return w;
  }
  const W = (c) => winPay(c);
  /* part d'une course dans le budget : 1, ou la distance de la course sprint (tout y est compté au prorata) */
  const share = (G) => { const w = G && G.wkRun; return w && w.k === 'sprint' && G.venue ? clamp(G.race.laps / Math.max(1, G.venue.laps), 0.2, 1) : 1; };
  /* prime d'une place, sur la même courbe que celle du joueur (Game.settle) */
  const payAt = (c, rank) => R10(W(c) * (CFG.eco.payBase + (CFG.eco.payTop - CFG.eco.payBase) * Math.pow(CFG.eco.payDecay, rank - 1)) / CFG.eco.payTop);

  /* part de cette prime reversée à l'équipe : plus une écurie gagne, plus elle lui coûte */
  const primAt = (c, rank) => (rank < 1 || rank > 10 ? 0 : R10(payAt(c, rank) * K.prim[Math.min(rank, 4) - 1]));

  /* ---------- l'écurie ---------- */
  const prof = (c) => (typeof Dev !== 'undefined' ? Dev.prof(c) : null);
  const facMax = (c) => { const P = prof(c); return P ? P.fac : 0; };
  const mid = (c) => Meta.mateOf(c), mate = (c) => c.drivers[mid(c)];
  /* force vers laquelle l'écurie tend d'une saison à l'autre : l'usine d'abord, puis le personnel et les pièces montées dans la saison */
  function base(c) {
    const f = facMax(c) ? Math.min(1, (c.rd.fac | 0) / facMax(c)) : 0.5, s = ((c.staff.eng | 0) + (c.staff.tech | 0)) / (2 * STAFF.max);
    return clamp(0.27 + 0.4 * f + 0.16 * s + 0.009 * Math.min(6, Dev.made(c)), 0.2, 0.9);
  }
  const tr = (c) => (c.tr && c.tr[c.boss.t] != null ? c.tr[c.boss.t] : 0.3);
  /* cote auprès des fans : tier, paliers franchis ; fans, une variation (la hausse ralentit vers le haut, le responsable commercial l'aide) */
  const fanAt = (c, n) => Career2.fanRating(c) >= n;          /* C10 v3 : la cote est dérivée des fans uniques */
  function fans(c, n) { const b = c.boss, r = Career2.fanRating(c); if (n > 0) n *= (1 + 0.1 * b.com) * (1 - r / 130); Career2.setFanRating(c, clamp(r + n, 0, 100)); }
  function dis(c, k, n) {
    const b = c.boss; if (b.dis.s !== c.season) b.dis = { s: c.season, n: {}, got: [] };
    const q = PATRON_DIS.find((x) => x.id === k), D = b.dis; if (!q || D.got.includes(k)) return; D.n[k] = (D.n[k] | 0) + (n || 1); if (D.n[k] < q.n) return;
    D.got.push(k); fans(c, 4); mail(c, 'Distinction', '{d}. Les fans apprécient : la cote de l\'écurie monte.', { d: q.t }, true);
  }
  /* image de l'écurie (0 à 1) : sa cote, sa force, la division */
  const image = (c) => clamp(0.5 * Career2.fanRating(c) / 100 + 0.35 * clamp((tr(c) - 0.25) / 0.65, 0, 1) + 0.15 * c.div / Math.max(1, C.divs.length - 1), 0, 1);
  const title = (c, risk) => R10(W(c) * (K.title[0] + K.title[1] * image(c)) * (1 + 0.15 * (risk | 0)) * (1 + 0.06 * c.boss.com) * Argent.crisisK(c));          /* crise : sponsor principal ×0,7 (niv. 1) ou ×0,5 (niv. 2) (C1 v3) */

  /* ---------- coéquipier ---------- */
  const drvK = (d) => 0.05 + 0.24 * d.skill * d.skill + 0.01 * Math.min(6, d.titles | 0);          // salaire par course, en W
  /* ce que l'écurie a pour convaincre, face à ce que le pilote attend : 0 = il signe au prix, jusqu'à 0,25 = il demande plus, au-delà = il refuse */
  const pull = (c) => 0.5 * tr(c) + 0.3 * Career2.fanRating(c) / 100 + (fanAt(c, 80) ? 0.06 : 0) + 0.2 * c.div / Math.max(1, C.divs.length - 1);
  function deal(c, d, cur) {
    const gap = Math.max(0, clamp(d.skill * 1.05 - 0.25, 0, 1) - (d.rookie ? 0.1 : 0) - (cur ? 0.12 : 0) - pull(c)), no = gap > 0.25;
    return { k: Math.round(drvK(d) * (1 + 2.4 * Math.min(gap, 0.25)) * 1000) / 1000, st: no ? 'no' : gap > 0.02 ? 'dear' : 'ok' };
  }
  const mateWage = (c) => (on(c) && c.boss.mate ? R10(W(c) * c.boss.mate.k) : 0);
  const wageOf = (c, s) => { const m = s ? c.boss.mate : c.boss.m0; return m ? R10(W(c) * m.k) : 0; }, wages = (c) => (on(c) ? wageOf(c, 0) + wageOf(c, 1) : 0);

  /* ---------- les deux pilotes : s = 0, celui que tu conduis ; s = 1, l'autre ---------- */
  const LV0 = () => ({ aero: 0, chassis: 0, engine: 0, rel: 0 });
  /* ton propre pilote, quand l'IA le conduit : son niveau suit ta réputation */
  const self = (c) => ({ name: (c.driver && c.driver.name) || T('Toi'), age: clamp(c.age | 0 || 20, 16, 60), skill: clamp(0.35 + 0.0045 * c.rep, 0.35, 0.8), pot: 0.8, trait: 'reg', aggr: 0.5, wins: 0, titles: 0, starts: 0, grudge: 0, rookie: false });
  const isYou = (c, id) => on(c) && c.boss.av === (id === 0 ? 0 : id === mid(c) ? 1 : 9);
  const drv = (c, s) => (s ? mate(c) : c.boss.d0 || self(c));
  const carOf = (c, s) => (s ? 1 - c.boss.car : c.boss.car);          // voiture (0 : n° 1, 1 : n° 2) du pilote s
  const seatOf = (c, k) => (c.boss.car === k ? 0 : 1);          // pilote de la voiture k
  const ace = (c) => (on(c) && c.boss.d0 ? c.boss.d0.name : '');          // le pilote engagé que tu conduis ; '' : le tien
  const flip = (o, m) => { if (!o) return; const a = o[0], b = o[m]; if (b === undefined) delete o[0]; else o[0] = b; if (a === undefined) delete o[m]; else o[m] = a; };
  /* échange complet des deux places */
  function swap(c) {
    const b = c.boss, m = mid(c), a = drv(c, 0), z = c.drivers[m];
    c.drivers[m] = a; b.av = b.av < 0 ? -1 : 1 - b.av; b.d0 = b.av === 0 ? null : z;
    { const x = b.m0; b.m0 = b.mate; b.mate = x || { n: a.name, k: 0, y: 5, mo: 70 }; }
    b.car = 1 - b.car; flip(c.table, m);
    { const h = Pilote.h2hOf(c); h.q.reverse(); h.r.reverse(); }
    if (c.wk) { flip(c.wk.pen, m); flip(c.wk.nextPen, m); }
    c.chase = (c.chase || []).map((id) => (id === 0 ? m : id === m ? 0 : id));
    const l = levels(c, 0); for (const d in b.rd2) { const x = b.rd2[d]; b.rd2[d] = l[d]; c.rd[d] = x; }
    for (const p of c.rd.proj || []) if (p.w) p.w = 3 - p.w;
  }
  /* avant la première séance du week-end */
  const canDrive = (c) => on(c) && !c.summary && !(c.wk && c.wk.s === c.season && c.wk.r === c.round && c.wk.done.length);
  function drive(c, k) { if (!canDrive(c) || (k !== 0 && k !== 1)) return false; if (c.boss.car !== k) swap(c); return true; }
  /* fin de saison : l'écurie est jugée sur le mieux classé de ses deux pilotes (montée, sponsor, primes) ; Career.endSeason échange les
     places si c'est l'autre, puis remet tout en ordre, résumé compris */
  const leadId = (c) => (on(c) && Career.rankOf(c, mid(c)) < Career.rankOf(c, 0) ? mid(c) : 0);
  const lead = (c) => { if (!leadId(c)) return false; swap(c); return true; };
  function unlead(c, sm) {
    const m = mid(c); swap(c); if (!sm) return;
    for (const r of sm.top || []) r.id = r.id === 0 ? m : r.id === m ? 0 : r.id;
    if (sm.h2h) { sm.h2h.q.reverse(); sm.h2h.r.reverse(); }
  }
  /* pièces montées : la voiture que tu conduis, ou l'autre */
  const levels = (c, s) => { const o = LV0(), r = s ? c.boss.rd2 : c.rd; for (const d in o) o[d] = (r && r[d]) | 0; return o; };
  const evenUp = (c) => { if (on(c)) c.boss.rd2 = levels(c, 0); };          // les deux voitures repartent avec les mêmes pièces
  /* pilotes à recruter pour la saison : quatre confirmés (une vedette, deux solides, un équipier) et deux jeunes ; la liste est tirée une
     fois par saison et rangée dans la sauvegarde */
  function scout(c) {
    const rng = rngOf(c, 1), m = mid(c), ids = Object.keys(c.drivers).map(Number).filter((i) => i !== m).sort((a, b) => c.drivers[b].skill - c.drivers[a].skill || a - b), out = [];
    for (const [lo, hi] of [[0, 4], [5, 9], [10, 14], [15, 19]]) { const L = ids.slice(lo, hi + 1).filter((i) => !out.some((o) => o.id === i)); if (L.length) out.push({ id: L[Math.floor(rng() * L.length)], n: '' }); }
    for (const o of out) o.n = c.drivers[o.id].name;
    const used = new Set(Object.values(c.drivers).map((d) => d.name));
    for (let i = 0; i < 2; i++) { let d = null; for (let k = 0; k < 20 && (!d || used.has(d.name)); k++) d = Meta.rookie(rng); used.add(d.name); if (i === 0) d.pot = Math.max(d.pot, 0.75); d.skill = clamp(d.skill + 0.08 * c.div, 0, 0.7); out.push({ id: 0, d }); }
    c.boss.cand = out; return out;
  }
  /* la liste, telle que l'affiche l'écran : pilote, salaire demandé, réponse ('ok' | 'dear' | 'no') ; le coéquipier actuel n'y est pas */
  function cands(c) {
    const L = []; if (!on(c)) return L;
    (c.boss.cand || []).forEach((o, i) => {
      const id = o.id ? Object.keys(c.drivers).map(Number).find((k) => c.drivers[k].name === o.n) || 0 : 0, d = o.id ? c.drivers[id] : o.d;
      if (!d || id === mid(c)) return; const x = deal(c, d, false);
      L.push({ i, id, d, k: x.k, wage: R10(W(c) * x.k), st: x.st, team: id ? Meta.teamOf(id, c) : -1 });
    });
    return L;
  }
  const canHire = (c) => on(c) && c.round === 0 && !(c.wk && c.wk.s === c.season && c.wk.done.length);          // avant la première séance de la saison
  const sign = (c, d, k, y, s) => { c.boss[s === 0 ? 'm0' : 'mate'] = { n: d.name, k, y, mo: 65 }; };
  /* s : la place à prendre (0 : le pilote que tu conduis, 1 : l'autre). Ton propre pilote peut laisser la sienne : tu conduis alors l'un des
     deux pilotes engagés */
  function hire(c, i, s) {
    if (!canHire(c)) return null; const o = cands(c).find((x) => x.i === i); if (!o || o.st === 'no') return null; s = s === 0 ? 0 : 1;
    const b = c.boss, m = mid(c), you = b.av === s, old = you ? null : drv(c, s), young = o.d.rookie;
    if (s) c.drivers[m] = o.d; else b.d0 = o.d; if (you) b.av = -1;
    if (o.id) {          // les deux pilotes échangent leurs baquets ; si c'est le tien qui s'arrête, un jeune prend le volant libéré
      const x = old || Meta.rookie(rngOf(c, 40 + o.id)); c.drivers[o.id] = x; b.cand[i] = { id: o.id, n: x.name };
      if (s) { if (c.rival === o.id) c.rival = m; else if (c.rival === m) c.rival = o.id; }
    } else if (old) b.cand[i] = { id: 0, d: old }; else b.cand.splice(i, 1);          // un jeune prend le baquet ; l'ancien reste sur la liste
    sign(c, o.d, o.k, young ? 3 : 2, s);
    mail(c, 'Nouveau pilote', '{m} signe chez {t} pour {y} saisons.', { m: o.d.name, t: b.name, y: young ? 3 : 2 });
    return o.d;
  }
  /* ton propre pilote reprend un volant ; celui qu'il remplace reste sur la liste */
  function comeback(c, s) {
    if (!canHire(c) || c.boss.av >= 0) return false; const b = c.boss, old = drv(c, s); if (b.cand.length < 8) b.cand.push({ id: 0, d: old });
    if (s) { c.drivers[mid(c)] = self(c); b.mate = { n: '', k: 0, y: 5, mo: 70 }; } else { b.d0 = null; b.m0 = null; } b.av = s; return true;
  }
  /* moral du coéquipier : 0 à 100, un peu d'allure en plus ou en moins (±1 %), et il part s'il tombe trop bas */
  const paceK = (c) => 1 + ((c.boss.mate ? c.boss.mate.mo : 60) - 60) / 100 * 0.024;          // volet C : effet doublé, perceptible (±1 % environ)
  const mood = (c, n, s) => { const m = s === 0 ? c.boss.m0 : c.boss.mate; if (m && c.boss.av !== (s === 0 ? 0 : 1)) m.mo = Math.round(clamp(m.mo + n, 0, 100) * 10) / 10; };          // s : place du pilote (1 par défaut) ; ton propre pilote n'a pas de moral à gérer

  /* ---------- partenaires ---------- */
  const slots = (c) => Math.max(1, 1 + (fanAt(c, 25) ? 1 : 0) + (fanAt(c, 60) ? 1 : 0) - ((c.crisis | 0) >= 2 ? 1 : 0));          /* crise niv. 2 : un partenaire de moins (C1 v3) */
  function partOffers(c) {
    if (!on(c)) return []; const rng = rngOf(c, 2), ids = Object.keys(PATRON_PART), B = PATRON_BRANDS.slice(), out = [], im = (0.75 + 0.6 * image(c)) * (1 + 0.06 * c.boss.com);
    for (let i = 0; i < 4; i++) {
      const k = ids.splice(i === 0 ? 0 : Math.floor(rng() * ids.length), 1)[0], b = B.splice(Math.floor(rng() * B.length), 1)[0], q = PATRON_PART[k], u = im * (0.92 + 0.16 * rng());
      out.push({ b, k, p: Math.round(q.p * u * 1000) / 1000, x: Math.round(q.b * u * 1000) / 1000 });
    }
    return out.filter((o) => !c.boss.part.some((p) => p.b === o.b));
  }
  function signPart(c, b) { const o = partOffers(c).find((x) => x.b === b); if (!o || c.boss.part.length >= slots(c)) return null; c.boss.part.push(o); return o; }
  const partOk = (k, r) => { const M = r.mate || { out: true, rank: 99 }; return k === 'fix' ? false : k === 'both' ? !r.out && !M.out : k === 'top5' ? (!r.out && r.rank <= 5) || (!M.out && M.rank <= 5) : k === 'mate' ? !M.out && M.rank <= 10 : k === 'duo' ? !r.out && r.rank <= 10 && !M.out && M.rank <= 10 : false; };

  /* ---------- argent d'une course ----------
     r = { rank, out, mate: { rank, out }, u part de course } ; la prime de ta voiture et le sponsor principal passent par Game.settle */
  const staffCost = (c) => R10(W(c) * K.staff * ((c.staff.eng | 0) + (c.staff.tech | 0) + c.boss.com));
  const staffLv = (c, p) => (p === 'com' ? c.boss.com : c.staff[p] | 0), staffPrice = (c, p) => R50(W(c) * K[p] * (staffLv(c, p) + 1));
  function staffUp(c, p) {          // 'max' · 'cap' (plafond) · 'cash' · 'ok' : embauché
    const n = staffPrice(c, p); if (staffLv(c, p) >= STAFF.max) return 'max'; if (!fits(c, n)) return 'cap'; if (c.money < n) return 'cash';
    c.money -= n; Inter.book(c, 'staff', n); if (p === 'com') c.boss.com++; else c.staff[p]++; return 'ok';
  }
  const facPrice = (c) => R50(W(c) * K.fac * ((c.rd.fac | 0) + 1));
  const fabPrice = (c, d, one) => R10(W(c) * K.fab * Dev.next(c, d) * (one ? DEV_ONE.cost : 1));          // one : la pièce d'une seule voiture
  /* frais des deux voitures (CatCareer.costs) */
  function costs(c, x) {
    const w = W(c) * (x.u || 1), m = x.mate;
    return { entry: R10(2 * K.entry * w), tyres: R10(2 * K.tyres * w), parts: R10(2 * K.parts * w * Motoriste.partsK(c)), repair: R10(w * (K.rep * clamp((x.dmg || 0) / 100, 0, 1) + (m ? (m.out ? K.mateOut : K.mateRep * 0.5) : 0))) };
  }
  /* recettes de l'écurie en plus de ta voiture : prime de la 2e voiture et partenaires ; moral du coéquipier */
  function race(c, r) {
    const b = c.boss, u = r.u || 1, out = { car2: 0, part: [], sum: 0, prim: r.out ? 0 : R10(primAt(c, r.rank) * u), wage: R10(wages(c) * u), mate: r.mate ? (r.mate.out ? 0 : r.mate.rank) : 0 };
    if (r.mate && !r.mate.out) { out.car2 = R10(payAt(c, r.mate.rank) * u); out.prim += R10(primAt(c, r.mate.rank) * u); }
    for (const p of b.part) { const ok = partOk(p.k, r), n = R10(W(c) * u * (p.p + (ok ? p.x : 0))); out.part.push({ b: p.b, k: p.k, ok, n }); }
    out.sum = out.car2 + out.part.reduce((a, p) => a + p.n, 0);
    Inter.book(c, 'car2', out.car2); Inter.book(c, 'part', out.sum - out.car2); Inter.book(c, 'wage', out.wage); Inter.book(c, 'prim', out.prim);
    if (r.mate) mood(c, (r.mate.out ? -2 : r.mate.rank <= 5 ? 2.5 : r.mate.rank <= 11 ? 1 : -1) + [0.5, -1, 0][b.ord | 0]);
    if (r.mate && !r.mate.out && !r.out && r.mate.rank < r.rank && b.ord !== 1) mood(c, 0.5);
    Motoriste.afterRace(c, u);
    { const L = [r.out ? 99 : r.rank, r.mate ? (r.mate.out ? 99 : r.mate.rank) : 50], best = Math.min(...L), k = u * 12 / Math.max(6, Career.races(c));
      for (const p of L) fans(c, 0.5 * k * (p === 1 ? 1.8 : p <= 3 ? 1.1 : p <= 5 ? 0.6 : p <= 10 ? 0.25 : p === 99 ? -0.5 : -0.3));          /* ÷2 : les fans personnels comptent déjà le résultat du pilote (compteur unique, C10 v3) */
      if (u === 1) { if (best === 1) dis(c, 'win'); if (best <= 3) dis(c, 'pod'); if (r.mate && Math.max(...L) <= 10) dis(c, 'duo'); if (r.mate && Math.max(...L) < 99) dis(c, 'fin'); } }
    mood(c, r.out ? -1 : r.rank <= 5 ? 2.5 : r.rank <= 11 ? 1 : -1, 0);          // le pilote engagé que tu conduis profite aussi de tes résultats
    return out;
  }
  /* budget d'une course, pour l'écran : recettes sûres, dépenses, et les places qui équilibrent le compte */
  function budget(c) {
    const w = W(c), inn = { spon: (c.contract && c.contract.per) || 0, part: R10(c.boss.part.reduce((a, p) => a + p.p, 0) * w), bonus: R10(c.boss.part.reduce((a, p) => a + p.x, 0) * w) };
    const k = costs(c, { dmg: 15, mate: { out: false } }), out = { wage: wages(c), staff: staffCost(c), run: k.entry + k.tyres + k.parts + k.repair + Motoriste.revAvg(c) };
    const fixed = inn.spon + inn.part, spend = out.wage + out.staff + out.run; let even = 0;
    for (let p = 1; p <= NC - 1; p++) if (fixed + payAt(c, p) - primAt(c, p) + payAt(c, p + 1) - primAt(c, p + 1) >= spend) even = p;
    return { inn, out, fixed, spend, even, win: R10(w) };
  }
  /* plafond de dépenses : ce que l'écurie peut mettre dans la voiture pendant la saison. Les salaires des pilotes et les frais de course n'y
     comptent pas. capDue : la paie du personnel des courses qui restent, réservée d'avance pour ne jamais dépasser ;
     room : ce qui reste ; fits : un achat de n passe-t-il ? */
  const cap = (c) => R50(W(c) * Math.max(6, Career.races(c)) * K.cap * (1 - 0.15 * clamp(c.crisis | 0, 0, 3)));          /* crise : plafond −15 % par niveau (C1 v3) */
  const capUsed = (c) => { const f = Inter.fin(c); return (f.garage | 0) + (f.rd | 0) + (f.fac | 0) + (f.staff | 0); };
  const capDue = (c) => staffCost(c) * Math.max(0, Career.races(c) - c.round);
  const room = (c) => Math.max(0, cap(c) - capUsed(c) - capDue(c)), fits = (c, n) => !on(c) || (!(c.debt > 0) && n <= room(c));          // volet C : endetté, on ne dépense plus dans la voiture avant d'avoir remboursé
  /* prime des constructeurs, en fin de saison (avant la remise à zéro du classement) */
  function ctrPrize(c) { const i = Meta.teamStandings(c).findIndex((r) => r.t === c.boss.t); return i < 0 ? { rank: 0, n: 0 } : { rank: i + 1, n: R50(W(c) * Career.races(c) * K.ctr * Math.pow(0.85, i)) }; }

  /* partage des bénéfices, en fin de saison : au-delà d'une réserve, l'équipe touche sa part. Le plafond empêchant de tout dépenser, une
     écurie qui gagne s'enrichissait sans fin. La réserve suffit toujours pour engager l'écurie dans la catégorie au-dessus et y démarrer.
     div : la division de la saison prochaine, si elle est connue */
  function reserve(c, div) { const up = Pilote.nextCat(c.cat, c); return R50(Math.max(K.keep * W(c), K.keep * winPay(c, c.cat, div == null ? c.div : div), up && CAT[up] ? 2 * entryPrice(c, up) : 0)); }
  const shareDue = (c, div) => R50(Math.max(0, c.money - reserve(c, div)) * K.share);
  function shareOut(c, div) { const n = shareDue(c, div); if (n > 0) { c.money -= n; Inter.book(c, 'share', n); mood(c, 5); mood(c, 5, 0); } return n; }

  /* ---------- fonder, racheter, vendre ---------- */
  const make = (o) => ({ t: o.t, name: Ecuries.clean(o.name, Ecuries.NAME) || 'Mon écurie', col: o.col, c2: o.c2, cpt: o.cpt == null ? -1 : o.cpt, cs: 0, since: o.since, how: o.how, sig: o.sig || '', crest: o.crest ? Blason.san(o.crest) : null, eng: null, ord: 0, mate: null, m0: null, car: 0, av: 0, d0: null, rd2: LV0(), fan: 10, com: 0, auto: { t: 1, p: 0, c: 1 }, dis: { s: 0, n: {}, got: [] }, part: [], cand: [], hist: [] });
  function seat(c, t) {          // le pilote prend le volant n° 1 de la place t, sans contrat ni salaire
    const d = Pilote.dcOf(c); d.team = c.team = t; d.years = c.contractLeft = 3; d.salary = c.salary = 0; d.status = 1; d.goal = null; c.offers = []; c.sat = 60;
    d.recog[t] = Math.max(d.recog[t] || 0, 50); d.h2h = { s: c.season, q: [0, 0], r: [0, 0] };
  }
  const freeMate = (c) => { const d = mate(c); if (!d) return; let x = deal(c, d, false); if (x.st === 'no') { const L = cands(c).filter((o) => o.st !== 'no').sort((a, b) => b.d.skill - a.d.skill); if (L[0] && canHire(c)) { hire(c, L[0].i); return; } x = deal(c, d, true); } sign(c, d, x.k, 1); };
  /* carrière neuve : la place de la plus petite écurie (o = { name, col, c2, cpt }) */
  function found(c, o) {
    const t = TEAMS.map((q, i) => i).sort((a, b) => c.tr[a] - c.tr[b])[0];
    c.boss = make({ t, name: o.name, col: o.col, c2: o.c2, cpt: o.cpt, since: c.season, how: 'new', sig: o.sig, crest: o.crest }); if (c.boss.cpt >= 0) c.boss.cs = c.season; if (o.eng) Motoriste.start(c, o.eng); Career2.setFanRating(c, Math.max(Career2.fanRating(c), clamp(c.rep, 10, 100)));          /* fonder ne fait pas perdre ses fans personnels */
    Argent.rescale(c, Argent.BOSS / Argent.SEASON);          // le contrat tiré pour un pilote passe à l'échelle d'une écurie
    seat(c, t); c.staff = { eng: 0, tech: 0 }; c.rd.fac = 0; delete c.rd.fw; delete c.rd.fn; c.money = R50(K.start * W(c));
    scout(c); freeMate(c); c.contract = Object.assign(Career.mkContract(Object.assign({}, c.contract)), { per: title(c, 0) });
    return c.boss;
  }
  /* rachat, à l'intersaison : les trois plus petites écuries ; le prix suit leur force */
  const open = (c) => !!c && Pilote.on(c) && c.round === 0 && !(c.wk && c.wk.s === c.season && c.wk.done.length);
  const priceOf = (c, t) => R50(W(c) * (K.cash + Career.races(c) * (0.36 + 1.6 * Math.max(0, c.tr[t] - 0.18))));
  function market(c) {
    if (!open(c) || on(c) || c.season < 2 || (typeof Recit !== 'undefined' && Recit.act1(c))) return [];
    return TEAMS.map((q, i) => i).sort((a, b) => c.tr[a] - c.tr[b]).slice(0, 3).map((t) => ({ t, tr: c.tr[t], price: priceOf(c, t), fac: Math.round(c.tr[t] * facMax(c) * 0.7), ok: c.money >= priceOf(c, t) }));
  }
  function buy(c, t, o) {
    const q = market(c).find((x) => x.t === t); if (!q || !q.ok) return false; const T0 = TEAMS[t];
    const cash = R50(W(c) * K.cash); c.money += cash - q.price; Inter.book(c, 'team', q.price - cash); Inter.stash(c); const e0 = ecoOf(c) * Argent.seasonK(c);
    c.boss = make({ t, name: (o && o.name) || T0.name, col: o && o.col != null ? o.col : T0.body, c2: o && o.c2 != null ? o.c2 : parseInt(T0.c2.slice(1), 16), cpt: Concept.forTeam(t, c.seed), since: c.season, how: 'buy' }); Career2.setFanRating(c, Math.max(Career2.fanRating(c), clamp(Math.round(0.6 * c.rep), 10, 100)));
    Argent.rescale(c, ecoOf(c) / e0); seat(c, t); Inter.load(c); c.staff = { eng: 0, tech: 0 }; c.rd.fac = q.fac; delete c.rd.fw; delete c.rd.fn;
    scout(c); freeMate(c); if (c.contract) c.contract.per = title(c, 0); c.sponsorOffers = []; if (typeof Career2 !== 'undefined') Career2.sponsorOffers(c);
    mail(c, 'Bienvenue chez toi', '{t} est à toi. Tu gardes le volant n° 1 ; choisis ton coéquipier, tes partenaires et ton budget avant la première course.', { t: c.boss.name });
    resync(); return true;
  }
  const value = (c) => { let f = 0; for (let i = 1; i <= (c.rd.fac | 0); i++) f += i; return R50(0.75 * (priceOf(c, c.boss.t) - K.cash * W(c)) + 0.35 * K.fac * W(c) * f); };
  /* vente : l'argent, et un contrat de premier pilote dans la même écurie, qui reprend son nom d'origine. stay = false : tu pars signer ailleurs */
  const canSell = (c) => on(c) && open(c) && c.boss.since < c.season;          // après une saison complète : fonder puis revendre aussitôt aurait donné la caisse de départ et le prix de l'écurie
  function sell(c, stay, force) {
    if (!on(c) || !open(c) || (!force && stay !== false && !canSell(c))) return 0; const n = force ? Math.round(value(c) * 0.6) : canSell(c) ? value(c) : Math.round(value(c) / 2), was = c.boss.name, t = c.boss.t, d = Pilote.dcOf(c);          // volet C : partir dès la première saison reste possible, mais l'écurie se vend moitié prix ; v7 : vente forcée de faillite à 60 % (le prix plein reste la sortie volontaire)
    if (c.boss.av === 1) swap(c); else if (c.boss.av < 0) { c.boss.d0 = c.boss.m0 = null; c.boss.av = 0; }          // tu repars avec ton propre pilote
    const e0 = ecoOf(c); c.money += n; Inter.book(c, 'sale', n); c.boss = null; Argent.rescale(c, ecoOf(c) * Argent.seasonK(c) / e0); c.staff = { eng: 0, tech: 0 }; c.rd.fac = 0; delete c.rd.fw; delete c.rd.fn; if (c.contract) c.contract.per = 0;
    d.status = 1; d.years = c.contractLeft = 1; d.salary = c.salary = Pilote.salaryFor(c, t, 1); d.goal = Pilote.goalFor(c, t, 1, rngOf(c, 5));
    if (stay !== false) c.offers = [];
    if (typeof Career2 !== 'undefined') { Career2.sponsorOffers(c); Career2.mail(c, Ecuries.view(Game.root, t).name, 'Écurie vendue', '{o} change de mains pour {m}. Tu y restes premier pilote pour une saison, sous le nom de {t}.', { o: was, m: fmtMoney(n), t: Ecuries.view(Game.root, t).name }); }
    resync(); return n;
  }

  /* C1/C11 v7 · faillite définitive du patron (déclenchée par Career.endSeason, seuils dans Argent.bankruptRisk) :
     l'écurie est vendue d'office à 60 % de sa valeur, les créanciers prennent ce qu'ils peuvent dans le produit de la
     vente, le reste de la dette est effacé (restructuration), et le joueur RESTE premier pilote de la même équipe pour
     une saison, avec une prime de signature de deux salaires : la carrière continue, seul le statut de patron est perdu.
     Il pourra racheter une écurie plus tard au marché, comme n'importe quel pilote. Rend le bilan affiché et sauvegardé. */
  function bankruptcy(c) {
    if (!on(c)) return null;
    const was = c.boss.name, debt0 = Math.max(0, c.debt || 0), full = value(c), n = sell(c, true, true);
    if (!n && on(c)) return null;
    const paid = Math.min(Math.max(0, c.money), debt0); c.money -= paid; const writtenOff = debt0 - paid;
    c.debt = 0; c.crisis = 0; c.crisisYears = 0; c.bankruptions = ((c.bankruptions | 0) + 1);
    const bonus = Math.round(2 * (c.salary || 0)); c.money += bonus;
    if (typeof Inter !== 'undefined') { if (paid) Inter.book(c, 'costs', paid); if (bonus) Inter.book(c, 'bonus', bonus); }
    c.rep = Math.max(0, Math.round(((c.rep || 0) - 8) * 10) / 10);
    if (typeof Career2 !== 'undefined' && Career2.setFanRating) Career2.setFanRating(c, Math.max(10, Career2.fanRating(c) - 15));
    return { team: was, value: full, sold: n, debt: debt0, paid, writtenOff, bonus, cash: Math.round(c.money), salary: c.salary || 0 };
  }

  /* ---------- fin de saison ---------- */
  /* offres faites à un patron (Pilote.endSeason) : engager l'écurie dans la catégorie au-dessus, ou tout vendre pour le volant d'une grande écurie */
  /* où emmener ton écurie, sport par sport : tous se rejoignent depuis le karting (les filières de 13g-pilote.js ne partent pas toutes de là) */
  const WAYS = { kart: ['freg', 'late', 'midget', 'legends', 'tour'], freg: ['fesp', 'fe', 'indy'], fesp: ['gp', 'fe', 'indy'], late: ['truck', 'mod', 'smod'], truck: ['stock', 'heavy'], stock: ['retro', 'indy'], legends: ['late', 'smod'], midget: ['mod', 'rx'], mod: ['sprint', 'rx'], sprint: ['smod'], tour: ['gt', 'heavy', 'rx', 'drift'], gt: ['endu', 'drift'], endu: ['hyper'] };
  /* la voie directe toujours, et trois autres au plus, qui changent d'une saison à l'autre */
  const ways = (c) => { const L = WAYS[c.cat]; if (!L) return null; const r = L.slice(1), k = r.length > 3 ? c.season % r.length : 0; return [L[0]].concat(r.slice(k), r.slice(0, k)).slice(0, 4); };
  const entryPrice = (c, cat) => R50(1.5 * winPay(c, cat, 0));
  function endSeason(c, sm, pick) {
    const d = Pilote.dcOf(c), rank = sm.rank, up = Pilote.nextCat(c.cat, c), good = rank <= 2 || (c.div === C.divs.length - 1 && rank <= 3), offers = [];
    const cs = Meta.teamStandings(c), i = cs.findIndex((r) => r.t === c.boss.t), q = cs[i];
    c.boss.hist.push({ s: c.season, cat: c.cat, div: c.div, r: i + 1, p: q ? q.p : 0, w: q ? q.w : 0 }); while (c.boss.hist.length > 40) c.boss.hist.shift();
    for (const cat of ways(c) || (up ? [up] : []).concat(Pilote.ladderOf(c.cat, c).alt[c.cat] || [])) if (good && (c.crisis | 0) < 2 && CAT[cat])          /* crise niv. 2 : pas d'entrée plus haut tant que la dette tient (C1 v3) */ offers.push({ team: c.boss.t, years: 3, salary: 0, bonus: 0, renew: false, status: 1, goal: null, cat, kind: 'bossup', price: Math.min(entryPrice(c, cat), R50(Math.max(0, c.money) * K.entryMax)) });
    const best = TEAMS.map((t, k) => k).filter((k) => k !== c.boss.t).sort((a, b) => c.tr[b] - c.tr[a])[0];
    if (rank === 1 || (rank <= 3 && d.recog[best] >= 70)) pick(best, 1, '', 'bosssell');
    if (good && up) pick(best, 2, up, 'bosssell');          // monter sans ton écurie : signer chez une autre, dans la catégorie au-dessus
    return offers;
  }
  /* engager l'écurie dans une autre catégorie : droit d'entrée, matériel à refaire (la force de l'écurie recule) */
  function enter(c, o) {
    if (c.money < (o.price | 0)) return false; const t = c.boss.t;
    c.money -= o.price | 0; Inter.book(c, 'team', o.price | 0); Inter.stash(c); Pilote.moveCat(c, o.cat); Inter.load(c);
    c.tr[t] = clamp(0.28 + (c.tr[t] - 0.28) * 0.5, 0.25, 0.7); Local.season(c); c.rd.fac = Math.min(c.rd.fac | 0, facMax(c)); c.offers = []; Pilote.dcOf(c).h2h = { s: c.season, q: [0, 0], r: [0, 0] };
    c.boss.cs = 0; Motoriste.start(c, null); mail(c, 'Un nouveau sport, un nouveau moteur', 'En {k}, il te faut un autre matériel : choisis-le avant la première séance, dans Voiture, Moteur et châssis.', { k: CAT[o.cat].name }); resync();
    /* le sport d'au-dessus coûte bien plus cher : le nouveau sponsor avance de quoi courir (sans cela, une écurie de karting ne pouvait pas en sortir) */
    const need = R50(K.entryCash * W(c)), plus = need - c.money; if (plus > 0) { c.money = need; Inter.book(c, 'spon', plus); mail(c, 'Une avance pour démarrer', 'Ton nouveau sponsor croit en ton écurie : il avance {m} pour lancer la saison en {k}.', { m: fmtMoney(plus), k: CAT[o.cat].name }); }
    c.boss.part = []; c.sponsorOffers = []; if (typeof Career2 !== 'undefined') Career2.sponsorOffers(c); if (c.contract) c.contract.per = title(c, 0);
    return true;
  }
  /* nouvelle saison (Career.endSeason, une fois la saison ouverte) : sponsor reconduit d'office, partenaires et recrues, contrat du coéquipier */
  function season(c, rank) {
    if (!on(c)) return; const b = c.boss, d = mate(c), m = b.mate, wk = Motoriste.season(c, rank | 0);
    if (wk === 'works') mail(c, 'Ton moteur d\'usine', '{m} n\'a pas oublié votre saison : tu reçois maintenant le même moteur que son équipe d\'usine. Il pousse plus fort et coûte moins cher.', { m: Motoriste.eng(c).n }, true);
    else if (wk === 'lost') mail(c, 'Retour au moteur client', '{m} garde ses moteurs d\'usine pour les écuries de tête. Un bon championnat te les rendra.', { m: Motoriste.eng(c).n }, true);
    b.part = []; b.cs = 0; if (c.contract) c.contract.per = R10(title(c, 0) * 0.85); { const of = c.offers; seat(c, b.t); c.offers = of; } scout(c);
    seat0(c); if (b.av === 1) { b.mate = { n: '', k: 0, y: 5, mo: 70 }; return; }
    if (!m || !d) { freeMate(c); return; }
    if (d.name !== m.n) { const x = deal(c, d, true); sign(c, d, x.k, 3); mail(c, 'Nouveau coéquipier', '{o} raccroche. {m}, un jeune de ton équipe, prend son volant ; tu peux encore choisir quelqu\'un d\'autre avant la première course.', { o: m.n, m: d.name }); return; }
    m.y--; if (m.y > 0 && m.mo >= 20) return;
    const x = deal(c, d, true);
    if (m.mo < 25 || x.st === 'no') {          // il s'en va : le meilleur pilote qui accepte prend sa place
      const L = cands(c).filter((o) => o.st !== 'no').sort((a, z) => z.d.skill - a.d.skill);
      if (L[0] && hire(c, L[0].i)) { mail(c, 'Ton coéquipier s\'en va', m.mo < 25 ? '{o} ne se sentait plus soutenu et quitte l\'écurie. {m} le remplace.' : '{o} rejoint une écurie plus forte. {m} le remplace.', { o: m.n, m: mate(c).name }); return; }
    }
    const mo = m.mo; sign(c, d, x.k, 1); b.mate.mo = mo;
    mail(c, 'Contrat prolongé', '{m} prolonge d\'une saison, pour {w} par course. Tu peux encore choisir quelqu\'un d\'autre avant la première course.', { m: d.name, w: fmtMoney(mateWage(c)) });
  }
  /* le pilote engagé que tu conduis : il vieillit comme les autres (Meta.ageing) ; en fin de contrat il prolonge, ou s'en va et ton propre
     pilote reprend le volant */
  function seat0(c) {
    const b = c.boss, d = b.d0, m = b.m0; if (!d) { b.m0 = null; b.av = b.av < 0 ? 0 : b.av; return; }
    const bye = (t) => {
      if (b.av === 1) {          // ton propre pilote a déjà l'autre voiture : le meilleur qui accepte prend le volant libre, sinon un jeune
        b.d0 = Meta.rookie(rngOf(c, 13)); const L = cands(c).filter((o) => o.st !== 'no').sort((a, z) => z.d.skill - a.d.skill)[0]; if (!L || !hire(c, L.i, 0)) sign(c, b.d0, deal(c, b.d0, true).k, 2, 0);
        mail(c, 'Un pilote s\'en va', '{o} quitte l\'écurie. {m} le remplace ; tu peux encore choisir quelqu\'un d\'autre avant la première course.', { o: d.name, m: b.d0.name }); return;
      }
      b.d0 = b.m0 = null; b.av = 0; mail(c, 'Un volant se libère', t, { o: d.name });
    };
    if (Meta.ageing(d, rngOf(c, 9))) { bye('{o} prend sa retraite. Tu reprends son volant ; tu peux engager quelqu\'un avant la première course.'); return; }
    if (m) { m.y--; if (m.y > 0 && m.mo >= 20) return; }
    const x = deal(c, d, true); if ((m && m.mo < 25) || x.st === 'no') { bye('{o} quitte l\'écurie. Tu reprends son volant ; tu peux engager quelqu\'un avant la première course.'); return; }
    const mo = m ? m.mo : 65; sign(c, d, x.k, 1, 0); b.m0.mo = mo;
    mail(c, 'Contrat prolongé', '{m} prolonge d\'une saison, pour {w} par course. Tu peux encore choisir quelqu\'un d\'autre avant la première course.', { m: d.name, w: fmtMoney(wageOf(c, 0)) });
  }
  /* ---------- services confiés à l'équipe ----------
     t : technique (pièces de la voiture, usine, personnel technique), p : pilotes (un meilleur pilote si le budget le permet ; jamais
     à la place de celui que tu conduis), c : commercial (partenaires, sponsor). Toujours prudente : elle garde de quoi courir
     trois courses. start : juste avant une séance */
  const SVC = ['t', 'p', 'c'];
  function manage(c, start) {
    if (!on(c)) return; const b = c.boss, said = [], say = (s, p) => said.push([s, p]), left = () => c.money - 3 * budget(c).spend;
    const me = Math.min(Career.rankOf(c, 0), Career.rankOf(c, mid(c))), est = c.round > 1 ? me + 2 : 12, net = (r) => (r > NC ? 0 : payAt(c, r) - primAt(c, r)), sure = () => { const q = budget(c); return q.fixed + net(est) + net(est + 4) - q.spend; };
    if (b.auto.c) {
      for (const o of partOffers(c).sort((x, y) => y.p + y.x * 0.4 - x.p - x.x * 0.4)) if (b.part.length < slots(c) && signPart(c, o.b)) say('Partenaire signé : {p}.', { p: o.b });
      if (start && c.round === 0 && c.sponsorOffers.length && Career2.pickSponsor(c, Math.min(1, c.sponsorOffers.length - 1))) say('Sponsor principal signé : {p}.', { p: c.contract.brand });
      if (b.com < STAFF.max && b.com < 1 + c.div && left() > staffPrice(c, 'com') && staffUp(c, 'com') === 'ok') say('Responsable commercial : niveau {n}.', { n: b.com });
    }
    if (b.auto.p && canHire(c)) {
      const s = b.av === 1 ? -1 : 1, d = s > 0 ? mate(c) : null;          // l'autre volant, sauf si ton propre pilote l'occupe
      if (d) for (const o of cands(c).filter((x) => x.st !== 'no' && x.d.skill > d.skill + 0.05).sort((x, y) => y.d.skill - x.d.skill)) if (sure() - (o.wage - wageOf(c, 1)) >= 0) { hire(c, o.i, 1); break; }
    }
    if (b.auto.t && Motoriste.due(c) && left() > 0 && Motoriste.service(c)) say('Moteurs révisés : ils sont comme neufs.');
    if (b.auto.t && Dev.on(c)) {
      const P = Dev.prof(c), keys = () => Dev.shelves(c).reduce((a, x) => a.concat(x.L), []);
      for (let n = 0; n < 6; n++) {          // les pièces, la ligne la plus en retard d'abord, tant que la caisse le permet
        const k = keys().filter((x) => ['ok', 'gap'].includes(Dev.state(c, x)) && left() > (Dev.state(c, x) === 'gap' ? fabPrice(c, x, 1) : Dev.price(c, x))).sort((x, y) => Dev.lvOf(c, x) - Dev.lvOf(c, y))[0];
        if (!k || !(Dev.state(c, k) === 'gap' ? Dev.copy(c, k) : Dev.start(c, k, { br: k === 'u:body' && Career2.useless(c, 'pass') ? 2 : 1 }))) break;
      }
      const L = [];          // un seul gros achat à la fois, le moins cher d'abord
      if (!c.rd.fw && (c.rd.fac | 0) < facMax(c)) L.push([facPrice(c) * 0.8, facPrice(c), () => Dev.buyFac(c) && say('Travaux lancés : {lab}, dans {n} jours.', { lab: Local.name(Local.lvOf(c, c.rd.fac)), n: Local.works(c).l })]);
      for (const p of ['tech', 'eng']) if (staffLv(c, p) < STAFF.max) L.push([staffPrice(c, p), staffPrice(c, p), () => staffUp(c, p) === 'ok' && say('{lab} : niveau {n}.', { lab: STAFF[p].name, n: c.staff[p] })]);
      const x = L.sort((p, q) => p[0] - q[0]).find((q) => fits(c, q[1])); if (x && left() > x[1]) x[2]();
    }
    for (const [s, p] of said) mail(c, 'Ton équipe s\'en est occupée', s, p, true);
  }
  function setAuto(c, k, v) { if (!on(c) || !SVC.includes(k)) return false; c.boss.auto[k] = v ? 1 : 0; if (v) manage(c); return true; }

  const canCpt = (c) => canHire(c) && !Motoriste.on(c) && c.boss.cs !== c.season;
  function setCpt(c, i) { if (!canHire(c) || !CONCEPTS[i]) return false; c.boss.cpt = i; c.boss.cs = c.season; resync(); return true; }
  function rename(c, p) { const b = c.boss; if (p.name != null) b.name = Ecuries.clean(p.name, Ecuries.NAME) || b.name; if (p.col != null) b.col = p.col; if (p.c2 != null) b.c2 = p.c2; resync(); }

  /* ---------- sauvegarde : tout est borné (12-save.js) ---------- */
  const I = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.round(clamp(v, a, b)) : d), F = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d), S = (v, n) => Ecuries.clean(v, n);
  function sanDrv(d) {
    if (!d || typeof d !== 'object') return null; const n = S(d.name, 24); if (!n) return null;
    return { name: n, age: I(d.age, 16, 60, 22), skill: F(d.skill, 0, 1, 0.4), pot: F(d.pot, 0, 1, 0.6), trait: TRAIT_IDS.includes(d.trait) ? d.trait : 'reg', aggr: F(d.aggr, 0, 1, 0.5), wins: I(d.wins, 0, 9999, 0), titles: I(d.titles, 0, 99, 0), starts: I(d.starts, 0, 99999, 0), grudge: 0, rookie: d.rookie === true };
  }
  function san(x, rd, rep) {
    if (!x || typeof x !== 'object' || !(x.t >= 0 && x.t < TEAMS.length)) return null;
    const m = x.mate && typeof x.mate === 'object' ? x.mate : null, b = make({ t: I(x.t, 0, TEAMS.length - 1, 0), name: x.name, col: I(x.col, 0, 0xffffff, 0xffc400), c2: I(x.c2, 0, 0xffffff, 0x161b2e), cpt: I(x.cpt, -1, CONCEPTS.length - 1, -1), since: I(x.since, 1, 999, 1), how: x.how === 'buy' ? 'buy' : 'new', sig: Blason.clean(x.sig), crest: x.crest && typeof x.crest === 'object' ? x.crest : null });
    b.eng = Motoriste.san(x.eng); b.cs = I(x.cs, 0, 999, 0); b.ord = I(x.ord, 0, PATRON_ORD.length - 1, 0);
    const ctr = (q) => (q && typeof q === 'object' ? { n: S(q.n, 24), k: F(q.k, 0, 2, 0.1), y: I(q.y, 0, 5, 1), mo: F(q.mo, 0, 100, 60) } : null);
    b.mate = ctr(m); b.m0 = ctr(x.m0); b.car = I(x.car, 0, 1, 0); b.d0 = sanDrv(x.d0); b.av = b.d0 ? (x.av === 1 ? 1 : -1) : 0; if (!b.d0) b.m0 = null;          // écurie d'avant les deux pilotes : tu conduis le tien
    for (const d in b.rd2) b.rd2[d] = I(x.rd2 ? x.rd2[d] : rd && rd[d], 0, RD_MAX, 0);          // ... et les deux voitures ont les mêmes pièces
    b.fan = F(x.fan, 0, 100, clamp(+rep || 10, 10, 100)); b.com = I(x.com, 0, STAFF.max, 0); for (const k of SVC) b.auto[k] = x.auto && x.auto[k] ? 1 : 0;          // écurie d'avant les services : tu gardes la main partout
    if (x.dis && typeof x.dis === 'object') { b.dis.s = I(x.dis.s, 0, 999, 0); for (const k of Object.keys(x.dis.n && typeof x.dis.n === 'object' ? x.dis.n : {})) { const n = PATRON_DIS.some((q) => q.id === k) ? I(x.dis.n[k], 0, 99, 0) : 0; if (n) b.dis.n[k] = n; } if (Array.isArray(x.dis.got)) b.dis.got = PATRON_DIS.map((q) => q.id).filter((k) => x.dis.got.includes(k)).sort((a, b) => x.dis.got.indexOf(a) - x.dis.got.indexOf(b)); }
    if (Array.isArray(x.part)) b.part = x.part.slice(0, 3).filter((p) => p && PATRON_PART[p.k]).map((p) => ({ b: Marques.clean(S(p.b, 30) || 'Partenaire'), k: p.k, p: F(p.p, 0, 0.5, 0), x: F(p.x, 0, 0.5, 0) }));
    if (Array.isArray(x.cand)) b.cand = x.cand.slice(0, 8).map((o) => { if (!o || typeof o !== 'object') return null; if (o.id) return { id: I(o.id, 1, NC - 1, 1), n: S(o.n, 24) }; const d = sanDrv(o.d); return d ? { id: 0, d } : null; }).filter(Boolean);
    if (Array.isArray(x.hist)) b.hist = x.hist.slice(-40).filter((h) => h && typeof h === 'object').map((h) => ({ s: I(h.s, 1, 999, 1), cat: CAT[h.cat] ? h.cat : 'stock', div: I(h.div, 0, C.divs.length - 1, 0), r: I(h.r, 0, 99, 0), p: I(h.p, 0, 99999, 0), w: I(h.w, 0, 99, 0) }));
    return b;
  }
  return { on, W, winPay, share, payAt, primAt, base, image, title, mate, mid, mateWage, wageOf, wages, drv, isYou, carOf, seatOf, ace, swap, canDrive, drive, leadId, lead, unlead, levels, evenUp, comeback, deal, cands, canHire, hire, paceK, mood, slots, partOffers, signPart, staffCost, staffLv, staffPrice, staffUp, fanAt, fans, dis, manage, setAuto, facPrice, fabPrice, costs, race, budget, cap, capUsed, capDue, room, fits, ctrPrize, reserve, shareDue, shareOut,
    found, open, priceOf, market, buy, value, canSell, sell, bankruptcy, endSeason, enter, entryPrice, season, canCpt, setCpt, rename, facMax, san };
})();

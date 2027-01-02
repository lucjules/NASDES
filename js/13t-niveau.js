'use strict';
/* =====================================================================
   13t. ÉTOILES ET NIVEAU DE JOUEUR (docs/ETOILES-ET-NIVEAU.md)
   - Les étoiles : gagnées dans tout ce qui n'est pas une carrière (la carrière a l'argent). Une seule bourse pour tout le jeu, qui se dépense :
     karts et tenues du Kart fun (15zzzi), éditions de catégorie (15zzj1). meta.et = { t : gagnées en tout, d : dépensées }.
   - Le niveau de joueur : il monte quand on joue à n'importe quoi, et débloque des motifs, des casques et des gants (LOTS). meta.lv = points.
   - Les trophées de catégorie : quatre par catégorie, et quatre pour le Kart fun (finir, gagner, 10 et 30 victoires), lus dans les comptes
     meta.ct = { catégorie : [courses finies, victoires] }. Ils ne sont pas enregistrés à part : les comptes ne baissent jamais.
   Rien ici ne rend plus rapide.
   ===================================================================== */
const Progres = (() => {
  const MAX = 50, NAMES = ['', 'Bronze', 'Argent', 'Or', 'Platine'];
  /* niveau, genre (pat : motif, hpat : casque, gst : gants, kit, smk : fumée, rimSt : jantes), rang dans sa liste (05d-livery.js, 15q-custom.js) : le nom vient de la liste */
  const LOTS = [[2, 'gst', 3], [4, 'pat', 'vague'], [5, 'kit', 3], [6, 'hpat', 17], [7, 'kit', 5], [8, 'pat', 'eclats'], [9, 'kit', 4], [10, 'hpat', 18], [12, 'smk', 11], [13, 'pat', 'pixel'], [15, 'pat', 'toile'], [16, 'gst', 4], [18, 'rimSt', 8], [20, 'hpat', 19], [22, 'pat', 'lave'], [25, 'pat', 'rayons'], [28, 'rimSt', 9], [30, 'pat', 'galaxie'], [35, 'pat', 'ecaille'], [40, 'hpat', 20], [45, 'pat', 'arcenciel'], [50, 'pat', 'diamant']];
  /* trophées de catégorie : [nom, ce qu'il faut, compte lu (0 courses finies, 1 victoires), seuil] */
  const TIERS = [['Premiers tours', 'Finir une course', 0, 1], ['Première victoire', 'Gagner une course', 1, 1], ['Habitué de la victoire', 'Gagner 10 courses', 1, 10], ['Maître', 'Gagner 30 courses', 1, 30]];
  const int = (x, b) => (typeof x === 'number' && isFinite(x) ? clamp(Math.round(x), 0, b) : 0);

  /* ---------- niveau ---------- */
  const cost = (n) => 100 + 20 * (n - 1);          // points pour passer du niveau n au suivant
  /* où en est-on : niveau, points dans ce niveau, points qu'il demande */
  function at(xp) { let n = 1, r = xp | 0; while (n < MAX && r >= cost(n)) r -= cost(n++); return { n, in: n < MAX ? r : 0, need: n < MAX ? cost(n) : 0 }; }
  const level = (m) => at((m && m.lv) | 0).n;
  const next = (n) => LOTS.find((l) => l[0] > n) || null;
  const lotName = (l) => (l[1] === 'pat' ? T('Motif {n}', { n: T((LIVERY.PATTERNS.find((p) => p.id === l[2]) || {}).name || '') }) : l[1] === 'hpat' ? T('Casque {n}', { n: T(CUSTOM.HPAT[l[2]]) }) : l[1] === 'kit' ? T(CUSTOM.KIT[l[2]]) : l[1] === 'smk' ? T('Fumée {n}', { n: T(CUSTOM.SMK[l[2]][0]).toLowerCase() }) : l[1] === 'rimSt' ? T('Jantes {n}', { n: T(CUSTOM.RIMST[l[2]]).toLowerCase() }) : T(CUSTOM.GST[l[2]]));

  /* ---------- étoiles ---------- */
  const E = (m) => m.et || (m.et = { t: 0, d: 0 });
  const stars = (m) => Math.max(0, E(m).t - E(m).d);          // ce qu'il y a dans la bourse
  function pay(m, n) { if (!(n >= 0) || stars(m) < n) return false; E(m).d += n; return true; }

  /* ---------- trophées de catégorie ---------- */
  const keys = () => CATEGORIES.map((k) => k.id).concat('fun');          // 'fun' : le mode Kart fun
  const keyName = (k) => (k === 'fun' ? T('Modes fun') : T(CAT[k].name));
  function tier(m, k) { const c = (m.ct && m.ct[k]) || [0, 0]; let n = 0; for (const t of TIERS) if (c[t[2]] >= t[3]) n++; return n; }
  const total = (m) => keys().reduce((a, k) => a + tier(m, k), 0);
  const famKeys = (f) => catGroups().filter((g) => g[0] === f).flatMap((g) => g[1].map((k) => k.id)).concat(f[0] === 'glisse' ? ['fun'] : []);
  /* en lignes pour la salle : le même format que les trophées du jeu */
  function rows(m, k) {
    const c = (m.ct && m.ct[k]) || [0, 0];
    return TIERS.map((t, i) => ({ id: 'c_' + k + '_' + (i + 1), fam: k, fname: keyName(k), shape: i + 1, metal: i + 1, ok: c[t[2]] >= t[3], name: T(t[0]) + ' · ' + keyName(k), sub: T(NAMES[i + 1]), lines: [T(t[1]), c[t[2]] >= t[3] ? T('Gagné') : t[3] > 1 ? T('Progression : {a} / {b}', { a: Math.min(c[t[2]], t[3]), b: t[3] }) : T('Pas encore gagné')] }));
  }

  /* ---------- sauvegarde ---------- */
  function san(m, o) {
    o.lv = int(m.lv, 1e7); const e = m.et && typeof m.et === 'object' ? m.et : {}; o.et = { t: int(e.t, 1e6), d: 0 }; o.et.d = Math.min(o.et.t, int(e.d, 1e6));
    o.ct = {}; if (m.ct && typeof m.ct === 'object') for (const k of keys()) { const c = m.ct[k]; if (Array.isArray(c)) { const n = int(c[0], 1e6); o.ct[k] = [n, Math.min(n, int(c[1], 1e6))]; } }
  }
  const medals = (m) => { let s = 0; for (const k in m.medals) s += m.medals[k]; return s; };
  /* sauvegarde d'avant la version 7 : ce qui a déjà été joué compte. m : meta, q : la mémoire de course rapide */
  function migrate(m, q) {
    const c = m.cnt || {}, B = (q && q.best) || {}; let w = 0; m.ct = {};
    const add = (k, n, v) => { if (!(n > 0) || (k !== 'fun' && !CAT[k])) return; const t = m.ct[k] || (m.ct[k] = [0, 0]); t[0] += n; t[1] += Math.min(n, v || 0); };
    for (const k in B) { const c0 = k.split(':')[0], ck = QMem.fun(c0) ? 'fun' : c0, [n, v, best] = B[k]; if (ck !== 'fun') w += v; if (best > 0) add(ck === 'fun' ? 'fun' : Epoques.catOf(ck), n, v); }          // places retenues par voiture et circuit : au moins une arrivée
    for (const k in m.cs || {}) add(k, m.cs[k].races, m.cs[k].wins);          // carrières
    m.lv = Math.round((c.races || 0) * 40 + (c.wins || 0) * 30 + Object.keys(m.ach).length * 25 + medals(m) * 15);
    m.et = { t: ((m.fun && m.fun.st) || 0) + medals(m) + Math.min(200, w), d: 0 };
  }

  /* ---------- fin de course (Game.settle) ---------- */
  /* photo des médailles avant la course : la différence après dit ce qu'elle vient d'apporter (celles du jour et de la semaine repartent de zéro) */
  const snap = (m) => ({ med: medals(m), day: (m.daily || {}).d, db: (m.daily || {}).best | 0, wk: (m.week || {}).w, wm: ((m.week || {}).m || []).reduce((x, y) => x + y, 0) });
  const before = (G) => (G.report ? null : snap(G.root.meta));
  const gained = (a, b) => Math.max(0, b.med - a.med) + Math.max(0, b.db - (b.day === a.day ? a.db : 0)) + Math.max(0, b.wm - (b.wk === a.wk ? a.wm : 0));
  /* la catégorie courue */
  function catNow(G) {
    if (Fun.active()) return 'fun'; if (G.mode === 'career' && !G.special && G.career) return G.career.cat;
    if (!G.special && !G.netRun && Save.quick.last && CAT[Save.quick.last.cat]) return Save.quick.last.cat;
    const d = G.curDisc && G.curDisc.id, k = CATEGORIES.find((c) => c.disc === d); return k ? k.id : '';
  }
  const inCareer = (G) => (G.mode === 'career' && !G.special) || !!G.careerSide || !!(G.qm && (G.qm.id === 'inv' || G.qm.car)) || !!(G.special && G.special.id === 'hist');          // l'argent, pas les étoiles
  function settle(G, was) {
    const r = G.report, m = G.root.meta, sp = G.special, R = G.race; if (!r || r.niv || !was) return null;
    if (R.cut || (sp && (sp.essai || sp.id === 'rejeu')) || (G.qm && G.qm.tr)) return null;          // course annulée, essai, rejeu : rien
    const n = G.cars.filter((c) => !c.absent).length, solo = n < 2 || G.soloRun(), out = !!r.out || !!G.player.dsq, rank = out || solo ? 0 : r.rank | 0, sec = clamp(G.time - (R.greenTime || 0) || 0, 0, 3600), duel = !!r.duel;
    if (sec < 15) return null;
    /* niveau : le temps de jeu, et un plus pour l'arrivée */
    const xp = Math.round(sec / 6) + (out ? 0 : rank === 1 ? 40 : rank && rank <= 3 && n > 3 ? 25 : 15), a = at(m.lv | 0), cat = catNow(G), t0 = cat ? tier(m, cat) : 0; m.lv = (m.lv | 0) + xp; const b = at(m.lv);
    /* étoiles : la place, puis un plus par médaille nouvelle */
    let st = 0;
    if (!inCareer(G)) {
      st = out ? 0 : sec < 45 || solo || !rank ? 1 : duel ? (rank === 1 ? 2 : 1) + (r.duel.over && r.duel.won ? 3 : 0) : n < 4 ? (rank === 1 ? 2 : 1) : rank === 1 ? 3 : rank <= 3 ? 2 : 1;
      st += gained(was, snap(m));
      if (r.champ && r.champ.done && r.champ.me === 1) st += 5;
      E(m).t += st;
    }
    /* trophées de catégorie : les courses à plusieurs, et pas les victoires très aidées */
    let won = 0;
    if (cat && rank && !duel && (!sp || sp.id === 'cup')) {
      const c = (m.ct || (m.ct = {}))[cat] || (m.ct[cat] = [0, 0]); c[0]++; if (rank === 1 && !(G.mode !== 'career' && !sp && G._assistedWhy)) c[1]++;
      const t1 = tier(m, cat); won = t1 > t0 ? t1 : 0;
    }
    r.niv = { st, xp, a, b, lots: LOTS.filter((l) => l[0] > a.n && l[0] <= b.n), cat, won, sec: Fiche.found(G, cat), purse: inCareer(G) ? null : stars(m) };
    G.persist(); return r.niv;
  }
  /* la ligne sous les résultats */
  function line(r) {
    const N = r && r.niv; if (!N) return ''; const p = (x) => (x.need ? Math.round(100 * x.in / x.need) : 100), up = N.b.n > N.a.n;
    return (N.purse == null ? '' : '<b class="nst">★ +' + N.st + '</b><small>' + T('{n} en poche', { n: N.purse }) + '</small>') +
      '<b class="nlv' + (up ? ' up' : '') + '">' + T('Niveau {n}', { n: N.b.n }) + '</b><i class="nbar" style="--a:' + (up ? 0 : p(N.a)) + '%;--b:' + p(N.b) + '%"></i><small>+' + N.xp + '</small>' +
      N.lots.map((l) => '<span>' + T('Débloqué : {n}', { n: escH(lotName(l)) }) + '</span>').join('') + (N.won ? '<span>' + tic('trophy') + escH(T(TIERS[N.won - 1][0]) + ' · ' + keyName(N.cat)) + '</span>' : '') + (N.sec || []).map((n) => '<span>' + tic('trophy') + escH(T('Voiture secrète trouvée : {n}', { n })) + '</span>').join('');
  }
  return { MAX, LOTS, TIERS, NAMES, at, level, next, lotName, stars, pay, keys, keyName, tier, total, famKeys, rows, san, migrate, before, settle, line };
})();
Object.assign(I18N.en, {
  'Premiers tours': 'First laps', 'Première victoire': 'First win', 'Habitué de la victoire': 'Regular winner', 'Maître': 'Master', 'Finir une course': 'Finish a race', 'Gagner une course': 'Win a race', 'Gagner 10 courses': 'Win 10 races', 'Gagner 30 courses': 'Win 30 races',
  'Motif {n}': '{n} pattern', 'Casque {n}': '{n} helmet', 'Niveau {n}': 'Level {n}', '{n} en poche': '{n} in hand', 'Débloqué : {n}': 'Unlocked: {n}', 'niveau de joueur {n}': 'player level {n}',
  'Vague': 'Wave', 'Éclats': 'Shards', 'Pixels': 'Pixels', 'Soleil levant': 'Rising sun', 'Galaxie': 'Galaxy', 'Diamant': 'Diamond', 'Torsade': 'Twist', 'Grande vague': 'Great wave', 'Gants argentés': 'Silver gloves', 'Gants néon': 'Neon gloves',
  '{n} est à toi pour {s} étoiles': '{n} is yours for {s} stars', '{n} : c\'est à toi !': '{n}: it\'s yours!', 'Acheter': 'Buy', 'Il te manque {n} étoiles. Elles se gagnent dans toutes les courses, sauf en carrière.': 'You need {n} more stars. You earn them in every race except in career.',
  'Tout': 'All', 'Général': 'General', 'NIVEAU DE JOUEUR': 'PLAYER LEVEL', 'Au niveau {n} : {x}': 'At level {n}: {x}', 'Niveau maximum : tout est débloqué.': 'Top level: everything is unlocked.', 'Trophées du jeu': 'Game trophies', 'Éditions': 'Editions',
  'Gagnées partout, sauf en carrière. Elles achètent des karts, des tenues et des éditions, au garage.': 'Earned everywhere except in career. They buy karts, outfits and editions in the garage.', '{w} victoire en {n} courses': '{w} win in {n} races', '{w} victoires en {n} courses': '{w} wins in {n} races', 'Pas encore courue': 'Not raced yet',
  'Carrières arrêtées': 'Ended careers', '{n} saison': '{n} season', '{n} saisons': '{n} seasons', 'Retirer': 'Remove', 'Retirer pour de bon ?': 'Remove for good?',
  'Une nouvelle carrière se prépare': 'A new career is coming', 'Elle arrivera dans une prochaine grande mise à jour. Ce jour-là, cette carrière s\'arrêtera : profites-en ! Ton palmarès, tes trophées, tes records et tes livrées resteront.': 'It will arrive in a big update. On that day, this career will end, so enjoy it! Your honours, trophies, records and liveries will stay.',
  'Une toute nouvelle carrière arrive dans une prochaine grande mise à jour. Ce jour-là, les carrières d\'aujourd\'hui s\'arrêteront. Ton palmarès, tes trophées, tes records et tes livrées resteront.': 'A brand new career is coming in a big update. On that day, today\'s careers will end. Your honours, trophies, records and liveries will stay.'
});

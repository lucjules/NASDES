'use strict';
/* Banc de l'Histoire (lot 6 du plan 2027 ; lot 8 : la voie Ovale ; lot 9 : la voie Vitesse ; lot 10 : la terre et l'embranchement complet).
   1. Textes : chaque phrase des fichiers de données (15zp acte 1, 15zt voie Ovale, 15zu formats, 15zv voie Vitesse,
      15zx terre, 15zy embranchement) a son anglais ; chaque texte d'écran du moteur (15zq, 15zu, 15zx, 15zy) est traduit ;
      longueur des cartes ; aucun accord de genre pour le pilote ; aucun nom de marque, de série ou de pilote réels.
   2. Pilote simulé : l'acte 1 puis la voie Ovale joués de bout en bout (prologue, saisons, rebonds, glace, gala,
      embranchement, Legends, Late models, Camions, Stock-car Régionale, Nationale et Élite, offres d'écuries, course
      finale) pour chaque difficulté et plusieurs niveaux de pilote, puis de même la voie Vitesse (Formule régionale,
      Formule électrique, Grand Prix Régionale, Nationale et Élite, Grand Prix de Port-Azur) ; manches simulées par Game.histSimRound (mêmes
      fonctions que le vrai règlement), choix tirés au sort (Hist.auto) ; la course finale est réglée sans 3D (la vraie
      est lancée au point 5). Vérifie : aucune erreur, arrivée à la fin de la voie, aucune saison orpheline, licence A,
      trophées de la voie.
   3. Rechargement : une partie rechargée dans une page neuve après chaque manche (localStorage repris tel quel), sur
      chaque voie ; l'état de l'histoire doit être identique avant et après.
   4. Lisibilité du lecteur de scènes sur 6 formats d'écran (texte qui déborde, boîte hors écran) ; captures dans --out.
   5. Formats de l'ovale, en vraie course : la Coupe des Champions (grille, noms, plateau), la voiture repêchée (un tour
      rendu à la relance, tours comptés juste ensuite), la phase finale de l'Élite (points remis à 1000 + 10 par victoire
      après la 12e manche), le spotter de l'ovale (messages entendus dans un peloton de short track).
   6. Formats de la vitesse, en vraie course : le Grand Prix de Port-Azur (grille, noms, plateau, radio d'Inès), la
      phase finale générique des carrières qui ne se déclenche plus dans une saison d'histoire (Élite du stock-car et du
      Grand Prix) mais toujours dans une carrière normale de stock-car (R4 : plus en Grand Prix, format de la série), les pénalités en secondes (ajoutées au temps de course), le faux
      départ (une seule pénalité, en secondes).
   Au point 2, chaque partie répond autrement aux invitations (les deux séances dans un ordre ou dans l'autre, une seule)
   et une sur trois répond d'abord « Je réfléchis » à Odile.
   7. L'embranchement : le point de reprise (deux touches, la saison en cours effacée, l'autre voie choisie malgré une
      tendance contraire), la question directe, « Je réfléchis » puis « Oui », la copie gardée après rechargement.
   8. Les deux séances en vraies courses (Vallon seul, Vieux béton à 16 depuis la 13e place : radio, écran d'arrivée,
      chiffres, scène suivante) et une soirée de terre (abandon en manche et au repêchage, finale A en fond de grille).
   Usage : node tools/harness/story.js [--out=/tmp/story] [--skip=pilot,reload,formats,oval,speed,fork,sessions,endu] [--paths=O,V,E] [--runs=1] */
const fs = require('fs'), path = require('path');
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const OUT = arg('out', ''), SKIP = arg('skip', '').split(','), PATHS = arg('paths', 'O,V,E,I').split(','), RUNS = +arg('runs', 9);          // --runs=1 : une seule partie par voie (Normal, 0,62)
const END = { O: 'owait', V: 'vwait', E: 'ewait', I: 'vwait' };          // lot 12 : I = voie Ovale, puis la passerelle de la monoplace d'ovale vers la voie Vitesse
const PATH_ACH = { O: ['h_oval', 'h_steps'], V: ['h_speed'], E: ['h_speed', 'h_endu', 'h_clock'], I: ['h_oval', 'h_speed', 'h_bridge'] }, PATH_SEASONS = { O: ['a1', 'a2', 'a3', 'a4', 'a5r', 'a5n', 'a5e'], V: ['b1', 'b2a', 'b3r', 'b3n', 'b3e'], E: ['b1', 'c1', 'c1b', 'c2', 'c3'], I: ['a1', 'a2', 'bi', 'b2a', 'b3r', 'b3n', 'b3e'] };
const PATH_NOT = { O: ['h_speed', 'h_endu', 'h_clock', 'h_bridge'], V: ['h_oval', 'h_steps', 'h_endu', 'h_clock', 'h_bridge'], E: ['h_oval', 'h_steps', 'h_attack', 'h_gp', 'h_bridge'], I: ['h_steps', 'h_endu', 'h_clock', 'h_window'] };          // lot 11 : trophées qu'une voie ne doit pas donner (la voie Endurance passe par B1 : « Goût de la vitesse »)
const ROOT = process.env.OVALIA_ROOT || path.join(__dirname, '..', '..');
const SAVE0 = { 'ovalia.save.v3': JSON.stringify({ v: 3, meta: { tuto: 1 } }) };
let fails = 0; const fail = (m) => { fails++; console.log('  ÉCHEC : ' + m); };

/* ---------- 1. textes (lecture des fichiers + dictionnaire de la page) ---------- */
function htPairs(src) {
  const out = [], re = /HT\('((?:[^'\\]|\\.)*)'(?:\s*,\s*'((?:[^'\\]|\\.)*)')?\)/g; let m;
  while ((m = re.exec(src))) out.push([m[1].replace(/\\'/g, '\''), m[2] == null ? null : m[2].replace(/\\'/g, '\'')]);
  return out;
}
function tKeys(src) {
  const out = new Set(), re = /\bT\('((?:[^'\\]|\\.)*)'/g; let m;
  while ((m = re.exec(src))) out.add(m[1].replace(/\\'/g, '\''));
  return [...out];
}
const GENDER = /\b(seule?|prête?|contente?|fière?|fier|déçue?|heureuse|heureux|championne|toi compris|tout seul|toute seule)\b/i;
const GENDER2 = /^Champion\b/;          // lot 9 : « Champion de… » en tête d'un bilan désigne le pilote (avant : six bilans de la voie Ovale)
const BRANDS = /\b(NASCAR|IndyCar|Indy ?500|Formula ?1|Formule ?1|F1|F2|F3|Daytona|Le Mans|Talladega|Monza|Spa-Francorchamps|Magny-Cours|Paul Ricard|Rotax|Tony ?Kart|CRG|Birel|Ferrari|Renault|Peugeot|Mercedes|McLaren|Red Bull|Michelin|Pirelli|Goodyear|Bridgestone|Senna|Prost|Schumacher|Hamilton|Verstappen|Alonso)\b/;

async function texts(br) {
  console.log('1. Textes');
  const rd = (f) => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
  const data = ['15zp-histoire-acte1.js', '15zt-voie-ovale.js', '15zu-ovales.js', '15zv-voie-vitesse.js', '15zx-terre.js', '15zy-embranchement.js', '15zza-voie-endurance.js', '15zzc-passerelles.js'].map(rd).join('\n'), eng = ['15zq-histoire.js', '15zu-ovales.js', '15zx-terre.js', '15zy-embranchement.js', '15zz-endurance.js', '15zza-voie-endurance.js', '15zzc-passerelles.js'].map(rd).join('\n');
  const pairs = htPairs(data), noEn = pairs.filter((p) => p[1] == null && !/^[A-ZÉ][\w ]*$/.test(p[0]));
  console.log('  phrases HT : ' + pairs.length + ', sans anglais : ' + noEn.length);
  for (const p of noEn) fail('pas d\'anglais : ' + p[0].slice(0, 60));
  for (const [fr, en] of pairs) {
    if (GENDER.test(fr) || GENDER2.test(fr)) fail('accord de genre possible : « ' + fr.slice(0, 80) + ' »');
    if (BRANDS.test(fr) || (en && BRANDS.test(en))) fail('nom réel : « ' + fr.slice(0, 80) + ' »');
  }
  const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
  const r = await page.evaluate((keys) => {
    const miss = keys.filter((k) => !I18N.en[k] && !/^[\s\d·:—/%+.,()-]*$/.test(k) && !/^(Téo Brandt|Boulangerie Fournier|Odile.*|OVALIA)$/.test(k));
    let n = 0, maxFr = 0, maxEn = 0, long = [], dupEn = 0;
    const walk = (cards) => { for (const c of cards) { if (c.t) { n++; const fr = c.t, en = I18N.en[c.t] || ''; maxFr = Math.max(maxFr, fr.length); maxEn = Math.max(maxEn, en.length); if (fr.length > 240) long.push(fr.slice(0, 50)); } if (c.ask) for (const a of c.ask) { n++; if (a.t.length > 70) long.push(a.t.slice(0, 50)); if (a.then) walk(a.then); } } };
    for (const s of HIST_SCENES) walk(s.cards);
    for (const k in HIST_END) for (const o in HIST_END[k]) walk(HIST_END[k][o]);
    for (const k in HIST_MAIL) if (HIST_MAIL[k][2].length > 200) long.push('mail ' + k);
    for (const k in HIST_SEASONS) for (const v of HIST_SEASONS[k].cal) if (!HIST_VEN[v] || !TRACKS[HIST_VEN[v].track]) long.push('manche inconnue ' + k + ' ' + v);
    for (const s of HIST_SCENES) for (const c of s.cards) if (c.w && !HIST_WHO[c.w] && c.w !== 'hero') long.push('personnage inconnu ' + s.id + ' ' + c.w);
    return { miss, n, maxFr, maxEn, long, scenes: HIST_SCENES.length };
  }, tKeys(eng));
  console.log('  scènes : ' + r.scenes + ', cartes et choix : ' + r.n + ', carte la plus longue : ' + r.maxFr + ' caractères (anglais ' + r.maxEn + ')');
  console.log('  textes d\'écran du moteur : ' + tKeys(eng).length + ', non traduits : ' + r.miss.length);
  for (const k of r.miss) fail('texte d\'écran sans anglais : ' + k.slice(0, 70));
  for (const k of r.long) fail('texte trop long : ' + k);
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
}

/* ---------- 2. pilote simulé ---------- */
const PAGE_FNS = () => {
  window.__mk = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  window.__state = () => {
    const H = window.NASDES.Hist, G = window.NASDES.Game, st = H.list()[0]; if (!st) return null;
    const cr = H.careerOf(st);
    return JSON.stringify({ stage: st.stage, att: st.att, pro: st.pro, rep: st.rep, lic: st.lic, wins: st.wins, rel: st.rel, cur: st.cur, flags: Object.keys(st.flags).sort(), path: st.path, team: st.team, tend: st.tend, ses: st.ses, fork: !!st.fork, seen: Object.keys(st.seen).length, hist: st.hist, round: cr ? cr.round : -1, key: cr ? cr.storyKey : '', pts: cr ? cr.table[0].p : -1, money: cr ? cr.money : -1 });
  };
  /* prologue joué sans course 3D, puis départ de la Coupe du club */
  window.__start = (diff, seed) => {
    const H = window.NASDES.Hist, G = window.NASDES.Game, rng = window.__mk(seed); H.auto = rng;
    const st = H.create({ name: 'Banc', num: 7, diff });
    for (const k of [0, 1]) { H.autoPlay(st, H.scene(k ? 'pro_b' : 'pro_a'), rng); H.proResult(st, k, { beat: rng() < 0.4 }); }
    G.continueStory(st.id); return st.id;
  };
  /* course finale d'une voie : réglée sans 3D par le pilote simulé (la vraie course est essayée au point 5) */
  { const G = window.NASDES.Game, H = window.NASDES.Hist; G.histRace = function (st, k) { const r = H.auto || Math.random, out = r() < 0.05; H.proResult(st, k, { rank: out ? 0 : 1 + Math.floor(r() * 8), out, teo: !out && r() < 0.5 }); this.persist(); this.continueStory(st.id); }; }
  /* l'embranchement : le pilote simulé prend la voie voulue (window.__want) ; window.__wait : répond d'abord « Je réfléchis » (une fois) ;
     les invitations : window.__inv (0 Vallon puis Vieux béton, 1 l'inverse, 2 Vallon seul, 3 Vieux béton seul) ; les autres choix restent tirés au sort */
  { const H = window.NASDES.Hist, ap = H.autoPlay;
    H.autoPlay = function (st, s, rng) {
      if (s && s.id === 'inv' && window.__inv != null) { let first = true; return ap.call(this, st, s, () => { if (first) { first = false; return (window.__inv + 0.5) / 4; } return rng(); }); }
      if (s && s.eoff && window.__want) {          // lot 11 : l'offre d'Arbelot à la fin de B1 (voie Endurance) ; les autres voies la refusent
        const h = s.cards.find((c) => c.ask), want = window.__want === 'E', idx = h.ask.findIndex((a) => !!(a.fx && a.fx.path === 'E')), alt = h.ask.map((a, j) => j).filter((j) => j !== idx);
        let first = true; return ap.call(this, st, s, () => { if (first) { first = false; const j = want ? idx : alt[Math.floor(rng() * alt.length)]; return (j + 0.5) / h.ask.length; } return rng(); });
      }
      if (s && s.poff) {          // lot 12 : la passerelle (fin des Late models) : prise par la voie I, refusée par les autres
        const h = s.cards.find((c) => c.ask), idx = h.ask.findIndex((a) => !!(a.fx && a.fx.path === 'V')), alt = h.ask.map((a, j) => j).filter((j) => j !== idx);
        let first = true; return ap.call(this, st, s, () => { if (first) { first = false; const j = window.__indy ? idx : alt[Math.floor(rng() * alt.length)]; return (j + 0.5) / h.ask.length; } return rng(); });
      }
      if (!s || s.id !== 'fork' || !window.__want) return ap.call(this, st, s, rng);
      let n = 0; const i = window.__want === 'O' ? 0 : 1;
      return ap.call(this, st, s, () => { n++; if (n === 1) return (i + 0.5) / 2; if (n === 2) { if (window.__wait && !st.flags.fork_wait) return 0.75; return 0.25; } return rng(); });
    };
  }
  /* une manche ; renvoie l'étape atteinte */
  window.__round = (k, seed) => {
    const H = window.NASDES.Hist, G = window.NASDES.Game, st = H.list()[0];
    if (!H.auto) H.auto = window.__mk(seed);
    if (/^[ove]wait$/.test(st.stage)) return st.stage;
    if (st.stage === 'fork' && !st.path) { for (let i = 0; i < 40 && !st.path; i++) G.continueStory(st.id); if (!st.path) return 'fork'; }          // l'embranchement : la voie voulue (window.__want)
    if (/^[ove]wait$/.test(st.stage)) return st.stage;
    if (window.__indy && st.path === 'O' && !window.__tset) { window.__tset = 1; st.tend = { o: 2, v: 5 }; }          // lot 12 : voie I : la tendance penche un peu vers la vitesse (la passerelle est proposée)
    const cr = G.career; if (G.mode !== 'career' || !cr || cr.storySlot !== st.id) return 'nocareer:' + st.stage;
    G.histSimRound(k, H.auto); G.careerContinue(false);
    if (st.stage === 'fork' && !st.path) for (let i = 0; i < 40 && !st.path; i++) G.continueStory(st.id);          // embranchement juste après le gala
    return st.stage;
  };
};

async function pilot(br) {
  const rows = [];
  for (const P of PATHS) {
  console.log('2. Pilote simulé, voie ' + ({ O: 'Ovale', V: 'Vitesse', E: 'Endurance', I: 'Ovale puis passerelle vers la Vitesse' }[P]) + ' (3 difficultés × 3 niveaux)');
  let run = 0;
  for (const diff of [0, 1, 2]) for (const k of [0.3, 0.62, 0.95]) {
    if (RUNS < 9 && !(diff === 1 && k === 0.62)) continue;
    const inv = (run + (P === 'V' ? 2 : P === 'E' ? 1 : 0)) % 4, wait = run % 3 === 1; run++;          // lot 10 : les quatre réponses aux invitations, et « Je réfléchis » une partie sur trois
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    await page.evaluate(PAGE_FNS); await page.evaluate(([p, i, w]) => { window.__want = p === 'I' ? 'O' : p; window.__indy = p === 'I'; window.__inv = i; window.__wait = w; }, [P, inv, wait]);
    const seed = 1000 + diff * 10 + Math.round(k * 100) + (P === 'V' ? 500 : P === 'E' ? 700 : P === 'I' ? 900 : 0);
    await page.evaluate(([d, s]) => window.__start(d, s), [diff, seed]);
    let stage = '', n = 0;
    for (; n < 400; n++) { stage = await page.evaluate(([k, s]) => window.__round(k, s), [k, seed]); if (stage === END[P] || stage === 'fork' || stage.startsWith('nocareer')) break; }
    const end = await page.evaluate(() => { const H = window.NASDES.Hist, st = H.list()[0], m = window.NASDES.Game.root.meta; return { st: JSON.parse(window.__state()), orphans: Save.careers().filter((c) => c.storySlot).length, sflags: Object.keys(m.sflags || {}).sort(), ach: Object.keys(m.ach || {}).filter((x) => x.startsWith('h_')).sort(), menu: window.NASDES.Game.storyHubOpen }; });
    const path = end.st.hist.map((h) => h.k + (h.att ? '+' + h.att : '') + ':' + (h.rank || '—') + (h.title ? '★' : '') + (h.ok ? '' : '✗')).join(' ');
    rows.push({ P, diff, k, rounds: n, path, rep: end.st.rep, wins: end.st.wins, lic: end.st.lic, rel: end.st.rel, ach: end.ach, team: end.st.team, inv, wait, tend: end.st.tend, ses: end.st.ses });
    { const F = end.st.flags, want = [['inv_v1', 'ses_val', 'ses_vb'], ['inv_o1', 'ses_val', 'ses_vb'], ['inv_v', 'ses_val'], ['inv_o', 'ses_vb']][inv], no = inv === 2 ? 'ses_vb' : inv === 3 ? 'ses_val' : '';
      for (const f of want) if (!F.includes(f)) fail('invitations ' + inv + ' : drapeau absent ' + f);
      if (no && F.includes(no)) fail('invitations ' + inv + ' : séance non choisie jouée (' + no + ')');
      if ((inv < 2) !== end.ach.includes('h_two')) fail('trophée « Les deux séances » : ' + end.ach.includes('h_two') + ' pour les invitations ' + inv);
      if (wait !== F.includes('fork_wait')) fail('« Je réfléchis » : ' + F.includes('fork_wait') + ', attendu ' + wait);
      if (!F.includes('fork_ok') || !end.st.tend) fail('confirmation ou tendance absente');
      console.log('    invitations ' + inv + (wait ? ' · « Je réfléchis » puis « Oui »' : '') + ' · tendance o ' + end.st.tend.o + ' / v ' + end.st.tend.v + ' · séances ' + JSON.stringify(end.st.ses)); }
    console.log('  diff ' + diff + ' · niveau ' + k + ' : ' + n + ' manches · ' + path + ' · réputation ' + end.st.rep + ' · victoires ' + end.st.wins + ' · Téo ' + end.st.rel.teo + '/' + end.st.rel.riv + (P === 'V' || P === 'I' ? ' · Inès ' + end.st.rel.ines : '') + ' · écurie ' + end.st.team + ' · trophées ' + end.ach.length);
    if (stage !== END[P]) fail('voie ' + P + ' diff ' + diff + ' niveau ' + k + ' : arrêt à « ' + stage + ' »');
    if (end.st.path !== (P === 'I' ? 'V' : P) || !end.st.flags.includes('f_done')) fail('voie ' + P + ' : chemin ' + end.st.path + ', course finale ' + end.st.flags.includes('f_done'));
    for (const a of PATH_ACH[P]) if (!end.ach.includes(a)) fail('trophée absent : ' + a);
    for (const a of PATH_NOT[P]) if (end.ach.includes(a)) fail('trophée de l\'autre voie : ' + a);
    for (const k of PATH_SEASONS[P]) if (!end.st.hist.some((h) => h.k === k)) fail('saison absente de l\'historique : ' + k);
    if (end.orphans) fail('saisons orphelines : ' + end.orphans);
    if (end.st.lic !== 3) fail('licence finale ' + end.st.lic);
    if (!end.menu) fail('le hub Histoire n\'est pas rouvert à la fin');
    if (end.sflags.join() !== end.ach.join()) fail('trophées et drapeaux différents : ' + end.sflags + ' / ' + end.ach);
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
  }
  return rows;
}

/* ---------- 3. rechargement après chaque manche ---------- */
async function reload(br) {
  const out = {};
  for (const P of PATHS) out[P] = await reload1(br, P);
  return out;
}
async function reload1(br, P) {
  console.log('3. Rechargement après chaque manche, voie ' + P + ' (Normal, niveau 0,62)');
  let { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 }), n = 0, bad = 0, stage = '';
  await page.evaluate(PAGE_FNS); await page.evaluate((p) => { window.__want = p === 'I' ? 'O' : p; window.__indy = p === 'I'; }, P);
  const id = await page.evaluate(() => window.__start(1, 77));
  for (; n < 300; n++) {
    stage = await page.evaluate(() => window.__round(0.62, 77 + Date.now() % 1000));
    if (stage === END[P] || stage === 'fork' || stage.startsWith('nocareer')) break;
    const before = await page.evaluate(() => window.__state()), store = await page.evaluate(() => ({ 'ovalia.save.v3': localStorage.getItem('ovalia.save.v3') }));
    if (errs.length) break;
    await ctx.close();
    ({ page, errs, ctx } = await L.open(br, '', { storage: store }));
    await page.evaluate(PAGE_FNS); await page.evaluate((p) => { window.__want = p === 'I' ? 'O' : p; window.__indy = p === 'I'; }, P);
    const after = await page.evaluate((id) => { window.NASDES.Hist.auto = window.__mk(5); window.NASDES.Game.continueStory(id); return window.__state(); }, id);
    if (before !== after) { bad++; if (bad < 4) fail('état différent après rechargement (manche ' + (n + 1) + ') :\n    avant ' + before + '\n    après ' + after); }
  }
  console.log('  ' + n + ' rechargements, ' + bad + ' différence(s), étape finale : ' + stage);
  if (stage !== END[P]) fail('rechargement voie ' + P + ' : arrêt à « ' + stage + ' »');
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
  return { n, bad };
}

/* ---------- 4. formats ---------- */
async function formats(br) {
  console.log('4. Lisibilité du lecteur de scènes');
  const F = [[1920, 1080], [1280, 720], [1024, 768], [844, 390], [390, 844], [2560, 1080]], res = [];
  for (const [w, h] of F) {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0, viewport: { width: w, height: h }, touch: w < 900, mobile: w < 900 });
    const cases = [['long', 's1_fam', 0], ['ask', 'pro_b', 3], ['bilan', null, 0]];
    for (const [nm, sid, ci] of cases) {
      const r = await page.evaluate(([sid, ci]) => {
        const H = window.NASDES.Hist, G = window.NASDES.Game; G.root.opt.motion = 1;
        const st = H.list()[0] || H.create({ name: 'Camille', num: 12, diff: 1 });
        let s;
        if (sid) { const S = H.scene(sid); s = { id: '', at: S.at, cards: S.cards.slice(ci) }; }
        else s = { id: '', at: 'valmont', cards: [{ bilan: G.histBilan(st, { S: HIST_SEASONS.s3, r: { rank: 2, teo: 6, w: 3, pod: 6 }, pts: 312, chk: H.check(H.goals(st, 's3'), { rank: 2, teo: 6, w: 3, pod: 6 }), dr: 5, outcome: 'ok' }) }] };
        G.histPlay(st, s, () => {});
        const box = document.querySelector('#hscene .hsmain').getBoundingClientRect(), te = document.querySelector('#hscene .hstext');
        return { inside: box.left >= -1 && box.top >= -1 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1, over: te.scrollHeight > te.clientHeight + 2, fs: parseFloat(getComputedStyle(te).fontSize) };
      }, [sid, ci]);
      if (OUT) await page.screenshot({ path: path.join(OUT, 'scene-' + w + 'x' + h + '-' + nm + '.png') });
      await page.evaluate(() => { for (let i = 0; i < 20 && document.getElementById('hscene').classList.contains('on'); i++) document.dispatchEvent(new KeyboardEvent('keydown', { key: document.querySelector('#hscene .hsask').children.length ? '1' : 'Enter' })); });
      res.push(w + '×' + h + ' ' + nm + ' : ' + (r.inside ? 'dans l\'écran' : 'HORS ÉCRAN') + ', ' + (r.over ? 'DÉBORDE' : 'sans débordement') + ', texte ' + r.fs + ' px');
      if (!r.inside) fail(w + '×' + h + ' ' + nm + ' : boîte hors de l\'écran');
      if (r.over) fail(w + '×' + h + ' ' + nm + ' : le texte déborde');
    }
    if (errs.length) fail(w + '×' + h + ' : ' + errs.slice(0, 2).join(' / '));
    await ctx.close();
  }
  for (const x of res) console.log('  ' + x);
}

/* ---------- 5. formats de l'ovale, en vraie course ---------- */
async function oval(br) {
  console.log('5. Formats de l\'ovale (vraies courses)');
  /* a. la Coupe des Champions */
  {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    const r0 = await page.evaluate(() => {
      const H = window.NASDES.Hist, G = window.NASDES.Game, st = H.create({ name: 'Banc', num: 7, diff: 1 });
      st.path = 'O'; st.stage = 'ofin'; st.seen.ofin_a = 1; G.histFinal(st);
      return { sp: G.special && G.special.id, track: Track.id, disc: G.curDisc && G.curDisc.id };
    });
    const r = await L.sim(page, 40);
    const x = await page.evaluate(() => { const G = window.NASDES.Game; return { n: G.cars.filter((c) => !c.absent).length, teo: G.cars[1].name, nils: G.cars[2].name, sky: G.raceSky(), laps: G.race.laps }; });
    console.log('  Coupe des Champions : ' + r0.track + ' · ' + r0.disc + ' · ' + x.n + ' voitures · ' + x.laps + ' tours · ciel ' + x.sky + ' · ' + x.teo + ', ' + x.nils + ' · après 40 s : ' + r.state + ', P' + r.rank);
    if (r0.sp !== 'hist' || r0.track !== 'giant' || r0.disc !== 'stock' || x.n !== 22 || x.teo !== 'Téo Brandt' || x.nils !== 'Nils Ferrand' || x.sky !== 'night') fail('Coupe des Champions mal réglée');
    if (r.err) fail('Coupe des Champions : ' + r.err);
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
  /* b. voiture repêchée (stock-car, ovale moyen) */
  {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    await page.evaluate(() => { const G = window.NASDES.Game; G.raceDiscId = 'stock'; G.trackOverride = 'inter'; G.player._autoOn = false; G.startRace(808); G.race.laps = 12; });
    let r = await L.sim(page, 70);
    const a = await page.evaluate(() => {
      const G = window.NASDES.Game, R = G.race, run = G.order.filter((c) => !c.out && !c.absent), ld = run[0], c = run[run.length - 1];
      c.dist -= Track.total; c.lapIdx = Math.floor(c.dist / Track.total); c.lapNo = Math.max(1, c.lapIdx + 1); G.updateRanking();          // une voiture mise à un tour
      const before = { dist: c.dist, lap: c.lapIdx };
      Rules.caution(G, 'crash'); Rules.beginRestart(G);
      window.__fp = c;
      return { id: c.id, ld: ld.id, gain: Math.round(c.dist - before.dist), lap: c.lapIdx - before.lap, n: G.freePasses || 0, total: Math.round(Track.total) };
    });
    r = await L.sim(page, 90);
    const b = await page.evaluate(() => { const c = window.__fp; return { ok: c.lapIdx === Math.floor(c.dist / Track.total), last: c.lastLap, lapIdx: c.lapIdx }; });
    console.log('  voiture repêchée : voiture ' + a.id + ' · ' + a.gain + ' m rendus (tour ' + a.total + ' m) · ' + a.n + ' repêchage · 90 s après : tour ' + b.lapIdx + ', dernier tour ' + (isFinite(b.last) ? b.last.toFixed(2) + ' s' : '—') + (b.ok ? '' : ' · COMPTE FAUX'));
    if (a.n !== 1 || a.gain !== a.total || a.lap !== 1 || !b.ok) fail('voiture repêchée');
    if (r.err) fail('voiture repêchée : ' + r.err);
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
  /* c. phase finale de l'Élite (manches simulées) */
  {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    await page.evaluate(PAGE_FNS);
    const r = await page.evaluate(() => {
      const H = window.NASDES.Hist, G = window.NASDES.Game, st = H.create({ name: 'Banc', num: 7, diff: 1 }), rng = window.__mk(9); H.auto = rng;
      st.path = 'O'; st.team = 'varenne'; G.histSeason(st, 'a5e');
      const cr = G.career, S = HIST_SEASONS.a5e, out = {};
      for (let i = 0; i < S.po.after; i++) G.histSimRound(0.7, rng);
      const sd = Career.standings(cr);
      out.top = sd.slice(0, 8).map((x) => x.p + '=' + (1000 + 10 * x.w)); out.ok = sd.slice(0, 8).every((x) => x.p === 1000 + 10 * x.w) && sd.slice(8).every((x) => x.p < 1000);
      for (let i = S.po.after; i < S.cal.length - 1; i++) G.histSimRound(0.7, rng);
      out.champ = Career.standings(cr)[0].p; out.round = cr.round; G.histSimRound(0.7, rng); out.sum = cr.summary ? cr.summary.rank : -1; return out;
    });
    console.log('  phase finale : après la manche 12, les 8 premiers ' + r.top.join(' ') + ' · leader ' + r.champ + ' pts après ' + r.round + ' manches · bilan de saison : ' + (r.sum > 0 ? 'P' + r.sum : 'absent'));
    if (!r.ok || r.champ < 1000 || r.sum < 1) fail('phase finale');
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
  /* d. spotter de l'ovale (short track, peloton de 16, pilote automatique) */
  {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    await page.evaluate(() => { const G = window.NASDES.Game; G.profile.opt.radio = 1; G.raceDiscId = 'legends'; G.trackOverride = 'short'; G.player._autoOn = false; G.startRace(31); G.race.laps = 30; });
    const r = await L.sim(page, 150);
    const log = await page.evaluate(() => Chatter.log.filter((x) => x.startsWith('R:')).map((x) => x.slice(2)));
    const k = (re) => log.filter((x) => re.test(x)).length;
    const nIn = k(/intérieur|en bas/), nOut = k(/extérieur|en haut/), n3 = k(/Trois de front/), nCl = k(/Dégagé|libre/), nOld = k(/Voiture à (gauche|droite)/);
    console.log('  spotter : ' + nIn + ' intérieur, ' + nOut + ' extérieur, ' + n3 + ' trois de front, ' + nCl + ' dégagé, ' + nOld + ' gauche/droite (attendu 0 sur ovale) en 150 s');
    if (nIn + nOut + n3 === 0 || nCl === 0 || nOld) fail('spotter de l\'ovale');
    if (r.err) fail('spotter : ' + r.err);
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
}

/* ---------- 6. formats de la vitesse ---------- */
async function speed(br) {
  console.log('6. Formats de la vitesse (vraies courses)');
  /* a. le Grand Prix de Port-Azur, de nuit, et la radio d'Inès */
  {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    const r0 = await page.evaluate(() => {
      const H = window.NASDES.Hist, G = window.NASDES.Game, st = H.create({ name: 'Banc', num: 7, diff: 1 });
      window.__radio = []; const hr = G.histRadio; G.histRadio = function (w, t) { window.__radio.push(w + ' : ' + T(t)); return hr.apply(this, arguments); };
      st.path = 'V'; st.stage = 'vfin'; st.seen.vfin_a = 1; G.histFinal(st);
      return { sp: G.special && G.special.id, track: Track.id, disc: G.curDisc && G.curDisc.id };
    });
    const r = await L.sim(page, 200);
    const x = await page.evaluate(() => { const G = window.NASDES.Game; return { n: G.cars.filter((c) => !c.absent).length, teo: G.cars[1].name, yan: G.cars[2].name, sky: G.raceSky(), laps: G.race.laps, radio: window.__radio }; });
    console.log('  Grand Prix de Port-Azur : ' + r0.track + ' · ' + r0.disc + ' · ' + x.n + ' voitures · ' + x.laps + ' tours · ciel ' + x.sky + ' · ' + x.teo + ', ' + x.yan + ' · après 200 s : ' + r.state + ', tour ' + r.lap + ', P' + r.rank);
    for (const l of x.radio) console.log('    radio · ' + l);
    if (r0.sp !== 'hist' || r0.track !== 'riviera' || r0.disc !== 'gp' || x.n !== 20 || x.teo !== 'Téo Brandt' || x.yan !== 'Yanis Delorme' || x.sky !== 'night') fail('Grand Prix de Port-Azur mal réglé');
    if (x.radio.length < 2 || !/^ines/.test(x.radio[0])) fail('radio du Grand Prix de Port-Azur : ' + x.radio.length + ' message(s)');
    if (r.err) fail('Grand Prix de Port-Azur : ' + r.err);
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
  /* b. la phase finale générique des carrières (13c) : plus dans une saison d'histoire, toujours dans une carrière normale */
  {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    await page.evaluate(PAGE_FNS);
    const r = await page.evaluate(() => {
      const H = window.NASDES.Hist, G = window.NASDES.Game, out = {};
      for (const [key, path, team] of [['a5e', 'O', 'varenne'], ['b3e', 'V', 'rocher']]) {
        const st = H.create({ name: 'Banc', num: 7, diff: 1 }), rng = window.__mk(11); H.auto = rng;
        st.path = path; st.team = team; G.histSeason(st, key);
        const cr = G.career, after = Career.races(cr) - 3;
        for (let i = 0; i < after; i++) G.histSimRound(0.7, rng);
        const before = JSON.stringify(Career.standings(cr).slice(0, 8).map((x) => x.p));
        const ch = Career2.maybeChase(cr);
        out[key] = { round: cr.round, div: cr.div, chase: ch, kept: before === JSON.stringify(Career.standings(cr).slice(0, 8).map((x) => x.p)) };
        const c2 = JSON.parse(JSON.stringify(cr)); delete c2.storySlot; delete c2.storyKey; c2.chase = []; c2.round = Career.races(c2) - 3;
        out[key].normal = !!Career2.maybeChase(c2); out[key].want = !!Weekend.fmtOf(c2.cat).playoffs;          // R4 : phase finale seulement pour les séries qui en ont une (stock-cars), plus en Grand Prix
        H.remove(st.id);
      }
      return out;
    });
    for (const k in r) console.log('  phase finale générique · ' + k + ' (division ' + r[k].div + ', après la manche ' + r[k].round + ') : ' + (r[k].chase ? 'DÉCLENCHÉE' : 'aucune') + ', points ' + (r[k].kept ? 'gardés' : 'CHANGÉS') + ' · même carrière hors histoire : ' + (r[k].normal ? 'déclenchée' : 'aucune') + (r[k].normal === r[k].want ? ' (attendu)' : ' (ATTENDU : ' + (r[k].want ? 'déclenchée' : 'aucune') + ')'));
    for (const k in r) if (r[k].chase || !r[k].kept || r[k].normal !== r[k].want) fail('phase finale générique · ' + k);
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
  /* c. pénalités en secondes (Grand Prix, routier court, 3 tours) */
  {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    await page.evaluate(() => { const G = window.NASDES.Game; G.raceDiscId = 'gp'; G.trackOverride = 'roads'; G.startRace(4242); G.race.laps = 3; });
    let r = await L.sim(page, 25);
    const a = await page.evaluate(() => {
      const G = window.NASDES.Game, run = G.order.filter((c) => !c.out && !c.absent), b = run[0], c = run[1]; G.noPen = false;
      Rules.penalize(G, b, 'contact'); Rules.penalize(G, c, 'limits'); window.__b = b; window.__c = c;
      return { b: b.penS, c: c.penS };
    });
    r = await L.sim(page, 400);
    const z = await page.evaluate(() => {
      const G = window.NASDES.Game, b = window.__b, c = window.__c, fin = G.cars.filter((x) => x.finished && !x.absent).sort((x, y) => x.finishPos - y.finishPos);
      return { n: fin.length, b: b.penAdded || 0, c: c.penAdded || 0, sorted: fin.every((x, i) => i === 0 || Math.round(x.finishDist / Track.total) < Math.round(fin[i - 1].finishDist / Track.total) || x.finishTime >= fin[i - 1].finishTime) };
    });
    console.log('  pénalités : contact ' + a.b + ' s, limites ' + a.c + ' s · à l\'arrivée : ' + z.n + ' classés, ajoutées au temps ' + z.b + ' s et ' + z.c + ' s, ordre ' + (z.sorted ? 'juste' : 'FAUX'));
    if (a.b !== 10 || a.c !== 5 || !z.sorted || z.n < 10 || z.b !== 10 || z.c !== 5) fail('pénalités en secondes');
    if (r.err) fail('pénalités : ' + r.err);
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
  /* d. faux départ : en monoplace, une seule pénalité, en secondes (avant : 5 s ET un passage par les stands), même en
     règles simplifiées ; ailleurs, le passage par les stands reste */
  {
    const out = [], errs = [];
    for (const [disc, noPen] of [['gp', false], ['freg', true], ['rx', false]]) {
      const { page, errs: e, ctx } = await L.open(br, '', { storage: SAVE0 });
      await page.evaluate(([disc, noPen]) => { const G = window.NASDES.Game; G.raceDiscId = disc; G.trackOverride = 'roads'; G.startRace(77); G.noPen = noPen; G.player._jump = true; }, [disc, noPen]);
      const r = await L.sim(page, 15);
      out.push(await page.evaluate((disc) => { const G = window.NASDES.Game, p = G.player; return { disc, st: G.race.state, s: p.penTot || 0, pit: p.pen ? p.pen.why : '-' }; }, disc));
      if (r.err) fail('faux départ : ' + r.err);
      errs.push(...e); await ctx.close();
    }
    console.log('  faux départ : ' + out.map((o) => o.disc + ' ' + o.s + ' s, stands ' + o.pit + ' (' + o.st + ')').join(' · '));
    const [g, f, x] = out;
    if (g.s !== 5 || g.pit !== '-' || f.s !== 5 || f.pit !== '-' || x.s !== 0 || x.pit !== 'jump') fail('faux départ : une seule pénalité attendue');
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  }
}

/* ---------- 9. endurance (lot 11) : vraies courses ---------- */
/* état de la course d'endurance, entre deux tranches de simulation */
const ENDU_LOOK = () => {
  const G = window.NASDES.Game, E = Endu.on, p = G.player, ck = document.getElementById('enduClock');
  if (E && E.drv === 'mate') E.spd = 99;          // relais du coéquipier : « jusqu'à ton relais » (la boucle rapide de 15zz)
  return { k: E ? E.k : -1, drv: E ? E.drv : '', n: E ? E.n : 0, me: E ? Math.round(E.time.me) : 0, mate: E ? Math.round(E.time.mate) : 0, night: !!Night.on, clock: ck && E && E.cfg.hours ? ck.textContent.slice(0, 5) : '—', stops: p.pitStops, fuel: +(+p.fuel || 0).toFixed(1), tire: +(+p.tire || 0).toFixed(3), dmg: Math.round(p.dmg || 0), kind: p.kind, pen: p.pen ? p.pen.why : '', lap: p.lapNo, cls: p.clsRank || 0 };
};
async function enduRace(page, maxS, step) {
  const t0 = Date.now(), seen = []; let r = null, last = '', nights = 0, days = 0, nightAfterDay = false;
  for (let s = 0; s < maxS; s += step) {
    r = await L.sim(page, step, { dt: 1 / 30, drawEvery: 90 });
    const x = await page.evaluate(ENDU_LOOK);
    if (x.night) nights++; else { if (nights) nightAfterDay = true; days++; }
    const key = x.k + ':' + x.drv;
    if (key !== last) { seen.push('    ' + Math.round(r.t) + ' s · tour ' + x.lap + ' · relais ' + (x.k + 1) + ' (' + x.drv + ') · ' + x.clock + (x.night ? ' nuit' : ' jour') + ' · arrêts ' + x.stops + ' · essence ' + x.fuel + ' · pneus ' + x.tire + ' · dégâts ' + x.dmg + ' · ' + x.kind); last = key; }
    if (r.err || r.finished || r.state === 'finished') { r.look = x; break; }
    r.look = x;
  }
  return { r, seen, nights, days, nightAfterDay, wall: Math.round((Date.now() - t0) / 1000) };
}
async function endu(br) {
  console.log('9. Endurance (vraies courses)');
  /* a. les 24 Heures des Peupliers : 30 minutes de course au plus, deux relais, trois classes, la nuit */
  {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    const r0 = await page.evaluate(() => {
      const H = window.NASDES.Hist, G = window.NASDES.Game, st = H.create({ name: 'Banc', num: 7, diff: 1 });
      G.root.opt.pitmode = 0;          // arrêts automatiques : le pilote automatique du banc n'entre pas seul dans la voie des stands
      window.__radio = []; const hr = G.histRadio; G.histRadio = function (w, t) { window.__radio.push(w + ' : ' + T(t)); return hr.apply(this, arguments); };
      st.path = 'E'; st.team = 'arbelot'; st.stage = 'efin'; st.seen.efin_a = 1; G.histFinal(st); window.__st = st.id;
      const E = Endu.on, cls = {}; for (const c of G.cars) if (!c.absent) { const k = (c.cls || 0) + ':' + c.kind; cls[k] = (cls[k] || 0) + 1; }
      return { sp: G.special && G.special.id, track: Track.id, disc: G.curDisc && G.curDisc.id, n: G.cars.filter((c) => !c.absent).length, laps: G.race.laps, est: Math.round(G.race.laps * lapRef(Track.def, G.curDisc)), on: !!E, st: E ? E.st.join(',') : '', b: E ? E.b.join(',') : '', cls, teo: G.cars[HIST_TEO].name, hal: G.cars[2].name };
    });
    console.log('  24 Heures des Peupliers : ' + r0.track + ' · ' + r0.disc + ' · ' + r0.n + ' voitures ' + JSON.stringify(r0.cls) + ' · ' + r0.laps + ' tours (environ ' + r0.est + ' s) · relais ' + r0.st + ', changements aux tours ' + r0.b + ' · ' + r0.hal + ', ' + r0.teo);
    const x = await enduRace(page, 2700, 60);
    for (const l of x.seen) console.log(l);
    const end = await page.evaluate(() => { const G = window.NASDES.Game, st = window.NASDES.Hist.get(window.__st), b = document.querySelector('#resGains .enx'); return { done: !!st.flags.f_done, clock: !!(G.root.meta.sflags || {}).h_clock, enx: b ? b.textContent : '', radio: window.__radio, t: Math.round(G.race.t), state: G.race.state }; });
    const L2 = x.r.look;
    console.log('  arrivée : ' + end.state + ' · ' + end.t + ' s de course · P' + x.r.rank + ' (classe P' + L2.cls + ') · relais faits ' + L2.n + ' · temps de conduite toi ' + L2.me + ' s, Noa ' + L2.mate + ' s · tranches de nuit ' + x.nights + ', de jour ' + x.days + ' · ' + x.wall + ' s de calcul');
    console.log('  écran d\'arrivée : ' + end.enx);
    for (const l of end.radio) console.log('    radio · ' + l);
    if (r0.sp !== 'hist' || r0.track !== 'sarthe' || r0.disc !== 'hyper' || r0.n !== 22 || !r0.on || r0.st !== 'me,mate,me' || r0.teo !== 'Téo Brandt' || r0.hal !== 'Viktor Halden') fail('24 Heures mal réglées');
    if (!r0.cls['1:proto'] || !r0.cls['2:gt'] || !r0.cls['0:hyper']) fail('24 Heures : trois classes attendues ' + JSON.stringify(r0.cls));
    if (r0.est > 1800) fail('24 Heures : plus de 30 minutes de course prévues (' + r0.est + ' s)');
    if (x.r.err) fail('24 Heures : ' + x.r.err);
    if (end.state !== 'finished' && !x.r.finished) fail('24 Heures : course pas finie (' + end.state + ')');
    if (L2.n !== 2) fail('24 Heures : ' + L2.n + ' changement(s) de pilote au lieu de 2');
    if (!x.nights || !x.nightAfterDay) fail('24 Heures : pas de nuit, ou pas de jour après la nuit (' + x.nights + ' / ' + x.days + ')');
    if (!end.done || !end.clock) fail('24 Heures : résultat de l\'histoire non posé (f_done ' + end.done + ', trophée ' + end.clock + ')');
    if (!/Relais faits2 \/ 2/.test(end.enx)) fail('24 Heures : bloc d\'arrivée ' + end.enx);
    if (end.radio.length < 3) fail('24 Heures : radio ' + end.radio.length + ' message(s)');
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
  /* b. la course de nuit des Prototypes (C2, manche 4) : saison d'histoire, réglage du lieu, scène de grille, projecteurs */
  {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    await page.evaluate(PAGE_FNS);
    const r0 = await page.evaluate(() => {
      const H = window.NASDES.Hist, G = window.NASDES.Game, st = H.create({ name: 'Banc', num: 7, diff: 1 }), rng = window.__mk(21); H.auto = rng;
      st.path = 'E'; st.team = 'arbelot'; st.stage = 'c2'; G.histSeason(st, 'c2'); window.__st = st.id;
      for (let i = 0; i < 3; i++) { G.histSimRound(0.7, rng); G.careerContinue(false); }
      G.career.opt.pitmode = 0; G.career.opt.qualy = 0;
      if (G.race.state === 'menu') G.beginRace(); G.player._autoOn = false;
      const E = Endu.on, cls = {}; for (const c of G.cars) if (!c.absent) { const k = (c.cls || 0) + ':' + c.kind; cls[k] = (cls[k] || 0) + 1; }
      return { track: Track.id, venue: G.venue && G.venue.hv, on: !!E, start: E && E.cfg.start, hours: E && E.cfg.hours, laps: G.race.laps, cls, scene: !!st.seen.c2_night, sky: G.raceSky(), night: !!Night.on };
    });
    console.log('  Prototypes, course de nuit : ' + r0.track + ' (' + r0.venue + ') · ' + r0.laps + ' tours · départ ' + r0.start + ' h, ' + r0.hours + ' h en accéléré · ciel ' + r0.sky + ' · ' + JSON.stringify(r0.cls) + ' · scène de grille ' + (r0.scene ? 'jouée' : 'absente'));
    const x = await enduRace(page, 1500, 30);
    for (const l of x.seen) console.log(l);
    const L2 = x.r.look;
    console.log('  arrivée : ' + x.r.state + ' · P' + x.r.rank + ' (classe P' + L2.cls + ') · relais faits ' + L2.n + ' · nuit ' + x.nights + ' tranches sur ' + (x.nights + x.days) + ' · ' + x.wall + ' s de calcul');
    if (r0.track !== 'ring' || r0.venue !== 'p_night' || !r0.on || r0.start !== 20 || !r0.scene || !r0.cls['1:gt']) fail('course de nuit des Prototypes mal réglée');
    if (x.r.err) fail('course de nuit : ' + x.r.err);
    if (x.r.state !== 'finished' && !x.r.finished) fail('course de nuit pas finie');
    if (L2.n !== 2) fail('course de nuit : ' + L2.n + ' changement(s) de pilote');
    if (x.nights < (x.nights + x.days) / 2) fail('course de nuit : la nuit couvre moins de la moitié de la course');
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
}

/* ---------- 7. l'embranchement (lot 10) : point de reprise, tendance, question directe, vraies séances, soirée de terre ---------- */
async function fork(br) {
  console.log('7. Embranchement : point de reprise, tendance, question directe');
  let { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
  await page.evaluate(PAGE_FNS);
  const r = await page.evaluate(() => {
    const H = window.NASDES.Hist, G = window.NASDES.Game, out = {}, mails = (c) => (c ? c.inbox.filter((m) => m.from === 'Téo Brandt').map((m) => m.body) : []);
    const look = (st) => ({ stage: st.stage, path: st.path, team: st.team, fork: !!st.fork, key: (H.careerOf(st) || {}).storyKey || '', n: Save.careers().filter((c) => c.storySlot === st.id).length, chip: G.storyCards().includes('h:fork:' + st.id), teo: mails(H.careerOf(st)) });
    window.__want = 'O'; window.__inv = 1;
    const id = window.__start(1, 4242), st = H.get(id); H.auto = window.__mk(9);
    st.stage = 's3'; G.histAdvance(st, 'inv');          // l'acte 1 est réglé ailleurs (point 2) : on part des invitations
    out.a = look(st); out.dev = SETTINGS.find((x) => x.key === 'galaQ').g;
    /* revenir à la question : deux touches ; la tendance (copie d'avant la question) penche nettement vers l'ovale, le choix va à la vitesse */
    st.fork.tend = { o: 40, v: 0 }; window.__want = 'V';
    const el = document.createElement('div'); G.storyAct('h:fork:' + id, el); out.one = look(st); G.storyAct('h:fork:' + id, el);
    out.b = look(st); out.lean = H.tend(st).lean;
    /* la question directe (réglage développeur) */
    Save.opt.galaQ = 1; const vis = (s) => s.cards.filter((c) => c.ask && (!c.if || c.if(st))).map((c) => c.ask.map((a) => a.t));
    out.direct = vis(H.scene('fork'))[0]; Save.opt.galaQ = 0; out.indirect = vis(H.scene('fork'))[0];
    window.__want = 'O'; window.__wait = true; G.storyAct('h:fork:' + id, el); G.storyAct('h:fork:' + id, el);
    out.c = look(st); out.wait = !!st.flags.fork_wait;
    for (let i = 0; i < 3 && !st.path; i++) G.continueStory(id);
    out.d = look(st);
    return out;
  });
  const f = (x) => x.stage + ' · voie ' + (x.path || '—') + ' · écurie ' + (x.team || '—') + ' · saison ' + (x.key || '—') + ' · ' + x.n + ' carrière(s) · reprise ' + (x.chip ? 'proposée' : 'non') + (x.teo.length ? ' · Téo : « ' + x.teo[0].slice(0, 50) + '… »' : '');
  console.log('  après le gala : ' + f(r.a) + ' · réglage galaQ dans le groupe « ' + r.dev + ' »');
  console.log('  une touche : ' + f(r.one));
  console.log('  deux touches, tendance ovale, réponse vitesse : ' + f(r.b) + ' · tendance ' + r.lean);
  console.log('  question indirecte : ' + r.indirect.join(' / ') + ' · directe : ' + r.direct.join(' / '));
  console.log('  « Je réfléchis » : ' + f(r.c) + ' · puis « Oui » : ' + f(r.d));
  if (r.a.path !== 'O' || r.a.key !== 'a1' || r.a.n !== 1 || !r.a.fork || !r.a.chip || r.a.teo.length !== 1 || r.dev !== 'dev') fail('après le gala');
  if (r.one.key !== 'a1' || r.one.path !== 'O') fail('une seule touche a suffi à revenir');
  if (r.b.path !== 'V' || r.b.key !== 'b1' || r.b.team !== 'rocher' || r.b.n !== 1 || r.lean !== 'O' || !r.b.chip || r.b.teo.length !== 1) fail('retour à la question, puis la voie Vitesse malgré la tendance');
  if (r.direct[0] !== 'En rond. Avec trente voitures autour.' || r.indirect[0] === r.direct[0]) fail('question directe');
  if (r.c.stage !== 'fork' || r.c.path || r.c.n !== 0 || !r.wait) fail('« Je réfléchis »');
  if (r.d.path !== 'O' || r.d.key !== 'a1' || r.d.n !== 1) fail('« Oui » après « Je réfléchis »');
  /* le point de reprise survit au rechargement */
  const store = await page.evaluate(() => ({ 'ovalia.save.v3': localStorage.getItem('ovalia.save.v3') }));
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
  ({ page, errs, ctx } = await L.open(br, '', { storage: store }));
  const z = await page.evaluate(() => { const st = window.NASDES.Hist.list()[0]; return { fork: !!st.fork, fs: st.fork && st.fork.stage, fp: st.fork && st.fork.path, can: window.NASDES.Hist.canRewind(st), tend: st.tend }; });
  console.log('  après rechargement : copie ' + (z.fork ? z.fs + ', voie « ' + z.fp + ' »' : 'ABSENTE') + ' · reprise ' + (z.can ? 'possible' : 'impossible') + ' · tendance ' + JSON.stringify(z.tend));
  if (!z.fork || z.fs !== 'fork' || z.fp || !z.can) fail('point de reprise perdu au rechargement');
  if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
  await ctx.close();
}
async function sessions(br) {
  console.log('8. Les deux séances (vraies courses) et une soirée de terre');
  for (const [inv, k] of [['inv_v', 4], ['inv_o', 5]]) {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    const r0 = await page.evaluate(([inv, k]) => {
      const H = window.NASDES.Hist, G = window.NASDES.Game, st = H.create({ name: 'Banc', num: 7, diff: 1 });
      window.__radio = []; const hr = G.histRadio; G.histRadio = function (w, t) { window.__radio.push(w + ' : ' + T(t)); return hr.apply(this, arguments); };
      st.stage = 'inv'; st.flags[inv] = 1; st.seen.inv = 1; st.seen[k === 4 ? 'ses_val_a' : 'ses_vb_a'] = 1; G.histInv(st);
      return { sp: G.special && G.special.idx, track: Track.id, disc: G.curDisc && G.curDisc.id, n: G.cars.filter((c) => !c.absent).length, rank: G.player.rank, sky: G.raceSky(), laps: G.race.laps, brandt: G.cars.filter((c) => /Brandt/.test(c.name)).length };
    }, [inv, k]);
    let r; for (let i = 0; i < 40; i++) { r = await L.sim(page, 20, { drawEvery: 0 }); if (r.err || r.state === 'finished') break; }
    const x = await page.evaluate(() => { const G = window.NASDES.Game; G.drawResults(); const st = window.NASDES.Hist.list()[0], g = document.getElementById('resGains').innerText.replace(/\n/g, ' | '); G.resultsBack(); return { ses: st.ses, tend: st.tend, flags: Object.keys(st.flags), gains: g, radio: window.__radio, scene: document.getElementById('hscene').classList.contains('on') ? (window.NASDES.Hist.list()[0].stage + ' · ' + document.getElementById('hscene').innerText.replace(/\s+/g, ' ')) : '' }; });
    console.log('  ' + (k === 4 ? 'Vallon' : 'Vieux béton') + ' : ' + r0.track + ' · ' + r0.disc + ' · ' + r0.n + ' voiture(s) · départ P' + r0.rank + ' · ' + r0.laps + ' tours · ciel ' + r0.sky + ' · ' + r.state + ' · séance ' + JSON.stringify(x.ses) + ' · tendance ' + JSON.stringify(x.tend));
    console.log('    écran : ' + x.gains.slice(0, 220));
    for (const l of x.radio) console.log('    radio · ' + l);
    console.log('    scène suivante : « ' + x.scene.slice(0, 80) + ' »');
    if (r0.sp !== k || r.state !== 'finished' || r.err) fail('séance ' + k + ' : ' + (r.err || r.state));
    if (k === 4 && (r0.track !== 'vallon' || r0.disc !== 'freg' || r0.n !== 1 || x.ses.vn !== 8 || !(x.ses.vb > 0) || !x.flags.includes('ses_val') || !/Meilleur tour/.test(x.gains))) fail('séance de Vallon');
    if (k === 5 && (r0.track !== 'oldcon' || r0.disc !== 'legends' || r0.n !== 16 || r0.rank !== 13 || r0.sky !== 'night' || x.ses.os !== 13 || !x.flags.includes('ses_vb') || !/Places perdues/.test(x.gains))) fail('séance de Vieux béton');
    if (r0.brandt) fail('un « Brandt » dans le peloton');
    if (x.radio.length < 2) fail('radio de la séance ' + k + ' : ' + x.radio.length);
    if (!x.scene) fail('pas de scène après la séance ' + k);
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
  /* soirée de terre : abandon en manche et au repêchage, départ provisoire en fond de finale A, finale courue */
  {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    await page.evaluate(() => {
      const H = window.NASDES.Hist, G = window.NASDES.Game, st = H.create({ name: 'Banc', num: 7, diff: 1 });
      st.path = 'O'; st.team = 'fontanel'; st.flags.a3_mod = 1; st.stage = 'a3';
      for (const s of HIST_SCENES) if (s.k === 'a3') st.seen[s.id] = 1;
      G.histSeason(st, 'a3');
    });
    const ph = [];
    for (let i = 0; i < 3; i++) {
      const b = await page.evaluate(() => { const G = window.NASDES.Game; if (G.race.state === 'menu') G.beginRace(); G.player._autoOn = false; return { ph: G._dn && G._dn.ph, n: G.cars.filter((c) => !c.absent).length, laps: G.race.laps, rank: G.player.rank }; });
      if (i < 2) { await L.sim(page, 30, { drawEvery: 0 }); await page.evaluate(() => { const G = window.NASDES.Game; if (G._dn && G._dn.ph !== 'main') G.retirePlayer(); }); }
      let r; for (let j = 0; j < 40; j++) { r = await L.sim(page, 20, { drawEvery: 0 }); if (r.err || r.state === 'finished') break; }
      const c = await page.evaluate(() => { const G = window.NASDES.Game, d = G.report && G.report.dirt; return { d: d && { pos: d.pos, n: d.n, next: d.next, prov: d.prov }, round: G.career.round }; });
      ph.push(b.ph + ' ' + b.n + ' voitures, ' + b.laps + ' tours, départ P' + b.rank + ' → ' + r.state + (c.d ? ', ' + c.d.pos + '/' + c.d.n + ' → ' + c.d.next + (c.d.prov ? ' (provisoire)' : '') : ', manche ' + c.round));
      if (r.err) { fail('soirée de terre : ' + r.err); break; }
      if (c.d) await page.evaluate(() => window.NASDES.Game.onAgain()); else break;
    }
    const t = await page.evaluate(() => { const G = window.NASDES.Game, cr = G.career, D = G._dn; return { round: cr.round, main: D && D.main.length, dnq: D && D.dnq.length, scored: Object.keys(cr.table).filter((id) => cr.table[id].p > 0).length }; });
    for (const x of ph) console.log('  ' + x);
    console.log('  après la soirée : manche ' + t.round + ' enregistrée, finale A ' + t.main + ' voitures, non qualifiés ' + t.dnq + ', pilotes avec des points ' + t.scored);
    if (ph.length !== 3 || t.round !== 1 || t.scored > t.main) fail('soirée de terre');
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
}

(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const br = await L.browser(), t0 = Date.now();
  await texts(br);
  if (!SKIP.includes('pilot')) await pilot(br);
  if (!SKIP.includes('reload')) await reload(br);
  if (!SKIP.includes('formats')) await formats(br);
  if (!SKIP.includes('oval')) await oval(br);
  if (!SKIP.includes('speed')) await speed(br);
  if (!SKIP.includes('fork')) await fork(br);
  if (!SKIP.includes('sessions')) await sessions(br);
  if (!SKIP.includes('endu')) await endu(br);
  await br.close(); L.close();
  console.log((fails ? fails + ' échec(s)' : 'Tout est bon') + ' · ' + Math.round((Date.now() - t0) / 1000) + ' s');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

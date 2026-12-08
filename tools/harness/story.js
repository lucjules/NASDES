'use strict';
/* Banc de l'Histoire (lot 6 du plan 2027).
   1. Textes : chaque phrase de 15zp-histoire-acte1.js a son anglais ; chaque texte d'écran de 15zq-histoire.js est traduit ;
      longueur des cartes ; aucun accord de genre pour le pilote ; aucun nom de marque, de série ou de pilote réels.
   2. Pilote simulé : l'acte 1 joué de bout en bout (prologue, saisons, rebonds, glace, gala) pour chaque difficulté et
      plusieurs niveaux de pilote ; manches simulées par Game.histSimRound (mêmes fonctions que le vrai règlement), choix
      tirés au sort (Hist.auto). Vérifie : aucune erreur, arrivée à « À suivre », aucune saison orpheline, licence A.
   3. Rechargement : une partie rechargée dans une page neuve après chaque manche (localStorage repris tel quel) ;
      l'état de l'histoire doit être identique avant et après.
   4. Lisibilité du lecteur de scènes sur 6 formats d'écran (texte qui déborde, boîte hors écran) ; captures dans --out.
   Usage : node tools/harness/story.js [--out=/tmp/story] [--skip=reload,formats] */
const fs = require('fs'), path = require('path');
const L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const OUT = arg('out', ''), SKIP = arg('skip', '').split(',');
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
const BRANDS = /\b(NASCAR|IndyCar|Indy ?500|Formula ?1|Formule ?1|F1|F2|F3|Daytona|Le Mans|Talladega|Monza|Spa-Francorchamps|Magny-Cours|Paul Ricard|Rotax|Tony ?Kart|CRG|Birel|Ferrari|Renault|Peugeot|Mercedes|McLaren|Red Bull|Michelin|Pirelli|Goodyear|Bridgestone|Senna|Prost|Schumacher|Hamilton|Verstappen|Alonso)\b/;

async function texts(br) {
  console.log('1. Textes');
  const data = fs.readFileSync(path.join(ROOT, 'js/15zp-histoire-acte1.js'), 'utf8'), eng = fs.readFileSync(path.join(ROOT, 'js/15zq-histoire.js'), 'utf8');
  const pairs = htPairs(data), noEn = pairs.filter((p) => p[1] == null && !/^[A-ZÉ][\w ]*$/.test(p[0]));
  console.log('  phrases HT : ' + pairs.length + ', sans anglais : ' + noEn.length);
  for (const p of noEn) fail('pas d\'anglais : ' + p[0].slice(0, 60));
  for (const [fr, en] of pairs) {
    if (GENDER.test(fr)) fail('accord de genre possible : « ' + fr.slice(0, 80) + ' »');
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
    return JSON.stringify({ stage: st.stage, att: st.att, pro: st.pro, rep: st.rep, lic: st.lic, wins: st.wins, rel: st.rel, cur: st.cur, flags: Object.keys(st.flags).sort(), seen: Object.keys(st.seen).length, hist: st.hist, round: cr ? cr.round : -1, key: cr ? cr.storyKey : '', pts: cr ? cr.table[0].p : -1, money: cr ? cr.money : -1 });
  };
  /* prologue joué sans course 3D, puis départ de la Coupe du club */
  window.__start = (diff, seed) => {
    const H = window.NASDES.Hist, G = window.NASDES.Game, rng = window.__mk(seed); H.auto = rng;
    const st = H.create({ name: 'Banc', num: 7, diff });
    for (const k of [0, 1]) { H.autoPlay(st, H.scene(k ? 'pro_b' : 'pro_a'), rng); H.proResult(st, k, { beat: rng() < 0.4 }); }
    G.continueStory(st.id); return st.id;
  };
  /* une manche ; renvoie l'étape atteinte */
  window.__round = (k, seed) => {
    const H = window.NASDES.Hist, G = window.NASDES.Game, st = H.list()[0];
    if (!H.auto) H.auto = window.__mk(seed);
    if (st.stage === 'wait') return 'wait';
    const cr = G.career; if (G.mode !== 'career' || !cr || cr.storySlot !== st.id) return 'nocareer:' + st.stage;
    G.histSimRound(k, H.auto); G.careerContinue(false); return st.stage;
  };
};

async function pilot(br) {
  console.log('2. Pilote simulé (3 difficultés × 3 niveaux)');
  const rows = [];
  for (const diff of [0, 1, 2]) for (const k of [0.3, 0.62, 0.95]) {
    const { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 });
    await page.evaluate(PAGE_FNS);
    const seed = 1000 + diff * 10 + Math.round(k * 100);
    await page.evaluate(([d, s]) => window.__start(d, s), [diff, seed]);
    let stage = '', n = 0;
    for (; n < 160; n++) { stage = await page.evaluate(([k, s]) => window.__round(k, s), [k, seed]); if (stage === 'wait' || stage.startsWith('nocareer')) break; }
    const end = await page.evaluate(() => { const H = window.NASDES.Hist, st = H.list()[0], m = window.NASDES.Game.root.meta; return { st: JSON.parse(window.__state()), orphans: Save.careers().filter((c) => c.storySlot).length, sflags: Object.keys(m.sflags || {}).sort(), ach: Object.keys(m.ach || {}).filter((x) => x.startsWith('h_')).sort(), menu: window.NASDES.Game.storyHubOpen }; });
    const path = end.st.hist.map((h) => h.k + (h.att ? '+' + h.att : '') + ':' + (h.rank || '—') + (h.title ? '★' : '') + (h.ok ? '' : '✗')).join(' ');
    rows.push({ diff, k, rounds: n, path, rep: end.st.rep, wins: end.st.wins, lic: end.st.lic, rel: end.st.rel, ach: end.ach });
    console.log('  diff ' + diff + ' · niveau ' + k + ' : ' + n + ' manches · ' + path + ' · réputation ' + end.st.rep + ' · victoires ' + end.st.wins + ' · Téo ' + end.st.rel.teo + '/' + end.st.rel.riv + ' · trophées ' + end.ach.length);
    if (stage !== 'wait') fail('diff ' + diff + ' niveau ' + k + ' : arrêt à « ' + stage + ' »');
    if (end.orphans) fail('saisons orphelines : ' + end.orphans);
    if (end.st.lic !== 3) fail('licence finale ' + end.st.lic);
    if (!end.menu) fail('le hub Histoire n\'est pas rouvert à la fin');
    if (end.sflags.join() !== end.ach.join()) fail('trophées et drapeaux différents : ' + end.sflags + ' / ' + end.ach);
    if (errs.length) fail('erreurs : ' + errs.slice(0, 3).join(' / '));
    await ctx.close();
  }
  return rows;
}

/* ---------- 3. rechargement après chaque manche ---------- */
async function reload(br) {
  console.log('3. Rechargement après chaque manche (Normal, niveau 0,62)');
  let { page, errs, ctx } = await L.open(br, '', { storage: SAVE0 }), n = 0, bad = 0, stage = '';
  await page.evaluate(PAGE_FNS);
  const id = await page.evaluate(() => window.__start(1, 77));
  for (; n < 120; n++) {
    stage = await page.evaluate(() => window.__round(0.62, 77 + Date.now() % 1000));
    if (stage === 'wait' || stage.startsWith('nocareer')) break;
    const before = await page.evaluate(() => window.__state()), store = await page.evaluate(() => ({ 'ovalia.save.v3': localStorage.getItem('ovalia.save.v3') }));
    if (errs.length) break;
    await ctx.close();
    ({ page, errs, ctx } = await L.open(br, '', { storage: store }));
    await page.evaluate(PAGE_FNS);
    const after = await page.evaluate((id) => { window.NASDES.Hist.auto = window.__mk(5); window.NASDES.Game.continueStory(id); return window.__state(); }, id);
    if (before !== after) { bad++; if (bad < 4) fail('état différent après rechargement (manche ' + (n + 1) + ') :\n    avant ' + before + '\n    après ' + after); }
  }
  console.log('  ' + n + ' rechargements, ' + bad + ' différence(s), étape finale : ' + stage);
  if (stage !== 'wait') fail('rechargement : arrêt à « ' + stage + ' »');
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

(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const br = await L.browser(), t0 = Date.now();
  await texts(br);
  if (!SKIP.includes('pilot')) await pilot(br);
  if (!SKIP.includes('reload')) await reload(br);
  if (!SKIP.includes('formats')) await formats(br);
  await br.close(); L.close();
  console.log((fails ? fails + ' échec(s)' : 'Tout est bon') + ' · ' + Math.round((Date.now() - t0) / 1000) + ' s');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

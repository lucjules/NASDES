'use strict';
/* =====================================================================
   9w. MODES DE JEU (OVALIA 3 · lot 11) : championnat sur mesure, défis de la semaine, fantômes partagés
   par code, mode histoire en chapitres. (L'écran partagé à 3 ou 4 joueurs est dans 15f-duo.js.)
   Tout passe par l'écran Course rapide, qui gagne trois onglets.
   ===================================================================== */
/* l'ancienne histoire en 8 chapitres n'est plus proposée (la carrière la remplace) ; son code reste pour les sauvegardes */
MODE2.week = { id: 'week', name: 'Défi de la semaine' }; MODE2.story = { id: 'story', name: 'Histoire' };      // noms affichés aux résultats

/* ---------- petits contrôles des données sauvegardées ---------- */
const m3i = (x, a, b, d) => (typeof x === 'number' && isFinite(x) ? clamp(Math.round(x), a, b) : d);
const m3n = (x, a, b, d) => (typeof x === 'number' && isFinite(x) ? clamp(Math.round(x * 1000) / 1000, a, b) : d);
const m3s = (x, n, d) => (typeof x === 'string' ? x.replace(/[<>"&\u0000-\u001f]/g, '').slice(0, n) : d);

/* ---------- fantômes partagés : un tour enregistré tient dans un code texte ---------- */
/* nom de fantôme/défi reçu d'un autre joueur : même filtre que la discussion du salon (netFilter, 15zzx-menus.js, chargé après : contrôle à l'exécution) */
const ghName = (n) => { const s = m3s(n, 24, '').trim(); return typeof netFilter === 'function' ? netFilter(s).trim() : s; };
const GhostShare = (() => {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', PRE = 'OVG1.', MAX = 6;
  const zz = (v) => (v < 0 ? -2 * v - 1 : 2 * v), unzz = (u) => (u % 2 ? -(u + 1) / 2 : u / 2);
  const putV = (a, v) => { while (v >= 128) { a.push((v % 128) + 128); v = Math.floor(v / 128); } a.push(v); };
  const putS = (a, s) => { const b = new TextEncoder().encode(s); putV(a, b.length); for (const x of b) a.push(x); };
  const sum = (a, n) => { let h = 7; for (let i = 0; i < n; i++) h = (h * 31 + a[i]) % 65521; return h; };
  function b64(b) {
    let s = '';
    for (let i = 0; i < b.length; i += 3) { const n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0), k = b.length - i; s += A[(n >> 18) & 63] + A[(n >> 12) & 63] + (k > 1 ? A[(n >> 6) & 63] : '') + (k > 2 ? A[n & 63] : ''); }
    return s;
  }
  function unb64(s) {
    const out = []; let buf = 0, bits = 0;
    for (const ch of s) { const v = A.indexOf(ch); if (v < 0) return null; buf = (buf << 6) | v; bits += 6; if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 255); } buf &= (1 << bits) - 1; }
    return out;
  }
  /* code = OVG1. + base64url( version, catégorie, circuit, temps, nom, échantillons en écarts successifs, somme de contrôle ) */
  function encode(r) {
    const a = [1]; putS(a, r.cat); putS(a, r.track); putV(a, Math.round(r.t * 100)); putS(a, String(r.name || '').slice(0, 24));
    const g = r.g, n = Math.floor(g.length / 6), prev = [0, 0, 0, 0, 0, 0]; putV(a, n);
    for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const v = g[i * 6 + k] | 0; putV(a, zz(v - prev[k])); prev[k] = v; }
    const h = sum(a, a.length); a.push(h >> 8, h & 255);
    return PRE + b64(a);
  }
  function decode(code) {
    if (typeof code !== 'string') return null; const s = code.replace(/\s+/g, '');
    if (s.indexOf(PRE) !== 0 || s.length > 80000) return null;
    const a = unb64(s.slice(PRE.length)); if (!a || a.length < 10) return null;
    const end = a.length - 2, h = sum(a, end); if ((h >> 8) !== a[end] || (h & 255) !== a[end + 1]) return null;
    let i = 0;
    const getV = () => { let v = 0, m = 1, b; do { if (i >= end || m > 2 ** 42) throw new Error('v'); b = a[i++]; v += (b % 128) * m; m *= 128; } while (b >= 128); return v; };
    const getS = () => { const n = getV(); if (n > 96 || i + n > end) throw new Error('s'); const t = new TextDecoder().decode(new Uint8Array(a.slice(i, i + n))); i += n; return t; };
    try {
      if (getV() !== 1) return null;
      const cat = getS(), track = getS(), t = getV() / 100, name = getS(), n = getV();
      if (!CAT[cat] || !TRACKS[track] || !(t >= 5 && t <= 900) || n < 2 || n > 1000) return null;
      const g = [], prev = [0, 0, 0, 0, 0, 0];
      for (let j = 0; j < n; j++) for (let k = 0; k < 6; k++) { prev[k] += unzz(getV()); if (Math.abs(prev[k]) > 2e6) return null; g.push(prev[k]); }
      if (i !== end) return null;
      return { cat, track, t, name: ghName(name), g };          // nom reçu d'ailleurs : filtré comme le chat (D50)
    } catch (e) { return null; }
  }
  const list = () => (Save.quick.gh || (Save.quick.gh = []));
  function add(r) {
    r = Object.assign({}, r, { name: ghName(r.name) });          // toutes les entrées (code, lien, classement, défi) passent ici
    const L = list(), i = L.findIndex((x) => x.cat === r.cat && x.track === r.track && x.name === r.name); if (i >= 0) L.splice(i, 1);
    L.unshift({ cat: r.cat, track: r.track, t: r.t, name: r.name, g: r.g });
    const dropped = L.length > MAX ? L[MAX].name : ''; if (L.length > MAX) L.length = MAX;
    return dropped;          // nom du fantôme écarté (6 au plus) : l'écran le dit au lieu de le perdre en silence
  }
  /* le dernier reçu ou choisi (avant : le plus rapide, même quand on en avait choisi un autre dans la liste) */
  const pick = (cat, track) => list().find((x) => x.cat === cat && x.track === track) || null;
  function mine(cat, track) { const r = Save.quick.tt[cat + ':' + track]; return r && r.g && r.g.length >= 12 ? { cat, track, t: r.t, g: r.g } : null; }
  return { encode, decode, add, pick, mine, list, MAX, codec: { b64, unb64, putV, putS, sum } };          // le même codage sert aux codes de circuits (15x-editor.js)
})();
function ghSan(d) {
  if (!Array.isArray(d)) return [];
  return d.slice(0, GhostShare.MAX).filter((x) => x && typeof x === 'object' && CAT[x.cat] && TRACKS[x.track] && Array.isArray(x.g) && x.g.length >= 12 && x.g.length <= 6000)
    .map((x) => ({ cat: x.cat, track: x.track, t: m3n(x.t, 5, 900, 900), name: ghName(x.name), g: x.g.map((v) => m3i(v, -2e6, 2e6, 0)) }));
}

/* ---------- objectifs et médailles communs (semaine, histoire) ---------- */
const M3_NEED = { rank: [8, 3, 1], gain: [3, 6, 10], passes: [5, 10, 15] };
function m3Medal(kind, need, r) {
  if (r.out) return 0; need = need || M3_NEED[kind];
  if (kind === 'rank') return r.rank <= need[2] ? 3 : r.rank <= need[1] ? 2 : r.rank <= need[0] ? 1 : 0;
  if (kind === 'gain') return r.gain >= need[2] ? 3 : r.gain >= need[1] ? 2 : r.gain >= need[0] ? 1 : 0;
  if (kind === 'passes') return r.passes >= need[2] ? 3 : r.passes >= need[1] ? 2 : r.passes >= need[0] ? 1 : 0;
  if (kind === 'beat') return !r.beat ? 0 : r.rank <= need[2] ? 3 : r.rank <= need[1] ? 2 : 1;
  return 0;
}
const m3Rank = (n) => (n === 1 ? T('victoire') : n === 3 ? T('podium') : T('top {n}', { n }));
function m3Goal(kind, need, rival) {
  need = need || M3_NEED[kind];
  if (kind === 'rank') return T('Or : {g} · Argent : {s} · Bronze : {b}', { g: m3Rank(need[2]), s: m3Rank(need[1]), b: m3Rank(need[0]) });
  if (kind === 'gain') return T('Places gagnées · Or : {g} · Argent : {s} · Bronze : {b}', { g: need[2], s: need[1], b: need[0] });
  if (kind === 'passes') return T('Dépassements · Or : {g} · Argent : {s} · Bronze : {b}', { g: need[2], s: need[1], b: need[0] });
  return T('Finis devant {r}. Or : {g} · Argent : {s} · Bronze : juste devant lui', { r: rival || '?', g: m3Rank(need[2]), s: m3Rank(need[1]) });
}

/* ---------- défis de la semaine : trois épreuves tirées d'une graine = la semaine (lundi → dimanche) ---------- */
const WEEK_TWISTS = [
  { tw: 'dmg', name: 'Voiture abîmée', desc: 'Tu pars avec 25 % de dégâts : ménage ta voiture jusqu\'au bout.', dmg: 25, kind: 'rank' },
  { tw: 'storm', name: 'Orage de nuit', desc: 'Pluie battante et nuit noire.', weather: 2, sky: 'night', kind: 'rank' },
  { tw: 'last', name: 'Parti dernier', desc: 'Tu pars en fond de grille.', grid: 99, kind: 'gain', need: [4, 8, 12] },
  { tw: 'sprint', name: 'Sprint', desc: 'Deux tours seulement : chaque virage compte.', laps: 2, grid: 8, kind: 'rank', need: [6, 3, 1] },
  { tw: 'pack', name: 'Dans le peloton', desc: 'Tu pars au milieu du peloton : double un maximum de voitures.', grid: 11, kind: 'passes' }
];
const Week = (() => {
  function id(d) {
    d = d || new Date(); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
    const y = t.getUTCFullYear(); return y * 100 + Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  }
  const pool = () => CATEGORIES.filter((k) => !k.fun && DISC[k.disc] && Sport.of(k.disc).chrono && DISC[k.disc].tracks.length);
  function make(w) {
    w = w || id(); const rng = mulberry32((w * 2246822519) >>> 0), P = pool(), pk = (a) => a[Math.floor(rng() * a.length)]
    const k0 = pk(P), t0 = pk(DISC[k0.disc].base || DISC[k0.disc].tracks);
    const k1 = pk(P), t1 = pk(DISC[k1.disc].base || DISC[k1.disc].tracks);
    const c1 = { cat: k1.id, disc: k1.disc, track: t1, kind: pk(['rank', 'gain', 'passes']), grid: 6 + Math.floor(rng() * 12), weather: rng() < 0.25 ? 2 : rng() < 0.5 ? 1 : 0, sky: pk(['day', 'dusk', 'night', 'grey', 'hot']), laps: 4 + Math.floor(rng() * 4) };
    const k2 = pk(P), t2 = pk(DISC[k2.disc].base || DISC[k2.disc].tracks), tw0 = pk(WEEK_TWISTS), tw = tw0.weather && dryOnly(k2.disc, t2) ? WEEK_TWISTS[2] : tw0;          // pas d'orage sur un ovale : on n'y court pas mouillé
    const c2 = Object.assign({ cat: k2.id, disc: k2.disc, track: t2, grid: 10, weather: 0, sky: 'day', laps: 4 + Math.floor(rng() * 3) }, tw);
    return { w, list: [{ i: 0, type: 'tt', name: 'Chrono de la semaine', cat: k0.id, disc: k0.disc, track: t0 }, Modes.fair(Object.assign({ i: 1, type: 'race', name: 'Course de la semaine' }, c1)), Modes.fair(Object.assign({ i: 2, type: 'twist' }, c2))] };
  }
  function state(meta) { const w = id(); if (!meta.week || meta.week.w !== w) meta.week = { w, m: [0, 0, 0], tt: 0, n: 0, g: meta.week ? meta.week.g || 0 : 0, proof: [null, null, null] }; if (!Array.isArray(meta.week.proof)) meta.week.proof = [null, null, null]; return meta.week; }          /* C46 v7 : la preuve de chaque médaille (résultat qui l'a gagnée), validée avant envoi en ligne */
  /* la preuve d'une médaille de course : de quoi la recalculer (kind/need/métriques) et la rattacher au défi de la semaine */
  function proofOf(d, res, m) {
    return { m, kind: d.kind, need: (d.need || M3_NEED[d.kind] || []).slice(0, 3), rank: res.rank | 0, gain: res.gain | 0, passes: res.passes | 0,
      cat: d.cat, track: d.track, grid: d.grid | 0, laps: d.laps | 0, field: Math.min(CFG.race.cars, (DISC[d.disc] && DISC[d.disc].field) || CFG.race.cars) };
  }
  return { id, make, state, proofOf };
})();

/* ---------- championnat sur mesure ---------- */
const CHAMP_PTS = [['car', 'Barème stock-car', '40, 35, 34, 33…'], ['f1', 'Top 10', '25, 18, 15, 12, 10, 8, 6, 4, 2, 1'], ['lin', 'Tout le monde marque', '30, 29, 28…']];
const CHAMP_MAX = 24;          // volet D : jusqu'à 24 manches, doublons de circuits autorisés
const champPts = (sys, k, out) => (sys === 'f1' ? (out ? 0 : [25, 18, 15, 12, 10, 8, 6, 4, 2, 1][k - 1] || 0) : sys === 'lin' ? (out ? 0 : Math.max(1, 31 - k)) : Career.racePoints(k, out, 1));
const champState = (meta) => meta.champ || (meta.champ = { sel: [], pts: 'car', stage: 0, titles: 0, best: 0, run: null });
const champTable = (run) => Object.keys(run.pts).map((id) => ({ id: +id, p: run.pts[id], w: run.wins[id] || 0, name: +id === 0 ? T('Toi') : run.names[id] || '#' + id })).sort((a, b) => b.p - a.p || b.w - a.w || a.id - b.id);

/* ---------- mode histoire : huit chapitres, de la location de karting à la finale ---------- */
const CHAPTERS = [
  { t: 'Le kart de location', cat: 'kart', track: 'kart1', laps: 4, grid: 8, kind: 'rank', need: [5, 3, 1], sky: 'day',
    intro: ['Un samedi de printemps, sur la piste de karting de ta ville. Tu as cassé ta tirelire pour dix minutes de location.', 'Au bord de la piste, une femme en bleu de travail chronomètre tout le monde. Elle s\'appelle Odile Marchal. Autrefois, elle préparait des voitures de course.', '« Pars 8e et finis dans les cinq premiers. Après, on discute. »'],
    out: 'Odile range son chronomètre. « Pas mal du tout. Passe au garage lundi : j\'ai une vieille voiture qui dort sous une bâche. »' },
  { t: 'Samedi soir', cat: 'late', track: 'fnight', laps: 5, grid: 14, kind: 'gain', need: [3, 6, 9], sky: 'night',
    intro: ['La vieille late model d\'Odile tousse, mais elle roule.', 'Premier vrai meeting, sous les projecteurs du petit ovale. Sans points au classement, tu pars au fond.', '« Ne force pas. Remonte proprement : chaque place compte. »'],
    out: 'Dans les stands, un garçon au casque doré te dévisage. « Tu as eu de la chance. La semaine prochaine, je serai devant. » C\'est Téo Brandt, le fils du concessionnaire.' },
  { t: 'Le fils du concessionnaire', cat: 'late', track: 'paper', laps: 5, grid: 6, kind: 'beat', need: [99, 6, 3], rival: 'Téo Brandt', sky: 'dusk',
    intro: ['Téo Brandt a une voiture neuve, un camion-atelier et trois mécaniciens.', 'Toi, tu as Odile, une caisse à outils et un rouleau d\'adhésif.', 'Il part juste devant toi. Finis devant lui.'],
    out: 'Téo jette ses gants par terre. Odile sourit pour la première fois. « Un sponsor du coin veut te voir. Il paie une saison en stock-car. »' },
  { t: 'Baptême de la pluie', cat: 'stock', track: 'short', laps: 5, grid: 10, kind: 'rank', need: [10, 6, 3], weather: 2, sky: 'grey',
    intro: ['Première course en stock-car. Le ciel se déchire au moment du départ.', '« Sous la pluie, on freine plus tôt, on accélère doucement et on évite les traces des autres. »'],
    out: 'Le journal local titre : « Un débutant brille sous le déluge ». Odile découpe l\'article et l\'accroche au mur du garage.' },
  { t: 'La grande piste', cat: 'stock', track: 'inter', laps: 6, grid: 16, kind: 'passes', need: [4, 8, 12], sky: 'day',
    intro: ['Un ovale d\'un mile et demi. À cette vitesse, l\'aspiration décide de tout.', '« Colle-toi derrière quelqu\'un, attends, puis déboîte au dernier moment. »'],
    out: 'Un chef d\'écurie te tend sa carte. « Si tu sais aussi rouler sur la terre, on en reparle. »' },
  { t: 'La terre battue', cat: 'mod', track: 'dirt', laps: 6, grid: 9, kind: 'rank', need: [8, 4, 2], sky: 'dusk',
    intro: ['Une modified prêtée pour un soir, sur un ovale de terre.', 'Ici, on entre en travers et on pilote à l\'accélérateur.'],
    out: 'Le chef d\'écurie tient parole : tu as un volant pour la fin de saison. Téo Brandt aussi, dans l\'écurie d\'en face.' },
  { t: 'Le roval', cat: 'stock', track: 'roval', laps: 5, grid: 12, kind: 'gain', need: [3, 6, 9], sky: 'day',
    intro: ['Un ovale avec des virages en plus, dans l\'infield.', 'Les freins vont souffrir. Odile a changé les plaquettes deux fois cette nuit.'],
    out: 'Te voilà qualifié pour la finale. Téo aussi, évidemment.' },
  { t: 'La finale', cat: 'stock', track: 'super', laps: 6, grid: 8, kind: 'beat', need: [99, 3, 1], rival: 'Téo Brandt', sky: 'night',
    intro: ['Le superspeedway, sous les projecteurs. Des tribunes pleines à craquer, Odile sur le muret des stands.', 'Téo part juste devant toi. C\'est la dernière course de la saison.', '« Tu sais ce qu\'il te reste à faire. »'],
    out: 'Sur le podium, Odile te serre dans ses bras. « Le kart de location, c\'était il y a un an. Imagine la suite. » Fin de la première saison… pour l\'instant.' }
];
const storyCfg = (i) => {
  const c = CHAPTERS[i], k = CAT[c.cat] || CAT.stock, D = DISC[k.disc] || DISC.stock;
  return Object.assign({ weather: 0 }, c, { i, disc: D.id, track: D.tracks.includes(c.track) ? c.track : D.tracks[0] });
};
const storyState = (meta) => { const s = meta.story || (meta.story = { u: 0, m: [] }); while (s.m.length < CHAPTERS.length) s.m.push(0); return s; };

/* ---------- sauvegarde : contrôle de ces nouvelles données (appelé par 12-save.js) ---------- */
function modes3San(m, o) {
  const W = m.week;
  if (W && typeof W === 'object') { o.week = { w: m3i(W.w, 0, 999999, 0), m: [0, 1, 2].map((i) => m3i(Array.isArray(W.m) ? W.m[i] : 0, 0, 3, 0)), tt: m3n(W.tt, 0, 900, 0), n: m3i(W.n, 0, 99999, 0), g: m3i(W.g, 0, 99999, 0), proof: [null, null, null] };
    if (Array.isArray(W.proof)) o.week.proof = [0, 1, 2].map((i) => { const q = W.proof[i]; if (!q || typeof q !== 'object') return null;
      if (i === 0) return q.kind === 'tt' && CAT[q.cat] && TRACKS[q.track] ? { m: m3i(q.m, 0, 3, 0), kind: 'tt', tt: m3n(q.tt, 0, 900, 0), cat: q.cat, track: q.track } : null;
      return ['rank', 'gain', 'passes'].includes(q.kind) && CAT[q.cat] && TRACKS[q.track] ? { m: m3i(q.m, 0, 3, 0), kind: q.kind,
        need: [0, 1, 2].map((j) => m3i(Array.isArray(q.need) ? q.need[j] : 0, 0, 99, 0)), rank: m3i(q.rank, 0, 99, 0), gain: m3i(q.gain, -99, 99, 0), passes: m3i(q.passes, 0, 999, 0),
        cat: q.cat, track: q.track, grid: m3i(q.grid, 0, 99, 0), laps: m3i(q.laps, 0, 99, 0), field: m3i(q.field, 0, 99, 0) } : null; }); }
  const trk = (a, n) => (Array.isArray(a) ? a.filter((t) => typeof t === 'string' && TRACKS[t]).slice(0, n) : []);
  const C = m.champ;
  if (C && typeof C === 'object') {
    const c = { sel: trk(C.sel, CHAMP_MAX), pts: CHAMP_PTS.some((p) => p[0] === C.pts) ? C.pts : 'car', stage: C.stage ? 1 : 0, titles: m3i(C.titles, 0, 9999, 0), best: m3i(C.best, 0, 99, 0), run: null };
    const R = C.run;
    if (R && typeof R === 'object') {
      const tracks = trk(R.tracks, CHAMP_MAX);
      if (tracks.length) {
        const map = (x, f) => { const out = {}; if (x && typeof x === 'object') for (const id of Object.keys(x).slice(0, 48)) { const n = +id; if (Number.isInteger(n) && n >= 0 && n < 64) out[n] = f(x[id]); } return out; };
        c.run = { cfg: Save.sanQCfg(R.cfg), tracks, r: m3i(R.r, 0, tracks.length, 0), pts: map(R.pts, (v) => m3i(v, 0, 99999, 0)), wins: map(R.wins, (v) => m3i(v, 0, 99, 0)), names: map(R.names, (v) => m3s(v, 32, '?')),
          res: Array.isArray(R.res) ? R.res.slice(0, CHAMP_MAX).map((x) => ({ k: m3i(x && x.k, 0, 99, 0) })) : [], sys: CHAMP_PTS.some((p) => p[0] === R.sys) ? R.sys : 'car', stage: R.stage ? 1 : 0,
          ballast: map(R.ballast, (v) => m3i(v, 0, 60, 0)), done: R.done ? 1 : 0 };
      }
    }
    o.champ = c;
  }
  const S = m.story;
  if (S && typeof S === 'object') o.story = { u: m3i(S.u, 0, CHAPTERS.length, 0), m: CHAPTERS.map((_, i) => m3i(Array.isArray(S.m) ? S.m[i] : 0, 0, 3, 0)) };
}

/* ---------- trophées du lot ---------- */
ACH.push(
  { id: 'split4', name: 'À quatre sur un écran', desc: 'Terminer une course en écran partagé à quatre joueurs.', ok: () => false },
  { id: 'ghost_beat', name: 'Chasseur de fantômes', desc: 'Battre le temps d\'un fantôme reçu par code.', ok: () => false },
  { id: 'week_gold', name: 'Semaine en or', desc: 'Décrocher l\'or aux trois défis d\'une même semaine.', ok: (m) => !!(m.week && m.week.m && m.week.m.every((v) => v >= 3)) },
  { id: 'champ_win', name: 'Championnat à ta façon', desc: 'Gagner un championnat sur mesure d\'au moins quatre manches.', ok: () => false },
  { id: 'story_end', name: 'Fin de saison', desc: 'Terminer le dernier chapitre du mode histoire.', ok: (m) => !!(m.story && m.story.u >= CHAPTERS.length) },
  { id: 'story_gold', name: 'Une histoire en or', desc: 'Obtenir l\'or à tous les chapitres du mode histoire.', ok: (m) => !!(m.story && m.story.m && m.story.m.length >= CHAPTERS.length && m.story.m.every((v) => v >= 3)) }
);
Object.assign(ACH_META, { split4: ['race', 2], ghost_beat: ['race', 2], week_gold: ['coll', 3], champ_win: ['coll', 2], story_end: ['coll', 2], story_gold: ['coll', 4] });

/* ---------- écrans et actions ---------- */
const M3_TABS = ['week', 'champ', 'story'];
Object.assign(Game, {
  wkSel: 0, stSel: 0, champRun: false, _qBak: null,
  m3Award(id) { const m = this.root.meta, a = ACH.find((x) => x.id === id); if (!a || m.ach[id]) return; m.ach[id] = 1; this.toast(T('Trophée : {n}', { n: T(a.name) }), 3200); },
  m3Restore() { if (this._qBak) { Save.quick.last = this._qBak; this._qBak = null; } this.champRun = false; this.qm = null; },
  m3Medals(n) { return '<div class="qmedals">' + [1, 2, 3].map((q) => '<span class="qmed' + (n >= q ? ' got m' + q : '') + '"><i></i>' + T(['', 'Bronze', 'Argent', 'Or'][q]) + '</span>').join('') + '</div>'; },
  m3Dots(n) { return '<span class="m3dots">' + [1, 2, 3].map((q) => '<i class="' + (n >= q ? 'm' + n : '') + '"></i>').join('') + '</span>'; },
  m3Tags(c) {
    const W = SETTINGS.find((s) => s.key === 'weather'), sky = QUICK_SKIES.find((s) => s[0] === c.sky);
    return '<div class="qtags"><span>' + escH(T(CAT[c.cat].name)) + '</span><span>' + escH(T(TRACKS[c.track].name)) + '</span>' + (c.type === 'tt' ? '<span>' + T('Seul en piste') + '</span>' :
      '<span>' + T('{n} tours', { n: c.laps }) + '</span><span>' + T(W.opts[c.weather || 0]) + '</span>' + (sky ? '<span>' + T(sky[1]) + '</span>' : '') + '<span>' + (c.grid >= 99 ? T('départ en dernier') : T('départ {r}', { r: ord(c.grid) })) + '</span>') + '</div>';
  },
  /* fantômes : partager son record, importer celui d'un ami */
  ghostBox(cat, track) {
    const mine = GhostShare.mine(cat, track), L = GhostShare.list();
    return this.qSection(T('Fantômes partagés'), '<div class="qnote">' + T('Le plus simple : « Défier un ami sur ce temps », qui donne un lien à envoyer. Ici, tu peux aussi coller un lien ou un code reçu, ou reprendre un défi de la liste.') + '</div>' +
      '<textarea id="ghCode" class="qinput ghcode" rows="3" spellcheck="false" autocomplete="off" placeholder="OVG1.…" aria-label="' + T('Code de fantôme') + '"></textarea>' +
      '<div class="qchips"><div class="chip' + (mine ? '' : ' off') + '" data-q="ghcopy:' + cat + ':' + track + '" role="button">' + T('Copier le code de mon record') + '</div><div class="chip" data-q="ghimp" role="button">' + T('Importer ce code') + '</div></div>' +
      (L.length ? '<div class="ghlist">' + L.map((g, i) => '<div class="ghrow' + (g.cat === cat && g.track === track ? ' here' : '') + '"><span data-q="ghuse:' + i + '" role="button" title="' + T('Courir contre ce fantôme') + '"><b>' + escH(g.name || T('Anonyme')) + '</b> · ' + escH(T(CAT[g.cat].name)) + ' · ' + escH(T(TRACKS[g.track].name)) + ' · ' + fmtTime(g.t) + '</span><i data-q="ghdel:' + i + '" role="button" aria-label="' + T('Retirer ce fantôme') + '">×</i></div>').join('') + '</div>' : ''));
  },
  quickWeek() {
    const W = Week.make(), st = Week.state(this.root.meta), sel = W.list[clamp(this.wkSel | 0, 0, 2)], wk = W.w % 100;
    let L = this.qDefis() + '<div class="qdaily"><div class="qh">' + T('Semaine {n}', { n: wk }) + '</div><p>' + T('Trois épreuves imposées, les mêmes pour tout le monde cette semaine. Elles changent chaque lundi. L\'or aux trois rapporte un trophée. Tes aides et flashbacks restent libres ; les médailles sont locales, non validées par un serveur.') + '</p></div>';
    for (const c of W.list) {
      const goal = c.type === 'tt' ? T('Meilleur tour · Or : {g} · Argent : {s} · Bronze : {b}', { g: fmtTime(ttGoal(3, c.track, c.cat)), s: fmtTime(ttGoal(2, c.track, c.cat)), b: fmtTime(ttGoal(1, c.track, c.cat)) }) : m3Goal(c.kind, c.need);
      L += '<div class="wkcard' + (c === sel ? ' on' : '') + '" data-q="wksel:' + c.i + '" role="button"><div class="wkh"><b>' + (c.i + 1) + '. ' + escH(T(c.name)) + '</b>' + this.m3Dots(st.m[c.i]) + '</div>' + this.m3Tags(c) +
        (c.desc ? '<p>' + escH(T(c.desc)) + '</p>' : '') + '<p class="wkgoal">' + escH(goal) + '</p></div>';
    }
    if (sel.type === 'tt') L += this.ghostBox(sel.cat, sel.track);
    const R = '<div class="qprev">' + trackSvg(sel.track, 'trk big') + '</div><div class="qpname">' + escH(T(TRACKS[sel.track].name)) + '</div><div class="qpsub">' + escH(T(CAT[sel.cat].name)) + ' · ' + escH(T(sel.name)) + '</div>' +
      this.m3Medals(st.m[sel.i]) + (sel.type === 'tt' && st.tt ? '<div class="qnote">' + T('Ton meilleur tour cette semaine : {t}', { t: fmtTime(st.tt) }) + '</div>' : '') +
      '<div class="qnote">' + T('Médailles d\'or au total : {n}', { n: st.g || 0 }) + '</div>' + (st.m[sel.i] ? '<div class="qnote">' + T('Médaille gagnée avec : {c}', { c: MedalCfg.text(this.root.meta, 'week:' + sel.i) }) + '</div>' : '') + '<div class="btn qgo" data-q="go" role="button">' + T('RELEVER LE DÉFI') + ' <small>(' + T('Entrée') + ')</small></div>';
    return [L, R];
  },
  quickChamp() {
    const q = quickCfg(), C = champState(this.root.meta), run = C.run;
    if (run) {
      const tab = champTable(run), me = tab.findIndex((x) => x.id === 0) + 1, n = run.tracks.length, done = run.r >= n;
      let L = '<div class="qsec"><div class="qh">' + (done ? T('Classement final') : T('Classement après {a} manche(s) sur {b}', { a: run.r, b: n })) + '</div>' +
        (tab.length ? '<div class="chtab">' + tab.slice(0, 12).map((x, i) => '<div class="' + (x.id === 0 ? 'me' : '') + '"><em>' + (i + 1) + '</em><span>' + escH(x.name) + '</span><small>' + T('{n} v.', { n: x.w }) + '</small><b>' + x.p + '</b></div>').join('') +
          (me > 12 ? '<div class="me"><em>' + me + '</em><span>' + T('Toi') + '</span><small></small><b>' + tab[me - 1].p + '</b></div>' : '') + '</div>' : '<div class="qnote">' + T('Aucune manche courue pour l\'instant.') + '</div>') + '</div>';
      L += this.qSection(T('Manches'), '<div class="chrounds">' + run.tracks.map((t, i) => '<div class="' + (i < run.r ? 'done' : i === run.r ? 'next' : '') + '"><em>' + (i + 1) + '</em><span>' + escH(T(TRACKS[t].name)) + '</span><b>' + (i < run.r && run.res[i] ? (run.res[i].k ? ord(run.res[i].k) : T('Abandon')) : '') + '</b></div>').join('') + '</div>');
      const nt = run.tracks[Math.min(run.r, n - 1)], sys = CHAMP_PTS.find((p) => p[0] === run.sys) || CHAMP_PTS[0];
      const R = '<div class="qprev">' + trackSvg(nt, 'trk big') + '</div><div class="qpname">' + escH(done ? T('Championnat terminé') : T(TRACKS[nt].name)) + '</div>' +
        '<div class="qpsub">' + escH(done ? (me === 1 ? T('Champion !') : T('Tu finis {r}', { r: ord(me) })) : T('Manche {a} sur {b} · {k}', { a: run.r + 1, b: n, k: T(CAT[run.cfg.cat].name) })) + '</div>' +
        '<div class="qnote">' + T('Barème : {p} ({v})', { p: T(sys[1]), v: sys[2] }) + '</div>' +
        '<div class="btn qgo" data-q="go" role="button">' + (done ? T('NOUVEAU CHAMPIONNAT') : T('MANCHE SUIVANTE')) + ' <small>(' + T('Entrée') + ')</small></div>' +
        (done ? '' : '<div class="chip chquit" data-q="chquit" role="button">' + (this._chAsk ? T('Confirmer l\'abandon') : T('Abandonner ce championnat')) + '</div>');
      return [L, R];
    }
    const D = DISC[CAT[q.cat].disc]; C.sel = C.sel.filter((t) => D.tracks.includes(t));
    let L = this.qSection(T('Catégorie'), '<div class="qcats">' + this.qCats(q) + '</div>');
    L += this.qSection(T('Circuits, dans l\'ordre des manches') + ' <b>' + C.sel.length + ' / ' + CHAMP_MAX + '</b>', '<div class="qchips"><div class="chip" data-q="chall" role="button">' + T('Tous') + '</div><div class="chip" data-q="chclr" role="button">' + T('Aucun') + '</div></div>' +
      '<div class="qtracks">' + D.tracks.map((id) => { const n = C.sel.filter((t) => t === id).length; return '<div class="qtrk' + (n ? ' on' : '') + '" data-q="chtrk:' + id + '" role="button">' + (n ? '<em class="chn">×' + n + '</em>' : '') + trackSvg(id) + '<span>' + escH(T(TRACKS[id].name)) + '</span></div>'; }).join('') + '</div>' +
      '<div class="qnote">' + T('Chaque touche ajoute une manche : le même circuit peut revenir plusieurs fois.') + '</div>' +
      (C.sel.length ? '<div class="chrounds">' + C.sel.map((t, i) => '<div><em>' + (i + 1) + '</em><span>' + escH(T(TRACKS[t].name)) + '</span><b class="chip" data-q="chdel:' + i + '" role="button" aria-label="' + T('Retirer cette manche') + '">×</b></div>').join('') + '</div>' : ''));
    L += '<div class="qrow3">' + this.qSection(T('Durée'), this.qChips('laps', SETTINGS.find((s) => s.key === 'laps').opts.map((o, i) => [i, T(o)]), q.laps)) +
      this.qSection(T('Niveau des adversaires') + ' <b id="qkSkillV">' + q.skill + ' · ' + skillName(q.skill) + '</b>', '<input type="range" id="qkSkill" class="qrange" min="0" max="100" step="1" value="' + q.skill + '" aria-label="' + T('Niveau des adversaires') + '">') +
      this.qSection(T('Barème'), this.qChips('chpts', CHAMP_PTS.map(([v, n]) => [v, T(n)]), C.pts)) + '</div>';
    L += this.qSection(T('Points de manche (stages)'), this.qChips('chstage', [[0, T('Non')], [1, T('Oui, ajoutés au championnat')]], C.stage ? 1 : 0));          // volet D
    L += this.qAdvanced(q);
    const t0 = C.sel[0] || q.track;
    const R = '<div class="qprev">' + trackSvg(t0, 'trk big') + '</div><div class="qpname">' + T('Championnat sur mesure') + '</div><div class="qpsub">' + escH(T('{k} · {n} manches', { k: T(CAT[q.cat].name), n: C.sel.length })) + '</div>' +
      '<div class="qnote">' + T('Tes réglages (durée, adversaires, météo, règles, aides) valent pour tout le championnat. Sans qualifications, tu pars au milieu de la grille ; pas de rattrapage. Titres gagnés : {n}.', { n: C.titles || 0 }) + '</div>' +
      '<div class="btn qgo' + (C.sel.length >= 2 ? '' : ' off') + '" data-q="go" role="button">' + T('LANCER LE CHAMPIONNAT') + ' <small>(' + T('Entrée') + ')</small></div>';
    return [L, R];
  },
  quickStory() {
    const S = storyState(this.root.meta), i = clamp(this.stSel | 0, 0, Math.min(S.u, CHAPTERS.length - 1)), c = storyCfg(i);
    let L = '<div class="qdaily"><div class="qh">' + T('Histoire') + '</div><p>' + T('Huit chapitres, du karting de location à la finale sous les projecteurs. Une médaille, même de bronze, ouvre le chapitre suivant.') + '</p></div><div class="stlist">';
    CHAPTERS.forEach((s, j) => {
      const lock = j > S.u, cc = storyCfg(j);
      L += '<div class="stc' + (j === i ? ' on' : '') + (lock ? ' lock' : '') + '"' + (lock ? ' aria-disabled="true"' : ' data-q="stch:' + j + '" role="button"') + '><em>' + (j + 1) + '</em><div><b>' + escH(lock ? T('Chapitre verrouillé') : T(s.t)) + '</b><small>' + escH(T(CAT[cc.cat].name)) + ' · ' + escH(T(TRACKS[cc.track].name)) + '</small></div>' + (lock ? ICON.lock : this.m3Dots(S.m[j])) + '</div>';
    });
    L += '</div>';
    const R = '<div class="qprev">' + trackSvg(c.track, 'trk big') + '</div><div class="qpname">' + escH(T(c.t)) + '</div><div class="qpsub">' + escH(T('Chapitre {n}', { n: i + 1 }) + ' · ' + T(CAT[c.cat].name) + ' · ' + T(TRACKS[c.track].name)) + '</div>' +
      '<div class="qnote stteaser">' + escH(T(c.intro[0])) + '</div><div class="qnote"><b>' + T('Objectif') + '</b> · ' + escH(m3Goal(c.kind, c.need, c.rival)) + '</div>' + this.m3Medals(S.m[i]) + (S.m[i] ? '<div class="qnote">' + T('Médaille gagnée avec : {c}', { c: MedalCfg.text(this.root.meta, 'story:' + i) }) + '</div>' : '') +
      '<div class="btn qgo" data-q="go" role="button">' + T('JOUER LE CHAPITRE') + ' <small>(' + T('Entrée') + ')</small></div>';
    return [L, R];
  },
  /* fenêtre de récit (intro, fin de chapitre) */
  m3Pop(title, paras, btns, cb) {
    $('stTitle').textContent = title; $('stText').innerHTML = paras.map((x) => escH(x)).join('<br><br>');
    $('stBtns').innerHTML = btns.map(([id, txt, alt]) => '<div class="btn' + (alt ? ' alt' : '') + '" data-ch="' + id + '" role="button">' + escH(txt) + '</div>').join('');
    $('stBtns').onpointerdown = (e) => { const c = e.target.closest ? e.target.closest('[data-ch]') : null; if (!c) return; e.preventDefault(); $('story').classList.remove('on'); this.storyOpen = false; if (this.syncMenu) this.syncMenu(); cb(c.dataset.ch); };
    this.storyOpen = true; $('story').classList.add('on');
  },
  /* départs */
  champRound() {
    const C = champState(this.root.meta), run = C.run; if (!run || run.r >= run.tracks.length) return;
    const cfg = Save.sanQCfg(JSON.parse(JSON.stringify(run.cfg))); cfg.track = run.tracks[run.r];
    cfg.start = cfg.start > 0 ? cfg.start : Math.ceil(quickField(cfg) / 2);
    if (!this._qBak) this._qBak = Save.quick.last;
    Save.quick.last = cfg; this.champRun = true; Save.clearOver();
    this.endSpecial(); this.setMode('quick'); this.trackOverride = null; this.raceDiscId = null; this.champRun = true;
    this.startRace(); this.race.state = 'menu'; this.beginRace();
  },
  m3Go() {
    const tab = this.qTab, meta = this.root.meta;
    if (tab === 'week') {
      const c = Week.make().list[clamp(this.wkSel | 0, 0, 2)]; this.persist(); this.hideQuick(); Save.clearOver();
      if (c.type === 'tt') { this.startTT(c.track, c.disc, c.cat + ':' + c.track, 0); return; }
      this.startSpecial('week', null, c.i); return;
    }
    if (tab === 'story') {
      const S = storyState(meta), i = clamp(this.stSel | 0, 0, Math.min(S.u, CHAPTERS.length - 1)), c = storyCfg(i);
      this.m3Pop(T('Chapitre {n}', { n: i + 1 }) + ' · ' + T(c.t), c.intro.map((x) => T(x)).concat([T('Objectif') + ' : ' + m3Goal(c.kind, c.need, c.rival)]), [['go', T('EN PISTE !')], ['back', T('Plus tard'), true]], (ch) => {
        if (ch !== 'go') return; this.persist(); this.hideQuick(); Save.clearOver(); this.startSpecial('story', null, i);
      });
      return;
    }
    const C = champState(meta);
    if (C.run && C.run.r >= C.run.tracks.length) { C.run = null; this.persist(); this.renderQuick(); return; }
    if (!C.run) {
      const q = quickCfg(); if (C.sel.length < 2) { this.toast(T('Choisis au moins deux circuits'), 1800); return; }
      if (!catFree(CAT[q.cat])) { this.toast(T('Catégorie verrouillée'), 1600); return; }
      C.run = { cfg: Save.sanQCfg(JSON.parse(JSON.stringify(q))), tracks: C.sel.slice(), r: 0, pts: {}, wins: {}, names: {}, res: [], sys: C.pts, stage: C.stage ? 1 : 0, ballast: {}, done: 0 };
    }
    this.persist(); this.hideQuick(); this.champRound();
  }
});

/* ---------- branchements ---------- */
{
  const G = Game;
  /* écran Course rapide : nos trois onglets, choix du nombre de joueurs, fantômes */
  const rq = G.renderQuick;
  G.renderQuick = function () {
    const tab = this.qTab;
    if (!M3_TABS.includes(tab)) {
      rq.call(this);
      if (tab === 'tt') { const q = quickCfg(), m = document.querySelector('#qkBody .qmain'); if (m) m.insertAdjacentHTML('beforeend', this.ghostBox(q.cat, q.track)); }
      return;
    }
    { const tt = $('qkTitle'); if (tt) tt.textContent = T(QUICK_TITLES[tab] || 'COURSE RAPIDE'); }
    $('qkTabs').innerHTML = QUICK_TABS.map(([id, n]) => '<div class="qtab' + (id === tab ? ' on' : '') + '" data-q="tab:' + id + '" role="tab" aria-selected="' + (id === tab) + '">' + T(n) + '</div>').join('');
    const x = tab === 'week' ? this.quickWeek() : tab === 'champ' ? this.quickChamp() : this.quickStory();
    $('qkBody').innerHTML = '<div class="qmain">' + x[0] + '</div><div class="qside">' + x[1] + '</div>';
  };
  const qa = G.quickAct;
  G.quickAct = function (a, el) {
    const i = a.indexOf(':'), k = i < 0 ? a : a.slice(0, i), v = i < 0 ? '' : a.slice(i + 1), q = quickCfg(), meta = this.root.meta;
    const redraw = () => { this.persist(); this.renderQuick(); };
    if (k === 'tab') this._chAsk = 0;
    if (k === 'wksel') { this.wkSel = clamp(+v | 0, 0, 2); this.renderQuick(); return; }
    if (k === 'stch') { const S = storyState(meta); if (+v <= S.u) this.stSel = +v; this.renderQuick(); return; }
    if (k === 'chpts') { champState(meta).pts = v; return redraw(); }
    if (k === 'chtrk') { const C = champState(meta); if (C.sel.length < CHAMP_MAX) C.sel.push(v); else this.toast(T('{n} manches au maximum', { n: CHAMP_MAX }), 1400); return redraw(); }          // volet D : doublons autorisés
    if (k === 'chdel') { const C = champState(meta); C.sel.splice(clamp(+v | 0, 0, Math.max(0, C.sel.length - 1)), 1); return redraw(); }
    if (k === 'chstage') { champState(meta).stage = +v ? 1 : 0; return redraw(); }
    if (k === 'chall') { const C = champState(meta); C.sel = DISC[CAT[q.cat].disc].tracks.slice(0, CHAMP_MAX); return redraw(); }
    if (k === 'chclr') { champState(meta).sel = []; return redraw(); }
    if (k === 'chquit') { if (!this._chAsk) { this._chAsk = 1; this.renderQuick(); return; } this._chAsk = 0; champState(meta).run = null; this.toast(T('Championnat abandonné'), 1400); return redraw(); }
    if (k === 'ghcopy') {
      const [c, t] = v.split(':'), r = GhostShare.mine(c, t); if (!r) { this.toast(T('Pas encore de record ici'), 1600); return; }
      r.name = '#' + this.root.meta.paint.num; const code = GhostShare.encode(r), ta = $('ghCode'); if (ta) { ta.value = code; ta.select && ta.select(); }
      const ok = () => this.toast(T('Code copié : envoie-le à un ami'), 2000), ko = () => this.toast(T('Code affiché : copie-le à la main'), 2200);
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(ok, ko); else ko(); } catch (e) { ko(); }
      return;
    }
    if (k === 'ghimp') {
      const ta = $('ghCode'), txt = ta ? ta.value : '', r = Defi.decode(Defi.find(txt)) || GhostShare.decode(txt); if (!r) { this.toast(T('Code de fantôme invalide'), 1800); return; }
      const dropped = GhostShare.add(r); q.ghost = 2; this.toast(T('Fantôme importé (non vérifié) : {n} · {t}', { n: r.name || T('Anonyme'), t: fmtTime(r.t) }) + (dropped ? ' ' + T('Le plus ancien ({n}) a été écarté : 6 fantômes au plus.', { n: dropped }) : ''), 3200); return redraw();
    }
    if (k === 'ghdel') {
      const g = GhostShare.list()[+v]; if (!g) return;
      if (this._ghAsk !== v || performance.now() - (this._ghAskT || 0) > 5000) { this._ghAsk = v; this._ghAskT = performance.now(); this.toast(T('Retirer le fantôme de {n} ? Touche encore × pour confirmer.', { n: g.name || T('Anonyme') }), 3600); return; }
      this._ghAsk = null; GhostShare.list().splice(+v, 1); this.toast(T('Fantôme retiré'), 1400); return redraw();
    }
    if (k === 'ghuse') {
      const g = GhostShare.list()[+v]; if (!g) return;
      if (!catFree(CAT[g.cat])) { this.toast(T('Catégorie verrouillée'), 1600); return; }
      GhostShare.add(g); q.cat = g.cat; delete q.era; q.track = g.track; q.ghost = 2; this.qTab = 'tt'; return redraw();
    }
    return qa.call(this, a, el);
  };
  const qg = G.quickGo;
  G.quickGo = function () { if (M3_TABS.includes(this.qTab)) { this.m3Go(); return; } this.m3Restore(); return qg.call(this); };
  const sq = G.showQuick;
  G.showQuick = function (tab) { this.m3Restore(); this._chAsk = 0; return sq.call(this, tab); };
  const sm = G.setMode;
  G.setMode = function (m) { if (m !== 'quick') this.m3Restore(); return sm.call(this, m); };
  /* pas de rattrapage en championnat : à armes égales d'une manche à l'autre */
  const cu = CatchUp.update; CatchUp.update = function (Gm, dt) { if (Gm.champRun) { this.b = 0; return; } return cu.call(this, Gm, dt); };

  /* départ des épreuves de la semaine et des chapitres */
  const ss = G.startSpecial;
  G.startSpecial = function (mode, trackId, extra) {
    if (mode !== 'week' && mode !== 'story') return ss.call(this, mode, trackId, extra);
    const d = mode === 'story' ? storyCfg(clamp(extra | 0, 0, CHAPTERS.length - 1)) : Week.make().list[clamp(extra | 0, 1, 2)];
    this.endSpecial(); this.cupDisc = null;
    this.special = { id: mode, track: d.track, disc: d.disc, cfg: d, idx: extra | 0, sky: d.sky || 'day', w: mode === 'week' ? Week.id() : 0 };
    this.setMode('quick'); this.trackOverride = d.track; this.raceDiscId = d.disc; this.dailyWeather = d.weather || 0; this.hideTitle();
    this.startRace(); const R = this.race; R.state = 'grid'; R.t = 0;
  };
  const rs = G.raceSky;
  G.raceSky = function () { const sp = this.special; if (sp && (sp.id === 'week' || sp.id === 'story')) return sp.sky || 'day'; return rs.call(this); };
  const su = Modes.setup;
  Modes.setup = function (Gm, sp) {
    if (sp.id !== 'week' && sp.id !== 'story') return su.call(this, Gm, sp);
    const d = sp.cfg, R = Gm.race, p = Gm.player;
    R.laps = d.laps || R.laps;
    const rv = d.rival ? Gm.cars.find((c) => c.id === 1 && !c.absent && c !== p) || Gm.cars.find((c) => c !== p && !c.absent) : null;
    if (rv) {            // le rival part juste devant, dans la même file (sur la première ligne : à côté)
      Gm.updateRanking(); const act = Gm.order.filter((c) => !c.absent && c !== p && c !== rv), N = act.length + 2;
      const g = clamp((d.grid || 10) - 1, 0, N - 1), rg = g >= 2 ? g - 2 : g === 0 ? 1 : 0, ord = [];
      for (let k = 0; k < N; k++) ord.push(k === g ? p : k === rg ? rv : act.shift());
      Rules.regrid(Gm, ord);
      rv.name = d.rival; rv.tag = d.rival.split(' ').pop().slice(0, 3).toUpperCase(); if (rv.ai) { rv.ai.skill = Math.max(rv.ai.skill || 0, 0.8 + 0.02 * (d.i || 0)); rv.ai.aggr = Math.max(rv.ai.aggr || 0, 0.6); } sp.rv = rv.id;
    } else Modes.placeAt(Gm, p, d.grid || 10);
    if (d.dmg) { p.dz.f = d.dmg * 0.5; p.dz.r = d.dmg * 0.5; p.dmg = d.dmg; Pieces.preset(p, d.dmg); }
  };
  /* résultat : médailles de la semaine, progression de l'histoire, trophées */
  const st = G.settleSpecial;
  G.settleSpecial = function () {
    const sp = this.special, p = this.player, meta = this.root.meta, out = p.out, rank = out ? 0 : (p.finishPos || p.rank);
    if (sp && (sp.id === 'week' || sp.id === 'story')) {
      const d = sp.cfg, rv = sp.rv != null ? this.cars[sp.rv] : null;
      const res = { out, rank, gain: (this.startRank || 0) - (rank || 99), passes: this.passes, beat: !out && !!rv && (rv.out || !rv.finished || rank < (rv.finishPos || rv.rank)) };
      const m = m3Medal(d.kind, d.need, res); let first = false, extra = null;
      if (sp.id === 'week') {
        const W = Week.state(meta);
        if (W.w === sp.w) { W.n++; if (m > W.m[d.i]) { if (m === 3) W.g = (W.g || 0) + 1; W.m[d.i] = m; first = true; }
          if (m > 0 && m >= W.m[d.i] && (!W.proof[d.i] || W.proof[d.i].m < m)) W.proof[d.i] = Week.proofOf(d, res, m);          /* C46 v7 */
          if (m >= W.m[d.i] && m > 0) MedalCfg.note(meta, 'week:' + d.i, m); }
        extra = { week: { i: d.i, name: d.name, m: W.m.slice() } };
      } else {
        const S = storyState(meta), i = d.i; if (m > (S.m[i] || 0)) { S.m[i] = m; first = true; } if (m >= (S.m[i] || 0) && m > 0) MedalCfg.note(meta, 'story:' + i, m);
        const opened = m >= 1 && S.u <= i; if (opened) S.u = Math.min(CHAPTERS.length, i + 1);
        extra = { story: { i, pass: m >= 1, opened, last: i === CHAPTERS.length - 1 } };
      }
      this.persist();
      this.report = { special: Object.assign({ id: sp.id, medal: m, best: p.bestLap, first, rank, out, res: null }, extra), rank, out, retired: p.retired, payPos: 0, passes: this.passes, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: this.raceSpent, money: this.profile.money };
      for (const id of ['week_gold', 'story_end', 'story_gold']) { const a = ACH.find((x) => x.id === id); if (a && a.ok(meta)) this.m3Award(id); }
      return;
    }
    st.call(this);
    if (sp && sp.id === 'ta' && sp.week != null && this.report && this.report.special) {          // chrono de la semaine
      const W = Week.state(meta), best = isFinite(p.bestLap) ? p.bestLap : 0, c = Week.make(W.w).list[0];
      if (best && c.track === sp.track) { W.n++; if (!W.tt || best < W.tt) W.tt = Math.round(best * 100) / 100; const m = ttMedal(W.tt, c.track, c.cat); if (m > W.m[0]) { if (m === 3) W.g = (W.g || 0) + 1; W.m[0] = m; }
        if (W.tt) W.proof[0] = { m, kind: 'tt', tt: W.tt, cat: c.cat, track: c.track }; }          /* C46 v7 */
      this.report.special.week = { i: 0, name: c.name, m: W.m.slice() }; this.report.special.medal = W.m[0]; this.persist();
      if (ACH.find((x) => x.id === 'week_gold').ok(meta)) this.m3Award('week_gold');
    }
    if (sp && sp.id === 'duo' && sp.pl === 4) this.m3Award('split4');
  };
  /* championnat : points de la manche */
  const sqk = G.settleQuick;
  G.settleQuick = function () {
    sqk.call(this);
    const C = champState(this.root.meta), run = C.run; if (!this.champRun || !run || run.r >= run.tracks.length || !this.report) return;
    const fin = this.order.filter((c) => !c.out && !c.absent);
    const flC = typeof Weekend !== 'undefined' && Weekend.flPoint(run.cfg && run.cfg.cat) ? fin.filter((c) => isFinite(c.bestLap) && c.bestLap > 0).sort((a, b) => a.bestLap - b.bestLap)[0] : null;
    const flId = flC && champPts(run.sys, fin.indexOf(flC) + 1, false) > 0 ? flC.id : -1;          // point du meilleur tour
    for (const c of this.order) { if (c.absent) continue; const k = fin.indexOf(c) + 1; run.pts[c.id] = (run.pts[c.id] || 0) + champPts(run.sys, k, !!c.out) + (c.id === flId ? 1 : 0) + (run.stage && this.race.stagePts ? this.race.stagePts[c.id] || 0 : 0); if (k === 1) run.wins[c.id] = (run.wins[c.id] || 0) + 1; if (c.id > 0) run.names[c.id] = c.name; }          // points de manche optionnels
    if (this.curDisc && this.curDisc.id === 'tour') { run.ballast = {}; fin.slice(0, 3).forEach((c, i) => { run.ballast[c.id] = [30, 20, 10][i]; }); }          // lest de succès à la manche suivante (15o-rules2.js)
    run.res[run.r] = { k: this.player.out ? 0 : fin.indexOf(this.player) + 1 }; run.r++;
    const tab = champTable(run), me = tab.findIndex((x) => x.id === 0) + 1, done = run.r >= run.tracks.length;
    if (done) { run.done = 1; C.best = C.best ? Math.min(C.best, me) : me; if (me === 1) { C.titles = (C.titles || 0) + 1; if (run.tracks.length >= 4) this.m3Award('champ_win'); } }
    this.report.champ = { round: run.r, n: run.tracks.length, me, done, table: tab.slice(0, 8).map((x) => ({ name: x.name, p: x.p, me: x.id === 0 })) };
    this.persist();
  };
  /* fantôme reçu battu : dans Game.onPlayerLap (R7) */
  /* résultats : lignes en plus (championnat, semaine, histoire) */
  G.resModes = function () {          // R9 : appelé par Game.drawResults
    const r = this.report, rg = $('resGains'); if (!r || !rg) return;
    let h = '';
    if (r.champ) {
      const c = r.champ; $('againTxt').textContent = c.done ? T('CLASSEMENT FINAL') : T('MANCHE SUIVANTE'); $('btnGarage').textContent = T('CHAMPIONNAT');
      h = '<h3>' + T('CHAMPIONNAT · MANCHE {a}/{b}', { a: c.round, b: c.n }) + '</h3>' + c.table.map((x, i) => '<div class="g' + (x.me ? ' me' : '') + '"><span>' + (i + 1) + '. ' + escH(x.name) + '</span><em>' + x.p + '</em></div>').join('') +
        (c.me > 8 ? '<div class="g me"><span>' + c.me + '. ' + T('Toi') + '</span><em></em></div>' : '') + (c.done ? '<div class="note"><b>' + (c.me === 1 ? T('Champion !') : T('Championnat terminé : tu finis {r}', { r: ord(c.me) })) + '</b></div>' : '');
    } else if (r.special && r.special.week) {
      const w = r.special.week; $('btnGarage').textContent = T('DÉFIS');
      h = '<div class="g"><span>' + T('Défi {i}/3 · {n}', { i: w.i + 1, n: T(w.name || '') }) + '</span><em>' + this.m3Dots(w.m[w.i]) + '</em></div>' + (r.special.first && r.special.medal ? '<div class="note">' + T('Nouvelle médaille cette semaine !') + '</div>' : '');
    } else if (r.special && r.special.story) {
      const s = r.special.story; $('btnGarage').textContent = T('HISTOIRE');
      h = '<div class="g"><span>' + T('Chapitre {n} · {t}', { n: s.i + 1, t: T(CHAPTERS[s.i].t) }) + '</span><em>' + (s.pass ? '✓' : '') + '</em></div><div class="note">' +
        (!s.pass ? T('Pas de médaille : retente ta chance.') : s.last ? T('Dernier chapitre terminé. Bravo !') : s.opened ? T('Chapitre suivant débloqué !') : T('Chapitre réussi.')) + '</div>';
    }
    let box = rg.querySelector('.m3x');
    if (!h) { if (box) box.remove(); return; }
    if (!box || box._h !== h) { if (box) box.remove(); rg.insertAdjacentHTML('beforeend', '<div class="m3x"></div>'); box = rg.querySelector('.m3x'); box.innerHTML = h; box._h = h; }
  };
  /* boutons des résultats : rejouer / retour au bon onglet */
  G.againModes = function () {          // R9 : appelé par Game.onAgain
    const s = this.special; if (!s && this.qmAgain()) return true;
    if (!s && this.champRun && this.mode === 'quick') { const C = champState(this.root.meta); if (C.run && C.run.r < C.run.tracks.length) { this.champRound(); return true; } this.showQuick('champ'); return true; }
    if (s && s.id === 'ta' && s.gk) { this.startTT(s.track, s.disc, s.gk, s.week); return true; }
    if (s && (s.id === 'week' || s.id === 'story')) { this.startSpecial(s.id, null, s.idx); return true; }
    return false;
  };
  /* R9 : appelé par Game.resultsBack */
  G.backModes = function () {
    const sp = this.special; if (!sp && this.qmBack()) return true;
    if (!sp && this.champRun && this.mode === 'quick') { $('results').classList.remove('on'); this.showQuick('champ'); return true; }
    if (sp && (sp.id === 'week' || (sp.id === 'ta' && sp.week != null))) { $('results').classList.remove('on'); this.showQuick('week'); return true; }
    if (sp && sp.id === 'story') {
      const s = this.report && this.report.special && this.report.special.story; $('results').classList.remove('on');
      if (s && s.pass) { if (s.opened && !s.last) this.stSel = s.i + 1; this.showQuick('story'); const c = CHAPTERS[s.i]; this.m3Pop(T('Chapitre {n}', { n: s.i + 1 }) + ' · ' + T(c.t), [T(c.out)], [['ok', T('CONTINUER')]], () => this.renderQuick()); return true; }
      this.showQuick('story'); return true;
    }
    return false;
  };
}

Object.assign(I18N.en, { 'Fantôme importé (non vérifié) : {n} · {t}': 'Ghost imported (unverified): {n} · {t}', 'Le plus ancien ({n}) a été écarté : 6 fantômes au plus.': 'The oldest ({n}) was dropped: 6 ghosts at most.' });

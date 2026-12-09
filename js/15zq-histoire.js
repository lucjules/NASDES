'use strict';
/* =====================================================================
   15zq. HISTOIRE (plan 2027, lot 6) : MOTEUR, ÉCRANS ET BRANCHEMENTS. Les données sont dans 15zp-histoire-acte1.js.
   - Sauvegarde : jusqu'à 3 histoires dans box.stories (histSan, appelé par sanBox de 12-save.js) ; meta.sflags pour
     les trophées d'histoire.
   - Une saison d'histoire est une **carrière normale** de la liste (QG, calendrier, résultats, argent, garage : tout
     est le code des carrières), marquée par `storySlot` (l'histoire) et `storyKey` (s1, s2, ice, s3). Elle n'apparaît
     pas dans « Saison personnalisée » (15zl-accueil.js). À la fin de la saison, elle est résumée dans l'histoire et
     supprimée : une histoire n'occupe qu'une place dans la liste des carrières.
   - Moteur (Hist) : objectifs, scènes dues, effets des choix, résultats de course, bilan de saison, saison suivante ;
     il ne touche pas à l'écran (sauf les trophées, qui passent par Game.m3Award).
   - Écrans (Game.hist…) : hub Histoire (emplacements), création, lecteur de scènes avec portraits dessinés, radio en
     course, carte d'histoire du QG, prologue (deux courses spéciales « hist » aux Tilleuls), gala et « À suivre ».
   Aucune mesure physique nouvelle : les courses sont celles du jeu.
   ===================================================================== */
const HIST_MAX = 3, HIST_TEO = 1, HIST_ORDER = ['pro', 's1', 's2', 'ice', 's3', 'gala', 'wait', 'fork'];          // les voies (15zt…) ajoutent leurs étapes
const HIST_PRO = [
  { kind: 'tuto', track: 'kart2', laps: 3, field: 1, sky: 'dawn', skill: 20 },
  { kind: 'mini', track: 'kart2', laps: 5, field: 7, sky: 'day', skill: 25 }
];
/* rel : Téo (respect −3..3, rivalité 0..6), Odile, Sam ; lot 8 : Marcel, Vic, Nils et l'équipe (−3..3) ; lot 9 : Inès (−3..3).
   path : '' (acte 1), 'O' (ovale), 'V' (vitesse). team : l'écurie choisie parmi les offres (HIST_TEAMS). */
let HIST_PATH_ACH = null;          // trophée posé au choix d'une voie (15zt : { O: 'h_oval' })
const HIST_RADIO_PATH = {};          // radio des manches d'une voie : { go: [...], lastLap: [...] } par voie (15zt, 15zv)
const HIST_REL = { teo: [-3, 3], riv: [0, 6], odile: [-3, 3], sam: [-3, 3], marcel: [-3, 3], vic: [-3, 3], nils: [-3, 3], team: [-3, 3], ines: [-3, 3] };
/* fin d'une voie (lot 9) : HIST_FINAL[voie] (15zt, 15zv) donne l'étape de la course finale (fin) et celle de l'attente de
   l'épilogue (end) ; renvoie 'fin', 'end' ou '' pour une étape */
const histFinKind = (stage) => { if (typeof HIST_FINAL === 'undefined') return ''; for (const p in HIST_FINAL) { if (HIST_FINAL[p].fin === stage) return 'fin'; if (HIST_FINAL[p].end === stage) return 'end'; } return ''; };
/* lot 10 : les relations suivent HIST_REL (les voies y ajoutent leurs personnages) ; tend : la « tendance » de l'embranchement
   (plan §6.5 : o vers l'ovale, v vers la vitesse) ; ses : les chiffres des deux séances d'essai (15zy) ; fork : l'histoire telle
   qu'elle était juste avant la question du gala (point de reprise, plan §6.7) */
const HIST_SES = { vg: [0, 999], vs: [0, 9999], vb: [0, 99999], vn: [0, 20], og: [-30, 30], ol: [0, 30], of: [0, 30], os: [0, 30] };
const histDefaults = () => ({ id: '', name: '', num: 24, diff: 1, created: 0, played: 0, stage: 'pro', pro: 0, att: 0, cid: '', rep: 10, rel: Object.fromEntries(Object.keys(HIST_REL).map((k) => [k, 0])), lic: 0, pact: -1, ice: -1,
  flags: {}, seen: {}, cur: { n: 0, teo: 0, w: 0, pod: 0 }, hist: [], wins: 0, path: '', team: '', tend: { o: 0, v: 0 }, ses: {}, fork: null });

/* ---------- sauvegarde : tout est borné et typé (appelé par sanBox) ---------- */
function histSan(arr) {
  const out = [], ids = {}; if (!Array.isArray(arr)) return out;
  const int = (x, a, b, d) => (typeof x === 'number' && isFinite(x) ? Math.round(clamp(x, a, b)) : d);
  const txt = (x, n, d) => (typeof x === 'string' ? x.slice(0, n).replace(/[<>"`]/g, '').trim() || d : d);
  for (const d of arr.slice(0, HIST_MAX)) {
    if (!d || typeof d !== 'object') continue;
    const o = histDefaults();
    o.id = typeof d.id === 'string' && /^h[a-z0-9]{4,24}$/.test(d.id) && !ids[d.id] ? d.id : 'h' + (Date.now() + out.length).toString(36) + 'x'; ids[o.id] = 1;
    o.name = txt(d.name, 16, 'Pilote'); o.num = int(d.num, 0, 99, 24); o.diff = int(d.diff, 0, 2, 1);
    o.created = int(d.created, 0, 1e14, 0); o.played = int(d.played, 0, 1e14, 0);
    o.stage = HIST_ORDER.includes(d.stage) ? d.stage : 'pro'; o.pro = int(d.pro, 0, 2, 0); o.att = int(d.att, 0, 1, 0);
    o.cid = typeof d.cid === 'string' && /^[a-z0-9]{4,24}$/.test(d.cid) ? d.cid : '';
    o.rep = int(d.rep, 0, 100, 10); o.lic = int(d.lic, 0, 3, 0); o.pact = int(d.pact, -1, 2, -1); o.ice = int(d.ice, -1, 1, -1); o.wins = int(d.wins, 0, 999, 0);
    if (d.rel && typeof d.rel === 'object') for (const k in HIST_REL) o.rel[k] = int(d.rel[k], HIST_REL[k][0], HIST_REL[k][1], 0);
    if (d.flags && typeof d.flags === 'object') for (const k of Object.keys(d.flags).slice(0, 200)) if (/^[a-z0-9_]{1,16}$/.test(k) && d.flags[k]) o.flags[k] = 1;          // lot 8 : 200 (avant 60 : l'acte 1 en pose déjà une soixantaine)
    if (d.seen && typeof d.seen === 'object') for (const k of Object.keys(d.seen).slice(0, 400)) if (/^[a-z0-9_:]{1,28}$/.test(k) && d.seen[k]) o.seen[k] = 1;
    if (d.cur && typeof d.cur === 'object') for (const k in o.cur) o.cur[k] = int(d.cur[k], 0, 99, 0);
    o.path = d.path === 'O' || d.path === 'V' || d.path === 'E' ? d.path : '';          // lot 11 : la voie Endurance
    o.team = typeof d.team === 'string' && typeof HIST_TEAMS !== 'undefined' && HIST_TEAMS[d.team] ? d.team : '';
    if (d.tend && typeof d.tend === 'object') o.tend = { o: int(d.tend.o, 0, 99, 0), v: int(d.tend.v, 0, 99, 0) };
    if (d.ses && typeof d.ses === 'object') for (const k in HIST_SES) if (typeof d.ses[k] === 'number') o.ses[k] = int(d.ses[k], HIST_SES[k][0], HIST_SES[k][1], 0);
    if (d.fork && typeof d.fork === 'object' && !d.fork.fork) { const f = histSan([Object.assign({}, d.fork, { id: o.id })])[0]; if (f && f.stage === 'fork' && !f.path && !f.cid) o.fork = f; }          // lot 10 : point de reprise de l'embranchement
    if (Array.isArray(d.hist)) o.hist = d.hist.slice(-30).filter((h) => h && typeof h === 'object' && HIST_SEASONS[h.k]).map((h) => ({ k: h.k, att: int(h.att, 0, 1, 0), rank: int(h.rank, 0, 40, 0), pts: int(h.pts, 0, 9999, 0), w: int(h.w, 0, 40, 0), pod: int(h.pod, 0, 40, 0), teo: int(h.teo, 0, 40, 0), ok: h.ok ? 1 : 0, title: h.title ? 1 : 0 }));
    out.push(o);
  }
  return out;
}

/* ---------- moteur ---------- */
const Hist = (() => {
  const TEO_SK = { s1: 0.86, s2: 0.88, ice: 0.82, s3: 0.9 };
  const REL = HIST_REL;
  /* le rival d'une saison : Téo (acte 1) ou celui que la saison nomme (S.rival : clé de HIST_WHO, niveau, relation) */
  const rivalOf = (S) => (S && S.rival ? S.rival : { w: 'teo', rk: 'teo' });
  const rivalName = (S) => { const R = rivalOf(S), w = HIST_WHO[R.w]; return w ? w.n : 'Téo Brandt'; };
  const list = () => Save.stories;
  const get = (id) => list().find((s) => s.id === id) || null;
  const ofCareer = (c) => (c && c.storySlot && HIST_SEASONS[c.storyKey] ? get(c.storySlot) : null);
  const season = (c) => (c && c.storySlot && HIST_SEASONS[c.storyKey]) || null;
  const careerOf = (st) => (st && st.cid ? Save.careers().find((c) => c.id === st.cid) || null : null);
  const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 1) % 2147483000) + 1; };
  let auto = null;          // pilote simulé : un tirage (rng) choisit les réponses ; null = joueur

  function create(o) {
    if (list().length >= HIST_MAX) return null;
    const st = histDefaults(); st.id = 'h' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    st.name = String(o && o.name || '').slice(0, 16).replace(/[<>"`]/g, '').trim() || 'Pilote'; st.num = clamp((o && o.num) | 0, 0, 99); st.diff = clamp(o && o.diff != null ? o.diff | 0 : 1, 0, 2);
    st.created = st.played = Date.now(); list().unshift(st); return st;
  }
  function remove(id) {
    const L = list(), i = L.findIndex((s) => s.id === id); if (i < 0) return false;
    const st = L[i]; if (st.cid) Save.deleteCareer(st.cid);
    for (const c of Save.careers()) if (c.storySlot === id) Save.deleteCareer(c.id);          // aucune saison orpheline
    L.splice(i, 1); Save.writeBox(); return true;
  }

  /* ----- objectifs ----- */
  function goals(st, key) {
    const S = HIST_SEASONS[key || st.stage]; if (!S || !S.goals) return null;
    let g = S.goals[st.att > 0 ? Math.max(0, st.diff - 1) : st.diff];
    if (st.att > 0 && st.diff === 0) g = g.map((alt) => alt.map(([k, n]) => [k, k === 'rank' ? Math.min(S.field, n + 2) : Math.max(1, n - 1)]));          // rebond en Découverte : encore un cran plus doux
    return g;
  }
  function condTxt(c, S) {
    const [k, n] = c;
    if (k === 'rank') return n === 1 ? T(HIST_GOALTXT.rank[1]) : T(HIST_GOALTXT.rank[0], { n });
    const X = k === 'wins' ? HIST_RACES : HIST_TIMES, x = T(X[Math.min(n, X.length - 1)]);
    if (k === 'teo' && rivalOf(S).w !== 'teo' && HIST_GOALTXT.riv) return T(HIST_GOALTXT.riv[0], { r: rivalName(S), x });          // lot 8 : battre le rival de la saison
    return T(HIST_GOALTXT[k][0], { x });
  }
  const goalsText = (g, S) => (g ? g.map((alt) => alt.map((c) => condTxt(c, S)).join(T(HIST_GOALTXT.and))).join(T(HIST_GOALTXT.or)) : '');
  const condOk = ([k, n], r) => (k === 'rank' ? r.rank > 0 && r.rank <= n : k === 'teo' ? r.teo >= n : k === 'wins' ? r.w >= n : k === 'pods' ? r.pod >= n : false);
  const condVal = ([k, n], r) => (k === 'rank' ? (r.rank ? ord(r.rank) : '—') + ' / ' + ord(n) : (k === 'teo' ? r.teo : k === 'wins' ? r.w : r.pod) + ' / ' + n);
  function check(g, r, S) { if (!g) return { ok: true, alts: [] }; const alts = g.map((alt) => alt.map((c) => ({ c, ok: condOk(c, r), t: condTxt(c, S), v: condVal(c, r) }))); return { ok: alts.some((a) => a.every((x) => x.ok)), alts }; }
  const live = (st, cr) => ({ rank: cr && cr.round > 0 ? Career.rankOf(cr, 0) : 0, teo: st.cur.teo, w: st.cur.w, pod: st.cur.pod });

  /* ----- scènes ----- */
  const seenKey = (st, s) => (s.again ? s.id + ':' + st.stage + ':' + st.att : s.id);
  const scene = (id) => HIST_SCENES.find((s) => s.id === id) || null;
  const stageOk = (s, st) => s.k === st.stage || (s.k === '*' && /^s[123]$/.test(st.stage)) || (s.k.length === 2 && s.k[0] === '*' && !!HIST_SEASONS[st.stage] && HIST_SEASONS[st.stage].path === s.k[1].toUpperCase());          // '*' : saisons de karting ; '*o', '*v' : saisons de la voie Ovale, Vitesse
  const due = (st, on, r) => HIST_SCENES.filter((s) => stageOk(s, st) && s.on === on && (s.r == null || s.r === r) && !st.seen[seenKey(st, s)] && (!s.if || s.if(st)));
  function params(st) {
    const g = goals(st), last = st.hist[st.hist.length - 1], S = HIST_SEASONS[st.stage], tm = typeof HIST_TEAMS !== 'undefined' && HIST_TEAMS[st.team];
    return { name: st.name, goals: goalsText(g, S), riv: rivalName(S), team: tm ? T(tm.n) : '', rank: last && last.rank ? ord(last.rank) : '—', wins: st.wins, tw: st.wins === 0 ? T('aucune victoire') : st.wins === 1 ? T('une victoire') : T('{n} victoires', { n: st.wins }) };
  }
  function award(id) {
    const m = Game.root && Game.root.meta; if (!m) return; m.sflags = m.sflags || {}; if (m.sflags[id]) return;
    m.sflags[id] = 1; if (Game.m3Award) Game.m3Award(id);
  }
  function setCar(cr, id) {
    if (!CARMODEL[id]) return; cr.car = id; cr.owned = cr.owned || ['std']; if (!cr.owned.includes(id)) cr.owned.push(id);
    if (!cr.cars[id]) cr.cars[id] = { up: { engine: 0, tires: 0, body: 0, crew: 0 }, br: { engine: 0, tires: 0, body: 0, crew: 0 } };
    cr.up = cr.cars[id].up; cr.br = cr.cars[id].br;
  }
  function mail(cr, k) { const M = HIST_MAIL[k]; if (cr && M && typeof Career2 !== 'undefined') Career2.mail(cr, M[0], M[1], M[2]); }
  function applyFx(st, fx) {
    if (!fx) return;
    for (const k in fx) {
      const v = fx[k];
      if (REL[k]) st.rel[k] = clamp((st.rel[k] || 0) + v, REL[k][0], REL[k][1]);
      else if (k === 'path') { st.path = v; if (HIST_PATH_ACH && HIST_PATH_ACH[v]) award(HIST_PATH_ACH[v]); }
      else if (k === 'join') { if (typeof HIST_TEAMS !== 'undefined' && HIST_TEAMS[v]) { if (st.team && v !== st.team) st.rel.team = 0; st.team = v; } }          // nouvelle écurie : la relation avec l'équipe repart de zéro
      else if (k === 'money') { const cr = careerOf(st); if (cr) cr.money += Math.round(v * HIST_DIFF[st.diff].pay / 10) * 10; }
      else if (k === 'award') award(v);
      else if (k === 'rep') st.rep = clamp(st.rep + v, 0, 100);
      else if (k === 'flag') for (const f of [].concat(v)) st.flags[f] = 1;
      else if (k === 'lic') { if (v > st.lic) { st.lic = v; award(['', 'h_licC', 'h_licB', 'h_licA'][v]); } }
      else if (k === 'tip') st.flags['tip_' + v] = 1;
      else if (k === 'form') st.flags['form_' + st.stage] = 1;
      else if (k === 'spon') st.flags['sp_' + v] = 1;
      else if (k === 'pact') st.pact = v;
      else if (k === 'ice') st.ice = v;
      else if (k === 'car') { st.flags['car_' + v] = 1; const cr = careerOf(st); if (cr) setCar(cr, v); }
      else if (k === 'mail') { const cr = careerOf(st); mail(cr, 'marcel'); mail(cr, 'ines'); }
      else if (k === 'to' || k === 'tv') { const t = st.tend || (st.tend = { o: 0, v: 0 }), q = k === 'to' ? 'o' : 'v'; t[q] = clamp((t[q] || 0) + v, 0, 99); }          // lot 10 : signaux de la tendance (plan §6.5)
    }
  }
  /* une scène jouée : ses effets (cartes affichées et choix faits) s'appliquent d'un bloc à la fin, puis elle est notée vue */
  function commit(st, s, fxs) { for (const fx of fxs) applyFx(st, fx); if (s && s.id) st.seen[seenKey(st, s)] = 1; st.played = Date.now(); }
  /* pilote simulé : joue une scène sans écran (réponses tirées au sort) */
  function autoPlay(st, s, rng) {
    const fxs = [], walk = (cards) => { for (const c of cards) { if (c.if && !c.if(st)) continue; if (c.fx) fxs.push(c.fx); if (c.ask) { const a = c.ask[Math.floor(rng() * c.ask.length)]; if (a.fx) fxs.push(a.fx); if (a.then) walk(a.then); } } };
    walk(s.cards); commit(st, s, fxs);
  }

  /* ----- saisons ----- */
  function venue(key, id) {
    const V = HIST_VEN[id], S = HIST_SEASONS[key], sec = S.sec * (V.fin ? 1.3 : 1);
    return { id: 'h_' + id, hv: id, name: T(V.name), track: V.track, laps: V.laps || Math.max(3, Math.round(sec / lapRef(V.track, S.cat || 'kart'))), sky: V.sky, weather: V.weather, grip: V.grip || 1, wear: V.wear || 1, mist: 1, pay: V.fin ? 1.3 : 1, pts: V.fin ? 1.5 : 1, note: V.note, tone: V.tone || '', endu: V.endu || null };
  }
  function makeCareer(st, key) {
    const S = HIST_SEASONS[key], D = HIST_DIFF[st.diff], sk = clamp(S.skill + D.skill - (st.att ? 5 : 0), 5, 95), R = rivalOf(S);
    const rules = { rules: 'custom', qualy: S.qualy, stages: S.stages || 0, pitmode: 1, pitgame: 0, yellow: 1, pen: 1, fail: 0, dmg: 1 };
    const tm = typeof HIST_TEAMS !== 'undefined' && S.path ? HIST_TEAMS[st.team] : null;          // voies : l'écurie choisie aux offres (voiture, budget)
    const c = Career.start(1, hashStr(st.id + ':' + key + ':' + st.att), { cat: S.cat || 'kart', skill: sk, seasonLen: 1, raceLen: 1, rules, phys: D.phys });
    c.storySlot = st.id; c.storyKey = key; c.ez = 0; c.contract = null; c.money = Math.round(S.money * (tm ? tm.money || 1 : 1) * D.pay / 50) * 50;
    if (S.div) { c.div = S.div; c.sid = 1; }
    if (st.diff === 0) c.aids.assist = 2; else if (st.diff === 2) { c.aids.assist = 0; c.aids.hint = 0; }
    c.rival = HIST_TEO; const dr = c.drivers[HIST_TEO]; if (dr) Object.assign(dr, R.w === 'teo' ? { name: 'Téo Brandt', skill: R.sk || TEO_SK[key] || 0.86, pot: 0.95, trait: 'fra', aggr: R.aggr != null ? R.aggr : 0.5 } : { name: rivalName(S), skill: R.sk || 0.88, pot: 0.95, trait: R.trait || 'agg', aggr: R.aggr != null ? R.aggr : 0.55 });
    c.driver = Object.assign({}, c.driver || {}, { name: st.name, num: st.num });
    if (key === 's3') { if (st.flags.car_sprint) setCar(c, 'sprint'); else if (st.flags.car_muscle) setCar(c, 'muscle'); }
    if (tm && tm.car && tm.car !== 'std') setCar(c, tm.car);
    if (S.achIn) award(S.achIn);          // trophée à l'entrée d'une étape (15zt : « Marche franchie »)
    mail(c, key);
    return c;
  }
  /* bonus des choix de la saison (conseil d'Odile ou de Sam, entraînement) : petits et visibles dans la carte du QG */
  function bonus(st, key) {
    const b = { grip: key === 's1' && st.flags.tip_odile ? 0.005 : 0, accel: (key === 's1' && st.flags.tip_sam ? 0.01 : 0) + (st.flags['form_' + key] ? 0.005 : 0), tags: [] };
    const S = HIST_SEASONS[key];
    for (const x of (S && S.bonus) || []) if (st.flags[x.f]) { b.grip += x.grip || 0; b.accel += x.accel || 0; if (x.tag) b.tags.push(x.tag); }          // lot 8 : conseils et choix propres à une saison (S.bonus)
    return b;
  }
  /* après une manche de la saison d'histoire : compteurs, réputation, trophées, sponsor */
  function afterRace(cr, cs, v) {
    const st = ofCareer(cr); if (!st || !cs) return null;
    const out = !cs.rank, rank = cs.rank, C = st.cur, key = cr.storyKey, S = HIST_SEASONS[key], L = S && S.lv != null ? S.lv : { s1: 0, s2: 1, ice: 0, s3: 2 }[key] || 0, x = { dr: 0, spon: 0 };
    C.n++; if (!out && rank === 1) { C.w++; st.wins++; } if (!out && rank <= 3) C.pod++; if (cs.beat) C.teo++;
    let dr = 0; if (!out && rank === 1) dr = 3 + L; else if (!out && rank <= 3) dr = 1 + (L > 0 ? 1 : 0); else if (out) dr = -1;
    if (key === 'ice') dr = Math.round(dr / 2);
    st.rep = clamp(st.rep + dr, 0, 100); x.dr = dr;
    if (!out && rank === 1 && v && v.sky === 'night') award('h_night');
    if (!out && rank === 1 && key === 'ice') award('h_ice');
    if (st.flags.sp_pain && /^s[23]$/.test(key) && !out) { x.spon = Math.round(200 * HIST_DIFF[st.diff].pay / 10) * 10; cr.money += x.spon; }
    for (const sp of (S && S.spon) || []) if (st.flags[sp.f] && !out) { const v = Math.round(sp.pay * HIST_DIFF[st.diff].pay / 10) * 10; x.spon += v; x.sponN = sp.n; cr.money += v; }          // lot 8 : sponsors des voies
    st.played = Date.now();
    return x;
  }
  /* bilan d'une saison terminée (cr.summary posé par Career.endSeason) : rien n'est appliqué ici */
  function endOf(st, cr) {
    const key = cr.storyKey, S = HIST_SEASONS[key], sm = cr.summary || { rank: 0, pts: 0 };
    const r = { rank: sm.rank, teo: st.cur.teo, w: st.cur.w, pod: st.cur.pod }, g = goals(st, key), chk = check(g, r, S), title = sm.rank === 1;
    const outcome = !S.goals || chk.ok ? 'ok' : st.att < 1 ? 'fail' : 'forced';          // une seule saison de rebond, puis l'histoire avance
    const dr = S.goals ? (outcome === 'ok' ? 5 + (title ? 5 : 0) : outcome === 'fail' ? -5 : 0) : 2;
    return { key, S, r, pts: sm.pts, g, chk, title, outcome, dr, next: outcome === 'fail' ? key : S.next };
  }
  function commitEnd(st, cr, e) {
    st.hist.push({ k: e.key, att: st.att, rank: e.r.rank, pts: e.pts || 0, w: e.r.w, pod: e.r.pod, teo: e.r.teo, ok: e.outcome !== 'fail' && e.chk.ok ? 1 : 0, title: e.title ? 1 : 0 }); while (st.hist.length > 30) st.hist.shift();          // lot 8 : toute la carrière (acte 1 + une voie), comme la sauvegarde
    st.rep = clamp(st.rep + e.dr, 0, 100);
    if (e.title) { st.flags['t_' + e.key] = 1; const a = { s1: 'h_club', s2: 'h_reg', s3: 'h_nat' }[e.key] || e.S.ach; if (a) award(a); }
    if (st.att > 0 && e.chk.ok && e.S.goals) award('h_rebond');          // lot 8 : objectif rempli après une saison de rebond (trophée « Rebond »)
    if (e.S.onEnd) e.S.onEnd(st, e);
    st.cur = { n: 0, teo: 0, w: 0, pod: 0 };
    if (cr) { cr.summary = null; Save.deleteCareer(cr.id); } st.cid = '';
    if (e.outcome === 'fail') st.att = 1; else st.att = 0;
    st.stage = e.next; st.played = Date.now();
    return e.next;
  }
  /* où en est une histoire (texte court pour les cartes) */
  function where(st) {
    const cr = careerOf(st), S = HIST_SEASONS[st.stage];
    if (st.stage === 'pro') return T(HIST_STAGES.pro) + ' · ' + T(['avant les premiers tours', 'avant la mini-course', 'après la mini-course'][st.pro]);
    if (S && cr) return T(S.t) + (st.att ? ' · ' + T('saison de rebond') : '') + ' · ' + T('manche {a}/{b}', { a: Math.min(cr.round + 1, S.cal.length), b: S.cal.length });
    return T(HIST_STAGES[st.stage] || '');
  }
  return { list, get, ofCareer, season, careerOf, create, remove, goals, goalsText, check, live, scene, due, params, award, applyFx, commit, autoPlay, venue, makeCareer, bonus, afterRace, endOf, commitEnd, where, hashStr, rivalOf, rivalName, setCar,
    get auto() { return auto; }, set auto(v) { auto = v; } };
})();

/* ---------- trophées (plan §10) : posés dans meta.sflags par le moteur ---------- */
for (const [id, name, desc] of HIST_ACH) ACH.push({ id, name, desc, ok: (m) => !!(m.sflags && m.sflags[id]) });
ACH_FAM.push(['story', 'Histoire']);
for (const [id] of HIST_ACH) ACH_META[id] = ['story', id === 'h_nat' || id === 'h_reg' ? 3 : 2];

/* ---------- carrières : calendrier, plateau, rival, bonus, sponsor ---------- */
{
  const cv = CatCareer.venues, cn = CatCareer.races, cc = CatCareer.costs;
  CatCareer.venues = function (c) { const S = Hist.season(c); return S ? S.cal.map((id) => Hist.venue(c.storyKey, id)) : cv.apply(this, arguments); };
  CatCareer.races = function (c) { const S = Hist.season(c); return S ? S.cal.length : cn.apply(this, arguments); };
  CatCareer.costs = function (c, x) { const k = cc.apply(this, arguments), st = Hist.ofCareer(c); if (st && st.flags.sp_garage && /^s[23]$/.test(c.storyKey)) k.tyres = 0; return k; };          // Garage du Pont : pneus offerts
  if (typeof Career4 !== 'undefined') {          // pas de conférence de presse ni de réseau social à 12 ans : l'histoire a ses propres scènes
    const pd = Career4.pressDue, cp = Career4.canPost;
    Career4.pressDue = function (c) { return c && c.storySlot ? '' : pd.apply(this, arguments); };
    Career4.canPost = function (c) { return c && c.storySlot ? false : cp.apply(this, arguments); };
  }
  const gr = Meta.grudgeRival; Meta.grudgeRival = function (c) { return c && c.storySlot ? 0 : gr.apply(this, arguments); };          // Téo reste le rival de l'histoire
  /* lot 9 : pas de phase finale générique des carrières (13c, division reine) dans une saison d'histoire : la saison
     a la sienne quand elle en veut une (S.po, 15zu). Avant, en Élite de stock-car, elle repartait une seconde fois après
     la 13e manche et effaçait les points de cette manche ; en Élite du Grand Prix, elle aurait ajouté une phase finale. */
  if (typeof Career2 !== 'undefined' && Career2.maybeChase) { const mc = Career2.maybeChase; Career2.maybeChase = function (c) { return c && c.storySlot ? null : mc.apply(this, arguments); }; }
  const sf = Rules.setupField, fs = Rules.fieldSize;
  const cap = (G) => (G.mode === 'career' && !G.special ? Hist.season(G.career) : null);
  Rules.setupField = function (G) {
    const r = sf.apply(this, arguments), S = cap(G); if (!S) return r;
    for (const c of G.cars) if (c.idx >= S.field && !c.absent) { c.absent = true; c.gone = true; c.out = true; c.group.visible = false; c.pit = null; }
    G.fieldN = Math.min(G.fieldN || S.field, S.field); return r;
  };
  Rules.fieldSize = function (G) { const n = fs.apply(this, arguments), S = cap(G); return S ? Math.min(n, S.field) : n; };
}

/* ---------- écrans et branchements ---------- */
(() => {
  const G = Game;
  const W = (k) => HIST_WHO[k] || null;
  const col = (n) => hex6(n >>> 0);
  /* ----- portraits dessinés (SVG) : visage, coiffure, accessoires ; le pilote porte un casque à ses couleurs ----- */
  const HAIR = {
    bun: '<path d="M29 46C29 27 39 22 50 22s21 5 21 24c-5-10-12-14-21-14s-16 4-21 14z"/><circle cx="50" cy="19" r="8"/>',
    swept: '<path d="M28 48C25 27 41 17 57 20c12 2 18 12 15 26-6-12-19-16-32-10-6 3-10 7-12 12z"/>',
    short: '<path d="M29 44C29 28 39 22 50 22s21 6 21 22c-4-8-11-13-21-13s-17 5-21 13z"/>',
    long: '<path d="M27 50C25 26 38 20 50 20s25 6 23 30l2 28c-5 2-7-4-7-12 2-18-2-32-18-34-16 2-20 16-18 34 0 8-2 14-7 12z"/>',
    bob: '<path d="M27 58C24 30 36 20 50 20s26 10 23 38c-3 4-5 2-5-6 0-12-6-20-18-20s-18 8-18 20c0 8-2 10-5 6z"/>',
    tied: '<path d="M29 45C29 28 39 22 50 22s21 6 21 23c-4-9-11-14-21-14s-17 5-21 14z"/><path d="M68 33c12 4 12 22 6 30 2-12 0-20-8-24z"/>',
    cap: '<path d="M30 40c0-7 9-18 20-18s20 9 20 18z" fill="#7a1d14"/><path d="M50 37l34 4-2 5-32-2z" fill="#5c140e"/><path d="M30 42c-1 6 0 10 2 12M70 42c1 6 0 10-2 12" stroke-width="3" stroke="currentColor" fill="none"/>'
  };
  function face(f) {
    const sk = f.skin, hair = f.hair;
    let s = '<rect width="100" height="120" rx="10" fill="rgba(255,255,255,.08)"/>';
    s += '<path d="M8 120c3-26 20-34 42-34s39 8 42 34z" fill="' + f.top + '"/>';
    s += '<rect x="42" y="66" width="16" height="22" rx="6" fill="' + sk + '" opacity=".9"/>';
    s += '<ellipse cx="29.5" cy="53" rx="4" ry="6" fill="' + sk + '"/><ellipse cx="70.5" cy="53" rx="4" ry="6" fill="' + sk + '"/>';
    s += '<ellipse cx="50" cy="50" rx="21" ry="25" fill="' + sk + '"/>';
    s += '<g fill="' + hair + '" style="color:' + hair + '">' + (HAIR[f.hs] || HAIR.short) + '</g>';
    s += '<path d="M39 45h7M54 45h7" stroke="' + (f.hs === 'cap' ? '#888' : hair) + '" stroke-width="2.4" stroke-linecap="round"/>';
    s += '<ellipse cx="42.5" cy="52" rx="2.3" ry="2.6" fill="#1b1b1b"/><ellipse cx="57.5" cy="52" rx="2.3" ry="2.6" fill="#1b1b1b"/>';
    s += '<path d="M50 55l-2.5 7h4" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.6" stroke-linecap="round"/>';
    s += '<path d="M44 66q6 3.5 12 0" fill="none" stroke="#6b2b22" stroke-width="2" stroke-linecap="round"/>';
    if (f.age) s += '<path d="M36 60q2 2 1 4M64 60q-2 2-1 4M42 40q8-2 16 0" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="1.2"/>';
    if (f.acc === 'glasses') s += '<g fill="none" stroke="#2a2a2a" stroke-width="1.8"><circle cx="42.5" cy="52" r="6"/><circle cx="57.5" cy="52" r="6"/><path d="M48.5 52h3"/></g>';
    if (f.acc === 'headset') s += '<path d="M27 50C27 30 37 21 50 21s23 9 23 29" fill="none" stroke="#2b2b2b" stroke-width="3.4"/><rect x="23" y="46" width="8" height="13" rx="3" fill="#2b2b2b"/><path d="M27 58q2 10 14 10" fill="none" stroke="#2b2b2b" stroke-width="2"/><circle cx="42" cy="68" r="2.2" fill="#2b2b2b"/>';
    if (f.acc === 'mous') s += '<path d="M41 61q9-5 18 0q-9 3-18 0z" fill="#ececec"/>';
    return s;
  }
  function heroFace() {
    const P = G.root.meta.paint, body = P.bc >= 0 ? P.bc : PAINTS[P.c].c, acc = P.ac >= 0 ? P.ac : ACCENTS[P.a];
    let s = '<rect width="100" height="120" rx="10" fill="rgba(255,255,255,.08)"/>';
    s += '<path d="M8 120c3-26 20-34 42-34s39 8 42 34z" fill="' + col(body) + '"/><path d="M46 88l4 32 4-32z" fill="' + col(acc) + '"/>';
    s += '<path d="M24 58C22 30 34 16 50 16s28 14 26 42c0 14-8 24-26 26-18-2-26-12-26-26z" fill="' + col(body) + '"/>';
    s += '<path d="M50 16c4 0 6 2 6 6v58M50 16c-4 0-6 2-6 6v58" fill="none" stroke="' + col(acc) + '" stroke-width="4"/>';
    s += '<path d="M28 44c6-5 14-7 22-7s16 2 22 7l-2 16c-6 3-13 4-20 4s-14-1-20-4z" fill="#141a26"/><path d="M33 46c5-3 11-4 17-4" stroke="rgba(255,255,255,.35)" stroke-width="2" fill="none"/>';
    s += '<text x="50" y="80" text-anchor="middle" font-size="12" font-weight="800" fill="' + col(acc) + '" font-family="sans-serif">' + (G._histNum != null ? G._histNum : P.num) + '</text>';
    return s;
  }
  /* décors des scènes : silhouettes simples au premier plan, sur le dégradé du lieu */
  const DECOR = {
    tilleuls: '<path d="M0 900V610q60-70 130-20 50-80 140-30 60-70 150-10 70-60 140 0 80-80 170-10 60-60 140 0 80-70 160 10 70-50 140 5 90-70 170 0 70-50 150 0V900z"/><path d="M0 760h1600M0 800h1600" stroke="rgba(0,0,0,.35)" stroke-width="6"/><path d="M60 740v80M260 740v80M460 740v80M660 740v80M860 740v80M1060 740v80M1260 740v80M1460 740v80" stroke="rgba(0,0,0,.35)" stroke-width="8"/>',
    arena: '<path d="M140 900V560h900v340zM1040 900V640h420v260z"/><path d="M100 560l540-120 540 120z"/><path d="M1300 900V380M1500 900V420" stroke="rgba(0,0,0,.45)" stroke-width="12"/><rect x="1262" y="350" width="76" height="34" rx="6"/><rect x="1462" y="390" width="76" height="34" rx="6"/>',
    vignes: '<path d="M0 900V640q400-120 800-40t800-60V900z"/><path d="M0 720q400-90 800-30t800-50M0 780q400-80 800-25t800-45M0 840q400-70 800-20t800-40" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="10" stroke-dasharray="16 22"/>',
    plage: '<path d="M0 640h1600v40H0z" opacity=".5"/><path d="M0 900V760q300-70 620-20 380 50 980-40V900z"/><path d="M1180 760l40-150 40 150zM1150 610h140" stroke="rgba(0,0,0,.4)" stroke-width="6"/>',
    docks: '<path d="M80 900V600h280v300zM360 900V680h280v220zM120 600V480h240v120zM980 900V560h300v340zM1280 900V660h240v240z"/><path d="M700 900V260h24v640zM700 270h520v20H700zM1180 290v140" stroke="rgba(0,0,0,.5)" stroke-width="10"/><circle cx="1180" cy="440" r="14" fill="rgba(255,230,160,.35)"/>',
    valmont: '<path d="M60 900V560l700-90v430zM840 900V470l700 90v340z"/><path d="M60 620l700-80M60 690l700-80M840 540l700 80M840 610l700 80" stroke="rgba(255,255,255,.08)" stroke-width="8"/><path d="M800 900V300" stroke="rgba(0,0,0,.45)" stroke-width="10"/><path d="M800 300h110v60H800z" opacity=".8"/>',
    lac: '<path d="M0 700l220-260 160 140 200-240 260 300 180-170 240 230 160-120 180 120V700z" opacity=".55"/><path d="M0 900V700h1600v200z" opacity=".35"/>',
    maison: '<path d="M520 160h560v460H520z" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="22"/><path d="M800 160v460M520 390h560" stroke="rgba(0,0,0,.3)" stroke-width="12"/><path d="M0 900V720h1600v180z"/><path d="M1180 720V520h40v200zM1150 520h100l-30-90h-40z" opacity=".8"/>',
    gala: '<path d="M0 0h220q-40 450 40 900H0zM1600 0h-220q40 450-40 900h260z"/><path d="M800 0v120" stroke="rgba(0,0,0,.4)" stroke-width="6"/><g fill="rgba(255,236,170,.28)"><circle cx="800" cy="150" r="34"/><circle cx="740" cy="140" r="20"/><circle cx="860" cy="140" r="20"/><circle cx="700" cy="120" r="12"/><circle cx="900" cy="120" r="12"/></g><path d="M0 900V760h1600v140z"/>'
  };
  const decor = (at) => '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="rgba(0,0,0,.28)">' + (DECOR[at] || (typeof HIST_DECOR2 !== 'undefined' && HIST_DECOR2[at]) || '') + '</g></svg>';          // lot 8 : décors des voies (HIST_DECOR2)
  const place = (at) => (at === 'maison' ? HIST_WHO.fam.n : at === 'gala' ? HIST_STAGES.gala : typeof HIST_PLACES !== 'undefined' && HIST_PLACES[at] ? HIST_PLACES[at] : HIST_VEN[at] ? HIST_VEN[at].name : '');
  const portrait = (k) => '<svg viewBox="0 0 100 120" aria-hidden="true">' + (k === 'hero' ? heroFace() : W(k) ? face(W(k).f) : '') + '</svg>';

  /* ----- lecteur de scènes ----- */
  let SC = null;          // { st, s, cards: file de cartes, i, fxs, done, timer }
  function ensureDom() {
    if ($('hscene')) return;
    document.body.insertAdjacentHTML('beforeend',
      '<div id="hscene" role="dialog" aria-modal="true" aria-label="' + T('Histoire') + '"><div class="hsdec"></div><div class="hsat"></div><div class="hsbox"><div class="hspor"></div><div class="hsmain"><div class="hswho"><b></b><small></small></div><div class="hstext" aria-live="polite"></div><div class="hsask"></div>' +
      '<div class="hsfoot"><span class="hsdots"></span><span class="hsnext"></span></div><div class="hstimer"><i></i></div></div></div></div>' +
      '<div id="hradio" aria-live="polite"><div class="hrpor"></div><div><b></b><span></span></div></div>' +
      '<div id="hnew" role="dialog" aria-modal="true" aria-label="' + T('Nouvelle histoire') + '"><div class="scr"><div class="scrhead"><div class="back" id="hnBack" role="button" aria-label="' + T('Retour') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></div><h2>' + T('NOUVELLE HISTOIRE') + '</h2></div><div id="hnBody"></div></div></div>');
    const box = $('hscene');
    box.addEventListener('pointerdown', (e) => {
      const b = e.target.closest ? e.target.closest('[data-hc]') : null; e.preventDefault(); e.stopPropagation();
      if (b) pick(+b.dataset.hc); else next();
    });
    $('hnBack').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); G.histNewClose(); });
    $('hnBody').addEventListener('pointerdown', (e) => { const b = e.target.closest ? e.target.closest('[data-hn]') : null; if (!b) return; e.preventDefault(); G.histNewAct(b.dataset.hn); });
    document.addEventListener('keydown', (e) => {
      if (!SC) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); next(); }
      else if (/^[1-4]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); pick(+e.key - 1); }
    }, true);
  }
  const reduce = () => !!(G.root && G.root.opt && G.root.opt.motion) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function typeText(el, txt) {
    clearInterval(SC.ti); SC.full = true; el.textContent = txt;
    if (reduce() || txt.length < 4) return;
    el.textContent = ''; SC.full = false; let n = 0;
    SC.ti = setInterval(() => { n = Math.min(txt.length, n + 2); el.textContent = txt.slice(0, n); if (n >= txt.length) { clearInterval(SC.ti); SC.full = true; } }, 28);
    SC.txt = txt; SC.el = el;
  }
  function show() {
    const c = SC.cards[SC.i], at = c.at || SC.s.at || 'tilleuls', A = HIST_AT[at] || HIST_AT.tilleuls, box = $('hscene');
    box.style.background = 'linear-gradient(180deg,' + A[0] + ' 0%,' + A[1] + ' 140%)';
    if (box._at !== at) { box._at = at; box.querySelector('.hsdec').innerHTML = decor(at); }
    box.querySelector('.hsat').textContent = T(place(at));
    if (c.fx) SC.fxs.push(c.fx);
    const who = c.w ? (c.w === 'hero' ? { n: SC.st.name, r: '' } : W(c.w)) : null;
    box.classList.toggle('narr', !who); box.classList.toggle('bilan', !!c.bilan); box.classList.toggle('asking', !!c.ask);
    box.querySelector('.hspor').innerHTML = who ? portrait(c.w) : '';
    box.querySelector('.hswho b').textContent = who ? T(who.n) : '';
    box.querySelector('.hswho small').textContent = who && who.r ? T(who.r) : '';
    const te = box.querySelector('.hstext'), ask = box.querySelector('.hsask');
    clearInterval(SC.ti); clearInterval(SC.tt); box.querySelector('.hstimer').style.display = 'none';
    if (c.bilan) { te.innerHTML = c.bilan; SC.full = true; }
    else if (c.ask) te.textContent = '';
    else typeText(te, T(c.t, Hist.params(SC.st)));
    ask.innerHTML = c.ask ? c.ask.map((a, i) => '<div class="btn alt" data-hc="' + i + '" role="button"><kbd>' + (i + 1) + '</kbd>' + escH(T(a.t)) + '</div>').join('') : '';
    box.querySelector('.hsnext').textContent = c.ask ? '' : T('Toucher pour continuer ▸');
    box.querySelector('.hsdots').textContent = (SC.i + 1) + ' / ' + SC.cards.length;
    if (c.ask && c.timer) {
      const bar = box.querySelector('.hstimer'), i0 = bar.querySelector('i'), t0 = performance.now(), L = c.timer * 1000; bar.style.display = 'block';
      SC.tt = setInterval(() => { const k = 1 - (performance.now() - t0) / L; i0.style.width = Math.max(0, k * 100) + '%'; if (k <= 0) { clearInterval(SC.tt); pick(c.def || 0); } }, 50);
    }
  }
  function next() {
    if (!SC) return; const c = SC.cards[SC.i];
    if (c.ask) return;
    if (!SC.full) { clearInterval(SC.ti); SC.full = true; if (SC.el) SC.el.textContent = SC.txt; return; }
    advance();
  }
  function pick(i) {
    if (!SC) return; const c = SC.cards[SC.i]; if (!c.ask || !c.ask[i]) return;
    clearInterval(SC.tt); const a = c.ask[i]; if (a.fx) SC.fxs.push(a.fx);
    if (a.then) SC.cards.splice(SC.i + 1, 0, ...a.then.filter((x) => !x.if || x.if(SC.st)));
    advance();
  }
  function advance() {
    SC.i++;
    while (SC.i < SC.cards.length && SC.cards[SC.i].if && !SC.cards[SC.i].if(SC.st)) SC.cards.splice(SC.i, 1);
    if (SC.i < SC.cards.length) { show(); return; }
    const x = SC; SC = null; clearInterval(x.ti); clearInterval(x.tt); $('hscene').classList.remove('on'); G.storyOpen = false; G.syncMenu();
    Hist.commit(x.st, x.s, x.fxs); G.persist(); if (x.done) x.done();
  }
  /* joue une scène (ou une suite de cartes) ; le pilote simulé répond sans écran */
  G.histPlay = function (st, s, done) {
    if (!s) { if (done) done(); return; }
    if (Hist.auto) { Hist.autoPlay(st, s, Hist.auto); this.persist(); if (done) done(); return; }
    ensureDom(); const cards = s.cards.filter((c) => !c.if || c.if(st));
    if (!cards.length) { Hist.commit(st, s, []); this.persist(); if (done) done(); return; }
    SC = { st, s, cards, i: 0, fxs: [], done }; this.storyOpen = true; $('hscene').classList.add('on'); this.syncMenu(); show();
  };
  /* scènes dues l'une après l'autre (une scène peut en rendre une autre possible) */
  G.histPlayDue = function (st, on, r, done) {
    const d = Hist.due(st, on, r)[0];
    if (!d) { if (done) done(); return; }
    this.histPlay(st, d, () => this.histPlayDue(st, on, r, done));
  };

  /* ----- radio (en course) ----- */
  let rT = 0;
  G.histRadio = function (who, text) {
    if (Hist.auto) return; ensureDom(); const el = $('hradio'), w = W(who);
    el.querySelector('.hrpor').innerHTML = portrait(who); el.querySelector('b').textContent = w ? T(w.n) : ''; el.querySelector('span').textContent = T(text);
    el.classList.add('on'); clearTimeout(rT); rT = setTimeout(() => el.classList.remove('on'), 5200);
  };

  /* ----- hub Histoire : emplacements ----- */
  const HELMET = '<svg viewBox="0 0 64 40" aria-hidden="true"><path class="road" d="M2 38C18 30 24 22 30 14S44 4 62 3"/><path class="flag" d="M46 2v14M46 3h10v6H46"/></svg>';
  G.storyCards = function () {
    const L = Hist.list().slice().sort((a, b) => b.played - a.played);
    if (!L.length) return '<div class="shcard shmain" data-sh="h:new" role="button"><div class="shart">' + HELMET + '</div><div class="shtxt"><b>' + T('MON HISTOIRE') + '</b><span>' +
      T('Trois saisons de karting, puis un choix qui décide de ta carrière : l\'ovale ou la vitesse.') + '</span><small>' + T('Commencer une histoire ▸') + '</small></div></div>';
    let h = '';
    for (const st of L) {
      const done = histFinKind(st.stage) === 'end', lic = st.lic ? T('licence {l}', { l: LIC_NAMES[st.lic] }) : T('sans licence');
      h += '<div class="shcard hslot' + (done ? ' hdone' : '') + '"><div class="hsl"><div class="hsav">' + portrait('hero') + '</div><div><b>' + escH(st.name) + '</b><span>' + escH(Hist.where(st)) + '</span>' +
        '<small>' + escH(T(HIST_DIFF[st.diff].n)) + ' · ' + escH(lic) + ' · ' + T('réputation {n}', { n: st.rep }) + ' · ' + (st.wins === 1 ? T('1 victoire') : T('{n} victoires', { n: st.wins })) + '</small></div></div>' +
        '<div class="shrow"><div class="btn' + (done ? ' alt' : '') + '" data-sh="h:go:' + st.id + '" role="button">' + T(done ? 'REVOIR LA FIN' : 'CONTINUER') + '</div><div class="chip danger" data-sh="h:del:' + st.id + '" role="button">' + T('Supprimer') + '</div></div></div>';
    }
    if (L.length < HIST_MAX) h += '<div class="shcard" data-sh="h:new" role="button"><b>' + T('NOUVELLE HISTOIRE') + '</b><span>' + T('Repartir du kart de location, avec un autre pilote ou une autre difficulté.') + '</span><small>' + T('Emplacement {a}/{b} libre', { a: L.length + 1, b: HIST_MAX }) + '</small></div>';
    return h;
  };
  G.storySub = function () { const n = Hist.list().length; return n ? T('{a}/{b} histoires', { a: n, b: HIST_MAX }) : ''; };
  G.storyDoorSub = function () { const st = Hist.list().slice().sort((a, b) => b.played - a.played)[0]; return st ? st.name + ' · ' + Hist.where(st) : T('Du kart de location au sommet'); };
  const sa = G.storyAct;
  G.storyAct = function (k, el) {
    if (!k.startsWith('h:')) return sa.call(this, k, el);
    const [, a, id] = k.split(':');
    if (a === 'new') { this.histNewOpen(); return; }
    if (a === 'go') { this.continueStory(id); return; }
    if (a === 'del') {
      if (el._t && performance.now() - el._t < 3000) { Hist.remove(id); this.toast(T('Histoire supprimée'), 1600); this.renderStory(); return; }
      el._t = performance.now(); el.classList.add('ask'); this.toast(T('Toucher encore pour supprimer cette histoire'), 2200);
      setTimeout(() => { if (el.isConnected) { el._t = 0; el.classList.remove('ask'); } }, 3000);
    }
  };
  const lp = G.lastPlay;
  G.lastPlay = function () {
    const A = lp.call(this), s = Hist.list().filter((x) => histFinKind(x.stage) !== 'end').sort((a, b) => b.played - a.played)[0], B = s ? { k: 'story', id: s.id, at: s.played || 0 } : null;
    return !A ? B : !B ? A : (B.at >= A.at ? B : A);
  };

  /* ----- création ----- */
  let NW = null;
  G.histNewOpen = function () {
    if (Hist.list().length >= HIST_MAX) { this.toast(T('Trois histoires au plus : supprimes-en une pour en commencer une autre.'), 2600); return; }
    ensureDom(); const P = this.root.meta.paint, n = Save.careers()[0];
    NW = { name: (n && n.driver && n.driver.name) || '', num: P.num | 0, diff: 1 }; this.histNewRender(); $('hnew').classList.add('on'); this.histNewOn = true; this.storyOpen = true;          // storyOpen : Échap ferme la création, pas le hub en dessous
    setTimeout(() => { const i = $('hnName'); if (i && !Input.state.touch) i.focus(); }, 50);
  };
  G.histNewClose = function () { this.histNewOn = false; if (!SC) this.storyOpen = false; NW = null; const el = $('hnew'); if (el) el.classList.remove('on'); };
  G.histNewRender = function () {
    const d = NW.diff;
    $('hnBody').innerHTML = '<div class="hngrid"><div class="hcard"><h3>' + T('TON PILOTE') + '</h3><div class="hnhero">' + portrait('hero') + '</div>' +
      '<label class="hnf"><span>' + T('Nom') + '</span><input id="hnName" maxlength="16" autocomplete="off" spellcheck="false" value="' + escH(NW.name) + '" placeholder="' + T('Ton nom de pilote') + '"></label>' +
      '<label class="hnf"><span>' + T('Numéro') + '</span><input id="hnNum" type="number" min="0" max="99" inputmode="numeric" value="' + NW.num + '"></label>' +
      '<div class="note">' + T('Le casque et la combinaison prennent les couleurs de ta livrée (Personnaliser, sur l\'accueil).') + '</div></div>' +
      '<div class="hcard"><h3>' + T('DIFFICULTÉ') + '</h3>' + HIST_DIFF.map((x, i) => '<div class="hndiff' + (i === d ? ' on' : '') + '" data-hn="diff:' + i + '" role="button"><b>' + escH(T(x.n)) + '</b><span>' + escH(T(x.d)) + '</span></div>').join('') +
      '<div class="note">' + T('L\'histoire commence par un samedi matin au karting des Tilleuls : trois tours, puis une mini-course.') + '</div>' +
      '<div class="btn qgo" data-hn="go" role="button">' + T('COMMENCER L\'HISTOIRE') + '</div></div></div>';
  };
  const readForm = () => { const a = $('hnName'), b = $('hnNum'); if (a) NW.name = a.value.slice(0, 16); if (b) NW.num = clamp(parseInt(b.value, 10) || 0, 0, 99); };
  G.histNewAct = function (a) {
    if (!NW) return; readForm();
    if (a.startsWith('diff:')) { NW.diff = clamp(+a.slice(5), 0, 2); this.histNewRender(); return; }
    if (a === 'go') {
      const st = Hist.create({ name: NW.name || T('Pilote'), num: NW.num, diff: NW.diff }); if (!st) return;
      this.root.meta.paint.num = st.num; this.applyPaint && this.applyPaint(); this.histNewClose(); this.persist(); this.continueStory(st.id);
    }
  };

  /* ----- reprendre une histoire là où elle en est ----- */
  G.continueStory = function (id) {
    const st = Hist.get(id); if (!st) { this.showStory(); return; }
    st.played = Date.now(); this.root.meta.paint.num = st.num; this.applyPaint && this.applyPaint(); this.persist();
    if (st.stage === 'pro') return this.histPro(st);
    if (st.stage === 'gala') return this.histGala(st);
    if (st.stage === 'wait' || st.stage === 'fork') return this.histFork(st);          // lot 8 : l'embranchement (avant : « À suivre »)
    if (histFinKind(st.stage) === 'fin') return this.histFinal(st);          // lot 9 : fin de la voie Ovale ou Vitesse
    if (histFinKind(st.stage) === 'end') return this.histEnd(st);
    if (st.stage === 'ice' && st.ice !== 1) return this.histAdvance(st, 'ice');
    const cr = Hist.careerOf(st);
    if (!cr || cr.storyKey !== st.stage) return this.histSeason(st, st.stage);          // saison perdue (sauvegarde abîmée) : elle repart, jamais d'impasse
    Save.selectCareer(cr.id); this.linkCareer(); this.hideStory(); this.hideTitle(); if (this.hideCareers) this.hideCareers();
    this.gridMode = null; this.hubTab = 'next'; this.enterHub();
  };
  /* prologue : trois tours guidés, une scène, la mini-course, une scène, puis la Coupe du club */
  G.histPro = function (st) {
    const s = st.pro === 0 ? 'pro_a' : st.pro === 1 ? 'pro_b' : 'pro_c', sc = Hist.scene(s);
    const go = () => {
      if (st.pro >= 2) { Hist.award('h_first'); st.stage = 's1'; st.att = 0; this.persist(); return this.histSeason(st, 's1'); }
      this.histRace(st, st.pro);
    };
    if (st.seen[s] && st.pro < 2) return go();
    this.histPlay(st, sc, go);
  };
  G.histRace = function (st, k) {
    this.hideStory(); this.hideTitle(); if (this.hideCareers) this.hideCareers();
    this.startSpecial('hist', null, k); if (this.special) this.special.sid = st.id;
  };
  /* résultat d'une course du prologue (appelé au règlement ; le pilote simulé l'appelle directement) */
  Hist.proResult = function (st, k, res) {
    const D = HIST_PRO[k]; if (D && D.result) { D.result(st, res || {}); st.played = Date.now(); return; }          // lot 8 : course finale d'une voie
    if (k === 1) { if (res && res.beat) st.flags.p_beat = 1; else delete st.flags.p_beat; }
    st.pro = Math.max(st.pro, k + 1); st.played = Date.now();
  };
  /* une saison : nouvelle carrière-fille, puis le QG (les scènes « avant la manche 1 » s'y jouent) */
  G.histSeason = function (st, key) {
    const old = Hist.careerOf(st); if (old) Save.deleteCareer(old.id);
    const c = Hist.makeCareer(st, key); this.root.career = c; st.cid = c.id; st.stage = key; st.cur = { n: 0, teo: 0, w: 0, pod: 0 };
    this.linkCareer(); this.root.meta.paint.num = st.num; this.applyPaint && this.applyPaint();
    this.setMode('career'); this.persist(); this.hideStory(); this.hideTitle(); if (this.hideCareers) this.hideCareers(); this.hubTab = 'next'; this.gridMode = null; this.enterHub();
  };
  G.histAdvance = function (st, key) {
    st.stage = key; this.persist();
    if (key === 'ice') {
      if (st.ice < 0) return this.histPlay(st, Hist.scene('ice_offer'), () => this.histAdvance(st, 'ice'));
      if (st.ice === 1 && !st.flags.ice_done) return this.histSeason(st, 'ice');
      st.stage = 's3'; return this.histSeason(st, 's3');
    }
    if (key === 'gala') return this.histGala(st);
    if (histFinKind(key) === 'fin') return this.histFinal(st);
    return this.histSeason(st, key);
  };
  G.histGala = function (st) {
    const end = () => { st.stage = 'fork'; this.persist(); this.histFork(st); };
    if (st.stage === 'gala' || !st.seen.gala) { st.stage = 'gala'; this.persist(); return this.histPlay(st, Hist.scene('gala'), end); }
    end();
  };
  /* l'embranchement (lot 8 : version courte, la question d'Odile ; les deux séances et la tendance arrivent au lot 10) */
  G.histFork = function (st) {
    const back = () => { if (this.mode === 'career') this.setMode('quick'); this.showStory(); };
    st.stage = 'fork';
    this.histPlay(st, Hist.scene('fork'), () => {
      const nx = st.path && HIST_PATHS[st.path];
      if (!nx) { this.persist(); return back(); }          // voie pas encore ouverte : l'histoire attend à l'embranchement
      st.att = 0; this.persist(); this.histAdvance(st, nx);
    });
  };
  /* la course finale d'une voie (course spéciale, comme le prologue), puis la fin */
  G.histFinal = function (st) {
    const F = HIST_FINAL[st.path]; if (!F) { st.stage = 'owait'; return this.histEnd(st); }
    st.stage = F.fin;
    if (!st.flags.f_done) { const go = () => this.histRace(st, F.k); return st.seen[F.pre] ? go() : this.histPlay(st, Hist.scene(F.pre), go); }
    this.histPlay(st, Hist.scene(F.post), () => { st.stage = F.end; this.persist(); this.histEnd(st); });
  };
  /* fin d'une voie : le récapitulatif, puis l'attente de l'épilogue */
  G.histEnd = function (st) {
    const S = { id: '', at: 'gala', cards: [{ bilan: this.histRecap(st) }, { t: T('L\'épilogue (ton écurie, la relève, le Hall of Fame) arrive dans une prochaine version. Ton histoire est sauvegardée là où elle s\'arrête.') }] };
    this.histPlay(st, S, () => { if (this.mode === 'career') this.setMode('quick'); this.showStory(); });
  };
  G.histWait = G.histFork;
  G.histRecap = function (st) {
    const row = (a, b) => '<div class="row2"><span>' + a + '</span><em>' + b + '</em></div>';
    const F = typeof HIST_FINAL !== 'undefined' ? HIST_FINAL[st.path] : null;          // lot 9 : titre et relations de la voie (HIST_FINAL)
    let h = '<h3>' + (F && F.title ? T(F.title) : T('ACTE 1 · LE KARTING')) + '</h3>';
    for (const x of st.hist) h += row(escH(T(HIST_SEASONS[x.k].t)) + (x.att ? ' · ' + T('rebond') : ''), x.rank ? ord(x.rank) + (x.title ? ' ★' : '') + ' · ' + T('{n} vict.', { n: x.w }) : '—');
    h += row(T('Licence'), st.lic ? LIC_NAMES[st.lic] : '—') + row(T('Réputation'), st.rep) + row(T('Victoires'), st.wins);
    h += row('Téo Brandt', T('respect {a} · rivalité {b}', { a: st.rel.teo, b: st.rel.riv })) + row('Odile Marchal', (st.rel.odile > 0 ? '+' : '') + st.rel.odile);
    for (const k of (F && F.rels) || []) h += row(HIST_WHO[k].n, (st.rel[k] > 0 ? '+' : '') + st.rel[k]);
    return h;
  };

  /* ----- course du prologue : mode spécial « hist » ----- */
  MODE2.hist = { id: 'hist', name: 'Histoire' };
  const ss = G.startSpecial;
  G.startSpecial = function (mode, trackId, extra) {
    if (mode !== 'hist') return ss.call(this, mode, trackId, extra);
    const k = clamp(extra | 0, 0, HIST_PRO.length - 1), d = HIST_PRO[k], sid = this.special && this.special.sid;
    this.endSpecial(); this.cupDisc = null;
    this.special = { id: 'hist', track: d.track, disc: d.disc || 'kart', cfg: d, idx: k, sky: d.sky, sid: sid || (Hist.list()[0] || {}).id };
    this.setMode('quick'); this.trackOverride = d.track; this.raceDiscId = d.disc || 'kart'; this.dailyWeather = 0; this.hideTitle();
    this._hp = { k: 0, st: {}, lap: 1, grass: -99, said: {} };
    this.startRace(); const R = this.race; R.state = 'grid'; R.t = 0; this.hideGarage();
  };
  const rsk = G.raceSky;
  G.raceSky = function () { const sp = this.special; if (sp && sp.id === 'hist') return sp.sky || 'day'; return rsk.call(this); };
  const msu = Modes.setup;
  Modes.setup = function (Gm, sp) {
    if (sp.id !== 'hist') return msu.call(this, Gm, sp);
    const d = sp.cfg, R = Gm.race, p = Gm.player, st = Hist.get(sp.sid), D = HIST_DIFF[st ? st.diff : 1];
    R.laps = d.laps || Math.max(3, Math.round(d.sec / lapRef(Track.def, d.disc || 'kart'))); setPhysMode(D.phys);
    { const dk = diffFromSkill(clamp(d.skill + D.skill, 5, 95)); Diff.pace = dk.pace; Diff.mist = dk.mist; Diff.line = dk.line; }
    for (const c of Gm.cars) if (c !== p && c.idx >= d.field && !c.absent) { c.gone = true; c.out = true; c.absent = true; c.group.visible = false; }
    Gm.fieldN = d.field;
    if (d.kind === 'tuto') { Rules.regrid(Gm, [p]); Gm.updateRanking(); return; }
    if (d.setup) return d.setup(Gm, st, p);          // lot 8 : course finale d'une voie (15zt)
    const teo = Gm.cars[HIST_TEO], rest = Gm.cars.filter((c) => c !== p && c !== teo && !c.absent);
    for (const c of rest) if (c.ai) c.ai.skill = 0.22 + 0.3 * Career.skillOf(7, c.id);
    if (teo && teo.ai) { teo.name = 'Téo Brandt'; teo.tag = 'BRA'; teo.ai.skill = 0.94; teo.ai.aggr = st ? clamp(0.4 + 0.05 * st.rel.riv, 0.1, 0.8) : 0.45; }
    Rules.regrid(Gm, [teo, rest[0], rest[1], rest[2], p, rest[3], rest[4]].filter(Boolean)); Gm.updateRanking();
  };
  const sts = G.settleSpecial;
  G.settleSpecial = function () {
    const sp = this.special; if (!sp || sp.id !== 'hist') return sts.call(this);
    const p = this.player, out = p.out, rank = out ? 0 : (p.finishPos || p.rank), teo = this.cars[HIST_TEO], st = Hist.get(sp.sid);
    const beat = sp.idx >= 1 && !out && !!teo && (teo.out || !teo.finished || rank < (teo.finishPos || teo.rank));
    if (st) { Hist.proResult(st, sp.idx, { beat, rank, out, teo: !!teo && !out && (teo.out || !teo.finished || rank < (teo.finishPos || teo.rank)) }); this.persist(); }
    this.report = { special: { id: 'hist', hist: { k: sp.idx, rank, beat, best: p.bestLap }, medal: 0, rank, out, res: null }, rank, out, retired: p.retired, payPos: 0, passes: this.passes, passPay: 0, sponsors: [], sponsorPay: 0, total: 0, spent: this.raceSpent, money: this.profile.money };
  };
  const drr = G.drawResults;
  G.drawResults = function () {
    drr.call(this); const r = this.report, rg = $('resGains'); if (!r || !rg) return;
    let h = '';
    if (r.special && r.special.hist) {
      const x = r.special.hist; $('againTxt').textContent = T('RECOMMENCER'); $('btnGarage').textContent = T('CONTINUER L\'HISTOIRE');
      const D = HIST_PRO[x.k] || {};
      h = '<div class="g"><span>' + (D.t ? T(D.t) : T('Prologue · {t}', { t: T(x.k === 0 ? 'trois tours aux Tilleuls' : 'la mini-course') })) + '</span><em>' + (x.k >= 1 ? (x.rank ? ord(x.rank) : T('abandon')) : (isFinite(x.best) ? x.best.toFixed(2) + ' s' : '')) + '</em></div>' +
        (x.k >= 1 ? '<div class="note">' + T(x.beat ? 'Tu as fini devant Téo.' : 'Téo a fini devant toi.') + '</div>' : '');
    } else if (r.career && this.mode === 'career') {
      const st = Hist.ofCareer(this.career); if (st) h = '<div class="g"><span>' + escH(Hist.rivalName(Hist.season(this.career))) + '</span><em>' + (r.career.rivalRank ? ord(r.career.rivalRank) : T('abandon')) + (r.career.beat ? ' · ' + T('battu') : '') + '</em></div>' + (r.hist && r.hist.spon ? '<div class="g"><span>' + escH(r.hist.sponN ? T(r.hist.sponN) : T('Boulangerie Fournier')) + '</span><em>+' + fmtMoney(r.hist.spon) + '</em></div>' : '') + (r.hist && r.hist.dr ? '<div class="note">' + T('Réputation {d}', { d: (r.hist.dr > 0 ? '+' : '') + r.hist.dr }) + '</div>' : '');
    }
    let b = rg.querySelector('.hx'); if (!h) { if (b) b.remove(); return; }
    if (!b || b._h !== h) { if (b) b.remove(); rg.insertAdjacentHTML('beforeend', '<div class="m3x hx"></div>'); b = rg.querySelector('.hx'); b.innerHTML = h; b._h = h; }
  };
  const oa = G.onAgain;
  G.onAgain = function () { const s = this.special; if (s && s.id === 'hist') { const sid = s.sid; this.startSpecial('hist', null, s.idx); if (this.special) this.special.sid = sid; return; } return oa.call(this); };
  const rb = G.resultsBack;
  G.resultsBack = function () {
    const s = this.special; if (!s || s.id !== 'hist') return rb.call(this);
    $('results').classList.remove('on'); const sid = s.sid; this.endSpecial(); this.race.state = 'menu';
    this.continueStory(sid);
  };
  /* radio pendant les courses : consignes d'Odile au prologue, quelques mots de Sam en saison */
  const mup = Modes.update;
  Modes.update = function (Gm, dt) {
    mup.apply(this, arguments);
    const R = Gm.race, p = Gm.player; if (R.state !== 'green' || !p) return;
    const sp = Gm.special;
    if (sp && sp.id === 'hist' && sp.idx === 0 && Gm._hp) {
      const H = Gm._hp, v = Math.hypot(p.vx, p.vz), RD = HIST_RADIO;
      if (H.k === 0 && !H.said.gas) { H.said.gas = 1; Gm.histRadio('odile', RD.gas); }
      if (H.k === 0 && v > 12) { H.k = 1; H.t = 2.5; }
      if (H.k === 1 && (H.t -= dt) <= 0 && !H.said.brake) { H.said.brake = 1; Gm.histRadio('odile', RD.brake); }
      if (H.k === 1 && H.said.brake && p.brk > 0.5 && v > 9) { H.k = 2; H.t = 2; }
      if (H.k === 2 && (H.t -= dt) <= 0 && !H.said.steer) { H.said.steer = 1; Gm.histRadio('odile', RD.steer); H.k = 3; }
      if (p.lapNo === 2 && !H.said.line) { H.said.line = 1; Gm.histRadio('odile', RD.line); }
      if (p.lapNo === 3 && !H.said.last) { H.said.last = 1; Gm.histRadio('odile', RD.last); }
      if (p.surface >= 2 && Gm.time - H.grass > 15) { H.grass = Gm.time; Gm.histRadio('odile', RD.grass); }
      return;
    }
    if (sp && sp.id === 'hist' && sp.cfg && sp.cfg.radio && Gm._hp) {          // lot 9 : radio de la course finale d'une voie (HIST_PRO[k].radio : tour, dernier tour)
      const H = Gm._hp;
      sp.cfg.radio.forEach((x, i) => { if (H.said[i] || Gm.time - R.greenTime < 3 || Gm.time - (H.rt || -99) < 7) return; if (x.last ? p.lapNo === R.laps && R.laps > 1 : p.lapNo >= x.lap) { H.said[i] = 1; H.rt = Gm.time; Gm.histRadio(x.w, x.t); } });          // une phrase toutes les 7 s au plus
      return;
    }
    if (!sp && Gm.mode === 'career' && Gm._hr) {
      const H = Gm._hr;
      const RO = H.o || HIST_RADIO;          // voies : la radio de la voie (HIST_RADIO_PATH : 15zt, 15zv)
      if (!H.go) { H.go = 1; Gm.histRadio('sam', Gm._hPact ? HIST_RADIO.pact : RO.go[H.n % RO.go.length]); }
      if (p.lapNo === R.laps && R.laps > 1 && !H.last) { H.last = 1; Gm.histRadio('sam', RO.lastLap[H.n % 2]); }
      const P = Gm._hPact, teo = Gm.cars[HIST_TEO];
      if (P && teo && !teo.out && !teo.gone && !P.broke && Gm.time - R.greenTime > 8) {          // pacte : dépasser Téo avant le dernier tour, et rester devant 1,5 s, le rompt
        const ahead = p.rank < teo.rank, vt = Math.hypot(teo.vx, teo.vz), vp = Math.hypot(p.vx, p.vz);
        if (!ahead) { P.behind = true; P.t = 0; }
        else if (P.behind && (teo.pit || vt < 0.8 * vp)) { P.behind = false; P.t = 0; }          // Téo arrêté, ralenti ou au stand : le passer n'est pas une attaque
        else if (P.behind && p.lapNo < R.laps) { P.t = (P.t || 0) + dt; if (P.t > 1.5) P.broke = true; }
      }
    }
  };

  /* ----- saisons d'histoire dans les carrières ----- */
  const isStory = () => G.mode === 'career' && !G.special && !!Hist.ofCareer(G.career);
  const sr = G.startRace;
  G.startRace = function (seed) {
    const r = sr.apply(this, arguments);
    if (!isStory()) { this._hr = null; this._hPact = null; return r; }
    const st = Hist.ofCareer(this.career), teo = this.cars[HIST_TEO], RV = Hist.rivalOf(Hist.season(this.career));
    if (teo && teo.ai && !teo.absent) teo.ai.aggr = RV.w === 'teo' ? clamp(teo.ai.aggr + 0.04 * st.rel.riv - 0.03 * st.rel.teo, 0.05, 1) : clamp(teo.ai.aggr - 0.06 * (st.rel[RV.rk] || 0), 0.05, 1);          // le rival de la saison : plus correct quand vous vous respectez
    this._hr = { n: this.career.round + st.att, go: 0, last: 0, o: (() => { const S = Hist.season(this.career) || {}; return S.radio || HIST_RADIO_PATH[S.path] || null; })() };          // radio de la saison (S.radio), sinon de la voie this._hPact = null;
    return r;
  };
  const br = G.beginRace;
  G.beginRace = function () {
    if (!isStory() || this.race.state !== 'menu') return br.apply(this, arguments);
    const st = Hist.ofCareer(this.career), cr = this.career, r = cr.round + 1;
    const go = () => {
      const fin = cr.storyKey === 's2' && r === HIST_SEASONS.s2.cal.length && st.pact === 1, teo = this.cars[HIST_TEO];
      this._hPact = fin ? { behind: false, broke: false, t: 0 } : null;
      if (fin && teo && teo.ai) { teo.ai.aggr = 0.05; teo.ai.revenge = 0; }
      return br.apply(this);
    };
    if (Hist.due(st, 'grid', r).length) { this.hideHub(); return this.histPlayDue(st, 'grid', r, go); }
    return go();
  };
  const stl = G.settle;
  G.settle = function () {
    const story = isStory() && !this.report; stl.apply(this, arguments);
    if (!story || !this.report || !this.report.career) return;
    const cr = this.career, st = Hist.ofCareer(cr); this._iv = null;          // pas de conférence de presse à 12 ans
    this.report.hist = Hist.afterRace(cr, this.report.career, this.venue);
    if (this._hPact) { if (this._hPact.broke) { st.flags.pact_ko = 1; Hist.award('h_stab'); } else { st.flags.pact_ok = 1; Hist.award('h_pact'); } this._hPact = null; }
    this.persist();
  };
  /* banc (tools/harness/story.js) : une manche simulée, sans course 3D, par les mêmes fonctions que le vrai règlement
     (scènes de grille, Career.record, Hist.afterRace, pacte, fin de saison). k : niveau du pilote simulé (0-1), rng : tirage.
     Sert à vérifier l'enchaînement de l'histoire, pas l'équilibre des courses. */
  G.histSimRound = function (k, rng) {
    const cr = this.career, st = Hist.ofCareer(cr); if (!st || cr.summary) return null;
    const S = HIST_SEASONS[cr.storyKey], r = cr.round + 1, v = Hist.venue(cr.storyKey, S.cal[r - 1]);
    for (const s of Hist.due(st, 'grid', r)) Hist.autoPlay(st, s, rng);
    const pact = cr.storyKey === 's2' && r === S.cal.length && st.pact === 1, cars = [];
    for (let id = 0; id < S.field; id++) {
      const d = cr.drivers[id], base = id === 0 ? k : id === HIST_TEO ? 0.75 : d ? d.skill * 0.9 : 0.5;
      cars.push({ id, out: rng() < 0.04, perf: base + (rng() - 0.5) * 0.3 });
    }
    cars.sort((a, b) => (a.out - b.out) || (b.perf - a.perf));
    const cs = Career.record(cr, cars, v), me = cars.find((c) => c.id === 0);
    cs.beat = !me.out && (!cs.rivalRank || cs.rank < cs.rivalRank);
    const x = Hist.afterRace(cr, cs, v);
    if (pact) { if (rng() < 0.5) { st.flags.pact_ko = 1; Hist.award('h_stab'); } else { st.flags.pact_ok = 1; Hist.award('h_pact'); } }
    if (cs.done) cs.summary = Career.endSeason(cr);
    cr.last = { rank: cs.rank, pts: cs.pts, venue: v.name }; this.report = { career: cs, hist: x }; this._iv = null; this.persist();
    return cs;
  };
  const sch = G.storyChain;
  G.storyChain = function (x, done) { if (this.mode === 'career' && Hist.ofCareer(this.career)) { done(); return; } return sch.apply(this, arguments); };          // les récits génériques de carrière laissent la place aux scènes
  const eh = G.enterHub;
  G.enterHub = function () {
    const r = eh.apply(this, arguments), cr = this.career, st = this.mode === 'career' ? Hist.ofCareer(cr) : null;
    if (!st || !this.hubOpen || cr.summary) return r;
    st.played = Date.now();
    this.histPlayDue(st, 'post', cr.round, () => this.histPlayDue(st, 'pre', cr.round + 1, () => { this.persist(); if (this.hubOpen) this.renderHub(); }));
    return r;
  };
  /* fin de saison : les scènes d'après la finale, le bilan, puis la suite (saison suivante, rebond, glace, gala) */
  const shs = G.showSeason;
  G.showSeason = function () {
    const cr = this.career, st = Hist.ofCareer(cr); if (!st || !cr.summary) return shs.apply(this, arguments);
    this.race.state = 'menu'; this.hideHub();
    const S = HIST_SEASONS[cr.storyKey];
    this.histPlayDue(st, 'post', S.cal.length, () => {
      const e = Hist.endOf(st, cr), E = HIST_END[e.key] || HIST_END.ice;
      const cards = [{ bilan: this.histBilan(st, e) }].concat(e.title && E.title ? E.title : [], E[e.outcome] || E.ok || []);
      this.histPlay(st, { id: '', at: HIST_VEN[S.cal[S.cal.length - 1]].at, cards }, () => {
        if (e.key === 'ice') st.flags.ice_done = 1;
        const go = () => { const nx = Hist.commitEnd(st, cr, e); this.persist(); this.histAdvance(st, nx); };
        const off = e.outcome !== 'fail' && Hist.offers ? Hist.offers(st, e) : null;          // lot 8 : les offres d'écuries pour l'étape suivante (voies)
        if (off) this.histPlay(st, off, () => { if (Hist.renew && Hist.renew(st, e)) e.next = e.key; go(); }); else go();
      });
    });
  };
  G.histBilan = function (st, e) {
    const row = (a, b, cls) => '<div class="row2' + (cls ? ' ' + cls : '') + '"><span>' + a + '</span><em>' + b + '</em></div>';
    let h = '<h3>' + T('BILAN · {t}', { t: T(e.S.t).toUpperCase() }) + '</h3>' + row(T('Classement final'), (e.r.rank ? ord(e.r.rank) : '—') + ' · ' + T('{n} pts', { n: e.pts || 0 }));
    const rv = Hist.rivalOf(e.S).w === 'teo' ? T('Devant Téo') : T('Devant {r}', { r: Hist.rivalName(e.S) });
    h += row(T('Victoires · podiums'), e.r.w + ' · ' + e.r.pod) + row(rv, T('{n} manches sur {t}', { n: e.r.teo, t: e.S.cal.length }));
    e.chk.alts.forEach((alt, i) => { if (i) h += '<div class="hor">' + T('ou') + '</div>'; for (const x of alt) h += row((x.ok ? '✓ ' : '✗ ') + escH(x.t), x.v, x.ok ? 'ok' : 'no'); });
    h += row(T('Réputation'), st.rep + ' (' + (e.dr >= 0 ? '+' : '') + e.dr + ')');
    h += '<div class="note">' + T(e.outcome === 'ok' ? (e.S.goals ? 'Objectif rempli.' : 'Coupe terminée.') : e.outcome === 'fail' ? 'Objectif manqué : saison de rebond, avec un objectif plus doux.' : 'Objectif manqué, mais l\'histoire continue.') + '</div>';
    return h;
  };
  /* carte d'histoire du QG */
  G.histCard = function (st, cr) {
    const S = HIST_SEASONS[cr.storyKey], g = Hist.goals(st, cr.storyKey), chk = Hist.check(g, Hist.live(st, cr), S), b = Hist.bonus(st, cr.storyKey);
    let h = '<div class="hcard hstory"><h3>' + T('HISTOIRE · {t}', { t: T(S.t).toUpperCase() }) + (st.att ? ' · ' + T('REBOND') : '') + '</h3>';
    if (g) { h += '<div class="note">' + T('Objectif : {g}.', { g: Hist.goalsText(g, S) }) + '</div>'; chk.alts.forEach((alt, i) => { if (i) h += '<div class="hor">' + T('ou') + '</div>'; for (const x of alt) h += '<div class="wkstep"><b>' + (x.ok ? '✓' : '') + '</b><div><span>' + escH(x.t) + '</span><small>' + x.v + '</small></div></div>'; }); }
    else h += '<div class="note">' + T('Coupe facultative : rien à perdre, tout à apprendre.') + '</div>';
    const sg = (k) => (k === 'team' ? T('équipe') : HIST_WHO[k] ? HIST_WHO[k].n.split(' ')[0] : k) + ' ' + (st.rel[k] > 0 ? '+' : '') + (st.rel[k] || 0);          // relation avec l'équipe (lot 8) : pas un personnage
    const tags = S.path ? [typeof HIST_TEAMS !== 'undefined' && HIST_TEAMS[st.team] ? T(HIST_TEAMS[st.team].n) : '', T('réputation {n}', { n: st.rep })].concat((S.rels || ['marcel']).map(sg)).filter(Boolean)
      : [st.lic ? T('licence {l}', { l: LIC_NAMES[st.lic] }) : T('sans licence'), T('réputation {n}', { n: st.rep }), T('Téo : respect {a}, rivalité {b}', { a: st.rel.teo, b: st.rel.riv }), 'Odile ' + (st.rel.odile > 0 ? '+' : '') + st.rel.odile];
    for (const t of b.tags || []) tags.push(T(t));
    if (b.grip && cr.storyKey === 's1') tags.push(T('conseil d\'Odile : +0,5 % d\'adhérence')); if (b.accel && !S.path) tags.push(T('relances : +{n} % d\'accélération', { n: String(Math.round(b.accel * 1000) / 10).replace('.', I18N.lang === 'en' ? '.' : ',') }));
    if (st.flags.sp_pain && /^s[23]$/.test(cr.storyKey)) tags.push(T('Boulangerie Fournier : 200 € par course finie')); if (st.flags.sp_garage && /^s[23]$/.test(cr.storyKey)) tags.push(T('Garage du Pont : pneus offerts'));
    return h + '<div class="tags">' + tags.map((t) => '<span class="tg">' + escH(t) + '</span>').join('') + '</div></div>';
  };
  const rh = G.renderHub;
  G.renderHub = function () {
    const r = rh.apply(this, arguments), cr = this.career, st = Hist.ofCareer(cr); if (!st) return r;
    const S = HIST_SEASONS[cr.storyKey];
    $('hubTitle').innerHTML = '<span style="color:var(--y)">' + escH(T('HISTOIRE')) + '</span> <span class="hcat">' + escH(T(S.t)) + '</span>';
    $('hubSub').textContent = T('{n} · {a} ans · manche {r}/{t}', { n: st.name, a: S.age, r: Math.min(cr.round + 1, S.cal.length), t: S.cal.length });
    if (this.hubTab === 'next') { const c0 = document.querySelector('#hubBody .hcol'); if (c0 && !c0.querySelector('.hstory')) c0.insertAdjacentHTML('afterbegin', this.histCard(st, cr)); }
    return r;
  };
  const srw = G.standRows;
  G.standRows = function (stn, cr, dv, limit) { const S = this.mode === 'career' ? Hist.season(this.career) : null; if (S && Array.isArray(stn)) stn = stn.filter((x) => x.id < S.field); return srw.call(this, stn, cr, dv, limit); };          // les absents du plateau ne s'affichent pas
  const au = G.applyUpgrades;
  G.applyUpgrades = function (car) {
    const r = au.apply(this, arguments); if (car !== this.player || this.mode !== 'career' || this.special) return r;
    const st = Hist.ofCareer(this.career); if (!st) return r; const b = Hist.bonus(st, this.career.storyKey);
    if (b.grip) car.P.grip *= 1 + b.grip; if (b.accel) car.P.accel *= 1 + b.accel; return r;
  };

  /* ----- clavier, Échap, menus ----- */
  const oe = G.onEnter; G.onEnter = function () { if (SC || this.histNewOn) return; return oe.apply(this, arguments); };
  const ov = G.overlayOpen; G.overlayOpen = function () { return !!SC || !!this.histNewOn || ov.call(this); };
  const inOn = Input.on;
  Input.on = function (n, f) {
    if (n === 'pause') { const f0 = f; f = () => { if (SC) return; if (G.histNewOn) { G.histNewClose(); return; } return f0(); }; }
    return inOn.call(this, n, f);
  };
  const rl = G.relang; G.relang = function () { rl.call(this); if (SC) show(); if (this.histNewOn && NW) { readForm(); this.histNewRender(); } };
})();

'use strict';
/* =====================================================================
   Refonte R6 · RÉCIT DE CARRIÈRE : l'histoire fondue dans la carrière de pilote.
   Il n'y a plus de mode Histoire à part : chaque carrière de pilote porte son récit (`c.rc`, même forme qu'une histoire
   de 15zq : relations, drapeaux, scènes vues, licence, réputation, pacte…). Les scènes écrites pour l'histoire
   (15zp acte 1, 15zt/15zv/15zza voies) se jouent dans la carrière :
   - acte 1 (karting) : 1re, 2e et 3e saison de karting = Coupe du club, Régional, National (`s1`, `s2`, `s3`) ;
     prologue au premier passage au QG, coupe sur glace proposée après le Régional, gala après le National
     (il ouvre deux offres : la vitesse ou l'ovale) ;
   - voies : une fois l'acte 1 fini, la voie suit la filière de la catégorie où l'on monte (`path` : V, O, E) et
     les saisons de la voie se jouent dans les catégories qu'elles nomment ;
   - jalons, pour toutes les carrières : première victoire, premier podium, titre, mauvaise passe, conflit avec le
     coéquipier, changement d'écurie ou de catégorie.
   Les manches d'une saison d'histoire (calendrier de 6 à 10 manches) sont ramenées au calendrier de la carrière :
   la manche r de l'histoire est la manche r de la carrière, la dernière (la finale) est la dernière de la carrière.
   Rien ici ne touche à l'écran : les scènes passent par le lecteur de 15zq (Game.histPlay), appelé par 15-game.js.
   ===================================================================== */
const ENFANT = () => !!Game.career && Game.career.cat === 'kart' && Game.career.age < 18;          // une carrière de karting peut commencer à l'âge adulte
const RECIT_SCENES = [
  { id: 'm_win1', at: '@ici', cards: [
    { w: 'sam', d: { cam: 'deux', avec: ['lou', 'odile'], g: 'montre', obj: 'bouchon', v: { sourire: 0.9, haut: 0.3 }, qui: { h: { g: 'casque_bras', obj: 'casque', v: { sourire: 0.95 } } } }, t: 'Première victoire. Je garde le bouchon du réservoir. Ne demande pas pourquoi.' },
    { w: 'lou', d: { cam: 'epaule', g: 'parle', obj: 'micro', v: { sourire: 0.5, haut: 0.4 } }, t: 'Lou Mercier, du journal. Trois mots pour ta première victoire ?' },
    { w: 'hero', ask: [
      { t: 'Le travail de l\'équipe.', fx: { sam: 1, rep: 1 }, then: [{ w: 'lou', d: { cam: 'gros', g: 'pouce', v: { sourire: 0.6 } }, t: 'Modeste. Les lecteurs aiment ça.' }] },
      { t: 'La première d\'une longue série.', fx: { rep: 2, riv: 1 }, then: [{ w: 'lou', d: { cam: 'gros', g: 'parle', obj: 'carnet', v: { sourire: 0.45, haut: 0.5 } }, t: 'Je l\'écris tel quel. Tu me le paieras si tu as tort.' }] },
      { t: 'Je n\'ai pas encore réalisé.', fx: { odile: 1 }, then: [{ w: 'odile', d: { cam: 'gros', g: 'bras_croises', v: { sourire: 0.35 } }, t: 'Réalise vite. Dimanche prochain, ils voudront te la reprendre.' }] }
    ] }
  ] },
  { id: 'm_pod1', at: '@ici', cards: [
    { w: 'odile', d: { cam: 'deux', g: 'pointe', v: { sourire: 0.6 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 } } } }, t: 'Ton premier podium. Regarde bien la marche : la prochaine fois, vise celle du milieu.' },
    { if: () => ENFANT(), w: 'sam', d: { cam: 'gros', g: 'tient_devant', obj: 'eau', v: { sourire: 0.8, haut: 0.2 } }, t: 'Le champagne, c\'est pour les grands. Toi, tu as droit à une bouteille d\'eau tiède. Bravo.' },
    { if: () => !ENFANT(), w: 'sam', d: { cam: 'gros', g: 'tient_devant', obj: 'eau', v: { sourire: 0.8, haut: 0.2 } }, t: 'Le champagne est resté au frais. Moi, je t\'ai gardé une bouteille d\'eau tiède. Bravo.' }
  ] },
  { id: 'm_title', at: 'gala', cards: [
    { d: { cam: 'estrade', avec: ['sam', 'lou'] }, t: 'Le titre se joue au dernier drapeau. Puis plus rien : un silence, et tout le garage qui crie en même temps.' },
    { w: 'sam', d: { cam: 'deux', g: 'leve', v: { sourire: 0.95 }, qui: { h: { g: 'tient_devant', obj: 'coupe', v: { sourire: 0.95 } } } }, t: 'Champion. Je vais devoir repeindre ton numéro.' },
    { w: 'lou', d: { cam: 'epaule', g: 'parle', obj: 'micro', v: { sourire: 0.5, haut: 0.4 } }, t: 'Le titre en poche. Qu\'est-ce qui vient ensuite ?' },
    { w: 'hero', ask: [
      { t: 'Monter d\'un cran.', fx: { rep: 2 }, then: [{ w: 'lou', d: { cam: 'gros', g: 'parle', v: { sourire: 0.6 } }, t: 'Les écuries d\'au-dessus lisent mon journal. Enfin, j\'espère.' }] },
      { t: 'Défendre ce titre.', fx: { sam: 1 }, then: [{ w: 'sam', d: { cam: 'gros', g: 'main_coeur', v: { sourire: 0.7 } }, t: 'Alors on recommence lundi. Pas avant : je dors.' }] }
    ] }
  ] },
  { id: 'm_slump', at: 'maison', cards: [
    { d: { cam: 'pilote', avec: ['odile'], qui: { h: { g: 'telephone', v: { triste: 0.6 }, vers: [-0.2, 0.8, 0.2] } } }, t: 'Trois courses sans rien. Le téléphone sonne moins. Les messages de l\'écurie sont plus courts.' },
    { w: 'odile', d: { cam: 'large', g: 'parle', v: { fronce: 0.2 }, qui: { h: { g: 'repos', obj: '', v: { triste: 0.4 } } } }, t: 'Une mauvaise passe, ça ne se répare pas en appuyant plus fort. Qu\'est-ce que tu changes ?' },
    { w: 'hero', ask: [
      { t: 'Je reviens aux bases : freiner, tourner, accélérer.', fx: { odile: 1, flag: 'sl_base' }, then: [{ w: 'odile', d: { cam: 'gros', v: { sourire: 0.35 } }, t: 'Bien. Les bases, c\'est ce qui reste quand tout le reste lâche.' }] },
      { t: 'Je travaille les réglages avec l\'équipe.', fx: { sam: 1, flag: 'sl_set' }, then: [{ w: 'sam', at: '@sport', d: { cam: 'deux', g: 'essuie', v: { sourire: 0.5 } }, t: 'Enfin quelqu\'un qui me pose des questions avant de tout casser.' }] },
      { t: 'Ce n\'est que de la malchance.', fx: { odile: -1, flag: 'sl_luck' }, then: [{ w: 'odile', d: { cam: 'gros', v: { fronce: 0.4 } }, t: 'La chance, on se la fabrique. Ou pas.' }] }
    ] }
  ] },
  { id: 'm_mate', at: '@ici', cards: [
    { d: { cam: 'large', avec: ['sam'], qui: { h: { g: 'bras_croises', v: { triste: 0.4, fronce: 0.2 } } } }, t: 'Ton coéquipier est devant toi une fois de plus. Au briefing, l\'écurie ne regarde plus que lui.' },
    { w: 'sam', d: { cam: 'epaule', g: 'parle', v: { fronce: 0.25 } }, t: 'Ils parlent de consignes d\'équipe. Pour lui. Tu veux que je dise quelque chose ?' },
    { w: 'hero', ask: [
      { t: 'Non. Je réponds sur la piste.', fx: { rep: 1, flag: 'mt_track' }, then: [{ w: 'sam', d: { cam: 'gros', g: 'poing', v: { sourire: 0.5 } }, t: 'C\'est la seule réponse qu\'ils écoutent.' }] },
      { t: 'Oui. Je veux les mêmes chances.', fx: { team: -1, flag: 'mt_talk' }, then: [{ w: 'sam', d: { cam: 'gros', g: 'hanches', v: { fronce: 0.2 } }, t: 'Je le dis. Ils ne vont pas aimer. Mais ils vont l\'entendre.' }] },
      { t: 'Je vais lui parler moi-même.', fx: { team: 1, flag: 'mt_mate' }, then: [{ w: 'sam', d: { cam: 'gros', g: 'pouce', v: { sourire: 0.6 } }, t: 'À l\'ancienne. Un café, deux chaises, pas de micro.' }] }
    ] }
  ] },
  { id: 'm_move', at: '@sport', cards: [
    { d: { cam: 'large', avec: ['odile'], qui: { h: { g: 'mains_dos', v: { haut: 0.4, sourire: 0.3 } } } }, t: 'Nouveau contrat signé. Une autre combinaison, un autre garage, d\'autres têtes.' },
    { w: 'odile', d: { cam: 'epaule', g: 'parle', v: { sourire: 0.25 } }, t: 'On ne change pas d\'écurie pour être tranquille. On en change pour apprendre plus vite. Ne l\'oublie pas.' }
  ] }
];

const Recit = (() => {
  const PATH_OF = { mono: 'V', elec: 'V', ovale: 'O', terre: 'O', endu: 'E' };
  const MS = Object.fromEntries(RECIT_SCENES.map((s) => [s.id, s]));
  /* une scène de carrière dite avec les gens de ce sport (RECIT_SPORT, 15zqb-recits-sports.js) : son chef à la place d'Odile, ses mots à la première victoire et au premier podium */
  const troc = (x, k) => { const f = (w) => (w === 'odile' ? k : w), d = x.d && Object.assign({}, x.d, x.d.avec ? { avec: x.d.avec.map(f) } : {}, x.d.qui ? { qui: Object.fromEntries(Object.entries(x.d.qui).map(([a, b]) => [f(a), b.vers ? Object.assign({}, b, { vers: f(b.vers) }) : b])) } : {}); return Object.assign({}, x, x.w ? { w: f(x.w) } : {}, d ? { d } : {}, x.ask ? { ask: x.ask.map((a) => (a.then ? Object.assign({}, a, { then: a.then.map((t) => troc(t, k)) }) : a)) } : {}); };
  function moment(c, id) {
    const s = MS[id], R = typeof RECIT_SPORT !== 'undefined' ? RECIT_SPORT[c.cat] : null; if (!s || !R) return s;
    if (id === 'm_pod1' && R.pod) return Object.assign({}, s, { cards: R.pod }); let L = s.cards.map((x) => troc(x, R.chef)); if (id === 'm_win1' && R.win) L = [R.win].concat(L.slice(1));
    return Object.assign({}, s, { at: id === 'm_slump' ? '@sport' : s.at, cards: L });
  }
  /* l'arrivée dans un sport : à la première manche de la première saison dans cette catégorie, sauf si une voie de l'histoire l'ouvre déjà */
  function arrivee(c) {
    const st = c.rc, R = typeof RECIT_SPORT !== 'undefined' ? RECIT_SPORT[c.cat] : null, k = 'dep_' + c.cat; if (!R || !R.depart || st.flags[k] || c.round) return;
    const av = c.dc && (c.dc.seasons || []).filter((x) => x.season < c.season).pop(); if (c.season > 1 && (!av || (av.cat || 'kart') === c.cat)) return;
    if (st.stage) { st.flags[k] = 1; return; } if (!st.q.includes('sp:dep')) st.q.push('sp:dep');
  }
  const on = (c) => !!c && Pilote.on(c) && !!c.rc;
  /* la scène d'arrivée dans ce sport n'est pas encore passée (récit prêt, première manche) */
  const attend = (c) => { const R = typeof RECIT_SPORT !== 'undefined' ? RECIT_SPORT[c.cat] : null; return on(c) && !!(R && R.depart) && !c.round && !c.rc.flags['dep_' + c.cat]; };
  const seasons = () => (typeof HIST_SEASONS !== 'undefined' ? HIST_SEASONS : {});
  const order = () => { const S = seasons(), o = (typeof HIST_ORDER !== 'undefined' ? HIST_ORDER : []).filter((k) => S[k]); for (const k in S) if (!o.includes(k)) o.push(k); return o; };
  /* l'étape d'histoire de la saison en cours : la première saison d'histoire de cette catégorie (et de cette division, si elle
     en nomme une) qui n'est pas encore faite ; les saisons d'une voie seulement une fois la voie prise */
  function stageOf(c) {
    const st = c.rc, S = seasons();
    for (const k of order()) {
      const s = S[k]; if (!s || s.side || !Array.isArray(s.cal) || st.flags['d_' + k]) continue;
      if ((s.cat || 'kart') !== c.cat) continue;
      if (s.path && s.path !== st.path) continue;
      if (s.div != null && s.div !== c.div) continue;
      return k;
    }
    return '';
  }
  const sync = (c) => { const st = c.rc; st.stage = stageOf(c); st.cid = c.id || st.cid; st.name = (c.driver && c.driver.name) || st.name; st.own = Patron.on(c) ? 1 : 0; return st; };          // own : l'écurie du joueur (texte des scènes)
  const act1 = (c) => on(c) && /^s[123]$/.test(sync(c).stage);
  /* manche de l'histoire ↔ manche de la carrière (k : 1..n) */
  function rOf(c, k) {
    const S = seasons()[c.rc.stage]; if (!S) return k; const L = S.cal.length, n = Career.races(c);
    return k >= n ? L : Math.min(k, L - 1);
  }
  /* Téo, le rival de l'acte 1 : le rival de la carrière (jamais le coéquipier), renommé */
  function teo(c) {
    const mate = Pilote.mateOf(c); let id = c.rival;
    { const deja = Object.keys(c.drivers).map(Number).find((k) => k && k !== mate && c.drivers[k] && c.drivers[k].name === 'Téo Brandt'); if (deja) id = c.rival = deja; }          // un seul Téo : quand le rival de la carrière changeait, un deuxième pilote prenait son nom
    if (!id || id === mate || !c.drivers[id]) { id = 1; while (id === mate || !c.drivers[id]) id++; c.rival = id; }
    Object.assign(c.drivers[id], { name: 'Téo Brandt', trait: 'fra' });
    return id;
  }
  function init(c) {
    if (!Pilote.on(c) || c.rc) return;
    const st = histDefaults(); st.id = 'hr' + ((c.seed >>> 0) || 1).toString(36); st.name = (c.driver && c.driver.name) || 'Pilote'; st.num = (c.driver && c.driver.num) | 0;
    st.diff = c.skill < 35 ? 0 : c.skill < 70 ? 1 : 2; st.stage = ''; st.q = []; st.bad = 0;
    c.rc = st;
    if (c.cat === 'kart' && c.season === 1) { teo(c); st.q = ['go:pro_a', 'go:pro_b', 'go:pro_c']; }          // le prologue aux Tilleuls, au premier passage au QG
    sync(c);
  }
  /* ---------- après une manche (vraie ou simulée) : compteurs de la saison d'histoire, pacte, jalons ---------- */
  function afterRace(c, cs, x) {
    if (!on(c) || !cs) return null; const st = sync(c), out = !cs.rank, rank = cs.rank, C = st.cur, key = st.stage, S = seasons()[key], res = { dr: 0, q: [] };
    if (S) {
      const L = S.lv != null ? S.lv : { s1: 0, s2: 1, s3: 2 }[key] || 0;
      C.n++; if (!out && rank === 1) { C.w++; st.wins++; } if (!out && rank <= 3) C.pod++; if (cs.beat) C.teo++;
      res.dr = !out && rank === 1 ? 3 + L : !out && rank <= 3 ? 1 + (L > 0 ? 1 : 0) : out ? -1 : 0; st.rep = clamp(st.rep + res.dr, 0, 100);
      if (!out && rank === 1 && x && x.night && !S.path) Hist.award('h_night');
    } else if (!out && rank === 1) st.wins++;
    if (x && x.pact) { if (x.pact.broke) { st.flags.pact_ko = 1; Hist.award('h_stab'); } else { st.flags.pact_ok = 1; Hist.award('h_pact'); } }
    /* jalons */
    const push = (id) => { if (!st.flags[id] && !st.q.includes('m:' + id)) { st.q.push('m:' + id); res.q.push(id); } };
    if (!out && rank === 1) push('m_win1'); else if (!out && rank <= 3) push('m_pod1');
    st.bad = out || rank > 10 ? Math.min(9, (st.bad | 0) + 1) : 0;
    const sk = 'ms' + c.season, mk = 'mm' + c.season, h = Pilote.h2hOf(c);
    { const R = typeof RECIT_SPORT !== 'undefined' ? RECIT_SPORT[c.cat] : null, k = 'av_' + c.cat; if (R && R.avance && !S && !st.flags[k] && !st.q.includes('sp:av') && !out && rank <= 5 && c.round >= 3) { st.q.push('sp:av'); res.q.push('sp:av'); } }          // ce qui te fait avancer dans ce sport
    if (st.bad >= 3 && !st.flags[sk]) { st.flags[sk] = 1; st.q.push('m:m_slump'); res.q.push('m_slump'); }
    if (!Patron.on(c) && h.r[1] - h.r[0] >= 3 && !st.flags[mk]) { st.flags[mk] = 1; st.q.push('m:m_mate'); res.q.push('m_mate'); }
    return res;
  }
  /* ---------- fin de saison (après Pilote.endSeason, avant la remise à zéro du classement) ---------- */
  function endSeason(c, sm) {
    if (!on(c)) return; const st = sync(c), key = st.stage, S = seasons()[key];
    if (sm.rank === 1) st.q.push('m:m_title');
    if (!S) return;
    const r = { rank: sm.rank, teo: st.cur.teo, w: st.cur.w, pod: st.cur.pod }, g = Hist.goals(st, key), chk = Hist.check(g, r, S), title = sm.rank === 1;
    const outcome = !S.goals || chk.ok ? 'ok' : st.att < 1 ? 'fail' : 'forced', dr = S.goals ? (outcome === 'ok' ? 5 + (title ? 5 : 0) : outcome === 'fail' ? -5 : 0) : 2;
    st.hist.push({ k: key, att: st.att, rank: r.rank, pts: sm.pts || 0, w: r.w, pod: r.pod, teo: r.teo, ok: outcome !== 'fail' && chk.ok ? 1 : 0, title: title ? 1 : 0 }); while (st.hist.length > 30) st.hist.shift();
    st.rep = clamp(st.rep + dr, 0, 100);
    if (title) { st.flags['t_' + key] = 1; const a = { s1: 'h_club', s2: 'h_reg', s3: 'h_nat' }[key] || S.ach; if (a) Hist.award(a); }
    if (st.att > 0 && chk.ok && S.goals) Hist.award('h_rebond');
    /* les scènes d'après la finale, puis le bilan : jouées au retour au QG, avec l'étape de la saison finie */
    st.q.push('post:' + key + ':' + S.cal.length, ['end', key, outcome, title ? 1 : 0, st.att, r.rank, sm.pts | 0, r.w, r.pod, r.teo, dr].join(':'));
    st.cur = { n: 0, teo: 0, w: 0, pod: 0 };
    if (outcome === 'fail') st.att = 1; else { st.att = 0; st.flags['d_' + key] = 1; }
    if (outcome !== 'fail' && key === 's2' && !st.flags.d_ice) { st.flags.d_ice = 1; st.q.push('go:ice_offer', 'ice'); }
    if (outcome !== 'fail' && key === 's3') {
      st.q.push('go:gala', 'go:fork'); st.lic = Math.max(st.lic, 3);          // le gala, puis la question d'Odile : l'ovale ou la vitesse
      /* le gala ouvre les deux voies : Inès (vitesse, monoplace régionale) et Marcel (ovale, late models) */
      const mk = (cat, kind) => { if (!CAT[cat] || c.offers.some((o) => o.cat === cat)) return; const o = Pilote.offerFor(c, cat, kind); if (o) c.offers.push(o); };
      if (!Patron.on(c)) mk('freg', 'recitV'); if (!Patron.on(c)) mk('late', 'recitO');          // un patron y emmène sa propre écurie (Patron.endSeason)
    }
  }
  /* changement de catégorie : la voie suit la filière, une fois l'acte 1 fini */
  function onMove(c, o, change) {
    if (!on(c)) return; const st = c.rc;
    if (change && !Patron.on(c) && !st.flags.m_move && !st.q.includes('m:m_move')) st.q.push('m:m_move');
    if (!o.cat || !st.flags.d_s3) return;
    /* C47 (v3) : la voie choisie au gala est verrouillée — signer une offre ne la réécrit plus.
       Le réveil de Téo n'arrive qu'après la signature (avant : juste après la question, avant tout contrat). */
    if (st.flags.fork_ok && st.path) { if (!st.seen.teo_wake && Hist.scene('teo_wake') && !st.q.includes('go:teo_wake')) st.q.unshift('go:teo_wake'); return; }
    const p = PATH_OF[Pilote.ladderOf(o.cat, c).id]; if (p) { st.path = p; if (typeof HIST_PATH_ACH !== 'undefined' && HIST_PATH_ACH && HIST_PATH_ACH[p]) Hist.award(HIST_PATH_ACH[p]); }
  }
  /* ---------- file des scènes à jouer au QG ----------
     next(c) : la prochaine scène (objet scène, étape à utiliser) ou null ; la file est vidée au fur et à mesure */
  function endCards(c, it) {
    const [, key, outcome, title, att, rank, pts, w, pod, tv, dr] = it.split(':'), S = seasons()[key], E = (typeof HIST_END !== 'undefined' && (HIST_END[key] || HIST_END.ice)) || {};
    if (!S) return null;
    const st = c.rc, r = { rank: +rank, teo: +tv, w: +w, pod: +pod }, g = Hist.goals(Object.assign({}, st, { att: +att }), key);
    const e = { key, S, r, pts: +pts, g, chk: Hist.check(g, r, S), title: title === '1', outcome, dr: +dr };
    return { e, at: (S.cat || 'kart') === 'kart' ? '@fin' : HIST_VEN[S.cal[S.cal.length - 1]] ? HIST_VEN[S.cal[S.cal.length - 1]].at : 'tilleuls', cards: [].concat(e.title && E.title ? E.title : [], E[outcome] || E.ok || []) };
  }
  function next(c) {
    if (!on(c)) return null; const st = sync(c), stage0 = st.stage; arrivee(c);
    while (st.q.length) {
      const it = st.q[0];
      if (it === 'go:pro_c' && !st.seen.pro_c && typeof Hiver !== 'undefined' && Hiver.miniDue(c)) return null;          // la mini-course se court d'abord (15zzzq-hiver.js) ; refusée ou passée, la scène vient quand même
      if (it.startsWith('go:')) { const s = Hist.scene(it.slice(3)); if (s && !st.seen[s.id]) return { s, stage: s.k, it }; st.q.shift(); continue; }
      if (it.startsWith('m:')) { const s = moment(c, it.slice(2)); if (s) return { s, stage: stage0, it, ms: 1 }; st.q.shift(); continue; }
      if (it === 'sp:dep' || it === 'sp:av') { const R = typeof RECIT_SPORT !== 'undefined' ? RECIT_SPORT[c.cat] : null, L = R && (it === 'sp:dep' ? R.depart : R.avance); if (L) return { s: { id: '', at: R.lieu, cards: L }, stage: stage0, it, sp: (it === 'sp:dep' ? 'dep_' : 'av_') + c.cat }; st.q.shift(); continue; }
      if (it === 'ice') { st.q.shift(); if (st.ice === 1) st.q.unshift('go:ice_new'); st.flags.ice_done = 1; continue; }
      if (it.startsWith('post:')) {
        const [, key, r] = it.split(':'); st.stage = key; const d = Hist.due(st, 'post', +r)[0]; st.stage = stage0;
        if (d) return { s: d, stage: key, it }; st.q.shift(); continue;
      }
      if (it.startsWith('end:')) { const x = endCards(c, it); if (x) return { s: { id: '', at: x.at, cards: x.cards }, stage: x.e.key, it, e: x.e }; st.q.shift(); continue; }
      st.q.shift();
    }
    return null;
  }
  /* une scène de la file est jouée : on la retire (les jalons sont notés pour ne plus revenir) */
  function done(c, x) {
    const st = c.rc; if (!x) return;
    if (x.ms) st.flags[x.s.id] = 1; if (x.sp) st.flags[x.sp] = 1;
    if (x.it.startsWith('post:')) { if (!Hist.due(Object.assign({}, st, { stage: x.stage }), 'post', +x.it.split(':')[2]).length) st.q.shift(); }
    else if (st.q[0] === x.it) st.q.shift();
    if (x.s.id === 'fork' && st.path) {          /* C47 (v3) : le choix du gala retire l'offre de l'autre voie ; Téo attend la signature (onMove) */
      const drop = st.path === 'O' ? 'recitV' : 'recitO'; c.offers = (c.offers || []).filter((o) => o.kind !== drop); st.flags.fork_locked = 1;
    }
    sync(c);
  }
  /* scènes dues au QG avant/après la manche k de la carrière, et sur sa grille : toutes les manches de l'histoire qui
     tombent sur k (manche r de l'histoire → manche min(r, n-1) de la carrière, la finale → la dernière), sans en sauter */
  const mOf = (c, r) => { const S = seasons()[c.rc.stage], n = Career.races(c); return !S || r >= S.cal.length ? n : Math.min(r, n - 1); };
  function due(c, on2, k) {
    if (!on(c)) return []; const st = sync(c), S = seasons()[st.stage]; if (!S) return [];
    const out = [];
    for (let r = 1; r <= S.cal.length; r++) if (mOf(c, r) === k) for (const s of Hist.due(st, on2, r)) if (!out.includes(s)) out.push(s);
    return out;
  }
  /* la finale du Régional avec le pacte accepté : Téo ne t'attaque pas, toi non plus avant le dernier tour */
  const pactRace = (c) => on(c) && c.rc.stage === 's2' && c.round + 1 >= Career.races(c) && c.rc.pact === 1;
  /* banc : jouer toute la file sans écran (réponses tirées au sort) */
  function autoAll(c, rng) {
    let x, n = 0;
    while ((x = next(c)) && n++ < 40) { const st = c.rc, s0 = st.stage; st.stage = x.stage; if (x.s.cards.length) Hist.autoPlay(st, x.s, rng); st.stage = s0; done(c, x); }
    for (const [on2, k] of [['post', c.round], ['pre', c.round + 1], ['grid', c.round + 1]]) { let d, m = 0; while ((d = due(c, on2, k)[0]) && m++ < 20) Hist.autoPlay(c.rc, d, rng); }
  }
  /* ---------- sauvegarde : le récit d'une carrière (même contrôle qu'une histoire, plus la file et la mauvaise passe) ---------- */
  function san(d, cid) {
    if (!d || typeof d !== 'object' || typeof histSan !== 'function') return null;
    const o = histSan([Object.assign({}, d, { id: typeof d.id === 'string' && /^h[a-z0-9]{4,24}$/.test(d.id) ? d.id : 'hrecit', stage: 'pro', fork: null })])[0]; if (!o) return null;
    o.stage = ''; o.cid = cid || ''; o.bad = Math.max(0, Math.min(9, d.bad | 0));
    o.q = Array.isArray(d.q) ? d.q.filter((x) => typeof x === 'string' && /^[a-z0-9_:\-]{2,80}$/.test(x)).slice(0, 24) : [];
    return o;
  }
  /* ---------- migration v6 : une histoire en cours devient une carrière de pilote, ses choix gardés ---------- */
  function fromStory(st, careers) {
    const S = seasons(), cr = st.cid ? careers.find((c) => c.id === st.cid) : null, stg = st.stage;
    const rc = Object.assign({}, st, { q: [], bad: 0, fork: null });
    if (S[stg] && !S[stg].side) for (const k of order()) { if (k === stg) break; if (S[k] && Array.isArray(S[k].cal)) rc.flags['d_' + k] = 1; }          // les saisons d'avant sont faites
    else if (!/^(pro|s1)$/.test(stg)) for (const k of ['s1', 's2', 's3']) rc.flags['d_' + k] = 1;          // gala, embranchement, fin de voie : l'acte 1 est fait
    if (stg === 'ice' || rc.flags.ice_done) rc.flags.d_ice = 1;
    if (!/^(pro)$/.test(stg)) for (const id of ['pro_a', 'pro_b', 'pro_c']) rc.seen[id] = 1;
    if (stg === 'gala' && !rc.seen.gala) rc.q.push('go:gala');
    if (cr) {
      delete cr.storySlot; const key = cr.storyKey; delete cr.storyKey;
      cr.rc = rc; rc.cid = cr.id; if (key === 'ice') { cr.round = 0; cr.table = Career.emptyTable(); }          // la coupe sur glace n'existe plus : on reprend au début de la saison
      return { c: cr, made: false };
    }
    /* pas de saison en cours (prologue, gala, entre deux étapes) : une carrière neuve dans la catégorie de l'étape suivante */
    const nk = S[stg] && !S[stg].side ? stg : order().find((k) => S[k] && Array.isArray(S[k].cal) && !S[k].side && !rc.flags['d_' + k] && (!S[k].path || S[k].path === rc.path));
    const cat = (nk && S[nk] && S[nk].cat) || (rc.path ? { O: 'late', V: 'freg', E: 'gt' }[rc.path] : 'kart');
    const c = Career.start(1, Hist.hashStr(st.id + ':v6'), { cat, skill: clamp(40 + 10 * (st.diff - 1), 5, 95), seasonLen: 1, raceLen: 1 });
    c.driver = Object.assign({}, c.driver || {}, { name: st.name, num: st.num });
    c.rc = rc; rc.cid = '';
    if (stg === 'pro') { rc.q = ['go:pro_a', 'go:pro_b', 'go:pro_c']; teo(c); }
    else if (cat === 'kart') teo(c);
    return { c, made: true };
  }
  return { RECIT_SCENES, MS, moment, on, attend, init, sync, stageOf, act1, rOf, teo, afterRace, endSeason, onMove, next, done, due, pactRace, autoAll, san, fromStory };
})();

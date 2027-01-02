#!/usr/bin/env node
'use strict';
/* Banc des superpositions (docs/ECRAN.md) : de vraies courses, et toutes les demi-secondes de jeu on mesure tout ce qui est affiché.
   Rien n'est listé à la main : la page est parcourue, tout ce qui se peint (fond, bord, texte, dessin) est relevé. Deux éléments
   qui se touchent, un texte écrit sur un autre ou un élément qui sort de l'écran sont des échecs, même pendant une seconde.
   Avec les réglages d'un nouveau joueur, rien de ce qui reste affiché ne couvre le milieu de la route, dans les sept vues.
   L'horloge du jeu suit la course simulée : un message reste affiché aussi longtemps que pour un joueur.
   Usage : node tools/harness/superpositions.js [--ecrans=petit,telephone] [--cas=gp,kart] [--sec=70] [--par=3] [--complet] [--part=1/3] [--images=dossier] [--detail]
   Sans --complet : un tirage (chaque sport, réglage, vue et mode au moins une fois) ; --complet : toutes les combinaisons, une heure environ. */
const L = require('./lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const IMG = arg('images', ''), DETAIL = process.argv.includes('--detail'), COMPLET = process.argv.includes('--complet'), SEC = +arg('sec', COMPLET ? 60 : 30), PAR = +arg('par', 3);
const VOIR_E = arg('ecrans', ''), VOIR_C = arg('cas', '');
if (IMG) fs.mkdirSync(IMG, { recursive: true });

const ECRANS = {
  petit: { w: 640, h: 360, touch: 1 }, telephone: { w: 844, h: 390, touch: 1 }, grandtel: { w: 932, h: 430, touch: 1 }, tablette: { w: 1180, h: 820, touch: 1 },
  portable: { w: 1280, h: 720 }, fenetre: { w: 1024, h: 640 }, hd: { w: 1920, h: 1080 }
};
/* réglages : ceux d'un nouveau joueur, puis tout affiché, puis les tailles extrêmes */
const TOUT = { msgs: 1, radio: 1, cast: 1, chat: 2, chrono: 1, delta: 1, tyres: 1, relative: 1, carmap: 2, map: 1, mirror: 1, tvgfx: 2, spot: 1, racemusic: 1, showFps: 1, hint: 1, pitmode: 1, pitgame: 1, flashbacks: 3 };
const OPTS = { defaut: {}, tout: TOUT, grand: Object.assign({}, TOUT, { hud: 2, txt: 2, tsize: 2, ckhud: 1 }), petit: Object.assign({}, TOUT, { hud: 0 }), gaucher: Object.assign({}, TOUT, { hand: 1, scheme: 1, gearbox: 1 }), anglais: Object.assign({}, TOUT, { lang: 2 }), tele: TOUT, complet: Object.assign({}, TOUT, { ckhud: 1 }) };
const DISPO = { tele: 'tv', complet: 'full' };          // préréglages de disposition

/* horloge posée avant le jeu (l'anti-triche compare ces fonctions à celles du chargement), qui ne suit la simulation qu'une fois allumée */
/* ce qui doit toujours trouver une place : le cacher réglerait la superposition en privant le joueur de l'essentiel */
const JAMAIS = new Set(['tBar', 'mirror', 'qualy', 'tuto', 'elimHud', 'ideeHud', 'wrongWay', 'lights', 'pitgame', 'warn', 'toast', 'banner', 'vscD', 'tower']);
const ATTEND = { toast: 20, mirror: 14, tower: 14, banner: 2, tuto: 2 };          // en demi-secondes : un message peut attendre son tour, le rétroviseur s'effacer le temps des feux
const CLOCK = `(() => { const P = performance.now.bind(performance), Dn = Date.now.bind(Date), st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window), raf = window.requestAnimationFrame.bind(window);
  let v = null, d0 = 0, T = [], id = 1e8;
  performance.now = () => (v == null ? P() : v); Date.now = () => (v == null ? Dn() : d0 + v);
  window.setTimeout = (f, ms, ...a) => { if (v == null) return st(f, ms, ...a); T.push({ id: ++id, t: v + (ms || 0), f, a }); return id; };
  window.clearTimeout = (i) => { if (i > 1e8) T = T.filter((x) => x.id !== i); else ct(i); };
  window.requestAnimationFrame = (f) => (v == null ? raf(f) : window.setTimeout(() => f(v), 16));
  window.__banc = { image: () => new Promise((ok) => raf(() => raf(ok))), on() { v = P(); d0 = Dn() - v; },
    pas(dt) { v += dt * 1000; for (let g = 0; g < 500; g++) { const i = T.findIndex((x) => x.t <= v); if (i < 0) break; const x = T.splice(i, 1)[0]; if (typeof x.f === 'function') x.f(...x.a); } } }; })();`;

/* dans la page : ce qui est peint, et ce qui se touche */
const MESURE = () => {
  const st = document.createElement('style'); st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}#cash.on{opacity:1!important}'; document.head.appendChild(st);
  const HORS = new Set(['stage', 'speedfx', 'drops', 'flagFrame', 'spotL', 'spotR', 'loading', 'raceLoad', 'glLost', 'rotHint', 'cockpitFx']);          // plein écran ou lueur du bord : faits pour passer dessous ou tout couvrir
  const clear = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return true; const p = m[1].split(/[ ,/]+/).map(Number); return p.length > 3 && p[3] < 0.05; };
  /* 1 : une surface ; 2 : du texte seul (bandeau sans fond, large comme l'écran) */
  const peint = (e, s) => {
    if (/^(CANVAS|svg|IMG|INPUT|BUTTON)$/.test(e.tagName)) return 1;
    if (!clear(s.backgroundColor) || s.backgroundImage !== 'none') return 1;
    for (const k of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(s['border' + k + 'Width']) > 0 && s['border' + k + 'Style'] !== 'none' && !clear(s['border' + k + 'Color'])) return 1;
    for (const n of e.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) return 2;
    return 0;
  };
  const nom = (e) => { let x = e; while (x && !x.id && x.parentElement && x.parentElement !== document.body) x = x.parentElement; return (x.id || x.className || x.tagName) + (x === e ? '' : ' ' + e.tagName.toLowerCase() + (e.className && e.className.baseVal === undefined ? '.' + String(e.className).split(' ')[0] : '')); };
  window.__mesure = () => {
    const B = [], X = [], W = innerWidth, H = innerHeight;
    const textes = (e, own) => {          // lignes de texte visibles d'un bloc
      const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), r = document.createRange(); let n;
      while ((n = w.nextNode())) { if (!n.nodeValue.trim()) continue; const p = n.parentElement, s = getComputedStyle(p); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.05 || !p.getClientRects().length) continue;
        r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.width > 2 && q.height > 4) { const m = q.height * 0.18; X.push({ own, n, t: n.nodeValue.trim().slice(0, 24), l: q.left, r: q.right, a: q.top + m, b: q.bottom - m }); } }
    };
    const va = (e, op) => {
      if (HORS.has(e.id)) return; const s = getComputedStyle(e); if (s.display === 'none') return; const o = op * +s.opacity; if (o < 0.08) return;
      const vis = s.visibility !== 'hidden'; let q = e.getBoundingClientRect(); const pt = vis && q.width > 1 && q.height > 1 && peint(e, s);
      if (pt === 2) { const r = document.createRange(); r.selectNodeContents(e); const k = [...r.getClientRects()]; if (!k.length) return; q = { left: Math.min(...k.map((x) => x.left)), right: Math.max(...k.map((x) => x.right)), top: Math.min(...k.map((x) => x.top)), bottom: Math.max(...k.map((x) => x.bottom)) }; q.width = q.right - q.left; q.height = q.bottom - q.top; }
      if (pt) {
        if (q.width * q.height > W * H * 0.9) { for (const c of e.children) va(c, o); return; }
        const t = { e, n: nom(e), l: q.left, r: q.right, a: q.top, b: q.bottom, txt: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 46) }; B.push(t); textes(e, t);
        /* ce qui dépasse du bloc (pastille accrochée à côté) est un bloc à part */
        for (const c of e.querySelectorAll('*')) { const cs = getComputedStyle(c); if (cs.position !== 'absolute' || cs.visibility === 'hidden' || !c.getClientRects().length) continue; const cq = c.getBoundingClientRect(); if (cq.width > 3 && cq.height > 3 && (cq.left > q.right - 2 || cq.right < q.left + 2 || cq.top > q.bottom - 2 || cq.bottom < q.top + 2)) va(c, o); }
        return;
      }
      for (const c of e.children) va(c, o);
    };
    for (const c of document.body.children) if (!/^(SCRIPT|STYLE)$/.test(c.tagName)) va(c, 1);
    const out = [];
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const p = B[i], q = B[j]; if (p.e.contains(q.e) && !(q.l > p.r - 2 || q.r < p.l + 2 || q.a > p.b - 2 || q.b < p.a + 2)) continue;
      const w = Math.min(p.r, q.r) - Math.max(p.l, q.l), h = Math.min(p.b, q.b) - Math.max(p.a, q.a); if (w > 2 && h > 2) out.push({ k: [p.n, q.n].sort().join(' × '), w: Math.round(w), h: Math.round(h), t: p.txt + ' | ' + q.txt });
    }
    for (const p of B) { const d = Math.max(-p.l, p.r - W, -p.a, p.b - H); if (d > 2 && p.r > 0 && p.l < W && p.b > 0 && p.a < H) out.push({ k: p.n + ' sort de l\'écran', w: Math.round(d), h: 0, t: p.txt }); }
    for (let i = 0; i < X.length; i++) for (let j = i + 1; j < X.length; j++) { const p = X[i], q = X[j]; if (p.own !== q.own || p.n === q.n) continue; const w = Math.min(p.r, q.r) - Math.max(p.l, q.l), h = Math.min(p.b, q.b) - Math.max(p.a, q.a); if (w > 2 && h > 2) out.push({ k: 'texte sur texte dans ' + p.own.n, w: Math.round(w), h: Math.round(h), t: p.t + ' | ' + q.t }); }
    /* le milieu de la route : un tiers de la largeur, sous l'horizon ; les messages courts n'y comptent pas, ils passent */
    const cl = W * 0.34, cr = W * 0.66, ca = H * 0.3, cb = H * 0.92; for (const p of B) if (window.__centre && p.e.closest('#hud,#mirror,#tBar,#relative,#tyres,#carMap,#qualy') && p.l < cr && p.r > cl && p.a < cb && p.b > ca) out.push({ k: p.n + ' sur le milieu de la route', w: Math.round(Math.min(p.r, cr) - Math.max(p.l, cl)), h: Math.round(Math.min(p.b, cb) - Math.max(p.a, ca)), t: p.txt });
    return { out, vus: B.map((b) => b.n), caches: [...document.querySelectorAll('.pcache')].map((e) => e.id) };
  };
};

/* un cas : [nom, sport, réglage, vue, mode] */
const VUES = [0, 2, 3, 4], cas = [];
const add = (nm, disc, opt, cam, mode, ec) => cas.push({ nm, disc, opt, cam, mode: mode || 'course', ec, dispo: DISPO[opt] });
async function liste(br) {
  const { page, ctx } = await L.open(br, 'menu=0&fixedres=1', {}); const D = await page.evaluate(() => DISCIPLINES.map((d) => d.id)); await ctx.close();
  const E = Object.keys(ECRANS), O = Object.keys(OPTS);
  const M = ['qualif', 'chrono', 'elim', 'duel', 'fun', 'endurance', 'duo', 'jaune', 'penalites', 'stands', 'pluie', 'tuto', 'mfd', 'rouge', 'flashback', 'ralenti', 'resume', 'photo'];
  if (COMPLET) {
    for (const e of E) { for (const d of D) for (const c of [0, 3]) add(d, d, 'tout', c, 'course', e); for (const o of O) add('gp', 'gp', o, 3, 'course', e); for (const m of M) for (const o of ['tout', 'defaut']) add('gp', 'gp', o, o === 'tout' ? 2 : 3, m, e); }
    return;
  }
  /* tirage : chaque sport une fois, chaque réglage et chaque mode sur le plus petit téléphone et sur un autre écran */
  D.forEach((d, i) => add(d, d, i % 3 ? 'tout' : 'defaut', VUES[i % 4], 'course', E[i % E.length]));
  for (let v = 0; v < 7; v++) add('vues', ['gp', 'kart', 'stock', 'gt'][v % 4], 'defaut', v, 'course', ['petit', 'telephone', 'portable'][v % 3]);
  O.forEach((o, i) => { add('gp', 'gp', o, 3, 'course', 'petit'); add('gp', 'gp', o, 2, 'course', E[1 + i % 6]); });
  M.forEach((m, i) => { add('gp', 'gp', 'tout', 2, m, 'petit'); add('gp', 'gp', m === 'qualif' ? 'defaut' : 'tout', 3, m, E[1 + i % 6]); });
}
const SAVE = (o, c) => ({ 'ovalia.save.v3': JSON.stringify({ v: 3, opt: Object.assign({ quality: 1, qv: 4, hudv: 2, autoLv: 1, qualy: 0, tvintro: 0, lang: 1, cam: c }, o), meta: { tuto: 1, seen: { how: 1, intro: 1 } } }), 'ovalia.welcome.v1': '1' });

async function joue(br, C) {
  const E = ECRANS[C.ec], a = await L.open(br, 'menu=0&fixedres=1&seed=5', { viewport: { width: E.w, height: E.h }, touch: !!E.touch, mobile: !!E.touch, storage: SAVE(OPTS[C.opt], C.cam), init: CLOCK }), p = a.page, vu = new Map(), R = { vus: new Set(), bad: vu, cach: {} };
  await p.evaluate(MESURE);
  const dep = await p.evaluate(([C, E]) => {
    __banc.on(); const G = NASDES.Game; window.__sim = (sec) => { const dt = 1 / 30; for (let i = 0, n = Math.round(sec / dt); i < n; i++) { if (!G.paused || G.runPaused) G.update(dt); __banc.pas(dt); } const cr = CarFar.apply; G.render(); void cr; };
    if (E.touch) { document.body.classList.add('touch'); Input.state.touch = true; Lay.dock(G); }
    const q = Save.quick.last, m = C.mode; G.hideTitle && G.hideTitle(); G.endSpecial(); G.setMode('quick');
    const tab = { elim: 'elim', duel: 'duel', fun: 'fun', chrono: 'tt' }[m];
    if (tab) { G.showQuick(tab); if (m === 'chrono') q.cat = C.disc; G.qFix(q); G.renderQuick(); G.quickAct('go'); }
    else if (m === 'endurance') G.startSpecial('endu');
    else if (m === 'duo') Duo.start(G, 'road', 'gt', 6, 2);
    else { G.profile.opt.qualy = m === 'qualif' ? 1 : 0; G.raceDiscId = C.disc; G.startRace(5); if (m === 'qualif' && G.race.state !== 'qualy') G.race.state = 'menu'; if (G.race.state === 'menu') G.beginRace(); }
    if (G.setPause && G.paused) G.setPause(false);
    if (C.dispo) { Lay.preset(G, C.dispo); G.profile.opt.mirror = 1; }
    ChaseCam.mode = C.cam; window.__centre = C.opt === 'defaut' && (m === 'course' || m === 'qualif'); if (m === 'tuto') { G.root.meta.tuto = 0; Tuto.start && Tuto.start(G); }
    const pl = G.player; AI.make(pl, G.rng, 0, false); pl.ctrl = (c, d) => { if (!c.ai) AI.make(c, G.rng, c.pj.lat, false); return AI.control(c, d, G); };
    return { st: G.race.state, sp: G.special && G.special.id };
  }, [C, E]).catch((e) => ({ err: String(e.message || e).split('\n')[0] }));
  if (dep.err) { await a.ctx.close(); return { err: dep.err }; }
  for (let t = 0; t < SEC; t += 5) {
    const r = await p.evaluate(async ([C, t]) => {
      const G = NASDES.Game, out = [], vus = new Set(), cach = {};
      for (let k = 0; k < 10; k++) {
        const s = t + k / 2;
        if (G.race.state === 'green') {
          if (C.mode === 'jaune' && s === 20) G.incident(G.cars[3], 'crash', 24);
          if (C.mode === 'stands' && s === 15) { G.togglePit(); G.player.tire = 90; }
          if (C.mode === 'mfd' && s % 10 === 8) MFD.toggle(G);
          if (C.mode === 'rouge' && s === 15 && !G.race.red) G.redFlag();
          if (C.mode === 'pluie' && s === 12) { Weather.rain = 1; }
          if (C.mode === 'penalites' && s % 12 === 0) { Rules.penalize(G, G.player, ['limits', 'yellow', 'contact'][(s / 12) % 3]); }
          if (s % 15 === 7) G.player.dz.f += 8;
          if (C.mode === 'flashback' && s === 12) Flashback.open();
          if (C.mode === 'ralenti' && s === 12) G.openReplay();
          if (C.mode === 'resume' && s === 12) G.openSummary();
          if (C.mode === 'photo' && s === 12) G.openPhoto(G.player);
        }
        if (G.qualy && G.qualy.phase === 'garage') Qualy.out(G);
        try { __sim(0.5); } catch (e) { return { err: String(e.stack || e).split('\n').slice(0, 3).join(' | ') }; }
        await __banc.image(); const m = __mesure(); for (const c of m.caches) cach[c] = (cach[c] || 0) + 1; for (const v of m.vus) vus.add(v); for (const o of m.out) out.push(Object.assign({ s }, o));
      }
      return { out, vus: [...vus], cach, st: G.race.state };
    }, [C, t]);
    if (r.err) { R.err = r.err; break; }
    for (const v of r.vus) R.vus.add(v);
    let neuf = false;
    for (const k in r.cach) { if (JAMAIS.has(k) && !R.cach[k]) neuf = true; R.cach[k] = (R.cach[k] || 0) + r.cach[k]; }
    for (const o of r.out) { const e = vu.get(o.k); if (!e) { vu.set(o.k, Object.assign({ n: 1 }, o)); neuf = true; } else { e.n++; if (o.w * Math.max(1, o.h) > e.w * Math.max(1, e.h)) { e.w = o.w; e.h = o.h; e.t = o.t; } } }
    if (IMG && neuf) await p.screenshot({ path: path.join(IMG, [C.ec, C.nm, C.mode, C.opt, C.cam, t].join('-') + '.jpg'), type: 'jpeg', quality: 70 });
  }
  if (a.errs.length) R.err = a.errs[0]; await a.ctx.close(); return R;
}

(async () => {
  const br = await L.browser(); await liste(br);
  const [pi, pn] = arg('part', '1/1').split('/').map(Number), L1 = cas.filter((c, k) => k % pn === pi - 1 && (!VOIR_E || VOIR_E.split(',').includes(c.ec)) && (!VOIR_C || VOIR_C.split(',').some((x) => x === c.opt || x === c.nm || x === c.mode))), tot = new Map(), vus = new Map(), cach = new Map(); let i = 0, nFail = 0;
  const un = async () => {
    while (i < L1.length) {
      const C = L1[i++], R = await joue(br, C).catch((e) => ({ err: String(e.message || e).split('\n')[0] })), nm = [C.ec, C.nm, C.mode, C.opt, 'vue ' + C.cam].join(' · ');
      if (R.err) { nFail++; console.log('ÉCHEC ' + nm + ' : ' + R.err); if (!R.bad) continue; }
      for (const k in R.cach || {}) { const e = cach.get(k) || { n: 0, m: 0, nm }; e.n += R.cach[k]; if (R.cach[k] > e.m) { e.m = R.cach[k]; e.nm = nm; } cach.set(k, e); if (JAMAIS.has(k) && R.cach[k] > (ATTEND[k] || 0)) { nFail++; console.log('ÉCHEC ' + nm + ' : ' + k + ' caché faute de place, ' + R.cach[k] + ' relevés'); } }
      for (const v of R.vus) vus.set(v, (vus.get(v) || 0) + 1);
      if (R.bad.size) nFail++; if (!R.err) console.log((R.bad.size ? 'ÉCHEC ' : 'ok    ') + nm + (R.bad.size ? ' : ' + R.bad.size : ''));
      for (const [k, o] of R.bad) { const e = tot.get(k) || { c: 0, n: 0, w: 0, h: 0, ec: new Set() }; e.c++; e.n += o.n; e.ec.add(C.ec); if (o.w * Math.max(1, o.h) >= e.w * Math.max(1, e.h)) { e.w = o.w; e.h = o.h; e.t = o.t; e.nm = nm + ' à ' + o.s + ' s'; } tot.set(k, e); if (DETAIL) console.log('        ' + k + ' (' + o.w + '×' + o.h + ', ' + o.n + ' fois, ' + o.s + ' s) ' + o.t); }
    }
  };
  await Promise.all(Array.from({ length: PAR }, un));
  if (tot.size) { console.log('\nCe qui se touche :'); for (const [k, e] of [...tot].sort((a, b) => b[1].c - a[1].c)) console.log('  ' + k + ' : ' + e.c + ' courses, ' + e.n + ' relevés, au pire ' + e.w + '×' + e.h + ' px (' + [...e.ec].join(', ') + ')\n      ' + e.nm + ' · ' + e.t); }
  if (cach.size) console.log('\nCachés faute de place : ' + [...cach].map(([k, e]) => k + ' ' + e.n + ' (au pire ' + e.m + ' : ' + e.nm + ')').join(', '));
  console.log('\nÉléments vus : ' + [...vus].map(([k, n]) => k + ' ' + n).join(', '));
  console.log(nFail ? nFail + ' course(s) en échec sur ' + L1.length : 'TOUT PASSE (' + L1.length + ' courses)');
  await br.close(); L.close(); process.exit(nFail ? 1 : 0);
})();

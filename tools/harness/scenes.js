#!/usr/bin/env node
'use strict';
/* Banc des discussions en 3D (docs/SCENES.md).
   A. La vraie boucle du jeu dessine la scène, même quand un menu est resté ouvert dessous (avant : image noire au premier lancement).
   B. Toutes les cartes de l'histoire : le lieu, les plans, les gestes et les objets nommés existent ; aucun texte sans anglais, aucun paramètre oublié.
   C. Chaque lieu se bâtit ; à chaque plan, la tête de celui qui parle est dans l'image ; pieds au sol ; rien d'invalide ; tout est rendu à la fin.
   D. Passer une scène donne les mêmes effets que la lire ; un choix arrête « Passer ».
   E. Les moments de toute carrière (Game.storyChain) : le choix du sponsor paie ce qu'il dit, une seule scène pour une première victoire, le rival après l'arrivée.
   Usage : node tools/harness/scenes.js [--only=A,B,C,D,E] [--lieu=tilleuls,docks] */
const L = require('./lib.js'), fs = require('fs'), path = require('path'), arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const ONLY = arg('only', 'A,B,C,D,E').split(','), LIEU = arg('lieu', ''), KEY = 'ovalia.save.v3', SAVE = (lang) => ({ [KEY]: JSON.stringify({ v: 3, opt: { quality: 5, qv: 4, lang, tvintro: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) });
/* les plans propres aux lieux et les mots peints sur leurs panneaux, lus dans les fichiers des décors */
const JS = path.join(__dirname, '../../js'), CAMS = [...new Set(fs.readdirSync(JS).filter((f) => /^06[nop]/.test(f)).flatMap((f) => [...fs.readFileSync(path.join(JS, f), 'utf8').matchAll(/S\.cams\.(\w+)/g)].map((m) => m[1])))];
const MOTS = [...new Set(fs.readdirSync(JS).filter((f) => /^06[nop]/.test(f)).flatMap((f) => [...fs.readFileSync(path.join(JS, f), 'utf8').matchAll(/\bT_?\('((?:[^'\\]|\\.)+)'\)/g)].map((m) => m[1].replace(/\\'/g, "'"))))];
let bad = 0; const ko = (m) => { bad++; console.log('ÉCHEC  ' + m); }, ok = (m) => console.log('OK     ' + m);
const ST = `(cat, stage) => { const G = NASDES.Game, c = Career.start(1, 77, { cat: cat || 'kart', skill: 50, seasonLen: 0, raceLen: 0 }); c.age = cat && cat !== 'kart' ? 24 : 13; G.root.career = c; G.linkCareer(); G.setMode('career'); const s = c.rc || (c.rc = Object.assign(histDefaults(), { id: 'hbanc1' })); s.name = 'Alex'; s.stage = stage || 's1'; return s; }`;
(async () => {
  const br = await L.browser();
  if (ONLY.includes('A')) {
    const { page, ctx, errs } = await L.open(br, 'fixedres=1', { storage: {}, viewport: { width: 640, height: 360 } }); await page.waitForTimeout(800);
    const m = await page.evaluate((ST) => { const G = NASDES.Game; G.histPlay(eval(ST)(), Hist.scene('pro_a')); return G.m2Open; }, ST);
    await page.waitForFunction(() => Scene3D.on && Scene3D.plan && Scene3D.plan.t > 0.3, null, { timeout: 90000 }).then(() => ok('A. la boucle dessine la scène' + (m ? ', un menu ouvert dessous' : ''))).catch(() => ko('A. la scène ne se dessine pas (menu ouvert dessous : ' + m + ')')); if (!m) ko('A. le menu de bienvenue n\'était pas ouvert : le cas d\'origine n\'est plus essayé'); if (errs.length) ko('A. ' + errs[0]); await ctx.close();
  }
  const { page, ctx, errs } = await L.open(br, 'fixedres=1', { storage: SAVE(2), viewport: { width: 1280, height: 720 }, locale: 'en-US' });
  await page.evaluate(() => Perso.load()); await page.evaluate(L.MOMENT);
  if (ONLY.includes('B')) {
    const r = await page.evaluate(([ST, CAMS, MOTS]) => {
      const st = eval(ST)(), out = [], G = Perso.GESTES, PL = /^(large|deux|epaule|gros|moyen|pilote|reac:.+)$/, OB = Scene3D.objets, reste = new Set(); let n = 0; setLang('en'); I18N.missing.clear(); for (const m of MOTS) T(m);
      const L = HIST_SCENES.concat(RECIT_SCENES, Object.keys(RECIT_SPORT).map((k) => { const r = RECIT_SPORT[k]; return { id: 'sport ' + k, at: r.lieu, cards: [].concat(r.depart || [], r.avance || [], r.win || [], r.pod || []) }; }), ...Object.keys(HIST_END).map((k) => Object.keys(HIST_END[k]).map((o) => ({ id: 'fin ' + k + ' ' + o, k, at: '@fin', cards: HIST_END[k][o] }))));
      for (const cat of ['kart', 'gt', 'sprint', 'derby']) { eval(ST)(cat); for (const b of STORY) L.push(Object.assign(essaiMoment(Game.career, b.id), { id: cat + ' ' + b.id })); } eval(ST)();
      for (const s of L) {
        const c = Game.career; const see = (x, at) => {
          n++; const a = Hist.lieu((x.d && x.d.lieu) || x.at || at), d = x.d || {}, w = (m) => out.push(s.id + ' : ' + m), P = Plateau.LIEUX[a]; if (!P) { reste.add(a); return; }
          if (d.cam && !PL.test(d.cam) && !CAMS.includes(d.cam)) w('plan inconnu : ' + d.cam);
          for (const q of [d].concat(Object.values(d.qui || {}))) { if (q.g && !G[q.g]) w('geste inconnu : ' + q.g); if (q.obj && !OB.includes(q.obj)) w('objet inconnu : ' + q.obj); }
          for (const k of [x.w].concat(d.avec || [], Object.keys(d.qui || {}))) if (k && k !== 'hero' && k !== 'h' && !HIST_WHO[k]) w('personnage inconnu : ' + k);
          if (x.t) { const t = T(x.t, Object.assign(Hist.params(Object.assign({}, st, { stage: HIST_SEASONS[s.k] ? s.k : 's1' })), x.p)); if (/\{\w+\}/.test(t)) w('paramètre oublié : ' + t.slice(0, 60)); }
          for (const q of x.ask || []) { T(q.t); for (const z of q.then || []) see(z, x.at || at); }
        }; for (const x of s.cards) see(x, s.at || 'tilleuls');
      }
      return { n, reste: [...reste], out: [...new Set(out)], sans: [...I18N.missing].filter((k) => !/^\{\w+\}$/.test(k)) };
    }, [ST, CAMS, MOTS]);
    for (const m of r.out.slice(0, 20)) ko('B. ' + m); if (r.sans.length) ko('B. sans anglais : ' + r.sans.slice(0, 6).join(' | ')); if (r.reste.length) console.log('       portraits dessinés, lieux sans décor en 3D : ' + r.reste.join(', ')); if (!r.out.length && !r.sans.length) ok('B. ' + r.n + ' cartes : lieux, plans, gestes, objets et anglais');
  }
  if (ONLY.includes('C')) {
    await page.evaluate(() => { setLang('en'); });
    const ids = LIEU ? LIEU.split(',') : await page.evaluate(() => Object.keys(Plateau.LIEUX));
    for (const at of ids) {
      const t0 = Date.now(), n0 = errs.length; await page.evaluate(([ST, at]) => { window.__warn = []; const w = console.warn; if (!window.__w) { window.__w = 1; console.warn = (...a) => { window.__warn.push(a.map(String).join(' ')); w.apply(console, a); }; } const P = Plateau.LIEUX[at], qui = P.gens || ['odile', 'sam']; NASDES.Game.histPlay(eval(ST)(P.cat || 'kart'), { id: '', at, cards: [{ w: qui[0], t: 'Test.' }, { w: qui[1], t: 'Test.' }] }); }, [ST, at]);
      const pret = await page.waitForFunction(() => Scene3D.on && !document.getElementById('hscene').classList.contains('attend'), null, { timeout: 120000 }).then(() => 1).catch(() => 0); if (!pret) { ko('C. ' + at + ' : la scène ne s\'ouvre pas'); await page.evaluate(() => NASDES.Game.histStop()); continue; }
      const r = await page.evaluate(() => {
        const out = [], S = Scene3D.scene, P = Scene3D.gens, V = new THREE.Vector3(), ks = Object.keys(P).filter((k) => k !== 'hero'); Scene3D.horloge = 50; let h = 50;
        for (const [n, k] of [['large', ks[0]], ['deux', ks[0]], ['epaule', ks[0]], ['gros', ks[0]], ['moyen', 'hero'], ['gros', ks[1]], ['epaule', ks[1]]]) { if (!P[k]) continue; Scene3D.filme(n, P[k]); for (let i = 0; i < 4; i++) { h += 0.05; Scene3D.horloge = h; Scene3D.image(); } S.sc.updateMatrixWorld(true); Scene3D.cam.updateMatrixWorld(true); P[k].bones.head.getWorldPosition(V); V.y += 0.07; const f = V.clone().project(Scene3D.cam); if (Math.abs(f.x) > 0.94 || f.y > 0.94 || f.y < -0.3 || f.z > 1) out.push(n + ' ' + k + ' : tête hors de l\'image (' + f.x.toFixed(2) + ', ' + f.y.toFixed(2) + ')'); }
        for (const k in P) { const y = Math.min(P[k].bones.footL.getWorldPosition(V).y, P[k].bones.footR.getWorldPosition(V).y); if (!isFinite(y) || y < 0 || y > 0.35) out.push(k + ' : pied à ' + y); }
        let m = 0; S.sc.traverse((o) => { if (o.isMesh) m++; if (!isFinite(o.position.x + o.position.y + o.position.z)) out.push('position invalide'); if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position && !isFinite(o.geometry.attributes.position.array[0])) out.push('forme invalide'); }); Scene3D.horloge = null; const w = window.__warn.slice(); NASDES.Game.histStop();
        return { out: [...new Set(out)], m, w, reste: Object.keys(Scene3D.gens).length + (Scene3D.scene ? 1 : 0) + (document.body.classList.contains('sc3') ? 1 : 0), sans: [...I18N.missing].slice(0, 4) };
      });
      for (const m of r.out) ko('C. ' + at + ' : ' + m); if (r.w.length) ko('C. ' + at + ' : ' + r.w[0].slice(0, 200)); if (r.reste) ko('C. ' + at + ' : la scène n\'est pas rendue'); if (errs.length > n0) ko('C. ' + at + ' : ' + errs[n0]);
      if (!r.out.length && !r.w.length) ok('C. ' + at.padEnd(10) + ' ' + r.m + ' objets, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
    }
  }
  if (ONLY.includes('D')) {
    const joue = (passe) => page.evaluate(async ([ST, passe]) => {
      const G = NASDES.Game, st = eval(ST)(), w = (f) => new Promise((o) => { const t = setInterval(() => { if (f()) { clearInterval(t); o(); } }, 15); }); let fin = 0, choix = 0, vues = 0; G._sans3d = true; G.histPlay(st, Hist.scene('s1_new'), () => { fin = 1; });
      for (let i = 0; i < 60 && !fin; i++) { const x = G.histNow(); if (!x) break; await w(() => !G.histNow() || !G.histNow().wait); vues++; if (x.c.ask) { choix++; x.choisir(0); } else if (passe) x.passer(); else { x.finir(); x.suite(); } } G._sans3d = false;
      return { fin, choix, vues, rel: JSON.stringify(st.rel), flags: JSON.stringify(st.flags), seen: !!st.seen.s1_new, open: G.storyOpen };
    }, [ST, passe]);
    const a = await joue(false), b = await joue(true); if (!a.fin || !b.fin || a.open || b.open) ko('D. la scène ne finit pas'); else if (a.rel !== b.rel || a.flags !== b.flags || !b.seen) ko('D. passer change les effets : ' + a.flags + ' / ' + b.flags); else if (b.choix !== 1) ko('D. « Passer » a sauté le choix'); else if (b.vues >= a.vues) ko('D. « Passer » ne passe rien'); else ok('D. passer : mêmes effets, le choix reste au joueur (' + b.vues + ' cartes au lieu de ' + a.vues + ')');
  }
  if (ONLY.includes('E')) {
    const r = await page.evaluate(async (ST) => {
      const G = NASDES.Game, out = [], st = eval(ST)('gt'), c = G.career, w = (f) => new Promise((o) => { let n = 0; const t = setInterval(() => { if (f() || n++ > 200) { clearInterval(t); o(); } }, 15); }); c.started = true; const vu = (id) => !!c.story.seen[id], ouvert = () => { const x = G.histNow(); return x && (x.s.moment || (x.s.id || 'recit')); };
      /* l'ordre d'une carrière neuve : l'ouverture, l'arrivée dans le sport, puis le rival */
      const ordre = [ouvert()]; G.enterHub(); for (let n = 0; n < 60 && G.histNow(); n++) { const m = ouvert(); if (ordre[ordre.length - 1] !== m) ordre.push(m); const x = G.histNow(); await w(() => !G.histNow() || !G.histNow().wait); if (x.c.ask) x.choisir(0); else x.passer(); } out.push(['ordre', ordre.filter(Boolean).join(' > '), 'prologue > recit > rival_intro']);
      /* le sponsor insistant : la somme annoncée, une seule fois, et le moment noté vu */
      c.season = 2; c.round = 3; const m0 = c.money, prix = sponsorCash(c, 'risk'); let fin = 0; G.storyChain({}, () => { fin++; }); out.push(['sponsor', ouvert(), 'sponsor_choice']); G.histFinir(0); out.push(['argent', c.money - m0 + '/' + fin + '/' + vu('sponsor_choice'), prix + '/1/true']);
      /* première victoire : le récit la raconte, storyChain se tait et la note vue */
      c.totals.wins = 1; c.totals.races = 5; c.rc.q = ['m:m_win1']; fin = 0; G.storyChain({ last: { rank: 1, out: false, venue: 'Essai', wet: 0, sky: 'day' } }, () => { fin++; }); out.push(['victoire', (ouvert() || '-') + '/' + fin + '/' + vu('first_win'), '-/1/true']);
      if (G.histNow()) G.histStop(); return out;
    }, ST);
    for (const [n, a, b] of r) if (String(a) === String(b)) ok('E. ' + n + ' : ' + a); else ko('E. ' + n + ' : ' + a + ' au lieu de ' + b);
  }
  if (errs.length) ko('erreur de page : ' + errs[0]); console.log(bad ? bad + ' ÉCHEC(S)' : 'TOUT PASSE'); await ctx.close(); await br.close(); L.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

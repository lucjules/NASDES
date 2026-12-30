#!/usr/bin/env node
'use strict';
/* Planche des discussions en 3D (docs/SCENES.md), pour les juger comme un joueur : le vrai jeu, la vraie image, le vrai texte.
   Un lieu, plan par plan  : node tools/scenes/planche.js dossier --lieu=tilleuls,aube [--plans=large,deux,epaule,gros,pilote,arrivee] [--qui=odile,sam]
   Une scène, carte à carte : node tools/scenes/planche.js dossier --scene=pro_a,s1_new [--choix=0,1] [--own] [--flags=p_beat,wash] [--cartes=1,3]
   Un sport                 : --cat=freg --scene=depart,avance,m_win1,m_pod1,m_slump,m_mate,m_move
   Un moment de carrière    : --cat=gt --scene=prologue,rival_intro,sponsor_choice… (les identifiants de STORY, 13b-meta.js)
   Communs : [--lv=7] [--w=1280 --h=720] [--t=2.2 (secondes avant l'image)] [--lang=en] [--age=12] [--cat=kart] [--mobile]
   --mobile : téléphone (toucher, --w et --h à donner). Le temps est figé par Scene3D.horloge : une image ne dépend pas de la machine. */
const L = require('../harness/lib.js'), fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; }, has = (k) => process.argv.includes('--' + k);
const OUT = process.argv[2], W = +arg('w', 1280), H = +arg('h', 720), LV = +arg('lv', 7), TT = +arg('t', 2.2), EN = arg('lang', 'fr') === 'en';
/* seule la boucle du jeu s'arrête : la scène n'avance que par image() */
const FIGE = '(() => { const R = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.__fige && f.name === "frame" ? 0 : R(f)); })();';
(async () => {
  if (!OUT) { console.log('Dossier de sortie manquant'); process.exit(1); } fs.mkdirSync(OUT, { recursive: true });
  const br = await L.browser(), { page, errs } = await L.open(br, 'fixedres=1&seed=3', { init: FIGE, timeout: 240000, viewport: { width: W, height: H }, touch: has('mobile'), mobile: has('mobile'), dpr: has('mobile') ? 2 : 1, locale: EN ? 'en-US' : 'fr-FR',
    storage: { 'ovalia.save.v3': JSON.stringify({ v: 3, opt: { quality: 3, qv: 4, lang: EN ? 2 : 1, tvintro: 0 }, meta: { tuto: 1, seen: { how: 1, intro: 1 } } }) } });
  await page.evaluate(([lv, age, own, flags, cat]) => {
    window.__fige = true; const G = NASDES.Game; G.profile.opt.quality = lv; G.renderer.setPixelRatio(window.devicePixelRatio || 1); G.resize && G.resize();
    const c = Career.start(1, 77, { cat, skill: 50, seasonLen: 0, raceLen: 0 }); G.root.career = c; G.linkCareer(); G.setMode('career'); if (age) c.age = age; c.driver = Object.assign({}, c.driver, { name: 'Alex', num: 24 });
    const st = window.__st = Object.assign(histDefaults(), { id: 'hessai1', name: 'Alex', num: 24, stage: 's1' }); st.own = own ? 1 : 0; if (cat !== 'kart') { c.rc = st; Recit.sync(c); } for (const f of flags) if (f) st.flags[f] = 1; c.rc = st; st.stage = cat === 'kart' ? 's1' : '';
  }, [LV, +arg('age', arg('cat', 'kart') === 'kart' ? 12 : 21), has('own'), arg('flags', '').split(','), arg('cat', 'kart')]);
  await page.evaluate(L.MOMENT);
  /* avance la scène de t secondes, dessine une image */
  const image = (t) => page.evaluate((t) => { let h = window.__h || 100; const n = Math.max(1, Math.round(t / 0.05)); const R = NASDES.Game.renderer, r0 = R.render; R.render = () => {}; Scene3D.horloge = h; Scene3D.image(); for (let i = 0; i < n; i++) { h += 0.05; Scene3D.horloge = h; Scene3D.image(); } R.render = r0; h += 0.016; Scene3D.horloge = h; window.__h = h; R.info.autoReset = false; R.info.reset(); const t0 = performance.now(); Scene3D.image(); R.getContext().finish(); const i = R.info.render; R.info.autoReset = true; return i.triangles + ' triangles, ' + i.calls + ' dessins, ' + Math.round(performance.now() - t0) + ' ms'; }, t);
  const pret = () => page.waitForFunction(() => Scene3D.on && document.getElementById('hscene') && !document.getElementById('hscene').classList.contains('attend') && document.querySelector('#hsnoir').className === '', null, { timeout: 240000, polling: 100 });
  const prise = async (nom, t) => { await pret(); await page.evaluate(() => { const e = document.getElementById('hsnoir'); if (e) e.style.transition = 'none'; }); const i = await image(t); await page.screenshot({ path: path.join(OUT, nom + '.png') }); console.log(nom.padEnd(28) + i); };
  const lieux = arg('lieu', ''), scenes = arg('scene', '');
  if (lieux) for (const at of lieux.split(',')) {
    const t0 = Date.now(), qui = arg('qui', 'odile,teo').split(',');
    await page.evaluate(([at, qui]) => { NASDES.Game.histPlay(window.__st, { id: '', at, cards: qui.map((w, i) => ({ w, t: i ? 'Voilà.' : 'Le kart ne fait pas de miracles : il fait ce que tu lui demandes. Tu me fais trois tours, sans te presser.' })) }); }, [at, qui]);
    await pret(); await page.waitForTimeout(150);
    const plans = arg('plans', '') ? arg('plans', '').split(',') : ['large', 'deux', 'epaule', 'gros', 'pilote'].concat(await page.evaluate((at) => Object.keys(Scene3D.scene.cams), at));
    for (const n of plans) { await page.evaluate((n) => { const P = Scene3D.gens, k = Object.keys(P).find((x) => x !== 'hero'); Scene3D.filme(n === 'pilote' ? 'moyen' : n, n === 'pilote' ? P.hero : P[k]); }, n); await prise(at + '-' + n, n === plans[0] ? TT : 0.6); }
    console.log(at + ' : ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s'); await page.evaluate(() => NASDES.Game.histStop());
  }
  /* bilans de fin de saison : --fin=s1,s2,s3 */
  if (arg('fin', '')) await page.evaluate((L) => { for (const k of L) for (const o of ['ok', 'title', 'fail', 'forced']) if (HIST_END[k][o]) HIST_SCENES.push({ id: 'fin_' + k + '_' + o, k, on: 'go', at: '@fin', cards: HIST_END[k][o] }); }, arg('fin', '').split(','));
  const choix = arg('choix', '0').split(',').map(Number), seules = arg('cartes', '').split(',').filter(Boolean).map(Number);
  if (scenes) for (const id of scenes.split(',')) {
    const ok = await page.evaluate((id) => { if (id === 'interview') { window.__fin = 0; NASDES.Game.showInterview({ rank: 2 }, () => { window.__fin = 1; }); return 1; } const c = NASDES.Game.career, R = RECIT_SPORT[c.cat], s = R && (id === 'depart' || id === 'avance') ? { id: '', at: R.lieu, cards: R[id] } : STORY.some((b) => b.id === id) ? essaiMoment(c, id) : Hist.scene(id) || Recit.moment(c, id); if (!s) return 0; if (s.k && HIST_SEASONS[s.k]) window.__st.stage = s.k; window.__fin = 0; NASDES.Game.histPlay(window.__st, s, () => { window.__fin = 1; }); return 1; }, id); if (!ok) { console.log('scène inconnue : ' + id); continue; }
    for (let n = 1, q = 0; n < 40; n++) {
      if (await page.evaluate(() => window.__fin)) break; await pret().catch(() => {}); await page.waitForTimeout(80);
      const c = await page.evaluate(() => { const x = NASDES.Game.histNow(); if (!x) return null; x.finir(); return { ask: !!x.c.ask, w: x.c.w || '', plan: Scene3D.plan && Scene3D.plan.n, lieu: Scene3D.lieu, t: document.querySelector('#hscene .hstext').textContent.slice(0, 60) }; }); if (!c) break;
      if (!seules.length || seules.includes(n)) { await prise(id + '-' + String(n).padStart(2, '0'), TT); console.log('   ' + c.lieu + ' · ' + (c.w || '—') + ' · ' + c.plan + ' · ' + (c.ask ? '(choix)' : c.t)); }
      await page.evaluate(([ask, k]) => { const x = NASDES.Game.histNow(); if (ask) x.choisir(Math.min(k, x.c.ask.length - 1)); else x.suite(); }, [c.ask, choix[Math.min(q, choix.length - 1)]]); if (c.ask) q++; await page.waitForTimeout(120);
    }
  }
  if (errs.length) console.log('ERREURS\n' + errs.slice(0, 6).join('\n')); await br.close(); L.close();
})().catch((e) => { console.error(e); process.exit(1); });

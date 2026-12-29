#!/usr/bin/env node
'use strict';
/* Replays gardés (js/15zzzo-replays.js, docs/REPLAYS.md). Le navigateur est vraiment fermé puis rouvert, avec le même dossier de profil.
   A. plusieurs courses gardées (époque, ciel qui tombe et averse, plusieurs classes, Kart fun, sauts, carrière) ; jeu fermé, rouvert : la liste est là,
      et chaque replay remet les mêmes voitures (modèle, couleurs, numéro, sponsors, nom), aux mêmes endroits, sous le même temps, avec les mêmes temps forts ;
   B. les cinq caméras, ◀ ▶ (jamais une voiture absente), la photo ; Échap revient à la liste ; la course d'après n'a rien gardé du replay ;
   C. place pleine : le jeu demande, puis remplace le plus ancien ; Effacer demande deux appuis ; « Tout effacer » vide la liste ;
   D. replay abîmé, circuit retouché, circuit supprimé, autre version : refusés proprement, le jeu reste utilisable ;
   E. téléphone et anglais : boutons dans l'écran, rien sans traduction.
   Usage : node tools/harness/replays-gardes.js [--only=gp60,fun] [--out=dossier] */
const fs = require('fs'), os = require('os'), path = require('path'), { chromium } = require('playwright'), L = require('./lib.js');
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.split('=').slice(1).join('=') : d; };
const OUT = arg('out', ''), ONLY = arg('only', '').split(',').filter(Boolean), fails = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ÉCHEC ') + m); if (!c) fails.push(m); }; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ovalia-rj-')), errs = [];
const br = { newContext: (o) => chromium.launchPersistentContext(DIR, Object.assign({}, o, { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })) };
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/saves-v4/carriere.json'), 'utf8'));
const SAVE = JSON.stringify(Object.assign({}, FIX, { opt: Object.assign({}, FIX.opt, { quality: 1, qualy: 0, tvintro: 0, lang: 1, msgs: 0 }), meta: Object.assign({}, FIX.meta, { tuto: 1 }) }));
const store = { 'ovalia.save.v3': SAVE, 'ovalia.welcome.v1': '1' };
let ctx, page;
async function ouvre(q, o) { const r = await L.open(br, q || 'fixedres=1&seed=3', Object.assign({ storage: store }, o)); ctx = r.ctx; page = r.page; page._errs = r.errs; await page.evaluate(() => Rejeux.load()); }
async function ferme() { errs.push(...page._errs); await ctx.close(); }
const shot = async (n) => { if (OUT) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(OUT, n + '.png') }); } };
/* empreinte d'une course : pour chaque voiture, son allure (carrosserie neuve comprise) et sa place à quelques instants */
const EMP = `window.__emp = () => { const G = NASDES.Game, h = (a) => { let x = 5381; for (let i = 0; i < a.length; i += 7) x = (x * 33 + Math.round(a[i] * 1000)) | 0; return x; }, P = Replay.P, o = { cars: {}, pos: [], wx: [] };
  for (const c of G.cars) if (!c.absent) o.cars[c.idx] = [c.name, c.num, c.color, c.accent, c.kind, c.mdl, c.comp, c.cls | 0, (c.spo || []).join('.'), c.restPos.length, h(c.restPos), h(c.baseCol), c.stkMesh ? 1 : 0, c.decals.material.uuid === decalMat.uuid ? 1 : 0].join('|');
  P.playing = false; const len = Replay.length; for (const k of [0.02, 0.3, 0.55, 0.8, 1]) { Replay.seek(len * k, G); o.pos.push(G.cars.map((c) => c.absent ? null : [c.gone ? 0 : 1, c.x, c.z, c.y, c.th])); o.wx.push([Weather.rain, Weather.wet, G.look.sun, G.look.night ? 1 : 0]); }
  o.len = +len.toFixed(1); o.mk = G._rpMk.length; o.track = Track.def.id; o.boxes = PitLayout.want.n; return o; };`;
const CAS = [
  { id: 'gp60', q: { cat: 'gp', era: 'gp60', track: 'road' }, sec: 40 },
  { id: 'soir', q: { cat: 'stock', track: 'inter', sky: 'dusk' }, opt: { weather: 3 }, sec: 60, laps: 5 },
  { id: 'classes', disc: 'proto', track: 'road', sec: 35 },
  { id: 'fun', fun: 1, sec: 30 },
  { id: 'sauts', disc: 'monster', track: 'stadium', sec: 30 },
  { id: 'carriere', career: 1, sec: 35 }
].filter((c) => !ONLY.length || ONLY.includes(c.id));
(async () => {
  await ouvre('menu=0&fixedres=1&seed=3'); const ref = {};
  for (const C of CAS) {
    await page.evaluate((C) => {
      const G = NASDES.Game, q = Save.quick.last; if (Replay.on.v) G.closeReplay(true); G.goHome(); G.hideTitle();
      if (C.career) { const c = Save.careers()[0]; G.openCareerId(c.id); Temps.toRace(G.career); G.hideHub(); G.startRace(5); }
      else if (C.fun) { G.setMode('quick'); G.showQuick('fun'); G.quickAct('go'); }
      else { G.setMode('quick'); Object.assign(Save.quick.last, { sky: 'day', era: '' }, C.q || {}); if (C.opt) Object.assign(G.profile.opt, C.opt); else G.profile.opt.weather = 0; G.raceDiscId = C.disc || CAT[C.q.cat].disc; G.trackOverride = C.track || C.q.track; G.startRace(5); }
      if (G.race.state === 'menu') G.race.state = 'grid'; if (C.laps) G.race.laps = C.laps;
    }, C);
    for (let t = 0; t < C.sec + 12; t += 4) { const s = await L.sim(page, 4, { drawEvery: 0 }); if (s.err) { ok(false, C.id + ' : ' + s.err); break; } }
    await page.evaluate(EMP);
    ref[C.id] = await page.evaluate(async () => { const G = NASDES.Game; G.race.state = 'finished'; G.race.endT = 99; G._podDone = true; const r = await Rejeux.keep(), id = Rejeux.list[0] && Rejeux.list[0].id, raw = Replay.bytes, o = G.openReplay(); const e = window.__emp(); G.closeReplay(true); return Object.assign(e, { r, o, id, raw, size: Rejeux.list[0].size, st: Rejeux.state(), cls: new Set(G.cars.filter((c) => !c.absent).map((c) => c.kind)).size }); });
    const x = ref[C.id]; ok(x.r && x.o && x.st === 'ok', C.id + ' : gardé (' + x.track + ', ' + Object.keys(x.cars).length + ' voitures, ' + x.len + ' s, ' + Math.round(x.size / 1024) + ' Ko au lieu de ' + Math.round(x.raw / 1024) + ')');
    ok(!(await page.evaluate(() => Rejeux.keep())), C.id + ' : un deuxième appui ne le garde pas deux fois');
  }
  await ferme(); await ouvre();          // jeu fermé, rouvert
  const n = await page.evaluate(() => [Rejeux.list.length, $('tReplays').hidden, $('tReplaysSub').textContent]); ok(n[0] === CAS.length && !n[1], 'jeu fermé puis rouvert : ' + n[0] + ' replays à l\'accueil (« ' + n[2] + ' »)');
  await page.click('#tReplays'); await page.waitForTimeout(300); await shot('liste');
  for (const C of CAS) {
    const A = ref[C.id]; await page.click('[data-pn="rj.play:' + A.id + '"]'); await page.waitForFunction(() => Replay.on.v && !Rejeux.busy, null, { timeout: 60000 }); await page.evaluate(EMP);
    const B = await page.evaluate(() => { const G = NASDES.Game, o = window.__emp(), P = Replay.P; o.cams = []; for (let i = 0; i < 5; i++) { G.replayCam(); const e = G.camera.position; o.cams.push(isFinite(e.x + e.y + e.z) ? P.cam : 'NaN'); } o.abs = 0; for (let i = 0; i < 40; i++) { G.replayFocus(1); if (G.cars[P.focus].absent) o.abs++; } G.openPhoto(P.fcar); o.photo = Photo.on; G.closePhoto(); o.keep = getComputedStyle($('rpKeep')).display; return o; });
    await L.image(page, true); await page.evaluate(() => { Replay.P.cam = 1; Replay.seek(20, NASDES.Game); NASDES.Game.render(); }); await shot('revoir-' + C.id); await L.image(page, false);
    const dc = Object.keys(A.cars).filter((k) => A.cars[k] !== B.cars[k]); ok(!dc.length && Object.keys(B.cars).length === Object.keys(A.cars).length, C.id + ' : mêmes voitures' + (dc.length ? ' — ' + dc.length + ' différentes : ' + A.cars[dc[0]] + ' / ' + B.cars[dc[0]] : ''));
    let e = 0, v = 0; A.pos.forEach((P, i) => P.forEach((p, k) => { if (!p) return; const q = B.pos[i][k]; if (!q || q[0] !== p[0]) { v++; return; } if (p[0]) e = Math.max(e, Math.hypot(p[1] - q[1], p[2] - q[2], p[3] - q[3]), Math.abs(p[4] - q[4])); })); ok(!v && e < 0.02, C.id + ' : mêmes places (écart ' + (e * 1000).toFixed(1) + ' mm' + (v ? ', ' + v + ' présences fausses' : '') + ')');
    const w = Math.max(...A.wx.map((a, i) => Math.max(...a.map((x, k) => Math.abs(x - B.wx[i][k]))))), ch = A.wx.some((a) => a.some((x, k) => Math.abs(x - A.wx[0][k]) > 0.02)); ok(w < 0.02 && (C.id !== 'soir' || ch), C.id + ' : même temps et même ciel' + (ch ? ', qui changent pendant la course' : '') + (w < 0.02 ? '' : ' ' + JSON.stringify([A.wx, B.wx])));
    ok(A.mk === B.mk && A.track === B.track && A.boxes === B.boxes && A.len === B.len, C.id + ' : mêmes repères (' + B.mk + '), même circuit, mêmes stands'); ok(B.cams.join() === '1,2,3,4,0' && !B.abs && B.photo && B.keep === 'none', C.id + ' : cinq caméras, ◀ ▶ sans voiture absente, photo');
    if (C === CAS[0]) await page.keyboard.press('Escape'); else await page.click('#rpClose');
    await page.waitForFunction(() => !Replay.on.v && NASDES.Game.panelOpen && !Loader.busy, null, { timeout: 60000 });
    const f = await page.evaluate(() => { const G = NASDES.Game; return [G.race.state, G.special, G.titleOpen, G.panelKind, document.body.className.match(/replay|rejeu/), G.player.name, G.cars.some((c) => c.rjMdl != null || c.spoFix), Save.careers().length, G.root.garage && G.root.garage.raceNo]; }); ok(f[0] === 'menu' && !f[1] && f[2] && f[3] === 'replays' && !f[4] && !f[6], C.id + ' : fermé, retour à la liste');
  }
  /* la course d'après : la même qu'après un démarrage neuf */
  const course = () => page.evaluate(() => { const G = NASDES.Game, h = (a) => { let x = 7; for (let i = 0; i < a.length; i += 11) x = (x * 31 + Math.round(a[i] * 1000)) | 0; return x; }; G.panelThen = null; if (G.panelOpen) G.closePanel(); G.hideTitle(); G.setMode('quick'); Object.assign(Save.quick.last, { sky: 'day', era: '' }); G.profile.opt.weather = 0; G.raceDiscId = 'gt'; G.trackOverride = 'road'; G.startRace(9); for (let i = 0; i < 900; i++) G.simStep(1 / 60); return G.cars.map((c) => c.absent ? 0 : [c.name, c.num, c.mdl, h(c.restPos), h(c.baseCol), c.x.toFixed(6), c.z.toFixed(6)].join()).join(';'); });
  const apres = await course(), save = await page.evaluate(() => localStorage.getItem('ovalia.save.v3') || ''); await ferme(); await ouvre('menu=0&fixedres=1&seed=3'); ok(apres === await course(), 'la course d\'après un replay est la même qu\'après un démarrage neuf'); ok(!/rejeu/.test(save), 'rien du replay dans la sauvegarde du jeu');
  /* C. place pleine */
  const faux = (o) => page.evaluate((o) => new Promise((okk) => { const r = indexedDB.open('ovalia-replays'); r.onsuccess = () => { const t = r.result.transaction(['meta', 'data'], 'readwrite'), m = t.objectStore('meta'); if (o.vide) { m.clear(); t.objectStore('data').clear(); } for (let i = 0; i < (o.n || 0); i++) { const id = 'f' + i; m.put(Object.assign({ id, v: 1, at: 1000 + i, track: 'road', name: 'X', disc: 'gt', era: '', fun: 0, mode: 'Course rapide', dur: 60, rank: 1, n: 20, size: 1000 }, o.m)); t.objectStore('data').put({ id }); } t.oncomplete = () => { r.result.close(); Rejeux.load().then(okk); }; }; }), o).then(() => 0);
  await faux({ vide: 1, n: 20 }); let r = await page.evaluate(async () => { const o = []; o.push(await Rejeux.keep(), Rejeux.state(), Rejeux.list.length); o.push(await Rejeux.keep(), Rejeux.state(), Rejeux.list.length, Rejeux.list.some((x) => x.id === 'f0'), Rejeux.list.some((x) => x.id === 'f1')); return o; });
  ok(r.join() === 'false,full,20,true,ok,20,false,true', '20 replays : le jeu demande, puis remplace seulement le plus ancien (' + r.join(' ') + ')');
  await page.evaluate(() => { const G = NASDES.Game; G.startRace(4); for (let i = 0; i < 700; i++) G.simStep(1 / 60); }); await faux({ vide: 1, n: 3, m: { size: 20 * 1048576 } }); r = await page.evaluate(async () => [await Rejeux.keep(), Rejeux.state(), await Rejeux.keep(), Rejeux.list.length, Rejeux.used() <= Rejeux.cap()]); ok(r.join() === 'false,full,true,3,true', '60 Mo atteints : pareil (' + r.join(' ') + ')');
  await page.evaluate(() => { const G = NASDES.Game; G.goHome(); Rejeux.show(); }); const bt = async (s) => { await page.click(s); await page.waitForTimeout(250); return page.evaluate(() => Rejeux.list.length); };
  r = [await bt('[data-pn="rj.del:f2"]'), await bt('[data-pn="rj.del:f2"]'), await bt('[data-pn="rj.all"]'), await bt('[data-pn="rj.all"]')]; ok(r.join() === '3,2,2,0', 'effacer : deux appuis à chaque fois (' + r.join(' ') + ')'); ok(await page.evaluate(() => $('tReplays').hidden && /Aucun replay/.test($('pnL').textContent)), 'liste vide : le jeu le dit, et le bouton de l\'accueil disparaît');
  /* D. replays impossibles à relire */
  await page.evaluate(async () => { const G = NASDES.Game; G.panelThen = null; G.closePanel(); G.hideTitle(); G.raceDiscId = 'gt'; G.trackOverride = 'road'; G.startRace(4); for (let i = 0; i < 700; i++) G.simStep(1 / 60); await Rejeux.keep(); G.goHome(); Rejeux.show(); });
  const casse = (k) => page.evaluate((k) => new Promise((okk) => { const r = indexedDB.open('ovalia-replays'), id = Rejeux.list[0].id; r.onsuccess = () => { const t = r.result.transaction(['meta', 'data'], 'readwrite'), M = t.objectStore('meta'), D = t.objectStore('data'), a = M.get(id), b = D.get(id); b.onsuccess = () => { const m = a.result, d = b.result; window.__m0 = window.__m0 || JSON.stringify(m); window.__d0 = window.__d0 || d; const m1 = JSON.parse(window.__m0), d1 = Object.assign({}, window.__d0); if (k === 'coupe') d1.buf = d1.buf.slice(0, 5000); if (k === 'trace') d1.sig = d1.sig.map((x) => x + 9); if (k === 'circuit') m1.track = 'nexistepas'; if (k === 'version') m1.v = 99; if (k === 'absent') { M.put(m1); D.delete(id); } else { M.put(m1); D.put(d1); } }; t.oncomplete = () => { r.result.close(); Rejeux.load().then(() => Rejeux.play(id)).then((v) => okk([v, $('toast').textContent, NASDES.Game.race.state, !!Rejeux.now, NASDES.Game.titleOpen, Replay.on.v])); }; }; }), k);
  for (const [k, re] of [['coupe', /abîmé/], ['trace', /a changé/], ['circuit', /n'existe plus/], ['version', /autre version/], ['absent', /abîmé/]]) { const x = await casse(k); ok(!x[0] && re.test(x[1]) && x[2] === 'menu' && !x[3] && x[4] && !x[5], 'replay illisible (' + k + ') : « ' + x[1] + ' »'); }
  ok((await casse('bon'))[0], 'le même, réparé, se relit'); await page.evaluate(() => NASDES.Game.closeReplay()); await page.waitForFunction(() => NASDES.Game.panelOpen); await ferme();
  /* E. téléphone, en anglais */
  await ouvre('fixedres=1&seed=3', { viewport: { width: 740, height: 360 }, touch: true, mobile: true, storage: Object.assign({}, store, { 'ovalia.save.v3': SAVE.replace('"lang":1', '"lang":2') }) });
  const inside = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => getComputedStyle(e).display !== 'none').map((e) => { const q = e.getBoundingClientRect(); return q.width > 20 && q.left >= 0 && q.right <= innerWidth + 1 && q.top >= 0 && q.bottom <= innerHeight + 1; }), sel);
  ok((await inside('#tReplays,#tStory,#tCont')).every(Boolean), 'téléphone : les boutons de l\'accueil tiennent dans l\'écran'); await shot('tel-accueil'); await page.evaluate(() => Rejeux.show()); await page.waitForTimeout(300); ok((await inside('.rjr .chip,#pnBack')).every(Boolean), 'téléphone : la liste tient dans l\'écran'); await shot('tel-liste');
  await page.evaluate(() => { I18N.missing.clear(); NASDES.Game.renderPanel(); Rejeux.play(Rejeux.list[0].id); }); await page.waitForFunction(() => Replay.on.v, null, { timeout: 60000 }); await page.waitForTimeout(500); ok((await inside('#replay .btn')).every(Boolean), 'téléphone : la barre du replay tient dans l\'écran'); await shot('tel-replay'); const miss = await page.evaluate(() => [...I18N.missing].filter((x) => /replay|gard|revoir|effac|appareil/i.test(x))); ok(!miss.length, 'anglais complet ' + miss.join(' / ')); await ferme();
  ok(!errs.length, 'aucune erreur ' + errs.slice(0, 3).join(' ; ')); fs.rmSync(DIR, { recursive: true, force: true }); L.close();
  console.log(fails.length ? '\n' + fails.length + ' ÉCHEC(S)' : '\nTOUT PASSE'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.log('ÉCHEC ' + (e.stack || e)); process.exit(1); });
